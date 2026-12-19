/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionFn, Scope } from '@xihan-ui/core'
import type { BranchLoadPort } from '../shared/collection/lazy-branch'
import type { DragAnnounceKind, DropTarget } from '../shared/drag/drag'
import type { TreeNode, TreeNodeMeta, TreeNodeMoveDetails, TreePressedPart, TreeSchema, TreeSelectionMode, TreeVisibleNode } from './tree.types'
import { applySelection, cascadeToggle, collapseChecked, createTypeahead, ITEM_VALUE_ATTR, setup, trackReorder } from '@xihan-ui/core'
import { createMultiPointerSession, resolveSessionDoc, shouldActivate } from '@xihan-ui/pointer'
import { normalizeSelectionValues, sameArray as sameValues, toggleArrayValue, uniqueArray as unique } from '../shared/collection/array'
import { awaitsExpandAll, expandableBranches, seedExpandedValue } from '../shared/collection/expand-all'
import {
  abortBranchLoads,
  beginBranchLoad,
  cancelBranchLoad,
  cancelBranchLoads,
  resolveLazyCollection,
  syncBranchLoads,
} from '../shared/collection/lazy-branch'
import { matchTreeNodeLabel, resolveTreeSearch } from '../shared/collection/tree-search'
import { attachDisclosureMotion } from '../shared/disclosure/disclosure-motion'
import { hitAlongNested } from '../shared/drag/drag'
import { dragAnnouncement } from '../shared/drag/drag-announce'
import { snapshotDrift } from '../shared/drag/drag-drift'
import { TREE_ROW_SELECTOR } from './tree.anatomy'
import { isTreeDropAllowed, treeMoveOf } from './tree.drag'

const { createMachine } = setup<TreeSchema>()

/**
 * 深度优先走一遍 collection，按 shouldDescend 决定要不要下潜。
 * 环路防护取祖先链而不是见过的全部值：一个节点出现在自己的祖先链上才是真环，
 * 同一个值出现在两条不相干的分支里只是作者写错了 value。
 */
function collectNodes(
  collection: readonly TreeNode[],
  shouldDescend: (value: string) => boolean,
): TreeNodeMeta[] {
  const out: TreeNodeMeta[] = []

  const walk = (
    nodes: readonly TreeNode[],
    level: number,
    parent: string | null,
    indexPath: readonly number[],
    ancestors: ReadonlySet<string>,
  ): void => {
    const setSize = nodes.length
    nodes.forEach((node, i) => {
      // children 给了数组即为分支，空数组也算，仍要报 aria-expanded
      const branch = Array.isArray(node.children)
      const path = [...indexPath, i]
      out.push({
        value: node.value,
        label: node.label ?? node.value,
        disabled: !!node.disabled,
        draggable: node.draggable !== false,
        tone: node.tone ?? null,
        description: node.description ?? null,
        branch,
        level,
        posInSet: i + 1,
        setSize,
        parent,
        indexPath: path,
      })
      // 叶子、已在祖先链上（自引用的环）、或调用方不要往下：不下潜
      if (!branch || ancestors.has(node.value) || !shouldDescend(node.value))
        return
      walk(node.children!, level + 1, node.value, path, new Set([...ancestors, node.value]))
    })
  }

  walk(collection, 1, null, [], new Set())
  return out
}

/**
 * 把树摊平成可见行序列：只有展开的分支才把子节点算进去，收起分支的整棵子树一行不出。
 * 方向键、Home/End、连打检索、'*' 展开同级全部在这个序列上走，而不是在原始树上走；
 * 收起分支的子节点仍留在 DOM 里（只是 hidden），查 DOM 分不清可见与否。
 */
export function flattenTree(
  collection: readonly TreeNode[],
  expandedValue: readonly string[],
): TreeVisibleNode[] {
  const expanded = new Set(expandedValue)
  return collectNodes(collection, value => expanded.has(value))
    .map(meta => ({ ...meta, expanded: meta.branch && expanded.has(meta.value) }))
}

/**
 * 全树索引：值 → 层级元信息，收起分支里的节点也在其中。
 * 与摊平分开：收起分支的子节点仍要渲染，连接层照样得给它们产出 aria-level 这些属性。
 * value 重复时以先出现的为准。
 */
export function indexTree(collection: readonly TreeNode[]): Map<string, TreeNodeMeta> {
  const out = new Map<string, TreeNodeMeta>()
  for (const meta of collectNodes(collection, () => true)) {
    if (!out.has(meta.value))
      out.set(meta.value, meta)
  }
  return out
}

/** 选中集合的不变量：单选恒为长度 ≤ 1，复选去重。公开 API 与内部写入都经这里收口。 */
function normalizeSelection(next: readonly string[], mode: TreeSelectionMode): string[] {
  return normalizeSelectionValues(next, mode !== 'single')
}

type TreeActionParams = Parameters<ActionFn<TreeSchema>>[0]
type TreeProp = <K extends keyof TreeSchema['props']>(k: K) => TreeSchema['props'][K]

/** 有效树：作者的 collection，懒分支补上已取回的子项（还没取回的补空数组）。动作与连接层都照它算。 */
function treeCollection(prop: TreeProp, context: { get: (k: 'loadedChildren') => Record<string, TreeNode[]> }): TreeNode[] {
  return resolveLazyCollection(prop('collection') ?? [], context.get('loadedChildren'))
}

interface TreeViewContext {
  get: <K extends 'loadedChildren' | 'expandedValue' | 'searchExpanded'>(k: K) => TreeSchema['context'][K]
}

/**
 * 此刻摊平用的那份树与展开集合：搜索视图里是裁剪后的树与它自己的展开集合，
 * 否则是有效树与作者的 expandedValue。connect 与动作都经这里取，两边算出的可见行才一致。
 */
export function treeView(
  prop: TreeProp,
  context: TreeViewContext,
): { nodes: TreeNode[], expanded: string[], searching: boolean } {
  const nodes = treeCollection(prop, context)
  const search = resolveTreeSearch(nodes, prop('filterText') ?? '', prop('filter') ?? matchTreeNodeLabel)
  return search
    ? { nodes: search.nodes, expanded: context.get('searchExpanded'), searching: true }
    : { nodes, expanded: context.get('expandedValue'), searching: false }
}

/** 懒分支取数接到本组件的 context、prop 与 refs 上；取数本身是与树选择共用的一套。 */
function branchLoadPort(params: TreeActionParams): BranchLoadPort<TreeNode> {
  const { context, prop, refs, scope } = params
  return {
    component: 'Tree',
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

// 展开集合与选中集合都住在 context 的 cell 里，受控/非受控在 cell 收口，
// 不需要影子事件与受控守卫。
export const treeMachine = createMachine({
  name: 'tree',
  context: ({ prop, cell }) => ({
    // 懒分支：相位与取回的子项分开放，取回的子项不写回作者的 collection
    branchLoads: cell(() => ({ defaultValue: {} })),
    loadedChildren: cell(() => ({ defaultValue: {} })),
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
    // 搜索视图的展开集合：不受控、不对外通知。挂载时就带着检索词的，首帧即展开命中节点的祖先；
    // 写成 getter 的理由同上，裁树只在建值时走一遍
    searchExpanded: cell<string[]>(() => ({
      // 检索词决定的初始展开集合：命中节点的祖先分支；写成 getter 是为了只在建值与重置时才算
      get defaultValue() {
        return resolveTreeSearch(prop('collection') ?? [], prop('filterText') ?? '', prop('filter') ?? matchTreeNodeLabel)?.expanded ?? []
      },
      isEqual: sameValues,
    })),
    selection: cell<string[]>(() => ({
      value: prop('selection'),
      defaultValue: prop('defaultSelection') ?? [],
      isEqual: sameValues,
      onChange: value => prop('onSelectionChange')?.({ value }),
    })),
    // 勾选与选中是两份状态：checkable 下点勾选框与空格改它，点行照旧改选中
    checked: cell<string[]>(() => ({
      value: prop('checked'),
      defaultValue: prop('defaultChecked') ?? [],
      isEqual: sameValues,
      onChange: value => prop('onCheckedChange')?.({ value }),
    })),
    // 焦点锚点不受控、不对外通知：它只服务 roving tabindex 与方向键起点
    focusedValue: cell<string | null>(() => ({ defaultValue: null })),
    selectionAnchor: cell<string | null>(() => ({ defaultValue: null })),
    selectionBaseline: cell<string[] | null>(() => ({ defaultValue: null })),
    draggingNode: cell<string | null>(() => ({ defaultValue: null })),
    dropTarget: cell<DropTarget | null>(() => ({ defaultValue: null })),
    announcement: cell<string>(() => ({ defaultValue: '' })),
    // 按压通道：正被按住的那一个（节点按 value 记、叶子行与分支行分开认），与选中、展开无关
    pressedPart: cell<TreePressedPart | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
  }),
  // 按住途中整棵树转入禁用 / 加载：不会再来 keyup，按压面由机器自己收
  entry: ['followSelection'],
  // 监听 props 与 context：禁用 / 加载变化时松开按压，选中变化时校正连选锚点，
  // 数据树变化时校正取数并补做「默认全展开」，展开集合变化时取消或发起取数，检索词变化时重置搜索视图的展开
  watch: ({ track, prop, context, action }) => {
    track([() => prop('disabled'), () => prop('loading')], () => action(['releaseWhenInert']))
    track([context.dep('selection')], () => action(['followSelection']))
    // 外部删掉或补齐分支时，在途的旧请求必须失效，不能把结果写回已不存在的数据树
    track([() => prop('collection')], () => action(['syncBranchLoads', 'seedExpandAll']))
    // 受控 expandedValue、setExpandedValue 与键盘展开共用这一个入口：展开的懒分支去取，收起的中止
    track([context.dep('expandedValue')], () => action(['loadExpandedBranches']))
    // 只跟检索词：collection 与 filter 常是每次渲染新建的身份，跟它们会把用户在搜索视图里手动收展的那几下冲掉
    track([() => prop('filterText')], () => action(['syncSearchExpanded']))
  },
  // 跟手的会话整个生命周期都在，不按拖动状态挂卸。常驻的代价只是几个早退的
  // pointermove，换来的是树的状态树一行都不用改——8 个既有事件原地不动
  effects: ['trackPointer', 'trackBranchLoads', 'trackBranchDisclosure'],
  refs: ({ prop }) => ({
    typeahead: createTypeahead(),
    gesture: null,
    nodeDrag: null,
    reorder: null,
    knownSelection: null,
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
  initialState: () => 'idle',
  states: {
    idle: {
      // 省略 target：只跑 actions，不换状态
      on: {
        'EXPANDED.SET': { actions: ['setExpanded'] },
        'BRANCH.EXPAND': { actions: ['loadExpandedBranch', 'expandBranch'] },
        'BRANCH.COLLAPSE': { actions: ['collapseBranch'] },
        'BRANCH.TOGGLE': { actions: ['loadExpandedBranch', 'toggleBranch'] },
        'BRANCH.RETRY': { actions: ['retryBranch'] },
        'SELECTION.SET': { actions: ['setSelection'] },
        'NODE.SELECT': { actions: ['selectNode'] },
        'CHECKED.SET': { actions: ['setChecked'] },
        'NODE.CHECK': { actions: ['checkNode'] },
        'NODE.FOCUS': { actions: ['setFocusedValue'] },
        'TREE.BLUR': { actions: ['clearFocusedValue'] },
        'NODE_DRAG.START': { actions: ['startNodeDrag'] },
        'NODE_DRAG.MOVE': { actions: ['trackNodeDrag'] },
        'NODE_DRAG.END': { actions: ['endNodeDrag'] },
        'NODE_DRAG.CANCEL': { actions: ['cancelNodeDrag'] },
        // 键盘换位不进拖动态：按一下就是一次已过守卫的完整提交
        'NODE.MOVE_BY': { actions: ['moveNodeBy'] },
        // 按压通道：禁用 / 加载不进，节点自身禁用随事件带入
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        'PRESS.END': { actions: ['endPress'] },
      },
    },
  },
  implementations: {
    guards: {
      // 整棵树禁用或加载中都改不了选中与展开，一票否决；节点自身的禁用随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !prop('disabled') && !prop('loading') && !e.disabled
      },
    },
    effects: {
      /** 子层的展开与收起按实测高度补间，下面的行随之挪过去。虚拟滚动的行会被回收复用，不补 */
      trackBranchDisclosure: ({ scope, prop, flush }) => {
        // 虚拟滚动的行会被回收复用，不接展开收起动效
        if (prop('virtualizer'))
          return
        return attachDisclosureMotion(scope, flush, scope.partId('tree', 'tree'), () => ({
          content: `[data-scope='tree'][data-part='branch-content']`,
        })).stop
      },
      /**
       * 跟住按在节点上的那根手指。
       *
       * 监听挂在文档上：拖出树、拖出窗口都要继续跟，系统收走指针也会收尾。
       * 会话只跟调用方交进来的那一根——连接层在按下时判完是不是该起拖再交。
       */
      trackPointer: ({ refs, scope, send }) => {
        const session = createMultiPointerSession({
          doc: resolveSessionDoc(scope.getDoc().documentElement),
          // 会话报告指针位置：有第一根指针才发拖动移动事件
          onChange: (points: readonly { clientY: number }[]) => {
            const first = points[0]
            if (first)
              send({ type: 'NODE_DRAG.MOVE', clientY: first.clientY })
          },
          onEnd: ({ reason }: { reason: string }) =>
            send({ type: reason === 'pointercancel' ? 'NODE_DRAG.CANCEL' : 'NODE_DRAG.END' }),
        })
        refs.set('gesture', session)
        return () => {
          session.dispose()
          refs.set('gesture', null)
          refs.get('reorder')?.()
          refs.set('reorder', null)
        }
      },

      // 挂载后为初始就展开的懒分支取数；卸载时中止所有在途请求
      trackBranchLoads: (params) => {
        params.flush(() => params.scope.getWin().queueMicrotask(() => {
          const port = branchLoadPort(params)
          // 初始就展开的懒分支：逐个尝试取数（非懒分支不会真取）
          for (const value of params.context.get('expandedValue'))
            beginBranchLoad(port, value, false)
        }))
        return () => abortBranchLoads(branchLoadPort(params).runtime)
      },
    },
    actions: {
      // 记下正被按住的部件与节点
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.START')
          return
        context.set('pressedPart', e.part)
        context.set('pressedValue', e.value)
      },
      // 只收自己那一下：另一个部件或另一个节点的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.END' || context.get('pressedPart') !== e.part || context.get('pressedValue') !== e.value)
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 按住途中整棵树禁用或开始加载：替它松开
      releaseWhenInert: ({ context, prop }) => {
        if (context.get('pressedPart') == null || !(prop('disabled') || prop('loading')))
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },

      // 记下起手的节点、各节点位置快照与起手高度；从把手起手即刻进入拖动，整个节点起手要等走够激活距离
      startNodeDrag: ({ context, refs, event }) => {
        const e = event.current()
        if (e.type !== 'NODE_DRAG.START')
          return
        refs.set('nodeDrag', { value: e.value, rects: e.rects, originY: e.originY, activated: !!e.activate, source: e.source })
        // 从把手起手即刻算拖；整个节点起手时按下还不算拖，要等走够激活距离
        context.set('draggingNode', e.activate ? e.value : null)
        context.set('dropTarget', null)
        context.set('announcement', '')
      },

      // 指针移动时：过了激活距离才算拖动，再按指针位置命中落点，不合法的落点记为 null
      trackNodeDrag: ({ context, prop, refs, event }) => {
        const e = event.current()
        const session = refs.get('nodeDrag')
        if (e.type !== 'NODE_DRAG.MOVE' || !session)
          return
        if (!session.activated) {
          // 整个节点都是拖动源，没有把手表明意图：要走够激活距离才算拖动，
          // 否则点一下选中就会被算成一次零位移的拖拽
          if (!shouldActivate({ x: 0, y: e.clientY - session.originY }))
            return
          refs.set('nodeDrag', { ...session, activated: true })
          context.set('draggingNode', session.value)
        }
        const meta = indexTree(treeCollection(prop, context))
        // 命中要减掉版面漂移换算回快照坐标；激活上面用的是原始视口坐标，
        // 两件事在两个坐标系里判——内容滚过去了但手没动，不算拖了一段
        const point = e.clientY - snapshotDrift(session.source, session.rects, session.value, 'y')
        // 只有分支收得下孩子；叶子上只有前后两档，没有「落进去」
        const hit = hitAlongNested(session.rects, point, value => !!meta.get(value)?.branch)
        const ok = hit != null && isTreeDropAllowed(meta, session.value, hit, prop('allowNodeDrop'))
        context.set('dropTarget', ok ? hit : null)
      },

      // 松手：没激活过只是点击，什么也不做；有合法落点就提交搬家，没有落点则播报被拒绝
      endNodeDrag: ({ context, prop, refs, scope }) => {
        const session = refs.get('nodeDrag')
        const target = context.get('dropTarget')
        clearNodeDrag(context, refs)
        // 没激活过就只是按了一下：不是拖动，什么都不做也不播报
        if (!session?.activated)
          return
        if (!target) {
          announceNodeMove(context, prop, 'rejected', session.value)
          return
        }
        commitNodeMove(context, prop, session.value, target, 'dropped', () => armReorder(scope, refs))
      },

      // 手势被系统打断：清掉拖动状态，真拖过才播报已取消
      cancelNodeDrag: ({ context, prop, refs }) => {
        const session = refs.get('nodeDrag')
        clearNodeDrag(context, refs)
        // 没激活过只是按了一下：不播报
        if (session?.activated)
          announceNodeMove(context, prop, 'canceled', session.value)
      },

      // 键盘换位：落点合法就直接提交搬家，不进拖动态
      moveNodeBy: ({ context, prop, event, refs, scope }) => {
        const e = event.current()
        if (e.type !== 'NODE.MOVE_BY')
          return
        const meta = indexTree(treeCollection(prop, context))
        // 落点不合法（落进自己 / 后代、禁用、被作者否决）：播报被拒绝
        if (!isTreeDropAllowed(meta, e.value, e.target, prop('allowNodeDrop'))) {
          announceNodeMove(context, prop, 'rejected', e.value)
          return
        }
        commitNodeMove(context, prop, e.value, e.target, 'moved', () => armReorder(scope, refs))
      },

      // 在真正写入 expandedValue 前看旧值：重复展开与收起都不会悄悄再发请求；
      // 受控时宿主不写回展开态，用户的这次展开意图照样去取
      loadExpandedBranch: (params) => {
        const e = params.event.current()
        if (e.type !== 'BRANCH.EXPAND' && e.type !== 'BRANCH.TOGGLE')
          return
        // 展开前还没展开：这次是展开动作，开始取数
        if (!treeView(params.prop, params.context).expanded.includes(e.value))
          beginBranchLoad(branchLoadPort(params), e.value, false)
      },
      // 重试：强制重新取这一枝的子项
      retryBranch: (params) => {
        const e = params.event.current()
        if (e.type === 'BRANCH.RETRY')
          beginBranchLoad(branchLoadPort(params), e.value, true)
      },
      // 展开集合变了：先中止已不在展开集合里的取数，再为展开的分支补取
      loadExpandedBranches: (params) => {
        const port = branchLoadPort(params)
        const expanded = new Set(params.context.get('expandedValue'))
        cancelBranchLoads(port, expanded)
        for (const value of expanded)
          beginBranchLoad(port, value, false)
      },
      // 数据树变了：让在途与已取回的取数结果对齐新的树，再为仍展开的分支补取
      syncBranchLoads: (params) => {
        const port = branchLoadPort(params)
        syncBranchLoads(port)
        for (const value of params.context.get('expandedValue'))
          beginBranchLoad(port, value, false)
      },

      // 默认全部展开而数据晚到：挂载时 collection 还是空的，第一份非空的到了才展开，只此一次。
      // 等的这段时间里展开集合已被写过或转成了受控，就不再替作者决定
      seedExpandAll: ({ context, prop, refs }) => {
        // 没在等首份数据（已展开过或不需要）：不处理
        if (!refs.get('expandAllPending'))
          return
        const collection = prop('collection') ?? []
        // 数据仍是空的：继续等
        if (collection.length === 0)
          return
        refs.set('expandAllPending', false)
        if (prop('expandedValue') === undefined && context.get('expandedValue').length === 0)
          context.set('expandedValue', expandableBranches(collection))
      },
      // 外部整组替换展开集合，去重后写入
      setExpanded: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'EXPANDED.SET')
          return
        context.set('expandedValue', unique(e.value))
      },
      /** 换检索词：搜索视图的展开集合重置为「因子孙命中而留下的分支」；不搜索时清空。 */
      syncSearchExpanded: ({ context, prop }) => {
        const search = resolveTreeSearch(treeCollection(prop, context), prop('filterText') ?? '', prop('filter') ?? matchTreeNodeLabel)
        context.set('searchExpanded', search?.expanded ?? [])
      },
      // 搜索视图里的展开收起只改它自己的展开集合，不动作者的 expandedValue
      expandBranch: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.EXPAND')
          return
        const key = treeView(prop, context).searching ? 'searchExpanded' : 'expandedValue'
        const current = context.get(key)
        // 已经展开：不重复加入
        if (current.includes(e.value))
          return
        context.set(key, [...current, e.value])
      },
      // 收起分支：中止它在途的取数；搜索视图里改的是搜索自己那份展开集合
      collapseBranch: (params) => {
        const { context } = params
        const e = params.event.current()
        if (e.type !== 'BRANCH.COLLAPSE')
          return
        cancelBranchLoad(branchLoadPort(params), e.value)
        const key = treeView(params.prop, context).searching ? 'searchExpanded' : 'expandedValue'
        context.set(key, context.get(key).filter(v => v !== e.value))
      },
      // 切换展开；原本展开的就是收起，顺带中止在途取数
      toggleBranch: (params) => {
        const { context } = params
        const e = params.event.current()
        if (e.type !== 'BRANCH.TOGGLE')
          return
        const key = treeView(params.prop, context).searching ? 'searchExpanded' : 'expandedValue'
        const current = context.get(key)
        // 原本是展开的：这次是收起，中止在途取数
        if (current.includes(e.value))
          cancelBranchLoad(branchLoadPort(params), e.value)
        context.set(
          key,
          toggleArrayValue(current, e.value),
        )
      },
      // 外部整组替换选中，按选择模式归一（单选只留一项）
      setSelection: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'SELECTION.SET')
          return
        context.set('selection', normalizeSelection(e.value, prop('selectionMode') ?? 'single'))
      },
      // 选中换成了树上一次所知之外的一份（受控时宿主另写了值、setSelection、初始的选中）：空了就清掉连选的锚点；
      // 多出了别的项，锚点挪到多出来的最后一项；只是少了几项（宿主筛过树提的选中、外面取消了几项）锚点不动
      followSelection: ({ context, refs }) => {
        const next = context.get('selection')
        const known = refs.get('knownSelection')
        refs.set('knownSelection', next)
        // 选中与树上一次所知相同：不动锚点
        if (known !== null && sameValues(next, known))
          return
        const added = next.filter(value => !known?.includes(value))
        // 只是少了几项（没有新增）：锚点不动
        if (next.length > 0 && added.length === 0)
          return
        context.set('selectionAnchor', added.at(-1) ?? null)
        context.set('selectionBaseline', null)
      },
      // 选中节点：extended 按文件管理器的规则，multiple 是切换（可级联），single 是换成这一项；Shift 选一段，Ctrl/Cmd 加选
      selectNode: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'NODE.SELECT')
          return
        const current = context.get('selection')
        const anchor = context.get('selectionAnchor')
        const mode = prop('selectionMode') ?? 'single'
        // 树自己提的选中先记下，宿主照着写回时不算从外面换的
        const commit = (next: string[]): void => {
          refs.set('knownSelection', next)
          context.set('selection', next)
        }

        // extended：按文件管理器那套。Shift 选一段整份替换，同时按 Ctrl/Cmd 则并进 Shift 前的选中，锚点不动；
        // Ctrl/Cmd 切换这一项、裸点换成这一项，锚点都挪过来
        if (mode === 'extended') {
          if (e.extend && anchor != null) {
            const view = treeView(prop, context)
            const order = flattenTree(view.nodes, view.expanded).map(row => row.value)
            const baseline = e.additive ? (context.get('selectionBaseline') ?? current) : []
            context.set('selectionBaseline', e.additive ? baseline : null)
            const next = applySelection({
              state: { selected: baseline, anchor },
              mode: 'multiple',
              value: e.value,
              extend: true,
              additive: !!e.additive,
              items: order,
            })
            commit([...next.selected])
            return
          }
          context.set('selectionAnchor', e.value)
          context.set('selectionBaseline', null)
          commit(
            e.additive
              ? (toggleArrayValue(current, e.value))
              : [e.value],
          )
          return
        }

        // checkable 下级联归勾选集合，选中集合照朴素规则走
        const cascade = !!prop('cascade') && !prop('checkable')
        // 按住 Shift 选一段。级联那一路不接：勾一个本来就带一片，
        // 再叠上范围选，选出来什么会难以预料
        if (e.extend && mode === 'multiple' && !cascade && anchor != null) {
          const view = treeView(prop, context)
          // 全序取展开后的可见行：折叠起来的子节点不在屏幕上，不该被一段选进去；搜索视图里就是裁剪后的那几行
          const order = flattenTree(view.nodes, view.expanded).map(row => row.value)
          const baseline = context.get('selectionBaseline') ?? current
          context.set('selectionBaseline', baseline)
          const next = applySelection({
            state: { selected: baseline, anchor },
            mode: 'multiple',
            value: e.value,
            extend: true,
            additive: true,
            items: order,
          })
          commit([...next.selected])
          return
        }
        context.set('selectionAnchor', e.value)
        context.set('selectionBaseline', null)
        // 单选没有取消选中这回事，点两下不会把树点空
        if (mode === 'single') {
          commit([e.value])
          return
        }
        // 级联：整枝传导后按收敛策略落对外值；朴素切换只动被点的那一个
        if (cascade) {
          const roots = treeCollection(prop, context)
          const state = cascadeToggle(roots, current, e.value)
          commit(collapseChecked(roots, state.checked, prop('checkedStrategy') ?? 'child'))
          return
        }
        commit(
          toggleArrayValue(current, e.value),
        )
      },
      // 外部整组替换勾选集合，去重后写入
      setChecked: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'CHECKED.SET')
          return
        context.set('checked', [...new Set(e.value)])
      },
      // 勾选只在 checkable 下有意义；级联时整枝传导后按收敛策略落对外值，与多选的级联同一套规则
      checkNode: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'NODE.CHECK' || !prop('checkable'))
          return
        const current = context.get('checked')
        if (prop('cascade')) {
          const roots = treeCollection(prop, context)
          const state = cascadeToggle(roots, current, e.value)
          context.set('checked', collapseChecked(roots, state.checked, prop('checkedStrategy') ?? 'child'))
          return
        }
        context.set('checked', toggleArrayValue(current, e.value))
      },
      // 记下焦点锚点
      setFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'NODE.FOCUS')
          context.set('focusedValue', e.value)
      },
      // 焦点离场只清焦点锚点，展开与选中留着
      clearFocusedValue: ({ context, refs }) => {
        context.set('focusedValue', null)
        // 焦点走了缓冲也得丢，否则下次进来首字母会拼进上一轮查询串
        refs.get('typeahead').clear()
      },
    },
  },
})

/** 播报与提交两处都要写 announcement，抽一个最小接口，别把整个 service 拖进来。 */
interface NodeDragContext {
  get: (k: 'loadedChildren') => Record<string, TreeNode[]>
  set: (k: 'announcement', v: string) => void
}

/**
 * 播报一句。位置说的是「在新的那一层里第几个」——用户关心的是搬到哪儿了。
 * 落脚处说的是那一层的名字，父为 null 时报根层的说法。
 */
function announceNodeMove(
  context: NodeDragContext,
  prop: <K extends keyof TreeSchema['props']>(k: K) => TreeSchema['props'][K],
  kind: DragAnnounceKind,
  value: string,
  move?: TreeNodeMoveDetails,
): void {
  const meta = indexTree(treeCollection(prop, context))
  const self = meta.get(value)
  // 落点在哪一层，那一层就有几个；说不出层时退回它此刻所在的层
  const parent = move ? move.parent : (self?.parent ?? null)
  const siblings = countSiblings(meta, parent)
  // 节点名：作者给了 item 就用它，节点自己的 label 是兜底。父节点的名字也走这一条
  const label = (id: string): string => prop('translations')?.item?.(id) ?? meta.get(id)?.label ?? id
  context.set('announcement', dragAnnouncement(kind, {
    value,
    position: (move ? move.index : (self?.posInSet ?? 1) - 1) + 1,
    total: move ? siblings + (move.parent === (self?.parent ?? null) ? 0 : 1) : siblings,
    into: parent == null ? null : label(parent),
    translations: {
      ...prop('translations'),
      item: label,
    },
  }))
}

/** 某一层有几个节点。父为 null 即根层。 */
function countSiblings(meta: ReadonlyMap<string, TreeNodeMeta>, parent: string | null): number {
  let count = 0
  // 按 parent 反查：同一层的节点数
  for (const node of meta.values()) {
    if (node.parent === parent)
      count += 1
  }
  return count
}

/**
 * 落点折算成搬家，报给宿主并播报。
 *
 * collection 是 prop，库没有一份自己的树可写，所以只发意图、写回归宿主——
 * 它本来就是那棵树的主人。
 */
function commitNodeMove(
  context: NodeDragContext,
  prop: <K extends keyof TreeSchema['props']>(k: K) => TreeSchema['props'][K],
  value: string,
  target: DropTarget,
  kind: DragAnnounceKind,
  beforeCommit: () => void,
): void {
  const meta = indexTree(treeCollection(prop, context))
  const move = treeMoveOf(meta, value, target)
  // 折算不出搬家（落点就是原位）：播报被拒绝，不通知宿主
  if (!move) {
    announceNodeMove(context, prop, 'rejected', value)
    return
  }
  beforeCommit()
  prop('onNodeMove')?.(move)
  announceNodeMove(context, prop, kind, value, move)
}

/**
 * 报出搬家之前记下每一行此刻的排布位，宿主写回 collection、行换到新位置的那一批变更里，
 * 行从旧位置滑到新位置（皮肤给行的 translate 过渡）。宿主可能重建换了父的节点，行按节点值认身份：
 * 叶子行自己带值，分支行的值在外面那层 branch 上。上一次没等到写回的先停掉。
 */
function armReorder(
  scope: Scope,
  refs: { get: (k: 'reorder') => (() => void) | null, set: (k: 'reorder', v: (() => void) | null) => void },
): void {
  refs.get('reorder')?.()
  const tree = scope.getById(scope.partId('tree', 'tree'))
  refs.set('reorder', tree
    ? trackReorder(tree, { item: TREE_ROW_SELECTOR, key: row => row.closest(`[${ITEM_VALUE_ATTR}]`)?.getAttribute(ITEM_VALUE_ATTR) ?? null })
    : null)
}

/** 收尾：拖动态的三样一起清干净，别留半截。 */
function clearNodeDrag(
  context: { set: (k: 'draggingNode' | 'dropTarget', v: null) => void },
  refs: { set: (k: 'nodeDrag', v: null) => void },
): void {
  refs.set('nodeDrag', null)
  context.set('draggingNode', null)
  context.set('dropTarget', null)
}
