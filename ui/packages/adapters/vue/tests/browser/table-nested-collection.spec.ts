// 表格行是 Collection Item（page 语境），它把面、字色、字号与光标写成桥接槽挂在自己身上。
// 自定义属性会继承：格子里作者放的另一个集合（这里是一个 Listbox）若照单全收，条目就读成了行的那一套——
// 选中行里的条目铺上行的实色底、字色换成品牌淡底前景、字号随表格、光标落回 default。
// 嵌在别的集合条目里的条目只认自己皮肤给的槽：与同一页上单独放的 Listbox 逐项相同。
import type { App } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import {
  XhListboxContent,
  XhListboxItem,
  XhListboxItemText,
  XhListboxRoot,
  XhTableBody,
  XhTableCell,
  XhTableRoot,
  XhTableRow,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const columns = [{ id: 'name', label: '名称' }]
const rows = [{ id: 'a' }]
const options = [{ value: 'one', label: '一' }, { value: 'two', label: '二' }]

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
})

function listbox(label: string): ReturnType<typeof h> {
  return h(XhListboxRoot, { 'collection': options, 'aria-label': label }, () => h(XhListboxContent, null, () =>
    options.map(option => h(XhListboxItem, { value: option.value }, () => h(XhListboxItemText, null, () => option.label)))))
}

const PROPS = ['backgroundColor', 'color', 'cursor', 'fontSize', 'borderTopLeftRadius', 'paddingInlineStart'] as const

function face(el: HTMLElement): Record<string, string> {
  const style = getComputedStyle(el)
  return Object.fromEntries(PROPS.map(prop => [prop, style[prop]]))
}

describe('表格行的桥接槽不漏给格子里嵌套的集合条目', () => {
  it('选中行里的 Listbox 条目与单独放的 Listbox 条目同一副面', async () => {
    host = document.createElement('div')
    document.body.append(host)
    app = createApp({
      render: () => [
        h(XhTableRoot, { columns, rows, selectionMode: 'multiple', defaultSelection: ['a'] }, () => h(XhTableBody, null, () =>
          rows.map(row => h(XhTableRow, { key: row.id, value: row.id }, () =>
            h(XhTableCell, { value: 'name' }, () => listbox('行内候选')))))),
        listbox('单独的候选'),
      ],
    })
    app.mount(host)
    await nextTick()

    const row = host.querySelector<HTMLElement>('[data-scope="table"][data-part="row"]')!
    expect(row.getAttribute('aria-selected')).toBe('true')
    const nested = row.querySelector<HTMLElement>('[data-scope="listbox"][data-part="item"]')!
    const items = [...host.querySelectorAll<HTMLElement>('[data-scope="listbox"][data-part="item"]')]
    const standalone = items.find(item => !row.contains(item))!
    expect(nested).toBeTruthy()
    expect(standalone).toBeTruthy()
    expect(face(nested)).toEqual(face(standalone))
  })
})
