/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Anchor, Direction, Placement, PositionOptions, VirtualAnchor } from '@xihan-ui/core'

// 浮层交给定位引擎的默认落点与间距；各族机器统一引这里，不靠引擎自己的兜底。

/** 气泡类浮层（tooltip / hover-card / popover / popconfirm / tour）的默认落点：居中对着锚点。 */
export const OVERLAY_PLACEMENT_ANCHORED: Placement = 'bottom'

/** 列表类浮层（select / combobox / 各 picker / menu 族）的默认落点：起始缘与锚点对齐。 */
export const OVERLAY_PLACEMENT_LIST: Placement = 'bottom-start'

/** 浮层与锚点之间的默认间距（px）。 */
export const OVERLAY_OFFSET = 8

// 浮层箭头交给定位引擎的量。引擎量不到箭头，只能由这边按皮肤的设计档位交进去。

/**
 * 箭头在交叉轴上占的宽度。皮肤画的是边长 --xh-overlay-arrow-size（8px）的方块转 45 度，
 * 交叉轴上占的是它的对角线。
 */
export const OVERLAY_ARROW_SIZE = 8 * Math.SQRT2

/** 箭头中心距浮层两端的最小距离，让开浮层圆角 --xh-shape-overlay（8px）。 */
export const OVERLAY_ARROW_PADDING = 8

/** 浮层交给定位引擎的公共那几项；各族多出来的（定位微调、tour 的盖住锚点、碰撞边界）摊在调用处。 */
export interface OverlayPositionInput {
  placement: Placement
  offset: number
  dir: Direction | undefined
  /** 画箭头的族才要：引擎量不到箭头，尺寸与让开圆角的余量由这里交进去。 */
  arrow?: boolean
  /** 要按可用空间限高限宽的族才要：落定那一侧的可用空间由 connect 转成内联自定义属性给皮肤。 */
  size?: boolean
}

/**
 * 浮层的定位参数。positioner 渲染成 fixed，坐标系必须跟着走视口系；start / end 是逻辑对齐，
 * RTL 下行内轴要翻过来，所以方向一并交进去。
 */
export function overlayPositionOptions(o: OverlayPositionInput): PositionOptions {
  return {
    placement: o.placement,
    offset: o.offset,
    strategy: 'fixed',
    dir: o.dir,
    ...(o.arrow ? { arrow: { size: OVERLAY_ARROW_SIZE, padding: OVERLAY_ARROW_PADDING } } : {}),
    ...(o.size ? { size: true } : {}),
  }
}

/**
 * 锚定浮层（popover / popconfirm / hover-card / tooltip）共有的定位微调，原样交给定位引擎。
 * 不写就不交，缺省落在引擎自己那一档：空间不足翻到对侧，只受视口与裁剪祖先约束。
 */
export interface OverlayPositioningProps {
  /**
   * 交叉轴上再挪多少，缺省 0。正值往交叉轴的结束方向挪：落在上下两侧时往行内结束方向（RTL 下向左），
   * 落在左右两侧时往下；先于翻面与贴边挪位，箭头仍对着锚点中心。
   */
  crossOffset?: number
  /** 空间不足时翻到对侧，缺省 true；false 时守着 placement 那一侧，交叉轴贴边挪位照旧。 */
  flip?: boolean
  /**
   * 碰撞边界：浮层只在这块区域与视口的交集里摆，翻面、贴边挪位与可用空间都以交集为界。
   * 收元素或带 getBoundingClientRect() 的对象，每次定位现读它此刻的矩形。
   */
  boundary?: Element | VirtualAnchor | null
}

/** 定位微调转成引擎参数：只带作者写了的那几项，没写的留给引擎缺省。 */
export function overlayPositioningOptions(props: OverlayPositioningProps): Pick<PositionOptions, 'crossOffset' | 'flip' | 'boundary'> {
  const out: Pick<PositionOptions, 'crossOffset' | 'flip' | 'boundary'> = {}
  // 只带作者写了的几项，没写的不进结果
  if (props.crossOffset)
    out.crossOffset = props.crossOffset
  if (props.flip !== undefined)
    out.flip = props.flip
  if (props.boundary)
    out.boundary = props.boundary
  return out
}

/**
 * 锚点是不是元素。虚拟锚点（指针落点、文本选区）只给得出矩形：接不了焦点、写不了读屏属性，
 * 也不能记成层的分支，这几处只认元素锚点。
 */
export function overlayAnchorElement(anchor: Anchor | null | undefined): HTMLElement | null {
  return anchor != null && (anchor as Partial<Node>).nodeType === 1 ? anchor as HTMLElement : null
}

/** 定位结果的最小形状：算出来才有坐标，锚点滚出视区时引擎置 hidden。 */
export interface OverlayPlacementLike {
  x?: number
  y?: number
  hidden?: boolean
}

export interface OverlayAvailableSpaceLike {
  availableWidth?: number
  availableHeight?: number
}

/** 数值转成像素串；没有数值给空串（撤销声明）。 */
function pixel(value: number | undefined): string {
  return value != null ? `${value}px` : ''
}

/** 固定定位层的三项行内样式；坐标未结算时沿用既有 0px 占位。 */
export function overlayFixedStyle(
  position: OverlayPlacementLike | null | undefined,
  fallback?: OverlayPlacementLike | null,
): Record<string, string> {
  return {
    position: 'fixed',
    left: pixel(position?.x ?? fallback?.x ?? 0),
    top: pixel(position?.y ?? fallback?.y ?? 0),
  }
}

/**
 * 定位引擎的可用尺寸投影到族私有 CSS 变量。低于下限时写空串撤销声明，
 * 避免贴边的 0 把面板压扁；绝大多数族使用 96px，特殊族显式传自己的块轴下限。
 */
export function overlayAvailableSpaceVars(
  scope: string,
  available: OverlayAvailableSpaceLike | null | undefined,
  heightFloor: number | null = 96,
): Record<string, string> {
  const prefix = `--xh-_${scope}-available-`
  const out: Record<string, string> = {
    [`${prefix}w`]: available?.availableWidth != null && available.availableWidth >= 96
      ? pixel(available.availableWidth)
      : '',
  }
  // 给了块轴下限才写高度变量
  if (heightFloor != null) {
    out[`${prefix}h`] = available?.availableHeight != null && available.availableHeight >= heightFloor
      ? pixel(available.availableHeight)
      : ''
  }
  return out
}

/** 锚点实测宽度；未结算时写空串撤销族私有声明。 */
export function overlayAnchorWidthVar(scope: string, width: number | undefined): Record<string, string> {
  return { [`--xh-_${scope}-anchor-w`]: pixel(width) }
}

/** 箭头交叉轴落点；两轴始终同时写，翻面后不会残留上一帧。 */
export function overlayArrowVars(
  scope: string,
  arrow: OverlayPlacementLike | null | undefined,
): Record<string, string> {
  return {
    [`--xh-_${scope}-arrow-x`]: pixel(arrow?.x),
    [`--xh-_${scope}-arrow-y`]: pixel(arrow?.y),
  }
}

/**
 * 浮层此刻是否已经落位——这是它能不能被看见的唯一判据。
 *
 * 坐标依赖浮层自己的尺寸，而尺寸要等元素进 DOM 参与排版才量得到，
 * 「先定位再展开」做不到，顺序只能是渲染、量、定位。所以默认态是藏着：
 * 皮肤基线给所有定位层 visibility: hidden，只有带 data-positioned 的才露出来。
 * 这样忘了接线的新浮层只会不显示（响亮失败），而不是先在视口左上角闪一帧。
 *
 * 判据与展开态无关：收起中的面板要留着上一次的坐标把退场播完；
 * 重开前由各机器的 trackPosition 先把坐标清掉，于是再次落位前同样藏着。
 * (0, 0) 是合法坐标，不能拿它当「还没算」——只认 x 是否存在。
 *
 * 藏用 visibility 而非 display：后者会让浮层退出排版，引擎量不到尺寸，于是永远算不出位置。
 */
export function overlayPositioned(position: OverlayPlacementLike | null | undefined): boolean {
  return position?.x != null && position.hidden !== true
}
