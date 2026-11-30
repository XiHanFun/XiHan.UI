// PinInput 的格子在机器启动之前就拿到焦点。
//
// Vue 里父组件 flush: 'post' 的侦听若由同一次改动触发，排在 post 队列里新挂子组件的 onMounted 前面：
// 作者在这种侦听里聚焦刚渲出的格子（异步取回数据后 v-if 渲出字段，再聚焦第一格）时，格子已经在文档里、
// 可以聚焦，PinInput 的机器却要等随后的 onMounted 才启动。焦点得落得上，机器启动后也得认领它：
// 当前格标记落上、越过第一个空格的落点按序收回。生产与开发两档都跑：派早了的事件在生产只进诊断通道、
// 在开发会抛出来，两档的表现不同，都不许出错。
import type { DiagnosticRecord } from '@xihan-ui/core'
import type { App, Ref } from 'vue'
import { DIAGNOSTIC_CODES, getDiagnostics, onDiagnostic, setDiagnosticsDedupe, setDiagnosticsLevel } from '@xihan-ui/core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { computed, createApp, defineComponent, h, nextTick, ref, watch } from 'vue'
import {
  XhDialogContent,
  XhDialogRoot,
  XhFieldControl,
  XhFieldLabel,
  XhFieldRoot,
  XhPinInputInput,
  XhPinInputRoot,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const LENGTH = 6
const cellSelector = (index: number): string => `[data-scope='pin-input'][data-part='input'][data-index='${index}']`

let app: App | null = null
let host: HTMLElement | null = null
let stopDiagnostics: (() => void) | null = null
let stopFocusIn: (() => void) | null = null
let restoreDiagnostics: (() => void) | null = null
let machineErrors: DiagnosticRecord[] = []
let thrown: unknown[] = []
let focusInTargets: EventTarget[] = []

function cell(index: number): HTMLInputElement {
  const element = document.querySelector<HTMLInputElement>(cellSelector(index))
  if (!element)
    throw new Error(`找不到第 ${index} 格`)
  return element
}

/** 整组格子；作者的行容器带 ref，聚焦时从它里面找格子。 */
function pinInput(value: Ref<string[]>, row: Ref<HTMLElement | null>) {
  return h(XhPinInputRoot, {
    'otp': true,
    'length': LENGTH,
    'aria-label': '验证码',
    'value': value.value,
    'onUpdate:value': (next: string[]) => {
      value.value = next
    },
  }, () => h('div', { ref: row, style: 'display: flex' }, Array.from({ length: LENGTH }, (_, i) => h(XhPinInputInput, { key: i, index: i }))))
}

function mount(component: ReturnType<typeof defineComponent>): void {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(component)
  // 开发档的 SEND_BEFORE_MOUNT 从焦点处理器里抛出来，经 Vue 的错误通道收在这里
  app.config.errorHandler = error => void thrown.push(error)
  app.mount(host)
}

beforeEach(() => {
  machineErrors = []
  thrown = []
  focusInTargets = []
  // 诊断通道的缺省档随建起时的模式定（生产缺省静默），同一条消息还会去重：显式打开、逐条都收
  const level = getDiagnostics().getLevel()
  setDiagnosticsLevel('error')
  setDiagnosticsDedupe(false)
  restoreDiagnostics = () => {
    setDiagnosticsLevel(level)
    setDiagnosticsDedupe(true)
  }
  stopDiagnostics = onDiagnostic((record) => {
    if (record.code === DIAGNOSTIC_CODES.machineError)
      machineErrors.push(record)
  })
  const onFocusIn = (event: FocusEvent): void => void focusInTargets.push(event.target!)
  document.addEventListener('focusin', onFocusIn, true)
  stopFocusIn = () => document.removeEventListener('focusin', onFocusIn, true)
})

afterEach(() => {
  app?.unmount()
  host?.remove()
  document.getElementById('xh-portal-root')?.remove()
  stopDiagnostics?.()
  restoreDiagnostics?.()
  stopFocusIn?.()
  vi.unstubAllEnvs()
  app = null
  host = null
})

describe.each([
  { mode: '生产', dev: false },
  { mode: '开发', dev: true },
])('pin-input 在机器启动前拿到焦点（$mode）', ({ dev }) => {
  beforeEach(() => {
    if (!dev)
      vi.stubEnv('DEV', false)
  })

  /** 一个按钮先拿着焦点；show 翻真时渲出整组格子，同一次改动触发的 post 侦听聚焦第 focusAt 格。 */
  function mountToggle(focusAt: number): Ref<boolean> {
    const show = ref(false)
    mount(defineComponent({
      setup() {
        const value = ref<string[]>([])
        const row = ref<HTMLElement | null>(null)
        watch(show, (next) => {
          if (next)
            row.value?.querySelector<HTMLElement>(cellSelector(focusAt))?.focus()
        }, { flush: 'post' })
        return () => h('div', [
          h('button', { type: 'button' }, '取消'),
          show.value ? pinInput(value, row) : null,
        ])
      },
    }))
    return show
  }

  it('post 侦听里聚焦刚渲出的首格：焦点落上并收到 focusin，机器启动后记下当前格', async () => {
    const show = mountToggle(0)
    document.querySelector<HTMLButtonElement>('button')!.focus()

    show.value = true
    await nextTick()

    const first = cell(0)
    expect(document.activeElement).toBe(first)
    expect(focusInTargets).toContain(first)
    await expect.poll(() => first.hasAttribute('data-focus')).toBe(true)
    expect(machineErrors).toEqual([])
    expect(thrown).toEqual([])
  })

  it('聚焦的是还轮不到的格子：机器启动时按序把焦点收回第一个空格', async () => {
    const show = mountToggle(3)
    show.value = true
    await nextTick()

    expect(document.activeElement).toBe(cell(0))
    await expect.poll(() => cell(0).hasAttribute('data-focus')).toBe(true)
    expect(cell(3).hasAttribute('data-focus')).toBe(false)
    expect(machineErrors).toEqual([])
    expect(thrown).toEqual([])
  })

  it('对话框里异步渲出字段再聚焦首格：焦点从底栏按钮交给首格，接着输入照常跳格', async () => {
    const load = ref<() => void>(() => {})
    mount(defineComponent({
      setup() {
        const method = ref<'totp' | null>(null)
        const value = ref<string[]>([])
        const row = ref<HTMLElement | null>(null)
        const usesTotp = computed(() => method.value === 'totp')
        // 换方式时清空受控值：与字段同一次渲出
        watch(method, () => {
          value.value = []
        })
        watch(usesTotp, (next) => {
          if (next)
            row.value?.querySelector<HTMLElement>(cellSelector(0))?.focus()
        }, { flush: 'post' })
        load.value = () => {
          method.value = 'totp'
        }
        return () => h(XhDialogRoot, {
          defaultOpen: true,
          initialFocus: usesTotp.value ? cellSelector(0) : undefined,
        }, () => h(XhDialogContent, { 'aria-label': '二次验证' }, () => [
          h('p', '正在取可用的验证方式'),
          method.value
            ? h(XhFieldRoot, null, () => [
                h(XhFieldLabel, null, () => '验证码'),
                h(XhFieldControl, null, () => pinInput(value, row)),
              ])
            : null,
          h('button', { type: 'button' }, '取消'),
          h('button', { type: 'button' }, '验证'),
        ]))
      },
    }))
    // 方式还没取回：初始焦点按缺省顺序落在底栏的第一个按钮上
    await expect.poll(() => document.activeElement?.textContent).toBe('取消')

    load.value()
    await nextTick()

    const first = cell(0)
    expect(document.activeElement).toBe(first)
    expect(focusInTargets).toContain(first)
    await expect.poll(() => first.hasAttribute('data-focus')).toBe(true)

    await userEvent.keyboard('1')
    await expect.poll(() => document.activeElement).toBe(cell(1))
    expect(first.value).toBe('1')
    expect(machineErrors).toEqual([])
    expect(thrown).toEqual([])
  })
})
