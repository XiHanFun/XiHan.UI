#!/usr/bin/env node
// 收起态不许被 display 悄悄掀开。
//
// 皮肤给某个部件声明 display，就盖掉了浏览器的 `[hidden] { display: none }`。收起态由公共层
// css/hidden.css 统一还回去：`[data-scope][data-part][hidden][hidden]:not([data-xh-hidden-visible])`，
// 排在全部皮肤之后、特异度 (0,5,0)，同档靠源序取胜。这条门禁守住那一条能压得住的前提：
//
// ① 公共层在场：规则、特异度与「排在入口最后」三样都对；
// ② 皮肤里给部件写 display 非 none 的规则，特异度不得高过公共规则——高过了，带 hidden 的节点照样显示，
//    浮层恒亮、还因为没定位而糊在视口左上角。真要这么写，把 :not([hidden]) 写进选择器；
// ③ 皮肤不再各写一份只为还原收起态的 `<部件>[hidden] { display: none }`：公共层已经给了，写了就是重复；
// ④ 带着 hidden 仍要显示的部件（皮肤里写了 `<部件>[hidden] { display: 非 none }`），连接层必须投影
//    data-xh-hidden-visible 退出公共规则，否则公共规则压过它、那一行就没了。
//
// 家族配方（family/）同样给部件写 display，只核第 ② 条。
// 伪元素上的 display 管的是伪元素自己的盒子：宿主 display:none 时伪元素根本不生成，不判。
import { readFile } from 'node:fs/promises'
import process from 'node:process'
import { getterProjects } from '../lib/connect-getters.mjs'
import { compareSpecificity, specificity } from '../lib/css-selectors.mjs'
import { FAMILY_DIR, partOf, pseudoOf, readSkins, scopeOf, splitSelectors, subjectOf } from '../lib/skin-rules.mjs'

const PUBLIC_FILE = 'hidden.css'
const PUBLIC_SELECTOR = '[data-scope][data-part][hidden][hidden]:not([data-xh-hidden-visible])'
const OPT_OUT = 'data-xh-hidden-visible'
const ENTRY = 'packages/design/styles/index.source.css'
const CEILING = specificity(PUBLIC_SELECTOR)

const problems = []

/** 去掉复合选择器里的 :has(…)（括号配对），只留描述这个元素自己的那部分。 */
function withoutHas(compound) {
  let out = ''
  for (let i = 0; i < compound.length; i++) {
    if (!compound.startsWith(':has(', i)) {
      out += compound[i]
      continue
    }
    let depth = 0
    for (i += 4; i < compound.length; i++) {
      if (compound[i] === '(')
        depth++
      else if (compound[i] === ')' && --depth === 0)
        break
    }
  }
  return out
}

// ① 公共层
const skins = await readSkins()
const publicSkin = skins.find(s => s.file === PUBLIC_FILE)
const publicRule = publicSkin?.rules.find(r => r.selector === PUBLIC_SELECTOR)
if (!publicRule || !publicRule.decls.some(d => d.prop === 'display' && d.value === 'none'))
  problems.push(`css/${PUBLIC_FILE} 里没有 \`${PUBLIC_SELECTOR} { display: none }\`：收起态没有公共规则`)
const imports = [...(await readFile(ENTRY, 'utf8')).matchAll(/@import\s+'([^']+)'/g)].map(m => m[1])
if (imports.at(-1) !== `./css/${PUBLIC_FILE}`)
  problems.push(`${ENTRY} 的最后一条 @import 应是 ./css/${PUBLIC_FILE}（现在是 ${imports.at(-1)}）：公共规则要靠源序压过同特异度的皮肤`)

let scanned = 0
let checked = 0
let optOuts = 0
for (const skin of skins) {
  if (skin.file === PUBLIC_FILE)
    continue
  scanned++
  for (const rule of skin.rules) {
    const display = rule.decls.find(d => d.prop === 'display')?.value
    if (!display)
      continue
    const onlyDisplay = rule.decls.length === 1
    for (const branch of splitSelectors(rule.selector)) {
      if (pseudoOf(branch))
        continue
      const subject = subjectOf(branch)
      const part = partOf(subject)
      if (!part)
        continue
      const where = `css/${skin.file}:${rule.line}  ${branch}`
      // :has() 里的 [hidden] 说的是子节点收起了，收的是这个部件自己（例如只剩已收起「添加」的底栏一并让位）：
      // 它不是收起态的兜底，公共层管不到，不算
      const hiddenOnSubject = /\[hidden\]/.test(withoutHas(subject))
      if (display === 'none') {
        // ③ 只为还原收起态的那一条
        if (hiddenOnSubject && onlyDisplay && !/:not\(\[hidden\]\)/.test(subject))
          problems.push(`${where}\n    只为收起态写 display: none：公共层 css/${PUBLIC_FILE} 已经统一给了，删掉`)
        continue
      }
      if (hiddenOnSubject && !/:not\(\[hidden\]\)/.test(subject)) {
        // ④ 带着 hidden 仍要显示：连接层得投影退出标记
        const scope = scopeOf(subject) ?? skin.comp
        if (await getterProjects(scope, part, OPT_OUT))
          optOuts++
        else
          problems.push(`${where}\n    带着 hidden 仍写 display: ${display}，但 ${scope} 的 ${part} getter 没投影 ${OPT_OUT}：公共规则会压过它`)
        continue
      }
      if (/:not\(\[hidden\]\)/.test(branch))
        continue
      // ② 特异度上限
      checked++
      const sp = specificity(branch)
      if (compareSpecificity(sp, CEILING) > 0)
        problems.push(`${where}\n    display: ${display}，特异度 (${sp.join(',')}) 高过收起态的公共规则 (${CEILING.join(',')})：带 hidden 时它照样显示，选择器里补上 :not([hidden])`)
    }
  }
}

// ② 也落到家族配方上
let familyChecked = 0
for (const recipe of await readSkins(FAMILY_DIR)) {
  for (const rule of recipe.rules) {
    const display = rule.decls.find(d => d.prop === 'display')?.value
    if (!display || display === 'none')
      continue
    for (const branch of splitSelectors(rule.selector)) {
      if (pseudoOf(branch) || /\[hidden\]/.test(branch))
        continue
      familyChecked++
      const sp = specificity(branch)
      if (compareSpecificity(sp, CEILING) > 0)
        problems.push(`family/${recipe.file}:${rule.line}  ${branch}\n    display: ${display}，特异度 (${sp.join(',')}) 高过收起态的公共规则 (${CEILING.join(',')})`)
    }
  }
}

if (problems.length > 0) {
  console.error(`[check-hidden-override] 失败：${problems.length} 处\n`)
  console.error(problems.map(p => `  ${p}`).join('\n\n'))
  process.exit(1)
}

console.log(`[check-hidden-override] 通过：收起态由 css/${PUBLIC_FILE} 统一给（特异度 ${CEILING.join(',')}，排在入口最后）；${scanned} 份皮肤 ${checked} 条部件 display（另有家族配方 ${familyChecked} 条）都压得住，${optOuts} 处带 hidden 仍显示的部件都投影了 ${OPT_OUT}`)
