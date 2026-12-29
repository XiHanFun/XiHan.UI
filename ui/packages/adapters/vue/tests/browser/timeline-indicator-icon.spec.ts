// 验证 Timeline 圆点里放图标时直接显示图标：没有圆底、颜色随语气、尺寸随档，与普通圆点混排时轴线仍对齐。

import type { Orientation, Size } from '@xihan-ui/core'
import type { App, VNode } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { createApp, h } from 'vue'
import {
  XhIcon,
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTitle,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

let app: App | null = null
let host: HTMLElement | null = null

// 把渲染函数挂到一个定宽的宿主上：横排要有够宽的一行才摆得开
function mount(render: () => VNode): HTMLElement {
  host = document.createElement('div')
  host.style.inlineSize = '720px'
  document.body.append(host)
  app = createApp({ setup: () => render })
  app.mount(host)
  return host
}

// 语义令牌换算成浏览器给出的颜色写法，供与计算样式比对
function tokenColor(name: string): string {
  const probe = document.createElement('span')
  probe.style.color = `var(${name})`
  document.body.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

afterEach(() => {
  app?.unmount()
  app = null
  host?.remove()
  host = null
})

interface RenderOptions {
  orientation?: Orientation
  size?: Size
  /** 写在根上的内联样式。 */
  style?: string
}

// 三条事件，依次是：成功语气的图标、成功语气的圆点、没写语气的图标；末条不写连线
function renderMixed(options: RenderOptions = {}): VNode {
  const icon = (): VNode => h(XhIcon, null, () => h('path', { d: 'M4 12h16' }))
  return h(XhTimelineRoot, options, () => [
    h(XhTimelineItem, { tone: 'success' }, () => [
      h(XhTimelineIndicator, null, icon),
      h(XhTimelineConnector),
      h(XhTimelineContent, null, () => h(XhTimelineTitle, null, () => '已出库')),
    ]),
    h(XhTimelineItem, { tone: 'success' }, () => [
      h(XhTimelineIndicator),
      h(XhTimelineConnector),
      h(XhTimelineContent, null, () => h(XhTimelineTitle, null, () => '已签收')),
    ]),
    h(XhTimelineItem, null, () => [
      h(XhTimelineIndicator, null, icon),
      h(XhTimelineContent, null, () => h(XhTimelineTitle, null, () => '已归档')),
    ]),
  ])
}

// 某个部件的全部节点，按文档序
function partsOf(root: HTMLElement, part: string): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(`[data-scope="timeline"][data-part="${part}"]`)]
}

// 某个部件全部节点的几何盒，按文档序
function boxesOf(root: HTMLElement, part: string): DOMRect[] {
  return partsOf(root, part).map(el => el.getBoundingClientRect())
}

// 一组数值两两相差不到 0.05px
function expectAligned(values: number[]): void {
  for (const value of values)
    expect(value).toBeCloseTo(values[0]!, 1)
}

describe('timeline 圆点里的图标', () => {
  it('直接显示图标：没有圆底，颜色与同语气的圆点一致，不写语气时取品牌色', () => {
    const [toned, dot, plain] = partsOf(mount(() => renderMixed()), 'indicator')

    expect(getComputedStyle(toned!).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(plain!).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(toned!).color).toBe(getComputedStyle(dot!).backgroundColor)
    expect(getComputedStyle(plain!).color).toBe(tokenColor('--xh-fg-brand'))
  })

  it.each([['sm', 16, 4], ['md', 18, 6], ['lg', 20, 8]] as const)('尺寸随档：%s 的图标是 %ipx、圆点仍是 %ipx', (size, iconPx, dotPx) => {
    const root = mount(() => renderMixed({ size }))
    const [icon, dot] = boxesOf(root, 'indicator')
    const svg = root.querySelector('svg')!.getBoundingClientRect()

    expect([svg.width, svg.height]).toEqual([iconPx, iconPx])
    expect([icon!.width, icon!.height]).toEqual([iconPx, iconPx])
    expect([dot!.width, dot!.height]).toEqual([dotPx, dotPx])
  })

  it('竖排混用：图标、圆点与连线落在同一条竖线上，文字起点对齐', () => {
    const root = mount(() => renderMixed())

    expectAligned([...boxesOf(root, 'indicator'), ...boxesOf(root, 'connector')].map(box => box.left + box.width / 2))
    expectAligned(boxesOf(root, 'content').map(box => box.left))
  })

  it('连线两端都不贴住图标：上下各留 4px', () => {
    const root = mount(() => renderMixed())
    const [first, , last] = boxesOf(root, 'indicator')
    const [upper, lower] = boxesOf(root, 'connector')

    expect(upper!.top - first!.bottom).toBeCloseTo(4, 1)
    expect(last!.top - lower!.bottom).toBeCloseTo(4, 1)
  })

  it('横排混用：图标、圆点与连线落在同一条横线上', async () => {
    // 横排要到宽视口才真排成一行，量完把视口还原
    const [width, height] = [window.innerWidth, window.innerHeight]
    await page.viewport(1200, 900)
    try {
      const root = mount(() => renderMixed({ orientation: 'horizontal' }))

      // 三条在同一行：先确认走的是宽档，再比中线
      expectAligned(boxesOf(root, 'item').map(box => box.top))
      expectAligned([...boxesOf(root, 'indicator'), ...boxesOf(root, 'connector')].map(box => box.top + box.height / 2))
    }
    finally {
      await page.viewport(width, height)
    }
  })

  it('要带底的圆：根上给底色、前景与直径，图标落在圆底中央', () => {
    const root = mount(() => renderMixed({
      style: '--xh-timeline-indicator-bg: rgb(1, 2, 3); --xh-timeline-indicator-fg: rgb(250, 251, 252); --xh-timeline-indicator-size: 24px',
    }))
    const indicator = partsOf(root, 'indicator')[0]!
    const box = indicator.getBoundingClientRect()
    const svg = indicator.querySelector('svg')!.getBoundingClientRect()

    expect(getComputedStyle(indicator).backgroundColor).toBe('rgb(1, 2, 3)')
    expect(getComputedStyle(indicator).color).toBe('rgb(250, 251, 252)')
    expect([box.width, svg.width]).toEqual([24, 18])
    expectAligned([box.left + box.width / 2, svg.left + svg.width / 2])
    expectAligned([box.top + box.height / 2, svg.top + svg.height / 2])
  })
})
