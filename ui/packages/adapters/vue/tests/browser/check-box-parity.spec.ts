// 勾选方框在七家里各画一遍（复选组、树、树选择、列表框、级联的多选行首，穿梭框与网格列表的行首），
// 长相必须逐档一致：静息透明底 + strong 描边 + inset 圆角，指针落在所在的行上时没勾的方框描边升到
// control-hover，勾上填品牌实心面、描边同色，禁用退到 default 描边 + subtle 淡底。
// 方框画在哪个节点、悬停认哪个宿主，各家结构不同，这里按各自的真实部件写最小标记；判据是计算样式。
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

type State = 'unchecked' | 'checked'

interface Member {
  /** 悬停宿主与方框的标记；{state} / {disabled} 是占位。 */
  html: string
  /** 方框的选择器。 */
  box: string
  /** 悬停宿主的选择器。 */
  host: string
}

function n(scope: string, part: string, tag: string, inner: string, extra = ''): string {
  return `<${tag} data-scope="${scope}" class="xh-scope-${scope}" data-part="${part}"${extra}>${inner}</${tag}>`
}

const MARK = ' data-state="{state}" data-xh-check-mark="{state}" data-xh-check-mark-profile="box"{disabled}'

/** 树形与列表型条目：条目直接包着行首的 item-indicator。 */
function itemRow(scope: string, wrapperPart: string): Member {
  const indicator = n(scope, 'item-indicator', 'span', '', MARK)
  const item = n(scope, 'item', 'div', `${indicator}<span>条目</span>`, '{disabled}')
  return {
    html: n(scope, 'root', 'div', n(scope, wrapperPart, 'div', item)),
    box: `[data-scope='${scope}'][data-part='item-indicator']`,
    host: `[data-scope='${scope}'][data-part='item']`,
  }
}

const MEMBERS: Record<string, Member> = {
  'checkbox-group': {
    html: n('checkbox-group', 'root', 'div', n('checkbox-group', 'item', 'label', `${n('checkbox-group', 'indicator', 'span', '', MARK)}<span>条目</span>`, '{disabled}')),
    box: `[data-scope='checkbox-group'][data-part='indicator']`,
    host: `[data-scope='checkbox-group'][data-part='item']`,
  },
  'tree': itemRow('tree', 'tree'),
  'tree-select': itemRow('tree-select', 'tree'),
  'listbox': itemRow('listbox', 'content'),
  'cascader': itemRow('cascader', 'column'),
  'transfer': {
    html: n('transfer', 'root', 'div', n('transfer', 'source-panel', 'div', n('transfer', 'list', 'div', n('transfer', 'item', 'div', `${n('transfer', 'item-checkbox', 'span', '', MARK)}<span>条目</span>`, '{disabled}')))),
    box: `[data-scope='transfer'][data-part='item-checkbox']`,
    host: `[data-scope='transfer'][data-part='item']`,
  },
  'grid-list': {
    html: n('grid-list', 'root', 'div', n('grid-list', 'row', 'div', `${n('grid-list', 'row-selection-indicator', 'span', '', MARK)}<span>条目</span>`, ' role="row"{disabled}'), ' data-selection-mode="multiple"'),
    box: `[data-scope='grid-list'][data-part='row-selection-indicator']`,
    host: `[data-scope='grid-list'][data-part='row']`,
  },
}

let wrapper: HTMLElement | null = null

afterEach(async () => {
  await userEvent.unhover(document.body)
  wrapper?.remove()
  wrapper = null
})

function mount(name: string, state: State, disabled = false): { box: HTMLElement, host: HTMLElement } {
  const member = MEMBERS[name]!
  wrapper = document.createElement('div')
  // 过渡即时完成：断言的是各态的稳定值，不是过渡中间帧
  wrapper.style.setProperty('--xh-motion-duration-micro', '0ms')
  wrapper.style.padding = '16px'
  wrapper.innerHTML = member.html.replaceAll('{state}', state).replaceAll('{disabled}', disabled ? ' data-disabled' : '')
  document.body.append(wrapper)
  return { box: wrapper.querySelector<HTMLElement>(member.box)!, host: wrapper.querySelector<HTMLElement>(member.host)! }
}

/** 一支颜色令牌在节点上解析出来的计算值。 */
function color(on: HTMLElement, token: string): string {
  const probe = document.createElement('span')
  probe.style.color = `var(${token})`
  on.append(probe)
  const out = getComputedStyle(probe).color
  probe.remove()
  return out
}

function radius(on: HTMLElement, token: string): string {
  const probe = document.createElement('span')
  probe.style.borderRadius = `var(${token})`
  on.append(probe)
  const out = getComputedStyle(probe).borderTopLeftRadius
  probe.remove()
  return out
}

describe.each(Object.keys(MEMBERS))('%s 的勾选方框', (name) => {
  it('静息：透明底、strong 描边、inset 圆角', () => {
    const { box } = mount(name, 'unchecked')
    const style = getComputedStyle(box)
    expect(style.borderTopWidth).toBe('1px')
    expect(style.borderTopColor).toBe(color(box, '--xh-border-strong'))
    expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)')
    expect(style.borderTopLeftRadius).toBe(radius(box, '--xh-shape-inset'))
  })

  it('指针落在所在的行上：没勾的方框描边升到 control-hover', async () => {
    const { box, host } = mount(name, 'unchecked')
    await userEvent.hover(host)
    await expect.poll(() => getComputedStyle(box).borderTopColor).toBe(color(box, '--xh-border-control-hover'))
  })

  it('勾上：品牌实心面，描边与面同色', () => {
    const { box } = mount(name, 'checked')
    const style = getComputedStyle(box)
    expect(style.backgroundColor).toBe(color(box, '--xh-bg-brand'))
    expect(style.borderTopColor).toBe(style.backgroundColor)
  })

  it('禁用：default 描边 + subtle 淡底', () => {
    const { box } = mount(name, 'unchecked', true)
    const style = getComputedStyle(box)
    expect(style.borderTopColor).toBe(color(box, '--xh-border-default'))
    expect(style.backgroundColor).toBe(color(box, '--xh-bg-subtle'))
  })
})
