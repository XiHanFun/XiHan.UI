/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params } from '@xihan-ui/core'
import type { CommandNodeMeta, CommandSchema } from './command.types'
import { requireOverlayKit, setup, trackArrivals } from '@xihan-ui/core'
import { scrollResultsToStart } from '../shared/collection/results-scroll'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { retainPointerRest } from '../shared/dom/pointer-rest'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { createModalLayerResources, dismissCloseSrc, setupLayerTransaction, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { flattenCommandGroups, navigateCommandResults, resolveCommandGroups } from './command.filter'
import { hiddenCommandValues } from './command.visibility'

const { createMachine } = setup<CommandSchema>()

const COMMAND_ITEM_SELECTOR = '[data-scope="command"][data-part="item"]'

/** 机器读 prop 的形状；这里只用到过滤要的那四项。 */
type CommandProps = CommandSchema['props']

/** 此刻该显示的那几条命令。过滤是纯函数，机器与连接层各算各的，不经 DOM。 */
function commandResults(
  prop: <K extends keyof CommandProps>(key: K) => CommandProps[K],
  query: string,
): readonly CommandNodeMeta[] {
  return flattenCommandGroups(resolveCommandGroups(
    prop('collection') ?? [],
    prop('groups') ?? [],
    query,
    { filter: prop('filter') ?? true, caseSensitive: !!prop('caseSensitive') },
  ))
}

/**
 * 检索串变过之后把列表滚回开头，新结果提交后与列表内容变化时各试一次。
 * 宿主远程检索常先清空旧结果，那一刻列表整个藏着：滚动位置改不动，重新露面时浏览器还会恢复旧的，
 * 所以记着这一笔，等列表有了尺寸再滚。
 */
function settleScrollToStart(refs: Params<CommandSchema>['refs']): void {
  const list = refs.get('getListEl')()
  // 没有要补的，或列表还没挂上、正藏着：留到下一次
  if (!refs.get('scrollToStartPending') || !list || list.getClientRects().length === 0)
    return
  refs.set('scrollToStartPending', false)
  scrollResultsToStart(list)
}

// 开合编进 FSM 状态，走守卫对 + CONTROLLED.* 影子事件 + watch；
// 检索串走 cell 原生受控（给定 inputValue 即受控），键盘锚点不受控、不对外通知。
export const commandMachine = createMachine({
  name: 'command',
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    inputValue: cell<string>(() => ({
      value: prop('inputValue'),
      defaultValue: prop('defaultInputValue') ?? '',
      onChange: inputValue => prop('onInputValueChange')?.({ inputValue }),
    })),
    // 锚点只服务 aria-activedescendant 与确认键的落点，焦点全程留在检索框
    highlightedValue: cell<string | null>(() => ({ defaultValue: null })),
    // 与 collection 独立：仅镜像已挂载条目的显式 hidden，不以“找不到 DOM”推断隐藏。
    hiddenValues: cell<string[]>(() => ({ defaultValue: [] })),
    // 按压通道：正被按住的那条命令，与开合无关
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    arrivalsTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    syncModalResources: null,
    getContentEl: () => null,
    getListEl: () => null,
    syncListVisibility: null,
    getInputEl: () => null,
    scrollToStartPending: false,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // Layer、消解、焦点与模态资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackOverlay', 'trackPointerRest'],
  // 订阅外部写入：开合受控时回写状态；模态策略变了切换行为资源；检索串与清单变化时重挑锚点；隐藏镜像变化时重核锚点；转入加载时松开按压
  watch: ({ track, prop, context, action }) => {
    // 受控时用户事件只发意图；宿主写回 open 后由这条 watch 派发 CONTROLLED.* 回写状态
    track([() => prop('open')], () => action(['syncOpen']))
    // 模态策略是展开生命周期内可变的；核心机器统一切换行为资源。
    track([() => prop('modal')], () => action(['syncModalResources']))
    // 检索串一变结果就换了一批，锚点跟着钉回首条。
    // 挂在 watch 上而不是转移上：受控检索串要等宿主写回才真的变，那一拍才是结果换掉的时刻
    track([context.dep('inputValue')], () => action(['highlightFirst', 'scrollToFirstResult']))
    // 清单换了一批（远端取回、宿主自己筛完）：锚点还指得着就别动它，
    // 指不着了才补挑一次。不无条件重挑——宿主在模板里就地造数组时这条 watch 每帧都跳，
    // 无条件重挑会把方向键刚挪过去的锚点一次次拽回首条
    track([() => prop('collection')], () => action(['highlightIfDangling']))
    track([context.dep('hiddenValues')], () => action(['highlightVisibleIfDangling']))
    // 按住途中转入加载：不会再来 keyup / pointerup，由机器自己收
    track([() => prop('loading')], () => action(['releaseWhenInert']))
  },
  on: {
    'INPUT.SET': { actions: ['setInputValue'] },
    // 按压通道：两个状态都认；加载中与命令自身禁用不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        // 与 OPEN 相同：受控时只发意图，否则转入展开并通知
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    open: {
      // 每次开都从空检索串起步，锚点落在首条上；打开时已有的结果直接呈现，等列表接上到达追踪
      entry: ['resetInputValue', 'highlightFirst', 'resetArrivals'],
      // 收起即松开：按住 Enter 选中后命令随面板藏起，不会再来 keyup
      exit: ['clearHighlightedValue', 'releasePress', 'cancelScrollToStart'],
      // 条目可见性只服务逻辑展开；行为与模态资源由顶层 effect 延后到真实退场释放。
      effects: ['trackItemVisibility'],
      on: {
        // 关闭：受控时只发意图，否则转入收起并通知
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        // 展开态再 TOGGLE 即收起，处理同 CLOSE
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        'INPUT.CHANGE': { actions: ['setInputValue'] },
        'ITEM.HIGHLIGHT': { actions: ['setHighlightedValue'] },
        'HIGHLIGHT.CLEAR': { actions: ['clearHighlightedValue'] },
        // 先把选中通知发出去，再按 closeOnSelect 决定收不收；受控时收起同样只发意图
        'ITEM.SELECT': [
          { guard: 'keepsOpenOnSelect', actions: ['invokeOnItemSelect'] },
          { guard: 'isOpenControlled', actions: ['invokeOnItemSelect', 'invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnItemSelect', 'invokeOnClose'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed' },
        'ARRIVALS.TRACKED': { actions: ['markArrivalsTracked'] },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<CommandSchema>(),
      // 命中即「选完不收起」：转移停在第一条上，不带 target
      keepsOpenOnSelect: ({ prop }) => (prop('closeOnSelect') ?? true) === false,
      // 加载中选不了命令，一票否决；命令自身的禁用随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !prop('loading') && !e.disabled
      },
    },
    actions: {
      ...controlledOpenActions<CommandSchema>({ reason: true }),
      clearOpenedAtMount,
      // 记下正按着的命令
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressedValue', e.value)
      },
      // 只收自己那一下：另一条命令的抬起不该把正按着的这条松开
      endPress: ({ context, event }) => {
        const e = event.current()
        // 松开的不是正按着的那一条：忽略
        if (e.type === 'PRESS.END' && context.get('pressedValue') === e.value)
          context.set('pressedValue', null)
      },
      releasePress: ({ context }) => context.set('pressedValue', null),
      markArrivalsTracked: ({ context }) => context.set('arrivalsTracked', true),
      resetArrivals: ({ context }) => context.set('arrivalsTracked', false),
      // 按住途中转入加载：替它松开
      releaseWhenInert: ({ context, prop }) => {
        // 没按着命令，或没在加载：不用管
        if (context.get('pressedValue') != null && prop('loading'))
          context.set('pressedValue', null)
      },

      // 记下检索串的新值
      setInputValue: ({ context, event }) => {
        const e = event.current()
        // 打字与外部设值都落到检索串
        if (e.type === 'INPUT.CHANGE' || e.type === 'INPUT.SET')
          context.set('inputValue', e.value)
      },

      /** 回到 defaultInputValue（缺省即空串）。受控时只发意图，宿主不写回就照旧。 */
      resetInputValue: ({ context, prop }) => context.set('inputValue', prop('defaultInputValue') ?? ''),

      // 记下指针或键盘移动到的锚点命令
      setHighlightedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.HIGHLIGHT')
          context.set('highlightedValue', e.value)
      },

      clearHighlightedValue: ({ context }) => context.set('highlightedValue', null),

      /** 锚点落在首条可用命令上；一条都没有就留空。收起态不动锚点，退出动作已经清过。 */
      highlightFirst: ({ context, prop, state }) => {
        // 收起态不动锚点
        if (state.get() !== 'open')
          return
        const first = navigateCommandResults(commandResults(prop, context.get('inputValue')), null, 'first', true)
        context.set('highlightedValue', first?.value ?? null)
      },

      /** 检索串变了：等新结果提交后列表滚回开头，与落回首条的锚点对上。 */
      scrollToFirstResult: ({ refs, flush }) => {
        refs.set('scrollToStartPending', true)
        flush(() => settleScrollToStart(refs))
      },
      // 收起：还没等到的那一下作废，免得下次展开后突然把列表拽回开头
      cancelScrollToStart: ({ refs }) => refs.set('scrollToStartPending', false),

      /** 锚点还指得着就不动；指不着了（清单换了、那条被禁用了）才落回首条。 */
      highlightIfDangling: ({ context, prop, state }) => {
        // 收起态不动锚点
        if (state.get() !== 'open')
          return
        const results = commandResults(prop, context.get('inputValue'))
        const current = context.get('highlightedValue')
        // 锚点还指着可用结果：不动
        if (current != null && results.some(item => item.value === current && !item.disabled))
          return
        context.set('highlightedValue', navigateCommandResults(results, null, 'first', true)?.value ?? null)
      },

      // 在 DOM 提交后按新的 hidden 镜像重核；不能拿上一帧 hidden 阻止检索结果重新出现。
      highlightVisibleIfDangling: ({ context, prop, state }) => {
        // 收起态不动锚点
        if (state.get() !== 'open')
          return
        const hidden = new Set(context.get('hiddenValues'))
        const results = commandResults(prop, context.get('inputValue')).filter(item => !hidden.has(item.value))
        const current = context.get('highlightedValue')
        // 锚点还指着没被隐藏的可用结果：不动
        if (current != null && results.some(item => item.value === current && !item.disabled))
          return
        context.set('highlightedValue', navigateCommandResults(results, null, 'first', true)?.value ?? null)
      },

      /** 选中通知；条目自报禁用的在连接层就被挡下，走不到这里。 */
      invokeOnItemSelect: ({ prop, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.SELECT')
          prop('onItemSelect')?.({ value: e.value, label: e.label })
      },
      syncModalResources: ({ refs }) => refs.get('syncModalResources')?.(),
    },
    effects: {
      // 记鼠标停在哪、最近用的是不是键盘：连接层据此认出鼠标没动时浏览器补发的指针事件
      trackPointerRest: ({ scope }) => retainPointerRest(scope),

      // 观察列表里命令的 hidden 变化并镜像进 hiddenValues，列表节点换代时重新绑定；返回的清理函数撤销观察与到达追踪
      trackItemVisibility: ({ refs, context, send, flush }) => {
        let alive = true
        let observer: MutationObserver | undefined
        let stopArrivals: (() => void) | undefined
        let observedList: HTMLElement | null = null
        // 把列表里作者明确隐藏的命令镜像进 context
        const sync = (): void => {
          // 效应已清理：忽略晚到的回调
          if (!alive)
            return
          const next = [...hiddenCommandValues(observedList)].sort()
          const previous = context.get('hiddenValues')
          // 排序后逐项对比，有变化才写入
          if (next.length !== previous.length || next.some((value, index) => value !== previous[index]))
            context.set('hiddenValues', next)
          // 检索串变的那一刻列表没有结果、整个藏着：新结果进来、列表重新露面后补上那一下
          settleScrollToStart(refs)
        }
        // 列表节点出现、消失或换代时：撤旧观察，对新列表接上到达追踪与 hidden 观察
        const rebind = (): void => {
          // 效应已清理：不处理
          if (!alive)
            return
          const list = refs.get('getListEl')()
          // 还是同一张列表：不重绑
          if (list === observedList) {
            // 没有列表：仍重算一次隐藏镜像
            if (!list)
              sync()
            return
          }
          observer?.disconnect()
          observer = undefined
          stopArrivals?.()
          stopArrivals = undefined
          observedList = list
          // 纯逻辑运行不要求挂载 DOM；已有列表必须使用它所属的 Window。
          if (!list) {
            sync()
            return
          }
          // 接上这张列表时已在的结果属于打开那一帧，直接呈现。检索过滤只是换一批已有结果的显隐：
          // 露出来的直接呈现，逐键重播上浮与错开会让列表一直在动、读不稳；新插进列表的命令才算新到
          stopArrivals = trackArrivals(list, { item: COMMAND_ITEM_SELECTOR, reveal: 'instant' })
          send({ type: 'ARRIVALS.TRACKED' })
          const win = list.ownerDocument.defaultView
          // 列表没有所属 Window：无法建观察器，视为错误
          if (!win)
            throw new Error('[xh] Command 列表缺少所属 Window')
          observer = new win.MutationObserver(sync)
          observer.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'data-scope', 'data-part', 'data-value'] })
          sync()
        }
        // 清理：停掉观察与到达追踪，并撤掉登记的重绑函数
        const dispose = (): void => {
          alive = false
          observer?.disconnect()
          stopArrivals?.()
          // 只撤自己登记的那一份
          if (refs.get('syncListVisibility') === rebind)
            refs.set('syncListVisibility', null)
        }
        refs.set('syncListVisibility', rebind)
        // 首次绑定放进 flush 里做；失败时先清理再抛出
        try {
          flush(rebind)
        }
        catch (error) {
          dispose()
          throw error
        }
        return dispose
      },
      // 建立面板的层、消解、焦点域与模态资源：逻辑展开时获取，退场播完才释放
      trackOverlay: ({ refs, prop, scope, send, flush, state, track }) => {
        let reactivateFocus: (() => void) | null = null
        let returnFocusNow: (() => void) | null = null
        let revealBackgroundNow: ((then?: () => void) => void) | null = null
        return trackPresenceResources({
          presence: () => refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          // 获取资源：在层登记事务里依次建消解层、焦点域、模态滚动锁与背景失活
          acquire: () => {
            const config = refs.get('config')
            const registerLayer = refs.get('registerLayer')
            // 无 DOM 环境（纯逻辑测试）：状态机照常转移，不挂副作用
            if (!config || !registerLayer)
              return undefined

            const release = setupLayerTransaction(registerLayer, (layer, defer, run) => {
              // trackPresenceResources 的闸门放行之后才走到这里，按需块已经到了
              const kit = requireOverlayKit()
              const getContentEl = refs.get('getContentEl')

              const dismiss = kit.createDismissLayer({
                config,
                layer,
                // 退场期只占原栈位屏蔽下层，不再重复发关闭；两个公开开关仍可动态更新。
                onEscapeKeyDown: (e) => {
                  // 退场期，或关闭了 Escape 收起：拦下，不触发关闭
                  if (state.get() !== 'open' || !(prop('closeOnEscape') ?? true))
                    e.preventDefault()
                },
                // 层外交互：退场期，或关闭了层外收起（缺省跟 modal 走）时拦下
                onInteractOutside: (e) => {
                  // 退场期，或关闭了层外收起：拦下
                  if (state.get() !== 'open' || !(prop('closeOnInteractOutside') ?? prop('modal') ?? true))
                    e.preventDefault()
                },
                // 消解层上报关闭：只在展开态才转成 CLOSE
                onDismiss: (reason) => {
                  // 退场期的消解忽略
                  if (state.get() === 'open')
                    send({ type: 'CLOSE', src: dismissCloseSrc(reason) })
                },
              })
              defer(() => dismiss.dispose())

              // 焦点域无条件建，modal 只决定陷不陷焦点；逻辑关闭后内容立即 inert，焦点约束同步停用。
              const focus = kit.createFocusScope({
                config,
                layer,
                flush,
                container: getContentEl,
                trapped: () => state.get() === 'open' && (prop('modal') ?? true),
                loop: () => state.get() === 'open' && (prop('modal') ?? true),
                // 开场焦点落在检索框上：面板一露面就能直接打字
                initialFocus: () => refs.get('getInputEl')(),
                restoreFocus: () => prop('restoreFocus') ?? true,
                // 归还落点显式给 trigger：指针打开那一刻焦点未必真在它身上（Safari 点按不给按钮焦点），
                // 靠焦点域的创建前快照会把 Escape 之后的 Tab 起点丢到 body 上。
                // 按 connect 给 trigger 落的 id 现取，全局快捷键唤起的用法没有 trigger，归还照旧走快照
                restoreTarget: () => scope.getById<HTMLElement>(scope.partId('command', 'trigger')),
              })
              reactivateFocus = focus.reactivate
              returnFocusNow = focus.returnFocus
              defer(() => {
                reactivateFocus = null
                returnFocusNow = null
                focus.dispose()
              })

              // 模态滚动锁与背景失活保持到 Presence 退出完成；modal 动态关闭仍立即释放。
              const modalResources = createModalLayerResources({
                config,
                layer,
                enabled: () => prop('modal') ?? true,
                // 栈中位于本层之上的层一并算作目标：内层浮层搬到落点之后也是它的
                // 直接子元素，不排除会被本层的 MutationObserver 打上 aria-hidden
                targets: () => [
                  getContentEl(),
                  ...config.layerRegistry.elementsAbove(layer),
                ].filter(Boolean) as Element[],
                flush,
                run,
              })
              defer(modalResources.dispose)
              revealBackgroundNow = modalResources.reveal
              defer(() => {
                // 只清自己登记的那一份
                if (revealBackgroundNow === modalResources.reveal)
                  revealBackgroundNow = null
              })
              const syncModalResources = (): void => modalResources.sync()
              refs.set('syncModalResources', syncModalResources)
              defer(() => {
                // 只清自己登记的那一份
                if (refs.get('syncModalResources') === syncModalResources)
                  refs.set('syncModalResources', null)
              })
              syncModalResources()
            }, { registry: config.layerRegistry, flush })
            // 关闭时撤下背景失活并归还焦点：滚动锁留到退场播完，焦点不能跟着等。先撤下再归还，
            // 焦点不落进还对读屏藏着的背景（见 createModalLayerResources.reveal）
            return release && Object.assign(() => release(), {
              // 关闭时归还焦点：背景失活还在就先撤下再归还
              returnFocus: () => {
                // 背景失活还在：先撤下，撤完再归还焦点
                if (revealBackgroundNow)
                  revealBackgroundNow(returnFocusNow ?? undefined)
                else
                  returnFocusNow?.()
              },
              reactivate: () => reactivateFocus?.(),
              // 退场播完后等开在面板里的层（比如面板里一颗按钮的提示）先退栈再释放
              nested: release.nested,
            })
          },
          // 关闭时撤下的背景失活在重开时补回；焦点域由 trackPresenceResources 在下一帧重新激活
          onReopen: () => refs.get('syncModalResources')?.(),
          flush,
          scope,
        })
      },
    },
  },
})
