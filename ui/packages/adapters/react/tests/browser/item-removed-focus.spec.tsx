// 菜单族与级联展开着、数据更新把持焦点的条目移走时，焦点得留在浮层里、方向键接着能走。
// 要在真浏览器里验：移除持焦点的节点时浏览器会先派一次失焦，jsdom 不派；焦点掉到页面上也只有真实焦点才看得到。
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { XhCascaderRoot, XhContextMenuRoot, XhMenubarRoot, XhMenuRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const globals = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }

let root: Root | null = null
let host: HTMLElement | null = null

async function inAct(fn: () => void | Promise<void>): Promise<void> {
  const previous = globals.IS_REACT_ACT_ENVIRONMENT
  globals.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  }
  finally {
    globals.IS_REACT_ACT_ENVIRONMENT = previous
  }
}

afterEach(async () => {
  await inAct(() => root?.unmount())
  root = null
  host?.remove()
  host = null
})

interface Node { value: string, label: string, children?: Node[] }

const nodes = (values: readonly string[]): Node[] => values.map(value => ({ value, label: value }))

/** 三层菜单共用的一份数据：三个普通条目，夹一个带子菜单的。 */
function tree(top: readonly string[], sub: readonly string[] = ['s1', 's2', 's3']): Node[] {
  return top.map(value => value === 'more' ? { value, label: value, children: nodes(sub) } : { value, label: value })
}

async function settle(): Promise<void> {
  for (let round = 0; round < 4; round++)
    await inAct(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())))
}

function part(scope: string, name: string): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='${scope}'][data-part='${name}']`)!
}

/** 焦点此刻在哪：条目报它的值，其余报部件名，掉到页面上报 body。 */
function focused(): string {
  const el = document.activeElement as HTMLElement
  // 菜单栏的 content 也带 data-value（所属菜单），按部件名报
  if (el === document.body || el.dataset.part === 'content')
    return el === document.body ? 'body' : 'content'
  return el.dataset.value ?? el.dataset.part ?? el.tagName
}

async function keys(...names: string[]): Promise<void> {
  for (const name of names) {
    await userEvent.keyboard(`{${name}}`)
    await settle()
  }
}

/** 挂一个按数据铺的组件，返回换数据的函数。 */
async function mount(scope: 'menu' | 'context-menu' | 'menubar' | 'cascader', initial: Node[]): Promise<(next: Node[]) => Promise<void>> {
  const views: Record<typeof scope, (data: Node[]) => ReactNode> = {
    'menu': data => <XhMenuRoot label="menu" collection={data} />,
    'context-menu': data => <XhContextMenuRoot collection={data} />,
    'menubar': data => <XhMenubarRoot collection={[{ value: 'file', label: 'file', items: data }]} />,
    'cascader': data => <XhCascaderRoot label="cascader" collection={data} />,
  }
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await inAct(() => root!.render(views[scope](initial)))
  await settle()
  return async (next) => {
    await inAct(() => root!.render(views[scope](next)))
    await settle()
  }
}

describe.each(['menu', 'context-menu', 'menubar'] as const)('%s：展开时持焦点的条目被移走', (scope) => {
  /** 用键盘展开，焦点落在首个条目上。 */
  async function open(top: readonly string[]): Promise<(next: Node[]) => Promise<void>> {
    const update = await mount(scope, tree(top))
    const trigger = part(scope, 'trigger')
    trigger.focus()
    // 右键菜单的键盘入口是菜单键，驱动发不出这颗键，直接派事件
    if (scope === 'context-menu')
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ContextMenu', bubbles: true, cancelable: true }))
    else
      await userEvent.keyboard('{ArrowDown}')
    await settle()
    expect(focused()).toBe(top[0])
    return update
  }

  it('焦点交给首个可停留条目，菜单留着，方向键接着走', async () => {
    const update = await open(['a', 'b', 'c'])
    await keys('ArrowDown')
    expect(focused()).toBe('b')
    await update(tree(['a', 'c']))
    expect(focused()).toBe('a')
    expect(part(scope, 'content').dataset.state).toBe('open')
    await keys('ArrowDown')
    expect(focused()).toBe('c')
  })

  it('移走的就是首个条目：交给它后面那一个', async () => {
    const update = await open(['a', 'b', 'c'])
    await update(tree(['b', 'c']))
    expect(focused()).toBe('b')
    await keys('ArrowDown')
    expect(focused()).toBe('c')
  })

  it('条目全没了：焦点留在菜单里，Escape 仍能收起', async () => {
    const update = await open(['a'])
    await update([])
    expect(focused()).toBe('content')
    await keys('Escape')
    expect(part(scope, 'content').dataset.state).toBe('closed')
  })

  it('带子菜单的条目被移走：子菜单没开、焦点在它身上，焦点交给同层条目', async () => {
    const update = await open(['a', 'more', 'z'])
    await keys('ArrowDown')
    expect(focused()).toBe('more')
    await update(tree(['a', 'z']))
    expect(focused()).toBe('a')
    await keys('ArrowDown')
    expect(focused()).toBe('z')
  })

  it('带子菜单的条目被移走：焦点正在它的子菜单里，焦点回到上一层条目', async () => {
    const update = await open(['a', 'more', 'z'])
    await keys('ArrowDown', 'ArrowRight')
    expect(focused()).toBe('s1')
    await update(tree(['a', 'z']))
    expect(focused()).toBe('a')
    expect(part(scope, 'content').dataset.state).toBe('open')
    await keys('ArrowDown')
    expect(focused()).toBe('z')
  })

  it('子菜单里的条目被移走：焦点留在子菜单里', async () => {
    const update = await open(['a', 'more'])
    await keys('ArrowDown', 'ArrowRight', 'ArrowDown')
    expect(focused()).toBe('s2')
    await update(tree(['a', 'more'], ['s1', 's3']))
    expect(focused()).toBe('s1')
    await keys('ArrowDown')
    expect(focused()).toBe('s3')
  })
})

describe.each(['menu', 'menubar'] as const)('%s：展开时落在末项', (scope) => {
  it('末项带子菜单：菜单搬去浮层落点后锚点仍在它身上', async () => {
    await mount(scope, tree(['a', 'b', 'more']))
    part(scope, 'trigger').focus()
    await keys('ArrowUp')
    expect(focused()).toBe('more')
  })
})

describe('menubar：焦点真的离开时照旧收起', () => {
  it('条目失焦、焦点落到页面上：整条收起', async () => {
    await mount('menubar', tree(['a', 'b']))
    part('menubar', 'trigger').focus()
    await keys('ArrowDown')
    ;(document.activeElement as HTMLElement).blur()
    await settle()
    expect(part('menubar', 'content').dataset.state).toBe('closed')
    expect(focused()).toBe('body')
  })
})

describe('cascader：展开时持焦点的条目被移走', () => {
  async function open(data: Node[]): Promise<(next: Node[]) => Promise<void>> {
    const update = await mount('cascader', data)
    part('cascader', 'trigger').focus()
    await keys('ArrowDown')
    expect(focused()).toBe(data[0]!.value)
    return update
  }

  it('首列：焦点交给本列首个可停留条目，方向键接着走', async () => {
    const update = await open(nodes(['a', 'b', 'c']))
    await keys('ArrowDown')
    await update(nodes(['a', 'c']))
    expect(focused()).toBe('a')
    await keys('ArrowDown')
    expect(focused()).toBe('c')
  })

  it('第二列：焦点留在第二列，这一列不收', async () => {
    const province = (children: readonly string[]): Node[] => [{ value: 'p', label: 'p', children: nodes(children) }, { value: 'q', label: 'q' }]
    const update = await open(province(['p1', 'p2', 'p3']))
    await keys('ArrowRight')
    if (focused() === 'p')
      await keys('ArrowRight')
    expect(focused()).toBe('p1')
    await keys('ArrowDown')
    expect(focused()).toBe('p2')
    await update(province(['p1', 'p3']))
    expect(focused()).toBe('p1')
    await keys('ArrowDown')
    expect(focused()).toBe('p3')
  })

  it('数据清空：焦点留在浮层里，Escape 仍能收起', async () => {
    const update = await open(nodes(['a', 'b']))
    await update([])
    expect(focused()).toBe('content')
    await keys('Escape')
    expect(part('cascader', 'content').dataset.state).toBe('closed')
  })
})
