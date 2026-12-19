/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 kbd 展示与快捷键匹配实现。

import type { NormalizeProps, PropTypes } from '@xihan-ui/core'
import type { HotkeySegment } from '@xihan-ui/core/hotkey'
import type { KbdApi, KbdProps } from './kbd.types'
import { dataAttr, isComposingEvent } from '@xihan-ui/core'
import { formatHotkey, isTypingTarget, matchesHotkey, resolveKbdPlatform } from '@xihan-ui/core/hotkey'
import { KBD_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { kbdAnatomy } from './kbd.anatomy'

const parts = kbdAnatomy.build()

/** 连接 Kbd：校验键组合、算出按键分段与可读名称，并提供匹配、注册与键盘处理。 */
export function connectKbd<T extends PropTypes>(props: KbdProps, normalize: NormalizeProps<T>): KbdApi<T> {
  // 键组合必须是非空数组，且每一项都是非空字符串
  if (!Array.isArray(props.keys) || props.keys.length === 0 || props.keys.some(key => typeof key !== 'string' || key === ''))
    throw new TypeError('[xh] Kbd keys 必须是非空且每项均为非空字符串的组合')
  const register = props.register ?? false
  const platform = resolveKbdPlatform(props.platform)
  const translations = resolveTranslations(KBD_EN_US, props.translations)
  const segments = formatHotkey(props.keys, platform, translations)
  const mainKeyCount = segments.filter(segment => !segment.modifier).length
  // 展示最多一枚主键（修饰键之外的键）；要注册成快捷键则必须恰好一枚
  if (mainKeyCount > 1 || (register && mainKeyCount !== 1))
    throw new TypeError('[xh] Kbd 展示最多包含一枚主键，注册时必须且只能包含一枚主键')
  const names = segments.map(segment => segment.name)
  const label = translations.hotkey(names)
  // 每个键的读法与整组读法都不能为空，否则读屏没有可念的名字
  if (names.some(name => name.trim() === '') || label.trim() === '')
    throw new TypeError('[xh] Kbd 的逐键名称与整组可读名称不能为空')
  const enabled = register && !props.disabled
  const preventDefault = props.preventDefault ?? true
  const target = props.target ?? 'document'
  // target 只接受 'document' 或返回监听对象的函数
  if (target !== 'document' && typeof target !== 'function')
    throw new TypeError('[xh] Kbd target 只能是 \'document\' 或返回 EventTarget 的函数')
  // 带 Ctrl / Alt / Meta 之类的命令修饰键（只有 Shift 不算）
  const hasCommandModifier = segments.some(segment => segment.modifier && segment.key !== 'Shift')
  const segmentOf = (value: string): HotkeySegment | null =>
    segments.find(segment => segment.source === value) ?? null

  // 判断一次按键事件是不是这组快捷键
  const matches = (event: KeyboardEvent): boolean => {
    // 输入法正在组字：按键属于输入法，不触发
    if (isComposingEvent(event))
      return false
    // 没带命令修饰键的快捷键，焦点在输入框里时让位给打字，不触发
    if (!hasCommandModifier && isTypingTarget(event.target))
      return false
    return matchesHotkey(event, props.keys, props.platform)
  }
  // 算出该往哪个对象上挂 keydown；null 表示不用挂
  const resolveTarget = (documentTarget: EventTarget | null): EventTarget | null => {
    // 只展示、不注册：不监听
    if (!register)
      return null
    const resolved = target === 'document' ? documentTarget : target()
    // target 函数暂时没给出对象：当作不用挂
    if (resolved == null)
      return null
    const candidate = resolved as unknown as { addEventListener?: unknown, removeEventListener?: unknown }
    // 返回值得能挂卸监听，不合格直接报错
    if (typeof candidate.addEventListener !== 'function' || typeof candidate.removeEventListener !== 'function')
      throw new TypeError('[xh] Kbd target resolver 必须返回可监听 keydown 的 EventTarget 或 null')
    return resolved
  }

  return {
    segments,
    platform,
    register,
    enabled,
    target,
    resolveTarget,
    matches,
    /** 键盘按下的处理：未启用或不匹配就不管，命中则按配置阻止默认行为并通知 onHotkey。 */
    handleKeyDown: (event) => {
      // 没注册、被禁用或不是这组快捷键：不处理
      if (!enabled || !matches(event))
        return
      // 默认拦下浏览器自带行为（比如 Ctrl+S 的保存）
      if (preventDefault)
        event.preventDefault()
      props.onHotkey?.({ keys: [...props.keys], event })
    },
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 原生 kbd 对应的是 generic 角色，ARIA 禁止在它身上写 aria-label（读屏直接忽略，整组就没有名字了）。
      // 视觉键帽各自 aria-hidden、整组只朗读一次，这副「若干字形合成一个可读名称」的结构就是 img 的语义，
      // 由 img 承接名字：放进按钮或菜单项时，名字照常汇入宿主的可访问名称
      'role': 'img',
      'aria-label': label,
      'data-platform': platform,
      'data-variant': props.variant ?? 'default',
      'data-register': dataAttr(register),
      'data-disabled': dataAttr(register && !enabled),
    }),
    getKeyProps: ({ value }) => normalize.element({
      ...parts.key.attrs,
      'aria-hidden': true,
      'data-key': segmentOf(value)?.key,
    }),
  }
}
