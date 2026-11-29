// 自绘滚动条常驻在场与让出交叉口的判定：只读作者 props 与机器量到的尺寸，不经 connect。
import type { Service } from '@xihan-ui/core'
import type { ScrollbarSchema } from '../src/scrollbar'
import { describe, expect, it } from 'vitest'
import { scrollbarsShareCorner, scrollbarStanding } from '../src/scrollbar'

function fakeService(coarse: boolean, viewport: number, content: number): Service<ScrollbarSchema> {
  const context: Record<string, unknown> = { coarse, metrics: { viewport, content, scroll: 0, track: viewport } }
  return { context: { get: (key: string) => context[key] } } as unknown as Service<ScrollbarSchema>
}

const overflowing = fakeService(false, 100, 400)
const fitting = fakeService(false, 100, 100)
const touch = fakeService(true, 100, 400)

describe('scrollbarStanding', () => {
  it('缺省按溢出判：溢出才在场', () => {
    expect(scrollbarStanding(overflowing)).toBe(true)
    expect(scrollbarStanding(fitting)).toBe(false)
  })

  it('revealMode 为 always 时不溢出也在场', () => {
    expect(scrollbarStanding(fitting, { revealMode: 'always' })).toBe(true)
  })

  it('粗指针交给原生滚动，forceVisible 才留下自绘的', () => {
    expect(scrollbarStanding(touch)).toBe(false)
    expect(scrollbarStanding(touch, { revealMode: 'always' })).toBe(false)
    expect(scrollbarStanding(touch, { forceVisible: true })).toBe(true)
  })
})

describe('scrollbarsShareCorner', () => {
  it('两条轴都建起来且都在场才让', () => {
    expect(scrollbarsShareCorner([overflowing, overflowing], 2)).toBe(true)
    expect(scrollbarsShareCorner([overflowing, fitting], 2)).toBe(false)
  })

  it('只有一条轴不让', () => {
    expect(scrollbarsShareCorner([overflowing], 1)).toBe(false)
  })

  it('还有轴没建起来不让', () => {
    expect(scrollbarsShareCorner([overflowing], 2)).toBe(false)
    expect(scrollbarsShareCorner([overflowing, null], 2)).toBe(false)
  })

  it('作者 props 对两条轴一起生效', () => {
    expect(scrollbarsShareCorner([fitting, fitting], 2, { revealMode: 'always' })).toBe(true)
    expect(scrollbarsShareCorner([touch, touch], 2, { forceVisible: true })).toBe(true)
  })
})
