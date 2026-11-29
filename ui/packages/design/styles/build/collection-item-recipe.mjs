import { Buffer } from 'node:buffer'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyFileHeader } from '../../../../tooling/file-header.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SOURCE = join(ROOT, 'recipes', 'collection-item.recipe.json')
const OUTPUT = join(ROOT, 'family', 'collection-item.css')

const SIZES = ['sm', 'md', 'lg']
const COLUMNS = ['check-lead', 'prefix', 'check', 'text', 'description', 'shortcut', 'suffix', 'indicator']
const CONTEXTS = ['overlay', 'page', 'nav']
const STATES = ['rest', 'hover', 'keyboard-highlight', 'pressed', 'open-path', 'checked', 'disabled', 'loading', 'error']
const CONTEXT_STATES = {
  overlay: ['selected', 'selected+hover', 'selected+highlight', 'selected+pressed'],
  page: ['selected', 'selected+hover', 'selected+highlight', 'selected+pressed', 'current', 'current+hover', 'current+highlight', 'current+pressed'],
  /**
   * nav（横向导航）自带一整套基础态覆盖：白底承载阶梯 + muted 静息字；current 是透明面 + 品牌深字 + medium；
   *  terminal 是不可点的当前页（Breadcrumb）。源序 rest → open-path → hover / highlight / pressed → current → current+* → terminal。
   */
  nav: ['rest', 'hover', 'keyboard-highlight', 'pressed', 'open-path', 'current', 'current+hover', 'current+highlight', 'current+pressed', 'terminal'],
}
const SIZE_FIELDS = ['blockPadding', 'inlinePadding', 'gap', 'fontSize', 'captionSize', 'glyphSize']
const STATE_FIELDS = ['backgroundColor', 'color', 'descriptionColor', 'indicatorColor', 'outlineColor', 'fontWeight', 'cursor', 'opacity']
const FORCED_FIELDS = ['backgroundColor', 'color', 'outlineColor', 'markerColor']
const STATE_SLOT = {
  backgroundColor: 'bg',
  color: 'fg',
  descriptionColor: 'description-fg',
  indicatorColor: 'indicator-fg',
  outlineColor: 'outline',
  fontWeight: 'font-weight',
  cursor: 'cursor',
  opacity: 'opacity',
  markerColor: 'indicator-fg',
}
/** 勾选框的两个落点，各自一条列：只在这一行真有勾选框时才进列模板（见 columnTemplate）。 */
const CHECK_SLOTS = ['check-lead', 'check']
const MARKER_GLYPHS = ['trailing', 'leading', 'none']
const MARKER_CURRENTS = ['none', 'bar']
/**
 * 上下文态的主体：selected 读 aria 事实，行不是 ARIA 主体时（Tree / TreeSelect 的 branch-control，aria-selected 在
 *  branch 上）读连接层同步下来的 data-selected；current 读状态词汇表里的 data-current。:is 取最高特指度，仍是 (0,1,0)。
 */
const SUBJECT = { selected: ':is([aria-selected=\'true\'], [data-selected])', current: '[data-current]' }
/**
 * nav 的不可点当前页：连接层显式投影 data-xh-collection-terminal（不从 aria-current / href 推断——它同时带
 *  aria-disabled，靠 (0,4,0) 压过家族禁用面），不带 GUARD 也不叠 hover / pressed。
 */
const TERMINAL = '[data-current][data-xh-collection-terminal]'
/** 交互守卫：aria-disabled 与 data-disabled 同为禁用事实（分支行只带后者）；busy / error 行的换面由组件皮肤自行接回。 */
const GUARD = ':not([aria-disabled=\'true\'], [data-disabled], [aria-busy=\'true\'], [data-error])'
/** 按压面：指针按住是 :active，Space / Enter 与触屏按住由 Headless 投影 data-pressed，同一档。 */
const PRESSED = ':is(:active, [data-pressed])'
/** 叠加态的后缀：hover / highlight / pressed 与基础态使用同一组选择器。 */
const OVERLAY_SUFFIX = {
  hover: ':hover',
  highlight: ':is(:focus-visible, [data-highlighted])',
  pressed: PRESSED,
}
/**
 * 语气段：条目自身动作的性质（删除 danger / 停用 warning），不表达选中、当前与校验。
 * 只有这四态，其余态不接语气——checked / loading / error 归组件事实，disabled 由 GUARD 直接挡在门外。
 */
const TONE_STATES = ['rest', 'hover', 'keyboard-highlight', 'pressed']
/** 语气只动面与字：说明行保持 muted、指示器保持品牌色，字重与缩进不随语气变。 */
const TONE_FIELDS = ['backgroundColor', 'color']
/**
 * 语气的主体：nav 语境不接语气（那里的条目表达位置而非动作），neutral 由连接层负责不投影。
 * 基底 (0,4,0) 与 selected / current 同级、叠加态 (0,5,0) 与它们的叠加态同级，
 * 两边同级时靠源序分胜负——语气段排在上下文段之前，选中与当前因此恒压过语气。
 */
const TONE_SUBJECT = '[data-tone]:not([data-xh-collection-context=\'nav\'])'
/** 语气段的后缀：与基础态同一组选择器，只多一段语气主体。 */
const TONE_SUFFIX = {
  'rest': '',
  'hover': ':hover',
  'keyboard-highlight': ':is(:focus-visible, [data-highlighted])',
  'pressed': PRESSED,
}
/** nav 覆盖基础态时的后缀：与基础态规则同一组选择器，只多一段 context，特指度各高一级。 */
/** 嵌套条目复位块的占位：整份产物拼完后换成家族读到的每一支公开槽（分隔线的槽读在分隔线上，不在条目上，不复位）。 */
const NESTED_RESET = '    /* nested-reset */'

function nestedReset(output) {
  const slots = [...new Set([...output.matchAll(/var\((--xh-collection-[a-z0-9-]+)/g)].map(match => match[1]))]
    .filter(slot => !slot.startsWith('--xh-collection-separator-'))
    .sort()
  if (slots.length === 0)
    fail('嵌套条目复位块找不到任何公开槽')
  return output.replace(NESTED_RESET, slots.map(slot => `    ${slot}: initial;`).join('\n'))
}

const BASE_SUFFIX = {
  'rest': '',
  'hover': `${GUARD}:hover`,
  'keyboard-highlight': `${GUARD}:is(:focus-visible, [data-highlighted])`,
  'pressed': `${GUARD}${PRESSED}`,
  'open-path': '[data-in-path]',
}

const stateName = state => state.replace('+', '-')

function fail(message) {
  throw new Error(`[collection-item-recipe] ${message}`)
}

function assertRecord(value, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    fail(`${path} 必须是对象`)
}

function assertExactKeys(value, expected, path) {
  assertRecord(value, path)
  const actual = Object.keys(value).sort()
  const wanted = [...expected].sort()
  if (actual.join(',') === wanted.join(','))
    return
  const unknown = actual.filter(name => !wanted.includes(name))
  const missing = wanted.filter(name => !actual.includes(name))
  fail(
    `${path} 键集合不完整`
    + `${unknown.length ? `；未知：${unknown.join(', ')}` : ''}`
    + `${missing.length ? `；缺少：${missing.join(', ')}` : ''}`,
  )
}

function assertString(value, path) {
  if (typeof value !== 'string' || value.trim().length === 0)
    fail(`${path} 必须是非空字符串`)
}

function assertList(value, expected, path) {
  if (!Array.isArray(value))
    fail(`${path} 必须是数组`)
  value.forEach((entry, index) => assertString(entry, `${path}[${index}]`))
  if (new Set(value).size !== value.length)
    fail(`${path} 不能重复`)
  if (value.join(',') !== expected.join(','))
    fail(`${path} 必须严格为 ${expected.join(', ')}`)
}

function assertFields(value, fields, path) {
  assertExactKeys(value, fields, path)
  for (const field of fields)
    assertString(value[field], `${path}.${field}`)
}

function assertOneOf(value, allowed, path) {
  if (!allowed.includes(value))
    fail(`${path} 必须是 ${allowed.join(' | ')} 之一`)
}

export function assertCollectionItemRecipe(source) {
  assertExactKeys(source, [
    '$description',
    'version',
    'sizes',
    'columns',
    'contexts',
    'states',
    'contextStates',
    'toneStates',
    'markers',
    'sizeValues',
    'stateValues',
    'contextValues',
    'toneValues',
    'fallbacks',
    'separator',
    'motion',
    'direction',
    'forcedColors',
    'forcedContextColors',
  ], 'root')
  assertString(source.$description, 'root.$description')
  if (source.version !== 3)
    fail('root.version 必须为 3')
  assertList(source.sizes, SIZES, 'root.sizes')
  assertList(source.columns, COLUMNS, 'root.columns')
  assertList(source.contexts, CONTEXTS, 'root.contexts')
  assertList(source.states, STATES, 'root.states')

  assertExactKeys(source.contextStates, CONTEXTS, 'root.contextStates')
  for (const context of CONTEXTS) {
    assertList(source.contextStates[context], CONTEXT_STATES[context], `contextStates.${context}`)
    for (const state of source.contextStates[context]) {
      // 基础态名与 terminal 只允许 nav 覆盖；overlay / page 只有 selected / current 及其叠加态
      if (context !== 'nav' && (STATES.includes(state) || state === 'terminal'))
        fail(`contextStates.${context} 不允许覆盖基础态 ${state}（只有 nav 语境自带基础态与 terminal）`)
    }
  }

  assertExactKeys(source.markers, ['$description', ...CONTEXTS, 'bar'], 'root.markers')
  assertString(source.markers.$description, 'markers.$description')
  for (const context of CONTEXTS) {
    assertFields(source.markers[context], ['glyph', 'current'], `markers.${context}`)
    assertOneOf(source.markers[context].glyph, MARKER_GLYPHS, `markers.${context}.glyph`)
    assertOneOf(source.markers[context].current, MARKER_CURRENTS, `markers.${context}.current`)
  }
  assertFields(source.markers.bar, ['thickness', 'blockInset', 'radius'], 'markers.bar')

  assertExactKeys(source.sizeValues, SIZES, 'root.sizeValues')
  for (const size of SIZES)
    assertFields(source.sizeValues[size], SIZE_FIELDS, `sizeValues.${size}`)

  assertExactKeys(source.stateValues, STATES, 'root.stateValues')
  for (const state of STATES)
    assertFields(source.stateValues[state], STATE_FIELDS, `stateValues.${state}`)

  assertExactKeys(source.contextValues, CONTEXTS, 'root.contextValues')
  for (const context of CONTEXTS) {
    assertExactKeys(source.contextValues[context], CONTEXT_STATES[context], `contextValues.${context}`)
    for (const state of CONTEXT_STATES[context])
      assertFields(source.contextValues[context][state], STATE_FIELDS, `contextValues.${context}.${state}`)
  }

  assertList(source.toneStates, TONE_STATES, 'root.toneStates')
  assertExactKeys(source.toneValues, ['$description', ...TONE_STATES], 'root.toneValues')
  assertString(source.toneValues.$description, 'toneValues.$description')
  for (const state of TONE_STATES)
    assertFields(source.toneValues[state], TONE_FIELDS, `toneValues.${state}`)

  assertFallbacks(source.fallbacks)

  assertFields(source.separator, ['thickness', 'blockMargin', 'inlineMargin', 'radius', 'color'], 'root.separator')
  if (source.separator.blockMargin.startsWith('-') || source.separator.inlineMargin.startsWith('-'))
    fail('separator margin 不允许使用负值')
  assertFields(source.motion, ['$description', 'duration', 'easing', 'pressDuration', 'pressEasing'], 'root.motion')
  assertExactKeys(source.direction, ['axis', 'flow'], 'root.direction')
  if (source.direction.axis !== 'logical' || source.direction.flow !== 'row')
    fail('root.direction 必须使用 logical row')

  assertExactKeys(source.forcedColors, STATES, 'root.forcedColors')
  for (const state of STATES)
    assertFields(source.forcedColors[state], FORCED_FIELDS, `forcedColors.${state}`)

  assertExactKeys(source.forcedContextColors, CONTEXTS, 'root.forcedContextColors')
  for (const context of CONTEXTS) {
    assertExactKeys(source.forcedContextColors[context], CONTEXT_STATES[context], `forcedContextColors.${context}`)
    for (const state of CONTEXT_STATES[context])
      assertFields(source.forcedContextColors[context][state], FORCED_FIELDS, `forcedContextColors.${context}.${state}`)
  }
}

/** 回落链能登记的状态：基础态与各语境的上下文态（叠加态写成 selected+hover，与 contextStates 同名）。 */
const FALLBACK_STATES = [...new Set([...STATES, ...Object.values(CONTEXT_STATES).flat()])]

/**
 * 回落链：通道 → { 子态: 父态 }。皮肤没给子态的槽时先读父态的槽，链上都没写才落子态自己的缺省（按语境）。
 * 只能是有向无环的；rest 是链的终点。checked 只有 indicator-fg 一支被读，不进链。
 */
function assertFallbacks(value) {
  assertRecord(value, 'root.fallbacks')
  assertString(value.$description, 'fallbacks.$description')
  for (const [field, chain] of Object.entries(value)) {
    if (field === '$description')
      continue
    if (!STATE_FIELDS.includes(field))
      fail(`fallbacks.${field} 不是状态通道`)
    assertRecord(chain, `fallbacks.${field}`)
    for (const [child, parent] of Object.entries(chain)) {
      if (!FALLBACK_STATES.includes(child) || child === 'rest' || child === 'checked')
        fail(`fallbacks.${field}.${child} 不是可回落的状态`)
      if (!FALLBACK_STATES.includes(parent) || parent === 'checked')
        fail(`fallbacks.${field}.${child} 的父态 ${parent} 不是可回落到的状态`)
      const seen = new Set([child])
      for (let at = parent; at; at = chain[at]) {
        if (seen.has(at))
          fail(`fallbacks.${field} 从 ${child} 起成环`)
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

function stateVarsFrom(source, values, state, indent) {
  return STATE_FIELDS
    .map((field) => {
      const slot = STATE_SLOT[field]
      const value = fallbackPath(source, state, field)
        .reduceRight((inner, at) => `var(--xh-collection-${slot}-${stateName(at)}, ${inner})`, values[field])
      return `${indent}--xh-_collection-${slot}: ${value};`
    })
    .join('\n')
}

function stateVars(source, state, indent = '    ') {
  return stateVarsFrom(source, source.stateValues[state], state, indent)
}

function contextStateVars(source, context, state, indent = '    ') {
  return stateVarsFrom(source, source.contextValues[context][state], state, indent)
}

/**
 * 语气段的取值：直接落私有槽，不经 --xh-collection-<slot>-<state> 那一组公开入口。
 * 那一组是各皮肤写自己中性缺省的地方（皮肤无条件声明它），语气若从那里走会被恒等覆盖成中性。
 * 需要改语气取色的使用者重绑 --xh-tone-* 桥即可，那本来就是全库的语气retarget 面。
 */
function toneStateVars(source, state, indent = '    ') {
  return TONE_FIELDS
    .map(field => `${indent}--xh-_collection-${STATE_SLOT[field]}: ${source.toneValues[state][field]};`)
    .join('\n')
}

function toneSelector(state) {
  return `[data-xh-collection-item]${TONE_SUBJECT}${GUARD}${TONE_SUFFIX[state]}`
}

function toneRules(source, render) {
  return TONE_STATES.map(state => render(state)).join('\n\n')
}

function forcedVarsFrom(values, indent) {
  return FORCED_FIELDS
    .map(field => `${indent}--xh-_collection-${STATE_SLOT[field]}: ${values[field]};`)
    .join('\n')
}

function forcedStateVars(source, state, indent = '      ') {
  return forcedVarsFrom(source.forcedColors[state], indent)
}

function forcedContextVars(source, context, state, indent = '      ') {
  return forcedVarsFrom(source.forcedContextColors[context][state], indent)
}

function sizeVars(source, size) {
  const value = source.sizeValues[size]
  return [
    `    --xh-_collection-block-padding: ${value.blockPadding};`,
    `    --xh-_collection-inline-padding: ${value.inlinePadding};`,
    `    --xh-_collection-gap: ${value.gap};`,
    `    --xh-_collection-font-size: ${value.fontSize};`,
    // 说明与快捷键：控件内次级文字档，比同档主文字低一级（sm / md / lg = 12 / 13 / 14）
    `    --xh-_collection-caption-size: ${value.captionSize};`,
    `    --xh-_collection-glyph-size: ${value.glyphSize};`,
  ].join('\n')
}

/**
 * 上下文态选择器：selected / current 基底 (0,4,0)，叠加 hover / highlight / pressed 各升一级并保持基础态的源序；
 *  nav 覆盖的基础态与对应基础态同形只多一段 context（rest (0,2,0) → open-path (0,3,0) → hover / highlight / pressed (0,4,0)），
 *  terminal (0,4,0) 高于 [aria-disabled='true'] 的禁用面 (0,2,0)。
 */
function contextSelector(context, state) {
  const item = `[data-xh-collection-item][data-xh-collection-context='${context}']`
  if (STATES.includes(state))
    return `${item}${BASE_SUFFIX[state]}`
  if (state === 'terminal')
    return `${item}${TERMINAL}`
  const [subject, overlay] = state.split('+')
  const base = `${item}${SUBJECT[subject]}${GUARD}`
  return overlay ? `${base}${OVERLAY_SUFFIX[overlay]}` : base
}

/**
 * 按下态（基础 pressed 与 nav 覆盖的 pressed）都带按下时长与曲线，与基础按下块同形；
 *  terminal 把光标直接写回：基础块的 cursor 只有 (0,1,0)，压不过 pointer.css 给 [aria-disabled='true'] 的
 *  not-allowed (0,3,0)，而不可点的当前页同时带 aria-disabled——它是位置不是禁用，光标要落 terminal 那一档。
 */
function stateExtras(source, state, indent) {
  if (state === 'pressed')
    return `\n\n${indent}transition-duration: ${source.motion.pressDuration};\n${indent}transition-timing-function: ${source.motion.pressEasing};`
  if (state === 'terminal')
    return `\n\n${indent}cursor: var(--xh-_collection-cursor);`
  return ''
}

/**
 * 一行的列模板，逐条列各占一行、带六格缩进，直接嵌进声明里。
 * check 指明这一行的勾选框落在哪条列（没有勾选框时不给，两条勾选框列都不进模板）；
 * leadingIndicator 把对号列从行尾挪到行首。
 */
function columnTemplate({ check = null, leadingIndicator = false } = {}) {
  return [
    leadingIndicator && '[indicator] max-content',
    check === 'check-lead' && '[check-lead] max-content',
    '[prefix] max-content',
    check === 'check' && '[check] max-content',
    '[text] minmax(0, 1fr)',
    '[shortcut] max-content',
    '[suffix] max-content',
    !leadingIndicator && '[indicator] max-content',
  ].filter(Boolean).map(track => `      ${track}`).join('\n')
}

/**
 * page 上下文的标记落位：对号按 markers.page.glyph 排在行尾（trailing，与 overlay 同列）或行首（leading）；
 * 当前项的起始侧指示条按 markers.page.current 开关（none 即只由行面与字色表达）。
 */
function pageMarkerRules(page) {
  const leading = page.glyph === 'leading'
  const head = `  /* page 上下文：对号${leading ? '是前导标记，排在行首' : '与 overlay 同在行尾的 indicator 列'}（${page.glyph}）；当前项的起始侧指示条按配方开关（${page.current}），none 即只由行面与字色表达。 */
  [data-xh-collection-item][data-xh-collection-context='page'] {
    position: relative;`
  if (!leading)
    return `${head}\n  }\n`
  return `${head}
    grid-template-columns:
${columnTemplate({ leadingIndicator: true })};
  }

${CHECK_SLOTS.map(check => `  [data-xh-collection-item][data-xh-collection-context='page']:has(> [data-xh-collection-slot='${check}']) {
    grid-template-columns:
${columnTemplate({ check, leadingIndicator: true })};
  }`).join('\n\n')}

  [data-xh-collection-item][data-xh-collection-context='page'] [data-xh-collection-slot='indicator'] {
    margin-inline-start: 0;
    margin-inline-end: var(--xh-collection-gap, var(--xh-_collection-gap));
  }
`
}

function contextRules(source, render) {
  return CONTEXTS.flatMap(context => CONTEXT_STATES[context].map(state => render(context, state))).join('\n\n')
}

export function compileCollectionItemRecipe(source) {
  assertCollectionItemRecipe(source)
  const rest = stateVars(source, 'rest')
  const { markers } = source
  const output = nestedReset(applyFileHeader(OUTPUT, `/* AUTO-GENERATED by build/collection-item-recipe.mjs — do not edit. */
@layer xihan.components {
  [data-xh-collection-item] {
${sizeVars(source, 'md')}
${rest}

    --xh-icon-size: var(--xh-collection-glyph-size, var(--xh-_collection-glyph-size));

    display: grid;
    grid-template-columns:
${columnTemplate()};
    /* 第 2 行是说明行。各皮肤为了省略号给 text 槽写了 overflow: hidden，它因此成为滚动容器、自动最小尺寸
       归 0；轨道尺寸算法里第 1 行的 base size 只有 0，处理跨两行的 prefix / indicator 等图标时会把图标高度
       平均分给两行，没有说明的条目也长出半个图标高的第 2 行，图标随之整体下沉。minmax(0, max-content)
       把第 2 行的最小尺寸钉在 0，它不再参与跨行项的最小高度分配，只在真有说明时按说明长；上限取 max-content
       而不是 auto，皮肤给条目定死 block-size 时多余空间也不会被说明行分走。 */
    grid-template-rows: auto minmax(0, max-content);
    align-items: center;
    min-inline-size: 0;
    /* 定高行：锚定浮层里的集合（下拉、菜单、级联、命令面板）由皮肤经这支桥接槽接上按档的行高，
       一行文字的行落在这一档、带说明的行照常撑高；条目在 reset 里已是 border-box，行高就是可见盒高。
       overlay 语境同时覆盖页内列表、树与时间格，它们不接这支槽，仍由内距加一行文字撑开 */
    min-block-size: var(--xh-collection-row-h, auto);
    padding-block: var(--xh-collection-block-padding, var(--xh-_collection-block-padding));
    padding-inline: var(--xh-collection-inline-padding, var(--xh-_collection-inline-padding));
    border-radius: var(--xh-collection-radius, var(--xh-shape-inset));
    outline: var(--xh-ring-width) solid var(--xh-_collection-outline);
    outline-offset: var(--xh-ring-offset);
    background-color: var(--xh-_collection-bg);
    color: var(--xh-_collection-fg);
    font-size: var(--xh-collection-font-size, var(--xh-_collection-font-size));
    font-weight: var(--xh-_collection-font-weight);
    line-height: var(--xh-leading-normal);
    cursor: var(--xh-_collection-cursor);
    opacity: var(--xh-_collection-opacity);
    /* 描边色不进过渡，与 focus.css 的公共环同一节奏（即时出现、即时消失）：
       描边在这里常驻 solid、静息透明，靠颜色表达键盘高亮。宿主页面常见的
       button:focus:not(:focus-visible) { outline: none } 复位（VitePress 等）是无层规则，压过本份；
       指针落焦时它把简写复位成 none，outline-color 同时落到 currentColor；焦点离开、规则失效的那一刻
       solid 立即回来，颜色若还在过渡就画成一圈实心边（上一条目闪边）。颜色即时切换后这条路径没有中间帧。
       不透明度同一节奏：状态换面时的不透明度槽，与刷新期间不接交互的行（如 Tree）淡下再淡回，都走这一条 */
    transition:
      background-color ${source.motion.duration} ${source.motion.easing},
      color ${source.motion.duration} ${source.motion.easing},
      opacity ${source.motion.duration} ${source.motion.easing};
  }

  /* 嵌在别的集合条目里的条目（表格行、网格列表行里作者放的列表、标签页……）不继承外层条目的桥接槽：
     外层皮肤把槽写在自己身上，自定义属性会继承，里层条目就读成外层的面、字色、字号与光标。
     这里在里层条目上把家族读的公开槽全部复位成未定义，里层落回自己的缺省；
     皮肤写在条目自己身上的槽特指度都高于这条零特指度的复位，照常生效 */
  :where([data-xh-collection-item] [data-xh-collection-item]) {
${NESTED_RESET}
  }

${SIZES.map(size => `  [data-xh-collection-item][data-xh-collection-size='${size}'] {
${sizeVars(source, size)}
  }`).join('\n\n')}

  [data-xh-collection-slot='prefix'] {
    grid-column: prefix;
    grid-row: 1 / span 2;
    margin-inline-end: var(--xh-collection-gap, var(--xh-_collection-gap));
  }

  /* 多选的行首勾选框，两个落点：
     prefix 是结构性前导（树的展开箭头）时落它之后的 check 列，箭头仍贴着层级缩进；
     prefix 是行首内容（图标、头像）时落它之前的 check-lead 列，勾选框排在一行的最前面。
     这两条列只在这一行真有勾选框时才开。没声明落位的作者节点（直属的裸图标、尾部提示）靠网格自动落位：
     按 DOM 顺序填空着的格子，正文前那个落 prefix、正文后的依次落 shortcut 与 suffix。
     勾选框的列若常驻，没有勾选框时它们是空着的头几格，尾部提示就被排进去、跑到正文前面 */
${CHECK_SLOTS.map(check => `  [data-xh-collection-item]:has(> [data-xh-collection-slot='${check}']) {
    grid-template-columns:
${columnTemplate({ check })};
  }`).join('\n\n')}

  [data-xh-collection-slot='check-lead'] {
    grid-column: check-lead;
    grid-row: 1 / span 2;
    margin-inline-end: var(--xh-collection-gap, var(--xh-_collection-gap));
  }

  [data-xh-collection-slot='check'] {
    grid-column: check;
    grid-row: 1 / span 2;
    margin-inline-end: var(--xh-collection-gap, var(--xh-_collection-gap));
  }

  [data-xh-collection-slot='text'] {
    grid-column: text;
    grid-row: 1;
    min-inline-size: 0;
  }

  [data-xh-collection-slot='description'] {
    grid-column: text;
    grid-row: 2;
    min-inline-size: 0;
    color: var(--xh-_collection-description-fg);
    font-size: var(--xh-collection-description-font-size, var(--xh-_collection-caption-size));
  }

  /* 快捷键提示：与说明同档同色的次级文字，只是落位在行尾而不是第 2 行。
     不换行——它是一串按键记号，折行会被读成两个组合。跟着 description 那支前景走，因此也不跟语气。 */
  [data-xh-collection-slot='shortcut'] {
    grid-column: shortcut;
    color: var(--xh-_collection-description-fg);
    font-size: var(--xh-collection-shortcut-font-size, var(--xh-_collection-caption-size));
    white-space: nowrap;
  }

  [data-xh-collection-slot='suffix'] {
    grid-column: suffix;
  }

  /* 对号常驻在 indicator 列、未选中时透明：按选中态淡变，不按 visibility 瞬切 */
  [data-xh-collection-slot='indicator'] {
    grid-column: indicator;
    color: var(--xh-_collection-indicator-fg);
    opacity: 0;
    transition: opacity ${source.motion.duration} ${source.motion.easing};
  }

  [data-xh-collection-slot='shortcut'],
  [data-xh-collection-slot='suffix'],
  [data-xh-collection-slot='indicator'] {
    grid-row: 1 / span 2;
    margin-inline-start: var(--xh-collection-gap, var(--xh-_collection-gap));
  }

${pageMarkerRules(markers.page)}
  [data-xh-collection-item][data-in-path] {
${stateVars(source, 'open-path')}
  }

  [data-xh-collection-item]${GUARD}:hover {
${stateVars(source, 'hover')}
  }

  [data-xh-collection-item]${GUARD}:is(:focus-visible, [data-highlighted]) {
${stateVars(source, 'keyboard-highlight')}
  }

  /* 按下段：pressed 面与按下时长、曲线一起给出；排在 hover 与高亮之后，同特指度才不会被它们盖掉。 */
  [data-xh-collection-item]${GUARD}${PRESSED} {
${stateVars(source, 'pressed')}

    transition-duration: ${source.motion.pressDuration};
    transition-timing-function: ${source.motion.pressEasing};
  }

  /* 语气段：条目自身动作的性质，静息只换字、hover / 高亮 / 按下换语气淡底，节奏与中性行一致。
     必须排在上下文段之前：语气与 selected / current 同特指度，靠源序让选中与当前压过语气。 */
${toneRules(source, state => `  ${toneSelector(state)} {
${toneStateVars(source, state)}${stateExtras(source, state, '    ')}
  }`)}

${contextRules(source, (context, state) => `  ${contextSelector(context, state)} {
${contextStateVars(source, context, state)}${stateExtras(source, state, '    ')}
  }`)}

  [data-xh-collection-item]:is([aria-selected='true'], [data-state='checked']) [data-xh-collection-slot='indicator'] {
    opacity: 1;
  }

  [data-xh-collection-item][data-state='checked'] {
    --xh-_collection-indicator-fg: var(--xh-collection-indicator-fg-checked, ${source.stateValues.checked.indicatorColor});
  }

${markers.page.current === 'bar'
  ? `  [data-xh-collection-item][data-xh-collection-context='page'][data-current]::before {
    content: '';
    position: absolute;
    inset-block: ${markers.bar.blockInset};
    inset-inline-start: 0;
    inline-size: ${markers.bar.thickness};
    border-radius: ${markers.bar.radius};
    background-color: var(--xh-_collection-indicator-fg);
    pointer-events: none;
  }

`
  : ''}  [data-xh-collection-item][aria-disabled='true'] {
${stateVars(source, 'disabled')}
  }

  [data-xh-collection-item][aria-busy='true'] {
${stateVars(source, 'loading')}
  }

  [data-xh-collection-item][data-error] {
${stateVars(source, 'error')}
  }

  /* 分隔线与条目的面齐平：内容面的内衬已把面内缩一截，线不再另缩；上下各留 2px，一维细线取 pill */
  [data-xh-collection-separator] {
    block-size: var(--xh-collection-separator-thickness, ${source.separator.thickness});
    margin-block: var(--xh-collection-separator-block-margin, ${source.separator.blockMargin});
    margin-inline: var(--xh-collection-separator-inline-margin, ${source.separator.inlineMargin});
    border: 0;
    border-radius: var(--xh-collection-separator-radius, ${source.separator.radius});
    background-color: var(--xh-collection-separator-color, ${source.separator.color});
  }

  [data-xh-collection-item][hidden],
  [data-xh-collection-separator][hidden] {
    display: none;
  }

  @media (forced-colors: active) {
    [data-xh-collection-item] {
${forcedStateVars(source, 'rest')}
    }

    [data-xh-collection-item][data-in-path] {
${forcedStateVars(source, 'open-path')}
    }

    [data-xh-collection-item]${GUARD}:hover {
${forcedStateVars(source, 'hover')}
    }

    [data-xh-collection-item]${GUARD}:is(:focus-visible, [data-highlighted]) {
${forcedStateVars(source, 'keyboard-highlight')}
    }

    [data-xh-collection-item]${GUARD}${PRESSED} {
${forcedStateVars(source, 'pressed')}
    }

    /* 语气在强制颜色下退出：逐态用系统色盖回家族缺省，只留图标与文案通道。
       语气段在媒体查询外的特指度比这里的基础态各高一级，必须逐条同形盖回，不能只写一条。 */
${toneRules(source, state => `    ${toneSelector(state)} {
${forcedStateVars(source, state, '      ')}
    }`)}

${contextRules(source, (context, state) => `    ${contextSelector(context, state)} {
${forcedContextVars(source, context, state)}
    }`)}

    [data-xh-collection-item][data-state='checked'] {
      --xh-_collection-indicator-fg: ${source.forcedColors.checked.markerColor};
    }

    [data-xh-collection-item][aria-disabled='true'] {
${forcedStateVars(source, 'disabled')}
    }

    [data-xh-collection-item][aria-busy='true'] {
${forcedStateVars(source, 'loading')}
    }

    [data-xh-collection-item][data-error] {
${forcedStateVars(source, 'error')}
    }

    [data-xh-collection-separator] {
      background-color: CanvasText;
    }
  }
}
`))
  if (/font-weight:\s*(?:bold|[5-9]00)/.test(output))
    fail('open-path / selected 不能通过加粗表达')
  if (/margin-(?:block|inline)(?:-start|-end)?:\s*-/.test(output))
    fail('separator 与列节奏不允许负 margin')
  if (/\[data-xh-collection-context='overlay'\]\[data-current\]/.test(output))
    fail('current 只属于 page / nav 上下文')
  if (/context='nav'\][^{]*aria-selected/.test(output))
    fail('nav 不读 aria-selected（Tabs trigger 的 aria-selected 不是页内选中）')
  if (/context='(?:overlay|page)'\]\[data-current\]\[data-xh-collection-terminal\]/.test(output))
    fail('terminal 只属于 nav 上下文')
  return output
}

export async function emitCollectionItemRecipe(options = {}) {
  const sourcePath = options.sourcePath ?? SOURCE
  const outputPath = options.outputPath ?? OUTPUT
  const source = JSON.parse(await readFile(sourcePath, 'utf8'))
  const css = compileCollectionItemRecipe(source)
  if (options.check) {
    const current = await readFile(outputPath, 'utf8').catch(() => '')
    if (current !== css)
      fail(`${outputPath} 不是由 ${sourcePath} 生成的最新产物`)
  }
  else {
    await mkdir(dirname(outputPath), { recursive: true })
    await writeFile(outputPath, css)
  }
  return {
    bytes: Buffer.byteLength(css),
    columns: source.columns.length,
    contexts: source.contexts.length,
    sizes: source.sizes.length,
    states: source.states.length,
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  emitCollectionItemRecipe()
    .then(result => console.log(`[collection-item-recipe] 已生成 ${result.sizes} sizes × ${result.contexts} contexts × ${result.states} states × ${result.columns} columns，${result.bytes} bytes`))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}
