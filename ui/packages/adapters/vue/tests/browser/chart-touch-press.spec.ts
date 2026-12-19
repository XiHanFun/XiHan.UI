// 图表的按下在真实指针下的表现：触屏点按没有悬停可用（抬手时 pointerleave 先到），照样要报告点中的数据；
// 拖动平移松手后浏览器补派的 click 不算按下。派发真实触摸与鼠标输入只能在 Chromium 里验。
import type { App, Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cdp } from 'vitest/browser'
import { createApp, h } from 'vue'
import { XhCartesianChartRoot, XhFunnelChartRoot, XhGraphChartRoot, XhHierarchyChartRoot, XhPieChartRoot, XhRadarChartRoot, XhSankeyChartRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const SALES = [{ city: '华东', value: 40 }, { city: '华南', value: 60 }, { city: '华北', value: 50 }]
const BAR = { data: SALES, series: [{ mark: 'bar', x: 'city', y: 'value', name: '销量' }] }
const NODES = [{ id: 'a', name: '甲' }, { id: 'b', name: '乙' }, { id: 'c', name: '丙' }]

/** 一种图表：组件、最少的数据，以及点中哪种部件算点在数据上。 */
interface Case {
  scope: string
  component: Component
  props: Record<string, unknown>
  part: string
}

const CASES: readonly Case[] = [
  { scope: 'cartesian-chart', component: XhCartesianChartRoot, props: BAR, part: 'bar' },
  { scope: 'pie-chart', component: XhPieChartRoot, props: { data: SALES, nameField: 'city', valueField: 'value' }, part: 'slice' },
  { scope: 'funnel-chart', component: XhFunnelChartRoot, props: { data: SALES, nameField: 'city', valueField: 'value' }, part: 'stage' },
  { scope: 'radar-chart', component: XhRadarChartRoot, props: { data: [{ name: 'A', x: 80, y: 60, z: 70 }], nameField: 'name', indicators: [{ key: 'x', label: 'X' }, { key: 'y', label: 'Y' }, { key: 'z', label: 'Z' }] }, part: 'point' },
  { scope: 'hierarchy-chart', component: XhHierarchyChartRoot, props: { data: { name: '全部', children: [{ name: '甲', value: 3 }, { name: '乙', value: 2 }] } }, part: 'node' },
  { scope: 'sankey-chart', component: XhSankeyChartRoot, props: { nodes: NODES, links: [{ source: 'a', target: 'b', value: 3 }, { source: 'a', target: 'c', value: 2 }] }, part: 'node' },
  { scope: 'graph-chart', component: XhGraphChartRoot, props: { nodes: NODES, links: [{ source: 'a', target: 'b' }, { source: 'a', target: 'c' }] }, part: 'node' },
]

let app: App | null = null
let host: HTMLElement | null = null

/** 挂一张图，等尺寸与排版落定；返回记录按下的回调。 */
async function mount(component: Component, props: Record<string, unknown>): Promise<ReturnType<typeof vi.fn>> {
  const press = vi.fn()
  host = document.createElement('div')
  host.style.inlineSize = '480px'
  document.body.append(host)
  app = createApp({ render: () => h(component, { ...props, animated: false, onDatumPress: press }, { caption: () => '图' }) })
  app.mount(host)
  await vi.waitFor(() => expect(host!.querySelector('[data-part="plot"] [data-part]')).not.toBeNull())
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  return press
}

/** 用例里的页面坐标换成浏览器视口坐标：用例跑在 iframe 里，它有自己的位置与缩放。 */
function at(x: number, y: number): { x: number, y: number } {
  const frame = window.frameElement!.getBoundingClientRect()
  const scale = frame.width / window.innerWidth
  return { x: frame.left + x * scale, y: frame.top + y * scale }
}

/** 某个部件上的一个点：取外框中心附近、命中测试确实落在它身上的位置。 */
function spotOn(scope: string, part: string): { x: number, y: number } {
  for (const el of document.querySelectorAll(`[data-scope='${scope}'][data-part='${part}']`)) {
    const r = el.getBoundingClientRect()
    for (const fx of [0.5, 0.25, 0.75]) {
      for (const fy of [0.5, 0.25, 0.75]) {
        const p = { x: r.left + r.width * fx, y: r.top + r.height * fy }
        if (document.elementFromPoint(p.x, p.y)?.closest(`[data-part='${part}']`) === el)
          return p
      }
    }
  }
  throw new Error(`${scope} 里没有能点到的 ${part}：${[...new Set([...document.querySelectorAll(`[data-scope='${scope}'] [data-part]`)].map(e => e.getAttribute('data-part')))].join(',')}`)
}

async function tap(p: { x: number, y: number }): Promise<void> {
  await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  const clicked = new Promise<void>(resolve => document.addEventListener('click', () => resolve(), { once: true }))
  await cdp().send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(p.x, p.y)] })
  await cdp().send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await clicked
}

/** 鼠标从 from 按下拖到 to 再松开；两处相同就是原地点一下。 */
async function drag(from: { x: number, y: number }, to: { x: number, y: number }): Promise<void> {
  const clicked = new Promise<void>(resolve => document.addEventListener('click', () => resolve(), { once: true }))
  await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at(from.x, from.y) })
  await cdp().send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...at(from.x, from.y) })
  if (from !== to) {
    for (let i = 1; i <= 5; i++)
      await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', button: 'left', ...at(from.x + (to.x - from.x) * i / 5, from.y + (to.y - from.y) * i / 5) })
  }
  await cdp().send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...at(to.x, to.y) })
  await clicked
}

afterEach(async () => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
  await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false })
})

describe('触屏点按图表', () => {
  it.each(CASES)('$scope：点中数据就报告按下，只报一次', async ({ scope, component, props, part }) => {
    const press = await mount(component, props)
    await tap(spotOn(scope, part))
    await vi.waitFor(() => expect(press).toHaveBeenCalledTimes(1))
  })
})

describe('鼠标点按与拖动', () => {
  it('直角坐标图放大后拖动平移：松手补派的 click 不算按下，原地点一下才算', async () => {
    const press = await mount(XhCartesianChartRoot, { ...BAR, zoom: 'x', defaultWindow: { x: ['华东', '华南'] } })
    expect(document.querySelector('[data-scope="cartesian-chart"][data-part="plot"]')!.hasAttribute('data-zoomed')).toBe(true)
    const from = spotOn('cartesian-chart', 'bar')
    await drag(from, { x: from.x - 60, y: from.y })
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(press).not.toHaveBeenCalled()
    const p = spotOn('cartesian-chart', 'bar')
    await drag(p, p)
    await vi.waitFor(() => expect(press).toHaveBeenCalledTimes(1))
  })

  it('关系图的节点可拖：原地点一下报告按下，拖动松手不报，拖完再点照常报', async () => {
    const press = await mount(XhGraphChartRoot, CASES[6]!.props)
    const p = spotOn('graph-chart', 'node')
    await drag(p, p)
    await vi.waitFor(() => expect(press).toHaveBeenCalledTimes(1))
    const from = spotOn('graph-chart', 'node')
    await drag(from, { x: from.x + 40, y: from.y + 20 })
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(press).toHaveBeenCalledTimes(1)
    const again = spotOn('graph-chart', 'node')
    await drag(again, again)
    await vi.waitFor(() => expect(press).toHaveBeenCalledTimes(2))
  })
})
