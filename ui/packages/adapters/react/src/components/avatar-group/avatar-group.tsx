/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type { AvatarGroupProps } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { connectAvatarGroup } from '@xihan-ui/headless'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { reactNormalize } from '../../runtime/normalize-props'
import { AvatarGroupProvider, useAvatarGroupContext } from './context'

export interface XhAvatarGroupRootProps extends ComponentPropsWithRef<'div'> {
  /** 展示上限：该组显示几个头像，其余收进 overflow-item。 */
  maxVisible?: number
  /** 尺寸，落到根上沿继承流下发给组内每个头像。 */
  size?: Size
}

/** 头像组根：合并全局缺省后由 connect 算出根属性，没有状态机。 */
export function XhAvatarGroupRoot({ maxVisible, size, children, ...rest }: XhAvatarGroupRootProps): ReactNode {
  const api = connectAvatarGroup(withXhConfig('avatar-group', { maxVisible, size }) as AvatarGroupProps, reactNormalize)
  return (
    <AvatarGroupProvider value={{ api }}>
      <div {...mergeReactProps(api.getRootProps(), rest)}>
        {children}
      </div>
    </AvatarGroupProvider>
  )
}

export interface XhAvatarGroupOverflowItemProps extends ComponentPropsWithRef<'span'> {}

/** 溢出计数位：「+N」的文本由作者写进 children。 */
export function XhAvatarGroupOverflowItem({ children, ...rest }: XhAvatarGroupOverflowItemProps): ReactNode {
  const ctx = useAvatarGroupContext()
  return (
    <span {...mergeReactProps(ctx.api.getOverflowItemProps(), rest)}>
      {children}
    </span>
  )
}
