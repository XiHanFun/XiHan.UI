/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/vue/backgrounds —— 视觉层的 Vue 适配。
//
// 与主入口分开：@xihan-ui/backgrounds 是可选 peer，不用视觉效果的应用不会因为装了本包
// 而多出一个 WebGL 引擎。用之前先装 @xihan-ui/backgrounds。
//
// 三种用法，从轻到重：
//   v-background   给任意元素或组件的根元素铺一层背景，一个字都不用改组件
//   XhBackground   独立的视觉组件，插槽内容浮在效果之上
//   useBackground  自己拿画面实例，接自定义调度或调参面板

import type {
  BackgroundEffect,
  BackgroundQuality,
  BackgroundSurface,
  MorphOptions,
  ParamValue,
  PointCloud,
} from '@xihan-ui/backgrounds'
import type { Directive, PropType, ShallowRef, VNodeRef } from 'vue'
import type { PropsOf } from './runtime/props-of'
import { createBackgroundSurface } from '@xihan-ui/backgrounds'
import {
  defineComponent,
  getCurrentScope,
  h,
  onScopeDispose,
  shallowRef,
} from 'vue'

export interface UseBackgroundOptions {
  effect: BackgroundEffect | string
  params?: Record<string, ParamValue>
  quality?: BackgroundQuality
  /** 自动绑定指针事件，默认 true。 */
  pointer?: boolean
  /** 创建后立即播放，默认 true。 */
  autoplay?: boolean
  /** 系统开启减弱动态效果时冻结时间轴，默认 true。 */
  respectReducedMotion?: boolean
  /** 滚出视口时暂停绘制，默认 true。 */
  pauseOffscreen?: boolean
}

export interface UseBackgroundReturn {
  readonly surface: ShallowRef<BackgroundSurface | null>
  /**
   * 挂载点。直接作为模板 ref 使用：`<div :ref="visual.attach">`，
   * 渲染器会在元素进出 DOM 时把元素或 null 传入。
   */
  attach: (element: Element | null) => void
  setEffect: (effect: BackgroundEffect | string) => void
  setParams: (patch: Record<string, ParamValue>) => void
  setCloud: (cloud: PointCloud, options?: MorphOptions) => void
  play: () => void
  pause: () => void
  destroy: () => void
}

/**
 * 建立一张受 Vue 生命周期管理的视觉画面。
 *
 * 使用函数式 ref 而不是监听一个模板 ref：元素由渲染器直接交付，
 * 不经过响应式与调度队列，因此不受 flush 时序影响，元素更换后也一定能收到。
 * 组件卸载时自动销毁；在 setup 之外调用则需自行调用 destroy。
 */
export function useBackground(options: UseBackgroundOptions): UseBackgroundReturn {
  const surface = shallowRef<BackgroundSurface | null>(null)
  // 元素没换就不动画面：函数式 ref 每次 patch 都会被再调一遍，
  // 不挡住的话每渲染一帧就销毁重建一次，画面永远停在创建时那份参数上
  let attached: HTMLElement | null = null

  // 元素交给渲染器时调用：元素变了才销毁旧画面、建新画面
  function attach(element: Element | null): void {
    const el = element instanceof HTMLElement ? element : null
    // 同一个元素又交进来：保持现有画面，不销毁重建
    if (el === attached)
      return
    attached = el
    surface.value?.destroy()
    surface.value = el === null ? null : createBackgroundSurface(el, options)
  }

  // 主动销毁画面并清掉元素记录；之后再交入元素会重新建立
  function destroy(): void {
    attached = null
    surface.value?.destroy()
    surface.value = null
  }

  // 在作用域内：作用域销毁时自动销毁画面；在 setup 之外调用则要自行调用 destroy
  if (getCurrentScope())
    onScopeDispose(destroy)

  return {
    surface,
    attach,
    setEffect: (effect): void => surface.value?.setEffect(effect),
    setParams: (patch): void => surface.value?.setParams(patch),
    setCloud: (cloud, morph): void => surface.value?.setCloud(cloud, morph),
    play: (): void => surface.value?.play(),
    pause: (): void => surface.value?.pause(),
    destroy,
  }
}

/**
 * `<XhBackground>`：独立视觉组件。默认插槽的内容浮在效果之上；
 * 画布铺满根元素且 pointer-events: none，不会遮挡插槽中的交互。
 */
export const XhBackground = defineComponent({
  name: 'XhBackground',
  props: {
    effect: { type: [Object, String] as PropType<BackgroundEffect | string>, required: true },
    params: { type: Object as PropType<Record<string, ParamValue>>, default: undefined },
    quality: { type: String as PropType<BackgroundQuality>, default: undefined },
    /** 数据驱动点云。效果的粒子通道为 cloud 模式时才有意义。 */
    cloud: { type: Object as PropType<PointCloud | null>, default: null },
    /** 更换点云时的形变时长（秒）。 */
    morphDuration: { type: Number, default: undefined },
    pointer: { type: Boolean, default: true },
    autoplay: { type: Boolean, default: true },
    respectReducedMotion: { type: Boolean, default: true },
    pauseOffscreen: { type: Boolean, default: true },
    /** 渲染为哪个标签。 */
    as: { type: String, default: 'div' },
  },
  // setup：建画面接口，渲染函数每次运行先把 props 推到画面，再渲染带 ref 的宿主元素；接口经 expose 暴露
  setup(props, { slots, expose }) {
    const api = useBackground({
      effect: props.effect,
      params: props.params,
      quality: props.quality,
      pointer: props.pointer,
      autoplay: props.autoplay,
      respectReducedMotion: props.respectReducedMotion,
      pauseOffscreen: props.pauseOffscreen,
    })

    let appliedEffect: BackgroundEffect | string | undefined
    let appliedQuality: BackgroundQuality | undefined
    let appliedCloud: PointCloud | null = null
    let appliedAutoplay = props.autoplay

    /**
     * 把当前 props 推送到画面上。在渲染函数中调用而不是挂 watcher：
     * 渲染函数一定会随 props 变化重新运行，且这里读到的参数值同时建立了依赖追踪，
     * 调用方就地修改参数对象中的某一项也能收到。
     */
    function sync(): void {
      const surface = api.surface.value
      // 画面还没建（元素没挂上或已销毁）：先不推
      if (surface === null)
        return
      // effect 变了才切换
      if (props.effect !== appliedEffect) {
        surface.setEffect(props.effect)
        appliedEffect = props.effect
      }
      // 给了 quality 且与上次不同才更新
      if (props.quality !== undefined && props.quality !== appliedQuality) {
        surface.setQuality(props.quality)
        appliedQuality = props.quality
      }
      // params 每次都推：就地改动参数对象也要收到
      if (props.params !== undefined)
        surface.setParams(props.params)
      if (props.cloud && props.cloud !== appliedCloud) {
        // 第一份点云直接就位，之后的换形态才走过渡
        surface.setCloud(props.cloud, { duration: appliedCloud === null ? 0 : props.morphDuration })
        appliedCloud = props.cloud
      }
      // autoplay 切换：开则播放，关则暂停
      if (props.autoplay !== appliedAutoplay) {
        if (props.autoplay)
          surface.play()
        else surface.pause()
        appliedAutoplay = props.autoplay
      }
    }

    // 签名照 VNodeRef 的函数式 ref 写：渲染器在元素进出 DOM 时把元素或 null 交进来。
    // 同一个元素会被反复交进来，attach 对此幂等；只有真换了画面才重置记账。
    const mount: VNodeRef = (element): void => {
      const previous = api.surface.value
      api.attach(element instanceof HTMLElement ? element : null)
      const current = api.surface.value
      // 画面没换（同一元素重复交入）或元素已移除：不重置记账
      if (current === previous || current === null)
        return
      appliedEffect = props.effect
      appliedQuality = props.quality
      appliedCloud = null
      appliedAutoplay = props.autoplay
      sync()
    }

    expose(api)

    return () => {
      sync()
      return h(
        props.as,
        // 不发 data-scope：这个宿主不归任何皮肤管，几何全在 features/backgrounds 的内联样式里，
        // 指令用法（v-background 挂在作者自己的元素上）更是连这层壳都没有。
        // 发了 scope 而没有对应皮肤，开发模式的皮肤在场探测会给出一条永远修不掉的警告
        { ref: mount },
        slots.default?.(),
      )
    }
  },
})

/** XhBackground 接受的 props，与 React 同名。 */
export type XhBackgroundProps = PropsOf<typeof XhBackground>

export type BackgroundDirectiveValue = BackgroundEffect | string | UseBackgroundOptions

/** 把指令值归一为选项：字符串当效果名，选项对象原样用，其余当作效果对象 */
function toOptions(value: BackgroundDirectiveValue): UseBackgroundOptions {
  // 字符串：当作效果名
  if (typeof value === 'string')
    return { effect: value }
  return 'effect' in value ? value : { effect: value }
}

const mounted = new WeakMap<HTMLElement, { surface: BackgroundSurface, effect: BackgroundEffect | string }>()

/**
 * `v-background`：为任意元素铺设一层视觉背景。
 *
 * 用在组件上时，Vue 会把指令落到该组件的单一根元素上，因此为现成组件添加背景不需要修改组件：
 *
 * ```vue
 * <XhButton v-background="fluidEffect">提交</XhButton>
 * <div v-background="{ effect: 'aurora', params: { speed: 1.6 } }" />
 * ```
 */
export const vBackground: Directive<HTMLElement, BackgroundDirectiveValue> = {
  // 元素挂上：建画面并记下当前 effect
  mounted(el, binding) {
    const options = toOptions(binding.value)
    mounted.set(el, { surface: createBackgroundSurface(el, options), effect: options.effect })
  },
  // 更新：只把 effect 与 params 的变化推到画面
  updated(el, binding) {
    const entry = mounted.get(el)
    // 没有登记记录：忽略
    if (entry === undefined)
      return
    const options = toOptions(binding.value)
    // effect 换了才切换
    if (options.effect !== entry.effect) {
      entry.surface.setEffect(options.effect)
      entry.effect = options.effect
    }
    // params 每次更新都推
    if (options.params !== undefined)
      entry.surface.setParams(options.params)
  },
  // 元素卸载：销毁画面并删记录
  unmounted(el) {
    mounted.get(el)?.surface.destroy()
    mounted.delete(el)
  },
}
