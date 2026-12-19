// @vitest-environment jsdom
import type { Anchor, PositionEnginePort, PositionOptions, PositionResult, RuntimeConfig } from '@xihan-ui/core'
import type { ExitLease, PresenceHandle } from '@xihan-ui/core/presence'
import type { VanillaRuntime } from '@xihan-ui/core/vanilla'
import type { MenuApi, MenuSchema } from '../src/menu'
import { createCounterIdGenerator, createRuntimeConfig, createScope, createService, normalizeProps } from '@xihan-ui/core'
import { createPresence } from '@xihan-ui/core/presence'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { connectMenu, menuItemText, menuMachine, menuOpensOnHover } from '../src/menu'

type Props = MenuSchema['props']
type Dict = Record<string, unknown>

/** 条目的唯一事实源：与作者写在部件上的声明等价，绝不从 DOM 回读。 */
const ITEMS = [
  { value: 'copy', text: '复制' },
  { value: 'paste', text: '粘贴' },
  { value: 'delete', text: '删除' },
] as const

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()
const BOOLEAN_ATTRS = new Set(['disabled', 'hidden'])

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
  api: () => MenuApi
  config: RuntimeConfig
  presence: PresenceHandle | null
  service: ReturnType<typeof createService<MenuSchema>>
  send: (event: MenuSchema['event']) => void
  trigger: HTMLButtonElement
  positioner: HTMLElement
  content: HTMLElement
  item: (value: string) => HTMLElement
  state: () => string
  position: () => PositionResult | null
  focusedValue: () => string | null
  /** 换掉锚点 / 浮层 ref，用来验它们缺席时不挂订阅。 */
  setRef: (key: 'getAnchorEl' | 'getFloatingEl', value: () => HTMLElement | null) => void
  /** 改 props，机器的 watch 随之触发。 */
  setProps: (next: Partial<Props>) => void
}

interface MountOptions {
  /** 定位引擎；不给即缺省，机器照常转移但不产出位置结果。 */
  position?: PositionEnginePort
  /** 本层被移出层栈时调一次，用来记拆除顺序。 */
  onLayerDispose?: () => void
  /** 注入真实 Presence，验证行为资源延迟到视觉退场完成后释放。 */
  withPresence?: boolean
}

const runtimes: VanillaRuntime[] = []

function mount(initial: Partial<Props> = {}, options: MountOptions = {}): Harness {
  const doc = document
  const runtime = createVanillaRuntime()
  runtimes.push(runtime)
  // props 走信号：机器的 watch 才追得到 disabled 这类变化
  const props = runtime.signal<Partial<Props>>({ ...initial })

  const idGen = createCounterIdGenerator()
  const scope = createScope(null, idGen)

  const root = doc.createElement('div')
  const trigger = doc.createElement('button')
  const positioner = doc.createElement('div')
  const content = doc.createElement('div')
  positioner.appendChild(content)
  root.append(trigger, positioner)
  doc.body.appendChild(root)

  const itemEls = new Map<string, HTMLElement>()
  for (const item of ITEMS) {
    const el = doc.createElement('div')
    el.textContent = item.text
    content.appendChild(el)
    itemEls.set(item.value, el)
  }

  const service = createService(menuMachine, { props: () => props.get(), runtime, scope })

  const config: RuntimeConfig = createRuntimeConfig({ scope, idGenerator: idGen })
  const presence = options.withPresence
    ? createPresence({ open: (initial.open ?? initial.defaultOpen) ?? false, onRenderedChange: () => {} })
    : null
  service.refs.set('config', config)
  service.refs.set('presence', presence)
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
  if (options.position)
    service.refs.set('position', options.position)
  service.refs.set('getAnchorEl', () => trigger)
  service.refs.set('getFloatingEl', () => positioner)
  service.refs.set('getContentEl', () => content)

  const render = (): void => {
    const api = connectMenu(service, normalizeProps)
    spread(trigger, api.getTriggerProps() as Dict)
    spread(positioner, api.getPositionerProps() as Dict)
    spread(content, api.getContentProps() as Dict)
    for (const item of ITEMS)
      spread(itemEls.get(item.value)!, api.getItemProps({ value: item.value }) as Dict)
  }

  runtime.start()
  runtime.subscribe(render)
  render()

  return {
    api: () => connectMenu(service, normalizeProps),
    config,
    presence,
    service,
    send: event => service.send(event),
    trigger,
    positioner,
    content,
    item: v => itemEls.get(v)!,
    state: () => service.state.get(),
    position: () => service.context.get('position'),
    focusedValue: () => service.context.get('focusedValue'),
    setRef: (key, value) => service.refs.set(key, value),
    setProps: next => props.set({ ...props.get(), ...next }),
  }
}

/** flush 在 vanilla 运行时是一枚微任务；消解层的交互再等一枚微任务武装。 */
function tick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0))
}

/** 等 n 帧：焦点域的落焦重试与归还都排在 rAF 上。 */
async function frames(n = 5): Promise<void> {
  for (let i = 0; i < n; i++)
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
}

function press(el: HTMLElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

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

const RESULT: PositionResult = { x: 12, y: 34, placement: 'bottom-start', hidden: false }

afterEach(() => {
  for (const runtime of runtimes.splice(0)) runtime.stop()
  document.body.innerHTML = ''
})

describe('menuOpensOnHover：这张菜单是不是悬停就展开', () => {
  it('写了 openOnHover 按它；没写时子菜单开启、普通菜单关闭', () => {
    expect(menuOpensOnHover({})).toBe(false)
    expect(menuOpensOnHover({ submenu: true })).toBe(true)
    expect(menuOpensOnHover({ openOnHover: true })).toBe(true)
    expect(menuOpensOnHover({ submenu: true, openOnHover: false })).toBe(false)
  })
})

describe('触发按钮的名字', () => {
  it('没写 translations.trigger 时连键都不带：触发器合并到别家按钮上时不盖掉那颗钮自己的名字', () => {
    const h = mount()
    expect(h.trigger.hasAttribute('aria-label')).toBe(false)
    expect('aria-label' in h.api().getTriggerProps()).toBe(false)
  })

  it('按钮里只有图标时写 translations.trigger：落成按钮的 aria-label，菜单容器仍经 aria-labelledby 指回它', () => {
    const h = mount({ translations: { trigger: '筛选部门' } })
    expect(h.trigger.getAttribute('aria-label')).toBe('筛选部门')
    expect(h.content.getAttribute('aria-labelledby')).toBe(h.trigger.id)
  })
})

describe('条目高亮标记', () => {
  it('收起态没有锚点：条目不打 data-highlighted，Tab 位也不归任何条目', () => {
    const h = mount()
    const item = h.api().getItemProps({ value: 'copy' }) as Dict
    expect(item['data-highlighted']).toBeUndefined()
    expect(item.tabindex).toBe(-1)
  })

  it('焦点落到条目上即同步打 data-highlighted，且整组只有它一个', () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'none' })
    h.send({ type: 'ITEM.FOCUS', value: 'copy' })
    expect(h.api().focusedValue).toBe('copy')
    expect((h.api().getItemProps({ value: 'copy' }) as Dict)['data-highlighted']).toBe('')
    expect((h.api().getItemProps({ value: 'copy' }) as Dict).tabindex).toBe(0)
    expect((h.api().getItemProps({ value: 'paste' }) as Dict)['data-highlighted']).toBeUndefined()
  })

  it('条目与子菜单触发项投影 Collection Item 的 overlay 语境与尺寸档，子部件落槽，子层开着时触发项报 data-in-path', () => {
    const h = mount({ size: 'sm' })
    const row = { 'data-xh-collection-item': '', 'data-xh-collection-size': 'sm', 'data-xh-collection-context': 'overlay' }
    expect(h.api().getItemProps({ value: 'copy' }) as Dict).toMatchObject({ ...row, 'aria-disabled': 'false' })
    expect((h.api().getItemProps({ value: 'copy' }) as Dict)['aria-selected']).toBeUndefined()
    expect((h.api().getItemTextProps({ value: 'copy' }) as Dict)['data-xh-collection-slot']).toBe('text')
    // 标记位是常显的前导图标槽，不是选中对号
    expect((h.api().getItemIndicatorProps({ value: 'copy' }) as Dict)['data-xh-collection-slot']).toBe('indicator')
    expect((h.api().getItemDescriptionProps({ value: 'copy' }) as Dict)['data-xh-collection-slot']).toBe('description')
    expect((h.api().getSeparatorProps() as Dict)['data-xh-collection-separator']).toBe('')

    const closed = h.api().getSubmenuTriggerProps({ value: 'copy' }) as Dict
    expect(closed).toMatchObject({ ...row, 'data-state': 'closed' })
    expect(closed['data-in-path']).toBeUndefined()
    h.send({ type: 'OPEN', focus: 'none' })
    expect(h.api().getSubmenuTriggerProps({ value: 'copy' }) as Dict).toMatchObject({ 'data-state': 'open', 'data-in-path': '' })
    expect((h.api().getItemProps({ value: 'paste' }) as Dict)['data-xh-collection-size']).toBe('sm')
  })

  it('逐条语气只认 collection 里这一条自己写的，菜单级 tone 不下发给条目', () => {
    const h = mount({
      tone: 'brand',
      collection: [{ value: 'copy' }, { value: 'paste' }, { value: 'delete', tone: 'danger' }],
    })
    expect(h.api().collection.map(node => node.tone)).toEqual([null, null, 'danger'])
    expect((h.api().getItemProps({ value: 'delete' }) as Dict)['data-tone']).toBe('danger')
    // 菜单级 tone 只落在 content 上；没写语气的条目不带属性，保持家族中性档
    expect((h.api().getContentProps() as Dict)['data-tone']).toBe('brand')
    expect((h.api().getItemProps({ value: 'copy' }) as Dict)['data-tone']).toBeUndefined()
  })

  it('说明与快捷键原样进元信息，未写时为 null', () => {
    const h = mount({
      collection: [
        { value: 'copy', label: '复制', description: '连同格式', shortcut: '⌘ C' },
        { value: 'paste', label: '粘贴' },
      ],
    })
    expect(h.api().collection.map(node => [node.description, node.shortcut])).toEqual([
      ['连同格式', '⌘ C'],
      [null, null],
    ])
  })

  it('快捷键落家族的 shortcut 槽，对读屏隐藏：可及名由条目文字承担', () => {
    const props = mount().api().getItemShortcutProps({ value: 'copy' }) as Dict
    expect(props['data-xh-collection-slot']).toBe('shortcut')
    expect(props['aria-hidden']).toBe(true)
    expect(props['data-part']).toBe('item-shortcut')
  })

  it('快捷键不进连打检索串：取字只认 item-text', () => {
    const content = document.createElement('div')
    content.innerHTML = `<div data-scope="menu" data-part="item"><span data-scope="menu" data-part="item-text">复制</span><span data-scope="menu" data-part="item-shortcut">⌘ C</span></div>`
    expect(menuItemText(content.firstElementChild as HTMLElement)).toBe('复制')
  })

  it('分组身份与标题原样进元信息，未写时为 null', () => {
    const h = mount({
      collection: [
        { value: 'compact', label: '紧凑', group: 'density', groupLabel: '行高' },
        { value: 'comfortable', label: '宽松', group: 'density' },
        { value: 'reset', label: '重置' },
      ],
    })
    expect(h.api().collection.map(node => [node.group, node.groupLabel])).toEqual([
      ['density', '行高'],
      ['density', null],
      [null, null],
    ])
    // 分组标题的 id 由 group 身份派生，group 与 group-label 靠它互相认领
    const label = h.api().getGroupLabelProps({ value: 'density' }) as Dict
    expect((h.api().getGroupProps({ value: 'density' }) as Dict)['aria-labelledby']).toBe(label.id)
  })

  it('没有 collection 时条目不发 data-tone：作者直接写在部件上的那份原样留着', () => {
    const h = mount({ tone: 'danger' })
    const props = h.api().getItemProps({ value: 'copy' }) as Dict
    expect('data-tone' in props).toBe(true)
    expect(props['data-tone']).toBeUndefined()
  })

  it('焦点回到 content 自身时锚点清空，标记随之摘掉', () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'none' })
    h.send({ type: 'ITEM.FOCUS', value: 'copy' })
    h.send({ type: 'FOCUS.CLEAR' })
    expect((h.api().getItemProps({ value: 'copy' }) as Dict)['data-highlighted']).toBeUndefined()
  })

  it('装饰箭头对读屏隐藏：aria-hidden 写布尔', () => {
    const h = mount()
    expect((h.api().getArrowProps() as Dict)['aria-hidden']).toBe(true)
  })
})

describe('选择型条目', () => {
  it('checkbox 具有 menuitemcheckbox 语义，激活后切换值且默认保持展开', () => {
    const onCheckboxValueChange = vi.fn()
    const h = mount({ defaultOpen: true, defaultCheckboxValue: ['copy'], onCheckboxValueChange })

    expect(h.api().checkboxValue).toEqual(['copy'])
    expect(h.api().getCheckboxItemProps({ value: 'copy' }) as Dict).toMatchObject({
      'role': 'menuitemcheckbox',
      'aria-checked': 'true',
      'data-state': 'checked',
    })

    h.send({ type: 'ITEM.SELECT', value: 'copy', kind: 'checkbox', close: false })
    expect(h.state()).toBe('open')
    expect(h.api().checkboxValue).toEqual([])
    expect(onCheckboxValueChange).toHaveBeenCalledExactlyOnceWith({ value: [] })
  })

  it('radio 以 group 为受控键，同组只保留一项', () => {
    const onRadioValueChange = vi.fn()
    const h = mount({ defaultOpen: true, defaultRadioValue: { density: 'compact' }, onRadioValueChange })

    expect(h.api().getRadioItemProps({ value: 'compact', group: 'density' }) as Dict).toMatchObject({
      'role': 'menuitemradio',
      'aria-checked': 'true',
    })
    h.send({ type: 'ITEM.SELECT', value: 'comfortable', kind: 'radio', group: 'density', close: false })
    expect(h.api().radioValue).toEqual({ density: 'comfortable' })
    expect(onRadioValueChange).toHaveBeenCalledExactlyOnceWith({ value: { density: 'comfortable' } })
    expect(h.state()).toBe('open')
  })

  it('选择型条目显式 closeOnSelect 后沿普通命令路径关闭', () => {
    const h = mount({ defaultOpen: true })
    const props = h.api().getCheckboxItemProps({ value: 'copy', closeOnSelect: true }) as Dict
    expect(props.role).toBe('menuitemcheckbox')
    h.send({ type: 'ITEM.SELECT', value: 'copy', kind: 'checkbox', close: true })
    expect(h.api().checkboxValue).toEqual(['copy'])
    expect(h.state()).toBe('closed')
  })

  it('radio 缺少 group 立即报错，不静默并入默认组', () => {
    const h = mount()
    expect(() => h.api().getRadioItemProps({ value: 'compact', group: '' })).toThrow('必须声明非空 group')
    expect(() => mount({ collection: [{ value: 'compact', kind: 'radio' }] })).toThrow('必须声明非空 group')
  })

  it('choice indicator 从条目上下文读取同一份选中事实', () => {
    const h = mount({ defaultCheckboxValue: ['copy'], defaultRadioValue: { density: 'compact' } })
    expect(h.api().getItemIndicatorProps({ value: 'copy', kind: 'checkbox' }) as Dict).toMatchObject({
      'data-state': 'checked',
      'data-xh-menu-choice-indicator': 'checkbox',
    })
    expect(h.api().getItemIndicatorProps({ value: 'comfortable', group: 'density', kind: 'radio' }) as Dict).toMatchObject({
      'data-state': 'unchecked',
      'data-xh-menu-choice-indicator': 'radio',
    })
  })
})

describe('menu 浮层定位', () => {
  it('等 DOM 落定才挂：进入展开态那一刻还没碰引擎，一拍之后才把锚点与浮层交进去', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN', focus: 'none' })
    expect(engine.calls).toHaveLength(0)
    await tick()
    expect(engine.calls).toHaveLength(1)
    expect(engine.calls[0]!.anchor).toBe(h.trigger)
    expect(engine.calls[0]!.floating).toBe(h.positioner)
  })

  it('交给引擎的参数：缺省 bottom-start 与 8px，坐标系走视口，要可用空间，箭头量由这边交进去', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    const options = engine.calls[0]!.options
    expect(options.placement).toBe('bottom-start')
    expect(options.offset).toBe(8)
    expect(options.strategy).toBe('fixed')
    expect(options.size).toBe(true)
    expect(options.dir).toBeUndefined()
    expect(options.arrow).toEqual({ size: 8 * Math.SQRT2, padding: 8 })
  })

  it('子菜单缺省落位换到侧向，RTL 下翻到另一侧', async () => {
    const ltr = fakeEngine()
    const a = mount({ submenu: true }, { position: ltr.port })
    a.send({ type: 'OPEN', focus: 'none' })
    await tick()
    expect(ltr.calls[0]!.options.placement).toBe('right-start')

    const rtl = fakeEngine()
    const b = mount({ submenu: true, dir: 'rtl' }, { position: rtl.port })
    b.send({ type: 'OPEN', focus: 'none' })
    await tick()
    expect(rtl.calls[0]!.options.placement).toBe('left-start')
  })

  it('placement / offset / dir 由 props 覆盖', async () => {
    const engine = fakeEngine()
    const h = mount({ placement: 'top-end', offset: 2, dir: 'rtl' }, { position: engine.port })
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    const options = engine.calls[0]!.options
    expect(options.placement).toBe('top-end')
    expect(options.offset).toBe(2)
    expect(options.dir).toBe('rtl')
  })

  it('引擎回报的结果写进 context，连接层据此认落位', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    expect((h.api().getPositionerProps() as Dict)['data-positioned']).toBeUndefined()
    engine.calls[0]!.emit(RESULT)
    expect(h.position()).toEqual(RESULT)
    expect((h.api().getPositionerProps() as Dict)['data-positioned']).toBe('')
  })

  it('重新展开先把上一轮坐标清掉：再次落位之前不算已定位', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    engine.calls[0]!.emit(RESULT)
    h.send({ type: 'CLOSE' })
    // 收起中坐标还留着，退场要用
    expect(h.position()).toEqual(RESULT)
    h.send({ type: 'OPEN', focus: 'none' })
    expect(h.position()).toBeNull()
  })

  it('收起即撤订阅', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    expect(engine.stops()).toBe(0)
    h.send({ type: 'CLOSE' })
    expect(engine.stops()).toBe(1)
  })

  it('展开当拍又收起：那一拍到来时不再挂订阅', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.send({ type: 'OPEN', focus: 'none' })
    h.send({ type: 'CLOSE' })
    await tick()
    expect(engine.calls).toHaveLength(0)
  })

  it('锚点或浮层缺席就不挂', async () => {
    const engine = fakeEngine()
    const noAnchor = mount({}, { position: engine.port })
    noAnchor.setRef('getAnchorEl', () => null)
    noAnchor.send({ type: 'OPEN', focus: 'none' })
    await tick()
    expect(engine.calls).toHaveLength(0)

    const noFloating = mount({}, { position: engine.port })
    noFloating.setRef('getFloatingEl', () => null)
    noFloating.send({ type: 'OPEN', focus: 'none' })
    await tick()
    expect(engine.calls).toHaveLength(0)
  })

  it('没有引擎照常转移，只是没有位置结果', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    expect(h.state()).toBe('open')
    expect(h.position()).toBeNull()
  })
})

describe('menu 真实退场资源', () => {
  it('根或子菜单实例各自等待自己的 Presence；重开复用原 Layer', () => {
    const h = mount({ defaultOpen: true, submenu: true }, { withPresence: true })
    const presence = h.presence!
    const original = h.config.layerRegistry.list()[0]
    expect(original).toBeDefined()
    const leases: ExitLease[] = []
    const stopExit = presence.onBeforeExit(() => {
      leases.push(presence.claimExit(`menu exit ${leases.length + 1}`))
    })

    h.api().setOpen(false)
    const closing = h.api().getContentProps() as Dict
    expect(closing.inert).toBe(true)
    expect(closing['aria-hidden']).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])
    presence.update(false)
    h.api().setOpen(true)
    expect(leases[0]!.settled).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])

    h.api().setOpen(false)
    presence.update(false)
    leases[1]!.done()
    expect(h.config.layerRegistry.list()).toHaveLength(0)

    stopExit()
    presence.dispose()
  })
})

describe('menu 浮层的层与消解', () => {
  it('escape 收起并把关闭原因报成 esc', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    press(document.body, 'Escape')
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'esc' })
  })

  it('层外按下指针收起并把关闭原因报成 interact-outside', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'interact-outside' })
  })

  it('收起之后这一层不再吃 Escape', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.send({ type: 'OPEN', focus: 'none' })
    await tick()
    h.send({ type: 'CLOSE' })
    onOpenChange.mockClear()
    press(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('逆序拆：先撤焦点域与消解层的订阅，最后才把层移出栈', async () => {
    const order: string[] = []
    const h = mount({}, { onLayerDispose: () => order.push('layer') })
    h.send({ type: 'OPEN', focus: 'none' })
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

describe('menu 展开时的焦点', () => {
  it('键盘从首端进：锚点落在首个条目上，焦点跟着落上去', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    expect(h.focusedValue()).toBe('copy')
    expect(document.activeElement).toBe(h.item('copy'))
  })

  it('键盘从末端进：锚点落在末个条目上', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'last' })
    await frames()
    expect(h.focusedValue()).toBe('delete')
    expect(document.activeElement).toBe(h.item('delete'))
  })

  it('指针打开后锚点条目离场：ITEM.LOST 就地重挑首个可停留条目，不因本次意图是 none 而留空', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'none' })
    await frames()
    // 键盘走到 paste，随后 paste 被移出 DOM（适配器在条目离场时补报 ITEM.LOST）
    h.send({ type: 'ITEM.FOCUS', value: 'paste' })
    h.item('paste').remove()
    h.send({ type: 'ITEM.LOST' })
    expect(h.focusedValue()).toBe('copy')
  })

  it('没有锚点时的 ITEM.LOST 是误报：不凭空补一个锚点', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    h.send({ type: 'FOCUS.CLEAR' })
    expect(h.focusedValue()).toBeNull()
    h.send({ type: 'ITEM.LOST' })
    expect(h.focusedValue()).toBeNull()
  })

  it('持焦点的条目被移走：焦点交给重挑出来的条目，方向键接着走', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    h.item('paste').focus()
    h.item('paste').remove()
    h.send({ type: 'ITEM.LOST' })
    await tick()
    expect(h.focusedValue()).toBe('copy')
    expect(document.activeElement).toBe(h.item('copy'))
    press(h.item('copy'), 'ArrowDown')
    expect(document.activeElement).toBe(h.item('delete'))
  })

  it('离场上报早于摘除：等摘掉之后再挑，不把锚点又挑回正要离场的那一条', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    expect(document.activeElement).toBe(h.item('copy'))
    h.send({ type: 'ITEM.LOST' })
    h.item('copy').remove()
    await tick()
    expect(h.focusedValue()).toBe('paste')
    expect(document.activeElement).toBe(h.item('paste'))
  })

  it('节点重建、同值的新条目还在：锚点不挪，焦点还给它', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    h.item('paste').focus()
    h.item('paste').remove()
    h.item('copy').after(h.item('paste'))
    h.send({ type: 'ITEM.LOST' })
    await tick()
    expect(h.focusedValue()).toBe('paste')
    expect(document.activeElement).toBe(h.item('paste'))
  })

  it('条目全没了：焦点交给 content，不留在页面上', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    for (const item of ITEMS)
      h.item(item.value).remove()
    h.send({ type: 'ITEM.LOST' })
    await tick()
    expect(h.focusedValue()).toBeNull()
    expect(document.activeElement).toBe(h.content)
  })

  it('条目离场后焦点已经到了别处：不去抢焦点', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    h.item('copy').remove()
    h.send({ type: 'ITEM.LOST' })
    outside.focus()
    await tick()
    expect(document.activeElement).toBe(outside)
  })

  it('落定前菜单已收起：不把焦点拉回收起的菜单', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    h.item('copy').remove()
    h.send({ type: 'ITEM.LOST' })
    h.send({ type: 'CLOSE', src: 'tab' })
    await tick()
    expect(h.content.contains(document.activeElement)).toBe(false)
    expect(document.activeElement).toBe(document.body)
  })

  it('指针打开不落锚点：条目 Tab 位全为 -1，焦点歇在认领着 Tab 位的 content 上', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'none' })
    await frames()
    expect(h.focusedValue()).toBeNull()
    expect(ITEMS.map(i => h.item(i.value).getAttribute('tabindex'))).toEqual(['-1', '-1', '-1'])
    expect(h.content.getAttribute('tabindex')).toBe('0')
    expect(document.activeElement).toBe(h.content)
  })

  it('关掉之后焦点归还 trigger——展开之前焦点在 body 上也一样', async () => {
    const h = mount()
    expect(document.activeElement).toBe(document.body)
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    h.send({ type: 'CLOSE' })
    await frames()
    expect(document.activeElement).toBe(h.trigger)
  })

  it('tab 关掉的那一路把焦点让出去，不往回抢', async () => {
    const h = mount()
    h.send({ type: 'OPEN', focus: 'first' })
    await frames()
    h.send({ type: 'CLOSE', src: 'tab' })
    await frames()
    expect(document.activeElement).not.toBe(h.trigger)
  })
})

describe('menu 按压通道：Space / Enter 与触屏按住投影 data-pressed，按住的是哪条就只落在哪条上', () => {
  const key = (name: string): KeyboardEvent => ({ key: name, repeat: false, isComposing: false, keyCode: 0 } as KeyboardEvent)
  const fire = (props: Dict, name: string, event: unknown): void => (props[name] as (e: unknown) => void)(event)
  const itemProps = (h: Harness, value: string): Dict => h.api().getItemProps({ value }) as Dict

  it('条目：keydown 在场、keyup 撤下；触屏按下在场、抬起撤下；失焦撤下；鼠标按下不走这一路', () => {
    const h = mount({ defaultOpen: true })
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'copy'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'copy')['data-pressed']).toBe('')
    fire(itemProps(h, 'copy'), 'onKeyUp', key(' '))
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'copy'), 'onPointerDown', { pointerType: 'touch' })
    expect(itemProps(h, 'copy')['data-pressed']).toBe('')
    fire(itemProps(h, 'copy'), 'onPointerUp', {})
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'copy'), 'onKeyDown', key('Enter'))
    expect(itemProps(h, 'copy')['data-pressed']).toBe('')
    fire(itemProps(h, 'copy'), 'onBlur', {})
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'copy'), 'onPointerDown', { pointerType: 'mouse' })
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
  })

  it('只落在按住的那条上：另一条的 keyup 不把它松开，pointercancel 撤下', () => {
    const h = mount({ defaultOpen: true })
    fire(itemProps(h, 'paste'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'paste')['data-pressed']).toBe('')
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'copy'), 'onKeyUp', key(' '))
    expect(itemProps(h, 'paste')['data-pressed']).toBe('')
    fire(itemProps(h, 'paste'), 'onKeyUp', key(' '))
    expect(itemProps(h, 'paste')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'paste'), 'onPointerDown', { pointerType: 'touch' })
    expect(itemProps(h, 'paste')['data-pressed']).toBe('')
    fire(itemProps(h, 'paste'), 'onPointerCancel', {})
    expect(itemProps(h, 'paste')['data-pressed']).toBeUndefined()
  })

  it('禁用不进：整张菜单禁用、部件声明禁用、collection 里禁用都不投影', () => {
    const disabledMenu = mount({ defaultOpen: true, disabled: true })
    fire(itemProps(disabledMenu, 'copy'), 'onKeyDown', key(' '))
    expect(itemProps(disabledMenu, 'copy')['data-pressed']).toBeUndefined()

    const h = mount({ defaultOpen: true, collection: [{ value: 'copy', disabled: true }, { value: 'paste' }] })
    fire(itemProps(h, 'copy'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
    const declared = h.api().getItemProps({ value: 'paste', disabled: true }) as Dict
    fire(declared, 'onKeyDown', key(' '))
    expect(itemProps(h, 'paste')['data-pressed']).toBeUndefined()
    // 同一台机器上没禁用的条目照常进
    fire(itemProps(h, 'paste'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'paste')['data-pressed']).toBe('')
  })

  it('菜单收起即松开：按住 Enter 选中后条目随内容藏起，不会再来 keyup，按压面由机器收', () => {
    const h = mount({ defaultOpen: true })
    fire(itemProps(h, 'copy'), 'onKeyDown', key('Enter'))
    expect(itemProps(h, 'copy')['data-pressed']).toBe('')
    h.send({ type: 'ITEM.SELECT', value: 'copy', kind: 'item', close: true })
    expect(h.state()).toBe('closed')
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
    // 重开后条目是干净的
    h.send({ type: 'OPEN', focus: 'none' })
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
  })

  it('按住途中整张菜单被禁用：按压面由机器自己收，不等 keyup', () => {
    const h = mount({ defaultOpen: true })
    fire(itemProps(h, 'copy'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'copy')['data-pressed']).toBe('')
    h.setProps({ disabled: true })
    expect(itemProps(h, 'copy')['data-pressed']).toBeUndefined()
  })
})

describe('menu 悬停展开与点击、按键并用', () => {
  const enter = (h: Harness): void => void h.trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
  const wait = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

  it('移入触发器后抢在悬停展开之前点开又收起：菜单不再自己打开', async () => {
    const h = mount({ openOnHover: true, openDelay: 40 })
    await tick()
    enter(h)
    h.send({ type: 'TOGGLE' })
    expect(h.state()).toBe('open')
    h.send({ type: 'CLOSE', src: 'esc' })
    await wait(80)
    expect(h.state()).toBe('closed')
  })

  it('移入触发器时菜单已开着，随即收起：也不再自己打开；离开再移入照常悬停展开', async () => {
    const h = mount({ openOnHover: true, openDelay: 40, closeDelay: 0, defaultOpen: true })
    await tick()
    enter(h)
    h.send({ type: 'CLOSE', src: 'esc' })
    await wait(80)
    expect(h.state()).toBe('closed')
    h.trigger.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
    await wait(20)
    enter(h)
    await wait(80)
    expect(h.state()).toBe('open')
  })
})

describe('menu 鼠标停着时的焦点', () => {
  const point = (type: 'pointerenter' | 'pointermove', x: number): PointerEvent =>
    new PointerEvent(type, { bubbles: type === 'pointermove', pointerType: 'mouse', clientX: x, clientY: 20 })

  // 键盘把菜单滚走后，浏览器会替停着的鼠标补发 pointerenter，坐标还是鼠标上一次的位置
  it('鼠标没动时滚到指针下的条目不抢焦点，鼠标在它上面动了才跟过去', async () => {
    const h = mount({ defaultOpen: true })
    await frames()
    document.body.dispatchEvent(point('pointermove', 100))
    press(h.content, 'Home')
    const first = document.activeElement
    const last = h.item(ITEMS.at(-1)!.value)
    expect(first).not.toBe(last)
    last.dispatchEvent(point('pointerenter', 100))
    last.dispatchEvent(point('pointermove', 100))
    expect(document.activeElement).toBe(first)
    last.dispatchEvent(point('pointermove', 101))
    expect(document.activeElement).toBe(last)
    // 只补那一次：焦点由键盘挪走之后，鼠标再在原来那条里动不重复抢
    press(last, 'Home')
    last.dispatchEvent(point('pointermove', 102))
    expect(document.activeElement).toBe(first)
  })
})
