/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PositionResult } from '@xihan-ui/core'
import type { CloseEventLike } from '../shared/overlay/close-reason'
import type { MentionRange, MentionSchema, MentionTrigger } from './mention.types'
import { caretClientRect, itemValue, navigateItems, queryItems, resetDeclaredValue, setup } from '@xihan-ui/core'
import { scrollResultsToStart } from '../shared/collection/results-scroll'
import { retainPointerRest } from '../shared/dom/pointer-rest'
import { closeReasonOf } from '../shared/overlay/close-reason'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { mentionItemQuery } from './mention.anatomy'
import { findMentionTrigger, insertMention, normalizeMentionPrefixes, remapMentionRanges } from './mention.trigger'

const { createMachine } = setup<MentionSchema>()

/** 未指定 placement 时的落位；定位引擎与 connect 共用这一个缺省。 */
export const MENTION_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 触发按字段比。引用比会让每次重算都算成变化，onQueryChange 因此空转。 */
function sameTrigger(a: MentionTrigger | null, b: MentionTrigger | null | undefined): boolean {
  // 引用相同（含两边都是 null）：相等
  if (a === b)
    return true
  // 一边有触发、一边没有：不相等
  if (!a || !b)
    return false
  return a.index === b.index && a.prefix === b.prefix && a.query === b.query
}

/** 只认当前可见候选；hidden 项不进入计数、导航或 aria-activedescendant。 */
function visibleItems(content: HTMLElement): HTMLElement[] {
  return queryItems(content, mentionItemQuery).filter(item => !item.hidden)
}

/** 取容器里首个可停留的候选值。 */
function firstItemValue(content: HTMLElement): string | null {
  return itemValue(navigateItems(visibleItems(content), null, 'first'))
}

/**
 * 提及不是独立的值：它就写在正文里，选中动作是「把光标处那段查询串换成候选文本」。
 * 因此这台机器持有的是整段正文与一个「光标处的触发」，而不是选中集合与输入串两条线。
 *
 * 开合不受控：它完全由触发算出来——有触发就开、没触发就合，
 * 唯一的例外是 Escape 记下的那一处，光标不挪走就不再自动展开。
 */
export const mentionMachine = createMachine({
  name: 'mention',
  context: ({ prop, cell }) => ({
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    value: cell<string>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? '',
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    trigger: cell<MentionTrigger | null>(() => ({
      defaultValue: null,
      isEqual: sameTrigger,
      onChange: trigger => prop('onQueryChange')?.({
        query: trigger?.query ?? null,
        prefix: trigger?.prefix ?? null,
      }),
    })),
    dismissedIndex: cell<number | null>(() => ({ defaultValue: null })),
    // 高亮不受控、不对外通知：它只服务 aria-activedescendant 与回车的落点
    highlightedValue: cell<string | null>(() => ({ defaultValue: null })),
    itemCount: cell<number | null>(() => ({ defaultValue: null })),
    // 插入过的提及与它们的位置所对应的那一版正文：正文变了先按两版的差挪位置，再拿来判断整条删除
    mentions: cell<MentionRange[]>(() => ({ defaultValue: [] })),
    mentionsSource: cell<string>(() => ({ defaultValue: prop('value') ?? prop('defaultValue') ?? '' })),
    // 按压通道：正被触屏按住的候选，与开合无关
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    getInputEl: () => null,
  }),
  // 挂载时光标在哪还不知道，一律从收起态起步
  initialState: () => 'closed',
  // Layer 与消解资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackLayer', 'trackPointerRest'],
  // 按住途中转入禁用 / 只读 / 加载：不会再来 pointerup，由机器自己收。
  // 正文从哪条路变的都一样（打字、插入、程序化改写、受控写回、表单重置），提及的位置跟着挪
  watch: ({ track, prop, context, action }) => {
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('loading')], () => action(['releaseWhenInert']))
    track([context.dep('value')], () => action(['remapMentions']))
  },
  on: {
    // 按压通道：两个状态都认；禁用 / 只读 / 加载与候选自身禁用不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    // 表单重置从任何状态都要认。不设禁用/只读守卫：原生表单的重置算法不看这两个标志
    'FORM.RESET': { actions: ['resetToDefault'] },
    // 这三件事与开合无关，两个状态里都得认
    'INPUT.CHANGE': { actions: ['setValue', 'syncTrigger', 'refreshCandidates'] },
    'CARET.SYNC': { actions: ['syncTrigger', 'refreshCandidates'] },
    'VALUE.SET': { actions: ['replaceValue'] },
    'ITEMS.SYNC': { actions: ['syncItems', 'ensureHighlight'] },
    'MENTION.DELETE': { actions: ['deleteMention'] },
  },
  states: {
    // 收起：光标处没有触发。只认 OPEN，由 syncTrigger 在光标处出现触发时发来
    closed: {
      on: {
        OPEN: { target: 'open', actions: ['invokeOnOpen'] },
      },
    },
    // 展开：光标处有触发。收起的路径有三条：CLOSE（点外面、失焦、Tab、触发消失）、ESCAPE（记下这一处）、ITEM.SELECT（插入后收起）
    open: {
      // 先结算候选条数，再把高亮落到首条：提及浮层恒有高亮，回车才有确定的落点
      entry: ['syncItems', 'highlightFirst'],
      // 收起即松开：按住的候选随浮层藏起，不会再来 pointerup
      exit: ['clearHighlightedValue', 'releasePress'],
      // 定位只服务逻辑展开；Layer 与消解资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition'],
      on: {
        'CLOSE': { target: 'closed', actions: ['invokeOnClose'] },
        'ESCAPE': { target: 'closed', actions: ['dismissHere', 'invokeOnClose'] },
        'ITEM.HIGHLIGHT': { actions: ['setHighlightedValue'] },
        'ITEM.SELECT': { target: 'closed', actions: ['selectItem', 'invokeOnClose'] },
      },
    },
  },
  implementations: {
    guards: {
      // 禁用、只读与加载都插不了候选，一票否决；候选自身的禁用随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !prop('disabled') && !prop('readOnly') && !prop('loading') && !e.disabled
      },
    },
    actions: {
      resetToDefault: params => void resetDeclaredValue(params, 'value', 'value', 'defaultValue'),

      // 记下正被按住的候选 value
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressedValue', e.value)
      },
      // 只收自己那一下：另一条候选的抬起不该把正按着的这条松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressedValue') === e.value)
          context.set('pressedValue', null)
      },
      releasePress: ({ context }) => context.set('pressedValue', null),
      // 按着途中控件变得不可操作（禁用、只读、加载）：替它松开
      releaseWhenInert: ({ context, prop }) => {
        if (context.get('pressedValue') != null && (prop('disabled') || prop('readOnly') || prop('loading')))
          context.set('pressedValue', null)
      },

      invokeOnOpen: ({ prop }) => prop('onOpenChange')?.({ open: true }),
      // 收起带上原因：ESCAPE 与 ITEM.SELECT 各自认得出，CLOSE 看 src；随正文算出来的收起不带 src，记 programmatic
      invokeOnClose: ({ prop, event }) => prop('onOpenChange')?.({ open: false, reason: closeReasonOf(event.current() as CloseEventLike) }),

      // 禁用或只读时正文一动不动：原生属性已经挡住了打字，这条兜住程序化派进来的输入事件
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type === 'INPUT.CHANGE' && !prop('disabled') && !prop('readOnly'))
          context.set('value', e.value)
      },

      /** 程序化改写整段正文：触发点无从谈起，一并收起。 */
      replaceValue: ({ context, send, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', e.value)
        context.set('trigger', null)
        context.set('dismissedIndex', null)
        send({ type: 'CLOSE' })
      },

      /**
       * 按光标位置重算触发，并据此开合浮层。
       * 开合是算出来的，所以这里发 OPEN / CLOSE 而不是自己改状态——
       * 已经开着时再发 OPEN 是空转，收起态发 CLOSE 同理，两边都不会重复通知。
       */
      syncTrigger: ({ prop, context, refs, state, event, send, flush }) => {
        const e = event.current()
        if (e.type !== 'INPUT.CHANGE' && e.type !== 'CARET.SYNC')
          return
        // 禁用或只读：清掉触发并收起，不再弹候选
        if (prop('disabled') || prop('readOnly')) {
          context.set('trigger', null)
          send({ type: 'CLOSE' })
          return
        }
        // 光标事件只在框里的正文与本机记的一致时才算数：刚插完一条提及、适配器还没把新正文
        // 渲进去的那一拍，框里还是改动前的文字，照它重算会把刚合上的浮层又弹回来
        if (e.type === 'CARET.SYNC' && e.value !== context.get('value'))
          return

        const scanned = findMentionTrigger(e.value, e.caret, normalizeMentionPrefixes(prop('triggerPrefix')))
        // 光标停在一条插完的提及里面或紧贴其后：那是一整条引用，不是正在打的查询串，不再弹候选
        const mentions = remapMentionRanges(context.get('mentions'), context.get('mentionsSource'), e.value)
        const found = scanned && mentions.some(m => m.start === scanned.index && e.caret <= m.end) ? null : scanned
        const dismissed = context.get('dismissedIndex')
        // 触发点换了地方，上一次 Escape 的记录随之作废
        if (!found || found.index !== dismissed)
          context.set('dismissedIndex', null)
        const next = found && found.index === dismissed ? null : found
        const previous = context.get('trigger')
        context.set('trigger', next)
        // 展开着换了查询串或前缀：候选随之换一批，等宿主重渲后列表滚回开头，高亮那条还在就保证它看得见。
        // 只挪光标、查询串没变的不动，免得把用户滚到的位置拽走
        if (previous && next && (previous.query !== next.query || previous.prefix !== next.prefix)) {
          flush(() => {
            const content = state.get() === 'open' ? refs.get('getContentEl')() : null
            const highlighted = context.get('highlightedValue')
            scrollResultsToStart(content, content && visibleItems(content).find(el => itemValue(el) === highlighted))
          })
        }
        send(next ? { type: 'OPEN' } : { type: 'CLOSE' })
      },

      /**
       * 查询串变了之后重新结算候选。必须推迟一拍：调用方要等收到 onQueryChange 才重渲，
       * 此刻查到的是上一批候选。
       */
      refreshCandidates: ({ refs, context, state, flush }) => {
        flush(() => {
          // 浮层没开：不用结算
          if (state.get() !== 'open')
            return
          const content = refs.get('getContentEl')()
          // 内容节点还没挂上：等下一轮刷新再查
          if (!content)
            return
          const items = visibleItems(content)
          context.set('itemCount', items.length)
          const highlighted = context.get('highlightedValue')
          // 高亮被筛掉就改停到首条，不留一个指向不存在 id 的 aria-activedescendant
          if (highlighted == null || !items.some(el => itemValue(el) === highlighted))
            context.set('highlightedValue', firstItemValue(content))
        })
      },

      /** 只结算条数并摘掉悬空高亮。进入展开态时也跑它，那一刻 state 还没翻，不能按状态分支。 */
      syncItems: ({ refs, context }) => {
        const content = refs.get('getContentEl')()
        // 内容节点还没挂上：没法数候选
        if (!content)
          return
        const items = visibleItems(content)
        context.set('itemCount', items.length)
        const highlighted = context.get('highlightedValue')
        // 高亮指向的候选已经不在了：摘掉
        if (highlighted != null && !items.some(el => itemValue(el) === highlighted))
          context.set('highlightedValue', null)
      },

      /** 展开即高亮首条。 */
      highlightFirst: ({ refs, context, state, flush }) => {
        // 把高亮落到首条候选；列表还没挂上就什么也不做
        const pick = (): void => {
          const content = refs.get('getContentEl')()
          if (content)
            context.set('highlightedValue', firstItemValue(content))
        }
        pick()
        // 展开这一刻候选可能还没挂上身份标记，推迟一拍再挑一次
        flush(() => {
          // 展开过了一拍还没高亮（候选晚挂上）：再挑一次
          if (state.get() === 'open' && context.get('highlightedValue') == null)
            pick()
        })
      },

      /** 候选集合变过之后补一个高亮，展开态恒有落点。 */
      ensureHighlight: ({ refs, context, state }) => {
        // 没展开，或已经有高亮：不用补
        if (state.get() !== 'open' || context.get('highlightedValue') != null)
          return
        const content = refs.get('getContentEl')()
        if (content)
          context.set('highlightedValue', firstItemValue(content))
      },

      // 把高亮落到事件指定的那一条
      setHighlightedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.HIGHLIGHT')
          context.set('highlightedValue', e.value)
      },

      clearHighlightedValue: ({ context }) => context.set('highlightedValue', null),

      /** 记下被关掉的那个触发点，光标不离开它就不再自动展开。 */
      dismissHere: ({ context }) => {
        context.set('dismissedIndex', context.get('trigger')?.index ?? null)
        context.set('trigger', null)
      },

      /**
       * 把候选插进正文：换掉的只是光标处那段查询串，前后文一字不动，光标随后落在插入内容之后。
       */
      selectItem: ({ context, prop, event, refs, flush }) => {
        const e = event.current()
        if (e.type !== 'ITEM.SELECT')
          return
        const trigger = context.get('trigger')
        // 没有触发点（光标不在查询串里）：无处可插
        if (!trigger)
          return
        const label = e.label ?? e.value
        const before = context.get('value')
        const { value, caret } = insertMention(before, trigger, label)
        // 已有的提及先按这次插入挪位置，再把新插的这一条记进去；位置对应的就是插入后的正文
        const start = trigger.index
        const inserted: MentionRange = { value: e.value, label, prefix: trigger.prefix, start, end: start + trigger.prefix.length + label.length }
        const current = remapMentionRanges(context.get('mentions'), context.get('mentionsSource'), before)
        const kept = remapMentionRanges(current, before, value)
        context.set('mentions', [...kept, inserted].sort((a, b) => a.start - b.start))
        context.set('mentionsSource', value)
        context.set('value', value)
        context.set('trigger', null)
        context.set('dismissedIndex', null)
        prop('onItemSelect')?.({ value: e.value, label, prefix: trigger.prefix })

        // 正文落定才移光标。受控宿主没把这次改动写回来时 context 里还是旧文，此时不动框里的东西
        flush(() => {
          const el = refs.get('getInputEl')()
          // 正文没写回到这一版（受控宿主没接受）：不动输入框
          if (!el || context.get('value') !== value)
            return
          // 框里的字还没同步成新正文：先写进去，再放光标
          if (el.value !== value)
            el.value = value
          el.setSelectionRange?.(caret, caret)
        })
      },

      /** 正文变过之后，提及按两版正文的差挪到新位置；被改到内部的撤掉。 */
      remapMentions: ({ context }) => {
        const value = context.get('value')
        // 正文与记录提及位置所对应的那一版相同：位置不用挪
        if (value === context.get('mentionsSource'))
          return
        context.set('mentions', remapMentionRanges(context.get('mentions'), context.get('mentionsSource'), context.get('value')))
        context.set('mentionsSource', value)
      },

      /**
       * 整条删掉一条提及：光标紧贴它时 Backspace / Delete 走这条，不逐字退格。
       * 删掉的只是「前缀 + 文本」那一段，旁边的空格与前后文不动，光标落到它原来的起点。
       */
      deleteMention: ({ context, prop, event, refs, send, flush }) => {
        const e = event.current()
        // 禁用或只读：整条删除也不动正文
        if (e.type !== 'MENTION.DELETE' || prop('disabled') || prop('readOnly'))
          return
        const before = context.get('value')
        const mentions = remapMentionRanges(context.get('mentions'), context.get('mentionsSource'), context.get('value'))
        const target = mentions.find(m => m.start === e.start)
        // 这个起点上已经没有提及（正文刚变过）：不删
        if (!target)
          return
        const value = before.slice(0, target.start) + before.slice(target.end)
        context.set('mentions', remapMentionRanges(mentions.filter(m => m !== target), before, value))
        context.set('mentionsSource', value)
        context.set('value', value)
        context.set('trigger', null)
        context.set('dismissedIndex', null)
        send({ type: 'CLOSE' })

        // 正文落定才移光标。受控宿主没把这次改动写回来时 context 里还是旧文，此时不动框里的东西
        flush(() => {
          const el = refs.get('getInputEl')()
          // 正文没写回到这一版（受控宿主没接受）：不动输入框
          if (!el || context.get('value') !== value)
            return
          // 框里的字还没同步成新正文：先写进去，再放光标
          if (el.value !== value)
            el.value = value
          el.setSelectionRange?.(target.start, target.start)
        })
      },
    },
    effects: {
      // 记鼠标停在哪、最近用的是不是键盘：连接层据此认出鼠标没动时浏览器补发的指针事件
      trackPointerRest: ({ scope }) => retainPointerRest(scope),

      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读
      trackPosition: ({ refs, prop, context, flush, track }) => {
        let reattach: (() => void) | null = null
        // 多行时浮层锚在这条提及的前缀处：前缀换了位置就重挂一轮
        track([context.dep('trigger')], () => {
          // 多行输入框的浮层锚在触发前缀处：触发点换了就重挂一轮定位
          if (refs.get('getInputEl')()?.localName === 'textarea')
            reattach?.()
        })
        return trackOverlayPosition({
          // 无引擎时不定位，其余照常
          engine: refs.get('position'),
          flush,
          // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着。
          // 不清的话重开会按上次的位置判「已落位」——页面滚过就在旧位置闪一帧
          clear: () => context.set('position', null),
          // 单行锚输入框本体；多行锚前缀所在的那个字符，量不出时退回输入框
          getAnchor: () => {
            const input = refs.get('getInputEl')()
            // 单行锚输入框本体；多行锚触发前缀所在的字符
            if (!input || input.localName !== 'textarea')
              return input
            return { getBoundingClientRect: () => caretClientRect(input, context.get('trigger')?.index ?? input.selectionEnd ?? 0) ?? input.getBoundingClientRect() }
          },
          getFloating: () => refs.get('getFloatingEl')(),
          options: () => overlayPositionOptions({
            placement: prop('placement') ?? MENTION_DEFAULT_PLACEMENT,
            offset: prop('offset') ?? OVERLAY_OFFSET,
            dir: prop('dir'),
            size: true,
          }),
          onResult: result => context.set('position', result),
          onSchedule: (schedule) => {
            reattach = schedule
          },
        })
      },

      // Layer 与 DismissableLayer 共用 Presence 生命周期；退场中仍占栈顶但不再响应关闭。
      // 焦点全程留在输入框，因此不给焦点域。
      trackLayer: ({ refs, send, flush, state, track }) => trackPresenceResources({
        presence: () => refs.get('presence'),
        open: () => state.get() === 'open',
        track,
        acquire: () => trackOverlayLayer({
          config: refs.get('config'),
          registerLayer: refs.get('registerLayer'),
          flush,
          active: () => state.get() === 'open',
          // 层被消解：Escape 记下这一处并收起；点外面照常收起；焦点离开层交给输入框自己的 blur 处理
          onDismiss: (reason) => {
            // Escape 要记下这一处，与点外面收起不是一回事
            if (reason === 'escape-key') {
              send({ type: 'ESCAPE' })
              return
            }
            // 焦点跑到层外与输入框自己的 blur 是同一件事，只认后者，
            // 两处都收口时 onOpenChange 会为同一次离场发两遍
            if (reason === 'focus-outside')
              return
            send({ type: 'CLOSE', src: 'interact-outside' })
          },
        }),
      }),
    },
  },
})
