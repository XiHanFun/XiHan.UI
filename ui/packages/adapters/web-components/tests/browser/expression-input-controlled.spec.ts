// 值受控（value 属性 + value-change 事件）时打字照样弹出补全：宿主在事件里写回，补全要按写回后的值算。
import type { ExpressionCompletion } from '@xihan-ui/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { defineXhElements } from '../../src/define'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

defineXhElements()

interface ExpressionInputElement extends HTMLElement {
  completions?: readonly ExpressionCompletion[]
  value?: string
  updateComplete: Promise<unknown>
}

const FIELDS: readonly ExpressionCompletion[] = [{ label: 'amount', kind: 'variable' }, { label: 'applicant', kind: 'variable' }]

let host: HTMLElement | null = null

afterEach(() => {
  host?.remove()
  host = null
})

/** 此刻展开的补全条目；收起时为空。 */
function shownItems(): string[] {
  const content = document.querySelector(`[data-scope='expression-input'][data-part='content'][data-state='open']`)
  return [...content?.querySelectorAll(`[role='option']`) ?? []].map(item => item.textContent ?? '')
}

describe('值受控的表达式输入框', () => {
  // 宿主可能当场写回，也可能排进自己的下一次更新才写回
  it.each([
    ['当场写回', (write: () => void) => write()],
    ['下一个微任务写回', (write: () => void) => queueMicrotask(write)],
  ])('%s：打字弹出补全并跟着筛，没有匹配就收起，回车插入高亮的一条', async (_, schedule) => {
    host = document.createElement('div')
    const el = document.createElement('xh-expression-input') as ExpressionInputElement
    el.setAttribute('label', '公式')
    el.completions = FIELDS
    el.value = ''
    el.addEventListener('value-change', (event) => {
      const { value } = (event as CustomEvent<{ value: string }>).detail
      schedule(() => {
        el.value = value
      })
    })
    host.append(el)
    document.body.append(host)
    await el.updateComplete
    const input = document.querySelector<HTMLInputElement>(`[data-scope='expression-input'][data-part='input']`)!
    await userEvent.click(input)
    await userEvent.keyboard('a')
    await vi.waitFor(() => expect(shownItems().some(text => text.includes('applicant'))).toBe(true))
    await userEvent.keyboard('mx')
    await vi.waitFor(() => expect(shownItems()).toEqual([]))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(shownItems()).toEqual([expect.stringContaining('amount')]))
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(input.value).toBe('amount'))
    expect(shownItems()).toEqual([])
  })
})
