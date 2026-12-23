// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GHOST_ATTR, glideBy, glideFrom, INSTANT_ATTR, STAGGER_INDEX_PROPERTY, trackListMotion, trackReorder } from '../src/behavior/arrival'

let stops: Array<() => void> = []

/** 读排布位时回调：数读写交错的用例挂上，其余用例不管。 */
let onLayoutRead = (): void => {}

afterEach(() => {
  stops.forEach(stop => stop())
  stops = []
  onLayoutRead = () => {}
  vi.restoreAllMocks()
  delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations
  document.body.innerHTML = ''
})

/** jsdom 不排版：给条目钉一个排布位，offsetParent 指向容器。 */
function place(el: HTMLElement, container: HTMLElement, top: number): void {
  let slot = top
  Object.defineProperty(el, 'offsetParent', { configurable: true, get: () => (el.isConnected ? container : null) })
  Object.defineProperty(el, 'offsetLeft', { configurable: true, get: () => 0 })
  Object.defineProperty(el, 'offsetTop', {
    configurable: true,
    get: () => {
      onLayoutRead()
      return slot
    },
  })
  Object.defineProperty(el, 'offsetWidth', { configurable: true, get: () => 120 })
  Object.defineProperty(el, 'offsetHeight', { configurable: true, get: () => 32 })
  ;(el as HTMLElement & { moveTo: (next: number) => void }).moveTo = (next: number) => {
    slot = next
  }
}

function item(id: string): HTMLElement {
  const el = document.createElement('div')
  el.dataset.part = 'item'
  el.id = id
  const input = document.createElement('input')
  input.name = `rows.${id}`
  input.id = `${id}-input`
  el.append(input)
  el.setAttribute('data-xh-part', 'item')
  return el
}

function list(count: number): HTMLElement {
  const container = document.createElement('div')
  document.body.append(container)
  for (let i = 0; i < count; i++) {
    const el = item(`old-${i}`)
    container.append(el)
    place(el, container, i * 40)
  }
  return container
}

function track(container: Element): void {
  stops.push(trackListMotion(container, { item: '[data-part="item"]' }))
}

/** MutationObserver 的回调排在微任务里。 */
async function flush(): Promise<void> {
  await Promise.resolve()
}

/** 让离场节点身上有一段在播的退场动画，返回结束它的函数。 */
function stubExitAnimation(): () => void {
  let end = (): void => {}
  const finished = new Promise<void>((resolve) => {
    end = resolve
  })
  const animation = {
    animationName: 'xh-fade-out',
    playState: 'running',
    finished,
    effect: { getComputedTiming: () => ({ endTime: 120 }) },
  }
  const original = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element, pseudo?: string | null) => {
    const style = original(el, pseudo)
    if ((el as HTMLElement).dataset?.state !== 'closed')
      return style
    return new Proxy(style, {
      get(target, key) {
        if (key === 'animationName')
          return 'xh-fade-out'
        // jsdom 的 CSSStyleDeclaration 方法会核对 this，经代理调用时要绑回原对象
        const value = Reflect.get(target, key)
        return typeof value === 'function' ? value.bind(target) : value
      },
    })
  })
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
    configurable: true,
    value(this: HTMLElement) {
      return this.dataset.state === 'closed' ? [animation] : []
    },
  })
  return () => {
    animation.playState = 'finished'
    end()
  }
}

describe('到达', () => {
  it('开始时已在的条目属于首帧，之后同一批新到的按到达顺序排号', async () => {
    const container = list(2)
    track(container)
    expect([...container.children].every(el => el.hasAttribute(INSTANT_ATTR))).toBe(true)

    const a = item('a')
    const b = item('b')
    container.append(a, b)
    await flush()
    expect(a.style.getPropertyValue(STAGGER_INDEX_PROPERTY)).toBe('0')
    expect(b.style.getPropertyValue(STAGGER_INDEX_PROPERTY)).toBe('1')
  })

  it('同一批里被挪了位置的已知条目是换位，不算到达', async () => {
    const container = list(3)
    track(container)
    const first = container.children[0] as HTMLElement
    container.append(first)
    await flush()
    expect(first.isConnected).toBe(true)
    expect(first.hasAttribute(INSTANT_ATTR)).toBe(true)
    expect(first.style.getPropertyValue(STAGGER_INDEX_PROPERTY)).toBe('')
    expect(container.querySelectorAll('[data-state="closed"]')).toHaveLength(0)
  })
})

describe('离场', () => {
  it('删掉的条目在原处留一个退场态的替身：摘掉 id、表单名与部件声明，不可交互，表单值照旧', async () => {
    const container = list(3)
    track(container)
    const end = stubExitAnimation()
    const gone = container.children[1] as HTMLElement
    gone.querySelector('input')!.value = '正在填的字'
    gone.remove()
    await flush()

    // 原节点仍归宿主处置，放回去的是替身
    expect(gone.isConnected).toBe(false)
    const ghost = container.querySelector<HTMLElement>('[data-state="closed"]')!
    expect(ghost).not.toBeNull()
    expect(ghost).not.toBe(gone)
    expect(ghost.nextElementSibling?.id).toBe('old-2')
    expect(ghost.dataset.part).toBe('item')
    expect(ghost.hasAttribute('inert')).toBe(true)
    expect(ghost.getAttribute('aria-hidden')).toBe('true')
    expect(ghost.hasAttribute(INSTANT_ATTR)).toBe(false)
    expect(ghost.hasAttribute(GHOST_ATTR)).toBe(true)
    expect(ghost.id).toBe('')
    expect(ghost.hasAttribute('data-xh-part')).toBe(false)
    const input = ghost.querySelector('input')!
    expect(input.id).toBe('')
    expect(input.hasAttribute('name')).toBe(false)
    expect(input.value).toBe('正在填的字')
    expect(ghost.style.position).toBe('absolute')
    expect(ghost.style.top).toBe('40px')
    expect(ghost.style.width).toBe('120px')
    expect(ghost.style.height).toBe('32px')
    // 替身不算条目：它的插入与移除都不再触发到达或离场
    expect(container.querySelectorAll('[data-state="closed"]')).toHaveLength(1)

    end()
    for (let i = 0; i < 5; i++)
      await flush()
    expect(ghost.isConnected).toBe(false)
    expect(container.querySelectorAll('[data-state="closed"]')).toHaveLength(0)
  })

  it('替身插进文档之前就带上替身标记：里面的自定义元素连上时就认得出自己在替身里', async () => {
    const seen: boolean[] = []
    customElements.define('ghost-probe', class extends HTMLElement {
      connectedCallback(): void {
        seen.push(this.closest(`[${GHOST_ATTR}]`) !== null)
      }
    })
    const container = list(2)
    container.children[0]!.append(document.createElement('ghost-probe'))
    track(container)
    stubExitAnimation()
    seen.length = 0
    container.children[0]!.remove()
    await flush()
    expect(seen).toEqual([true])
  })

  it('条目选择器带祖先限定时（某一摞里的卡片），删掉的条目同样留替身：按已知条目认，不靠离开文档后的匹配', async () => {
    const container = list(2)
    container.classList.add('stack')
    stops.push(trackListMotion(container, { item: '.stack [data-part="item"]' }))
    const end = stubExitAnimation()
    const gone = container.children[0] as HTMLElement
    gone.remove()
    await flush()
    expect(container.querySelector('[data-state="closed"]')).not.toBeNull()
    end()
  })

  it('exiting 认定已经在播自己退场的条目被删时不放替身，其余照放', async () => {
    const container = list(3)
    stops.push(trackListMotion(container, { item: '[data-part="item"]', exiting: el => el.dataset.state === 'dismissing' }))
    const end = stubExitAnimation()
    const leaving = container.children[0] as HTMLElement
    const evicted = container.children[1] as HTMLElement
    leaving.dataset.state = 'dismissing'
    leaving.remove()
    evicted.remove()
    await flush()
    const ghosts = [...container.querySelectorAll<HTMLElement>('[data-state="closed"]')]
    expect(ghosts).toHaveLength(1)
    expect(ghosts[0]!.nextElementSibling?.id).toBe('old-2')
    end()
  })

  it('没有退场动画时当场移除', async () => {
    const container = list(2)
    track(container)
    const gone = container.children[0] as HTMLElement
    gone.remove()
    await flush()
    expect(container.querySelector('[data-state="closed"]')).toBeNull()
    expect(container.children).toHaveLength(1)
  })

  it('depart: false 时不放离场替身，留下来的条目照样从旧位置换位', async () => {
    const container = list(2)
    stops.push(trackListMotion(container, { item: '[data-part="item"]', depart: false }))
    stubExitAnimation()
    const gone = container.children[0] as HTMLElement
    const stay = container.children[1] as HTMLElement & { moveTo: (next: number) => void }
    gone.remove()
    stay.moveTo(0)
    const writes: string[] = []
    const setProperty = stay.style.setProperty.bind(stay.style)
    vi.spyOn(stay.style, 'setProperty').mockImplementation((name, value, priority) => {
      if (name === 'translate')
        writes.push(String(value))
      setProperty(name, value, priority)
    })
    await flush()
    expect(container.querySelector('[data-state="closed"]')).toBeNull()
    expect(container.children).toHaveLength(1)
    // 反向补偿：从旧位置（下移 40px）起步
    expect(writes).toContain('0px 40px')
  })

  it('reflow: false 时离场替身照放，留下来的条目不做换位补偿', async () => {
    const container = list(2)
    stops.push(trackListMotion(container, { item: '[data-part="item"]', reflow: false }))
    stubExitAnimation()
    const gone = container.children[0] as HTMLElement
    const stay = container.children[1] as HTMLElement & { moveTo: (next: number) => void }
    gone.remove()
    stay.moveTo(0)
    const writes: string[] = []
    const setProperty = stay.style.setProperty.bind(stay.style)
    vi.spyOn(stay.style, 'setProperty').mockImplementation((name, value, priority) => {
      if (name === 'translate')
        writes.push(String(value))
      setProperty(name, value, priority)
    })
    await flush()
    expect(container.querySelector('[data-state="closed"]')).not.toBeNull()
    expect(writes).toEqual([])
  })

  it('reflow 给函数时每批变更现问一次：返回 false 的那一批不补偿，下一批照常补', async () => {
    const container = list(2)
    let reflow = false
    let asked = 0
    stops.push(trackListMotion(container, { item: '[data-part="item"]', reflow: () => {
      asked++
      return reflow
    } }))
    const first = container.children[0] as HTMLElement & { moveTo: (next: number) => void }
    const second = container.children[1] as HTMLElement & { moveTo: (next: number) => void }
    const writes: string[] = []
    const setProperty = first.style.setProperty.bind(first.style)
    vi.spyOn(first.style, 'setProperty').mockImplementation((name, value, priority) => {
      if (name === 'translate')
        writes.push(String(value))
      setProperty(name, value, priority)
    })
    container.append(first)
    first.moveTo(40)
    second.moveTo(0)
    await flush()
    expect([asked, writes]).toEqual([1, []])
    reflow = true
    container.append(second)
    second.moveTo(40)
    first.moveTo(0)
    await flush()
    expect(asked).toBe(2)
    expect(writes).toContain('0px 40px')
  })

  it('wrapped: true 时删掉包着条目的外壳，里面的条目在外壳原处留替身；缺省不认', async () => {
    for (const wrapped of [true, false]) {
      const container = document.createElement('div')
      document.body.append(container)
      const shells = [0, 1].map((i) => {
        const shell = document.createElement('section')
        const el = item(`wrapped-${i}`)
        shell.append(el)
        container.append(shell)
        place(el, container, i * 40)
        return shell
      })
      stops.push(trackListMotion(container, { item: '[data-part="item"]', wrapped }))
      const end = stubExitAnimation()
      shells[0]!.remove()
      await flush()
      const ghost = container.querySelector<HTMLElement>('[data-state="closed"]')
      if (wrapped) {
        expect(ghost).not.toBeNull()
        expect(ghost!.nextElementSibling).toBe(shells[1])
        expect(ghost!.style.top).toBe('0px')
      }
      else {
        expect(ghost).toBeNull()
      }
      end()
      for (let i = 0; i < 5; i++)
        await flush()
      stops.forEach(stop => stop())
      stops = []
      vi.restoreAllMocks()
      delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations
      container.remove()
    }
  })

  it('wrapped: true 时外壳里的部件晚一轮才写上身份，写上的那一轮按新到算；缺省不认', async () => {
    for (const wrapped of [true, false]) {
      const container = list(1)
      stops.push(trackListMotion(container, { item: '[data-part="item"]', wrapped }))
      const shell = document.createElement('section')
      const late = document.createElement('div')
      shell.append(late)
      container.append(shell)
      await flush()
      // 升级后才写上部件身份
      late.dataset.part = 'item'
      await flush()
      expect(late.style.getPropertyValue(STAGGER_INDEX_PROPERTY)).toBe(wrapped ? '0' : '')
      stops.forEach(stop => stop())
      stops = []
      container.remove()
    }
  })

  it('容器自己被卸下时不放回', async () => {
    const container = list(2)
    track(container)
    stubExitAnimation()
    const gone = container.children[0] as HTMLElement
    gone.remove()
    container.remove()
    await flush()
    expect(container.querySelector('[data-state="closed"]')).toBeNull()
  })

  it('停止时还在播退场的替身立即移除', async () => {
    const container = list(2)
    const stop = trackListMotion(container, { item: '[data-part="item"]' })
    stubExitAnimation()
    const gone = container.children[0] as HTMLElement
    gone.remove()
    await flush()
    expect(container.querySelector('[data-state="closed"]')).not.toBeNull()
    stop()
    expect(container.querySelector('[data-state="closed"]')).toBeNull()
  })

  it('没量到排布位的条目（藏着的）不放回', async () => {
    const container = list(1)
    const hidden = item('hidden')
    container.append(hidden)
    track(container)
    stubExitAnimation()
    hidden.remove()
    await flush()
    expect(container.querySelector('[data-state="closed"]')).toBeNull()
  })
})

describe('换位', () => {
  it('留下来的条目先写反向的 translate，再撤掉交给过渡', async () => {
    const container = list(3)
    track(container)
    const last = container.children[2] as HTMLElement & { moveTo: (next: number) => void }
    const writes: string[] = []
    const setProperty = last.style.setProperty.bind(last.style)
    vi.spyOn(last.style, 'setProperty').mockImplementation((name: string, value: string | null, priority?: string) => {
      if (name === 'translate')
        writes.push(String(value))
      setProperty(name, value, priority)
    })

    ;(container.children[0] as HTMLElement).remove()
    last.moveTo(40)
    await flush()

    expect(writes).toEqual(['0px 40px'])
    expect(last.style.getPropertyValue('translate')).toBe('')
    expect(last.style.getPropertyValue('transition')).toBe('')
  })

  it('排布位没变的条目不动', async () => {
    const container = list(2)
    track(container)
    const first = container.children[0] as HTMLElement
    const spy = vi.spyOn(first.style, 'setProperty')
    container.append(item('tail'))
    await flush()
    expect(spy.mock.calls.filter(([name]) => name === 'translate')).toHaveLength(0)
  })
})

/** 记下写进 translate 的每一个值。 */
function translateWrites(el: HTMLElement): string[] {
  const writes: string[] = []
  const setProperty = el.style.setProperty.bind(el.style)
  vi.spyOn(el.style, 'setProperty').mockImplementation((name: string, value: string | null, priority?: string) => {
    if (name === 'translate')
      writes.push(String(value))
    setProperty(name, value, priority)
  })
  return writes
}

/**
 * 数「改过样式或结构之后又去读排布、计算样式或动画」的次数：真实浏览器里每来一次就重算一遍样式与排布。
 * 返回取数的函数。
 */
function countForcedReads(): () => number {
  let dirty = false
  let muted = false
  let forced = 0
  const read = (): void => {
    if (dirty)
      forced++
    dirty = false
  }
  const write = (): void => {
    if (!muted)
      dirty = true
  }
  onLayoutRead = read

  const computed = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element, pseudo?: string | null) => {
    read()
    // jsdom 拼计算样式时也往样式对象里写，那不是页面在改样式
    muted = true
    try {
      return computed(el, pseudo)
    }
    finally {
      muted = false
    }
  })
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
    configurable: true,
    value: () => {
      read()
      return []
    },
  })

  const style = Object.getPrototypeOf(document.body.style) as CSSStyleDeclaration
  const { setProperty, removeProperty } = style
  vi.spyOn(style, 'setProperty').mockImplementation(function (this: CSSStyleDeclaration, ...args) {
    write()
    setProperty.apply(this, args)
  })
  vi.spyOn(style, 'removeProperty').mockImplementation(function (this: CSSStyleDeclaration, name) {
    // 撤一条本来就没有的属性不算改样式
    if (this.getPropertyValue(name) !== '')
      write()
    return removeProperty.call(this, name)
  })
  const { insertBefore } = Node.prototype
  vi.spyOn(Node.prototype, 'insertBefore').mockImplementation(function (this: Node, node, child) {
    write()
    return insertBefore.call(this, node, child)
  } as typeof insertBefore)
  const { remove } = Element.prototype
  vi.spyOn(Element.prototype, 'remove').mockImplementation(function (this: Element) {
    write()
    remove.call(this)
  })
  return () => forced
}

describe('整批读写分开', () => {
  /** 容器里 count 条、删掉前 gone 条、剩下的全部上移，返回这一批里被逼出的重算次数。 */
  async function forcedReads(count: number, gone: number, start: (container: HTMLElement) => () => void): Promise<number> {
    const container = list(count)
    const stop = start(container)
    const children = [...container.children] as Array<HTMLElement & { moveTo: (next: number) => void }>
    children.slice(0, gone).forEach(el => el.remove())
    children.slice(gone).forEach((el, index) => el.moveTo(index * 40))
    const forced = countForcedReads()
    await flush()
    const total = forced()
    stop()
    vi.restoreAllMocks()
    onLayoutRead = () => {}
    container.remove()
    return total
  }

  it('留下来的条目再多，逼出的重算次数也不变', async () => {
    const start = (container: HTMLElement): (() => void) => trackListMotion(container, { item: '[data-part="item"]' })
    const few = await forcedReads(4, 1, start)
    expect(few).toBeGreaterThan(0)
    expect(await forcedReads(40, 1, start)).toBe(few)
  })

  it('一次搬走很多条，逼出的重算次数也不变', async () => {
    const start = (container: HTMLElement): (() => void) => trackListMotion(container, { item: '[data-part="item"]' })
    const few = await forcedReads(4, 2, start)
    expect(await forcedReads(40, 30, start)).toBe(few)
  })

  it('一次换位（trackReorder）同样整批只提交一次', async () => {
    const start = (container: HTMLElement): (() => void) => trackReorder(container, { item: '[data-part="item"]' })
    const few = await forcedReads(4, 1, start)
    expect(few).toBeGreaterThan(0)
    expect(await forcedReads(40, 1, start)).toBe(few)
  })
})

describe('滚动列表里看不见的条目', () => {
  /** 可视高 100 的滚动列表：六条各占 40，露出来的是前三条（第三条只露半截）。 */
  function scroller(scrollTop = 0): HTMLElement {
    const container = list(6)
    container.style.overflow = 'auto'
    container.style.position = 'relative'
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 120 })
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 90 })
    Object.defineProperty(container, 'scrollTop', { configurable: true, value: scrollTop })
    return container
  }

  /** 删掉第 index 条，后面的依次上移一格，返回各条写进 translate 的值。 */
  function removeAt(container: HTMLElement, index: number): Map<string, string[]> {
    const children = [...container.children] as Array<HTMLElement & { moveTo: (next: number) => void }>
    const writes = new Map(children.map(el => [el.id, translateWrites(el)]))
    children[index]!.remove()
    children.slice(index + 1).forEach((el, offset) => el.moveTo((index + offset) * 40))
    return writes
  }

  it('换位只补看得见的，看不见的直接落到新位置', async () => {
    const container = scroller()
    track(container)
    const writes = removeAt(container, 0)
    await flush()
    expect(writes.get('old-1')).toEqual(['0px 40px'])
    expect(writes.get('old-2')).toEqual(['0px 40px'])
    // 原来在下沿之外、这一次露进来的照样滑进来
    expect(writes.get('old-3')).toEqual(['0px 40px'])
    expect(writes.get('old-4')).toEqual([])
    expect(writes.get('old-5')).toEqual([])
  })

  it('滚到下面以后，以露出来的那一段为准', async () => {
    const container = scroller(130)
    track(container)
    const writes = removeAt(container, 0)
    await flush()
    expect(writes.get('old-1')).toEqual([])
    expect(writes.get('old-2')).toEqual([])
    expect(writes.get('old-3')).toEqual(['0px 40px'])
    expect(writes.get('old-5')).toEqual(['0px 40px'])
  })

  it('看不见的条目离场不放替身，看得见的照放', async () => {
    const container = scroller()
    track(container)
    const end = stubExitAnimation()
    container.children[5]!.remove()
    await flush()
    expect(container.querySelector('[data-state="closed"]')).toBeNull()
    container.children[1]!.remove()
    await flush()
    expect(container.querySelectorAll('[data-state="closed"]')).toHaveLength(1)
    end()
  })

  it('不滚动的容器不设界：排布位再远也照常补偿', async () => {
    const container = scroller()
    container.style.overflow = 'visible'
    track(container)
    const writes = removeAt(container, 0)
    await flush()
    expect(writes.get('old-5')).toEqual(['0px 40px'])
  })

  it('横竖两个方向的滚动各算各的，只竖着滚时横向不设界', async () => {
    const container = scroller()
    container.style.overflow = ''
    container.style.overflowX = 'clip'
    container.style.overflowY = 'scroll'
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 0 })
    Object.defineProperty(container, 'scrollLeft', { configurable: true, value: 500 })
    track(container)
    const writes = removeAt(container, 0)
    await flush()
    expect(writes.get('old-1')).toEqual(['0px 40px'])
    expect(writes.get('old-5')).toEqual([])
  })
})

describe('一次换位', () => {
  it('宿主重建了节点也按身份认回：新节点从旧排布位反向补偿后交给过渡，随即停止', async () => {
    const container = list(3)
    stops.push(trackReorder(container, { item: '[data-part="item"]', key: el => el.id }))
    // 宿主把第 1 条卸掉、在末尾挂一个同身份的新节点；中间那条跟着上移
    const moved = item('old-0')
    const middle = container.children[1] as HTMLElement & { moveTo: (next: number) => void }
    const movedWrites = translateWrites(moved)
    const middleWrites = translateWrites(middle)
    ;(container.children[0] as HTMLElement).remove()
    container.append(moved)
    place(moved, container, 80)
    middle.moveTo(0)
    await flush()

    expect(movedWrites).toEqual(['0px -80px'])
    expect(middleWrites).toEqual(['0px 40px'])
    expect(moved.style.getPropertyValue('translate')).toBe('')

    // 只管这一次：之后的变更不再补偿
    const again = translateWrites(container.children[1] as HTMLElement)
    ;(container.children[0] as HTMLElement).remove()
    ;(container.children[0] as HTMLElement & { moveTo: (next: number) => void }).moveTo(0)
    await flush()
    expect(again).toEqual([])
  })

  it('没有增删条目的变更（加非条目节点）不算那一次换位，接着等', async () => {
    const container = list(2)
    stops.push(trackReorder(container, { item: '[data-part="item"]' }))
    const second = container.children[1] as HTMLElement & { moveTo: (next: number) => void }
    const writes = translateWrites(second)
    container.append(document.createElement('span'))
    await flush()
    expect(writes).toEqual([])

    container.prepend(second)
    second.moveTo(0)
    await flush()
    expect(writes).toEqual(['0px 40px'])
  })

  it('条目里嵌着的条目随外层一起走，不再各补一次', async () => {
    const container = list(2)
    const first = container.children[0] as HTMLElement & { moveTo: (next: number) => void }
    const nested = item('nested') as HTMLElement & { moveTo: (next: number) => void }
    first.append(nested)
    place(nested, container, 8)
    stops.push(trackReorder(container, { item: '[data-part="item"]' }))
    const outerWrites = translateWrites(first)
    const nestedWrites = translateWrites(nested)
    container.append(first)
    first.moveTo(40)
    nested.moveTo(48)
    ;(container.children[0] as HTMLElement & { moveTo: (next: number) => void }).moveTo(0)
    await flush()
    expect(outerWrites).toEqual(['0px -40px'])
    expect(nestedWrites).toEqual([])
  })

  it('停止之后不再补偿', async () => {
    const container = list(2)
    const stop = trackReorder(container, { item: '[data-part="item"]' })
    stop()
    const second = container.children[1] as HTMLElement & { moveTo: (next: number) => void }
    const writes = translateWrites(second)
    container.prepend(second)
    second.moveTo(0)
    await flush()
    expect(writes).toEqual([])
  })
})

/** 给节点装一个会记账的 Element.animate：jsdom 没有 Web Animations。 */
function stubAnimate(el: HTMLElement): Array<{ keyframes: Keyframe[], options: KeyframeAnimationOptions }> {
  const calls: Array<{ keyframes: Keyframe[], options: KeyframeAnimationOptions }> = []
  Object.defineProperty(el, 'animate', {
    configurable: true,
    value: (keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
      calls.push({ keyframes, options })
      return { finished: new Promise(() => {}), cancel: () => {}, finish: () => {} }
    },
  })
  return calls
}

describe('沿 transform 换位', () => {
  it('glideBy：从 (dx, dy) 沿 transform 回到原处，时长取 move、曲线取 continuous', () => {
    const el = document.createElement('div')
    document.body.append(el)
    const calls = stubAnimate(el)
    glideBy(el, 24, 0)
    expect(calls).toHaveLength(1)
    expect(calls[0]!.keyframes).toEqual([{ transform: 'translate(24px, 0px)' }, { transform: 'none' }])
    expect(calls[0]!.options.duration).toBe(200)
  })

  it('glideBy：位移为零不播', () => {
    const el = document.createElement('div')
    document.body.append(el)
    const calls = stubAnimate(el)
    glideBy(el, 0, 0)
    expect(calls).toHaveLength(0)
  })

  it('glideFrom：按此前量下的屏幕位置算出位移', () => {
    const el = document.createElement('div')
    document.body.append(el)
    const calls = stubAnimate(el)
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 40 } as DOMRect)
    glideFrom(el, { left: 60, top: 40 })
    expect(calls[0]!.keyframes[0]).toEqual({ transform: 'translate(-40px, 0px)' })
  })

  it('channel: transform 时留下来的条目不写 translate，改播 transform 上的换位', async () => {
    const container = list(3)
    stops.push(trackListMotion(container, { item: '[data-part="item"]', channel: 'transform' }))
    const last = container.children[2] as HTMLElement & { moveTo: (next: number) => void }
    const calls = stubAnimate(last)
    const spy = vi.spyOn(last.style, 'setProperty')
    ;(container.children[0] as HTMLElement).remove()
    last.moveTo(40)
    await flush()
    expect(spy.mock.calls.filter(([name]) => name === 'translate')).toHaveLength(0)
    expect(calls[0]!.keyframes[0]).toEqual({ transform: 'translate(0px, 40px)' })
  })

  it('channel: transform 时进场关键帧还没播完的条目照样跟着挪，不原地一跳', async () => {
    const container = list(3)
    stops.push(trackListMotion(container, { item: '[data-part="item"]', channel: 'transform' }))
    const last = container.children[2] as HTMLElement & { moveTo: (next: number) => void }
    const calls = stubAnimate(last)
    Object.defineProperty(last, 'getAnimations', {
      configurable: true,
      value: () => [{ animationName: 'xh-slide-in', playState: 'running' }],
    })
    ;(container.children[0] as HTMLElement).remove()
    last.moveTo(40)
    await flush()
    expect(calls[0]!.keyframes[0]).toEqual({ transform: 'translate(0px, 40px)' })
  })

  it('channel: transform 时同一批新到的条目跟着前面那个换了位的条目一起走，不叠在它的旧位置上', async () => {
    const container = list(3)
    stops.push(trackListMotion(container, { item: '[data-part="item"]', channel: 'transform' }))
    const last = container.children[2] as HTMLElement & { moveTo: (next: number) => void }
    stubAnimate(last)
    // 换位那一下 transform 上叠出的平移由 jsdom 读不出，按 glideBy 的起点钉一个
    const original = window.getComputedStyle.bind(window)
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element, pseudo?: string | null) => {
      const style = original(el, pseudo)
      if (el !== last)
        return style
      return new Proxy(style, {
        get(target, key) {
          if (key === 'transform')
            return 'matrix(1, 0, 0, 1, 0, 40)'
          const value = Reflect.get(target, key)
          return typeof value === 'function' ? value.bind(target) : value
        },
      })
    })
    const tail = item('tail')
    const calls = stubAnimate(tail)
    ;(container.children[0] as HTMLElement).remove()
    last.moveTo(40)
    container.append(tail)
    place(tail, container, 80)
    await flush()
    expect(calls[0]!.keyframes[0]).toEqual({ transform: 'translate(0px, 40px)' })
  })

  it('一批里有条目换了位才回调 onReflow', async () => {
    const container = list(3)
    const onReflow = vi.fn()
    stops.push(trackListMotion(container, { item: '[data-part="item"]', channel: 'transform', onReflow }))
    const last = container.children[2] as HTMLElement & { moveTo: (next: number) => void }
    stubAnimate(last)
    container.append(item('tail'))
    await flush()
    expect(onReflow).not.toHaveBeenCalled()
    ;(container.children[0] as HTMLElement).remove()
    last.moveTo(40)
    await flush()
    expect(onReflow).toHaveBeenCalledTimes(1)
  })
})
