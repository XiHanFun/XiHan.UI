// 气泡开在还在播进场动画的容器里（对话框刚弹出就打开里面的气泡）：容器只改 transform，
// 没有滚动、缩放与尺寸变化可听。气泡要跟着触发器走到动画播完，不能停在半路。
import type { App } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import { XhPopoverContent, XhPopoverPositioner, XhPopoverRoot, XhPopoverTrigger } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const OFFSET = 8

let app: App | null = null

afterEach(() => {
  app?.unmount()
  app = null
  document.body.innerHTML = ''
})

async function frames(count = 1): Promise<void> {
  await nextTick()
  for (let i = 0; i < count; i++)
    await new Promise(resolve => requestAnimationFrame(resolve))
}

/** 气泡相对触发器起始缘与下缘的位置 */
function gap(): { left: number, top: number } {
  const trigger = document.querySelector('[data-scope=\'popover\'][data-part=\'trigger\']')!.getBoundingClientRect()
  const positioner = document.querySelector('[data-scope=\'popover\'][data-part=\'positioner\']')!.getBoundingClientRect()
  return { left: positioner.left - trigger.left, top: positioner.top - trigger.bottom }
}

describe('popover 开在还在播进场动画的容器里', () => {
  // 起播后隔几毫秒再打开，落在动画的不同时刻
  for (const delay of [0, 7, 40]) {
    it(`起播 ${delay}ms 后打开：动画播完仍贴着触发器`, async () => {
      document.body.insertAdjacentHTML('beforeend', '<div id="popover-motion-sheet" style="position: fixed; inset: 0; padding: 24px"></div>')
      const sheet = document.getElementById('popover-motion-sheet')!
      const open = ref(false)
      app = createApp({
        render: () => h(XhPopoverRoot, { open: open.value, placement: 'bottom-start', offset: OFFSET }, () => [
          h(XhPopoverTrigger, null, () => '打开'),
          h(XhPopoverPositioner, null, () => h(XhPopoverContent, null, () => '内容')),
        ]),
      })
      app.mount(sheet)
      // 先开合一次：定位引擎与浮层按需块先加载好，下面量到的只剩动画的影响
      open.value = true
      await frames(3)
      open.value = false
      await frames(30)

      sheet.style.animation = 'xh-sheet-in 250ms linear'
      const [motion] = sheet.getAnimations()
      await new Promise(resolve => setTimeout(resolve, delay))
      open.value = true
      await frames(3)
      expect(motion!.playState).toBe('running')
      await motion!.finished
      await frames(30)

      expect(gap().left).toBeCloseTo(0, 0)
      expect(gap().top).toBeCloseTo(OFFSET, 0)
    })
  }
})
