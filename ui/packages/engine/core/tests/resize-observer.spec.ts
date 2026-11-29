// 尺寸观察的能力探测：按元素所属的窗口建，没有构造器（jsdom、SSR、旧宿主）给 null。
import { describe, expect, it } from 'vitest'
import { createResizeObserver } from '../src/kernel/capability/resize-observer'

describe('createResizeObserver', () => {
  it('窗口带构造器就用它建，回调原样交过去', () => {
    const made: ResizeObserverCallback[] = []
    class FakeObserver {
      constructor(cb: ResizeObserverCallback) {
        made.push(cb)
      }

      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
    const callback: ResizeObserverCallback = () => {}
    const observer = createResizeObserver({ ResizeObserver: FakeObserver as unknown as typeof ResizeObserver }, callback)
    expect(observer).toBeInstanceOf(FakeObserver)
    expect(made).toEqual([callback])
  })

  it('没有构造器或没有窗口时给 null', () => {
    expect(createResizeObserver({}, () => {})).toBeNull()
    expect(createResizeObserver(null, () => {})).toBeNull()
    expect(createResizeObserver(undefined, () => {})).toBeNull()
  })
})
