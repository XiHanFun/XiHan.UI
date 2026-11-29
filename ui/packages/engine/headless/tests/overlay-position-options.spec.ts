// 浮层交给定位引擎的公共那几项：恒走视口坐标系（positioner 渲染成 fixed），方向原样交进去；
// 箭头与可用空间只给要的族，不要的族结果里不出现这两项。
import { describe, expect, it } from 'vitest'
import { OVERLAY_ARROW_PADDING, OVERLAY_ARROW_SIZE, overlayPositionOptions } from '../src/shared/overlay/overlay'

describe('overlayPositionOptions', () => {
  it('恒带 strategy fixed，placement / offset / dir 原样交', () => {
    expect(overlayPositionOptions({ placement: 'bottom-start', offset: 8, dir: 'rtl' })).toEqual({
      placement: 'bottom-start',
      offset: 8,
      strategy: 'fixed',
      dir: 'rtl',
    })
  })

  it('要箭头才交箭头的量，要限高才开 size', () => {
    const options = overlayPositionOptions({ placement: 'top', offset: 4, dir: undefined, arrow: true, size: true })
    expect(options.arrow).toEqual({ size: OVERLAY_ARROW_SIZE, padding: OVERLAY_ARROW_PADDING })
    expect(options.size).toBe(true)
    expect('arrow' in overlayPositionOptions({ placement: 'top', offset: 4, dir: undefined })).toBe(false)
    expect('size' in overlayPositionOptions({ placement: 'top', offset: 4, dir: undefined })).toBe(false)
  })
})
