/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 kbd 展示与快捷键注册实现。

import type { KbdPlatform } from '@xihan-ui/core/hotkey'
import type { KbdProps, KbdTarget, KbdTranslations, KbdVariant } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { connectKbd } from '@xihan-ui/headless'
import { useCallback, useEffect, useRef } from 'react'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { reactNormalize } from '../../runtime/normalize-props'
import { useLatest } from '../../runtime/use-latest'
import { useKbdPlatform } from './use-kbd-platform'

export interface XhKbdProps extends Omit<ComponentPropsWithRef<'kbd'>, 'children'> {
  keys: string[]
  platform?: KbdPlatform
  variant?: KbdVariant
  register?: boolean
  target?: KbdTarget
  preventDefault?: boolean
  disabled?: boolean
  translations?: Partial<KbdTranslations>
  onHotkey?: KbdProps['onHotkey']
}

/** 快捷键键帽：按组合渲染一串键帽；注册时在 target 上监听 keydown，命中后触发 onHotkey。 */
export function XhKbd({ keys, platform, variant, register, target, preventDefault, disabled, translations, onHotkey, ...rest }: XhKbdProps): ReactNode {
  // 平台缺省时由 hook 探测，决定修饰键显示成 ⌘ 还是 Ctrl
  const resolvedPlatform = useKbdPlatform(platform)
  // 没有状态机：作者写的禁用原生 <fieldset> 由这里认，按禁用处理（快捷键随之不再生效）
  const hostRef = useRef<HTMLElement | null>(null)
  const fenced = useFieldsetDisabled(hostRef)
  const api = connectKbd(withXhConfig('kbd', {
    keys,
    platform: resolvedPlatform,
    variant,
    register,
    target,
    preventDefault,
    disabled: fenced || disabled,
    translations,
    onHotkey,
  }) as KbdProps, reactNormalize)
  const latest = useLatest({ api })
  const bound = useRef<EventTarget | null>(null)
  const onKeyDown = useCallback((event: Event) => latest.current.api.handleKeyDown(event as KeyboardEvent), [])
  const stop = useCallback(() => {
    bound.current?.removeEventListener('keydown', onKeyDown)
    bound.current = null
  }, [onKeyDown])
  // 每次渲染后核对监听目标：目标没变就沿用，变了就摘掉旧的、挂到新的
  useIsomorphicLayoutEffect(() => {
    const next = latest.current.api.resolveTarget(typeof document === 'undefined' ? null : document)
    // 目标没变（或仍为 null）：监听已就位，不重复挂
    if (next === bound.current)
      return
    stop()
    bound.current = next
    next?.addEventListener('keydown', onKeyDown)
  })
  useEffect(() => stop, [stop])

  return (
    <kbd {...mergeReactProps(api.getRootProps(), rest, { ref: hostRef })}>
      {api.segments.map((segment, index) => (
        <span key={`${segment.source}-${index}`} {...api.getKeyProps({ value: segment.source })}>
          {segment.label}
        </span>
      ))}
    </kbd>
  )
}

XhKbd.xhEvents = ['hotkey'] as const
