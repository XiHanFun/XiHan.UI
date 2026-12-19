/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size, Tone } from '@xihan-ui/core'
import type { AvatarSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { mergeReactProps } from '../../runtime/merge-props'
import { AvatarProvider, useAvatarContext } from './context'
import { useAvatar } from './use-avatar'

type AvatarProps = AvatarSchema['props']

export interface XhAvatarRootProps extends ComponentPropsWithRef<'span'> {
  /** 缺席即无来源，落回退态。 */
  src?: string
  alt?: string
  size?: Size
  tone?: Tone
  /** 回退内容延迟多久才露面（毫秒），默认 300；图片在这段时间里载好就不闪首字母。 */
  fallbackDelay?: number
  /** 状态落位时通知，过渡态 idle 不通知。 */
  onStatusChange?: AvatarProps['onStatusChange']
}

/** 头像根：起图片状态机，把根属性合到根节点。 */
export function XhAvatarRoot({
  src,
  alt,
  size,
  tone,
  fallbackDelay,
  onStatusChange,
  children,
  ...rest
}: XhAvatarRootProps): ReactNode {
  const ctx = useAvatar({ src, alt, size, tone, fallbackDelay, onStatusChange })
  return (
    <AvatarProvider value={ctx}>
      <span {...mergeReactProps(ctx.api.getRootProps(), rest)}>
        {children}
      </span>
    </AvatarProvider>
  )
}

XhAvatarRoot.xhEvents = ['status-change'] as const

/** 图片节点常驻，依靠 hidden 显隐；src / alt 由 connect 写入。 */
export interface XhAvatarImageProps extends Omit<ComponentPropsWithRef<'img'>, 'children' | 'src' | 'alt'> {}

/** 头像图片：接上 ref，并在进入 loading 时为已加载完的图补报一次加载完成。 */
export function XhAvatarImage(props: XhAvatarImageProps): ReactNode {
  const ctx = useAvatarContext()
  const imageRef = useRef<HTMLImageElement | null>(null)
  const { service, api } = ctx
  const status = api.status

  // 进入 loading 时为已就绪的图（如注水前就加载完的图）补报一次加载完成
  useEffect(() => {
    // 只在载入中、且机器已启动时才补报
    if (status !== 'loading' || service.getStatus() !== 'Started')
      return
    const img = imageRef.current
    // 图已加载完且没被换成别的来源：补发加载完成（load 事件可能早于接线）
    if (img?.complete && img.naturalWidth > 0 && img.currentSrc === img.src)
      service.send({ type: 'IMAGE.LOAD' })
  }, [status, service])

  return (
    <img
      {...mergeReactProps(
        api.getImageProps(),
        props,
        { ref: imageRef },
      )}
    />
  )
}

export interface XhAvatarFallbackProps extends ComponentPropsWithRef<'span'> {}

/** 回退位：图片未就绪时显示在前台，节点常驻、依靠 hidden 显隐。 */
export function XhAvatarFallback({ children, ...rest }: XhAvatarFallbackProps): ReactNode {
  const ctx = useAvatarContext()
  return (
    <span {...mergeReactProps(ctx.api.getFallbackProps(), rest)}>
      {children}
    </span>
  )
}
