/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 首字母/连打检索：把连续敲入的字符攒成查询串，用它在条目里找落点；停顿超时后重开一轮。

/** 两次按键间隔超过它就重开一轮。 */
const RESET_AFTER = 350

export interface TypeaheadOptions {
  /** 重开一轮的间隔毫秒，默认 350。 */
  timeout?: number
  /** 取当前时间戳，便于测试注入。 */
  now?: () => number
}

export interface Typeahead {
  /**
   * 收一个按键。返回本轮累计的查询串；该键不参与检索时返回 null。
   * 空格仅在缓冲区非空时参与检索。
   */
  push: (key: string) => string | null
  /** 丢弃当前缓冲（收起浮层、切换焦点组时调用）。 */
  clear: () => void
}

/** 单个可打印字符才参与检索。 */
function isTypeaheadKey(key: string, hasBuffer: boolean): boolean {
  // 不是单个字符的按键（Enter、方向键等）不参与；空格只在已经在连打时才算字符，开头的空格不进检索
  if (key.length !== 1)
    return false
  return key !== ' ' || hasBuffer
}

/** 创建连打检索缓冲：push 收字符并返回累积的查询串，距上次按键超过 timeout 就重新开始；clear 清空。 */
export function createTypeahead(options: TypeaheadOptions = {}): Typeahead {
  const { timeout = RESET_AFTER, now = () => Date.now() } = options
  let buffer = ''
  let last = 0

  return {
    // 收一个按键：返回累积的查询串，不参与检索的键返回 null
    push(key) {
      // 不参与检索的键：返回 null
      if (!isTypeaheadKey(key, buffer.length > 0))
        return null
      const at = now()
      // 距上次按键超时：丢掉旧缓冲，从这个字符重新开始
      buffer = at - last > timeout ? key : buffer + key
      last = at
      return buffer
    },
    // 清空缓冲与计时
    clear() {
      buffer = ''
      last = 0
    },
  }
}

/** 同一字符连打视为在该首字母的条目间轮换，而非匹配重复前缀。 */
function normalize(query: string): { needle: string, cycling: boolean } {
  const cycling = query.length > 1 && [...query].every(c => c === query[0])
  return { needle: cycling ? query[0]! : query, cycling }
}

/** 取条目用于检索的文本。 */
export type ItemTextFn = (el: HTMLElement) => string

export interface TypeaheadMatchOptions {
  /** 取条目文本；缺省取 textContent。 */
  text?: ItemTextFn
  /** 返回 true 表示该条目不可停留（禁用项）。 */
  skip?: (el: HTMLElement) => boolean
}

/**
 * 连打检索的匹配规则，与条目是 DOM 节点还是数据无关：在 count 个条目里自 `from` 起绕一圈，
 * 找第一个文本（去掉首尾空白、不分大小写）以查询串开头的条目。普通输入允许命中当前项，
 * 同一字符连打从下一项起轮换；from 为负表示还没有当前项。
 *
 * @returns 命中的下标；找不到返回 -1
 */
export function matchTypeaheadIndex(
  count: number,
  from: number,
  query: string,
  textAt: (index: number) => string,
  skip?: (index: number) => boolean,
): number {
  // 没有条目或没有查询串：-1
  if (!count || !query)
    return -1
  const { needle, cycling } = normalize(query)
  const target = needle.toLowerCase()

  // 连打轮换从下一个起步，正常输入允许命中当前项
  const start = cycling || from < 0 ? from + 1 : from
  // 从起点绕一圈，下标对 count 取模
  for (let i = 0; i < count; i++) {
    const index = (start + i + count) % count
    // 被跳过的条目（如禁用项）不参与
    if (skip?.(index))
      continue
    // 文本去掉首尾空白、不分大小写，以查询串开头就命中
    if (textAt(index).trim().toLowerCase().startsWith(target))
      return index
  }
  return -1
}

/**
 * 在条目里找查询串的落点，自 `from` 起绕一圈回来。
 * 找不到返回 null。
 */
export function matchTypeahead(
  items: readonly HTMLElement[],
  from: number,
  query: string,
  options: TypeaheadMatchOptions = {},
): HTMLElement | null {
  const { text = el => el.textContent ?? '', skip } = options
  const index = matchTypeaheadIndex(items.length, from, query, i => text(items[i]!), skip && (i => skip(items[i]!)))
  return index < 0 ? null : items[index]!
}
