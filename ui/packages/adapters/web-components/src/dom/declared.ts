/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 作者写在角色节点上的身份声明。写坏了或没写就按文档序补：手写 HTML 时按顺序排下来本身就是声明。

/** index 属性写的下标；没写、空串或不是数时退回文档序，小数去掉小数部分。 */
export function declaredIndex(el: Element, position: number): number {
  const raw = el.getAttribute('index')
  // 没写或写成空串：退回文档序位置
  if (raw == null || raw.trim() === '')
    return position
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? Math.trunc(parsed) : position
}

/** attr 写的取值落在 choices 里就用它，否则按文档序取第 position 个，超出的都算最后一个。 */
export function declaredChoice<T extends string>(el: Element, attr: string, choices: readonly T[], position: number): T {
  const raw = el.getAttribute(attr)?.trim()
  // 写的取值在备选里就用它
  if (raw && (choices as readonly string[]).includes(raw))
    return raw as T
  return choices[Math.min(position, choices.length - 1)]!
}
