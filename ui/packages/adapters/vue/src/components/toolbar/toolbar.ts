/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, IconRecord, Orientation, Size } from '@xihan-ui/core'
import type { ToolbarApi, ToolbarSchema, ToolbarTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { toolbarOverflowMenuProps } from '@xihan-ui/headless'
import { defineComponent, h, onBeforeUnmount, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { mergePartProps } from '../../runtime/merge-props'
import { XhMenuRoot } from '../menu/menu'
import { provideToolbar, useToolbarContext } from './context'
import { useToolbar } from './use-toolbar'

type ToolbarProps = ToolbarSchema['props']

/** 默认插槽的载荷：焦点锚点、生效的主轴与整条工具条的禁用态。 */
export type ToolbarRootSlotProps = Pick<ToolbarApi, 'focusedValue' | 'orientation' | 'disabled'>

export const XhToolbarRoot = defineComponent({
  name: 'XhToolbarRoot',
  // 缺省值由 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    orientation: { type: String as PropType<Orientation> },
    dir: { type: String as PropType<Direction> },
    loop: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    variant: { type: String as PropType<ControlVariant> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<ToolbarTranslations>> },
    itemIcons: { type: Object as PropType<Readonly<Record<string, IconRecord>>> },
  },
  slots: Object as SlotsType<{
    default?: (props: ToolbarRootSlotProps) => VNode[]
  }>,
  // 无对外事件，条目的点击与切换由条目自行派发
  setup(props, { slots }) {
    useFieldsetDisabled()
    const ctx = useToolbar(withXhConfig('toolbar', props) as ToolbarProps)
    provideToolbar(ctx)
    return () => h('div', {
      ...ctx.api.value.getRootProps(),
      ref: (el: unknown) => { ctx.rootRef.value = el as HTMLElement | null },
    }, slots.default?.({
      focusedValue: ctx.api.value.focusedValue,
      orientation: ctx.api.value.orientation,
      disabled: ctx.api.value.disabled,
    }))
  },
})

export const XhToolbarGroup = defineComponent({
  name: 'XhToolbarGroup',
  // 渲染分组容器
  setup(_, { slots }) {
    const ctx = useToolbarContext()
    return () => h('div', ctx.api.value.getGroupProps(), slots.default?.())
  },
})

export const XhToolbarSeparator = defineComponent({
  name: 'XhToolbarSeparator',
  // 渲染分隔线
  setup() {
    const ctx = useToolbarContext()
    // 分隔线不渲染内容
    return () => h('div', ctx.api.value.getSeparatorProps())
  },
})

export const XhToolbarItem = defineComponent({
  name: 'XhToolbarItem',
  props: {
    value: { type: String, required: true },
    disabled: Boolean,
    /** 只放图标、没有看得见的文字：按方钮画，宽等于高；名字由 aria-label 给。 */
    iconOnly: Boolean,
    /** 条目渲染为哪个标签，默认 button；不自动补 type="button"，表单内需自行声明。 */
    as: { type: String, default: 'button' },
  },
  // 条目：接条目属性与节点引用；value 变化时重报焦点锚点，卸载时上报失焦，最后按 as 渲染标签
  setup(props, { slots }) {
    const ctx = useToolbarContext()
    // 本条目持有焦点时，value 变更重报焦点条目，卸载时上报工具条失焦
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      // value 没变：不用重报
      if (next === prev)
        return
      const { service } = ctx
      // 机器已停机：不再送事件
      if (service.getStatus() !== 'Started')
        return
      // 只有本条目正持有焦点才按新值重报锚点
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.FOCUS', value: next })
    })
    onBeforeUnmount(() => {
      const { service } = ctx
      // 整组一起卸载时根部件先停机，此刻送事件会在 dev 下抛
      if (service.getStatus() !== 'Started')
        return
      // 按「本节点当下正持有焦点」判定，不按 value 比对
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'TOOLBAR.BLUR' })
    })
    return () => h(
      props.as,
      { ...ctx.api.value.getItemProps({ value: props.value, disabled: props.disabled, iconOnly: props.iconOnly }), ref: itemEl },
      slots.default?.(),
    )
  },
})

/**
 * 行尾的「更多」钮：放不下的条目按次序收进它弹出的菜单，全部放得下时它收着。
 * 放在 root 的最后。它同时是一张 Menu 的触发器——菜单的条目、勾选态与落位都由工具条的机器现给
 * （toolbarOverflowMenuProps），钮按 asChild 接菜单的开合接线，自己的解剖与工具条的处理器不让位。
 * 不写内容时由皮肤画一枚横排三点。
 */
export const XhToolbarOverflowTrigger = defineComponent({
  name: 'XhToolbarOverflowTrigger',
  // 直通属性合到钮上，而不是落到菜单的根组件上
  inheritAttrs: false,
  // 更多钮：作为 Menu 的触发器渲染，菜单内容由工具条机器现给，钮自己的属性与直通属性合并
  setup(_, { slots, attrs }) {
    const ctx = useToolbarContext()
    return () => h(XhMenuRoot, { ...toolbarOverflowMenuProps(ctx.service), triggerAsChild: true }, {
      trigger: () => [h('button', mergePartProps(ctx.api.value.getOverflowTriggerProps(), attrs), slots.default?.())],
    })
  },
})

// 各组件接受的 props，与 React 同名
export type XhToolbarGroupProps = PropsOf<typeof XhToolbarGroup>
export type XhToolbarItemProps = PropsOf<typeof XhToolbarItem>
export type XhToolbarOverflowTriggerProps = PropsOf<typeof XhToolbarOverflowTrigger>
export type XhToolbarRootProps = PropsOf<typeof XhToolbarRoot>
export type XhToolbarSeparatorProps = PropsOf<typeof XhToolbarSeparator>
