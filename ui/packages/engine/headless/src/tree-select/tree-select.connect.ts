/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { TreeNodeMeta, TreeVisibleNode } from '../tree'
import type { TreeSelectApi, TreeSelectBranchLoadSnapshot, TreeSelectPressedPart, TreeSelectSchema, TreeSelectTranslations } from './tree-select.types'
import { cascadeState, createPressTracker, dataAttr, focusItem, hasCommandModifier, indexOfValue, inlineArrowKeys, isComposingEvent, ITEM_VALUE_ATTR, itemValue, matchTypeahead, navigateItems, navIntentFromKey, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { TREE_SELECT_EN_US } from '../locale/en-US'
import { expandableBranches } from '../shared/collection/expand-all'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { connectSelectionTags } from '../shared/collection/selection-tags'
import { treeArrowIntent } from '../shared/collection/tree-nav'
import { assertCollectionVirtualizer, virtualCollectionMatch, virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { clearTriggerProps } from '../shared/dom/clear-trigger'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { overlayAnchorWidthVar, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { flattenTree, indexTree } from '../tree'
import { treeSelectAnatomy } from './tree-select.anatomy'
import { findTreeSelectNode, isTreeSelectLazyBranch, resolveTreeSelectCollection, TREE_SELECT_DEFAULT_PLACEMENT, TREE_SELECT_NODE_SELECTOR, treeSelectNodeEls } from './tree-select.machine'
import { resolveTreeSelectSearch } from './tree-select.search'

const parts = treeSelectAnatomy.build()

/** 把树选择机器的当前状态连成各部件的属性、事件与命令式方法；每次状态变化后重算一遍。 */
export function connectTreeSelect<T extends PropTypes>(
  service: Service<TreeSelectSchema>,
  normalize: NormalizeProps<T>,
): TreeSelectApi<T> {
  const { state, prop, send, context, refs, scope } = service
  const open = state.get() === 'open'
  const ids = scope.ids('tree-select', 'label', 'trigger', 'value-text', 'content', 'tree', 'input')

  const sourceCollection = prop('collection') ?? []
  // 异步分支的成功结果只活在 headless context；所有派生状态必须看这份有效树，
  // 不能让适配器各自拼 children，否则级联、键盘与三端首帧会分叉。
  const fullCollection = resolveTreeSelectCollection(sourceCollection, context.get('loadedChildren'))
  const expandedValue = context.get('expandedValue')
  // 浮层内搜索：开了 searchable 且检索词非空时，摊平、导航与空态都按裁剪后的树算，展开集合换成搜索视图自己那一份；
  // 选中语义（级联、标签文字）仍按整棵树算
  const searchable = !!prop('searchable')
  const inputValue = context.get('inputValue')
  const search = resolveTreeSelectSearch(fullCollection, { searchable, inputValue, filter: prop('filter') })
  const searching = search != null
  const collection = search?.nodes ?? fullCollection
  const viewExpanded = search ? context.get('searchExpanded') : expandedValue
  const value = context.get('value')
  const multiple = !!prop('multiple')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const loading = !!prop('loading')
  // collection 与手写部件的节点事实来源不同，但空态判据只在这里汇合。
  const counted = prop('collection') != null
  const renderedNodeCount = context.get('renderedNodeCount')
  const empty = (counted ? collection.length : renderedNodeCount) === 0
  const translations: TreeSelectTranslations = resolveTranslations(TREE_SELECT_EN_US, prop('translations'))
  // 形态默认落 outline：不写时 root 与 positioner 如实投影同一常量，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'
  // 只读与禁用都改不了选中值，禁用还额外禁止展开浮层
  const interactive = !disabled && !readOnly
  // 缺省不成环（与列表类组件相反）：树有层级，上键停在首行、下键停在末行才不丢上下文
  const loop = prop('loop') ?? false
  const dir = prop('dir') ?? 'ltr'
  const placeholder = prop('placeholder') ?? null
  const stateAttr = open ? 'open' : 'closed'
  // 位置由引擎写进 context，这里只读结果
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? TREE_SELECT_DEFAULT_PLACEMENT

  // 摊平与索引是 (collection, 展开集合) 的纯函数，不访问 DOM
  const rows = flattenTree(collection, viewExpanded)
  // 虚拟窗口：键盘与检索按这份可见行算，DOM 只承载窗口里那几行。搜索视图的可见行由组件自己裁，
  // 外部 Virtualizer 的 count 对不上，两者不能同开
  const virtualizer = prop('virtualizer')
  // 外部 Virtualizer 的行数与搜索裁剪后的行数对不上：两者不能同开
  if (virtualizer && searchable)
    throw new Error('[xh] TreeSelect 的 virtualizer 与 searchable 不能同时开启：搜索视图的可见行由组件裁剪，Virtualizer.count 无从对齐')
  assertCollectionVirtualizer('TreeSelect', virtualizer, rows.length, prop('collection') != null)
  const rowIndex = new Map(rows.map((row, index) => [row.value, index]))
  // 标签、禁用与语气按整棵树查；层级三件套按此刻摊平的那棵树给，搜索视图里的位次与同级数才对得上
  const metaIndex = indexTree(fullCollection)
  const viewIndex = search ? indexTree(collection) : metaIndex
  // 搜索视图里不在裁剪后那棵树上的节点：手写整棵树的结构里它们照样在 DOM 上，连接层替作者收起。
  // 只在搜索时才发 hidden 这一位，平时不碰作者自己写的 hidden
  const outOfView = (v: string): Record<string, true | undefined> =>
    search ? { hidden: viewIndex.has(v) ? undefined : true } : {}
  const visible = new Map(rows.map(row => [row.value, row]))

  // 焦点锚点投影成可见节点，祖先收起后的节点不再认领 tabindex=0
  const rawFocused = context.get('focusedValue')
  const focusedValue = rawFocused != null && visible.has(rawFocused) ? rawFocused : null

  const metaOf = (v: string): TreeNodeMeta | undefined => metaIndex.get(v)
  // 级联模式下选中态从值集聚合得出：父随子勾、部分勾中半选
  const cascade = multiple && !!prop('cascade')
  const cascaded = cascade ? cascadeState(fullCollection, value) : null
  const isSelected = (v: string): boolean => (cascaded ? cascaded.checked.has(v) : value.includes(v))
  const isIndeterminate = (v: string): boolean => cascaded?.indeterminate.has(v) ?? false
  const checkMarkOf = (v: string): 'checked' | 'indeterminate' | 'unchecked' =>
    isSelected(v) ? 'checked' : isIndeterminate(v) ? 'indeterminate' : 'unchecked'
  const isExpanded = (v: string): boolean => viewExpanded.includes(v)
  // 分支的按需加载快照：不是 collection 里的节点或没有懒加载入口返回 null；有入口但还没发起过是 idle
  const branchLoadState = (v: string): TreeSelectBranchLoadSnapshot | null => {
    const node = findTreeSelectNode(sourceCollection, v, context.get('loadedChildren'))
    // 找不到节点，或这个分支不是懒加载分支（没有可取的子项）
    if (!node || !isTreeSelectLazyBranch(node))
      return null
    return context.get('branchLoads')[v] ?? { status: 'idle' as const }
  }
  const branchLoadedEmpty = (v: string): boolean => {
    const snapshot = branchLoadState(v)
    return snapshot?.status === 'loaded' && snapshot.empty
  }
  // 控件级禁用向下传导，节点也可在 collection 里单独禁用
  const isDisabled = (v: string): boolean => disabled || !!metaOf(v)?.disabled

  // 多选上限只在不开级联时生效：级联勾选一次带上整枝，对外值的条数又随收敛策略变，上限在那里没有唯一的算法
  const maxSelected = multiple && !cascade ? resolveMaxSelected(prop('maxSelected')) : null
  /** 多选已到上限：没选中的节点选不进去，已选的仍能点掉。 */
  const full = maxSelected != null && value.length >= maxSelected
  const blockedByLimit = (v: string): boolean => full && !value.includes(v)
  /**
   * 这个节点此刻能不能改选中值：自身禁用，或选满后加不进去。禁用面、点击与确认键按它；
   * 导航与展开只看自身禁用——选不进去的分支还得打得开，里面可能有要点掉的已选项。
   */
  const cannotPick = (v: string): boolean => isDisabled(v) || blockedByLimit(v)
  /** 方向键与连打检索跳不跳过这个节点：只认自身禁用。按值判，不读节点上的 aria-disabled（选不进去的节点也报它）。 */
  const skipsNode = (el: HTMLElement): boolean => {
    const v = itemValue(el)
    return v != null && isDisabled(v)
  }

  /**
   * 节点语气：只认 collection 里这一层自己写的那族色，不从父节点继承。
   * 没写时返回 undefined，作者直接写在部件上的 data-tone 原样留着。
   */
  const nodeTone = (v: string): string | undefined => metaOf(v)?.tone ?? undefined

  // 显示文字取自 collection 的 label，收起子树里的选中值也报得出名字
  const labelOf = (v: string): string => metaOf(v)?.label ?? v
  const valueText = value.length ? value.map(labelOf).join(', ') : null
  const displayText = valueText ?? placeholder ?? ''
  const canClear = interactive && value.length > 0

  // 多选的已选项在触发器里排成标签：套的是库里的 tag，截断与 +N 的做法与 Select 同一套。
  // 删除钮摘值回到机器：只读与禁用由 tag 挡在钮上
  const selectionTags = connectSelectionTags({
    entries: value.map(v => ({ key: v, label: labelOf(v) })),
    maxTagCount: prop('maxTagCount'),
    overflowTag: translations.overflowTag,
    deleteItem: translations.deleteItem,
    variant,
    tone: prop('tone'),
    size: prop('size'),
    disabled,
    disabledByFieldset: disabledByFieldset(prop),
    readOnly,
    onDelete: v => send({ type: 'VALUE.SET', value: value.filter(x => x !== v) }),
  }, normalize)
  const tags = selectionTags.visible.map(tag => ({ value: tag.key, label: tag.label }))
  const { overflowCount, overflowText } = selectionTags

  /** 节点（item 与 branch）共用的 ARIA 与身份属性。 */
  const nodeAttrs = (v: string): Record<string, string | number | undefined> => {
    const meta = viewIndex.get(v)
    return {
      // 导航、检索、选中与展开都以此为节点身份
      [ITEM_VALUE_ATTR]: v,
      'role': 'treeitem',
      // 层级三件套取自 collection，不在 collection 里的节点不输出
      'aria-level': meta?.level,
      'aria-posinset': meta?.posInSet,
      'aria-setsize': meta?.setSize,
      // 未选中也显式输出 false
      'aria-selected': isSelected(v) ? 'true' : 'false',
      // 级联勾选是三态：读屏靠 aria-checked 报半选，非级联不输出该属性
      'aria-checked': cascade ? (isSelected(v) ? 'true' : isIndeterminate(v) ? 'mixed' : 'false') : undefined,
      // 集合条目用 aria-disabled 而非原生 disabled，禁用节点仍可作为方向键起点
      'aria-disabled': cannotPick(v) ? 'true' : 'false',
      // roving tabindex：只有锚点节点留在 Tab 序列内
      'tabindex': focusedValue === v ? 0 : -1,
    }
  }

  /** 叶子一系（item / item-text / item-indicator）共用的状态标记；禁用面缺省按「能不能选」。 */
  const nodeState = (v: string, off = cannotPick(v)): Record<string, string | undefined> => ({
    'data-selected': dataAttr(isSelected(v)),
    'data-indeterminate': dataAttr(isIndeterminate(v)),
    'data-disabled': dataAttr(off),
    'data-highlighted': dataAttr(focusedValue === v),
  })

  /**
   * 分支一系在叶子状态基础上追加展开态。禁用面缺省只认自身禁用：展开箭头、子层与取数反馈在选满后照常可用；
   * 行自己（branch / branch-control / branch-text）另传「能不能选」。
   */
  const branchState = (v: string, off = isDisabled(v)): Record<string, string | undefined> => ({
    ...nodeState(v, off),
    'data-state': isExpanded(v) ? 'open' : 'closed',
    'data-loading': dataAttr(branchLoadState(v)?.status === 'loading'),
    'data-error': dataAttr(branchLoadState(v)?.status === 'error'),
    'data-empty': dataAttr(branchLoadedEmpty(v)),
    'data-load-state': branchLoadState(v)?.status,
  })

  /** 从节点内的元素向上找最近的 branch 容器。 */
  const branchElOf = (el: HTMLElement): HTMLElement | null => el.closest<HTMLElement>(parts.branch.selector)

  // 按压通道：真源是机器 context 里「正被按住的那一个」（节点按 value 记、叶子行与分支行分开认，清空按钮只记部件），
  // 各自合成一份跟踪器；Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 节点自身的禁用只有 connect 知道，随 PRESS.START 带给机器的 canPress 守卫
  const pressedPart = context.get('pressedPart')
  const pressedValue = context.get('pressedValue')
  const press = (part: TreeSelectPressedPart, value?: string, disabled?: boolean): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedPart') === part && context.get('pressedValue') === (value ?? null),
    onChange: down => send(down ? { type: 'PRESS.START', part, value, disabled } : { type: 'PRESS.END', part, value }),
  })
  /** 只认落在自己身上的事件：branch 裹着整棵子树，子节点上的按键与失焦会冒泡（React 的 onBlur 挂 focusout）上来。 */
  const onSelf = <E extends Event>(handler: (event: E) => void) => (event: E): void => {
    // 冒泡上来的子节点事件不算：只认落在自己身上的
    if (event.target === event.currentTarget)
      handler(event)
  }

  // 把 DOM 焦点和机器锚点一起落到这个节点上
  const focusValue = (el: HTMLElement | null): void => {
    const next = itemValue(el)
    // 不是节点元素（取不到 value）：不动
    if (next == null)
      return
    focusItem(el)
    send({ type: 'NODE.FOCUS', value: next })
  }

  /** 虚拟窗口里的落点：先记锚点，再由桥把那一行滚进窗口、挂上后交接焦点。 */
  const focusVirtualTarget = (target: { index: number, value: string } | null): void => {
    // 目标行不存在或没接 Virtualizer：不动
    if (!target || !virtualizer)
      return
    send({ type: 'NODE.FOCUS', value: target.value })
    virtualizer.focusIndex(target.index, { align: 'auto', selector: TREE_SELECT_NODE_SELECTOR })
  }

  /** 方向键落点：起点用锚点，终点在可见行上算，禁用节点自动跳过。 */
  const focusBy = (container: HTMLElement, intent: NavIntent): void => {
    // 接了 Virtualizer：按可见行算落点，由桥去滚动与交接焦点
    if (virtualizer) {
      focusVirtualTarget(virtualCollectionTarget(rows, focusedValue, intent, {
        value: row => row.value,
        disabled: row => isDisabled(row.value),
        loop,
      }))
      return
    }
    const els = treeSelectNodeEls(container, rows)
    focusValue(navigateItems(els, focusedValue, intent, { loop, skip: i => skipsNode(els[i]!) }))
  }

  /** 按值把焦点搬到某一行。 */
  const focusOn = (container: HTMLElement, v: string): void => {
    // 接了 Virtualizer：按值查它在可见行里的位次再滚过去
    if (virtualizer) {
      const index = rowIndex.get(v)
      focusVirtualTarget(index == null ? null : { index, value: v })
      return
    }
    focusValue(treeSelectNodeEls(container, rows).find(el => itemValue(el) === v) ?? null)
  }

  /** 连打检索的取字处是 collection 里的 label，不是节点 textContent。 */
  const nodeText = (el: HTMLElement): string => {
    const v = itemValue(el)
    return v == null ? '' : labelOf(v)
  }

  /** 连打检索落点：从当前锚点的下一个绕一圈找，禁用节点跳过；未命中保持原状。 */
  const focusMatch = (container: HTMLElement, query: string): void => {
    // 接了 Virtualizer：在可见行里按检索词找落点，绕一圈
    if (virtualizer) {
      focusVirtualTarget(virtualCollectionMatch(rows, focusedValue, query, {
        value: row => row.value,
        text: row => labelOf(row.value),
        disabled: row => isDisabled(row.value),
        loop: true,
      }))
      return
    }
    const list = treeSelectNodeEls(container, rows)
    focusValue(matchTypeahead(list, indexOfValue(list, focusedValue), query, {
      text: nodeText,
      skip: skipsNode,
    }))
  }

  /** 确认键与点行的落点：只改选中值，展开态另由左右方向键与 branch-trigger 处理。 */
  const activate = (row: TreeVisibleNode): void => {
    // 整个控件禁用或这一行自己禁用：忽略
    if (disabled || row.disabled)
      return
    // 取子项失败的分支：确认键变成重试，不改选中
    if (row.branch && branchLoadState(row.value)?.status === 'error') {
      send({ type: 'BRANCH.RETRY', value: row.value })
      return
    }
    // 只读，或多选已选满且这一行没被选中：不改选中值
    if (readOnly || blockedByLimit(row.value))
      return
    send({ type: 'NODE.SELECT', value: row.value })
  }

  /** 从浮层里任一节点找到搜索框：键盘在壳上收口，焦点换去搜索框时现查。 */
  const inputElOf = (el: HTMLElement): HTMLInputElement | null =>
    el.closest<HTMLElement>(parts.content.selector)?.querySelector<HTMLInputElement>(parts.input.selector) ?? null

  return {
    open,
    collection,
    visibleNodes: rows,
    // 挂卸只管 content 里的树与搜索框：positioner、content 与两个占位常驻，aria-controls 始终指得到它
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    value,
    expandedValue,
    valueText,
    displayText,
    focusedValue,
    empty,
    loading,
    searching,
    inputValue,
    translations,
    multiple,
    disabled,
    readOnly,
    invalid,
    required,
    canClear,
    tags,
    overflowCount,
    maxSelected,
    overflowText,
    isSelected,
    isIndeterminate,
    isExpanded,
    branchLoadState,
    // 外部开合：状态已经一致就不发事件
    setOpen: (next) => {
      // 目标开合与当前一致：不发事件
      if (next !== open)
        send(next ? { type: 'OPEN', focus: 'selected' } : { type: 'CLOSE' })
    },
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    setExpandedValue: next => send({ type: 'EXPANDED.SET', value: next }),
    setInputValue: next => send({ type: 'INPUT.CHANGE', value: next }),
    expand: v => send({ type: 'BRANCH.EXPAND', value: v }),
    collapse: v => send({ type: 'BRANCH.COLLAPSE', value: v }),
    // 并进现有的展开集合：正在取数的懒分支还没有子项、不在「全部」之列，但也不该被这一下收起
    expandAll: () => send({
      type: 'EXPANDED.SET',
      value: [...expandedValue, ...expandableBranches(prop('collection') ?? [], context.get('loadedChildren'))],
    }),
    collapseAll: () => send({ type: 'EXPANDED.SET', value: [] }),
    retryBranch: v => send({ type: 'BRANCH.RETRY', value: v }),
    select: v => send({ type: 'NODE.SELECT', value: v }),
    clear: () => send({ type: 'VALUE.CLEAR' }),
    deselect: v => send({ type: 'VALUE.SET', value: value.filter(x => x !== v) }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-state': stateAttr,
      // 三个视觉轴打在根与 positioner 上，皮肤由这两处往下派发；其余子部件不重复标注
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-loading': dataAttr(loading),
      'data-required': dataAttr(required),
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(disabled),
      'data-required': dataAttr(required),
    }),

    /**
     * 触发按钮与清空按钮的收纳容器，也是描边、底色与聚焦环所在的那一层：
     * 由 Field Chrome 家族画在它身上，size 缺省 md，variant 与 root 同源。
     */
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
    }),

    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'id': ids.trigger,
      'type': 'button',
      // 单体控件用原生 disabled；只读仍可聚焦与展开
      'disabled': nativeDisabled || undefined,
      // 按钮扮演 combobox，展开的是一棵树
      'role': 'combobox',
      'aria-haspopup': 'tree',
      'aria-expanded': open ? 'true' : 'false',
      // 指向 role=tree 的部件，而非外层浮层壳
      'aria-controls': ids.tree,
      // 名字 = 标签 + 当前值；未写 label 时该段为悬空 IDREF，名字回落成当前值
      'aria-labelledby': prop('labelled')
        ? `${ids.label} ${ids['value-text']}`
        : prop('ariaLabel') ? `${ids.trigger} ${ids['value-text']}` : ids['value-text'],
      'aria-label': prop('ariaLabel'),
      'aria-invalid': invalid ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'aria-required': required ? 'true' : 'false',
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-placeholder': dataAttr(value.length === 0),
      // 只读仍可展开浮层；禁用守卫防程序化派发
      'onClick': () => {
        // 禁用时拦掉程序化触发的点击
        if (!disabled)
          send({ type: 'TOGGLE', focus: 'selected' })
      },
      // 触发按钮的键盘：清空、方向键展开、Enter / 空格展开
      'onKeydown': (event: KeyboardEvent) => {
        // 禁用：按键不处理
        if (disabled)
          return
        // 清空钮不占 Tab 位，键盘在 trigger 上清值：Delete 清空全部，Backspace 单选清空、多选去掉最后一个
        if (canClear && (event.key === 'Delete' || event.key === 'Backspace')) {
          event.preventDefault()
          // Delete 清空全部；Backspace 单选清空，多选只去掉最后一个
          if (event.key === 'Delete' || !multiple)
            send({ type: 'VALUE.CLEAR' })
          else
            send({ type: 'VALUE.SET', value: value.slice(0, -1) })
          return
        }
        // 纵向轴且不收 Home/End；返回 null 时不 preventDefault
        const intent = navIntentFromKey(event, { axis: 'vertical', home: false })
        // 上下键展开并把焦点落到对应位置，不收 Home / End
        if (intent) {
          event.preventDefault()
          send({ type: 'OPEN', focus: intent })
          return
        }
        // 吞掉 Enter 与空格，避免按钮默认激活再合成一次 click。
        // 键盘打开要有可见落点：无选中值时锚定首行，有选中仍定位到选中节点
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          send({ type: 'OPEN', focus: value.length ? 'selected' : 'first' })
        }
      },
    }),

    getValueTextProps: () => normalize.element({
      ...parts['value-text'].attrs,
      // 供 trigger 的 aria-labelledby 引用
      'id': ids['value-text'],
      'data-placeholder': dataAttr(value.length === 0),
      'data-disabled': dataAttr(disabled),
    }),

    // 标签行：无选中时整个收起，皮肤据此让 value-text 回来显示占位文字；行怎么排归标签行家族配方
    getTagListProps: () => normalize.element({
      ...parts['tag-list'].attrs,
      'data-xh-tag-list': '',
      // 列表动效接上之前，首帧的标签直接呈现
      'data-instant': dataAttr(!context.get('tagListTracked')),
      'hidden': value.length === 0 || undefined,
      'data-disabled': dataAttr(disabled),
    }),

    // 标签本体就是 tag 的 root（data-scope="tag"），只多一个 data-value 记它代表哪个选中值
    getTagProps: ({ value: v }) => ({
      ...selectionTags.tag(v).getRootProps() as Record<string, unknown>,
      'data-value': v,
    }) as T['element'],

    // 折起来的那些合成一枚：也是 tag 的 root，data-count 记折了几枚；没有折起的就整个收起，不留空位
    getOverflowTagProps: () => ({
      ...selectionTags.overflow.getRootProps() as Record<string, unknown>,
      'data-count': String(overflowCount),
    }) as T['element'],

    // 两种标签的文字都落在 tag 的 label 上，截断规则挂在那一层
    getTagLabelProps: () => selectionTags.overflow.getLabelProps(),

    // 删除钮就是所在标签那份 tag 的 close-trigger：可及名、禁用与点按都由 tag 给
    getItemDeleteTriggerProps: ({ value: v }) => selectionTags.tag(v).getCloseTriggerProps(),

    getIndicatorProps: () => normalize.element({
      // 有值时清空钮顶上来，箭头让位：两个图标并排堆在框里，用户分不清点哪个
      'data-clearable': dataAttr(canClear),
      ...parts.indicator.attrs,
      'data-xh-glyph': '',
      'aria-hidden': true,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
    }),

    // 清空钮走 Action Control 的 field-inset ghost 档：字段底是 canvas，透明 → 悬停 100 → 按下 200，按 has-value 显隐
    getClearTriggerProps: () => {
      const handlers = press('clear-trigger')
      return normalize.button({
        ...parts['clear-trigger'].attrs,
        // 清空钮不进 Tab 序：整个控件只占触发钮一个 Tab 位，读屏仍找得到它
        ...clearTriggerProps({
          size: prop('size') ?? 'md',
          hasValue: canClear,
          canClear,
          pressed: pressedPart === 'clear-trigger',
          press: handlers,
          label: translations.clearTrigger,
          // 点清空钮：清值、单独通知 onClear，再把焦点送回触发按钮
          onClear: () => {
            send({ type: 'VALUE.CLEAR' })
            // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
            prop('onClear')?.()
            // 键盘/程序化激活这一路主动把焦点送回 trigger
            refs.get('getTriggerEl')()?.focus()
          },
        }),
      })
    },

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 视觉轴在浮层这一侧再打一次：positioner 被搬到 portal 落点，继承不到根上的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        // content 继承这个高度上限，超出的条目在浮层内部滚；贴边时引擎回报的 0 低于下限，撤掉声明退回皮肤那档
        ...overlayAvailableSpaceVars('tree-select', position),
        // content 继承这个宽度下界，浮层至少与触发器同宽
        ...overlayAnchorWidthVar('tree-select', position?.anchorWidth),
      },
    }),

    // 键盘全在 content 上收口，与 select / cascader 同一落点：content 自带内边距又可被点中
    // （tabindex=-1），焦点歇在它身上时按键从这里发出，挂在里层 tree 上收不到。
    // 节点集合按部件归属过滤，查询容器传 content 与传 tree 等价。
    // Escape 归消解层管，不在这里收
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
      'data-xh-material': 'frosted',
      'id': ids.content,
      // 浮层壳只是焦点域与消解层的根节点，写 -1 避免可滚动区域被自动纳入 Tab 序列
      'tabindex': -1,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-placement': placement,
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏
      'hidden': !open || undefined,
      // 浮层内键盘总入口：Tab 收起；上下键 / Home / End 移动高亮；左右键展开收起或进出分支；Enter / 空格选中；* 展开同级；可打印字符走搜索或连打检索
      'onKeyDown': (event: KeyboardEvent) => {
        // 收起态不响应按键
        if (!open || disabled)
          return
        // 搜索框里的按键归它自己的处理器，壳上不再接
        if ((event.target as HTMLElement | null)?.matches?.(parts.input.selector))
          return
        const container = event.currentTarget as HTMLElement
        const key = event.key
        // 带 Ctrl/Cmd/Alt 的组合不归树管，也不进连打检索
        if (hasCommandModifier(event))
          return

        // 不 preventDefault，焦点按 Tab 序列自然离开
        if (key === 'Tab') {
          send({ type: 'CLOSE', src: 'tab' })
          return
        }

        // 上下键与 Home/End 走可见行；轴固定 vertical，左右键另有展开/收起语义
        const intent = navIntentFromKey(event, { axis: 'vertical' })
        // 上下键、Home、End：移动焦点到可见行
        if (intent) {
          event.preventDefault()
          focusBy(container, intent)
          return
        }

        const row = focusedValue != null ? visible.get(focusedValue) : undefined
        // rtl 下左右键对调，展开始终是「往子层去」的方向
        const { forward, backward } = inlineArrowKeys(dir)

        // 往里：收起的分支展开、展开的分支进首个子节点；往外：展开的分支收起、其余回父节点。禁用分支展不开也收不起，无事可做就放行
        if (key === forward || key === backward) {
          const arrow = treeArrowIntent(key === forward ? 'forward' : 'backward', row, value => rows.find(r => r.parent === value)?.value)
          // 当前行无事可做（叶子往里、根往外、禁用分支）：放行按键
          if (!arrow)
            return
          event.preventDefault()
          // 要换焦点（进首个子节点、回父节点）就搬焦点；否则展开或收起当前分支
          if (arrow.kind === 'focus')
            focusOn(container, arrow.value)
          else
            send({ type: arrow.kind === 'expand' ? 'BRANCH.EXPAND' : 'BRANCH.COLLAPSE', value: arrow.value })
          return
        }

        // 确认键：有锚点行才选中，没有就放行
        if (key === 'Enter') {
          // 没有锚点行：不处理
          if (!row)
            return
          event.preventDefault()
          activate(row)
          return
        }

        // '*' 展开当前层全部同级分支，须抢在连打检索之前判定
        if (key === '*') {
          // 没有锚点行：不处理
          if (!row)
            return
          const siblings = rows
            .filter(r => r.parent === row.parent && r.branch && !r.expanded && !r.disabled)
            .map(r => r.value)
          // 同级已全部展开则不吞掉该键
          if (!siblings.length)
            return
          event.preventDefault()
          // 搜索视图里逐个展开：改的是它自己的展开集合，不动作者的 expandedValue
          if (searching) {
            // 搜索视图里的展开集合独立维护，只能逐个分支发展开事件
            for (const sibling of siblings)
              send({ type: 'BRANCH.EXPAND', value: sibling })
            return
          }
          send({ type: 'EXPANDED.SET', value: [...expandedValue, ...siblings] })
          return
        }

        // 开了搜索：可打印字符接到检索词末尾、焦点回到搜索框，不做连打检索；空格仍是确认键
        if (searchable && key.length === 1 && key !== ' ') {
          const input = inputElOf(container)
          // 找到搜索框：把字符接到检索词末尾，焦点交给搜索框
          if (input) {
            event.preventDefault()
            send({ type: 'INPUT.CHANGE', value: inputValue + key })
            input.focus()
            return
          }
        }

        // 连打检索只搬焦点、不改选中；缓冲区空时空格落到下方按确认键处理
        const query = refs.get('typeahead').push(key)
        // 连打检索命中：只搬焦点，不改选中
        if (query != null) {
          event.preventDefault()
          focusMatch(container, query)
          return
        }
        // 缓冲区空时的空格：当确认键用
        if (key === ' ') {
          // 没有锚点行：不处理
          if (!row)
            return
          event.preventDefault()
          activate(row)
        }
      },
    }),

    // 浮层内搜索框：content 里、tree 之前；没开 searchable 就整个藏掉，作者不必条件渲染
    getInputProps: () => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      'type': 'text',
      'value': inputValue,
      'disabled': nativeDisabled || undefined,
      'hidden': !searchable || undefined,
      'autocomplete': 'off',
      'autocapitalize': 'none',
      // 字段标签名的是整个控件（trigger 指着它），浮层里这个框只能自带一句
      'aria-label': translations.searchInput,
      'placeholder': translations.searchPlaceholder,
      // 面板内嵌的搜索框：重置与占位前景走字段家族，下划线与高度由皮肤给
      'data-xh-field-input': '',
      'aria-controls': ids.tree,
      'onInput': (event: Event) => {
        send({ type: 'INPUT.CHANGE', value: (event.target as HTMLInputElement).value })
      },
      // 搜索框的键盘：组合输入与带修饰键的放行；Tab 收起；Esc 先清词；下键 / Enter 把焦点交回树
      'onKeyDown': (event: KeyboardEvent) => {
        // 组合期间的按键属于输入法候选框，组件一律不接；带修饰键的组合归浏览器
        if (isComposingEvent(event) || hasCommandModifier(event))
          return
        // 壳让开了搜索框里的按键，Tab 收起只能在这里收口；不 preventDefault，焦点按 Tab 序列自然离开
        if (event.key === 'Tab') {
          send({ type: 'CLOSE', src: 'tab' })
          return
        }
        if (event.key === 'Escape') {
          // 词非空就先清词回整棵树。消解层在 document 上按同一判据分过一次岔，这一支管没挂消解层的宿主
          if (inputValue !== '') {
            event.stopPropagation()
            send({ type: 'INPUT.CHANGE', value: '' })
          }
          return
        }
        // 下方向键与 Enter 把焦点交给树：有锚点落回锚点，没有就落首个可用行；Enter 不落到表单上
        if (event.key === 'ArrowDown' || event.key === 'Enter') {
          event.preventDefault()
          const container = (event.currentTarget as HTMLElement).closest<HTMLElement>(parts.content.selector)
          // 找不到所在的浮层内容：无处可落焦
          if (!container)
            return
          // 已有锚点就落回锚点，没有就落到首个可用行
          if (focusedValue != null)
            focusOn(container, focusedValue)
          else
            focusBy(container, 'first')
        }
      },
    }),

    getTreeProps: () => normalize.element({
      ...parts.tree.attrs,
      'id': ids.tree,
      'role': 'tree',
      // 名字与 trigger 同源（标签 + 当前值）：无锚点时焦点歇在这儿，读屏只报得出容器的名字与角色。
      // 作者没渲染 label / value-text 时两段都是悬空 IDREF，按 accname 规则整条落空，
      // 名字退回下面那个可写的兜底
      'aria-labelledby': prop('labelled')
        ? `${ids.label} ${ids['value-text']}`
        : prop('ariaLabel') ? `${ids.trigger} ${ids['value-text']}` : ids['value-text'],
      'aria-label': translations.tree,
      // 复选与否显式输出
      'aria-multiselectable': multiple ? 'true' : 'false',
      'aria-disabled': disabled ? 'true' : 'false',
      // 取数在途的播报归树本体：两个相位占位自己不带这一位
      'aria-busy': loading ? 'true' : undefined,
      // 展开但无锚点时由容器兜底承担 Tab 位；判据用 focusedValue 而非锚点元素
      'tabindex': open && focusedValue == null ? 0 : -1,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-empty': dataAttr(empty && !loading),
    }),

    // 空态占位：放在 content 里、tree 的兄弟（role=tree 只许拥有 treeitem 与 group）。
    // collection 与手写节点都用上方统一空态；取数在途时让位。
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'role': 'status',
      'data-state': stateAttr,
      'hidden': loading || !empty || undefined,
    }),

    // 在途占位：与空态占位同一个位置、同一套收放判据，只是条件相反
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      'role': 'status',
      // 首次加载的那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      'data-state': stateAttr,
      'hidden': !loading || !empty || undefined,
    }),

    // 浮层底部的操作区：作者往里放「全部展开」「清空」这类按钮。
    // 它是 content 的子节点、tree 的兄弟，故不在 role=tree 的拥有关系里，方向键与连打检索也不认它
    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
      'data-state': stateAttr,
    }),

    // 叶子行走 Collection Item 的 overlay 语境：悬停 / 高亮 100、按下 200 由家族给，选中只留行尾对号
    getItemProps: (node) => {
      const handlers = press('item', node.value, cannotPick(node.value))
      return normalize.element({
        ...parts.item.attrs,
        ...nodeAttrs(node.value),
        ...nodeState(node.value),
        ...outOfView(node.value),
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 该节点自身的性质；家族据此换字与悬停 / 按下的面，选中与禁用压过它
        'data-tone': nodeTone(node.value),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedPart === 'item' && pressedValue === node.value),
        // 点叶子行：落焦并选中
        'onClick': (event: MouseEvent) => {
          // 控件只读 / 禁用，或这一行不能选：忽略
          if (!interactive || cannotPick(node.value))
            return
          // 叶子本身就是 treeitem，直接认 currentTarget
          focusValue(event.currentTarget as HTMLElement)
          send({ type: 'NODE.SELECT', value: node.value })
        },
        // 禁用节点被点到也记锚点，供方向键起步
        'onFocus': () => send({ type: 'NODE.FOCUS', value: node.value }),
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    getItemTextProps: node => normalize.element({
      ...parts['item-text'].attrs,
      ...nodeState(node.value),
      'data-xh-collection-slot': 'text',
    }),

    // 节点的第 2 行：跨 text 槽、走 muted 档，不跟语气
    getItemDescriptionProps: node => normalize.element({
      ...parts['item-description'].attrs,
      ...nodeState(node.value),
      'data-xh-collection-slot': 'description',
    }),

    // 行尾那一格：内容由作者给（计数、徽标）。行首归勾选框与展开箭头，这一格才是作者的
    getItemSuffixProps: node => normalize.element({
      ...parts['item-suffix'].attrs,
      ...nodeState(node.value),
      'data-xh-collection-slot': 'suffix',
    }),

    // 对号落在家族网格的 indicator 列（叶子与分支行共用）
    // 单选是行尾对号；多选是行首勾选框，点一下是勾上这一项，而不是换掉已选的那一项。
    // 方框里的勾与半选杠由勾选标记配方画，落在展开箭头与文字之间的 check 格
    getItemIndicatorProps: node => normalize.element({
      ...parts['item-indicator'].attrs,
      ...nodeState(node.value),
      'data-xh-collection-slot': multiple ? 'check' : 'indicator',
      'data-xh-check-mark': multiple ? checkMarkOf(node.value) : undefined,
      'data-xh-check-mark-profile': multiple ? 'box' : undefined,
      'aria-hidden': true,
    }),

    getBranchProps: (node) => {
      // 焦点落在 branch 上、按压面画在 branch-control 上：键盘那一路由这里替行代发，
      // 只认落在自己身上的按键与失焦（子树里的会冒泡上来）
      const handlers = press('branch-control', node.value, cannotPick(node.value))
      return normalize.element({
        ...parts.branch.attrs,
        ...nodeAttrs(node.value),
        ...branchState(node.value, cannotPick(node.value)),
        ...outOfView(node.value),
        'aria-expanded': isExpanded(node.value) ? 'true' : 'false',
        'aria-busy': branchLoadState(node.value)?.status === 'loading' ? 'true' : undefined,
        // 名字取自己那一行的内容，与叶子行同一个来源：按内容算名字时不往 role=group 的子层里取字，
        // 子孙的文字不会算进来。显式给 aria-label 反倒让行里看得见的字（后缀、说明）落在名字之外（WCAG 2.5.3）
        'onFocus': () => send({ type: 'NODE.FOCUS', value: node.value }),
        'onKeyDown': onSelf(handlers.onKeyDown),
        'onKeyUp': onSelf(handlers.onKeyUp),
        'onBlur': onSelf<FocusEvent>(handlers.onBlur),
      })
    },

    // 分支行同走 Collection Item 的 overlay 语境；aria-selected 在 branch 上，选中对号的显隐由皮肤按 data-selected 给
    getBranchControlProps: (node) => {
      const handlers = press('branch-control', node.value, cannotPick(node.value))
      return normalize.element({
        ...parts['branch-control'].attrs,
        ...branchState(node.value, cannotPick(node.value)),
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 该节点自身的性质；家族据此换字与悬停 / 按下的面，选中与禁用压过它
        'data-tone': nodeTone(node.value),
        // 触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
        // 键盘那一路由 branch 代发（焦点落在它身上），行自己只接触屏。与叶子行分开认：同一个值按住行时叶子不亮
        'data-pressed': dataAttr(pressedPart === 'branch-control' && pressedValue === node.value),
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 点分支行：落焦到分支并选中，不展开（展开归箭头与左右键）
        'onClick': (event: MouseEvent) => {
          // 控件只读 / 禁用，或这个分支自己禁用：忽略
          if (!interactive || isDisabled(node.value))
            return
          // 分支行只是 treeitem 里的一层内容，焦点落在 branch 上
          const branchEl = branchElOf(event.currentTarget as HTMLElement)
          // 找到所在分支才落焦
          if (branchEl)
            focusValue(branchEl)
          // 选满后选不进去：焦点照样落过来，方向键从这里接着走
          if (blockedByLimit(node.value))
            return
          // 点行只选中不展开，展开归箭头与左右方向键
          send({ type: 'NODE.SELECT', value: node.value })
        },
      })
    },

    // 展开箭头落在家族网格的首列（prefix），叶子行用占位对齐
    getBranchTriggerProps: node => normalize.element({
      ...parts['branch-trigger'].attrs,
      'data-xh-glyph': '',
      ...branchState(node.value),
      'data-xh-collection-slot': 'prefix',
      // 箭头与 branch 的左右方向键语义重复，退出可及树与 Tab 序列
      'aria-hidden': true,
      'tabindex': -1,
      // 点展开箭头：切换展开，不改选中值
      'onClick': (event: MouseEvent) => {
        // 箭头位于 branch-control 内，掐断冒泡以免再跑一遍「点行」
        event.stopPropagation()
        // 展开收起不改值，只读也可展开
        if (isDisabled(node.value))
          return
        const branchEl = branchElOf(event.currentTarget as HTMLElement)
        // 显式接管焦点，避免停在 aria-hidden 的箭头或收起后的隐藏子树上
        if (branchEl)
          focusValue(branchEl)
        send({ type: 'BRANCH.TOGGLE', value: node.value })
      },
    }),

    getBranchIndicatorProps: node => normalize.element({
      ...parts['branch-indicator'].attrs,
      'data-xh-glyph': '',
      ...branchState(node.value),
      'data-xh-collection-slot': 'prefix',
      'aria-hidden': true,
    }),

    getBranchTextProps: node => normalize.element({
      ...parts['branch-text'].attrs,
      ...branchState(node.value, cannotPick(node.value)),
      'data-xh-collection-slot': 'text',
    }),

    getBranchContentProps: node => normalize.element({
      ...parts['branch-content'].attrs,
      ...branchState(node.value),
      // 子层是 treeitem 的下一级分组
      role: 'group',
    }),

    getBranchLoadingProps: node => normalize.element({
      ...parts['branch-loading'].attrs,
      ...branchState(node.value),
      'role': 'status',
      // 分支首次取子项：文案前一枚加载环，由加载环配方画
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(branchLoadState(node.value)?.status === 'loading'),
      'hidden': (!isExpanded(node.value) || branchLoadState(node.value)?.status !== 'loading') || undefined,
    }),

    getBranchErrorProps: node => normalize.element({
      ...parts['branch-error'].attrs,
      ...branchState(node.value),
      role: 'alert',
      hidden: (!isExpanded(node.value) || branchLoadState(node.value)?.status !== 'error') || undefined,
    }),

    getBranchRetryTriggerProps: node => normalize.button({
      ...parts['branch-retry-trigger'].attrs,
      ...branchState(node.value),
      'type': 'button',
      'tabindex': -1,
      'aria-label': translations.retry,
      'disabled': disabled || undefined,
      'hidden': (!isExpanded(node.value) || branchLoadState(node.value)?.status !== 'error') || undefined,
      // 重试按钮：左键按下时阻止默认行为，避免点它时焦点被带走
      'onPointerDown': (event: PointerEvent) => {
        if (event.button === 0)
          event.preventDefault()
      },
      // 点重试：只重发该分支的取数，不让点击冒泡成「点行」
      'onClick': (event: MouseEvent) => {
        event.stopPropagation()
        // 控件禁用：不重试
        if (!disabled)
          send({ type: 'BRANCH.RETRY', value: node.value })
      },
    }),

    getBranchEmptyProps: node => normalize.element({
      ...parts['branch-empty'].attrs,
      ...branchState(node.value),
      role: 'status',
      hidden: (!isExpanded(node.value) || !branchLoadedEmpty(node.value)) || undefined,
    }),

    // 表单出口：选中值随表单提交，对键盘与读屏不存在
    getHiddenInputProps: input => input
      ? normalize.input({
          ...parts['hidden-input'].attrs,
          ...hiddenInputProps({
            name: prop('name'),
            // 每个选中值对应一个同名原生控件，值内的逗号保持原样。
            value: input.value,
            disabled: nativeDisabled,
            form: prop('form'),
          }),
        })
      // 空值占位：hidden 不参与约束校验，写成视觉隐藏的文本输入，required 才拦得住
      : normalize.input({
          'type': 'text',
          ...parts['hidden-input'].attrs,
          'name': prop('name'),
          'form': prop('form'),
          'value': '',
          'required': required || undefined,
          'disabled': nativeDisabled || undefined,
          'tabindex': -1,
          'aria-hidden': true,
          'style': VISUALLY_HIDDEN_STYLE,
        }),
  }
}
