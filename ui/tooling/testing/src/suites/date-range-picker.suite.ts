import type { ConformanceSuite, FixtureNode, RawStepContext } from '../conformance/types'
import { buildMonthGrid, buildWeekDays, dateRangePickerAnatomy, dateRangePickerKeyboard } from '@xihan-ui/headless'
import { nativeActivation } from './shared/native-activation'
import { heldPress, heldPressIgnored } from './shared/press-channel'

const APG = 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/'

/**
 * 固定挑 2024 年 2 月：闰年，zh-CN 下从 1 月 29 日起算，首尾两行带邻月的日子。
 * 用例一律显式给 defaultValue 与 timeZone，断言不随运行日期改口。
 * fixture 是静态的，本套件不做翻月操作；翻月、拖选与网格内键盘导航由 calendar-range-picker 套件覆盖。
 */
const START = '2024-02-10'
const END = '2024-02-20'
const LOCALE = 'zh-CN'
const BASE_PROPS = { defaultValue: [START, END], locale: LOCALE, timeZone: 'UTC' } as const
const EMPTY_PROPS = { defaultValue: [], locale: LOCALE, timeZone: 'UTC' } as const

const GRID = buildMonthGrid(START, { locale: LOCALE })
const WEEK_DAYS = buildWeekDays({ reference: GRID.monthStart, locale: LOCALE })

/** 作者写足六个段位节点，用不上的由连接层收起、不卸载。 */
const SEGMENT_NODES = 6

/** 快捷选项写死在锚点月里，断言不随运行日期改口；中间那条命中默认值。 */
const PRESETS = [
  { value: '2024-02-01/2024-02-10', label: '上旬' },
  { value: `${START}/${END}`, label: '中旬' },
  { value: '2024-02-20/2024-02-29', label: '下旬' },
] as const

/** 第二条是单日（不是区间，按不下去）、末一条禁用：两者都该停得上去、按不下去。 */
const PRESETS_MIXED = [
  { value: '2024-02-01/2024-02-10', label: '上旬' },
  { value: '2024-02-15', label: '单日' },
  { value: `${START}/${END}`, label: '中旬' },
  { value: '2024-02-20/2024-02-29', label: '下旬', disabled: true },
] as const

const CALENDAR = '[data-scope="calendar-range-picker"]'
const FIELD = '[data-scope="date-field"]'
/** 分段容器：两组，文档序即起止序。 */
const SEGMENT_GROUP = '[data-scope="date-range-picker"][data-part="segment-group"]'

function cellTrigger(doc: Document, value: string): HTMLElement {
  const el = doc.querySelector<HTMLElement>(`${CALENDAR}[data-part="cell-trigger"][data-value="${value}"]`)
  if (!el)
    throw new Error(`网格里没有 ${value} 这一格`)
  return el
}

/** 某一天的 gridcell，选中态与区间标记报在这一层。 */
function gridCell(doc: Document, value: string): HTMLElement {
  const el = doc.querySelector<HTMLElement>(`${CALENDAR}[data-part="cell"][data-value="${value}"]`)
  if (!el)
    throw new Error(`网格里没有 ${value} 这一格`)
  return el
}

/** 第 group 组分段容器：0 是起点，1 是终点。 */
function segmentGroupAt(doc: Document, group: number): HTMLElement {
  const el = doc.querySelectorAll<HTMLElement>(SEGMENT_GROUP)[group]
  if (!el)
    throw new Error(`没有第 ${group} 组分段容器`)
  return el
}

/** 某一组内部的段位，文档序。段位戴的是分段输入那份 scope。 */
function segments(doc: Document, group = 0): HTMLElement[] {
  return [...segmentGroupAt(doc, group).querySelectorAll<HTMLElement>(`${FIELD}[data-part="segment"]`)]
}

function segmentTexts(doc: Document, group = 0): string[] {
  return segments(doc, group).map(el => el.textContent ?? '')
}

function expectTexts(doc: Document, want: readonly string[], why: string, group = 0): void {
  const got = segmentTexts(doc, group).slice(0, want.length)
  if (got.join('|') !== want.join('|'))
    throw new Error(`${why}：第 ${group} 组期望 [${want.join(',')}]，实际 [${got.join(',')}]`)
}

/** 第 group 份隐藏输入；两组各有一份，文档序即起止序。 */
function expectHidden(doc: Document, want: string, why: string, group = 0): void {
  const el = doc.querySelectorAll<HTMLInputElement>(`${FIELD}[data-part="hidden-input"]`)[group]
  const got = el?.value ?? ''
  if (got !== want)
    throw new Error(`${why}：第 ${group} 份隐藏输入期望 "${want}"，实际 "${got}"`)
}

/** 两端一起比。 */
function expectRange(doc: Document, start: string, end: string, why: string): void {
  expectHidden(doc, start, why, 0)
  expectHidden(doc, end, why, 1)
}

/** 点某一天；格子属于内嵌范围日历那份解剖。 */
async function pickDay(ctx: RawStepContext, value: string): Promise<void> {
  cellTrigger(ctx.doc, value).click()
  await ctx.flush()
}

/** 快捷选项条目，文档序。 */
function presetItems(doc: Document): HTMLElement[] {
  return [...doc.querySelectorAll<HTMLElement>('[data-scope="date-range-picker"][data-part="preset"]')]
}

/** 往某一条快捷选项上直接派按键；处理器挂在 preset-group 那一层，靠冒泡收。 */
async function pressOnPreset(ctx: RawStepContext, el: HTMLElement, key: string): Promise<void> {
  // 显式 cancelable，否则 preventDefault 是空操作
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  await ctx.flush()
}

/** 往某一组的某一段上直接派按键。 */
async function pressOnSegment(
  ctx: RawStepContext,
  index: number,
  keys: readonly string[],
  group = 0,
): Promise<void> {
  const el = segments(ctx.doc, group)[index]
  if (!el)
    throw new Error(`第 ${group} 组里找不到第 ${index} 段`)
  el.focus()
  for (const key of keys)
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  await ctx.flush()
}

/** 从某一组首段起逐位敲数字：敲满一段就跳下一段，每一位都派在此刻聚焦的那一段上。 */
async function typeDigits(ctx: RawStepContext, digits: string, group = 0): Promise<void> {
  const first = segments(ctx.doc, group)[0]
  if (!first)
    throw new Error(`第 ${group} 组里找不到首段`)
  first.focus()
  for (const digit of digits) {
    ctx.doc.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: digit, bubbles: true, cancelable: true }))
    await ctx.flush()
  }
}

function expectFocusedSegment(doc: Document, index: number, why: string, group = 0): void {
  const nodes = segments(doc, group)
  if (doc.activeElement !== nodes[index]) {
    const at = nodes.indexOf(doc.activeElement as HTMLElement)
    throw new Error(`${why}：期望焦点在第 ${group} 组第 ${index} 段，实际在同组第 ${at} 段`)
  }
}

/** 一组段位：六个节点，靠 index 属性认下标。 */
function segmentGroup(index: 0 | 1): FixtureNode {
  return {
    part: 'segment-group',
    attrs: { index: String(index) },
    children: Array.from({ length: SEGMENT_NODES }, (_, i) => ({
      part: 'segment',
      tag: 'div',
      attrs: { index: String(i) },
    })),
  }
}

/**
 * 网格由作者按 weeks 渲染，日期身份写在 cell 上，cell-trigger 跟着所在的 cell 走。
 * 控件里两组段位、中间一个分隔符，表单出口两份，靠 index 属性认起止。
 * 段位与格子分别落在 segment-group / calendar 两个挂载点里，戴内嵌那两份解剖的 scope。
 */
const FIXTURE: FixtureNode = {
  part: 'root',
  children: [
    // 用 span 不用 label：段位是 div，不是 <label for> 能标注的控件
    { part: 'label', tag: 'span', text: '有效期' },
    {
      part: 'control',
      children: [
        segmentGroup(0),
        { part: 'range-separator', tag: 'span', text: '-' },
        segmentGroup(1),
        // 两颗都是单图标钮：照文档的写法留空，字形由皮肤画，名字由 translations 给；
        // 塞进与缺省英文名字对不上的可见文字就是 label-content-name-mismatch（WCAG 2.5.3）
        { part: 'clear-trigger', tag: 'button' },
        { part: 'trigger', tag: 'button' },
      ],
    },
    { part: 'hidden-input', tag: 'input', attrs: { index: '0' } },
    { part: 'hidden-input', tag: 'input', attrs: { index: '1' } },
    {
      part: 'positioner',
      children: [{
        part: 'content',
        children: [{
          part: 'calendar',
          children: [
            {
              part: 'header',
              children: [
                // 翻页钮照文档的写法留空：字形由皮肤画，名字取 translations；写进与缺省名对不上的可见文字就是 label-content-name-mismatch
                { part: 'prev-trigger', tag: 'button' },
                { part: 'heading', text: '2024年2月' },
                { part: 'next-trigger', tag: 'button' },
              ],
            },
            {
              part: 'grid',
              children: [
                {
                  part: 'grid-head',
                  children: [{
                    // 列头包一层行：columnheader 不直接挂在 rowgroup 下
                    part: 'week-row',
                    children: WEEK_DAYS.map(d => ({
                      part: 'week-day',
                      tag: 'span',
                      attrs: { value: String(d.value) },
                      text: d.label,
                    })),
                  }],
                },
                {
                  part: 'grid-body',
                  children: GRID.weeks.map(week => ({
                    part: 'week-row',
                    children: week.map(day => ({
                      part: 'cell',
                      attrs: { value: day.start },
                      children: [{ part: 'cell-trigger', text: String(day.day) }],
                    })),
                  })),
                },
              ],
            },
          ],
        }],
      }],
    },
  ],
}

/** 快捷选项列排在日历前面，只有用到它的那条用例派生这一份。 */
function presetGroupFixture(base: FixtureNode, presets: readonly { value: string, label: string }[] = PRESETS): FixtureNode {
  const list: FixtureNode = {
    part: 'preset-group',
    children: presets.map(preset => ({
      part: 'preset',
      attrs: { value: preset.value },
      text: preset.label,
    })),
  }
  return {
    ...base,
    children: base.children?.map((node) => {
      if (node.part !== 'positioner')
        return node
      return {
        ...node,
        children: node.children?.map(content => ({
          ...content,
          children: [list, ...(content.children ?? [])],
        })),
      }
    }),
  }
}

/**
 * showTime 的起止两组时间列与底栏里的确认钮：Vue / React 的时间组整组自动铺（time-panel），Web Components 由作者自己写
 * 组、小标题、列与格，两种写法在 DOM 里落成同一副 column-group / column-group-label / time-column / time-item 部件。
 * 精度取缺省的 minute，每组只铺时、分两列。
 */
function showTimeFixture(base: FixtureNode): FixtureNode {
  const pad = (n: number): string => String(n).padStart(2, '0')
  const timeColumn = (unit: string, values: readonly string[]): FixtureNode => ({
    part: 'time-column',
    attrs: { unit },
    children: values.map(value => ({ part: 'time-item', attrs: { value }, text: value })),
  })
  const columnGroup = (index: 0 | 1, label: string): FixtureNode => ({
    part: 'column-group',
    attrs: { index: String(index) },
    only: ['wc'],
    children: [
      { part: 'column-group-label', text: label },
      timeColumn('hour', Array.from({ length: 24 }, (_, i) => pad(i))),
      timeColumn('minute', Array.from({ length: 60 }, (_, i) => pad(i))),
    ],
  })
  const extra: FixtureNode[] = [
    { part: 'time-panel', only: ['vue', 'react'] },
    columnGroup(0, 'Start time'),
    columnGroup(1, 'End time'),
    // 确认钮写在底栏里：底栏是浮层底部的通栏操作区，三家都按 footer 部件接线
    { part: 'footer', children: [{ part: 'confirm-trigger', tag: 'button', text: '确定' }] },
  ]
  return {
    ...base,
    children: base.children?.map((node) => {
      if (node.part !== 'positioner')
        return node
      return {
        ...node,
        children: node.children?.map(content => ({
          ...content,
          children: [...(content.children ?? []), ...extra],
        })),
      }
    }),
  }
}

/** showTime 下某一端某一列的一格：组按 data-index、列按 data-unit、格按 data-value 认。 */
function timeItemAt(doc: Document, index: 0 | 1, unit: string, value: string): HTMLElement {
  const el = doc.querySelector<HTMLElement>(
    `[data-scope="date-range-picker"][data-part="time-column"][data-index="${index}"][data-unit="${unit}"] [data-part="time-item"][data-value="${value}"]`,
  )
  if (!el)
    throw new Error(`没有第 ${index} 端 ${unit} 列的 ${value}`)
  return el
}

function expectTimeItem(doc: Document, index: 0 | 1, unit: string, value: string, name: string, want: string | null, why: string): void {
  const got = timeItemAt(doc, index, unit, value).getAttribute(name)
  if (got !== want)
    throw new Error(`${why}：第 ${index} 端 ${unit}:${value} 的 ${name} 期望 ${want}，实际 ${got}`)
}

export const dateRangePickerSuite: ConformanceSuite = {
  component: 'date-range-picker',
  anatomy: dateRangePickerAnatomy,
  keyboard: dateRangePickerKeyboard,
  fixture: FIXTURE,
  cases: [
    {
      name: '段上 Enter 收起：段位敲出来的值不触发「选完即收」，这是那条路的收口手势',
      spec: { apg: APG },
      covers: ['date-range-picker.kbd.segment-close'],
      props: { ...BASE_PROPS, defaultOpen: true },
      steps: [
        {
          kind: 'raw',
          why: '要把键派在真正可聚焦的段位上，而 key 步骤只往 activeElement 上派',
          run: async (ctx) => {
            // 派在终点那组：两组段位都是收口手势的入口
            const seg = segments(ctx.doc, 1)[0]
            if (!seg)
              throw new Error('找不到段位节点')
            seg.focus()
            seg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
            await ctx.flush()
            const content = ctx.doc.querySelector('[data-scope="date-range-picker"][data-part="content"]')
            // 逻辑上收起看 data-state：hidden 跟退场闸门走，退场播完才落
            if (content?.getAttribute('data-state') !== 'closed')
              throw new Error('段上按 Enter 没能把浮层收起')
          },
        },
      ],
    },
    {
      name: '段上 Alt+ArrowDown 展开：触发钮是可选部件，键盘那条入口不能只挂在它身上',
      spec: { apg: APG },
      covers: ['date-range-picker.kbd.segment-open'],
      props: BASE_PROPS,
      steps: [
        {
          kind: 'raw',
          // 段位属于分段输入那份解剖（data-scope=date-field），不在本组件的 part 表里，
          // 寻址不到；而 key 步骤只往 activeElement 上派，所以这一步只能直接取真节点
          why: '要把键派在真正可聚焦的段位上，而段位不是本组件的 part',
          run: async (ctx) => {
            const segment = segments(ctx.doc, 0)[0]
            if (!segment)
              throw new Error('找不到段位节点')
            segment.focus()
            segment.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true }))
            await ctx.flush()
            const content = ctx.doc.querySelector<HTMLElement>('[data-scope="date-range-picker"][data-part="content"]')
            if (content?.hasAttribute('hidden'))
              throw new Error('段上按 Alt+ArrowDown 没能把浮层展开')
          },
        },
      ],
    },
    {
      name: '三轴接线到 root 的 data-*：只落一处，输入行与浮层都从它继承',
      spec: { apg: APG },
      props: { variant: 'subtle', tone: 'success', size: 'lg' },
      initial: {
        parts: { root: { 'data-variant': 'subtle', 'data-tone': 'success', 'data-size': 'lg' } },
      },
    },
    {
      name: 'variant 不给时落 outline，tone/size 不写',
      spec: { apg: APG },
      initial: {
        parts: { root: { 'data-variant': 'outline', 'data-tone': null, 'data-size': null } },
      },
    },
    {
      name: '初始收起：trigger 自报浮层是对话框，content 带 hidden，两组分段容器各报各的名字',
      spec: { apg: APG },
      props: BASE_PROPS,
      initial: {
        order: [
          'root',
          'label',
          'control',
          'segment-group[0]',
          'range-separator',
          'segment-group[1]',
          'clear-trigger',
          'trigger',
          'positioner',
          'content',
          'calendar',
        ],
        counts: { 'root': 1, 'segment-group': 2, 'range-separator': 1, 'content': 1, 'calendar': 1 },
        parts: {
          'root': {
            'data-state': 'closed',
            'data-disabled': null,
            'data-readonly': null,
            'data-invalid': null,
          },
          // 两组都指向同一个标题的话，读屏念出来是同一个名字，分不出敲的是哪一端
          'segment-group[0]': {
            'role': 'group',
            'data-index': '0',
            'aria-label': 'Start date',
            'aria-labelledby': null,
            'aria-disabled': 'false',
            'data-complete': '',
            'data-empty': null,
          },
          'segment-group[1]': {
            'role': 'group',
            'data-index': '1',
            'aria-label': 'End date',
            'aria-labelledby': null,
            'data-complete': '',
            'data-empty': null,
          },
          // 分隔符是纯视觉部件，退出可访问树
          'range-separator': { 'aria-hidden': 'true', 'hidden': null },
          // control 是 Field Chrome 视觉盒：形态与家族尺寸档落在它身上（缺省 outline / md）
          'control': { 'data-xh-field-chrome': '', 'data-xh-field-size': 'md', 'data-variant': 'outline', 'data-state': 'closed' },
          // 日历钮常驻、走 field-inset 档
          'trigger': {
            'type': 'button',
            'aria-haspopup': 'dialog',
            'aria-expanded': 'false',
            'aria-controls': '@part(content)',
            'aria-labelledby': '@part(label)',
            'data-state': 'closed',
            'disabled': null,
            'data-xh-action-profile': 'field-inset',
            'data-xh-action-display': 'always',
          },
          'clear-trigger': {
            // 有值时可按；不占 Tab 位但带名字；走 field-inset 档，有值时带 has-value
            'type': 'button',
            'tabindex': '-1',
            'aria-hidden': null,
            'aria-label': 'Clear',
            'hidden': null,
            'disabled': null,
            'data-xh-action-profile': 'field-inset',
            'data-xh-action-display': 'has-value',
            'data-xh-action-has-value': '',
          },
          'content': {
            'role': 'dialog',
            'aria-modal': 'false',
            'aria-labelledby': '@part(label)',
            'tabindex': '-1',
            'hidden': '',
            'data-state': 'closed',
          },
          'positioner': { 'data-state': 'closed', 'data-placement': 'bottom-start' },
        },
      },
      steps: [
        {
          kind: 'raw',
          why: '段位与隐藏输入是内嵌解剖的部件，按本组件的 scope 采不进快照',
          run: ({ doc }) => {
            expectTexts(doc, ['2024', '02', '10'], '起点逐段补零显示', 0)
            expectTexts(doc, ['2024', '02', '20'], '终点逐段补零显示', 1)
            expectRange(doc, START, END, '默认值应按位落到两份隐藏输入')
          },
        },
        {
          kind: 'setProps',
          props: { translations: { startDate: '开始日期', endDate: '结束日期' } },
          expect: {
            parts: {
              'segment-group[0]': { 'aria-label': '开始日期' },
              'segment-group[1]': { 'aria-label': '结束日期' },
            },
          },
        },
      ],
    },
    {
      name: 'Enter / Space 开合：trigger 是原生 <button type="button">，激活交给平台',
      spec: { apg: APG },
      covers: ['date-range-picker.kbd.open', 'date-range-picker.kbd.toggle'],
      props: BASE_PROPS,
      steps: [nativeActivation('date-range-picker', 'trigger')],
    },
    {
      name: '点 trigger 展开：content 摘掉 hidden，aria-expanded 翻面并派发 open-change',
      spec: { apg: APG },
      props: BASE_PROPS,
      steps: [
        {
          kind: 'click',
          part: 'trigger',
          expect: {
            parts: {
              trigger: { 'aria-expanded': 'true', 'data-state': 'open' },
              content: { 'hidden': null, 'data-state': 'open' },
              root: { 'data-state': 'open' },
            },
            events: [{ type: 'open-change', detail: { open: true } }],
          },
        },
        {
          kind: 'click',
          part: 'trigger',
          expect: {
            parts: { content: { hidden: '' } },
            events: [{ type: 'open-change', detail: { open: false, reason: 'close-trigger' } }],
          },
        },
      ],
    },
    {
      name: '展开后焦点落到起点那一格，不是浮层里第一个可聚焦元素',
      spec: { apg: `${APG}#kbd_label` },
      props: BASE_PROPS,
      steps: [
        { kind: 'click', part: 'trigger' },
        // 快照的 activeElement 只认本组件 scope，落点交给下面那条 raw 比对
        { kind: 'settle', until: { activeElement: 'calendar' } },
        {
          kind: 'raw',
          why: '落点是哪一格只有格子自己知道（它戴的是日历那份 scope）',
          run: ({ doc }) => {
            if (doc.activeElement !== cellTrigger(doc, START))
              throw new Error('焦点应落在区间起点那一格')
          },
        },
      ],
    },
    {
      name: '快捷选项列自成一套键盘：上下键在条目间走，Enter 把两端整份写进去并收起',
      spec: { apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/#keyboardinteraction' },
      covers: ['date-range-picker.kbd.preset-move', 'date-range-picker.kbd.preset-pick'],
      fixture: presetGroupFixture,
      props: { ...BASE_PROPS, presets: [...PRESETS] },
      steps: [
        { kind: 'focus', part: 'trigger' },
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { activeElement: 'calendar' } },
        {
          kind: 'raw',
          why: '这一列的键盘处理器挂在 preset-group 自己身上，按键要从条目上派；条目按 data-value 认，不进快照',
          run: async (ctx) => {
            const items = presetItems(ctx.doc)
            // 锚点是命中当前值的那一条（默认值是中旬，即第 1 条）
            if (items[1]?.getAttribute('tabindex') !== '0')
              throw new Error('Tab 落点应停在命中当前值的那一条上')
            items[1]!.focus()
            await pressOnPreset(ctx, items[1]!, 'ArrowDown')
            if (ctx.doc.activeElement !== items[2])
              throw new Error('下键应把焦点移到下一条快捷选项')
            await pressOnPreset(ctx, items[2]!, 'Enter')
            expectRange(ctx.doc, '2024-02-20', '2024-02-29', 'Enter 应把这一条的两端整份写进去')
          },
          expect: {
            parts: { content: { hidden: '' } },
            events: [
              { type: 'value-change', detail: { value: ['2024-02-20', '2024-02-29'] } },
              { type: 'open-change', detail: { open: false, reason: 'selection' } },
            ],
          },
        },
      ],
    },
    {
      name: '按不下去的快捷选项：方向键停得上去，Enter 与点按都不写值；命中当前值的那条报 aria-selected',
      spec: { apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/#keyboardinteraction' },
      covers: ['date-range-picker.kbd.preset-move', 'date-range-picker.kbd.preset-pick'],
      fixture: base => presetGroupFixture(base, PRESETS_MIXED),
      props: { ...BASE_PROPS, presets: [...PRESETS_MIXED] },
      steps: [
        { kind: 'focus', part: 'trigger' },
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { activeElement: 'calendar' } },
        {
          kind: 'raw',
          why: '条目按 data-value 认，不进快照；禁用与不是区间两种「按不下去」要逐条看属性',
          run: async (ctx) => {
            const items = presetItems(ctx.doc)
            const states = items.map(el => [el.getAttribute('aria-selected'), el.getAttribute('aria-disabled'), el.getAttribute('tabindex')].join('|'))
            const want = ['false|false|-1', 'false|true|-1', 'true|false|0', 'false|true|-1']
            if (states.join(',') !== want.join(','))
              throw new Error(`快捷选项的状态应为 ${want.join(' ')}，实际 ${states.join(' ')}`)
            items[2]!.focus()
            await pressOnPreset(ctx, items[2]!, 'ArrowDown')
            if (ctx.doc.activeElement !== items[3])
              throw new Error('下键应能停到禁用的那一条上')
            await pressOnPreset(ctx, items[3]!, 'Enter')
            expectRange(ctx.doc, START, END, 'Enter 按在禁用那条上不该写值')
            items[1]!.click()
            await ctx.flush()
            expectRange(ctx.doc, START, END, '点单日那条不该写值：这里只收区间')
          },
          expect: {
            parts: { content: { hidden: null } },
            events: [],
          },
        },
      ],
    },
    {
      name: 'Escape 收起并把焦点还给 trigger，两端不变',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['date-range-picker.kbd.escape'],
      // 有值时皮肤把日历钮让位给清空钮（display:none，接不住焦点），从它进出的这一路只在空值下成立；
      // Escape 不写值这件事同样在空值下可证：日历里有一格「今天」等着被提交
      props: { locale: LOCALE, timeZone: 'UTC' },
      steps: [
        { kind: 'focus', part: 'trigger' },
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { activeElement: 'calendar' } },
        {
          kind: 'key',
          key: 'Escape',
          expect: {
            parts: { content: { hidden: '' }, trigger: { 'aria-expanded': 'false' } },
            events: [{ type: 'open-change', detail: { open: false, reason: 'esc' } }],
          },
        },
        {
          kind: 'settle',
          until: { activeElement: 'trigger' },
          expect: { activeElement: { part: 'trigger', exact: true } },
        },
        {
          kind: 'raw',
          why: '值没动这件事要看隐藏输入的 value（property，进不了快照）',
          run: ({ doc }) => expectRange(doc, '', '', 'Escape 只收起浮层，不该把日历里的当前格写进值'),
        },
      ],
    },
    {
      // jsdom 不移动 Tab 焦点，用例手动把焦点挪到层外的下一站
      name: 'Tab 不拦按键：焦点走出浮层后随即收起，且不抢回焦点',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['date-range-picker.kbd.tab'],
      props: BASE_PROPS,
      steps: [
        { kind: 'focus', part: 'trigger' },
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { activeElement: 'calendar' } },
        {
          kind: 'raw',
          why: 'jsdom 按 Tab 不移动焦点，「走出浮层」这一下只能手动补；且「焦点没被抢回」是否定断言，只能直读 activeElement',
          run: async (ctx) => {
            // 显式 cancelable，否则 preventDefault 是空操作
            const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
            cellTrigger(ctx.doc, START).dispatchEvent(tab)
            await ctx.flush()
            if (tab.defaultPrevented)
              throw new Error('Tab 被拦下了，焦点走不出浮层')

            // 模拟 Tab 的下一站，取一个层外的节点
            const next = ctx.doc.createElement('button')
            ctx.doc.body.append(next)
            try {
              next.focus()
              await ctx.flush()
              // 焦点归还排在收起之后的一帧，等过那一拍再断言
              await new Promise(r => setTimeout(r, 50))
              if (ctx.doc.activeElement !== next)
                throw new Error('让位式关闭不该把焦点从用户刚 Tab 过去的控件上抢回来')
            }
            finally {
              // 移除后焦点落回 body，不影响下一个用例
              next.remove()
            }
          },
          expect: {
            parts: { content: { hidden: '' }, trigger: { 'aria-expanded': 'false' } },
            events: [{ type: 'open-change', detail: { open: false, reason: 'interact-outside' } }],
          },
        },
      ],
    },
    {
      name: '点日历：只落起点不收起，两端都落定才写值并收起',
      spec: { apg: APG },
      covers: ['date-range-picker.kbd.select'],
      props: EMPTY_PROPS,
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'raw',
          why: '格子是内嵌日历的部件，段位是内嵌分段输入的部件',
          run: async (ctx) => {
            await pickDay(ctx, '2024-02-10')
            // 起点只记在日历里，两组段位都还是占位串
            expectTexts(ctx.doc, ['yyyy', 'mm', 'dd'], '起点还没写进值，第一组留占位串', 0)
            expectTexts(ctx.doc, ['yyyy', 'mm', 'dd'], '终点还没落定，第二组留占位串', 1)
          },
          expect: {
            parts: { content: { hidden: null } },
            // 只落了起点：值不动，closeOnSelect 不起跳，没有 open-change
            events: [],
          },
        },
        {
          kind: 'raw',
          why: '同上',
          run: async (ctx) => {
            await pickDay(ctx, '2024-02-20')
            expectTexts(ctx.doc, ['2024', '02', '10'], '起点落进第一组', 0)
            expectTexts(ctx.doc, ['2024', '02', '20'], '终点落进第二组', 1)
            expectRange(ctx.doc, '2024-02-10', '2024-02-20', '两端各自的表单出口')
          },
          expect: {
            parts: { content: { hidden: '' } },
            // 落终点凑满区间，closeOnSelect（缺省 true）随即收起：先值后开合
            events: [
              { type: 'value-change', detail: { value: ['2024-02-10', '2024-02-20'] } },
              { type: 'open-change', detail: { open: false, reason: 'selection' } },
            ],
          },
        },
      ],
    },
    {
      name: '起止同一天：同一格点两次即两端都落定，照常写值并收起',
      spec: { apg: APG },
      props: EMPTY_PROPS,
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'raw',
          why: '格子是内嵌日历的部件，段位是内嵌分段输入的部件',
          run: async (ctx) => {
            await pickDay(ctx, '2024-02-10')
            await pickDay(ctx, '2024-02-10')
            expectTexts(ctx.doc, ['2024', '02', '10'], '起点落进第一组', 0)
            expectTexts(ctx.doc, ['2024', '02', '10'], '终点是同一天，落进第二组', 1)
            expectRange(ctx.doc, '2024-02-10', '2024-02-10', '两端各自的表单出口')
          },
          expect: {
            parts: { content: { hidden: '' } },
            events: [
              { type: 'value-change', detail: { value: ['2024-02-10', '2024-02-10'] } },
              { type: 'open-change', detail: { open: false, reason: 'selection' } },
            ],
          },
        },
      ],
    },
    {
      name: 'showTime：只点日期时起止按 defaultTime 各补时刻，选完不收起，由确认钮收口',
      spec: { apg: APG },
      fixture: showTimeFixture,
      props: { ...EMPTY_PROPS, showTime: true, defaultTime: ['00:00', '23:59'] },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'hidden', value: null } } },
        {
          kind: 'raw',
          why: '格子是内嵌日历的部件',
          run: async (ctx) => {
            await pickDay(ctx, '2024-02-05')
            await pickDay(ctx, '2024-02-08')
          },
          expect: {
            parts: { content: { hidden: null } },
            events: [{ type: 'value-change', detail: { value: ['2024-02-05T00:00', '2024-02-08T23:59'] } }],
          },
        },
        {
          kind: 'raw',
          why: '隐藏输入是内嵌分段输入的部件，value 是 property',
          run: ({ doc }) => {
            expectRange(doc, '2024-02-05T00:00', '2024-02-08T23:59', '两份表单出口各带时刻')
            expectTimeItem(doc, 1, 'hour', '23', 'aria-selected', 'true', '终点那组选中 23 点')
          },
        },
        {
          kind: 'click',
          part: 'confirm-trigger',
          expect: {
            parts: { content: { hidden: '' } },
            events: [{ type: 'open-change', detail: { open: false, reason: 'close-trigger' } }],
          },
        },
      ],
    },
    {
      name: 'showTime 的底栏是 content 里的通栏操作区：不报角色、不占 Tab 位，确认钮写在它里面照常收口',
      spec: { apg: APG },
      fixture: showTimeFixture,
      props: { ...EMPTY_PROPS, showTime: true, defaultValue: ['2024-02-10T09:30', '2024-02-12T18:00'] },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'settle',
          until: { attr: { part: 'content', name: 'hidden', value: null } },
          expect: { parts: { footer: { role: null, tabindex: null, hidden: null } } },
        },
        {
          kind: 'raw',
          why: '底栏与确认钮的父子关系只能看 DOM',
          run: ({ doc }) => {
            const footer = doc.querySelector('[data-scope="date-range-picker"][data-part="footer"]')
            if (!footer)
              throw new Error('找不到底栏')
            if (footer.parentElement?.getAttribute('data-part') !== 'content')
              throw new Error('底栏应是 content 的直接子节点')
            if (!footer.querySelector(':scope > [data-scope="date-range-picker"][data-part="confirm-trigger"]'))
              throw new Error('确认钮应写在底栏里')
          },
        },
        { kind: 'click', part: 'confirm-trigger', expect: { parts: { content: { hidden: '' } } } },
      ],
    },
    {
      name: 'showTime：起止同一天时终点列早于起点的时刻标为不可选，起点那组不受终点约束',
      spec: { apg: APG },
      fixture: showTimeFixture,
      props: { ...EMPTY_PROPS, showTime: true, defaultValue: ['2024-02-10T09:30', '2024-02-10T18:00'] },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'hidden', value: null } } },
        {
          kind: 'raw',
          why: '格按端、单位与值认',
          run: ({ doc }) => {
            expectTimeItem(doc, 1, 'hour', '08', 'aria-disabled', 'true', '8 点早于起点 9:30')
            expectTimeItem(doc, 1, 'hour', '09', 'aria-disabled', 'false', '9 点里还有不早于起点的分')
            expectTimeItem(doc, 0, 'hour', '20', 'aria-disabled', 'false', '起点那组不被终点收窄')
          },
        },
      ],
    },
    {
      name: 'closeOnSelect=false：两端落定也留在展开态，接着挑',
      spec: { apg: APG },
      props: { ...EMPTY_PROPS, closeOnSelect: false },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'raw',
          why: '格子是内嵌日历的部件',
          run: async (ctx) => {
            await pickDay(ctx, '2024-02-05')
            await pickDay(ctx, '2024-02-08')
          },
          expect: {
            parts: { content: { hidden: null } },
            events: [{ type: 'value-change', detail: { value: ['2024-02-05', '2024-02-08'] } }],
          },
        },
      ],
    },
    {
      name: '终点那组段位自己能敲：按位只改终点，起点原封不动，浮层不收起',
      spec: { apg: APG },
      props: { ...BASE_PROPS, defaultOpen: true },
      steps: [
        {
          kind: 'raw',
          why: '段位与隐藏输入是内嵌分段输入的部件，按本组件的 scope 找不到',
          run: async (ctx) => {
            // 第三段是日：上键把终点的 20 推成 21
            await pressOnSegment(ctx, 2, ['ArrowUp'], 1)
            expectTexts(ctx.doc, ['2024', '02', '10'], '起点那组一个字都不该动', 0)
            expectTexts(ctx.doc, ['2024', '02', '21'], '上键把终点推进一天', 1)
            expectRange(ctx.doc, START, '2024-02-21', '终点那份表单出口跟着改口')
            if (gridCell(ctx.doc, '2024-02-21').getAttribute('data-range-end') !== '')
              throw new Error('日历应把新终点那一格标成区间终点')
          },
          expect: {
            // 段位那一路不收起浮层，也不排序：终点还是排在起点后面
            parts: { content: { hidden: null } },
            events: [{ type: 'value-change', detail: { value: [START, '2024-02-21'] } }],
          },
        },
      ],
    },
    {
      name: '起点那组段位敲出来的日期同步进日历：选中格与区间起点标记跟着改口',
      spec: { apg: APG },
      props: { ...BASE_PROPS, defaultOpen: true },
      steps: [
        {
          kind: 'raw',
          why: '段位是内嵌分段输入的部件，格子是内嵌日历的部件',
          run: async (ctx) => {
            // 第三段是日：上键把起点的 10 推成 11
            await pressOnSegment(ctx, 2, ['ArrowUp'], 0)
            expectTexts(ctx.doc, ['2024', '02', '11'], '上键应把起点推进一天', 0)
            expectRange(ctx.doc, '2024-02-11', END, '段位改完值要同步出去')
            if (gridCell(ctx.doc, '2024-02-11').getAttribute('data-range-start') !== '')
              throw new Error('日历应把新起点那一格标成区间起点')
            if (gridCell(ctx.doc, START).getAttribute('aria-selected') !== 'false')
              throw new Error('旧起点那一格该让出选中态')
          },
          expect: {
            events: [{ type: 'value-change', detail: { value: ['2024-02-11', END] } }],
          },
        },
      ],
    },
    {
      name: '清空一次抹掉两端，焦点回起点那组的首段',
      spec: { apg: APG },
      props: BASE_PROPS,
      steps: [
        {
          kind: 'click',
          part: 'clear-trigger',
          expect: {
            parts: {
              'clear-trigger': { 'hidden': '', 'disabled': null, 'data-disabled': null },
              'segment-group[0]': { 'data-empty': '', 'data-complete': null },
              'segment-group[1]': { 'data-empty': '', 'data-complete': null },
            },
            events: [{ type: 'value-change', detail: { value: [] } }, { type: 'clear', detail: null }],
          },
        },
        {
          kind: 'raw',
          why: '段位与隐藏输入是内嵌解剖的部件',
          run: ({ doc }) => {
            expectTexts(doc, ['yyyy', 'mm', 'dd'], '起点那组退回占位串', 0)
            expectTexts(doc, ['yyyy', 'mm', 'dd'], '终点那组一并退回占位串', 1)
            expectRange(doc, '', '', '两端都没有值可提交')
            expectFocusedSegment(doc, 0, '清空后焦点该回到起点那组的首段', 0)
          },
        },
      ],
    },
    {
      name: '只敲终点：起点留空占位，对外照位报出',
      spec: { apg: APG },
      props: EMPTY_PROPS,
      steps: [
        {
          kind: 'raw',
          why: '段位与隐藏输入是内嵌分段输入的部件',
          run: async (ctx) => {
            // 终点那组逐位敲满年月日，敲满一段就跳下一段；日只敲一位 4（4x 越过当月天数，当场敲定），值只落一次
            await typeDigits(ctx, '2024024', 1)
            expectTexts(ctx.doc, ['yyyy', 'mm', 'dd'], '起点那组仍是占位串', 0)
            expectTexts(ctx.doc, ['2024', '02', '04'], '终点那组敲满', 1)
            expectRange(ctx.doc, '', '2024-02-04', '只有终点参与提交')
          },
          expect: {
            parts: {
              'segment-group[0]': { 'data-empty': '' },
              'segment-group[1]': { 'data-complete': '' },
              'root': { 'data-invalid': null },
            },
            // 前面的空缺照位留着，受控回写才认得出这是终点
            events: [{ type: 'value-change', detail: { value: ['', '2024-02-04'] } }],
          },
        },
      ],
    },
    {
      name: '左右键与 Home/End 只在本组段位之间移动：起点组末段不进终点组，终点组首段不回起点组',
      spec: { apg: APG },
      props: BASE_PROPS,
      steps: [
        {
          kind: 'raw',
          why: '段位是内嵌分段输入的部件，焦点落点也只有它自己知道',
          run: async (ctx) => {
            await pressOnSegment(ctx, 0, ['ArrowLeft'])
            expectFocusedSegment(ctx.doc, 0, '首段再往左没有段可去')
            await pressOnSegment(ctx, 0, ['ArrowRight'])
            expectFocusedSegment(ctx.doc, 1, '右键换到下一段')
            await pressOnSegment(ctx, 1, ['End'])
            expectFocusedSegment(ctx.doc, 2, 'End 到末段')
            await pressOnSegment(ctx, 2, ['ArrowRight'])
            expectFocusedSegment(ctx.doc, 2, '起点组末段再往右不许跨进终点组')
            await pressOnSegment(ctx, 2, ['Home'])
            expectFocusedSegment(ctx.doc, 0, 'Home 回首段')
            await pressOnSegment(ctx, 0, ['ArrowLeft'], 1)
            expectFocusedSegment(ctx.doc, 0, '终点组首段再往左不回起点组', 1)
          },
        },
      ],
    },
    {
      name: '点标题把焦点送进起点那组的首段',
      spec: { apg: APG },
      props: BASE_PROPS,
      steps: [
        {
          kind: 'click',
          part: 'label',
        },
        {
          kind: 'raw',
          why: '焦点落点是内嵌分段输入的部件',
          run: ({ doc }) => expectFocusedSegment(doc, 0, '点标题该把焦点送进起点那组的首段', 0),
        },
      ],
    },
    {
      name: 'disabled：trigger 转原生 disabled，浮层展不开，两组段位退出 Tab 序、值也推不动',
      spec: { apg: APG },
      props: { ...BASE_PROPS, disabled: true, name: 'from', endName: 'to' },
      initial: {
        parts: {
          'root': { 'data-disabled': '' },
          'segment-group[0]': { 'aria-disabled': 'true', 'data-disabled': '' },
          'segment-group[1]': { 'aria-disabled': 'true', 'data-disabled': '' },
          'trigger': { disabled: '' },
          'clear-trigger': { hidden: '', disabled: null },
        },
      },
      steps: [
        {
          kind: 'raw',
          why: '禁用时点击与按键都到不了守卫，只有直接派发才碰得到',
          run: async (ctx) => {
            const seg = segments(ctx.doc, 1)[2]!
            if (seg.getAttribute('tabindex') !== null)
              throw new Error('禁用时段位该退出 Tab 序')
            seg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
            await ctx.flush()
            expectRange(ctx.doc, START, END, 'disabled 下值不该动')
          },
          expect: { parts: { content: { hidden: '' } }, events: [] },
        },
      ],
    },
    {
      name: '只读：浮层照常展开、日历照常浏览，但两端都改不动',
      spec: { apg: APG },
      props: { ...BASE_PROPS, readOnly: true },
      initial: { parts: { root: { 'data-readonly': '' }, trigger: { disabled: null } } },
      steps: [
        { kind: 'click', part: 'trigger', expect: { parts: { content: { hidden: null } } } },
        {
          kind: 'raw',
          why: '格子与段位都是内嵌解剖的部件',
          run: async (ctx) => {
            await pickDay(ctx, '2024-02-05')
            await pickDay(ctx, '2024-02-08')
            expectRange(ctx.doc, START, END, '只读时点日期不该改值')
            await pressOnSegment(ctx, 2, ['ArrowUp'], 1)
            expectRange(ctx.doc, START, END, '只读时段位也改不动')
          },
          expect: { events: [] },
        },
      ],
    },
    {
      name: 'invalid / required：一路传到两组段位',
      spec: { apg: APG },
      props: { ...BASE_PROPS, invalid: true, required: true },
      initial: {
        parts: {
          'root': { 'data-invalid': '' },
          'segment-group[0]': { 'data-invalid': '' },
          'segment-group[1]': { 'data-invalid': '' },
        },
      },
      steps: [
        {
          kind: 'raw',
          why: '段位是内嵌分段输入的部件',
          run: ({ doc }) => {
            for (const group of [0, 1]) {
              const first = segments(doc, group)[0]!
              if (first.getAttribute('aria-invalid') !== 'true' || first.getAttribute('aria-required') !== 'true')
                throw new Error(`第 ${group} 组的 invalid / required 该逐段标注`)
            }
          },
        },
      ],
    },
    {
      name: '终点早于起点即不合法：根与输入行自判 data-invalid，作者不必显式标',
      spec: { apg: APG },
      props: { ...BASE_PROPS, defaultValue: [END, START] },
      initial: { parts: { root: { 'data-invalid': '' }, control: { 'data-invalid': '' } } },
      steps: [
        {
          kind: 'click',
          part: 'clear-trigger',
          expect: { parts: { root: { 'data-invalid': null }, control: { 'data-invalid': null } } },
        },
      ],
    },
    {
      name: 'name 与 endName 各自决定两份隐藏输入参不参与提交',
      spec: { apg: APG },
      props: { ...BASE_PROPS, name: 'from', endName: 'to' },
      steps: [
        {
          kind: 'raw',
          why: '隐藏输入是内嵌分段输入的部件，value 还是 property',
          run: ({ doc }) => {
            const [start, end] = doc.querySelectorAll<HTMLInputElement>(`${FIELD}[data-part="hidden-input"]`)
            if (start?.getAttribute('name') !== 'from' || end?.getAttribute('name') !== 'to')
              throw new Error('name / endName 该分别落到两份隐藏输入上')
            if (start.getAttribute('type') !== 'hidden' || end.getAttribute('type') !== 'hidden')
              throw new Error('表单出口必须是 type=hidden')
            expectRange(doc, START, END, '两份隐藏输入应拿到各自的 ISO 串')
          },
        },
      ],
    },
    {
      name: '只给 name：终点那份隐藏输入不带 name，不参与提交',
      spec: { apg: APG },
      props: { ...BASE_PROPS, name: 'from' },
      steps: [
        {
          kind: 'raw',
          why: '隐藏输入是内嵌分段输入的部件',
          run: ({ doc }) => {
            const [start, end] = doc.querySelectorAll<HTMLInputElement>(`${FIELD}[data-part="hidden-input"]`)
            if (start?.getAttribute('name') !== 'from')
              throw new Error('name 该落到起点那份隐藏输入上')
            if (end?.hasAttribute('name'))
              throw new Error('不给 endName 时终点那份不参与提交')
          },
        },
      ],
    },
    {
      // 开局给展开态、写回走「收起」这一向：布尔属性真→假两个适配器都表达得出来
      name: '受控 open：点 trigger 只发意图不自改状态，宿主写回后才跟着走',
      spec: { apg: APG },
      props: { ...BASE_PROPS, open: true },
      steps: [
        // 焦点域过一拍才把焦点送进聚焦日那一格，先等它落定
        { kind: 'settle', until: { activeElement: 'calendar' } },
        {
          kind: 'click',
          part: 'trigger',
          expect: {
            // 展开态点一下 = 收起意图；受控，所以只发不改
            parts: { content: { hidden: null }, trigger: { 'aria-expanded': 'true' } },
            events: [{ type: 'open-change', detail: { open: false, reason: 'close-trigger' } }],
          },
        },
        {
          kind: 'setProps',
          props: { open: false },
          expect: {
            parts: { content: { hidden: '' }, trigger: { 'aria-expanded': 'false' } },
            // 宿主写回不是新的用户意图，不再发一次
            events: [],
          },
        },
        {
          kind: 'click',
          part: 'trigger',
          expect: {
            // 收起态点一下 = 展开意图；同样只发不改
            parts: { content: { hidden: '' }, trigger: { 'aria-expanded': 'false' } },
            events: [{ type: 'open-change', detail: { open: true } }],
          },
        },
      ],
    },
    {
      name: '受控 value：宿主不写回则两侧都纹丝不动，回调照发；写回才跟着走',
      spec: { apg: APG },
      props: { locale: LOCALE, timeZone: 'UTC', value: [START, END], defaultOpen: true },
      steps: [
        {
          kind: 'raw',
          why: '格子与段位都是内嵌解剖的部件',
          run: async (ctx) => {
            await pickDay(ctx, '2024-02-05')
            await pickDay(ctx, '2024-02-08')
            expectTexts(ctx.doc, ['2024', '02', '10'], '受控且宿主未写回：起点段位不该自作主张', 0)
            expectTexts(ctx.doc, ['2024', '02', '20'], '受控且宿主未写回：终点段位不该自作主张', 1)
            expectRange(ctx.doc, START, END, '受控且宿主未写回：值不该动')
          },
          expect: {
            // 只有值受控；开合走 defaultOpen，closeOnSelect 照常收起并发 open-change
            parts: { content: { hidden: '' } },
            events: [
              { type: 'value-change', detail: { value: ['2024-02-05', '2024-02-08'] } },
              { type: 'open-change', detail: { open: false, reason: 'selection' } },
            ],
          },
        },
        {
          kind: 'setProps',
          props: { value: ['2024-02-05', '2024-02-08'] },
        },
        {
          kind: 'raw',
          why: '同上',
          run: ({ doc }) => {
            expectTexts(doc, ['2024', '02', '05'], '宿主写回后起点跟着走', 0)
            expectTexts(doc, ['2024', '02', '08'], '宿主写回后终点跟着走', 1)
            expectRange(doc, '2024-02-05', '2024-02-08', '宿主写回后值跟着走')
          },
        },
      ],
    },
    {
      name: 'locale 同时决定周首日与段序：两组段位换个 locale 就换一副面孔',
      spec: { apg: APG },
      props: { ...BASE_PROPS, locale: 'en-US' },
      steps: [
        {
          kind: 'raw',
          why: '段位是内嵌分段输入的部件',
          run: ({ doc }) => {
            for (const group of [0, 1]) {
              const [first, second, third] = segments(doc, group)
              if (first?.getAttribute('data-segment') !== 'month'
                || second?.getAttribute('data-segment') !== 'day'
                || third?.getAttribute('data-segment') !== 'year') {
                throw new Error(`第 ${group} 组在 en-US 下的段序应是月、日、年`)
              }
            }
            expectTexts(doc, ['02', '10', '2024'], 'en-US 下起点逐段按月日年显示', 0)
            expectTexts(doc, ['02', '20', '2024'], 'en-US 下终点逐段按月日年显示', 1)
          },
        },
      ],
    },
    {
      name: 'min / max 转给日历：界外的日子转 aria-disabled 且点不动，也起不了头',
      spec: { apg: APG },
      props: { ...BASE_PROPS, min: '2024-02-05' },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'raw',
          why: '格子是内嵌日历的部件',
          run: async (ctx) => {
            if (cellTrigger(ctx.doc, '2024-02-04').getAttribute('aria-disabled') !== 'true')
              throw new Error('min 之前的日子该转 aria-disabled')
            if (cellTrigger(ctx.doc, '2024-02-06').getAttribute('aria-disabled') !== 'false')
              throw new Error('界内的日子不该被禁用')
            await pickDay(ctx, '2024-02-04')
            await pickDay(ctx, '2024-02-06')
            // 头一下按在界外落不了起点，第二下才是起点：两端仍是默认值
            expectRange(ctx.doc, START, END, '界外的日子点不动值')
          },
          expect: { events: [] },
        },
      ],
    },

    {
      name: 'Space / Enter 按住与触屏按下：触发钮与清空钮投影 data-pressed，抬起、失焦或指针取消撤下；按住本身不开合也不清值',
      spec: { adr: 'press-channel' },
      covers: ['date-range-picker.kbd.press'],
      // 日历钮与清空钮不同屏：有值时皮肤把日历钮让位给清空钮（display:none，接不住焦点），
      // 先在空值下按日历钮，再由宿主写回值让清空钮上场
      props: { locale: LOCALE, timeZone: 'UTC' },
      steps: [
        heldPress('date-range-picker', 'trigger'),
        { kind: 'setProps', props: { value: [START, END] } },
        { kind: 'settle', until: { attr: { part: 'clear-trigger', name: 'hidden', value: null } } },
        // 清空钮不占 Tab 位，键盘这一路只在焦点落到它身上时有面；共享步骤先把焦点送进字段盒让钮显出，再送到钮上
        heldPress('date-range-picker', 'clear-trigger', { revealWithin: 'control' }),
        {
          kind: 'settle',
          until: { attr: { part: 'clear-trigger', name: 'data-pressed', value: null } },
          expect: { parts: { 'content': { hidden: '' }, 'trigger': { 'data-pressed': null }, 'clear-trigger': { hidden: null } }, events: [] },
        },
      ],
    },
    {
      name: '展开后快捷选项触屏按下投影 data-pressed，抬起或指针取消撤下（Enter 在 keydown 即写值收起，键盘那一路没有可见的按住帧）',
      spec: { adr: 'press-channel' },
      covers: ['date-range-picker.kbd.press'],
      fixture: presetGroupFixture,
      props: { ...BASE_PROPS, presets: [...PRESETS] },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'hidden', value: null } } },
        heldPress('date-range-picker', 'preset', { value: '2024-02-01/2024-02-10', keyboardHost: null }),
        {
          kind: 'settle',
          until: { attr: { part: 'preset', name: 'data-pressed', value: null } },
          expect: { parts: { content: { hidden: null } } },
        },
      ],
    },
    {
      name: '禁用时触发钮、清空钮与快捷选项都不进入按压面；只读时触发钮照常有回执，其余不进',
      spec: { adr: 'press-channel' },
      fixture: base => presetGroupFixture(base, PRESETS_MIXED),
      props: { ...BASE_PROPS, presets: [...PRESETS_MIXED] },
      steps: [
        // 不用 defaultOpen 起手：那条路两个适配器的挂载落焦时序本就有差；先展开再转禁用，浮层留在原地
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'hidden', value: null } } },
        { kind: 'setProps', props: { disabled: true }, expect: { parts: { root: { 'data-disabled': '' } } } },
        heldPressIgnored('date-range-picker', 'trigger', '禁用时触发钮原生 disabled，不接受按压'),
        heldPressIgnored('date-range-picker', 'clear-trigger', '禁用时清空钮藏着，不接受按压'),
        heldPressIgnored('date-range-picker', 'preset', '禁用时快捷选项 aria-disabled，不接受按压', { value: '2024-02-01/2024-02-10', keyboardHost: null }),
        { kind: 'setProps', props: { disabled: false, readOnly: true }, expect: { parts: { root: { 'data-readonly': '' } } } },
        heldPressIgnored('date-range-picker', 'clear-trigger', '只读时清空钮藏着，不接受按压'),
        heldPressIgnored('date-range-picker', 'preset', '只读时快捷选项写不了值，不接受按压', { value: '2024-02-01/2024-02-10', keyboardHost: null }),
        heldPress('date-range-picker', 'trigger'),
      ],
    },
    {
      name: '按不下去的快捷选项（单日、作者禁用）不进入按压面',
      spec: { adr: 'press-channel' },
      fixture: base => presetGroupFixture(base, PRESETS_MIXED),
      props: { ...BASE_PROPS, presets: [...PRESETS_MIXED] },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'hidden', value: null } } },
        heldPressIgnored('date-range-picker', 'preset', '单日的快捷选项不成一对，不接受按压', { value: '2024-02-15', keyboardHost: null }),
        heldPressIgnored('date-range-picker', 'preset', '作者禁用的快捷选项不接受按压', { value: '2024-02-20/2024-02-29', keyboardHost: null }),
      ],
    },
    {
      name: 'firstDayOfWeek 交给内嵌日历：写 0 时压过 zh-CN 的星期一，表头第一列读作星期日',
      spec: { apg: APG },
      props: { ...BASE_PROPS, firstDayOfWeek: 0 },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'hidden', value: null } } },
        {
          kind: 'raw',
          why: '表头列戴的是内嵌日历的 scope，按本组件的 scope 采不进快照',
          run: ({ doc }) => {
            const first = doc.querySelector<HTMLElement>(`${CALENDAR}[data-part="week-day"]`)
            if (first?.getAttribute('aria-label') !== '星期日')
              throw new Error(`表头第一列该读作星期日，实际是 ${first?.getAttribute('aria-label')}`)
          },
        },
      ],
    },
    {
      name: 'clearable 写 false：有值也不露清空钮、标准结构不铺；改回 true 即铺出并露面',
      spec: { apg: APG },
      fixture: (): FixtureNode => ({ part: 'root', defaultStructure: true }),
      props: { label: '有效期', ...BASE_PROPS, clearable: false },
      initial: { counts: { 'clear-trigger': 0 } },
      steps: [
        { kind: 'setProps', props: { clearable: true }, expect: { parts: { 'clear-trigger': { hidden: null } } } },
      ],
    },
    {
      name: '作者不写结构：三端都照 dateRangePickerStructure 铺出标题、起止两组段与分隔符、两颗钮、两份表单影子与浮层里的日历',
      spec: { apg: APG },
      fixture: (): FixtureNode => ({ part: 'root', defaultStructure: true }),
      props: { ...BASE_PROPS, label: '有效期', name: 'period' },
      initial: {
        order: ['root', 'label', 'control', 'segment-group[0]', 'range-separator', 'segment-group[1]', 'clear-trigger', 'trigger', 'positioner', 'content', 'calendar'],
        counts: { 'preset-group': 0, 'column-group': 0, 'footer': 0 },
        parts: {
          'segment-group[0]': { 'role': 'group', 'data-index': '0' },
          'segment-group[1]': { 'role': 'group', 'data-index': '1' },
          'trigger': { 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
          'content': { hidden: '' },
        },
      },
      steps: [
        {
          kind: 'raw',
          why: '段位、日历格与表单影子戴的是分段输入与内嵌日历的 scope，按本组件的 scope 采不进快照',
          run: ({ doc }) => {
            expectRange(doc, START, END, '默认值落进两组段与两份表单影子')
            const texts = [0, 1].map(group => segmentGroupAt(doc, group).textContent)
            if (texts.join('|') !== '2024/02/10|2024/02/20')
              throw new Error(`两组段期望读作 2024/02/10 与 2024/02/20，实际 ${JSON.stringify(texts)}`)
            const separator = doc.querySelector('[data-scope="date-range-picker"][data-part="range-separator"]')?.textContent
            if (separator !== '-')
              throw new Error(`分隔符期望 "-"，实际 ${JSON.stringify(separator)}`)
            // fixedWeeks 缺省开启：恒六行
            const cells = doc.querySelectorAll(`${CALENDAR}[data-part="cell"]`).length
            if (cells !== 6 * 7)
              throw new Error(`日历期望铺 42 格，实际 ${cells}`)
            for (const part of ['prev-year-trigger', 'prev-trigger', 'next-trigger', 'next-year-trigger', 'heading-year-trigger', 'heading-month-trigger']) {
              if (doc.querySelectorAll(`${CALENDAR}[data-part="${part}"]`).length !== 1)
                throw new Error(`标题栏期望有一颗 ${part}`)
            }
          },
        },
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'hidden', value: null } } },
        {
          kind: 'raw',
          why: '先后点两天写成一段区间，再看两组段与表单影子跟上',
          run: async (ctx) => {
            await pickDay(ctx, '2024-02-05')
            await pickDay(ctx, '2024-02-12')
            expectRange(ctx.doc, '2024-02-05', '2024-02-12', '点选的两天落进起止两端')
          },
        },
      ],
    },
    {
      name: '作者不写结构（快捷选项与时间）：浮层里先铺快捷选项列，日历之后是起止两组时间列与底栏的确认钮',
      spec: { apg: APG },
      fixture: (): FixtureNode => ({ part: 'root', defaultStructure: true }),
      // 确认钮的文字由作者经 translations 改写，生成的结构照改写后的那份填；两组小标题取缺省语言包
      props: { ...BASE_PROPS, presets: [...PRESETS], showTime: true, translations: { confirmTrigger: '确定' }, label: '有效期' },
      initial: {
        counts: { 'preset-group': 1, 'preset': PRESETS.length, 'calendar': 1, 'column-group': 2, 'column-group-label': 2, 'time-column': 4, 'time-item': (24 + 60) * 2, 'footer': 1, 'confirm-trigger': 1 },
        parts: {
          'column-group[0]': { 'role': 'group', 'data-index': '0' },
          'column-group[1]': { 'role': 'group', 'data-index': '1' },
        },
      },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'hidden', value: null } } },
        {
          kind: 'raw',
          why: '快捷选项、小标题与确认钮的文字不进属性快照',
          run: ({ doc }) => {
            const presets = presetItems(doc).map(el => el.textContent)
            if (presets.join('|') !== PRESETS.map(preset => preset.label).join('|'))
              throw new Error(`快捷选项期望 [${PRESETS.map(preset => preset.label).join(',')}]，实际 [${presets.join(',')}]`)
            const content = doc.querySelector('[data-scope="date-range-picker"][data-part="content"]')
            // 滚动面旁的竖条也是 content 的子节点（戴竖条自己的 scope），只数本组件的部件
            const order = [...(content?.children ?? [])].filter(el => el.getAttribute('data-scope') === 'date-range-picker').map(el => el.getAttribute('data-part'))
            if (order.join('|') !== 'preset-group|calendar|column-group|column-group|footer')
              throw new Error(`浮层里的次序期望快捷选项、日历、两组时间、底栏，实际 [${order.join(',')}]`)
            const labels = [...doc.querySelectorAll('[data-scope="date-range-picker"][data-part="column-group-label"]')].map(el => el.textContent)
            if (labels.join('|') !== 'Start time|End time')
              throw new Error(`两组小标题期望 Start time 与 End time，实际 [${labels.join(',')}]`)
            const confirm = doc.querySelector('[data-scope="date-range-picker"][data-part="confirm-trigger"]')?.textContent
            if (confirm !== '确定')
              throw new Error(`确认钮期望显示 "确定"，实际 ${JSON.stringify(confirm)}`)
          },
        },
      ],
    },
  ],
}
