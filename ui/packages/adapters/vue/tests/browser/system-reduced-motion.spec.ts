// 系统开了「减少动态效果」，应用没有写 data-motion，只在 <html> 上写了密度：弹窗与抽屉仍要减弱。
//
// 视觉桥把 <html> 上的密度属性复制到浮层壳上，壳因此自成一个密度边界。动效令牌若跟着密度基线
// 在边界上重新声明，减弱档写在文档根上的取值就被盖回完整档，整块浮层照样位移与缩放。
// 判据取动画首帧的计算样式与动画时长；系统设置经 Playwright 的 emulateMedia 切换。
import type { App, Component } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { commands } from 'vitest/browser'
import { createApp, h, nextTick, ref } from 'vue'
import { XhDialogContent, XhDialogRoot, XhDialogTitle, XhDrawerContent, XhDrawerRoot, XhDrawerTitle } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

type Scope = 'dialog' | 'drawer'
type Density = 'comfortable' | 'compact' | null

let app: App | undefined
let areas: HTMLElement[] = []

beforeEach(async () => {
  await commands.emulateReducedMotion('reduce')
})

afterEach(async () => {
  app?.unmount()
  app = undefined
  for (const area of areas) area.remove()
  areas = []
  delete document.documentElement.dataset.density
  delete document.documentElement.dataset.motion
  document.body.innerHTML = ''
  await commands.emulateReducedMotion(null)
})

/** 挂一个收起的弹窗或抽屉再打开，返回面板；挂载时就开着的那一段属于首帧，不播进场，量不到东西。 */
async function openOverlay(scope: Scope): Promise<HTMLElement> {
  const components: [Component, Component, Component] = scope === 'dialog'
    ? [XhDialogRoot, XhDialogContent, XhDialogTitle]
    : [XhDrawerRoot, XhDrawerContent, XhDrawerTitle]
  const [Root, Content, Title] = components
  const open = ref(false)
  const host = document.createElement('div')
  document.body.append(host)
  app = createApp({
    setup: () => () => h(Root, { open: open.value }, () => h(Content, null, () => [h(Title, null, () => '标题')])),
  })
  app.mount(host)
  await nextTick()
  open.value = true
  const find = (): HTMLElement | null => document.querySelector(`[data-scope='${scope}'][data-part='content'][data-state='open']`)
  await expect.poll(find).not.toBeNull()
  return find()!
}

/** 进场第一帧里面板的位移与缩放，以及各段动画的时长。 */
function firstFrame(content: HTMLElement): { translate: string[], scale: string[], durations: Record<string, number> } {
  const animations = content.getAnimations().filter((one): one is CSSAnimation => one instanceof CSSAnimation)
  const durations = Object.fromEntries(animations.map(one => [one.animationName, Number(one.effect!.getComputedTiming().duration)]))
  // 起始关键帧上的取值已经把 var() 代换成当前元素解析到的令牌
  const starts = animations.map(one => (one.effect as KeyframeEffect).getKeyframes()[0]!)
  return {
    translate: starts.map(frame => frame.translate).filter((value): value is string => typeof value === 'string'),
    scale: starts.map(frame => frame.scale).filter((value): value is string => typeof value === 'string'),
    durations,
  }
}

/** 位移值里每一个长度都是 0。 */
function still(translate: string): boolean {
  return (translate.match(/-?[\d.]+(?=px|%|\b)/g) ?? []).every(value => Number(value) === 0)
}

describe.each<Scope>(['dialog', 'drawer'])('系统减少动态效果：%s', (scope) => {
  it.each<Density>([null, 'comfortable', 'compact'])('<html> 的密度是 %s 时，面板进场不位移也不缩放', async (density) => {
    if (density)
      document.documentElement.dataset.density = density
    const content = await openOverlay(scope)
    const { translate, scale, durations } = firstFrame(content)
    expect(Object.keys(durations).length).toBeGreaterThan(0)
    expect(translate.length).toBeGreaterThan(0)
    expect(translate.filter(value => !still(value))).toEqual([])
    expect(scale.filter(value => Number(value) !== 1)).toEqual([])
    // 面板里的组件读到的也是减弱档
    const style = getComputedStyle(content)
    expect(style.getPropertyValue('--xh-motion-duration-move').trim()).toBe('1ms')
    expect(style.getPropertyValue('--xh-motion-distance-md').trim()).toBe('0px')
  })

  it('应用写了 data-motion="default"：浮层里照常播完整动效', async () => {
    document.documentElement.dataset.density = 'comfortable'
    document.documentElement.dataset.motion = 'default'
    const content = await openOverlay(scope)
    const { translate } = firstFrame(content)
    expect(translate.some(value => !still(value))).toBe(true)
    expect(getComputedStyle(content).getPropertyValue('--xh-motion-duration-move').trim()).not.toBe('1ms')
  })
})

describe('页内的密度区域不改写外层的动效档', () => {
  /** 外层带动效属性（可不写）、里层带密度属性，返回里层解析到的几何类时长。 */
  function moveDuration(motion: 'default' | 'reduce' | null, density: 'comfortable' | 'compact'): string {
    const outer = document.createElement('div')
    if (motion)
      outer.dataset.motion = motion
    const inner = document.createElement('div')
    inner.dataset.density = density
    outer.append(inner)
    document.body.append(outer)
    areas.push(outer)
    return getComputedStyle(inner).getPropertyValue('--xh-motion-duration-move').trim()
  }

  it.each(['comfortable', 'compact'] as const)('%s 区域跟随系统设置与外层的 data-motion', async (density) => {
    expect(moveDuration(null, density)).toBe('1ms')
    const full = moveDuration('default', density)
    expect(full).not.toBe('1ms')
    // 系统没有要求减弱：外层写的 reduce 仍然穿过密度区域
    await commands.emulateReducedMotion('no-preference')
    expect(moveDuration('reduce', density)).toBe('1ms')
    expect(moveDuration(null, density)).toBe(full)
  })
})
