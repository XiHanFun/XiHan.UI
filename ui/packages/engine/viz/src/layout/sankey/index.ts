/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 桑基布局：节点分列排开，流带的宽度与流量成正比，从源节点的右边流进目标节点的左边。
// 步骤：连起节点与流带 → 节点值取流入与流出里较大的 → 按拓扑序求深度，成环报 XH_VIZ_SANKEY_CYCLE 并列出环路 →
// 按 nodeAlign 分列 → 纵向比例取最挤那一列的 → 几轮松弛把节点移向相连节点的流量加权中心、每轮后解开重叠 →
// 流带在节点两端按对端的位置排序、算出两端的中线。走 @xihan-ui/viz/sankey 子路径。

import { invalidArgument, VizError } from '../../errors'
import { findCycle } from '../graph/algorithms'

export interface SankeyNodeInput {
  readonly id: string
}

export interface SankeyLinkInput {
  readonly source: string
  readonly target: string
  readonly value: number
}

/** 节点分到哪一列：justify 两端对齐（缺省，没有出边的节点贴到最后一列）、start 按深度、end 按到汇点的距离、center 居中。 */
export type SankeyNodeAlign = 'justify' | 'start' | 'end' | 'center'

export interface SankeyOptions {
  /** 布局占的宽高：流向沿宽度，列沿高度排开。 */
  readonly size: readonly [number, number]
  /** 节点的宽（沿流向的厚度），缺省 12。 */
  readonly nodeWidth?: number
  /** 同一列相邻节点之间的间隙，缺省 8。 */
  readonly nodePadding?: number
  readonly nodeAlign?: SankeyNodeAlign
  /** 列内次序：auto 由松弛决定（缺省），input 保持输入的次序。 */
  readonly nodeSort?: 'auto' | 'input'
  /** 松弛的轮数，缺省 6。 */
  readonly iterations?: number
}

export interface SankeyNode<N extends SankeyNodeInput = SankeyNodeInput> {
  readonly data: N
  readonly id: string
  readonly index: number
  /** 流入与流出里较大的那个。 */
  value: number
  /** 从源点出发的最长路径。 */
  depth: number
  /** 到汇点的最长路径。 */
  height: number
  /** 所在的列。 */
  layer: number
  x0: number
  x1: number
  y0: number
  y1: number
  readonly sourceLinks: SankeyLink<N>[]
  readonly targetLinks: SankeyLink<N>[]
}

export interface SankeyLink<N extends SankeyNodeInput = SankeyNodeInput> {
  readonly source: SankeyNode<N>
  readonly target: SankeyNode<N>
  readonly value: number
  readonly index: number
  /** 流带的宽：流量乘纵向比例。 */
  width: number
  /** 在源节点那一端的中线。 */
  y0: number
  /** 在目标节点那一端的中线。 */
  y1: number
}

export interface SankeyGraph<N extends SankeyNodeInput = SankeyNodeInput> {
  readonly nodes: SankeyNode<N>[]
  readonly links: SankeyLink<N>[]
  /** 流量换成像素的纵向比例。 */
  readonly ky: number
}

/** 桑基图：算每个节点所在的列与上下位置、每条流带的宽度与两端中线；流带必须无环。 */
export function sankey<N extends SankeyNodeInput>(nodeInputs: readonly N[], linkInputs: readonly SankeyLinkInput[], options: SankeyOptions): SankeyGraph<N> {
  const [width, height] = options.size
  // 尺寸必须是非负数
  if (!(width >= 0) || !(height >= 0))
    throw invalidArgument('桑基图的尺寸必须是非负数', { size: options.size })
  const dx = Math.max(0, options.nodeWidth ?? 12)
  let py = Math.max(0, options.nodePadding ?? 8)
  const align = options.nodeAlign ?? 'justify'
  const iterations = Math.max(0, Math.floor(options.iterations ?? 6))
  const inputOrder = options.nodeSort === 'input'

  // 连起节点与流带
  const nodes: SankeyNode<N>[] = []
  const byId = new Map<string, SankeyNode<N>>()
  nodeInputs.forEach((data, index) => {
    // 节点 id 重复
    if (byId.has(data.id))
      throw new VizError('XH_VIZ_DUPLICATE_KEY', `节点 ${data.id} 重复`, { id: data.id })
    const node: SankeyNode<N> = { data, id: data.id, index, value: 0, depth: 0, height: 0, layer: 0, x0: 0, x1: 0, y0: 0, y1: 0, sourceLinks: [], targetLinks: [] }
    nodes.push(node)
    byId.set(data.id, node)
  })
  const links: SankeyLink<N>[] = linkInputs.map((input, index) => {
    const source = byId.get(input.source)
    const target = byId.get(input.target)
    // 流带指向不存在的节点
    if (!source || !target)
      throw invalidArgument(`流带 ${input.source} → ${input.target} 指向不存在的节点`, { index, source: input.source, target: input.target })
    // 自环
    if (source === target)
      throw invalidArgument(`流带 ${input.source} → ${input.target} 是自环`, { index, node: input.source })
    // 流量必须是非负有限数
    if (!Number.isFinite(input.value) || input.value < 0)
      throw invalidArgument(`流带 ${input.source} → ${input.target} 的流量必须是非负数`, { index, value: input.value })
    const link: SankeyLink<N> = { source, target, value: input.value, index, width: 0, y0: 0, y1: 0 }
    source.sourceLinks.push(link)
    target.targetLinks.push(link)
    return link
  })
  const loop = findCycle(nodes.length, links.map(link => ({ source: link.source.index, target: link.target.index })))
  // 成环：桑基图必须是有向无环图
  if (loop) {
    const cycle = loop.map(index => nodes[index]!.id)
    throw new VizError('XH_VIZ_SANKEY_CYCLE', `流带成环：${cycle.join(' → ')}`, { cycle })
  }

  // 节点值：流入与流出里较大的
  for (const node of nodes) {
    const out = node.sourceLinks.reduce((sum, link) => sum + link.value, 0)
    const into = node.targetLinks.reduce((sum, link) => sum + link.value, 0)
    node.value = Math.max(out, into)
  }

  // 深度与高度：拓扑序上的最长路径（已排除成环，逐层推进必然停下）
  let frontier = new Set(nodes)
  // 深度：从各个节点出发沿下游逐层推进，一个节点出现的最晚一层就是它的深度（离源头的最长距离）
  for (let x = 0; frontier.size > 0; x++) {
    const next = new Set<SankeyNode<N>>()
    // 这一层的节点
    for (const node of frontier) {
      node.depth = x
      // 它们的下游节点进入下一层
      for (const link of node.sourceLinks)
        next.add(link.target)
    }
    frontier = next
  }
  frontier = new Set(nodes)
  // 高度：同理沿上游逐层推进，得到离末端的最长距离
  for (let x = 0; frontier.size > 0; x++) {
    const next = new Set<SankeyNode<N>>()
    // 这一层的节点
    for (const node of frontier) {
      node.height = x
      // 它们的上游节点进入下一层
      for (const link of node.targetLinks)
        next.add(link.source)
    }
    frontier = next
  }

  // 分列
  const columnCount = Math.max(0, ...nodes.map(node => node.depth)) + 1
  // 节点所在的列号，按对齐方式算
  const layerOf = (node: SankeyNode<N>): number => {
    // 按对齐方式定列：start 按深度靠左；end 按高度靠右；center 让没有入线的源点贴着后继的前一列；justify 让没有出线的节点落在最右一列
    switch (align) {
      case 'start':
        return node.depth
      case 'end':
        return columnCount - 1 - node.height
      case 'center':
        return node.targetLinks.length ? node.depth : node.sourceLinks.length ? Math.min(...node.sourceLinks.map(link => link.target.depth)) - 1 : 0
      default:
        return node.sourceLinks.length ? node.depth : columnCount - 1
    }
  }
  const kx = columnCount > 1 ? (width - dx) / (columnCount - 1) : 0
  const columns: SankeyNode<N>[][] = Array.from({ length: columnCount }, () => [])
  // 把节点放进它所在的列，并定横向位置
  for (const node of nodes) {
    const layer = Math.max(0, Math.min(columnCount - 1, Math.floor(layerOf(node))))
    node.layer = layer
    node.x0 = layer * kx
    node.x1 = node.x0 + dx
    columns[layer]!.push(node)
  }

  // 节点多到间隙放不下时收窄间隙；纵向比例由最挤的那一列决定
  const longest = Math.max(0, ...columns.map(column => column.length))
  // 节点多到间隙放不下：收窄间隙
  if (longest > 1)
    py = Math.min(py, height / (longest - 1))
  const ky = Math.min(...columns.map((column) => {
    const total = column.reduce((sum, node) => sum + node.value, 0)
    return total > 0 ? (height - (column.length - 1) * py) / total : Number.POSITIVE_INFINITY
  }))
  const scale = Number.isFinite(ky) ? Math.max(0, ky) : 0
  // 逐列从上往下堆叠节点：高度是流量乘缩放系数
  for (const column of columns) {
    let y = 0
    // 逐个节点
    for (const node of column) {
      node.y0 = y
      node.y1 = y + node.value * scale
      y = node.y1 + py
      // 出线的宽度同样按流量缩放
      for (const link of node.sourceLinks)
        link.width = link.value * scale
    }
    // 剩下的空白均分到节点之间
    const extra = (height - y + py) / (column.length + 1)
    column.forEach((node, i) => {
      node.y0 += extra * (i + 1)
      node.y1 += extra * (i + 1)
    })
  }

  const byBreadth = (a: SankeyNode<N>, b: SankeyNode<N>): number => a.y0 - b.y0
  const reorderLinks = (node: SankeyNode<N>): void => {
    node.sourceLinks.sort((a, b) => byBreadth(a.target, b.target) || a.index - b.index)
    node.targetLinks.sort((a, b) => byBreadth(a.source, b.source) || a.index - b.index)
  }
  nodes.forEach(reorderLinks)
  /** 节点挪过以后，相邻节点上的流带次序跟着它重排。 */
  const reorderNeighbourLinks = (node: SankeyNode<N>): void => {
    // 对上游节点：它们的出线次序要按这个节点的新位置重排
    for (const link of node.targetLinks)
      link.source.sourceLinks.sort((a, b) => byBreadth(a.target, b.target) || a.index - b.index)
    // 对下游节点：它们的入线次序同理
    for (const link of node.sourceLinks)
      link.target.targetLinks.sort((a, b) => byBreadth(a.source, b.source) || a.index - b.index)
  }

  /** 流带在目标节点上方的起点：从源节点这一端的次序推到目标节点那一端。 */
  // 让流带与源端拉平时，目标节点上沿应在的位置
  const targetTop = (source: SankeyNode<N>, target: SankeyNode<N>): number => {
    let y = source.y0 - ((source.sourceLinks.length - 1) * py) / 2
    // 累计源节点这一端排在该流带之前的流带高度（含间隙）
    for (const link of source.sourceLinks) {
      // 排到该流带为止
      if (link.target === target)
        break
      y += link.width + py
    }
    // 再减去目标节点那一端排在该流带之前的流带宽度
    for (const link of target.targetLinks) {
      // 排到该流带为止
      if (link.source === source)
        break
      y -= link.width
    }
    return y
  }
  // 让流带与目标端拉平时，源节点上沿应在的位置
  const sourceTop = (source: SankeyNode<N>, target: SankeyNode<N>): number => {
    let y = target.y0 - ((target.targetLinks.length - 1) * py) / 2
    // 累计目标节点这一端排在该流带之前的流带高度（含间隙）
    for (const link of target.targetLinks) {
      // 排到该流带为止
      if (link.source === source)
        break
      y += link.width + py
    }
    // 再减去源节点那一端排在该流带之前的流带宽度
    for (const link of source.sourceLinks) {
      // 排到该流带为止
      if (link.target === target)
        break
      y -= link.width
    }
    return y
  }

  // 从下标 from 起往下推：每个节点至少让到 y 之下，y 是上一个节点的底边加间隙；alpha 控制一次推多少
  const pushDown = (column: SankeyNode<N>[], y: number, from: number, alpha: number): void => {
    // 从 from 起往下逐个节点处理
    for (let i = from; i < column.length; ++i) {
      const node = column[i]!
      const dy = (y - node.y0) * alpha
      // 有重叠才推，重叠小于一点点忽略
      if (dy > 1e-6) {
        node.y0 += dy
        node.y1 += dy
      }
      y = node.y1 + py
    }
  }
  // 从下标 from 起往上推：每个节点的底边不得越过 y
  const pushUp = (column: SankeyNode<N>[], y: number, from: number, alpha: number): void => {
    // 从 from 起往上逐个节点处理
    for (let i = from; i >= 0; --i) {
      const node = column[i]!
      const dy = (node.y1 - y) * alpha
      // 有重叠才推
      if (dy > 1e-6) {
        node.y0 -= dy
        node.y1 -= dy
      }
      y = node.y0 - py
    }
  }
  /** 解开重叠：从中间的节点往两边推开，再从两端往回收进范围里。 */
  const resolveCollisions = (column: SankeyNode<N>[], alpha: number): void => {
    const i = column.length >> 1
    const subject = column[i]
    // 空列
    if (!subject)
      return
    pushUp(column, subject.y0 - py, i - 1, alpha)
    pushDown(column, subject.y1 + py, i + 1, alpha)
    pushUp(column, height, column.length - 1, alpha)
    pushDown(column, 0, 0, alpha)
  }

  // 迭代松弛：alpha 逐轮衰减，每轮先从右往左、再从左往右
  for (let i = 0; i < iterations; ++i) {
    const alpha = 0.99 ** i
    const beta = Math.max(1 - alpha, (i + 1) / iterations)
    // 从右往左：节点移向下游相连节点的流量加权中心
    for (let c = columns.length - 2; c >= 0; --c) {
      const column = columns[c]!
      // 逐个节点
      for (const source of column) {
        let y = 0
        let w = 0
        // 按下游连线求加权中心：权重是流量乘跨过的列数
        for (const link of source.sourceLinks) {
          const v = link.value * (link.target.layer - source.layer)
          y += sourceTop(source, link.target) * v
          w += v
        }
        // 没有连线：不动
        if (!(w > 0))
          continue
        const dy = (y / w - source.y0) * alpha
        source.y0 += dy
        source.y1 += dy
        reorderNeighbourLinks(source)
      }
      // 不按输入次序排时，按位置重排本列
      if (!inputOrder)
        column.sort(byBreadth)
      resolveCollisions(column, beta)
    }
    // 从左往右：节点移向上游相连节点的流量加权中心
    for (let c = 1; c < columns.length; ++c) {
      const column = columns[c]!
      // 逐个节点
      for (const target of column) {
        let y = 0
        let w = 0
        // 按上游连线求加权中心
        for (const link of target.targetLinks) {
          const v = link.value * (target.layer - link.source.layer)
          y += targetTop(link.source, target) * v
          w += v
        }
        // 没有连线：不动
        if (!(w > 0))
          continue
        const dy = (y / w - target.y0) * alpha
        target.y0 += dy
        target.y1 += dy
        reorderNeighbourLinks(target)
      }
      // 不按输入次序排时，按位置重排本列
      if (!inputOrder)
        column.sort(byBreadth)
      resolveCollisions(column, beta)
    }
  }

  // 流带两端的中线：在节点上按对端的位置自上而下排开
  nodes.forEach(reorderLinks)
  // 流带两端的中线：按排好的次序在节点上自上而下排开
  for (const node of nodes) {
    let y0 = node.y0
    let y1 = node.y0
    // 出线：从节点上沿起依次排开
    for (const link of node.sourceLinks) {
      link.y0 = y0 + link.width / 2
      y0 += link.width
    }
    // 入线：同理
    for (const link of node.targetLinks) {
      link.y1 = y1 + link.width / 2
      y1 += link.width
    }
  }
  return { nodes, links, ky: scale }
}

/**
 * 流带的中线：从源节点的右边到目标节点的左边，两端水平进出（bumpX）；以 width 为线宽描出来就是流带。
 * vertical 时流向朝下：横纵对调。
 */
export function sankeyLinkPath<N extends SankeyNodeInput>(link: SankeyLink<N>, orientation: 'horizontal' | 'vertical' = 'horizontal'): string {
  const x0 = link.source.x1
  const x1 = link.target.x0
  const mid = (x0 + x1) / 2
  const pts = [[x0, link.y0], [mid, link.y0], [mid, link.y1], [x1, link.y1]] as const
  const [p0, c0, c1, p1] = orientation === 'vertical' ? pts.map(([a, b]) => [b, a] as const) : pts
  return `M${p0![0]},${p0![1]}C${c0![0]},${c0![1]},${c1![0]},${c1![1]},${p1![0]},${p1![1]}`
}
