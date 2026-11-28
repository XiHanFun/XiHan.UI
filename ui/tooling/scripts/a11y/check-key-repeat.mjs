#!/usr/bin/env node
// 门禁：切换类的按键分支必须挡掉键盘自动重复。
//
// 按住一个键不放，浏览器会连着发 keydown。对**幂等**的操作（关闭、跳到端点）无所谓，
// 对**步进**的操作（方向键移动、调尺寸）恰恰是要的；但对**切换**的操作是坏的——
// 全选按住不放会在全选与全不选之间闪，拾起按住不放会反复拾起放下。
//
// 判据：一个 onKeyDown 块里出现了切换类的事件名，块里就必须出现 event.repeat。
// 守卫一律加在 preventDefault 之后：键照样吞掉（不让默认行为漏出去），只是不重复执行。
//
// 两处来源：各组件 connect 里的 onKeyDown 处理器；成对组件共用的连接层基座（headless/src/shared 下）
// 里名字以 KeyDown 结尾的处理函数——connect 只写一行转调，按键逻辑在基座里，不扫它就等于看不见。
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import { readConnectSources } from '../lib/connect-getters.mjs'

const SRC = 'packages/engine/headless/src'

/** 非幂等：重复执行会来回翻转或不断累加。 */
const TOGGLE = /TOGGLE|PICKUP|\.DROP|CYCLE|SUBMIT|COMMIT/

/**
 * 明确不挡的：连按就是它的用法。
 * 逐条写明理由——空着的话这张表迟早变成「懒得改就塞进来」的垃圾桶。
 */
const ALLOWED = {
  // 目前没有例外。连按就是用法的（逐格回删、方向键步进）走的都不是切换类事件，
  // 本来就不在上面那条正则里，不必也不该登在这儿
}

async function componentDirs() {
  const out = []
  for (const entry of await readdir(SRC, { withFileTypes: true })) {
    if (entry.isDirectory())
      out.push(entry.name)
  }
  return out.sort()
}

/**
 * 取出每个 onKeyDown 处理器的函数体（按花括号配平）。
 * 只把处理器引用（`'onKeyDown': press.onKeyDown`，按压通道把 Core 合成好的跟踪器直接挂上；以及包一层再挂的
 * `'onKeyDown': onSelf(handlers.onKeyDown)`，branch 替行代发时只认落在自己身上的事件）的那一处跳过：
 * 它的函数体在 Core 里，跟在后面的花括号块是别的东西（下一段 getter、整份 api 对象），拿它判会把
 * 不相干的 onClick TOGGLE 算到 keydown 头上。写成内联函数的照旧取块。
 */
function keydownBlocks(src) {
  const out = []
  let i = src.indexOf('onKeyDown')
  while (i >= 0) {
    const after = src.slice(i + 'onKeyDown'.length, i + 'onKeyDown'.length + 120)
    // 引用本身（press.onKeyDown 里的属性名）、「键: 引用,」与「键: 包一层(引用),」三种写法都不是内联函数体
    if (src[i - 1] === '.' || /^['"]?\s*:\s*(?:[\w$]+\()?[\w$]+(?:\.[\w$]+)+\)?\s*,/.test(after)) {
      i = src.indexOf('onKeyDown', i + 'onKeyDown'.length)
      continue
    }
    // 表达式体的箭头（`'onKeyDown': event => contentKeyDown(event)`）：只取这一段表达式，
    // 往后找花括号会拿到下一段 getter
    const arrow = /^['"]?\s*:\s*(?:\([^)]*\)|[\w$]+)\s*=>\s*(?!\{)/.exec(after)
    if (arrow) {
      const start = i + 'onKeyDown'.length + arrow[0].length
      const end = expressionEnd(src, start)
      out.push(src.slice(start, end))
      i = src.indexOf('onKeyDown', end)
      continue
    }
    const start = src.indexOf('{', i)
    if (start < 0)
      break
    const end = blockEnd(src, start)
    out.push(src.slice(start, end + 1))
    i = src.indexOf('onKeyDown', end)
  }
  return out
}

/** 从 start 处的 `{` 起按花括号配平，返回与它配对的 `}` 的下标。 */
function blockEnd(src, start) {
  let depth = 0
  let end = start
  for (; end < src.length; end++) {
    if (src[end] === '{') {
      depth++
    }
    else if (src[end] === '}') {
      depth--
      if (depth === 0)
        break
    }
  }
  return end
}

/** 表达式从 start 起，到同一层的逗号、换行或外层的收括号为止。 */
function expressionEnd(src, start) {
  let depth = 0
  for (let end = start; end < src.length; end++) {
    const ch = src[end]
    if ('([{'.includes(ch)) {
      depth++
    }
    else if (')]}'.includes(ch)) {
      if (depth === 0)
        return end
      depth--
    }
    else if (depth === 0 && (ch === ',' || ch === '\n')) {
      return end
    }
  }
  return src.length
}

/**
 * 连接层基座里的键盘处理函数：`xxxKeyDown: (event, …) => {…}`，或先收参数、再返回处理器的
 * `xxxKeyDown: (…) => (event) => {…}`。接口里的签名（`=> void`）不是函数体，跳过。
 */
function baseKeydownBlocks(src) {
  const out = []
  for (const hit of src.matchAll(/\b([A-Za-z$][\w$]*KeyDown)\s*[:=]\s*\(/g)) {
    let at = hit.index + hit[0].length - 1
    // 至多两层箭头：(参数) => (event) => {…}
    for (let layer = 0; layer < 2; layer++) {
      const close = parenEnd(src, at)
      const arrow = /^\s*=>\s*/.exec(src.slice(close + 1, close + 40))
      if (!arrow)
        break
      const next = close + 1 + arrow[0].length
      if (src[next] === '{') {
        out.push({ name: hit[1], block: src.slice(next, blockEnd(src, next) + 1) })
        break
      }
      if (src[next] !== '(')
        break
      at = next
    }
  }
  return out
}

/** 从 start 处的 `(` 起按圆括号配平，返回与它配对的 `)` 的下标。 */
function parenEnd(src, start) {
  let depth = 0
  for (let end = start; end < src.length; end++) {
    if (src[end] === '(') {
      depth++
    }
    else if (src[end] === ')') {
      depth--
      if (depth === 0)
        return end
    }
  }
  return src.length
}

/** headless/src/shared 下的全部 .ts，带相对 src 的路径。 */
async function sharedSources(dir = join(SRC, 'shared')) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory())
      out.push(...await sharedSources(path))
    else if (entry.name.endsWith('.ts'))
      out.push({ file: path.slice(SRC.length + 1).replaceAll('\\', '/'), source: await readFile(path, 'utf8') })
  }
  return out
}

/** 一个块里的切换类事件：没有就返回空表。 */
function togglesIn(block) {
  const events = [...block.matchAll(/type: '([A-Z][A-Z_.]*)'/g)].map(m => m[1])
  return [...new Set(events.filter(e => TOGGLE.test(e)))]
}

const problems = []
const stale = new Set(Object.keys(ALLOWED))
let guarded = 0

for (const name of await componentDirs()) {
  let sources
  try {
    sources = await readConnectSources(name, SRC)
  }
  catch {
    continue
  }

  // connect 按部件组拆成几份时逐份取块：花括号配平不越过文件边界
  for (const block of sources.flatMap(({ source }) => keydownBlocks(source))) {
    const toggles = togglesIn(block)
    if (!toggles.length)
      continue
    if (block.includes('.repeat')) {
      guarded++
      continue
    }
    if (ALLOWED[name]) {
      stale.delete(name)
      continue
    }
    problems.push(`  ${name}：keydown 里发 ${toggles.join(' / ')} 却没挡 event.repeat`)
  }
}

// 连接层基座：成对组件共用的键盘处理函数，判据同上；基座不进放行名单
let baseHandlers = 0
for (const { file, source } of await sharedSources()) {
  for (const { name, block } of baseKeydownBlocks(source)) {
    baseHandlers++
    const toggles = togglesIn(block)
    if (!toggles.length)
      continue
    if (block.includes('.repeat')) {
      guarded++
      continue
    }
    problems.push(`  ${file} 的 ${name}：发 ${toggles.join(' / ')} 却没挡 event.repeat`)
  }
}
if (baseHandlers === 0)
  problems.push(`  ${SRC}/shared 下一个键盘处理函数都没认出来：基座的写法变了，取块的正则要跟上`)

for (const name of stale)
  problems.push(`  ${name}：登在放行名单里，但它的 keydown 已经没有切换类事件了，删掉这条`)

if (problems.length) {
  console.error('[check-key-repeat] ✗ 切换类按键没挡住自动重复：')
  console.error(problems.join('\n'))
  console.error('\n按住不放会连发 keydown，切换类操作会来回翻转。')
  console.error('在 preventDefault 之后加 `if (event.repeat) return`——键照样吞掉，只是不重复执行。')
  console.error('连按就是用法的（逐格回删这类）登进本脚本的 ALLOWED 并写明理由。')
  process.exit(1)
}

console.log(`[check-key-repeat] 通过：${guarded} 处切换类按键都挡了自动重复（含连接层基座的 ${baseHandlers} 个键盘处理函数），${Object.keys(ALLOWED).length} 处按连按语义放行`)
