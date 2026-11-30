#!/usr/bin/env node
// 门禁：每份皮肤都进得了全量入口、也够得着按需入口，且 index.source.css 的顺序是唯一的排序真源。
//
// 三条判据各挡一种静默失效：
//   漏进源入口       → 全量引入的人拿不到这份皮肤，组件渲染成裸元素
//   漏了子路径导出   → 按需引入的人根本 import 不到它
//   源入口重复引     → 同一份规则进两遍，等特异性下的胜负由第二遍说了算
//   扁平主入口漏段   → 生成物过期，发布出去的 index.css 少一份皮肤
//   全量入口指回包根 → 发出去的又是带注释、未压缩的那份，安装体积与开发服务器的加载量翻倍
//   @import 写在规则后 → 规范规定整条作废，浏览器不报错，只引这一份皮肤时被引的那份文件不在场
//
// 顺带把「按需产物的顺序只能由 index.source.css 过滤得来」这条钉在这里：同层内等特异性的规则靠源序
// 定胜负，另起一套排序（例如按目录读取序）会让按需与全量渲染分叉，而且分叉看不出来。
import { readdir, readFile } from 'node:fs/promises'
import { emitActionControlRecipe } from '../../../packages/design/styles/build/action-control-recipe.mjs'
import { emitChartRecipe } from '../../../packages/design/styles/build/chart-recipe.mjs'
import { emitCollectionItemRecipe } from '../../../packages/design/styles/build/collection-item-recipe.mjs'
import { DEPRECATED_SUBPATHS } from '../../../packages/design/styles/build/deprecated-subpaths.mjs'
import { emitFieldChromeRecipe } from '../../../packages/design/styles/build/field-chrome-recipe.mjs'
import { emitSwatchRecipe } from '../../../packages/design/styles/build/swatch-recipe.mjs'

const PKG = 'packages/design/styles'

const files = (await readdir(`${PKG}/css`))
  .filter(name => name.endsWith('.css'))
  .sort()

const index = await readFile(`${PKG}/index.source.css`, 'utf8')
const flat = await readFile(`${PKG}/index.css`, 'utf8')
const imported = [...index.matchAll(/@import '\.\/css\/([\w-]+\.css)'/g)].map(match => match[1])

// 子路径导出指向 build 产出的 dist/css/：源文件按属性书写，产物换成以挂载类领头（见 build/emit-entries.mjs）
const SUBPATH_PREFIX = './dist/css/'
const manifest = JSON.parse(await readFile(`${PKG}/package.json`, 'utf8'))
const exported = Object.values(manifest.exports)
  .filter(target => typeof target === 'string' && target.startsWith(SUBPATH_PREFIX))
  .map(target => target.slice(SUBPATH_PREFIX.length))
const stale = Object.values(manifest.exports)
  .filter(target => typeof target === 'string' && /^\.\/(?:css|family)\//.test(target))

const errors = []

for (const target of stale)
  errors.push(`exports 直指源文件 ${target}：按需引入拿到的是未转换的属性选择器，改指 ${target.replace('./', './dist/')}`)

// 发布的是 dist/ 下压缩过的一份：入库的两份扁平入口带着注释与段标记，只给门禁与评审读，不随包发出去
const FULL_ENTRIES = { '.': './dist/index.css', './index.css': './dist/index.css', './index.unlayered.css': './dist/index.unlayered.css' }
for (const [key, target] of Object.entries(FULL_ENTRIES)) {
  if (manifest.exports[key] !== target)
    errors.push(`exports["${key}"] 应指向压缩产物 ${target}，现为 ${JSON.stringify(manifest.exports[key])}`)
}
for (const entry of manifest.files ?? []) {
  if (['css', 'family', 'index.css', 'index.unlayered.css'].includes(entry.replace(/\/$/, '')))
    errors.push(`files 里有 ${entry}：带注释的源文件与可读入口不发布，exports 只指 dist/`)
}

try {
  await emitActionControlRecipe({ check: true })
  await emitFieldChromeRecipe({ check: true })
  await emitCollectionItemRecipe({ check: true })
  await emitSwatchRecipe({ check: true })
  await emitChartRecipe({ check: true })
}
catch (error) {
  errors.push(error instanceof Error ? error.message : String(error))
}

for (const file of files) {
  if (!imported.includes(file))
    errors.push(`css/${file} 没被 index.source.css 引入：全量引入的人拿不到它`)
  // 扁平主入口按源序逐段内联，每份皮肤恰好一段标记；多了是重复内联，少了是产物过期
  const segments = flat.split(`\n/* styles/${file} */\n`).length - 1
  if (segments !== 1)
    errors.push(`css/${file} 在生成的 index.css 里有 ${segments} 段——应恰好一段；先跑 pnpm --filter @xihan-ui/styles gen`)
  if (!exported.includes(file))
    errors.push(`css/${file} 没有子路径导出：按需引入的人 import 不到它`)
}

for (const file of imported) {
  if (!files.includes(file))
    errors.push(`index.source.css 引了不存在的 css/${file}`)
}

// 家族配方都靠 data-xh-* 属性接入，自己写部件的人按需引配方，每一份都要有子路径
const FAMILY_PREFIX = './dist/family/'
const familyFiles = (await readdir(`${PKG}/family`)).filter(name => name.endsWith('.css'))
const familyExported = Object.entries(manifest.exports)
  .filter(([, target]) => typeof target === 'string' && target.startsWith(FAMILY_PREFIX))
for (const file of familyFiles) {
  if (manifest.exports[`./${file}`] !== `${FAMILY_PREFIX}${file}`)
    errors.push(`family/${file} 没有子路径导出 ./${file} → ${FAMILY_PREFIX}${file}：按需写部件的人 import 不到这份配方`)
}
for (const [key, target] of familyExported) {
  if (!familyFiles.includes(target.slice(FAMILY_PREFIX.length)))
    errors.push(`exports["${key}"] 指向不存在的 ${target.replace('./dist/', '')}`)
}

// 改过名的旧路径指向 build 出的副本，源目录里本就没有它；它的新名字必须还在、也必须导出
for (const file of exported) {
  if (Object.hasOwn(DEPRECATED_SUBPATHS, file)) {
    const { target } = DEPRECATED_SUBPATHS[file]
    if (!files.includes(target) || !exported.includes(target))
      errors.push(`已弃用的 ${file} 改名去的 css/${target} 不在源目录或没有子路径导出`)
    continue
  }
  if (!files.includes(file))
    errors.push(`exports 指向不存在的 css/${file}`)
}
for (const [file, { target }] of Object.entries(DEPRECATED_SUBPATHS)) {
  if (files.includes(file))
    errors.push(`css/${file} 已改名为 ${target}，源目录里不该还留着旧文件`)
  if (!exported.includes(file))
    errors.push(`已弃用的 ./${file} 没有导出：旧路径要保留到 ${DEPRECATED_SUBPATHS[file].removeIn}，到期再连同 build/deprecated-subpaths.mjs 的登记一起删`)
}

const seen = new Set()
for (const file of imported) {
  if (seen.has(file))
    errors.push(`index.source.css 重复引入 css/${file}`)
  seen.add(file)
}

// @import 只能写在一切规则之前（@charset 与只声明层序的 @layer 语句除外）；写在后面的那条整条作废
const FIRST_RULE = /^\s*(?:@(?!import\b|charset\b|layer\s[\w.,\s-]+;)[a-z-][^;{]*\{|[^@\s][^\n]*\{)/m
for (const dir of ['css', 'family']) {
  for (const file of (await readdir(`${PKG}/${dir}`)).filter(name => name.endsWith('.css'))) {
    const text = (await readFile(`${PKG}/${dir}/${file}`, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
    const firstRule = text.search(FIRST_RULE)
    if (firstRule < 0)
      continue
    for (const hit of text.slice(firstRule).matchAll(/^\s*@import\s[^;]+;/gm))
      errors.push(`${dir}/${file} 的 ${hit[0].trim()} 写在规则之后，按规范整条作废：挪到文件最前（版权块之后、第一条规则之前）`)
  }
}

if (errors.length > 0) {
  console.error('[check-style-entries] ✗')
  for (const error of errors)
    console.error(`  ${error}`)
  process.exit(1)
}

console.log(`[check-style-entries] 通过：${files.length} 份皮肤都在 index.source.css 里各引一次、在生成的 index.css 里各内联一段，也都有子路径导出；全量入口指向 dist/ 下的压缩产物`)
