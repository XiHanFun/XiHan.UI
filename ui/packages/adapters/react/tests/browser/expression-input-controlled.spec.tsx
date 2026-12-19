// 值受控（value + onValueChange）时打字照样弹出补全（React）：宿主晚一轮渲染才写回，补全要等写回后的值再算。
import type { ExpressionCompletion } from '@xihan-ui/core'
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { XhExpressionInputRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const FIELDS: ExpressionCompletion[] = [{ label: 'amount', kind: 'variable' }, { label: 'applicant', kind: 'variable' }]

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(() => {
  root?.unmount()
  host?.remove()
  root = null
  host = null
})

/** 把值存在自己状态里的宿主。 */
function Host(): ReactNode {
  const [value, setValue] = useState('')
  return <XhExpressionInputRoot label="公式" completions={FIELDS} value={value} onValueChange={details => setValue(details.value)} />
}

/** 此刻展开的补全条目；收起时为空。 */
function shownItems(): string[] {
  const content = document.querySelector(`[data-scope='expression-input'][data-part='content'][data-state='open']`)
  return [...content?.querySelectorAll(`[role='option']`) ?? []].map(item => item.textContent ?? '')
}

describe('值受控的表达式输入框（React）', () => {
  it('打字弹出补全并跟着筛，没有匹配就收起，回车插入高亮的一条', async () => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    root.render(<Host />)
    const input = await vi.waitFor(() => {
      const el = document.querySelector<HTMLInputElement>(`[data-scope='expression-input'][data-part='input']`)
      expect(el).not.toBeNull()
      return el!
    })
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
