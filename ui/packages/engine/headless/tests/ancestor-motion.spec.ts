// @vitest-environment jsdom
//
// 跟着祖先的动画走：祖先链（含影子根与插槽）上有会播完的动画时逐帧回调，播完收尾一次；
// 无限循环的、暂停的、跟滚动走的不跟。jsdom 没有 Web Animations，动画用假对象顶上。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { followAncestorMotion } from '../src/shared/dom/ancestor-motion'

interface FakeAnimation { playState: AnimationPlayState, effect: { getComputedTiming: () => { endTime: unknown } } }

function motion(endTime: unknown = 300, playState: AnimationPlayState = 'running'): FakeAnimation {
  return { playState, effect: { getComputedTiming: () => ({ endTime }) } }
}

/** 让节点报出这些动画。 */
function animate(el: Element, ...animations: FakeAnimation[]): void {
  el.getAnimations = vi.fn(() => animations as unknown as Animation[])
}

async function frame(): Promise<void> {
  await new Promise(resolve => requestAnimationFrame(resolve))
}

function follow(...nodes: (Element | null)[]) {
  const onFrame = vi.fn()
  const onSettled = vi.fn()
  return { onFrame, onSettled, stop: followAncestorMotion(nodes, onFrame, onSettled) }
}

/** 容器里两个并排的节点。 */
function scene(): { outer: HTMLElement, a: HTMLElement, b: HTMLElement } {
  const outer = document.createElement('div')
  const a = document.createElement('div')
  const b = document.createElement('div')
  outer.append(a, b)
  document.body.append(outer)
  return { outer, a, b }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('followAncestorMotion', () => {
  it('祖先的动画没播完时逐帧回调，播完的那一帧只收尾一次，之后不再排帧', async () => {
    const { outer, a } = scene()
    const sheet = motion()
    animate(outer, sheet)
    const { onFrame, onSettled } = follow(a)
    await frame()
    await frame()
    expect(onFrame).toHaveBeenCalledTimes(2)
    expect(onSettled).not.toHaveBeenCalled()
    sheet.playState = 'finished'
    await frame()
    await frame()
    expect(onFrame).toHaveBeenCalledTimes(2)
    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  it('几段动画长短不一：等最后一段播完才收尾；两个节点共有的祖先只看一次', async () => {
    const { outer, a, b } = scene()
    const [long, short] = [motion(), motion()]
    animate(outer, long)
    animate(b, short)
    const { onSettled } = follow(a, b)
    expect(outer.getAnimations).toHaveBeenCalledTimes(1)
    short.playState = 'finished'
    await frame()
    expect(onSettled).not.toHaveBeenCalled()
    long.playState = 'idle'
    await frame()
    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  it('没有会播完的动画就不跟：无限循环、暂停、已播完、时长不是数字，以及没有节点', async () => {
    const { outer, a } = scene()
    animate(outer, motion(Infinity), motion(300, 'paused'), motion(300, 'finished'), motion({ value: 100, unit: 'percent' }))
    for (const { onFrame, onSettled } of [follow(a), follow(null)]) {
      await frame()
      await frame()
      expect(onFrame).not.toHaveBeenCalled()
      expect(onSettled).not.toHaveBeenCalled()
    }
  })

  it('节点住在影子根里或插在插槽里，也认得到宿主与插槽外那一层容器的动画', async () => {
    const host = document.createElement('div')
    const slotted = document.createElement('div')
    host.append(slotted)
    document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    shadow.innerHTML = '<div class="drawer"><slot></slot></div><p></p>'
    animate(shadow.querySelector('.drawer')!, motion())
    const inSlot = follow(slotted)
    await frame()
    expect(inSlot.onFrame).toHaveBeenCalledTimes(1)
    inSlot.stop()
    animate(host, motion())
    const inShadow = follow(shadow.querySelector('p'))
    await frame()
    expect(inShadow.onFrame).toHaveBeenCalledTimes(1)
    inShadow.stop()
  })

  it('撤销后不再回调，在回调里撤销也一样', async () => {
    const { outer, a } = scene()
    animate(outer, motion())
    const early = follow(a)
    early.stop()
    const inside = follow(a)
    inside.onFrame.mockImplementation(() => inside.stop())
    await frame()
    await frame()
    await frame()
    expect(early.onFrame).not.toHaveBeenCalled()
    expect(inside.onFrame).toHaveBeenCalledTimes(1)
    expect(inside.onSettled).not.toHaveBeenCalled()
  })
})
