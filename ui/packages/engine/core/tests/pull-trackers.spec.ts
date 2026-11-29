// 拉式 track：登记时记下依赖，run 时变了才触发；回调抛错的那次变化留给下一轮补跑。
import { describe, expect, it, vi } from 'vitest'
import { createPullTrackers } from '../src/machine/reactive/pull-trackers'

describe('createPullTrackers', () => {
  it('依赖没变不触发，变了触发一次，同一次变化不重复触发', () => {
    let value = 1
    const fn = vi.fn()
    const trackers = createPullTrackers()
    trackers.track([() => value], fn)
    trackers.run()
    expect(fn).not.toHaveBeenCalled()
    value = 2
    trackers.run()
    trackers.run()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('按 Object.is 比对：NaN 换成 NaN 不算变，0 换成 -0 算变', () => {
    let value = Number.NaN
    const fn = vi.fn()
    const trackers = createPullTrackers()
    trackers.track([() => value], fn)
    value = Number.NaN
    trackers.run()
    expect(fn).not.toHaveBeenCalled()
    value = 0
    trackers.run()
    value = -0
    trackers.run()
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('回调里再进 run 不会拿同一次变化再触发', () => {
    let value = 1
    const trackers = createPullTrackers()
    const fn = vi.fn(() => trackers.run())
    trackers.track([() => value], fn)
    value = 2
    trackers.run()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('回调抛错时先跑完其余各项，这次变化留给下一轮补跑', () => {
    let value = 1
    let fail = true
    const failing = vi.fn(() => {
      if (fail)
        throw new Error('一')
    })
    const other = vi.fn()
    const trackers = createPullTrackers()
    trackers.track([() => value], failing)
    trackers.track([() => value], other)
    value = 2
    expect(() => trackers.run()).toThrow('一')
    expect(other).toHaveBeenCalledTimes(1)
    fail = false
    trackers.run()
    expect(failing).toHaveBeenCalledTimes(2)
    expect(other).toHaveBeenCalledTimes(1)
  })

  it('多项抛错时合成一个 AggregateError', () => {
    let value = 1
    const trackers = createPullTrackers()
    trackers.track([() => value], () => {
      throw new Error('一')
    })
    trackers.track([() => value], () => {
      throw new Error('二')
    })
    value = 2
    let caught: unknown
    try {
      trackers.run()
    }
    catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(AggregateError)
    expect((caught as AggregateError).errors.map(e => (e as Error).message)).toEqual(['一', '二'])
  })

  it('reset 清空登记', () => {
    let value = 1
    const fn = vi.fn()
    const trackers = createPullTrackers()
    trackers.track([() => value], fn)
    trackers.reset()
    value = 2
    trackers.run()
    expect(fn).not.toHaveBeenCalled()
  })
})
