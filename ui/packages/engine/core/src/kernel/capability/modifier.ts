/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 命令修饰键探测。

/** 只读三个命令修饰键；Shift 不在其中：它在列表与文本里是「扩展选区」，不是另一条命令。 */
export interface ModifierLike {
  readonly ctrlKey?: boolean
  readonly metaKey?: boolean
  readonly altKey?: boolean
}

/**
 * 按键带没带 Ctrl、Meta 或 Alt。带了就是宿主或浏览器的快捷键（复制、切换标签页、菜单加速键……），
 * 组件自己的方向键、字符输入与连打检索一律让开。
 */
export function hasCommandModifier(event: ModifierLike): boolean {
  return event.ctrlKey === true || event.metaKey === true || event.altKey === true
}
