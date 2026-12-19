// @vitest-environment jsdom
import type { Anchor, PositionEnginePort, PositionOptions, PositionResult, RuntimeConfig } from '@xihan-ui/core'
import type { ExitLease, PresenceHandle } from '@xihan-ui/core/presence'
import type { VanillaRuntime } from '@xihan-ui/core/vanilla'
import type { TreeNode } from '../src/tree'
import type { TreeSelectApi, TreeSelectSchema } from '../src/tree-select'
import { createCounterIdGenerator, createRuntimeConfig, createScope, createService, normalizeProps } from '@xihan-ui/core'
import { createPresence } from '@xihan-ui/core/presence'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flattenTree } from '../src/tree'
import { connectTreeSelect, defaultTreeSelectFilter, filterTreeSelectNodes, treeSelectMachine } from '../src/tree-select'

type Props = TreeSelectSchema['props']

/**
 * 一棵有深度的树：src 下面还套着 utils，readme 禁用（导航与检索都跳过它，
 * 但它仍可聚焦、仍是导航起点），docs 的 children 是空数组——「暂时没有子项的目录」
 * 也得算分支，否则它就报不出 aria-expanded。
 * label 用拉丁字母，连打检索按首字母匹配得上。
 */
const COLLECTION: TreeNode[] = [
  {
    value: 'src',
    label: 'Source',
    children: [
      { value: 'index', label: 'Index' },
      {
        value: 'utils',
        label: 'Utils',
        children: [
          { value: 'dom', label: 'Dom' },
          { value: 'math', label: 'Math' },
        ],
      },
      { value: 'readme', label: 'Readme', disabled: true },
    ],
  },
  { value: 'docs', label: 'Docs', children: [] },
  { value: 'license', label: 'License' },
]

const listeners = new WeakMap<HTMLElement, Map<string, EventListener>>()
const BOOLEAN_ATTRS = new Set(['disabled', 'hidden', 'readonly', 'required'])
// 隐藏输入的 value 只能走 DOM property：与 WC 侧的 spreader 同一套规则
const PROP_KEYS = new Set(['value'])

/**
 * 最小 spread：与 WC 侧同一套翻译规则（on 之后全小写做事件名，布尔属性 toggle，value 落 property）。
 * 有它才跑得到真实事件流——纯粹比对 connect 的返回值只能验静态属性，
 * 「按键落到哪一行上」这类事实必须有活 DOM 才立得住。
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

interface BranchEls {
  branch: HTMLElement
  control: HTMLElement
  trigger: HTMLElement
  indicator: HTMLElement
  text: HTMLElement
  content: HTMLElement
}

interface ItemEls {
  item: HTMLElement
  text: HTMLElement
  indicator: HTMLElement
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
  api: () => TreeSelectApi
  config: RuntimeConfig
  presence: PresenceHandle | null
  root: HTMLElement
  trigger: HTMLButtonElement
  valueText: HTMLElement
  clear: HTMLButtonElement
  content: HTMLElement
  treeEl: HTMLElement
  /** 作者放在树上方的搜索框，用来钉住落点不被 Tab 序列探测抢走。 */
  searchBox: HTMLInputElement
  hiddenInput: HTMLInputElement
  branch: (value: string) => BranchEls
  item: (value: string) => ItemEls
  /** 节点元素：分支取 branch，叶子取 item。 */
  node: (value: string) => HTMLElement
  /** 摘掉一个叶子（模拟调用方换数据）。 */
  removeItem: (value: string) => void
  /** 适配器才发得出的 DOM 事实（如节点卸载带走了焦点），测试里直接送给机器。 */
  send: (event: TreeSelectSchema['event']) => void
  setProps: (next: Partial<Props>) => void
  render: () => void
  state: () => string
  value: () => string[]
  expanded: () => string[]
  focused: () => string | null
  returnFocus: () => boolean
  /** 被定位的浮层容器。 */
  positioner: HTMLElement
  position: () => PositionResult | null
  /** 换掉锚点 / 浮层 ref，用来验它们缺席时不挂订阅。 */
  setRef: (key: 'getAnchorEl' | 'getFloatingEl', value: () => HTMLElement | null) => void
}

const runtimes: VanillaRuntime[] = []

function mount(initial: Partial<Props> = {}, options: MountOptions = {}): Harness {
  const doc = document
  const runtime = createVanillaRuntime()
  runtimes.push(runtime)
  // props 挂在 signal 上：布尔态受控（open）靠 watch 里的 track 回写，
  // 而 track 只在有值真的变过时才复查——直接改一个普通对象，宿主的写回就被静默吞掉了
  const props = runtime.signal<Partial<Props>>({ collection: COLLECTION, ...initial })
  // 作者标记镜像的是机器手上的那份 collection：两边不同源的话，
  // 摊平算出来的可见行在 DOM 里一个也找不到，用例会假绿
  const collection = props.get().collection ?? []

  const idGen = createCounterIdGenerator()
  const scope = createScope(null, idGen)

  const root = doc.createElement('div')
  const label = doc.createElement('span')
  label.textContent = '目录'
  const trigger = doc.createElement('button')
  const valueText = doc.createElement('span')
  const indicator = doc.createElement('span')
  const clear = doc.createElement('button')
  trigger.append(valueText, indicator)
  const positioner = doc.createElement('div')
  const content = doc.createElement('div')
  const treeEl = doc.createElement('div')
  const hiddenInput = doc.createElement('input')
  // 作者常在树上方放一个搜索框（docs 的过滤示例即如此）。它排在树前面，
  // 焦点域若把落点交给 Tab 序列探测就会先撞上它——用例据此钉住「落点是树而不是它」
  const searchBox = doc.createElement('input')
  searchBox.type = 'search'
  content.append(searchBox, treeEl)
  positioner.appendChild(content)
  root.append(hiddenInput, label, trigger, clear, positioner)

  const branches = new Map<string, BranchEls>()
  const items = new Map<string, ItemEls>()

  // 作者标记镜像 collection：分支裹着自己的 branch-content，子层长在里面。
  // 箭头与勾选标记都带字形且排在文本前面——真实皮肤就是这么长的，
  // 连打检索若去读节点 textContent 会当场被它们挡住
  const build = (nodes: readonly TreeNode[], host: HTMLElement): void => {
    for (const node of nodes) {
      const text = doc.createElement('span')
      text.textContent = node.label ?? node.value
      const indicatorEl = doc.createElement('span')
      indicatorEl.textContent = '✓'
      if (Array.isArray(node.children)) {
        const branch = doc.createElement('div')
        const control = doc.createElement('div')
        const branchTrigger = doc.createElement('span')
        branchTrigger.textContent = '▸'
        const branchContent = doc.createElement('div')
        control.append(branchTrigger, indicatorEl, text)
        branch.append(control, branchContent)
        host.appendChild(branch)
        branches.set(node.value, {
          branch,
          control,
          trigger: branchTrigger,
          indicator: indicatorEl,
          text,
          content: branchContent,
        })
        build(node.children, branchContent)
        continue
      }
      const item = doc.createElement('div')
      item.append(indicatorEl, text)
      host.appendChild(item)
      items.set(node.value, { item, text, indicator: indicatorEl })
    }
  }
  build(collection, treeEl)
  doc.body.appendChild(root)

  const service = createService(treeSelectMachine, { props: () => props.get(), runtime, scope })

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
    const api = connectTreeSelect(service, normalizeProps)
    spread(root, api.getRootProps() as Record<string, unknown>)
    spread(label, api.getLabelProps() as Record<string, unknown>)
    spread(trigger, api.getTriggerProps() as Record<string, unknown>)
    spread(valueText, api.getValueTextProps() as Record<string, unknown>)
    valueText.textContent = api.displayText
    spread(indicator, api.getIndicatorProps() as Record<string, unknown>)
    spread(clear, api.getClearTriggerProps() as Record<string, unknown>)
    spread(positioner, api.getPositionerProps() as Record<string, unknown>)
    spread(content, api.getContentProps() as Record<string, unknown>)
    spread(treeEl, api.getTreeProps() as Record<string, unknown>)
    // 开了搜索时作者放的那个框就是搜索框部件；没开时它只是个普通输入框，钉住「落点是树而不是它」
    if (props.get().searchable)
      spread(searchBox, api.getInputProps() as Record<string, unknown>)
    spread(hiddenInput, api.value.length
      ? api.getHiddenInputProps({ value: api.value[0]! }) as Record<string, unknown>
      : { type: 'hidden', name: undefined, disabled: true, value: '' })
    for (const [value, b] of branches) {
      const node = { value }
      spread(b.branch, api.getBranchProps(node) as Record<string, unknown>)
      spread(b.control, api.getBranchControlProps(node) as Record<string, unknown>)
      spread(b.trigger, api.getBranchTriggerProps(node) as Record<string, unknown>)
      spread(b.indicator, api.getBranchIndicatorProps(node) as Record<string, unknown>)
      spread(b.text, api.getBranchTextProps(node) as Record<string, unknown>)
      spread(b.content, api.getBranchContentProps(node) as Record<string, unknown>)
    }
    for (const [value, i] of items) {
      const node = { value }
      spread(i.item, api.getItemProps(node) as Record<string, unknown>)
      spread(i.text, api.getItemTextProps(node) as Record<string, unknown>)
      spread(i.indicator, api.getItemIndicatorProps(node) as Record<string, unknown>)
    }
  }

  runtime.start()
  // 任一 cell 变化即重渲，与两个适配器同语义（受控时内部不写值，因此也不会重渲——
  // 那一路要宿主自己写回 props，由 setProps 承担）
  runtime.subscribe(render)
  render()

  return {
    api: () => connectTreeSelect(service, normalizeProps),
    config,
    presence,
    root,
    trigger: trigger as HTMLButtonElement,
    valueText,
    clear: clear as HTMLButtonElement,
    content,
    treeEl,
    searchBox: searchBox as HTMLInputElement,
    hiddenInput: hiddenInput as HTMLInputElement,
    branch: v => branches.get(v)!,
    item: v => items.get(v)!,
    node: v => branches.get(v)?.branch ?? items.get(v)!.item,
    removeItem: (v) => {
      items.get(v)!.item.remove()
      items.delete(v)
      render()
    },
    send: event => service.send(event),
    setProps: (next) => {
      props.set({ ...props.get(), ...next })
      render()
    },
    render,
    state: () => service.state.get(),
    value: () => service.context.get('value'),
    expanded: () => service.context.get('expandedValue'),
    focused: () => service.context.get('focusedValue'),
    returnFocus: () => service.context.get('returnFocus'),
    positioner,
    position: () => service.context.get('position'),
    setRef: (key, value) => service.refs.set(key, value),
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

/** 当下持有焦点的元素，按键一律从它发出（键盘处理器在 tree 上收口，靠冒泡）。 */
function active(): HTMLElement {
  return (document.activeElement as HTMLElement | null) ?? document.body
}

function focusedValue(): string | null {
  return document.activeElement?.getAttribute('data-value') ?? null
}

/** flush 在 vanilla 运行时是一枚微任务；消解层的交互再等一枚微任务武装。 */
function tick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0))
}

/** 焦点域的挂载聚焦排在 requestAnimationFrame 上，最多重试三帧。 */
function settle(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 80))
}

afterEach(() => {
  for (const runtime of runtimes.splice(0)) runtime.stop()
  document.body.innerHTML = ''
})

describe('treeSelectMachine 开合与受控', () => {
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
})

describe('选中值与显示文本', () => {
  it('裸串是单选简写，内部一律归一成数组', () => {
    expect(mount({ defaultValue: 'index' }).value()).toEqual(['index'])
    expect(mount({ defaultValue: ['index', 'dom'], multiple: true }).value()).toEqual(['index', 'dom'])
    expect(mount().value()).toEqual([])
  })

  it('显示文本取 collection 的 label：藏在收起分支里的选中值照样报得出名字', () => {
    // dom 在 src/utils 里，两层都没展开，DOM 上那个节点此刻是 hidden 的
    const h = mount({ defaultValue: 'dom', placeholder: '请选择' })
    expect(h.api().valueText).toBe('Dom')
    expect(h.api().displayText).toBe('Dom')
    expect(h.valueText.getAttribute('data-placeholder')).toBeNull()
  })

  it('无选中时显示 placeholder，并把 data-placeholder 打在 trigger 与 value-text 上', () => {
    const h = mount({ placeholder: '请选择' })
    expect(h.api().valueText).toBeNull()
    expect(h.api().displayText).toBe('请选择')
    expect(h.trigger.getAttribute('data-placeholder')).toBe('')
    expect(h.valueText.getAttribute('data-placeholder')).toBe('')
  })

  it('多选把多个 label 连成一串', () => {
    const h = mount({ multiple: true, defaultValue: ['index', 'license'] })
    expect(h.api().displayText).toBe('Index, License')
  })

  it('label 缺省退回 value', () => {
    const h = mount({ collection: [{ value: 'bare' }], defaultValue: 'bare' })
    expect(h.api().displayText).toBe('bare')
  })

  it('setValue 单选截断到一个、多选去重：公开 API 造不出 UI 造不出的选中集合', () => {
    const single = mount()
    single.api().setValue(['index', 'license'])
    expect(single.value()).toEqual(['index'])

    const multi = mount({ multiple: true })
    multi.api().setValue(['index', 'index', 'license'])
    expect(multi.value()).toEqual(['index', 'license'])
  })

  it('单值表单出口：name 缺省不参与提交，整控件禁用则不提交', () => {
    const h = mount({ multiple: true, defaultValue: ['index', 'license'] })
    expect(h.hiddenInput.getAttribute('type')).toBe('hidden')
    expect(h.hiddenInput.getAttribute('name')).toBeNull()
    expect(h.hiddenInput.value).toBe('index')

    h.setProps({ name: 'dir' })
    expect(h.hiddenInput.getAttribute('name')).toBe('dir')
    expect(h.api().value.map(value => h.api().getHiddenInputProps({ value })))
      .toEqual([
        expect.objectContaining({ type: 'hidden', name: 'dir', value: 'index' }),
        expect.objectContaining({ type: 'hidden', name: 'dir', value: 'license' }),
      ])
    h.setProps({ disabled: true })
    expect(h.hiddenInput.hasAttribute('disabled')).toBe(true)
  })
})

describe('多选标签', () => {
  it('已选项按选中先后排成标签，文字取 collection 的 label；maxTagCount 之外的折进 +N', () => {
    const h = mount({ multiple: true, defaultValue: ['license', 'dom', 'index', 'math'], maxTagCount: 2 })
    expect(h.api().tags).toEqual([{ value: 'license', label: 'License' }, { value: 'dom', label: 'Dom' }])
    expect(h.api().overflowCount).toBe(2)
    expect(h.api().overflowText).toBe('+2')
  })

  it('不给 maxTagCount 时最多摆 3 枚；+N 的文字走 translations.overflowTag', () => {
    const h = mount({ multiple: true, defaultValue: ['license', 'dom', 'index', 'math'], translations: { overflowTag: count => `还有 ${count} 项` } })
    expect(h.api().tags).toHaveLength(3)
    const overflow = h.api().getOverflowTagProps() as Record<string, unknown>
    expect(overflow).toMatchObject({ 'data-scope': 'tag', 'data-count': '1' })
    expect(h.api().overflowText).toBe('还有 1 项')
  })

  it('标签行投影标签行家族，无选中时收起；每枚标签是 tag 的 root，形态按盒的面派', () => {
    const h = mount({ multiple: true, variant: 'subtle' })
    expect(h.api().getTagListProps()).toMatchObject({ 'data-xh-tag-list': '', 'hidden': true })
    h.api().setValue(['dom'])
    expect((h.api().getTagListProps() as Record<string, unknown>).hidden).toBeUndefined()
    expect(h.api().getTagProps({ value: 'dom' })).toMatchObject({ 'data-scope': 'tag', 'data-part': 'root', 'data-value': 'dom', 'data-variant': 'outline' })
  })

  it('删除钮可及名走 translations.deleteItem，点它摘掉那个值；只读时留位、原生 disabled', () => {
    const h = mount({ multiple: true, defaultValue: ['index', 'dom'], translations: { deleteItem: label => `移除${label}` } })
    const button = document.createElement('button')
    document.body.append(button)
    spread(button, h.api().getItemDeleteTriggerProps({ value: 'index' }) as Record<string, unknown>)
    expect(button.getAttribute('aria-label')).toBe('移除Index')
    click(button)
    expect(h.value()).toEqual(['dom'])

    const ro = mount({ multiple: true, defaultValue: ['index'], readOnly: true })
    expect(ro.api().getItemDeleteTriggerProps({ value: 'index' })).toMatchObject({ disabled: true })
  })

  it('deselect 摘掉一个选中值，其余保持选中先后', () => {
    const h = mount({ multiple: true, defaultValue: ['index', 'dom', 'license'] })
    h.api().deselect('dom')
    expect(h.value()).toEqual(['index', 'license'])
  })
})

describe('浮层内搜索', () => {
  const rowsOf = (h: Harness): string[] => h.api().visibleNodes.map(row => row.value)

  it('裁剪规则：命中的节点整枝留下；只有子孙命中的分支只留命中的那几枝并展开；一枝不剩的去掉', () => {
    const view = filterTreeSelectNodes(COLLECTION, 'dom', defaultTreeSelectFilter)
    expect(view.nodes.map(n => n.value)).toEqual(['src'])
    expect(view.nodes[0]!.children!.map(n => n.value)).toEqual(['utils'])
    expect(view.expanded.sort()).toEqual(['src', 'utils'])
    const branchHit = filterTreeSelectNodes(COLLECTION, 'utils', defaultTreeSelectFilter)
    expect(branchHit.nodes[0]!.children![0]!.children!.map(n => n.value)).toEqual(['dom', 'math'])
    expect(filterTreeSelectNodes(COLLECTION, 'zzz', defaultTreeSelectFilter).nodes).toEqual([])
  })

  it('没开 searchable 时搜索框带 hidden；开了之后照常露面并自带可及名', () => {
    expect(mount().api().getInputProps()).toMatchObject({ hidden: true })
    const h = mount({ searchable: true })
    expect(h.searchBox.hidden).toBe(false)
    expect(h.searchBox.getAttribute('aria-label')).toBe('Search')
    expect(h.searchBox.getAttribute('aria-controls')).toBe(h.treeEl.id)
  })

  it('搜索框带缺省占位文字，translations.searchPlaceholder 可以覆盖', () => {
    expect(mount({ searchable: true }).searchBox.getAttribute('placeholder')).toBe('Search options')
    expect(mount({ searchable: true, translations: { searchPlaceholder: '按名称或编码搜索' } }).searchBox.getAttribute('placeholder')).toBe('按名称或编码搜索')
  })

  it('输入检索词：可见行只剩命中的节点与它们的祖先，祖先自动展开，作者的 expandedValue 不动', async () => {
    const h = mount({ searchable: true, defaultOpen: true })
    await settle()
    h.searchBox.value = 'dom'
    h.searchBox.dispatchEvent(new Event('input', { bubbles: true }))
    expect(h.api().searching).toBe(true)
    expect(rowsOf(h)).toEqual(['src', 'utils', 'dom'])
    expect(h.api().isExpanded('utils')).toBe(true)
    expect(h.expanded()).toEqual([])
  })

  it('自定义 filter 接管匹配规则；query 已 trim', () => {
    const seen: string[] = []
    const h = mount({
      searchable: true,
      filter: (node, query) => {
        seen.push(query)
        return node.value === query
      },
    })
    h.api().setInputValue('  license ')
    expect(rowsOf(h)).toEqual(['license'])
    expect(new Set(seen)).toEqual(new Set(['license']))
  })

  it('搜索视图里的展开收起只改它自己的展开集合；清空检索词回到原来的展开态', () => {
    const h = mount({ searchable: true, defaultExpandedValue: ['src'] })
    h.api().setInputValue('utils')
    expect(rowsOf(h)).toEqual(['src', 'utils'])
    h.api().expand('utils')
    expect(rowsOf(h)).toEqual(['src', 'utils', 'dom', 'math'])
    expect(h.expanded()).toEqual(['src'])
    h.api().setInputValue('')
    expect(h.api().searching).toBe(false)
    expect(rowsOf(h)).toEqual(['src', 'index', 'utils', 'readme', 'docs', 'license'])
  })

  it('滚下去之后换检索词、清掉检索词，树都滚回开头；锚点那一行不被带进视野', async () => {
    const h = mount({ searchable: true, defaultOpen: true, defaultValue: 'license' })
    await settle()
    const reveal = vi.fn()
    h.node('license').scrollIntoView = reveal
    for (const query of ['e', '']) {
      h.treeEl.scrollTop = 120
      h.api().setInputValue(query)
      await tick()
      expect(h.treeEl.scrollTop).toBe(0)
    }
    expect(h.api().focusedValue).toBe('license')
    expect(reveal).not.toHaveBeenCalled()
  })

  it('不是换检索词引起的变化不动滚动位置', async () => {
    const h = mount({ searchable: true, defaultOpen: true })
    await settle()
    h.treeEl.scrollTop = 120
    h.api().expand('src')
    await tick()
    expect(h.treeEl.scrollTop).toBe(120)
  })

  it('没有命中时整树判空，空态让出来', () => {
    const h = mount({ searchable: true })
    h.api().setInputValue('zzz')
    expect(h.api().empty).toBe(true)
    expect((h.api().getEmptyProps() as Record<string, unknown>).hidden).toBeUndefined()
  })

  it('展开时焦点先落在搜索框上；下方向键把焦点交给树的首个可用行', async () => {
    const h = mount({ searchable: true })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    expect(document.activeElement).toBe(h.searchBox)
    expect(press(h.searchBox, 'ArrowDown').defaultPrevented).toBe(true)
    expect(focusedValue()).toBe('src')
  })

  it('搜索框里 Escape 先清词、浮层不收；收起浮层即清空检索词', async () => {
    const h = mount({ searchable: true, defaultOpen: true })
    await settle()
    h.api().setInputValue('dom')
    h.searchBox.focus()
    press(h.searchBox, 'Escape')
    await settle()
    expect(h.api().inputValue).toBe('')
    expect(h.state()).toBe('open')
    h.api().setInputValue('dom')
    h.api().setOpen(false)
    expect(h.api().inputValue).toBe('')
  })

  it('开了搜索时树里的可打印字符接到检索词末尾、焦点回到搜索框，不做连打检索', async () => {
    const h = mount({ searchable: true, defaultOpen: true, defaultValue: 'license' })
    await settle()
    h.node('license').focus()
    const event = press(h.node('license'), 'd')
    expect(event.defaultPrevented).toBe(true)
    expect(h.api().inputValue).toBe('d')
    expect(document.activeElement).toBe(h.searchBox)
  })
})

describe('虚拟窗口', () => {
  const EXPANDED = ['src', 'utils']
  const VISIBLE = flattenTree(COLLECTION, EXPANDED).map(row => row.value)

  function bridge(count = VISIBLE.length): { virtualizer: NonNullable<Props['virtualizer']>, focusIndex: ReturnType<typeof vi.fn> } {
    const focusIndex = vi.fn()
    return {
      focusIndex,
      virtualizer: { count, scrollToIndex: vi.fn(), focusIndex, getRenderedItemRoots: () => [], getViewportElement: () => null },
    }
  }

  it('count 必须等于可见行数，对不上即报错', () => {
    expect(() => mount({ defaultExpandedValue: EXPANDED, virtualizer: bridge(3).virtualizer })).toThrow(RangeError)
  })

  it('与 searchable 不能同开：搜索视图的可见行由组件裁剪，count 无从对齐', () => {
    expect(() => mount({ defaultExpandedValue: EXPANDED, searchable: true, virtualizer: bridge().virtualizer }))
      .toThrow(/virtualizer 与 searchable/)
  })

  it('展开时锚点按选中值在可见行里的下标交给桥，由它滚进窗口', async () => {
    const { virtualizer, focusIndex } = bridge()
    const h = mount({ defaultOpen: true, defaultValue: 'math', defaultExpandedValue: EXPANDED, virtualizer })
    await settle()
    expect(h.focused()).toBe('math')
    expect(focusIndex).toHaveBeenCalledWith(VISIBLE.indexOf('math'), expect.objectContaining({ align: 'auto' }))
  })

  it('方向键按可见行的数据落点：先记锚点，再交给桥把那一行滚进窗口', async () => {
    const { virtualizer, focusIndex } = bridge()
    const h = mount({ defaultOpen: true, defaultValue: 'src', defaultExpandedValue: EXPANDED, virtualizer })
    await settle()
    focusIndex.mockClear()
    press(h.node('src'), 'End')
    expect(h.focused()).toBe('license')
    expect(focusIndex).toHaveBeenCalledWith(VISIBLE.length - 1, expect.objectContaining({ align: 'auto' }))
    press(h.node('src'), 'ArrowUp')
    expect(h.focused()).toBe('docs')
    // 禁用行不是落点：readme 被跳过
    press(h.node('src'), 'ArrowUp')
    expect(h.focused()).toBe('math')
  })

  it('连打检索按可见行的 label 命中，同样经桥落焦', async () => {
    const { virtualizer, focusIndex } = bridge()
    const h = mount({ defaultOpen: true, defaultValue: 'src', defaultExpandedValue: EXPANDED, virtualizer })
    await settle()
    focusIndex.mockClear()
    press(h.node('src'), 'm')
    expect(h.focused()).toBe('math')
    expect(focusIndex).toHaveBeenCalledWith(VISIBLE.indexOf('math'), expect.objectContaining({ align: 'auto' }))
  })

  it('持焦点节点被窗口淘汰不等于丢失：值仍在可见行里就不清锚点', async () => {
    const { virtualizer } = bridge()
    const h = mount({ defaultOpen: true, defaultValue: 'math', defaultExpandedValue: EXPANDED, virtualizer })
    await settle()
    h.send({ type: 'NODE.LOST' })
    expect(h.focused()).toBe('math')
  })

  it('滚动把焦点行滚走：焦点交给树本体，锚点留在原来那行且不滚回去，方向键从它接着走', async () => {
    const { virtualizer, focusIndex } = bridge()
    const h = mount({ defaultOpen: true, defaultValue: 'index', defaultExpandedValue: EXPANDED, virtualizer })
    await settle()
    h.node('index').focus()
    focusIndex.mockClear()
    h.removeItem('index')
    h.send({ type: 'NODE.LOST' })
    await tick()
    expect(document.activeElement).toBe(h.treeEl)
    expect(h.focused()).toBe('index')
    expect(focusIndex).not.toHaveBeenCalled()

    press(h.treeEl, 'ArrowDown')
    expect(h.focused()).toBe('utils')
    expect(focusIndex).toHaveBeenLastCalledWith(VISIBLE.indexOf('utils'), expect.objectContaining({ align: 'auto' }))
  })

  it('焦点行离场时焦点已经在别的控件上：不抢焦点', async () => {
    const { virtualizer } = bridge()
    const h = mount({ defaultOpen: true, defaultValue: 'index', defaultExpandedValue: EXPANDED, virtualizer })
    await settle()
    h.node('index').focus()
    h.removeItem('index')
    h.send({ type: 'NODE.LOST' })
    h.searchBox.focus()
    await tick()
    expect(document.activeElement).toBe(h.searchBox)
  })
})

describe('展开集合（复用 Tree 的摊平模型）', () => {
  it('可见行随展开集合变：收起分支的整棵子树一行不出', () => {
    const h = mount()
    expect(h.api().visibleNodes.map(r => r.value)).toEqual(['src', 'docs', 'license'])
    h.api().expand('src')
    expect(h.api().visibleNodes.map(r => r.value))
      .toEqual(['src', 'index', 'utils', 'readme', 'docs', 'license'])
    h.api().expand('utils')
    expect(h.api().visibleNodes.map(r => r.value))
      .toEqual(['src', 'index', 'utils', 'dom', 'math', 'readme', 'docs', 'license'])
    h.api().collapse('src')
    // utils 仍在展开集合里，但它的父收起了：整棵子树照样一行不出
    expect(h.api().visibleNodes.map(r => r.value)).toEqual(['src', 'docs', 'license'])
  })

  it('展开态同步到 branch-content 的 data-state 与分支的 aria-expanded', () => {
    const h = mount()
    expect(h.branch('src').content.getAttribute('data-state')).toBe('closed')
    expect(h.branch('src').branch.getAttribute('aria-expanded')).toBe('false')
    h.api().expand('src')
    expect(h.branch('src').content.getAttribute('data-state')).toBe('open')
    expect(h.branch('src').branch.getAttribute('aria-expanded')).toBe('true')
  })

  it('受控 expandedValue：宿主不写回则纹丝不动', () => {
    const onExpandedValueChange = vi.fn()
    const h = mount({ expandedValue: [], onExpandedValueChange })
    h.api().expand('src')
    expect(h.expanded()).toEqual([])
    expect(onExpandedValueChange).toHaveBeenCalledWith({ value: ['src'] })
    h.setProps({ expandedValue: ['src'] })
    expect(h.api().isExpanded('src')).toBe(true)
  })
})

describe('展开那一刻的焦点落点', () => {
  it('无选中、指针打开：不落锚点，Tab 位由树容器兜底', async () => {
    const h = mount()
    h.trigger.focus()
    click(h.trigger)
    await settle()
    expect(h.api().focusedValue).toBeNull()
    expect(h.treeEl.getAttribute('tabindex')).toBe('0')
  })

  it('无选中、指针打开：落点是树而不是浮层里排在它前面的搜索框', async () => {
    const h = mount()
    h.trigger.focus()
    click(h.trigger)
    await settle()
    // 焦点域若把落点交给 Tab 序列探测，按文档序先撞上的就是搜索框；
    // 而键盘处理器挂在树上，落到搜索框上方向键就此失灵
    expect(document.activeElement).toBe(h.treeEl)
    expect(document.activeElement).not.toBe(h.searchBox)
    press(active(), 'ArrowDown')
    expect(h.focused()).toBe('src')
  })

  it('无选中、键盘打开：落到首个可见行', async () => {
    const h = mount()
    h.trigger.focus()
    press(h.trigger, 'Enter')
    await settle()
    expect(h.focused()).toBe('src')
    expect(focusedValue()).toBe('src')
  })

  it('有选中且可见：落到选中行', async () => {
    const h = mount({ defaultValue: 'license' })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    expect(h.focused()).toBe('license')
    expect(focusedValue()).toBe('license')
  })

  it('选中值藏在收起的分支里：它聚不了焦，退回首个可停留行', async () => {
    const h = mount({ defaultValue: 'dom' })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    expect(h.focused()).toBe('src')
  })

  it('trigger 上的 ArrowUp/ArrowDown 展开并把落点交给方向意图', async () => {
    const down = mount({ defaultExpandedValue: ['src'], defaultValue: 'index' })
    down.trigger.focus()
    const event = press(down.trigger, 'ArrowDown')
    expect(event.defaultPrevented).toBe(true)
    await settle()
    // index 的下一可见行是 utils
    expect(down.focused()).toBe('utils')

    const up = mount({ defaultExpandedValue: ['src'], defaultValue: 'index' })
    up.trigger.focus()
    press(up.trigger, 'ArrowUp')
    await settle()
    expect(up.focused()).toBe('src')
  })

  it('trigger 上的 Enter 与空格都吞键：按钮默认激活会再合成一次 click 把浮层反手关掉', () => {
    const enter = mount()
    enter.trigger.focus()
    expect(press(enter.trigger, 'Enter').defaultPrevented).toBe(true)
    expect(enter.state()).toBe('open')

    const space = mount()
    space.trigger.focus()
    expect(press(space.trigger, ' ').defaultPrevented).toBe(true)
    expect(space.state()).toBe('open')
  })
})

describe('树内键盘导航', () => {
  async function open(initial: Partial<Props> = {}): Promise<Harness> {
    const h = mount(initial)
    h.trigger.focus()
    // 键盘打开才预落锚点：方向键、确认键与连打检索都要有起点
    press(h.trigger, 'Enter')
    await settle()
    return h
  }

  // 浮层壳自带内边距又可被点中（tabindex=-1）：焦点歇在它身上时按键从壳发出，
  // 里层的树收不到——键盘必须收在壳上
  it('焦点歇在浮层壳上：方向键、检索与确认键照样进得去树', async () => {
    const h = mount({ defaultExpandedValue: ['src'] })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    // 点在壳的内边距上就是这个效果
    h.content.focus()
    expect(document.activeElement).toBe(h.content)

    expect(press(active(), 'ArrowDown').defaultPrevented).toBe(true)
    expect(focusedValue()).toBe('src')
    press(active(), 'l')
    expect(focusedValue()).toBe('license')
    expect(press(active(), 'Enter').defaultPrevented).toBe(true)
    expect(h.value()).toEqual(['license'])
  })

  it('上下键走可见行，禁用行跳过，loop 默认关所以首尾不回绕', async () => {
    const h = await open({ defaultExpandedValue: ['src'] })
    expect(focusedValue()).toBe('src')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('index')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('utils')
    // readme 禁用，直接跨过去
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('docs')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('license')
    // 末行不回绕
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('license')
    press(active(), 'Home')
    expect(focusedValue()).toBe('src')
    press(active(), 'ArrowUp')
    expect(focusedValue()).toBe('src')
    press(active(), 'End')
    expect(focusedValue()).toBe('license')
    // 走了这一圈，展开与选中都不该动
    expect(h.expanded()).toEqual(['src'])
    expect(h.value()).toEqual([])
  })

  it('loop 打开后首尾回绕', async () => {
    await open({ loop: true })
    press(active(), 'ArrowUp')
    expect(focusedValue()).toBe('license')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('src')
  })

  it('右键展开、再右键进子层；左键收起、再左键回父层；叶子与根层上不吞键', async () => {
    const h = await open()
    expect(press(active(), 'ArrowRight').defaultPrevented).toBe(true)
    expect(h.expanded()).toEqual(['src'])
    // 展开只改展开态，焦点留在分支上
    expect(focusedValue()).toBe('src')

    press(active(), 'ArrowRight')
    expect(focusedValue()).toBe('index')
    // 叶子上的右键什么都不做，也不吞键
    expect(press(active(), 'ArrowRight').defaultPrevented).toBe(false)
    expect(focusedValue()).toBe('index')

    press(active(), 'ArrowLeft')
    expect(focusedValue()).toBe('src')
    press(active(), 'ArrowLeft')
    expect(h.expanded()).toEqual([])
    expect(focusedValue()).toBe('src')
    // 根层的行没有父，什么也不做
    expect(press(active(), 'ArrowLeft').defaultPrevented).toBe(false)
  })

  it('dir=rtl 把左右键整体对调', async () => {
    const h = await open({ dir: 'rtl' })
    press(active(), 'ArrowLeft')
    expect(h.expanded()).toEqual(['src'])
    press(active(), 'ArrowRight')
    expect(h.expanded()).toEqual([])
  })

  it('* 展开与焦点行同一父级的全部分支，别层不动；同级无可展开时不吞键', async () => {
    const h = await open()
    expect(press(active(), '*').defaultPrevented).toBe(true)
    // 根层的 src 与 docs 一起开；utils 在下一层，不归这一下管
    expect(h.expanded()).toEqual(['src', 'docs'])
    expect(press(active(), '*').defaultPrevented).toBe(false)
  })

  it('连打检索绕一圈搬焦点，只动焦点不改选中也不展开', async () => {
    const h = await open({ defaultExpandedValue: ['src'] })
    press(active(), 'd')
    expect(focusedValue()).toBe('docs')
    expect(h.value()).toEqual([])
    expect(h.expanded()).toEqual(['src'])
  })

  it('检索取字取的是 collection 的 label：节点里还挂着箭头与勾选标记，读 textContent 一个也匹配不上', async () => {
    const h = await open({ defaultExpandedValue: ['src'] })
    press(active(), 'End')
    expect(focusedValue()).toBe('license')
    // src 那一行的 textContent 是「▸✓Source…」，以字形开头；按 label 才命中 Source
    press(active(), 's')
    expect(focusedValue()).toBe('src')
    expect(h.value()).toEqual([])
  })

  it('连打检索跳过禁用行', async () => {
    await open({ defaultExpandedValue: ['src'] })
    press(active(), 'r')
    // readme 禁用，'r' 没有别的命中项，焦点保持原状
    expect(focusedValue()).toBe('src')
  })
})

describe('选中', () => {
  async function open(initial: Partial<Props> = {}): Promise<Harness> {
    const h = mount(initial)
    h.trigger.focus()
    // 键盘打开才预落锚点：方向键、确认键与连打检索都要有起点
    press(h.trigger, 'Enter')
    await settle()
    return h
  }

  it('enter 选中焦点行：单选替换并收起浮层，焦点归还 trigger', async () => {
    const onValueChange = vi.fn()
    const h = await open({ defaultExpandedValue: ['src'], onValueChange })
    press(active(), 'ArrowDown')
    expect(press(active(), 'Enter').defaultPrevented).toBe(true)
    expect(h.value()).toEqual(['index'])
    expect(onValueChange).toHaveBeenCalledWith({ value: ['index'] })
    expect(h.state()).toBe('closed')
    expect(h.returnFocus()).toBe(true)
    expect(h.api().displayText).toBe('Index')
    await settle()
    expect(document.activeElement).toBe(h.trigger)
  })

  it('空格与 Enter 同义', async () => {
    const h = await open({ defaultExpandedValue: ['src'] })
    press(active(), 'ArrowDown')
    expect(press(active(), ' ').defaultPrevented).toBe(true)
    expect(h.value()).toEqual(['index'])
    expect(h.state()).toBe('closed')
  })

  it('多选：确认键切换而不是替换，浮层不收起、焦点留在树里', async () => {
    const h = await open({ multiple: true, defaultExpandedValue: ['src'] })
    press(active(), 'ArrowDown')
    press(active(), 'Enter')
    expect(h.value()).toEqual(['index'])
    expect(h.state()).toBe('open')
    expect(focusedValue()).toBe('index')

    press(active(), 'ArrowDown')
    press(active(), 'Enter')
    expect(h.value()).toEqual(['index', 'utils'])
    // 再按一次就取消掉
    press(active(), 'Enter')
    expect(h.value()).toEqual(['index'])
    expect(h.state()).toBe('open')
  })

  it('单选按两下同一行不会把控件点空', async () => {
    const h = await open()
    press(active(), 'Enter')
    expect(h.value()).toEqual(['src'])
    h.trigger.focus()
    click(h.trigger)
    await settle()
    press(active(), 'Enter')
    expect(h.value()).toEqual(['src'])
  })

  it('禁用行确认键不认，但它仍可聚焦、仍是方向键起点', async () => {
    const h = await open({ defaultExpandedValue: ['src'] })
    h.item('readme').item.focus()
    expect(h.focused()).toBe('readme')
    press(active(), 'Enter')
    expect(h.value()).toEqual([])
    expect(h.state()).toBe('open')
    press(active(), 'ArrowUp')
    expect(focusedValue()).toBe('utils')
  })

  it('点叶子：单选选中并收起（收起顺带丢掉焦点锚点）', async () => {
    const h = await open({ defaultExpandedValue: ['src'] })
    click(h.item('index').item)
    expect(h.value()).toEqual(['index'])
    expect(h.state()).toBe('closed')
    expect(h.focused()).toBeNull()
  })

  it('点叶子先把焦点交给这一行：多选不收起，锚点看得见', async () => {
    const h = await open({ multiple: true, defaultExpandedValue: ['src'] })
    click(h.item('index').item)
    expect(h.focused()).toBe('index')
    expect(focusedValue()).toBe('index')
    expect(h.state()).toBe('open')
  })

  it('点分支行只选中不切展开态；点箭头只切展开态且不冒泡成一次点行', async () => {
    const h = await open({ multiple: true })
    click(h.branch('src').control)
    expect(h.value()).toEqual(['src'])
    expect(h.expanded()).toEqual([])

    click(h.branch('src').trigger)
    expect(h.expanded()).toEqual(['src'])
    // 箭头掐断了冒泡：选中集合没被再切一遍
    expect(h.value()).toEqual(['src'])
  })

  it('点禁用叶子改不动选中值', async () => {
    const h = await open({ defaultExpandedValue: ['src'], defaultValue: 'index' })
    click(h.item('readme').item)
    expect(h.value()).toEqual(['index'])
  })

  it('受控 value：点条目只发通知不自改选中态，宿主写回后才切换', async () => {
    const onValueChange = vi.fn()
    const h = await open({ value: 'src', onValueChange })
    click(h.item('license').item)
    expect(h.value()).toEqual(['src'])
    expect(onValueChange).toHaveBeenCalledWith({ value: ['license'] })
    h.setProps({ value: 'license' })
    expect(h.value()).toEqual(['license'])
    expect(h.api().displayText).toBe('License')
  })
})

describe('收起的出口', () => {
  it('tab 收起浮层且不吞键，焦点不归还 trigger', async () => {
    const h = mount()
    h.trigger.focus()
    click(h.trigger)
    await settle()
    const event = press(active(), 'Tab')
    expect(event.defaultPrevented).toBe(false)
    expect(h.state()).toBe('closed')
    expect(h.returnFocus()).toBe(false)
  })

  it('escape 收起浮层，选中值与展开集合都不变，焦点归还 trigger', async () => {
    const h = mount({ defaultExpandedValue: ['src'], defaultValue: 'index' })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    // Hub 监听同步在场；本层参与者延后一拍武装（免得打开事件立刻把自己关掉）
    await tick()

    press(active(), 'Escape')
    expect(h.state()).toBe('closed')
    expect(h.value()).toEqual(['index'])
    expect(h.expanded()).toEqual(['src'])
    expect(h.returnFocus()).toBe(true)
    await settle()
    expect(document.activeElement).toBe(h.trigger)
  })

  // 归还落点显式取 trigger，不认焦点域创建前的快照：指针打开那一刻焦点未必在 trigger 上
  it('打开时 trigger 没拿到焦点（Safari 点按即如此），escape 照样把焦点归还它', async () => {
    const h = mount()
    // 不先 h.trigger.focus()：此刻焦点在 body 上，快照记下的就是它
    click(h.trigger)
    await settle()
    await tick()
    expect(document.activeElement).toBe(h.treeEl)

    press(active(), 'Escape')
    expect(h.state()).toBe('closed')
    await settle()
    expect(document.activeElement).toBe(h.trigger)
  })

  it('收起即丢焦点锚点与连打缓冲：下次展开的第一个字母不会被拼进上一轮的查询串', async () => {
    const h = mount({ defaultExpandedValue: ['src'] })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    press(active(), 'd')
    expect(focusedValue()).toBe('docs')
    click(h.trigger)
    expect(h.focused()).toBeNull()

    h.trigger.focus()
    click(h.trigger)
    await settle()
    // 缓冲若没清，这一下会变成查询串 "di"，'index' 就再也命中不了
    press(active(), 'i')
    expect(focusedValue()).toBe('index')
  })
})

describe('roving tabindex', () => {
  function tabStops(): string[] {
    return [...document.querySelectorAll<HTMLElement>('[data-scope="tree-select"]')]
      .filter(el => el.getAttribute('tabindex') === '0')
      .map(el => el.getAttribute('data-part')!)
  }

  it('收起态整个控件只有 trigger 一个停靠点，节点与树容器都退出 Tab 序列', () => {
    const h = mount({ defaultValue: 'license' })
    expect(tabStops()).toEqual([])
    expect(h.treeEl.getAttribute('tabindex')).toBe('-1')
    expect(h.node('license').getAttribute('tabindex')).toBe('-1')
    // trigger 是原生 button，本就在 Tab 序列里，不靠 tabindex 表达
    expect(h.trigger.getAttribute('tabindex')).toBeNull()
  })

  it('展开后只有锚点节点认领 tabindex=0，树容器让位', async () => {
    const h = mount({ defaultValue: 'license' })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    expect(tabStops()).toEqual(['item'])
    expect(h.node('license').getAttribute('tabindex')).toBe('0')
    expect(h.treeEl.getAttribute('tabindex')).toBe('-1')
  })

  it('锚点藏进收起的分支后不再认领 Tab 位，树容器接手兜底', async () => {
    const h = mount({ defaultExpandedValue: ['src'] })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    // 指针打开不预落锚点：第一按落到首行，第二按才走到它的子节点
    press(active(), 'ArrowDown')
    expect(h.focused()).toBe('src')
    press(active(), 'ArrowDown')
    expect(h.focused()).toBe('index')
    expect(h.node('index').getAttribute('tabindex')).toBe('0')

    // 收起 src：index 仍在 DOM 里但已 hidden，聚不了焦
    h.api().collapse('src')
    expect(h.api().focusedValue).toBeNull()
    expect(h.node('index').getAttribute('tabindex')).toBe('-1')
    expect(h.treeEl.getAttribute('tabindex')).toBe('0')
  })

  it('锚点节点被移出 DOM：就地重挑一个，Tab 位不至于空掉', async () => {
    const h = mount({ defaultExpandedValue: ['src'] })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    // 指针打开不预落锚点：第一按落到首行，第二按才走到它的子节点
    press(active(), 'ArrowDown')
    expect(h.focused()).toBe('src')
    press(active(), 'ArrowDown')
    expect(h.focused()).toBe('index')

    // 节点被移出 DOM 时浏览器不派 focusout，适配器替它如实上报
    h.removeItem('index')
    h.send({ type: 'NODE.LOST' })
    // 锚点没重挑的话它会一直指着 index：没有节点认领 tabindex=0，方向键也失去起点
    expect(h.focused()).toBe('src')
    expect(h.node('src').getAttribute('tabindex')).toBe('0')
    expect(h.treeEl.getAttribute('tabindex')).toBe('-1')
  })
})

describe('禁用与只读', () => {
  it('整控件禁用：trigger 用原生 disabled，节点一律 aria-disabled，浮层展不开', () => {
    const h = mount({ disabled: true, defaultExpandedValue: ['src'] })
    expect(h.trigger.hasAttribute('disabled')).toBe(true)
    expect(h.node('src').getAttribute('aria-disabled')).toBe('true')
    // 集合节点绝不输出原生 disabled：那样就不可聚焦、也不派 click
    expect(h.node('src').hasAttribute('disabled')).toBe(false)
    expect(h.treeEl.getAttribute('aria-disabled')).toBe('true')
    // 原生 disabled 的按钮上 click 会被激活行为短路，这里直接走处理器验守卫
    click(h.branch('src').control)
    expect(h.state()).toBe('closed')
    expect(h.value()).toEqual([])
  })

  it('只读：浮层照常展开、分支照常展开收起，但选中值改不动、也清不掉', async () => {
    const h = mount({ readOnly: true, defaultValue: 'license' })
    expect(h.trigger.hasAttribute('disabled')).toBe(false)
    expect(h.trigger.getAttribute('aria-readonly')).toBe('true')
    h.trigger.focus()
    click(h.trigger)
    await settle()
    expect(h.state()).toBe('open')
    // 焦点落在选中的 license 上，先走回首行那个分支
    press(active(), 'Home')
    expect(focusedValue()).toBe('src')

    press(active(), 'ArrowRight')
    expect(h.expanded()).toEqual(['src'])
    press(active(), 'Enter')
    expect(h.value()).toEqual(['license'])
    click(h.branch('docs').control)
    expect(h.value()).toEqual(['license'])
    expect(h.api().canClear).toBe(false)
  })
})

describe('清空按钮', () => {
  it('无选中时收起，有选中时清空并把焦点还给 trigger', () => {
    const onValueChange = vi.fn()
    const h = mount({ defaultValue: 'license', onValueChange })
    expect(h.api().canClear).toBe(true)
    expect(h.clear.hasAttribute('hidden')).toBe(false)
    expect(h.clear.hasAttribute('disabled')).toBe(false)

    click(h.clear)
    expect(h.value()).toEqual([])
    expect(onValueChange).toHaveBeenLastCalledWith({ value: [] })
    expect(document.activeElement).toBe(h.trigger)
    // 清完就收起：只打 hidden，不灰留位
    expect(h.api().canClear).toBe(false)
    expect(h.clear.hasAttribute('hidden')).toBe(true)
    expect(h.clear.hasAttribute('disabled')).toBe(false)
    expect(h.clear.hasAttribute('data-disabled')).toBe(false)
  })

  it('只读与禁用下都收起', () => {
    expect(mount({ defaultValue: 'license', readOnly: true }).clear.hasAttribute('hidden')).toBe(true)
    expect(mount({ defaultValue: 'license', disabled: true }).clear.hasAttribute('hidden')).toBe(true)
  })

  it('可及名字取 translations.clearTrigger，缺省 Clear', () => {
    expect(mount({ defaultValue: 'license' }).clear.getAttribute('aria-label')).toBe('Clear')
    expect(mount({ defaultValue: 'license', translations: { clearTrigger: '清空' } }).clear.getAttribute('aria-label')).toBe('清空')
  })

  it('delete 在 trigger 上清空全部；Backspace 多选去掉最后一个、单选清空', () => {
    const onValueChange = vi.fn()
    const h = mount({ multiple: true, defaultValue: ['index', 'license'], onValueChange })
    h.trigger.focus()
    let event = press(h.trigger, 'Backspace')
    expect(event.defaultPrevented).toBe(true)
    expect(h.value()).toEqual(['index'])
    expect(onValueChange).toHaveBeenLastCalledWith({ value: ['index'] })
    expect(h.api().open).toBe(false)
    expect(document.activeElement).toBe(h.trigger)

    event = press(h.trigger, 'Delete')
    expect(event.defaultPrevented).toBe(true)
    expect(h.value()).toEqual([])
    expect(h.api().open).toBe(false)

    // 没值了不吞键
    onValueChange.mockClear()
    event = press(h.trigger, 'Delete')
    expect(event.defaultPrevented).toBe(false)
    expect(onValueChange).not.toHaveBeenCalled()

    const single = mount({ defaultValue: 'license' })
    press(single.trigger, 'Backspace')
    expect(single.value()).toEqual([])
  })

  it('只读与禁用下 Delete / Backspace 不清值', () => {
    const ro = mount({ defaultValue: 'license', readOnly: true })
    press(ro.trigger, 'Delete')
    press(ro.trigger, 'Backspace')
    expect(ro.value()).toEqual(['license'])
    const dis = mount({ defaultValue: 'license', disabled: true })
    press(dis.trigger, 'Delete')
    expect(dis.value()).toEqual(['license'])
  })

  it('按下指针不把焦点从 trigger 挪走', () => {
    const h = mount({ defaultValue: 'license' })
    h.trigger.focus()
    const event = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 })
    h.clear.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})

describe('aRIA 契约', () => {
  it('trigger 是 combobox：aria-haspopup=tree、aria-controls 指向 role=tree 的那个部件', () => {
    const h = mount({ labelled: true })
    expect(h.trigger.getAttribute('role')).toBe('combobox')
    expect(h.trigger.getAttribute('aria-haspopup')).toBe('tree')
    expect(h.trigger.getAttribute('aria-controls')).toBe(h.treeEl.id)
    expect(h.treeEl.id).not.toBe('')
    expect(h.treeEl.getAttribute('role')).toBe('tree')
    // 名字 = 标签 + 当前值：只指 label 的话读屏永远念不出用户选了什么
    expect(h.trigger.getAttribute('aria-labelledby')).toBe(`${h.root.querySelector('[data-part="label"]')!.id} ${h.valueText.id}`)
  })

  // 指针打开不预落锚点，焦点歇在树容器上：那一刻读屏只报得出它的名字与角色
  it('树容器的名字与 trigger 同源；两个名字部件都没渲染时退回可写的兜底名', () => {
    const h = mount({ defaultValue: 'license' })
    expect(h.treeEl.getAttribute('aria-labelledby')).toBe(h.trigger.getAttribute('aria-labelledby'))
    expect(h.treeEl.getAttribute('aria-label')).toBe('Tree options')
    h.setProps({ translations: { tree: '目录树' } })
    expect(h.treeEl.getAttribute('aria-label')).toBe('目录树')
  })

  it('复选与否显式说出来，不靠省略表达', () => {
    expect(mount().treeEl.getAttribute('aria-multiselectable')).toBe('false')
    expect(mount({ multiple: true }).treeEl.getAttribute('aria-multiselectable')).toBe('true')
  })

  it('层级三件套取自 collection，不从 DOM 嵌套深度反推', () => {
    const h = mount()
    const dom = h.node('dom')
    expect(dom.getAttribute('aria-level')).toBe('3')
    expect(dom.getAttribute('aria-posinset')).toBe('1')
    expect(dom.getAttribute('aria-setsize')).toBe('2')
    expect(h.node('license').getAttribute('aria-level')).toBe('1')
    expect(h.node('license').getAttribute('aria-posinset')).toBe('3')
    // 叶子不报 aria-expanded：那是「能展开却没展开」的意思
    expect(h.node('license').hasAttribute('aria-expanded')).toBe(false)
    // children 给了空数组也算分支，它要报 aria-expanded
    expect(h.node('docs').getAttribute('aria-expanded')).toBe('false')
  })

  it('选中与未选中都显式输出 aria-selected；分支不显式给名字，取自己那一行的内容', () => {
    const h = mount({ defaultValue: 'license' })
    expect(h.node('license').getAttribute('aria-selected')).toBe('true')
    expect(h.node('index').getAttribute('aria-selected')).toBe('false')
    expect(h.node('src').hasAttribute('aria-label')).toBe(false)
  })

  it('清空按钮退出 Tab 序列但留在可及树；展开箭头两者都退出', () => {
    const h = mount({ defaultValue: 'license' })
    expect(h.clear.getAttribute('tabindex')).toBe('-1')
    expect(h.clear.hasAttribute('aria-hidden')).toBe(false)
    expect(h.branch('src').trigger.getAttribute('tabindex')).toBe('-1')
    expect(h.branch('src').trigger.getAttribute('aria-hidden')).toBe('true')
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

describe('浮层定位', () => {
  it('等 DOM 落定才挂：进入展开态那一刻还没碰引擎，一拍之后才把锚点与浮层交进去', async () => {
    const engine = fakeEngine()
    const h = mount({}, { position: engine.port })
    h.api().setOpen(true)
    expect(engine.calls).toHaveLength(0)
    await tick()
    expect(engine.calls).toHaveLength(1)
    expect(engine.calls[0]!.anchor).toBe(h.trigger)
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

describe('treeSelect 懒分支', () => {
  it('首次展开在 headless 开请求，成功结果成为有效树而不是由适配器拼接', async () => {
    const onBranchLoadStart = vi.fn()
    const onBranchLoad = vi.fn()
    const loadChildren = vi.fn(async () => [{ value: 'leaf', label: 'Leaf' }])
    const h = mount({
      collection: [{ value: 'root', label: 'Root', hasChildren: true }],
      defaultOpen: true,
      loadChildren,
      onBranchLoadStart,
      onBranchLoad,
    })

    h.api().expand('root')
    expect(h.api().branchLoadState('root')).toEqual({ status: 'loading' })
    expect((h.api().getBranchProps({ value: 'root' }) as Record<string, unknown>)['aria-busy']).toBe('true')
    await tick()

    expect(loadChildren).toHaveBeenCalledTimes(1)
    expect(onBranchLoadStart).toHaveBeenCalledWith(expect.objectContaining({ value: 'root', reason: 'expand' }))
    expect(onBranchLoad).toHaveBeenCalledWith(expect.objectContaining({ value: 'root', children: [{ value: 'leaf', label: 'Leaf' }] }))
    expect(h.api().branchLoadState('root')).toEqual({ status: 'loaded', empty: false })
    expect(h.api().collection).toEqual([{ value: 'root', label: 'Root', hasChildren: true, children: [{ value: 'leaf', label: 'Leaf' }] }])
    expect(h.api().visibleNodes.map(node => node.value)).toEqual(['root', 'leaf'])
  })

  it('失败保留 cause；重试使旧请求中止，旧结果不能覆盖新一轮', async () => {
    let rejectFirst: (error: unknown) => void = () => {}
    let resolveSecond: (children: { value: string }[]) => void = () => {}
    const loadChildren = vi.fn()
      .mockImplementationOnce(({ signal }: { signal: AbortSignal }) => new Promise<never>((_, reject) => {
        rejectFirst = reject
        signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      }))
      .mockImplementationOnce(() => new Promise<{ value: string }[]>((resolve) => { resolveSecond = resolve }))
    const onBranchLoadError = vi.fn()
    const h = mount({ collection: [{ value: 'root', hasChildren: true }], defaultOpen: true, loadChildren, onBranchLoadError })

    h.api().expand('root')
    await tick()
    rejectFirst(new Error('offline'))
    await tick()
    expect(h.api().branchLoadState('root')?.status).toBe('error')
    expect(onBranchLoadError).toHaveBeenCalledWith(expect.objectContaining({ value: 'root', error: expect.any(Error) }))

    h.api().retryBranch('root')
    await tick()
    expect(loadChildren).toHaveBeenCalledTimes(2)
    resolveSecond([{ value: 'fresh' }])
    await tick()

    expect(h.api().branchLoadState('root')).toEqual({ status: 'loaded', empty: false })
    expect(h.api().collection[0]?.children?.map(node => node.value)).toEqual(['fresh'])
  })

  it('不理会中止的 loader 即使晚到，也不能用旧成功结果覆盖重试', async () => {
    let resolveFirst: (children: { value: string }[]) => void = () => {}
    let resolveSecond: (children: { value: string }[]) => void = () => {}
    const loadChildren = vi.fn()
      .mockImplementationOnce(() => new Promise<{ value: string }[]>((done) => { resolveFirst = done }))
      .mockImplementationOnce(() => new Promise<{ value: string }[]>((done) => { resolveSecond = done }))
    const h = mount({ collection: [{ value: 'root', hasChildren: true }], defaultOpen: true, loadChildren })

    h.api().expand('root')
    await tick()
    h.api().retryBranch('root')
    await tick()
    resolveFirst([{ value: 'stale' }])
    await tick()
    expect(h.api().branchLoadState('root')).toEqual({ status: 'loading' })

    resolveSecond([{ value: 'current' }])
    await tick()
    expect(h.api().collection[0]?.children?.map(node => node.value)).toEqual(['current'])
  })

  it('外部移除懒分支会中止请求，延迟兑现不写回已失效 collection', async () => {
    let resolve: (children: { value: string }[]) => void = () => {}
    let signal: AbortSignal | undefined
    const h = mount({
      collection: [{ value: 'root', hasChildren: true }],
      defaultOpen: true,
      loadChildren: ({ signal: next }) => {
        signal = next
        return new Promise<{ value: string }[]>((done) => {
          resolve = done
        })
      },
    })

    h.api().expand('root')
    await tick()
    h.setProps({ collection: [] })
    expect(signal?.aborted).toBe(true)
    resolve([{ value: 'stale' }])
    await tick()

    expect(h.api().collection).toEqual([])
    expect(h.api().branchLoadState('root')).toBeNull()
  })

  it('分支收起会中止在途请求，迟到结果无效；再次展开开启新请求', async () => {
    const pending: Array<{ signal: AbortSignal, resolve: (children: { value: string }[]) => void }> = []
    const loadChildren = vi.fn(({ signal }: { signal: AbortSignal }) => new Promise<{ value: string }[]>((resolve) => {
      pending.push({ signal, resolve })
    }))
    const h = mount({ collection: [{ value: 'root', hasChildren: true }], defaultOpen: true, loadChildren })

    h.api().expand('root')
    await tick()
    h.api().collapse('root')
    expect(pending[0]!.signal.aborted).toBe(true)
    expect(h.api().branchLoadState('root')).toEqual({ status: 'idle' })
    pending[0]!.resolve([{ value: 'stale' }])
    await tick()
    expect(h.api().collection[0]?.children).toEqual([])

    h.api().expand('root')
    await tick()
    expect(loadChildren).toHaveBeenCalledTimes(2)
    pending[1]!.resolve([{ value: 'fresh' }])
    await tick()
    expect(h.api().collection[0]?.children?.map(node => node.value)).toEqual(['fresh'])
  })

  it('整浮层收起同样中止请求，重新展开后由展开集合恢复新一轮', async () => {
    const pending: Array<{ signal: AbortSignal, resolve: (children: { value: string }[]) => void }> = []
    const h = mount({
      collection: [{ value: 'root', hasChildren: true }],
      defaultOpen: true,
      defaultExpandedValue: ['root'],
      loadChildren: ({ signal }) => new Promise((resolve) => { pending.push({ signal, resolve }) }),
    })
    await tick()
    h.api().setOpen(false)
    expect(pending[0]!.signal.aborted).toBe(true)
    pending[0]!.resolve([{ value: 'stale' }])
    await tick()
    expect(h.api().collection[0]?.children).toEqual([])

    h.api().setOpen(true)
    await tick()
    expect(pending).toHaveLength(2)
  })

  it('同 value 节点对象换代会作废旧请求与旧结果', async () => {
    let resolveOld: (children: { value: string }[]) => void = () => {}
    const oldNode = { value: 'root', hasChildren: true }
    const newNode = { value: 'root', hasChildren: true }
    const loadChildren = vi.fn()
      .mockImplementationOnce(({ signal }: { signal: AbortSignal }) => new Promise<{ value: string }[]>((resolve) => {
        resolveOld = resolve
        expect(signal.aborted).toBe(false)
      }))
      .mockImplementationOnce(() => Promise.resolve([{ value: 'fresh' }]))
    const h = mount({ collection: [oldNode], defaultOpen: true, loadChildren })
    h.api().expand('root')
    await tick()
    h.setProps({ collection: [newNode] })
    resolveOld([{ value: 'stale' }])
    await tick()
    expect(loadChildren).toHaveBeenCalledTimes(2)
    expect(h.api().collection[0]?.children?.map(node => node.value)).toEqual(['fresh'])
  })

  it('成功空数组是 loaded empty；失败与缺 loader 都保持独立错误结构', async () => {
    const h = mount({
      collection: [{ value: 'root', hasChildren: true }],
      defaultOpen: true,
      loadChildren: () => [],
    })
    h.api().expand('root')
    await tick()
    expect(h.api().branchLoadState('root')).toEqual({ status: 'loaded', empty: true })
    expect((h.api().getBranchEmptyProps({ value: 'root' }) as Record<string, unknown>).hidden).toBeUndefined()
    expect((h.api().getBranchErrorProps({ value: 'root' }) as Record<string, unknown>).hidden).toBe(true)

    const onBranchLoadError = vi.fn()
    const missing = mount({ collection: [{ value: 'missing', hasChildren: true }], defaultOpen: true, onBranchLoadError })
    missing.api().expand('missing')
    expect(missing.api().branchLoadState('missing')?.status).toBe('error')
    expect((missing.api().getBranchRetryTriggerProps({ value: 'missing' }) as Record<string, unknown>).hidden).toBeUndefined()
    expect(onBranchLoadError).toHaveBeenCalledWith(expect.objectContaining({ value: 'missing', error: expect.any(Error) }))
  })

  it('取回的子项仍可声明下一层懒分支，身份继续由 Headless 递归追踪', async () => {
    const loadChildren = vi.fn(({ node }: { node: { value: string } }) => node.value === 'root'
      ? [{ value: 'nested', hasChildren: true }]
      : [{ value: 'leaf' }])
    const h = mount({
      collection: [{ value: 'root', hasChildren: true }],
      defaultOpen: true,
      loadChildren,
    })
    h.api().expand('root')
    await tick()
    h.api().expand('nested')
    await tick()
    expect(loadChildren).toHaveBeenCalledTimes(2)
    expect(h.api().branchLoadState('nested')).toEqual({ status: 'loaded', empty: false })
    expect(h.api().collection[0]?.children?.[0]?.children?.map(node => node.value)).toEqual(['leaf'])
  })
})

describe('connectTreeSelect 形态轴', () => {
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

describe('connectTreeSelect 家族角色', () => {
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
    expect(mount({ defaultValue: 'license' }).clear.getAttribute('data-xh-action-has-value')).toBe('')
    expect(mount({ size: 'sm' }).clear.getAttribute('data-xh-action-size')).toBe('sm')
  })

  it('叶子行与分支行都投影 Collection Item 的 overlay 语境与尺寸档；正文、对号与展开箭头各落自己的槽', () => {
    const h = mount({ defaultValue: 'license' })
    const leaf = h.item('license')
    const branch = h.branch('src')
    for (const row of [leaf.item, branch.control]) {
      expect(row.getAttribute('data-xh-collection-item')).toBe('')
      expect(row.getAttribute('data-xh-collection-size')).toBe('md')
      expect(row.getAttribute('data-xh-collection-context')).toBe('overlay')
    }
    expect(leaf.text.getAttribute('data-xh-collection-slot')).toBe('text')
    expect(leaf.indicator.getAttribute('data-xh-collection-slot')).toBe('indicator')
    expect(branch.text.getAttribute('data-xh-collection-slot')).toBe('text')
    expect(branch.trigger.getAttribute('data-xh-collection-slot')).toBe('prefix')
    expect(branch.indicator.getAttribute('data-xh-collection-slot')).toBe('prefix')
    // 分支行本身不是 treeitem：aria-selected 在 branch 上，行上只有 data-selected 供皮肤显示对号
    expect(branch.control.hasAttribute('aria-selected')).toBe(false)
    expect(mount({ size: 'lg' }).item('license').item.getAttribute('data-xh-collection-size')).toBe('lg')
  })

  it('多选的标记是行首勾选框：落 check 槽，方框里的勾与半选杠交给勾选标记配方；单选仍是行尾对号', () => {
    const single = mount({ defaultValue: 'license' }).item('license').indicator
    expect(single.getAttribute('data-xh-collection-slot')).toBe('indicator')
    expect(single.hasAttribute('data-xh-check-mark')).toBe(false)
    expect(single.hasAttribute('data-xh-check-mark-profile')).toBe(false)

    const h = mount({ multiple: true, cascade: true, defaultValue: ['dom'], defaultExpandedValue: ['src', 'utils'] })
    const dom = h.item('dom').indicator
    expect(dom.getAttribute('data-xh-collection-slot')).toBe('check')
    expect(dom.getAttribute('data-xh-check-mark-profile')).toBe('box')
    expect(dom.getAttribute('data-xh-check-mark')).toBe('checked')
    expect(h.item('math').indicator.getAttribute('data-xh-check-mark')).toBe('unchecked')
    // 子树只勾一半：分支行的方框报半选
    const branchMark = h.api().getItemIndicatorProps({ value: 'utils' }) as Record<string, unknown>
    expect(branchMark['data-xh-check-mark']).toBe('indeterminate')
    // 勾选态由所在的 treeitem 报，方框本身对读屏隐藏
    expect(dom.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('treeSelect 自动空态', () => {
  it('collection 空树与外部 loading 不同屏', () => {
    const empty = mount({ collection: [] })
    expect(empty.api().empty).toBe(true)
    expect((empty.api().getEmptyProps() as Record<string, unknown>).hidden).toBeUndefined()
    expect((empty.api().getLoadingProps() as Record<string, unknown>).hidden).toBe(true)

    const loading = mount({ collection: [], loading: true })
    expect((loading.api().getEmptyProps() as Record<string, unknown>).hidden).toBe(true)
    expect((loading.api().getLoadingProps() as Record<string, unknown>).hidden).toBeUndefined()
  })

  it('手写节点由三端上报挂载事实，增删后的空态只在 Headless 判', () => {
    const h = mount({ collection: undefined })
    expect(h.api().empty).toBe(true)
    h.send({ type: 'NODE.MOUNT', value: 'manual' })
    expect(h.api().empty).toBe(false)
    h.send({ type: 'NODE.UNMOUNT', value: 'manual' })
    expect(h.api().empty).toBe(true)
    h.send({ type: 'NODES.SYNC', values: ['a', 'a', 'b'] })
    expect(h.api().empty).toBe(false)
    h.send({ type: 'NODES.SYNC', values: [] })
    expect(h.api().empty).toBe(true)
  })
})

describe('tree-select 真实退场资源', () => {
  it('逻辑关闭立即失活，Layer 与焦点域等 Presence 完成才释放；中途重开复用原登记', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange }, { withPresence: true })
    const presence = h.presence!
    h.send({ type: 'OPEN', focus: 'selected' })
    const original = h.config.layerRegistry.list()[0]
    expect(original).toBeDefined()
    await settle()
    expect(document.activeElement).toBe(h.treeEl)

    const leases: ExitLease[] = []
    const stopExit = presence.onBeforeExit(() => {
      leases.push(presence.claimExit(`tree-select exit ${leases.length + 1}`))
    })
    h.send({ type: 'CLOSE' })
    const closing = h.api().getContentProps() as Record<string, unknown>
    expect(closing.inert).toBe(true)
    expect(closing['aria-hidden']).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])
    presence.update(false)
    expect(leases).toHaveLength(1)
    onOpenChange.mockClear()
    press(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()

    h.send({ type: 'OPEN', focus: 'selected' })
    expect(leases[0]!.settled).toBe(true)
    expect(h.config.layerRegistry.list()).toEqual([original])
    await settle()
    expect(document.activeElement).toBe(h.treeEl)

    h.send({ type: 'CLOSE' })
    presence.update(false)
    expect(leases).toHaveLength(2)
    leases[1]!.done()
    expect(h.config.layerRegistry.list()).toHaveLength(0)

    stopExit()
    presence.dispose()
  })
})

describe('浮层的层与消解', () => {
  it('escape 收起且把关闭原因报成 esc', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    await tick()
    press(active(), 'Escape')
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'esc' })
  })

  it('层外按下指针收起且把关闭原因报成 interact-outside', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    await tick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    expect(h.state()).toBe('closed')
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false, reason: 'interact-outside' })
    expect(h.returnFocus()).toBe(false)
  })

  it('收起之后这一层不再吃 Escape', async () => {
    const onOpenChange = vi.fn()
    const h = mount({ onOpenChange })
    h.trigger.focus()
    click(h.trigger)
    await settle()
    await tick()
    h.api().setOpen(false)
    onOpenChange.mockClear()
    press(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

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

describe('按压通道：Space / Enter 与触屏按住投影 data-pressed，叶子行与分支行按 value 分开记，清空按钮只记部件', () => {
  const keyUp = (el: HTMLElement, key: string): void => {
    el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }))
  }
  const touch = (el: HTMLElement, type: 'pointerdown' | 'pointerup' | 'pointercancel'): void => {
    el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true, cancelable: true, button: 0 }))
  }
  const pressed = (el: HTMLElement): boolean => el.hasAttribute('data-pressed')

  it('叶子行：keydown 在场、keyup 撤下；触屏按下在场、抬起或取消撤下；失焦撤下；鼠标按下不走这一路', () => {
    // 多选：选完不收起，按住的中间帧才看得见
    const h = mount({ defaultOpen: true, defaultExpandedValue: ['src'], multiple: true })
    const index = h.item('index').item
    index.focus()
    expect(pressed(index)).toBe(false)
    press(index, ' ')
    expect(pressed(index)).toBe(true)
    expect(h.value()).toEqual(['index'])
    keyUp(index, ' ')
    expect(pressed(index)).toBe(false)
    press(index, 'Enter')
    expect(pressed(index)).toBe(true)
    index.dispatchEvent(new FocusEvent('blur'))
    expect(pressed(index)).toBe(false)
    touch(index, 'pointerdown')
    expect(pressed(index)).toBe(true)
    touch(index, 'pointerup')
    expect(pressed(index)).toBe(false)
    touch(index, 'pointerdown')
    touch(index, 'pointercancel')
    expect(pressed(index)).toBe(false)
    index.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true, cancelable: true }))
    expect(pressed(index)).toBe(false)
  })

  it('分支行：焦点落在 branch 上，按键由它替行代发，按压面画在 branch-control 上；子节点上的按键与失焦冒泡上来不算', () => {
    const h = mount({ defaultOpen: true, defaultExpandedValue: ['src', 'utils'], multiple: true })
    const { branch, control } = h.branch('src')
    branch.focus()
    press(branch, ' ')
    expect(pressed(control)).toBe(true)
    expect(pressed(branch)).toBe(false)
    // 同一个值按住行时叶子不亮，另一分支也不亮
    expect(pressed(h.branch('utils').control)).toBe(false)
    keyUp(branch, ' ')
    expect(pressed(control)).toBe(false)
    press(branch, 'Enter')
    expect(pressed(control)).toBe(true)
    branch.dispatchEvent(new FocusEvent('blur'))
    expect(pressed(control)).toBe(false)

    // 子树里的叶子按住：只亮叶子，祖先分支行不跟着亮
    const dom = h.item('dom').item
    dom.focus()
    press(dom, ' ')
    expect(pressed(dom)).toBe(true)
    expect(pressed(control)).toBe(false)
    expect(pressed(h.branch('utils').control)).toBe(false)
    // 叶子的 blur 冒泡到分支上不把分支的按压收掉（分支此刻本就没按着），也不动叶子之外的东西
    keyUp(dom, ' ')
    expect(pressed(dom)).toBe(false)

    // 触屏按在行上
    touch(control, 'pointerdown')
    expect(pressed(control)).toBe(true)
    touch(control, 'pointerup')
    expect(pressed(control)).toBe(false)
  })

  it('清空按钮：有值可清时投影同一副按压面，与节点互不串；另一个的 keyup 不把它松开', () => {
    const h = mount({ defaultOpen: true, defaultValue: ['license'], multiple: true })
    press(h.clear, ' ')
    expect(pressed(h.clear)).toBe(true)
    expect(pressed(h.item('license').item)).toBe(false)
    keyUp(h.item('license').item, ' ')
    expect(pressed(h.clear)).toBe(true)
    keyUp(h.clear, ' ')
    expect(pressed(h.clear)).toBe(false)
    // 触屏按下走的是带 preventDefault 的那份 pointerdown
    touch(h.clear, 'pointerdown')
    expect(pressed(h.clear)).toBe(true)
    touch(h.clear, 'pointercancel')
    expect(pressed(h.clear)).toBe(false)
    const license = h.item('license').item
    license.focus()
    press(license, ' ')
    expect(pressed(license)).toBe(true)
    expect(pressed(h.clear)).toBe(false)
    keyUp(h.clear, ' ')
    expect(pressed(license)).toBe(true)
  })

  it('不进：禁用 / 只读 / 加载时三者都不进；没有值可清时清空按钮不进；节点自身禁用不进', () => {
    for (const inert of [{ disabled: true }, { readOnly: true }, { loading: true }] as Partial<Props>[]) {
      const h = mount({ defaultOpen: true, defaultValue: ['license'], defaultExpandedValue: ['src'], multiple: true, ...inert })
      const license = h.item('license').item
      license.focus()
      press(license, ' ')
      press(h.clear, ' ')
      touch(h.branch('src').control, 'pointerdown')
      expect(pressed(license)).toBe(false)
      expect(pressed(h.clear)).toBe(false)
      expect(pressed(h.branch('src').control)).toBe(false)
    }
    const empty = mount({ defaultOpen: true })
    press(empty.clear, ' ')
    expect(pressed(empty.clear)).toBe(false)

    const h = mount({ defaultOpen: true, defaultExpandedValue: ['src'] })
    const readme = h.item('readme').item
    readme.focus()
    press(readme, ' ')
    touch(readme, 'pointerdown')
    expect(pressed(readme)).toBe(false)
  })

  it('浮层收起即松开：单选按住 Enter 选中后节点随浮层藏起，不会再来 keyup，按压面由机器收', () => {
    const h = mount({ defaultOpen: true })
    const license = h.item('license').item
    license.focus()
    press(license, 'Enter')
    expect(h.state()).toBe('closed')
    expect(h.value()).toEqual(['license'])
    expect(pressed(license)).toBe(false)
  })

  it('按住途中转入禁用 / 只读 / 加载、或值被清空：按压面由机器自己收，不等 keyup', () => {
    for (const inert of [{ disabled: true }, { readOnly: true }, { loading: true }] as Partial<Props>[]) {
      const h = mount({ defaultOpen: true, defaultValue: ['license'], multiple: true })
      const license = h.item('license').item
      license.focus()
      press(license, ' ')
      expect(pressed(license)).toBe(true)
      h.setProps(inert)
      expect(pressed(license)).toBe(false)
    }
    const h = mount({ defaultValue: ['license'] })
    press(h.clear, 'Enter')
    expect(pressed(h.clear)).toBe(true)
    click(h.clear)
    expect(h.value()).toEqual([])
    expect(pressed(h.clear)).toBe(false)
  })
})

describe('逐条语气', () => {
  it('叶子行与分支行都投影本节点的 tone，且不向下传导', () => {
    const h = mount({
      collection: [
        { value: 'old', label: '归档', tone: 'danger', children: [{ value: 'old-a', label: 'A' }] },
        { value: 'live', label: '在用' },
      ],
      defaultExpandedValue: ['old'],
    })
    expect((h.api().getBranchControlProps({ value: 'old' }) as Record<string, unknown>)['data-tone']).toBe('danger')
    expect((h.api().getItemProps({ value: 'old-a' }) as Record<string, unknown>)['data-tone']).toBeUndefined()
    expect((h.api().getItemProps({ value: 'live' }) as Record<string, unknown>)['data-tone']).toBeUndefined()
  })
})

describe('副文本', () => {
  it('取值器落家族的 description 槽', () => {
    const props = mount().api().getItemDescriptionProps({ value: 'src' }) as Record<string, unknown>
    expect(props['data-xh-collection-slot']).toBe('description')
    expect(props['data-part']).toBe('item-description')
  })
})

describe('tree-select 必填', () => {
  it('trigger 报 aria-required，缺省显式 false；根与标题带 data-required', () => {
    expect(mount().trigger.getAttribute('aria-required')).toBe('false')
    const h = mount({ required: true })
    expect(h.trigger.getAttribute('aria-required')).toBe('true')
    const api = h.api()
    expect((api.getRootProps() as Record<string, unknown>)['data-required']).toBe('')
    expect((api.getLabelProps() as Record<string, unknown>)['data-required']).toBe('')
    expect(api.required).toBe(true)
  })

  it('不给 value 是空值占位：视觉隐藏的文本输入、值为空串，必填时带原生 required；有值的影子照旧是 hidden', () => {
    const api = mount({ required: true, name: 'dir' }).api()
    const placeholder = api.getHiddenInputProps() as Record<string, unknown>
    expect(placeholder.type).toBe('text')
    expect(placeholder.value).toBe('')
    expect(placeholder.name).toBe('dir')
    expect(placeholder.required).toBe(true)
    expect(placeholder.tabindex).toBe(-1)
    expect(placeholder['aria-hidden']).toBe(true)
    const filled = api.getHiddenInputProps({ value: 'src' }) as Record<string, unknown>
    expect(filled.type).toBe('hidden')
    expect(filled.required).toBeUndefined()
  })
})

describe('多选上限 maxSelected（不开级联才生效）', () => {
  it('选满后没选中的节点转禁用面、选不进去；已选的照旧能点掉，点掉即腾出名额', async () => {
    const h = mount({ multiple: true, maxSelected: 2, defaultOpen: true, defaultExpandedValue: ['src'] })
    await tick()
    click(h.item('index').item)
    expect(h.node('license').getAttribute('aria-disabled')).toBe('false')
    click(h.item('license').item)
    expect(h.value()).toEqual(['index', 'license'])

    // 满了：叶子与分支都报 aria-disabled，分支行按 data-disabled 降级；已选的不受影响
    expect(h.node('utils').getAttribute('aria-disabled')).toBe('true')
    expect(h.branch('utils').control.hasAttribute('data-disabled')).toBe(true)
    expect(h.node('index').getAttribute('aria-disabled')).toBe('false')
    click(h.branch('utils').control)
    expect(h.value()).toEqual(['index', 'license'])

    click(h.item('index').item)
    expect(h.value()).toEqual(['license'])
    expect(h.node('utils').getAttribute('aria-disabled')).toBe('false')
    click(h.branch('utils').control)
    expect(h.value()).toEqual(['license', 'utils'])
  })

  it('选不进去的分支照常展开：箭头不带禁用面，点它与右方向键都展得开', async () => {
    const h = mount({ multiple: true, maxSelected: 1, defaultValue: ['license'], defaultExpandedValue: ['src'] })
    h.trigger.focus()
    press(h.trigger, 'Enter')
    await settle()

    expect(h.branch('utils').control.hasAttribute('data-disabled')).toBe(true)
    expect(h.branch('utils').trigger.hasAttribute('data-disabled')).toBe(false)
    click(h.branch('utils').trigger)
    expect(h.expanded()).toEqual(['src', 'utils'])

    click(h.branch('utils').trigger)
    expect(h.expanded()).toEqual(['src'])
    expect(focusedValue()).toBe('utils')
    press(active(), 'ArrowRight')
    expect(h.expanded()).toEqual(['src', 'utils'])
  })

  it('选不进去的节点方向键与连打检索照样落得上去，确认键不选；自身禁用的照旧跳过', async () => {
    const h = mount({ multiple: true, maxSelected: 1, defaultValue: ['license'], defaultExpandedValue: ['src'] })
    h.trigger.focus()
    press(h.trigger, 'Enter')
    await settle()
    expect(focusedValue()).toBe('license')

    press(active(), 'Home')
    expect(focusedValue()).toBe('src')
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('index')
    press(active(), 'Enter')
    expect(h.value()).toEqual(['license'])
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('utils')
    // readme 是作者自己禁用的，照旧跨过去
    press(active(), 'ArrowDown')
    expect(focusedValue()).toBe('docs')
    press(active(), 'i')
    expect(focusedValue()).toBe('index')
  })

  it('机器自己也拦：绕过连接层直接送选中事件同样加不进去', () => {
    const h = mount({ multiple: true, maxSelected: 1, defaultValue: ['license'] })
    h.send({ type: 'NODE.SELECT', value: 'index' })
    expect(h.value()).toEqual(['license'])
    h.send({ type: 'NODE.SELECT', value: 'license' })
    expect(h.value()).toEqual([])
  })

  it('只拦用户这一路的加选：setValue 与受控值超过上限也原样收下', () => {
    const h = mount({ multiple: true, maxSelected: 1, defaultOpen: true, defaultExpandedValue: ['src'] })
    h.api().setValue(['index', 'license'])
    expect(h.value()).toEqual(['index', 'license'])
    expect(h.node('utils').getAttribute('aria-disabled')).toBe('true')
    click(h.item('index').item)
    expect(h.value()).toEqual(['license'])

    expect(mount({ multiple: true, maxSelected: 1, value: ['index', 'license'] }).value()).toEqual(['index', 'license'])
  })

  it('级联勾选下不生效：一次勾选带上整枝，不按上限拦；单选下也不生效', async () => {
    const cascade = mount({ multiple: true, cascade: true, maxSelected: 1, defaultOpen: true, defaultExpandedValue: ['src'] })
    await tick()
    expect(cascade.api().maxSelected).toBeNull()
    click(cascade.branch('utils').control)
    expect(cascade.value()).toEqual(['dom', 'math'])
    expect(cascade.node('license').getAttribute('aria-disabled')).toBe('false')

    const single = mount({ maxSelected: 1, defaultOpen: true, defaultValue: 'license' })
    expect(single.api().maxSelected).toBeNull()
    expect(single.node('src').getAttribute('aria-disabled')).toBe('false')

    expect(mount({ multiple: true, maxSelected: 2.9 }).api().maxSelected).toBe(2)
    expect(mount({ multiple: true, maxSelected: 0 }).api().maxSelected).toBeNull()
  })
})
