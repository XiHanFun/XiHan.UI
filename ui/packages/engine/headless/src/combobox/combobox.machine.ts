/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 combobox 相关实现。

import type { Params, PositionResult } from '@xihan-ui/core'
import type { ComboboxFocusIntent, ComboboxNode, ComboboxPressedPart, ComboboxSchema } from './combobox.types'
import { isItemDisabled, itemValue, navigateItems, queryItems, resetDeclaredValue, setup } from '@xihan-ui/core'
import { sameArray as sameValues, toArray as toValues } from '../shared/collection/array'
import { trackOverlayLoadMore } from '../shared/collection/load-more'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { trackSelectionTagMotion } from '../shared/collection/selection-tags'
import { encodeSelectionProps, originalNode, valueCodecOf } from '../shared/collection/value-codec'
import { virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST } from '../shared/overlay/overlay'
import { trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { COMBOBOX_TAG_LIST_SELECTOR, comboboxItemQuery, comboboxItemText } from './combobox.anatomy'
import { comboboxFilterQuery, filterComboboxNodes } from './combobox.filter'

const { createMachine } = setup<ComboboxSchema>()

/** 未指定 placement 时的落位；定位引擎与 connect 共用这一个缺省。 */
export const COMBOBOX_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/**
 * 当下的候选：给了 filter 即按用户打的检索词筛过，连接层经同一个 filterComboboxNodes 算出 api.collection。
 * 没给 collection 时为 undefined，走活 DOM 查条目那条路。
 */
function visibleCollection({ prop, context }: Pick<Params<ComboboxSchema>, 'prop' | 'context'>): readonly ComboboxNode[] | undefined {
  const collection = prop('collection')
  if (!collection)
    return undefined
  return filterComboboxNodes(collection, comboboxFilterQuery(context.get('inputValue'), context.get('filterQuery')), prop('filter'))
}

/** 选中集合的不变量：单选恒为长度 ≤ 1，多选去重。公开 API 与退格删末项都经这里收口。 */
function normalizeSelection(next: readonly string[], multiple: boolean): string[] {
  return multiple ? [...new Set(next)] : next.slice(0, 1)
}

// 选中值与输入串走 cell 原生受控（给定 prop 即受控），不需要影子事件；
// 开合编进 FSM 状态，走守卫对 + CONTROLLED.* 影子事件 + watch。
export const comboboxMachine = createMachine({
  name: 'combobox',
  // 值边界：作者的值（数字、对象）在这里编成键，机器、DOM 与连打检索只认键；onValueChange 交出去时解回原值，
  // 自定义过滤拿到的也是作者给的那一条
  props: ({ props, scope }) => {
    const encoded = encodeSelectionProps(props, valueCodecOf(scope, { valueKey: props.valueKey }))
    const filter = props.filter
    return typeof filter === 'function' ? { ...encoded, filter: (node, query) => filter(originalNode(node), query) } : encoded
  },
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    // 首帧即展开也算展开过：lazyMount 下候选照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    value: cell<string[]>(() => ({
      value: toValues(prop('value')),
      defaultValue: toValues(prop('defaultValue')) ?? [],
      isEqual: sameValues,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    inputValue: cell<string>(() => ({
      value: prop('inputValue'),
      defaultValue: prop('defaultInputValue') ?? '',
      onChange: inputValue => prop('onInputValueChange')?.({ inputValue }),
    })),
    // 内置过滤的检索词：用户打的那段字。选中后回显的文字与内联补全补出的那段都不算，见 combobox.filter
    filterQuery: cell<string>(() => ({ defaultValue: '' })),
    // 显示文本只能从活 DOM 取：条目文本是作者写的插槽内容，prop 里没有
    valueText: cell<string | null>(() => ({ defaultValue: null })),
    // 已选项见过的文字：候选由调用方过滤，选过的项常常已不在候选里，多选标签的文字只能从这里取
    valueLabels: cell<Record<string, string>>(() => ({ defaultValue: {} })),
    // 高亮不受控、不对外通知：它只服务 aria-activedescendant 与确认键的落点
    highlightedValue: cell<string | null>(() => ({ defaultValue: null })),
    // null = 还没结算过。默认写 0 会让首帧（DOM 尚未就位）误判为「无匹配项」而闪一下空态
    itemCount: cell<number | null>(() => ({ defaultValue: null })),
    focusIntent: cell<ComboboxFocusIntent>(() => ({ defaultValue: 'none' })),
    // 按压通道：正被按住的那一个（候选按 value 记，两个按钮只记部件），与开合无关
    pressedPart: cell<ComboboxPressedPart | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    tagListTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getAnchorEl: () => null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    getInputEl: () => null,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // Layer 与消解资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackLayer', 'trackTagListMotion'],
  // 挂载即按选中值结算一次显示文本，并据此把输入框填成选中项的文字
  entry: ['syncValueText', 'prefillInputValue'],
  watch: ({ track, prop, context, action }) => {
    // 开合受控时用户事件只发意图、不自改状态；宿主写回 open 后由这里派发影子事件无条件回写
    track([() => prop('open')], () => action(['syncOpen']))
    // 这条 watch 只兜宿主侧的写入，内部选中当场就同步过文本。
    // 值与输入串都空了清空按钮随之藏起，按住它的那一下不会再来 keyup：与禁用 / 只读 / 加载一道由机器自己收
    track([context.dep('value')], () => action(['syncValueText', 'releaseWhenInert']))
    track([context.dep('inputValue')], () => action(['releaseWhenInert']))
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('loading')], () => action(['releaseWhenInert']))
  },
  on: {
    // 按压通道：候选与两个按钮两个状态都认；禁用 / 只读 / 加载不进，清空按钮在清不了时不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'TAG_LIST.TRACKED': { actions: ['markTagListTracked'] },
    'FORM.RESET': { actions: ['resetToDefault'] },
    // 这几件事与开合无关，两个状态里都得认
    'VALUE.SET': { actions: ['setValue', 'syncValueText'] },
    'VALUE.CLEAR': { actions: ['clearValue'] },
    'INPUT.SET': { actions: ['setInputValue'] },
    'ITEMS.SYNC': { actions: ['syncItems'] },
  },
  states: {
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知。
        // 落点意图先记进 context：受控时转移那一拍走 CONTROLLED.OPEN，读不到当初那个按键事件
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'invokeOnOpen'] },
        ],
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'invokeOnOpen'] },
        ],
        // 打字即展开
        'INPUT.CHANGE': [
          { guard: 'isOpenControlled', actions: ['setInputValue', 'setFocusIntent', 'invokeOnOpen', 'refreshAfterInput'] },
          { target: 'open', actions: ['setInputValue', 'setFocusIntent', 'invokeOnOpen', 'refreshAfterInput'] },
        ],
        'INPUT.BLUR': { actions: ['reconcileInput'] },
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    open: {
      // 先结算候选条数（空态节点据此显形），再按落点意图挑高亮
      // markOpened 排在结算之后：lazyMount 第一次展开时候选这一帧才挂上，结算要认得出「还没挂」。
      // 挑高亮查不到候选时靠推迟一拍的补挑
      entry: ['syncItems', 'markOpened', 'setInitialHighlightedValue'],
      // 收起即松开：按住 Enter 选中候选后浮层收起，候选随内容一起藏起，不会再来 keyup
      exit: ['clearHighlightedValue', 'releasePress'],
      // 定位与触底取数只服务逻辑展开；Layer 与消解资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition', 'trackLoadMore'],
      on: {
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        // Escape 分两拍：先摘掉高亮，高亮已空才收起列表
        'ESCAPE': [
          { guard: 'hasHighlight', actions: ['clearHighlightedValue'] },
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        'INPUT.CHANGE': { actions: ['setInputValue', 'refreshAfterInput'] },
        // 焦点离开整个组件：收起并把输入串与选中值对齐
        'INPUT.BLUR': [
          { guard: 'isOpenControlled', actions: ['reconcileInput', 'invokeOnClose'] },
          { target: 'closed', actions: ['reconcileInput', 'invokeOnClose'] },
        ],
        'ITEM.HIGHLIGHT': { actions: ['setHighlightedValue'] },
        'HIGHLIGHT.CLEAR': { actions: ['clearHighlightedValue'] },
        // 多选选完接着筛：列表不收起。单选选完即收起，走与 CLOSE 相同的收口
        'ITEM.SELECT': [
          { guard: 'isMultiple', actions: ['selectItem'] },
          { guard: 'isOpenControlled', actions: ['selectItem', 'invokeOnClose'] },
          { target: 'closed', actions: ['selectItem', 'invokeOnClose'] },
        ],
        'VALUE.COMMIT': [
          { guard: 'isMultiple', actions: ['commitInputValue'] },
          { guard: 'isOpenControlled', actions: ['commitInputValue', 'invokeOnClose'] },
          { target: 'closed', actions: ['commitInputValue', 'invokeOnClose'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<ComboboxSchema>(),
      isMultiple: ({ prop }) => !!prop('multiple'),
      hasHighlight: ({ context }) => context.get('highlightedValue') != null,
      // 禁用、只读与加载都改不了值，一票否决；候选自身的禁用随事件带入；清空按钮没有东西可清时不进
      canPress: ({ prop, context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.START' || prop('disabled') || prop('readOnly') || prop('loading') || e.disabled)
          return false
        return e.part !== 'clear-trigger' || context.get('value').length > 0 || context.get('inputValue') !== ''
      },
    },
    actions: {
      // 专有出口：输入框失焦与消解层的层外聚焦同属层外交互；收下自定义输入串与选中候选同属选完即收
      ...controlledOpenActions<ComboboxSchema>({
        reason: true,
        extra: event => event.type === 'INPUT.BLUR' ? 'interact-outside' : event.type === 'VALUE.COMMIT' ? 'selection' : undefined,
      }),
      markTagListTracked: ({ context }) => context.set('tagListTracked', true),
      clearOpenedAtMount,
      markOpened,
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.START')
          return
        context.set('pressedPart', e.part)
        context.set('pressedValue', e.value ?? null)
      },
      // 只收自己那一下：另一个部件的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.END' || context.get('pressedPart') !== e.part || context.get('pressedValue') !== (e.value ?? null))
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      releasePress: ({ context }) => {
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      releaseWhenInert: ({ context, prop }) => {
        const part = context.get('pressedPart')
        const inert = prop('disabled') || prop('readOnly') || prop('loading')
          || (part === 'clear-trigger' && context.get('value').length === 0 && context.get('inputValue') === '')
        if (!part || !inert)
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 值与输入串是两条独立受控轴，各判各的；高亮锚点指向的条目可能已被过滤掉
      resetToDefault: (params) => {
        resetDeclaredValue(params, 'value', 'value', 'defaultValue')
        resetDeclaredValue(params, 'inputValue', 'inputValue', 'defaultInputValue')
        params.context.set('filterQuery', '')
        params.context.reset('highlightedValue')
        params.action(['syncValueText'])
      },

      setFocusIntent: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'OPEN' || e.type === 'TOGGLE') {
          context.set('focusIntent', e.focus ?? 'none')
          return
        }
        // 打字展开时不替用户预选，具体挑不挑由 inputBehavior 说了算
        if (e.type === 'INPUT.CHANGE')
          context.set('focusIntent', 'none')
      },

      setInitialHighlightedValue: ({ refs, prop, context, state, flush }) => {
        const pick = (): void => {
          const intent = context.get('focusIntent')
          if (intent === 'none') {
            context.set('highlightedValue', null)
            return
          }
          const collection = visibleCollection({ prop, context })
          const virtualizer = prop('virtualizer')
          if (collection && virtualizer) {
            const selected = context.get('value')[0] ?? null
            const target = intent === 'selected'
              ? collection.findIndex(item => item.value === selected && !item.disabled)
              : virtualCollectionTarget(collection, null, intent, {
                value: item => item.value,
                disabled: item => !!item.disabled,
                loop: prop('loop') ?? true,
              })?.index ?? -1
            const item = target >= 0 ? collection[target] : undefined
            context.set('highlightedValue', item?.value ?? null)
            if (item)
              virtualizer.scrollToIndex(target, { align: 'auto' })
            return
          }
          const content = refs.get('getContentEl')()
          // 无 DOM 环境时锚点留空，状态转移不受影响
          if (!content)
            return
          const items = queryItems(content, comboboxItemQuery)
          if (intent === 'selected') {
            // 选中项仍在候选里且可停留才高亮它，不在就不高亮
            const selected = context.get('value')[0] ?? null
            const el = items.find(item => itemValue(item) === selected && !isItemDisabled(item))
            context.set('highlightedValue', itemValue(el ?? null))
            return
          }
          context.set('highlightedValue', itemValue(navigateItems(items, null, intent, { loop: prop('loop') ?? true })))
        }
        pick()
        // 初始即展开时条目的身份标记还没写入，这一刻查不到条目，推迟一拍再挑一次
        flush(() => {
          if (state.get() === 'open' && context.get('highlightedValue') == null)
            pick()
        })
      },

      setHighlightedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.HIGHLIGHT')
          context.set('highlightedValue', e.value)
      },

      clearHighlightedValue: ({ context }) => context.set('highlightedValue', null),

      setInputValue: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'INPUT.CHANGE' && e.type !== 'INPUT.SET')
          return
        context.set('inputValue', e.value)
        context.set('filterQuery', e.value)
      },

      /**
       * 候选集合重新结算：条数供空态节点用，同时把悬空的高亮摘掉。
       * 没给 filter 时过滤是调用方做的，机器无从预知何时变，所以适配器每次提交完 DOM 都要发一次 ITEMS.SYNC。
       */
      syncItems: ({ refs, prop, context, event }) => {
        const collection = visibleCollection({ prop, context })
        if (collection) {
          context.set('itemCount', collection.length)
          const highlighted = context.get('highlightedValue')
          if (highlighted != null && !collection.some(item => item.value === highlighted))
            context.set('highlightedValue', null)
          return
        }
        const content = refs.get('getContentEl')()
        if (!content)
          return
        const items = queryItems(content, comboboxItemQuery)
        // 展开那一刻手写的候选可能还没挂（lazyMount 第一次展开、unmountOnExit 退场播完之后）：
        // 先记成没结算，空态不抢跑，等适配器提交完 DOM 发来的 ITEMS.SYNC 再数
        if (items.length === 0 && event.current().type !== 'ITEMS.SYNC' && (prop('lazyMount') || prop('unmountOnExit'))) {
          context.set('itemCount', null)
          return
        }
        context.set('itemCount', items.length)
        const highlighted = context.get('highlightedValue')
        // 高亮项被筛掉时必须摘掉，否则 aria-activedescendant 指向一个不存在的 id
        if (highlighted != null && !items.some(el => itemValue(el) === highlighted))
          context.set('highlightedValue', null)
      },

      /**
       * 输入串变化后的收尾。必须推迟一拍：没给 filter 时调用方要等收到 onInputValueChange 才重渲，此刻查到的是旧候选。
       * 内联补全只改输入框，不改检索词：补出整段文字后候选仍按用户打的那几个字筛。
       */
      refreshAfterInput: ({ refs, prop, context, state, event, flush }) => {
        const e = event.current()
        // 删字时不做内联补全，否则退格补回来、字永远删不掉
        const deleting = e.type === 'INPUT.CHANGE' && !!e.deleting
        flush(() => {
          if (state.get() !== 'open')
            return
          const collection = visibleCollection({ prop, context })
          if (collection) {
            context.set('itemCount', collection.length)
            const behavior = prop('inputBehavior') ?? 'none'
            if (behavior === 'none') {
              const highlighted = context.get('highlightedValue')
              if (highlighted != null && !collection.some(item => item.value === highlighted))
                context.set('highlightedValue', null)
              return
            }
            const index = collection.findIndex(item => !item.disabled)
            const first = index >= 0 ? collection[index] : undefined
            context.set('highlightedValue', first?.value ?? null)
            if (first)
              prop('virtualizer')?.scrollToIndex(index, { align: 'auto' })
            if (behavior !== 'autocomplete' || !first || deleting)
              return
            const typed = context.get('inputValue')
            const text = first.label ?? first.value
            if (typed === '' || text.length <= typed.length || !text.toLowerCase().startsWith(typed.toLowerCase()))
              return
            const input = refs.get('getInputEl')()
            if (!input)
              return
            context.set('inputValue', text)
            input.value = text
            input.setSelectionRange?.(typed.length, text.length)
            return
          }
          const content = refs.get('getContentEl')()
          if (!content)
            return
          const items = queryItems(content, comboboxItemQuery)
          context.set('itemCount', items.length)

          const behavior = prop('inputBehavior') ?? 'none'
          if (behavior === 'none') {
            const highlighted = context.get('highlightedValue')
            if (highlighted != null && !items.some(el => itemValue(el) === highlighted))
              context.set('highlightedValue', null)
            return
          }

          const first = navigateItems(items, null, 'first')
          context.set('highlightedValue', itemValue(first))
          if (behavior !== 'autocomplete' || !first || deleting)
            return

          // 内联补全：把输入框补成首个候选的文本，补出的那段设为选区；
          // 只在候选文本以已输入部分开头时补，否则会把用户打的字整段换掉
          const typed = context.get('inputValue')
          const text = comboboxItemText(first)
          if (typed === '' || text.length <= typed.length || !text.toLowerCase().startsWith(typed.toLowerCase()))
            return
          const input = refs.get('getInputEl')()
          if (!input)
            return
          // 先落 context 再写 DOM：适配器随后重渲时值已相同，不会重设 value 把选区冲掉
          context.set('inputValue', text)
          input.value = text
          input.setSelectionRange?.(typed.length, text.length)
        })
      },

      /**
       * 单选选中项的显示文本。给了 collection 就按数据取，一次算完；
       * 没给才回到活 DOM 现查那条老路，那条路上首帧条目可能还没挂上身份标记，查不到就推迟一拍再来一次。
       */
      syncValueText: ({ refs, prop, context, state, flush }) => {
        // 手写的候选此刻不在 DOM 里：lazyMount 还没展开过，或 unmountOnExit 收起后撤走了。查不到的选中项不再等，
        // 取记下的文字，没记过就退回值本身
        const detached = (): boolean => (!!prop('lazyMount') && !context.get('opened')) || (!!prop('unmountOnExit') && state.get() !== 'open')
        // 每个已选项的文字记进 valueLabels：给了 collection 就按数据取，没给才回到活 DOM 现查；
        // 这一刻查不到的（已被宿主筛出候选）留着上一次记下的，返回 false 让下一拍再试一次
        const remember = (): boolean => {
          const known = context.get('valueLabels')
          const collection = prop('collection')
          const content = refs.get('getContentEl')()
          const items = !collection && content ? queryItems(content, comboboxItemQuery) : []
          let next = known
          let settled = true
          for (const v of context.get('value')) {
            const node = collection?.find(item => item.value === v)
            const el = node ? null : items.find(item => itemValue(item) === v)
            const label = node ? (node.label ?? node.value) : el ? comboboxItemText(el) : undefined
            if (label === undefined) {
              settled = false
              continue
            }
            if (next[v] !== label)
              next = { ...next, [v]: label }
          }
          if (next !== known)
            context.set('valueLabels', next)
          return settled
        }
        const resolve = (): boolean => {
          const value = context.get('value')
          const only = value[0]
          // 多选没有「那一个」显示文本，恒为空；输入串在多选下只是筛选用的草稿
          if (value.length !== 1 || only === undefined) {
            context.set('valueText', null)
            return true
          }
          const collection = prop('collection')
          if (collection) {
            const node = collection.find(item => item.value === value[0])
            // 数据里没有这一项（宿主已把它筛出候选）时留着上一次算出的文本，不改写
            if (node)
              context.set('valueText', node.label ?? node.value)
            return true
          }
          const content = refs.get('getContentEl')()
          const el = content ? queryItems(content, comboboxItemQuery).find(item => itemValue(item) === value[0]) : undefined
          if (!el) {
            if (!detached())
              return false
            context.set('valueText', context.get('valueLabels')[only] ?? only)
            return true
          }
          context.set('valueText', comboboxItemText(el))
          return true
        }
        const labelsSettled = remember()
        if (resolve() && labelsSettled)
          return
        flush(() => {
          remember()
          resolve()
        })
      },

      /** 挂载时把输入框填成选中项的文字；给了 inputValue / defaultInputValue 或多选时不填。 */
      prefillInputValue: ({ prop, context, flush }) => {
        if (prop('multiple') || prop('inputValue') !== undefined || prop('defaultInputValue') !== undefined)
          return
        const fill = (): void => {
          const text = context.get('valueText')
          // 用户已经打了字就不覆盖：显示文本可能要等一拍才结算得出来
          if (text == null || context.get('inputValue') !== '')
            return
          context.set('inputValue', text)
        }
        fill()
        flush(fill)
      },

      selectItem: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.SELECT')
          return
        // 多选选满了：只拦加选这一路，取消选中照常放行
        if (prop('multiple') && !context.get('value').includes(e.value)) {
          const max = resolveMaxSelected(prop('maxSelected'))
          if (max != null && context.get('value').length >= max)
            return
        }
        // 文字在事件那一刻取好带过来：选完这一项常常就被宿主筛出候选，之后查不到了
        if (e.label != null && context.get('valueLabels')[e.value] !== e.label)
          context.set('valueLabels', { ...context.get('valueLabels'), [e.value]: e.label })
        // 选完这一项就不再按刚才打的字筛：多选接着筛下一个从全集起，单选再展开看到全部候选
        context.set('filterQuery', '')
        const current = context.get('value')
        if (prop('multiple')) {
          context.set('value', current.includes(e.value) ? current.filter(v => v !== e.value) : [...current, e.value])
          // 多选选完接着筛下一个：输入串清空，候选回到未过滤的全集
          context.set('inputValue', '')
          return
        }
        context.set('value', [e.value])
        // 文本由调用方在事件那一刻取好带过来，条目随后可能被过滤掉就查不到了
        context.set('valueText', e.label ?? null)
        context.set('inputValue', e.label ?? e.value)
      },

      commitInputValue: ({ context, prop }) => {
        if (!prop('allowCustomValue'))
          return
        const text = context.get('inputValue')
        if (text === '')
          return
        const current = context.get('value')
        if (prop('multiple')) {
          // 选满了造不出新的一项：输入串原样留着，不替用户吞掉
          const max = resolveMaxSelected(prop('maxSelected'))
          if (!current.includes(text) && max != null && current.length >= max)
            return
          context.set('filterQuery', '')
          if (!current.includes(text))
            context.set('value', [...current, text])
          context.set('inputValue', '')
          return
        }
        context.set('filterQuery', '')
        // 输入串等于当前选中项的显示文本时不提交，否则值会被换成标签
        if (text === context.get('valueText'))
          return
        context.set('value', [text])
        context.set('valueText', text)
      },

      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', normalizeSelection(e.value, !!prop('multiple')))
      },

      clearValue: ({ context }) => {
        context.set('value', [])
        context.set('valueText', null)
        context.set('inputValue', '')
        context.set('filterQuery', '')
      },

      /**
       * 焦点离场时让输入串与选中值对齐：
       * 不许自定义值时把没提交的字收回去；允许自定义值时输入串本身就是值。
       */
      reconcileInput: ({ context, prop }) => {
        const multiple = !!prop('multiple')
        const text = context.get('inputValue')
        // 焦点离场即这一轮检索结束，不论输入串收不收回去
        context.set('filterQuery', '')
        if (prop('allowCustomValue')) {
          // 多选下不替用户造 token，只把残留清掉
          if (multiple) {
            context.set('inputValue', '')
            return
          }
          // 输入串等于当前选中项的显示文本时让开，否则值会被换成标签
          if (text === context.get('valueText'))
            return
          context.set('value', text === '' ? [] : [text])
          context.set('valueText', text === '' ? null : text)
          return
        }
        context.set('inputValue', multiple ? '' : (context.get('valueText') ?? ''))
      },
    },
    effects: {
      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读
      trackPosition: ({ refs, prop, context, flush }) => trackOverlayPosition({
        // 无引擎时不定位，其余照常
        engine: refs.get('position'),
        flush,
        // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着。
        // 不清的话重开会按上次的位置判「已落位」——页面滚过就在旧位置闪一帧
        clear: () => context.set('position', null),
        getAnchor: () => refs.get('getAnchorEl')(),
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => ({
          placement: prop('placement') ?? COMBOBOX_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          // positioner 渲染成 fixed，坐标系必须跟着走视口系
          strategy: 'fixed',
          // start / end 是逻辑对齐，RTL 下行内轴要翻过来
          dir: prop('dir'),
          // 落定那一侧的可用空间，connect 转成内联自定义属性给皮肤限高
          size: true,
        }),
        onResult: result => context.set('position', result),
      }),

      /**
       * 多选标签行的到达、离场与换位。标签行在盒里、输入框之前；盒经适配器的锚点 ref 取。
       */
      trackTagListMotion: ({ refs, send, flush }) => trackSelectionTagMotion({
        flush,
        list: () => refs.get('getAnchorEl')()?.querySelector<HTMLElement>(COMBOBOX_TAG_LIST_SELECTOR),
        onTracked: () => send({ type: 'TAG_LIST.TRACKED' }),
      }),

      // 列表滚到末端时请求下一页；回调与在途、禁用都在跨进末端那一下现读
      trackLoadMore: ({ refs, prop, flush }) => trackOverlayLoadMore({
        flush,
        getContainer: () => refs.get('getFloatingEl')(),
        enabled: () => !!prop('onLoadMore') && !prop('loading') && !prop('disabled'),
        onLoadMore: () => prop('onLoadMore')?.(),
      }),

      // Layer 与 DismissableLayer 共用 Presence 生命周期；退场中仍占栈顶但不再响应关闭。
      // 列表不接管焦点，因此不给焦点域；焦点离开整个组件由输入框的 blur 上报（INPUT.BLUR）。
      trackLayer: ({ refs, send, flush, state, track }) => trackPresenceResources({
        presence: refs.get('presence'),
        open: () => state.get() === 'open',
        track,
        acquire: () => trackOverlayLayer({
          // 无 DOM 环境不挂副作用，状态机照常转移
          config: refs.get('config'),
          registerLayer: refs.get('registerLayer'),
          flush,
          active: () => state.get() === 'open',
          onDismiss: (reason) => {
            // Escape 走两拍（先清高亮再收起），所以不复用 CLOSE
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
