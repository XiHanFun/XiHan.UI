// 属性面板在真实 Chromium 里：数字字段在真实输入与失焦下的约束（开区间下限拦住不派发，越出上限的值失焦时夹回端点）；
// 没有编辑器的属性是只读的一行，宿主编辑器按一组控件或字段控件接线：必填、只读、报错时没有 wc.* 诊断，axe 也没有违规。
import type { DiagnosticRecord } from '@xihan-ui/core'
import type { DesignerPropertiesEventMap, XhDesignerPropertiesElement } from '../../src'
import { onDiagnostic, resetDiagnostics, setDiagnosticsConsoleOutput, setDiagnosticsDedupe, setDiagnosticsLevel } from '@xihan-ui/core'
import { expectNoAxeViolations } from '@xihan-ui/testing/a11y'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { defineDesignerShell } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'
import '../../style.css'

defineDesignerShell()

let panel: XhDesignerPropertiesElement | undefined

afterEach(() => {
  panel?.remove()
  panel = undefined
})

async function mount(): Promise<{ changes: unknown[], input: (path: string) => HTMLInputElement, error: (path: string) => string | undefined }> {
  panel = document.createElement('xh-designer-properties')
  panel.targets = [{
    kind: 'column',
    id: 'c1',
    value: { width: 80, span: 2 },
    descriptors: [
      { path: ['width'], control: { kind: 'number', exclusiveMin: 0 }, label: 'Width' },
      { path: ['span'], control: { kind: 'number', integer: true, min: 1, max: 4 }, label: 'Span' },
    ],
  }]
  const changes: unknown[] = []
  panel.addEventListener('property-change', event => changes.push((event as DesignerPropertiesEventMap['property-change']).detail.value))
  document.body.append(panel)
  await panel.updateComplete
  const row = (path: string): HTMLElement => panel!.querySelector<HTMLElement>(`[data-part="property"][data-path="${path}"]`)!
  return {
    changes,
    input: path => row(path).querySelector('input')!,
    error: (path) => {
      const field = row(path).querySelector('xh-field')!
      return field.hasAttribute('invalid') ? field.querySelector('[data-xh-part="error-text"]')!.textContent! : undefined
    },
  }
}

describe('属性面板的数字约束（Chromium）', () => {
  it('不大于开区间下限时就地报错、不派发，失焦后框里保留输入', async () => {
    const { changes, input, error } = await mount()
    await userEvent.clear(input('width'))
    await userEvent.type(input('width'), '0')
    expect(error('width')).toBe('Must be greater than 0')
    await userEvent.tab()
    expect([input('width').value, error('width')]).toEqual(['0', 'Must be greater than 0'])
    expect(changes).toEqual([undefined])
  })

  it('越出上限的值输入时报错，失焦时夹回上限并派发、错误清掉', async () => {
    const { changes, input, error } = await mount()
    await userEvent.clear(input('span'))
    await userEvent.type(input('span'), '7')
    expect(error('span')).toBe('Must be at most 4')
    await userEvent.tab()
    expect([input('span').value, error('span')]).toEqual(['4', undefined])
    expect(changes.at(-1)).toBe(4)
  })

  it('没有编辑器的属性是只读的一行，宿主编辑器按一组控件或字段控件接线：没有 wc.* 诊断、标签不指向空、axe 无违规', async () => {
    const diagnostics: DiagnosticRecord[] = []
    resetDiagnostics()
    setDiagnosticsConsoleOutput(false)
    setDiagnosticsLevel('warn')
    setDiagnosticsDedupe(false)
    const off = onDiagnostic(record => void diagnostics.push(record))
    panel = document.createElement('xh-designer-properties')
    panel.readonly = true
    panel.editors = { byControl: {
      picker: () => {
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = 'Choose people'
        return { element: button }
      },
      code: () => {
        const input = document.createElement('input')
        input.setAttribute('data-xh-part', 'control')
        return { element: input }
      },
    } }
    panel.targets = [{
      kind: 'task',
      id: 't1',
      value: {},
      descriptors: [
        { path: ['who'], control: { kind: 'assignees' }, label: 'Assignees', required: true },
        { path: ['owner'], control: { kind: 'picker' }, label: 'Owner', required: true },
        { path: ['code'], control: { kind: 'code' }, label: 'Code', required: true },
      ],
    }]
    panel.errors = [
      { target: { kind: 'task', id: 't1' }, path: ['who'], message: 'Required' },
      { target: { kind: 'task', id: 't1' }, path: ['owner'], message: 'Required' },
    ]
    document.body.append(panel)
    await panel.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
    off()
    resetDiagnostics()
    expect(diagnostics.filter(record => record.code.startsWith('wc.')).map(record => `${record.code} ${record.part ?? ''}`)).toEqual([])

    const row = (path: string): HTMLElement => panel!.querySelector<HTMLElement>(`[data-part="property"][data-path="${path}"]`)!
    const texts = (ids: string | null): string[] => (ids ?? '').split(/\s+/).filter(Boolean).map(id => document.getElementById(id)!.textContent!)
    const who = row('who')
    expect(who.querySelector('xh-field, label')).toBeNull()
    expect([who.querySelector('[data-part="property-label"]')!.textContent, who.querySelector('[data-control="unsupported"]')!.textContent]).toEqual(['Assignees', 'assignees'])
    expect(who.querySelector('[data-part="property-error"]')!.textContent).toBe('Required')

    const owner = row('owner')
    expect(owner.querySelector('xh-field')).toBeNull()
    expect([owner.getAttribute('role'), texts(owner.getAttribute('aria-labelledby')), texts(owner.getAttribute('aria-describedby'))]).toEqual(['group', ['Owner'], ['Required']])

    const code = row('code').querySelector('input')!
    expect([row('code').querySelector('xh-field') !== null, code.labels?.[0]?.textContent]).toEqual([true, 'Code'])
    for (const label of panel.querySelectorAll('label'))
      expect(label.htmlFor === '' || document.getElementById(label.htmlFor) !== null).toBe(true)
    await expectNoAxeViolations(panel)
  })
  it('插槽与自定义编辑器里的作者内容不受属性面板样式影响：带同名部件的作者元素保持自己的样式', async () => {
    const tree = [
      '<div data-part="title">t</div><div data-part="heading">h</div><p data-part="empty">e</p>',
      '<div data-part="groups"><div data-part="group" role="group"><div data-part="group-label">g</div><div data-part="group-rows">r</div></div></div>',
      '<div data-part="property" role="group"><div data-part="property-line"><span data-part="property-label" data-required>l</span>',
      '<span data-control="unsupported">u</span></div><p data-part="property-hint">i</p><p data-part="property-error">x</p></div>',
      '<div data-json><textarea>{}</textarea></div>',
      '<div data-part="sides" data-linked><div data-part="sides-fields">s</div></div>',
    ].join('')
    panel = document.createElement('xh-designer-properties')
    panel.editors = { byControl: {
      picker: () => {
        const element = document.createElement('div')
        element.innerHTML = tree
        return { element }
      },
    } }
    panel.targets = [{ kind: 'task', id: 't1', value: {}, descriptors: [{ path: ['owner'], control: { kind: 'picker' }, label: 'Owner' }] }]
    const header = document.createElement('div')
    header.setAttribute('slot', 'header')
    header.innerHTML = tree
    panel.append(header)
    document.body.append(panel)
    await panel.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))

    const custom = panel.querySelector('[data-control="custom"]')!
    const planted = [header, custom.firstElementChild!].flatMap(root => Array.from(root.querySelectorAll<HTMLElement>('[data-part], [data-control], [data-json], textarea')))
    expect(planted).toHaveLength(34)
    for (const element of planted) {
      const style = getComputedStyle(element)
      const parent = getComputedStyle(element.parentElement!)
      const name = element.dataset.part ?? element.dataset.control ?? element.localName
      expect([name, style.display, style.overflow, style.rowGap, style.justifyContent])
        .toEqual([name, element.localName === 'span' ? 'inline' : element.localName === 'textarea' ? 'inline-block' : 'block', element.localName === 'textarea' ? 'auto' : 'visible', 'normal', 'normal'])
      if (element.localName !== 'textarea')
        expect([name, style.color, style.fontSize, style.fontWeight, style.fontFamily]).toEqual([name, parent.color, parent.fontSize, parent.fontWeight, parent.fontFamily])
      if (element.localName === 'p')
        expect([name, style.marginTop]).toEqual([name, style.fontSize])
      expect(getComputedStyle(element, '::before').content).toBe('none')
    }
    const own = panel.querySelector<HTMLElement>('[data-scope="designer-properties"][data-part="title"]')!
    expect(getComputedStyle(own).fontWeight).not.toBe(getComputedStyle(own.parentElement!).fontWeight)
  })
})

describe('属性面板的排版（Chromium）', () => {
  it('窄面板里位置与宽高各占一行、标题在框左边对齐；整行的属性铺满余宽；没报错不留空行，报错只撑开那一行', async () => {
    panel = document.createElement('xh-designer-properties')
    panel.style.cssText = 'display:flex;inline-size:280px'
    const number = (path: string, label: string) => ({ path: [path], control: { kind: 'number' as const, unit: 'mm' }, label })
    panel.targets = [{ kind: 'text', id: 't1', value: { x: 120.5, y: 8, width: 60, height: 12, name: 'Title' }, descriptors: [
      number('x', 'X'),
      number('y', 'Y'),
      number('width', '宽度'),
      number('height', '高度'),
      { path: ['name'], control: { kind: 'text' }, label: '名称' },
      { path: ['bold'], control: { kind: 'boolean' }, label: '加粗' },
      { path: ['italic'], control: { kind: 'boolean' }, label: '倾斜' },
    ] }]
    document.body.append(panel)
    await panel.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
    const row = (path: string): HTMLElement => panel!.querySelector<HTMLElement>(`[data-part="property"][data-path="${path}"]`)!
    const box = (path: string, selector: string): DOMRect => row(path).querySelector(selector)!.getBoundingClientRect()
    const control = (path: string): DOMRect => box(path, '[data-part="control"]:not([data-scope="field"])')
    const label = (path: string): DOMRect => box(path, '[data-scope="field"][data-part="label"]')
    // 并排的两条在同一行，标题在框左边、与框的中线对齐
    for (const [first, second] of [['x', 'y'], ['width', 'height']] as const) {
      expect([Math.round(control(first).top), control(first).right < label(second).left, label(first).right <= control(first).left]).toEqual([Math.round(control(second).top), true, true])
      expect(Math.abs(label(first).top + label(first).height / 2 - control(first).top - control(first).height / 2)).toBeLessThanOrEqual(1)
    }
    // 上下两行的框左边对齐，整行的属性从同一条线起、铺到面板行尾
    expect([Math.round(control('width').left), Math.round(control('name').left)]).toEqual([Math.round(control('x').left), Math.round(control('x').left)])
    expect(Math.round(control('name').right)).toBe(Math.round(control('y').right))
    // 框里的数字看得全
    const input = row('x').querySelector('input')!
    expect(input.scrollWidth).toBeLessThanOrEqual(input.clientWidth)
    // 一行挨一行：行距只有组内的间距
    expect(control('width').top - control('x').bottom).toBeLessThanOrEqual(8)
    const before = control('name').top
    panel.errors = [{ target: { kind: 'text', id: 't1' }, path: ['height'], message: 'Too tall' }]
    await panel.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
    const error = box('height', '[data-scope="field"][data-part="error-text"]')
    expect([error.left >= control('height').left - 1, error.top >= control('height').bottom - 1, control('name').top > before + 8]).toEqual([true, true, true])
  })

  it('标题与作者放在头部的操作排在一行，正在编辑的对象另起一行；头部的左右留白与正文一致', async () => {
    panel = document.createElement('xh-designer-properties')
    panel.style.cssText = 'display:flex;inline-size:280px'
    const action = document.createElement('button')
    action.slot = 'header'
    action.textContent = 'Reset'
    panel.append(action)
    panel.heading = 'Text · t1'
    panel.targets = [{ kind: 'text', id: 't1', value: { name: 'Title' }, descriptors: [{ path: ['name'], control: { kind: 'text' }, label: '名称' }] }]
    document.body.append(panel)
    await panel.updateComplete
    const box = (selector: string): DOMRect => panel!.querySelector(selector)!.getBoundingClientRect()
    const title = box('[data-part="title"]')
    const heading = box('[data-part="heading"]')
    const field = box('[data-part="property"]')
    const reset = action.getBoundingClientRect()
    expect(Math.abs(title.top + title.height / 2 - reset.top - reset.height / 2)).toBeLessThanOrEqual(1)
    expect([title.right <= reset.left, heading.top >= Math.max(title.bottom, reset.bottom) - 1]).toEqual([true, true])
    expect([Math.round(title.left), Math.round(reset.right)]).toEqual([Math.round(field.left), Math.round(field.right)])
  })

  it('窄面板里一条筛选条件占两行：字段与运算符一行，来源、取值与删除一行，都不超出面板', async () => {
    panel = document.createElement('xh-designer-properties')
    panel.style.cssText = 'display:flex;inline-size:340px'
    panel.targets = [{
      kind: 'card',
      id: 'c1',
      value: { filter: { logic: 'and', conditions: [{ field: 'city', operator: 'eq', value: { parameter: 'town' } }] } },
      descriptors: [{ path: ['filter'], control: { kind: 'filter', fields: [{ name: 'city', label: 'City', type: 'string' }], parameters: [{ name: 'town', type: 'string' }] }, label: 'Filter' }],
    }]
    document.body.append(panel)
    await panel.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
    const box = (part: string): DOMRect => panel!.querySelector(`[data-scope="filter-builder"][data-part="${part}"]`)!.getBoundingClientRect()
    const middle = (part: string): number => Math.round(box(part).top + box(part).height / 2)
    const first = middle('condition-field')
    const second = middle('condition-source')
    expect(second).toBeGreaterThan(first)
    expect(Math.abs(middle('condition-operator') - first)).toBeLessThanOrEqual(1)
    for (const part of ['condition-operand', 'condition-delete-trigger'])
      expect(Math.abs(middle(part) - second)).toBeLessThanOrEqual(1)
    expect(box('condition-delete-trigger').right).toBeLessThanOrEqual(panel.getBoundingClientRect().right)
  })
})

describe('属性面板换了对象（Chromium）', () => {
  it('只改了一个属性时，各行的说明与错误部件不被改写：字段不重新接线，多行框不重新量高', async () => {
    panel = document.createElement('xh-designer-properties')
    const target = {
      kind: 'task',
      id: 't1',
      value: { label: '审批', code: 'a1', note: '第一行\n第二行' },
      descriptors: [
        { path: ['label'], control: { kind: 'text' as const }, label: 'Label' },
        { path: ['code'], control: { kind: 'text' as const }, label: 'Code' },
        { path: ['note'], control: { kind: 'text' as const, multiline: true }, label: 'Note' },
      ],
    }
    panel.targets = [target]
    panel.hintOf = descriptor => (descriptor.path[0] === 'code' ? 'Unique in the flow' : undefined)
    document.body.append(panel)
    await panel.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
    const records: MutationRecord[] = []
    const observer = new MutationObserver(list => records.push(...list))
    observer.observe(panel, { subtree: true, attributes: true })
    panel.targets = [{ ...target, value: { ...target.value, label: '审批 2' } }]
    await panel.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
    const writes = [...records, ...observer.takeRecords()]
      .filter(item => (item.target as Element).matches('[data-xh-part="description"], [data-xh-part="error-text"], textarea'))
      .map(item => `${(item.target as Element).closest('[data-path]')!.getAttribute('data-path')} ${(item.target as Element).getAttribute('data-xh-part')} ${item.attributeName}`)
    observer.disconnect()
    expect(writes).toEqual([])
  })
})
