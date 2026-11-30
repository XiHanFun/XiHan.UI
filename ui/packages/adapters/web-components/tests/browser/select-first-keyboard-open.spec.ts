// xh-select 全新挂上、第一次就用键盘展开：焦点要落进浮层里高亮的那一项（Enter 落选中项或首项，ArrowDown 落选中项的下一项）。
// 浮层第一次展开前 content 带着 inert；焦点放得进去，靠的是浮层机制在内容露出之后才聚焦。
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { defineXhElements } from '../../src/define'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

defineXhElements()

interface SelectElement extends HTMLElement {
  collection?: unknown
  updateComplete: Promise<unknown>
}

const COLLECTION = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
]

let box: HTMLElement | null = null

afterEach(() => {
  box?.remove()
  box = null
})

async function mount(attrs: Record<string, string> = {}): Promise<SelectElement> {
  box = document.createElement('div')
  const select = document.createElement('xh-select') as SelectElement
  select.setAttribute('label', '水果')
  for (const [name, value] of Object.entries(attrs))
    select.setAttribute(name, value)
  select.collection = COLLECTION
  box.append(select)
  document.body.append(box)
  await select.updateComplete
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
  return select
}

const trigger = (): HTMLElement => document.querySelector<HTMLElement>(`[data-scope='select'][data-part='trigger']`)!
const content = (): HTMLElement => document.querySelector<HTMLElement>(`[data-scope='select'][data-part='content']`)!

describe('xh-select 第一次键盘展开', () => {
  it('enter 展开：没有选中时焦点落在首项', async () => {
    await mount()
    trigger().focus()
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => content().contains(document.activeElement)).toBe(true)
    expect(document.activeElement?.getAttribute('data-value')).toBe('apple')
  })

  it('arrowDown 展开：焦点落在选中项的下一项', async () => {
    await mount({ 'default-value': 'apple' })
    trigger().focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => content().contains(document.activeElement)).toBe(true)
    expect(document.activeElement?.getAttribute('data-value')).toBe('banana')
  })
})
