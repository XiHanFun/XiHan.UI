/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 菜单栏：正中一段按整条菜单栏的宽度居中、放不下时截短或藏起，以及按 F10 时交焦点的入口。

import type { RegionParts } from './frame-parts'

/**
 * 菜单栏正中一段按整条菜单栏的宽度居中：行首、行尾两段的内容各自挡住一边，取离中线近的那一边定出以中线对称的空当；
 * 内容放得下照原宽，放不下截到空当的宽（里面的作者内容截断加省略号），空当窄过这一段的最小宽就藏起。bars 是登记了的菜单栏区。
 */
export function fitMenubarCenter(view: Window | null, bars: readonly RegionParts[]): void {
  if (!view)
    return
  for (const parts of bars) {
    const center = parts.zones.center!
    center.style.removeProperty('max-inline-size')
    center.hidden = false
    const bar = parts.element.getBoundingClientRect()
    if (center.childElementCount === 0 || bar.width === 0)
      continue
    const style = view.getComputedStyle(parts.element)
    const gap = Number.parseFloat(style.columnGap) || 0
    const middle = bar.left + bar.width / 2
    let left = bar.left + (Number.parseFloat(style.paddingLeft) || 0)
    let right = bar.right - (Number.parseFloat(style.paddingRight) || 0)
    for (const zone of [parts.zones.start, parts.zones.end, parts.close?.hidden === false ? parts.close : undefined]) {
      const box = zone?.getBoundingClientRect()
      if (box === undefined || box.width === 0)
        continue
      if (box.left + box.width / 2 < middle)
        left = Math.max(left, box.right + gap)
      else
        right = Math.min(right, box.left - gap)
    }
    const room = 2 * Math.min(middle - left, right - middle)
    if (center.getBoundingClientRect().width <= room + 0.5)
      continue
    if (room >= (Number.parseFloat(view.getComputedStyle(center).minInlineSize) || 0))
      center.style.maxInlineSize = `${Math.floor(room)}px`
    else
      center.hidden = true
  }
}

/** 菜单栏里第一个看得见、能用 Tab 走到的元素（菜单栏本身，窄屏时是那颗「菜单」钮）；bars 是此刻显示的菜单栏区，都没有时没有。 */
export function menubarEntry(bars: readonly (HTMLElement | undefined)[]): HTMLElement | undefined {
  for (const element of bars) {
    const candidates = element?.querySelectorAll<HTMLElement>('button, [tabindex], a[href], input, select, textarea') ?? []
    const entry = [...candidates].find(item => item.tabIndex >= 0 && !(item as HTMLButtonElement).disabled && (typeof item.checkVisibility !== 'function' || item.checkVisibility()))
    if (entry)
      return entry
  }
  return undefined
}
