// 套着提示的按钮只看自己禁没禁用：与旁边不套提示的同一颗按钮逐项比计算样式。
import type { App } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { XhButton, XhTooltipContent, XhTooltipPositioner, XhTooltipRoot, XhTooltipTrigger } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  app = null
  host?.remove()
  host = null
})

/** 同形态的几颗按钮：不套提示的禁用与可用、套着提示的禁用与可用、提示被关掉的可用。 */
async function mount(variant: 'ghost' | 'solid'): Promise<void> {
  host = document.createElement('div')
  document.body.append(host)
  const tipped = (name: string, disabled: boolean, off = false) => h(XhTooltipRoot, { disabled: off }, () => [
    h(XhTooltipTrigger, { asChild: true }, () => h(XhButton, { variant, disabled, 'data-test': name }, () => '查询')),
    h(XhTooltipPositioner, null, () => h(XhTooltipContent, () => '按条件查询')),
  ])
  app = createApp({
    render: () => [
      h(XhButton, { variant, 'disabled': true, 'data-test': 'plain' }, () => '查询'),
      h(XhButton, { variant, 'data-test': 'plain-enabled' }, () => '查询'),
      tipped('tipped', true),
      tipped('enabled', false),
      tipped('tip-off', false, true),
    ],
  })
  app.mount(host)
  await nextTick()
}

/** 禁用会改动的几项计算样式。 */
function look(name: string): string {
  const { color, backgroundColor, opacity, cursor } = getComputedStyle(host!.querySelector(`[data-test="${name}"]`)!)
  return [color, backgroundColor, opacity, cursor].join(' | ')
}

describe('vue 提示：套着提示的禁用按钮', () => {
  it.each(['ghost', 'solid'] as const)('%s 形态与不套提示时一个样，与可用的不同', async (variant) => {
    await mount(variant)
    await expect.poll(() => look('tipped')).toBe(look('plain'))
    expect(look('tipped')).not.toBe(look('enabled'))
  })

  it.each(['ghost', 'solid'] as const)('%s 形态只关掉提示时按钮照常是可用的样子', async (variant) => {
    await mount(variant)
    await expect.poll(() => look('tip-off')).toBe(look('plain-enabled'))
  })
})
