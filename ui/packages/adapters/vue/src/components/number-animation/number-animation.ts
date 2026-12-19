/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size, Tone } from '@xihan-ui/core'
import type { NumberAnimationApi, NumberAnimationCompleteDetails, NumberAnimationEasing, NumberAnimationFormatOptions, NumberAnimationLive, NumberAnimationSchema } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { createScope } from '@xihan-ui/core'
import { connectNumberAnimation, numberAnimationMachine } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { slotPaints } from '../../runtime/slot-content'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

type NumberAnimationProps = NumberAnimationSchema['props']

/** 默认插槽的载荷：当前帧的数值，以及它按 locale、precision、separator 与 formatOptions 格式化后的文本。 */
export type NumberAnimationSlotProps = Pick<NumberAnimationApi, 'value' | 'text'>

/**
 * 一段自动变化的数字：从 from 补间到 to，逐帧计算值，格式化后写入根中。
 *
 * 默认插槽可得到 `{ value, text }`，插入内容后由作者自行排版；
 * 未插入任何内容时根中即为格式化后的文本。
 */
export const XhNumberAnimation = defineComponent({
  name: 'XhNumberAnimation',
  // 缺省值由机器与 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    from: { type: Number },
    to: { type: Number },
    duration: { type: Number },
    easing: { type: String as PropType<NumberAnimationEasing> },
    precision: { type: Number },
    separator: { type: String },
    locale: { type: String },
    formatOptions: { type: Object as PropType<NumberAnimationFormatOptions> },
    active: { type: Boolean, default: undefined },
    size: { type: String as PropType<Size> },
    tone: { type: String as PropType<Tone> },
    live: { type: String as PropType<NumberAnimationLive> },
  },
  emits: {
    complete: (_details: PayloadOf<NumberAnimationProps, 'onComplete'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: NumberAnimationSlotProps) => VNode[]
  }>,
  // 建立机器并转发 complete 事件；渲染 span，插槽有内容就用插槽，否则显示格式化后的文本
  setup(props, { slots, emit }) {
    const notify: NumberAnimationProps['onComplete'] = (details: NumberAnimationCompleteDetails) => {
      emit('complete', details)
    }
    const service = useMachine(numberAnimationMachine, () => ({ ...props, onComplete: notify }), createScope(null, createVueIdGenerator()))
    const api = computed(() => connectNumberAnimation(service, vueNormalize))

    return () => {
      const current = api.value
      const content = slots.default?.({ value: current.value, text: current.text })
      return h(
        'span',
        current.getRootProps(),
        // 插槽为空（含 v-if 落空只剩注释节点）时退回组件自己铺好的那串字
        slotPaints(content) ? content : current.text,
      )
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhNumberAnimationProps = PropsOf<typeof XhNumberAnimation>
