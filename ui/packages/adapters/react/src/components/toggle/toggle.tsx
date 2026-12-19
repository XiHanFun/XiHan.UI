/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { ToggleSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { mergeReactProps } from '../../runtime/merge-props'
import { machineHostRef } from '../../runtime/use-machine'
import { useToggle } from './use-toggle'

type ToggleProps = ToggleSchema['props']

export interface XhToggleProps extends Omit<ComponentPropsWithRef<'button'>, 'type'> {
  pressed?: boolean
  defaultPressed?: boolean
  disabled?: boolean
  variant?: ActionVariant
  tone?: Tone
  size?: Size
  iconOnly?: boolean
  fullWidth?: boolean
  onPressedChange?: ToggleProps['onPressedChange']
  children?: ReactNode
}

/** 切换按钮：用 props 建出机器，根节点是原生 button。 */
export function XhToggle({
  pressed,
  defaultPressed,
  disabled,
  variant,
  tone,
  size,
  iconOnly,
  fullWidth,
  onPressedChange,
  children,
  ...rest
}: XhToggleProps): ReactNode {
  const { api, service } = useToggle({
    pressed,
    defaultPressed,
    disabled,
    variant,
    tone,
    size,
    iconOnly,
    fullWidth,
    onPressedChange,
  } as ToggleProps)
  return (
    <button {...mergeReactProps(api.getRootProps(), rest, { ref: machineHostRef(service) })}>
      {children}
    </button>
  )
}

XhToggle.xhEvents = ['pressed-change'] as const
