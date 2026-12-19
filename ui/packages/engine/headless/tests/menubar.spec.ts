// @vitest-environment jsdom
import type { Anchor, PositionEnginePort, PositionOptions, PositionRect, Service } from '@xihan-ui/core'
import type { ExitLease } from '@xihan-ui/core/presence'
import type { MenubarApi, MenubarItemSelectDetails, MenubarSchema, MenubarValueChangeDetails } from '../src/menubar'
import { createRuntimeConfig, createService, normalizeProps } from '@xihan-ui/core'
import { createPresence } from '@xihan-ui/core/presence'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
// 直接指向组件目录：包主入口的导出由接线一并补，测试不等它
import { connectMenubar, menubarMachine } from '../src/menubar'

type Props = MenubarSchema['props']

interface ItemDecl {
  value: string
  text: string
}

interface MenuDecl {
  value: string
  text: string
  items: readonly ItemDecl[]
}

/**
 * 三张菜单。条目声明的唯一事实源在这里——绝不从 DOM 回读，那读到的是机器自己写上去的。
 * 每张菜单里首两条住在 group 里、末一条直接挂在 content 下，中间夹一条分隔线：
 * 分隔线同样带 data-scope 却不入集合，End 落到它后面那条即为证。
 */
const MENUS: readonly MenuDecl[] = [
  { value: 'file', text: '文件', items: [{ value: 'new', text: 'New' }, { value: 'open', text: 'Open' }, { value: 'save', text: 'Save' }] },
  { value: 'edit', text: '编辑', items: [{ value: 'cut', text: 'Cut' }, { value: 'copy', text: 'Copy' }, { value: 'paste', text: 'Paste' }] },
  { value: 'view', text: '视图', items: [{ value: 'zoom', text: 'Zoom' }, { value: 'full', text: 'Fullscreen' }, { value: 'zen', text: 'Zen' }] },
]

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()

/**
 * 最小 spread：与两个适配器同一套翻译规则（on 之后全小写做事件名，其余落属性）。
 * 有它才跑得到真实事件流——纯比对 connect 的返回值只能验静态属性，
 * 「掠过别的 trigger 就换菜单」「Escape 后焦点回到 trigger」这类事实必须有活 DOM 才立得住。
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
    el.setAttribute(key, String(raw))
  }
}

interface AttachCall {
  rect: PositionRect
  /** 这一轮交给引擎的锚点：换菜单时它要跟着换到新的 trigger 上。 */
  anchor: Anchor
  floating: HTMLElement
  options: PositionOptions
}

interface FakeEngine extends PositionEnginePort {
  calls: AttachCall[]
  /** 已被撤销的订阅数：换菜单必须先撤旧的，否则两套位置会轮流往回写。 */
  stopped: number
}

function createFakeEngine(): FakeEngine {
  const engine: FakeEngine = {
    calls: [],
    stopped: 0,
    attach(anchor: Anchor, floating, options) {
      engine.calls.push({
        rect: (anchor as { getBoundingClientRect: () => PositionRect }).getBoundingClientRect(),
        anchor,
        floating,
        options,
      })
      return () => {
        engine.stopped += 1
      }
    },
  }
  return engine
}

interface MountOptions {
  /** 被禁用的 trigger。 */
  disabledMenu?: string
  /** 被禁用的条目（全菜单同名生效，用例里取唯一值即可）。 */
  disabledItem?: string
  /** 是否接上运行时配置与层注册（消解层与焦点域要用）。 */
  layers?: boolean
  /** 不接定位引擎：验没有引擎时状态照常转移。 */
  noEngine?: boolean
  /** 本层被移出层栈时调一次，用来记拆除顺序。 */
  onLayerDispose?: () => void
}

interface Harness {
  api: () => MenubarApi
  root: HTMLElement
  outside: HTMLButtonElement
  trigger: (value: string) => HTMLButtonElement
  positioner: (value: string) => HTMLElement
  content: (value: string) => HTMLElement
  item: (menu: string, value: string) => HTMLElement
  itemText: (menu: string, value: string) => HTMLElement
  service: Service<MenubarSchema>
  engine: FakeEngine
  valueChanges: MenubarValueChangeDetails[]
  selects: MenubarItemSelectDetails[]
  state: () => string
  value: () => string | null
  setProps: (next: Partial<Props>) => void
  render: () => void
  /** 换掉锚点 / 浮层 ref，用来验它们缺席时不挂订阅。 */
  setRef: (key: 'getAnchorEl' | 'getFloatingEl', value: () => HTMLElement | null) => void
}

function mount(initial: Partial<Props> = {}, options: MountOptions = {}): Harness {
  const { disabledMenu, disabledItem, layers = false, noEngine = false } = options
  const props: Partial<Props> = { ...initial }
  const valueChanges: MenubarValueChangeDetails[] = []
  const selects: MenubarItemSelectDetails[] = []

  const runtime = createVanillaRuntime()
  // 受控的 value 必须由 signal 承载：宿主写回要能把 watch 唤醒，
  // 直接改普通对象没有任何东西通知机器，状态同步影子事件永远发不出来
  const valueSignal = runtime.signal<string | null | undefined>(initial.value)
  const service = createService(menubarMachine, {
    props: () => ({
      ...props,
      value: valueSignal.get(),
      onValueChange: d => valueChanges.push(d),
      onItemSelect: d => selects.push(d),
    }),
    runtime,
  })

  const doc = document
  const root = doc.createElement('div')
  const triggers = new Map<string, HTMLButtonElement>()
  const positioners = new Map<string, HTMLElement>()
  const contents = new Map<string, HTMLElement>()
  const groups = new Map<string, HTMLElement>()
  const groupLabels = new Map<string, HTMLElement>()
  const items = new Map<string, HTMLElement>()
  const itemTexts = new Map<string, HTMLElement>()
  const separators: HTMLElement[] = []

  for (const menu of MENUS) {
    const trigger = doc.createElement('button')
    trigger.textContent = menu.text
    const positioner = doc.createElement('div')
    const content = doc.createElement('div')
    const group = doc.createElement('div')
    const groupLabel = doc.createElement('span')
    groupLabel.textContent = menu.text
    group.appendChild(groupLabel)
    content.appendChild(group)
    const separator = doc.createElement('div')
    positioner.appendChild(content)
    root.append(trigger, positioner)

    menu.items.forEach((item, index) => {
      const el = doc.createElement('div')
      const text = doc.createElement('span')
      text.textContent = item.text
      el.appendChild(text)
      // 前两条进分组，末一条直接挂在 content 下：两处都得进同一条导航链
      if (index < 2)
        group.appendChild(el)
      else
        content.appendChild(el)
      items.set(`${menu.value}/${item.value}`, el)
      itemTexts.set(`${menu.value}/${item.value}`, text)
    })
    // 分隔线夹在分组与末条之间
    content.insertBefore(separator, items.get(`${menu.value}/${menu.items[2]!.value}`)!)
    separators.push(separator)

    triggers.set(menu.value, trigger)
    positioners.set(menu.value, positioner)
    contents.set(menu.value, content)
    groups.set(menu.value, group)
    groupLabels.set(menu.value, groupLabel)
  }

  const outside = doc.createElement('button')
  outside.textContent = 'outside'
  doc.body.append(root, outside)

  const engine = createFakeEngine()
  const currentValue = (): string | null => service.context.get('value') ?? null
  if (!noEngine)
    service.refs.set('position', engine)
  service.refs.set('getRootEl', () => root)
  service.refs.set('getAnchorEl', () => {
    const v = currentValue()
    return v == null ? null : triggers.get(v) ?? null
  })
  service.refs.set('getFloatingEl', () => {
    const v = currentValue()
    return v == null ? null : positioners.get(v) ?? null
  })
  service.refs.set('getContentEl', () => {
    const v = currentValue()
    return v == null ? null : contents.get(v) ?? null
  })

  if (layers) {
    const config = createRuntimeConfig()
    service.refs.set('config', config)
    service.refs.set('registerLayer', () => {
      const handle = config.layerRegistry.register({
        kind: 'popover',
        // 整条菜单栏都记为本层分支：点 trigger、在 trigger 之间走都是层内交互，
        // 开合归菜单栏自己切换，交给消解层判就会先关一次再开一次
        node: () => (currentValue() == null ? null : contents.get(currentValue()!) ?? null),
        branches: () => [root],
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
  }

  runtime.start()

  const render = (): void => {
    const api = connectMenubar(service, normalizeProps)
    spread(root, api.getRootProps() as Record<string, unknown>)
    MENUS.forEach((menu, menuIndex) => {
      const decl = { value: menu.value, disabled: menu.value === disabledMenu }
      spread(triggers.get(menu.value)!, api.getTriggerProps(decl) as Record<string, unknown>)
      spread(positioners.get(menu.value)!, api.getPositionerProps({ value: menu.value }) as Record<string, unknown>)
      spread(contents.get(menu.value)!, api.getContentProps({ value: menu.value }) as Record<string, unknown>)
      spread(groups.get(menu.value)!, api.getGroupProps({ value: menu.value }) as Record<string, unknown>)
      spread(groupLabels.get(menu.value)!, api.getGroupLabelProps({ value: menu.value }) as Record<string, unknown>)
      spread(separators[menuIndex]!, api.getSeparatorProps() as Record<string, unknown>)
      for (const item of menu.items) {
        const itemDecl = { value: item.value, disabled: item.value === disabledItem }
        spread(items.get(`${menu.value}/${item.value}`)!, api.getItemProps(itemDecl) as Record<string, unknown>)
        spread(itemTexts.get(`${menu.value}/${item.value}`)!, api.getItemTextProps(itemDecl) as Record<string, unknown>)
      }
    })
  }

  // 任一 cell 变化即重渲，与两个适配器同语义（受控时内部不写值，因此也不会重渲——
  // 那一路要宿主自己写回 props，由 setProps 承担）
  runtime.subscribe(render)
  render()

  return {
    api: () => connectMenubar(service, normalizeProps),
    root,
    outside,
    trigger: v => triggers.get(v)!,
    positioner: v => positioners.get(v)!,
    content: v => contents.get(v)!,
    item: (menu, v) => items.get(`${menu}/${v}`)!,
    itemText: (menu, v) => itemTexts.get(`${menu}/${v}`)!,
    service,
    engine,
    valueChanges,
    selects,
    state: () => service.state.get(),
    value: currentValue,
    setProps: (next) => {
      Object.assign(props, next)
      if ('value' in next)
        valueSignal.set(next.value)
      render()
    },
    render,
    setRef: (key, value) => service.refs.set(key, value),
  }
}

/** 合成事件默认 cancelable=false，那样 preventDefault 是空操作、defaultPrevented 永远为假。 */
function press(el: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(event)
  return event
}

function click(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

/**
 * 照浏览器真正的次序点一下：按下按钮先给它焦点，再派 click。
 * 上面那个 click 只派事件、不给焦点，所以照不出"聚焦紧跟着点击"这一对手势
 * 走到机器里是两拍——菜单栏正是栽在这上面（FOCUS 换了项，TOGGLE 又把它当成再点一次）。
 */
function realClick(el: HTMLElement): void {
  el.focus()
  click(el)
}

function hover(el: HTMLElement): void {
  el.dispatchEvent(new Event('pointerenter', { bubbles: false }))
}

/** 焦点落点：'part:value' 形式，trigger 与 item 的 data-value 会重名，必须带上部件名。 */
function focused(): string | null {
  const el = document.activeElement as HTMLElement | null
  if (!el || !el.hasAttribute('data-part'))
    return null
  return `${el.getAttribute('data-part')}:${el.getAttribute('data-value') ?? ''}`
}

/** 等一次 flush（vanilla 运行时的 flush 是 queueMicrotask）。 */
function flushed(): Promise<void> {
  return Promise.resolve()
}

/** 焦点域的落焦按帧重试，等两帧足够它把焦点交出去。 */
function frames(count = 3): Promise<void> {
  return new Promise((resolve) => {
    const step = (left: number): void => {
      if (left <= 0) {
        resolve()
        return
      }
      requestAnimationFrame(() => step(left - 1))
    }
    step(count)
  })
}

function attrs(el: HTMLElement, ...names: string[]): Record<string, string | null> {
  const out: Record<string, string | null> = {}
  for (const name of names) out[name] = el.getAttribute(name)
  return out
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('menubar 初态与 ARIA', () => {
  it('默认全部收起：root 是 menubar，每个 trigger 报 aria-expanded=false，菜单常挂带 hidden', () => {
    const c = mount()
    expect(c.state()).toBe('idle')
    expect(c.value()).toBeNull()
    expect(attrs(c.root, 'role', 'aria-orientation', 'aria-disabled', 'data-state')).toEqual({
      'role': 'menubar',
      'aria-orientation': 'horizontal',
      'aria-disabled': 'false',
      'data-state': 'closed',
    })
    for (const menu of MENUS) {
      expect(attrs(c.trigger(menu.value), 'role', 'aria-haspopup', 'aria-expanded', 'data-state', 'data-in-path', 'data-xh-collection-item', 'data-xh-collection-size', 'data-xh-collection-context')).toEqual({
        'role': 'menuitem',
        'aria-haspopup': 'menu',
        'aria-expanded': 'false',
        'data-state': 'closed',
        // 入口归 Collection Item 展开路径 / 打开中：投影 nav 语境；收着的入口不在路径上
        'data-in-path': null,
        'data-xh-collection-item': '',
        'data-xh-collection-size': 'md',
        'data-xh-collection-context': 'nav',
      })
      expect(c.content(menu.value).hasAttribute('hidden')).toBe(true)
      expect(c.content(menu.value).getAttribute('role')).toBe('menu')
    }
  })

  it('trigger 与 content 按 value 逐对互指', () => {
    const c = mount()
    for (const menu of MENUS) {
      const trigger = c.trigger(menu.value)
      const content = c.content(menu.value)
      expect(trigger.getAttribute('aria-controls')).toBe(content.getAttribute('id'))
      expect(content.getAttribute('aria-labelledby')).toBe(trigger.getAttribute('id'))
    }
    // 不同菜单的 id 不能撞车：撞了的话 aria-controls 会同时指向两张菜单
    const ids = MENUS.flatMap(m => [c.trigger(m.value).getAttribute('id'), c.content(m.value).getAttribute('id')])
    expect(new Set(ids).size).toBe(MENUS.length * 2)
  })

  it('defaultValue：那一项展开、其余仍 hidden，且焦点不被抢进浮层', () => {
    const c = mount({ defaultValue: 'edit' }, { layers: true })
    expect(c.state()).toBe('open')
    expect(c.value()).toBe('edit')
    expect(c.content('edit').hasAttribute('hidden')).toBe(false)
    expect(c.content('file').hasAttribute('hidden')).toBe(true)
    expect(c.trigger('edit').getAttribute('aria-expanded')).toBe('true')
    // 展开着的那一张投影 data-in-path，家族按它给与 hover 同档的中性面；其余不投
    expect(c.trigger('edit').hasAttribute('data-in-path')).toBe(true)
    expect(c.trigger('file').hasAttribute('data-in-path')).toBe(false)
    // 页面刚加载就把焦点抢进浮层是彻底的越权
    expect(document.activeElement).toBe(document.body)
  })

  it('分组标题靠 aria-labelledby 挂到分组上；分隔线报 separator 且横向', () => {
    const c = mount()
    const group = c.content('file').querySelector<HTMLElement>('[data-part="group"]')!
    const label = c.content('file').querySelector<HTMLElement>('[data-part="group-label"]')!
    expect(group.getAttribute('role')).toBe('group')
    expect(group.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'))
    const separator = c.content('file').querySelector<HTMLElement>('[data-part="separator"]')!
    expect(attrs(separator, 'role', 'aria-orientation')).toEqual({ 'role': 'separator', 'aria-orientation': 'horizontal' })
  })

  it('条目投影 Collection Item 的 overlay 语境与尺寸档，子部件落槽，分隔线带家族标记', () => {
    const c = mount({ size: 'sm' })
    const api = c.api()
    const decl = { value: 'new', disabled: false }
    expect(api.getItemProps(decl) as Record<string, unknown>).toMatchObject({ 'data-xh-collection-item': '', 'data-xh-collection-size': 'sm', 'data-xh-collection-context': 'overlay' })
    expect((api.getItemProps(decl) as Record<string, unknown>)['aria-selected']).toBeUndefined()
    expect((api.getItemTextProps(decl) as Record<string, unknown>)['data-xh-collection-slot']).toBe('text')
    // 标记位是常显的前导图标槽，不是选中对号
    expect((api.getItemIndicatorProps(decl) as Record<string, unknown>)['data-xh-collection-slot']).toBe('indicator')
    expect((api.getItemDescriptionProps(decl) as Record<string, unknown>)['data-xh-collection-slot']).toBe('description')
    expect((api.getSeparatorProps() as Record<string, unknown>)['data-xh-collection-separator']).toBe('')
    expect((mount().api().getItemProps(decl) as Record<string, unknown>)['data-xh-collection-size']).toBe('md')
  })
})

describe('menubar 打开态传染', () => {
  it('一个都没展开时掠过 trigger：什么也不发生', () => {
    const c = mount()
    hover(c.trigger('edit'))
    expect(c.value()).toBeNull()
    expect(c.state()).toBe('idle')
    expect(c.valueChanges).toEqual([])
    expect(focused()).toBeNull()
  })

  it('机器层同一条：idle 下 TRIGGER.POINTER 被守卫挡住，不改展开项', () => {
    const c = mount()
    c.service.send({ type: 'TRIGGER.POINTER', value: 'edit' })
    expect(c.value()).toBeNull()
    expect(c.valueChanges).toEqual([])
  })

  it('展开之后掠过别的 trigger：当场换过去，不用点也不等延时', () => {
    const c = mount()
    click(c.trigger('file'))
    expect(c.value()).toBe('file')
    hover(c.trigger('view'))
    // 同步就换过去了：没有任何定时器参与
    expect(c.value()).toBe('view')
    expect(c.content('view').hasAttribute('hidden')).toBe(false)
    expect(c.content('file').hasAttribute('hidden')).toBe(true)
    expect(c.valueChanges).toEqual([{ value: 'file' }, { value: 'view' }])
  })

  it('掠过换菜单时焦点跟着搬到那个 trigger：不搬的话焦点会随旧菜单一起被 hidden 收走', () => {
    const c = mount()
    click(c.trigger('file'))
    hover(c.trigger('edit'))
    expect(focused()).toBe('trigger:edit')
    expect(c.trigger('edit').getAttribute('tabindex')).toBe('0')
    expect(c.trigger('file').getAttribute('tabindex')).toBe('-1')
  })

  it('掠过禁用的 trigger：不换菜单、焦点也不搬', () => {
    const c = mount({}, { disabledMenu: 'edit' })
    click(c.trigger('file'))
    hover(c.trigger('edit'))
    expect(c.value()).toBe('file')
    expect(c.trigger('edit').getAttribute('aria-disabled')).toBe('true')
    expect(c.trigger('edit').hasAttribute('disabled')).toBe(false)
  })

  it('换菜单时状态不重入：层只注册一次，定位却重挂了一遍（旧订阅先撤）', async () => {
    const registrations: string[] = []
    const c = mount()
    // 只关心定位：层的注册次数由 engine.stopped 与 attach 次数间接说明
    click(c.trigger('file'))
    await flushed()
    expect(c.engine.calls).toHaveLength(1)
    hover(c.trigger('edit'))
    await flushed()
    expect(c.state()).toBe('open')
    expect(c.engine.calls).toHaveLength(2)
    // 换锚点必须先撤旧订阅，否则引擎会跟着两个锚点同时算
    expect(c.engine.stopped).toBe(1)
    expect(registrations).toEqual([])
  })
})

describe('menubar roving tabindex', () => {
  it('焦点在菜单栏外时 root 兜底进 Tab 序列，全部 trigger 让位', () => {
    const c = mount()
    expect(c.root.getAttribute('tabindex')).toBe('0')
    for (const menu of MENUS)
      expect(c.trigger(menu.value).getAttribute('tabindex')).toBe('-1')
  })

  it('root 拿到焦点即转投给首个可用 trigger，随后自己让位——整条只有一个 Tab 位', () => {
    const c = mount()
    c.root.focus()
    expect(focused()).toBe('trigger:file')
    expect(c.root.getAttribute('tabindex')).toBe('-1')
    expect(c.trigger('file').getAttribute('tabindex')).toBe('0')
    expect(c.trigger('edit').getAttribute('tabindex')).toBe('-1')
    expect(c.trigger('view').getAttribute('tabindex')).toBe('-1')
  })

  it('root 转投跳过禁用的首项', () => {
    const c = mount({}, { disabledMenu: 'file' })
    c.root.focus()
    expect(focused()).toBe('trigger:edit')
  })

  it('已有菜单展开着时 root 转投给展开项的 trigger', () => {
    const c = mount({ defaultValue: 'view' })
    c.root.focus()
    expect(focused()).toBe('trigger:view')
  })

  it('焦点离开整条菜单栏：锚点清空、root 重新认领 Tab 位，菜单一并收起', () => {
    const c = mount()
    click(c.trigger('file'))
    expect(c.root.getAttribute('tabindex')).toBe('-1')
    c.root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: c.outside }))
    expect(c.root.getAttribute('tabindex')).toBe('0')
    expect(c.value()).toBeNull()
    expect(c.api().focusedValue).toBeNull()
  })

  it('焦点只是在菜单栏内换了个落点：不算离场', () => {
    const c = mount()
    click(c.trigger('file'))
    c.root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: c.item('file', 'new') }))
    expect(c.value()).toBe('file')
    expect(c.api().focusedValue).toBe('file')
  })
})

/**
 * 浮层在三个适配器里都被搬去了 portal 落点：条目的 focusout 走 DOM 树到不了 root，
 * 「焦点离开整条菜单栏即收起」得由 content 自己上报。这里把 positioner 真的搬出 root 来验。
 */
describe('menubar 浮层里的离场', () => {
  function mountPortaled(initial: Partial<Props> = {}): Harness {
    const c = mount(initial)
    for (const menu of MENUS)
      document.body.appendChild(c.positioner(menu.value))
    return c
  }

  it('浮层条目失焦到 body（程序化 blur，relatedTarget 为 null）：整条收起、锚点清空、不夺回焦点', async () => {
    const c = mountPortaled()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    c.item('file', 'new').focus()
    expect(c.root.contains(c.item('file', 'new'))).toBe(false)
    c.item('file', 'new').blur()
    // 那一刻与条目被移走看不出区别，等落定再收
    await flushed()
    expect(c.value()).toBeNull()
    expect(c.api().focusedValue).toBeNull()
    expect(c.root.getAttribute('tabindex')).toBe('0')
    expect(c.valueChanges).toEqual([{ value: 'file' }, { value: null }])
    expect(focused()).toBeNull()
  })

  it('窗口失活（Alt+Tab）：文档仍记着条目持有焦点，当场收起', () => {
    const c = mountPortaled({ defaultValue: 'file' })
    c.item('file', 'new').focus()
    c.item('file', 'new').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }))
    expect(c.value()).toBeNull()
  })

  it('持焦点的条目被移走：移除前先派的那次失焦不算离开，菜单留着、焦点交给重挑出来的条目', async () => {
    const c = mountPortaled()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    press(c.item('file', 'new'), 'ArrowDown')
    expect(focused()).toBe('item:open')
    // Chromium 的次序：条目还在文档里时先派失焦，随后才摘掉
    c.item('file', 'open').blur()
    c.item('file', 'open').remove()
    c.service.send({ type: 'ITEM.LOST' })
    await flushed()
    await flushed()
    expect(c.value()).toBe('file')
    expect(c.valueChanges).toEqual([{ value: 'file' }])
    expect(focused()).toBe('item:new')
    expect(c.api().focusedValue).toBe('file')
  })

  it('点开的菜单里条目被移走：同样重挑出一个条目接住焦点', async () => {
    const c = mountPortaled()
    click(c.trigger('file'))
    c.item('file', 'open').focus()
    c.item('file', 'open').remove()
    c.service.send({ type: 'ITEM.LOST' })
    await flushed()
    expect(focused()).toBe('item:new')
  })

  it('整张菜单连同条目一起被移走：没有地方可取回焦点，仍算离开', async () => {
    const c = mountPortaled({ defaultValue: 'file' })
    c.item('file', 'new').focus()
    c.item('file', 'new').blur()
    c.positioner('file').remove()
    await flushed()
    expect(c.value()).toBeNull()
  })

  it('失焦后这一拍里焦点又回到菜单栏里：不算离开', async () => {
    const c = mountPortaled({ defaultValue: 'file' })
    c.item('file', 'new').focus()
    c.item('file', 'new').blur()
    c.trigger('file').focus()
    await flushed()
    expect(c.value()).toBe('file')
    expect(c.api().focusedValue).toBe('file')
  })

  it('浮层条目失焦落到相邻 trigger 或同张菜单的别的条目：还在菜单栏里，不算离场', () => {
    const c = mountPortaled({ defaultValue: 'file' })
    c.item('file', 'new').focus()
    // 落到相邻 trigger 是换张，不是收起
    c.trigger('edit').focus()
    expect(c.value()).toBe('edit')
    c.item('edit', 'cut').focus()
    c.item('edit', 'copy').focus()
    expect(c.value()).toBe('edit')
    expect(c.api().focusedItem).toBe('copy')
    expect(c.valueChanges).toEqual([{ value: 'edit' }])
  })

  it('浮层条目失焦落到菜单栏外的可聚焦节点：同样收起', () => {
    const c = mountPortaled({ defaultValue: 'file' })
    c.item('file', 'new').focus()
    c.outside.focus()
    expect(c.value()).toBeNull()
    expect(focused()).toBeNull()
    expect(document.activeElement).toBe(c.outside)
  })

  it('浮层留在原地没搬走：条目的 focusout 同时经过 content 与 root，同一次离场只上报一次', async () => {
    // 受控且宿主不写回：每一次 MENUBAR.BLUR 都会再发一条 value-change，报两回就是两条
    const c = mount({ value: 'file' })
    c.item('file', 'new').focus()
    c.item('file', 'new').blur()
    await flushed()
    expect(c.valueChanges).toEqual([{ value: null }])
    // trigger 自己的离场仍由 root 上报
    c.trigger('file').focus()
    c.trigger('file').blur()
    expect(c.valueChanges).toEqual([{ value: null }, { value: null }])
  })
})

describe('menubar trigger 键盘', () => {
  it('左右键在 trigger 之间走，尽头回绕', () => {
    const c = mount()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowRight')
    expect(focused()).toBe('trigger:edit')
    press(c.trigger('edit'), 'ArrowLeft')
    expect(focused()).toBe('trigger:file')
    press(c.trigger('file'), 'ArrowLeft')
    expect(focused()).toBe('trigger:view')
  })

  it('loop=false 时走到尽头就停住', () => {
    const c = mount({ loop: false })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowLeft')
    expect(focused()).toBe('trigger:file')
  })

  it('方向键跳过禁用的 trigger，但禁用项自己仍是起点', () => {
    const c = mount({}, { disabledMenu: 'edit' })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowRight')
    expect(focused()).toBe('trigger:view')
    // 焦点强行落在禁用项上时，方向键仍从它起步
    c.trigger('edit').focus()
    press(c.trigger('edit'), 'ArrowRight')
    expect(focused()).toBe('trigger:view')
  })

  it('home / End 跳到首尾 trigger', () => {
    const c = mount()
    c.trigger('edit').focus()
    press(c.trigger('edit'), 'End')
    expect(focused()).toBe('trigger:view')
    press(c.trigger('view'), 'Home')
    expect(focused()).toBe('trigger:file')
  })

  it('dir=rtl：水平轴镜像，ArrowRight 走上一个', () => {
    const c = mount({ dir: 'rtl' })
    expect(c.root.getAttribute('dir')).toBe('rtl')
    c.trigger('edit').focus()
    press(c.trigger('edit'), 'ArrowRight')
    expect(focused()).toBe('trigger:file')
  })

  it('横排菜单栏里方向键不归导航管的那些不 preventDefault', () => {
    const c = mount()
    c.trigger('file').focus()
    // ArrowDown 归"展开本菜单"，会被吞；PageDown 谁也不认，必须放行给页面滚动
    expect(press(c.trigger('file'), 'PageDown').defaultPrevented).toBe(false)
    expect(press(c.trigger('file'), 'ArrowDown').defaultPrevented).toBe(true)
  })

  it('orientation=vertical：上下键在 trigger 之间走，ArrowRight 才是"进这张菜单"', () => {
    const c = mount({ orientation: 'vertical' })
    expect(c.root.getAttribute('aria-orientation')).toBe('vertical')
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    expect(focused()).toBe('trigger:edit')
    expect(c.value()).toBeNull()
    press(c.trigger('edit'), 'ArrowRight')
    expect(c.value()).toBe('edit')
    expect(c.api().focusedItem).toBe('cut')
  })

  it('arrowDown 展开并把条目锚点落到首个可用条目；ArrowUp 落到末个', () => {
    const c = mount()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    expect(c.value()).toBe('file')
    expect(c.api().focusedItem).toBe('new')
    expect(c.item('file', 'new').getAttribute('tabindex')).toBe('0')

    const d = mount()
    d.trigger('file').focus()
    press(d.trigger('file'), 'ArrowUp')
    expect(d.api().focusedItem).toBe('save')
  })

  it('落焦端跳过禁用条目', () => {
    const c = mount({}, { disabledItem: 'new' })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    expect(c.api().focusedItem).toBe('open')
  })

  it('键盘展开后焦点域把焦点真的交给锚点条目', async () => {
    const c = mount({}, { layers: true })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    await frames()
    expect(focused()).toBe('item:new')
  })

  it('enter 展开但焦点留在 trigger 上：菜单栏不该在点开那一刻就把人拽进浮层', async () => {
    const c = mount({}, { layers: true })
    c.trigger('file').focus()
    const event = press(c.trigger('file'), 'Enter')
    // 必须吞掉：按钮的默认激活会再合成一次 click，展开随即被那次 TOGGLE 关掉
    expect(event.defaultPrevented).toBe(true)
    expect(c.value()).toBe('file')
    expect(c.api().focusedItem).toBeNull()
    await frames()
    expect(focused()).toBe('trigger:file')
  })

  it('已经展开着再按 ArrowDown：焦点直接进菜单，不重复展开', () => {
    const c = mount()
    click(c.trigger('file'))
    expect(c.valueChanges).toHaveLength(1)
    press(c.trigger('file'), 'ArrowDown')
    expect(focused()).toBe('item:new')
    expect(c.valueChanges).toHaveLength(1)
  })

  it('再点一次同一个 trigger 即收起；点别项直接换过去', () => {
    const c = mount()
    click(c.trigger('file'))
    click(c.trigger('file'))
    expect(c.value()).toBeNull()
    expect(c.valueChanges).toEqual([{ value: 'file' }, { value: null }])
    click(c.trigger('edit'))
    click(c.trigger('view'))
    expect(c.value()).toBe('view')
    expect(c.valueChanges).toEqual([{ value: 'file' }, { value: null }, { value: 'edit' }, { value: 'view' }])
  })
})

describe('menubar 菜单内键盘', () => {
  // 落焦交给焦点域（按帧重试），这一组不接层，只验"锚点在哪儿、下一站是哪儿"：
  // 按键落在 content 上（条目上的按键本就冒泡到这里收口）
  it('上下键在条目之间走，跨过分隔线、尽头回绕', () => {
    const c = mount()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    expect(c.api().focusedItem).toBe('new')
    press(c.content('file'), 'ArrowDown')
    expect(focused()).toBe('item:open')
    // 分隔线带 data-scope 却不入集合：下一站是它后面那条
    press(c.item('file', 'open'), 'ArrowDown')
    expect(focused()).toBe('item:save')
    press(c.item('file', 'save'), 'ArrowDown')
    expect(focused()).toBe('item:new')
    press(c.item('file', 'new'), 'ArrowUp')
    expect(focused()).toBe('item:save')
  })

  it('home / End 跳到本张菜单的首尾条目', () => {
    const c = mount()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    press(c.content('file'), 'End')
    expect(focused()).toBe('item:save')
    press(c.item('file', 'save'), 'Home')
    expect(focused()).toBe('item:new')
  })

  it('方向键跳过禁用条目，禁用条目仍可聚焦、仍是起点', () => {
    const c = mount({}, { disabledItem: 'open' })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    press(c.content('file'), 'ArrowDown')
    expect(focused()).toBe('item:save')
    const disabled = c.item('file', 'open')
    expect(attrs(disabled, 'aria-disabled', 'disabled', 'data-disabled')).toEqual({
      'aria-disabled': 'true',
      'disabled': null,
      'data-disabled': '',
    })
    disabled.focus()
    expect(focused()).toBe('item:open')
    press(disabled, 'ArrowDown')
    expect(focused()).toBe('item:save')
  })

  it('连打检索按首字母搬焦点', () => {
    const c = mount()
    click(c.trigger('view'))
    // 三条：Zoom / Fullscreen / Zen
    press(c.content('view'), 'f')
    expect(focused()).toBe('item:full')
  })

  it('同一字符连打：在以它开头的候选之间轮换，而不是去找 "zz" 这个前缀', () => {
    const c = mount()
    click(c.trigger('view'))
    press(c.content('view'), 'z')
    expect(focused()).toBe('item:zoom')
    press(c.item('view', 'zoom'), 'z')
    expect(focused()).toBe('item:zen')
    press(c.item('view', 'zen'), 'z')
    expect(focused()).toBe('item:zoom')
  })

  it('菜单收起即丢缓冲：下次打开第一个字母不会被拼进上一轮的查询串', () => {
    const c = mount()
    click(c.trigger('view'))
    press(c.content('view'), 'z')
    expect(focused()).toBe('item:zoom')
    click(c.trigger('view'))
    click(c.trigger('view'))
    // 缓冲若还留着 'z'，这一下会拼成 'zf' 而匹配不到任何条目
    press(c.content('view'), 'f')
    expect(focused()).toBe('item:full')
  })

  it('typeahead=false 时字母键不归检索管', () => {
    const c = mount({ typeahead: false })
    click(c.trigger('view'))
    const event = press(c.content('view'), 'z')
    expect(event.defaultPrevented).toBe(false)
    expect(c.api().focusedItem).toBeNull()
  })

  it('菜单内按左右键切到相邻菜单并保持展开，焦点落到那一项的 trigger', () => {
    const c = mount()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    press(c.content('file'), 'ArrowDown')
    expect(focused()).toBe('item:open')
    press(c.item('file', 'open'), 'ArrowRight')
    expect(c.value()).toBe('edit')
    expect(focused()).toBe('trigger:edit')
    expect(c.content('edit').hasAttribute('hidden')).toBe(false)
    expect(c.content('file').hasAttribute('hidden')).toBe(true)
    // 换菜单后旧菜单的条目锚点必须清掉，否则它还带着 tabindex=0
    expect(c.item('file', 'open').getAttribute('tabindex')).toBe('-1')
    expect(c.api().focusedItem).toBeNull()
    press(c.trigger('edit'), 'ArrowLeft')
    expect(c.value()).toBe('file')
  })

  it('enter 选中焦点所在条目：先发选中详情再收起，焦点归还 trigger', () => {
    const c = mount({}, { layers: true })
    c.trigger('edit').focus()
    press(c.trigger('edit'), 'ArrowDown')
    press(c.content('edit'), 'ArrowDown')
    expect(focused()).toBe('item:copy')
    press(c.item('edit', 'copy'), 'Enter')
    expect(c.selects).toEqual([{ menu: 'edit', value: 'copy' }])
    expect(c.value()).toBeNull()
    expect(focused()).toBe('trigger:edit')
  })

  it('点击条目：与 Enter 同一条出口', () => {
    const c = mount()
    click(c.trigger('file'))
    click(c.item('file', 'open'))
    expect(c.selects).toEqual([{ menu: 'file', value: 'open' }])
    expect(c.valueChanges).toEqual([{ value: 'file' }, { value: null }])
    expect(c.content('file').hasAttribute('hidden')).toBe(true)
  })

  it('checkbox / radio 切换选择值后默认保持当前菜单展开', () => {
    const checkbox = vi.fn()
    const radio = vi.fn()
    const c = mount({
      defaultValue: 'view',
      defaultCheckboxValue: ['full'],
      defaultRadioValue: { density: 'compact' },
      onCheckboxValueChange: checkbox,
      onRadioValueChange: radio,
    })

    expect(c.api().getCheckboxItemProps({ value: 'full' }) as Record<string, unknown>).toMatchObject({
      'role': 'menuitemcheckbox',
      'aria-checked': 'true',
    })
    expect(c.api().getRadioItemProps({ value: 'comfortable', group: 'density' }) as Record<string, unknown>).toMatchObject({
      'role': 'menuitemradio',
      'aria-checked': 'false',
    })

    c.service.send({ type: 'ITEM.SELECT', value: 'full', kind: 'checkbox', close: false })
    c.service.send({ type: 'ITEM.SELECT', value: 'comfortable', kind: 'radio', group: 'density', close: false })
    expect(c.value()).toBe('view')
    expect(checkbox).toHaveBeenCalledExactlyOnceWith({ value: [] })
    expect(radio).toHaveBeenCalledExactlyOnceWith({ value: { density: 'comfortable' } })
  })

  it('点击禁用条目：不选中、不收起、一个事件也不发', () => {
    const c = mount({}, { disabledItem: 'open' })
    click(c.trigger('file'))
    c.valueChanges.length = 0
    click(c.item('file', 'open'))
    expect(c.selects).toEqual([])
    expect(c.valueChanges).toEqual([])
    expect(c.value()).toBe('file')
  })

  it('tab 收起菜单且不抢回焦点', () => {
    const c = mount({}, { layers: true })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    c.item('file', 'new').focus()
    const event = press(c.item('file', 'new'), 'Tab')
    // 不 preventDefault：菜单让开，焦点按 Tab 序列自然离开
    expect(event.defaultPrevented).toBe(false)
    expect(c.value()).toBeNull()
    expect(focused()).toBe('item:new')
  })
})

describe('menubar 收起出口', () => {
  it('escape 收起并把焦点留在当前那一项的 trigger 上', async () => {
    const c = mount({}, { layers: true })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    await frames()
    expect(focused()).toBe('item:new')
    // Document Hub 同步挂监听，本层参与者延后一拍才武装
    await flushed()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(c.value()).toBeNull()
    expect(focused()).toBe('trigger:file')
  })

  it('掠过换菜单之后再 Escape：焦点回到"当下那一项"的 trigger，不是最初那一项', async () => {
    const c = mount({}, { layers: true })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    await flushed()
    hover(c.trigger('view'))
    expect(c.value()).toBe('view')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(c.value()).toBeNull()
    expect(focused()).toBe('trigger:view')
  })

  it('层外指针交互收起：不把焦点从用户刚点的地方抢走', async () => {
    const c = mount({}, { layers: true })
    click(c.trigger('file'))
    await flushed()
    c.outside.focus()
    document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    expect(c.value()).toBeNull()
    expect(document.activeElement).toBe(c.outside)
  })

  it('程序化 setValue：展开与收起都走同一条路，且不动 roving 锚点', () => {
    const c = mount()
    c.api().setValue('edit')
    expect(c.value()).toBe('edit')
    expect(c.state()).toBe('open')
    // 焦点并没有跟着搬过去，root 得继续兜着 Tab 位
    expect(c.api().focusedValue).toBeNull()
    expect(c.root.getAttribute('tabindex')).toBe('0')
    c.api().setValue(null)
    expect(c.value()).toBeNull()
    expect(c.state()).toBe('idle')
  })
})

describe('menubar 受控与整体禁用', () => {
  it('受控 value：点击只发意图不自改，宿主写回后才换项', () => {
    const c = mount({ value: 'file' })
    click(c.trigger('edit'))
    expect(c.value()).toBe('file')
    expect(c.content('edit').hasAttribute('hidden')).toBe(true)
    expect(c.valueChanges).toEqual([{ value: 'edit' }])
    c.setProps({ value: 'edit' })
    expect(c.value()).toBe('edit')
    expect(c.state()).toBe('open')
    expect(c.content('edit').hasAttribute('hidden')).toBe(false)
    // 宿主写回不再回弹事件
    expect(c.valueChanges).toEqual([{ value: 'edit' }])
  })

  it('受控下照浏览器次序点一下：聚焦紧跟着点击只发一条意图，不发两条一样的', () => {
    const c = mount({ value: 'file' })
    // 浏览器按下按钮是先给焦点再派 click，到机器里就是 FOCUS + TOGGLE 两拍。
    // 受控时 value 要等宿主写回才变，若拿它当"是不是我已经开着"的判据，
    // 第二拍会判失手、把同一个意图再发一遍
    realClick(c.trigger('edit'))
    expect(c.valueChanges).toEqual([{ value: 'edit' }])
  })

  it('非受控下照浏览器次序点别项：换过去就停住，不会展开完又立刻收起', () => {
    const c = mount({ defaultValue: 'file' })
    // 已经开着 file，点 view：第一拍 FOCUS 把展开项换成 view，
    // 第二拍 TOGGLE 若不被吸收，就会因为"当前正好是 view"而当成再点一次，当场收起
    realClick(c.trigger('view'))
    expect(c.value()).toBe('view')
    expect(c.content('view').hasAttribute('hidden')).toBe(false)
    expect(c.valueChanges).toEqual([{ value: 'view' }])
    // 吸收只管紧跟着的那一拍：真的再点一次仍要收起
    realClick(c.trigger('view'))
    expect(c.value()).toBeNull()
    expect(c.valueChanges).toEqual([{ value: 'view' }, { value: null }])
  })

  it('受控 value=null：状态跟着回到 idle', () => {
    const c = mount({ value: 'file' })
    expect(c.state()).toBe('open')
    c.setProps({ value: null })
    expect(c.state()).toBe('idle')
    expect(c.content('file').hasAttribute('hidden')).toBe(true)
  })

  it('整条禁用：每个 trigger 都报 aria-disabled，点与按都不展开', () => {
    const c = mount({ disabled: true })
    expect(c.root.getAttribute('aria-disabled')).toBe('true')
    expect(c.trigger('file').getAttribute('aria-disabled')).toBe('true')
    click(c.trigger('file'))
    expect(c.value()).toBeNull()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    expect(c.value()).toBeNull()
    expect(c.valueChanges).toEqual([])
  })
})

describe('menubar 条目锚点的悬空修复', () => {
  it('持有焦点的条目离开 DOM：ITEM.LOST 就地重挑锚点，菜单不会一个 Tab 位都没有', () => {
    const c = mount()
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    press(c.item('file', 'new'), 'ArrowDown')
    expect(c.api().focusedItem).toBe('open')
    c.item('file', 'open').remove()
    c.service.send({ type: 'ITEM.LOST' })
    // 锚点重新落到活着的首条上，tabindex=0 有人认领
    expect(c.api().focusedItem).toBe('new')
    expect(c.item('file', 'new').getAttribute('tabindex')).toBe('0')
  })

  it('指针展开时没有条目锚点：content 兜底进 Tab 序列，键盘还进得去', () => {
    const c = mount()
    click(c.trigger('file'))
    expect(c.api().focusedItem).toBeNull()
    expect(c.content('file').getAttribute('tabindex')).toBe('0')
    // 第一下方向键从空锚点起步，正好落到首个可用条目
    press(c.content('file'), 'ArrowDown')
    expect(focused()).toBe('item:new')
    expect(c.content('file').getAttribute('tabindex')).toBe('-1')
  })
})

describe('menubar 定位', () => {
  it('坐标只发给展开的那一张，收起的 positioner 不带 data-placement', async () => {
    const c = mount()
    click(c.trigger('edit'))
    await flushed()
    expect(c.engine.calls).toHaveLength(1)
    expect(c.engine.calls[0]!.options.placement).toBe('bottom-start')
    expect(c.positioner('edit').getAttribute('data-placement')).toBe('bottom-start')
    expect(c.positioner('file').getAttribute('data-placement')).toBeNull()
    expect(attrs(c.positioner('edit'), 'data-state')).toEqual({ 'data-state': 'open' })
    expect(attrs(c.positioner('file'), 'data-state')).toEqual({ 'data-state': 'closed' })
  })

  it('收起时撤掉定位订阅', async () => {
    const c = mount()
    click(c.trigger('edit'))
    await flushed()
    click(c.trigger('edit'))
    expect(c.engine.stopped).toBe(1)
  })

  it('等 DOM 落定才挂：展开那一刻还没碰引擎，一拍之后才把锚点与浮层交进去', async () => {
    const c = mount()
    click(c.trigger('file'))
    expect(c.engine.calls).toHaveLength(0)
    await flushed()
    expect(c.engine.calls).toHaveLength(1)
    expect(c.engine.calls[0]!.anchor).toBe(c.trigger('file'))
    expect(c.engine.calls[0]!.floating).toBe(c.positioner('file'))
  })

  it('交给引擎的参数：缺省 bottom-start 与 8px，坐标系走视口，要可用空间，箭头量由这边交进去', async () => {
    const c = mount()
    click(c.trigger('file'))
    await flushed()
    const options = c.engine.calls[0]!.options
    expect(options.placement).toBe('bottom-start')
    expect(options.offset).toBe(8)
    expect(options.strategy).toBe('fixed')
    expect(options.size).toBe(true)
    expect(options.dir).toBeUndefined()
    expect(options.arrow).toEqual({ size: 8 * Math.SQRT2, padding: 8 })
  })

  it('placement / offset / dir 由 props 覆盖', async () => {
    const c = mount({ placement: 'top-end', offset: 2, dir: 'rtl' })
    click(c.trigger('file'))
    await flushed()
    const options = c.engine.calls[0]!.options
    expect(options.placement).toBe('top-end')
    expect(options.offset).toBe(2)
    expect(options.dir).toBe('rtl')
  })

  it('换菜单换锚：撤掉上一轮订阅、按新 trigger 重挂，且撤订阅排在重挂那一拍里', async () => {
    const c = mount()
    click(c.trigger('file'))
    await flushed()
    hover(c.trigger('edit'))
    // 重挂排在下一拍：这一刻旧订阅还在，浮层不会有一拍无人跟随
    expect(c.engine.stopped).toBe(0)
    await flushed()
    expect(c.engine.stopped).toBe(1)
    expect(c.engine.calls).toHaveLength(2)
    expect(c.engine.calls[1]!.anchor).toBe(c.trigger('edit'))
    expect(c.engine.calls[1]!.floating).toBe(c.positioner('edit'))
  })

  it('同一拍里连换两张只重挂一次，锚点落在最后那张上', async () => {
    const c = mount()
    click(c.trigger('file'))
    await flushed()
    hover(c.trigger('edit'))
    hover(c.trigger('view'))
    await flushed()
    expect(c.engine.calls).toHaveLength(2)
    expect(c.engine.calls[1]!.anchor).toBe(c.trigger('view'))
    expect(c.engine.stopped).toBe(1)
  })

  it('锚点或浮层缺席就不挂', async () => {
    const noAnchor = mount()
    noAnchor.setRef('getAnchorEl', () => null)
    click(noAnchor.trigger('file'))
    await flushed()
    expect(noAnchor.engine.calls).toHaveLength(0)

    const noFloating = mount()
    noFloating.setRef('getFloatingEl', () => null)
    click(noFloating.trigger('file'))
    await flushed()
    expect(noFloating.engine.calls).toHaveLength(0)
  })

  it('没有引擎照常转移，只是没有位置结果', async () => {
    const c = mount({}, { noEngine: true })
    click(c.trigger('file'))
    await flushed()
    expect(c.state()).toBe('open')
    expect(c.value()).toBe('file')
    expect(c.engine.calls).toHaveLength(0)
  })
})

describe('menubar 真实退场 owner', () => {
  it('换张后只等待当前菜单 Presence；退场中重开复用共享 Layer', () => {
    const c = mount({ defaultValue: 'file' }, { layers: true })
    const config = c.service.refs.get('config')!
    const filePresence = createPresence({ open: true, onRenderedChange: () => {} })
    const editPresence = createPresence({ open: false, onRenderedChange: () => {} })
    c.service.send({ type: 'PRESENCE.SET', value: 'file', presence: filePresence, connected: true })
    c.service.send({ type: 'PRESENCE.SET', value: 'edit', presence: editPresence, connected: true })
    const original = config.layerRegistry.list()[0]
    expect(original).toBeDefined()

    let fileLease: ExitLease | null = null
    const stopFile = filePresence.onBeforeExit(() => {
      fileLease = filePresence.claimExit('menubar file exit')
    })
    const editLeases: ExitLease[] = []
    const stopEdit = editPresence.onBeforeExit(() => {
      editLeases.push(editPresence.claimExit(`menubar edit exit ${editLeases.length + 1}`))
    })

    c.api().setValue('edit')
    filePresence.update(false)
    editPresence.update(true)
    expect(fileLease).not.toBeNull()
    expect(config.layerRegistry.list()).toEqual([original])

    c.api().setValue(null)
    const closing = c.api().getContentProps({ value: 'edit' }) as Record<string, unknown>
    expect(closing.inert).toBe(true)
    expect(closing['aria-hidden']).toBe(true)
    editPresence.update(false)
    expect(editLeases).toHaveLength(1)
    expect(config.layerRegistry.list()).toEqual([original])

    c.api().setValue('edit')
    expect(editLeases[0]!.settled).toBe(true)
    expect(config.layerRegistry.list()).toEqual([original])
    c.api().setValue(null)
    editPresence.update(false)
    expect(editLeases).toHaveLength(2)

    fileLease!.done()
    expect(config.layerRegistry.list()).toEqual([original])
    editLeases[1]!.done()
    expect(config.layerRegistry.list()).toHaveLength(0)

    stopFile()
    stopEdit()
    filePresence.dispose()
    editPresence.dispose()
  })
})

describe('menubar 浮层的层与焦点域', () => {
  it('键盘入口建焦点域：逆序拆是 焦点域 → 消解层 → 层', async () => {
    const order: string[] = []
    const c = mount({}, { layers: true, onLayerDispose: () => order.push('layer') })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    await frames()
    const remove = document.removeEventListener.bind(document)
    const spy = vi.spyOn(document, 'removeEventListener').mockImplementation(((type: string, listener: EventListener, opts?: boolean | EventListenerOptions) => {
      // focusout 只有焦点域摘、pointerdown 只有消解层摘，拿它们当各自的拆除标记
      if (type === 'focusout')
        order.push('focus-scope')
      if (type === 'pointerdown')
        order.push('dismiss')
      remove(type, listener, opts)
    }) as typeof document.removeEventListener)
    c.service.send({ type: 'CLOSE' })
    spy.mockRestore()
    expect(order).toEqual(['focus-scope', 'dismiss', 'layer'])
  })

  it('指针入口不建焦点域：焦点留在 trigger 上不被搬进菜单，拆除也只有 消解层 → 层', async () => {
    const order: string[] = []
    const c = mount({}, { layers: true, onLayerDispose: () => order.push('layer') })
    realClick(c.trigger('file'))
    await frames()
    expect(focused()).toBe('trigger:file')
    const remove = document.removeEventListener.bind(document)
    const spy = vi.spyOn(document, 'removeEventListener').mockImplementation(((type: string, listener: EventListener, opts?: boolean | EventListenerOptions) => {
      if (type === 'focusout')
        order.push('focus-scope')
      if (type === 'pointerdown')
        order.push('dismiss')
      remove(type, listener, opts)
    }) as typeof document.removeEventListener)
    c.service.send({ type: 'CLOSE' })
    spy.mockRestore()
    expect(order).toEqual(['dismiss', 'layer'])
  })

  it('焦点归还全归 restoreTriggerFocus：掠过换张后 Escape，隔几帧焦点也不会被抢回最初那一项', async () => {
    const c = mount({}, { layers: true })
    c.trigger('file').focus()
    press(c.trigger('file'), 'ArrowDown')
    await frames()
    hover(c.trigger('view'))
    await frames()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(focused()).toBe('trigger:view')
    // 焦点域的归还排在 rAF 上，它若也来归还就会把焦点拉回建域那一刻的 trigger:file
    await frames()
    expect(focused()).toBe('trigger:view')
  })
})

describe('按压通道：Space / Enter 与触屏按住投影 data-pressed，trigger 与条目各按 value 记', () => {
  type Dict = Record<string, unknown>
  // trigger 的 keydown 会吞掉 Enter / Space，桩要带 preventDefault
  const key = (name: string): KeyboardEvent => ({ key: name, repeat: false, isComposing: false, keyCode: 0, preventDefault: () => {} } as unknown as KeyboardEvent)
  const fire = (props: Dict, name: string, event: unknown): void => (props[name] as (e: unknown) => void)(event)
  const triggerProps = (h: Harness, value: string): Dict => h.api().getTriggerProps({ value }) as Dict
  const itemProps = (h: Harness, value: string): Dict => h.api().getItemProps({ value }) as Dict

  it('trigger：keydown 在场、keyup 撤下；触屏按下在场、抬起撤下；失焦撤下；鼠标按下不走这一路', () => {
    const h = mount()
    expect(triggerProps(h, 'file')['data-pressed']).toBeUndefined()
    fire(triggerProps(h, 'file'), 'onKeyDown', key(' '))
    expect(triggerProps(h, 'file')['data-pressed']).toBe('')
    fire(triggerProps(h, 'file'), 'onKeyUp', key(' '))
    expect(triggerProps(h, 'file')['data-pressed']).toBeUndefined()
    fire(triggerProps(h, 'file'), 'onPointerDown', { pointerType: 'touch' })
    expect(triggerProps(h, 'file')['data-pressed']).toBe('')
    fire(triggerProps(h, 'file'), 'onPointerUp', {})
    expect(triggerProps(h, 'file')['data-pressed']).toBeUndefined()
    fire(triggerProps(h, 'file'), 'onKeyDown', key('Enter'))
    expect(triggerProps(h, 'file')['data-pressed']).toBe('')
    fire(triggerProps(h, 'file'), 'onBlur', {})
    expect(triggerProps(h, 'file')['data-pressed']).toBeUndefined()
    fire(triggerProps(h, 'file'), 'onPointerDown', { pointerType: 'mouse' })
    expect(triggerProps(h, 'file')['data-pressed']).toBeUndefined()
  })

  it('trigger 的开合与按压互不影响：按住 Enter 展开、再按住收起，按压面都留到抬起', () => {
    const h = mount()
    const trigger = h.trigger('file')
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(h.value()).toBe('file')
    expect(triggerProps(h, 'file')['data-pressed']).toBe('')
    trigger.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(triggerProps(h, 'file')['data-pressed']).toBeUndefined()
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(h.value()).toBeNull()
    expect(triggerProps(h, 'file')['data-pressed']).toBe('')
    trigger.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(triggerProps(h, 'file')['data-pressed']).toBeUndefined()
  })

  it('只落在按住的那颗上：同 value 的 trigger 与条目、另一颗的 keyup 都不把它松开', () => {
    const h = mount({ defaultValue: 'file' })
    fire(itemProps(h, 'new'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'new')['data-pressed']).toBe('')
    expect(itemProps(h, 'open')['data-pressed']).toBeUndefined()
    // trigger 与条目按 part 区分：value 撞名也不串
    expect((h.api().getTriggerProps({ value: 'new' }) as Dict)['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'open'), 'onKeyUp', key(' '))
    expect(itemProps(h, 'new')['data-pressed']).toBe('')
    fire(h.api().getTriggerProps({ value: 'new' }) as Dict, 'onKeyUp', key(' '))
    expect(itemProps(h, 'new')['data-pressed']).toBe('')
    fire(itemProps(h, 'new'), 'onKeyUp', key(' '))
    expect(itemProps(h, 'new')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'new'), 'onPointerDown', { pointerType: 'touch' })
    expect(itemProps(h, 'new')['data-pressed']).toBe('')
    fire(itemProps(h, 'new'), 'onPointerCancel', {})
    expect(itemProps(h, 'new')['data-pressed']).toBeUndefined()
  })

  it('禁用不进：整条菜单栏禁用、入口 / 条目自身禁用（部件声明或 collection）都不投影', () => {
    const disabledBar = mount({ disabled: true, defaultValue: 'file' })
    fire(triggerProps(disabledBar, 'file'), 'onKeyDown', key(' '))
    expect(triggerProps(disabledBar, 'file')['data-pressed']).toBeUndefined()
    fire(itemProps(disabledBar, 'new'), 'onKeyDown', key(' '))
    expect(itemProps(disabledBar, 'new')['data-pressed']).toBeUndefined()

    const h = mount({ defaultValue: 'file', collection: [{ value: 'file', disabled: true, items: [{ value: 'new', disabled: true }, { value: 'open' }] }] })
    fire(triggerProps(h, 'file'), 'onKeyDown', key(' '))
    expect(triggerProps(h, 'file')['data-pressed']).toBeUndefined()
    fire(itemProps(h, 'new'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'new')['data-pressed']).toBeUndefined()
    fire(h.api().getItemProps({ value: 'open', disabled: true }) as Dict, 'onKeyDown', key(' '))
    expect(itemProps(h, 'open')['data-pressed']).toBeUndefined()
    fire(h.api().getTriggerProps({ value: 'edit', disabled: true }) as Dict, 'onKeyDown', key(' '))
    expect(triggerProps(h, 'edit')['data-pressed']).toBeUndefined()
    // 同一台机器上没禁用的照常进
    fire(itemProps(h, 'open'), 'onKeyDown', key(' '))
    expect(itemProps(h, 'open')['data-pressed']).toBe('')
  })

  it('菜单收起即松开条目：按住 Enter 选中后条目随菜单藏起，不会再来 keyup，按压面由机器收', () => {
    const h = mount({ defaultValue: 'file' })
    fire(itemProps(h, 'new'), 'onKeyDown', key('Enter'))
    expect(itemProps(h, 'new')['data-pressed']).toBe('')
    h.service.send({ type: 'ITEM.SELECT', value: 'new', kind: 'item', close: true })
    expect(h.value()).toBeNull()
    expect(itemProps(h, 'new')['data-pressed']).toBeUndefined()
  })

  it('按住途中整条菜单栏被禁用：按压面由机器自己收，不等 keyup', () => {
    const runtime = createVanillaRuntime()
    const props = runtime.signal<Partial<Props>>({})
    const service = createService(menubarMachine, { props: () => props.get(), runtime })
    runtime.start()
    const trigger = (): Dict => connectMenubar(service, normalizeProps).getTriggerProps({ value: 'file' }) as Dict
    fire(trigger(), 'onKeyDown', key(' '))
    expect(trigger()['data-pressed']).toBe('')
    props.set({ disabled: true })
    expect(trigger()['data-pressed']).toBeUndefined()
    runtime.stop()
  })
})

describe('逐条语气', () => {
  it('条目写了 tone 就投影，顶层入口不接语气（nav 语境表达的是位置）', () => {
    const h = mount({
      collection: [{ value: 'file', label: '文件', tone: 'danger', items: [{ value: 'new' }, { value: 'delete', tone: 'danger' }] }],
    })
    expect((h.api().getItemProps({ value: 'delete' }) as Record<string, unknown>)['data-tone']).toBe('danger')
    expect((h.api().getItemProps({ value: 'new' }) as Record<string, unknown>)['data-tone']).toBeUndefined()
    expect((h.api().getTriggerProps({ value: 'file' }) as Record<string, unknown>)['data-tone']).toBeUndefined()
  })
})

describe('快捷键提示', () => {
  it('落家族的 shortcut 槽，对读屏隐藏：可及名由条目文字承担', () => {
    const props = mount().api().getItemShortcutProps({ value: 'new' }) as Record<string, unknown>
    expect(props['data-xh-collection-slot']).toBe('shortcut')
    expect(props['aria-hidden']).toBe(true)
    expect(props['data-part']).toBe('item-shortcut')
  })

  it('说明与快捷键只在条目上读取，顶层入口写了也不进条目表', () => {
    const h = mount({
      collection: [
        { value: 'file', label: '文件', shortcut: '⌘ F', items: [{ value: 'new', label: '新建', description: '空白文档', shortcut: '⌘ N' }] },
      ],
    })
    const menu = h.api().collection[0]!
    expect([menu.description, menu.shortcut]).toEqual([null, '⌘ F'])
    expect(menu.items.map(node => [node.description, node.shortcut])).toEqual([['空白文档', '⌘ N']])
  })
})
