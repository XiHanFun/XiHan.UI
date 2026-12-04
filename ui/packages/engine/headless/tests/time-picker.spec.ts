// @vitest-environment jsdom
import type { RuntimeConfig } from '@xihan-ui/core'
import type { ExitLease, PresenceHandle } from '@xihan-ui/core/presence'
import type { VanillaRuntime } from '@xihan-ui/core/vanilla'
import type { StructureChild, StructureNode } from '../src/shared/structure/structure'
import type { TimeSegmentType } from '../src/time-field'
import type { TimePickerApi, TimePickerColumnUnit, TimePickerSchema } from '../src/time-picker'
import { createCounterIdGenerator, createRuntimeConfig, createScope, createService, normalizeProps } from '@xihan-ui/core'
import { createPresence } from '@xihan-ui/core/presence'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { timeColumns } from '../src/shared/time/time-constraint'
import {
  connectTimePicker,
  timePickerMachine,
  timePickerStructure,
} from '../src/time-picker'

type Props = TimePickerSchema['props']

const ALL_SEGMENTS: TimeSegmentType[] = ['hour', 'minute', 'second', 'dayPeriod']
const ALL_UNITS: TimePickerColumnUnit[] = ['hour', 'minute', 'second', 'dayPeriod']
/** 上下午列的两格；24 小时制下生成函数不给这一列，夹具仍把它摆上，好让「作者写了、组件收起」也跑到。 */
const DAY_PERIOD_OPTIONS = ['00', '01'] as const

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()
const BOOLEAN_ATTRS = new Set(['disabled', 'hidden', 'readonly', 'required'])
// 隐藏输入的 value 只能走 DOM property：与 WC 侧的 spreader 同一套规则
const PROP_KEYS = new Set(['value'])

/**
 * 最小 spread：与 WC 侧同一套翻译规则（on 之后全小写做事件名，布尔属性 toggle，value 落 property）。
 * 有它才跑得到真实事件流——纯粹比对 connect 的返回值只能验静态属性，
 * 「按键落到哪一格上」这类事实必须有活 DOM 才立得住。
 */
function spread(el: HTMLElement, props: Record<string, unknown>): void {
  for (const [key, raw] of Object.entries(props)) {
    if (key.length > 2 && key.startsWith('on') && key[2]! >= 'A' && key[2]! <= 'Z') {
      const type = key.slice(2).toLowerCase()
      const map = listeners.get(el) ?? new Map<string, EventListener>()
      listeners.set(el, map)
      const prev = map.get(type)
      if (prev)
        el.removeEventListener(type, prev)
      if (typeof raw === 'function') {
        el.addEventListener(type, raw as EventListener)
        map.set(type, raw as EventListener)
      }
      continue
    }
    if (key === 'style')
      continue
    if (raw === undefined || raw === null || raw === false) {
      el.removeAttribute(key)
      continue
    }
    if (PROP_KEYS.has(key)) {
      (el as unknown as Record<string, unknown>)[key] = raw
      continue
    }
    if (BOOLEAN_ATTRS.has(key)) {
      el.toggleAttribute(key, Boolean(raw))
      continue
    }
    el.setAttribute(key, String(raw))
  }
}

interface Harness {
  api: () => TimePickerApi
  config: RuntimeConfig
  presence: PresenceHandle | null
  root: HTMLElement
  label: HTMLElement
  control: HTMLElement
  trigger: HTMLButtonElement
  clear: HTMLButtonElement
  content: HTMLElement
  hiddenInput: HTMLInputElement
  segment: (type: TimeSegmentType) => HTMLElement
  column: (unit: TimePickerColumnUnit) => HTMLElement
  option: (unit: TimePickerColumnUnit, value: string) => HTMLElement
  setProps: (next: Partial<Props>) => void
  render: () => void
  state: () => string
  value: () => string[]
  destroy: () => void
}

interface MountOptions {
  /** 注入真实 Presence，验证行为资源延迟到视觉退场完成后释放。 */
  withPresence?: boolean
  /** 先渲染再启动机器：Vue / React 宿主先渲出带 tabindex 的部件，再在 mounted 里跑效应。缺省与 WC 宿主同序。 */
  renderFirst?: boolean
}

const runtimes: VanillaRuntime[] = []

/**
 * 浮层里的选项按「不设界的全量网格」渲染一次就固定住：
 * min/max 是运行期才收窄的，作者若跟着重渲，被裁掉的格子就再也验不到 aria-disabled 了。
 * 真实作者会照 api.columns 渲染，那是这份网格的子集。
 */
function mount(initial: Partial<Props> = {}, mountOptions: MountOptions = {}): Harness {
  const doc = document
  const runtime = createVanillaRuntime()
  runtimes.push(runtime)
  // props 挂在 signal 上：布尔态受控（open）靠 watch 里的 track 回写，
  // 而 track 只在有值真的变过时才复查——直接改一个普通对象，宿主的写回就被静默吞掉了
  const props = runtime.signal<Partial<Props>>({ ...initial })

  const idGen = createCounterIdGenerator()
  const scope = createScope(null, idGen)

  const root = doc.createElement('div')
  const label = doc.createElement('label')
  label.textContent = '开始时间'
  const control = doc.createElement('div')
  const segments = new Map<TimeSegmentType, HTMLElement>()
  for (const type of ALL_SEGMENTS) {
    const el = doc.createElement('span')
    control.appendChild(el)
    segments.set(type, el)
  }
  const trigger = doc.createElement('button')
  const clear = doc.createElement('button')
  control.append(trigger, clear)
  const positioner = doc.createElement('div')
  const content = doc.createElement('div')
  positioner.appendChild(content)
  const hiddenInput = doc.createElement('input')
  root.append(label, control, positioner, hiddenInput)

  const grid = timeColumns({
    granularity: 'second',
    hourCycle: initial.hourCycle,
    timeStep: initial.timeStep,
  })
  const columns = new Map<TimePickerColumnUnit, HTMLElement>()
  const options = new Map<string, HTMLElement>()
  for (const unit of ALL_UNITS) {
    const columnEl = doc.createElement('div')
    columns.set(unit, columnEl)
    content.appendChild(columnEl)
    for (const value of grid.find(c => c.unit === unit)?.options ?? DAY_PERIOD_OPTIONS) {
      const optionEl = doc.createElement('div')
      optionEl.textContent = value
      columnEl.appendChild(optionEl)
      options.set(`${unit}:${value}`, optionEl)
    }
  }
  doc.body.appendChild(root)

  const service = createService(timePickerMachine, { props: () => props.get(), runtime, scope })

  const config: RuntimeConfig = createRuntimeConfig({ scope, idGenerator: idGen })
  const presence = mountOptions.withPresence
    ? createPresence({ open: (initial.open ?? initial.defaultOpen) ?? false, onRenderedChange: () => {} })
    : null
  service.refs.set('config', config)
  service.refs.set('presence', presence)
  service.refs.set('registerLayer', () => config.layerRegistry.register({
    kind: 'popover',
    node: () => content,
    // 输入行记为本层分支：点触发器算层内交互，开合交给它自己切换
    branches: () => [control],
    isModal: () => false,
    surfaces: () => [],
  }))
  service.refs.set('getAnchorEl', () => control)
  service.refs.set('getFloatingEl', () => positioner)
  service.refs.set('getContentEl', () => content)

  const api = (): TimePickerApi => connectTimePicker(service, normalizeProps)

  const render = (): void => {
    const current = api()
    spread(root, current.getRootProps() as Record<string, unknown>)
    spread(label, current.getLabelProps() as Record<string, unknown>)
    spread(control, current.getControlProps() as Record<string, unknown>)
    for (const [type, el] of segments) {
      spread(el, current.getSegmentProps({ segment: type }) as Record<string, unknown>)
      // 两个适配器都由自己填段上的文字（spreader 不碰文本节点），这里照做
      el.textContent = current.getSegmentText({ segment: type })
    }
    spread(trigger, current.getTriggerProps() as Record<string, unknown>)
    spread(clear, current.getClearTriggerProps() as Record<string, unknown>)
    spread(positioner, current.getPositionerProps() as Record<string, unknown>)
    spread(content, current.getContentProps() as Record<string, unknown>)
    for (const [unit, el] of columns)
      spread(el, current.getColumnProps({ unit }) as Record<string, unknown>)
    for (const [key, el] of options) {
      const [unit, value] = key.split(':') as [TimePickerColumnUnit, string]
      spread(el, current.getItemProps({ unit, value }) as Record<string, unknown>)
      // 两个适配器都由自己填格子上的文字（spreader 不碰文本节点），这里照做
      el.textContent = current.getItemText({ unit, value })
    }
    spread(hiddenInput, current.getHiddenInputProps() as Record<string, unknown>)
  }

  if (mountOptions.renderFirst) {
    render()
    runtime.subscribe(render)
    runtime.start()
  }
  else {
    runtime.start()
    // 任一 cell 变化就整体重打，与 WC 宿主的 wire() 同语义
    runtime.subscribe(render)
    render()
  }

  return {
    api,
    config,
    presence,
    root,
    label,
    control,
    trigger: trigger as HTMLButtonElement,
    clear: clear as HTMLButtonElement,
    content,
    hiddenInput: hiddenInput as HTMLInputElement,
    segment: type => segments.get(type)!,
    column: unit => columns.get(unit)!,
    option: (unit, value) => options.get(`${unit}:${value}`)!,
    setProps: (next) => {
      props.set({ ...props.get(), ...next })
      render()
    },
    render,
    state: () => service.state.get(),
    value: () => service.context.get('value'),
    destroy: () => {
      runtime.stop()
      root.remove()
    },
  }
}

const mounted: Harness[] = []
function open(props: Partial<Props> = {}, mountOptions: MountOptions = {}): Harness {
  const h = mount(props, mountOptions)
  mounted.push(h)
  return h
}

afterEach(() => {
  while (mounted.length) mounted.pop()!.destroy()
  while (runtimes.length) runtimes.pop()
  document.body.innerHTML = ''
})

function pressKey(el: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(event)
  return event
}

/**
 * 连等 n 个动画帧。
 * 每一拍都由上一拍的回调里排下一拍，与被等的那一方逐帧重试的排法对齐；
 * 不用定时器换算毫秒，帧的疏密由环境说了算。
 */
function flushFrames(n: number): Promise<void> {
  return new Promise((resolve) => {
    const step = (left: number): void => {
      if (left <= 0) {
        resolve()
        return
      }
      requestAnimationFrame(() => step(left - 1))
    }
    step(n)
  })
}

/** 一列里此刻还可选的那些格（被 min/max 裁掉的自报 aria-disabled）。 */
function enabledValues(el: HTMLElement): string[] {
  return [...el.children]
    .filter(child => child.getAttribute('aria-disabled') !== 'true')
    .map(child => child.getAttribute('data-value') ?? '')
}

describe('connectTimePicker 形态轴', () => {
  it('不写 variant 时 root、positioner 与 control 都落 outline；写 subtle 如实落', () => {
    const fallback = open()
    const fallbackPositioner = fallback.root.querySelector('[data-part="positioner"]')!
    expect(fallback.root.getAttribute('data-variant')).toBe('outline')
    expect(fallbackPositioner.getAttribute('data-variant')).toBe('outline')
    expect(fallback.control.getAttribute('data-variant')).toBe('outline')
    const subtle = open({ variant: 'subtle' })
    const subtlePositioner = subtle.root.querySelector('[data-part="positioner"]')!
    expect(subtle.root.getAttribute('data-variant')).toBe('subtle')
    expect(subtlePositioner.getAttribute('data-variant')).toBe('subtle')
    expect(subtle.control.getAttribute('data-variant')).toBe('subtle')
  })
})

describe('connectTimePicker 家族角色', () => {
  it('control 投影 Field Chrome 的稳定角色与尺寸档（缺省 md），三个状态属性都在盒上', () => {
    const h = open({ readOnly: true, invalid: true })
    expect(h.control.getAttribute('data-xh-field-chrome')).toBe('')
    expect(h.control.getAttribute('data-xh-field-size')).toBe('md')
    expect(h.control.getAttribute('data-readonly')).toBe('')
    expect(h.control.getAttribute('data-invalid')).toBe('')
    expect(open({ disabled: true }).control.getAttribute('data-disabled')).toBe('')
    expect(open({ size: 'lg' }).control.getAttribute('data-xh-field-size')).toBe('lg')
  })

  it('展开钮常驻、清空钮按 has-value 显隐，都走 field-inset ghost 档，尺寸档随 size 缺省 md', () => {
    const h = open()
    for (const el of [h.trigger, h.clear]) {
      expect(el.getAttribute('data-xh-action-control')).toBe('')
      expect(el.getAttribute('data-xh-action-profile')).toBe('field-inset')
      expect(el.getAttribute('data-xh-action-variant')).toBe('ghost')
      expect(el.getAttribute('data-xh-action-size')).toBe('md')
    }
    expect(h.trigger.getAttribute('data-xh-action-display')).toBe('always')
    expect(h.clear.getAttribute('data-xh-action-display')).toBe('has-value')
    expect(h.clear.hasAttribute('data-xh-action-has-value')).toBe(false)
    expect(open({ defaultValue: '09:30' }).clear.getAttribute('data-xh-action-has-value')).toBe('')
    expect(open({ size: 'sm' }).trigger.getAttribute('data-xh-action-size')).toBe('sm')
  })

  it('快捷选项与时间格都投影 Collection Item 的 overlay 语境与尺寸档', () => {
    const h = open({ presets: [{ value: '09:00', label: '上班' }] })
    const preset = h.api().getPresetProps({ value: '09:00' }) as Record<string, unknown>
    const item = h.api().getItemProps({ unit: 'hour', value: '08' }) as Record<string, unknown>
    for (const row of [preset, item]) {
      expect(row['data-xh-collection-item']).toBe('')
      expect(row['data-xh-collection-size']).toBe('md')
      expect(row['data-xh-collection-context']).toBe('overlay')
    }
    expect((open({ size: 'lg' }).api().getItemProps({ unit: 'hour', value: '08' }) as Record<string, unknown>)['data-xh-collection-size']).toBe('lg')
  })
})

describe('开合', () => {
  it('默认收起：content 带 hidden、触发器报 aria-expanded=false', () => {
    const h = open()
    expect(h.state()).toBe('closed')
    expect(h.content.hasAttribute('hidden')).toBe(true)
    expect(h.trigger.getAttribute('aria-expanded')).toBe('false')
    expect(h.root.getAttribute('data-state')).toBe('closed')
  })

  it('挂载即展开且无值：先渲染后启动的宿主里，焦点挂载那一拍就落在时列的第一格，不停在列容器上', () => {
    const h = open({ defaultOpen: true }, { renderFirst: true })
    // 机器挂载是同步的：焦点域建起那一刻锚点已由 open 态 entry 挑好
    expect(document.activeElement).toBe(h.option('hour', '00'))
    expect(h.option('hour', '00').getAttribute('tabindex')).toBe('0')
    expect(h.column('hour').getAttribute('tabindex')).toBe('-1')
  })

  it('挂载即展开且有值：先渲染后启动的宿主里，焦点挂载那一拍就落在已填的那一格', () => {
    const h = open({ defaultOpen: true, defaultValue: '09:30' }, { renderFirst: true })
    expect(document.activeElement).toBe(h.option('hour', '09'))
  })

  it('点触发器展开并对外通知一次', () => {
    const onOpenChange = vi.fn()
    const h = open({ onOpenChange })
    h.trigger.click()
    expect(h.state()).toBe('open')
    expect(h.content.hasAttribute('hidden')).toBe(false)
    expect(h.trigger.getAttribute('aria-expanded')).toBe('true')
    expect(onOpenChange).toHaveBeenCalledWith({ open: true })
  })

  it('触发器上按上下键展开；Enter 不在按键里接（默认激活会再合成一次 click）', () => {
    const h = open()
    const down = pressKey(h.trigger, 'ArrowDown')
    expect(h.state()).toBe('open')
    expect(down.defaultPrevented).toBe(true)
    const enter = pressKey(h.trigger, 'Enter')
    expect(enter.defaultPrevented).toBe(false)
  })

  it('指针点触发器打开空值：焦点锚点落到时列第一项', () => {
    const h = open()
    h.trigger.click()
    expect(h.api().focusedColumn).toBe('hour')
    expect(h.api().focusedItem).toBe('00')
    expect(h.option('hour', '00').getAttribute('data-highlighted')).toBe('')
    expect(h.option('hour', '00').getAttribute('tabindex')).toBe('0')
    expect(h.column('hour').getAttribute('tabindex')).toBe('-1')
  })

  it('键盘打开：下键落首格、上键落末格', () => {
    const down = open()
    pressKey(down.trigger, 'ArrowDown')
    expect(down.api().focusedItem).toBe('00')

    const up = open()
    pressKey(up.trigger, 'ArrowUp')
    expect(up.api().focusedItem).toBe('23')
  })

  it('enter 翻出来的 click 与指针点击都落到首格', () => {
    const byKey = open()
    // 平台的按钮激活：keydown 先到，紧接着才是那次 click
    pressKey(byKey.trigger, 'Enter')
    byKey.trigger.click()
    expect(byKey.api().focusedItem).toBe('00')

    const byPointer = open()
    byPointer.trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    byPointer.trigger.click()
    expect(byPointer.api().focusedItem).toBe('00')
  })

  it('展开时把焦点锚点落到时列：已选的时仍可选就停在它上面', () => {
    const h = open({ defaultValue: '09:30' })
    h.trigger.click()
    expect(h.api().focusedColumn).toBe('hour')
    expect(h.api().focusedItem).toBe('09')
  })

  it('点段位就展开，且焦点留在段上——那一下的用意是打字，不是挑时间', async () => {
    const h = open({ defaultValue: '09:30' })
    const segment = h.segment('hour')
    segment.focus()
    segment.click()
    await flushFrames(3)
    expect(h.state()).toBe('open')
    // 关键断言：焦点没被搬进浮层
    expect(document.activeElement).toBe(segment)
    expect(document.activeElement).not.toBe(h.option('hour', '09'))
  })

  it('再点输入行收起：点开与收起对称，指针那条路才有出口', async () => {
    const h = open({ defaultValue: '09:30' })
    const segment = h.segment('hour')
    segment.focus()
    segment.click()
    await flushFrames(3)
    expect(h.state()).toBe('open')
    segment.click()
    await flushFrames(1)
    expect(h.state()).toBe('closed')
  })

  it('段上 Enter 收起：敲出来的值不触发选完即收，得给一个我填完了的手势', async () => {
    const h = open({ defaultValue: '09:30' })
    h.trigger.click()
    await flushFrames(3)
    expect(h.state()).toBe('open')
    pressKey(h.segment('hour'), 'Enter')
    await flushFrames(1)
    expect(h.state()).toBe('closed')
  })

  it('段上 Alt+ArrowDown 展开——触发钮是可选部件，键盘不能只靠它', async () => {
    const h = open({ defaultValue: '09:30' })
    const segment = h.segment('hour')
    segment.focus()
    pressKey(segment, 'ArrowDown', { altKey: true })
    await flushFrames(3)
    expect(h.state()).toBe('open')
    expect(document.activeElement).toBe(h.option('hour', '09'))
  })

  it('禁用时点输入行推不开', async () => {
    const h = open({ disabled: true })
    h.segment('hour').click()
    await flushFrames(1)
    expect(h.state()).toBe('closed')
  })

  it('指针点开且无选值时，焦点域把焦点交给时列首格', async () => {
    const h = open()
    h.trigger.click()
    await flushFrames(3)
    expect(document.activeElement).toBe(h.option('hour', '00'))
  })

  it('焦点域把焦点交给锚点那一格，而不是落在容器上', async () => {
    const h = open({ defaultValue: '09:30' })
    h.trigger.click()
    // 落焦排在帧上：效应先于 open 的 entry 动作挂载，同步那一趟锚点还没算出来、
    // content 也还带着 hidden，焦点域要到下一帧才拿得到落点，最多重试三帧
    await flushFrames(3)
    expect(document.activeElement).toBe(h.option('hour', '09'))
  })

  it('已选的时被 min/max 裁掉时，锚点退回该列首格', () => {
    const h = open({ defaultValue: '02:30', min: '09:00', max: '11:00' })
    h.trigger.click()
    expect(h.api().focusedItem).toBe('09')
  })

  it('禁用：触发器用原生 disabled，点不开', () => {
    const h = open({ disabled: true })
    expect(h.trigger.disabled).toBe(true)
    // 原生 disabled 的按钮 click() 被激活行为短路，事件压根不派发，只能直接送给机器
    h.trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(h.state()).toBe('closed')
  })

  it('受控 open：宿主不写回则状态不动，回调照发；写回后才跟着走', () => {
    const onOpenChange = vi.fn()
    const h = open({ open: false, onOpenChange })
    h.trigger.click()
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenCalledWith({ open: true })
    h.setProps({ open: true })
    expect(h.state()).toBe('open')
  })

  it('escape 收起（消解层收口），值不变', async () => {
    const h = open({ defaultValue: '09:30' })
    h.trigger.click()
    expect(h.state()).toBe('open')
    // Document Hub 同步挂监听，本层参与者延后一枚微任务武装（免得打开事件立刻关掉自己），得让出一拍
    await new Promise(resolve => setTimeout(resolve, 0))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(h.state()).toBe('closed')
    expect(h.value()).toEqual(['09:30'])
  })

  it('tab 不拦按键也不收起：焦点走到列后的底栏照开着，走出浮层才收起且不抢回触发器', async () => {
    const h = open({ multiple: true })
    h.trigger.click()
    // 本层参与者延后一枚微任务武装，焦点外移的判定要等它就位
    await new Promise(resolve => setTimeout(resolve, 0))
    h.option('hour', '09').click()
    h.option('minute', '30').click()
    h.option('minute', '30').focus()
    const tab = pressKey(h.option('minute', '30'), 'Tab')
    expect(tab.defaultPrevented).toBe(false)
    expect(h.state()).toBe('open')

    // jsdom 按 Tab 不移动焦点：手动补上 Tab 序列的下一站——底栏里的「添加」
    const footer = document.createElement('div')
    const confirm = document.createElement('button')
    footer.appendChild(confirm)
    h.content.appendChild(footer)
    spread(footer, h.api().getFooterProps() as Record<string, unknown>)
    spread(confirm, h.api().getConfirmTriggerProps() as Record<string, unknown>)
    confirm.focus()
    expect(document.activeElement).toBe(confirm)
    expect(h.state()).toBe('open')
    // 列上的 Enter 处理器不能截走底栏按钮的 Enter：拦下了平台就不再把它翻成 click
    h.option('minute', '00').focus()
    confirm.focus()
    const enter = pressKey(confirm, 'Enter')
    expect(enter.defaultPrevented).toBe(false)
    expect(h.api().draftValue).toBe('09:30')
    // 键盘激活原生按钮由平台翻成 click
    confirm.click()
    expect(h.value()).toEqual(['09:30'])
    expect(h.state()).toBe('open')

    // 再往后 Tab 出了浮层：收起，焦点留在用户刚走到的地方
    const next = document.createElement('button')
    document.body.appendChild(next)
    next.focus()
    expect(h.state()).toBe('closed')
    await flushFrames(2)
    expect(document.activeElement).toBe(next)
  })
})

describe('浮层里的列与选项', () => {
  it('列是 listbox 并自报单位；精度不到秒时秒列收起', () => {
    const h = open()
    expect(h.column('hour').getAttribute('role')).toBe('listbox')
    expect(h.column('hour').getAttribute('data-value')).toBe('hour')
    expect(h.column('hour').getAttribute('aria-multiselectable')).toBe('false')
    expect(h.column('minute').hasAttribute('hidden')).toBe(false)
    expect(h.column('second').hasAttribute('hidden')).toBe(true)
  })

  it('granularity=second 时秒列显出', () => {
    const h = open({ granularity: 'second' })
    expect(h.column('second').hasAttribute('hidden')).toBe(false)
  })

  it('选项是 option，选中的那一格报 aria-selected=true，其余显式 false', () => {
    const h = open({ defaultValue: '09:30' })
    expect(h.option('hour', '09').getAttribute('aria-selected')).toBe('true')
    expect(h.option('hour', '10').getAttribute('aria-selected')).toBe('false')
    expect(h.option('minute', '30').getAttribute('aria-selected')).toBe('true')
  })

  it('min/max 之外的格留在列表里但不可选（aria-disabled，不是原生 disabled）', () => {
    const h = open({ min: '09:00', max: '11:00' })
    expect(h.option('hour', '08').getAttribute('aria-disabled')).toBe('true')
    expect(h.option('hour', '09').getAttribute('aria-disabled')).toBe('false')
    expect(h.option('hour', '08').hasAttribute('disabled')).toBe(false)
    expect(enabledValues(h.column('hour'))).toEqual(['09', '10', '11'])
  })

  it('选了整点之后分列跟着收窄：可选的分随当前的时变', () => {
    const h = open({ min: '09:30' })
    h.trigger.click()
    expect(enabledValues(h.column('minute'))).toHaveLength(60)
    h.option('hour', '09').click()
    expect(h.value()).toEqual([])
    expect(enabledValues(h.column('minute'))[0]).toBe('30')
    expect(enabledValues(h.column('minute'))).toHaveLength(30)
  })

  it('每列各留一个 Tab 位：锚点那一格是 0，其余 -1', () => {
    const h = open({ defaultValue: '09:30' })
    h.trigger.click()
    expect(h.option('hour', '09').getAttribute('tabindex')).toBe('0')
    expect(h.option('hour', '10').getAttribute('tabindex')).toBe('-1')
    // 焦点不在分列上，分列的锚点落在它自己选中的那一格
    expect(h.option('minute', '30').getAttribute('tabindex')).toBe('0')
    expect(h.column('hour').getAttribute('tabindex')).toBe('-1')
  })

  it('timeStep 按单位取样：时、分各有各的步进', () => {
    const h = open({ timeStep: { hour: 2, minute: 15 } })
    expect(h.api().timeStep).toEqual({ hour: 2, minute: 15, second: 1 })
    expect(h.api().columns[0]!.options).toEqual(['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'])
    expect(h.api().columns[1]!.options).toEqual(['00', '15', '30', '45'])
  })

  it('isTimeUnavailable 收到已选的时：9 点只能选 30 分以后', () => {
    const calls: [string, TimePickerColumnUnit, unknown][] = []
    const h = open({
      defaultValue: '09:00',
      isTimeUnavailable: (value, unit, context) => {
        calls.push([value, unit, context])
        return unit === 'minute' && context.hour === 9 && Number(value) < 30
      },
    })
    expect(h.option('minute', '15').getAttribute('aria-disabled')).toBe('true')
    expect(h.option('minute', '30').getAttribute('aria-disabled')).toBe('false')
    expect(calls).toContainEqual(['15', 'minute', { hour: 9, minute: 0, date: null, index: null }])
    // 换到 10 点，同一格回到可选
    h.trigger.click()
    h.option('hour', '10').click()
    expect(h.option('minute', '15').getAttribute('aria-disabled')).toBe('false')
  })

  it('12 小时制下时格按 24 小时制交给判定', () => {
    const h = open({
      hourCycle: 12,
      defaultValue: '21:00',
      isTimeUnavailable: (value, unit) => unit === 'hour' && Number(value) >= 20,
    })
    // 这份值在下午：09 这一格是 21 点，07 是 19 点
    expect(h.option('hour', '09').getAttribute('aria-disabled')).toBe('true')
    expect(h.option('hour', '07').getAttribute('aria-disabled')).toBe('false')
  })

  it('整列被界卡空时由列本身兜底进 Tab 序列，否则键盘永远进不去', () => {
    // 09:00-09:00 之间只有 9 点整；把时选成 9 之后分列只剩 00
    const h = open({ min: '10:00', max: '09:00' })
    expect(h.api().columns[0]!.options).toEqual([])
    expect(h.column('hour').getAttribute('tabindex')).toBe('0')
  })
})

describe('浮层键盘', () => {
  it('上下键在列内走，走到尽头回绕', () => {
    const h = open({ defaultValue: '00:00' })
    h.trigger.click()
    pressKey(h.content, 'ArrowDown')
    expect(document.activeElement).toBe(h.option('hour', '01'))
    expect(h.api().focusedItem).toBe('01')
    pressKey(h.content, 'ArrowUp')
    pressKey(h.content, 'ArrowUp')
    // 00 再往上回绕到末格
    expect(document.activeElement).toBe(h.option('hour', '23'))
  })

  it('上下键跳过被界裁掉的格', () => {
    const h = open({ min: '09:00', max: '11:00', defaultValue: '11:00' })
    h.trigger.click()
    expect(h.api().focusedItem).toBe('11')
    // 11 是可选的末格，往下回绕应落到 09 而不是 12
    pressKey(h.content, 'ArrowDown')
    expect(document.activeElement).toBe(h.option('hour', '09'))
  })

  it('home / End 到本列首末格', () => {
    const h = open({ defaultValue: '09:30' })
    h.trigger.click()
    pressKey(h.content, 'End')
    expect(document.activeElement).toBe(h.option('hour', '23'))
    pressKey(h.content, 'Home')
    expect(document.activeElement).toBe(h.option('hour', '00'))
  })

  it('左右键换列并落到目标列的锚点上；两端停住不回绕', () => {
    const h = open({ defaultValue: '09:30' })
    h.trigger.click()
    pressKey(h.content, 'ArrowRight')
    expect(document.activeElement).toBe(h.option('minute', '30'))
    expect(h.api().focusedColumn).toBe('minute')
    // 精度到分，分列已是末列，再往右停住
    pressKey(h.content, 'ArrowRight')
    expect(document.activeElement).toBe(h.option('minute', '30'))
    pressKey(h.content, 'ArrowLeft')
    expect(document.activeElement).toBe(h.option('hour', '09'))
    pressKey(h.content, 'ArrowLeft')
    expect(document.activeElement).toBe(h.option('hour', '09'))
  })

  it('换列跳过收起的列', () => {
    const h = open({ granularity: 'hour' })
    h.trigger.click()
    // 分列与秒列都被 granularity 关掉，右键无处可去
    pressKey(h.content, 'ArrowRight')
    expect(h.api().focusedColumn).toBe('hour')
  })

  it('enter 选中焦点所在的格，浮层不收起', () => {
    const h = open()
    h.trigger.click()
    expect(h.api().focusedItem).toBe('00')
    pressKey(h.content, 'Enter')
    expect(h.api().isItemSelected({ unit: 'hour', value: '00' })).toBe(true)
    expect(h.state()).toBe('open')
  })

  it('禁用的格按确认键不认', () => {
    const h = open({ min: '09:00' })
    h.trigger.click()
    // 直接把焦点搁在被裁掉的 00 上（焦点是事实不是许可）
    h.option('hour', '00').focus()
    expect(h.api().focusedItem).toBe('00')
    pressKey(h.content, 'Enter')
    expect(h.api().isItemSelected({ unit: 'hour', value: '00' })).toBe(false)
  })
})

describe('两条路写的是同一个值', () => {
  it('点选项写进对应的段，段上的文字与隐藏输入同步跟上', () => {
    const onValueChange = vi.fn()
    const h = open({ name: 'start', onValueChange })
    h.trigger.click()
    h.option('hour', '13').click()
    // 分还没选，凑不成一个时间
    expect(h.value()).toEqual([])
    expect(h.segment('hour').textContent).toBe('13')
    h.option('minute', '45').click()
    expect(h.value()).toEqual(['13:45'])
    expect(h.segment('minute').textContent).toBe('45')
    expect(h.hiddenInput.value).toBe('13:45')
    expect(onValueChange).toHaveBeenLastCalledWith({ value: ['13:45'] })
  })

  it('段上敲进去的值，浮层里立刻显示成选中', () => {
    const h = open()
    const hour = h.segment('hour')
    hour.focus()
    pressKey(hour, '1')
    pressKey(hour, '3')
    expect(h.option('hour', '13').getAttribute('aria-selected')).toBe('true')
    expect(h.option('hour', '12').getAttribute('aria-selected')).toBe('false')
  })

  it('段上按上下键加减，浮层的选中跟着挪', () => {
    const h = open({ defaultValue: '09:30' })
    const hour = h.segment('hour')
    hour.focus()
    pressKey(hour, 'ArrowUp')
    expect(h.value()).toEqual(['10:30'])
    expect(h.option('hour', '10').getAttribute('aria-selected')).toBe('true')
    expect(h.option('hour', '09').getAttribute('aria-selected')).toBe('false')
  })

  it('12 小时制：时列写的是显示值，落到哪个真实小时由上下午段说了算', () => {
    const h = open({ hourCycle: 12, defaultValue: '09:30' })
    h.trigger.click()
    // 上午 9 点 → 选 1 点得到上午 1 点
    h.option('hour', '01').click()
    expect(h.value()).toEqual(['01:30'])
    // 把上下午段翻到下午，再选 1 点就是 13 点
    const period = h.segment('dayPeriod')
    period.focus()
    pressKey(period, 'p')
    expect(h.value()).toEqual(['13:30'])
    h.option('hour', '01').click()
    expect(h.value()).toEqual(['13:30'])
    h.option('hour', '02').click()
    expect(h.value()).toEqual(['14:30'])
  })

  it('12 小时制下时列跟着上下午重新裁剪', () => {
    const h = open({ hourCycle: 12, min: '09:00', max: '18:00', defaultValue: '09:30' })
    expect(enabledValues(h.column('hour'))).toEqual(['09', '10', '11'])
    const period = h.segment('dayPeriod')
    period.focus()
    pressKey(period, 'p')
    expect(h.value()).toEqual(['21:30'])
    expect(enabledValues(h.column('hour'))).toEqual(['01', '02', '03', '04', '05', '06', '12'])
  })

  it('浮层里挑上下午与段上按 a/p 是同一条路：都改真实小时', () => {
    const h = open({ hourCycle: 12, defaultValue: '09:30' })
    h.trigger.click()
    expect(h.api().isItemSelected({ unit: 'dayPeriod', value: '00' })).toBe(true)
    // 挑「下午」：9 点 → 21 点，段上的文字与选中态一并跟上
    h.option('dayPeriod', '01').click()
    expect(h.value()).toEqual(['21:30'])
    expect(h.api().isItemSelected({ unit: 'dayPeriod', value: '01' })).toBe(true)
    expect(h.segment('dayPeriod').getAttribute('aria-valuenow')).toBe('1')
    // 挑回「上午」
    h.option('dayPeriod', '00').click()
    expect(h.value()).toEqual(['09:30'])
  })

  it('时还空着时挑上下午先记着，等填了时再落到真实小时上', () => {
    const h = open({ hourCycle: 12 })
    h.trigger.click()
    h.option('dayPeriod', '01').click()
    // 只挑了上下午还凑不成一个时间
    expect(h.value()).toEqual([])
    h.option('hour', '03').click()
    h.option('minute', '15').click()
    expect(h.value()).toEqual(['15:15'])
  })

  it('上下午列在 24 小时制下收起，作者写了也不显出', () => {
    const h = open({ hourCycle: 24, defaultValue: '09:30' })
    h.trigger.click()
    expect(h.column('dayPeriod').hasAttribute('hidden')).toBe(true)
    expect(h.column('hour').hasAttribute('hidden')).toBe(false)
  })

  it('上下午格上的文字按 locale 译，值仍是 00 / 01', () => {
    const zh = open({ hourCycle: 12, locale: 'zh-CN', defaultValue: '09:30' })
    zh.trigger.click()
    expect(zh.option('dayPeriod', '00').textContent).toBe('上午')
    expect(zh.option('dayPeriod', '01').textContent).toBe('下午')
    expect(zh.option('dayPeriod', '01').getAttribute('data-value')).toBe('01')
    // 没给 locale 时退回 AM / PM
    const plain = open({ hourCycle: 12, defaultValue: '09:30' })
    plain.trigger.click()
    expect(plain.api().getItemText({ unit: 'dayPeriod', value: '00' })).toBe('AM')
    expect(plain.api().getItemText({ unit: 'dayPeriod', value: '01' })).toBe('PM')
    // 数字列照旧写什么显示什么
    expect(plain.api().getItemText({ unit: 'hour', value: '09' })).toBe('09')
  })
})

describe('分段输入（委派给 TimeField 的那套语义）', () => {
  it('段是 spinbutton，整组只占一个 Tab 位；秒段与上下午段按 granularity/hourCycle 收起', () => {
    const h = open()
    expect(h.segment('hour').getAttribute('role')).toBe('spinbutton')
    expect(h.segment('hour').getAttribute('tabindex')).toBe('0')
    expect(h.segment('minute').getAttribute('tabindex')).toBe('-1')
    expect(h.segment('second').hasAttribute('hidden')).toBe(true)
    expect(h.segment('dayPeriod').hasAttribute('hidden')).toBe(true)
  })

  it('左右键换段，末段停住不回绕', () => {
    const h = open({ granularity: 'second' })
    const hour = h.segment('hour')
    hour.focus()
    pressKey(hour, 'ArrowLeft')
    expect(document.activeElement).toBe(hour)
    pressKey(hour, 'ArrowRight')
    expect(document.activeElement).toBe(h.segment('minute'))
    pressKey(h.segment('minute'), 'ArrowRight')
    expect(document.activeElement).toBe(h.segment('second'))
    pressKey(h.segment('second'), 'ArrowRight')
    expect(document.activeElement).toBe(h.segment('second'))
  })

  it('数字填满本段自动跳下一段', () => {
    const h = open()
    const hour = h.segment('hour')
    hour.focus()
    pressKey(hour, '1')
    pressKey(hour, '3')
    expect(document.activeElement).toBe(h.segment('minute'))
    expect(h.segment('hour').textContent).toBe('13')
  })

  it('backspace 清掉本段，值退回空串但其余段留着', () => {
    const h = open({ defaultValue: '13:45' })
    const minute = h.segment('minute')
    minute.focus()
    pressKey(minute, 'Backspace')
    expect(h.value()).toEqual([])
    expect(h.segment('hour').textContent).toBe('13')
    expect(h.segment('minute').textContent).toBe('--')
    expect(h.root.hasAttribute('data-empty')).toBe(true)
  })

  it('点标题把焦点送到第一段', () => {
    const h = open()
    h.label.click()
    expect(document.activeElement).toBe(h.segment('hour'))
  })
})

describe('禁用 / 只读 / 越界 / 清空', () => {
  it('只读：浮层照常展开、列里照常走，但选不中也清不掉', () => {
    const h = open({ readOnly: true, defaultValue: '09:30' })
    h.trigger.click()
    expect(h.state()).toBe('open')
    pressKey(h.content, 'ArrowDown')
    expect(document.activeElement).toBe(h.option('hour', '10'))
    pressKey(h.content, 'Enter')
    expect(h.value()).toEqual(['09:30'])
    h.option('hour', '11').click()
    expect(h.value()).toEqual(['09:30'])
    expect(h.clear.hidden).toBe(true)
    expect(h.segment('hour').getAttribute('aria-readonly')).toBe('true')
  })

  it('禁用：整列的格都不可选，段整组退出 Tab 序列，隐藏输入不参与提交', () => {
    const h = open({ disabled: true, defaultValue: '09:30' })
    expect(h.option('hour', '09').getAttribute('aria-disabled')).toBe('true')
    expect(h.segment('hour').hasAttribute('tabindex')).toBe(false)
    expect(h.hiddenInput.disabled).toBe(true)
    expect(h.control.getAttribute('aria-disabled')).toBe('true')
  })

  it('越界只做标注，不改写值', () => {
    const h = open({ defaultValue: '08:00', min: '09:00', max: '18:00' })
    expect(h.root.hasAttribute('data-out-of-range')).toBe(true)
    expect(h.root.hasAttribute('data-invalid')).toBe(true)
    expect(h.control.getAttribute('aria-invalid')).toBe('true')
    expect(h.value()).toEqual(['08:00'])
    expect(h.hiddenInput.value).toBe('08:00')
  })

  it('清空按钮：填了一半也能按，按完段回到占位符', () => {
    const h = open()
    // 没值就整个收起，不再额外打 disabled / data-disabled
    expect(h.clear.hidden).toBe(true)
    expect(h.clear.disabled).toBe(false)
    expect(h.clear.hasAttribute('data-disabled')).toBe(false)
    const hour = h.segment('hour')
    hour.focus()
    pressKey(hour, '9')
    expect(h.value()).toEqual([])
    expect(h.clear.hidden).toBe(false)
    h.clear.click()
    expect(h.segment('hour').textContent).toBe('--')
    expect(h.clear.hidden).toBe(true)
    // 这个按钮不占 Tab 位，清完得把焦点送回首段
    expect(document.activeElement).toBe(h.segment('hour'))
  })

  it('清空按钮：不对读屏隐身，名字走 translations.clearTrigger，缺省 Clear', () => {
    const h = open({ defaultValue: '09:30' })
    expect(h.clear.hasAttribute('aria-hidden')).toBe(false)
    expect(h.clear.getAttribute('aria-label')).toBe('Clear')
    expect(h.clear.getAttribute('tabindex')).toBe('-1')
    h.setProps({ translations: { clearTrigger: '清空时间' } })
    expect(h.clear.getAttribute('aria-label')).toBe('清空时间')
  })

  it('group 只带全局属性，只读与必填落在段上', () => {
    const h = open({ required: true, readOnly: true })
    expect(h.control.hasAttribute('aria-required')).toBe(false)
    expect(h.control.hasAttribute('aria-readonly')).toBe(false)
    expect(h.control.getAttribute('aria-invalid')).toBe('false')
    expect(h.segment('hour').getAttribute('aria-required')).toBe('true')
    expect(h.segment('hour').getAttribute('aria-readonly')).toBe('true')
  })
})

describe('timePicker 真实退场资源', () => {
  it('逻辑关闭立即失活，Layer 与焦点域等 Presence 完成才释放；中途重开复用原登记', () => {
    const h = mount({ defaultOpen: true }, { withPresence: true })
    const presence = h.presence!
    const original = h.config.layerRegistry.list()[0]
    expect(original).toBeDefined()

    const leases: ExitLease[] = []
    const stopExit = presence.onBeforeExit(() => {
      leases.push(presence.claimExit(`time-picker exit ${leases.length + 1}`))
    })
    h.api().setOpen(false)
    const closing = h.api().getContentProps() as Record<string, unknown>
    expect(closing.inert).toBe(true)
    expect(closing['aria-hidden']).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])
    presence.update(false)
    expect(leases).toHaveLength(1)

    h.api().setOpen(true)
    expect(leases[0]!.settled).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])

    h.api().setOpen(false)
    presence.update(false)
    expect(leases).toHaveLength(2)
    leases[1]!.done()
    expect(h.config.layerRegistry.list()).toHaveLength(0)

    stopExit()
    presence.dispose()
  })
})

describe('受控值', () => {
  it('宿主不写回则界面纹丝不动，回调照发；写回后才跟着走', () => {
    const onValueChange = vi.fn()
    const h = open({ value: '13:45', onValueChange })
    h.trigger.click()
    h.option('hour', '09').click()
    expect(h.value()).toEqual(['13:45'])
    expect(h.segment('hour').textContent).toBe('13')
    expect(onValueChange).toHaveBeenCalledWith({ value: ['09:45'] })
    h.setProps({ value: '09:45' })
    expect(h.segment('hour').textContent).toBe('09')
    expect(h.option('hour', '09').getAttribute('aria-selected')).toBe('true')
  })

  it('setValue 走一遍解析：写坏的串等同于清空', () => {
    const h = open({ defaultValue: '13:45' })
    h.api().setValue(['25:00'])
    expect(h.value()).toEqual([])
    h.api().setValue(['09:05'])
    expect(h.value()).toEqual(['09:05'])
  })
})

describe('快捷选项', () => {
  const pick = (h: Harness, value: string): void => {
    (h.api().getPresetProps({ value }) as { onClick: () => void }).onClick()
  }

  it('作者写的时刻归一成组件的值形状：精度到分时 09:00:30 与 09:00 是同一条', () => {
    const h = mount({ defaultValue: '09:00', presets: [{ value: '09:00:30', label: '上班' }, { value: '13:45:30', label: '午后' }] })
    expect(h.api().presets.map(p => [p.time, p.selected])).toEqual([['09:00', true], ['13:45', false]])
    pick(h, '13:45:30')
    expect(h.value()).toEqual(['13:45'])
  })

  it('越界、解析不了的按不下去；步进只裁列表，不拦快捷选项', () => {
    const h = mount({ min: '08:00', max: '18:00', timeStep: { minute: 15 }, presets: [
      { value: '07:00', label: '界外' },
      { value: 'noon', label: '解析不了' },
      { value: '09:07', label: '不在步进上也能按' },
    ] })
    expect(h.api().presets.map(p => p.disabled)).toEqual([true, true, false])
    pick(h, '07:00')
    expect(h.value()).toEqual([])
    pick(h, '09:07')
    expect(h.value()).toEqual(['09:07'])
  })

  it('tab 落点落在命中且按得下的那条上', () => {
    const h = mount({ presets: [{ value: '09:00', label: '上班', disabled: true }, { value: '18:00', label: '下班' }] })
    const tabs = h.api().presets.map(p => (h.api().getPresetProps({ value: p.value }) as { tabindex: number }).tabindex)
    expect(tabs).toEqual([-1, 0])
  })
})

describe('按压通道：Space / Enter 与触屏按住投影 data-pressed', () => {
  const key = (el: HTMLElement, type: 'keydown' | 'keyup', k: string): void => {
    el.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }))
  }
  const pointer = (el: HTMLElement, type: string, pointerType: string): PointerEvent => {
    const event = new PointerEvent(type, { pointerType, bubbles: true, cancelable: true })
    el.dispatchEvent(event)
    return event
  }
  const pressed = (el: HTMLElement): boolean => el.hasAttribute('data-pressed')
  /** 夹具不渲染快捷选项列，直接拿 getter 的处理器驱动。 */
  type Handlers = Record<string, (e?: unknown) => void> & { 'data-pressed'?: string }
  const presetProps = (h: Harness, value: string): Handlers => h.api().getPresetProps({ value }) as unknown as Handlers
  const fakeKey = (k: string): KeyboardEventInit => ({ key: k, repeat: false, isComposing: false })

  it('触发钮：keydown 在场、keyup 撤下；失焦撤下；触屏按下在场、抬起 / 取消撤下；鼠标不走这一路；按住本身不开合', () => {
    const h = open()
    expect(pressed(h.trigger)).toBe(false)
    key(h.trigger, 'keydown', ' ')
    expect(pressed(h.trigger)).toBe(true)
    key(h.trigger, 'keyup', ' ')
    expect(pressed(h.trigger)).toBe(false)
    key(h.trigger, 'keydown', 'Enter')
    expect(pressed(h.trigger)).toBe(true)
    h.trigger.dispatchEvent(new FocusEvent('blur'))
    expect(pressed(h.trigger)).toBe(false)
    pointer(h.trigger, 'pointerdown', 'touch')
    expect(pressed(h.trigger)).toBe(true)
    pointer(h.trigger, 'pointercancel', 'touch')
    expect(pressed(h.trigger)).toBe(false)
    pointer(h.trigger, 'pointerdown', 'touch')
    expect(pressed(h.trigger)).toBe(true)
    pointer(h.trigger, 'pointerup', 'touch')
    expect(pressed(h.trigger)).toBe(false)
    pointer(h.trigger, 'pointerdown', 'mouse')
    expect(pressed(h.trigger)).toBe(false)
    expect(h.state()).toBe('closed')
  })

  it('清空钮：按住投影且不清值，触屏按下仍拦掉默认聚焦', () => {
    const h = open({ defaultValue: '09:30' })
    key(h.clear, 'keydown', 'Enter')
    expect(pressed(h.clear)).toBe(true)
    expect(pressed(h.trigger)).toBe(false)
    // 另一个部件的 keyup 松不开正按着的这个
    key(h.trigger, 'keyup', 'Enter')
    expect(pressed(h.clear)).toBe(true)
    key(h.clear, 'keyup', 'Enter')
    expect(pressed(h.clear)).toBe(false)
    expect(pointer(h.clear, 'pointerdown', 'touch').defaultPrevented).toBe(true)
    expect(pressed(h.clear)).toBe(true)
    pointer(h.clear, 'pointerup', 'touch')
    expect(pressed(h.clear)).toBe(false)
    expect(h.value()).toEqual(['09:30'])
  })

  it('时间格：按住投影，按 key 只亮那一格；Escape 收起浮层时一并撤下', async () => {
    const h = open({ defaultValue: '09:30' })
    h.trigger.click()
    expect(h.state()).toBe('open')
    // 消解层参与者延后一枚微任务武装，得让出一拍才收得到 Escape
    await new Promise(resolve => setTimeout(resolve, 0))
    const nine = h.option('hour', '09')
    const ten = h.option('hour', '10')
    pointer(nine, 'pointerdown', 'touch')
    expect(pressed(nine)).toBe(true)
    expect(pressed(ten)).toBe(false)
    pointer(nine, 'pointerup', 'touch')
    expect(pressed(nine)).toBe(false)
    // 键盘按住：keydown 冒泡到 content 会把焦点格写进段，选中不收起，按压面仍在
    ten.focus()
    key(ten, 'keydown', ' ')
    expect(pressed(ten)).toBe(true)
    expect(h.value()).toEqual(['10:30'])
    expect(h.state()).toBe('open')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(h.state()).toBe('closed')
    expect(pressed(ten)).toBe(false)
  })

  it('快捷选项：按住投影；Enter 写值收起后由展开态的 exit 松开', () => {
    const h = open({ defaultOpen: true, presets: [{ value: '09:00', label: '上班' }, { value: '18:00', label: '下班' }] })
    presetProps(h, '09:00').onKeyDown!(fakeKey('Enter'))
    expect(presetProps(h, '09:00')['data-pressed']).toBe('')
    expect(presetProps(h, '18:00')['data-pressed']).toBeUndefined()
    presetProps(h, '09:00').onKeyUp!(fakeKey('Enter'))
    expect(presetProps(h, '09:00')['data-pressed']).toBeUndefined()
    presetProps(h, '09:00').onKeyDown!(fakeKey('Enter'))
    presetProps(h, '09:00').onClick!()
    expect(h.value()).toEqual(['09:00'])
    expect(h.state()).toBe('closed')
    expect(presetProps(h, '09:00')['data-pressed']).toBeUndefined()
  })

  it('不进：整体禁用谁都不进；只读时清空钮、格与快捷选项不进（触发钮照常展开，照有回执）；越界的格与禁用的快捷选项不进', () => {
    const disabled = open({ disabled: true, defaultValue: '09:30', defaultOpen: true, presets: [{ value: '09:00', label: '上班' }] })
    key(disabled.trigger, 'keydown', ' ')
    pointer(disabled.trigger, 'pointerdown', 'touch')
    key(disabled.clear, 'keydown', ' ')
    pointer(disabled.option('hour', '09'), 'pointerdown', 'touch')
    presetProps(disabled, '09:00').onKeyDown!(fakeKey('Enter'))
    expect(pressed(disabled.trigger)).toBe(false)
    expect(pressed(disabled.clear)).toBe(false)
    expect(pressed(disabled.option('hour', '09'))).toBe(false)
    expect(presetProps(disabled, '09:00')['data-pressed']).toBeUndefined()

    const readOnly = open({ readOnly: true, defaultValue: '09:30', defaultOpen: true, presets: [{ value: '09:00', label: '上班' }] })
    key(readOnly.clear, 'keydown', ' ')
    pointer(readOnly.option('hour', '09'), 'pointerdown', 'touch')
    presetProps(readOnly, '09:00').onKeyDown!(fakeKey('Enter'))
    expect(pressed(readOnly.clear)).toBe(false)
    expect(pressed(readOnly.option('hour', '09'))).toBe(false)
    expect(presetProps(readOnly, '09:00')['data-pressed']).toBeUndefined()
    key(readOnly.trigger, 'keydown', ' ')
    expect(pressed(readOnly.trigger)).toBe(true)
    key(readOnly.trigger, 'keyup', ' ')

    const bounded = open({ defaultOpen: true, min: '09:00', max: '18:00', presets: [{ value: '07:00', label: '界外' }, { value: '12:00', label: '午饭', disabled: true }] })
    expect(bounded.option('hour', '08').getAttribute('aria-disabled')).toBe('true')
    pointer(bounded.option('hour', '08'), 'pointerdown', 'touch')
    expect(pressed(bounded.option('hour', '08'))).toBe(false)
    presetProps(bounded, '07:00').onKeyDown!(fakeKey('Enter'))
    presetProps(bounded, '12:00').onKeyDown!(fakeKey('Enter'))
    expect(presetProps(bounded, '07:00')['data-pressed']).toBeUndefined()
    expect(presetProps(bounded, '12:00')['data-pressed']).toBeUndefined()
    // 没有值时清空钮藏着
    key(bounded.clear, 'keydown', ' ')
    expect(pressed(bounded.clear)).toBe(false)
  })

  it('按住途中转入禁用 / 只读或值被清空：部件随即失效，不会再来 keyup，按压面由机器自己收', () => {
    const inert = open({ defaultValue: '09:30' })
    key(inert.trigger, 'keydown', 'Enter')
    expect(pressed(inert.trigger)).toBe(true)
    // 只读不拦触发钮
    inert.setProps({ readOnly: true })
    expect(pressed(inert.trigger)).toBe(true)
    inert.setProps({ disabled: true })
    expect(pressed(inert.trigger)).toBe(false)

    const readOnly = open({ defaultValue: '09:30', defaultOpen: true })
    pointer(readOnly.option('hour', '09'), 'pointerdown', 'touch')
    expect(pressed(readOnly.option('hour', '09'))).toBe(true)
    readOnly.setProps({ readOnly: true })
    expect(pressed(readOnly.option('hour', '09'))).toBe(false)

    const cleared = open({ defaultValue: '09:30' })
    key(cleared.clear, 'keydown', 'Enter')
    expect(pressed(cleared.clear)).toBe(true)
    cleared.api().clear()
    expect(cleared.value()).toEqual([])
    expect(cleared.clear.hidden).toBe(true)
    expect(pressed(cleared.clear)).toBe(false)

    // 「添加」收完这一个就已选过、按不下去了
    const added = open({ multiple: true })
    added.trigger.click()
    added.option('hour', '09').click()
    added.option('minute', '30').click()
    const confirm = (): Handlers => added.api().getConfirmTriggerProps() as unknown as Handlers
    confirm().onKeyDown!(fakeKey('Enter'))
    expect(confirm()['data-pressed']).toBe('')
    confirm().onClick!()
    expect(added.value()).toEqual(['09:30'])
    expect(confirm().disabled).toBe(true)
    expect(confirm()['data-pressed']).toBeUndefined()
  })
})

describe('多选：列上拼草稿，按「添加」收进值，选中的时刻排成标签', () => {
  type Handler = (event: unknown) => void
  const props = (h: Harness, getter: (api: TimePickerApi) => unknown): Record<string, unknown> => getter(h.api()) as Record<string, unknown>

  it('列上点选只改草稿不写值；「添加」把草稿收进值，浮层不收、草稿留着，改一列就能接着添', () => {
    const changes: string[][] = []
    const h = open({ multiple: true, onValueChange: d => changes.push(d.value) })
    h.trigger.click()
    h.option('hour', '09').click()
    h.option('minute', '30').click()
    expect(h.value()).toEqual([])
    expect(h.api().draftValue).toBe('09:30')
    ;(props(h, api => api.getConfirmTriggerProps()).onClick as Handler)(new MouseEvent('click'))
    expect(h.value()).toEqual(['09:30'])
    expect(h.api().open).toBe(true)
    h.option('minute', '00').click()
    h.api().add()
    expect(h.value()).toEqual(['09:00', '09:30'])
    expect(changes).toEqual([['09:30'], ['09:00', '09:30']])
  })

  it('「添加」只在草稿填全、没选过、没满时可按；单选时整个收起', () => {
    const h = open({ multiple: true, maxSelected: 1 })
    h.trigger.click()
    expect(props(h, api => api.getConfirmTriggerProps()).disabled).toBe(true)
    h.option('hour', '09').click()
    h.option('minute', '30').click()
    expect(h.api().canAdd).toBe(true)
    h.api().add()
    expect(h.api().canAdd).toBe(false)
    expect(props(h, api => api.getConfirmTriggerProps()).disabled).toBe(true)
    expect((open({}).api().getConfirmTriggerProps() as Record<string, unknown>).hidden).toBe(true)
  })

  it('底栏只是一块通栏操作区：带本组件的 scope 与 part，不报角色、不占 Tab 位、不随单选多选收起', () => {
    for (const multiple of [false, true]) {
      const footer = open({ multiple }).api().getFooterProps() as Record<string, unknown>
      expect(footer['data-scope']).toBe('time-picker')
      expect(footer['data-part']).toBe('footer')
      expect(footer.role).toBeUndefined()
      expect(footer.tabindex).toBeUndefined()
      expect(footer.hidden).toBeUndefined()
    }
  })

  it('快捷选项点一下切换选中，浮层不收', () => {
    const h = open({ multiple: true, presets: [{ value: '09:00', label: '上班' }, { value: '18:00', label: '下班' }] })
    h.trigger.click()
    ;(props(h, api => api.getPresetProps({ value: '18:00' })).onClick as Handler)(new MouseEvent('click'))
    ;(props(h, api => api.getPresetProps({ value: '09:00' })).onClick as Handler)(new MouseEvent('click'))
    expect(h.value()).toEqual(['09:00', '18:00'])
    expect(h.api().presets.every(preset => preset.selected)).toBe(true)
    ;(props(h, api => api.getPresetProps({ value: '09:00' })).onClick as Handler)(new MouseEvent('click'))
    expect(h.value()).toEqual(['18:00'])
    expect(h.api().open).toBe(true)
  })

  it('选中的时刻排成标签，段位收起；删除钮摘掉那一个，触发钮上退格摘掉最后一个', () => {
    const h = mount({ multiple: true, defaultValue: ['08:00', '12:30', '18:00'], locale: 'zh-CN', hourCycle: 24 })
    expect(h.api().tags.map(tag => tag.label)).toEqual(['08:00', '12:30', '18:00'])
    expect(props(h, api => api.getSegmentGroupProps()).hidden).toBe(true)
    expect(props(h, api => api.getTagListProps()).hidden).toBeUndefined()
    ;(props(h, api => api.getItemDeleteTriggerProps({ value: '12:30' })).onClick as Handler)(new MouseEvent('click'))
    expect(h.value()).toEqual(['08:00', '18:00'])
    const event = new KeyboardEvent('keydown', { key: 'Backspace', cancelable: true })
    ;(props(h, api => api.getTriggerProps()).onKeyDown as Handler)(event)
    expect(event.defaultPrevented).toBe(true)
    expect(h.value()).toEqual(['08:00'])
  })

  it('12 小时制的标签按 locale 带上下午；超过 maxTagCount 的折进 +N', () => {
    const api = mount({ multiple: true, maxTagCount: 1, defaultValue: ['13:45', '09:00'], locale: 'en-US', hourCycle: 12 }).api()
    expect(api.tags).toHaveLength(1)
    expect(api.tags[0]!.label).toMatch(/01:45\sPM/)
    expect(api.overflowText).toBe('+1')
  })

  it('表单出口：一个选中值一份同名输入；宿主写进来的值归一、去重并按时刻升序', () => {
    const h = mount({ multiple: true, name: 'slots' })
    h.api().setValue(['18:00', '09:00:30', '18:00', 'bad'])
    expect(h.value()).toEqual(['09:00', '18:00'])
    expect((h.api().getHiddenInputProps({ value: '18:00' }) as Record<string, unknown>).value).toBe('18:00')
  })
})

describe('time-picker 整条占位', () => {
  const group = (h: Harness): Record<string, unknown> => h.api().getSegmentGroupProps() as Record<string, unknown>
  const segmentHandlers = (h: Harness): Record<string, () => void> => h.api().getSegmentProps({ segment: 'hour' }) as unknown as Record<string, () => void>

  it('一段都没填、焦点不在段上时段组带占位；焦点进到段上撤下，离开又回来', () => {
    const h = mount({ placeholder: '请选择开始时间' })
    expect(group(h)['data-placeholder-text']).toBe('请选择开始时间')
    expect(group(h)['data-placeholder-shown']).toBe('')
    segmentHandlers(h).onFocus!()
    expect(group(h)['data-placeholder-shown']).toBeUndefined()
    segmentHandlers(h).onBlur!()
    expect(group(h)['data-placeholder-shown']).toBe('')
  })

  it('有值时不露占位；不给 placeholder 时两个属性都不写', () => {
    expect(group(mount({ placeholder: '请选择开始时间', defaultValue: '09:30' }))['data-placeholder-shown']).toBeUndefined()
    const bare = group(mount())
    expect(bare['data-placeholder-text']).toBeUndefined()
    expect(bare['data-placeholder-shown']).toBeUndefined()
  })

  it('多选：没有选中值时标签行带占位，段组不露；选了一个即撤下', () => {
    const empty = mount({ placeholder: '请选择时间', multiple: true }).api()
    expect((empty.getTagListProps() as Record<string, unknown>)['data-placeholder-text']).toBe('请选择时间')
    expect((empty.getTagListProps() as Record<string, unknown>)['data-placeholder-shown']).toBe('')
    expect((empty.getSegmentGroupProps() as Record<string, unknown>)['data-placeholder-shown']).toBeUndefined()
    const picked = mount({ placeholder: '请选择时间', multiple: true, defaultValue: ['09:30'] }).api()
    expect((picked.getTagListProps() as Record<string, unknown>)['data-placeholder-shown']).toBeUndefined()
  })
})

describe('timePickerStructure', () => {
  const parts = (nodes: readonly StructureChild[]): string[] => nodes.map(node => ('part' in node ? node.part : 'literal' in node ? `literal:${node.literal}` : 'instance'))

  it('单选：标题（原生 label）、盒里的段组与两颗钮、表单影子、浮层里按精度铺的各列', () => {
    const api = mount({ defaultValue: '09:30' }).api()
    const nodes = timePickerStructure(api, { label: '开始时间' })
    expect(parts(nodes)).toEqual(['label', 'control', 'hidden-input', 'positioner'])
    expect(nodes[0]).toMatchObject({ tag: 'label', text: '开始时间' })
    const control = nodes[1]!.children! as StructureNode[]
    expect(parts(control)).toEqual(['segment-group', 'clear-trigger', 'trigger'])
    expect(parts(control[0]!.children!)).toEqual(['segment', 'literal::', 'segment'])
    expect(control[0]!.children![0]).toMatchObject({ attrs: { segment: 'hour' } })
    const content = (nodes[3]!.children![0] as StructureNode).children! as StructureNode[]
    expect(parts(content)).toEqual(['column', 'column'])
    expect(content.map(column => column.attrs?.unit)).toEqual(['hour', 'minute'])
    expect(content[0]!.children!.length).toBe(24)
  })

  it('到秒的 12 小时制：时分秒之间是冒号、上下午段前是空格，格的文字取 getItemText', () => {
    const api = mount({ granularity: 'second', hourCycle: 12 }).api()
    const nodes = timePickerStructure(api)
    const group = ((nodes[0]!.children! as StructureNode[])[0]!).children!
    expect(parts(group)).toEqual(['segment', 'literal::', 'segment', 'literal::', 'segment', 'literal: ', 'segment'])
    const content = (nodes.at(-1)!.children![0] as StructureNode).children! as StructureNode[]
    const dayPeriod = content.at(-1)!
    expect(dayPeriod.attrs?.unit).toBe('dayPeriod')
    expect((dayPeriod.children! as StructureNode[]).map(item => item.text)).toEqual(['00', '01'].map(value => api.getItemText({ unit: 'dayPeriod', value })))
  })

  it('多选与快捷选项：盒里换成带删除钮的标签行，浮层里先铺快捷选项，各列之后是底栏的添加钮', () => {
    const api = mount({ multiple: true, defaultValue: ['09:00', '14:30'], presets: [{ value: '09:00', label: '上班' }] }).api()
    const nodes = timePickerStructure(api, { slotted: name => name === 'label' })
    expect(nodes[0]).toMatchObject({ tag: 'label', slot: { name: 'label' } })
    const control = nodes[1]!.children! as StructureNode[]
    expect(parts(control)).toEqual(['tag-list', 'clear-trigger', 'trigger'])
    const tags = control[0]!.children! as StructureNode[]
    expect(parts(tags)).toEqual(['tag', 'tag', 'overflow-tag'])
    expect(tags.every(tag => tag.component === 'tag')).toBe(true)
    expect(parts(tags[0]!.children!)).toEqual(['tag-label', 'item-delete-trigger'])
    const content = (nodes.at(-1)!.children![0] as StructureNode).children! as StructureNode[]
    expect(parts(content)).toEqual(['preset-group', 'column', 'column', 'footer'])
    expect(content.at(-1)!.children![0]).toMatchObject({ part: 'confirm-trigger', text: api.translations.confirmTrigger })
  })
})

describe('timePickerMachine 关闭原因', () => {
  // 收起意图带上这一次是怎么关的：取消（esc / 层外）常要回滚草稿，选完与「我填完了」不用
  const reasons = (fn: ReturnType<typeof vi.fn>) =>
    fn.mock.calls.map(c => c[0] as { open: boolean, reason?: string }).filter(d => !d.open).map(d => d.reason)
  const yieldTurn = () => new Promise(resolve => setTimeout(resolve, 0))

  it('escape 报 esc，层外按下报 interact-outside', async () => {
    const onOpenChange = vi.fn()
    const h = open({ onOpenChange })
    h.trigger.click()
    // 本层参与者延后一枚微任务武装，得让出一拍
    await yieldTurn()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(h.state()).toBe('closed')
    h.trigger.click()
    await yieldTurn()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(h.state()).toBe('closed')
    expect(reasons(onOpenChange)).toEqual(['esc', 'interact-outside'])
  })

  it('再点时钟钮、再点输入行、段位上按 Enter 都报 close-trigger', () => {
    const onOpenChange = vi.fn()
    const h = open({ onOpenChange })
    h.trigger.click()
    h.trigger.click()
    h.trigger.click()
    h.control.click()
    h.trigger.click()
    pressKey(h.segment('hour'), 'Enter')
    expect(h.state()).toBe('closed')
    expect(reasons(onOpenChange)).toEqual(['close-trigger', 'close-trigger', 'close-trigger'])
  })

  it('点快捷选项随之收起报 selection，setOpen(false) 报 programmatic，展开不带原因', () => {
    const onOpenChange = vi.fn()
    const h = open({ onOpenChange, defaultOpen: true, presets: [{ value: '09:00', label: '快捷' }] })
    ;(h.api().getPresetProps({ value: '09:00' }) as { onClick: () => void }).onClick()
    expect(h.value()).toEqual(['09:00'])
    h.api().setOpen(true)
    h.api().setOpen(false)
    expect(reasons(onOpenChange)).toEqual(['selection', 'programmatic'])
    expect(onOpenChange.mock.calls.map(c => c[0]).filter(d => d.open)).toEqual([{ open: true }])
  })
})

describe('clearable', () => {
  const partsOf = (nodes: readonly unknown[]): string[] => nodes.map(node => (node && typeof node === 'object' && 'part' in node ? String(node.part) : ''))
  const controlParts = (nodes: readonly unknown[]): string[] => {
    const control = nodes.find(node => node && typeof node === 'object' && 'part' in node && node.part === 'control') as { children?: readonly unknown[] } | undefined
    return partsOf(control?.children ?? [])
  }

  it('写 false：有值也收起清空钮、clear() 拦下、标准结构不铺；setValue([]) 照旧清得掉', () => {
    const h = open({ defaultValue: '09:30', clearable: false })
    expect(h.clear.hidden).toBe(true)
    expect([h.api().clearable, h.api().canClear]).toEqual([false, false])
    h.api().clear()
    expect(h.value()).toEqual(['09:30'])
    expect(controlParts(timePickerStructure(h.api()))).not.toContain('clear-trigger')
    h.api().setValue([])
    expect(h.value()).toEqual([])
  })

  it('缺省开着', () => {
    const h = open({ defaultValue: '09:30' })
    expect(h.clear.hidden).toBe(false)
    expect(controlParts(timePickerStructure(h.api()))).toContain('clear-trigger')
  })
})
