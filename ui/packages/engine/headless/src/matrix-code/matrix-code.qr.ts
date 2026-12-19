/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/**
 * QR 码编码器：把一段文本算成布尔矩阵（ISO/IEC 18004）。
 *
 * 纯函数：不碰 DOM、不读全局、不掷随机数，同样的入参恒给同一份矩阵。
 *
 * 只走字节模式——内容一律按 UTF-8 取字节、每字节编成 8 位。数字模式与字母数字模式没有实现：
 * 它们把纯数字 / 纯大写字母压得更紧，同样的内容能落在更小的版本上。这里不做压缩，
 * 纯数字串因此可能选到比理论最小值更大的版本；扫出来的内容不受影响。
 *
 * gs1 模式在字节模式段前放一个"FNC1 首位"指示符（0101），读码器据此把内容当 GS1 元素串解释；
 * 变长 AI 之间的分隔就是内容里的 GS（U+001D）字节，字节模式原样带过去。
 */

import { utf8Bytes } from './matrix-code.bytes'
import { createReedSolomon } from './matrix-code.reed-solomon'
import { MatrixValueError } from './matrix-code.value-error'

/** 纠错级别，可恢复的码字比例依次约为 7% / 15% / 25% / 30%。 */
export type QrLevel = 'L' | 'M' | 'Q' | 'H'

/** 最大版本，每边 177 个模块。 */
export const QR_MAX_VERSION = 40

export interface QrMatrix {
  /** 实际用到的版本，1-40。 */
  readonly version: number
  /** 每边模块数，恒等于 4 × version + 17。 */
  readonly count: number
  /** 编码用的纠错级别。 */
  readonly level: QrLevel
  /** 选中的掩模编号 0-7。 */
  readonly mask: number
  /** 模块矩阵，[行][列]，true = 深色。 */
  readonly modules: readonly (readonly boolean[])[]
}

// ── 规格表 ──
// 下标即版本号，0 位补位不用。

/** 每个纠错块的纠错码字数。 */
const ECC_PER_BLOCK: Record<QrLevel, readonly number[]> = {
  L: [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  M: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  Q: [0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  H: [0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
}

/** 纠错块数。 */
const BLOCK_COUNT: Record<QrLevel, readonly number[]> = {
  L: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  M: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  Q: [0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  H: [0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
}

/** 格式信息里代表纠错级别的两位。 */
const LEVEL_BITS: Record<QrLevel, number> = { L: 1, M: 0, Q: 3, H: 2 }

/** 字节模式的模式指示符。 */
const MODE_BYTE = 0b0100
/** FNC1 首位的模式指示符：放在字节模式段之前，占 4 位。 */
const MODE_FNC1_FIRST = 0b0101

export interface QrEncodeOptions {
  /** GS1 QR：在字节模式段前放 FNC1 首位指示符。 */
  readonly gs1?: boolean
}

/** QR 的域：本原多项式 0x11D，生成多项式从 α⁰ 起。 */
const RS = createReedSolomon(0x11D, 0)

// 罚分权重：连续同色、同色 2×2 块、疑似定位图形、深色占比失衡。
const PENALTY_RUN = 3
const PENALTY_BLOCK = 3
const PENALTY_FINDER_LIKE = 40
const PENALTY_BALANCE = 10

// ── 位与字节 ──

/** 取 value 的第 index 位（0 = 最低位）。 */
function bitAt(value: number, index: number): boolean {
  return ((value >>> index) & 1) !== 0
}

/** 往位串尾部追加 value 的低 length 位，高位在前。 */
function appendBits(bits: number[], value: number, length: number): void {
  for (let i = length - 1; i >= 0; i--)
    bits.push((value >>> i) & 1)
}

// ── 容量 ──

/** 除功能图形外可写的模块数，即数据位数（含末尾的余数位）。 */
function rawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64
  // 2 版起有校正图形：扣掉它们占的模块
  if (version >= 2) {
    const alignCount = Math.floor(version / 7) + 2
    result -= (25 * alignCount - 10) * alignCount - 55
    // 7 版起还有两块版本信息，各 18 格共 36 格
    if (version >= 7)
      result -= 36
  }
  return result
}

/** 该版本的总码字数（数据码字 + 纠错码字）。 */
function totalCodewords(version: number): number {
  return Math.floor(rawDataModules(version) / 8)
}

/** 该版本该级别能放的数据位数，已扣掉全部纠错码字。 */
function dataCapacityBits(version: number, level: QrLevel): number {
  const blocks = BLOCK_COUNT[level][version]!
  const ecc = ECC_PER_BLOCK[level][version]!
  return (totalCodewords(version) - blocks * ecc) * 8
}

/** 字节模式的字符计数指示符位数。 */
function charCountBits(version: number): number {
  return version < 10 ? 8 : 16
}

/** 该版本该级别在字节模式下能装的最大字节数；gs1 模式多占 4 位的 FNC1 指示符。 */
export function qrCapacityBytes(version: number, level: QrLevel, gs1 = false): number {
  return Math.floor((dataCapacityBits(version, level) - (gs1 ? 4 : 0) - 4 - charCountBits(version)) / 8)
}

/** 选能装下这么多字节的最小版本；一个都装不下就抛错。 */
function pickVersion(byteLength: number, level: QrLevel, gs1: boolean): number {
  // 自 1 版起逐版试，第一个装得下的就是最小版本
  for (let version = 1; version <= QR_MAX_VERSION; version++) {
    // 这一版的字节容量装得下就用它
    if (byteLength <= qrCapacityBytes(version, level, gs1))
      return version
  }
  throw new MatrixValueError(
    'capacity-exceeded',
    `内容 ${byteLength} 字节，超出 ${QR_MAX_VERSION} 版 ${level} 级纠错的上限 `
    + `${qrCapacityBytes(QR_MAX_VERSION, level, gs1)} 字节；截断会得到一张扫得出、但内容是半截的码`,
  )
}

// ── 纠错与交错 ──

/** 数据码字分块、逐块算纠错码字，再按规格交错成最终码字序列。 */
function addEccAndInterleave(data: readonly number[], version: number, level: QrLevel): number[] {
  const blockCount = BLOCK_COUNT[level][version]!
  const eccLen = ECC_PER_BLOCK[level][version]!
  const rawCodewords = totalCodewords(version)
  // 前 shortBlockCount 块少一个数据码字
  const shortBlockCount = blockCount - rawCodewords % blockCount
  const shortBlockLen = Math.floor(rawCodewords / blockCount)

  const blocks: number[][] = []
  // 分块：前 shortBlockCount 块比后面的少一个数据码字；每块各自算纠错码字
  for (let i = 0, taken = 0; i < blockCount; i++) {
    const dataLen = shortBlockLen - eccLen + (i < shortBlockCount ? 0 : 1)
    const chunk = data.slice(taken, taken + dataLen)
    taken += dataLen
    const ecc = RS.remainder(chunk, eccLen)
    // 短块尾部补一个占位字节让各块等长，交错时按下标跳过它
    if (i < shortBlockCount)
      chunk.push(0)
    blocks.push(chunk.concat(ecc))
  }

  const out: number[] = []
  // 交错：按下标依次取各块的数据码字，取完再取各块的纠错码字
  for (let i = 0; i < blocks[0]!.length; i++) {
    // 同一个下标上，依次取每一块的字节
    for (let j = 0; j < blockCount; j++) {
      // 短块在数据末尾补过一个占位字节让各块等长，轮到它时跳过
      if (i !== shortBlockLen - eccLen || j >= shortBlockCount)
        out.push(blocks[j]![i]!)
    }
  }
  return out
}

// ── 矩阵 ──

interface Grid {
  readonly size: number
  readonly modules: boolean[][]
  /** 功能图形与格式 / 版本信息占用的格子，数据不许铺进去、掩模也不翻它们。 */
  readonly reserved: boolean[][]
}

/** 写一个功能格并占位；越界坐标直接丢弃，定位图形的分隔带靠这一条自然裁掉。 */
function setFunction(grid: Grid, row: number, col: number, dark: boolean): void {
  // 越界的格子丢弃：分隔带伸出符号边界的部分就这样裁掉
  if (row < 0 || row >= grid.size || col < 0 || col >= grid.size)
    return
  grid.modules[row]![col] = dark
  grid.reserved[row]![col] = true
}

/** 校正图形的中心坐标表，行列共用。 */
export function qrAlignmentPositions(version: number): number[] {
  // 1 版没有校正图形
  if (version === 1)
    return []
  const count = Math.floor(version / 7) + 2
  const size = 4 * version + 17
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2
  const result = [6]
  // 自最后一个中心（size − 7）按等间距往回排，每个都插在 6 的后面，结果就是升序
  for (let pos = size - 7; result.length < count; pos -= step)
    result.splice(1, 0, pos)
  return result
}

/** 7×7 定位图形连同外围一圈分隔带。 */
function drawFinder(grid: Grid, row: number, col: number): void {
  // 9×9 范围按到中心的棋盘距离上色：0、1、3 深色，2 是浅色环，4 是外围分隔带
  for (let dr = -4; dr <= 4; dr++) {
    for (let dc = -4; dc <= 4; dc++) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc))
      setFunction(grid, row + dr, col + dc, dist !== 2 && dist !== 4)
    }
  }
}

/** 5×5 校正图形。 */
function drawAlignment(grid: Grid, row: number, col: number): void {
  // 5×5：中心与最外圈深色，中间一圈浅色
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++)
      setFunction(grid, row + dr, col + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1)
  }
}

/** 时序图形、三个定位图形、全部校正图形。 */
function drawFunctionPatterns(grid: Grid, version: number): void {
  const { size } = grid
  // 时序图形先画：与定位图形重叠的那几格随后被分隔带覆盖
  for (let i = 0; i < size; i++) {
    setFunction(grid, 6, i, i % 2 === 0)
    setFunction(grid, i, 6, i % 2 === 0)
  }
  drawFinder(grid, 3, 3)
  drawFinder(grid, 3, size - 4)
  drawFinder(grid, size - 4, 3)

  const positions = qrAlignmentPositions(version)
  const last = positions.length - 1
  // 校正图形按坐标表的行列组合摆放
  for (let i = 0; i <= last; i++) {
    for (let j = 0; j <= last; j++) {
      // 三个角上的校正图形会压在定位图形上，跳过
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0))
        continue
      drawAlignment(grid, positions[i]!, positions[j]!)
    }
  }
}

/** 格式信息：5 位数据 + 10 位 BCH 校验，掩去 0x5412 后写两份。 */
function drawFormat(grid: Grid, level: QrLevel, mask: number): void {
  const { size } = grid
  const data = (LEVEL_BITS[level] << 3) | mask
  let rem = data
  // 5 位数据后补 10 位 BCH 校验：用生成式 0x537 做移位除法，余数即校验位
  for (let i = 0; i < 10; i++)
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
  const bits = ((data << 10) | rem) ^ 0x5412

  // 第一份：左上定位图形的右侧与下方
  for (let i = 0; i <= 5; i++)
    setFunction(grid, i, 8, bitAt(bits, i))
  setFunction(grid, 7, 8, bitAt(bits, 6))
  setFunction(grid, 8, 8, bitAt(bits, 7))
  setFunction(grid, 8, 7, bitAt(bits, 8))
  // 第一份的后 6 位：沿第 8 行自第 5 列写到第 0 列
  for (let i = 9; i < 15; i++)
    setFunction(grid, 8, 14 - i, bitAt(bits, i))

  // 第二份：右上与左下
  for (let i = 0; i < 8; i++)
    setFunction(grid, 8, size - 1 - i, bitAt(bits, i))
  for (let i = 8; i < 15; i++)
    setFunction(grid, size - 15 + i, 8, bitAt(bits, i))
  // 恒为深色的那一格
  setFunction(grid, size - 8, 8, true)
}

/** 版本信息：6 位版本号 + 12 位 BCH 校验，7 版起才有，写两份。 */
function drawVersion(grid: Grid, version: number): void {
  const { size } = grid
  let rem = version
  // 6 位版本号后补 12 位 BCH 校验：用生成式 0x1F25 做移位除法
  for (let i = 0; i < 12; i++)
    rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25)
  const bits = (version << 12) | rem

  // 18 位在右上与左下各写一块 3×6，行列互换就是两份
  for (let i = 0; i < 18; i++) {
    const bit = bitAt(bits, i)
    const far = size - 11 + i % 3
    const near = Math.floor(i / 3)
    setFunction(grid, near, far, bit)
    setFunction(grid, far, near, bit)
  }
}

/**
 * 按码字铺放次序走遍全部非功能格：两列一组、自右向左，方向逐组翻转。
 * `bit` 是这一格在码字位串里的下标，`bit >>> 3` 即它属于第几个码字。
 */
function forEachDataModule(
  size: number,
  reserved: readonly (readonly boolean[])[],
  visit: (row: number, col: number, bit: number) => void,
): void {
  let bit = 0
  // 每组两列，自最右一组向左；到第 6 列（时序图形）整列让开
  for (let right = size - 1; right >= 1; right -= 2) {
    // 第 6 列是时序图形，整列跳过
    if (right === 6)
      right = 5
    for (let vert = 0; vert < size; vert++) {
      // 一组里先右列再左列
      for (let j = 0; j < 2; j++) {
        const col = right - j
        const upward = ((right + 1) & 2) === 0
        const row = upward ? size - 1 - vert : vert
        // 功能格不放码字；bit 是数据格的序号，按铺放次序递增
        if (!reserved[row]![col]) {
          visit(row, col, bit)
          bit++
        }
      }
    }
  }
}

/** 码字按铺放次序写进非功能格；铺不满的余数位留浅色。 */
function placeCodewords(grid: Grid, codewords: readonly number[]): void {
  const limit = codewords.length * 8
  forEachDataModule(grid.size, grid.reserved, (row, col, bit) => {
    // 超过码字总位数的是余数位，留浅色
    if (bit < limit)
      grid.modules[row]![col] = bitAt(codewords[bit >>> 3]!, 7 - (bit & 7))
  })
}

/**
 * 该版本里功能图形与格式 / 版本信息占住的格子。
 * 照常铺一遍功能格取占位表；格式信息占哪几格与它的内容无关，级别与掩模给什么都一样。
 */
function reservedModules(version: number): boolean[][] {
  const size = 4 * version + 17
  const grid: Grid = {
    size,
    modules: Array.from({ length: size }, () => Array.from<boolean>({ length: size }).fill(false)),
    reserved: Array.from({ length: size }, () => Array.from<boolean>({ length: size }).fill(false)),
  }
  drawFunctionPatterns(grid, version)
  drawFormat(grid, 'M', 0)
  // 7 版起才有版本信息
  if (version >= 7)
    drawVersion(grid, version)
  return grid.reserved
}

/** 一片方形区域被底色盖住后的损伤量。 */
export interface QrDamage {
  /** 盖住的模块数。 */
  readonly modules: number
  /** 受损码字数：一个码字只要有一位落在区里，整个码字都算读不回来。 */
  readonly codewords: number
  /** 该版本的总码字数（数据 + 纠错）。 */
  readonly total: number
  /** 区里有没有功能图形，含格式信息与版本信息。 */
  readonly hitsFunctionPatterns: boolean
}

/**
 * 算一片方形区域被底色盖住后压掉了多少模块、多少码字。
 * 坐标与边长的单位都是模块，原点在码面左上角，不含静区。
 *
 * 区里的深浅一律按读不回来算：读码器不知道那片是 logo，取到什么用什么，
 * 盖住的浅色模块碰巧读对也只是碰巧。
 */
export function qrDamage(version: number, top: number, left: number, side: number): QrDamage {
  const size = 4 * version + 17
  const reserved = reservedModules(version)
  const total = totalCodewords(version)
  const bottom = top + side
  const right = left + side

  const damaged = new Set<number>()
  forEachDataModule(size, reserved, (row, col, bit) => {
    // 只算落在方框内的数据格，把它们所属的码字记进集合去重
    if (row < top || row >= bottom || col < left || col >= right)
      return
    const index = bit >>> 3
    // 末尾凑不满一个码字的余数位不承载内容，不计进损伤
    if (index < total)
      damaged.add(index)
  })

  let hits = false
  // 方框里只要压到一格功能图形（定位、时序、校正、格式与版本信息）就记下
  for (let row = top; row < bottom && !hits; row++) {
    // 逐格查是否压到功能格，碰到一格就停
    for (let col = left; col < right; col++) {
      if (reserved[row]?.[col] === true) {
        hits = true
        break
      }
    }
  }

  return { modules: side * side, codewords: damaged.size, total, hitsFunctionPatterns: hits }
}

/** 掩模条件：成立的格子翻色。 */
function maskCondition(mask: number, row: number, col: number): boolean {
  // 八种掩模公式，成立的格子翻色；行列都从 0 起算
  switch (mask) {
    case 0: return (row + col) % 2 === 0
    case 1: return row % 2 === 0
    case 2: return col % 3 === 0
    case 3: return (row + col) % 3 === 0
    case 4: return (Math.floor(col / 3) + Math.floor(row / 2)) % 2 === 0
    case 5: return (row * col) % 2 + (row * col) % 3 === 0
    case 6: return ((row * col) % 2 + (row * col) % 3) % 2 === 0
    default: return ((row + col) % 2 + (row * col) % 3) % 2 === 0
  }
}

/** 按掩模翻非功能格；异或运算自逆，同一个掩模跑两遍即还原。 */
function applyMask(grid: Grid, mask: number): void {
  for (let row = 0; row < grid.size; row++) {
    for (let col = 0; col < grid.size; col++) {
      // 功能格不翻
      if (!grid.reserved[row]![col] && maskCondition(mask, row, col))
        grid.modules[row]![col] = !grid.modules[row]![col]
    }
  }
}

/** 把一段游程接进长度历史；首段前面按浅色边界补一整边。 */
function pushRun(size: number, runLength: number, history: number[]): void {
  const value = history[0] === 0 ? runLength + size : runLength
  history.pop()
  history.unshift(value)
}

/** 历史里的 1:1:3:1:1 深浅比例出现了几次。 */
function countFinderLike(history: readonly number[]): number {
  const unit = history[1]!
  const core = unit > 0
    && history[2] === unit && history[3] === unit * 3 && history[4] === unit && history[5] === unit
  return (core && history[0]! >= unit * 4 && history[6]! >= unit ? 1 : 0)
    + (core && history[6]! >= unit * 4 && history[0]! >= unit ? 1 : 0)
}

/** 收尾一条扫描线：末段后面按浅色边界补一整边再数一次。 */
function finishLine(size: number, runColor: boolean, runLength: number, history: number[]): number {
  let tail = runLength
  // 末段是深色：先结清它，再把后面的浅色边界补成一整边
  if (runColor) {
    pushRun(size, tail, history)
    tail = 0
  }
  tail += size
  pushRun(size, tail, history)
  return countFinderLike(history)
}

/** 一条扫描线的连续同色罚分与疑似定位图形罚分。 */
function scanLine(size: number, cellAt: (i: number) => boolean): number {
  let result = 0
  let runColor = false
  let runLength = 0
  const history = [0, 0, 0, 0, 0, 0, 0]
  // 逐格数连续同色的长度：满 5 个罚 3 分，之后每多一个罚 1 分；游程换色时把刚结束的游程记进历史
  for (let i = 0; i < size; i++) {
    // 与进行中的游程同色：游程加长
    if (cellAt(i) === runColor) {
      runLength++
      if (runLength === 5)
        result += PENALTY_RUN
      else if (runLength > 5)
        result++
    }
    else {
      pushRun(size, runLength, history)
      // 浅色游程刚结束：此刻历史末端可能凑成疑似定位图形（深浅 1:1:3:1:1）
      if (!runColor)
        result += countFinderLike(history) * PENALTY_FINDER_LIKE
      runColor = cellAt(i)
      runLength = 1
    }
  }
  return result + finishLine(size, runColor, runLength, history) * PENALTY_FINDER_LIKE
}

/** 整张矩阵的罚分，越低越好。 */
function penaltyScore(grid: Grid): number {
  const { size, modules } = grid
  let result = 0

  // 行、列各扫一遍：连续同色与疑似定位图形
  for (let row = 0; row < size; row++)
    result += scanLine(size, col => modules[row]![col]!)
  for (let col = 0; col < size; col++)
    result += scanLine(size, row => modules[row]![col]!)

  // 2×2 同色块：每块罚 3 分
  for (let row = 0; row < size - 1; row++) {
    for (let col = 0; col < size - 1; col++) {
      const color = modules[row]![col]
      // 四格同色
      if (color === modules[row]![col + 1] && color === modules[row + 1]![col] && color === modules[row + 1]![col + 1])
        result += PENALTY_BLOCK
    }
  }

  let dark = 0
  // 数深色模块
  for (const line of modules) {
    for (const cell of line) {
      if (cell)
        dark++
    }
  }
  const total = size * size
  // 深色占比偏离 50% 超过 5% 起，每多偏 5% 罚 10 分
  result += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * PENALTY_BALANCE
  return result
}

/**
 * 把文本编码成 QR 矩阵。
 *
 * 版本按内容长度自动选最小的那个。内容超出 40 版容量时抛 `RangeError`：
 * 截断能画出一张扫得开的码，但扫出来的是半截内容，比画不出来更难发现。
 */
export function qrEncode(text: string, level: QrLevel = 'M', options: QrEncodeOptions = {}): QrMatrix {
  const gs1 = options.gs1 === true
  const bytes = utf8Bytes(text)
  const version = pickVersion(bytes.length, level, gs1)
  const size = 4 * version + 17

  // （FNC1 首位）+ 模式指示符 + 字符计数 + 内容字节
  const bits: number[] = []
  // GS1 模式在字节模式之前先写 FNC1 首位的模式指示符
  if (gs1)
    appendBits(bits, MODE_FNC1_FIRST, 4)
  appendBits(bits, MODE_BYTE, 4)
  appendBits(bits, bytes.length, charCountBits(version))
  // 内容字节各占 8 位
  for (const byte of bytes)
    appendBits(bits, byte, 8)

  // 结束符最多 4 位，补到整字节后用 0xEC / 0x11 轮流填满数据码字
  const capacity = dataCapacityBits(version, level)
  appendBits(bits, 0, Math.min(4, capacity - bits.length))
  appendBits(bits, 0, (8 - bits.length % 8) % 8)
  let pad = 0xEC
  // 0xEC、0x11 轮流填满数据码字
  while (bits.length < capacity) {
    appendBits(bits, pad, 8)
    pad = pad === 0xEC ? 0x11 : 0xEC
  }

  const dataCodewords: number[] = []
  // 每 8 位合成一个数据码字
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    // 8 位合成一个字节，高位在前
    for (let j = 0; j < 8; j++)
      byte = (byte << 1) | bits[i + j]!
    dataCodewords.push(byte)
  }

  const grid: Grid = {
    size,
    modules: Array.from({ length: size }, () => Array.from<boolean>({ length: size }).fill(false)),
    reserved: Array.from({ length: size }, () => Array.from<boolean>({ length: size }).fill(false)),
  }
  drawFunctionPatterns(grid, version)
  // 先按 0 号掩模写一遍格式信息，把这 31 格占住；真正的编号选定后再覆写
  drawFormat(grid, level, 0)
  // 7 版起才有版本信息
  if (version >= 7)
    drawVersion(grid, version)
  placeCodewords(grid, addEccAndInterleave(dataCodewords, version, level))

  let bestMask = 0
  let bestPenalty = Number.POSITIVE_INFINITY
  // 八种掩模各试一遍：套上掩模、写格式信息、算罚分，再套一次还原；取罚分最低的
  for (let mask = 0; mask < 8; mask++) {
    applyMask(grid, mask)
    drawFormat(grid, level, mask)
    const score = penaltyScore(grid)
    // 严格更低才换，罚分相同时取编号小的
    if (score < bestPenalty) {
      bestPenalty = score
      bestMask = mask
    }
    applyMask(grid, mask)
  }
  applyMask(grid, bestMask)
  drawFormat(grid, level, bestMask)

  return { version, count: size, level, mask: bestMask, modules: grid.modules }
}
