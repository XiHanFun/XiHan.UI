/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Direction, Size, Tone } from '@xihan-ui/core'
import type {
  FloatButtonApi,
  FloatButtonNotifiers,
  FloatButtonPlacement,
  FloatButtonPosition,
  FloatButtonProps,
  FloatButtonSnap,
  FloatButtonTranslations,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { provideFloatButton, useFloatButtonContext } from './context'
import { useFloatButton } from './use-float-button'

/** 默认插槽的载荷：展开组当前是否显示，以及改写展开状态的动作。 */
export type FloatButtonRootSlotProps = Pick<FloatButtonApi, 'open' | 'setOpen'>

/** 根节点是定位壳：把整组固定在视口一角，悬停展开时以进出它为准。 */
export const XhFloatButtonRoot = defineComponent({
  name: 'XhFloatButtonRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    disabled: Boolean,
    dir: { type: String as PropType<Direction> },
    placement: { type: String as PropType<FloatButtonPlacement> },
    offset: { type: Number },
    draggable: Boolean,
    snap: { type: String as PropType<FloatButtonSnap> },
    position: { type: Object as PropType<FloatButtonPosition> },
    defaultPosition: { type: Object as PropType<FloatButtonPosition> },
    expandOnHover: { type: Boolean, default: undefined },
    variant: { type: String as PropType<ActionVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<FloatButtonTranslations>> },
  },
  // open-change 携带 { open }，update:open 携带裸布尔；position-change 携带 { position }，update:position 携带裸位置
  emits: {
    'open-change': (_details: PayloadOf<FloatButtonProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<FloatButtonProps, 'onOpenChange'>['open']) => true,
    'position-change': (_details: PayloadOf<FloatButtonProps, 'onPositionChange'>) => true,
    'update:position': (_position: PayloadOf<FloatButtonProps, 'onPositionChange'>['position']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: FloatButtonRootSlotProps) => VNode[]
  }>,
  // 先把开合与位置的变化接成 emit（update:xxx 供 v-model 用），再建状态机并下发上下文，最后渲染根壳：根节点引用交给机器，插槽拿到 open 与 setOpen
  setup(props, { slots, emit }) {
    const notify: FloatButtonNotifiers = {
      onOpenChange: (details) => {
        emit('open-change', details)
        emit('update:open', details.open)
      },
      onPositionChange: (details) => {
        emit('position-change', details)
        emit('update:position', details.position)
      },
    }
    useFieldsetDisabled()
    const ctx = useFloatButton(withXhConfig('float-button', props) as FloatButtonProps, notify)
    provideFloatButton(ctx)
    return () => h('div', { ...ctx.api.value.getRootProps(), ref: ctx.rootRef }, slots.default?.({
      open: ctx.api.value.open,
      setOpen: ctx.api.value.setOpen,
    }))
  },
})

/** 原生 button：Enter / Space 的激活与 Tab 停靠都由平台提供。 */
export const XhFloatButtonTrigger = defineComponent({
  name: 'XhFloatButtonTrigger',
  // 触发按钮
  setup(_, { slots }) {
    const ctx = useFloatButtonContext()
    return () => h('button', ctx.api.value.getTriggerProps(), slots.default?.())
  },
})

/** 展开的动作组；收起时带 hidden，其中的按钮一并退出 Tab 序列。 */
export const XhFloatButtonList = defineComponent({
  name: 'XhFloatButtonList',
  // 展开的动作组
  setup(_, { slots }) {
    const ctx = useFloatButtonContext()
    return () => h('div', ctx.api.value.getListProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhFloatButtonListProps = PropsOf<typeof XhFloatButtonList>
export type XhFloatButtonRootProps = PropsOf<typeof XhFloatButtonRoot>
export type XhFloatButtonTriggerProps = PropsOf<typeof XhFloatButtonTrigger>
