/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 分层有向图布局：深度优先断环、最长路径分层并拉紧源点、跨层连线插入途经点、
// 中位数上下扫描减少交叉（保留交叉最少的一轮）、四种对齐方向的块压缩取中位平衡给出交叉轴坐标。

import type { Point } from '../../geometry'
import type { GraphLink } from './algorithms'
import { invalidArgument } from '../../errors'
import { findBackLinks, topologicalOrder } from './algorithms'

/** 布局方向：TB 自上而下、BT 自下而上、LR 自左而右、RL 自右而左。 */
export type LayeredDirection = 'TB' | 'BT' | 'LR' | 'RL'

export interface LayeredSize {
  readonly width: number
  readonly height: number
}

export interface LayeredLink {
  /** 两端节点的下标。 */
  readonly source: number
  readonly target: number
}

export interface LayeredOptions {
  /** 缺省 TB。 */
  readonly direction?: LayeredDirection
  /** 同层相邻两节点之间的空隙，缺省 24。 */
  readonly nodeGap?: number
  /** 同层里与连线途经点相邻时的空隙，缺省 nodeGap 的一半。 */
  readonly linkGap?: number
  /** 相邻两层之间的空隙，缺省 48。 */
  readonly layerGap?: number
  /** 减少交叉的扫描轮数（上下交替），缺省 12。 */
  readonly sweeps?: number
}

export interface LayeredNode {
  readonly index: number
  /** 节点中心。 */
  readonly x: number
  readonly y: number
  /** 所在层，从 0 起。 */
  readonly layer: number
  /** 在层内的次序，从 0 起。 */
  readonly order: number
}

export interface LayeredRoute {
  /** 连线的下标。 */
  readonly index: number
  readonly source: number
  readonly target: number
  /** 断环时被反向处理过。 */
  readonly reversed: boolean
  /** 跨层连线依次经过的点，自 source 一侧排到 target 一侧；相邻层的连线与自环为空。 */
  readonly bends: readonly Point[]
}

export interface LayeredLayout {
  /** 按节点下标排列。 */
  readonly nodes: readonly LayeredNode[]
  /** 按连线下标排列。 */
  readonly links: readonly LayeredRoute[]
  /** 包住全部节点与途经点的宽高，左上角在 (0, 0)。 */
  readonly width: number
  readonly height: number
  readonly layerCount: number
  /** 最终次序下相邻层之间的连线交叉数。 */
  readonly crossings: number
}

const DIRECTIONS: readonly string[] = ['TB', 'BT', 'LR', 'RL']

/** 排出分层有向图：sizes 是各节点的宽高，links 用节点下标表达连线。 */
export function layered(sizes: readonly LayeredSize[], links: readonly LayeredLink[], options: LayeredOptions = {}): LayeredLayout {
  const direction = options.direction ?? 'TB'
  // 方向只能是 TB、BT、LR、RL
  if (!DIRECTIONS.includes(direction))
    throw invalidArgument('分层布局的方向必须是 TB、BT、LR 或 RL', { direction })
  const nodeGap = gapOption('nodeGap', options.nodeGap, 24)
  const linkGap = gapOption('linkGap', options.linkGap, nodeGap / 2)
  const layerGap = gapOption('layerGap', options.layerGap, 48)
  const sweeps = options.sweeps ?? 12
  // 扫描轮数必须是非负整数
  if (!Number.isInteger(sweeps) || sweeps < 0)
    throw invalidArgument('扫描轮数必须是非负整数', { sweeps })
  const n = sizes.length
  sizes.forEach((size, index) => {
    // 每个节点的宽高必须是非负有限数
    if (!(Number.isFinite(size.width) && size.width >= 0 && Number.isFinite(size.height) && size.height >= 0))
      throw invalidArgument('节点的宽高必须是非负有限数', { index, size })
  })
  links.forEach((link, index) => {
    // 连线两端必须是节点下标
    if (!isIndex(link.source, n) || !isIndex(link.target, n))
      throw invalidArgument('连线两端必须是节点下标', { index, link })
  })

  // 竖排（TB / BT）时层沿高度方向排开，交叉方向是水平；横排相反
  const vertical = direction === 'TB' || direction === 'BT'
  // 第一步：断环、分层，跨多层的连线补虚拟节点
  const graph = buildGraph(sizes, links, vertical)
  // 第二步：给每层排初始次序
  const layers = initialOrder(graph)
  // 第三步：多轮扫描调整层内次序，减少连线交叉
  const crossings = minimizeCrossings(graph, layers, sweeps)
  // 第四步：算交叉方向的坐标（层内位置）
  const cross = assignCross(graph, layers, nodeGap, linkGap)
  // 第五步：算主方向的坐标（层与层之间）
  const main = assignMain(graph, layers, layerGap)
  // 第六步：按方向换成最终的屏幕坐标与连线拐点
  return project(graph, layers, cross, main, links, direction, crossings)
}

/** 间距必须是非负有限数，没给时用 fallback。 */
function gapOption(name: string, value: number | undefined, fallback: number): number {
  const resolved = value ?? fallback
  // 不是非负有限数
  if (!(Number.isFinite(resolved) && resolved >= 0))
    throw invalidArgument('间距必须是非负有限数', { [name]: value })
  return resolved
}

/** 是否是 [0, count) 内的整数下标。 */
function isIndex(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count
}

/** 分好层、插好途经点的图：下标 0..n-1 是真实节点，其后是途经点。 */
interface Graph {
  readonly n: number
  readonly layerOf: number[]
  readonly crossSize: number[]
  readonly mainSize: number[]
  readonly upper: number[][]
  readonly lower: number[][]
  readonly layerCount: number
  /** 每条连线的途经点，按处理方向（断环后）排列；自环为 null。 */
  readonly chains: (number[] | null)[]
  readonly reversed: boolean[]
}

/** 建分层图：先把回边反向断环，再给节点分层，跨多层的连线补虚拟节点，记下相邻层的上下邻接。 */
function buildGraph(sizes: readonly LayeredSize[], links: readonly LayeredLink[], vertical: boolean): Graph {
  const n = sizes.length
  const reversed = findBackLinks(n, links)
  const from = links.map((link, i) => (reversed[i] ? link.target : link.source))
  const to = links.map((link, i) => (reversed[i] ? link.source : link.target))
  const usable = links.map(link => link.source !== link.target)
  const layer = assignLayers(n, from, to, usable)

  const layerOf = layer.slice()
  const crossSize = sizes.map(size => (vertical ? size.width : size.height))
  const mainSize = sizes.map(size => (vertical ? size.height : size.width))
  const upper: number[][] = sizes.map(() => [])
  const lower: number[][] = sizes.map(() => [])
  const connect = (a: number, b: number): void => {
    lower[a]!.push(b)
    upper[b]!.push(a)
  }
  const chains: (number[] | null)[] = links.map((_, i) => {
    // 自环不参与分层，没有链
    if (!usable[i])
      return null
    const a = from[i]!
    const b = to[i]!
    const chain: number[] = []
    let previous = a
    // 连线跨了不止一层：中间每经过一层补一个虚拟节点
    for (let l = layer[a]! + 1; l < layer[b]!; l++) {
      const dummy = layerOf.length
      layerOf.push(l)
      crossSize.push(0)
      mainSize.push(0)
      upper.push([])
      lower.push([])
      connect(previous, dummy)
      chain.push(dummy)
      previous = dummy
    }
    connect(previous, b)
    return chain
  })
  const layerCount = n === 0 ? 0 : Math.max(...layer) + 1
  return { n, layerOf, crossSize, mainSize, upper, lower, layerCount, chains, reversed }
}

/** 最长路径分层，再把有出线的源点拉到其后继最上一层的上一层。 */
function assignLayers(n: number, from: number[], to: number[], usable: boolean[]): number[] {
  const successors: number[][] = Array.from({ length: n }, () => [])
  const indegree = Array.from<number>({ length: n }).fill(0)
  const forward: GraphLink[] = []
  from.forEach((source, i) => {
    // 自环等不可用的连线不参与分层
    if (usable[i]) {
      successors[source]!.push(to[i]!)
      indegree[to[i]!]!++
      forward.push({ source, target: to[i]! })
    }
  })
  const layer = Array.from<number>({ length: n }).fill(0)
  // 按拓扑序传播：每个节点的层号是它所有前驱层号的最大值加一（最长路径分层）
  for (const v of topologicalOrder(n, forward)!) {
    // 逐个后继
    for (const w of successors[v]!)
      layer[w] = Math.max(layer[w]!, layer[v]! + 1)
  }
  // 调整源点：有出线、没有入线的节点拉到后继中最浅一层的上一层，让连线尽量短
  for (let v = 0; v < n; v++) {
    // 只处理没有入线、但有出线的节点
    if (indegree[v] === 0 && successors[v]!.length > 0)
      layer[v] = Math.min(...successors[v]!.map(w => layer[w]!)) - 1
  }
  const min = n === 0 ? 0 : Math.min(...layer)
  return layer.map(l => l - min)
}

/** 从第 0 层的节点起深度优先，按访问先后排进各层。 */
function initialOrder(graph: Graph): number[][] {
  const layers: number[][] = Array.from({ length: graph.layerCount }, () => [])
  const count = graph.layerOf.length
  const visited = Array.from<boolean>({ length: count }).fill(false)
  const roots = Array.from({ length: count }, (_, v) => v)
    .sort((a, b) => graph.layerOf[a]! - graph.layerOf[b]! || a - b)
  // 按层号（再按下标）从浅到深，逐个根开始深度优先
  for (const root of roots) {
    // 已经排进过某一层：跳过
    if (visited[root])
      continue
    const stack = [root]
    // 用栈做深度优先，节点按访问先后追加进它所在的层
    while (stack.length > 0) {
      const v = stack.pop()!
      // 同一节点可能被重复压栈，已访问的跳过
      if (visited[v])
        continue
      visited[v] = true
      layers[graph.layerOf[v]!]!.push(v)
      const next = graph.lower[v]!
      // 后继倒序压栈，这样弹出时是原来的次序
      for (let i = next.length - 1; i >= 0; i--) {
        // 没访问过才压栈
        if (!visited[next[i]!])
          stack.push(next[i]!)
      }
    }
  }
  return layers
}

/** 上下交替按邻层中位数重排各层，保留交叉最少的次序；原地改写 layers，返回交叉数。 */
function minimizeCrossings(graph: Graph, layers: number[][], sweeps: number): number {
  const position = Array.from<number>({ length: graph.layerOf.length }).fill(0)
  const refresh = (layer: readonly number[]): void => {
    layer.forEach((v, i) => {
      position[v] = i
    })
  }
  layers.forEach(refresh)
  let best = layers.map(layer => layer.slice())
  let bestCrossings = countAll(graph, layers, position)
  // 轮流向下、向上扫描；已经没有交叉就提前结束
  for (let sweep = 0; sweep < sweeps && bestCrossings > 0; sweep++) {
    const down = sweep % 2 === 0
    // 偶数轮向下扫：每层按上一层邻居的位置重排
    if (down) {
      // 从第 1 层往下
      for (let l = 1; l < layers.length; l++) {
        reorder(layers[l]!, graph.upper, position)
        refresh(layers[l]!)
      }
    }
    else {
      // 奇数轮向上扫：每层按下一层邻居的位置重排，从倒数第二层往上
      for (let l = layers.length - 2; l >= 0; l--) {
        reorder(layers[l]!, graph.lower, position)
        refresh(layers[l]!)
      }
    }
    const crossings = countAll(graph, layers, position)
    // 交叉更少才记下这一轮的次序，保证返回的是见过的最好结果
    if (crossings < bestCrossings) {
      bestCrossings = crossings
      best = layers.map(layer => layer.slice())
    }
  }
  best.forEach((layer, l) => {
    layers[l] = layer
  })
  return bestCrossings
}

/** 按邻层邻居位置的中位数排序；没有邻居的节点留在原位。 */
function reorder(layer: number[], neighbors: readonly number[][], position: readonly number[]): void {
  const keyed: { v: number, key: number, at: number }[] = []
  const fixed = layer.map(() => false)
  layer.forEach((v, at) => {
    const around = neighbors[v]!.map(u => position[u]!).sort((a, b) => a - b)
    // 没有邻居：位置固定不动
    if (around.length === 0) {
      fixed[at] = true
      return
    }
    const mid = around.length >> 1
    const key = around.length % 2 === 1 ? around[mid]! : (around[mid - 1]! + around[mid]!) / 2
    keyed.push({ v, key, at })
  })
  keyed.sort((a, b) => a.key - b.key || a.at - b.at)
  let next = 0
  layer.forEach((_, at) => {
    // 没固定的位置，按中位数从小到大依次填入
    if (!fixed[at])
      layer[at] = keyed[next++]!.v
  })
}

/** 相邻各层之间的交叉数总和。 */
function countAll(graph: Graph, layers: readonly number[][], position: readonly number[]): number {
  let total = 0
  // 逐对相邻层累计
  for (let l = 0; l + 1 < layers.length; l++)
    total += countBetween(graph, layers[l]!, layers[l + 1]!.length, position)
  return total
}

/** 两层之间的交叉数：连线按上端、下端排序后数下端的逆序对。 */
function countBetween(graph: Graph, upperLayer: readonly number[], lowerCount: number, position: readonly number[]): number {
  const ends: [number, number][] = []
  // 收集两层之间每条连线的（上端位置，下端位置）
  for (const u of upperLayer) {
    // 上端节点连向下一层的每条线
    for (const w of graph.lower[u]!)
      ends.push([position[u]!, position[w]!])
  }
  ends.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const tree = Array.from<number>({ length: lowerCount + 1 }).fill(0)
  let crossings = 0
  let inserted = 0
  // 连线按上端排序后，下端位置的逆序对就是交叉数：用树状数组统计前面已插入的连线里下端更靠后的个数
  for (const [, lowerAt] of ends) {
    let atMost = 0
    // 查询：已插入的连线中下端位置不超过当前的有多少
    for (let i = lowerAt + 1; i > 0; i -= i & -i)
      atMost += tree[i]!
    crossings += inserted - atMost
    // 把当前连线的下端位置记入树状数组
    for (let i = lowerAt + 1; i <= lowerCount; i += i & -i)
      tree[i]!++
    inserted++
  }
  return crossings
}

/** 交叉轴坐标：四种对齐各做一次块压缩，对齐到最窄的一种后取每个点四个值的中间两值平均。 */
function assignCross(graph: Graph, layers: readonly number[][], nodeGap: number, linkGap: number): number[] {
  const count = graph.layerOf.length
  const dummy = (v: number): boolean => v >= graph.n
  const separation = (a: number, b: number): number =>
    (graph.crossSize[a]! + graph.crossSize[b]!) / 2 + (dummy(a) || dummy(b) ? linkGap : nodeGap)
  const position = Array.from<number>({ length: count }).fill(0)
  layers.forEach(layer => layer.forEach((v, i) => {
    position[v] = i
  }))
  const conflicts = markInnerConflicts(graph, layers, position, dummy)

  const results: number[][] = []
  // 上 / 下两个方向各做一遍
  for (const downward of [true, false]) {
    // 左 / 右两个对齐方式各做一遍：共四种布局
    for (const leftward of [true, false]) {
      const ordered = (downward ? layers : layers.slice().reverse()).map(layer => (leftward ? layer : layer.slice().reverse()))
      const at = Array.from<number>({ length: count }).fill(0)
      ordered.forEach(layer => layer.forEach((v, i) => {
        at[v] = i
      }))
      const root = alignVertical(ordered, downward ? graph.upper : graph.lower, at, conflicts, count)
      const xs = compact(ordered, root, separation, count)
      results.push(leftward ? xs : xs.map(x => -x))
    }
  }

  const extents = results.map((xs) => {
    let min = Infinity
    let max = -Infinity
    xs.forEach((x, v) => {
      min = Math.min(min, x - graph.crossSize[v]! / 2)
      max = Math.max(max, x + graph.crossSize[v]! / 2)
    })
    return { min, max, width: max - min }
  })
  let reference = 0
  extents.forEach((extent, i) => {
    // 取总宽最窄的一种作基准
    if (extent.width < extents[reference]!.width)
      reference = i
  })
  // 把另外三种平移到与基准对齐：靠左的两种对齐左缘，靠右的两种对齐右缘
  const aligned = results.map((xs, i) => {
    const leftward = i % 2 === 0
    const delta = leftward ? extents[reference]!.min - extents[i]!.min : extents[reference]!.max - extents[i]!.max
    return xs.map(x => x + delta)
  })
  // 每个节点取四种布局中间两个值的平均
  return Array.from({ length: count }, (_, v) => {
    const values = aligned.map(xs => xs[v]!).sort((a, b) => a - b)
    return (values[1]! + values[2]!) / 2
  })
}

/** 标记与途经点之间的内段交叉的连线，它们不参与对齐。 */
function markInnerConflicts(graph: Graph, layers: readonly number[][], position: readonly number[], dummy: (v: number) => boolean): Set<number> {
  const count = graph.layerOf.length
  const conflicts = new Set<number>()
  // 逐层检查与上一层之间的连线：长连线的虚拟节点链（内段）要保持笔直，与它交叉的其它连线标记为冲突
  for (let l = 1; l < layers.length; l++) {
    const lowerLayer = layers[l]!
    const upperLast = layers[l - 1]!.length - 1
    let k0 = 0
    let scan = 0
    lowerLayer.forEach((v, i) => {
      const inner = dummy(v) ? graph.upper[v]!.find(dummy) : undefined
      // 只有遇到虚拟节点链的内段、或到了这一层最后一个节点，才结算前面累积的这一批
      if (inner === undefined && i !== lowerLayer.length - 1)
        return
      const k1 = inner === undefined ? upperLast : position[inner]!
      // 结算这一批里的每个节点
      for (let j = scan; j <= i; j++) {
        const w = lowerLayer[j]!
        // 逐条连向上层的线
        for (const u of graph.upper[w]!) {
          // 上端落在内段两侧范围之外、且不是两个虚拟节点之间的连线：与内段交叉，标记冲突
          if ((position[u]! < k0 || position[u]! > k1) && !(dummy(u) && dummy(w)))
            conflicts.add(pairKey(u, w, count))
        }
      }
      scan = i + 1
      k0 = k1
    })
  }
  return conflicts
}

/** 一对节点的无序编号，用作冲突集合的键。 */
function pairKey(a: number, b: number, count: number): number {
  return Math.min(a, b) * count + Math.max(a, b)
}

/** 每个点与邻层中位邻居之一对齐成块，返回各点所在块的根。 */
function alignVertical(
  ordered: readonly number[][],
  neighbors: readonly number[][],
  at: readonly number[],
  conflicts: Set<number>,
  count: number,
): number[] {
  const root = Array.from({ length: count }, (_, v) => v)
  const align = Array.from({ length: count }, (_, v) => v)
  // 从第二层起，逐层把节点与上一层的中位邻居对齐成垂直的块
  for (let l = 1; l < ordered.length; l++) {
    let reach = -1
    // 逐个节点
    for (const v of ordered[l]!) {
      const around = neighbors[v]!.slice().sort((a, b) => at[a]! - at[b]!)
      // 没有邻居：不对齐
      if (around.length === 0)
        continue
      const lo = (around.length - 1) >> 1
      const hi = around.length >> 1
      // 候选邻居：奇数个取正中那个，偶数个依次试左中位与右中位
      for (const m of lo === hi ? [lo] : [lo, hi]) {
        // 这个节点已经对齐上了：不再试另一个
        if (align[v] !== v)
          break
        const u = around[m]!
        // 这条连线没有冲突，且不与前面已对齐的连线交叉（reach 是已对齐到的最靠右的上层位置）：对齐，v 并入 u 所在的块
        if (!conflicts.has(pairKey(u, v, count)) && reach < at[u]!) {
          align[u] = v
          root[v] = root[u]!
          align[v] = root[v]!
          reach = at[u]!
        }
      }
    }
  }
  return root
}

/** 块压缩：先按块间最小间距从左排到最小坐标，再把每块向右推到不越过右邻为止。 */
function compact(
  ordered: readonly number[][],
  root: readonly number[],
  separation: (a: number, b: number) => number,
  count: number,
): number[] {
  const edges = new Map<number, Map<number, number>>()
  const predecessors: number[][] = Array.from({ length: count }, () => [])
  const successors: number[][] = Array.from({ length: count }, () => [])
  // 逐层收集相邻两个块之间的最小间距，作为块与块之间的约束
  for (const layer of ordered) {
    // 逐对相邻节点
    for (let i = 1; i < layer.length; i++) {
      const a = root[layer[i - 1]!]!
      const b = root[layer[i]!]!
      const weight = separation(layer[i - 1]!, layer[i]!)
      const out = edges.get(a) ?? new Map<number, number>()
      // 第一次遇到这对块：登记前驱与后继关系
      if (!out.has(b)) {
        predecessors[b]!.push(a)
        successors[a]!.push(b)
      }
      out.set(b, Math.max(out.get(b) ?? 0, weight))
      edges.set(a, out)
    }
  }
  const blocks = Array.from({ length: count }, (_, v) => v).filter(v => root[v] === v)
  const indegree = Array.from<number>({ length: count }).fill(0)
  // 每块的入度
  for (const b of blocks)
    indegree[b] = predecessors[b]!.length
  const order = blocks.filter(b => indegree[b] === 0)
  // 拓扑排序（Kahn 算法）
  for (let head = 0; head < order.length; head++) {
    // 逐个后继
    for (const c of successors[order[head]!]!) {
      // 入度减到零：可以排进来
      if (--indegree[c]! === 0)
        order.push(c)
    }
  }
  const xs = Array.from<number>({ length: count }).fill(0)
  // 第一遍按拓扑序，每块尽量靠左：坐标是所有前驱坐标加最小间距里最大的
  for (const b of order) {
    let x = 0
    // 取各前驱要求的最大值
    for (const a of predecessors[b]!)
      x = Math.max(x, xs[a]! + edges.get(a)!.get(b)!)
    xs[b] = x
  }
  // 第二遍反过来，把每块向右推到不越过右邻（上限是右邻坐标减最小间距）
  for (let i = order.length - 1; i >= 0; i--) {
    const b = order[i]!
    // 没有后继的块不动
    if (successors[b]!.length === 0)
      continue
    let limit = Infinity
    // 取各后继允许的上限里最小的
    for (const c of successors[b]!)
      limit = Math.min(limit, xs[c]! - edges.get(b)!.get(c)!)
    xs[b] = Math.max(xs[b]!, limit)
  }
  return Array.from({ length: count }, (_, v) => xs[root[v]!]!)
}

/** 主轴坐标：每层厚度取层内节点主轴尺寸的最大值，层与层之间隔 layerGap。 */
function assignMain(graph: Graph, layers: readonly number[][], layerGap: number): number[] {
  const thickness = layers.map(layer => Math.max(0, ...layer.map(v => graph.mainSize[v]!)))
  const centers: number[] = []
  let cursor = 0
  thickness.forEach((t, l) => {
    centers.push(cursor + t / 2)
    cursor += t + (l + 1 < thickness.length ? layerGap : 0)
  })
  return graph.layerOf.map(l => centers[l]!)
}

/** 把层与坐标换成最终结果：按方向翻转、平移到从 0 起，输出节点位置与每条连线的拐点。 */
function project(
  graph: Graph,
  layers: readonly number[][],
  cross: readonly number[],
  main: readonly number[],
  links: readonly LayeredLink[],
  direction: LayeredDirection,
  crossings: number,
): LayeredLayout {
  const count = graph.layerOf.length
  const flip = direction === 'BT' || direction === 'RL' ? -1 : 1
  const vertical = direction === 'TB' || direction === 'BT'
  let minCross = Infinity
  let maxCross = -Infinity
  let minMain = Infinity
  let maxMain = -Infinity
  // 求所有节点（含虚拟节点）的包围范围
  for (let v = 0; v < count; v++) {
    const c = cross[v]!
    const m = main[v]! * flip
    minCross = Math.min(minCross, c - graph.crossSize[v]! / 2)
    maxCross = Math.max(maxCross, c + graph.crossSize[v]! / 2)
    minMain = Math.min(minMain, m - graph.mainSize[v]! / 2)
    maxMain = Math.max(maxMain, m + graph.mainSize[v]! / 2)
  }
  // 没有节点：范围记 0
  if (count === 0) {
    minCross = maxCross = minMain = maxMain = 0
  }
  // 把（交叉方向，主方向）坐标换成屏幕坐标：竖排时交叉方向是 x，横排时是 y
  const place = (v: number): Point => {
    const c = cross[v]! - minCross
    const m = main[v]! * flip - minMain
    return vertical ? [c, m] : [m, c]
  }
  const order = Array.from<number>({ length: count }).fill(0)
  layers.forEach(layer => layer.forEach((v, i) => {
    order[v] = i
  }))
  const nodes: LayeredNode[] = Array.from({ length: graph.n }, (_, v) => {
    const [x, y] = place(v)
    return { index: v, x, y, layer: graph.layerOf[v]!, order: order[v]! }
  })
  const routes: LayeredRoute[] = links.map((link, i) => {
    const chain = graph.chains[i]
    const points = (chain ?? []).map(place)
    return {
      index: i,
      source: link.source,
      target: link.target,
      reversed: graph.reversed[i]!,
      bends: graph.reversed[i] ? points.reverse() : points,
    }
  })
  const crossExtent = maxCross - minCross
  const mainExtent = maxMain - minMain
  return {
    nodes,
    links: routes,
    width: vertical ? crossExtent : mainExtent,
    height: vertical ? mainExtent : crossExtent,
    layerCount: graph.layerCount,
    crossings,
  }
}
