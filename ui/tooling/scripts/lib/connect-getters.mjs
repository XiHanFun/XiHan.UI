// Headless connect 的 getter 切片：门禁按「某部件的 getter 投影了哪些属性」判家族归属。
//
// 家族配方的入口是 connect 投影的标记（data-xh-action-control / data-xh-collection-item），
// 皮肤只消费。几条门禁都要回答同一个问题：这个组件的这个部件，getter 里写没写某个属性。
// 切法与 check-press-feedback 一致：从 `getXxxProps` 起、到下一个 `getYyyProps` 止。
//
// 一个组件的 connect 可以按部件组拆成几份：主文件 `<名>.connect.ts` 建共享上下文并拼装，
// 各组的取属性函数落在 `<名>.connect.<组>.ts`。按路径读 connect 的门禁一律经这里读全这几份：
// 整份查找用 readConnectSource（按文件顺序拼成一份），按 getter 切片逐份切（readConnectSources），
// 切片不越过文件边界——跨过去会把下一份文件开头的辅助算进上一份文件的最后一个 getter。
import { readFileSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { basename } from 'node:path'

export const HEADLESS_SRC = 'packages/engine/headless/src'

/**
 * 共享属性函数：几个组件逐字相同的一段属性字典（内嵌清空钮、表单隐藏输入、带键的按压通道）收进
 * headless/src/shared 后，在这里登记函数名与所在文件（相对 headless/src）。
 *
 * 读 connect 的门禁看到的是展开后的源码：调用处 `名(实参)` 换成函数里 `return { … }` 那个对象字面量，
 * 实参原样跟在 `__args:` 后面。逐组件核的属性键与处理器因此一条不少，组件自己写的回调（发什么事件、
 * 焦点送回哪儿）也还在调用处被看见。登记的函数必须写成 `export function 名(…) { … return { … } }`，
 * 字面量里只放属性键与处理器；读不到就抛错，名单不会悄悄失效。
 */
export const SHARED_ATTR_HELPERS = {
  clearTriggerProps: 'shared/dom/clear-trigger.ts',
  hiddenInputProps: 'shared/dom/hidden-input.ts',
  keyedPressProps: 'shared/press.ts',
}

/** 去掉注释，字符串里的内容不动。 */
function stripTsComments(text) {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '\'' || ch === '"' || ch === '`') {
      const end = skipString(text, i)
      out += text.slice(i, end)
      i = end - 1
    }
    else if (ch === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n')
        i++
      out += '\n'
    }
    else if (ch === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 1
    }
    else {
      out += ch
    }
  }
  return out
}

/** 从字符串起始引号起，返回字符串结束后一位（模板字符串里的 ${…} 按括号配对跳过）。 */
function skipString(text, start) {
  const quote = text[start]
  for (let i = start + 1; i < text.length; i++) {
    if (text[i] === '\\') {
      i++
    }
    else if (quote === '`' && text[i] === '$' && text[i + 1] === '{') {
      i = matchClose(text, i + 1) - 1
    }
    else if (text[i] === quote) {
      return i + 1
    }
  }
  return text.length
}

/** 从开括号（( 或 {）起配对，返回闭括号后一位；跳过字符串与注释。 */
function matchClose(text, open) {
  const pairs = { '(': ')', '{': '}', '[': ']' }
  const stack = [pairs[text[open]]]
  for (let i = open + 1; i < text.length; i++) {
    const ch = text[i]
    if (ch === '\'' || ch === '"' || ch === '`') {
      i = skipString(text, i) - 1
    }
    else if (ch === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n')
        i++
    }
    else if (ch === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 1
    }
    else if (pairs[ch]) {
      stack.push(pairs[ch])
    }
    else if (ch === stack.at(-1)) {
      stack.pop()
      if (stack.length === 0)
        return i + 1
    }
  }
  throw new Error(`[connect-getters] 括号没配上（起点 ${open}）`)
}

const literalCache = new Map()

/** 登记的共享属性函数返回的那个对象字面量（去掉注释）；找不到就抛错。 */
export function sharedAttrLiteral(name, root = HEADLESS_SRC) {
  const key = `${root}|${name}`
  if (literalCache.has(key))
    return literalCache.get(key)
  const rel = SHARED_ATTR_HELPERS[name]
  const file = `${root}/${rel}`
  const fail = why => new Error(`[connect-getters] 登记的共享属性函数 ${name}（${rel}）${why}——函数改名或挪走了就把 SHARED_ATTR_HELPERS 一起改`)
  let source
  try {
    source = stripTsComments(readFileSync(file, 'utf8'))
  }
  catch {
    throw fail('所在文件读不到')
  }
  const declared = source.search(new RegExp(`export function ${name}\\s*[<(]`))
  if (declared < 0)
    throw fail('没有 export function 声明')
  // 返回类型里也可能有对象类型（`): A & { … } {`）：紧跟在 & | : < , 后面的那对花括号属于类型，跳过
  let bodyOpen = source.indexOf('{', matchClose(source, source.indexOf('(', declared)))
  while (bodyOpen >= 0 && /[&|:<,]$/.test(source.slice(0, bodyOpen).trimEnd()))
    bodyOpen = source.indexOf('{', matchClose(source, bodyOpen))
  if (bodyOpen < 0)
    throw fail('找不到函数体')
  const body = source.slice(bodyOpen, matchClose(source, bodyOpen))
  const returns = [...body.matchAll(/\breturn\s*\{/g)]
  if (returns.length !== 1)
    throw fail(`函数体里要恰有一个 return { … }，现在有 ${returns.length} 个`)
  const open = returns[0].index + returns[0][0].length - 1
  const literal = body.slice(open, matchClose(body, open))
  literalCache.set(key, literal)
  return literal
}

/**
 * 把源码里对登记的共享属性函数的调用就地展开成它返回的对象字面量，实参跟在 `__args:` 后面。
 * 函数自己的声明与 import 不动（import 里没有括号，声明前面是 function）。
 */
export function expandSharedAttrHelpers(source, root = HEADLESS_SRC) {
  let out = source
  for (const name of Object.keys(SHARED_ATTR_HELPERS)) {
    const call = new RegExp(`(?<![\\w$])(?<!function\\s)${name}\\s*\\(`, 'g')
    for (let match = call.exec(out); match != null; match = call.exec(out)) {
      // 成员访问（x.名(…)）不是这个函数；展开写法 ...名(…) 前面那三个点照算
      if (out[match.index - 1] === '.' && out.slice(match.index - 3, match.index) !== '...')
        continue
      const open = match.index + match[0].length - 1
      const close = matchClose(out, open)
      const args = out.slice(open + 1, close - 1)
      const literal = sharedAttrLiteral(name, root)
      const inner = literal.slice(1, -1).trim().replace(/,$/, '')
      const replacement = `{ ${inner}, __args: (${args}) }`
      out = out.slice(0, match.index) + replacement + out.slice(close)
      call.lastIndex = match.index + replacement.length
    }
  }
  return out
}

/** 读一份源码：是 connect 文件就展开共享属性函数，其余原样返回。按路径自己读 connect 的门禁一律经这里。 */
export async function readConnectFile(path, root = HEADLESS_SRC) {
  const source = await readFile(path, 'utf8')
  return isConnectFile(basename(path)) ? expandSharedAttrHelpers(source, root) : source
}

/** connect 的文件名：主文件 `<名>.connect.ts`，或按部件组拆出去的 `<名>.connect.<组>.ts`。 */
const CONNECT_FILE = /\.connect(?:\.[a-z][a-z0-9-]*)?\.ts$/

/** 文件名是不是某个组件的 connect（主文件或拆出去的部件组）。 */
export function isConnectFile(name) {
  return CONNECT_FILE.test(name)
}

/** connect 文件名还原成组件名：table.connect.rows.ts → table。 */
export function componentOfConnectFile(name) {
  return name.replace(CONNECT_FILE, '')
}

/**
 * 某组件 connect 的全部源码文件：主文件在前，按部件组拆出去的几份按文件名排在后。
 * 主文件不在时返回空表：拆出去的部件组只跟着主文件算数。
 */
export async function connectFilesOf(comp, root = HEADLESS_SRC) {
  const dir = `${root}/${comp}`
  const names = await readdir(dir).catch(() => [])
  const main = `${comp}.connect.ts`
  if (!names.includes(main))
    return []
  const groups = names
    .filter(name => name !== main && name.startsWith(`${comp}.connect.`) && componentOfConnectFile(name) === comp)
    .sort()
  return [main, ...groups].map(name => `${dir}/${name}`)
}

/** 逐份读出某组件 connect 的源码，顺序同 connectFilesOf；主文件读不到时与 readFile 一样抛错。 */
export async function readConnectSources(comp, root = HEADLESS_SRC) {
  const files = await connectFilesOf(comp, root)
  if (files.length === 0)
    await readFile(`${root}/${comp}/${comp}.connect.ts`, 'utf8')
  return Promise.all(files.map(async file => ({ file, source: expandSharedAttrHelpers(await readFile(file, 'utf8'), root) })))
}

/** 某组件 connect 的全部源码按文件顺序拼成一份，供整份查找；主文件读不到时与 readFile 一样抛错。 */
export async function readConnectSource(comp, root = HEADLESS_SRC) {
  return (await readConnectSources(comp, root)).map(({ source }) => source).join('\n')
}

const cache = new Map()

/** 某组件 connect 的各份源码（带缓存）；读不到返回空表。 */
async function connectSourceList(comp, root) {
  const key = `${root}/${comp}`
  if (!cache.has(key))
    cache.set(key, (await readConnectSources(comp, root).catch(() => [])).map(({ source }) => source))
  return cache.get(key)
}

/** 读某组件的 connect 源码（拆出去的部件组一并拼进来）；读不到返回空串。 */
export async function connectSource(comp, root = HEADLESS_SRC) {
  return (await connectSourceList(comp, root)).join('\n')
}

/** 部件名对应的 getter 名：item-indicator → getItemIndicatorProps。 */
export function getterNameOf(part) {
  return `get${part.split('-').map(value => value[0].toUpperCase() + value.slice(1)).join('')}Props`
}

/** 某部件 getter 的源码切片，逐份文件找、不越过文件边界；没有这个 getter 返回 null。 */
export async function getterBody(comp, part, root = HEADLESS_SRC) {
  const getter = getterNameOf(part)
  for (const source of await connectSourceList(comp, root)) {
    const start = source.search(new RegExp(`${getter}\\s*[:=]`))
    if (start < 0)
      continue
    const next = source.slice(start + getter.length).search(/\bget[A-Z][A-Za-z0-9]*Props\s*[:=]/)
    return source.slice(start, next < 0 ? source.length : start + getter.length + next)
  }
  return null
}

/** 某部件的 getter 是否投影了这个属性（写成 `'attr':` 的字典键）。 */
export async function getterProjects(comp, part, attr, root = HEADLESS_SRC) {
  const body = await getterBody(comp, part, root)
  return body != null && body.includes(`'${attr}':`)
}

/**
 * 某部件的 getter 是否投影了这个属性：直接写成字典键，或经 `...helper(…)` 展开——helper 是同一组件的 connect
 * （含拆出去的部件组）里定义的本地函数（`const press = (part) => ({ 'data-pressed': … })`，浮层多颗按钮按 part 键合成按压通道时
 * 就这样写），它返回的对象字面量里得写着这个键。展开的不是本地函数、或函数体里没有这个键，都不算投影。
 *
 * 展开也可以隔一层绑定或一层辅助：`const pressing = press(key); …pressing`（同一 getter 里先把结果绑到本地
 * 名字再展开），或 `...holdFocusThenPress(part)` 的函数体里再 `const handlers = press(part); …handlers`——
 * 顺着绑定与本地函数一路解到写着该键的对象字面量为止；解不到、或绑定的不是本地函数，都不算投影。
 */
export async function getterProjectsOrSpreads(comp, part, attr, root = HEADLESS_SRC) {
  const body = await getterBody(comp, part, root)
  if (body == null)
    return false
  const source = await connectSource(comp, root)
  return spreadsProject(source, body, attr, new Set())
}

/** 一段函数体里有没有这个键：自己写着、或经 `...name(…)` / `...name`（本地绑定到一次本地调用）展开到的辅助里写着。 */
function spreadsProject(source, body, attr, seen) {
  if (body.includes(`'${attr}':`))
    return true
  for (const m of body.matchAll(/\.\.\.([a-z_$][\w$]*)(\()?/gi)) {
    let helperName = m[1]
    if (!m[2]) {
      // 展开的是本地绑定：只认「const 名字 = 本地调用(」这一种形态，绑到别处的不追
      const bound = new RegExp(`(?:const|let)\\s+${m[1]}\\s*(?::[^=]+)?=\\s*([a-z_$][\\w$]*)\\(`, 'i').exec(body)
      if (!bound)
        continue
      helperName = bound[1]
    }
    if (seen.has(helperName))
      continue
    seen.add(helperName)
    const helper = helperBody(source, helperName)
    if (helper != null && spreadsProject(source, helper, attr, seen))
      return true
  }
  return false
}

/** connect 里本地函数 `const name = (…) => { … }` / `function name(…) { … }` 的函数体；没有返回 null。 */
export function helperBody(source, name) {
  const declared = source.search(new RegExp(`(?:const|let|function)\\s+${name}\\s*[=(]`))
  if (declared < 0)
    return null
  const arrow = source.indexOf('=>', declared)
  const open = source.indexOf('{', arrow < 0 ? declared : arrow)
  if (open < 0)
    return null
  let depth = 0
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{')
      depth++
    else if (source[i] === '}' && --depth === 0)
      return source.slice(open, i + 1)
  }
  return null
}

/** connect 里投影了某属性的全部 getter 名（按出现顺序去重；拆成几份时逐份切，主文件在前）。 */
export async function gettersProjecting(comp, attr, root = HEADLESS_SRC) {
  const out = []
  for (const source of await connectSourceList(comp, root)) {
    for (const m of source.matchAll(/\b(get[A-Z][A-Za-z0-9]*Props)\s*[:=]/g)) {
      const getter = m[1]
      const next = source.slice(m.index + getter.length).search(/\bget[A-Z][A-Za-z0-9]*Props\s*[:=]/)
      const body = source.slice(m.index, next < 0 ? source.length : m.index + getter.length + next)
      if (body.includes(`'${attr}':`) && !out.includes(getter))
        out.push(getter)
    }
  }
  return out
}

/** getter 名还原成部件名：getItemIndicatorProps → item-indicator。 */
export function partOfGetter(getter) {
  return getter.replace(/^get/, '').replace(/Props$/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}
