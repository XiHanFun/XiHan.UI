// 穿梭框两侧各接一台虚拟滚动（Vue）：搜索、搬运之后列表跟着换，回到第一条，方向键照常走。
// 虚拟滚动的条数取自面板给出的可见条目，总在面板渲染之后才跟上，渲染当时对不上是常态。
import type { CollectionVirtualizer, TransferItem } from '@xihan-ui/headless'
import type { App, PropType, VNode } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, defineComponent, h, nextTick, onMounted, shallowReactive } from 'vue'
import {
  XhTransferItem,
  XhTransferItemText,
  XhTransferList,
  XhTransferRoot,
  XhTransferSearch,
  XhTransferSourcePanel,
  XhTransferTargetPanel,
  XhTransferToTargetTrigger,
  XhVirtualizerContent,
  XhVirtualizerItem,
  XhVirtualizerRoot,
  XhVirtualizerViewport,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const ROWS = Array.from({ length: 300 }, (_, index) => ({ value: `v${index + 1}`, label: `行 ${index + 1}` }))

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
})

type Side = 'source' | 'target'

function viewport(side: Side): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='transfer'][data-part='list'][data-side='${side}'] [data-scope='virtualizer'][data-part='viewport']`)!
}

/** 某一侧此刻落在视口里的各行，自上而下。 */
function shown(side: Side): HTMLElement[] {
  const box = viewport(side).getBoundingClientRect()
  return [...viewport(side).querySelectorAll<HTMLElement>(`[role='option']`)].filter((el) => {
    const rect = el.getBoundingClientRect()
    return rect.height > 0 && rect.bottom > box.top + 1 && rect.top < box.bottom - 1
  })
}

function shownRows(side: Side): string[] {
  return shown(side).map(el => el.textContent?.trim() ?? '')
}

/** 只看开头三行：视口里能露出几行随皮肤的列表高度走。 */
function firstRows(side: Side): string[] {
  return shownRows(side).slice(0, 3)
}

/** 挂上之后把虚拟滚动的桥交出去。 */
const BridgeCapture = defineComponent({
  props: {
    bridge: { type: Object as PropType<CollectionVirtualizer>, required: true },
    onReady: { type: Function as PropType<(bridge: CollectionVirtualizer) => void>, required: true },
  },
  setup(props, { slots }) {
    onMounted(() => props.onReady(props.bridge))
    return () => slots.default?.()
  },
})

/** 一侧面板里的内容：搜索框与虚拟滚动的列表。 */
function panel(items: readonly TransferItem[], onReady: (bridge: CollectionVirtualizer) => void): VNode[] {
  return [
    h(XhTransferSearch),
    h(XhVirtualizerRoot, { count: items.length, estimateSize: 36, viewportTabIndex: -1 }, {
      default: ({ virtualItems, collectionVirtualizer }: { virtualItems: readonly { key: string | number, index: number }[], collectionVirtualizer: CollectionVirtualizer }) =>
        h(BridgeCapture, { bridge: collectionVirtualizer, onReady }, () =>
          h(XhTransferList, null, () =>
            h(XhVirtualizerViewport, null, () =>
              h(XhVirtualizerContent, null, () => virtualItems.map(row =>
                h(XhVirtualizerItem, { key: row.key, value: row.index, style: { blockSize: '36px' } }, () =>
                  h(XhTransferItem, { value: items[row.index]!.value }, () =>
                    h(XhTransferItemText, null, () => items[row.index]!.label)))))))),
    }),
  ]
}

const Demo = defineComponent(() => {
  const bridges = shallowReactive<Partial<Record<Side, CollectionVirtualizer>>>({})
  return () => h(XhTransferRoot, { collection: ROWS, defaultValue: ['v300'], virtualizers: { ...bridges }, searchable: true }, () => [
    h(XhTransferSourcePanel, null, { default: ({ items }: { items: readonly TransferItem[] }) => panel(items, (bridge) => { bridges.source = bridge }) }),
    h(XhTransferToTargetTrigger),
    h(XhTransferTargetPanel, null, { default: ({ items }: { items: readonly TransferItem[] }) => panel(items, (bridge) => { bridges.target = bridge }) }),
  ])
})

async function mount(): Promise<void> {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(Demo)
  app.mount(host)
  await nextTick()
}

describe('虚拟滚动的穿梭框（Vue）', () => {
  it('滚到中间再搜索、再删掉：列表换成匹配的那批，都回到第一条', async () => {
    await mount()
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
    viewport('source').scrollTop = 3000
    await vi.waitFor(() => expect(shownRows('source')).toContain('行 88'))
    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='search']`)!)
    await userEvent.keyboard('9')
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 9', '行 19', '行 29']))
    viewport('source').scrollTop = 600
    await vi.waitFor(() => expect(shownRows('source')).not.toContain('行 9'))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
  })

  it('搜到一条都没有、再删回来：列表照常回来', async () => {
    await mount()
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='search']`)!)
    await userEvent.keyboard('无')
    await vi.waitFor(() => expect(document.querySelectorAll(`[data-scope='transfer'][data-part='list'][data-side='source'] [role='option']`)).toHaveLength(0))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
  })

  it('勾一条搬过去：两侧都换成新的那批', async () => {
    await mount()
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
    await userEvent.click(shown('source')[1]!)
    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='to-target-trigger']`)!)
    // 点击前测试工具可能先把这一行滚到顶，开头是哪一条不作数，只看行 2 走了、后面的接上来
    await vi.waitFor(() => expect(shownRows('source')).not.toContain('行 2'))
    expect(shownRows('source')).toEqual(expect.arrayContaining(['行 3', '行 4', '行 5']))
    await vi.waitFor(() => expect(shownRows('target')).toEqual(['行 2', '行 300']))
  })

  it('搜索之后方向键按匹配的那批走，End 落到最后一条匹配', async () => {
    await mount()
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='search']`)!)
    await userEvent.keyboard('9')
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 9', '行 19', '行 29']))
    await userEvent.click(shown('source')[0]!)
    await userEvent.keyboard('{ArrowDown}')
    await vi.waitFor(() => expect(document.activeElement?.textContent?.trim()).toBe('行 19'))
    await userEvent.keyboard('{End}')
    await vi.waitFor(() => expect(document.activeElement?.textContent?.trim()).toBe('行 299'))
    expect(shownRows('source')).toContain('行 299')
  })
})
