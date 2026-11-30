/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 按压通道的 Headless 侧：机器 context 存 pressed、事件 PRESS.START / PRESS.END，
// connect 把 Core 的按压跟踪器合成到可按部件的 getter 上，并投影 data-pressed。
// 皮肤写 :is(:active, [data-pressed])，指针、键盘与触屏看见同一副按压面。

import type { PressHandlers } from '@xihan-ui/core'
import { createPressTracker, dataAttr } from '@xihan-ui/core'

/** 按压事件：Space / Enter 或粗指针按住与松开。 */
export type PressEvent = { type: 'PRESS.START' } | { type: 'PRESS.END' }

/** 接了按压通道的机器在 connect 眼里的最小形状。 */
export interface PressService {
  context: { get: (key: 'pressed') => boolean }
  send: (event: PressEvent) => void
}

/** 合成到可按部件 getter 上的处理器：真源在机器 context，跟踪器只翻译事件。 */
export function pressHandlers(service: PressService): PressHandlers {
  return createPressTracker({
    isPressed: () => service.context.get('pressed'),
    onChange: pressed => service.send({ type: pressed ? 'PRESS.START' : 'PRESS.END' }),
  })
}

/** 布尔按压通道两条动作读写的那一点 context。 */
interface PressChannelParams {
  context: { set: (key: 'pressed', value: boolean) => void }
}

/**
 * 布尔按压通道的机器动作：PRESS.START 记下按住，PRESS.END 撤掉。context 里有 `pressed: boolean` 的机器
 * 直接展开进 actions；按压通道带键（记下按住的是哪一项）的机器各自写，键名与事件字段因组件而异。
 */
export const pressChannelActions = {
  startPress: ({ context }: PressChannelParams): void => context.set('pressed', true),
  endPress: ({ context }: PressChannelParams): void => context.set('pressed', false),
}

/** 带键按压通道一项的处理器：按住的是哪一项由机器 context 记，connect 只给出这一项的判定与两条事件。 */
export interface KeyedPressOptions {
  /** 这一项此刻被按住（本轮渲染读到的 context）：投影 data-pressed。 */
  pressed: boolean
  /** 跟踪器在事件里回读：这一项是否仍被按住，每次现读 context。 */
  isPressed: () => boolean
  /** 按下：发 PRESS.START，带上这一项的键与禁用。 */
  start: () => void
  /** 松开或取消：发 PRESS.END。 */
  end: () => void
}

/**
 * 带键按压通道（浮层的几颗按钮、分页的各页、表格的排序钮……）合成到某一项上的处理器与 data-pressed。
 * 门禁经 tooling/scripts/lib/connect-getters.mjs 的 SHARED_ATTR_HELPERS 把这里的字面量展开回各组件逐个核。
 */
export function keyedPressProps(o: KeyedPressOptions): PressHandlers & { 'data-pressed': '' | undefined } {
  const handlers = createPressTracker({
    isPressed: o.isPressed,
    onChange: down => (down ? o.start() : o.end()),
  })
  return {
    'data-pressed': dataAttr(o.pressed),
    'onKeyDown': handlers.onKeyDown,
    'onKeyUp': handlers.onKeyUp,
    'onBlur': handlers.onBlur,
    'onPointerDown': handlers.onPointerDown,
    'onPointerUp': handlers.onPointerUp,
    'onPointerCancel': handlers.onPointerCancel,
  }
}
