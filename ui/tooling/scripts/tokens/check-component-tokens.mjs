#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildComponentTokenManifest,
  COMPONENT_TOKEN_DOCS_END,
  COMPONENT_TOKEN_DOCS_START,
  COMPONENT_TOKEN_MANIFEST_PATH,
  COMPONENT_TOKEN_TYPES_PATH,
  componentTokensByComponent,
  renderComponentTokenDocs,
  renderComponentTokenTypes,
  serializeComponentTokenArtifact,
} from '../lib/component-token-manifest.mjs'

const problems = []
const docsDir = fileURLToPath(new URL('../../../../docs/components/', import.meta.url))

const expected = await buildComponentTokenManifest()
const expectedByComponent = componentTokensByComponent(expected)
const componentDocs = JSON.parse(await readFile(new URL('../../../scripts/component-docs.manifest.json', import.meta.url), 'utf8'))
const components = componentDocs.categories.flatMap(category => category.components.map(component => component.id)).sort()

async function expectFile(path, content, label) {
  const actual = await readFile(path, 'utf8').catch(() => null)
  if (actual !== content)
    problems.push(`${label} 不能由当前 CSS 重现：${path}`)
}

await expectFile(COMPONENT_TOKEN_MANIFEST_PATH, serializeComponentTokenArtifact(expected), 'manifest')
await expectFile(COMPONENT_TOKEN_TYPES_PATH, renderComponentTokenTypes(expected), 'TS 声明')

const publicSurface = JSON.parse(await readFile(new URL('../../public-surface.json', import.meta.url), 'utf8'))
const expectedNames = expected.tokens.map(token => token.name).sort()
if (JSON.stringify(publicSurface.cssSlots) !== JSON.stringify(expectedNames))
  problems.push('tooling/public-surface.json 的 cssSlots 与组件令牌 manifest 不一致')

// 状态后缀一词一义：-active 曾同时指按下、展开路径与当前项，已退役。
// 按下 -pressed、展开路径 -open、当前项 -current、选中 -selected、开着（开关类）-on
// 属性后缀同样一套写法：内衬 -p / -px / -py，尺寸 -w / -h / -size / -min-* / -max-*，字重 -font-weight，
// 行距 -leading，线粗 -thickness，只读 -readonly；分隔线、指示条、轮廓线、引导线这类线类部件的颜色
// 按落到的属性写 -bg / -border / -fg，带状态后缀的那几支（-disabled 一类）同样算
const SUFFIX_RULES = [
  [/-padding$/, '内衬写 -p / -px / -py'],
  [/(?<!line|stroke|border)-(height|width)$/, '尺寸写 -h / -w'],
  [/-(block|inline)-size$/, '尺寸写 -h / -w（最小、最大写 -min-h / -max-w）'],
  [/-line-height$/, '行距写 -leading'],
  [/-(line|link)-width$/, '线粗写 -thickness'],
  [/(?<!font)-weight$/, '字重写 -font-weight'],
  [/-read-only(-|$)/, '只读写 -readonly'],
  [/-(separator|indicator|outline|guide)-color(-|$)/, '线类部件的颜色按落到的属性写 -bg / -border / -fg'],
]
// 改过名、旧名还留在皮肤兜底位的槽（旧名 → 新名）：下个大版本连同皮肤里的兜底一起删，届时这张表也删。
// 后缀规则不查旧名；旧名已经没有皮肤在读、或新名不在清单里，说明这张表过期了
const LEGACY_SLOTS = {
  '--xh-button-group-separator-color-disabled': '--xh-button-group-separator-bg-disabled',
  '--xh-toggle-group-separator-color-disabled': '--xh-toggle-group-separator-bg-disabled',
}
for (const [legacy, current] of Object.entries(LEGACY_SLOTS)) {
  if (!expectedNames.includes(legacy))
    problems.push(`LEGACY_SLOTS 登记的旧名 ${legacy} 已经没有皮肤在读，这一行过期了`)
  if (!expectedNames.includes(current))
    problems.push(`LEGACY_SLOTS 里 ${legacy} 的新名 ${current} 不在组件槽清单里`)
}
for (const name of expectedNames) {
  if (Object.hasOwn(LEGACY_SLOTS, name))
    continue
  if (/-active(?:-|$)/.test(name))
    problems.push(`${name} 用了退役的状态后缀 -active：按下写 -pressed，展开路径写 -open，当前项写 -current，选中写 -selected`)
  for (const [re, hint] of SUFFIX_RULES) {
    if (re.test(name))
      problems.push(`${name} 的属性后缀不成套：${hint}`)
  }
}

const cemPath = new URL('../../../packages/adapters/web-components/custom-elements.json', import.meta.url)
const cem = JSON.parse(await readFile(cemPath, 'utf8'))
const cemByTag = new Map()
for (const mod of cem.modules ?? []) {
  for (const declaration of mod.declarations ?? []) {
    if (declaration.tagName)
      cemByTag.set(declaration.tagName, declaration)
  }
}

for (const component of components) {
  const expectedNames = (expectedByComponent.get(component) ?? []).map(token => token.name)
  const declaration = cemByTag.get(`xh-${component}`)
  if (!declaration) {
    problems.push(`CEM 缺少 xh-${component}，无法登记组件覆盖槽`)
    continue
  }
  const actualNames = (declaration.cssProperties ?? []).map(property => property.name)
  if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames))
    problems.push(`CEM xh-${component} 的 cssProperties 与 manifest 不一致`)

  const docsPath = join(docsDir, `${component}.md`)
  const docs = await readFile(docsPath, 'utf8').catch(() => null)
  if (docs == null) {
    problems.push(`组件文档缺失：${docsPath}`)
    continue
  }
  const expectedBlock = renderComponentTokenDocs(expectedByComponent.get(component) ?? [], { headingLevel: 3 })
  const start = docs.indexOf(COMPONENT_TOKEN_DOCS_START)
  const end = docs.indexOf(COMPONENT_TOKEN_DOCS_END)
  if (!expectedBlock) {
    if (start !== -1 || end !== -1)
      problems.push(`${component}.md 不应保留空的组件令牌区块`)
    continue
  }
  if (start === -1 || end === -1) {
    problems.push(`${component}.md 缺少 manifest 生成的组件令牌区块`)
    continue
  }
  const actualBlock = docs.slice(start, end + COMPONENT_TOKEN_DOCS_END.length)
  if (actualBlock !== expectedBlock)
    problems.push(`${component}.md 的组件令牌表与 manifest 不一致`)
  if (docs.slice(start + 1).includes(COMPONENT_TOKEN_DOCS_START) || docs.slice(end + 1).includes(COMPONENT_TOKEN_DOCS_END))
    problems.push(`${component}.md 出现重复的组件令牌区块`)
}

if (problems.length) {
  console.error('[check-component-tokens] ✗ CSS / manifest / TS / 文档 / CEM 未闭环：')
  problems.forEach(problem => console.error(`  - ${problem}`))
  process.exit(1)
}

console.log(`[check-component-tokens] 通过：${components.length} 个组件、${expected.tokens.length} 个公开槽六方完全一致`)
