// 套着提示的按钮禁用后要有禁用的样子：与旁边不套提示的同一颗按钮逐项比计算样式（React）。
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { XhButton, XhTooltipContent, XhTooltipPositioner, XhTooltipRoot, XhTooltipTrigger } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

let root: Root | null = null
let host: HTMLElement | null = null

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false))
afterEach(() => {
  flushSync(() => root?.unmount())
  root = null
  host?.remove()
  host = null
  vi.unstubAllGlobals()
})

/** 三颗同形态的按钮：禁用、套着提示的禁用、套着提示的可用。 */
function mount(variant: 'ghost' | 'solid'): void {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  const tipped = (name: string, disabled: boolean): ReactNode => (
    <XhTooltipRoot>
      <XhTooltipTrigger asChild>
        <XhButton variant={variant} disabled={disabled} data-test={name}>查询</XhButton>
      </XhTooltipTrigger>
      <XhTooltipPositioner><XhTooltipContent>按条件查询</XhTooltipContent></XhTooltipPositioner>
    </XhTooltipRoot>
  )
  flushSync(() => root!.render(
    <>
      <XhButton variant={variant} disabled data-test="plain">查询</XhButton>
      {tipped('tipped', true)}
      {tipped('enabled', false)}
    </>,
  ))
}

/** 禁用会改动的几项计算样式。 */
function look(name: string): string {
  const { color, backgroundColor, opacity, cursor } = getComputedStyle(host!.querySelector(`[data-test="${name}"]`)!)
  return [color, backgroundColor, opacity, cursor].join(' | ')
}

describe('react 提示：套着提示的禁用按钮', () => {
  it.each(['ghost', 'solid'] as const)('%s 形态与不套提示时一个样，与可用的不同', async (variant) => {
    mount(variant)
    await expect.poll(() => look('tipped')).toBe(look('plain'))
    expect(look('tipped')).not.toBe(look('enabled'))
  })
})
