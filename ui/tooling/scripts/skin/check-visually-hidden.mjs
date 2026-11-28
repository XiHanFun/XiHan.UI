#!/usr/bin/env node
// 门禁：视觉隐藏配方只有一份真源。
//
// 皮肤侧的真源是 visually-hidden.css 的 .xh-visually-hidden 块；
// 脚本侧的真源是 core 的 kernel/capability/a11y/visually-hidden.ts 的 VISUALLY_HIDDEN_STYLE（headless 的 connect 直接从 core 引）。
// 两边的配方逐条同值，各皮肤为自己的隐藏输入 / 活动区域带一份时，也必须与真源逐条一致：
// 少一条（比如漏 white-space: nowrap）1px 宽的盒会把文本挤成竖排，撑高布局；
// 值不同（比如 clip 改 clip-path 以外的写法）在某些引擎上会露出一角。
//
// 始终隐藏的部件（活动区域、读屏回执、隐藏输入）由连接层投影 data-xh-visually-hidden，配方只在真源块里认它；
// 只在某种布局下才隐藏的部件由皮肤按条件套一份拷贝，逐个登记。
//
// 校验三件事：
// ① 皮肤里凡含 clip-path: inset(50%) 的规则块必须登记在 CONDITIONAL_COPIES，且真源的每条声明都原样在场（皮肤可再追加自己的声明）；
// ② headless 的 connect 里不许再内联 clipPath: 'inset(50%)'，必须 import VISUALLY_HIDDEN_STYLE；
// ③ 投影了 data-xh-visually-hidden 的组件，皮肤头上 @import './visually-hidden.css'，反之亦然。
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { componentOfConnectFile, isConnectFile } from '../lib/connect-getters.mjs'

const STYLES_DIR = 'packages/design/styles/css'
const SOURCE_CSS = join(STYLES_DIR, 'visually-hidden.css')
const SOURCE_TS = 'packages/engine/core/src/kernel/capability/a11y/visually-hidden.ts'
const HEADLESS_SRC = 'packages/engine/headless/src'
const MARKER = /clip-path\s*:\s*inset\(50%\)/
const INLINE_MARKER = /clipPath\s*:\s*['"]inset\(50%\)['"]/
/** 真源块里给连接层投影的部件那一支选择器。 */
const PROJECTED_SELECTOR = '[data-scope][data-xh-visually-hidden]'
const IMPORT_SOURCE = /^@import\s+['"]\.\/visually-hidden\.css['"];/m
/**
 * 皮肤里还留着拷贝的：部件只在某种布局下才隐藏，隐不隐藏是皮肤的排版取舍，
 * 连接层不该替它投影（投影只给始终隐藏的部件）。
 */
const CONDITIONAL_COPIES = {
  'radio-group': 'segmented 形态的轨道里不排组标题：标题只在这一形态下视觉隐藏，仍作可及名',
  'side-nav': '收成图标栏时链接文字视觉隐藏、仍作可及名，展开或浮出面板里照常显示',
}

/** 去掉块注释：注释里写的声明不算。 */
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** 把一段声明文本拆成 属性 → 值（空白归一化）。 */
function declarations(body) {
  const out = new Map()
  for (const [, prop, value] of body.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g))
    out.set(prop.trim(), value.replace(/\s+/g, ' ').trim())
  return out
}

/** 取皮肤里每个最内层规则块：选择器 + 声明集合。 */
function ruleBlocks(css) {
  const out = []
  const re = /([^{};]+)\{([^{}]*)\}/g
  for (let m = re.exec(css); m !== null; m = re.exec(css)) {
    const selector = m[1].trim()
    if (selector.startsWith('@'))
      continue
    out.push({ selector, body: m[2], decls: declarations(m[2]) })
  }
  return out
}

/** camelCase → kebab-case，对齐内联样式键与 CSS 属性名。 */
function kebab(key) {
  return key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)
}

/** 递归列出 headless 源码里的 connect 文件：主文件与按部件组拆出去的 `<名>.connect.<组>.ts` 都在内。 */
async function walk(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory())
      out.push(...await walk(path))
    else if (isConnectFile(entry.name))
      out.push(path)
  }
  return out
}

const sourceCss = stripComments(await readFile(SOURCE_CSS, 'utf8'))
const selectorsOf = block => block.selector.split(',').map(s => s.trim())
const sourceBlock = ruleBlocks(sourceCss).find(b => selectorsOf(b).includes('.xh-visually-hidden'))
if (!sourceBlock || !MARKER.test(sourceBlock.body)) {
  console.error(`${SOURCE_CSS} 里找不到带 clip-path: inset(50%) 的 .xh-visually-hidden 块`)
  process.exit(1)
}
if (!selectorsOf(sourceBlock).includes(PROJECTED_SELECTOR)) {
  console.error(`${SOURCE_CSS} 的真源块要同时认 ${PROJECTED_SELECTOR}：连接层投影的部件靠它取配方`)
  process.exit(1)
}
const canonical = sourceBlock.decls

const errors = []

// 真源两边对齐：TS 常量的每个键换成 kebab 后，与 CSS 块逐条同值、条数相同
const sourceTs = await readFile(SOURCE_TS, 'utf8')
const tsBody = sourceTs.match(/VISUALLY_HIDDEN_STYLE\s*=\s*\{([\s\S]*?)\}/)?.[1] ?? ''
const tsDecls = new Map()
for (const [, key, value] of tsBody.matchAll(/(\w+)\s*:\s*['"]([^'"]*)['"]/g))
  tsDecls.set(kebab(key), value.replace(/\s+/g, ' ').trim())
for (const [prop, value] of canonical) {
  if (!tsDecls.has(prop))
    errors.push(`${SOURCE_TS} 缺 ${prop}（皮肤真源为 ${prop}: ${value}）`)
  else if (tsDecls.get(prop) !== value)
    errors.push(`${SOURCE_TS} 的 ${prop} 是 ${tsDecls.get(prop)}，皮肤真源是 ${value}`)
}
for (const prop of tsDecls.keys()) {
  if (!canonical.has(prop))
    errors.push(`${SOURCE_TS} 多出 ${prop}，皮肤真源没有这条`)
}

// ① 皮肤：拷贝只留给「按布局条件才隐藏」的部件，登记在册；每个含标记的规则块都得把真源声明原样带齐
let skinBlocks = 0
const copiesSeen = new Set()
const files = (await readdir(STYLES_DIR)).filter(f => f.endsWith('.css')).sort()
for (const file of files) {
  if (file === 'visually-hidden.css')
    continue
  const css = stripComments(await readFile(join(STYLES_DIR, file), 'utf8'))
  for (const block of ruleBlocks(css)) {
    if (!MARKER.test(block.body))
      continue
    skinBlocks++
    const scope = file.replace(/\.css$/, '')
    if (scope in CONDITIONAL_COPIES)
      copiesSeen.add(scope)
    else
      errors.push(`${file} 的 ${block.selector} 自带一份视觉隐藏配方：始终隐藏的部件改由连接层投影 data-xh-visually-hidden、皮肤 @import './visually-hidden.css'；按条件隐藏的登记进 CONDITIONAL_COPIES`)
    for (const [prop, value] of canonical) {
      if (!block.decls.has(prop))
        errors.push(`${file} 的 ${block.selector} 缺 ${prop}: ${value}（与 .xh-visually-hidden 不一致）`)
      else if (block.decls.get(prop) !== value)
        errors.push(`${file} 的 ${block.selector} 把 ${prop} 写成 ${block.decls.get(prop)}，.xh-visually-hidden 是 ${value}`)
    }
  }
}

// ② headless：connect 里只许引用共享常量，不许内联配方
let connectFiles = 0
let importers = 0
for (const path of await walk(HEADLESS_SRC)) {
  connectFiles++
  const src = await readFile(path, 'utf8')
  const file = path.replaceAll('\\', '/')
  if (INLINE_MARKER.test(src))
    errors.push(`${file} 内联了 clipPath: 'inset(50%)' 配方，改为 import { VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'`)
  if (/VISUALLY_HIDDEN_STYLE/.test(src)) {
    importers++
    if (!/import\s*\{[^}]*\bVISUALLY_HIDDEN_STYLE\b[^}]*\}\s*from\s*['"]@xihan-ui\/core['"]/.test(src))
      errors.push(`${file} 用了 VISUALLY_HIDDEN_STYLE 却没有从 @xihan-ui/core 导入`)
  }
}

for (const scope of Object.keys(CONDITIONAL_COPIES)) {
  if (!copiesSeen.has(scope))
    errors.push(`${scope} 登记在 CONDITIONAL_COPIES 里，皮肤里却已经没有视觉隐藏的拷贝——名单过期了`)
}

// ③ 投影与引入对账：投影了 data-xh-visually-hidden 的组件，皮肤必须 @import 配方（单独引入时配方才在场）；
//    引了配方却不投影的，引入是多余的
const projectors = new Set()
for (const path of await walk(HEADLESS_SRC)) {
  if (/['"]data-xh-visually-hidden['"]\s*:/.test(await readFile(path, 'utf8')))
    projectors.add(componentOfConnectFile(path.replaceAll('\\', '/').split('/').at(-1)))
}
for (const file of files) {
  const scope = file.replace(/\.css$/, '')
  if (file === 'visually-hidden.css')
    continue
  const imports = IMPORT_SOURCE.test(await readFile(join(STYLES_DIR, file), 'utf8'))
  if (projectors.has(scope) && !imports)
    errors.push(`${file}：${scope} 的连接层投影了 data-xh-visually-hidden，皮肤头上要 @import './visually-hidden.css'`)
  if (!projectors.has(scope) && imports)
    errors.push(`${file} 引了 visually-hidden.css，${scope} 的连接层却没有投影 data-xh-visually-hidden`)
}
for (const scope of projectors) {
  if (!files.includes(`${scope}.css`))
    errors.push(`${scope} 的连接层投影了 data-xh-visually-hidden，却没有同名皮肤`)
}

if (errors.length > 0) {
  console.error('check-visually-hidden: 视觉隐藏配方不一致')
  for (const e of errors)
    console.error(`  - ${e}`)
  process.exit(1)
}

console.log(`check-visually-hidden: 真源 ${canonical.size} 条声明；${projectors.size} 个组件投影 data-xh-visually-hidden、皮肤都引了配方；按条件隐藏的拷贝 ${skinBlocks} 块（登记 ${copiesSeen.size} 份）与真源一致；${connectFiles} 份 connect 无内联配方，${importers} 份引用共享常量`)
