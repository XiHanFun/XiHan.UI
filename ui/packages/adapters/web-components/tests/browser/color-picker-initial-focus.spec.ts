// xh-color-picker 挂载时就展开：焦点落在取色区拇指上，与 Vue / React 一致。
// 行为宿主先建机器后写属性，建焦点域那一刻拇指还没有 tabindex，浮层里原生可聚焦的数值框与按钮却已经可聚焦；
// 落点要等宿主把属性写上才落，不能先落到它们身上。手写结构与生成的结构各验一次。
import { afterEach, describe, expect, it } from 'vitest'
import { defineXhElements } from '../../src/define'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

defineXhElements()

let box: HTMLElement | null = null

afterEach(() => {
  box?.remove()
  box = null
})

const HANDWRITTEN = `
  <div data-xh-part="root">
    <label data-xh-part="label">品牌色</label>
    <div data-xh-part="control">
      <button data-xh-part="trigger">
        <span data-xh-part="swatch"></span>
        <span data-xh-part="value-text"></span>
      </button>
    </div>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        <div data-xh-part="saturation-area">
          <div data-xh-part="area-thumb"></div>
        </div>
        <button data-xh-part="eye-dropper-trigger">取色</button>
        <input data-xh-part="channel-input" channel="hex" />
        <input data-xh-part="channel-input" channel="r" />
      </div>
    </div>
  </div>`

function mount(inner: string): void {
  box = document.createElement('div')
  box.innerHTML = `<xh-color-picker label="品牌色" default-value="#3b82f6" default-open>${inner}</xh-color-picker>`
  document.body.append(box)
}

const focusedPart = (): string | null => document.activeElement?.getAttribute('data-part') ?? null

describe('xh-color-picker 挂载即展开的落焦', () => {
  it('手写结构：焦点落在取色区拇指上，不落到排在后面的取色按钮或数值框', async () => {
    mount(HANDWRITTEN)
    await expect.poll(focusedPart).toBe('area-thumb')
  })

  it('生成的结构：焦点同样落在取色区拇指上', async () => {
    mount('')
    await expect.poll(focusedPart).toBe('area-thumb')
  })
})
