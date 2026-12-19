// @vitest-environment jsdom
// 键盘把列表滚走后，浏览器会替停着的鼠标补发指针事件，坐标还是鼠标上一次的位置：
// 这里核对怎么认出它们，以及文档上的监听随组件增减收放。
import { createCounterIdGenerator, createScope } from '@xihan-ui/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRestedEnter, pointerAtRest, retainPointerRest } from '../src/shared/dom/pointer-rest'

const scope = createScope(null, createCounterIdGenerator())
const releases: (() => void)[] = []
function retain(): (() => void) {
  const release = retainPointerRest(scope)
  releases.push(release)
  return release
}

afterEach(() => {
  for (const release of releases.splice(0)) release()
  document.body.innerHTML = ''
})

const key = (): boolean => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))

/** 在条目上派一次指针事件，返回处理器里读到的判断。 */
function point<T>(el: HTMLElement, type: 'pointerenter' | 'pointermove' | 'pointerdown', x: number, read: (event: PointerEvent) => T): T {
  let result!: T
  const listener = (event: Event): void => {
    result = read(event as PointerEvent)
  }
  el.addEventListener(type, listener)
  el.dispatchEvent(new PointerEvent(type, { bubbles: type !== 'pointerenter', clientX: x, clientY: 20 }))
  el.removeEventListener(type, listener)
  return result
}

const item = (): HTMLElement => document.body.appendChild(document.createElement('div'))

describe('pointerAtRest', () => {
  it('按过键、坐标没变：进入与移动都算没动；坐标变了就算动了', () => {
    retain()
    const el = item()
    expect(point(el, 'pointermove', 100, pointerAtRest)).toBe(false)
    key()
    expect(point(el, 'pointerenter', 100, pointerAtRest)).toBe(true)
    expect(point(el, 'pointermove', 100, pointerAtRest)).toBe(true)
    expect(point(el, 'pointermove', 101, pointerAtRest)).toBe(false)
    // 鼠标接着在用：坐标相同也不拦
    expect(point(el, 'pointermove', 101, pointerAtRest)).toBe(false)
  })

  it('没按过键、滚过滚轮、按下过鼠标、鼠标从没动过：一律算动了', () => {
    retain()
    const el = item()
    key()
    expect(point(el, 'pointermove', 100, pointerAtRest)).toBe(false)
    expect(point(el, 'pointermove', 100, pointerAtRest)).toBe(false)
    key()
    el.dispatchEvent(new WheelEvent('wheel', { bubbles: true }))
    expect(point(el, 'pointermove', 100, pointerAtRest)).toBe(false)
    key()
    point(el, 'pointerdown', 100, () => {})
    expect(point(el, 'pointermove', 100, pointerAtRest)).toBe(false)
  })

  it('同一份文档只挂一套监听，最后一个归还时撤掉；重复归还不多减', () => {
    const added = vi.spyOn(document, 'addEventListener')
    const removed = vi.spyOn(document, 'removeEventListener')
    const first = retain()
    const count = added.mock.calls.length
    const second = retain()
    expect(added.mock.calls.length).toBe(count)
    first()
    first()
    expect(removed).not.toHaveBeenCalled()
    second()
    expect(removed.mock.calls.length).toBe(count)
    expect(removed.mock.calls.map(call => call[0]).sort()).toEqual(added.mock.calls.map(call => call[0]).sort())
    added.mockRestore()
    removed.mockRestore()
  })
})

describe('createRestedEnter', () => {
  it('鼠标没动的进入先欠着，真的动了补一次；真的进入会作废旧账', () => {
    retain()
    const entered = createRestedEnter()
    const el = item()
    point(el, 'pointermove', 100, () => {})
    key()
    expect(point(el, 'pointerenter', 100, entered.skip)).toBe(true)
    expect(point(el, 'pointermove', 100, entered.resume)).toBe(false)
    expect(point(el, 'pointermove', 101, entered.resume)).toBe(true)
    expect(point(el, 'pointermove', 102, entered.resume)).toBe(false)

    key()
    expect(point(el, 'pointerenter', 102, entered.skip)).toBe(true)
    expect(point(el, 'pointerenter', 110, entered.skip)).toBe(false)
    expect(point(el, 'pointermove', 111, entered.resume)).toBe(false)
  })
})
