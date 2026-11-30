// @vitest-environment jsdom
// 带时刻的日期选择器写进聚焦日的只是选中值的日期段：日历按日期比对格子，整串日期时间对不上任何一格。
import { createService } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { describe, expect, it } from 'vitest'
import { datePickerFocusedValue, datePickerMachine } from '../src/date-picker'

describe('showTime 下展开时的聚焦日', () => {
  it('落在选中值的日期段上，不带时刻', () => {
    const runtime = createVanillaRuntime()
    const service = createService(datePickerMachine, {
      props: () => ({ showTime: true, defaultValue: '2026-07-15T10:30', timeZone: 'UTC', locale: 'zh-CN' }),
      runtime,
    })
    runtime.start()
    service.send({ type: 'OPEN' })
    expect(service.state.get()).toBe('open')
    expect(service.context.get('focusedValue')).toBe('2026-07-15')
    expect(datePickerFocusedValue(service)).toBe('2026-07-15')
  })

  it('快捷选项或命令式写值后跟过去的聚焦日同样只取日期段', () => {
    const runtime = createVanillaRuntime()
    const service = createService(datePickerMachine, {
      props: () => ({ showTime: true, timeZone: 'UTC', locale: 'zh-CN' }),
      runtime,
    })
    runtime.start()
    service.send({ type: 'VALUE.SET', value: ['2026-08-03T09:00'], src: 'preset' })
    expect(service.context.get('focusedValue')).toBe('2026-08-03')
  })
})
