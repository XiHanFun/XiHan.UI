/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RenderContext } from './context'
import type { LinkDefs } from './refs'
import type { RenderedInline } from './types'
import { footnoteNumber, footnoteSlug } from './context'
import { encodeHref, escapeAttr, escapeText, safeUrl, unescapeBackslash } from './escape'
import { normalizeLabel } from './refs'

const ESCAPABLE = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/
const AUTOLINK_URI = /^<([a-z][a-z0-9+.-]{1,31}:[^\s<>]*)>/i
const AUTOLINK_EMAIL = /^<([^\s<>@]+@[a-z0-9][a-z0-9.-]*\.[a-z]{2,})>/i
const WHITESPACE = /\s/
/** 标点：ASCII 标点与 Unicode 的标点、符号两类。 */
const PUNCTUATION = /[\p{P}\p{S}]/u
const MAX_DEPTH = 8
/** 引用式链接标签的字符数上限。 */
const MAX_REF_LABEL = 999

/** 只在这个位置试探的字符引用写法，尾分号必写。 */
const ENTITY = /&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z][a-z0-9]{1,31});/iy

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  apos: '\'',
  asymp: '≈',
  bull: '•',
  cent: '¢',
  copy: '©',
  dagger: '†',
  darr: '↓',
  deg: '°',
  divide: '÷',
  emsp: ' ',
  ensp: ' ',
  euro: '€',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
  ge: '≥',
  gt: '>',
  harr: '↔',
  hellip: '…',
  infin: '∞',
  laquo: '«',
  larr: '←',
  ldquo: '“',
  le: '≤',
  lsquo: '‘',
  lt: '<',
  mdash: '—',
  micro: 'µ',
  middot: '·',
  nbsp: ' ',
  ndash: '–',
  ne: '≠',
  para: '¶',
  plusmn: '±',
  pound: '£',
  quot: '"',
  raquo: '»',
  rarr: '→',
  rdquo: '”',
  reg: '®',
  rsquo: '’',
  sect: '§',
  sup2: '²',
  sup3: '³',
  thinsp: ' ',
  times: '×',
  trade: '™',
  uarr: '↑',
  yen: '¥',
}

interface Match {
  readonly html: string
  readonly end: number
}

interface LinkParts {
  readonly label: string
  readonly dest: string
  readonly title: string
  readonly end: number
}

/** 一段反引号：起点与个数。 */
interface TickRun {
  readonly start: number
  readonly len: number
}

/** 一段文本的扫描缓存：整串只扫一遍，「找到了」和「往后再也找不到」的结论都存起来查表。 */
interface Scanner {
  readonly src: string
  /** `[` 配对的 `]` 下标，不配对返回 -1。 */
  readonly labelClose: (open: number) => number
  /** start 处这段反引号的个数与收尾段起点，配不上返回 null。 */
  readonly codeClose: (start: number) => { count: number, close: number } | null
  /** start 处这段反引号的结束下标（段末的下一位）。 */
  readonly tickRunEnd: (start: number) => number
  /** 从 from 起第一个 ch 的下标，没有返回 -1。 */
  readonly seek: (ch: string, from: number) => number
  /** 裸地址从 start 起扫到的结束下标。 */
  readonly destEnd: (start: number) => number
}

/** 为一段行内源文建扫描器：括号配对、反引号段、地址终点这些全串扫描结果都按需才算并缓存，避免每个位置重复扫。 */
function createScanner(src: string): Scanner {
  let pairs: Map<number, number> | undefined
  let runs: TickRun[] | undefined
  let runAt: Map<number, number> | undefined
  let runsByLen: Map<number, number[]> | undefined
  let destEnds: Int32Array | undefined
  const missing = new Map<string, number>()
  const hits = new Map<string, { from: number, at: number }>()

  /** 用一个栈把全串的方括号配对一遍，反斜杠转义的括号不算。 */
  const buildPairs = (): Map<number, number> => {
    const map = new Map<number, number>()
    const open: number[] = []
    // 反斜杠转义的括号不算：连同后一个字符跳过；[ 入栈，] 与最近一个未配对的 [ 成对，多余的 ] 忽略
    for (let i = 0; i < src.length; i++) {
      const ch = src[i]
      if (ch === '\\')
        i++
      else if (ch === '[')
        open.push(i)
      else if (ch === ']' && open.length > 0)
        map.set(open.pop()!, i)
    }
    return map
  }

  /** 切出全串的反引号段，并按段内个数归组。 */
  const buildRuns = (): void => {
    const list: TickRun[] = []
    const at = new Map<number, number>()
    const byLen = new Map<number, number[]>()
    // 扫出每一段连续的反引号，记下起点与个数
    for (let i = 0; i < src.length; i++) {
      // 不是反引号：跳过
      if (src[i] !== '`')
        continue
      let len = 0
      // 数出这一段连续反引号的个数
      while (src[i + len] === '`') len++
      const index = list.length
      // 段内每个下标都指回这一段
      for (let k = 0; k < len; k++) at.set(i + k, index)
      list.push({ start: i, len })
      const peers = byLen.get(len)
      // 个数相同的段归成一组，找收尾时只在同组里找
      if (peers === undefined)
        byLen.set(len, [index])
      else
        peers.push(index)
      i += len - 1
    }
    runs = list
    runAt = at
    runsByLen = byLen
  }

  /** 从右往左给每个下标算出裸地址的终点：空白与控制符停下，成对的圆括号整对跳过。 */
  const buildDestEnds = (): Int32Array => {
    const len = src.length
    const ends = new Int32Array(len + 1)
    ends[len] = len
    // 从右往左推：每个位置的终点由它右边的结果决定
    for (let i = len - 1; i >= 0; i--) {
      const ch = src[i]!
      // 反斜杠转义下一个字符：终点沿用再往后一位的结果
      if (ch === '\\' && i + 1 < len)
        ends[i] = ends[i + 2]!
      // 右括号、空白与控制符：地址到这里为止
      else if (ch === ')' || WHITESPACE.test(ch) || ch.codePointAt(0)! < 0x20)
        ends[i] = i
      // 左括号：它后面的地址正好停在右括号上就整对跳过，否则按普通字符
      else if (ch === '(')
        ends[i] = src[ends[i + 1]!] === ')' ? ends[ends[i + 1]! + 1]! : ends[i + 1]!
      else
        ends[i] = ends[i + 1]!
    }
    return ends
  }

  /** 有序数组里第一个大于 index 的元素。 */
  const firstAfter = (sorted: readonly number[], index: number): number | undefined => {
    let lo = 0
    let hi = sorted.length
    // 二分：找第一个大于 index 的元素
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (sorted[mid]! <= index)
        lo = mid + 1
      else
        hi = mid
    }
    return sorted[lo]
  }

  return {
    src,

    // 返回与 open 处方括号配对的右方括号下标，没有配对返回 -1
    labelClose(open) {
      pairs ??= buildPairs()
      return pairs.get(open) ?? -1
    },

    // 找 start 处这段反引号的收尾：返回 { 个数, 收尾段起点 }，找不到返回 null
    codeClose(start) {
      // 反引号段表首次用到才建
      if (runAt === undefined)
        buildRuns()
      const index = runAt!.get(start)
      // start 不在任何反引号段里
      if (index === undefined)
        return null
      const run = runs![index]!
      // 从 start 到段尾的个数；start 落在段中间时只算后半截
      const count = run.start + run.len - start
      const peers = runsByLen!.get(count)
      // 后面没有个数相同的段：没有收尾
      if (peers === undefined)
        return null
      const next = firstAfter(peers, index)
      return next === undefined ? null : { count, close: runs![next]!.start }
    },

    // 返回 start 所在那段反引号的末尾下标
    tickRunEnd(start) {
      // 反引号段表首次用到才建
      if (runAt === undefined)
        buildRuns()
      const index = runAt!.get(start)
      // start 不在反引号段里：只前进一格
      if (index === undefined)
        return start + 1
      const run = runs![index]!
      return run.start + run.len
    },

    // 从 from 起找字符 ch 第一次出现的位置，没有返回 -1；结果按字符缓存，避免反复扫全串
    seek(ch, from) {
      const gone = missing.get(ch)
      // 之前从更早的位置找过都没有：这次起点更靠后，也一定没有
      if (gone !== undefined && from >= gone)
        return -1
      const hit = hits.get(ch)
      // 上次找到的位置还在这次起点之后：直接复用
      if (hit !== undefined && from >= hit.from && from <= hit.at)
        return hit.at
      const at = src.indexOf(ch, from)
      // 记下这次的结果，下次相近的查询可以直接用
      if (at === -1)
        missing.set(ch, from)
      else
        hits.set(ch, { from, at })
      return at
    },

    // 返回 start 处裸地址的终点下标
    destEnd(start) {
      destEnds ??= buildDestEnds()
      return destEnds[start]!
    },
  }
}

/** 匹配行内代码：起止反引号数量相同。 */
function matchCode(sc: Scanner, start: number): { content: string, end: number } | null {
  const found = sc.codeClose(start)
  // 没有个数相同的收尾反引号：不是行内代码
  if (found === null)
    return null
  let content = sc.src.slice(start + found.count, found.close).replace(/\n/g, ' ')
  // 内容首尾各有一个空格且不全是空格：各剥掉一个
  if (content.length > 2 && content.startsWith(' ') && content.endsWith(' ') && content.trim() !== '')
    content = content.slice(1, -1)
  return { content, end: found.close + found.count }
}

/** 匹配尖括号自动链接，协议不过白名单则不成链接。 */
function matchAutolink(sc: Scanner, start: number): Match | null {
  const rest = sc.src.slice(start)
  const uri = AUTOLINK_URI.exec(rest)
  // 绝对 URI 形态的自动链接
  if (uri) {
    const href = safeUrl(uri[1]!)
    // 协议不在白名单：不成链接
    if (href === null)
      return null
    return { html: `<a href="${escapeAttr(encodeHref(href))}">${escapeText(uri[1]!)}</a>`, end: start + uri[0]!.length }
  }
  const mail = AUTOLINK_EMAIL.exec(rest)
  // 邮箱形态的自动链接，按 mailto 校验
  if (mail) {
    const href = safeUrl(`mailto:${mail[1]!}`)
    // 协议不在白名单：不成链接
    if (href === null)
      return null
    return { html: `<a href="${escapeAttr(encodeHref(href))}">${escapeText(mail[1]!)}</a>`, end: start + mail[0]!.length }
  }
  return null
}

/** 圈出圆括号里的目标地址：地址是 [from, to)，end 是收尾之后的下标。 */
function scanDestination(sc: Scanner, start: number): { from: number, to: number, end: number } | null {
  // 尖括号包着的地址
  if (sc.src[start] === '<') {
    const close = sc.seek('>', start + 1)
    // 没有右尖括号：不成立
    if (close === -1)
      return null
    const angle = sc.seek('<', start + 1)
    const newline = sc.seek('\n', start + 1)
    // 尖括号里出现 < 或换行：不成立
    if ((angle !== -1 && angle < close) || (newline !== -1 && newline < close))
      return null
    return { from: start + 1, to: close, end: close + 1 }
  }
  const to = sc.destEnd(start)
  return { from: start, to, end: to }
}

/** 匹配 `[标签](地址 "标题")`，标签的右方括号由调用方给出。 */
function matchInlineLink(sc: Scanner, start: number, labelEnd: number): LinkParts | null {
  const src = sc.src
  // 右方括号后面不紧跟左圆括号：不是行内写法
  if (src[labelEnd + 1] !== '(')
    return null
  let i = labelEnd + 2
  // 左圆括号后的空白跳过
  while (i < src.length && WHITESPACE.test(src[i]!)) i++
  const destination = scanDestination(sc, i)
  // 地址写坏了：不成立
  if (destination === null)
    return null
  i = destination.end
  const beforeTitle = i
  let titleFrom = 0
  let titleTo = 0
  // 地址之后的空白跳过
  while (i < src.length && WHITESPACE.test(src[i]!)) i++
  // 地址与引号之间隔着空白才是标题，紧挨着的引号不算
  if (i > beforeTitle && (src[i] === '"' || src[i] === '\'')) {
    const close = sc.seek(src[i]!, i + 1)
    // 标题没有收尾引号：不成立
    if (close === -1)
      return null
    titleFrom = i + 1
    titleTo = close
    i = close + 1
    // 标题之后的空白跳过
    while (i < src.length && WHITESPACE.test(src[i]!)) i++
  }
  // 最后必须是右圆括号收尾
  if (src[i] !== ')')
    return null
  return {
    label: src.slice(start + 1, labelEnd),
    dest: unescapeBackslash(src.slice(destination.from, destination.to)),
    title: titleTo === 0 ? '' : unescapeBackslash(src.slice(titleFrom, titleTo)),
    end: i + 1,
  }
}

/** 匹配引用式链接的三种写法：`[标签][键]`、`[标签][]`、`[标签]`，键去定义表里查。 */
function matchRefLink(sc: Scanner, start: number, labelEnd: number, defs: LinkDefs): LinkParts | null {
  // 没有任何定义，或标签长得超出上限：不用去查
  if (defs.size === 0 || labelEnd - start - 1 > MAX_REF_LABEL)
    return null
  const label = sc.src.slice(start + 1, labelEnd)
  let key = label
  let end = labelEnd + 1
  // 写成 [标签][键] 形态：再找后一对方括号
  if (sc.src[labelEnd + 1] === '[') {
    const keyEnd = sc.labelClose(labelEnd + 1)
    // 键的方括号没有配对或太长：不成立
    if (keyEnd === -1 || keyEnd - labelEnd - 2 > MAX_REF_LABEL)
      return null
    const written = sc.src.slice(labelEnd + 2, keyEnd)
    // 键为空（[标签][]）时沿用标签本身去查
    key = written === '' ? label : written
    end = keyEnd + 1
  }
  const def = defs.get(normalizeLabel(unescapeBackslash(key)))
  return def === undefined ? null : { label, dest: def.dest, title: def.title, end }
}

/** 匹配一处链接：先按行内写法试，不成再按引用写法试。 */
function matchLink(sc: Scanner, start: number, defs: LinkDefs): LinkParts | null {
  const labelEnd = sc.labelClose(start)
  // 方括号没有配对：不是链接
  if (labelEnd === -1)
    return null
  return matchInlineLink(sc, start, labelEnd) ?? matchRefLink(sc, start, labelEnd, defs)
}

/** 拼 title 属性，没标题就不拼。 */
function titleAttr(title: string): string {
  return title === '' ? '' : ` title="${escapeAttr(title)}"`
}

/** 渲染图片；地址不过白名单时返回 null。 */
function renderImage(link: LinkParts): string | null {
  const src = safeUrl(link.dest)
  return src === null
    ? null
    : `<img src="${escapeAttr(encodeHref(src))}" alt="${escapeAttr(unescapeBackslash(link.label))}"${titleAttr(link.title)}>`
}

/** 数字字符引用转字面字符，越界与代理区码位一律转成替换符。 */
function decodeNumeric(body: string): string {
  const hex = body[1] === 'x' || body[1] === 'X'
  const code = Number.parseInt(hex ? body.slice(2) : body.slice(1), hex ? 16 : 10)
  // 不是数字、是 0、超出范围、落在代理区：一律换成替换符
  if (!Number.isFinite(code) || code === 0 || code > 0x10FFFF || (code >= 0xD800 && code <= 0xDFFF))
    return '�'
  return String.fromCodePoint(code)
}

/** 匹配 start 处的字符引用，认不出返回 null。 */
function matchEntity(src: string, start: number): { value: string, end: number } | null {
  ENTITY.lastIndex = start
  const found = ENTITY.exec(src)
  // 这里不是合法的字符引用
  if (found === null)
    return null
  const body = found[1]!
  const value = body[0] === '#' ? decodeNumeric(body) : NAMED_ENTITIES[body]
  return value === undefined ? null : { value, end: start + found[0]!.length }
}

/** 行内引用 `[@甲]`、`[@甲; @乙]`：来源 id 不含空白、分号、逗号与右方括号，分隔用分号或逗号。 */
const CITATION = /\[@([^\s;,\]]+)((?:[ \t]*[;,][ \t]*@[^\s;,\]]+)*)\]/y
const CITATION_ID = /@([^\s;,\]]+)/g
/** 脚注引用 `[^标签]`。 */
const FOOTNOTE_REF = /\[\^([^\]\s]+)\]/y
/** 行内公式最长扫这么远：再长的不是行内公式，也免得满屏美元符号时来回扫。 */
const MAX_INLINE_MATH = 2000
/** GFM 扩展自动链接：http(s):// 或 www. 起头，到空白或 `<` 为止。 */
const BARE_LINK = /(?:https?:\/\/|www\.)[\p{L}\p{N}_-][^\s<]*/iuy
/** 裸地址末尾不算进链接的标点：GFM 那一串，加上全角与中文标点（句号、右括号等）。 */
const BARE_TRAILING = /(?:[?!.,:*_~'"]|(?![\0-\x7F])\p{P})$/u
const BARE_TRAILING_ENTITY = /&[a-z0-9]+;$/i
/** 裸地址只在这些字符之后起头：行首、空白与强调符、左圆括号。 */
const BARE_BEFORE = /[\s*_~(]/

/** 匹配 start 处的行内引用，返回来源 id 列表。 */
function matchCitation(src: string, start: number): { ids: string[], end: number } | null {
  CITATION.lastIndex = start
  const found = CITATION.exec(src)
  // 这里不是行内引用
  if (found === null)
    return null
  const ids = [found[1]!, ...[...found[2]!.matchAll(CITATION_ID)].map(match => match[1]!)]
  return { ids, end: start + found[0]!.length }
}

/** 匹配 start 处的脚注引用。 */
function matchFootnoteRef(src: string, start: number): { label: string, end: number } | null {
  FOOTNOTE_REF.lastIndex = start
  const found = FOOTNOTE_REF.exec(src)
  return found === null ? null : { label: normalizeLabel(found[1]!), end: start + found[0]!.length }
}

/**
 * 匹配 start 处的行内公式：`$…$` 或行内的 `$$…$$`。
 * 开符号后不能是空白；单个美元符号的闭符号前不能是空白、后面不能紧跟数字，
 * 「花了 $5 和 $10」这类金额不成公式。公式不跨行。
 */
function matchMath(src: string, start: number): { tex: string, display: boolean, end: number } | null {
  const display = src[start + 1] === '$'
  const from = start + (display ? 2 : 1)
  // 开符号后没有内容或紧跟空白：不成公式
  if (from >= src.length || WHITESPACE.test(src[from]!))
    return null
  const limit = Math.min(src.length, from + MAX_INLINE_MATH)
  // 在长度上限内往后找闭符号
  for (let i = from; i < limit; i++) {
    const ch = src[i]!
    // 反斜杠转义下一个字符：连同它跳过
    if (ch === '\\') {
      i++
      continue
    }
    // 公式不跨行
    if (ch === '\n')
      return null
    // 不是美元符号：继续往后
    if (ch !== '$')
      continue
    // 行内 $$…$$：只认 $$ 收尾
    if (display) {
      // 找到 $$：中间有内容才成立，空公式不算
      if (src[i + 1] === '$')
        return i > from ? { tex: src.slice(from, i), display, end: i + 2 } : null
      continue
    }
    // 单个 $：闭符号前不是空白、后面不紧跟数字才收尾，避免把金额当公式
    if (!WHITESPACE.test(src[i - 1]!) && !/\d/.test(src[i + 1] ?? ''))
      return { tex: src.slice(from, i), display, end: i + 1 }
  }
  return null
}

/** 匹配 start 处的裸地址，末尾的标点与多出来的右圆括号不算进去。 */
function matchBareLink(src: string, start: number): { url: string, end: number } | null {
  // 前一个字符不是允许的边界（空白、强调标记、左括号）：地址是别的单词的一部分，不认
  if (start > 0 && !BARE_BEFORE.test(src[start - 1]!))
    return null
  BARE_LINK.lastIndex = start
  const found = BARE_LINK.exec(src)
  // 这里不是裸地址的样子
  if (found === null)
    return null
  let url = found[0]!
  // 从末尾往回削，直到削不动为止
  while (true) {
    // 末尾是不该算进地址的标点
    if (BARE_TRAILING.test(url)) {
      url = url.slice(0, -1)
      continue
    }
    const entity = BARE_TRAILING_ENTITY.exec(url)
    // 末尾像字符引用（如 &amp;）：整段削掉
    if (entity !== null) {
      url = url.slice(0, -entity[0]!.length)
      continue
    }
    // 右圆括号多于左圆括号：多出来的那个是外面的
    if (url.endsWith(')') && url.split(')').length > url.split('(').length) {
      url = url.slice(0, -1)
      continue
    }
    break
  }
  // www. 之后至少还得有一段带点的域名
  if (/^www\.[^.]*$/i.test(url) || /^https?:\/\/$/i.test(url))
    return null
  return { url, end: start + url.length }
}

/** 在占位节点里放一个行内挂点，节点带下标与降级内容。 */
function inlineSlot(ctx: RenderContext, inline: RenderedInline, attrs: string, fallback: string): string {
  const index = ctx.inlines.length
  ctx.inlines.push(inline)
  return `<span data-md-inline="${index}"${attrs}>${escapeText(fallback)}</span>`
}

/** 脚注角标：链到定义，首次引用带回链要找的 id。 */
function footnoteRef(ctx: RenderContext, label: string): string {
  const n = footnoteNumber(ctx, label)
  const slug = escapeAttr(footnoteSlug(label))
  const prefix = escapeAttr(ctx.idPrefix)
  const first = !ctx.referenced.has(label)
  ctx.referenced.add(label)
  const id = first ? ` id="${prefix}fnref-${slug}"` : ''
  return `<sup data-footnote-ref><a href="#${prefix}fn-${slug}"${id}>${n}</a></sup>`
}

/** 一段强调标记：还没被吃掉的标记字符数，以及要吐在这段两侧的标签。 */
export interface DelimRun {
  readonly ch: string
  /** 这段的原始长度，配对的三倍数规则按它算。 */
  readonly origin: number
  count: number
  readonly canOpen: boolean
  readonly canClose: boolean
  /** 这段在输出块数组里的槽位。 */
  slot: number
  pre: string
  post: string
  /** 已被别的配对越过，不再参与配对。 */
  dead: boolean
}

/** 下标越界（行首、行尾）也算空白。 */
function isWhitespaceAt(src: string, index: number): boolean {
  return index < 0 || index >= src.length || WHITESPACE.test(src[index]!)
}

/** 下标越界不算标点。 */
function isPunctuationAt(src: string, index: number): boolean {
  return index >= 0 && index < src.length && PUNCTUATION.test(src[index]!)
}

/** 建一段强调标记，两侧字符决定它能开、能闭还是两者都不能。 */
export function makeDelim(src: string, start: number, end: number): DelimRun {
  const beforeSpace = isWhitespaceAt(src, start - 1)
  const beforePunct = isPunctuationAt(src, start - 1)
  const afterSpace = isWhitespaceAt(src, end)
  const afterPunct = isPunctuationAt(src, end)
  const left = !afterSpace && (!afterPunct || beforeSpace || beforePunct)
  const right = !beforeSpace && (!beforePunct || afterSpace || afterPunct)
  const ch = src[start]!
  return {
    ch,
    origin: end - start,
    count: end - start,
    canOpen: ch === '_' ? left && (!right || beforePunct) : left,
    canClose: ch === '_' ? right && (!left || afterPunct) : right,
    slot: 0,
    pre: '',
    post: '',
    dead: false,
  }
}

/** 这一对能不能配：同一种标记，且两侧长度之和不是三的倍数（除非两边都是）。 */
function canPair(opener: DelimRun, closer: DelimRun): boolean {
  // 起始标记已作废、已用完、种类不同或不能作起始：配不上
  if (opener.dead || opener.count === 0 || opener.ch !== closer.ch || !opener.canOpen)
    return false
  // 起始只能开、收尾只能收，没有歧义：直接配
  if (!closer.canOpen && !opener.canClose)
    return true
  // 两侧原始长度之和不是 3 的倍数：可以配
  if ((opener.origin + closer.origin) % 3 !== 0)
    return true
  // 和是 3 的倍数时，只有两边自己都是 3 的倍数才配
  return opener.origin % 3 === 0 && closer.origin % 3 === 0
}

/** 取强调标记对应的开闭标签：波浪号是删除线，两个标记是加粗，一个是斜体。 */
function emphasisTags(ch: string, count: number): readonly [string, string] {
  // 波浪号：删除线
  if (ch === '~')
    return ['<del>', '</del>']
  return count === 2 ? ['<strong>', '</strong>'] : ['<em>', '</em>']
}

/**
 * 逐个收尾标记往回找最近的可用起始标记，配上就各吃掉一到两个字符并记下标签，
 * 被跨过的标记作废，找不到起始标记的位置记下来不再重复回溯。
 */
function processEmphasis(delims: readonly DelimRun[]): void {
  const bottoms = new Map<string, number>()
  let closerIndex = 0
  // 每个收尾标记依次找起始标记；配上后同一个收尾可能还有剩余，继续找
  while (closerIndex < delims.length) {
    const closer = delims[closerIndex]!
    // 已作废、不能收尾或已用完：跳过
    if (closer.dead || !closer.canClose || closer.count === 0) {
      closerIndex++
      continue
    }
    const key = `${closer.ch}${closer.origin % 3}${closer.canOpen ? 1 : 0}`
    const bottom = bottoms.get(key) ?? -1
    let openerIndex = closerIndex - 1
    // 往回找第一个配得上的起始标记，不越过回溯下限
    while (openerIndex > bottom && !canPair(delims[openerIndex]!, closer)) openerIndex--
    // 找不到起始标记：记下下限，同类标记不再重复回溯
    if (openerIndex <= bottom) {
      bottoms.set(key, closerIndex - 1)
      // 只能收尾的标记找不到起始就作废，不再当别人的起始
      if (!closer.canOpen)
        closer.dead = true
      closerIndex++
      continue
    }
    const opener = delims[openerIndex]!
    const count = closer.ch === '~' || (closer.count >= 2 && opener.count >= 2) ? 2 : 1
    const [open, close] = emphasisTags(closer.ch, count)
    opener.count -= count
    closer.count -= count
    opener.post = open + opener.post
    closer.pre += close
    // 被这一对夹在中间的标记全部作废
    for (let k = openerIndex + 1; k < closerIndex; k++) delims[k]!.dead = true
  }
}

interface Parsed {
  readonly html: string
  /** 这段里出没出过链接，链接不许套链接要靠它判。 */
  readonly hasLink: boolean
}

/** 行内语法转 HTML：文本先转义再插标记，强调标记攒到最后统一配对。 */
function parseInline(src: string, ctx: RenderContext, depth: number, inLink = false): Parsed {
  // 嵌套太深：整段当普通文本转义，不再解析
  if (depth > MAX_DEPTH)
    return { html: escapeText(src), hasLink: false }
  const sc = createScanner(src)
  const parts: string[] = []
  const delims: DelimRun[] = []
  let hasLink = false
  let text = ''
  // text 结尾的连续空格数，攒字符时顺手维护
  let spaces = 0
  let i = 0
  // 把攒着的普通文本转义后收进输出
  const flush = (): void => {
    // 有攒下的文本才收
    if (text !== '') {
      parts.push(escapeText(text))
      text = ''
    }
    spaces = 0
  }
  const emit = (html: string): void => {
    flush()
    parts.push(html)
  }
  // 硬换行：先吃掉文本尾部的空格，再输出 <br>
  const hardBreak = (): void => {
    let end = text.length
    // 往回找尾部空格的起点
    while (end > 0 && text[end - 1] === ' ') end--
    // 有尾部空格才截掉
    if (end < text.length)
      text = text.slice(0, end)
    emit('<br>\n')
  }
  // 主循环：按当前字符的种类尝试各种行内语法，都不成立就当普通字符攒进 text
  while (i < src.length) {
    const ch = src[i]!
    // 反斜杠：后面是换行就硬换行，是可转义的标点就当字面字符
    if (ch === '\\') {
      const next = src[i + 1]
      // 反斜杠加换行：硬换行
      if (next === '\n') {
        hardBreak()
        i += 2
        continue
      }
      // 转义标点：按字面收下，不再当标记
      if (next !== undefined && ESCAPABLE.test(next)) {
        text += next
        spaces = next === ' ' ? spaces + 1 : 0
        i += 2
        continue
      }
    }
    // 换行：行尾攒了两个以上空格是硬换行，否则保留为软换行
    if (ch === '\n') {
      // 行尾两个以上空格：硬换行
      if (spaces >= 2) {
        hardBreak()
      }
      else {
        text += '\n'
        spaces = 0
      }
      i++
      continue
    }
    // & 开头：认得出是字符引用就解码成字面文本
    if (ch === '&') {
      const entity = matchEntity(src, i)
      // 是合法的字符引用
      if (entity !== null) {
        text += entity.value
        spaces = 0
        i = entity.end
        continue
      }
    }
    // 反引号：先试行内代码
    if (ch === '`') {
      const code = matchCode(sc, i)
      // 找到收尾：输出行内代码
      if (code) {
        emit(`<code>${escapeText(code.content)}</code>`)
        i = code.end
        continue
      }
      // 配不上收尾：整段反引号按字面量收下，扫描从整段之后继续
      const runEnd = sc.tickRunEnd(i)
      text += src.slice(i, runEnd)
      spaces = 0
      i = runEnd
      continue
    }
    // 尖括号：先试自动链接
    if (ch === '<') {
      const auto = matchAutolink(sc, i)
      // 是自动链接
      if (auto) {
        emit(auto.html)
        hasLink = true
        i = auto.end
        continue
      }
    }
    // [@ 开头：先试行内引用
    if (ch === '[' && src[i + 1] === '@') {
      const citation = matchCitation(src, i)
      // 是行内引用
      if (citation !== null) {
        emit(inlineSlot(
          ctx,
          { kind: 'citation', sourceIds: citation.ids },
          ` data-md-citation="${escapeAttr(citation.ids.join(' '))}"`,
          `[${citation.ids.join(', ')}]`,
        ))
        i = citation.end
        continue
      }
    }
    // [^ 开头：先试脚注引用
    if (ch === '[' && src[i + 1] === '^') {
      const ref = matchFootnoteRef(src, i)
      // 是脚注引用
      if (ref !== null) {
        emit(footnoteRef(ctx, ref.label))
        i = ref.end
        continue
      }
    }
    // 美元符号：先试行内公式
    if (ch === '$') {
      const math = matchMath(src, i)
      // 是行内公式
      if (math !== null) {
        emit(inlineSlot(
          ctx,
          { kind: 'math', source: math.tex, display: math.display },
          ` data-md-math="${math.display ? 'display' : 'inline'}"`,
          math.tex,
        ))
        i = math.end
        continue
      }
      // 配不上的美元符号连着的一串整段按字面量收下，`$$` 不会被拆成两次试探
      const run = src[i + 1] === '$' ? 2 : 1
      text += src.slice(i, i + run)
      spaces = 0
      i += run
      continue
    }
    // 裸地址：开关打开、不在链接标签里、以 h / w 开头才试
    if (ctx.bareLinks && !inLink && (ch === 'h' || ch === 'H' || ch === 'w' || ch === 'W')) {
      const bare = matchBareLink(src, i)
      const href = bare === null ? null : safeUrl(/^www\./i.test(bare.url) ? `http://${bare.url}` : bare.url)
      // 地址通过协议校验才成链接
      if (bare !== null && href !== null) {
        emit(`<a href="${escapeAttr(encodeHref(href))}">${escapeText(bare.url)}</a>`)
        hasLink = true
        i = bare.end
        continue
      }
    }
    // ![ 开头：先试图片
    if (ch === '!' && src[i + 1] === '[') {
      const link = matchLink(sc, i + 1, ctx.defs)
      const html = link === null ? null : renderImage(link)
      // 图片地址通过校验才输出
      if (html !== null && link !== null) {
        emit(html)
        i = link.end
        continue
      }
    }
    // [ 开头：先试链接
    if (ch === '[') {
      const link = matchLink(sc, i, ctx.defs)
      const href = link === null ? null : safeUrl(link.dest)
      // 地址通过协议校验才成链接
      if (link !== null && href !== null) {
        const inner = parseInline(link.label, ctx, depth + 1, true)
        // 标签里又出现了链接
        if (inner.hasLink) {
          // 链接不许套链接：外层退回字面方括号，里层那条链接照常留着
          emit(`[${inner.html}]`)
          hasLink = true
          i = sc.labelClose(i) + 1
          continue
        }
        emit(`<a href="${escapeAttr(encodeHref(href))}"${titleAttr(link.title)}>${inner.html}</a>`)
        hasLink = true
        i = link.end
        continue
      }
    }
    // * _ ~ 强调标记：先收集成标记段，等全串扫完统一配对
    if (ch === '*' || ch === '_' || ch === '~') {
      let end = i
      // 数出连续的标记个数
      while (src[end] === ch) end++
      // 波浪号只认成对的两个，其余长度整段当字面量
      if (ch !== '~' || end - i === 2) {
        const delim = makeDelim(src, i, end)
        // 既不能开也不能收：当字面字符
        if (delim.canOpen || delim.canClose) {
          flush()
          delim.slot = parts.length
          parts.push('')
          delims.push(delim)
          i = end
          continue
        }
      }
      text += src.slice(i, end)
      spaces = 0
      i = end
      continue
    }
    text += ch
    spaces = ch === ' ' ? spaces + 1 : 0
    i++
  }
  flush()
  processEmphasis(delims)
  // 把标记段占的位置换成最终文本：收尾标签 + 没配上的标记字符 + 起始标签
  for (const delim of delims)
    parts[delim.slot] = delim.pre + delim.ch.repeat(delim.count) + delim.post
  return { html: parts.join(''), hasLink }
}

/** 行内语法转 HTML。 */
export function renderInline(src: string, ctx: RenderContext, depth = 0): string {
  return parseInline(src, ctx, depth).html
}
