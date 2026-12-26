/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params, PositionResult } from '@xihan-ui/core'
import type { ComboboxFocusIntent, ComboboxNode, ComboboxPressedPart, ComboboxSchema } from './combobox.types'
import { isItemDisabled, itemValue, navigateItems, queryItems, resetDeclaredValue, setup } from '@xihan-ui/core'
import { normalizeSelectionValues, sameArray as sameValues, toggleArrayValue, toArray as toValues } from '../shared/collection/array'
import { trackOverlayLoadMore } from '../shared/collection/load-more'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { trackSelectionTagMotion } from '../shared/collection/selection-tags'
import { encodeSelectionProps, originalNode, valueCodecOf } from '../shared/collection/value-codec'
import { virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { retainPointerRest } from '../shared/dom/pointer-rest'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { revealInOverlay } from '../shared/overlay/reveal-item'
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
  // 没给 collection：候选在活 DOM 里，机器这一层无从筛
  if (!collection)
    return undefined
  return filterComboboxNodes(collection, comboboxFilterQuery(context.get('inputValue'), context.get('filterQuery')), prop('filter'))
}

/** 打字换了一批候选：列表滚回第一条，免得还停在上一批滚到的位置、看不见最前面的匹配。 */
function scrollResultsToStart({ refs, prop }: Params<ComboboxSchema>, collection: readonly ComboboxNode[] | undefined): void {
  const virtualizer = prop('virtualizer')
  // 虚拟列表：滚动面在虚拟器手里；一条都没匹配时没有可滚到的
  if (collection && virtualizer) {
    if (collection.length > 0)
      virtualizer.scrollToIndex(0, { align: 'start' })
    return
  }
  const content = refs.get('getContentEl')()
  if (content)
    content.scrollTop = 0
}

/**
 * 筛过之后高亮的候选还在：列表滚回开头后再把它带进视野，接着按方向键看得见从哪一条走起。
 * 只给打字之前就有的高亮用：那时浮层早已定位好，scrollIntoView 不会牵动页面。
 */
function revealKeptHighlight({ refs, prop, context }: Params<ComboboxSchema>, collection: readonly ComboboxNode[] | undefined): void {
  const highlighted = context.get('highlightedValue')
  // 没有高亮，或刚才那条已被筛掉
  if (highlighted == null)
    return
  const virtualizer = prop('virtualizer')
  // 虚拟列表：候选未必在 DOM 里，按它在新结果里的位置请虚拟器滚
  if (collection && virtualizer) {
    virtualizer.scrollToIndex(collection.findIndex(item => item.value === highlighted), { align: 'auto' })
    return
  }
  const content = refs.get('getContentEl')()
  // 列表还没挂上
  if (!content)
    return
  queryItems(content, comboboxItemQuery).find(el => itemValue(el) === highlighted)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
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
    // 用户改过字没有：没改过时输入框跟着选中项的文字走。给了 defaultInputValue 即作者写的字，同样不替他改
    inputEdited: cell<boolean>(() => ({ defaultValue: prop('defaultInputValue') !== undefined })),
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
  effects: ['trackLayer', 'trackTagListMotion', 'trackPointerRest'],
  // 挂载即按选中值结算一次显示文本，并据此把输入框填成选中项的文字
  entry: ['syncValueText', 'followValueText'],
  // 订阅外部写入：开合受控时回写状态；值或候选变了重算显示文本，输入框跟上；值、输入串、禁用、只读、加载变化时松开已失效的按压
  watch: ({ track, prop, context, action }) => {
    // 开合受控时用户事件只发意图、不自改状态；宿主写回 open 后由这里派发影子事件无条件回写
    track([() => prop('open')], () => action(['syncOpen']))
    // 这条 watch 只兜宿主侧的写入，内部选中当场就同步过文本。
    // 值与输入串都空了清空按钮随之藏起，按住它的那一下不会再来 keyup：与禁用 / 只读 / 加载一道由机器自己收
    track([context.dep('value')], () => action(['syncValueText', 'followValueText', 'releaseWhenInert']))
    // 候选常比选中值晚到（远程取数）、也会改名（换语言）：选中项的文字随之重算
    track([() => prop('collection')], () => action(['syncValueText', 'followValueText']))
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
    'VALUE.SET': { actions: ['setValue', 'syncValueText', 'followValueText'] },
    'VALUE.CLEAR': { actions: ['clearValue'] },
    'INPUT.SET': { actions: ['setInputValue'] },
    'ITEMS.SYNC': { actions: ['syncItems', 'adoptLateItems'] },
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
        // 与 OPEN 相同：受控时只发意图，否则转入展开并通知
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
        // Enter 收下自定义输入串：多选收完不收起、可接着筛；单选与 CLOSE 一样收起，受控时只发意图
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
        // 事件不对、整个控件禁用 / 只读 / 加载中，或这一候选自己禁用：都不进按压态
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
      // 记下按住的是哪个部件；候选还记它的 value，两个按钮没有 value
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
      // 按住途中控件变得不可操作（禁用、只读、加载中、清空钮没东西可清）：替它松开
      releaseWhenInert: ({ context, prop }) => {
        const part = context.get('pressedPart')
        const inert = prop('disabled') || prop('readOnly') || prop('loading')
          || (part === 'clear-trigger' && context.get('value').length === 0 && context.get('inputValue') === '')
        // 没按着任何部件，或部件仍可操作：不用管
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
        params.context.reset('inputEdited')
        params.context.reset('highlightedValue')
        params.action(['syncValueText', 'followValueText'])
      },

      // 记下展开后高亮的落点意图：OPEN / TOGGLE 带什么记什么，打字展开则记 none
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

      // 展开时按落点意图挑初始高亮：none 不挑，selected 停在选中项，first / last 取列表两端；初始即展开时再补挑一次
      setInitialHighlightedValue: ({ refs, prop, context, state, flush }) => {
        // 挑一次高亮：给了 collection 按数据挑，否则读活 DOM
        const pick = (): void => {
          const intent = context.get('focusIntent')
          // 不预选：高亮置空
          if (intent === 'none') {
            context.set('highlightedValue', null)
            return
          }
          const collection = visibleCollection({ prop, context })
          const virtualizer = prop('virtualizer')
          // 虚拟列表：候选未必在 DOM 里，按数据挑，并把高亮条滚进视野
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
            // 挑到了才滚动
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
          // 仍是展开态却还没挑中（候选刚挂上）：再挑一次
          if (state.get() === 'open' && context.get('highlightedValue') == null)
            pick()
        })
      },

      // 指针或键盘移动高亮：记下新的高亮候选
      setHighlightedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.HIGHLIGHT')
          context.set('highlightedValue', e.value)
      },

      clearHighlightedValue: ({ context }) => context.set('highlightedValue', null),

      // 输入串变化：输入串与检索词（用户打的那段字）一起记下，此后输入框不再跟随选中项，直到失焦或选定
      setInputValue: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'INPUT.CHANGE' && e.type !== 'INPUT.SET')
          return
        context.set('inputEdited', true)
        context.set('inputValue', e.value)
        context.set('filterQuery', e.value)
      },

      /**
       * 候选集合重新结算：条数供空态节点用，同时把悬空的高亮摘掉。
       * 没给 filter 时过滤是调用方做的，机器无从预知何时变，所以适配器每次提交完 DOM 都要发一次 ITEMS.SYNC。
       */
      syncItems: ({ refs, prop, context, event }) => {
        const collection = visibleCollection({ prop, context })
        // 给了 collection：条数按筛过的数据算，不读 DOM
        if (collection) {
          context.set('itemCount', collection.length)
          const highlighted = context.get('highlightedValue')
          // 高亮的候选已被筛出列表：摘掉，免得 aria-activedescendant 指向不存在的节点
          if (highlighted != null && !collection.some(item => item.value === highlighted))
            context.set('highlightedValue', null)
          return
        }
        const content = refs.get('getContentEl')()
        // 列表还没挂上：先不结算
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
       * 输入串变化后的收尾：结算条数、列表滚回开头、按 inputBehavior 处置高亮与补全。
       * 必须推迟一拍：没给 filter 时调用方要等收到 onInputValueChange 才重渲，此刻查到的是旧候选。
       * 内联补全只改输入框，不改检索词：补出整段文字后候选仍按用户打的那几个字筛。
       */
      refreshAfterInput: (params) => {
        const { refs, prop, context, state, event, flush } = params
        const e = event.current()
        // 删字时不做内联补全，否则退格补回来、字永远删不掉
        const deleting = e.type === 'INPUT.CHANGE' && !!e.deleting
        flush(() => {
          // 已收起：不再收尾
          if (state.get() !== 'open')
            return
          const collection = visibleCollection({ prop, context })
          // 数据驱动：条数、高亮与内联补全都按数据算，不读 DOM
          if (collection) {
            context.set('itemCount', collection.length)
            scrollResultsToStart(params, collection)
            const behavior = prop('inputBehavior') ?? 'none'
            // 不预选：只把已被筛掉的高亮摘掉
            if (behavior === 'none') {
              const highlighted = context.get('highlightedValue')
              if (highlighted != null && !collection.some(item => item.value === highlighted))
                context.set('highlightedValue', null)
              revealKeptHighlight(params, collection)
              return
            }
            const index = collection.findIndex(item => !item.disabled)
            const first = index >= 0 ? collection[index] : undefined
            context.set('highlightedValue', first?.value ?? null)
            // 有首个候选时把它滚进虚拟列表的视野
            if (first)
              prop('virtualizer')?.scrollToIndex(index, { align: 'auto' })
            // 不是内联补全、没有候选，或正在删字：不补全
            if (behavior !== 'autocomplete' || !first || deleting)
              return
            const typed = context.get('inputValue')
            const text = first.label ?? first.value
            // 输入为空、候选文字不比已输入的长，或不以已输入部分开头：不补全
            if (typed === '' || text.length <= typed.length || !text.toLowerCase().startsWith(typed.toLowerCase()))
              return
            const input = refs.get('getInputEl')()
            // 输入框还没挂上
            if (!input)
              return
            context.set('inputValue', text)
            input.value = text
            input.setSelectionRange?.(typed.length, text.length)
            return
          }
          const content = refs.get('getContentEl')()
          // 列表还没挂上
          if (!content)
            return
          const items = queryItems(content, comboboxItemQuery)
          context.set('itemCount', items.length)
          scrollResultsToStart(params, undefined)

          const behavior = prop('inputBehavior') ?? 'none'
          // 不预选：只把已被筛掉的高亮摘掉
          if (behavior === 'none') {
            const highlighted = context.get('highlightedValue')
            if (highlighted != null && !items.some(el => itemValue(el) === highlighted))
              context.set('highlightedValue', null)
            revealKeptHighlight(params, undefined)
            return
          }

          const first = navigateItems(items, null, 'first')
          context.set('highlightedValue', itemValue(first))
          // 不是内联补全、没有候选，或正在删字：不补全
          if (behavior !== 'autocomplete' || !first || deleting)
            return

          // 内联补全：把输入框补成首个候选的文本，补出的那段设为选区；
          // 只在候选文本以已输入部分开头时补，否则会把用户打的字整段换掉
          const typed = context.get('inputValue')
          const text = comboboxItemText(first)
          // 输入为空、候选文字不比已输入的长，或不以已输入部分开头：不补全
          if (typed === '' || text.length <= typed.length || !text.toLowerCase().startsWith(typed.toLowerCase()))
            return
          const input = refs.get('getInputEl')()
          // 输入框还没挂上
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
          // 每个已选项取一份文字：数据里查到取 label，活 DOM 里查到取条目文字，都查不到记为未结算
          for (const v of context.get('value')) {
            const node = collection?.find(item => item.value === v)
            const el = node ? null : items.find(item => itemValue(item) === v)
            const label = node ? (node.label ?? node.value) : el ? comboboxItemText(el) : undefined
            // 这一项暂时查不到（被宿主筛出候选或条目还没挂上）：保留旧文字，标记未结算
            if (label === undefined) {
              settled = false
              continue
            }
            // 文字有变化才换新对象
            if (next[v] !== label)
              next = { ...next, [v]: label }
          }
          // 有新文字才写回
          if (next !== known)
            context.set('valueLabels', next)
          return settled
        }
        // 候选里没有这一项时的文字：被宿主筛出候选的取记下的；从没见过的，允许自定义值时值就是文字，否则等候选到了再算
        const absentText = (only: string): string | null => context.get('valueLabels')[only] ?? (prop('allowCustomValue') ? only : null)
        // 算单选的显示文本：返回 true 表示已算完，false 表示条目还没挂上、要再来一次；last 为真即最后一次，查不到也给个结果
        const resolve = (last: boolean): boolean => {
          const value = context.get('value')
          const only = value[0]
          // 多选没有「那一个」显示文本，恒为空；输入串在多选下只是筛选用的草稿
          if (value.length !== 1 || only === undefined) {
            context.set('valueText', null)
            return true
          }
          const collection = prop('collection')
          // 给了 collection：直接按数据取文字
          if (collection) {
            const node = collection.find(item => item.value === only)
            context.set('valueText', node ? node.label ?? node.value : absentText(only))
            return true
          }
          const content = refs.get('getContentEl')()
          const el = content ? queryItems(content, comboboxItemQuery).find(item => itemValue(item) === only) : undefined
          // 没找到条目
          if (!el) {
            // 分离态（lazyMount 没展开过或 unmountOnExit 已收起）：不再等，取记下的文字，没记过就用值本身
            if (detached()) {
              context.set('valueText', context.get('valueLabels')[only] ?? only)
              return true
            }
            // 条目本该已挂上：先返回 false 等下一拍，再查不到就不留上一个选中项的文字
            if (last)
              context.set('valueText', absentText(only))
            return last
          }
          context.set('valueText', comboboxItemText(el))
          return true
        }
        const labelsSettled = remember()
        // 显示文本与已选项的文字都算完就结束，否则推迟一拍再算一遍
        if (resolve(false) && labelsSettled)
          return
        flush(() => {
          remember()
          resolve(true)
        })
      },

      /**
       * 输入框跟上单选选中项的文字：挂载、宿主换了选中值、候选晚到或改名、表单重置后都要对一次。
       * 多选的输入框只用来检索，受控的输入串归宿主，都不跟。
       */
      followValueText: ({ prop, context, flush }) => {
        if (prop('multiple') || prop('inputValue') !== undefined)
          return
        // 把此刻算出的选中项文字写进输入框，没有选中项或还查不到文字时为空
        const follow = (): void => {
          // 用户改过字就不动，连删空也算：远程搜索每打一个字候选都会换，这时填回去字就删不掉
          if (context.get('inputEdited'))
            return
          context.set('inputValue', context.get('valueText') ?? '')
        }
        follow()
        // 手写的候选可能要等一拍才结算得出文字
        flush(follow)
      },

      /**
       * 手写的候选晚到：选中项的文字还没见过，趁这次候选提交进 DOM 再查一次。
       * 给了 collection 的由 watch 跟着数据走；见过文字的不再查，候选每次提交都会走到这里。
       */
      adoptLateItems: ({ prop, context, action }) => {
        const only = context.get('value')[0]
        // 数据驱动、多选、没有选中项，或文字已见过：都不用查
        if (prop('collection') || prop('multiple') || only === undefined || context.get('valueLabels')[only] !== undefined)
          return
        action(['syncValueText', 'followValueText'])
      },

      // 选中一个候选：多选按点选切换，单选直接覆盖；顺带记下它的文字并重置检索词
      selectItem: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.SELECT')
          return
        // 多选选满了：只拦加选这一路，取消选中照常放行
        if (prop('multiple') && !context.get('value').includes(e.value)) {
          const max = resolveMaxSelected(prop('maxSelected'))
          // 已选满：不再加选
          if (max != null && context.get('value').length >= max)
            return
        }
        // 文字在事件那一刻取好带过来：选完这一项常常就被宿主筛出候选，之后查不到了
        if (e.label != null && context.get('valueLabels')[e.value] !== e.label)
          context.set('valueLabels', { ...context.get('valueLabels'), [e.value]: e.label })
        // 选完这一项就不再按刚才打的字筛：多选接着筛下一个从全集起，单选再展开看到全部候选
        context.set('filterQuery', '')
        context.set('inputEdited', false)
        const current = context.get('value')
        // 多选：点已选的取消，没选的加入
        if (prop('multiple')) {
          context.set('value', toggleArrayValue(current, e.value))
          // 多选选完接着筛下一个：输入串清空，候选回到未过滤的全集
          context.set('inputValue', '')
          return
        }
        context.set('value', [e.value])
        // 文本由调用方在事件那一刻取好带过来，条目随后可能被过滤掉就查不到了
        context.set('valueText', e.label ?? null)
        context.set('inputValue', e.label ?? e.value)
      },

      // Enter 把输入串收成值，只在允许自定义值时生效：多选追加一项，单选替换当前值
      commitInputValue: ({ context, prop }) => {
        if (!prop('allowCustomValue'))
          return
        const text = context.get('inputValue')
        // 输入串为空：没有可收的
        if (text === '')
          return
        const current = context.get('value')
        if (prop('multiple')) {
          // 选满了造不出新的一项：输入串原样留着，不替用户吞掉
          const max = resolveMaxSelected(prop('maxSelected'))
          if (!current.includes(text) && max != null && current.length >= max)
            return
          context.set('filterQuery', '')
          // 已经选过同样的文字就不重复加
          if (!current.includes(text))
            context.set('value', [...current, text])
          context.set('inputValue', '')
          return
        }
        context.set('filterQuery', '')
        context.set('inputEdited', false)
        // 输入串等于当前选中项的显示文本时不提交，否则值会被换成标签
        if (text === context.get('valueText'))
          return
        context.set('value', [text])
        context.set('valueText', text)
      },

      // 外部整组设值：按单选 / 多选规则归一
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', normalizeSelectionValues(e.value, !!prop('multiple')))
      },

      // 清空：值、显示文本、输入串与检索词一并归零
      clearValue: ({ context }) => {
        context.set('value', [])
        context.set('valueText', null)
        context.set('inputValue', '')
        context.set('filterQuery', '')
        context.set('inputEdited', false)
      },

      /**
       * 焦点离场时让输入串与选中值对齐：
       * 不许自定义值时把没提交的字收回去；允许自定义值时输入串本身就是值。
       */
      reconcileInput: ({ context, prop }) => {
        const multiple = !!prop('multiple')
        const text = context.get('inputValue')
        const edited = context.get('inputEdited')
        // 焦点离场即这一轮检索结束，不论输入串收不收回去
        context.set('filterQuery', '')
        context.set('inputEdited', false)
        if (prop('allowCustomValue')) {
          // 多选下不替用户造 token，只把残留清掉
          if (multiple) {
            context.set('inputValue', '')
            return
          }
          // 用户没改过字：没有可收的。手写的候选还没到时输入框是空的，收下去会把选中值清掉。
          // 受控的输入串由宿主写，分不出是不是用户改的，照常往下比
          if (!edited && prop('inputValue') === undefined)
            return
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
      // 记鼠标停在哪、最近用的是不是键盘：连接层据此认出鼠标没动时浏览器补发的指针事件
      trackPointerRest: ({ scope }) => retainPointerRest(scope),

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
        options: () => overlayPositionOptions({
          placement: prop('placement') ?? COMBOBOX_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
          size: true,
        }),
        onResult: result => context.set('position', result),
        // 打开时露出高亮的那一条：已选项或键盘打开落到的那一条
        reveal: floating => revealInOverlay(floating, queryItems(refs.get('getContentEl')(), comboboxItemQuery).find(el => itemValue(el) === context.get('highlightedValue'))),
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
          // 消解层上报的关闭原因：Escape 走两拍，层外聚焦交给输入框失焦处理，其余按层外交互收起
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
