/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Size, Tone } from '@xihan-ui/core'
import type { CollectionVirtualizer, TreeSelectApi, TreeSelectNode, TreeSelectNodeProps, TreeSelectSchema } from '@xihan-ui/headless'
import type { PropType, Ref, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import type { TreeSelectContext } from './use-tree-select'
import { treeSelectStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { slotIsPlainText } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { withHandlers } from '../../runtime/with-handlers'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { provideTreeSelect, provideTreeSelectContent, provideTreeSelectNode, provideTreeSelectTag, useTreeSelectContentContext, useTreeSelectContext, useTreeSelectNodeContext, useTreeSelectTagContext } from './context'
import { useTreeSelect } from './use-tree-select'

type TreeSelectProps = TreeSelectSchema['props']

/** 默认插槽的载荷：展开与选中状态、可见行序列、搜索视图、多选的可见标签与折起的个数、节点状态判定与写值方法。 */
export type TreeSelectRootSlotProps = Pick<
  TreeSelectApi,
  | 'open'
  | 'searching'
  | 'inputValue'
  | 'value'
  | 'expandedValue'
  | 'visibleNodes'
  | 'focusedValue'
  | 'empty'
  | 'loading'
  | 'displayText'
  | 'canClear'
  | 'tags'
  | 'overflowCount'
  | 'overflowText'
  | 'isSelected'
  | 'isIndeterminate'
  | 'isExpanded'
  | 'branchLoadState'
  | 'setOpen'
  | 'setValue'
  | 'setExpandedValue'
  | 'setInputValue'
  | 'expand'
  | 'collapse'
  | 'expandAll'
  | 'collapseAll'
  | 'retryBranch'
  | 'select'
  | 'clear'
  | 'deselect'
>

/** 本节点持有焦点时，value 变更重新报告焦点节点，卸载时上报焦点丢失 */
function reportNodeFocus(ctx: TreeSelectContext, el: Ref<HTMLElement | null>, value: () => string): void {
  let registered: string | null = null
  watch(value, (next, prev) => {
    // 值没变：不用重新上报
    if (next === prev)
      return
    const { service } = ctx
    // 机器还没启动或已停机：此刻送事件会出错，先不报
    if (service.getStatus() !== 'Started')
      return
    // 值变了而且本节点正持有焦点：把焦点节点改报成新值
    if (el.value && service.scope.getActiveElement() === el.value)
      service.send({ type: 'NODE.FOCUS', value: next })
    // 已向机器登记过挂载：把登记从旧值挪到新值
    if (registered !== null) {
      service.send({ type: 'NODE.UNMOUNT', value: prev })
      service.send({ type: 'NODE.MOUNT', value: next })
      registered = next
    }
  })
  onMounted(() => queueMicrotask(() => {
    // 机器没起来：不登记，卸载时也就没有对应的卸载事件
    if (ctx.service.getStatus() !== 'Started')
      return
    registered = value()
    ctx.service.send({ type: 'NODE.MOUNT', value: registered })
  }))
  onBeforeUnmount(() => {
    const { service } = ctx
    // 整组一起卸载时根部件先停机，此刻送事件会在 dev 下抛
    if (service.getStatus() !== 'Started')
      return
    if (registered !== null)
      service.send({ type: 'NODE.UNMOUNT', value: registered })
    // 按「本节点当下正持有焦点」判定，不按 value 比对
    if (el.value && service.scope.getActiveElement() === el.value)
      service.send({ type: 'NODE.LOST' })
  })
}

export const XhTreeSelectRoot = defineComponent({
  name: 'XhTreeSelectRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    collection: { type: Array as PropType<TreeSelectNode[]> },
    /** 完整 collection 与 Virtualizer 的焦点桥；count 必须等于当前 visibleNodes.length。 */
    virtualizer: { type: Object as PropType<CollectionVirtualizer> },
    loadChildren: { type: Function as PropType<TreeSelectProps['loadChildren']> },
    /** 标题文字。提供后不必再写 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 自动渲染树中是否带清空按钮；手写部件不使用它，写了节点即可清空。 */
    clearable: Boolean,
    value: { type: [String, Array] as PropType<string | string[]> },
    defaultValue: { type: [String, Array] as PropType<string | string[]> },
    expandedValue: { type: Array as PropType<string[]> },
    defaultExpandedValue: { type: Array as PropType<string[]> },
    /** 初始展开全部已有子项的分支；数据晚到时等第一份非空的 collection。给了 defaultExpandedValue 时以它为准，受控时无效。 */
    defaultExpandAll: Boolean,
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    multiple: Boolean,
    /** 多选标签最多显示的数量，其余折进 +N；默认 3。 */
    maxTagCount: { type: Number },
    /** 多选下最多选几项，只在不开 cascade 时生效：选满后没选中的节点选不进去（仍可落焦、分支照常展开），已选的照旧可以去掉；只拦用户这一路的加选。小于 1 时不设上限，单选下不生效。 */
    maxSelected: { type: Number },
    /** 浮层内搜索：展开时焦点先落在搜索框上，输入即把树裁到只剩命中的那几枝。 */
    searchable: Boolean,
    /** 自定义匹配规则；缺省为标签大小写不敏感包含。 */
    filter: { type: Function as PropType<TreeSelectProps['filter']> },
    cascade: Boolean,
    checkedStrategy: { type: String as PropType<TreeSelectProps['checkedStrategy']> },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    loading: Boolean,
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    placeholder: { type: String },
    translations: { type: Object as PropType<TreeSelectProps['translations']> },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    loop: { type: Boolean, default: undefined },
    /** 第一次展开时才挂载 content 里的树与搜索框，默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的树与搜索框，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    name: { type: String },
    form: { type: String },
  },
  // *-change 携带 details 对象，update:* 携带裸值；选中值恒为数组，单选时长度 ≤ 1
  emits: {
    'clear': () => true,
    'value-change': (_details: PayloadOf<TreeSelectProps, 'onValueChange'>) => true,
    'expanded-value-change': (_details: PayloadOf<TreeSelectProps, 'onExpandedValueChange'>) => true,
    'open-change': (_details: PayloadOf<TreeSelectProps, 'onOpenChange'>) => true,
    'branch-load-start': (_details: PayloadOf<TreeSelectProps, 'onBranchLoadStart'>) => true,
    'branch-load': (_details: PayloadOf<TreeSelectProps, 'onBranchLoad'>) => true,
    'branch-load-error': (_details: PayloadOf<TreeSelectProps, 'onBranchLoadError'>) => true,
    'update:value': (_value: PayloadOf<TreeSelectProps, 'onValueChange'>['value']) => true,
    'update:expandedValue': (_value: PayloadOf<TreeSelectProps, 'onExpandedValueChange'>['value']) => true,
    'update:open': (_open: PayloadOf<TreeSelectProps, 'onOpenChange'>['open']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TreeSelectRootSlotProps) => VNode[]
    label?: () => VNode[]
  }>,
  // 按顺序：包装各个对外通知（回调 + update:*）→ 接入字段组禁用 → 建上下文 → 提供给子部件 → 渲染（有默认插槽用插槽，没有就铺标准结构）
  setup(props, { slots, emit }) {
    const notifyValue: TreeSelectProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyExpanded: TreeSelectProps['onExpandedValueChange'] = (details) => {
      emit('expanded-value-change', details)
      emit('update:expandedValue', details.value)
    }
    const notifyOpen: TreeSelectProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    const notifyBranchLoadStart: TreeSelectProps['onBranchLoadStart'] = details => emit('branch-load-start', details)
    const notifyBranchLoad: TreeSelectProps['onBranchLoad'] = details => emit('branch-load', details)
    const notifyBranchLoadError: TreeSelectProps['onBranchLoadError'] = details => emit('branch-load-error', details)
    useFieldsetDisabled()
    const ctx = useTreeSelect(withHandlers(withXhConfig('tree-select', useFormControlProps(props)), { onClear: () => emit('clear') }) as TreeSelectProps, {
      onValueChange: notifyValue,
      onExpandedValueChange: notifyExpanded,
      onOpenChange: notifyOpen,
      onBranchLoadStart: notifyBranchLoadStart,
      onBranchLoad: notifyBranchLoad,
      onBranchLoadError: notifyBranchLoadError,
    })
    provideTreeSelect(ctx)

    return () => h('div', ctx.api.value.getRootProps(), slots.default
      ? slots.default({
          open: ctx.api.value.open,
          searching: ctx.api.value.searching,
          inputValue: ctx.api.value.inputValue,
          value: ctx.api.value.value,
          expandedValue: ctx.api.value.expandedValue,
          visibleNodes: ctx.api.value.visibleNodes,
          focusedValue: ctx.api.value.focusedValue,
          empty: ctx.api.value.empty,
          loading: ctx.api.value.loading,
          displayText: ctx.api.value.displayText,
          canClear: ctx.api.value.canClear,
          tags: ctx.api.value.tags,
          overflowCount: ctx.api.value.overflowCount,
          overflowText: ctx.api.value.overflowText,
          isSelected: ctx.api.value.isSelected,
          isIndeterminate: ctx.api.value.isIndeterminate,
          isExpanded: ctx.api.value.isExpanded,
          branchLoadState: ctx.api.value.branchLoadState,
          setOpen: ctx.api.value.setOpen,
          setValue: ctx.api.value.setValue,
          setExpandedValue: ctx.api.value.setExpandedValue,
          setInputValue: ctx.api.value.setInputValue,
          expand: ctx.api.value.expand,
          collapse: ctx.api.value.collapse,
          expandAll: ctx.api.value.expandAll,
          collapseAll: ctx.api.value.collapseAll,
          retryBranch: ctx.api.value.retryBranch,
          select: ctx.api.value.select,
          clear: ctx.api.value.clear,
          deselect: ctx.api.value.deselect,
        })
      : renderDefaultStructure(ctx.api.value, props.label, props.clearable, props.searchable, slots.label))
  },
})

export const XhTreeSelectLabel = defineComponent({
  name: 'XhTreeSelectLabel',
  // 标签部件：渲出来就登记，让可聚焦部件的 aria-labelledby 指向它
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhTreeSelectControl = defineComponent({
  name: 'XhTreeSelectControl',
  // 字段盒部件：把 DOM 节点交给上下文，供列表面板与盒子同宽、左缘对齐
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    // 描边、底色与聚焦环所在的那一层，触发按钮与尾部动作钮在里面并排
    return () => h('div', {
      ...ctx.api.value.getControlProps(),
      ref: (el: unknown) => { ctx.controlRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhTreeSelectTrigger = defineComponent({
  name: 'XhTreeSelectTrigger',
  // 触发按钮：并入字段的说明、校验与标签接线，并把 DOM 节点交给上下文
  setup(_, { slots }) {
    // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
    const fieldWiring = useFieldStateWiring()
    // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
    const fieldLabel = useFieldLabelWiring()
    const ctx = useTreeSelectContext()
    return () => h('button', fieldLabel.value({
      ...fieldWiring.value,
      ...ctx.api.value.getTriggerProps(),
      ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
    }), slots.default?.())
  },
})

export const XhTreeSelectValueText = defineComponent({
  name: 'XhTreeSelectValueText',
  // 选中项文字部件
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    // 有插槽用插槽，否则显示选中项文本或 placeholder
    return () => h(
      'span',
      ctx.api.value.getValueTextProps(),
      slots.default?.() ?? ctx.api.value.displayText,
    )
  },
})

export const XhTreeSelectTagList = defineComponent({
  name: 'XhTreeSelectTagList',
  // 标签行部件
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    // 标签行：可见标签与 +N 那一枚在里面并排；无选中时连接层给 hidden，value-text 回来显示占位文字
    return () => h('span', ctx.api.value.getTagListProps(), slots.default?.())
  },
})

/** 标签文字所在的块（tag 的 label）：截断规则挂在这一层。 */
export const XhTreeSelectTagLabel = defineComponent({
  name: 'XhTreeSelectTagLabel',
  // 标签文字部件
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    return () => h('span', ctx.api.value.getTagLabelProps(), slots.default?.())
  },
})

/**
 * 标签内容：只有文字时替它包一层 label：截断规则挂在 label 上，直接展开在 root 上的文字过长会把
 * 删除按钮挤出；作者自己写了节点则原样放行。与 XhTagRoot 同一规则。
 * 库自身填入的文字（+N，没有折叠时是空串）恒包 label，三个适配器渲染出同一棵树。
 */
function tagChildren(content: VNode[] | string | undefined): VNode[] | string | undefined {
  // 只有纯文字才补包一层 label；作者自己写了节点就原样放行
  if (typeof content === 'string')
    return [h(XhTreeSelectTagLabel, null, () => content)]
  return slotIsPlainText(content) ? [h(XhTreeSelectTagLabel, null, () => content)] : content
}

/** 一个选中值一个标签，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从树选择传下，形态按控件的面派生；触发器内纯展示，触发器外配合 XhTreeSelectItemDeleteTrigger 可删除。 */
export const XhTreeSelectTag = defineComponent({
  name: 'XhTreeSelectTag',
  props: {
    /** 它代表哪个选中值。 */
    value: { type: String, required: true },
  },
  // 单个选中值的标签：把它代表的值提供给里面的删除按钮
  setup(props, { slots }) {
    const ctx = useTreeSelectContext()
    provideTreeSelectTag({ value: () => props.value })
    return () => h('span', ctx.api.value.getTagProps({ value: props.value }), tagChildren(slots.default?.()))
  },
})

/** 折叠的标签合成的一个标签：同样是 tag 的 root；有插槽时使用插槽，否则显示 +N。没有折叠的标签时连接层写 hidden。 */
export const XhTreeSelectOverflowTag = defineComponent({
  name: 'XhTreeSelectOverflowTag',
  // 折叠标签（+N）部件
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    return () => h(
      'span',
      ctx.api.value.getOverflowTagProps(),
      tagChildren(slots.default?.() ?? ctx.api.value.overflowText),
    )
  },
})

/** 标签中的删除按钮：即所在标签那份 tag 的 close-trigger（data-scope="tag"），可及名使用 translations.deleteItem；点按移除所在标签的选中值。 */
export const XhTreeSelectItemDeleteTrigger = defineComponent({
  name: 'XhTreeSelectItemDeleteTrigger',
  // 标签里的删除按钮：删的是所在标签那个值
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const tag = useTreeSelectTagContext()
    return () => h('button', ctx.api.value.getItemDeleteTriggerProps({ value: tag.value() }), slots.default?.())
  },
})

export const XhTreeSelectIndicator = defineComponent({
  name: 'XhTreeSelectIndicator',
  // 展开指示图标
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    return () => h('span', ctx.api.value.getIndicatorProps(), slots.default?.())
  },
})

export const XhTreeSelectClearTrigger = defineComponent({
  name: 'XhTreeSelectClearTrigger',
  // 清空按钮：没有值可清时由连接层负责隐藏与禁用
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

export const XhTreeSelectPositioner = defineComponent({
  name: 'XhTreeSelectPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 浮层壳：经 Portal 搬到浮层落点，并挂上自绘滚动条
  setup(props, { slots, attrs }) {
    const ctx = useTreeSelectContext()
    // 树的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner。
    // 两条轴都摆：深层节点靠缩进往行末推，横向溢出与纵向一样是常态。
    // 横条的正负按排版方向算，而组件不读计算样式，把 positioner 上那份显式交过去
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      // 虚拟窗口的滚动层是 Virtualizer 的视口，条子跟着它走
      scrollable: () => ctx.service.prop('virtualizer')?.getViewportElement() ?? ctx.treeRef.value,
      axes: ['vertical', 'horizontal'],
      // 条子走浮层 4px 档
      props: () => ({ dir: (ctx.api.value.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
    })
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.triggerRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

const XhTreeSelectAutoEmpty = defineComponent({
  name: 'XhTreeSelectAutoEmpty',
  // 没有节点时的自动空态：作者自己写了空态部件就让位
  setup() {
    const ctx = useTreeSelectContext()
    const content = useTreeSelectContentContext()
    // 搜索视图里的空是「没有匹配」，与整棵树没有节点分开说
    return () => content.authoredEmptyCount.value > 0
      ? null
      : h('div', {
          ...ctx.api.value.getEmptyProps(),
          'data-xh-tree-select-auto-empty': '',
        }, ctx.api.value.searching ? ctx.api.value.translations.noMatch : ctx.api.value.translations.empty)
  },
})

const XhTreeSelectAutoLoading = defineComponent({
  name: 'XhTreeSelectAutoLoading',
  // 数据在途的自动占位：作者自己写了加载部件就让位
  setup() {
    const ctx = useTreeSelectContext()
    const content = useTreeSelectContentContext()
    return () => content.authoredLoadingCount.value > 0
      ? null
      : h('div', {
          ...ctx.api.value.getLoadingProps(),
          'data-xh-tree-select-auto-loading': '',
        }, ctx.api.value.translations.loading)
  },
})

export const XhTreeSelectContent = defineComponent({
  name: 'XhTreeSelectContent',
  // 浮层内容：统计作者手写的空态与加载占位，据此决定要不要补自动版本
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const authoredEmptyCount = ref(0)
    const authoredLoadingCount = ref(0)
    // 登记一个手写部件：计数加一，返回的注销函数只生效一次
    const register = (count: Ref<number>): (() => void) => {
      count.value += 1
      let active = true
      return () => {
        // 已经注销过：不再重复减计数
        if (!active)
          return
        active = false
        count.value -= 1
      }
    }
    provideTreeSelectContent({
      authoredEmptyCount,
      authoredLoadingCount,
      registerEmpty: () => register(authoredEmptyCount),
      registerLoading: () => register(authoredLoadingCount),
    })
    // 收起时只隐藏不卸载
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
      // 树与搜索框挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处；空态与在途占位常挂
    }, [ctx.api.value.isContentMounted(ctx.visible.value) ? slots.default?.() : undefined, h(XhTreeSelectAutoEmpty), h(XhTreeSelectAutoLoading)])
  },
})

/** 浮层内搜索框：放在 content 中、tree 之前；没开 searchable 时带 hidden。 */
export const XhTreeSelectInput = defineComponent({
  name: 'XhTreeSelectInput',
  // 浮层内搜索框
  setup() {
    const ctx = useTreeSelectContext()
    return () => h('input', ctx.api.value.getInputProps())
  },
})

export const XhTreeSelectTree = defineComponent({
  name: 'XhTreeSelectTree',
  // 树容器（role=tree），把 DOM 节点交给上下文供滚动与虚拟化使用
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    return () => h('div', {
      ...ctx.api.value.getTreeProps(),
      ref: (el: unknown) => { ctx.treeRef.value = el as HTMLElement | null },
    }, slots.default?.())
  },
})

export const XhTreeSelectItem = defineComponent({
  name: 'XhTreeSelectItem',
  props: {
    value: { type: String, required: true },
  },
  // 叶子条目：焦点变化与挂载登记由 reportNodeFocus 负责
  setup(props, { slots }) {
    const ctx = useTreeSelectContext()
    const node = computed<TreeSelectNodeProps>(() => ({ value: props.value }))
    provideTreeSelectNode({ node })
    const el = ref<HTMLElement | null>(null)
    reportNodeFocus(ctx, el, () => props.value)
    return () => h(
      'div',
      { ...ctx.api.value.getItemProps(node.value), ref: el },
      slots.default?.(),
    )
  },
})

export const XhTreeSelectItemText = defineComponent({
  name: 'XhTreeSelectItemText',
  // 条目文字
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('span', ctx.api.value.getItemTextProps(node.value), slots.default?.())
  },
})

/** 条目的第 2 行副文本，跨文字槽、走 muted 档 */
export const XhTreeSelectItemDescription = defineComponent({
  name: 'XhTreeSelectItemDescription',
  // 条目第二行说明文字
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(node.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标） */
export const XhTreeSelectItemSuffix = defineComponent({
  name: 'XhTreeSelectItemSuffix',
  // 条目行尾的作者内容
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(node.value), slots.default?.())
  },
})

export const XhTreeSelectItemIndicator = defineComponent({
  name: 'XhTreeSelectItemIndicator',
  // 条目选中指示
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(node.value), slots.default?.())
  },
})

/** 分支的加载反馈整组：加载中、失败、重试、空结果四块，各自的显隐由连接层决定。 */
function renderBranchFeedback(ctx: TreeSelectContext, node: TreeSelectNodeProps): VNode[] {
  // 该分支没发起过按需加载：不出任何加载反馈
  if (ctx.api.value.branchLoadState(node.value) == null)
    return []
  return [
    h('div', ctx.api.value.getBranchLoadingProps(node), ctx.api.value.translations.loading),
    h('div', ctx.api.value.getBranchErrorProps(node), ctx.api.value.translations.branchError),
    h('button', ctx.api.value.getBranchRetryTriggerProps(node), ctx.api.value.translations.retry),
    h('div', ctx.api.value.getBranchEmptyProps(node), ctx.api.value.translations.branchEmpty),
  ]
}

export const XhTreeSelectBranch = defineComponent({
  name: 'XhTreeSelectBranch',
  props: {
    value: { type: String, required: true },
  },
  // 分支节点：自己也是 treeitem，焦点上报与叶子条目同一套，后面跟加载反馈
  setup(props, { slots }) {
    const ctx = useTreeSelectContext()
    const node = computed<TreeSelectNodeProps>(() => ({ value: props.value }))
    // 分支自身也是 treeitem，供其子部件读取；子节点各自再 provide 一层
    provideTreeSelectNode({ node })
    const el = ref<HTMLElement | null>(null)
    reportNodeFocus(ctx, el, () => props.value)
    return () => h(
      'div',
      { ...ctx.api.value.getBranchProps(node.value), ref: el },
      [slots.default?.(), ...renderBranchFeedback(ctx, node.value)],
    )
  },
})

export const XhTreeSelectBranchControl = defineComponent({
  name: 'XhTreeSelectBranchControl',
  // 分支的控制行
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('div', ctx.api.value.getBranchControlProps(node.value), slots.default?.())
  },
})

export const XhTreeSelectBranchTrigger = defineComponent({
  name: 'XhTreeSelectBranchTrigger',
  // 分支的展开 / 收起触发区
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('span', ctx.api.value.getBranchTriggerProps(node.value), slots.default?.())
  },
})

export const XhTreeSelectBranchIndicator = defineComponent({
  name: 'XhTreeSelectBranchIndicator',
  // 分支展开箭头
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('span', ctx.api.value.getBranchIndicatorProps(node.value), slots.default?.())
  },
})

export const XhTreeSelectBranchText = defineComponent({
  name: 'XhTreeSelectBranchText',
  // 分支文字
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('span', ctx.api.value.getBranchTextProps(node.value), slots.default?.())
  },
})

export const XhTreeSelectBranchContent = defineComponent({
  name: 'XhTreeSelectBranchContent',
  // 分支子节点容器
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    // 收起只加 hidden，不卸载子树节点
    return () => h('div', ctx.api.value.getBranchContentProps(node.value), slots.default?.())
  },
})

export const XhTreeSelectBranchLoading = defineComponent({
  name: 'XhTreeSelectBranchLoading',
  // 分支加载中占位，没写内容就用内置文案
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('div', ctx.api.value.getBranchLoadingProps(node.value), slots.default?.() ?? ctx.api.value.translations.loading)
  },
})

export const XhTreeSelectBranchError = defineComponent({
  name: 'XhTreeSelectBranchError',
  // 分支加载失败提示，没写内容就用内置文案
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('div', ctx.api.value.getBranchErrorProps(node.value), slots.default?.() ?? ctx.api.value.translations.branchError)
  },
})

export const XhTreeSelectBranchRetryTrigger = defineComponent({
  name: 'XhTreeSelectBranchRetryTrigger',
  // 分支加载失败后的重试按钮
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('button', ctx.api.value.getBranchRetryTriggerProps(node.value), slots.default?.() ?? ctx.api.value.translations.retry)
  },
})

export const XhTreeSelectBranchEmpty = defineComponent({
  name: 'XhTreeSelectBranchEmpty',
  // 分支加载完却没有子节点时的提示
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const { node } = useTreeSelectNodeContext()
    return () => h('div', ctx.api.value.getBranchEmptyProps(node.value), slots.default?.() ?? ctx.api.value.translations.branchEmpty)
  },
})

export const XhTreeSelectEmpty = defineComponent({
  name: 'XhTreeSelectEmpty',
  // 手写空态：挂上时登记，卸载前注销，让自动空态让位
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const content = useTreeSelectContentContext()
    const unregister = content.registerEmpty()
    onBeforeUnmount(unregister)
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.() ?? (ctx.api.value.searching ? ctx.api.value.translations.noMatch : ctx.api.value.translations.empty))
  },
})

export const XhTreeSelectLoading = defineComponent({
  name: 'XhTreeSelectLoading',
  // 手写加载占位：挂上时登记，卸载前注销，让自动占位让位
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    const content = useTreeSelectContentContext()
    const unregister = content.registerLoading()
    onBeforeUnmount(unregister)
    return () => h('div', ctx.api.value.getLoadingProps(), slots.default?.() ?? ctx.api.value.translations.loading)
  },
})

export const XhTreeSelectFooter = defineComponent({
  name: 'XhTreeSelectFooter',
  // 浮层底部的操作区
  setup(_, { slots }) {
    const ctx = useTreeSelectContext()
    // 浮层底部的操作区：写在 content 里、tree 的兄弟，
    // 放在这里的按钮既不进 role=tree 的拥有关系，也走不到方向键与连打检索
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

export const XhTreeSelectHiddenInput = defineComponent({
  name: 'XhTreeSelectHiddenInput',
  inheritAttrs: false,
  // 隐藏输入：每个选中值一个，必填又没选值时补一个空值占位
  setup(_, { attrs }) {
    const ctx = useTreeSelectContext()
    // 表单出口，不写这个部件即不参与表单提交
    // 合并而不是展开：作者的 class 与部件的挂载类拼起来，不互相覆盖
    return () => [
      ...ctx.api.value.value.map(value => h('input', {
        ...mergeProps(ctx.api.value.getHiddenInputProps({ value }), attrs),
        key: value,
      })),
      // 必填且没选值：补一份空值占位，原生 required 才拦得住空表单
      ...(ctx.api.value.value.length === 0 && ctx.api.value.required
        ? [h('input', { ...mergeProps(ctx.api.value.getHiddenInputProps(), attrs), key: 'required' })]
        : []),
    ]
  },
})

/** 标准结构里各部件对应的组件。 */
const TREE_SELECT_PARTS = {
  'label': XhTreeSelectLabel,
  'control': XhTreeSelectControl,
  'trigger': XhTreeSelectTrigger,
  'value-text': XhTreeSelectValueText,
  'tag-list': XhTreeSelectTagList,
  'tag/tag': XhTreeSelectTag,
  'tag/overflow-tag': XhTreeSelectOverflowTag,
  'indicator': XhTreeSelectIndicator,
  'clear-trigger': XhTreeSelectClearTrigger,
  'positioner': XhTreeSelectPositioner,
  'content': XhTreeSelectContent,
  'input': XhTreeSelectInput,
  'tree': XhTreeSelectTree,
  'item': XhTreeSelectItem,
  'item-text': XhTreeSelectItemText,
  'item-indicator': XhTreeSelectItemIndicator,
  'branch': XhTreeSelectBranch,
  'branch-control': XhTreeSelectBranchControl,
  'branch-trigger': XhTreeSelectBranchTrigger,
  'branch-text': XhTreeSelectBranchText,
  'branch-content': XhTreeSelectBranchContent,
}

/**
 * 未写默认插槽时照 treeSelectStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 标题文字由 label 给出，需要放置其他内容时由 label 插槽接管。
 */
function renderDefaultStructure(
  api: TreeSelectApi,
  label: string | undefined,
  clearable: boolean,
  searchable: boolean,
  labelSlot?: () => VNode[],
): VNode[] {
  const nodes = treeSelectStructure(api, { label, clearable, searchable, slotted: name => name === 'label' && labelSlot != null })
  return renderStructure(nodes, TREE_SELECT_PARTS, node => node.slot?.name === 'label' ? labelSlot?.() : undefined)
}

// 各组件接受的 props，与 React 同名
export type XhTreeSelectBranchProps = PropsOf<typeof XhTreeSelectBranch>
export type XhTreeSelectBranchContentProps = PropsOf<typeof XhTreeSelectBranchContent>
export type XhTreeSelectBranchControlProps = PropsOf<typeof XhTreeSelectBranchControl>
export type XhTreeSelectBranchEmptyProps = PropsOf<typeof XhTreeSelectBranchEmpty>
export type XhTreeSelectBranchErrorProps = PropsOf<typeof XhTreeSelectBranchError>
export type XhTreeSelectBranchIndicatorProps = PropsOf<typeof XhTreeSelectBranchIndicator>
export type XhTreeSelectBranchLoadingProps = PropsOf<typeof XhTreeSelectBranchLoading>
export type XhTreeSelectBranchRetryTriggerProps = PropsOf<typeof XhTreeSelectBranchRetryTrigger>
export type XhTreeSelectBranchTextProps = PropsOf<typeof XhTreeSelectBranchText>
export type XhTreeSelectBranchTriggerProps = PropsOf<typeof XhTreeSelectBranchTrigger>
export type XhTreeSelectClearTriggerProps = PropsOf<typeof XhTreeSelectClearTrigger>
export type XhTreeSelectContentProps = PropsOf<typeof XhTreeSelectContent>
export type XhTreeSelectControlProps = PropsOf<typeof XhTreeSelectControl>
export type XhTreeSelectEmptyProps = PropsOf<typeof XhTreeSelectEmpty>
export type XhTreeSelectFooterProps = PropsOf<typeof XhTreeSelectFooter>
export type XhTreeSelectHiddenInputProps = PropsOf<typeof XhTreeSelectHiddenInput>
export type XhTreeSelectIndicatorProps = PropsOf<typeof XhTreeSelectIndicator>
export type XhTreeSelectInputProps = PropsOf<typeof XhTreeSelectInput>
export type XhTreeSelectItemProps = PropsOf<typeof XhTreeSelectItem>
export type XhTreeSelectItemDeleteTriggerProps = PropsOf<typeof XhTreeSelectItemDeleteTrigger>
export type XhTreeSelectItemDescriptionProps = PropsOf<typeof XhTreeSelectItemDescription>
export type XhTreeSelectItemIndicatorProps = PropsOf<typeof XhTreeSelectItemIndicator>
export type XhTreeSelectItemSuffixProps = PropsOf<typeof XhTreeSelectItemSuffix>
export type XhTreeSelectItemTextProps = PropsOf<typeof XhTreeSelectItemText>
export type XhTreeSelectLabelProps = PropsOf<typeof XhTreeSelectLabel>
export type XhTreeSelectLoadingProps = PropsOf<typeof XhTreeSelectLoading>
export type XhTreeSelectOverflowTagProps = PropsOf<typeof XhTreeSelectOverflowTag>
export type XhTreeSelectPositionerProps = PropsOf<typeof XhTreeSelectPositioner>
export type XhTreeSelectRootProps = PropsOf<typeof XhTreeSelectRoot>
export type XhTreeSelectTagProps = PropsOf<typeof XhTreeSelectTag>
export type XhTreeSelectTagLabelProps = PropsOf<typeof XhTreeSelectTagLabel>
export type XhTreeSelectTagListProps = PropsOf<typeof XhTreeSelectTagList>
export type XhTreeSelectTreeProps = PropsOf<typeof XhTreeSelectTree>
export type XhTreeSelectTriggerProps = PropsOf<typeof XhTreeSelectTrigger>
export type XhTreeSelectValueTextProps = PropsOf<typeof XhTreeSelectValueText>
