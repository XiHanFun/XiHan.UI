#!/usr/bin/env node
// 门禁：兜底字形配方的两头要对上——皮肤给字形的部件，连接层要投影 data-xh-glyph；投影了的部件，皮肤要给字形。
//
// 兜底字形由 family/glyph.css 统一画：它只认节点上的 data-xh-glyph，在 :empty::before 上按私有槽
// --xh-_glyph-mark 里的令牌裁出字形；皮肤只在要画的那一态写 content: '' 并给这支槽。两头各缺一边都不会报错：
//   ① 皮肤给了槽、连接层没投影——配方不命中，伪元素只有 content，没有盒也没有遮罩，屏幕上什么都没有；
//   ② 连接层投影了、皮肤不给槽——配方空挂着，读到的是缺省的全透明遮罩，这一枚标记是死的。
// 另核两件同源的事：
//   ③ 槽只写在部件的 :empty::before 上：配方只画那一个伪元素，写在别处（::after、不带 :empty 的 ::before）没人读；
//   ④ 写了槽的皮肤自己 @import 配方：单独引入这份皮肤时配方也在场。
//
// 投影按 getter 切片认（lib/connect-getters 的 getterProjects）：经辅助函数生成属性的部件，标记写在 getter
// 交给辅助函数的属性参数里，切片才看得见。
import { readdir } from 'node:fs/promises'
import process from 'node:process'
import { componentOfConnectFile, getterProjects, gettersProjecting, HEADLESS_SRC, isConnectFile, partOfGetter } from '../lib/connect-getters.mjs'
import { partOf, readSkins, scopeOf, splitSelectors, subjectOf, subjectScope } from '../lib/skin-rules.mjs'

const ATTR = 'data-xh-glyph'
const SLOT = '--xh-_glyph-mark'
const IMPORT = '@import \'../family/glyph.css\';'
const FORCED = /forced-colors\s*:/

const problems = []
/** 皮肤给了字形的部件：「scope/part」→ 出处。 */
const slotted = new Map()
let slotRules = 0

for (const skin of await readSkins()) {
  let writes = false
  for (const rule of skin.rules) {
    if (!rule.decls.some(decl => decl.prop === SLOT))
      continue
    if (rule.stack.some(s => FORCED.test(s))) {
      problems.push(`css/${skin.file}:${rule.line}  ${rule.selector.slice(0, 96)}\n      高对比档的补救块里写了 ${SLOT}：这一档只换色，字形由常规规则给`)
      continue
    }
    writes = true
    slotRules++
    for (const branch of splitSelectors(rule.selector)) {
      const subject = subjectOf(branch)
      const part = partOf(subject)
      if (!part || !subject.endsWith(':empty::before')) {
        problems.push(`css/${skin.file}:${rule.line}  ${branch.slice(0, 96)}\n      ${SLOT} 只写在部件的 :empty::before 上：配方只画那一个伪元素，写在这里没人读`)
        continue
      }
      const key = `${scopeOf(subject) ?? subjectScope(branch, skin.comp)}/${part}`
      if (!slotted.has(key))
        slotted.set(key, `css/${skin.file}:${rule.line}`)
    }
  }
  if (writes && !skin.text.includes(IMPORT))
    problems.push(`css/${skin.file}  给了兜底字形却没有 ${IMPORT}：单独引入这份皮肤时配方不在场，字形画不出来`)
}

// ① 皮肤给了槽的部件，getter 要投影标记
for (const [key, at] of slotted) {
  const [scope, part] = key.split('/')
  if (!await getterProjects(scope, part, ATTR))
    problems.push(`${key}  ${at} 给了兜底字形，${scope} 的 connect 里这个部件的 getter 却没投影 '${ATTR}'：配方不命中，字形画不出来`)
}

// ② 投影了标记的部件，皮肤要给槽
const comps = new Set()
for (const entry of await readdir(HEADLESS_SRC, { withFileTypes: true, recursive: true })) {
  if (entry.isFile() && isConnectFile(entry.name))
    comps.add(componentOfConnectFile(entry.name))
}
let projected = 0
for (const comp of [...comps].sort()) {
  for (const getter of await gettersProjecting(comp, ATTR)) {
    projected++
    const key = `${comp}/${partOfGetter(getter)}`
    if (!slotted.has(key))
      problems.push(`${key}  ${getter} 投影了 '${ATTR}'，皮肤里却没有规则在它的 :empty::before 上写 ${SLOT}：配方空挂着，删掉投影或补上字形`)
  }
}

if (problems.length > 0) {
  console.error('[check-glyph-recipe] ✗ 兜底字形配方两头没对上：')
  for (const problem of problems)
    console.error(`  ${problem}`)
  process.exit(1)
}

console.log(`[check-glyph-recipe] 通过：${slotRules} 条皮肤规则给 ${slotted.size} 个部件的兜底字形，${projected} 个 getter 投影 ${ATTR}，两头逐个对上`)
