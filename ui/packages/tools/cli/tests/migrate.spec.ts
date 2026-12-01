import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { runCli } from '../src/cli'
import { dialectOf, migrateSource } from '../src/migrate'
import { migrationsBetween } from '../src/migrations'

const V5 = migrationsBetween(4, 5)
const V6 = migrationsBetween(5, 6)
const UI = fileURLToPath(new URL('../../../../', import.meta.url))
const DEMOS = join(UI, '..', 'docs', '.vitepress', 'demos')
const REACT = join(UI, 'packages', 'adapters', 'react')

describe('migrate：4.x → 5.0', () => {
  it('导入搬家与改名：颜色、快捷键改从 core 引入，令牌的颜色函数换新名，没起别名的用处一起改', () => {
    const source = [
      `import type { HeatmapCellDetails } from '@xihan-ui/headless'`,
      `import { colorParse, connectHeatmap, formatHotkey } from '@xihan-ui/headless'`,
      `import { type Oklch, parseColorToOklch } from '@xihan-ui/tokens'`,
      `const c: Oklch | null = parseColorToOklch('red')`,
      `export const f = (d: HeatmapCellDetails) => [d, c, colorParse('#fff'), formatHotkey('mod+k'), connectHeatmap]`,
    ].join('\n')
    const { text } = migrateSource(source, 'script', V5)
    expect(text).toBe([
      `import type { HeatmapDatumDetails } from '@xihan-ui/headless'`,
      `import { connectHeatmap } from '@xihan-ui/headless'`,
      `import { formatHotkey } from '@xihan-ui/core/hotkey'`,
      `import { colorParse } from '@xihan-ui/core/color'`,
      `import { type ColorOklch, colorParseOklch } from '@xihan-ui/core/color'`,
      `const c: ColorOklch | null = colorParseOklch('red')`,
      `export const f = (d: HeatmapDatumDetails) => [d, c, colorParse('#fff'), formatHotkey('mod+k'), connectHeatmap]`,
    ].join('\n'))
  })

  it('jSX：事件按组件改名，布尔开关换成取值，写了表达式的报出来', () => {
    const source = [
      `import { XhHeatmapRoot, XhMenuRoot, XhPopconfirmRoot, XhTableRoot, XhTreeRoot, XhSelectRoot } from '@xihan-ui/react'`,
      `<XhHeatmapRoot onCellPress={go} onCellFocus={go} />`,
      `<XhMenuRoot onSelect={run} />`,
      `<XhPopconfirmRoot onCancel={undo} />`,
      `<XhTreeRoot multiple />`,
      `<XhTreeRoot multiple={false} />`,
      `<XhTreeRoot multiple={multi} />`,
      `<XhTableRoot footer data={rows} />`,
      `<XhSelectRoot multiple onSelect={keep} />`,
    ].join('\n')
    const result = migrateSource(source, 'jsx', V5)
    expect(result.text.split('\n').slice(1)).toEqual([
      `<XhHeatmapRoot onDatumPress={go} onCellFocus={go} />`,
      `<XhMenuRoot onItemSelect={run} />`,
      `<XhPopconfirmRoot onCancelPress={undo} />`,
      `<XhTreeRoot selectionMode="multiple" />`,
      `<XhTreeRoot />`,
      `<XhTreeRoot multiple={multi} />`,
      `<XhTableRoot footerRows={1} data={rows} />`,
      // 选择器的 multiple 与原生 onSelect 不归这几条规则管
      `<XhSelectRoot multiple onSelect={keep} />`,
    ])
    expect(result.findings).toEqual([
      { line: 2, message: 'heatmap 的 onCellFocus 在 5.0 删除了，按更新日志改写' },
      { line: 7, message: 'multiple 写了表达式：改成 selectionMode，开着时取 "multiple"，关着时不写' },
    ])
  })

  it('vue 模板：短横线写法与 @ 事件一起改', () => {
    const source = [
      `<script setup lang="ts">`,
      `import { XhTreeRoot } from '@xihan-ui/vue'`,
      `</script>`,
      `<template>`,
      `  <XhTreeRoot multiple />`,
      `  <xh-tree-root :multiple="false" />`,
      `  <XhMenuRoot @select="run" />`,
      `  <XhHeatmapRoot @cell-press.stop="go" />`,
      `  <XhTableRoot footer />`,
      `</template>`,
    ].join('\n')
    expect(migrateSource(source, 'vue', V5).text.split('\n').slice(4, 9)).toEqual([
      `  <XhTreeRoot selection-mode="multiple" />`,
      `  <xh-tree-root />`,
      `  <XhMenuRoot @item-select="run" />`,
      `  <XhHeatmapRoot @datum-press.stop="go" />`,
      `  <XhTableRoot :footer-rows="1" />`,
    ])
  })

  it('web Components：只在元素上改的 attribute、独特事件的监听直接改，与原生同名的事件报出来', () => {
    const source = [
      `<xh-dialog role="alertdialog"><div data-xh-part="content"></div></xh-dialog>`,
      `<xh-notification-item title="已保存"></xh-notification-item>`,
      `<xh-table footer></xh-table>`,
      `<xh-menu></xh-menu>`,
      `<script type="module">`,
      `  heatmap.addEventListener('cell-press', go)`,
      `  menu.addEventListener('select', run)`,
      `</script>`,
    ].join('\n')
    const result = migrateSource(source, 'html', V5)
    expect(result.text.split('\n').slice(0, 6)).toEqual([
      `<xh-dialog dialog-role="alertdialog"><div data-xh-part="content"></div></xh-dialog>`,
      `<xh-notification-item title-text="已保存"></xh-notification-item>`,
      `<xh-table footer-rows="1"></xh-table>`,
      `<xh-menu></xh-menu>`,
      `<script type="module">`,
      `  heatmap.addEventListener('datum-press', go)`,
    ])
    expect(result.findings.map(f => f.line)).toEqual([7])
  })

  it('vue 里的 xh- 短横线标签是框架组件：只改 Web Components 的那几条不碰它', () => {
    const source = `<template><xh-notification-item title="已保存" /></template>`
    expect(migrateSource(source, 'vue', V5).text).toBe(source)
  })

  it('删掉的覆盖槽报出位置；没提到本库的文件原样跳过', () => {
    const css = `.x { --xh-command-list-busy-opacity: 0.5; }`
    expect(migrateSource(css, 'css', V5).findings).toEqual([{ line: 1, message: '--xh-command-list-busy-opacity 在 5.0 删除了，按更新日志改写' }])
    const plain = `export const select = (onSelect: () => void) => onSelect()`
    expect(migrateSource(plain, 'script', V5)).toEqual({ text: plain, edits: 0, findings: [] })
  })

  it('已经是 5.0 写法的代码迁一遍原样不动', () => {
    const source = [
      `import { colorParse } from '@xihan-ui/core/color'`,
      `import { XhHeatmapRoot, XhMenuRoot, XhTreeRoot } from '@xihan-ui/react'`,
      `<XhHeatmapRoot onDatumPress={go} />`,
      `<XhMenuRoot onItemSelect={run} />`,
      `<XhTreeRoot selectionMode="multiple" />`,
    ].join('\n')
    expect(migrateSource(source, 'jsx', V5)).toEqual({ text: source, edits: 0, findings: [] })
  })
})

describe('migrate：5.x → 6.0', () => {
  it('导入与导出名：isTypingTarget 改从 core 引入，类型、常量、读钩子与子路径换新名，用处一起改', () => {
    const source = [
      `import type { DrawerSide, GridCols, TreeMove } from '@xihan-ui/headless'`,
      `import { connectDrawer, DRAWER_DEFAULT_SIDE, isTypingTarget } from '@xihan-ui/headless'`,
      `import type { FormCallbacks } from '@xihan-ui/vue'`,
      `import { useNotificationContextOptional, useTimelineItem } from '@xihan-ui/vue'`,
      `import { xihanUiBanner } from '@xihan-ui/core/vite'`,
      `import { createLitRuntime } from '@xihan-ui/web-components'`,
      `import '@xihan-ui/styles/undefined.css'`,
      `export const side: DrawerSide = DRAWER_DEFAULT_SIDE`,
      `export const uses = [connectDrawer, isTypingTarget, useNotificationContextOptional, useTimelineItem, xihanUiBanner, createLitRuntime]`,
      `export type Kept = [GridCols, TreeMove, FormCallbacks]`,
    ].join('\n')
    const result = migrateSource(source, 'script', V6)
    expect(result.text).toBe([
      `import type { DrawerPlacement, GridColumns, TreeNodeMoveDetails } from '@xihan-ui/headless'`,
      `import { connectDrawer, DRAWER_DEFAULT_PLACEMENT } from '@xihan-ui/headless'`,
      `import { isTypingTarget } from '@xihan-ui/core/hotkey'`,
      `import type { FormNotifiers } from '@xihan-ui/vue'`,
      `import { useOptionalNotificationContext, useTimelineItemContext } from '@xihan-ui/vue'`,
      `import { xihanUIBanner } from '@xihan-ui/core/vite'`,
      `import { createElementRuntime } from '@xihan-ui/web-components'`,
      `import '@xihan-ui/styles/not-defined.css'`,
      `export const side: DrawerPlacement = DRAWER_DEFAULT_PLACEMENT`,
      `export const uses = [connectDrawer, isTypingTarget, useOptionalNotificationContext, useTimelineItemContext, xihanUIBanner, createElementRuntime]`,
      `export type Kept = [GridColumns, TreeNodeMoveDetails, FormNotifiers]`,
    ].join('\n'))
    expect(result.findings).toEqual([])
  })

  it('jSX：属性与事件按组件改名，布尔开关换成取值；取值形状变了的只报出来', () => {
    const source = [
      `import { XhAvatarGroupRoot, XhDatePickerRoot, XhToggleGroupRoot } from '@xihan-ui/react'`,
      `<XhAvatarGroupRoot max={3} />`,
      `<XhCheckboxGroupRoot min={1} max={2} />`,
      `<XhScrollAreaRoot type="hover" />`,
      `<XhTimestamp type="relative" />`,
      `<XhCartesianChartRoot pending={busy} />`,
      `<XhDrawerRoot side="left" pending />`,
      `<XhTreeRoot nodeDraggable allowDrop={can} />`,
      `<XhFileUploadRoot allowDrop />`,
      `<XhCodeViewRoot filename="a.ts" onClampToggle={fold} />`,
      `<XhInfiniteScrollRoot onLoad={more} />`,
      `<XhKbd onHotKey={run} />`,
      `<XhVirtualizerRoot horizontal />`,
      `<XhVirtualizerRoot horizontal={false} />`,
      `<XhToggleGroupRoot disallowEmpty separators />`,
      `<XhToggleGroupRoot disallowEmpty={strict} />`,
      `<XhDatePickerRoot selectionMode="multiple" />`,
      `<XhButton aria-label="关闭" type="submit" />`,
      `<XhSelectRoot max={3} onLoad={keep} />`,
    ].join('\n')
    const result = migrateSource(source, 'jsx', V6)
    expect(result.text.split('\n').slice(1)).toEqual([
      `<XhAvatarGroupRoot maxVisible={3} />`,
      `<XhCheckboxGroupRoot minSelected={1} maxSelected={2} />`,
      `<XhScrollAreaRoot revealMode="hover" />`,
      `<XhTimestamp display="relative" />`,
      `<XhCartesianChartRoot loading={busy} />`,
      // Drawer 的 pending 是确认门，只有图表的改名
      `<XhDrawerRoot placement="left" pending />`,
      `<XhTreeRoot nodeReorderable allowNodeDrop={can} />`,
      // 同名的 allowDrop 在两个组件上各改各的
      `<XhFileUploadRoot droppable />`,
      `<XhCodeViewRoot fileName="a.ts" onClampedChange={fold} />`,
      `<XhInfiniteScrollRoot onLoadMore={more} />`,
      `<XhKbd onHotkey={run} />`,
      `<XhVirtualizerRoot orientation="horizontal" />`,
      `<XhVirtualizerRoot />`,
      `<XhToggleGroupRoot allowEmpty={false} split />`,
      `<XhToggleGroupRoot disallowEmpty={strict} />`,
      `<XhDatePickerRoot selectionMode="multiple" />`,
      // 标签上的 aria-label 是原生特性，不随连接层的 ariaLabel 报删除；别的组件上同名的 max、onLoad 不归这几条规则管
      `<XhButton aria-label="关闭" type="submit" />`,
      `<XhSelectRoot max={3} onLoad={keep} />`,
    ])
    expect(result.findings).toEqual([
      { line: 16, message: 'disallowEmpty 写了表达式：改成 allowEmpty，开着时取 false，关着时不写' },
      { line: 17, message: 'DatePicker、TimePicker、ColorPicker、CalendarPicker 的 selectionMode 删除：selectionMode="multiple" 改写 multiple，selectionMode="single" 直接去掉' },
      { line: 17, message: 'date-picker 的 selectionMode 在 6.0 删除了，按更新日志改写' },
    ])
  })

  it('vue 模板：短横线写法、@ 事件与部件组件一起改，样式块里的覆盖槽与状态属性跟着改', () => {
    const source = [
      `<script setup lang="ts">`,
      `import { XhGridRoot } from '@xihan-ui/vue'`,
      `</script>`,
      `<template>`,
      `  <XhGridRoot :cols="3" ruled />`,
      `  <xh-avatar-group-root :max="3" />`,
      `  <XhMenuRoot :hover-open-delay="100" :hover-close-delay="200" />`,
      `  <XhTooltipProvider :skip-delay-duration="500" />`,
      `  <XhInfiniteScrollRoot @load="more" />`,
      `  <XhKbd @hot-key.prevent="run" />`,
      `  <XhLayoutSider @sider-breakpoint="fold" />`,
      `  <XhToggleGroupRoot disallow-empty />`,
      `  <XhToggleGroupRoot :disallow-empty="false" />`,
      `  <XhRadioGroupRoot block />`,
      `  <XhCodeViewFilename />`,
      `  <XhTabsRoot variant="segment" />`,
      `</template>`,
      `<style>`,
      `.x { --xh-button-bg-active: red; }`,
      `[data-scope='grid'][data-cols='3'] { gap: 0 }`,
      `</style>`,
    ].join('\n')
    const result = migrateSource(source, 'vue', V6)
    expect(result.text.split('\n').slice(4)).toEqual([
      `  <XhGridRoot :columns="3" split />`,
      `  <xh-avatar-group-root :max-visible="3" />`,
      `  <XhMenuRoot :open-delay="100" :close-delay="200" />`,
      `  <XhTooltipProvider :skip-delay="500" />`,
      `  <XhInfiniteScrollRoot @load-more="more" />`,
      `  <XhKbd @hotkey.prevent="run" />`,
      `  <XhLayoutSider @sider-breakpoint-change="fold" />`,
      `  <XhToggleGroupRoot :allow-empty="false" />`,
      `  <XhToggleGroupRoot />`,
      `  <XhRadioGroupRoot full-width />`,
      `  <XhCodeViewFileName />`,
      `  <XhTabsRoot variant="segment" />`,
      `</template>`,
      `<style>`,
      `.x { --xh-button-bg-pressed: red; }`,
      `[data-scope='grid'][data-columns='3'] { gap: 0 }`,
      `</style>`,
    ])
    expect(result.findings).toEqual([
      { line: 16, message: 'Tabs 的形态值 segment 改叫 segmented：variant="segment" 改写 variant="segmented"' },
    ])
  })

  it('web Components：attribute、作者写的部件与独特事件的监听直接改；反过来说的开关与原生同名的 load 报出来', () => {
    const source = [
      `<xh-drawer side="left"><div data-xh-part="content"></div></xh-drawer>`,
      `<xh-grid cols="3" ruled></xh-grid>`,
      `<xh-timer start-ms="60000" target-ms="0"></xh-timer>`,
      `<xh-scroll-area type="hover"></xh-scroll-area>`,
      `<xh-tooltip-provider skip-delay-duration="500"></xh-tooltip-provider>`,
      `<xh-toggle-group disallow-empty></xh-toggle-group>`,
      `<xh-virtualizer horizontal></xh-virtualizer>`,
      `<xh-citation><button data-xh-part="dismiss-trigger"></button></xh-citation>`,
      `<xh-code-view filename="a.ts"><span data-xh-part="filename"></span></xh-code-view>`,
      `<xh-kbd enabled="false"></xh-kbd>`,
      `<xh-infinite-scroll></xh-infinite-scroll>`,
      `<script type="module">`,
      `  view.addEventListener('clamp-toggle', fold)`,
      `  kbd.addEventListener('hot-key', run)`,
      `  layout.addEventListener('sider-breakpoint', collapse)`,
      `  scroll.addEventListener('load', more)`,
      `</script>`,
    ].join('\n')
    const result = migrateSource(source, 'html', V6)
    expect(result.text.split('\n')).toEqual([
      `<xh-drawer placement="left"><div data-xh-part="content"></div></xh-drawer>`,
      `<xh-grid columns="3" split></xh-grid>`,
      `<xh-timer start-value="60000" target-value="0"></xh-timer>`,
      `<xh-scroll-area reveal-mode="hover"></xh-scroll-area>`,
      `<xh-tooltip-provider skip-delay="500"></xh-tooltip-provider>`,
      `<xh-toggle-group allow-empty="false"></xh-toggle-group>`,
      `<xh-virtualizer orientation="horizontal"></xh-virtualizer>`,
      `<xh-citation><button data-xh-part="close-trigger"></button></xh-citation>`,
      `<xh-code-view file-name="a.ts"><span data-xh-part="file-name"></span></xh-code-view>`,
      `<xh-kbd enabled="false"></xh-kbd>`,
      `<xh-infinite-scroll></xh-infinite-scroll>`,
      `<script type="module">`,
      `  view.addEventListener('clamped-change', fold)`,
      `  kbd.addEventListener('hotkey', run)`,
      `  layout.addEventListener('sider-breakpoint-change', collapse)`,
      `  scroll.addEventListener('load', more)`,
      `</script>`,
    ])
    expect(result.findings).toEqual([
      { line: 10, message: 'Kbd 的 enabled 删除，改为反过来的 disabled：enabled={false} 改写 disabled，写成真的直接去掉' },
      { line: 10, message: 'kbd 的 enabled 在 6.0 删除了，按更新日志改写' },
      { line: 16, message: 'infinite-scroll 的 load 事件改名 load-more；这里监听的若是这些元素，改成 \'load-more\'' },
    ])
  })

  it('样式：覆盖槽、令牌、部件与状态属性改名；同名换义的、只在个别组件上改名的与删掉的只报出来', () => {
    const source = [
      `.a { --xh-button-bg-active: red; --xh-tabs-trigger-fg-active: blue; --xh-menu-item-bg-active: gray; }`,
      `.b { --xh-dialog-positioner-padding: 0; --xh-separator-color: red; --xh-reasoning-rail-width: 2px; }`,
      `.c { background: var(--xh-bg-muted); opacity: var(--xh-chart-pending-alpha); color: var(--xh-listbox-item-indicator-fg); }`,
      `.d { --xh-toolbar-item-bg-pressed-hover: red; --xh-toolbar-item-fg-pressed: red; }`,
      `.e { --xh-toolbar-item-bg-pressed: red; }`,
      `.f { --xh-toolbar-item-bg-active: red; }`,
      `.g { --xh-dialog-close-fg-focus: red; fill: var(--xh-chart-ordinal-1); }`,
      `[data-scope='grid'][data-cols='3'], [data-scope='radio-group'][data-block] { gap: 0 }`,
      `[data-scope='log'] [data-dim], .xh-scope-tool-call[data-errored] { opacity: 1 }`,
      `[data-scope='citation'][data-part='dismiss-trigger'], .xh-scope-code-view[data-part='filename'] { color: red }`,
      `[data-scope='drawer'][data-part='content'][data-side='left'] { inset: 0 }`,
      `[data-scope='transfer'][data-side='source'] { inset: 0 }`,
    ].join('\n')
    const result = migrateSource(source, 'css', V6)
    expect(result.text.split('\n')).toEqual([
      // 同是 -active：按下、当前项、展开路径各换各的词
      `.a { --xh-button-bg-pressed: red; --xh-tabs-trigger-fg-current: blue; --xh-menu-item-bg-open: gray; }`,
      `.b { --xh-dialog-positioner-p: 0; --xh-separator-bg: red; --xh-reasoning-rail-thickness: 2px; }`,
      `.c { background: var(--xh-bg-subtle); opacity: var(--xh-chart-loading-alpha); color: var(--xh-listbox-item-check-fg); }`,
      // Toolbar「开着」的那组里旧名只在 5.x 有的照改
      `.d { --xh-toolbar-item-bg-on-hover: red; --xh-toolbar-item-fg-on: red; }`,
      // -bg-pressed 两版里都有、意思不同，连同接它旧名的 -bg-active 都不动
      `.e { --xh-toolbar-item-bg-pressed: red; }`,
      `.f { --xh-toolbar-item-bg-active: red; }`,
      `.g { --xh-dialog-close-fg-focus: red; fill: var(--xh-chart-ordinal-1); }`,
      `[data-scope='grid'][data-columns='3'], [data-scope='radio-group'][data-full-width] { gap: 0 }`,
      `[data-scope='log'] [data-faint], .xh-scope-tool-call[data-error] { opacity: 1 }`,
      `[data-scope='citation'][data-part='close-trigger'], .xh-scope-code-view[data-part='file-name'] { color: red }`,
      // data-side 在 Transfer 等组件上照用，Drawer 的只报不改
      `[data-scope='drawer'][data-part='content'][data-side='left'] { inset: 0 }`,
      `[data-scope='transfer'][data-side='source'] { inset: 0 }`,
    ])
    const toolbar = 'Toolbar 的这两支覆盖槽要按顺序手改：先把原来指「开着」的 --xh-toolbar-item-bg-pressed 改成 --xh-toolbar-item-bg-on，再把 --xh-toolbar-item-bg-active 改成 --xh-toolbar-item-bg-pressed（6.0 里指按下）；已是 6.0 写法的不用动'
    expect(result.findings).toEqual([
      { line: 5, message: toolbar },
      { line: 6, message: toolbar },
      { line: 6, message: '--xh-toolbar-item-bg-active 在 6.0 删除了，按更新日志改写' },
      { line: 7, message: '--xh-chart-ordinal-1 在 6.0 删除了，按更新日志改写' },
      { line: 7, message: '--xh-dialog-close-fg-focus 在 6.0 删除了，按更新日志改写' },
      { line: 11, message: 'Drawer（root 与 content）的 data-side 改名 data-placement，取值不变' },
    ])
  })

  it('机改不了的逐条报出、原文不动：取值形状变了的属性、只在个别组件上改名的状态属性、不在标签上的改名', () => {
    const source = [
      `<XhFloatButtonRoot expandTrigger="hover" />`,
      `<XhAnchorRoot :collection="['intro', 'usage']" />`,
      `<XhAnchorRoot :collection="[{ value: 'intro' }]" />`,
      `<XhTreeRoot selection-mode="multiple" />`,
      `const props = api.getDismissTriggerProps()`,
      `const name = api.getFilenameProps()`,
      `const mounted = select.isContentMounted()`,
      `const kept = select.isContentMounted(present)`,
      `const question = { type: 'multiple', minSelections: 1, maxSelections: 3 }`,
      `const limit = NOTIFICATION_PRESETS.toast.max`,
      `const notify = createNotificationService({ preset: 'toast', max: 3 })`,
      `const bar = createLoadingBarService({ minimum: 30 })`,
      `accordion.textDir = 'rtl'`,
      `.xh-scope-statistic[data-part='trend'][data-direction='up'] { color: green }`,
      `[data-scope='marquee'][data-direction='left'] { color: green }`,
      `[data-scope="filter-builder"] [data-shape='range'] { gap: 0 }`,
      `[data-scope='timestamp'][data-format='relative'] { color: gray }`,
      `[data-scope='tabs'][data-variant='segment'] { gap: 0 }`,
      `[data-scope='tabs'][data-variant='segmented'] { gap: 0 }`,
      `[data-scope='grid-list'][data-part='row'][data-state='checked'] { color: blue }`,
      `[data-scope='grid-list'][data-part='row-selection-indicator'][data-state='checked'] { color: blue }`,
    ].join('\n')
    const result = migrateSource(source, 'vue', V6)
    expect(result.text).toBe(source)
    // 每条取行号与说明的前半句；没列出的行（已是对象的 collection、Tree 的 selectionMode、带参数的 isContentMounted、
    // 别的组件上同名的状态属性、6.0 的取值、GridList 行首的勾选标记）不报
    expect(result.findings.map(finding => `${finding.line} ${finding.message.split(/[：，；]/)[0]}`)).toEqual([
      '1 Cascader、FloatButton 的 expandTrigger 删除',
      '1 float-button 的 expandTrigger 在 6.0 删除了',
      '2 Anchor 的 collection 条目由 id 字符串改为对象',
      '5 Citation 的 api.getDismissTriggerProps() 改名 getCloseTriggerProps()',
      '6 CodeView 的 api.getFilenameProps() 改名 getFileNameProps()',
      '7 SelectApi.isContentMounted() 改为 isContentMounted(present)',
      '9 QuestionFlow 的题目字段改名',
      '10 NOTIFICATION_PRESETS.card.max、.toast.max 改名 .maxVisible',
      '11 createNotificationService 的入参 max 改名 maxVisible',
      '12 createLoadingBarService 的入参 minimum 改名 startValue',
      '13 <xh-accordion> 与 <xh-collapsible> 的 property textDir 改名 direction（写在标签上的 dir 不用改）',
      '14 Statistic 涨跌段的 data-direction 改名 data-trend',
      '16 FilterBuilder 条件取值区的 data-shape 改名 data-operand',
      '17 Timestamp（root）的 data-format 改名 data-display',
      '18 Tabs 的 data-variant="segment" 改为 data-variant="segmented"',
      '20 GridList 的行与行内部件改用 data-selected 表达选中（选中时出现）',
    ])
  })

  it('删掉的导出报出来：收回的泛名、不再出包的上下文提供方与拆成几个的类型', () => {
    const source = [
      `import { closestThumb, connectSlider } from '@xihan-ui/headless'`,
      `import { provideField } from '@xihan-ui/vue'`,
      `import type { XhTransferPanelProps } from '@xihan-ui/react'`,
      `export const uses = [closestThumb, connectSlider, provideField]`,
      `export type Panel = XhTransferPanelProps`,
    ].join('\n')
    const result = migrateSource(source, 'script', V6)
    expect(result.text).toBe(source)
    expect(result.findings).toEqual([
      { line: 1, message: 'closestThumb（@xihan-ui/headless）在 6.0 删除了，按更新日志改写' },
      { line: 2, message: 'provideField（@xihan-ui/vue）在 6.0 删除了，按更新日志改写' },
      { line: 3, message: 'XhTransferPanelProps（@xihan-ui/react）在 6.0 删除了，按更新日志改写' },
    ])
  })

  it('已经是 6.0 写法的代码迁一遍原样不动', () => {
    const source = [
      `import { isTypingTarget } from '@xihan-ui/core/hotkey'`,
      `import { XhDatePickerRoot, XhDrawerRoot, XhInfiniteScrollRoot, XhToggleGroupRoot, XhTreeRoot } from '@xihan-ui/react'`,
      `<XhDrawerRoot placement="left" pending />`,
      `<XhInfiniteScrollRoot onLoadMore={more} />`,
      `<XhToggleGroupRoot allowEmpty={false} split />`,
      `<XhTreeRoot selectionMode="multiple" allowNodeDrop={can} />`,
      `<XhDatePickerRoot multiple />`,
      `<XhAnchorRoot collection={[{ value: 'intro' }]} />`,
      `<div style={{ '--xh-button-bg-pressed': 'red', '--xh-toolbar-item-bg-on': 'blue' }} data-columns="3" onKeyDown={event => isTypingTarget(event.target)} />`,
    ].join('\n')
    expect(migrateSource(source, 'jsx', V6)).toEqual({ text: source, edits: 0, findings: [] })
  })
})

describe('migrate：跨多个 major', () => {
  it('4.x → 6.0 依次套用 5、6 的规则：5.0 改出来的 Tree selectionMode 到 6.0 不动也不报', () => {
    const source = [
      `import { XhHeatmapRoot, XhTreeRoot } from '@xihan-ui/react'`,
      `<XhHeatmapRoot pending onCellPress={go} />`,
      `<XhTreeRoot multiple nodeDraggable />`,
    ].join('\n')
    expect(migrateSource(source, 'jsx', migrationsBetween(4, 6))).toMatchObject({
      text: [
        `import { XhHeatmapRoot, XhTreeRoot } from '@xihan-ui/react'`,
        `<XhHeatmapRoot loading onDatumPress={go} />`,
        `<XhTreeRoot selectionMode="multiple" nodeReorderable />`,
      ].join('\n'),
      findings: [],
    })
  })

  it('2.x → 5.0 依次套用 3、4、5 的规则：轻提示并入通知、分段控件并入单选组，关键帧与令牌改名', () => {
    const source = [
      `import { XhSegmentedIndicator, XhSegmentedRoot, XhToastRoot, XhToastTitle } from '@xihan-ui/vue'`,
      `<XhToastRoot><XhToastTitle /></XhToastRoot>`,
      `<XhSegmentedRoot><XhSegmentedIndicator /></XhSegmentedRoot>`,
      `<xh-toast><p data-xh-part="title"></p></xh-toast>`,
      `.x { animation-name: xh-spinner-rotate; animation-duration: var(--xh-spin-duration); }`,
    ].join('\n')
    expect(migrateSource(source, 'vue', migrationsBetween(2, 5)).text).toBe([
      `import { XhRadioGroupThumb, XhRadioGroupRoot, XhNotificationItem, XhNotificationItemTitle } from '@xihan-ui/vue'`,
      `<XhNotificationItem preset="toast"><XhNotificationItemTitle /></XhNotificationItem>`,
      `<XhRadioGroupRoot variant="segmented"><XhRadioGroupThumb /></XhRadioGroupRoot>`,
      `<xh-notification-item preset="toast"><p data-xh-part="item-title"></p></xh-notification-item>`,
      `.x { animation-name: xh-spin; animation-duration: var(--xh-motion-loop-spin); }`,
    ].join('\n'))
  })

  it('1.x → 2.0：底层包并入 core，组件整体改名连同部件、覆盖槽与元素', () => {
    const source = [
      `import { startSkinCheck } from '@xihan-ui/kernel/skin-check'`,
      `import { XhEllipsis, XhAlertIcon } from '@xihan-ui/vue'`,
      `<XhEllipsis /><XhAlertIcon />`,
      `<xh-qr-code></xh-qr-code>`,
      `.x { --xh-dynamic-input-add-bg: red; }`,
      `[data-scope='slider'][data-part='mark'] { color: red }`,
    ].join('\n')
    expect(migrateSource(source, 'vue', migrationsBetween(1, 2)).text).toBe([
      `import { startSkinCheck } from '@xihan-ui/core/skin-check'`,
      `import { XhTruncate, XhAlertIndicator } from '@xihan-ui/vue'`,
      `<XhTruncate /><XhAlertIndicator />`,
      `<xh-matrix-code></xh-matrix-code>`,
      `.x { --xh-field-array-add-bg: red; }`,
      `[data-scope='slider'][data-part='tick'] { color: red }`,
    ].join('\n'))
  })
})

describe('xihan-ui migrate 命令', () => {
  let project: string

  beforeEach(() => {
    project = mkdtempSync(join(tmpdir(), 'xihan-ui-migrate-'))
    mkdirSync(join(project, 'src'))
    mkdirSync(join(project, 'node_modules'))
    writeFileSync(join(project, 'src', 'App.tsx'), `import { XhMenuRoot } from '@xihan-ui/react'\nexport const App = () => <XhMenuRoot onSelect={run} />\n`)
    writeFileSync(join(project, 'node_modules', 'lib.js'), `<XhMenuRoot onSelect={run} />`)
  })

  afterEach(() => {
    rmSync(project, { recursive: true, force: true })
  })

  async function run(...argv: string[]): Promise<{ code: number, stdout: string, stderr: string }> {
    const out: string[] = []
    const err: string[] = []
    const code = await runCli(argv, { stdout: t => out.push(t), stderr: t => err.push(t), cwd: project })
    return { code, stdout: out.join('\n'), stderr: err.join('\n') }
  }

  it('--check 只算不写，有要改的就以 1 退出；不带它就写回，node_modules 不碰', async () => {
    const check = await run('migrate', '4.2.0', '5', '--check')
    expect(check.code).toBe(1)
    expect(check.stdout).toContain('改写 1 个文件，共 1 处（未写回）')
    expect(readFileSync(join(project, 'src', 'App.tsx'), 'utf8')).toContain('onSelect')

    const write = await run('migrate', 'v4', '5')
    expect(write.code).toBe(0)
    expect(write.stdout).toContain('- src/App.tsx：1 处')
    expect(write.stdout).toContain('## 5.0 升级须知里改不了代码的')
    expect(readFileSync(join(project, 'src', 'App.tsx'), 'utf8')).toContain('onItemSelect={run}')
    expect(readFileSync(join(project, 'node_modules', 'lib.js'), 'utf8')).toContain('onSelect')

    expect((await run('migrate', '4', '5', '--check')).code).toBe(0)
  })

  it('--format json 给出结构化结果；版本写反、超出规则范围时报用法错误', async () => {
    const json = JSON.parse((await run('migrate', '4', '5', '--dry-run', '--format', 'json')).stdout)
    expect(json).toMatchObject({ from: 4, to: 5, majors: [5], written: false, files: [{ file: 'src/App.tsx', edits: 1 }] })
    expect(await run('migrate', '5', '4')).toMatchObject({ code: 2, stderr: '到版本（4）要比从版本（5）新' })
    expect((await run('migrate', '6', '7')).stderr).toContain('最新的一套迁移规则是 6.0')
  })

  it('4 → 6 依次套用 5.0、6.0 两套规则，各列一节改不了代码的；5.x 的项目只套 6.0 那一套', async () => {
    writeFileSync(join(project, 'src', 'theme.css'), `.app { --xh-button-bg-active: red; }\n`)
    const both = await run('migrate', '4', '6', '--dry-run')
    expect(both.stdout).toContain('依次套用 5.0、6.0 的规则：改写 2 个文件，共 2 处（未写回）')
    expect(both.stdout).toContain('## 5.0 升级须知里改不了代码的')
    expect(both.stdout).toContain('## 6.0 升级须知里改不了代码的')

    const json = JSON.parse((await run('migrate', '5.7.1', '6', '--format', 'json')).stdout)
    expect(json).toMatchObject({ from: 5, to: 6, majors: [6], written: true, files: [{ file: 'src/theme.css', edits: 1 }] })
    expect(readFileSync(join(project, 'src', 'theme.css'), 'utf8')).toBe(`.app { --xh-button-bg-pressed: red; }\n`)
    // 菜单的 onSelect 归 5.0 那一套，从 5.x 起迁不碰它
    expect(readFileSync(join(project, 'src', 'App.tsx'), 'utf8')).toContain('onSelect={run}')
  })
})

/** 文档站全部示例按一套规则迁一遍：一共几份，哪几份被改了或报了。 */
function migrateDemos(migrations: typeof V5): { files: number, touched: string[] } {
  let files = 0
  const touched: string[] = []
  for (const dir of readdirSync(DEMOS)) {
    for (const name of readdirSync(join(DEMOS, dir))) {
      const dialect = dialectOf(name)
      if (!dialect)
        continue
      files++
      const result = migrateSource(readFileSync(join(DEMOS, dir, name), 'utf8'), dialect, migrations)
      if (result.edits > 0 || result.findings.length > 0)
        touched.push(`${dir}/${name}`)
    }
  }
  return { files, touched }
}

/** 几份 React 代码对着适配器源码跑一遍 tsc，返回按文件名取报错行的函数。 */
function typecheckReact(sources: Readonly<Record<string, string>>): (file: string) => string[] {
  const dir = mkdtempSync(join(tmpdir(), 'xihan-ui-migrate-tsc-'))
  try {
    for (const [file, text] of Object.entries(sources))
      writeFileSync(join(dir, file), text)
    // 沿用示例类型检查的路径映射（钉到各包源码），补上 core 的两个子入口；paths 不随 extends 合并，整张抄过来
    const demos = JSON.parse(readFileSync(join(REACT, 'tsconfig.demos.json'), 'utf8').replace(/^\s*\/\/.*$/gm, '')) as { compilerOptions: { paths: Record<string, string[]> } }
    const paths = Object.fromEntries(Object.entries(demos.compilerOptions.paths).map(([key, targets]) => [key, targets.map(target => resolve(REACT, target))]))
    paths['@xihan-ui/core/color'] = [join(UI, 'packages/engine/core/src/color/index.ts')]
    paths['@xihan-ui/core/hotkey'] = [join(UI, 'packages/engine/core/src/hotkey/index.ts')]
    writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({
      extends: join(REACT, 'tsconfig.json'),
      compilerOptions: { paths, types: [], noEmit: true },
      include: Object.keys(sources),
    }))
    const tsc = createRequire(join(REACT, 'package.json')).resolve('typescript/bin/tsc')
    let output = ''
    try {
      execFileSync(process.execPath, [tsc, '-p', join(dir, 'tsconfig.json')], { encoding: 'utf8' })
    }
    catch (error) {
      output = String((error as { stdout?: string }).stdout ?? '')
    }
    return file => output.split('\n').filter(line => line.includes(`${file}(`))
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe('验收：对文档示例跑一遍 codemod 后照样通过类型检查', () => {
  it('文档站全部示例（三种写法）迁一遍 4 → 5 一处不改、一条不报：迁移前后的类型检查结果相同', () => {
    const { files, touched } = migrateDemos(V5)
    expect(files).toBeGreaterThan(1000)
    expect(touched).toEqual([])
  })

  it('文档站全部示例已是 6.0 的写法，迁一遍 5 → 6 同样一处不改、一条不报', () => {
    const { files, touched } = migrateDemos(V6)
    expect(files).toBeGreaterThan(1000)
    expect(touched).toEqual([])
  })

  it('按 4.x 写的 React 代码迁移后对着 5.x 的适配器源码通过 tsc，迁移前通不过', () => {
    const v4 = [
      `import type { HeatmapCellDetails, MenuSelectDetails } from '@xihan-ui/headless'`,
      `import type { ReactNode } from 'react'`,
      `import { colorParse, colorToString, formatHotkey } from '@xihan-ui/headless'`,
      `import { XhHeatmapRoot, XhMenuRoot, XhPopconfirmRoot, XhTreeRoot } from '@xihan-ui/react'`,
      `import { parseColorToOklch } from '@xihan-ui/tokens'`,
      ``,
      `export function App(): ReactNode {`,
      `  const brand = parseColorToOklch('#3366ff')`,
      `  const white = colorParse('#fff')`,
      `  const onDatum = (details: HeatmapCellDetails): void => void details`,
      `  const onPick = (details: MenuSelectDetails): void => void [details, brand, white && colorToString(white, 'hex', false), formatHotkey(['mod', 'k'])]`,
      `  return (`,
      `    <>`,
      `      <XhHeatmapRoot onCellPress={onDatum} />`,
      `      <XhMenuRoot onSelect={onPick} />`,
      `      <XhPopconfirmRoot onCancel={() => {}} />`,
      `      <XhTreeRoot multiple />`,
      `    </>`,
      `  )`,
      `}`,
      ``,
    ].join('\n')
    const migrated = migrateSource(v4, 'jsx', V5)
    expect(migrated.findings).toEqual([])

    const errorsIn = typecheckReact({ 'v4.tsx': v4, 'v5.tsx': migrated.text })
    expect(errorsIn('v5.tsx')).toEqual([])
    expect(errorsIn('v4.tsx').length).toBeGreaterThan(5)
  }, 240_000)

  it('按 5.x 写的 React 代码迁移后对着 6.x 的适配器源码通过 tsc，迁移前通不过', () => {
    const v5 = [
      `import type { DrawerSide, ScrollbarType, TimestampType } from '@xihan-ui/headless'`,
      `import type { ReactNode } from 'react'`,
      `import { DRAWER_DEFAULT_SIDE, isTypingTarget } from '@xihan-ui/headless'`,
      `import { XhAvatarGroupRoot, XhDrawerRoot, XhGridRoot, XhInfiniteScrollRoot, XhKbd, XhLoadingBarRoot, XhNotificationRoot, XhScrollAreaRoot, XhTimerRoot, XhTimestamp, XhToggleGroupRoot } from '@xihan-ui/react'`,
      ``,
      `export function App(): ReactNode {`,
      `  const side: DrawerSide = DRAWER_DEFAULT_SIDE`,
      `  const reveal: ScrollbarType = 'always'`,
      `  const display: TimestampType = 'relative'`,
      `  const typing = (event: KeyboardEvent): boolean => isTypingTarget(event.target)`,
      `  return (`,
      `    <>`,
      `      <XhAvatarGroupRoot max={3} />`,
      `      <XhDrawerRoot side={side} />`,
      `      <XhGridRoot cols={4} ruled />`,
      `      <XhInfiniteScrollRoot onLoad={() => void typing} />`,
      `      <XhKbd keys={['Mod', 'K']} register onHotKey={() => {}} />`,
      `      <XhLoadingBarRoot minimum={30} />`,
      `      <XhNotificationRoot max={3} />`,
      `      <XhScrollAreaRoot type={reveal} />`,
      `      <XhTimerRoot countdown startMs={60000} />`,
      `      <XhTimestamp value={new Date(0)} type={display} />`,
      `      <XhToggleGroupRoot disallowEmpty separators={false} />`,
      `    </>`,
      `  )`,
      `}`,
      ``,
    ].join('\n')
    const migrated = migrateSource(v5, 'jsx', V6)
    expect(migrated.findings).toEqual([])

    const errorsIn = typecheckReact({ 'v5.tsx': v5, 'v6.tsx': migrated.text })
    expect(errorsIn('v6.tsx')).toEqual([])
    expect(errorsIn('v5.tsx').length).toBeGreaterThan(10)
  }, 240_000)
})
