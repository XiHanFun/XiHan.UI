/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/**
 * 转义 HTML 文本内容里的 & < > " 四个字符。
 * 单引号不在其列：文本节点里它闭合不了任何东西，转了反而与规范的产出对不上。
 * 属性值另有 {@link escapeAttr}，那里单引号必须转。
 */
export function escapeText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * 转义属性值，使其无法闭合当前属性或引入新属性。
 * 在文本那套之上补上单引号：属性值也可能是单引号括起来的。
 */
export function escapeAttr(value: string): string {
  return stripControl(escapeText(value).replace(/'/g, '&#39;'))
}

/**
 * URL 里不必编码的字符：字母数字，加上这一串。
 * 它同时包含"本来就安全"和"保留作分隔符"两类——地址里出现的保留字符按它的分隔含义处理，
 * 编码掉反而会改变地址的意思。`%` 也在其中，已经编码过的地址不会被二次编码。
 */
const HREF_SAFE = new Set('-_.+!*\'(),%#@?=;:/&$~'.split(''))
const HREF_ALNUM = /[a-z0-9]/i

/**
 * 把地址编成可放进 href / src 的形式：不安全字符按 UTF-8 逐字节百分号编码。
 * 非 ASCII 一律走这条路，所以中文地址会被编成 %XX 串。
 * 不碰 `&` 与 `'`，它们留给 {@link escapeAttr} 按 HTML 规矩转。
 */
export function encodeHref(url: string): string {
  let out = ''
  // 按 UTF-8 字节处理：ASCII 字母数字与安全字符原样保留，其余一律百分号编码
  for (const byte of new TextEncoder().encode(url)) {
    const ch = String.fromCharCode(byte)
    out += byte < 0x80 && (HREF_ALNUM.test(ch) || HREF_SAFE.has(ch))
      ? ch
      : `%${byte.toString(16).toUpperCase().padStart(2, '0')}`
  }
  return out
}

const BACKSLASH_ESCAPE = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g

/** 去掉反斜杠转义，还原被转义的字面字符。 */
export function unescapeBackslash(text: string): string {
  return text.replace(BACKSLASH_ESCAPE, '$1')
}

const NAMED_REFS: Record<string, string> = {
  amp: '&',
  apos: '\'',
  colon: ':',
  gt: '>',
  lpar: '(',
  lt: '<',
  nbsp: ' ',
  newline: '\n',
  quot: '"',
  rpar: ')',
  semi: ';',
  sol: '/',
  tab: '\t',
}

const CHAR_REF = /&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z][a-z0-9]{1,31});?/gi
const SCHEME = /^([a-z][a-z0-9+.-]*):/i
const SAFE_SCHEMES = new Set(['http', 'https', 'mailto', 'tel'])

/** 控制字符。 */
function isControl(code: number): boolean {
  return code <= 0x1F || code === 0x7F || (code >= 0x80 && code <= 0x9F)
}

/**
 * 控制字符、各类空白与零宽字符。
 * 覆盖面必须不窄于 String.prototype.trim 的空白集合。
 */
function isInvisible(code: number): boolean {
  // 控制字符与普通空格
  if (isControl(code) || code === 0x20)
    return true
  // 不换行空格、软连字符、Ogham 空格、中等数学空格
  if (code === 0xA0 || code === 0xAD || code === 0x1680 || code === 0x205F)
    return true
  // 全角空格与字节序标记
  if (code === 0x3000 || code === 0xFEFF)
    return true
  // 各种宽度的空格、零宽字符与方向标记
  if (code >= 0x2000 && code <= 0x200F)
    return true
  // 行 / 段分隔符、方向控制符与窄不换行空格
  if (code >= 0x2028 && code <= 0x202F)
    return true
  return code >= 0x2060 && code <= 0x2064
}

/** 去掉所有控制字符，其余原样保留。 */
function stripControl(input: string): string {
  let out = ''
  // 逐个码点判断，保留非控制字符
  for (const ch of input) {
    if (!isControl(ch.codePointAt(0)!))
      out += ch
  }
  return out
}

/** 去掉控制字符、各类空白与零宽字符，其余原样保留。 */
function stripInvisible(input: string): string {
  let out = ''
  // 逐个码点判断，保留可见字符
  for (const ch of input) {
    if (!isInvisible(ch.codePointAt(0)!))
      out += ch
  }
  return out
}

/** 把数字与具名字符引用还原成字面字符。 */
function decodeCharRefs(input: string): string {
  return input.replace(CHAR_REF, (whole: string, body: string) => {
    // 具名引用查表，查不到就保留原文；数字引用继续往下走
    if (body[0] !== '#')
      return NAMED_REFS[body.toLowerCase()] ?? whole
    const code = body[1] === 'x' || body[1] === 'X'
      ? Number.parseInt(body.slice(2), 16)
      : Number.parseInt(body.slice(1), 10)
    // 码位不是数字或超出 Unicode 范围：保留原文
    if (!Number.isFinite(code) || code < 0 || code > 0x10FFFF)
      return whole
    // 码位不能转成字符时会抛错：同样保留原文
    try {
      return String.fromCodePoint(code)
    }
    catch {
      return whole
    }
  })
}

/** 百分号解码，遇到非法序列返回原串。 */
function decodePercent(input: string): string {
  // 没有百分号就不用解码
  if (!input.includes('%'))
    return input
  // 含非法序列时 decodeURIComponent 会抛错：返回原串
  try {
    return decodeURIComponent(input)
  }
  catch {
    return input
  }
}

/** 反复解码并剥掉不可见字符，直到不再变化。 */
function normalize(raw: string): string {
  let current = raw
  // 最多解三轮，对付多层嵌套编码
  for (let round = 0; round < 3; round++) {
    const next = stripInvisible(decodeCharRefs(decodePercent(current)))
    // 这一轮没有变化：已经解到底，提前结束
    if (next === current)
      break
    current = next
  }
  return current
}

/**
 * 校验 URL 协议：放行 http / https / mailto / tel 以及无协议的相对路径与锚点，
 * 其余返回 null。
 *
 * 先定下输出串，再拿输出串本身去校验。校验一个串、返回另一个串的话，
 * 两者在字符集合上的任何差异都是一条绕过路径。
 */
export function safeUrl(raw: string): string | null {
  const out = stripInvisible(raw)
  // 全是不可见字符的地址等于没有地址
  if (out === '')
    return null
  // 原串和归一化后的串各验一遍，任何一个带非白名单协议都拒绝
  for (const candidate of [out, normalize(out)]) {
    const scheme = SCHEME.exec(candidate)
    // 有协议且不在白名单里：拒绝
    if (scheme && !SAFE_SCHEMES.has(scheme[1]!.toLowerCase()))
      return null
  }
  return out
}
