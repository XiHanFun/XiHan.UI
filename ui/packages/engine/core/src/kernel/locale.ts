/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// locale 解析：把「作者没给 locale」这件事收敛成一条链，日期时间系组件共用。
import type { Scope } from './scope'
import { isSSR } from './guards'

/** 解析链走到底仍没有语言标记时用的兜底。 */
export const XH_FALLBACK_LOCALE = 'en-US'

/**
 * 宿主自己的语言标记；SSR 期与读不到时返回 undefined。
 * 给了 scope 就问它所属的那个 window，没给才问全局。
 */
export function hostLocale(scope?: Scope): string | undefined {
  // 任何一步读不到都当作没有宿主语言
  try {
    // 没给 scope 且在服务端：没有宿主语言
    if (!scope && isSSR())
      return undefined
    // 显式 Scope 读不到 Window 时不借 ambient realm；宿主语言本来就是可缺省输入。
    const win = scope ? scope.getWin() : window
    const tag = win.navigator?.language
    return typeof tag === 'string' && tag !== '' ? tag : undefined
  }
  catch {
    return undefined
  }
}

/** 语言标记的解析链：显式给的 → 宿主语言 → en-US。 */
export function resolveLocale(locale: string | undefined, scope?: Scope): string {
  return locale ?? hostLocale(scope) ?? XH_FALLBACK_LOCALE
}
