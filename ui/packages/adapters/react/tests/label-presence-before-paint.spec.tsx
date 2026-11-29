// @vitest-environment jsdom
// label 这类可选部件的在场登记要赶在浏览器绘制之前：flushSync 同步提交时 layout effect 当场跑完、
// 它排的重渲也当场提交，而 passive effect（useEffect）要等之后才跑。提交一返回就去看，
// 组上已经接好 aria-labelledby，客户端第一次画出来就带着名字。
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { XhCheckboxGroupItem, XhCheckboxGroupLabel, XhCheckboxGroupRoot, XhTableCaption, XhTableRoot } from '../src'

let host: HTMLElement | null = null
let unmount: (() => void) | null = null

afterEach(() => {
  unmount?.()
  unmount = null
  host?.remove()
  host = null
})

function paint(node: React.ReactNode): HTMLElement {
  host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  // 不包 act：act 会把 passive effect 一并冲掉，就看不出登记落在哪一拍
  flushSync(() => root.render(node))
  unmount = () => flushSync(() => root.unmount())
  return host
}

describe('可选部件的在场登记赶在绘制之前', () => {
  it('复选组的 label：提交一返回组就指向它', () => {
    const el = paint(
      <XhCheckboxGroupRoot>
        <XhCheckboxGroupLabel>通知方式</XhCheckboxGroupLabel>
        <XhCheckboxGroupItem value="mail">邮件</XhCheckboxGroupItem>
      </XhCheckboxGroupRoot>,
    )
    const group = el.querySelector('[role="group"]')!
    const label = el.querySelector('[data-part="label"]')!
    expect(group.getAttribute('aria-labelledby')).toBe(label.id)
  })

  it('表格的标题：提交一返回表格就指向它', () => {
    const el = paint(
      <XhTableRoot>
        <XhTableCaption>本月账单</XhTableCaption>
      </XhTableRoot>,
    )
    const caption = el.querySelector('[data-part="caption"]')!
    expect(el.querySelector(`[aria-labelledby="${caption.id}"]`)).not.toBeNull()
  })
})
