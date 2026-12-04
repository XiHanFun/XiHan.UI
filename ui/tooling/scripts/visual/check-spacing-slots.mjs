#!/usr/bin/env node
// 门禁：两条判据，管辖面不同，别把其中一条的范围当成另一条的。
//   一、内衬与间隙必须留一个使用者覆盖槽——只作用于 SUFFIX 那一族属性（padding / gap 系列）。
//   二、槽名的部件段不许指向别的部件——不限属性，颜色 / 尺寸 / 描边 / 布局一并在内。
//      判得出来的前提是那个部件段正好是本组件解剖里另一个真实部件名；段名压根不是任何
//      部件名的（整段缺失那种）这条看不出来，那是另一件事。
//
// 皮肤是使用者唯一能改样式的口子，改法就是覆盖 --xh-<组件>-<部件>-<属性> 这些槽。
// 一条 padding 直接写 var(--xh-space-3)，使用者要改就只能提高特指度去压整条规则——
// 那等于绕开整套覆盖契约。同一个角色的部件在别的组件里都留了槽（tag 的内衬有、
// badge 的曾经没有），不留的是漏掉而不是有意。
//
// margin 不在此列：本仓的 margin 全是几何补偿（拼接组靠负外边距吃掉相邻描边、
// 标签与必填星之间的固定小位移），不是可调的内衬。
//
// 第二条判据管名字：一个槽的部件段若正好是本组件另一个真实部件的名字，使用者
// 按名字找过去改的就是另一处。
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const STYLES_DIR = 'packages/design/styles/css'
const HEADLESS = 'packages/engine/headless/src'

/** 受管属性 → 槽名后缀。 */
const SUFFIX = {
  'padding': 'padding',
  'padding-block': 'py',
  'padding-inline': 'px',
  'padding-block-start': 'pt',
  'padding-block-end': 'pb',
  'padding-inline-start': 'ps',
  'padding-inline-end': 'pe',
  'gap': 'gap',
  'row-gap': 'row-gap',
  'column-gap': 'column-gap',
}

/**
 * 名字判据的登记：跨部件读取那个槽是有意的，逐条写明理由。
 * 键是 `<组件>.<槽名的部件段>`，值是允许读到它的部件。
 */
const CROSS_PART = {
  // 公开槽 --xh-tree-branch-loading-fg 早于 branch-loading 部件：它指「正在取子节点的那一枝」，管的是展开箭头与指示符换成的转圈的颜色，改名即破坏
  'tree.branch-loading': ['branch-indicator'],
  // 镜像层必须与输入框逐字对齐，字号读输入框那支槽；波浪线与框下问题行同色，读问题行的色槽
  'expression-input.input': ['highlight'],
  'expression-input.issue': ['highlight-segment'],
  // segment 档的白色抬起面：放了 indicator 部件时长在部件上跟着滑，没放长在选中标签上；
  // 两处必须同一块面，描边 / 圆角 / 底 / 影读同一组按标签取名的槽，作者改一处两处一起变
  // 两端的翻页钮是与标签同高的正方形，高读标签的高度槽（两只钮合写一条规则，按选择器组的末一个部件记为 next-trigger）；
  // 贴在标签带内衬盒的两端，落点读标签带的内衬槽；
  // 标签带之后的「更多」钮与新建钮和翻页钮同一身份，同样是与标签同高的正方形，高读同一支标签高度槽
  // （两只钮合写一条规则，按末一个部件记为 add-trigger）
  'tabs.trigger': ['indicator', 'next-trigger', 'add-trigger'],
  'tabs.list': ['prev-trigger', 'next-trigger'],
  // 摆了周序号的那一行是「序号列 + 七天」的网格，行首那一列的宽度按被排的那一列取名
  'calendar-picker.week-number': ['week-row'],
  'calendar-range-picker.week-number': ['week-row'],
  // 七等分轨道的每一列就是日期格所在的那一格：列宽下限按格子取名；周期视图的网格与日视图同宽，按七列格子算
  'calendar-picker.cell': ['week-row', 'grid'],
  'calendar-range-picker.cell': ['week-row', 'grid'],
  // 粗指针下列宽下限按视口收：一行七列能分到的宽要扣掉网格自己的行内内衬，行上读网格的内衬槽
  'calendar-picker.grid': ['week-row'],
  'calendar-range-picker.grid': ['week-row'],
  // 搜索结果列表与空态占的都是一格列的位置，几何跟着 column 走，三种形态才等宽等高
  // 色块面铺满格子，两者的圆角必须是同一个值，否则四角露出格子的底
  'color-swatch-picker.item': ['swatch'],
  // 色块描边按格子的状态换（静息 / 悬停 / 按下 / 选中），四档赋值写在格子上的私有槽里、色块面只读它；
  // 槽仍按画描边的色块面取名，作者不必知道这层转接
  'color-swatch-picker.swatch': ['item'],
  // 最近使用色与预设色板是同一台色块选择器、并排在同一块取色面里：格子边长、间距与图标尺必须同一族，
  // 作者改预设色板的格子，最近使用色一起变，不另立一套只给最近使用色的槽
  'color-picker.swatch': ['recent-swatch-picker'],
  'cascader.column': ['search-list'],
  // 搜索候选与列内条目排的是同一套行度量，空态文字与条目同一档字号
  'cascader.item': ['search-item', 'empty'],
  // 搜索候选由组件自动生成，没有独立 indicator 节点；末端伪元素与列项对号必须共用尺寸和颜色
  'cascader.item-indicator': ['search-item'],
  // 勾选框画在全选格上，checkbox-group 没有单独的 indicator 节点承载它
  'checkbox-group.indicator': ['select-all-trigger'],
  // line 档没放 indicator 部件时选中标签在自己的 ::after 上画同规格的静态线：厚度 / 颜色 / 圆角与部件
  // 同一组槽，作者改一处两者一起改，不另立一套只在没部件时才生效的槽名
  'tabs.indicator': ['trigger'],
  // 同上：目录里没放 indicator 部件时当前链接在自己的 ::after 上画同规格的静态线
  'anchor.indicator': ['link'],
  // 同上：当前页链接在自己的 ::after 上画同规格的静态线，与指开着面板的部件读同一组槽
  'navigation-menu.indicator': ['link'],
  // 面板里一枝子级的开关与面板里的链接是同一种行：内衬、圆角、字号、字色与悬停 / 按下面读链接那一组槽，
  // 作者改一处两种行一起改，面板里的行才等高、左缘才齐
  'navigation-menu.link': ['branch-trigger'],
  // 折叠条与文件头是同一条横栏的两端，描边与字号取同一族才连成一条
  'code-view.header': ['fold-trigger'],
  // 条目是两列网格，第一列的宽度与列间距由它自己排，槽按被排的那一列取名
  'descriptions.label': ['item'],
  // 表头底色的圆角跟着表格本体收边，取的是表格本体那支圆角槽
  'field-array.table': ['header'],
  // 横排布局下标签的上下留白由控件高度算出来，算的就是「与控件首行对齐」这件事
  'field.control': ['label'],
  // 区间分隔符两侧的留白是「自己那份 px 减去输入行的常规 gap」：算式必然读 control 的 gap，否则收不回来
  'date-range-picker.control': ['range-separator'],
  'time-range-picker.control': ['range-separator'],
  // 空态条与截断提示条与表头同一档字号，三条并排时字号一致才读得成一行
  'diff-view.header': ['empty', 'truncation'],
  // 并排视图里空的那一侧铺的就是空态底色，两处不同源会在同一屏上出现两种空白
  'diff-view.empty': ['line-content'],
  // 图例里那几个方块就是格子本身的缩略，形状与底色同源才对得上图上的深浅
  'heatmap.cell': ['legend-item'],
  // 信息区与跳页框都与页码钮并排在同一行，盒型取同一族才平齐。
  // 每页条数那个下拉不在其列：它装的是库里的 select，盒型归 select 那份皮肤
  'pagination.item': ['summary', 'jumper'],
  // 星星之间的间距由装它们的那一行排
  'rating.item': ['control'],
  // 分组全选格是组首那一行，方框与组名要与组内条目的勾选框、文字各在一条竖线上：内缩、方框到文字的间距与圆角读条目那三支槽，
  // 作者改了条目的内缩，组首一起跟
  'transfer.item': ['group-select-all-trigger'],
  // 粗指针下控件的命中区朝标签那一侧最多扩到标签与控件之间的间距：上限读标签间距槽，
  // 作者改了标签间距，命中区的上限一起跟，点在标签上才始终归标签
  'slider.label': ['control'],
  // 叠成一摞时各条在定位面里绝对定位、铺满它的宽：定位面的宽就是每条的宽，读同一个按条目取名的宽度槽
  'notification.item': ['group'],
  // 文件条目之间的间距由装它们的那一列排
  'file-upload.item': ['list'],
  // 箭头是面板那片面探出来的尖角，底色与 content 同源，接缝处才不会出现两种底
  'menu.content': ['arrow'],
  'menubar.content': ['arrow'],
  'context-menu.content': ['arrow'],
  // 同一层有勾选条目时，普通条目在行尾留出的那一格就是对号那一列：宽度读对号的尺寸槽，
  // 作者改了对号尺寸，留位一起跟，整张菜单的快捷键才同列
  'menu.item-indicator': ['item'],
  'menubar.item-indicator': ['item'],
  'context-menu.item-indicator': ['item'],
  // 外壳与面板是同一片面的两种形态（单面板直接画在 content 上、多面板共用 viewport），
  // 底、描边与落影必须同源，否则两种形态并存时看得出接缝；
  // 面板里的一枝子级是面板的一段，条目之间的行距读面板的间隙槽，展开前后行距不跳
  'navigation-menu.content': ['viewport', 'branch-content'],
  // 竖排时连接线要缩进到序号圆点的中轴上，位移由圆点直径与触发区内衬算出来
  'steps.indicator': ['separator'],
  'steps.trigger': ['separator'],
  // 行的分隔线由单元格各自画：行盒本身不画边，画了就与单元格的边叠成两道
  'table.row': ['cell'],
  // 表头单元格铺的就是表头那一行的底色，两处不同源就会在吸顶时看出色差
  'table.header': ['column-header'],
  // 预设列与时间列并排在同一行，分隔线取同一族，两列之间只有一道等宽的线；
  // 时间格的命中区向上下各补半个列内间距，读列的间距槽
  'time-picker.column': ['preset-group', 'item'],
  'time-range-picker.column': ['preset-group', 'item'],
  // 时间列底的留白要让末格也能滚到列顶：留白 = 列高 − 一格的高 − 列顶内衬，读格子的高度槽
  'date-picker.time-item': ['time-column'],
  // 时间格的命中区向上下各补半个列内间距，读列的间距槽，两格之间的缝才严丝合缝地分给上下两格
  'date-picker.time-column': ['time-item'],
  'date-range-picker.time-item': ['time-column'],
  'date-range-picker.time-column': ['time-item'],
  'time-picker.item': ['column'],
  'time-range-picker.item': ['column'],
  // 工具名用等宽字族，摘要行里跟着它排；耗时与错误行与状态标签同一档字号
  'tool-call.label': ['summary'],
  'tool-call.status': ['duration', 'error'],
  // 叶子为同级分支的展开箭头保留首格；对号独立位于末端，箭头尺寸覆盖后缩进也需同值。
  'tree-select.branch-indicator': ['item'],
  // 叶子与分支行是同一套行盒，行的悬停 / 按下底槽以 item 取名、两种行共用（值选择族逐条同值）；
  // 分支行单独接回的懒取数失败行反馈读的也是这两支
  'tree-select.item': ['branch-control'],
}

/** 注释挖空但保留换行。 */
const strip = css => css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))

/**
 * 这条规则作用在哪些部件上。
 *
 * `:has(…)` 与 `:not(…)` 括号里的部件是**条件**、不是被作用的那个元素，先摘掉再取：
 * 不摘的话 `[data-part='content']:has([data-part='close-trigger'])` 会把 close-trigger
 * 也算成本规则的部件，槽名指到它身上也就跟着放行了。
 */
function styledParts(selector) {
  const bare = selector.replace(/:(?:has|not)\([^()]*\)/g, '')
  return [...bare.matchAll(/data-part='([a-z-]+)'/g)].map(hit => hit[1])
}

/**
 * 取值里没有被别的 var() 包住的那些槽名。
 * 嵌在兜底位上的是旧名（加法式改名把旧名留在新名后面当默认值），不算使用者读到的名字。
 */
function outerVars(value) {
  const names = []
  const stack = []
  for (let i = 0; i < value.length; i += 1) {
    if (value[i] === '(') {
      const isVar = value.slice(Math.max(0, i - 3), i + 1) === 'var('
      if (isVar && !stack.includes(true)) {
        const name = /^var\(\s*(--[\w-]+)/.exec(value.slice(i - 3))?.[1]
        if (name)
          names.push(name)
      }
      stack.push(isVar)
    }
    else if (value[i] === ')') {
      stack.pop()
    }
  }
  return names
}

/** 各组件解剖里声明的部件名。 */
const anatomies = new Map()
for (const entry of await readdir(HEADLESS, { withFileTypes: true })) {
  if (!entry.isDirectory())
    continue
  let src
  try {
    src = await readFile(join(HEADLESS, entry.name, `${entry.name}.anatomy.ts`), 'utf8')
  }
  catch {
    continue
  }
  const list = /createAnatomy\([^,]+,\s*\[([\s\S]*?)\]/.exec(src)?.[1] ?? ''
  anatomies.set(entry.name, new Set([...list.matchAll(/'([a-z][a-z0-9-]*)'/g)].map(m => m[1])))
}

const problems = []
const misnamed = []
/** CROSS_PART 里真正被读到的条目，用来反查死登记。 */
const usedShared = new Set()
let withSlot = 0
let checkedNames = 0

for (const file of (await readdir(STYLES_DIR)).filter(f => f.endsWith('.css')).sort()) {
  const src = strip(await readFile(join(STYLES_DIR, file), 'utf8'))
  const comp = file.replace(/\.css$/, '')
  const anatomy = anatomies.get(comp)
  const rules = [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  const lineOf = index => src.slice(0, index).split('\n').length

  for (const rule of rules) {
    const [, selector, body] = rule
    const parts = styledParts(selector)
    // 冒号后不写 \s*：它与 [^;]+ 能吃同一批字符，不匹配时会逐位回溯。值交给 trim 归一
    for (const declaration of body.matchAll(/([\w-]+)\s*:([^;]+);/g)) {
      const [, prop, value] = declaration
      const suffix = SUFFIX[prop]
      const v = value.trim()

      if (suffix && /var\(--xh-/.test(v)) {
        // 有口子 = 取值链的第一个 var() 是私有槽或本组件的使用者槽
        const first = /var\(\s*(--xh-[\w-]+)/.exec(v)?.[1] ?? ''
        if (first.startsWith('--xh-_') || first.startsWith(`--xh-${comp}-`)) {
          withSlot += 1
        }
        // 部件认不出来的（纯 scope 选择器、共享皮肤）不下判断
        else if (parts.length) {
          const part = parts.at(-1)
          const slot = part === 'root' ? `--xh-${comp}-${suffix}` : `--xh-${comp}-${part}-${suffix}`
          problems.push(`${file}  ${selector.replace(/\s+/g, ' ').trim().slice(0, 70)}  ${prop}: ${v}\n      改成 var(${slot}, ${v})`)
        }
      }

      // —— 名字判据 ——
      // root 除外：它往下发的槽本就是给后代部件用的
      const inner = parts.at(-1)
      if (!anatomy || !inner || inner === 'root')
        continue
      for (const name of outerVars(v)) {
        if (!name.startsWith(`--xh-${comp}-`))
          continue
        const rest = name.slice(`--xh-${comp}-`.length).split('-')
        // 取最长的、确实是本组件部件名的前导段
        let segment = ''
        for (let end = 1; end <= rest.length; end += 1) {
          const candidate = rest.slice(0, end).join('-')
          if (anatomy.has(candidate))
            segment = candidate
        }
        if (!segment || segment === 'root')
          continue
        checkedNames += 1
        // 槽名指的就是这条规则作用到的部件，或它的一个子部件
        if (parts.includes(segment) || inner.startsWith(`${segment}-`))
          continue
        if (CROSS_PART[`${comp}.${segment}`]?.includes(inner)) {
          usedShared.add(`${comp}.${segment} ${inner}`)
          continue
        }
        misnamed.push(`${file}:${lineOf(rule.index + rule[0].indexOf(declaration[0]))}  ${prop}: ${name}\n      规则作用在 ${inner} 上，槽名却指向部件 ${segment}`)
      }
    }
  }
}

// 登记过期就得删：留着等于给未来同名的走样预签一张免检
const dead = []
for (const [key, parts] of Object.entries(CROSS_PART)) {
  for (const part of parts) {
    if (!usedShared.has(`${key} ${part}`))
      dead.push(`${key} → ${part}`)
  }
}

if (problems.length) {
  console.error('[check-spacing-slots] ✗ 内衬 / 间隙没有使用者覆盖槽：')
  for (const problem of problems)
    console.error(`  ${problem}`)
}

if (misnamed.length) {
  console.error('[check-spacing-slots] ✗ 槽名的部件段指向别的部件：')
  for (const item of misnamed)
    console.error(`  ${item}`)
  console.error('  改法：加一个按本部件取名的新槽排在外层，旧名留在它的兜底位上；')
  console.error('  确实是几处共用同一族取值的，写进 CROSS_PART 并说明共用的理由。')
}

if (dead.length) {
  console.error('[check-spacing-slots] ✗ CROSS_PART 里这些条目已经没有对应的规则，删掉：')
  for (const item of dead)
    console.error(`  ${item}`)
}

if (problems.length || misnamed.length || dead.length)
  process.exit(1)

console.log(`[check-spacing-slots] 通过：${withSlot} 处内衬 / 间隙都经使用者覆盖槽或私有槽（margin 是几何补偿，不在此列）；${checkedNames} 处槽名的部件段与所在部件对得上（不限属性，颜色 / 尺寸 / 描边一并在内），${usedShared.size} 处共用同族已登记`)
