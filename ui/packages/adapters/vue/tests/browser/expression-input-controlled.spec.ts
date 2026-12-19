// 值受控（v-model:value）时打字照样弹出补全（Vue）：宿主晚一轮渲染才写回，补全要等写回后的值再算。
import type { ExpressionCompletion } from '@xihan-ui/core'
import type { App } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, h, ref } from 'vue'
import { XhExpressionInputRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const FIELDS: ExpressionCompletion[] = [{ label: 'amount', kind: 'variable' }, { label: 'applicant', kind: 'variable' }]

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
})

/** 此刻展开的补全条目；收起时为空。 */
function shownItems(): string[] {
  const content = document.querySelector(`[data-scope='expression-input'][data-part='content'][data-state='open']`)
  return [...content?.querySelectorAll(`[role='option']`) ?? []].map(item => item.textContent ?? '')
}

describe('值受控的表达式输入框（Vue）', () => {
  it('打字弹出补全并跟着筛，没有匹配就收起，回车插入高亮的一条', async () => {
    const value = ref('')
    host = document.createElement('div')
    document.body.append(host)
    app = createApp({
      render: () => h(XhExpressionInputRoot, { 'label': '公式', 'completions': FIELDS, 'value': value.value, 'onUpdate:value': (next: string) => { value.value = next } }),
    })
    app.mount(host)
    const input = document.querySelector<HTMLInputElement>(`[data-scope='expression-input'][data-part='input']`)!
    await userEvent.click(input)
    await userEvent.keyboard('a')
    await vi.waitFor(() => expect(shownItems().some(text => text.includes('applicant'))).toBe(true))
    await userEvent.keyboard('mx')
    await vi.waitFor(() => expect(shownItems()).toEqual([]))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(shownItems()).toEqual([expect.stringContaining('amount')]))
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(value.value).toBe('amount'))
    expect(input.value).toBe('amount')
    expect(shownItems()).toEqual([])
  })
})
