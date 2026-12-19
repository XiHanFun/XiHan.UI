/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionFn, ContextFacade, PositionResult } from '@xihan-ui/core'
import type { BranchLoadPort } from '../shared/collection/lazy-branch'
import type { CascaderBranchLoadSnapshot, CascaderFocusIntent, CascaderNode, CascaderNodeMeta, CascaderPressedPart, CascaderSchema, CascaderValue } from './cascader.types'
import { cascadeToggle, collapseChecked, itemValue, queryItems, resetDeclaredValue, setup } from '@xihan-ui/core'
import {
  abortBranchLoads,
  beginBranchLoad as beginLazyBranchLoad,
  cancelBranchLoads as cancelLazyBranchLoads,
  syncBranchLoads as syncLazyBranchLoads,
} from '../shared/collection/lazy-branch'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { scrollResultsToStart } from '../shared/collection/results-scroll'
import { trackSelectionTagMotion } from '../shared/collection/selection-tags'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { retainPointerRest } from '../shared/dom/pointer-rest'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { dismissCloseSrc, reclaimLostFocus, trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { revealInOverlay } from '../shared/overlay/reveal-item'
import { CASCADER_TAG_LIST_SELECTOR, cascaderAnatomy, cascaderItemQuery } from './cascader.anatomy'
import {
  cascaderBuildColumns,
  cascaderIndexNodes,
  cascaderNodeAt,
  cascaderPathKey,
  cascaderSamePath,
  cascaderStepColumn,
  cascaderTruncatePath,
  isCascaderLazyBranch,
  resolveCascaderCollection,
} from './cascader.columns'
import { assertCascaderPath } from './cascader.value'

const { createMachine } = setup<CascaderSchema>()

/** 未指定 placement 时的落位，定位引擎与 connect 共用。 */
export const CASCADER_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 未指定 separator 时的路径连接符。 */
export const CASCADER_DEFAULT_SEPARATOR = ' / '

/**
 * 单条路径归一成路径集合；undefined 原样透传，cell 靠它区分受控与否。
 * 靠首元素是不是数组分辨两种写法：`['a','b']` 是一条路径，`[['a','b']]` 是路径集合。
 */
function toPaths(input: CascaderValue | undefined): string[][] | undefined {
  // 没传值：保持 undefined
  if (input === undefined)
    return undefined
  // 不是数组：值写错了，直接抛错
  if (!Array.isArray(input))
    throw new TypeError('[xh] Cascader 值必须是字符串路径或路径数组')
  // 空数组就是空集合，不是一条空路径
  if (input.length === 0)
    return []
  const paths = Array.isArray(input[0]) ? input : [input]
  return Array.from(paths, (path) => {
    assertCascaderPath(path)
    return [...path]
  })
}

/** 归一选中集合：单选截到长度 ≤ 1，多选按路径内容去重。 */
function normalizeSelection(next: readonly (readonly string[])[], multiple: boolean): string[][] {
  // 不是数组：直接抛错
  if (!Array.isArray(next))
    throw new TypeError('[xh] Cascader 选中集合必须是路径数组')
  // 逐条校验路径
  for (const path of next)
    assertCascaderPath(path)
  // 单选：只留第一条
  if (!multiple)
    return next.slice(0, 1).map(path => [...path])
  const seen = new Set<string>()
  const out: string[][] = []
  // 多选：按路径内容去重，保持先后
  for (const path of next) {
    const key = cascaderPathKey(path)
    // 已出现过的路径：跳过
    if (seen.has(key))
      continue
    seen.add(key)
    out.push([...path])
  }
  return out
}

/** 路径集合按内容比：受控时每次读都归一成新数组，引用比会误判成变更。 */
function samePathList(a: string[][], b: string[][] | undefined): boolean {
  return !!b && a.length === b.length && a.every((path, i) => cascaderSamePath(path, b[i]))
}

/** 展开路径按内容比，理由同上。 */
function samePathCell(a: string[], b: string[] | undefined): boolean {
  return !!b && cascaderSamePath(a, b)
}

/**
 * 换展开路径，先记下换之前铺开了几列。连接层据此把这几列里露面的条目标成 data-instant：
 * 列此前就在、只是换了一批内容（悬停扫过同列的父项），不重播列的进场；此前收着的列头一次出现才播。
 */
function moveActivePath(context: ContextFacade<CascaderSchema>, collection: readonly CascaderNode[], next: string[]): void {
  // 展开路径没变：什么也不动，也不更新 settledColumns
  if (cascaderSamePath(context.get('activePath'), next))
    return
  context.set('settledColumns', cascaderBuildColumns(collection, context.get('activePath')).length)
  context.set('activePath', next)
}

type CascaderActionParams = Parameters<ActionFn<CascaderSchema>>[0]

/** 有效树：作者的 collection 并上懒分支已取回的子项。动作与连接层都经它取，两边算出的列才一致。 */
function effectiveCollection(
  prop: CascaderActionParams['prop'],
  context: Pick<CascaderActionParams['context'], 'get'>,
): CascaderNode[] {
  return resolveCascaderCollection(prop('collection') ?? [], context.get('loadedChildren'))
}

/** 沿路径逐段取原始节点：懒分支已取回的子项也走得进去；中途断了返回 null。 */
function cascaderNodeAlong(
  collection: readonly CascaderNode[],
  path: readonly string[],
  loadedChildren: Readonly<Record<string, CascaderNode[]>>,
): CascaderNode | null {
  let nodes: readonly CascaderNode[] = collection
  let node: CascaderNode | null = null
  // 沿路径逐段往下找，每一段取到节点后换到它的子项（已取回的懒分支子项也算）
  for (const value of path) {
    node = nodes.find(item => item.value === value) ?? null
    // 路径中途断了
    if (!node)
      return null
    nodes = node.children ?? loadedChildren[node.value] ?? []
  }
  return node
}

/**
 * 接到懒分支共享内核上的端口。级联选择按路径认节点：同一 value 可能挂在不同路径下，
 * 开取与请求回来时的核对都沿这条路径找；请求与三个事件另带上这条路径。
 * 只做中止与对账时用不到路径，缺省为空。
 */
function branchLoadPort(params: CascaderActionParams, path: readonly string[] = []): BranchLoadPort<CascaderNode> {
  const { context, prop, refs, scope } = params
  return {
    component: 'Cascader',
    collection: () => prop('collection') ?? [],
    loadedChildren: () => context.get('loadedChildren'),
    setLoadedChildren: next => context.set('loadedChildren', next),
    loads: () => context.get('branchLoads'),
    setLoads: next => context.set('branchLoads', next),
    locate: () => cascaderNodeAlong(prop('collection') ?? [], path, context.get('loadedChildren')),
    loadChildren: () => {
      const loadChildren = prop('loadChildren')
      return loadChildren && (({ node, signal }) => loadChildren({ node, path: [...path], signal }))
    },
    onStart: ({ value, node, reason }) => prop('onBranchLoadStart')?.({ value, path: [...path], node, reason }),
    onLoad: ({ value, node, children }) => prop('onBranchLoad')?.({ value, path: [...path], node, children }),
    onError: ({ value, node, error }) => prop('onBranchLoadError')?.({ value, path: [...path], node, error }),
    runtime: {
      controllers: refs.get('branchLoadControllers'),
      sequence: refs.get('branchLoadSequence'),
      owners: refs.get('branchLoadOwners'),
    },
    createAbortController: () => new (scope.getWin().AbortController)(),
  }
}

/**
 * 开一轮分支取数。已取回、正在取（非重试）或上一轮失败（非重试）的都不再发；
 * 迟到的兑现或拒绝对不上这一轮（被重试顶掉、分支离开展开路径、节点换代）就丢掉，不写回也不发事件。
 */
function beginBranchLoad(params: CascaderActionParams, path: readonly string[], force: boolean): void {
  const value = path.at(-1)
  // 路径是空的：没有分支可取
  if (value !== undefined)
    beginLazyBranchLoad(branchLoadPort(params, path), value, force)
}

/** 中止不在 keep 里的在途取数；不传 keep 就全部中止。 */
function cancelBranchLoads(params: CascaderActionParams, keep: ReadonlySet<string> = new Set()): void {
  cancelLazyBranchLoads(branchLoadPort(params), keep)
}

/**
 * 展开路径上的懒分支逐个开取；离开展开路径的在途请求一律中止。
 * 只在展开态做：收起的浮层里没有列可铺，请求发出去也没人看。
 */
function loadActiveBranches(params: CascaderActionParams): void {
  // 收起态不取数
  if (params.state.get() !== 'open')
    return
  const source = params.prop('collection') ?? []
  const active = params.context.get('activePath')
  const onPath = new Set<string>()
  // 沿展开路径逐段往下看
  for (let i = 0; i < active.length; i++) {
    const path = active.slice(0, i + 1)
    const node = cascaderNodeAlong(source, path, params.context.get('loadedChildren'))
    // 路径走不通了
    if (!node)
      break
    onPath.add(node.value)
    // 走到的是懒分支：开一轮取数
    if (isCascaderLazyBranch(node))
      beginBranchLoad(params, path, false)
  }
  cancelBranchLoads(params, onPath)
}

/** 按值取条目元素，不问它此刻可不可见；只在事件那一刻读活 DOM。 */
export function findCascaderItemEl(container: HTMLElement | null, value: string | null): HTMLElement | null {
  // 容器还没挂上，或没给条目值：查不到
  if (!container || value == null)
    return null
  return queryItems(container, cascaderItemQuery).find(el => itemValue(el) === value) ?? null
}

/**
 * 没有锚点条目时焦点歇在哪：根列，它是 role=listbox 且认领着 Tab 位。内容还没挂上时返回 null。
 * 一个条目都没有时根列让位给占位面（皮肤把它 display:none，浏览器不让它接住 focus()），
 * Tab 位由 content 兜底，焦点也直接落到它身上，不等焦点域逐帧重试到最后一帧。
 */
function cascaderRestingEl(content: HTMLElement | null, collection: readonly CascaderNode[] | undefined): HTMLElement | null {
  // 集合为空：根列接不住焦点
  if (!collection?.length)
    return content
  return content?.querySelector<HTMLElement>(`${cascaderAnatomy.build().column.selector}[data-level='0']`) ?? null
}

// 选中集合住在 context 的 cell 里，受控与否由 cell 收口，不需要影子事件；
// 开合编进 FSM 状态，走守卫对 + CONTROLLED.* 影子事件 + watch。
// activePath 与 focusedPath 不对外受控。
export const cascaderMachine = createMachine({
  name: 'cascader',
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    // 首帧即展开也算展开过：lazyMount 下列照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
    // 位置结果由 trackPosition 里的引擎回填
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    value: cell<string[][]>(() => ({
      value: toPaths(prop('value')),
      defaultValue: toPaths(prop('defaultValue')) ?? [],
      isEqual: samePathList,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    activePath: cell<string[]>(() => ({ defaultValue: [], isEqual: samePathCell })),
    // 展开路径上一次改动之前铺开了几列：这几列此前就在，换成另一批条目时不重播列的进场
    settledColumns: cell<number>(() => ({ defaultValue: 0 })),
    focusedPath: cell<string[] | null>(() => ({
      defaultValue: null,
      // 同一次交互里锚点会被写两遍（条目 onFocus 与连接层各一遍），按内容比避免多排一轮重渲
      isEqual: (a, b) => b !== undefined && cascaderSamePath(a, b),
    })),
    focusIntent: cell<CascaderFocusIntent>(() => ({ defaultValue: 'selected' })),
    returnFocus: cell<boolean>(() => ({ defaultValue: true })),
    inputValue: cell<string>(() => ({ defaultValue: '' })),
    searchIndex: cell<number>(() => ({ defaultValue: 0 })),
    // 按压通道：正被按住的那一个（条目按 value、候选按路径键记，清空按钮只记部件），与开合无关
    pressedPart: cell<CascaderPressedPart | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    tagListTracked: cell<boolean>(() => ({ defaultValue: false })),
    // 懒分支取回的子项与取数状态，按分支 value 记
    loadedChildren: cell<Record<string, CascaderNode[]>>(() => ({ defaultValue: {} })),
    branchLoads: cell<Record<string, CascaderBranchLoadSnapshot>>(() => ({ defaultValue: {} })),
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
    branchLoadControllers: new Map(),
    branchLoadSequence: { n: 0 },
    branchLoadOwners: new Map(),
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // Layer、消解与焦点资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  // 请求控制器随服务存活，展开路径离开、浮层收起与卸载都会中止在途的那几个
  effects: ['trackLayer', 'trackTagListMotion', 'trackBranchLoads', 'trackPointerRest'],
  // 开合受控时用户事件只发意图，宿主写回 open 后由 watch 派发 CONTROLLED.* 回写
  watch: ({ track, prop, context, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    // 值清空时清空按钮随之藏起，按住它的那一下不会再来 keyup：与禁用 / 只读 / 加载一道由机器自己收
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('loading')], () => action(['releaseWhenInert']))
    track([context.dep('value')], () => action(['releaseWhenInert']))
    // 展开路径走到懒分支就开取，离开的在途请求中止；collection 换了就把对不上的结果与请求一并作废
    track([context.dep('activePath')], () => action(['loadActiveBranches']))
    track([() => prop('collection')], () => action(['syncBranchLoads']))
  },
  // 与开合无关、两个状态都认的事件；展开态另行声明的 ITEM.SELECT 会盖过这里那一条
  on: {
    // 按压通道：三个部件两个状态都认；禁用 / 只读 / 加载不进，清空按钮在清不了时不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'TAG_LIST.TRACKED': { actions: ['markTagListTracked'] },
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': { actions: ['setValue'] },
    'VALUE.CLEAR': { actions: ['clearValue'] },
    'PATH.SET': { actions: ['setActivePath'] },
    'ITEM.FOCUS': { actions: ['setFocusedPath'] },
    'ITEM.EXPAND': { actions: ['expandPath'] },
    'ITEM.SELECT': { actions: ['selectPath'] },
    'BRANCH.RETRY': { actions: ['retryBranch'] },
  },
  states: {
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控只发意图，非受控落 target 并一并通知。
        // 落点意图与焦点归还策略先记进 context，受控转移那一拍走 CONTROLLED.OPEN 读不到原事件
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        // 与 OPEN 同一套：受控只发意图，等宿主写回 open 后由 CONTROLLED.OPEN 转入；非受控直接转到 open
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    open: {
      // 展开那一刻把列一路铺到选中路径上并挑好焦点锚点，全程纯计算
      entry: ['markOpened', 'setInitialFocusedPath', 'loadActiveBranches'],
      // 收起即松开：按住 Enter 选中叶子后浮层收起，条目随内容一起藏起，不会再来 keyup；在途的分支请求一并中止
      exit: ['clearFocusedPath', 'clearInput', 'releasePress', 'cancelBranchLoads'],
      // 定位只服务逻辑展开；行为资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition'],
      on: {
        // 受控只发意图，等宿主写回 open 后由 CONTROLLED.CLOSE 转出；非受控直接转到 closed
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 与 CLOSE 同一套收口
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 多选与分支选完都不收起，焦点留在列里；只有叶子走与 CLOSE 相同的收口。
        // 停留在展开态的选中要把搜索词清掉，候选视图随之让位回列视图
        // 依次命中：多选、选中的是分支，这两种都留在展开态；受控的叶子只发关闭意图；其余叶子落值后转到 closed
        'ITEM.SELECT': [
          { guard: 'isMultiple', actions: ['selectPath', 'clearInput'] },
          { guard: 'staysOpenOnSelect', actions: ['selectPath', 'clearInput'] },
          { guard: 'isOpenControlled', actions: ['selectPath', 'setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['selectPath', 'setReturnFocus', 'invokeOnClose'] },
        ],
        'INPUT.CHANGE': { actions: ['setInputValue', 'scrollToFirstResult'] },
        'SEARCH.HIGHLIGHT': { actions: ['setSearchIndex'] },
        // 持有焦点的条目被移出 DOM：锚点悬空，就地按当前数据重挑一个，并把掉到页面上的焦点取回来
        'ITEM.LOST': { actions: ['repickFocusedPath', 'reclaimLostFocus'] },
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<CascaderSchema>(),
      isMultiple: ({ prop }) => !!prop('multiple'),
      // 选中的是分支：不收起
      staysOpenOnSelect: ({ prop, context, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.SELECT')
          return false
        return !!cascaderNodeAt(effectiveCollection(prop, context), e.path)?.branch
      },
      // 禁用、只读与加载都改不了值，一票否决；条目自身的禁用随事件带入；清空按钮没有值可清时不进
      canPress: ({ prop, context, event }) => {
        const e = event.current()
        // 事件不对、整个控件改不了值，或这一条目自己禁用：不进按压态
        if (e.type !== 'PRESS.START' || prop('disabled') || prop('readOnly') || prop('loading') || e.disabled)
          return false
        return e.part !== 'clear-trigger' || context.get('value').length > 0
      },
    },
    actions: {
      ...controlledOpenActions<CascaderSchema>({ reason: true }),
      markTagListTracked: ({ context }) => context.set('tagListTracked', true),
      clearOpenedAtMount,
      markOpened,
      // 记下按住的是哪个部件；条目与候选还要记住是哪一条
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
      // 只还原表单值，保持当前浏览位置与实际 DOM 焦点，不擅自关闭受控浮层。
      resetToDefault: params => void resetDeclaredValue(params, 'value', 'value', 'defaultValue'),

      // 搜索词变了：记下新词
      setInputValue: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'INPUT.CHANGE')
          return
        context.set('inputValue', e.value)
        // 候选随词换，高亮回到第 0 条
        context.set('searchIndex', 0)
      },
      /** 搜索词变了：等新候选提交后候选列表滚回开头，与落回首条的高亮对上。收起态不动。 */
      scrollToFirstResult: ({ state, scope, flush }) => {
        flush(() => {
          if (state.get() === 'open')
            scrollResultsToStart(scope.getById(scope.partId('cascader', 'search-list')))
        })
      },
      // 候选高亮挪到指定位置
      setSearchIndex: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'SEARCH.HIGHLIGHT')
          context.set('searchIndex', Math.max(0, e.index))
      },
      // 清掉搜索词，候选视图随之让位回列视图
      clearInput: ({ context }) => {
        // 本来就是空的，不用再写
        if (context.get('inputValue') !== '')
          context.set('inputValue', '')
        context.set('searchIndex', 0)
      },

      // 记下打开时要把焦点落在哪
      setFocusIntent: ({ context, event }) => {
        const e = event.current()
        // 只有展开事件带落点意图，缺省落在选中项上
        if (e.type === 'OPEN' || e.type === 'TOGGLE')
          context.set('focusIntent', e.focus ?? 'selected')
      },

      // Tab 与层外交互关闭时焦点已交给别处，不归还；其余出口归还 trigger
      setReturnFocus: ({ context, event }) => {
        const e = event.current()
        const handedOff = e.type === 'CLOSE' && (e.src === 'tab' || e.src === 'interact-outside')
        context.set('returnFocus', !handedOff)
      },

      /**
       * 展开那一刻把列铺开、把焦点锚点挑好，顺序与禁用都取 collection，无 DOM 环境也算得出。
       *
       * 有选中路径就一路展到它所在的那一列，焦点落在它自己身上；它已禁用或路径过期时
       * 退回本列首个可停留条目。first/last 两个意图从根列进，不理会选中值。
       */
      setInitialFocusedPath: ({ prop, context }) => {
        const collection = effectiveCollection(prop, context)
        const intent = context.get('focusIntent')
        const selected = context.get('value')[0] ?? []
        // 指针打开且没有选中值：不落锚点也不铺列，焦点由焦点域兜底歇在 content 上，
        // 打开这一刻不能有条目看着像被选中；键盘入口要预落锚点得自带 first/next 意图
        if (intent === 'selected' && selected.length === 0) {
          context.set('activePath', [])
          context.set('focusedPath', null)
          return
        }
        const fromRoot = intent === 'first' || intent === 'last'
        const anchorPath = fromRoot ? [] : [...selected]
        const columns = cascaderBuildColumns(collection, anchorPath)
        // 锚点条目所在的那一列；选中路径过期、走不通时退回最后一列
        const level = Math.min(Math.max(0, anchorPath.length - 1), columns.length - 1)
        const column = columns[level]
        // 一列条目都没有：锚点留空，由容器兜底进 Tab 序列
        if (!column || column.items.length === 0) {
          context.set('activePath', [])
          context.set('focusedPath', null)
          return
        }

        const loop = prop('loop') ?? true
        const from = anchorPath.length ? anchorPath[anchorPath.length - 1]! : null
        let picked: CascaderNodeMeta | null
        if (intent === 'selected') {
          // 选中条目仍可停留就停在它上面，否则退回本列首个可停留条目
          picked = column.items.find(item => item.value === from && !item.disabled)
            ?? cascaderStepColumn(column.items, null, 'first', { loop })
        }
        else if (fromRoot) {
          picked = cascaderStepColumn(column.items, null, intent, { loop })
        }
        else {
          // next/prev 从选中条目走一步；无选中值时 from 为空，落到本列边界
          picked = cascaderStepColumn(column.items, from, intent, { loop })
        }
        // 有选中值才把列铺到落点上；键盘意图（first/last/next/prev）在无选中值时
        // 只落锚点不铺列
        context.set('activePath', picked && selected.length ? [...picked.path] : [])
        context.set('focusedPath', picked ? [...picked.path] : null)
      },

      /**
       * 锚点条目离场后就地重挑：从它所在的那一列起往回退，退到还开着、停得住条目的那一列为止，已经展开的列不收。
       * 那一列里同值的条目还在（节点重建）就留在它上面，否则取这一列首个可停留条目。
       */
      repickFocusedPath: ({ prop, context }) => {
        const lost = context.get('focusedPath')
        // 此前没有锚点：误报，不补——凭空补一个会点亮本轮不该高亮的条目，并把 Tab 位从根列上摘走
        if (lost == null)
          return
        const columns = cascaderBuildColumns(effectiveCollection(prop, context), context.get('activePath'))
        // 从它所在的列往根列退
        for (let level = Math.min(lost.length, columns.length) - 1; level >= 0; level--) {
          const column = columns[level]!
          // 展开路径已经拐到别处，这一列不是它原来待的那一列：再往回退
          if (!cascaderSamePath(column.parentPath, lost.slice(0, level)))
            continue
          const next = column.items.find(item => item.value === lost[level]) ?? cascaderStepColumn(column.items, null, 'first')
          // 这一列停得住：锚点落在这里
          if (next) {
            context.set('focusedPath', [...next.path])
            return
          }
        }
        // 一列都停不住：锚点留空，由容器兜底进 Tab 序列
        context.set('focusedPath', null)
      },

      // 持焦点的条目离场、焦点掉回 body：交给重挑出来的锚点条目，没有锚点就交给容器
      reclaimLostFocus: ({ refs, prop, context, state, scope, flush }) => reclaimLostFocus({
        scope,
        flush,
        open: () => state.get() === 'open',
        anchor: () => findCascaderItemEl(refs.get('getContentEl')(), context.get('focusedPath')?.at(-1) ?? null),
        fallback: () => cascaderRestingEl(refs.get('getContentEl')(), prop('collection')),
      }),

      /**
       * 焦点落到第 level 列的某个条目上：展开路径就地截到第 level 段并换成它，
       * 它右边原有的列一律砍掉，它自己的子列随之顶上。
       * 焦点与展开必须同一拍完成：慢一拍的话右方向键要落进的那一列还带着 hidden，焦点会掉回 body。
       * 焦点回落到既有锚点（打开落焦、focusMeta 的补写）不动展开路径，
       * 打开落点才能停在「锚点在、列不展开」上；点选与右方向键的展开各自显式发 ITEM.EXPAND。
       */
      setFocusedPath: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.FOCUS')
          return
        const path = cascaderTruncatePath(context.get('activePath'), e.level, e.value)
        const anchored = context.get('focusedPath')
        // 锚点间的真实移动才拖动展开路径；落地（此前无锚点）与回落到既有锚点都只记锚点，
        // 打开后的首次落焦不带出子列——展开由导航移动、点选与右方向键各自声明
        if (anchored && !cascaderSamePath(path, anchored))
          moveActivePath(context, effectiveCollection(prop, context), path)
        context.set('focusedPath', path)
      },

      // 只展开不移焦点
      expandPath: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.EXPAND')
          moveActivePath(context, effectiveCollection(prop, context), cascaderTruncatePath(context.get('activePath'), e.level, e.value))
      },

      // 外部直接设展开路径
      setActivePath: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type === 'PATH.SET')
          moveActivePath(context, effectiveCollection(prop, context), [...e.path])
      },

      // 收起只清焦点锚点，展开路径留着：它是本次浏览的痕迹，下次展开由 entry 按选中值重算；
      // 下次展开时每一列都是头一次出现，照常播进场
      clearFocusedPath: ({ context }) => {
        context.set('focusedPath', null)
        context.set('settledColumns', 0)
      },

      // 选中一条路径：单选直接落值；多选切换这一条；级联按尾值聚合后落值
      selectPath: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.SELECT')
          return
        assertCascaderPath(e.path)
        const meta = cascaderNodeAt(effectiveCollection(prop, context), e.path)
        // 分支只有在 changeOnSelect 或级联勾选打开时才落值；否则点分支纯粹是展开子列
        if (meta?.branch && !prop('changeOnSelect') && !(prop('multiple') && prop('cascade')))
          return
        const path = [...e.path]
        const current = context.get('value')
        if (prop('multiple')) {
          // 级联：按尾值走级联原语，再把收敛后的值映射回各自的完整路径
          if (prop('cascade')) {
            const roots = effectiveCollection(prop, context)
            const state = cascadeToggle(roots, current.map(p => p[p.length - 1]!), path[path.length - 1]!)
            const collapsed = collapseChecked(roots, state.checked, prop('checkedStrategy') ?? 'child')
            const index = cascaderIndexNodes(roots)
            context.set('value', collapsed.flatMap((v) => {
              const meta2 = index.get(v)
              return meta2 ? [[...meta2.path]] : []
            }))
            return
          }
          const key = cascaderPathKey(path)
          const hit = current.some(item => cascaderPathKey(item) === key)
          // 点的是已选中的路径：取消选中
          if (hit) {
            context.set('value', current.filter(item => cascaderPathKey(item) !== key))
            return
          }
          // 选满了：只拦加选这一路，取消选中在上面已经放行；级联那一路在更上面已经返回，不按上限拦
          const max = resolveMaxSelected(prop('maxSelected'))
          // 已选满：不再追加
          if (max != null && current.length >= max)
            return
          context.set('value', [...current, path])
          return
        }
        // 单选没有「取消选中」这回事：选两下就把控件点空了不是任何人期望的
        context.set('value', [path])
      },

      // 外部直接设值：归一后整组替换
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', normalizeSelection(e.value, !!prop('multiple')))
      },

      clearValue: ({ context }) => context.set('value', []),

      loadActiveBranches,

      // 重试失败的懒分支：不看缓存状态，强制再取一次
      retryBranch: (params) => {
        const e = params.event.current()
        if (e.type !== 'BRANCH.RETRY')
          return
        const meta = cascaderIndexNodes(effectiveCollection(params.prop, params.context)).get(e.value)
        // 值对应的分支存在才取
        if (meta)
          beginBranchLoad(params, meta.path, true)
      },

      cancelBranchLoads: params => cancelBranchLoads(params),

      /**
       * collection 换了：同 value 换了节点对象、或节点整个没了的那几支，取回的结果、状态与在途请求一并作废；
       * 仍对得上的原样留着。随后按展开路径把该取的补上。
       */
      syncBranchLoads: (params) => {
        syncLazyBranchLoads(branchLoadPort(params))
        loadActiveBranches(params)
      },
    },
    effects: {
      // 记鼠标停在哪、最近用的是不是键盘：连接层据此认出鼠标没动时浏览器补发的指针事件
      trackPointerRest: ({ scope }) => retainPointerRest(scope),

      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读
      trackPosition: ({ refs, prop, context, flush }) => trackOverlayPosition({
        // 无引擎（纯逻辑测试 / 无布局环境 / SSR）：不定位，其余照常
        engine: refs.get('position'),
        flush,
        // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着。
        // 不清的话重开会按上次的位置判「已落位」——页面滚过就在旧位置闪一帧
        clear: () => context.set('position', null),
        getAnchor: () => refs.get('getAnchorEl')(),
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => overlayPositionOptions({
          placement: prop('placement') ?? CASCADER_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
          size: true,
        }),
        onResult: result => context.set('position', result),
        // 打开时每一列都露出锚点路径上的那一条：已选路径，或键盘打开落到的那一条
        reveal: floating => context.get('focusedPath')?.forEach((value, level) => revealInOverlay(floating, findCascaderItemEl(
          refs.get('getContentEl')()?.querySelector<HTMLElement>(`${cascaderAnatomy.build().column.selector}[data-level='${level}']`) ?? null,
          value,
        ))),
      }),

      /** 多选标签行的到达、离场与换位。标签行在触发器里；触发按钮即定位锚点，经适配器的 ref 取。 */
      trackTagListMotion: ({ refs, send, flush }) => trackSelectionTagMotion({
        flush,
        list: () => refs.get('getAnchorEl')()?.querySelector<HTMLElement>(CASCADER_TAG_LIST_SELECTOR),
        onTracked: () => send({ type: 'TAG_LIST.TRACKED' }),
      }),

      // 初始即展开时展开路径上的懒分支补一次取数；卸载时中止所有在途请求
      trackBranchLoads: (params) => {
        params.flush(() => params.scope.getWin().queueMicrotask(() => loadActiveBranches(params)))
        return () => abortBranchLoads(branchLoadPort(params).runtime)
      },

      // Layer、DismissableLayer 与 FocusScope 共用 Presence 生命周期；退场中仍占栈顶但不再响应关闭。
      trackLayer: ({ refs, context, send, flush, scope, state, track, prop }) => {
        return trackPresenceResources({
          presence: refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => trackOverlayLayer({
            // 无 DOM 环境（纯逻辑测试）：状态机照常转移，不挂副作用
            config: refs.get('config'),
            registerLayer: refs.get('registerLayer'),
            flush,
            active: () => state.get() === 'open',
            // 点层外、Tab 离开或按 Escape 都走这里
            onDismiss: (reason) => {
              // Escape 分两拍：搜索词还在就先清词回列视图，词已空才收浮层
              if (reason === 'escape-key' && context.get('inputValue') !== '') {
                send({ type: 'INPUT.CHANGE', value: '' })
                return
              }
              send({ type: 'CLOSE', src: dismissCloseSrc(reason) })
            },
            focusScope: {
              // 每次读最新 ref，容器晚一拍就位也能命中
              container: () => refs.get('getContentEl')(),
              // 显式指定落焦点，两种落点都不交给 Tab 序列探测：探测走的是
              // focusFirst(removeLinks(...))，条目写成 <a> 时会被整体过滤掉，
              // 且容器自身从来不是候选——只靠它焦点要等到最后一帧才落位。
              // 这里每次求值都现查，content 仍带 hidden 的那一帧返回 null，焦点域会自行重试到 DOM 就位
              initialFocus: () => {
                const content = refs.get('getContentEl')()
                // 浮层内容还没挂上：返回 null，焦点域稍后重试
                if (!content)
                  return null
                const path = context.get('focusedPath')
                const anchor = path?.[path.length - 1] ?? null
                // 已经挑出锚点：落到它对应的条目上
                if (anchor != null)
                  return findCascaderItemEl(content, anchor)
                // 本轮该有锚点却还没挑出来：返回 null 让焦点域重试，别滑到列上定死
                if (!(context.get('focusIntent') === 'selected' && context.get('value').length === 0))
                  return null
                // 确实不该有锚点（指针打开且无选中值）：焦点歇在容器上
                return cascaderRestingEl(content, prop('collection'))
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
