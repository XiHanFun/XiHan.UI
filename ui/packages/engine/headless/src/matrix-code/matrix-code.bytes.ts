/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 四种二维码制共用的字节取法。

/**
 * 按 UTF-8 把字符串取成字节。
 * `for...of` 按码点走，成对的代理项合成一个码点；落单的代理项换成 U+FFFD——
 * 半个代理项不是合法码点，原样编出去得到的是一串解不开的字节。
 */
export function utf8Bytes(text: string): number[] {
  const out: number[] = []
  for (const char of text) {
    let code = char.codePointAt(0) ?? 0
    // 落单的代理项不是合法码点，换成替换字符 U+FFFD
    if (code >= 0xD800 && code <= 0xDFFF)
      code = 0xFFFD
    // 按码点大小取 1–4 个字节的 UTF-8 编码
    if (code < 0x80)
      out.push(code)
    else if (code < 0x800)
      out.push(0xC0 | (code >>> 6), 0x80 | (code & 0x3F))
    else if (code < 0x10000)
      out.push(0xE0 | (code >>> 12), 0x80 | ((code >>> 6) & 0x3F), 0x80 | (code & 0x3F))
    else
      out.push(0xF0 | (code >>> 18), 0x80 | ((code >>> 12) & 0x3F), 0x80 | ((code >>> 6) & 0x3F), 0x80 | (code & 0x3F))
  }
  return out
}
