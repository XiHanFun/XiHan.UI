import { afterEach, describe, expect, it } from 'vitest'
import { defineXhElements } from '../../src/define'

// 外部代码等在 updateComplete 上，常常在宿主刚写完节点、观察器回调还没轮到时就往里加东西。
// 这两批变动落在同一次回调里，加进来的节点必须照样接线

defineXhElements()

function part(name: string, tag = 'div'): HTMLElement {
  const el = document.createElement(tag)
  el.setAttribute('data-xh-part', name)
  return el
}

/** 挂一个日期选择器：段位与日历各自就绪都会让宿主再排一轮更新，挂上之后连着更新好几轮。 */
function mount(): { el: HTMLElement, control: HTMLElement } {
  const el = document.createElement('xh-date-picker')
  const root = part('root')
  const control = part('control')
  const segmentGroup = part('segment-group')
  segmentGroup.append(part('segment'), part('segment'), part('segment'))
  control.append(segmentGroup, part('trigger', 'button'))

  const calendar = part('calendar')
  const header = part('header')
  header.append(part('prev-trigger', 'button'), part('heading'), part('next-trigger', 'button'))
  const grid = part('grid')
  grid.append(part('grid-head'), part('grid-body'))
  calendar.append(header, grid)
  const content = part('content')
  content.append(calendar)
  const positioner = part('positioner')
  positioner.append(content)

  root.append(part('label', 'span'), control, part('hidden-input', 'input'), positioner)
  el.append(root)
  document.body.append(el)
  return { el, control }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('更新之后紧接着追加部件节点（Chromium）', () => {
  it('挂上之后等多少个微任务再追加，清空钮都照样接线', async () => {
    const missed: number[] = []
    // 会漏的那一刻只有一两个微任务宽，落在哪一格取决于宿主排了几轮更新：逐格扫过去，不靠猜
    for (let ticks = 0; ticks <= 40; ticks++) {
      const { el, control } = mount()
      for (let i = 0; i < ticks; i++)
        await Promise.resolve()
      const late = part('clear-trigger', 'button')
      control.append(late)
      await new Promise(resolve => setTimeout(resolve, 20))
      if (late.getAttribute('data-scope') !== 'date-picker')
        missed.push(ticks)
      el.remove()
    }
    expect(missed).toEqual([])
  })
})
