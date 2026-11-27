// 面级披露（Accordion、Collapsible、Reasoning、ToolCall）标题栏里自绘的展开箭头是指示符，不是控件内图标：
// 与树、树选择的展开箭头同一把尺，按尺寸档取 --xh-control-indicator-sm / md / lg，随密度一起换档。
// --xh-<组件>-icon-size 只管作者放进来的图标，改它不该动箭头；要单独调箭头用 --xh-<组件>-indicator-size。
// 判据是伪元素的计算尺寸，jsdom 不算。
import { afterEach, describe, expect, it } from 'vitest'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

type Scope = 'accordion' | 'collapsible' | 'reasoning' | 'tool-call'
type Size = 'sm' | 'md' | 'lg'

function node(scope: Scope, part: string, tag: string, inner = '', extra = ''): string {
  return `<${tag} data-scope="${scope}" class="xh-scope-${scope}" data-part="${part}"${extra}>${inner}</${tag}>`
}

/** 各组件把箭头放在标题钮里的最小标记；箭头留空，由皮肤画兜底字形。 */
function markup(scope: Scope, size: Size): string {
  const indicator = node(scope, 'indicator', 'span', '', ' data-state="closed" data-instant')
  const trigger = node(scope, 'trigger', 'button', `${indicator}<span>标题</span>`, ' type="button"')
  const inner = scope === 'accordion'
    ? node(scope, 'item', 'div', node(scope, 'header', 'h3', trigger))
    : trigger
  return node(scope, 'root', 'div', inner, ` data-size="${size}"`)
}

let host: HTMLElement | null = null

afterEach(() => {
  host?.remove()
  host = null
  delete document.documentElement.dataset.density
})

function mount(scope: Scope, size: Size, style = ''): { root: HTMLElement, indicator: HTMLElement } {
  host = document.createElement('div')
  host.setAttribute('style', style)
  host.innerHTML = markup(scope, size)
  document.body.append(host)
  return {
    root: host.querySelector<HTMLElement>(`[data-scope='${scope}'][data-part='root']`)!,
    indicator: host.querySelector<HTMLElement>(`[data-scope='${scope}'][data-part='indicator']`)!,
  }
}

/** 一支长度令牌在节点上解析出来的像素值。 */
function px(on: HTMLElement, token: string): number {
  const probe = document.createElement('span')
  probe.style.inlineSize = `var(${token})`
  probe.style.display = 'block'
  on.append(probe)
  const value = Number.parseFloat(getComputedStyle(probe).inlineSize)
  probe.remove()
  return value
}

function glyph(indicator: HTMLElement): { width: number, height: number } {
  const style = getComputedStyle(indicator, '::before')
  return { width: Number.parseFloat(style.width), height: Number.parseFloat(style.height) }
}

describe.each(['accordion', 'collapsible', 'reasoning', 'tool-call'] as const)('%s 的展开箭头', (scope) => {
  describe.each(['comfortable', 'compact'] as const)('%s 密度', (density) => {
    it.each(['sm', 'md', 'lg'] as const)('%s 档取同档的指示符尺', (size) => {
      document.documentElement.dataset.density = density
      const { root, indicator } = mount(scope, size)
      const expected = px(root, `--xh-control-indicator-${size}`)
      expect(expected).toBeGreaterThan(0)
      expect(glyph(indicator)).toEqual({ width: expected, height: expected })
    })
  })

  it('改作者图标的尺不动箭头', () => {
    const { root, indicator } = mount(scope, 'md', `--xh-${scope}-icon-size: 30px`)
    expect(glyph(indicator).width).toBe(px(root, '--xh-control-indicator-md'))
  })

  it('--xh-<组件>-indicator-size 单独调箭头', () => {
    const { indicator } = mount(scope, 'md', `--xh-${scope}-indicator-size: 24px`)
    expect(glyph(indicator)).toEqual({ width: 24, height: 24 })
  })
})
