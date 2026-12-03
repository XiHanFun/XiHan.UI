// 由组件源码生成文档站的组件参考页：一个组件一页。
//
// 数据来源三处，都是机读的：
//   - headless 产物：解剖（parts）、必备部件（requiredParts）、键盘表（含 APG 出处）
//   - headless 源码类型：Schema 的 props / state / event，以及 XxxApi 接口成员
//   - 适配器源码：Vue 导出名、自定义元素标签名、组合式函数名、皮肤文件
// 中文名与分类归属来自 component-docs.manifest.json，需人工维护；
// 代码里有而 manifest 里没登记的组件会让本脚本失败，不会被静默漏掉。
//
// 示例不在生成范围内：写在 docs/.vitepress/demos/<组件>/ 下，本脚本只负责发现并挂上去。
// 同一个示例的各框架版本同名不同扩展名（01-basic.vue / 01-basic.html），按基名归并成一条，
// 落进页面的 src 不带扩展名，由文档站按当前选中的框架取对应文件。
// 用法：node scripts/gen-component-docs.mjs [--check | --data <文件>]

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { stripFileHeader } from '../tooling/file-header.mjs'
import {
  COMPONENT_TOKEN_MANIFEST_PATH,
  componentTokensByComponent,
  renderComponentTokenDocs,
} from '../tooling/scripts/lib/component-token-manifest.mjs'
import { componentOfConnectFile, isConnectFile, SHARED_ATTR_HELPERS } from '../tooling/scripts/lib/connect-getters.mjs'
import { SHARED_RELATION } from '../tooling/scripts/lib/keyframe-relations.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const uiRoot = path.resolve(here, '..')
const repoRoot = path.resolve(uiRoot, '..')
const docsRoot = path.join(repoRoot, 'docs')
const outDir = path.join(docsRoot, 'components')
const demosRoot = path.join(docsRoot, '.vitepress', 'demos')

const checkOnly = process.argv.includes('--check')

// 中文名与分类：渲染与校验都读它，声明须早于使用它的函数
const manifest = JSON.parse(
  fs.readFileSync(path.join(here, 'component-docs.manifest.json'), 'utf8'),
)
// 组件缺省即正式、不挂标；alpha / new / updated 逐条写在清单条目的 status 上
function componentStatus(entry) {
  return entry.status
}

// 示例的框架清单：id / 显示名 / 扩展名 / 语法高亮语言 / 文档站是否已接入渲染。
// 本脚本、门禁与文档站读同一份，加一个框架只改那个文件
const { frameworks } = JSON.parse(
  fs.readFileSync(path.join(here, 'demo-frameworks.json'), 'utf8'),
)

/** kebab → PascalCase */
const pascal = id => id.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase())
/** kebab → camelCase */
function camel(id) {
  const p = pascal(id)
  return p[0].toLowerCase() + p.slice(1)
}

// ── 产物元数据 ────────────────────────────────────────────────────────────────

const headless = await import(
  new URL('../packages/engine/headless/dist/index.js', import.meta.url).href,
)

function runtimeMeta(id) {
  const key = camel(id)
  const anatomy = headless[`${key}Anatomy`]
  const meta = headless[`${key}Meta`]
  const keyboard = headless[`${key}Keyboard`]
  if (!anatomy || !meta || !keyboard) {
    throw new Error(`组件 ${id} 缺少 anatomy / meta / keyboard 三件中的某一件`)
  }
  return {
    parts: anatomy.parts,
    requiredParts: meta.requiredParts,
    keyboard,
  }
}

// ── 适配器产物 ────────────────────────────────────────────────────────────────

const vueIndex = fs.readFileSync(
  path.join(uiRoot, 'packages/adapters/vue/dist/index.d.ts'),
  'utf8',
)
// 产物按模块拆开之后 barrel 里不再有 declare，公开名散在 import 与末尾那条 export 列表里。
// 两种形态都收：只认 declare 会让整列 Vue 组件在文档里凭空消失
const vueExports = new Set([
  ...[...vueIndex.matchAll(/declare (?:const|function) (Xh[A-Za-z0-9]+|use[A-Za-z0-9]+)/g)].map(m => m[1]),
  ...[...vueIndex.matchAll(/\b(Xh[A-Z][A-Za-z0-9]*|use[A-Z][A-Za-z0-9]*)\b/g)].map(m => m[1]),
])

const wcDefine = fs.readFileSync(path.join(uiRoot, 'packages/adapters/web-components/src/define.ts'), 'utf8')
const wcTags = new Set([...wcDefine.matchAll(/['"`](xh-[a-z0-9-]+)['"`]/g)].map(m => m[1]))

// 自定义元素清单只提供公开事件；组件覆盖槽由 CSS 生成 manifest 单独提供。
const cem = JSON.parse(
  fs.readFileSync(path.join(uiRoot, 'packages/adapters/web-components/custom-elements.json'), 'utf8'),
)
const cemByTag = new Map()
for (const mod of cem.modules ?? []) {
  for (const decl of mod.declarations ?? []) {
    if (decl.tagName)
      cemByTag.set(decl.tagName, decl)
  }
}

const componentTokenEntries = componentTokensByComponent(
  JSON.parse(fs.readFileSync(COMPONENT_TOKEN_MANIFEST_PATH, 'utf8')),
)

/** 公开事件来自 CEM；组件级令牌来自 CSS 生成 manifest。 */
function elementSurface(id) {
  const decl = cemByTag.get(`xh-${id}`)
  return {
    events: decl?.events ?? [],
    componentTokens: componentTokenEntries.get(id) ?? [],
  }
}

// ── 连接层属性面：数据属性与 ARIA ─────────────────────────────────────────────

const headlessSrc = path.join(uiRoot, 'packages/engine/headless/src')

/**
 * 收集 connect 源码里的顶层 const：属性值常写成 `const stateAttr = open ? 'open' : 'closed'`
 * 这样的中间量，不顺着查一层，表里落下的就是「stateAttr」这种对读者无意义的名字。
 */
function localBindings(sf) {
  const map = new Map()
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      map.set(node.name.text, node)
    }
    // `const { placement, itemTone } = frame`：成员落在连接层基座的工厂里，顺着工厂找到它在那边的写法
    else if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer && ts.isIdentifier(node.initializer)) {
      for (const element of node.name.elements) {
        if (!ts.isIdentifier(element.name))
          continue
        const key = element.propertyName && ts.isIdentifier(element.propertyName) ? element.propertyName.text : element.name.text
        const member = frameMember(node.initializer, key)
        if (member)
          map.set(element.name.text, member)
      }
    }
    // function 声明的本地辅助也收：spreadHelper 顺着 `...name(…)` 找到它的函数体
    else if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      map.set(node.name.text, node)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return map
}

/**
 * 字符串字面量联合类型 → `'a' | 'b'`；不是这种类型返回 null。
 * 类型节点按它自己所在的文件读：connect 拆成几份时，声明可能落在另一份里。
 */
function literalUnionText(typeNode, sf) {
  const members = unionMembers(typeNode, typeNode?.getSourceFile() ?? sf)
  return members ? members.map(m => `'${m}'`).join(' | ') : null
}

// connect 的取值常落在导入的函数、本地小函数或成员访问上（`toStatus(state.get())`、`s.status`），
// 语法树读不出取值集合，原先只好把源码原文抄进表里。这时问类型检查器：表达式的类型是字符串字面量联合，
// 就落成联合。开 strict：可能缺席的取值（undefined）要留在联合里，表里才写得出「条件成立时才出现」。
const connectFiles = fs
  .readdirSync(headlessSrc, { withFileTypes: true })
  .filter(d => d.isDirectory())
  .map(d => path.join(headlessSrc, d.name, `${d.name}.connect.ts`))
  .filter(file => fs.existsSync(file))
const connectProgram = ts.createProgram(connectFiles, {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  skipLibCheck: true,
  strict: true,
  noEmit: true,
})
const connectChecker = connectProgram.getTypeChecker()

/**
 * 某组件 connect 的全部源码文件：主文件 `<名>.connect.ts` 在前，按部件组拆出去的 `<名>.connect.<组>.ts`
 * 按文件名排在后（各组由主文件引入，已在上面的类型程序里）；没有主文件时为空表。
 */
function connectFilesOf(id) {
  const dir = path.join(headlessSrc, id)
  const main = `${id}.connect.ts`
  if (!fs.existsSync(path.join(dir, main)))
    return []
  const groups = fs.readdirSync(dir)
    .filter(name => name !== main && isConnectFile(name) && componentOfConnectFile(name) === id)
    .sort()
  return [main, ...groups].map(name => path.join(dir, name))
}

/**
 * 按表达式的类型写取值：字符串与布尔字面量落成 `'a' | 'b'`，数值写「数值」（数字字面量照写），
 * 可能缺席的（undefined / null）再补一个 undefined；别的类型（任意字符串、对象）返回 null。
 * `String(index)` 这类把数值转成串的，按参数的类型算。
 */
function literalUnionOfType(node, sf) {
  if (connectProgram.getSourceFile(sf.fileName) !== sf)
    return null
  const target = ts.isCallExpression(node) && node.expression.getText(sf) === 'String' && node.arguments.length === 1
    ? node.arguments[0]
    : node
  const type = connectChecker.getTypeAtLocation(target)
  const values = []
  let absent = false
  for (const member of type.isUnion() ? type.types : [type]) {
    if (member.isStringLiteral())
      values.push(`'${member.value}'`)
    else if (member.isNumberLiteral())
      values.push(String(member.value))
    else if (member.flags & ts.TypeFlags.BooleanLiteral)
      values.push(`'${connectChecker.typeToString(member)}'`)
    else if (member.flags & ts.TypeFlags.Number)
      values.push('数值')
    else if (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void))
      absent = true
    else
      return null
  }
  if (values.length === 0)
    return null
  return absent ? [...values, 'undefined'].join(' | ') : values.join(' | ')
}

/** 标识符在这份 connect 里绑到的变量声明（按作用域，不按名字）；不是变量或不在本文件返回 null。 */
/**
 * 连接层基座（shared 下的 createXxxFrame）的成员：`const frame = createXxxFrame(…)` 之后，
 * `const { a } = frame` 与 `frame.a` 都指向工厂返回对象里的同名成员。在工厂函数体里找到它：
 * 简写成员取函数体里的同名声明，带值的成员包成一份只有 initializer 的声明。不是这种写法返回 null。
 */
function frameMember(frameIdent, name) {
  const holder = connectChecker.getSymbolAtLocation(frameIdent)?.valueDeclaration
  if (!holder || !ts.isVariableDeclaration(holder) || !holder.initializer || !ts.isCallExpression(holder.initializer))
    return null
  let factory = connectChecker.getSymbolAtLocation(holder.initializer.expression)
  if (factory && (factory.flags & ts.SymbolFlags.Alias))
    factory = connectChecker.getAliasedSymbol(factory)
  const fn = factory?.valueDeclaration
  // 只认基座工厂（createXxxFrame）：别的函数按分支返回不同的字面量，取哪一支都会把取值写死
  if (!fn || !ts.isFunctionDeclaration(fn) || !fn.body || !/^create\w*Frame$/.test(fn.name?.text ?? ''))
    return null
  const result = fn.body.statements.findLast(s => ts.isReturnStatement(s) && s.expression && ts.isObjectLiteralExpression(s.expression))
  if (!result)
    return null
  const fsf = fn.getSourceFile()
  for (const prop of result.expression.properties) {
    if (!prop.name || prop.name.getText(fsf) !== name)
      continue
    if (ts.isPropertyAssignment(prop))
      return { initializer: prop.initializer, type: undefined, getSourceFile: () => fsf }
    if (ts.isShorthandPropertyAssignment(prop)) {
      for (const statement of fn.body.statements) {
        if (!ts.isVariableStatement(statement))
          continue
        const local = statement.declarationList.declarations.find(d => ts.isIdentifier(d.name) && d.name.text === name && d.initializer)
        if (local)
          return local
      }
    }
    return null
  }
  return null
}

function declarationOf(node, sf) {
  if (connectProgram.getSourceFile(sf.fileName) !== sf)
    return null
  const decl = connectChecker.getSymbolAtLocation(node)?.valueDeclaration
  return decl && ts.isVariableDeclaration(decl) && decl.getSourceFile() === sf ? decl : null
}

/** 读出来的取值还像源码：去掉字面量与联合的分隔之后仍带 `props.` 或运算、调用、成员访问的符号。 */
function readsAsSource(text) {
  const rest = text.replace(/'[^']*'/g, '').replace(/ \| /g, ' ')
  return /\bprops\.|[()?!&|.=<>+…]/.test(rest)
}

/**
 * 联合整理成读者看的样子：去掉重复的取值（两条分支各给一份同样的联合），undefined 不当取值写——
 * 它的意思是这一项不满足时属性不落到 DOM 上。
 */
function tidyAttrUnion(text) {
  const parts = [...new Set(text.split(' | ').map(part => part.trim()))]
  if (parts.length < 2)
    return text
  const kept = parts.filter(part => part !== 'undefined')
  if (kept.length === 0 || kept.length === parts.length)
    return kept.join(' | ')
  return `${kept.join(' | ')}（条件成立时才出现）`
}

/**
 * 把属性值表达式压成一句人读得懂的话；认不出就原样截断。
 * 节点按它自己所在的文件读（读不到所在文件时才用 fallbackSf）：connect 按部件组拆成几份时，
 * 顺着本地绑定解到的声明可能落在另一份里。
 */
function readAttrValue(node, fallbackSf, locals, seen = new Set()) {
  if (!node)
    return ''
  const sf = node.getSourceFile() ?? fallbackSf

  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    return `'${node.text}'`
  if (node.kind === ts.SyntaxKind.TrueKeyword)
    return `'true'`
  if (node.kind === ts.SyntaxKind.FalseKeyword)
    return `'false'`

  if (ts.isParenthesizedExpression(node))
    return readAttrValue(node.expression, sf, locals, seen)

  if (ts.isConditionalExpression(node)) {
    const a = readAttrValue(node.whenTrue, sf, locals, seen)
    const b = readAttrValue(node.whenFalse, sf, locals, seen)
    return a && b && a !== b ? `${a} | ${b}` : a || b
  }

  // `${ids.label} ${ids.value-text}` 这类拼接：逐段解出来再拼回去
  if (ts.isTemplateExpression(node)) {
    const parts = [node.head.text]
    for (const span of node.templateSpans)
      parts.push(readAttrValue(span.expression, sf, locals, seen), span.literal.text)
    return parts.join('').trim()
  }

  if (ts.isPropertyAccessExpression(node)) {
    const owner = node.expression.getText(sf)
    // ids.content：scope.ids() 发的部件 id
    if (owner === 'ids')
      return `\`${node.name.text}\` 部件的 id`
    // prop('translations')?.close：落成 props.translations.close 更好读
    if (/^prop\('translations'\)$/.test(owner))
      return `props.translations.${node.name.text}`
    // position?.placement：落位是定位引擎按可用空间算出来的，不是 props 里那个首选值
    if (owner === 'position' && node.name.text === 'placement')
      return '定位引擎算出的实际落位'
    // frame.x：连接层基座的成员，按它在工厂里的写法读
    const member = ts.isIdentifier(node.expression) && !seen.has(`frame:${node.name.text}`) ? frameMember(node.expression, node.name.text) : null
    if (member)
      return readAttrValue(member.initializer, sf, locals, new Set(seen).add(`frame:${node.name.text}`))
  }
  if (ts.isElementAccessExpression(node)
    && node.expression.getText(sf) === 'ids'
    && ts.isStringLiteral(node.argumentExpression)) {
    return `\`${node.argumentExpression.text}\` 部件的 id`
  }

  if (ts.isCallExpression(node)) {
    const fn = node.expression.getText(sf)
    // prop('x') 直读同名 prop；dataAttr/ariaAttr 条件为真才落到 DOM 上
    if (fn === 'prop' && ts.isStringLiteral(node.arguments[0]))
      return `props.${node.arguments[0].text}`
    if (fn === 'dataAttr')
      return `''（条件成立时才出现）`
    if (fn === 'ariaAttr')
      return `'true'（条件成立时才出现）`
    // triggerId(x) / contentId(x) 一族：按名字就能认出是在发某个部件的 id
    const idHelper = /^(\w+)Id$/.exec(fn)
    if (idHelper)
      return `\`${idHelper[1].replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}\` 部件的 id`
    // stateAttr(item) 这类本地小函数：查到声明，优先读它的返回类型，其次读函数体；
    // frame.segmentText(…) 是连接层基座的成员函数，到工厂里取它的写法
    const callee = node.expression
    const frameFn = ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression)
      ? frameMember(callee.expression, callee.name.text)
      : null
    const decl = frameFn ?? (ts.isIdentifier(node.expression) ? locals.get(fn) : null)
    const fnNode = decl?.initializer
    if (fnNode && (ts.isArrowFunction(fnNode) || ts.isFunctionExpression(fnNode)) && !seen.has(fn)) {
      const next = new Set(seen).add(fn)
      const byType = literalUnionText(fnNode.type, sf)
      if (byType)
        return byType
      if (ts.isArrowFunction(fnNode) && !ts.isBlock(fnNode.body))
        return readAttrValue(fnNode.body, sf, locals, next)
    }
  }

  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)
    return readAttrValue(node.left, sf, locals, seen) || readAttrValue(node.right, sf, locals, seen)

  // 中间量顺着查一层：const stateAttr = open ? 'open' : 'closed'。绑定由类型检查器按作用域找，
  // 同一份 connect 里别处的同名局部量不会认错；读成一句说明（部件 id、定位落位）或字面量联合就照用，
  // 读出来仍是源码（`props.variant`、只写了类型别名的 `status`）再按类型写取值集合
  if (ts.isIdentifier(node) && !seen.has(node.text)) {
    const decl = declarationOf(node, sf) ?? locals.get(node.text)
    if (decl) {
      const next = new Set(seen).add(node.text)
      const resolved = literalUnionText(decl.type, sf) || readAttrValue(decl.initializer, sf, locals, next)
      if (resolved && !readsAsSource(resolved))
        return resolved
      return literalUnionOfType(node, sf) ?? resolved
    }
  }

  const typed = literalUnionOfType(node, sf)
  if (typed)
    return typed
  const text = typeText(node, sf)
  return text.length > 56 ? `${text.slice(0, 53)}…` : text
}

/** getXxxProps → 部件名，驼峰段转 kebab。 */
function getterPart(getter) {
  return getter
    .replace(/^get/, '')
    .replace(/Props$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}

/**
 * `...press(part)` / `...pressing` 展开到的本地辅助：名字与函数体；解不到或正在展开中（环）返回 null。
 * 判据与门禁 tooling/scripts/lib/connect-getters.mjs 的 spreadsProject 同一套（check-press-feedback ⑧）：
 * 展开的是本地调用 `...name(…)`，或本地绑定 `...name` 且绑定写成 `const name = 本地调用(…)`；辅助必须是
 * 同一份 connect 里声明的函数（const 箭头 / 函数表达式或 function 声明）。展开的是导入、对象字面量、
 * `parts.root.attrs` 这类成员访问都不算——门禁不算的，这里也不落进表。
 */
function spreadHelper(expr, locals, expanding) {
  let name = null
  if (ts.isCallExpression(expr) && ts.isIdentifier(expr.expression)) {
    name = expr.expression.text
  }
  else if (ts.isIdentifier(expr)) {
    const bound = locals.get(expr.text)
    const init = bound && ts.isVariableDeclaration(bound) ? bound.initializer : null
    if (init && ts.isCallExpression(init) && ts.isIdentifier(init.expression))
      name = init.expression.text
  }
  if (!name || expanding.has(name))
    return null
  const decl = locals.get(name)
  if (!decl)
    return sharedAttrHelper(name)
  const fn = ts.isFunctionDeclaration(decl) ? decl : decl.initializer
  if (!(ts.isFunctionDeclaration(fn) || ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) || !fn.body)
    return null
  return { name, body: fn.body }
}

const sharedAttrHelpers = new Map()

/**
 * 登记在 SHARED_ATTR_HELPERS 里的共享属性函数（门禁 lib/connect-getters.mjs 把它们就地展开）：名字与它
 * `return { … }` 的那个对象字面量；不是登记的名字返回 null。几个组件共用的清空钮、隐藏输入与带键按压通道
 * 收进 shared 以后，表里的属性照旧按组件列出，与门禁看见的一致。
 */
function sharedAttrHelper(name) {
  if (!Object.hasOwn(SHARED_ATTR_HELPERS, name))
    return null
  if (!sharedAttrHelpers.has(name)) {
    const file = path.join(headlessSrc, SHARED_ATTR_HELPERS[name])
    const sf = connectProgram.getSourceFile(file) ?? ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
    const fn = sf.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === name)
    const returned = fn?.body?.statements.findLast(s => ts.isReturnStatement(s) && s.expression && ts.isObjectLiteralExpression(s.expression))
    if (!returned)
      throw new Error(`[gen-component-docs] 共享属性函数 ${name} 在 ${SHARED_ATTR_HELPERS[name]} 里找不到 return { … }`)
    sharedAttrHelpers.set(name, { name, body: returned.expression })
  }
  return sharedAttrHelpers.get(name)
}

/**
 * 一次对共享属性函数的调用（`clearTriggerProps({ label: label.clearTrigger, … })`）铺出的属性表；不是这种调用返回 null。
 * 函数里取值恰好是 `o.字段` 的，换成调用处给这个字段的那段表达式：表里写的是组件自己的取值，与改写前一致。
 */
function sharedCallAttrs(n, locals, expanding) {
  if (!ts.isCallExpression(n) || !ts.isIdentifier(n.expression) || expanding.has(n.expression.text))
    return null
  const shared = sharedAttrHelper(n.expression.text)
  if (!shared)
    return null
  const fields = new Map()
  const arg = n.arguments[0]
  for (const p of arg && ts.isObjectLiteralExpression(arg) ? arg.properties : []) {
    if (ts.isPropertyAssignment(p) && p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)))
      fields.set(p.name.text, p.initializer)
    else if (ts.isShorthandPropertyAssignment(p))
      fields.set(p.name.text, p.name)
  }
  expanding.add(shared.name)
  const out = new Map()
  for (const [key, value] of literalAttrs(shared.body, locals, expanding)) {
    const field = ts.isPropertyAccessExpression(value) && ts.isIdentifier(value.expression) && value.expression.text === 'o' ? value.name.text : null
    out.set(key, field && fields.has(field) ? fields.get(field) : value)
  }
  expanding.delete(shared.name)
  return out
}

/** 键是铺到 DOM 上的 data-* / aria-* / role 之一才进表；其余是事件、id、style 这类。 */
function attrBucket(key) {
  if (key.startsWith('data-'))
    return 'data'
  if (key.startsWith('aria-') || key === 'role')
    return 'aria'
  return null
}

/**
 * 一棵子树里写在对象字面量上的属性键 → 值表达式。
 * 同一字面量里后写的盖先写的（JS 展开语义：`{ ...stateAttrs(), 'data-state': picking ? … }` 以后者为准）；
 * 不同字面量之间（getter 分支各返回一个对象）先出现的算数。`...helper(…)` 展开时把辅助函数体的表在
 * 展开处并进来；expanding 是正在展开的辅助名栈，辅助互相展开的环走到这里就停。
 */
function literalAttrs(node, locals, expanding) {
  const out = new Map()
  const visit = (n) => {
    // 本地辅助的函数体直接是一次共享属性函数调用（`const press = key => keyedPressProps({ … })`）：并进它的表
    const shared = sharedCallAttrs(n, locals, expanding)
    if (shared) {
      for (const [key, value] of shared) {
        if (!out.has(key))
          out.set(key, value)
      }
    }
    if (ts.isObjectLiteralExpression(n)) {
      const own = new Map()
      for (const m of n.properties) {
        const sharedSpread = ts.isSpreadAssignment(m) ? sharedCallAttrs(m.expression, locals, expanding) : null
        if (sharedSpread) {
          for (const [key, value] of sharedSpread)
            own.set(key, value)
          continue
        }
        if (ts.isSpreadAssignment(m)) {
          const helper = spreadHelper(m.expression, locals, expanding)
          if (!helper)
            continue
          expanding.add(helper.name)
          for (const [key, value] of literalAttrs(helper.body, locals, expanding))
            own.set(key, value)
          expanding.delete(helper.name)
          continue
        }
        if (!ts.isPropertyAssignment(m) || !m.name)
          continue
        const key = ts.isStringLiteral(m.name) || ts.isIdentifier(m.name) ? m.name.text : null
        if (key && attrBucket(key))
          own.set(key, m.initializer)
      }
      for (const [key, value] of own) {
        if (!out.has(key))
          out.set(key, value)
      }
    }
    ts.forEachChild(n, visit)
  }
  visit(node)
  return out
}

/**
 * 从 connect 源码里把每个部件铺到 DOM 上的 data-* / aria-* / role 抓出来。
 * 只认字面量键，动态拼出来的键抓不到——那类目前一个都没有。
 * getter 里 `...press(part)` 这样展开的本地辅助顺着解进去：按压通道的 data-pressed 多写在辅助里，
 * 不解的话表里就缺这一行，与门禁 ⑧ 的口径对不上。
 *
 * connect 按部件组拆成几份时（主文件建共享上下文，各组的 getter 落在 `<名>.connect.<组>.ts`），
 * 几份逐个读，本地绑定并成一张表：部件组从共享上下文解构出来的辅助与派生值，声明在主文件里。
 */
function attrSurface(id, parts, states) {
  const files = connectFilesOf(id)
  if (files.length === 0)
    return { data: [], aria: [] }
  // 取类型程序里的那一份语法树：兜底要问类型检查器，节点得出自同一个程序
  const sources = files.map(file => connectProgram.getSourceFile(file)
    ?? ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true))
  const locals = new Map(sources.flatMap(sf => [...localBindings(sf)]))
  const buckets = { data: [], aria: [] }
  const seen = new Set()

  for (const sf of sources) {
    const visit = (node) => {
      // 返回对象里的 getXxxProps 一支就是一个部件的属性面
      if ((ts.isPropertyAssignment(node) || ts.isMethodDeclaration(node)) && node.name) {
        const name = node.name.getText(sf)
        if (/^get[A-Z]\w*Props$/.test(name)) {
          const part = getterPart(name)
          for (const [key, init] of literalAttrs(node, locals, new Set())) {
            const dedupe = `${part} ${key}`
            if (seen.has(dedupe))
              continue
            seen.add(dedupe)
            buckets[attrBucket(key)].push({ part, attr: key, value: readAttrValue(init, sf, locals) })
          }
          return
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(sf)
  }
  const { data, aria } = buckets

  const order = new Map(parts.map((x, i) => [x, i]))
  const sorter = (a, b) =>
    (order.get(a.part) ?? 99) - (order.get(b.part) ?? 99) || a.attr.localeCompare(b.attr)
  // state.get() 就是状态机的当前状态：直接落成状态全集，读者不必再翻状态机那一节
  const stateUnion = states?.map(x => `'${x}'`).join(' | ')
  const resolve = r => (stateUnion && r.value === 'state.get()' ? { ...r, value: stateUnion } : { ...r, value: tidyAttrUnion(r.value) })
  return { data: data.map(resolve).sort(sorter), aria: aria.map(resolve).sort(sorter) }
}

// ── 皮肤特征：动效 / 响应式 / RTL ─────────────────────────────────────────────

/** 剥掉条件命中 test 的 @media 块，返回剩下的正文。 */
function stripMedia(css, test) {
  let out = ''
  let cut = 0
  const re = /@media([^{]*)\{/g
  for (let m = re.exec(css); m; m = re.exec(css)) {
    if (!test.test(m[1]))
      continue
    let depth = 1
    let end = re.lastIndex
    for (; end < css.length && depth > 0; end++) {
      if (css[end] === '{')
        depth++
      else if (css[end] === '}')
        depth--
    }
    out += css.slice(cut, m.index)
    cut = end
    re.lastIndex = end
  }
  return out + css.slice(cut)
}

/** 值是「不动」：none 或零时长。 */
const motionOff = v => /^(?:none|0m?s)\b/.test(v.trim())

/** 简写与 transition-property 里的属性名；其余 transition-* 分项不带属性名。 */
function transitionProps(decls) {
  const out = new Set()
  for (const { suffix, value } of decls) {
    if (suffix && suffix !== '-property')
      continue
    for (const part of value.split(',')) {
      const name = part.trim().split(/\s+/)[0]
      if (/^[a-z-]+$/.test(name) && !motionOff(name))
        out.add(name)
    }
  }
  return [...out].sort()
}

/** 时长档 → 动效角色；角色名与设计规范的角色表一致。 */
const DURATION_ROLE = {
  'duration-press': '按压',
  'duration-release': '按压',
  'duration-micro': '状态',
  'duration-nudge': '切换',
  'duration-move': '指示与换位',
  'duration-expand': '披露',
  'duration-collapse': '披露',
  'duration-enter': '出现',
  'duration-exit': '出现',
  'duration-slide': '导航',
}

/** 共享关键帧的锚定关系 → 动效角色。 */
const RELATION_ROLE = {
  'anchored-list': '出现（锚定列表）',
  'anchored-panel': '出现（锚定面板）',
  'detached': '出现（无锚定弹出）',
  'sheet': '出现（面板）',
  'fade': '出现',
  'disclosure': '披露',
  'list': '列表',
  'slide': '导航（整幅滑入）',
  'loop': '循环',
  'value': '数值',
}

/** 角色的排列顺序，照设计规范的角色表；细分角色也固定顺序，避免跟随运行环境的 locale 漂移。 */
const ROLE_ORDER = [
  '按压',
  '状态',
  '切换',
  '指示与换位',
  '披露',
  '出现',
  '出现（锚定列表）',
  '出现（锚定面板）',
  '出现（面板）',
  '出现（无锚定弹出）',
  '列表',
  '导航',
  '导航（整幅滑入）',
  '数值',
  '循环',
]

/** 从皮肤读出本组件承担的动效角色：时长档、共享关键帧的关系、循环周期与按压配方。 */
function motionRoles(sk) {
  if (!sk)
    return []
  const roles = new Set()
  // 按压配方自带换面的状态过渡
  if (sk.pressFamily) {
    roles.add('按压')
    roles.add('状态')
  }
  for (const token of sk.motionTokens) {
    if (token.startsWith('loop-'))
      roles.add('循环')
    else if (DURATION_ROLE[token])
      roles.add(DURATION_ROLE[token])
  }
  for (const name of sk.sharedKeyframes) {
    const role = RELATION_ROLE[SHARED_RELATION[name]]
    if (role)
      roles.add(role)
  }
  // 细分过的出现与导航压掉笼统的那一条
  if ([...roles].some(role => role.startsWith('出现（')))
    roles.delete('出现')
  if (roles.has('导航（整幅滑入）'))
    roles.delete('导航')
  const rank = role => ROLE_ORDER.indexOf(role)
  return [...roles].sort((a, b) => rank(a) - rank(b))
}

/** 组件槽里管动效的那几支：默认值落在动效令牌上，或覆盖的就是过渡与动画本身。 */
function motionSlots(componentTokens) {
  return (componentTokens ?? [])
    .filter(token => token.defaultToken?.some(name => name.startsWith('--xh-motion-'))
      || token.property?.some(prop => /^(?:transition|animation)(?:-|$)/.test(prop)))
    .map(token => token.name)
    .sort()
}

/** 默认皮肤里能直接读出来的几件事；没有皮肤返回 null，对应章节整个不出。 */
function skinTraits(id) {
  const file = path.join(uiRoot, 'packages/design/styles/css', `${id}.css`)
  if (!fs.existsSync(file))
    return null
  const own = fs.readFileSync(file, 'utf8')
  // Chart 家族配方画的是图表自己的部件（标题、图例、提示框、空态与焦点环），勾选标记配方画的是勾选格里的勾与
  // 半选杠，标签行配方排的是多选控件里的已选标签，它们的规则按皮肤正文读；动作控件、集合项这类配方给的是
  // 交互反馈，另由 pressFamily 表达
  const css = [own, ...[...own.matchAll(/^@import\s+'\.\.\/family\/(chart\.css|check-mark\.css|tag-list\.css)';/gm)]
    .map(m => fs.readFileSync(path.join(uiRoot, 'packages/design/styles/family', m[1]), 'utf8'))].join('\n')
  const uniq = (re, text = css) => [...new Set([...text.matchAll(re)].map(m => m[1].trim()))].sort()
  // 减弱动效、高对比与打印这三类块里写的是「关掉」，判动效只看剥掉它们之后的正文
  const base = stripMedia(css, /prefers-reduced-motion|forced-colors|print/)
  const declared = uniq(/@keyframes\s+([\w-]+)/g)
  // 共享关键帧住在皮肤 @import 的家族文件里（family/motion.css），皮肤只引用名字
  const familyDeclared = uniq(/@keyframes\s+([\w-]+)/g, [...css.matchAll(/^@import\s+'(\.\.\/family\/[\w-]+\.css)';/gm)]
    .map(m => fs.readFileSync(path.join(uiRoot, 'packages/design/styles/css', m[1]), 'utf8'))
    .join('\n'))
  const declaredAnimations = uniq(/^[ \t]*animation(?:-name)?\s*:\s*([^;}]+)/gm, base).filter(v => !motionOff(v))
  // 整条 animation 简写装在私有槽里、由 animation: var(--xh-_…) 读（子节点没有可认特征时把条件挪到父节点的写法）：
  // 槽里的那条同样算在播
  const animationSlots = new Set(declaredAnimations.flatMap(v => [...v.matchAll(/var\(\s*(--xh-_[\w-]+)/g)].map(m => m[1])))
  const slotAnimations = [...base.matchAll(/^[ \t]*(--xh-_[\w-]+)\s*:\s*(xh-[^;}]+)/gm)]
    .filter(m => animationSlots.has(m[1]))
    .map(m => m[2].trim())
  const animations = [...new Set([...declaredAnimations, ...slotAnimations])].sort()
  // 名字被正文里的 animation 引到才算在播；名字走私有槽转发时解不出来，退回全部声明
  const referenced = k => animations.some(v => new RegExp(`(?:^|[\\s,(])${k}(?=$|[\\s,)])`).test(v))
  const named = declared.filter(referenced)
  const sharedKeyframes = familyDeclared.filter(referenced)
  const transitions = [...base.matchAll(/^[ \t]*transition(-[a-z]+)?\s*:\s*([^;}]+)/gm)]
    .map(m => ({ suffix: m[1] ?? '', value: m[2] }))
    .filter(d => !motionOff(d.value))
  const queries = uniq(/@(?:container|media)[^({]*\(([^)]+)\)/g)
  // 正文里引到的时长与循环周期令牌：动效角色按它们判（角色与时长档一一对应，门禁 check-motion-role 守着这张表）
  const motionTokens = uniq(/--xh-motion-((?:duration|loop)-[\w-]+)/g, base)
  // 引入了动作控件或集合项配方的皮肤，按压反馈由家族配方给
  const pressFamily = /^@import\s+'\.\.\/family\/(?:action-control|collection-item)\.css';/m.test(css)
  return {
    keyframes: named.length ? named : (animations.length ? declared : []),
    sharedKeyframes,
    layers: uniq(/@layer\s+([\w.]+)/g),
    transitions: transitions.length > 0,
    transitionProps: transitionProps(transitions),
    // 视口断点与容器查询是响应式；输入能力与渲染模式各自是另一回事，不混进那一节
    viewportQueries: queries.filter(q => /\b(?:(?:min|max)-)?(?:width|height|inline-size|block-size)\s*[:<>=]|[<>=]\s*(?:width|height|inline-size|block-size)\b/.test(q)),
    inputQueries: queries.filter(q => /(?:any-)?(?:pointer|hover)\s*:/.test(q)),
    forcedColors: queries.some(q => q.includes('forced-colors')),
    reduceMotion: css.includes('prefers-reduced-motion'),
    motionTokens,
    pressFamily,
    logical: /(?:margin|padding|inset|border)-inline|inline-(?:start|end)/.test(css),
    dirRules: /\[dir=|:dir\(/.test(css),
    dirSign: css.includes('--xh-direction-sign'),
  }
}

// 动效引擎里逐帧算值的那几个入口；resolveMotionPreference 只是读偏好，不驱动
const MOTION_DRIVERS = [
  'animate',
  'createSpring',
  'frameLoop',
  'isTweenDone',
  'springFromPerceptual',
  'springToLinearEasing',
  'tweenProgress',
  'tweenValueAt',
]

/** 目录下全部 .ts 的源码合成一份文本；目录不存在返回空串。 */
function readTs(dir) {
  if (!fs.existsSync(dir))
    return ''
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap(d => (d.isDirectory()
      ? [readTs(path.join(dir, d.name))]
      : d.isFile() && d.name.endsWith('.ts') ? [fs.readFileSync(path.join(dir, d.name), 'utf8')] : []))
    .join('\n')
}

/** 皮肤里看不到的那部分动效：内核逐帧驱动的补间、适配器的退场闸门。 */
function scriptedMotion(id) {
  const src = readTs(path.join(headlessSrc, id))
  const imported = new Set(
    [...src.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'@xihan-ui\/motion'/g)]
      .flatMap(m => m[1].split(',').map(x => x.trim().split(/\s+as\s+/)[0])),
  )
  const adapters = [
    readTs(path.join(uiRoot, 'packages/adapters/vue/src/components', id)),
    fs.existsSync(path.join(uiRoot, 'packages/adapters/web-components/src/elements', `${id}.ts`))
      ? fs.readFileSync(path.join(uiRoot, 'packages/adapters/web-components/src/elements', `${id}.ts`), 'utf8')
      : '',
  ].join('\n')
  return {
    drivers: MOTION_DRIVERS.filter(name => imported.has(name)),
    prefers: imported.has('resolveMotionPreference'),
    reads: imported.has('readMotion'),
    // 退场闸门直接建，或者走各适配器的公共封装（只登记层的 useOverlayLayer / overlay.injectLayer 不算）；
    // WC 的「更多」菜单经共用的 OverflowMenuController 建，对话框与抽屉经共用的模态面骨架建
    presence: /createPresence|createExitGate|useOverlayExit|useOverlay\(|useModalSurface\(|extends XhModalSurfaceElement\b|\.overlay\.(?:inject|sync)\(|OverflowMenuController/.test(adapters),
  }
}

// ── 交互模式：由键盘规格表的出处推出组件对应哪种 APG 模式 ─────────────────────────

const APG_PATTERNS = {
  'accordion': '手风琴（Accordion）',
  'alert': '警示（Alert）',
  'breadcrumb': '面包屑（Breadcrumb）',
  'button': '按钮（Button）',
  'carousel': '轮播（Carousel）',
  'checkbox': '复选框（Checkbox）',
  'combobox': '组合框（Combobox）',
  'dialog-modal': '模态对话框（Modal Dialog）',
  'disclosure': '展开收起（Disclosure）',
  'feed': '信息流（Feed）',
  'grid': '网格（Grid）',
  'landmarks': '地标（Landmarks）',
  'listbox': '列表框（Listbox）',
  'menu': '菜单与菜单栏（Menu and Menubar）',
  'menu-button': '菜单按钮（Menu Button）',
  'menubar': '菜单与菜单栏（Menu and Menubar）',
  'meter': '计量器（Meter）',
  'radio': '单选组（Radio Group）',
  'slider': '滑块（Slider）',
  'spinbutton': '数值调节钮（Spinbutton）',
  'switch': '开关（Switch）',
  'tabs': '标签页（Tabs）',
  'toolbar': '工具栏（Toolbar）',
  'tooltip': '工具提示（Tooltip）',
  'treeview': '树视图（Tree View）',
  'windowsplitter': '窗口分隔条（Window Splitter）',
}
const APG_EXAMPLES = {
  'dialog-modal/examples/datepicker-dialog': '日期选择对话框',
  'disclosure/examples/disclosure-navigation': '导航菜单式展开收起',
  'landmarks/examples/navigation.html': '导航地标',
}
const APG_PRACTICES = {
  'keyboard-interface': '键盘接口（Developing a Keyboard Interface）',
  'names-and-descriptions': '可访问名称与描述（Providing Accessible Names and Descriptions）',
  'structural-roles': '结构角色（Structural Roles）',
}
const ARIA_TERMS = {
  'aria-live': '`aria-live` 属性',
  'dialog': '`dialog` 角色',
  'progressbar': '`progressbar` 角色',
  'separator': '`separator` 角色',
  'status': '`status` 角色',
}
const OTHER_SPECS = {
  'https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#implicit-submission': ['html', '表单的隐式提交'],
  'https://html.spec.whatwg.org/multipage/form-elements.html#the-button-element': ['html', '原生 `<button>` 元素'],
  'https://html.spec.whatwg.org/multipage/form-elements.html#the-fieldset-element': ['html', '原生 `<fieldset>` 元素'],
  'https://html.spec.whatwg.org/multipage/input.html#text-(type=text)-state-and-search-state-(type=search)': ['html', '原生文本与搜索输入框'],
  'https://www.w3.org/TR/uievents/#event-type-keydown': ['events', 'UI Events 规范的 `keydown` 事件'],
  'https://www.w3.org/WAI/WCAG21/Techniques/general/G202': ['wcag', 'WCAG 2.1 技术 G202（所有功能都能用键盘操作）'],
  'https://www.w3.org/WAI/WCAG21/Understanding/keyboard': ['wcag', 'WCAG 2.1 成功准则 2.1.1「键盘」'],
}

/**
 * 键盘规格表的 source 换成「交互模式」一句：APG 有对应模式就点名模式，没有就说明依据的是哪份规范。
 * source 记的是键盘约定借自哪里，不等于整个组件都是那个模式（图表只有图例是工具栏，悬停卡片不是模态），
 * 所以句子只说键盘约定，ARIA 语义交给逐部件生成的「ARIA」表；要说清哪些部件照这个模式时写 doc.md 的「交互模式」。
 * 新出处不在上面几张表里时报错，补表后再生成，免得页面上出现一条说不清来历的链接。
 */
function apgPatternLink(url) {
  const pattern = /^https:\/\/www\.w3\.org\/WAI\/ARIA\/apg\/patterns\/([a-z-]+)\/(?:#([\w-]+))?$/.exec(url)
  if (!pattern || !APG_PATTERNS[pattern[1]])
    return null
  const section = { dataGrid: '的数据网格一节', layoutGrid: '的布局网格一节' }[pattern[2]] ?? ''
  return `[${APG_PATTERNS[pattern[1]]}模式${section}](${url})`
}

function interactionPattern(id, source) {
  // 一个组件同时取两种模式时，出处里用空格隔开
  const urls = source.trim().split(/\s+/)
  const patterns = urls.map(apgPatternLink)
  if (patterns.every(Boolean))
    return `键盘约定参照 WAI-ARIA APG 的${patterns.join('与')}。`
  if (urls.length > 1)
    throw new Error(`${id} 的键盘规格出处有多条，只有全是 APG 模式时才能合写：${source}`)
  const url = urls[0]
  const apg = /^https:\/\/www\.w3\.org\/WAI\/ARIA\/apg\/(.*)$/.exec(url)
  if (apg) {
    const rest = apg[1]
    if (rest === '' || rest === 'patterns/')
      return `[WAI-ARIA APG](${url}) 没有与之对应的组件模式。`
    const example = /^patterns\/([a-z-]+)\/(examples\/[\w.-]+)\/?(?:#[\w-]+)?$/.exec(rest)
    const exampleKey = example && `${example[1]}/${example[2]}`
    if (example && APG_PATTERNS[example[1]] && APG_EXAMPLES[exampleKey])
      return `键盘约定参照 WAI-ARIA APG ${APG_PATTERNS[example[1]]}模式下的[「${APG_EXAMPLES[exampleKey]}」示例](${url})。`
    const practice = /^practices\/([a-z-]+)\/$/.exec(rest)
    if (practice && APG_PRACTICES[practice[1]])
      return `WAI-ARIA APG 没有与之对应的组件模式，按 APG 的[${APG_PRACTICES[practice[1]]}](${url})一节处理。`
  }
  const aria = /^https:\/\/www\.w3\.org\/TR\/wai-aria-1\.2\/#([\w-]+)$/.exec(url)
  if (aria && ARIA_TERMS[aria[1]])
    return `WAI-ARIA APG 没有与之对应的组件模式，语义以 [WAI-ARIA 1.2 的${ARIA_TERMS[aria[1]]}](${url})为准。`
  const other = OTHER_SPECS[url]
  if (other?.[0] === 'html')
    return `键盘行为沿用 HTML 标准里的[${other[1]}](${url})。`
  if (other?.[0] === 'wcag')
    return `WAI-ARIA APG 没有与之对应的组件模式，键盘要求以 [${other[1]}](${url})为准。`
  if (other?.[0] === 'events')
    return `键盘行为以 [${other[1]}](${url})为准。`
  throw new Error(`${id} 的键盘规格出处 ${url} 不认识：在 gen-component-docs.mjs 的交互模式表里补上它对应的模式或规范`)
}

// ── 人工文案：与组件源码同放，本脚本只负责搬运 ────────────────────────────────

// 允许的小节名。写错的名字直接报错，不会静默丢掉一整段
const PROSE_SECTIONS = ['何时使用', '何时不用', '相近组件', '标准结构', '特性', '交互模式', '无障碍', '响应式', 'RTL', '组合', '接路由', '最佳实践', '反模式']

/**
 * <id>.structure.ts 在时返回 anatomy 里不进标准结构的部件（`_STRUCTURE_OMITS`），没有标准结构返回 null。
 * 「三端出自同一个结构函数」与「标准结构不铺哪些部件」由这里统一写出，doc.md 的「标准结构」只写这个组件铺些什么、
 * 不铺的部件里哪些由组件自己补。
 */
function structureOmits(id) {
  const file = path.join(headlessSrc, id, `${id}.structure.ts`)
  if (!fs.existsSync(file))
    return null
  const omits = fs.readFileSync(file, 'utf8').match(/export const [A-Z0-9_]+_STRUCTURE_OMITS = \[([\s\S]*?)\]/)
  if (!omits)
    throw new Error(`${id}.structure.ts 没有登记 _STRUCTURE_OMITS`)
  return [...omits[1].matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1])
}

/**
 * 读 <id>/<id>.doc.md：首个 ## 之前是概述，其后按小节名切开。
 * 文件缺席返回 null，页面照常生成，缺口由 --check 列出来。
 */
function prose(id) {
  const file = path.join(headlessSrc, id, `${id}.doc.md`)
  if (!fs.existsSync(file))
    return null
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
  const chunks = raw.split(/^## +/m)
  const out = { overview: chunks[0].replace(/^# .*$/m, '').trim(), sections: {} }
  for (const chunk of chunks.slice(1)) {
    const nl = chunk.indexOf('\n')
    const title = (nl === -1 ? chunk : chunk.slice(0, nl)).trim()
    if (!PROSE_SECTIONS.includes(title))
      throw new Error(`${id}.doc.md 里有未知小节「${title}」，可用：${PROSE_SECTIONS.join(' / ')}`)
    const body = (nl === -1 ? '' : chunk.slice(nl + 1)).trim()
    // 生成页给每个小节一个 ### 标题，正文里再写标题就和「组合」「最佳实践」这些小节平级，页面层级乱掉
    if (/^#{1,6} /m.test(body))
      throw new Error(`${id}.doc.md 的「${title}」里写了 Markdown 标题：小节里只写段落与列表，要分组就拆成条目或并进别的小节`)
    if (body)
      out.sections[title] = body
  }
  if (!out.overview)
    throw new Error(`${id}.doc.md 缺少概述（首个 ## 之前的正文）`)
  if (/^#{1,6} /m.test(out.overview))
    throw new Error(`${id}.doc.md 的概述里写了 Markdown 标题：概述只写段落`)
  return out
}

// ── React 适配器 props ────────────────────────────────────────────────────────
//
// Vue 把「作者能接管什么」表达成带载荷的插槽，React 表达成 Props 上的函数与节点。
// 后者此前全站无处可查：Props 表的来源是 Headless 的机器契约，适配器自己加的
// trigger / renderItem / children 这些不在其中，Vue 靠下面的插槽表兜住了，React 没有对应物。
//
// 只收接口**自己声明**的成员：这些接口普遍 `extends ComponentPropsWithRef<'div'>`，
// 把继承来的那一大票 DOM 属性列进文档没有意义，也会把真正要看的几行淹掉。

const reactComponentRoot = path.join(uiRoot, 'packages/adapters/react/src/components')

/** components/ 下的全部 .tsx，含直接挂在根上的单文件组件。 */
function reactComponentFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name)
    if (d.isDirectory())
      return reactComponentFiles(full)
    return d.isFile() && d.name.endsWith('.tsx') ? [full] : []
  })
}

const reactFiles = reactComponentFiles(reactComponentRoot)
const reactProgram = ts.createProgram(reactFiles, {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  skipLibCheck: true,
  strict: false,
})

/** React 组件名（去掉尾部 Props）→ 它自己声明的 props。 */
const reactPropsByComponent = new Map()
for (const sf of reactProgram.getSourceFiles()) {
  if (!reactFiles.includes(path.normalize(sf.fileName)))
    continue
  ts.forEachChild(sf, (node) => {
    if (!ts.isInterfaceDeclaration(node))
      return
    const name = node.name.text
    if (!name.startsWith('Xh') || !name.endsWith('Props'))
      return
    const rows = []
    for (const m of node.members) {
      if (!ts.isPropertySignature(m) || !m.type)
        continue
      rows.push({
        name: m.name.getText(sf).replace(/^['"]|['"]$/g, ''),
        type: typeText(m.type, sf),
        optional: !!m.questionToken,
        doc: jsdoc(m, sf),
      })
    }
    if (rows.length)
      reactPropsByComponent.set(name.slice(0, -'Props'.length), rows)
  })
}

// ── Vue 插槽 ──────────────────────────────────────────────────────────────────

const vueComponentRoot = path.join(uiRoot, 'packages/adapters/vue/src/components')

/** components/ 下的全部 .ts，含直接挂在根上的单文件组件。 */
function vueComponentFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name)
    if (d.isDirectory())
      return vueComponentFiles(full)
    return d.isFile() && d.name.endsWith('.ts') ? [full] : []
  })
}

const slotFiles = vueComponentFiles(vueComponentRoot)
const slotProgram = ts.createProgram(slotFiles, {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  skipLibCheck: true,
  strict: false,
})

/**
 * Vue 组件名 → 它声明的插槽。
 *
 * 只收 `slots: Object as SlotsType<{…}>` 这一种写法——门禁要求带载荷的插槽都这么写，
 * 所以这里列出的就是「作者能拿到载荷」的那些；纯转发内容的 default 插槽不声明，也不必列。
 */
const slotsByComponent = new Map()
for (const sf of slotProgram.getSourceFiles()) {
  if (!slotFiles.includes(path.normalize(sf.fileName)))
    continue
  ts.forEachChild(sf, (node) => {
    if (!ts.isVariableStatement(node))
      return
    for (const decl of node.declarationList.declarations) {
      const compName = decl.name.getText(sf)
      const init = decl.initializer
      if (!compName.startsWith('Xh') || !init || !ts.isCallExpression(init))
        continue
      const arg = init.arguments[0]
      if (!arg || !ts.isObjectLiteralExpression(arg))
        continue
      const slotsProp = arg.properties.find(
        p => ts.isPropertyAssignment(p) && p.name.getText(sf) === 'slots',
      )
      // 形态是 `Object as SlotsType<{…}>`：取 as 后面那个类型的第一个类型实参
      const asExpr = slotsProp?.initializer
      if (!asExpr || !ts.isAsExpression(asExpr))
        continue
      const ref = asExpr.type
      if (!ts.isTypeReferenceNode(ref) || ref.typeName.getText(sf) !== 'SlotsType')
        continue
      const lit = ref.typeArguments?.[0]
      if (!lit || !ts.isTypeLiteralNode(lit))
        continue
      const rows = []
      for (const m of lit.members) {
        if (!ts.isPropertySignature(m) || !m.type)
          continue
        // 值恒为函数类型，它的首个形参就是载荷；无形参即不带载荷
        const payload = ts.isFunctionTypeNode(m.type) && m.type.parameters.length
          ? typeText(m.type.parameters[0].type, sf)
          : ''
        rows.push({
          name: m.name.getText(sf).replace(/^['"]|['"]$/g, ''),
          optional: !!m.questionToken,
          payload,
          doc: jsdoc(m, sf),
        })
      }
      if (rows.length)
        slotsByComponent.set(compName, rows)
    }
  })
}

// 对外导出的组件是实现套上一层类型（表格根按行类型收窄、选择类按值类型收窄：`XhSelectRoot = XhSelectRootImpl as unknown as …`）：
// 插槽跟着实现走，按导出的名字再记一份；实现按 unknown 写的载荷，外壳按值类型 V 收窄，文档照作者拿到的写
for (const sf of slotProgram.getSourceFiles()) {
  if (!slotFiles.includes(path.normalize(sf.fileName)))
    continue
  ts.forEachChild(sf, (node) => {
    if (!ts.isVariableStatement(node))
      return
    for (const decl of node.declarationList.declarations) {
      const compName = decl.name.getText(sf)
      let init = decl.initializer
      while (init && (ts.isAsExpression(init) || ts.isParenthesizedExpression(init) || ts.isSatisfiesExpression(init)))
        init = init.expression
      if (compName.startsWith('Xh') && init && ts.isIdentifier(init) && slotsByComponent.has(init.text))
        slotsByComponent.set(compName, slotsByComponent.get(init.text).map(row => ({ ...row, payload: row.payload.replaceAll('<unknown>', '<V>') })))
    }
  })
}

function adapterArtifacts(id) {
  const P = pascal(id)
  // XhSwitch 与 XhSwitchThumb 都算 switch 的产物，但 XhSwitchGroup 不是——
  // 用「下一个字符不是小写」把 toggle 与 toggle-group 这类前缀重叠的组件分开
  const owned = [...vueExports].filter(
    name => name === `Xh${P}` || name.startsWith(`Xh${P}`),
  )
  const siblings = manifest.categories
    .flatMap(c => c.components.map(x => x.id))
    .filter(other => other !== id && pascal(other).startsWith(P))
  // 每个组件都另导出同名的 props 类型 Xh<组件>Props：那是类型不是组件，不进这一列
  const components = owned
    .filter(name => !siblings.some(s => name.startsWith(`Xh${pascal(s)}`)) && !name.endsWith('Props'))
    .sort()
  const composable = vueExports.has(`use${P}`) ? `use${P}` : null
  const tag = wcTags.has(`xh-${id}`) ? `xh-${id}` : null
  const skinPath = path.join(uiRoot, 'packages/design/styles/css', `${id}.css`)
  const skin = fs.existsSync(skinPath) ? `@xihan-ui/styles/${id}.css` : null
  return { components, composable, tag, skin }
}

const sourceBase = 'https://github.com/XiHanFun/XiHan.UI'

function sourceLink(relativePath) {
  const absolute = path.join(uiRoot, relativePath)
  const kind = fs.statSync(absolute).isDirectory() ? 'tree' : 'blob'
  return `${sourceBase}/${kind}/dev/ui/${relativePath.replaceAll('\\', '/')}`
}

function sourceLinks(id, artifacts) {
  const links = [
    ['Headless', sourceLink(`packages/engine/headless/src/${id}`)],
  ]
  if (artifacts.skin)
    links.push(['Styles', sourceLink(`packages/design/styles/css/${id}.css`)])

  const adapterCandidates = [
    ['Vue', `packages/adapters/vue/src/components/${id}`],
    ['React', `packages/adapters/react/src/components/${id}`],
    ['Web Components', `packages/adapters/web-components/src/elements/${id}.ts`],
  ]
  for (const [label, relativePath] of adapterCandidates) {
    const filePath = path.join(uiRoot, relativePath)
    if (fs.existsSync(filePath)) {
      links.push([label, sourceLink(relativePath)])
      continue
    }
    const directFile = ['.ts', '.tsx']
      .map(extension => `${relativePath}${extension}`)
      .find(candidate => fs.existsSync(path.join(uiRoot, candidate)))
    if (directFile)
      links.push([label, sourceLink(directFile)])
  }
  return links
}

// ── 类型元数据 ────────────────────────────────────────────────────────────────

const typeFiles = fs
  .readdirSync(path.join(uiRoot, 'packages/engine/headless/src'), { withFileTypes: true })
  .filter(d => d.isDirectory())
  .flatMap((d) => {
    const dir = path.join(uiRoot, 'packages/engine/headless/src', d.name)
    return fs
      .readdirSync(dir)
      .filter(f => f.endsWith('.types.ts') || f.endsWith('.schema.ts'))
      .map(f => path.join(dir, f))
  })

// 开模块解析：popconfirm 与 float-button 的 props 是从别的组件 Omit 出来的类型别名，
// 不跟着 import 走就取不到成员。其余组件的抽取只读语法树，解析与否不影响产出。
const program = ts.createProgram(typeFiles, {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  skipLibCheck: true,
  strict: false,
})
const checker = program.getTypeChecker()

/** 取声明前的 JSDoc 正文，多行合成一行 */
function jsdoc(node, sf) {
  const ranges = ts.getLeadingCommentRanges(sf.text, node.getFullStart()) ?? []
  const block = ranges
    .map(r => sf.text.slice(r.pos, r.end))
    .filter(t => t.startsWith('/**'))
    .pop()
  if (!block)
    return ''
  return block
    .replace(/^\/\*\*/, '')
    .replace(/\*\/$/, '')
    .split('\n')
    .map(line => line.replace(/^\s*\*/, '').trim())
    .filter(Boolean)
    .join(' ')
    .trim()
}

/** 把类型节点还原成源码文本，去掉换行 */
function typeText(node, sf) {
  return node.getText(sf).replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ')
}

/** 联合类型字面量成员；类型别名经检查器展开后再读取。 */
function unionMembers(node, sf) {
  if (!node)
    return null
  if (ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal)) {
    return [node.literal.text]
  }
  const out = []
  if (ts.isUnionTypeNode(node)) {
    for (const t of node.types) {
      if (ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal)) {
        out.push(t.literal.text)
      }
      else if (ts.isTypeLiteralNode(t)) {
        // 事件写成 { type: 'TOGGLE'; ... } 的对象联合，取 type 字面量
        const typeProp = t.members.find(
          mm => ts.isPropertySignature(mm) && mm.name?.getText(sf) === 'type',
        )
        const lit = typeProp?.type
        if (lit && ts.isLiteralTypeNode(lit) && ts.isStringLiteral(lit.literal)) {
          out.push(lit.literal.text)
        }
      }
    }
  }
  if (out.length)
    return out

  // 写成别名的（`state: PromptInputState`）先跟到声明处再按语法读：
  // 落到下面的检查器那条路会拿到它归一化后的次序，而那个次序取决于本次运行里谁先被解析，
  // 生成结果会随无关改动漂移——`--check` 门禁因此莫名判红
  if (ts.isTypeReferenceNode(node)) {
    const decl = checker.getSymbolAtLocation(node.typeName)?.declarations?.[0]
    if (decl && ts.isTypeAliasDeclaration(decl))
      return unionMembers(decl.type, decl.getSourceFile())
  }

  const resolved = checker.getTypeFromTypeNode(node)
  const candidates = resolved.isUnion() ? resolved.types : [resolved]
  const values = candidates.flatMap(type => type.isStringLiteral() ? [type.value] : [])
  return values.length ? values : null
}

/**
 * 联合类型别名的条目字段（表格的列定义按几种列收窄）：把各成员的字段并起来，每个字段取写了 JSDoc 的那一处声明——
 * 共有的字段都写在同一个带注释的基接口上，收窄用的那几处不写注释。不是联合的、字段一个注释都没有的不展开：
 * 后者是各成员各管各字段的判别联合（citation 的 sources），并成一张表会把哪个字段属于哪一种写混。
 */
function aliasFields(node) {
  if (!node)
    return undefined
  const type = checker.getTypeAtLocation(node.name)
  if (!type.isUnion())
    return undefined
  const byName = new Map()
  for (const member of type.types) {
    if (!(member.flags & ts.TypeFlags.Object) && !member.isIntersection())
      continue
    for (const sym of checker.getPropertiesOfType(member)) {
      if (byName.has(sym.name))
        continue
      const decls = (sym.declarations ?? []).filter(d => ts.isPropertySignature(d) && d.type)
      const decl = decls.find(d => jsdoc(d, d.getSourceFile())) ?? decls[0]
      if (!decl)
        continue
      const declSf = decl.getSourceFile()
      byName.set(sym.name, {
        name: sym.name,
        type: typeText(decl.type, declSf),
        optional: Boolean(decl.questionToken),
        doc: jsdoc(decl, declSf),
      })
    }
  }
  const fields = [...byName.values()]
  return fields.some(field => field.doc) ? fields : undefined
}

function typeMeta(id) {
  const P = pascal(id)
  const result = { props: [], api: [], states: null, events: null, guards: null, nodes: [] }
  // 机器 props 与视图 props 分开收，合表时机器那份排在前
  const machineProps = []
  const viewProps = []
  // 组件自己声明的接口，按名字索引：props 里以 `X[]` 出现的那些要展开成条目数据表。
  // 只有写进数据的那一层需要展开——`collection: MenuNode[]` 一行带过的话，
  // 逐条能写什么（语气、副文本、快捷键、分组）全站无处可查
  const localInterfaces = new Map()
  const localAliases = new Map()
  for (const sf of program.getSourceFiles()) {
    if (!typeFiles.includes(path.normalize(sf.fileName)))
      continue
    ts.forEachChild(sf, (node) => {
      if (!ts.isInterfaceDeclaration(node) && !ts.isTypeAliasDeclaration(node))
        return
      const name = node.name.text

      // 元信息（XxxNodeMeta）是连接层推导出来的只读产物，不是作者能写的字段，不收
      if (ts.isInterfaceDeclaration(node) && !name.endsWith('Meta') && !localInterfaces.has(name)) {
        const fields = []
        for (const sym of checker.getPropertiesOfType(checker.getTypeAtLocation(node))) {
          const decl = sym.declarations?.[0]
          if (!decl || !ts.isPropertySignature(decl) || !decl.type)
            continue
          const declSf = decl.getSourceFile()
          fields.push({
            name: sym.name,
            type: typeText(decl.type, declSf),
            optional: Boolean(decl.questionToken),
            doc: jsdoc(decl, declSf),
          })
        }
        if (fields.length)
          localInterfaces.set(name, fields)
      }

      // 写成类型别名的条目数据先只记下声明，用到时才经检查器展开（见 aliasFields）：
      // 在这一轮里提前解析会改动别的组件那些 Omit 出来的类型的成员次序，生成结果随之漂移
      if (ts.isTypeAliasDeclaration(node) && !localAliases.has(name))
        localAliases.set(name, node)

      if (ts.isInterfaceDeclaration(node) && name === `${P}Schema`) {
        for (const member of node.members) {
          if (!ts.isPropertySignature(member) || !member.type)
            continue
          const key = member.name.getText(sf)
          if (key === 'props' && ts.isTypeLiteralNode(member.type)) {
            for (const p of member.type.members) {
              if (!ts.isPropertySignature(p) || !p.type)
                continue
              machineProps.push({
                name: p.name.getText(sf),
                type: typeText(p.type, sf),
                optional: Boolean(p.questionToken),
                doc: jsdoc(p, sf),
              })
            }
          }
          // props 写成交叉类型（图表族的 ChartCommonProps & {…}、日历族的 CalendarBaseProps & {…}）时
          // 不是类型字面量，上面一条都收不到，页面就没有 Props 表。经类型检查器展开成员：
          // 本组件自己声明的排在前面，从共享基座来的跟在后面，各自保持声明次序。
          // 整份引用一个具名类型的（props: BadgeProps）不走这里：它们的表由 connect 的视图属性那条路径出
          else if (key === 'props' && ts.isIntersectionTypeNode(member.type)) {
            const own = []
            const inherited = []
            for (const sym of checker.getPropertiesOfType(checker.getTypeAtLocation(member.type))) {
              const decl = sym.declarations?.[0]
              if (!decl || !ts.isPropertySignature(decl) || !decl.type)
                continue
              const declSf = decl.getSourceFile()
              const entry = {
                name: sym.name,
                type: typeText(decl.type, declSf),
                optional: Boolean(decl.questionToken),
                doc: jsdoc(decl, declSf),
              }
              if (declSf === sf)
                own.push(entry)
              else
                inherited.push(entry)
            }
            machineProps.push(...own, ...inherited)
          }
          if (key === 'state')
            result.states = unionMembers(member.type, sf)
          if (key === 'event')
            result.events = unionMembers(member.type, sf)
          if (key === 'guard')
            result.guards = unionMembers(member.type, sf)
        }

        // 除 props 外整份继承别人的 schema（drawer 跑 dialog 那台机器），状态、事件与判据
        // 声明在父那边，从这份声明的成员里读不到，经类型检查器把继承来的成员解析出来
        if (!result.states || !result.events || !result.guards) {
          for (const sym of checker.getPropertiesOfType(checker.getTypeAtLocation(node))) {
            if (sym.name !== 'state' && sym.name !== 'event' && sym.name !== 'guard')
              continue
            const decl = sym.declarations?.[0]
            if (!decl || !ts.isPropertySignature(decl) || !decl.type)
              continue
            const members = unionMembers(decl.type, decl.getSourceFile())
            if (sym.name === 'state')
              result.states ??= members
            if (sym.name === 'event')
              result.events ??= members
            if (sym.name === 'guard')
              result.guards ??= members
          }
        }
      }

      // 视图 props 单独写成一个 XxxProps：没有机器的组件全部 props 都在这儿，
      // 机器 props 与视图 props 分开写的组件（log 与 AI 族）这儿是走 connect 第二参的那一半。
      // 有的写成 `Omit<别人Schema['props'], …> & …` 这样的类型别名（popconfirm、float-button），
      // 更多的直接写成 interface（matrix-code、badge、card 等 30 余个）。两种形态都要认，
      // 少认一种就是整页 Props 表缺席——matrix-code 的 pixelSize 曾因此全站无处可查。
      if ((ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node))
        && name === `${P}Props`) {
        // 别名取它右边那个类型，接口取声明自身
        const target = ts.isTypeAliasDeclaration(node) ? node.type : node
        for (const sym of checker.getPropertiesOfType(checker.getTypeAtLocation(target))) {
          const decl = sym.declarations?.[0]
          if (!decl || !ts.isPropertySignature(decl) || !decl.type)
            continue
          const declSf = decl.getSourceFile()
          viewProps.push({
            name: sym.name,
            type: typeText(decl.type, declSf),
            optional: Boolean(decl.questionToken),
            doc: jsdoc(decl, declSf),
          })
        }
        viewProps.sort((a, b) => a.name.localeCompare(b.name))
      }

      if (ts.isInterfaceDeclaration(node) && name === `${P}Api`) {
        for (const member of node.members) {
          if (!ts.isPropertySignature(member) || !member.type)
            continue
          result.api.push({
            name: member.name.getText(sf),
            type: typeText(member.type, sf),
            doc: jsdoc(member, sf),
          })
        }
      }
    })
  }
  const named = new Set(machineProps.map(x => x.name))
  result.props = [...machineProps, ...viewProps.filter(x => !named.has(x.name))]

  // props 里以数组出现的本组件接口即「作者按条写的数据」，按 props 的出现次序展开。
  // `MenuNode[]`、`readonly CommandNode[]`、`Partial<X>` 之类一律先剥到裸名字再查
  const seen = new Set()
  for (const prop of result.props) {
    const element = prop.type.replace(/^readonly\s+/, '').replace(/\[\]$/, '')
    if (element === prop.type)
      continue
    // 带行类型参数的（`TableColumnDef<TRow>[]`）按裸名字查
    const bare = element.replace(/<[^<>]*>$/, '')
    if (seen.has(bare))
      continue
    const fields = localInterfaces.get(bare) ?? aliasFields(localAliases.get(bare))
    if (!fields)
      continue
    seen.add(bare)
    result.nodes.push({ name: bare, via: prop.name, fields })
  }
  return result
}

// ── 示例 ─────────────────────────────────────────────────────────────────────

/** 取示例首行注释里的 `标题 | 说明`：标记语言写 `<!-- -->`，脚本写 `//`。 */
function demoHead(text) {
  const source = stripFileHeader(text).trimStart()
  return (source.match(/^<!--([\s\S]*?)-->/) ?? source.match(/^\/\/(.*)/))?.[1] ?? ''
}

function demos(id) {
  const dir = path.join(demosRoot, id)
  if (!fs.existsSync(dir))
    return []
  // 各框架的同名文件归成一条，键是不带扩展名的基名
  const byBase = new Map()
  for (const file of fs.readdirSync(dir).sort()) {
    const fw = frameworks.find(f => file.endsWith(f.ext))
    if (!fw)
      continue
    const base = file.slice(0, -fw.ext.length)
    if (!byBase.has(base))
      byBase.set(base, new Map())
    byBase.get(base).set(fw.id, file)
  }
  // 标题与说明是作者写的散文，裸的 < 会被 Vue 编译器当成缺闭合标签的元素、
  // 让整站构建挂掉。这里统一转义，作者不必记着这条
  const prose = x => x.replace(/</g, '&lt;')
  return [...byBase.keys()].sort().map((base) => {
    // 标题与说明取 Vue 那份，Vue 缺席就取存在的第一份
    const files = byBase.get(base)
    const file = files.get('vue') ?? [...files.values()][0]
    // 标题在这里落成 h3，右侧目录才索引得到每个示例。
    const head = demoHead(fs.readFileSync(path.join(dir, file), 'utf8'))
    const [title, ...rest] = head.trim().split('|')
    return {
      src: `${id}/${base}`,
      // 标题照示例首行原样用：外观轴在示例、JSDoc 与 doc.md 里都叫「形态 / 语气」，生成页不另起一套叫法
      title: title.trim() || base,
      description: prose(rest.join('|').trim()),
    }
  })
}

// ── 渲染 ─────────────────────────────────────────────────────────────────────

const esc = s => String(s).replace(/\|/g, '\\|').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const code = s => `\`${String(s).replace(/`/g, '')}\``
// 表格单元格里的代码格：管道符不转义会被当成列分隔符，把这一格从中间切断，
// 反引号随之失配，剩下的泛型尖括号就成了没有闭合的 HTML 标签
const cell = s => code(s).replace(/\|/g, '\\|')

/** 带载荷的 Vue 插槽，按组件展开成行。 */
function slotRowsOf(ad) {
  return ad.components.flatMap(
    comp => (slotsByComponent.get(comp) ?? []).map(x => ({ comp, ...x })),
  )
}

/** React 适配器自己声明的 props；根组件上与机器 props 同名的不重复列。 */
function reactRowsOf(id, ad, tm) {
  const machineNames = new Set(tm.props.map(x => x.name))
  return ad.components.flatMap((comp) => {
    const own = reactPropsByComponent.get(comp) ?? []
    const isRoot = comp === `Xh${pascal(id)}` || comp === `Xh${pascal(id)}Root`
    return own
      .filter(x => !(isRoot && machineNames.has(x.name)))
      .map(x => ({ comp, ...x }))
  })
}

/** 一个组件的结构化元数据：与组件页同源，供 @xihan-ui/cli 打包。 */
function componentData(entry, category) {
  const { id, name } = entry
  const rt = runtimeMeta(id)
  const ad = adapterArtifacts(id)
  const tm = typeMeta(id)
  const es = elementSurface(id)
  const at = attrSurface(id, rt.parts, tm.states)
  const doc = prose(id)
  const unescape = s => s.replace(/&lt;/g, '<')
  return {
    id,
    name,
    title: pascal(id),
    category: category.id,
    categoryLabel: category.label,
    status: componentStatus(entry) ?? null,
    overview: doc?.overview ?? null,
    guidance: doc?.sections ?? {},
    artifacts: {
      components: ad.components,
      composable: ad.composable,
      tag: ad.tag,
      machine: tm.states ? `${camel(id)}Machine` : null,
      skin: ad.skin,
    },
    parts: rt.parts,
    requiredParts: rt.requiredParts,
    props: tm.props,
    nodes: tm.nodes,
    events: es.events.map(e => ({ name: e.name, type: e.type?.text ?? '', description: e.description ?? '' })),
    slots: slotRowsOf(ad).map(x => ({ component: x.comp, name: x.name, optional: x.optional, payload: x.payload, doc: x.doc })),
    reactProps: reactRowsOf(id, ad, tm).map(x => ({ component: x.comp, name: x.name, type: x.type, optional: x.optional, doc: x.doc })),
    machine: { states: tm.states, events: tm.events, guards: tm.guards },
    api: tm.api,
    keyboard: rt.keyboard,
    aria: at.aria,
    dataAttributes: at.data,
    componentTokens: es.componentTokens.map(t => ({
      name: t.name,
      part: t.part,
      property: t.property,
      state: t.state,
      defaultToken: t.defaultToken,
      description: t.description,
    })),
    demos: demos(id).map(d => ({ src: d.src, title: unescape(d.title), description: unescape(d.description) })),
  }
}

function renderComponent(entry, category) {
  const { id, name } = entry
  const rt = runtimeMeta(id)
  const ad = adapterArtifacts(id)
  const tm = typeMeta(id)
  const ex = demos(id)
  const es = elementSurface(id)
  const at = attrSurface(id, rt.parts, tm.states)
  const sk = skinTraits(id)
  const doc = prose(id)
  const required = new Set(rt.requiredParts)

  const L = []
  const push = (...xs) => L.push(...xs)
  /** 人工小节：写了才出，没写这一节整个不出现。 */
  const authored = title => doc?.sections[title]

  const state = componentStatus(entry)
  const status = state === 'new'
    ? ' <Badge type="tip" text="new" />'
    : state === 'updated'
      ? ' <Badge type="warning" text="更新" />'
      : state === 'alpha'
        ? ' <Badge type="info" text="alpha" />'
        : ''
  push(`# ${pascal(id)} ${name}${status}`, '')
  push(
    doc?.overview
    ?? `${category.label}组件。这一节尚未撰写，见 packages/engine/headless/src/${id}/${id}.doc.md。`,
    '',
  )

  const links = sourceLinks(id, ad)
  push('<div class="xh-resource-links">')
  for (const [label, href] of links)
    push(`  <a href="${href}" target="_blank" rel="noreferrer">${label}</a>`)
  push('</div>', '')

  // 首个示例就是 Usage：读者进入页面后先看到可运行结果，再看其余变体。
  if (ex.length) {
    const [usage] = ex
    push('## 用法', '')
    if (usage.description)
      push(usage.description, '')
    push(`<XhDemo src="${usage.src}" />`, '')
  }

  // 组件结构紧跟用法入口：先让读者看清可组合部件，再进入变体示例。
  if (rt.parts.length) {
    push('## 组件结构', '')
    push('加粗的是必需部件。', '')
    push(
      `${code(`data-scope="${id}"`)}：${
        rt.parts.map(x => (required.has(x) ? `**${code(x)}**` : code(x))).join(' · ')}`,
      '',
    )
    const omits = structureOmits(id)
    if (omits) {
      const rootOnly = rt.parts.includes('root') ? `（Web Components 只写 ${code('root')} 时也照铺）` : ''
      push(`**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件${rootOnly}。`, '')
      if (authored('标准结构'))
        push(authored('标准结构'), '')
      if (omits.length)
        push(`标准结构不铺的部件：${omits.map(code).join(' · ')}。`, '')
    }
  }
  if (authored('标准结构') && !structureOmits(id))
    throw new Error(`${id}.doc.md 写了「标准结构」，但没有 ${id}.structure.ts`)

  const examples = ex.slice(1)
  if (examples.length) {
    push('## 示例', '')
    for (const demo of examples) {
      push(`### ${demo.title}`, '')
      if (demo.description)
        push(demo.description, '')
      push(`<XhDemo src="${demo.src}" />`, '')
    }
  }

  const guidance = ['何时使用', '何时不用', '相近组件', '特性', '组合', '接路由', '最佳实践', '反模式']
    .map(title => [title, authored(title)])
    .filter(([, text]) => text)
  if (guidance.length) {
    push('## 设计指引', '')
    for (const [title, text] of guidance)
      push(`### ${title}`, '', text, '')
  }

  push('## API 参考', '')

  // 产物
  push('### 产物', '')
  push('| 层 | 值 |', '| --- | --- |')
  if (ad.tag)
    push(`| 自定义元素 | ${code(`<${ad.tag}>`)} |`)
  if (ad.components.length)
    push(`| Vue / React 组件 | ${ad.components.map(code).join(' ')} |`)
  if (ad.composable)
    push(`| Vue 组合式函数 | ${code(ad.composable)} |`)
  push(`| 状态机 | ${tm.states ? code(`${camel(id)}Machine`) : '无，`connect` 直接由 props 算属性'} |`)
  if (ad.skin)
    push(`| 皮肤 | ${code(ad.skin)} |`)
  push('')

  // Props
  if (tm.props.length) {
    push('### Props', '')
    push('| 属性 | 类型 | 必填 | 说明 |', '| --- | --- | --- | --- |')
    for (const x of tm.props)
      push(`| ${cell(x.name)} | ${cell(x.type)} | ${x.optional ? '' : '是'} | ${esc(x.doc)} |`)
    push('')
  }

  // 条目数据：props 里以数组交进来的那几个接口逐字段展开。
  // 只写 `collection: MenuNode[]` 的话，逐条能声明什么全站无处可查
  for (const node of tm.nodes) {
    push(`### ${node.name}`, '')
    push(`${code(node.via)} 的元素。`, '')
    push('| 字段 | 类型 | 必填 | 说明 |', '| --- | --- | --- | --- |')
    for (const f of node.fields)
      push(`| ${cell(f.name)} | ${cell(f.type)} | ${f.optional ? '' : '是'} | ${esc(f.doc)} |`)
    push('')
  }

  // 事件：使用者真正要监听的那一组，与下面「状态」里的内部事件名不是一回事
  if (es.events.length) {
    push('### 事件', '')
    push(
      `自定义元素将载荷放在 ${code('detail')}；Vue 使用同名 emit；React 用 ${code('on')} 加驼峰事件名的回调（如 ${code('open-change')} 对应 ${code('onOpenChange')}），参数即载荷。`,
      '',
    )
    push('| 事件 | 载荷 | 说明 |', '| --- | --- | --- |')
    for (const e of es.events)
      push(`| ${cell(e.name)} | ${e.type?.text ? cell(e.type.text) : '—'} | ${esc(e.description ?? '')} |`)
    push('')
  }

  // 插槽：按 Vue 组件分组，只列带载荷的那些
  const slotRows = slotRowsOf(ad)
  if (slotRows.length) {
    push('### 插槽', '')
    push(
      '仅列出带载荷的插槽。',
      '',
    )
    push('| Vue 组件 | 插槽 | 载荷 | 说明 |', '| --- | --- | --- | --- |')
    for (const x of slotRows)
      push(`| ${cell(x.comp)} | ${cell(x.name)} | ${x.payload ? cell(x.payload) : '—'} | ${esc(x.doc)} |`)
    push('')
  }

  // React 适配器 props：上面那张 Props 表是机器契约，这一节是 React 这一侧自己加的那几个
  const reactRows = reactRowsOf(id, ad, tm)
  if (reactRows.length) {
    push('### React 适配器 props', '')
    push(
      '只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，'
      + '根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。',
      '',
    )
    push('| React 组件 | 属性 | 类型 | 必填 | 说明 |', '| --- | --- | --- | --- | --- |')
    for (const x of reactRows)
      push(`| ${cell(x.comp)} | ${cell(x.name)} | ${cell(x.type)} | ${x.optional ? '' : '是'} | ${esc(x.doc)} |`)
    push('')
  }

  // 状态：对外能看见的是数据属性，内部转移是状态机
  const stateAttrs = at.data.filter(a => a.attr === 'data-state')
  if (tm.states || tm.events || stateAttrs.length) {
    push('### 状态', '')
    if (stateAttrs.length) {
      push(`公开状态写入 ${code('data-state')}。`, '')
      push('| 部件 | 取值 |', '| --- | --- |')
      for (const a of stateAttrs)
        push(`| ${cell(a.part)} | ${esc(a.value)} |`)
      push('')
    }
    if (tm.states || tm.events) {
      push('以下名称仅用于内部状态机。', '')
      if (tm.states)
        push(`**状态**：${tm.states.map(code).join(' · ')}`, '')
      if (tm.events)
        push(`**事件**：${tm.events.map(code).join(' · ')}`, '')
      if (tm.guards)
        push(`**判据**：${tm.guards.map(code).join(' · ')}`, '')
    }
  }

  // connect API
  if (tm.api.length) {
    push('### connect API', '')
    push(
      `${code('getXxxProps()')} 返回对应部件的宿主属性。`,
      '',
    )
    push('| 成员 | 类型 | 说明 |', '| --- | --- | --- |')
    for (const a of tm.api)
      push(`| ${cell(a.name)} | ${cell(a.type)} | ${esc(a.doc)} |`)
    push('')
  }

  push('## 无障碍', '')

  // 交互模式：键盘约定参照哪种 APG 模式或哪份规范；各部件的角色以「ARIA」表为准，doc.md 可补一段说明哪些部件照这个模式
  push('### 交互模式', '')
  const ariaPointer = at.aria.length ? '各部件实际的角色与属性见下方「ARIA」一节。' : ''
  push(
    `${interactionPattern(id, rt.keyboard.source)}${ariaPointer}什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。`,
    '',
  )
  if (authored('交互模式'))
    push(authored('交互模式'), '')

  // 键盘
  push('### 键盘', '')
  if (rt.keyboard.rows.length) {
    push('| 按键 | 生效条件 | 行为 |', '| --- | --- | --- |')
    for (const r of rt.keyboard.rows)
      push(`| ${r.keys.map(code).join(' / ')} | ${esc(r.when)} | ${esc(r.does)} |`)
  }
  else {
    push('无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。')
  }
  push('')

  // 无障碍：ARIA 由 connect 铺，作者不必手写；屏幕阅读器的实际念法另行补充
  const a11y = authored('无障碍')
  if (at.aria.length || a11y) {
    if (at.aria.length) {
      push('### ARIA', '')
      push(`以下属性由 ${code('connect')} 生成。`, '')
      push('| 部件 | 属性 | 值 |', '| --- | --- | --- |')
      for (const a of at.aria)
        push(`| ${cell(a.part)} | ${cell(a.attr)} | ${esc(a.value)} |`)
      push('')
    }
    if (a11y)
      push(a11y, '')
  }

  const componentTokenDocs = renderComponentTokenDocs(es.componentTokens, { headingLevel: 3 })
  const sm = scriptedMotion(id)
  const hasStyleReference = Boolean(
    sk
    || at.data.length
    || componentTokenDocs
    || authored('响应式')
    || authored('RTL')
    || sm.drivers.length
    || sm.presence
    || sm.prefers,
  )
  if (hasStyleReference)
    push('## 样式参考', '')

  // 样式：皮肤怎么挂、怎么覆盖
  if (sk && ad.skin) {
    push('### 皮肤', '')
    push(
      `${code(ad.skin)} 按 ${code(`[data-scope="${id}"][data-part="${rt.parts[0]}"]`)} 部件选择器书写，`
      + `发布产物以挂载类 ${code(`.xh-scope-${id}`)} 代替其中的 data-scope（特异性相同），`
      + `位于 ${sk.layers.map(code).join(' 与 ')} 层。覆盖样式使用 ${code('xihan.overrides')}，部件选择器照常可用。`,
      '',
    )
    if (sk.forcedColors)
      push(`${code('forced-colors: active')} 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。`, '')
  }

  // 数据属性：皮肤与断言的选择面
  if (at.data.length) {
    push('### 数据属性', '')
    push(`由 ${code('connect')} 生成；条件不成立时不输出无值属性。`, '')
    push('| 部件 | 属性 | 值 |', '| --- | --- | --- |')
    for (const a of at.data)
      push(`| ${cell(a.part)} | ${cell(a.attr)} | ${esc(a.value)} |`)
    push('')
  }

  // 可覆盖令牌的名字、部件、属性、状态与默认来源全部来自 CSS 生成 manifest。
  if (componentTokenDocs)
    push(...componentTokenDocs.split('\n'), '')

  // 动效：分三种情形——皮肤里真在动、动效在皮肤之外由脚本驱动、本组件不动。
  // renderless 且没有脚本动效的 family 不伪造“本组件皮肤”小节。
  const inSkin = []
  if (sk?.keyframes.length)
    inSkin.push(`关键帧 ${sk.keyframes.map(code).join(' · ')} 随皮肤自带，不引用别处文件里的名字`)
  if (sk?.sharedKeyframes.length)
    inSkin.push(`共享关键帧 ${sk.sharedKeyframes.map(code).join(' · ')} 由 ${code('family/motion.css')} 提供，皮肤 ${code('@import')} 它，单独引入仍成立`)
  if (sk?.transitionProps.length)
    inSkin.push(`${sk.transitionProps.map(code).join(' · ')} 走 ${code('transition')} 过渡`)
  else if (sk?.transitions)
    inSkin.push(`状态切换走 ${code('transition')}，属性由 ${code('transition-*')} 分项给定`)
  const outsideSkin = []
  if (sm.drivers.length)
    outsideSkin.push(`值由内核逐帧算出（${sm.drivers.map(code).join(' · ')}），皮肤里看不到这段`)
  if (sm.presence)
    outsideSkin.push('退场由适配器的退场闸门把关，动画播完才真收起')
  if (sm.prefers)
    outsideSkin.push(`内核按组件所在的作用域判断减弱动效（最近的 ${code('data-motion')}、应用级覆盖、系统偏好），据此决定要不要动`)

  if (sk || outsideSkin.length) {
    push('### 动效', '')
    const roles = motionRoles(sk)
    if (roles.length)
      push(`动效角色：${roles.join(' · ')}（见[动效规范](../design/motion#角色)）。`, '')
    const slots = motionSlots(es.componentTokens)
    if (slots.length)
      push(`可覆盖的动效槽：${slots.map(code).join(' · ')}。`, '')
    if (inSkin.length) {
      push(`${inSkin.join('；')}。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。`, '')
      if (outsideSkin.length)
        push(`皮肤之外还有一段：${outsideSkin.join('；')}。`, '')
    }
    else if (outsideSkin.length) {
      push(
        `皮肤里没有过渡也没有关键帧，本组件的动效不在皮肤里：${outsideSkin.join('；')}。${
          sm.reads ? '时长与缓动从元素读[动效令牌](../guide/motion)。' : '时长与缓动由组件属性给出。'}`,
        '',
      )
    }
    else {
      push('本组件皮肤不含过渡与关键帧，也没有脚本驱动的动效：状态一变，外观立即到位。', '')
    }
    if (inSkin.length || outsideSkin.length) {
      // 减弱动效归谁管：皮肤那段归令牌层（或皮肤自己的降级规则），内核驱动的那段归内核
      const skinReduce = sk?.reduceMotion
        ? `${code('prefers-reduced-motion: reduce')} 下本组件另有降级规则`
        : '系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断'
      push(
        !sm.prefers
          ? `${skinReduce}。`
          : inSkin.length
            ? `${skinReduce}；内核驱动的那段不经令牌层，由内核按元素判断后自行降级。`
            : '系统开启减弱动效时由内核按元素判断后自行降级，不经令牌层。',
        '',
      )
    }
  }

  // 响应式：只有视口断点与容器查询算这一节；输入能力单独说，渲染模式不进来
  const responsive = authored('响应式')
  if (sk?.viewportQueries.length || sk?.inputQueries.length || responsive) {
    push('### 响应式', '')
    if (sk?.viewportQueries.length)
      push(`皮肤按视口分档：${sk.viewportQueries.map(code).join(' · ')}。`, '')
    if (sk?.inputQueries.length) {
      push(
        `皮肤另按输入能力分档：${sk.inputQueries.map(code).join(' · ')}：`
        + '同一份皮肤在触屏与带指针的设备上不一样，与视口宽度无关。',
        '',
      )
    }
    if (responsive)
      push(responsive, '')
  }

  // RTL
  const rtl = authored('RTL')
  if ((sk && (sk.logical || sk.dirRules || sk.dirSign)) || rtl) {
    push('### RTL', '')
    const bits = []
    if (sk?.logical)
      bits.push(`皮肤用逻辑属性排布（${code('inline-start')} 一族），${code('dir="rtl"')} 下自动镜像`)
    if (sk?.dirSign)
      bits.push(`只认物理方向的量乘 ${code('--xh-direction-sign')} 换向，按就近的 ${code('dir')} 走`)
    if (sk?.dirRules)
      bits.push(`另有按 ${code('dir')} 分支的规则`)
    if (bits.length)
      push(`${bits.join('；')}。`, '')
    if (rtl)
      push(rtl, '')
  }

  return L.join('\n')
}

function renderIndex() {
  const L = []
  L.push('# 组件总览', '')
  L.push('浏览 XiHan.UI 提供的组件。', '')
  for (const c of manifest.categories) {
    L.push(`## ${c.label}`, '')
    L.push(`<div class="xh-component-grid" data-category="${c.id}">`, '')
    for (const entry of c.components) {
      const renderless = entry.renderless ? ' renderless' : ''
      const status = componentStatus(entry)
      const statusAttr = status ? ` status="${status}"` : ''
      L.push(`<XhComponentCard src="${entry.id}" name="${pascal(entry.id)}" label="${entry.name}" href="/components/${entry.id}"${statusAttr}${renderless} />`)
    }
    // 分类之间的引用：功能归在别的分类、这一类的读者也要找得到它（仪表盘与子弹图归进度条，从图表总览引过去）
    for (const ref of c.references ?? [])
      L.push(`<XhComponentCard src="${ref.preview}" name="${pascal(ref.id)}" label="${ref.name}" href="/components/${ref.id}${ref.anchor ? `#${ref.anchor}` : ''}" />`)
    L.push('', '</div>', '')
  }
  return L.join('\n')
}

// ── 主流程 ───────────────────────────────────────────────────────────────────

const registered = new Set(
  manifest.categories.flatMap(c => c.components.map(x => x.id)),
)
const inCode = Object.keys(headless)
  .filter(k => k.endsWith('Meta'))
  .map(k => headless[k].component)

const missing = inCode.filter(id => !registered.has(id))
const extra = [...registered].filter(id => !inCode.includes(id))
if (missing.length || extra.length) {
  if (missing.length)
    console.error(`代码里有但 manifest 未登记：${missing.join(', ')}`)
  if (extra.length)
    console.error(`manifest 登记了但代码里没有：${extra.join(', ')}`)
  console.error('请更新 ui/scripts/component-docs.manifest.json')
  process.exit(1)
}

// 人工文案的缺口：不拦生成，但每次都报出来，免得悄悄躺着
const proseless = [...registered].filter(id => !prose(id))

// --data <文件>：只写出全部组件的结构化元数据，不动组件页
const dataFlag = process.argv.indexOf('--data')
if (dataFlag !== -1) {
  const target = process.argv[dataFlag + 1]
  if (!target) {
    console.error('--data 后面要跟输出文件路径')
    process.exit(1)
  }
  const categories = manifest.categories.map(c => ({ id: c.id, label: c.label, description: c.description ?? '' }))
  const components = manifest.categories.flatMap(c => c.components.map(entry => componentData(entry, c)))
  fs.mkdirSync(path.dirname(path.resolve(target)), { recursive: true })
  fs.writeFileSync(target, `${JSON.stringify({ categories, components })}\n`)
  console.log(`已写出 ${components.length} 个组件的元数据`)
  process.exit(0)
}

const files = new Map()
for (const c of manifest.categories) {
  for (const entry of c.components)
    files.set(path.join(outDir, `${entry.id}.md`), renderComponent(entry, c))
}
files.set(path.join(outDir, 'index.md'), renderIndex())

if (checkOnly) {
  if (proseless.length) {
    console.error(`这些组件还没写文案，请补 <id>.doc.md：${proseless.join(', ')}`)
    process.exit(1)
  }
  const drifted = []
  for (const [file, content] of files) {
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null
    if (current !== content)
      drifted.push(path.relative(repoRoot, file))
  }
  const known = new Set(files.keys())
  const orphan = (fs.existsSync(outDir) ? fs.readdirSync(outDir) : [])
    .filter(f => f.endsWith('.md') && !known.has(path.join(outDir, f)))
    .map(f => `${path.relative(docsRoot, path.join(outDir, f)).replaceAll('\\', '/')}（已不在 manifest 中）`)
  const all = [...drifted, ...orphan]
  if (all.length) {
    console.error('组件文档与源码不同步，请在 ui/ 下执行 pnpm gen:docs：')
    for (const f of all) console.error(`  ${f}`)
    process.exit(1)
  }
  console.log(`组件文档已同步（${files.size} 个文件）`)
}
else {
  const known = new Set(files.keys())
  fs.mkdirSync(outDir, { recursive: true })
  for (const f of fs.readdirSync(outDir)) {
    if (f.endsWith('.md') && !known.has(path.join(outDir, f)))
      fs.rmSync(path.join(outDir, f))
  }
  for (const [file, content] of files) fs.writeFileSync(file, content)
  console.log(`已生成 ${files.size} 个组件文档文件`)
  if (proseless.length)
    console.log(`其中 ${proseless.length} 个还没写人工文案：${proseless.join(', ')}`)
}
