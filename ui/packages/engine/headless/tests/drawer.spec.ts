// @vitest-environment jsdom
import type { RuntimeConfig, Service } from '@xihan-ui/core'
// 直接指到组件目录：drawer 尚未接进 src/index.ts（统一接线由别处做），
// 从子路径进也保证这份用例接的是本组件自己的实现。
import type { DrawerOpenChangeDetails, DrawerPlacement, DrawerSchema } from '../src/drawer'
import { createCounterIdGenerator, createRuntimeConfig, createScope, createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it } from 'vitest'
import { connectDrawer, drawerAnatomy, drawerMachine } from '../src/drawer'

function makeService(props: DrawerSchema['props'] = {}): Service<DrawerSchema> {
  const runtime = createVanillaRuntime()
  const service = createService(drawerMachine, { props: () => props, runtime })
  runtime.start()
  return service
}

function attrs(api: ReturnType<typeof connectDrawer>, part: 'root' | 'content'): Record<string, unknown> {
  const get = part === 'root' ? api.getRootProps : api.getContentProps
  return get() as Record<string, unknown>
}

describe('drawerMachine 状态转移', () => {
  it('默认 closed，defaultOpen 决定初态', () => {
    expect(makeService().state.get()).toBe('closed')
    expect(makeService({ defaultOpen: true }).state.get()).toBe('open')
  })

  it('oPEN / CLOSE / TOGGLE 转移', () => {
    const s = makeService()
    s.send({ type: 'OPEN' })
    expect(s.state.get()).toBe('open')
    s.send({ type: 'CLOSE' })
    expect(s.state.get()).toBe('closed')
    s.send({ type: 'TOGGLE' })
    expect(s.state.get()).toBe('open')
    s.send({ type: 'TOGGLE' })
    expect(s.state.get()).toBe('closed')
  })

  it('placement 只是展示 prop：改它不引起任何状态转移', () => {
    const s = makeService({ defaultOpen: true, placement: 'left' })
    expect(s.state.get()).toBe('open')
    expect(connectDrawer(s, normalizeProps).placement).toBe('left')
  })

  it('受控 open：用户事件只发意图不自改状态，宿主写回后才跟随', () => {
    const runtime = createVanillaRuntime()
    const open = runtime.signal(false)
    const seen: boolean[] = []
    const service = createService(drawerMachine, {
      props: () => ({ open: open.get(), onOpenChange: (d: { open: boolean }) => seen.push(d.open) }),
      runtime,
    })
    runtime.start()

    service.send({ type: 'TOGGLE' })
    // 受控：状态纹丝不动，只把意图报出去
    expect(service.state.get()).toBe('closed')
    expect(seen).toEqual([true])

    // 宿主写回 → watch 派发影子事件 → 状态跟上，且不再重复通知
    open.set(true)
    expect(service.state.get()).toBe('open')
    expect(seen).toEqual([true])

    open.set(false)
    expect(service.state.get()).toBe('closed')
  })
})

describe('connectDrawer 内容挂卸', () => {
  it('缺省：没打开过不挂，闸门落下就卸', () => {
    const s = makeService()
    const api = () => connectDrawer(s, normalizeProps)
    expect(api().isContentMounted(false)).toBe(false)
    s.send({ type: 'OPEN' })
    expect(api().isContentMounted(true)).toBe(true)
    s.send({ type: 'CLOSE' })
    expect(api().isContentMounted(false)).toBe(false)
  })

  it('unmountOnExit 为 false：与对话框共用的机器记下打开过，此后收起也挂着', () => {
    const s = makeService({ unmountOnExit: false })
    const api = () => connectDrawer(s, normalizeProps)
    expect(api().isContentMounted(false)).toBe(false)
    s.send({ type: 'OPEN' })
    s.send({ type: 'CLOSE' })
    expect(api().isContentMounted(false)).toBe(true)
  })
})

describe('connectDrawer 属性输出', () => {
  it('placement 缺省为 right，root 与 content 都带 data-placement', () => {
    const api = connectDrawer(makeService(), normalizeProps)
    expect(api.placement).toBe('right')
    expect(attrs(api, 'root')['data-placement']).toBe('right')
    expect(attrs(api, 'content')['data-placement']).toBe('right')
  })

  it.each<DrawerPlacement>(['top', 'right', 'bottom', 'left'])('placement=%s 同步落到 root 与 content', (placement) => {
    const api = connectDrawer(makeService({ placement }), normalizeProps)
    expect(api.placement).toBe(placement)
    expect(attrs(api, 'root')['data-placement']).toBe(placement)
    expect(attrs(api, 'content')['data-placement']).toBe(placement)
  })

  it('root 带 anatomy 标记与 data-state，开合都跟着走', () => {
    const s = makeService()
    const closed = attrs(connectDrawer(s, normalizeProps), 'root')
    expect(closed['data-scope']).toBe('drawer')
    expect(closed['data-part']).toBe('root')
    expect(closed['data-state']).toBe('closed')

    s.send({ type: 'OPEN' })
    expect(attrs(connectDrawer(s, normalizeProps), 'root')['data-state']).toBe('open')
  })

  it('content 收起态自带 hidden：不指望作者一定写了 positioner', () => {
    const s = makeService()
    // 只有 root + content 的最小合规结构下，这一句是唯一能把抽屉收起来的东西
    expect(attrs(connectDrawer(s, normalizeProps), 'content').hidden).toBe(true)
    s.send({ type: 'OPEN' })
    expect(attrs(connectDrawer(s, normalizeProps), 'content').hidden).toBeUndefined()
  })

  it('content 的 role / aria 接线；非模态显式 aria-modal="false"', () => {
    const s = makeService()
    const content = attrs(connectDrawer(s, normalizeProps), 'content')
    expect(content.role).toBe('dialog')
    expect(content['aria-modal']).toBe('true')
    expect(content.tabindex).toBe(-1)
    expect(typeof content['aria-labelledby']).toBe('string')
    expect(typeof content['aria-describedby']).toBe('string')

    // 省略与显式 false 在读屏那里不是一回事：前者是"没说"，后者是"明确说了不是模态"
    const plain = attrs(connectDrawer(makeService({ modal: false, role: 'alertdialog' }), normalizeProps), 'content')
    expect(plain['aria-modal']).toBe('false')
    expect(plain.role).toBe('alertdialog')
  })

  it('trigger 的 aria-haspopup / aria-expanded / aria-controls 指向 content', () => {
    const s = makeService({ defaultOpen: true })
    const api = connectDrawer(s, normalizeProps)
    const trigger = api.getTriggerProps() as Record<string, unknown>
    expect(trigger['aria-haspopup']).toBe('dialog')
    expect(trigger['aria-expanded']).toBe('true')
    expect(trigger['aria-controls']).toBe(api.getContentProps().id)
    expect(trigger.type).toBe('button')
  })

  it('setOpen 驱动状态；close-trigger 的 aria-label 取 translations', () => {
    const s = makeService()
    connectDrawer(s, normalizeProps).setOpen(true)
    expect(s.state.get()).toBe('open')
    // 已是该状态时不重复发事件
    connectDrawer(s, normalizeProps).setOpen(true)
    expect(s.state.get()).toBe('open')

    const close = connectDrawer(makeService({ translations: { close: '关闭' } }), normalizeProps)
      .getCloseTriggerProps() as Record<string, unknown>
    expect(close['aria-label']).toBe('关闭')
  })

  it('没给 translations 时 close-trigger 的 aria-label 是 Close', () => {
    const close = connectDrawer(makeService(), normalizeProps)
      .getCloseTriggerProps() as Record<string, unknown>
    expect(close['aria-label']).toBe('Close')
  })

  it('十四个部件各带 data-scope="drawer" 与自己的 data-part', () => {
    const api = connectDrawer(makeService({ defaultOpen: true }), normalizeProps)
    const emitted: Array<[string, Record<string, unknown>]> = [
      ['root', api.getRootProps() as Record<string, unknown>],
      ['trigger', api.getTriggerProps() as Record<string, unknown>],
      ['backdrop', api.getBackdropProps() as Record<string, unknown>],
      ['positioner', api.getPositionerProps() as Record<string, unknown>],
      ['content', api.getContentProps() as Record<string, unknown>],
      ['header', api.getHeaderProps() as Record<string, unknown>],
      ['title', api.getTitleProps() as Record<string, unknown>],
      ['description', api.getDescriptionProps() as Record<string, unknown>],
      ['body', api.getBodyProps() as Record<string, unknown>],
      ['footer', api.getFooterProps() as Record<string, unknown>],
      ['confirm-trigger', api.getConfirmTriggerProps() as Record<string, unknown>],
      ['cancel-trigger', api.getCancelTriggerProps() as Record<string, unknown>],
      ['close-trigger', api.getCloseTriggerProps() as Record<string, unknown>],
      ['resize-trigger', api.getResizeTriggerProps() as Record<string, unknown>],
    ]
    expect(emitted.map(([part]) => part)).toEqual([...drawerAnatomy.parts])
    for (const [part, props] of emitted) {
      expect(props['data-scope']).toBe('drawer')
      expect(props['data-part']).toBe(part)
    }
  })

  it('size 同时落在 root 与 content 上，遮罩与定位层不带', () => {
    const api = connectDrawer(makeService({ size: 'lg', defaultOpen: true }), normalizeProps)
    expect(attrs(api, 'root')['data-size']).toBe('lg')
    expect(attrs(api, 'content')['data-size']).toBe('lg')
    expect((api.getBackdropProps() as Record<string, unknown>)['data-size']).toBeUndefined()
    expect((api.getPositionerProps() as Record<string, unknown>)['data-size']).toBeUndefined()
  })

  it('variant 只落在 backdrop 上：换的是那一层自己的底色与模糊', () => {
    const api = connectDrawer(makeService({ variant: 'blur', defaultOpen: true }), normalizeProps)
    expect((api.getBackdropProps() as Record<string, unknown>)['data-variant']).toBe('blur')
    expect(attrs(api, 'root')['data-variant']).toBeUndefined()
    expect(attrs(api, 'content')['data-variant']).toBeUndefined()
    expect((api.getPositionerProps() as Record<string, unknown>)['data-variant']).toBeUndefined()
  })

  it('contained 四处一起报：root 也在内', () => {
    const on = connectDrawer(makeService({ contained: true, defaultOpen: true }), normalizeProps)
    expect(attrs(on, 'root')['data-contained']).toBe('')
    expect((on.getBackdropProps() as Record<string, unknown>)['data-contained']).toBe('')
    expect((on.getPositionerProps() as Record<string, unknown>)['data-contained']).toBe('')
    expect(attrs(on, 'content')['data-contained']).toBe('')

    const off = connectDrawer(makeService({ defaultOpen: true }), normalizeProps)
    expect(attrs(off, 'root')['data-contained']).toBeUndefined()
    expect(attrs(off, 'content')['data-contained']).toBeUndefined()
  })

  it('positioner 恒已落位：贴边由皮肤的 inset 排，没有「还没量完」的窗口', () => {
    const closed = connectDrawer(makeService(), normalizeProps).getPositionerProps() as Record<string, unknown>
    expect(closed['data-positioned']).toBe('')
    expect(closed['data-state']).toBe('closed')

    const open = connectDrawer(makeService({ defaultOpen: true }), normalizeProps).getPositionerProps() as Record<string, unknown>
    expect(open['data-positioned']).toBe('')
    expect(open['data-state']).toBe('open')
  })

  it('backdrop 跟着开合走 data-state', () => {
    const s = makeService()
    expect((connectDrawer(s, normalizeProps).getBackdropProps() as Record<string, unknown>)['data-state']).toBe('closed')
    s.send({ type: 'OPEN' })
    expect((connectDrawer(s, normalizeProps).getBackdropProps() as Record<string, unknown>)['data-state']).toBe('open')
  })

  it('非模态 backdrop 带 hidden，模态 backdrop 保持可用', () => {
    const plain = connectDrawer(makeService({ modal: false, defaultOpen: true }), normalizeProps)
      .getBackdropProps() as Record<string, unknown>
    expect(plain.hidden).toBe(true)

    const modal = connectDrawer(makeService({ modal: true, defaultOpen: true }), normalizeProps)
      .getBackdropProps() as Record<string, unknown>
    expect(modal.hidden).toBeUndefined()
  })
})

describe('drawer 关闭来路落进 onOpenChange 的 reason', () => {
  function makeWithChanges(): { service: Service<DrawerSchema>, changes: DrawerOpenChangeDetails[] } {
    const changes: DrawerOpenChangeDetails[] = []
    const runtime = createVanillaRuntime()
    const service = createService(drawerMachine, {
      props: () => ({ defaultOpen: true, onOpenChange: (d: DrawerOpenChangeDetails) => changes.push(d) }),
      runtime,
    })
    runtime.start()
    return { service, changes }
  }

  it('点 close-trigger 报 close-trigger', () => {
    const { service, changes } = makeWithChanges()
    const close = connectDrawer(service, normalizeProps).getCloseTriggerProps() as { onClick: () => void }
    close.onClick()
    expect(service.state.get()).toBe('closed')
    expect(changes).toEqual([{ open: false, reason: 'close-trigger' }])
  })

  it('setOpen(false) 是代码调的，报 programmatic', () => {
    const { service, changes } = makeWithChanges()
    connectDrawer(service, normalizeProps).setOpen(false)
    expect(changes).toEqual([{ open: false, reason: 'programmatic' }])
  })

  it('点 trigger 收起算用户操作，报 close-trigger', () => {
    const { service, changes } = makeWithChanges()
    const trigger = connectDrawer(service, normalizeProps).getTriggerProps() as { onClick: () => void }
    trigger.onClick()
    expect(changes).toEqual([{ open: false, reason: 'close-trigger' }])
  })
})

// —— 展开期的副作用：焦点域、背景失活、层栈 ——
// 这一段要真 DOM，因此单独走 jsdom：机器把 config/registerLayer/getContentEl 塞进 refs 后，
// trackOverlay 的每一条装配都能在这里被观察到。

interface DomHarness {
  service: Service<DrawerSchema>
  config: RuntimeConfig
  trigger: HTMLButtonElement
  content: HTMLElement
  inner: HTMLButtonElement
  outside: HTMLElement
  /** 宿主把 content 提交进 DOM 之前，getContentEl 一律返回 null。 */
  commit: () => void
  stop: () => void
}

function makeDomHarness(props: DrawerSchema['props'] = {}): DomHarness {
  const outside = document.createElement('div')
  outside.textContent = '页面正文'
  document.body.appendChild(outside)

  const host = document.createElement('div')
  const trigger = document.createElement('button')
  const content = document.createElement('div')
  content.tabIndex = -1
  const inner = document.createElement('button')
  inner.textContent = '确认'
  content.appendChild(inner)
  host.append(trigger, content)
  document.body.appendChild(host)

  const idGen = createCounterIdGenerator()
  const scope = createScope(document.body, idGen)
  const config = createRuntimeConfig({ scope, idGenerator: idGen })

  const runtime = createVanillaRuntime()
  const service = createService(drawerMachine, { props: () => props, runtime })

  // 宿主提交 DOM 之前 content 取不到——Vue 要等 presence 的 post 观察者，
  // WC 要等首次 wire 认出角色节点。这里如实复现那一拍的空窗。
  let committed = false
  service.refs.set('config', config)
  service.refs.set('registerLayer', () => config.layerRegistry.register({
    kind: 'modal',
    node: () => (committed ? content : null),
    branches: () => [],
    isModal: () => props.modal ?? true,
    surfaces: () => [],
  }))
  service.refs.set('presence', null)
  service.refs.set('getContentEl', () => (committed ? content : null))
  service.refs.set('getTriggerEl', () => trigger)
  service.refs.set('branches', () => [])
  runtime.start()

  return {
    service,
    config,
    trigger,
    content,
    inner,
    outside,
    commit: () => {
      committed = true
    },
    stop: () => runtime.stop(),
  }
}

/** 等到 flush（微任务）跑完。 */
const microtask = (): Promise<void> => Promise.resolve()
/** 等到 rAF 队列跑完一轮：焦点重试与焦点归还都排在这里。 */
const frame = (): Promise<void> => new Promise(resolve => requestAnimationFrame(() => resolve()))
/** 背景是否被藏起：模态只给背景写 aria-hidden，不打 inert。 */
const hidden = (el: Element): boolean => el.getAttribute('aria-hidden') === 'true'

describe('drawerMachine 展开期副作用', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('层只在展开期间入栈，关上即出栈', () => {
    const h = makeDomHarness()
    expect(h.config.layerRegistry.list()).toHaveLength(0)
    h.service.send({ type: 'OPEN' })
    expect(h.config.layerRegistry.list()).toHaveLength(1)
    h.service.send({ type: 'CLOSE' })
    expect(h.config.layerRegistry.list()).toHaveLength(0)
    h.stop()
  })

  it('非模态照样把焦点移进 content，关闭后归还 trigger', async () => {
    const h = makeDomHarness({ modal: false })
    h.trigger.focus()
    expect(document.activeElement).toBe(h.trigger)

    h.service.send({ type: 'OPEN' })
    h.commit()
    // 容器晚一拍就位，焦点域会在随后的帧里重试
    await frame()
    // 焦点域若被塞进 if (modal)，这里焦点还停在 trigger 上——非模态抽屉的键盘用户
    // 就此进不去面板。这条断言正是那道守卫。
    expect(document.activeElement).toBe(h.inner)

    h.service.send({ type: 'CLOSE' })
    await frame()
    expect(document.activeElement).toBe(h.trigger)
    h.stop()
  })

  it('模态下背景失活推迟到宿主提交之后才挂；没有退场时关闭即整体释放', async () => {
    const h = makeDomHarness({ modal: true })
    h.service.send({ type: 'OPEN' })
    // 进入 open 的这一刻 content 还没提交：同步取 targets 只会取到空数组
    expect(hidden(h.outside)).toBe(false)

    h.commit()
    await microtask()
    // 少了 flush 推迟，这里会永远是假——背景就此再也不藏
    expect(hidden(h.outside)).toBe(true)
    // 只藏不失活：背景不打 inert，免得整棵子树样式重算
    expect(h.outside.inert).toBeFalsy()

    // 这个夹具不接退场：关闭即释放全部资源，背景失活随之撤下
    h.service.send({ type: 'CLOSE' })
    expect(hidden(h.outside)).toBe(false)
    h.stop()
  })

  it('提交前就关上：推迟的那一拍不给已关闭的抽屉补挂背景失活', async () => {
    const h = makeDomHarness({ modal: true })
    h.service.send({ type: 'OPEN' })
    h.service.send({ type: 'CLOSE' })
    h.commit()
    await microtask()
    // 存活标志挡住了排在效应拆除之后才跑的 flush 回调
    expect(hidden(h.outside)).toBe(false)
    h.stop()
  })

  it('非模态不失活背景：抽屉旁边的页面仍可交互', async () => {
    const h = makeDomHarness({ modal: false })
    h.service.send({ type: 'OPEN' })
    h.commit()
    await microtask()
    expect(hidden(h.outside)).toBe(false)
    h.stop()
  })

  it('alertdialog 的初始焦点落在 content 容器本身，不预选按钮', async () => {
    const h = makeDomHarness({ role: 'alertdialog' })
    h.service.send({ type: 'OPEN' })
    h.commit()
    await frame()
    expect(document.activeElement).toBe(h.content)
    h.stop()
  })

  it('模态展开期锁住滚动，关上即解锁', () => {
    const h = makeDomHarness({ modal: true })
    expect(document.body.style.overflow).toBe('')
    h.service.send({ type: 'OPEN' })
    expect(document.body.style.overflow).toBe('hidden')
    h.service.send({ type: 'CLOSE' })
    expect(document.body.style.overflow).toBe('')
    h.stop()
  })

  it('非模态不锁滚动', () => {
    const h = makeDomHarness({ modal: false })
    h.service.send({ type: 'OPEN' })
    expect(document.body.style.overflow).toBe('')
    h.stop()
  })

  it('restoreFocus 为 false 时关闭不归还焦点', async () => {
    const h = makeDomHarness({ restoreFocus: false })
    h.trigger.focus()
    h.service.send({ type: 'OPEN' })
    h.commit()
    await frame()
    expect(document.activeElement).toBe(h.inner)

    h.service.send({ type: 'CLOSE' })
    await frame()
    // 焦点留在原处，不被拽回 trigger
    expect(document.activeElement).not.toBe(h.trigger)
    h.stop()
  })
})

// —— 展开期的两个消解开关：Escape 与层外交互 ——
// 与上一段的 DomHarness 分开：这里的 props 要在展开途中改，还得收下每一次 onOpenChange。

interface DismissHarness {
  service: Service<DrawerSchema>
  content: HTMLElement
  /** 铺在内容之外的定位层；宿主结构里点空白就落在它上面，是层外交互的实际来路。 */
  positioner: HTMLElement
  /** 收到的每一次 onOpenChange，按先后排列。 */
  changes: DrawerOpenChangeDetails[]
  /** 宿主改 prop：机器下一次读到的就是新值。 */
  setProps: (patch: DrawerSchema['props']) => void
  stop: () => void
}

const liveDismiss: DismissHarness[] = []

function makeDismissHarness(initial: DrawerSchema['props'] = {}): DismissHarness {
  // 浮层落点的结构照适配器：遮罩与定位层并排，内容住在定位层里
  const portal = document.createElement('div')
  const backdrop = document.createElement('div')
  const positioner = document.createElement('div')
  const content = document.createElement('div')
  content.tabIndex = -1
  positioner.append(content)
  portal.append(backdrop, positioner)
  document.body.append(portal)

  const config = createRuntimeConfig()
  const changes: DrawerOpenChangeDetails[] = []

  let props: DrawerSchema['props'] = { ...initial, onOpenChange: d => changes.push(d) }
  const runtime = createVanillaRuntime()
  const service = createService(drawerMachine, { props: () => props, runtime })
  service.refs.set('config', config)
  service.refs.set('registerLayer', () => config.layerRegistry.register({
    kind: 'modal',
    node: () => content,
    branches: () => [],
    isModal: () => props.modal ?? true,
    surfaces: () => [backdrop],
  }))
  service.refs.set('getContentEl', () => content)
  runtime.start()

  const harness: DismissHarness = {
    service,
    content,
    positioner,
    changes,
    setProps: (patch) => {
      props = { ...props, ...patch }
    },
    // 停运行时即拆掉所有效应，消解层与层注册一并撤销
    stop: () => runtime.stop(),
  }
  liveDismiss.push(harness)
  return harness
}

/** 展开并等到消解参与者武装；Hub 监听同步在场，参与资格延后一拍以避开打开事件。 */
async function openDismiss(h: DismissHarness): Promise<void> {
  h.service.send({ type: 'OPEN' })
  await new Promise(resolve => setTimeout(resolve, 0))
}

function press(el: HTMLElement, key: string): void {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

function pointerDown(el: HTMLElement): void {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }))
}

function focusIn(el: HTMLElement): void {
  el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
}

describe('drawer 展开期的消解开关', () => {
  afterEach(() => {
    for (const h of liveDismiss.splice(0)) h.stop()
    document.body.innerHTML = ''
  })

  it('缺省下 Escape 关闭，回调报 esc', async () => {
    const h = makeDismissHarness()
    await openDismiss(h)
    press(h.content, 'Escape')
    expect(h.service.state.get()).toBe('closed')
    expect(h.changes).toEqual([{ open: true }, { open: false, reason: 'esc' }])
  })

  it('展开之后把 closeOnEscape 改成 false：Escape 不再关，改回 true 又关得掉', async () => {
    const h = makeDismissHarness()
    await openDismiss(h)

    // 开着的时候才改：走的是宿主在展开途中锁住抽屉这条路
    h.setProps({ closeOnEscape: false })
    press(h.content, 'Escape')
    expect(h.service.state.get()).toBe('open')
    expect(h.changes).toEqual([{ open: true }])

    h.setProps({ closeOnEscape: true })
    press(h.content, 'Escape')
    expect(h.service.state.get()).toBe('closed')
    expect(h.changes).toEqual([{ open: true }, { open: false, reason: 'esc' }])
  })

  it('缺省（模态）下点内容之外关闭，回调报 interact-outside', async () => {
    const h = makeDismissHarness()
    await openDismiss(h)
    pointerDown(h.positioner)
    expect(h.service.state.get()).toBe('closed')
    expect(h.changes).toEqual([{ open: true }, { open: false, reason: 'interact-outside' }])
  })

  it('展开之后把 closeOnInteractOutside 改成 false：点层外不再关，改回 true 又关得掉', async () => {
    const h = makeDismissHarness()
    await openDismiss(h)

    h.setProps({ closeOnInteractOutside: false })
    pointerDown(h.positioner)
    expect(h.service.state.get()).toBe('open')
    expect(h.changes).toEqual([{ open: true }])

    h.setProps({ closeOnInteractOutside: true })
    pointerDown(h.positioner)
    expect(h.service.state.get()).toBe('closed')
    expect(h.changes.at(-1)).toEqual({ open: false, reason: 'interact-outside' })
  })

  it('焦点落到层外这一路同样归 closeOnInteractOutside 管', async () => {
    const h = makeDismissHarness({ closeOnInteractOutside: false })
    await openDismiss(h)
    focusIn(h.positioner)
    expect(h.service.state.get()).toBe('open')

    h.setProps({ closeOnInteractOutside: true })
    focusIn(h.positioner)
    expect(h.service.state.get()).toBe('closed')
    expect(h.changes.at(-1)).toEqual({ open: false, reason: 'interact-outside' })
  })

  it('没显式给开关时缺省回落 modal：非模态点层外不关', async () => {
    const h = makeDismissHarness({ modal: false })
    await openDismiss(h)
    pointerDown(h.positioner)
    expect(h.service.state.get()).toBe('open')
    expect(h.changes).toEqual([{ open: true }])
  })

  it('alertdialog 压过显式开关：点层外一律不关，Escape 仍归 closeOnEscape 管', async () => {
    const h = makeDismissHarness({ role: 'alertdialog', closeOnInteractOutside: true })
    await openDismiss(h)
    pointerDown(h.positioner)
    expect(h.service.state.get()).toBe('open')

    press(h.content, 'Escape')
    expect(h.service.state.get()).toBe('closed')
  })
})

// ══ Action Control 与按压通道 ══

type Dict = Record<string, unknown>
const api = (service: Service<DrawerSchema>) => connectDrawer(service, normalizeProps)
const key = (name: string): KeyboardEvent => ({ key: name, repeat: false, isComposing: false, keyCode: 0 } as KeyboardEvent)
const fire = (props: Dict, name: string, event: unknown): void => (props[name] as (e: unknown) => void)(event)

describe('connectDrawer：两颗按钮接 Action Control', () => {
  it('触发器 text md outline，关闭钮 icon sm ghost，静息不带 data-pressed', () => {
    const service = makeService({ defaultOpen: true })
    const trigger = api(service).getTriggerProps() as Dict
    expect(trigger).toMatchObject({
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'md',
      // 缺省中性描边（只有 Button 缺省品牌实心）
      'data-xh-action-variant': 'outline',
    })
    expect(trigger['data-pressed']).toBeUndefined()
    const close = api(service).getCloseTriggerProps() as Dict
    expect(close).toMatchObject({
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'data-xh-action-variant': 'ghost',
    })
    expect(close['data-pressed']).toBeUndefined()
  })
})

describe('drawerMachine 按压通道：与对话框共用一台机器，按住的是哪颗就只落在哪颗上', () => {
  it('触发器：keydown 在场、keyup 撤下；触屏按下在场、抬起撤下；失焦撤下', () => {
    const service = makeService()
    const trigger = (): Dict => api(service).getTriggerProps() as Dict
    fire(trigger(), 'onKeyDown', key(' '))
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onKeyUp', key(' '))
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onPointerDown', { pointerType: 'touch' })
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onPointerUp', {})
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onKeyDown', key('Enter'))
    fire(trigger(), 'onBlur', {})
    expect(trigger()['data-pressed']).toBeUndefined()
  })

  it('关闭钮：只有按住的那颗带 data-pressed；抽屉收起即松开，重开后关闭钮是干净的', () => {
    const service = makeService({ defaultOpen: true })
    const trigger = (): Dict => api(service).getTriggerProps() as Dict
    const close = (): Dict => api(service).getCloseTriggerProps() as Dict
    fire(close(), 'onKeyDown', key('Enter'))
    expect(close()['data-pressed']).toBe('')
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onKeyUp', key('Enter'))
    expect(close()['data-pressed']).toBe('')
    service.send({ type: 'CLOSE', src: 'close-trigger' })
    expect(service.state.get()).toBe('closed')
    expect(close()['data-pressed']).toBeUndefined()
    service.send({ type: 'OPEN' })
    expect(close()['data-pressed']).toBeUndefined()
  })
})

describe('drawer 只引用在场的标题与说明', () => {
  const content = (props: DrawerSchema['props']): Record<string, unknown> =>
    connectDrawer(makeService(props), normalizeProps).getContentProps() as Record<string, unknown>

  it('省略 parts 按都在场：content 引用 title 与 description 的 id', () => {
    const api = connectDrawer(makeService(), normalizeProps)
    const props = api.getContentProps() as Record<string, unknown>
    expect(props['aria-labelledby']).toBe((api.getTitleProps() as Record<string, unknown>).id)
    expect(props['aria-describedby']).toBe((api.getDescriptionProps() as Record<string, unknown>).id)
  })

  it('标题不在场时不写 aria-labelledby，说明不在场时不写 aria-describedby，两项各管各的', () => {
    expect(content({ parts: { title: false, description: true } })['aria-labelledby']).toBeUndefined()
    expect(content({ parts: { title: false, description: true } })['aria-describedby']).toBeTypeOf('string')
    expect(content({ parts: { title: true, description: false } })['aria-labelledby']).toBeTypeOf('string')
    expect(content({ parts: { title: true, description: false } })['aria-describedby']).toBeUndefined()
  })
})

describe('drawer 按在场的正文段与关闭钮标记面板', () => {
  const content = (props: DrawerSchema['props']): Record<string, unknown> =>
    connectDrawer(makeService(props), normalizeProps).getContentProps() as Record<string, unknown>

  it('省略 parts 按都在场：带 data-sectioned 与 data-closable', () => {
    expect(content({})).toMatchObject({ 'data-sectioned': '', 'data-closable': '' })
    // 只给了标题与说明的宿主同样按在场处理
    expect(content({ parts: { title: true, description: true } })).toMatchObject({ 'data-sectioned': '', 'data-closable': '' })
  })

  it('正文段与关闭钮不在场时各自撤掉标记，两项各管各的', () => {
    expect(content({ parts: { body: false, closeTrigger: true } })).toMatchObject({ 'data-sectioned': undefined, 'data-closable': '' })
    expect(content({ parts: { body: true, closeTrigger: false } })).toMatchObject({ 'data-sectioned': '', 'data-closable': undefined })
  })
})
