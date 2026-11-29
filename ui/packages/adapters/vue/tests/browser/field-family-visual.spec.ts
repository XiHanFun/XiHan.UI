import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { tokenLength } from './design-token'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

// 字段族七家都已接入 Field Chrome 家族配方：静息即描边式（字段淡底、border-control 描边、无阴影），
// 视觉盒由 chrome 节点上的 data-xh-field-chrome / data-xh-field-size 画，这里的静态夹具照连接层的投影写。
// field 的 control 就是作者的原生 input，它自身就是 chrome 节点。
const FAMILIES = ['field', 'text-field', 'number-field', 'date-field', 'date-picker', 'time-field', 'time-picker'] as const

type Family = typeof FAMILIES[number]

let host: HTMLElement | null = null

function markup(): string {
  return `
    <section data-family="field">
      <input data-scope="field" class="xh-scope-field" data-part="control" data-xh-field-chrome data-xh-field-size="md" data-variant="outline" />
    </section>
    <section data-family="text-field">
      <div data-scope="text-field" class="xh-scope-text-field" data-part="root">
        <div data-scope="text-field" class="xh-scope-text-field" data-part="control" data-xh-field-chrome data-xh-field-size="md">
          <input data-scope="text-field" class="xh-scope-text-field" data-part="input" data-xh-field-input data-xh-field-layout="single-line" />
        </div>
      </div>
    </section>
    <section data-family="number-field">
      <div data-scope="number-field" class="xh-scope-number-field" data-part="root">
        <div data-scope="number-field" class="xh-scope-number-field" data-part="control" data-xh-field-chrome data-xh-field-size="md">
          <button data-scope="number-field" class="xh-scope-number-field" data-part="decrement-trigger" data-xh-glyph=""></button>
          <input data-scope="number-field" class="xh-scope-number-field" data-part="input" />
          <button data-scope="number-field" class="xh-scope-number-field" data-part="increment-trigger" data-xh-glyph=""></button>
        </div>
      </div>
    </section>
    <section data-family="date-field">
      <div data-scope="date-field" class="xh-scope-date-field" data-part="root">
        <div data-scope="date-field" class="xh-scope-date-field" data-part="control" data-xh-field-chrome data-xh-field-size="md">
          <div data-scope="date-field" class="xh-scope-date-field" data-part="segment-group">
            <span data-scope="date-field" class="xh-scope-date-field" data-part="segment" tabindex="0"></span>
          </div>
        </div>
      </div>
    </section>
    <section data-family="date-picker">
      <div data-scope="date-picker" class="xh-scope-date-picker" data-part="root">
        <div data-scope="date-picker" class="xh-scope-date-picker" data-part="control" data-xh-field-chrome data-xh-field-size="md">
          <div data-scope="date-picker" class="xh-scope-date-picker" data-part="segment-group">
            <span data-scope="date-field" class="xh-scope-date-field" data-part="segment" tabindex="0"></span>
          </div>
          <button data-scope="date-picker" class="xh-scope-date-picker" data-part="trigger" data-xh-glyph=""></button>
        </div>
      </div>
    </section>
    <section data-family="time-field">
      <div data-scope="time-field" class="xh-scope-time-field" data-part="root">
        <div data-scope="time-field" class="xh-scope-time-field" data-part="control" data-xh-field-chrome data-xh-field-size="md">
          <div data-scope="time-field" class="xh-scope-time-field" data-part="segment-group">
            <span data-scope="time-field" class="xh-scope-time-field" data-part="segment" tabindex="0"></span>
          </div>
        </div>
      </div>
    </section>
    <section data-family="time-picker">
      <div data-scope="time-picker" class="xh-scope-time-picker" data-part="root">
        <div data-scope="time-picker" class="xh-scope-time-picker" data-part="control" data-xh-field-chrome data-xh-field-size="md">
          <div data-scope="time-picker" class="xh-scope-time-picker" data-part="segment-group">
            <span data-scope="time-picker" class="xh-scope-time-picker" data-part="segment" tabindex="0"></span>
          </div>
          <button data-scope="time-picker" class="xh-scope-time-picker" data-part="trigger" data-xh-glyph=""></button>
        </div>
      </div>
    </section>
  `
}

function mount(): void {
  host = document.createElement('div')
  host.innerHTML = markup()
  document.body.append(host)
}

function control(family: Family): HTMLElement {
  const element = host?.querySelector<HTMLElement>(`[data-family='${family}'] [data-part='control']`)
  if (!element)
    throw new Error(`缺少 ${family} 的 control`)
  return element
}

function focusTarget(family: Family): HTMLElement {
  if (family === 'field')
    return control(family)
  const element = control(family).querySelector<HTMLElement>('input, [tabindex="0"]')
  if (!element)
    throw new Error(`缺少 ${family} 的焦点目标`)
  return element
}

function exterior(element: HTMLElement): Record<string, string | number> {
  const style = getComputedStyle(element)
  return {
    height: element.getBoundingClientRect().height,
    radius: style.borderTopLeftRadius,
    background: style.backgroundColor,
    borderColor: style.borderTopColor,
    borderWidth: style.borderTopWidth,
    shadow: style.boxShadow,
  }
}

// 用探针把令牌表达式解成与 control 同一格式的计算色，避免在测试里写死颜色散值。
function resolveColor(expression: string): string {
  const probe = document.createElement('div')
  probe.style.backgroundColor = expression
  host!.append(probe)
  const value = getComputedStyle(probe).backgroundColor
  probe.remove()
  return value
}

/**
 * 等换面过渡播完：先等一拍让过渡起来，再等元素上还在跑的动画结束。
 * 只靠固定时长不够：CI 负载重时会量到过渡中途的颜色（oklab 记法的中间值）。
 */
async function settle(el?: Element): Promise<void> {
  await new Promise<void>(resolve => setTimeout(resolve, 180))
  if (el)
    await Promise.allSettled(el.getAnimations().map(animation => animation.finished))
}

afterEach(async () => {
  host?.remove()
  host = null
  await userEvent.hover(document.querySelector<HTMLElement>('[data-test-park-pointer]')!)
})

describe('字段族默认视觉盒', () => {
  it('七个字段在常态下使用同一高度、圆角与描边宽度', () => {
    mount()
    for (const family of FAMILIES) {
      const value = exterior(control(family))
      expect(value.height, family).toBe(tokenLength('--xh-control-h-md'))
      expect(value.radius, family).toBe(`${tokenLength('--xh-shape-control')}px`)
      expect(value.borderWidth, family).toBe('1px')
    }
  })

  it('七个字段静息为描边式：字段淡底、border-control 描边（与装饰边 border-default 同色）、无阴影', () => {
    mount()
    for (const family of FAMILIES) {
      const value = exterior(control(family))
      expect(value.background, family).toBe(resolveColor('var(--xh-bg-field)'))
      expect(value.borderColor, family).toBe(resolveColor('var(--xh-border-control)'))
      expect(value.borderColor, family).toBe(resolveColor('var(--xh-border-default)'))
      expect(value.shadow, family).toBe('none')
    }
  })

  it('七个字段悬停描边升 border-strong、底不变，仍无阴影', async () => {
    mount()
    for (const family of FAMILIES) {
      await userEvent.hover(control(family))
      await settle(control(family))
      const value = exterior(control(family))
      expect(value.background, family).toBe(resolveColor('var(--xh-bg-field)'))
      expect(value.borderColor, family).toBe(resolveColor('var(--xh-border-strong)'))
      expect(value.shadow, family).toBe('none')
    }
  })

  it('七个字段聚焦时由同一外壳换聚焦描边，不画焦点环', async () => {
    mount()
    const states: Array<Record<string, string>> = []
    const animated: boolean[] = []
    for (const family of FAMILIES) {
      focusTarget(family).focus()
      animated.push(control(family).getAnimations().some(animation => animation.playState === 'running'))
      await settle(control(family))
      const style = getComputedStyle(control(family))
      // 焦点由描边换色与底色差标出：两样都在过渡清单里，换面照常淡变
      expect(style.transitionProperty).toContain('border-color')
      expect(style.transitionProperty).toContain('background-color')
      states.push({
        borderColor: style.borderTopColor,
        outlineColor: style.outlineColor,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      })
    }
    expect(animated.every(Boolean)).toBe(true)
    expect(states[0]?.borderColor).toBe(resolveColor('var(--xh-border-control-focus)'))
    expect(states[0]?.outlineStyle).toBe('none')
    for (const state of states.slice(1))
      expect(state).toEqual(states[0])
  })
})
