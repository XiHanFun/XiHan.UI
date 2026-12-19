/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PropTypes } from '@xihan-ui/core'
import type { ButtonProps } from '@xihan-ui/headless'
import type { InjectionKey, PropType, Ref } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { buttonMachine, connectButton } from '@xihan-ui/headless'
import { computed, defineComponent, h, inject, provide, ref } from 'vue'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useButtonGroupContext } from '../button-group/context'

/** 从实际调用推导 api 形状，避免再写一遍 normalize 的类型参数。 */
type VueButtonApi = ReturnType<typeof connectButton<PropTypes>>

const ButtonKey: InjectionKey<Ref<VueButtonApi>> = Symbol('XhButton')

/** 子部件取按钮上下文；放在 XhButton 之外会抛错。 */
function useButtonApi(): Ref<VueButtonApi> {
  const api = inject(ButtonKey, null)
  // 没有上层按钮：用法错误，直接抛出
  if (!api)
    throw new Error('[xh] XhButton 的子部件必须放在 XhButton 里')
  return api
}

export const XhButton = defineComponent({
  name: 'XhButton',
  props: {
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
    disabled: Boolean,
    loading: Boolean,
    iconOnly: Boolean,
    fullWidth: Boolean,
    variant: String as PropType<ButtonProps['variant']>,
    tone: String as PropType<ButtonProps['tone']>,
    size: String as PropType<ButtonProps['size']>,
    /** 渲染为哪个标签，默认 button；写为 a 时作者自行提供 href。 */
    as: { type: String as PropType<ButtonProps['as']>, default: 'button' },
  },
  // 合并按钮组的禁用与形态，建只管按压通道的机器，provide 给子部件，渲染成 as 指定的标签
  setup(props, { slots }) {
    // 外层按钮组禁用时整组一起禁用；段自己写了禁用的仍然禁用。
    // 组的 variant / tone / size 走同一条路下来，段自己写了的优先，组值再压过全局配置的 size
    const group = useButtonGroupContext()
    // 机器只承载按压通道；全局配置（size）由 useMachine 那一处并入
    useFieldsetDisabled()
    const service = useMachine(buttonMachine, () => ({
      ...props,
      disabled: props.disabled || !!group?.value.disabled,
      variant: props.variant ?? group?.value.variant,
      tone: props.tone ?? group?.value.tone,
      size: props.size ?? group?.value.size,
    } as ButtonProps))
    // 开发期挂载后据根节点判断仅图标的按钮有没有可及名
    const rootRef = ref<HTMLElement | null>(null)
    service.refs.set('getRootEl', () => rootRef.value)
    const api = computed(() => connectButton(service, vueNormalize))
    provide(ButtonKey, api)
    return () => h(props.as, { ...api.value.getRootProps(), ref: rootRef }, slots.default?.())
  },
})

export const XhButtonLabel = defineComponent({
  name: 'XhButtonLabel',
  // 取上下文，渲染文字 span
  setup(_, { slots }) {
    const api = useButtonApi()
    return () => h('span', api.value.getLabelProps(), slots.default?.())
  },
})

export const XhButtonPrefix = defineComponent({
  name: 'XhButtonPrefix',
  // 取上下文，渲染前缀 span
  setup(_, { slots }) {
    const api = useButtonApi()
    return () => h('span', api.value.getPrefixProps(), slots.default?.())
  },
})

export const XhButtonSuffix = defineComponent({
  name: 'XhButtonSuffix',
  // 取上下文，渲染后缀 span
  setup(_, { slots }) {
    const api = useButtonApi()
    return () => h('span', api.value.getSuffixProps(), slots.default?.())
  },
})

/** 载入态的旋转标记；皮肤为它挂载旋转动画，作者只需放置位置。 */
export const XhButtonIndicator = defineComponent({
  name: 'XhButtonIndicator',
  // 取上下文，渲染在途指示 span
  setup(_, { slots }) {
    const api = useButtonApi()
    return () => h('span', api.value.getIndicatorProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhButtonProps = PropsOf<typeof XhButton>
export type XhButtonIndicatorProps = PropsOf<typeof XhButtonIndicator>
export type XhButtonLabelProps = PropsOf<typeof XhButtonLabel>
export type XhButtonPrefixProps = PropsOf<typeof XhButtonPrefix>
export type XhButtonSuffixProps = PropsOf<typeof XhButtonSuffix>
