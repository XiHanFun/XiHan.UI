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
import { readdir, readFile } from 'node:fs/promises'

export const HEADLESS_SRC = 'packages/engine/headless/src'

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
  return Promise.all(files.map(async file => ({ file, source: await readFile(file, 'utf8') })))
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
