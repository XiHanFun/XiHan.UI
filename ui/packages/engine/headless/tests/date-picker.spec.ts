// @vitest-environment jsdom
import type { Anchor, PositionEnginePort, PositionOptions, PositionResult, RuntimeConfig } from '@xihan-ui/core'
import type { ExitLease, PresenceHandle } from '@xihan-ui/core/presence'
import type { VanillaRuntime } from '@xihan-ui/core/vanilla'
import type { DatePickerApi, DatePickerSchema, DatePickerServices, DatePickerTimeUnit } from '../src/date-picker'
import type { StructureChild, StructureNode } from '../src/shared/structure/structure'
import { createCounterIdGenerator, createRuntimeConfig, createScope, createService, normalizeProps } from '@xihan-ui/core'
import { createPresence } from '@xihan-ui/core/presence'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { calendarPickerMachine } from '../src/calendar-picker'
import { dateFieldMachine } from '../src/date-field'
import {
  connectDatePicker,
  datePickerCalendarProps,
  datePickerFieldProps,
  datePickerMachine,
  datePickerSegmentSet,
  datePickerStructure,
  findDatePickerCellEl,
} from '../src/date-picker'

type Props = DatePickerSchema['props']

/** 段位节点数：作者写足六个，精度用不上的那几个由连接层收起、不卸载。 */
const SEGMENT_NODES = 6

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()
const BOOLEAN_ATTRS = new Set(['disabled', 'hidden', 'readonly', 'required'])
// 隐藏输入的 value 只能走 DOM property：与 WC 侧的 spreader 同一套规则
const PROP_KEYS = new Set(['value'])

/**
 * 最小 spread：与 WC 侧同一套翻译规则（on 之后全小写做事件名，布尔属性 toggle，value 落 property）。
 * 有它才跑得到真实事件流——纯粹比对 connect 的返回值只能验静态属性，
 * 「敲满一段之后焦点落在哪一格」这类事实必须有活 DOM 才立得住。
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

interface MountOptions {
  /** 定位引擎；不给即缺省，机器照常转移但不产出位置结果。 */
  position?: PositionEnginePort
  /** 本层被移出层栈时调一次，用来记拆除顺序。 */
  onLayerDispose?: () => void
  /** 注入真实 Presence，验证行为资源延迟到视觉退场完成后释放。 */
  withPresence?: boolean
}

interface Harness {
  api: () => DatePickerApi
  config: RuntimeConfig
  presence: PresenceHandle | null
  root: HTMLElement
  label: HTMLElement
  control: HTMLElement
  input: HTMLElement
  trigger: HTMLButtonElement
  clear: HTMLButtonElement
  content: HTMLElement
  calendarEl: HTMLElement
  grid: HTMLElement
  heading: HTMLElement
  prev: HTMLButtonElement
  next: HTMLButtonElement
  hiddenInput: HTMLInputElement
  segments: () => HTMLElement[]
  /** 段位的可见文字，文档序。 */
  /** 某一列的容器与逐格节点；没开 showTime 时列仍在但带 hidden。 */
  timeColumn: (unit: DatePickerTimeUnit) => { col: HTMLElement, items: Map<string, HTMLElement> }
  segmentTexts: () => string[]
  /** 当前渲染出来的某一天的 cell-trigger；不在这个月的网格里就抛。 */
  cell: (value: string) => HTMLElement
  /** 同一天的 cell（外层 gridcell）。 */
  gridcell: (value: string) => HTMLElement
  /** 网格里全部日期的 ISO 串，文档序。 */
  rendered: () => string[]
  setProps: (next: Partial<Props>) => void
  state: () => string
  value: () => string[]
  focusedValue: () => string | null
  returnFocus: () => boolean
  /** 被定位的浮层容器。 */
  positioner: HTMLElement
  position: () => PositionResult | null
  /** 换掉锚点 / 浮层 ref，用来验它们缺席时不挂订阅。 */
  setRef: (key: 'getAnchorEl' | 'getFloatingEl', value: () => HTMLElement | null) => void
}

const runtimes: VanillaRuntime[] = []

/**
 * 挂载一台完整的日期选择器：编排机 + 内嵌日历 + 内嵌分段输入共用一个运行时与一份 scope，
 * 网格随聚焦日重画——这正是作者该做的事（连接层只给数据，不生成节点）。
 * 重画只在「这个月的日期集合真的换了」时发生，与 Vue 的 keyed diff 同语义。
 */
function mount(initial: Partial<Props> = {}, options: MountOptions = {}): Harness {
  const doc = document
  const runtime = createVanillaRuntime()
  runtimes.push(runtime)
  // props 挂在 signal 上：布尔态受控（open）靠 watch 里的 track 回写，
  // 而 track 只在有值真的变过时才复查——直接改一个普通对象，宿主的写回就被静默吞掉了
  const props = runtime.signal<Partial<Props>>({ locale: 'zh-CN', timeZone: 'UTC', ...initial })

  const idGen = createCounterIdGenerator()
  const scope = createScope(null, idGen)

  const root = doc.createElement('div')
  const label = doc.createElement('span')
  label.textContent = '截止日期'
  const control = doc.createElement('div')
  const input = doc.createElement('div')
  const segmentEls = Array.from({ length: SEGMENT_NODES }, () => doc.createElement('div'))
  input.append(...segmentEls)
  const clear = doc.createElement('button')
  const trigger = doc.createElement('button')
  control.append(input, clear, trigger)
  const hiddenInput = doc.createElement('input')
  const positioner = doc.createElement('div')
  const content = doc.createElement('div')
  const calendarEl = doc.createElement('div')
  const header = doc.createElement('div')
  const prev = doc.createElement('button')
  const heading = doc.createElement('div')
  const next = doc.createElement('button')
  header.append(prev, heading, next)
  const grid = doc.createElement('div')
  const gridHead = doc.createElement('div')
  const headRow = doc.createElement('div')
  const weekDayEls = Array.from({ length: 7 }, () => doc.createElement('span'))
  headRow.append(...weekDayEls)
  gridHead.appendChild(headRow)
  const gridBody = doc.createElement('div')
  grid.append(gridHead, gridBody)
  calendarEl.append(header, grid)
  content.appendChild(calendarEl)
  // showTime 的时间列：作者照 timeColumns 铺，收起时由连接层打 hidden
  const timeWrap = doc.createElement('div')
  content.appendChild(timeWrap)
  positioner.appendChild(content)
  root.append(label, control, hiddenInput, positioner)
  doc.body.appendChild(root)

  // 顺序要紧：内嵌机器的 props 都从编排机现读，编排机必须先立起来
  const rootService = createService(datePickerMachine, { props: () => props.get(), runtime, scope })
  const calendarService = createService(calendarPickerMachine, {
    props: () => datePickerCalendarProps(rootService),
    runtime,
    scope,
  })
  const fieldService = createService(dateFieldMachine, {
    props: () => datePickerFieldProps(rootService),
    runtime,
    scope,
  })
  const services: DatePickerServices = {
    root: rootService,
    calendar: calendarService,
    field: fieldService,
  }

  const config: RuntimeConfig = createRuntimeConfig({ scope, idGenerator: idGen })
  const presence = options.withPresence
    ? createPresence({ open: (initial.open ?? initial.defaultOpen) ?? false, onRenderedChange: () => {} })
    : null
  rootService.refs.set('config', config)
  rootService.refs.set('presence', presence)
  rootService.refs.set('registerLayer', () => {
    const handle = config.layerRegistry.register({
      kind: 'popover',
      node: () => content,
      // 整个输入行记为本层分支：点 trigger 算层内交互，开合交给它自己切换。
      // 否则同一次点击先被判为层外交互关一次、再被 click 打开一次，等于关不掉
      branches: () => [control],
      isModal: () => false,
      surfaces: () => [],
    })
    return {
      layer: handle.layer,
      dispose: () => {
        handle.dispose()
        options.onLayerDispose?.()
      },
    }
  })
  if (options.position)
    rootService.refs.set('position', options.position)
  rootService.refs.set('getAnchorEl', () => control)
  rootService.refs.set('getFloatingEl', () => positioner)
  rootService.refs.set('getContentEl', () => content)
  calendarService.refs.set('getGridEl', () => grid)

  const timeEls = new Map<DatePickerTimeUnit, { col: HTMLElement, items: Map<string, HTMLElement> }>()
  let timePainted = ''
  const triggers = new Map<string, HTMLElement>()
  const cells = new Map<string, HTMLElement>()
  let painted = ''

  const rebuild = (weeks: readonly (readonly { start: string }[])[]): void => {
    gridBody.textContent = ''
    triggers.clear()
    cells.clear()
    for (const week of weeks) {
      const row = doc.createElement('div')
      for (const day of week) {
        const cell = doc.createElement('div')
        const cellTrigger = doc.createElement('div')
        cellTrigger.textContent = day.start.slice(-2)
        cell.appendChild(cellTrigger)
        row.appendChild(cell)
        cells.set(day.start, cell)
        triggers.set(day.start, cellTrigger)
      }
      gridBody.appendChild(row)
    }
  }

  const render = (): void => {
    const api = connectDatePicker(services, normalizeProps)
    const key = api.calendar.weeks.map(w => w.map(d => d.start).join()).join('|')
    if (key !== painted) {
      painted = key
      rebuild(api.calendar.weeks)
    }
    spread(root, api.getRootProps() as Record<string, unknown>)
    spread(label, api.getLabelProps() as Record<string, unknown>)
    spread(control, api.getControlProps() as Record<string, unknown>)
    spread(input, api.getSegmentGroupProps() as Record<string, unknown>)
    spread(clear, api.getClearTriggerProps() as Record<string, unknown>)
    spread(trigger, api.getTriggerProps() as Record<string, unknown>)
    spread(hiddenInput, api.field.getHiddenInputProps() as Record<string, unknown>)
    segmentEls.forEach((el, index) => {
      spread(el, api.field.getSegmentProps({ index }) as Record<string, unknown>)
      // 段位的文字归适配器写：连接层只管属性与事件
      el.textContent = api.field.segments[index]?.text ?? ''
    })
    // 时间列逐列铺：列数与选项数由 granularity 决定，变了就重建
    const timeKey = api.timeColumns.map(c => `${c.unit}:${c.options.length}`).join('|')
    if (timeKey !== timePainted) {
      timePainted = timeKey
      timeWrap.textContent = ''
      timeEls.clear()
      for (const column of api.timeColumns) {
        const col = doc.createElement('div')
        const items = new Map<string, HTMLElement>()
        for (const option of column.options) {
          const item = doc.createElement('div')
          item.textContent = option
          col.appendChild(item)
          items.set(option, item)
        }
        timeWrap.appendChild(col)
        timeEls.set(column.unit, { col, items })
      }
    }
    for (const [unit, { col, items }] of timeEls) {
      spread(col, api.getTimeColumnProps({ unit }) as Record<string, unknown>)
      for (const [value, el] of items)
        spread(el, api.getTimeItemProps({ unit, value }) as Record<string, unknown>)
    }
    spread(positioner, api.getPositionerProps() as Record<string, unknown>)
    spread(content, api.getContentProps() as Record<string, unknown>)
    spread(calendarEl, api.getCalendarProps() as Record<string, unknown>)
    spread(header, api.calendar.getHeaderProps() as Record<string, unknown>)
    spread(prev, api.calendar.getPrevTriggerProps() as Record<string, unknown>)
    spread(heading, api.calendar.getHeadingProps() as Record<string, unknown>)
    heading.textContent = api.calendar.headingLabel
    spread(next, api.calendar.getNextTriggerProps() as Record<string, unknown>)
    spread(grid, api.calendar.getGridProps() as Record<string, unknown>)
    spread(gridHead, api.calendar.getGridHeadProps() as Record<string, unknown>)
    spread(headRow, api.calendar.getWeekRowProps() as Record<string, unknown>)
    weekDayEls.forEach((el, i) => spread(el, api.calendar.getWeekDayProps({ value: i }) as Record<string, unknown>))
    spread(gridBody, api.calendar.getGridBodyProps() as Record<string, unknown>)
    for (const row of Array.from(gridBody.children))
      spread(row as HTMLElement, api.calendar.getWeekRowProps() as Record<string, unknown>)
    for (const [value, cell] of cells)
      spread(cell, api.calendar.getCellProps({ value }) as Record<string, unknown>)
    for (const [value, cellTrigger] of triggers)
      spread(cellTrigger, api.calendar.getCellTriggerProps({ value }) as Record<string, unknown>)
  }

  runtime.start()
  // 任一 cell 变化即重渲，与两个适配器同语义（受控时内部不写值，因此也不会重渲——
  // 那一路要宿主自己写回 props，由 setProps 承担）
  runtime.subscribe(render)
  render()

  return {
    api: () => connectDatePicker(services, normalizeProps),
    config,
    presence,
    root,
    label,
    control,
    input,
    trigger: trigger as HTMLButtonElement,
    clear: clear as HTMLButtonElement,
    content,
    calendarEl,
    grid,
    heading,
    prev: prev as HTMLButtonElement,
    next: next as HTMLButtonElement,
    hiddenInput: hiddenInput as HTMLInputElement,
    segments: () => segmentEls,
    segmentTexts: () => segmentEls.map(el => el.textContent ?? ''),
    cell: (value) => {
      const el = triggers.get(value)
      if (!el)
        throw new Error(`网格里没有 ${value} 这一格（当前展示 ${heading.textContent}）`)
      return el
    },
    gridcell: (value) => {
      const el = cells.get(value)
      if (!el)
        throw new Error(`网格里没有 ${value} 这一格（当前展示 ${heading.textContent}）`)
      return el
    },
    rendered: () => [...triggers.keys()],
    setProps: (next2) => {
      props.set({ ...props.get(), ...next2 })
      render()
    },
    timeColumn: (unit: DatePickerTimeUnit) => {
      const found = timeEls.get(unit)
      if (!found)
        throw new Error(`没有 ${unit} 这一列（此刻 timeColumns 是 ${[...timeEls.keys()].join()}）`)
      return found
    },
    state: () => rootService.state.get(),
    value: () => rootService.context.get('value'),
    focusedValue: () => rootService.context.get('focusedValue'),
    returnFocus: () => rootService.context.get('returnFocus'),
    positioner,
    position: () => rootService.context.get('position'),
    setRef: (key, value) => rootService.refs.set(key, value),
  }
}

/** 合成事件默认 cancelable=false，那样 preventDefault 是空操作、defaultPrevented 永远为假。 */
function press(el: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(event)
  return event
}

function click(el: HTMLElement, init: MouseEventInit = {}): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }))
}

function active(): HTMLElement {
  return (document.activeElement as HTMLElement | null) ?? document.body
}

/** flush 在 vanilla 运行时是一枚微任务；消解层的交互再等一枚微任务武装。 */
function tick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0))
}

/** 焦点域的挂载聚焦排在 requestAnimationFrame 上，最多重试三帧。 */
function settle(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 80))
}

/** 展开浮层并等到焦点落定：trigger 先聚焦，焦点归还才有去处。 */
async function open(initial: Partial<Props> = {}): Promise<Harness> {
  const h = mount(initial)
  h.trigger.focus()
  click(h.trigger)
  await settle()
  await tick()
  return h
}

afterEach(() => {
  for (const runtime of runtimes.splice(0)) runtime.stop()
  document.body.innerHTML = ''
})

describe('开合与受控', () => {
  it('默认收起，defaultOpen 决定初态；收起态 content 带 hidden', () => {
    const closed = mount()
    expect(closed.state()).toBe('closed')
    expect(closed.content.hasAttribute('hidden')).toBe(true)
    expect(mount({ defaultOpen: true }).state()).toBe('open')
  })

  it('trigger 自报浮层是对话框，开合切 aria-expanded 并通知', () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    expect(h.trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(h.trigger.getAttribute('aria-expanded')).toBe('false')
    expect(h.content.getAttribute('role')).toBe('dialog')
    expect(h.content.getAttribute('aria-modal')).toBe('false')
    // aria-controls 指得到真的 content
    expect(h.trigger.getAttribute('aria-controls')).toBe(h.content.getAttribute('id'))

    click(h.trigger)
    expect(h.state()).toBe('open')
    expect(h.trigger.getAttribute('aria-expanded')).toBe('true')
    expect(h.content.hasAttribute('hidden')).toBe(false)
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: true })

    click(h.trigger)
    expect(h.state()).toBe('closed')
    expect(h.content.hasAttribute('hidden')).toBe(true)
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'close-trigger' })
  })

  it('受控 open：点 trigger 只发意图不自改状态，宿主写回后才转移', () => {
    const onOpenChange = vi.fn()
    const h = mount({ open: false, onOpenChange })
    click(h.trigger)
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenCalledWith({ open: true })

    h.setProps({ open: true })
    expect(h.state()).toBe('open')
    // 宿主写回不是新的用户意图，不再发一次
    expect(onOpenChange).toHaveBeenCalledTimes(1)
  })

  it('禁用：trigger 转原生 disabled，程序化点击也推不动开合', () => {
    const h = mount({ disabled: true })
    expect(h.trigger.disabled).toBe(true)
    expect(h.root.getAttribute('data-disabled')).toBe('')
    // 禁用的按钮上 el.click() 会被激活行为短路，只有直接派事件才碰得到守卫
    click(h.trigger)
    expect(h.state()).toBe('closed')
  })

  it('只读：浮层照常展得开（改不动值不等于看不了日历）', () => {
    const h = mount({ readOnly: true })
    expect(h.trigger.disabled).toBe(false)
    click(h.trigger)
    expect(h.state()).toBe('open')
  })
})

describe('选中值的三个入口', () => {
  it('裸串是单选简写，内部一律归一成数组', () => {
    expect(mount({ defaultValue: '2026-07-28' }).value()).toEqual(['2026-07-28'])
    expect(mount({ defaultValue: ['2026-07-01', '2026-07-09'], multiple: true }).value())
      .toEqual(['2026-07-01', '2026-07-09'])
    expect(mount().value()).toEqual([])
  })

  it('setValue 单选截断到一个；多选去重并按先后排好', () => {
    const single = mount()
    single.api().setValue(['2026-07-28', '2026-08-01'])
    expect(single.value()).toEqual(['2026-07-28'])

    const multiple = mount({ multiple: true })
    multiple.api().setValue(['2026-07-30', '2026-07-02', '2026-07-02'])
    expect(multiple.value()).toEqual(['2026-07-02', '2026-07-30'])
  })

  it('点日历里的一天：值落进编排机，段位与隐藏输入跟着对齐', () => {
    const onValueChange = vi.fn()
    const h = mount({ defaultOpen: true, defaultValue: '2026-07-28', onValueChange })
    click(h.cell('2026-07-15'))
    expect(h.value()).toEqual(['2026-07-15'])
    expect(onValueChange).toHaveBeenLastCalledWith({ value: ['2026-07-15'] })
    // 值同步的落点：分段输入是被编排机受控的，日历一选中它就得跟着改口
    expect(h.segmentTexts().slice(0, 3)).toEqual(['2026', '07', '15'])
    expect(h.hiddenInput.value).toBe('2026-07-15')
  })

  it('在段位里敲日期：值回到编排机，日历翻到那一天所在的月并把它标成选中', () => {
    const h = mount({ defaultOpen: true, defaultValue: '2026-07-28' })
    expect(h.rendered()).toContain('2026-07-01')
    const [year, month, day] = h.segments()
    year!.focus()
    press(year!, 'ArrowUp')
    expect(h.value()).toEqual(['2027-07-28'])
    expect(h.focusedValue()).toBe('2027-07-28')
    // 网格真的翻过去了：2026 年 7 月的日子已经不在了
    expect(h.rendered()).not.toContain('2026-07-15')
    expect(h.gridcell('2027-07-28').getAttribute('aria-selected')).toBe('true')
    expect(month!.getAttribute('data-segment')).toBe('month')
    expect(day!.getAttribute('data-segment')).toBe('day')
  })

  it('清空：无值收起 → 有值才出现，点完值清空、焦点回首段', () => {
    const empty = mount()
    expect(empty.clear.hidden).toBe(true)
    expect(empty.clear.hasAttribute('disabled')).toBe(false)
    expect(empty.clear.hasAttribute('data-disabled')).toBe(false)

    const h = mount({ defaultValue: '2026-07-28' })
    expect(h.clear.hidden).toBe(false)
    click(h.clear)
    expect(h.value()).toEqual([])
    expect(h.hiddenInput.value).toBe('')
    expect(h.segmentTexts().slice(0, 3)).toEqual(['yyyy', 'mm', 'dd'])
    expect(active()).toBe(h.segments()[0])
  })

  it('受控 value：宿主不写回则两侧都纹丝不动，回调照发；写回才跟着走', () => {
    const onValueChange = vi.fn()
    const h = mount({ value: '2026-07-28', defaultOpen: true, onValueChange })
    click(h.cell('2026-07-15'))
    expect(onValueChange).toHaveBeenCalledWith({ value: ['2026-07-15'] })
    expect(h.value()).toEqual(['2026-07-28'])
    expect(h.segmentTexts().slice(0, 3)).toEqual(['2026', '07', '28'])

    h.setProps({ value: '2026-07-15' })
    expect(h.value()).toEqual(['2026-07-15'])
    expect(h.segmentTexts().slice(0, 3)).toEqual(['2026', '07', '15'])
  })

  it('只读：日历点不动值，段位也改不动', () => {
    const h = mount({ readOnly: true, defaultOpen: true, defaultValue: '2026-07-28' })
    click(h.cell('2026-07-15'))
    expect(h.value()).toEqual(['2026-07-28'])
    const year = h.segments()[0]!
    year.focus()
    press(year, 'ArrowUp')
    expect(h.value()).toEqual(['2026-07-28'])
  })
})

describe('closeOnSelect', () => {
  it('单选：选中即收起', () => {
    const h = mount({ defaultOpen: true })
    click(h.cell(h.rendered()[10]!))
    expect(h.state()).toBe('closed')
  })

  it('closeOnSelect=false：选完留在展开态，接着挑', () => {
    const h = mount({ defaultOpen: true, closeOnSelect: false })
    click(h.cell(h.rendered()[10]!))
    expect(h.value()).toHaveLength(1)
    expect(h.state()).toBe('open')
  })

  it('多选：选多少次都不收起', () => {
    const h = mount({ defaultOpen: true, multiple: true })
    const days = h.rendered()
    click(h.cell(days[10]!))
    click(h.cell(days[12]!))
    expect(h.value()).toHaveLength(2)
    expect(h.state()).toBe('open')
  })

  it('段位里敲出完整日期不会把浮层收起——那时用户还在打字', () => {
    const h = mount({ defaultOpen: true, defaultValue: '2026-07-28' })
    const year = h.segments()[0]!
    year.focus()
    press(year, 'ArrowUp')
    expect(h.value()).toEqual(['2027-07-28'])
    expect(h.state()).toBe('open')
  })

  it('受控 open 下选中日期：只发关闭意图，状态等宿主写回', () => {
    const onOpenChange = vi.fn()
    const h = mount({ open: true, onOpenChange })
    click(h.cell(h.rendered()[10]!))
    expect(h.state()).toBe('open')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'selection' })
    // 值这一路不受 open 受控影响，照落不误
    expect(h.value()).toHaveLength(1)
  })
})

describe('段位之间的移动（编排机自己接管的那一段）', () => {
  it('左右键换段，两端停住不回绕；收起的段不算一站', () => {
    const h = mount()
    const seg = h.segments()
    seg[0]!.focus()
    press(seg[0]!, 'ArrowLeft')
    expect(active()).toBe(seg[0])

    press(seg[0]!, 'ArrowRight')
    expect(active()).toBe(seg[1])
    press(seg[1]!, 'ArrowRight')
    expect(active()).toBe(seg[2])
    // 精度只到天：第四段起是收起的，末段再往右也不许绕过去
    press(seg[2]!, 'ArrowRight')
    expect(active()).toBe(seg[2])
    expect(seg[3]!.hasAttribute('hidden')).toBe(true)
  })

  it('home / End 到首末段', () => {
    const h = mount()
    const seg = h.segments()
    seg[1]!.focus()
    press(seg[1]!, 'End')
    expect(active()).toBe(seg[2])
    press(seg[2]!, 'Home')
    expect(active()).toBe(seg[0])
  })

  it('数字敲满一段就跳下一段，值由分段输入自己算', () => {
    const h = mount({ locale: 'en-US' })
    const seg = h.segments()
    // en-US 段序是月、日、年
    seg[0]!.focus()
    press(seg[0]!, '1')
    // 还能再接一位（10/11/12），先留在本段
    expect(active()).toBe(seg[0])
    expect(seg[0]!.getAttribute('aria-valuenow')).toBe('1')
    press(seg[0]!, '2')
    expect(seg[0]!.getAttribute('aria-valuenow')).toBe('12')
    expect(active()).toBe(seg[1])
  })

  it('禁用与只读都不跳段：值都改不动，光标更没有理由自己跑', () => {
    const readOnly = mount({ readOnly: true })
    const seg = readOnly.segments()
    seg[0]!.focus()
    press(seg[0]!, '2')
    expect(active()).toBe(seg[0])

    const disabled = mount({ disabled: true })
    const seg2 = disabled.segments()
    // 禁用时段位没有 tabindex，焦点落不上去，只有直接派事件才碰得到守卫
    press(seg2[0]!, 'ArrowRight')
    expect(active()).not.toBe(seg2[1])
  })

  it('带 Ctrl/Cmd 的组合不归段位管（Ctrl+Home 之类归浏览器与读屏）', () => {
    const h = mount()
    const seg = h.segments()
    seg[0]!.focus()
    press(seg[0]!, 'End', { ctrlKey: true })
    expect(active()).toBe(seg[0])
  })

  it('点标题把焦点送进首段；禁用时不送', () => {
    const h = mount()
    click(h.label)
    expect(active()).toBe(h.segments()[0])

    const off = mount({ disabled: true })
    off.label.focus()
    click(off.label)
    expect(active()).not.toBe(off.segments()[0])
  })
})

describe('整条占位', () => {
  it('字符串 placeholder：全空且焦点不在段上时输入行出整条占位，焦点落到段上就让回段位', () => {
    const h = mount({ placeholder: '请选择生效时间' })
    const group = (): Record<string, unknown> => h.api().getSegmentGroupProps() as Record<string, unknown>
    expect(group()).toMatchObject({ 'data-placeholder-text': '请选择生效时间', 'data-placeholder-shown': '' })
    h.segments()[0]!.focus()
    expect(group()['data-placeholder-shown']).toBeUndefined()
    h.segments()[0]!.blur()
    expect(group()['data-placeholder-shown']).toBe('')
    h.setProps({ value: ['2026-07-01'] })
    expect(group()['data-placeholder-shown']).toBeUndefined()
  })

  it('对象 placeholder 转给段位做逐段占位，不出整条占位', () => {
    const h = mount({ placeholder: { year: '年', month: '月', day: '日' } })
    expect(h.segmentTexts().filter(Boolean).sort()).toEqual(['年', '日', '月'])
    expect((h.api().getSegmentGroupProps() as Record<string, unknown>)['data-placeholder-shown']).toBeUndefined()
  })
})

describe('点输入行即展开', () => {
  it('点段位就展开，且焦点留在段上——那一下的用意是打字，不是挑日子', async () => {
    const h = mount({ defaultValue: '2026-07-28' })
    const segment = h.segments()[0]!
    segment.focus()
    click(segment)
    await settle()
    await tick()
    expect(h.state()).toBe('open')
    // 关键断言：焦点没被搬进浮层
    expect(active()).toBe(segment)
    expect(active()).not.toBe(h.cell('2026-07-28'))
  })

  it('再点输入行收起：点开与收起对称，指针那条路才有出口', async () => {
    const h = mount({ defaultValue: '2026-07-28' })
    const segment = h.segments()[0]!
    segment.focus()
    click(segment)
    await settle()
    await tick()
    expect(h.state()).toBe('open')
    click(segment)
    await tick()
    expect(h.state()).toBe('closed')
    // 再点一下还能开回来
    click(segment)
    await settle()
    await tick()
    expect(h.state()).toBe('open')
  })

  it('点触发钮那一路照旧把焦点送进浮层', async () => {
    const h = await open({ defaultValue: '2026-07-28' })
    expect(active()).toBe(h.cell('2026-07-28'))
  })

  it('点清空钮不当成展开', async () => {
    const h = mount({ defaultValue: '2026-07-28' })
    click(h.clear)
    await tick()
    expect(h.state()).toBe('closed')
  })

  it('段上 Enter 收起：敲出来的值不触发选完即收，得给一个我填完了的手势', async () => {
    const h = await open({ multiple: true })
    expect(h.state()).toBe('open')
    const group = h.input
    press(group, 'Enter')
    await tick()
    expect(h.state()).toBe('closed')
  })

  it('收起态按 Enter 不会反手把它打开', async () => {
    const h = mount()
    press(h.input, 'Enter')
    await tick()
    expect(h.state()).toBe('closed')
  })

  it('段上 Alt+ArrowDown 展开并把焦点送进浮层——触发钮是可选部件，键盘不能只靠它', async () => {
    const h = mount({ defaultValue: '2026-07-28' })
    const segment = h.segments()[0]!
    segment.focus()
    press(segment, 'ArrowDown', { altKey: true })
    await settle()
    await tick()
    expect(h.state()).toBe('open')
    expect(active()).toBe(h.cell('2026-07-28'))
  })

  it('禁用时点输入行推不开', async () => {
    const h = mount({ disabled: true })
    click(h.segments()[0]!)
    await tick()
    expect(h.state()).toBe('closed')
  })
})

describe('浮层：焦点、消解与归还', () => {
  it('展开后焦点落到聚焦日那一格，不是浮层里第一个可聚焦元素', async () => {
    const h = await open({ defaultValue: '2026-07-28' })
    expect(active()).toBe(h.cell('2026-07-28'))
    expect(active()).not.toBe(h.prev)
  })

  it('无选中时展开：聚焦日落到今天', async () => {
    const h = await open()
    const todayValue = h.focusedValue()!
    expect(todayValue).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(active()).toBe(h.cell(todayValue))
  })

  it('escape 收起并把焦点还给 trigger，选中值不变', async () => {
    const h = await open({ defaultValue: '2026-07-28' })
    press(active(), 'Escape')
    expect(h.state()).toBe('closed')
    expect(h.value()).toEqual(['2026-07-28'])
    expect(h.returnFocus()).toBe(true)
    await settle()
    expect(active()).toBe(h.trigger)
  })

  it('层外交互关闭时不抢回焦点：用户已经点中别的东西了', async () => {
    const h = await open()
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick()
    expect(h.state()).toBe('closed')
    expect(h.returnFocus()).toBe(false)
  })

  it('层只在展开期间待在栈里', async () => {
    const h = mount()
    h.trigger.focus()
    click(h.trigger)
    await settle()
    await tick()
    press(active(), 'Escape')
    expect(h.state()).toBe('closed')
    // 收起之后 Escape 不再有人接：再按一次不会抛，也不会把状态推乱
    press(document.body, 'Escape')
    expect(h.state()).toBe('closed')
  })

  it('重新展开会把聚焦日拉回当前选中值：上一轮翻到别处的月份不留到下一次', async () => {
    const h = await open({ defaultValue: '2026-07-28' })
    press(active(), 'PageDown')
    expect(h.focusedValue()).toBe('2026-08-28')
    press(active(), 'Escape')
    await settle()

    click(h.trigger)
    await settle()
    expect(h.focusedValue()).toBe('2026-07-28')
    expect(h.heading.textContent).toContain('7')
  })
})

describe('defaultFocusedValue 决定先落在哪一页', () => {
  it('没选值时按它铺，不再落到今天那一页', () => {
    const h = mount({ defaultFocusedValue: '2026-11-05' })
    expect(h.api().calendar.panels[0]!.month).toBe(11)
    expect(h.api().focusedValue).toBe('2026-11-05')
  })

  it('给了初始选中值就以它为准，聚焦日仍从 defaultFocusedValue 起步', () => {
    const h = mount({ defaultFocusedValue: '2026-11-05', defaultValue: '2026-03-09' })
    expect(h.api().value).toEqual(['2026-03-09'])
    expect(h.api().calendar.panels[0]!.month).toBe(11)
  })

  it('不给就退回首个选中值', () => {
    expect(mount({ defaultValue: '2026-03-09' }).api().calendar.panels[0]!.month).toBe(3)
  })

  it('没选值时展开也落在它那一页：defaultOpen 与翻走再重新展开都不被今天盖掉', async () => {
    const h = mount({ defaultOpen: true, defaultFocusedValue: '2026-11-05' })
    expect(h.focusedValue()).toBe('2026-11-05')
    expect(h.rendered()).toContain('2026-11-05')

    press(h.cell('2026-11-05'), 'PageDown')
    expect(h.focusedValue()).toBe('2026-12-05')
    h.api().setOpen(false)
    await tick()
    h.api().setOpen(true)
    await tick()
    expect(h.focusedValue()).toBe('2026-11-05')
  })
})

describe('日历面板数量', () => {
  it('单选与多选默认都只铺一个面板', () => {
    expect(mount({ defaultFocusedValue: '2026-08-17' }).api().calendar.panels).toHaveLength(1)
    const multiple = mount({ multiple: true, defaultFocusedValue: '2026-08-17' }).api()
    expect(multiple.calendar.panels.map(p => [p.year, p.month])).toEqual([[2026, 8]])
    expect(mount({ multiple: true, defaultValue: ['2026-07-01', '2026-08-05'] }).api().calendar.panels).toHaveLength(1)
    expect(mount({ granularity: 'month', defaultValue: '2026-02-01' }).api().calendar.panels).toHaveLength(1)
  })

  it('visibleCount 显式给了以它为准，两种模式都听它的', () => {
    expect(mount({ visibleCount: 3, defaultFocusedValue: '2026-08-17' }).api().calendar.panels).toHaveLength(3)
    expect(mount({ multiple: true, visibleCount: 1, defaultFocusedValue: '2026-08-17' }).api().calendar.panels).toHaveLength(1)
    expect(mount({ multiple: true, visibleCount: 2, defaultValue: ['2026-07-01', '2026-07-31'] }).api().calendar.panels).toHaveLength(2)
  })

  it('恒六行：五行月与六行月的网格一样高，关掉才按实际周数收', () => {
    // 2026 年 7 月是五行月，8 月是六行月
    expect(mount({ defaultValue: '2026-07-15' }).api().calendar.panels[0]!.weeks).toHaveLength(6)
    expect(mount({ defaultValue: '2026-08-15' }).api().calendar.panels[0]!.weeks).toHaveLength(6)
    expect(mount({ fixedWeeks: false, defaultValue: '2026-07-15' }).api().calendar.panels[0]!.weeks).toHaveLength(5)
  })
})

describe('内嵌日历原样复用，不重写一条', () => {
  it('翻月按钮与方向键都归日历，编排机只是跟着记聚焦日', () => {
    const h = mount({ defaultOpen: true, defaultValue: '2026-07-28' })
    click(h.next)
    expect(h.focusedValue()).toBe('2026-08-28')
    expect(h.rendered()).toContain('2026-08-15')
    // 值一动没动：翻月不是选日期
    expect(h.value()).toEqual(['2026-07-28'])

    const cell = h.cell('2026-08-28')
    cell.focus()
    press(cell, 'ArrowRight')
    expect(h.focusedValue()).toBe('2026-08-29')
  })

  it('聚焦日变化对外播报：网格是作者渲染的，这是「该重画了」的唯一信号', () => {
    const onFocusedValueChange = vi.fn()
    const h = mount({ defaultValue: '2026-07-28', onFocusedValueChange })
    // 展开那一刻把聚焦日拉到选中值
    click(h.trigger)
    expect(onFocusedValueChange).toHaveBeenLastCalledWith({ focusedValue: '2026-07-28' })

    click(h.next)
    expect(onFocusedValueChange).toHaveBeenLastCalledWith({ focusedValue: '2026-08-28' })

    const before = onFocusedValueChange.mock.calls.length
    // 落回同一天：值没变就不重复发
    h.cell('2026-08-28').focus()
    expect(onFocusedValueChange).toHaveBeenCalledTimes(before)
  })

  it('firstDayOfWeek 转给日历：en-US 下写 1，表头与行首从星期一排起，输入行的段序仍按 locale', () => {
    const h = mount({ defaultOpen: true, defaultValue: '2026-07-28', locale: 'en-US', firstDayOfWeek: 1 })
    expect(h.api().calendar.weekDays[0]!.long).toBe('Monday')
    expect(h.rendered()[0]).toBe('2026-06-29')
    expect(h.api().field.segments.map(segment => segment.type)).toEqual(['month', 'day', 'year'])
  })

  it('maxSelected 转给日历：多选选满后没选中的格子不可再加选，已选的仍可点掉', () => {
    const h = mount({ defaultOpen: true, multiple: true, maxSelected: 2, defaultValue: ['2026-07-10', '2026-07-20'] })
    expect(h.api().calendar.maxSelected).toBe(2)
    expect(h.cell('2026-07-15').getAttribute('aria-disabled')).toBe('true')
    click(h.cell('2026-07-15'))
    expect(h.value()).toEqual(['2026-07-10', '2026-07-20'])
    click(h.cell('2026-07-10'))
    expect(h.value()).toEqual(['2026-07-20'])
    click(h.cell('2026-07-15'))
    expect(h.value()).toEqual(['2026-07-15', '2026-07-20'])
  })

  it('min / max 与 isDateUnavailable 一并转给日历', () => {
    const h = mount({
      defaultOpen: true,
      defaultValue: '2026-07-15',
      min: '2026-07-10',
      isDateUnavailable: (value: string) => value === '2026-07-20',
    })
    expect(h.cell('2026-07-09').getAttribute('aria-disabled')).toBe('true')
    expect(h.cell('2026-07-11').getAttribute('aria-disabled')).toBe('false')
    expect(h.cell('2026-07-20').getAttribute('aria-disabled')).toBe('true')
    click(h.cell('2026-07-20'))
    expect(h.value()).toEqual(['2026-07-15'])
  })

  it('locale 同时决定周首日与段序：同一份标记换个 locale 就换一副面孔', () => {
    const zh = mount({ defaultValue: '2026-07-28' })
    expect(zh.segments()[0]!.getAttribute('data-segment')).toBe('year')
    const en = mount({ locale: 'en-US', defaultValue: '2026-07-28' })
    expect(en.segments()[0]!.getAttribute('data-segment')).toBe('month')
  })

  it('calendar 挂载点自己戴本组件的标记，日历那套 part 挂在它里面', () => {
    const h = mount({ defaultOpen: true })
    expect(h.calendarEl.getAttribute('data-scope')).toBe('date-picker')
    expect(h.calendarEl.getAttribute('data-part')).toBe('calendar')
    expect(h.grid.getAttribute('data-scope')).toBe('calendar-picker')
    expect(h.grid.getAttribute('role')).toBe('grid')
    // 段位同理：segment-group 是本组件的挂载点，里面是分段输入那一份解剖
    expect(h.input.getAttribute('data-part')).toBe('segment-group')
    expect(h.input.getAttribute('role')).toBe('group')
    expect(h.segments()[0]!.getAttribute('data-scope')).toBe('date-field')
  })
})

describe('无障碍与表单出口', () => {
  it('分段容器由标题命名，禁用态显式报出来', () => {
    const h = mount({ labelled: true, disabled: true })
    expect(h.input.getAttribute('aria-labelledby')).toBe(h.label.getAttribute('id'))
    expect(h.input.getAttribute('aria-disabled')).toBe('true')
    expect(h.segments()[0]!.getAttribute('aria-disabled')).toBe('true')
  })

  it('invalid / required 一路传到段位', () => {
    const h = mount({ invalid: true, required: true })
    expect(h.root.getAttribute('data-invalid')).toBe('')
    expect(h.segments()[0]!.getAttribute('aria-invalid')).toBe('true')
    expect(h.segments()[0]!.getAttribute('aria-required')).toBe('true')
  })

  it('值落在 min/max 之外时整份输入都标成不合法，不只是那一组段位', () => {
    const h = mount({ defaultValue: '2020-01-01', min: '2026-01-01' })
    expect(h.input.getAttribute('data-invalid')).toBe('')
    // 红边长在 control 上：只标段位那一层，用户看不出整份输入出了错
    expect(h.root.getAttribute('data-invalid')).toBe('')
    expect(h.control.getAttribute('data-invalid')).toBe('')

    const ok = mount({ defaultValue: '2026-07-28', min: '2026-01-01' })
    expect(ok.root.hasAttribute('data-invalid')).toBe(false)
    expect(ok.control.hasAttribute('data-invalid')).toBe(false)
  })

  it('name 缺省即不参与提交；禁用的控件也不提交', () => {
    const anonymous = mount({ defaultValue: '2026-07-28' })
    expect(anonymous.hiddenInput.hasAttribute('name')).toBe(false)

    const named = mount({ defaultValue: '2026-07-28', name: 'due' })
    expect(named.hiddenInput.getAttribute('name')).toBe('due')
    expect(named.hiddenInput.value).toBe('2026-07-28')

    const off = mount({ defaultValue: '2026-07-28', name: 'due', disabled: true })
    expect(off.hiddenInput.disabled).toBe(true)
  })

  it('清空按钮不占 Tab 位但带名字：读屏能找到它', () => {
    const h = mount({ defaultValue: '2026-07-28' })
    expect(h.clear.getAttribute('tabindex')).toBe('-1')
    expect(h.clear.hasAttribute('aria-hidden')).toBe(false)
    expect(h.clear.getAttribute('aria-label')).toBe('Clear')

    const named = mount({ defaultValue: '2026-07-28', translations: { clearTrigger: '清空' } })
    expect(named.clear.getAttribute('aria-label')).toBe('清空')
  })
})

describe('findDatePickerCellEl', () => {
  it('按 ISO 串在浮层里找到那一格；找不到与空值都给 null', () => {
    const h = mount({ defaultOpen: true, defaultValue: '2026-07-28' })
    expect(findDatePickerCellEl(h.content, '2026-07-28')).toBe(h.cell('2026-07-28'))
    expect(findDatePickerCellEl(h.content, '1999-01-01')).toBeNull()
    expect(findDatePickerCellEl(h.content, null)).toBeNull()
    expect(findDatePickerCellEl(null, '2026-07-28')).toBeNull()
  })
})

describe('granularity 与输入行段集联动', () => {
  it('挑的粒度决定输入行铺哪几块', () => {
    expect(datePickerSegmentSet('month')).toEqual(['year', 'month'])
    expect(datePickerSegmentSet('quarter')).toEqual(['year', 'quarter'])
    expect(datePickerSegmentSet('year')).toEqual(['year'])
    expect(datePickerSegmentSet('week')).toEqual(['year', 'week'])
    // 按天挑不给段集：留空才走 granularity 那条路，年月日按 locale 排
    expect(datePickerSegmentSet('day')).toBeUndefined()
    expect(datePickerSegmentSet(undefined)).toBeUndefined()
  })

  it('按月挑：输入行出「2026-05」，段位只剩两块', () => {
    const h = mount({ granularity: 'month', defaultValue: '2026-05-01' })
    const segments = h.api().field.segments
    expect(segments.map(s => s.type)).toEqual(['year', 'month'])
    expect(segments.map(s => s.text)).toEqual(['2026', '05'])
  })

  it('按季度挑：输入行出「2026-Q2」', () => {
    const h = mount({ granularity: 'quarter', defaultValue: '2026-04-01' })
    expect(h.api().field.segments.map(s => s.text)).toEqual(['2026', 'Q2'])
  })

  it('按年挑：输入行只剩年那一块', () => {
    const h = mount({ granularity: 'year', defaultValue: '2026-01-01' })
    expect(h.api().field.segments.map(s => s.text)).toEqual(['2026'])
  })

  it('按天挑照旧走 locale 那条路，段序不变', () => {
    expect(mount({ granularity: 'day', defaultValue: '2026-08-17' }).api().field.segments.map(s => s.type))
      .toEqual(['year', 'month', 'day'])
    expect(mount({ locale: 'en-US', defaultValue: '2026-08-17' }).api().field.segments.map(s => s.type))
      .toEqual(['month', 'day', 'year'])
  })

  it('作者显式给 segments 时压过按 granularity 推出来的那一份', () => {
    const h = mount({ granularity: 'month', segments: ['year'], defaultValue: '2026-05-01' })
    expect(h.api().field.segments.map(s => s.type)).toEqual(['year'])
  })

  it('切换粒度由内嵌 Calendar 清空旧选择并同步输入段', () => {
    const h = mount({ defaultValue: '2026-05-12' })
    h.setProps({ granularity: 'month' })
    expect(h.value()).toEqual([])
    expect(h.api().granularity).toBe('month')
    expect(h.api().field.segments.map(s => s.type)).toEqual(['year', 'month'])
  })

  it('段位里改季度，值落到那一季的头一天', () => {
    const h = mount({ granularity: 'quarter', defaultValue: '2026-04-01' })
    // 段位第 1 格是季度
    h.segments()[1]!.focus()
    press(h.segments()[1]!, '4')
    expect(h.value()).toEqual(['2026-10-01'])
  })

  it('周粒度：输入行出周序号，值统一存周期首日', () => {
    const h = mount({ granularity: 'week', defaultValue: '2026-08-10' })
    // 第 33 周
    expect(h.api().field.segments.map(s => s.text)).toEqual(['2026', '33'])
    // 改成第 40 周：落的是那一周的周首日
    h.segments()[1]!.focus()
    press(h.segments()[1]!, '4')
    press(h.segments()[1]!, '0')
    expect(h.value()).toEqual(['2026-09-28'])
  })

  it('对外同时提供可直接查询的周期首尾与回显键', () => {
    expect(mount({ granularity: 'quarter', defaultValue: '2026-07-01' }).api().periodValue).toEqual({
      granularity: 'quarter',
      start: '2026-07-01',
      end: '2026-09-30',
      keys: ['2026-Q3'],
    })
    expect(mount({ multiple: true, defaultValue: ['2026-01-01', '2026-02-01'] }).api().periodValue).toBeNull()
  })
})

describe('浮层里的标题钻取', () => {
  it('日历的钻取经编排机收口，两边看到的是同一层', async () => {
    const h = await open({ defaultValue: '2026-02-18' })
    expect(h.api().activeView).toBe('day')
    h.api().setActiveView('year')
    expect(h.api().activeView).toBe('year')
    expect(h.api().calendar.activeView).toBe('year')
    expect(h.api().calendar.panels[0]!.headingLabel).toBe('2020年-2029年')
  })

  it('收起再展开回到作者要的那一档，不停在钻上去的那一层', async () => {
    const h = await open({ defaultValue: '2026-02-18' })
    h.api().setActiveView('year')
    expect(h.api().activeView).toBe('year')
    h.api().setOpen(false)
    await tick()
    h.api().setOpen(true)
    await tick()
    expect(h.api().activeView).toBe('day')
  })

  it('按月挑时展开就在月那一档', async () => {
    const h = await open({ granularity: 'month', defaultValue: '2026-05-01' })
    expect(h.api().activeView).toBe('month')
    expect(h.api().calendar.canZoomOutMonth).toBe(false)
    expect(h.api().calendar.canZoomOutYear).toBe(true)
  })

  it('钻到的层对外播报，宿主接得到', async () => {
    const onActiveViewChange = vi.fn()
    const h = await open({ defaultValue: '2026-02-18', onActiveViewChange })
    h.api().setActiveView('month')
    expect(onActiveViewChange).toHaveBeenLastCalledWith({ activeView: 'month' })
  })
})

describe('showTime 的时间列：键盘走得进去', () => {
  const AT = { showTime: true, defaultValue: '2026-08-17T09:30', timeGranularity: 'minute' as const }

  it('输入行显示完整日期时间，编辑时间段直接回写同一份值', () => {
    const h = mount(AT)
    expect(h.api().field.segments.map(segment => [segment.type, segment.text])).toEqual([
      ['year', '2026'],
      ['month', '08'],
      ['day', '17'],
      ['hour', '09'],
      ['minute', '30'],
    ])
    const hourIndex = h.api().field.segments.findIndex(segment => segment.type === 'hour')
    const hour = h.segments()[hourIndex]!
    hour.focus()
    press(hour, 'ArrowUp')
    expect(h.value()).toEqual(['2026-08-17T10:30'])
    expect(h.hiddenInput.value).toBe('2026-08-17T10:30')
  })

  it('秒精度在输入行补上秒段', () => {
    const h = mount({ showTime: true, timeGranularity: 'second', defaultValue: '2026-08-17T09:30:45' })
    expect(h.api().field.segments.map(segment => segment.type)).toEqual(['year', 'month', 'day', 'hour', 'minute', 'second'])
  })

  it('每列只有一个 Tab 位，落在选中那一格上', async () => {
    const h = await open(AT)
    const hour = h.timeColumn('hour')
    expect(hour.items.get('09')!.getAttribute('tabindex')).toBe('0')
    expect(hour.items.get('10')!.getAttribute('tabindex')).toBe('-1')
    // 列自己不占 Tab 位——格子里有落点
    expect(hour.col.getAttribute('tabindex')).toBe('-1')
    const minute = h.timeColumn('minute')
    expect(minute.items.get('30')!.getAttribute('tabindex')).toBe('0')
  })

  it('还没选过时间时落点是头一格', async () => {
    const h = await open({ showTime: true })
    expect(h.timeColumn('hour').items.get('00')!.getAttribute('tabindex')).toBe('0')
  })

  it('列是 listbox，方向与单选与否都显式说了', async () => {
    const h = await open(AT)
    const { col } = h.timeColumn('hour')
    expect(col.getAttribute('role')).toBe('listbox')
    expect(col.getAttribute('aria-orientation')).toBe('vertical')
    expect(col.getAttribute('aria-multiselectable')).toBe('false')
    expect(h.timeColumn('hour').items.get('09')!.getAttribute('aria-selected')).toBe('true')
    expect(h.timeColumn('hour').items.get('10')!.getAttribute('aria-selected')).toBe('false')
  })

  it('上下键在列内逐格走，到头回绕', async () => {
    const h = await open(AT)
    const { items } = h.timeColumn('hour')
    items.get('09')!.focus()
    press(items.get('09')!, 'ArrowDown')
    expect(active()).toBe(items.get('10'))
    press(items.get('10')!, 'ArrowUp')
    expect(active()).toBe(items.get('09'))
    // 头一格再往上回绕到末一格
    items.get('00')!.focus()
    press(items.get('00')!, 'ArrowUp')
    expect(active()).toBe(items.get('23'))
  })

  it('home / End 到本列两头', async () => {
    const h = await open(AT)
    const { items } = h.timeColumn('hour')
    items.get('09')!.focus()
    press(items.get('09')!, 'End')
    expect(active()).toBe(items.get('23'))
    press(items.get('23')!, 'Home')
    expect(active()).toBe(items.get('00'))
  })

  it('左右键换列，落到那一列的选中格上；两端停住', async () => {
    const h = await open(AT)
    const hour = h.timeColumn('hour')
    const minute = h.timeColumn('minute')
    hour.items.get('09')!.focus()
    press(hour.items.get('09')!, 'ArrowRight')
    // 分列的选中值是 30，落点就是它，不是头一格
    expect(active()).toBe(minute.items.get('30'))
    press(minute.items.get('30')!, 'ArrowLeft')
    expect(active()).toBe(hour.items.get('09'))
    // 首列再往左没有列可去
    press(hour.items.get('09')!, 'ArrowLeft')
    expect(active()).toBe(hour.items.get('09'))
  })

  it('回车选中聚焦的那一格，日期段原样留着', async () => {
    const h = await open(AT)
    const { items } = h.timeColumn('hour')
    items.get('09')!.focus()
    press(items.get('09')!, 'ArrowDown')
    press(items.get('10')!, 'Enter')
    expect(h.value()).toEqual(['2026-08-17T10:30'])
  })

  it('空格与回车同一条路', async () => {
    const h = await open(AT)
    const { items } = h.timeColumn('minute')
    items.get('30')!.focus()
    press(items.get('30')!, ' ')
    expect(h.value()).toEqual(['2026-08-17T09:30'])
  })

  it('选完之后 Tab 位跟着选中值走', async () => {
    const h = await open(AT)
    const hour = h.timeColumn('hour')
    click(hour.items.get('11')!)
    expect(h.value()).toEqual(['2026-08-17T11:30'])
    expect(hour.items.get('11')!.getAttribute('tabindex')).toBe('0')
    expect(hour.items.get('09')!.getAttribute('tabindex')).toBe('-1')
  })

  it('禁用时列不接键盘', async () => {
    const h = await open({ ...AT, disabled: true })
    const { col, items } = h.timeColumn('hour')
    expect(col.getAttribute('aria-disabled')).toBe('true')
    items.get('09')!.focus()
    const event = press(items.get('09')!, 'ArrowDown')
    expect(event.defaultPrevented).toBe(false)
  })

  it('带修饰键的组合一律放行', async () => {
    const h = await open(AT)
    const { items } = h.timeColumn('hour')
    items.get('09')!.focus()
    const event = press(items.get('09')!, 'ArrowDown', { ctrlKey: true })
    expect(event.defaultPrevented).toBe(false)
    expect(active()).toBe(items.get('09'))
  })

  it('没开 showTime 时列收起，也不占 Tab 位', async () => {
    const h = await open({ defaultValue: '2026-08-17' })
    // timeColumns 为空，作者那几个节点压根没铺出来
    expect(h.api().timeColumns).toEqual([])
  })
})

describe('showTime 的时间约束：小时制、步进、界与逐格判定', () => {
  it('12 小时制：时列 1-12，末位多出上下午列，输入行也多出上下午段', async () => {
    const h = await open({ showTime: true, hourCycle: 12, locale: 'en-US', defaultValue: '2026-08-17T21:30' })
    const api = h.api()
    expect(api.hourCycle).toBe(12)
    expect(api.timeColumns.map(column => column.unit)).toEqual(['hour', 'minute', 'dayPeriod'])
    expect(api.timeColumns[0]!.options[0]).toBe('01')
    expect(api.timeColumns[0]!.options.at(-1)).toBe('12')
    expect(api.getTimeItemText({ unit: 'dayPeriod', value: '01' })).toBe('PM')
    expect(api.field.segments.map(segment => segment.type)).toEqual(['month', 'day', 'year', 'hour', 'minute', 'dayPeriod'])
    expect(h.timeColumn('hour').items.get('09')!.getAttribute('aria-selected')).toBe('true')
    expect(h.timeColumn('dayPeriod').items.get('01')!.getAttribute('aria-selected')).toBe('true')
    expect(h.timeColumn('dayPeriod').col.getAttribute('aria-label')).toBe('AM/PM')
    // 换到上午：改的是背后 24 小时制的时
    click(h.timeColumn('dayPeriod').items.get('00')!)
    expect(h.value()).toEqual(['2026-08-17T09:30'])
    // 时格写的是显示值，按当前的上下午换算
    click(h.timeColumn('hour').items.get('11')!)
    expect(h.value()).toEqual(['2026-08-17T11:30'])
  })

  it('小时制缺省按 locale 推断，与 TimePicker 同一口径；显式给出时照给的', () => {
    const us = mount({ showTime: true, locale: 'en-US' })
    expect(us.api().hourCycle).toBe(12)
    expect(us.api().timeColumns.map(column => column.unit)).toEqual(['hour', 'minute', 'dayPeriod'])
    const cn = mount({ showTime: true, locale: 'zh-CN' })
    expect(cn.api().hourCycle).toBe(24)
    expect(cn.api().timeColumns.map(column => column.unit)).toEqual(['hour', 'minute'])
    expect(mount({ showTime: true, locale: 'en-US', hourCycle: 24 }).api().hourCycle).toBe(24)
  })

  it('timeStep 按单位取样', () => {
    const h = mount({ showTime: true, timeGranularity: 'second', timeStep: { hour: 6, minute: 15, second: 30 } })
    expect(h.api().timeStep).toEqual({ hour: 6, minute: 15, second: 30 })
    expect(h.api().timeColumns.map(column => column.options)).toEqual([
      ['00', '06', '12', '18'],
      ['00', '15', '30', '45'],
      ['00', '30'],
    ])
  })

  it('min 带时间段：与它同一天的时刻按界标不可选，列长不变；别的日子不受约束；日历按日期段收', async () => {
    const h = await open({ showTime: true, min: '2026-08-17T09:30', defaultValue: '2026-08-17T09:45' })
    const hour = h.timeColumn('hour')
    const minute = h.timeColumn('minute')
    expect(h.api().timeColumns[0]!.options).toHaveLength(24)
    expect(hour.items.get('08')!.getAttribute('aria-disabled')).toBe('true')
    expect(hour.items.get('08')!.getAttribute('data-disabled')).toBe('')
    expect(hour.items.get('09')!.getAttribute('aria-disabled')).toBe('false')
    // 9 点卡在界上：30 分之前的不可选
    expect(minute.items.get('15')!.getAttribute('aria-disabled')).toBe('true')
    expect(minute.items.get('30')!.getAttribute('aria-disabled')).toBe('false')
    // 按不下去的格点了不写值
    click(minute.items.get('15')!)
    expect(h.value()).toEqual(['2026-08-17T09:45'])
    // 日历认得日期段：前一天不可选，当天可选
    expect(h.api().calendar.isUnavailable('2026-08-16')).toBe(true)
    expect(h.api().calendar.isUnavailable('2026-08-17')).toBe(false)
    // 换到第二天，整列放开
    h.setProps({ value: ['2026-08-18T09:45'] })
    expect(h.timeColumn('minute').items.get('15')!.getAttribute('aria-disabled')).toBe('false')
  })

  it('isTimeUnavailable 收到已选的时与所属日期；落点避开不可选的格，方向键跳过它们', async () => {
    const calls: unknown[] = []
    const h = await open({
      showTime: true,
      defaultValue: '2026-08-17T09:00',
      isTimeUnavailable: (value, unit, context) => {
        calls.push(context)
        return unit === 'minute' && context.hour === 9 && context.date === '2026-08-17' && Number(value) < 30
      },
    })
    expect(calls).toContainEqual({ hour: 9, minute: 0, date: '2026-08-17', index: null })
    const { items } = h.timeColumn('minute')
    expect(items.get('15')!.getAttribute('aria-disabled')).toBe('true')
    // 选中的 00 按不下去：Tab 位落到头一个按得下的 30
    expect(items.get('30')!.getAttribute('tabindex')).toBe('0')
    items.get('59')!.focus()
    press(items.get('59')!, 'ArrowDown')
    // 回绕时 00-29 都被跳过
    expect(active()).toBe(items.get('30'))
  })
})

describe('快捷选项', () => {
  const pick = (h: Harness, value: string): void => {
    (h.api().getPresetProps({ value }) as { onClick: () => void }).onClick()
  }

  it('单日、多日各写各的；与模式不配的那条按不下去', () => {
    const single = mount({ defaultOpen: true, presets: [{ value: '2026-07-10', label: '某日' }, { value: '2026-07-01/2026-07-31', label: '首尾两天' }] })
    expect(single.api().presets.map(p => p.disabled)).toEqual([false, true])
    pick(single, '2026-07-01/2026-07-31')
    expect(single.value()).toEqual([])
    pick(single, '2026-07-10')
    expect(single.value()).toEqual(['2026-07-10'])
    expect(single.state()).toBe('closed')

    const multiple = mount({ defaultOpen: true, multiple: true, presets: [{ value: '2026-07-10', label: '某日' }, { value: '2026-07-01/2026-07-31', label: '首尾两天' }] })
    expect(multiple.api().presets.map(p => p.disabled)).toEqual([false, false])
    pick(multiple, '2026-07-01/2026-07-31')
    expect(multiple.value()).toEqual(['2026-07-01', '2026-07-31'])
    // 多选不收起
    expect(multiple.state()).toBe('open')
  })

  it('maxSelected：带的日期比上限多的那条按不下去；选满时整份替换的快捷选项照常可按', () => {
    const h = mount({
      defaultOpen: true,
      multiple: true,
      maxSelected: 2,
      defaultValue: ['2026-07-02', '2026-07-03'],
      presets: [{ value: '2026-07-10/2026-07-20', label: '两天' }, { value: '2026-07-01/2026-07-02/2026-07-03', label: '三天' }],
    })
    expect(h.api().presets.map(p => p.disabled)).toEqual([false, true])
    pick(h, '2026-07-01/2026-07-02/2026-07-03')
    expect(h.value()).toEqual(['2026-07-02', '2026-07-03'])
    pick(h, '2026-07-10/2026-07-20')
    expect(h.value()).toEqual(['2026-07-10', '2026-07-20'])
  })

  it('落在 min/max 之外或被作者判不可用的，按不下去', () => {
    const h = mount({
      min: '2026-07-05',
      max: '2026-07-25',
      isDateUnavailable: v => v === '2026-07-15',
      presets: [
        { value: '2026-07-01', label: '界外' },
        { value: '2026-07-15', label: '不可用' },
        { value: '2026-07-20', label: '可用' },
      ],
    })
    expect(h.api().presets.map(p => p.disabled)).toEqual([true, true, false])
    pick(h, '2026-07-01')
    expect(h.value()).toEqual([])
  })

  it('showTime：写日期时带上此刻的时间段，没有就零点；选中判定只看日期段', () => {
    const h = mount({ showTime: true, defaultValue: '2026-07-28T09:30', presets: [{ value: '2026-07-10', label: '某日' }, { value: '2026-07-28', label: '同日' }] })
    expect(h.api().presets.map(p => p.selected)).toEqual([false, true])
    pick(h, '2026-07-10')
    expect(h.value()).toEqual(['2026-07-10T09:30'])

    const empty = mount({ showTime: true, presets: [{ value: '2026-07-10', label: '某日' }] })
    pick(empty, '2026-07-10')
    expect(empty.value()).toEqual(['2026-07-10T00:00'])
  })

  it('空值那条不算命中当前值；Tab 落点落在命中且可按的那条上', () => {
    const h = mount({ presets: [{ value: '', label: '空' }, { value: '2026-07-10', label: '某日', disabled: true }, { value: '2026-07-20', label: '可用' }] })
    expect(h.api().presets.map(p => p.selected)).toEqual([false, false, false])
    const tabs = h.api().presets.map(p => (h.api().getPresetProps({ value: p.value }) as { tabindex: number }).tabindex)
    expect(tabs).toEqual([-1, -1, 0])
  })
})

describe('showTime 的时间列：名字不是内部枚举', () => {
  const columnLabel = (h: Harness, unit: 'hour' | 'minute' | 'second'): unknown =>
    (h.api().getTimeColumnProps({ unit }) as Record<string, unknown>)['aria-label']

  it('缺省名字与时间选择器那份逐字相同', () => {
    const h = mount({ showTime: true, timeGranularity: 'second', defaultValue: '2026-08-17T09:30:00', defaultOpen: true })
    expect(columnLabel(h, 'hour')).toBe('hour')
    expect(columnLabel(h, 'minute')).toBe('minute')
    expect(columnLabel(h, 'second')).toBe('second')
  })

  it('作者给了文案就用作者那份，三列各归各的', () => {
    const h = mount({
      showTime: true,
      timeGranularity: 'second',
      defaultValue: '2026-08-17T09:30:00',
      defaultOpen: true,
      translations: { hour: '时', minute: '分', second: '秒' },
    })
    expect(columnLabel(h, 'hour')).toBe('时')
    expect(columnLabel(h, 'minute')).toBe('分')
    expect(columnLabel(h, 'second')).toBe('秒')
  })
})

function fakeEngine(): {
  port: PositionEnginePort
  calls: { anchor: Anchor, floating: HTMLElement, options: PositionOptions, emit: (r: PositionResult) => void }[]
  stops: () => number
} {
  const calls: { anchor: Anchor, floating: HTMLElement, options: PositionOptions, emit: (r: PositionResult) => void }[] = []
  let stops = 0
  return {
    calls,
    stops: () => stops,
    port: {
      attach: (anchor, floating, options, onResult) => {
        calls.push({ anchor, floating: floating as HTMLElement, options, emit: onResult })
        return () => {
          stops += 1
        }
      },
    },
  }
}

const POSITION_RESULT: PositionResult = { x: 12, y: 34, placement: 'bottom-start', hidden: false }

describe('connectDatePicker 形态轴', () => {
  it('不写 variant 时 root、positioner 与 control 都落 outline；写 subtle 如实落', () => {
    const fallback = mount()
    expect(fallback.root.getAttribute('data-variant')).toBe('outline')
    expect(fallback.positioner.getAttribute('data-variant')).toBe('outline')
    expect(fallback.control.getAttribute('data-variant')).toBe('outline')
    const subtle = mount({ variant: 'subtle' })
    expect(subtle.root.getAttribute('data-variant')).toBe('subtle')
    expect(subtle.positioner.getAttribute('data-variant')).toBe('subtle')
    expect(subtle.control.getAttribute('data-variant')).toBe('subtle')
  })
})

describe('connectDatePicker 家族角色', () => {
  it('control 投影 Field Chrome 的稳定角色与尺寸档（缺省 md），三个状态属性都在盒上', () => {
    const h = mount({ readOnly: true, invalid: true })
    expect(h.control.getAttribute('data-xh-field-chrome')).toBe('')
    expect(h.control.getAttribute('data-xh-field-size')).toBe('md')
    expect(h.control.getAttribute('data-readonly')).toBe('')
    expect(h.control.getAttribute('data-invalid')).toBe('')
    expect(mount({ disabled: true }).control.getAttribute('data-disabled')).toBe('')
    expect(mount({ size: 'lg' }).control.getAttribute('data-xh-field-size')).toBe('lg')
  })

  it('日历钮常驻、清空钮按 has-value 显隐，都走 field-inset ghost 档，尺寸档随 size 缺省 md', () => {
    const h = mount()
    for (const el of [h.trigger, h.clear]) {
      expect(el.getAttribute('data-xh-action-control')).toBe('')
      expect(el.getAttribute('data-xh-action-profile')).toBe('field-inset')
      expect(el.getAttribute('data-xh-action-variant')).toBe('ghost')
      expect(el.getAttribute('data-xh-action-size')).toBe('md')
    }
    expect(h.trigger.getAttribute('data-xh-action-display')).toBe('always')
    expect(h.clear.getAttribute('data-xh-action-display')).toBe('has-value')
    expect(h.clear.hasAttribute('data-xh-action-has-value')).toBe(false)
    expect(mount({ defaultValue: ['2026-07-10'] }).clear.getAttribute('data-xh-action-has-value')).toBe('')
    expect(mount({ size: 'sm' }).trigger.getAttribute('data-xh-action-size')).toBe('sm')
  })

  it('确认钮走 Action Control 的 text solid 档（面板内唯一主要动作），固定 xs 档', () => {
    const confirm = mount({ showTime: true }).api().getConfirmTriggerProps() as Record<string, unknown>
    expect(confirm['data-xh-action-control']).toBe('')
    expect(confirm['data-xh-action-profile']).toBe('text')
    expect(confirm['data-xh-action-variant']).toBe('solid')
    expect(confirm['data-xh-action-display']).toBe('always')
    expect(confirm['data-xh-action-size']).toBe('xs')
  })

  it('底栏只是一块通栏操作区：带本组件的 scope 与 part，不报角色、不占 Tab 位、不随 showTime 收起', () => {
    for (const showTime of [true, false]) {
      const footer = mount({ showTime }).api().getFooterProps() as Record<string, unknown>
      expect(footer['data-scope']).toBe('date-picker')
      expect(footer['data-part']).toBe('footer')
      expect(footer.role).toBeUndefined()
      expect(footer.tabindex).toBeUndefined()
      expect(footer.hidden).toBeUndefined()
    }
  })

  it('快捷选项与时间格都投影 Collection Item 的 overlay 语境与尺寸档', () => {
    const h = mount({ showTime: true, presets: [{ value: '2026-07-10', label: '某日' }] })
    const preset = h.api().getPresetProps({ value: '2026-07-10' }) as Record<string, unknown>
    const time = h.api().getTimeItemProps({ unit: 'hour', value: '08' }) as Record<string, unknown>
    for (const row of [preset, time]) {
      expect(row['data-xh-collection-item']).toBe('')
      expect(row['data-xh-collection-size']).toBe('md')
      expect(row['data-xh-collection-context']).toBe('overlay')
    }
    expect((mount({ size: 'lg', presets: [{ value: '2026-07-10', label: '某日' }] }).api().getPresetProps({ value: '2026-07-10' }) as Record<string, unknown>)['data-xh-collection-size']).toBe('lg')
  })
})

describe('浮层定位', () => {
  it('等 DOM 落定才挂：进入展开态那一刻还没碰引擎，一拍之后才把锚点与浮层交进去', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.api().setOpen(true)
    expect(engine.calls).toHaveLength(0)
    await tick()
    expect(engine.calls).toHaveLength(1)
    expect(engine.calls[0]!.anchor).toBe(h.control)
    expect(engine.calls[0]!.floating).toBe(h.positioner)
  })

  it('交给引擎的参数：缺省 bottom-start 与 8px，坐标系走视口，要可用空间，不要箭头', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.api().setOpen(true)
    await tick()
    const options = engine.calls[0]!.options
    expect(options.placement).toBe('bottom-start')
    expect(options.offset).toBe(8)
    expect(options.strategy).toBe('fixed')
    expect(options.size).toBe(true)
    expect(options.dir).toBeUndefined()
    expect(options.arrow).toBeUndefined()
  })

  it('placement / offset / dir 由 props 覆盖', async () => {
    const engine = fakeEngine()
    const h = mount({ placement: 'top-end', offset: 2, dir: 'rtl' }, { position: engine.port })
    h.api().setOpen(true)
    await tick()
    const options = engine.calls[0]!.options
    expect(options.placement).toBe('top-end')
    expect(options.offset).toBe(2)
    expect(options.dir).toBe('rtl')
  })

  it('引擎回报的结果写进 context，连接层据此认落位', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.api().setOpen(true)
    await tick()
    expect((h.api().getPositionerProps() as Record<string, unknown>)['data-positioned']).toBeUndefined()
    engine.calls[0]!.emit(POSITION_RESULT)
    expect(h.position()).toEqual(POSITION_RESULT)
    expect((h.api().getPositionerProps() as Record<string, unknown>)['data-positioned']).toBe('')
  })

  it('重新展开先把上一轮坐标清掉：再次落位之前不算已定位', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.api().setOpen(true)
    await tick()
    engine.calls[0]!.emit(POSITION_RESULT)
    h.api().setOpen(false)
    // 收起中坐标还留着，退场要用
    expect(h.position()).toEqual(POSITION_RESULT)
    h.api().setOpen(true)
    expect(h.position()).toBeNull()
  })

  it('收起即撤订阅', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.api().setOpen(true)
    await tick()
    expect(engine.stops()).toBe(0)
    h.api().setOpen(false)
    expect(engine.stops()).toBe(1)
  })

  it('展开当拍又收起：那一拍到来时不再挂订阅', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.api().setOpen(true)
    h.api().setOpen(false)
    await tick()
    expect(engine.calls).toHaveLength(0)
  })

  it('锚点或浮层缺席都不挂', async () => {
    const engine = fakeEngine()
    const noAnchor = mount({}, { position: engine.port })
    noAnchor.setRef('getAnchorEl', () => null)
    noAnchor.api().setOpen(true)
    await tick()
    expect(engine.calls).toHaveLength(0)

    const noFloating = mount({}, { position: engine.port })
    noFloating.setRef('getFloatingEl', () => null)
    noFloating.api().setOpen(true)
    await tick()
    expect(engine.calls).toHaveLength(0)
  })

  it('没有引擎照常转移，坐标仍被显式置空', async () => {
    const h = mount()
    h.api().setOpen(true)
    await tick()
    expect(h.state()).toBe('open')
    expect(h.position()).toBeNull()
  })
})

describe('datePicker 真实退场资源', () => {
  it('逻辑关闭立即失活，Layer 与焦点域等 Presence 完成才释放；中途重开复用原登记', () => {
    const h = mount({ defaultOpen: true }, { withPresence: true })
    const presence = h.presence!
    const original = h.config.layerRegistry.list()[0]
    expect(original).toBeDefined()

    const leases: ExitLease[] = []
    const stopExit = presence.onBeforeExit(() => {
      leases.push(presence.claimExit(`date-picker exit ${leases.length + 1}`))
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

describe('层的拆除顺序', () => {
  it('逆序拆：先撤焦点域与消解层的订阅，最后才把层移出栈', async () => {
    const order: string[] = []
    const h = mount({}, { onLayerDispose: () => order.push('layer') })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    await tick()
    const remove = document.removeEventListener.bind(document)
    const spy = vi.spyOn(document, 'removeEventListener').mockImplementation(((type: string, listener: EventListener, opts?: boolean | EventListenerOptions) => {
      // focusout 只有焦点域摘、pointerdown 只有消解层摘，拿它们当各自的拆除标记
      if (type === 'focusout')
        order.push('focus-scope')
      if (type === 'pointerdown')
        order.push('dismiss')
      remove(type, listener, opts)
    }) as typeof document.removeEventListener)
    h.api().setOpen(false)
    spy.mockRestore()
    expect(order).toEqual(['focus-scope', 'dismiss', 'layer'])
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
  /** 夹具不渲染快捷选项列与确认钮，直接拿 getter 的处理器驱动。 */
  type Handlers = Record<string, (e?: unknown) => void> & { 'data-pressed'?: string }
  const presetProps = (h: Harness, value: string): Handlers => h.api().getPresetProps({ value }) as unknown as Handlers
  const confirmProps = (h: Harness): Handlers => h.api().getConfirmTriggerProps() as unknown as Handlers
  const fakeKey = (k: string): KeyboardEventInit => ({ key: k, repeat: false, isComposing: false })

  it('触发钮：keydown 在场、keyup 撤下；失焦撤下；触屏按下在场、抬起 / 取消撤下；鼠标不走这一路；按住本身不开合', () => {
    const h = mount()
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
    const h = mount({ defaultValue: '2026-07-28' })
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
    expect(h.value()).toEqual(['2026-07-28'])
  })

  it('时间格：按住投影，按列 + 值只亮那一格；Escape 收起浮层时一并撤下', async () => {
    const h = await open({ showTime: true, defaultValue: '2026-08-17T09:30', timeGranularity: 'minute' })
    const nine = h.timeColumn('hour').items.get('09')!
    const ten = h.timeColumn('hour').items.get('10')!
    pointer(nine, 'pointerdown', 'touch')
    expect(pressed(nine)).toBe(true)
    expect(pressed(ten)).toBe(false)
    pointer(nine, 'pointerup', 'touch')
    expect(pressed(nine)).toBe(false)
    // 键盘按住：keydown 冒泡到列会把这一格写进值（showTime 下不收起），按压面仍在
    ten.focus()
    key(ten, 'keydown', ' ')
    expect(pressed(ten)).toBe(true)
    expect(h.value()).toEqual(['2026-08-17T10:30'])
    expect(h.state()).toBe('open')
    press(active(), 'Escape')
    expect(h.state()).toBe('closed')
    expect(pressed(ten)).toBe(false)
  })

  it('快捷选项与确认钮：按住投影；Enter 写值 / 确认收起后由展开态的 exit 松开', () => {
    const h = mount({ defaultOpen: true, presets: [{ value: '2026-07-10', label: '某日' }, { value: '2026-07-20', label: '可用' }] })
    presetProps(h, '2026-07-10').onKeyDown!(fakeKey('Enter'))
    expect(presetProps(h, '2026-07-10')['data-pressed']).toBe('')
    expect(presetProps(h, '2026-07-20')['data-pressed']).toBeUndefined()
    presetProps(h, '2026-07-10').onKeyUp!(fakeKey('Enter'))
    expect(presetProps(h, '2026-07-10')['data-pressed']).toBeUndefined()
    presetProps(h, '2026-07-10').onKeyDown!(fakeKey('Enter'))
    presetProps(h, '2026-07-10').onClick!()
    expect(h.value()).toEqual(['2026-07-10'])
    expect(h.state()).toBe('closed')
    expect(presetProps(h, '2026-07-10')['data-pressed']).toBeUndefined()

    const timed = mount({ defaultOpen: true, showTime: true, defaultValue: '2026-08-17T09:30' })
    confirmProps(timed).onKeyDown!(fakeKey('Enter'))
    expect(confirmProps(timed)['data-pressed']).toBe('')
    confirmProps(timed).onClick!()
    expect(timed.state()).toBe('closed')
    expect(confirmProps(timed)['data-pressed']).toBeUndefined()
  })

  it('不进：整体禁用谁都不进；只读时清空钮、时间格与快捷选项不进（触发钮与确认钮只管开合，照有回执）；按不下去的快捷选项与藏起的确认钮不进', () => {
    const disabled = mount({ disabled: true, defaultOpen: true, showTime: true, defaultValue: '2026-08-17T09:30', presets: [{ value: '2026-07-10', label: '某日' }] })
    key(disabled.trigger, 'keydown', ' ')
    pointer(disabled.trigger, 'pointerdown', 'touch')
    key(disabled.clear, 'keydown', ' ')
    pointer(disabled.timeColumn('hour').items.get('09')!, 'pointerdown', 'touch')
    presetProps(disabled, '2026-07-10').onKeyDown!(fakeKey('Enter'))
    confirmProps(disabled).onKeyDown!(fakeKey('Enter'))
    expect(pressed(disabled.trigger)).toBe(false)
    expect(pressed(disabled.clear)).toBe(false)
    expect(pressed(disabled.timeColumn('hour').items.get('09')!)).toBe(false)
    expect(presetProps(disabled, '2026-07-10')['data-pressed']).toBeUndefined()
    expect(confirmProps(disabled)['data-pressed']).toBeUndefined()

    const readOnly = mount({ readOnly: true, defaultOpen: true, showTime: true, defaultValue: '2026-08-17T09:30', presets: [{ value: '2026-07-10', label: '某日' }] })
    key(readOnly.clear, 'keydown', ' ')
    pointer(readOnly.timeColumn('hour').items.get('09')!, 'pointerdown', 'touch')
    presetProps(readOnly, '2026-07-10').onKeyDown!(fakeKey('Enter'))
    expect(pressed(readOnly.clear)).toBe(false)
    expect(pressed(readOnly.timeColumn('hour').items.get('09')!)).toBe(false)
    expect(presetProps(readOnly, '2026-07-10')['data-pressed']).toBeUndefined()
    key(readOnly.trigger, 'keydown', ' ')
    expect(pressed(readOnly.trigger)).toBe(true)
    key(readOnly.trigger, 'keyup', ' ')
    confirmProps(readOnly).onKeyDown!(fakeKey('Enter'))
    expect(confirmProps(readOnly)['data-pressed']).toBe('')
    confirmProps(readOnly).onKeyUp!(fakeKey('Enter'))

    const bounded = mount({ defaultOpen: true, min: '2026-07-15', presets: [{ value: '2026-07-10', label: '界外' }, { value: '2026-07-20', label: '禁用', disabled: true }, { value: '2026-07-01/2026-07-31', label: '不配模式' }] })
    for (const value of ['2026-07-10', '2026-07-20', '2026-07-01/2026-07-31']) {
      presetProps(bounded, value).onKeyDown!(fakeKey('Enter'))
      expect(presetProps(bounded, value)['data-pressed']).toBeUndefined()
    }
    // 没开 showTime 时确认钮藏着；没有值时清空钮藏着
    confirmProps(bounded).onKeyDown!(fakeKey('Enter'))
    expect(confirmProps(bounded)['data-pressed']).toBeUndefined()
    key(bounded.clear, 'keydown', ' ')
    expect(pressed(bounded.clear)).toBe(false)
  })

  it('按住途中转入禁用 / 只读或值被清空：部件随即失效，不会再来 keyup，按压面由机器自己收', () => {
    const inert = mount({ defaultValue: '2026-07-28' })
    key(inert.trigger, 'keydown', 'Enter')
    expect(pressed(inert.trigger)).toBe(true)
    // 只读不拦触发钮
    inert.setProps({ readOnly: true })
    expect(pressed(inert.trigger)).toBe(true)
    inert.setProps({ disabled: true })
    expect(pressed(inert.trigger)).toBe(false)

    const readOnly = mount({ defaultOpen: true, showTime: true, defaultValue: '2026-08-17T09:30' })
    const nine = readOnly.timeColumn('hour').items.get('09')!
    pointer(nine, 'pointerdown', 'touch')
    expect(pressed(nine)).toBe(true)
    readOnly.setProps({ readOnly: true })
    expect(pressed(nine)).toBe(false)

    const cleared = mount({ defaultValue: '2026-07-28' })
    key(cleared.clear, 'keydown', 'Enter')
    expect(pressed(cleared.clear)).toBe(true)
    cleared.api().clear()
    expect(cleared.value()).toEqual([])
    expect(cleared.clear.hidden).toBe(true)
    expect(pressed(cleared.clear)).toBe(false)
  })
})

describe('多选：选中值在盒里排成标签', () => {
  type Handler = (event: unknown) => void

  it('与选中值同序排成标签，日按 locale 排成紧凑的数字写法；单选没有标签、标签行收起', () => {
    const multiple = mount({ multiple: true, defaultValue: ['2026-07-01', '2026-07-09'] }).api()
    expect(multiple.tags).toEqual([{ value: '2026-07-01', label: '2026/07/01' }, { value: '2026-07-09', label: '2026/07/09' }])
    expect((multiple.getTagListProps() as Record<string, unknown>).hidden).toBeUndefined()
    const single = mount({ defaultValue: '2026-07-01' }).api()
    expect(single.tags).toEqual([])
    expect((single.getTagListProps() as Record<string, unknown>).hidden).toBe(true)
  })

  it('月、周粒度的标签取周期的名字', () => {
    expect(mount({ multiple: true, granularity: 'month', defaultValue: ['2026-07-01'] }).api().tags[0]!.label).toBe('2026年7月')
    expect(mount({ multiple: true, granularity: 'week', defaultValue: ['2026-07-01'] }).api().tags[0]!.label).toBe('2026-W27')
  })

  it('多选时段位整体收起，选中值改由标签行呈现', () => {
    expect((mount({ multiple: true }).api().getSegmentGroupProps() as Record<string, unknown>).hidden).toBe(true)
    expect((mount({}).api().getSegmentGroupProps() as Record<string, unknown>).hidden).toBeUndefined()
  })

  it('超过 maxTagCount 的折进 +N：只摆前几枚，+N 那一枚带 data-count 并显形', () => {
    const api = mount({ multiple: true, maxTagCount: 2, defaultValue: ['2026-07-01', '2026-07-02', '2026-07-03', '2026-07-04'] }).api()
    expect(api.tags.map(tag => tag.value)).toEqual(['2026-07-01', '2026-07-02'])
    expect(api.overflowCount).toBe(2)
    expect(api.overflowText).toBe('+2')
    const overflow = api.getOverflowTagProps() as Record<string, unknown>
    expect(overflow['data-count']).toBe('2')
    expect(overflow.hidden).toBeUndefined()
  })

  it('没有选中时标签行承载整条占位，有了选中就撤下', () => {
    const h = mount({ multiple: true, placeholder: '请选择日期' })
    const list = h.api().getTagListProps() as Record<string, unknown>
    expect(list['data-placeholder-text']).toBe('请选择日期')
    expect(list['data-placeholder-shown']).toBe('')
    h.api().setValue(['2026-07-01'])
    expect((h.api().getTagListProps() as Record<string, unknown>)['data-placeholder-shown']).toBeUndefined()
  })

  it('删除钮摘掉它那一个；触发钮上按退格摘掉最后一个；只读时都不动', () => {
    const changes: string[][] = []
    const h = mount({ multiple: true, defaultValue: ['2026-07-01', '2026-07-02', '2026-07-03'], onValueChange: d => changes.push(d.value) })
    const remove = h.api().getItemDeleteTriggerProps({ value: '2026-07-02' }) as Record<string, unknown>
    expect(remove.tabindex).toBe(-1)
    ;(remove.onClick as Handler)(new MouseEvent('click'))
    expect(h.value()).toEqual(['2026-07-01', '2026-07-03'])
    const event = new KeyboardEvent('keydown', { key: 'Backspace', cancelable: true })
    ;((h.api().getTriggerProps() as Record<string, unknown>).onKeyDown as Handler)(event)
    expect(event.defaultPrevented).toBe(true)
    expect(h.value()).toEqual(['2026-07-01'])
    expect(changes).toEqual([['2026-07-01', '2026-07-03'], ['2026-07-01']])

    const readOnly = mount({ multiple: true, readOnly: true, defaultValue: ['2026-07-01'] })
    ;((readOnly.api().getTriggerProps() as Record<string, unknown>).onKeyDown as Handler)(new KeyboardEvent('keydown', { key: 'Backspace', cancelable: true }))
    expect(readOnly.value()).toEqual(['2026-07-01'])
  })

  it('表单出口：多选时一个选中值一份同名输入', () => {
    const api = mount({ multiple: true, name: 'days', defaultValue: ['2026-07-01', '2026-07-09'] }).api()
    expect((api.field.getHiddenInputProps({ value: '2026-07-09' }) as Record<string, unknown>).value).toBe('2026-07-09')
    expect((api.field.getHiddenInputProps({ value: '2026-07-09' }) as Record<string, unknown>).name).toBe('days')
  })
})

describe('datePickerStructure', () => {
  const parts = (nodes: readonly StructureChild[]): string[] => nodes.map(node => ('part' in node ? node.part : 'literal' in node ? `literal:${node.literal}` : 'instance'))

  it('单选：标题、盒里的段组与两颗钮、表单影子、浮层里一份日历；段与表单影子委派给分段输入', () => {
    const api = mount({ defaultValue: ['2026-07-28'] }).api()
    const nodes = datePickerStructure(api, { label: '出发日期' })
    expect(parts(nodes)).toEqual(['label', 'control', 'hidden-input', 'positioner'])
    expect(nodes[0]).toMatchObject({ text: '出发日期' })
    expect(nodes[2]).toMatchObject({ component: 'date-field' })
    const control = nodes[1]!.children!
    expect(parts(control)).toEqual(['segment-group', 'clear-trigger', 'trigger'])
    const group = (control[0] as StructureNode).children!
    expect(parts(group)).toEqual(['segment', 'literal:/', 'segment', 'literal:/', 'segment'])
    expect(group[0]).toMatchObject({ component: 'date-field', attrs: { index: '0' } })
    const content = (nodes[3]!.children![0] as StructureNode).children!
    expect(parts(content)).toEqual(['calendar'])
    const calendar = content[0] as StructureNode
    expect(parts(calendar.children!)).toEqual(['header', 'grid'])
    expect(calendar.children![0]).toMatchObject({ component: 'calendar-picker' })
  })

  it('多选、快捷选项、两个面板：标签行带删除钮，翻页钮分在首末两个面板；多选不带时间', () => {
    const api = mount({
      multiple: true,
      defaultValue: ['2026-07-01', '2026-07-09'],
      presets: [{ value: '2026-07-01', label: '月初' }],
      showTime: true,
      visibleCount: 2,
    }).api()
    const nodes = datePickerStructure(api, { slotted: name => name === 'label' })
    expect(nodes[0]).toMatchObject({ part: 'label', slot: { name: 'label' } })
    const control = nodes[1]!.children!
    expect(parts(control)).toEqual(['tag-list', 'clear-trigger', 'trigger'])
    const tags = (control[0] as StructureNode).children! as StructureNode[]
    expect(parts(tags)).toEqual(['tag', 'tag', 'overflow-tag'])
    expect(tags.every(tag => tag.component === 'tag')).toBe(true)
    expect(parts(tags[0]!.children!)).toEqual(['tag-label', 'item-delete-trigger'])
    const content = (nodes[3]!.children![0] as StructureNode).children! as StructureNode[]
    expect(parts(content)).toEqual(['preset-group', 'calendar', 'calendar'])
    const header = (index: number): string[] => parts((content[index]!.children![0] as StructureNode).children!)
    expect(header(1)).toEqual(['prev-year-trigger', 'prev-trigger', 'heading'])
    expect(header(2)).toEqual(['heading', 'next-trigger', 'next-year-trigger'])
  })

  it('单选带时间：日历之后按精度铺时间列（格的文字取 getTimeItemText），再铺底栏的确认钮（文字取当前语言包）', () => {
    const api = mount({ defaultValue: ['2026-07-28T09:30'], showTime: true, hourCycle: 12 }).api()
    const content = (datePickerStructure(api).at(-1)!.children![0] as StructureNode).children! as StructureNode[]
    expect(parts(content)).toEqual(['calendar', 'time-column', 'time-column', 'time-column', 'footer'])
    expect(content.slice(1, 4).map(column => column.attrs?.unit)).toEqual(['hour', 'minute', 'dayPeriod'])
    const dayPeriod = content[3]!.children! as StructureNode[]
    expect(dayPeriod.map(item => item.text)).toEqual(['00', '01'].map(value => api.getTimeItemText({ unit: 'dayPeriod', value })))
    expect(content.at(-1)!.children![0]).toMatchObject({ part: 'confirm-trigger', text: api.translations.confirmTrigger })
  })

  it('不给标题文字也没有 label 插槽时不铺标题；没有快捷选项与时间时浮层里只有日历', () => {
    const nodes = datePickerStructure(mount().api())
    expect(parts(nodes)).toEqual(['control', 'hidden-input', 'positioner'])
    expect(parts((nodes[2]!.children![0] as StructureNode).children!)).toEqual(['calendar'])
  })
})

describe('datePickerMachine 关闭原因', () => {
  // 收起意图带上这一次是怎么关的：取消（esc / 层外）常要回滚草稿，选完与「我填完了」不用
  const reasons = (fn: ReturnType<typeof vi.fn>) =>
    fn.mock.calls.map(c => c[0] as { open: boolean, reason?: string }).filter(d => !d.open).map(d => d.reason)

  it('escape 报 esc，层外按下报 interact-outside', async () => {
    const onOpenChange = vi.fn()
    const h = await open({ onOpenChange })
    press(active(), 'Escape')
    expect(h.state()).toBe('closed')
    click(h.trigger)
    await settle()
    await tick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick()
    expect(h.state()).toBe('closed')
    expect(reasons(onOpenChange)).toEqual(['esc', 'interact-outside'])
  })

  it('再点日历钮、再点输入行、段位上按 Enter、按确认钮都报 close-trigger', () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange, showTime: true })
    click(h.trigger)
    click(h.trigger)
    click(h.trigger)
    click(h.control)
    click(h.trigger)
    press(h.segments()[0]!, 'Enter')
    click(h.trigger)
    ;(h.api().getConfirmTriggerProps() as { onClick: () => void }).onClick()
    expect(h.state()).toBe('closed')
    expect(reasons(onOpenChange)).toEqual(['close-trigger', 'close-trigger', 'close-trigger', 'close-trigger'])
  })

  it('选中日期随之收起报 selection，setOpen(false) 报 programmatic，展开不带原因', () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange, defaultOpen: true })
    click(h.cell(h.rendered()[10]!))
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
    const h = mount({ defaultValue: '2026-07-28', clearable: false })
    expect(h.clear.hidden).toBe(true)
    expect([h.api().clearable, h.api().canClear]).toEqual([false, false])
    h.api().clear()
    expect(h.value()).toEqual(['2026-07-28'])
    expect(controlParts(datePickerStructure(h.api()))).toEqual(['segment-group', 'trigger'])
    h.api().setValue([])
    expect(h.value()).toEqual([])
  })

  it('缺省开着，与写 true 一样', () => {
    const h = mount({ defaultValue: '2026-07-28', clearable: true })
    expect(h.clear.hidden).toBe(false)
    expect(controlParts(datePickerStructure(mount({ defaultValue: '2026-07-28' }).api()))).toEqual(['segment-group', 'clear-trigger', 'trigger'])
  })
})
