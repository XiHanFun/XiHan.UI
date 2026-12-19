/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Size, Tone } from '@xihan-ui/core'
import type {
  CascaderApi,
  CascaderGroupProps,
  CascaderItemProps,
  CascaderNode,
  CascaderSchema,
  CascaderSearchResult,
  CascaderTranslations,
  CascaderValue,
  StructureChild,
} from '@xihan-ui/headless'
import type { PropType, Ref, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import type { CascaderContext } from './use-cascader'
import { cascaderStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onUpdated, ref, watch } from 'vue'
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
import { provideCascader, provideCascaderContent, provideCascaderGroup, provideCascaderItem, provideCascaderTag, useCascaderContentContext, useCascaderContext, useCascaderGroupContext, useCascaderItemContext, useCascaderTagContext } from './context'
import { useCascader } from './use-cascader'

type CascaderProps = CascaderSchema['props']

/** 本条目持有焦点时，value 变更重新报告焦点条目，卸载时上报焦点丢失 */
function reportItemFocus(
  ctx: CascaderContext,
  el: Ref<HTMLElement | null>,
  value: () => string,
): void {
  watch(value, (next, prev) => {
    // value 没变：不用重报
    if (next === prev)
      return
    const { service, api } = ctx
    // 机器没在运行：不发事件
    if (service.getStatus() !== 'Started')
      return
    // 本条目当下没持有焦点：它不是焦点锚点，无需重报
    if (!el.value || service.scope.getActiveElement() !== el.value)
      return
    // 层号回 collection 里查，条目只自报值
    const meta = api.value.levels.flatMap(level => level.items).find(item => item.value === next)
    // 新 value 在 collection 里查得到才重报，查不到就不管
    if (meta)
      service.send({ type: 'ITEM.FOCUS', level: meta.level, value: next })
  })
  onBeforeUnmount(() => {
    const { service } = ctx
    // 整组一起卸载时根部件先停机，此刻送事件会在 dev 下抛
    if (service.getStatus() !== 'Started')
      return
    // 按「本条目当下正持有焦点」判定，不按 value 比对
    if (el.value && service.scope.getActiveElement() === el.value)
      service.send({ type: 'ITEM.LOST' })
  })
}

/** 默认插槽的载荷：级联的展开态、选中态与列数据、多选的可见标签与折起的个数，以及修改它们的方法。 */
export type CascaderRootSlotProps = Pick<
  CascaderApi,
  | 'open'
  | 'levels'
  | 'columns'
  | 'value'
  | 'valuePath'
  | 'activePath'
  | 'focusedPath'
  | 'displayText'
  | 'canClear'
  | 'tags'
  | 'overflowCount'
  | 'overflowText'
  | 'isSelected'
  | 'isIndeterminate'
  | 'isActive'
  | 'isVisible'
  | 'setOpen'
  | 'setValue'
  | 'setActivePath'
  | 'select'
  | 'clear'
  | 'deselect'
>

export const XhCascaderRoot = defineComponent({
  name: 'XhCascaderRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 标题文字。不写默认插槽时铺 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 不写默认插槽时盒里带清空按钮；写了插槽时放 clear-trigger 部件即可清空。 */
    clearable: Boolean,
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    collection: { type: Array as PropType<CascaderNode[]> },
    /** 取回懒分支（hasChildren 且没给 children）的直接子项；展开路径走到它时自动调用。 */
    loadChildren: { type: Function as PropType<CascaderProps['loadChildren']> },
    value: { type: Array as PropType<CascaderValue> },
    defaultValue: { type: Array as PropType<CascaderValue> },
    name: { type: String },
    form: { type: String },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    expandOnHover: { type: Boolean, default: undefined },
    changeOnSelect: Boolean,
    multiple: Boolean,
    /** 多选标签最多显示的数量，其余折进 +N；默认 3。 */
    maxTagCount: { type: Number },
    /** 多选下最多选几项，只在不开 cascade 时生效：选满后没选中的条目选不进去（仍可落焦、分支照常展开），已选的照旧可以去掉；只拦用户这一路的加选。小于 1 时不设上限，单选下不生效。 */
    maxSelected: { type: Number },
    searchable: { type: Boolean, default: undefined },
    /** 自定义搜索匹配；缺省为整条路径的显示名连缀后大小写不敏感包含。 */
    filter: { type: Function as PropType<CascaderProps['filter']> },
    cascade: Boolean,
    checkedStrategy: { type: String as PropType<CascaderProps['checkedStrategy']> },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    loading: Boolean,
    translations: { type: Object as PropType<Partial<CascaderTranslations>> },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    placeholder: { type: String },
    separator: { type: String },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    loop: { type: Boolean, default: undefined },
    /** 第一次展开时才挂载 content 里的各列与搜索框，默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的各列与搜索框，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
  },
  // *-change 携带 details 对象，update:* 携带裸值；选中值恒为路径数组，单选时长度 ≤ 1
  emits: {
    'clear': () => true,
    'value-change': (_details: PayloadOf<CascaderProps, 'onValueChange'>) => true,
    'open-change': (_details: PayloadOf<CascaderProps, 'onOpenChange'>) => true,
    'update:value': (_value: PayloadOf<CascaderProps, 'onValueChange'>['value']) => true,
    'update:open': (_open: PayloadOf<CascaderProps, 'onOpenChange'>['open']) => true,
    'branch-load-start': (_details: PayloadOf<CascaderProps, 'onBranchLoadStart'>) => true,
    'branch-load': (_details: PayloadOf<CascaderProps, 'onBranchLoad'>) => true,
    'branch-load-error': (_details: PayloadOf<CascaderProps, 'onBranchLoadError'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: CascaderRootSlotProps) => VNode[]
    label?: () => VNode[]
  }>,
  // 根部件：把 props 与事件接给 useCascader 起机器并下发给各部件；没写默认插槽时铺标准结构，写了就把状态与操作交给作者；根下另按选中路径渲表单提交用的隐藏输入
  setup(props, { slots, emit }) {
    const notifyValue: CascaderProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyOpen: CascaderProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    useFieldsetDisabled()
    const ctx = useCascader(withHandlers(withXhConfig('cascader', useFormControlProps(props)), { onClear: () => emit('clear') }) as CascaderProps, {
      onValueChange: notifyValue,
      onOpenChange: notifyOpen,
      onBranchLoadStart: details => emit('branch-load-start', details),
      onBranchLoad: details => emit('branch-load', details),
      onBranchLoadError: details => emit('branch-load-error', details),
    })
    provideCascader(ctx)

    return () => h('div', ctx.api.value.getRootProps(), [!slots.default
      ? renderDefaultStructure(ctx.api.value, { label: props.label, clearable: props.clearable, searchable: props.searchable }, slots.label)
      : slots.default({
          open: ctx.api.value.open,
          // levels 每层一列、层内节点各一条目，供作者渲染；columns 只读当前展开的列
          levels: ctx.api.value.levels,
          columns: ctx.api.value.columns,
          value: ctx.api.value.value,
          valuePath: ctx.api.value.valuePath,
          activePath: ctx.api.value.activePath,
          focusedPath: ctx.api.value.focusedPath,
          displayText: ctx.api.value.displayText,
          canClear: ctx.api.value.canClear,
          tags: ctx.api.value.tags,
          overflowCount: ctx.api.value.overflowCount,
          overflowText: ctx.api.value.overflowText,
          isSelected: ctx.api.value.isSelected,
          isIndeterminate: ctx.api.value.isIndeterminate,
          isActive: ctx.api.value.isActive,
          isVisible: ctx.api.value.isVisible,
          setOpen: ctx.api.value.setOpen,
          setValue: ctx.api.value.setValue,
          setActivePath: ctx.api.value.setActivePath,
          select: ctx.api.value.select,
          clear: ctx.api.value.clear,
          deselect: ctx.api.value.deselect,
        }), ...ctx.api.value.value.map(path => h('input', {
      ...ctx.api.value.getHiddenInputProps({ path }),
      key: JSON.stringify(path),
    })), ...(ctx.api.value.value.length === 0 && ctx.api.value.required
      // 必填且没选值：补一份空值占位，原生 required 才拦得住空表单
      ? [h('input', { ...ctx.api.value.getHiddenInputProps(), key: 'required' })]
      : [])])
  },
})

export const XhCascaderLabel = defineComponent({
  name: 'XhCascaderLabel',
  // 标题部件
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhCascaderControl = defineComponent({
  name: 'XhCascaderControl',
  // 字段盒：渲出描边、底色与聚焦环所在的那层，并登记节点作定位锚点
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    // 描边、底色与聚焦环所在的那一层，触发按钮与尾部动作钮在里面并排
    return () => h('div', {
      ...ctx.api.value.getControlProps(),
      ref: (el: unknown) => { ctx.controlRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhCascaderTrigger = defineComponent({
  name: 'XhCascaderTrigger',
  // 触发按钮：并入字段接线，并登记节点，供定位与焦点归还使用
  setup(_, { slots }) {
    // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
    const fieldWiring = useFieldStateWiring()
    // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
    const fieldLabel = useFieldLabelWiring()
    const ctx = useCascaderContext()
    return () => h('button', fieldLabel.value({
      ...fieldWiring.value,
      ...ctx.api.value.getTriggerProps(),
      ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
    }), slots.default?.())
  },
})

export const XhCascaderValueText = defineComponent({
  name: 'XhCascaderValueText',
  // 当前值文字
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    // 有插槽用插槽，否则显示整条路径或 placeholder
    return () => h(
      'span',
      ctx.api.value.getValueTextProps(),
      slots.default?.() ?? ctx.api.value.displayText,
    )
  },
})

export const XhCascaderTagList = defineComponent({
  name: 'XhCascaderTagList',
  // 多选的标签行
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    // 标签行：可见标签与 +N 那一枚在里面并排；无选中时连接层给 hidden，value-text 回来显示占位文字
    return () => h('span', ctx.api.value.getTagListProps(), slots.default?.())
  },
})

/** 标签文字所在的块（tag 的 label）：截断规则挂在这一层。 */
export const XhCascaderTagLabel = defineComponent({
  name: 'XhCascaderTagLabel',
  // 标签里的文字块
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    return () => h('span', ctx.api.value.getTagLabelProps(), slots.default?.())
  },
})

/**
 * 标签内容：只有文字时替它包一层 label：截断规则挂在 label 上，直接展开在 root 上的文字过长会把
 * 删除按钮挤出；作者自己写了节点则原样放行。与 XhTagRoot 同一规则。
 * 库自身填入的文字（+N，没有折叠时是空串）恒包 label，三个适配器渲染出同一棵树。
 */
function tagChildren(content: VNode[] | string | undefined): VNode[] | string | undefined {
  // 只有文字（字符串或纯文本插槽）时替它包一层 label，作者自己写了节点就原样放行
  if (typeof content === 'string')
    return [h(XhCascaderTagLabel, null, () => content)]
  return slotIsPlainText(content) ? [h(XhCascaderTagLabel, null, () => content)] : content
}

/** 一条选中路径一个标签，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从级联传下，形态按控件的面派生；触发器内纯展示，触发器外配合 XhCascaderItemDeleteTrigger 可删除。 */
export const XhCascaderTag = defineComponent({
  name: 'XhCascaderTag',
  props: {
    /** 它代表哪条选中路径：写路径的比较键，即 tags 里的 key。 */
    value: { type: String, required: true },
  },
  // 一枚选中标签：把它代表的路径键交给后代的删除钮取用
  setup(props, { slots }) {
    const ctx = useCascaderContext()
    provideCascaderTag({ value: () => props.value })
    return () => h('span', ctx.api.value.getTagProps({ value: props.value }), tagChildren(slots.default?.()))
  },
})

/** 折叠的标签合成的一个标签：同样是 tag 的 root；有插槽时使用插槽，否则显示 +N。没有折叠的标签时连接层写 hidden。 */
export const XhCascaderOverflowTag = defineComponent({
  name: 'XhCascaderOverflowTag',
  // 折叠标签合成的「+N」
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    return () => h(
      'span',
      ctx.api.value.getOverflowTagProps(),
      tagChildren(slots.default?.() ?? ctx.api.value.overflowText),
    )
  },
})

/** 标签中的删除按钮：即所在标签那份 tag 的 close-trigger（data-scope="tag"），可及名使用 translations.deleteItem；点按移除所在标签的选中路径。 */
export const XhCascaderItemDeleteTrigger = defineComponent({
  name: 'XhCascaderItemDeleteTrigger',
  // 标签里的删除按钮：身份取所在标签的路径键
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    const tag = useCascaderTagContext()
    return () => h('button', ctx.api.value.getItemDeleteTriggerProps({ value: tag.value() }), slots.default?.())
  },
})

export const XhCascaderIndicator = defineComponent({
  name: 'XhCascaderIndicator',
  // 展开箭头
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    return () => h('span', ctx.api.value.getIndicatorProps(), slots.default?.())
  },
})

export const XhCascaderClearTrigger = defineComponent({
  name: 'XhCascaderClearTrigger',
  // 清空按钮
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

export const XhCascaderPositioner = defineComponent({
  name: 'XhCascaderPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 浮层壳：经 Portal 搬到落点，并带上列区的横向自绘滚动条
  setup(props, { slots, attrs }) {
    const ctx = useCascaderContext()
    // 列区的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner。
    // 只摆横的：列多到放不下时整体横向滚动，纵向溢出归每一列自己。
    // 横条的正负按排版方向算，而组件不读计算样式，把 positioner 上那份显式交过去
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => ctx.contentRef.value,
      axes: ['horizontal'],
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

export const XhCascaderLoading = defineComponent({
  name: 'XhCascaderLoading',
  // 在途占位：setup 里就登记，让自动补的那个占位让位；卸载时注销
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    const content = useCascaderContentContext()
    const unregister = content.registerLoading()
    onBeforeUnmount(unregister)
    // 在途占位：作者没写内容时使用 Cascader 自己的翻译合同。
    return () => h(
      'div',
      ctx.api.value.getLoadingProps(),
      slots.default?.() ?? ctx.api.value.translations.loading,
    )
  },
})

/** 放在作者插槽之后挂载；隔着普通元素或业务组件的 Loading 已在 setup 阶段登记。 */
const XhCascaderAutoLoading = defineComponent({
  name: 'XhCascaderAutoLoading',
  // 自动补的在途占位：作者没写 Loading 时才渲
  setup() {
    const ctx = useCascaderContext()
    const content = useCascaderContentContext()
    return () => content.authoredLoadingCount.value > 0
      ? null
      : h('div', {
          ...ctx.api.value.getLoadingProps(),
          'data-xh-cascader-auto-loading': '',
        }, ctx.api.value.translations.loading)
  },
})

export const XhCascaderContent = defineComponent({
  name: 'XhCascaderContent',
  // 浮层内容：收起时只隐藏不卸载，并统计作者写的 Loading 数，空态与自动占位排在各列之后
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    const authoredLoadingCount = ref(0)
    // 登记一个作者写的 Loading，返回的注销函数只生效一次
    const registerLoading = (): (() => void) => {
      authoredLoadingCount.value += 1
      let active = true
      return () => {
        // 已经注销过：不再重复减
        if (!active)
          return
        active = false
        authoredLoadingCount.value -= 1
      }
    }
    provideCascaderContent({ authoredLoadingCount, registerLoading })
    // 收起时只隐藏不卸载；跨列的键盘导航也在这一层处理
    return () => {
      const api = ctx.api.value
      // 各列与搜索框挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处；空态与在途占位常挂
      const children = api.isContentMounted(ctx.visible.value) ? slots.default?.() ?? [] : []
      return h('div', {
        ...api.getContentProps(),
        // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
        // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
        hidden: !ctx.visible.value || undefined,
        style: ctx.visible.value ? undefined : { display: 'none' },
        ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
      }, [
        children,
        // 空态占位常挂在列后，露不露面归连接层；empty 插槽可换内容，缺省文案按视图取无匹配或无数据
        h(
          'div',
          api.getEmptyProps(),
          slots.empty ? slots.empty() : (api.searching ? api.translations.noMatch : api.translations.empty),
        ),
        h(XhCascaderAutoLoading),
      ])
    }
  },
})

export const XhCascaderInput = defineComponent({
  name: 'XhCascaderInput',
  // 搜索框
  setup() {
    const ctx = useCascaderContext()
    // 搜索框放在 content 顶部；没开 searchable 时连接层给 hidden
    return () => h('input', ctx.api.value.getInputProps())
  },
})

/** item 插槽的载荷：一条搜索候选。 */
export interface CascaderSearchListItemSlotProps {
  result: CascaderSearchResult
}

export const XhCascaderSearchList = defineComponent({
  name: 'XhCascaderSearchList',
  slots: Object as SlotsType<{
    item?: (props: CascaderSearchListItemSlotProps) => VNode[]
  }>,
  // 根是片段（列表节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列表节点上
  inheritAttrs: false,
  // 搜索结果列表：整组候选自动铺，条子贴在列表上
  setup(_, { slots, attrs }) {
    const ctx = useCascaderContext()
    const searchListRef = ref<HTMLElement | null>(null)
    // 候选列表自己竖滚，条子贴在它的盒子上、紧跟在它后面（与列同一形态：浮层 4px 档）
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => searchListRef.value,
      anchor: 'layer',
      props: () => ({ dir: (ctx.api.value.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
    })
    // 候选换代、列表显隐都会挪动它在壳内的位置：每次更新后重量一次偏移盒
    onUpdated(() => bars.measure())
    // 候选整组自动铺：整条路径连缀成一行；item 插槽可换内容
    return () => [
      h('div', {
        ...mergeProps(ctx.api.value.getSearchListProps(), attrs),
        ref: (el: unknown) => { searchListRef.value = el as HTMLElement },
      }, ctx.api.value.searchResults.map(result =>
        h(
          'div',
          { ...ctx.api.value.getSearchItemProps({ path: result.path }), key: result.key },
          slots.item ? slots.item({ result }) : result.labels.join(' / '),
        ),
      )),
      ...bars.render(),
    ]
  },
})

/**
 * 懒分支那一列里的三块状态：在途、失败提示与重试钮。只在这一列属于懒分支时铺，露哪一块归连接层；
 * 文案走 translations.loading / branchError / retry。
 */
function renderBranchFeedback(ctx: CascaderContext, level: number): VNode[] {
  const api = ctx.api.value
  // 这一列不属于懒分支：不铺三块状态
  if (api.columnLoadState(level) == null)
    return []
  return [
    h('div', { ...api.getBranchLoadingProps({ level }), key: 'branch-loading' }, api.translations.loading),
    h('div', { ...api.getBranchErrorProps({ level }), key: 'branch-error' }, api.translations.branchError),
    h('button', { ...api.getBranchRetryTriggerProps({ level }), key: 'branch-retry-trigger' }, api.translations.retry),
  ]
}

export const XhCascaderColumn = defineComponent({
  name: 'XhCascaderColumn',
  props: {
    // 层号，兼收字符串以支持模板里写 level="0"
    level: { type: [Number, String] as PropType<number | string>, required: true },
  },
  // 根是片段（列节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列节点上
  inheritAttrs: false,
  // 一列：展开路径变短时本列收起，列尾按需铺懒分支的三块状态
  setup(props, { slots, attrs }) {
    const ctx = useCascaderContext()
    const columnRef = ref<HTMLElement | null>(null)
    // 每列自己竖滚：条子贴在本列的盒子上、紧跟在它后面；content 那条横的归浮层壳
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => columnRef.value,
      anchor: 'layer',
      props: () => ({ dir: (ctx.api.value.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
    })
    // 展开路径一变，左边的列换内容、本列在壳内的位置跟着挪：每次更新后重量一次偏移盒
    onUpdated(() => bars.measure())
    // 展开路径变短时本列收起，节点常挂不卸载
    return () => [
      h(
        'div',
        {
          ...mergeProps(ctx.api.value.getColumnProps({ level: Number(props.level) }), attrs),
          ref: (el: unknown) => { columnRef.value = el as HTMLElement },
        },
        [...(slots.default?.() ?? []), ...renderBranchFeedback(ctx, Number(props.level))],
      ),
      ...bars.render(),
    ]
  },
})

export const XhCascaderGroup = defineComponent({
  name: 'XhCascaderGroup',
  props: {
    value: { type: String, required: true },
  },
  // 分组容器：身份由 value 给，并下发给组内的标题
  setup(props, { slots }) {
    const ctx = useCascaderContext()
    const group = computed<CascaderGroupProps>(() => ({ value: props.value }))
    provideCascaderGroup({ group })
    // 分组容器：写在列里，条目照常挂在它下面
    return () => h('div', ctx.api.value.getGroupProps(group.value), slots.default?.())
  },
})

export const XhCascaderGroupLabel = defineComponent({
  name: 'XhCascaderGroupLabel',
  // 分组标题
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    const { group } = useCascaderGroupContext()
    return () => h('span', ctx.api.value.getGroupLabelProps(group.value), slots.default?.())
  },
})

export const XhCascaderItem = defineComponent({
  name: 'XhCascaderItem',
  props: {
    value: { type: String, required: true },
  },
  // 条目：身份由 value 给，并在 value 变化与卸载时校正焦点锚点
  setup(props, { slots }) {
    const ctx = useCascaderContext()
    const item = computed<CascaderItemProps>(() => ({ value: props.value }))
    provideCascaderItem({ item })
    const el = ref<HTMLElement | null>(null)
    reportItemFocus(ctx, el, () => props.value)
    return () => h(
      'div',
      { ...ctx.api.value.getItemProps(item.value), ref: el },
      slots.default?.(),
    )
  },
})

export const XhCascaderItemText = defineComponent({
  name: 'XhCascaderItemText',
  // 条目文字
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    const { item } = useCascaderItemContext()
    return () => h('span', ctx.api.value.getItemTextProps(item.value), slots.default?.())
  },
})

/** 条目的第 2 行副文本，跨文字槽、走 muted 档 */
export const XhCascaderItemDescription = defineComponent({
  name: 'XhCascaderItemDescription',
  // 条目的第二行副文本
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    const { item } = useCascaderItemContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(item.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标） */
export const XhCascaderItemSuffix = defineComponent({
  name: 'XhCascaderItemSuffix',
  // 条目行尾的作者内容
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    const { item } = useCascaderItemContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(item.value), slots.default?.())
  },
})

export const XhCascaderItemIndicator = defineComponent({
  name: 'XhCascaderItemIndicator',
  // 条目的选中标记；多选下是行首勾选框
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    const { item } = useCascaderItemContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(item.value), slots.default?.())
  },
})

export const XhCascaderFooter = defineComponent({
  name: 'XhCascaderFooter',
  // 浮层底部的操作区
  setup(_, { slots }) {
    const ctx = useCascaderContext()
    // 浮层底部的操作区：写在 content 里、与列并列，横跨全部列；
    // 列表框语义在每一列上，放在这里的按钮既不进列的拥有关系，也走不到方向键
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件；委派部件按「组件名/部件名」查。 */
const CASCADER_PARTS = {
  'label': XhCascaderLabel,
  'control': XhCascaderControl,
  'trigger': XhCascaderTrigger,
  'value-text': XhCascaderValueText,
  'tag-list': XhCascaderTagList,
  'indicator': XhCascaderIndicator,
  'clear-trigger': XhCascaderClearTrigger,
  'positioner': XhCascaderPositioner,
  'content': XhCascaderContent,
  'input': XhCascaderInput,
  'search-list': XhCascaderSearchList,
  'column': XhCascaderColumn,
  'item': XhCascaderItem,
  'item-text': XhCascaderItemText,
  'item-description': XhCascaderItemDescription,
  'item-indicator': XhCascaderItemIndicator,
  'tag/tag': XhCascaderTag,
  'tag/overflow-tag': XhCascaderOverflowTag,
}

/** 浮层自己铺空态与在途，候选列表自己铺每条候选，列自己铺懒分支的三块状态：铺结构时去掉这些格子。 */
const SELF_ASSEMBLED: ReadonlySet<string> = new Set(['empty', 'loading', 'search-item', 'branch-loading', 'branch-error', 'branch-retry-trigger'])

/** 递归去掉由组件自己装配的格子（空态、在途、候选与懒分支状态）；纯文字节点没有 part，原样保留。 */
function withoutSelfAssembled(nodes: readonly StructureChild[]): StructureChild[] {
  return nodes.flatMap((node): StructureChild[] => {
    // 纯文字节点没有 part，原样保留
    if (!('part' in node))
      return [node]
    // 浮层或列自己会铺这个格子：这里去掉，免得铺两遍
    if (SELF_ASSEMBLED.has(node.part))
      return []
    return [node.children ? { ...node, children: withoutSelfAssembled(node.children) } : node]
  })
}

/**
 * 未写默认插槽时铺开的整套结构：照 headless 的 cascaderStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。标题由 label 插槽接管；表单影子仍由根按选中路径装配在后面。
 */
function renderDefaultStructure(api: CascaderApi, options: { label?: string, clearable?: boolean, searchable?: boolean }, labelSlot?: () => VNode[]): VNode[] {
  const nodes = cascaderStructure(api, { ...options, slotted: name => name === 'label' && labelSlot != null })
  return renderStructure(withoutSelfAssembled(nodes), CASCADER_PARTS, node => (node.slot ? labelSlot?.() : undefined))
}

// 各组件接受的 props，与 React 同名
export type XhCascaderClearTriggerProps = PropsOf<typeof XhCascaderClearTrigger>
export type XhCascaderColumnProps = PropsOf<typeof XhCascaderColumn>
export type XhCascaderContentProps = PropsOf<typeof XhCascaderContent>
export type XhCascaderControlProps = PropsOf<typeof XhCascaderControl>
export type XhCascaderFooterProps = PropsOf<typeof XhCascaderFooter>
export type XhCascaderGroupProps = PropsOf<typeof XhCascaderGroup>
export type XhCascaderGroupLabelProps = PropsOf<typeof XhCascaderGroupLabel>
export type XhCascaderIndicatorProps = PropsOf<typeof XhCascaderIndicator>
export type XhCascaderInputProps = PropsOf<typeof XhCascaderInput>
export type XhCascaderItemProps = PropsOf<typeof XhCascaderItem>
export type XhCascaderItemDeleteTriggerProps = PropsOf<typeof XhCascaderItemDeleteTrigger>
export type XhCascaderItemDescriptionProps = PropsOf<typeof XhCascaderItemDescription>
export type XhCascaderItemIndicatorProps = PropsOf<typeof XhCascaderItemIndicator>
export type XhCascaderItemSuffixProps = PropsOf<typeof XhCascaderItemSuffix>
export type XhCascaderItemTextProps = PropsOf<typeof XhCascaderItemText>
export type XhCascaderLabelProps = PropsOf<typeof XhCascaderLabel>
export type XhCascaderLoadingProps = PropsOf<typeof XhCascaderLoading>
export type XhCascaderOverflowTagProps = PropsOf<typeof XhCascaderOverflowTag>
export type XhCascaderPositionerProps = PropsOf<typeof XhCascaderPositioner>
export type XhCascaderRootProps = PropsOf<typeof XhCascaderRoot>
export type XhCascaderSearchListProps = PropsOf<typeof XhCascaderSearchList>
export type XhCascaderTagProps = PropsOf<typeof XhCascaderTag>
export type XhCascaderTagLabelProps = PropsOf<typeof XhCascaderTagLabel>
export type XhCascaderTagListProps = PropsOf<typeof XhCascaderTagList>
export type XhCascaderTriggerProps = PropsOf<typeof XhCascaderTrigger>
export type XhCascaderValueTextProps = PropsOf<typeof XhCascaderValueText>
