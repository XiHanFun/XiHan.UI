// 布尔按压通道的两条机器动作：PRESS.START 记下按住，PRESS.END 撤掉。
import { describe, expect, it, vi } from 'vitest'
import { pressChannelActions } from '../src/shared/press'

describe('pressChannelActions', () => {
  it('startPress 写 true，endPress 写 false，只碰 pressed 这一格', () => {
    const set = vi.fn()
    pressChannelActions.startPress({ context: { set } })
    pressChannelActions.endPress({ context: { set } })
    expect(set.mock.calls).toEqual([['pressed', true], ['pressed', false]])
  })
})
