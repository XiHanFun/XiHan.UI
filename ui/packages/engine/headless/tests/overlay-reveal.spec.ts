// @vitest-environment jsdom
// 浮层打开时把锚点条目露出来：滚多少、滚哪一层、什么时候滚。
// jsdom 不做布局，尺寸与排布位都由替身给出；真实浏览器里的表现由三端的 picker-open-reveal 用例管。
import type { PositionResult } from '@xihan-ui/core'
import { afterEach, describe, expect, it } from 'vitest'
import { trackOverlayPosition } from '../src/shared/overlay/overlay-shell'
import { revealInOverlay } from '../src/shared/overlay/reveal-item'

afterEach(() => {
  document.body.replaceChildren()
})

function stub(el: HTMLElement, values: Partial<Record<'offsetTop' | 'offsetHeight' | 'clientHeight' | 'scrollHeight' | 'clientTop', number> & { offsetParent: HTMLElement | null }>): void {
  for (const [key, value] of Object.entries(values))
    Object.defineProperty(el, key, { configurable: true, value })
}

/** 一面浮层：里头一张 100 高、内容 1000 高的列表，条目高 20。positioned 决定列表是不是条目的定位祖先。 */
function fixture(itemTop: number, options: { positioned?: boolean, height?: number, overflow?: string } = {}) {
  const { positioned = true, height = 20, overflow = 'auto' } = options
  const floating = document.createElement('div')
  const list = document.createElement('div')
  const item = document.createElement('div')
  list.style.overflowY = overflow
  list.append(item)
  floating.append(list)
  document.body.append(floating)
  stub(list, { clientHeight: 100, scrollHeight: 1000, offsetTop: 8, clientTop: 1, offsetParent: floating })
  // 列表不是定位祖先时，条目的 offsetTop 从浮层量起，多出列表自己的位置与边框
  stub(item, { offsetHeight: height, offsetTop: positioned ? itemTop : itemTop + 9, offsetParent: positioned ? list : floating })
  return { floating, list, item }
}

describe('把条目滚进浮层里的列表', () => {
  it('在视野下方：底边对齐', () => {
    const { floating, list, item } = fixture(500)
    revealInOverlay(floating, item)
    expect(list.scrollTop).toBe(420)
  })

  it('列表不是定位祖先时量法不变', () => {
    const { floating, list, item } = fixture(500, { positioned: false })
    revealInOverlay(floating, item)
    expect(list.scrollTop).toBe(420)
  })

  it('从开头就看得见：停在开头，上次滚到的位置不算数', () => {
    const { floating, list, item } = fixture(40)
    list.scrollTop = 300
    revealInOverlay(floating, item)
    expect(list.scrollTop).toBe(0)
  })

  it('落点与上次滚到哪无关：每次打开都一样', () => {
    const { floating, list, item } = fixture(340)
    list.scrollTop = 300
    revealInOverlay(floating, item)
    expect(list.scrollTop).toBe(260)
  })

  it('比列表还高：露出开头', () => {
    const { floating, list, item } = fixture(500, { height: 400 })
    revealInOverlay(floating, item)
    expect(list.scrollTop).toBe(500)
  })

  it('没有条目：不动', () => {
    const { floating, list } = fixture(500)
    revealInOverlay(floating, null)
    expect(list.scrollTop).toBe(0)
  })

  it('只裁切不滚动的那层不碰，浮层外面的滚动面也不碰', () => {
    const { floating, list, item } = fixture(500, { overflow: 'hidden' })
    const page = document.createElement('div')
    page.style.overflowY = 'auto'
    stub(page, { clientHeight: 100, scrollHeight: 5000 })
    document.body.append(page)
    page.append(floating)
    revealInOverlay(floating, item)
    expect(list.scrollTop).toBe(0)
    expect(page.scrollTop).toBe(0)
  })
})

describe('浮层落位后露出锚点条目', () => {
  /** 一轮定位：flush 攒着由用例放行，引擎的回报也由用例触发。 */
  function track() {
    const pending: (() => void)[] = []
    let report: (result: PositionResult) => void = () => {}
    let reanchor: (() => void) | null = null
    const { floating, list, item } = fixture(500)
    const stop = trackOverlayPosition({
      engine: {
        attach: (_anchor, _floating, _options, onResult) => {
          report = onResult
          return () => {}
        },
      },
      flush: fn => void pending.push(fn),
      getAnchor: () => document.body,
      getFloating: () => floating,
      options: () => ({}),
      onResult: () => {},
      onSchedule: schedule => void (reanchor = schedule),
      reveal: el => revealInOverlay(el, item),
    })!
    const flush = (): void => pending.splice(0).forEach(fn => fn())
    flush()
    return { list, stop, flush, reanchor: () => reanchor?.(), report: () => report({ x: 0, y: 0, placement: 'bottom', hidden: false }) }
  }

  it('引擎回报之后、宿主提交了限高才滚', () => {
    const t = track()
    expect(t.list.scrollTop).toBe(0)
    t.report()
    expect(t.list.scrollTop).toBe(0)
    t.flush()
    expect(t.list.scrollTop).toBe(420)
  })

  it('只滚一次：之后的重新定位不把用户滚到的位置拽回来', () => {
    const t = track()
    t.report()
    t.flush()
    t.list.scrollTop = 0
    t.report()
    t.flush()
    expect(t.list.scrollTop).toBe(0)
  })

  it('换了锚点重挂：再露出一次', () => {
    const t = track()
    t.report()
    t.flush()
    t.list.scrollTop = 0
    t.reanchor()
    t.flush()
    t.report()
    t.flush()
    expect(t.list.scrollTop).toBe(420)
  })

  it('等的途中已收起：不动', () => {
    const t = track()
    t.report()
    t.stop()
    t.flush()
    expect(t.list.scrollTop).toBe(0)
  })
})
