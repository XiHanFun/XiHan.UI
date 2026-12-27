// 集合条目在限高的滚动容器里不收缩：条目多到超出浮层最大高度时由容器滚动，不把每一条压矮。
//
// 浮层里的集合是纵排 flex，条目写了定高行（min-block-size）就没有「不小于内容」的自动下限：
// 按缺省的 flex-shrink 收缩时，带说明的两行条目会被一路压到单行高，两行文字叠在一起。
// 每条的期望高度取同一个容器里只放一条时量到的高度，不写死数字。
//
// 说明比浮层宽时也不把列表撑出横向滚动：单行的列表截断，命令面板里折行。
import type { App } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import {
  XhComboboxContent,
  XhComboboxControl,
  XhComboboxInput,
  XhComboboxItem,
  XhComboboxItemDescription,
  XhComboboxItemText,
  XhComboboxPositioner,
  XhComboboxRoot,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

/** 足够超出任何一种浮层最大高度的条数 */
const MANY = 60

/** 纵排限高的集合：容器部件与条目部件 */
const LISTS = [
  { scope: 'combobox', container: 'content', item: 'item' },
  { scope: 'select', container: 'list', item: 'item' },
  { scope: 'mention', container: 'content', item: 'item' },
  { scope: 'expression-input', container: 'content', item: 'item' },
  { scope: 'command', container: 'list', item: 'item' },
  { scope: 'cascader', container: 'column', item: 'item' },
  { scope: 'tree-select', container: 'tree', item: 'item' },
  { scope: 'menu', container: 'content', item: 'item' },
  { scope: 'menubar', container: 'content', item: 'item' },
  { scope: 'context-menu', container: 'content', item: 'item' },
  { scope: 'listbox', container: 'content', item: 'item' },
] as const

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  host?.remove()
  document.getElementById('xh-portal-root')?.remove()
  app = null
  host = null
})

/** 建一个部件节点：挂载类与 data 属性照三端的写法 */
function part(scope: string, name: string): HTMLElement {
  const element = document.createElement('div')
  element.className = `xh-scope-${scope}`
  element.dataset.scope = scope
  element.dataset.part = name
  return element
}

/** 挂一个限高的集合，返回其中每一条的盒高 */
function heights(list: typeof LISTS[number], count: number): number[] {
  const container = part(list.scope, list.container)
  container.dataset.state = 'open'
  container.style.maxBlockSize = '240px'
  // 定高行的缺省值由各皮肤挂在浮层的外层部件上，这里没有那一层，经公开槽给一支单行高
  container.style.setProperty(`--xh-${list.scope}-item-h`, 'var(--xh-list-option-h-md)')
  for (let index = 0; index < count; index++) {
    const item = part(list.scope, list.item)
    item.setAttribute('data-xh-collection-item', '')
    item.setAttribute('data-xh-collection-size', 'md')
    item.setAttribute('data-xh-collection-context', 'overlay')
    // 两行内容各占一块：网格皮肤按槽落两行，flex 皮肤（菜单族、命令面板）里由这个盒子撑开两行
    const text = part(list.scope, 'item-text')
    text.dataset.xhCollectionSlot = 'text'
    text.innerHTML = '名称<br>说明'
    item.append(text)
    container.append(item)
  }
  host!.append(container)
  const measured = [...container.children].map(item => (item as HTMLElement).offsetHeight)
  // 真的滚起来了，才说明条目总高超出了容器
  if (count > 1)
    expect(container.scrollHeight).toBeGreaterThan(container.clientHeight)
  container.remove()
  return measured
}

describe('集合条目不被限高的容器压矮', () => {
  it.each(LISTS)('$scope：条目多到要滚动时，每一条仍是单独放时的高度', (list) => {
    host = document.createElement('div')
    document.body.append(host)
    const [alone] = heights(list, 1)
    expect(alone).toBeGreaterThan(0)
    for (const height of heights(list, MANY))
      expect(height).toBe(alone)
  })

  it('combobox：候选很多时，说明行仍排在名称下面、两行不相叠', async () => {
    const options = Array.from({ length: MANY }, (_, index) => ({ value: `v${index}`, label: `名称 ${index}` }))
    host = document.createElement('div')
    document.body.append(host)
    app = createApp({
      render: () => h(XhComboboxRoot, { collection: options, defaultOpen: true }, () => [
        h(XhComboboxControl, null, () => h(XhComboboxInput)),
        h(XhComboboxPositioner, null, () => h(XhComboboxContent, null, () => options.map(option =>
          h(XhComboboxItem, { key: option.value, value: option.value }, () => [
            h(XhComboboxItemText, null, () => option.label),
            h(XhComboboxItemDescription, null, () => `说明 ${option.value}`),
          ])))),
      ]),
    })
    app.mount(host)
    await nextTick()
    await nextTick()
    const portal = document.getElementById('xh-portal-root')!
    await Promise.all(portal.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => undefined)))

    const items = [...document.querySelectorAll<HTMLElement>('[data-scope="combobox"][data-part="item"]')]
    expect(items).toHaveLength(MANY)
    for (const item of items) {
      const text = item.querySelector('[data-part="item-text"]')!.getBoundingClientRect()
      const description = item.querySelector('[data-part="item-description"]')!.getBoundingClientRect()
      expect(description.height).toBeGreaterThan(0)
      expect(description.top).toBeGreaterThanOrEqual(text.bottom - 0.5)
      expect(description.bottom).toBeLessThanOrEqual(item.getBoundingClientRect().bottom)
    }
  })

  it.each(LISTS)('$scope：说明比列表宽时不撑出横向滚动', (list) => {
    host = document.createElement('div')
    document.body.append(host)
    const container = part(list.scope, list.container)
    container.dataset.state = 'open'
    container.style.inlineSize = '240px'
    const item = part(list.scope, list.item)
    item.setAttribute('data-xh-collection-item', '')
    item.setAttribute('data-xh-collection-size', 'md')
    item.setAttribute('data-xh-collection-context', 'overlay')
    const text = part(list.scope, 'item-text')
    text.dataset.xhCollectionSlot = 'text'
    text.textContent = '名称'
    const description = part(list.scope, 'item-description')
    description.dataset.xhCollectionSlot = 'description'
    description.textContent = 'a-very-long-registration-key.'.repeat(10)
    item.append(text, description)
    container.append(item)
    host.append(container)

    expect(container.scrollWidth).toBe(container.clientWidth)
    // 命令面板的一行由作者自由排布，说明可以折行；其余列表的说明只占一行，放不下时出省略号
    if (list.scope !== 'command') {
      expect(getComputedStyle(description).textOverflow).toBe('ellipsis')
      expect(description.scrollWidth).toBeGreaterThan(description.clientWidth)
    }
  })
})
