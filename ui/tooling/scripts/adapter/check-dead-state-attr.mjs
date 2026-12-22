#!/usr/bin/env node
// 门禁：connect 发出的每一个 data-* 属性，要么在**这个组件自己的作用域里**有一条规则消费它，
// 要么登记在下面的表里说清为什么不该有视觉。
//
// 判据按 (组件, 属性) 这一对算，不按属性名算全库差集。差集口径下，属性名只要在任何一份皮肤的
// 选择器里出现过就算活的，于是 field-array 的 data-at-max 会被 tags-input 那条规则算成活的、
// calendar 的 data-focus 会被 date-field 的规则算成活的——两者其实互不相干，规则永远选不中对方。
//
// 消费面不止本组件那份皮肤：
// · 带 scope 值的选择器（`[data-scope='x'] … [data-attr]`）算 x 这个组件的消费，
//   写在哪份文件里都算——date-picker.css 里那些 `[data-scope='calendar-picker']` 的规则就是给日历的。
// · 整条选择器一个 scope 值都没有的，是与组件无关的通用规则（tone.css 的 [data-tone]、
//   reset.css 的 [data-positioned]），对所有组件都算消费。
//
// 表分两份：
// · HOOK_ATTRS —— 属性级放行。属性名本身就在传值、传序号、传名字，落在哪个组件上都是给作者与
//   测试用的数据位，本就不该有视觉。
// · HOOKS —— 逐对放行。属性在别处是有视觉的，这一处的那件事由别的通道承载，理由里写清是哪一条。
//
// 两份表登的都是「本来就不该有」的永久结论，不收「该有还没写」——那种只能以失败呈现。
// 两份表都做过期反查：登记了却没被扫到（属性不再发了，或者已经补上规则了）同样判失败。
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { isConnectFile, readConnectFile } from '../lib/connect-getters.mjs'

const uiRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const HEADLESS_SRC = join(uiRoot, 'packages/engine/headless/src')
const STYLES_DIR = join(uiRoot, 'packages/design/styles/css')
const FAMILY_STYLES_DIR = join(uiRoot, 'packages/design/styles/family')

/** connect 里发射的 data-* 键，取单引号写法（本仓一律如此）。 */
const RE_DATA_KEY = /'(data-[\w-]+)'\s*:/g
/** 选择器里带值的 scope 限定，决定这条规则归哪个组件。 */
const RE_SCOPE_VALUE = /\[data-scope=['"]([a-z0-9-]+)['"]\]/g
/** 选择器里出现的 data-* 属性名，带不带取值都算。 */
const RE_ATTR_IN_SELECTOR = /\[(data-[a-z0-9-]+)/g

/**
 * 属性级放行：这些属性名本身就是数据位，凡是没有规则的地方一律按信息钩子算。
 * 名字不在这张表里、又确实该有视觉的，补皮肤规则。
 */
const HOOK_ATTRS = {
  'data-index': '第几个。取值是序号，作者拿它定位、测试拿它断言',
  'data-value': '条目的值。取值来自数据，不是状态',
  'data-count': '有几个',
  'data-checked-count': '勾了几个',
  'data-max': '上限是几',
  'data-level': '第几档。热力格的颜色由 connect 的内联 style 直接给，二维码是纠错档，级联是第几层',
  'data-lang': '哪门语言。着色由 token 的 data-kind 表出，语言名只是标注',
  'data-line-number': '第几行',
  'data-column': '第几列',
  'data-lane': '第几条泳道',
  'data-section': '这一行属于表头、表体还是表尾',
  'data-side': '哪一侧。两侧的版面是对称的，不按侧别分档',
  'data-unit': '哪个时间单位',
  'data-segment': '哪个日期段',
  'data-placeholder-text': '整条占位的文字。皮肤以 content: attr() 画出，露不露由同一节点上的 data-placeholder 决定',
  'data-lines': '截到几行。真正裁切的是行数槽，这一位只是把入参照抄出来',
  'data-icon': '图标叫什么名字',
  'data-step': '第几步',
  'data-bound': '图例的哪一端',
  'data-modules': '条形码有几个模块宽',
  'data-columns': '二维码有几列模块',
  'data-rows': '二维码有几行模块',
  'data-version': '二维码是第几版',
  'data-platform': '按键名按哪套平台写法渲染',
  'data-file-name': '文件叫什么',
  'data-file-size': '文件多少字节',
  'data-role': '这条消息是谁说的。message-feed.css:81 已写明：左右分侧由使用者按它自己写',
  'data-complete': '填完了 / 流完了。是一个数据位，完成与否的观感由内容本身表出',
  'data-out-of-range': '越界。date / time 四家把 invalid 与 outOfRange 并成一位打进 data-invalid，视觉挂在那一位上',
  'data-required': '必填。星号由 label.css 公共层按 label / legend 上的 data-required 画，控件自身这一位是钩子',
  'data-xh-own': '点名哪个属性只说部件自己。取值是属性名，读它的是 core 的 asChild 合并（withoutRoleMarkers），不是皮肤',
  'data-empty': '空。空与非空的差别由内容本身表出——占位文字通道、空态部件，或者干脆没有东西可画',
  'data-scrolling': '正在滚。滚动条露不露面由 data-state=visible|hidden 表出，这一位是同一件事的数据面',
  'data-series-id': '哪个系列。取值是系列 id，作者按它改写单个系列的颜色槽，测试拿它定位',
  'data-axis': '哪根轴（x / y）。两根轴的刻度版式由几何承载，这一位留给作者按轴分别写样式',
}

/**
 * 逐对放行：属性在别的组件上是有视觉的，这一处那件事由别的通道承载。
 * 键写成「组件:属性」，值写清承载它的是哪一条。
 */
const HOOKS = {
  'menu:data-xh-menu-close-on-select': '键盘确认在 content 冒泡层读取，决定选择后是否关闭菜单链；它是行为传输位，不参与视觉',
  'context-menu:data-xh-menu-close-on-select': '键盘确认在 content 冒泡层读取，决定选择后是否关闭菜单链；它是行为传输位，不参与视觉',
  'menubar:data-xh-menu-close-on-select': '键盘确认在 content 冒泡层读取，决定选择后是否关闭菜单栏；它是行为传输位，不参与视觉',
  'button:data-size': '控件尺寸由同节点的 data-xh-action-size 交给 Action Control 配方；data-size 保留为作者样式钩子',
  'color-swatch:data-size': '色块尺寸由同节点的 data-xh-swatch-size 交给 Swatch 色块面配方；data-size 保留为作者样式钩子',
  'color-picker:data-channel': '两个滑块挂载点各有自己的部件名（hue-slider / alpha-slider），皮肤按部件名选；data-channel 与滑块 root 上的那份同名，留给作者按通道写样式的钩子',
  'tag-group:data-selected': '选中不换面，只由文字后的对号表达，对号按 hidden 收放；标签根、格子与对号上的 data-selected 留给作者写选中样式的钩子',
  'color-field:data-editing': '正在编辑的视觉就是框里那串还没收下的字本身，收不下才由 data-invalid 描红；这一位留给作者做提示文案一类的钩子',
  'date-range-picker:data-editing': '起止两组时间列的小标题刻意同一副样式（与时间范围选择器一致），哪一端在改由段位焦点与日历的点选结果表达；这一位留给作者按正在编辑的那一端写强调的钩子',
  'focus-trap:data-state': '陷与不陷不换面：区域本身不画任何东西，激活只换焦点归属；这一位留给作者按激活态写样式（如激活期间给编辑区描一道边）与测试定位的钩子',
  'kbd:data-key': '逐键规范化后的 KeyboardEvent.key，供作者与测试定位，不改变统一表面',
  'form:data-invalid': '整张表单出错由各字段的警示色标签、错误文案与错误摘要表达，表单根不换面；这一位留给作者按整表出错写样式的钩子',
  'json-viewer:data-match': '命中的视觉由行里的 mark 片段承担，行面不换；这一位留给作者与测试定位命中行',
  'log:data-bright': '高亮色（90–97）在缺省皮肤里与基础色同一档，由 data-fg 着色；data-bright 留给作者把两组分开着色的钩子',
  'kbd:data-register': '监听已注册的行为事实；展示外观不因是否安装监听而改变，保留为作者样式钩子',
  'toggle:data-size': '控件尺寸由同节点的 data-xh-action-size 交给 Action Control 配方；data-size 保留为作者样式钩子',
  'download-trigger:data-size': '控件尺寸由同节点的 data-xh-action-size 交给 Action Control 配方；data-size 保留为作者样式钩子',
  'download-trigger:data-variant': '形态由同节点的 data-xh-action-variant 交给 Action Control 形态矩阵；data-variant 保留为作者样式钩子',
  'download-trigger:data-state': '在途的视觉由同节点的 data-loading 交给加载环配方与皮肤的淡出档；完整状态值（idle / preparing / done / error）保留为作者样式钩子',
  'clipboard:data-variant': '复制钮的形态由它自己身上的 data-xh-action-variant 交给 Action Control 形态矩阵；root 上的 data-variant 保留为作者按整件形态写样式的钩子',
  'toggle:data-icon-only': '图标按钮几何由同节点的 data-xh-action-profile=icon 交给 Action Control 配方；data-icon-only 保留为作者样式钩子',
  'cascader:data-load-state': '懒分支的标准视觉由 data-loading、data-error 与它那一列里的状态部件承载；完整状态值保留为作者样式钩子',
  'tree:data-load-state': '分支的标准视觉分别由 data-loading、data-error、data-empty 与对应状态部件承载；完整状态值保留为作者样式钩子',
  'tree-select:data-load-state': '分支的标准视觉分别由 data-loading、data-error、data-empty 与对应状态部件承载；完整状态值保留为作者样式钩子',
  'truncate:data-expandable': '展开入口是文字盒子旁那颗按钮，它的显隐由按钮自己的 hidden 承载；文字盒子上这一位留给作者按可展开写样式的钩子',
  'truncate:data-overflowing': '被裁了的视觉由按钮的 hidden 与原生提示的 title 承载；这一位是给作者接自定义提示的钩子',
  'truncate:data-position': '中间省略的视觉由 data-middle-text 在场与否承载（只在真被裁时才写）；档位这一位留给作者按省略方式写样式',
  // 显隐一律由 hidden 承载：收起时留着节点只加 hidden，data-state 是同一件事的同名镜像
  'editable:data-state': '预览与输入的切换由两边各自的 hidden 承载',
  // 墨色域的取值块写在 tokens.css 里、对全部元素生效，不经组件皮肤
  'image-viewer:data-xh-ink': '看片层整层是白墨域：由 tokens.css 的墨色域取值块消费，控件、焦点环与作者放进来的动作随之取深色档',
  'image-viewer:data-xh-backdrop': '定位层替被模态设成 inert 的遮罩声明「身后是深色遮罩」：由 core 液态面的下层判定读取，不画任何东西',
  // 让位判据改走 DOM 查询后，这一位留给作者按可清空态自取样式
  'select:data-clearable': '箭头让位的判据是盒里有没有一颗没收起的清空钮，走 :has() 查 DOM；这一位供作者自取',
  'cascader:data-clearable': '同 select',
  'tree-select:data-clearable': '同 select',
  // 同一件事在别的部件上已经画了，根上这一位是镜像
  'layout:data-sider-presentation': '覆盖档的视觉画在侧栏自己的 data-presentation 与遮罩的 hidden 上，根上这一位是镜像',
  'markdown-stream:data-state': '流式的视觉是内容上的 data-caret',
  'prompt-input:data-state': '输入框的机器态；能看见的运行态在提交钮的 data-mode 上',
  'rating:data-state': '星的填充走 data-highlighted 与 data-half',
  'number-animation:data-state': '数字滚动的外观不随相位变，相位只留给作者接线',
  'cartesian-chart:data-orientation': '朝向的版式由几何承载：柱沿哪个方向长、刻度落在哪条边都在场景里算好；根上这一位留给作者按朝向写样式',
  'sparkline:data-variant': '形态的观感由几何承载：画线、铺面积还是画柱都在场景里算好；根上这一位留给作者按形态写样式',
  'sparkline:data-state': '规格不合法与没有数据时都不画图形，观感就是一块空白；这一位供作者与测试分辨是出错还是没有数据',
  'cartesian-chart:data-edge': '色阶两端的值由次序与渐变条的方向分出高低，不靠样式；这一位留给作者单独调某一端的写法，测试也据此认出是哪一端',
  'hierarchy-chart:data-edge': '色阶两端的值由次序与渐变条的方向分出高低，不靠样式；这一位留给作者单独调某一端的写法，测试也据此认出是哪一端',
  // 禁用不在这张表里：pointer.css 那条与组件无关的规则消费全库的 data-disabled
  // 集合件取条目在途：那一格由只在取数期在场的 loading 部件顶上来

  // 区间日历：预览与已落定同一副长相，校验失败的观感落在字段外壳上
  'calendar-range-picker:data-invalid': '校验失败的观感由包着它的字段外壳承载（日期范围选择器的输入行描边与环）；日历格子只报 aria-invalid，不另画一档',
  'calendar-picker:data-invalid': '校验失败的观感由包着它的字段外壳承载（日期选择器的输入行描边与环）；日历自己不另画一档',
  // 只读：观感落在真正的输入件身上
  'field-array:data-readonly': '行数改不动的观感落在三个把手的 aria-disabled 上，行里控件的只读由作者自己置，这一层只往下传状态',
  'field-array:data-invalid': '校验失败的观感落在行里各输入件自己身上，这一层只往下传状态',
  'filter-builder:data-invalid': '根本身不画壳：不完整的条件由行内说明与里面控件自己的描红承载，字段级的无效由字段的错误文案承载；根与条件行上这一位留给作者的钩子',
  'filter-builder:data-logic': '组的逻辑由组头的分段切换显示，组本身的排布不分逻辑；这一位留给作者按逻辑写样式的钩子',
  'filter-builder:data-readonly': '只读经组合节点交给里面的控件，加删钮随之禁用，根本身没有只读面；这一位留给作者的钩子',
  'filter-builder:data-size': '尺寸经组合节点交给里面的控件，加条件钮按 data-xh-action-size 取档；根上这一位留给作者按整件尺寸写样式的钩子',
  'filter-builder:data-variant': '形态经组合节点交给里面的下拉、输入框与分段切换，根本身不画壳；根上这一位留给作者按整件形态写样式的钩子',
  'format-input:data-invalid': '组本身不画壳：草稿不完整时由出错的位数或日期模式输入框自己描红，字段级的无效由字段的错误文案承载；组根这一位留给作者的钩子',
  'format-input:data-kind': '当前种类。参数行整组随种类换，排布不分种类；这一位留给作者按种类写样式的钩子',
  'format-input:data-variant': '形态经组合节点交给里面的下拉、数字框与组合框，组本身不画壳；根上这一位留给作者按整件形态写样式的钩子',
  'form:data-readonly': '整份表单置只读时由逐个控件自己表出',
  // 忙：锁住的观感由提交钮的身份切换承载
  // 其余逐条
  'calendar-picker:data-focus': '漫游焦点的锚点位。看得见的聚焦环走 :focus-visible',
  'calendar-range-picker:data-focus': '漫游焦点的锚点位。看得见的聚焦环走 :focus-visible',
  'code-view:data-foldable': '折不折得动。真正裁切的是根上的 data-clamped',
  'diff-view:data-expanded': '折叠段展开后整条 gap 置 hidden，显隐由它承载',
  'diff-view:data-truncated': '整份差异被截断的标志，作者拿它决定要不要提示"还有更多"',
  'field-array:data-at-max': '顶到上限时新增钮置 aria-disabled，观感挂在那一位上（field-array.css:173）',
  'question-flow:data-at-max': '选满之后的观感在其余未选项的 data-disabled 上（Action Control 的禁用面），选项组上这一位留给作者的样式钩子',
  'field-array:data-at-min': '到下限时删除钮置 aria-disabled，观感挂在那一位上（field-array.css:124）',
  'field-array:data-first': '第一条在形上与别的条目没有差别',
  'field-array:data-last': '最后一条在形上与别的条目没有差别',
  'field-array:data-reorderable': '这份列表能不能排序。手柄本身收不收由 hidden 承载',
  'file-upload:data-remote': '这条是不是已在服务端的旧文件，作者拿它决定要不要重传',
  'highlight:data-case-sensitive': '匹配时区不区分大小写，是查找入参不是外观',
  'loading-bar:data-indeterminate': '不知进度时涓流本身就是表达，不另给一档外观',
  'log:data-at-bottom': '视口贴没贴底，作者拿它决定要不要提示"有新内容"',
  'log:data-sticking': '还粘不粘着底，与上面那一位成对',
  'markdown-stream:data-live': '这一块还在流。看得见的是内容上的 data-caret',
  'masonry:data-sequential': '按序还是按高度填列，是排布入参不是外观',
  'message-feed:data-streaming': '这条消息还在流，气泡本身不随它改样子',
  'bar-code:data-format': '用的哪种码制，是编码入参不是外观：条已经写在 path 里，皮肤不按码制换样子',
  'matrix-code:data-format': '用的哪种码制，是编码入参不是外观：几何本身已经写在 path 里，皮肤不按码制换样子',
  'matrix-code:data-logo': '中心留没留出徽标位。真正挖洞的是 connect 算出来的内联 style',
  'question-flow:data-mode': '提交钮是"继续"还是"发送"，换的是文案不是外观',
  'tabs:data-closable': '这个标签关不关得掉。关的入口是键盘（焦点落在标签上按 Delete / Backspace），库不渲染关闭钮，也就没有随它变的外观',
  'scroll-area:data-dragging': '拖的是滚动条部件，滚块的观感由 scrollbar.css:125 那条画',
  'scroll-area:data-reveal-mode': '露面策略是入参；露不露由 data-state=visible|hidden 表出',
  'scrollbar:data-reveal-mode': '露面策略是入参；露不露由 data-state=visible|hidden 表出',
  'table:data-sortable': '这一列排不排得了序。排序钮不排序时置 hidden，箭头由 data-sort 画',
  'tag-group:data-deletable': '这一枚摘不摘得掉：摘除钮收不收由它自己的 hidden 承载，键盘 Delete / Backspace 路读这一位定夺',
  'tags-input:data-editing': '正在就地编辑：预览（tag 的 root）与编辑框的切换由两边各自的 hidden 承载',
  'tags-input:data-overflowing': '越过上限时 data-at-max 同时为真（前者是 count > max，后者是 count >= max），观感由 control 上的 at-max 描边一并承载，两者不另分档',
  'timer:data-action': '控制钮这一按是开始还是暂停，换的是文案不是外观',
  'tool-call:data-settled': '跑完没跑完看的是状态文字与用时那两格；跑砸了另有 data-error 换描边色',
  'timer:data-controlled': '状态归 value / active 两个 prop 还是归起停按钮，两条通道画出来一模一样',
  'timer:data-countdown': '正计时还是倒计时，数字的排版两者一致',
  'timestamp:data-display': '按日期、时间还是两者一起渲染，换的是文本不是外观',
  'tour:data-last': '走到末步。末步换的是按钮文案不是外观',
}

/** 去掉注释，注释里的选择器不算数。 */
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** 取出所有规则块的选择器串；@ 开头的前奏（@layer / @media / @supports）不算选择器。 */
function selectorLists(css) {
  const out = []
  let buf = ''
  for (const ch of css) {
    if (ch === '{') {
      const prelude = buf.trim()
      buf = ''
      if (prelude && !prelude.startsWith('@'))
        out.push(prelude)
      continue
    }
    if (ch === '}' || ch === ';') {
      buf = ''
      continue
    }
    buf += ch
  }
  return out
}

/**
 * 抹掉 `@media (forced-colors: active)` 的整块正文（换行留着，别的判据的行号不移位）。
 *
 * 那一档里的规则只在系统接管配色时才画，常态渲染下一条都不生效；算进消费面的话，
 * 公共补救层那条 `[data-scope][data-state='checked']` 会把每一个组件的 data-state
 * 都算成「有视觉」，本判据就再也看不出常态下漏画的状态。
 */
function stripForcedColors(css) {
  let out = css
  for (;;) {
    const at = out.search(/@media\s*\(\s*forced-colors\s*:\s*active\s*\)\s*\{/)
    if (at === -1)
      return out
    const open = out.indexOf('{', at)
    let depth = 0
    let end = out.length
    for (let i = open; i < out.length; i++) {
      if (out[i] === '{') {
        depth++
      }
      else if (out[i] === '}') {
        depth--
        if (depth === 0) {
          end = i + 1
          break
        }
      }
    }
    out = out.slice(0, at) + out.slice(at, end).replace(/[^\n]/g, ' ') + out.slice(end)
  }
}

/** 按分隔符切，括号里的不切——:is(a, b) 这类里面的逗号不是选择器分隔。 */
function splitTop(text, sep) {
  const parts = []
  let cur = ''
  let paren = 0
  for (const ch of text) {
    if (ch === '(')
      paren++
    if (ch === ')')
      paren--
    if (paren === 0 && ch === sep) {
      parts.push(cur)
      cur = ''
      continue
    }
    cur += ch
  }
  parts.push(cur)
  return parts.map(s => s.trim()).filter(Boolean)
}

function lineOf(source, index) {
  let line = 1
  for (let i = 0; i < index; i++) {
    if (source[i] === '\n')
      line++
  }
  return line
}

// 发射面：每个组件的 connect 发出了哪些 data-*
const emitted = new Map()
let connectFiles = 0
for (const entry of await readdir(HEADLESS_SRC, { withFileTypes: true })) {
  if (!entry.isDirectory())
    continue
  let names
  try {
    names = await readdir(join(HEADLESS_SRC, entry.name))
  }
  catch {
    continue
  }
  for (const name of names) {
    // 主文件与按部件组拆出去的 `<名>.connect.<组>.ts` 都算这个组件的 connect
    if (!isConnectFile(name))
      continue
    const source = await readConnectFile(join(HEADLESS_SRC, entry.name, name))
    connectFiles++
    for (const match of source.matchAll(RE_DATA_KEY)) {
      if (!emitted.has(entry.name))
        emitted.set(entry.name, new Map())
      const attrs = emitted.get(entry.name)
      if (!attrs.has(match[1]))
        attrs.set(match[1], `${entry.name}/${name}:${lineOf(source, match.index)}`)
    }
  }
}

// 消费面：带 scope 值的规则归那个组件，一个 scope 值都没有的规则对所有组件都算
const scopedConsume = new Map()
const genericConsume = new Set()
let skinFiles = 0
for (const file of (await readdir(STYLES_DIR)).filter(f => f.endsWith('.css')).sort()) {
  skinFiles++
  const css = stripForcedColors(stripComments(await readFile(join(STYLES_DIR, file), 'utf8')))
  for (const list of selectorLists(css)) {
    for (const selector of splitTop(list, ',')) {
      const attrs = [...selector.matchAll(RE_ATTR_IN_SELECTOR)].map(m => m[1]).filter(a => a !== 'data-scope')
      if (attrs.length === 0)
        continue
      const scopes = new Set([...selector.matchAll(RE_SCOPE_VALUE)].map(m => m[1]))
      if (scopes.size === 0) {
        for (const attr of attrs)
          genericConsume.add(attr)
        continue
      }
      for (const scope of scopes) {
        if (!scopedConsume.has(scope))
          scopedConsume.set(scope, new Set())
        for (const attr of attrs)
          scopedConsume.get(scope).add(attr)
      }
    }
  }
}

/** 摘掉 :not(…) 的参数：排除条件里点到的角色是「不是它」，组件不必投影它，规则照样选得中。 */
function withoutNegations(selector) {
  let out = ''
  for (let i = 0; i < selector.length; i++) {
    if (!selector.startsWith(':not(', i)) {
      out += selector[i]
      continue
    }
    let depth = 0
    let j = i + ':not'.length
    for (; j < selector.length; j++) {
      if (selector[j] === '(')
        depth++
      else if (selector[j] === ')' && --depth === 0)
        break
    }
    i = j
  }
  return out
}

/* Family Recipe 选择器按 data-xh-* 角色跨组件生效。只把规则归给确实投影了该组角色的组件；
   若把其中的 data-loading 当成全局消费，会错误宣称所有组件的 loading 都有视觉。
   角色只认选择器里肯定的那几位：兜底字形配方排除另有配方画 ::before 的节点（:not([data-xh-check-mark], …)），
   投影 data-xh-glyph 的组件不必同时投影这些被排除的角色。 */
for (const file of (await readdir(FAMILY_STYLES_DIR).catch(() => [])).filter(f => f.endsWith('.css')).sort()) {
  const css = stripForcedColors(stripComments(await readFile(join(FAMILY_STYLES_DIR, file), 'utf8')))
  for (const list of selectorLists(css)) {
    for (const selector of splitTop(list, ',')) {
      const attrs = [...selector.matchAll(RE_ATTR_IN_SELECTOR)].map(match => match[1]).filter(attr => attr !== 'data-scope')
      const roles = [...withoutNegations(selector).matchAll(RE_ATTR_IN_SELECTOR)].map(match => match[1]).filter(attr => attr.startsWith('data-xh-'))
      if (roles.length === 0)
        continue
      for (const [component, componentAttrs] of emitted) {
        if (!roles.every(role => componentAttrs.has(role)))
          continue
        if (!scopedConsume.has(component))
          scopedConsume.set(component, new Set())
        for (const attr of attrs)
          scopedConsume.get(component).add(attr)
      }
    }
  }
}

const problems = []
const hookAttrSeen = new Set()
const hookSeen = new Set()
let pairs = 0
let alive = 0

for (const [component, attrs] of [...emitted].sort()) {
  for (const [attr, where] of [...attrs].sort()) {
    pairs++
    if (genericConsume.has(attr) || scopedConsume.get(component)?.has(attr)) {
      alive++
      continue
    }
    const key = `${component}:${attr}`
    if (attr in HOOK_ATTRS) {
      hookAttrSeen.add(attr)
      continue
    }
    if (key in HOOKS) {
      hookSeen.add(key)
      continue
    }
    problems.push(`${where} 发了 ${attr}，但 [data-scope='${component}'] 这个作用域里没有一条规则消费它——补一条皮肤规则，或者登记进 HOOKS`)
  }
}

for (const attr of Object.keys(HOOK_ATTRS)) {
  if (!hookAttrSeen.has(attr))
    problems.push(`HOOK_ATTRS 里登着 ${attr}，却没有一对是靠它放行的——名单过期了，删掉这一条`)
}
for (const key of Object.keys(HOOKS)) {
  if (!hookSeen.has(key))
    problems.push(`HOOKS 里登着 ${key}，却没被扫到——属性不发了，或者已经补上规则了，删掉这一条`)
}

if (problems.length > 0) {
  console.error('[check-dead-state-attr] ✗ 状态属性发了没人消费：')
  for (const p of problems)
    console.error(`  ${p}`)
  console.error('\n判据按 (组件, 属性) 算：别的组件有同名规则不算数，那条规则永远选不中这个组件。')
  process.exit(1)
}

console.log(`[check-dead-state-attr] 通过：${connectFiles} 份 connect · ${skinFiles} 份皮肤 · ${pairs} 对（组件, 属性），${alive} 对在本组件作用域内有规则；登记放行 ${pairs - alive} 对（属性级 ${hookAttrSeen.size} 类 · 逐对钩子 ${hookSeen.size} 条）`)
