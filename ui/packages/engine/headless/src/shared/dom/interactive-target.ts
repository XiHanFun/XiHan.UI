/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 事件是不是落在行（节点、条目）里的某个行内控件上。

import { isHTMLElement } from '@xihan-ui/core'

/** 行里自带键盘与点击语义的控件：它们的按键、点击与按下归自己，不当成对这一行的操作。 */
const INLINE_CONTROL = 'button, a[href], input, select, textarea, [contenteditable], [role="button"], [role="checkbox"], [role="link"]'

/**
 * 事件是不是落在行里的某个行内控件上；落在行自身上不算。
 * 网格的选中与按键、表格行与树节点的拖动都先问这一句：按在行里的按钮、链接、输入框上，是要操作它们，
 * 不是要选中、拖动这一行。
 */
export function fromInlineControl(target: EventTarget | null, row: Element | null): boolean {
  // 没有行、目标不是元素、或目标就是行自己：不算行内控件
  if (!row || !isHTMLElement(target) || target === row)
    return false
  const control = target.closest(INLINE_CONTROL)
  return control != null && control !== row && row.contains(control)
}
