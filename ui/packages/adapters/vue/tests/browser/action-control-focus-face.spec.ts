// 键盘聚焦只加环、不换面：形态矩阵里每一种形态的聚焦面都与静息面相同，皮肤因此常只给静息态的面、字与边。
// 聚焦那一态没给时沿用静息态，不跳回形态缺省——否则次级字色的返回钮、清空钮一聚焦就变深，打开中的触发器一聚焦就丢了打开面。
import type { App, VNode } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, h } from 'vue'
import {
  XhAlertCloseTrigger,
  XhAlertContent,
  XhAlertRoot,
  XhAlertTitle,
  XhPageHeaderBackTrigger,
  XhPageHeaderRoot,
  XhPageHeaderTitle,
} from '../../src'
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

function mount(render: () => VNode): void {
  host = document.createElement('div')
  // 换面走 micro 过渡：断言的是稳定态，不是过渡中间帧
  host.style.setProperty('--xh-motion-duration-micro', '0ms')
  document.body.append(host)
  app = createApp({ setup: () => render })
  app.mount(host)
}

/** 在宿主的主题下把令牌解析成与 getComputedStyle 同格式的颜色，断言不写死色值。 */
function resolveColor(token: string): string {
  const probe = document.createElement('span')
  probe.style.color = `var(${token})`
  host!.append(probe)
  const value = getComputedStyle(probe).color
  probe.remove()
  return value
}

function face(el: HTMLElement): { bg: string, fg: string, border: string } {
  const style = getComputedStyle(el)
  return { bg: style.backgroundColor, fg: style.color, border: style.borderTopColor }
}

describe('action Control 键盘聚焦沿用静息面', () => {
  it('皮肤只给静息态的面、字与边时，聚焦后三项都不变', async () => {
    mount(() => h('div', null, [
      h('button', {
        'type': 'button',
        'data-xh-action-control': '',
        'data-xh-action-profile': 'text',
        'data-xh-action-size': 'md',
        'data-xh-action-variant': 'outline',
        'data-xh-action-display': 'always',
        'style': {
          '--xh-action-bg-rest': 'rgb(1, 2, 3)',
          '--xh-action-fg-rest': 'rgb(4, 5, 6)',
          '--xh-action-border-rest': 'rgb(7, 8, 9)',
        },
      }, 'Action'),
    ]))
    const action = host!.querySelector<HTMLButtonElement>('[data-xh-action-control]')!
    expect(face(action)).toEqual({ bg: 'rgb(1, 2, 3)', fg: 'rgb(4, 5, 6)', border: 'rgb(7, 8, 9)' })
    await userEvent.tab()
    expect(action.matches(':focus-visible')).toBe(true)
    expect(face(action)).toEqual({ bg: 'rgb(1, 2, 3)', fg: 'rgb(4, 5, 6)', border: 'rgb(7, 8, 9)' })
  })

  it('聚焦那一态写了自己的值就用它', async () => {
    mount(() => h('div', null, [
      h('button', {
        'type': 'button',
        'data-xh-action-control': '',
        'data-xh-action-profile': 'text',
        'data-xh-action-size': 'md',
        'data-xh-action-display': 'always',
        'style': {
          '--xh-action-fg-rest': 'rgb(4, 5, 6)',
          '--xh-action-fg-focus-visible': 'rgb(10, 11, 12)',
        },
      }, 'Action'),
    ]))
    const action = host!.querySelector<HTMLButtonElement>('[data-xh-action-control]')!
    await userEvent.tab()
    expect(action.matches(':focus-visible')).toBe(true)
    expect(getComputedStyle(action).color).toBe('rgb(10, 11, 12)')
  })

  it('页头返回钮静息是次级字色，键盘聚焦后不变深', async () => {
    mount(() => h(XhPageHeaderRoot, null, () => [
      h(XhPageHeaderBackTrigger, { 'aria-label': '返回' }),
      h(XhPageHeaderTitle, null, () => '订单详情'),
    ]))
    const back = host!.querySelector<HTMLButtonElement>('[data-scope="page-header"][data-part="back-trigger"]')!
    const rest = face(back)
    expect(rest.fg).toBe(resolveColor('--xh-fg-muted'))
    await userEvent.tab()
    expect(back.matches(':focus-visible')).toBe(true)
    expect(face(back)).toEqual(rest)
  })

  // 登记的例外：面板内关闭钮的聚焦 = 透明底 + 悬停字色，皮肤显式写出这一态，与 Dialog、Drawer、Popover 同一种写法
  it('alert 关闭钮键盘聚焦取悬停字色、底仍透明', async () => {
    mount(() => h(XhAlertRoot, { closable: true, tone: 'info' }, () => [
      h(XhAlertContent, null, () => h(XhAlertTitle, null, () => '已保存')),
      h(XhAlertCloseTrigger),
    ]))
    const close = host!.querySelector<HTMLButtonElement>('[data-scope="alert"][data-part="close-trigger"]')!
    const rest = face(close)
    expect(rest.fg).toBe(resolveColor('--xh-fg-muted'))
    await userEvent.tab()
    expect(close.matches(':focus-visible')).toBe(true)
    expect(face(close)).toEqual({ ...rest, fg: resolveColor('--xh-fg-default') })
  })
})
