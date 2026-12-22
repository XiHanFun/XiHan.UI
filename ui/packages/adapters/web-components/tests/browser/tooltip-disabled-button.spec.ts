// 套着提示的按钮只看自己禁没禁用：与旁边不套提示的同一颗按钮逐项比计算样式（Web Components）。
import { afterEach, describe, expect, it } from 'vitest'
import { defineXhElements } from '../../src/define'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

defineXhElements()

let host: HTMLElement | null = null

afterEach(() => {
  host?.remove()
  host = null
})

/** 同形态的几颗按钮：不套提示的禁用与可用、套着提示的禁用与可用、提示被关掉的可用。 */
function mount(variant: 'ghost' | 'solid'): void {
  const tipped = (name: string, disabled: string, off = ''): string => `
    <xh-tooltip ${off}>
      <xh-button data-xh-part="trigger" variant="${variant}" ${disabled}>
        <button data-xh-part="root" data-test="${name}">查询</button>
      </xh-button>
      <div data-xh-part="positioner"><div data-xh-part="content">按条件查询</div></div>
    </xh-tooltip>`
  host = document.createElement('div')
  host.innerHTML = `
    <xh-button variant="${variant}" disabled><button data-xh-part="root" data-test="plain">查询</button></xh-button>
    <xh-button variant="${variant}"><button data-xh-part="root" data-test="plain-enabled">查询</button></xh-button>
    ${tipped('tipped', 'disabled')}
    ${tipped('enabled', '')}
    ${tipped('tip-off', '', 'disabled')}`
  document.body.append(host)
}

function button(name: string): HTMLElement {
  return host!.querySelector<HTMLElement>(`[data-test="${name}"]`)!
}

/** 禁用会改动的几项计算样式。 */
function look(name: string): string {
  const { color, backgroundColor, opacity, cursor } = getComputedStyle(button(name))
  return [color, backgroundColor, opacity, cursor].join(' | ')
}

describe('wc 提示：套着提示的禁用按钮', () => {
  it.each(['ghost', 'solid'] as const)('%s 形态与不套提示时一个样，与可用的不同', async (variant) => {
    mount(variant)
    // 提示的接线合进按钮之后再比，否则比的是还没合进去的样子
    await expect.poll(() => button('tipped').hasAttribute('data-state')).toBe(true)
    await expect.poll(() => button('enabled').hasAttribute('data-state')).toBe(true)
    await expect.poll(() => look('tipped')).toBe(look('plain'))
    expect(look('tipped')).not.toBe(look('enabled'))
  })

  it.each(['ghost', 'solid'] as const)('%s 形态只关掉提示时按钮照常是可用的样子', async (variant) => {
    mount(variant)
    await expect.poll(() => button('tip-off').hasAttribute('data-state')).toBe(true)
    await expect.poll(() => look('tip-off')).toBe(look('plain-enabled'))
  })
})
