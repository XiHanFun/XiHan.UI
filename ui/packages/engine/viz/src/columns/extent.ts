/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 分块极值：块按全局序号对齐，每块的最小与最大算一次缓存。数据仓里只有最后一行可变，
// 不含末行的整块永久有效（直到清空换 epoch）；查询只逐个扫两头的零头，中间整块查表。

import type { ColumnSource } from './store'
import { invalidArgument } from '../errors'

/** 一段数据的极值与它们所在的下标（相对数据的首行）。 */
export interface RangeExtent {
  readonly min: number
  readonly max: number
  readonly minAt: number
  readonly maxAt: number
}

export interface ExtentIndex {
  /** [from, to) 里 low 列的最小与 high 列的最大；缺失值跳过，一个有值的都没有时为 null。 */
  readonly extent: (from: number, to: number) => RangeExtent | null
}

/** 分块长度。 */
export const EXTENT_BLOCK = 1024

interface Block {
  readonly min: number
  readonly max: number
  /** 极值所在的序号；块里没有值时为 −1。 */
  readonly minSeq: number
  readonly maxSeq: number
}

interface Accumulator {
  min: number
  max: number
  minSeq: number
  maxSeq: number
}

/**
 * 为数据仓的一列（或下沿、上沿两列：K 线的最低价与最高价）建极值索引。
 * 字段必须是数据仓声明过的。
 */
export function createExtentIndex(source: ColumnSource, low: string, high: string = low): ExtentIndex {
  // 两列都要是数据仓声明过的字段
  for (const field of [low, high]) {
    // 字段没声明
    if (!source.fields.includes(field))
      throw invalidArgument('极值索引的字段没有声明', { field })
  }
  let epoch = source.epoch
  const blocks = new Map<number, Block>()

  /** 逐个扫 [from, to)（下标），序号 = base + 下标，结果并进 acc。 */
  const scan = (lo: Float64Array, hi: Float64Array, from: number, to: number, base: number, acc: Accumulator): void => {
    // 逐行比较，更新最小与最大及它们的序号；缺失值（NaN）比较不成立，自然被跳过
    for (let i = from; i < to; i++) {
      const a = lo[i] as number
      // 比当前最小还小
      if (a < acc.min) {
        acc.min = a
        acc.minSeq = base + i
      }
      const b = hi[i] as number
      // 比当前最大还大
      if (b > acc.max) {
        acc.max = b
        acc.maxSeq = base + i
      }
    }
  }

  // 把一个块的结果并进总结果
  const merge = (acc: Accumulator, block: Block): void => {
    // 这块里有有效最小值，且比总结果更小才采用
    if (block.minSeq >= 0 && block.min < acc.min) {
      acc.min = block.min
      acc.minSeq = block.minSeq
    }
    // 这块里有有效最大值，且比总结果更大才采用
    if (block.maxSeq >= 0 && block.max > acc.max) {
      acc.max = block.max
      acc.maxSeq = block.maxSeq
    }
  }

  return Object.freeze({
    // 取 [from, to) 的最小最大及其下标；区间里全是缺失值时返回 null
    extent(from: number, to: number): RangeExtent | null {
      // 数据被清空过（epoch 变了）：块缓存全部作废
      if (source.epoch !== epoch) {
        blocks.clear()
        epoch = source.epoch
      }
      const n = source.length
      const a = Math.max(0, Math.floor(from))
      const b = Math.min(n, Math.ceil(to))
      // 区间为空
      if (a >= b)
        return null
      const lo = source.column(low) as Float64Array
      const hi = source.column(high) as Float64Array
      const start = source.start
      // 含末行的块不缓存：末行随时可能被改写
      const lastSeq = start + n - 1
      const acc: Accumulator = { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY, minSeq: -1, maxSeq: -1 }
      const firstBlock = Math.ceil((start + a) / EXTENT_BLOCK)
      const endBlock = Math.floor((start + b) / EXTENT_BLOCK)
      // 区间不足一个整块：直接逐行扫
      if (firstBlock >= endBlock) {
        scan(lo, hi, a, b, start, acc)
      }
      else {
        // 头部不足一块的零碎部分直接扫
        scan(lo, hi, a, firstBlock * EXTENT_BLOCK - start, start, acc)
        // 中间的整块：优先用缓存的块极值
        for (let k = firstBlock; k < endBlock; k++) {
          const blockFrom = k * EXTENT_BLOCK - start
          const blockTo = blockFrom + EXTENT_BLOCK
          // 块里含末行：不缓存，直接扫
          if ((k + 1) * EXTENT_BLOCK - 1 >= lastSeq) {
            scan(lo, hi, blockFrom, blockTo, start, acc)
            continue
          }
          let block = blocks.get(k)
          // 这块还没算过：扫一遍并缓存
          if (!block) {
            const own: Accumulator = { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY, minSeq: -1, maxSeq: -1 }
            scan(lo, hi, blockFrom, blockTo, start, own)
            block = own
            blocks.set(k, block)
          }
          merge(acc, block)
        }
        // 尾部不足一块的零碎部分直接扫
        scan(lo, hi, endBlock * EXTENT_BLOCK - start, b, start, acc)
      }
      // 滑出窗口的块不再用得到：缓存涨到应有的两倍时清掉它们
      if (blocks.size > Math.ceil(n / EXTENT_BLOCK) * 2 + 8) {
        const first = Math.floor(start / EXTENT_BLOCK)
        // 清掉块号在窗口起点之前的块
        for (const key of blocks.keys()) {
          // 这块已经滑出窗口
          if (key < first)
            blocks.delete(key)
        }
      }
      if (acc.minSeq < 0 && acc.maxSeq < 0)
        return null
      return {
        min: acc.minSeq < 0 ? acc.max : acc.min,
        max: acc.maxSeq < 0 ? acc.min : acc.max,
        minAt: (acc.minSeq < 0 ? acc.maxSeq : acc.minSeq) - start,
        maxAt: (acc.maxSeq < 0 ? acc.minSeq : acc.maxSeq) - start,
      }
    },
  })
}
