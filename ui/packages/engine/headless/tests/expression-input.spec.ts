// @vitest-environment jsdom
import type { ExpressionCompletion, ExpressionInputIssue } from '@xihan-ui/core'
import type { ExpressionInputIssueView, ExpressionInputSchema, ExpressionInputTranslations } from '../src/expression-input/index'
import { createRuntimeConfig, createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { createExpressionCheck, createExpressionEngine, createFunctionTable, DEFAULT_FUNCTION_TABLE } from '@xihan-ui/expression'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  applyExpressionCompletion,
  collectExpressionCompletions,
  connectExpressionInput,
  expressionInputMachine,
  expressionLineColumn,
  expressionSegments,
  expressionSignature,
  expressionWordAt,
} from '../src/expression-input/index'
import { EXPRESSION_INPUT_EN_US } from '../src/locale/en-US'
import { zhCN } from '../src/locale/zh-CN'

type Props = ExpressionInputSchema['props']
type Dict = Record<string, unknown>

const ZH = zhCN.translations['expression-input'] as ExpressionInputTranslations

const VARIABLES: readonly ExpressionCompletion[] = [
  { label: 'amount', kind: 'variable', detail: 'number' },
  { label: 'applicant', kind: 'variable' },
  { label: '$row', kind: 'variable' },
]

function makeService(initial: Props = {}) {
  const props: Props = { ...initial }
  const runtime = createVanillaRuntime()
  const service = createService(expressionInputMachine, { props: () => ({ ...props }), runtime })
  runtime.start()
  return {
    service,
    setProps: (next: Props) => Object.assign(props, next),
    api: () => connectExpressionInput(service, normalizeProps),
    value: () => service.context.get('value'),
  }
}

function keyEvent(key: string, mods: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>> = {}, code?: string) {
  return { key, code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods, preventDefault: vi.fn(), currentTarget: null as unknown }
}

/** 模拟一次输入：值与光标一起交给 onInput。 */
function type(api: ReturnType<typeof connectExpressionInput>, value: string, caret = value.length): void {
  const props = api.getInputProps() as Dict
  ;(props.onInput as (e: unknown) => void)({ target: { value, selectionStart: caret } })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('expressionWordAt', () => {
  it('从光标往回取名字字符，首字符不是数字', () => {
    expect(expressionWordAt('amount + ta', 11)).toEqual({ word: 'ta', start: 9, member: null })
    expect(expressionWordAt('SUM($total', 10)).toEqual({ word: '$total', start: 4, member: null })
    expect(expressionWordAt('a + ', 4)).toEqual({ word: '', start: 4, member: null })
    expect(expressionWordAt('a + 12', 6)).toBeNull()
    expect(expressionWordAt('x1y', 2)).toEqual({ word: 'x1', start: 0, member: null })
  })

  it('前面紧挨着点时带上点之前的路径；点之前不是名字时为 null', () => {
    expect(expressionWordAt('$row.am', 7)).toEqual({ word: 'am', start: 5, member: '$row' })
    expect(expressionWordAt('a.b.c', 5)).toEqual({ word: 'c', start: 4, member: 'a.b' })
    expect(expressionWordAt('$row.', 5)).toEqual({ word: '', start: 5, member: '$row' })
    expect(expressionWordAt('(1).x', 5)).toEqual({ word: 'x', start: 4, member: null })
  })

  it('光标在字符串或数字里时为 null；闭合的字符串之后照常取词', () => {
    expect(expressionWordAt('\'abc', 3)).toBeNull()
    expect(expressionWordAt('"a b" + c', 3)).toBeNull()
    expect(expressionWordAt('"a b" + c', 9)).toEqual({ word: 'c', start: 8, member: null })
    expect(expressionWordAt('1.5', 2)).toBeNull()
    expect(expressionWordAt('12ab', 4)).toBeNull()
  })
})

describe('expressionSignature', () => {
  it('可选参数套方括号，可重复的最后一个参数接省略号，没有参数名的按序号显示', () => {
    expect(expressionSignature(DEFAULT_FUNCTION_TABLE.lookup('IF')!, ZH)).toBe('IF(条件, 真值[, 假值])')
    expect(expressionSignature(DEFAULT_FUNCTION_TABLE.lookup('SUM')!, ZH)).toBe('SUM(值…)')
    expect(expressionSignature(DEFAULT_FUNCTION_TABLE.lookup('NOW')!, ZH)).toBe('NOW()')
    expect(expressionSignature(DEFAULT_FUNCTION_TABLE.lookup('ROUND')!, EXPRESSION_INPUT_EN_US)).toBe('ROUND(number[, digits])')
    expect(expressionSignature({ name: 'PICK', minArgs: 1, maxArgs: 2, params: [] }, ZH)).toBe('PICK(参数 1[, 参数 2])')
  })
})

describe('collectExpressionCompletions', () => {
  const base = { functions: DEFAULT_FUNCTION_TABLE, translations: ZH }

  it('宿主条目在前、函数在后，按词前缀过滤且不区分大小写', () => {
    const items = collectExpressionCompletions({ ...base, source: 'a', caret: 1, word: { word: 'a', start: 0, member: null }, completions: VARIABLES })
    expect(items.map(item => item.label)).toEqual(['amount', 'applicant', 'ABS', 'AVG'])
    const fn = items.find(item => item.label === 'AVG')!
    expect(fn).toMatchObject({ kind: 'function', detail: 'AVG(值…)', description: '平均值', insert: 'AVG()', caretOffset: 4 })
    expect(items[0]).toMatchObject({ key: 'variable:amount', detail: 'number', insert: 'amount', caretOffset: 6 })
  })

  it('成员访问只列宿主来源；函数形式的来源拿到查询，由宿主自己过滤', () => {
    const source = vi.fn(() => [{ label: 'price', kind: 'variable' as const }])
    const items = collectExpressionCompletions({ ...base, source: '$row.pr', caret: 7, word: { word: 'pr', start: 5, member: '$row' }, completions: source })
    expect(source).toHaveBeenCalledWith({ source: '$row.pr', caret: 7, word: 'pr', member: '$row' })
    expect(items.map(item => item.label)).toEqual(['price'])
    expect(collectExpressionCompletions({ ...base, source: '$row.', caret: 5, word: { word: '', start: 5, member: '$row' }, completions: VARIABLES })).toEqual([])
  })

  it('空函数表不补函数；同 key 只留一条', () => {
    const items = collectExpressionCompletions({
      functions: createFunctionTable({ builtins: 'none' }),
      translations: ZH,
      source: '',
      caret: 0,
      word: { word: '', start: 0, member: null },
      completions: [...VARIABLES, { label: 'amount', kind: 'variable' }],
    })
    expect(items.map(item => item.key)).toEqual(['variable:amount', 'variable:applicant', 'variable:$row'])
  })
})

describe('applyExpressionCompletion', () => {
  const fn = collectExpressionCompletions({ functions: DEFAULT_FUNCTION_TABLE, translations: ZH, source: 'ro', caret: 2, word: { word: 'ro', start: 0, member: null }, completions: undefined })[0]!

  it('函数插入 NAME() 且光标落在括号里；后面已经跟着括号时只换名字', () => {
    expect(fn.label).toBe('ROUND')
    expect(applyExpressionCompletion('1 + ro', { word: 'ro', start: 4, member: null }, 6, fn)).toEqual({ value: '1 + ROUND()', caret: 10 })
    expect(applyExpressionCompletion('ro(x)', { word: 'ro', start: 0, member: null }, 2, fn)).toEqual({ value: 'ROUND(x)', caret: 6 })
  })

  it('变量插入名字，光标落在名字之后，后文不动', () => {
    const item = collectExpressionCompletions({ functions: createFunctionTable({ builtins: 'none' }), translations: ZH, source: 'am * 2', caret: 2, word: { word: 'am', start: 0, member: null }, completions: VARIABLES })[0]!
    expect(applyExpressionCompletion('am * 2', { word: 'am', start: 0, member: null }, 2, item)).toEqual({ value: 'amount * 2', caret: 6 })
  })
})

describe('问题的位置与分段', () => {
  const view = (issue: ExpressionInputIssue, index = 0): ExpressionInputIssueView => ({ index, issue, line: null, column: 1, message: '', text: '' })

  it('行列从 1 起，按换行算行', () => {
    expect(expressionLineColumn('abc', 2)).toEqual({ line: 1, column: 3 })
    expect(expressionLineColumn('a\nbc', 3)).toEqual({ line: 2, column: 2 })
  })

  it('问题区间单独成段；空区间向前或向后占一个字符；重叠部分归前一段', () => {
    expect(expressionSegments('a + bb', [view({ start: 4, end: 6 })])).toEqual([
      { text: 'a + ', start: 0, end: 4, issue: null, severity: null },
      { text: 'bb', start: 4, end: 6, issue: 0, severity: 'error' },
    ])
    expect(expressionSegments('a +', [view({ start: 3, end: 3 })]).map(s => [s.text, s.issue])).toEqual([['a ', null], ['+', 0]])
    expect(expressionSegments('abcd', [view({ start: 0, end: 3, severity: 'warning' }), view({ start: 2, end: 4 }, 1)]).map(s => [s.text, s.issue, s.severity])).toEqual([
      ['abc', 0, 'warning'],
      ['d', 1, 'error'],
    ])
    expect(expressionSegments('', [view({ start: 0, end: 0 })])).toEqual([{ text: '', start: 0, end: 0, issue: null, severity: null }])
  })
})

describe('expression-input 状态机：补全', () => {
  it('输入名字字符且有匹配才打开，高亮首条；输入非名字字符收起', () => {
    const { api } = makeService({ completions: VARIABLES })
    type(api(), 'am')
    expect(api().open).toBe(true)
    expect(api().items.map(item => item.label)).toEqual(['amount'])
    expect(api().highlightedKey).toBe('variable:amount')
    type(api(), 'am ')
    expect(api().open).toBe(false)
    type(api(), 'zzz')
    expect(api().open).toBe(false)
  })

  it('按 Ctrl+Space 主动打开：光标前没有名字也列出全部，没有匹配时开着显示空态', () => {
    const { api } = makeService({ completions: VARIABLES, functions: createFunctionTable({ builtins: 'none' }) })
    const event = keyEvent(' ', { ctrlKey: true }, 'Space')
    event.currentTarget = { value: '', selectionStart: 0 }
    ;((api().getInputProps() as Dict).onKeyDown as (e: unknown) => void)(event)
    expect(event.preventDefault).toHaveBeenCalled()
    expect(api().open).toBe(true)
    expect(api().items).toHaveLength(3)
    type(api(), 'q')
    expect(api().open).toBe(true)
    expect(api().empty).toBe(true)
    expect(api().emptyText).toBe('No matches')
  })

  it('方向键移高亮并回绕，Enter 接受：函数插入 NAME()，光标落在括号里', () => {
    const select = vi.fn()
    const { api, service } = makeService({ onCompletionSelect: select })
    type(api(), 'TO')
    expect(api().items.map(item => item.label)).toEqual(['TODAY', 'TO_DATE', 'TO_NUMBER'])
    const keydown = (api().getInputProps() as Dict).onKeyDown as (e: unknown) => void
    keydown(keyEvent('ArrowDown'))
    expect(api().highlightedKey).toBe('fn:TO_DATE')
    keydown(keyEvent('ArrowUp'))
    keydown(keyEvent('ArrowUp'))
    expect(api().highlightedKey).toBe('fn:TO_NUMBER')
    const enter = keyEvent('Enter')
    ;((api().getInputProps() as Dict).onKeyDown as (e: unknown) => void)(enter)
    expect(enter.preventDefault).toHaveBeenCalled()
    expect(api().value).toBe('TO_NUMBER()')
    expect(service.context.get('caret')).toBe(10)
    expect(api().open).toBe(false)
    expect(select).toHaveBeenCalledWith({ completion: expect.objectContaining({ key: 'fn:TO_NUMBER' }) })
  })

  it('收起时 Enter 不接管；Escape 只拦冒泡；接着输入名字字符会再打开', () => {
    const { api } = makeService({ completions: VARIABLES })
    const enter = keyEvent('Enter')
    ;((api().getInputProps() as Dict).onKeyDown as (e: unknown) => void)(enter)
    expect(enter.preventDefault).not.toHaveBeenCalled()
    type(api(), 'ap')
    expect(api().open).toBe(true)
    api().close()
    expect(api().open).toBe(false)
    type(api(), 'app')
    expect(api().open).toBe(true)
  })

  it('成员访问的点之后列宿主给的成员', () => {
    const completions = vi.fn(({ member }: { member: string | null }) => (member === '$row' ? [{ label: 'price', kind: 'variable' as const }] : []))
    const { api } = makeService({ completions })
    type(api(), '$row.')
    expect(api().open).toBe(true)
    expect(api().items.map(item => item.label)).toEqual(['price'])
  })

  it('禁用与只读时不打开、不插入', () => {
    const { api } = makeService({ completions: VARIABLES, readOnly: true })
    type(api(), 'am')
    expect(api().open).toBe(false)
    api().insert('x')
    expect(api().value).toBe('')
  })

  it('insert 在选区处插入，替换选区，补全收起', () => {
    const { api, service } = makeService({ defaultValue: 'a + b' })
    const input = document.createElement('input')
    input.value = 'a + b'
    document.body.append(input)
    input.setSelectionRange(2, 3)
    service.refs.set('getInputEl', () => input)
    api().insert('*')
    expect(api().value).toBe('a * b')
    expect(service.context.get('caret')).toBe(3)
    input.remove()
  })

  it('输入法组合中不取词；落定后按落定的值重取', () => {
    const { api } = makeService({ completions: VARIABLES })
    const props = api().getInputProps() as Dict
    ;(props.onCompositionStart as () => void)()
    type(api(), 'am')
    expect(api().open).toBe(false)
    ;((api().getInputProps() as Dict).onCompositionEnd as (e: unknown) => void)({ currentTarget: { value: 'am', selectionStart: 2 } })
    expect(api().open).toBe(true)
  })
})

describe('expression-input 状态机：检查', () => {
  const engine = createExpressionEngine()

  it('值变化后去抖检查，结果变了才通知；值为空时清空问题', () => {
    vi.useFakeTimers()
    const changes = vi.fn()
    const { api } = makeService({ check: createExpressionCheck(engine, { identifiers: ['price'] }), onIssuesChange: changes, checkDelay: 100 })
    vi.runAllTimers()
    type(api(), 'price + amont')
    expect(api().issues).toEqual([])
    vi.advanceTimersByTime(99)
    expect(changes).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(api().issues.map(issue => issue.message)).toEqual(['Unknown name amont'])
    expect(api().issues[0]!.text).toBe('Column 9: Unknown name amont')
    expect(api().invalid).toBe(true)
    expect(changes).toHaveBeenCalledTimes(1)
    type(api(), 'price + amont ')
    vi.advanceTimersByTime(100)
    expect(changes).toHaveBeenCalledTimes(1)
    type(api(), '')
    vi.advanceTimersByTime(100)
    expect(api().issues).toEqual([])
    expect(api().invalid).toBe(false)
  })

  it('失焦立即检查；高亮层只在源码与检查结果对得上时画问题段', () => {
    vi.useFakeTimers()
    const { api } = makeService({ check: createExpressionCheck(engine, { identifiers: [] }), translations: ZH })
    vi.runAllTimers()
    type(api(), 'ab')
    ;((api().getInputProps() as Dict).onBlur as (e: unknown) => void)({ currentTarget: document.createElement('input'), relatedTarget: null })
    expect(api().issues.map(issue => issue.text)).toEqual(['第 1 列：未知的名字 ab'])
    expect(api().segments.map(segment => segment.issue)).toEqual([0])
    type(api(), 'abc')
    expect(api().issues).toHaveLength(1)
    expect(api().segments.map(segment => segment.issue)).toEqual([null])
  })

  it('多行宿主的位置带行号；作者渲染了问题列表且有问题时进描述链', () => {
    vi.useFakeTimers()
    const { api, setProps } = makeService({ check: createExpressionCheck(engine, { identifiers: ['a'] }), multiline: true, translations: ZH })
    vi.runAllTimers()
    type(api(), 'a +\nzz')
    vi.runAllTimers()
    expect(api().issues[0]!.text).toBe('第 2 行第 1 列：未知的名字 zz')
    expect((api().getInputProps({ as: 'textarea' }) as Dict)['aria-describedby']).toBeUndefined()
    setProps({ issuesRendered: true })
    expect((api().getInputProps({ as: 'textarea' }) as Dict)['aria-describedby']).toBe((api().getIssuesProps() as Dict).id)
  })

  it('warning 不让输入框无效；作者给的 invalid 与 error 取或', () => {
    vi.useFakeTimers()
    const { api, setProps } = makeService({ check: () => [{ start: 0, end: 1, message: '留意', severity: 'warning' }] })
    vi.runAllTimers()
    type(api(), 'a')
    vi.runAllTimers()
    expect(api().issues).toHaveLength(1)
    expect(api().invalid).toBe(false)
    setProps({ invalid: true })
    expect(api().invalid).toBe(true)
  })
})

describe('expression-input connect：角色', () => {
  it('单行写 combobox 与 aria-expanded，多行保持 textbox 并不写 aria-expanded', () => {
    const { api } = makeService()
    const single = api().getInputProps() as Dict
    expect([single.role, single['aria-expanded'], single['aria-autocomplete'], single.type]).toEqual(['combobox', 'false', 'list', 'text'])
    const multi = api().getInputProps({ as: 'textarea' }) as Dict
    expect([multi.role, multi['aria-expanded'], multi['aria-autocomplete'], multi.type]).toEqual([undefined, undefined, 'list', undefined])
    expect(multi['aria-controls']).toBe((api().getContentProps() as Dict).id)
  })

  it('打开时 aria-activedescendant 指向高亮条目的 id', () => {
    const { api } = makeService({ completions: VARIABLES })
    type(api(), 'app')
    const item = api().items[0]!
    expect((api().getInputProps() as Dict)['aria-activedescendant']).toBe((api().getItemProps({ item }) as Dict).id)
  })
})

describe('expressionInputMachine 关闭原因', () => {
  // 收起意图带上这一次是怎么关的：只有用户的关闭手势有原因，随正文算出来的收起记 programmatic
  const reasons = (fn: ReturnType<typeof vi.fn>) =>
    fn.mock.calls.map(c => c[0] as { open: boolean, reason?: string }).filter(d => !d.open).map(d => d.reason)
  const keydown = (api: ReturnType<typeof connectExpressionInput>, event: unknown) =>
    ((api.getInputProps() as Dict).onKeyDown as (e: unknown) => void)(event)
  const blur = (api: ReturnType<typeof connectExpressionInput>) =>
    ((api.getInputProps() as Dict).onBlur as (e: unknown) => void)({ currentTarget: document.createElement('input'), relatedTarget: null })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('失焦报 interact-outside，Tab 与 Shift+Tab 报 tab，没有高亮的补全时 Enter 报 close-trigger', () => {
    const onOpenChange = vi.fn()
    const { api, service } = makeService({ completions: VARIABLES, onOpenChange })
    type(api(), 'am')
    expect(api().open).toBe(true)
    blur(api())
    type(api(), 'ap')
    keydown(api(), keyEvent('Tab', { shiftKey: true }))
    expect(api().open).toBe(false)
    // 没有匹配也主动打开：列表是空的，没有高亮
    type(api(), 'zz')
    service.send({ type: 'OPEN.FORCE' })
    expect(api().open).toBe(true)
    expect(api().highlightedKey).toBeNull()
    keydown(api(), keyEvent('Enter'))
    service.send({ type: 'OPEN.FORCE' })
    keydown(api(), keyEvent('Tab'))
    expect(api().open).toBe(false)
    expect(reasons(onOpenChange)).toEqual(['interact-outside', 'tab', 'close-trigger', 'tab'])
  })

  it('接受补全报 selection；打了空格与 close() 报 programmatic，展开不带原因', () => {
    const onOpenChange = vi.fn()
    const { api } = makeService({ completions: VARIABLES, onOpenChange })
    type(api(), 'am')
    keydown(api(), keyEvent('Enter'))
    expect(api().value).toBe('amount')
    type(api(), 'amount + ap')
    type(api(), 'amount + ap ')
    type(api(), 'amount + ap')
    api().close()
    expect(api().open).toBe(false)
    expect(reasons(onOpenChange)).toEqual(['selection', 'programmatic', 'programmatic'])
    expect(onOpenChange.mock.calls.map(c => c[0]).filter(d => d.open).every(d => d.reason === undefined)).toBe(true)
  })

  it('消解层：点在列表外报 interact-outside，Escape 报 esc', async () => {
    const onOpenChange = vi.fn()
    const { api, service } = makeService({ completions: VARIABLES, onOpenChange })
    const input = document.createElement('input')
    const content = document.createElement('div')
    document.body.append(input, content)
    const config = createRuntimeConfig()
    service.refs.set('config', config)
    service.refs.set('registerLayer', () => config.layerRegistry.register({
      kind: 'popover',
      node: () => content,
      branches: () => [input],
      isModal: () => false,
      surfaces: () => [],
    }))
    const settle = () => new Promise(resolve => setTimeout(resolve, 0))

    type(api(), 'am')
    await settle()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(api().open).toBe(false)
    type(api(), 'ap')
    await settle()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(api().open).toBe(false)
    expect(reasons(onOpenChange)).toEqual(['interact-outside', 'esc'])
  })
})

describe('expression-input 补全在鼠标停着时的高亮', () => {
  // 键盘把列表滚走后，浏览器会替停着的鼠标补发指针事件，坐标还是鼠标上一次的位置
  it('鼠标没动的移动事件不改高亮，真的划过才跟过去', () => {
    const { api } = makeService({ completions: VARIABLES })
    type(api(), 'a')
    const [first, second] = api().items
    const mouseTo = (x: number): void => {
      const event = new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: x, clientY: 20 })
      const el = document.body.appendChild(document.createElement('div'))
      el.addEventListener('pointermove', (api().getItemProps({ item: second! }) as Dict).onPointerMove as EventListener)
      el.dispatchEvent(event)
      el.remove()
    }
    mouseTo(100)
    expect(api().highlightedKey).toBe(second!.key)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    ;(api().getInputProps() as Dict & { onKeyDown: (event: unknown) => void }).onKeyDown(keyEvent('ArrowUp'))
    expect(api().highlightedKey).toBe(first!.key)
    mouseTo(100)
    expect(api().highlightedKey).toBe(first!.key)
    mouseTo(101)
    expect(api().highlightedKey).toBe(second!.key)
  })
})

describe('expression-input 换名字后补全滚回第一条', () => {
  /** 带一面真的补全列表的机器；jsdom 不做布局，滚动位置只看有没有被写回 0。 */
  function makeScrolled() {
    const made = makeService({ completions: VARIABLES })
    const floating = document.createElement('div')
    const content = document.createElement('div')
    const { 'data-scope': scope, 'data-part': part } = made.api().getContentProps() as Dict
    content.setAttribute('data-scope', String(scope))
    content.setAttribute('data-part', String(part))
    floating.append(content)
    made.service.refs.set('getFloatingEl', () => floating)
    return { ...made, content, settle: () => new Promise(resolve => setTimeout(resolve, 0)) }
  }

  it('接着打字、再删掉一个字，都滚回开头', async () => {
    const { api, content, settle } = makeScrolled()
    type(api(), 'a')
    await settle()
    content.scrollTop = 120
    type(api(), 'am')
    await settle()
    expect(content.scrollTop).toBe(0)
    content.scrollTop = 120
    type(api(), 'a')
    await settle()
    expect(content.scrollTop).toBe(0)
  })

  it('方向键换高亮时名字没变，不动用户滚到的位置', async () => {
    const { api, content, settle } = makeScrolled()
    type(api(), 'a')
    await settle()
    content.scrollTop = 120
    ;(api().getInputProps() as Dict & { onKeyDown: (event: unknown) => void }).onKeyDown(keyEvent('ArrowDown'))
    await settle()
    expect(content.scrollTop).toBe(120)
  })
})

describe('expression-input 受控值', () => {
  /** 宿主晚一拍才写回的受控值；accept 决定写回什么，缺省原样收下。 */
  function makeControlled(accept: (next: string, current: string) => string = next => next) {
    let current = ''
    const made = makeService({
      completions: VARIABLES,
      value: current,
      onValueChange: ({ value }) => {
        void Promise.resolve().then(() => {
          current = accept(value, current)
          made.setProps({ value: current })
        })
      },
    })
    return { ...made, settle: () => new Promise(resolve => setTimeout(resolve, 0)) }
  }

  it('宿主写回后按新值弹出补全，接着打字跟着筛，没有匹配就收起', async () => {
    const { api, settle } = makeControlled()
    type(api(), 'a')
    await settle()
    expect(api().open).toBe(true)
    expect(api().items.map(item => item.label)).toEqual(expect.arrayContaining(['amount', 'applicant']))
    type(api(), 'am')
    await settle()
    expect(api().items.map(item => item.label)).toEqual(['amount'])
    expect(api().highlightedKey).toBe('variable:amount')
    type(api(), 'amx')
    await settle()
    expect(api().open).toBe(false)
  })

  it('宿主没收下这次输入：按它留下的值取名字', async () => {
    const { api, settle } = makeControlled((next, current) => next.length > 2 ? current : next)
    type(api(), 'am')
    await settle()
    type(api(), 'amx')
    await settle()
    expect(api().value).toBe('am')
    expect(api().open).toBe(true)
    expect(api().items.map(item => item.label)).toEqual(['amount'])
  })

  it('等写回的途中又禁用：不弹补全', async () => {
    const { api, setProps, settle } = makeControlled()
    type(api(), 'a')
    setProps({ disabled: true })
    await settle()
    expect(api().open).toBe(false)
  })
})
