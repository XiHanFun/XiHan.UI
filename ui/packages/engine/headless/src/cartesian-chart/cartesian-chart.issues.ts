/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图对象数组那一条管线另报的诊断：只有列式数据才有的写法、注释指错了目标。

import type { ChartSpecIssue } from '../shared/chart'
import type { CartesianSpec } from './cartesian-chart.normalize'
import type { CartesianAnnotation, CartesianAxis } from './cartesian-chart.types'
import { DIAGNOSTIC_CODES } from '@xihan-ui/core'
import { cartesianKeyId } from './cartesian-chart.normalize'

/** 只有列式数据才有的写法写在了对象数组上：等距排列要按有序的数值列取下标。 */
export function cartesianRowIssues(xAxis: CartesianAxis | undefined): ChartSpecIssue[] {
  return xAxis?.ordinal
    ? [{ code: DIAGNOSTIC_CODES.chartOptionConflict, message: '等距排列（xAxis.ordinal）只用于列式数据：对象数组要跳过休市时段，把键写成文字画在类目轴上', detail: { ordinal: true } }]
    : []
}

/**
 * 注释指向的系列不存在、指向的类目不在轴上时报出来：这条注释不画，图照常画。
 * 系列被图例隐藏不算：那是读者的操作，注释随系列一起收起。
 */
export function cartesianAnnotationIssues(spec: CartesianSpec, annotations: readonly CartesianAnnotation[]): ChartSpecIssue[] {
  const issues: ChartSpecIssue[] = []
  const ids = new Set(spec.series.map(s => s.id))
  const category = spec.keyScale === 'band' || spec.keyScale === 'point'
  const onAxis = (value: unknown): boolean => {
    const id = cartesianKeyId(value)
    return id != null && spec.keyIndex.has(id)
  }
  annotations.forEach((a, index) => {
    if (a.kind === 'point' || a.kind === 'average' || a.kind === 'trend') {
      if (!ids.has(a.series))
        issues.push({ code: DIAGNOSTIC_CODES.chartAnnotationTarget, message: `注释指向的系列「${a.series}」不存在`, detail: { index, series: a.series } })
      if (a.kind === 'point' && typeof a.at === 'object' && !onAxis(a.at.x))
        issues.push({ code: DIAGNOSTIC_CODES.chartAnnotationTarget, message: '注释要标出的 x 不在自变量轴上', detail: { index, x: a.at.x } })
      return
    }
    if (a.axis !== 'x' || !category)
      return
    const keys = a.kind === 'line' ? [a.value] : [a.from, a.to]
    for (const key of keys) {
      if (!onAxis(key))
        issues.push({ code: DIAGNOSTIC_CODES.chartAnnotationTarget, message: `注释指向的类目「${String(key)}」不在自变量轴上`, detail: { index, key } })
    }
  })
  return issues
}
