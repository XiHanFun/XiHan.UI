#!/usr/bin/env node
// 门禁：画了兜底字形的皮肤，必须把 --xh-icon-size 接上，且兜底字形的盒按它量。
//
// 指示符槽有两种内容：皮肤画的兜底字形（mask 令牌）与作者塞进来的 XhIcon。
// XhIcon 的尺寸读 --xh-icon-size（icon.css），没接线时落到 --xh-glyph-size-md（18px），
// 而兜底字形是 1em（14px 上下）——作者一替换图标就跳 4px，还撑破 16px 的指示符盒。
// 接线后两者读同一把尺：皮肤 root（浮层族是 content）声明 --xh-icon-size，兜底盒也按它量。
// 交给兜底字形配方（family/glyph.css）画的字形，皮肤只写私有槽 --xh-_glyph-mark，盒由配方按 --xh-icon-size 量：
// 写了这支槽、自己不写宽的规则照样算兜底字形，盒的量法到配方里核一次。
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const STYLES_DIR = 'packages/design/styles/css'
const RECIPE_FILE = 'packages/design/styles/family/glyph.css'
/** 皮肤直接用令牌当 mask 画的字形。 */
const RE_GLYPH_MASK = /mask: var\(--xh-glyph-mark-/
/** 皮肤把令牌交给兜底字形配方的私有槽，由配方画。 */
const RE_GLYPH_SLOT = /--xh-_glyph-mark:\s*var\(--xh-glyph-mark-/

/**
 * 浮层族里「这把尺只挂在 root 上」的正当理由。
 *
 * 浮层被搬到 portal 落点后不再是 root 的后代，挂在 root 上的槽继承不过去。
 * 所以带 positioner 的皮肤必须把 --xh-icon-size 也声明在 content 或 positioner 上，
 * 除非它有意不让整档图标流进浮层。
 */
const PORTAL_EXEMPT = {
  select: '浮层里的勾选标记有自己的指示符盒，换成整档图标会撑破它——图标只跟着盒那一侧换档',
}

/**
 * 这些是皮肤固定绘制的选择状态，不是可由 XhIcon 替换的空槽兜底。
 * 标记宽高与预留轨共用专用公开尺寸槽，不能随字段展开图标的尺寸一并放大。
 * 形态不限 ::after / ::before：行尾的勾与展开 chevron 挂 ::after，行首的状态标记挂 ::before，
 * 都得用登记的专用槽同时控宽高；:empty 守卫的兜底字形不在此列，走 --xh-icon-size 的常规判据。
 */
const STATUS_MARKS = {
  'cascader:search-item': '--xh-cascader-item-indicator-size',
  'date-picker:preset': '--xh-date-picker-preset-check-size',
  'date-picker:time-item': '--xh-date-picker-time-item-check-size',
  'date-range-picker:preset': '--xh-date-range-picker-preset-check-size',
  'date-range-picker:time-item': '--xh-date-range-picker-time-item-check-size',
  'time-picker:preset': '--xh-time-picker-preset-check-size',
  'time-picker:item': '--xh-time-picker-item-check-size',
  'time-range-picker:preset': '--xh-time-range-picker-preset-check-size',
  'time-range-picker:item': '--xh-time-range-picker-item-check-size',
  // 子菜单的展开 chevron：指示符档，与同一行的标记位盒同走 --xh-control-indicator-size
  'menu:item': '--xh-menu-submenu-indicator-size',
  'context-menu:item': '--xh-context-menu-submenu-indicator-size',
  'menubar:item': '--xh-menubar-submenu-indicator-size',
  // 级联分支条目行尾的展开 chevron：指示符档，与同一行的标记盒同走 --xh-control-indicator-size
  'cascader:item': '--xh-cascader-branch-arrow-size',
  // 文件条目行首的传完勾 / 失败警示（::before）：指示符档，与同一行 icon 档的删除钮并排
  'file-upload:item': '--xh-file-upload-item-mark-size',
  // 表格的排序箭头不在此列：它是 :empty 守卫的兜底字形（作者塞进钮里的图标整个顶掉它），
  // 尺寸经钮自己改接的 --xh-icon-size（--xh-table-sort-size，缺省与方盒同边长）量，走上面的常规判据
}
const statusMarksSeen = new Set()

const files = (await readdir(STYLES_DIR)).filter(f => f.endsWith('.css')).sort()
const problems = []
const exemptSeen = new Set()
let wired = 0
let portaled = 0

for (const file of files) {
  const src = (await readFile(join(STYLES_DIR, file), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
  // 只看 mask 形态的字形（真图标）；必填星号那种文字 content 不在此列
  if (!RE_GLYPH_MASK.test(src) && !RE_GLYPH_SLOT.test(src))
    continue
  if (!/--xh-icon-size\s*:/.test(src)) {
    problems.push(`${file}  画了兜底字形却没声明 --xh-icon-size，作者塞进来的 XhIcon 会落到 --xh-glyph-size-md`)
    continue
  }
  // 浮层族：这把尺必须够得着被搬走的那一侧
  const name = file.replace(/\.css$/, '')
  if (src.includes('data-part=\'positioner\']')) {
    portaled += 1
    const reachable = [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .some(([, selector, body]) => body.includes('--xh-icon-size:')
        && /data-part='(?:content|positioner)'\]/.test(selector))
    if (name in PORTAL_EXEMPT)
      exemptSeen.add(name)
    else if (!reachable)
      problems.push(`${file}  --xh-icon-size 只挂在 root 上，而浮层被搬到 portal 落点后继承不到它——作者塞进浮层的图标会落回 --xh-glyph-size-md`)
  }
  else if (name in PORTAL_EXEMPT) {
    problems.push(`${file}  登记在 PORTAL_EXEMPT 里，但它已经没有 positioner 部件了`)
  }

  // 兜底盒必须按 --xh-icon-size 量
  for (const rule of src.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const slotted = RE_GLYPH_SLOT.test(rule[2])
    if (!RE_GLYPH_MASK.test(rule[2]) && !slotted)
      continue
    const size = rule[2].match(/inline-size:([^;]+);/)?.[1]?.trim()
    const selector = rule[1].replace(/\s+/g, ' ').trim()
    // 部件取选择器主体上的那个：:has() / :not() 的参数里点到的是别的部件（子项、排除条件），不算
    const subject = selector.replace(/:(?:has|not)\((?:[^()]|\([^()]*\))*\)/g, '')
    const part = [...subject.matchAll(/\[data-part='([\w-]+)'\]/g)].at(-1)?.[1]
    const mark = `${name}:${part}`
    if (mark in STATUS_MARKS && /::(?:before|after)\b/.test(selector) && !selector.includes(':empty')) {
      statusMarksSeen.add(mark)
      const blockSize = rule[2].match(/block-size:([^;]+);/)?.[1]?.trim()
      if (!size?.startsWith(`var(${STATUS_MARKS[mark]},`) || size !== blockSize)
        problems.push(`${file} ${part} 的状态标记必须用 ${STATUS_MARKS[mark]} 同时控制宽高`)
      continue
    }
    // 只写私有槽、不写宽的规则，盒由配方量（配方的量法在下面核）
    if (slotted && size == null)
      continue
    if (!size || !/--xh-icon-size/.test(size))
      problems.push(`${file}  ${rule[1].replace(/\s+/g, ' ').trim().slice(0, 70)}  兜底字形的盒没按 --xh-icon-size 量（现在是 ${size ?? '没写'}）`)
  }
  wired++
}

// 配方的盒：宽高都按 --xh-icon-size 量，皮肤只写私有槽的那些规则才与作者图标同一把尺
const recipe = (await readFile(RECIPE_FILE, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
const recipeBox = [...recipe.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(rule => /mask:\s*var\(--xh-_glyph-mark\b/.test(rule[2]))
if (!recipeBox) {
  problems.push(`${RECIPE_FILE}  找不到读 --xh-_glyph-mark 画字形的规则`)
}
else {
  for (const prop of ['inline-size', 'block-size']) {
    const value = new RegExp(`(?:^|[\\s;])${prop}:([^;]+);`).exec(recipeBox[2])?.[1]?.trim()
    if (!value || !/--xh-icon-size/.test(value))
      problems.push(`${RECIPE_FILE}  兜底字形的盒没按 --xh-icon-size 量 ${prop}（现在是 ${value ?? '没写'}）`)
  }
}

for (const mark of Object.keys(STATUS_MARKS)) {
  if (!statusMarksSeen.has(mark))
    problems.push(`${mark} 登记了专用状态标记，但实际规则已不存在`)
}

if (problems.length) {
  console.error('[check-icon-size] ✗ 图标尺寸没接线：')
  for (const p of problems)
    console.error(`  ${p}`)
  console.error('root（浮层族是 content）上写 --xh-icon-size: var(--xh-<comp>-icon-size, var(--xh-glyph-size-md))（控件内图标按 data-size 走 sm / md / lg；--xh-glyph-size-text 只给 Tag / Kbd / Breadcrumb / Typography / Highlight 这些纯行内文字组件），兜底盒写 inline-size / block-size: var(--xh-icon-size, var(--xh-glyph-size-md))。')
  process.exit(1)
}

for (const name of Object.keys(PORTAL_EXEMPT)) {
  if (!exemptSeen.has(name))
    problems.push(`${name}.css  登记在 PORTAL_EXEMPT 里却没被扫到——名单过期了`)
}

console.log(`[check-icon-size] 通过：${wired} 份皮肤的兜底字形与作者图标同一把尺，${statusMarksSeen.size} 处固定选择标记共用各自轨道尺寸；${portaled} 个浮层族的图标尺可达（有意不流入的 ${exemptSeen.size} 个）`)
