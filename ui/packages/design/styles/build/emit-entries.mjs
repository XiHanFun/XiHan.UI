// 从源入口 index.source.css 产出两份扁平入口：有层的 index.css（主入口）与拆掉层壳的 index.unlayered.css。
//
// ── 为什么主入口也要是生成的扁平文件 ──
// 每份皮肤（css/*.css）文件头都各自 `@import '../family/xxx.css'`，让单皮肤子路径能独立使用；
// 源入口再逐个 @import 皮肤。消费方的打包器若不去重 @import（@tailwindcss/vite 自带的内联器
// 就不去重），Action Control 家族会被内联 65 份、Collection Item 69 份，产物翻倍；更要命的是
// 有副本排在皮肤之后——配方与皮肤同在 xihan.components 层，同层只剩特指度与源序竞争，皮肤对配方
// 物理属性的直接覆盖被后出现的副本反超（手机上表头排序箭头被家族热区撑成整格）。
// 所以主入口改为：家族六份在源入口标出的内联点（`/* emit-entries: family */`，四份公共层之后、
// 一切组件皮肤之前）内联一次；各皮肤按源序内联，皮肤自带的 `@import '../family/*.css'` 剥掉。
// 引用图里家族只剩一份，与打包器无关。@layer 结构原样保留。
//
// 内联点为什么不是紧随令牌：focus / label / description / pointer 四份公共层设计成「排在全部
// 组件皮肤之前，组件照写即可压过」，配方也要能这样压过它们——field-chrome 把内嵌 input 的
// 聚焦环置 none 那条与 focus.css 的公共环同为 (0,3,0)，配方排在前面就输，input 多画一圈。
//
// ── 为什么还要一份无层的 ──
// CSS 级联里无层声明胜过任何有层声明，与特异性无关。宿主应用只要带一条无层的 reset/normalize
// （`button { padding: 0; background-color: transparent }` 这类），本库整套皮肤就会被压掉。
// 而 `@import ... layer()` 只能给无层样式加层，没有反向操作——所以层化是使用者无法撤销的
// 单向门，得由库这边提供不带层的一份。
//
// 拆层后规则改按特异性竞争，三档从低到高：reset 层全部 :where() 包住为 (0,0,0)，
// Family Recipe 的规则在这一份里由 [data-scope] 前缀抬到 (0,2,0)（源文件仍是
// [data-xh-action-control] 一类的 (0,1,0)，有层产物靠层序不必抬），与皮肤选择器
// [data-scope=x][data-part=y] 同档，都稳压宿主的 button（0,0,1）与 .article a（0,1,1）
// 这类带类名的标签规则——配方直接写在 <a>、<li>、<td> 这些裸标签上的底与字，
// 否则会被宿主的正文排版压掉（文档站的 .vp-doc a 正是这样把侧栏导航链接变回 UA 蓝）。
// 家族属性只由 connect 写在角色节点上，角色节点必带 data-scope，前缀不改变命中范围。
//
// 抬到同档之后，皮肤与配方之间只剩源序竞争。有层产物里皮肤只要比配方高一级就稳赢，
// 皮肤于是直接盖配方的物理属性（InputGroup 用 (0,4,0) 把内嵌字段外壳的 outline 置 none，
// 压过配方 (0,3,0) 的聚焦环）；这一份里两边同为 (0,4,0)，配方若排在皮肤之后就反过来赢。
// 所以两份产物里 family/ 下全部配方都在同一个内联点、先于一切组件皮肤内联一次（皮肤自己的
// 相对 @import 展开到已内联的文件时跳过），同档时皮肤靠源序胜出，与有层产物「皮肤 ≥ 配方 + 1
// 即胜」等价。reset 排在一切规则之前、又低一档：既不靠源序、也不靠特指度压掉任何配方与皮肤。
// 这些先后都由 check-layer-order 门禁断言。motion 层装的是 @keyframes、不参与级联，
// 一并提前只为去重。
//
// 代价是 xihan.overrides 这个覆盖槽位在无层那一份里不存在，使用者改用特异性覆盖。
// 两份的取舍写在文档站的「安装与接入」。
//
// ── 为什么发布的是 dist/ 下压缩过的一份 ──
// 皮肤里的中文注释是写给维护者的设计说明，占了全量入口三成多的字节；开发服务器不压缩，会原样加载，
// 包里还同时躺着源文件与产物四份。所以入库的 index.css / index.unlayered.css 保持可读（门禁按段标记
// 读它们，评审也看它们的差异），exports 指向的全是 dist/ 下去掉注释、压掉空白的一份，带注释的源文件不发布。
//
// 用法：node build/emit-entries.mjs

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyFileHeader, stripFileHeader } from '../../../../tooling/file-header.mjs'
import { DEPRECATED_SUBPATHS, deprecationBanner } from './deprecated-subpaths.mjs'
import { systemModeVariants } from './system-mode.mjs'

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = path.join(pkgRoot, 'index.source.css')
/** 源入口里标出配方内联点的那一行；缺失、重复或排在令牌之前都判错。 */
const FAMILY_MARK = '/* emit-entries: family */'
const FAMILY_DIR = path.join(pkgRoot, 'family')
/** 带取值的 data-scope 精确匹配：产物里换成挂载类（见 mountScopeClasses）。 */
const SCOPE_ATTR = /\[data-scope=(['"]?)([a-z][a-z0-9-]*)\1\]/g
/** 与 @xihan-ui/core 的 SCOPE_CLASS_PREFIX 同值：本包只出 CSS，不依赖 core 的运行时。 */
const SCOPE_CLASS_PREFIX = 'xh-scope-'
/** 按需子路径导出指向的两个源目录，产物按同样的相对结构落在 dist/ 下。 */
const SUBPATH_DIRS = ['css', 'family']
const FAMILY_ROOT_ATTR = /\[data-xh-(?:action-control|field-chrome|collection-item|collection-separator|swatch|tag-list|menu-choice-indicator(?:='[a-z-]+')?|check-mark(?:='[a-z-]+')?|chart-part='[a-z-]+')\]/g
/**
 * 先于一切皮肤内联的配方，顺序固定：四个家族互不引用，谁先谁后不影响级联；
 * 顺序定死只为产物可比对。motion.css 只装 @keyframes，提前只为去重。
 */
const FAMILY_FILES = ['action-control.css', 'field-chrome.css', 'collection-item.css', 'collection-nest.css', 'menu-choice.css', 'check-mark.css', 'glyph.css', 'choice-card.css', 'swatch.css', 'chart.css', 'material.css', 'loading-ring.css', 'placeholder.css', 'tag-list.css', 'motion.css']

/** 两份产物：主入口保留 @layer 壳；无层版拆壳并把配方抬到皮肤同档。 */
const ENTRIES = [
  {
    file: 'index.css',
    layered: true,
    head: [
      '/* 本文件由 build/emit-entries.mjs 生成，不要手改。改皮肤请改 css/ 与 family/ 下的源文件，',
      ' * 改引入顺序请改 index.source.css。',
      ' *',
      ' * 这是主入口：index.source.css 的扁平版本，Family Recipe 在公共层之后、一切组件皮肤之前内联一次，',
      ' * 各皮肤随后按源序内联并剥掉自带的 family @import——引用图里家族只有一份，不去重 @import',
      ' * 的打包器也不会把它复制几十份、再让副本反超皮肤的覆盖。@layer 结构原样保留。',
      ' */',
      '',
    ],
  },
  {
    file: 'index.unlayered.css',
    layered: false,
    head: [
      '/* 本文件由 build/emit-entries.mjs 生成，不要手改。改皮肤请改 css/ 与 family/ 下的源文件，',
      ' * 改引入顺序请改 index.source.css。',
      ' *',
      ' * 这是 index.css 的无层版本：内容一致，只是拆掉了 @layer 外壳，供宿主应用带有',
      ' * 无层 reset/normalize 时使用。取舍见文档站的「安装与接入」。',
      ' */',
      '',
    ],
  },
]

/** 压缩产物里唯一的一行注释：告诉在 node_modules 或 devtools 里翻到它的人，带注释的源文件在哪。 */
const MINIFIED_HEAD = '/* @xihan-ui/styles · MIT License · 已压缩，带注释的源文件见 https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/design/styles */\n'

/**
 * 有层主入口里各文件真正落下的先后（递归展开后的顺序，令牌记它的包路径）：按需注入（vite.js）只从这张序里
 * 挑子集，挑出来的先后就与全量入口一致。生成有层入口时收集，其余时候为 null。
 */
let inlineOrder = null

fs.mkdirSync(path.join(pkgRoot, 'dist'), { recursive: true })
for (const entry of ENTRIES) {
  const outFile = path.join(pkgRoot, entry.file)
  if (entry.layered)
    inlineOrder = []
  // 深色专属规则补上 data-theme='system' 的系统档副本（见 build/system-mode.mjs）；按需子路径同样转一遍
  const css = `${systemModeVariants(mountScopeClasses(emitEntry(entry))).replace(/\n{3,}/g, '\n\n').trim()}\n`
  fs.writeFileSync(outFile, applyFileHeader(outFile, css))
  fs.writeFileSync(path.join(pkgRoot, 'dist', entry.file), MINIFIED_HEAD + minifyCss(css))
  console.log(`已生成 ${path.relative(pkgRoot, outFile)} 与 dist/${entry.file}`)
  if (entry.layered) {
    fs.writeFileSync(path.join(pkgRoot, 'dist', 'manifest.json'), `${JSON.stringify(styleManifest(inlineOrder), null, 2)}\n`)
    inlineOrder = null
    console.log('已生成 dist/manifest.json')
  }
}

// 按需子路径（@xihan-ui/styles/dialog.css 一类）同样以挂载类领头：css/ 与 family/ 逐份转一遍、压缩后放进 dist/，
// 相对 @import 的目录结构不变（dist/css/x.css 里的 ../family/y.css 仍指得到）。dist/ 不入库，随 build 生成
for (const dir of SUBPATH_DIRS) {
  const from = path.join(pkgRoot, dir)
  const to = path.join(pkgRoot, 'dist', dir)
  fs.rmSync(to, { recursive: true, force: true })
  fs.mkdirSync(to, { recursive: true })
  const names = fs.readdirSync(from).filter(name => name.endsWith('.css'))
  for (const name of names)
    fs.writeFileSync(path.join(to, name), MINIFIED_HEAD + minifyCss(systemModeVariants(mountScopeClasses(fs.readFileSync(path.join(from, name), 'utf8')))))
  console.log(`已生成 dist/${dir}/（${names.length} 份）`)
}

// 可选的全局入口（@xihan-ui/styles/global.css）：不进 index.css，只压缩一份放进 dist/。
// 它只选 :root、不碰库节点，不挂载类
fs.writeFileSync(path.join(pkgRoot, 'dist', 'global.css'), MINIFIED_HEAD + minifyCss(fs.readFileSync(path.join(pkgRoot, 'global.css'), 'utf8')))
console.log('已生成 dist/global.css')

// 改过名的子路径：旧路径照新文件出一份副本，开头带弃用说明（见 build/deprecated-subpaths.mjs）
for (const [oldName, { target }] of Object.entries(DEPRECATED_SUBPATHS)) {
  const current = fs.readFileSync(path.join(pkgRoot, 'dist', 'css', target), 'utf8').slice(MINIFIED_HEAD.length)
  fs.writeFileSync(path.join(pkgRoot, 'dist', 'css', oldName), MINIFIED_HEAD + deprecationBanner(oldName) + current)
  console.log(`已生成 dist/css/${oldName}（已弃用，内容同 ${target}）`)
}

/**
 * 保守压缩：只去注释、压空白，不改写任何选择器与声明值，所以不必引入压缩器依赖，也不会改动级联。
 * 字符串原样照抄；空白串压成一个空格，`{ } ; ,` 两侧的空格删掉，块末那个分号删掉。
 * 注释不算空白（`.a/＊＊/.b` 就是 `.a.b`），只在它两侧的记号会粘成一个时补一个空格。
 * 逗号两侧的空白在选择器、@ 规则头与声明值里都不影响语义；其余空白（后代组合符、calc() 的
 * 加减号两侧、`and (` 之间）都留成一个空格。
 *
 * 产物逐段攒进数组、收尾拼一次。原先直接在字符串上 `+=` 再读末位字符：引擎把连续拼接存成一棵树，
 * 每读一次末位就要把整棵树拼实，全量入口近 3 MB、每个字符读一次，耗时随长度的平方涨
 * （本机一分钟、CI 两分多钟，全仓的构建都排在它后面）。
 */
function minifyCss(css) {
  const tight = new Set(['{', '}', ';', ','])
  /** 记号逐个进：字符串整段一项，其余每个字符一项，所以块末那个分号一定独占末项。 */
  const out = []
  let space = false
  const last = () => out.at(-1)?.at(-1)
  const flushSpace = (next) => {
    if (space && out.length > 0 && !tight.has(last()) && !tight.has(next))
      out.push(' ')
    space = false
  }
  let i = 0
  while (i < css.length) {
    const c = css[i]
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      i = end === -1 ? css.length : end + 2
      if (out.length > 0 && /[\w-]/.test(last()) && /[\w(-]/.test(css[i] ?? ''))
        space = true
      continue
    }
    if (c === '"' || c === '\'') {
      const end = skipString(css, i)
      flushSpace(c)
      out.push(css.slice(i, end + 1))
      i = end + 1
      continue
    }
    if (/\s/.test(c)) {
      space = true
      i++
      continue
    }
    if (tight.has(c)) {
      space = false
      if (c === '}' && last() === ';')
        out.pop()
      out.push(c)
      i++
      continue
    }
    flushSpace(c)
    out.push(c)
    i++
  }
  return `${out.join('')}\n`
}

/**
 * 皮肤挂载类：产物里的 `[data-scope='x']` 一律换成 `.xh-scope-x`，源文件仍按属性书写。
 *
 * 浏览器给规则分桶时认类名，属性选择器只按属性名归桶：几千条皮肤规则都以 [data-scope=…] 领头，
 * 就全挤进 data-scope 一个桶，每个组件节点每次样式重算都要逐条试一遍（大页面一次 inert 开关上百毫秒）。
 * 换成挂载类后每个组件的规则各占一个桶。两者特异性同为 (0,1,0)，层叠结果不变；
 * connect 给每个角色节点带的 class（@xihan-ui/core 的 SCOPE_CLASS_PREFIX）与 data-scope 一一对应，
 * 命中范围也不变。只换带取值的精确匹配，存在式的 [data-scope] 照旧。
 * 只改选择器（含 CSS 嵌套里的内层规则），声明值、@ 规则头与注释外的字符串原样保留。
 */
function mountScopeClasses(css) {
  return rewriteSelectors(css, selector => selector.replace(SCOPE_ATTR, (_, _quote, scope) => `.${SCOPE_CLASS_PREFIX}${scope}`))
}

/**
 * 逐字符扫描，把每条样式规则的选择器交给 map：注释与字符串整体跳过；`;` 与 `}` 之前的是声明或
 * @ 语句，原样照抄；遇到 `{` 时前面攒下的是规则头——@ 规则头原样、样式规则的选择器过 map，
 * 再递归处理块内（@media 里的规则、CSS 嵌套的内层规则）。
 */
function rewriteSelectors(css, map) {
  let out = ''
  let prelude = ''
  let i = 0
  while (i < css.length) {
    const c = css[i]
    // 注释并进规则头一起走：选择器中间夹注释时不至于前半截漏转
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      const stop = end === -1 ? css.length : end + 2
      prelude += css.slice(i, stop)
      i = stop
      continue
    }
    if (c === '"' || c === '\'') {
      const end = skipString(css, i)
      prelude += css.slice(i, end + 1)
      i = end + 1
      continue
    }
    if (c === ';' || c === '}') {
      out += prelude + c
      prelude = ''
      i++
      continue
    }
    if (c === '{') {
      const isAtRule = prelude.replace(/\/\*[\s\S]*?\*\//g, '').trimStart().startsWith('@')
      out += isAtRule ? prelude : map(prelude)
      prelude = ''
      const close = matchBrace(css, i)
      if (close === -1) {
        out += css.slice(i)
        return out
      }
      out += `{${rewriteSelectors(css.slice(i + 1, close), map)}}`
      i = close + 1
      continue
    }
    prelude += c
    i++
  }
  return out + prelude
}

/**
 * 按源入口的 @import 顺序展开成一份扁平产物。
 * 有层版原样保留每份文件里的 @layer 块；无层版拆壳并把家族抬到皮肤同档。
 */
function emitEntry({ layered, head }) {
  const source = stripFileHeader(fs.readFileSync(SOURCE, 'utf8'))
  const inlined = new Set()
  const transform = css => (layered ? css : unwrapLayerBlocks(css))
  const out = [...head]
  let tokensSeen = false
  let familyEmitted = false

  for (const line of source.split('\n')) {
    if (line.trim() === FAMILY_MARK) {
      // 配方内联点。@import 一旦排在样式规则之后就整条失效，全部令牌取不到值，
      // 所以内联点只能落在令牌之后；也只许出现一次，配方才只有一份
      if (!tokensSeen)
        throw new Error(`index.source.css 里 ${FAMILY_MARK} 排在令牌 @import 之前，配方内联后令牌的 @import 会整条失效`)
      if (familyEmitted)
        throw new Error(`index.source.css 里 ${FAMILY_MARK} 出现了不止一次`)
      out.push(...emitFamilyRecipes({ layered, inlined, transform }))
      familyEmitted = true
      continue
    }
    const imported = line.match(/^\s*@import\s+['"]([^'"]+)['"];/)
    // 只替换相对路径的 @import，其余（注释、空行、跨行注释的后续行）一律原样保留：
    // 按内容挑着丢会把多行注释拦腰截断，留下不闭合的 /*，把后面的规则整段吃掉
    if (!imported) {
      out.push(line)
      continue
    }
    const spec = imported[1]
    // 令牌来自 @xihan-ui/tokens，是自定义属性声明，没有同名的无层声明与它相争，
    // 留在层里也照样生效；保持 @import 也避免把另一个包的产物复制进来。
    if (!spec.startsWith('.')) {
      out.push(line)
      inlineOrder?.push(spec)
      tokensSeen = true
      continue
    }
    const file = path.join(pkgRoot, spec)
    // layers.css 只装层序声明，不算皮肤；它必须排在令牌之前，层序才由首次声明定死
    if (!tokensSeen && path.basename(file) !== 'layers.css')
      throw new Error(`index.source.css 里 ${spec} 排在令牌 @import 之前，令牌的 @import 会整条失效`)
    // 皮肤头上的 family @import 在内联点之前就被展开，配方会落到公共层之前、并且不再只有一份
    if (!familyEmitted && importsFamily(file))
      throw new Error(`index.source.css 里 ${spec} 排在 ${FAMILY_MARK} 之前，它引用的家族配方会提前展开`)
    out.push('', `/* ${path.posix.join('styles', path.basename(file))} */`)
    out.push(transform(expandRelativeImports(file, [], { layered, inlined })).trim())
  }

  if (!familyEmitted)
    throw new Error(`index.source.css 里没有 ${FAMILY_MARK} 这一行，配方没有内联进产物`)

  return out.join('\n')
}

/** 这份皮肤（含它递归引到的文件）是否引用了 family/ 下的配方。 */
function importsFamily(file, seen = new Set()) {
  const resolved = path.resolve(file)
  if (seen.has(resolved))
    return false
  seen.add(resolved)
  for (const line of fs.readFileSync(resolved, 'utf8').split('\n')) {
    const imported = line.match(/^\s*@import\s+['"]([^'"]+)['"];/)
    if (!imported || !imported[1].startsWith('.'))
      continue
    const child = path.resolve(path.dirname(resolved), imported[1])
    if (isFamilyFile(child) || importsFamily(child, seen))
      return true
  }
  return false
}

/**
 * family/ 下全部配方按固定顺序内联一次，产物里落在源入口标出的内联点：公共层之后、第一份
 * 组件皮肤之前。
 *
 * 为什么必须在组件皮肤之前：有层版里配方与皮肤同在 xihan.components 层，无层版里配方被抬到与
 * 皮肤同档 (0,2,0)，两边都只剩源序竞争。皮肤对配方物理属性（outline / border-color / background）
 * 的直接覆盖，只有配方先出现才成立；配方若在第一个引用它的皮肤处才展开，排在它前面的皮肤就全被
 * 反超。目录里多出的配方文件没登记进 FAMILY_FILES 就判红，免得它悄悄落回旧位置。
 */
function emitFamilyRecipes({ layered, inlined, transform }) {
  const present = fs.readdirSync(FAMILY_DIR).filter(name => name.endsWith('.css')).sort()
  const listed = [...FAMILY_FILES].sort()
  if (present.join(',') !== listed.join(','))
    throw new Error(`family/ 下的配方与 FAMILY_FILES 对不上：目录 ${present.join(', ')}；登记 ${listed.join(', ')}`)
  const lines = layered
    ? [
        '/* Family Recipe 在公共层之后、一切组件皮肤之前内联一次：配方与皮肤同在 xihan.components 层，',
        '   同层只剩源序竞争，皮肤对配方物理属性的直接覆盖只有配方先出现才成立。皮肤自带的 family @import 已剥掉。 */',
      ]
    : [
        '/* Family Recipe 在公共层之后、一切组件皮肤之前内联一次：拆层后配方与皮肤同档 (0,2,0)，只剩源序竞争，',
        '   皮肤对配方物理属性的直接覆盖只有配方先出现才成立，与有层产物里皮肤高一级即胜等价。 */',
      ]
  for (const name of FAMILY_FILES) {
    const file = path.join(FAMILY_DIR, name)
    lines.push('', `/* family/${name} */`)
    lines.push(transform(expandRelativeImports(file, [], { layered, inlined })).trim())
  }
  return lines
}

/**
 * 独立组件皮肤可以先 @import Family Recipe 或另一份皮肤；扁平产物里必须递归展开，
 * 否则嵌套 @import 会落到普通规则之后而成为无效声明。每个物理文件只展开一次，
 * 配方已在头部内联、皮肤头上那条 family @import 展开到它时直接跳过；
 * 已内联过的文件连段标记也不写，产物里每个标记都对应一段真实内容。
 */
function expandRelativeImports(file, stack, { layered, inlined }) {
  const resolved = path.resolve(file)
  if (stack.includes(resolved))
    throw new Error(`样式 @import 成环：${[...stack, resolved].map(value => path.relative(pkgRoot, value)).join(' -> ')}`)
  if (inlined.has(resolved))
    return ''
  inlined.add(resolved)

  const raw = stripFileHeader(fs.readFileSync(resolved, 'utf8'))
  const source = !layered && isFamilyFile(resolved) ? raiseFamilySpecificity(raw) : raw
  const lines = []
  for (const line of source.split('\n')) {
    const imported = line.match(/^\s*@import\s+['"]([^'"]+)['"];/)
    if (!imported || !imported[1].startsWith('.')) {
      lines.push(line)
      continue
    }
    const child = path.resolve(path.dirname(resolved), imported[1])
    if (inlined.has(child))
      continue
    lines.push('', `/* ${relativePath(child)} */`)
    lines.push(expandRelativeImports(child, [...stack, resolved], { layered, inlined }))
  }
  // 子文件先于自己的正文落下（@import 都在文件头），所以记在展开完子文件之后
  inlineOrder?.push(relativePath(resolved))
  return lines.join('\n')
}

function relativePath(file) {
  return path.relative(pkgRoot, file).replaceAll('\\', '/')
}

/** 一份样式文件头上的相对 @import，解析成包内路径。 */
function relativeImports(file) {
  const out = []
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const imported = line.match(/^\s*@import\s+['"]([^'"]+)['"];/)
    if (imported && imported[1].startsWith('.'))
      out.push(relativePath(path.resolve(path.dirname(file), imported[1])))
  }
  return out
}

/**
 * 按需注入的清单，随包发布在 dist/manifest.json，由 vite.js 读：
 *   order   有层主入口里各文件的先后（令牌记包路径），子集照它排
 *   skins   组件名 → 它的皮肤；只认带 --xh-<名字>-skin 标记的组件皮肤，其余（层序、令牌、公共层、
 *           语气与材质层、高对比档、浮层箭头这些与组件无关的）一律随注入
 *   imports 每份文件头上的相对 @import：家族配方与被引的皮肤（scrollbar、tooltip）跟着补
 *   uses    组件渲染时借来的别的组件皮肤，由 tooling/scripts/skin/gen-skin-uses.mjs 从源码算出
 */
function styleManifest(order) {
  const skins = {}
  const imports = {}
  for (const rel of order.filter(item => !item.startsWith('@'))) {
    const name = path.basename(rel, '.css')
    if (rel.startsWith('css/') && fs.readFileSync(path.join(pkgRoot, rel), 'utf8').includes(`--xh-${name}-skin: 1`))
      skins[name] = rel
    const deps = relativeImports(path.join(pkgRoot, rel))
    if (deps.length > 0)
      imports[rel] = deps
  }
  const { uses } = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'skin-uses.json'), 'utf8'))
  return { $comment: '由 build/emit-entries.mjs 生成，供 @xihan-ui/styles/vite 按需注入时读取。', version: 1, order, skins, imports, uses }
}

function isFamilyFile(file) {
  return path.resolve(file).startsWith(FAMILY_DIR + path.sep)
}

/**
 * 家族配方在无层产物里抬到 (0,2,0)：每个家族根属性前加 [data-scope]。
 * 只改规则前导（选择器 / @ 规则头）里的属性名；声明块内容与注释原样保留——
 * 注释里也写着这些属性名作示例，声明值里则不会出现它们。
 * 逐字符扫描：注释与字符串跳过，样式规则的声明块整体照抄，@ 规则块递归处理其中的嵌套规则。
 */
function raiseFamilySpecificity(css) {
  let out = ''
  let prelude = ''
  let i = 0
  const flush = () => {
    out += prelude.replace(FAMILY_ROOT_ATTR, m => `[data-scope]${m}`)
    prelude = ''
  }
  while (i < css.length) {
    const c = css[i]
    if (c === '/' && css[i + 1] === '*') {
      flush()
      const end = css.indexOf('*/', i + 2)
      const stop = end === -1 ? css.length : end + 2
      out += css.slice(i, stop)
      i = stop
      continue
    }
    if (c === '"' || c === '\'') {
      const end = skipString(css, i)
      prelude += css.slice(i, end + 1)
      i = end + 1
      continue
    }
    if (c === ';' || c === '}') {
      flush()
      out += c
      i++
      continue
    }
    if (c === '{') {
      const isAtRule = prelude.trimStart().startsWith('@')
      flush()
      const close = matchBrace(css, i)
      if (close === -1) {
        out += css.slice(i)
        break
      }
      const body = css.slice(i + 1, close)
      out += `{${isAtRule ? raiseFamilySpecificity(body) : body}}`
      i = close + 1
      continue
    }
    prelude += c
    i++
  }
  flush()
  return out
}

/** 逐个拆掉 `@layer <名字> { ... }` 外壳，保留块内内容；`@layer a, b;` 声明语句丢弃 */
function unwrapLayerBlocks(css) {
  let out = ''
  let i = 0
  while (i < css.length) {
    const start = css.indexOf('@layer', i)
    if (start === -1) {
      out += css.slice(i)
      break
    }
    const brace = css.indexOf('{', start)
    const semi = css.indexOf(';', start)
    if (brace === -1 || (semi !== -1 && semi < brace)) {
      // 只声明层序，无层版本里没有意义
      out += css.slice(i, start)
      i = (semi === -1 ? css.length : semi + 1)
      continue
    }
    const close = matchBrace(css, brace)
    if (close === -1) {
      out += css.slice(i)
      break
    }
    out += css.slice(i, start)
    out += dedent(unwrapLayerBlocks(css.slice(brace + 1, close)))
    i = close + 1
  }
  return out
}

/** 拆掉一层缩进，免得内容一直悬在两个空格里 */
function dedent(css) {
  return css
    .split('\n')
    .map(line => (line.startsWith('  ') ? line.slice(2) : line))
    .join('\n')
}

/** 从 `{` 出发找到配对的 `}`，跳过注释与字符串 */
function matchBrace(css, open) {
  let depth = 0
  for (let i = open; i < css.length; i++) {
    const c = css[i]
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      i = end === -1 ? css.length : end + 1
      continue
    }
    if (c === '"' || c === '\'') {
      i = skipString(css, i)
      continue
    }
    if (c === '{') {
      depth++
    }
    else if (c === '}') {
      depth--
      if (depth === 0)
        return i
    }
  }
  return -1
}

function skipString(css, start) {
  const quote = css[start]
  for (let i = start + 1; i < css.length; i++) {
    if (css[i] === '\\') {
      i++
      continue
    }
    if (css[i] === quote)
      return i
  }
  return css.length
}
