import type { DiffViewSchema } from '../src/diff-view'
import { createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { describe, expect, it } from 'vitest'
// 直接从组件目录导入，不经包主入口
import { computeTextDiff, connectDiffView, diffStats, diffViewMachine, diffViewSides, parseUnifiedPatch } from '../src/diff-view'

type Props = DiffViewSchema['props']
type Dict = Record<string, unknown>

function makeDiffView(initial: Props = {}) {
  return makeDiffViewService(initial).api()
}

/** 起一台机器并保留句柄：按压通道的用例要在同一台机器上反复取 api。 */
function makeDiffViewService(initial: Props = {}) {
  const runtime = createVanillaRuntime()
  const props = runtime.signal<Props>(initial)
  const service = createService(diffViewMachine, { props: () => props.get(), runtime })
  runtime.start()
  return {
    api: () => connectDiffView(service, normalizeProps),
    setProps: (next: Props) => props.set({ ...props.get(), ...next }),
    stop: () => runtime.stop(),
  }
}

/** 按压事件桩：只有 key 与 repeat / isComposing 参与判定。 */
const key = (name: string): KeyboardEvent => ({ key: name, repeat: false, isComposing: false, keyCode: 0 } as KeyboardEvent)
const fire = (props: Dict, name: string, event: unknown): void => (props[name] as (e: unknown) => void)(event)

describe('diffViewSides', () => {
  it('unified 只投影旧侧，split 稳定投影旧侧再新侧', () => {
    expect(diffViewSides('unified')).toEqual(['old'])
    expect(diffViewSides('split')).toEqual(['old', 'new'])
  })

  it('每次调用返回独立数组，消费方改动一份不会污染下一次投影', () => {
    expect(diffViewSides('split')).not.toBe(diffViewSides('split'))
  })
})

describe('computeTextDiff', () => {
  it('一行改一处：删一行、增一行，两侧行号各自推进', () => {
    const model = computeTextDiff('a\nb\nc', 'a\nB\nc')
    const lines = model.hunks.flatMap(h => h.lines)
    expect(lines.map(l => `${l.change}:${l.text}`)).toEqual([
      'context:a',
      'removed:b',
      'added:B',
      'context:c',
    ])
    expect(lines[1]!.oldNumber).toBe(2)
    expect(lines[1]!.newNumber).toBeUndefined()
    expect(lines[2]!.newNumber).toBe(2)
    expect(lines[2]!.oldNumber).toBeUndefined()
  })

  it('两份一模一样时一个 hunk 都不出', () => {
    expect(computeTextDiff('a\nb', 'a\nb').hunks).toEqual([])
  })

  it('离变更超过上下文行数的那些行整段丢掉', () => {
    const before = Array.from({ length: 20 }, (_, i) => `line ${i}`).join('\n')
    const after = before.replace('line 10', 'LINE 10')
    const model = computeTextDiff(before, after, { contextLines: 2 })
    const lines = model.hunks.flatMap(h => h.lines)
    // 变更两行 + 两侧各 2 行上下文
    expect(lines).toHaveLength(6)
    expect(lines[0]!.text).toBe('line 8')
    expect(lines.at(-1)!.text).toBe('line 12')
  })

  it('远隔两处的变更切成两个 hunk', () => {
    const before = Array.from({ length: 30 }, (_, i) => `line ${i}`).join('\n')
    const after = before.replace('line 2', 'X').replace('line 27', 'Y')
    expect(computeTextDiff(before, after, { contextLines: 2 }).hunks).toHaveLength(2)
  })

  it('超过上限即截断并标出来，还要带上砍掉了多少行：AI 会吐超大文件', () => {
    const big = Array.from({ length: 40 }, (_, i) => `l${i}`).join('\n')
    const model = computeTextDiff(big, `${big}\nmore`, { maxLines: 10 })
    expect(model.truncated).toBe(true)
    // 旧的 40 行砍到 10 行、新的 41 行砍到 10 行
    expect(model.truncatedLines).toBe(61)
    expect(computeTextDiff('a', 'b').truncated).toBeUndefined()
  })

  it('两侧各自都没超上限就是一行没掉，不报截断', () => {
    // 上限按两侧分别计。按两侧行数之和判的话这里会报「截断了」却一行也没砍，
    // 界面上就多出一条说「省略了 0 行」的提示
    const model = computeTextDiff('a\nb\nc', 'a\nB\nc', { maxLines: 4 })
    expect(model.truncated).toBeUndefined()
    expect(model.truncatedLines).toBeUndefined()
    expect(model.hunks.flatMap(h => h.lines)).toHaveLength(4)
  })

  it('增删统计只数变更行', () => {
    expect(diffStats(computeTextDiff('a\nb', 'a\nB\nc'))).toEqual({ added: 2, removed: 1 })
  })
})

describe('parseUnifiedPatch', () => {
  const patch = [
    'diff --git a/src/a.ts b/src/a.ts',
    '--- a/src/a.ts',
    '+++ b/src/a.ts',
    '@@ -1,3 +1,4 @@',
    ' const a = 1',
    '-const b = 2',
    '+const b = 3',
    '+const c = 4',
    ' export { a }',
  ].join('\n')

  it('解析出文件名、hunk 头与逐行变更', () => {
    const [model] = parseUnifiedPatch(patch)
    expect(model!.oldPath).toBe('a/src/a.ts')
    expect(model!.newPath).toBe('b/src/a.ts')
    expect(model!.hunks).toHaveLength(1)
    expect(model!.hunks[0]!.lines.map(l => l.change)).toEqual([
      'context',
      'removed',
      'added',
      'added',
      'context',
    ])
  })

  it('行号按各自的一侧推进', () => {
    const lines = parseUnifiedPatch(patch)[0]!.hunks[0]!.lines
    expect(lines[0]!.oldNumber).toBe(1)
    expect(lines[0]!.newNumber).toBe(1)
    expect(lines[1]!.oldNumber).toBe(2)
    expect(lines[3]!.newNumber).toBe(3)
    expect(lines[4]!.oldNumber).toBe(3)
    expect(lines[4]!.newNumber).toBe(4)
  })

  it('一律不填着色：这里拿不到完整文件，跨行的记号切不准', () => {
    // 宁可不着色也不错着色，与代码视图「未闭合默认不着色」是同一条取舍
    const lines = parseUnifiedPatch(patch)[0]!.hunks[0]!.lines
    expect(lines.every(l => l.tokens === undefined)).toBe(true)
  })

  it('一份补丁里的多个文件各成一份模型', () => {
    const two = `${patch}\ndiff --git a/src/b.ts b/src/b.ts\n--- a/src/b.ts\n+++ b/src/b.ts\n@@ -1 +1 @@\n-x\n+y`
    expect(parseUnifiedPatch(two)).toHaveLength(2)
  })

  it('没有 diff 头的多文件补丁：遇到下一个文件的路径行就另起一份模型', () => {
    const models = parseUnifiedPatch([
      '--- a/1.ts',
      '+++ b/1.ts',
      '@@ -1 +1 @@',
      '-a',
      '+b',
      '--- a/2.ts',
      '+++ b/2.ts',
      '@@ -1 +1 @@',
      '-c',
      '+d',
      '@@ -9 +9 @@',
      '-e',
      '+f',
      '',
    ].join('\n'))
    expect(models.map(m => [m.oldPath, m.newPath, m.hunks.length])).toEqual([
      ['a/1.ts', 'b/1.ts', 1],
      ['a/2.ts', 'b/2.ts', 2],
    ])
    expect(models[0]!.hunks[0]!.lines.map(l => `${l.change}:${l.text}`)).toEqual(['removed:a', 'added:b'])
  })

  it('路径行里制表符后面的时间戳不进路径，路径里的空格保留', () => {
    const [model] = parseUnifiedPatch([
      '--- a/my notes.ts\t2026-01-02 03:04:05.000000000 +0800',
      '+++ b/my notes.ts\t2026-01-02 03:04:06.000000000 +0800',
      '@@ -1 +1 @@',
      '-a',
      '+b',
    ].join('\n'))
    expect([model!.oldPath, model!.newPath]).toEqual(['a/my notes.ts', 'b/my notes.ts'])
  })

  it('「没有行尾换行」那一行不是内容行', () => {
    const withMarker = `${patch}\n\\ No newline at end of file`
    const lines = parseUnifiedPatch(withMarker)[0]!.hunks[0]!.lines
    expect(lines.every(l => !l.text.startsWith('No newline'))).toBe(true)
  })

  it('hunk 头声明的行数取够了就收：git diff 输出末尾的换行不多出一行空的上下文', () => {
    const lines = parseUnifiedPatch(`${patch}\n`)[0]!.hunks[0]!.lines
    expect(lines).toHaveLength(5)
    // 去掉行尾空格的空上下文行照旧认
    const blank = parseUnifiedPatch('@@ -1,3 +1,3 @@\n a\n\n-b\n+c\n')[0]!.hunks[0]!.lines
    expect(blank.map(l => `${l.change}:${l.text}`)).toEqual(['context:a', 'context:', 'removed:b', 'added:c'])
  })

  it('hunk 里以 -- 或 ++ 开头的内容行不当成路径：路径不变，后面的行也不丢', () => {
    // SQL / Lua 的注释被删、自增语句被加，在补丁里就是 `--- ` 与 `+++ ` 开头
    const [model, ...rest] = parseUnifiedPatch([
      'diff --git a/q.sql b/q.sql',
      '--- a/q.sql',
      '+++ b/q.sql',
      '@@ -1,3 +1,3 @@',
      ' select 1',
      '--- old note',
      '+++ counter',
      ' select 2',
      '',
    ].join('\n'))
    expect(rest).toEqual([])
    expect([model!.oldPath, model!.newPath]).toEqual(['a/q.sql', 'b/q.sql'])
    expect(model!.hunks).toHaveLength(1)
    expect(model!.hunks[0]!.lines.map(l => `${l.change}:${l.text}`)).toEqual([
      'context:select 1',
      'removed:-- old note',
      'added:++ counter',
      'context:select 2',
    ])
  })

  it('hunk 的末行就是这种内容行时，下一个文件照常另起', () => {
    const models = parseUnifiedPatch([
      'diff --git a/a.lua b/a.lua',
      '--- a/a.lua',
      '+++ b/a.lua',
      '@@ -1,2 +1 @@',
      ' x = 1',
      '--- gone',
      'diff --git a/b.lua b/b.lua',
      '--- a/b.lua',
      '+++ b/b.lua',
      '@@ -1 +1 @@',
      '-y',
      '+z',
    ].join('\n'))
    expect(models.map(m => [m.oldPath, m.newPath])).toEqual([['a/a.lua', 'b/a.lua'], ['a/b.lua', 'b/b.lua']])
    expect(models[0]!.hunks[0]!.lines.map(l => `${l.change}:${l.text}`)).toEqual(['context:x = 1', 'removed:-- gone'])
  })
})

describe('connectDiffView 截断提示', () => {
  const big = Array.from({ length: 40 }, (_, i) => `l${i}`).join('\n')
  const cut = computeTextDiff(big, `${big}\nmore`, { maxLines: 10 })

  it('截断了就把提示条露出来，并说清砍掉了多少行', () => {
    const api = makeDiffView({ model: cut })
    expect(api.truncated).toBe(true)
    expect(api.truncatedLines).toBe(61)
    // 断掉的差异看着仍像一份完整差异，这条提示是读的人唯一的线索
    expect((api.getTruncationProps() as Dict).hidden).toBeUndefined()
    expect(api.truncationText).toContain('61')
    expect((api.getRootProps() as Dict)['data-truncated']).toBe('')
  })

  it('没截断时提示条带 hidden，文字是空串', () => {
    const api = makeDiffView({ model: computeTextDiff('a\nb', 'a\nB') })
    expect(api.truncated).toBe(false)
    expect(api.truncatedLines).toBe(0)
    expect((api.getTruncationProps() as Dict).hidden).toBe(true)
    expect(api.truncationText).toBe('')
    expect((api.getRootProps() as Dict)['data-truncated']).toBeUndefined()
  })

  it('translations.truncated 拿到的是被砍掉的行数', () => {
    const api = makeDiffView({
      model: cut,
      translations: { truncated: count => `还有 ${count} 行没显示出来` },
    })
    expect(api.truncationText).toBe('还有 61 行没显示出来')
  })
})

describe('connectDiffView 展开按钮', () => {
  // 整份文件先收进一个 hunk，再由组件按 contextLines 把中间那段上下文折起来
  const before = Array.from({ length: 30 }, (_, i) => `line ${i}`).join('\n')
  const after = before.replace('line 5', 'X').replace('line 25', 'Y')
  const model = computeTextDiff(before, after, { contextLines: 20 })

  it('可访问名自带动作与行数，不是光秃秃的一个数', () => {
    const api = makeDiffView({ model, contextLines: 2 })
    const gap = api.rows.find(row => row.kind === 'gap')
    expect(gap?.hiddenCount).toBeGreaterThan(0)
    // 按钮上写的是「⋯ 15」，没有名字时读屏念的就是这一句，什么都没说明
    expect((api.getGapTriggerProps({ gapId: gap!.gapId! }) as Dict)['aria-label'])
      .toBe(`Show ${gap!.hiddenCount} hidden lines`)
  })

  it('折叠格按钮接 Action Control 的 disclosure-trigger 档：ghost 形态、按下只换面，档位随 size 走', () => {
    const api = makeDiffView({ model, contextLines: 2 })
    const gap = api.rows.find(row => row.kind === 'gap')
    const trigger = api.getGapTriggerProps({ gapId: gap!.gapId! }) as Dict
    expect(trigger['data-xh-action-control']).toBe('')
    expect(trigger['data-xh-action-profile']).toBe('disclosure-trigger')
    expect(trigger['data-xh-action-variant']).toBe('ghost')
    expect(trigger['data-xh-action-display']).toBe('always')
    expect(trigger['data-xh-action-size']).toBe('md')
    const small = makeDiffView({ model, contextLines: 2, size: 'sm' })
    const smallGap = small.rows.find(row => row.kind === 'gap')
    expect((small.getGapTriggerProps({ gapId: smallGap!.gapId! }) as Dict)['data-xh-action-size']).toBe('sm')
  })

  it('translations.expandGap 拿到的是这一格自己折起来的行数', () => {
    const api = makeDiffView({
      model,
      contextLines: 2,
      translations: { expandGap: count => `展开折起的 ${count} 行` },
    })
    const gaps = api.rows.filter(row => row.kind === 'gap')
    expect(gaps.length).toBeGreaterThan(0)
    for (const gap of gaps) {
      expect((api.getGapTriggerProps({ gapId: gap.gapId! }) as Dict)['aria-label'])
        .toBe(`展开折起的 ${gap.hiddenCount} 行`)
    }
  })

  it('translations.expandGap 只收函数：给字符串不过类型', () => {
    // @ts-expect-error 名字要把行数念进去，固定串念不出这一格折了多少行
    makeDiffView({ model, contextLines: 2, translations: { expandGap: '展开' } })
    // 这一行的 @ts-expect-error 是判据本身：形状若又放宽回并集，它会因「没有错可期待」而报错
  })
})

describe('connectDiffView 按压通道：Space / Enter 与触屏按住投影 data-pressed', () => {
  // 两处相隔够远的变更：中段折成一格，首尾各留上下文，另有两格折在两端之外
  const before = Array.from({ length: 40 }, (_, i) => `line ${i}`).join('\n')
  const after = before.replace('line 5', 'X').replace('line 35', 'Y')
  const model = computeTextDiff(before, after, { contextLines: 30 })

  it('keydown 在场、keyup 撤下；触屏按下在场、抬起 / 取消撤下；失焦撤下；鼠标按下不走这一路；展开集合不动', () => {
    const h = makeDiffViewService({ model, contextLines: 2 })
    const gapId = h.api().rows.find(row => row.kind === 'gap')!.gapId!
    const trigger = (): Dict => h.api().getGapTriggerProps({ gapId }) as Dict
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onKeyDown', key(' '))
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onKeyUp', key(' '))
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onKeyDown', key('Enter'))
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onBlur', {})
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onPointerDown', { pointerType: 'touch' })
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onPointerCancel', {})
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onPointerDown', { pointerType: 'touch' })
    expect(trigger()['data-pressed']).toBe('')
    fire(trigger(), 'onPointerUp', {})
    expect(trigger()['data-pressed']).toBeUndefined()
    fire(trigger(), 'onPointerDown', { pointerType: 'mouse' })
    expect(trigger()['data-pressed']).toBeUndefined()
    expect(h.api().expandedValue).toEqual([])
    h.stop()
  })

  it('按 gapId 记住按住的那一格，另一格的 keyup 不把它松开', () => {
    const h = makeDiffViewService({ model, contextLines: 2 })
    const gaps = h.api().rows.filter(row => row.kind === 'gap').map(row => row.gapId!)
    expect(gaps.length).toBeGreaterThan(1)
    const trigger = (gapId: string): Dict => h.api().getGapTriggerProps({ gapId }) as Dict
    fire(trigger(gaps[0]!), 'onKeyDown', key('Enter'))
    expect(trigger(gaps[0]!)['data-pressed']).toBe('')
    expect(trigger(gaps[1]!)['data-pressed']).toBeUndefined()
    fire(trigger(gaps[1]!), 'onKeyUp', key('Enter'))
    expect(trigger(gaps[0]!)['data-pressed']).toBe('')
    fire(trigger(gaps[0]!), 'onKeyUp', key('Enter'))
    expect(trigger(gaps[0]!)['data-pressed']).toBeUndefined()
    h.stop()
  })

  it('按住途中那一格被展开：折叠格离开行序、不会再来 keyup，按压面由机器收；受控写回同样收', () => {
    const h = makeDiffViewService({ model, contextLines: 2 })
    const gapId = h.api().rows.find(row => row.kind === 'gap')!.gapId!
    const trigger = (): Dict => h.api().getGapTriggerProps({ gapId }) as Dict
    fire(trigger(), 'onKeyDown', key('Enter'))
    expect(trigger()['data-pressed']).toBe('')
    ;(trigger().onClick as () => void)()
    expect(h.api().expandedValue).toContain(gapId)
    expect(h.api().rows.some(row => row.kind === 'gap' && row.gapId === gapId)).toBe(false)
    expect(trigger()['data-pressed']).toBeUndefined()
    h.stop()

    const controlled = makeDiffViewService({ model, contextLines: 2, expandedValue: [] })
    const other = controlled.api().rows.find(row => row.kind === 'gap')!.gapId!
    const held = (): Dict => controlled.api().getGapTriggerProps({ gapId: other }) as Dict
    fire(held(), 'onPointerDown', { pointerType: 'touch' })
    expect(held()['data-pressed']).toBe('')
    controlled.setProps({ expandedValue: [other] })
    expect(held()['data-pressed']).toBeUndefined()
    controlled.stop()
  })
})

describe('connectDiffView 行评论', () => {
  // 第 1 行不动，第 2 行 b 改成 B，末尾新增 d
  const model = computeTextDiff('a\nb\nc', 'a\nB\nc\nd')
  const rowOf = (change: string, text: string): number =>
    makeDiffView({ model }).rows.find(row => row.line?.change === change && row.line.text === text)!.rowIndex

  it('默认关闭：root 不带 data-commentable，评论钮收起', () => {
    const api = makeDiffView({ model })
    expect(api.commentable).toBe(false)
    expect((api.getRootProps() as Dict)['data-commentable']).toBeUndefined()
    expect((api.getCommentTriggerProps({ rowIndex: 1, side: 'old' }) as Dict).hidden).toBe(true)
  })

  it('单栏：删除行落旧侧、其余落新侧；名字写侧与行号', () => {
    const api = makeDiffView({ model, commentable: true })
    expect(api.commentRefAt({ rowIndex: rowOf('removed', 'b'), side: 'old' })).toEqual({ side: 'old', line: 2 })
    expect(api.commentRefAt({ rowIndex: rowOf('added', 'B'), side: 'old' })).toEqual({ side: 'new', line: 2 })
    expect(api.commentRefAt({ rowIndex: rowOf('context', 'a'), side: 'old' })).toEqual({ side: 'new', line: 1 })
    const trigger = api.getCommentTriggerProps({ rowIndex: rowOf('removed', 'b'), side: 'old' }) as Dict
    expect(trigger['aria-label']).toBe('Comment on old line 2')
    expect(trigger['data-value']).toBe('old:2')
    expect(trigger['data-xh-action-profile']).toBe('icon')
    expect(trigger.hidden).toBeUndefined()
  })

  it('并排：按所在侧取行号，空侧没有评论位', () => {
    const api = makeDiffView({ model, view: 'split', commentable: true })
    const context = rowOf('context', 'a')
    expect(api.commentRefAt({ rowIndex: context, side: 'old' })).toEqual({ side: 'old', line: 1 })
    expect(api.commentRefAt({ rowIndex: context, side: 'new' })).toEqual({ side: 'new', line: 1 })
    expect(api.commentRefAt({ rowIndex: rowOf('added', 'd'), side: 'old' })).toBeUndefined()
    expect((api.getCommentTriggerProps({ rowIndex: rowOf('added', 'd'), side: 'old' }) as Dict).hidden).toBe(true)
  })

  it('点评论钮报出这一行的侧、行号、变更类型与文本，并成为 Tab 停靠点', () => {
    const requests: unknown[] = []
    const h = makeDiffViewService({ model, commentable: true, onCommentRequest: details => requests.push(details) })
    const cell = { rowIndex: rowOf('added', 'B'), side: 'old' as const }
    expect((h.api().getCommentTriggerProps({ rowIndex: 1, side: 'old' }) as Dict).tabindex).toBe(0)
    fire(h.api().getCommentTriggerProps(cell) as Dict, 'onClick', {})
    expect(requests).toEqual([{ side: 'new', line: 2, change: 'added', text: 'B' }])
    expect((h.api().getCommentTriggerProps(cell) as Dict).tabindex).toBe(0)
    expect((h.api().getCommentTriggerProps({ rowIndex: 1, side: 'old' }) as Dict).tabindex).toBe(-1)
    h.stop()
  })

  it('commentLines 里的行铺出评论容器，别的行收起', () => {
    const api = makeDiffView({ model, commentable: true, commentLines: [{ side: 'new', line: 2 }] })
    const added = { rowIndex: rowOf('added', 'B'), side: 'old' as const }
    expect(api.hasComment(added)).toBe(true)
    expect(api.getCommentThreadProps(added) as Dict).toMatchObject({ 'data-value': 'new:2', 'data-side': 'new' })
    expect((api.getCommentThreadProps(added) as Dict).hidden).toBeUndefined()
    const removed = { rowIndex: rowOf('removed', 'b'), side: 'old' as const }
    expect(api.hasComment(removed)).toBe(false)
    expect((api.getCommentThreadProps(removed) as Dict).hidden).toBe(true)
  })

  it('评论容器不依赖 commentable：只读地展示已有评论也行', () => {
    const api = makeDiffView({ model, commentLines: [{ side: 'new', line: 2 }] })
    expect(api.hasComment({ rowIndex: rowOf('added', 'B'), side: 'old' })).toBe(true)
  })
})

describe('connectDiffView 表格的可访问名', () => {
  const model = { ...computeTextDiff('a', 'b'), newPath: 'src/a.ts' }

  it('作者渲了头部：表格指向头部', () => {
    const body = makeDiffView({ model, labelled: true }).getBodyProps() as Dict
    expect(body['aria-labelledby']).toBeTypeOf('string')
    expect(body['aria-label']).toBeUndefined()
  })

  it('没渲头部：不指向渲不出来的 id，直接用文件路径作名字', () => {
    const body = makeDiffView({ model }).getBodyProps() as Dict
    expect(body['aria-labelledby']).toBeUndefined()
    expect(body['aria-label']).toBe('src/a.ts')
  })

  it('没有路径时用文案兜底，渲没渲头部都一样', () => {
    const plain = computeTextDiff('a', 'b')
    expect((makeDiffView({ model: plain, labelled: true }).getBodyProps() as Dict)['aria-label']).toBe('Diff')
    expect((makeDiffView({ model: plain }).getBodyProps() as Dict)['aria-label']).toBe('Diff')
  })
})
