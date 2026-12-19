/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ContextFacade, PropFn, RefsFacade } from '@xihan-ui/core'
import type { SpringPhysical, SpringPresetName, SpringValue } from '@xihan-ui/motion'
import type { PinchSnapshot, TrackedPoint } from '@xihan-ui/pointer'
import type { OverlayRelease } from '../shared/overlay/overlay-shell'
import type { ImageViewerImageStatus, ImageViewerItem, ImageViewerPressedPart, ImageViewerRefs, ImageViewerSchema, ImageViewerTransform } from './image-viewer.types'
import { requireOverlayKit, setup } from '@xihan-ui/core'
import { createSpringValue, glideSpring, projectRelease, rubberClamp } from '@xihan-ui/motion'
import { createMultiPointerSession, pinchChange, pinchSnapshot, resolveSessionDoc } from '@xihan-ui/pointer'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { trackLiquidPart } from '../shared/liquid'
import { clampIndex } from '../shared/number'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { createModalLayerResources, overlayCloseOnDismiss, setupLayerTransaction, trackPresenceResources } from '../shared/overlay/overlay-shell'

const { createMachine } = setup<ImageViewerSchema>()

export const IMAGE_VIEWER_ZOOM_STEP = 0.5
export const IMAGE_VIEWER_MIN_SCALE = 0.25
export const IMAGE_VIEWER_MAX_SCALE = 8

/** 没有任何变换的基准态。 */
export const IMAGE_VIEWER_IDENTITY: ImageViewerTransform = {
  scale: 1,
  rotate: 0,
  flipX: false,
  flipY: false,
  x: 0,
  y: 0,
}

/** 图集张数；不是数组按 0 张。 */
export function imageViewerCount(items: readonly ImageViewerItem[] | undefined): number {
  return Array.isArray(items) ? items.length : 0
}

/** 把任意来路的下标夹进 [0, count - 1]；空清单一律 0。 */
export function clampImageViewerIndex(index: number | undefined, count: number): number {
  return clampIndex(index ?? 0, count)
}

/** 前后翻页的落点；loop 时回绕，否则停在两端。 */
export function stepImageViewerIndex(index: number, delta: number, count: number, loop: boolean): number {
  // 没有图：下标恒为 0
  if (count <= 0)
    return 0
  const next = index + delta
  // 循环翻页：首尾相接，负数也回绕到末尾
  if (loop)
    return ((next % count) + count) % count
  return Math.min(Math.max(next, 0), count - 1)
}

/** 松手惯性的投影时间（秒）：滑行按 e^(−t / 这么久) 减速，停在「位置 + 速度 × 这么久」。 */
const INERTIA_SECONDS = 0.3

/** 平移越出范围时的橡皮筋尺寸（像素）：越拉越沉，趋近这么远。 */
const PAN_STRETCH = 80

/** 图片与视口节点：平移范围按两者的尺寸算。量不到时（纯逻辑驱动）返回 null，平移不设限。 */
function partEl(refs: RefsFacade<ImageViewerSchema>, part: 'image' | 'viewport'): HTMLElement | null {
  return refs.get('getContentEl')()?.querySelector<HTMLElement>(`[data-scope="image-viewer"][data-part="${part}"]`) ?? null
}

/**
 * 平移范围（两轴各自的半宽）：放大、旋转后的外接框超出视口的那一半；图比视口小时为 0，只能居中。
 * 量不到节点或尺寸为 0 时返回 null。
 */
function panLimits(refs: RefsFacade<ImageViewerSchema>, t: ImageViewerTransform): { x: number, y: number } | null {
  const image = partEl(refs, 'image')
  const viewport = partEl(refs, 'viewport')
  // 图片或视口节点还没挂上：量不出范围
  if (!image || !viewport)
    return null
  const w = image.offsetWidth * Math.abs(t.scale)
  const h = image.offsetHeight * Math.abs(t.scale)
  // 节点尺寸为 0（还没布局）：量不出范围
  if (!w || !h || !viewport.clientWidth || !viewport.clientHeight)
    return null
  const rad = (t.rotate * Math.PI) / 180
  const cos = Math.abs(Math.cos(rad))
  const sin = Math.abs(Math.sin(rad))
  const round = (value: number): number => Math.round(value * 100) / 100
  return {
    x: round(Math.max(0, (w * cos + h * sin - viewport.clientWidth) / 2)),
    y: round(Math.max(0, (w * sin + h * cos - viewport.clientHeight) / 2)),
  }
}

/** 把平移收进范围；量不到范围时原样返回。 */
function clampPan(refs: RefsFacade<ImageViewerSchema>, t: ImageViewerTransform): ImageViewerTransform {
  const limits = panLimits(refs, t)
  // 量不出范围：不收，原样返回
  if (!limits)
    return t
  const x = Math.min(Math.max(t.x, -limits.x), limits.x)
  const y = Math.min(Math.max(t.y, -limits.y), limits.y)
  return x === t.x && y === t.y ? t : { ...t, x, y }
}

/** 跟手时越出范围的那段按橡皮筋衰减。 */
function resistPan(refs: RefsFacade<ImageViewerSchema>, t: ImageViewerTransform): ImageViewerTransform {
  const limits = panLimits(refs, t)
  // 量不出范围：不衰减，原样返回
  if (!limits)
    return t
  return { ...t, x: rubberClamp(t.x, -limits.x, limits.x, PAN_STRETCH), y: rubberClamp(t.y, -limits.y, limits.y, PAN_STRETCH) }
}

/** 撤下松手后的平移弹簧，平移停在它此刻的位置。 */
function stopInertia(refs: RefsFacade<ImageViewerSchema>, context: ContextFacade<ImageViewerSchema>): void {
  const inertia = refs.get('inertia')
  inertia?.x?.stop()
  inertia?.y?.stop()
  refs.set('inertia', null)
  context.set('settling', false)
}

/**
 * 松手落定：两轴各自判断，量不到范围时不动。
 *
 * - 已越出范围的一轴：硬弹簧从此刻的位置收回边界。
 * - 在范围内、投影落点也在范围内：顺着松手速度惯性滑行，停在落点。
 * - 在范围内、投影落点越过边界：照原速滑到边界，碰到的那一刻以那一刻的速度交给硬弹簧收回边界；
 *   越出的那段与跟手同一条橡皮筋，越界量再快也到不了 PAN_STRETCH——轻碰一下再停。
 *   不把落点夹到边界再交给同一支滑行弹簧：临界阻尼弹簧带着松手速度奔向截短的目标会冲过头，
 *   越界量约为被截掉那段投影的 0.37 倍，快甩时露出视口底色，还要拖三四秒才落定。
 */
function settlePan(refs: RefsFacade<ImageViewerSchema>, context: ContextFacade<ImageViewerSchema>, velocity: { x: number, y: number }): void {
  stopInertia(refs, context)
  const image = partEl(refs, 'image')
  const t = context.get('transform')
  const limits = panLimits(refs, t)
  // 图节点或范围缺一：量不出，不落定
  if (!image || !limits)
    return
  // 两轴当前各自的那支弹簧：滑到边界交给回弹时换成回弹那支，stopInertia 停的是换过之后的
  const inertia: { x: SpringValue | null, y: SpringValue | null } = { x: null, y: null }
  // 单条轴的落定：返回这条轴的动画，没有要动的就返回 null
  const axis = (key: 'x' | 'y'): Promise<unknown> | null => {
    const at = t[key]
    const limit = limits[key]
    const speed = velocity[key]
    const write = (value: number): void => context.set('transform', { ...context.get('transform'), [key]: value })
    // 起一支弹簧，并登记为这条轴当前的惯性，供被打断时停掉
    const spring = (physics: SpringPresetName | SpringPhysical, from: number, onUpdate: (value: number) => void): SpringValue => {
      const value = createSpringValue({ spring: physics, value: from, target: image, onUpdate })
      inertia[key] = value
      return value
    }
    // 已越出范围：用硬弹簧收回边界
    if (Math.abs(at) > limit + 0.5)
      return spring('stiff', at, write).to(Math.sign(at) * limit, { velocity: 0 })
    const landing = projectRelease(at, speed, INERTIA_SECONDS)
    const bound = Math.min(Math.max(landing, -limit), limit)
    // 落点与当前位置几乎重合且几乎没有速度：不起动画，只把位置吸附进范围
    if (Math.abs(bound - at) < 0.5 && Math.abs(speed) < 5) {
      if (bound !== at)
        write(bound)
      return null
    }
    // 落点在范围内：顺着松手速度惯性滑行，停在落点
    if (bound === landing)
      return spring(glideSpring(INERTIA_SECONDS), at, write).to(landing, { velocity: speed })
    // 越出的那段按橡皮筋衰减：弹簧在未衰减的坐标里走，写出前再衰减
    const bounce = (contact: number): Promise<unknown> =>
      spring('stiff', bound, value => write(rubberClamp(value, -limit, limit, PAN_STRETCH))).to(bound, { velocity: contact })
    const direction = Math.sign(speed)
    // 已在边界上且速度还朝外：直接以松手速度回弹
    if ((at - bound) * direction >= 0)
      return bounce(speed)
    // 滑到边界时的速度恰是被截掉那段投影 ÷ 投影时间（滑行位移按 e^(−t / τ) 衰减，速度与剩余位移成正比）。
    // 越过边界的那一帧不写滑行的值，写边界、从边界以这个速度起回弹：回弹只比理想时刻晚不到一帧，越界量与帧间隔无关
    let bounced: Promise<unknown> | null = null
    const glide = spring(glideSpring(INERTIA_SECONDS), at, (value) => {
      // 已经交给回弹：滑行弹簧不再写值
      if (bounced)
        return
      // 还没碰到边界：照常写滑行的值
      if ((value - bound) * direction < 0) {
        write(value)
        return
      }
      bounced = bounce((landing - bound) / INERTIA_SECONDS)
      write(bound)
      glide.stop()
    })
    return glide.to(landing, { velocity: speed }).then(() => bounced)
  }
  const x = axis('x')
  const y = axis('y')
  // 两轴都没有要动的：不进滑行态
  if (!x && !y)
    return
  refs.set('inertia', inertia)
  context.set('settling', true)
  // 两轴都落定（或被新的按下、缩放打断）才撤下；打断时 stopInertia 已经收过尾
  void Promise.all([x, y]).then(() => {
    // 只认当前这一批弹簧：已被新一轮落定或打断换掉的不收尾
    if (refs.get('inertia') === inertia) {
      refs.set('inertia', null)
      context.set('settling', false)
    }
  })
}

/** 缩放倍率夹进 [min, max]；不是有限数按 1 倍。 */
function clampScale(scale: number, min: number, max: number): number {
  if (!Number.isFinite(scale))
    return 1
  return Math.min(Math.max(scale, min), max)
}

/** 两个变换逐项相等；b 缺席算不等。 */
function sameTransform(a: ImageViewerTransform, b: ImageViewerTransform | undefined): boolean {
  return !!b && a.scale === b.scale && a.rotate === b.rotate && a.flipX === b.flipX && a.flipY === b.flipY && a.x === b.x && a.y === b.y
}

/**
 * 按住的那颗按钮此刻是不是已经转成原生 disabled：贴住缩放端点的缩放钮、到边界（不回绕）的翻页钮。
 * 按住 Enter 一路放大到 maxScale、翻到末张，或宿主改写 loop / 端点，按钮转禁用后不会再来 keyup，按压面得由机器收。
 * 其余按钮没有禁用态。
 */
function pressedPartInert(
  prop: PropFn<ImageViewerSchema>,
  transform: ImageViewerTransform,
  index: number,
  part: ImageViewerPressedPart,
): boolean {
  // 缩放钮：到了放大 / 缩小的端点就是原生禁用
  if (part === 'zoom-in-trigger')
    return transform.scale >= (prop('maxScale') ?? IMAGE_VIEWER_MAX_SCALE)
  if (part === 'zoom-out-trigger')
    return transform.scale <= (prop('minScale') ?? IMAGE_VIEWER_MIN_SCALE)
  // 其余按钮（除翻页钮外）没有禁用态
  if (part !== 'prev-trigger' && part !== 'next-trigger')
    return false
  const count = imageViewerCount(prop('collection'))
  const current = clampImageViewerIndex(index, count)
  const loop = prop('loop') ?? true
  return part === 'prev-trigger'
    ? !(count > 1 && (loop || current > 0))
    : !(count > 1 && (loop || current < count - 1))
}

// 开合编进 FSM 状态；下标住在 cell 里收口受控与非受控。变换是纯展示态，
// 不受控也不发回调，换图与重开都归零。
export const imageViewerMachine = createMachine({
  name: 'image-viewer',
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    index: cell<number>(() => ({
      value: prop('index'),
      defaultValue: prop('defaultIndex') ?? 0,
      onChange: index => prop('onIndexChange')?.({ index }),
    })),
    transform: cell<ImageViewerTransform>(() => ({ defaultValue: IMAGE_VIEWER_IDENTITY, isEqual: sameTransform })),
    panning: cell<boolean>(() => ({ defaultValue: false })),
    settling: cell<boolean>(() => ({ defaultValue: false })),
    imageStatus: cell<ImageViewerImageStatus>(() => ({ defaultValue: 'loading' })),
    // 按压通道：正被按住的那颗按钮，与开合无关
    pressed: cell<ImageViewerPressedPart | null>(() => ({ defaultValue: null })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    getContentEl: () => null,
    panSession: null,
    pinchSession: null,
    gesture: null,
    inertia: null,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // 退出期间模态资源不能跟着逻辑状态立即拆：Presence 的所有视觉租约清空后才释放。
  effects: ['trackOverlay'],
  // 三路监听：受控 open 写回；换图时弃掉变换并重置取图相位；按住途中按钮转禁用时松开按压
  watch: ({ track, prop, context, action }) => {
    // 受控时用户事件只发意图回调；宿主写回 open 后由这里派发 CONTROLLED.* 无条件回写
    track([() => prop('open')], () => action(['syncOpen']))
    // 换图即弃掉上一张的缩放与平移，受控写回的下标也走这一条
    track([context.dep('index')], () => action(['resetTransform', 'resetImageStatus']))
    // 按住途中按钮转禁用：按住 Enter 放大到端点 / 翻到末张、宿主改写 loop 或端点，按钮原生 disabled 后不会再来 keyup
    track([
      context.dep('transform'),
      context.dep('index'),
      () => prop('collection'),
      () => prop('loop'),
      () => prop('minScale'),
      () => prop('maxScale'),
    ], () => action(['releaseWhenInert']))
  },
  // 按压通道挂根级：收起途中 Presence 还留着按钮，PRESS.END 照收；开合两态之外的 PRESS.START 由守卫拦
  on: {
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // closed：看片层收起；只能打开，或预先换好下标
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // OPEN：受控时只发意图回调、由宿主写回 open；非受控才自己切到 open
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
        // 收起时也收换下标：缩略图墙上点哪一张，先把下标换过去再展开，看片层一打开就是那一张
        'INDEX.SET': { actions: ['setIndex'] },
      },
    },
    // open：看片层展开，缩放、旋转、翻转、翻页与触摸手势都在这一态处理
    open: {
      // 每次展开都从基准态看起
      entry: ['resetTransform', 'resetImageStatus'],
      effects: ['trackPointers', 'trackLiquid'],
      // 收起即松开：按住 Enter 关掉浮层，关闭钮随内容一起藏起，不会再来 keyup 或 blur
      exit: ['pointersEnd', 'releasePress'],
      on: {
        // CLOSE：受控时只发意图回调；非受控才自己切到 closed
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        'INDEX.SET': { actions: ['setIndex'] },
        'INDEX.NEXT': { actions: ['goNext'] },
        'INDEX.PREV': { actions: ['goPrev'] },
        'ZOOM.BY': { actions: ['zoomBy'] },
        'ZOOM.SET': { actions: ['zoomTo'] },
        'ROTATE.BY': { actions: ['rotateBy'] },
        'FLIP': { actions: ['flip'] },
        'TRANSFORM.RESET': { actions: ['resetTransform'] },
        'IMAGE.LOAD': { actions: ['setImageLoaded'] },
        'IMAGE.ERROR': { actions: ['setImageError'] },
        'POINTERS.DOWN': { actions: ['pointersDown'] },
        'POINTERS.CHANGE': { actions: ['pointersChange'] },
        'POINTERS.END': { actions: ['pointersEnd'] },
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<ImageViewerSchema>(),
      // 只在展开态接；贴住端点的缩放钮与到边界的翻页钮是原生 disabled，那份事实由 connect 判定后随事件带入
      canPress: ({ state, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && state.matches('open') && !e.disabled
      },
    },
    actions: {
      ...controlledOpenActions<ImageViewerSchema>({ reason: true }),
      clearOpenedAtMount,
      // 记下正被按住的是哪颗按钮
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.part)
      },
      // 只收自己那一下：另一颗钮的 keyup 不该把正按着的这颗松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressed') === e.part)
          context.set('pressed', null)
      },
      releasePress: ({ context }) => context.set('pressed', null),
      // 按住的那颗按钮已转成原生禁用：替它松开
      releaseWhenInert: ({ context, prop }) => {
        const part = context.get('pressed')
        if (part != null && pressedPartInert(prop, context.get('transform'), context.get('index'), part))
          context.set('pressed', null)
      },
      // 越界下标在写入口就夹掉，受控宿主拿到的回调值永远可用
      setIndex: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type === 'INDEX.SET')
          context.set('index', clampImageViewerIndex(e.index, imageViewerCount(prop('collection'))))
      },
      // 翻到下一张，循环时末张接回首张
      goNext: ({ context, prop }) => {
        const count = imageViewerCount(prop('collection'))
        const current = clampImageViewerIndex(context.get('index'), count)
        context.set('index', stepImageViewerIndex(current, 1, count, prop('loop') ?? true))
      },
      // 翻到上一张，循环时首张接回末张
      goPrev: ({ context, prop }) => {
        const count = imageViewerCount(prop('collection'))
        const current = clampImageViewerIndex(context.get('index'), count)
        context.set('index', stepImageViewerIndex(current, -1, count, prop('loop') ?? true))
      },
      // 按步长放大或缩小，夹进缩放范围；先停掉滑行中的惯性
      zoomBy: ({ context, prop, event, refs }) => {
        const e = event.current()
        if (e.type !== 'ZOOM.BY')
          return
        stopInertia(refs, context)
        const step = prop('zoomStep') ?? IMAGE_VIEWER_ZOOM_STEP
        const t = context.get('transform')
        const scale = clampScale(
          t.scale + e.delta * step,
          prop('minScale') ?? IMAGE_VIEWER_MIN_SCALE,
          prop('maxScale') ?? IMAGE_VIEWER_MAX_SCALE,
        )
        // 缩回 1 以内平移就没意义了，一并归位，免得图飘在视口外找不回来；放大缩小后平移收进新的范围
        context.set('transform', clampPan(refs, { ...t, scale, x: scale <= 1 ? 0 : t.x, y: scale <= 1 ? 0 : t.y }))
      },
      // 直接设定缩放倍率，夹进缩放范围；先停掉滑行中的惯性
      zoomTo: ({ context, prop, event, refs }) => {
        const e = event.current()
        if (e.type !== 'ZOOM.SET')
          return
        stopInertia(refs, context)
        const t = context.get('transform')
        const scale = clampScale(
          e.scale,
          prop('minScale') ?? IMAGE_VIEWER_MIN_SCALE,
          prop('maxScale') ?? IMAGE_VIEWER_MAX_SCALE,
        )
        context.set('transform', clampPan(refs, { ...t, scale, x: scale <= 1 ? 0 : t.x, y: scale <= 1 ? 0 : t.y }))
      },
      // 转过 90° 后外接框的宽高对调，平移收进新的范围
      rotateBy: ({ context, event, refs }) => {
        const e = event.current()
        if (e.type !== 'ROTATE.BY')
          return
        stopInertia(refs, context)
        const t = context.get('transform')
        context.set('transform', clampPan(refs, { ...t, rotate: t.rotate + e.delta }))
      },
      // 翻转一条轴
      flip: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'FLIP')
          return
        const t = context.get('transform')
        context.set('transform', e.axis === 'x' ? { ...t, flipX: !t.flipX } : { ...t, flipY: !t.flipY })
      },
      resetTransform: ({ context, refs }) => {
        stopInertia(refs, context)
        context.set('transform', IMAGE_VIEWER_IDENTITY)
      },
      resetImageStatus: ({ context }) => context.set('imageStatus', 'loading'),
      setImageLoaded: ({ context }) => context.set('imageStatus', 'loaded'),
      setImageError: ({ context }) => context.set('imageStatus', 'error'),
      /** 一根手指落在图上：交给会话跟着，并按当前点数拍基准。 */
      pointersDown: ({ context, refs, event }) => {
        const e = event.current()
        if (e.type !== 'POINTERS.DOWN')
          return
        const session = refs.get('gesture')
        // 手势会话还没建（浮层没打开）：忽略
        if (!session)
          return
        // 滑行或回弹途中按下：停在此刻的位置，从这里接着拖
        stopInertia(refs, context)
        session.add({ pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY })
        rebase(context, refs, session.points())
        context.set('panning', true)
      },

      /**
       * 触点动了。一根手指是平移，两根是缩放；点数一变就重拍基准——
       * 从双指退回单指时不重拍的话，剩下那根会带着上一段的基准继续走，图会跳一下。
       */
      pointersChange: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'POINTERS.CHANGE')
          return
        const points = e.points
        const pinch = refs.get('pinchSession')
        const pan = refs.get('panSession')

        // 两指及以上：缩放
        if (points.length >= 2) {
          // 双指基准还没拍（刚从单指转来）：先重拍，下一拍再算
          if (!pinch) {
            rebase(context, refs, points)
            return
          }
          applyPinch(context, prop, pinch, pinchSnapshot(points[0]!, points[1]!))
          context.set('transform', resistPan(refs, context.get('transform')))
          return
        }

        if (points.length === 1) {
          // 上一拍还是双指：这一拍先重拍成单指基准，位移从这里重新起量
          if (pinch || !pan) {
            rebase(context, refs, points)
            return
          }
          const t = context.get('transform')
          // 越出范围的那段按橡皮筋衰减：图比视口小时只能拖出一小截，松手弹回居中
          context.set('transform', resistPan(refs, {
            ...t,
            x: pan.originX + (points[0]!.clientX - pan.startX),
            y: pan.originY + (points[0]!.clientY - pan.startY),
          }))
        }
      },

      /**
       * 最后一根手指离开。最后一段是单指平移时顺着松手速度惯性滑行；双指缩放后抬手、被系统收走时不滑行。
       * 越出范围的平移都收回来。
       */
      pointersEnd: ({ context, refs, event }) => {
        const e = event.current()
        const panned = refs.get('panSession') != null
        refs.set('panSession', null)
        refs.set('pinchSession', null)
        context.set('panning', false)
        const glide = e.type === 'POINTERS.END' && panned && !e.canceled && e.velocity ? e.velocity : { x: 0, y: 0 }
        settlePan(refs, context, glide)
      },
      // 平移到事件给的坐标
      panMove: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PAN.MOVE')
          return
        const t = context.get('transform')
        context.set('transform', { ...t, x: e.x, y: e.y })
      },
      panEnd: ({ context, refs }) => {
        refs.set('panSession', null)
        context.set('panning', false)
      },
    },
    effects: {
      /** 打开期间，工具条、计数与三颗钮浮在图上：材质轴为 liquid 时按下层换色调、亮边随指针 */
      trackLiquid: ({ scope, flush }) => {
        const stops = ['toolbar', 'counter', 'prev-trigger', 'next-trigger', 'close-trigger']
          .map(part => trackLiquidPart(scope, flush, 'image-viewer', part))
        return () => stops.forEach(stop => stop())
      },

      // 装配顺序照 dialog：dismiss → focus → scroll 锁 → 背景失活。看片恒为模态。
      /**
       * 跟住落在图上的那几根手指。会话的生死跟着 open：离开时摘干净，
       * 拖到一半把浮层关掉也不会把监听留在文档上。
       */
      trackPointers: ({ refs, scope, send }) => {
        const session = createMultiPointerSession({
          doc: resolveSessionDoc(refs.get('getContentEl')() ?? scope.getDoc().documentElement),
          onChange: points => send({ type: 'POINTERS.CHANGE', points }),
          onEnd: ({ reason, velocity }) => send({ type: 'POINTERS.END', velocity, canceled: reason === 'pointercancel' }),
        })
        refs.set('gesture', session)
        return () => {
          session.dispose()
          refs.set('gesture', null)
          const inertia = refs.get('inertia')
          inertia?.x?.stop()
          inertia?.y?.stop()
          refs.set('inertia', null)
        }
      },

      // 展开期间登记层栈、挂 Esc 与点外消解、焦点陷阱与背景失活，退场播完才释放
      trackOverlay: ({ refs, prop, scope, send, flush, state, track }) => {
        const config = refs.get('config')
        const registerLayer = refs.get('registerLayer')
        // 无 DOM 环境（纯逻辑测试）：状态机照常转移，不挂副作用
        if (!config || !registerLayer)
          return undefined

        let reactivateFocus: (() => void) | undefined
        let returnFocusNow: (() => void) | undefined
        let revealBackgroundNow: ((then?: () => void) => void) | undefined
        let resyncModalNow: (() => void) | undefined
        const acquire = (): OverlayRelease => setupLayerTransaction(registerLayer, (layer, defer, run) => {
          const kit = requireOverlayKit()
          const getContentEl = refs.get('getContentEl')
          const dismiss = kit.createDismissLayer({
            config,
            layer,
            // 逻辑关闭后的退场帧仍在层栈里，不能再次消解或重复发 close 意图。
            onEscapeKeyDown: (e) => {
              // 已收起或作者不让 Esc 关闭：拦下这次消解
              if (state.get() !== 'open' || !(prop('closeOnEscape') ?? true))
                e.preventDefault()
            },
            // 点浮层外：同上，已收起或作者不让点外关闭就拦下
            onInteractOutside: (e) => {
              if (state.get() !== 'open' || !(prop('closeOnInteractOutside') ?? true))
                e.preventDefault()
            },
            onDismiss: overlayCloseOnDismiss(send),
          })
          defer(() => dismiss.dispose())

          const focus = kit.createFocusScope({
            config,
            layer,
            flush,
            container: getContentEl,
            trapped: () => state.get() === 'open',
            loop: true,
            restoreFocus: () => prop('restoreFocus') ?? true,
            // 指针打开时浏览器未必会把焦点留在 trigger；优先归还给语义触发器。
            restoreTarget: () => scope.getById<HTMLElement>(scope.partId('image-viewer', 'trigger')),
          })
          reactivateFocus = focus.reactivate
          returnFocusNow = focus.returnFocus
          defer(() => {
            // 仍是本次建立的那份才清；已被重新获取换掉的不动
            if (reactivateFocus === focus.reactivate)
              reactivateFocus = undefined
            if (returnFocusNow === focus.returnFocus)
              returnFocusNow = undefined
            focus.dispose()
          })

          const modalResources = createModalLayerResources({
            config,
            layer,
            enabled: () => true,
            targets: () => [
              getContentEl(),
              ...config.layerRegistry.elementsAbove(layer),
            ].filter(Boolean) as Element[],
            flush,
            run,
          })
          defer(modalResources.dispose)
          revealBackgroundNow = modalResources.reveal
          resyncModalNow = modalResources.sync
          defer(() => {
            // 仍是本次建立的那份才清；已被重新获取换掉的不动
            if (revealBackgroundNow === modalResources.reveal)
              revealBackgroundNow = undefined
            if (resyncModalNow === modalResources.sync)
              resyncModalNow = undefined
          })
          modalResources.sync()
        }, { registry: config.layerRegistry, flush })

        // 层、消解层、焦点域与模态资源共用一份租约：展开时至多建一次，退场播完才释放，退场途中重开原样复用
        return trackPresenceResources({
          presence: refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => {
            const release = acquire()
            return Object.assign(() => release(), {
              // 关闭时交接焦点：内容随即 inert，资源要留到退场播完，焦点不能跟着等。先撤下背景失活再归还，
              // 焦点不落进还对读屏藏着的背景（见 createModalLayerResources.reveal）
              returnFocus: () => {
                // 有背景失活就先撤下再归还焦点，免得焦点落进还对读屏藏着的背景
                if (revealBackgroundNow)
                  revealBackgroundNow(returnFocusNow)
                else
                  returnFocusNow?.()
              },
              reactivate: () => reactivateFocus?.(),
              // 退场播完后等开在本层里的层（比如内容里一颗按钮的提示）先退栈再释放
              nested: release.nested,
            })
          },
          // 关闭时撤下的背景失活在重开时补回
          onReopen: () => resyncModalNow?.(),
          doc: scope.getDoc(),
          flush,
          scope,
        })
      },
    },
  },
})

/**
 * 按当前点数重拍基准。
 *
 * 一根手指记平移的起点，两根记双指的几何；两者互斥——点数一变就把另一份清掉，
 * 留着的话下一拍会拿过期的基准去算，图会跳。
 */
function rebase(
  context: { get: (k: 'transform') => ImageViewerTransform },
  refs: { set: <K extends 'panSession' | 'pinchSession'>(k: K, v: ImageViewerRefs[K]) => void },
  points: readonly TrackedPoint[],
): void {
  const t = context.get('transform')
  // 两指及以上记双指几何，一指记平移起点
  if (points.length >= 2) {
    refs.set('panSession', null)
    refs.set('pinchSession', { start: pinchSnapshot(points[0]!, points[1]!), scale: t.scale, x: t.x, y: t.y })
    return
  }
  refs.set('pinchSession', null)
  const first = points[0]
  refs.set('panSession', first ? { startX: first.clientX, startY: first.clientY, originX: t.x, originY: t.y } : null)
}

/**
 * 双指跟手。缩放与位移都相对起始那一刻算，不相对上一帧——相对上一帧会把浮点误差一路累起来。
 *
 * 位移里除了两指中点自己的移动，还要补上「缩放绕原点发生」这一段：
 * 不补的话图会绕自己的原点缩，手指底下的那一处会跑掉。
 * 倍率取**夹过上下限之后**的那个，否则顶到边界后图还会继续漂。
 */
function applyPinch(
  context: {
    get: (k: 'transform') => ImageViewerTransform
    set: (k: 'transform', v: ImageViewerTransform) => void
  },
  prop: <K extends keyof ImageViewerSchema['props']>(k: K) => ImageViewerSchema['props'][K],
  session: NonNullable<ImageViewerRefs['pinchSession']>,
  current: PinchSnapshot,
): void {
  const change = pinchChange(session.start, current)
  const scale = clampScale(
    session.scale * change.scale,
    prop('minScale') ?? IMAGE_VIEWER_MIN_SCALE,
    prop('maxScale') ?? IMAGE_VIEWER_MAX_SCALE,
  )
  const applied = session.scale === 0 ? 1 : scale / session.scale
  const t = context.get('transform')
  context.set('transform', {
    ...t,
    scale,
    x: session.x * applied + change.translate.x,
    y: session.y * applied + change.translate.y,
  })
}
