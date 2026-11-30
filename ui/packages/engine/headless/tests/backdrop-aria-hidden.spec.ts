// @vitest-environment jsdom
// 遮罩是纯装饰：读屏该念的是面板，遮罩本身从一开始就对辅助技术隐藏。
//
// 只靠模态层的 hideOutside 把它藏起不够：那一步在浮层按需块就绪、层登记之后才发生，
// 之前的那几帧遮罩已经在可及树里，而且各框架冲刷的时机不同，三端拍到的属性就不一样。
import type { Service } from '@xihan-ui/core'
import { createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { describe, expect, it } from 'vitest'
import { commandMachine, connectCommand, connectDialog, connectDrawer, connectImageViewer, connectTour, dialogMachine, drawerMachine, imageViewerMachine, tourMachine } from '../src'

function start<S extends Service<any>>(machine: unknown, props: Record<string, unknown>): S {
  const runtime = createVanillaRuntime()
  const service = createService(machine as never, { props: () => props, runtime }) as unknown as S
  runtime.start()
  return service
}

const CASES: [string, () => Record<string, unknown>][] = [
  ['dialog', () => connectDialog(start(dialogMachine, { defaultOpen: true }), normalizeProps).getBackdropProps() as Record<string, unknown>],
  ['drawer', () => connectDrawer(start(drawerMachine, { defaultOpen: true }), normalizeProps).getBackdropProps() as Record<string, unknown>],
  ['command', () => connectCommand(start(commandMachine, { defaultOpen: true }), normalizeProps).getBackdropProps() as Record<string, unknown>],
  ['image-viewer', () => connectImageViewer(start(imageViewerMachine, { defaultOpen: true, items: [{ src: 'a.png' }] }), normalizeProps).getBackdropProps() as Record<string, unknown>],
  ['tour', () => connectTour(start(tourMachine, { defaultOpen: true, steps: [{ title: 'a' }] }), normalizeProps).getBackdropProps() as Record<string, unknown>],
]

describe('遮罩对读屏隐藏', () => {
  for (const [name, backdrop] of CASES) {
    it(`${name} 的遮罩自己带 aria-hidden`, () => {
      expect(backdrop()['aria-hidden']).toBe(true)
    })
  }
})
