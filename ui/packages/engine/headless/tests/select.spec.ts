// @vitest-environment jsdom
import type { Anchor, PositionEnginePort, PositionOptions, PositionResult, RuntimeConfig } from '@xihan-ui/core'
import type { ExitLease, PresenceHandle } from '@xihan-ui/core/presence'
import type { VanillaRuntime } from '@xihan-ui/core/vanilla'
import type { SelectApi, SelectSchema } from '../src/select'
import { createCounterIdGenerator, createRuntimeConfig, createScope, createService, normalizeProps } from '@xihan-ui/core'
import { createPresence } from '@xihan-ui/core/presence'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { connectSelect, selectMachine } from '../src/select'

type Props = SelectSchema['props']

/** 条目的唯一事实源：与作者写在部件上的声明等价，绝不从 DOM 回读。 */
const ITEMS = [
  { value: 'apple', text: 'Apple' },
  { value: 'banana', text: 'Banana' },
  { value: 'cherry', text: 'Cherry' },
] as const

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()
const BOOLEAN_ATTRS = new Set(['disabled', 'hidden', 'required', 'multiple'])

/** 最小 spread：与 WC 侧同一套翻译规则（on 之后全小写做事件名，布尔属性 toggle）。 */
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
    if (BOOLEAN_ATTRS.has(key)) {
      el.toggleAttribute(key, Boolean(raw))
      continue
    }
    el.setAttribute(key, String(raw))
  }
}

interface Harness {
  api: () => SelectApi
  config: RuntimeConfig
  presence: PresenceHandle | null
  root: HTMLElement
  form: HTMLFormElement | null
  positioner: HTMLElement
  send: (event: SelectSchema['event']) => void
  position: () => PositionResult | null
  /** 换掉锚点 / 浮层 ref，用来验它们缺席时不挂订阅。 */
  setRef: (key: 'getAnchorEl' | 'getFloatingEl', value: () => HTMLElement | null) => void
  trigger: HTMLButtonElement
  clear: HTMLButtonElement
  indicator: HTMLElement
  valueTextEl: HTMLElement
  content: HTMLElement
  list: HTMLElement
  footer: HTMLElement
  hiddenSelect: HTMLSelectElement
  item: (value: string) => HTMLElement
  setProps: (next: Partial<Props>) => void
  state: () => string
  value: () => string[]
  valueText: () => string[]
  highlighted: () => string | null
}

interface MountOptions {
  /** 这些条目每帧自报禁用，等价于作者写在条目部件上的 disabled 声明。 */
  disabledItems?: readonly string[]
  /** 把 root 包进一个 form，用于走原生提交出口。 */
  inForm?: boolean
  /** 定位引擎；不给即缺省，机器照常转移但不产出位置结果。 */
  position?: PositionEnginePort
  /** 本层被移出层栈时调一次，用来记拆除顺序。 */
  onLayerDispose?: () => void
  /** 用真实 Presence 驱动行为资源的退出租约。 */
  withPresence?: boolean
  /** 先渲染再启动机器：Vue / React 宿主先渲出带 tabindex 的部件，再在 mounted 里跑效应。缺省与 WC 宿主同序。 */
  renderFirst?: boolean
}

const runtimes: VanillaRuntime[] = []

function mount(initial: Partial<Props> = {}, options: MountOptions = {}): Harness {
  const doc = document
  const disabledItems = new Set(options.disabledItems ?? [])
  const runtime = createVanillaRuntime()
  runtimes.push(runtime)
  // props 挂在 signal 上：受控回写靠 watch 里的 track，改普通对象会被静默吞掉
  const props = runtime.signal<Partial<Props>>({ ...initial })

  const idGen = createCounterIdGenerator()
  const scope = createScope(null, idGen)

  const root = doc.createElement('div')
  const hiddenSelect = doc.createElement('select')
  const label = doc.createElement('label')
  label.textContent = '水果'
  const trigger = doc.createElement('button')
  const valueTextEl = doc.createElement('span')
  const indicator = doc.createElement('span')
  trigger.append(valueTextEl, indicator)
  // 清空钮是 trigger 的兄弟（按钮不能套按钮）
  const clear = doc.createElement('button')
  const positioner = doc.createElement('div')
  const content = doc.createElement('div')
  // list 是列表框本体，条目住在它里面；footer 是它的兄弟，两个适配器铺的都是这个形状
  const list = doc.createElement('div')
  const footer = doc.createElement('div')
  content.append(list, footer)
  positioner.appendChild(content)
  root.append(hiddenSelect, label, trigger, clear, positioner)
  const form = options.inForm ? doc.createElement('form') : null
  if (form) {
    form.appendChild(root)
    doc.body.appendChild(form)
  }
  else {
    doc.body.appendChild(root)
  }

  const itemEls = new Map<string, HTMLElement>()
  const textEls = new Map<string, HTMLElement>()
  const indicatorEls = new Map<string, HTMLElement>()
  for (const item of ITEMS) {
    const el = doc.createElement('div')
    const text = doc.createElement('span')
    text.textContent = item.text
    const mark = doc.createElement('span')
    el.append(text, mark)
    list.appendChild(el)
    itemEls.set(item.value, el)
    textEls.set(item.value, text)
    indicatorEls.set(item.value, mark)
  }

  const service = createService(selectMachine, {
    props: () => ({ ...props.get() }),
    runtime,
    scope,
  })

  const config: RuntimeConfig = createRuntimeConfig({ scope, idGenerator: idGen })
  const presence = options.withPresence
    ? createPresence({ open: (initial.open ?? initial.defaultOpen) ?? false, onRenderedChange: () => {} })
    : null
  service.refs.set('config', config)
  service.refs.set('registerLayer', () => {
    const handle = config.layerRegistry.register({
      kind: 'popover',
      node: () => content,
      branches: () => [trigger],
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
  service.refs.set('presence', presence)
  if (options.position)
    service.refs.set('position', options.position)
  service.refs.set('getAnchorEl', () => trigger)
  service.refs.set('getTriggerEl', () => trigger)
  service.refs.set('getFloatingEl', () => positioner)
  service.refs.set('getContentEl', () => content)

  const render = (): void => {
    const api = connectSelect(service, normalizeProps)
    spread(root, api.getRootProps() as Record<string, unknown>)
    spread(label, api.getLabelProps() as Record<string, unknown>)
    spread(trigger, api.getTriggerProps() as Record<string, unknown>)
    spread(valueTextEl, api.getValueTextProps() as Record<string, unknown>)
    valueTextEl.textContent = api.displayText
    spread(indicator, api.getIndicatorProps() as Record<string, unknown>)
    spread(clear, api.getClearTriggerProps() as Record<string, unknown>)
    spread(positioner, api.getPositionerProps() as Record<string, unknown>)
    spread(content, api.getContentProps() as Record<string, unknown>)
    spread(list, api.getListProps() as Record<string, unknown>)
    spread(footer, api.getFooterProps() as Record<string, unknown>)
    spread(hiddenSelect, api.getHiddenSelectProps() as Record<string, unknown>)
    // 影子选项按当前值补齐，与两个适配器同语义：选中态一律靠 option.selected 表达
    hiddenSelect.textContent = ''
    const blank = doc.createElement('option')
    blank.value = ''
    hiddenSelect.appendChild(blank)
    for (const [i, v] of api.value.entries()) {
      const option = doc.createElement('option')
      option.value = v
      option.textContent = api.valueText[i] ?? v
      option.selected = true
      hiddenSelect.appendChild(option)
    }
    for (const item of ITEMS) {
      const decl = { value: item.value, disabled: disabledItems.has(item.value) }
      spread(itemEls.get(item.value)!, api.getItemProps(decl) as Record<string, unknown>)
      spread(textEls.get(item.value)!, api.getItemTextProps(decl) as Record<string, unknown>)
      spread(indicatorEls.get(item.value)!, api.getItemIndicatorProps(decl) as Record<string, unknown>)
    }
  }

  if (options.renderFirst) {
    render()
    runtime.subscribe(render)
    runtime.start()
  }
  else {
    runtime.start()
    runtime.subscribe(render)
    render()
  }

  return {
    api: () => connectSelect(service, normalizeProps),
    config,
    presence,
    root,
    form,
    positioner,
    send: event => service.send(event),
    position: () => service.context.get('position'),
    setRef: (key, value) => service.refs.set(key, value),
    trigger,
    clear,
    indicator,
    valueTextEl,
    content,
    list,
    footer,
    hiddenSelect,
    item: v => itemEls.get(v)!,
    setProps: (next) => {
      props.set({ ...props.get(), ...next })
      render()
    },
    state: () => service.state.get(),
    value: () => service.context.get('value'),
    valueText: () => service.context.get('valueText'),
    highlighted: () => service.context.get('highlightedValue'),
  }
}

/** flush 在 vanilla 运行时是一枚微任务；消解层的交互再等一枚微任务武装。 */
function tick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0))
}

function press(el: HTMLElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

function click(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

/** 条目拿到焦点即认领高亮锚点（禁用条目同样认领）。 */
function focus(el: HTMLElement): void {
  el.dispatchEvent(new FocusEvent('focus'))
}

/** 表单出口的实际提交内容：以字段名重复对的形式读出。 */
function formEntries(form: HTMLFormElement): [string, string][] {
  return [...new FormData(form).entries()].map(([k, v]) => [k, String(v)])
}

/** 影子 select 的选中态：读全部 selectedOptions 的 value。 */
function submitted(el: HTMLSelectElement): string[] {
  return [...el.selectedOptions].map(o => o.value).filter(v => v !== '')
}

afterEach(() => {
  for (const runtime of runtimes.splice(0)) runtime.stop()
  document.body.innerHTML = ''
})

describe('select 真实退场资源', () => {
  it('逻辑关闭立即撤出交互树，Layer、DismissableLayer 与 FocusScope 等到 Presence 完成才释放', () => {
    const h = mount({ defaultOpen: true }, { withPresence: true })
    const presence = h.presence!
    expect(h.config.layerRegistry.list()).toHaveLength(1)

    let firstExit: ExitLease | undefined
    const stopFirstExit = presence.onBeforeExit(() => {
      firstExit = presence.claimExit('select test exit')
    })
    h.send({ type: 'CLOSE' })
    expect(h.state()).toBe('closed')
    expect(h.content.getAttribute('inert')).toBe('true')
    expect(h.content.getAttribute('aria-hidden')).toBe('true')
    expect(h.config.layerRegistry.list()).toHaveLength(1)

    presence.update(false)
    expect(firstExit?.settled).toBe(false)
    expect(h.config.layerRegistry.list()).toHaveLength(1)

    // 退场中重开沿用同一层登记，并结清旧视觉租约。
    h.send({ type: 'OPEN' })
    expect(firstExit?.settled).toBe(true)
    expect(h.config.layerRegistry.list()).toHaveLength(1)
    stopFirstExit()

    let finalExit: ExitLease | undefined
    const stopFinalExit = presence.onBeforeExit(() => {
      finalExit = presence.claimExit('select final exit')
    })
    h.send({ type: 'CLOSE' })
    presence.update(false)
    finalExit?.done()
    expect(h.config.layerRegistry.list()).toHaveLength(0)
    stopFinalExit()
  })
})

describe('selectMachine 值的形状与不变量', () => {
  it('选中值裸串是单选简写，null 是「受控但无选中」，内部一律归一成数组', () => {
    expect(mount({ defaultValue: 'apple' }).value()).toEqual(['apple'])
    expect(mount({ defaultValue: ['apple', 'cherry'], multiple: true }).value()).toEqual(['apple', 'cherry'])
    expect(mount({ defaultValue: null }).value()).toEqual([])
    expect(mount().value()).toEqual([])
  })

  it('单选下 setValue 截断到一个，多选去重：公开 API 造不出 UI 造不出的选中集合', () => {
    const single = mount()
    single.api().setValue(['apple', 'cherry'])
    expect(single.value()).toEqual(['apple'])

    const multi = mount({ multiple: true })
    multi.api().setValue(['apple', 'apple', 'cherry'])
    expect(multi.value()).toEqual(['apple', 'cherry'])
  })

  it('受控入参同样过不变量：单选传数组只认第一个', () => {
    expect(mount({ value: ['apple', 'cherry'] }).value()).toEqual(['apple'])
    expect(mount({ value: ['apple', 'apple'], multiple: true }).value()).toEqual(['apple'])
  })

  it('值按元素比：宿主每次传形状相同的新数组不重复发 onValueChange', () => {
    const onValueChange = vi.fn()
    const h = mount({ value: ['apple'], multiple: true, onValueChange })
    h.setProps({ value: ['apple'] })
    h.setProps({ value: ['apple'] })
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('setValue 收裸串按单选简写处理，不当字符序列拆', async () => {
    const single = mount()
    single.api().setValue('apple')
    expect(single.value()).toEqual(['apple'])
    await tick()
    expect(single.valueText()).toEqual(['Apple'])
    expect(single.api().displayText).toBe('Apple')

    const multi = mount({ multiple: true })
    multi.api().setValue('apple')
    expect(multi.value()).toEqual(['apple'])
    await tick()
    expect(multi.api().displayText).toBe('Apple')
  })

  it('multiple 运行期翻 false：非受控集合截回单选不变量并把这次收缩通知出去', async () => {
    const onValueChange = vi.fn()
    const h = mount({ multiple: true, defaultValue: ['apple', 'cherry'], onValueChange })
    await tick()
    expect(h.value()).toEqual(['apple', 'cherry'])

    h.setProps({ multiple: false })
    await tick()
    expect(h.value()).toEqual(['apple'])
    expect(onValueChange.mock.calls).toEqual([[{ value: ['apple'] }]])
  })

  it('multiple 运行期翻 false：值受控时只是重新归一，不代宿主改集合也不发通知', async () => {
    const onValueChange = vi.fn()
    const h = mount({ multiple: true, value: ['apple', 'cherry'], onValueChange })
    await tick()
    expect(h.value()).toEqual(['apple', 'cherry'])

    h.setProps({ multiple: false })
    await tick()
    // 受控值每次现算，截断是归一的结果而不是一次写入
    expect(h.value()).toEqual(['apple'])
    expect(onValueChange).not.toHaveBeenCalled()

    h.setProps({ multiple: true })
    await tick()
    expect(h.value()).toEqual(['apple', 'cherry'])
  })
})

describe('selectMachine 单选', () => {
  it('点条目落值并收起，先值后开合', async () => {
    const events: string[] = []
    const h = mount({
      defaultOpen: true,
      onValueChange: d => events.push(`value:${d.value.join(',')}`),
      onOpenChange: d => events.push(`open:${d.open}`),
    })
    await tick()
    click(h.item('banana'))
    expect(h.value()).toEqual(['banana'])
    expect(h.state()).toBe('closed')
    expect(events).toEqual(['value:banana', 'open:false'])
  })

  it('再点另一项是整体替换而不是累加', async () => {
    const h = mount({ defaultOpen: true })
    await tick()
    click(h.item('banana'))
    h.setProps({ open: undefined })
    h.api().setOpen(true)
    await tick()
    click(h.item('cherry'))
    expect(h.value()).toEqual(['cherry'])
  })

  it('值受控：点条目只发 onValueChange，不自改选中态', async () => {
    const onValueChange = vi.fn()
    const h = mount({ value: 'apple', defaultOpen: true, onValueChange })
    await tick()
    click(h.item('cherry'))
    expect(h.value()).toEqual(['apple'])
    expect(onValueChange).toHaveBeenCalledWith({ value: ['cherry'] })
  })

  it('content 报 aria-multiselectable=false', () => {
    expect(mount().list.getAttribute('aria-multiselectable')).toBe('false')
  })
})

describe('selectMachine 多选', () => {
  it('点条目在集合里累加且列表不收起', async () => {
    const h = mount({ multiple: true, defaultOpen: true })
    await tick()
    click(h.item('apple'))
    expect(h.value()).toEqual(['apple'])
    expect(h.state()).toBe('open')
    click(h.item('cherry'))
    expect(h.value()).toEqual(['apple', 'cherry'])
    expect(h.state()).toBe('open')
  })

  it('点已选中的项即取消选中', async () => {
    const h = mount({ multiple: true, defaultOpen: true, defaultValue: ['apple', 'cherry'] })
    await tick()
    click(h.item('apple'))
    expect(h.value()).toEqual(['cherry'])
  })

  it('多选不发 open-change：选完留在展开态继续选', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ multiple: true, defaultOpen: true, onOpenChange })
    await tick()
    click(h.item('apple'))
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('多选且 open 受控时选中不误发关闭意图', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ multiple: true, open: true, onOpenChange })
    await tick()
    click(h.item('apple'))
    expect(h.value()).toEqual(['apple'])
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('多选 + 值受控：点条目发出的是「加上这一项之后」的完整集合', async () => {
    const onValueChange = vi.fn()
    const h = mount({ multiple: true, value: ['apple'], defaultOpen: true, onValueChange })
    await tick()
    click(h.item('cherry'))
    expect(h.value()).toEqual(['apple'])
    expect(onValueChange).toHaveBeenCalledWith({ value: ['apple', 'cherry'] })
  })

  it('content 报 aria-multiselectable=true', () => {
    expect(mount({ multiple: true }).list.getAttribute('aria-multiselectable')).toBe('true')
  })

  it('展开时高亮锚点落在首个选中项上', async () => {
    const h = mount({ multiple: true, defaultValue: ['banana', 'cherry'] })
    h.api().setOpen(true)
    await tick()
    expect(h.highlighted()).toBe('banana')
  })

  it('自报禁用的条目点不进集合，键盘确认同样不认', async () => {
    const h = mount({ multiple: true, defaultOpen: true }, { disabledItems: ['banana'] })
    await tick()
    expect(h.item('banana').getAttribute('aria-disabled')).toBe('true')

    click(h.item('banana'))
    expect(h.value()).toEqual([])

    // 禁用条目照样认领锚点，但确认键不把它选进来
    focus(h.item('banana'))
    expect(h.highlighted()).toBe('banana')
    const enter = press(h.content, 'Enter')
    expect(h.value()).toEqual([])
    expect(enter.defaultPrevented).toBe(false)

    click(h.item('cherry'))
    expect(h.value()).toEqual(['cherry'])
  })

  it('确认键 Enter 与 Space 都切换高亮条目的选中态且不收起列表', async () => {
    const h = mount({ multiple: true, defaultOpen: true })
    await tick()
    // 无选中值打开不预落锚点，第一按先锚定首项；再按一次挪到次项，
    // 证明确认键认的是高亮而不是第一项
    press(h.content, 'ArrowDown')
    expect(h.highlighted()).toBe('apple')
    press(h.content, 'ArrowDown')
    expect(h.highlighted()).toBe('banana')

    const enter = press(h.content, 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    expect(h.value()).toEqual(['banana'])
    expect(h.state()).toBe('open')

    press(h.content, 'Enter')
    expect(h.value()).toEqual([])
    expect(h.state()).toBe('open')

    const space = press(h.content, ' ')
    expect(space.defaultPrevented).toBe(true)
    expect(h.value()).toEqual(['banana'])
    expect(h.state()).toBe('open')

    press(h.content, ' ')
    expect(h.value()).toEqual([])
    expect(h.state()).toBe('open')
  })

  it('虚拟化时 Home / End 与确认都按完整 collection 计算', async () => {
    const focusIndex = vi.fn()
    const collection = ITEMS.map(item => ({ value: item.value, label: item.text }))
    const h = mount({
      collection,
      virtualizer: { count: collection.length, scrollToIndex: vi.fn(), focusIndex, getRenderedItemRoots: () => [], getViewportElement: () => null },
      defaultOpen: true,
    })
    await tick()
    press(h.content, 'End')
    expect(h.highlighted()).toBe('cherry')
    expect(focusIndex).toHaveBeenLastCalledWith(2, expect.objectContaining({ align: 'auto' }))
    press(h.content, 'Enter')
    expect(h.value()).toEqual(['cherry'])
    expect(h.item('cherry').getAttribute('aria-posinset')).toBe('3')
    expect(h.item('cherry').getAttribute('aria-setsize')).toBe('3')
  })

  it('集合按点击先后排列，不跟文档序对齐', async () => {
    const h = mount({ multiple: true, defaultOpen: true })
    await tick()
    click(h.item('cherry'))
    click(h.item('apple'))
    expect(h.value()).toEqual(['cherry', 'apple'])
    await tick()
    expect(h.valueText()).toEqual(['Cherry', 'Apple'])
    expect(h.api().displayText).toBe('Cherry, Apple')
  })

  it('重新展开时锚点按文档序挑首个选中项，不跟点击序走', async () => {
    const h = mount({ multiple: true, defaultOpen: true })
    await tick()
    click(h.item('cherry'))
    click(h.item('apple'))
    expect(h.value()).toEqual(['cherry', 'apple'])

    h.api().setOpen(false)
    await tick()
    expect(h.state()).toBe('closed')
    h.api().setOpen(true)
    await tick()
    // 集合首项是 cherry，但列表里排在前面的 apple 才是锚点
    expect(h.highlighted()).toBe('apple')
  })
})

describe('selectSelect 形态轴', () => {
  it('不写 variant 时 root、positioner 与 control 都落 outline；写 subtle 如实落', () => {
    const fallback = mount()
    expect(fallback.root.getAttribute('data-variant')).toBe('outline')
    expect(fallback.positioner.getAttribute('data-variant')).toBe('outline')
    expect((fallback.api().getControlProps() as Record<string, unknown>)['data-variant']).toBe('outline')
    const subtle = mount({ variant: 'subtle' })
    expect(subtle.root.getAttribute('data-variant')).toBe('subtle')
    expect(subtle.positioner.getAttribute('data-variant')).toBe('subtle')
    expect((subtle.api().getControlProps() as Record<string, unknown>)['data-variant']).toBe('subtle')
  })
})

describe('selectSelect 家族角色', () => {
  it('control 投影 Field Chrome 的稳定角色与尺寸档（缺省 md），三个状态属性都在盒上', () => {
    const control = mount({ readOnly: true, invalid: true }).api().getControlProps() as Record<string, unknown>
    expect(control['data-xh-field-chrome']).toBe('')
    expect(control['data-xh-field-size']).toBe('md')
    expect(control['data-readonly']).toBe('')
    expect(control['data-invalid']).toBe('')
    expect((mount({ disabled: true }).api().getControlProps() as Record<string, unknown>)['data-disabled']).toBe('')
    expect((mount({ size: 'lg' }).api().getControlProps() as Record<string, unknown>)['data-xh-field-size']).toBe('lg')
  })

  it('清空钮走 Action Control 的 field-inset ghost 档，按 has-value 显隐，尺寸档随 size 缺省 md', () => {
    const h = mount()
    expect(h.clear.getAttribute('data-xh-action-control')).toBe('')
    expect(h.clear.getAttribute('data-xh-action-profile')).toBe('field-inset')
    expect(h.clear.getAttribute('data-xh-action-variant')).toBe('ghost')
    expect(h.clear.getAttribute('data-xh-action-display')).toBe('has-value')
    expect(h.clear.getAttribute('data-xh-action-size')).toBe('md')
    expect(h.clear.hasAttribute('data-xh-action-has-value')).toBe(false)
    expect(mount({ defaultValue: 'apple' }).clear.getAttribute('data-xh-action-has-value')).toBe('')
    expect(mount({ size: 'sm' }).clear.getAttribute('data-xh-action-size')).toBe('sm')
  })
})

describe('selectSelect 显示文本与表单出口', () => {
  it('无选中显示 placeholder 并给出 data-placeholder', () => {
    const h = mount({ placeholder: '请选择' })
    expect(h.api().displayText).toBe('请选择')
    expect(h.valueTextEl.hasAttribute('data-placeholder')).toBe(true)
  })

  it('单选显示选中项文本，多选按逗号连起来', async () => {
    const single = mount({ defaultValue: 'banana' })
    await tick()
    expect(single.api().displayText).toBe('Banana')

    const multi = mount({ multiple: true, defaultValue: ['apple', 'cherry'] })
    await tick()
    expect(multi.valueText()).toEqual(['Apple', 'Cherry'])
    expect(multi.api().displayText).toBe('Apple, Cherry')
    expect(multi.valueTextEl.hasAttribute('data-placeholder')).toBe(false)
  })

  // 条目要等适配器提交完 DOM 才带得上身份标记，那之前逐项退回值本身，不留空位
  it('文本尚未从 DOM 结算出来时逐项退回值本身，不显示占位', () => {
    const h = mount({ multiple: true, defaultValue: ['apple', 'cherry'], placeholder: '请选择' })
    expect(h.valueText()).toEqual(['apple', 'cherry'])
    expect(h.api().displayText).toBe('apple, cherry')
  })

  it('某个选中值在列表里没有对应条目时只有该项退回值本身，其余项文本不受牵连', async () => {
    const h = mount({ multiple: true })
    h.api().setValue(['apple', 'durian', 'cherry'])
    await tick()
    expect(h.value()).toEqual(['apple', 'durian', 'cherry'])
    expect(h.valueText()).toEqual(['Apple', 'durian', 'Cherry'])
    expect(h.api().displayText).toBe('Apple, durian, Cherry')
  })

  it('setValue([]) 清空：显示回占位、data-placeholder 回来、影子 select 只剩空串选项', async () => {
    const h = mount({ name: 'fruit', multiple: true, defaultValue: ['apple', 'cherry'], placeholder: '请选择' })
    await tick()
    expect(h.api().displayText).toBe('Apple, Cherry')
    expect(h.valueTextEl.hasAttribute('data-placeholder')).toBe(false)

    h.api().setValue([])
    await tick()
    expect(h.value()).toEqual([])
    expect(h.valueText()).toEqual([])
    expect(h.api().displayText).toBe('请选择')
    expect(h.valueTextEl.textContent).toBe('请选择')
    expect(h.valueTextEl.hasAttribute('data-placeholder')).toBe(true)
    expect([...h.hiddenSelect.options].map(o => o.value)).toEqual([''])
    expect(submitted(h.hiddenSelect)).toEqual([])
  })

  it('条目自报选中态：aria-selected 与 data-state 只认在集合里的值', () => {
    const h = mount({ multiple: true, defaultValue: ['apple', 'cherry'] })
    expect(h.item('apple').getAttribute('aria-selected')).toBe('true')
    expect(h.item('banana').getAttribute('aria-selected')).toBe('false')
    expect(h.item('cherry').getAttribute('data-state')).toBe('checked')
    expect(h.item('banana').getAttribute('data-state')).toBe('unchecked')
  })

  it('条目把 Collection Item 角色、尺寸、上下文与选择事实投影给三端', () => {
    const h = mount({ defaultValue: 'apple', size: 'lg' }, { disabledItems: ['banana'] })
    expect(h.item('apple').dataset).toMatchObject({
      xhCollectionItem: '',
      xhCollectionSize: 'lg',
      xhCollectionContext: 'overlay',
    })
    expect(h.item('banana').dataset).toMatchObject({
      xhCollectionItem: '',
      xhCollectionSize: 'lg',
      xhCollectionContext: 'overlay',
      disabled: '',
    })
    expect(h.item('apple').getAttribute('data-state')).toBe('checked')
    expect(h.item('apple').getAttribute('aria-selected')).toBe('true')
    expect(h.item('cherry').getAttribute('aria-selected')).toBe('false')
    const text = h.item('apple').querySelector('[data-part="item-text"]')
    const indicator = h.item('apple').querySelector('[data-part="item-indicator"]')
    expect(text?.getAttribute('data-xh-collection-slot')).toBe('text')
    expect(indicator?.getAttribute('data-xh-collection-slot')).toBe('indicator')
  })

  it('影子 select 靠 option.selected 表达选中，required 判得出「没选」', () => {
    const empty = mount({ name: 'fruit', required: true })
    expect(submitted(empty.hiddenSelect)).toEqual([])
    expect(empty.hiddenSelect.checkValidity()).toBe(false)

    const single = mount({ name: 'fruit', required: true, defaultValue: 'banana' })
    expect(single.hiddenSelect.value).toBe('banana')
    expect(single.hiddenSelect.checkValidity()).toBe(true)

    const multi = mount({ name: 'fruit', required: true, multiple: true, defaultValue: ['apple', 'cherry'] })
    expect(multi.hiddenSelect.multiple).toBe(true)
    expect(submitted(multi.hiddenSelect)).toEqual(['apple', 'cherry'])
    expect(multi.hiddenSelect.checkValidity()).toBe(true)
  })

  it('多选无选中时空串选项不被算作一次选中', () => {
    const h = mount({ name: 'fruit', required: true, multiple: true })
    expect(submitted(h.hiddenSelect)).toEqual([])
    expect(h.hiddenSelect.checkValidity()).toBe(false)
  })
})

describe('selectSelect 原生表单提交', () => {
  it('多选以重复的同名字段带出全部选中值，顺序跟集合走', async () => {
    const h = mount({ name: 'v', multiple: true, defaultOpen: true }, { inForm: true })
    await tick()
    click(h.item('cherry'))
    click(h.item('apple'))
    await tick()
    expect(formEntries(h.form!)).toEqual([['v', 'cherry'], ['v', 'apple']])
  })

  it('空集合不产出该字段：空串选项只为让 required 判得出「没选」', () => {
    const h = mount({ name: 'v', multiple: true, required: true }, { inForm: true })
    const data = new FormData(h.form!)
    expect(data.has('v')).toBe(false)
    expect(data.getAll('v')).toEqual([])
    expect(h.hiddenSelect.checkValidity()).toBe(false)
  })

  it('disabled 时整份不进提交', async () => {
    const h = mount({ name: 'v', multiple: true, defaultValue: ['apple', 'cherry'], disabled: true }, { inForm: true })
    await tick()
    expect(h.hiddenSelect.disabled).toBe(true)
    expect(formEntries(h.form!)).toEqual([])
  })
})

describe('selectSelect 列表框的名字', () => {
  const labelId = (h: Harness): string => h.root.querySelector('[data-part="label"]')!.id

  it('trigger 扮演 combobox：aria-haspopup 报列表框、aria-controls 指向它', () => {
    const h = mount()
    expect(h.trigger.getAttribute('role')).toBe('combobox')
    expect(h.trigger.getAttribute('aria-haspopup')).toBe('listbox')
    expect(h.trigger.getAttribute('aria-controls')).toBe(h.list.id)
  })

  it('名字与 trigger 同源：标题 + 当前值', () => {
    const h = mount({ labelled: true, defaultValue: 'apple' })
    expect(h.list.getAttribute('role')).toBe('listbox')
    expect(h.list.getAttribute('aria-labelledby')).toBe(`${labelId(h)} ${h.valueTextEl.id}`)
    expect(h.list.getAttribute('aria-labelledby')).toBe(h.trigger.getAttribute('aria-labelledby'))
  })

  // 指针打开不预落锚点，焦点歇在容器上：那一刻读屏只报得出它的名字与角色
  it('两个名字部件都没渲染时退回可写的兜底名，不留一个没名字的列表框', () => {
    const h = mount()
    expect(h.list.getAttribute('aria-label')).toBe('Options')
    h.setProps({ translations: { content: '城市' } })
    expect(h.list.getAttribute('aria-label')).toBe('城市')
  })
})

describe('selectSelect 收起态连打检索', () => {
  it('单选整体替换选中值且不展开', () => {
    const h = mount()
    press(h.trigger, 'c')
    expect(h.value()).toEqual(['cherry'])
    expect(h.state()).toBe('closed')
  })

  it('多选只增不减：敲字母把匹配项加进集合，再敲一次是幂等的', () => {
    const h = mount({ multiple: true, defaultValue: ['apple'] })
    press(h.trigger, 'c')
    expect(h.value()).toEqual(['apple', 'cherry'])
    press(h.trigger, 'c')
    expect(h.value()).toEqual(['apple', 'cherry'])
    expect(h.state()).toBe('closed')
  })
})

describe('selectSelect 清空按钮', () => {
  it('不占 Tab 位但对读屏可见；可及名走 translations.clearTrigger', () => {
    const h = mount({ defaultValue: 'apple' })
    expect(h.clear.getAttribute('tabindex')).toBe('-1')
    expect(h.clear.hasAttribute('aria-hidden')).toBe(false)
    expect(h.clear.getAttribute('aria-label')).toBe('Clear')
    h.setProps({ translations: { clearTrigger: '清空所选' } })
    expect(h.clear.getAttribute('aria-label')).toBe('清空所选')
  })

  it('没值 / 禁用 / 只读时整个 hidden 不灰留位；有值时顶替指示符', () => {
    const empty = mount()
    expect(empty.clear.hasAttribute('hidden')).toBe(true)
    expect(empty.indicator.hasAttribute('data-clearable')).toBe(false)
    expect(empty.api().canClear).toBe(false)

    const h = mount({ defaultValue: 'apple' })
    expect(h.clear.hasAttribute('hidden')).toBe(false)
    expect(h.clear.hasAttribute('disabled')).toBe(false)
    expect(h.clear.hasAttribute('data-disabled')).toBe(false)
    expect(h.clear.hasAttribute('data-state')).toBe(false)
    expect(h.indicator.hasAttribute('data-clearable')).toBe(true)
    expect(h.api().canClear).toBe(true)

    h.setProps({ disabled: true })
    expect(h.clear.hasAttribute('hidden')).toBe(true)
    h.setProps({ disabled: false, readOnly: true })
    expect(h.clear.hasAttribute('hidden')).toBe(true)
    expect(h.indicator.hasAttribute('data-clearable')).toBe(false)
  })

  it('按下不把焦点从 trigger 挪走；点完清空、不展开、焦点送回 trigger', () => {
    const h = mount({ defaultValue: ['apple', 'cherry'], multiple: true, placeholder: '请选择' })
    const down = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 })
    h.clear.dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)

    click(h.clear)
    expect(h.value()).toEqual([])
    expect(h.valueTextEl.textContent).toBe('请选择')
    expect(h.state()).toBe('closed')
    expect(h.clear.hasAttribute('hidden')).toBe(true)
    expect(document.activeElement).toBe(h.trigger)
  })

  it('api.clear 走同一条路：清空并通知一次', () => {
    const onValueChange = vi.fn()
    const h = mount({ defaultValue: 'apple', onValueChange })
    h.api().clear()
    expect(h.value()).toEqual([])
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(onValueChange).toHaveBeenCalledWith({ value: [] })
  })
})

describe('selectSelect 只读', () => {
  it('浮层照常展开、条目照常浏览，但选中值改不动、也清不掉', async () => {
    const h = mount({ readOnly: true, defaultValue: 'apple' })
    expect(h.trigger.getAttribute('aria-readonly')).toBe('true')
    expect(h.trigger.hasAttribute('disabled')).toBe(false)
    click(h.trigger)
    await tick()
    expect(h.state()).toBe('open')
    click(h.item('cherry'))
    expect(h.value()).toEqual(['apple'])
    expect(h.state()).toBe('open')
    press(h.content, 'ArrowDown')
    expect(h.highlighted()).toBe('banana')
    press(h.content, 'Enter')
    expect(h.value()).toEqual(['apple'])
    h.api().clear()
    expect(h.value()).toEqual(['apple'])
    h.api().setValue('cherry')
    expect(h.value()).toEqual(['apple'])
  })

  it('收起态连打与键盘清空都不动值', () => {
    const h = mount({ readOnly: true, defaultValue: 'apple' })
    press(h.trigger, 'c')
    expect(h.value()).toEqual(['apple'])
    press(h.trigger, 'Delete')
    expect(h.value()).toEqual(['apple'])
  })
})

describe('selectSelect 键盘清空', () => {
  it('delete 清空全部，列表不展开', () => {
    const h = mount({ defaultValue: ['apple', 'cherry'], multiple: true })
    const event = press(h.trigger, 'Delete')
    expect(event.defaultPrevented).toBe(true)
    expect(h.value()).toEqual([])
    expect(h.state()).toBe('closed')
  })

  it('backspace 单选清空、多选去掉最后一个', () => {
    const single = mount({ defaultValue: 'apple' })
    press(single.trigger, 'Backspace')
    expect(single.value()).toEqual([])

    const multi = mount({ defaultValue: ['apple', 'cherry'], multiple: true })
    press(multi.trigger, 'Backspace')
    expect(multi.value()).toEqual(['apple'])
    press(multi.trigger, 'Backspace')
    expect(multi.value()).toEqual([])
    expect(multi.state()).toBe('closed')
  })

  it('没值或禁用时不吞键', () => {
    const h = mount()
    expect(press(h.trigger, 'Delete').defaultPrevented).toBe(false)
    expect(press(h.trigger, 'Backspace').defaultPrevented).toBe(false)
    h.api().setValue('apple')
    h.setProps({ disabled: true })
    expect(press(h.trigger, 'Delete').defaultPrevented).toBe(false)
    expect(h.value()).toEqual(['apple'])
  })
})

/** 记账用的假定位引擎：每次 attach 的入参原样收下，撤订阅也记一笔。 */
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
        calls.push({ anchor, floating, options, emit: onResult })
        return () => {
          stops += 1
        }
      },
    },
  }
}

/** 等 n 帧：焦点域的落焦重试与归还都排在 rAF 上。 */
async function frames(n = 5): Promise<void> {
  for (let i = 0; i < n; i++)
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
}

const RESULT: PositionResult = { x: 12, y: 34, placement: 'bottom-start', hidden: false }

describe('selectSelect 浮层定位', () => {
  it('等 DOM 落定才挂：进入展开态那一刻还没碰引擎，一拍之后才把锚点与浮层交进去', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN' })
    expect(engine.calls).toHaveLength(0)
    await tick()
    expect(engine.calls).toHaveLength(1)
    expect(engine.calls[0]!.anchor).toBe(h.trigger)
    expect(engine.calls[0]!.floating).toBe(h.positioner)
  })

  it('交给引擎的参数：缺省 bottom-start 与 8px，坐标系走视口，要可用空间，不要箭头', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN' })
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
    h.send({ type: 'OPEN' })
    await tick()
    const options = engine.calls[0]!.options
    expect(options.placement).toBe('top-end')
    expect(options.offset).toBe(2)
    expect(options.dir).toBe('rtl')
  })

  it('引擎回报的结果写进 context，连接层据此认落位', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN' })
    await tick()
    expect((h.api().getPositionerProps() as Record<string, unknown>)['data-positioned']).toBeUndefined()
    engine.calls[0]!.emit(RESULT)
    expect(h.position()).toEqual(RESULT)
    expect((h.api().getPositionerProps() as Record<string, unknown>)['data-positioned']).toBe('')
  })

  it('重新展开先把上一轮坐标清掉：再次落位之前不算已定位', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN' })
    await tick()
    engine.calls[0]!.emit(RESULT)
    h.send({ type: 'CLOSE' })
    // 收起中坐标还留着，退场要用
    expect(h.position()).toEqual(RESULT)
    h.send({ type: 'OPEN' })
    expect(h.position()).toBeNull()
  })

  it('收起即撤订阅', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN' })
    await tick()
    expect(engine.stops()).toBe(0)
    h.send({ type: 'CLOSE' })
    expect(engine.stops()).toBe(1)
  })

  it('展开当拍又收起：那一拍到来时不再挂订阅', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN' })
    h.send({ type: 'CLOSE' })
    await tick()
    expect(engine.calls).toHaveLength(0)
  })

  it('锚点或浮层缺席就不挂', async () => {
    const engine = fakeEngine()
    const noAnchor = mount({}, { position: engine.port })
    noAnchor.setRef('getAnchorEl', () => null)
    noAnchor.send({ type: 'OPEN' })
    await tick()
    expect(engine.calls).toHaveLength(0)

    const noFloating = mount({}, { position: engine.port })
    noFloating.setRef('getFloatingEl', () => null)
    noFloating.send({ type: 'OPEN' })
    await tick()
    expect(engine.calls).toHaveLength(0)
  })

  it('没有引擎照常转移，只是没有位置结果', async () => {
    const h = mount()
    h.send({ type: 'OPEN' })
    await tick()
    expect(h.state()).toBe('open')
    expect(h.position()).toBeNull()
  })
})

describe('selectSelect 浮层的层与消解', () => {
  it('escape 收起并把关闭原因报成 esc', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.send({ type: 'OPEN' })
    await tick()
    press(document.body, 'Escape')
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'esc' })
  })

  it('层外按下指针收起并把关闭原因报成 interact-outside', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.send({ type: 'OPEN' })
    await tick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'interact-outside' })
  })

  it('收起之后这一层不再吃 Escape', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.send({ type: 'OPEN' })
    await tick()
    h.send({ type: 'CLOSE' })
    onOpenChange.mockClear()
    press(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('逆序拆：先撤焦点域与消解层的订阅，最后才把层移出栈', async () => {
    const order: string[] = []
    const h = mount({}, { onLayerDispose: () => order.push('layer') })
    h.send({ type: 'OPEN' })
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
    h.send({ type: 'CLOSE' })
    spy.mockRestore()
    expect(order).toEqual(['focus-scope', 'dismiss', 'layer'])
  })
})

describe('selectSelect 展开时的焦点', () => {
  it('有高亮锚点时焦点落在那个条目上', async () => {
    const h = mount({ defaultValue: 'banana' })
    h.send({ type: 'OPEN' })
    await frames()
    expect(h.highlighted()).toBe('banana')
    expect(document.activeElement).toBe(h.item('banana'))
  })

  it('挂载即展开且有选中值：先渲染后启动的宿主里，焦点挂载那一拍就落在选中条目上，不停在列表本体上', () => {
    const h = mount({ defaultOpen: true, defaultValue: 'banana' }, { renderFirst: true })
    // 机器挂载是同步的：焦点域建起那一刻锚点已由 open 态 entry 挑好
    expect(h.highlighted()).toBe('banana')
    expect(document.activeElement).toBe(h.item('banana'))
    expect(h.item('banana').getAttribute('tabindex')).toBe('0')
    expect(h.list.getAttribute('tabindex')).toBe('-1')
  })

  it('指针打开且无选中值：不落锚点，焦点歇在认领着 Tab 位的列表本体上', async () => {
    const h = mount()
    h.send({ type: 'OPEN' })
    await frames()
    // 没有条目认领 Tab 位，兜底的那一位在列表本体上
    expect(ITEMS.map(i => h.item(i.value).getAttribute('tabindex'))).toEqual(['-1', '-1', '-1'])
    expect(h.list.getAttribute('tabindex')).toBe('0')
    expect(document.activeElement).toBe(h.list)
  })

  it('关掉之后焦点归还 trigger——展开之前焦点在 body 上也一样', async () => {
    const h = mount({ defaultValue: 'banana' })
    expect(document.activeElement).toBe(document.body)
    h.send({ type: 'OPEN' })
    await frames()
    h.send({ type: 'CLOSE' })
    await frames()
    expect(document.activeElement).toBe(h.trigger)
  })

  it('tab 关掉的那一路把焦点让出去，不往回抢', async () => {
    const h = mount({ defaultValue: 'banana' })
    h.send({ type: 'OPEN' })
    await frames()
    h.send({ type: 'CLOSE', src: 'tab' })
    await frames()
    expect(document.activeElement).not.toBe(h.trigger)
  })
})

describe('selectSelect 虚拟化的桥晚到', () => {
  const collection = ITEMS.map(item => ({ value: item.value, label: item.text }))
  const bridge = (focusIndex: (index: number) => void) => ({ count: collection.length, scrollToIndex: vi.fn(), focusIndex, getRenderedItemRoots: () => [], getViewportElement: () => null })

  it('浮层开着、焦点掉在外面：桥一到就按完整 collection 补挑锚点，由桥交出焦点', async () => {
    const focusIndex = vi.fn()
    const h = mount({ collection, defaultValue: 'cherry' })
    h.send({ type: 'OPEN' })
    await frames()
    // 按需加载那一块晚到时列表还不在，展开那一刻的落焦扑空，焦点留在 trigger 上
    h.trigger.focus()
    h.setProps({ virtualizer: bridge(focusIndex) })
    await tick()
    expect(h.highlighted()).toBe('cherry')
    expect(focusIndex).toHaveBeenLastCalledWith(2, expect.objectContaining({ align: 'auto' }))
  })

  it('指针打开且无选中值：不落锚点，焦点交给认领着 Tab 位的列表本体', async () => {
    const focusIndex = vi.fn()
    const h = mount({ collection })
    h.send({ type: 'OPEN' })
    await frames()
    h.trigger.focus()
    h.setProps({ virtualizer: bridge(focusIndex) })
    await tick()
    expect(h.highlighted() ?? null).toBeNull()
    expect(focusIndex).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(h.list)
  })

  it('焦点已停在条目上、或浮层收着：桥到了也不抢焦点', async () => {
    const focusIndex = vi.fn()
    const h = mount({ collection, defaultValue: 'banana' })
    h.setProps({ virtualizer: bridge(focusIndex) })
    await tick()
    expect(focusIndex).not.toHaveBeenCalled()

    h.setProps({ virtualizer: undefined })
    h.send({ type: 'OPEN' })
    await frames()
    expect(document.activeElement).toBe(h.item('banana'))
    h.setProps({ virtualizer: bridge(focusIndex) })
    await tick()
    expect(focusIndex).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(h.item('banana'))
  })
})

describe('selectSelect 持焦点的条目离场', () => {
  const collection = ITEMS.map(item => ({ value: item.value, label: item.text }))
  const bridge = (focusIndex: (index: number) => void) => ({ count: collection.length, scrollToIndex: vi.fn(), focusIndex, getRenderedItemRoots: () => [], getViewportElement: () => null })

  /** 让 apple 拿到焦点，再把它移出 DOM、替适配器上报离场。 */
  function loseFocusedItem(h: Harness): void {
    h.item('apple').focus()
    expect(document.activeElement).toBe(h.item('apple'))
    h.item('apple').remove()
    h.send({ type: 'ITEM.LOST' })
  }

  it('虚拟滚动把焦点条目滚走：焦点交给列表本体，高亮留在原条目且不滚回去，方向键从它接着走', async () => {
    const focusIndex = vi.fn()
    const h = mount({ collection, defaultOpen: true, defaultValue: 'apple', virtualizer: bridge(focusIndex) })
    await frames()
    focusIndex.mockClear()
    loseFocusedItem(h)
    await tick()
    expect(document.activeElement).toBe(h.list)
    expect(h.highlighted()).toBe('apple')
    expect(focusIndex).not.toHaveBeenCalled()

    press(h.list, 'ArrowDown')
    expect(h.highlighted()).toBe('banana')
    expect(focusIndex).toHaveBeenLastCalledWith(1, expect.objectContaining({ align: 'auto' }))
  })

  it('没接虚拟化、条目被换掉：焦点跟着重挑出来的高亮条目走', async () => {
    const h = mount({ defaultOpen: true, defaultValue: 'apple' })
    await frames()
    loseFocusedItem(h)
    await tick()
    expect(h.highlighted()).toBe('banana')
    expect(document.activeElement).toBe(h.item('banana'))
  })

  it('虚拟窗口重建节点、同值的新条目还在：焦点还给它，不退到列表本体', async () => {
    const h = mount({ collection, defaultOpen: true, defaultValue: 'apple', virtualizer: bridge(vi.fn()) })
    await frames()
    loseFocusedItem(h)
    h.list.prepend(h.item('apple'))
    await tick()
    expect(document.activeElement).toBe(h.item('apple'))
  })

  it('焦点已经在别的控件上：不抢焦点', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    const h = mount({ collection, defaultOpen: true, defaultValue: 'apple', virtualizer: bridge(vi.fn()) })
    await frames()
    loseFocusedItem(h)
    outside.focus()
    await tick()
    expect(document.activeElement).toBe(outside)
  })

  it('落定前浮层已收起：不把焦点拉回收起的列表', async () => {
    const h = mount({ collection, defaultOpen: true, defaultValue: 'apple', virtualizer: bridge(vi.fn()) })
    await frames()
    loseFocusedItem(h)
    h.send({ type: 'CLOSE', src: 'tab' })
    await tick()
    expect(document.activeElement).toBe(document.body)
  })
})

describe('selectSelect 标签删除钮：就是 tag 的 close-trigger', () => {
  /** 把删除钮的 props 摊到一颗真按钮上，与适配器渲出来的节点同形。 */
  function deleteButton(h: Harness, value: string): HTMLButtonElement {
    const el = document.createElement('button')
    spread(el, h.api().getItemDeleteTriggerProps({ value }) as Record<string, unknown>)
    h.root.appendChild(el)
    return el
  }

  it('可及名走 translations.deleteItem，缺省 Delete + 标签文字；点按摘掉那个值并通知一次', async () => {
    const onValueChange = vi.fn()
    const h = mount({ multiple: true, defaultValue: ['apple', 'banana'], onValueChange })
    await tick()
    const props = h.api().getItemDeleteTriggerProps({ value: 'apple' })
    expect([props['data-scope'], props['data-part'], props.type]).toEqual(['tag', 'close-trigger', 'button'])
    // 标签本体也是同一份 tag 的 root：三轴与 data-value 齐全，触发器里不渲钮，root 不因带钮而变
    const root = h.api().getTagProps({ value: 'apple' })
    expect([root['data-scope'], root['data-part'], root['data-value'], root['data-variant'], root['data-state']]).toEqual(['tag', 'root', 'apple', 'subtle', 'open'])
    const remove0 = deleteButton(h, 'apple')
    expect(remove0.getAttribute('aria-label')).toBe('Delete Apple')
    // 可摘：留在原地、可按
    expect([remove0.hasAttribute('hidden'), remove0.hasAttribute('disabled'), remove0.hasAttribute('data-disabled')]).toEqual([false, false, false])
    h.setProps({ translations: { deleteItem: label => `移除${label}` } })
    const remove = deleteButton(h, 'apple')
    expect(remove.getAttribute('aria-label')).toBe('移除Apple')
    click(remove)
    expect(h.value()).toEqual(['banana'])
    expect(onValueChange.mock.calls).toEqual([[{ value: ['banana'] }]])
  })

  it('禁用：钮留在原地、原生 disabled 且标 data-disabled，标签本体置灰；点按不动值', () => {
    const onValueChange = vi.fn()
    const h = mount({ multiple: true, defaultValue: ['apple', 'banana'], disabled: true, onValueChange })
    const remove = deleteButton(h, 'apple')
    expect([remove.hasAttribute('hidden'), remove.hasAttribute('disabled'), remove.hasAttribute('data-disabled')]).toEqual([false, true, true])
    expect(h.api().getTagProps({ value: 'apple' })['data-disabled']).toBe('')
    click(remove)
    expect(h.value()).toEqual(['apple', 'banana'])
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('只读：点按送到机器的 VALUE.SET 被守卫挡下，不动值、不通知；标签本体不置灰', () => {
    const onValueChange = vi.fn()
    const h = mount({ multiple: true, defaultValue: ['apple', 'banana'], readOnly: true, onValueChange })
    expect(h.api().getTagProps({ value: 'apple' })['data-disabled']).toBeUndefined()
    click(deleteButton(h, 'apple'))
    expect(h.value()).toEqual(['apple', 'banana'])
    expect(onValueChange).not.toHaveBeenCalled()
  })
})

describe('按压通道：Space / Enter 与触屏按住投影 data-pressed，条目按 value 记、清空按钮只记部件', () => {
  type Dict = Record<string, unknown>
  const key = (name: string): KeyboardEvent => ({ key: name, repeat: false, isComposing: false, keyCode: 0 } as KeyboardEvent)
  const fire = (props: Dict, name: string, event: unknown): void => (props[name] as (e: unknown) => void)(event)
  // 部件上写了 disabled 就压过 collection：不传时留空，collection 里的禁用才查得到
  const itemProps = (h: Harness, value: string, disabled?: boolean): Dict => h.api().getItemProps(disabled === undefined ? { value } : { value, disabled }) as Dict
  const clearProps = (h: Harness): Dict => h.api().getClearTriggerProps() as Dict

  it('条目：keydown 在场、keyup 撤下；触屏按下在场、抬起撤下；失焦撤下；鼠标按下不走这一路', () => {
    const h = mount({ defaultOpen: true })
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'apple'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'apple')['data-pressed']).toBe('')
    fire(itemProps(h, 'apple'), 'onKeyUp', key(' '))
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'apple'), 'onPointerDown', { pointerType: 'touch' })
    expect(itemProps(h, 'apple')['data-pressed']).toBe('')
    fire(itemProps(h, 'apple'), 'onPointerUp', {})
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'apple'), 'onKeyDown', key('Enter'))
    expect(itemProps(h, 'apple')['data-pressed']).toBe('')
    fire(itemProps(h, 'apple'), 'onBlur', {})
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'apple'), 'onPointerDown', { pointerType: 'mouse' })
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
  })

  it('清空按钮：有值可清时投影同一副按压面，与条目互不串；另一个的 keyup 不把它松开', () => {
    const h = mount({ defaultOpen: true, defaultValue: 'apple' })
    fire(clearProps(h), 'onKeyDown', key(' '))
    expect(clearProps(h)['data-pressed']).toBe('')
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'apple'), 'onKeyUp', key(' '))
    expect(clearProps(h)['data-pressed']).toBe('')
    fire(clearProps(h), 'onKeyUp', key(' '))
    expect(clearProps(h)['data-pressed']).toBeUndefined()
    // 触屏按下走的是带 preventDefault 的那份 pointerdown
    fire(clearProps(h), 'onPointerDown', { pointerType: 'touch', button: 0, preventDefault: () => {} })
    expect(clearProps(h)['data-pressed']).toBe('')
    fire(clearProps(h), 'onPointerCancel', {})
    expect(clearProps(h)['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'banana'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'banana')['data-pressed']).toBe('')
    expect(clearProps(h)['data-pressed']).toBeUndefined()
    fire(clearProps(h), 'onKeyUp', key(' '))
    expect(itemProps(h, 'banana')['data-pressed']).toBe('')
  })

  it('不进：禁用 / 只读时两者都不进；没有值可清时清空按钮不进；条目自身禁用（部件声明或 collection）不进', () => {
    for (const inert of [{ disabled: true }, { readOnly: true }] as Partial<Props>[]) {
      const h = mount({ defaultOpen: true, defaultValue: 'apple', ...inert })
      fire(itemProps(h, 'banana'), 'onKeyDown', key(' '))
      fire(clearProps(h), 'onKeyDown', key(' '))
      expect(itemProps(h, 'banana')['data-pressed']).toBeUndefined()
      expect(clearProps(h)['data-pressed']).toBeUndefined()
    }
    const empty = mount({ defaultOpen: true })
    fire(clearProps(empty), 'onKeyDown', key(' '))
    expect(clearProps(empty)['data-pressed']).toBeUndefined()

    const h = mount({ defaultOpen: true, collection: [{ value: 'apple', disabled: true }, { value: 'banana' }] })
    fire(itemProps(h, 'apple'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'banana', true), 'onKeyDown', key(' '))
    expect(itemProps(h, 'banana')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'banana'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'banana')['data-pressed']).toBe('')
  })

  it('浮层收起即松开：按住 Enter 选中后条目随内容藏起，不会再来 keyup，按压面由机器收', () => {
    const h = mount({ defaultOpen: true })
    fire(itemProps(h, 'apple'), 'onKeyDown', key('Enter'))
    expect(itemProps(h, 'apple')['data-pressed']).toBe('')
    h.send({ type: 'ITEM.SELECT', value: 'apple' })
    expect(h.state()).toBe('closed')
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
    h.send({ type: 'OPEN' })
    expect(itemProps(h, 'apple')['data-pressed']).toBeUndefined()
  })

  it('按住途中转入禁用 / 只读、或值被清空：按压面由机器自己收，不等 keyup', () => {
    for (const inert of [{ disabled: true }, { readOnly: true }] as Partial<Props>[]) {
      const h = mount({ defaultOpen: true, defaultValue: 'apple' })
      fire(itemProps(h, 'banana'), 'onKeyDown', key(' '))
      expect(itemProps(h, 'banana')['data-pressed']).toBe('')
      h.setProps(inert)
      expect(itemProps(h, 'banana')['data-pressed']).toBeUndefined()
    }
    // 清空按钮：按住 Enter 清掉值，按钮随即藏起
    const h = mount({ defaultValue: 'apple' })
    fire(clearProps(h), 'onKeyDown', key('Enter'))
    expect(clearProps(h)['data-pressed']).toBe('')
    h.send({ type: 'VALUE.CLEAR' })
    expect(h.value()).toEqual([])
    expect(clearProps(h)['data-pressed']).toBeUndefined()
  })
})

describe('逐条语气', () => {
  it('写了 tone 的那条投影 data-tone，没写的不带属性', () => {
    const h = mount({ collection: [{ value: 'apple' }, { value: 'durian', tone: 'danger' }] })
    expect((h.api().getItemProps({ value: 'durian' }) as Record<string, unknown>)['data-tone']).toBe('danger')
    expect((h.api().getItemProps({ value: 'apple' }) as Record<string, unknown>)['data-tone']).toBeUndefined()
  })
})

describe('副文本', () => {
  it('取值器落家族的 description 槽', () => {
    const props = mount().api().getItemDescriptionProps({ value: 'apple' }) as Record<string, unknown>
    expect(props['data-xh-collection-slot']).toBe('description')
    expect(props['data-part']).toBe('item-description')
  })

  it('数据里写了的进元信息，没写的为 null', () => {
    const h = mount({ collection: [{ value: 'apple', description: '青苹果' }, { value: 'durian' }] })
    expect(h.api().collection.map(node => node.description)).toEqual(['青苹果', null])
  })
})

describe('select 整表取数失败', () => {
  type Dict = Record<string, unknown>

  it('error 时露出提示与重试钮、空态让位；同时在途时在途占位优先；不失败时两者都收起', () => {
    const api = mount({ collection: [], error: true }).api()
    expect(api.error).toBe(true)
    expect((api.getErrorProps() as Dict).role).toBe('alert')
    expect((api.getErrorProps() as Dict).hidden).toBeUndefined()
    expect((api.getRetryTriggerProps() as Dict).hidden).toBeUndefined()
    expect((api.getRetryTriggerProps() as Dict).tabindex).toBe(-1)
    expect((api.getEmptyProps() as Dict).hidden).toBe(true)

    const loading = mount({ collection: [], error: true, loading: true }).api()
    expect(loading.error).toBe(false)
    expect((loading.getErrorProps() as Dict).hidden).toBe(true)
    expect((loading.getLoadingProps() as Dict).hidden).toBeUndefined()

    const fine = mount({ collection: [] }).api()
    expect((fine.getErrorProps() as Dict).hidden).toBe(true)
    expect((fine.getRetryTriggerProps() as Dict).hidden).toBe(true)
    expect((fine.getEmptyProps() as Dict).hidden).toBeUndefined()
  })

  it('点重试钮派发 onRetry；浮层里没有高亮条目时 Enter / Space 也派发，不失败时不派发', () => {
    const onRetry = vi.fn()
    const h = mount({ collection: [], error: true, onRetry, defaultOpen: true })
    ;(h.api().getRetryTriggerProps() as { onClick: () => void }).onClick()
    expect(onRetry).toHaveBeenCalledTimes(1)
    press(h.content, 'Enter')
    press(h.content, ' ')
    expect(onRetry).toHaveBeenCalledTimes(3)

    const quiet = vi.fn()
    const fine = mount({ collection: [], onRetry: quiet, defaultOpen: true })
    press(fine.content, 'Enter')
    expect(quiet).not.toHaveBeenCalled()
  })

  it('提示与重试钮的文案缺省英文，translations 可覆盖', () => {
    expect(mount().api().translations.loadError).toBe('Couldn’t load options')
    expect(mount().api().translations.retry).toBe('Retry')
    const custom = mount({ translations: { loadError: '加载失败', retry: '再来一次' } }).api()
    expect(custom.translations.loadError).toBe('加载失败')
    expect(custom.translations.retry).toBe('再来一次')
  })
})

describe('多选上限 maxSelected', () => {
  it('选满后没选中的条目转禁用、点不进集合；已选的照旧能点掉，点掉即腾出名额', async () => {
    const h = mount({ multiple: true, maxSelected: 2, defaultOpen: true })
    await tick()
    click(h.item('apple'))
    expect(h.item('cherry').getAttribute('aria-disabled')).toBe('false')
    click(h.item('banana'))
    expect(h.value()).toEqual(['apple', 'banana'])

    // 满了：没选中的那一条转禁用，已选的不受影响
    expect(h.item('cherry').getAttribute('aria-disabled')).toBe('true')
    expect(h.item('cherry').hasAttribute('data-disabled')).toBe(true)
    expect(h.item('apple').getAttribute('aria-disabled')).toBe('false')
    click(h.item('cherry'))
    expect(h.value()).toEqual(['apple', 'banana'])

    click(h.item('apple'))
    expect(h.value()).toEqual(['banana'])
    expect(h.item('cherry').getAttribute('aria-disabled')).toBe('false')
    click(h.item('cherry'))
    expect(h.value()).toEqual(['banana', 'cherry'])
  })

  it('选满后确认键也加不进去，方向键跳过加不进去的条目', async () => {
    const h = mount({ multiple: true, maxSelected: 1, defaultOpen: true, defaultValue: ['banana'] })
    await tick()
    focus(h.item('cherry'))
    const enter = press(h.content, 'Enter')
    expect(h.value()).toEqual(['banana'])
    expect(enter.defaultPrevented).toBe(false)

    // 只剩已选的那一条可达：从它出发往下、往上都回到它自己
    focus(h.item('banana'))
    press(h.content, 'ArrowDown')
    expect(h.highlighted()).toBe('banana')
    press(h.content, 'ArrowUp')
    expect(h.highlighted()).toBe('banana')
  })

  it('机器自己也拦：绕过连接层直接送选中事件同样加不进去', async () => {
    const h = mount({ multiple: true, maxSelected: 1, defaultOpen: true, defaultValue: ['banana'] })
    await tick()
    h.send({ type: 'ITEM.SELECT', value: 'cherry' })
    expect(h.value()).toEqual(['banana'])
    h.send({ type: 'ITEM.SELECT', value: 'banana' })
    expect(h.value()).toEqual([])
  })

  it('只拦用户这一路的加选：setValue 与受控值超过上限也原样收下', async () => {
    const h = mount({ multiple: true, maxSelected: 1, defaultOpen: true })
    await tick()
    h.api().setValue(['apple', 'banana'])
    expect(h.value()).toEqual(['apple', 'banana'])
    // 已经超了：没选中的照样加不进去，已选的能点掉
    expect(h.item('cherry').getAttribute('aria-disabled')).toBe('true')
    click(h.item('apple'))
    expect(h.value()).toEqual(['banana'])

    expect(mount({ multiple: true, maxSelected: 1, value: ['apple', 'cherry'] }).value()).toEqual(['apple', 'cherry'])
  })

  it('单选下不生效；非整数向下取整，小于 1 不设上限', async () => {
    const single = mount({ maxSelected: 1, defaultOpen: true, defaultValue: 'apple' })
    await tick()
    expect(single.item('banana').getAttribute('aria-disabled')).toBe('false')
    expect(single.api().maxSelected).toBeNull()
    click(single.item('banana'))
    expect(single.value()).toEqual(['banana'])

    expect(mount({ multiple: true, maxSelected: 2.9 }).api().maxSelected).toBe(2)
    const unlimited = mount({ multiple: true, maxSelected: 0, defaultOpen: true })
    await tick()
    expect(unlimited.api().maxSelected).toBeNull()
    click(unlimited.item('apple'))
    click(unlimited.item('banana'))
    click(unlimited.item('cherry'))
    expect(unlimited.value()).toEqual(['apple', 'banana', 'cherry'])
  })

  it('虚拟列表按数据走：选满后方向键同样跳过加不进去的条目', async () => {
    const collection = [{ value: 'apple' }, { value: 'banana' }, { value: 'cherry' }]
    const focusIndex = vi.fn()
    const h = mount({
      multiple: true,
      maxSelected: 1,
      defaultOpen: true,
      defaultValue: ['banana'],
      collection,
      virtualizer: { count: 3, scrollToIndex: vi.fn(), focusIndex, getRenderedItemRoots: () => [], getViewportElement: () => null },
    })
    await tick()
    h.send({ type: 'ITEM.HIGHLIGHT', value: 'banana' })
    press(h.content, 'ArrowDown')
    expect(h.highlighted()).toBe('banana')

    h.send({ type: 'ITEM.HIGHLIGHT', value: 'cherry' })
    press(h.content, 'Enter')
    expect(h.value()).toEqual(['banana'])
  })
})

describe('select 鼠标停着时的高亮', () => {
  /** 鼠标移到 (x, 20)；坐标与上次相同即鼠标没动。 */
  const move = (el: HTMLElement, x: number): void => {
    el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: x, clientY: 20 }))
  }

  // 键盘把列表滚走后，浏览器会替停着的鼠标补发指针事件，坐标还是鼠标上一次的位置
  it('鼠标没动的移动事件不改高亮也不挪焦点，真的划过才跟过去', async () => {
    const h = mount({ defaultValue: 'apple' })
    h.send({ type: 'OPEN' })
    await frames()
    expect(document.activeElement).toBe(h.item('apple'))
    move(h.item('banana'), 100)
    expect(h.highlighted()).toBe('banana')
    press(h.item('banana'), 'Home')
    expect(h.highlighted()).toBe('apple')
    move(h.item('banana'), 100)
    expect(h.highlighted()).toBe('apple')
    expect(document.activeElement).toBe(h.item('apple'))
    move(h.item('banana'), 101)
    expect(h.highlighted()).toBe('banana')
    expect(document.activeElement).toBe(h.item('banana'))
  })
})
