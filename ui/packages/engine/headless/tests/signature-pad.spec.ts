/**
 * 落笔要真实的活 DOM：屏幕坐标换算成画布坐标靠的是画布节点的矩形，
 * 而拖动途中的指针事件挂在 document 上，纯逻辑环境里演不出来。
 *
 * @vitest-environment jsdom
 */

import type { Service } from '@xihan-ui/core'
import type {
  SignaturePadDrawDetails,
  SignaturePadDrawEndDetails,
  SignaturePadSchema,
  SignaturePadStroke,
  SignaturePadValue,
  SignaturePadValueChangeDetails,
} from '../src/signature-pad/index'
import { createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  connectSignaturePad,
  EMPTY_SIGNATURE,
  pathFromPoints,
  signaturePadMachine,
  signaturePadSvg,
  simulatedPressure,
  strokeRadius,
  strokesToPaths,
} from '../src/signature-pad/index'

type Props = SignaturePadSchema['props']

interface Harness {
  service: Service<SignaturePadSchema>
  setProps: (next: Props) => void
  control: HTMLElement
  draws: SignaturePadDrawDetails[]
  ends: SignaturePadDrawEndDetails[]
}

/** 画布矩形：jsdom 不做布局，量出来恒是全 0，不桩就换算不出画布坐标。 */
function stubRect(el: HTMLElement, x: number, y: number, width: number, height: number): void {
  el.getBoundingClientRect = (): DOMRect => ({
    x,
    y,
    width,
    height,
    top: y,
    left: x,
    right: x + width,
    bottom: y + height,
    toJSON: () => ({}),
  }) as DOMRect
}

function makeService(initial: Props = {}): Harness {
  const draws: SignaturePadDrawDetails[] = []
  const ends: SignaturePadDrawEndDetails[] = []
  let props: Props = {
    ...initial,
    onDraw: details => draws.push(details),
    onDrawEnd: details => ends.push(details),
  }
  const control = document.createElement('div')
  document.body.appendChild(control)
  stubRect(control, 20, 10, 300, 120)

  const runtime = createVanillaRuntime()
  const service = createService(signaturePadMachine, { props: () => props, runtime })
  service.refs.set('getControlEl', () => control)
  runtime.start()
  return {
    service,
    control,
    draws,
    ends,
    setProps: (next) => {
      props = { ...props, ...next }
      // props 是从外面换进来的，不经 set；推一下让订阅者按新 props 重算
      service.context.set('pressed', service.context.get('pressed'))
    },
  }
}

function api(service: Service<SignaturePadSchema>) {
  return connectSignaturePad(service, normalizeProps)
}

/** 画面上的全部笔：定稿的加上正在写的那一笔。 */
function strokesOf(h: Harness): SignaturePadStroke[] {
  const draft = h.service.context.get('draft')
  const strokes = h.service.context.get('value').strokes
  return draft ? [...strokes, draft.stroke] : strokes
}

/** 落一笔：按下、依次移动、抬手。坐标是画布内坐标，这里加回矩形原点。 */
function drawStroke(h: Harness, path: ReadonlyArray<[number, number]>): void {
  const [first, ...rest] = path
  h.service.send({ type: 'DRAW.START', point: { clientX: 20 + first![0], clientY: 10 + first![1] } })
  for (const [x, y] of rest)
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 20 + x, clientY: 10 + y, bubbles: true }))
  document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('signature-pad 笔迹几何', () => {
  it('没有可用点时不产出路径：空笔画在 SVG 里连节点都不该占', () => {
    expect(pathFromPoints([])).toBe('')
    expect(pathFromPoints([{ x: Number.NaN, y: 0, pressure: 1 }])).toBe('')
  })

  it('单点成笔画成一个圆点：只点一下也要留下痕迹，否则手写的句点会消失', () => {
    const d = pathFromPoints([{ x: 10, y: 10, pressure: 1 }], { size: 4 })
    expect(d).toBe('M8 10A2 2 0 1 0 12 10A2 2 0 1 0 8 10Z')
  })

  it('一段水平笔画的轮廓宽度等于 size：轮廓填充与描边给出同样的粗细', () => {
    const d = pathFromPoints(
      [{ x: 0, y: 0, pressure: 1 }, { x: 10, y: 0, pressure: 1 }],
      { size: 4 },
    )
    // 左侧沿 y=+2、右侧沿 y=-2，两端各补一个半径 2 的半圆笔帽
    expect(d).toBe('M0 2L10 2A2 2 0 0 0 10 -2L0 -2A2 2 0 0 0 0 2Z')
  })

  it('与前一点完全重合的点被丢掉：重合点量不出走向，留着会把法线算成 NaN', () => {
    const dup = pathFromPoints(
      [{ x: 0, y: 0, pressure: 1 }, { x: 0, y: 0, pressure: 1 }, { x: 10, y: 0, pressure: 1 }],
      { size: 4 },
    )
    const plain = pathFromPoints(
      [{ x: 0, y: 0, pressure: 1 }, { x: 10, y: 0, pressure: 1 }],
      { size: 4 },
    )
    expect(dup).toBe(plain)
  })

  it('thinning 为 0 时压感不参与，粗细恒定；调大以后压感越轻笔画越细', () => {
    expect(strokeRadius(0.2, { size: 6 })).toBe(3)
    expect(strokeRadius(1, { size: 6 })).toBe(3)
    expect(strokeRadius(1, { size: 6, thinning: 1 })).toBe(3)
    expect(strokeRadius(0.5, { size: 6, thinning: 1 })).toBe(1.5)
    // 半径有下限，否则那一段会细成一条没有面积的缝
    expect(strokeRadius(0, { size: 6, thinning: 1 })).toBeGreaterThan(0)
  })

  it('模拟压感随速度递减并有上下限：划得再快也留得下一道可见的笔痕', () => {
    expect(simulatedPressure(0, 4)).toBe(1)
    expect(simulatedPressure(4, 4)).toBeCloseTo(0.5, 5)
    expect(simulatedPressure(9999, 4)).toBe(0.2)
  })

  it('导出的 SVG 按落笔时量到的画布尺寸写视窗；一笔都没有时是空串', () => {
    expect(signaturePadSvg([], { width: 300, height: 120 })).toBe('')
    const svg = signaturePadSvg(['M0 0L1 1'], { width: 300, height: 120 })
    expect(svg).toContain('viewBox="0 0 300 120"')
    expect(svg).toContain('<path d="M0 0L1 1"/>')
    // 尺寸还没量到时不写视窗，写成 0 0 0 0 会把整张图缩没
    expect(signaturePadSvg(['M0 0L1 1'], { width: 0, height: 0 })).not.toContain('viewBox')
  })

  it('画不出形状的那一笔不占位：中途被打断的笔不该在 SVG 里留一个空节点', () => {
    expect(strokesToPaths([{ points: [] }, { points: [{ x: 1, y: 1, pressure: 1 }] }])).toHaveLength(1)
  })
})

describe('signaturePadMachine 落笔与收笔', () => {
  it('按下即起一笔，移动逐点累积，抬笔回到 idle', () => {
    const h = makeService()
    expect(h.service.state.get()).toBe('idle')
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10 } })
    expect(h.service.state.get()).toBe('drawing')
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 60, clientY: 40, bubbles: true }))
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    expect(h.service.state.get()).toBe('idle')
    const strokes = strokesOf(h)
    expect(strokes).toHaveLength(1)
    // 坐标以画布左上角为原点：客户端坐标减去矩形原点
    expect(strokes[0]!.points).toEqual([
      { x: 0, y: 0, pressure: 0.5 },
      { x: 40, y: 30, pressure: expect.any(Number) },
    ])
  })

  it('抬笔后再动指针不该继续画：监听器要真的摘干净', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 100, bubbles: true }))
    expect(strokesOf(h)[0]!.points).toHaveLength(2)
  })

  it('低于最小间距的移动被丢掉：手抖与重采样噪声会让轮廓自交', () => {
    const h = makeService()
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10 } })
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 20.4, clientY: 10, bubbles: true }))
    expect(strokesOf(h)[0]!.points).toHaveLength(1)
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 25, clientY: 10, bubbles: true }))
    expect(strokesOf(h)[0]!.points).toHaveLength(2)
  })

  it('两笔各成一条子路径，落笔尺寸写进导出视窗', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    drawStroke(h, [[60, 0], [90, 30]])
    expect(strokesOf(h)).toHaveLength(2)
    expect(api(h.service).paths).toHaveLength(2)
    expect(h.service.context.get('value').surface).toEqual({ width: 300, height: 120 })
  })

  it('画布没就位时一笔都落不下：没有坐标系就没有坐标', () => {
    const h = makeService()
    h.service.refs.set('getControlEl', () => null)
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10 } })
    expect(strokesOf(h)).toHaveLength(0)
  })

  it('onDraw 每收进一个点通知一次，onDrawEnd 抬笔才发一次并带上可提交的 SVG', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30], [80, 60]])
    expect(h.draws).toHaveLength(3)
    expect(h.ends).toHaveLength(1)
    expect(h.ends[0]!.paths).toHaveLength(1)
    expect(h.ends[0]!.svg).toContain('viewBox="0 0 300 120"')
  })

  it('onDraw 带上正在写的那一笔：宿主只重画这一条就够', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    drawStroke(h, [[60, 0], [90, 30]])
    const last = h.draws[h.draws.length - 1]!
    expect(last.paths).toHaveLength(2)
    expect(last.path).toBe(last.paths[1])
  })

  it('清空与表单重置也发通知：宿主照 draw-end 缓存的 SVG 不会停在旧的那一版', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    h.draws.length = 0
    h.ends.length = 0

    h.service.send({ type: 'STROKES.CLEAR' })
    expect(h.draws).toEqual([{ paths: [], path: '' }])
    expect(h.ends).toEqual([{ paths: [], svg: '' }])

    // 本来就空的画布上再清一次不发：表单重置会连着打到每一个字段上
    h.draws.length = 0
    h.ends.length = 0
    h.service.send({ type: 'FORM.RESET' })
    expect(h.draws).toHaveLength(0)
    expect(h.ends).toHaveLength(0)
  })

  it('只认起笔那根指针：手掌与第二根手指的移动和抬起都不算数', () => {
    const h = makeService()
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10, pointerId: 1 } })
    document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientX: 300, clientY: 120, bubbles: true }))
    document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, bubbles: true }))
    expect(h.service.state.get()).toBe('drawing')
    expect(strokesOf(h)[0]!.points).toHaveLength(1)

    document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 60, clientY: 40, bubbles: true }))
    document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }))
    expect(h.service.state.get()).toBe('idle')
    expect(strokesOf(h)[0]!.points).toHaveLength(2)
  })

  it('画布尺寸第一笔就钉住：容器变窄后落的新笔与旧笔在同一套坐标里', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    expect(h.service.context.get('value').surface).toEqual({ width: 300, height: 120 })

    // 容器缩到一半，笔迹坐标系不变，新落的点按比例放大回原坐标
    stubRect(h.control, 20, 10, 150, 60)
    drawStroke(h, [[20, 15], [40, 30]])
    expect(h.service.context.get('value').surface).toEqual({ width: 300, height: 120 })
    expect(strokesOf(h)[1]!.points[0]).toMatchObject({ x: 40, y: 30 })

    // 清空后重新量：下一笔按当时的画布定坐标系
    h.service.send({ type: 'STROKES.CLEAR' })
    drawStroke(h, [[10, 10], [40, 30]])
    expect(h.service.context.get('value').surface).toEqual({ width: 150, height: 60 })
  })

  it('禁用与只读都落不下笔；解除后照常能画', () => {
    const h = makeService({ disabled: true })
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10 } })
    expect(h.service.state.get()).toBe('idle')
    expect(strokesOf(h)).toHaveLength(0)

    h.setProps({ disabled: false, readOnly: true })
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10 } })
    expect(strokesOf(h)).toHaveLength(0)

    h.setProps({ readOnly: false })
    drawStroke(h, [[0, 0], [40, 30]])
    expect(strokesOf(h)).toHaveLength(1)
  })

  it('落笔途中被禁用就不再收点，但抬笔照常收尾，状态不会卡在 drawing', () => {
    const h = makeService()
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10 } })
    h.setProps({ disabled: true })
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 60, clientY: 40, bubbles: true }))
    expect(strokesOf(h)[0]!.points).toHaveLength(1)
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    expect(h.service.state.get()).toBe('idle')
  })

  it('清空与表单重置都把画布抹回空，导出的 SVG 跟着变空串', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    expect(api(h.service).empty).toBe(false)

    h.service.send({ type: 'STROKES.CLEAR' })
    expect(api(h.service).empty).toBe(true)
    expect(api(h.service).toSvg()).toBe('')

    drawStroke(h, [[0, 0], [40, 30]])
    h.service.send({ type: 'FORM.RESET' })
    expect(strokesOf(h)).toHaveLength(0)
  })

  it('一笔没写就清空、宿主攥着值时表单重置：没有在途的那一笔，不派 onDraw', () => {
    const h = makeService()
    h.service.send({ type: 'STROKES.CLEAR' })
    expect(h.draws).toEqual([])

    const held = makeService({ value: { strokes: [{ points: [{ x: 10, y: 10, pressure: 0.5 }] }], surface: { width: 300, height: 120 } } })
    held.service.send({ type: 'FORM.RESET' })
    expect(held.draws).toEqual([])
  })
})

/** 一份存下来的签名：坐标系比测试画布（300×120）大一倍。 */
const SAVED: SignaturePadValue = {
  strokes: [{ points: [{ x: 10, y: 10, pressure: 0.5 }, { x: 60, y: 40, pressure: 0.5 }] }],
  surface: { width: 600, height: 240 },
}

describe('signaturePadMachine 值、回显与撤销重做', () => {
  it('defaultValue 回显已存的签名：笔迹、视窗与表单影子都按存下的那份坐标系', () => {
    const h = makeService({ defaultValue: SAVED, name: 'sign' })
    const a = api(h.service)
    expect(a.empty).toBe(false)
    expect(a.paths).toHaveLength(1)
    expect(a.value).toBe(SAVED)
    expect(a.getControlProps()).toMatchObject({ viewBox: '0 0 600 240' })
    expect(String((a.getHiddenInputProps() as Record<string, unknown>).value)).toContain('viewBox="0 0 600 240"')
  })

  it('回显之后接着写：新笔落在存下的坐标系里，画布缩了一半，点按比例放大回去', () => {
    const h = makeService({ defaultValue: SAVED })
    drawStroke(h, [[20, 15], [40, 30]])
    expect(h.service.context.get('value').surface).toEqual({ width: 600, height: 240 })
    expect(strokesOf(h)).toHaveLength(2)
    expect(strokesOf(h)[1]!.points[0]).toMatchObject({ x: 40, y: 30 })
  })

  it('onValueChange 只在定稿时发：落笔途中逐点不发，抬笔、清空、撤销、重做各发一次', () => {
    const changes: SignaturePadValueChangeDetails[] = []
    const h = makeService({ onValueChange: details => changes.push(details) })
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10 } })
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 60, clientY: 40, bubbles: true }))
    expect(changes).toHaveLength(0)
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    expect(changes).toHaveLength(1)
    expect(changes[0]!.value.strokes).toHaveLength(1)
    expect(changes[0]!.value.surface).toEqual({ width: 300, height: 120 })

    h.service.send({ type: 'STROKES.CLEAR' })
    h.service.send({ type: 'HISTORY.UNDO' })
    h.service.send({ type: 'HISTORY.REDO' })
    expect(changes.map(c => c.value.strokes.length)).toEqual([1, 0, 1, 0])
  })

  it('撤销一笔一步，重做按原样放回；撤到空时坐标系也退回未量，下一笔重新量画布', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    drawStroke(h, [[60, 0], [90, 30]])
    expect(api(h.service)).toMatchObject({ canUndo: true, canRedo: false })

    h.service.send({ type: 'HISTORY.UNDO' })
    expect(strokesOf(h)).toHaveLength(1)
    expect(api(h.service)).toMatchObject({ canUndo: true, canRedo: true })
    h.service.send({ type: 'HISTORY.REDO' })
    expect(strokesOf(h)).toHaveLength(2)
    expect(api(h.service).canRedo).toBe(false)

    h.service.send({ type: 'HISTORY.UNDO' })
    h.service.send({ type: 'HISTORY.UNDO' })
    expect(api(h.service)).toMatchObject({ empty: true, canUndo: false, canRedo: true })
    expect(h.service.context.get('value').surface).toEqual({ width: 0, height: 0 })
    stubRect(h.control, 20, 10, 150, 60)
    drawStroke(h, [[10, 10], [40, 30]])
    expect(h.service.context.get('value').surface).toEqual({ width: 150, height: 60 })
  })

  it('再落一笔后重做栈作废：分叉之后的历史不能再接回来', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    drawStroke(h, [[60, 0], [90, 30]])
    h.service.send({ type: 'HISTORY.UNDO' })
    expect(api(h.service).canRedo).toBe(true)
    drawStroke(h, [[10, 50], [80, 60]])
    expect(api(h.service).canRedo).toBe(false)
    h.service.send({ type: 'HISTORY.REDO' })
    expect(strokesOf(h)).toHaveLength(2)
  })

  it('清空也是一步：误清之后撤销能把整份签名找回来，定稿通知跟着发', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    drawStroke(h, [[60, 0], [90, 30]])
    h.service.send({ type: 'STROKES.CLEAR' })
    expect(api(h.service).empty).toBe(true)
    h.ends.length = 0
    h.service.send({ type: 'HISTORY.UNDO' })
    expect(strokesOf(h)).toHaveLength(2)
    expect(h.ends).toHaveLength(1)
    expect(h.ends[0]!.svg).toContain('viewBox="0 0 300 120"')
  })

  it('落笔途中不认撤销与重做：那一笔还没定稿，历史里没有它', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    h.service.send({ type: 'DRAW.START', point: { clientX: 80, clientY: 40 } })
    expect(api(h.service).canUndo).toBe(false)
    h.service.send({ type: 'HISTORY.UNDO' })
    expect(strokesOf(h)).toHaveLength(2)
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    expect(api(h.service).canUndo).toBe(true)
  })

  it('受控：机器不改自己的值，只把定稿的新值发给宿主；落笔途中那一笔照常画出来', () => {
    const changes: SignaturePadValueChangeDetails[] = []
    const h = makeService({ value: SAVED, onValueChange: details => changes.push(details) })
    h.service.send({ type: 'DRAW.START', point: { clientX: 20, clientY: 10 } })
    expect(api(h.service).paths).toHaveLength(2)
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    expect(changes).toHaveLength(1)
    expect(changes[0]!.value.strokes).toHaveLength(2)
    // 宿主没写回，画面仍是宿主那一份
    expect(h.service.context.get('value')).toBe(SAVED)
    expect(api(h.service).paths).toHaveLength(1)
  })

  it('宿主从外面换了一份签名：撤销与重做栈作废；写回的是刚发出去的那份拷贝则照常保留', () => {
    const runtime = createVanillaRuntime()
    const props = runtime.signal<Props>({ value: EMPTY_SIGNATURE })
    const control = document.createElement('div')
    document.body.appendChild(control)
    stubRect(control, 20, 10, 300, 120)
    const service = createService(signaturePadMachine, {
      runtime,
      props: () => ({
        ...props.get(),
        // 宿主按 JSON 往返存一份拷贝再写回：对象身份变了，内容没变
        onValueChange: ({ value }) => props.set({ value: JSON.parse(JSON.stringify(value)) as SignaturePadValue }),
      }),
    })
    service.refs.set('getControlEl', () => control)
    runtime.start()
    const draw = (x: number): void => {
      service.send({ type: 'DRAW.START', point: { clientX: 20 + x, clientY: 10 } })
      document.dispatchEvent(new PointerEvent('pointermove', { clientX: 60 + x, clientY: 40, bubbles: true }))
      document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    }
    draw(0)
    draw(100)
    expect(connectSignaturePad(service, normalizeProps)).toMatchObject({ canUndo: true })
    service.send({ type: 'HISTORY.UNDO' })
    expect(service.context.get('value').strokes).toHaveLength(1)
    expect(connectSignaturePad(service, normalizeProps)).toMatchObject({ canUndo: true, canRedo: true })

    props.set({ value: SAVED })
    expect(connectSignaturePad(service, normalizeProps)).toMatchObject({ canUndo: false, canRedo: false })
    runtime.stop()
  })

  it('表单重置回到 defaultValue 并清掉历史；宿主攥着值又没声明默认值时一动不动', () => {
    const h = makeService({ defaultValue: SAVED })
    drawStroke(h, [[0, 0], [40, 30]])
    h.service.send({ type: 'FORM.RESET' })
    expect(h.service.context.get('value')).toBe(SAVED)
    expect(api(h.service)).toMatchObject({ canUndo: false, canRedo: false })

    const changes: SignaturePadValueChangeDetails[] = []
    const controlled = makeService({ value: SAVED, onValueChange: details => changes.push(details) })
    controlled.service.send({ type: 'FORM.RESET' })
    expect(changes).toHaveLength(0)
  })
})

describe('connectSignaturePad 清空钮', () => {
  it('清空钮清掉笔迹后通知 onClear；画板本来就空时激活是空操作，不报', () => {
    const onClear = vi.fn()
    const h = makeService({ onClear })
    const click = (): void => (api(h.service).getClearTriggerProps() as { onClick: () => void }).onClick()
    click()
    expect(onClear).not.toHaveBeenCalled()
    drawStroke(h, [[0, 0], [40, 30]])
    click()
    expect(api(h.service).paths).toEqual([])
    expect(onClear).toHaveBeenCalledTimes(1)
  })
})

describe('connectSignaturePad 属性表', () => {
  it('撤销与重做按钮：没东西可做时 aria-disabled 并按不进按压面，焦点留在原处；整块禁用走原生 disabled', () => {
    type Dict = Record<string, unknown>
    const key = (name: string): KeyboardEvent => ({ key: name, repeat: false, isComposing: false, keyCode: 0 } as KeyboardEvent)
    const fire = (props: Dict, name: string, event: unknown): void => (props[name] as (e: unknown) => void)(event)
    const h = makeService()
    const undo = (): Dict => api(h.service).getUndoTriggerProps() as Dict
    const redo = (): Dict => api(h.service).getRedoTriggerProps() as Dict
    expect(undo()).toMatchObject({
      'type': 'button',
      'aria-label': 'Undo last stroke',
      'aria-disabled': 'true',
      'data-disabled': '',
      'disabled': undefined,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-size': 'sm',
      'data-xh-action-variant': 'outline',
    })
    expect(redo()).toMatchObject({ 'aria-label': 'Redo stroke', 'aria-disabled': 'true' })
    fire(undo(), 'onKeyDown', key(' '))
    expect(undo()['data-pressed']).toBeUndefined()
    fire(undo(), 'onClick', {})
    expect(api(h.service).empty).toBe(true)

    drawStroke(h, [[0, 0], [40, 30]])
    expect(undo()).toMatchObject({ 'aria-disabled': undefined, 'data-disabled': undefined })
    fire(undo(), 'onKeyDown', key('Enter'))
    expect(undo()['data-pressed']).toBe('')
    // 另一颗钮的 keyup 不该把正按着的这颗松开
    fire(redo(), 'onKeyUp', key('Enter'))
    expect(undo()['data-pressed']).toBe('')
    fire(undo(), 'onKeyUp', key('Enter'))
    fire(undo(), 'onClick', {})
    expect(api(h.service).empty).toBe(true)
    expect(redo()).toMatchObject({ 'aria-disabled': undefined })
    fire(redo(), 'onClick', {})
    expect(api(h.service).empty).toBe(false)

    h.setProps({ disabled: true })
    expect(undo()).toMatchObject({ 'disabled': true, 'aria-disabled': undefined, 'data-disabled': '' })
    fire(undo(), 'onClick', {})
    expect(api(h.service).empty).toBe(false)
  })

  it('空画布：root 与画布都带 data-empty，path 的 d 是空串', () => {
    const h = makeService()
    const a = api(h.service)
    expect(a.getRootProps()).toMatchObject({ 'data-empty': '', 'data-drawing': undefined })
    expect(a.getControlProps()).toMatchObject({ 'role': 'img', 'aria-label': 'Signature' })
    expect(a.getPathProps()).toMatchObject({ 'd': '', 'data-empty': '' })
  })

  it('画完一笔后 data-empty 消失，path 拿到那一笔的轮廓', () => {
    const h = makeService()
    drawStroke(h, [[0, 0], [40, 30]])
    const a = api(h.service)
    expect(a.getRootProps()).toMatchObject({ 'data-empty': undefined })
    expect(String((a.getPathProps() as Record<string, unknown>).d)).toMatch(/^M/)
  })

  it('表单影子提交的就是导出的那份 SVG；空签名提交空串，required 才拦得住', () => {
    const h = makeService({ name: 'sign', required: true })
    expect(api(h.service).getHiddenInputProps()).toMatchObject({
      name: 'sign',
      required: true,
      value: '',
    })
    drawStroke(h, [[0, 0], [40, 30]])
    const hidden = api(h.service).getHiddenInputProps() as Record<string, unknown>
    expect(hidden.value).toBe(api(h.service).toSvg())
    expect(String(hidden.value)).toContain('<svg xmlns="http://www.w3.org/2000/svg"')
  })

  it('禁用与只读都让清空按钮按不动，且用的是原生 disabled', () => {
    const h = makeService({ disabled: true })
    expect(api(h.service).getClearTriggerProps()).toMatchObject({
      'type': 'button',
      'disabled': true,
      'data-disabled': '',
    })
    h.setProps({ disabled: false, readOnly: true })
    expect(api(h.service).getClearTriggerProps()).toMatchObject({ disabled: true })
    h.setProps({ readOnly: false })
    expect(api(h.service).getClearTriggerProps()).toMatchObject({ disabled: undefined })
  })

  it('清空按钮接 Action Control text 档：sm、缺省 outline，静息不带 data-pressed', () => {
    const h = makeService()
    expect(api(h.service).getClearTriggerProps()).toMatchObject({
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      // 缺省中性描边（只有 Button 缺省品牌实心）
      'data-xh-action-variant': 'outline',
    })
    expect((api(h.service).getClearTriggerProps() as Record<string, unknown>)['data-pressed']).toBeUndefined()
  })

  it('按压通道：Space / Enter 与触屏按住投影 data-pressed，抬起、失焦撤下；禁用与只读按不进，按住途中转禁用由机器收面', () => {
    type Dict = Record<string, unknown>
    const key = (name: string): KeyboardEvent => ({ key: name, repeat: false, isComposing: false, keyCode: 0 } as KeyboardEvent)
    const fire = (props: Dict, name: string, event: unknown): void => (props[name] as (e: unknown) => void)(event)
    const h = makeService()
    const trigger = (): Dict => api(h.service).getClearTriggerProps() as Dict
    fire(trigger(), 'onKeyDown', key(' '))
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onKeyUp', key(' '))
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onPointerDown', { pointerType: 'touch' })
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onPointerUp', {})
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onKeyDown', key('Enter'))
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onBlur', {})
    expect(trigger()['data-pressed']).toBeUndefined()

    // 禁用与只读都按不进
    h.setProps({ disabled: true })
    fire(trigger(), 'onKeyDown', key(' '))
    fire(trigger(), 'onPointerDown', { pointerType: 'touch' })
    expect(trigger()['data-pressed']).toBeUndefined()
    h.setProps({ disabled: false, readOnly: true })
    fire(trigger(), 'onKeyDown', key(' '))
    expect(trigger()['data-pressed']).toBeUndefined()

    // 按住途中被禁用或转只读：原生 disabled 的按钮不再派 keyup，按压面由机器经 watch 自己收；
    // props 得是运行时信号，改值才会通知机器
    const runtime = createVanillaRuntime()
    const props = runtime.signal<Props>({})
    const service = createService(signaturePadMachine, { props: () => props.get(), runtime })
    runtime.start()
    const live = (): Dict => api(service).getClearTriggerProps() as Dict
    fire(live(), 'onKeyDown', key('Enter'))
    expect(live()['data-pressed']).toBe('')
    props.set({ disabled: true })
    expect(live()['data-pressed']).toBeUndefined()
    props.set({})
    fire(live(), 'onKeyDown', key('Enter'))
    expect(live()['data-pressed']).toBe('')
    props.set({ readOnly: true })
    expect(live()['data-pressed']).toBeUndefined()
    runtime.stop()
  })

  it('基准线自报落位并带 aria-hidden：它只是画面，读屏念它没有意义', () => {
    const h = makeService()
    expect(api(h.service).getGuideProps()).toMatchObject({
      'x1': '8%',
      'x2': '92%',
      'aria-hidden': true,
    })
  })

  it('文案可覆盖：画布、清空按钮与状态区的文案都走 translations', () => {
    const h = makeService({
      translations: { label: '手写签名', clearTrigger: '清空签名', statusEmpty: '尚未签名', statusSigned: '已签名' },
    })
    expect(api(h.service).getControlProps()).toMatchObject({ 'aria-label': '手写签名' })
    expect(api(h.service).getClearTriggerProps()).toMatchObject({ 'aria-label': '清空签名' })
    expect(api(h.service).statusText).toBe('尚未签名')
    drawStroke(h, [[0, 0], [40, 30]])
    expect(api(h.service).statusText).toBe('已签名')
  })

  it('状态区是活区域：画布报的是 role=img，签没签只能从这里听出来', () => {
    const h = makeService()
    expect(api(h.service).getStatusProps()).toMatchObject({
      'role': 'status',
      'aria-live': 'polite',
      'data-empty': '',
    })
    expect(api(h.service).statusText).toBe('No signature yet')
    drawStroke(h, [[0, 0], [40, 30]])
    expect(api(h.service).getStatusProps()).toMatchObject({ 'data-empty': undefined })
    expect(api(h.service).statusText).toBe('Signed')
  })

  it('画布量到尺寸后自报 viewBox，空画布不写：写成 0 0 0 0 会把整块画布缩没', () => {
    const h = makeService()
    expect(api(h.service).getControlProps()).toMatchObject({ viewBox: undefined })
    drawStroke(h, [[0, 0], [40, 30]])
    expect(api(h.service).getControlProps()).toMatchObject({
      preserveAspectRatio: 'none',
      viewBox: '0 0 300 120',
    })
  })
})

describe('connectSignaturePad 名字链只引用在场的 label', () => {
  it('labelled 时画板引用 label；没渲染 label 时不写引用，名字取内建文案', () => {
    const labelled = api(makeService({ labelled: true }).service)
    expect((labelled.getControlProps() as Record<string, unknown>)['aria-labelledby']).toBe((labelled.getLabelProps() as Record<string, unknown>).id)
    const control = api(makeService().service).getControlProps() as Record<string, unknown>
    expect(control['aria-labelledby']).toBeUndefined()
    expect(control['aria-label']).toBeTruthy()
  })
})
