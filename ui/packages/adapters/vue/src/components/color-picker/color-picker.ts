/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Size } from '@xihan-ui/core'
import type { ColorFormat } from '@xihan-ui/core/color'
import type {
  ColorPickerApi,
  ColorPickerInputChannel,
  ColorPickerSchema,
  ColorPickerTranslations,
  StructureChild,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { colorPickerStructure, colorPickerToInputChannel } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { slotIsPlainText } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { XhColorSliderControl, XhColorSliderThumb, XhColorSliderTrack } from '../color-slider/color-slider'
import { provideColorSlider } from '../color-slider/context'
import { XhColorSwatchPickerItem } from '../color-swatch-picker/color-swatch-picker'
import { provideColorSwatchPicker } from '../color-swatch-picker/context'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { provideColorPicker, provideColorPickerTag, useColorPickerContext, useColorPickerTagContext } from './context'
import { useColorPicker } from './use-color-picker'

type ColorPickerProps = ColorPickerSchema['props']

/** 默认插槽的载荷：展开态、当前颜色的各种表示、预设色板、屏幕取色状态，以及修改展开与修改值两个动作。 */
export type ColorPickerRootSlotProps = Pick<
  ColorPickerApi,
  'open' | 'value' | 'color' | 'canAdd' | 'rgba' | 'hsva' | 'swatches' | 'recentColors' | 'picking' | 'eyeDropperSupported' | 'errors' | 'setOpen' | 'setValue' | 'add' | 'clearError' | 'clearRecentColors'
>

export const XhColorPickerRoot = defineComponent({
  name: 'XhColorPickerRoot',
  // 缺省值由 connect 与机器给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 标题文字。不写默认插槽时铺 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    /** 选中的颜色，值串数组；单选可写裸串。 */
    value: { type: [String, Array] as PropType<string | string[]> },
    defaultValue: { type: [String, Array] as PropType<string | string[]> },
    /** 选择模式，默认 single；multiple 时工作色是草稿、按「添加」收进值，色块点一下切换，输入行里排成标签。 */
    multiple: { type: Boolean, default: undefined },
    /** multiple 下最多选几个颜色。 */
    maxSelected: { type: Number },
    /** 多选时输入行最多摆几枚标签，其余折进 +N 那一枚；默认 3。 */
    maxTagCount: { type: Number },
    format: { type: String as PropType<ColorFormat> },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    /** 清空能力，缺省开启；写 false 时不铺清空按钮，setValue([]) 照旧能清回未选。 */
    clearable: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    alpha: Boolean,
    swatches: { type: Array as PropType<string[]> },
    inline: Boolean,
    // 缺席值 undefined 表示非受控
    recentColors: { type: Array as PropType<string[]> },
    defaultRecentColors: { type: Array as PropType<string[]> },
    maxRecentColors: { type: Number },
    name: { type: String },
    /** 单选未选（值为空数组）时值文字显示的提示；缺省取 translations.placeholder。 */
    placeholder: { type: String },
    size: { type: String as PropType<Size> },
    variant: { type: String as PropType<ControlVariant> },
    dir: { type: String as PropType<Direction> },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 第一次展开时才挂载 content 里的面板（色域、滑块、通道输入与色板），默认 false；inline 时不起作用。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的面板，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<Partial<ColorPickerTranslations>> },
  },
  // *-change 携带 details 对象，update:* 携带裸值
  emits: {
    'value-change': (_details: PayloadOf<ColorPickerProps, 'onValueChange'>) => true,
    'open-change': (_details: PayloadOf<ColorPickerProps, 'onOpenChange'>) => true,
    'color-error': (_details: PayloadOf<ColorPickerProps, 'onColorError'>) => true,
    'update:value': (_value: PayloadOf<ColorPickerProps, 'onValueChange'>['value']) => true,
    'update:open': (_open: PayloadOf<ColorPickerProps, 'onOpenChange'>['open']) => true,
    'recent-colors-change': (_details: PayloadOf<ColorPickerProps, 'onRecentColorsChange'>) => true,
    'update:recentColors': (_recentColors: PayloadOf<ColorPickerProps, 'onRecentColorsChange'>['recentColors']) => true,
    // 用户按清空钮清掉了值：先发值变化，再发它
    'clear': () => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ColorPickerRootSlotProps) => VNode[]
    label?: () => VNode[]
  }>,
  // 先把机器回调转成 emit，建好取色器并下发上下文；渲染时有默认插槽就交给作者铺，没有则铺标准结构
  setup(props, { slots, emit }) {
    const notifyValue: ColorPickerProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyOpen: ColorPickerProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    const notifyColorError: ColorPickerProps['onColorError'] = details => emit('color-error', details)
    const notifyRecent: ColorPickerProps['onRecentColorsChange'] = (details) => {
      emit('recent-colors-change', details)
      emit('update:recentColors', details.recentColors)
    }
    useFieldsetDisabled()
    const ctx = useColorPicker(withXhConfig('color-picker', useFormControlProps(props)) as ColorPickerProps, {
      onValueChange: notifyValue,
      onOpenChange: notifyOpen,
      onColorError: notifyColorError,
      onRecentColorsChange: notifyRecent,
      onClear: () => emit('clear'),
    })
    provideColorPicker(ctx)
    return () => {
      const api = ctx.api.value
      return h('div', api.getRootProps(), slots.default
        ? slots.default({
            open: api.open,
            value: api.value,
            color: api.color,
            canAdd: api.canAdd,
            rgba: api.rgba,
            hsva: api.hsva,
            swatches: api.swatches,
            recentColors: api.recentColors,
            picking: api.picking,
            eyeDropperSupported: api.eyeDropperSupported,
            errors: api.errors,
            setOpen: api.setOpen,
            setValue: api.setValue,
            add: api.add,
            clearError: api.clearError,
            clearRecentColors: api.clearRecentColors,
          })
        : renderDefaultStructure(api, props.label, props.name !== undefined, slots.label))
    }
  },
})

export const XhColorPickerLabel = defineComponent({
  name: 'XhColorPickerLabel',
  // 标题：渲出来才登记，可聚焦部件的 aria-labelledby 才会指向它
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhColorPickerControl = defineComponent({
  name: 'XhColorPickerControl',
  // 盒：描边、底色与聚焦环所在的容器
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    // 描边、底色与聚焦环所在的那一层，触发按钮与尾部动作钮在里面并排
    return () => h('div', ctx.api.value.getControlProps(), slots.default?.())
  },
})

export const XhColorPickerTrigger = defineComponent({
  name: 'XhColorPickerTrigger',
  // 触发钮：同时是浮层的定位锚点
  setup(_, { slots }) {
    // 放进字段时字段的说明与错误文案接到触发钮上；按钮不收 aria-required / aria-readonly，只取描述链，
    // aria-invalid 由组件自己按字段状态投影
    const fieldWiring = useFieldGroupWiring()
    // 字段的标签并进名字链，排在当前值前面
    const fieldLabel = useFieldLabelWiring()
    const ctx = useColorPickerContext()
    // 原生 button，激活交给平台；同时是浮层的定位锚点
    return () => h('button', {
      ...fieldLabel.value({ ...fieldWiring.value, ...ctx.api.value.getTriggerProps() }),
      ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhColorPickerClearTrigger = defineComponent({
  name: 'XhColorPickerClearTrigger',
  // 清空钮：触发钮的兄弟节点
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    // 触发钮的兄弟节点：单选有值时才显示，按下清回未选
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

export const XhColorPickerValueText = defineComponent({
  name: 'XhColorPickerValueText',
  // 当前值文字：有插槽用插槽，否则显示工作色
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    // 有插槽用插槽，否则显示工作色的值串；单选未选时是占位提示
    return () => h(
      'span',
      ctx.api.value.getValueTextProps(),
      slots.default?.() ?? ctx.api.value.valueText,
    )
  },
})

export const XhColorPickerSwatch = defineComponent({
  name: 'XhColorPickerSwatch',
  // 触发钮里的当前色块，只投影当前颜色
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    return () => h('span', ctx.api.value.getSwatchProps(), slots.default?.())
  },
})

export const XhColorPickerPositioner = defineComponent({
  name: 'XhColorPickerPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 定位层：搬到 portal 落点，并配上面板的自绘滚动条
  setup(props, { slots, attrs }) {
    const ctx = useColorPickerContext()
    // 面板的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner；条子走浮层 4px 档
    const bars = useOverlayScrollbars({ present: () => ctx.visible.value, scrollable: () => ctx.contentRef.value, props: { size: 'sm' } })
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.triggerRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

export const XhColorPickerContent = defineComponent({
  name: 'XhColorPickerContent',
  // 浮层内容：节点常驻，收起跟着退场闸门走，里面的面板挂不挂由 headless 判定
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
      // content 节点常驻；里面的面板挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处
    }, ctx.api.value.isContentMounted(ctx.visible.value) ? slots.default?.() : undefined)
  },
})

export const XhColorPickerSaturationArea = defineComponent({
  name: 'XhColorPickerSaturationArea',
  // 取色区：节点交给机器
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    // 区域节点交给机器，矩形在指针事件里现量
    return () => h('div', {
      ...ctx.api.value.getSaturationAreaProps(),
      ref: (el: unknown) => { ctx.areaRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhColorPickerAreaThumb = defineComponent({
  name: 'XhColorPickerAreaThumb',
  // 取色区的拇指：节点交给机器，展开时焦点落在它上面
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    // 拇指节点交给机器：展开时焦点落在它上面
    return () => h('div', {
      ...ctx.api.value.getAreaThumbProps(),
      ref: (el: unknown) => { ctx.areaThumbRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

/**
 * 色相滑块的挂载点，同时充当该滑块的根节点：其中放置的是 XhColorSlider* 普通部件
 * （control / track / thumb / label / value-text），DOM 带 data-scope="color-slider"。
 * 未写默认插槽时铺开最简结构：一条轨道加一个拇指。
 */
export const XhColorPickerHueSlider = defineComponent({
  name: 'XhColorPickerHueSlider',
  // 色相滑块的挂载点：下发滑块上下文，没写插槽就铺最简结构
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    provideColorSlider(ctx.hueSlider)
    return () => h('div', ctx.api.value.getHueSliderProps(), slots.default?.() ?? renderSliderTree())
  },
})

/** 透明度滑块的挂载点，同上；alpha 关闭时整条禁用。 */
export const XhColorPickerAlphaSlider = defineComponent({
  name: 'XhColorPickerAlphaSlider',
  // 透明度滑块的挂载点：下发滑块上下文，没写插槽就铺最简结构
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    provideColorSlider(ctx.alphaSlider)
    return () => h('div', ctx.api.value.getAlphaSliderProps(), slots.default?.() ?? renderSliderTree())
  },
})

/** 未写默认插槽时的滑块内部：control 中一条 track 与一个 thumb，与手写部件产出的 DOM 一致。 */
function renderSliderTree(): VNode[] {
  return [h(XhColorSliderControl, null, () => [h(XhColorSliderTrack), h(XhColorSliderThumb)])]
}

export const XhColorPickerChannelInput = defineComponent({
  name: 'XhColorPickerChannelInput',
  props: {
    /** 该输入框编辑的通道：hex 是整串，r/g/b 是分量，a 是透明度百分数；默认或无法识别时按 hex 处理。 */
    channel: { type: String as PropType<ColorPickerInputChannel> },
  },
  // 数值输入框：按 channel 属性编辑 hex / 分量 / 透明度
  setup(props) {
    const ctx = useColorPickerContext()
    const channel = computed(() => colorPickerToInputChannel(props.channel))
    // 通道身份由本部件自己声明，不必嵌在通道滑杆内
    return () => h('input', ctx.api.value.getChannelInputProps({ channel: channel.value }))
  },
})

export const XhColorPickerEyeDropperTrigger = defineComponent({
  name: 'XhColorPickerEyeDropperTrigger',
  // 屏幕取色按钮：属性与点击都由 connect 给
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    return () => h('button', ctx.api.value.getEyeDropperTriggerProps(), slots.default?.())
  },
})

/**
 * 预设色板的挂载点，同时充当色板的根节点（role=radiogroup、方向键与 roving tabindex 都在它上面）：
 * 其中放置的是 XhColorSwatchPickerItem，DOM 带 data-scope="color-swatch-picker"。
 * 未写默认插槽时按 swatches 自动铺开格子。
 */
export const XhColorPickerSwatchPicker = defineComponent({
  name: 'XhColorPickerSwatchPicker',
  // 预设色板的挂载点：下发色板上下文，没写插槽就按 swatches 铺格子
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    provideColorSwatchPicker(ctx.swatchPicker)
    return () => h(
      'div',
      ctx.api.value.getSwatchPickerProps(),
      slots.default?.() ?? ctx.api.value.swatchPicker.swatches.map(node => h(XhColorSwatchPickerItem, { key: node.value, value: node.value })),
    )
  },
})

/**
 * 最近使用色的挂载点，与预设色板同一套：其中放置的是 XhColorSwatchPickerItem。
 * 未写默认插槽时按 recentColors 自动铺开格子；还没有最近使用色时挂载点收起。
 */
export const XhColorPickerRecentSwatchPicker = defineComponent({
  name: 'XhColorPickerRecentSwatchPicker',
  // 最近使用色的挂载点：下发色板上下文，没写插槽就按最近使用色铺格子
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    provideColorSwatchPicker(ctx.recentSwatchPicker)
    return () => h(
      'div',
      ctx.api.value.getRecentSwatchPickerProps(),
      slots.default?.() ?? ctx.api.value.recentSwatchPicker.swatches.map(node => h(XhColorSwatchPickerItem, { key: node.value, value: node.value })),
    )
  },
})

/** 标签文字所在的块（tag 的 label）。 */
export const XhColorPickerTagLabel = defineComponent({
  name: 'XhColorPickerTagLabel',
  // 标签文字块
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    return () => h('span', ctx.api.value.getTagLabelProps(), slots.default?.())
  },
})

/** 标签内容：只有文字时替它包一层 label；作者自己写了节点则原样放行。库自身填入的文字（+N）恒包 label。 */
function tagChildren(content: VNode[] | string | undefined): VNode[] | string | undefined {
  // 传进来的是纯字符串（如库自己填的 +N）：包一层 label
  if (typeof content === 'string')
    return [h(XhColorPickerTagLabel, null, () => content)]
  // 作者只写了文字则替它包一层 label，写了节点就原样放行
  return slotIsPlainText(content) ? [h(XhColorPickerTagLabel, null, () => content)] : content
}

/** 标签中的删除按钮：即所在标签那份 tag 的 close-trigger，可及名使用 translations.deleteItem；点按摘掉所在标签的颜色，焦点不动。 */
export const XhColorPickerItemDeleteTrigger = defineComponent({
  name: 'XhColorPickerItemDeleteTrigger',
  // 标签里的删除钮：身份取所在标签的值
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    const tag = useColorPickerTagContext()
    return () => h('button', ctx.api.value.getItemDeleteTriggerProps({ value: tag.value() }), slots.default?.())
  },
})

/** 多选时一个选中颜色一个标签，即库内 tag 的 root（data-scope="tag"），标签前由皮肤画一个色点。 */
export const XhColorPickerTag = defineComponent({
  name: 'XhColorPickerTag',
  props: {
    /** 它代表哪个选中颜色。 */
    value: { type: String, required: true },
  },
  // 标签：下发所代表的颜色，只有文字时包一层 label
  setup(props, { slots }) {
    const ctx = useColorPickerContext()
    provideColorPickerTag({ value: () => props.value })
    return () => h('span', ctx.api.value.getTagProps({ value: props.value }), tagChildren(slots.default?.()))
  },
})

/** 折叠的标签合成的一个标签：有插槽时使用插槽，否则显示 +N。没有折叠的标签时连接层写 hidden。 */
export const XhColorPickerOverflowTag = defineComponent({
  name: 'XhColorPickerOverflowTag',
  // 折叠标签：有插槽用插槽，否则显示 +N
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    return () => h(
      'span',
      ctx.api.value.getOverflowTagProps(),
      tagChildren(slots.default?.() ?? ctx.api.value.overflowText),
    )
  },
})

/**
 * 标签行：多选时放在盒里、触发钮之前；单选时连接层给 hidden。
 * 不写插槽即按 tags 铺出带删除钮的标签与 +N 那一枚，写了插槽由作者自己铺。
 */
export const XhColorPickerTagList = defineComponent({
  name: 'XhColorPickerTagList',
  // 标签行：没写插槽就按 tags 铺出带删除钮的标签与 +N
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    return () => h('span', ctx.api.value.getTagListProps(), slots.default
      ? slots.default()
      : [
          ...ctx.api.value.tags.map(tag => h(XhColorPickerTag, { key: tag.value, value: tag.value }, () => [
            h(XhColorPickerTagLabel, null, () => tag.label),
            h(XhColorPickerItemDeleteTrigger),
          ])),
          h(XhColorPickerOverflowTag),
        ])
  },
})

/** 「添加」：多选时把工作色收进值，浮层不收；单选时连接层给 hidden。文字由作者写。 */
export const XhColorPickerConfirmTrigger = defineComponent({
  name: 'XhColorPickerConfirmTrigger',
  // 「添加」按钮：多选时把工作色收进选中值
  setup(_, { slots }) {
    const ctx = useColorPickerContext()
    return () => h('button', ctx.api.value.getConfirmTriggerProps(), slots.default?.())
  },
})

export const XhColorPickerHiddenInput = defineComponent({
  name: 'XhColorPickerHiddenInput',
  // 表单影子输入
  setup() {
    const ctx = useColorPickerContext()
    // 多选时一个选中值一份同名输入，表单按原生多值收；单选仍是一份
    return () => ctx.api.value.multiple
      ? ctx.api.value.value.map(value => h('input', { key: value, ...ctx.api.value.getHiddenInputProps({ value }) }))
      : h('input', ctx.api.value.getHiddenInputProps())
  },
})

/** 标准结构里各部件对应的组件；委派部件按「组件名/部件名」查，色板的每一格自己铺表单影子、色块与选中标记。 */
const COLOR_PICKER_PARTS = {
  'label': XhColorPickerLabel,
  'control': XhColorPickerControl,
  'tag-list': XhColorPickerTagList,
  'trigger': XhColorPickerTrigger,
  'clear-trigger': XhColorPickerClearTrigger,
  'value-text': XhColorPickerValueText,
  'swatch': XhColorPickerSwatch,
  'positioner': XhColorPickerPositioner,
  'content': XhColorPickerContent,
  'saturation-area': XhColorPickerSaturationArea,
  'area-thumb': XhColorPickerAreaThumb,
  'hue-slider': XhColorPickerHueSlider,
  'alpha-slider': XhColorPickerAlphaSlider,
  'channel-input': XhColorPickerChannelInput,
  'swatch-picker': XhColorPickerSwatchPicker,
  'recent-swatch-picker': XhColorPickerRecentSwatchPicker,
  'confirm-trigger': XhColorPickerConfirmTrigger,
  'hidden-input': XhColorPickerHiddenInput,
  'color-slider/control': XhColorSliderControl,
  'color-slider/track': XhColorSliderTrack,
  'color-slider/thumb': XhColorSliderThumb,
  'color-swatch-picker/item': XhColorSwatchPickerItem,
  'tag/tag': XhColorPickerTag,
  'tag/tag-label': XhColorPickerTagLabel,
  'tag/item-delete-trigger': XhColorPickerItemDeleteTrigger,
  'tag/overflow-tag': XhColorPickerOverflowTag,
}

/** 色板的每一格自己铺表单影子、色块与选中标记，铺结构时去掉这几格。 */
function withoutSelfAssembled(nodes: readonly StructureChild[]): StructureChild[] {
  return nodes.map((node): StructureChild => {
    // 不是带部件名的结构节点，或没有子节点：原样保留
    if (!('part' in node) || !node.children)
      return node
    // 色板的每一格自己铺表单影子、色块与选中标记：这一格的子节点清空
    if (node.component === 'color-swatch-picker' && node.part === 'item')
      return { ...node, children: [] }
    return { ...node, children: withoutSelfAssembled(node.children) }
  })
}

/**
 * 未写默认插槽时铺开的整套结构：照 headless 的 colorPickerStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。标题由 label 插槽接管。
 */
function renderDefaultStructure(api: ColorPickerApi, label: string | undefined, hiddenInput: boolean, labelSlot?: () => VNode[]): VNode[] {
  const nodes = colorPickerStructure(api, { label, hiddenInput, slotted: name => name === 'label' && labelSlot != null })
  return renderStructure(withoutSelfAssembled(nodes), COLOR_PICKER_PARTS, node => (node.slot ? labelSlot?.() : undefined))
}

// 各组件接受的 props，与 React 同名
export type XhColorPickerAlphaSliderProps = PropsOf<typeof XhColorPickerAlphaSlider>
export type XhColorPickerAreaThumbProps = PropsOf<typeof XhColorPickerAreaThumb>
export type XhColorPickerChannelInputProps = PropsOf<typeof XhColorPickerChannelInput>
export type XhColorPickerClearTriggerProps = PropsOf<typeof XhColorPickerClearTrigger>
export type XhColorPickerConfirmTriggerProps = PropsOf<typeof XhColorPickerConfirmTrigger>
export type XhColorPickerContentProps = PropsOf<typeof XhColorPickerContent>
export type XhColorPickerControlProps = PropsOf<typeof XhColorPickerControl>
export type XhColorPickerEyeDropperTriggerProps = PropsOf<typeof XhColorPickerEyeDropperTrigger>
export type XhColorPickerHiddenInputProps = PropsOf<typeof XhColorPickerHiddenInput>
export type XhColorPickerHueSliderProps = PropsOf<typeof XhColorPickerHueSlider>
export type XhColorPickerItemDeleteTriggerProps = PropsOf<typeof XhColorPickerItemDeleteTrigger>
export type XhColorPickerLabelProps = PropsOf<typeof XhColorPickerLabel>
export type XhColorPickerOverflowTagProps = PropsOf<typeof XhColorPickerOverflowTag>
export type XhColorPickerPositionerProps = PropsOf<typeof XhColorPickerPositioner>
export type XhColorPickerRecentSwatchPickerProps = PropsOf<typeof XhColorPickerRecentSwatchPicker>
export type XhColorPickerRootProps = PropsOf<typeof XhColorPickerRoot>
export type XhColorPickerSaturationAreaProps = PropsOf<typeof XhColorPickerSaturationArea>
export type XhColorPickerSwatchProps = PropsOf<typeof XhColorPickerSwatch>
export type XhColorPickerSwatchPickerProps = PropsOf<typeof XhColorPickerSwatchPicker>
export type XhColorPickerTagProps = PropsOf<typeof XhColorPickerTag>
export type XhColorPickerTagLabelProps = PropsOf<typeof XhColorPickerTagLabel>
export type XhColorPickerTagListProps = PropsOf<typeof XhColorPickerTagList>
export type XhColorPickerTriggerProps = PropsOf<typeof XhColorPickerTrigger>
export type XhColorPickerValueTextProps = PropsOf<typeof XhColorPickerValueText>
