// 产物拼装：IconRecord 数组 -> index.mjs / index.d.mts / types.d.mts。
// 每个图标一个顶层 export const，纯对象字面量，打包器能逐个证明未被引用。

const BARE_KEY = /^[a-z_$][\w$]*$/i

/** 本包自己 dist 的生成头，指回真源。 */
export const GENERATED_HEADER = '// 由 build/build-icons.mjs 从 src/svg 生成，勿手改。'

/** 转换器产物的缺省生成头：只标「勿手改」，不指向本包的源码树。 */
const CODEGEN_HEADER = '// 由 @xihan-ui/icons 的转换器生成，勿手改。'

/** 转换器产物的类型从包入口取；本包自己的 dist 改从同目录的类型副本取。 */
const CODEGEN_TYPES_FROM = '@xihan-ui/icons'

/** 类型副本头，指回 core 的真源。 */
export const TYPES_HEADER = '// 由 core 的 icon 类型生成，勿手改。'

function quote(text) {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, '\\\'').replace(/\n/g, '\\n')}'`
}

function key(name) {
  return BARE_KEY.test(name) ? name : quote(name)
}

function attrsLiteral(attrs) {
  return `{ ${Object.entries(attrs).map(([k, v]) => `${key(k)}: ${quote(v)}`).join(', ')} }`
}

function nodeLiteral(node) {
  const parts = [`tag: ${quote(node.tag)}`]
  if (node.attrs)
    parts.push(`attrs: ${attrsLiteral(node.attrs)}`)
  if (node.children)
    parts.push(`children: [${node.children.map(nodeLiteral).join(', ')}]`)
  return `{ ${parts.join(', ')} }`
}

/** 一条记录的 JS 字面量。 */
export function recordLiteral(record) {
  const parts = [`name: ${quote(record.name)}`, `viewBox: ${quote(record.viewBox)}`]
  if (record.attrs)
    parts.push(`attrs: ${attrsLiteral(record.attrs)}`)
  parts.push(`nodes: [${record.nodes.map(nodeLiteral).join(', ')}]`)
  return `{ ${parts.join(', ')} }`
}

/** arrow-down -> ArrowDownIcon */
export function exportNameOf(name) {
  const pascal = name.split('-').map(seg => seg[0].toUpperCase() + seg.slice(1)).join('')
  return `${pascal}Icon`
}

/** 运行期模块。 */
export function renderModule(icons, { header = CODEGEN_HEADER } = {}) {
  const lines = [header, '']
  for (const { exportName, record } of icons)
    lines.push(`export const ${exportName} = ${recordLiteral(record)}`)
  lines.push('')
  return lines.join('\n')
}

/** 类型声明。类型缺省从包入口引入；本包自己的 dist 传 './types.mjs'，从同目录的副本取，包本身零依赖。 */
export function renderDeclaration(icons, { header = CODEGEN_HEADER, typesFrom = CODEGEN_TYPES_FROM } = {}) {
  const from = quote(typesFrom)
  const lines = [
    header,
    '',
    `import type { IconRecord } from ${from}`,
    '',
    `export type { IconNode, IconRecord, IconTag } from ${from}`,
    '',
  ]
  for (const { exportName, record } of icons)
    lines.push(`/** ${record.name} */\nexport declare const ${exportName}: IconRecord`)
  lines.push('')
  return lines.join('\n')
}

/** 类型副本：头 + core 那份逐字节原文。 */
export function renderTypes(coreSource) {
  return `${TYPES_HEADER}\n${coreSource}`
}

/** 类型副本对应的运行期空模块，让 ./types.mjs 这个说明符在工具链里解析得到。 */
export function renderTypesRuntime() {
  return `${GENERATED_HEADER}\n\nexport {}\n`
}
