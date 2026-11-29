// 几处动效按角色取时长与曲线：
// - 占位到内容的交叉只动占位，占位层以 exit 淡出（Avatar 回退内容、Image 占位层与回退内容，与 Skeleton 同一做法）；
// - Citation 行内预览的展开与收起是 surface 级披露，两支同一条 disclosure 曲线；
// - CodeView 折叠的行当场落定，折叠箭头随内容取 nudge，两个方向同一档、同一条 disclosure 曲线；
//   NavigationMenu 面板里的子级也当场落定，分支箭头同一做法；
// - Table 的详情行按实测高度补间，展开箭头与它同时长（expand / collapse）、同一条 disclosure 曲线。
// 判据是计算样式里的 animation / transition 时长与曲线，jsdom 不算。
import { afterEach, describe, expect, it } from 'vitest'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

let host: HTMLElement | null = null

afterEach(() => {
  host?.remove()
  host = null
})

function mount(html: string): HTMLElement {
  host = document.createElement('div')
  host.innerHTML = html
  document.body.append(host)
  return host
}

/** 一支时长 / 曲线令牌在页面上解析出来的计算值。 */
function token(property: 'transition-duration' | 'transition-timing-function', name: string): string {
  const probe = document.createElement('span')
  probe.style.setProperty(property, `var(${name})`)
  document.body.append(probe)
  const out = getComputedStyle(probe).getPropertyValue(property)
  probe.remove()
  return out
}

function n(scope: string, part: string, extra = '', inner = ''): string {
  return `<div data-scope="${scope}" class="xh-scope-${scope}" data-part="${part}"${extra}>${inner}</div>`
}

describe('占位层淡出取 exit', () => {
  it.each([
    ['avatar 回退内容', n('avatar', 'root', ' data-state="loaded"', n('avatar', 'fallback', ' data-state="loaded"', '曦')), `[data-scope='avatar'][data-part='fallback']`],
    ['image 占位层', n('image', 'root', '', n('image', 'placeholder', ' data-state="loaded"')), `[data-scope='image'][data-part='placeholder']`],
    ['image 回退内容', n('image', 'root', '', n('image', 'fallback', ' data-state="loaded"', '无图')), `[data-scope='image'][data-part='fallback']`],
  ])('%s', (_, html, selector) => {
    const style = getComputedStyle(mount(html).querySelector<HTMLElement>(selector)!)
    expect(style.animationName).toBe('xh-fade-out')
    expect(style.animationDuration).toBe(token('transition-duration', '--xh-motion-duration-exit'))
    expect(style.animationTimingFunction).toBe(token('transition-timing-function', '--xh-motion-ease-exit'))
  })
})

describe('citation 行内预览的披露', () => {
  it.each([['open', '--xh-motion-duration-expand'], ['closed', '--xh-motion-duration-collapse']] as const)('%s：disclosure 曲线', (state, duration) => {
    const root = mount(n('citation', 'preview', ` data-preview-mode="inline" data-state="${state}"`, '预览'))
    const style = getComputedStyle(root.querySelector<HTMLElement>(`[data-scope='citation'][data-part='preview']`)!)
    expect(style.animationDuration).toBe(token('transition-duration', duration))
    expect(style.animationTimingFunction).toBe(token('transition-timing-function', '--xh-motion-ease-disclosure'))
  })
})

describe('code-view 折叠箭头', () => {
  it.each(['open', 'closed'])('%s：nudge + disclosure', (state) => {
    const root = mount(`<button type="button" data-scope="code-view" class="xh-scope-code-view" data-part="line-fold-trigger" data-state="${state}"></button>`)
    const style = getComputedStyle(root.querySelector<HTMLElement>(`[data-part='line-fold-trigger']`)!, '::before')
    expect(style.transitionProperty).toBe('rotate')
    expect(style.transitionDuration).toBe(token('transition-duration', '--xh-motion-duration-nudge'))
    expect(style.transitionTimingFunction).toBe(token('transition-timing-function', '--xh-motion-ease-disclosure'))
  })
})

/** 过渡列表里 rotate 那一项的时长与曲线。 */
function rotateItem(style: CSSStyleDeclaration): { duration: string, ease: string } {
  const at = style.transitionProperty.split(',').map(s => s.trim()).indexOf('rotate')
  expect(at).toBeGreaterThanOrEqual(0)
  return {
    duration: style.transitionDuration.split(',')[at]!.trim(),
    ease: style.transitionTimingFunction.split(/,(?![^(]*\))/)[at]!.trim(),
  }
}

describe('table 展开箭头随详情行的高度补间转向', () => {
  it.each([['open', '--xh-motion-duration-expand'], ['closed', '--xh-motion-duration-collapse']] as const)('%s：与详情行同时长、同一条 disclosure 曲线', (state, duration) => {
    const root = mount(`<button type="button" data-scope="table" class="xh-scope-table" data-part="expand-trigger" data-xh-glyph="" data-state="${state}" data-xh-action-control="" data-xh-action-profile="icon" data-xh-action-variant="ghost" data-xh-action-display="always" data-xh-action-size="md"></button>`)
    const turn = rotateItem(getComputedStyle(root.querySelector<HTMLElement>(`[data-part='expand-trigger']`)!))
    expect(turn.duration).toBe(token('transition-duration', duration))
    expect(turn.ease).toBe(token('transition-timing-function', '--xh-motion-ease-disclosure'))
  })
})

describe('navigation-menu 面板里的分支箭头', () => {
  it.each(['open', 'closed'])('%s：子级当场落定，箭头取 nudge + disclosure', (state) => {
    const root = mount(n('navigation-menu', 'branch-indicator', ` data-state="${state}"`))
    const turn = rotateItem(getComputedStyle(root.querySelector<HTMLElement>(`[data-part='branch-indicator']`)!))
    expect(turn.duration).toBe(token('transition-duration', '--xh-motion-duration-nudge'))
    expect(turn.ease).toBe(token('transition-timing-function', '--xh-motion-ease-disclosure'))
  })
})
