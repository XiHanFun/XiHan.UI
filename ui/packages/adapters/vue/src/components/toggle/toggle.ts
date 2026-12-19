/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { ToggleSchema } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { useToggle } from './use-toggle'

type ToggleProps = ToggleSchema['props']

export const XhToggle = defineComponent({
  name: 'XhToggle',
  props: {
    pressed: { type: Boolean, default: undefined },
    defaultPressed: Boolean,
    disabled: Boolean,
    variant: String as PropType<ActionVariant>,
    tone: String as PropType<Tone>,
    size: String as PropType<Size>,
    iconOnly: Boolean,
    fullWidth: Boolean,
  },
  // pressed-change 携带 { pressed }；update:pressed 携带裸布尔，支持 v-model:pressed
  emits: {
    'pressed-change': (_details: PayloadOf<ToggleProps, 'onPressedChange'>) => true,
    'update:pressed': (_pressed: PayloadOf<ToggleProps, 'onPressedChange'>['pressed']) => true,
  },
  // 把按下状态的变化同时通知给事件与 v-model，再建机器并渲染原生 button
  setup(props, { emit, slots }) {
    const notify: ToggleProps['onPressedChange'] = (details) => {
      emit('pressed-change', details)
      emit('update:pressed', details.pressed)
    }
    const { api } = useToggle(props as ToggleProps, notify)
    return () => h('button', api.value.getRootProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhToggleProps = PropsOf<typeof XhToggle>
