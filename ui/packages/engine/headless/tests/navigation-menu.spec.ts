// @vitest-environment jsdom
import type { ExitLease, PresenceHandle } from '@xihan-ui/core/presence'
import type { NavigationMenuSchema, NavigationMenuValueChangeDetails } from '../src/navigation-menu'
import { createRuntimeConfig, createService, DIAGNOSTIC_CODES, normalizeProps, onDiagnostic } from '@xihan-ui/core'
import { createPresence } from '@xihan-ui/core/presence'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
// 直接指向组件目录：包主入口的导出由接线一并补，测试不等它
import { connectNavigationMenu, NAVIGATION_MENU_CLOSE_DELAY, navigationMenuMachine } from '../src/navigation-menu'

type Props = NavigationMenuSchema['props']

const VALUES = ['products', 'docs', 'company'] as const

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()

/**
 * 最小 spread：与 WC 侧同一套翻译规则（on 之后全小写做事件名，其余落属性）。
 * 有它才跑得到真实事件流——纯比对 connect 的返回值只能验静态属性，
 * 「延时展开」「Escape 后焦点归还不会把面板重新弹出来」这类事实必须有活 DOM 才立得住。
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
    if (key === 'style' || raw === undefined || raw === null || raw === false) {
      el.removeAttribute(key)
      continue
    }
    el.setAttribute(key, raw === true ? '' : String(raw))
  }
}

/** 给入口钉一个排布位：jsdom 不排版，offset* 恒为 0。offset* 从列表的内衬边量起。 */
function stubOffset(el: HTMLElement, list: HTMLElement, box: { left: number, width: number, top?: number, height?: number }): void {
  const values = { offsetLeft: box.left, offsetTop: box.top ?? 0, offsetWidth: box.width, offsetHeight: box.height ?? 40, offsetParent: list }
  for (const [key, value] of Object.entries(values))
    Object.defineProperty(el, key, { configurable: true, value })
}

/** 指示条四个私有槽里的量测结果。 */
function slots(c: { api: () => { getIndicatorProps: () => unknown } }): Record<string, string> {
  return (c.api().getIndicatorProps() as Record<string, unknown>).style as Record<string, string>
}

/**
 * 一整套活 DOM：nav > ul > li*3 >（button + div[面板] > a）。
 * 面板就住在 trigger 隔壁的同一个 li 里——Tab 走得进去靠的正是这个位置关系。
 * layout 为 viewport 时面板改装进列表之后的共享外壳：nav > (ul > li*3 > button) + div[外壳] > div[面板]*3，
 * 每张面板两条链接
 */
function makeMenu(initial: Props = {}, disabled?: string, layout: 'inline' | 'viewport' = 'inline') {
  const runtime = createVanillaRuntime()
  const props = runtime.signal<Props>(initial)
  const service = createService(navigationMenuMachine, { props: () => props.get(), runtime })

  const root = document.createElement('nav')
  const list = document.createElement('ul')
  const triggers: HTMLButtonElement[] = []
  const contents: HTMLElement[] = []
  const links: HTMLAnchorElement[] = []
  const viewport = layout === 'viewport' ? document.createElement('div') : null
  for (const value of VALUES) {
    const item = document.createElement('li')
    const trigger = document.createElement('button')
    trigger.textContent = value
    const content = document.createElement('div')
    const link = document.createElement('a')
    link.href = `/${value}`
    content.appendChild(link)
    if (viewport) {
      const more = document.createElement('a')
      more.href = `/${value}/more`
      content.appendChild(more)
      item.append(trigger)
      viewport.appendChild(content)
    }
    else {
      item.append(trigger, content)
    }
    list.appendChild(item)
    triggers.push(trigger)
    contents.push(content)
    links.push(link)
  }
  const indicator = document.createElement('li')
  list.appendChild(indicator)
  root.appendChild(list)
  if (viewport)
    root.appendChild(viewport)
  const outside = document.createElement('button')
  document.body.append(root, outside)

  service.refs.set('getListEl', () => list)

  runtime.start()

  const wire = (): void => {
    const api = connectNavigationMenu(service, normalizeProps)
    spread(root, api.getRootProps() as Record<string, unknown>)
    spread(list, api.getListProps() as Record<string, unknown>)
    spread(indicator, api.getIndicatorProps() as Record<string, unknown>)
    triggers.forEach((el, i) => {
      spread(el, api.getTriggerProps({ value: VALUES[i]!, disabled: VALUES[i] === disabled }) as Record<string, unknown>)
    })
    contents.forEach((el, i) => {
      spread(el, api.getContentProps({ value: VALUES[i]! }) as Record<string, unknown>)
    })
    links.forEach((el, i) => {
      spread(el, api.getLinkProps({ value: `link-${VALUES[i]}` }) as Record<string, unknown>)
    })
    if (viewport)
      spread(viewport, api.getViewportProps() as Record<string, unknown>)
  }
  // 每次状态变化都重新接线，与适配器同构（属性与处理器都跟着最新状态走）
  runtime.subscribe(wire)
  wire()

  return {
    service,
    root,
    list,
    triggers,
    contents,
    links,
    indicator,
    outside,
    state: () => service.state.get(),
    value: () => service.context.get('value') ?? null,
    api: () => connectNavigationMenu(service, normalizeProps),
    hover: (index: number) => triggers[index]!.dispatchEvent(new Event('pointerenter')),
    leave: () => root.dispatchEvent(new Event('pointerleave')),
    enter: () => root.dispatchEvent(new Event('pointerenter')),
    /** 指针离开整个导航并等满缺省的收起延时 */
    leaveAndWait: () => {
      root.dispatchEvent(new Event('pointerleave'))
      vi.advanceTimersByTime(NAVIGATION_MENU_CLOSE_DELAY)
    },
    press: (el: HTMLElement, key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      el.dispatchEvent(event)
      return event
    },
    setProps: (next: Props) => props.set({ ...props.get(), ...next }),
    stop: () => {
      runtime.stop()
      root.remove()
      outside.remove()
    },
  }
}

/** 只装配行为层与 Presence 接线，供真实退场资源测试复用。 */
function makeLayerMenu() {
  const runtime = createVanillaRuntime()
  const props = runtime.signal<Props>({})
  const service = createService(navigationMenuMachine, { props: () => props.get(), runtime })
  const config = createRuntimeConfig()
  const list = document.createElement('ul')
  document.body.appendChild(list)
  service.refs.set('getListEl', () => list)
  service.refs.set('config', config)
  service.refs.set('registerLayer', () => config.layerRegistry.register({
    kind: 'inline',
    node: () => list,
    branches: () => [],
    isModal: () => false,
    surfaces: () => [],
  }))
  runtime.start()
  return {
    api: () => connectNavigationMenu(service, normalizeProps),
    config,
    list,
    connectPresence: (value: string, presence: PresenceHandle) =>
      service.send({ type: 'PRESENCE.SET', value, presence, connected: true }),
    disconnectPresence: (value: string, presence: PresenceHandle) =>
      service.send({ type: 'PRESENCE.SET', value, presence, connected: false }),
    exitPending: () => service.context.get('exitPending') ?? false,
    stop: () => {
      runtime.stop()
      list.remove()
    },
  }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('navigationMenu 悬停延时', () => {
  it('悬停 trigger 要等满 openDelay 才展开；缺省 200ms', () => {
    const c = makeMenu()
    c.hover(0)
    expect(c.state()).toBe('opening')
    expect(c.value()).toBeNull()
    vi.advanceTimersByTime(199)
    expect(c.value()).toBeNull()
    vi.advanceTimersByTime(1)
    expect(c.value()).toBe('products')
    expect(c.state()).toBe('idle')
  })

  // 横穿导航栏是一次连续的动作：每划过一个 trigger 就把秒表归零的话，
  // 慢慢划过去会一个面板都等不出来。
  it('等待期内划到隔壁 trigger：不重新计时，到点展开的是后来那一个', () => {
    const c = makeMenu()
    c.hover(0)
    vi.advanceTimersByTime(120)
    c.hover(1)
    expect(c.value()).toBeNull()
    // 从第一次悬停算起满 200ms 就该展开（重新计时的话这会儿还差 120ms）
    vi.advanceTimersByTime(80)
    expect(c.value()).toBe('docs')
  })

  it('等待期内指针离开整个导航：撤销等待，对外从未展开过（不发通知）', () => {
    const seen: NavigationMenuValueChangeDetails[] = []
    const c = makeMenu({ onValueChange: d => seen.push(d) })
    c.hover(0)
    c.leave()
    expect(c.state()).toBe('idle')
    vi.advanceTimersByTime(500)
    expect(c.value()).toBeNull()
    expect(seen).toEqual([])
  })

  it('已经展开着再悬停别处：当场换一项，不再等延时', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.hover(2)
    expect(c.value()).toBe('company')
    expect(c.state()).toBe('idle')
  })

  it('聚焦 trigger 与悬停同一条路：同样走延时', () => {
    const c = makeMenu({ openDelay: 50 })
    c.triggers[1]!.focus()
    expect(c.state()).toBe('opening')
    vi.advanceTimersByTime(50)
    expect(c.value()).toBe('docs')
  })
})

describe('navigationMenu 静默窗口', () => {
  it('收起后的窗口内再碰任意 trigger：直接展开，不再等延时', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.leaveAndWait()
    expect(c.state()).toBe('skipping')
    expect(c.value()).toBeNull()

    vi.advanceTimersByTime(200)
    c.hover(1)
    // 窗口内是"直接"，不是"再等 200ms"
    expect(c.value()).toBe('docs')
    expect(c.state()).toBe('idle')
  })

  it('窗口过期之后回到常规延时', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.leaveAndWait()
    vi.advanceTimersByTime(300)
    expect(c.state()).toBe('idle')

    c.hover(1)
    expect(c.value()).toBeNull()
    vi.advanceTimersByTime(199)
    expect(c.value()).toBeNull()
    vi.advanceTimersByTime(1)
    expect(c.value()).toBe('docs')
  })

  it('skipDelay 可调', () => {
    const c = makeMenu({ defaultValue: 'products', skipDelay: 1000 })
    c.leaveAndWait()
    vi.advanceTimersByTime(900)
    c.hover(1)
    expect(c.value()).toBe('docs')
  })
})

describe('navigationMenu 显式激活', () => {
  it('点未展开的 trigger 立即展开，不走延时', () => {
    const c = makeMenu()
    c.triggers[1]!.click()
    expect(c.value()).toBe('docs')
    expect(c.state()).toBe('idle')
  })

  it('enter 立即展开，并吞掉默认激活（否则合成的 click 会把它当场关掉）', () => {
    const c = makeMenu()
    const event = c.press(c.triggers[0]!, 'Enter')
    expect(event.defaultPrevented).toBe(true)
    expect(c.value()).toBe('products')
  })

  it('space 同理', () => {
    const c = makeMenu()
    const event = c.press(c.triggers[0]!, ' ')
    expect(event.defaultPrevented).toBe(true)
    expect(c.value()).toBe('products')
  })

  // 悬停弹出来之后顺手点一下（键盘上是 Tab 聚焦弹出后按 Enter），
  // 用户的意思是"我要用它"，当场收起就是把他刚够到的东西抽走。
  it('自动弹出来的那一项被点到：留着；再点一次才收起', () => {
    const c = makeMenu({ openDelay: 10 })
    c.hover(0)
    vi.advanceTimersByTime(10)
    expect(c.value()).toBe('products')

    c.triggers[0]!.click()
    expect(c.value()).toBe('products')

    c.triggers[0]!.click()
    expect(c.value()).toBeNull()
    expect(c.state()).toBe('skipping')
  })

  it('点开的那一项再点一次就收起（没有"自动"这层豁免）', () => {
    const c = makeMenu()
    c.triggers[0]!.click()
    c.triggers[0]!.click()
    expect(c.value()).toBeNull()
    expect(c.state()).toBe('skipping')
  })

  it('等待期内直接点：立即展开，不必等完剩下的延时', () => {
    const c = makeMenu()
    c.hover(0)
    vi.advanceTimersByTime(50)
    c.triggers[0]!.click()
    expect(c.value()).toBe('products')
    expect(c.state()).toBe('idle')
  })
})

describe('navigationMenu 收起', () => {
  it('指针离开整个导航：等满 closeDelay（缺省 300ms）才收起，等待期间面板一直开着', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.leave()
    expect(c.state()).toBe('closing')
    vi.advanceTimersByTime(299)
    expect(c.value()).toBe('products')
    vi.advanceTimersByTime(1)
    expect(c.value()).toBeNull()
    expect(c.state()).toBe('skipping')
  })

  // 面板与入口之间隔着一段空隙：指针从入口划向面板先离开导航，再从面板那头回来
  it('等待期间指针回到导航里（入口、面板或外壳）：撤销收起', () => {
    const seen: NavigationMenuValueChangeDetails[] = []
    const c = makeMenu({ defaultValue: 'products', onValueChange: d => seen.push(d) })
    c.leave()
    vi.advanceTimersByTime(150)
    c.enter()
    expect(c.state()).toBe('idle')
    vi.advanceTimersByTime(1000)
    expect(c.value()).toBe('products')
    expect(seen).toEqual([])
  })

  it('closeDelay 可调', () => {
    const c = makeMenu({ defaultValue: 'products', closeDelay: 50 })
    c.leave()
    vi.advanceTimersByTime(49)
    expect(c.value()).toBe('products')
    vi.advanceTimersByTime(1)
    expect(c.value()).toBeNull()
  })

  it('等待期间焦点进了别的入口：当场换到那一项，不再收起', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.leave()
    c.triggers[1]!.focus()
    expect(c.value()).toBe('docs')
    expect(c.state()).toBe('idle')
    vi.advanceTimersByTime(1000)
    expect(c.value()).toBe('docs')
  })

  it('等待期间按 Escape：当场收起，不等延时', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.leave()
    c.press(c.root, 'Escape')
    expect(c.value()).toBeNull()
    expect(c.state()).toBe('skipping')
  })

  it('都收着时指针离开是空操作：不进等待', () => {
    const c = makeMenu()
    c.leave()
    expect(c.state()).toBe('idle')
  })

  it('焦点还停在导航里时，鼠标扫出去不收起（那归 focusout 管）', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.links[0]!.focus()
    c.leave()
    vi.advanceTimersByTime(1000)
    expect(c.value()).toBe('products')
  })

  it('焦点真的离开整套导航才收起；面板内部换落点不算', () => {
    const second = document.createElement('a')
    second.href = '/more'
    const c = makeMenu({ defaultValue: 'products' })
    c.contents[0]!.appendChild(second)

    c.links[0]!.focus()
    second.focus()
    expect(c.value()).toBe('products')

    c.outside.focus()
    expect(c.value()).toBeNull()
  })

  it('面板里的链接被点：收起导航，但不拦跳转', () => {
    const c = makeMenu({ defaultValue: 'products' })
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    c.links[0]!.dispatchEvent(event)
    expect(c.value()).toBeNull()
    expect(event.defaultPrevented).toBe(false)
  })

  it('层 cleanup 抛错后仍能在下次展开时重新登记', () => {
    const runtime = createVanillaRuntime()
    const props = runtime.signal<Props>({})
    const service = createService(navigationMenuMachine, { props: () => props.get(), runtime })
    const config = createRuntimeConfig()
    const list = document.createElement('ul')
    document.body.appendChild(list)
    let registrations = 0
    let failNextCleanup = true

    service.refs.set('getListEl', () => list)
    service.refs.set('config', config)
    service.refs.set('registerLayer', () => {
      registrations += 1
      const registration = config.layerRegistry.register({
        kind: 'popover',
        node: () => list,
        branches: () => [],
        isModal: () => false,
        surfaces: () => [],
      })
      return {
        layer: registration.layer,
        dispose: () => {
          registration.dispose()
          if (failNextCleanup) {
            failNextCleanup = false
            throw new Error('layer cleanup failed')
          }
        },
      }
    })
    runtime.start()
    const presence = createPresence({ open: false, onRenderedChange: () => {} })
    service.send({ type: 'PRESENCE.SET', value: 'products', presence, connected: true })
    const api = () => connectNavigationMenu(service, normalizeProps)

    api().setValue('products')
    expect(registrations).toBe(1)
    expect(() => api().setValue(null)).toThrow('layer cleanup failed')
    expect(service.refs.get('layerDispose')).toBeNull()

    api().setValue('products')
    expect(registrations).toBe(2)

    runtime.stop()
    presence.dispose()
    list.remove()
  })

  it('从 A 切到 B 后只等待 B 的 Presence；关闭时 viewport 保留但立即退出交互树', () => {
    const h = makeLayerMenu()
    const presenceA = createPresence({ open: false, onRenderedChange: () => {} })
    const presenceB = createPresence({ open: false, onRenderedChange: () => {} })
    h.connectPresence('products', presenceA)
    h.connectPresence('docs', presenceB)

    h.api().setValue('products')
    presenceA.update(true)
    const original = h.config.layerRegistry.list()[0]
    expect(original).toBeDefined()

    let leaseA: ExitLease | null = null
    const offExitA = presenceA.onBeforeExit(() => {
      leaseA = presenceA.claimExit('navigation-menu A animation')
    })
    h.api().setValue('docs')
    presenceA.update(false)
    presenceB.update(true)
    expect(leaseA).not.toBeNull()
    expect(h.config.layerRegistry.list()).toEqual([original])

    let leaseB: ExitLease | null = null
    const offExitB = presenceB.onBeforeExit(() => {
      leaseB = presenceB.claimExit('navigation-menu B animation')
    })
    h.api().setValue(null)
    expect(h.exitPending()).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])

    const closingContent = h.api().getContentProps({ value: 'docs' }) as Record<string, unknown>
    expect(closingContent.hidden).toBe(true)
    expect(closingContent.inert).toBe(true)
    expect(closingContent['aria-hidden']).toBe(true)
    const closingViewport = h.api().getViewportProps() as Record<string, unknown>
    expect(closingViewport.hidden).toBeUndefined()
    expect(closingViewport.inert).toBe(true)
    expect(closingViewport['aria-hidden']).toBe(true)

    presenceB.update(false)
    expect(leaseB).not.toBeNull()
    leaseA!.done()
    expect(h.config.layerRegistry.list()).toEqual([original])
    expect(h.exitPending()).toBe(true)

    leaseB!.done()
    expect(h.config.layerRegistry.list()).toHaveLength(0)
    expect(h.exitPending()).toBe(false)
    expect((h.api().getViewportProps() as Record<string, unknown>).hidden).toBe(true)

    offExitA()
    offExitB()
    presenceA.dispose()
    presenceB.dispose()
    h.stop()
  })

  it('退场中重开沿用原 Layer，并撤销旧退出等待', () => {
    const h = makeLayerMenu()
    const presence = createPresence({ open: false, onRenderedChange: () => {} })
    h.connectPresence('products', presence)
    h.api().setValue('products')
    presence.update(true)
    const original = h.config.layerRegistry.list()[0]

    let lease: ExitLease | null = null
    const offBeforeExit = presence.onBeforeExit(() => {
      lease = presence.claimExit('navigation-menu animation')
    })
    h.api().setValue(null)
    presence.update(false)
    expect(h.exitPending()).toBe(true)

    h.api().setValue('products')
    presence.update(true)
    expect(lease!.settled).toBe(true)
    expect(h.exitPending()).toBe(false)
    expect(h.config.layerRegistry.list()).toEqual([original])

    offBeforeExit()
    presence.dispose()
    h.stop()
  })

  describe('面板里还压着开在它里面的层', () => {
    /** 展开面板，再在面板里登记一层（面板里一颗带提示的按钮），随后收起面板、退场由租约押住。 */
    function closingWithNested() {
      const h = makeLayerMenu()
      const presence = createPresence({ open: false, onRenderedChange: () => {} })
      h.connectPresence('products', presence)
      h.api().setValue('products')
      presence.update(true)
      const panel = h.config.layerRegistry.list()[0]!
      const trigger = document.createElement('button')
      h.list.append(trigger)
      const tip = h.config.layerRegistry.register({
        kind: 'inline',
        node: () => null,
        branches: () => [trigger],
        isModal: () => false,
        surfaces: () => [],
      })
      const disorder: unknown[] = []
      const offDiagnostic = onDiagnostic((record) => {
        if (record.code === DIAGNOSTIC_CODES.layerDisposeNotTop)
          disorder.push(record.detail)
      })
      let lease: ExitLease | null = null
      const offBeforeExit = presence.onBeforeExit(() => {
        lease = presence.claimExit('navigation-menu animation')
      })
      h.api().setValue(null)
      presence.update(false)
      return {
        h,
        presence,
        panel,
        tip,
        disorder,
        finishExit: () => lease!.done(),
        stop: () => {
          offBeforeExit()
          offDiagnostic()
          presence.dispose()
          h.stop()
        },
      }
    }

    it('面板的退场播完：视口这就收起，层留到里面那层退栈再释放，不报乱序', async () => {
      const f = closingWithNested()
      const { layerRegistry } = f.h.config
      expect(layerRegistry.list()).toEqual([f.panel, f.tip.layer])
      expect(f.h.exitPending()).toBe(true)

      f.finishExit()
      expect(f.h.exitPending()).toBe(false)
      expect((f.h.api().getViewportProps() as Record<string, unknown>).hidden).toBe(true)
      expect(layerRegistry.list()).toEqual([f.panel, f.tip.layer])

      // 通知期间不能改栈：面板的层在通知之后的微任务里释放
      f.tip.dispose()
      expect(layerRegistry.list()).toEqual([f.panel])
      await Promise.resolve()
      expect(layerRegistry.list()).toEqual([])
      expect(f.disorder).toEqual([])
      f.stop()
    })

    it('等的期间重开：沿用原层，里面那层退栈后也不再释放它', async () => {
      const f = closingWithNested()
      const { layerRegistry } = f.h.config
      f.finishExit()

      f.h.api().setValue('products')
      f.presence.update(true)
      f.tip.dispose()
      await Promise.resolve()

      expect(layerRegistry.list()).toEqual([f.panel])
      expect(f.disorder).toEqual([])
      f.stop()
      expect(layerRegistry.list()).toEqual([])
    })

    it('正在退场的面板卸载：不再等视觉回调，仍等里面那层退栈', async () => {
      const f = closingWithNested()
      const { layerRegistry } = f.h.config

      f.h.disconnectPresence('products', f.presence)
      expect(f.h.exitPending()).toBe(false)
      expect(layerRegistry.list()).toEqual([f.panel, f.tip.layer])

      f.tip.dispose()
      await Promise.resolve()
      expect(layerRegistry.list()).toEqual([])
      expect(f.disorder).toEqual([])
      f.stop()
    })

    it('等的期间机器停止：层立即释放，不留到里面那层走', () => {
      const f = closingWithNested()
      const { layerRegistry } = f.h.config
      f.finishExit()

      f.stop()

      expect(layerRegistry.list()).toEqual([f.tip.layer])
      f.tip.dispose()
    })
  })

  it('首帧尚未登记 Presence 仍入层；明确卸载后不重建，重新连接后恢复', () => {
    const h = makeLayerMenu()
    h.api().setValue('products')
    expect(h.config.layerRegistry.list()).toHaveLength(1)

    const presence = createPresence({ open: true, onRenderedChange: () => {} })
    h.connectPresence('products', presence)
    expect(h.config.layerRegistry.list()).toHaveLength(1)

    h.disconnectPresence('products', presence)
    expect(h.config.layerRegistry.list()).toHaveLength(0)
    expect(h.exitPending()).toBe(false)

    h.connectPresence('products', presence)
    expect(h.config.layerRegistry.list()).toHaveLength(1)

    presence.dispose()
    h.stop()
  })

  it('旧句柄迟到注销不删新句柄；精确卸载 closing content 立即释放资源', () => {
    const h = makeLayerMenu()
    const stale = createPresence({ open: false, onRenderedChange: () => {} })
    const current = createPresence({ open: false, onRenderedChange: () => {} })
    h.connectPresence('products', stale)
    h.connectPresence('products', current)
    h.disconnectPresence('products', stale)

    h.api().setValue('products')
    current.update(true)
    const original = h.config.layerRegistry.list()[0]
    let lease: ExitLease | null = null
    const offBeforeExit = current.onBeforeExit(() => {
      lease = current.claimExit('navigation-menu replacement animation')
    })
    h.api().setValue(null)
    current.update(false)
    expect(lease).not.toBeNull()
    expect(h.exitPending()).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])

    h.disconnectPresence('products', stale)
    expect(h.config.layerRegistry.list()).toEqual([original])
    h.disconnectPresence('products', current)
    expect(h.config.layerRegistry.list()).toHaveLength(0)
    expect(h.exitPending()).toBe(false)

    offBeforeExit()
    lease!.cancel()
    stale.dispose()
    current.dispose()
    h.stop()
  })
})

describe('navigationMenu Escape', () => {
  it('收起并把焦点归还对应 trigger', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.links[0]!.focus()
    c.press(c.links[0]!, 'Escape')
    expect(c.value()).toBeNull()
    expect(document.activeElement).toBe(c.triggers[0])
  })

  // 光看终态测不出东西：静默窗口若认了这次聚焦，面板会被当场重新弹出来，
  // 用户按 Escape 等于什么都没发生。
  it('归还焦点不会把刚收起的面板重新弹出来', () => {
    const c = makeMenu({ defaultValue: 'products' })
    c.links[0]!.focus()
    c.press(c.links[0]!, 'Escape')
    expect(c.value()).toBeNull()
    // 静默窗口整段走完，中途不许有人偷偷把它打开
    vi.advanceTimersByTime(300)
    expect(c.value()).toBeNull()
    expect(c.state()).toBe('idle')
  })

  it('都收起时 Escape 不拦事件：放行给外层（对话框、抽屉）', () => {
    const c = makeMenu()
    const seen: string[] = []
    document.body.addEventListener('keydown', () => seen.push('body'), { once: true })
    c.press(c.triggers[0]!, 'Escape')
    expect(seen).toEqual(['body'])
  })
})

describe('navigationMenu 共享外壳里的 Tab 顺序', () => {
  // 外壳在文档序里排在整条列表之后：照文档序走，Tab 会越过展开的面板去下一个入口
  const tab = (c: ReturnType<typeof makeMenu>, shift = false) =>
    c.press(document.activeElement as HTMLElement, 'Tab', { shiftKey: shift })
  const panelLinks = (c: ReturnType<typeof makeMenu>, index: number) =>
    [...c.contents[index]!.querySelectorAll<HTMLAnchorElement>('a')]

  it('tab 从展开的入口走进它的面板，走完面板到下一个入口', () => {
    const c = makeMenu({ defaultValue: 'products' }, undefined, 'viewport')
    const [first, last] = panelLinks(c, 0)
    c.triggers[0]!.focus()
    expect(tab(c).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
    expect(tab(c).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)
    expect(tab(c).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(c.triggers[1])
  })

  it('shift+Tab 反过来：从下一个入口回到面板末尾，从面板开头回到入口', () => {
    const c = makeMenu({ defaultValue: 'products' }, undefined, 'viewport')
    const [first, last] = panelLinks(c, 0)
    c.triggers[0]!.focus()
    tab(c)
    tab(c)
    expect(document.activeElement).toBe(last)
    expect(tab(c, true).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
    expect(tab(c, true).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(c.triggers[0])
  })

  it('从面板之后的入口按 Shift+Tab：先回到面板的最后一条', () => {
    const c = makeMenu({ defaultValue: 'products' }, 'docs', 'viewport')
    // 禁用的入口照样可聚焦，聚焦它不会换张
    c.triggers[1]!.focus()
    expect(c.value()).toBe('products')
    expect(tab(c, true).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(panelLinks(c, 0)[1])
  })

  it('走出导航的那一下不拦：焦点先落到文档序的末端，交给浏览器接着走', () => {
    const c = makeMenu({ defaultValue: 'docs' }, 'company', 'viewport')
    c.triggers[2]!.focus()
    expect(c.value()).toBe('docs')
    expect(tab(c).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(panelLinks(c, 1)[1])
  })

  it('面板走到末尾、入口已是最后一项：不拦，浏览器照文档序走出导航', () => {
    const c = makeMenu({ defaultValue: 'company' }, undefined, 'viewport')
    const last = panelLinks(c, 2)[1]!
    last.focus()
    expect(tab(c).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(last)
  })

  it('收着的面板不插进来；面板就在入口隔壁时不插手', () => {
    const shared = makeMenu({}, undefined, 'viewport')
    shared.triggers[0]!.focus()
    expect(tab(shared).defaultPrevented).toBe(false)
    shared.stop()

    const inline = makeMenu({ defaultValue: 'products' })
    inline.triggers[0]!.focus()
    expect(tab(inline).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(inline.triggers[0])
  })

  it('带修饰键的 Tab 不归导航管', () => {
    const c = makeMenu({ defaultValue: 'products' }, undefined, 'viewport')
    c.triggers[0]!.focus()
    expect(c.press(c.triggers[0]!, 'Tab', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(c.triggers[0])
  })
})

describe('navigationMenu 键盘导航', () => {
  it('横排：ArrowRight/ArrowLeft 在 trigger 之间走，尽头回绕', () => {
    const c = makeMenu()
    c.triggers[0]!.focus()
    c.press(c.triggers[0]!, 'ArrowRight')
    expect(document.activeElement).toBe(c.triggers[1])
    c.press(c.triggers[1]!, 'ArrowLeft')
    expect(document.activeElement).toBe(c.triggers[0])
    c.press(c.triggers[0]!, 'ArrowLeft')
    expect(document.activeElement).toBe(c.triggers[2])
  })

  it('home/End 跳到首尾 trigger', () => {
    const c = makeMenu()
    c.triggers[1]!.focus()
    c.press(c.triggers[1]!, 'End')
    expect(document.activeElement).toBe(c.triggers[2])
    c.press(c.triggers[2]!, 'Home')
    expect(document.activeElement).toBe(c.triggers[0])
  })

  it('横排里的上下键不归导航管：不拦事件，焦点也不动', () => {
    const c = makeMenu()
    c.triggers[0]!.focus()
    const event = c.press(c.triggers[0]!, 'ArrowDown')
    expect(event.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(c.triggers[0])
  })

  it('orientation=vertical：换成上下键走，左右键让开', () => {
    const c = makeMenu({ orientation: 'vertical' })
    c.triggers[0]!.focus()
    c.press(c.triggers[0]!, 'ArrowDown')
    expect(document.activeElement).toBe(c.triggers[1])
    c.press(c.triggers[1]!, 'ArrowRight')
    expect(document.activeElement).toBe(c.triggers[1])
  })

  it('dir=rtl：水平轴镜像，ArrowRight 走上一个', () => {
    const c = makeMenu({ dir: 'rtl' })
    c.triggers[1]!.focus()
    c.press(c.triggers[1]!, 'ArrowRight')
    expect(document.activeElement).toBe(c.triggers[0])
  })

  it('loop=false：走到尽头就停住', () => {
    const c = makeMenu({ loop: false })
    c.triggers[0]!.focus()
    c.press(c.triggers[0]!, 'ArrowLeft')
    expect(document.activeElement).toBe(c.triggers[0])
  })
})

describe('navigationMenu 禁用条目', () => {
  it('用 aria-disabled 而非原生 disabled：仍可聚焦，方向键把它跳过去', () => {
    const c = makeMenu({}, 'docs')
    const trigger = c.api().getTriggerProps({ value: 'docs', disabled: true }) as Record<string, unknown>
    expect(trigger['aria-disabled']).toBe('true')
    expect(trigger.disabled).toBeUndefined()
    expect(trigger['data-disabled']).toBe('')

    c.triggers[0]!.focus()
    c.press(c.triggers[0]!, 'ArrowRight')
    expect(document.activeElement).toBe(c.triggers[2])
  })

  it('禁用的那一项悬停与点击都不展开', () => {
    const c = makeMenu({ openDelay: 10 }, 'docs')
    c.hover(1)
    vi.advanceTimersByTime(50)
    expect(c.value()).toBeNull()
    c.triggers[1]!.click()
    expect(c.value()).toBeNull()
  })
})

describe('connectNavigationMenu 输出', () => {
  it('收起态：面板常挂带 hidden，trigger 的 aria 显式为 false', () => {
    const c = makeMenu()
    const api = c.api()
    const trigger = api.getTriggerProps({ value: 'docs' }) as Record<string, unknown>
    const content = api.getContentProps({ value: 'docs' }) as Record<string, unknown>

    expect(trigger['data-scope']).toBe('navigation-menu')
    expect(trigger.type).toBe('button')
    expect(trigger['aria-expanded']).toBe('false')
    expect(trigger['aria-controls']).toBe(content.id)
    expect(trigger['aria-disabled']).toBe('false')
    expect(trigger['data-state']).toBe('closed')
    // 不做 roving tabindex：每个 trigger 都留在 Tab 序列里，面板才 Tab 得进去
    expect(trigger.tabindex).toBeUndefined()
    // 入口归 Collection Item 展开路径 / 打开中：投影 nav 语境；收着的入口不在路径上
    expect(trigger).toMatchObject({ 'data-xh-collection-item': '', 'data-xh-collection-size': 'md', 'data-xh-collection-context': 'nav' })
    expect(trigger['data-in-path']).toBeUndefined()

    expect(content.role).toBe('group')
    expect(content['aria-labelledby']).toBe(trigger.id)
    expect(content.hidden).toBe(true)
    expect(content['data-state']).toBe('closed')
  })

  it('展开态：对应面板去掉 hidden，其余仍收着', () => {
    const c = makeMenu({ defaultValue: 'docs' })
    const api = c.api()
    expect(api.open).toBe(true)
    expect(api.isOpen('docs')).toBe(true)
    expect((api.getTriggerProps({ value: 'docs' }) as Record<string, unknown>)['aria-expanded']).toBe('true')
    // 展开着的那一张投影 data-in-path，家族按它给与 hover 同档的中性面；其余不投
    expect((api.getTriggerProps({ value: 'docs' }) as Record<string, unknown>)['data-in-path']).toBe('')
    expect((api.getTriggerProps({ value: 'products' }) as Record<string, unknown>)['data-in-path']).toBeUndefined()
    expect((api.getContentProps({ value: 'docs' }) as Record<string, unknown>).hidden).toBeUndefined()
    expect((api.getContentProps({ value: 'products' }) as Record<string, unknown>).hidden).toBe(true)
    expect((api.getRootProps() as Record<string, unknown>)['data-state']).toBe('open')
    expect((api.getViewportProps() as Record<string, unknown>).hidden).toBeUndefined()
  })

  it('root 是带名字的 nav 地标；dir 只在作者给了才写', () => {
    const bare = makeMenu().api().getRootProps() as Record<string, unknown>
    expect(bare['aria-label']).toBe('Main navigation')
    expect(bare.dir).toBeUndefined()

    const named = makeMenu({ dir: 'rtl', translations: { root: '站点导航' } }).api()
    const root = named.getRootProps() as Record<string, unknown>
    expect(root['aria-label']).toBe('站点导航')
    expect(root.dir).toBe('rtl')
  })

  it('链接：当前页那条报 aria-current=page，其余省略', () => {
    const api = makeMenu().api()
    expect((api.getLinkProps({ value: 'l', current: true }) as Record<string, unknown>)['aria-current']).toBe('page')
    expect((api.getLinkProps({ value: 'l' }) as Record<string, unknown>)['aria-current']).toBeUndefined()
  })

  it('链接投影 Collection Item 的 nav 语境与尺寸档，不报 aria-selected', () => {
    const link = makeMenu({ size: 'sm' }).api().getLinkProps({ value: 'l', current: true }) as Record<string, unknown>
    expect(link).toMatchObject({ 'data-xh-collection-item': '', 'data-xh-collection-size': 'sm', 'data-xh-collection-context': 'nav', 'data-current': '' })
    expect(link['aria-selected']).toBeUndefined()
    expect((makeMenu().api().getLinkProps({ value: 'l' }) as Record<string, unknown>)['data-xh-collection-size']).toBe('md')
  })

  it('指示条：装饰、随展开项显隐，量测铺成四个私有槽', () => {
    const c = makeMenu({ defaultValue: 'docs' })
    stubOffset(c.triggers[1]!, c.list, { left: 120, width: 80 })
    // 值没变时不会自己重量；走一趟同一条路把量测顶起来
    c.api().setValue('products')
    c.api().setValue('docs')

    const indicator = c.api().getIndicatorProps() as Record<string, unknown>
    expect(indicator['aria-hidden']).toBe(true)
    expect(indicator['data-value']).toBe('docs')
    expect(indicator.hidden).toBeUndefined()
    // 交叉轴的贴边与粗细归样式层，皮肤按排布只取主轴那两支
    expect(indicator.style).toEqual({
      '--xh-_navigation-menu-indicator-x': '120px',
      '--xh-_navigation-menu-indicator-y': '0px',
      '--xh-_navigation-menu-indicator-w': '80px',
      '--xh-_navigation-menu-indicator-h': '40px',
      // 拉伸比：只有液态档下两沿走弹簧时才大于 0，标准档恒为 0
      '--xh-_navigation-menu-indicator-stretch': '0',
    })
  })

  // 展开项没变就没人去重量，指示条会一直停在旧坐标上——而导航栏换行、
  // 字体加载完都会让它脚下的那个 trigger 挪窝。
  it('窗口尺寸变了重量一次：展开项没动，位置照样跟着走', () => {
    const c = makeMenu({ defaultValue: 'docs' })
    stubOffset(c.triggers[1]!, c.list, { left: 120, width: 80 })
    window.dispatchEvent(new Event('resize'))
    expect(slots(c)['--xh-_navigation-menu-indicator-x']).toBe('120px')
    expect(slots(c)['--xh-_navigation-menu-indicator-w']).toBe('80px')

    stubOffset(c.triggers[1]!, c.list, { left: 60, width: 40 })
    window.dispatchEvent(new Event('resize'))
    expect(slots(c)['--xh-_navigation-menu-indicator-x']).toBe('60px')
    expect(slots(c)['--xh-_navigation-menu-indicator-w']).toBe('40px')
  })

  it('停机即断开尺寸监听：监听器不该留在窗口上', () => {
    const removed = vi.spyOn(window, 'removeEventListener')
    const c = makeMenu()
    c.stop()
    expect(removed.mock.calls.map(call => call[0])).toContain('resize')
    removed.mockRestore()
  })

  it('都收起时指示条与 viewport 一起收起', () => {
    const c = makeMenu()
    expect((c.api().getIndicatorProps() as Record<string, unknown>).hidden).toBe(true)
    expect((c.api().getViewportProps() as Record<string, unknown>).hidden).toBe(true)
  })
})

describe('navigationMenu 受控 value', () => {
  it('受控时用户事件只发意图、不自改；宿主写回后才展开', () => {
    const seen: NavigationMenuValueChangeDetails[] = []
    const c = makeMenu({ value: null, onValueChange: d => seen.push(d) })
    c.triggers[1]!.click()
    expect(c.value()).toBeNull()
    expect(seen).toEqual([{ value: 'docs' }])

    c.setProps({ value: 'docs' })
    expect(c.value()).toBe('docs')
  })

  // 真实浏览器里按下按钮先给它焦点、再派 click，所以"点一下"到达机器的是
  // TRIGGER.FOCUS + TRIGGER.TOGGLE 两拍。受控时宿主还没把新值写回来，
  // 若拿 value 去认领"刚自动展开的是哪一项"就会认错，第二拍被当成又一次换项——
  // 一次点击对外发两条一模一样的意图。
  it('受控且已展开着，聚焦紧接着点同一个 trigger：只发一条意图', () => {
    const seen: NavigationMenuValueChangeDetails[] = []
    const c = makeMenu({ value: 'products', onValueChange: d => seen.push(d) })
    c.triggers[1]!.focus()
    c.triggers[1]!.click()
    expect(seen).toEqual([{ value: 'docs' }])
    // 宿主没写回，DOM 就还停在旧项上
    expect(c.value()).toBe('products')
  })

  // 宿主收下意图但拒绝写回时，用户再点一次得能把同一个意图重新递出去，
  // 不能因为上一次"自动展开"的记录还挂着就永远吞掉。
  it('受控且宿主不写回：再点一次照样把意图递出去', () => {
    const seen: NavigationMenuValueChangeDetails[] = []
    const c = makeMenu({ value: 'products', onValueChange: d => seen.push(d) })
    c.triggers[1]!.focus()
    c.triggers[1]!.click()
    // 焦点已经在这个 trigger 上，第二下点击不会再派 focus
    c.triggers[1]!.click()
    expect(seen).toEqual([{ value: 'docs' }, { value: 'docs' }])
  })

  it('受控展开着时悬停别处：直接发换项意图，不走延时', () => {
    const seen: NavigationMenuValueChangeDetails[] = []
    const c = makeMenu({ value: 'products', onValueChange: d => seen.push(d) })
    c.hover(2)
    expect(seen).toEqual([{ value: 'company' }])
    expect(c.state()).toBe('idle')
  })

  it('setValue 双向驱动', () => {
    const c = makeMenu()
    c.api().setValue('company')
    expect(c.value()).toBe('company')
    c.api().setValue(null)
    expect(c.value()).toBeNull()
  })

  it('换张：旧的一张当场撤下（data-instant），新的一张原地淡入（data-switching）；首开与末收照常进退场', () => {
    const c = makeMenu()
    const content = (i: number): Record<string, unknown> => c.api().getContentProps({ value: VALUES[i]! }) as Record<string, unknown>
    const instant = (i: number): unknown => content(i)['data-instant']
    c.api().setValue('products')
    expect(instant(0), '首开照常进场').toBeUndefined()
    c.api().setValue('docs')
    expect(instant(0), '旧的一张当场撤下').toBe('')
    expect([instant(1), content(1)['data-switching']], '新的一张原地淡入').toEqual([undefined, ''])
    c.api().setValue(null)
    expect(instant(1), '末收照常退场').toBeUndefined()
    c.api().setValue('company')
    expect(instant(2), '再首开照常进场').toBeUndefined()
  })

  it('挂载即展开：外壳与那一张直接呈现，换张不撤外壳的标记，全部收起才撤', () => {
    const c = makeMenu({ defaultValue: 'products' })
    const viewport = (): unknown => (c.api().getViewportProps() as Record<string, unknown>)['data-instant']
    expect(viewport()).toBe('')
    c.api().setValue('docs')
    // 外壳一直开着：撤了标记等于把外壳的弹出补播一遍
    expect(viewport()).toBe('')
    c.api().setValue(null)
    expect(viewport()).toBeUndefined()
    c.api().setValue('products')
    expect(viewport(), '收起之后再展开，外壳照常弹出').toBeUndefined()
  })

  it('程序化改写会把正在跑的展开等待一并撤掉', () => {
    const c = makeMenu()
    c.hover(0)
    expect(c.state()).toBe('opening')
    c.api().setValue('company')
    expect(c.state()).toBe('idle')
    vi.advanceTimersByTime(500)
    // 计时器若没被撤掉，这里会被 pending 的 products 顶掉
    expect(c.value()).toBe('company')
  })
})

describe('navigationMenu 按压通道：Space / Enter 与触屏按住投影 data-pressed，入口与面板链接按 value 分开记', () => {
  const keyUp = (el: HTMLElement, key: string): void => {
    el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }))
  }
  const touch = (el: HTMLElement, type: 'pointerdown' | 'pointerup' | 'pointercancel'): void => {
    el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true, cancelable: true, button: 0 }))
  }
  const pressed = (el: HTMLElement): boolean => el.hasAttribute('data-pressed')

  it('入口：keydown 在场且开合语义照旧、keyup 撤下；失焦撤下；触屏按下 / 取消 / 抬起；鼠标不走这一路；另一入口的 keyup 不串', () => {
    const c = makeMenu()
    const t0 = c.triggers[0]!
    expect(pressed(t0)).toBe(false)
    c.press(t0, ' ')
    expect(pressed(t0)).toBe(true)
    expect(c.value()).toBe('products')
    keyUp(c.triggers[1]!, ' ')
    expect(pressed(t0)).toBe(true)
    keyUp(t0, ' ')
    expect(pressed(t0)).toBe(false)
    // 再按一下收起：入口仍在场，按压面随 keyup 撤下而不是随 value 变化撤下
    c.press(t0, 'Enter')
    expect(pressed(t0)).toBe(true)
    expect(c.value()).toBeNull()
    t0.dispatchEvent(new FocusEvent('blur'))
    expect(pressed(t0)).toBe(false)
    touch(t0, 'pointerdown')
    expect(pressed(t0)).toBe(true)
    touch(t0, 'pointercancel')
    expect(pressed(t0)).toBe(false)
    touch(t0, 'pointerdown')
    touch(t0, 'pointerup')
    expect(pressed(t0)).toBe(false)
    t0.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true, cancelable: true, button: 0 }))
    expect(pressed(t0)).toBe(false)
  })

  it('面板链接：按住投影，与同一张面板的入口分开认；激活后面板收起，链接藏进 inert 的面板里不会再来 keyup，由机器随 value 变化撤下', () => {
    const c = makeMenu({ defaultValue: 'docs' })
    const link = c.links[1]!
    c.press(link, ' ')
    expect(pressed(link)).toBe(true)
    expect(pressed(c.triggers[1]!)).toBe(false)
    keyUp(link, ' ')
    expect(pressed(link)).toBe(false)
    touch(link, 'pointerdown')
    expect(pressed(link)).toBe(true)
    touch(link, 'pointerup')
    expect(pressed(link)).toBe(false)
    c.press(link, 'Enter')
    expect(pressed(link)).toBe(true)
    // 原生激活合成的 click 收起导航
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(c.value()).toBeNull()
    expect(pressed(link)).toBe(false)
  })

  it('不进：禁用入口不进；整套导航禁用时入口与链接都不进；按住途中转入禁用由机器收', () => {
    const c = makeMenu({}, 'docs')
    c.press(c.triggers[1]!, ' ')
    touch(c.triggers[1]!, 'pointerdown')
    expect(pressed(c.triggers[1]!)).toBe(false)
    const d = makeMenu({ disabled: true, defaultValue: 'products' })
    c.press(d.triggers[0]!, ' ')
    touch(d.links[0]!, 'pointerdown')
    expect(pressed(d.triggers[0]!)).toBe(false)
    expect(pressed(d.links[0]!)).toBe(false)
    const e = makeMenu()
    e.press(e.triggers[2]!, 'Enter')
    expect(pressed(e.triggers[2]!)).toBe(true)
    e.setProps({ disabled: true })
    expect(pressed(e.triggers[2]!)).toBe(false)
  })
})
