// @vitest-environment jsdom
import type { TransferApi, TransferItem, TransferSchema, TransferSide } from '../src/transfer'
import { createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  connectTransfer,
  transferCheckState,
  transferClampPage,
  transferGroupItems,
  transferIsCheckable,
  transferMachine,
  transferMove,
  transferOperableValues,
  transferPageCount,
  transferPageItems,
  transferPageSize,
  transferSideOf,
  transferToggleAll,
  transferToggleValue,
  transferVisibleItems,
} from '../src/transfer'

type Props = TransferSchema['props']

/**
 * 四个条目：banana 禁用（导航跳过它、勾不动、也搬不动，但它仍可聚焦、仍是方向键起点）。
 * 标签用拉丁字母，搜索按子串匹配得上；只有 Banana 含 "ban"，
 * 用它筛出来的正好是一个禁用项——"可操作集合为空"那条路才走得到。
 */
const ITEMS: TransferItem[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana', disabled: true },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian' },
]

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()

/**
 * 最小 spread：与 WC 侧同一套翻译规则（on 之后全小写做事件名，其余落属性）。
 * 有它才跑得到真实事件流——纯粹比对 connect 的返回值只能验静态属性，
 * 「按键落到哪个节点上」「焦点搬完去了哪儿」这类事实必须有活 DOM 才立得住。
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
    if (raw === undefined || raw === null || raw === false) {
      el.removeAttribute(key)
      continue
    }
    if (key === 'value' && el instanceof HTMLInputElement) {
      el.value = String(raw)
      continue
    }
    el.setAttribute(key, raw === true ? '' : String(raw))
  }
}

interface PanelEls {
  panel: HTMLElement
  title: HTMLElement
  count: HTMLElement
  selectAll: HTMLButtonElement
  search: HTMLInputElement
  list: HTMLElement
  empty: HTMLElement
  loading: HTMLElement
  /** 条目外面那层分组容器，只在 mount 传了 group 时才有条目挂进去。 */
  group: HTMLElement
  groupLabel: HTMLElement
  collection: Map<string, { item: HTMLElement, text: HTMLElement, checkbox: HTMLElement }>
}

/** 分组的值，两侧各挂一份同名分组。 */
const GROUP = 'fruit'

interface MountOptions {
  /** 条目挂进分组容器里，不直接挂在 list 上。 */
  group?: boolean
}

interface Harness {
  api: () => TransferApi
  root: HTMLElement
  side: (side: TransferSide) => PanelEls
  item: (side: TransferSide, value: string) => HTMLElement
  toTarget: HTMLButtonElement
  toSource: HTMLButtonElement
  setProps: (next: Partial<Props>) => void
  value: () => string[]
  selection: () => string[]
}

function mount(initial: Partial<Props> = {}, options: MountOptions = {}): Harness {
  const runtime = createVanillaRuntime()
  // props 放进信号里：setProps 改写后机器的 watch 才看得见（按住途中转入禁用要由它自收）
  const props = runtime.signal<Partial<Props>>({ collection: ITEMS, ...initial })
  // 作者标记镜像的是机器手上的那份 items：两侧都挂全集，不属于本侧的那一份由 connect 隐去
  const collection = props.get().collection!
  const service = createService(transferMachine, { props: () => props.get(), runtime })
  runtime.start()

  const doc = document
  const root = doc.createElement('div')

  const build = (): PanelEls => {
    const panel = doc.createElement('div')
    const header = doc.createElement('div')
    const title = doc.createElement('span')
    const count = doc.createElement('span')
    const selectAll = doc.createElement('button')
    const search = doc.createElement('input')
    const list = doc.createElement('div')
    const empty = doc.createElement('div')
    const loading = doc.createElement('div')
    const group = doc.createElement('div')
    const groupLabel = doc.createElement('span')
    header.append(title, count, selectAll)
    // 空态与在途占位是 list 的兄弟：role=listbox 只许拥有 option 与 group
    panel.append(header, search, list, empty, loading)
    const map = new Map<string, { item: HTMLElement, text: HTMLElement, checkbox: HTMLElement }>()
    const host = options.group ? group : list
    if (options.group) {
      group.appendChild(groupLabel)
      list.appendChild(group)
    }
    for (const spec of collection) {
      const item = doc.createElement('div')
      const checkbox = doc.createElement('span')
      const text = doc.createElement('span')
      text.textContent = spec.label
      item.append(checkbox, text)
      host.appendChild(item)
      map.set(spec.value, { item, text, checkbox })
    }
    return { panel, title, count, selectAll, search, list, empty, loading, group, groupLabel, collection: map }
  }

  const panels: Record<TransferSide, PanelEls> = { source: build(), target: build() }
  const toTarget = doc.createElement('button')
  const toSource = doc.createElement('button')
  root.append(panels.source.panel, toTarget, toSource, panels.target.panel)
  // header 是纯结构节点，这里不额外标 part：套件那侧才需要它，本文件只验行为
  doc.body.appendChild(root)

  const render = (): void => {
    const api = connectTransfer(service, normalizeProps)
    spread(root, api.getRootProps() as Record<string, unknown>)
    spread(toTarget, api.getToTargetTriggerProps() as Record<string, unknown>)
    spread(toSource, api.getToSourceTriggerProps() as Record<string, unknown>)
    for (const side of ['source', 'target'] as const) {
      const p = panels[side]
      spread(p.panel, api.getPanelProps({ side }) as Record<string, unknown>)
      spread(p.title, api.getPanelTitleProps({ side }) as Record<string, unknown>)
      spread(p.count, api.getPanelCountProps({ side }) as Record<string, unknown>)
      spread(p.selectAll, api.getSelectAllTriggerProps({ side }) as Record<string, unknown>)
      spread(p.search, api.getSearchProps({ side }) as Record<string, unknown>)
      spread(p.list, api.getListProps({ side }) as Record<string, unknown>)
      spread(p.empty, api.getEmptyProps({ side }) as Record<string, unknown>)
      spread(p.loading, api.getLoadingProps({ side }) as Record<string, unknown>)
      if (options.group) {
        const group = { value: GROUP, side }
        spread(p.group, api.getGroupProps(group) as Record<string, unknown>)
        spread(p.groupLabel, api.getGroupLabelProps(group) as Record<string, unknown>)
      }
      for (const [value, els] of p.collection) {
        const item = { value, side }
        spread(els.item, api.getItemProps(item) as Record<string, unknown>)
        spread(els.text, api.getItemTextProps(item) as Record<string, unknown>)
        spread(els.checkbox, api.getItemCheckboxProps(item) as Record<string, unknown>)
      }
    }
  }

  // 任一 cell 变化即重渲，与两个适配器同语义（受控时内部不写值，因此也不会重渲——
  // 那一路要宿主自己写回 props，由 setProps 承担）
  runtime.subscribe(render)
  render()

  return {
    api: () => connectTransfer(service, normalizeProps),
    root,
    side: s => panels[s],
    item: (s, v) => panels[s].collection.get(v)!.item,
    toTarget,
    toSource,
    setProps: (next) => {
      props.set({ ...props.get(), ...next })
      render()
    },
    value: () => service.context.get('value'),
    selection: () => service.context.get('selection'),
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

function typeIn(el: HTMLInputElement, text: string): void {
  el.value = text
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

/** 当下持有焦点的元素；按键一律从它发出（键盘处理器在 list 上收口，靠冒泡）。 */
function active(): HTMLElement {
  return (document.activeElement as HTMLElement | null) ?? document.body
}

function focusedValue(): string | null {
  return document.activeElement?.getAttribute('data-value') ?? null
}

/** 某一侧当下显形的条目值，按文档序。 */
function shownOn(h: Harness, side: TransferSide): string[] {
  return [...h.side(side).list.querySelectorAll<HTMLElement>('[data-part="item"]')]
    .filter(el => !el.hasAttribute('hidden'))
    .map(el => el.getAttribute('data-value')!)
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('两侧集合的推导', () => {
  it('不在 value 里的一律算左侧', () => {
    expect(transferSideOf([], 'apple')).toBe('source')
    expect(transferSideOf(['apple'], 'apple')).toBe('target')
    expect(transferSideOf(['apple'], 'cherry')).toBe('source')
  })

  it('分侧之后顺序恒为 collection 原序，与 value 里的排列无关', () => {
    // value 故意倒着写：右侧仍按 collection 原序出，两个适配器才不会各排各的
    const target = transferVisibleItems(ITEMS, ['durian', 'apple'], 'target')
    expect(target.map(i => i.value)).toEqual(['apple', 'durian'])
    expect(transferVisibleItems(ITEMS, ['durian', 'apple'], 'source').map(i => i.value))
      .toEqual(['banana', 'cherry'])
  })

  it('搜索在分侧之后再套一层，缺省按标签大小写不敏感包含', () => {
    expect(transferVisibleItems(ITEMS, [], 'source', 'BAN').map(i => i.value)).toEqual(['banana'])
    expect(transferVisibleItems(ITEMS, [], 'source', 'r').map(i => i.value)).toEqual(['cherry', 'durian'])
    // 纯空白按"没搜"处理：敲一个空格不该把整份列表清空
    expect(transferVisibleItems(ITEMS, [], 'source', '   ')).toHaveLength(4)
  })

  it('自定义 filter 接管匹配规则，且拿到的是 trim 过的非空串', () => {
    const filter = vi.fn((item: TransferItem, q: string) => item.value.startsWith(q))
    expect(transferVisibleItems(ITEMS, [], 'source', '  ch  ', filter).map(i => i.value)).toEqual(['cherry'])
    expect(filter.mock.calls.every(([, q]) => q === 'ch')).toBe(true)
    // 空搜索根本不调谓词
    filter.mockClear()
    transferVisibleItems(ITEMS, [], 'source', '', filter)
    expect(filter).not.toHaveBeenCalled()
  })

  it('可操作 = 可见且未禁用', () => {
    expect(transferOperableValues(transferVisibleItems(ITEMS, [], 'source')))
      .toEqual(['apple', 'cherry', 'durian'])
    // 搜索把可操作的全筛掉、只剩一个禁用项：这一侧此刻一件事都做不了
    expect(transferOperableValues(transferVisibleItems(ITEMS, [], 'source', 'ban'))).toEqual([])
  })
})

describe('三态推导', () => {
  const operable = ['apple', 'cherry', 'durian']

  it('全选 / 半选 / 空各归各位', () => {
    expect(transferCheckState(operable, [])).toBe('unchecked')
    expect(transferCheckState(operable, ['cherry'])).toBe('indeterminate')
    expect(transferCheckState(operable, ['apple', 'cherry', 'durian'])).toBe('checked')
  })

  it('勾中的禁用项不算进来：它不在可操作集合里', () => {
    expect(transferCheckState(operable, ['banana'])).toBe('unchecked')
    expect(transferCheckState(operable, ['banana', 'apple', 'cherry', 'durian'])).toBe('checked')
  })

  it('可操作集合为空时恒为 none，不硬凑一个 all', () => {
    expect(transferCheckState([], [])).toBe('unchecked')
    expect(transferCheckState([], ['banana'])).toBe('unchecked')
  })
})

describe('全选与勾选切换', () => {
  it('没全勾就补齐，已全勾就一并取消', () => {
    expect(transferToggleAll(['a', 'b'], [])).toEqual(['a', 'b'])
    expect(transferToggleAll(['a', 'b'], ['a'])).toEqual(['a', 'b'])
    expect(transferToggleAll(['a', 'b'], ['a', 'b'])).toEqual([])
  })

  it('只动这批可操作值：够不着的勾选原样留着', () => {
    // x 是被搜索藏起来（或禁用）的勾选，全选与取消全选都不该碰它
    expect(transferToggleAll(['a', 'b'], ['x', 'a', 'b'])).toEqual(['x'])
    expect(transferToggleAll(['a', 'b'], ['x'])).toEqual(['x', 'a', 'b'])
    expect(transferToggleAll([], ['x'])).toEqual(['x'])
  })

  it('翻转单个值按点击先后追加', () => {
    expect(transferToggleValue([], 'a')).toEqual(['a'])
    expect(transferToggleValue(['b'], 'a')).toEqual(['b', 'a'])
    expect(transferToggleValue(['b', 'a'], 'b')).toEqual(['a'])
  })
})

describe('搬运后的集合与勾选集', () => {
  it('往右搬：进 value，并从勾选集合里退出', () => {
    expect(transferMove({ value: [], selection: ['apple', 'cherry'], moving: ['apple'], to: 'target' }))
      .toEqual({ value: ['apple'], selection: ['cherry'] })
  })

  it('往左搬：退出 value，勾选同样清掉', () => {
    expect(transferMove({ value: ['apple', 'cherry'], selection: ['apple'], moving: ['apple'], to: 'source' }))
      .toEqual({ value: ['cherry'], selection: [] })
  })

  it('已经在目的地的值不会重复进集合', () => {
    expect(transferMove({ value: ['apple'], selection: [], moving: ['apple', 'apple', 'cherry'], to: 'target' }).value)
      .toEqual(['apple', 'cherry'])
  })

  it('没勾中任何东西时是恒等变换', () => {
    const before = { value: ['apple'], selection: ['cherry'] }
    expect(transferMove({ ...before, moving: [], to: 'target' })).toEqual(before)
  })

  it('oneWay 把往回搬整个封死，往右照常', () => {
    const state = { value: ['apple', 'cherry'], selection: ['apple'] }
    expect(transferMove({ ...state, moving: ['apple'], to: 'source', oneWay: true }))
      .toEqual({ value: ['apple', 'cherry'], selection: ['apple'] })
    expect(transferMove({ value: [], selection: ['apple'], moving: ['apple'], to: 'target', oneWay: true }))
      .toEqual({ value: ['apple'], selection: [] })
  })

  it('oneWay 下右侧不接受勾选，左侧照常', () => {
    expect(transferIsCheckable('source', true)).toBe(true)
    expect(transferIsCheckable('target', true)).toBe(false)
    expect(transferIsCheckable('target', false)).toBe(true)
  })
})

describe('连接层：初始形态', () => {
  it('两侧各挂全集，不属于本侧的那一份带 hidden', () => {
    const h = mount({ defaultValue: ['cherry'] })
    expect(shownOn(h, 'source')).toEqual(['apple', 'banana', 'durian'])
    expect(shownOn(h, 'target')).toEqual(['cherry'])
    // 同一个 value 的两个节点：归属那一侧显形，另一侧隐去但不卸载
    expect(h.item('target', 'cherry').hasAttribute('hidden')).toBe(false)
    expect(h.item('source', 'cherry').hasAttribute('hidden')).toBe(true)
    expect(h.item('source', 'cherry').isConnected).toBe(true)
  })

  it('list 是 listbox，条目 role=option 且勾选/禁用两态都显式给出', () => {
    const h = mount()
    const list = h.side('source').list
    expect(list.getAttribute('role')).toBe('listbox')
    expect(list.getAttribute('aria-multiselectable')).toBe('true')
    expect(list.getAttribute('aria-disabled')).toBe('false')
    expect(list.getAttribute('aria-labelledby')).toBe(h.side('source').title.id)
    const apple = h.item('source', 'apple')
    expect(apple.getAttribute('role')).toBe('option')
    expect(apple.getAttribute('aria-selected')).toBe('false')
    expect(apple.getAttribute('aria-disabled')).toBe('false')
    // 集合条目绝不输出原生 disabled：那样就不可聚焦、也不派 click
    expect(apple.hasAttribute('disabled')).toBe(false)
    expect(h.item('source', 'banana').getAttribute('aria-disabled')).toBe('true')
    expect(h.item('source', 'banana').hasAttribute('disabled')).toBe(false)
  })

  it('计数只出数字：可见数与勾中数各一个属性', () => {
    const h = mount({ defaultValue: ['cherry'], defaultSelection: ['apple'] })
    expect(h.side('source').count.getAttribute('data-count')).toBe('3')
    expect(h.side('source').count.getAttribute('data-checked-count')).toBe('1')
    expect(h.side('target').count.getAttribute('data-count')).toBe('1')
    expect(h.side('target').count.getAttribute('data-checked-count')).toBe('0')
  })

  it('没勾中任何东西时两个搬运按钮都是原生禁用', () => {
    const h = mount({ defaultValue: ['cherry'] })
    expect(h.toTarget.disabled).toBe(true)
    expect(h.toSource.disabled).toBe(true)
    expect(h.toTarget.getAttribute('type')).toBe('button')
    expect(h.toSource.getAttribute('type')).toBe('button')
  })

  // 两颗搬运钮是本组件唯一的操作出口，且默认是空按钮（箭头由皮肤画在伪元素上，
  // 伪元素进不了可及树）。名字一旦缺席，读屏只念得出「按钮」，整个组件就用不成了。
  it('两颗搬运钮各带一个可及名，没给文案时也有兜底', () => {
    const h = mount()
    expect(h.toTarget.getAttribute('aria-label')).toBe('Move to target list')
    expect(h.toSource.getAttribute('aria-label')).toBe('Move to source list')
  })

  it('给了文案就用作者那份', () => {
    const h = mount({ translations: { toTarget: '搬到已选', toSource: '搬回备选' } })
    expect(h.toTarget.getAttribute('aria-label')).toBe('搬到已选')
    expect(h.toSource.getAttribute('aria-label')).toBe('搬回备选')
  })

  it('搜索框默认隐去，searchable 打开才显形', () => {
    expect(mount().side('source').search.hasAttribute('hidden')).toBe(true)
    const h = mount({ searchable: true })
    expect(h.side('source').search.hasAttribute('hidden')).toBe(false)
    expect(h.side('source').search.getAttribute('aria-controls')).toBe(h.side('source').list.id)
  })
})

describe('连接层：勾选与搬运', () => {
  it('点条目切换勾选，按钮随之解禁；搬完 value 变、勾选清空、按钮回到禁用', () => {
    const onValueChange = vi.fn()
    const onSelectionChange = vi.fn()
    const h = mount({ onValueChange, onSelectionChange })

    click(h.item('source', 'apple'))
    expect(h.selection()).toEqual(['apple'])
    expect(h.item('source', 'apple').getAttribute('aria-selected')).toBe('true')
    expect(h.toTarget.disabled).toBe(false)
    expect(onSelectionChange).toHaveBeenLastCalledWith({ value: ['apple'] })

    click(h.toTarget)
    expect(h.value()).toEqual(['apple'])
    expect(h.selection()).toEqual([])
    expect(shownOn(h, 'source')).toEqual(['banana', 'cherry', 'durian'])
    expect(shownOn(h, 'target')).toEqual(['apple'])
    expect(h.toTarget.disabled).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith({ value: ['apple'] })
  })

  it('禁用条目勾不动：点它、以及直接送事件都改不了勾选集合', () => {
    const h = mount()
    click(h.item('source', 'banana'))
    expect(h.selection()).toEqual([])
    // 程序化入口同样过不去：守卫落在动作里，不是只落在 DOM 上
    h.api().toggle('banana')
    expect(h.selection()).toEqual([])
  })

  it('隐去的那一份点不动：它不属于本侧', () => {
    const h = mount({ defaultValue: ['cherry'] })
    click(h.item('source', 'cherry'))
    expect(h.selection()).toEqual([])
    click(h.item('target', 'cherry'))
    expect(h.selection()).toEqual(['cherry'])
  })

  it('往回搬：右侧勾中的回到左侧', () => {
    const h = mount({ defaultValue: ['apple', 'cherry'] })
    click(h.item('target', 'cherry'))
    expect(h.toSource.disabled).toBe(false)
    click(h.toSource)
    expect(h.value()).toEqual(['apple'])
    expect(h.selection()).toEqual([])
    expect(shownOn(h, 'source')).toEqual(['banana', 'cherry', 'durian'])
  })

  it('搬运只认可见的：被搜索藏起来的勾选原地不动', () => {
    const h = mount({ searchable: true })
    click(h.item('source', 'apple'))
    click(h.item('source', 'cherry'))
    typeIn(h.side('source').search, 'ch')
    // apple 被筛掉了，勾还在但不参与这一次搬运
    expect(h.selection()).toEqual(['apple', 'cherry'])
    click(h.toTarget)
    expect(h.value()).toEqual(['cherry'])
    expect(h.selection()).toEqual(['apple'])
  })
})

describe('连接层：全选格三态', () => {
  it('空 → 半选 → 全选，半选输出 aria-checked=mixed', () => {
    const h = mount()
    const trigger = h.side('source').selectAll
    expect(trigger.getAttribute('aria-checked')).toBe('false')
    expect(trigger.getAttribute('data-state')).toBe('unchecked')

    click(h.item('source', 'apple'))
    expect(trigger.getAttribute('aria-checked')).toBe('mixed')
    expect(trigger.getAttribute('data-state')).toBe('indeterminate')

    click(h.item('source', 'cherry'))
    click(h.item('source', 'durian'))
    expect(trigger.getAttribute('aria-checked')).toBe('true')
    expect(trigger.getAttribute('data-state')).toBe('checked')
  })

  it('点全选格勾中全部可操作条目（禁用项不进），再点一次取消', () => {
    const h = mount()
    click(h.side('source').selectAll)
    expect(h.selection()).toEqual(['apple', 'cherry', 'durian'])
    click(h.side('source').selectAll)
    expect(h.selection()).toEqual([])
  })

  it('全选只动本侧：另一侧的勾选纹丝不动', () => {
    const h = mount({ defaultValue: ['cherry'], defaultSelection: ['cherry'] })
    click(h.side('source').selectAll)
    expect(h.selection()).toEqual(['cherry', 'apple', 'durian'])
    expect(h.side('target').selectAll.getAttribute('aria-checked')).toBe('true')
  })

  it('本侧一个可操作条目都没有时全选格是原生禁用', () => {
    const h = mount({ searchable: true })
    typeIn(h.side('source').search, 'ban')
    // 只剩下禁用的 banana
    expect(shownOn(h, 'source')).toEqual(['banana'])
    expect(h.side('source').selectAll.disabled).toBe(true)
    // 禁用的表单控件上 el.click() 会被激活行为短路，直接派事件才验得到守卫
    h.side('source').selectAll.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(h.selection()).toEqual([])
  })
})

describe('连接层：roving tabindex 与焦点', () => {
  it('每侧只有一个 Tab 停靠点，焦点进来后容器让位', () => {
    const h = mount()
    const list = h.side('source').list
    expect(list.getAttribute('tabindex')).toBe('0')
    list.focus()
    expect(focusedValue()).toBe('apple')
    expect(list.getAttribute('tabindex')).toBe('-1')
    expect(h.item('source', 'apple').getAttribute('tabindex')).toBe('0')
    // 另一侧不受影响，仍由容器兜底
    expect(h.side('target').list.getAttribute('tabindex')).toBe('0')
  })

  it('焦点进入落在勾中项上，不是落在首项', () => {
    const h = mount({ defaultSelection: ['cherry'] })
    expect(h.item('source', 'cherry').getAttribute('tabindex')).toBe('0')
    h.side('source').list.focus()
    expect(focusedValue()).toBe('cherry')
  })

  it('方向键跳过禁用项、尽头回绕，且一路不改勾选', () => {
    const h = mount()
    h.side('source').list.focus()
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('cherry')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('durian')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('apple')
    press(active(), 'End')
    expect(focusedValue()).toBe('durian')
    press(active(), 'Home')
    expect(focusedValue()).toBe('apple')
    expect(h.selection()).toEqual([])
  })

  it('虚拟化按本侧完整可见集合导航，并报告全局位置', () => {
    const focusIndex = vi.fn()
    const h = mount({
      virtualizers: {
        source: { count: ITEMS.length, scrollToIndex: vi.fn(), focusIndex, getRenderedItemRoots: () => [], getViewportElement: () => null },
        target: { count: 0, scrollToIndex: vi.fn(), focusIndex: vi.fn(), getRenderedItemRoots: () => [], getViewportElement: () => null },
      },
    })
    h.side('source').list.focus()
    press(h.side('source').list, 'End')
    expect(focusIndex).toHaveBeenLastCalledWith(3, expect.objectContaining({ align: 'auto' }))
    expect(h.item('source', 'durian').getAttribute('tabindex')).toBe('0')
    expect(h.item('source', 'durian').getAttribute('aria-posinset')).toBe('4')
    expect(h.item('source', 'durian').getAttribute('aria-setsize')).toBe('4')
  })

  it('搜索之后这一侧滚回第一条，另一侧不动', async () => {
    const h = mount({ searchable: true, defaultValue: ['durian'] })
    h.side('source').list.scrollTop = 120
    h.side('target').list.scrollTop = 80
    typeIn(h.side('source').search, 'a')
    await vi.waitFor(() => expect(h.side('source').list.scrollTop).toBe(0))
    expect(h.side('target').list.scrollTop).toBe(80)
  })

  describe('虚拟化的一侧条数晚一拍才跟上', () => {
    /** 条数由用例放行的虚拟器：宿主从面板取到新条目、重新渲染之后它才变。 */
    function mountVirtual() {
      const scrollToIndex = vi.fn()
      const focusIndex = vi.fn()
      let count = ITEMS.length
      const setCount = (next: number): void => {
        count = next
      }
      const h = mount({
        searchable: true,
        virtualizers: {
          source: {
            get count() {
              return count
            },
            scrollToIndex,
            focusIndex,
            getRenderedItemRoots: () => [],
            getViewportElement: () => null,
          },
        },
      })
      return { h, scrollToIndex, focusIndex, setCount }
    }

    /** 直接调键盘处理器：事件里抛的错会被 DOM 吞成全局错误，断言不到。 */
    function pressOnList(h: Harness, key: string): void {
      const props = h.api().getListProps({ side: 'source' }) as { onKeyDown: (event: unknown) => void }
      const event = new KeyboardEvent('keydown', { key, cancelable: true })
      Object.defineProperty(event, 'currentTarget', { value: h.side('source').list })
      props.onKeyDown(event)
    }

    it('搜索当时不报错，由虚拟器滚回第一条；跟上之后方向键按匹配的那批走', async () => {
      const { h, scrollToIndex, focusIndex, setCount } = mountVirtual()
      typeIn(h.side('source').search, 'ch')
      setCount(1)
      await vi.waitFor(() => expect(scrollToIndex).toHaveBeenCalledWith(0, { align: 'start' }))
      pressOnList(h, 'End')
      expect(focusIndex).toHaveBeenLastCalledWith(0, expect.objectContaining({ align: 'auto' }))
    })

    it('一条都没匹配时不滚', async () => {
      const { h, scrollToIndex, setCount } = mountVirtual()
      typeIn(h.side('source').search, 'zzz')
      setCount(0)
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(scrollToIndex).not.toHaveBeenCalled()
    })

    it('搬运当时不报错，跟上之后方向键按剩下的走', () => {
      const { h, focusIndex, setCount } = mountVirtual()
      click(h.item('source', 'apple'))
      click(h.toTarget)
      expect(h.value()).toEqual(['apple'])
      setCount(ITEMS.length - 1)
      pressOnList(h, 'End')
      expect(focusIndex).toHaveBeenLastCalledWith(ITEMS.length - 2, expect.objectContaining({ align: 'auto' }))
    })

    it('条数一直没跟上就是接错了：按方向键时报错，不把焦点送到别的条目', () => {
      const { h, focusIndex } = mountVirtual()
      typeIn(h.side('source').search, 'ch')
      expect(() => pressOnList(h, 'End')).toThrow(RangeError)
      expect(focusIndex).not.toHaveBeenCalled()
    })
  })

  it('方向键不跨侧：左栏走到尽头也不会跑到右栏去', () => {
    const h = mount({ defaultValue: ['cherry', 'durian'] })
    h.side('source').list.focus()
    expect(focusedValue()).toBe('apple')
    // 左栏此刻只有 apple 与禁用的 banana
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('apple')
    expect(h.side('source').list.contains(active())).toBe(true)
  })

  it('space 切换焦点条目的勾选；禁用条目上按了也不认', () => {
    const h = mount()
    h.side('source').list.focus()
    press(active(), ' ')
    expect(h.selection()).toEqual(['apple'])
    press(active(), ' ')
    expect(h.selection()).toEqual([])
    h.item('source', 'banana').focus()
    press(active(), 'Enter')
    expect(h.selection()).toEqual([])
  })

  it('shift+方向键扩选：移动焦点并切换落点，往回走即摘掉', () => {
    const h = mount({ defaultSelection: ['apple'] })
    h.side('source').list.focus()
    expect(focusedValue()).toBe('apple')
    press(active(), 'ArrowDown', { shiftKey: true })
    expect(focusedValue()).toBe('cherry')
    expect(h.selection()).toEqual(['apple', 'cherry'])
    press(active(), 'ArrowUp', { shiftKey: true })
    expect(focusedValue()).toBe('apple')
    expect(h.selection()).toEqual(['cherry'])
  })

  it('ctrl+A 全选本侧可操作条目，再按一次取消', () => {
    const h = mount()
    h.side('source').list.focus()
    press(active(), 'a', { ctrlKey: true })
    expect(h.selection()).toEqual(['apple', 'cherry', 'durian'])
    press(active(), 'a', { ctrlKey: true })
    expect(h.selection()).toEqual([])
  })

  it('持有焦点的条目被搬走后锚点自动作废，这一侧退回容器兜底', () => {
    const h = mount()
    h.side('source').list.focus()
    press(active(), ' ')
    expect(h.selection()).toEqual(['apple'])
    // 直接送事件搬运：不经触发节点，焦点不被安排，锚点得靠投影自己作废
    h.api().move('target')
    expect(h.value()).toEqual(['apple'])
    // apple 在左侧已经隐去，它不能再认领 tabindex=0，否则这一侧一个停靠点都没有
    expect(h.item('source', 'apple').getAttribute('tabindex')).toBe('-1')
    expect(h.side('source').list.getAttribute('tabindex')).toBe('0')
  })

  it('搬运按钮持有焦点时，搬完焦点落到目的地那一侧的列表上', () => {
    const h = mount()
    click(h.item('source', 'apple'))
    h.toTarget.focus()
    expect(active()).toBe(h.toTarget)
    click(h.toTarget)
    // 按钮此刻已变禁用、不可聚焦；焦点必须有去处，否则键盘用户当场掉回 body
    expect(h.toTarget.disabled).toBe(true)
    expect(h.side('target').list.contains(active())).toBe(true)
  })

  it('按钮没持有焦点时不抢焦点：判据是"本节点当下正持有焦点"', () => {
    const h = mount()
    click(h.item('source', 'apple'))
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    outside.focus()
    click(h.toTarget)
    expect(h.value()).toEqual(['apple'])
    expect(active()).toBe(outside)
  })
})

describe('连接层：列表内的横向搬运（dir 的用处）', () => {
  it('arrowRight 把本侧勾中的搬到右边，焦点落到右栏列表内', () => {
    const h = mount()
    h.side('source').list.focus()
    press(active(), ' ')
    press(active(), 'ArrowRight')
    expect(h.value()).toEqual(['apple'])
    expect(h.side('target').list.contains(active())).toBe(true)
  })

  it('方向指向本侧、或此刻搬不动时，这个键放行给页面', () => {
    const h = mount()
    h.side('source').list.focus()
    // 一个都没勾：搬不动，键不该被吞
    expect(press(active(), 'ArrowRight').defaultPrevented).toBe(false)
    press(active(), ' ')
    // 左栏按"往左"：本侧就是目的地，无事可做
    expect(press(active(), 'ArrowLeft').defaultPrevented).toBe(false)
    expect(press(active(), 'ArrowRight').defaultPrevented).toBe(true)
  })

  it('dir=rtl 时左右语义对调', () => {
    const h = mount({ dir: 'rtl' })
    h.side('source').list.focus()
    press(active(), ' ')
    expect(press(active(), 'ArrowRight').defaultPrevented).toBe(false)
    press(active(), 'ArrowLeft')
    expect(h.value()).toEqual(['apple'])
  })
})

describe('连接层：oneWay', () => {
  it('右侧不接受勾选，往回搬那条路恒禁用，复选格也不在场', () => {
    const h = mount({ oneWay: true, defaultValue: ['cherry'] })
    expect(h.toSource.disabled).toBe(true)
    expect(h.side('target').list.getAttribute('aria-multiselectable')).toBe('false')
    expect(h.side('target').selectAll.disabled).toBe(true)
    expect(h.side('target').collection.get('cherry')!.checkbox.hasAttribute('hidden')).toBe(true)
    expect(h.side('source').collection.get('apple')!.checkbox.hasAttribute('hidden')).toBe(false)

    click(h.item('target', 'cherry'))
    expect(h.selection()).toEqual([])
    // 程序化入口同样封死
    h.api().toggle('cherry')
    expect(h.selection()).toEqual([])
    h.api().move('source')
    expect(h.value()).toEqual(['cherry'])
  })

  it('往右照常', () => {
    const h = mount({ oneWay: true })
    click(h.item('source', 'apple'))
    expect(h.toTarget.disabled).toBe(false)
    click(h.toTarget)
    expect(h.value()).toEqual(['apple'])
  })
})

describe('连接层：搜索', () => {
  it('输入即过滤本侧，另一侧不受影响', () => {
    const h = mount({ searchable: true, defaultValue: ['cherry', 'durian'] })
    typeIn(h.side('source').search, 'app')
    expect(shownOn(h, 'source')).toEqual(['apple'])
    expect(shownOn(h, 'target')).toEqual(['cherry', 'durian'])
    typeIn(h.side('target').search, 'dur')
    expect(shownOn(h, 'target')).toEqual(['durian'])
  })

  it('关掉 searchable 时残留的搜索串一律按空处理', () => {
    const h = mount({ searchable: true })
    typeIn(h.side('source').search, 'app')
    expect(shownOn(h, 'source')).toEqual(['apple'])
    h.setProps({ searchable: false })
    expect(shownOn(h, 'source')).toEqual(['apple', 'banana', 'cherry', 'durian'])
    expect(h.side('source').search.hasAttribute('hidden')).toBe(true)
  })

  it('被藏起来的勾选不对外声称自己勾着，搜索清空后原封不动地回来', () => {
    const h = mount({ searchable: true })
    click(h.item('source', 'apple'))
    typeIn(h.side('source').search, 'ch')
    // 勾还在集合里，但节点已隐去：一个看不见的节点声称"已选中"只会骗读屏
    expect(h.selection()).toEqual(['apple'])
    expect(h.item('source', 'apple').getAttribute('aria-selected')).toBe('false')
    expect(h.side('source').selectAll.getAttribute('aria-checked')).toBe('false')
    typeIn(h.side('source').search, '')
    expect(h.item('source', 'apple').getAttribute('aria-selected')).toBe('true')
    expect(h.side('source').selectAll.getAttribute('aria-checked')).toBe('mixed')
  })

  it('被搜索藏起来的条目不再是导航落点', () => {
    const h = mount({ searchable: true })
    h.side('source').list.focus()
    expect(focusedValue()).toBe('apple')
    typeIn(h.side('source').search, 'r')
    // apple 隐去了：锚点作废，容器重新兜底
    expect(h.item('source', 'apple').getAttribute('tabindex')).toBe('-1')
    expect(h.side('source').list.getAttribute('tabindex')).toBe('0')
    // 焦点此刻还挂在已隐去的 apple 上；先真的离场，再从列表外重新进来
    active().blur()
    h.side('source').list.focus()
    expect(focusedValue()).toBe('cherry')
  })
})

describe('连接层：整体禁用与受控', () => {
  it('整体禁用：三个按钮都是原生禁用，条目转 aria-disabled 且勾不动', () => {
    const h = mount({ disabled: true, defaultSelection: ['apple'], defaultValue: ['cherry'] })
    expect(h.toTarget.disabled).toBe(true)
    expect(h.toSource.disabled).toBe(true)
    expect(h.side('source').selectAll.disabled).toBe(true)
    expect(h.side('source').search.disabled).toBe(true)
    expect(h.side('source').list.getAttribute('aria-disabled')).toBe('true')
    expect(h.item('source', 'durian').getAttribute('aria-disabled')).toBe('true')
    click(h.item('source', 'durian'))
    expect(h.selection()).toEqual(['apple'])
    // 直接派事件绕过原生禁用的短路，验的是连接层与动作里的守卫
    h.toTarget.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(h.value()).toEqual(['cherry'])
  })

  it('受控 value：宿主不写回则两侧纹丝不动，回调照发', () => {
    const onValueChange = vi.fn()
    const h = mount({ value: ['cherry'], onValueChange })
    click(h.item('source', 'apple'))
    click(h.toTarget)
    expect(onValueChange).toHaveBeenLastCalledWith({ value: ['cherry', 'apple'] })
    expect(shownOn(h, 'target')).toEqual(['cherry'])
    h.setProps({ value: ['cherry', 'apple'] })
    expect(shownOn(h, 'target')).toEqual(['apple', 'cherry'])
  })

  it('受控 selection：同样只发意图', () => {
    const onSelectionChange = vi.fn()
    const h = mount({ selection: [], onSelectionChange })
    click(h.item('source', 'apple'))
    expect(onSelectionChange).toHaveBeenLastCalledWith({ value: ['apple'] })
    expect(h.item('source', 'apple').getAttribute('aria-selected')).toBe('false')
  })
})

describe('范围选', () => {
  it('按住 Shift 选中锚点到这一项那一段，按本侧可操作序取', () => {
    const h = mount()
    h.api().toggle('apple')
    h.api().toggle('durian', { extend: true })
    // banana 禁用，不在可操作序里，因此不被选进去
    expect(h.selection()).toEqual(['apple', 'cherry', 'durian'])
  })

  it('锚点不动、且能收缩——每一下都从基线重算', () => {
    const h = mount()
    h.api().toggle('apple')
    h.api().toggle('durian', { extend: true })
    expect(h.selection()).toEqual(['apple', 'cherry', 'durian'])
    h.api().toggle('cherry', { extend: true })
    expect(h.selection()).toEqual(['apple', 'cherry'])
  })

  it('那一段并进先前勾的，不清掉它们', () => {
    const h = mount()
    h.api().toggle('durian')
    h.api().toggle('apple')
    h.api().toggle('cherry', { extend: true })
    expect(h.selection()).toEqual(['durian', 'apple', 'cherry'])
  })

  it('锚点在另一侧时退化成普通切换——两侧是各自独立的列表', () => {
    const h = mount({ defaultValue: ['durian'] })
    // apple 在 source 侧，durian 已被搬到 target 侧
    h.api().toggle('apple')
    h.api().toggle('durian', { extend: true })
    expect(h.selection()).toEqual(['apple', 'durian'])
  })

  it('还没有锚点时退化成普通切换', () => {
    const h = mount()
    h.api().toggle('cherry', { extend: true })
    expect(h.selection()).toEqual(['cherry'])
  })
})

// ── 以下各组钉的是此前没有判据覆盖的那一半：只读、校验、取数相位、分组、
// 不回绕、Ctrl+Space、长按连发、视觉轴，以及两侧各自独立的焦点锚点与全选态。 ──

describe('连接层：只读', () => {
  it('照常浏览与搜索，但勾不动也搬不动', () => {
    const h = mount({ readOnly: true, searchable: true, defaultValue: ['cherry'], defaultSelection: ['apple'] })
    expect(h.root.getAttribute('data-readonly')).toBe('')
    expect(h.side('source').list.getAttribute('aria-readonly')).toBe('true')
    expect(h.side('source').list.getAttribute('data-readonly')).toBe('')
    // 只读不是禁用：搜索框照常可用
    expect(h.side('source').search.disabled).toBe(false)
    typeIn(h.side('source').search, 'dur')
    expect(shownOn(h, 'source')).toEqual(['durian'])
    typeIn(h.side('source').search, '')

    click(h.item('source', 'durian'))
    expect(h.selection()).toEqual(['apple'])
    expect(h.side('source').selectAll.disabled).toBe(true)
    expect(h.toTarget.disabled).toBe(true)
    expect(h.toSource.disabled).toBe(true)
  })

  it('焦点与方向键照常走，确认键与 Ctrl+A 改不了集合', () => {
    const h = mount({ readOnly: true })
    h.side('source').list.focus()
    expect(focusedValue()).toBe('apple')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('cherry')
    press(active(), ' ')
    expect(h.selection()).toEqual([])
    // Ctrl+A 在只读下连键都不吞：这一侧此刻没有它能做的事
    expect(press(active(), 'a', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(h.selection()).toEqual([])
  })

  it('只读只拦 DOM 那一路：程序化入口照旧改得动，禁用才连它一起拦', () => {
    const h = mount({ readOnly: true })
    h.api().toggle('apple')
    expect(h.selection()).toEqual(['apple'])
    h.api().move('target')
    expect(h.value()).toEqual(['apple'])

    const off = mount({ disabled: true })
    off.api().toggle('apple')
    expect(off.selection()).toEqual([])
  })
})

describe('连接层：校验失败', () => {
  it('两侧列表报 aria-invalid，根与列表带 data-invalid', () => {
    const h = mount({ invalid: true })
    expect(h.root.getAttribute('data-invalid')).toBe('')
    for (const side of ['source', 'target'] as const) {
      expect(h.side(side).list.getAttribute('aria-invalid')).toBe('true')
      expect(h.side(side).list.getAttribute('data-invalid')).toBe('')
    }
    // 没给 invalid 时列表显式报假，不靠省略
    const ok = mount()
    expect(ok.side('source').list.getAttribute('aria-invalid')).toBe('false')
    expect(ok.root.hasAttribute('data-invalid')).toBe(false)
  })
})

describe('连接层：空态与在途两个占位', () => {
  it('本侧一条可见条目都没有时空态露面：右侧起初是空的', () => {
    const h = mount()
    expect(h.side('target').empty.hasAttribute('hidden')).toBe(false)
    expect(h.side('source').empty.hasAttribute('hidden')).toBe(true)
    click(h.item('source', 'apple'))
    click(h.toTarget)
    expect(h.side('target').empty.hasAttribute('hidden')).toBe(true)
  })

  it('搜索筛干净也算空', () => {
    const h = mount({ searchable: true })
    typeIn(h.side('source').search, 'zzz')
    expect(shownOn(h, 'source')).toEqual([])
    expect(h.side('source').empty.hasAttribute('hidden')).toBe(false)
  })

  it('取数在途：两侧列表报 aria-busy，没有条目的那一侧在途占位顶上来、空态让位', () => {
    const h = mount({ loading: true })
    expect(h.root.getAttribute('data-loading')).toBe('')
    for (const side of ['source', 'target'] as const) {
      expect(h.side(side).list.getAttribute('aria-busy')).toBe('true')
      // 两者不同屏：右侧本来没有条目，空态让位给在途
      expect(h.side(side).empty.hasAttribute('hidden')).toBe(true)
    }
    // 右侧没有条目：首次加载，在途占位顶上来，文案前的环由加载环配方画
    const target = h.side('target').loading
    expect(target.hasAttribute('hidden')).toBe(false)
    expect(target.getAttribute('data-xh-loading-ring')).toBe('')
    expect(target.getAttribute('data-loading')).toBe('')
    // 左侧四条都在：后台刷新保留上一帧，列表按 aria-busy 淡下，在途占位让位
    expect(shownOn(h, 'source')).toHaveLength(4)
    expect(h.side('source').loading.hasAttribute('hidden')).toBe(true)
  })

  it('不在取数时 aria-busy 整个缺席，不写 false', () => {
    const h = mount()
    expect(h.side('source').list.hasAttribute('aria-busy')).toBe(false)
    expect(h.side('source').loading.hasAttribute('hidden')).toBe(true)
  })
})

describe('连接层：分组', () => {
  it('分组是 role=group，标题经 aria-labelledby 关联，两侧同名分组各有各的 id', () => {
    const h = mount({}, { group: true })
    const source = h.side('source')
    const target = h.side('target')
    expect(source.group.getAttribute('role')).toBe('group')
    expect(source.group.getAttribute('data-side')).toBe('source')
    expect(source.group.getAttribute('aria-labelledby')).toBe(source.groupLabel.id)
    expect(source.groupLabel.id).not.toBe('')
    // 两侧各挂一份同名分组：id 连 side 一起派生，否则两个标题撞成一个
    expect(target.groupLabel.id).not.toBe(source.groupLabel.id)
    expect(target.group.getAttribute('aria-labelledby')).toBe(target.groupLabel.id)
  })

  it('隔着分组照样导航与勾选：归属按最近的 list 判', () => {
    const h = mount({}, { group: true })
    h.side('source').list.focus()
    expect(focusedValue()).toBe('apple')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('cherry')
    press(active(), ' ')
    expect(h.selection()).toEqual(['cherry'])
  })
})

/** 两组加一条无组的条目：fruit 里 banana 禁用，salt 不属于任何组。 */
const GROUPED: TransferItem[] = [
  { value: 'apple', label: 'Apple', group: 'fruit' },
  { value: 'banana', label: 'Banana', group: 'fruit', disabled: true },
  { value: 'cherry', label: 'Cherry', group: 'fruit' },
  { value: 'carrot', label: 'Carrot', group: 'veg' },
  { value: 'leek', label: 'Leek', group: 'veg' },
  { value: 'salt', label: 'Salt' },
]

/** 某一侧某一组的分组全选格此刻的属性：每次现取，读到的是最新一轮的投影。 */
function groupTrigger(h: Harness, side: TransferSide, group: string): Record<string, any> {
  return h.api().getGroupSelectAllTriggerProps({ value: group, side }) as Record<string, any>
}

describe('分组的组员', () => {
  it('只认条目自己写的 group，顺序随传进来的集合', () => {
    expect(transferGroupItems(GROUPED, 'veg').map(item => item.value)).toEqual(['carrot', 'leek'])
    expect(transferGroupItems(GROUPED, 'none')).toEqual([])
  })
})

describe('连接层：分组全选格', () => {
  // listbox 只许拥有 option 与 group：勾选钮进不了可及性树，读屏与键盘走 Ctrl+Shift+A，组名由 group 报出
  it('是不进 Tab 序列、对读屏隐藏的原生按钮；组名经 group 的 aria-labelledby 报出', () => {
    const h = mount({ collection: GROUPED }, { group: true })
    const props = groupTrigger(h, 'source', GROUP)
    expect(props.type).toBe('button')
    expect(props.tabindex).toBe(-1)
    expect(props['aria-hidden']).toBe(true)
    expect(props.role).toBeUndefined()
    expect(props['aria-checked']).toBeUndefined()
    expect(h.side('source').group.getAttribute('aria-labelledby')).toBe(h.side('source').groupLabel.id)
    expect(props['data-side']).toBe('source')
  })

  it('空 → 半选 → 全选只算这一组：禁用条目与别的组都不进', () => {
    const h = mount({ collection: GROUPED })
    expect(groupTrigger(h, 'source', 'fruit')['data-state']).toBe('unchecked')
    click(h.item('source', 'apple'))
    expect(groupTrigger(h, 'source', 'fruit')['data-state']).toBe('indeterminate')
    expect(groupTrigger(h, 'source', 'fruit')['data-state']).toBe('indeterminate')
    expect(h.api().groupCheckState('source', 'fruit')).toBe('indeterminate')
    click(h.item('source', 'cherry'))
    expect(groupTrigger(h, 'source', 'fruit')['data-state']).toBe('checked')
    expect(groupTrigger(h, 'source', 'veg')['data-state']).toBe('unchecked')
  })

  it('点一下勾中组内全部可操作条目，再点一下取消，组外的勾选原样留着', () => {
    const h = mount({ collection: GROUPED, defaultSelection: ['carrot'] })
    groupTrigger(h, 'source', 'fruit').onClick()
    expect(h.selection()).toEqual(['carrot', 'apple', 'cherry'])
    groupTrigger(h, 'source', 'fruit').onClick()
    expect(h.selection()).toEqual(['carrot'])
  })

  it('只算本侧：组员搬到对面后归对面那一份分组全选格', () => {
    const h = mount({ collection: GROUPED, defaultValue: ['cherry'] })
    groupTrigger(h, 'source', 'fruit').onClick()
    expect(h.selection()).toEqual(['apple'])
    groupTrigger(h, 'target', 'fruit').onClick()
    expect(h.selection()).toEqual(['apple', 'cherry'])
  })

  it('被搜索藏起来的组员不算：三态与整组勾选都按看得见的那些', () => {
    const h = mount({ collection: GROUPED, searchable: true })
    typeIn(h.side('source').search, 'ch')
    groupTrigger(h, 'source', 'fruit').onClick()
    expect(h.selection()).toEqual(['cherry'])
    expect(groupTrigger(h, 'source', 'fruit')['data-state']).toBe('checked')
  })

  it('组内一个可操作条目都没有时原生禁用，点了也不动', () => {
    const h = mount({ collection: GROUPED, defaultValue: ['apple', 'cherry'] })
    // 源侧的 fruit 只剩禁用的 banana
    const props = groupTrigger(h, 'source', 'fruit')
    expect(props.disabled).toBe(true)
    expect(props['data-disabled']).toBe('')
    props.onClick()
    expect(h.selection()).toEqual([])
  })

  it('只读、整体禁用与 oneWay 的目标侧都改不了勾选', () => {
    for (const [initial, side] of [
      [{ readOnly: true }, 'source'],
      [{ disabled: true }, 'source'],
      [{ oneWay: true, defaultValue: ['apple', 'cherry'] as string[] }, 'target'],
    ] as const) {
      const h = mount({ collection: GROUPED, ...initial })
      const props = groupTrigger(h, side, 'fruit')
      expect(props.disabled).toBe(true)
      props.onClick()
      expect(h.selection()).toEqual([])
    }
  })

  it('主键按下不抢焦点', () => {
    const h = mount({ collection: GROUPED })
    const down = new PointerEvent('pointerdown', { button: 0, cancelable: true })
    groupTrigger(h, 'source', 'fruit').onPointerDown(down)
    expect(down.defaultPrevented).toBe(true)
  })
})

describe('连接层：Ctrl+Shift+A 切换焦点条目所在的组', () => {
  it('勾中焦点条目那一组本侧的可操作条目，再按一次取消', () => {
    const h = mount({ collection: GROUPED })
    h.item('source', 'carrot').focus()
    expect(press(active(), 'A', { ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(true)
    expect(h.selection()).toEqual(['carrot', 'leek'])
    press(active(), 'A', { metaKey: true, shiftKey: true })
    expect(h.selection()).toEqual([])
  })

  it('按住连发只认第一下', () => {
    const h = mount({ collection: GROUPED })
    h.item('source', 'apple').focus()
    press(active(), 'A', { ctrlKey: true, shiftKey: true })
    press(active(), 'A', { ctrlKey: true, shiftKey: true, repeat: true })
    expect(h.selection()).toEqual(['apple', 'cherry'])
  })

  it('焦点条目不属于任何组时放行给页面，也不退成整侧全选', () => {
    const h = mount({ collection: GROUPED })
    h.item('source', 'salt').focus()
    expect(press(active(), 'A', { ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(false)
    expect(h.selection()).toEqual([])
  })

  it('只读时不认', () => {
    const h = mount({ collection: GROUPED, readOnly: true })
    h.item('source', 'apple').focus()
    press(active(), 'A', { ctrlKey: true, shiftKey: true })
    expect(h.selection()).toEqual([])
  })

  it('不带 Shift 的 Ctrl+A 仍是整侧全选', () => {
    const h = mount({ collection: GROUPED })
    h.item('source', 'apple').focus()
    press(active(), 'a', { ctrlKey: true })
    expect(h.selection()).toEqual(['apple', 'cherry', 'carrot', 'leek', 'salt'])
  })
})

describe('连接层：不回绕', () => {
  it('loop=false 时走到尽头就停在原处，扩选也不再多勾一个', () => {
    const h = mount({ loop: false })
    h.side('source').list.focus()
    press(active(), 'End')
    expect(focusedValue()).toBe('durian')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('durian')
    press(active(), 'ArrowDown', { shiftKey: true })
    expect(focusedValue()).toBe('durian')
    expect(h.selection()).toEqual([])
    press(active(), 'Home')
    expect(focusedValue()).toBe('apple')
    press(active(), 'ArrowUp')
    expect(focusedValue()).toBe('apple')
  })
})

describe('连接层：修饰键与长按', () => {
  it('ctrl+Space 与裸空格同义', () => {
    const h = mount()
    h.side('source').list.focus()
    expect(press(active(), ' ', { ctrlKey: true }).defaultPrevented).toBe(true)
    expect(h.selection()).toEqual(['apple'])
    press(active(), ' ', { metaKey: true })
    expect(h.selection()).toEqual([])
  })

  it('按住不放连发的那些不来回翻转：切换类按键只认第一下', () => {
    const h = mount()
    h.side('source').list.focus()
    press(active(), ' ')
    expect(h.selection()).toEqual(['apple'])
    press(active(), ' ', { repeat: true })
    expect(h.selection()).toEqual(['apple'])
    press(active(), 'a', { ctrlKey: true })
    expect(h.selection()).toEqual(['apple', 'cherry', 'durian'])
    press(active(), 'a', { ctrlKey: true, repeat: true })
    expect(h.selection()).toEqual(['apple', 'cherry', 'durian'])
  })

  it('带 Alt 或 Ctrl 的方向键不算导航，键放行给页面', () => {
    const h = mount()
    h.side('source').list.focus()
    expect(press(active(), 'ArrowDown', { altKey: true }).defaultPrevented).toBe(false)
    expect(focusedValue()).toBe('apple')
    expect(press(active(), 'ArrowDown', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(focusedValue()).toBe('apple')
  })
})

describe('连接层：两侧各自独立', () => {
  it('焦点锚点两侧各存一份：焦点搬到对面，只有原来那侧退回容器兜底', () => {
    const h = mount({ defaultValue: ['cherry', 'durian'] })
    h.side('source').list.focus()
    expect(focusedValue()).toBe('apple')
    expect(h.side('source').list.getAttribute('tabindex')).toBe('-1')

    h.side('target').list.focus()
    expect(focusedValue()).toBe('cherry')
    // 左侧的锚点跟着焦点一起走了，那一侧重新由容器兜底
    expect(h.side('source').list.getAttribute('tabindex')).toBe('0')
    expect(h.item('source', 'apple').getAttribute('tabindex')).toBe('-1')
    expect(h.side('target').list.getAttribute('tabindex')).toBe('-1')
    expect(h.item('target', 'cherry').getAttribute('tabindex')).toBe('0')
  })

  it('全选态两侧各算各的：左侧全勾不会把右侧也说成全勾', () => {
    const h = mount({ defaultValue: ['cherry', 'durian'] })
    click(h.side('source').selectAll)
    expect(h.side('source').selectAll.getAttribute('aria-checked')).toBe('true')
    expect(h.side('target').selectAll.getAttribute('aria-checked')).toBe('false')
    expect(h.side('source').count.getAttribute('data-checked-count')).toBe('1')
    expect(h.side('target').count.getAttribute('data-checked-count')).toBe('0')
  })
})

describe('连接层：视觉轴与读取面', () => {
  it('语气与尺寸只打在根上，子部件不重复标注', () => {
    const h = mount({ tone: 'success', size: 'lg' })
    expect(h.root.getAttribute('data-tone')).toBe('success')
    expect(h.root.getAttribute('data-size')).toBe('lg')
    expect(h.side('source').list.hasAttribute('data-tone')).toBe(false)
    expect(h.item('source', 'apple').hasAttribute('data-size')).toBe(false)
  })

  it('setValue / setSelection 去重且保序', () => {
    const h = mount()
    h.api().setValue(['cherry', 'apple', 'cherry'])
    expect(h.value()).toEqual(['cherry', 'apple'])
    h.api().setSelection(['apple', 'apple'])
    expect(h.selection()).toEqual(['apple'])
  })

  it('api 的读取面与两侧推导同一口径', () => {
    const h = mount({ defaultValue: ['cherry'], defaultSelection: ['apple'] })
    const api = h.api()
    expect(api.sideOf('cherry')).toBe('target')
    expect(api.sideOf('apple')).toBe('source')
    expect(api.checkedValues('source')).toEqual(['apple'])
    expect(api.checkedValues('target')).toEqual([])
    expect(api.canMove('target')).toBe(true)
    expect(api.canMove('source')).toBe(false)
    expect(api.query('source')).toBe('')
  })
})

describe('collection Item 家族投影', () => {
  it('条目投影 page 语境的行角色与尺寸；勾选方框是前导标记、文字落 text 槽', () => {
    const h = mount({ size: 'lg', defaultSelection: ['apple'] })
    expect(h.item('source', 'apple').dataset).toMatchObject({ xhCollectionItem: '', xhCollectionSize: 'lg', xhCollectionContext: 'page' })
    expect(h.item('source', 'apple').getAttribute('aria-selected')).toBe('true')
    expect(h.item('source', 'banana').dataset).toMatchObject({ xhCollectionItem: '', disabled: '' })
    expect(mount().item('source', 'apple').dataset.xhCollectionSize).toBe('md')
    const item = { value: 'apple', side: 'source' as const }
    expect((h.api().getItemTextProps(item) as Record<string, unknown>)['data-xh-collection-slot']).toBe('text')
    expect((h.api().getItemCheckboxProps(item) as Record<string, unknown>)['data-xh-collection-slot']).toBe('prefix')
  })

  it('两颗搬运钮接 Action Control 的 icon 档 subtle 形态，正方盒固定 sm 档', () => {
    const h = mount({ size: 'lg' })
    for (const el of [h.toTarget, h.toSource]) {
      expect(el.dataset).toMatchObject({
        xhActionControl: '',
        xhActionProfile: 'icon',
        xhActionVariant: 'subtle',
        xhActionDisplay: 'always',
        xhActionSize: 'sm',
      })
    }
  })
})

describe('按压通道：Space / Enter 与触屏按住投影 data-pressed，四类部件共用一个机器、按部件键分开记', () => {
  const keyUp = (el: HTMLElement, key: string): void => {
    el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }))
  }
  const touch = (el: HTMLElement, type: 'pointerdown' | 'pointerup' | 'pointercancel'): void => {
    el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true, cancelable: true, button: 0 }))
  }
  const pressed = (el: HTMLElement): boolean => el.hasAttribute('data-pressed')

  /** 六件全走一遍：keydown / keyup、Enter 后失焦、触屏按下 / 取消 / 抬起、鼠标不走这一路。 */
  const cycle = (el: HTMLElement): void => {
    expect(pressed(el)).toBe(false)
    press(el, ' ')
    expect(pressed(el)).toBe(true)
    keyUp(el, ' ')
    expect(pressed(el)).toBe(false)
    press(el, 'Enter')
    expect(pressed(el)).toBe(true)
    el.dispatchEvent(new FocusEvent('blur'))
    expect(pressed(el)).toBe(false)
    touch(el, 'pointerdown')
    expect(pressed(el)).toBe(true)
    touch(el, 'pointercancel')
    expect(pressed(el)).toBe(false)
    touch(el, 'pointerdown')
    expect(pressed(el)).toBe(true)
    touch(el, 'pointerup')
    expect(pressed(el)).toBe(false)
    el.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true, cancelable: true, button: 0 }))
    expect(pressed(el)).toBe(false)
  }

  it('条目：Space 按住投影，勾选语义照旧由 list 承担；另一条目的 keyup 不把它松开；同一 value 只亮归属那一侧', () => {
    const h = mount()
    const apple = h.item('source', 'apple')
    apple.focus()
    press(apple, ' ')
    expect(pressed(apple)).toBe(true)
    expect(h.selection()).toEqual(['apple'])
    expect(pressed(h.item('target', 'apple'))).toBe(false)
    keyUp(h.item('source', 'cherry'), ' ')
    expect(pressed(apple)).toBe(true)
    keyUp(apple, ' ')
    expect(pressed(apple)).toBe(false)
    cycle(apple)
  })

  it('全选格与两颗搬运按钮：接同一副按压面', () => {
    const h = mount({ defaultSelection: ['apple'] })
    cycle(h.side('source').selectAll)
    cycle(h.toTarget)
    // 对面没有勾中的条目：往回搬的按钮原生 disabled，不进
    press(h.toSource, ' ')
    touch(h.toSource, 'pointerdown')
    expect(pressed(h.toSource)).toBe(false)
  })

  it('不进：禁用条目、藏起的条目、无可操作条目的全选格；禁用 / 只读 / 加载时四类都不进', () => {
    const h = mount({ defaultSelection: ['apple'] })
    touch(h.item('source', 'banana'), 'pointerdown')
    expect(pressed(h.item('source', 'banana'))).toBe(false)
    touch(h.item('target', 'apple'), 'pointerdown')
    expect(pressed(h.item('target', 'apple'))).toBe(false)
    press(h.side('target').selectAll, ' ')
    expect(pressed(h.side('target').selectAll)).toBe(false)
    for (const inert of [{ disabled: true }, { readOnly: true }, { loading: true }] as Partial<Props>[]) {
      const g = mount({ defaultSelection: ['apple'], ...inert })
      const apple = g.item('source', 'apple')
      apple.focus()
      press(apple, ' ')
      press(g.side('source').selectAll, ' ')
      press(g.toTarget, ' ')
      touch(g.toSource, 'pointerdown')
      expect(pressed(apple)).toBe(false)
      expect(pressed(g.side('source').selectAll)).toBe(false)
      expect(pressed(g.toTarget)).toBe(false)
      expect(pressed(g.toSource)).toBe(false)
    }
  })

  it('按住途中转入禁用 / 只读 / 加载：按压面由机器自己收；按住 Enter 搬完后按钮失去可搬的条目也由机器收', () => {
    for (const inert of [{ disabled: true }, { readOnly: true }, { loading: true }] as Partial<Props>[]) {
      const h = mount()
      const apple = h.item('source', 'apple')
      apple.focus()
      press(apple, ' ')
      expect(pressed(apple)).toBe(true)
      h.setProps(inert)
      expect(pressed(apple)).toBe(false)
    }
    const h = mount({ defaultSelection: ['apple'] })
    press(h.toTarget, 'Enter')
    expect(pressed(h.toTarget)).toBe(true)
    click(h.toTarget)
    expect(h.value()).toEqual(['apple'])
    expect(h.toTarget.hasAttribute('disabled')).toBe(true)
    expect(pressed(h.toTarget)).toBe(false)
  })
})

describe('逐条语气', () => {
  it('写了 tone 的那条投影 data-tone，搬到另一侧仍带着自己的语气', () => {
    const h = mount({
      collection: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', tone: 'danger' }],
      defaultValue: ['b'],
    })
    expect((h.api().getItemProps({ value: 'b', side: 'target' }) as Record<string, unknown>)['data-tone']).toBe('danger')
    expect((h.api().getItemProps({ value: 'a', side: 'source' }) as Record<string, unknown>)['data-tone']).toBeUndefined()
  })
})

describe('副文本', () => {
  it('取值器落家族的 description 槽', () => {
    const props = mount().api().getItemDescriptionProps({ value: 'a', side: 'source' }) as Record<string, unknown>
    expect(props['data-xh-collection-slot']).toBe('description')
    expect(props['data-part']).toBe('item-description')
  })
})

describe('分页', () => {
  it('页数、夹页码与切页：不分页或没有条目时恒为 1 页', () => {
    expect(transferPageSize(undefined)).toBeUndefined()
    expect(transferPageSize(0)).toBeUndefined()
    expect(transferPageSize(-3)).toBeUndefined()
    expect(transferPageSize(2.7)).toBe(2)
    expect(transferPageCount(5, 2)).toBe(3)
    expect(transferPageCount(0, 2)).toBe(1)
    expect(transferPageCount(5, undefined)).toBe(1)
    expect(transferClampPage(9, 3)).toBe(3)
    expect(transferClampPage(0, 3)).toBe(1)
    expect(transferClampPage(Number.NaN, 3)).toBe(1)
    expect(transferPageItems(['a', 'b', 'c', 'd', 'e'], 3, 2)).toEqual(['e'])
    expect(transferPageItems(['a', 'b'], 1, undefined)).toEqual(['a', 'b'])
  })

  it('每侧只渲染当前这一页，其余条目带 hidden；两侧各翻各的', () => {
    const h = mount({ pageSize: 2, defaultValue: ['durian'] })
    expect(h.api().pageCount('source')).toBe(2)
    expect(h.api().pageCount('target')).toBe(1)
    expect(shownOn(h, 'source')).toEqual(['apple', 'banana'])
    h.api().setPage('source', 2)
    expect(shownOn(h, 'source')).toEqual(['cherry'])
    expect(h.api().page('source')).toBe(2)
    expect(shownOn(h, 'target')).toEqual(['durian'])
    // 越界的页码夹回页数之内
    h.api().setPage('source', 9)
    expect(h.api().page('source')).toBe(2)
  })

  it('全选、三态、计数与搬运按整侧算，不受分页影响', () => {
    const h = mount({ pageSize: 1 })
    expect(h.api().visibleItems('source').map(item => item.value)).toEqual(['apple'])
    expect(h.api().filteredItems('source')).toHaveLength(4)
    h.api().toggleAll('source')
    // banana 禁用，不进勾选
    expect(h.selection()).toEqual(['apple', 'cherry', 'durian'])
    expect(h.api().checkState('source')).toBe('checked')
    expect(h.side('source').count.getAttribute('data-count')).toBe('4')
    expect(h.side('source').count.getAttribute('data-checked-count')).toBe('3')
    h.api().move('target')
    expect(h.value()).toEqual(['apple', 'cherry', 'durian'])
  })

  it('搬走条目后页数变少，页码夹回最后一页；搜索串一变回到第 1 页', () => {
    const h = mount({ pageSize: 1, searchable: true })
    h.api().setPage('source', 4)
    expect(shownOn(h, 'source')).toEqual(['durian'])
    h.api().toggle('durian')
    h.api().move('target')
    expect(h.api().pageCount('source')).toBe(3)
    expect(h.api().page('source')).toBe(3)
    expect(shownOn(h, 'source')).toEqual(['cherry'])

    h.api().setQuery('source', 'e')
    expect(h.api().page('source')).toBe(1)
    expect(shownOn(h, 'source')).toEqual(['apple'])
  })

  it('方向键只在当前这一页里走', () => {
    const h = mount({ pageSize: 2 })
    h.api().setPage('source', 2)
    const cherry = h.item('source', 'cherry')
    cherry.focus()
    press(cherry, 'ArrowDown')
    expect(document.activeElement).toBe(h.item('source', 'durian'))
    press(h.item('source', 'durian'), 'ArrowDown')
    // 回绕也只绕回本页的第一条
    expect(document.activeElement).toBe(cherry)
  })
})

describe('transfer 必填', () => {
  it('已选一侧的列表报 aria-required，缺省显式 false；待选一侧不写；根带 data-required', () => {
    expect(mount().side('target').list.getAttribute('aria-required')).toBe('false')
    const h = mount({ required: true })
    expect(h.side('target').list.getAttribute('aria-required')).toBe('true')
    expect(h.side('source').list.hasAttribute('aria-required')).toBe(false)
    expect(h.root.hasAttribute('data-required')).toBe(true)
    expect(h.api().required).toBe(true)
  })

  it('不给 value 是空值占位：视觉隐藏的文本输入、值为空串，必填时带原生 required；有值的影子照旧是 hidden', () => {
    const api = mount({ required: true, name: 'roles' }).api()
    const placeholder = api.getHiddenInputProps() as Record<string, unknown>
    expect(placeholder.type).toBe('text')
    expect(placeholder.value).toBe('')
    expect(placeholder.name).toBe('roles')
    expect(placeholder.required).toBe(true)
    expect(placeholder['aria-hidden']).toBe(true)
    const filled = api.getHiddenInputProps({ value: 'a' }) as Record<string, unknown>
    expect(filled.type).toBe('hidden')
    expect(filled.required).toBeUndefined()
  })
})
