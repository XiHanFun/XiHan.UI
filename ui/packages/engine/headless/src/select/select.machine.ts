/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 select 相关实现。

import type { PositionResult } from '@xihan-ui/core'
import type { SelectFocusIntent, SelectNode, SelectSchema } from './select.types'
import { createTypeahead, focusFirst, getTabbables, isItemDisabled, itemQuerySelector, itemValue, navigateItems, queryItems, removeLinks, resetDeclaredValue, setup } from '@xihan-ui/core'
import { sameArray as sameValues, toArray as toValues } from '../shared/collection/array'
import { trackOverlayLoadMore } from '../shared/collection/load-more'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { SELECTION_TAG_DEFAULT_MAX, trackSelectionTagMotion } from '../shared/collection/selection-tags'
import { encodeSelectionProps, valueCodecOf } from '../shared/collection/value-codec'
import { virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST } from '../shared/overlay/overlay'
import { overlayCloseOnDismiss, trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { SELECT_TAG_LIST_SELECTOR, selectItemQuery, selectItemText } from './select.anatomy'

const { createMachine } = setup<SelectSchema>()

/** 未指定 placement 时的落位；定位引擎与 connect 共用这一个缺省。 */
export const SELECT_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 未指定 maxTagCount 时多选标签最多摆几枚，其余折进 +N 那一枚；与其余多选控件同一个数。 */
export const SELECT_DEFAULT_MAX_TAG_COUNT = SELECTION_TAG_DEFAULT_MAX

/** 选中集合的不变量：单选恒为长度 ≤ 1，多选去重。公开 API 与受控入参都经这里收口。 */
function normalizeSelection(next: readonly string[], multiple: boolean): string[] {
  return multiple ? [...new Set(next)] : next.slice(0, 1)
}

// 受控缺席时原样透传 undefined，cell 据此判非受控
function normalizeInput(next: string[] | undefined, multiple: boolean): string[] | undefined {
  return next === undefined ? undefined : normalizeSelection(next, multiple)
}

const VIRTUAL_NODE_ACCESS = { value: (item: SelectNode) => item.value, disabled: (item: SelectNode) => !!item.disabled }

/**
 * 接了虚拟化桥时按完整 collection 挑锚点，返回下标；-1 表示本轮不落锚点。
 * repick 是锚点条目离场后的重挑：没有选中项可停也要落到首个可停留条目，否则没有条目认领 tabindex=0
 */
function virtualAnchorIndex(collection: readonly SelectNode[], intent: SelectFocusIntent, selection: readonly string[], loop: boolean, repick: boolean): number {
  if (intent === 'selected') {
    const index = collection.findIndex(item => selection.includes(item.value) && !item.disabled)
    if (index >= 0 || (selection.length === 0 && !repick))
      return index
    return virtualCollectionTarget(collection, null, 'first', VIRTUAL_NODE_ACCESS)?.index ?? -1
  }
  const selected = collection.find(item => selection.includes(item.value))?.value ?? null
  const from = intent === 'first' || intent === 'last' ? null : selected
  return virtualCollectionTarget(collection, from, intent, { ...VIRTUAL_NODE_ACCESS, loop })?.index ?? -1
}

export const selectMachine = createMachine({
  name: 'select',
  // 值边界：作者的值（数字、对象）在这里编成键，机器、DOM 与连打检索只认键；onValueChange 交出去时解回原值
  props: ({ props, scope }) => encodeSelectionProps(props, valueCodecOf(scope, { valueKey: props.valueKey })),
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    // 首帧即展开也算展开过：lazyMount 下列表内容照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
    // 位置结果由 trackPosition 里的引擎回填；connect 只读这里，不碰 DOM
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    // 值住在 cell 里，受控/非受控在此收口，不需要影子事件
    value: cell<string[]>(() => ({
      value: normalizeInput(toValues(prop('value')), !!prop('multiple')),
      defaultValue: normalizeSelection(toValues(prop('defaultValue')) ?? [], !!prop('multiple')),
      isEqual: sameValues,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 显示文本只能从活 DOM 取：条目文本是作者写的插槽内容，prop 里没有
    valueText: cell<string[]>(() => ({ defaultValue: [], isEqual: sameValues })),
    // 高亮锚点：不受控、不对外通知，只服务 roving tabindex 与方向键起点
    highlightedValue: cell<string | null>(() => ({ defaultValue: null })),
    focusIntent: cell<SelectFocusIntent>(() => ({ defaultValue: 'selected' })),
    returnFocus: cell<boolean>(() => ({ defaultValue: true })),
    // 按压通道：正被按住的那一个（条目按 value 记，清空按钮只记 part），与开合无关
    pressedPart: cell<'item' | 'clear-trigger' | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    tagListTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getAnchorEl: () => null,
    getTriggerEl: () => null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    // 缓冲随服务存活：收起态在 trigger 上连打、展开态在 content 上连打共用同一份
    typeahead: createTypeahead(),
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // 挂载即结算一次显示文本：defaultValue / 受控初值都得在首帧就有文字可显示
  entry: ['syncValueText'],
  // 行为资源由顶层 effect 持有：逻辑关闭后仍等 Presence 结清真实退场才归还。
  effects: ['trackLayer', 'trackTagListMotion'],
  // 开合受控时用户事件只发意图，宿主写回 open 后由 watch 派发 CONTROLLED.* 无条件回写；值受控走 cell。
  // 值这一路的 watch 只兜宿主侧写入，内部选中当场已同步过文本。
  watch: ({ track, prop, context, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    // 值清空时清空按钮随之藏起，按住它的那一下不会再来 keyup：与禁用 / 只读一道由机器自己收
    track([context.dep('value')], () => action(['syncValueText', 'releaseWhenInert']))
    track([() => prop('multiple')], () => action(['normalizeValue']))
    track([() => prop('disabled'), () => prop('readOnly')], () => action(['releaseWhenInert']))
    track([() => prop('virtualizer')], () => action(['adoptVirtualizer']))
  },
  // 只改值不动开合，收起态连打与外部 setValue 两个状态都认；只读时值改不动
  on: {
    // 按压通道：条目与清空按钮两个状态都认；禁用 / 只读不进，清空按钮在清不了时不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'TAG_LIST.TRACKED': { actions: ['markTagListTracked'] },
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': [
      { guard: 'isReadOnly' },
      { actions: ['setValue', 'syncValueText'] },
    ],
    'VALUE.CLEAR': [
      { guard: 'isReadOnly' },
      { actions: ['clearValue', 'syncValueText'] },
    ],
  },
  states: {
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控只发意图，非受控落 target 并通知。
        // 落点意图与焦点归还先记进 context：受控那一拍走 CONTROLLED.OPEN，读不到原按键事件。
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    open: {
      // 锚点在进入展开态时就位；条目常挂，此刻查到的顺序即最终顺序。
      entry: ['markOpened', 'setInitialHighlightedValue'],
      // 收起就丢缓冲，否则下次展开首字母会拼进上一轮查询串。
      // 收起即松开：按住 Enter 选中条目后浮层收起，条目随内容一起藏起，不会再来 keyup 或 blur
      exit: ['clearHighlightedValue', 'clearTypeahead', 'releasePress'],
      // 定位与触底取数只服务逻辑展开；Layer、消解与焦点资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition', 'trackLoadMore'],
      on: {
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 单选选中即关闭：先落值（cell 随即发出 onValueChange），再走与 CLOSE 相同的收口。
        // 多选只增删集合、留在展开态，让作者接着点下一项。只读时条目点不动、浮层也不收。
        'ITEM.SELECT': [
          { guard: 'isReadOnly' },
          { guard: 'isMultiple', actions: ['setValue', 'syncValueText'] },
          { guard: 'isOpenControlled', actions: ['setValue', 'syncValueText', 'setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setValue', 'syncValueText', 'setReturnFocus', 'invokeOnClose'] },
        ],
        'ITEM.HIGHLIGHT': { actions: ['setHighlightedValue'] },
        'HIGHLIGHT.CLEAR': { actions: ['clearHighlightedValue'] },
        // 高亮条目被移出 DOM，锚点悬空，就地重挑一个，否则没有条目认领 tabindex=0
        'ITEM.LOST': { actions: ['setInitialHighlightedValue'] },
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<SelectSchema>(),
      isMultiple: ({ prop }) => !!prop('multiple'),
      isReadOnly: ({ prop }) => !!prop('readOnly'),
      // 禁用与只读都改不了值，一票否决；条目自身的禁用随事件带入；清空按钮没有值可清时不进
      canPress: ({ prop, context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.START' || prop('disabled') || prop('readOnly') || e.disabled)
          return false
        return e.part === 'item' || context.get('value').length > 0
      },
    },
    actions: {
      ...controlledOpenActions<SelectSchema>({ reason: true }),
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
      // 只收自己那一下：另一个的 keyup 不该把正按着的这个松开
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
        const inert = prop('disabled') || prop('readOnly') || (part === 'clear-trigger' && context.get('value').length === 0)
        if (!part || !inert)
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      resetToDefault: (params) => {
        resetDeclaredValue(params, 'value', 'value', 'defaultValue')
        // 与 VALUE.SET、ITEM.SELECT 一样显式跟一次：内部写值路径都自己同步文本，
        // 第 69 行那条 watch 只兜宿主侧写入
        params.action(['syncValueText'])
      },

      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type === 'VALUE.SET') {
          context.set('value', normalizeSelection(toValues(e.value) ?? [], !!prop('multiple')))
          return
        }
        if (e.type !== 'ITEM.SELECT')
          return
        const current = context.get('value')
        // 多选点已选中的项即取消选中，是列表多选的通行手势
        if (prop('multiple')) {
          if (current.includes(e.value)) {
            context.set('value', current.filter(v => v !== e.value))
            return
          }
          // 选满了：只拦加选这一路，取消选中在上面已经放行
          const max = resolveMaxSelected(prop('maxSelected'))
          if (max != null && current.length >= max)
            return
          context.set('value', [...current, e.value])
          return
        }
        context.set('value', [e.value])
      },
      clearValue: ({ context }) => context.set('value', []),
      // 多选关掉时把集合截回单选的不变量，顺带把这次收缩通知出去
      normalizeValue: ({ context, prop }) => {
        const current = context.get('value')
        const next = normalizeSelection(current, !!prop('multiple'))
        if (!sameValues(current, next))
          context.set('value', next)
      },
      // 给了 collection 就按数据取文本，一次算完；没给才回到活 DOM 现查那条老路，
      // 那条路上首帧条目可能还没挂上身份标记，查不到就推迟一拍重来
      syncValueText: ({ refs, prop, context, flush }) => {
        const collection = prop('collection')
        if (collection) {
          const value = context.get('value')
          const labelOf = new Map(collection.map(node => [node.value, node.label ?? node.value]))
          // 数据里没有的那一项退回值本身：文本数组必须与 value 逐项等长对齐
          const texts = value.map(v => labelOf.get(v) ?? v)
          if (!sameValues(texts, context.get('valueText')))
            context.set('valueText', texts)
          return
        }
        const resolve = (): boolean => {
          const content = refs.get('getContentEl')()
          if (!content)
            return false
          const value = context.get('value')
          if (value.length === 0) {
            if (context.get('valueText').length > 0)
              context.set('valueText', [])
            return true
          }
          const items = queryItems(content, selectItemQuery)
          let complete = true
          // 查不到条目的那一项退回值本身：文本数组必须与 value 逐项等长对齐，
          // 否则读屏会把上一批的文字念在这一批的值上
          const texts = value.map((v) => {
            const el = items.find(item => itemValue(item) === v)
            if (el)
              return selectItemText(el)
            complete = false
            return v
          })
          if (!sameValues(texts, context.get('valueText')))
            context.set('valueText', texts)
          return complete
        }
        if (resolve())
          return
        flush(() => {
          resolve()
        })
      },
      setFocusIntent: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'OPEN' || e.type === 'TOGGLE')
          context.set('focusIntent', e.focus ?? 'selected')
      },
      // Tab 与层外交互关闭时把焦点让出，其余出口一律归还 trigger
      setReturnFocus: ({ context, event }) => {
        const e = event.current()
        const handedOff = e.type === 'CLOSE' && (e.src === 'tab' || e.src === 'interact-outside')
        context.set('returnFocus', !handedOff)
      },
      setHighlightedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.HIGHLIGHT')
          context.set('highlightedValue', e.value)
      },
      setInitialHighlightedValue: ({ refs, prop, context, state, event, flush }) => {
        // 锚点条目离场后的重挑：只在此前真有过锚点时补，判据取自机器自己的状态而不是事件类型——
        // 适配器误报时凭空补一个，会点亮一个本轮不该高亮的条目并把 Tab 位从容器上摘走
        const lost = event.current().type === 'ITEM.LOST'
        const collection = prop('collection')
        const virtualizer = prop('virtualizer')
        // 虚拟窗口淘汰持焦点节点不等于语义条目丢失；值仍在完整集合里时由桥继续交接焦点。
        if (lost && virtualizer && collection?.some(item => item.value === context.get('highlightedValue')))
          return
        const repick = lost
        if (repick) {
          if (context.get('highlightedValue') == null)
            return
          context.set('highlightedValue', null)
        }
        const pick = (): void => {
          if (collection && virtualizer) {
            const index = virtualAnchorIndex(collection, context.get('focusIntent'), context.get('value'), prop('loop') ?? true, repick)
            const item = index >= 0 ? collection[index] : undefined
            context.set('highlightedValue', item?.value ?? null)
            if (item)
              virtualizer.focusIndex(index, { align: 'auto', selector: itemQuerySelector(selectItemQuery) })
            return
          }
          const content = refs.get('getContentEl')()
          // 无 DOM 环境（纯逻辑测试）：锚点留空，状态转移不受影响
          if (!content)
            return
          const items = queryItems(content, selectItemQuery)
          const intent = context.get('focusIntent')
          // 集合按点击先后排列，锚点要的是「列表里第一个选中项」，所以按文档序现挑
          const selection = context.get('value')
          const firstSelected = items.find((el) => {
            const v = itemValue(el)
            return v != null && selection.includes(v)
          })
          const selected = itemValue(firstSelected ?? null)
          if (intent === 'selected') {
            // 没有选中值就不落锚点：焦点由焦点域兜底歇在 content 上，
            // 打开这一刻不能有条目看着像被选中；键盘入口要预落锚点得自带 first/next 意图
            if (selection.length === 0 && !repick)
              return
            // 选中项仍在集合里且可停留就停在它上面，否则退回首个可停留条目
            const current = firstSelected && !isItemDisabled(firstSelected) ? firstSelected : null
            context.set('highlightedValue', itemValue(current ?? navigateItems(items, null, 'first')))
            return
          }
          // first/last 从边界起步；next/prev 从当前选中项走一步，无选中值时同样落到边界
          const from = intent === 'first' || intent === 'last' ? null : selected
          context.set('highlightedValue', itemValue(navigateItems(items, from, intent, { loop: prop('loop') ?? true })))
        }
        pick()
        // 初始即展开时条目身份标记可能尚未写入，推迟一拍补挑；已挑到或已收起则不补
        flush(() => {
          if (state.get() === 'open' && context.get('highlightedValue') == null)
            pick()
        })
      },
      // 虚拟化的桥晚到（标准结构的那一块按需加载，或作者的 Virtualizer 晚一拍挂上）而浮层已经开着：
      // 展开那一刻按 DOM 挑锚点、焦点域落焦都扑了空——列表还不在，焦点域重试几帧就收手了。
      // 桥一到就按完整 collection 补挑一次，由桥把目标条目滚进窗口交出焦点；本轮不该有锚点
      // （指针打开且无选中值）时焦点交给认领着 Tab 位的列表本体。焦点已经停在条目上就不抢
      adoptVirtualizer: ({ prop, refs, context, state, scope, flush }) => {
        flush(() => {
          const collection = prop('collection')
          const virtualizer = prop('virtualizer')
          const content = refs.get('getContentEl')()
          if (state.get() !== 'open' || !collection || !virtualizer || !content)
            return
          const active = scope.getActiveElement()
          const inside = !!active && content.contains(active)
          if (inside && context.get('highlightedValue') != null)
            return
          const index = virtualAnchorIndex(collection, context.get('focusIntent'), context.get('value'), prop('loop') ?? true, false)
          const item = index >= 0 ? collection[index] : undefined
          if (item) {
            context.set('highlightedValue', item.value)
            virtualizer.focusIndex(index, { align: 'auto', selector: itemQuerySelector(selectItemQuery) })
            return
          }
          if (!inside)
            focusFirst(removeLinks(getTabbables(content)))
        })
      },
      clearHighlightedValue: ({ context }) => context.set('highlightedValue', null),
      clearTypeahead: ({ refs }) => refs.get('typeahead').clear(),
    },
    effects: {
      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读。
      trackPosition: ({ refs, prop, context, flush }) => trackOverlayPosition({
        // 无引擎（纯逻辑测试 / 无布局环境 / SSR）：不定位，其余照常
        engine: refs.get('position'),
        flush,
        // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着。
        // 不清的话重开会按上次的位置判「已落位」——页面滚过就在旧位置闪一帧
        clear: () => context.set('position', null),
        getAnchor: () => refs.get('getAnchorEl')(),
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => ({
          placement: prop('placement') ?? SELECT_DEFAULT_PLACEMENT,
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
      // 列表滚到末端时请求下一页；回调与在途、失败、禁用都在跨进末端那一下现读
      trackLoadMore: ({ refs, prop, flush }) => trackOverlayLoadMore({
        flush,
        getContainer: () => refs.get('getFloatingEl')(),
        enabled: () => !!prop('onLoadMore') && !prop('loading') && !prop('error') && !prop('disabled'),
        onLoadMore: () => prop('onLoadMore')?.(),
      }),
      // Layer、DismissableLayer、FocusScope 与视觉 Presence 共享同一租约：逻辑关闭后内容
      // 已 inert，但资源仍留在顶层，直到真实 CSS 退场结束才逆序释放。
      /**
       * 多选标签行的到达、离场与换位。标签行在触发器里；触发按钮经适配器的 ref 取。
       */
      trackTagListMotion: ({ refs, send, flush }) => trackSelectionTagMotion({
        flush,
        list: () => refs.get('getTriggerEl')()?.querySelector<HTMLElement>(SELECT_TAG_LIST_SELECTOR),
        onTracked: () => send({ type: 'TAG_LIST.TRACKED' }),
      }),
      trackLayer: ({ refs, context, send, flush, scope, state, track }) => {
        return trackPresenceResources({
          presence: refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => trackOverlayLayer({
            config: refs.get('config'),
            registerLayer: refs.get('registerLayer'),
            flush,
            active: () => state.get() === 'open',
            onDismiss: overlayCloseOnDismiss(send),
            focusScope: {
              // 每次读最新 ref，容器晚一拍就位也能命中
              container: () => refs.get('getContentEl')(),
              // 列表族不陷焦点也不回绕：Tab 能走出去，走出去即由消解层判定是否关闭
              trapped: () => false,
              loop: false,
              // 显式指定落焦点，两种落点都不交给 Tab 序列探测：探测会过滤掉写成 <a> 的条目，
              // 也会把焦点送给作者放进浮层的输入框。
              initialFocus: () => {
                const content = refs.get('getContentEl')()
                if (!content)
                  return null
                const anchor = context.get('highlightedValue')
                if (anchor != null)
                  return queryItems(content, selectItemQuery).find(el => itemValue(el) === anchor) ?? null
                // 本轮该有锚点却还没挑出来（条目身份标记晚一拍写上）：返回 null 让焦点域重试，
                // 别滑到容器上定死——落焦一旦成功就不再重试
                if (!(context.get('focusIntent') === 'selected' && context.get('value').length === 0))
                  return null
                // 确实不该有锚点（指针打开且无选中值）：焦点歇在列表容器上，它此刻正认领着 Tab 位
                return content
              },
              restoreFocus: () => context.get('returnFocus'),
              // 归还落点显式给 trigger：指针打开那一刻焦点未必真在它身上（Safari 点按不给按钮焦点），
              // 靠焦点域的创建前快照会把 Escape 之后的 Tab 起点丢到 body 上
              restoreTarget: () => refs.get('getTriggerEl')(),
            },
          }),
          flush,
          scope,
        })
      },
    },
  },
})
