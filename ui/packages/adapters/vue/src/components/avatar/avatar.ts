/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size, Tone } from '@xihan-ui/core'
import type { AvatarSchema } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h, ref, watch } from 'vue'
import { provideAvatar, useAvatarContext } from './context'
import { useAvatar } from './use-avatar'

type AvatarProps = AvatarSchema['props']

export const XhAvatarRoot = defineComponent({
  name: 'XhAvatarRoot',
  props: {
    // 缺席即无来源，落回退态
    src: { type: String },
    alt: { type: String },
    size: { type: String as PropType<Size> },
    tone: { type: String as PropType<Tone> },
    /** 回退内容延迟多久才露面（毫秒），默认 300；图片在这段时间里载好就不闪首字母。 */
    fallbackDelay: { type: Number },
  },
  // status-change 携带 { status }
  emits: {
    'status-change': (_details: PayloadOf<AvatarProps, 'onStatusChange'>) => true,
  },
  // 把状态变化发成 status-change 事件，起机器并提供上下文，根渲染为 span
  setup(props, { slots, emit }) {
    const notify: AvatarProps['onStatusChange'] = details => emit('status-change', details)
    const ctx = useAvatar(props as AvatarProps, notify)
    provideAvatar(ctx)
    return () => h('span', ctx.api.value.getRootProps(), slots.default?.())
  },
})

export const XhAvatarImage = defineComponent({
  name: 'XhAvatarImage',
  // 图片：进入 loading 时为已就绪的图补报加载完成
  setup() {
    const ctx = useAvatarContext()
    const imageEl = ref<HTMLImageElement | null>(null)

    // 进入 loading 时为已就绪的图（如注水前就加载完的 SSR 图）补报一次加载完成
    watch(() => ctx.api.value.status, (status) => {
      const { service } = ctx
      // 只在载入中、且机器已启动时才补报
      if (status !== 'loading' || service.getStatus() !== 'Started')
        return
      const img = imageEl.value
      // 图已加载完且没被换成别的来源：补发加载完成（load 事件可能早于接线）
      if (img?.complete && img.naturalWidth > 0 && img.currentSrc === img.src)
        service.send({ type: 'IMAGE.LOAD' })
    }, { immediate: true, flush: 'post' })

    // 节点常挂，靠 hidden 显隐
    return () => h('img', {
      ...ctx.api.value.getImageProps(),
      ref: imageEl,
    })
  },
})

export const XhAvatarFallback = defineComponent({
  name: 'XhAvatarFallback',
  // 回退内容：图片没载好时显示的占位
  setup(_, { slots }) {
    const ctx = useAvatarContext()
    // 节点常挂，靠 hidden 显隐
    return () => h('span', ctx.api.value.getFallbackProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhAvatarFallbackProps = PropsOf<typeof XhAvatarFallback>
export type XhAvatarImageProps = PropsOf<typeof XhAvatarImage>
export type XhAvatarRootProps = PropsOf<typeof XhAvatarRoot>
