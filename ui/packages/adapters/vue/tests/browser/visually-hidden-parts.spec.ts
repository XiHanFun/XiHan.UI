// 视觉隐藏的部件（活动区域、读屏回执、表单提交用的隐藏输入、变更类型的读屏文字）带着连接层投影的
// data-xh-visually-hidden，皮肤只有 visually-hidden.css 一份配方：屏幕上看不见、读屏照读、仍在布局里。
// 投影本身由 headless 单测核；这里核的是配方在各组件皮肤一起加载时解析成的计算样式，jsdom 不算。
import { afterEach, describe, expect, it } from 'vitest'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const HIDDEN_PARTS: ReadonlyArray<readonly [scope: string, part: string]> = [
  ['approval', 'live-region'],
  ['clipboard', 'status'],
  ['color-picker', 'hidden-input'],
  ['date-field', 'hidden-input'],
  ['diff-view', 'change-label'],
  ['file-upload', 'hidden-input'],
  ['json-viewer', 'status'],
  ['log', 'live-region'],
  ['markdown-stream', 'live-region'],
  ['message-feed', 'live-region'],
  ['pin-input', 'hidden-input'],
  ['question-flow', 'live-region'],
  ['sortable', 'live-region'],
  ['table', 'live-region'],
  ['tabs', 'live-region'],
  ['time-field', 'hidden-input'],
  ['time-picker', 'hidden-input'],
  ['time-range-picker', 'hidden-input'],
  ['toggle-group', 'hidden-input'],
  ['tree', 'live-region'],
]

let host: HTMLElement | null = null

afterEach(() => {
  host?.remove()
  host = null
})

describe('视觉隐藏的部件只认一份配方', () => {
  it.each(HIDDEN_PARTS)('%s · %s', (scope, part) => {
    host = document.createElement('div')
    // 隐藏输入写成文本输入：type=hidden 的输入 UA 自己就不渲染，量不出配方
    const tag = part === 'hidden-input' ? 'input' : 'span'
    const node = (attrs: string): string => tag === 'input' ? `<input type="text" ${attrs}>` : `<span ${attrs}>已复制</span>`
    // 对照：同一种标签挂工具类 .xh-visually-hidden，配方的真源
    host.innerHTML = `<div data-scope="${scope}" class="xh-scope-${scope}" data-part="root">${node(`data-scope="${scope}" class="xh-scope-${scope}" data-part="${part}" data-xh-visually-hidden=""`)}${node('class="xh-visually-hidden" data-reference=""')}</div>`
    document.body.append(host)
    const style = getComputedStyle(host.querySelector<HTMLElement>(`[data-part='${part}']`)!)
    const reference = getComputedStyle(host.querySelector<HTMLElement>('[data-reference]')!)
    expect(style.position).toBe('absolute')
    expect(style.clipPath).toBe('inset(50%)')
    for (const prop of ['width', 'height', 'padding-top', 'padding-inline-start', 'margin-top', 'margin-inline-start', 'border-top-width', 'border-inline-start-width', 'overflow', 'white-space'])
      expect(style.getPropertyValue(prop), prop).toBe(reference.getPropertyValue(prop))
  })
})
