// 列表分组的几何：组首的分组全选格横贯整行，方框与不缩进的条目方框在一条竖线上、勾选标记落在方框正中；
// 有组首的分组里组员像树的子级一样缩进一级，方框落在组名底下；没有组首的分组不缩进。
import type { App } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import {
  XhTransferGroup,
  XhTransferGroupLabel,
  XhTransferGroupSelectAllTrigger,
  XhTransferItem,
  XhTransferItemCheckbox,
  XhTransferItemText,
  XhTransferList,
  XhTransferRoot,
  XhTransferSourcePanel,
  XhTransferTargetPanel,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const collection = [
  { value: 'read', label: '查看', group: 'reads' },
  { value: 'export', label: '导出', group: 'reads' },
  { value: 'loose', label: '未分组' },
]

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
})

async function mountGrouped(dir: 'ltr' | 'rtl'): Promise<void> {
  host = document.createElement('div')
  host.dir = dir
  host.style.inlineSize = '480px'
  document.body.append(host)
  const item = (value: string, label: string) => h(XhTransferItem, { key: value, value }, () => [
    h(XhTransferItemCheckbox),
    h(XhTransferItemText, null, () => label),
  ])
  app = createApp({
    render: () => h(XhTransferRoot, { collection, defaultSelection: ['read', 'export'] }, () => [
      h(XhTransferSourcePanel, null, () => [
        h(XhTransferList, null, () => [
          h(XhTransferGroup, { value: 'reads' }, () => [
            h(XhTransferGroupSelectAllTrigger, null, () => h(XhTransferGroupLabel, null, () => '读取')),
            item('read', '查看'),
            item('export', '导出'),
          ]),
          h(XhTransferGroup, { value: 'rest' }, () => [item('loose', '未分组')]),
        ]),
      ]),
      h(XhTransferTargetPanel, null, () => [h(XhTransferList)]),
    ]),
  })
  app.mount(host)
  await nextTick()
}

function part(name: string, value?: string): HTMLElement {
  const scope = value ? `[data-part='item'][data-value='${value}'] ` : ''
  const el = host!.querySelector<HTMLElement>(`[data-part='source-panel'] ${scope}[data-scope='transfer'][data-part='${name}']`)
  if (!el)
    throw new Error(`找不到部件 ${name}`)
  return el
}

/** 行内起点：LTR 取左缘，RTL 取右缘（取负，之后同样按「越大越靠后」比较） */
function inlineStart(rect: DOMRect, dir: 'ltr' | 'rtl'): number {
  return dir === 'ltr' ? rect.left : -rect.right
}

/** 分组全选格的方框画在 ::before 上：起点 = 行的起点 + 行内描边 + 行内缩 */
function groupBoxStart(trigger: HTMLElement, dir: 'ltr' | 'rtl'): number {
  const style = getComputedStyle(trigger)
  const border = Number.parseFloat(dir === 'ltr' ? style.borderLeftWidth : style.borderRightWidth)
  return inlineStart(trigger.getBoundingClientRect(), dir) + border + Number.parseFloat(style.paddingInlineStart)
}

describe('transfer 列表分组的几何', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    it(`${dir}：组首方框与不缩进的条目方框对齐，组员缩进到组名底下`, async () => {
      await mountGrouped(dir)
      const trigger = part('group-select-all-trigger')
      const label = part('group-label')

      expect(groupBoxStart(trigger, dir)).toBeCloseTo(inlineStart(part('item-checkbox', 'loose').getBoundingClientRect(), dir), 1)
      expect(inlineStart(part('item-checkbox', 'read').getBoundingClientRect(), dir)).toBeCloseTo(inlineStart(label.getBoundingClientRect(), dir), 1)
      expect(inlineStart(part('item-text', 'read').getBoundingClientRect(), dir)).toBeGreaterThan(inlineStart(label.getBoundingClientRect(), dir))
    })
  }

  it('勾上的组首标记落在方框正中', async () => {
    await mountGrouped('ltr')
    const trigger = part('group-select-all-trigger')
    expect(trigger.getAttribute('data-state')).toBe('checked')
    const style = getComputedStyle(trigger)
    const box = getComputedStyle(trigger, '::before')
    const mark = getComputedStyle(trigger, '::after')
    const paddingEdge = trigger.getBoundingClientRect().left + Number.parseFloat(style.borderLeftWidth)
    const boxCenter = groupBoxStart(trigger, 'ltr') + Number.parseFloat(box.width) / 2
    const markCenter = paddingEdge + Number.parseFloat(mark.marginInlineStart) + Number.parseFloat(mark.width) / 2
    expect(markCenter).toBeCloseTo(boxCenter, 1)
  })
})
