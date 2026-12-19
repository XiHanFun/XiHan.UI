/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 不依赖 DOM 的 HTML 切分：开始标签、结束标签与文字；注释、doctype 与处理指令跳过；
// script、style 这类原始文本元素的内容整段作为一个文字单元交出；文字里的字符引用解码。

/** 切分出的一个单元。 */
export type HtmlToken
  = | { readonly kind: 'start', readonly name: string, readonly attrs: ReadonlyMap<string, string>, readonly selfClosing: boolean }
    | { readonly kind: 'end', readonly name: string }
    | { readonly kind: 'text', readonly text: string, readonly raw: boolean }

/** 内容按原始文本处理、直到同名结束标签的元素。 */
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript', 'plaintext'])

/** 常用的具名字符引用。 */
const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: '\'',
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  middot: '·',
  bull: '•',
  times: '×',
  divide: '÷',
  yen: '¥',
  euro: '€',
  deg: '°',
  plusmn: '±',
  sect: '§',
  para: '¶',
  laquo: '«',
  raquo: '»',
}

const ENTITY = /&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);?/gi

/** 解码文字里的字符引用；认不出的原样保留，码位不合法的换成替换字符。 */
export function decodeEntities(text: string): string {
  // 没有 & 就不可能有字符引用，直接原样返回
  if (!text.includes('&'))
    return text
  return text.replace(ENTITY, (whole, body: string) => {
    // 数字引用：十进制或十六进制取码位，码位非法（零、超范围、代理区）时换成替换字符
    if (body.startsWith('#')) {
      const code = body[1] === 'x' || body[1] === 'X' ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10)
      return Number.isInteger(code) && code > 0 && code <= 0x10FFFF && !(code >= 0xD800 && code <= 0xDFFF) ? String.fromCodePoint(code) : '�'
    }
    // 命名引用必须以分号结尾才解码，没有分号的原样保留；名字不在表里的同样原样保留
    if (!whole.endsWith(';'))
      return whole
    const name = body.toLowerCase()
    // 只认表自己的键：constructor 这类原型上的名字不算
    return Object.hasOwn(NAMED_ENTITIES, name) ? NAMED_ENTITIES[name] as string : whole
  })
}

/** 是不是能作为标签名开头的字符（英文字母）。 */
function isNameStart(char: string | undefined): boolean {
  return char !== undefined && /[a-z]/i.test(char)
}

/** 是不是 HTML 里的空白字符（空格、制表、换行、回车、换页）。 */
function isSpace(char: string | undefined): boolean {
  return char === ' ' || char === '\t' || char === '\n' || char === '\r' || char === '\f'
}

/** 把 HTML 串切成单元。不合规范的写法尽量按浏览器的宽松方式读，读不懂的 `<` 当作文字。 */
export function tokenizeHtml(html: string): HtmlToken[] {
  const tokens: HtmlToken[] = []
  const length = html.length
  let index = 0
  let text = ''
  // 把攒着的文字作为一个文字单元交出去，同时解码字符引用；没攒到文字就什么都不做
  const flushText = (): void => {
    if (text !== '') {
      tokens.push({ kind: 'text', text: decodeEntities(text), raw: false })
      text = ''
    }
  }
  // 从某处起跳过一段标记，返回标记之后的位置；标记一直没出现就跳到末尾
  const skipPast = (marker: string, from: number): number => {
    const end = html.indexOf(marker, from)
    return end < 0 ? length : end + marker.length
  }

  // 逐字符扫描：不是 < 的攒进文字缓冲，各种以 < 开头的结构分别处理
  while (index < length) {
    const char = html[index]
    // 普通字符：先攒着，遇到标签再一并交出
    if (char !== '<') {
      text += char
      index++
      continue
    }
    // 注释：整段跳过，不产生单元
    if (html.startsWith('<!--', index)) {
      flushText()
      index = skipPast('-->', index + 4)
      continue
    }
    // CDATA 段：整段跳过
    if (html.startsWith('<![CDATA[', index)) {
      flushText()
      index = skipPast(']]>', index + 9)
      continue
    }
    // 声明（如 doctype）与处理指令：跳到 > 为止
    if (html[index + 1] === '!' || html[index + 1] === '?') {
      flushText()
      index = skipPast('>', index + 2)
      continue
    }
    // 结束标签：读出标签名（小写），产生 end 单元，直到 > 之前的多余内容都忽略
    if (html[index + 1] === '/' && isNameStart(html[index + 2])) {
      flushText()
      let cursor = index + 2
      // 标签名到空白、斜杠或 > 为止
      while (cursor < length && !isSpace(html[cursor]) && html[cursor] !== '/' && html[cursor] !== '>')
        cursor++
      tokens.push({ kind: 'end', name: html.slice(index + 2, cursor).toLowerCase() })
      index = skipPast('>', cursor)
      continue
    }
    // < 后面不是字母：不是标签，当作普通文字里的一个字符
    if (!isNameStart(html[index + 1])) {
      text += char
      index++
      continue
    }

    flushText()
    let cursor = index + 1
    // 开始标签：先读标签名到空白、斜杠或 >
    while (cursor < length && !isSpace(html[cursor]) && html[cursor] !== '/' && html[cursor] !== '>')
      cursor++
    const name = html.slice(index + 1, cursor).toLowerCase()
    const attrs = new Map<string, string>()
    let selfClosing = false
    // 逐个读属性，直到标签结束（> 或 />）或输入耗尽
    for (;;) {
      // 跳过属性之间的空白与游离的斜杠（后面紧跟 > 的斜杠是自闭合标记，留给下面判断）
      while (cursor < length && (isSpace(html[cursor]) || (html[cursor] === '/' && html[cursor + 1] !== '>')))
        cursor++
      // 输入在标签中途结束：把已读到的属性算作这个标签
      if (cursor >= length)
        break
      // 遇到 >：标签结束
      if (html[cursor] === '>') {
        cursor++
        break
      }
      // 遇到 />：自闭合标签
      if (html[cursor] === '/' && html[cursor + 1] === '>') {
        selfClosing = true
        cursor += 2
        break
      }
      const nameStart = cursor
      // 属性名读到空白、等号、> 或自闭合标记为止
      while (cursor < length && !isSpace(html[cursor]) && html[cursor] !== '=' && html[cursor] !== '>' && !(html[cursor] === '/' && html[cursor + 1] === '>'))
        cursor++
      const attrName = html.slice(nameStart, cursor).toLowerCase()
      // 等号前允许有空白
      while (isSpace(html[cursor]))
        cursor++
      let value = ''
      // 有等号才有属性值，没有等号的属性（如 disabled）值为空串
      if (html[cursor] === '=') {
        cursor++
        // 等号后允许有空白
        while (isSpace(html[cursor]))
          cursor++
        const quote = html[cursor]
        // 带引号的值：读到配对的引号；引号没闭合时一直读到末尾
        if (quote === '"' || quote === '\'') {
          const end = html.indexOf(quote, cursor + 1)
          const stop = end < 0 ? length : end
          value = html.slice(cursor + 1, stop)
          cursor = stop + 1
        }
        else {
          const start = cursor
          // 不带引号的值：读到空白或 > 为止
          while (cursor < length && !isSpace(html[cursor]) && html[cursor] !== '>')
            cursor++
          value = html.slice(start, cursor)
        }
      }
      // 属性名为空的忽略；同名属性只认第一次出现的
      if (attrName !== '' && !attrs.has(attrName))
        attrs.set(attrName, decodeEntities(value))
    }
    index = cursor
    tokens.push({ kind: 'start', name, attrs, selfClosing })

    // 脚本、样式、文本框这类原始文本元素：内容不再按标签解析，直接到对应的结束标签为止
    if (RAW_TEXT.has(name) && !selfClosing) {
      const lower = html.toLowerCase()
      const close = lower.indexOf(`</${name}`, index)
      const stop = close < 0 ? length : close
      // 有内容才产生原始文字单元；然后补上这个元素的结束单元，并跳过结束标签
      if (stop > index)
        tokens.push({ kind: 'text', text: html.slice(index, stop), raw: true })
      tokens.push({ kind: 'end', name })
      index = close < 0 ? length : skipPast('>', close)
    }
  }
  flushText()
  return tokens
}
