/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 尺寸观察的能力探测。

/** 带 ResizeObserver 构造器的窗口；拿元素所属的那个，不拿全局的：元素可能在 iframe 里。 */
export interface ResizeObserverHost {
  readonly ResizeObserver?: typeof ResizeObserver
}

/**
 * 所属窗口有 ResizeObserver 就建一个，没有（jsdom、SSR、旧宿主）给 null，调用方照常走、只是不随尺寸重量。
 * 观察哪些元素、何时补观察与拆除由调用方管。
 */
export function createResizeObserver(win: ResizeObserverHost | null | undefined, callback: ResizeObserverCallback): ResizeObserver | null {
  const Observer = win?.ResizeObserver
  return typeof Observer === 'function' ? new Observer(callback) : null
}
