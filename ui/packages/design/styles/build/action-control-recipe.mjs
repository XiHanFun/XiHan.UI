import { Buffer } from 'node:buffer'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyFileHeader } from '../../../../tooling/file-header.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SOURCE = join(ROOT, 'recipes', 'action-control.recipe.json')
const OUTPUT = join(ROOT, 'family', 'action-control.css')

const PROFILES = ['text', 'icon', 'field-inset', 'floating', 'row', 'disclosure-trigger']
const SIZES = ['xs', 'sm', 'md', 'lg']
const DISPLAYS = ['always', 'has-value', 'hover-focus']
const STATES = ['rest', 'hover', 'pressed', 'focus-visible', 'disabled', 'loading']
const VARIANTS = ['solid', 'subtle', 'outline', 'ghost', 'dashed', 'link']
/** link 档静息就带下划线、颜色透明：悬停只换颜色，下划线随过渡淡入淡出 */
const LINK_REST = '\n    text-decoration-line: underline;\n    text-decoration-color: transparent;\n    text-underline-offset: var(--xh-space-1);'
const SIZE_FIELDS = ['visualSize', 'paddingInline', 'paddingBlock', 'gap', 'glyphSize', 'fontSize']
/* 颜色三通道由形态矩阵给出；states 只留与形态无关的通道。 */
const COLOR_FIELDS = ['backgroundColor', 'color', 'borderColor']
const STATE_FIELDS = ['highlight', 'shadow', 'opacity', 'cursor', 'scale']
const FORCED_FIELDS = ['backgroundColor', 'color', 'borderColor', 'outlineColor']
const LAYOUT_JUSTIFY = ['center', 'start', 'space-between']
const LAYOUT_PRESS = ['scale', 'surface']
/* 承载面阶梯只对静息透明的形态有意义：ghost / outline 的悬停与按下面按容器下发的阶梯取值。 */
const HOST_LADDER_VARIANTS = ['outline', 'ghost', 'dashed']
/* 按压面：指针按住是 :active，Space / Enter 与触屏按住由 Headless 投影 data-pressed，同一档。 */
const PRESSED = ':is(:active, [data-pressed])'
/* 深色实心只覆盖非禁用态：disabled 仍走中性面。 */
const DARK_SOLID_STATES = ['rest', 'hover', 'pressed', 'focus-visible', 'loading']
/** 逗号只在括号外才分隔选择器：:is(:active, [data-pressed]) 里的那一个不算。 */
function splitSelectorList(selector) {
  const branches = []
  let depth = 0
  let current = ''
  for (const ch of selector) {
    if (ch === '(')
      depth++
    else if (ch === ')')
      depth--
    if (ch === ',' && depth === 0) {
      branches.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }
  branches.push(current.trim())
  return branches
}

const STATE_SLOT = {
  backgroundColor: 'bg',
  color: 'fg',
  borderColor: 'border',
  highlight: 'highlight',
  shadow: 'shadow',
  opacity: 'opacity',
  cursor: 'cursor',
  scale: 'scale',
}
const CSS_PROPERTY = {
  backgroundColor: 'background-color',
  color: 'color',
  borderColor: 'border-color',
  shadow: 'box-shadow',
  opacity: 'opacity',
  cursor: 'cursor',
  scale: 'scale',
}

function assertRecord(value, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error(`[action-control-recipe] ${path} 必须是对象`)
}

function assertExactKeys(value, expected, path) {
  assertRecord(value, path)
  const actual = Object.keys(value).sort()
  const wanted = [...expected].sort()
  if (actual.join(',') === wanted.join(','))
    return
  const unknown = actual.filter(name => !wanted.includes(name))
  const missing = wanted.filter(name => !actual.includes(name))
  throw new Error(
    `[action-control-recipe] ${path} 键集合不完整`
    + `${unknown.length ? `；未知：${unknown.join(', ')}` : ''}`
    + `${missing.length ? `；缺少：${missing.join(', ')}` : ''}`,
  )
}

function assertString(value, path) {
  if (typeof value !== 'string' || value.trim().length === 0)
    throw new Error(`[action-control-recipe] ${path} 必须是非空字符串`)
}

function assertList(value, expected, path) {
  if (!Array.isArray(value))
    throw new Error(`[action-control-recipe] ${path} 必须是数组`)
  value.forEach((entry, index) => assertString(entry, `${path}[${index}]`))
  if (new Set(value).size !== value.length)
    throw new Error(`[action-control-recipe] ${path} 不能重复`)
  if (value.join(',') !== expected.join(','))
    throw new Error(`[action-control-recipe] ${path} 必须严格为 ${expected.join(', ')}`)
}

function assertFields(value, fields, path) {
  assertExactKeys(value, fields, path)
  fields.forEach(field => assertString(value[field], `${path}.${field}`))
}

export function assertActionControlRecipe(source) {
  assertExactKeys(source, [
    '$description',
    'version',
    'order',
    'sizes',
    'displays',
    'variants',
    'defaultVariant',
    'profiles',
    'states',
    'host',
    'fallbacks',
    'matrix',
    'darkBrandSolid',
    'coarsePointer',
    'motion',
    'compact',
    'direction',
    'forcedColors',
  ], 'root')
  assertString(source.$description, 'root.$description')
  if (source.version !== 2)
    throw new Error('[action-control-recipe] root.version 必须为 2')
  assertList(source.order, PROFILES, 'root.order')
  assertList(source.sizes, SIZES, 'root.sizes')
  assertList(source.displays, DISPLAYS, 'root.displays')
  assertList(source.variants, VARIANTS, 'root.variants')
  if (!VARIANTS.includes(source.defaultVariant))
    throw new Error(`[action-control-recipe] root.defaultVariant 必须是 ${VARIANTS.join(' / ')} 之一`)

  assertExactKeys(source.profiles, PROFILES, 'root.profiles')
  for (const profile of PROFILES) {
    const value = source.profiles[profile]
    assertExactKeys(value, ['description', 'layout', 'sizes'], `profiles.${profile}`)
    assertString(value.description, `profiles.${profile}.description`)
    assertExactKeys(value.layout, ['square', 'fill', 'justify', 'press', 'radius', 'faceInset'], `profiles.${profile}.layout`)
    if (typeof value.layout.square !== 'boolean')
      throw new Error(`[action-control-recipe] profiles.${profile}.layout.square 必须是布尔值`)
    if (typeof value.layout.fill !== 'boolean')
      throw new Error(`[action-control-recipe] profiles.${profile}.layout.fill 必须是布尔值`)
    if (!LAYOUT_JUSTIFY.includes(value.layout.justify))
      throw new Error(`[action-control-recipe] profiles.${profile}.layout.justify 必须是 ${LAYOUT_JUSTIFY.join(' / ')} 之一`)
    if (!LAYOUT_PRESS.includes(value.layout.press))
      throw new Error(`[action-control-recipe] profiles.${profile}.layout.press 必须是 ${LAYOUT_PRESS.join(' / ')} 之一`)
    /* 只有铺满一行的档才只换面不缩放；离散动作控件一律按压缩放。 */
    if ((value.layout.press === 'surface') !== (value.layout.fill === true))
      throw new Error(`[action-control-recipe] profiles.${profile}.layout.press 为 surface 当且仅当 fill 为 true`)
    if (value.layout.square && value.layout.fill)
      throw new Error(`[action-control-recipe] profiles.${profile}.layout.square 与 fill 互斥`)
    assertString(value.layout.radius, `profiles.${profile}.layout.radius`)
    assertString(value.layout.faceInset, `profiles.${profile}.layout.faceInset`)
    /* 面内收靠四周内衬加只铺到内容盒的面实现，铺满一行的档内衬另有用处、没有独立的面可收。 */
    if (value.layout.faceInset !== '0' && !value.layout.square)
      throw new Error(`[action-control-recipe] profiles.${profile}.layout.faceInset 只给正方盒的档，其余写 "0"`)
    assertExactKeys(value.sizes, SIZES, `profiles.${profile}.sizes`)
    for (const size of SIZES) {
      const entry = value.sizes[size]
      assertFields(entry, SIZE_FIELDS, `profiles.${profile}.sizes.${size}`)
      const literal = /^(\d+(?:\.\d+)?)px$/.exec(entry.visualSize)
      if (literal && Number(literal[1]) < 24)
        throw new Error(`[action-control-recipe] profiles.${profile}.sizes.${size}.visualSize 不能小于 24px`)
    }
  }

  assertExactKeys(source.states, STATES, 'root.states')
  for (const state of STATES)
    assertFields(source.states[state], state === 'focus-visible' ? [...STATE_FIELDS, 'ringColor'] : STATE_FIELDS, `states.${state}`)

  assertFields(source.host, ['$description', 'hover', 'pressed'], 'root.host')
  assertFallbacks(source.fallbacks)
  /* variants 是有序名单，matrix 是每形态 × 每状态的颜色三通道。 */
  assertExactKeys(source.matrix, VARIANTS, 'root.matrix')
  for (const variant of VARIANTS) {
    assertExactKeys(source.matrix[variant], STATES, `matrix.${variant}`)
    for (const state of STATES)
      assertFields(source.matrix[variant][state], COLOR_FIELDS, `matrix.${variant}.${state}`)
    if (!HOST_LADDER_VARIANTS.includes(variant))
      continue
    /* 承载面缺省与 host 块同源：两处写得不一样，容器下发的阶梯就和画布缺省对不上。 */
    for (const state of ['hover', 'pressed']) {
      const expected = `var(--xh-action-host-bg-${state}, ${source.host[state]})`
      if (!source.matrix[variant][state].backgroundColor.includes(expected))
        throw new Error(`[action-control-recipe] matrix.${variant}.${state}.backgroundColor 必须包含 ${expected}`)
    }
  }
  /* 颜色通道的回落边只连缺省同值的两态：皮肤没写时两态本就一样，写了父态才由子态沿用；
     缺省不同的两态连起来，皮肤一写父态就把子态的缺省差异抹掉了 */
  for (const field of COLOR_FIELDS) {
    for (const [child, parent] of Object.entries(source.fallbacks[field] ?? {})) {
      for (const variant of VARIANTS) {
        if (source.matrix[variant][child][field] !== source.matrix[variant][parent][field])
          throw new Error(`[action-control-recipe] fallbacks.${field}.${child} → ${parent}：matrix.${variant} 里两态的缺省不同`)
      }
    }
  }
  assertExactKeys(source.darkBrandSolid, ['$description', 'backgroundColor', 'color'], 'root.darkBrandSolid')
  assertString(source.darkBrandSolid.$description, 'root.darkBrandSolid.$description')
  assertFields(source.darkBrandSolid.backgroundColor, ['rest', 'hover', 'pressed'], 'root.darkBrandSolid.backgroundColor')
  assertString(source.darkBrandSolid.color, 'root.darkBrandSolid.color')

  assertExactKeys(source.forcedColors, STATES, 'root.forcedColors')
  for (const state of STATES)
    assertFields(source.forcedColors[state], FORCED_FIELDS, `forcedColors.${state}`)

  assertFields(source.coarsePointer, ['minimumTarget'], 'root.coarsePointer')
  const minimumTarget = /^(\d+(?:\.\d+)?)px$/.exec(source.coarsePointer.minimumTarget)
  if (!minimumTarget || Number(minimumTarget[1]) < 44)
    throw new Error('[action-control-recipe] coarsePointer.minimumTarget 必须是至少 44px 的静态命中区')
  assertExactKeys(source.motion, ['$description', 'duration', 'easing', 'pressDuration', 'pressEasing', 'releaseDuration', 'releaseEasing'], 'root.motion')
  for (const field of ['$description', 'duration', 'easing', 'pressDuration', 'pressEasing', 'releaseDuration', 'releaseEasing'])
    assertString(source.motion[field], `root.motion.${field}`)
  assertExactKeys(source.compact, ['strategy', 'tokens'], 'root.compact')
  if (source.compact.strategy !== 'semantic-token-remap')
    throw new Error('[action-control-recipe] compact.strategy 必须为 semantic-token-remap')
  if (!Array.isArray(source.compact.tokens) || source.compact.tokens.length === 0 || new Set(source.compact.tokens).size !== source.compact.tokens.length)
    throw new Error('[action-control-recipe] compact.tokens 必须是非空、无重复的令牌列表')
  source.compact.tokens.forEach((token, index) => {
    if (typeof token !== 'string' || !/^--xh-[a-z0-9-]+$/.test(token))
      throw new Error(`[action-control-recipe] compact.tokens[${index}] 不是合法令牌名`)
  })
  assertFields(source.direction, ['axis', 'flow'], 'root.direction')
  if (source.direction.axis !== 'logical' || source.direction.flow !== 'row')
    throw new Error('[action-control-recipe] direction 只能声明 logical/row；物理方向不属于 Action Control')
}

/**
 * 回落链：通道 → { 子态: 父态 }。皮肤没给子态的槽时先读父态的槽，链上都没写才落子态自己的配方缺省。
 * 只能是有向无环的；rest 是链的终点，不往别处回落。
 */
function assertFallbacks(value) {
  assertRecord(value, 'root.fallbacks')
  assertString(value.$description, 'root.fallbacks.$description')
  for (const [field, chain] of Object.entries(value)) {
    if (field === '$description')
      continue
    if (!STATE_SLOT[field])
      throw new Error(`[action-control-recipe] fallbacks.${field} 不是状态通道`)
    assertRecord(chain, `fallbacks.${field}`)
    for (const [child, parent] of Object.entries(chain)) {
      if (!STATES.includes(child) || child === 'rest')
        throw new Error(`[action-control-recipe] fallbacks.${field}.${child} 不是可回落的状态`)
      if (!STATES.includes(parent))
        throw new Error(`[action-control-recipe] fallbacks.${field}.${child} 的父态 ${parent} 不是已登记的状态`)
      const seen = new Set([child])
      for (let at = parent; at; at = chain[at]) {
        if (seen.has(at))
          throw new Error(`[action-control-recipe] fallbacks.${field} 从 ${child} 起成环`)
        seen.add(at)
      }
    }
  }
}

/** 这一态读槽的顺序：自己，再沿回落链往上。 */
function fallbackPath(source, state, field) {
  const chain = source.fallbacks[field] ?? {}
  const path = [state]
  for (let at = chain[state]; at; at = chain[at])
    path.push(at)
  return path
}

/* 颜色通道的公开桥接槽名不变（--xh-action-bg-hover 等），缺省改指形态矩阵的私有槽。 */
function stateValue(source, state, field) {
  const slot = STATE_SLOT[field]
  const fallback = COLOR_FIELDS.includes(field) ? `var(--xh-_action-variant-${slot}-${state})` : source.states[state][field]
  return fallbackPath(source, state, field).reduceRight((inner, at) => `var(--xh-action-${slot}-${at}, ${inner})`, fallback)
}

function variantDeclarations(source, variant) {
  const lines = []
  for (const state of STATES) {
    for (const field of COLOR_FIELDS)
      lines.push(`    --xh-_action-variant-${STATE_SLOT[field]}-${state}: ${source.matrix[variant][state][field]};`)
  }
  return lines.join('\n')
}

function darkBrandSolidDeclarations(source) {
  const { backgroundColor, color } = source.darkBrandSolid
  return [
    ...DARK_SOLID_STATES.map(state =>
      `    --xh-_action-variant-bg-${state}: ${backgroundColor[state] ?? backgroundColor.rest};`,
    ),
    ...DARK_SOLID_STATES.map(state => `    --xh-_action-variant-fg-${state}: ${color};`),
  ].join('\n')
}

function stateDeclarations(source, state, focus = false) {
  const value = source.states[state]
  // 默认值相同不代表状态槽可以省略：组件可能只覆盖 hover/focus/loading 某一档。
  // 每个状态都完整发出桥接声明，保证 recipe JSON 中登记的状态槽全部真实可消费。
  const lines = [...COLOR_FIELDS, ...STATE_FIELDS].map((field) => {
    const property = field === 'highlight' ? '--xh-_action-current-highlight' : CSS_PROPERTY[field]
    return `    ${property}: ${stateValue(source, state, field)};`
  })
  if (focus)
    lines.push(`    --xh-_ring-color: var(--xh-action-ring-color-focus-visible, ${value.ringColor});`)
  return lines.join('\n')
}

function forcedDeclarations(source, state, extra = []) {
  const value = source.forcedColors[state]
  const base = source.forcedColors.rest
  const fields = state === 'rest'
    ? ['backgroundColor', 'color', 'borderColor']
    : ['backgroundColor', 'color', 'borderColor'].filter(field => value[field] !== base[field])
  return [
    ...fields.map(field => `      ${CSS_PROPERTY[field]}: ${value[field]};`),
    ...(state === 'rest' ? ['      background-image: none;', '      box-shadow: none;', '      opacity: 1;'] : []),
    ...extra,
  ].join('\n')
}

function profileSelector(profiles) {
  return profiles.length === 1
    ? `[data-xh-action-control][data-xh-action-profile='${profiles[0]}']`
    : `[data-xh-action-control]:is(${profiles.map(profile => `[data-xh-action-profile='${profile}']`).join(', ')})`
}

export function compileActionControlRecipe(source) {
  assertActionControlRecipe(source)
  const selectors = new Set()
  const chunks = []
  const rule = (selector, body, context = 'root', target = chunks, indent = '  ') => {
    for (const branch of splitSelectorList(selector)) {
      const key = `${context}\n${branch}`
      if (selectors.has(key))
        throw new Error(`[action-control-recipe] 生成了重复选择器：${branch} (${context})`)
      selectors.add(key)
    }
    target.push(`${indent}${selector} {\n${body}\n${indent}}`)
  }
  const layoutOf = profile => source.profiles[profile].layout
  /**
   * 家族的过渡清单。box-shadow 不进：实心面聚焦时的底色间隔线画在投影上，与环一起即时出现、即时撤下；
   * 家族各档的投影槽缺省都是 none，换面不靠投影。
   * visibility 只放进「收起」那几档（hidden = true）：过渡取的是变化后那一档的清单，收起时一端是 visible，
   * 整段都可见、淡完才藏；露出那一档不带它，当场可见、可聚焦，淡入照走 opacity
   */
  const transitionDeclaration = (hidden, indent = '    ') => [
    `${indent}transition:`,
    `${indent}  background-color ${source.motion.duration} ${source.motion.easing},`,
    `${indent}  border-color ${source.motion.duration} ${source.motion.easing},`,
    `${indent}  color ${source.motion.duration} ${source.motion.easing},`,
    `${indent}  opacity ${source.motion.duration} ${source.motion.easing},`,
    ...(hidden ? [`${indent}  visibility ${source.motion.duration} ${source.motion.easing},`] : []),
    `${indent}  text-decoration-color ${source.motion.duration} ${source.motion.easing},`,
    `${indent}  scale ${source.motion.releaseDuration} ${source.motion.releaseEasing};`,
  ].join('\n')

  /* 无 data-xh-action-variant 时等价 defaultVariant：矩阵私有槽先在根规则落默认形态。 */
  rule('[data-xh-action-control]', [
    `    --xh-_action-current-highlight: ${stateValue(source, 'rest', 'highlight')};`,
    variantDeclarations(source, source.defaultVariant),
    '',
    '    position: relative;',
    '    display: inline-flex;',
    `    flex-direction: ${source.direction.flow};`,
    '    align-items: center;',
    '    justify-content: center;',
    '    gap: var(--xh-action-gap, var(--xh-_action-profile-gap));',
    '    block-size: var(--xh-action-visual-size, var(--xh-_action-profile-visual-size));',
    '    min-inline-size: var(--xh-action-min-inline-size, var(--xh-_action-profile-visual-size));',
    '    padding-inline: var(--xh-action-padding-inline, var(--xh-_action-profile-padding-inline));',
    `    border: var(--xh-stroke-thin) solid ${stateValue(source, 'rest', 'borderColor')};`,
    '    border-radius: var(--xh-action-radius, var(--xh-_action-profile-radius));',
    `    background-color: ${stateValue(source, 'rest', 'backgroundColor')};`,
    '    background-image: linear-gradient(',
    '      to bottom,',
    '      var(--xh-_action-current-highlight) 0 var(--xh-stroke-thin),',
    '      transparent var(--xh-stroke-thin)',
    '    );',
    `    color: ${stateValue(source, 'rest', 'color')};`,
    `    box-shadow: ${stateValue(source, 'rest', 'shadow')};`,
    '    font-size: var(--xh-action-font-size, var(--xh-_action-profile-font-size));',
    '    line-height: var(--xh-leading-none);',
    '    white-space: nowrap;',
    `    cursor: ${stateValue(source, 'rest', 'cursor')};`,
    `    opacity: ${stateValue(source, 'rest', 'opacity')};`,
    '    user-select: none;',
    transitionDeclaration(false),
  ].join('\n'))

  /* 内容放不下时（窄格子里的长文字钮）从起始边排起、只在末端被裁：居中会让溢出往两边同时冒，
     开头那截被裁掉，读不出是什么。放得下时 safe center 与 center 一样居中。
     safe 对齐高于浏览器地板（Chrome 115 / Safari 17.6），够不着的引擎整块落空、照旧居中 */
  const safeAlign = []
  rule('[data-xh-action-control]', '      justify-content: safe center;', 'supports-safe-align', safeAlign, '    ')
  chunks.push(`  @supports (justify-content: safe center) {\n${safeAlign.join('\n')}\n  }`)

  /* 形态由元素自身的 data-xh-action-variant 选择；每条都发，默认形态也有可读的落点。 */
  /* Button 才开放的两档（设计真源 §5.2）：dashed 与 outline 同一套面，只把描边改成虚线；
     link 不铺面，悬停与按下在换一档字色之外加下划线，禁用与在途不画 */
  for (const variant of VARIANTS)
    rule(`[data-xh-action-control][data-xh-action-variant='${variant}']`, variantDeclarations(source, variant) + (variant === 'dashed' ? '\n    border-style: dashed;' : '') + (variant === 'link' ? LINK_REST : ''))

  /* 深色主题下无 tone 或 tone=brand 的实心面固定用深品牌面与浅字；focus-visible / loading 与 rest 同面。 */
  rule(
    ':is([data-theme=\'dark\'] *, [data-theme=\'dark\'])[data-xh-action-control][data-xh-action-variant=\'solid\']:is(:not([data-tone]), [data-tone=\'brand\'])',
    darkBrandSolidDeclarations(source),
  )

  /* 实心面是一块彩色面（连接层打 data-xh-ink-surface）：底色交给面内内容的墨色域。
     悬停、按下与在途不翻极性，按静息面取；禁用换成中性面，墨色跟着换。中性面是墨色淡底，
     相对颜色语法选墨只看分量、不看透明度，所以取它叠在缺省面上的不透明档 */
  rule('[data-xh-action-control][data-xh-ink-surface]', `    --xh-ink-surface: ${stateValue(source, 'rest', 'backgroundColor')};`)
  rule('[data-xh-action-control][data-xh-ink-surface][data-disabled]', '    --xh-ink-surface: var(--xh-action-bg-disabled, var(--xh-bg-subtle-opaque));')
  /* 实心面上环内侧衬一道底色间隔线（设计真源 §7.2 第 5 条）：环画在盒内，内侧紧挨着同色的实心面，
     单靠一道环读不出来。线画在聚焦档的投影上（inset，从边框以内铺起，扣掉一道边框宽才落在环的正内侧；
     皮肤把边框改成 0 时同时写 --xh-_ring-border: 0px）；
     禁用档的面换成中性淡底，不衬 */
  rule('[data-xh-action-control][data-xh-ink-surface]:not([data-disabled])', '    --xh-_ring-gap: var(--xh-ring-gap);')

  /* text 是尺寸基线；icon 共用其光学档，field/floating 只覆写真正不同的通道。 */
  for (const size of SIZES) {
    const value = source.profiles.text.sizes[size]
    rule(`[data-xh-action-control][data-xh-action-size='${size}']`, SIZE_FIELDS.map(field =>
      `    --xh-_action-profile-${field.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`)}: ${value[field]};`,
    ).join('\n'))
  }

  for (const profile of PROFILES) {
    const value = source.profiles[profile]
    const commonFields = SIZE_FIELDS.filter(field =>
      SIZES.every(size => value.sizes[size][field] === value.sizes[SIZES[0]][field]),
    )
    rule(`[data-xh-action-control][data-xh-action-profile='${profile}']`, [
      `    --xh-_action-profile-radius: ${value.layout.radius};`,
      ...commonFields.map(field =>
        `    --xh-_action-profile-${field.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`)}: ${value.sizes.xs[field]};`,
      ),
      ...(value.layout.faceInset === '0' ? [] : [`    --xh-_action-profile-face-inset: ${value.layout.faceInset};`]),
      ...(value.layout.square
        ? ['    flex: none;', '    inline-size: var(--xh-action-visual-size, var(--xh-_action-profile-visual-size));']
        : []),
      /* 面比视觉盒内收一圈：视觉盒（也就是命中盒）不动，四周留出内收量的内衬，面只铺到内容盒。
         字段里的内嵌钮上下各离盒沿一个环宽，面若铺满就顶在字段的聚焦环上；内收之后环内再空出一个环宽。
         这一档不画描边，描边宽度清零：内收量只由内衬定，不随各皮肤有没有把描边清零而差一个像素。
         外圆角相应加一圈，面的角才是登记的那一档（方面是内嵌档，与字段盒同心；圆面仍是圆）。
         组件要撤掉内收（数字字段叠放的步进钮自己定了四周内收）把 --xh-action-face-inset 置 0px。 */
      ...(value.layout.faceInset === '0'
        ? []
        : [
            '    padding: var(--xh-action-face-inset, var(--xh-_action-profile-face-inset));',
            '    border-width: 0;',
            '    border-radius: calc(var(--xh-action-radius, var(--xh-_action-profile-radius)) + var(--xh-action-face-inset, var(--xh-_action-profile-face-inset)));',
            '    background-clip: content-box;',
          ]),
      /* 铺满一行的档：宽度由容器给，高度随内容与块轴内距走，最小高度仍守视觉尺寸。 */
      ...(value.layout.fill
        ? [
            '    display: flex;',
            `    justify-content: ${value.layout.justify};`,
            '    inline-size: 100%;',
            '    block-size: auto;',
            '    min-block-size: var(--xh-action-visual-size, var(--xh-_action-profile-visual-size));',
            '    padding-block: var(--xh-action-padding-block, var(--xh-_action-profile-padding-block));',
            '    white-space: normal;',
            '    text-align: start;',
          ]
        : value.layout.justify === 'center' ? [] : [`    justify-content: ${value.layout.justify};`]),
    ].join('\n'))
    if (profile === 'text')
      continue
    for (const size of SIZES) {
      const different = SIZE_FIELDS.filter(field =>
        !commonFields.includes(field) && value.sizes[size][field] !== source.profiles.text.sizes[size][field],
      )
      if (different.length === 0)
        continue
      rule(`[data-xh-action-control][data-xh-action-profile='${profile}'][data-xh-action-size='${size}']`, different.map(field =>
        `    --xh-_action-profile-${field.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`)}: ${value.sizes[size][field]};`,
      ).join('\n'))
    }
  }

  rule('[data-xh-action-control]:focus-visible', stateDeclarations(source, 'focus-visible', true))
  rule('[data-xh-action-control]:not([data-disabled]):not([data-loading]):hover', stateDeclarations(source, 'hover'))
  /* 按下段：所有过渡通道一起收进按下时长与曲线；释放回到 rest 规则的时长。 */
  rule(`[data-xh-action-control]:not([data-disabled]):not([data-loading])${PRESSED}`, [
    stateDeclarations(source, 'pressed'),
    `    transition-duration: ${source.motion.pressDuration};`,
    `    transition-timing-function: ${source.motion.pressEasing};`,
  ].join('\n'))
  /* 只换面的档：按下不缩放，必须排在通用按压规则之后才能覆盖。 */
  const surfaceProfiles = PROFILES.filter(profile => layoutOf(profile).press === 'surface')
  if (surfaceProfiles.length > 0)
    rule(`${profileSelector(surfaceProfiles)}:not([data-disabled]):not([data-loading])${PRESSED}`, '    scale: none;')
  rule('[data-xh-action-control][data-disabled]', stateDeclarations(source, 'disabled'))
  rule('[data-xh-action-control][data-loading][aria-disabled=\'true\']', stateDeclarations(source, 'loading'))
  /* 键盘焦点还落在控件上时，悬停、按下与在途照常换面，实心面的底色间隔线不让位（设计真源 §7.2 第 5 条）：
     排在这几档之后，同特指度靠源序压过它们的投影槽，投影换成聚焦档那一支（缺省就是间隔线） */
  rule('[data-xh-action-control]:focus-visible:not([data-disabled]):is(:hover, [data-loading])', `    box-shadow: ${stateValue(source, 'focus-visible', 'shadow')};`)
  rule(`[data-xh-action-control]:focus-visible:not([data-disabled])${PRESSED}`, `    box-shadow: ${stateValue(source, 'focus-visible', 'shadow')};`)
  /* link 档的下划线排在家族按压块之后：悬停与按下在换一档字色之外显出下划线，禁用与在途不画。
     下划线静息就在（LINK_REST）、颜色透明，这里换成字色：颜色进过渡，下划线与字色一起淡入淡出 */
  rule(
    `[data-xh-action-control][data-xh-action-variant='link']:not([data-disabled]):not([data-loading]):hover,\n  [data-xh-action-control][data-xh-action-variant='link']:not([data-disabled]):not([data-loading])${PRESSED}`,
    '    text-decoration-color: currentColor;',
  )

  rule('[data-xh-action-control][data-xh-action-display=\'always\']', '    visibility: visible;')
  rule('[data-xh-action-control][data-xh-action-display=\'has-value\']:not([data-xh-action-has-value])', `    visibility: hidden;\n    opacity: 0;\n    pointer-events: none;\n${transitionDeclaration(true)}`)
  rule('[data-xh-action-control][data-xh-action-display=\'has-value\'][data-xh-action-has-value]', '    visibility: visible;')
  rule('[data-xh-action-control][data-xh-action-display=\'hover-focus\']', '    visibility: visible;')

  const fine = []
  rule('[data-xh-action-control][data-xh-action-display=\'hover-focus\']', `      visibility: hidden;\n      opacity: 0;\n      pointer-events: none;\n${transitionDeclaration(true, '      ')}`, 'fine', fine, '    ')
  rule(
    ':where([data-xh-action-owner]:hover, [data-xh-action-owner]:focus-within) [data-xh-action-control][data-xh-action-display=\'hover-focus\'],\n    [data-xh-action-control][data-xh-action-display=\'hover-focus\']:focus-visible',
    `      visibility: visible;\n      opacity: 1;\n      pointer-events: auto;\n${transitionDeclaration(false, '      ')}`,
    'fine',
    fine,
    '    ',
  )
  /* 字段里的清空钮（设计真源 §8.3）：有值还不够，指针落在宿主盒上、或盒里有焦点时才显出；
     触屏没有悬停，有值即常显（落在这条媒体查询之外）。仍用 visibility 收起，盒里给它留的那一格不跳 */
  rule('[data-xh-action-control][data-xh-action-display=\'has-value\'][data-xh-action-has-value]', `      visibility: hidden;\n      opacity: 0;\n      pointer-events: none;\n${transitionDeclaration(true, '      ')}`, 'fine', fine, '    ')
  rule(
    ':where([data-xh-action-owner]:hover, [data-xh-action-owner]:focus-within) [data-xh-action-control][data-xh-action-display=\'has-value\'][data-xh-action-has-value],\n    [data-xh-action-control][data-xh-action-display=\'has-value\'][data-xh-action-has-value]:focus-visible',
    `      visibility: visible;\n      opacity: 1;\n      pointer-events: auto;\n${transitionDeclaration(false, '      ')}`,
    'fine',
    fine,
    '    ',
  )
  chunks.push(`  @media (hover: hover) and (pointer: fine) {\n${fine.join('\n\n')}\n  }`)

  /* 非正方档只扩块轴命中区，正方档扩双轴。
     选择器整个由 :where() 包住，热区规则落到 (0,0,1)：皮肤对同一伪元素的覆盖（排序把手、评分星、
     单选条目这些拿 ::after 画字形的部件要把热区钉回原位）从此只靠特指度就赢，不再依赖源序——
     消费方产物里家族被重复内联、副本排在皮肤之后时，同为 (0,2,1) 的覆盖会被反超。 */
  const coarse = []
  rule(`:where(${profileSelector(PROFILES.filter(profile => !layoutOf(profile).square))})::after`, [
    '      content: \'\';',
    '      position: absolute;',
    '      inset-block-start: 50%;',
    '      inset-inline-start: 50%;',
    `      min-block-size: ${source.coarsePointer.minimumTarget};`,
    '      inline-size: 100%;',
    '      block-size: 100%;',
    '      translate: -50% -50%;',
  ].join('\n'), 'coarse', coarse, '    ')
  rule(`:where(${profileSelector(PROFILES.filter(profile => layoutOf(profile).square))})::after`, [
    '      content: \'\';',
    '      position: absolute;',
    '      inset-block-start: 50%;',
    '      inset-inline-start: 50%;',
    `      min-inline-size: ${source.coarsePointer.minimumTarget};`,
    `      min-block-size: ${source.coarsePointer.minimumTarget};`,
    '      inline-size: 100%;',
    '      block-size: 100%;',
    '      translate: -50% -50%;',
  ].join('\n'), 'coarse', coarse, '    ')
  /* 起点是逻辑属性、平移是物理通道：rtl 下 inset-inline-start: 50% 落在右半边，再往左挪半个盒，
     热区中心偏出宿主整整一个盒宽。平移没有逻辑关键字可用，只能靠 :dir() 分流，行内分量掉头；
     inset: 0 + margin: auto 不能替代——过约束的行内轴自动外边距按规范取 0、盒贴起点，正方档在
     小于 44px 的宿主上仍偏心。皮肤把平移钉回 translate: none 的（抓手、兜底字形）特指度更高，照旧盖住这条。 */
  rule(':where([data-xh-action-control]:dir(rtl))::after', '      translate: 50% -50%;', 'coarse', coarse, '    ')
  chunks.push(`  @media (pointer: coarse) {\n${coarse.join('\n')}\n  }`)

  const forced = []
  const forcedRule = (selector, state, extra = []) => rule(
    selector,
    forcedDeclarations(source, state, extra),
    'forced-colors',
    forced,
    '    ',
  )
  forcedRule('[data-xh-action-control]', 'rest')
  forcedRule('[data-xh-action-control]:focus-visible', 'focus-visible', [`      outline-color: ${source.forcedColors['focus-visible'].outlineColor};`])
  forcedRule('[data-xh-action-control]:not([data-disabled]):not([data-loading]):hover', 'hover')
  forcedRule(`[data-xh-action-control]:not([data-disabled]):not([data-loading])${PRESSED}`, 'pressed')
  forcedRule('[data-xh-action-control][data-disabled]', 'disabled')
  forcedRule('[data-xh-action-control][data-loading][aria-disabled=\'true\']', 'loading', ['      border-style: dashed;'])
  /* 强制色把透明的下划线色也换成系统色，静息就会画出来：这一档照旧静息不画、悬停与按下才画 */
  rule('[data-xh-action-control][data-xh-action-variant=\'link\']', '      text-decoration-line: none;', 'forced-colors', forced, '    ')
  rule(
    `[data-xh-action-control][data-xh-action-variant='link']:not([data-disabled]):not([data-loading]):hover,\n    [data-xh-action-control][data-xh-action-variant='link']:not([data-disabled]):not([data-loading])${PRESSED}`,
    '      text-decoration-line: underline;',
    'forced-colors',
    forced,
    '    ',
  )
  chunks.push(`  @media (forced-colors: active) {\n${forced.join('\n\n')}\n  }`)

  return applyFileHeader(OUTPUT, `/* AUTO-GENERATED by build/action-control-recipe.mjs — do not edit. */\n@layer xihan.components {\n${chunks.join('\n\n')}\n}\n`)
}

export async function emitActionControlRecipe(options = {}) {
  const sourcePath = options.sourcePath ?? SOURCE
  const outputPath = options.outputPath ?? OUTPUT
  const source = JSON.parse(await readFile(sourcePath, 'utf8'))
  const css = compileActionControlRecipe(source)
  if (options.check) {
    const actual = await readFile(outputPath, 'utf8').catch(() => null)
    if (actual !== css)
      throw new Error(`[action-control-recipe] 生成物漂移：${outputPath}`)
  }
  else {
    await mkdir(dirname(outputPath), { recursive: true })
    await writeFile(outputPath, css, 'utf8')
  }
  return { bytes: Buffer.byteLength(css), profiles: PROFILES.length, states: STATES.length, variants: VARIANTS.length }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  emitActionControlRecipe()
    .then(result => console.log(`[action-control-recipe] ${result.profiles} profiles × ${result.states} states × ${result.variants} variants -> ${result.bytes} bytes`))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}
