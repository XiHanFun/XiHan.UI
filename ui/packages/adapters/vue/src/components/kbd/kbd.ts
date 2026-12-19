/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 kbd 展示与快捷键注册实现。

import type { KbdPlatform } from '@xihan-ui/core/hotkey'
import type { KbdProps, KbdTarget, KbdTranslations, KbdVariant } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { connectKbd } from '@xihan-ui/headless'
import { computed, defineComponent, h, onBeforeUnmount, watchEffect } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useKbdPlatform } from './use-kbd-platform'

export const XhKbd = defineComponent({
  name: 'XhKbd',
  props: {
    keys: { type: Array as PropType<string[]>, required: true },
    platform: { type: String as PropType<KbdPlatform> },
    variant: { type: String as PropType<KbdVariant> },
    register: { type: Boolean, default: undefined },
    target: { type: [String, Function] as PropType<KbdTarget> },
    preventDefault: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<Partial<KbdTranslations>> },
  },
  emits: {
    hotkey: (_details: PayloadOf<KbdProps, 'onHotkey'>) => true,
  },
  // 依次：探测平台、合并全局配置与 props、连接层求 api、按 target 管理 keydown 监听、渲染键帽
  setup(props, { emit }) {
    const detected = useKbdPlatform()
    // withXhConfig 只能在 setup 期调，连接层在渲染期读这份代理。
    // 本组件不能把它写进 computed：useKbdPlatform 在 onMounted 改写平台会让 api 失效，
    // 下一次求值发生在下面 watchEffect 的作业里，那时已不在组件上下文中，inject 拿不到
    // 全局配置，translations 与 locale 会被静默丢回内建英文。
    // 代理包的是一组取值函数：props 与 detected 仍在求值期被追踪，响应性不变。
    const fenced = useFieldsetDisabled()
    const configured = withXhConfig('kbd', {
      // 键组合，取自 props
      get keys() {
        return props.keys
      },
      // 平台为 auto 或没给时，用挂载后探测到的平台
      get platform() {
        return props.platform && props.platform !== 'auto' ? props.platform : detected.value
      },
      // 键帽风格，取自 props
      get variant() {
        return props.variant
      },
      // 是否注册全局快捷键，取自 props
      get register() {
        return props.register
      },
      // 监听目标，取自 props
      get target() {
        return props.target
      },
      // 命中后是否阻止默认行为，取自 props
      get preventDefault() {
        return props.preventDefault
      },
      // 外层禁用的原生 fieldset 也算禁用
      get disabled() {
        return fenced.value || props.disabled
      },
      // 文案覆盖，取自 props
      get translations() {
        return props.translations
      },
      onHotkey: (details: PayloadOf<KbdProps, 'onHotkey'>) => emit('hotkey', details),
    }) as KbdProps
    const api = computed(() => connectKbd(configured, vueNormalize))
    const onKeyDown = (event: Event): void => api.value.handleKeyDown(event as KeyboardEvent)
    let bound: EventTarget | null = null
    const stop = (): void => {
      bound?.removeEventListener('keydown', onKeyDown)
      bound = null
    }
    watchEffect(() => {
      const next = api.value.resolveTarget(typeof document === 'undefined' ? null : document)
      // 目标没变（或仍为 null）：监听已就位，不重复挂
      if (next === bound)
        return
      stop()
      bound = next
      bound?.addEventListener('keydown', onKeyDown)
    })
    onBeforeUnmount(stop)

    return () => h('kbd', api.value.getRootProps(), api.value.segments.map((segment, index) => h(
      'span',
      { ...api.value.getKeyProps({ value: segment.source }), key: `${segment.source}-${index}` },
      segment.label,
    )))
  },
})

// 各组件接受的 props，与 React 同名
export type XhKbdProps = PropsOf<typeof XhKbd>
