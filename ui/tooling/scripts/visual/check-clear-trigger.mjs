#!/usr/bin/env node
// 门禁：清空 / 关闭 / 移除按钮按四类契约各走一套，槽名、尺寸基准、圆角、空态、按压反馈、焦点模型逐项对表。
//
// 四类：
// ① 内嵌清空钮（输入控件里与指示符并排的那颗）：tabindex=-1 不占 Tab 位但不对读屏隐藏、
//    有 aria-label、pointerdown 不夺焦、点完发 VALUE.CLEAR 并把焦点送回宿主；没值就 hidden（不灰留位）；
//    尺寸 --xh-<c>-action-size → --xh-control-action-size，圆角 --xh-<c>-action-radius → --xh-shape-circle
//    （设计真源 §8.3）；有值且指针落在字段盒上、或盒里有焦点才显出（has-value 显示策略）。
// ② 独立动作钮（file-upload / signature-pad 的清空）：普通 Tab 位按钮，空时不收不灰、只打 data-empty；
//    高 --xh-<c>-clear-h → --xh-control-h-sm；接了 Action Control text 档的由连接层投 data-xh-action-size=sm，
//    皮肤把 --xh-<c>-clear-h 映到家族视觉盒，按压面由家族给。
// ③ 浮层角落关闭钮：--xh-<c>-close-size → --xh-control-h-sm，--xh-<c>-close-radius → --xh-shape-control；
//    字形颜色也得留使用者槽——常态一个、悬停换色的再一个，写死语义令牌等于这颗叉的颜色改不动。
// ④ 标签内移除钮：尺寸基准 --xh-control-indicator-size，圆角 --xh-shape-inset；行级删除钮同 ①的尺寸基准。
//    库里只有 tag 画这颗钮：select / tags-input / tag-group 里的标签就是 tag，删除钮是它的 close-trigger。
// 四类都要有 :active 按压反馈（走 --xh-motion-scale-press）与 [hidden]{display:none}。
import { readFile } from 'node:fs/promises'
import { readConnectSources } from '../lib/connect-getters.mjs'

const SKINS = 'packages/design/styles/css'
const HEADLESS = 'packages/engine/headless/src'
const ACTION_FAMILY = 'packages/design/styles/family/action-control.css'

/** ① 内嵌清空钮：组件 → 点完焦点该回到的部件（只用于提示文案，判据看 connect 里有没有 focus 调用）。 */
const EMBEDDED = ['cascader', 'tree-select', 'combobox', 'date-picker', 'date-range-picker', 'time-picker', 'time-range-picker', 'text-field', 'color-field', 'tags-input', 'select', 'date-field', 'time-field']
/** ② 独立动作钮。 */
const STANDALONE = ['file-upload', 'signature-pad']
/**
 * ③ 浮层角落关闭钮；值是尺寸基准的例外。
 * image-viewer：悬浮在媒体上的叉与翻页钮同走 floating 档、与组件同档（圆形），视觉盒取控件高：组件 sm / md / lg 时
 * --xh-control-h-sm / -md / -lg（尺由皮肤私有槽 --xh-_image-viewer-nav-size 按档给出，与翻页钮同一把）。
 * notification：按预设分两档。卡片的叉钉在面板角上，走 --xh-control-h-sm；轻提示的叉排在单行短消息里，
 * 不在面板角上——28px 比一行正文的行盒还高，走行级动作钮那一档。
 */
const CLOSE = { 'dialog': null, 'drawer': null, 'popover': null, 'tour': null, 'alert': null, 'floating-panel': null, 'image-viewer': ['--xh-control-h-sm', '--xh-control-h-md', '--xh-control-h-lg'], 'notification': ['--xh-control-h-sm', '--xh-control-action-size'] }
/** 部件名与 close-trigger 不同的，逐条登记（通知的叉在卡片那一层，叫 item-close-trigger）。 */
const CLOSE_PART = { notification: 'item-close-trigger' }
/**
 * ③ 使用者尺寸槽的兜底不是家族档位尺、而是皮肤自己按档给的尺：逐条登记。
 * image-viewer：叉与两颗翻页钮共用一把按档的控件高，floating 档自己的尺（box）比它大一圈。
 */
const CLOSE_SIZE_FALLBACK = { 'image-viewer': '--xh-_image-viewer-nav-size' }
/**
 * ③ 前景槽的例外：这颗叉不自定前景，颜色随别处走。
 * 登记了却其实有槽的照样报，免得名单变成过期的免检通行证。
 */
const CLOSE_FG_EXCEPTION = {}
/** ④ 标签内移除钮（组件 → 部件）与行级删除钮。 */
const CHIP_REMOVE = { tag: 'close-trigger' }
const ROW_DELETE = { 'file-upload': 'item-delete-trigger', 'field-array': 'item-delete-trigger' }

const problems = []

function esc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 取某部件的所有规则块（选择器含该部件），合成一份文本便于查声明。 */
function rulesOf(css, scope, part) {
  const re = new RegExp(`\\[data-scope='${esc(scope)}'\\]\\[data-part='${esc(part)}'\\]([^{]*)\\{([^{}]*)\\}`, 'g')
  return [...css.matchAll(re)].map(m => ({ tail: m[1], body: m[2] }))
}

function has(rules, pred) {
  return rules.some(r => pred(r.tail, r.body))
}

async function skin(name) {
  try {
    return (await readFile(`${SKINS}/${name}.css`, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
  }
  catch {
    problems.push(`${name}.css 读不到——组件改名了就把名单一起改`)
    return null
  }
}

/** 读某组件的 connect 并剥掉注释；按部件组拆成几份时逐份剥，返回各份源码（主文件在前）。 */
async function connect(name) {
  try {
    return (await readConnectSources(name, HEADLESS))
      .map(({ source }) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1'))
  }
  catch {
    problems.push(`${name}.connect.ts 读不到`)
    return null
  }
}

/** 抠出 getXxxProps 的函数体（到下一个 getXxxProps 或对象末尾）；connect 拆成几份时逐份找，切片不越过文件边界。 */
function getter(files, name) {
  for (const src of files) {
    const i = src.indexOf(`${name}:`)
    if (i < 0)
      continue
    const rest = src.slice(i + name.length + 1)
    const next = rest.search(/\n\s{4}get[A-Z][A-Za-z]*Props\s*[:(]/)
    return next < 0 ? rest : rest.slice(0, next)
  }
  return null
}

function checkButtonSkin(c, part, { sizeSlot, sizeToken, radiusSlot, radiusToken, press = true }) {
  return async (css) => {
    const rules = rulesOf(css, c, part)
    if (!rules.length) {
      problems.push(`${c}.css 没有 [data-part='${part}'] 的规则`)
      return
    }
    const sizeRe = new RegExp(`(?:inline-size|block-size):\\s*var\\(${esc(sizeSlot)},\\s*var\\(${esc(sizeToken)}\\)\\)`)
    if (!has(rules, (t, b) => t.trim() === '' && sizeRe.test(b)))
      problems.push(`${c}.css [${part}] 尺寸该写 var(${sizeSlot}, var(${sizeToken}))`)
    const radiusRe = new RegExp(`border-radius:\\s*var\\(${esc(radiusSlot)},\\s*var\\(${esc(radiusToken)}\\)\\)`)
    if (!has(rules, (t, b) => t.trim() === '' && radiusRe.test(b)))
      problems.push(`${c}.css [${part}] 圆角该写 var(${radiusSlot}, var(${radiusToken}))`)
    if (!has(rules, (t, b) => t.trim().startsWith('[hidden]') && /display:\s*none/.test(b)))
      problems.push(`${c}.css [${part}] 缺 [hidden] { display: none }`)
    if (press) {
      if (!has(rules, (t, b) => /:active/.test(t) && /--xh-motion-scale-press/.test(b)))
        problems.push(`${c}.css [${part}] 缺 :active 按压反馈（scale: var(--xh-motion-scale-press)）`)
      if (!has(rules, (t, b) => t.trim() === '' && /transition:[^;]*\bscale\b/.test(b)))
        problems.push(`${c}.css [${part}] transition 里没有 scale——按下与松手是硬切`)
    }
  }
}

/**
 * 取值链上的第一个 var() 是不是这个组件的使用者槽。
 * 全局语义令牌（--xh-fg-muted 这类）不算出口：它一改整站跟着变，
 * 使用者要单改这一颗按钮改不到；私有槽（--xh-_ 开头）也不算，那是皮肤自己的中转。
 */
function consumerSlot(comp, value) {
  const m = /var\(\s*(--xh-[a-z0-9-]+)/.exec(value)
  return m && m[1].startsWith(`--xh-${comp}-`) ? m[1] : null
}

/** 取某组规则里第一条 color 声明的取值（避开 background-color 之类带后缀的属性名）。 */
function colorIn(rules, pick) {
  for (const r of rules) {
    if (!pick(r.tail))
      continue
    // 取值段不许以空白开头：与前面那段 \s* 的匹配面重叠会让引擎在长声明上退化成多项式回溯
    const m = /(?:^|[;\s])color:\s*([^;\s][^;]*);/.exec(r.body)
    if (m)
      return m[1].trim()
  }
  return null
}

/** ③ 关闭钮的字形颜色：常态必须走使用者槽，悬停换色的那条也得走。 */
function checkCloseForeground(c, part, css) {
  const rules = rulesOf(css, c, part)
  const base = colorIn(rules, t => t.trim() === '')
  const excused = CLOSE_FG_EXCEPTION[c]
  if (base && consumerSlot(c, base)) {
    if (excused)
      problems.push(`${c} 已有 --xh-${c}-close-fg 一类的前景槽，CLOSE_FG_EXCEPTION 里那条登记过期了，删掉`)
  }
  else if (!excused) {
    problems.push(`${c}.css [${part}] 前景色没留使用者槽，该写 color: var(--xh-${c}-close-fg, <语义令牌>)`)
  }
  const hover = colorIn(rules, t => /:hover/.test(t))
  if (hover && !consumerSlot(c, hover))
    problems.push(`${c}.css [${part}] 悬停换了字色却没留槽，该写 color: var(--xh-${c}-close-fg-hover, <语义令牌>)`)
}

// ① 内嵌清空钮
for (const c of EMBEDDED) {
  const css = await skin(c)
  const src = await connect(c)
  const g = src ? getter(src, 'getClearTriggerProps') : null
  if (css) {
    const sharedAction = /@import\s+['"]\.\.\/family\/action-control\.css['"]/.test(css)
      && /['"]data-xh-action-profile['"]\s*:\s*['"]field-inset['"]/.test(g ?? '')
    const rules = rulesOf(css, c, 'clear-trigger')
    if (sharedAction) {
      const family = await readFile(ACTION_FAMILY, 'utf8')
      const sizeRe = new RegExp(`--xh-action-visual-size:\\s*var\\(--xh-${esc(c)}-action-size,\\s*var\\(--xh-_action-profile-visual-size\\)\\)`)
      if (!has(rules, (t, b) => t.trim() === '' && sizeRe.test(b)))
        problems.push(`${c}.css [clear-trigger] 没把 --xh-${c}-action-size 映到 field-inset 视觉盒`)
      const radiusRe = new RegExp(`--xh-action-radius:\\s*var\\(--xh-${esc(c)}-action-radius,\\s*var\\(--xh-shape-circle\\)\\)`)
      if (!has(rules, (t, b) => t.trim() === '' && radiusRe.test(b)))
        problems.push(`${c}.css [clear-trigger] 没把 --xh-${c}-action-radius 映到圆形 --xh-shape-circle`)
      if (!has(rules, (t, b) => t.trim().startsWith('[hidden]') && /display:\s*none/.test(b)))
        problems.push(`${c}.css [clear-trigger] 缺 [hidden] { display: none }`)
      // 家族的按压面同时认指针 :active 与 Headless 投影的 data-pressed
      if (!/\[data-xh-action-control\]:not\(\[data-disabled\]\):not\(\[data-loading\]\):is\(:active, \[data-pressed\]\)[\s\S]*--xh-motion-scale-press/.test(family))
        problems.push('family/action-control.css 缺 field-inset 共用的 :is(:active, [data-pressed]) 按压反馈')
      // 同一条 transition 声明里（到分号为止）要有 scale，清单多长都照认
      if (!/transition:[^;]*\bscale\b/.test(family))
        problems.push('family/action-control.css 的共用 transition 没有 scale')
      if (!/['"]data-xh-action-display['"]\s*:\s*['"]has-value['"]/.test(g ?? '') || !/['"]data-xh-action-has-value['"]\s*:/.test(g ?? ''))
        problems.push(`${c}.connect.ts 的 field-inset clear 没投影 has-value 显示策略`)
    }
    else {
      await checkButtonSkin(c, 'clear-trigger', {
        sizeSlot: `--xh-${c}-action-size`,
        sizeToken: '--xh-control-action-size',
        radiusSlot: `--xh-${c}-action-radius`,
        radiusToken: '--xh-shape-control',
      })(css)
    }
    if (!has(rules, t => /:empty::before/.test(t)) || !/--xh-glyph-mark-close/.test(css))
      problems.push(`${c}.css [clear-trigger] 缺 :empty::before 兜底字形（--xh-glyph-mark-close）`)
    if (/:hover[^{]*\{[^}]*opacity/.test(css) && /\[data-part='clear-trigger'\]/.test(css) && /:has\(/.test(css))
      problems.push(`${c}.css 清空钮还在靠 :hover 显形 / :has() 让位——互斥走 data-clearable`)
  }
  if (src) {
    if (!g) {
      problems.push(`${c}.connect.ts 没有 getClearTriggerProps`)
      continue
    }
    if (!/['"]tabindex['"]:\s*-1/.test(g))
      problems.push(`${c} 清空钮缺 tabindex: -1——它不占 Tab 位，清空走键盘行`)
    if (/aria-hidden/.test(g))
      problems.push(`${c} 清空钮不该 aria-hidden——读屏用户按虚拟光标仍要找得到它`)
    if (!/aria-label/.test(g))
      problems.push(`${c} 清空钮缺 aria-label（translations.clearTrigger）`)
    if (!/onPointerDown/.test(g) || !/preventDefault/.test(g))
      problems.push(`${c} 清空钮缺 onPointerDown preventDefault——按下会把焦点从宿主夺走`)
    if (!/VALUE\.CLEAR/.test(g))
      problems.push(`${c} 清空钮点击该发 VALUE.CLEAR`)
    if (!/(?:\.focus|\bfocus[A-Z]\w*)\s*\(/.test(g))
      problems.push(`${c} 清空钮点完没把焦点送回宿主`)
    if (!/['"]hidden['"]:/.test(g))
      problems.push(`${c} 清空钮没值时该 hidden`)
    if (/['"]disabled['"]:/.test(g) || /data-disabled/.test(g))
      problems.push(`${c} 清空钮不该再打 disabled / data-disabled——没值即 hidden，不灰留位`)
  }
}

// ② 独立动作钮
for (const c of STANDALONE) {
  const css = await skin(c)
  const src = await connect(c)
  const g = src ? getter(src, 'getClearTriggerProps') : null
  if (css) {
    const rules = rulesOf(css, c, 'clear-trigger')
    // 投影了 Action Control text 档的清空钮：高度、按压与粗指针热区由家族给，皮肤只把 --xh-<c>-clear-h 映到
    // 家族视觉盒；连接层投的档位得与 --xh-control-h-sm 基准同高（sm）
    const sharedAction = /@import\s+['"]\.\.\/family\/action-control\.css['"]/.test(css)
      && /['"]data-xh-action-profile['"]\s*:\s*['"]text['"]/.test(g ?? '')
    if (sharedAction) {
      const family = await readFile(ACTION_FAMILY, 'utf8')
      const sizeRe = new RegExp(`--xh-action-visual-size:\\s*var\\(--xh-${esc(c)}-clear-h,\\s*var\\(--xh-_action-profile-visual-size\\)\\)`)
      if (!has(rules, (t, b) => t.trim() === '' && sizeRe.test(b)))
        problems.push(`${c}.css [clear-trigger] 没把 --xh-${c}-clear-h 映到家族视觉盒（--xh-action-visual-size）`)
      if (!has(rules, (t, b) => t.trim().startsWith('[hidden]') && /display:\s*none/.test(b)))
        problems.push(`${c}.css [clear-trigger] 缺 [hidden] { display: none }`)
      if (!/\[data-xh-action-control\]:not\(\[data-disabled\]\):not\(\[data-loading\]\):is\(:active, \[data-pressed\]\)[\s\S]*--xh-motion-scale-press/.test(family))
        problems.push('family/action-control.css 缺共用的 :is(:active, [data-pressed]) 按压反馈')
      const size = /['"]data-xh-action-size['"]\s*:\s*['"]([a-z]+)['"]/.exec(g ?? '')?.[1]
      if (size !== 'sm')
        problems.push(`${c}.connect.ts 的 clear-trigger 投的 data-xh-action-size 是 ${size ?? '（没投）'}，独立清空钮的基准 --xh-control-h-sm 对应 sm 档`)
    }
    else {
      const hRe = new RegExp(`block-size:\\s*var\\(--xh-${esc(c)}-clear-h,\\s*var\\(--xh-control-h-sm\\)\\)`)
      if (!has(rules, (t, b) => t.trim() === '' && hRe.test(b)))
        problems.push(`${c}.css [clear-trigger] 高该写 var(--xh-${c}-clear-h, var(--xh-control-h-sm))`)
      if (!has(rules, (t, b) => /:active/.test(t) && /--xh-motion-scale-press/.test(b)))
        problems.push(`${c}.css [clear-trigger] 缺 :active 按压反馈`)
    }
  }
  if (src) {
    if (!g) {
      problems.push(`${c}.connect.ts 没有 getClearTriggerProps`)
      continue
    }
    if (/tabindex/.test(g) || /aria-hidden/.test(g))
      problems.push(`${c} 的清空是独立动作钮，进 Tab 序、不对读屏隐藏`)
    if (!/aria-label/.test(g))
      problems.push(`${c} 清空钮缺 aria-label（translations.clearTrigger）`)
    if (!/data-empty/.test(g))
      problems.push(`${c} 清空钮空时该打 data-empty（不收起也不禁用，免得焦点掉回 body）`)
    if (/['"]hidden['"]:/.test(g))
      problems.push(`${c} 清空钮不该 hidden`)
  }
}

/** ③ 尺寸基准与 Action Control 档位的对应：接了家族的叉由连接层投 data-xh-action-size，档位得与基准同高。 */
const CLOSE_ACTION_SIZE = { '--xh-control-h-sm': 'sm', '--xh-control-action-size': 'xs', '--xh-control-h-md': 'md', '--xh-control-h-lg': 'lg', '--xh-control-box-sm': 'sm', '--xh-control-box-md': 'md' }

/** 共用取档函数投出的档位：表达式里没有字面量可读，按函数的取值范围登记（shared/action-float-size.ts）。 */
const SIZE_HELPERS = { floatingSizeBelow: ['md', 'sm'] }

/** 把组件 size 原样投出的变量名：三档都可能。 */
const SIZE_PASSTHROUGH = { size: ['lg', 'md', 'sm'] }

/** 基础块里某条桥接槽的取值（选择器尾巴为空的那些规则）。 */
function bridgeIn(rules, name) {
  for (const r of rules) {
    if (r.tail.trim() !== '')
      continue
    const m = new RegExp(`${esc(name)}:\\s*([^;]+);`).exec(r.body)
    if (m)
      return m[1].trim()
  }
  return null
}

/** ③ 接了 Action Control icon 档的关闭钮：字形颜色经桥接槽走，常态 / 悬停都得留使用者槽。 */
function checkActionCloseForeground(c, part, css) {
  const rules = rulesOf(css, c, part)
  const rest = bridgeIn(rules, '--xh-action-fg-rest')
  if (!rest || !consumerSlot(c, rest))
    problems.push(`${c}.css [${part}] 前景色没留使用者槽，该写 --xh-action-fg-rest: var(--xh-${c}-close-fg, <语义令牌>)`)
  const hover = bridgeIn(rules, '--xh-action-fg-hover')
  if (hover && !consumerSlot(c, hover))
    problems.push(`${c}.css [${part}] 悬停换了字色却没留槽，该写 --xh-action-fg-hover: var(--xh-${c}-close-fg-hover, <语义令牌>)`)
  if (CLOSE_FG_EXCEPTION[c])
    problems.push(`${c} 的叉已接 Action Control 并经桥接槽给前景，CLOSE_FG_EXCEPTION 里那条登记过期了，删掉`)
}

// ③ 浮层角落关闭钮
for (const [c, sizeException] of Object.entries(CLOSE)) {
  const css = await skin(c)
  if (!css)
    continue
  const part = CLOSE_PART[c] ?? 'close-trigger'
  const src = await connect(c)
  const g = src ? getter(src, `get${part.replace(/(?:^|-)([a-z])/g, (_, ch) => ch.toUpperCase())}Props`) : null
  // 投影了 Action Control icon 档（面板里的叉）或 floating 档（悬浮在媒体上的叉）的关闭钮：尺寸、圆角、
  // 按压与粗指针热区由家族给，皮肤只映射使用者槽——查映射声明、[hidden]、家族按压面，
  // 以及连接层投的档位与尺寸基准同高（同 ① / ④ 的 sharedAction 分支）
  const profile = /['"]data-xh-action-profile['"]\s*:\s*['"](icon|floating)['"]/.exec(g ?? '')?.[1]
  const sharedAction = /@import\s+['"]\.\.\/family\/action-control\.css['"]/.test(css) && profile !== undefined
  if (sharedAction) {
    const family = await readFile(ACTION_FAMILY, 'utf8')
    const rules = rulesOf(css, c, part)
    const fallback = CLOSE_SIZE_FALLBACK[c] ?? '--xh-_action-profile-visual-size'
    const sizeRe = new RegExp(`--xh-action-visual-size:\\s*var\\(--xh-${esc(c)}-close-size,\\s*var\\(${esc(fallback)}\\)\\)`)
    if (!has(rules, (t, b) => t.trim() === '' && sizeRe.test(b)))
      problems.push(`${c}.css [${part}] 没把 --xh-${c}-close-size 映到家族正方盒（--xh-action-visual-size: var(--xh-${c}-close-size, var(${fallback}))）`)
    const shape = profile === 'floating' ? '--xh-shape-circle' : '--xh-shape-control'
    const radiusRe = new RegExp(`--xh-action-radius:\\s*var\\(--xh-${esc(c)}-close-radius,\\s*var\\(${shape}\\)\\)`)
    if (!has(rules, (t, b) => t.trim() === '' && radiusRe.test(b)))
      problems.push(`${c}.css [${part}] 圆角该映到 ${shape}（--xh-action-radius: var(--xh-${c}-close-radius, var(${shape}))）`)
    if (!has(rules, (t, b) => t.trim().startsWith('[hidden]') && /display:\s*none/.test(b)))
      problems.push(`${c}.css [${part}] 缺 [hidden] { display: none }`)
    if (!/\[data-xh-action-control\]:not\(\[data-disabled\]\):not\(\[data-loading\]\):is\(:active, \[data-pressed\]\)[\s\S]*--xh-motion-scale-press/.test(family))
      problems.push('family/action-control.css 缺共用的 :is(:active, [data-pressed]) 按压反馈')
    // 按预设分档的叉登记一组尺寸基准，连接层投的那个表达式里出现的档位要与它们一一对上
    const bases = [sizeException ?? '--xh-control-h-sm'].flat()
    const want = [...new Set(bases.map(base => CLOSE_ACTION_SIZE[base]))].sort()
    const expr = /['"]data-xh-action-size['"]\s*:\s*([^,\n]+)/.exec(g ?? '')?.[1] ?? ''
    const helper = Object.entries(SIZE_HELPERS).find(([name]) => expr.includes(`${name}(`))?.[1] ?? SIZE_PASSTHROUGH[expr.trim()]
    const sizes = helper ? [...helper].sort() : [...new Set([...expr.matchAll(/['"]([a-z]+)['"]/g)].map(m => m[1]))].sort()
    if (sizes.join() !== want.join())
      problems.push(`${c}.connect.ts 的 ${part} 投的 data-xh-action-size 是 ${sizes.join(' / ') || '（没投）'}，尺寸基准 ${bases.join(' / ')} 对应 ${want.join(' / ')} 档`)
    checkActionCloseForeground(c, part, css)
    continue
  }
  await checkButtonSkin(c, part, {
    sizeSlot: `--xh-${c}-close-size`,
    sizeToken: sizeException ?? '--xh-control-h-sm',
    radiusSlot: `--xh-${c}-close-radius`,
    radiusToken: '--xh-shape-control',
  })(css)
  checkCloseForeground(c, part, css)
}

// ④ 标签内移除钮与行级删除钮
for (const [c, part] of Object.entries(CHIP_REMOVE)) {
  const css = await skin(c)
  if (!css)
    continue
  const rules = rulesOf(css, c, part)
  const sizeRe = /(?:inline-size|block-size):\s*var\(--xh-[a-z-]+-size,\s*var\(--xh-control-indicator-size\)\)/
  if (!has(rules, (t, b) => t.trim() === '' && sizeRe.test(b)))
    problems.push(`${c}.css [${part}] 标签内移除钮尺寸该以 --xh-control-indicator-size 为基准（带使用者槽）`)
  const radiusRe = /border-radius:\s*var\(--xh-[a-z-]+-radius,\s*var\(--xh-shape-inset\)\)/
  if (!has(rules, (t, b) => t.trim() === '' && radiusRe.test(b)))
    problems.push(`${c}.css [${part}] 标签内移除钮圆角该是 --xh-shape-inset（带使用者槽）`)
  if (!has(rules, (t, b) => /:active/.test(t) && /--xh-motion-scale-press/.test(b)))
    problems.push(`${c}.css [${part}] 缺 :active 按压反馈`)
}
for (const [c, part] of Object.entries(ROW_DELETE)) {
  const css = await skin(c)
  if (!css)
    continue
  const rules = rulesOf(css, c, part)
  // 投影了 Action Control 正方盒档（icon / field-inset）的删除钮：尺寸、圆角与按压由家族给，
  // 皮肤只映射使用者槽——查的是映射声明与家族的按压面（同 ① 的 sharedAction 分支）
  const src = await connect(c)
  const g = src ? getter(src, `get${part.replace(/(?:^|-)([a-z])/g, (_, ch) => ch.toUpperCase())}Props`) : null
  const sharedAction = /@import\s+['"]\.\.\/family\/action-control\.css['"]/.test(css)
    && /['"]data-xh-action-profile['"]\s*:\s*['"](?:icon|field-inset)['"]/.test(g ?? '')
  if (sharedAction) {
    const family = await readFile(ACTION_FAMILY, 'utf8')
    // 映射声明常与同行的换序把手写成一组选择器：基础块的尾巴要么为空，要么是逗号接着的兄弟部件
    const base = t => t.trim() === '' || /^,\s*\[data-scope=/.test(t.trim())
    const sizeRe = /--xh-action-visual-size:\s*var\(--xh-[a-z-]+-size,\s*var\(--xh-_action-profile-visual-size\)\)/
    if (!has(rules, (t, b) => base(t) && sizeRe.test(b)))
      problems.push(`${c}.css [${part}] 行级删除钮没把使用者尺寸槽映到家族正方盒（--xh-action-visual-size）`)
    const radiusRe = /--xh-action-radius:\s*var\(--xh-[a-z-]+-radius,\s*var\(--xh-shape-control\)\)/
    if (!has(rules, (t, b) => base(t) && radiusRe.test(b)))
      problems.push(`${c}.css [${part}] 行级删除钮圆角该映到 --xh-shape-control（带使用者槽）`)
    if (!has(rules, (t, b) => t.trim().startsWith('[hidden]') && /display:\s*none/.test(b)))
      problems.push(`${c}.css [${part}] 缺 [hidden] { display: none }`)
    if (!/\[data-xh-action-control\]:not\(\[data-disabled\]\):not\(\[data-loading\]\):is\(:active, \[data-pressed\]\)[\s\S]*--xh-motion-scale-press/.test(family))
      problems.push('family/action-control.css 缺共用的 :is(:active, [data-pressed]) 按压反馈')
    continue
  }
  const sizeRe = /(?:inline-size|block-size):\s*var\(--xh-[a-z-]+-size,\s*var\(--xh-control-action-size\)\)/
  if (!has(rules, (t, b) => t.trim() === '' && sizeRe.test(b)))
    problems.push(`${c}.css [${part}] 行级删除钮尺寸该以 --xh-control-action-size 为基准（带使用者槽）`)
  const radiusRe = /border-radius:\s*var\(--xh-[a-z-]+-radius,\s*var\(--xh-shape-control\)\)/
  if (!has(rules, (t, b) => t.trim() === '' && radiusRe.test(b)))
    problems.push(`${c}.css [${part}] 行级删除钮圆角该是 --xh-shape-control（带使用者槽）`)
  if (!has(rules, (t, b) => /:active/.test(t) && /--xh-motion-scale-press/.test(b)))
    problems.push(`${c}.css [${part}] 缺 :active 按压反馈`)
}

if (problems.length) {
  console.error('[check-clear-trigger] ✗ 清空 / 关闭 / 移除按钮没按契约走：')
  for (const p of problems)
    console.error(`  ${p}`)
  process.exit(1)
}

const n = EMBEDDED.length + STANDALONE.length + Object.keys(CLOSE).length + Object.keys(CHIP_REMOVE).length + Object.keys(ROW_DELETE).length
console.log(`[check-clear-trigger] 通过：${n} 处清空 / 关闭 / 移除按钮都按四类契约走`)
