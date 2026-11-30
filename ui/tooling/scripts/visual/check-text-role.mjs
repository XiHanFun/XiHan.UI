#!/usr/bin/env node
// 门禁：文字按角色取排版令牌，图标按档取字形尺寸。
//
// 文字角色与字形尺寸：
// 字段标签 = --xh-text-label-size 14 / --xh-text-label-weight 400 / --xh-fg-muted，竖排与控件隔 --xh-space-2，不随 size 档，
// 禁用不另变色（仍取 --xh-fg-muted：subtle 与它分不出，fg-disabled 对比不足）；
// 控件随文标签（Checkbox / Switch 的 <label> 整行：方框 / 轨道 + 它自己的文字）= 控件文字，字号随档取
// --xh-control-font-sm / md / lg（控件字号随档，与 checkbox-group / radio-group 的条目文字同一把尺），
// 颜色 --xh-fg-default；
// 集合标题（RadioGroup / CheckboxGroup / Listbox / Tree / TagGroup / Descriptions）= --xh-fg-muted，与集合 --xh-space-2；
// 字段辅助行（Field / Fieldset 的说明与错误文案）= --xh-text-caption-size 12 / --xh-fg-subtle（错误 --xh-fg-danger）/
// --xh-leading-normal，紧贴控件、最小高 --xh-space-5；其余组件的说明 = --xh-text-secondary-size 13 / --xh-fg-muted /
// --xh-leading-normal（CAPTION_DESCRIPTION 里的组件取次级标注 12 / --xh-fg-subtle；BODY_DESCRIPTION 里的是内容本身，
// 取正文字号 14、颜色按登记），错误文案 = 13 / --xh-fg-danger；
// Surface / 浮层内标题 = --xh-text-label-size + --xh-font-weight-medium；区块标题（Card / Descriptions / Alert / Notification / Steps）
// 与面板标题（Dialog / Drawer / Tour）= heading-3（16 / 500），SECTION_TITLE_CURRENT_WEIGHT 里的（Steps）只让当前项取 500、
// 其余项取标签字重；页面标题（PageHeader）= heading-2（20 / 500）；
// 其余标签禁用 --xh-fg-subtle；控件内图标 --xh-icon-size 兜底只能是 --xh-glyph-size-sm / md / lg（按 data-size），
// --xh-glyph-size-text 只许纯行内文字组件（Tag / Kbd / Breadcrumb / Typography / Highlight）；
// Feedback 指示符（Alert / Notification）统一 --xh-glyph-size-md。
//
// 按 scope 列表登记角色（同名部件跨组件语义不同，不通配）；判据看兜底链最内层，私有槽在赋值点判；
// 只判皮肤里写了的声明——没写的那一条由继承给，不在此列。存量登 family-backlog.json text 段，
// 键 组件:部件[:属性]，命中即放行、不命中判过期。
import { openBacklog } from '../lib/family-backlog.mjs'
import { conditional, innermost, partOf, readSkins, scopeOf, splitCompounds, splitSelectors } from '../lib/skin-rules.mjs'

/** 字段标签：单字段与复合单字段。 */
const FIELD_LABEL = new Set([
  'field',
  'text-field',
  'select',
  'cascader',
  'combobox',
  'tree-select',
  'date-field',
  'time-field',
  'date-picker',
  'time-picker',
  'date-range-picker',
  'time-range-picker',
  'number-field',
  'pin-input',
  'password-input',
  'tags-input',
  'editable',
  'mention',
  'color-field',
  'color-picker',
  'slider',
  'rating',
  'signature-pad',
  'color-slider',
  'color-swatch-picker',
  'file-upload',
  'clipboard',
])
/** 字段辅助行：说明与错误文案排在控件下方的那一行，取说明字号。 */
const FIELD_HELPER = new Set(['field', 'fieldset'])
/** 控件随文标签：整行 <label> 包住控件与文字，文字是控件自己的文字，字号随 size 档。 */
const CONTROL_LABEL = new Set(['checkbox', 'switch'])
/** 控件文字允许的档。 */
const CONTROL_FONT_STEPS = ['--xh-control-font-sm', '--xh-control-font-md', '--xh-control-font-lg']
/** 集合标题：scope → 标签所在的容器部件（与集合的间距读它的 gap）。Descriptions 的标签是每一格的标题，坐在 item 里。 */
const COLLECTION_TITLE = {
  'radio-group': 'root',
  'checkbox-group': 'root',
  'listbox': 'root',
  'tree': 'root',
  'tag-group': 'root',
  'descriptions': 'item',
}
/** Surface / 浮层内标题：scope → 标题部件。 */
const SURFACE_TITLE = {
  'floating-panel': 'title',
  'approval': 'title',
  'popover': 'title',
  'hover-card': 'title',
  'popconfirm': 'title',
  'empty-state': 'title',
  'citation': 'preview-title',
}
/**
 * 面级披露（Accordion、Collapsible、Reasoning、ToolCall）的触发条文字：标签角色，四件同一档字重。
 * 键是 scope，值是写字重的那个部件；没写字重（落回按钮的常规字重）同样判红。
 */
const DISCLOSURE_LABEL = {
  'accordion': 'trigger',
  'collapsible': 'trigger',
  'reasoning': 'label',
  'tool-call': 'label',
}
/** 区块与面板标题：scope → 标题部件，取 heading-3（16 / 500）。 */
const SECTION_TITLE = {
  card: 'title',
  descriptions: 'title',
  alert: 'title',
  notification: 'item-title',
  steps: 'title',
  dialog: 'title',
  drawer: 'title',
  tour: 'title',
}
/**
 * 区块标题里只让当前那一项取区块标题字重的组件：一排标题同一档字重读不出走到了哪一项，
 * 其余项的标题取标签字重。照样逐条核：基础块的字重应为 --xh-text-label-weight，
 * 当前项那一块（state 写的状态选择器）应为 --xh-text-heading-3-weight；字号仍按区块标题核。
 */
const SECTION_TITLE_CURRENT_WEIGHT = {
  steps: { state: '[data-state=\'current\']', reason: '流程轴上一排步骤标题同一档字重读不出走到了哪一步：只有当前步取区块标题字重，其余步取标签字重；走过的步另靠正文色与没走到的拉开' },
}
/** 页面标题：heading-2（PageHeader）。 */
const PAGE_TITLE = new Set(['page-header'])
/**
 * 纯行内文字组件：图标随文（--xh-glyph-size-text）。
 * tag-group 的条目就是 tag 的 root，格子里的选中标记（item-indicator）与 tag 关闭钮的叉同一把随文尺，
 * 按 sm / md / lg 取会比旁边的叉大一圈。
 */
const INLINE_TEXT = new Set(['tag', 'tag-group', 'kbd', 'breadcrumb', 'typography', 'highlight'])
/** Feedback 指示符：scope → 声明 --xh-icon-size 的部件，统一 md。 */
const FEEDBACK_INDICATOR = { alert: 'root', notification: 'item' }
/** 不是控件内图标的字形：空状态的主视觉图形按自己的尺度走；方盒里的方向指示符与方盒同边长。 */
const GLYPH_EXEMPT = {
  'empty-state:indicator': '空状态的主视觉字形，不是控件内图标',
  'table:expand-trigger': '展开方向 chevron 是指示符，与 16px 方盒同走 --xh-control-indicator-size，不按图标档取',
  'table:sort-trigger': '排序方向箭头是指示符，与 16px 方盒同走 --xh-control-indicator-size（公开槽 --xh-table-sort-size），不按图标档取',
  'table:trigger': '数据驱动模式下列头里筛选钮（内嵌菜单的触发按钮）的漏斗是指示符，与排序箭头同走 --xh-control-indicator-size（公开槽 --xh-table-filter-size），不按图标档取',
  'accordion:indicator': '标题栏的展开方向 chevron 是指示符，与树的展开箭头同一把：按尺寸档走 --xh-control-indicator-sm / md / lg（公开槽 --xh-accordion-indicator-size），不按图标档取',
  'collapsible:indicator': '触发器的展开方向 chevron 是指示符，与树的展开箭头同一把：按尺寸档走 --xh-control-indicator-sm / md / lg（公开槽 --xh-collapsible-indicator-size），不按图标档取',
  'reasoning:indicator': '开关上的展开方向 chevron 是指示符，与树的展开箭头同一把：按尺寸档走 --xh-control-indicator-sm / md / lg（公开槽 --xh-reasoning-indicator-size），不按图标档取',
  'tool-call:indicator': '开关上的展开方向 chevron 是指示符，与树的展开箭头同一把：按尺寸档走 --xh-control-indicator-sm / md / lg（公开槽 --xh-tool-call-indicator-size），不按图标档取',
  'tree:branch-trigger': '展开方向 chevron 是指示符，与 16px 箭头盒同走 --xh-control-indicator-size，不按图标档取',
  'tree:branch-indicator': '展开方向 chevron 是指示符，与 16px 箭头盒同走 --xh-control-indicator-size，不按图标档取',
  'tree:item-indicator': '行尾对号与半选杠是指示符，与 16px 对号盒同走 --xh-control-indicator-size，不按图标档取',
  'tree-select:branch-trigger': '展开方向 chevron 是指示符，与 16px 箭头盒同走 --xh-control-indicator-size，不按图标档取',
  'tree-select:branch-indicator': '展开方向 chevron 是指示符，与 16px 箭头盒同走 --xh-control-indicator-size，不按图标档取',
  'tree-select:item-indicator': '行尾的对号 / 半选杠是指示符，与 16px 对号盒同走 --xh-control-indicator-size，不按图标档取',
  'side-nav:branch-indicator': '分支行尾的展开方向 chevron 是指示符，与 16px 箭头盒同走 --xh-control-indicator-size，不按图标档取',
  'navigation-menu:branch-indicator': '面板里子级开关行尾的展开方向 chevron 是指示符，与 16px 箭头盒同走 --xh-control-indicator-size，不按图标档取',
  'json-viewer:branch-trigger': '分支行首的展开方向 chevron 是指示符，与 16px 把手盒同走 --xh-control-indicator-size，不按图标档取',
  'menu:item-indicator': '标记位的盒是指示符，与 16px 指示符档同走 --xh-control-indicator-size，作者塞进去的图标与盒同尺，不按图标档取',
  'context-menu:item-indicator': '标记位的盒是指示符，与 16px 指示符档同走 --xh-control-indicator-size，兜底的勾与作者塞进去的图标都与盒同尺，不按图标档取',
  'menubar:item-indicator': '标记位的盒是指示符，与 16px 指示符档同走 --xh-control-indicator-size，兜底的勾与作者塞进去的图标都与盒同尺，不按图标档取',
  'cascader:item-indicator': '行尾的勾 / 半选杠是指示符，与 16px 标记盒同走 --xh-control-indicator-size，兜底字形与作者塞进去的图标都与盒同尺，不按图标档取',
  'listbox:item-indicator': '行尾对号所在的标记盒是指示符，与 16px 指示符档同走 --xh-control-indicator-size，兜底的勾与作者塞进去的图标都与盒同尺，不按图标档取',
  'select:item-indicator': '浮层条目里勾选标记所在的标记盒是指示符，与 16px 指示符档同走 --xh-control-indicator-size，兜底的勾与作者塞进去的图标都与盒同尺，不按图标档取',
  'combobox:item-indicator': '浮层条目里勾选标记所在的标记盒是指示符，与 16px 指示符档同走 --xh-control-indicator-size，兜底的勾与作者塞进去的图标都与盒同尺，不按图标档取',
  'steps:indicator': '走过的步里的对号是指示符，按 16px 指示符档走 --xh-control-indicator-size（公开槽 --xh-steps-indicator-mark-size），作者塞进圆点的图标与它同尺，不按图标档取',
  'dialog:close-trigger': '面板角上关闭钮的叉取 --xh-glyph-size-xs（12px），比控件内图标低一档，不按 sm / md / lg 取',
  'drawer:close-trigger': '面板角上关闭钮的叉取 --xh-glyph-size-xs（12px），比控件内图标低一档，不按 sm / md / lg 取',
  'notification:item-close-trigger': '面板角上关闭钮的叉取 --xh-glyph-size-xs（12px），比控件内图标低一档，不按 sm / md / lg 取',
  'popover:close-trigger': '面板角上关闭钮的叉取 --xh-glyph-size-xs（12px），比控件内图标低一档，不按 sm / md / lg 取',
  'tour:close-trigger': '面板角上关闭钮的叉取 --xh-glyph-size-xs（12px），比控件内图标低一档，不按 sm / md / lg 取',
  'floating-panel:close-trigger': '面板角上关闭钮的叉取 --xh-glyph-size-xs（12px），比控件内图标低一档，不按 sm / md / lg 取',
  'alert:close-trigger': '面板角上关闭钮的叉取 --xh-glyph-size-xs（12px），比控件内图标低一档，不按 sm / md / lg 取',
  'file-upload:item-delete-trigger': '文件行尾删除钮（xs 动作钮）的叉取指示符小档 --xh-control-indicator-sm（12px，紧凑 10px），随密度换档、不抢文件名，不按 sm / md / lg 取',
}
/** 控件内图标允许的档。 */
const GLYPH_STEPS = new Set(['--xh-glyph-size-sm', '--xh-glyph-size-md', '--xh-glyph-size-lg'])
/**
 * description 部件取次级标注角色（--xh-text-caption-size 12 / --xh-fg-subtle / --xh-leading-normal）而不是说明角色的组件。
 * 照样逐条核，只是换一组期望值。
 */
const CAPTION_DESCRIPTION = {
  steps: '步骤说明压在流程轴的标题下面，比标题低两级：12px 弱化色；标题取区块标题档 heading-3（16px，sm 档收回正文 14），当前与走过的步取正文色，说明与它拉开层级',
}

/**
 * 内容说明：description 部件装的是内容本身而不是控件下的提示，取正文字号 14；颜色逐个登记。
 * 说明部件不叫 description 的（notification 的 item-description）在 part 里写明，与 SECTION_TITLE 同一种映射。
 */
const BODY_DESCRIPTION = {
  'popover': { color: '--xh-fg-muted', reason: '气泡正文就是这块浮层的内容，与标题同为正文字号、低一档颜色' },
  'popconfirm': { color: '--xh-fg-muted', reason: '确认气泡的正文，与 Popover 同一副排版' },
  'hover-card': { color: '--xh-fg-muted', reason: '悬停卡片的正文，与 Popover 同一副排版' },
  'page-header': { color: '--xh-fg-subtle', reason: '页头副标题跟在标题同一行、隔一条竖线，正文字号、比标题低两档颜色' },
  'notification': { part: 'item-description', color: '--xh-fg-default', reason: '通知卡片的说明就是这条通知的正文：卡片是一块面板，标题取面板标题档，说明取正文字号与正文色；轻提示预设的说明挂在祖先预设条件下，不进基础块，仍按其余说明档' },
}

const backlog = await openBacklog('text')
const problems = [...backlog.problems]
let governed = 0

const skins = await readSkins()

/**
 * 按「scope|part|state」建一次索引：每个键下是按皮肤、规则出现顺序排的 { rule, skin }，
 * 一条规则对同一键只登一次（多分支落同一键时只算首个命中的分支）。
 * declsFor 按 scope / part / state 被调上百次，不能每次都重扫全部皮肤。
 */
function indexRules() {
  const index = new Map()
  for (const skin of skins) {
    for (const rule of skin.rules) {
      if (conditional(rule))
        continue
      const seen = new Set()
      for (const branch of splitSelectors(rule.selector)) {
        const compounds = splitCompounds(branch)
        const subject = compounds.at(-1) ?? ''
        const part = partOf(subject)
        if (!part)
          continue
        const own = scopeOf(subject) ?? [...compounds].reverse().map(scopeOf).find(Boolean) ?? skin.comp
        const rest = subject
          .replace(/:not\([^)]*\)/g, '')
          .replace(/\[data-scope=['"]?[a-z0-9-]+['"]?\]/, '')
          .replace(/\[data-part=['"]?[a-z0-9-]+['"]?\]/, '')
        // 祖先带状态的不是基础块
        const context = compounds.slice(0, -1).join(' ').replace(/:not\([^)]*\)/g, '').replace(/\[data-(?:scope|part)=['"]?[a-z0-9-]+['"]?\]/g, '')
        if (/[[:]/.test(context))
          continue
        const key = `${own}|${part}|${rest}`
        if (seen.has(key))
          continue
        seen.add(key)
        let bucket = index.get(key)
        if (!bucket)
          index.set(key, bucket = [])
        bucket.push({ rule, skin })
      }
    }
  }
  return index
}

const ruleIndex = indexRules()

/** 所有皮肤里落在 `scope:part`（基础块或带 state 的块）上的声明，按出现顺序合并：属性 → { value, file, line, rule }。 */
function declsFor(scope, part, state = null) {
  const merged = new Map()
  for (const { rule, skin } of ruleIndex.get(`${scope}|${part}|${state ?? ''}`) ?? []) {
    for (const decl of rule.decls)
      merged.set(decl.prop, { value: decl.value, file: skin.file, line: decl.line, rule, skin })
  }
  return merged
}

/** 每份皮肤里私有槽的首个赋值：属性 → value，按需建一次。 */
const firstAssignment = new WeakMap()
function assignmentIn(skin, prop) {
  let map = firstAssignment.get(skin)
  if (!map) {
    map = new Map()
    for (const rule of skin.rules) {
      for (const decl of rule.decls) {
        if (decl.prop.startsWith('--xh-_') && !map.has(decl.prop))
          map.set(decl.prop, decl.value)
      }
    }
    firstAssignment.set(skin, map)
  }
  return map.get(prop)
}

/** 解到最内层：私有槽先在同一块找赋值，再到那份皮肤找。 */
function tokenOf(decl) {
  if (!decl)
    return null
  let token = innermost(decl.value)
  for (let hops = 0; token.startsWith('--xh-_') && hops < 4; hops++) {
    const own = decl.rule.decls.find(d => d.prop === token)
    const next = own?.value ?? assignmentIn(decl.skin, token)
    if (next == null)
      return token
    token = innermost(next)
  }
  return token
}

function expect(scope, part, decls, prop, want, why) {
  const decl = decls.get(prop)
  if (!decl)
    return
  governed++
  const token = tokenOf(decl)
  const ok = Array.isArray(want) ? want.includes(token) : token === want
  if (ok)
    return
  const key = `${scope}:${part}:${prop}`
  if (!backlog.excuse(key))
    problems.push(`${decl.file}:${decl.line}  ${key}  ${prop} 落 ${token}，${why}应为 ${Array.isArray(want) ? want.join(' / ') : want}`)
}

/**
 * 与相邻元素的间距：部件自己的 margin-block-end，没有就看所在容器（缺省是根）的 gap / row-gap。
 * 标签自己的 margin 写成 calc(目标 − 容器 gap) 的差值时（field、color-swatch-picker：容器的 gap 归条目之间，
 * 标签在它之上补差把到控件的距离收成目标值），真正的距离是被减项，按它判。
 */
function expectSpacing(scope, part, decls, want, why, container = 'root') {
  const margin = decls.get('margin-block-end')
  const diff = margin && /^calc\(\s*(var\([\s\S]+?\))\s*-\s*var\([\s\S]+\)\s*\)$/.exec(margin.value)
  const own = margin && !margin.value.startsWith('calc(')
    ? margin
    : diff
      ? { ...margin, value: diff[1] }
      : null
  const host = declsFor(scope, container)
  const decl = own ?? host.get('row-gap') ?? host.get('gap')
  if (!decl)
    return
  governed++
  const token = tokenOf(decl)
  if (token === want)
    return
  const key = `${scope}:${part}:spacing`
  if (!backlog.excuse(key))
    problems.push(`${decl.file}:${decl.line}  ${key}  ${own ? 'margin-block-end' : `${container} 的 gap`} 落 ${token}，${why}应为 ${want}`)
}

const scopes = new Set(skins.map(s => s.comp))

// 字段标签
for (const scope of FIELD_LABEL) {
  if (!scopes.has(scope)) {
    problems.push(`${scope}.css 读不到——FIELD_LABEL 名单过期`)
    continue
  }
  const label = declsFor(scope, 'label')
  expect(scope, 'label', label, 'font-size', '--xh-text-label-size', '字段标签字号不随档，')
  expect(scope, 'label', label, 'font-weight', '--xh-text-label-weight', '字段标签')
  expect(scope, 'label', label, 'color', '--xh-fg-muted', '字段标签')
  expectSpacing(scope, 'label', label, '--xh-space-2', '字段标签与控件')
  const disabled = declsFor(scope, 'label', '[data-disabled]')
  expect(scope, 'label', disabled, 'color', '--xh-fg-muted', '字段标签禁用不另变色，')
}

// 控件随文标签
for (const scope of CONTROL_LABEL) {
  if (!scopes.has(scope)) {
    problems.push(`${scope}.css 读不到——CONTROL_LABEL 名单过期`)
    continue
  }
  const label = declsFor(scope, 'label')
  expect(scope, 'label', label, 'font-size', CONTROL_FONT_STEPS, '控件随文标签的字号随 size 档，')
  expect(scope, 'label', label, 'color', '--xh-fg-default', '控件随文标签')
  const disabled = declsFor(scope, 'label', '[data-disabled]')
  expect(scope, 'label', disabled, 'color', '--xh-fg-subtle', '禁用标签色统一')
}

// 集合标题
for (const [scope, container] of Object.entries(COLLECTION_TITLE)) {
  if (!scopes.has(scope)) {
    problems.push(`${scope}.css 读不到——COLLECTION_TITLE 名单过期`)
    continue
  }
  const label = declsFor(scope, 'label')
  expect(scope, 'label', label, 'font-size', '--xh-text-label-size', '集合标题')
  expect(scope, 'label', label, 'color', '--xh-fg-muted', '集合标题')
  expectSpacing(scope, 'label', label, '--xh-space-2', '集合标题与集合', container)
}

// 说明与错误文案：所有写了这两个部件的皮肤；字段辅助行取说明字号 + subtle，其余说明取次级字号 + muted
for (const skin of skins) {
  const helper = FIELD_HELPER.has(skin.comp)
  const descriptionPart = BODY_DESCRIPTION[skin.comp]?.part ?? 'description'
  const description = declsFor(skin.comp, descriptionPart)
  if (description.size && skin.comp in CAPTION_DESCRIPTION) {
    expect(skin.comp, 'description', description, 'font-size', '--xh-text-caption-size', '次级标注')
    expect(skin.comp, 'description', description, 'color', '--xh-fg-subtle', '次级标注')
    expect(skin.comp, 'description', description, 'line-height', '--xh-leading-normal', '次级标注')
  }
  else if (description.size && skin.comp in BODY_DESCRIPTION) {
    expect(skin.comp, descriptionPart, description, 'font-size', '--xh-text-body-size', '内容说明')
    expect(skin.comp, descriptionPart, description, 'color', BODY_DESCRIPTION[skin.comp].color, '内容说明')
    expect(skin.comp, descriptionPart, description, 'line-height', '--xh-leading-normal', '内容说明')
  }
  else if (description.size) {
    const why = helper ? '字段辅助行的说明' : '说明文字'
    expect(skin.comp, 'description', description, 'font-size', helper ? '--xh-text-caption-size' : '--xh-text-secondary-size', why)
    expect(skin.comp, 'description', description, 'color', helper ? '--xh-fg-subtle' : '--xh-fg-muted', why)
    expect(skin.comp, 'description', description, 'line-height', '--xh-leading-normal', why)
    if (helper) {
      expect(skin.comp, 'description', description, 'min-block-size', '--xh-space-5', why)
      expect(skin.comp, 'description', declsFor(skin.comp, 'description', '[data-disabled]'), 'color', '--xh-fg-subtle', '字段辅助行的说明禁用不另变色，')
    }
  }
  const error = declsFor(skin.comp, 'error-text')
  if (error.size) {
    expect(skin.comp, 'error-text', error, 'font-size', helper ? '--xh-text-caption-size' : '--xh-text-secondary-size', '错误文案')
    expect(skin.comp, 'error-text', error, 'color', '--xh-fg-danger', '错误文案')
    if (helper)
      expect(skin.comp, 'error-text', error, 'min-block-size', '--xh-space-5', '字段辅助行的错误文案')
  }
}

// 标题
for (const scope of Object.keys(SECTION_TITLE_CURRENT_WEIGHT)) {
  if (!(scope in SECTION_TITLE))
    problems.push(`${scope} 登记在 SECTION_TITLE_CURRENT_WEIGHT 里却不在 SECTION_TITLE——它不再是区块标题，登记过期`)
}
for (const [scope, part] of [...Object.entries(SURFACE_TITLE), ...Object.entries(SECTION_TITLE), ...[...PAGE_TITLE].map(s => [s, 'title'])]) {
  if (!scopes.has(scope)) {
    problems.push(`${scope}.css 读不到——标题名单过期`)
    continue
  }
  const title = declsFor(scope, part)
  if (!title.size) {
    problems.push(`${scope}.css 没有 ${part} 部件的规则——标题名单过期`)
    continue
  }
  if (PAGE_TITLE.has(scope)) {
    expect(scope, part, title, 'font-size', '--xh-text-heading-2-size', '页面标题')
    expect(scope, part, title, 'font-weight', '--xh-text-heading-2-weight', '页面标题')
  }
  else if (scope in SECTION_TITLE) {
    expect(scope, part, title, 'font-size', '--xh-text-heading-3-size', '区块与面板标题')
    const current = SECTION_TITLE_CURRENT_WEIGHT[scope]
    if (current) {
      expect(scope, part, title, 'font-weight', '--xh-text-label-weight', '只让当前项加粗的区块标题，其余项')
      const currentDecls = declsFor(scope, part, current.state)
      if (currentDecls.has('font-weight'))
        expect(scope, part, currentDecls, 'font-weight', '--xh-text-heading-3-weight', '区块标题的当前项')
      else
        problems.push(`${scope}.css  ${scope}:${part}${current.state}  没写字重——登记了只让当前项加粗，当前项那一块要取 --xh-text-heading-3-weight`)
    }
    else {
      expect(scope, part, title, 'font-weight', '--xh-text-heading-3-weight', '区块与面板标题')
    }
  }
  else {
    expect(scope, part, title, 'font-size', '--xh-text-label-size', 'Surface / 浮层内标题')
    expect(scope, part, title, 'font-weight', '--xh-font-weight-medium', 'Surface / 浮层内标题')
  }
}

for (const [scope, part] of Object.entries(DISCLOSURE_LABEL)) {
  const decls = declsFor(scope, part)
  if (!decls.has('font-weight')) {
    problems.push(`${scope}.css  ${scope}:${part}  没写字重——面级披露的触发条文字取标签角色 --xh-text-label-weight，落回按钮的常规字重就与同族对不上`)
    continue
  }
  expect(scope, part, decls, 'font-weight', '--xh-text-label-weight', '面级披露的触发条文字')
}

// 图标尺寸：--xh-icon-size 的兜底只能是三档之一；随文档只给纯行内文字组件；Feedback 指示符统一 md
for (const skin of skins) {
  for (const rule of skin.rules) {
    if (conditional(rule))
      continue
    for (const decl of rule.decls) {
      if (decl.prop !== '--xh-icon-size')
        continue
      governed++
      const token = tokenOf({ value: decl.value, rule, skin })
      const part = [...splitSelectors(rule.selector)].map(b => partOf(splitCompounds(b).at(-1) ?? ''))[0] ?? 'root'
      const key = `${skin.comp}:${part}:icon-size`
      const report = (message) => {
        if (!backlog.excuse(key))
          problems.push(`${skin.file}:${decl.line}  ${key}  ${message}`)
      }
      // 由盒尺寸算出来的字形（勾选框里的对号、色块上的徽标）不是按档取的图标
      if (token.startsWith('calc(') || token.startsWith('--xh-_') || `${skin.comp}:${part}` in GLYPH_EXEMPT)
        continue
      if (token === '--xh-glyph-size-text') {
        if (!INLINE_TEXT.has(skin.comp))
          report('--xh-icon-size 兜底落 --xh-glyph-size-text——随文字形只给纯行内文字组件，控件内图标按档取 --xh-glyph-size-sm / md / lg')
        continue
      }
      if (FEEDBACK_INDICATOR[skin.comp] === part && token !== '--xh-glyph-size-md') {
        report(`Feedback 指示符落 ${token}——Alert / Notification 统一 --xh-glyph-size-md`)
        continue
      }
      if (!GLYPH_STEPS.has(token))
        report(`--xh-icon-size 兜底落 ${token}——只能是 --xh-glyph-size-sm / md / lg`)
    }
  }
}

problems.push(...backlog.stale())

if (problems.length) {
  console.error('[check-text-role] ✗ 文字与图标没按角色取令牌：')
  for (const p of problems)
    console.error(`  ${p}`)
  console.error('\n字段标签 14/400/fg-muted 与控件 space-2、禁用不变色 · 集合标题 fg-muted + space-2 · 字段辅助行 12/fg-subtle 最小高 space-5 · 其余说明 13/fg-muted · 浮层内标题 14/500 · 区块与面板标题 heading-3 · 页面标题 heading-2 · 图标随档 sm/md/lg。存量登 family-backlog.json text 段。')
  process.exit(1)
}

console.log(`[check-text-role] 通过：${governed} 条排版与图标声明按角色核过；backlog 待办 ${backlog.pending} 条，无过期豁免`)
