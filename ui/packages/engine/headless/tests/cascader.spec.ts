// @vitest-environment jsdom
import type { Anchor, PositionEnginePort, PositionOptions, PositionResult, RuntimeConfig } from '@xihan-ui/core'
import type { ExitLease, PresenceHandle } from '@xihan-ui/core/presence'
import type { VanillaRuntime } from '@xihan-ui/core/vanilla'
import type { CascaderApi, CascaderNode, CascaderSchema } from '../src/cascader'
import { createCounterIdGenerator, createRuntimeConfig, createScope, createService, normalizeProps } from '@xihan-ui/core'
import { createPresence } from '@xihan-ui/core/presence'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cascaderBuildColumns,
  cascaderBuildLevels,
  cascaderIndexNodes,
  cascaderMachine,
  cascaderNodeAt,
  cascaderParentPath,
  cascaderPathKey,
  cascaderPathLabels,
  cascaderPathText,
  cascaderSamePath,
  cascaderStepColumn,
  cascaderTruncatePath,
  connectCascader,
} from '../src/cascader'

type Props = CascaderSchema['props']

/**
 * 三层数据。wenzhou 禁用（方向键跳过它，但它仍可聚焦、仍是导航起点）；
 * taiwan 的 children 是空数组——级联里那算叶子（右边开一列空的没有意义），
 * 这一条与 Tree 刚好相反，得有用例守着。
 */
const COLLECTION: CascaderNode[] = [
  {
    value: 'zhejiang',
    label: 'Zhejiang',
    children: [
      {
        value: 'hangzhou',
        label: 'Hangzhou',
        children: [
          { value: 'xihu', label: 'Xihu' },
          { value: 'yuhang', label: 'Yuhang' },
        ],
      },
      { value: 'ningbo', label: 'Ningbo', children: [{ value: 'jiangbei', label: 'Jiangbei' }] },
      { value: 'wenzhou', label: 'Wenzhou', disabled: true },
    ],
  },
  {
    value: 'jiangsu',
    label: 'Jiangsu',
    children: [{ value: 'nanjing', label: 'Nanjing', children: [{ value: 'xuanwu', label: 'Xuanwu' }] }],
  },
  { value: 'taiwan', label: 'Taiwan', children: [] },
  { value: 'macau', label: 'Macau' },
]

// ────────────────────────────── 纯函数 ──────────────────────────────

describe('cascaderBuildColumns：从展开路径推出该显示哪几列', () => {
  const valuesOf = (path: readonly string[]): string[][] =>
    cascaderBuildColumns(COLLECTION, path).map(column => column.items.map(item => item.value))

  it('空路径只开根列', () => {
    expect(valuesOf([])).toEqual([['zhejiang', 'jiangsu', 'taiwan', 'macau']])
  })

  it('每往右走一段就多开一列，列里装的是那一段的子节点', () => {
    expect(valuesOf(['zhejiang'])).toEqual([
      ['zhejiang', 'jiangsu', 'taiwan', 'macau'],
      ['hangzhou', 'ningbo', 'wenzhou'],
    ])
    expect(valuesOf(['zhejiang', 'hangzhou'])).toEqual([
      ['zhejiang', 'jiangsu', 'taiwan', 'macau'],
      ['hangzhou', 'ningbo', 'wenzhou'],
      ['xihu', 'yuhang'],
    ])
  })

  it('列的父路径与层号逐列递进，条目的 path 是从根算起的整条路径', () => {
    const columns = cascaderBuildColumns(COLLECTION, ['zhejiang', 'hangzhou'])
    expect(columns.map(c => [c.level, c.parentPath])).toEqual([
      [0, []],
      [1, ['zhejiang']],
      [2, ['zhejiang', 'hangzhou']],
    ])
    expect(columns[2]!.items[0]!.path).toEqual(['zhejiang', 'hangzhou', 'xihu'])
    expect(columns[2]!.items[0]!.level).toBe(2)
  })

  it('叶子右边不再开列：children 是空数组的也算叶子（与 Tree 相反）', () => {
    expect(valuesOf(['zhejiang', 'wenzhou'])).toHaveLength(2)
    expect(valuesOf(['taiwan'])).toHaveLength(1)
    expect(valuesOf(['macau'])).toHaveLength(1)
  })

  it('路径走不通就地收尾：这一段不在本列里，右边一列都不开', () => {
    expect(valuesOf(['ghost'])).toHaveLength(1)
    // hangzhou 是 zhejiang 的子节点，不在 jiangsu 的子列里
    expect(valuesOf(['jiangsu', 'hangzhou'])).toEqual([
      ['zhejiang', 'jiangsu', 'taiwan', 'macau'],
      ['nanjing'],
    ])
  })

  it('自引用的 collection 不会把列铺到无穷远', () => {
    const loopNode: CascaderNode = { value: 'a', label: 'A', children: [] }
    loopNode.children = [loopNode]
    expect(cascaderBuildColumns([loopNode], ['a', 'a', 'a']).length).toBeLessThanOrEqual(2)
  })
})

describe('cascaderTruncatePath：路径的增删就是列的增删', () => {
  it('在第 level 列另选一个：左边留着，第 level 段换掉，右边全砍', () => {
    const path = ['zhejiang', 'hangzhou', 'xihu']
    expect(cascaderTruncatePath(path, 1, 'ningbo')).toEqual(['zhejiang', 'ningbo'])
    expect(cascaderTruncatePath(path, 0, 'jiangsu')).toEqual(['jiangsu'])
    expect(cascaderTruncatePath(path, 2, 'yuhang')).toEqual(['zhejiang', 'hangzhou', 'yuhang'])
  })

  it('level 等于当前长度即追加一段；越界钳住，不在路径中间留空洞', () => {
    expect(cascaderTruncatePath(['zhejiang'], 1, 'hangzhou')).toEqual(['zhejiang', 'hangzhou'])
    expect(cascaderTruncatePath(['zhejiang'], 9, 'hangzhou')).toEqual(['zhejiang', 'hangzhou'])
    expect(cascaderTruncatePath(['zhejiang'], -3, 'jiangsu')).toEqual(['jiangsu'])
  })

  it('砍掉的段真的让列少了：把截短后的路径喂回去，列数跟着降', () => {
    const deep = ['zhejiang', 'hangzhou']
    expect(cascaderBuildColumns(COLLECTION, deep)).toHaveLength(3)
    // 回到第 0 列另选一个，第 2 列就没了
    expect(cascaderBuildColumns(COLLECTION, cascaderTruncatePath(deep, 0, 'jiangsu'))).toHaveLength(2)
  })

  it('原路径不被改写：截断产出的是新数组', () => {
    const path = ['zhejiang', 'hangzhou']
    cascaderTruncatePath(path, 1, 'ningbo')
    expect(path).toEqual(['zhejiang', 'hangzhou'])
  })
})

describe('cascaderBuildLevels：作者写标记用的静态层', () => {
  it('按深度摊开全树，与展开路径无关', () => {
    expect(cascaderBuildLevels(COLLECTION).map(l => l.items.map(i => i.value))).toEqual([
      ['zhejiang', 'jiangsu', 'taiwan', 'macau'],
      ['hangzhou', 'ningbo', 'wenzhou', 'nanjing'],
      ['xihu', 'yuhang', 'jiangbei', 'xuanwu'],
    ])
  })

  it('层里每个条目都带着自己的整条路径与禁用标记', () => {
    const level1 = cascaderBuildLevels(COLLECTION)[1]!
    expect(level1.items.find(i => i.value === 'nanjing')!.path).toEqual(['jiangsu', 'nanjing'])
    expect(level1.items.find(i => i.value === 'wenzhou')!.disabled).toBe(true)
    expect(level1.items.find(i => i.value === 'hangzhou')!.branch).toBe(true)
    expect(level1.items.find(i => i.value === 'wenzhou')!.branch).toBe(false)
  })

  it('空集合摊不出任何层', () => {
    expect(cascaderBuildLevels([])).toEqual([])
  })
})

describe('路径的取名、比对与列内导航', () => {
  it('逐段取 label，缺省退回 value；走不通的段原样保留', () => {
    expect(cascaderPathLabels(COLLECTION, ['zhejiang', 'hangzhou', 'xihu'])).toEqual(['Zhejiang', 'Hangzhou', 'Xihu'])
    expect(cascaderPathLabels([{ value: 'bare' }], ['bare'])).toEqual(['bare'])
    expect(cascaderPathLabels(COLLECTION, ['zhejiang', 'ghost'])).toEqual(['Zhejiang', 'ghost'])
  })

  it('整条路径用分隔符连起来', () => {
    expect(cascaderPathText(COLLECTION, ['zhejiang', 'hangzhou'], ' / ')).toBe('Zhejiang / Hangzhou')
    expect(cascaderPathText(COLLECTION, [], ' / ')).toBe('')
  })

  it('cascaderNodeAt 认整条路径，不是认值：中途断了给 null', () => {
    expect(cascaderNodeAt(COLLECTION, ['zhejiang', 'hangzhou'])?.branch).toBe(true)
    expect(cascaderNodeAt(COLLECTION, ['zhejiang', 'wenzhou'])?.branch).toBe(false)
    expect(cascaderNodeAt(COLLECTION, ['jiangsu', 'hangzhou'])).toBeNull()
    expect(cascaderNodeAt(COLLECTION, [])).toBeNull()
  })

  it('路径键按内容比，拼不出歧义', () => {
    expect(cascaderPathKey(['a', 'b'])).not.toBe(cascaderPathKey(['a-b']))
    expect(cascaderPathKey(['a', 'b'])).toBe(cascaderPathKey(['a', 'b']))
    expect(cascaderSamePath(['a'], ['a'])).toBe(true)
    expect(cascaderSamePath(['a'], ['a', 'b'])).toBe(false)
    expect(cascaderSamePath(null, null)).toBe(true)
    expect(cascaderSamePath(null, [])).toBe(false)
    expect(cascaderParentPath(['a', 'b'])).toEqual(['a'])
    expect(cascaderParentPath([])).toEqual([])
  })

  it('列内走一步跳过禁用条目，loop 决定首尾回不回绕', () => {
    const column = cascaderBuildColumns(COLLECTION, ['zhejiang'])[1]!
    // ningbo 的下一个是禁用的 wenzhou，跳过它回绕到 hangzhou
    expect(cascaderStepColumn(column.items, 'ningbo', 'next', { loop: true })?.value).toBe('hangzhou')
    expect(cascaderStepColumn(column.items, 'ningbo', 'next', { loop: false })).toBeNull()
    expect(cascaderStepColumn(column.items, null, 'last', { loop: false })?.value).toBe('ningbo')
    expect(cascaderStepColumn([], null, 'first')).toBeNull()
  })

  it('全树索引按值取元信息，重名以先出现的为准', () => {
    const index = cascaderIndexNodes(COLLECTION)
    expect(index.get('xihu')!.path).toEqual(['zhejiang', 'hangzhou', 'xihu'])
    expect(index.get('ghost')).toBeUndefined()
    const dup = cascaderIndexNodes([
      { value: 'a', children: [{ value: 'dup', label: 'first' }] },
      { value: 'b', children: [{ value: 'dup', label: 'second' }] },
    ])
    expect(dup.get('dup')!.label).toBe('first')
  })
})

// ────────────────────────────── 活 DOM 宿主 ──────────────────────────────

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()
const BOOLEAN_ATTRS = new Set(['disabled', 'hidden', 'readonly', 'required'])

/**
 * 最小 spread：与 WC 侧同一套翻译规则（on 之后全小写做事件名，布尔属性 toggle）。
 * 有它才跑得到真实事件流——纯粹比对 connect 的返回值只能验静态属性，
 * 「按键落到哪一列的哪一条上」这类事实必须有活 DOM 才立得住。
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
    if (BOOLEAN_ATTRS.has(key)) {
      el.toggleAttribute(key, Boolean(raw))
      continue
    }
    el.setAttribute(key, String(raw))
  }
}

interface ItemEls {
  item: HTMLElement
  text: HTMLElement
  indicator: HTMLElement
}

interface Harness {
  api: () => CascaderApi
  config: RuntimeConfig
  presence: PresenceHandle | null
  trigger: HTMLButtonElement
  valueText: HTMLElement
  clear: HTMLButtonElement
  content: HTMLElement
  positioner: HTMLElement
  /** 引擎回报并写进 context 的位置结果。 */
  position: () => PositionResult | null
  /** 换掉锚点 / 浮层 ref，用来验它们缺席时不挂订阅。 */
  setRef: (key: 'getAnchorEl' | 'getTriggerEl' | 'getFloatingEl', value: () => HTMLElement | null) => void
  /** 搜索词，Escape 的两拍按它分岔。 */
  inputValue: () => string
  column: (level: number) => HTMLElement
  item: (value: string) => ItemEls
  /** 摘掉一个条目（模拟调用方换数据）。 */
  removeItem: (value: string) => void
  /**
   * 把焦点送到当前锚点条目上。真实环境里这件事归焦点域（排在 rAF 上），
   * 同步用例里就地补一步——键盘处理器在 content 上收口，焦点不在条目里按键就冒泡不上去。
   */
  focusAnchor: () => void
  send: (event: CascaderSchema['event']) => void
  setProps: (next: Partial<Props>) => void
  state: () => string
  value: () => string[][]
  activePath: () => string[]
  focusedPath: () => string[] | null
  /** 当下没带 hidden 的列的层号。 */
  shownColumns: () => number[]
  /** 某一列里当下露着面的条目值。 */
  shownItems: (level: number) => string[]
  /** 整个控件在 Tab 序列里的停靠点，按 part 名列出。 */
  tabStops: () => string[]
}

interface Options {
  /** 定位引擎；不给即缺省，机器照常转移但不产出位置结果。 */
  position?: PositionEnginePort
  /** 本层被移出层栈时调一次，用来记拆除顺序。 */
  onLayerDispose?: () => void
  /** 注入真实 Presence，验证行为资源延迟到视觉退场完成后释放。 */
  withPresence?: boolean
}

const runtimes: VanillaRuntime[] = []

function mount(initial: Partial<Props> = {}, options: Options = {}): Harness {
  const doc = document
  const runtime = createVanillaRuntime()
  runtimes.push(runtime)
  // props 挂在 signal 上：布尔态受控（open）靠 watch 里的 track 回写，
  // 而 track 只在有值真的变过时才复查——直接改一个普通对象，宿主的写回就被静默吞掉了
  const props = runtime.signal<Partial<Props>>({ collection: COLLECTION, ...initial })
  // 作者标记镜像的是机器手上的那份 collection：两边不同源的话，
  // 算出来的可见条目在 DOM 里一个也找不到，用例会假绿
  const collection = props.get().collection!

  const idGen = createCounterIdGenerator()
  const scope = createScope(null, idGen)

  const root = doc.createElement('div')
  const label = doc.createElement('span')
  label.textContent = '归属地'
  const trigger = doc.createElement('button')
  const valueText = doc.createElement('span')
  const indicator = doc.createElement('span')
  const clear = doc.createElement('button')
  trigger.append(valueText, indicator)
  const positioner = doc.createElement('div')
  const content = doc.createElement('div')
  positioner.appendChild(content)
  root.append(label, trigger, clear, positioner)

  // 作者标记是**静态**的：每层一个列、层内节点各一个条目，全都常挂着，
  // 当下该露面的是哪些由连接层用 hidden 收口
  const columns: HTMLElement[] = []
  const items = new Map<string, ItemEls>()
  for (const level of cascaderBuildLevels(collection)) {
    const columnEl = doc.createElement('div')
    for (const meta of level.items) {
      const item = doc.createElement('div')
      const itemIndicator = doc.createElement('span')
      itemIndicator.textContent = '✓'
      const text = doc.createElement('span')
      text.textContent = meta.label
      item.append(itemIndicator, text)
      columnEl.appendChild(item)
      items.set(meta.value, { item, text, indicator: itemIndicator })
    }
    columns.push(columnEl)
    content.appendChild(columnEl)
  }
  doc.body.appendChild(root)

  const service = createService(cascaderMachine, { props: () => props.get(), runtime, scope })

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
      // trigger 记为本层分支：点它算层内交互，开合交给 trigger 自己切换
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
  service.refs.set('getTriggerEl', () => trigger)
  service.refs.set('getFloatingEl', () => positioner)
  service.refs.set('getContentEl', () => content)

  const render = (): void => {
    const api = connectCascader(service, normalizeProps)
    spread(root, api.getRootProps() as Record<string, unknown>)
    spread(label, api.getLabelProps() as Record<string, unknown>)
    spread(trigger, api.getTriggerProps() as Record<string, unknown>)
    spread(valueText, api.getValueTextProps() as Record<string, unknown>)
    valueText.textContent = api.displayText
    spread(indicator, api.getIndicatorProps() as Record<string, unknown>)
    spread(clear, api.getClearTriggerProps() as Record<string, unknown>)
    spread(positioner, api.getPositionerProps() as Record<string, unknown>)
    spread(content, api.getContentProps() as Record<string, unknown>)
    columns.forEach((el, level) => spread(el, api.getColumnProps({ level }) as Record<string, unknown>))
    for (const [value, els] of items) {
      const item = { value }
      spread(els.item, api.getItemProps(item) as Record<string, unknown>)
      spread(els.text, api.getItemTextProps(item) as Record<string, unknown>)
      spread(els.indicator, api.getItemIndicatorProps(item) as Record<string, unknown>)
    }
  }

  runtime.start()
  // 任一 cell 变化即重渲，与两个适配器同语义（受控时内部不写值，因此也不会重渲——
  // 那一路要宿主自己写回 props，由 setProps 承担）
  runtime.subscribe(render)
  render()

  return {
    api: () => connectCascader(service, normalizeProps),
    config,
    presence,
    trigger: trigger as HTMLButtonElement,
    valueText,
    clear: clear as HTMLButtonElement,
    content,
    positioner,
    position: () => service.context.get('position'),
    setRef: (key, value) => service.refs.set(key, value),
    inputValue: () => service.context.get('inputValue'),
    column: level => columns[level]!,
    item: value => items.get(value)!,
    removeItem: (value) => {
      items.get(value)!.item.remove()
      items.delete(value)
      render()
    },
    focusAnchor: () => {
      const path = service.context.get('focusedPath')
      const value = path?.[path.length - 1]
      if (value != null)
        items.get(value)?.item.focus()
    },
    send: event => service.send(event),
    setProps: (next) => {
      props.set({ ...props.get(), ...next })
      render()
    },
    state: () => service.state.get(),
    value: () => service.context.get('value'),
    activePath: () => service.context.get('activePath'),
    focusedPath: () => service.context.get('focusedPath'),
    shownColumns: () => columns
      .map((el, level) => (el.hasAttribute('hidden') ? -1 : level))
      .filter(level => level >= 0),
    shownItems: level => [...columns[level]!.children]
      .filter(el => !el.hasAttribute('hidden'))
      .map(el => el.getAttribute('data-value') ?? '?'),
    tabStops: () => [...root.querySelectorAll<HTMLElement>('[data-scope="cascader"]')]
      .filter(el => el.getAttribute('tabindex') === '0')
      .map(el => el.getAttribute('data-part') ?? '?'),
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

function hover(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent('pointerenter', { bubbles: true, cancelable: true }))
}

/** 当下持有焦点的元素，按键一律从它发出（键盘处理器在 content 上收口，靠冒泡）。 */
function active(): HTMLElement {
  return (document.activeElement as HTMLElement | null) ?? document.body
}

function focusedValue(): string | null {
  return document.activeElement?.getAttribute('data-value') ?? null
}

afterEach(() => {
  for (const runtime of runtimes.splice(0)) runtime.stop()
  document.body.innerHTML = ''
})

describe('开合与受控', () => {
  it('默认收起，defaultOpen 决定初态', () => {
    expect(mount().state()).toBe('closed')
    expect(mount({ defaultOpen: true }).state()).toBe('open')
  })

  it('点 trigger 开合并通知；收起态 content 带 hidden、展开后摘掉', () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    expect(h.content.hasAttribute('hidden')).toBe(true)
    expect(h.trigger.getAttribute('aria-expanded')).toBe('false')

    click(h.trigger)
    expect(h.state()).toBe('open')
    expect(h.content.hasAttribute('hidden')).toBe(false)
    expect(h.trigger.getAttribute('aria-expanded')).toBe('true')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: true })

    click(h.trigger)
    expect(h.state()).toBe('closed')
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

  it('trigger 上的确认键与上下键都展开，且被吞掉不再合成一次 click', () => {
    const h = mount()
    const event = press(h.trigger, 'Enter')
    expect(h.state()).toBe('open')
    expect(event.defaultPrevented).toBe(true)
  })
})

describe('多选标签', () => {
  const XIHU = ['zhejiang', 'hangzhou', 'xihu']
  const YUHANG = ['zhejiang', 'hangzhou', 'yuhang']
  const XUANWU = ['jiangsu', 'nanjing', 'xuanwu']
  const MACAU = ['macau']

  it('已选路径按选中先后排成标签，文字是整条路径按 separator 连缀；maxTagCount 之外的折进 +N', () => {
    const h = mount({ multiple: true, defaultValue: [XIHU, XUANWU, MACAU], maxTagCount: 2, separator: ' > ' })
    expect(h.api().tags).toEqual([
      { path: XIHU, key: JSON.stringify(XIHU), label: 'Zhejiang > Hangzhou > Xihu' },
      { path: XUANWU, key: JSON.stringify(XUANWU), label: 'Jiangsu > Nanjing > Xuanwu' },
    ])
    expect(h.api().overflowCount).toBe(1)
    expect(h.api().overflowText).toBe('+1')
  })

  it('不给 maxTagCount 时最多摆 3 枚；+N 的文字走 translations.overflowTag', () => {
    const h = mount({
      multiple: true,
      defaultValue: [XIHU, YUHANG, XUANWU, MACAU],
      translations: { overflowTag: count => `还有 ${count} 项` },
    })
    expect(h.api().tags).toHaveLength(3)
    expect(h.api().getOverflowTagProps()).toMatchObject({ 'data-scope': 'tag', 'data-count': '1' })
    expect(h.api().overflowText).toBe('还有 1 项')
  })

  it('标签行投影标签行家族，无选中时收起；每枚标签是 tag 的 root，data-value 是路径的比较键', () => {
    const h = mount({ multiple: true, variant: 'subtle' })
    expect(h.api().getTagListProps()).toMatchObject({ 'data-xh-tag-list': '', 'hidden': true })
    h.api().setValue([XIHU])
    expect((h.api().getTagListProps() as Record<string, unknown>).hidden).toBeUndefined()
    expect(h.api().getTagProps({ value: JSON.stringify(XIHU) })).toMatchObject({
      'data-scope': 'tag',
      'data-part': 'root',
      'data-value': JSON.stringify(XIHU),
      'data-variant': 'outline',
    })
  })

  it('删除钮可及名走 translations.deleteItem，拿到整条路径的文字；点它摘掉那条路径，只读时原生 disabled', () => {
    const h = mount({ multiple: true, defaultValue: [XIHU, MACAU], translations: { deleteItem: label => `移除 ${label}` } })
    const button = document.createElement('button')
    document.body.append(button)
    spread(button, h.api().getItemDeleteTriggerProps({ value: JSON.stringify(XIHU) }) as Record<string, unknown>)
    expect(button.getAttribute('aria-label')).toBe('移除 Zhejiang / Hangzhou / Xihu')
    click(button)
    expect(h.value()).toEqual([MACAU])
    button.remove()

    const ro = mount({ multiple: true, defaultValue: [XIHU], readOnly: true })
    expect(ro.api().getItemDeleteTriggerProps({ value: JSON.stringify(XIHU) })).toMatchObject({ disabled: true })
  })

  it('deselect 摘掉一条路径，其余保持选中先后', () => {
    const h = mount({ multiple: true, defaultValue: [XIHU, XUANWU, MACAU] })
    h.api().deselect(XUANWU)
    expect(h.value()).toEqual([XIHU, MACAU])
  })
})

describe('选中路径与回显', () => {
  it('单条路径是简写，内部一律归一成路径集合', () => {
    expect(mount({ defaultValue: ['zhejiang', 'hangzhou'] }).value()).toEqual([['zhejiang', 'hangzhou']])
    expect(mount({ defaultValue: [['zhejiang'], ['jiangsu']], multiple: true }).value())
      .toEqual([['zhejiang'], ['jiangsu']])
    expect(mount().value()).toEqual([])
  })

  it('value-text 显示的是整条路径，分隔符可换', () => {
    const h = mount({ defaultValue: ['zhejiang', 'hangzhou', 'xihu'] })
    expect(h.api().valueText).toBe('Zhejiang / Hangzhou / Xihu')
    expect(h.valueText.textContent).toBe('Zhejiang / Hangzhou / Xihu')
    h.setProps({ separator: ' > ' })
    expect(h.api().valueText).toBe('Zhejiang > Hangzhou > Xihu')
  })

  it('无选中时显示 placeholder，并把 data-placeholder 打在 trigger 与 value-text 上', () => {
    const h = mount({ placeholder: '请选择' })
    expect(h.api().valueText).toBeNull()
    expect(h.api().displayText).toBe('请选择')
    expect(h.trigger.getAttribute('data-placeholder')).toBe('')
    expect(h.valueText.getAttribute('data-placeholder')).toBe('')
  })

  it('多选把多条路径连成一串；valuePath 只报第一条', () => {
    const h = mount({ multiple: true, defaultValue: [['zhejiang', 'hangzhou'], ['macau']] })
    expect(h.api().displayText).toBe('Zhejiang / Hangzhou, Macau')
    expect(h.api().valuePath).toEqual(['zhejiang', 'hangzhou'])
  })

  it('setValue 单选截断到一条、多选按内容去重', () => {
    const single = mount()
    single.api().setValue([['macau'], ['taiwan']])
    expect(single.value()).toEqual([['macau']])

    const multi = mount({ multiple: true })
    multi.api().setValue([['macau'], ['macau'], ['taiwan']])
    expect(multi.value()).toEqual([['macau'], ['taiwan']])
  })
})

describe('列的展开与截断', () => {
  it('指针展开且无选中值：不落锚点也不铺列，Tab 位由根列兜底', () => {
    const h = mount()
    click(h.trigger)
    expect(h.focusedPath()).toBeNull()
    expect(h.activePath()).toEqual([])
    expect(h.shownColumns()).toEqual([0])
    expect(h.item('zhejiang').item.getAttribute('data-highlighted')).toBeNull()
    // 根列是 role=listbox 且有名字，读屏据此进焦点模式；无角色的浮层壳接不了这个班
    expect(h.column(0).getAttribute('tabindex')).toBe('0')
    expect(h.content.getAttribute('tabindex')).toBe('-1')
  })

  it('键盘展开（Enter）且无选中值：锚点落到首个条目但不带出它的子列', () => {
    const h = mount()
    press(h.trigger, 'Enter')
    expect(h.focusedPath()).toEqual(['zhejiang'])
    expect(h.activePath()).toEqual([])
    expect(h.shownColumns()).toEqual([0])
    expect(h.item('zhejiang').item.getAttribute('data-highlighted')).toBe('')
    expect(h.item('zhejiang').item.getAttribute('data-in-path')).toBeNull()
  })

  it('首个条目是叶子时只开根列', () => {
    const h = mount({ collection: [{ value: 'macau', label: 'Macau' }] })
    click(h.trigger)
    expect(h.shownColumns()).toEqual([0])
  })

  it('点靠左那一列的另一个条目，它右边原有的列全被砍掉', () => {
    const h = mount({ defaultOpen: true })
    click(h.item('zhejiang').item)
    click(h.item('hangzhou').item)
    expect(h.shownColumns()).toEqual([0, 1, 2])
    expect(h.shownItems(2)).toEqual(['xihu', 'yuhang'])

    // 回到第 1 列另选一个：第 2 列换成它的子节点，第 3 列（本例中已无）不再存在
    click(h.item('ningbo').item)
    expect(h.activePath()).toEqual(['zhejiang', 'ningbo'])
    expect(h.shownItems(2)).toEqual(['jiangbei'])

    // 回到第 0 列另选一个：第 1 列换内容，第 2 列整列消失
    click(h.item('jiangsu').item)
    expect(h.activePath()).toEqual(['jiangsu'])
    expect(h.shownColumns()).toEqual([0, 1])
    expect(h.shownItems(1)).toEqual(['nanjing'])
  })

  it('点叶子不开新列：空 children 的条目也是叶子', () => {
    const h = mount({ defaultOpen: true })
    click(h.item('taiwan').item)
    expect(h.shownColumns()).toEqual([0])
    expect(h.item('taiwan').item.getAttribute('aria-haspopup')).toBeNull()
    expect(h.item('taiwan').item.getAttribute('data-branch')).toBeNull()
    expect(h.item('zhejiang').item.getAttribute('aria-haspopup')).toBe('listbox')
    expect(h.item('zhejiang').item.getAttribute('data-branch')).toBe('')
  })

  it('展开路径上的条目带 data-in-path，被砍掉的那些一并复位', () => {
    const h = mount({ defaultOpen: true })
    click(h.item('zhejiang').item)
    expect(h.item('zhejiang').item.getAttribute('data-in-path')).toBe('')

    click(h.item('jiangsu').item)
    expect(h.item('zhejiang').item.getAttribute('data-in-path')).toBeNull()
    expect(h.item('jiangsu').item.getAttribute('data-in-path')).toBe('')
  })

  it('条目不带 aria-expanded：option 不收这个属性，展开与否只留在 data-in-path 上', () => {
    const h = mount({ defaultOpen: true })
    click(h.item('zhejiang').item)
    for (const value of ['zhejiang', 'taiwan', 'hangzhou'])
      expect(h.item(value).item.hasAttribute('aria-expanded')).toBe(false)
  })

  it('收起的列与条目只是带 hidden，作者节点一个都没被卸载', () => {
    const h = mount({ defaultOpen: true })
    expect(h.column(2).hasAttribute('hidden')).toBe(true)
    expect(h.item('xihu').item.hasAttribute('hidden')).toBe(true)
    expect(h.item('xihu').item.isConnected).toBe(true)
    click(h.item('zhejiang').item)
    click(h.item('hangzhou').item)
    expect(h.column(2).hasAttribute('hidden')).toBe(false)
    expect(h.item('xihu').item.hasAttribute('hidden')).toBe(false)
    // 同一层里不属于当前父节点的那些照样收着
    expect(h.item('nanjing').item.hasAttribute('hidden')).toBe(true)
  })

  it('收起态展开路径是空的：只有根列与它的条目露着，深层的列与条目全收着', () => {
    const h = mount({ defaultValue: ['zhejiang', 'hangzhou', 'xihu'] })
    expect(h.activePath()).toEqual([])
    expect(h.shownColumns()).toEqual([0])
    expect(h.shownItems(0)).toEqual(['zhejiang', 'jiangsu', 'taiwan', 'macau'])
    expect(h.item('hangzhou').item.hasAttribute('hidden')).toBe(true)
    expect(h.item('xihu').item.hasAttribute('hidden')).toBe(true)
  })

  it('展开时把列一路铺到选中路径上，焦点落在末项', () => {
    const h = mount({ defaultValue: ['zhejiang', 'hangzhou', 'xihu'] })
    click(h.trigger)
    expect(h.activePath()).toEqual(['zhejiang', 'hangzhou', 'xihu'])
    expect(h.focusedPath()).toEqual(['zhejiang', 'hangzhou', 'xihu'])
    expect(h.shownColumns()).toEqual([0, 1, 2])
  })

  it('选中路径过期（数据换了走不通）时退回它走得到的那一列的首项', () => {
    const h = mount({ defaultValue: ['zhejiang', 'ghost'] })
    click(h.trigger)
    expect(h.focusedPath()).toEqual(['zhejiang', 'hangzhou'])
    expect(h.activePath()).toEqual(['zhejiang', 'hangzhou'])
  })

  it('选中条目自己禁用时落点退回本列首项，展开路径跟着落点走而不是跟着选中值走', () => {
    const h = mount({ defaultValue: ['zhejiang', 'wenzhou'] })
    click(h.trigger)
    expect(h.focusedPath()).toEqual(['zhejiang', 'hangzhou'])
    expect(h.activePath()).toEqual(['zhejiang', 'hangzhou'])
  })

  it('setActivePath 直接改展开路径，不碰选中值', () => {
    const h = mount({ defaultOpen: true })
    h.api().setActivePath(['jiangsu', 'nanjing'])
    expect(h.shownColumns()).toEqual([0, 1, 2])
    expect(h.shownItems(2)).toEqual(['xuanwu'])
    expect(h.value()).toEqual([])
  })
})

describe('悬停展开', () => {
  it('expandOnHover：划过条目就开子列，但不抢键盘焦点', () => {
    const h = mount({ defaultOpen: true, expandOnHover: true })
    const before = h.focusedPath()
    hover(h.item('jiangsu').item)
    expect(h.activePath()).toEqual(['jiangsu'])
    expect(h.shownItems(1)).toEqual(['nanjing'])
    expect(h.focusedPath()).toEqual(before)
  })

  it('不开 expandOnHover（缺省）时划过不改变任何列', () => {
    const h = mount({ defaultOpen: true })
    click(h.item('zhejiang').item)
    hover(h.item('jiangsu').item)
    expect(h.activePath()).toEqual(['zhejiang'])
    expect(h.shownItems(1)).toEqual(['hangzhou', 'ningbo', 'wenzhou'])
  })

  it('悬停禁用条目不改列', () => {
    const h = mount({ defaultOpen: true, expandOnHover: true })
    hover(h.item('zhejiang').item)
    hover(h.item('wenzhou').item)
    expect(h.activePath()).toEqual(['zhejiang'])
  })
})

describe('键盘：列内走、进子列、回上一列', () => {
  it('上下键只在当前这一列里走，禁用条目跳过', () => {
    const h = mount()
    press(h.trigger, 'Enter')
    h.focusAnchor()
    expect(focusedValue()).toBe('zhejiang')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('jiangsu')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('taiwan')
    press(active(), 'End')
    expect(focusedValue()).toBe('macau')
    // loop 默认开，末项回绕到首项
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('zhejiang')
    press(active(), 'Home')
    expect(focusedValue()).toBe('zhejiang')
  })

  it('loop=false 时首尾不回绕', () => {
    const h = mount({ loop: false })
    press(h.trigger, 'Enter')
    h.focusAnchor()
    press(active(), 'ArrowUp')
    expect(focusedValue()).toBe('zhejiang')
    expect(h.state()).toBe('open')
  })

  it('右键先把子列铺到焦点条目上，再按一次才走进去；左键退回上一列并把当前列收掉', () => {
    const h = mount()
    press(h.trigger, 'Enter')
    h.focusAnchor()
    expect(h.shownColumns()).toEqual([0])
    press(active(), 'ArrowRight')
    expect(focusedValue()).toBe('zhejiang')
    expect(h.activePath()).toEqual(['zhejiang'])
    expect(h.shownColumns()).toEqual([0, 1])

    press(active(), 'ArrowRight')
    expect(focusedValue()).toBe('hangzhou')
    expect(h.activePath()).toEqual(['zhejiang', 'hangzhou'])
    expect(h.shownColumns()).toEqual([0, 1, 2])

    press(active(), 'ArrowLeft')
    expect(focusedValue()).toBe('zhejiang')
    expect(h.activePath()).toEqual(['zhejiang'])
    expect(h.shownColumns()).toEqual([0, 1])
  })

  it('上下键走到别的条目时，它右边原有的列跟着换成新条目的子列', () => {
    const h = mount()
    press(h.trigger, 'Enter')
    h.focusAnchor()
    press(active(), 'ArrowRight')
    press(active(), 'ArrowRight')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('ningbo')
    expect(h.shownItems(2)).toEqual(['jiangbei'])
  })

  it('叶子上的右键与根列上的左键都不吞，放行给页面', () => {
    const h = mount()
    press(h.trigger, 'Enter')
    h.focusAnchor()
    const back = press(active(), 'ArrowLeft')
    expect(back.defaultPrevented).toBe(false)
    expect(focusedValue()).toBe('zhejiang')

    press(active(), 'ArrowDown')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('taiwan')
    const into = press(active(), 'ArrowRight')
    expect(into.defaultPrevented).toBe(false)
    expect(focusedValue()).toBe('taiwan')
  })

  it('dir=rtl 把左右键整体对调', () => {
    const h = mount({ dir: 'rtl' })
    press(h.trigger, 'Enter')
    h.focusAnchor()
    press(active(), 'ArrowLeft')
    expect(focusedValue()).toBe('zhejiang')
    expect(h.activePath()).toEqual(['zhejiang'])
    press(active(), 'ArrowLeft')
    expect(focusedValue()).toBe('hangzhou')
    press(active(), 'ArrowRight')
    expect(focusedValue()).toBe('zhejiang')
    expect(h.activePath()).toEqual(['zhejiang'])
  })

  it('tab 收起浮层但不吞键，焦点按序列自然离开', () => {
    const h = mount()
    press(h.trigger, 'Enter')
    h.focusAnchor()
    const event = press(active(), 'Tab')
    expect(event.defaultPrevented).toBe(false)
    expect(h.state()).toBe('closed')
  })

  it('带 Ctrl/Meta 的组合一概不归浮层管', () => {
    const h = mount()
    press(h.trigger, 'Enter')
    h.focusAnchor()
    const event = press(active(), 'ArrowDown', { ctrlKey: true })
    expect(event.defaultPrevented).toBe(false)
    expect(focusedValue()).toBe('zhejiang')
    expect(h.state()).toBe('open')
  })
})

describe('选中：叶子落值收起，分支看 changeOnSelect', () => {
  it('enter 选中叶子：落值、收起、先值后开合', () => {
    const onValueChange = vi.fn()
    const onOpenChange = vi.fn()
    const h = mount({ onValueChange, onOpenChange })
    press(h.trigger, 'Enter')
    h.focusAnchor()
    press(active(), 'ArrowRight')
    press(active(), 'ArrowRight')
    press(active(), 'ArrowRight')
    expect(focusedValue()).toBe('xihu')

    press(active(), 'Enter')
    expect(h.value()).toEqual([['zhejiang', 'hangzhou', 'xihu']])
    expect(h.state()).toBe('closed')
    expect(onValueChange).toHaveBeenLastCalledWith({ value: [['zhejiang', 'hangzhou', 'xihu']] })
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'selection' })
  })

  it('点叶子与 Enter 同语义', () => {
    const h = mount({ defaultOpen: true })
    click(h.item('macau').item)
    expect(h.value()).toEqual([['macau']])
    expect(h.state()).toBe('closed')
  })

  it('changeOnSelect 关（缺省）：点分支只展开子列，一个值都不落，浮层也不收起', () => {
    const onValueChange = vi.fn()
    const h = mount({ defaultOpen: true, onValueChange })
    click(h.item('zhejiang').item)
    expect(h.value()).toEqual([])
    expect(onValueChange).not.toHaveBeenCalled()
    expect(h.state()).toBe('open')
    expect(h.shownColumns()).toEqual([0, 1])
  })

  it('changeOnSelect 开：点分支同时落值，但浮层仍不收起（还要接着往右挑）', () => {
    const h = mount({ defaultOpen: true, changeOnSelect: true })
    click(h.item('zhejiang').item)
    expect(h.value()).toEqual([['zhejiang']])
    expect(h.state()).toBe('open')
    expect(h.valueText.textContent).toBe('Zhejiang')

    click(h.item('hangzhou').item)
    expect(h.value()).toEqual([['zhejiang', 'hangzhou']])
    expect(h.state()).toBe('open')
  })

  it('多选：确认键切换而不是替换，浮层不收起', () => {
    const h = mount({ defaultOpen: true, multiple: true })
    click(h.item('macau').item)
    expect(h.value()).toEqual([['macau']])
    expect(h.state()).toBe('open')
    click(h.item('taiwan').item)
    expect(h.value()).toEqual([['macau'], ['taiwan']])
    // 再点一次就取消掉
    click(h.item('macau').item)
    expect(h.value()).toEqual([['taiwan']])
    expect(h.column(0).getAttribute('aria-multiselectable')).toBe('true')
  })

  it('选中的是整条路径而不是末项：同名末项落在别的路径上不算选中', () => {
    const h = mount({ defaultValue: ['zhejiang', 'hangzhou'] })
    expect(h.api().isSelected('hangzhou')).toBe(true)
    expect(h.api().isSelected('ningbo')).toBe(false)
    expect(h.item('hangzhou').item.getAttribute('aria-selected')).toBe('true')
    expect(h.item('ningbo').item.getAttribute('aria-selected')).toBe('false')
  })

  it('受控 value：点条目只发意图不自改选中态，宿主写回后才切换', () => {
    const onValueChange = vi.fn()
    const h = mount({ defaultOpen: true, value: ['macau'], onValueChange })
    click(h.item('taiwan').item)
    expect(h.value()).toEqual([['macau']])
    expect(onValueChange).toHaveBeenLastCalledWith({ value: [['taiwan']] })

    h.setProps({ value: ['taiwan'] })
    expect(h.value()).toEqual([['taiwan']])
    expect(onValueChange).toHaveBeenCalledTimes(1)
  })
})

describe('禁用、只读与清空', () => {
  it('禁用条目点不动，但它仍带 aria-disabled、绝不输出原生 disabled，也仍可聚焦', () => {
    const h = mount({ defaultOpen: true, changeOnSelect: true })
    click(h.item('zhejiang').item)
    const wenzhou = h.item('wenzhou').item
    expect(wenzhou.getAttribute('aria-disabled')).toBe('true')
    expect(wenzhou.hasAttribute('disabled')).toBe(false)
    expect(wenzhou.getAttribute('tabindex')).toBe('-1')

    const before = h.value()
    click(wenzhou)
    expect(h.value()).toEqual(before)

    // 焦点是事实不是许可：停上去之后方向键从它起步
    wenzhou.focus()
    expect(h.focusedPath()).toEqual(['zhejiang', 'wenzhou'])
    press(active(), 'ArrowUp')
    expect(focusedValue()).toBe('ningbo')
  })

  it('整控件禁用：trigger 用原生 disabled，浮层展不开，条目一律 aria-disabled', () => {
    const h = mount({ disabled: true, defaultValue: ['macau'] })
    expect(h.trigger.hasAttribute('disabled')).toBe(true)
    // 原生 disabled 的按钮上 click() 会被激活行为短路，手工派一次才碰得到守卫
    click(h.trigger)
    expect(h.state()).toBe('closed')
    expect(h.item('macau').item.getAttribute('aria-disabled')).toBe('true')
    expect(h.clear.hasAttribute('hidden')).toBe(true)
    expect(h.clear.hasAttribute('disabled')).toBe(false)
  })

  it('只读：浮层照常展开、列照常浏览，但选中值改不动、也清不掉', () => {
    const h = mount({ readOnly: true, defaultValue: ['macau'] })
    click(h.trigger)
    expect(h.state()).toBe('open')
    expect(h.trigger.getAttribute('aria-readonly')).toBe('true')
    click(h.item('taiwan').item)
    expect(h.value()).toEqual([['macau']])
    expect(h.clear.hasAttribute('hidden')).toBe(true)
    expect(h.clear.hasAttribute('disabled')).toBe(false)
    // 只读时键盘清空也走不通
    press(h.trigger, 'Delete')
    press(h.trigger, 'Backspace')
    expect(h.value()).toEqual([['macau']])
    // 浏览不受影响
    press(active(), 'ArrowRight')
    expect(h.shownColumns()).toEqual([0])
  })

  it('清空按钮：按下不把焦点从 trigger 挪走，清完值归零、按钮自己随之收起', () => {
    const h = mount({ defaultValue: ['zhejiang', 'hangzhou'], placeholder: '请选择' })
    expect(h.clear.hasAttribute('hidden')).toBe(false)
    expect(h.clear.hasAttribute('disabled')).toBe(false)
    expect(h.clear.hasAttribute('aria-hidden')).toBe(false)
    expect(h.clear.getAttribute('aria-label')).toBe('Clear')
    expect(h.clear.getAttribute('tabindex')).toBe('-1')
    const down = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 })
    h.clear.dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)

    click(h.clear)
    expect(h.value()).toEqual([])
    expect(h.valueText.textContent).toBe('请选择')
    expect(h.clear.hasAttribute('hidden')).toBe(true)
    expect(h.clear.hasAttribute('disabled')).toBe(false)
    expect(document.activeElement).toBe(h.trigger)
  })

  it('delete 在 trigger 上清空全部，浮层不展开', () => {
    const h = mount({ multiple: true, defaultValue: [['macau'], ['taiwan']] })
    h.trigger.focus()
    const event = press(h.trigger, 'Delete')
    expect(event.defaultPrevented).toBe(true)
    expect(h.value()).toEqual([])
    expect(h.state()).toBe('closed')
    expect(h.clear.hasAttribute('hidden')).toBe(true)
  })

  it('backspace 在 trigger 上：单选清空，多选去掉最后一个', () => {
    const multi = mount({ multiple: true, defaultValue: [['macau'], ['taiwan']] })
    press(multi.trigger, 'Backspace')
    expect(multi.value()).toEqual([['macau']])
    press(multi.trigger, 'Backspace')
    expect(multi.value()).toEqual([])
    expect(multi.state()).toBe('closed')

    const single = mount({ defaultValue: ['zhejiang', 'hangzhou'] })
    press(single.trigger, 'Backspace')
    expect(single.value()).toEqual([])
  })

  it('无值时 Delete / Backspace 在 trigger 上不吞键', () => {
    const h = mount()
    expect(press(h.trigger, 'Delete').defaultPrevented).toBe(false)
    expect(press(h.trigger, 'Backspace').defaultPrevented).toBe(false)
    expect(h.state()).toBe('closed')
  })
})

describe('roving tabindex 与 ARIA 骨架', () => {
  it('收起态整个控件只剩 trigger 一个入口；指针展开由根列兜底 Tab 位，键盘展开由锚点条目认领', () => {
    const pointer = mount()
    expect(pointer.tabStops()).toEqual([])
    click(pointer.trigger)
    expect(pointer.tabStops()).toEqual(['column'])

    const keyboard = mount()
    press(keyboard.trigger, 'Enter')
    expect(keyboard.tabStops()).toEqual(['item'])
    expect(keyboard.item('zhejiang').item.getAttribute('tabindex')).toBe('0')
    expect(keyboard.item('jiangsu').item.getAttribute('tabindex')).toBe('-1')
  })

  it('数据空到一个条目都没有时，由 content 兜底进 Tab 序列', () => {
    const h = mount({ collection: [], defaultOpen: true })
    expect(h.focusedPath()).toBeNull()
    expect(h.content.getAttribute('tabindex')).toBe('0')
  })

  it('持有焦点的条目被移出 DOM：锚点重挑，Tab 位不会一个都不剩', () => {
    // 带选中值挂载，锚点才有初始落点（无选中的指针展开本就无锚点可丢）
    const h = mount({ defaultOpen: true, defaultValue: ['zhejiang'] })
    expect(h.focusedPath()).toEqual(['zhejiang'])
    h.removeItem('zhejiang')
    h.send({ type: 'ITEM.LOST' })
    expect(h.focusedPath()).toEqual(['zhejiang'])
    // 条目没了但锚点仍指得回 collection：换一份没有它的数据，锚点才真的挪走
    h.setProps({ collection: COLLECTION.slice(1) })
    h.send({ type: 'ITEM.LOST' })
    expect(h.focusedPath()).toEqual(['jiangsu'])
  })

  /** 一路走进杭州那一列、焦点停在余杭上，再换上一份数据并摘掉 gone 列出的条目。 */
  async function browseAndLose(collection: CascaderNode[], gone: readonly string[]): Promise<Harness> {
    const h = mount()
    press(h.trigger, 'Enter')
    h.focusAnchor()
    h.send({ type: 'ITEM.FOCUS', level: 0, value: 'zhejiang' })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    h.send({ type: 'ITEM.FOCUS', level: 1, value: 'hangzhou' })
    h.send({ type: 'ITEM.FOCUS', level: 2, value: 'yuhang' })
    h.focusAnchor()
    expect(h.focusedPath()).toEqual(['zhejiang', 'hangzhou', 'yuhang'])
    expect(document.activeElement).toBe(h.item('yuhang').item)
    h.setProps({ collection })
    for (const value of gone)
      h.removeItem(value)
    h.send({ type: 'ITEM.LOST' })
    await tick()
    return h
  }

  it('深处那一列的条目被移走：焦点留在同一列，已经展开的列不收', async () => {
    const h = await browseAndLose([{ value: 'zhejiang', children: [{ value: 'hangzhou', children: [{ value: 'xihu' }] }] }, COLLECTION[1]!], ['yuhang'])
    expect(h.focusedPath()).toEqual(['zhejiang', 'hangzhou', 'xihu'])
    expect(document.activeElement).toBe(h.item('xihu').item)
    expect(h.column(2).hasAttribute('hidden')).toBe(false)
  })

  it('那一列整列没了：退回上一列、落在原来的父条目上', async () => {
    const h = await browseAndLose([{ value: 'zhejiang', children: [{ value: 'ningbo' }, { value: 'hangzhou' }] }, COLLECTION[1]!], ['xihu', 'yuhang'])
    expect(h.focusedPath()).toEqual(['zhejiang', 'hangzhou'])
    expect(document.activeElement).toBe(h.item('hangzhou').item)
  })

  it('数据整份清空：焦点交给 content，不留在页面上', async () => {
    const h = await browseAndLose([], ['yuhang'])
    expect(h.focusedPath()).toBeNull()
    expect(document.activeElement).toBe(h.content)
  })

  it('悬停别的父项把焦点所在的列换掉：焦点退到仍开着的上一列，悬停展开的那一列不收', async () => {
    const h = mount()
    press(h.trigger, 'Enter')
    h.send({ type: 'ITEM.FOCUS', level: 0, value: 'zhejiang' })
    h.send({ type: 'ITEM.FOCUS', level: 1, value: 'ningbo' })
    h.focusAnchor()
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'jiangsu' })
    h.removeItem('ningbo')
    h.send({ type: 'ITEM.LOST' })
    await tick()
    expect(h.focusedPath()).toEqual(['zhejiang'])
    expect(h.activePath()).toEqual(['jiangsu'])
    expect(document.activeElement).toBe(h.item('zhejiang').item)
  })

  it('没有锚点时的 ITEM.LOST 是误报：不凭空补一个锚点', () => {
    const h = mount()
    click(h.trigger)
    expect(h.focusedPath()).toBeNull()
    h.send({ type: 'ITEM.LOST' })
    expect(h.focusedPath()).toBeNull()
  })

  it('列是 listbox、条目是 option，层号与 id 都产出得出来', () => {
    const h = mount({ defaultOpen: true })
    click(h.item('zhejiang').item)
    expect(h.column(0).getAttribute('role')).toBe('listbox')
    expect(h.column(0).getAttribute('aria-orientation')).toBe('vertical')
    expect(h.column(0).getAttribute('aria-multiselectable')).toBe('false')
    expect(h.column(0).getAttribute('data-level')).toBe('0')
    expect(h.item('zhejiang').item.getAttribute('role')).toBe('option')
    expect(h.item('xihu').item.getAttribute('data-level')).toBe('2')
    // 子列的名字取展开它的那个条目，读屏才播报得出「浙江，列表」
    expect(h.column(1).getAttribute('aria-labelledby')).toBe(h.item('zhejiang').item.getAttribute('id'))
    expect(h.column(0).getAttribute('aria-labelledby')).not.toBe(h.column(1).getAttribute('aria-labelledby'))
    // 名字实打实指得到，子列不必再挂兜底
    expect(h.column(1).hasAttribute('aria-label')).toBe(false)
  })

  // 指针打开不预落锚点，焦点歇在根列上：那一刻读屏只报得出它的名字与角色
  it('根列的名字与 trigger 同源；两个名字部件都没渲染时退回可写的兜底名', () => {
    const h = mount({ defaultOpen: true, defaultValue: ['zhejiang'] })
    expect(h.column(0).getAttribute('aria-labelledby')).toBe(h.trigger.getAttribute('aria-labelledby'))
    expect(h.column(0).getAttribute('aria-label')).toBe('Options')
    h.setProps({ translations: { column: '省份' } })
    expect(h.column(0).getAttribute('aria-label')).toBe('省份')
  })

  it('trigger 扮演 combobox，名字取标题加当前值', () => {
    const h = mount({ labelled: true })
    expect(h.trigger.getAttribute('role')).toBe('combobox')
    expect(h.trigger.getAttribute('aria-haspopup')).toBe('listbox')
    expect(h.trigger.getAttribute('aria-controls')).toBe(h.content.getAttribute('id'))
    expect(h.trigger.getAttribute('aria-labelledby'))
      .toBe(`${h.trigger.getAttribute('aria-labelledby')!.split(' ')[0]} ${h.valueText.getAttribute('id')}`)
  })

  it('条目一系共用同一份状态标记，样式层各处对得上', () => {
    const h = mount({ defaultOpen: true, defaultValue: ['macau'] })
    const macau = h.item('macau')
    expect(macau.item.getAttribute('data-state')).toBe('checked')
    expect(macau.text.getAttribute('data-state')).toBe('checked')
    expect(macau.indicator.getAttribute('data-state')).toBe('checked')
    expect(macau.indicator.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('connectCascader 形态轴', () => {
  it('不写 variant 时 root、positioner 与 control 都落 outline；写 subtle 如实落', () => {
    const rootProps = (h: Harness): Record<string, unknown> => h.api().getRootProps() as Record<string, unknown>
    const controlProps = (h: Harness): Record<string, unknown> => h.api().getControlProps() as Record<string, unknown>
    const fallback = mount()
    expect(rootProps(fallback)['data-variant']).toBe('outline')
    expect(fallback.positioner.getAttribute('data-variant')).toBe('outline')
    expect(controlProps(fallback)['data-variant']).toBe('outline')
    const subtle = mount({ variant: 'subtle' })
    expect(rootProps(subtle)['data-variant']).toBe('subtle')
    expect(subtle.positioner.getAttribute('data-variant')).toBe('subtle')
    expect(controlProps(subtle)['data-variant']).toBe('subtle')
  })
})

describe('connectCascader 家族角色', () => {
  const controlProps = (h: Harness): Record<string, unknown> => h.api().getControlProps() as Record<string, unknown>

  it('control 投影 Field Chrome 的稳定角色与尺寸档（缺省 md），三个状态属性都在盒上', () => {
    const control = controlProps(mount({ readOnly: true, invalid: true }))
    expect(control['data-xh-field-chrome']).toBe('')
    expect(control['data-xh-field-size']).toBe('md')
    expect(control['data-readonly']).toBe('')
    expect(control['data-invalid']).toBe('')
    expect(controlProps(mount({ disabled: true }))['data-disabled']).toBe('')
    expect(controlProps(mount({ size: 'lg' }))['data-xh-field-size']).toBe('lg')
  })

  it('清空钮走 Action Control 的 field-inset ghost 档，按 has-value 显隐，尺寸档随 size 缺省 md', () => {
    const h = mount()
    expect(h.clear.getAttribute('data-xh-action-control')).toBe('')
    expect(h.clear.getAttribute('data-xh-action-profile')).toBe('field-inset')
    expect(h.clear.getAttribute('data-xh-action-variant')).toBe('ghost')
    expect(h.clear.getAttribute('data-xh-action-display')).toBe('has-value')
    expect(h.clear.getAttribute('data-xh-action-size')).toBe('md')
    expect(h.clear.hasAttribute('data-xh-action-has-value')).toBe(false)
    expect(mount({ defaultValue: ['macau'] }).clear.getAttribute('data-xh-action-has-value')).toBe('')
    expect(mount({ size: 'sm' }).clear.getAttribute('data-xh-action-size')).toBe('sm')
  })

  it('多选的选中标记是行首勾选框：落 check-lead 槽，级联半选在方框里画横杠；单选仍是行尾对号', () => {
    const h = mount({ multiple: true, cascade: true, defaultOpen: true, defaultValue: [['zhejiang', 'hangzhou', 'xihu']] })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    h.send({ type: 'ITEM.EXPAND', level: 1, value: 'hangzhou' })
    const xihu = h.item('xihu').indicator
    expect(xihu.getAttribute('data-xh-collection-slot')).toBe('check-lead')
    expect(xihu.getAttribute('data-xh-check-mark-profile')).toBe('box')
    expect(xihu.getAttribute('data-xh-check-mark')).toBe('checked')
    expect(h.item('yuhang').indicator.getAttribute('data-xh-check-mark')).toBe('unchecked')
    expect(h.item('hangzhou').indicator.getAttribute('data-xh-check-mark')).toBe('indeterminate')
    expect(xihu.getAttribute('aria-hidden')).toBe('true')
  })

  it('列内条目与搜索候选都投影 Collection Item 的 overlay 语境与尺寸档；正文与对号各落自己的槽', () => {
    const h = mount({ searchable: true })
    const macau = h.item('macau')
    expect(macau.item.getAttribute('data-xh-collection-item')).toBe('')
    expect(macau.item.getAttribute('data-xh-collection-size')).toBe('md')
    expect(macau.item.getAttribute('data-xh-collection-context')).toBe('overlay')
    expect(macau.text.getAttribute('data-xh-collection-slot')).toBe('text')
    expect(macau.indicator.getAttribute('data-xh-collection-slot')).toBe('indicator')
    expect(macau.indicator.hasAttribute('data-xh-check-mark')).toBe(false)
    const search = h.api().getSearchItemProps({ path: ['macau'] }) as Record<string, unknown>
    expect(search['data-xh-collection-item']).toBe('')
    expect(search['data-xh-collection-size']).toBe('md')
    expect(search['data-xh-collection-context']).toBe('overlay')
    expect(mount({ size: 'lg' }).item('macau').item.getAttribute('data-xh-collection-size')).toBe('lg')
  })
})

describe('空态占位', () => {
  const emptyProps = (h: Harness): Record<string, unknown> => h.api().getEmptyProps() as Record<string, unknown>
  const loadingProps = (h: Harness): Record<string, unknown> => h.api().getLoadingProps() as Record<string, unknown>

  it('collection 为空：content 标 data-empty，占位露面', () => {
    const h = mount({ collection: [], defaultOpen: true })
    expect(h.content.getAttribute('data-empty')).toBe('')
    expect(emptyProps(h).hidden).toBeUndefined()
  })

  it('有数据时占位收着，content 不标 data-empty', () => {
    const h = mount({ defaultOpen: true })
    expect(h.content.hasAttribute('data-empty')).toBe(false)
    expect(emptyProps(h).hidden).toBe(true)
  })

  it('首次取数且当前视图无候选：Loading 出面、Empty 让位，两者都是独立状态区', () => {
    const h = mount({ collection: [], defaultOpen: true, loading: true })
    expect(h.content.getAttribute('aria-busy')).toBe('true')
    expect(emptyProps(h)).toMatchObject({ role: 'status', hidden: true })
    expect(loadingProps(h)).toMatchObject({ role: 'status', hidden: undefined })
  })

  it('已有候选或祖先列时加载只报 aria-busy，不用状态块盖掉可操作内容', () => {
    const h = mount({ defaultOpen: true, loading: true })
    expect(h.content.getAttribute('aria-busy')).toBe('true')
    expect(loadingProps(h).hidden).toBe(true)
    expect(h.column(0).hasAttribute('hidden')).toBe(false)
    expect(h.item('zhejiang').item.hasAttribute('hidden')).toBe(false)
  })

  it('搜索视图看候选：无匹配时露面且候选列表标 data-empty，有匹配即收起', () => {
    const h = mount({ searchable: true, defaultOpen: true })
    h.send({ type: 'INPUT.CHANGE', value: '找不到的词' })
    expect((h.api().getSearchListProps() as Record<string, unknown>)['data-empty']).toBe('')
    expect(emptyProps(h).hidden).toBeUndefined()
    h.send({ type: 'INPUT.CHANGE', value: 'Xihu' })
    expect((h.api().getSearchListProps() as Record<string, unknown>)['data-empty']).toBeUndefined()
    expect(emptyProps(h).hidden).toBe(true)
  })

  it('文案默认英文，translations 逐键覆盖', () => {
    const h = mount()
    // 两个函数型文案单独验：toEqual 比不了函数的身份
    const { deleteItem, overflowTag, ...texts } = h.api().translations
    expect(texts).toEqual({ empty: 'No data', noMatch: 'No matches', loading: 'Loading', branchError: 'Could not load children', retry: 'Retry', column: 'Options', searchInput: 'Search', searchList: 'Search results', clearTrigger: 'Clear' })
    expect(deleteItem('Xihu')).toBe('Delete Xihu')
    expect(overflowTag(2)).toBe('+2')
    h.setProps({ translations: { empty: '暂无数据', loading: '正在加载', clearTrigger: '清空' } })
    expect(h.api().translations).toMatchObject({ empty: '暂无数据', noMatch: 'No matches', loading: '正在加载', column: 'Options', searchInput: 'Search', searchList: 'Search results', clearTrigger: '清空' })
    expect(h.clear.getAttribute('aria-label')).toBe('清空')
  })
})

describe('换搜索词后候选列表回到开头', () => {
  it('候选列表滚下去之后接着打字：滚回第一条；移动高亮不动滚动位置', async () => {
    const h = mount({ searchable: true, defaultOpen: true })
    h.send({ type: 'INPUT.CHANGE', value: 'H' })
    await tick()
    // 夹具不铺候选列表，照连接层给的 id 放一个
    const list = document.createElement('div')
    list.id = (h.api().getSearchListProps() as { id: string }).id
    h.content.append(list)

    list.scrollTop = 120
    h.send({ type: 'INPUT.CHANGE', value: 'Ha' })
    await tick()
    expect(list.scrollTop).toBe(0)

    list.scrollTop = 120
    h.send({ type: 'SEARCH.HIGHLIGHT', index: 1 })
    await tick()
    expect(list.scrollTop).toBe(120)
  })
})

describe('搜索候选与列项共用选择状态', () => {
  const searchProps = (h: Harness, path: string[]): Record<string, unknown> =>
    h.api().getSearchItemProps({ path }) as Record<string, unknown>

  it.each([
    { strategy: 'all', expected: ['zhejiang/hangzhou', 'zhejiang/hangzhou/xihu', 'zhejiang/hangzhou/yuhang'] },
    { strategy: 'parent', expected: ['zhejiang/hangzhou'] },
    { strategy: 'child', expected: ['zhejiang/hangzhou/xihu', 'zhejiang/hangzhou/yuhang'] },
  ] as const)('$strategy 收敛值仍让分支与叶候选显示 checked', ({ strategy, expected }) => {
    const h = mount({
      multiple: true,
      cascade: true,
      checkedStrategy: strategy,
      changeOnSelect: true,
      searchable: true,
      defaultOpen: true,
    })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    click(h.item('hangzhou').item)
    expect(h.value().map(path => path.join('/'))).toEqual(expected)

    h.send({ type: 'INPUT.CHANGE', value: 'Hangzhou' })
    for (const path of [
      ['zhejiang', 'hangzhou'],
      ['zhejiang', 'hangzhou', 'xihu'],
      ['zhejiang', 'hangzhou', 'yuhang'],
    ]) {
      const props = searchProps(h, path)
      expect(props['data-state']).toBe('checked')
      expect(props['aria-selected']).toBe('true')
      expect(props['aria-checked']).toBe('true')
    }
  })

  it('部分级联同时让列项与可搜索分支报告 indeterminate / mixed', () => {
    const h = mount({
      multiple: true,
      cascade: true,
      checkedStrategy: 'child',
      changeOnSelect: true,
      searchable: true,
      defaultOpen: true,
      defaultValue: [['zhejiang', 'hangzhou', 'xihu']],
    })
    h.send({ type: 'INPUT.CHANGE', value: 'Zhejiang' })

    expect(h.item('zhejiang').item.getAttribute('data-state')).toBe('indeterminate')
    const props = searchProps(h, ['zhejiang'])
    expect(props['data-state']).toBe('indeterminate')
    expect(props['aria-selected']).toBe('false')
    expect(props['aria-checked']).toBe('mixed')
  })

  it('节点禁用与整控件禁用都传给搜索候选，整控件禁用时不保留虚假高亮', () => {
    const nodeDisabled = mount({ searchable: true, defaultOpen: true })
    nodeDisabled.send({ type: 'INPUT.CHANGE', value: 'Wenzhou' })
    const nodeProps = searchProps(nodeDisabled, ['zhejiang', 'wenzhou'])
    expect(nodeProps['aria-disabled']).toBe('true')
    expect(nodeProps['data-disabled']).toBe('')

    nodeDisabled.setProps({ disabled: true })
    nodeDisabled.send({ type: 'INPUT.CHANGE', value: 'Xihu' })
    const props = searchProps(nodeDisabled, ['zhejiang', 'hangzhou', 'xihu'])
    expect(nodeDisabled.api().searchHighlightIndex).toBe(-1)
    expect(props['aria-disabled']).toBe('true')
    expect(props['data-disabled']).toBe('')
    expect(props['data-highlighted']).toBeUndefined()
  })
})

describe('自定义搜索匹配', () => {
  it('filter 接管匹配规则：拿到整条路径与逐段显示名，query 已 trim', () => {
    const seen: string[] = []
    const h = mount({
      searchable: true,
      defaultOpen: true,
      // 按路径上任一段的值前缀匹配：显示名里没有的写法也能搜到
      filter: (candidate, query) => {
        seen.push(query)
        return candidate.path.some(value => value.startsWith(query))
      },
    })
    h.send({ type: 'INPUT.CHANGE', value: '  xi ' })
    expect(h.api().searchResults.map(result => result.path.join('/'))).toEqual(['zhejiang/hangzhou/xihu'])
    expect(new Set(seen)).toEqual(new Set(['xi']))
    const candidate = h.api().searchResults[0]!
    expect(candidate.labels).toEqual(['Zhejiang', 'Hangzhou', 'Xihu'])
  })

  it('检索词为空不调用 filter，候选列表收起', () => {
    const filter = vi.fn(() => true)
    const h = mount({ searchable: true, defaultOpen: true, filter })
    h.send({ type: 'INPUT.CHANGE', value: '   ' })
    expect(filter).not.toHaveBeenCalled()
    expect(h.api().searching).toBe(false)
    expect(h.api().searchResults).toEqual([])
  })

  it('不给 filter 时照旧按整条路径的显示名连缀、大小写不敏感包含', () => {
    const h = mount({ searchable: true, defaultOpen: true })
    h.send({ type: 'INPUT.CHANGE', value: 'hangzhou/XI' })
    expect(h.api().searchResults.map(result => result.path.join('/'))).toEqual(['zhejiang/hangzhou/xihu'])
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

/** flush 在 vanilla 运行时是一枚微任务；消解层的交互再等一枚微任务武装。 */
function tick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0))
}

/** 等 n 帧：焦点域的落焦重试与归还都排在 rAF 上。 */
async function frames(n = 5): Promise<void> {
  for (let i = 0; i < n; i++)
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
}

function pointerDown(el: HTMLElement): void {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
}

const RESULT: PositionResult = { x: 12, y: 34, placement: 'bottom-start', hidden: false }

describe('懒分支', () => {
  const LAZY: CascaderNode[] = [
    { value: 'zhejiang', label: 'Zhejiang', hasChildren: true },
    { value: 'macau', label: 'Macau' },
  ]
  const CHILDREN: CascaderNode[] = [
    { value: 'hangzhou', label: 'Hangzhou' },
    { value: 'ningbo', label: 'Ningbo' },
  ]

  /** 可控的取数：每一次调用都留下 resolve / reject 与 signal，由用例决定何时兑现。 */
  function deferredLoader(): {
    loadChildren: NonNullable<Props['loadChildren']>
    calls: { path: string[], signal: AbortSignal, resolve: (children: CascaderNode[]) => void, reject: (error: unknown) => void }[]
  } {
    const calls: { path: string[], signal: AbortSignal, resolve: (children: CascaderNode[]) => void, reject: (error: unknown) => void }[] = []
    return {
      calls,
      loadChildren: ({ path, signal }) => new Promise<CascaderNode[]>((resolve, reject) => {
        calls.push({ path, signal, resolve, reject })
      }),
    }
  }

  it('没取回之前它照样是分支：展开路径走到它时右边开一列空列，静态层补上这一层', () => {
    const { loadChildren } = deferredLoader()
    const h = mount({ collection: LAZY, defaultOpen: true, loadChildren })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    expect(h.api().columns).toHaveLength(2)
    expect(h.api().columns[1]!.items).toEqual([])
    expect(h.api().levels.map(level => level.level)).toEqual([0, 1])
    expect(h.api().getItemProps({ value: 'zhejiang' })).toMatchObject({ 'aria-haspopup': 'listbox', 'data-branch': '' })
  })

  it('展开路径走到懒分支即开取：那一列报在途，取回后条目铺进列里、状态落 loaded、事件带整条路径', async () => {
    const { loadChildren, calls } = deferredLoader()
    const onBranchLoadStart = vi.fn()
    const onBranchLoad = vi.fn()
    const h = mount({ collection: LAZY, defaultOpen: true, loadChildren, onBranchLoadStart, onBranchLoad })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    await tick()
    expect(calls.map(call => call.path)).toEqual([['zhejiang']])
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'loading' })
    expect(onBranchLoadStart).toHaveBeenCalledWith(expect.objectContaining({ value: 'zhejiang', path: ['zhejiang'], reason: 'expand' }))
    expect(h.api().getColumnProps({ level: 1 })).toMatchObject({ 'aria-busy': 'true' })
    // 在途时这一列里只有状态提示，不是列表框：listbox 不许拥有 status / alert / button
    expect((h.api().getColumnProps({ level: 1 }) as Record<string, unknown>).role).toBeUndefined()
    expect((h.api().getBranchLoadingProps({ level: 1 }) as Record<string, unknown>).hidden).toBeUndefined()
    expect(h.api().getItemProps({ value: 'zhejiang' })).toMatchObject({ 'data-load-state': 'loading', 'data-loading': '' })

    calls[0]!.resolve(CHILDREN)
    await tick()
    expect(h.api().columns[1]!.items.map(item => item.value)).toEqual(['hangzhou', 'ningbo'])
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'loaded', empty: false })
    expect(onBranchLoad).toHaveBeenCalledWith(expect.objectContaining({ value: 'zhejiang', path: ['zhejiang'], children: CHILDREN }))
    expect(h.api().getBranchLoadingProps({ level: 1 })).toMatchObject({ hidden: true })
    expect(h.api().getColumnProps({ level: 1 })).toMatchObject({ role: 'listbox' })
    // 取回的条目照常可选，回显取得到名字
    h.api().select(['zhejiang', 'ningbo'])
    expect(h.api().valueText).toBe('Zhejiang / Ningbo')
  })

  it('取回空数组即成了叶子：不再开列，可以落值', async () => {
    const h = mount({ collection: LAZY, defaultOpen: true, loadChildren: () => [] })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    await tick()
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'loaded', empty: true })
    expect(h.api().columns).toHaveLength(1)
    h.api().select(['zhejiang'])
    expect(h.value()).toEqual([['zhejiang']])
  })

  it('失败时那一列给出提示与重试钮，事件保留原始 error；在父条目上按确认键重试，不落值', async () => {
    const { loadChildren, calls } = deferredLoader()
    const onBranchLoadError = vi.fn()
    const onBranchLoadStart = vi.fn()
    const h = mount({ collection: LAZY, defaultOpen: true, loadChildren, onBranchLoadError, onBranchLoadStart })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    await tick()
    const cause = new Error('network')
    calls[0]!.reject(cause)
    await tick()
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'error', error: cause })
    expect(onBranchLoadError).toHaveBeenCalledWith(expect.objectContaining({ value: 'zhejiang', path: ['zhejiang'], error: cause }))
    expect((h.api().getBranchErrorProps({ level: 1 }) as Record<string, unknown>).hidden).toBeUndefined()
    expect(h.api().getBranchRetryTriggerProps({ level: 1 })).toMatchObject({ 'type': 'button', 'tabindex': -1, 'aria-label': 'Retry' })

    click(h.item('zhejiang').item)
    await tick()
    expect(onBranchLoadStart).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'zhejiang', reason: 'retry' }))
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'loading' })
    expect(h.value()).toEqual([])
    calls[1]!.resolve(CHILDREN)
    await tick()
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'loaded', empty: false })
  })

  it('展开路径离开在途的懒分支即中止请求，迟到的兑现不写回也不发事件', async () => {
    const { loadChildren, calls } = deferredLoader()
    const onBranchLoad = vi.fn()
    const h = mount({ collection: LAZY, defaultOpen: true, loadChildren, onBranchLoad })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    await tick()
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'macau' })
    expect(calls[0]!.signal.aborted).toBe(true)
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'idle' })
    calls[0]!.resolve(CHILDREN)
    await tick()
    expect(onBranchLoad).not.toHaveBeenCalled()
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'idle' })
  })

  it('收起浮层中止在途请求', async () => {
    const { loadChildren, calls } = deferredLoader()
    const h = mount({ collection: LAZY, defaultOpen: true, loadChildren })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    await tick()
    h.send({ type: 'CLOSE' })
    expect(calls[0]!.signal.aborted).toBe(true)
  })

  it('没给 loadChildren 时懒分支直接落失败', () => {
    const h = mount({ collection: LAZY, defaultOpen: true })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    expect(h.api().branchLoadState('zhejiang')?.status).toBe('error')
  })

  it('collection 换了节点对象：旧结果作废，展开路径还停在它上面就重新取', async () => {
    const { loadChildren, calls } = deferredLoader()
    const h = mount({ collection: LAZY, defaultOpen: true, loadChildren })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    await tick()
    calls[0]!.resolve(CHILDREN)
    await tick()
    expect(h.api().columns[1]!.items).toHaveLength(2)
    h.setProps({ collection: [{ value: 'zhejiang', label: 'Zhejiang', hasChildren: true }, { value: 'macau', label: 'Macau' }] })
    await tick()
    expect(h.api().columns[1]!.items).toEqual([])
    expect(calls).toHaveLength(2)
    expect(h.api().branchLoadState('zhejiang')).toEqual({ status: 'loading' })
  })
})

describe('cascader 浮层定位', () => {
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

  it('定位锚在字段盒上，清空后焦点仍回触发按钮', async () => {
    const engine = fakeEngine()
    const h = mount({ defaultValue: ['zhejiang', 'hangzhou'] }, { position: engine.port })
    const control = document.createElement('div')
    document.body.append(control)
    h.setRef('getAnchorEl', () => control)
    h.send({ type: 'OPEN' })
    await tick()
    expect(engine.calls[0]!.anchor).toBe(control)
    h.send({ type: 'CLOSE' })
    click(h.clear)
    expect(document.activeElement).toBe(h.trigger)
    control.remove()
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

describe('cascader 真实退场资源', () => {
  it('逻辑关闭立即失活，Layer 与焦点域等 Presence 完成才释放；中途重开复用原登记', () => {
    const h = mount({ defaultOpen: true }, { withPresence: true })
    const presence = h.presence!
    const original = h.config.layerRegistry.list()[0]
    expect(original).toBeDefined()

    const leases: ExitLease[] = []
    const stopExit = presence.onBeforeExit(() => {
      leases.push(presence.claimExit(`cascader exit ${leases.length + 1}`))
    })
    h.send({ type: 'CLOSE' })
    const closing = h.api().getContentProps() as Record<string, unknown>
    expect(closing.inert).toBe(true)
    expect(closing['aria-hidden']).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])
    presence.update(false)
    expect(leases).toHaveLength(1)

    h.send({ type: 'OPEN' })
    expect(leases[0]!.settled).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])

    h.send({ type: 'CLOSE' })
    presence.update(false)
    expect(leases).toHaveLength(2)
    leases[1]!.done()
    expect(h.config.layerRegistry.list()).toHaveLength(0)

    stopExit()
    presence.dispose()
  })
})

describe('cascader 浮层的层与消解', () => {
  it('escape 收起并把关闭原因报成 esc', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.send({ type: 'OPEN' })
    await tick()
    press(document.body, 'Escape')
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'esc' })
  })

  it('escape 分两拍：搜索词还在就先清词回列视图，词已空才收浮层', async () => {
    const h = mount({ searchable: true })
    h.send({ type: 'OPEN' })
    await tick()
    h.send({ type: 'INPUT.CHANGE', value: 'Xihu' })
    press(document.body, 'Escape')
    expect(h.state()).toBe('open')
    expect(h.inputValue()).toBe('')
    press(document.body, 'Escape')
    expect(h.state()).toBe('closed')
  })

  it('层外按下指针收起并把关闭原因报成 interact-outside', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.send({ type: 'OPEN' })
    await tick()
    pointerDown(document.body)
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

describe('cascader 展开时的焦点', () => {
  it('有焦点锚点时焦点落在那个条目上，多列时落在锚点所在的那一列里', async () => {
    const h = mount({ defaultValue: ['zhejiang', 'hangzhou', 'xihu'] })
    h.send({ type: 'OPEN' })
    await frames()
    expect(h.focusedPath()).toEqual(['zhejiang', 'hangzhou', 'xihu'])
    expect(document.activeElement).toBe(h.item('xihu').item)
  })

  it('指针打开且无选中值：不落锚点，焦点歇在认领着 Tab 位的根列上', async () => {
    const h = mount()
    h.send({ type: 'OPEN' })
    await frames()
    expect(h.focusedPath()).toBeNull()
    expect(h.column(0).getAttribute('tabindex')).toBe('0')
    expect(document.activeElement).toBe(h.column(0))
  })

  it('一个条目都没有：根列让位给占位面，焦点落在兜底进 Tab 序列的 content 上', async () => {
    const h = mount({ collection: [] })
    h.send({ type: 'OPEN' })
    await frames()
    expect(h.focusedPath()).toBeNull()
    expect(h.content.getAttribute('tabindex')).toBe('0')
    expect(document.activeElement).toBe(h.content)
  })

  it('关掉之后焦点归还 trigger——展开之前焦点在 body 上也一样', async () => {
    const h = mount({ defaultValue: ['macau'] })
    expect(document.activeElement).toBe(document.body)
    h.send({ type: 'OPEN' })
    await frames()
    h.send({ type: 'CLOSE' })
    await frames()
    expect(document.activeElement).toBe(h.trigger)
  })

  it('tab 与层外交互关掉的那两路都把焦点让出去，不往回抢', async () => {
    const byTab = mount({ defaultValue: ['macau'] })
    byTab.send({ type: 'OPEN' })
    await frames()
    byTab.send({ type: 'CLOSE', src: 'tab' })
    await frames()
    expect(document.activeElement).not.toBe(byTab.trigger)

    const byOutside = mount({ defaultValue: ['macau'] })
    byOutside.send({ type: 'OPEN' })
    await frames()
    byOutside.send({ type: 'CLOSE', src: 'interact-outside' })
    await frames()
    expect(document.activeElement).not.toBe(byOutside.trigger)
  })
})

describe('按压通道：Space / Enter 与触屏按住投影 data-pressed，条目按 value、候选按路径键记，清空按钮只记部件', () => {
  type Dict = Record<string, unknown>
  const keyUp = (el: HTMLElement, key: string): void => {
    el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }))
  }
  const touch = (el: HTMLElement, type: 'pointerdown' | 'pointerup' | 'pointercancel'): void => {
    el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true, cancelable: true, button: 0 }))
  }
  const pressed = (el: HTMLElement): boolean => el.hasAttribute('data-pressed')
  const key = (name: string, repeat = false): KeyboardEvent => ({ key: name, repeat, isComposing: false, keyCode: 0, preventDefault: () => {}, stopPropagation: () => {} } as unknown as KeyboardEvent)
  const fire = (props: Dict, name: string, event: unknown): void => (props[name] as (e: unknown) => void)(event)
  const inputProps = (h: Harness): Dict => h.api().getInputProps() as Dict
  const searchProps = (h: Harness, path: string[]): Dict => h.api().getSearchItemProps({ path }) as Dict

  it('条目：keydown 在场、keyup 撤下；触屏按下在场、抬起或取消撤下；失焦撤下；鼠标按下不走这一路；分支按住期间列铺开也不松', () => {
    const h = mount({ defaultOpen: true })
    const zhejiang = h.item('zhejiang').item
    zhejiang.focus()
    expect(pressed(zhejiang)).toBe(false)
    press(zhejiang, ' ')
    expect(pressed(zhejiang)).toBe(true)
    // 分支：Space 铺开子列、浮层不收起，按压面一直在
    expect(h.shownColumns()).toEqual([0, 1])
    expect(pressed(h.item('hangzhou').item)).toBe(false)
    keyUp(zhejiang, ' ')
    expect(pressed(zhejiang)).toBe(false)
    press(zhejiang, 'Enter')
    expect(pressed(zhejiang)).toBe(true)
    zhejiang.dispatchEvent(new FocusEvent('blur'))
    expect(pressed(zhejiang)).toBe(false)
    touch(zhejiang, 'pointerdown')
    expect(pressed(zhejiang)).toBe(true)
    touch(zhejiang, 'pointerup')
    expect(pressed(zhejiang)).toBe(false)
    touch(zhejiang, 'pointerdown')
    touch(zhejiang, 'pointercancel')
    expect(pressed(zhejiang)).toBe(false)
    zhejiang.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true, cancelable: true }))
    expect(pressed(zhejiang)).toBe(false)
  })

  it('清空按钮：有值可清时投影同一副按压面，与条目互不串；另一个的 keyup 不把它松开', () => {
    const h = mount({ defaultOpen: true, defaultValue: ['macau'] })
    press(h.clear, ' ')
    expect(pressed(h.clear)).toBe(true)
    expect(pressed(h.item('macau').item)).toBe(false)
    keyUp(h.item('macau').item, ' ')
    expect(pressed(h.clear)).toBe(true)
    keyUp(h.clear, ' ')
    expect(pressed(h.clear)).toBe(false)
    // 触屏按下走的是带 preventDefault 的那份 pointerdown
    touch(h.clear, 'pointerdown')
    expect(pressed(h.clear)).toBe(true)
    touch(h.clear, 'pointercancel')
    expect(pressed(h.clear)).toBe(false)
    h.item('jiangsu').item.focus()
    press(h.item('jiangsu').item, ' ')
    expect(pressed(h.item('jiangsu').item)).toBe(true)
    expect(pressed(h.clear)).toBe(false)
    keyUp(h.clear, ' ')
    expect(pressed(h.item('jiangsu').item)).toBe(true)
  })

  it('检索候选：焦点恒在检索框，Enter 在检索框里按住即高亮候选在场、抬起或失焦撤下；触屏按下在候选自己身上', () => {
    // 受控展开：单选 Enter 即落值并发收起意图，宿主不写回就仍开着，按住的中间帧才看得见
    const h = mount({ searchable: true, open: true })
    h.send({ type: 'INPUT.CHANGE', value: 'zhejiang' })
    const xihu = ['zhejiang', 'hangzhou', 'xihu']
    const yuhang = ['zhejiang', 'hangzhou', 'yuhang']
    expect(h.api().searchHighlightIndex).toBe(0)
    expect(searchProps(h, xihu)['data-pressed']).toBeUndefined()
    fire(inputProps(h), 'onKeyDown', key('Enter'))
    expect(searchProps(h, xihu)['data-pressed']).toBe('')
    expect(searchProps(h, yuhang)['data-pressed']).toBeUndefined()
    expect(h.value()).toEqual([xihu])
    fire(inputProps(h), 'onKeyUp', key('Enter'))
    expect(searchProps(h, xihu)['data-pressed']).toBeUndefined()
    // 长按的重复 keydown 不再进
    fire(inputProps(h), 'onKeyDown', key('Enter', true))
    expect(searchProps(h, xihu)['data-pressed']).toBeUndefined()
    fire(inputProps(h), 'onKeyDown', key('Enter'))
    expect(searchProps(h, xihu)['data-pressed']).toBe('')
    fire(inputProps(h), 'onBlur', {})
    expect(searchProps(h, xihu)['data-pressed']).toBeUndefined()

    fire(searchProps(h, yuhang), 'onPointerDown', { pointerType: 'touch' })
    expect(searchProps(h, yuhang)['data-pressed']).toBe('')
    expect(searchProps(h, xihu)['data-pressed']).toBeUndefined()
    fire(searchProps(h, yuhang), 'onPointerUp', {})
    expect(searchProps(h, yuhang)['data-pressed']).toBeUndefined()
    fire(searchProps(h, yuhang), 'onPointerDown', { pointerType: 'mouse' })
    expect(searchProps(h, yuhang)['data-pressed']).toBeUndefined()
  })

  it('不进：禁用 / 只读 / 加载时三者都不进；没有值可清时清空按钮不进；条目与候选自身禁用不进', () => {
    for (const inert of [{ disabled: true }, { readOnly: true }, { loading: true }] as Partial<Props>[]) {
      const h = mount({ defaultOpen: true, defaultValue: ['macau'], searchable: true, ...inert })
      h.item('jiangsu').item.focus()
      press(h.item('jiangsu').item, ' ')
      press(h.clear, ' ')
      expect(pressed(h.item('jiangsu').item)).toBe(false)
      expect(pressed(h.clear)).toBe(false)
      h.send({ type: 'INPUT.CHANGE', value: 'zhejiang' })
      fire(inputProps(h), 'onKeyDown', key('Enter'))
      fire(searchProps(h, ['zhejiang', 'hangzhou', 'xihu']), 'onPointerDown', { pointerType: 'touch' })
      expect(searchProps(h, ['zhejiang', 'hangzhou', 'xihu'])['data-pressed']).toBeUndefined()
    }
    const empty = mount({ defaultOpen: true })
    press(empty.clear, ' ')
    expect(pressed(empty.clear)).toBe(false)

    const h = mount({ defaultOpen: true, searchable: true })
    click(h.item('zhejiang').item)
    press(h.item('wenzhou').item, ' ')
    touch(h.item('wenzhou').item, 'pointerdown')
    expect(pressed(h.item('wenzhou').item)).toBe(false)
    h.send({ type: 'INPUT.CHANGE', value: 'wenzhou' })
    fire(searchProps(h, ['zhejiang', 'wenzhou']), 'onPointerDown', { pointerType: 'touch' })
    expect(searchProps(h, ['zhejiang', 'wenzhou'])['data-pressed']).toBeUndefined()
  })

  it('浮层收起即松开：按住 Enter 选中叶子后条目随内容藏起，不会再来 keyup，按压面由机器收', () => {
    const h = mount({ defaultOpen: true })
    const macau = h.item('macau').item
    macau.focus()
    press(macau, 'Enter')
    expect(h.state()).toBe('closed')
    expect(h.value()).toEqual([['macau']])
    expect(pressed(macau)).toBe(false)
    // 检索候选同理
    const s = mount({ defaultOpen: true, searchable: true })
    s.send({ type: 'INPUT.CHANGE', value: 'macau' })
    fire(inputProps(s), 'onKeyDown', key('Enter'))
    expect(s.state()).toBe('closed')
    expect(searchProps(s, ['macau'])['data-pressed']).toBeUndefined()
  })

  it('按住途中转入禁用 / 只读 / 加载、或值被清空：按压面由机器自己收，不等 keyup', () => {
    for (const inert of [{ disabled: true }, { readOnly: true }, { loading: true }] as Partial<Props>[]) {
      const h = mount({ defaultOpen: true, defaultValue: ['macau'] })
      h.item('jiangsu').item.focus()
      press(h.item('jiangsu').item, ' ')
      expect(pressed(h.item('jiangsu').item)).toBe(true)
      h.setProps(inert)
      expect(pressed(h.item('jiangsu').item)).toBe(false)
    }
    const h = mount({ defaultValue: ['macau'] })
    press(h.clear, 'Enter')
    expect(pressed(h.clear)).toBe(true)
    click(h.clear)
    expect(h.value()).toEqual([])
    expect(pressed(h.clear)).toBe(false)
  })
})

describe('逐条语气', () => {
  it('写了 tone 的那条投影 data-tone，同列其余不带属性，且不向下传导', () => {
    const h = mount({
      collection: [
        { value: 'cn', label: '中国', tone: 'danger', children: [{ value: 'bj', label: '北京' }] },
        { value: 'us', label: '美国' },
      ],
    })
    expect((h.api().getItemProps({ value: 'cn' }) as Record<string, unknown>)['data-tone']).toBe('danger')
    expect((h.api().getItemProps({ value: 'us' }) as Record<string, unknown>)['data-tone']).toBeUndefined()
    expect((h.api().getItemProps({ value: 'bj' }) as Record<string, unknown>)['data-tone']).toBeUndefined()
  })
})

describe('副文本', () => {
  it('取值器落家族的 description 槽', () => {
    const props = mount().api().getItemDescriptionProps({ value: 'cn' }) as Record<string, unknown>
    expect(props['data-xh-collection-slot']).toBe('description')
    expect(props['data-part']).toBe('item-description')
  })
})

describe('列的进场只在头一次出现时播', () => {
  const instant = (h: Harness, value: string): unknown =>
    (h.api().getItemProps({ value }) as Record<string, unknown>)['data-instant']

  it('子列头一次铺开不标 data-instant；换到同列另一个父项时露面的条目标上；收起后重开归零', () => {
    const h = mount({ defaultOpen: true })
    expect(instant(h, 'zhejiang')).toBeUndefined()

    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    // 第 1 列此前收着：头一次出现
    expect(instant(h, 'hangzhou')).toBeUndefined()

    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'jiangsu' })
    // 第 1 列此前就在，只是换了一批条目；根列一直在
    expect(instant(h, 'nanjing')).toBe('')
    expect(instant(h, 'zhejiang')).toBe('')

    h.send({ type: 'ITEM.EXPAND', level: 1, value: 'nanjing' })
    // 第 2 列此前收着：头一次出现
    expect(instant(h, 'xuanwu')).toBeUndefined()

    h.send({ type: 'CLOSE' })
    h.send({ type: 'OPEN' })
    expect(instant(h, 'zhejiang')).toBeUndefined()
  })
})

describe('cascader 必填', () => {
  it('trigger 报 aria-required，缺省显式 false；根与标题带 data-required', () => {
    expect(mount().trigger.getAttribute('aria-required')).toBe('false')
    const h = mount({ required: true })
    expect(h.trigger.getAttribute('aria-required')).toBe('true')
    const api = h.api()
    expect((api.getRootProps() as Record<string, unknown>)['data-required']).toBe('')
    expect((api.getLabelProps() as Record<string, unknown>)['data-required']).toBe('')
    expect(api.required).toBe(true)
  })

  it('不给 path 是空值占位：视觉隐藏的文本输入、值为空串，必填时带原生 required', () => {
    const placeholder = mount({ required: true, name: 'region' }).api().getHiddenInputProps() as Record<string, unknown>
    expect(placeholder.type).toBe('text')
    expect(placeholder.value).toBe('')
    expect(placeholder.name).toBe('region')
    expect(placeholder.required).toBe(true)
    expect(placeholder.tabindex).toBe(-1)
    expect(placeholder['aria-hidden']).toBe(true)
    // 有值时的影子照旧是 hidden，不带 required
    const filled = mount({ required: true, name: 'region' }).api().getHiddenInputProps({ path: ['zj', 'hz'] }) as Record<string, unknown>
    expect(filled.type).toBe('hidden')
    expect(filled.required).toBeUndefined()
  })
})

describe('多选上限 maxSelected（不开级联才生效）', () => {
  const dict = (props: unknown): Record<string, unknown> => props as Record<string, unknown>
  const JIANGBEI = ['zhejiang', 'ningbo', 'jiangbei']
  const XIHU = ['zhejiang', 'hangzhou', 'xihu']

  it('选满后没选中的叶子转禁用面、选不进去；已选的照旧能点掉，点掉即腾出名额', () => {
    const h = mount({ defaultOpen: true, multiple: true, maxSelected: 1 })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    h.send({ type: 'ITEM.EXPAND', level: 1, value: 'ningbo' })
    expect(h.item('jiangbei').item.getAttribute('aria-disabled')).toBe('false')
    click(h.item('jiangbei').item)
    expect(h.value()).toEqual([JIANGBEI])

    // 满了：别的叶子转禁用面；不落值的分支照旧是活的，已选的不受影响
    const macau = h.item('macau')
    expect(macau.item.getAttribute('aria-disabled')).toBe('true')
    expect(macau.item.hasAttribute('data-disabled')).toBe(true)
    expect(h.item('ningbo').item.getAttribute('aria-disabled')).toBe('false')
    expect(h.item('jiangbei').item.getAttribute('aria-disabled')).toBe('false')
    click(macau.item)
    expect(h.value()).toEqual([JIANGBEI])

    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    h.send({ type: 'ITEM.EXPAND', level: 1, value: 'ningbo' })
    click(h.item('jiangbei').item)
    expect(h.value()).toEqual([])
    expect(h.item('macau').item.getAttribute('aria-disabled')).toBe('false')
    click(h.item('macau').item)
    expect(h.value()).toEqual([['macau']])
  })

  it('选不进去的叶子方向键照样落得上去，确认键不选', () => {
    const h = mount({ defaultOpen: true, multiple: true, maxSelected: 1, defaultValue: [XIHU] })
    h.send({ type: 'ITEM.EXPAND', level: 0, value: 'zhejiang' })
    h.send({ type: 'ITEM.EXPAND', level: 1, value: 'hangzhou' })
    h.item('xihu').item.focus()
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('yuhang')
    expect(h.item('yuhang').item.getAttribute('aria-disabled')).toBe('true')
    press(active(), 'Enter')
    expect(h.value()).toEqual([XIHU])
  })

  it('机器自己也拦：绕过连接层直接送选中事件同样加不进去', () => {
    const h = mount({ multiple: true, maxSelected: 1, defaultValue: [['macau']] })
    h.send({ type: 'ITEM.SELECT', path: XIHU })
    expect(h.value()).toEqual([['macau']])
    h.send({ type: 'ITEM.SELECT', path: ['macau'] })
    expect(h.value()).toEqual([])
  })

  it('changeOnSelect 下选不进去的分支照旧铺开子列，只是不落值；勾选框降级，行不换禁用面', () => {
    const h = mount({ defaultOpen: true, multiple: true, maxSelected: 1, changeOnSelect: true, defaultValue: [['macau']] })
    const zhejiang = h.item('zhejiang')
    expect(zhejiang.item.getAttribute('aria-disabled')).toBe('false')
    expect(zhejiang.item.hasAttribute('data-disabled')).toBe(false)
    expect(zhejiang.indicator.hasAttribute('data-disabled')).toBe(true)
    click(zhejiang.item)
    expect(h.value()).toEqual([['macau']])
    expect(h.shownColumns()).toEqual([0, 1])
  })

  it('搜索结果是平铺的列表：选满后没选中的候选按禁用处理，点不进去', () => {
    const h = mount({ defaultOpen: true, multiple: true, maxSelected: 1, searchable: true, defaultValue: [['macau']] })
    h.send({ type: 'INPUT.CHANGE', value: 'a' })
    const blocked = dict(h.api().getSearchItemProps({ path: XIHU }))
    expect(blocked['aria-disabled']).toBe('true')
    expect(blocked['data-disabled']).toBe('')
    expect(dict(h.api().getSearchItemProps({ path: ['macau'] }))['aria-disabled']).toBe('false')
    ;(blocked.onClick as () => void)()
    expect(h.value()).toEqual([['macau']])
  })

  it('只拦用户这一路的加选：setValue 与受控值超过上限也原样收下', () => {
    const h = mount({ defaultOpen: true, multiple: true, maxSelected: 1 })
    h.api().setValue([['macau'], XIHU])
    expect(h.value()).toEqual([['macau'], XIHU])
    click(h.item('macau').item)
    expect(h.value()).toEqual([XIHU])

    expect(mount({ multiple: true, maxSelected: 1, value: [['macau'], XIHU] }).value()).toEqual([['macau'], XIHU])
  })

  it('级联勾选下不生效；单选下也不生效；非整数向下取整，小于 1 不设上限', () => {
    const cascade = mount({ defaultOpen: true, multiple: true, cascade: true, maxSelected: 1 })
    expect(cascade.api().maxSelected).toBeNull()
    click(cascade.item('zhejiang').item)
    expect(cascade.value().length).toBeGreaterThan(1)
    expect(cascade.item('macau').item.getAttribute('aria-disabled')).toBe('false')

    expect(mount({ maxSelected: 1, defaultValue: ['macau'] }).api().maxSelected).toBeNull()
    expect(mount({ multiple: true, maxSelected: 2.9 }).api().maxSelected).toBe(2)
    expect(mount({ multiple: true, maxSelected: 0 }).api().maxSelected).toBeNull()
  })
})

describe('cascader 鼠标停着时', () => {
  const point = (type: 'pointerenter' | 'pointermove', x: number): PointerEvent =>
    new PointerEvent(type, { bubbles: type === 'pointermove', pointerType: 'mouse', clientX: x, clientY: 20 })

  // 键盘把列表滚走后，浏览器会替停着的鼠标补发指针事件，坐标还是鼠标上一次的位置
  it('搜索结果：鼠标没动的移动事件不改高亮，真的划过才跟过去', () => {
    const h = mount({ searchable: true, defaultOpen: true })
    h.send({ type: 'INPUT.CHANGE', value: 'a' })
    const results = h.api().searchResults
    expect(results.length).toBeGreaterThan(1)
    const props = (index: number): Record<string, unknown> => h.api().getSearchItemProps({ path: results[index]!.path }) as Record<string, unknown>
    const mouseTo = (x: number): void => {
      const el = document.body.appendChild(document.createElement('div'))
      el.addEventListener('pointermove', props(1).onPointerMove as EventListener)
      el.dispatchEvent(point('pointermove', x))
      el.remove()
    }
    mouseTo(100)
    expect(props(1)['data-highlighted']).toBe('')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    h.send({ type: 'SEARCH.HIGHLIGHT', index: 0 })
    mouseTo(100)
    expect(props(0)['data-highlighted']).toBe('')
    mouseTo(101)
    expect(props(1)['data-highlighted']).toBe('')
  })

  it('expandOnHover：鼠标没动时滚到指针下的条目不展开，鼠标在它上面动了才展开', () => {
    const h = mount({ defaultOpen: true, expandOnHover: true })
    const jiangsu = h.item('jiangsu').item
    document.body.dispatchEvent(point('pointermove', 100))
    click(h.item('zhejiang').item)
    press(h.item('zhejiang').item, 'Home')
    const before = h.activePath()
    expect(before).not.toEqual(['jiangsu'])
    jiangsu.dispatchEvent(point('pointerenter', 100))
    jiangsu.dispatchEvent(point('pointermove', 100))
    expect(h.activePath()).toEqual(before)
    jiangsu.dispatchEvent(point('pointermove', 101))
    expect(h.activePath()).toEqual(['jiangsu'])
  })
})
