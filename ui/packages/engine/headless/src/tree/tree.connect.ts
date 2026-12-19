/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, Orientation, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { DragRect } from '../shared/drag/drag'
import type { TreeApi, TreeBranchLoadSnapshot, TreeNode, TreeNodeMeta, TreePressedPart, TreeSchema, TreeTranslations, TreeVisibleNode } from './tree.types'
import { cascadeState, contains, createPressTracker, dataAttr, focusItem, hasCommandModifier, indexOfValue, inlineArrowKeys, isComposingEvent, isItemDisabled, ITEM_VALUE_ATTR, itemQuerySelector, itemValue, matchTypeahead, navigateItems, navIntentFromKey, queryItems, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { TREE_EN_US } from '../locale/en-US'
import { expandableBranches } from '../shared/collection/expand-all'
import { branchLoadSnapshotOf, resolveLazyCollection } from '../shared/collection/lazy-branch'
import { treeArrowIntent } from '../shared/collection/tree-nav'
import { matchTreeNodeLabel, resolveTreeSearch } from '../shared/collection/tree-search'
import { assertCollectionVirtualizer, virtualCollectionMatch, virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { isEditableTarget } from '../shared/dom/editable-target'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { fromInlineControl } from '../shared/dom/interactive-target'
import { resolveTranslations } from '../shared/translations'
import { treeAnatomy, treeBranchQuery, treeItemQuery } from './tree.anatomy'
import { treeMoveCommand, treeMoveIntentFromKey } from './tree.drag'
import { flattenTree, indexTree } from './tree.machine'

const parts = treeAnatomy.build()

/**
 * 子节点全是叶子的那些分支——横排只开给它们。
 *
 * 判据是「这一层不再往下分」而不是「深度等于几」：同一棵树里各枝深浅不一，
 * 按深度判会把浅枝的中间层也横过来。
 */
function collectLeafOnlyBranches(nodes: TreeNode[]): Set<string> {
  const out = new Set<string>()
  // 深度优先找出子节点全是叶子的分支，记进集合
  const walk = (list: TreeNode[]): void => {
    for (const node of list) {
      // 叶子没有子层：不往下找
      if (!node.children)
        continue
      // 子层非空且每个子节点都是叶子：记下这个分支
      if (node.children.length > 0 && node.children.every(child => !child.children))
        out.add(node.value)
      walk(node.children)
    }
  }
  walk(nodes)
  return out
}

/**
 * 作者在节点上标的「我这一层子节点怎么排」，按 value 建表供 branch-content 查。
 */
function collectChildrenOrientations(nodes: TreeNode[]): Map<string, Orientation> {
  const out = new Map<string, Orientation>()
  // 深度优先收集节点上显式写的子层排布
  const walk = (list: TreeNode[]): void => {
    for (const node of list) {
      // 叶子没有子层：不往下找
      if (!node.children)
        continue
      // 节点写了 childrenOrientation：按 value 记下
      if (node.childrenOrientation)
        out.set(node.value, node.childrenOrientation)
      walk(node.children)
    }
  }
  walk(nodes)
  return out
}

/** 把树机器连成各部件的属性：先在渲染期算好有效树（懒分支补子项、检索裁剪）、可见行、选中 / 勾选 / 级联与拖动状态，再按部件产出属性与事件处理器。 */
export function connectTree<T extends PropTypes>(
  service: Service<TreeSchema>,
  normalize: NormalizeProps<T>,
): TreeApi<T> {
  const { context, prop, send, refs, scope } = service
  // 作者的 collection 是取数的依据；有效树在懒分支上补上已取回的子项，行、层级与级联都照它算
  const sourceCollection = prop('collection') ?? []
  const loadedChildren = context.get('loadedChildren')
  const fullCollection = resolveLazyCollection(sourceCollection, loadedChildren)
  // 关键词过滤：检索词非空时，摊平、导航与空态都按裁剪后的树算，展开集合换成搜索视图自己那一份；
  // 选中语义（级联）、标签、禁用与语气仍按整棵树算
  const search = resolveTreeSearch(fullCollection, prop('filterText') ?? '', prop('filter') ?? matchTreeNodeLabel)
  const searching = search != null
  const collection = search?.nodes ?? fullCollection
  const translations: TreeTranslations = resolveTranslations(TREE_EN_US, prop('translations'))
  const expandedValue = context.get('expandedValue')
  const viewExpanded = search ? context.get('searchExpanded') : expandedValue
  const selection = context.get('selection')
  // 可勾选：勾选与选中分开，勾选集合只在这一档里读写
  const checkable = !!prop('checkable')
  const checked = checkable ? context.get('checked') : []
  const treeDisabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = treeDisabled && !disabledByFieldset(prop)
  const loading = !!prop('loading')
  // 集合交给库时相位由库判；节点手写时库数不出有几条
  const counted = prop('collection') != null
  // 在途分两种：还没有节点时由在途占位承载，已有节点时不换成占位、行保留上一帧淡下
  const placeholderLoading = loading && (!counted || collection.length === 0)
  const refreshing = loading && !placeholderLoading
  // 形态恒有值：缺省 outline，读一眼 DOM 就知道这棵树有没有外框
  const variant = prop('variant') ?? 'ghost'
  // 尺寸恒有值：行、指示符盒与缩进都按这一档取尺，缺省 md
  const size = prop('size') ?? 'md'
  const dir = prop('dir') ?? 'ltr'
  // 横排只开给末端那一层；其余一律竖排，层级得靠竖排读出来
  const leafOrientation = prop('leafOrientation') ?? 'vertical'
  // 树不回绕：上键停在首行、下键停在末行
  const loop = prop('loop') ?? false
  const typeaheadOn = prop('typeahead') ?? true
  // 展开与选中分开：点行只选中，展开归箭头与左右方向键；作者显式打开才让点行顺带切换展开态
  const expandOnClick = prop('expandOnClick') ?? false
  const selectionMode = prop('selectionMode') ?? 'single'
  const multiselectable = selectionMode !== 'single'
  const ids = scope.ids('tree', 'label', 'tree')

  // 摊平与索引都是 (collection, 展开集合) 的纯函数；connect 在 Vue 的 render 期求值，此时 DOM 尚不存在。
  const rows = flattenTree(collection, viewExpanded)
  const virtualizer = prop('virtualizer')
  assertCollectionVirtualizer('Tree', virtualizer, rows.length, prop('collection') != null)
  const rowIndex = new Map(rows.map((row, index) => [row.value, index]))
  // 标签、禁用、语气与父子关系按整棵树查；层级三件套按此刻摊平的那棵树给，搜索视图里的位次与同级数才对得上
  const metaIndex = indexTree(fullCollection)
  const viewIndex = search ? indexTree(collection) : metaIndex
  // 搜索视图里不在裁剪后那棵树上的节点：手写整棵树的结构里它们照样在 DOM 上，连接层替作者收起。
  // 只在搜索时才发 hidden 这一位，平时不碰作者自己写的 hidden
  const outOfView = (value: string): Record<string, true | undefined> =>
    search ? { hidden: viewIndex.has(value) ? undefined : true } : {}
  const leafOnlyBranches = collectLeafOnlyBranches(collection)
  const childrenOrientations = collectChildrenOrientations(collection)
  const visible = new Map(rows.map(row => [row.value, row]))

  // 焦点锚点投影成可见的：祖先分支收起后节点仍在 DOM 里但已收起、不可聚焦，
  // 让它继续认领 tabindex=0 会让整棵树没有 Tab 停靠点
  const rawFocused = context.get('focusedValue')
  const focusedValue = rawFocused != null && visible.has(rawFocused) ? rawFocused : null

  const metaOf = (value: string): TreeNodeMeta | undefined => metaIndex.get(value)
  // 搜索时不可拖：裁剪后的位次不是数据里的位次，照它算出的落点会落错地方
  const nodeReorderable = !!prop('nodeReorderable') && !searching
  const draggingNode = context.get('draggingNode') ?? null
  // cell 初值是 undefined，这里连同收成 null：api 上写的是 | null
  const dropTarget = context.get('dropTarget') ?? null
  /** 与这个节点同一层的全部节点，按同层序号排。键盘换位只在同一层里挪。 */
  const siblingsOf = (value: string): string[] => {
    const parent = metaOf(value)?.parent ?? null
    return [...metaIndex.values()]
      .filter(node => node.parent === parent)
      .sort((a, b) => a.posInSet - b.posInSet)
      .map(node => node.value)
  }
  /** 这个节点此刻是不是落点，是的话落在哪一档。 */
  const dropSide = (value: string): 'before' | 'after' | 'inside' | undefined =>
    dropTarget?.targetValue === value ? dropTarget.position : undefined
  const isExpanded = (value: string): boolean => viewExpanded.includes(value)
  // 级联：父随子勾、部分勾中半选，从值集聚合得出。checkable 下聚合的是勾选集合，选中集合照朴素规则；
  // 否则只在 multiple 档聚合选中集合
  const cascade = (checkable || selectionMode === 'multiple') && !!prop('cascade')
  const cascaded = cascade ? cascadeState(fullCollection, checkable ? checked : selection) : null
  const isSelected = (value: string): boolean => (cascaded && !checkable ? cascaded.checked.has(value) : selection.includes(value))
  const isChecked = (value: string): boolean => checkable && (cascaded ? cascaded.checked.has(value) : checked.includes(value))
  const isIndeterminate = (value: string): boolean => cascaded?.indeterminate.has(value) ?? false
  // 行首勾选框：checkable 下方框画勾选集合；不开 checkable 时 multiple 档的点行就是切换，方框画选中集合。
  // 单选与 extended（裸点击是换成这一项）仍用行尾对号
  const checkbox = checkable || selectionMode === 'multiple'
  // 行的集合语境：checkable 下行首已是勾选框，选中（当前项）改由品牌淡底行面表达，走页内持久集合那一档；
  // 其余与树选择同一种读法（透明底 + 行尾对号）
  const rowContext = checkable ? 'page' : 'overlay'
  const checkMarkOf = (value: string): 'checked' | 'indeterminate' | 'unchecked' =>
    (checkable ? isChecked(value) : isSelected(value)) ? 'checked' : isIndeterminate(value) ? 'indeterminate' : 'unchecked'
  // 整棵树禁用向下传导到每个节点；节点也能在 collection 里单独禁用
  const isDisabled = (value: string): boolean => treeDisabled || !!metaOf(value)?.disabled
  /** 这个节点能不能被拖起来：开着 nodeReorderable、没禁用、节点自己没写 draggable: false。 */
  const canDrag = (value: string): boolean => nodeReorderable && !isDisabled(value) && metaOf(value)?.draggable !== false

  /**
   * 节点语气：只认 collection 里这一层自己写的那族色，不从父节点继承。
   * 没写时返回 undefined，作者直接写在部件上的 data-tone 原样留着。
   */
  const nodeTone = (value: string): string | undefined => metaOf(value)?.tone ?? undefined

  // 分支的子层怎么排：节点上标了 childrenOrientation 就以它为准；没标才退回结构判据——
  // 只有子节点全是叶子的那一层才吃 leafOrientation，中间层恒竖排
  const branchOrientation = (value: string): 'horizontal' | 'vertical' =>
    childrenOrientations.get(value) ?? (leafOnlyBranches.has(value) ? leafOrientation : 'vertical')

  // roving tabindex 的唯一锚点：焦点在树内跟焦点走，否则落在首个可见的选中节点上。
  // 取可见序而非选中集合的第一个，后者可能藏在收起的分支里、不可聚焦。
  const anchor = focusedValue ?? rows.find(row => selection.includes(row.value))?.value ?? null

  /** 节点（item 与 branch）共用的 ARIA 与身份属性。 */
  const nodeAttrs = (value: string): Record<string, string | number | undefined> => {
    const meta = viewIndex.get(value)
    return {
      // 导航、检索、选中与展开都以此为节点身份
      [ITEM_VALUE_ATTR]: value,
      'role': 'treeitem',
      // 层级三件套的事实源是 collection，不是 DOM 嵌套深度；不在 collection 里的节点不报层级
      'aria-level': meta?.level,
      'aria-posinset': meta?.posInSet,
      'aria-setsize': meta?.setSize,
      // 未选中必须显式输出 false，省略会让读屏无从区分未选中与不是可选节点
      'aria-selected': isSelected(value) ? 'true' : 'false',
      // 勾选是三态：读屏靠 aria-checked 报勾上与半选。checkable 下它说的是勾选集合，与 aria-selected（选中）各说各的；
      // 不开 checkable 时只有级联输出它
      'aria-checked': checkable || cascade
        ? ((checkable ? isChecked(value) : isSelected(value)) ? 'true' : isIndeterminate(value) ? 'mixed' : 'false')
        : undefined,
      // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、不派 click
      'aria-disabled': isDisabled(value) ? 'true' : 'false',
      // roving tabindex：整棵树只有锚点节点留在 Tab 序列内
      'tabindex': anchor === value ? 0 : -1,
    }
  }

  /** 叶子一系（item / item-text / item-indicator）共用的状态标记，样式层各处一致。 */
  const itemState = (value: string): Record<string, string | undefined> => ({
    'data-selected': dataAttr(isSelected(value)),
    'data-indeterminate': dataAttr(isIndeterminate(value)),
    'data-disabled': dataAttr(isDisabled(value)),
    // 焦点所在与选中互相独立：可以停在一个没被选中的节点上
    'data-highlighted': dataAttr(focusedValue === value),
  })

  /** 懒分支此刻的取数相位；不是懒分支时为 null。 */
  const branchLoads = context.get('branchLoads')
  const branchLoadState = (value: string): TreeBranchLoadSnapshot | null =>
    branchLoadSnapshotOf(sourceCollection, loadedChildren, branchLoads, value)
  const branchLoadedEmpty = (value: string): boolean => {
    const snapshot = branchLoadState(value)
    return snapshot?.status === 'loaded' && snapshot.empty
  }

  /** 正在取子节点的分支：作者写在 loadingValue 里的那几枝，加上交给 loadChildren 正在取的懒分支。 */
  const authorLoading = new Set(prop('loadingValue') ?? [])
  const isBranchLoading = (value: string): boolean => authorLoading.has(value) || branchLoadState(value)?.status === 'loading'

  /** 分支一系再多一个展开态，箭头旋转与子树收起都看它。 */
  const branchState = (value: string): Record<string, string | undefined> => ({
    ...itemState(value),
    'data-state': isExpanded(value) ? 'open' : 'closed',
  })

  /**
   * 懒分支的取数相位只写在 branch 与四个反馈部件上，不进控制行：集合条目家族按行上的 data-error 换告警面、
   * 并收掉悬停与按下，取数失败的这一行仍要能点、能按确认键重试。
   */
  const loadState = (value: string): Record<string, string | undefined> => ({
    'data-error': dataAttr(branchLoadState(value)?.status === 'error'),
    'data-empty': dataAttr(branchLoadedEmpty(value)),
    'data-load-state': branchLoadState(value)?.status,
  })

  /**
   * 可见行对应的节点元素，按可见序排列，只在事件那一刻读活 DOM。
   * 顺序不取文档序：收起分支的子节点仍留在文档里，按文档序走会走进看不见的子树。
   */
  const visibleEls = (tree: HTMLElement): HTMLElement[] => {
    const byValue = new Map<string, HTMLElement>()
    // 分支与叶子两类节点都收；同一个 value 只取文档里先出现的那个
    for (const el of [...queryItems(tree, treeBranchQuery), ...queryItems(tree, treeItemQuery)]) {
      const value = itemValue(el)
      // 没有 value 标记的节点不算
      if (value != null && !byValue.has(value))
        byValue.set(value, el)
    }
    return rows
      .map(row => byValue.get(row.value))
      .filter((el): el is HTMLElement => el != null)
  }

  /** 把手所在的那一行：叶子是 item，分支是 branch，两类都自报 data-value。 */
  const rowElOf = (el: HTMLElement): HTMLElement | null =>
    el.closest<HTMLElement>(`${parts.item.selector}, ${parts.branch.selector}`)

  /** 节点级处理器拿不到 branch 容器，只能就地往上找最近的那个（嵌套分支各认各的）。 */
  const branchElOf = (el: HTMLElement): HTMLElement | null => el.closest<HTMLElement>(parts.branch.selector)

  // 按压通道：真源是机器 context 里「正被按住的那一个」（节点按 value 记、叶子行与分支行分开认），各自合成
  // 一份跟踪器；Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 键盘在 tree 容器上收口（选中 / 展开），按压只记事实、不拦键；节点自身的禁用只有 connect 知道，随
  // PRESS.START 带给机器的 canPress 守卫
  const pressedPart = context.get('pressedPart')
  const pressedValue = context.get('pressedValue')
  const press = (part: TreePressedPart, value: string): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedPart') === part && context.get('pressedValue') === value,
    onChange: down => send(down
      ? { type: 'PRESS.START', part, value, disabled: isDisabled(value) }
      : { type: 'PRESS.END', part, value }),
  })
  /** 只认落在自己身上的事件：branch 裹着整棵子树，子节点上的按键与失焦会冒泡（React 的 onBlur 挂 focusout）上来。 */
  const onSelf = <E extends Event>(handler: (event: E) => void) => (event: E): void => {
    // 事件落在自己身上才处理；从子树冒泡上来的忽略
    if (event.target === event.currentTarget)
      handler(event)
  }

  /**
   * 量出可见节点此刻的纵向位置。
   *
   * 分支量的是 `branch-control` 而不是 `branch`：后者是「这一行 + 整棵子层」的外壳，
   * 展开着的时候它的矩形把整棵子树都吞进去，落点会永远命中最外层那个分支。
   * control 自己不带 value，回头找它所属的 branch 取。
   */
  function measureNodes(treeEl: HTMLElement): DragRect[] {
    const out: DragRect[] = []
    // 叶子量 item，分支量 branch-control，逐个读它们此刻的纵向位置
    for (const el of treeEl.querySelectorAll<HTMLElement>(
      '[data-scope="tree"][data-part="item"],[data-scope="tree"][data-part="branch-control"]',
    )) {
      // 收起的子层连同里面的一切都不占版面；作者自己给节点加的 hidden 一并跳过
      if (el.closest('[hidden]') || el.closest('[data-scope="tree"][data-part="branch-content"][data-state="closed"]'))
        continue
      const value = el.getAttribute(ITEM_VALUE_ATTR)
        ?? el.closest<HTMLElement>('[data-scope="tree"][data-part="branch"]')?.getAttribute(ITEM_VALUE_ATTR)
      // 找不到所属节点的值：跳过
      if (!value)
        continue
      const rect = el.getBoundingClientRect()
      out.push({ value, start: rect.top, size: rect.height })
    }
    return out
  }

  /**
   * 按在节点上。整个节点都是拖动源，没有把手。
   *
   * 按在节点里的交互控件上不起拖：那些地方按下去是要点它们，不是要搬这个节点。
   * 触屏不认——纵向手势在按下那一刻就归了浏览器滚动，touch-action 事后改不回来。
   */
  function onNodeDragStart(event: PointerEvent, value: string): void {
    // 节点不可拖、不是主键按下，或是触屏：不起拖
    if (!canDrag(value) || event.button !== 0 || event.pointerType === 'touch')
      return
    const el = event.currentTarget as HTMLElement | null
    // 按在节点里的交互控件上：不起拖
    if (fromInlineControl(event.target, el))
      return
    const treeEl = el?.closest<HTMLElement>('[data-scope="tree"][data-part="tree"]')
    const session = service.refs.get('gesture')
    // 找不到树容器、手势会话未就绪，或已有指针在跟：不起拖
    if (!treeEl || !session || session.points().length > 0)
      return
    // 登记这根指针并发起拖动；整个节点起手要等走够激活距离才算真拖
    session.add({ pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY })
    send({
      type: 'NODE_DRAG.START',
      value,
      rects: measureNodes(treeEl),
      originY: event.clientY,
      // 拖动源就是按下的那一行：拖动中拿它量版面整体挪了多远
      source: el,
    })
  }

  // 把焦点落到某个节点元素并记下锚点；返回节点的值，元素没有值标记时返回 null
  const focusValue = (el: HTMLElement | null): string | null => {
    const next = itemValue(el)
    // 元素没有值标记：不是节点，不处理
    if (next == null)
      return null
    focusItem(el)
    send({ type: 'NODE.FOCUS', value: next })
    return next
  }

  // 虚拟化的焦点落点：先记锚点，再让 Virtualizer 把目标行滚进来并聚焦；没有目标时返回 null
  const focusVirtualTarget = (target: { index: number, value: string } | null): string | null => {
    // 没有可落的目标，或没接 Virtualizer：不动
    if (!target || !virtualizer)
      return null
    send({ type: 'NODE.FOCUS', value: target.value })
    virtualizer.focusIndex(target.index, { align: 'auto', selector: `${itemQuerySelector(treeBranchQuery)}, ${itemQuerySelector(treeItemQuery)}` })
    return target.value
  }

  /** 方向键落点：起点用锚点，终点在可见行上算，禁用节点自动跳过。 */
  const focusBy = (tree: HTMLElement, intent: NavIntent): void => {
    // 虚拟化时按数据算落点，否则在已渲染的可见节点里导航
    if (virtualizer) {
      focusVirtualTarget(virtualCollectionTarget(rows, anchor, intent, {
        value: row => row.value,
        disabled: row => row.disabled,
        loop,
      }))
      return
    }
    focusValue(navigateItems(visibleEls(tree), anchor, intent, { loop }))
  }

  /** 按值把焦点搬到某一行（进子节点、回父节点用）。 */
  const focusOn = (tree: HTMLElement, value: string): void => {
    // 虚拟化时按行号交给 Virtualizer，否则在已渲染的可见节点里按值找
    if (virtualizer) {
      const index = rowIndex.get(value)
      focusVirtualTarget(index == null ? null : { index, value })
      return
    }
    focusValue(visibleEls(tree).find(el => itemValue(el) === value) ?? null)
  }

  /**
   * 连打检索的取字处是 collection 里的 label，不是节点 textContent：
   * 分支节点裹着整棵子树，textContent 会把所有子孙的文字一并算进去。
   */
  const nodeText = (el: HTMLElement): string => {
    const value = itemValue(el)
    // 元素没有值标记：没有可匹配的文字
    if (value == null)
      return ''
    return metaOf(value)?.label ?? value
  }

  /** 连打检索落点：从当前锚点的下一个绕一圈找，禁用节点跳过；未命中保持原状。 */
  const focusMatch = (tree: HTMLElement, query: string): void => {
    // 虚拟化时按数据匹配，否则在已渲染的可见节点里匹配
    if (virtualizer) {
      focusVirtualTarget(virtualCollectionMatch(rows, anchor, query, {
        value: row => row.value,
        text: row => metaOf(row.value)?.label ?? row.value,
        disabled: row => row.disabled,
        loop,
      }))
      return
    }
    const list = visibleEls(tree)
    focusValue(matchTypeahead(list, indexOfValue(list, anchor), query, {
      text: nodeText,
      skip: isItemDisabled,
    }))
  }

  /**
   * 确认键的落点：先选中，分支只在 expandOnClick 打开时顺带切换展开态。
   * 焦点此刻就在这一行上，收起子树不会把焦点困在里面。
   */
  const activate = (row: TreeVisibleNode): void => {
    // 节点或整棵树禁用：不响应
    if (row.disabled || treeDisabled)
      return
    // 取数失败的懒分支上，确认键是重试：焦点留在这一行，不改选中与展开
    if (row.branch && branchLoadState(row.value)?.status === 'error') {
      send({ type: 'BRANCH.RETRY', value: row.value })
      return
    }
    send({ type: 'NODE.SELECT', value: row.value })
    // 分支只在 expandOnClick 打开时才顺带切换展开
    if (row.branch && expandOnClick)
      send({ type: 'BRANCH.TOGGLE', value: row.value })
  }

  /** checkable 下空格与点勾选框的落点：只切换勾选，不动选中与展开。 */
  const checkValue = (value: string): void => {
    // 没开 checkable 或节点禁用：不勾选
    if (!checkable || isDisabled(value))
      return
    send({ type: 'NODE.CHECK', value })
  }

  return {
    collection,
    visibleNodes: rows,
    searching,
    dropTarget,
    announcement: context.get('announcement'),
    expandedValue,
    selection,
    focusedValue,
    selectionMode,
    checkable,
    checked,
    disabled: treeDisabled,
    translations,
    isExpanded,
    isSelected,
    isChecked,
    isIndeterminate,
    branchLoadState,
    setExpandedValue: next => send({ type: 'EXPANDED.SET', value: next }),
    setSelection: next => send({ type: 'SELECTION.SET', value: next }),
    setChecked: next => send({ type: 'CHECKED.SET', value: next }),
    toggleChecked: value => send({ type: 'NODE.CHECK', value }),
    expand: value => send({ type: 'BRANCH.EXPAND', value }),
    collapse: value => send({ type: 'BRANCH.COLLAPSE', value }),
    // 并进现有的展开集合：正在取数的懒分支还没有子项、不在「全部」之列，但也不该被这一下收起
    expandAll: () => send({
      type: 'EXPANDED.SET',
      value: [...expandedValue, ...expandableBranches(prop('collection') ?? [], context.get('loadedChildren'))],
    }),
    collapseAll: () => send({ type: 'EXPANDED.SET', value: [] }),
    retryBranch: value => send({ type: 'BRANCH.RETRY', value }),
    select: (value, options) => send({ type: 'NODE.SELECT', value, extend: options?.extend, additive: options?.additive }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-orientation': 'vertical',
      'data-variant': variant,
      'data-size': size,
      'data-disabled': dataAttr(treeDisabled),
      'data-loading': dataAttr(loading),
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(treeDisabled),
    }),

    // 键盘全在 tree 上收口：节点只管声明自己，一次冒泡一个处理器
    /**
     * 拖动过程只说给读屏听。放在 root 里、与 tree 部件平级即可——
     * root 自己不带角色，role=tree 在 tree 部件上，活动区域落不进它的子节点集合。
     *
     * 它必须在拖动开始之前就在 DOM 上——读屏不播报后插入的节点。
     */
    getNodeDragTriggerProps: (node) => {
      const draggable = canDrag(node.value)
      return normalize.element({
        ...parts['node-drag-trigger'].attrs,
        // 拖拽把手是行首的前导部件
        'data-xh-collection-slot': 'prefix',
        // 把手对读屏隐藏、也不占 Tab 位：键盘那一路由树上的 Alt + 方向键承担
        'aria-hidden': true,
        'tabindex': -1,
        'data-disabled': dataAttr(!draggable),
        'data-dragging': dataAttr(draggingNode === node.value),
        // 手势从按下那一刻就归拖动。整块起手在触屏上做不到这件事
        'style': { touchAction: draggable ? 'none' : undefined },
        // 把手按下：立即起拖，不等激活距离
        'onPointerDown': (event: PointerEvent) => {
          // 节点不可拖或不是主键按下：无效
          if (!draggable || event.button !== 0)
            return
          const el = event.currentTarget as HTMLElement | null
          const treeEl = el?.closest<HTMLElement>('[data-scope="tree"][data-part="tree"]')
          const session = service.refs.get('gesture')
          // 找不到树容器、手势会话未就绪，或已有指针在跟：不起拖
          if (!treeEl || !session || session.points().length > 0)
            return
          session.add({ pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY })
          event.preventDefault()
          // tabindex=-1 的节点是点得到焦点的：不显式接管，焦点会停在这个 aria-hidden 的把手上
          focusValue(rowElOf(event.currentTarget as HTMLElement))
          send({
            type: 'NODE_DRAG.START',
            value: node.value,
            rects: measureNodes(treeEl),
            originY: event.clientY,
            source: el ? rowElOf(el) : null,
            // 把手是专门的拖动入口，意图无歧义：按下即拖，不等激活距离
            activate: true,
          })
        },
      })
    },

    // 空态占位：放在 root 里、tree 的兄弟（role=tree 只许拥有 treeitem 与 group）。
    // 给了 collection 才由连接层判定露不露面；节点手写时库数不出有几条，那一档归作者自己收放。
    // 取数在途时让位给在途占位，两者不同屏
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'data-disabled': dataAttr(treeDisabled),
      'hidden': counted ? (loading || collection.length > 0) || undefined : loading || undefined,
    }),

    // 在途占位：与空态占位同一个位置、同一套收放判据，只是条件相反。
    // 环走加载环配方，随 data-loading 淡入并转
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(placeholderLoading),
      'data-disabled': dataAttr(treeDisabled),
      'hidden': !placeholderLoading || undefined,
    }),

    getLiveRegionProps: () => normalize.element({
      ...parts['live-region'].attrs,
      'data-xh-visually-hidden': '',
      'role': 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
      'style': VISUALLY_HIDDEN_STYLE,
    }),

    getTreeProps: () => normalize.element({
      ...parts.tree.attrs,
      'id': ids.tree,
      'role': 'tree',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-orientation': 'vertical',
      // 复选与否必须显式说，省略只是没说
      'aria-multiselectable': multiselectable ? 'true' : 'false',
      'aria-disabled': treeDisabled ? 'true' : 'false',
      // 取数在途的播报归树本体：两个相位占位自己不带这一位
      'aria-busy': loading ? 'true' : undefined,
      // 已有节点时重新取数：皮肤让行保留上一帧淡下，树框不动
      'data-loading': dataAttr(refreshing),
      'data-orientation': 'vertical',
      // 连接线只是外观：皮肤按子层里节点的先后画出竖线与横出的那一段
      'data-lines': dataAttr(!!prop('lines')),
      // 焦点在树外时容器兜底进 Tab 序列，由 onFocus 转投给节点。
      // 判据用 focusedValue 而非 anchor：anchor 可能指向已删掉、已隐藏或不在树里的值，那时无人认领 tabindex=0
      'tabindex': focusedValue == null ? 0 : -1,
      'data-disabled': dataAttr(treeDisabled),
      // 键盘全收口在树上：Alt+方向键搬家，Ctrl/Cmd+空格切换焦点节点的选中，上下 / Home / End 移动焦点，
      // 左右键展开收起或进出层级，Enter 选中，* 展开同级分支，可打印字符连打检索，空格按 checkable 决定勾选或选中
      'onKeyDown': (event: KeyboardEvent) => {
        // 整棵树禁用：不处理按键
        if (treeDisabled)
          return
        // 输入法组合中的按键是给候选框的，不是给树的；
        // 落在可编辑控件上的按键归那个控件——不放行的话节点里的输入框
        // 打一个空格会被当成「选中这一项」，打字会被连打检索吃掉
        if (isComposingEvent(event) || isEditableTarget(event.target))
          return
        const tree = event.currentTarget as HTMLElement
        const key = event.key
        // Alt + 方向键搬家。一按就是一次已过守卫的完整提交，不进拖动态——
        // 裸方向键是导航与展开收起，空格是确认键，连打检索还会先吃掉可打印字符，
        // 模态拾起在这棵树上无处落脚
        if (event.altKey && !event.ctrlKey && !event.metaKey && focusedValue != null && canDrag(focusedValue)) {
          const moveIntent = treeMoveIntentFromKey(key, dir === 'rtl')
          if (moveIntent) {
            // Alt + 方向键在部分浏览器是前进后退，认了就得挡住
            event.preventDefault()
            const target = treeMoveCommand(metaIndex, siblingsOf(focusedValue), focusedValue, moveIntent)
            // 已在边界（最前 / 最后 / 最外层）没有落点：不搬，但按键已认下
            if (target)
              send({ type: 'NODE.MOVE_BY', value: focusedValue, target })
            return
          }
        }

        // Ctrl/Cmd + Space：可多选时只切换焦点节点，不动其余选中，也不顺带展开
        if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && key === ' ' && multiselectable) {
          const row = focusedValue != null ? visible.get(focusedValue) : undefined
          // 没有可见的焦点节点，或它已禁用：不切换
          if (!row || row.disabled || treeDisabled)
            return
          event.preventDefault()
          send({ type: 'NODE.SELECT', value: row.value, additive: true })
          return
        }

        // 其余带 Ctrl/Cmd/Alt 的组合一律不归树管（Ctrl+Home 之类归浏览器与读屏），也不进连打检索
        if (hasCommandModifier(event))
          return

        // 上下键与 Home/End 走可见行；轴固定 vertical，左右键另有展开/收起语义
        const intent = navIntentFromKey(event, { axis: 'vertical' })
        // 上下 / Home / End：移动焦点
        if (intent) {
          event.preventDefault()
          focusBy(tree, intent)
          return
        }

        const row = focusedValue != null ? visible.get(focusedValue) : undefined
        // rtl 下左右键整体对调：展开永远是"往子层去"的那个方向
        const { forward, backward } = inlineArrowKeys(dir)

        // 往里：收起的分支展开、展开的分支进首个子节点；往外：展开的分支收起、其余回父节点。禁用分支展不开也收不起，无事可做就放行
        if (key === forward || key === backward) {
          const arrow = treeArrowIntent(key === forward ? 'forward' : 'backward', row, value => rows.find(r => r.parent === value)?.value)
          // 当前行没法往里或往外（叶子、禁用、已到边）：放行给页面
          if (!arrow)
            return
          event.preventDefault()
          // 去子节点或回父节点是移焦点，展开 / 收起则发对应事件
          if (arrow.kind === 'focus')
            focusOn(tree, arrow.value)
          else
            send({ type: arrow.kind === 'expand' ? 'BRANCH.EXPAND' : 'BRANCH.COLLAPSE', value: arrow.value })
          return
        }

        // Enter：选中当前行（分支只在 expandOnClick 时顺带展开，懒分支取数失败时是重试）
        if (key === 'Enter') {
          if (!row)
            return
          event.preventDefault()
          activate(row)
          return
        }

        // '*' 展开当前层全部同级分支，要抢在连打检索之前判，它也是可打印字符
        if (key === '*') {
          if (!row)
            return
          const siblings = rows
            .filter(r => r.parent === row.parent && r.branch && !r.expanded && !r.disabled)
            .map(r => r.value)
          // 同级已经全展开就什么也不做，这个键不吞
          if (!siblings.length)
            return
          event.preventDefault()
          // 搜索视图里逐个展开：改的是它自己的展开集合，不动作者的 expandedValue
          if (searching) {
            for (const sibling of siblings)
              send({ type: 'BRANCH.EXPAND', value: sibling })
            return
          }
          send({ type: 'EXPANDED.SET', value: [...expandedValue, ...siblings] })
          return
        }

        // 连打检索只搬焦点、不改选中；缓冲区空时空格不算字符，落到下面按确认键处理。
        // 被检索吞掉的键一律拦下默认行为，否则空格会滚页
        const query = typeaheadOn ? refs.get('typeahead').push(key) : null
        // 连打检索吃掉了这个键：焦点移到匹配的节点，不改选中
        if (query != null) {
          event.preventDefault()
          focusMatch(tree, query)
          return
        }
        // checkable 下空格是勾选、确认键是选中，两件事各有一个键；否则空格与确认键同义
        if (key === ' ') {
          if (!row)
            return
          event.preventDefault()
          // checkable：空格只切换勾选；否则与 Enter 一样选中
          if (checkable)
            checkValue(row.value)
          else
            activate(row)
        }
      },
      // 焦点从树外进来：转投给选中的可停留节点，没有就给第一个可停留节点
      'onFocus': (event: FocusEvent) => {
        const tree = event.currentTarget as HTMLElement
        // 只接管从树外进来的焦点：树内 Shift+Tab 往外退时转投会把人困在树里
        if (contains(tree, event.relatedTarget as Node | null))
          return
        // 虚拟化时按数据算落点，由 Virtualizer 渲染并聚焦
        if (virtualizer) {
          const selected = rows.find(row => isSelected(row.value) && !row.disabled)
          const target = selected
            ? { index: rowIndex.get(selected.value)!, value: selected.value }
            : virtualCollectionTarget(rows, null, 'first', {
                value: row => row.value,
                disabled: row => row.disabled,
              })
          focusVirtualTarget(target)
          return
        }
        const list = visibleEls(tree)
        // 焦点进入树落在选中节点上；不可停留时退回首个可停留行，两路都取不到则留在容器上
        const selected = list.find((el) => {
          const value = itemValue(el)
          return value != null && isSelected(value) && !isItemDisabled(el)
        })
        // 落点节点自己的 onFocus 会把锚点接过去
        focusItem(selected ?? navigateItems(list, null, 'first'))
      },
      // 焦点离开整棵树时，上报失焦并清掉焦点锚点
      'onFocusOut': (event: FocusEvent) => {
        const tree = event.currentTarget as HTMLElement
        // 焦点只是在树内换节点：不算离开
        if (contains(tree, event.relatedTarget as Node | null))
          return
        send({ type: 'TREE.BLUR' })
      },
    }),

    getItemProps: (node) => {
      const handlers = press('item', node.value)
      return normalize.element({
        'data-dragging': dataAttr(draggingNode === node.value),
        'data-drop': dropSide(node.value),
        'data-draggable': dataAttr(canDrag(node.value)),
        // 鼠标按下起拖（触屏不认）；触屏按下进按压通道，两路互不相干
        'onPointerDown': (event: PointerEvent) => {
          onNodeDragStart(event, node.value)
          handlers.onPointerDown(event)
        },
        ...parts.item.attrs,
        ...nodeAttrs(node.value),
        ...itemState(node.value),
        ...outOfView(node.value),
        // 行走 Collection Item 的 overlay 语境，与树选择同一种选中读法：悬停 / 高亮 / 按下只换面，
        // 选中是透明底 + 行尾对号，由家族按 aria-selected / aria-disabled 给出；行高、内衬与字号随尺寸档
        'data-xh-collection-item': '',
        'data-xh-collection-size': size,
        'data-xh-collection-context': rowContext,
        // 该节点自身的性质；家族据此换字与悬停 / 按下的面，选中与禁用压过它
        'data-tone': nodeTone(node.value),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedPart === 'item' && pressedValue === node.value),
        // 点击叶子：焦点交给这一行并选中；Shift 点击扩选，Ctrl/Cmd 点击加选
        'onClick': (event: MouseEvent) => {
          // 节点禁用：点击无效
          if (isDisabled(node.value))
            return
          // 点击即把焦点交给这一行：叶子本身就是 treeitem，直接认 currentTarget
          focusValue(event.currentTarget as HTMLElement)
          send({ type: 'NODE.SELECT', value: node.value, extend: event.shiftKey, additive: event.ctrlKey || event.metaKey })
        },
        // 焦点是事实不是许可：禁用节点被点到也记锚点，方向键才知道从哪儿起步
        'onFocus': () => send({ type: 'NODE.FOCUS', value: node.value }),
        // 按压只记事实：Space / Enter 的选中语义仍由冒泡到 tree 容器的那份处理器承担
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    getItemTextProps: node => normalize.element({
      ...parts['item-text'].attrs,
      ...itemState(node.value),
      'data-xh-collection-slot': 'text',
    }),

    // 条目的第 2 行：跨 text 槽、走 muted 档，不跟语气
    getItemDescriptionProps: node => normalize.element({
      ...parts['item-description'].attrs,
      ...itemState(node.value),
      'data-xh-collection-slot': 'description',
    }),

    // 行尾那一格：内容由作者给（计数、徽标），排在对号之前。行首归展开箭头与拖拽把手，这一格才是作者的
    getItemSuffixProps: node => normalize.element({
      ...parts['item-suffix'].attrs,
      ...itemState(node.value),
      'data-xh-collection-slot': 'suffix',
    }),

    // 选中对号落在行尾（叶子与分支行共用）：半选靠自身的 data-indeterminate 换成横杠；
    // 叶子行的显隐由家族按行的 aria-selected 给，分支行的由皮肤按标记自身的 data-selected / data-indeterminate 给
    // 单选与 extended 是行尾对号；multiple 是行首勾选框，点一下是勾上这一项，而不是换掉已选的那一项。
    // 方框里的勾与半选杠由勾选标记配方画，排在展开箭头与拖拽把手之后、作者的图标与文字之前
    getItemIndicatorProps: node => normalize.element({
      ...parts['item-indicator'].attrs,
      ...itemState(node.value),
      'data-xh-collection-slot': checkbox ? 'check' : 'indicator',
      'data-xh-check-mark': checkbox ? checkMarkOf(node.value) : undefined,
      'data-xh-check-mark-profile': checkbox ? 'box' : undefined,
      'aria-hidden': true,
      // checkable 下点方框只切换勾选：不冒泡到行，行的点击（选中、看详情）不跟着发生。
      // 方框对读屏隐藏、也不占 Tab 位，焦点照旧落在所在的行上；键盘那一路是空格
      'onClick': checkable
        ? (event: MouseEvent) => {
            event.stopPropagation()
            // 节点禁用：不勾选
            if (isDisabled(node.value))
              return
            const row = rowElOf(event.currentTarget as HTMLElement)
            // 找到所在的行才接管焦点
            if (row)
              focusValue(row)
            checkValue(node.value)
          }
        : undefined,
    }),

    getBranchProps: (node) => {
      // 焦点落在 branch 上、按压面画在 branch-control 上：键盘那一路由这里替行代发，
      // 只认落在自己身上的按键与失焦（子树里的会冒泡上来）
      const handlers = press('branch-control', node.value)
      return normalize.element({
        ...parts.branch.attrs,
        ...nodeAttrs(node.value),
        ...branchState(node.value),
        ...loadState(node.value),
        ...outOfView(node.value),
        'aria-expanded': isExpanded(node.value) ? 'true' : 'false',
        // 这一枝在取子节点：读屏据此知道子层还没到齐，皮肤据此把展开箭头换成转圈
        'aria-busy': isBranchLoading(node.value) ? 'true' : undefined,
        'data-loading': dataAttr(isBranchLoading(node.value)),
        // 名字取自己那一行的内容，与叶子行同一个来源：按内容算名字时不往 role=group 的子层里取字，
        // 子孙的文字不会算进来。显式给 aria-label 反倒让行里看得见的字（后缀、说明）落在名字之外（WCAG 2.5.3）
        'onFocus': () => send({ type: 'NODE.FOCUS', value: node.value }),
        'onKeyDown': onSelf(handlers.onKeyDown),
        'onKeyUp': onSelf(handlers.onKeyUp),
        'onBlur': onSelf<FocusEvent>(handlers.onBlur),
      })
    },

    // 分支行不是 treeitem 本体（aria-selected / aria-disabled 在 branch 上）：家族的选中态与禁用守卫
    // 读连接层同步下来的 data-selected / data-disabled
    getBranchControlProps: (node) => {
      const handlers = press('branch-control', node.value)
      return normalize.element({
        ...parts['branch-control'].attrs,
        ...branchState(node.value),
        'data-xh-collection-item': '',
        'data-xh-collection-size': size,
        'data-xh-collection-context': rowContext,
        // 该节点自身的性质；家族据此换字与悬停 / 按下的面，选中与禁用压过它
        'data-tone': nodeTone(node.value),
        'data-dragging': dataAttr(draggingNode === node.value),
        'data-drop': dropSide(node.value),
        'data-draggable': dataAttr(canDrag(node.value)),
        // 触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
        // 键盘那一路由 branch 代发（焦点落在它身上），行自己只接触屏。与叶子行分开认：同一个值按住行时叶子不亮
        'data-pressed': dataAttr(pressedPart === 'branch-control' && pressedValue === node.value),
        // 鼠标按下起拖（触屏不认）；触屏按下进按压通道，两路互不相干
        'onPointerDown': (event: PointerEvent) => {
          onNodeDragStart(event, node.value)
          handlers.onPointerDown(event)
        },
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 点击分支行：焦点交给所属分支并选中，expandOnClick 时顺带切换展开
        'onClick': (event: MouseEvent) => {
          // 节点禁用：点击无效
          if (isDisabled(node.value))
            return
          // 分支行只是 treeitem 里的一层内容，焦点该落在 branch 上
          const branchEl = branchElOf(event.currentTarget as HTMLElement)
          // 找到所属分支才接管焦点
          if (branchEl)
            focusValue(branchEl)
          send({ type: 'NODE.SELECT', value: node.value, extend: event.shiftKey, additive: event.ctrlKey || event.metaKey })
          // 只在 expandOnClick 打开时点行才切换展开
          if (expandOnClick)
            send({ type: 'BRANCH.TOGGLE', value: node.value })
        },
      })
    },

    // 展开箭头是前导图标，不是选中标记
    getBranchTriggerProps: node => normalize.element({
      ...parts['branch-trigger'].attrs,
      ...branchState(node.value),
      'data-xh-collection-slot': 'prefix',
      // 展开箭头重复了 branch 已有的左右方向键与点行语义，对读屏隐藏；
      // tabindex=-1 让它退出 Tab 序列，否则每条分支多占一个 Tab 位会让 roving tabindex 失效
      'aria-hidden': true,
      'tabindex': -1,
      // 拦掉指针的默认聚焦：本部件对读屏隐藏，焦点落上去即是 aria-hidden 违规。
      // 焦点归属在 mousedown 的默认动作里定，onClick 再接管已经晚一拍
      'onPointerDown': (event: PointerEvent) => {
        // 主键按下不抢焦点
        if (event.button === 0)
          event.preventDefault()
      },
      // 点击箭头：焦点交给所属分支，只切换展开，不选中
      'onClick': (event: MouseEvent) => {
        // 箭头长在 branch-control 里面，不掐断冒泡会再跑一遍点行，展开态被切两回
        event.stopPropagation()
        // 节点禁用：不切换
        if (isDisabled(node.value))
          return
        const branchEl = branchElOf(event.currentTarget as HTMLElement)
        // tabindex=-1 的节点是点得到焦点的，不显式接管焦点会停在这个 aria-hidden 的箭头上；
        // 也一并解决了焦点原在子树里、收起后掉进隐藏节点那一路
        if (branchEl)
          focusValue(branchEl)
        send({ type: 'BRANCH.TOGGLE', value: node.value })
      },
    }),

    getBranchIndicatorProps: node => normalize.element({
      ...parts['branch-indicator'].attrs,
      ...branchState(node.value),
      'data-xh-collection-slot': 'prefix',
      'aria-hidden': true,
    }),

    getBranchTextProps: node => normalize.element({
      ...parts['branch-text'].attrs,
      ...branchState(node.value),
      'data-xh-collection-slot': 'text',
    }),

    // 分支行的第 2 行：与叶子的说明同一档，跨文字槽、走 muted 档，不跟语气
    getBranchDescriptionProps: node => normalize.element({
      ...parts['branch-description'].attrs,
      ...branchState(node.value),
      'data-xh-collection-slot': 'description',
    }),

    // 收起只翻 branchState 里的 data-state，不卸载作者节点，子树里的输入框与滚动位置得留着
    getBranchContentProps: node => normalize.element({
      ...parts['branch-content'].attrs,
      ...branchState(node.value),
      // 子层是 treeitem 的下一级分组，role=group 是 tree 结构的必需环节
      'role': 'group',
      // group 不收 aria-orientation，排布方向只以 data 形式交给皮肤
      'data-orientation': branchOrientation(node.value),
    }),

    // 懒分支的四种取数反馈放在分支里（控制行与子层之后），展开时才露面；由组件或元素在分支里自己补
    getBranchLoadingProps: node => normalize.element({
      ...parts['branch-loading'].attrs,
      ...branchState(node.value),
      ...loadState(node.value),
      'role': 'status',
      // 文案前一枚加载环，由加载环配方画
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(branchLoadState(node.value)?.status === 'loading'),
      'hidden': (!isExpanded(node.value) || branchLoadState(node.value)?.status !== 'loading') || undefined,
    }),

    getBranchErrorProps: node => normalize.element({
      ...parts['branch-error'].attrs,
      ...branchState(node.value),
      ...loadState(node.value),
      role: 'alert',
      hidden: (!isExpanded(node.value) || branchLoadState(node.value)?.status !== 'error') || undefined,
    }),

    // 重试按钮不占 Tab 位：键盘那一路是在分支上按确认键
    getBranchRetryTriggerProps: node => normalize.button({
      ...parts['branch-retry-trigger'].attrs,
      ...branchState(node.value),
      ...loadState(node.value),
      'type': 'button',
      'tabindex': -1,
      'aria-label': translations.retry,
      'disabled': nativeDisabled || undefined,
      'hidden': (!isExpanded(node.value) || branchLoadState(node.value)?.status !== 'error') || undefined,
      // 重试按钮：主键按下不抢焦点，点击重新取数
      'onPointerDown': (event: PointerEvent) => {
        // 主键按下不抢焦点
        if (event.button === 0)
          event.preventDefault()
      },
      // 点击重试：重新取这一枝的子项
      'onClick': (event: MouseEvent) => {
        // 按钮长在分支里，不掐断冒泡会再跑一遍点行
        event.stopPropagation()
        // 整棵树禁用时不重试
        if (!treeDisabled)
          send({ type: 'BRANCH.RETRY', value: node.value })
      },
    }),

    getBranchEmptyProps: node => normalize.element({
      ...parts['branch-empty'].attrs,
      ...branchState(node.value),
      ...loadState(node.value),
      role: 'status',
      hidden: (!isExpanded(node.value) || !branchLoadedEmpty(node.value)) || undefined,
    }),
  }
}
