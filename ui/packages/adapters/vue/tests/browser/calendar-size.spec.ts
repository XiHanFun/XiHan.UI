// 日历的尺寸档：日期格的圆、星期行与字号、标题栏的翻页钮随 sm / md / lg 换档，md 与不写 size 一致。
// 判据是皮肤算出来的盒尺寸与字号，jsdom 不给这些。
import type { App } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h } from 'vue'
import * as Vue from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  app = null
  host?.remove()
  host = null
})

interface Day { start: string, day: number }
interface WeekDay { value: string }

/** 两个日历的部件同名，只差前缀：按前缀取一套，铺标题栏的下一月钮、星期行与日期网格。 */
function mount(prefix: 'XhCalendarPicker' | 'XhCalendarRangePicker', props: Record<string, unknown>): void {
  const c = (part: string): any => (Vue as Record<string, unknown>)[`${prefix}${part}`]
  host = document.createElement('div')
  // 宿主按内容收缩：列宽由列宽下限撑出，量得到档位
  host.style.display = 'inline-block'
  document.body.append(host)
  app = createApp({
    setup: () => () => h(c('Root'), { locale: 'zh-CN', timeZone: 'UTC', ...props }, {
      default: ({ weeks, weekDays }: { weeks: Day[][], weekDays: WeekDay[] }) => [
        h(c('Header'), null, () => [h(c('Heading')), h(c('NextTrigger'), { 'aria-label': '下个月' })]),
        h(c('Grid'), null, () => [
          h(c('GridHead'), null, () => h(c('WeekRow'), null, () => weekDays.map(day => h(c('WeekDay'), { key: day.value, value: day.value })))),
          h(c('GridBody'), null, () => weeks.map(week => h(c('WeekRow'), { key: week[0]!.start }, () => week.map(day =>
            h(c('Cell'), { key: day.start, value: day.start }, () => h(c('CellTrigger'), null, () => String(day.day))))))),
        ]),
      ],
    }),
  })
  app.mount(host)
}

function unmount(): void {
  app?.unmount()
  host?.remove()
  app = null
  host = null
}

/** 令牌在文档上的取值（px）。 */
function token(name: string): number {
  const probe = document.createElement('div')
  probe.style.inlineSize = `var(${name})`
  document.body.append(probe)
  const width = probe.getBoundingClientRect().width
  probe.remove()
  return width
}

function measure(scope: string): { col: number, cell: number, nav: number, font: number } {
  const trigger = document.querySelector<HTMLElement>(`[data-scope="${scope}"][data-part="cell-trigger"]`)!
  const nav = document.querySelector<HTMLElement>(`[data-scope="${scope}"][data-part="next-trigger"]`)!
  return {
    col: trigger.parentElement!.getBoundingClientRect().width,
    cell: trigger.getBoundingClientRect().width,
    nav: nav.getBoundingClientRect().height,
    font: Number.parseFloat(getComputedStyle(trigger).fontSize),
  }
}

const CASES = [
  ['calendar-picker', 'XhCalendarPicker', { defaultValue: '2026-07-15' }],
  ['calendar-range-picker', 'XhCalendarRangePicker', { defaultValue: ['2026-07-10', '2026-07-15'] }],
] as const

describe.each(CASES)('%s 的尺寸档', (scope, prefix, value) => {
  it('列宽、日期格的圆、翻页钮与字号随档换，md 与不写 size 一致', () => {
    mount(prefix, value)
    const base = measure(scope)
    unmount()

    const tiers = {} as Record<'sm' | 'md' | 'lg', ReturnType<typeof measure>>
    for (const size of ['sm', 'md', 'lg'] as const) {
      mount(prefix, { ...value, size })
      tiers[size] = measure(scope)
      unmount()
    }

    expect(tiers.md).toEqual(base)
    expect(tiers.sm.col).toBeCloseTo(token('--xh-control-h-sm'), 1)
    expect(tiers.md.col).toBeCloseTo(token('--xh-control-h-md'), 1)
    expect(tiers.lg.col).toBeCloseTo(token('--xh-control-h-lg'), 1)
    // 日期格是可点目标：sm 的圆不小于细指针下限，与 md 同尺
    expect(tiers.sm.cell).toBeCloseTo(token('--xh-control-action-size'), 1)
    expect(tiers.md.cell).toBeCloseTo(token('--xh-control-action-size'), 1)
    expect(tiers.lg.cell).toBeCloseTo(token('--xh-chip-h-lg'), 1)
    // 翻页钮：sm 与 md 都是 xs 档（control-action-size），lg 升到 sm 档（与 chip-h-lg 同高）
    expect(tiers.sm.nav).toBeCloseTo(token('--xh-control-action-size'), 1)
    expect(tiers.md.nav).toBeCloseTo(token('--xh-control-action-size'), 1)
    expect(tiers.lg.nav).toBeCloseTo(token('--xh-chip-h-lg'), 1)
    expect(tiers.sm.font).toBeLessThan(tiers.md.font)
    expect(tiers.lg.font).toBeGreaterThan(tiers.md.font)
  })
})
