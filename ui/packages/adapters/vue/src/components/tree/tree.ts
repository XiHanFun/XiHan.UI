/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction } from '@xihan-ui/core'
import type { CollectionVirtualizer, StructureNode, TreeApi, TreeNode, TreeNodeProps, TreeSchema } from '@xihan-ui/headless'
import type { PropType, Ref, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import type { TreeContext } from './use-tree'
import { treeStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, onBeforeUnmount, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderStructure } from '../../runtime/structure'
import { provideTree, provideTreeNode, useTreeContext, useTreeNodeContext } from './context'
import { useTree } from './use-tree'

type TreeProps = TreeSchema['props']

/** 默认插槽的载荷：可见行序列与展开、选中、焦点状态，以及按值判定与展开、收起、选中的动作。 */
export type TreeRootSlotProps = Pick<
  TreeApi,
  | 'visibleNodes'
  | 'searching'
  | 'expandedValue'
  | 'selection'
  | 'checked'
  | 'focusedValue'
  | 'isExpanded'
  | 'isSelected'
  | 'isChecked'
  | 'isIndeterminate'
  | 'expand'
  | 'collapse'
  | 'expandAll'
  | 'collapseAll'
  | 'select'
  | 'toggleChecked'
>

/** 本节点持有焦点时，value 变更重新报告焦点节点，卸载时上报整树失焦 */
function reportNodeFocus(ctx: TreeContext, el: Ref<HTMLElement | null>, value: () => string): void {
  watch(value, (next, prev) => {
    // value 没变：不用重报
    if (next === prev)
      return
    const { service } = ctx
    // 机器已停机（整棵树卸载中）：不再送事件
    if (service.getStatus() !== 'Started')
      return
    // 本节点此刻持有焦点：把焦点锚点改报成新 value
    if (el.value && service.scope.getActiveElement() === el.value)
      service.send({ type: 'NODE.FOCUS', value: next })
  })
  onBeforeUnmount(() => {
    const { service } = ctx
    // 整组一起卸载时根部件先停机，此刻送事件会在 dev 下抛
    if (service.getStatus() !== 'Started')
      return
    // 按「本节点当下正持有焦点」判定，不按 value 比对。虚拟滚动把焦点行滚出窗口也走这里：
    // 焦点已经掉回 body，不报的话整棵树没有 Tab 停靠点
    if (el.value && service.scope.getActiveElement() === el.value)
      service.send({ type: 'TREE.BLUR' })
  })
}

export const XhTreeRoot = defineComponent({
  name: 'XhTreeRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    collection: { type: Array as PropType<TreeNode[]> },
    /** 标题文字：不写默认插槽时铺进标准结构的 label；手写结构时用 XhTreeLabel。 */
    label: { type: String },
    /** 取回 `hasChildren: true` 分支的直接子项；首次展开自动调用，失败后显式重试。 */
    loadChildren: { type: Function as PropType<TreeProps['loadChildren']> },
    virtualizer: { type: Object as PropType<CollectionVirtualizer> },
    /** 外框形态：outline 带描边与底色（默认），subtle 淡底无描边，ghost 去掉描边与底色只保留行。 */
    variant: { type: String as PropType<TreeProps['variant']> },
    /** 尺寸：sm / md / lg，默认 md。行高、行内内衬、字号、指示符盒与层级缩进随档。 */
    size: { type: String as PropType<TreeProps['size']> },
    expandedValue: { type: Array as PropType<string[]> },
    defaultExpandedValue: { type: Array as PropType<string[]> },
    /** 初始展开全部已有子项的分支；数据晚到时等第一份非空的 collection。给了 defaultExpandedValue 时以它为准，受控时无效。 */
    defaultExpandAll: Boolean,
    selection: { type: Array as PropType<string[]> },
    defaultSelection: { type: Array as PropType<string[]> },
    /** 选择模式，默认 single：multiple 点击切换；extended 点击换选、Ctrl/Cmd 点击加选、Shift 点击连选。 */
    selectionMode: { type: String as PropType<TreeProps['selectionMode']> },
    /** 可勾选：行首勾选框与选中分开。点行与确认键选中（看详情），只有点勾选框与空格改勾选集合。 */
    checkable: Boolean,
    /** 勾选集合，checkable 下生效；提供即受控。 */
    checked: { type: Array as PropType<string[]> },
    defaultChecked: { type: Array as PropType<string[]> },
    /** 末端层的排布方式，默认 vertical；horizontal 使子节点全为叶子的层并排铺开。 */
    leafOrientation: { type: String as PropType<TreeProps['leafOrientation']> },
    cascade: Boolean,
    checkedStrategy: { type: String as PropType<TreeProps['checkedStrategy']> },
    expandOnClick: { type: Boolean, default: undefined },
    /** 正在取子节点的分支：在其中的分支报告 aria-busy，展开箭头换成转圈。 */
    loadingValue: { type: Array as PropType<string[]> },
    /** 连接线：父节点展开箭头的中线向下引一道竖线，每个子节点横出一段接到行首，最后一个子节点止于行中线。 */
    lines: { type: Boolean, default: undefined },
    disabled: Boolean,
    loading: Boolean,
    loop: { type: Boolean, default: undefined },
    typeahead: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    /** 节点可以拖动移动。整个节点都是拖动源，不另设把手。 */
    nodeReorderable: Boolean,
    /** 本次移动是否允许。收到的是折算后的落点（移动到哪个父节点下的第几位）。未提供时全部允许。 */
    allowNodeDrop: { type: Function as PropType<TreeProps['allowNodeDrop']> },
    /** 检索词：非空即按 filter 把树裁到只剩命中的那几枝，祖先保留并自动展开；搜索视图的展开单独记，清空即回到原来的展开态。树自己不带输入框。 */
    filterText: { type: String },
    /** 自定义匹配规则；缺省为标签大小写不敏感包含。 */
    filter: { type: Function as PropType<TreeProps['filter']> },
    translations: { type: Object as PropType<TreeProps['translations']> },
  },
  // *-change 携带 { value }，update:* 携带裸集合；回传值恒为数组，单选时长度 ≤ 1
  emits: {
    'expanded-value-change': (_details: PayloadOf<TreeProps, 'onExpandedValueChange'>) => true,
    'update:expandedValue': (_value: PayloadOf<TreeProps, 'onExpandedValueChange'>['value']) => true,
    'selection-change': (_details: PayloadOf<TreeProps, 'onSelectionChange'>) => true,
    'update:selection': (_value: PayloadOf<TreeProps, 'onSelectionChange'>['value']) => true,
    'checked-change': (_details: PayloadOf<TreeProps, 'onCheckedChange'>) => true,
    'update:checked': (_value: PayloadOf<TreeProps, 'onCheckedChange'>['value']) => true,
    // 搬家是通知，节点顺序的真源在使用者的数据里，故没有配对的 update:*
    'node-move': (_move: PayloadOf<TreeProps, 'onNodeMove'>) => true,
    'branch-load-start': (_details: PayloadOf<TreeProps, 'onBranchLoadStart'>) => true,
    'branch-load': (_details: PayloadOf<TreeProps, 'onBranchLoad'>) => true,
    'branch-load-error': (_details: PayloadOf<TreeProps, 'onBranchLoadError'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TreeRootSlotProps) => VNode[]
    /** 标准结构里标题的内容；手写结构时不用它。 */
    label?: () => VNode[]
  }>,
  // setup 顺序：先包装展开 / 选中 / 搬家的通知（同时发 *-change 与 update:*），再接上禁用来源、建机器并提供上下文，
  // 最后返回渲染函数：有默认插槽走插槽，没有就铺标准结构
  setup(props, { slots, emit }) {
    const onExpandedValueChange: TreeProps['onExpandedValueChange'] = (details) => {
      emit('expanded-value-change', details)
      emit('update:expandedValue', details.value)
    }
    const onSelectionChange: TreeProps['onSelectionChange'] = (details) => {
      emit('selection-change', details)
      emit('update:selection', details.value)
    }
    const onNodeMove: TreeProps['onNodeMove'] = (move) => {
      emit('node-move', move)
    }
    useFieldsetDisabled()
    const ctx = useTree(withXhConfig('tree', props) as TreeProps, onExpandedValueChange, onSelectionChange, onNodeMove, {
      onBranchLoadStart: details => emit('branch-load-start', details),
      onBranchLoad: details => emit('branch-load', details),
      onBranchLoadError: details => emit('branch-load-error', details),
      onCheckedChange: (details) => {
        emit('checked-change', details)
        emit('update:checked', details.value)
      },
    })
    provideTree(ctx)
    // 没写默认插槽时铺标准结构
    return () => {
      const api = ctx.api.value
      const body = slots.default
        ? slots.default({
            visibleNodes: api.visibleNodes,
            searching: api.searching,
            expandedValue: api.expandedValue,
            selection: api.selection,
            checked: api.checked,
            focusedValue: api.focusedValue,
            isExpanded: api.isExpanded,
            isSelected: api.isSelected,
            isChecked: api.isChecked,
            isIndeterminate: api.isIndeterminate,
            expand: api.expand,
            collapse: api.collapse,
            expandAll: api.expandAll,
            collapseAll: api.collapseAll,
            select: api.select,
            toggleChecked: api.toggleChecked,
          })
        : renderDefaultStructure(api, props.label, slots.label)
      return h('div', api.getRootProps(), body)
    }
  },
})

export const XhTreeLabel = defineComponent({
  name: 'XhTreeLabel',
  // 标题：渲染后向树登记，可聚焦部件的 aria-labelledby 才会指过来
  setup(_, { slots }) {
    const ctx = useTreeContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhTreeTree = defineComponent({
  name: 'XhTreeTree',
  // 树容器（role=tree）：键盘与焦点处理收口在这里
  setup(_, { slots }) {
    const ctx = useTreeContext()
    return () => h('div', ctx.api.value.getTreeProps(), slots.default?.())
  },
})

export const XhTreeEmpty = defineComponent({
  name: 'XhTreeEmpty',
  // 空态占位：渲染树的空态节点
  setup(_, { slots }) {
    const ctx = useTreeContext()
    // 空态占位：写在 root 里、tree 的兄弟，不进 role=tree 的拥有关系。
    // 给了 collection 时收放归连接层，节点手写时归作者
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.())
  },
})

export const XhTreeLoading = defineComponent({
  name: 'XhTreeLoading',
  // 在途占位：渲染树的加载占位节点
  setup(_, { slots }) {
    const ctx = useTreeContext()
    // 在途占位：与空态占位同一个位置，取数期间顶上来
    return () => h('div', ctx.api.value.getLoadingProps(), slots.default?.())
  },
})

/**
 * 拖动过程的读屏播报区，视觉上不可见。
 *
 * 放在 root 中、与 tree 部件平级。它必须在拖动开始之前就在 DOM 上：
 * 读屏不播报后插入的节点，等到拾起才渲染等于没有。
 */
export const XhTreeLiveRegion = defineComponent({
  name: 'XhTreeLiveRegion',
  // 读屏播报区：把机器里最新的拖动播报文案作为文本放出来
  setup() {
    const ctx = useTreeContext()
    return () => h(
      'div',
      ctx.api.value.getLiveRegionProps(),
      ctx.service.context.get('announcement'),
    )
  },
})

export const XhTreeItem = defineComponent({
  name: 'XhTreeItem',
  props: {
    value: { type: String, required: true },
  },
  // 叶子节点：向下提供节点上下文，value 变更与卸载时向机器报告焦点
  setup(props, { slots }) {
    const ctx = useTreeContext()
    const node = computed<TreeNodeProps>(() => ({ value: props.value }))
    provideTreeNode({ node })
    const el = ref<HTMLElement | null>(null)
    reportNodeFocus(ctx, el, () => props.value)
    return () => h(
      'div',
      { ...ctx.api.value.getItemProps(node.value), ref: el },
      slots.default?.(),
    )
  },
})

export const XhTreeItemText = defineComponent({
  name: 'XhTreeItemText',
  // 取所在节点，渲染叶子文字
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getItemTextProps(node.value), slots.default?.())
  },
})

/** 条目的第 2 行副文本，跨文字槽、走 muted 档 */
export const XhTreeItemDescription = defineComponent({
  name: 'XhTreeItemDescription',
  // 取所在节点，渲染叶子副文本
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(node.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标） */
export const XhTreeItemSuffix = defineComponent({
  name: 'XhTreeItemSuffix',
  // 取所在节点，渲染叶子行尾内容
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(node.value), slots.default?.())
  },
})

/**
 * 节点拖拽把手。放在节点中，自带 touch-action: none，按下即拖动，不等待激活距离。
 * 对读屏隐藏、也不占 Tab 位；键盘移动由树上的 Alt + 方向键承担。
 * 整个节点拖动的路径照常可用，把手是叠加的第二个入口。
 */
export const XhTreeNodeDragTrigger = defineComponent({
  name: 'XhTreeNodeDragTrigger',
  // 取所在节点，渲染拖动把手
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getNodeDragTriggerProps(node.value), slots.default?.())
  },
})

export const XhTreeItemIndicator = defineComponent({
  name: 'XhTreeItemIndicator',
  // 取所在节点，渲染叶子行尾的选中标记
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(node.value), slots.default?.())
  },
})

export const XhTreeBranch = defineComponent({
  name: 'XhTreeBranch',
  props: {
    value: { type: String, required: true },
  },
  // 分支节点：向下提供节点上下文，渲染分支容器，末尾补上懒分支的取数反馈
  setup(props, { slots }) {
    const ctx = useTreeContext()
    const node = computed<TreeNodeProps>(() => ({ value: props.value }))
    // 分支自身也是 treeitem，供其子部件读取；子节点各自再 provide 一层
    provideTreeNode({ node })
    const el = ref<HTMLElement | null>(null)
    reportNodeFocus(ctx, el, () => props.value)
    return () => h(
      'div',
      { ...ctx.api.value.getBranchProps(node.value), ref: el },
      [slots.default?.(), ...renderBranchFeedback(ctx, node.value)],
    )
  },
})

export const XhTreeBranchControl = defineComponent({
  name: 'XhTreeBranchControl',
  // 取所在节点，渲染分支控制行
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('div', ctx.api.value.getBranchControlProps(node.value), slots.default?.())
  },
})

export const XhTreeBranchTrigger = defineComponent({
  name: 'XhTreeBranchTrigger',
  // 取所在节点，渲染展开箭头的触发区
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getBranchTriggerProps(node.value), slots.default?.())
  },
})

export const XhTreeBranchIndicator = defineComponent({
  name: 'XhTreeBranchIndicator',
  // 取所在节点，渲染展开箭头图标
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getBranchIndicatorProps(node.value), slots.default?.())
  },
})

export const XhTreeBranchText = defineComponent({
  name: 'XhTreeBranchText',
  // 取所在节点，渲染分支文字
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getBranchTextProps(node.value), slots.default?.())
  },
})

/** 分支行的第 2 行副文本，与叶子的说明同一档 */
export const XhTreeBranchDescription = defineComponent({
  name: 'XhTreeBranchDescription',
  // 取所在节点，渲染分支副文本
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('span', ctx.api.value.getBranchDescriptionProps(node.value), slots.default?.())
  },
})

export const XhTreeBranchContent = defineComponent({
  name: 'XhTreeBranchContent',
  // 取所在节点，渲染分支子层
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    // 收起只加 hidden，不卸载子树节点
    return () => h('div', ctx.api.value.getBranchContentProps(node.value), slots.default?.())
  },
})

/** 懒分支的四种取数反馈：分支自己补在控制行与子层之后，手写结构与标准结构都一样；不是懒分支时不补。 */
function renderBranchFeedback(ctx: TreeContext, node: TreeNodeProps): VNode[] {
  const api = ctx.api.value
  // 不是懒分支：不补取数反馈
  if (api.branchLoadState(node.value) == null)
    return []
  return [
    h('div', api.getBranchLoadingProps(node), api.translations.loading),
    h('div', api.getBranchErrorProps(node), api.translations.branchError),
    h('button', api.getBranchRetryTriggerProps(node), api.translations.retry),
    h('div', api.getBranchEmptyProps(node), api.translations.branchEmpty),
  ]
}

export const XhTreeBranchLoading = defineComponent({
  name: 'XhTreeBranchLoading',
  // 取所在节点，渲染取数中的提示
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('div', ctx.api.value.getBranchLoadingProps(node.value), slots.default?.() ?? ctx.api.value.translations.loading)
  },
})

export const XhTreeBranchError = defineComponent({
  name: 'XhTreeBranchError',
  // 取所在节点，渲染取数失败的提示
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('div', ctx.api.value.getBranchErrorProps(node.value), slots.default?.() ?? ctx.api.value.translations.branchError)
  },
})

export const XhTreeBranchRetryTrigger = defineComponent({
  name: 'XhTreeBranchRetryTrigger',
  // 取所在节点，渲染重试按钮
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('button', ctx.api.value.getBranchRetryTriggerProps(node.value), slots.default?.() ?? ctx.api.value.translations.retry)
  },
})

export const XhTreeBranchEmpty = defineComponent({
  name: 'XhTreeBranchEmpty',
  // 取所在节点，渲染取回后没有子项的提示
  setup(_, { slots }) {
    const ctx = useTreeContext()
    const { node } = useTreeNodeContext()
    return () => h('div', ctx.api.value.getBranchEmptyProps(node.value), slots.default?.() ?? ctx.api.value.translations.branchEmpty)
  },
})

/** 标准结构里各部件对应的组件。 */
const TREE_PARTS = {
  'label': XhTreeLabel,
  'tree': XhTreeTree,
  'item': XhTreeItem,
  'item-text': XhTreeItemText,
  'item-description': XhTreeItemDescription,
  'item-indicator': XhTreeItemIndicator,
  'branch': XhTreeBranch,
  'branch-control': XhTreeBranchControl,
  'branch-trigger': XhTreeBranchTrigger,
  'branch-text': XhTreeBranchText,
  'branch-description': XhTreeBranchDescription,
  'branch-content': XhTreeBranchContent,
}

/**
 * 未写默认插槽时照 treeStructure 铺开的整套结构：标题与整棵树，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 标题给了 label 插槽就由它提供，否则取 label 属性；都没给时不铺标题。
 */
function renderDefaultStructure(api: TreeApi, label: string | undefined, labelSlot?: () => VNode[]): VNode[] {
  const nodes = treeStructure(api, { label, slotted: name => name === 'label' && labelSlot != null })
  return renderStructure(nodes, TREE_PARTS, (node: StructureNode) => node.slot?.name === 'label' ? labelSlot?.() : undefined)
}

// 各组件接受的 props，与 React 同名
export type XhTreeBranchProps = PropsOf<typeof XhTreeBranch>
export type XhTreeBranchContentProps = PropsOf<typeof XhTreeBranchContent>
export type XhTreeBranchControlProps = PropsOf<typeof XhTreeBranchControl>
export type XhTreeBranchDescriptionProps = PropsOf<typeof XhTreeBranchDescription>
export type XhTreeBranchEmptyProps = PropsOf<typeof XhTreeBranchEmpty>
export type XhTreeBranchErrorProps = PropsOf<typeof XhTreeBranchError>
export type XhTreeBranchIndicatorProps = PropsOf<typeof XhTreeBranchIndicator>
export type XhTreeBranchLoadingProps = PropsOf<typeof XhTreeBranchLoading>
export type XhTreeBranchRetryTriggerProps = PropsOf<typeof XhTreeBranchRetryTrigger>
export type XhTreeBranchTextProps = PropsOf<typeof XhTreeBranchText>
export type XhTreeBranchTriggerProps = PropsOf<typeof XhTreeBranchTrigger>
export type XhTreeEmptyProps = PropsOf<typeof XhTreeEmpty>
export type XhTreeItemProps = PropsOf<typeof XhTreeItem>
export type XhTreeItemDescriptionProps = PropsOf<typeof XhTreeItemDescription>
export type XhTreeItemIndicatorProps = PropsOf<typeof XhTreeItemIndicator>
export type XhTreeItemSuffixProps = PropsOf<typeof XhTreeItemSuffix>
export type XhTreeItemTextProps = PropsOf<typeof XhTreeItemText>
export type XhTreeLabelProps = PropsOf<typeof XhTreeLabel>
export type XhTreeLiveRegionProps = PropsOf<typeof XhTreeLiveRegion>
export type XhTreeLoadingProps = PropsOf<typeof XhTreeLoading>
export type XhTreeNodeDragTriggerProps = PropsOf<typeof XhTreeNodeDragTrigger>
export type XhTreeRootProps = PropsOf<typeof XhTreeRoot>
export type XhTreeTreeProps = PropsOf<typeof XhTreeTree>
