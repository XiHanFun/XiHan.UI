/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CodeToken, HighlighterPort } from '@xihan-ui/core'
import { splitCodeLines } from '../code-view/code-view.types'

/** 一行的变更类型。 */
export type DiffChange = 'context' | 'added' | 'removed'

export interface DiffLine {
  change: DiffChange
  /** 旧文件里的行号，新增行没有。 */
  oldNumber?: number
  /** 新文件里的行号，删除行没有。 */
  newNumber?: number
  text: string
  /** 该行的着色片段，由 computeTextDiff 在建模时一次算好；不着色时缺席。 */
  tokens?: readonly CodeToken[]
  /**
   * 词级差异：把整行切成若干片段，`changed` 标出这一行里真正动过的那几段。
   * 只在配对的一条删除行与一条新增行之间产出，整行改写与超长行不填。
   */
  segments?: readonly { text: string, changed: boolean }[]
}

export interface DiffHunk {
  /** 形如 `@@ -1,4 +1,6 @@` 的那一行。 */
  header: string
  oldStart: number
  oldLines: number
  newStart: number
  newLines: number
  lines: readonly DiffLine[]
}

export interface DiffModel {
  hunks: readonly DiffHunk[]
  oldPath?: string
  newPath?: string
  /** 超过上限被截断了，即下面那个数大于 0。 */
  truncated?: boolean
  /** 被上限砍掉、压根没进这份模型的源文本行数（新旧两侧之和）。 */
  truncatedLines?: number
}

export interface ComputeTextDiffOptions {
  /** 变更两侧各留几行上下文，默认 3。 */
  contextLines?: number
  /** 新旧两侧各自的行数上限，超出的从尾部砍掉，默认 20000。AI 会吐超大文件。 */
  maxLines?: number
  lang?: string
  highlighter?: HighlighterPort
  /** 配对的删改行之间再算一次词级差异，默认开。 */
  wordDiff?: boolean
}

/** 编辑脚本一条：保留、删除或新增。 */
interface Edit {
  change: DiffChange
  oldIndex: number
  newIndex: number
}

const DEFAULT_CONTEXT = 3
const DEFAULT_MAX_LINES = 20_000
/** Myers 的编辑距离上限；超过它就不再细算，整段按「全删全增」处理。 */
const MAX_EDIT_DISTANCE = 4000

/**
 * Myers 的贪心算法求最短编辑脚本，O((N+M)D)。
 *
 * 编辑距离超过上限时返回 null：那种情况下两份文本几乎没有共同行，
 * 逐行对齐既算不快也读不出意义，不如整段按「全删全增」呈现。
 */
function myers(a: readonly string[], b: readonly string[]): Edit[] | null {
  const n = a.length
  const m = b.length
  const max = Math.min(n + m, MAX_EDIT_DISTANCE)
  const offset = max
  const v = new Int32Array(2 * max + 2)
  const trace: Int32Array[] = []

  // d 是编辑距离：从 0 开始逐轮放宽，直到某条对角线走到两份文本的末尾
  for (let d = 0; d <= max; d++) {
    trace.push(v.slice())
    // k 是对角线编号（x − y），每轮只走与 d 同奇偶的对角线
    for (let k = -d; k <= d; k += 2) {
      // 往下走（新增）还是往右走（删除）
      const down = k === -d || (k !== d && v[offset + k - 1]! < v[offset + k + 1]!)
      let x = down ? v[offset + k + 1]! : v[offset + k - 1]! + 1
      let y = x - k
      // 沿着相同的行一路对角线走到底
      while (x < n && y < m && a[x] === b[y]) {
        x++
        y++
      }
      v[offset + k] = x
      // 两份文本都走到头：最短编辑脚本找到，回溯还原
      if (x >= n && y >= m)
        return backtrack(trace, a, b, d, offset)
    }
  }
  return null
}

/** 顺着记录下来的每一轮 v 往回走，还原编辑脚本。 */
function backtrack(trace: readonly Int32Array[], a: readonly string[], b: readonly string[], d: number, offset: number): Edit[] {
  const edits: Edit[] = []
  let x = a.length
  let y = b.length

  // 从终点逆着每一轮往回走：判断上一步是向下（新增）还是向右（删除）
  for (let step = d; step > 0; step--) {
    const v = trace[step]!
    const k = x - y
    const down = k === -step || (k !== step && v[offset + k - 1]! < v[offset + k + 1]!)
    const prevK = down ? k + 1 : k - 1
    const prevX = v[offset + prevK]!
    const prevY = prevX - prevK

    // 先吃掉斜线上相同的行（上下文）
    while (x > prevX && y > prevY) {
      x--
      y--
      edits.push({ change: 'context', oldIndex: x, newIndex: y })
    }
    // 向下一步是新增一行，向右一步是删除一行
    if (down) {
      y--
      edits.push({ change: 'added', oldIndex: x, newIndex: y })
    }
    else {
      x--
      edits.push({ change: 'removed', oldIndex: x, newIndex: y })
    }
  }
  // 回到起点之前剩下的斜线也都是相同的行
  while (x > 0 && y > 0) {
    x--
    y--
    edits.push({ change: 'context', oldIndex: x, newIndex: y })
  }
  return edits.reverse()
}

/** 两份文本都当不同：整段全删全增。 */
function replaceAll(a: readonly string[], b: readonly string[]): Edit[] {
  const edits: Edit[] = []
  // 旧文本每一行都算删除，再把新文本每一行都算新增
  for (let i = 0; i < a.length; i++) edits.push({ change: 'removed', oldIndex: i, newIndex: 0 })
  for (let j = 0; j < b.length; j++) edits.push({ change: 'added', oldIndex: a.length, newIndex: j })
  return edits
}

/** 逐行着色：整体切一次再按行取，跨行的块注释与多行字符串才不会着错色。 */
function tokenizeLines(text: string, lang: string | undefined, highlighter: HighlighterPort | undefined): readonly (readonly CodeToken[])[] | null {
  // 没给着色器或语言：不着色
  if (!highlighter || !lang)
    return null
  const tokens = highlighter.highlight(text, lang)
  // 着色器不认这门语言：不着色
  if (!tokens)
    return null
  return splitCodeLines(text, tokens).map(line => line.tokens)
}

/** 词级切分：连续空白、标识符、单个符号各成一份。 */
const WORD = /\s+|[\w$]+|[^\s\w$]/g
/** 单行跑词级差异的长度上限：再长就整行标变更，别在渲染前烧掉一个平方级。 */
const MAX_WORD_DIFF_CHARS = 400
/** 变更字符占比超过它就不填片段：整行都在高亮等于没有重点。 */
const MAX_CHANGED_RATIO = 0.8

/** 按一侧的编辑脚本铺出片段，相邻同态的合成一段。 */
function wordSegments(edits: readonly Edit[], words: readonly string[], want: DiffChange): { text: string, changed: boolean }[] {
  const useNew = want === 'added'
  const out: { text: string, changed: boolean }[] = []
  // 只取这一侧用得上的编辑：上下文与本侧变更，对侧才有的编辑跳过
  for (const edit of edits) {
    if (edit.change !== 'context' && edit.change !== want)
      continue
    const text = words[useNew ? edit.newIndex : edit.oldIndex] ?? ''
    // 空词不成片段
    if (text === '')
      continue
    const changed = edit.change === want
    const last = out[out.length - 1]
    // 与上一段同态（同为变更或同为未变）就并进上一段
    if (last && last.changed === changed)
      last.text += text
    else
      out.push({ text, changed })
  }
  return out
}

/** 变更字符占整行的比例。 */
function changedRatio(segments: readonly { text: string, changed: boolean }[]): number {
  let total = 0
  let changed = 0
  for (const segment of segments) {
    total += segment.text.length
    if (segment.changed)
      changed += segment.text.length
  }
  return total === 0 ? 0 : changed / total
}

/** 给配对的两行各填一份词级片段；算不出或整行都变了就两行都不填。 */
function pairWords(lines: DiffLine[], oldAt: number, newAt: number): void {
  const before = lines[oldAt]!
  const after = lines[newAt]!
  // 行太长：词级比对太贵，整行当变更，不填片段
  if (before.text.length > MAX_WORD_DIFF_CHARS || after.text.length > MAX_WORD_DIFF_CHARS)
    return
  const a = before.text.match(WORD) ?? []
  const b = after.text.match(WORD) ?? []
  const edits = myers(a, b)
  // 编辑距离超限算不出：不填片段
  if (!edits)
    return
  const removed = wordSegments(edits, a, 'removed')
  const added = wordSegments(edits, b, 'added')
  const ratio = Math.max(changedRatio(removed), changedRatio(added))
  // 没有任何词变化，或几乎整行都变了：词级高亮没有意义，不填
  if (ratio === 0 || ratio > MAX_CHANGED_RATIO)
    return
  lines[oldAt] = { ...before, segments: removed }
  lines[newAt] = { ...after, segments: added }
}

/**
 * 一段里连续的删除行与紧跟着的新增行按次序一一配对，逐对算词级差异。
 *
 * 配不上的（只删不增、只增不删、两边条数不等的富余部分）保持整行变更。
 */
function fillWordSegments(lines: DiffLine[]): void {
  let i = 0
  // 找每一段「连续删除行 + 紧跟的连续新增行」
  while (i < lines.length) {
    // 不是删除行：跳过
    if (lines[i]!.change !== 'removed') {
      i++
      continue
    }
    const removedStart = i
    // 数出这一段连续的删除行
    while (i < lines.length && lines[i]!.change === 'removed') i++
    const addedStart = i
    // 数出紧跟着的连续新增行
    while (i < lines.length && lines[i]!.change === 'added') i++
    const pairs = Math.min(addedStart - removedStart, i - addedStart)
    // 删除与新增按次序一一配对，富余的不管
    for (let k = 0; k < pairs; k++)
      pairWords(lines, removedStart + k, addedStart + k)
  }
}

/**
 * 把编辑脚本切成 hunk：离变更超过 contextLines 行的上下文整段丢掉。
 */
function toHunks(edits: readonly Edit[], contextLines: number, lineOf: (edit: Edit) => DiffLine, wordDiff: boolean): DiffHunk[] {
  const changed = edits.map(e => e.change !== 'context')
  // 没有任何变更：没有 hunk
  if (!changed.includes(true))
    return []

  // 先标出哪些下标要留：变更本身，以及它两侧各 contextLines 行
  const keep = Array.from({ length: edits.length }).fill(false)
  for (let i = 0; i < edits.length; i++) {
    if (!changed[i])
      continue
    // 变更行两侧各 contextLines 行都标为要留
    for (let j = Math.max(0, i - contextLines); j <= Math.min(edits.length - 1, i + contextLines); j++)
      keep[j] = true
  }

  const hunks: DiffHunk[] = []
  let i = 0
  // 把连续要保留的下标切成一个个 hunk
  while (i < edits.length) {
    // 被丢掉的远处上下文：跳过
    if (!keep[i]) {
      i++
      continue
    }
    const start = i
    // 数出这一段连续要保留的下标
    while (i < edits.length && keep[i]) i++
    const slice = edits.slice(start, i)
    const lines = slice.map(lineOf)
    // 开了词级差异才给配对的行填片段
    if (wordDiff)
      fillWordSegments(lines)
    const oldNums = lines.map(l => l.oldNumber).filter((n): n is number => n !== undefined)
    const newNums = lines.map(l => l.newNumber).filter((n): n is number => n !== undefined)
    const oldStart = oldNums[0] ?? 0
    const newStart = newNums[0] ?? 0
    hunks.push({
      header: `@@ -${oldStart},${oldNums.length} +${newStart},${newNums.length} @@`,
      oldStart,
      oldLines: oldNums.length,
      newStart,
      newLines: newNums.length,
      lines,
    })
  }
  return hunks
}

/**
 * 拿新旧两版全文算差异。
 *
 * 着色在这里一次算好并逐行写进 `DiffLine.tokens`：这里手里有两份完整文本，
 * 整体切一次再按行取，跨行的块注释与多行字符串才不会着错色。
 * 连接层因此只做投影、不承担任何词法成本。
 */
export function computeTextDiff(before: string, after: string, options: ComputeTextDiffOptions = {}): DiffModel {
  const contextLines = Number.isFinite(options.contextLines) && options.contextLines! >= 0
    ? Math.floor(options.contextLines!)
    : DEFAULT_CONTEXT
  const maxLines = Number.isFinite(options.maxLines) && options.maxLines! > 0
    ? Math.floor(options.maxLines!)
    : DEFAULT_MAX_LINES

  const oldLines = before.split('\n')
  const newLines = after.split('\n')
  // 上限按两侧各自计：谁超了砍谁。
  // 砍掉的行数要一路带到界面上——差异从尾部断开之后看着仍像一份完整差异，
  // 读的人会以为自己看完了，而少掉的恰恰是没被审到的那几行
  const a = oldLines.length > maxLines ? oldLines.slice(0, maxLines) : oldLines
  const b = newLines.length > maxLines ? newLines.slice(0, maxLines) : newLines
  const truncatedLines = (oldLines.length - a.length) + (newLines.length - b.length)

  // Myers 超出编辑距离上限（几乎没有共同行）时，整段按全删全增呈现
  const edits = myers(a, b) ?? replaceAll(a, b)
  const oldTokens = tokenizeLines(before, options.lang, options.highlighter)
  const newTokens = tokenizeLines(after, options.lang, options.highlighter)

  // 把一条编辑翻成一行：新增只有新行号，删除只有旧行号，上下文两个都有（着色取旧侧）
  const lineOf = (edit: Edit): DiffLine => {
    if (edit.change === 'added') {
      return {
        change: 'added',
        newNumber: edit.newIndex + 1,
        text: b[edit.newIndex] ?? '',
        tokens: newTokens?.[edit.newIndex],
      }
    }
    if (edit.change === 'removed') {
      return {
        change: 'removed',
        oldNumber: edit.oldIndex + 1,
        text: a[edit.oldIndex] ?? '',
        tokens: oldTokens?.[edit.oldIndex],
      }
    }
    return {
      change: 'context',
      oldNumber: edit.oldIndex + 1,
      newNumber: edit.newIndex + 1,
      text: a[edit.oldIndex] ?? '',
      tokens: oldTokens?.[edit.oldIndex],
    }
  }

  return {
    hunks: toHunks(edits, contextLines, lineOf, options.wordDiff !== false),
    truncated: truncatedLines > 0 || undefined,
    truncatedLines: truncatedLines > 0 ? truncatedLines : undefined,
  }
}

const HUNK_HEADER = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/

/** 从 `--- ` 或 `+++ ` 开头的路径行取出路径：去掉前四个字符；`diff -u` 会在路径后面用制表符接上修改时间，一并去掉。 */
function patchPath(line: string): string {
  return line.slice(4).replace(/\t.*/, '').trim()
}

/**
 * 解析统一格式的补丁，一份补丁里可以有多个文件。
 *
 * **一律不填 tokens**：这里拿不到完整文件，跨行的记号切不准。
 * 宁可不着色也不错着色——与代码视图「未闭合默认不着色」是同一条取舍。
 *
 * 词级片段照填：它只在配对的两行之间比对，不需要文件的其余部分。
 */
export function parseUnifiedPatch(patch: string, options: { wordDiff?: boolean } = {}): readonly DiffModel[] {
  const wordDiff = options.wordDiff !== false
  const models: DiffModel[] = []
  let current: { hunks: DiffHunk[], oldPath?: string, newPath?: string } | null = null
  let hunk: { header: string, oldStart: number, oldLines: number, newStart: number, newLines: number, lines: DiffLine[] } | null = null
  let oldNumber = 0
  let newNumber = 0

  // 收尾当前 hunk：开了词级差异就先填片段，再并入当前文件
  const closeHunk = (): void => {
    if (hunk && current) {
      if (wordDiff)
        fillWordSegments(hunk.lines)
      current.hunks.push({ ...hunk, lines: hunk.lines })
    }
    hunk = null
  }
  // 收尾当前文件：先收 hunk；有 hunk 或有路径才产出一份模型，什么都没有的空壳丢掉
  const closeFile = (): void => {
    closeHunk()
    if (current && (current.hunks.length > 0 || current.oldPath || current.newPath))
      models.push({ hunks: current.hunks, oldPath: current.oldPath, newPath: current.newPath })
    current = null
  }

  // 统一换行后逐行解析：diff 头开新文件（没有 diff 头时由 --- 行开），--- / +++ 记路径，@@ 开新 hunk，其余按首字符记成行
  for (const raw of patch.replace(/\r\n?/g, '\n').split('\n')) {
    // 当前 hunk 头声明的行数，两侧各自还有没有没取到的。没取够的那一侧，--- / +++ 开头的是内容行
    // （被删的「-- x」、新增的「++ x」），不是路径
    const oldPending = hunk !== null && oldNumber - hunk.oldStart < hunk.oldLines
    const newPending = hunk !== null && newNumber - hunk.newStart < hunk.newLines
    // git 的 diff 头：收掉上一个文件，开新文件
    if (raw.startsWith('diff --git ')) {
      closeFile()
      current = { hunks: [] }
      continue
    }
    // 旧路径行：先结束上一个 hunk。当前文件已经有 hunk，说明补丁没有 diff 头、这里是下一个文件，
    // 收掉上一个；没有文件时（包括刚收掉的）补建一个
    if (!oldPending && raw.startsWith('--- ')) {
      closeHunk()
      if (current && current.hunks.length > 0)
        closeFile()
      if (!current)
        current = { hunks: [] }
      current.oldPath = patchPath(raw)
      continue
    }
    // 新路径行
    if (!newPending && raw.startsWith('+++ ')) {
      if (!current)
        current = { hunks: [] }
      current.newPath = patchPath(raw)
      continue
    }
    const header = HUNK_HEADER.exec(raw)
    // hunk 头：开新 hunk，行号从头里的起点计起；省略行数时按 1 行
    if (header) {
      if (!current)
        current = { hunks: [] }
      closeHunk()
      oldNumber = Number(header[1])
      newNumber = Number(header[3])
      hunk = {
        header: raw,
        oldStart: oldNumber,
        oldLines: header[2] === undefined ? 1 : Number(header[2]),
        newStart: newNumber,
        newLines: header[4] === undefined ? 1 : Number(header[4]),
        lines: [],
      }
      continue
    }
    // 还没遇到 hunk 头：文件头里的杂行（index、mode 等）忽略
    if (!hunk)
      continue
    // 「\ No newline at end of file」不是内容行
    if (raw.startsWith('\\'))
      continue
    // hunk 头声明的两侧行数都取够了，后面的行就不属于它：git diff 的输出以换行结尾，
    // 不收的话末尾那个空串会被当成一行去掉行尾空格的空上下文
    if (!oldPending && !newPending) {
      closeHunk()
      continue
    }
    const marker = raw[0]
    const text = raw.slice(1)
    // 按首字符分三类：+ 新增、- 删除、空格（或空串，有的工具会吞掉行尾空格）上下文
    if (marker === '+') {
      hunk.lines.push({ change: 'added', newNumber, text })
      newNumber++
    }
    else if (marker === '-') {
      hunk.lines.push({ change: 'removed', oldNumber, text })
      oldNumber++
    }
    else if (marker === ' ' || raw === '') {
      hunk.lines.push({ change: 'context', oldNumber, newNumber, text })
      oldNumber++
      newNumber++
    }
  }
  closeFile()
  return models
}

/** 数一份差异里增删各多少行。 */
export function diffStats(model: DiffModel): { added: number, removed: number } {
  let added = 0
  let removed = 0
  for (const hunk of model.hunks) {
    for (const line of hunk.lines) {
      // 上下文行不计入增删
      if (line.change === 'added')
        added++
      else if (line.change === 'removed')
        removed++
    }
  }
  return { added, removed }
}
