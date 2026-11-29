import type { ModifierLike } from '../src/kernel/capability/modifier'
import { describe, expect, it } from 'vitest'
import { hasCommandModifier } from '../src/kernel/capability/modifier'

describe('命令修饰键探测', () => {
  it('ctrl、Meta、Alt 任一按着就是命令组合', () => {
    expect(hasCommandModifier({ ctrlKey: true })).toBe(true)
    expect(hasCommandModifier({ metaKey: true })).toBe(true)
    expect(hasCommandModifier({ altKey: true })).toBe(true)
    expect(hasCommandModifier({ ctrlKey: true, altKey: true })).toBe(true)
  })

  it('shift 不算：它在列表与文本里是扩展选区', () => {
    expect(hasCommandModifier({ shiftKey: true, ctrlKey: false } as ModifierLike)).toBe(false)
    expect(hasCommandModifier({ ctrlKey: false, metaKey: false, altKey: false })).toBe(false)
  })

  it('没上报的键按没按处理，不做宽松真值判断', () => {
    expect(hasCommandModifier({})).toBe(false)
    expect(hasCommandModifier({ ctrlKey: undefined })).toBe(false)
  })
})
