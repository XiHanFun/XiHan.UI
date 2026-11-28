/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图的标签落位：数据标签、堆叠合计与线尾标签按重要性排开，注释的标签一起参与。

import type { LineMark, Mark, Rect, TextMark } from '@xihan-ui/viz'
import type { ChartLabelBox } from '../shared/chart'
import type { CartesianSeriesValues } from './cartesian-chart.derive'
import type { CartesianLayout } from './cartesian-chart.layout'
import type { CartesianLabelValue } from './cartesian-chart.model'
import { labelBox, placeWithoutOverlap, settleColumn } from '../shared/chart'
import { endLabelText, stackTotals } from './cartesian-chart.layout'
import { cartesianDatumId } from './cartesian-chart.marks'

/** 一根柱在绘图区里的矩形，以及写标签要知道的事：远端朝上（右）还是朝下（左）、是不是堆叠中的一段。 */
export interface BarBox extends Rect {
  /** 远端朝上（竖向）或朝右（横向）。 */
  readonly positive: boolean
  readonly stacked: boolean
  readonly row: number
}

type LabelAnchor = 'start' | 'middle' | 'end'
type LabelBaseline = 'top' | 'middle' | 'bottom'
export type LabelAt = readonly [number, number, LabelAnchor, LabelBaseline]

export interface LabelCandidate {
  readonly mark: TextMark
  readonly box: ChartLabelBox
  readonly priority: number
  readonly placement: 'inside' | 'end'
  readonly label: CartesianLabelValue
}

/**
 * 数据标签、堆叠合计与线尾标签，写在前景层。按重要性落位：合计最先，其次线尾标签，最后逐个数据的标签；
 * 与已落位的重叠、越出视口就不写。柱内的标签放不下（字比柱宽、比柱短）不写。
 */
export function cartesianLabels(
  layout: CartesianLayout,
  bars: ReadonlyMap<string, BarBox>,
  anchors: ReadonlyMap<string, readonly ({ x: number, y: number } | null)[]>,
  extra: readonly LabelCandidate[],
): { marks: Mark[], placements: ReadonlyMap<string, 'inside' | 'end'>, values: ReadonlyMap<string, CartesianLabelValue> } {
  const { domains, metrics, font, formats, measurer, size, plot } = layout
  const { spec, visible } = domains.derived
  const vertical = spec.orientation === 'vertical'
  const gap = metrics.labelGap
  const lineHeight = font.lineHeight
  const half = metrics.pointSize / 2
  const candidates: LabelCandidate[] = []
  const widthOf = (text: string): number => measurer.measure(text, font).width
  const add = (
    key: string,
    part: string,
    label: CartesianLabelValue,
    at: LabelAt,
    placement: 'inside' | 'end',
    priority: number,
    extra: Partial<Pick<TextMark, 'datum' | 'paint'>> = {},
  ): void => {
    const [x, y, anchor, baseline] = at
    // 缩放后窗外的数据不写标签：标签落在绘图区（外扩一行字高）之外就不要
    if (layout.clipped && !(x >= plot.x - lineHeight && x <= plot.x + plot.width + lineHeight && y >= plot.y - lineHeight && y <= plot.y + plot.height + lineHeight))
      return
    const text = label.format(label.value)
    candidates.push({
      mark: { kind: 'text', key, part, x, y, text, anchor, baseline, ...extra },
      box: labelBox(x, y, widthOf(text), lineHeight, anchor, baseline),
      priority,
      placement,
      label,
    })
  }
  const valueOf = (value: number): CartesianLabelValue => ({ value, format: formats.value })
  // 柱内放得下：字不比柱厚宽，柱长容得下一行字与两端的间隙
  const fits = (text: string, box: BarBox): boolean => {
    const width = widthOf(text)
    return vertical
      ? width + 2 <= box.width && lineHeight + gap * 2 <= box.height
      : lineHeight + 2 <= box.height && width + gap * 2 <= box.width
  }
  const outside = (box: BarBox): LabelAt => {
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2
    if (vertical)
      return box.positive ? [cx, box.y - gap, 'middle', 'bottom'] : [cx, box.y + box.height + gap, 'middle', 'top']
    return box.positive ? [box.x + box.width + gap, cy, 'start', 'middle'] : [box.x - gap, cy, 'end', 'middle']
  }

  for (const s of visible) {
    const id = s.spec.id
    const paint = { ...(s.spec.slot != null ? { slot: s.spec.slot } : {}), ...(s.spec.tone != null ? { tone: s.spec.tone } : {}) }
    if (s.spec.mark === 'bar' && s.spec.labels !== 'none') {
      spec.keys.forEach((k, j) => {
        const key = `${id}:${cartesianDatumId(k)}`
        const box = bars.get(key)
        const v = s.values[j]
        if (!box || v == null)
          return
        const text = formats.value(v)
        const datum = { seriesId: id, index: box.row }
        const cx = box.x + box.width / 2
        const cy = box.y + box.height / 2
        if (s.spec.labels === 'inside' || box.stacked) {
          if (!fits(text, box))
            return
          // 堆叠中的段写 end：段外是下一段，写在段内的远端
          const at: LabelAt = s.spec.labels === 'inside'
            ? [cx, cy, 'middle', 'middle']
            : vertical
              ? (box.positive ? [cx, box.y + gap, 'middle', 'top'] : [cx, box.y + box.height - gap, 'middle', 'bottom'])
              : (box.positive ? [box.x + box.width - gap, cy, 'end', 'middle'] : [box.x + gap, cy, 'start', 'middle'])
          add(`label:${key}`, 'data-label', valueOf(v), at, 'inside', 1, { datum, paint })
        }
        else {
          add(`label:${key}`, 'data-label', valueOf(v), outside(box), 'end', 1, { datum, paint })
        }
      })
    }
    if (s.spec.mark === 'line' && s.spec.labels === 'end') {
      anchors.get(id)?.forEach((p, j) => {
        const v = s.values[j]
        if (!p || v == null)
          return
        const at: LabelAt = vertical
          ? [p.x, p.y - half - gap, 'middle', 'bottom']
          : [p.x + half + gap, p.y, 'start', 'middle']
        add(`label:${id}:${cartesianDatumId(spec.keys[j]!)}`, 'data-label', valueOf(v), at, 'end', 1, { datum: { seriesId: id, index: s.rows[j]! }, paint })
      })
    }
  }

  if (layout.totals) {
    for (const [stack, group] of stackTotals(domains.derived)) {
      spec.keys.forEach((k, j) => {
        for (const sign of ['positive', 'negative'] as const) {
          const sum = group[sign][j]
          if (sum == null)
            continue
          const boxes = group.members
            .filter(m => m.values[j] != null && (sign === 'positive' ? m.values[j]! >= 0 : m.values[j]! < 0))
            .map(m => bars.get(`${m.spec.id}:${cartesianDatumId(k)}`))
            .filter((b): b is BarBox => b != null)
          const first = boxes[0]
          if (!first)
            continue
          // 这一侧最外层那段的远端：把它收成一条零宽（零高）的边，外侧落位与单根柱相同
          const edge: BarBox = vertical
            ? (first.positive
                ? { ...first, y: Math.min(...boxes.map(b => b.y)), height: 0 }
                : { ...first, y: Math.max(...boxes.map(b => b.y + b.height)), height: 0 })
            : (first.positive
                ? { ...first, x: Math.max(...boxes.map(b => b.x + b.width)), width: 0 }
                : { ...first, x: Math.min(...boxes.map(b => b.x)), width: 0 })
          add(`total:${stack}:${cartesianDatumId(k)}:${sign === 'positive' ? '+' : '-'}`, 'total-label', valueOf(sum), outside(edge), 'end', 3)
        }
      })
    }
  }

  // 线尾标签写在最后一个点的右边；竖向时几条线挤在一起，上下推开，挤不下去掉末值最小的。
  // 有标签被推离了线尾的高度，整列往右挪出一段，被推开的用引导线连回线尾
  const ends: { s: CartesianSeriesValues, label: CartesianLabelValue, x: number, y: number, px: number, py: number, value: number }[] = []
  for (const s of visible) {
    if (!s.spec.endLabel)
      continue
    const label = endLabelText(s, formats)
    const p = label ? anchors.get(s.spec.id)?.[label.index] : null
    if (!label || !p)
      continue
    const last = s.values[label.index]!
    const name = s.spec.name
    ends.push({
      s,
      label: { value: last, format: value => `${name} ${formats.value(value)}` },
      x: p.x + half + gap * 2,
      y: p.y,
      px: p.x,
      py: p.y,
      value: Math.abs(last),
    })
  }
  const settled = vertical ? settleColumn(ends, plot.y + lineHeight / 2, plot.y + plot.height - lineHeight / 2, lineHeight) : ends
  const moved = (end: { y: number, py: number }): boolean => Math.abs(end.y - end.py) > lineHeight / 4
  const run = settled.some(moved) ? gap * 4 : 0
  const leaders = new Map<string, LineMark>()
  for (const end of settled) {
    const id = end.s.spec.id
    const paint = { ...(end.s.spec.slot != null ? { slot: end.s.spec.slot } : {}), ...(end.s.spec.tone != null ? { tone: end.s.spec.tone } : {}) }
    const datum = { seriesId: id, index: 0 }
    const x = end.x + run
    add(`end:${id}`, 'end-label', end.label, [x, end.y, 'start', 'middle'], 'end', 2, { datum, paint })
    if (moved(end)) {
      leaders.set(`end:${id}`, {
        kind: 'line',
        key: `end-leader:${id}`,
        part: 'leader-line',
        curve: 'linear',
        points: [{ key: 'from', x: end.px + half + 1, y: end.py }, { key: 'to', x: x - gap / 2, y: end.y }],
        datum,
        paint,
      })
    }
  }

  candidates.push(...extra)
  const kept = placeWithoutOverlap(candidates, { x: 0, y: 0, width: size.width, height: size.height })
  // 标签没落位，它的引导线也不画
  const lines = kept.map(c => leaders.get(c.mark.key)).filter((line): line is LineMark => line != null)
  return {
    marks: [...lines, ...kept.map(c => c.mark)],
    placements: new Map(kept.map(c => [c.mark.key, c.placement])),
    values: new Map(kept.map(c => [c.mark.key, c.label])),
  }
}
