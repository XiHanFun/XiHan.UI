// Intl 格式化器按「语言 + 选项」复用：同一组参数拿到同一份，写法次序与值为 undefined 的选项不影响命中；
// 构造失败照样抛，失败的不进表。
import { describe, expect, it } from 'vitest'
import { cachedDateTimeFormat, cachedNumberFormat, cachedRelativeTimeFormat } from '../src/kernel/intl-cache'

describe('intl 格式化器复用', () => {
  it('同一组参数拿到同一份格式化器，换了参数就是另一份', () => {
    const a = cachedNumberFormat('en-US', { maximumFractionDigits: 2 })
    expect(cachedNumberFormat('en-US', { maximumFractionDigits: 2 })).toBe(a)
    expect(cachedNumberFormat('de-DE', { maximumFractionDigits: 2 })).not.toBe(a)
    expect(cachedNumberFormat('en-US', { maximumFractionDigits: 3 })).not.toBe(a)
    expect(a.format(1.234)).toBe('1.23')
  })

  it('选项的写法次序与值为 undefined 的项不影响命中', () => {
    const a = cachedDateTimeFormat('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' })
    expect(cachedDateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', year: 'numeric', day: undefined })).toBe(a)
  })

  it('相对时间各自一张表', () => {
    const rtf = cachedRelativeTimeFormat('en-US', { numeric: 'auto' })
    expect(cachedRelativeTimeFormat('en-US', { numeric: 'auto' })).toBe(rtf)
    expect(rtf.format(-1, 'day')).toBe('yesterday')
  })

  it('参数不合法照样抛，不缓存失败', () => {
    expect(() => cachedDateTimeFormat('en-US', { timeZone: 'Not/AZone' })).toThrow(RangeError)
    expect(() => cachedDateTimeFormat('en-US', { timeZone: 'Not/AZone' })).toThrow(RangeError)
  })
})
