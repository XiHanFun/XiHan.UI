// @vitest-environment jsdom
import type { Service } from '@xihan-ui/core'
import type { VirtualizerApi, VirtualizerSchema } from '../src/virtualizer'
import { createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
// 直接指向组件目录：包主入口的导出由接线一并补，测试不等它
import {
  connectVirtualizer,
  findVirtualizerItem,
  resolveVirtualizerEstimate,
  resolveVirtualizerLanes,
  resolveVirtualizerOverscan,
  VIRTUALIZER_DEFAULT_OVERSCAN,
  VIRTUALIZER_EMPTY_SNAPSHOT,
  virtualizerContentStyle,
  virtualizerItemStyle,
  virtualizerMachine,
  virtualizerSnapshotEqual,
} from '../src/virtualizer'

type Props = VirtualizerSchema['props']
type Dict = Record<string, unknown>

// ───────────────────────── 纯函数：不碰 DOM、不认识状态机 ─────────────────────────

const ITEM = { index: 3, key: 3, start: 90, end: 120, size: 30, lane: 0, sticky: false }

describe('resolveVirtualizerOverscan', () => {
  it('没给就用默认的 5', () => {
    expect(resolveVirtualizerOverscan(undefined)).toBe(VIRTUALIZER_DEFAULT_OVERSCAN)
    expect(VIRTUALIZER_DEFAULT_OVERSCAN).toBe(5)
  })

  it('给了就用给的，0 也当数', () => {
    expect(resolveVirtualizerOverscan(2)).toBe(2)
    expect(resolveVirtualizerOverscan(0)).toBe(0)
  })

  it('负数与非数收成 0 / 默认：内核不接受负的过扫描', () => {
    expect(resolveVirtualizerOverscan(-3)).toBe(0)
    expect(resolveVirtualizerOverscan(Number.NaN)).toBe(5)
  })
})

describe('resolveVirtualizerLanes', () => {
  it('缺省是单列', () => {
    expect(resolveVirtualizerLanes(undefined)).toBe(1)
  })

  it('0 与负数兜到 1', () => {
    // 分道数为 0 会让内核的分道数组长度为 0，整份列表算不出区间
    expect(resolveVirtualizerLanes(0)).toBe(1)
    expect(resolveVirtualizerLanes(-2)).toBe(1)
  })

  it('小数取整', () => {
    expect(resolveVirtualizerLanes(3.7)).toBe(3)
  })
})

describe('resolveVirtualizerEstimate', () => {
  it('函数原样透传', () => {
    const fn = (index: number): number => index * 2
    expect(resolveVirtualizerEstimate(fn)).toBe(fn)
  })

  it('数字包成常量函数：WC 侧属性只能是字符串，等高列表不必写函数', () => {
    const fn = resolveVirtualizerEstimate(32)
    expect(fn(0)).toBe(32)
    expect(fn(999)).toBe(32)
  })

  it('没给按 0 算', () => {
    expect(resolveVirtualizerEstimate(undefined)(0)).toBe(0)
  })
})

describe('virtualizerSnapshotEqual', () => {
  const base = { items: [ITEM], totalSize: 300, startIndex: 3, endIndex: 3 }

  it('逐字段相等即相等（引用不同也算）', () => {
    expect(virtualizerSnapshotEqual(base, { items: [{ ...ITEM }], totalSize: 300, startIndex: 3, endIndex: 3 })).toBe(true)
  })

  it('总长、区间、条数、任一条目字段变了都算变了', () => {
    expect(virtualizerSnapshotEqual(base, { ...base, totalSize: 301 })).toBe(false)
    expect(virtualizerSnapshotEqual(base, { ...base, startIndex: 2 })).toBe(false)
    expect(virtualizerSnapshotEqual(base, { ...base, endIndex: 4 })).toBe(false)
    expect(virtualizerSnapshotEqual(base, { ...base, items: [] })).toBe(false)
    expect(virtualizerSnapshotEqual(base, { ...base, items: [{ ...ITEM, start: 91 }] })).toBe(false)
  })

  it('没有上一份时不算相等', () => {
    expect(virtualizerSnapshotEqual(base, undefined)).toBe(false)
  })
})

describe('findVirtualizerItem', () => {
  it('按下标取，取不到给 undefined（即"这条此刻不在窗口里"）', () => {
    expect(findVirtualizerItem([ITEM], 3)).toBe(ITEM)
    expect(findVirtualizerItem([ITEM], 4)).toBeUndefined()
    expect(findVirtualizerItem(VIRTUALIZER_EMPTY_SNAPSHOT.items, 0)).toBeUndefined()
  })
})

describe('virtualizerContentStyle', () => {
  it('竖向把总长写进块轴，行内轴清空交还样式表', () => {
    expect(virtualizerContentStyle(3000, false)).toEqual({ blockSize: '3000px', inlineSize: '' })
  })

  it('横向反过来', () => {
    expect(virtualizerContentStyle(3000, true)).toEqual({ inlineSize: '3000px', blockSize: '' })
  })

  it('两条轴的键每帧都写全：只写新键的话换向时会被两轴一起钉死', () => {
    expect(Object.keys(virtualizerContentStyle(0, false)).sort()).toEqual(['blockSize', 'inlineSize'])
  })

  it('实测尺寸是浮点数，留两位小数免得两个适配器拼出不同的串', () => {
    expect(virtualizerContentStyle(100 / 3, false).blockSize).toBe('33.33px')
  })
})

describe('virtualizerItemStyle', () => {
  it('竖向单列：只写位移，交叉轴交还样式表', () => {
    expect(virtualizerItemStyle(ITEM, { horizontal: false, lanes: 1 })).toEqual({
      insetBlockStart: '90px',
      insetInlineStart: '',
      inlineSize: '',
      blockSize: '',
    })
  })

  it('主轴尺寸一律不写：写了就把测量钉死在估算值上，measureElement 再也收敛不了', () => {
    const style = virtualizerItemStyle(ITEM, { horizontal: false, lanes: 1 })
    expect(style.blockSize).toBe('')
  })

  it('横向单列：位移落在行内轴', () => {
    expect(virtualizerItemStyle(ITEM, { horizontal: true, lanes: 1 })).toEqual({
      insetInlineStart: '90px',
      insetBlockStart: '',
      blockSize: '',
      inlineSize: '',
    })
  })

  it('多列时交叉轴归连接层，按道数均分', () => {
    expect(virtualizerItemStyle({ ...ITEM, lane: 1 }, { horizontal: false, lanes: 2 })).toEqual({
      insetBlockStart: '90px',
      insetInlineStart: '50%',
      inlineSize: '50%',
      blockSize: '',
    })
  })

  it('除不尽时留两位小数：不截尾巴两个适配器会拼出不同的串', () => {
    const style = virtualizerItemStyle({ ...ITEM, lane: 2 }, { horizontal: false, lanes: 3 })
    expect(style.insetInlineStart).toBe('66.67%')
    expect(style.inlineSize).toBe('33.33%')
  })

  it('不在窗口里的条目四个键全清空：被复用的节点不许带着上一轮的位移停在半空', () => {
    expect(virtualizerItemStyle(undefined, { horizontal: false, lanes: 2 })).toEqual({
      insetBlockStart: '',
      insetInlineStart: '',
      blockSize: '',
      inlineSize: '',
    })
  })
})

// ───────────────────────── 机器 + 连接层：桩掉 rect 与滚动量 ─────────────────────────

interface Rig {
  service: Service<VirtualizerSchema>
  viewport: HTMLElement
  content: HTMLElement
  api: () => VirtualizerApi
  setProps: (next: Props) => void
  /** 换一个视口尺寸（不派任何事件：jsdom 没有 ResizeObserver，与真实的降级环境一样）。 */
  resize: (size: number) => void
  /** 原生滚动：改滚动量再派 scroll 事件，与浏览器同序。 */
  scroll: (offset: number) => void
  scrollCalls: Array<{ top?: number, left?: number, behavior?: string }>
  stop: () => void
}

/**
 * jsdom 不做布局：offsetHeight / offsetWidth 恒是 0，内核会判定"视口一条都排不下"
 * （calculateRange 遇到 outerSize === 0 直接给 null），一条也不会渲。
 *
 * 这里把视口桩成 100×100，滚动量做成可读可写，滚动上限（scrollHeight）跟着组件算出的
 * 总长走——浏览器里正是 content 被撑高后视口报出来的那个数，内核夹滚动位置时读它。
 *
 * scrollTo 只在滚动量真的变了时才派 scroll 事件，与浏览器同行为：
 * 内核每次接上滚动容器都会把当前滚动位置原样写回一次（_willUpdate 的收尾动作），
 * 无条件派事件的话，挂载当场就会被判成"用户正在滚"。
 */
function stubViewport(
  el: HTMLElement,
  calls: Rig['scrollCalls'],
  size: () => number,
  maxSize: () => number,
): void {
  let top = 0
  let left = 0
  const write = (axis: 'top' | 'left', value: number): void => {
    const next = Math.min(Math.max(value, 0), Math.max(0, maxSize() - size()))
    const changed = axis === 'top' ? next !== top : next !== left
    if (axis === 'top')
      top = next
    else
      left = next
    if (changed)
      el.dispatchEvent(new Event('scroll'))
  }
  Object.defineProperties(el, {
    offsetHeight: { configurable: true, get: size },
    offsetWidth: { configurable: true, get: size },
    clientHeight: { configurable: true, get: size },
    clientWidth: { configurable: true, get: size },
    scrollHeight: { configurable: true, get: () => maxSize() },
    scrollWidth: { configurable: true, get: () => maxSize() },
    // 直接赋值不派事件：与浏览器一致，用例要观察就自己派
    scrollTop: { configurable: true, get: () => top, set: (v: number) => { top = v } },
    scrollLeft: { configurable: true, get: () => left, set: (v: number) => { left = v } },
  })
  el.scrollTo = ((options: { top?: number, left?: number, behavior?: string }) => {
    calls.push(options)
    if (options.top != null)
      write('top', options.top)
    if (options.left != null)
      write('left', options.left)
  }) as HTMLElement['scrollTo']
}

function makeRig(initial: Props = {}, initialSize = 100): Rig {
  const runtime = createVanillaRuntime()
  const props = runtime.signal<Props>(initial)
  const service = createService(virtualizerMachine, { props: () => props.get(), runtime })

  const make = (part: string): HTMLElement => {
    const el = document.createElement('div')
    el.setAttribute('data-scope', 'virtualizer')
    el.setAttribute('data-part', part)
    return el
  }
  const root = make('root')
  const viewport = make('viewport')
  const content = make('content')
  viewport.appendChild(content)
  root.appendChild(viewport)
  document.body.appendChild(root)

  const scrollCalls: Rig['scrollCalls'] = []
  let size = initialSize
  stubViewport(viewport, scrollCalls, () => size, () => service.context.get('snapshot').totalSize)

  service.refs.set('getViewportEl', () => viewport)
  service.refs.set('getContentEl', () => content)

  runtime.start()

  return {
    service,
    viewport,
    content,
    scrollCalls,
    api: () => connectVirtualizer(service, normalizeProps),
    resize: (next) => {
      size = next
    },
    setProps: next => props.set({ ...props.get(), ...next }),
    scroll: (offset) => {
      const horizontal = props.get().orientation === 'horizontal'
      if (horizontal)
        viewport.scrollLeft = offset
      else
        viewport.scrollTop = offset
      viewport.dispatchEvent(new Event('scroll'))
    },
    stop: () => {
      runtime.stop()
      root.remove()
    },
  }
}

/** 内核的建立推迟了一拍（queueMicrotask），等它跑完再断言。 */
async function settle(): Promise<void> {
  await new Promise<void>(resolve => queueMicrotask(resolve))
  await new Promise<void>(resolve => queueMicrotask(resolve))
}

const rigs: Rig[] = []
function rig(initial?: Props, initialSize?: number): Rig {
  const created = makeRig(initial, initialSize)
  rigs.push(created)
  return created
}

afterEach(() => {
  while (rigs.length) rigs.pop()!.stop()
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** 该渲的下标序列，断言里反复要用。 */
function indexes(r: Rig): number[] {
  return r.api().virtualItems.map(item => item.index)
}

function itemProps(r: Rig, index: number): Dict {
  return r.api().getItemProps({ index }) as Dict
}

// 视口 100、每条 30：一屏排得下 0..3（第 4 条起点已在 100 之外）
const LIST: Props = { count: 1000, estimateSize: 30 }

describe('区间与总尺寸', () => {
  it('条目总数已变少、窗口还没重算的那一拍：不交出越界的条目', async () => {
    const r = rig(LIST)
    await settle()
    r.scroll(300)
    expect(indexes(r)).toContain(13)
    // React 先用新的 props 渲染一遍，机器随后才重算窗口：这一遍读到的就是新总数配旧窗口
    const renderWith = (count: number): VirtualizerApi => connectVirtualizer(
      Object.create(r.service, { prop: { value: (key: keyof Props) => key === 'count' ? count : r.service.prop(key) } }) as Service<VirtualizerSchema>,
      normalizeProps,
    )
    const partial = renderWith(12)
    expect(partial.virtualItems.map(item => item.index)).toEqual([5, 6, 7, 8, 9, 10, 11])
    expect([partial.startIndex, partial.endIndex]).toEqual([10, 11])
    // 窗口整个落在新列表之外
    const none = renderWith(3)
    expect(none.virtualItems).toEqual([])
    expect([none.startIndex, none.endIndex]).toEqual([null, null])
    // 总数没变少：窗口原样交出，引用不变
    expect(renderWith(1000).virtualItems).toBe(r.api().virtualItems)
  })

  it('给定 count / estimateSize / 视口尺寸，算出可视区间与总长', async () => {
    const r = rig(LIST)
    await settle()
    expect(r.api().totalSize).toBe(30000)
    expect(r.api().startIndex).toBe(0)
    expect(r.api().endIndex).toBe(3)
  })

  it('过扫描默认 5：可视区往后多渲 5 条，往前不够就贴到 0', async () => {
    const r = rig(LIST)
    await settle()
    expect(indexes(r)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('overscan 给 0 就只渲可视区那几条', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    expect(indexes(r)).toEqual([0, 1, 2, 3])
  })

  it('滚动量决定窗口落在哪：滚到 300 时首条变成第 10 条', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    r.scroll(300)
    expect(r.api().startIndex).toBe(10)
    expect(r.api().endIndex).toBe(13)
    expect(indexes(r)).toEqual([10, 11, 12, 13])
  })

  it('条目位移与尺寸来自内核：第 10 条起点就是 300', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    r.scroll(300)
    expect(r.api().virtualItems[0]).toEqual({ sticky: false, index: 10, key: 10, start: 300, end: 330, size: 30, lane: 0 })
  })

  it('还没量到视口尺寸时（无 DOM 环境）快照恒为空，不产生 NaN', () => {
    const runtime = createVanillaRuntime()
    const service = createService(virtualizerMachine, { props: () => LIST, runtime })
    runtime.start()
    const api = connectVirtualizer(service, normalizeProps)
    expect(api.virtualItems).toEqual([])
    expect(api.totalSize).toBe(0)
    expect(api.startIndex).toBe(null)
    runtime.stop()
  })

  it('gap 计进位移与总长', async () => {
    const r = rig({ ...LIST, gap: 10, overscan: 0 })
    await settle()
    // 每条 30 + 间距 10：第 1 条从 40 起，总长 1000 条 + 999 段间距
    expect(r.api().virtualItems[1]!.start).toBe(40)
    expect(r.api().totalSize).toBe(30000 + 999 * 10)
  })

  it('paddingStart / paddingEnd 计进总长，首条从 paddingStart 处起算', async () => {
    const r = rig({ ...LIST, paddingStart: 16, paddingEnd: 24, overscan: 0 })
    await settle()
    expect(r.api().virtualItems[0]!.start).toBe(16)
    expect(r.api().totalSize).toBe(16 + 30000 + 24)
  })

  it('scrollMargin：位移折算回"距 content 起点"，作者不必自己减', async () => {
    const r = rig({ ...LIST, scrollMargin: 200, overscan: 0 })
    await settle()
    // 列表整体下移了 200，但对外报的仍是距 content 起点的位移
    expect(r.api().virtualItems[0]!.start).toBe(0)
    expect(r.api().totalSize).toBe(30000)
    // 视口滚了 200 才刚好露出第一条
    r.scroll(200)
    expect(r.api().startIndex).toBe(0)
    r.scroll(500)
    expect(r.api().startIndex).toBe(10)
  })

  it('getItemKey 决定条目身份', async () => {
    const r = rig({ ...LIST, overscan: 0, getItemKey: index => `row-${index}` })
    await settle()
    expect(r.api().virtualItems[0]!.key).toBe('row-0')
  })

  it('横向列表量的是行内轴，读的是 scrollLeft', async () => {
    const r = rig({ ...LIST, orientation: 'horizontal', overscan: 0 })
    await settle()
    expect(r.api().orientation).toBe('horizontal')
    r.scroll(300)
    expect(r.api().startIndex).toBe(10)
    expect(r.viewport.scrollLeft).toBe(300)
    expect(r.viewport.scrollTop).toBe(0)
  })

  it('多列网格：条目轮流落到各道上，总长按行算', async () => {
    const r = rig({ count: 100, estimateSize: 30, lanes: 2, overscan: 0 })
    await settle()
    expect(r.api().lanes).toBe(2)
    const items = r.api().virtualItems
    expect(items[0]!.lane).toBe(0)
    expect(items[1]!.lane).toBe(1)
    // 同一行的两条起点相同
    expect(items[1]!.start).toBe(items[0]!.start)
    // 100 条铺成 50 行
    expect(r.api().totalSize).toBe(50 * 30)
  })
})

describe('prop 变化', () => {
  it('count 变了立刻重算：数据换了一批不会还照着旧长度渲', async () => {
    const r = rig(LIST)
    await settle()
    expect(r.api().totalSize).toBe(30000)
    r.setProps({ count: 10 })
    expect(r.api().totalSize).toBe(300)
    // 可视区仍是 0..3，过扫描 5 条到 8；总共只有 10 条，末尾按 count 夹住
    expect(indexes(r)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('estimateSize 变了重排', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    r.setProps({ estimateSize: 50 })
    expect(r.api().totalSize).toBe(50000)
    expect(indexes(r)).toEqual([0, 1])
  })

  it('overscan 变了立刻多渲/少渲', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    expect(indexes(r)).toEqual([0, 1, 2, 3])
    r.setProps({ overscan: 1 })
    expect(indexes(r)).toEqual([0, 1, 2, 3, 4])
  })

  it('prop 变化顺带把视口重新量一遍：挂载时还没撑开的容器不会永远停在"一条都排不下"', async () => {
    // 容器初始尺寸为 0（还没布局 / 父级 display:none），内核会判定一条都排不下
    const r = rig({ estimateSize: 30, overscan: 0 }, 0)
    await settle()
    expect(r.api().virtualItems).toEqual([])

    r.resize(100)
    r.setProps({ count: 12 })
    expect(indexes(r)).toEqual([0, 1, 2, 3])
  })

  it('count 收缩到窗口以内时不留下越界下标', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    r.scroll(300)
    expect(indexes(r)).toEqual([10, 11, 12, 13])
    r.setProps({ count: 5 })
    expect(indexes(r).every(i => i < 5)).toBe(true)
  })
})

describe('onRangeChange', () => {
  it('窗口变了才回调，滚一点点但区间没变不回调', async () => {
    const onChange = vi.fn()
    const r = rig({ ...LIST, overscan: 0, onRangeChange: onChange })
    await settle()
    onChange.mockClear()

    // 30px 一条：滚 5px 还落在同一条上，区间不变
    r.scroll(5)
    const afterTinyScroll = onChange.mock.calls.length
    r.scroll(6)
    expect(onChange.mock.calls.length).toBe(afterTinyScroll)

    r.scroll(300)
    const details = onChange.mock.calls.at(-1)![0] as { startIndex: number, totalSize: number, virtualItems: unknown[] }
    expect(details.startIndex).toBe(10)
    expect(details.totalSize).toBe(30000)
    expect(details.virtualItems).toHaveLength(4)
  })

  it('快照没变就不重写 context：内核每被问一次都产出新对象，无条件写等于每次滚动白重渲', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    const before = r.service.context.get('snapshot')
    r.scroll(5)
    expect(r.service.context.get('snapshot')).toBe(before)
    r.scroll(300)
    expect(r.service.context.get('snapshot')).not.toBe(before)
  })
})

describe('滚动状态', () => {
  it('滚动时进 scrolling，停手一段时间后回 idle', async () => {
    vi.useFakeTimers()
    const r = rig(LIST)
    await settle()
    expect(r.service.state.get()).toBe('idle')
    expect(r.api().scrolling).toBe(false)

    r.scroll(300)
    expect(r.service.state.get()).toBe('scrolling')
    expect((r.api().getRootProps() as Dict)['data-scrolling']).toBe('')

    // 内核自带停手判定（默认 150ms 防抖）
    vi.advanceTimersByTime(200)
    expect(r.service.state.get()).toBe('idle')
    expect((r.api().getRootProps() as Dict)['data-scrolling']).toBeUndefined()
  })
})

describe('命令式方法', () => {
  it('刚滚走、scroll 事件还没到就跳回开头：照样滚，不按旧的滚动量当成已经在开头', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    r.viewport.scrollTop = 600
    r.api().scrollToIndex(0)
    expect(r.viewport.scrollTop).toBe(0)
  })

  it('scrollToIndex 把视口滚到那一条，align 透传给内核', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    r.api().scrollToIndex(100)
    // 第 100 条起点 3000，align 默认 start
    expect(r.scrollCalls.at(-1)).toMatchObject({ top: 3000 })
    expect(r.viewport.scrollTop).toBe(3000)
    expect(r.api().startIndex).toBe(100)

    r.api().scrollToIndex(200, { align: 'end' })
    // 贴结束缘：末缘 6030 减去视口 100 → 滚到 5930
    expect(r.scrollCalls.at(-1)).toMatchObject({ top: 5930 })
    expect(r.api().endIndex).toBe(200)
  })

  it('collectionVirtualizer 先滚动，目标条目真正挂载后再交接焦点', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    const bridge = r.api().collectionVirtualizer
    expect(bridge.count).toBe(1000)

    bridge.focusIndex(100, { align: 'auto', selector: '[role="option"]' })
    expect(r.api().startIndex).toBe(97)
    expect(document.activeElement).toBe(document.body)

    const wrapper = document.createElement('div')
    const option = document.createElement('div')
    option.setAttribute('role', 'option')
    option.tabIndex = -1
    wrapper.appendChild(option)
    r.content.appendChild(wrapper)
    r.api().registerItemElement(100, wrapper)
    expect(document.activeElement).toBe(option)

    r.api().registerItemElement(100, null)
  })

  it('collectionVirtualizer 跨重渲保持对象身份，count 仍读取最新值', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    const bridge = r.api().collectionVirtualizer
    r.setProps({ count: 1200 })
    expect(r.api().collectionVirtualizer).toBe(bridge)
    expect(bridge.count).toBe(1200)
    expect(bridge.getViewportElement()).toBe(r.viewport)
    // 跟着内容长高的组合组件（日志的粘底）观察内容层
    expect(bridge.getContentElement?.()).toBe(r.content)
  })

  it('measureElement 把真实尺寸回喂给内核，位移与总长随之变', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    const node = document.createElement('div')
    // 内核按 data-index 反查节点是第几条，这个属性由 connect 写上去
    node.setAttribute('data-index', String(itemProps(r, 0)['data-index']))
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => 90 })
    r.viewport.appendChild(node)

    r.api().measureElement(node)
    // 第 0 条从 30 长到 90：总长多出 60，第 1 条起点跟着挪到 90
    expect(r.api().totalSize).toBe(30000 + 60)
    expect(r.api().virtualItems[1]!.start).toBe(90)
  })

  it('measureElement 传 null 不炸', async () => {
    const r = rig(LIST)
    await settle()
    expect(() => r.api().measureElement(null)).not.toThrow()
  })

  it('收起来的条目不量：display:none 的节点量出来是 0，喂回去会把那条真的压塌', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    // 第 50 条此刻不在窗口里，connect 会给它写 hidden
    expect(itemProps(r, 50).hidden).toBe(true)

    const node = document.createElement('div')
    node.setAttribute('data-index', '50')
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => 0 })
    r.viewport.appendChild(node)

    r.api().measureElement(node)
    expect(r.api().totalSize).toBe(30000)
  })

  it('窗口里的条目量出 0 视同还没排版：保留估算值，排出来后照常记真值', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    const node = document.createElement('div')
    node.setAttribute('data-index', '0')
    // 浮层还藏着等定位：节点在窗口里，但祖先没排版，量出来是 0
    let height = 0
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => height })
    r.viewport.appendChild(node)

    r.api().measureElement(node)
    expect(r.api().totalSize).toBe(30000)

    height = 90
    r.api().measureElement(node)
    expect(r.api().totalSize).toBe(30060)
  })

  it('measure 把视口重新量一遍：没有 ResizeObserver 的环境靠它跟上尺寸变化', async () => {
    const r = rig({ ...LIST, overscan: 0 }, 0)
    await settle()
    expect(r.api().virtualItems).toEqual([])

    r.resize(100)
    r.api().measure()
    expect(indexes(r)).toEqual([0, 1, 2, 3])
  })

  it('内核还没建起来时 measure 是空转，不往没跑起来的机器上送事件', () => {
    const r = rig(LIST)
    // 刻意不 settle：Vue 在 render 期就求值 connect，那时机器还没起，送事件会直接抛
    expect(() => r.api().measure()).not.toThrow()
  })

  it('measure 丢掉实测尺寸重新按估算值排', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    const node = document.createElement('div')
    node.setAttribute('data-index', '0')
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => 90 })
    r.viewport.appendChild(node)
    r.api().measureElement(node)
    expect(r.api().totalSize).toBe(30060)

    r.api().measure()
    expect(r.api().totalSize).toBe(30000)
  })
})

describe('连接层产出', () => {
  it('content 的总长写进内联样式，另一条轴清空', async () => {
    const r = rig(LIST)
    await settle()
    const style = (r.api().getContentProps() as Dict).style as Dict
    expect(style.blockSize).toBe('30000px')
    expect(style.inlineSize).toBe('')
  })

  it('窗口里的条目：位移写内联样式、带 data-index，不收起', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    r.scroll(300)
    const props = itemProps(r, 11)
    expect(props['data-index']).toBe(11)
    expect(props['data-lane']).toBe(0)
    expect(props.hidden).toBeUndefined()
    expect((props.style as Dict).insetBlockStart).toBe('330px')
  })

  it('窗口外的条目收起来而不是被卸载，且不留残余位移', async () => {
    const r = rig({ ...LIST, overscan: 0 })
    await settle()
    r.scroll(300)
    const props = itemProps(r, 0)
    expect(props.hidden).toBe(true)
    expect(props['data-lane']).toBeUndefined()
    expect((props.style as Dict).insetBlockStart).toBe('')
  })

  it('视口占一个 Tab 位，且一个事件处理器都不挂：滚动与按键全归浏览器', async () => {
    const r = rig(LIST)
    await settle()
    const props = r.api().getViewportProps() as Dict
    expect(props.tabindex).toBe(0)
    expect(Object.keys(props).filter(key => /^on[A-Z]/.test(key))).toEqual([])
  })

  it('方向写在 root 与 viewport 上，横向时跟着翻', async () => {
    const vertical = rig(LIST)
    await settle()
    expect((vertical.api().getRootProps() as Dict)['data-orientation']).toBe('vertical')

    const horizontal = rig({ ...LIST, orientation: 'horizontal' })
    await settle()
    expect((horizontal.api().getRootProps() as Dict)['data-orientation']).toBe('horizontal')
    expect((horizontal.api().getViewportProps() as Dict)['data-orientation']).toBe('horizontal')
  })

  it('连接层不碰 DOM：内核还没建起来时求值也拿得到一份完整产出', () => {
    const r = rig(LIST)
    // 刻意不 settle：此刻效应还没跑，内核不存在
    const api = r.api()
    expect(api.totalSize).toBe(0)
    expect((api.getContentProps() as Dict).style).toEqual({ blockSize: '0px', inlineSize: '' })
    expect((api.getItemProps({ index: 0 }) as Dict).hidden).toBe(true)
    // 命令式方法此刻是空转，不该抛
    expect(() => api.scrollToIndex(3)).not.toThrow()
  })
})

describe('停机', () => {
  it('摘掉视口上的滚动监听', async () => {
    const r = rig(LIST)
    await settle()
    const removeSpy = vi.spyOn(r.viewport, 'removeEventListener')
    r.stop()
    rigs.pop()
    expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function))
  })

  it('停机后残留的内核回调不再写 context、也不再送事件', async () => {
    vi.useFakeTimers()
    const r = rig(LIST)
    await settle()
    r.scroll(300)
    const snapshot = r.service.context.get('snapshot')

    r.stop()
    rigs.pop()
    // 内核那只 150ms 的停手防抖计时器在停机后仍会走完并回调一次；
    // 少了"这台内核还在任吗"的判据，这一下会去写已经作废的 context
    expect(() => vi.advanceTimersByTime(500)).not.toThrow()
    expect(r.service.context.get('snapshot')).toBe(snapshot)
  })

  it('还没建起来就被卸载：效应不会往已停的机器上挂监听器', async () => {
    const r = rig(LIST)
    const addSpy = vi.spyOn(r.viewport, 'addEventListener')
    // 不 settle，直接停：推迟那一拍跑起来时应当发现自己已被弃用
    r.stop()
    rigs.pop()
    await settle()
    expect(r.service.refs.get('getVirtualizer')()).toBe(null)
    expect(addSpy).not.toHaveBeenCalled()
  })
})

describe('条目增删时钉住视口', () => {
  const keyed = (keys: readonly string[]): Props['getItemKey'] => index => keys[index] ?? index

  it('给了 getItemKey：往前插入条目后，视口里第一条按身份放回原处', async () => {
    const keys = Array.from({ length: 100 }, (_, i) => `m${i}`)
    const r = rig({ count: 100, estimateSize: 30, overscan: 0, getItemKey: keyed(keys) })
    await settle()
    r.scroll(300)
    expect(r.api().startIndex).toBe(10)

    const older = Array.from({ length: 5 }, (_, i) => `o${i}`)
    r.setProps({ count: 105, getItemKey: keyed([...older, ...keys]) })
    // 原来的第 10 条（m10）现在是第 15 条，滚动量跟着挪 150px，它仍停在视口起点
    expect(r.api().startIndex).toBe(15)
    expect(r.scrollCalls.at(-1)).toEqual({ top: 450 })
  })

  it('没给 getItemKey：身份就是下标，往前插入只保住下标、不写滚动量', async () => {
    const r = rig({ count: 100, estimateSize: 30, overscan: 0 })
    await settle()
    r.scroll(300)
    const calls = r.scrollCalls.length
    r.setProps({ count: 105 })
    expect(r.api().startIndex).toBe(10)
    expect(r.scrollCalls).toHaveLength(calls)
  })

  it('往后追加条目时视口不动', async () => {
    const keys = Array.from({ length: 105 }, (_, i) => `m${i}`)
    const r = rig({ count: 100, estimateSize: 30, overscan: 0, getItemKey: keyed(keys) })
    await settle()
    r.scroll(300)
    const calls = r.scrollCalls.length
    r.setProps({ count: 105 })
    expect(r.api().startIndex).toBe(10)
    expect(r.scrollCalls).toHaveLength(calls)
  })
})

describe('anchor: end', () => {
  it('从底部看起：内核一建起来就把滚动量放到尽头', async () => {
    const r = rig({ count: 10, estimateSize: 30, overscan: 0, anchor: 'end' })
    await settle()
    // 总长 300、视口 100：尽头是 200，可视区首条是第 6 条
    expect(r.scrollCalls.at(-1)).toEqual({ top: 200 })
    expect(r.api().startIndex).toBe(6)
  })

  it('贴着底时追加条目，继续贴到新的尽头', async () => {
    const r = rig({ count: 10, estimateSize: 30, overscan: 0, anchor: 'end' })
    await settle()
    r.scroll(200)
    r.setProps({ count: 12 })
    expect(r.scrollCalls.at(-1)).toEqual({ top: 260 })
    expect(r.api().endIndex).toBe(11)
  })

  it('用户往上翻离开底部后，追加条目不再把视口拽到底', async () => {
    const r = rig({ count: 10, estimateSize: 30, overscan: 0, anchor: 'end' })
    await settle()
    r.scroll(200)
    r.scroll(0)
    const calls = r.scrollCalls.length
    r.setProps({ count: 12 })
    expect(r.scrollCalls).toHaveLength(calls)
    expect(r.api().startIndex).toBe(0)
  })

  it('视口写 data-anchor="end"，缺省的 start 不写', async () => {
    const end = rig({ ...LIST, anchor: 'end' })
    const start = rig(LIST)
    await settle()
    expect((end.api().getViewportProps() as Dict)['data-anchor']).toBe('end')
    expect((start.api().getViewportProps() as Dict)['data-anchor']).toBeUndefined()
  })
})

describe('stickyIndices', () => {
  const STICKY: Props = { count: 100, estimateSize: 30, overscan: 0, stickyIndices: [0, 20, 40] }

  it('滚过分组标题之后，它补在窗口最前、标成钉住，主轴位移交给皮肤', async () => {
    const r = rig(STICKY)
    await settle()
    r.scroll(700)
    expect(r.api().startIndex).toBe(23)
    const [first] = r.api().virtualItems
    expect(first).toMatchObject({ index: 20, sticky: true })
    const props = itemProps(r, 20)
    expect(props['data-fixed']).toBe('')
    expect((props.style as Dict).insetBlockStart).toBe('')
    expect(props.hidden).toBeUndefined()
  })

  it('钉住的只有接替到的那一条：窗口里的其余标题照常按位移排', async () => {
    const r = rig(STICKY)
    await settle()
    r.scroll(1150)
    const sticky = r.api().virtualItems.filter(item => item.sticky).map(item => item.index)
    expect(sticky).toEqual([20])
    expect(itemProps(r, 40)['data-fixed']).toBeUndefined()
  })

  it('还没滚过任何标题时，首个标题就是窗口里的第一条，原地钉着', async () => {
    const r = rig(STICKY)
    await settle()
    expect(r.api().virtualItems[0]).toMatchObject({ index: 0, sticky: true })
  })
})

describe('scrollContainer: window', () => {
  it('视口不滚动，不占 Tab 位，写 data-scroll-container', async () => {
    const r = rig({ ...LIST, scrollContainer: 'window' })
    await settle()
    const viewport = r.api().getViewportProps() as Dict
    expect(viewport['data-scroll-container']).toBe('window')
    expect(viewport.tabindex).toBeUndefined()
  })
})

describe('estimateFromMeasured', () => {
  /** 量一条：节点自报下标，主轴尺寸取 size。这条得在窗口里，connect 才会把它交给内核。 */
  function measureAt(r: Rig, index: number, size: number): void {
    const node = document.createElement('div')
    node.setAttribute('data-index', String(index))
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => size })
    r.viewport.appendChild(node)
    r.api().measureElement(node)
  }

  function sizeOf(r: Rig, index: number): number | undefined {
    return r.api().virtualItems.find(item => item.index === index)?.size
  }

  it('不打开时没量过的条目照旧按 estimateSize 排', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0 })
    await settle()
    measureAt(r, 0, 45)
    expect(sizeOf(r, 1)).toBe(30)
    expect(r.api().totalSize).toBe(45 + 999 * 30)
  })

  it('打开后没量过的条目按已量条目的实测平均估', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0, estimateFromMeasured: true })
    await settle()
    measureAt(r, 0, 45)
    expect(sizeOf(r, 1)).toBe(45)
    expect(r.api().totalSize).toBe(1000 * 45)
  })

  it('平均取整：45 与 46 平均 45.5，没量过的按 46 排', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0, estimateFromMeasured: true })
    await settle()
    measureAt(r, 0, 45)
    measureAt(r, 1, 46)
    expect(sizeOf(r, 2)).toBe(46)
    expect(r.api().totalSize).toBe(45 + 46 + 998 * 46)
  })

  it('没给 estimateSize：一条都没量到时按视口长度估，首屏只排出头几条，量到之后按实测铺满', async () => {
    const r = rig({ count: 1000, estimateFromMeasured: true })
    await settle()
    // 视口 100、每条先按 100 估：可视区只有第 0 条，过扫描往后多 5 条
    expect(indexes(r)).toEqual([0, 1, 2, 3, 4, 5])
    for (const index of indexes(r))
      measureAt(r, index, 25)
    expect(r.api().totalSize).toBe(1000 * 25)
    expect(r.api().endIndex).toBe(3)
  })

  it('跳到远处：没量过的条目按实测排，量完窗口里的条目滚动量不被校正', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0, estimateFromMeasured: true })
    await settle()
    for (const index of indexes(r))
      measureAt(r, index, 45)
    r.scroll(3000)
    expect(r.api().startIndex).toBe(66)
    for (const index of indexes(r))
      measureAt(r, index, 45)
    expect(r.viewport.scrollTop).toBe(3000)
    expect(r.api().startIndex).toBe(66)
  })

  it('对照：写死的估算与实测对不上时，量完窗口里的条目滚动量被校正', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0 })
    await settle()
    for (const index of indexes(r))
      measureAt(r, index, 45)
    r.scroll(3000)
    for (const index of indexes(r))
      measureAt(r, index, 45)
    expect(r.viewport.scrollTop).not.toBe(3000)
  })

  it('已量条目的尺寸变了（换密度）：窗口外的旧实测作废，估算换成新的平均', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0, estimateFromMeasured: true })
    await settle()
    for (const index of indexes(r))
      measureAt(r, index, 45)
    r.scroll(3000)
    const far = indexes(r)
    for (const index of far)
      measureAt(r, index, 45)
    r.scroll(0)
    for (const index of indexes(r))
      measureAt(r, index, 40)
    // 远处那几条的 45 已作废：整份按 40 排
    expect(r.api().totalSize).toBe(1000 * 40)
    r.scroll(66 * 40)
    expect(r.api().startIndex).toBe(66)
    expect(sizeOf(r, far[0]!)).toBe(40)
  })

  it('估算变了视口里第一条不跳：它离视口起点的距离保持不变', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0, estimateFromMeasured: true })
    await settle()
    for (const index of indexes(r))
      measureAt(r, index, 45)
    r.scroll(3000)
    // 第 66 条起点 2970，露出视口起点之上 30
    const window = indexes(r)
    expect(window[0]).toBe(66)
    for (const index of window)
      measureAt(r, index, 45)
    for (const index of window)
      measureAt(r, index, 40)
    expect(r.api().startIndex).toBe(66)
    expect(r.viewport.scrollTop).toBe(66 * 40 + 30)
  })

  it('measure 丢掉实测后沿用上一份平均，不退回 estimateSize', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0, estimateFromMeasured: true })
    await settle()
    measureAt(r, 0, 45)
    r.api().measure()
    expect(sizeOf(r, 0)).toBe(45)
    expect(r.api().totalSize).toBe(1000 * 45)
  })

  it('运行中打开：没量过的条目改按已量条目的平均重排', async () => {
    const r = rig({ count: 1000, estimateSize: 30, overscan: 0 })
    await settle()
    measureAt(r, 0, 45)
    expect(r.api().totalSize).toBe(45 + 999 * 30)
    r.setProps({ estimateFromMeasured: true })
    expect(r.api().totalSize).toBe(1000 * 45)
  })
})
