/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/**
 * Aztec 编码器：把一段文本算成布尔矩阵（ISO/IEC 24778）。
 *
 * 纯函数：不碰 DOM、不读全局，同样的入参恒给同一份矩阵。
 *
 * 高层编码只用三种字符模式——大写、小写、数字——外加二进制移位：大写字母与空格 5 位一个，
 * 小写字母 5 位一个（切过去要一个锁存），数字 4 位一个；其余字符（标点、控制字符、非 ASCII）成串走
 * 二进制移位，每字节 8 位。混合模式与标点模式没有实现：它们把标点压得更紧，同样的内容能落在更小的
 * 符号上；扫出来的内容不受影响。字节按 ISO 8859-1 取（读码器的缺省解释），Latin-1 以外整段按 UTF-8。
 *
 * 结构：从中心的牛眼向外一圈圈铺数据层，紧凑型 1–4 层（15–27 模块见方）、完整型 4–32 层
 * （23–151 模块见方，5 层起每 16 个模块插一道参考网格）；模式信息绕在牛眼外圈，记层数与数据字数。
 * 纠错是 GF(2^m) 上的里德-所罗门，m 随层数取 6 / 8 / 10 / 12，模式信息用 GF(16)。
 */

import { utf8Bytes } from './matrix-code.bytes'
import { createReedSolomon } from './matrix-code.reed-solomon'
import { MatrixValueError } from './matrix-code.value-error'

export interface AztecEncodeOptions {
  /** 纠错码字至少占总字数的百分比，缺省 33（规范推荐不低于 23% 再加 3 个字）。 */
  readonly eccPercent?: number
}

export interface AztecMatrix {
  /** 层数：紧凑型 1–4，完整型 4–32。 */
  readonly layers: number
  /** 是不是紧凑型。 */
  readonly compact: boolean
  /** 边长，模块。 */
  readonly size: number
  /** 数据字数（不含纠错）。 */
  readonly codewords: number
  /** 模块矩阵，[行][列]，true = 深色。 */
  readonly modules: readonly (readonly boolean[])[]
}

const DEFAULT_ECC_PERCENT = 33
const MAX_LAYERS = 32
const MAX_COMPACT_LAYERS = 4

/** 各层数的字宽（位），下标即层数；紧凑型与完整型同表。 */
const WORD_SIZE: readonly number[] = [
  4,
  6,
  6,
  8,
  8,
  8,
  8,
  8,
  8,
  10,
  10,
  10,
  10,
  10,
  10,
  10,
  10,
  10,
  10,
  10,
  10,
  10,
  10,
  12,
  12,
  12,
  12,
  12,
  12,
  12,
  12,
  12,
  12,
]

/** 各字宽的域：本原多项式与位宽；生成多项式都从 α¹ 起。 */
const FIELDS = {
  4: createReedSolomon(0x13, 1, 4),
  6: createReedSolomon(0x43, 1, 6),
  8: createReedSolomon(0x12D, 1, 8),
  10: createReedSolomon(0x409, 1, 10),
  12: createReedSolomon(0x1069, 1, 12),
} as const

type WordSize = keyof typeof FIELDS

/** 某层数的总位数。 */
function totalBitsInLayer(layers: number, compact: boolean): number {
  return ((compact ? 88 : 112) + 16 * layers) * layers
}

// ── 高层编码 ──

type Mode = 'upper' | 'lower' | 'digit'

/** 大写 / 小写模式里的几个控制码，5 位。 */
const UPPER_LL = 28
const LOWER_US = 28
const DL = 30
const BS = 31
/** 数字模式里的控制码，4 位。 */
const DIGIT_UL = 14
const DIGIT_US = 15
/** 二进制移位一次最多带的字节数：5 位长度 1–31，再多用 5 位 0 加 11 位 (n − 31)。 */
const BINARY_SHORT_MAX = 31
const BINARY_LONG_MAX = 31 + 2047

/** 是不是大写字母 A–Z。 */
function isUpper(b: number): boolean {
  return b >= 65 && b <= 90
}
/** 是不是小写字母 a–z。 */
function isLower(b: number): boolean {
  return b >= 97 && b <= 122
}
/** 是不是数字 0–9。 */
function isDigit(b: number): boolean {
  return b >= 48 && b <= 57
}
/** 三种字符模式之外的字节，只能走二进制移位。 */
function isBinary(b: number): boolean {
  return !(isUpper(b) || isLower(b) || isDigit(b) || b === 32)
}

class BitWriter {
  readonly bits: number[] = []
  /** 往位串尾部追加 value 的低 length 位，高位在前。 */
  append(value: number, length: number): void {
    for (let i = length - 1; i >= 0; i--)
      this.bits.push((value >>> i) & 1)
  }
}

/** 全在 Latin-1 内就逐字符取码点，否则 UTF-8。 */
function toBytes(text: string): number[] {
  // 只要有一个字符超出 Latin-1 就整段改取 UTF-8 字节
  for (const char of text) {
    if ((char.codePointAt(0) ?? 0) > 0xFF)
      return utf8Bytes(text)
  }
  return [...text].map(char => char.codePointAt(0)!)
}

/**
 * 高层编码：大写 / 小写 / 数字三种模式贪心切换，其余字节成串二进制移位。
 * 起始模式是大写；锁存换模式，移位只管一个字符（U/S）或一串字节（B/S）后回到原模式。
 */
function highLevelEncode(bytes: readonly number[]): number[] {
  const w = new BitWriter()
  let mode: Mode = 'upper'
  let i = 0
  // 逐字节编码：二进制字节走 B/S 成串移位，其余按当前模式查码；需要换模式时先写锁存码，不消耗字节，下一轮再处理同一个字节
  while (i < bytes.length) {
    const b = bytes[i]!
    // 不属于三种字符模式的字节：成串走二进制移位
    if (isBinary(b)) {
      // 数字模式里没有 B/S，先锁回大写
      if (mode === 'digit') {
        w.append(DIGIT_UL, 4)
        mode = 'upper'
      }
      let n = 0
      // 取连续的二进制字节，一次移位最多带 2078 个
      while (i + n < bytes.length && n < BINARY_LONG_MAX && isBinary(bytes[i + n]!)) n++
      w.append(BS, 5)
      // 长度 1–31 用 5 位直接记；更长就写 5 位 0，再用 11 位记 n − 31
      if (n <= BINARY_SHORT_MAX) {
        w.append(n, 5)
      }
      else {
        w.append(0, 5)
        w.append(n - 31, 11)
      }
      // 这 n 个字节各占 8 位原样写出，写完回到原来的模式
      for (let k = 0; k < n; k++) w.append(bytes[i + k]!, 8)
      i += n
      continue
    }
    // 大写模式：大写字母与空格直接写；遇到小写锁存到小写模式；其余（数字）锁存到数字模式
    if (mode === 'upper') {
      // 空格记 1，A–Z 记 2–27，各 5 位
      if (isUpper(b) || b === 32) {
        w.append(b === 32 ? 1 : b - 65 + 2, 5)
        i++
      }
      else if (isLower(b)) {
        w.append(UPPER_LL, 5)
        mode = 'lower'
      }
      else {
        w.append(DL, 5)
        mode = 'digit'
      }
      continue
    }
    // 小写模式：小写字母与空格直接写；大写字母用移位带过去；其余（数字）锁存到数字模式
    if (mode === 'lower') {
      // 空格记 1，a–z 记 2–27，各 5 位
      if (isLower(b) || b === 32) {
        w.append(b === 32 ? 1 : b - 97 + 2, 5)
        i++
      }
      else if (isUpper(b)) {
        // 小写模式没有回大写的锁存，一个大写字母用 U/S 移位带过去
        w.append(LOWER_US, 5)
        w.append(b - 65 + 2, 5)
        i++
      }
      else {
        w.append(DL, 5)
        mode = 'digit'
      }
      continue
    }
    // 数字模式
    if (isDigit(b) || b === 32) {
      w.append(b === 32 ? 1 : b - 48 + 2, 4)
      i++
    }
    else if (isUpper(b) && !(i + 1 < bytes.length && (isUpper(bytes[i + 1]!) || isLower(bytes[i + 1]!)))) {
      // 孤零零一个大写字母，移位带过去比锁存来回省
      w.append(DIGIT_US, 4)
      w.append(b - 65 + 2, 5)
      i++
    }
    else {
      // 其余是字母：先锁回大写模式，下一轮再按大写模式编
      w.append(DIGIT_UL, 4)
      mode = 'upper'
    }
  }
  return w.bits
}

// ── 位填充与纠错 ──

/**
 * 按字宽分组填充：一个字的前 m − 1 位全 0 就在末尾塞一个 1、全 1 就塞一个 0（原来那一位挤到下一个字），
 * 末尾不足一个字的用 1 补齐——读码器靠这条规则把全 0 / 全 1 的字与同步图形区分开。
 */
function stuffBits(bits: readonly number[], wordSize: number): number[] {
  const out: number[] = []
  const mask = (1 << wordSize) - 2
  // 每次取一个字宽的位凑成一个字，位串末尾不足的按 1 补
  for (let i = 0; i < bits.length; i += wordSize) {
    let word = 0
    for (let j = 0; j < wordSize; j++) {
      if (i + j >= bits.length || bits[i + j] === 1)
        word |= 1 << (wordSize - 1 - j)
    }
    // 前 m − 1 位全是 1：最后一位改写成 0 输出，原来那一位退到下一个字开头
    if ((word & mask) === mask) {
      appendWord(out, word & mask, wordSize)
      i--
    }
    else if ((word & mask) === 0) {
      // 前 m − 1 位全是 0：最后一位改写成 1 输出，原来那一位退到下一个字开头
      appendWord(out, word | 1, wordSize)
      i--
    }
    else {
      appendWord(out, word, wordSize)
    }
  }
  return out
}

/** 往位串尾部追加 value 的低 length 位，高位在前。 */
function appendWord(bits: number[], value: number, length: number): void {
  for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1)
}

/** 位串按字宽切成字，不足一字的尾巴丢弃（调用前已保证整字）。 */
function toWords(bits: readonly number[], wordSize: number): number[] {
  const words: number[] = []
  for (let i = 0; i + wordSize <= bits.length; i += wordSize) {
    let v = 0
    for (let j = 0; j < wordSize; j++) v = (v << 1) | bits[i + j]!
    words.push(v)
  }
  return words
}

/** 数据字后面补纠错字直到填满 totalBits；开头不足一字的余位用 0 占住。 */
function withCheckWords(dataBits: readonly number[], totalBits: number, wordSize: WordSize): number[] {
  const totalWords = Math.floor(totalBits / wordSize)
  const data = toWords(dataBits, wordSize)
  const ecc = FIELDS[wordSize].remainder(data, totalWords - data.length)
  const out: number[] = Array.from<number>({ length: totalBits % wordSize }).fill(0)
  // 先写数据字，再写纠错字
  for (const word of data) appendWord(out, word, wordSize)
  for (const word of ecc) appendWord(out, word, wordSize)
  return out
}

/** 模式信息：紧凑型 2 位层数 + 6 位字数，完整型 5 位 + 11 位；各自补 GF(16) 纠错到 28 / 40 位。 */
function modeMessage(compact: boolean, layers: number, words: number): number[] {
  const w = new BitWriter()
  // 紧凑型：2 位层数 − 1 加 6 位字数 − 1，共 8 位，补 GF(16) 纠错到 28 位；完整型走下面的 5 位 + 11 位
  if (compact) {
    w.append(layers - 1, 2)
    w.append(words - 1, 6)
    return withCheckWords(w.bits, 28, 4)
  }
  w.append(layers - 1, 5)
  w.append(words - 1, 11)
  return withCheckWords(w.bits, 40, 4)
}

// ── 布局 ──

type Grid = boolean[][]

/** 画中心牛眼：自中心起每隔一圈画一圈深色方环，size 是牛眼半径（紧凑型 5、完整型 7），再在外圈四角标出方向。 */
function drawBullsEye(grid: Grid, center: number, size: number): void {
  const set = (x: number, y: number): void => {
    grid[y]![x] = true
  }
  // 半径 i 的深色方环：四条边各画一遍
  for (let i = 0; i < size; i += 2) {
    for (let j = center - i; j <= center + i; j++) {
      set(j, center - i)
      set(j, center + i)
      set(center - i, j)
      set(center + i, j)
    }
  }
  // 牛眼外圈四角的方向标记
  set(center - size, center - size)
  set(center - size + 1, center - size)
  set(center - size, center - size + 1)
  set(center + size, center - size)
  set(center + size, center - size + 1)
  set(center + size, center + size - 1)
}

/** 把模式信息写进牛眼外圈：顺时针自上边左端起，上、右、下、左四边各一段；紧凑型每边 7 位共 28 位，完整型每边 10 位共 40 位。 */
function drawModeMessage(grid: Grid, compact: boolean, size: number, bits: readonly number[]): void {
  const center = Math.floor(size / 2)
  const set = (x: number, y: number): void => {
    grid[y]![x] = true
  }
  // 紧凑型：每边 7 位，紧贴牛眼外圈（距中心 5）
  if (compact) {
    // 四边各取 7 位：上边自左向右、右边自上向下、下边自右向左、左边自下向上
    for (let i = 0; i < 7; i++) {
      const offset = center - 3 + i
      if (bits[i])
        set(offset, center - 5)
      if (bits[i + 7])
        set(center + 5, offset)
      if (bits[20 - i])
        set(offset, center + 5)
      if (bits[27 - i])
        set(center - 5, offset)
    }
    return
  }
  // 完整型：每边 10 位，距中心 7；第 5 位之后要多跳一格，让开中心那条参考网格线
  for (let i = 0; i < 10; i++) {
    const offset = center - 5 + i + Math.floor(i / 5)
    // 顺序同紧凑型：上、右、下、左各取一位
    if (bits[i])
      set(offset, center - 7)
    if (bits[i + 10])
      set(center + 7, offset)
    if (bits[29 - i])
      set(offset, center + 7)
    if (bits[39 - i])
      set(center - 7, offset)
  }
}

/**
 * 编码入口。内容超出 32 层容量时抛 RangeError。
 * @example
 * aztecEncode('Hello') // 紧凑型 1 层，15×15
 */
export function aztecEncode(text: string, options: AztecEncodeOptions = {}): AztecMatrix {
  const eccPercent = options.eccPercent ?? DEFAULT_ECC_PERCENT
  const bits = highLevelEncode(toBytes(text))
  const eccBits = Math.floor((bits.length * eccPercent) / 100) + 11
  const totalSizeBits = bits.length + eccBits

  let compact = true
  let layers = 0
  let totalBits = 0
  let wordSize: WordSize = 6
  let stuffed: number[] | undefined
  // 从最小的紧凑型 1 层起逐层试，找第一个既装得下数据又放得下纠错的规格
  for (let i = 0; ; i++) {
    // 试到 32 层还装不下：报错而不是截断，截断会得到一张半截内容的码
    if (i > MAX_LAYERS)
      throw new MatrixValueError('capacity-exceeded', `内容 ${text.length} 个字符编成 ${bits.length} 位，超出 Aztec 32 层的容量；截断会得到一张扫得出、但内容是半截的码`)
    // i 为 0–3 对应紧凑型 1–4 层；从 4 起是完整型，层数就等于 i
    compact = i <= MAX_COMPACT_LAYERS - 1
    layers = compact ? i + 1 : i
    totalBits = totalBitsInLayer(layers, compact)
    // 这一层的总位数装不下数据加纠错：换更大的一层
    if (totalSizeBits > totalBits)
      continue
    const size = WORD_SIZE[layers]! as WordSize
    // 字宽随层数变；字宽没变就沿用上次的位填充结果
    if (stuffed === undefined || wordSize !== size) {
      wordSize = size
      stuffed = stuffBits(bits, wordSize)
    }
    const usable = totalBits - (totalBits % wordSize)
    // 紧凑型的字数字段只有 6 位，最多记 64 个字：超出就升级到完整型
    if (compact && stuffed.length > wordSize * 64)
      continue
    // 数据位加纠错位放得下，就定下这一层
    if (stuffed.length + eccBits <= usable)
      break
  }
  // 数据字后面补上纠错字，凑满这一层的总位数
  const message = withCheckWords(stuffed!, totalBits, wordSize)
  const words = stuffed!.length / wordSize
  // 模式信息记下层数与数据字数，读码器靠它还原
  const mode = modeMessage(compact, layers, words)

  // 完整型 5 层起每 16 个模块插一道参考网格，数据坐标要跳过网格所在的行列
  const baseSize = (compact ? 11 : 14) + layers * 4
  const map: number[] = Array.from<number>({ length: baseSize })
  let size: number
  // 紧凑型没有参考网格：逻辑坐标与实际坐标一致
  if (compact) {
    size = baseSize
    for (let i = 0; i < baseSize; i++) map[i] = i
  }
  else {
    size = baseSize + 1 + 2 * Math.floor((Math.floor(baseSize / 2) - 1) / 15)
    const origCenter = Math.floor(baseSize / 2)
    const center = Math.floor(size / 2)
    // 完整型每过 15 格多让出一格给参考网格：把逻辑坐标映射成实际坐标，自中心向两侧展开
    for (let i = 0; i < origCenter; i++) {
      const offset = i + Math.floor(i / 15)
      map[origCenter - i - 1] = center - offset - 1
      map[origCenter + i] = center + offset + 1
    }
  }

  const grid: Grid = Array.from({ length: size }, () => Array.from<boolean>({ length: size }).fill(false))
  const set = (x: number, y: number): void => {
    grid[y]![x] = true
  }
  // 数据一层层从里往外铺，每层四边各铺两行（列）
  for (let i = 0, rowOffset = 0; i < layers; i++) {
    const rowSize = (layers - i) * 4 + (compact ? 9 : 12)
    // 一层有四条边，每边 rowSize 对两位宽的模块；j 沿边走，k 是边内的两行（列）
    for (let j = 0; j < rowSize; j++) {
      const columnOffset = j * 2
      // k 取 0、1：同一位置上相邻的两个模块
      for (let k = 0; k < 2; k++) {
        // 四条边依次是左、下、右、上，每条边取该层位串里 rowSize * 2 位
        if (message[rowOffset + columnOffset + k])
          set(map[i * 2 + k]!, map[i * 2 + j]!)
        if (message[rowOffset + rowSize * 2 + columnOffset + k])
          set(map[i * 2 + j]!, map[baseSize - 1 - i * 2 - k]!)
        if (message[rowOffset + rowSize * 4 + columnOffset + k])
          set(map[baseSize - 1 - i * 2 - k]!, map[baseSize - 1 - i * 2 - j]!)
        if (message[rowOffset + rowSize * 6 + columnOffset + k])
          set(map[baseSize - 1 - i * 2 - j]!, map[i * 2 + k]!)
      }
    }
    // 一层共 rowSize * 8 位，下一层接着往后取
    rowOffset += rowSize * 8
  }

  // 数据层之外再画固定图形：模式信息、牛眼，完整型还有参考网格
  drawModeMessage(grid, compact, size, mode)
  const center = Math.floor(size / 2)
  // 紧凑型牛眼半径 5；完整型半径 7，并铺参考网格
  if (compact) {
    drawBullsEye(grid, center, 5)
  }
  else {
    drawBullsEye(grid, center, 7)
    // 参考网格：自中心向外每隔 16 格一条横竖线，线上隔格深色
    for (let i = 0, j = 0; i < Math.floor(baseSize / 2); i += 15, j += 16) {
      for (let k = center & 1; k < size; k += 2) {
        set(center - j, k)
        set(center + j, k)
        set(k, center - j)
        set(k, center + j)
      }
    }
  }

  return { layers, compact, size, codewords: words, modules: grid }
}
