/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionFn, PositionResult } from '@xihan-ui/core'
import type { BranchLoadPort } from '../shared/collection/lazy-branch'
import type { TreeVisibleNode } from '../tree'
import type { TreeSelectFocusIntent, TreeSelectNode, TreeSelectPressedPart, TreeSelectSchema } from './tree-select.types'
import { cascadeToggle, collapseChecked, createTypeahead, isItemDisabled, itemQuerySelector, itemValue, navigateItems, queryItems, resetDeclaredValue, setup } from '@xihan-ui/core'
import { sameArray as sameValues, toggleArrayValue, toArray as toValues, uniqueArray as unique } from '../shared/collection/array'
import { awaitsExpandAll, expandableBranches, seedExpandedValue } from '../shared/collection/expand-all'
import {
  abortBranchLoads,
  beginBranchLoad as beginLazyBranchLoad,
  cancelBranchLoad as cancelLazyBranchLoad,
  cancelBranchLoads as cancelLazyBranchLoads,
  findLazyNode,
  isLazyBranch,
  resolveLazyCollection,
  syncBranchLoads as syncLazyBranchLoads,
} from '../shared/collection/lazy-branch'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { scrollResultsToStart } from '../shared/collection/results-scroll'
import { trackSelectionTagMotion } from '../shared/collection/selection-tags'
import { virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { attachDisclosureMotion } from '../shared/disclosure/disclosure-motion'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { dismissCloseSrc, reclaimLostFocus, trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { revealInOverlay } from '../shared/overlay/reveal-item'
import { flattenTree } from '../tree'
import { TREE_SELECT_TAG_LIST_SELECTOR, treeSelectAnatomy, treeSelectBranchQuery, treeSelectItemQuery } from './tree-select.anatomy'
import { resolveTreeSelectSearch } from './tree-select.search'

const { createMachine } = setup<TreeSelectSchema>()

/** 未指定 placement 时的落位；定位引擎与 connect 共用这一个缺省。 */
export const TREE_SELECT_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 选中集合的不变量：单选恒为长度 ≤ 1，多选去重。公开 API 与内部写入都经这里收口。 */
function normalizeSelection(next: readonly string[], multiple: boolean): string[] {
  return multiple ? [...new Set(next)] : next.slice(0, 1)
}

/** 节点是懒分支的唯一判据：明确有孩子但孩子尚未在 collection 里。 */
export function isTreeSelectLazyBranch(node: TreeSelectNode): boolean {
  return isLazyBranch(node)
}

/** 按值在数据树里找节点（取回的子项也算）；找不到返回 null。 */
export function findTreeSelectNode(
  nodes: readonly TreeSelectNode[],
  value: string,
  loadedChildren: Readonly<Record<string, TreeSelectNode[]>> = {},
): TreeSelectNode | null {
  return findLazyNode(nodes, value, loadedChildren)
}

/**
 * 给 connect 与动作共用的有效树。只在懒分支上补 children=[]，所以空目录与叶子不会混淆；
 * 取回的数据留在 context，宿主无需为了单个分支结果重建 collection。
 */
export function resolveTreeSelectCollection(
  collection: readonly TreeSelectNode[],
  loadedChildren: Readonly<Record<string, TreeSelectNode[]>>,
): TreeSelectNode[] {
  return resolveLazyCollection(collection, loadedChildren)
}

type TreeSelectActionParams = Parameters<ActionFn<TreeSelectSchema>>[0]

/**
 * 此刻摊平用的那份树与展开集合：搜索视图里是裁剪后的树与它自己的展开集合，
 * 否则是有效树与作者的 expandedValue。connect 与动作都经这里取，两边算出的可见行才一致。
 */
function treeSelectView(
  prop: TreeSelectActionParams['prop'],
  context: TreeSelectActionParams['context'],
): { nodes: TreeSelectNode[], expanded: string[], searching: boolean } {
  const nodes = resolveTreeSelectCollection(prop('collection') ?? [], context.get('loadedChildren'))
  const search = resolveTreeSelectSearch(nodes, {
    searchable: !!prop('searchable'),
    inputValue: context.get('inputValue'),
    filter: prop('filter'),
  })
  return search
    ? { nodes: search.nodes, expanded: context.get('searchExpanded'), searching: true }
    : { nodes, expanded: context.get('expandedValue'), searching: false }
}

/** 懒分支取数接到本组件的 context、prop 与 refs 上；取数本身是与树共用的一套。 */
function branchLoadPort(params: TreeSelectActionParams): BranchLoadPort<TreeSelectNode> {
  const { context, prop, refs, scope } = params
  return {
    component: 'TreeSelect',
    collection: () => prop('collection') ?? [],
    loadedChildren: () => context.get('loadedChildren'),
    setLoadedChildren: next => context.set('loadedChildren', next),
    loads: () => context.get('branchLoads'),
    setLoads: next => context.set('branchLoads', next),
    loadChildren: () => prop('loadChildren'),
    onStart: details => prop('onBranchLoadStart')?.(details),
    onLoad: details => prop('onBranchLoad')?.(details),
    onError: details => prop('onBranchLoadError')?.(details),
    runtime: {
      controllers: refs.get('branchLoadControllers'),
      sequence: refs.get('branchLoadSequence'),
      owners: refs.get('branchLoadOwners'),
    },
    createAbortController: () => new (scope.getWin().AbortController)(),
  }
}

/** 为一个分支发起取数；force 为 true 是显式重试，失败过的也重发。 */
function beginBranchLoad(params: TreeSelectActionParams, value: string, force: boolean): void {
  beginLazyBranchLoad(branchLoadPort(params), value, force)
}

/** 中止一个分支在途的取数，相位回到 idle。 */
function cancelBranchLoad(params: TreeSelectActionParams, value: string): void {
  cancelLazyBranchLoad(branchLoadPort(params), value)
}

/** 中止除 except 以外所有分支在途的取数。 */
function cancelBranchLoads(params: TreeSelectActionParams, except: ReadonlySet<string> = new Set()): void {
  cancelLazyBranchLoads(branchLoadPort(params), except)
}

/** 节点身份所在的两个部件：虚拟窗口交接焦点时按它在条目外壳里找节点。 */
export const TREE_SELECT_NODE_SELECTOR = `${itemQuerySelector(treeSelectBranchQuery)}, ${itemQuerySelector(treeSelectItemQuery)}`

/**
 * 按可见行的顺序取出对应的节点元素（分支与叶子合并后按行序排），只在事件那一刻读活 DOM；容器还没挂上返回空数组。
 * 顺序不取文档序：收起分支的子节点仍留在文档里，按文档序走会走进看不见的子树。
 */
export function treeSelectNodeEls(
  container: HTMLElement | null,
  rows: readonly TreeVisibleNode[],
): HTMLElement[] {
  // 容器还没挂上
  if (!container)
    return []
  const byValue = new Map<string, HTMLElement>()
  // 分支与叶子各查一遍，建成 value → 元素 的对照表
  for (const el of [...queryItems(container, treeSelectBranchQuery), ...queryItems(container, treeSelectItemQuery)]) {
    const value = itemValue(el)
    // 取不出值的元素跳过；同一个值出现多次只认第一个
    if (value != null && !byValue.has(value))
      byValue.set(value, el)
  }
  return rows
    .map(row => byValue.get(row.value))
    .filter((el): el is HTMLElement => el != null)
}

/** 按值取节点元素，不问可见与否：收起子树里的节点仍在文档中，只是带着 hidden。 */
export function findTreeSelectNodeEl(container: HTMLElement | null, value: string | null): HTMLElement | null {
  // 容器没挂上或没给值：查不到
  if (!container || value == null)
    return null
  // 分支与叶子的查询各试一遍
  for (const q of [treeSelectBranchQuery, treeSelectItemQuery]) {
    const hit = queryItems(container, q).find(el => itemValue(el) === value)
    // 命中就返回
    if (hit)
      return hit
  }
  return null
}

/**
 * 虚拟窗口下展开那一刻的锚点：DOM 只有窗口里那几行，按可见行的数据挑，判据与 DOM 那一路相同。
 * selected 意图停在首个可停留的选中行，没有选中值不落锚点（补挑时退回首个可用行）；
 * first / last 从边界起步，next / prev 从首个选中值走一步。
 */
function virtualAnchorIndex(
  rows: readonly TreeVisibleNode[],
  intent: TreeSelectFocusIntent,
  selected: readonly string[],
  options: { repick: boolean, disabled: (value: string) => boolean, loop: boolean },
): number {
  const nav = { value: (row: TreeVisibleNode) => row.value, disabled: (row: TreeVisibleNode) => options.disabled(row.value) }
  // 展开时落在选中行上
  if (intent === 'selected') {
    // 没有选中值且不是补挑：不落锚点
    if (selected.length === 0 && !options.repick)
      return -1
    const current = rows.findIndex(row => selected.includes(row.value) && !options.disabled(row.value))
    // 选中行可停留就停在它上面；否则退回首个可用行
    if (current >= 0)
      return current
    return virtualCollectionTarget(rows, null, 'first', nav)?.index ?? -1
  }
  const from = intent === 'first' || intent === 'last' ? null : (selected[0] ?? null)
  return virtualCollectionTarget(rows, from, intent, { ...nav, loop: options.loop })?.index ?? -1
}

// 选中集合与展开集合都住在 context 的 cell 里，受控/非受控在 cell 收口，这两路不需要影子事件。
// 开合编进 FSM 状态，走守卫对加 CONTROLLED.* 影子事件加 watch 那一套。
export const treeSelectMachine = createMachine({
  name: 'tree-select',
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    // 首帧即展开也算展开过：lazyMount 下树照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
    // 位置结果由 trackPosition 里的引擎回填；connect 只读这里，不碰 DOM
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    value: cell<string[]>(() => ({
      value: toValues(prop('value')),
      defaultValue: toValues(prop('defaultValue')) ?? [],
      isEqual: sameValues,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    expandedValue: cell<string[]>(() => ({
      value: prop('expandedValue'),
      // 写成 getter：受控判定每次读值都会重求这份参数，全部展开要走一遍整棵树，只在建值与重置时才算
      get defaultValue() {
        return seedExpandedValue({
          collection: prop('collection'),
          defaultExpandAll: prop('defaultExpandAll'),
          defaultExpandedValue: prop('defaultExpandedValue'),
        })
      },
      isEqual: sameValues,
      onChange: value => prop('onExpandedValueChange')?.({ value }),
    })),
    // 焦点锚点不受控、不对外通知：它只服务 roving tabindex 与方向键起点
    focusedValue: cell<string | null>(() => ({ defaultValue: null })),
    focusIntent: cell<TreeSelectFocusIntent>(() => ({ defaultValue: 'selected' })),
    returnFocus: cell<boolean>(() => ({ defaultValue: true })),
    branchLoads: cell(() => ({ defaultValue: {} })),
    loadedChildren: cell(() => ({ defaultValue: {} })),
    renderedNodeCount: cell<number>(() => ({ defaultValue: 0 })),
    // 检索词与搜索视图的展开集合：都不受控，收起浮层即清空
    inputValue: cell<string>(() => ({ defaultValue: '' })),
    searchExpanded: cell<string[]>(() => ({ defaultValue: [], isEqual: sameValues })),
    // 按压通道：正被按住的那一个（节点按 value 记、叶子行与分支行分开认，清空按钮只记部件），与开合无关
    pressedPart: cell<TreeSelectPressedPart | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    tagListTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: ({ prop }) => ({
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getAnchorEl: () => null,
    getTriggerEl: () => null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    typeahead: createTypeahead(),
    branchLoadControllers: new Map(),
    branchLoadSequence: { n: 0 },
    branchLoadOwners: new Map(),
    expandAllPending: awaitsExpandAll({
      collection: prop('collection'),
      defaultExpandAll: prop('defaultExpandAll'),
      defaultExpandedValue: prop('defaultExpandedValue'),
      expandedValue: prop('expandedValue'),
    }),
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // 开合受控时用户事件只发意图，宿主写回 open 后由 watch 派发 CONTROLLED.* 无条件回写；
  // 值与展开集合受控走 cell。
  watch: ({ track, prop, context, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    // 外部删掉或补齐分支时，运输中的旧请求必须失效，不能把结果写回已不存在的数据树。
    track([() => prop('collection')], () => action(['syncBranchLoads', 'seedExpandAll']))
    // 受控 expandedValue、初始 defaultExpandedValue 与 API 改写共用这一个入口。
    track([context.dep('expandedValue')], () => action(['loadExpandedBranches']))
    // 值清空时清空按钮随之藏起，按住它的那一下不会再来 keyup：与禁用 / 只读 / 加载一道由机器自己收
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('loading')], () => action(['releaseWhenInert']))
    track([context.dep('value')], () => action(['releaseWhenInert']))
  },
  // 请求控制器随服务存活，但浮层或分支收起会主动中止；Layer、消解与焦点资源延迟到 Presence 完成。
  effects: ['trackBranchLoads', 'trackLayer', 'trackTagListMotion'],
  // 这几件事与开合无关，两个状态里都得认；展开态另行声明的 NODE.SELECT 会盖过这里那一条。
  on: {
    // 按压通道：三个部件两个状态都认；禁用 / 只读 / 加载不进，清空按钮在清不了时不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'TAG_LIST.TRACKED': { actions: ['markTagListTracked'] },
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': { actions: ['setValue'] },
    'VALUE.CLEAR': { actions: ['clearValue'] },
    'EXPANDED.SET': { actions: ['setExpanded'] },
    'BRANCH.EXPAND': { actions: ['loadExpandedBranch', 'expandBranch'] },
    'BRANCH.COLLAPSE': { actions: ['collapseBranch'] },
    'BRANCH.TOGGLE': { actions: ['loadExpandedBranch', 'toggleBranch'] },
    'BRANCH.RETRY': { actions: ['retryBranch'] },
    'NODE.MOUNT': { actions: ['syncRenderedNodes'] },
    'NODE.UNMOUNT': { actions: ['syncRenderedNodes'] },
    'NODES.SYNC': { actions: ['syncRenderedNodes'] },
    'NODE.FOCUS': { actions: ['setFocusedValue'] },
    'NODE.SELECT': { actions: ['selectNode'] },
    'INPUT.CHANGE': { actions: ['setInputValue', 'scrollToFirstResult'] },
  },
  states: {
    // closed：浮层收起，也是缺省的初始态
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控只发意图，非受控落 target 并通知。
        // 落点意图与焦点归还先记进 context：受控那一拍走 CONTROLLED.OPEN，读不到原按键事件。
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen', 'resumeBranchLoads'] },
        ],
        // 受控时只发开的意图，等宿主写回 open；非受控转到 open 并通知
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen', 'resumeBranchLoads'] },
        ],
        'CONTROLLED.OPEN': { target: 'open', actions: ['resumeBranchLoads'] },
      },
    },
    // open：浮层展开，树与搜索框可交互
    open: {
      // 锚点在进入展开态时就位；节点常挂，此刻查到的顺序即最终顺序。lazyMount 下树这一帧才挂上，挑锚点靠推迟一拍的补挑
      entry: ['markOpened', 'setInitialFocusedValue'],
      // 收起就丢缓冲，否则下次展开首字母会拼进上一轮查询串。
      // 收起即松开：按住 Enter 选中后节点随浮层藏起，不会再来 keyup
      // 收起即清掉检索词：下次展开还是整棵树
      exit: ['clearFocusedValue', 'clearTypeahead', 'releasePress', 'clearInput'],
      // 定位只服务逻辑展开；Layer、消解与焦点资源由顶层 effect 延后到真实退场释放。
      // 子层的高度补间也只在展开时接：收着时树不在版面里
      effects: ['trackPosition', 'trackBranchDisclosure'],
      on: {
        // 受控时只发关的意图；非受控转到 closed、中止在途取数并通知
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['cancelBranchLoads', 'setReturnFocus', 'invokeOnClose'] },
        ],
        // 受控时只发关的意图；非受控转到 closed、中止在途取数并通知
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['cancelBranchLoads', 'setReturnFocus', 'invokeOnClose'] },
        ],
        // 多选选完接着挑，浮层不收起、焦点留在树里；单选选完即收起，走与 CLOSE 相同的收口
        'NODE.SELECT': [
          { guard: 'isMultiple', actions: ['selectNode'] },
          { guard: 'isOpenControlled', actions: ['selectNode', 'setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['selectNode', 'cancelBranchLoads', 'setReturnFocus', 'invokeOnClose'] },
        ],
        // 持有焦点的节点被移出 DOM：还在可见行里（虚拟窗口滚走）就留着锚点，不在就就地重挑一个，
        // 否则没有节点认领 tabindex=0；随它掉回 body 的焦点再取回树本体
        'NODE.LOST': { actions: ['setInitialFocusedValue', 'reclaimLostFocus'] },
        'CONTROLLED.CLOSE': { target: 'closed', actions: ['cancelBranchLoads'] },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<TreeSelectSchema>(),
      isMultiple: ({ prop }) => !!prop('multiple'),
      // 禁用、只读与加载都改不了值，一票否决；节点自身的禁用随事件带入；清空按钮没有值可清时不进
      canPress: ({ prop, context, event }) => {
        const e = event.current()
        // 事件不对、控件禁用 / 只读 / 加载中、或这个节点自己禁用：都不进按压态
        if (e.type !== 'PRESS.START' || prop('disabled') || prop('readOnly') || prop('loading') || e.disabled)
          return false
        // 节点随时可按；清空按钮要有值可清才可按
        return e.part !== 'clear-trigger' || context.get('value').length > 0
      },
    },
    actions: {
      ...controlledOpenActions<TreeSelectSchema>({ reason: true }),
      markTagListTracked: ({ context }) => context.set('tagListTracked', true),
      clearOpenedAtMount,
      markOpened,
      resetToDefault: params => void resetDeclaredValue(params, 'value', 'value', 'defaultValue'),

      // 记下按住的是哪个部件，节点还要记住是哪一个值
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
      // 按着的途中控件变得不可操作（禁用、只读、加载中、值被清空）：替它松开
      releaseWhenInert: ({ context, prop }) => {
        const part = context.get('pressedPart')
        const inert = prop('disabled') || prop('readOnly') || prop('loading')
          || (part === 'clear-trigger' && context.get('value').length === 0)
        // 没按着任何部件，或部件仍可操作：不用管
        if (!part || !inert)
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },

      // collection 变了：先对账取数状态，浮层展开着就给仍展开的分支补发取数
      syncBranchLoads: (params) => {
        syncLazyBranchLoads(branchLoadPort(params))
        // 浮层收起时不取数，下次展开再补
        if (params.state.get() === 'open') {
          // 已取回或在途的分支不会重复发请求
          for (const value of params.context.get('expandedValue'))
            beginBranchLoad(params, value, false)
        }
      },

      // 记下作者手写节点的数量：NODES.SYNC 整份覆盖，挂载 / 卸载逐个加减（不低于 0）
      syncRenderedNodes: ({ context, event }) => {
        const e = event.current()
        // 整份同步
        if (e.type === 'NODES.SYNC') {
          // 数量没变就不写
          if (context.get('renderedNodeCount') !== e.values.length)
            context.set('renderedNodeCount', e.values.length)
          return
        }
        if (e.type !== 'NODE.MOUNT' && e.type !== 'NODE.UNMOUNT')
          return
        const current = context.get('renderedNodeCount')
        context.set('renderedNodeCount', e.type === 'NODE.MOUNT' ? current + 1 : Math.max(0, current - 1))
      },

      // 记下这次展开想把焦点落在哪，缺省落在选中节点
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

      /**
       * 展开那一刻挑焦点锚点，落点只在可见行里挑：
       * 藏在收起分支里的节点虽在 DOM 中但 hidden、聚不了焦。
       * 摊平在这里现算而不复用 connect 的结果：动作跑在事件那一刻，connect 是渲染期求值的。
       */
      setInitialFocusedValue: ({ refs, prop, context, state, event, flush }) => {
        // 锚点节点离场后的重挑：只在此前真有过锚点时补，判据取自机器自己的状态而不是事件类型——
        // 适配器误报时凭空补一个，会点亮一个本轮不该高亮的节点并把 Tab 位从容器上摘走
        const repick = event.current().type === 'NODE.LOST'
        const virtualizer = prop('virtualizer')
        // 虚拟窗口淘汰持焦点节点不等于节点丢失：值仍在可见行里就留着锚点，焦点由 reclaimLostFocus 取回
        if (repick && virtualizer) {
          const anchor = context.get('focusedValue')
          const view = treeSelectView(prop, context)
          // 虚拟窗口只是把持焦点的行回收了，行还在可见数据里：不算节点丢失，不重挑
          if (anchor != null && flattenTree(view.nodes, view.expanded).some(row => row.value === anchor))
            return
        }
        if (repick) {
          // 此前就没有锚点：没什么可重挑
          if (context.get('focusedValue') == null)
            return
          context.set('focusedValue', null)
        }
        // 在可见行里挑锚点：虚拟窗口按数据挑，否则按 DOM 节点挑；挑不到就留空
        const pick = (): void => {
          const view = treeSelectView(prop, context)
          const rows = flattenTree(view.nodes, view.expanded)
          // 虚拟窗口：按可见行的数据挑锚点，由桥把那一行滚进窗口，挂上后焦点域再落焦
          if (virtualizer) {
            const index = virtualAnchorIndex(rows, context.get('focusIntent'), context.get('value'), {
              repick,
              disabled: v => !!prop('disabled') || rows.find(row => row.value === v)?.disabled === true,
              loop: prop('loop') ?? false,
            })
            const row = index >= 0 ? rows[index] : undefined
            context.set('focusedValue', row?.value ?? null)
            // 挑到了行才让桥把它滚进窗口并交接焦点
            if (row)
              virtualizer.focusIndex(index, { align: 'auto', selector: TREE_SELECT_NODE_SELECTOR })
            return
          }
          const content = refs.get('getContentEl')()
          // 无 DOM 环境：锚点留空，状态转移不受影响
          if (!content)
            return
          const els = treeSelectNodeEls(content, rows)
          const intent = context.get('focusIntent')
          const selected = context.get('value')
          if (intent === 'selected') {
            // 没有选中值就不落锚点：焦点由焦点域兜底歇在 content 上，
            // 打开这一刻不能有节点看着像被选中；键盘入口要预落锚点得自带 first/next 意图
            if (selected.length === 0 && !repick)
              return
            // 选中节点仍可停留就停在它上面，否则退回首个可停留行
            const current = els.find((el) => {
              const v = itemValue(el)
              return v != null && selected.includes(v) && !isItemDisabled(el)
            })
            context.set('focusedValue', itemValue(current ?? navigateItems(els, null, 'first')))
            return
          }
          // first/last 从边界起步；next/prev 从当前选中值走一步，无选中值时同样落到边界
          const from = intent === 'first' || intent === 'last' ? null : (selected[0] ?? null)
          context.set('focusedValue', itemValue(navigateItems(els, from, intent, { loop: prop('loop') ?? false })))
        }
        pick()
        // 初始即展开时节点身份标记可能尚未写入，推迟一拍补挑；已挑到或已收起则不补
        flush(() => {
          // 推迟的这一拍里仍展开却还没挑到锚点：再挑一次
          if (state.get() === 'open' && context.get('focusedValue') == null)
            pick()
        })
      },

      // 记下当前锚点节点
      setFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'NODE.FOCUS')
          context.set('focusedValue', e.value)
      },

      // 持焦点的节点离场、焦点掉回 body：交给锚点节点，它不在窗口里就交给树本体，方向键从锚点接着走
      reclaimLostFocus: ({ refs, context, state, scope, flush }) => reclaimLostFocus({
        scope,
        flush,
        open: () => state.get() === 'open',
        anchor: () => findTreeSelectNodeEl(refs.get('getContentEl')(), context.get('focusedValue')),
        fallback: () => refs.get('getContentEl')()?.querySelector<HTMLElement>(treeSelectAnatomy.build().tree.selector) ?? null,
      }),

      clearFocusedValue: ({ context }) => context.set('focusedValue', null),
      clearTypeahead: ({ refs }) => refs.get('typeahead').clear(),

      // 选中节点：多选级联按整枝传导，多选普通是点一下切换，单选直接替换
      selectNode: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'NODE.SELECT')
          return
        const current = context.get('value')
        if (prop('multiple')) {
          // 级联：整枝传导后按收敛策略落对外值；朴素切换只动被点的那一个
          if (prop('cascade')) {
            const roots = resolveTreeSelectCollection(prop('collection') ?? [], context.get('loadedChildren'))
            const state = cascadeToggle(roots, current, e.value)
            context.set('value', collapseChecked(roots, state.checked, prop('checkedStrategy') ?? 'child'))
            return
          }
          if (current.includes(e.value)) {
            context.set('value', current.filter(v => v !== e.value))
            return
          }
          // 选满了：只拦加选这一路，取消选中在上面已经放行；级联那一路在更上面已经返回，不按上限拦
          const max = resolveMaxSelected(prop('maxSelected'))
          // 已选满：不再追加
          if (max != null && current.length >= max)
            return
          context.set('value', [...current, e.value])
          return
        }
        // 单选没有取消选中这回事，选两下不会把控件点空
        context.set('value', [e.value])
      },

      // 外部直接设值：归一后整组替换
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', normalizeSelection(e.value, !!prop('multiple')))
      },

      clearValue: ({ context }) => context.set('value', []),

      // 默认全部展开而数据晚到：挂载时 collection 还是空的，第一份非空的到了才展开，只此一次。
      // 等的这段时间里展开集合已被写过或转成了受控，就不再替作者决定
      seedExpandAll: ({ context, prop, refs }) => {
        // 没在等首份数据（不是默认全部展开，或已展开过）：不管
        if (!refs.get('expandAllPending'))
          return
        const collection = prop('collection') ?? []
        // 数据还是空的：继续等
        if (collection.length === 0)
          return
        refs.set('expandAllPending', false)
        // 等的这段时间里展开集合没被写过、也没转成受控：才替作者展开全部分支
        if (prop('expandedValue') === undefined && context.get('expandedValue').length === 0)
          context.set('expandedValue', expandableBranches(collection))
      },

      // 外部整组设置展开集合，去重后写入
      setExpanded: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'EXPANDED.SET')
          return
        context.set('expandedValue', unique(e.value))
      },

      /** 换检索词：搜索视图的展开集合重置为「因子孙命中而留下的分支」。 */
      setInputValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'INPUT.CHANGE')
          return
        context.set('inputValue', e.value)
        const search = resolveTreeSelectSearch(
          resolveTreeSelectCollection(prop('collection') ?? [], context.get('loadedChildren')),
          { searchable: !!prop('searchable'), inputValue: e.value, filter: prop('filter') },
        )
        context.set('searchExpanded', search?.expanded ?? [])
      },

      /**
       * 检索词变了：等裁剪后的树提交完滚回开头。收起态不动。
       * 不把锚点那一行带进视野：已有选中值时它多半在很后面，一带就又看不见最前面的匹配；
       * 下方向键把焦点交回锚点时浏览器会自己把它滚进来。
       */
      scrollToFirstResult: ({ state, scope, flush }) => {
        flush(() => {
          if (state.get() === 'open')
            scrollResultsToStart(scope.getById(scope.partId('tree-select', 'tree')))
        })
      },

      // 收起浮层时清掉检索词与搜索视图的展开集合
      clearInput: ({ context }) => {
        // 本来就是空的不写
        if (context.get('inputValue') !== '')
          context.set('inputValue', '')
        // 本来就是空的不写
        if (context.get('searchExpanded').length > 0)
          context.set('searchExpanded', [])
      },

      // 在真正写入 expandedValue 前看旧值：重复 expand 与收起动作都不会悄悄再发请求。
      loadExpandedBranch: (params) => {
        const e = params.event.current()
        if (e.type !== 'BRANCH.EXPAND' && e.type !== 'BRANCH.TOGGLE')
          return
        // 这个分支此刻还没展开：先发起取数；已展开的重复事件不再发请求
        if (!treeSelectView(params.prop, params.context).expanded.includes(e.value))
          beginBranchLoad(params, e.value, false)
      },

      // 重试：强制重发取数
      retryBranch: (params) => {
        const e = params.event.current()
        if (e.type === 'BRANCH.RETRY')
          beginBranchLoad(params, e.value, true)
      },

      // 展开集合整体变了（受控写入、初值或接口改写）：中止不在新集合里的在途请求，给其余展开的分支补发取数
      loadExpandedBranches: (params) => {
        // 浮层收起时不取数，下次展开再补
        if (params.state.get() !== 'open')
          return
        const expanded = new Set(params.context.get('expandedValue'))
        cancelBranchLoads(params, expanded)
        // 展开的分支各发起一次取数（已取回或在途的不会重复发）
        for (const value of expanded)
          beginBranchLoad(params, value, false)
      },

      // 重新展开浮层：推迟一拍给仍展开的分支补发取数（收起时在途的已被中止）
      resumeBranchLoads: (params) => {
        params.flush(() => params.scope.getWin().queueMicrotask(() => {
          // 这一拍里浮层又收起了：不发
          if (params.state.get() !== 'open')
            return
          for (const value of params.context.get('expandedValue'))
            beginBranchLoad(params, value, false)
        }))
      },

      // 搜索视图里的展开收起只改它自己的展开集合，不动作者的 expandedValue
      expandBranch: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.EXPAND')
          return
        const key = treeSelectView(prop, context).searching ? 'searchExpanded' : 'expandedValue'
        const current = context.get(key)
        // 已经展开：不重复写
        if (current.includes(e.value))
          return
        context.set(key, [...current, e.value])
      },

      // 收起分支：中止它在途的取数，再从展开集合里去掉
      collapseBranch: (params) => {
        const { context } = params
        const e = params.event.current()
        if (e.type !== 'BRANCH.COLLAPSE')
          return
        cancelBranchLoad(params, e.value)
        const key = treeSelectView(params.prop, context).searching ? 'searchExpanded' : 'expandedValue'
        context.set(key, context.get(key).filter(v => v !== e.value))
      },

      // 切换分支：收起时同时中止它在途的取数
      toggleBranch: (params) => {
        const { context } = params
        const e = params.event.current()
        if (e.type !== 'BRANCH.TOGGLE')
          return
        const key = treeSelectView(params.prop, context).searching ? 'searchExpanded' : 'expandedValue'
        const current = context.get(key)
        // 当前已展开：这一下是收起
        if (current.includes(e.value))
          cancelBranchLoad(params, e.value)
        context.set(
          key,
          toggleArrayValue(current, e.value),
        )
      },

      cancelBranchLoads,

    },
    effects: {
      /** 子层的展开与收起按实测高度补间。虚拟滚动的行会被回收复用，不补；检索词一变先 hold，搜索换枝当场落定 */
      trackBranchDisclosure: ({ scope, prop, context, track, flush }) => {
        // 虚拟滚动的行会被回收复用，不做高度补间
        if (prop('virtualizer'))
          return
        const motion = attachDisclosureMotion(scope, flush, scope.partId('tree-select', 'tree'), () => ({
          content: `[data-scope='tree-select'][data-part='branch-content']`,
        }))
        track([() => context.get('inputValue')], () => motion.hold())
        return motion.stop
      },
      // 组件卸载时中止所有请求；分支/浮层收起由动作同步取消。
      trackBranchLoads: (params) => {
        // 初始就展开着：推迟一拍给展开的分支发起取数
        params.flush(() => params.scope.getWin().queueMicrotask(() => {
          // 这一拍里浮层已收起：不发
          if (params.state.get() !== 'open')
            return
          for (const value of params.context.get('expandedValue'))
            beginBranchLoad(params, value, false)
        }))
        return () => abortBranchLoads(branchLoadPort(params).runtime)
      },

      /**
       * 多选标签行的到达、离场与换位。标签行在触发器里；触发按钮经适配器的 ref 取。
       */
      trackTagListMotion: ({ refs, send, flush }) => trackSelectionTagMotion({
        flush,
        list: () => refs.get('getTriggerEl')()?.querySelector<HTMLElement>(TREE_SELECT_TAG_LIST_SELECTOR),
        onTracked: () => send({ type: 'TAG_LIST.TRACKED' }),
      }),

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
          placement: prop('placement') ?? TREE_SELECT_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
          size: true,
        }),
        onResult: result => context.set('position', result),
        // 打开时露出锚点那一行：已选的节点或键盘打开落到的那一行
        reveal: floating => revealInOverlay(floating, findTreeSelectNodeEl(refs.get('getContentEl')(), context.get('focusedValue'))),
      }),

      // Layer、DismissableLayer 与 FocusScope 共用 Presence 生命周期；退场中仍占栈顶但不再响应关闭。
      trackLayer: ({ refs, prop, context, send, flush, scope, state, track }) => {
        return trackPresenceResources({
          presence: () => refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => trackOverlayLayer({
            // 无 DOM 环境：状态机照常转移，不挂副作用
            config: refs.get('config'),
            registerLayer: refs.get('registerLayer'),
            flush,
            active: () => state.get() === 'open',
            // Escape 分两拍：检索词还在就先清词回整棵树，词已空才收浮层
            onDismiss: (reason) => {
              // Escape：检索词还在就先清词回整棵树，词已空才收浮层
              if (reason === 'escape-key' && context.get('inputValue') !== '') {
                send({ type: 'INPUT.CHANGE', value: '' })
                return
              }
              send({ type: 'CLOSE', src: dismissCloseSrc(reason) })
            },
            focusScope: {
              // 每次读最新 ref，容器晚一拍就位也能命中
              container: () => refs.get('getContentEl')(),
              // 显式指定落焦点为锚点节点：Tab 序列探测会过滤掉写成 <a> 的节点。
              // 每次求值都现查，content 仍带 hidden 的那一帧返回 null，焦点域会自行重试。
              // 无锚点（指针打开且无选中值）时落到 tree 部件自己身上，它此刻正认领着 Tab 位。
              // 不能留给焦点域的 Tab 序列探测：那条路按文档序取 content 的全部可 tab 后代，
              // 作者放在树前面的搜索框会把焦点抢走，而键盘处理器挂在树上，方向键就此失灵
              initialFocus: () => {
                const content = refs.get('getContentEl')()
                // 内容节点还没挂上：返回 null，让焦点域稍后重试
                if (!content)
                  return null
                // 开了搜索：焦点先落在搜索框上，打字即过滤；下方向键再把焦点交给树
                if (prop('searchable'))
                  return content.querySelector<HTMLElement>(treeSelectAnatomy.build().input.selector)
                const anchor = context.get('focusedValue')
                // 有锚点：落在锚点节点上
                if (anchor != null)
                  return findTreeSelectNodeEl(content, anchor)
                // 本轮该有锚点却还没挑出来（节点身份标记晚一拍写上）：返回 null 让焦点域重试，
                // 别滑到容器上定死——落焦一旦成功就不再重试
                if (!(context.get('focusIntent') === 'selected' && context.get('value').length === 0))
                  return null
                return content.querySelector<HTMLElement>(treeSelectAnatomy.build().tree.selector)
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
