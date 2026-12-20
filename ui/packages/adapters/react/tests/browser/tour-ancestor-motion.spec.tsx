// 引导开在还在播进场动画的容器里（全屏对话框带缩放地打开，里面的设计器随即开始引导）：
// 缩放只改 transform，不改布局尺寸，ResizeObserver 不会回调；量完那一刻的尺寸不能就此留着。
// 遮罩、高亮框与裁剪框逐帧跟着容器走，动画播完与容器对齐，气泡落在按最终位置重算的地方。
import type { TourStep } from '@xihan-ui/headless'
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { XhTourBackdrop, XhTourContent, XhTourPositioner, XhTourRoot, XhTourSpotlight, XhTourTitle } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const DURATION = 400

/** 气泡与目标之间的间距，取缺省的 offset。 */
const GAP = 12

let root: Root | null = null

afterEach(() => {
  act(() => root?.unmount())
  root = null
  document.body.innerHTML = ''
})

async function frames(count = 1): Promise<void> {
  for (let i = 0; i < count; i++)
    await new Promise(resolve => requestAnimationFrame(resolve))
}

/** 停在这一帧的帧回调都跑完之后：引导在帧回调里量，容器的动画时间到下一帧才往前走，两者可以直接比。 */
async function afterFrame(): Promise<void> {
  await frames()
  await new Promise<void>((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => resolve()
    channel.port2.postMessage(null)
  })
}

function part(name: string): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='tour'][data-part='${name}']`)!
}

/** 铺满视口的容器，里面是限定区域与目标；容器还没播动画。 */
function putStage(): { sheet: HTMLElement, area: HTMLElement, target: HTMLElement } {
  document.body.insertAdjacentHTML('beforeend', `
    <style>@keyframes tour-test-sheet-in { from { transform: scale(0.8) } to { transform: none } }</style>
    <div id="tour-motion-sheet" style="position: fixed; inset: 0">
      <div id="tour-motion-area" style="position: absolute; inset: 10px">
        <button id="tour-motion-target" style="position: absolute; left: 20px; top: 30px; inline-size: 120px; block-size: 32px">目标</button>
      </div>
    </div>`)
  const [sheet, area, target] = ['sheet', 'area', 'target'].map(name => document.getElementById(`tour-motion-${name}`)!)
  return { sheet: sheet!, area: area!, target: target! }
}

/** 先挂好收起的引导，再让容器起播进场动画、打开引导；返回容器的动画。 */
async function open(sheet: HTMLElement, step: Omit<TourStep, 'id'>): Promise<Animation> {
  const steps = [{ id: 'a', title: '欢迎', ...step }]
  const view = (touring: boolean): ReactNode => (
    <XhTourRoot open={touring} boundary="#tour-motion-area" steps={steps}>
      <XhTourBackdrop />
      <XhTourSpotlight />
      <XhTourPositioner>
        <XhTourContent><XhTourTitle /></XhTourContent>
      </XhTourPositioner>
    </XhTourRoot>
  )
  const host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(view(false)))
  // 引导展开一次再收起：定位引擎与浮层按需块先加载好，下面量到的只剩动画的影响
  act(() => root!.render(view(true)))
  await frames(3)
  act(() => root!.render(view(false)))
  await settleTour()
  sheet.style.animation = `tour-test-sheet-in ${DURATION}ms linear`
  const motion = sheet.getAnimations()[0]!
  act(() => root!.render(view(true)))
  return motion
}

/** 等引导自己的进退场与换步过渡播完。 */
async function settleTour(): Promise<void> {
  await frames(2)
  const own = ['backdrop', 'spotlight', 'positioner', 'content'].flatMap(name => part(name)?.getAnimations() ?? [])
  await Promise.all(own.map(animation => animation.finished.catch(() => undefined)))
  await frames(2)
}

/** 两个矩形逐项相差不到半像素。不先取整再比：真实值贴着 .5 时两边会一舍一入 */
function expectRect(actual: DOMRect, expected: DOMRect): void {
  for (const side of ['left', 'top', 'width', 'height'] as const)
    expect(actual[side], side).toBeCloseTo(expected[side], 0)
}

/**
 * 高亮框 clip-path 裁出的矩形（视口坐标）：inset 的四个值是区域相对高亮框四条边的距离。
 * 高亮框的位置尺寸取布局值：它自己也有一段缩放进场，getBoundingClientRect 在途中会带上那段缩放。
 */
function clipBox(element: HTMLElement): DOMRect {
  const style = getComputedStyle(element)
  const values = /inset\(([^)]*)\)/.exec(style.clipPath)![1]!.split(/\s+/).map(value => Number.parseFloat(value))
  const [top, right = top, bottom = top, left = right] = values as [number, number?, number?, number?]
  const [x, y, width, height] = [style.left, style.top, style.width, style.height].map(Number.parseFloat) as [number, number, number, number]
  return new DOMRect(x + left, y + top, width - left - right, height - top - bottom)
}

describe('react 引导开在播着进场动画的容器里', () => {
  it('居中步：遮罩与定位层在动画途中跟着限定区域走，播完与它对齐', async () => {
    const { sheet, area } = putStage()
    const motion = await open(sheet, {})
    await frames(6)
    await afterFrame()
    expect(motion.playState).toBe('running')
    expect(area.getBoundingClientRect().width).toBeLessThan(window.innerWidth - 30)
    expectRect(part('backdrop').getBoundingClientRect(), area.getBoundingClientRect())
    await motion.finished
    await settleTour()
    expectRect(part('backdrop').getBoundingClientRect(), area.getBoundingClientRect())
    expectRect(part('positioner').getBoundingClientRect(), area.getBoundingClientRect())
  })

  it('锚定步：途中暗幕裁在限定区域里、气泡贴着目标；播完高亮框框住目标，气泡的落点与重新算一次相同', async () => {
    const { sheet, area, target } = putStage()
    const motion = await open(sheet, { target: '#tour-motion-target', placement: 'bottom-start' })
    await frames(6)
    await afterFrame()
    expect(motion.playState).toBe('running')
    const passing = target.getBoundingClientRect()
    expectRect(clipBox(part('spotlight')), area.getBoundingClientRect())
    expect(part('positioner').getBoundingClientRect().top - passing.bottom).toBeCloseTo(GAP, 0)
    expect(part('positioner').getBoundingClientRect().left).toBeCloseTo(passing.left, 0)
    await motion.finished
    await settleTour()
    const goal = target.getBoundingClientRect()
    expectRect(part('spotlight').getBoundingClientRect(), new DOMRect(goal.left - 8, goal.top - 8, goal.width + 16, goal.height + 16))
    expectRect(clipBox(part('spotlight')), area.getBoundingClientRect())
    const landed = part('content').getBoundingClientRect()
    expect(landed.top - goal.bottom).toBeCloseTo(GAP, 0)
    window.dispatchEvent(new Event('resize'))
    await settleTour()
    const again = part('content').getBoundingClientRect()
    expect([landed.left, landed.top, landed.width, landed.height]).toEqual([again.left, again.top, again.width, again.height])
  })
})
