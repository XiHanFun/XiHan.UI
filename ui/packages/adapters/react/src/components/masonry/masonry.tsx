/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { MasonryColumns, MasonryGap, MasonryMeasurement, MasonryProps } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { connectMasonry, distributeMasonry, measureMasonry, resolveMasonryColumns, sameMasonryHeights } from '@xihan-ui/headless'
import { Children, Fragment, isValidElement, useCallback, useRef, useState } from 'react'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { reactNormalize } from '../../runtime/normalize-props'

/**
 * 把 children 摊平为一个个项。
 *
 * `Children.toArray` 把数组与 null / undefined / 布尔一并处理，这里只再摊平片段
 * 与滤除纯空白文本：片段不摊平就整段算一项，一列中会放入所有内容；纯空白不渲染任何像素，
 * 保留会占用一个格位。
 */
function masonryItems(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = []
  // 把 children 摊平成项：丢掉纯空白文本，片段展开成它的子项，其余原样保留
  for (const node of Children.toArray(children)) {
    // 文本节点
    if (typeof node === 'string') {
      // 纯空白不渲染任何像素，不占格位
      if (node.trim() !== '')
        out.push(node)
      continue
    }
    // 片段：递归摊平它的子项
    if (isValidElement(node) && node.type === Fragment) {
      out.push(...masonryItems((node.props as { children?: ReactNode }).children))
      continue
    }
    out.push(node)
  }
  return out
}

export interface XhMasonryProps extends ComponentPropsWithRef<'div'> {
  /**
   * 分几列，未写时按三列。也接受断点对象 `{ base, sm, md, lg, xl }`，逐档写各自的列数，
   * 未写的档沿用比它窄的一档。换档依据容器自身的宽度，不是视口宽度。
   */
  columns?: MasonryColumns
  /** 列与列、项与项之间的间距档位；换算为哪个令牌归皮肤。 */
  gap?: MasonryGap
  /** 按文档序逐列填充；未写时最短列优先。 */
  sequential?: boolean
}

/** 瀑布流容器：列按当前档位铺设，项按测得的高度落入某一列。 */
export function XhMasonry({ columns, gap, sequential, children, ...rest }: XhMasonryProps): ReactNode {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<ResizeObserver | null>(null)
  /** 当前挂载观察器的节点，与新一轮比对后才决定是否重新挂载。 */
  const observedRef = useRef<HTMLElement[]>([])
  /** 容器自身的宽度，换档依据它。 */
  const [width, setWidth] = useState(0)
  /** 按作者写的项序排列的实测高度。 */
  const [heights, setHeights] = useState<readonly number[]>([])

  /** Headless 只产出测量快照；是否写入 React 状态仍由适配器决定。 */
  const publishMeasurement = useCallback((measurement: MasonryMeasurement): void => {
    setWidth(previous => (previous === measurement.width ? previous : measurement.width))
    setHeights(previous => (sameMasonryHeights(previous, measurement.heights) ? previous : measurement.heights))
  }, [])

  /** 测量一遍容器宽度与每一项的高度。测得的与上一遍一样则不写入，否则每测一次重排一次无法终止。 */
  const measure = useCallback((): void => {
    const el = rootRef.current
    // 容器还没挂上：无从量起
    if (!el)
      return
    publishMeasurement(measureMasonry(el))
  }, [publishMeasurement])

  /** 项增删后把观察器挂载到新的一批节点上，再测量一遍。节点未变则不重新挂载：重新挂载会多运行一轮回调。 */
  const sync = useCallback((): void => {
    const el = rootRef.current
    // 容器还没挂上：无从量起
    if (!el)
      return
    const measurement = measureMasonry(el)
    const next = [el, ...measurement.items]
    const changed = next.length !== observedRef.current.length
      || next.some((node, index) => node !== observedRef.current[index])
    // 在场的节点变了：重新挂观察器
    if (observerRef.current && changed) {
      observerRef.current.disconnect()
      // 容器与每一项都要观察，项高变化才会触发重排
      for (const node of next) observerRef.current.observe(node)
      observedRef.current = next
    }
    publishMeasurement(measurement)
  }, [publishMeasurement])

  useIsomorphicLayoutEffect(() => {
    const win = rootRef.current?.ownerDocument.defaultView
    // 无布局环境没有 ResizeObserver：只在提交后量，之后不再跟随尺寸变化
    if (win && typeof win.ResizeObserver === 'function')
      observerRef.current = new win.ResizeObserver(() => measure())
    return () => {
      observerRef.current?.disconnect()
      observerRef.current = null
      observedRef.current = []
    }
  }, [measure])

  // 不给依赖数组：每次提交后都对一遍观察名单并量一次，此刻节点已落进 DOM
  useIsomorphicLayoutEffect(sync)

  const items = masonryItems(children)
  const columnCount = resolveMasonryColumns(columns, width)
  const assign = distributeMasonry(
    items.map((_, index) => heights[index] ?? 0),
    columnCount,
    sequential ?? false,
  )
  const api = connectMasonry({ columns, gap, sequential } satisfies MasonryProps, reactNormalize)

  const rendered: ReactNode[] = []
  // 按列数逐列生成列容器，每列放分到它的项
  for (let column = 0; column < columnCount; column++) {
    const kids: ReactNode[] = []
    items.forEach((child, index) => {
      // 不属于当前这一列：跳过
      if (assign[index] !== column)
        return
      // 项各包一层：量高度要有个稳定的盒子，作者写什么内容都不影响
      // 键跟着作者写的 key 走，同一列内增删才不会连累后面几项重建
      const key = isValidElement(child) && child.key != null ? child.key : `xh-masonry-item-${index}`
      kids.push(
        <div key={key} {...api.getItemProps({ index, column })}>
          {child}
        </div>,
      )
    })
    rendered.push(
      <div key={column} {...api.getColumnProps({ index: column })}>
        {kids}
      </div>,
    )
  }

  return (
    <div
      {...mergeReactProps(
        api.getRootProps(),
        rest,
        { ref: rootRef },
      )}
    >
      {rendered}
    </div>
  )
}
