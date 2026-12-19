/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params } from '@xihan-ui/core'
import type { CropConstraints } from './image-cropper.geometry'
import type { ImageCropperFlip, ImageCropperRect, ImageCropperSchema, ImageCropperSize } from './image-cropper.types'
import { resetDeclaredValue, setup } from '@xihan-ui/core'
import { createPointerSession, resolveSessionDoc } from '@xihan-ui/pointer'
import {
  initialCropRect,
  moveCropRect,
  normalizeCropRect,
  resizeCropRect,
  sameCropRect,
  sameCropSize,
  unprojectDelta,
} from './image-cropper.geometry'

const { createMachine } = setup<ImageCropperSchema>()

/** 图片还没加载、作者也没给初值时的裁切矩形：空框，加载完成那一刻再铺初值。 */
export const EMPTY_CROP_RECT: ImageCropperRect = { x: 0, y: 0, width: 0, height: 0 }

/** 图片自然尺寸的未知态。 */
export const UNKNOWN_IMAGE_SIZE: ImageCropperSize = { width: 0, height: 0 }

export const IMAGE_CROPPER_ZOOM = 1

/** 没有旋转的基准角度。 */
export const IMAGE_CROPPER_ROTATION = 0

/** 两条轴都不翻。身份固定，重置成它不会白涨一次版本号。 */
export const IMAGE_CROPPER_NO_FLIP: ImageCropperFlip = { horizontal: false, vertical: false }

/** 两条轴的翻转逐一相等即相等：受控时宿主每次都可能交一个新对象。 */
export function sameCropFlip(a: ImageCropperFlip, b: ImageCropperFlip | undefined): boolean {
  return b != null && a.horizontal === b.horizontal && a.vertical === b.vertical
}

/** 两条滑杆的缺省区间与步长。只约束滑杆，命令式赋值不受它们夹取。 */
export const IMAGE_CROPPER_MIN_ZOOM = 1
export const IMAGE_CROPPER_MAX_ZOOM = 3
export const IMAGE_CROPPER_ZOOM_STEP = 0.01
export const IMAGE_CROPPER_MIN_ROTATION = -180
export const IMAGE_CROPPER_MAX_ROTATION = 180
export const IMAGE_CROPPER_ROTATION_STEP = 1

type Props = ImageCropperSchema['props']
type PropReader = <K extends keyof Props>(key: K) => Props[K]

/** 三条约束的缺省收在一处：图片尺寸来自 context，最小尺寸与比例来自 props。 */
function constraints(prop: PropReader, bounds: ImageCropperSize): CropConstraints {
  return {
    bounds,
    minWidth: prop('minWidth') ?? 0,
    minHeight: prop('minHeight') ?? 0,
    aspectRatio: prop('aspectRatio') ?? null,
  }
}

/**
 * 键盘微调的落值与收尾：一次按键就是一次改完的操作，写回的同时发一次收尾通知，
 * 键盘路径因此也拿得到 onValueChangeEnd。值没真变（顶到边界了）就一声不吭。
 */
function commitNudge(
  context: Params<ImageCropperSchema>['context'],
  prop: Params<ImageCropperSchema>['prop'],
  next: ImageCropperRect,
): void {
  // 值没真变（比如已顶到边界）：不写也不通知
  if (sameCropRect(next, context.get('value')))
    return
  context.set('value', next)
  prop('onValueChangeEnd')?.({ value: { ...next } })
}

export const imageCropperMachine = createMachine({
  name: 'image-cropper',
  context: ({ prop, cell }) => ({
    // 裁切矩形走 cell 原生受控。这一处拿不到图片尺寸（它住在另一个 cell 里），
    // 所以初值只吃最小尺寸、比例与取整，出界夹取留给 IMAGE.LOAD 那一刻补。
    value: cell<ImageCropperRect>(() => ({
      value: prop('value') ? normalizeCropRect(prop('value')!, constraints(prop, UNKNOWN_IMAGE_SIZE)) : undefined,
      defaultValue: normalizeCropRect(prop('defaultValue') ?? EMPTY_CROP_RECT, constraints(prop, UNKNOWN_IMAGE_SIZE)),
      // 每次归一化都产出新对象，默认的 Object.is 会把"没变"也判成变了
      isEqual: sameCropRect,
      // 受控时 set 不写内部值，只有这条回调能把用户意图送出去
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    zoom: cell<number>(() => ({
      value: prop('zoom'),
      defaultValue: prop('defaultZoom') ?? IMAGE_CROPPER_ZOOM,
      onChange: zoom => prop('onZoomChange')?.({ zoom }),
    })),
    rotation: cell<number>(() => ({
      value: prop('rotation'),
      defaultValue: prop('defaultRotation') ?? IMAGE_CROPPER_ROTATION,
      onChange: rotation => prop('onRotationChange')?.({ rotation }),
    })),
    flip: cell<ImageCropperFlip>(() => ({
      value: prop('flip'),
      defaultValue: prop('defaultFlip') ?? IMAGE_CROPPER_NO_FLIP,
      isEqual: sameCropFlip,
      onChange: flip => prop('onFlipChange')?.({ flip }),
    })),
    // 自然尺寸由 image 部件的 load 事件报进来，不受控、不对外通知
    natural: cell<ImageCropperSize>(() => ({ defaultValue: UNKNOWN_IMAGE_SIZE, isEqual: sameCropSize })),
    origin: cell<ImageCropperSchema['context']['origin']>(() => ({ defaultValue: null })),
    activeHandle: cell<ImageCropperSchema['context']['activeHandle']>(() => ({ defaultValue: null })),
    pressed: cell<ImageCropperSchema['context']['pressed']>(() => ({ defaultValue: null })),
  }),
  refs: () => ({
    getViewportEl: () => null,
    getImageEl: () => null,
  }),
  initialState: () => 'idle',
  // 按住途中被禁用：原生 disabled 的按钮不再派 keyup / blur，按压面得由机器自己收
  watch: ({ track, prop, action }) => track([() => prop('disabled')], () => action(['releaseWhenInert'])),
  // 命令式赋值、键盘微调与图片加载在哪个状态发出都一样，因此挂根级
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': { guard: 'canEdit', actions: ['setValue'] },
    // 缩放与旋转只改呈现、不改数据，禁用与只读都不拦它
    'ZOOM.SET': { actions: ['setZoom'] },
    'ROTATE.SET': { actions: ['setRotation'] },
    // 翻转同样只改呈现，与缩放、旋转一道不拦
    'FLIP.SET': { actions: ['setFlip'] },
    'FLIP.TOGGLE': { actions: ['toggleFlip'] },
    // 翻转按钮的按压通道：与按钮本身同一道判据，禁用时按不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'IMAGE.LOAD': { actions: ['setNatural'] },
    'CROP.NUDGE': { guard: 'canEdit', actions: ['nudgeCrop'] },
    'HANDLE.NUDGE': { guard: 'canEdit', actions: ['nudgeHandle'] },
  },
  states: {
    // idle：没有拖动。按在裁切框上进 dragging 整体平移，按在把手上进 resizing 拉伸；禁用或只读不进
    idle: {
      on: {
        'DRAG.START': { guard: 'canEdit', target: 'dragging', actions: ['beginMove'] },
        'RESIZE.START': { guard: 'canEdit', target: 'resizing', actions: ['beginResize'] },
      },
    },
    // dragging：整体平移中，指针会话把移动与松手送回来；松手时发一次收尾通知
    dragging: {
      effects: ['trackPointer'],
      on: {
        'DRAG.MOVE': { actions: ['trackDrag'] },
        // 收尾通知只在这里发一次，拖动途中 onValueChange 已连发多次
        'DRAG.END': { target: 'idle', actions: ['invokeChangeEnd', 'clearOrigin'] },
      },
    },
    // resizing：拉伸某个把手中，行为与 dragging 同构，区别只在 activeHandle 有值
    resizing: {
      effects: ['trackPointer'],
      on: {
        'DRAG.MOVE': { actions: ['trackDrag'] },
        'DRAG.END': { target: 'idle', actions: ['invokeChangeEnd', 'clearOrigin'] },
      },
    },
  },
  implementations: {
    guards: {
      canEdit: ({ prop }) => !prop('disabled') && !prop('readOnly'),
      // 翻转只改呈现，只读也照常可按，禁用才按不动
      canPress: ({ prop }) => !prop('disabled'),
    },
    actions: {
      // 落回的初值是在图片尺寸还未知时归一化的，只吃了最小尺寸与比例，
      // 这里补上出界夹取那一刀，否则重置之后裁切框可以停在图外
      resetToDefault: (params) => {
        // 宿主自己持有受控值又没声明默认值：没有重置，不用补夹取
        if (!resetDeclaredValue(params, 'value', 'value', 'defaultValue'))
          return
        const { context, prop } = params
        const natural = context.get('natural')
        // 图片还没加载：夹取留给 IMAGE.LOAD 那一刻
        if (natural.width <= 0 || natural.height <= 0)
          return
        const clamped = normalizeCropRect(context.get('value'), constraints(prop, natural))
        // 夹取后有变化才写
        if (!sameCropRect(clamped, context.get('value')))
          context.set('value', clamped)
      },

      // 外部命令式赋值：归一化（最小尺寸、比例、出界夹取）后整框替换
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', normalizeCropRect(e.value, constraints(prop, context.get('natural'))))
      },

      // 设置缩放倍率，非法值忽略
      setZoom: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'ZOOM.SET')
          return
        // 倍率必须是有限正数：0 与负数会让位移换算除零、把裁切框钉死
        if (!(e.zoom > 0) || !Number.isFinite(e.zoom))
          return
        context.set('zoom', e.zoom)
      },

      // 设置旋转角度，非法值忽略
      setRotation: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'ROTATE.SET')
          return
        // 非有限角度会让位移换算里的三角函数出 NaN，把裁切框整个算没
        if (!Number.isFinite(e.rotation))
          return
        context.set('rotation', e.rotation)
      },

      // 记下正被按住的是哪条轴的翻转钮
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.axis)
      },
      // 只收自己那一下：另一颗钮的 keyup 不该把正按着的这颗松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressed') === e.axis)
          context.set('pressed', null)
      },
      // 按住途中被禁用：替它松开
      releaseWhenInert: ({ context, prop }) => {
        // 禁用了才收，只读不影响翻转
        if (prop('disabled'))
          context.set('pressed', null)
      },

      // 整体替换翻转状态，缺省的轴当作不翻
      setFlip: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'FLIP.SET')
          return
        context.set('flip', { horizontal: e.flip.horizontal === true, vertical: e.flip.vertical === true })
      },

      // 翻转指定的那条轴
      toggleFlip: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'FLIP.TOGGLE')
          return
        const flip = context.get('flip')
        context.set('flip', { ...flip, [e.axis]: !flip[e.axis] })
      },

      // 图片加载完：记下自然尺寸，并把裁切框铺好或夹进图内
      setNatural: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'IMAGE.LOAD')
          return
        const size = { width: Math.max(0, e.size.width), height: Math.max(0, e.size.height) }
        context.set('natural', size)
        // 尺寸为 0（图没真正加载出来）：不铺矩形
        if (size.width <= 0 || size.height <= 0)
          return
        const c = constraints(prop, size)
        const current = context.get('value')
        // 还没有框（作者没给初值）就铺一块尽可能大的居中区域，否则把旧框夹进这张图
        context.set('value', current.width > 0 && current.height > 0 ? normalizeCropRect(current, c) : initialCropRect(c))
      },

      // 方向键平移裁切框一步，落值并发收尾通知
      nudgeCrop: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'CROP.NUDGE')
          return
        const c = constraints(prop, context.get('natural'))
        commitNudge(context, prop, moveCropRect(context.get('value'), e.dx, e.dy, c))
      },

      // 方向键拉伸把手那一边一步，落值并发收尾通知
      nudgeHandle: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'HANDLE.NUDGE')
          return
        const c = constraints(prop, context.get('natural'))
        commitNudge(context, prop, resizeCropRect(context.get('value'), e.position, e.dx, e.dy, c))
      },

      // 开始整体平移：记下按下时的指针点与矩形，作为之后每帧换算的起点
      beginMove: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.START')
          return
        context.set('activeHandle', null)
        context.set('origin', { point: e.point, rect: context.get('value') })
      },

      // 开始拉伸：同上，另记下被拉的是哪个把手
      beginResize: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'RESIZE.START')
          return
        context.set('activeHandle', e.position)
        context.set('origin', { point: e.point, rect: context.get('value') })
      },

      // 视口矩形在事件发生的那一刻现量：连接层不许读 DOM，量尺子这件事只能落在这里
      trackDrag: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.MOVE')
          return
        const origin = context.get('origin')
        const natural = context.get('natural')
        const viewport = refs.get('getViewportEl')()
        // 没有起点、视口节点还没挂上或图片尺寸未知：量不出位移，不动
        if (!origin || !viewport || natural.width <= 0)
          return
        const scale = viewport.getBoundingClientRect().width / natural.width
        const delta = unprojectDelta(
          e.point.clientX - origin.point.clientX,
          e.point.clientY - origin.point.clientY,
          { scale, zoom: context.get('zoom'), rotation: context.get('rotation'), flip: context.get('flip') },
        )
        const c = constraints(prop, natural)
        const handle = context.get('activeHandle')
        // 位移一律从按下那一刻的矩形算起，不逐帧累加：累加会把每帧的取整误差滚成明显的漂移
        context.set('value', handle
          ? resizeCropRect(origin.rect, handle, delta.dx, delta.dy, c)
          : moveCropRect(origin.rect, delta.dx, delta.dy, c))
      },

      clearOrigin: ({ context }) => {
        context.set('origin', null)
        context.set('activeHandle', null)
      },

      // 一次拖动没有真的改动矩形（例如在框上单击一下，按下与松手之间零位移）就不发收尾通知
      invokeChangeEnd: ({ context, prop }) => {
        const origin = context.get('origin')
        const value = context.get('value')
        // 起止矩形一样：没改动，不通知
        if (origin && sameCropRect(value, origin.rect))
          return
        prop('onValueChangeEnd')?.({ value: { ...value } })
      },
    },
    effects: {
      // 跟手交给指针会话：监听挂在文档上，指针拖出视口仍要跟手，系统收走指针也会收尾。
      trackPointer: ({ send, refs }) => {
        const session = createPointerSession({
          doc: resolveSessionDoc(refs.get('getViewportEl')()),
          onMove: ({ point }) => send({ type: 'DRAG.MOVE', point }),
          onEnd: () => send({ type: 'DRAG.END' }),
        })
        return () => session.dispose()
      },
    },
  },
})
