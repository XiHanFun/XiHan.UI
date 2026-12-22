// asChild 与部件属性合并用的几样小工具：三端的合并都建在它们上面，落到节点上的属性因此逐字一样。
import { describe, expect, it, vi } from 'vitest'
import {
  chainCancelable,
  eventNameOf,
  isRoleMarker,
  normalizeEventKey,
  unlessPrevented,
  withoutRoleMarkers,
  withoutUndefined,
} from '../src/kernel'

describe('isRoleMarker', () => {
  it('解剖两位、形态轴与家族标记算角色标记', () => {
    for (const key of ['data-scope', 'data-part', 'data-variant', 'data-xh-action-control'])
      expect(isRoleMarker(key)).toBe(true)
  })

  it('状态属性与 aria 接线不算', () => {
    for (const key of ['data-state', 'data-disabled', 'aria-expanded', 'id', 'class'])
      expect(isRoleMarker(key)).toBe(false)
  })
})

describe('withoutRoleMarkers', () => {
  it('摘掉角色标记，类名只留作者写的那部分', () => {
    expect(withoutRoleMarkers({
      'data-scope': 'menu',
      'data-part': 'trigger',
      'data-xh-action-control': '',
      'class': 'xh-scope-menu mine',
      'aria-expanded': true,
      'id': 'm1',
    }, 'class')).toEqual({ 'class': 'mine', 'aria-expanded': true, 'id': 'm1' })
  })

  it('部件点名只说自己的属性不带给节点，点名的那一位自己也不带走', () => {
    expect(withoutRoleMarkers({ 'data-disabled': '', 'data-xh-own': 'data-disabled', 'id': 't1' }, 'class')).toEqual({ id: 't1' })
  })

  it('没点名时 data-disabled 照旧落到节点上：部件真的禁用了它', () => {
    expect(withoutRoleMarkers({ 'data-disabled': '' }, 'class')).toEqual({ 'data-disabled': '' })
    expect(withoutRoleMarkers({ 'data-disabled': '', 'data-xh-own': undefined }, 'class')).toEqual({ 'data-disabled': '' })
  })

  it('类名只剩挂载类时整项拿掉', () => {
    expect(withoutRoleMarkers({ className: 'xh-scope-menu', id: 'm1' }, 'className')).toEqual({ id: 'm1' })
  })

  it('非字符串类名缺省当成空，交了换算函数就按它换', () => {
    expect(withoutRoleMarkers({ class: ['xh-scope-menu', 'mine'] }, 'class')).toEqual({})
    expect(withoutRoleMarkers({ class: ['xh-scope-menu', 'mine'] }, 'class', v => (v as string[]).join(' '))).toEqual({ class: 'mine' })
  })
})

describe('事件键', () => {
  it('eventNameOf 取 DOM 事件名，不是处理器键给 null', () => {
    expect(eventNameOf('onPointerDown')).toBe('pointerdown')
    expect(eventNameOf('onkeydown')).toBeNull()
    expect(eventNameOf('only')).toBeNull()
  })

  it('normalizeEventKey 把两种大小写归成一种', () => {
    expect(normalizeEventKey('onKeyDown')).toBe('onKeydown')
    expect(normalizeEventKey('onKeydown')).toBe('onKeydown')
    expect(normalizeEventKey('online')).toBe('online')
  })
})

describe('可取消的处理器', () => {
  it('chainCancelable：前者没拦下才跑后者，参数原样转交', () => {
    const second = vi.fn()
    const run = chainCancelable((event: { defaultPrevented: boolean }, _extra: number) => void event, second)
    run({ defaultPrevented: false }, 7)
    expect(second).toHaveBeenCalledWith({ defaultPrevented: false }, 7)
    run({ defaultPrevented: true }, 8)
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('chainCancelable：前者在调用中途 preventDefault 也拦得下', () => {
    const second = vi.fn()
    const event = { defaultPrevented: false, preventDefault() {
      this.defaultPrevented = true
    } }
    chainCancelable((e: typeof event) => e.preventDefault(), second)(event)
    expect(second).not.toHaveBeenCalled()
  })

  it('unlessPrevented：第一个参数不是事件也照常调用', () => {
    const handler = vi.fn()
    const wrapped = unlessPrevented(handler)
    wrapped(undefined)
    wrapped({ value: 1 })
    wrapped({ defaultPrevented: true })
    expect(handler).toHaveBeenCalledTimes(2)
  })
})

describe('withoutUndefined', () => {
  it('只去掉 undefined，null 与假值留着', () => {
    expect(withoutUndefined({ a: undefined, b: null, c: 0, d: false, e: '' })).toEqual({ b: null, c: 0, d: false, e: '' })
  })
})
