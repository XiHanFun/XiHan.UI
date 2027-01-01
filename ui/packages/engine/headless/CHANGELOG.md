# @xihan-ui/headless

## 6.4.0

### Minor Changes

- dd45217: **移除** `Icon` 的底框属性 `frame`（取值 `solid`、`subtle`、`outline`、`ghost`），连同状态属性 `data-frame` 与六个覆盖槽 `--xh-icon-frame-size`、`--xh-icon-frame-glyph-size`、`--xh-icon-frame-radius`、`--xh-icon-frame-bg`、`--xh-icon-frame-border`、`--xh-icon-frame-shadow`。图标一律只显示图形本身，颜色用 `tone` 给。升级时删掉 `frame` 与这几个覆盖槽即可；确实需要底座的地方，在图标外面自己包一层带底色的元素。

### Patch Changes

- @xihan-ui/core@6.4.0
  - @xihan-ui/expression@6.4.0
  - @xihan-ui/motion@6.4.0
  - @xihan-ui/pointer@6.4.0
  - @xihan-ui/viz@6.4.0

## 6.3.5

### Patch Changes

- @xihan-ui/core@6.3.5
  - @xihan-ui/expression@6.3.5
  - @xihan-ui/motion@6.3.5
  - @xihan-ui/pointer@6.3.5
  - @xihan-ui/viz@6.3.5

## 6.3.4

### Patch Changes

- @xihan-ui/core@6.3.4
  - @xihan-ui/expression@6.3.4
  - @xihan-ui/motion@6.3.4
  - @xihan-ui/pointer@6.3.4
  - @xihan-ui/viz@6.3.4

## 6.3.3

### Patch Changes

- 714aa3d: **修复** `Combobox` 单选时，输入框只在挂载那一刻填一次选中项的文字：候选比选中值晚到就一直空着，候选改名、宿主换掉或清空选中值、重置表单后也还是旧文字。现在用户没在改字时输入框始终显示选中项的文字，用户改过字就不动、失焦再对齐；受控的 `inputValue` 与 `defaultInputValue` 照旧归调用方。

  **修复** `Combobox` 开了 `allowCustomValue`、候选还没到时，焦点进出一次就把选中值清掉。现在没改过字就不收值；选中值不在候选里时，输入框显示这个值本身。
- Updated dependencies [33366c3]
  - @xihan-ui/core@6.3.3
  - @xihan-ui/expression@6.3.3
  - @xihan-ui/motion@6.3.3
  - @xihan-ui/pointer@6.3.3
  - @xihan-ui/viz@6.3.3

## 6.3.2

### Patch Changes

- 569b38e: **修复** `Drawer` 里内容多时，增删任何节点都会让整块面板重算样式、操作发卡。分没分三段、标题要不要让出关闭钮那块角，改由面板上的 `data-sectioned` 与 `data-closable` 两个标记表达，样式不再用 `:has()` 找部件；排版不变。直接用 `@xihan-ui/headless` 自己渲染抽屉的，要在 `parts` 里如实给出 `body` 与 `closeTrigger` 在不在场，省略按都在场处理。
- e6e77fe: **修复** 条目多的列表增删时不再卡顿：换位与离场改为整批量完再整批改，一次增删只重算几次样式，不随条目数增长；列表自己滚动时，滚在可视范围之外的条目不播换位与离场，直接落到新位置。`Transfer` 搬几百条的列表最明显，`TagsInput`、`TagGroup`、`FieldArray`、`GridList`、`FilterBuilder`、`FileUpload`、`Table`、`Tree`、`Tabs`、`Notification`、`Breadcrumb` 用的是同一套动效，一并受益。
- ed33419: **修复** 只关掉浮层时，借来当触发器的按钮不再变灰：`Tooltip`、`HoverCard`、`ContextMenu` 设了 `disabled`，触发器用 `asChild`（Web Components 为嵌套组件当部件）借用作者的按钮时，按钮会带上触发器的 `data-disabled`，画成禁用的样子却点得动。现在按钮的禁用样子只看按钮自己。
- 272551d: **修复** `Tabs` 的面板里内容多时，增删任何节点都会让整组标签页重算样式、操作发卡。root 里有没有直接放「更多」钮或新增钮，改由根上的 `data-trailing` 标记表达，样式不再用 `:has()` 找钮；排版不变。直接用 `@xihan-ui/headless` 自己渲染标签页的，把「更多」钮或新增钮直接放在 root 里就给 `trailing: true`；省略时看此刻有没有钮要露面（开了 `addable`，或标签带放不下）。
- Updated dependencies [e6e77fe]
- Updated dependencies [ed33419]
  - @xihan-ui/core@6.3.2
  - @xihan-ui/expression@6.3.2
  - @xihan-ui/motion@6.3.2
  - @xihan-ui/pointer@6.3.2
  - @xihan-ui/viz@6.3.2

## 6.3.1

### Patch Changes

- @xihan-ui/core@6.3.1
  - @xihan-ui/expression@6.3.1
  - @xihan-ui/motion@6.3.1
  - @xihan-ui/pointer@6.3.1
  - @xihan-ui/viz@6.3.1

## 6.3.0

### Patch Changes

- 7a26876: **修复** 对话框、弹出卡片一打开就关掉时不派发 `exit-complete`，命令式对话框排在后面的那一个也跟着弹不出来。
- @xihan-ui/core@6.3.0
  - @xihan-ui/expression@6.3.0
  - @xihan-ui/motion@6.3.0
  - @xihan-ui/pointer@6.3.0
  - @xihan-ui/viz@6.3.0

## 6.2.1

### Patch Changes

- d69c390: **修复** 锚点被动画带着走时（所在的对话框还在播进场、抽屉还在滑进来），浮层跟几帧就不再更新，停在动画途中的位置，直到滚动或缩放窗口才归位。现在逐帧跟着锚点走，锚点停住后落在最终位置。
- 6ea2dc1: **修复** `Tour` 在还播着进场动画的容器里打开时（全屏对话框里的设计器一打开就开始引导），遮罩、高亮框与气泡停在动画途中的位置和尺寸，遮罩四周留一圈没变暗。现在三者跟着容器走到动画播完。
- @xihan-ui/core@6.2.1
  - @xihan-ui/expression@6.2.1
  - @xihan-ui/motion@6.2.1
  - @xihan-ui/pointer@6.2.1
  - @xihan-ui/viz@6.2.1

## 6.2.0

### Patch Changes

- 806b728: **修复** `Cascader` 已选了靠后的一项时，打开后各列停在开头，看不见选中的那一条。现在已选路径经过的每一列都滚到路径上的那一项。
- b6d5649: **修复** `Cascader` 的搜索候选滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配，高亮也落在看不见的第一条上。现在搜索词一变列表就回到第一条。
- 52ff9cc: **修复** 直角坐标图用列式数据时，时间轴的自变量里只要有一个缺失值（`NaN`），整张图就抛 `RangeError: Invalid time value`。现在折线、柱与 K 线按 `chart.columns-unsorted` 报出来并进错误态；散点跳过那一行照常画，摘要与键盘导航也不算它，数据表里写 `translations.missingValue`。
- 5069990: **修复** 触屏点按图表不报告按下：直角坐标图、饼图、漏斗图、雷达图、层级图、桑基图与关系图的点击此前只认悬停着的数据，而手指抬起时悬停已经清掉，`datum-press` 不触发，层级图也点不开下一层。现在没有悬停时按点击的位置拾取，粗指针照样按放宽的命中区算。

  **修复** 直角坐标图放大后拖动平移，松手时把按下之前悬停的数据误报成按下。

  **修复** 力导向关系图里用鼠标点一下节点不报告按下，还会让整张图重新排一次。现在挪过 3px 才算拖动、才推动布局。
- e923561: **修复** `Combobox` 的候选列表滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配；虚拟化时会停在新结果的底部。现在每次打字后列表回到第一条；键盘高亮的那一条筛完还在时，仍保证它看得见。
- 806b728: **修复** `Combobox` 打开时列表停在开头，看不见高亮的那一条：已选了靠后的一项，或用上方向键打开落到末条时都是这样。现在打开就滚到它那里。
- 4c3ee66: **修复** `Command` 的结果列表滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配，高亮也落在看不见的第一条上。现在检索串一变列表就回到第一条；宿主远程检索、先清空旧结果再给新结果时也一样。
- c6b1b93: **修复** `parseUnifiedPatch` 把 hunk 里的内容行误认成文件路径：被删的行以 `-- ` 开头（SQL、Lua 的注释）、新增的行以 `++ ` 开头时，补丁里写成 `--- ` 与 `+++ `，此前会改掉这个文件的路径，这一段后面的行也全部丢失。现在先看 hunk 头声明的行数取够没有，没取够的一侧一律按内容行解析。
- ee0e9e2: **修复** `parseUnifiedPatch` 把 `diff -u` 写在路径后面的修改时间留在 `oldPath` 与 `newPath` 里，差异视图的头部会连时间一起显示。现在只取制表符之前的路径。
- 643cc9e: **修复** `parseUnifiedPatch` 把没有 `diff --git` 头的多文件补丁并成一个文件：`diff -u`、`diff -ru` 的输出就是这种格式，此前所有改动都归到一份模型里，路径只剩最后一个文件的。现在一个文件已有 hunk 后再遇到 `--- ` 路径行就另起一份模型。
- 13a5a06: **修复** `ExpressionInput` 绑定值（Vue 的 `v-model:value`、React 的 `value` + `onValueChange`）时打字不弹补全：补全原来按宿主写回之前的旧值取光标处的名字，现在等写回后再取，宿主改写或没收下这次输入时按它留下的值取。
- b41589a: **修复** `ExpressionInput` 的补全列表滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配。现在光标处的名字一变列表就回到第一条；高亮的那条筛完还在时，保证它留在视野里。
- 25bcb84: **修复** 鼠标停在展开的列表上、改用方向键走时，列表一滚动，高亮就被鼠标下面那一条抢回去，走几步退几步。`Menu` 与 `ContextMenu` 在各浏览器里都会出现，`Select`、`Combobox`、`Command`、`Mention`、`ExpressionInput` 与 `Cascader` 的搜索结果出现在 Safari（WebKit）里。现在鼠标没有真的移动就不改高亮；鼠标一动，高亮照常跟到鼠标下面，滚轮滚动后也照常跟随。同时修正两处同因的问题：带子菜单的条目滚到停着的鼠标下面时，子菜单不再自己弹开并把焦点带进去；`Cascader` 开 `expandOnHover` 时，展开的列不再停在鼠标下那一条、与键盘所在的条目对不上。
- b0231f3: **修复** `Mention` 的候选列表滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配。现在查询串一变列表就回到第一条；高亮的那一条筛完还在时，仍保证它看得见。
- 53e6b85: **修复** 悬停展开的 `Menu`：鼠标移入触发按钮后抢在悬停展开之前点开、随即按 Escape 或再点一次收起，菜单会自己再打开。现在菜单一收起，还没到点的悬停展开就作废，鼠标离开再移入才重新计时。
- 2ff1722: **修复** `Menu`、`ContextMenu`、`Menubar` 与 `Cascader` 展开期间，数据更新把焦点所在的条目移走后，焦点掉到页面上、方向键与 Escape 全部失灵；`Menubar` 在 Chromium 里还会整张菜单直接收起。现在焦点交给同一层首个可停留条目，一条都没有时留在浮层里，方向键接着走。带子菜单的条目被移走时同样处理，焦点正在它的子菜单里就回到上一层。`Cascader` 深处那一列的条目被移走时焦点留在本列，已经展开的列不再全部收起。
- a497845: **修复** `Menu` 与 `Menubar` 的长菜单用上方向键打开时，焦点落在末条，菜单却停在开头看不见它；滚动过的菜单收起再打开（含 `ContextMenu`），会停在上次滚到的位置。现在每次打开都露出落焦的那一条，没有落焦条目时从头看起，页面不跟着滚。
- 6a3ad50: **修复** `Select`（`virtual` 或接了 `virtualizer`）与接了 `virtualizer` 的 `TreeSelect` 展开后，用滚轮把焦点所在的行滚出窗口，方向键、回车与按字跳转全部失灵，要按 Escape 重新展开才恢复。现在焦点交给列表本体，滚到的位置保持不动，方向键从原来那一行接着走。展开期间持有焦点的选项被换掉时，焦点同样留在浮层里，不再掉到页面上。
- 806b728: **修复** `Select` 打开时列表停在开头，看不见高亮的那一条：已选了靠后的一项，或用上方向键打开落到末条时都是这样。现在打开就滚到它那里，页面不跟着滚。
- 3f95f70: **修复** `Transfer` 某一侧滚下去之后再搜索，列表停在原来滚到的位置，看不见最前面的匹配。现在被搜索的一侧回到第一条，另一侧不动。
- 602f148: **修复** 接了虚拟滚动的 `Transfer` 一搜索或搬运就报「CollectionVirtualizer.count 必须等于…」：React 下整个组件消失，Vue 与 Web Components 的列表不再跟着变。条数取自面板给出的可见条目，总要等面板渲染完才跟上，所以渲染当时不再核对；按方向键或焦点进入列表时条数仍对不上才报错。搜索之后列表同样回到第一条。
- 806b728: **修复** `TreeSelect` 已选了靠后的节点时，打开后树停在开头，看不见选中的那一行。现在打开就滚到它那里，页面不跟着滚。
- f876dc2: **修复** `TreeSelect` 的树滚下去之后在搜索框里打字，树停在原来滚到的位置，看不见最前面的匹配。现在检索词一变树就回到第一行；已选的那一行不会把列表带走，按下方向键时焦点仍落到它上面。
- 5cd480d: **修复** `Virtualizer` 在用户刚滚走、滚动事件还没到的那一刻调用 `scrollToIndex`，会按旧的滚动位置判断，误以为已经在目标处而不滚。
- 70512bb: **修复** `Virtualizer` 滚下去之后条目总数变少时，React 里会先拿旧窗口渲染一遍：`virtualItems` 带着已经越界的下标，按下标取数据得到 `undefined`，常见写法直接抛错、整块界面消失（例如虚拟化的 `Combobox` 滚到中间再打字筛选）。现在交出的窗口不会越过当前的 `count`。
- Updated dependencies [25bcb84]
- Updated dependencies [53e6b85]
- Updated dependencies [0783dbb]
  - @xihan-ui/core@6.2.0
  - @xihan-ui/expression@6.2.0
  - @xihan-ui/motion@6.2.0
  - @xihan-ui/pointer@6.2.0
  - @xihan-ui/viz@6.2.0

## 6.1.1

### Patch Changes

- d9cd717: **修复** DateRangePicker 不开 `showTime` 时选不出起止同一天的区间：在日历上把同一格点两次、点「今天」这类两端同日的快捷选项，或 `setValue` 给相同的两端，此前都只剩起点、浮层不收起。现在两端都写成那一天，与 `showTime` 下一致。`CalendarRangePicker` 单独使用时不变，同一天仍收成一个值。
- @xihan-ui/core@6.1.1
  - @xihan-ui/expression@6.1.1
  - @xihan-ui/motion@6.1.1
  - @xihan-ui/pointer@6.1.1
  - @xihan-ui/viz@6.1.1

## 6.1.0

### Minor Changes

- 287f388: **新增** NavigationMenu 子级多级嵌套与侧向弹出：面板里的子级可以层层往下带，每一层同时只展开一枝；新属性 `branchPopout`（Web Components 为 `branch-popout`）开启后子级贴着开关行尾一侧弹出一块浮面，悬停即开、离开即收起，行尾空间不够时翻到另一侧。缺省仍是原地展开，当前页所在的那几层随面板一起展开。Escape 一层层往回收。Headless 连接层另有 `branchPath`，`branchValue` 改指最里层展开着的那一枝。

  皮肤体积：`navigation-menu.css` 从 16657 涨到 18704 字节（子级浮面的外观、落位与进退场，多级缩进与弹出态的方向标记）。
- cc5649b: **修复** NavigationMenu 指针从入口划向面板时容易收起：入口与面板之间隔着一段空隙，指针穿过它就离开了整套导航，此前当场收起，只有划得够快才进得了面板。现在指针离开后等 `closeDelay`（新属性，缺省 300ms，Web Components 为 `close-delay`）才收起，期间回到入口、面板或外壳里即撤销，与菜单、悬停卡片同一档；Headless 机器多了 `closing` 状态与 `POINTER.ENTER` / `POINTER.LEAVE` 事件。

  **修复** NavigationMenu 面板装在共享外壳 `viewport` 里时键盘进不了面板：外壳在文档序上排在整条列表之后，Tab 从展开的入口直接跳到下一个入口。现在按「面板紧跟入口」的顺序走：Tab 从入口进面板、走完面板到下一项，Shift+Tab 反过来，走出导航的那一下交给浏览器。
- e4078ad: **新增** Transfer 分组全选：条目可写 `group` 声明所属分组，新部件 `group-select-all-trigger`（Vue / React 的 `XhTransferGroupSelectAllTrigger`）是分组标题行的三态勾选钮，组名写在它里面，只勾选或取消本组在本侧可见且未禁用的条目；它不进 Tab 序列、按下不抢焦点，只是指针的快捷入口、对读屏隐藏（listbox 里只许有选项与分组），三态落在 `data-state` 上；读屏与键盘上焦点条目所在的组由 `Ctrl+Shift+A` / `Cmd+Shift+A` 切换，组名经分组的 `aria-labelledby` 报出。Headless 连接层另有 `groupCheckState(side, group)` 与 `toggleGroup(side, group)`。有组首的分组里，组员像树的子级一样缩进一级，方框落在组名底下。

### Patch Changes

- 5e4337c: **修复** BackTop `size` 的类型说明把三档直径写成 32 / 40 / 48px，实际是 28 / 40 / 44px（sm / lg 取控件盒档，md 取浮钮档），现与皮肤一致。
- 7a84c9c: **修复** 图表组件与 Sparkline 的 `locale` 类型说明与 CEM 描述写成「数字、日期格式与内建文案的语言」，实际 `locale` 只决定数字与日期的格式，内建文案的语言由 `translations` 与全局语言包决定，现已与行为一致。
- 86f9bda: **修复** 两处类型说明与实现不符：`Diagnostics.setDedupe` 的去重键还含 `message`，同一 code 下文案不同的两条都会报；日历族的 `timeZone` 只用来判定「今天」（今天的标记、没有值时首屏落在哪个月），日期文案本身不带时区、不受它影响。行为未变。
- 2893919: **修复** 九份键盘规格表的 `source` 指向 W3C 站点上已不存在的页面或锚点：`anchorKeyboard` 改指 APG 的导航地标示例，`separatorKeyboard` 改指 WAI-ARIA 1.2 的 `separator` 角色，`emptyStateKeyboard` 与 `spinnerKeyboard` 改指 WAI-ARIA 1.2 的 `aria-live` 属性；`tableKeyboard`、`heatmapKeyboard`、`tagGroupKeyboard` 改指 APG 网格模式的数据网格一节，`gridListKeyboard` 改指布局网格一节；`pinInputKeyboard` 改指 HTML 标准的文本输入框。组件页「无障碍」一节的交互模式随之更新。
- a5f9d4f: **修复** NavigationMenu 侧向弹出的子级换枝慢：指针从弹出着的一行停到同层另一行、或回到面板里别的行，此前都要等满 300ms 的收起延时才换过去。现在只等 100ms 的悬停意图；指针正斜着赶往刚离开的那块子级（落点在离开点与子级围出的安全三角里）时才改等停滞上限，途中每动一下都续上，出了三角即回到悬停意图，与菜单的子菜单同一套判据。Headless 机器多了 `BRANCH.EXIT` 事件，`BRANCH.HOVER` 带上指针落点。

  **修复** NavigationMenu 侧向弹出时开关的箭头不随开合转向：弹出着的那一行箭头现在掉头朝行首，与原地展开时转向下方同一个意思。
- 73ccd8d: **修复** TimePicker 多选时用 Enter / Space 按下「添加」：收完这一个钮就变禁用、不会再来 keyup，按压面此前一直留着。现在「添加」按不下去时由机器当场松开，与清空钮没东西可清时同一个处理。
- Updated dependencies [86f9bda]
- Updated dependencies [0e376ac]
- Updated dependencies [c822c5d]
- Updated dependencies [9382d26]
- Updated dependencies [2afe5b9]
  - @xihan-ui/core@6.1.0
  - @xihan-ui/pointer@6.1.0
  - @xihan-ui/expression@6.1.0
  - @xihan-ui/motion@6.1.0
  - @xihan-ui/viz@6.1.0

## 6.0.1

### Patch Changes

- @xihan-ui/core@6.0.1
- @xihan-ui/motion@6.0.1
- @xihan-ui/pointer@6.0.1
- @xihan-ui/viz@6.0.1
- @xihan-ui/expression@6.0.1

## 6.0.0

### Major Changes

- 6210ac5: **破坏性** CalendarRangePicker 与 DateRangePicker 的「区间可以跨过不可选的日子」从 `allowsNonContiguousRanges` 改叫 `allowNonContiguousRanges`：全库需要宾语的能力开关都写成 `allowX`（`allowCustomValue`、`allowOverflow`、`allowRowDrop`），只有这一处多了个 s。

  | 旧名                                                                       | 新名                                                                                |
  | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
  | `allowsNonContiguousRanges`（WC attribute `allows-non-contiguous-ranges`） | `allowNonContiguousRanges`（Vue 模板与 WC attribute `allow-non-contiguous-ranges`） |

- c60876a: **改动** Anchor 的 `collection` 改为只收 `{ value, label? }` 对象（`value` 是目标区块的 id，`label` 缺省回退为 id），不再收 id 字符串：原来写 `['intro', 'usage']` 的改成 `[{ value: 'intro' }, { value: 'usage' }]`。

  **新增** 只给 `collection` 时按标准结构铺出目录：`nav` 里一个列表，每条一个链接，末尾是指示条；观察器照旧按这份清单查目标区块。headless 新增 `anchorStructure`、`AnchorNode`、`AnchorNodeMeta` 与 api 的 `collection`。

- 6c29d33: **破坏性** Approval 的超时从 `timeoutMs` 改叫 `timeout`：全库四十多个毫秒时长都不带单位后缀（Clipboard 的 `timeout`、Notification 的 `duration`、Tooltip 的 `openDelay`），只有它带。单位仍是毫秒，不设就不计时。

  | 旧名                                     | 新名                                |
  | ---------------------------------------- | ----------------------------------- |
  | `timeoutMs`（WC attribute `timeout-ms`） | `timeout`（WC attribute `timeout`） |

- fbfbfc8: **破坏性** AvatarGroup 的展示上限从 `max` 改叫 `maxVisible`，与 Notification 的 `maxVisible` 同名；根上照旧写 `data-max`，裁剪与计数仍由作者完成。

  | 旧名                        | 新名                                                  |
  | --------------------------- | ----------------------------------------------------- |
  | `max`（WC attribute `max`） | `maxVisible`（Vue 模板与 WC attribute `max-visible`） |

- 9f50e33: **变更** 仅图标按钮（`iconOnly`）的缺名提醒改到挂载后读真实节点：根上的 `aria-label` / `aria-labelledby` / `title`，或按钮里除去 `aria-hidden` 的部分有文字（放一段视觉隐藏的文字即可），都算有名字。提醒改走诊断通道，新码 `button.missing-name`，生产构建不报。headless 的 `ButtonSchema` 撤掉只为这条提醒而设的 `ariaLabel` / `ariaLabelledby` 两个 prop，属性本身照旧由宿主写在根节点上。
- 37e7f53: **破坏性** 按值着色的图表标记上「落在色阶哪一段」的状态属性从缩写 `data-seg` 改叫 `data-stop`（取值仍是 `low` / `high`），不与 DateField 的 `data-segment` 只差一截。CartesianChart、FunnelChart、HierarchyChart 的标记与提示框色块同改；自己写选择器读这一位的要跟着改。

  | 旧名                       | 新名                        |
  | -------------------------- | --------------------------- |
  | `data-seg="low" \| "high"` | `data-stop="low" \| "high"` |

- 83c4c1f: **破坏性** 八个图表的取数在途从 `pending` 改叫 `loading`，与 Select、Table、Tree 等 19 个组件同一个名字；`pending` 只留给 Dialog、Drawer、Popconfirm 的确认门（异步确认进行中）。行为不变：首次取数、手里还没有数据时空态转圈，之后重取保留上一帧并淡下去，根上 `aria-busy`。

  | 旧名                                                                                                                                       | 新名                                |
  | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
  | CartesianChart、PieChart、FunnelChart、RadarChart、SankeyChart、GraphChart、HierarchyChart、Heatmap 的 `pending`（WC attribute `pending`） | `loading`（WC attribute `loading`） |
  | 令牌 `--xh-chart-pending-alpha`                                                                                                            | `--xh-chart-loading-alpha`          |

- 54ad5e7: **破坏性** CheckboxGroup 的选中数上下限从 `min / max` 改叫 `minSelected / maxSelected`，与 Select、Combobox、Cascader、TreeSelect、QuestionFlow 的选中数上限同名；裸 `min / max` 留给 NumberField、Slider 这类数值的上下限。

  | 旧名                        | 新名                                                    |
  | --------------------------- | ------------------------------------------------------- |
  | `min`（WC attribute `min`） | `minSelected`（Vue 模板与 WC attribute `min-selected`） |
  | `max`（WC attribute `max`） | `maxSelected`（Vue 模板与 WC attribute `max-selected`） |

- d152239: **破坏性** Citation 预览卡上收起钮的部件从 `dismiss-trigger` 改叫 `close-trigger`，与 Alert、Dialog、Popover、Tag 等收起一个面的按钮同名；它收起的是预览卡，之后还会再打开，不是从集合里删掉条目。

  | 旧名                                                                   | 新名                                              |
  | ---------------------------------------------------------------------- | ------------------------------------------------- |
  | 部件 `dismiss-trigger`（WC 作者结构 `data-xh-part="dismiss-trigger"`） | `close-trigger`（`data-xh-part="close-trigger"`） |
  | `api.getDismissTriggerProps()`                                         | `api.getCloseTriggerProps()`                      |
  | `--xh-citation-dismiss-trigger-radius`                                 | `--xh-citation-close-trigger-radius`              |

- c39733b: **破坏性** CodeView 折叠态的变化回调从 `onClampToggle` 改叫 `onClampedChange`：受控值叫 `clamped`，它的变化事件就该是 `on<值>Change`，与全库 `value / onValueChange`、`open / onOpenChange` 同形。

  | 旧名                                                           | 新名                                                                 |
  | -------------------------------------------------------------- | -------------------------------------------------------------------- |
  | `onClampToggle`（Vue `@clamp-toggle`，WC 事件 `clamp-toggle`） | `onClampedChange`（Vue `@clamped-change`，WC 事件 `clamped-change`） |
  | 类型 `CodeViewClampToggleDetails`                              | `CodeViewClampedChangeDetails`                                       |

- 75f76b0: **破坏性** CodeView 的文件名从 `filename` 改叫 `fileName`（多词驼峰，与 DownloadTrigger 一致），部件 `filename` 随之改成 `file-name`，连带部件组件、取值方法与覆盖槽。

  | 旧名                                            | 新名                                              |
  | ----------------------------------------------- | ------------------------------------------------- |
  | `filename`（WC attribute `filename`）           | `fileName`（Vue 模板与 WC attribute `file-name`） |
  | 部件 `filename`（WC `data-xh-part="filename"`） | `file-name`                                       |
  | `XhCodeViewFilename`、`XhCodeViewFilenameProps` | `XhCodeViewFileName`、`XhCodeViewFileNameProps`   |
  | `api.filename`、`api.getFilenameProps()`        | `api.fileName`、`api.getFileNameProps()`          |
  | `--xh-code-view-filename-fg`                    | `--xh-code-view-file-name-fg`                     |

- d43e8b4: **ColorPicker 的清空钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 清空钮的属性表改用共享的 `clearTriggerProps`，与下拉、日期与时间选择器等内嵌清空钮同一份；按住途中值被清空、改成多选或常驻形态、`clearable` 写成 `false` 时随之松开。浮层收起只松开取色按钮，不碰字段盒里的清空钮。

  **破坏性：`ColorPickerSchema` 的按压通道改为带键。** context `pressed` 由 `boolean` 改为 `ColorPickerPressedKey | null`（`'clear' | 'eye-dropper'`）；事件 `PRESS.START` / `PRESS.END` 必须带 `key`，`PRESS.START` 可带 `disabled`；新增守卫 `canPress`，新增导出类型 `ColorPickerPressedKey`。直接向机器派发按压事件或读 `pressed` 的使用者需按新形状改写。三端公开 props、事件与部件不变。

- cea471e: **破坏性** `isTypingTarget`（按键落点是不是正在打字的地方）从 `@xihan-ui/headless` 挪到 `@xihan-ui/core/hotkey`，与 `matchesHotkey`、`formatHotkey` 同一个子入口：自己装快捷键监听时这几个总是一起用，不必为了它再引 headless。判据不变。

  | 旧写法                                                | 新写法                                                   |
  | ----------------------------------------------------- | -------------------------------------------------------- |
  | `import { isTypingTarget } from '@xihan-ui/headless'` | `import { isTypingTarget } from '@xihan-ui/core/hotkey'` |

- 1435717: **破坏性** Drawer 贴哪条边从 `side` 改叫 `placement`，与 26 个组件的方位同一个名字；投影到 root 与 content 上的 `data-side` 随之改成 `data-placement`（`data-side` 在 DiffView、Transfer、Pagination 里各指别的东西）。取值不变：`'top' | 'right' | 'bottom' | 'left'`，缺省 `right`。

  | 旧名                                                   | 新名                                           |
  | ------------------------------------------------------ | ---------------------------------------------- |
  | `side`（WC attribute `side`）                          | `placement`（WC attribute `placement`）        |
  | 根插槽与 Api 上的 `side`                               | `placement`                                    |
  | 类型 `DrawerSide`、常量 `DRAWER_DEFAULT_SIDE`          | `DrawerPlacement`、`DRAWER_DEFAULT_PLACEMENT`  |
  | 自写样式里的 `[data-scope='drawer'][data-side='left']` | `[data-scope='drawer'][data-placement='left']` |

- 1a44fc8: **破坏性** Editable 的「输入框宽度跟着内容走」从 `autoResize` 改叫 `autoSize`，与 TextField、ExpressionInput 同一个词；投影到输入框上的 `data-auto-resize` 随之改成同名的 `data-auto-size`。

  | 旧名                                                     | 新名                                      |
  | -------------------------------------------------------- | ----------------------------------------- |
  | `autoResize`（WC attribute `auto-resize`）               | `autoSize`（WC attribute `auto-size`）    |
  | 自写样式里的 `[data-scope='editable'][data-auto-resize]` | `[data-scope='editable'][data-auto-size]` |

- 9dcc6f9: **破坏性** Cascader 与 FloatButton 的展开方式从枚举 `expandTrigger: 'click' | 'hover'` 改成布尔 `expandOnHover`，与 Menu 的 `openOnHover`、Combobox 的 `openOnClick`、Tree 的 `expandOnClick` 同构。缺省仍是点击展开；类型 `CascaderExpandTrigger`、`FloatButtonExpandTrigger` 一并删掉。

  | 旧写法                                                           | 新写法                                                       |
  | ---------------------------------------------------------------- | ------------------------------------------------------------ |
  | `expandTrigger="hover"`（WC attribute `expand-trigger="hover"`） | `expandOnHover`（Vue 模板与 WC attribute `expand-on-hover`） |
  | `expandTrigger="click"` / 不写                                   | 不写                                                         |

- 8d11354: **破坏性** FieldArray 的行数上下限从 `min / max` 改叫 `minItems / maxItems`：条数上下限一律叫 `<min|max><对象>`，裸 `min / max` 留给数值的上下限（行里常放的 NumberField 就用它们，同一段模板里两种意思挨着最容易写错）。

  | 旧名                        | 新名                                              |
  | --------------------------- | ------------------------------------------------- |
  | `min`（WC attribute `min`） | `minItems`（Vue 模板与 WC attribute `min-items`） |
  | `max`（WC attribute `max`） | `maxItems`（Vue 模板与 WC attribute `max-items`） |

- 091fa9e: **破坏性** FieldArray 的换序开关从 `movable` 改叫 `reorderable`，与 Tabs 的 `reorderable`、Table 的 `rowReorderable`、Tree 的 `nodeReorderable` 同一个词；根上的状态属性随之改名。

  | 旧名                                | 新名                                        |
  | ----------------------------------- | ------------------------------------------- |
  | `movable`（WC attribute `movable`） | `reorderable`（WC attribute `reorderable`） |
  | `api.movable`                       | `api.reorderable`                           |
  | `data-movable`                      | `data-reorderable`                          |

- 2b3a6e2: **破坏性** FileUpload 接不接受拖放的布尔开关从 `allowDrop` 改叫 `droppable`：`allow<对象>Drop` 留给 Table、Tree 那种「这一次落点许不许」的校验函数，同名不同型容易写错。缺省仍是 true。

  | 旧名                                     | 新名                                    |
  | ---------------------------------------- | --------------------------------------- |
  | `allowDrop`（WC attribute `allow-drop`） | `droppable`（WC attribute `droppable`） |

- a66f10f: **破坏性** Grid 的列数从 `cols` 改叫 `columns`，与 Descriptions、Masonry、Form、Table、Heatmap、MatrixCode、FieldArray 同一个词；投影的 `data-cols` 与逐档的 `data-cols-sm / -md / -lg / -xl` 随之改成 `data-columns` 一族（与 Form 的网格排布一致）。取值不变：1 至 12 的整数，或按断点写的对象。

  | 旧名                                                                | 新名                                                         |
  | ------------------------------------------------------------------- | ------------------------------------------------------------ |
  | `cols`（WC attribute `cols`）                                       | `columns`（WC attribute `columns`）                          |
  | 类型 `GridCols`、`GridColsByBreakpoint`                             | `GridColumns`、`GridColumnsByBreakpoint`                     |
  | 自写样式里的 `[data-scope='grid'][data-cols='3']`、`[data-cols-md]` | `[data-scope='grid'][data-columns='3']`、`[data-columns-md]` |

- bcd2cde: **破坏性** GridList 的行与行内部件改用布尔 `data-selected` 表达选中，与 Table、Tree、TagGroup 的行一致；此前写的是 `data-state="checked" | "unchecked"`，和删掉的行退场用的 `data-state="closed"` 挤在同一个属性上。行首的勾选标记照旧走 `data-state="checked"`。自己写选择器读行选中态的，把 `[data-state='checked']` 换成 `[data-selected]`。

  | 旧写法                                    | 新写法                        |
  | ----------------------------------------- | ----------------------------- |
  | 行 `data-state="checked"` / `"unchecked"` | `data-selected`（选中时出现） |

- 98e36bb: **破坏性** Grid 的格线与 Table 的列间竖线从 `ruled` 改叫 `split`：Layout、List、PageHeader 画分隔线都叫 `split`，这两处投影的也早就是 `data-split`，只有 prop 名没跟上。

  | 旧名                                           | 新名                            |
  | ---------------------------------------------- | ------------------------------- |
  | Grid、Table 的 `ruled`（WC attribute `ruled`） | `split`（WC attribute `split`） |
  | `--xh-grid-ruled-padding`                      | `--xh-grid-split-padding`       |

- 8435b23: **破坏性** ButtonGroup 与 ToggleGroup 自动在相邻项之间画分隔线的开关从 `separators` 改叫 `split`，与 Layout、List、PageHeader、Grid、Table 画分隔线的 `split` 同一个名字。缺省仍是开着。

  | 旧名                                      | 新名                            |
  | ----------------------------------------- | ------------------------------- |
  | `separators`（WC attribute `separators`） | `split`（WC attribute `split`） |
  | `api.separators`                          | `api.split`                     |

- 38d423e: **破坏性** headless 总导出收回 290 个不带组件名的泛名（`closestThumb`、`equalSizes`、`isAtMax` 这类）：它们是 connect 内部用的纯函数与中间类型，三千多个名字挤在同一个命名空间里，看不出属于哪个组件，四个设计器与应用也都没用到。总导出从此只放带组件名或登记过短前缀的名字，新加的由 `check-headless-export-names` 拦住。确实要用其中哪个，提 issue，改成带组件名的名字再导出。

  | 组件              | 收回的名字                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
  | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | anchor            | `resolveActiveAnchor`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
  | bar-code          | `BarEncodeOptions`、`BarSymbol`、`BarText`、`gs1CheckDigit`、`upceExpand`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
  | carousel          | `normalizeSlideCount`、`normalizeSlidesPerMove`、`normalizeSlidesPerPage`、`resolveAutoplayInterval`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
  | types             | `HeadlessComponent`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
  | checkbox-group    | `resolveCheckedState`、`toggleAllValues`、`toggleItemValue`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
  | code-view         | `parseLineRanges`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
  | date-field        | `BlockOptions`、`DATE_SEGMENT_LABEL`、`DATE_SEGMENT_PLACEHOLDER`、`DateDayPeriod`、`DateDigitResult`、`DateSegmentOptions`、`DateSegmentRange`、`DateSegments`、`DateTypingBuffer`、`ISO_WEEKS_MAX`、`QUARTERS_IN_YEAR`、`applyDayPeriod`、`applySegmentDigit`、`blockRange`、`blocksFilled`、`blocksReference`、`blocksToIso`、`clampSegment`、`compareDateSegments`、`constrainBlocks`、`constrainSegments`、`dateSegmentGroupChildren`、`dateSegmentOrder`、`dateSegmentRange`、`dateSegmentText`、`granularitySegments`、`hasSegmentSet`、`hasTimeSegment`、`isMetaSegment`、`isoToBlocks`、`isoToSegments`、`localeDateOrder`、`monthToQuarter`、`normalizeSegmentSet`、`parseBoundary`、`parseIsoSegments`、`pickBlocks`、`quarterToMonth`、`resolveSegmentSet`、`resolveTwoDigitYear`、`sameSegments`、`segmentMaxDigits`、`segmentsToIso`、`segmentsToValue`、`splitDayPeriod`、`stepSegment`、`toValueString`、`todaySegments`、`wrapSegment` |
  | date-range-picker | `compareDateRangeEnds`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
  | diff-view         | `ComputeTextDiffOptions`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
  | download-trigger  | `resolveDownloadData`、`resolveDownloadFileName`、`saveDownload`、`toDownloadBlob`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
  | editable          | `submitsOnEnter`、`submitsOnLeave`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
  | expression-input  | `ExpressionCompletionInput`、`applyExpressionCompletion`、`collectExpressionCompletions`、`expressionLineColumn`、`expressionSegments`、`expressionSignature`、`expressionWordAt`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
  | file-upload       | `FileRejectReason`、`FileValidationOptions`、`acceptAttr`、`acceptsFile`、`normalizeAccept`、`normalizeMaxConcurrentUploads`、`normalizeMaxFiles`、`sameFiles`、`sameRemoteFiles`、`validateFiles`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
  | filter-builder    | `FilterConditionIssue`、`FilterOperandControl`、`FilterOperandShape`、`FilterOperandSource`、`FilterParameterRef`、`canAddFilterGroup`、`changeFilterField`、`changeFilterOperand`、`changeFilterOperator`、`compatibleFilterParameters`、`createFilterCondition`、`createFilterGroup`、`emptyFilter`、`filterConditionIssue`、`filterGroupDepth`、`filterNodeAt`、`filterNodeKey`、`filterOperandShape`、`filterOperatorsFor`、`insertFilterNode`、`isCaseOperator`、`isParameterRef`、`moveFilterNode`、`numberFilterConditions`、`removeFilterNode`、`reshapeOperand`、`updateFilterNode`                                                                                                                                                                                                                                                                                                                                                           |
  | form              | `CompileFormPatternOptions`、`CompiledFormPattern`、`runFieldRules`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
  | format-input      | `draftFromFormat`、`emptyFormatDraft`、`formatFromDraft`、`formatPreview`、`formatSample`、`sameFormat`、`switchDecimalsMode`、`switchFormatKind`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
  | grid              | `NormalizedGridTier`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
  | image             | `resolveFallbackDelay`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
  | image-cropper     | `CROP_HANDLES`、`CropConstraints`、`CropProjection`、`EMPTY_CROP_RECT`、`UNKNOWN_IMAGE_SIZE`、`moveCropRect`、`normalizeCropRect`、`parseCropRect`、`resizeCropRect`、`resolveAspectRatio`、`sameCropFlip`、`sameCropRect`、`sameCropSize`、`screenStepToImage`、`serializeCropRect`、`unprojectDelta`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
  | json-viewer       | `JsonSearchResult`、`flattenJson`、`formatJsonSource`、`jsonChildPath`、`jsonSearch`、`jsonSearchQuery`、`jsonValueText`、`jsonValueType`、`tokenizeJsonText`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
  | markdown-stream   | `MARKDOWN_INLINE_ATTR`、`MarkdownInline`、`isLiveMarkdownBlock`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
  | matrix-code       | `AztecEncodeOptions`、`AztecMatrix`、`DM_SYMBOLS`、`DmEncodeOptions`、`DmMatrix`、`DmSymbol`、`Pdf417EncodeOptions`、`Pdf417Level`、`Pdf417Matrix`、`QR_MAX_VERSION`、`QrEncodeOptions`、`QrLevel`、`QrMatrix`、`ReedSolomon`、`aztecEncode`、`createReedSolomon`、`dmCapacity`、`dmEncode`、`pdf417EccCount`、`pdf417Encode`、`pdf417Pattern`、`pdf417RecommendedLevel`、`qrAlignmentPositions`、`qrCapacityBytes`、`qrEncode`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
  | pagination        | `buildPageItems`、`buildPageSequence`、`normalizeCount`、`normalizePageSize`、`pageRangeOf`、`pageSizeOptionsOf`、`totalPagesOf`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
  | pin-input         | `firstEmptyPinIndex`、`isPinComplete`、`padPinValue`、`pinFocusTarget`、`pinLength`、`samePinValue`、`sanitizePin`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
  | progress          | `defaultSegmentValueText`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
  | question-flow     | `canAdvanceQuestion`、`clampQuestionIndex`、`questionSelectionLimits`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
  | side-nav          | `accordionSiblings`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
  | signature-pad     | `pathFromPoints`、`simulatedPressure`、`strokeRadius`、`strokesToPaths`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
  | slider            | `AxisOptions`、`TrackRect`、`closestThumb`、`displayPercent`、`normalizeMarkValues`、`percentToValue`、`pointToValue`、`rangeExtent`、`setThumbValue`、`shiftThumbValues`、`snapToMarkValues`、`snapToStep`、`stepMarkValue`、`thumbBounds`、`valueToPercent`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
  | splitter          | `PanelConstraint`、`equalSizes`、`isCollapsed`、`normalizeSizes`、`panelConstraint`、`panelConstraints`、`panelCount`、`panelRange`、`resizePanels`、`roundSize`、`setBoundarySize`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
  | steps             | `StepNodeMeta`、`clampStep`、`normalizeStepCount`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
  | table             | `MeasuredRow`、`PREFIX_COLUMN_ID`、`canOwnChildren`、`columnDragRects`、`columnMoveCommand`、`columnMoveIntentFromKey`、`draggableColumnIds`、`isSelfOrDescendantRow`、`orderColumnIds`、`rowGroupRects`、`rowReorderReason`、`toColumnPreferenceIndex`、`treeRowIntentFromKey`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
  | tag-group         | `normalizeTagSelection`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
  | tags-input        | `TagsAppendOptions`、`TagsAppendResult`、`appendTags`、`editRejection`、`isAtMax`、`isOverflow`、`normalizeTag`、`normalizeTags`、`sameTags`、`splitTags`、`tagsDelimiter`、`tagsDelimiters`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
  | text-field        | `clampToMaxLength`、`fitToMaxLength`、`isAtLimit`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
  | time-field        | `TimeDayPeriod`、`TimeDraft`、`appendSegmentDigit`、`clearTimeSegment`、`cycleTimeSegment`、`dayPeriodLabel`、`emptyTimeDraft`、`formatTimeValue`、`isTimeOutOfRange`、`resolveHourCycle`、`resolveTimeDraft`、`sameTimeDraft`、`segmentNumber`、`segmentRange`、`setTimeDayPeriod`、`setTimeSegment`、`timeSegmentText`、`timeSegments`、`to12Hour`、`to24Hour`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
  | time-range-picker | `trimTimeRangeHoles`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
  | timestamp         | `formatRelativeTime`、`formatTimePattern`、`toTimeDate`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
  | tool-call         | `toneOfToolCallPhase`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
  | tree              | `expandableBranches`、`isSelfOrDescendant`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
  | virtualizer       | `CollectionVirtualizerFocusOptions`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

- b81f4e2: **破坏性** 悬停开合的延时统一叫 `openDelay / closeDelay`，接替窗口叫 `skipDelay`。此前 Tooltip、HoverCard、Citation、Pagination 用 `openDelay / closeDelay`，Menu 用 `hoverOpenDelay / hoverCloseDelay`，NavigationMenu 用 `delayDuration`，接替窗口带着 `…Duration` 后缀。

  | 组件                                               | 旧名                                                                                | 新名                                                          |
  | -------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
  | Menu                                               | `hoverOpenDelay` / `hoverCloseDelay`（WC `hover-open-delay` / `hover-close-delay`） | `openDelay` / `closeDelay`（WC `open-delay` / `close-delay`） |
  | NavigationMenu                                     | `delayDuration`（WC `delay-duration`）                                              | `openDelay`（WC `open-delay`）                                |
  | Tooltip、TooltipProvider、Citation、NavigationMenu | `skipDelayDuration`（WC `skip-delay-duration`）                                     | `skipDelay`（WC `skip-delay`）                                |

- 5f53ffb: **破坏性** InfiniteScroll「该取下一页了」的通知从 `onLoad` 改叫 `onLoadMore`：旧名与原生 `load` 事件同名，Web Components 上列表里图片冒泡上来的 `load` 会混进来，React 的根也因此占掉了原生 `onLoad`。

  | 旧名                                    | 新名                                                  |
  | --------------------------------------- | ----------------------------------------------------- |
  | `onLoad`（Vue `@load`，WC 事件 `load`） | `onLoadMore`（Vue `@load-more`，WC 事件 `load-more`） |

- 2741fa7: **破坏性** Kbd 暂停监听的开关从正向的 `enabled`（缺省 true）改成 `disabled`（缺省 false）：全库其余 76 个组件都用 `disabled`，只有它反着写。`api.enabled` 仍报「监听此刻是否生效」（开了 `register` 且没写 `disabled`）。

  | 旧写法                                              | 新写法                                |
  | --------------------------------------------------- | ------------------------------------- |
  | `enabled={false}`（WC attribute `enabled="false"`） | `disabled`（WC attribute `disabled`） |
  | 不写 / `enabled`                                    | 不写                                  |

- 9f13144: **破坏性** Kbd 的热键事件改成一词写法 `hotkey`，与 `@xihan-ui/core/hotkey` 的 `formatHotkey`、`matchesHotkey`、`HotkeySegment` 一致。

  | 旧名                           | 新名       |
  | ------------------------------ | ---------- |
  | `onHotKey`（React / headless） | `onHotkey` |
  | Vue `@hot-key`                 | `@hotkey`  |
  | Web Components 事件 `hot-key`  | `hotkey`   |

- 3786a5b: **破坏性** Layout 侧栏跨过断点的通知从 `onSiderBreakpoint` 改叫 `onSiderBreakpointChange`：变化事件一律 `on<X>Change`，旧名与 `siderBreakpoint` 这个 prop 只差一个 on，读起来像在设断点。`siderBreakpoint` 与它的 attribute `sider-breakpoint` 不变。

  | 旧名                                                                       | 新名                                                                                           |
  | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
  | `onSiderBreakpoint`（Vue `@sider-breakpoint`，WC 事件 `sider-breakpoint`） | `onSiderBreakpointChange`（Vue `@sider-breakpoint-change`，WC 事件 `sider-breakpoint-change`） |
  | 类型 `LayoutSiderBreakpointDetails`                                        | `LayoutSiderBreakpointChangeDetails`                                                           |

- d790f83: **破坏性** LoadingBar 的起步值从 `minimum` 改叫 `startValue`：它是开始加载时先跳到的那个进度（缺省 8），不是下限，`minimum` 读起来像全库通用的 `min`。命令式服务的入参同名改。

  | 旧名                                                        | 新名                                                     |
  | ----------------------------------------------------------- | -------------------------------------------------------- |
  | `minimum`（WC attribute `minimum`）                         | `startValue`（Vue 模板与 WC attribute `start-value`）    |
  | `createLoadingBarService({ minimum })`                      | `createLoadingBarService({ startValue })`                |
  | 常量 `LOADING_BAR_MINIMUM`、函数 `resolveLoadingBarMinimum` | `LOADING_BAR_START_VALUE`、`resolveLoadingBarStartValue` |

- d3dec6b: **破坏性** Log 的两个状态属性改名，免得与只差词尾的同族属性混淆：ANSI 暗淡段（SGR 2）从 `data-dim` 改叫 `data-faint`（与图表、Tour 的 `data-dimmed` 只差一个词尾，意思却不同）；接了虚拟滚动的视口从 `data-virtualized` 改叫 `data-xh-virtualized`，与 Listbox、Transfer 同一个名字。自己写选择器读这两位的要跟着改。

  | 旧名                             | 新名                  |
  | -------------------------------- | --------------------- |
  | segment 上的 `data-dim`          | `data-faint`          |
  | viewport 上的 `data-virtualized` | `data-xh-virtualized` |

- 72841ec: **破坏性** Notification 每个位置最多同时显示几条从 `max` 改叫 `maxVisible`：它是展示上限，不是数值上限，条数上限一律叫 `max<对象>`。根组件、命令式服务的入参与预设缺省值一并改。

  | 旧名                                          | 新名                                                        |
  | --------------------------------------------- | ----------------------------------------------------------- |
  | `max`（WC attribute `max`）                   | `maxVisible`（Vue 模板与 WC attribute `max-visible`）       |
  | `createNotificationService({ max })`          | `createNotificationService({ maxVisible })`                 |
  | `NOTIFICATION_PRESETS.card.max`、`.toast.max` | `NOTIFICATION_PRESETS.card.maxVisible`、`.toast.maxVisible` |

- f45a6e5: **破坏性** 通知服务的 headless 控制器从 `Feedback*` 改叫 `Notification*`，与 `createDialogServiceController`、`createLoadingBarServiceController` 和适配器侧的 `createNotificationService` 对上；标题规则并进同一个文件，不再放在 shared 里。

  | 旧名                                                                                              | 新名                                                                                                          |
  | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
  | `createFeedbackServiceController`                                                                 | `createNotificationServiceController`                                                                         |
  | `FeedbackServiceController`、`FeedbackServiceControllerOptions`、`FeedbackServiceControllerState` | `NotificationServiceController`、`NotificationServiceControllerOptions`、`NotificationServiceControllerState` |
  | `FeedbackServiceQueue`、`FeedbackServiceRecord`                                                   | `NotificationServiceQueue`、`NotificationServiceRecord`                                                       |
  | `resolveFeedbackServiceTitle`、`FeedbackServiceTitleRecord`                                       | `resolveNotificationServiceTitle`、`NotificationServiceTitleRecord`                                           |

- dced220: **破坏性** DatePicker、TimePicker、ColorPicker、CalendarPicker 的多选开关从 `selectionMode: 'single' | 'multiple'` 改成布尔 `multiple`，与 Select、Combobox、Cascader、TreeSelect 一致：只有单 / 多两档的字段用 `multiple`，能关掉选择或另有 extended 档的集合（Listbox、Tree、Table、GridList、TagGroup）才用 `selectionMode`。

  | 旧写法                                                                                    | 新写法               |
  | ----------------------------------------------------------------------------------------- | -------------------- |
  | `selectionMode="multiple"`（Vue / React）                                                 | `multiple`           |
  | `selection-mode="multiple"`（Web Components）                                             | `multiple`           |
  | `selectionMode="single"`                                                                  | 去掉（缺省单选）     |
  | Api 上的 `api.selectionMode === 'multiple'`                                               | `api.multiple`       |
  | 类型 `CalendarPickerSelectionMode`、`TimePickerSelectionMode`、`ColorPickerSelectionMode` | 删掉，改用 `boolean` |

- be93df4: **破坏性** QuestionFlow 题目的单选 / 多选从 `type` 改叫 `selectMode`，与它投影的 `data-select-mode` 同名；`type` 在全库是原生含义或别的东西，这里一名多义。取值不变：`single`（缺省）、`multiple`。

  | 旧名                    | 新名                     |
  | ----------------------- | ------------------------ |
  | 题目字段 `type`         | `selectMode`             |
  | 类型 `QuestionFlowType` | `QuestionFlowSelectMode` |

- 632de81: **破坏性** QuestionFlow 题目上的多选上下限改名，与 CalendarPicker、ColorPicker、DatePicker、TimePicker 的 `maxSelected` 同一个词。

  | 旧名（`questions[].…`） | 新名          |
  | ----------------------- | ------------- |
  | `maxSelections`         | `maxSelected` |
  | `minSelections`         | `minSelected` |

- 06beca7: **破坏性** RadioGroup segmented 形态撑满行宽的开关从 `block` 改叫 `fullWidth`，与 Button、ButtonGroup、Toggle、ToggleGroup 同一个名字；投影的 `data-block` 随之改成 `data-full-width`。

  | 旧名                                                  | 新名                                          |
  | ----------------------------------------------------- | --------------------------------------------- |
  | `block`（Vue / React）                                | `fullWidth`（Vue 模板 `full-width`）          |
  | Web Components attribute `block`                      | `full-width`                                  |
  | 自写样式里的 `[data-scope='radio-group'][data-block]` | `[data-scope='radio-group'][data-full-width]` |

- 68f2c8c: **破坏性** Rating「再点一次清零」从 `allowClear` 改叫 `clearable`，与 TextField、ColorField、FormatInput 的 `clearable` 同一个词：单词能说清的能力开关用 `-able`。缺省仍是开着，写 `clearable={false}` 关掉。

  | 旧名                                       | 新名                                    |
  | ------------------------------------------ | --------------------------------------- |
  | `allowClear`（WC attribute `allow-clear`） | `clearable`（WC attribute `clearable`） |

- e4e3d2b: **破坏性** Scrollbar 与 ScrollArea 的显示时机从 `type` 改叫 `revealMode`，与它投影的 `data-reveal-mode` 同名：`type` 在 Button、TextField 里是原生含义，这里一名多义。取值不变（`auto`、`always`、`scroll`、`hover`、`scroll-hover`）。

  | 旧名                          | 新名                                                  |
  | ----------------------------- | ----------------------------------------------------- |
  | `type`（WC attribute `type`） | `revealMode`（Vue 模板与 WC attribute `reveal-mode`） |
  | `api.type`                    | `api.revealMode`                                      |
  | 类型 `ScrollbarType`          | `ScrollbarRevealMode`                                 |
  | 常量 `SCROLLBAR_DEFAULT_TYPE` | `SCROLLBAR_DEFAULT_REVEAL_MODE`                       |

- 64dbb4b: **新增** Select 的 `unmountOnExit`：列表内容在退场动画播完后卸载、下次展开重新挂载，缺省 false，现有用法不受影响。content 节点一向常驻；收起之后的连打按 `collection` 算，没给 `collection` 时条目不在页面上的那段时间里连打不生效、换了值选中文字退回值本身。Web Components 写作 `unmount-on-exit`：按数据铺的条目照同一规则增删，手写的条目写进 list 里一个 `<template>`。

  **破坏性** headless 的 `SelectApi.isContentMounted()` 改为收退场闸门的 `isContentMounted(present)`，与其他浮层一致；`selectStructure` 不再读 api 的这一项，改由选项 `contentMounted` 交进来。直接用 headless 自己接线的，把适配器的退场闸门（展开中或收起动画还没播完为真）传给 `isContentMounted`。

- 0edf6f1: **改名** Statistic 的涨跌段把 `data-direction` 改为 `data-trend`（取值照旧 `up` / `down` / `flat`），与它的 prop `trend` 同名；`data-direction` 只留给 Marquee 的滚动方向，两件事不再共用一个属性名。自己写了 `[data-direction]` 涨跌样式的皮肤要改成 `[data-trend]`。

  **改名** FilterBuilder 条件取值区的 `data-shape` 改为 `data-operand`（取值照旧 `none` / `single` / `range` / `list`）：`data-shape` 只留给 Skeleton 与 ImageCropper 的几何形状。

- b764519: **破坏性** Tabs 的形态值 `segment` 改叫 `segmented`，与 RadioGroup 那一档同一种外观同一个词（轨道里滑动的滑块标出当前段）。

  | 旧写法                                                     | 新写法                                          |
  | ---------------------------------------------------------- | ----------------------------------------------- |
  | `variant="segment"`                                        | `variant="segmented"`                           |
  | 自写样式里的 `[data-scope='tabs'][data-variant='segment']` | `[data-scope='tabs'][data-variant='segmented']` |

- 2ffdd87: **破坏性** TagsInput 的标签个数上限从 `max` 改叫 `maxTags`：条数上限一律叫 `max<对象>`（`maxSelected`、`maxFiles`、`maxItems`），裸 `max` 留给数值的上限。API 与计数插槽里的同名字段一并改。

  | 旧名                        | 新名                                            |
  | --------------------------- | ----------------------------------------------- |
  | `max`（WC attribute `max`） | `maxTags`（Vue 模板与 WC attribute `max-tags`） |
  | `api.max`、计数插槽的 `max` | `api.maxTags`、计数插槽的 `maxTags`             |

- cb27cec: **破坏性** Timer 的起点与终点从 `startMs / targetMs` 改叫 `startValue / targetValue`：它们与受控的 `value` 是同一种读数（毫秒），全库的时长与读数都不带单位后缀。单位仍是毫秒。

  | 旧名                                   | 新名                                                    |
  | -------------------------------------- | ------------------------------------------------------- |
  | `startMs`（WC attribute `start-ms`）   | `startValue`（Vue 模板与 WC attribute `start-value`）   |
  | `targetMs`（WC attribute `target-ms`） | `targetValue`（Vue 模板与 WC attribute `target-value`） |

- 8af2087: **破坏性** Timestamp 的呈现方式从 `type` 改叫 `display`（`format` 已是自定义格式串，不能同名），根上的状态属性随之从 `data-format` 改叫 `data-display`。取值不变：`date`、`datetime`（缺省）、`relative`。

  | 旧名                          | 新名                                |
  | ----------------------------- | ----------------------------------- |
  | `type`（WC attribute `type`） | `display`（WC attribute `display`） |
  | 类型 `TimestampType`          | `TimestampDisplay`                  |
  | `data-format`                 | `data-display`                      |

- 10fb573: **破坏性** ToggleGroup 的「能不能点成无选中」从反义的 `disallowEmpty`（缺省 false）改成肯定写法 `allowEmpty`（缺省 true）：布尔 prop 用肯定命名，全库没有别的 `disallowX`。要保留至少一个选中项，写 `allowEmpty={false}`。

  | 旧写法                                           | 新写法                                                                                      |
  | ------------------------------------------------ | ------------------------------------------------------------------------------------------- |
  | `disallowEmpty`（WC attribute `disallow-empty`） | `allowEmpty={false}`（Vue 模板 `:allow-empty="false"`，WC attribute `allow-empty="false"`） |
  | 不写                                             | 不写（等同 `allowEmpty`，缺省可清空）                                                       |

- a8aeaac: **破坏性** ToolCall 根上「这次调用跑砸了」的状态属性从 `data-errored` 改叫 `data-error`，与 Cascader、Tree、TreeSelect、ImageViewer 的失败态同一个名字；只差一个词尾的两个名字容易写错。`api.errored` 不变。自己写选择器读这一位的要跟着改。

  | 旧名                     | 新名         |
  | ------------------------ | ------------ |
  | root 上的 `data-errored` | `data-error` |

- 14ce44c: **破坏性** Tree 的勾选集合改名：`checkedValue` 改 `checked`，与同一组件里的 `selection` 同构。Table、Tree、Transfer 这类同时有选中、勾选、展开几套集合的数据视图保留 `selection` 指选中那一套，写进了约定。

  | 旧名                                               | 新名                              |
  | -------------------------------------------------- | --------------------------------- |
  | `checkedValue` / `defaultCheckedValue`             | `checked` / `defaultChecked`      |
  | `onCheckedValueChange`                             | `onCheckedChange`                 |
  | Vue `v-model:checked-value`                        | `v-model:checked`                 |
  | Web Components 事件 `checked-value-change`         | `checked-change`                  |
  | Api 的 `api.checkedValue`、`api.setCheckedValue()` | `api.checked`、`api.setChecked()` |
  | 类型 `TreeCheckedValueChangeDetails`               | `TreeCheckedChangeDetails`        |

- 4b20bf0: **破坏性** Tree 节点移动的载荷类型从 `TreeMove` 改叫 `TreeNodeMoveDetails`，与 `TableRowMoveDetails`、`TabsMoveDetails` 同形；`onNodeMove` 与 `allowNodeDrop` 的形参随之叫 `details`。字段不变：`{ value, parent, index }`。

  | 旧名            | 新名                  |
  | --------------- | --------------------- |
  | 类型 `TreeMove` | `TreeNodeMoveDetails` |

- 67c9cad: **破坏性** Tree 的拖动重排开关与落点校验改名，与 Table 的 `rowReorderable` / `allowRowDrop`、Tabs 的 `reorderable` 同一套说法：开关叫 `<对象>Reorderable`，校验函数叫 `allow<对象>Drop`。节点数据上的 `draggable: false` 不变。

  | 旧名                                                        | 新名                                                            |
  | ----------------------------------------------------------- | --------------------------------------------------------------- |
  | `nodeDraggable`（Vue 模板与 WC attribute `node-draggable`） | `nodeReorderable`（Vue 模板与 WC attribute `node-reorderable`） |
  | `allowDrop`                                                 | `allowNodeDrop`                                                 |

- bc8c149: **破坏性** Virtualizer 的主轴方向从布尔 `horizontal` 改成 `orientation: 'vertical' | 'horizontal'`（缺省 vertical），与其余 27 个组件的轴向同一个写法；Api 上的 `horizontal` 随之改成已解析的 `orientation`。投影的 `data-orientation` 不变。

  | 旧写法                                     | 新写法                             |
  | ------------------------------------------ | ---------------------------------- |
  | `horizontal`（Vue / React / WC attribute） | `orientation="horizontal"`         |
  | `api.horizontal`                           | `api.orientation === 'horizontal'` |

### Minor Changes

- 4e6e9e1: **新增** 警告提示的标准结构：不写结构时（Vue 不写默认插槽、React 不给 children、Web Components 不写部件或只写 `root`）照 `alertStructure` 铺出图标、文本列、操作区与关闭钮，只写 `title` 与 `description` 两个属性就是一条完整的提示。文本列恒铺，里面给了标题、说明才铺对应一段，root 的名字与描述只指向铺出来的那几段；图标与操作区来自 `indicator`、`action` 插槽（React 是同名属性，可以是任意节点）；写了 `closable` 才在末尾铺关闭钮，不写不替你添一颗叉。Web Components 的标题文字写作 `title-text`（宿主上的全局 `title` 会出浏览器原生提示），插槽内容写在宿主直接子节点的 `slot="<名>"` 上。

  React 的 `XhAlertRoot` 与 Vue 的 `XhAlertRoot` 上的 `title` 从此是标题内容，不再作为原生 `title` 特性落到根节点上。

- b10bff6: **新增** `aspect-ratio` 组件（宽高比）：按 `ratio`（宽 ÷ 高，缺省 1）留出一块盒宽随容器、高由比例算出的区域，直接子元素铺满它，图片与视频按 `cover` 裁切填满；Web Components 的 `ratio` 特性写法同 CSS 的 `<ratio>`（`16/9`）。
- 93bfc65: **新增** CalendarPicker 与 CalendarRangePicker 加 `size`（sm / md / lg，缺省 md 与原来一致）：列宽下限与星期行高取 `control-h-*`，日期与星期的字号取 `control-font-*`；lg 档的日期格圆取 `chip-h-lg`、标题栏的翻页钮与年月钮升到 Action Control sm 档。sm 档的日期格圆仍是 24，不低于细指针命中下限。嵌在 DatePicker / DateRangePicker 面板里的日历不随字段档。
- 768f072: **新增** Cascader 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的各列与搜索框第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响。触发器里的选中文字与标签照旧按 `collection` 算，positioner、content 与空态、在途两个占位一向常驻。Web Components 写作 `lazy-mount` / `unmount-on-exit`：生成的列照同一规则增删，手写的列写进 content 里一个 `<template>`。
- 51ede69: **新增** 级联选择的多选上限 `maxSelected`（自定义元素写 `max-selected`），只在不开 `cascade` 时生效，理由同树选择。选满后没选中的叶子转 `aria-disabled`、点击与确认键都选不进去，但方向键照样落得上去；分支照常铺开子列——`changeOnSelect` 下它只是不落值、勾选框降级，行不换禁用面。搜索结果是平铺的列表，没选中的候选按禁用处理。已选的照旧可以点掉，点掉一条即腾出名额。只拦用户这一路的加选，`setValue` 与受控值原样收下；非整数向下取整，小于 1 时不设上限，单选下不生效。连接层 API 新增 `maxSelected`。
- 1c13f95: **新增** 引用的预览收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`；再点一次同一处引用、按预览上的关闭钮报 `close-trigger`；`hover` 档里指针离开、等过 `closeDelay` 报 `hover`，焦点离开引用与卡片、点在卡片外报 `interact-outside`；`setOpen(false)` 报 `programmatic`。展开时不带。
- c97b505: **新增** 颜色选择器的 `clearable` 开关，缺省开启，现有用法不变：写 `false` 即收起清空按钮：单选有值也不露、标准结构不再铺它，`setValue([])` 照旧清回未选。Web Components 写 `clearable="false"`。连接层 API 新增 `clearable`。
- 275d535: **新增** 颜色选择器的浮层收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`，点在浮层外或焦点移出浮层报 `interact-outside`，再点一次触发钮报 `close-trigger`，`setOpen(false)` 报 `programmatic`；展开时不带。此前消解层回报的原因被丢掉，层外点击与 Escape 分不出来。
- 6e8dbf4: **修复** `<xh-color-picker>` 挂载时就展开（`default-open` / 受控 `open`）时，焦点落到了浮层里第一个原生可聚焦的数值框或取色按钮上，而不是取色区拇指；Vue / React 本来就落在拇指上。元素先建机器、后写属性，建焦点域那一刻拇指还没有 `tabindex`，按「第一个可聚焦的控件」现找就先落到了原生控件上。现在机器把落点显式交给取色区拇指，没接住就等宿主提交后再试，三端落点一致。

  **新增** `ColorPickerRefs.getAreaThumbEl`：取色区拇指节点，三端适配器各自接上；没有取色区的结构给 `null`，焦点照旧落到浮层里第一个可聚焦的控件。

- 256fd9b: **新增** ColorPicker 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的面板（色域、滑块、通道输入与色板）第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响，`inline` 常驻形态下两项都不起作用。工作色、选中值与最近使用色都记在机器里，不随面板挂卸丢掉。Web Components 写作 `lazy-mount` / `unmount-on-exit`：生成的面板照同一规则增删，手写的面板写进 content 里一个 `<template>`。
- 73f4f1f: **新增** 组合框收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`；点在列表外、焦点离开组件报 `interact-outside`；Tab 报 `tab`；再点触发钮、Alt+↑、没有可确认的候选时按 Enter 报 `close-trigger`；单选选中候选、`allowCustomValue` 下回车收下输入串报 `selection`；`setOpen(false)` 报 `programmatic`。展开时不带。
- a222d90: **新增** Combobox 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的候选第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响。输入框、content 与空态、在途两个占位一向常驻；展开那一刻候选还没挂上时先不判空，空态不会闪一下。打开前的选中文字按 `collection` 算，没给 `collection` 时退回值本身。Web Components 写作 `lazy-mount` / `unmount-on-exit`：按数据铺的候选照同一规则增删，手写的候选写进 content 里一个 `<template>`。
- 675f371: **新增** 组合框的多选上限 `maxSelected`（自定义元素写 `max-selected`），与选择器同一条规则：选满后没选中的候选按禁用处理——转 `aria-disabled`，方向键跳过，点击与确认键都加不进去；`allowCustomValue` 下回车也造不出新的一项，输入串原样留着。已选的照旧可以去掉（标签删除钮、退格、再点一次），去掉一个即腾出名额。只拦用户这一路的加选，`setValue` 与受控值原样收下；非整数向下取整，小于 1 时不设上限，单选下不生效。连接层 API 新增 `maxSelected`。
- b7edbe6: **新增** 全局配置的组件级缺省 `defaults`：按组件名分桶，如 `{ 'text-field': { variant: 'subtle', clearable: true }, button: { tone: 'neutral' } }`。实例没写的 prop 取这里的值，优先于应用级的 `size` 与 `locale`；嵌套的 `provideXhConfig` / `XhConfigProvider` / `<xh-config>` 按组件逐键合并，内层胜出。没写过的布尔 prop 同样取得到缺省：Vue 不被裸 `Boolean` 的 `false` 挡住，Web Components 不被交给状态机前收成的 `false` 挡住。只收外观与行为开关，`value`、`default*` 初值、`on*` 回调与 `translations` 写在这里不生效。

  - `<xh-config>` 新增 property `defaults`（对象只能经 property 设置）。
  - headless 导出 `componentDefault` 与类型 `XhComponentDefaults`；`fillXhConfigDefaults` / `withXhConfigBase` 多一个可选参数 `isSet`，由适配器告诉它作者写没写过某个 prop。
  - Vue / React 的 `withXhConfig` 组件名参数放宽为任意字符串；Highlight 三端补接全局配置，Vue 的 Reasoning / ToolCall 的形态与语气改从合并后的配置读取。

- 644e633: **新增** Container（容器）：把页面内容收进居中限宽的版心。`maxWidth` 取 `sm` / `md` / `lg` / `xl` 四档，与同名断点同宽；`full` 不限宽，只保留左右内衬；缺省 `lg`，根上的 `data-max-width` 缺省档也写出。

  - 最大宽度含左右内衬；内衬窄屏 16px，视口达到 `sm` 断点起 24px。
  - 公开槽 `--xh-container-max-w`、`--xh-container-px` 写入后覆盖全部档位与视口档。
  - Vue / React 为 `XhContainer`；Web Components 为 `<xh-container max-width="…">`，作者写 `data-xh-part="root"` 的节点，宿主由皮肤设为 `display: contents`。
  - headless 导出 `connectContainer`、`containerAnatomy`、`containerKeyboard`、`containerMeta` 与类型 `ContainerProps`、`ContainerApi`、`ContainerMaxWidth`。

- 8456a78: **新增** ContextMenu 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的条目第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响，子菜单随父层的条目一起挂卸。Web Components 写作 `lazy-mount` / `unmount-on-exit`：按数据铺的条目照同一规则增删，手写的条目写进 content 里一个 `<template>`。
- 885e714: **新增** 日期输入的 `clearable` 开关，缺省开启，现有用法不变：写 `false` 即关掉清空能力：有值也不露清空按钮、标准结构不再铺它，`api.clear()` 也被拦下，段位上按退格逐段清值照旧。Web Components 写 `clearable="false"`。连接层 API 新增 `clearable`。
- 04a2f53: **新增** 日期选择器的 `clearable` 开关，缺省开启，现有用法不变：写 `false` 即关掉清空能力：有值也不露清空按钮、标准结构不再铺它，`api.clear()` 也被拦下，段位上按退格逐段清值照旧。Web Components 写 `clearable="false"`。连接层 API 新增 `clearable`。
- b3017a1: **新增** 日期选择器的浮层收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`，点在浮层外或焦点移出浮层报 `interact-outside`；再点一次日历钮或输入行、在段位上按 Enter、按确认钮报 `close-trigger`；选中日期或快捷选项随之收起报 `selection`；`setOpen(false)` 报 `programmatic`。展开时不带。
- c83491d: **新增** DatePicker 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的面板（日历、快捷选项、时间列与底栏）第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响。日历的翻页、聚焦日与选中值都记在机器里，不随面板挂卸丢掉；输入行、positioner 与 content 节点一向常驻。Web Components 写作 `lazy-mount` / `unmount-on-exit`：生成的面板照同一规则增删，手写的面板写进 content 里一个 `<template>`。
- fd7fbeb: **新增** 日期范围选择器的 `clearable` 开关，缺省开启，现有用法不变：写 `false` 即关掉清空能力：有值也不露清空按钮、标准结构不再铺它，`api.clear()` 也被拦下，段位上按退格逐段清值照旧。Web Components 写 `clearable="false"`。连接层 API 新增 `clearable`。
- 9dbed3e: **新增** 日期范围选择器的浮层收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`，点在浮层外或焦点移出浮层报 `interact-outside`；再点一次日历钮或输入行、在段位上按 Enter、按确认钮报 `close-trigger`；在日历上落下终点或点快捷选项随之收起报 `selection`；`setOpen(false)` 报 `programmatic`。展开时不带。
- a8545c5: **新增** DateRangePicker 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的面板（两张日历、快捷选项、时间列与底栏）第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响。日历的翻页、聚焦日与选中值都记在机器里，不随面板挂卸丢掉；两组输入行、positioner 与 content 节点一向常驻。Web Components 写作 `lazy-mount` / `unmount-on-exit`：生成的面板照同一规则增删，手写的面板写进 content 里一个 `<template>`。
- 2abcb20: **新增** Descriptions 新增 `collection`（条目字段 `value`、`label`、`content`、`span`；`value` 是条目身份），只给它时按标准结构在 `dl` 里一组一格铺出 `dt` / `dd`；取值可由 Vue 的 `value` 插槽、React 的 `renderValue`、Web Components 的 `slot="value:<身份>"` 接管，头部照旧经 `header`。headless 新增 `descriptionsStructure`、`DescriptionsNode`、`DescriptionsNodeMeta`、`DescriptionsStructureOptions` 与 api 的 `collection`。
- a10748d: **新增** 对话框的全屏形态 `fullscreen`：面板铺满视口——定位层只留安全区那一段内衬，面板撑满它；贴住视口的边不取圆角、不画描边与投影，进退场只淡变。分了 header / body / footer 三段时头尾定在原处、正文吃掉剩下的高度。宽度档 `size` 与 `draggable` 在这一档不生效。面板靠 `positioner` 拉满：Vue / React 的 Content 自带这一层，Web Components 要写 `positioner` 部件。`positioner` 与 `content` 新增状态属性 `data-fullscreen`。
- 8930471: **新增** 抽屉（Drawer）补上 `initialFocus`（`<xh-drawer>` 的 `initial-focus`）：展开后先把焦点落到面板里匹配这个选择器的元素上，匹配不到时回到缺省顺序。文档一直写着这一项，对话框也早就有，抽屉的契约与三端却都没有入口可写。
- eb6587d: **新增** 就地编辑的 `required`：根带 `data-required`，输入框带 `aria-required`，放进表单字段时从字段继承必填。不写原生 `required`：预览态的输入框收着，浏览器的必填提示落不到收起的节点上，空值的拦截交给表单的校验规则。连接层 API 新增 `required`。
- ad9704e: **新增** 空状态的标准结构：不写结构时（Vue 不写默认插槽、React 不给 children、Web Components 不写部件或只写 `root`）照 `emptyStateStructure` 铺出插画、图标、标题、说明与操作，给了哪段才铺哪段，只写 `title` 与 `description` 两个属性就是一块完整的空状态。标题与说明取 `title`、`description` 或同名插槽，插画、图标与操作区来自 `media`、`indicator`、`action` 插槽（React 是同名属性，可以是任意节点）。Web Components 的标题文字写作 `title-text`（宿主上的全局 `title` 会出浏览器原生提示），插槽内容写在宿主直接子节点的 `slot="<名>"` 上。

  React 的 `XhEmptyStateRoot` 与 Vue 的 `XhEmptyStateRoot` 上的 `title` 从此是标题内容，不再作为原生 `title` 特性落到根节点上。

- 552591a: **新增** 表达式输入的补全列表收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`；点在补全列表外、焦点离开输入框报 `interact-outside`；Tab 与 Shift+Tab 报 `tab`；没有高亮的补全时按 Enter 报 `close-trigger`；Enter 或 Tab 接受补全报 `selection`。补全随正文与光标自动收起（光标挪出名字、没有匹配、开始输入法组合、改写正文）不是一次关闭手势，与 `close()` 一样报 `programmatic`。展开时不带。
- 66468dd: **新增** FileUpload 加 `size`（sm / md / lg，缺省 md 与原来一致）：选择文件钮取 Action Control 同档，列表行的文件名字号取 `control-font-*`；清空钮（独立动作钮）与逐条删除钮不随档。
- d415bbc: **新增** 浮动面板收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Esc 报 `esc`，关闭钮与再点一次触发器报 `close-trigger`，`setOpen(false)` 报 `programmatic`；展开时不带。
- c949426: **新增** 焦点圈定 FocusTrap（`XhFocusTrap` / `<xh-focus-trap>`）：`active`（缺省 true）期间焦点留在区域里，激活时移到第一个可聚焦元素、一个都没有时落到区域本身，Tab 走到两端回绕，被拉到外面时拉回，停用或卸载时还给激活前的持有者。`loop`、`autoFocus`、`restoreFocus` 三个开关缺省都是 true。开在里面的浮层、压在上面的对话框打开期间它暂停；它不收 Escape，放在对话框里时 Escape 仍然关掉对话框。
- e5ee1ce: **新增** 网格列表的 `actionOnClick`（Web Components 为 `action-on-click`）：打开后点行触发行主操作（`action` 事件，比如看详情），选择只由行首方框与 Space 改变，一边勾选一批行做批量操作、一边点开某一行看详情。行首方框自己接点击、不冒泡成行的点击，方框不占 Tab 位，点它时焦点落在所在的行上；Shift + 点击仍是扩选。不开时行为不变：点行是选择，Enter 是行主操作。
- e062807: **新增** `scrollbarStanding(service, props?)` 与 `scrollbarsShareCorner(services, axisCount, props?)`：自绘滚动条常驻在场的判定（没有交给原生滚动，且常显或内容溢出），以及两条轴都在场时各自让出交叉口那一格。三端的滚动面宿主原先各写一份，现在共用这一份，行为不变。
- 0d1801d: **新增** 命令式服务的命令面：`notificationServiceCommands(controller, afterCommand?)` 给出通知服务的 `create`、`update`、`dismiss`、四个语气糖、`loading` 与 `promise` 三态；`dialogServiceCommands(controller, defaults)` 给出确认框服务的 `confirm` 与四个告知框，`dialogServiceConfirmSpec` 是 confirm 与 prompt 共用的那份请求拼装（语气缺省 brand、按钮文案没给就取服务的）。`NotificationCreateOptions` / `NotificationMessageOptions` / `NotificationPromiseOptions` 一并由 headless 给出，三端照旧同名转出。三端的服务原先各写一份逐字相同的门面，现在共用这一份，公开的服务接口与行为不变。
- 5ccaf52: **新增** 悬停卡片收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：指针移开、等过 `closeDelay` 报 `hover`；焦点离开触发器与卡片、点在卡片外报 `interact-outside`；Escape 报 `esc`；`setOpen(false)` 报 `programmatic`。展开时不带。
- a2fb07d: **新增** 图片的 `fit`、`lazy` 与 `preview`。

  - `fit`：图片在盒子里的铺法，取值与 CSS `object-fit` 同名（`cover` / `contain` / `fill` / `none` / `scale-down`），落成 image 部件上的 `data-fit`。没写时照旧由 `--xh-image-fit` 决定、缺省 `cover`；写了就压过那个变量。
  - `lazy`：进入视口附近才去取图，交给浏览器原生的 `loading="lazy"`。等着取图期间图片元素不再带 `hidden`（收起的图片浏览器永远不会去取），由皮肤叠在图位上保持透明，占位与回退内容照常顶着；载好那一刻才淡入，取不到照样收起、回退内容顶上。以前在 image 部件上直接写 `loading="lazy"` 的图片永远停在加载中，改用 `lazy`。
  - `preview`：点击图片打开大图预览（一台图片预览，工具条带缩放、旋转、翻转与归零，外加关闭钮）。开了以后 root 是一颗按钮（`role="button"`、`tabindex="0"`、`aria-haspopup="dialog"`、`data-interactive`），Enter / Space 也能打开，预览层关上后焦点回到图片；键盘聚焦时环画在盖满图位的一层上，占位层盖不住它。写成 `{ src }` 时预览层看另一张图（缩略图给小图、预览给原图）。Web Components 的 `<xh-image preview>` 在 root 之后自己生成那台 `<xh-image-viewer>`，作者不写它的部件，它的 `open-change` 不冒出图片；对象写法经 property 赋值。
  - Headless 的 `ImageApi` 新增 `previewable`、`previewOpen`、`previewItem` 与 `setPreviewOpen`；键盘表新增 Tab 与 Enter / Space 两行。

- ab49513: **改进** 列表框（`selectionMode="multiple"`）与级联选择（`multiple`）的多选改为行首勾选框，与树、树选择一致：行尾对号看不出是多选，点一下本想换选这一项，结果是又勾上了一项。勾选框排在一行的最前面（在 `item-prefix` 的图标、头像之前），级联半选在方框里画横杠；方框与勾由勾选标记配方画，静息 strong 描边透明底，勾上与半选填品牌实心面。列表框的单选与 `extended`、级联选择的单选仍是行尾对号；级联选择的搜索候选是整条路径的一行，仍在行尾标勾。

  - `item-indicator` 在多选时投影 `data-xh-check-mark`、`data-xh-check-mark-profile="box"`，集合槽由 `indicator` 换成 `check-lead`；不改结构，手写的部件写在行里哪一格都会排到最前面。
  - 集合行家族网格再多一列 `check-lead`（`prefix` 之前）：行首是内容（图标、头像）时勾选框落这一列，行首是结构性前导（树的展开箭头）时仍落 `prefix` 之后的 `check` 列；这两列只在带勾选框的行里才有，没有勾选框的行照旧是五列。
  - 新增覆盖槽：`--xh-listbox-item-checkbox-*` 与 `--xh-cascader-item-checkbox-*`（`border`、`border-hover`、`bg`、`bg-checked`、`fg`、`radius`、`border-disabled`、`bg-disabled`）。
  - `listbox.css` 与 `cascader.css` 单独引入时多带一份勾选标记配方（`family/check-mark.css`），体积各涨约 2 kB。

- 4b2c093: **新增** 提及收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`；点在候选外、焦点离开输入框报 `interact-outside`；Tab 报 `tab`；没有可提交的候选时按 Enter 报 `close-trigger`；选中候选报 `selection`。候选随正文与光标自动收起（打了空格、删掉触发符、光标挪出、改写正文）不是一次关闭手势，与 `close()` 一样报 `programmatic`。展开时不带。
- 67c3056: **新增** 提及的 `required`：输入框带原生 `required` 与 `aria-required`，空着时拦下表单提交；放进表单字段时从字段继承必填，原来传不进去的必填态现在生效。
- d16328b: **新增** Menu 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的条目第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响，子菜单随父层的条目一起挂卸。键盘展开时条目当帧挂上，焦点照旧落到首项或末项。Web Components 写作 `lazy-mount` / `unmount-on-exit`：按数据铺的条目照同一规则增删，手写的条目写进 content 里一个 `<template>`。必需部件写在部件直属的 `<template>` 里时不再报 `wc.missing-part`。
- b343f29: **新增** 组件库的控件认作者写的原生 `<fieldset disabled>`：落在里面时与写在 Fieldset 上的 `disabled`、全局配置里的作用域禁用走同一条路，整套按禁用处理（禁用面、`aria-disabled`、不响应交互），首个 `<legend>` 里的不算，撤掉 fieldset 的 `disabled` 即恢复。此前浏览器只禁用了里面的原生按钮与输入框，组件库的控件不变灰，滑块、取色区这类非原生节点还能操作。不吃作用域禁用的滚动条照旧不受影响。

  fieldset 里的原生按钮、输入框与隐藏输入仍由浏览器停用，组件不在它们身上另写 `disabled`：撤掉 fieldset 的 `disabled` 当场就能聚焦、随表单提交，与原生 fieldset 一样同步，不必等组件重渲；`aria-disabled` 与禁用面随组件重渲跟上。条目自己的禁用、组件自己写的 `disabled`、作用域禁用照常写；Portal 出去的浮层内容不在 fieldset 里，同样照写。字段、表单、按钮组往下交的禁用不带 fieldset 的那一份，里面的控件各自认得出来。

  - core：新增 `isInDisabledFieldset(node)` 与 `observeDisabledFieldset(node, onChange)`，判法与浏览器判原生表单控件相同。
  - headless：`fillXhConfigDefaults` 与 `withXhConfigBase` 新增参数 `fieldset`（组件落在禁用的原生 fieldset 里），禁用只因它时另作标记；新增 `disabledByFieldset(prop)` 读这个标记，connect 据此决定原生控件上的 `disabled`。
  - Web Components：沿祖先链解析配置时认出禁用的原生 fieldset，fieldset 开关 `disabled` 时叫醒子树重渲；元素本身在 fieldset 里时单独交给配置合并，搬进 Portal 的浮层内容按作用域禁用。
  - Vue：声明了 `disabled` 的组件在挂载后从根节点往上判，没有 `disabled` 的组件不带这份判定。`useFieldContext()` 拿到的字段上下文新增 `disabledForControls`。
  - React：`useMachine` 新增选项 `fieldset`（交 `useFieldsetDisabled`）与 `host`（组件在文档里的节点，浮层类为触发钮）；声明了 `disabled` 的组件已接好。`useFieldContext()` 拿到的字段上下文新增 `disabledForControls`。

  **修复** `<xh-grid-list>`、`<xh-navigation-menu>`、`<xh-citation>` 经作用域禁用（或实例上的 `disabled`）禁用后再解禁，条目仍停在禁用：解禁那一帧把自己写回的 `aria-disabled` / `disabled` 当成了作者的声明。现在区分作者写的与自己写回的，解禁即恢复。

- b2225e1: **新增** 数字字段的声明式格式化 `formatOptions` 与 `locale`：选项原样交给 `Intl.NumberFormat`（分组、货币、百分比、单位、紧凑记数），与统计数值的同名选项同一口径，`locale` 不写时取全局配置的语言，再没有按宿主语言。输入框失焦时显示格式化文字，聚焦编辑时换回可编辑的原值；值、`onValueChange` 与表单提交始终是原值，读屏经 `aria-valuetext` 念格式化文字。给了 `formatOptions` 时 `name` 从输入框挪到新增的 `hidden-input` 部件（Vue / React 为 `XhNumberFieldHiddenInput`），提交的是原值；不写结构时组件自己铺这份表单出口。选项不合法时当场报错。Web Components 的 `formatOptions` 只能经 property 设置。

  **新增** 数字字段的 `precision`：提交时保留几位小数，步进、取端点与失焦写回的值按十进制四舍五入（一半时远离零）并补齐，非受控初值同样按它写一遍，用户正在输入时不动；夹进 [0, 20]，不给时不取整。与 `format` 同在时先取整再交给 `format`；`formatOptions` 没写小数位时显示的位数跟它走。连接层 API 新增 `displayValue`（Web Components 元素上同名只读属性）与 `getHiddenInputProps`。

- e1edb3a: **新增** 定位引擎的 `crossOffset`：沿交叉轴再挪一段，正值往结束方向（落在上下两侧时往行内结束方向，RTL 下向左；落在左右两侧时往下），算进原始落点、先于翻面与贴边挪位，箭头仍对着锚点中心。Popover、Popconfirm、HoverCard、Tooltip 随之外露同名 prop，Web Components 属性为 `cross-offset`。与 `placement`、`offset` 一样在打开时读取。
- 84a6895: **新增** Popover、Popconfirm、HoverCard、Tooltip 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的内容第一次打开时才挂载、之后常驻，`unmountOnExit` 让它在退场动画播完后卸载、下次打开重新挂载；两项缺省都是 false，现有用法不受影响。positioner 与 content 节点一向常驻。Web Components 写作 `lazy-mount` / `unmount-on-exit`，按 content 里一个 `<template>` 的内容挂卸，没写模板的作者节点照旧常驻。
- 84a6895: **新增** Popover、Popconfirm、HoverCard、Tooltip 的定位微调：`flip` 为 false 时守着 `placement` 那一侧不再自动翻面，`boundary` 给一块碰撞边界（元素或带 `getBoundingClientRect()` 的对象），两项原样交给定位引擎。Popover 的 `anchor` 增收虚拟锚点（带 `getBoundingClientRect()` 的对象，如指针落点、文本选区），浮层按它给的矩形落位，收起时焦点归还给触发器。Web Components 的 `boundary` 与 `anchor` 只走 property，`flip` 是属性。
- 2539fa7: **新增** Pagination 的标准结构在作者给了 `pageSizeOptions` 时最前面铺每页条数控制器（只用缺省档位时照旧不铺）；api 新增 `pageSizeSelectable`。Table 内建分页给了 `pageSizeOptions` 时随之出现每页条数下拉。
- d49b23c: **改进** 集合与浮层的占位态（空、加载、错误）收进一份家族配方，十三个组件一副样子。

  - 连接层在占位部件上新投影 `data-xh-placeholder="empty | loading | error"`；排版、次要字色、加载环那一格、露面淡入与收起由 `family/placeholder.css` 统一给，各皮肤只把原有的使用者槽桥到 `--xh-placeholder-*`。原有的 `--xh-<c>-empty-*`、`-loading-*`、`-error-*`、`-state-*` 槽照旧可写。
  - 统一后的取值：单行行距（Tree、GridList 此前是正文行距 1.5，占位比别家高出一截）；内容居中；Cascader 的占位字色从 `--xh-fg-subtle` 换成 `--xh-fg-muted`（subtle 留给占位字与禁用标签）；Table 的占位字号随表格尺寸档取，不再从宿主继承。
  - Select 取数失败的提示前补上一枚警示字形（危险色），错误不只靠颜色读出。
  - Cascader 每列定高，占位仍撑到一列的高度，是登记的例外。

- 84a6895: **新增** Popover 与 Popconfirm 的焦点与退场开关：`initialFocus` 给一个选择器，展开后焦点落在 content 里匹配它的元素上（不匹配时照旧落到第一个可聚焦元素），`restoreFocus` 为 false 时收起不归还焦点（缺省 true）；退场动画播完、层与焦点域等资源全部释放后发出 `onExitComplete`（Vue / Web Components 为 `exit-complete` 事件），退场途中重开与卸载不发。Web Components 写作 `initial-focus`、`restore-focus`。
- f443f13: **新增** `presence` 组件（进出场）：让一块内容按 `present` 出现与消失，退场动画真的播完才藏起、撤下内容，之后发 `exit-complete`（React 为 `onExitComplete`）；中途改回在场时取消退场、从此刻的不透明度接着淡入，首帧就在场的直接呈现。`lazyMount`（缺省开）让内容第一次在场才挂载，`unmountOnExit`（缺省开）让它退场播完即卸载，关掉后只藏起 root、内容留着。皮肤缺省一段只动不透明度的淡入淡出，`--xh-presence-enter-animation` / `--xh-presence-exit-animation` 各收一整条 `animation` 简写，可关掉或换成自己的关键帧。Web Components 里内容写进 root 里的 `<template>` 时挂载即克隆、卸载即丢弃，没写模板时卸载只是把节点暂时摘下、再在场时原样放回。只管「在不在」与等动画，不带角色与按键；随触发器开合的内容仍用 Collapsible，浮层仍用 Dialog、Popover 这类自带进出场的组件。
- f589a16: **新增** Select、Combobox 的触底加载 `onLoadMore`（Vue `@load-more`，Web Components `load-more` 事件）：浮层里的列表滚到末端时请求下一页，开了虚拟化时认视口。只在跨进末端那一下派发，停在末端不重复；在途、取数失败（Select）、禁用时不派发；新一页接上、内容变长之后再滚到底才派发下一次。内容不溢出时不派发，取下一页期间照旧只报 `aria-busy`。
- 0259f02: **新增** 选择器的多选上限 `maxSelected`（自定义元素写 `max-selected`），与日期、时间、颜色选择器的同名属性同一条规则：选满后没选中的条目按禁用处理——转 `aria-disabled`，方向键与连打检索跳过，点击与确认键都加不进去；已选的照旧可以点掉，点掉一个即腾出名额。只拦用户这一路的加选，`setValue` 与受控值原样收下；非整数向下取整，小于 1 时不设上限，单选下不生效。连接层 API 新增 `maxSelected`（生效的上限，没有时为 `null`）。
- be6e4c1: **新增** SideNav 只给 `collection` 时按标准结构铺出整棵导航树：叶子是 `item` 里的 `link`，带 `children` 的是分支（行按钮与子层），折叠成图标栏后顶层分支的子层外面套定位层；入口新增 `icon` 字段，给了即在行文字前铺一枚 Icon。headless 新增 `sideNavStructure` 与 api 的 `collection`。
- a54aa70: **新增** 加载指示器的遮罩形态：`overlay` 包住一块内容，等待时在内容上盖一层承载面色的遮罩、转圈居中（缺省竖排），内容报 `aria-busy`，遮罩露面后点不到也聚焦不到；`fullscreen` 让遮罩盖满视口，层级与模态层相同。新增 `loading`（缺省为真）：改成 false 时转圈藏起、遮罩撤下，改回 true 时重新计 `delay`，请求在 `delay` 之前回来遮罩就不出现。

  - 解剖新增 `container`、`content`、`mask` 三个部件，只在遮罩形态下出现；Vue / React 的 `XhSpinner` 打上 `overlay` 后自己铺出这副结构，写了 `label` 时转圈下方显示这段文案；Web Components 由作者在 Light DOM 里写出同一副结构。
  - 覆盖槽：`--xh-spinner-mask-bg`、`--xh-spinner-mask-p`、`--xh-spinner-layer`。

- 7083152: **新增** 统计数值直接收数值：`value` 按 `locale` 与 `formatOptions` 格式化后显示在值部件里，不必再自己拼千分位、小数位与货币符号。`formatOptions` 原样交给 `Intl.NumberFormat`（小数位、分组、货币、百分比、单位、紧凑记数），不写时按该语言的缺省，分组打开、至多三位小数，选项不合法时当场报错；`locale` 不写时取全局配置的语言，再没有按宿主语言。`null` 与不给同义，不会铺成 0。值部件里写了内容就照写的显示，不覆盖，原来手写数值的用法不受影响。Web Components 的 `formatOptions` 只能经 property 设置。连接层 API 新增 `valueText`。

  **新增** 统计数值的标准结构：不写结构时（Vue 不写默认插槽、React 不给 children、Web Components 不写部件或只写 `root`）照 `statisticStructure` 铺出标签、前缀、值、后缀与涨跌，给了哪段才铺哪段。标签取 `label` 或同名插槽，前后缀来自 `prefix`、`suffix` 插槽（React 是同名属性），涨跌给了 `trend` 或新增的 `trendText`（Web Components 写作 `trend-text`）才铺，比数文字写在里面。

- e5992a9: **新增** Steps 只给 `collection` 时按标准结构铺出整条步骤条（Vue 不写默认插槽、React 不给 children、Web Components 不写部件或只写 `root`）：每步一个条目，触发器里是序号圆点、标题与说明，之后是连接线；走过的步圆点留空交给皮肤画对号，`variant="dot"` 一律留空，`readOnly` 时触发器铺成 `div`。headless 新增 `stepsStructure` 与 api 的 `variant`。

  **修复** 只给 `collection`、不写 `count` 时，状态机的步序上界也取 `collection` 的长度；此前点哪一步、前进后退都被夹回 0。

- 138b2ee: **新增** 表格的 `defaultExpandAll`（自定义元素写 `default-expand-all`），与树同一套规则：一挂上就展开全部可展开的行——有子行的，与声明了 `expandable` 的详情行；数据是后取的（挂载时 `rows` 还是空的）就等第一份数据到了再展开，只此一次。同时给了 `defaultExpandedValue` 时以它为准，受控时无效。运行中用 `expandAll()` / `collapseAll()`：连接层 API 上有，Vue 默认插槽与 React 函数式 children 的载荷里有，`<xh-table>` 是同名方法。`@xihan-ui/headless` 另导出 `expandableTableRows(rows)`，受控时把它的结果写进 `expandedValue` 即全部展开。
- 6b74634: **新增** 表格数据驱动模式补上服务端取数、每页条数、列筛选形态与单元格省略。

  - `remote`（自定义元素写 `remote`）：`data` 就是服务端排好、筛好、切好的这一页，表格原样铺出，不再自己排序、筛选与切页；排序钮、筛选菜单与分页照常可点，只改写状态并发出 `onSortChange` / `onFilterValueChange` / `onPageChange` / `onPageSizeChange`。`recordCount`（`record-count`）是服务端报的总条数，开了 `pagination` 时页数按它算，缺省取 `data` 的条数。连接层 API 新增 `remote`。
  - 每页条数：`pageSizeOptions` 交给表后分页作档位，`pageSize` 改为可受控、配 `defaultPageSize`（`default-page-size`）与 `onPageSizeChange`（事件 `page-size-change`，Vue 另有 `update:pageSize`）；换档时页码按改档前的第一条换算。连接层 API 新增 `pageSizeOptions` 与 `setPageSize`。
  - 列的 `filterMode`：缺省 `multiple` 照旧是勾选型菜单；`single` 换成单选型菜单，选完即收起，再选一次已选的那一项撤掉这一列的筛选；`custom` 把列头上筛选那一格交给作者——Vue 的 `filter` 插槽、React 的 `renderFilter`、自定义元素宿主直接子节点上的 `slot="filter:<列 id>"`，参数是 `TableFilterSlotData`（`column`、`value`、`setValue`、`label`）；`<xh-table>` 新增 `setFilter(列 id, 值)` 方法。
  - 列的 `truncate`：格子单行省略并写 `data-truncate`，指针移进被裁掉的格子时把全文交给原生提示（`title`），移出即撤。

- 9bb5cab: **新增** 标签页补齐多页签场景的几项能力：

  - 新增钮：`addable` 让标签带之后露出 `add-trigger` 部件（Vue / React 的 `XhTabsAddTrigger`），点按或在钮上按 Enter / Space 发出 `tab-add`（`onTabAdd`，没有载荷）。库不建标签，新标签由数据源追加、写回 `collection`，要选中它就一并写回 `value`；焦点留在新增钮上，新标签被写回为选中值时接过整组的 Tab 停靠点。它与「更多」钮一样在 tablist 之外、自占一个 Tab 位，不写内容时画一枚加号，可及名取新增的 `translations.addTrigger`（缺省 `Add tab`）。
  - 逐条的可关闭与图标：`collection` 的条目新增 `closable` 与 `icon`。条目上的 `closable` 压过整组的 `closable`（整组可关时能把某一条固定住，整组不可关时能单独放开某一条），不能关的标签收起关闭钮，Delete / Backspace 也不发 `tab-close`；`icon` 在标准结构里铺在标签文字之前，「更多」下拉里的那一项同样带上它。`api.collection` 的条目元信息随之多出 `closable`（条目没写为 `null`）与 `icon`。
  - 标签带落位：`placement`（`start` | `end`，缺省 `start`）决定标签带落在面板之前还是之后，轴向仍由 `orientation` 定——横排上 / 下，竖排行首侧 / 行尾侧。只换版面，不改 DOM 序；`line` 档的基线与指示线、`card` 档的指示条随之换到朝向面板 / 背离面板的那一边。root 与 indicator 上新增状态属性 `data-placement`。
  - 标签平分：`fullWidth` 让横排的 `line` / `card` 标签按标签带的宽度平分（`segmented` 本就平分），root 上投影 `data-full-width`。

- ad56008: **新增** 标签组的 `name`：选中值按逗号拼成一串随表单提交，一枚都没选时是空串，同时给了 `required` 时没选就拦下表单提交。表单出口是新增的 `hidden-input` 部件（Vue / React 为 `XhTagGroupHiddenInput`），一份视觉隐藏的文本输入；不写结构时给了 `name` 才铺。所在表单重置时选中集合回到 `defaultValue`。连接层 API 新增 `getHiddenInputProps`。
- 35a06a9: **新增** 标签输入的 `clearable` 开关，缺省开启，现有用法不变：写 `false` 即关掉清空能力，清空按钮恒收起、标准结构不再铺它，`api.clear()` 也被拦下，逐个删除照旧可用。Web Components 写 `clearable="false"`。连接层 API 新增 `clearable`。
- b8ed89b: **新增** 文本字段的回车提交 `onValueCommit`（Vue 为 `value-commit` 事件，Web Components 派发 `value-commit`）：单行输入框里按回车发出，带当前值，写了 `mask` 时另带 `unmaskedValue`。输入法组合期间的回车不算，多行宿主里回车是换行不发，禁用、只读与按住不放的连发都不发；回车的缺省行为照旧，放在表单里仍触发隐式提交。键盘表新增 `text-field.kbd.commit`。

  **新增** 文本字段的在途态 `loading`：输入框报告 `aria-busy`，根与盒带 `data-loading`，盒里输入框之后新增的 `loading` 部件（Vue / React 为 `XhTextFieldLoading`）露出一枚加载环，直径取控件内图标档，对读屏隐藏；在途不算禁用，照常输入与回车。不写结构时开了 `loading` 才铺，排在清空按钮之前。新增覆盖槽 `--xh-text-field-loading-fg`、`--xh-text-field-loading-duration`。连接层 API 新增 `loading` 与 `getLoadingProps`。

- db11ace: **新增** 文本框的掩码 `mask`：`9` 收数字、`a` 收字母、`*` 收字母或数字，其余字符是分隔符，按到那一位时自动补上（`\` 转义）。值是排好的串，`onValueChange` 另带去掉分隔符的 `unmaskedValue`，API 新增 `unmaskedValue` 与 `maskComplete`；光标落在排好之后的位置，只收数字的掩码请移动端弹数字键盘。headless 另导出 `applyTextFieldMask`，宿主要在别处按同一个掩码排值时直接用它。
- a360732: **新增** 时间输入的 `clearable` 开关，缺省开启，现有用法不变：写 `false` 即关掉清空能力：有值也不露清空按钮，`api.clear()` 也被拦下，段位上按退格逐段清值照旧。Web Components 写 `clearable="false"`。连接层 API 新增 `clearable`。
- 0ddb634: **新增** 时间选择器的 `clearable` 开关，缺省开启，现有用法不变：写 `false` 即关掉清空能力：有值也不露清空按钮、标准结构不再铺它，`api.clear()` 也被拦下，段位上按退格逐段清值照旧。Web Components 写 `clearable="false"`。连接层 API 新增 `clearable`。
- 359951d: **新增** 时间选择器的浮层收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`，点在浮层外或焦点移出浮层报 `interact-outside`；再点一次时钟钮或输入行、在段位上按 Enter 报 `close-trigger`；点快捷选项随之收起报 `selection`；`setOpen(false)` 报 `programmatic`。展开时不带。
- 61850ee: **新增** TimePicker 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的面板（快捷选项、时间列与底栏）第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响。聚焦的格与选中值都记在机器里，不随面板挂卸丢掉；输入行、positioner 与 content 节点一向常驻。Web Components 写作 `lazy-mount` / `unmount-on-exit`：生成的面板照同一规则增删，手写的面板写进 content 里一个 `<template>`。
- 6298221: **新增** 时间范围选择器的 `clearable` 开关，缺省开启，现有用法不变：写 `false` 即关掉清空能力：有值也不露清空按钮、标准结构不再铺它，`api.clear()` 也被拦下，段位上按退格逐段清值照旧。Web Components 写 `clearable="false"`。连接层 API 新增 `clearable`。
- 64dd9cb: **新增** 时间范围选择器的浮层收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 报 `esc`，点在浮层外或焦点移出浮层报 `interact-outside`；再点一次时钟钮或输入行、在段位上按 Enter 报 `close-trigger`；点快捷选项随之收起报 `selection`；`setOpen(false)` 报 `programmatic`。展开时不带。
- f41789f: **新增** TimeRangePicker 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的面板（快捷选项、起止两套时间列与底栏）第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响。聚焦的格与选中值都记在机器里，不随面板挂卸丢掉；输入行、positioner 与 content 节点一向常驻。Web Components 写作 `lazy-mount` / `unmount-on-exit`：生成的面板照同一规则增删，手写的面板写进 content 里一个 `<template>`。
- 9a09466: **新增** Timeline 新增 `collection`（条目字段 `value`（条目身份）、`label`、`time`、`datetime`、`title`、`description`、`tone`），只给它时按标准结构铺出事件流：每条一个 `li`，依次是坐标列、圆点、连线与内容，给了哪项才铺哪一块，`datetime` 写成 `<time>` 的机读时间。headless 新增 `timelineStructure`、`TimelineNode`、`TimelineNodeMeta` 与 api 的 `collection`。
- 95391ee: **新增** 文字提示收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：指针移开、等过 `closeDelay` 与同组另一处提示露面把它顶掉报 `hover`；焦点离开、点在提示外报 `interact-outside`；按下触发器报 `close-trigger`；Escape 报 `esc`；`setOpen(false)` 报 `programmatic`。展开时不带。
- 84a6895: **新增** Tooltip 与 Popconfirm 的标准结构：不写结构时（Vue 不写默认插槽、React 不给 children、Web Components 不写部件，Popconfirm 也可以只写 `root`）照 `tooltipStructure` / `popconfirmStructure` 铺出整套部件。Tooltip 只写 `trigger-text`（React 是 `trigger`）与 `content` 就是一条提示，content 里铺 `text` 与箭头；Popconfirm 写 `trigger-text`、`title`、`description` 与 `confirmText` / `cancelText`，铺出标题、说明、取消在确认之前的两颗钮与箭头，按钮文字缺省取新增的 `translations.popconfirm`（`ok` / `cancel`）。插槽内容写在同名插槽（React 是同名属性，Web Components 是宿主直接子节点上的 `slot="<名>"`）；Web Components 的 Popconfirm 标题写作 `title-text`。

  React 与 Vue 的 `XhPopconfirmRoot` 上的 `title` 从此是标题内容，不再作为原生 `title` 特性落到根节点上。

- 5dd2ded: **新增** 漫游引导收起时 `onOpenChange`（事件 `open-change`）带上关闭原因 `reason`：Escape 放弃报 `esc`，跳过钮与关闭钮报 `close-trigger`，开了 `closeOnInteractOutside` 时点在层外报 `interact-outside`，末步再走一步完成报 `selection`，`setOpen(false)` 与 `skip()` 报 `programmatic`；展开时不带。
- 42cbbb4: **新增** 树的可勾选模式 `checkable`：勾选与选中各管一件事。行首勾选框与空格键只改勾选集合 `checkedValue`（批量删除、批量授权），点行与确认键照 `selectionMode` 选中（单选即当前项，用来看详情），点行空白处不再顺带勾选。

  - 新 prop：`checkable`、`checkedValue`（受控）、`defaultCheckedValue`；新事件 `checked-value-change`（Vue 另有 `update:checkedValue`，React 为 `onCheckedValueChange`）。
  - `cascade` 与 `checkedStrategy` 在 `checkable` 下作用在勾选集合上，选中集合照朴素规则走。
  - api 与插槽作用域新增 `checkable`、`checkedValue`、`isChecked`、`setCheckedValue`、`toggleChecked`；`isIndeterminate` 在 `checkable` 下看勾选集合。
  - 树项用 `aria-checked` 报勾选、`aria-selected` 报选中；勾选框不占 Tab 位，点它焦点落在所在的行上，不冒泡成行的点击。
  - 行首已是勾选框，选中（当前项）改由品牌淡底行面表达：这一档的行走集合家族的页内持久集合语境（`data-xh-collection-context="page"`）。
  - 不开 `checkable` 时行为不变：`multiple` 档的点行本身就是勾选，适合纯勾选清单。

- afe3952: **新增** 树与树选择的 `defaultExpandAll`（自定义元素写 `default-expand-all`）：一挂上就展开全部已有子项的分支；数据是后取的（挂载时 `collection` 还是空的）就等第一份数据到了再展开，只此一次。还没取回子项的懒分支不算在内，不会一挂上把每个懒分支都请求一遍；同时给了 `defaultExpandedValue` 时以它为准，受控时无效。运行中用 `expandAll()` / `collapseAll()`：连接层 API 上有，Vue 默认插槽与 React 函数式 children 的载荷里有，`<xh-tree>` / `<xh-tree-select>` 是同名方法。`@xihan-ui/headless` 另导出 `expandableBranches(collection)`，受控时把它的结果写进 `expandedValue` 即全部展开。
- d452379: **新增** 树的关键词过滤 `filterText`（自定义元素写 `filter-text`）与 `filter`：检索词非空时树按它裁到只剩命中的那几枝——命中的节点连同整棵子树留下，祖先保留并自动展开；搜索里的展开单独记，不改写 `expandedValue`，清空检索词即回到原来的展开态。匹配规则缺省是标签大小写不敏感包含，`filter` 可换。手写的整棵树里没命中的节点由连接层带 `hidden` 收起，标准结构只铺留下的那几枝；一枝都没命中时空态露面。搜索时节点不可拖。连接层 API 与插槽载荷新增 `searching`，`@xihan-ui/headless` 新增类型 `TreeFilter`。此前要自己裁 `collection`、重铺标记并另记一份展开集合，现在把输入框的值交给 `filterText` 即可。
- bee6e7b: **改进** 树（`selectionMode="multiple"`）与树选择（`multiple`）的多选改为行首勾选框，不再在行尾打勾：行尾对号看不出是多选，点一下本想换选这一项，结果是又勾上了一项。勾选框排在展开箭头之后、文字之前，分支行同样摆一枚，级联半选在方框里画横杠；方框与勾由勾选标记配方画，与 Checkbox 同一副样子（静息 strong 描边透明底，勾上与半选填品牌实心面，条目的语气不改它）。单选与树的 `extended` 档照旧是行尾对号。

  - `item-indicator` 在多选时投影 `data-xh-check-mark`（`checked` / `indeterminate` / `unchecked`）、`data-xh-check-mark-profile="box"`，集合槽由 `indicator` 换成 `check`；不改结构，手写的部件写在行里哪一格都会排到前面。
  - 集合行家族网格多一列 `check`（`prefix` 之后、`text` 之前），只在带勾选框的行里才有，没有勾选框的行照旧是五列。
  - 新增覆盖槽：`--xh-tree-item-checkbox-*` 与 `--xh-tree-select-item-checkbox-*`（`border`、`border-hover`、`bg`、`bg-checked`、`fg`、`radius`、`border-disabled`、`bg-disabled`）。
  - `tree.css` 与 `tree-select.css` 单独引入时多带一份勾选标记配方（`family/check-mark.css`），体积分别涨约 3 kB 与 2 kB。

- c7eaa76: **新增** TreeSelect 的 `lazyMount` / `unmountOnExit`：`lazyMount` 让 content 里的树与搜索框第一次展开时才挂载、之后常驻，`unmountOnExit` 让它们在退场动画播完后卸载、下次展开重新挂载；两项缺省都是 false，现有用法不受影响，展开状态记在机器里、不随卸载丢掉。触发器里的选中文字与标签照旧按 `collection` 算，positioner、content 与空态、在途两个占位一向常驻。Web Components 写作 `lazy-mount` / `unmount-on-exit`：生成的树照同一规则增删，手写的树写进 content 里一个 `<template>`。
- 63d92bb: **新增** 树选择的多选上限 `maxSelected`（自定义元素写 `max-selected`），只在不开 `cascade` 时生效：级联勾选一次带上整枝，对外值的条数又随收敛策略变，上限在那里没有唯一的算法。选满后没选中的节点转 `aria-disabled`、点击与确认键都选不进去；与选择器不同的是，这些节点方向键与连打检索照样落得上去、分支照常展开（展开箭头不带禁用面，光标仍是 pointer）——里面可能有要点掉的已选项。已选的照旧可以点掉，点掉一个即腾出名额。只拦用户这一路的加选，`setValue` 与受控值原样收下；非整数向下取整，小于 1 时不设上限，单选下不生效。连接层 API 新增 `maxSelected`。
- 00fddd4: **新增** 视觉隐藏组件 `VisuallyHidden`（Vue / React 的 `XhVisuallyHidden`，Web Components 的 `<xh-visually-hidden>`）：包住的内容在屏幕上看不见、读屏照读，仍留在无障碍树、布局与表单里，用来给同名链接补上下文、把只靠样式传达的意思写成文字。与 `hidden`、`display: none` 不同，内容不被拿出无障碍树；与 `aria-label` 不同，藏起来的是真实的文字节点，放在任何元素里都读得到。

  - 新增 `focusable`（缺省为假）：里面的链接或按钮获得焦点时整段撤掉隐藏、回到正常排版，焦点离开再藏回去，给「跳到正文」这类跳转链接用；根上落 `data-focusable`。显出来的样子与聚焦环都归里面那个可聚焦元素，组件不另铺面。
  - 解剖只有 `root`，渲染为行内的 `span`；Web Components 由作者写 `data-xh-part="root"` 的行内容器，元素不改动其中的节点。没有状态机、事件与文案。
  - 皮肤 `visually-hidden.css` 的藏法与工具类 `.xh-visually-hidden` 是同一组声明；工具类照旧可用，给不经组件渲染的节点用。

### Patch Changes

- 40522fd: Dialog、Drawer、Command 的遮罩与 ImageViewer、Tour 一样自己带 `aria-hidden="true"`：遮罩是纯装饰，从打开的第一帧起就不进可及树，不再等模态层把面板以外的内容藏起时才顺带藏它。三端在受控打开那一帧的属性因此一致。
- 4633def: **修正** 关系图、饼图、雷达图与桑基图在触控与触笔下按粗指针命中区（`--xh-control-hit-coarse`，44px）拾取，此前一律按 24px；桑基图比 24px 细的流带也朝外放宽到最小命中尺寸。直角坐标图列式数据的粗指针命中区改读同一条令牌，不再写死 44。图表皮肤在根上新增私有度量槽 `--xh-_chart-metric-hit-coarse`，图表度量多了 `hitCoarse` 一项。
- b87191f: **修正** 几处与实现不符的说明文字：Rating 的键盘说明写明开着 `clearable`（缺省开）时在最小档再按减键会清零；Combobox 的键盘说明补上给了 `filter` 时由组件按输入串筛选；Tabs 形态的取值写成 `segmented`；FieldArray 的 `layout` 写明各列下限之和超过容器时表格区自己横向滚动；TimeRangePicker 的 `lazyMount` 不再提并不存在的底栏；GraphChart 的 `view` 写明关掉 `zoom` 时视图回到原样；Field、Fieldset 的 `parts` 不再引用内部函数名。BackTop、FloatButton、Carousel、ColorSwatch、ButtonGroup 的说明去掉内部代号，Carousel 在 React 与 Web Components 里的尺寸说明与 headless 一致。
- 5ba3d59: **新增** `createResizeObserver(win, callback)`：元素所属的窗口有 ResizeObserver 就建一个，没有给 `null`。Table、Virtualizer、Scrollbar、Truncate、QuestionFlow、FieldArray、MarkdownStream、图表与滑动指示条等十余处各写的探测改用它，行为不变。ExpressionInput 原先判的是全局的 ResizeObserver，现在按输入框所属的窗口建，放在 iframe 里也能随尺寸重量。
- f0612bb: **新增** `matchTypeaheadIndex(count, from, query, textAt, skip?)`：连打检索的匹配规则，与条目是 DOM 节点还是数据无关（普通前缀允许命中当前项，同一字符连打从下一项轮换，不分大小写、去掉首尾空白）。`matchTypeahead` 与 headless 虚拟集合按数据条目的检索原先各写一遍这条规则，现在都建在它上面，行为不变。
- 88b4a08: DatePicker 开了 `showTime` 时，带着已选值展开面板、或由快捷选项与命令式写值时，聚焦日只取选中值的日期段：原先整串日期时间（如 `2026-07-15T10:30`）写进聚焦日，与日历按日期比对格子的口径不一致。
- ffe127e: **修复** FileUpload 开了 `directory` 时，React 里的隐藏输入没有带上 `webkitdirectory`，点开的仍是选文件而不是选目录：连接层原先给这个属性写布尔 `true`，React 不认这个属性名，会丢掉它并报警告。现在按 DOM 口径写空串表示在场，Vue、React 与 Web Components 都带得上。
- 7660490: **内部整理** 「正的有限数，否则取缺省」（时长、间隔、尺寸、比例）十几处各写一遍，`Number.isFinite(x) ? x : 0` 的同名局部函数五份，收进 headless `shared/number` 的 `positiveOr` / `finiteOr`；pointer 包内两份合成一份。图表里返回 null 的两个变体语义不同，没动；motion 那一份留在原处。行为不变。
- b4b9ce5: **调整** 部件没写内容时皮肤画的兜底字形（关闭钮的叉、翻页与展开箭头、选中对号等）改由家族配方 `family/glyph.css` 统一画：连接层在这些部件上投影 `data-xh-glyph`，配方给字形的盒、基线微调、`currentColor` 填色与遮罩，皮肤只在要画的那一态写 `content: ''`，并把字形令牌交给私有槽 `--xh-_glyph-mark`，各皮肤里逐字重复的那段画法随之删去，字形的尺寸、位置与颜色不变。
- 3e4ddb1: **修复** 网格列表的 Enter 三端不一致：Vue 与 Web Components 里 Enter 恒为行主操作，React 却在作者没传 `onAction` 时把 Enter 当成选择。现在三端都按文档的约定走：Enter 恒为行主操作（没接 `action` 时什么也不做），选择只归 Space 与点行。只依赖 React 里 Enter 选中的用法，改按 Space。
- 4e0cb0c: **内部整理** 三处零散的重复收成一份：日期与时间四个选择器机器的列滚动目标改用 `shared/time/column-scroll` 的 `columnScrollTargetOf`；字段数组的 `moveRow` 改为转调 pointer 的 `moveItem`（导出名保留，非整数下标也按越界原样返回）；弹性布局、栅格、表单与瀑布流四处本地的断点档位清单改用 core 的 `BREAKPOINT_TIERS`。行为不变。
- 9d5e7f6: **调整** 部件的收起态改由公共层 `hidden.css` 统一给：带 `data-scope` 与 `data-part` 的节点写着 `hidden` 就不显示，规则排在全部皮肤之后、特异度 (0,5,0)，压得过皮肤里给部件写的 `display`。138 份皮肤里各自补的 558 条 `<部件>[hidden] { display: none }` 随之删掉，计算样式不变。字段与字段集的错误文案带着 `hidden` 仍要留着那一行，连接层给它投影 `data-xh-hidden-visible` 退出这条规则。新增导出 `@xihan-ui/styles/hidden.css`，主入口与 Vite 插件都会带上它；只引单份皮肤文件的，要把它一起引入。
- 4548510: **修正** ImageViewer 的 `size` 说明三端一致：翻页钮与关闭钮随它取控件高（28 / 32 / 36px 圆形，紧凑档各低 4px），工具条按钮不随它变；React 与 Web Components 里原先写的 32 / 40 / 48px 与「关闭钮低一档」都不对。
- 84bd0bb: **调整** Table 行与 Tree 节点的拖动守卫改用与 GridList、TagGroup 同一份「行内控件」判定：按在行里不带 `href` 的 `<a>` 上照常起拖，按在 `role="link"` 的元素上不再起拖。Carousel 的可编辑控件判定改用共享实现，行为不变。
- 8d7948c: **内部整理** 四种二维码制（QR、Data Matrix、Aztec、PDF417）的编码器各带一份逐字相同的 UTF-8 取字节函数，收进 `matrix-code/bytes.ts` 共用，行为不变。
- a14a4b4: Menu 持有焦点的条目离开 DOM 时，与 ContextMenu 同一套重挑：指针打开的菜单（本次意图为 none）也就地落到首个可停留条目上，不再留空；此前没有锚点时收到的离场通知按误报处理，不再凭空补一个锚点。
- 2c53cb2: **内部整理** 交给样式的取整与长度格式化一行函数（百分比 5 份、像素 2 份、保留几位小数 5 份、补零 5 份）收进 `shared/number` 的 `cssPercent` / `cssPx` / `roundTo` / `padInteger`，逐值与原写法一致，行为不变。
- 793221b: **修正** pin-input 的格子在机器启动前被聚焦时不再自己失焦。Vue 里由同一次改动触发的父组件 `watch(…, { flush: 'post' })` 排在新挂子组件的 `onMounted` 之前：作者在这种侦听里聚焦刚由 `v-if` 渲出的格子（如异步取回验证方式后聚焦验证码首格）时，格子已经可以聚焦，机器却还没启动。格子的 `focus` 处理器照常派 `INPUT.FOCUS`，生产构建里这条事件被丢弃、锚点仍是 -1，连接层把 -1 当成「撤出整组」把这一格 `blur()` 掉，焦点落到 body，格子收不到 `focusin`；开发构建里则抛 `SEND_BEFORE_MOUNT`。普通文本输入的 `focus` 不照机器状态搬焦点，不受影响。

  现在连接层在机器启动前不接格子的 `focus`；机器启动时认领焦点所在的格子：记下锚点（当前格标记随之落上），越过第一个空格的连同焦点收回第一个空格，`readOnly` 与 `disabled` 落在哪格就认哪格，与逐格聚焦同一裁定。

- 2d2b5bc: **内部整理** 布尔按压通道的两条机器动作（`PRESS.START` 记下按住、`PRESS.END` 撤掉）在 24 个机器里逐字相同，收进 `shared/press` 的 `pressChannelActions`，各机器展开使用。带键的按压通道（记下按住的是哪一项）键名与松开规则因组件而异，照旧各写。行为不变。
- a807f06: **内部整理** 表格与字段数组的横向滚动「贴没贴边」判定两份逐字相同，贴边容差常量三份，收进 `shared/dom/scroll-edges.ts` 共用（滚动区判到头也读同一个容差），行为不变。
- f986dc1: **修复** 步骤条一块面板（`content`）都不写时（只当进度条用、只给 `collection` 的标准结构），触发器不再带指向不存在节点的 `aria-controls`。面板由三端按实际渲染统计后经新的 `parts` 交给连接层，面板挂上之前（服务端直出、首帧）照旧按有面板写。
- 753baa1: **修复** 引导气泡落到视口外：目标贴着视口边、或像页面内容区那样几乎与视口等高时，上下两侧都放不下，气泡守着请求的那一侧伸出视口，标题被裁掉、只露出最后一行说明与按钮。现在放不下就翻到对侧；两侧都窄得放不下时，气泡盖住目标的一部分挪进视口，高度与视口取小、正文在面内滚动，标题与上一步 / 下一步按钮始终看得见。Vue、React 与 Web Components 一致。
- c8edcd3: **调整** 视觉隐藏的部件由连接层投影库内标记 `data-xh-visually-hidden`：Approval、Log、MarkdownStream、MessageFeed、QuestionFlow、Sortable、Table、Tabs、Tree 的 `live-region`，Clipboard、JsonViewer 的 `status`，DiffView 的 `change-label`，ColorPicker、DateField、FileUpload、PinInput、TimeField、TimePicker、TimeRangePicker、ToggleGroup 的 `hidden-input`。`visually-hidden.css` 的配方同时认这个标记，上面 20 份皮肤改为引入它，不再各带一份拷贝；计算样式不变。
- Updated dependencies [9f50e33]
- Updated dependencies [dee22c1]
- Updated dependencies [811bb32]
- Updated dependencies [5537b56]
- Updated dependencies [5ba3d59]
- Updated dependencies [48040b7]
- Updated dependencies [1fc27fc]
- Updated dependencies [cea471e]
- Updated dependencies [1025f14]
- Updated dependencies [d67a674]
- Updated dependencies [a1e6505]
- Updated dependencies [e2518f7]
- Updated dependencies [f0612bb]
- Updated dependencies [7660490]
- Updated dependencies [4d9bfdf]
- Updated dependencies [2a3dd33]
- Updated dependencies [d55d2e1]
- Updated dependencies [b343f29]
- Updated dependencies [e1edb3a]
- Updated dependencies [62a14c1]
- Updated dependencies [1ccf30a]
- Updated dependencies [3b4d4a6]
- Updated dependencies [57e60da]
  - @xihan-ui/core@6.0.0
  - @xihan-ui/pointer@6.0.0
  - @xihan-ui/motion@6.0.0
  - @xihan-ui/viz@6.0.0
  - @xihan-ui/expression@6.0.0

## 5.7.1

### Patch Changes

- f75186f: **修复** 表格把一格滚进可视区（`scrollIntoView`、焦点移入、引导的自动滚动）时停在视口边上，一半压在冻结列底下。连接层把两侧冻结列的总宽写到根上（`--xh-_table-frozen-start` / `--xh-_table-frozen-end`），皮肤据此给滚动容器留出滚动内距；放进滚动区的表格改由不冻结的列头与格子带滚动外距。
  - @xihan-ui/core@5.7.1
  - @xihan-ui/motion@5.7.1
  - @xihan-ui/pointer@5.7.1
  - @xihan-ui/viz@5.7.1
  - @xihan-ui/expression@5.7.1

## 5.7.0

### Minor Changes

- d5a0453: **新增** Badge 换数不再瞬切：露面期间计数变了，计数逐位排出，变了的那几位沿块向滚过去（变大往上、变小往下），没变的位原地不动；多出、少掉的一位（含超过上限的「+」）宽度随之补间、角标跟着伸缩，滚走的那一位播完才摘掉。数值角色 `move` / `continuous`，减弱动效下直接换字；出现与清零仍是原来的弹出与缩小淡出。

  角标没给自定义内容时，indicator 里多了三个部件：`value`（数字部分，rtl 下仍从左往右写）、`glyph`（数字的一位）、`suffix`（超过上限的「+」，随行向排在数字后面）。连接层新增 `glyphs` / `suffix` 与 `getValueProps()` / `getGlyphProps()` / `getSuffixProps()`；`text` 与 indicator 默认插槽的载荷不变。badge.css 因此变大（逐位排布、滚动与列宽补间的规则与关键帧）。

  **修复** Web Components 的 `<xh-badge>` 改了 `count` 之后 indicator 里的数字不跟着变：第一次写进去之后就当成作者内容不再改。现在元素自己写的计数与作者内容分开认，每次都按新计数重写。

### Patch Changes

- @xihan-ui/core@5.7.0
- @xihan-ui/motion@5.7.0
- @xihan-ui/pointer@5.7.0
- @xihan-ui/viz@5.7.0
- @xihan-ui/expression@5.7.0

## 5.6.0

### Patch Changes

- @xihan-ui/core@5.6.0
- @xihan-ui/motion@5.6.0
- @xihan-ui/pointer@5.6.0
- @xihan-ui/viz@5.6.0
- @xihan-ui/expression@5.6.0

## 5.5.2

### Patch Changes

- @xihan-ui/core@5.5.2
- @xihan-ui/motion@5.5.2
- @xihan-ui/pointer@5.5.2
- @xihan-ui/viz@5.5.2
- @xihan-ui/expression@5.5.2

## 5.5.1

### Patch Changes

- @xihan-ui/core@5.5.1
- @xihan-ui/motion@5.5.1
- @xihan-ui/pointer@5.5.1
- @xihan-ui/viz@5.5.1
- @xihan-ui/expression@5.5.1

## 5.5.0

### Minor Changes

- 6549e85: **新增** `trackMarkdownStreamCaret(root)`：把流式光标贴到正文最后一个字后面，收尾时在原处淡出；返回释放函数。三个适配器的外壳都已接好，自己拼外壳时在挂载后调用。

  **修复** MarkdownStream 写完时光标硬切：光标从生长块挪到外壳上（外壳的 `::after`），整段流式期间是同一个。出字后它贴在正文最后一个字后面（落点从字的矩形量出，不往已消毒的 html 里注入节点），块定稿、换到下一块时跟着走、不重播进场；流结束时在最后一个字后面原地淡出（`exit` 档），播完才藏起。光标的字号跟着末字，标题后面的光标跟标题一样高。生长块不再为光标多占一行，收尾时正文不再往上跳一行。

  外壳在流式期间带 `data-caret`（原先只在一块都没来时带），一块都没来时带 `data-empty`，闪烁改挂在 `[data-caret][data-empty]` 上；块上不再发 `data-caret`，要认生长块用 `data-live`。

  markdown-stream.css 涨了约 650 字节，涨在外壳光标的定位、在场与不在场两态的规则上。

- d25f9a5: **新增** `expandIn`：一块刚露出来的内容按实测高度展开，块尺寸、内缩、边框与透明度从 0 补到原样，父级的行距随之让出；给自己掌握开合时机的部件用。

  **新增** Heatmap 的 `tooltipCell`：详情条里该写的那一格，显示时同 `activeCell`，隐去时留着上一回露面的那一格；Vue 与 React 的缺省结构往详情条插槽里传的改为它。

  **修复** 图表提示框隐去时硬切：饼图、直角坐标图、漏斗图、关系图、层级图、雷达图、桑基图与热力图的提示框（详情条）隐去时淡出（`exit` 档），Headless 留着上一回露面的内容与落点，淡出途中不先变空、不跳回绘图区原点（API 的 `tooltip` 字段收起后因此留着上一回的内容，从没露过面时才是 null；露不露看 `getTooltipProps` 的 `data-state`）；`visibility` 只写在隐去那一档，出现时当帧可见。

  **修复** 警示条关掉之后再显示时硬切：按实测高度展开，下面的内容一路挪下去，与退场的收占位对称；展开途中再关掉时从此刻的高度接着收。挂载时就显示着的直接呈现。

  **修复** 骨架屏加载完之后再开始加载时硬切：骨架从 hidden 露面时淡入；挂载时就在加载的直接呈现（`data-instant`）。

  **修复** Truncate 收回的补间途中展开钮一闪而没：补间里盒子仍按铺开的排法摆着，量出来是「没被裁」，连接层就把展开钮与 `data-state` 撤掉了。现在补间进行中不量，播完再量一次；`tweenBlockSize` 返回的开始函数改为交回这一段播完的时刻。

### Patch Changes

- dc58f42: **修复** 工具调用的审批面硬切：进入待审批时按实测高度展开，批过（或拒绝）之后由替身从原高度缩回去、同帧淡出，下面的结果区随之挪过去；阶段状态 chip 换档时底色、描边与字色淡变。根部件带上 `id` 供高度补间找到它。

  **修复** 审批卡判过之后待决圆点当场消失：圆点停下呼吸、原地淡出（`exit` 档），播完连接层才写 `hidden`，与结果那一格的露面交接；又回到待决时即刻露面。圆点带上 `id` 供机器等它的淡出。

- 57ea77d: **新增** `trackDisclosureMotion`：密集展开（子层里排着多行、套不上单行网格的那种）按实测高度补间。展开时子层块尺寸从 0 补到实测高度、同帧淡入；收起时在原处放一个替身从原高度缩到 0、同帧淡出，播完即移除；父级的行距随高度一起让出，展开第一帧与收起最后一帧都不跳；收起中途再展开从替身此刻的高度接着长。开合按 `hidden`、`data-state="closed"` 或卸下来认，宿主的渲染写法不变。`hold()` 让接下来的批量变化当场落定，一次翻动超过三枝时也当场落定；`alongside` 让随别的节点一起来去的子层交给那边的列表动效。

  **新增** `tweenBlockSize`：同一个盒子换一副排法时，从旧高度补到新高度；`hold` 里的离散样式整段保持，收回时把行数夹紧这类当场生效的排法推迟到补间播完。

  **新增** `trackListMotion` 的 `enabled`：返回 false 的那一批新到条目直接呈现，不放替身、不补偿换位。

  **修复** 树、树选择、JSON 查看器、侧导航内联子层与表格详情行的展开收起硬切：现在按上面的补间展开与收起，展开箭头随子层同时长、同曲线（`expand` / `collapse`、`disclosure`）转向。侧导航搜索换枝、折叠换装当场落定；虚拟滚动的树与表格不补。

  **修复** 树形表格展开、收起子行硬切：由表格管展开（行声明了 `parentId` 或 `expandable`）时，新到的子行播 `xh-item-in`、同一批按到达顺序错开，收起的子行由替身留在原处淡出，下面的行从旧位置滑到新位置；排序、换页与刷新换来的整批行直接呈现。表体在接上之前的首帧带 `data-instant`。

  **修复** Truncate 铺开与收回硬切：盒子高度从旧排法补到新排法，收回时多出来的行随盒子收进去，不先被一刀裁掉。

  退场替身（列表离场与密集展开收起时留在原处的那一份）不算条目：`queryItems`、列表动效与换位补偿都跳过它，键盘导航越过它。

- 2759b26: **修复** 条件编辑器增删条件与子组、上下挪动时全部硬切。现在接上列表动效：首帧就在的直接呈现，之后新加的条件与子组播 `xh-item-in`、同一批按到达顺序错开；留下来的从旧位置滑到新位置（`translate`，`move` 档）；带 `id` 的条件被删时，替身留在原处淡出、播完即移除。

  没写 `id` 的条件按位置认身份：删中间一行时视图按位置复用节点，真正卸下的是最后一个，给它放替身会在末尾淡出、像删错了行，所以这类条件与子组被删时不放替身。根部件带上 `id` 供列表动效找到它，接上之前的首帧带 `data-instant`。修在 Headless 与皮肤，Vue、React 与 Web Components 三端同步生效。

  `filter-builder.css` 体积基线从 9159 字节升到 10202 字节（去注释压空白后）：涨在条件与子组的进场、离场替身两条规则，两者补上的 `translate` 过渡，以及根上供替身定位的 `position: relative`。

- 2d7f061: **修复** 代码视图点开折叠块时露出来的行硬切：用户点开过的块里的行带 `data-revealed`，从收起变回露出、重新得到盒时播 `xh-drop-in`，与差异视图点开折叠格同一副；挂载时就展开着的块不播，收起是整段上下文，当场落定。

  **修复** 关系图按 `+` / `-` / `0` 缩放与回到原样时一步跳过去：视图从此刻补到目标（`move` / `continuous`），缩放走几何插值、平移按缩放线性走，绕绘图区中心缩放时中心那一点全程不动；减弱动效下直接到位，滚轮与拖动跟手、当场落定，并撤掉还在播的补间。

- 057bd6c: **修复** 网格列表的行增删、换批没有进退场：新到的行直接出现，删掉的行当场消失，留下来的行跳到新位置。现在接上列表动效：首帧就在的行直接呈现，之后新到的行播 `xh-item-in`、同一批按到达顺序错开；删掉的行由替身留在原处淡出，播完即移除；留下来的行从旧位置滑到新位置（`translate`，`move` 档）。根部件带上 `id` 供列表动效找到它，接上之前的首帧带 `data-instant`。修在 Headless 与皮肤，Vue、React 与 Web Components 三端同步生效。

  `grid-list.css` 体积基线从 8282 字节升到 9327 字节（去注释压空白后）：涨在行的进场、离场替身两条规则，行过渡补上的 `translate`，以及根上供替身定位的 `position: relative`。

- 6c4a1ef: **新增** `markGhost` 从包主入口导出：替身的公共标记（摘掉整棵子树上的 id、表单名与 `data-xh-part`，标上 `inert`、`aria-hidden` 与 `data-xh-ghost`），列表离场、密集展开收起与换图共用。

  **修复** 头像与图片换图时硬切：换了 `src`、新图还在载入时，旧图的替身原样盖在原处（src 取上一回载好的那一张，不取宿主此刻写进 DOM 的新地址）；新图载好或载入失败那一刻替身淡出、播完即移除，与新图的淡入交叉，中间不露一拍底色或回退内容。图片部件带上 `id` 供机器找到它。

  `avatar.css` 体积基线从 2024 字节升到 2408 字节、`image.css` 从 2334 字节升到 2716 字节（去注释压空白后）：两份各涨在旧图替身的定位规则与它的退场规则。

- 3bc7ab7: **修复** 锚点与导航菜单的滑动指示条出没硬切：没有可指的项时（锚点滚出全部区块、导航菜单收起面板）先在原处淡出（`exit` 档），播完才清掉落点、连接层这时才写 `hidden`；之前落过位、又有了可指的项时原地淡入（`enter` 档），首次落位照旧直接呈现。淡出途中又有了可指的项时从此刻的透明度淡回来。

  **修复** 漫游引导展开着换步时气泡里的字硬切：标题与说明原地淡入，随气泡一起滑到新位置；刚展开那一次随气泡进场，不另播。

- ead890e: **修复** Alert 在没有 Web Animations 的宿主（jsdom、旧引擎）里收起时状态机崩溃：量退场高度前撤掉在播展开段的那一步，先看宿主有没有 `getAnimations`。

  **修复** GraphChart 键盘缩放补间时把每一帧都写进可绑定的 `view`：受控时一次按键派发一串 `view-change`，`data-zoomed` 也要等补间播完才对。现在逻辑视图一按键就落到目标、只派发一次，补间只走画面；受控时画面停在此刻，等宿主写回目标才补过去。没排版（隐藏着、无布局的宿主）时直接到位。

  **修复** JsonViewer 的 Vue 与 React 适配器没建 scope：根与树的 id 由计数器派生，每挂一次换一个号，服务端与客户端对不上。现在和其它组件一样由适配器的 id 生成器派生。

  **修复** FunnelChart 提示框收起淡出时色标先藏起：色标的色阶位跟着提示框的内容与落点一起留住，淡出途中样子不变，三端一致。

- 9615721: **修复** 侧导航的宽度交给外层容器时，收起与展开不等宽度过渡：`--xh-side-nav-w` 与 `--xh-side-nav-collapsed-w` 设成 `100%`、由外层侧栏自己过渡宽度，导航根上没有过渡，排布当场换成图标栏。收起时侧栏还宽着，行文字就被裁掉；展开时侧栏还没长开，文字就先淡入。

  现在换排布前，除了导航根自己的过渡，还等祖先链上改盒宽的过渡（`width`、`inline-size` 及其上下限、`flex-basis` 等）走完：收起时文字先淡出、落定才裁掉，展开时容器长开之后文字才淡入；减弱动效下宽度令牌是 1ms，照旧即刻落定。修在 Headless，Vue、React 与 Web Components 三端同步生效。

- fed475a: **新增** `tweenBoxSize`：外壳换装了一份内容、两向尺寸都跟着变时，从旧尺寸补到新尺寸（`move` / `continuous`），overflow 整段裁着。

  **修复** 穿梭框搬运时条目硬切：搬过去的条目在目标一侧播 `xh-item-in`、同一批按到达顺序错开，原来那一侧由替身留在原处淡出，留下来的从旧位置滑到新位置；检索与翻页换来的条目直接呈现，虚拟滚动的一侧不接。列表在接上之前的首帧带 `data-instant`。

  **修复** 标签页增删标签硬切：新加的标签与分隔线原地放大淡入（`xh-pop-in`），关掉的由替身收小淡出（`xh-pop-out`），后面的标签从旧位置滑过来；标签带在接上之前的首帧带 `data-instant`。

  **修复** 面包屑换路径时层级硬切：新到的层级、分隔符与省略位淡入，走掉的由替身留在原处淡出，留下来的从旧位置滑到新位置；首帧直接呈现。列表带上 `id`。

  **修复** 导航菜单换张硬切：旧的一张当场撤下，新的一张带 `data-switching` 原地淡入；共享外壳留在原处，尺寸从旧的一张补到新的一张。

  **修复** 日历翻页与换视图硬切：新的一页网格原地淡入，不横移；区间并排的两面一起淡入。

  **修复** 滑块点到轨道上那一跳硬切：拇指与区间从旧位置补到落点（`move` 档），键盘与程序改值同样补过去；按住之后一挪动就跟手（`data-following`），不带过渡。

  **修复** 浮动面板收拢与还原硬切：内容面的高度从旧的一档补到新的一档；收拢时正文由替身随内容面一路收短、同帧淡出，还原时正文当场露出、随内容面展开。

  `breadcrumb.css` 体积基线从 6779 字节升到 7668 字节、`slider.css` 从 9826 字节升到 11029 字节（去注释压空白后）：前者涨在层级、分隔符与省略位的换位过渡、进场与离场替身三条规则和列表的定位，后者涨在拇指与区间的跳位过渡和跟手时撤掉过渡的两条规则。

- d7818aa: **修复** 表格排序、筛选改了行序时，行直接跳到新位置：换位动效原来只在拖放落下与键盘换位时接上。现在排序、筛选提交之前同样记下每一行此刻的排布位，宿主或表格自己按新次序重排之后，留下来的行从旧位置滑到新位置（行的 `translate` 过渡，`move` 档），落定即归零。虚拟滚动的行由虚拟化逐帧定位，不接这套补偿。修在 Headless，Vue、React 与 Web Components 三端同步生效。
- Updated dependencies [57ea77d]
- Updated dependencies [6c4a1ef]
- Updated dependencies [fed475a]
- Updated dependencies [d25f9a5]
  - @xihan-ui/core@5.5.0
  - @xihan-ui/motion@5.5.0
  - @xihan-ui/pointer@5.5.0
  - @xihan-ui/viz@5.5.0
  - @xihan-ui/expression@5.5.0

## 5.4.1

### Patch Changes

- 718f869: **修复** 分格输入的值被外部整份改写时，焦点留在越过第一个空格的格子上：受控值被宿主改写（如提交失败后清空验证码）、`setValue` / `clear`、表单重置都不经过逐格编辑那一路，填满后停在末格的焦点原地不动，这一格此时已退出 Tab 序列、本不该落焦。接着敲的第一个字符落进末格、之后才被拨回首格，重输 `3531` 得到的是 `5313`。

  现在值一变，焦点若在组内且越过了第一个空格，锚点连同焦点一起收回到第一个空格上；焦点不在组内时不动，外部写入不会把焦点抢进来。修在 Headless，Vue、React 与 Web Components 三端同步生效。

  - @xihan-ui/core@5.4.1
  - @xihan-ui/motion@5.4.1
  - @xihan-ui/pointer@5.4.1
  - @xihan-ui/viz@5.4.1
  - @xihan-ui/expression@5.4.1

## 5.4.0

### Patch Changes

- @xihan-ui/core@5.4.0
- @xihan-ui/motion@5.4.0
- @xihan-ui/pointer@5.4.0
- @xihan-ui/viz@5.4.0
- @xihan-ui/expression@5.4.0

## 5.3.0

### Minor Changes

- 409e204: **修复** 下拉、菜单这类浮层开着时，悬停出现的浮层压在它上面会挡住它的层外按下：悬停卡片（HoverCard）、引用的悬停预览（Citation `previewMode="hover"`）、悬停展开的菜单（Menu `openOnHover`）与浮动按钮（FloatButton `expandTrigger="hover"`）在场时，按它们的触发器、按在它们里面，下面那张下拉都不收；按空白处只收了它们，下拉要再点一次。它们登记的是 `popover` 层，消解层按栈序把它们当成开在下拉里的子层，可它们悬停就出现，与下拉并没有嵌套关系。

  现在这四种层与提示（Tooltip）走同一条规则：留在栈里时只护着它开在其内容里的层（那一层的根节点装着它的根节点或某个分支），与它无关的更低的层照常消解。下拉开着时按它们的触发器、按在它们里面、按空白处，下拉都照常收起；按空白处时它们和下拉一并收起。嵌套关系照旧受保护：悬停卡片开在弹出层、对话框里时，按在卡片里外面那层不收。Escape 的次序不变，仍先收栈顶。点击展开的菜单与浮动按钮经按下打开，行为不变；子菜单缺省悬停展开，也按这条规则走，它的触发条目在父菜单里，父菜单照旧受保护。Vue、React 与 Web Components 三端同步生效。

  连带的一处变化：悬停展开的菜单会把焦点拿进自己的内容里，下面与它无关的下拉在菜单出现后随即因失焦收起，不用等按下。此前菜单被当成下拉的子层，焦点移进菜单不算离开下拉。

  **新增** `Layer` 的可选成员 `opensOnHover`：登记层时写 `true`，表示这一层悬停就出现、不经按下打开，挡下层外交互时只护着它开在其内容里的层；缺省按 `kind` 取，内联层为 `true`，其余为 `false`。`shouldDismiss()` 按同一条规则判。`@xihan-ui/headless` 新增 `menuOpensOnHover(props)`，给出一张菜单是不是悬停就展开（写了 `openOnHover` 按它，没写时子菜单开启、普通菜单关闭），自建适配器登记菜单的层时用它填 `opensOnHover`。

### Patch Changes

- 35c0b95: **修复** 弹出层、对话框里一颗带提示（Tooltip）的按钮，提示在场时按层外要按两次才收得掉外面那层：浮层打开后初始焦点落在这颗按钮上，提示随聚焦出现，这时按层外只收了提示；指针悬停出来的提示在移开后的收起等待与退场那一小段里按层外，同样没反应。提示否决层外票或收到关闭意图还没退栈时，会护着它开在其内容里的那一层。

  现在内联层（`kind: 'inline'`，即 Tooltip、SideNav 折叠态的行提示与 NavigationMenu 的面板）只在交互落在它里面、或它还判不了这次交互时护着它开在其内容里的层；交互落在层外时它谁也不护，提示和它所在的弹出层、对话框、导航面板在这一下一并收起。按在提示里外面那层不收、Escape 仍先收栈顶的提示，这两条不变；`popover`、`modal` 两种层的行为不变。

  两层一并收起后各播各的退场。库内的浮层在退场播完、要释放层与行为资源时，先等开在它里面的层退栈，不再出现父层先释放的乱序（`core.layer.dispose-not-top`）：Popover / Popconfirm、Dialog / Drawer、ImageViewer、Tour、NavigationMenu 以及下拉、选择器、悬停卡片等其余浮层都按这条走。只等开在它里面的层，与它无关的层压在上面时照常从中间释放；等的期间它已经关闭、内容已经失活，滚动锁、焦点域的释放和 Dialog / Drawer 的 `onExitComplete` 随之晚到里面那层退栈之后，通常不超过一次退场的时长；组件卸载不等。`LayerRegistry` 新增可选方法 `nestedAbove(layer)`，给出栈中压在某层上面、登记时记下开在它里面的层。

- 3394826: **修复** SideNav 折叠成图标栏后，点一行，名称提示收起又立刻被重新打开，并且一直挂到这一行失焦。点击同时把焦点带到这一行上，这次聚焦又把提示按「聚焦打开」展开。现在与 Tooltip 一致：按下之后，点击带来的那次聚焦不再把名称提示打开；指针移开再回来，或者用键盘走到这一行，提示照常出现。
- 83e538b: **修复** 按下带提示（Tooltip）的按钮后，提示收起又立刻被重新打开，而且之后指针移开也不收，要等按钮失焦。按下时提示让位给真正的操作，但点击同时把焦点带到按钮上，这次聚焦被当成键盘聚焦，提示又按「聚焦打开」展开，聚焦打开的提示不随指针移出收起。委托模式（`delegate`）早就挡掉了这次聚焦，普通模式没有。

  现在两种模式一致：按下之后，点击带来的那次聚焦不再把提示打开。指针移开再回来，或者动了键盘之后再聚焦到按钮上，提示照常出现；键盘 Tab 到按钮上照旧立即展开。Vue、React 与 Web Components 三端同步生效。

- Updated dependencies [409e204]
- Updated dependencies [16b693f]
- Updated dependencies [35c0b95]
  - @xihan-ui/core@5.3.0
  - @xihan-ui/motion@5.3.0
  - @xihan-ui/pointer@5.3.0
  - @xihan-ui/viz@5.3.0
  - @xihan-ui/expression@5.3.0

## 5.2.0

### Minor Changes

- a0ba0f9: **调整** 手风琴与折叠区域改成更轻的一副样子。手风琴缺省形态由 `outline` 改为 `ghost`：不画外框，条目之间一条 `--xh-border-subtle` 细线（`outline` / `subtle` 的条目分隔线同样换成这一档），要回到描边面写 `variant="outline"`。两者都不再给正文铺淡底、不再在标题与正文之间画线，也不再让展开的标题加粗（开合时标题宽度不再跳）；要回到旧样子，写 `--xh-accordion-content-bg: var(--xh-bg-muted)`、`--xh-accordion-content-border: var(--xh-border-default)`、`--xh-accordion-trigger-font-weight-open: var(--xh-font-weight-medium)`。正文改取 `--xh-fg-muted`。标题栏 md 由 41px 增到 45px（sm / lg 同步放宽），正文上内缩收到 4px、下内缩放到 16px。手风琴标准结构（只给 `collection`）的指示器改排在标题之前；指示器不再是收起朝下、展开朝上，而是收起朝行尾、展开朝下，手写结构把指示器写在最前面时，紧跟其后的标题自动吃掉余量（不必再写 `margin-inline-end: auto`）。标题折行时箭头对着第一行。
- a7f81af: **新增** Button 多两档形态：`variant="dashed"` 与 outline 同一套底、字与阶梯，描边改虚线，用于「添加一项」一类入口；`variant="link"` 是不铺面、不画边的文字钮，字取 `--xh-fg-brand`（写了 `tone` 取语气前景），悬停与按下换 `--xh-fg-brand-strong` 并加下划线（`text-underline-offset` 取 `--xh-space-1`），禁用取 `--xh-fg-disabled`、不画下划线，盒的高度与内衬照按钮档、与同排按钮对齐。新增类型 `ButtonVariant = ActionVariant | 'dashed' | 'link'`，Button 的 `variant` 改取它；ButtonGroup、Toggle 等其余按钮形触发器仍取 `ActionVariant`。两档的面由 Action Control 配方给（形态矩阵由四档扩到六档）。
- ffda198: **新增** 组合框的内置过滤 `filter`：给了 `collection` 再写 `filter="contains"`（显示文本包含检索词）或 `filter="startsWith"`（以检索词开头），本地候选就按用户打的字筛，不必再自己接 `inputValue` 写过滤；两种口径都不分大小写，也可以给函数 `(node, query) => boolean` 自己判（Web Components 经 `filter` property 给函数，特性只认两种口径）。检索词是用户打的那段字：选中后输入框回显的选中项文字、`inputBehavior="autocomplete"` 补出的那段都不拿去筛，再展开看到全部候选；选中、提交自定义值、清空、失焦与表单重置时检索词作废。没写 `filter` 时行为不变，候选仍由调用方按 `onInputValueChange` 换，远程搜索照旧这么写。

  `api.collection` 给了 `filter` 时是筛过的那份，标准结构、条数、空态、高亮与 Virtualizer 的 `count` 都以它为准；已选项的标签文字仍从全集取。headless 另导出 `filterComboboxNodes` 与 `ComboboxFilter`、`ComboboxFilterMode` 类型。

  组合框的标准结构只在给了 `name` 或必填时才铺表单影子：两样都没有时影子既不提交也拦不住空表单，Web Components 只写 `root` 时也就不再留下一个没接线的空节点。

- 9d7301a: **新增** 对话框与抽屉的 props 写法：不写子内容时按标准结构（`dialogStructure` / `drawerStructure`，两者同一份面板结构）铺出触发器、页头（标题与说明）、正文、页脚与关闭钮，一个组件加三个 prop 就是一个确认对话框：

  - Vue：`trigger-text`、`title`、`description`，正文与整段页脚走 `body` / `footer` 插槽，`trigger` / `title` / `description` 插槽压过同名文字；
  - React：`trigger`、`title`、`description`、`body`、`footer` 五个 ReactNode 属性；`XhDrawerRoot` 的 `title` 因此不再作为原生 title 属性写到根上；
  - Web Components：`trigger-text`、`title-text`、`description` 三个属性，`slot="body"` / `slot="footer"` 等宿主直接子节点搬进对应部件。

  页脚按 `actions` 铺取消与确定两颗钮（`alert` 只有确定，`none` 不铺），`confirmText` / `cancelText` 改字，缺省取语言包；抽屉的语言包补上 `ok` / `cancel`。

  两个组件的 anatomy 各新增 `confirm-trigger` 与 `cancel-trigger` 两个部件（Vue / React 的 `XhDialogConfirmTrigger`、`XhDialogCancelTrigger`、`XhDrawerConfirmTrigger`、`XhDrawerCancelTrigger`），与气泡确认同一套确认门：确定发 `confirm`，`onConfirm` 返回 thenable 时等它兑现才收起、确定钮转圈，期间 Escape 与点外面关不掉，拒绝留在原地并发 `confirm-error`（Web Components 交给 `confirmAction` 属性）；取消发 `cancel-press` 并收起；关闭钮随时收得起，挂起中的确认随之作废。connect 新增第三个参数接这两颗钮的意图与 pending / actionError 两个状态通道，API 新增 `pending`、`actionError`、`confirm`、`cancel`。确认门从气泡确认里抽成共享模块，气泡确认的行为不变。组合写法照旧。

- b6161d7: **新增** 录入控件放进表单字段组即按字段名读写值表：`XhFormFieldGroup`（Web Components 为 `data-xh-part="field-group"`）里的控件自己没给值时，初值取表单的 `defaultValues`，改动写回表单，表单重置或 `setFieldValue` 改了这个字段控件跟着变，不必再写 `v-model`、`value` / `onValueChange` 或监听 `value-change` 后回写，也不必再写 `:invalid="invalid"` 与值的类型断言。值落在哪个 prop 由控件决定（多数是 `value`，开关与复选框是 `checked`，文件上传是 `files`），37 个录入控件已登记。控件自己给了值（`null` 也算）就一概不接，作用域插槽里的 `value` / `setValue` 手动接法照旧可用；组件内部借来跑的子控件与字段边界、浮层 Portal 后面的实例不接。

  headless 新增 `formModelOf`、`formFieldModel`、`bindFormModel` 与 `FormModel`、`FormFieldModel` 类型；Vue / React 的 `useMachine` 与 Web Components 的 `MachineController` 新增 `formField` 选项，组件内部借来跑子机器时传 `false`。

  **修复** Vue 的 `XhSwitch` 没写 `default-checked` 时不再被归一成 `false`，与复选框、React 与 Web Components 一致：受控的开关放在原生表单里重置时，不再把宿主没说过的 `false` 当成初值报出去。

- 1295823: **新增** 表单的值类型泛型：根组件按 `defaultValues`（或 `values`）推断整表的值类型，`rules` 与 `validate` 交回的键只能写它的字段，字段名拼错编译即报错；`onSubmit`、`onValuesChange` 拿到的 `values` 与插槽（React 是函数式 children）里 `setFieldValue(name, value)` 的值都按字段收窄，数组路径逐段检查。字段组推断不到根上的值类型，新增 `defineFormFields<值类型>()`（Vue、React）：拿到的就是字段组与错误摘要条目本身，只在类型上收窄，`name` 只能写字段，插槽里的 `value` 与 `setValue` 是那个字段的类型。Web Components 写 `querySelector<XhFormElement<值类型>>('xh-form')`。`FormSchema<TValues>`、`FormApi<T, TValues>`、`FormRules<TValues>` 与各回调载荷带上值类型参数，缺省仍是宽松的 `FormValues`。规则另写成常量时标成 `FormRules<值类型>`，另写的 `validate` 参数标成值类型、返回 `FormErrorPatchOf<值类型>`，React 里把插槽载荷另存成变量时标成 `FormRootSlotProps<值类型>`：标成不带参数的宽松类型再配上有具体类型的 `defaultValues` 会被判为字段名不符。headless 新增 `FormFieldName`、`FormFieldPath`、`FormPathValue`、`FormErrorPatchOf` 类型。Vue 在模板里由 Volar 推断，`h()` 推断不了泛型，那里按宽松的值表检查。

  **新增** 表单的 `schema`：收 Standard Schema，zod、valibot、arktype 的 schema 直接交进去，组件只依赖接口、不引入任何校验库。交给它的是嵌套对象（数组路径的字段按段写回原位），它报的问题按 `path` 落到字段上，同一字段只留第一条，没有路径的记在空字段名下；同一字段几边都报错时 `rules` 优先、`validate` 其次、`schema` 最后。异步 schema 照常走 `validating`。headless 新增 `FormStandardSchema`、`FormStandardResult`、`FormStandardIssue` 类型。

- 2093c45: **新增** 菜单的 `translations.trigger`：触发按钮里只放图标（皮肤画的字形、没有文字）时，名字写在这里，落成按钮的 `aria-label`；菜单容器仍经 `aria-labelledby` 指回触发器，跟着取到同一个名字。不写时照旧由按钮里的文字命名。它取自实例自己的内容，语言包不收。
- f922b2f: **变更** 浮层第一次打开时才加载浮层机制：消隐层、焦点域、滚动锁、背景失活、Portal 视觉桥、多选标签动效、定位引擎与浮层里的自绘滚动条不再进首屏，使用者的打包器把它们切成按需块。只用 `XhSelectRoot` 时首屏从 53.5 kB 降到 33.1 kB（gzip），`XhMenuRoot` 51.5 → 33.4 kB，`XhDialogRoot` 40.0 → 27.4 kB，React 的 `XhSelectRoot` 56.1 → 35.5 kB。

  - 何时取：浮层挂载后，文档上第一次有交互（指针移进来、按下、按键、聚焦、触摸）就在后台取；挂载时就开着的立刻取。加载过一次之后整页同步，与静态引入一样。
  - 没到时打开：展开态、ARIA、`data-state` 与事件当场生效，资源到了再接上。靠定位的浮层落位前本就藏着；对话框、抽屉、图片查看器、命令面板的内容等按需块到了才露出来。等的这段时间 Escape 与点外面不收起，等的时候已经关掉就不再接、不抢焦点。加载失败不缓存，下一次打开重新取。
  - 第一次打开也要同步：启动时调一次适配器新导出的 `preloadOverlay()`（Vue / React / Web Components 都有）。

  Core 新增 `loadOverlayKit`、`overlayKit`、`requireOverlayKit`、`whenOverlayKit`、`prefetchOverlayKit`、`onFirstInteraction` 与 `OverlayKit` 类型，以及 `connectPortalVisualBridge`（Portal 壳的逻辑来源当场登记，搬进壳的控件照旧找得到所在位置的配置与语言包，视觉桥等按需块到了再建）；`createPortalLease` 与 Vue / React 的 Portal 都改用它；`createDismissLayer`、`createFocusScope` 等原有导出不变，直接引入照旧同步。Position 新增 `createDeferredPositionEngine`（同一个 `PositionEnginePort`，引擎本体第一次 `attach` 时才加载，并等浮层按需块到了再量）与 `loadPositionEngine`，各适配器的浮层都改用它。Headless 的浮层外壳新增 `createOverlayKitGate`，`trackPresenceResources` 内置这道闸门。

  体积预算同步收紧：`XhSelectRoot` 56 → 36 kB、`XhMenuRoot` 54 → 37 kB、`XhDialogRoot` 42 → 30 kB；新增四条按需块预算（core 浮层按需块、定位引擎本体、Vue / React 浮层自绘滚动条），`position` 主入口因多了延迟引擎 3.1 → 4 kB。

- dba65a7: **新增** 分页的标准结构 `paginationStructure`：Vue / React 不写默认插槽、Web Components 不写部件（或只写 root）时，按它铺出上一页、按当前页折叠后的页码序列（被折叠的一段是省略位）与下一页，翻页后按页码复用节点，`<XhPaginationRoot :count="196" :page-size="10" />` 一行即可用。Web Components 不必再监听 `page-change` 手动重排页码按钮。首末页钮、跳页框、每页条数与省略位的展开面板不在标准结构里，要用时照旧整棵手写。
- 50fab1b: **调整** 圆角改由一颗种子派生：新增 `--xh-radius-seed`（缺省 8px），`--xh-radius-2xs / xs / sm / md / lg` 依次是它的 0.25 / 0.5 / 0.75 / 1 / 1.25 倍（2 / 4 / 6 / 8 / 10px），删除 `--xh-radius-xl`；`--xh-radius-sm / md / lg` 的取值由 2 / 4 / 8px 变为 6 / 8 / 10px。形状角色随之变成 inset 4px、control / surface / overlay 8px，并新增 `--xh-shape-sheet`（10px）。换风格只改种子：在根上写 `--xh-radius-seed` 即可，各档按比例一起变。

  **调整** 嵌在别的面里的小块按「内层圆角不大于外层减内衬」改取 inset：锚定浮层与候选面板里的选项与菜单项（Menu、ContextMenu、Menubar、Select、Combobox、Cascader、Mention、TreeSelect、ExpressionInput、Command、日期与时间面板的时间列）以及 Transfer 的列表行不再是铺满整行的通栏行，列表两侧各留 4px 内距（`--xh-*-content-px` 等覆盖槽的缺省值由 0 变为 `--xh-space-1`），行取 inset 圆角；Collection Item 配方的缺省圆角由 control 改为 inset；Tabs segment 的标签与滑块、RadioGroup segmented 的段、字段里的已选标签与 TagsInput 的条目改取 inset。Dialog、Drawer 朝向页面的两个角与 Notification 卡片改取 sheet。

  **调整** 锚定浮层的箭头端距 `OVERLAY_ARROW_PADDING` 由 4 改为 8，与 8px 的浮层圆角对齐（`@xihan-ui/headless`）。

- fb9d04b: **移除** 液态粘连。`data-material="liquid"` 下 FloatButton 的展开动作不再从触发器里分离、收起时不再融回，触发器与动作之间不再以液颈相连；展开与收起回到与 standard 档相同的逐条冒出、逆序缩回。触发器仍是液态面（按下层换色调、亮边随指针、按住时随手指形变），展开组里的动作保持磨砂面，展开组不再投影 `data-xh-liquid`。

  随之撤掉的公开面：`@xihan-ui/core/visual-environment` 的 `trackLiquidGoo` 与类型 `LiquidGoo`、`LiquidGooOptions`；`@xihan-ui/motion` 的弹簧预设 `merge`（`SpringPresetName` 不再含它）；令牌 `--xh-motion-spring-merge-stiffness` 与 `--xh-motion-spring-merge-damping`；皮肤里的色块层与滤镜规则（`[data-xh-liquid-goo]`、`[data-xh-liquid-goo-layer]`、`[data-xh-liquid-goo-filter]`、`[data-xh-liquid-goo-split]`）与私有槽 `--xh-_liquid-goo-shadow`。FloatButton 状态机的上下文 `merging` 改名 `exiting`、动作 `startMerge` / `endMerge` 改名 `startExit` / `endExit`，refs 不再有 `liquidGroup`。

  `--xh-float-button-shadow` 不再接到整组投影上，只作用于触发器与原生动作项自己的面。

- 24211b9: **新增** 选择器标准结构的虚拟化开关 `virtual`：不写结构（Vue 不写默认插槽、React 不给 children、Web Components 只写 `root`）时加上 `virtual`，浮层里只铺滚到的那一屏条目，一万条选项也只渲十几个节点；方向键、Home / End 与按字跳转仍跨完整 `collection`。条目按 `estimateSize`（缺省 36，Web Components 为 `estimate-size`）起算，渲出后按实测校正，带副文本的两行条目也对得齐。虚拟化那一块按需加载：没开 `virtual` 的选择器不为 Virtualizer 的内核付体积（Vite 构建实测首包与不支持虚拟化时持平，开了才多拉约 7 kB 的异步块）；它还在路上时就展开了，到了之后焦点照样补进列表。手写结构时照旧自己套 Virtualizer，`virtual` 只管标准结构。

  headless 新增 `virtualListStructure`、`VIRTUAL_STRUCTURE_DELEGATE` 与 `StructureVirtualItem`、`VirtualStructurePart` 类型：集合组件的标准结构据此把列表包进 Virtualizer 的视口与内容层，三个委派部件的作者名为 `virtual-viewport` / `virtual-content` / `virtual-item`。选择器状态机接到晚到的 `virtualizer` 而浮层已经开着时，按完整 `collection` 补挑锚点、由桥交出焦点，不该有锚点时把焦点交给列表本体；手写结构里 Virtualizer 晚一拍挂上同样适用。

  **修复** 选择器接了虚拟化桥时（含手写结构），自绘滚动条跟着 Virtualizer 的视口走，不再挂在不滚的列表上，与 TreeSelect、Transfer 一致。

- 1be2a3a: **新增** 复选组的值可以是任意类型，与选择器同一套：`value`、`defaultValue`、`itemValues` 与 `collection` 里交进来数字、对象都行，`onValueChange`、`v-model`、插槽与 `renderItem` 拿到的是原值；Vue 与 React 的 `XhCheckboxGroupRoot` 按 `value` 或 `collection` 推断值的类型，对象值给 `valueKey`。隐藏的原生 checkbox 提交的是键；Web Components 写 `querySelector<XhCheckboxGroupElement<V>>('xh-checkbox-group')`。
- 471b4e1: **新增** 组合框的值可以是任意类型，与选择器同一套：`value`、`defaultValue` 与 `collection` 里交进来数字、对象都行，`onValueChange`、`v-model`、插槽、`renderItem` 与自定义 `filter` 拿到的是原值；Vue 与 React 的 `XhComboboxRoot` 按 `value` 或 `collection` 推断值的类型，对象值给 `valueKey`。表单影子提交的是键；Web Components 写 `querySelector<XhComboboxElement<V>>('xh-combobox')`。
- fc9a8dd: **新增** 列表框的值可以是任意类型，与选择器同一套：`value`、`defaultValue` 与 `collection` 里交进来数字、对象都行，`onValueChange`、`v-model`、插槽与 `renderItem` 拿到的是原值；Vue 与 React 的 `XhListboxRoot` 按 `value` 或 `collection` 推断值的类型，对象值给 `valueKey`；Web Components 写 `querySelector<XhListboxElement<V>>('xh-listbox')`。
- 2d6d338: **新增** 单选组的值可以是任意类型，与选择器同一套：`value`、`defaultValue` 与 `collection` 里交进来数字、对象都行，选中值是一个值或 `null`，`onValueChange`、`v-model` 与 `renderItem` 拿到的是原值；Vue 与 React 的 `XhRadioGroupRoot` 按 `value` 或 `collection` 推断值的类型，对象值给 `valueKey`。隐藏的原生 radio 提交的是键；Web Components 写 `querySelector<XhRadioGroupElement<V>>('xh-radio-group')`。
- 65d0dcf: **新增** 选择器的值可以是任意类型：`value`、`defaultValue` 与 `collection` 里交进来数字、对象都行，`onValueChange`、`v-model`（Vue 的 `update:value`）、默认插槽、条目插槽与 `renderItem` 拿到的是原值，形状照旧（单选也是数组）。Vue 与 React 的 `XhSelectRoot` 按 `value` 或 `collection` 推断值的类型，`v-model:value` 绑数字或对象的数组不必写断言，两处类型对不上即报错；对象值给 `valueKey`（字段名或取值函数）按它认，同一个选项每次都是新对象也选得中，不给按对象身份认。数字转成字符串当键，键也是条目的 `data-value` 与随表单提交的值。Vue 的 `h()` 推断不了泛型，那里按宽松的类型检查，原来写的回调照收；Web Components 经 property 交值，`querySelector<XhSelectElement<V>>('xh-select')` 收窄，标记里另有 `value-key` 属性。

  headless 新增选择类共用的值边界：机器与 DOM 照旧只认字符串键，值在 props 进机器前编成键、`onValueChange` 与 api 交出去时解回原值，值全是字符串时不多付开销。`SelectSchema`、`SelectApi` 等带上值类型参数，缺省仍是 string；api 新增 `valueKeys`，条目与标签的元信息新增 `key`；新增 `SelectionValueKey` 类型与 `valueKeyOf`。

- fe951b7: **新增** 开关组的值可以是任意类型，与选择器同一套：`value`、`defaultValue` 与 `collection` 里交进来数字、对象都行，`onValueChange`、`v-model` 与 `renderItem` 拿到的是原值。Vue 与 React 的 `XhToggleGroupRoot` 按 `value` 或 `collection` 推断值的类型、按 `multiple` 推断形状：写了 `multiple` 时值是数组，没写时是一个值或 `null`，单选却绑数组即报错；对象值给 `valueKey`。headless 新增 `ToggleGroupSelection` 与 `ToggleGroupModel` 两个按 `multiple` 收窄的类型；Web Components 写 `querySelector<XhToggleGroupElement<V>>('xh-toggle-group')`。
- 5cc2f9c: **新增** `virtualWindowStructure` 与 `forwardCollectionVirtualizer`：前者只铺 Virtualizer 自己那一段（视口 > 内容层 > 条目外壳），放进宿主已有的容器里用，表格的表体就是这样包住窗口里那几行；后者是一条不变的转交桥，只在被读、被调时才去取 Virtualizer 交出的真桥，宿主求自己的 props 时不必碰 Virtualizer 的 api，条数要经宿主自己的数据算时不会绕回自己。Vue、React 与 Web Components 里标准结构的虚拟化部件也抽成了共享的一块，选择器与表格共用，开了 `virtual` 才加载。
- 075548b: **新增** 表格的数据驱动模式：给 `columns` 与 `data`，不写结构（Vue 不写默认插槽、React 不给 children、Web Components 只写 `root`）就是一张会排序、会筛选、会分页的表，三端出自同一个结构函数 `tableStructure`。列 id 即字段名，行 id 缺省取 `id`（`rowKey` 可换）；排序按字段值比（数字与日期按大小，字符串按数值序，空值恒排最后），列的 `compare` 可接管；列给了 `filterOptions` 时列头铺一颗筛选钮，点开是一张勾选型菜单，勾选值存在 `filterValue` 里（可受控，事件 `filter-value-change`），列的 `filter` 可换掉缺省的比法，筛选一变回到第 1 页；`pagination` 打开切页，按 `page` / `pageSize`（缺省 10）切出当前页，表后铺一组分页，翻页发 `page-change`。格子文字取列的 `format` 或字段值，要放标签这类内容时用 `cell` 插槽（React 是 `renderCell`，Web Components 写 `slot="cell:<行 id>:<列 id>"`），空态用 `empty` 插槽（React 是 `renderEmpty`）。没写宽度的数据列以 8rem、序号列以 4rem 为伸缩基准，列头多了排序钮与筛选钮也与格子对得齐。筛选菜单与分页开了才加载，手写结构的表格不为它们付体积。

  **新增** 表格标准结构的虚拟化开关 `virtual`（与 `estimateSize`，Web Components 为 `estimate-size`）：表体只铺滚到的那一屏行，滚的是表格根节点，吸顶表头、冻结列与行在同一个滚动面里；行号、`aria-rowcount` 与方向键仍按完整行序。Virtualizer 那一块开了才加载。

  headless 新增 `TableRecord`、`TableFilterOption`、`TableFilterValue` 等类型，`TableApi` 加上 `records`、`recordCount`、`recordOf`、`cellText`、`filterValue` / `setFilter`、`page` / `pageSize` / `pageCount` / `setPage` 与 `translations`；数据管线 `computeTableDataView` 与 `tableRowDefs` 可单独使用。表格文案新增 `filter`、`empty`、`loading` 三条，十种内建语言包都已补齐；列头在这一列正在筛时报 `data-filtered`。

  **修复** Web Components 的 `<xh-table>` 自己挂的播报区打上生成标记，不再被当成作者写的部件。

- baef55a: **新增** 表格的行类型泛型：根组件按 `data` 的元素类型推断行类型，数据列的 id、`field` 与 `rowKey` 只能写它的字段，写错编译即报错；`format` 的 `value` 是那个字段的类型，`compare`、`filter`、`format` 与 `cell` 插槽（React 是 `renderCell`）拿到的记录都是那一行的类型，插槽参数新增 `field`，按它判出字段后 `value` 跟着收窄。`TableColumnDef<TRow>` 与 `TableSchema<TRow>` 带上行类型参数，缺省仍是宽松的 `TableRecord`，没给 `data` 的手写结构表格不受影响。列定义另写成常量时标成 `TableColumnDef<行类型>[]`：标成不带参数的 `TableColumnDef[]` 再配上有具体类型的 `data` 会被判为字段名不符。Vue 在模板里由 Volar 推断，`h()` 推断不了泛型，那里按宽松的记录检查；Web Components 写 `querySelector<XhTableElement<行类型>>('xh-table')`。

  **新增** 列定义的 `field`：数据驱动模式下列读记录里的哪个字段，缺省即列 id。列 id 想另起名字时写 `field: '字段名'`；写 `field: null` 是不读字段的列（操作列、由几个字段拼出来的列），文字靠 `format` 或 `cell` 插槽，排序与筛选靠 `compare` 与 `filter`。headless 新增 `TableColumnBase`、`TableField`、`TableFieldValue`、`TableRecordOf` 类型与 `tableColumnField`、`tableColumnValue` 两个取值函数。

- f0e15af: **调整** Tooltip 的缺省停留缩短：`openDelay` 由 700ms 改为 150ms，`closeDelay` 由 300ms 改为 100ms，接替窗口 `skipDelayDuration` 仍是 300ms。一行提示悬停一下就出来、移开很快收起；SideNav 收起态的提示同样受影响。HoverCard 是内容预览，仍是 700 / 300ms。要回到原来的节奏，在根或 Provider 上写 `openDelay={700}`、`closeDelay={300}`。
- eb18177: **新增** 树的标准结构 `treeStructure`：Vue / React 不写默认插槽、Web Components 不写部件（或只写 root）时，按 `collection` 铺出标题（新 `label` 属性 / Vue `label` 插槽）与整棵树，分支、叶子、说明文字与对号都照数据生成，`<XhTreeRoot :collection="files" label="项目文件" />` 一行即可用。行尾附加内容、拖动把手、整树空态与占位不在标准结构里，要用时照旧整棵手写。

  **新增** 树的懒分支：节点写 `hasChildren: true` 且不带 `children` 即为懒分支，首次展开时调 `loadChildren({ node, signal })` 取子项；取回的子项由组件暂存，收起再展开不重复请求，收起或卸载时经 `signal` 中止在途请求。新增事件 `branch-load-start` / `branch-load` / `branch-load-error`（React 为 `onBranchLoadStart` / `onBranchLoad` / `onBranchLoadError`），新增部件 `branch-loading` / `branch-error` / `branch-retry-trigger` / `branch-empty`，懒分支在子层的位置自动铺出这四行（手写结构也一样，不必另写；Vue / React 另导出 `XhTreeBranchLoading` 等四个同名组件），在途时分支行报告 `aria-busy`，失败时点重试钮或在该行按 Enter / Space 再取。`branch` 部件新增 `data-load-state`、`data-error`、`data-empty` 三个状态属性，翻译新增 `tree.loading` / `branchError` / `retry` / `branchEmpty`，十个语言包已补齐。

  TreeSelect 与 Cascader 的懒分支取数改为与树共用同一份内核（`shared/lazy-branch`），行为不变。`tree.css` 为四个反馈部件新增样式，体积约增 12%。

### Patch Changes

- 45148e3: **调整** ContextMenu 的中文名由「右键菜单」改为「上下文菜单」，`zh-CN`、`zh-TW` 语言包里内容区的无障碍名同步更新（繁体为「上下文選單」）。API 不变。
- a0ba0f9: **修复** 手风琴、折叠区域、Reasoning、ToolCall 的开合动画。行高现在真的从 0 长到全开：`0fr` 的下限是 `auto`，正文是文本节点时行轨道被内容撑住，之前整段动画只有内缩在动、文字第一帧就全部露出。内容区的 `hidden` 改跟退场走、播完才落：宿主有 `[hidden]{display:none!important}`（Tailwind 4 的 preflight 就是这条）时，收起之前一帧都播不出来。React 手风琴第一次开合不再因为 `data-instant` 晚一拍撤而跳过动画。开合现在带淡变，正文与箭头同时长、同曲线，新增令牌 `--xh-motion-ease-disclosure`（缓起缓停，展开与收起同用）。`--xh-motion-duration-collapse` 由 150ms 改为 200ms，与展开等长：单开切换时一收一展的总高度一路单调，下方内容不再先过冲再弹回；Alert 关闭后的收拢、引用预览与代码折叠用的是同一支，随之变为 200ms。
- ae81d1b: **修复** 英文默认文案里树的那一份改回逐条写出拖拽播报，不再展开 `DRAG_EN_US`：对象展开打包器不认作无副作用，这一份摇不掉，进了每个引用默认文案的组件的包（只用 `XhMarkdownStreamRoot` 时多出约 250 B）。文案内容不变。
- 01ff981: **调整** 字段里的清空钮改成按需露面、圆形：TextField、ColorField、ColorPicker、DateField、TimeField、TagsInput、Select、Combobox、Cascader、TreeSelect、DatePicker、DateRangePicker、TimePicker、TimeRangePicker 的 `clear-trigger` 在可悬停的精细指针下，有值且指针落在字段盒上、或盒里有焦点时才显出，触屏上有值即常显（Action Control 的 `has-value` 显示策略，字段盒的 control 部件投影 `data-xh-action-owner`；TextField、ColorField 的这个属性从 root 挪到 control）。钮取圆形 `--xh-shape-circle`，静息字形取新增的 `--xh-fg-field-clear`（次级前景兑 50% 的透明），指到钮上换满色。下拉一类的展开箭头 / 日历钮 / 时钟钮只在清空钮显出来时让位，指针离开字段盒即回来，两颗共用同一格、盒宽不跳；焦点正在展开钮上时它不让位。各组件的 `--xh-<组件>-action-radius` 与 `--xh-<组件>-action-fg` 覆盖槽照旧作用于清空钮。
- fef2e1c: **修复** Table 里作者写了 `colSpan` 的格子只报跨列数、宽度仍按起点那一列算：详情行（展开行）的格子从展开列起整行铺开，展开列是定宽（`minWidth` = `maxWidth`）时，整行内容被关进那一列的宽度里，文字一字一行。现在作者写的 `colSpan` 与合并区算出的跨度一样，宽度按跨过的各列相加，上下限也照合并格的规则（跨过的每列都写了才相加）。不写 `colSpan` 的格子照旧按自己那一列。
- 735ee7e: **修复** 时间列打开时停到选中格的位置改按排布距离（`offsetTop`）计算。浮层入场时整面从 `--xh-motion-scale-enter` 放大，按 `getBoundingClientRect` 量出的距离比布局距离短一截，列会停在选中格上方。受影响的是 TimePicker、TimeRangePicker 以及 DatePicker / DateRangePicker 的时间列。
- 4331267: **调整** 语气不再跨组件继承：有 `tone` 的组件没写 `tone` 时用组件自己的缺省语气，不接外层容器的。此前语气槽靠继承流到部件，这条继承同样越过组件边界：没写 `tone` 的 Button、Checkbox、Switch 放进 `tone="danger"` 的 Alert、Tabs，或一个写了 `data-tone="danger"` 的自定义节点里，都会被染成 danger。现在 `tone.css` 在这些组件的根（Menu、Tooltip 是内容部件）与浮层壳上把整族语气私有槽清回未声明，读槽处落回各自的缺省；组件自己的部件照旧跟根走，Flex、Grid、ScrollArea 这类没有 `tone` 的组件夹在组与条目之间也不挡继承。组给子组件的语气仍由组件显式下发：ButtonGroup 的段、TagGroup / TagsInput / 选择器的值标签、Menu 的子菜单，子组件自己写了的以子组件为准。依赖过外层继承的写法，在子组件上显式写 `tone`。边界名单逐个组件写（产物里各自落进组件的挂载类桶，不进通配桶），`tone.css` 去注释后由 4147 字节涨到 8716 字节。

  **调整** Portal 视觉桥不再把 `data-tone` 带到浮层壳上，`createPortalVisualBridge` 只桥接八个视觉轴（主题、品牌、密度、对比度、动效、透明度、材质、方向）与局部覆盖的自定义属性。没写 `tone` 的 Tooltip、Popover 等从带语气的容器里打开时不再被染色；Select、Menu、Tooltip 等写了 `tone` 的组件本来就把语气写在定位层或内容部件上，不受影响。浮层里按「在自定义节点上使用语气」读 `--xh-tone-*` 的节点，要在自己身上写 `data-tone`。

  **修复** Tabs 的「更多」下拉显式取标签页的 `tone`，不再靠视觉桥从标签页根上带过去。

- 14d9745: **调整** Tooltip 不再反白：两个主题都与 Popover 同一副浮层面，底、字、边取 frosted 材质（`--xh-material-frosted-bg` / `-fg` / `-border`），仍走 compact 档的透明度、背景滤镜与投影，箭头同底同边；与 Popover 靠一行字的尺寸与控件圆角区分。深色主题下不再翻成一块浅底深字。写了 `tone` 才换语气实底 + on 色，边取 on 色 20% 拼色，这时连接层才在 content 上打 `data-xh-ink-surface`、面内成为墨色域（没写 tone 不再打）。SideNav 图标栏的名称提示同样随 Tooltip。要回到反白的深底，覆盖 `--xh-tooltip-bg: var(--xh-fg-default)`、`--xh-tooltip-fg: var(--xh-bg-surface)` 与 `--xh-tooltip-border`。
- 4b55c01: **修复** Virtualizer 的条目尺寸观察不再把收起或尚未排版的节点量出的 0 记进账本：之前 Web Components 收起的窗口外条目、浮层定位前的条目会把那一条压成 0，总长来回抖动，正赶上尺寸观察的投递时还会报 ResizeObserver 循环、丢掉视口的尺寸通知。`<xh-virtualizer>` 带 `measure` 的条目每个只交给内核量一次，之后的变化由内核的尺寸观察报，不再每轮接线同步重量。
- Updated dependencies [a7f81af]
- Updated dependencies [dc1ce08]
- Updated dependencies [9369cf2]
- Updated dependencies [f922b2f]
- Updated dependencies [fb9d04b]
- Updated dependencies [4331267]
  - @xihan-ui/core@5.2.0
  - @xihan-ui/motion@5.2.0
  - @xihan-ui/pointer@5.2.0
  - @xihan-ui/viz@5.2.0
  - @xihan-ui/expression@5.2.0

## 5.1.0

### Patch Changes

- 8e78081: **优化** TextField 多行自动增高（`autoSize`）：值、占位符、行数配置、样式表给的上限与排字样式都没变的更新不再重新量高，属性面板这类频繁刷新的场景不再每次强制排版；宽度变化由 ResizeObserver 盯着，变宽变窄照样重量，网页字体加载完后的下一次更新也照样重量。需要量高时两只测量节点一起挂上、一次排版读完，不再读写交替。Vue、React、Web Components 行为不变。
- eba48ba: **优化** 工具条的溢出收纳：条目只改了可及名、按下态或禁用时不再重量排版，只重读收起的条目在「更多」菜单里的样子；尺寸、条目增减与文字改写照旧重量。
  **新增** `trackOverflowLayout` 的选项加 `onDescribe`：只有条目的声明变了时回调它；不给时照旧回调 `onChange`。
- Updated dependencies [eba48ba]
  - @xihan-ui/core@5.1.0
  - @xihan-ui/motion@5.1.0
  - @xihan-ui/pointer@5.1.0
  - @xihan-ui/viz@5.1.0
  - @xihan-ui/expression@5.1.0

## 5.0.0

### Major Changes

- 382ccc2: 日历族（CalendarPicker、CalendarRangePicker、DatePicker、DateRangePicker）的周、月、季度、年视图改为按行渲染。`role="grid"` 底下得是 `role="row"`、`gridcell` 得落在行里；此前周期格直接铺进网格，读屏报不出格子落在第几行第几列，axe 判 `aria-required-children` 与 `aria-required-parent`。

  - 面板的 `cells`（平铺）改为 `rows`：按 `CALENDAR_PERIOD_COLUMNS` 切好的行，周一行一格，月与年一行三格，季度一行四格；日视图下为空数组。平铺的 `periods` 照旧给，只作数据用。
  - 新增顶层 `rows`（首个面板的周期行，与 `weeks` 对应）：Vue 插槽载荷、React children 载荷与 Web Components 的只读属性同步提供。
  - `buildPeriodGrid` 的返回值 `cells` 改为 `rows`；新增 `calendarPeriodRows(periods, view)`，给作者自备的格子列表（比如一页铺开两百年的年份）按视图的列数切行。
  - `week-row` 带上 `data-view`，皮肤按它换列数；周期视图下网格只排行，不再直接排格子。

  迁移：周期视图把 `panel.cells`（或平铺的 `periods`）换成 `panel.rows` / `rows`，一行写一个 `week-row`，格子放进行里。

  ```vue
  <XhCalendarPickerGrid>
    <XhCalendarPickerWeekRow v-for="row in rows" :key="row[0].key">
      <XhCalendarPickerCell v-for="period in row" :key="period.key" :value="period.start">
        <XhCalendarPickerCellTrigger>{{ period.label }}</XhCalendarPickerCellTrigger>
      </XhCalendarPickerCell>
    </XhCalendarPickerWeekRow>
  </XhCalendarPickerGrid>
  ```

  自备格子列表的写法：`calendarPeriodRows(myPeriods, 'year')` 切好再照上面渲染。

- a314107: 取色器单选的空值改为未选，并新增清空钮。原先单选给空数组按缺省色 `#000000` 显示，值是 `['#000000']`，表单里的颜色字段明明没填却显示黑色，选过颜色后也清不回空值。现在单选给空数组是未选：色块画一道斜线、值文字显示 `placeholder`（新增，缺省取新增的 `translations.placeholder`），触发钮念出占位提示，`value` 为空数组、表单影子为空串，`required` 会拦下。依赖空数组得到黑色的，改写 `['#000000']`；`value` 与 `defaultValue` 都不给时照旧从 `#000000` 起。

  单选有值时盒里露出清空钮 `clear-trigger`（新部件，可及名取新增的 `translations.clearTrigger`，不占 Tab 位），按下清回未选，先发值变化再发新增的 `clear` 事件（React `onClear`）；`setValue([])` 同样清回未选、不发 `clear`。api 新增 `empty`、`valueText` 与 `getClearTriggerProps`；皮肤新增覆盖槽 `--xh-color-picker-placeholder-fg`、`--xh-color-picker-swatch-empty-stroke` 与清空钮的 `--xh-color-picker-action-*`。十种内建语言包补上两条文案。 取色器皮肤去注释后从 20713 字节涨到 23459 字节（约 13%），多出来的是清空钮的 field-inset 接线与兜底字形、它在高对比档里的字形、未选时值文字与色块的两条规则。

- b2d035f: 新增子入口 `@xihan-ui/core/color`：颜色换算的纯函数从 headless 挪到 core，`colorParse`、`colorToString`、`colorCss`、`colorSameColor`、`colorSameRgba`、`colorHexToRgba`、`colorRgbaToHex`、`colorRgbaToHsva`、`colorHsvaToRgba`、`colorRgbaToHsla`、`colorHslaToRgba`、`colorRgbaToOklch`、`colorOklchToRgba`、`colorNormalizeRgba`、`colorNormalizeHsva` 与类型 `ColorFormat`、`ColorRgba`、`ColorHsva`、`ColorHsla`、`ColorOklch` 改从这里导入，headless 不再导出它们。`colorParse` 另外认 `oklab()`、`color(srgb …)` 与 `color(srgb-linear …)`，分量写 `none` 时取 0；超出 sRGB 色域的颜色照旧按通道裁剪。取色器专用的通道、工作色与兜底色（`COLOR_CHANNELS`、`colorChannelRange`、`colorResolveHsva`、`colorHueCss`、`COLOR_FALLBACK` 等）留在 headless。

  `standaloneSvg` 导出的 SVG：会继承的表现属性与父元素的值相同时不再逐个重复，交给继承（与父元素不同时照写，哪怕等于初始值）；`fill` 与 `stroke` 的颜色换成 sRGB 的 `#rrggbb`，颜色自带的透明度乘进 `fill-opacity` / `stroke-opacity`，办公软件与矢量编辑器也能打开；认不出的颜色写法原样保留。

  迁移：从 `@xihan-ui/headless` 导入上面那些颜色函数与类型的，改为从 `@xihan-ui/core/color` 导入，函数名与行为不变。

- 2793cb5: 表单的空值判定（`isEmptyFormValue`，即 `required` 拦截的范围）扩大，必填的结果随之变化。

  - 只含空白的字符串算空：空白按 Unicode 判定，与 JS 正则的 `\s` 相同，含不换行空格（U+00A0）与全角空格（U+3000）。此前只填了空格也能通过必填。
  - 元素全为空的数组算空，元素逐个按同一规则判定，例如两端都没选的区间 `[null, null]`。此前只有长度为 0 的数组算空。
  - `false` 与 `0` 仍不算空。「必须勾选同意」这类要求请写 `validator`，判断值是否为 `true`。
  - 非必填规则对空值放行的约定不变，所以只含空白的字符串也不再进入 `type`、`min` / `max`、`pattern` 检查。

  迁移：如果某个字段确实允许只填空格，就不要给它加 `required`，改为在 `validator` 里自行判断。

- 28197ad: 表单规则的 `min` / `max` 对字符串改按字素计数，和文本框的字数统计、`maxLength` 用同一把尺子。`@xihan-ui/headless` 同时公开这把尺子 `graphemeLength(text)`。

  - 字素就是用户数得出来的「一个字」：组合 emoji（如 👨‍👩‍👧‍👦）、国旗、带变音符的字母各算一个。此前按 UTF-16 码元计，一个组合 emoji 会算成好几个字，与输入框里显示的字数对不上。
  - 数组仍按元素个数比，数值仍比大小。
  - `graphemeLength` 在没有 `Intl.Segmenter` 的引擎上退回按码点计数。
  - 数据库按列长限制时（如 PostgreSQL 的 `varchar(n)` 按码点计），后端仍要自己校验长度。.NET 端用 `StringInfo.LengthInTextElements` 能得到同样的字数。

  迁移：如果依赖原先按 UTF-16 计数的上下限，比如为了贴合数据库列宽，请改在 `validator` 里自行计数，并保留后端校验。

- baa276c: 热力图（Heatmap）的事件、受控键、加载与空态改为与其余图表同一套约定，Web Components 端只写 `root` 时由元素生成整套结构。

  破坏性改动：

  - 事件改名：`cell-press` → `datum-press`（`onCellPress` → `onDatumPress`），`cell-active` → `datum-active`（`onCellActive` → `onDatumActive`）。
  - 删除 `cell-focus` / `onCellFocus`：键盘聚焦与指针悬停都经 `datum-active` 报告。
  - 类型 `HeatmapCellDetails` 改名为 `HeatmapDatumDetails`，并新增 `key`（日期形态是 ISO 日期，矩阵形态是 `heatmapMatrixKey(row, column)`）与 `formatted.value`（按 `format` 写好的数值）；删除 `HeatmapCellFocusDetails`。
  - `translations.cellLabel` / `matrixCellLabel` 的参数换成 `HeatmapDatumDetails`，各语言的内建文案改写 `formatted.value`，数值按 `locale` 带千分位。
  - `heatmapDetailsOf` 的返回值随之换成 `HeatmapDatumDetails`。

  新增：

  - `activeKey`（受控）与 `onActiveKeyChange` / `active-key-change`：指针与键盘都不在网格上时，键命中的那一格描出与悬停相同的一圈，用来联动；Vue 可写 `v-model:active-key`。联动键只认字符串：日期形态写 ISO 日期串，矩阵形态写 `heatmapMatrixKey(row, column)`，`Date` 对象不匹配。
  - `pending`：网格保留上一帧并按 `--xh-chart-pending-alpha` 淡下去，根上 `aria-busy`。
  - `empty` 部件（Vue / React 组件 `XhHeatmapEmpty`，Vue 插槽 `empty`，React `renderEmpty`）：网格里一条数据都没有时叠在热力图上；取数中改写加载文案。`translations` 新增 `emptyText`、`loadingText`，`api` 新增 `empty`、`emptyText`、`activeKey`、`getEmptyProps`。
  - `format`：数值格式（`NumberFormatSpec` 或函数），详情、格子的可访问名称与发散色阶对照条两端共用。
  - 标准结构：headless 新增 `heatmapStructure(api, options)`（选项类型 `HeatmapStructureOptions`）与通用的结构节点类型 `StructureNode`。三端的缺省树都照它渲：Vue / React 不写默认插槽时、Web Components 只写 `root` 时，铺出的是同一棵树。
  - Web Components：`root` 里没有作者写的 `grid` 时，元素按形态生成与 Vue / React 缺省树一致的结构（带 `data-xh-gen`，按身份复用）；作者另写的 `tooltip`、`empty`、`legend` 保留。写了 `grid` 时照旧由作者手写。

  迁移：

  - 全文搜索 `cell-press`、`cell-active`、`cell-focus`、`onCellPress`、`onCellActive`、`onCellFocus`，换成 `datum-press` / `datum-active` / `onDatumPress` / `onDatumActive`；只关心键盘聚焦的改听 `datum-active`。
  - 全文搜索 `HeatmapCellDetails`、`HeatmapCellFocusDetails`，换成 `HeatmapDatumDetails`。
  - Web Components 端手写整棵树、只为铺出缺省结构的，删掉 `root` 里的节点与铺设脚本即可。

- 8e8108e: 快捷键工具移到 core 的新子入口 `@xihan-ui/core/hotkey`：`formatHotkey`、`matchesHotkey`、`detectKbdPlatform`、`resolveKbdPlatform` 与类型 `KbdPlatform`、`KbdResolvedPlatform`、`HotkeySegment` 从 `@xihan-ui/headless` 移过去，headless 不再导出它们，改从 `@xihan-ui/core/hotkey` 引入。子入口另有键名表的查法 `keyText` / `KeyTextTable`、英文键名与键帽字 `HOTKEY_TEXT_EN_US` 与类型 `HotkeyText`。`matchesHotkey` 只读按键的 `key`、`code` 与四个修饰键（类型 `HotkeyEvent`），不要求是 `KeyboardEvent`。
- e54c32b: 悬停卡片（HoverCard）判断标题与说明在不在场，改用与对话框等浮层同一套 `parts`：卡片的名字在标题不在场时仍指回 trigger，说明不在场、或渲染了但读不出一句话时不写描述链。

  - headless：props 新增 `parts?: TitleDescriptionParts`（省略即按都在场，服务端直出与挂载前同此）；`HoverCardRefs` 去掉 `getTitleEl` 与 `getDescriptionEl`，连接层不再现查 DOM。
  - vue / react：`XhHoverCardTitle` / `XhHoverCardDescription` 挂载时登记在场、卸载时撤销，说明读不出一句话按不在场处理。
  - web-components：按作者写的部件交出 `parts`，说明部件的内容变化时重新接线。

  迁移：Vue 的 `HoverCardContext` 删去 `titleRef`、`descriptionRef`，React 的 `HoverCardContext`（`useHoverCardContext`）删去 `setTitleEl`、`setDescriptionEl`。用库内 `XhHoverCardTitle` / `XhHoverCardDescription` 的不受影响；自写标题、说明部件的改为向 `parts` 报告在场。

- 77cc9a8: 几处可访问名改为包含它们看得见的字（WCAG 2.5.3 Label in Name，axe 4.14 起 `label-content-name-mismatch` 默认开启）。

  - Tree、TreeSelect：分支行不再显式给 `aria-label`，名字取自己那一行的内容，与叶子行同一个来源。按内容算名字不往 `role="group"` 的子层里取字，子孙的文字不会算进来；显式名字反倒让行里看得见的后缀、说明落在名字之外。
  - JsonViewer：分支行同样不显式给名字。新增视觉隐藏的 `branch-summary` 部件（三端由组件自己铺出），里面写分支的名字：键名，根行取 `translations.root`，收起时带上成员数，读屏念到的与此前一致；看得见的键名 `branch-text` 改为 `aria-hidden`。API 新增 `branchSummary(node)` 与 `getBranchSummaryProps()`。
  - Citation：来源列表的每一行不再显式给名字，序号、标题与出处都看得见，名字取这一行的内容；预览里的打开钮改由 `aria-labelledby` 取「它自己那句 + 预览标题」，`preview-title` 因此带上 id。
  - FileUpload：投放区的名字改为字段标题再接上投放区自己看得见的说明（`aria-labelledby` 指向 label 与它自己），不再另给 `aria-label` 兜底。

  迁移：`translations` 里删掉了随之不用的两句——Citation 的 `openSource` 与 `source`，覆盖过它们的直接去掉。FileUpload 的投放区不再取 `translations.dropzone` 作兜底名字，手写结构时请在投放区里写一句看得见的说明（例如「把文件拖到这里」），它就是名字的后半句；`translations.dropzone` 改作标准结构里投放区的那句说明（见文件上传的标准结构）。

- 375ed7a: **调整** 菜单、右键菜单与菜单栏的 `item-indicator` 只当对号：只在勾选与单选条目上出现，标准结构里是条目的最后一个部件（正文、说明、快捷键与 `item-suffix` 之后），落 Collection Item 家族的 `indicator` 列（`data-xh-collection-slot="indicator"`），与 Listbox、Tree 的选项一致，读屏也先念正文；手写部件时对号写在哪，皮肤都排到行尾。行首内容全部归 `item-icon`：`item-prefix` 插槽改落 `item-icon`（压过数据里的 `icon`），图标随条目字色走，危险条目随字转红。删去条目数据里的 `indicator` 文字（`MenuNode`、`ContextMenuNode` 与元信息的同名字段）。三份 anatomy 的部件表把 `item-indicator` 排到最后。

  迁移：

  - `item-prefix` 插槽的内容现在落在 `item-icon`，给它写样式的改按 `item-icon` 选。
  - 手写 `ItemIndicator` 当行首图标的，改用 `ItemIcon`（Web Components 写 `data-xh-part="item-icon"`）。
  - 给 `item-indicator` 写样式改图标颜色的，改写到 `item-icon`；它本来就随条目字色走，多数时候删掉即可。
  - 数据里写 `indicator` 文字的，图标改写 `icon`；要表达选中，改用勾选或单选条目。
  - 按位置选部件的（如 `[data-part='item'] > :first-child`），改按 `data-part` 选。

- 0a69ead: Menu、ContextMenu、Menubar、Command、Mention 的选中事件 `select` 改名 `item-select`。原名与原生 `select` 事件同名：输入框、多行文本里选中文字时原生 `select` 会冒泡，包在菜单触发区里的输入框、Mention 与 Command 自己的输入框一选中文字，Web Components 的监听就收到一条不带 `detail` 的「选中」，直接解构 `detail` 会抛错。库的事件名本来一直避开原生名（`value-change`、`open-change`），`select` 是漏下的。

  - headless：五个组件的 `onSelect` 改为 `onItemSelect`；详情类型 `MenuSelectDetails`、`ContextMenuSelectDetails`、`MenubarSelectDetails`、`CommandSelectDetails`、`MentionSelectDetails` 改为 `MenuItemSelectDetails`、`ContextMenuItemSelectDetails`、`MenubarItemSelectDetails`、`CommandItemSelectDetails`、`MentionItemSelectDetails`，字段不变。
  - Vue：`@select` 改为 `@item-select`；React：`onSelect` 改为 `onItemSelect`，Menubar、ContextMenu、Mention 的根上不再拦原生 `onSelect`，写了就照原生事件透传到根节点；Web Components：监听 `item-select`。
  - Command 的 `select(value)` 方法不变。

- 1ce9aa7: Popconfirm 的取消事件 `cancel` 改名 `cancel-press`。原名与原生 `cancel` 事件同名：文件输入框取消选择时原生 `cancel` 会冒泡，监听 `cancel` 的地方会把它当成按了取消。新名与部件 `cancel-trigger` 对应，写法同热力图的 `datum-press`。

  - headless：`onCancel` 改为 `onCancelPress`。
  - Vue：`@cancel` 改为 `@cancel-press`；React：`onCancel` 改为 `onCancelPress`，根上不再拦原生 `onCancel`；Web Components：监听 `cancel-press`。
  - 只有点了取消按钮才派发，Escape 与层外交互仍只派发 `open-change`；不带载荷。确认事件 `confirm`、方法 `cancel()` 与部件 `cancel-trigger` 不变。

- da2d2e4: 表格（Table）的表尾支持多行与吸底。

  破坏性改动：

  - 删除 `footer`（Web Components 属性 `footer`），改为 `footerRows`（WC 属性 `footer-rows`）：表尾行数，缺省 0。原来写 `footer` 的改写 `footerRows: 1` / `footer-rows="1"`。
  - `getFooterRowProps()` 改为 `getFooterRowProps({ level })`：多行表尾下每一行写明第几行（1 起算，与多级表头同一写法）；Vue / React 的 `XhTableRow` 在表尾里写 `level`，Web Components 在表尾的 row 上写 `level` 属性。只有一行时可省。

  新增：

  - `stickyFooter`（WC 属性 `sticky-footer`）：表尾钉在滚动容器下沿，与 `stickyHeader` 对称；吸底时底色取不透明的淡底，滚过的行不会透出来。组件覆盖槽 `--xh-table-sticky-footer-layer` 调层级。
  - `api.footerRowCount`；`aria-rowcount` 计入全部表尾行；新增类型 `TableFooterRowProps`。

  迁移：全文搜索 `XhTableRoot` / `xh-table` 上的 `footer`，换成 `footerRows` / `footer-rows`；有几行表尾就写几，每个表尾行写 `level`。

- d77a544: 树（Tree）的 `multiple` 改为选择模式 `selectionMode`（Web Components 为 `selection-mode`），取值与 Listbox 相同：`'single'`（缺省，单选不变）、`'multiple'`（原 `multiple: true`，点击与确认键切换，Shift 点击并进一段）、`'extended'`（新增，照文件管理器：点击与确认键换成这一项，按住 Ctrl / Cmd 点击或 Ctrl / Cmd + Space 切换这一项，按住 Shift 点击选锚点到这一项那一段，同时按 Ctrl / Cmd 则并进）。`multiple` 与 `extended` 下 tree 报 `aria-multiselectable="true"`；级联勾选 `cascade` 只在 `multiple` 下生效。Ctrl / Cmd + Space 在两种多选模式下都只切换焦点节点。`TreeApi` 的 `multiple` 改为 `selectionMode`，`select(value, options)` 的选项新增 `additive`；新增类型 `TreeSelectionMode`。

  升级：`multiple: true` 改写 `selectionMode: 'multiple'`（Vue 模板与 Web Components 把 `multiple` 改成 `selection-mode="multiple"`）；读 `api.multiple` 的改读 `api.selectionMode !== 'single'`。TreeSelect 的 `multiple` 不变。

- d4f17ae: 全部包统一升到 5.0.0。

  4.2.0 之后，组件库为打印、流程、表单、报表四款设计器补齐了一批能力：多数组件改用标准结构（Vue 不写默认插槽、React 不给 children、Web Components 不写部件时，三端照同一个结构函数铺出整套部件），库内表单控件统一了命名（`ariaLabel`）与表单状态继承，新增条件编辑器、格式输入、表达式输入框，以及首发的 `@xihan-ui/designer-kit`、`@xihan-ui/designer-shell`、`@xihan-ui/expression`、`@xihan-ui/xlsx`。其中下列改动不兼容 4.x 的写法，按版本政策整组升 major，全部包同号发布。

  升级前逐条对照：

  1. **日历族周期视图按行渲染**（CalendarPicker、CalendarRangePicker、DatePicker、DateRangePicker）：面板与 `buildPeriodGrid` 返回值的 `cells` 改为按列数切好的 `rows`，网格底下必须是 `week-row`、格子放进行里。手写周、月、季度、年视图的，把 `panel.cells`（或平铺的 `periods`）换成 `panel.rows` / `rows`，一行写一个 `week-row`；自备格子列表的用 `calendarPeriodRows(periods, view)` 切行。
  2. **热力图事件与类型对齐图表家族**：`cell-press` / `onCellPress` → `datum-press` / `onDatumPress`，`cell-active` / `onCellActive` → `datum-active` / `onDatumActive`；删除 `cell-focus` / `onCellFocus`（改听 `datum-active`）；`HeatmapCellDetails` 改名 `HeatmapDatumDetails`，删除 `HeatmapCellFocusDetails`；`translations.cellLabel` / `matrixCellLabel` 的参数随之换类型。
  3. **表格表尾支持多行**：删除 `footer`（WC 属性 `footer`），改写 `footerRows: 1`（WC `footer-rows="1"`）；`getFooterRowProps()` 改为 `getFooterRowProps({ level })`，多行表尾的每一行写 `level`。
  4. **快捷键工具移到 core**：`formatHotkey`、`matchesHotkey`、`detectKbdPlatform`、`resolveKbdPlatform` 与类型 `KbdPlatform`、`KbdResolvedPlatform`、`HotkeySegment` 不再从 `@xihan-ui/headless` 导出，改从 `@xihan-ui/core/hotkey` 引入。
  5. **语言包删掉两句、改用一句**：Citation 的 `translations.openSource`、`translations.source` 删除，覆盖过的直接去掉。FileUpload 的 `translations.dropzone` 从「投放区的兜底可及名」改为标准结构里投放区那句看得见的说明（也是名字的后半句），覆盖过它的按新用途改写文字；手写结构的投放区不再取它，改由标题接上投放区里看得见的说明命名，请在投放区里写一句说明。
  6. **删除组件覆盖槽** `--xh-command-list-busy-opacity`：命令面板刷新时不再淡化列表，设过它的直接去掉。
  7. **HoverCard 在场判断改用 `parts`**：`HoverCardRefs` 删去 `getTitleEl`、`getDescriptionEl`；Vue 的 `HoverCardContext` 删去 `titleRef`、`descriptionRef`，React 的 `HoverCardContext`（`useHoverCardContext`）删去 `setTitleEl`、`setDescriptionEl`。用库内的 `XhHoverCardTitle` / `XhHoverCardDescription` 的不受影响；自写标题、说明部件的改为向 `parts` 报告在场。
  8. **表单必填的空值范围扩大**：只含空白的字符串、元素全为空的数组（如 `[null, null]`）算空，`required` 会拦下。确实允许只填空格的字段不要加 `required`，改在 `validator` 里判断。
  9. **表单规则的字符串长度按字素计数**：`min` / `max` 对字符串改按用户看到的字数（组合 emoji、国旗各算一个）。依赖 UTF-16 码元计数的（如贴合数据库列宽），改在 `validator` 里自行计数，并保留后端校验。
  10. **React `XhCardRoot` 的 `title`、`content`** 改为卡片的标题与正文（取 ReactNode），不再作为原生属性写到根节点上。原先拿 `title` 当原生提示的，改用 Tooltip 或写到外层节点。
  11. **Web Components `xh-file-upload` 的条目改按 `allFiles` 对应**：远程附件在前、本地文件在后，与 Vue / React 同一口径；`deleteFile` 也收远程附件。原先按 `acceptedFiles` 铺条目、远程附件另行自绘的，改成按 `allFiles` 每个文件铺一行；没有 `remoteFiles` 时写法不用改。
  12. **Web Components 的布尔 attribute 全部改为三态**：原先约一百三十个布尔属性（`disabled`、`default-open`、`loading`、`multiple`、`lazy-mount` 等）按 HTML 原生规矩，写出即为真；现在与其余属性一样，显式写 `="false"` 为假，不写交给组件缺省，写空串或别的值仍为真。写过 `disabled="false"` 这类「写了 false 却想要真」的地方改成 `disabled` 或 `disabled=""`；只有显式写成 `"false"` 才受影响。移除属性也改为回到组件缺省，不再固定为假：缺省为真的开关（如 `xh-citation` 的 `loop`）移除后回到开。自己写元素的，布尔属性改用 `@xihan-ui/web-components/authoring` 新导出的 `BOOLEAN_CONVERTER`。
  13. **ColorPicker 单选的空值改为未选**：原先单选给空数组按缺省色 `#000000` 显示、值是 `['#000000']`；现在是未选：色块画斜线、值文字显示 `placeholder`，`value` 为空数组、表单影子为空串，`required` 会拦下。依赖空数组得到黑色的改写 `['#000000']`；`value` 与 `defaultValue` 都不给时照旧从 `#000000` 起。单选有值时新增清空钮 `clear-trigger`，按下派 `clear`。
  14. **颜色换算函数挪到 core**：`colorParse`、`colorToString`、`colorCss`、`colorSameColor`、`colorSameRgba`、`colorHexToRgba`、`colorRgbaToHex`、`colorRgbaToHsva`、`colorHsvaToRgba`、`colorRgbaToHsla`、`colorHslaToRgba`、`colorRgbaToOklch`、`colorOklchToRgba`、`colorNormalizeRgba`、`colorNormalizeHsva` 与类型 `ColorFormat`、`ColorRgba`、`ColorHsva`、`ColorHsla`、`ColorOklch` 不再从 `@xihan-ui/headless` 导出，改从 `@xihan-ui/core/color` 引入，函数名不变。`colorParse` 改按 CSS Color 4 的语法认写法：分隔符混写（`rgb(1, 2 3)`）、逗号写法里数与百分数混用（`rgb(50%, 0, 0)`）、不带 `#` 的十六进制、色相写百分数这类浏览器不认的写法返回 `null`，此前会认下；依赖这些写法的改写成规范写法。取色器专用的通道与兜底色（`COLOR_CHANNELS`、`colorChannelRange`、`COLOR_FALLBACK` 等）留在 headless。
  15. **令牌的颜色换算改由 core 提供**：`@xihan-ui/tokens`（根入口与 `./runtime`）不再导出下表左列的名字，改从 `@xihan-ui/core/color` 引入右列。`colorParseOklch` 解析不了时返回 `null`，原 `parseColorToOklch` 是抛错；分量越界的写法（如 `oklch(120% 0.1 30)`、透明度大于 1）不再夹回范围，`colorParseOklch` 返回 `null`，令牌里其余颜色函数（`contrastRatio`、`mixColors`、`deriveBrandScale` 等）抛错。无彩色的色相取 0，白色写出 `oklch(1 0 0)`（原先 `oklch(1 0 89.88)`），颜色本身不变。合成、亮度、对比度、择色、混色与深浅函数照旧从 `@xihan-ui/tokens` 引入。

      | 4.x（`@xihan-ui/tokens`） | 5.0（`@xihan-ui/core/color`） |
      | ------------------------- | ----------------------------- |
      | `srgbToLinear`            | `colorSrgbToLinear`           |
      | `linearToSrgb`            | `colorLinearToSrgb`           |
      | `linearRgbToOklch`        | `colorLinearRgbToOklch`       |
      | `oklchToLinearRgb`        | `colorOklchToLinearRgb`       |
      | `parseColorToOklch`       | `colorParseOklch`             |
      | `inSrgbGamut`             | `colorInSrgbGamut`            |
      | `clampChroma`             | `colorClampChroma`            |
      | `formatOklch`             | `colorFormatOklch`            |
      | `Oklch`（类型）           | `ColorOklch`（字段相同）      |

  16. **Web Components 对话框与抽屉的语义角色改写 `dialog-role`**：`<xh-dialog>`、`<xh-drawer>` 不再把 `role` 当作配置，角色只落在 content 上，宿主不带 `role`。写过 `role="alertdialog"` 的改成 `dialog-role="alertdialog"`，代码里设 `role` 的改设 `dialogRole`；Vue 与 React 的 `role` 不变。
  17. **Web Components 通知条目的标题改写 `title-text`**：`<xh-notification-item>` 不再把 `title` 当作配置，宿主不带 `title`，悬停不出原生提示，读屏不再把标题念两遍。写过 `title="…"` 的改成 `title-text="…"`；property `titleText` 与通知服务不用改，Vue 与 React 的 `title` 不变。
  18. **树的多选改为选择模式 `selectionMode`**（Tree）：删除 `multiple`，改写 `selectionMode`（Web Components 为 `selection-mode`），取值与 Listbox 相同：`'single'`（缺省，单选不变）、`'multiple'`、新增的 `'extended'`（照文件管理器）。`multiple: true` 改写 `selectionMode: 'multiple'`（Vue 模板与 Web Components 写 `selection-mode="multiple"`）；`TreeApi` 的 `multiple` 改为 `selectionMode`，判断是否多选改读 `selectionMode !== 'single'`。TreeSelect 的 `multiple` 不变。
  19. **菜单族的选中事件改名 `item-select`**（Menu、ContextMenu、Menubar、Command、Mention）：原名 `select` 与原生 `select` 同名，输入框里选中文字时原生事件冒泡上来，Web Components 的监听会收到不带 `detail` 的「选中」。Vue 的 `@select` 改写 `@item-select`，React 的 `onSelect` 改写 `onItemSelect`，Web Components 的 `addEventListener('select', …)` 改监听 `item-select`；headless 的 `onSelect` 改为 `onItemSelect`，详情类型 `MenuSelectDetails`、`ContextMenuSelectDetails`、`MenubarSelectDetails`、`CommandSelectDetails`、`MentionSelectDetails` 改为 `MenuItemSelectDetails` 等（字段不变）。React 的 Menubar、ContextMenu、Mention 根上不再拦原生 `onSelect`，写了就照原生事件透传到根节点。Command 的 `select(value)` 方法不变。
  20. **Popconfirm 的取消事件改名 `cancel-press`**：原名 `cancel` 与原生 `cancel` 同名，文件输入框取消选择时原生事件冒泡上来，会被当成按了取消。Vue 的 `@cancel` 改写 `@cancel-press`，React 的 `onCancel` 改写 `onCancelPress`，Web Components 的 `addEventListener('cancel', …)` 改监听 `cancel-press`；headless 的 `onCancel` 改为 `onCancelPress`。React 根上不再拦原生 `onCancel`。确认事件 `confirm`、方法 `cancel()` 与部件 `cancel-trigger` 不变。
  21. **菜单族的 `item-indicator` 只当对号，行首归 `item-icon`**（Menu、ContextMenu、Menubar）：`item-indicator` 只在勾选与单选条目上出现，标准结构里由条目的第一个部件挪到最后（正文、说明、快捷键与 `item-suffix` 之后），落 Collection Item 的 `indicator` 列（`data-xh-collection-slot="indicator"`），与 Listbox、Tree 一致；`item-prefix` 插槽改落 `item-icon`，图标随条目字色走；删去条目数据里的 `indicator` 文字。迁移：给 `item-prefix` 内容写样式的改按 `item-icon` 选；手写 `ItemIndicator` 当行首图标的改用 `ItemIcon`；给 `item-indicator` 写样式改图标颜色的改写到 `item-icon`；数据里写 `indicator` 文字的改写 `icon`，要表达选中改用勾选或单选条目；按位置选部件的改按 `data-part` 选。

  另有几处不改 API、但升级后看得出来的变化：

  - 右键菜单（ContextMenu）的触发区里已有可聚焦的内容（画布、列表）时，触发区不再另占一个 Tab 位：菜单键与 Shift+F10 在那个元素上照常展开，关闭后焦点回到它。内容里没有 Tab 位时照旧由触发区占一个。
  - Web Components 的 `<xh-checkbox>`、`<xh-switch>` 宿主不再占一层盒子（`display: contents`），与 Vue / React 一样按行内排：原先在块级容器里一个宿主独占一行，要逐行排的给外层容器写排布，或给宿主写 `display`。
  - Web Components 放在 `<xh-config>` 里的对话框、抽屉与下拉，内容搬进 Portal 后照原位取配置：原先里面的元素只取全局的 `locale`、`size` 与文案，现在取包着浮层的那一层；浮层里的 `<xh-config>` 原先按系统偏好重算主题，现在承接外层的主题。
  - 组件根不写默认插槽 / 不给 children 时，原先渲出空的根，现在铺出整套缺省结构；Web Components 的元素不写部件时同样自己生成；`<xh-icon>` 只写一个空的 `root` 时也在里面生成图形，原先什么都不画。
  - Vue 的表单控件上写 `aria-label` 现在落到承担名字的部件（输入框、触发钮等）上，不再透传到根节点。
  - 渲染成 `<button>` 的部件由皮肤的 reset 层清掉浏览器缺省样式；Web Components 作者自写的 `<button data-xh-part="trigger">` 接线后同样是无壳样子，要按钮外观时把按钮（Button）当作这个部件写进去。
  - 十种内建语言包新增了若干键（如 `confirmTrigger`、`loading`、`empty`、`addTrigger`、`searchPlaceholder`）；自建语言包缺这些键时对应的字退回英文，照内建包补上即可。
  - FileUpload 点标题不再经原生激活直接弹出选择框，改为把焦点交给投放区（没写投放区时交给选择钮）；`label` 的 `for` 仍指向隐藏输入。
  - Fieldset 整组禁用时，组内 Field 的标题与说明随控件一起变淡；Scrollbar 不再随整组禁用，组内与选择器列表里的滚动条照常可用。

### Minor Changes

- ec935e7: 手风琴新增 `contentRole`（Web Components 属性 `content-role`），取 `region`（默认）或 `group`。缺省时每个条目正文是以标题命名的地标；设为 `group` 时正文仍以标题命名，但不进地标导航，适合条目多且能同时展开、或页面别处已有同名区块的场合。
- 6113dc5: 手风琴改用标准结构：新增 `accordionStructure` 与 `AccordionStructureOptions`，collection 里每条一个条目，标题（`h3`）里的按钮装标题文字与指示符，正文取 `content`。Vue / React 不写默认插槽时照它铺，不再要求先给 `collection`；Web Components 的 `<xh-accordion>` 不写部件时连 `root` 生成整套节点，只写 `root` 时生成在它里面，某一条的正文可用 `slot="content:<值>"` 接管，要按 `lazy-mount` 第一次展开才实例化时写成 `<template slot="content:<值>">`。标准结构的标签新增 `h3`。
- 6ea41e6: 面包屑改用标准结构：新增 `breadcrumbStructure` 与 `BreadcrumbStructureOptions`，有序列表里按折叠后的序列一项一个 li，层与层之间是分隔符，被折叠的一段是装着展开按钮的折叠位。Vue / React 不写默认插槽时照它铺，不再要求先给 `collection`；链接带图标时文字落在一个不带部件名的 span 里，排版不变。Web Components 的 `<xh-breadcrumb>` 不写部件（或只写 root）时自己生成，分隔符与折叠位按钮的内容可用 `slot="separator:<后一项的值>"` 与 `slot="ellipsis"` 给出。结构节点的标签新增 `ol`。
- 2b3cd07: 日历的四颗翻页钮（上一页、下一页、快速向前、快速向后）有了缺省的读屏名，按当前视图给出：日视图翻一页是一个月、快速翻页是一年，月与季度视图是一年与十年，年视图是十年与一百年。日历、日历范围选择、日期选择器与日期范围选择器都适用；作者在按钮上自己写了名字时以作者的为准。

  - headless：新增 `CalendarNavTranslations`（`prevTrigger`、`nextTrigger`、`prevYearTrigger`、`nextYearTrigger`，参数是当前视图），日历与日历范围选择的文案类型继承它，日期选择器与日期范围选择器随之继承；十种内建语言包都已补齐。
  - web-components：元素基类新增受保护的 `withAuthoredName()`：作者在部件上写了 `aria-label` / `aria-labelledby` 时，组件给的缺省名不盖过它，四颗翻页钮与字段数组的表格本体都改用它，与 Vue / React 里作者属性排在组件属性之后同一效果。

- 545dde0: 卡片改用标准结构：新增 `cardStructure` 与 `CardStructureOptions`，给了标题或说明才铺页头（标题在前），给了正文、页脚才铺对应一段。Vue 的 `XhCardRoot` 不写默认插槽时照它铺，新增 `title`、`description`、`content`、`footer` 四个具名插槽；React 的 `XhCardRoot` 不给 children 时照它铺，新增同名的四个属性（取 ReactNode，`title` 与 `content` 不再透传为根节点上的原生属性）；Web Components 的 `<xh-card>` 不写部件或只写 `root` 时按它生成，宿主直接子节点写 `slot="title"` 等即搬进对应部件。

  迁移（React）：`XhCardRoot` 的 `title`、`content` 现在是卡片的标题与正文，原先拿 `title` 当原生提示写在根上的，改用 Tooltip 或写到外层节点。

- e365043: 级联选择（Cascader）新增 `required`，放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `required` 属性。

  - 触发钮（role=combobox）写 `aria-required`，缺省显式 false；根与标题写 `data-required`，标题据此画星号。
  - 一条完整路径一份表单影子，没选值时没有影子；必填时补一份空值的占位影子（视觉隐藏的文本输入）带原生 `required`，拦下空表单的提交。`getHiddenInputProps()` 不给 path 即取这份占位。

- bb0c24d: 级联选择改用标准结构：新增 `cascaderStructure` 与 `CascaderStructureOptions`，次序是标题、盒（触发钮，`clearable` 时带清空钮）、浮层。触发钮里是值串、多选的标签行（只作展示，摆不下的折进 +N）与展开箭头；浮层里开了 `searchable` 时先是搜索框与候选列表，再是当前展开的各列（懒分支那一列末尾带在途、失败与重试三块），末尾是空态与在途占位。Vue / React 不写默认插槽时照它铺，表单影子仍由根按选中路径装配；Web Components 的 `<xh-cascader>` 不写部件或只写 `root` 时生成整套节点，标题可用 `slot="label"` 接管。三端新增 `label` 与 `clearable`：Vue 的 `label` 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性；两者只在不写结构时使用。
- a98cfc8: 复选框组（CheckboxGroup）新增 `required`：至少选一项。放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `required` 属性。

  - 根与标题写 `data-required`，标题据此画星号。组根是 role=group，不收 `aria-required`；条目上的 `aria-required` 说的是「这一项必须勾上」，也不写，读屏经字段的描述链得知必填。
  - 一项都没选时每份表单影子带原生 `required`，拦下空表单的提交；选了任何一项就都撤掉。影子是 inert 的、不可聚焦，浏览器的校验气泡落不到它上面，提交照样被拦下，错误文案交给字段给出。

- b9717de: 复选组改用标准结构：新增 `checkboxGroupStructure` 与 `CheckboxGroupStructureOptions`，铺标题与 collection 的条目，每个条目带表单影子、方框、文字与说明；全选格不在其中，要用时手写结构。Web Components 的 `<xh-checkbox-group>` 新增 `label` 属性，不写部件或只写 `root` 时生成整套节点，标题与条目文字可用 `slot="label"`、`slot="item:<值>"` 接管；Vue / React 不写默认插槽 / 不给 children 时照同一个结构函数铺，DOM 与原来一致。
- cb8075e: 复选框改用标准结构：新增 `checkboxStructure` 与 `CheckboxStructureOptions`，方框里一个勾选标记，给了 `name` 再带一份表单影子。Vue / React 的 `XhCheckbox` 照它渲方框里面这一段，渲出的 DOM 不变；Web Components 的 `<xh-checkbox>` 不写部件时生成一颗原生按钮当 `root` 连同里面的部件，只写 `root` 时生成在它里面，宿主直接子节点写 `slot="indicator"` 时搬进勾选标记。带文字时 label 包在方框外面，Web Components 仍要手写 label、root 与 text。
- 7fadb7e: `@xihan-ui/headless` 新增码制列表常量 `BAR_CODE_FORMATS`（code128 / ean13 / ean8 / upca / upce / itf14 / code39）与 `MATRIX_CODE_FORMATS`（qr / data-matrix / pdf417 / aztec），与 `BarCodeFormat`、`MatrixCodeFormat` 一一对应，供属性面板列选项、宿主校验模板时直接取用，不必另抄一份。`connectBarCode` 与 `connectMatrixCode` 认码制时也改为读这两份列表。
- 3e2c6cf: `@xihan-ui/headless` 新增不抛异常的码值检查，设计器保存模板、表单校验录入时可直接拿到问题码：

  - `checkBarCodeValue(format, value, options?)`：能编码或内容为空串时返回 `undefined`，否则返回 `BarCodeValueIssue`，问题码为 `unknown-format`、`invalid-character`（带出字符）、`invalid-length`（带出接受的位数与收到的位数）、`invalid-check-digit`（带出应为与收到的校验位）、`invalid-number-system`（UPC-E）。
  - `checkMatrixCodeValue(format, value, options?)`：选项为 `level`、`gs1`、`rectangular`、`columns`，返回 `MatrixCodeValueIssue`，问题码为 `unknown-format`、`invalid-level`、`invalid-columns`、`capacity-exceeded`。
  - `QR_LEVELS`（`['L', 'M', 'Q', 'H']`）与 `matrixCodeLevelFit(format, level)`：判断纠错级别对码制是 `valid`、`invalid` 还是 `ignored`（data-matrix 没有级别可选）。

  判据与 `connectBarCode` / `connectMatrixCode` 相同：检查返回问题时，组件落 `error` 态。组件的错误说明文字不变。

- c7beca8: 颜色输入框改用标准结构：新增 `colorFieldStructure` 与 `ColorFieldStructureOptions`，次序是标题、盒（色块、输入框，开了 `clearable` 再铺清空按钮）、表单影子（给了 `name` 才铺）。Vue / React 不写默认插槽时照它铺；Web Components 的 `<xh-color-field>` 不写部件或只写 `root` 时生成整套节点，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。
- 3ec40d5: 颜色选择器（ColorPicker）新增 `invalid`、`required`，放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `invalid`、`required` 属性。

  - `invalid`：触发钮写 `aria-invalid`，各部件写 `data-invalid`，字段外壳按它描红。
  - `required`：各部件写 `data-required`，标题据此画星号；触发钮是按钮，不收 `aria-required`。
  - 表单影子从 `type="hidden"` 改为视觉隐藏的文本输入，原生 `required` 才拦得住空值提交；只读时带 `readonly`。
  - 放进字段时，字段的标签并进触发钮的名字链、说明与错误文案并进它的描述链（Vue / React 的触发钮接上字段接线，Web Components 声明了接线目标）。

- 60e5d64: 取色器改用标准结构：新增 `colorPickerStructure` 与 `ColorPickerStructureOptions`。浮层形态的次序是标题、盒（多选时先是标签行，再是带色块与值串的触发钮）、表单影子（给了 `name` 才有）、浮层；`inline` 时取色面直接铺在 root 里。取色面里依次是取色区、色相滑块、透明度滑块（开了 `alpha` 才有）、十六进制输入框、预设色板（给了 `swatches` 才有）、最近使用色，多选时末尾是「添加」；屏幕取色按钮不在其中。Vue / React 不写默认插槽时照它铺；Web Components 的 `<xh-color-picker>` 不写部件或只写 `root` 时生成整套节点，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。`ColorPickerTranslations` 新增 `confirmTrigger`（「添加」按钮的文字，十种语言都已补上），`ColorPickerApi` 新增 `translations`。
- a6dc55b: 颜色色块选择器改用标准结构：新增 `colorSwatchPickerStructure` 与 `ColorSwatchPickerStructureOptions`，次序是标题、`swatches` 的每一格，格里依次是表单影子、色块面与选中标记。Vue / React 不写默认插槽时照它铺，格里的三格仍由格子自己装配；Web Components 的 `<xh-color-swatch-picker>` 新增 `label` 属性，不写部件或只写 `root` 时生成整套节点，标题可用 `slot="label"` 接管。
- 1f470b8: 组合框的标准结构在空态之后铺上在途占位，远程搜索的结果回来之前浮层不再是空的。文字取 `translations.loading`（语言包新增，加载中），API 新增解析后的 `translations`；手写的在途占位留空时同样填这段文字。
- 36e4909: 组合框（Combobox）新增 `required`。放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `required` 属性。

  - 输入框报告 `aria-required`，缺省显式 `false`；根与标题带 `data-required`，标题据此画星号。
  - 表单影子一个选中值一份，没选值时一份都没有。必填且没选值时补一份空值的占位影子：视觉隐藏的文本输入，带原生 `required`，拦下空表单的提交。`getHiddenInputProps` 的 `value` 因此改为可选，不给即取这份占位。

- 36d5662: 组合框改用标准结构：新增 `comboboxStructure` 与 `ComboboxStructureOptions`。Vue 不写默认插槽、React 不给 children 时照它铺出缺省树，末尾多一份表单影子（给了 `name` 才参与提交），不再要求先给 `collection`；Web Components 的 `<xh-combobox>` 不写部件或只写 `root` 时按它生成整套节点，新增 `label`（标题文字）、`empty`（空态文字）与 `clearable`（盒里带清空按钮）三个属性，标题、空态、条目文字与行首行尾可以用 `slot="label"`、`slot="empty"`、`slot="item:<值>"`、`slot="item-prefix:<值>"`、`slot="item-suffix:<值>"` 接管。
- b9271e0: 命令面板改用标准结构：新增 `commandStructure` 与 `CommandStructureOptions`，触发按钮（给了内容才铺）、遮罩，定位层里的面板依次是检索框、按整份清单分好组的结果列表、空态与在途占位、页脚（给了内容才铺）。Vue / React 不写默认插槽时照它铺；Web Components 的 `<xh-command>` 不写部件时直接在自己里面生成，触发按钮、空态、页脚与条目文字可用 `slot="trigger"`、`slot="empty"`、`slot="footer"`、`slot="item:<值>"` 等给出。结构节点的标签新增 `footer`。
- 2420721: 右键菜单改用标准结构：新增 `contextMenuStructure` 与 `ContextMenuStructureOptions`，触发区在前，定位层里按 collection 铺条目、分组与分隔线，带 `children` 的条目是嵌套的子菜单（组合节点）。Vue / React 不写默认插槽时照它铺，不再要求先给 `collection`；`XhContextMenuSub` 新增 `label` 并在不写插槽时自己铺那一层。Web Components 的 `<xh-context-menu>` 不写部件（或只写 root）时自己生成，触发区内容与条目文字可用 `slot="trigger"`、`slot="item:<值>"` 等给出，子菜单生成嵌套的 `<xh-menu submenu>`。`menuNodesStructure` 新增第三个参数 `MenuNodesStructureOptions`，`itemSlot: 'item-text'` 时 item 插槽只接管条目文字。
- e97f80a: **新增** `@xihan-ui/core` 子入口 `./options`：选项与选项树的结构校验 `findOptionViolation` 与类型 `OptionViolation`、`OptionViolationCode`、`OptionViolationOptions`。这几个名字本周期先加在 `@xihan-ui/headless`，发版前挪到 core，headless 不再导出（4.2.0 没有发过它们，没有要迁移的写法）。
- e5bef70: core 新增页面级窗口叠放序 `getWindowStack(doc)` 与类型 `WindowStack`：`raise(key)` 提到最上面、`remove(key)` 移出、`depthOf(key)` 从上往下数第几扇（最上 0，不在栈里 -1）、`subscribe(fn)` 订阅变化；按 Document 各一份，页面上几份 core 共用，不进层栈。

  浮动面板（Floating Panel）接上叠放序：几个面板同时开着时，后展开的在上面，在哪个面板上按下或焦点进到哪个面板里，哪个就提到最上；收起或卸载时移出。定位层的私有层号 `--xh-_layer` 取抽屉层减去从上往下数的序号（最上面的就在抽屉层上，往下每一扇减一），最上面的面板仍在模态层之下；写了 `--xh-floating-panel-layer` 就按写的来。

- e19ef73: 日期输入框改用标准结构：新增 `dateFieldStructure` 与 `DateFieldStructureOptions`，三端新增 `label`（标题文字；Vue 另有 `label` 插槽，React 可传任意节点）。Vue 不写默认插槽、React 不给 children 时照结构铺出标题、段组与清空按钮、表单影子，段按当前段序铺、段间分隔符从 `locale` 现取，原先这种写法什么都不渲；Web Components 的 `<xh-date-field>` 不写部件或只写 `root` 时按它生成，换 `locale` 或精度时段序与分隔符跟着换。标准结构新增装饰文字节点 `StructureLiteralNode` 与 `isStructureLiteral`：段间分隔符这类不是部件的文字，三端都渲成只装这段文字的 `span`。
- bbd6b5f: 日期选择器改用标准结构：新增 `datePickerStructure` 与 `DatePickerStructureOptions`，次序是标题、盒（单选是段组，多选是带删除钮的标签行，后面是清空钮与日历钮）、表单影子、浮层（快捷选项列、每个面板一份日历、`showTime` 的时间列与底栏的确认钮）；段、表单影子、标签与日历各部件按 `component` 委派给分段输入、标签与日历选择器。Vue 不写默认插槽、React 不给 children 时照它铺，原先这种写法只渲出空的根；Web Components 的 `<xh-date-picker>` 不写部件或只写 `root` 时生成整套节点，翻月、换层级与选中变化时随之重铺，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。Vue / React 新增 `XhDatePickerTimeColumn`（`unit`）与 `XhDatePickerTimeItem`（`value`），时间列可以逐列写，列里不写内容时按可选值铺格。headless 另增：`DatePickerTranslations.confirmTrigger`（确认钮文字，十种语言包都已补上）、`DatePickerApi.translations`（解析后的文案）、`DatePickerFieldApi.locale`，以及分段输入的 `dateSegmentGroupChildren`（段组里按段序铺段与分隔符，内嵌分段输入的选择器共用）。
- ec4e185: 日期范围选择器改用标准结构：新增 `dateRangePickerStructure` 与 `DateRangePickerStructureOptions`，次序是标题、盒（起止两组段位、分隔符、清空钮与日历钮）、起止两份表单影子、浮层（快捷选项列、每个面板一份日历、`showTime` 的起止两组时间列与底栏的确认钮）；段与表单影子按 `component` 委派给分段输入，日历各部件委派给日历范围选择器。Vue 不写默认插槽、React 不给 children 时照它铺，原先这种写法只渲出空的根；Web Components 的 `<xh-date-range-picker>` 不写部件或只写 `root` 时生成整套节点，翻月、换层级与选中变化时随之重铺，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。Vue / React 新增 `XhDateRangePickerColumnGroup`（`index`）、`XhDateRangePickerColumnGroupLabel`、`XhDateRangePickerTimeColumn`（`unit`）与 `XhDateRangePickerTimeItem`（`value`），时间列可以逐组、逐列写，不写内容时按这一端的列与可选值铺。headless 另增 `DateRangePickerTranslations.confirmTrigger`（确认钮文字，十种语言包都已补上）与 `DateRangePickerApi.translations`（解析后的文案）。
- a4b5d20: **新增** `@xihan-ui/viz` 的 `FilterField`、`FilterParameter`、`FilterValueType`：可筛选字段、可引用参数与它们的值类型，与 `FilterCondition`、`FilterGroup` 同处。

  - `@xihan-ui/headless`：条件编辑器的 `fields`、`parameters` 用 viz 的 `FilterField`、`FilterParameter`、`FilterValueType`，从 `@xihan-ui/viz` 引入。

- 9970a9a: **新增** `expression-input` 组件（表达式输入框）：输入受限表达式，边输入边报出问题，并补全可引用的名字与函数。Vue、React 与 Web Components 三端同时可用。

  - 检查由宿主给的 `check` 完成：值变化后去抖（`checkDelay`，缺省 150 毫秒）调用、失焦时立即调用，`@xihan-ui/expression` 的 `createExpressionCheck` 可以直接交给它。问题区间在镜像层画波浪下划线，框下的问题列表逐行写出位置与说明，并进输入框的描述链；有 error 即 `aria-invalid`，warning 只提示。
  - 补全来源是宿主的 `completions`（静态列表按前缀过滤，函数形式由宿主按光标处的查询给出，可在 `$row.` 之后只列成员）与 `functions` 函数表（缺省全部内置函数）；函数条目显示参数签名与一句说明。输入名字字符且有匹配才打开，Ctrl+Space 主动打开；接受时只替换光标处的名字，函数的光标落在括号里。`insert(text)` 在选区处插入一段文本，供宿主的「插入字段」按钮使用。
  - 单行时输入框是 `role=combobox`；`multiline` 时是 textarea，保持 textbox 角色，补全浮层锚在光标处，`autoSize` 给出行数上下限。输入法组合期间不取词、不检查。
  - 结构由 `expressionInputStructure` 一份给出：Web Components 只写元素本身，Vue / React 不写默认插槽时，三端铺出同一棵树；写了 `label` 才铺标题。放进字段时，字段的名字、说明与校验状态接到输入框上。
  - 字段外框与输入框走 Field Chrome 家族，补全列表走磨砂面与集合条目家族。
  - 十种内建语言包新增 `expression-input` 一桶：中文与英文给出问题码、参数名与内置函数的说明，其余语言的这三项沿用英文。

- 3170011: **新增** 字段数组开了 `movable` 时每行多一颗拖动把手 `item-drag-trigger`，按住把这一行拖到别处换位。

  - 拖动由排序（sortable）的状态机驱动：其余各行实时让位，拖到边缘自动滚动，松手后这一行从松手处收进新位置，值按 `{ type: 'move', from, to }` 换位，与上移、下移走同一条路径，同受 `movable`、禁用与只读约束。列表与表格两种排布都能拖。
  - 把手只接指针：不占 Tab 位、对读屏隐藏，键盘与读屏照旧用上移、下移。
  - 删掉的行在原处淡出时照常拖别的行：淡出的替身不算一项，照样播完退场。
  - 新部件：Vue / React 的 `XhFieldArrayItemDragTrigger`，Web Components 的 `item-drag-trigger` 部件。标准结构开了 `movable` 时把手依次是拖动、上移、下移、删除。`FieldArrayApi` 加 `dragging` 与 `getItemDragTriggerProps`，`FieldArrayItem` 加 `canDrag`。
  - 自己组装时：`connectFieldArray(service, normalize, drag)` 的第三个参数是按 `fieldArrayDragProps(service)` 跑的 sortable 机器，容器与项用 `fieldArrayDragContainer`、`fieldArrayDragItems` 接到它的 refs 上。
  - sortable 的 refs 加 `getItemEls`：嵌在别的组件里、项是那个组件的部件时由适配器给出项节点；离场替身一律不算一项。
  - core 的 `trackListMotion` 的 `reflow` 可以给函数，每批变更现问一次：拖动放下的那一批换位由拖动那一套滑过去，列表动效这一批不再补偿。
  - 皮肤：`field-array.css` 加拖动把手的抓手字形与手型、拖着的那一行（承载面底色、lifted 海拔，高对比档描一圈 Highlight 轮廓）与让位过渡，新增覆盖槽 `--xh-field-array-item-bg-dragging`、`--xh-field-array-item-shadow-dragging`、`--xh-field-array-drag-grip-w`、`--xh-field-array-drag-grip-h`。这份皮肤去注释压空白后从 14463 字节涨到 16690 字节。

- 4f9d830: 字段组（FieldArray）的 `value-change` 带上这次是哪一种行变更：`FieldArrayValueChangeDetails` 新增可选字段 `mutation`，类型为 `FormArrayMutation`。增、删、移分别是 `{ type: 'insert', index }`、`{ type: 'remove', index }`、`{ type: 'move', from, to }`，整份写值 `setValue` 是 `{ type: 'replace', length }`；受控值从外面换掉、表单重置这类不是字段组发起的变化不带。表单（Form）的 `values-change` 同步新增 `arrayMutation: { name, mutation }`，只在这次值变化来自某个字段组的行变更时带上。值存在外部 store 的宿主据此迁移行级状态。
- 0bece66: 字段数组改用标准结构：新增 `fieldArrayStructure` 与 `FieldArrayCellSlotData`。列表排布下每行是行号（第几行）、内容格与把手（开了 `movable` 时先是上移与下移，再是删除），表格排布下是表格本体里的表头（每列一个列头）与各行、行里每列一格，最后是新增把手，文字取新加的 `translations.addTrigger`（十种语言包都已补上）。Vue 不写默认插槽、React 不给 children 时照它铺，原先这种写法什么都不渲：每行的内容由 Vue 的 `item-content` 插槽（载荷 `{ item }`，类型 `FieldArrayItemContentSlotProps`）与 `item-cell` 插槽（载荷 `{ item, column }`，类型 `FieldArrayItemCellSlotProps`）、React 的 `renderItemContent(item)` 与 `renderItemCell(item, column)` 给出。Web Components 的 `<xh-field-array>` 不写部件或只写 `root` 时生成整套节点，每行的内容写在宿主的直接子节点上：`slot="item-content:<行 key>"`，表格排布 `slot="item-cell:<行 key>:<列 id>"`，行 key 从新增的只读属性 `items` 读，换序时内容跟着行走；没给内容的行就空着。headless 另增 `FieldArrayApi.translations`（解析后的文案）；`items` 在 `value-change` 派发的那一刻就带上随后落定的行 key（原先这一刻新行拿的是兜底 key），处理函数里能当场按 key 补上这一行的内容。
- cb81c4e: **新增** FieldArray 表格排布加 `stickyActions`（Web Components 是 `sticky-actions`），缺省 `true`：行尾把手钉在末端侧，与原先一样。容器很窄时钉住的两侧会占掉滚动区的大半，中间的格子怎么滚都看不全，这时写 `false`：把手随行一起横向滚动，滚到末端或 Tab 到把手时露出来，行号仍钉在起始侧。钉住的把手与表格的冻结列一样带 `data-frozen="end"`，表头带 `data-frozen-actions`，皮肤只把带这两个属性的部件钉住。
- 5c060db: 字段数组（FieldArray）新增表格排布：`layout="table"` 时由新部件 `table`（role=table）装下表头与各行，表头与各行共用一套列宽，新增把手仍是 `root` 的最后一个子节点、排在表格之后。`root` 在两种排布下都不带角色；列表排布（缺省）不写 `table`，也不报缺失。

  - headless：新增 `layout`（`'list' | 'table'`）与 `columns`（`FieldArrayColumn[]`：`id`、`label?`、`width?`，数字按 px、字符串原样、不写按 1fr）两个 prop；新部件 `table`、`header`（role=row，第 1 行）、`column-header`（role=columnheader）、`item-cell`（role=cell），表格排布下 `item` 是 row（`aria-rowindex` 从 2 起）、`item-label` 是 rowheader、`item-action` 是 cell，`table` 带 `aria-rowcount`（行数加表头）。不带键盘模型，Tab 依次经过各格里的控件与把手。新增 `getTableProps`、`getHeaderProps`、`getColumnHeaderProps`、`getItemCellProps` 与类型 `FieldArrayLayout`、`FieldArrayColumn`、`FieldArrayColumnProps`、`FieldArrayItemCellProps`。
  - vue / react：新增 `XhFieldArrayTable`、`XhFieldArrayHeader`、`XhFieldArrayColumnHeader`（`value` 写列 id，没写内容时显示这一列的 `label`）、`XhFieldArrayItemCell`（`value` 写列 id）；根组件收 `layout` 与 `columns`。放进字段（Field）时字段的标签与说明接到 `table` 上，列表排布下不接。
  - web-components：`<xh-field-array>` 收 `layout` 特性与 `columns` 属性，认 `table`、`header`、`column-header`、`item-cell` 四个部件，留空的 `column-header` 由元素填入列的 `label`；表格排布下放进 `<xh-field>` 时字段的标签与说明接到 `table` 上，不在字段里时宿主上的 `aria-label` 转给 `table`。元素基类新增受保护的 `acceptsFieldWiring()`，子类据此按状态决定声明的接线目标此刻接不接线。
  - styles：表格排布的皮肤，表头淡底、行间内部分隔线、格内衬与表格单元格同一档；新增组件槽 `--xh-field-array-header-bg`、`--xh-field-array-column-header-fg`、`--xh-field-array-column-header-font-weight`、`--xh-field-array-row-divider`、`--xh-field-array-cell-py`、`--xh-field-array-cell-px`、`--xh-field-array-table-border`、`--xh-field-array-table-radius`。皮肤 field-array.css（去注释压空白后）由 7752 字节涨到 10967 字节，涨的是表格排布这一整套规则。

- 7930da9: FieldArray 表格排布的列新增 `minWidth`：给了之后这一列不再随容器压窄到它以下，轨道写成 `minmax(minWidth, width)`（数字按 px，不写 `width` 时上限是 1fr）。各列下限之和超过容器时，表格本体横向滚动，表头与各行一起滚；行号（`item-label`）钉在起始侧、把手（`item-action`）钉在末端侧，紧挨滚动区的一侧只在确有内容被压住时画分隔线，与 Table 的冻结列一致。表格本体新增 `data-at-min-horizontal` / `data-at-max-horizontal`，报它离两端的远近；表格本体换成表面底（`--xh-field-array-table-bg`），钉住的格子靠它压住滑过去的内容。新增覆盖槽 `--xh-field-array-table-bg`、`--xh-field-array-frozen-bg`、`--xh-field-array-frozen-header-bg`、`--xh-field-array-frozen-edge`、`--xh-field-array-sticky-column-layer`。
- af933cc: Web Components 的库内控件放进 `<xh-field>` 时，字段的提示、错误文案与标题接到控件真正可聚焦的部件上（输入框、触发钮、组根、拇指），读屏念得到；此前只铺在控件宿主上，焦点所在的节点没有描述也没有字段标题。控件移出字段、跨进 `<xh-field-boundary>` 或字段断开时接线收回。

  - headless 新增字段接线函数 `fieldControlWiring`、`fieldStateAttrs`、`fieldGroupAttrs`、`withFieldLabel` 与类型 `FieldControlWiring`；Vue / React 的 `useFieldStateWiring`、`useFieldGroupWiring`、`useFieldLabelWiring` 改为调用它们，导出名与行为不变。
  - Web Components 元素新增 `setFieldWiring(wiring)`，由 `<xh-field>` 调用；23 个库内控件各自以静态 `fieldTarget` 声明接线落在哪个部件，与 Vue / React 的落点一致。

- 13c4b8f: 库内控件直接放进字段（Field）时，点字段的标签会聚焦控件：字段按接线认出控件的焦点宿主（aria-labelledby 里带着字段标签的那个节点），能聚焦就聚焦它，不能就聚焦它里面第一个可 tab 的节点；弹出式触发钮只聚焦、不展开。此时标签不再写指向不存在节点的 `for`。作者自写的 control 部件照旧走原生 `for`。

  - headless：`FieldRenderedParts` 新增 `control`，由适配器统计 control 部件在不在场；省略即按在场处理，服务端直出与挂载前的输出不变。

- 92c59bd: 字段改用标准结构：新增 `fieldStructure` 与 `FieldStructureOptions`，次序是标题、控件、说明、错误文案；控件是出口节点，作者给的控件原样放在标题之后，外面不包部件。三端新增 `label`、`description`、`errorText`（Web Components 属性 `error-text`），给了才铺对应部件，`errorText` 给空串时照样铺错误文案并常挂。Vue 的 `XhFieldRoot` 不写默认插槽时照它铺，新增 `label`、`control`、`description`、`errorText` 具名插槽；React 的 `XhFieldRoot` 不给 children 时照它铺，新增 `control` 属性，`label` 等给节点时由对应部件装着；Web Components 的 `<xh-field>` 不写部件或只写 `root` 时按它生成，宿主直接子节点写 `slot="control"` 的库内控件原样挪进字段。
- 84803a1: 字段集（Fieldset）的 `aria-describedby` 只引用实际渲染了的说明与错误文案，不再指向页面上不存在的 id（axe 的 aria-valid-attr-value 不再报）。没写说明、或说明读不出一句话（没有文字，或只有对读屏隐藏的内容）时按没写处理，补上内容后接上；invalid 但没写错误文案时只引用说明；两样都没有时不写 `aria-describedby`。

  `connectFieldset` 的 props 新增可选的 `parts`（类型 `FieldsetRenderedParts`），由适配器统计，省略即按都在场处理（服务端直出与挂载前），与字段（Field）的 `parts` 同一套机制。

- e520b87: 字段组改用标准结构：新增 `fieldsetStructure` 与 `FieldsetStructureOptions`，组标题恒铺在最前，说明、字段区、错误文案、按钮行给了内容才铺。三端新增 `legend`（组标题文字）；Vue 的 `XhFieldsetRoot` 不写默认插槽时照它铺，新增 `legend`、`description`、`fieldGroup`、`errorText`、`actions` 具名插槽；React 的 `XhFieldsetRoot` 不给 children 时照它铺，新增同名属性；Web Components 的 `<xh-fieldset>` 不写部件或只写 `root` 时生成原生 fieldset 与各段，宿主直接子节点写 `slot="field-group"` 等即搬进对应部件。
- 60c220d: 文件上传（FileUpload）新增 `readOnly`、`required`，放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `read-only`、`required` 属性。

  - 只读：选择、拖放、粘贴、删除与清空都不收，已经开始的传输照常（开传与取消不改列表）。投放区仍在 Tab 序列里、报 `aria-disabled="true"`；选择、清空与删除三种按钮不用原生 disabled，报 `aria-disabled="true"` 并画禁用面。皮肤收回只读投放区的手形光标与悬停面。
  - 必填：根与标题写 `data-required`，标题据此画星号；列表为空时文件输入带原生 `required`，拦下空表单的提交。有文件时不带：选完文件输入就被清空，恒带 required 会把已经选了文件的表单也拦下。

- 14d302a: 文件上传新增附件链接部件 `item-link`：远程附件的 `url` 经 `toSafeLinkHref` 判定为安全时，标准结构把文件名铺成指向它的链接，地址不安全（如 `javascript:`）时不写 `href`、标准结构退回纯文字的文件名；本地文件不铺链接。`FileUploadApi` 新增 `fileHref(file)` 与 `getItemLinkProps`；三端新增 `linkTarget` 控制打开方式（缺省当前页，写 `_blank` 时链接同时带 `rel="noopener noreferrer"`），Vue / React 新增 `XhFileUploadItemLink`，Web Components 是 `link-target` 属性与 `item-link` 部件。只读时链接照常可聚焦、可打开，禁用时退出 Tab 序列、报 `aria-disabled`、点了不跳转。皮肤与正文里的行内链接同一种画法。
- 1b75f7c: 文件上传（FileUpload）的 `upload` 可以返回 `id`：传完的文件随即转成服务器已有附件，从 `files` 移出、以 `{ id, name, size, type, url }` 追加进 `remoteFiles`（name、size、type 取自原文件）。表单拿到的值直接是附件记录，不用在 `upload-complete` 里自己搬。

  - 事件顺序：`upload-complete`（detail 多一个 `id`）、`remote-files-change`、`files-change`。
  - `remoteFiles` 受控时只发 `remote-files-change`；宿主写回含这个 id 的列表之后才从 `files` 移出，在此之前文件留在 `files` 里、状态为已完成。
  - 不返回 `id` 时行为不变。

- c66fd8a: 文件上传改用标准结构：新增 `fileUploadStructure` 与 `FileUploadStructureOptions`，次序是标题（原生 `<label>`）、投放区、表单影子、文件列表，`clearable` 时末尾带清空钮。投放区是唯一可聚焦的打开入口，说明文字取 `translations.dropzone`（4.2.0 时它是投放区的兜底可及名，现在改作这句看得见的说明，十种语言包的说法随之改写），选择钮不进标准结构，手写结构时照旧可用。列表里 `allFiles` 每个文件一行（缩略图、文件名、大小、进度与删除钮），`FileUploadApi` 新增 `fileKey(file)`（本地文件取内部 id，远程附件取 `remote:<id>`）与 `translations`，结构按 `fileKey` 认行、删掉中间一行时替身留在原处淡出。三端新增 `label` 与 `clearable`，Vue 加 `label`、`dropzone` 插槽，React 加 `dropzone`，Web Components 可用 `slot="label"`、`slot="dropzone"` 接管。

  行为变化（手写结构同样生效）：点标题不再经原生激活点中隐藏输入、当场弹出选择框，改为只把焦点交给投放区（没写投放区时交给选择钮），禁用时不给焦点；`label` 的 `for` 仍指向隐藏输入，原生关联与必填提示照旧。

- 39aa292: **新增** `filter-builder` 组件（条件编辑器）：可视化编辑一棵 `@xihan-ui/viz` 的条件树（`FilterGroup`），交给 `compileFilter` 即可按它筛选。Vue、React 与 Web Components 三端同时可用。

  - 组里是条件与子组，组头切「全部满足 / 任一满足」；每个条件是字段、运算符与值。运算符按字段类型给出（字段可自带运算符），值的控件随运算符换：单值、区间两端、一组值（有候选值时多选下拉，没有时标签输入）、不要值。字符串运算符旁有「忽略大小写」开关，`ignoreCase` 设为 false 可关掉。
  - 换运算符时能保留的值保留，换字段而类型变了时清空；组与条件上不认识的键原样保留。`maxDepth`（缺省 2）限定子组嵌套层数，到上限时「加条件组」收起。
  - 给了 `parameters` 时每个条件可以在「值 / 参数」之间切换，只列类型相同、且多值与运算符相容的参数，值写成 `{ parameter: 名字 }`。
  - 给了 `createId` 时新建的条件与组带 `id`；带 `id` 的条件行尾可以放宿主自己的控件：Vue 用 `condition-extra` 作用域插槽、React 用 `renderConditionExtra`，参数是条件与路径；Web Components 在宿主的直接子节点上写 `slot="condition-extra:<条件 id>"`。
  - 不完整的条件（字段已不存在、运算符与类型不合、该有值却没有、参数已不存在或类型不符）照常留在值里，行上带 `aria-invalid` 与行内说明，根标无效。
  - 键盘：行里 Alt+Shift+↑ / ↓ 在同组内挪这一行，Ctrl+Delete 删除这一行；增删与挪动后焦点落到合适的位置，播报区读出「已添加条件 3」这类说明。
  - 根、每个组与每个条件都是 `role=group`，组以逻辑为名、条件以「条件 n」为名；行内的每个控件都有名字（「条件 2 的字段」「条件 2 的运算符」「条件 2 的值」，区间两端分「起始值」「结束值」）。根收 `ariaLabel`，放进字段时用字段的标题与说明。
  - 里面的下拉、输入框、数字框、日期框、标签输入、分段切换与开关都是库内组件的实例，结构由 `filterBuilderStructure` 一份给出：Web Components 不写部件（或只写 root）时元素按值生成整棵树，Vue / React 不写默认插槽时三端铺出同一棵树；按需注册 `xh-filter-builder` 时连带注册这几个元素。元素上的删除方法叫 `removeNode`（`remove` 是元素自己的移出文档）。
  - 皮肤只管排布：子组缩进一段、起始缘一条细线标出层级；条件行放不下时折行，操作数占满余下的宽度，区间两端等分；加条件、加条件组是虚线描边的文字钮，删除钮是 xs 的叉，悬停转危险色。
  - 十种内建语言包新增 `filter-builder` 一桶。

- 4fa2ebc: 浮动面板（FloatingPanel）新增拖动起止事件：按下拖拽把手开始移动面板时报 `onDragStart`（Vue 的 `@drag-start`、Web Components 的 `drag-start`），detail 为 `{ clientX, clientY }`；这一场移动收尾时报 `onDragEnd`（`drag-end`），detail 为 `{ clientX, clientY, canceled }`。手松开时坐标是松手处、`canceled` 为 `false`；系统收回指针、拖动途中面板被收起时 `canceled` 为 `true`，坐标是最后跟到的那一点。两者一一对应；改尺与键盘平移不报。新增类型 `FloatingPanelDragStartDetails` 与 `FloatingPanelDragEndDetails`。
- 88dafbe: 库内表单控件统一新增 `ariaLabel`：没有可见标题时给控件一个不显示出来的名字，写成 `aria-label` 落在字段标签会接到的那个部件上（输入框、触发钮、组、滑块、投放区等）。名称的先后：放进字段时取字段的标签，其次是控件自己渲染的 `label` 部件，都不在时才用 `ariaLabel`。switch、checkbox、toggle-group 原先没有命名入口，这次一并有了。

  - headless：text-field、checkbox、switch、radio-group、number-field、select、cascader、combobox、tree-select、date-picker、date-range-picker、time-picker、time-range-picker、color-picker、color-field、color-slider、color-swatch-picker、mention、expression-input、password-input、pin-input、date-field、time-field、editable、tags-input、checkbox-group、slider、rating、toggle-group、transfer、field-array、file-upload、image-cropper、signature-pad、listbox、tag-group、format-input 的 props 新增 `ariaLabel?: string`。
    - select、cascader、tree-select、color-picker 的名称原本是「标签 + 当前值」；只给 `ariaLabel` 时，名字链的第一段换成触发钮自己，名称是「`ariaLabel` + 当前值」。
    - 已有缺省名的部件（color-swatch-picker 的组、color-slider 的滑块、signature-pad 的画布、tag-group 的列表、image-cropper 的裁切框）由 `ariaLabel` 盖过缺省名。mention 给了 `translations.input` 时照旧由它命名。
    - transfer 的根平时只是容器，给了 `ariaLabel` 时作为一个具名的组（role=group）。field-array 只在表格排布下把它写在表格本体上。
    - `withFieldLabel` 并进字段标签时，去掉名字链里为取部件自身 `aria-label` 写的那段自引用，名称归字段的标签。
  - vue：各控件的根组件新增 prop `ariaLabel`；模板里写 `aria-label` 也落到这个 prop 上，不再透传到根节点的 div。
  - react：各控件的根组件新增 prop `ariaLabel`。
  - web-components：表单控件读宿主上的 `aria-label` 特性当 `ariaLabel`（元素的 `ariaLabel` 属性由浏览器映射到同一个特性），写到承担名字的部件上，改了跟着变。宿主命名的监听收进元素基类，`<xh-table>` 把宿主命名转给根的那段也改用它。

- 7c6e9a7: **新增** `format-input` 的 `mixed`（Web Components 写 `mixed` 特性）：几个对象一起编辑而取值各不相同时，种类控件一项都不选，下拉显示「多个值」的占位（文案 `translations.mixed`，十种内建语言包都有），参数行、样例与行内说明不铺；选一个种类（含「不设格式」）即按它新起一份格式说明派发，与当前值相同也派发。
- 6be9df7: **新增** `format-input` 组件（格式输入）：编辑一份 `@xihan-ui/expression` 的格式说明（`FormatSpec`）。先选种类，再填这一种的参数，下方显示样例。Vue、React 与 Web Components 三端同时可用。

  - 种类有数字、百分比、日期、人民币大写与数字字形，`kinds` 限定可选的几种；`clearable`（缺省开）在种类里多一项「不设格式」，选它派发 `null`。连同这一项不超过三项时种类用分段切换，否则用下拉。
  - 参数行按种类铺开：小数位（固定、范围、不舍入）与位数、千分位、舍入方式、日期模式（预设由 `datePatterns` 给，也可自由输入）、数字字形的样式。种类一换，参数行整组换。
  - 只派发合法的格式说明：清空位数、最少位数大于最多位数、日期模式清空时不派发，根标 `aria-invalid`，行内说明出现并进根的描述链。受控时宿主写回另一份格式说明，种类与参数行按它改写；写回同一个值时输入中的文字不被打断。
  - 样例按 `sample`（缺省按种类取一个值）、`locale` 与 `timeZone` 格式化，是 `role=status` 的礼貌播报，停止输入一会儿后才换文字。
  - 根是 `role=group`；写了标题部件以它为名，放进字段时用字段的标题与说明。里面的下拉、分段切换、数字框、开关与组合框都是库内组件的实例，结构由 `formatInputStructure` 一份给出：Web Components 只写元素本身（或只写 root），Vue / React 不写默认插槽时，三端铺出同一棵树；按需注册 `xh-format-input` 时连带注册这几个元素。
  - 皮肤只管排布：参数行按列宽自动分栏、各格底边对齐，开关那一行与旁边的输入框等高；里面的控件铺满所在的那一格。
  - 十种内建语言包新增 `format-input` 一桶，中文与英文给出全部文案，其余语言的问题说明沿用英文。

- ef5cef2: 栅格（Grid）新增 `ruled`：画外框与格与格之间的横竖线，跨行跨列的格子里不出线，可以用来排带合并单元格的表格式布局。Web Components 写 `ruled` 属性，根上写 `data-split`，与表格（Table）的 `ruled` 同名同义。

  - 画格线时行列间距为 0，`gap`、`rowGap`、`columnGap` 与 `--xh-grid-gap` 不生效；格子铺满所在格，`align` 与 `justifyItems` 不生效。
  - 每道线只画一次，半透明的线色不会在相邻格子之间叠深。格子要铺满整行，空着的位置里没有格线，外框始终完整。
  - 新增覆盖槽 `--xh-grid-divider`（格线与外框的颜色，缺省 `--xh-border-default`）与 `--xh-grid-ruled-padding`（画格线时格子的内衬，缺省与描述列表 outline 形态格子的内衬一致）。

- 2758f4f: **新增** 条件编辑器的类型契约转出 `FilterCondition`、`FilterField`、`FilterGroup`、`FilterOperator`、`FilterParameter`（出自 `@xihan-ui/viz`，同一份类型），从 `@xihan-ui/headless` 就能引入，不必另装 viz。
- 1f7a200: `@xihan-ui/headless` 新增 `compileFormPattern(source, { flags?, allowedFlags?, fullMatch?, maxLength? })`。正则以字符串形式保存在模板或服务端下发的规则里时，用它编译成表单规则 `pattern` 所需的 `RegExp`。

  - 编译成功返回 `{ ok: true, regex }`。
  - 编译失败返回 `{ ok: false, code }`，不抛异常：
    - `invalid-flags`：标志不在允许范围内，或有重复。缺省只允许 `imsu`。`g` 与 `y` 带状态，不在缺省范围内。
    - `too-long`：源码超过长度上限，缺省 1000。
    - `invalid-pattern`：源码不是合法的正则。
  - `fullMatch` 把源码包成 `^(?:源码)$`，按整串匹配。源码要先能单独编译，带着 `a)|(b` 这类不配对写法的源码，无法借包装绕过检查。
  - 只检查语法，不判断回溯开销。来自不受信方的正则，仍要在服务端限时执行。

- bc7b938: `@xihan-ui/headless` 新增 `findOptionViolation(collection, options?)`。选项来自模板或宿主数据时，用它先校验结构。它返回第一处问题的 `{ pointer, code }`，`pointer` 是 JSON Pointer；没有问题时返回 `undefined`。

  - 节点形状与选择、单选组、复选组、组合框、树选择、级联吃的一致：`{ value: string, label?, disabled?, tone?, description? }`。选项树还可以带 `children` 和 `hasChildren`。
  - 选项：
    - `tree`：允许出现 `children` 与 `hasChildren`。
    - `unique`：`value` 不得重复的范围。缺省 `'level'`，即同一层内不重复；按值单选的树选择用 `'tree'`，即整棵树内不重复。
    - `maxDepth`：缺省 32。
    - `requireLabel`：要求每个选项都有 `label`。
    - `strict`：出现多余的键时报错。
  - 问题码：`not-array`、`not-object`、`invalid-value`、`invalid-label`、`invalid-disabled`、`invalid-description`、`invalid-tone`、`invalid-has-children`、`unknown-key`、`duplicate-value`、`too-deep`。

- 4ad7d6b: 提示（Alert）的 root 只引用作者渲染了的标题与说明，与对话框同一套写法：没写 title 时不写 `aria-labelledby`；没写 description、或说明读不出一句话时不写 `aria-describedby`。headless 的 `AlertSchema` props 新增 `parts`（`TitleDescriptionParts`），由适配器统计，省略即按都在场处理。
- d20b386: 审批（Approval）的 root 只引用作者渲染了的标题与说明，与对话框同一套写法：没写 title 时不写 `aria-labelledby`；没写 description、或说明读不出一句话时不写 `aria-describedby`。headless 的 `ApprovalSchema` props 新增 `parts`（`TitleDescriptionParts`），由适配器统计，省略即按都在场处理。
- ec096d1: 对话框（Dialog）的 content 只引用作者渲染了的标题与说明：

  - 没写 title 时不写 `aria-labelledby`，名字由作者在 content 上写 `aria-label`；没写 description、或说明读不出一句话时不写 `aria-describedby`。此前两条恒写，部件不在场时引用落空。
  - headless：`DialogSchema` 的 props 新增 `parts`（类型 `TitleDescriptionParts`），由适配器统计两个部件在不在场；省略即按都在场处理，服务端直出与挂载前的输出不变。
  - 三端照字段（Field）的写法统计：Vue / React 的标题与说明部件挂载时登记、卸载时撤销，Web Components 看作者写没写这两个角色节点，并观察说明的文字。对话框服务（dialog service）经同一套部件渲染，一并生效。

- e9d2bf4: 抽屉（Drawer）的 content 只引用作者渲染了的标题与说明，与对话框同一套写法：没写 title 时不写 `aria-labelledby`，名字由作者在 content 上写 `aria-label`；没写 description、或说明读不出一句话时不写 `aria-describedby`。headless 的 `DrawerSchema` props 新增 `parts`（`TitleDescriptionParts`），由适配器统计，省略即按都在场处理。
- dbe1eca: 浮动面板（FloatingPanel）的 content 只引用作者渲染了的标题，与对话框同一套写法：没写 title 时不写 `aria-labelledby`，名字由作者在 content 上写 aria-label。headless 的 `FloatingPanelSchema` props 新增 `parts`（只有 title 一项），由适配器统计，省略即按在场处理。
- bf3b2a8: 通知（Notification）的每张卡片只引用作者渲染了的 item-title 与 item-description，与对话框同一套写法：没写 item-title 时不写 `aria-labelledby`；没写 item-description、或说明读不出一句话（记录没写 description 时就是这样）时不写 `aria-describedby`。headless 的 `NotificationItemSchema` props 新增 `parts`（`TitleDescriptionParts`），由适配器统计，省略即按都在场处理。
- 33347b1: 其余带可选 label 的组件也新增 `labelled`，与文本字段（TextField）、选择器（Select）等同名同义：作者渲染了 label 部件时由适配器置真，为假时被命名的部件不把 label 的 id 写进 `aria-labelledby`，不再挂着一个落空的 id（axe 的 aria-valid-attr-value 不再报），靠 `aria-label` 或内建文案命名时也不被它压住。

  - 涉及：剪贴板（Clipboard）、颜色滑块（ColorSlider）、颜色选择器（ColorPicker）、日期字段（DateField）、时间字段（TimeField）、就地编辑（Editable）、网格列表（GridList）、列表框（Listbox）、签名板（SignaturePad）、标签组（TagGroup）、树（Tree）、文件上传（FileUpload）。
  - 颜色选择器的触发钮没有 label 时名字只取当前值；文件上传的投放区没有 label 时名字只取它自己看得见的说明。
  - 颜色选择器内嵌的颜色滑块与色板各自按自己有没有 label 决定引用。Web Components 下只给内嵌滑块写了 label 时，取色器不再当自己有标题；内嵌色板写了 label 时现在会被引用，与 Vue、React 一致。
  - 三端判断 label 在场的方式与先前一致：Vue 的 label 部件在 setup 里同步登记，React 在 effect 里登记，Web Components 看作者写没写 label 角色节点。

- 9314205: 弹出层（Popover）的 content 只引用作者渲染了的标题与说明，与对话框同一套写法：没写 title 时不写 `aria-labelledby`，名字由作者在 content 上写 `aria-label`；没写 description、或说明读不出一句话时不写 `aria-describedby`。headless 的 `PopoverSchema` props 新增 `parts`（`TitleDescriptionParts`），由适配器统计，省略即按都在场处理。
- ada03d6: 字段与库内控件的 `aria-labelledby`、`aria-describedby` 只引用实际渲染了的部件，不再指向页面上不存在的 id（axe 的 aria-valid-attr-value 不再报）。

  - 字段（Field）：没写标题、说明或错误文案部件时，控件的名字链与描述链不带它们的 id；说明渲染了但没有文字也按没写处理，补上文字后接上。`connectField` 的 props 新增可选的 `parts`（类型 `FieldRenderedParts`），由适配器统计，省略即按都在场处理；`FieldControlWiring` 的 `labelId`、`describedBy` 在对应部件不在场时为 `undefined`。
  - 下列组件新增 `labelled`，与单选组（RadioGroup）、复选框组（CheckboxGroup）、色板选择（ColorSwatchPicker）同名同义：作者渲染了 label 部件时由适配器置真，为假时可聚焦部件不把 label 的 id 写进 `aria-labelledby`。没写自己的 label、靠字段标题或 `aria-label` 命名时，不再挂着一个落空的 id。涉及：级联选择（Cascader）、选择器（Select）、树选择（TreeSelect）、日期选择器（DatePicker）、日期范围选择器（DateRangePicker）、时间选择器（TimePicker）、时间范围选择器（TimeRangePicker）、文本字段（TextField）、数字输入（NumberField）、密码输入（PasswordInput）、颜色输入（ColorField）、组合框（Combobox）、提及（Mention）、标签输入（TagsInput）、分格输入（PinInput）、评分（Rating）、滑块（Slider）。
  - Vue 的 label 部件改在 setup 里同步登记（含上面三个组件）：label 排在被命名的节点之前时，首帧与服务端直出就带上名字。React 照旧在 effect 里登记，首帧（含服务端直出）不写这条引用，挂载后补上；Web Components 按作者写没写 label 角色节点判断。

- 22361b1: 引导（Tour）的 content 只引用作者渲染了的标题与说明，与对话框同一套写法：没写 title 时不写 `aria-labelledby`，名字由作者在 content 上写 aria-label；没写 description、或说明读不出一句话时不写 `aria-describedby`。headless 的 `TourSchema` props 新增 `parts`（`TitleDescriptionParts`），由适配器统计，省略即按都在场处理。
- 9703d9a: 列表框改用标准结构：新增 `listboxStructure` 与 `ListboxStructureOptions`，次序是标题、列表，`collection` 的每条数据一个条目（文字、有副文本时的副文本与选中标记），行首行尾只在给了对应插槽时才铺。Vue / React 不写默认插槽时照它铺，没给 `collection` 时也铺出标题与空列表（原来什么都不渲）；Web Components 的 `<xh-listbox>` 新增 `label` 属性，不写部件或只写 `root` 时生成整套节点，标题、条目文字与行首行尾可用 `slot="label"`、`slot="item:<值>"`、`slot="item-prefix:<值>"`、`slot="item-suffix:<值>"` 接管。
- 6cce6ce: 列表框的标准结构铺出空态与在途占位：列表之后依次是 `empty`、`loading`，文字取新增的 `translations.empty`、`translations.loading`（十种语言包同步补上，与选择器同一套说法），按状态收放。`ListboxApi` 新增 `translations`；三端新增 `translations`，Vue 加 `empty` 插槽、React 加 `empty` 属性、Web Components 可用 `slot="empty"` 接管空态。Vue / React 的列表框改为经全局配置取文案与尺寸，与 Web Components 一致。
- 6fde038: `@xihan-ui/headless` 新增 `MATRIX_CODE_LEVEL_RANGES` 与类型 `MatrixCodeLevelRange`：pdf417 的纠错级别为 `{ min: 0, max: 8, step: 1 }`，aztec 的纠错百分比为 `{ min: 5, max: 95, step: 1 }`，供属性面板做数字输入、宿主校验模板时取用。`matrixCodeLevelFit` 与 `checkMatrixCodeValue` 按这份范围判断，组件的错误说明里的上下限也取自它。
- 17a4289: 提及改用标准结构：新增 `mentionStructure` 与 `MentionStructureOptions`，次序是标题（原生 `<label>`）、单行输入框、浮层，浮层里是 `collection` 的候选（文字、有副文本时的副文本，行首行尾只在给了对应插槽时才铺）与空态（文字取 `translations.empty`）。Vue / React 不写默认插槽时照它铺，没给 `collection` 时也铺出输入框与浮层（原来什么都不渲）；Web Components 的 `<xh-mention>` 不写部件或只写 `root` 时生成整套节点，标题、空态、候选文字与行首行尾可用 `slot="label"`、`slot="empty"`、`slot="item:<值>"`、`slot="item-prefix:<值>"`、`slot="item-suffix:<值>"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性；只在不写结构时使用。
- d00ff5c: 提及的标准结构补上在途占位与多行形态：浮层里空态之后是 `loading`，文字取新增的 `translations.loading`（十种语言包同步补上），`MentionApi` 新增 `loadingText`；结构选项新增 `multiline`，三端新增同名属性，开了之后输入框铺成 textarea。多行形态（含手写 textarea）的候选浮层改为锚在这条提及的前缀处，随前缀所在的行与列落位，不再贴着整个输入框；单行照旧贴着输入框。
- 30b51c4: **新增** menu 的 `anchor`，与 popover 的同名同义：把外部的一颗按钮交给它，菜单就贴着这颗按钮定位、收起时焦点归还给它，不再取触发器。用于由别处的按钮受控打开菜单，比如工具栏里的命令。Vue、React 用 `anchor` prop，Web Components 用 `anchor` property（不是 attribute）。只用于根菜单。

  - 展开期间这颗按钮带 `aria-haspopup="menu"`、`aria-expanded="true"` 与指向菜单的 `aria-controls`，收起或换锚点时还原成原先的值；点它算菜单内的交互，开合交给打开它的那条命令；展开中换锚点，菜单跟着挪过去。
  - 只给 `collection` 按数据铺设时，写了 `anchor` 就不再铺触发按钮。
  - 没有触发器替菜单命名：写了 `anchor` 时 content 不再写指向触发器的 `aria-labelledby`，名字写在 `translations.content` 上。
  - 触发器不再是必需部件；既没有 `anchor` 也没有触发器时，展开那一刻报 `overlay.missing-anchor` 诊断。Web Components 展开时只要求有 positioner。

- c40eaa0: **新增** 菜单、右键菜单与菜单栏按数据铺时，条目可写 `keyshortcuts`，落成条目的 `aria-keyshortcuts`，读屏念得出快捷键。写法照 ARIA（修饰键在前，如 `Control+S`，几组用空格隔开）。看得见的快捷键提示 `shortcut` 照旧是装饰、读屏不念，两处说的应是同一组键。`MenuNode`、`ContextMenuNode`、`MenubarNode` 新增 `keyshortcuts`，元信息同名一项（没写为 `null`）；手写部件时照旧直接写在条目节点上。
- f41f145: **新增** 菜单、右键菜单与菜单栏按数据铺时，子菜单那一层的勾选与单选状态有了写处：带 `children` 的条目写 `checkboxValue` / `radioValue`，交给按数据铺出的那一层，与子菜单自己的同名属性同义，写了即受控。此前子层只收到条目数据，里面的勾选与单选条目一直显示成没勾。按数据铺时子层的勾选改动不另外上报，勾选条目写 `closeOnSelect`，由根上的 `item-select` 得知。

  - headless：`MenuNode`、`ContextMenuNode`、`MenubarNode` 新增 `checkboxValue`、`radioValue`，元信息同名两项（没写为 `null`）。
  - Vue / React：`XhMenubarSub`、`XhContextMenuSub` 与 `XhMenuSub` 一样收 `checkboxValue`、`defaultCheckboxValue`、`radioValue`、`defaultRadioValue`，并派发 `checkbox-value-change`、`radio-value-change`（React 为 `onCheckboxValueChange`、`onRadioValueChange`）。
  - **修复** Vue 的 `XhMenuSub`、`XhMenubarSub`、`XhContextMenuSub` 改了属性（如子层的 `collection`）后子层跟着变，此前子菜单只认挂载时那一份。
  - **修复** Vue / React 的子菜单入口只挂父层那一个皮肤挂载类：此前同时挂着 `xh-scope-menu`，菜单条目的皮肤也落到菜单栏、右键菜单的这一条上。
  - **修复** Vue / React 的子菜单入口合并两层产出时，父层没给的键不再盖掉子层给的：入口照旧带着子层的 `data-state`（展开 / 收起），与 Web Components 一致。

- 630bb97: 菜单改用标准结构：新增 `menuStructure`、`menuNodesStructure` 与 `MenuStructureOptions`，触发按钮在前，定位层里按 collection 铺条目、分组与分隔线，带 `children` 的条目是嵌套的子菜单（组合节点）。Vue / React 不写默认插槽时照它铺，不再要求先给 `collection`；根菜单新增 `label`（没写触发内容时的按钮文字），`XhMenuSub` 新增 `label` 并在不写插槽时自己铺那一层。Web Components 的 `<xh-menu>` 不写部件时直接在自己里面生成，新增 `label` 与 `value`（子菜单在父菜单里的条目身份），触发内容与条目可用 `slot="trigger"`、`slot="item:<值>"` 等接管。标准结构的生成钩子新增 `rootless`，给没有 root 部件的组件用。
- 6c1d22f: **修复** 菜单、右键菜单与菜单栏按数据铺时，带 `children` 的条目（子菜单入口）写了 `icon` 却不画图标：入口现在与普通条目一样，图标铺进 `item-icon`、文字铺进 `item-text`，左缘与同层条目对齐。

  - **新增** `XhMenuSub`、`XhMenubarSub`、`XhContextMenuSub` 与 `<xh-menu submenu>` 的 `icon`：按数据铺时触发条目的图标，缺省取所属菜单里这一条的 `icon`，与 `label` 同一种写法；`MenuStructureOptions` 新增同名一项。
  - 子菜单入口（`XhMenuSubTrigger` 等）给里面的部件提供条目上下文：手写结构时也能在入口里写 `ItemIcon`、`ItemText`。

- fd3e5c8: **新增** 菜单、右键菜单与菜单栏的条目可以带图标：`collection` 的条目加 `icon`（图标记录），三个组件都多一个部件 `item-icon`，排在条目文字之前，装饰态，读屏从条目文字取意。勾选与单选条目的勾仍在 `item-indicator`，两者各占一格。Vue / React 新增 `XhMenuItemIcon`、`XhContextMenuItemIcon`、`XhMenubarItemIcon`，手写条目时也可以用；集合条目族多一个 `icon` 槽位。

  **新增** 工具条的 `itemIcons`：按条目的 `value` 给图标记录，放不下收进「更多」菜单的条目带着各自的图标，三端同一种写法。

  **新增** Web Components 的 `<xh-icon>` 一个部件都不写时，自己生成 `<svg>` 根与 glyph 空壳，只给 `icon` 即可画出；只写一个空的 `root` 时在里面生成 glyph 空壳，以前这种写法什么都不画、只报一条缺 glyph 的 warn；在 `root` 里写了几何而没写 `glyph` 时照旧不改作者的几何。

- 796d008: **调整** 菜单栏（Menubar）的下拉与它的子菜单只按落定那一侧的可用高度封顶（留出与视口边缘的间距），和桌面应用的菜单栏一样：可用高度够时整张菜单一次铺开、不出滚动条，不再叠 20rem 的固定上限；要收矮写 `--xh-menubar-max-h`。Menu 与 ContextMenu 照旧以 20rem 一档封顶，`--xh-menu-max-h`、`--xh-context-menu-max-h` 可改。

  - **新增** Menu 的 `fitAvailableHeight`（Web Components 为 `fit-available-height`）：内容只按可用高度封顶，content 带 `data-fit-available-height`。菜单栏的子菜单由菜单栏自动带上；`XhMenuSub` 与嵌套的 `<xh-menu submenu>` 没写时跟着上一层。

  三家菜单的固定上限都改经私有槽 `--xh-_<组件>-max-h` 承接（菜单与右键菜单取 20rem 一档，菜单栏取可用高度），公开槽不变。`menu.css` 比上一版基线涨 11%（对号排到行尾时普通条目的留位规则，与这一条的上限），皮肤体积基线随之重落。

- d935a39: 菜单栏改用标准结构：新增 `menubarStructure` 与 `MenubarStructureOptions`，一排入口按钮（文字取入口的 `label`）在前，各自菜单的定位层在后，里面按这张菜单的 `items` 铺条目、分组与分隔线，带 `children` 的条目是嵌套的子菜单（组合节点）。Vue / React 不写默认插槽时照它铺，不再要求先给 `collection`；`XhMenubarSub` 新增 `label` 并在不写插槽时自己铺那一层。Web Components 的 `<xh-menubar>` 不写部件（或只写 root）时自己生成，条目文字、行首、行尾可用 `slot="item:<值>"` 等给出，子菜单生成嵌套的 `<xh-menu submenu>`。`menuNodesStructure` 的条目改收 `MenuNodesStructureMeta`（`indicator` 可缺）。
- da5339b: 导航菜单改用标准结构：新增 `navigationMenuStructure` 与 `NavigationMenuStructureOptions`，列表里一项一个 li，带 `href` 的入口是直达链接，其余是入口按钮加面板（按 `children` 铺链接与子级），列表末尾是指示条。Vue / React 不写默认插槽时照它铺，不再要求先给 `collection`；面板里子级开关的文字落在一个不带部件名的 span 里，排版不变。Web Components 的 `<xh-navigation-menu>` 不写部件（或只写 root）时自己生成，整块面板内容可用 `slot="panel:<值>"` 给出。结构节点的标签新增 `a` 与 `nav`。
- ed157e6: 数字输入框（NumberField）新增 `placeholder`：值为空时输入框显示的提示文字，与文本输入框（TextField）同名同义。Web Components 为 `placeholder` 属性。
- f9b6e85: 数字输入框改用标准结构：新增 `numberFieldStructure` 与 `NumberFieldStructureOptions`。三端新增 `label`（标题文字；Vue 另有 `label` 插槽，React 可传任意节点）。Vue 不写默认插槽、React 不给 children 时照结构铺出标题与盒里的减号、输入框、加号，原先这种写法什么都不渲；Web Components 的 `<xh-number-field>` 不写部件或只写 `root` 时按它生成，标题可以用 `slot="label"` 接管。前后缀照旧手写部件。
- 9d26754: 密码框改用标准结构：新增 `passwordInputStructure` 与 `PasswordInputStructureOptions`，次序是标题、盒（输入框、大写锁定提示、明暗切换钮）、强度条（给了 `strength` 才铺）。Vue / React 不写默认插槽时照它铺；Web Components 的 `<xh-password-input>` 不写部件或只写 `root` 时生成整套节点，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。
- e12a506: 分格输入改用标准结构：新增 `pinInputStructure` 与 `PinInputStructureOptions`，次序是标题、一段装下 `length` 个格子的分段（每格写上自己的下标）、表单影子（给了 `name` 才带）。三端新增 `label`：Vue 是 label 文字与 label 插槽，React 可传任意节点，Web Components 是 `label` 属性与 `slot="label"`；只在不写结构时使用。Vue / React 的 `XhPinInputRoot` 不写默认插槽 / 不给 children 时照结构铺出缺省树；Web Components 的 `<xh-pin-input>` 不写部件（或只写 root）时生成同一套节点。要分段（123-456）时仍手写结构。
- 31423e6: **新增** popover 的 `anchor`：把外部的一颗按钮交给它，浮层就贴着这颗按钮定位、收起时焦点归还给它，不再取触发器。用于由别处的按钮受控打开浮层，比如工具栏里的命令，此时可以不写触发器。Vue、React 用 `anchor` prop，Web Components 用 `anchor` property（不是 attribute）。

  - 展开期间这颗按钮带 `aria-haspopup="dialog"`、`aria-expanded="true"` 与指向浮层的 `aria-controls`，收起或换锚点时还原成原先的值。
  - 点它算浮层内的交互，不会先被当成层外点击关掉，开合交给打开它的那条命令。
  - 展开中换锚点，浮层跟着挪过去。
  - 触发器不再是必需部件；既没有 `anchor` 也没有触发器时，展开那一刻报 `overlay.missing-anchor` 诊断。
  - 写了 `anchor`（哪怕暂时是 `null`，比如回调 ref 的第一帧）时，浮层落点的视觉环境改从 positioner 所在的位置取，不再找触发器。

- 408b9d8: 单选组改用标准结构：新增 `radioGroupStructure` 与 `RadioGroupStructureOptions`，铺标题、segmented 形态的滑块与 collection 的条目，每个条目带表单影子、圆圈、图标、文字与说明。Web Components 的 `<xh-radio-group>` 新增 `label` 属性，不写部件或只写 `root` 时生成整套节点，标题与条目文字可用 `slot="label"`、`slot="item:<值>"` 接管；Vue / React 不写默认插槽 / 不给 children 时照同一个结构函数铺，DOM 与原来一致。
- 723fab6: 评分（Rating）新增 `invalid`：星星带（role=radiogroup）写 `aria-invalid`，root、星星带、每颗星与分值文本写 `data-invalid`。放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `invalid` 属性。

  皮肤：校验失败时没点亮的那部分星形换成无效色（新增覆盖槽 `--xh-rating-item-fg-invalid`，缺省 `--xh-border-invalid`），点亮的部分仍取语气色；强制色下照旧是 GrayText。

- ac50734: 评分（Rating）的星在留空或只放了图标时也有可及名了。此前没给 `translations.item` 就不写名字，留空的星与只放了对读屏隐藏的图标的星都没有名字，读屏只念出「单选按钮」，axe 报 aria-toggle-field-name。

  - 星里没有作者内容时写 `aria-label`：取 `translations.item(分值, 总档数)`；实例没给时取当前语言包的说法，英文缺省为「3 of 5 stars」。十份语言包都补上了 `rating.item`。
  - 星里放了能提供名字的内容，或作者直接在星上写了 `aria-label` / `aria-labelledby` 时，照旧以作者的为名，不写缺省名，作者传了 `translations.item` 也不写。
  - 新增导出 `hasNamingContent(element)`：判断一个节点的后代能不能提供名字或描述。非空文字与带非空 `aria-label` / `aria-labelledby` / `alt` / `title` 的后代算；带 `aria-hidden="true"` 或 `hidden` 的子树整棵不算；节点自身的属性不参与。`RatingItemProps` 新增可选的 `authored`，由适配器按它的判断传入。
  - Web Components 在每次同步时判断星里的内容，星节点自己身上的名字按首次同步时作者写的认；Vue 在挂载与更新后判断，React 在布局副作用里判断，服务端直出的首帧按没有作者内容写缺省名，挂载后再按实际内容更正。

  字段（Field）的说明部件改用同一判断决定进不进控件的描述链：此前只看有没有文字，说明里只放了对读屏隐藏的内容时仍被引用（读出来是空的），只放了带 `alt` 的图片时反而不被引用。Web Components 的说明部件里这几个属性变化时也会重新接线。

- 748f1ce: 评分改用标准结构：新增 `ratingStructure` 与 `RatingStructureOptions`，次序是标题、星星带（每档一颗星）、表单影子（给了 `name` 才铺）。Vue / React 不写默认插槽时照它铺；Web Components 的 `<xh-rating>` 不写部件或只写 `root` 时生成整套节点，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。
- b8b3dda: Scrollbar 不再随 Fieldset 的整组禁用（或全局配置里的 `disabled`）一起禁用，`disabled` 只认写在它自己身上的值。组内的滚动区照常可以滚动、拖动；Select、FormatInput 这类控件的列表里内嵌的滚动条也不再被压成禁用。headless 新增 `DISABLED_IS_NOT_SCOPED`，登记不吃作用域禁用的组件，与 `SIZE_IS_NOT_AXIS` 同一形式。
- 80fe575: 选择器（Select）新增整表取数失败的状态，与级联选择、树选择分支级的取数失败同一套命名和行为：

  - `error`：为真时浮层里露出 `error` 部件（role=alert，没写内容时显示 `translations.loadError`）与 `retry-trigger` 重试钮（没写内容时显示 `translations.retry`），空态占位让位；`loading` 同时为真时在途占位优先。
  - 重试：点 `retry-trigger`，或浮层里没有高亮条目时按 Enter / Space，派发重试。Vue 为 `retry` 事件，React 为 `onRetry`，Web Components 为 `retry` 事件与 `error` 属性。重试钮不占 Tab 位，与浮层底部操作区一样。
  - 新部件：Vue / React 的 `XhSelectError`、`XhSelectRetryTrigger`，Web Components 的 `error`、`retry-trigger` 角色节点；两者与空态、在途占位一样不进标准结构，由作者手写结构时摆放。
  - 新增读屏文案 `loadError`、`retry`（十种语言）与覆盖槽 `--xh-select-error-*`。

- 0b8b039: 选择器改用标准结构：新增 `selectStructure` 与 `SelectStructureOptions`，Vue 不写默认插槽、React 不给 children 时照它铺出缺省树，不再要求先给 `collection`（没给时铺出空列表）；Web Components 的 `<xh-select>` 不写部件或只写 `root` 时按它生成整套节点，新增 `label`（标题文字）与 `clearable`（盒里带清空按钮）两个属性，标题、条目文字与行首行尾可以用 `slot="label"`、`slot="item:<值>"`、`slot="item-prefix:<值>"`、`slot="item-suffix:<值>"` 接管。标准结构新增 `StructureSlotted`（作者有没有给某个插槽写内容），`StructureTag` 增加 `select`。经 Portal 搬走的生成节点留在落点，`reconcile` 不再把它拉回原处。
- 6787c48: 下拉的标准结构补上浮层里的空态、在途、取数失败的提示与重试钮：铺在列表之后，露哪一种按 `loading`、`error` 与条数收放，文字取 `translations`。语言包新增 `empty`（暂无数据）与 `loading`（加载中）。新增 `empty` 给空态文字（Web Components 是同名属性，React 给节点时整块接管），Vue 的 `empty` 插槽与 Web Components 的 `slot="empty"` 接管空态。手写的空态与在途占位留空时也填 `translations` 里的文字，与取数失败的提示、重试钮一致。
- ecb4621: 分隔线改用标准结构：新增 `separatorStructure` 与 `SeparatorStructureOptions`，给了分节文字时排成线、文字、线三段，没给时 `root` 自己就是那条线。Vue / React 的 `XhSeparator` 照它渲，DOM 不变；Web Components 的 `<xh-separator>` 不写部件或只写 `root` 时按它生成，宿主直接子节点写 `slot="content"` 即生成三段并把该节点搬进中间。
- 06461ff: 签名板改用标准结构：新增 `signaturePadStructure` 与 `SignaturePadStructureOptions`，次序是标题、画布（基准线与笔迹）、清空按钮、状态，给了 `name` 再带表单影子；清空按钮的字与状态句取 translations，撤销与重做按钮不在其中。Vue / React 不写默认插槽时照它铺；Web Components 的 `<xh-signature-pad>` 不写部件或只写 `root` 时生成整套节点，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。`SignaturePadApi` 新增 `translations`（合上覆盖后的文案）。标准结构的标签新增 SVG 图元 `svg`、`line`、`path`，Web Components 按 SVG 命名空间生成，作者手写的 SVG 部件也算作者写了结构。
- 0c12e4f: 滑块（Slider）新增 `required`。放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `required` 属性。

  - 根与标题带 `data-required`，标题据此画星号。
  - 拇指是 role=slider，不收 `aria-required`；滑块恒有值，表单影子不带原生 `required`。

- 5d8cfa6: 滑块改用标准结构：新增 `sliderStructure` 与 `SliderStructureOptions`，次序是标题、控制区；控制区里依次是轨道与已选区间、刻度（给了 `marks` 才铺）、每个值一个拇指（给了 `name` 再带表单影子）。Vue / React 不写默认插槽时照它铺；Web Components 的 `<xh-slider>` 不写部件或只写 `root` 时生成整套节点，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。
- 97c34d6: 分栏（Splitter）的分隔条支持双击折叠：双击把它一侧可折叠的面板折到 `collapsedSize`（缺省 0），再双击回到折叠前的尺寸，Vue、React 与 Web Components 同时可用。键盘上照 WAI-ARIA 窗口分隔条的做法用 Enter，与双击是同一件事。

  两侧怎么挑：两侧有折叠着的先展开它，否则折叠前一块，前一块不可折叠时折叠后一块；两侧都不可折叠时双击与 Enter 都不接。此前 Enter 只管分隔条前面那块，前一块不可折叠、后一块可折叠时（比如三栏布局右侧可收起的面板）按 Enter 没有反应，现在管到后一块。

- c17804a: 组合节点 `structureInstance` 的属性改为按组件名取那个组件的 headless props 加上它的结构选项：标题 `label`、清空钮 `clearable`、空态文字 `empty`、就地编辑 `editable` 等可以直接写进组合节点。组件自己推导的选项（插槽 `slotted`、开关的表单影子 `hiddenInput`）不经组合节点传。
- 9d16dd0: `StructureNode` 定稿：新增 `component`（委派给内嵌组件的部件）与 `slot`（内容归作者的部件，类型 `StructureSlot`），`tag` 放宽为 `StructureTag`（div、span、button、label、input、textarea、p、ul、li、fieldset、legend），并按组件结构会产出的部件名带类型参数；`attrs` 只放作者会写的身份属性。新增组合节点 `StructureInstanceNode`（结构里生成另一个库内组件的实例，带它的 props 与 `onXxx` 回调）与 `StructureChild`、`isStructureInstance`，以及按组件名收窄 props 的 `structureInstance(key, instance, props)` 与 `StructureInstanceProps`。新增 `StructureTakeoverPosition`（trailing / portal）与热力图的 `HEATMAP_STRUCTURE_TAKEOVER`。
- 08bcd24: 标准结构新增出口节点 `StructureOutletNode`（`{ key, outlet: true, slot }`，配 `isStructureOutlet`）：作者给的内容原样放在这个位置，外面不包部件节点。Web Components 把宿主直接子节点里写了对应 `slot` 的那个节点本身挪到出口处，已在位时不再挪动、焦点不丢；Vue / React 在出口处渲作者内容。供作者内容本身就是完整一块（如放进字段的库内控件）的组件结构使用。
- 7ed2d44: 开关改用标准结构：新增 `switchStructure` 与 `SwitchStructureOptions`，按钮里一个滑块，给了 `name` 再带一份表单影子。Vue / React 的 `XhSwitch` 照它渲按钮里面这一段，渲出的 DOM 不变；Web Components 的 `<xh-switch>` 不写部件时生成一颗原生按钮当 `root` 连同里面的部件，只写 `root` 时生成在它里面。带文字时 label 包在按钮外面，Web Components 仍要手写 label、root 与 text。
- 575f1d2: 表格（Table）不放 caption 时，根（`role=grid` / `treegrid`）不再恒写指向 caption 的 `aria-labelledby`：此前这条引用落空，作者写在根上的 `aria-label` 被它压住，axe 报 aria-valid-attr-value。现在 caption 在场时根引用它，不在场时沿用作者写在根上的 `aria-label` / `aria-labelledby`；Web Components 里写在 `<xh-table>` 宿主上的命名会转到根上，宿主上的命名改了、caption 后补进来时跟着变。headless 新增 `captioned`，与 `labelled` 同一套在场登记：Vue 的 caption 部件在 setup 里同步登记，React 在 effect 里登记，Web Components 按作者写没写 caption 角色节点判断。
- 9478019: 表格（Table）新增单元格级导航 `navigation="cell"`（Web Components 写 `navigation` 属性），照 WAI-ARIA treegrid 的键盘，缺省 `row` 仍是行级焦点。

  - 焦点在行上：左右键照旧展开 / 收起；已展开或不可展开的行按右键进到首格，已收起的行或叶子行按左键回到父行；Ctrl + Home / End 到首末行。
  - 焦点在格子上：左右键在格子之间走，首格再按左键回到行；上下键在可见数据行之间走同一列，禁用行跳过；Home / End 到本行首末格，Ctrl + Home / End 到本列首末行。
  - Enter 或 F2 进到格内第一个可聚焦的控件，之后按键都归控件；Esc 或 F2 退回格子，控件自己用掉了 Esc 的不退。格内没有控件时 Enter 触发行主操作 `onAction`，`column` 报这一格的列 id。
  - 整张表只有一个 Tab 位，落在锚点所在的行或格子上；格子落焦画一圈内收的聚焦环。表体格子里的控件平时退出 Tab 序列（表格替它们写 `tabindex="-1"`，记下原值），进到哪一格的控件里才放开那一格，后来插入的控件同样管到；编辑中 Tab / Shift + Tab 只在这一格的控件之间回绕。选中（Space）、Alt + 方向键换位与改层级、拖动照常可用，换位之后焦点仍在原来那一格。

  同时修复：键盘换位（Alt + 上下键、Alt + 左右键）之后，宿主写回时若挪动了持有焦点的行节点（Web Components 下把行节点按新次序排回表体就是这样），焦点掉回页面，连着再按一次就没有反应；现在焦点回到搬走的那一行，行级导航下同样如此。

- 6f30ab0: 表格（Table）新增 `footerCellSpan`：表尾的单元格合并，与 `cellSpan` 同一种写法，逐格询问第几行表尾（`level`）的哪一格，返回 `rowSpan` / `colSpan`。

  - 起点格报 `aria-colspan` / `aria-rowspan`，宽度按跨过的列相加，纵跨时铺满几行表尾。与起点同一行、被横向跨过的格子不渲染；下面的表尾行里被纵向跨过的，留一格对读屏隐藏的占位。纵向只在表尾行之间，不跨进表体。
  - 交叉表、分组报表的总计标题格因此能横跨各层行表头列，不再留下空的行表头。
  - headless 的 `getCellProps` 新增 `footer`（表尾格子所在的第几行表尾），新增类型 `TableFooterCellSpanDetails`。Vue / React 的 `XhTableCell` 与 Web Components 的表尾 cell 按所在表尾行的 `level` 自动带上，作者照常逐格渲染。
  - Web Components 的 `footerCellSpan` 只作为 property 设置。

- d85a636: 表格（Table）新增行主操作 `onAction`（事件名 `action`，Vue `@action`，React `onAction`）：指针主键点在数据行上时报 `{ value, column }`，`value` 是行 id、`column` 是点中那一格的列 id（纵向合并格算它的起点行）；焦点停在行上按 Enter 时 `column` 为 null。表格卡片据此可以下钻，或作为联动源。

  点在行内的交互控件与表格自己的把手上、行拖动松手的那一次点击、禁用行、详情行、表头与脚注都不触发；选中、展开与 Space 的语义不变。新增类型 `TableActionDetails`。

- 88b4d30: 表格（Table）列定义的 `rowHeader` 除了布尔值，还可以给函数 `(row, rowIndex) => boolean`，按行决定这一格是不是行表头。

  - 表体里这一列的格子逐行询问，`rowIndex` 是这一行在可见数据行里的序号（0 起算，与 `cellSpan` 的相同），返回 true 才报 `role="rowheader"`，否则照旧是 `gridcell`。
  - 分组报表这类表格因此能只让组头行与小计行的分组格报行表头，明细行里空着的分组格不再是空的行表头。
  - 表尾格子没有行定义，函数不调用，按行表头处理。写布尔值时行为不变。

- e5abcd2: 表格（Table）的列定义新增 `rowHeader`：表体与脚注里这一列的格子写 `role="rowheader"`，读屏报某一格时连着念出它所在行的表头。交叉表的行维度列、分组标签与合计行的标题格据此有了正确的表头语义；列头仍是 `columnheader`，外观不变。
- b3a2af3: 表格（Table）新增 `tree`（Web Components 写 `tree` 属性）：声明这是一棵树，不必等某一行带上 `parentId`。开着时根节点总报 `treegrid`、每行写 `aria-level`，Alt + 左右键改层级始终归表格，任何一行都能接受「放进去」（仍经 `allowRowDrop` 把关），叶子行不写 `aria-expanded`。不开时照旧按行有没有 `parentId` 推断：一行都没有就是平表，根节点报 `grid`，Alt + 左右键放行给页面，只有可展开或已有子行的行接受「放进去」。
- cf7c9a1: 标签页改用标准结构：新增 `tabsStructure` 与 `TabsStructureOptions`，标签带里每条一个标签，`closable` 时标签后面紧跟它的关闭钮，再是每条一块面板；没有条目时什么都不铺。Vue / React 不写默认插槽时照它铺；Web Components 的 `<xh-tabs>` 不写部件时连 `root` 生成整套节点，只写 `root` 时生成在它里面，某一块面板的内容用 `slot="panel:<值>"` 接管，要按 `lazy-mount` / `unmount-on-exit` 挂卸时写成 `<template slot="panel:<值>">`。
- d36d4a6: 标签组新增 `invalid` 与 `required`（Web Components 属性 `invalid`、`required`），也从外层表单字段、表单字段组继承这两轴：`invalid` 时标签列表报 `aria-invalid`，根与列表带 `data-invalid`；`required` 在根与列表上带 `data-required`（`grid` 角色不收 `aria-required`）。直接放进表单字段时接上字段：字段的标题并进标签列表（`list`，`role="grid"`）的名字，说明与错误文案进描述链；点字段标题，焦点落到当前标签。此前标签组放进字段时只念缺省的「标签」，念不到字段的标题与说明。
- 5cc5113: 标签组改用标准结构：新增 `tagGroupStructure` 与 `TagGroupStructureOptions`，次序是标题、标签列表，`collection` 的每条数据一枚标签（接成 tag 的 root），格子里依次是文字、选中标记与移除按钮。Vue / React 不写默认插槽时照它铺，没给 `collection` 时也铺出标题与空列表（原来什么都不渲）；Web Components 的 `<xh-tag-group>` 新增 `label` 属性，不写部件或只写 `root` 时生成整套节点，移除标签由宿主改 `collection`，标题与标签文字可用 `slot="label"`、`slot="item:<值>"` 接管。
- 11a9361: 标签输入框改用标准结构：新增 `tagsInputStructure` 与 `TagsInputStructureOptions`。三端新增 `label`（标题文字；Vue 另有 `label` 插槽，React 可传任意节点）与标签文本的接管方式（Vue 的 `item` 插槽、React 的 `renderItem`、Web Components 的 `slot="item:<值>"`）。Vue 不写默认插槽、React 不给 children 时照结构铺出标题、盒里按当前值铺的标签（开了 `editable` 带编辑框）与输入框、清空按钮、计数（开了 `showCount`）与表单影子，原先这种写法什么都不渲；Web Components 的 `<xh-tags-input>` 不写部件或只写 `root` 时按它生成，标签随值增删。
- 45d9408: 文本框新增 `multiline`：不写结构时标准结构的输入框铺成 `textarea`（多行，接入自动高度），多行文本不必再手写部件。结构选项同名，组合节点里也能写。手写部件时仍由输入部件的 `as` 决定。
- bc1363d: 文本框改用标准结构：新增 `textFieldStructure` 与 `TextFieldStructureOptions`。三端新增 `label`（标题文字；Vue 另有 `label` 插槽，React 可传任意节点）。Vue 不写默认插槽、React 不给 children 时照结构铺出标题、盒里的单行输入框与清空按钮（开了 `clearable`）、字数（开了 `showCount`），原先这种写法什么都不渲；Web Components 的 `<xh-text-field>` 不写部件或只写 `root` 时按它生成，标题可以用 `slot="label"` 接管。前后缀与多行宿主照旧手写部件。
- 8a8a943: 时间选择器（TimePicker）新增 `placeholder`，整条占位，与日期选择器（DatePicker）的字符串占位同义。Web Components 为 `placeholder` 属性。

  - 单选：一段都没填、焦点也不在段上时，输入行显示这句文字，段位与分隔符淡出；焦点进到段上即换回段位。段组带 `data-placeholder-text` 与 `data-placeholder-shown`。
  - 多选：没有选中值时标签行显示这句文字，同一对状态属性落在 tag-list 上。
  - 文字由皮肤以生成内容画出，新增覆盖槽 `--xh-time-picker-placeholder-fg`（缺省 `--xh-fg-subtle`）；强制色下取系统弱色。

- 0402a26: 时间选择器改用标准结构：新增 `timePickerStructure` 与 `TimePickerStructureOptions`，次序是标题（原生 `label`）、盒（单选是段组，时、分、秒之间是冒号、挨着上下午段的是空格；多选是带删除钮的标签行；后面是清空钮与触发钮）、表单影子、浮层（快捷选项列、按精度与小时制铺的各列，多选时再加底栏的添加钮）；标签部件按 `component` 委派给标签。Vue 不写默认插槽、React 不给 children 时照它铺，原先这种写法只渲出空的根；Web Components 的 `<xh-time-picker>` 不写部件或只写 `root` 时生成整套节点，精度、小时制与选中变化时随之重铺，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。headless 另增 `TimePickerTranslations.confirmTrigger`（多选添加钮的文字，十种语言包都已补上）与 `TimePickerApi.translations`（解析后的文案）。
- 839c920: 时间区间选择器（TimeRangePicker）新增 `startPlaceholder` / `endPlaceholder`，与日期区间选择器（DateRangePicker）同名同义：起点、终点两组段位各自一句整条占位。Web Components 为 `start-placeholder` / `end-placeholder` 属性。

  - 这一端一段都没填、焦点也不在这一端的段上时，那一组段位显示这句文字，段位与分隔符淡出；焦点进到这一端的段上即换回段位，另一端不受影响。段组带 `data-placeholder-text` 与 `data-placeholder-shown`。
  - 文字由皮肤以生成内容画出，新增覆盖槽 `--xh-time-range-picker-placeholder-fg`（缺省 `--xh-fg-subtle`）；强制色下取系统弱色。

- aa22aa5: 时间范围选择器改用标准结构：新增 `timeRangePickerStructure` 与 `TimeRangePickerStructureOptions`，次序是标题（原生 `label`）、盒（起止两组段位、分隔符、清空钮与触发钮）、起止两份表单影子、浮层（快捷选项列与起止两组时间列，各带小标题）。Vue 不写默认插槽、React 不给 children 时照它铺，原先这种写法只渲出空的根；Web Components 的 `<xh-time-range-picker>` 不写部件或只写 `root` 时生成整套节点，精度、小时制与选中变化时随之重铺，标题可用 `slot="label"` 接管。三端新增 `label`：Vue 是标题文字与 `label` 插槽，React 可传任意节点，Web Components 是 `label` 属性，只在不写结构时使用。headless 另增 `TimeRangePickerApi.translations`（解析后的文案），以及时间选择器的 `timeSegmentGroupChildren`（段组里按段序铺段与分隔符，时间选择器与起止两组共用）。
- 2aeca01: 分段开关组（ToggleGroup）新增 `readOnly`、`invalid`、`required`，放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `read-only`、`invalid`、`required` 属性。

  - 单选（role=radiogroup）写 `aria-readonly`、`aria-invalid`、`aria-required`，缺省显式写 false；多选是 role=group，不收这三条，只写 `data-readonly`、`data-invalid`、`data-required`。
  - 只读：条目仍可聚焦、方向键照常走，点击与 Space / Enter 不改选中，也不进按压面；程序化写值不受影响。
  - 表单影子从 `type="hidden"` 改为视觉隐藏的文本输入：hidden 不参与约束校验，原生 `required` 拦不住空值提交；没选时值为空串。
  - 皮肤：只读的段悬停与按下停在静息面、光标为默认；校验失败时整组外沿画一圈无效色的线（新增覆盖槽 `--xh-toggle-group-border-invalid`，缺省 `--xh-border-invalid`），强制色下为 ButtonText。

- d3c25bf: 切换按钮组改用标准结构：新增 `toggleGroupStructure` 与 `ToggleGroupStructureOptions`。Vue 不写默认插槽、React 不给 children 时照它铺出缺省树，每一条一个按钮，末尾一份表单影子（给了 `name` 才参与提交），不再要求先给 `collection`；Web Components 的 `<xh-toggle-group>` 不写部件或只写 `root` 时按它生成，某一条的内容可以用 `slot="item:<值>"` 接管。
- ff4237b: 工具栏（Toolbar）的条目可以声明只放图标：按方钮画，宽等于高，三种尺寸都一样，与「更多」钮同一个方盒。

  - Vue / React：`XhToolbarItem` 新增 `iconOnly`；Web Components 在条目上写 `data-icon-only`，运行期增删同样生效。条目随之写 `data-icon-only`，名字仍要用 `aria-label` 给。
  - 皮肤：只放图标的条目接 Action Control 的 icon 档，工具栏的公开内距槽 `--xh-toolbar-item-px` 不再把它撑宽。竖排时一列条目照旧一样宽：只放图标的条目随列宽拉伸、最窄是方盒，列宽随内容时整列只放图标就是一列方钮。图标加文字、只有文字的条目照旧。
  - 文档：工具栏「用法」「收进更多菜单」两个示例的条目声明只放图标。

- fea11a1: **新增** 提示的委托模式 `delegate`：值是 CSS 选择器，一个提示管一整个容器。trigger 此时是容器，容器里命中选择器的元素悬停或键盘聚焦时打开提示并作锚点，挪到另一个锚点时直接换过去、不再等延时；指针移出容器、焦点离开容器或按 Esc 时收起。文字取锚点的 `data-xh-tooltip`，没写时取锚点的可及名；快捷键取锚点的 `aria-keyshortcuts`，按 `platform` 写成当前平台的样子。content 里多两个部件 `text` 与 `shortcut`，Vue / React 新增 `XhTooltipText`、`XhTooltipShortcut`。提示文字与锚点的名字不同时，锚点的 `aria-describedby` 才引用 `text`。

  **新增** 提示的 `translations`，目前一项 `keyLabel`：委托模式下快捷键里一枚键显示的字，十种内建语言包与 Kbd 用同一张键帽表。

- 1ac7d41: 引导新增 `boundary`，把引导限在一块区域里，写法同步骤的 `target`（选择器、元素或返回元素的函数；Web Components 的同名属性只收选择器）。遮罩只盖这块区域，高亮框连同暗幕裁在区域里，居中步摆在区域中间，气泡以区域为界避让。区域外照常可读可点，焦点不困在气泡里，对话框也不标 `aria-modal`。引导途中，区域里新开的层（如抽屉）排在引导之下，Esc 仍先收起引导。不给或取不到时照旧是整个视口。

  配套的两处底层能力：

  - 定位引擎的选项加 `boundary`：可用区域再与这块区域的矩形取交集，翻面、避让与可用空间都以交集为界。
  - 层栈的层加 `covers`：之后在这块区域里新开、又不开在本层内容里的层，排在本层之下。

- 812ad3c: 穿梭框（Transfer）新增 `required`：至少移过去一项。放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `required` 属性。

  - 已选一侧（target）的列表报告 `aria-required`，缺省显式 `false`；待选一侧不写。根带 `data-required`。
  - 表单影子一个值一份，没有值时一份都没有。必填且没有值时补一份空值的占位影子：视觉隐藏的文本输入，带原生 `required`，拦下空表单的提交。`getHiddenInputProps` 的 `value` 因此改为可选，不给即取这份占位。

- e1c1861: 穿梭框改用标准结构：新增 `transferStructure`，次序是左侧面板、移到右侧、移回左侧（`oneWay` 时不铺）、右侧面板；每侧依次是头部（标题、计数、全选）、搜索框（`searchable` 时才有）、本侧当前可见的条目（勾选标记、文字与副文本）、空态与在途占位。Vue / React 不写默认插槽时照它铺，表单影子仍由根按值装配；Web Components 的 `<xh-transfer>` 不写部件或只写 `root` 时生成整套节点。`TransferTranslations` 新增 `sourceTitle`、`targetTitle`、`selectAll`、`empty`、`loading`（标准结构里面板标题、全选格、空态与在途的字，十种语言都已补上），`TransferApi` 新增 `translations`。
- 819f195: 树（Tree）的连选锚点跟着从外面换上的选中走：受控时宿主另写了 `selection`、调了 `setSelection`，或挂载时就带着选中，按住 Shift 点击从新选中里多出来的最后一项连起；清空了就没有锚点，Shift 点击退化成点击；宿主照着树提的选中写回、或只去掉了几项时锚点不动。Vue、React 与 Web Components 一样。
- c45f5e2: Tree 新增分支行的说明部件 `branch-description`：`TreeNode.description` 本来就不分叶子与分支，分支行现在也有正式的说明部件，排法与叶子的 `item-description` 相同，带说明的分支行折成两行，说明独占第 2 行，放不下截断；展开箭头排在行首时，说明让出箭头那一格，与分支名同一起点。headless 新增 `getBranchDescriptionProps`，Vue / React 新增 `XhTreeBranchDescription`，Web Components 在 `branch-control` 里写 `data-xh-part="branch-description"`。
- cbe09bf: 树（Tree）的节点数据新增 `draggable`：开着 `nodeDraggable` 时，写 `draggable: false` 的那一个节点拖不起来（指针按住、Alt + 方向键都不搬它，行上不写 `data-draggable`，拖拽把手报禁用），照常能选、能展开，也照样是别的节点的落点；不向下传导给子节点。原先只有 `disabled` 能让节点拖不动，可它连选中与「放进去」也一起关掉了。`TreeNodeMeta` 随之多一个 `draggable` 字段。
- a9d38e0: 树选择（TreeSelect）新增 `required`，放进字段（Field）或表单（Form）时自动继承，实例显式给的值优先；Web Components 为 `required` 属性。

  - 触发钮（role=combobox）写 `aria-required`，缺省显式 false；根与标题写 `data-required`，标题据此画星号。
  - 一个选中值一份表单影子，没选值时没有影子；必填时表单出口补一份空值的占位影子（视觉隐藏的文本输入）带原生 `required`，拦下空表单的提交。`getHiddenInputProps()` 不给 value 即取这份占位。

- 5395ec2: 树选择浮层里的搜索框带上占位文字：新增 `translations.searchPlaceholder`（缺省 `Search options`），十种内建语言包各补一句，作者经 `translations` 覆盖。此前生成结构里的搜索框只有可及名、框里是空的。
- 779e13f: 树选择改用标准结构：新增 `treeSelectStructure` 与 `TreeSelectStructureOptions`，次序是标题、盒（触发器与可选的清空钮）、浮层里的树（可选的搜索框在前），多选时触发器里铺标签行。Vue / React 不写默认插槽时照它铺，不再要求先给 `collection`；Web Components 的 `<xh-tree-select>` 不写部件时连 `root` 生成整套节点，只写 `root` 时生成在它里面，标题可用 `slot="label"` 接管，并新增 `label` 与 `clearable` 两个属性，与 Vue / React 对齐。
- c1b1ede: 虚拟滚动（Virtualizer）的 `scrollContainer` 新增 `ancestor`：滚视口最近的、在主轴上可滚动的祖先，找不到时随整页滚。视口与根写 `data-scroll-container="ancestor"`，视口不滚动、不占 Tab 位，列表在祖先里的起点每次滚动现量。`collectionVirtualizer` 多报一个 `scrollContainer`。

  表格（Table）的虚拟滚动改用这一写法：Virtualizer 写 `scrollContainer="ancestor"`，表格根节点保留皮肤给的限高与滚动，表体里的视口不定高。

  - 吸顶表头、冻结列、横向溢出与行在同一个滚动面里：列宽之和超过容器时表头与行同列对齐，冻结列在表头与表体都留在行首。
  - 视口不再带 tabindex，表体的 rowgroup 直接拥有行，axe 不再报 aria-required-children。
  - 表格行不窄于自己那排格子（`min-inline-size: max-content`），装在虚拟条目里时照样和表头一样宽；Virtualizer 的根在 window 与 ancestor 形态下不再裁切，列表里吸附的格子钉得住。
  - 表体里的视口自己滚时，开发模式下提醒一次。原来的写法仍可用于普通长列表。

- 8895c58: 虚拟滚动（Virtualizer）新增 `estimateFromMeasured`（Web Components 属性 `estimate-from-measured`）：没量过的条目按已量条目的实测平均（取整）估算，条目开 `measure` 把真实尺寸回传即可，不必再写死 `estimateSize`。

  - 行高由皮肤决定、随尺寸、密度与皮肤变化的列表（表格行）用它：写死的估算与实际行高对不上时，跳到远处会被校正回去（设到 3000、读回来是 3224）；打开后读回的偏差在一行以内。
  - 已量条目的尺寸变了（换密度、换皮肤、视口变宽换行）时，窗口外的旧实测作废，一并按新的平均估算；估算变动时视口里第一条停在原处。
  - 打开后 `estimateSize` 只管一条都还没量到的时候；没给时先按视口长度估，首屏只排出头几条，量到之后按实测铺满。`measure()` 丢掉实测后沿用上一份平均。
  - 文档：表格的「只渲染窗口内的行」示例改用它，行不再写死高度，也去掉了自己补的行间线（表格皮肤已经画）。

- e0fcddc: `@xihan-ui/headless` 公开纯函数 `planWatermark(options)`：不经状态机、不碰 DOM，按文字、图片与几何算出一块平铺图样（SVG data URI 与尺寸，单位像素）。输入 `WatermarkPatternOptions` 在组件 props 之外支持分轴间距 `gapX` / `gapY` 与填色 `color`，缺省填纯黑供组件当遮罩用；图片只收内联图片，地址形式的图片须先取回。新增类型 `WatermarkPattern`、`WatermarkPatternOptions`。

  Watermark 组件改为调用它，两轴间距都取 `gap`，颜色仍由皮肤的 `--xh-watermark-fg` 提供，图样与此前逐字相同。

### Patch Changes

- e36a636: 图表家族（直角坐标图、饼图、雷达图、漏斗图、桑基图、关系图、层级图）不放 caption、只在根上写 `aria-label` 或 `aria-labelledby` 时，绘图区也有可及名了：此前绘图区恒引用 caption 的 id，没有 caption 时引用落空，读屏念不出图名，axe 报 svg-img-alt。现在 caption 在场时绘图区引用它，不在场时沿用根上的那一条；caption 后补进来或根上的命名改动时跟着变。
- 04576d4: ContextMenu 的触发区里已有作者内容自带的 Tab 位时（可聚焦的画布、列表），触发区不再另占一个：此前触发区恒写 `tabindex="0"`，包着画布的设计器从外面 Tab 进来要先在整块区域上停一下，读屏还把画布里的文字全念一遍。现在菜单键与 Shift+F10 从那个元素冒泡上来照常展开，关闭后焦点回到打开前的持有者；内容里没有 Tab 位时照旧由触发区自己占一个。判据只看 DOM：原生可聚焦或 `tabindex` ≥ 0 的元素算，禁用的、`hidden` 或 `inert` 子树里的与菜单自己的浮层不算；子树里增删节点或改了 `tabindex`、`disabled`、`hidden`、`inert` 等属性时重判。
- 12026b1: 新子入口 `@xihan-ui/core/clipboard`：`writeToClipboard(source, text)` 往系统剪贴板写一段文本，只走 `navigator.clipboard.writeText`，接口缺席、同步抛错都翻成 promise 拒绝。`source` 给 window，或给能取出 window 的对象（`ClipboardWindowSource`，状态机的 scope 就是），设计器零件这类不在状态机里的代码也能直接用。`@xihan-ui/headless` 的 `writeToClipboard` 改为转出这一份，原来的写法照用。
- 0597fe4: `@xihan-ui/core/color` 新增不取整的浮点层：`colorSrgbToLinear`、`colorLinearToSrgb`、`colorLinearRgbToOklch`、`colorOklchToLinearRgb` 在 sRGB 编码、线性光与 OKLCH 之间换算，不取整到 8 位、不截断；`colorParseOklch` 把颜色串解析成 OKLCH，写法与越界规则同 `colorParse`，解析不了返回 `null`；`colorInSrgbGamut` 与 `colorClampChroma` 固定明度与色相、只收彩度，把颜色收进 sRGB 色域；`colorFormatOklch` 写出收过彩度的 `oklch()` 串。8 位那一层（`colorParse`、`colorRgbaToOklch`、`colorOklchToRgba` 等）改为建在浮点层上，结果不变，超出色域照旧按通道裁剪。

  `colorParse` 与 `colorParseOklch` 按 CSS Color 4 的语法认写法：rgb、hsl 的旧式写法分隔符全是逗号，rgb 三路同为数或同为百分数，hsl 的饱和度与明度写百分数；新式写法分量之间用空白、透明度写在 `/` 后面，数与百分数可混用，分量可写 `none`；oklch、oklab、color() 只有新式写法；色相写数或 `deg`、`grad`、`rad`、`turn`；十六进制要带 `#`。浏览器不认的写法返回 `null`，此前 `colorParse` 认下的分隔符混写（`rgb(1, 2 3)`）、逗号写法里数与百分数混用（`rgb(50%, 0, 0)`）、不带 `#` 的十六进制、色相写百分数、分量带别的单位与 `0x` 写法都不再认；取色器、颜色字段与颜色滑块收到这类写法照旧当作解析不出，保留草稿。颜色字段（`colorFieldNormalize`）的输入框仍认不带 `#` 的十六进制（`f00`、`ff0000`）。

  `@xihan-ui/tokens` 的颜色换算改用 core 这一份，删掉自带的那套，根入口与 `./runtime` 不再导出下表左列的名字：

  | 4.x（`@xihan-ui/tokens`） | 5.0（`@xihan-ui/core/color`） |
  | ------------------------- | ----------------------------- |
  | `srgbToLinear`            | `colorSrgbToLinear`           |
  | `linearToSrgb`            | `colorLinearToSrgb`           |
  | `linearRgbToOklch`        | `colorLinearRgbToOklch`       |
  | `oklchToLinearRgb`        | `colorOklchToLinearRgb`       |
  | `parseColorToOklch`       | `colorParseOklch`             |
  | `inSrgbGamut`             | `colorInSrgbGamut`            |
  | `clampChroma`             | `colorClampChroma`            |
  | `formatOklch`             | `colorFormatOklch`            |
  | `Oklch`（类型）           | `ColorOklch`（字段相同）      |

  随之变化的行为：

  - `colorParseOklch` 解析不了时返回 `null`，原 `parseColorToOklch` 是抛错。
  - 分量越界的写法（如 `oklch(120% 0.1 30)`、`rgb(300 0 0)`、透明度小于 0 或大于 1）不再夹回范围：`colorParseOklch` 返回 `null`，令牌里其余颜色函数（`contrastRatio`、`relativeLuminance`、`mixColors`、`deriveBrandScale` 等）抛错。
  - 无彩色（白、灰、黑）的色相取 0，不再是一个无意义的角度：白色写出 `oklch(1 0 0)`，原先是 `oklch(1 0 89.88)`，颜色本身不变。`colorLinearRgbToOklch` 的明度夹进 0–1，并多一个可选参数 `hueHint`。
  - 写法按 CSS Color 4 校验（见上文），多认 `oklab()`、`color(srgb …)` / `color(srgb-linear …)`、新式写法里的 `none` 与新式 hsl 里写数的饱和度、明度；浏览器不认的写法照旧抛错。

  迁移：把上表左列的导入改成从 `@xihan-ui/core/color` 引入右列；用到 `parseColorToOklch` 抛错的，改为判断 `colorParseOklch` 的返回值是否为 `null`。令牌的合成、亮度、对比度、择色、混色与深浅函数（`compositeColors`、`relativeLuminance`、`contrastRatio`、`meetsContrast`、`pickOnColor`、`pickAwayColor`、`mixColors`、`lighten`、`darken`、`withAlpha`、`CONTRAST_MIN`、`ON_COLOR_CROSSOVER`）照旧从 `@xihan-ui/tokens` 引入。

- 26c5a1f: Core 新增页面级的礼貌播报器 `announce(message, { document? })`：整页一个视觉隐藏的 `role="status"` 播报区，第一次播报时挂到 `body` 末尾；每次先清空、隔一拍再写，同一句话连播两次也会再读，写下约 7 秒后清空；挂在 `body` 下，模态浮层打开时照旧可读；页面上装了几份 core 也共用同一个。组件自带的播报（剪贴板、走马灯、审批）不变，不属于某一个组件的页面级播报改用它。视觉隐藏的内联样式 `VISUALLY_HIDDEN_STYLE` 的真源移到 core 并从 core 导出，headless 照旧转出同一个值。
- 89fa2e4: `@xihan-ui/core` 新增子入口 `@xihan-ui/core/url`，提供 `toSafeImageSource(value)`：把一个值收成可以安全当图片地址用的串，放行 http(s)、`blob:`、以 `data:image/` 开头的内联图片与不带协议的相对地址，其余协议（如 `javascript:`、非图片的 `data:`）、非字符串与空串返回 `undefined`。判定前按浏览器解析 URL 的规则去掉首尾的控制字符与空格、删去串中的制表与换行，`java\nscript:` 这类写法拼不出被挡的协议。

  `@xihan-ui/headless` 的 Watermark 改用它判定 `image`：串中夹着制表或换行、去掉后是被挡协议的地址，现在同样不印也不去取。

- 511e328: 可以为空的集合不再把条目列为必需部件，空着时 Web Components 不再在开发期报 `wc.missing-part`：

  - 排序（Sortable）：空列表是正当状态，同组的空列表照常接收拖入。
  - 标签组（TagGroup）：标签可以全部移除，移除最后一枚后焦点交给列表。原先还把不在自身解剖里的 `item` 列为必需。
  - 复选组（CheckboxGroup）、单选组（RadioGroup）、切换组（ToggleGroup）：选项可以由 `collection` 异步给出，取回之前与级联清空之后都是空的。

  菜单、分页、步骤条这类空着即不可用的组件，条目照旧是必需部件。

- 62d4ae9: `@xihan-ui/headless` 与三个适配器改为依赖 `@xihan-ui/expression`：装了任意一个适配器就有受限表达式，不必再单独安装。只用表达式、不用组件时仍可单独安装。
- eedd066: 字段数组（FieldArray）表格排布横向放不下、表格本体在框里横向滚动时，表格本体带 `tabindex="0"` 进 Tab 序列：一行都没有、或行里没有能聚焦的控件时，键盘用户也能停在上面用方向键横向滚动，读屏念出表格的名字。放得下时照旧不占 Tab 位。Vue、React 与 Web Components 一样。
- 60799a4: 密码框（PasswordInput）放进字段时，输入框自己的描述链（大写锁定提示）不再顶掉字段的说明与错误文案：两段拼在一起，字段的在前，大写锁定打开时三条都念得到。headless 新增 `withFieldDescription(props, describedBy)`，三端合并字段接线时都经它拼接描述链，重复的 id 只留一份。
- 058ef01: 字段点标题时跳过看不见的接线节点：日期、日期范围、时间、时间范围选择器有值时清空钮顶替日历钮，点标题原先落到那颗藏起的钮上、焦点丢到页面上；现在按文档顺序找第一个落得了焦的接线节点，都落不了焦时交给控件里第一个可 Tab 的节点（日期的第一段）。
- 5e80aea: 上传（FileUpload）放进字段（Field）时接上字段：字段的标签并进投放区（dropzone）的名字链，说明与错误文案进它的描述链；投放区报 `aria-invalid`。隐藏的文件输入也有了名字（与投放区同源，放进字段时连上字段的标签），不再被判为未标注的表单控件。Web Components 的 `xh-file-upload` 声明了字段接线目标。
- a757e52: 气泡确认框（Popconfirm）的 content 只引用作者渲染了的标题与说明，与对话框同一套写法：没写 title 时不写 `aria-labelledby`，名字由作者在 content 上写 `aria-label`；没写 description、或说明读不出一句话时不写 `aria-describedby`。它跑的是弹出层那台机器，在场情况经 `PopoverSchema` 的 `parts` 交给 connect。
- dd04e26: `@xihan-ui/pointer` 新增 `wheelPixels(event, { line?, page? })`：把按行、按页计量的滚轮滚动量折成像素（缺省一行 16、一页 400 像素），返回 `{ x, y }`。

  - `tabs` 的滚轮滚动、关系图与直角坐标图的滚轮缩放改用它，换算值不变。

- 056b7c4: `ReasoningProps` 补上三端早已支持的 `open`、`defaultOpen`、`autoDisclosure`、`disabled` 与 `onOpenChange`（与 tool-call 共用的状态机属性），类型与各适配器的实际接口一致；`disabled` 由此进入全局配置与逐实例等价的一致性检查。
- d616d01: 排序（Sortable）嵌套时，指针按住里层条目或它的手柄不再连外层那一项一起拖起来。项里再放一个排序列表（比如外层排分组、每组里一层命令列表）时，里层把手的按下会冒泡到外层条目，外层也进了待拖状态，激活距离小时两层一起被拖走；现在条目只认离按下处最近的那一项，按在里层条目上的那一下只归里层。键盘拾起本来就只认焦点所在的那一项或手柄，不受影响。
- 9f54c36: 表格的纵向合并格按行的内容盒铺开：`measureTableLayout` 量到的行位，下沿也扣掉画在行尾的分隔线（原来只扣行首的）。行间线画在行的下边框上时（比如作者给虚拟滚动表体的行补了下边框），起点行原来会被合并格一次撑高一条线宽，撑高又触发重量，行越来越高；接了虚拟滚动时起点行滚出窗口、由在场的行接替后，`range-change` 每帧都发、停不下来。现在合并格只铺到最后一行的内容盒下沿，起点行与别的行一样高。
- 484db91: 表格（Table）纵向合并（`cellSpan` 的 `rowSpan`）在只渲了一段行时（接了虚拟滚动，或宿主只渲了一页）的修复：合并区的末几行不在 DOM 里时，合并格原先退成一行高，现在铺到区里最后一条在场的行；起点行滚出窗口时，合并区原先整块空白、读屏也读不到，现在由区里第一条在场的行接替起点，露出内容并报剩下的行数作 `aria-rowspan`，`cellSpanOf` 对它报 `covered: false`。被合并掉的格子请照常写内容。
- 2215544: 表格（Table）树形表换位后的读屏播报说放进了哪一层。原先拖放与 Alt + 方向键都只播「第几位，共几项」，位次是层内的、总数却是全部可见数据行，用 Alt + 左右键改了层级也听不出去了哪儿；现在树形表（声明了 `tree`，或有行带 `parentId`）播「已将某某移入某某，位于第几位，共几位」，位次与总数按新的那一层的兄弟行算，父行的名字经 `translations.item` 取，放到根层时用 `translations.rootLevel`。平表的播报不变。
- 98194f9: 树形表里有子行的行不再写 `aria-controls`：它展开的是子行，没有详情行，原来指向一个不存在的 `expanded-row`，读屏与无障碍检查会报属性值无效。没有子行、标了 `expandable` 的行照旧指向自己的详情行。
- a4483af: 文本框（TextField）的多行自动增高在没有排版的环境里不再抛出未处理的错误：jsdom 一类单测环境里计算样式取不到写入方向、盒模型或行高，或量出的 scrollHeight 为 0 时，安静跳过，不抛错、也不改 textarea 的高度。此前消费方的单测一渲染到多行自动增高的字段就红，只能自己给计算样式和 scrollHeight 补初值。竖排书写模式、百分比上限与非法的行数配置照旧明确失败。
- 5f35441: 工具条的条目写了 `data-tone` 时，收进「更多」菜单后菜单项带同一语气。此前条目在工具条上按语气显示（如破坏性操作标红），收进菜单后就变回普通菜单项。`ToolbarOverflowItem` 新增 `tone`。
- Updated dependencies [7afc700]
- Updated dependencies [12026b1]
- Updated dependencies [0597fe4]
- Updated dependencies [b2d035f]
- Updated dependencies [8e5cb14]
- Updated dependencies [b1cec7e]
- Updated dependencies [a2eff7c]
- Updated dependencies [618b354]
- Updated dependencies [6c6a669]
- Updated dependencies [2f1f032]
- Updated dependencies [88a9bfa]
- Updated dependencies [6c7b077]
- Updated dependencies [b977c24]
- Updated dependencies [e97f80a]
- Updated dependencies [26c5a1f]
- Updated dependencies [bd8c498]
- Updated dependencies [0ad19a5]
- Updated dependencies [ee8a148]
- Updated dependencies [9e56caf]
- Updated dependencies [9553398]
- Updated dependencies [2dd6d2f]
- Updated dependencies [89fa2e4]
- Updated dependencies [e5bef70]
- Updated dependencies [fc568ed]
- Updated dependencies [a4b5d20]
- Updated dependencies [c151baf]
- Updated dependencies [3170011]
- Updated dependencies [d8f7e56]
- Updated dependencies [def27eb]
- Updated dependencies [8e8108e]
- Updated dependencies [2b8f101]
- Updated dependencies [1c1616d]
- Updated dependencies [dd04e26]
- Updated dependencies [85f6ab9]
- Updated dependencies [1ac7d41]
- Updated dependencies [d4f17ae]
- Updated dependencies [545df81]
- Updated dependencies [14807fb]
- Updated dependencies [2a07e44]
- Updated dependencies [7c012a8]
- Updated dependencies [7114660]
- Updated dependencies [543b66f]
- Updated dependencies [8c15a6f]
- Updated dependencies [c833fbd]
  - @xihan-ui/core@5.0.0
  - @xihan-ui/viz@5.0.0
  - @xihan-ui/expression@5.0.0
  - @xihan-ui/pointer@5.0.0
  - @xihan-ui/motion@5.0.0

## 4.2.0

### Minor Changes

- 240a143: JsonViewer 原文档按类别着色，与树档同一套颜色：原文切成新部件 `token`（`data-kind` 为 `key` / `string` / `number` / `boolean` / `null` / `punctuation`），键名、四种标量与标点取树档同一组覆盖槽（`--xh-json-viewer-key-fg`、`-string-fg`、`-number-fg`、`-boolean-fg`、`-null-fg`、`-punctuation-fg`）与语法令牌，键名同字重；相邻标点并成一段，空白按纯文本铺。原文解析不了（不是 JSON，如一段 User-Agent）时整段不着色，不按半截猜出来的类别上色。headless API 新增 `textSegments`（只在原文档切分，树档为空）与 `getTokenProps()`，并导出切段函数 `tokenizeJsonText`；Web Components 元素原文没变时不重铺，框选着的文字不会被无关的重绘冲掉。皮肤涨在六条着色规则上。
- 603001b: JsonViewer 新增内建工具条，按需打开：`tools` 不给即没有工具条（行为与此前一致）；`true` 铺出全部工具；数组只铺列出的几项（`expand` / `wrap` / `copy` / `view`），数组里有未知的工具名直接抛错。工具条是根的第一个孩子（新部件 `toolbar`，`role=group` 带名字），钮按组件定的次序排在条的末端：展开 / 收起全部是一颗切换钮（`expand-trigger`），只在树档出现，还有收着的分支时按下展开全部、已经全部展开时按下收回顶层，名字与字形随这一下要做的事变（`data-state` 为 `open` 即已全部展开），只有根一层分支时禁用；自动换行开关（`wrap-trigger`，`aria-pressed`）只在原文档出现；复制钮（`copy-trigger`）与树 / 原文切换钮（`view-trigger`，名字与字形取要切去的那一档、带 `data-view`）钉在末端、切形态时不挪位置；两颗切换钮名字随动作走，不报 `aria-pressed`。钮是 Action Control icon 档 ghost 面，比视图低一档、最低 sm，换行开关开着时取品牌淡底选中面。复制写入的是原文档那一份，成功后钮换成对钩、前景取成功色并停 3 秒，播报区（新部件 `status`，视觉隐藏的 polite 实时区）念出回执；写入失败回到常态并通知 `onCopyError`。打印时工具条收起。

  新增 `source`（值的原文，如后端下发的 JSON 文本）：提供时原文档与复制钮改用它，能解析成 JSON 就只按两格缩进重排、数字与字符串等字面量一字不改，超出安全整数的 ID 不再因解析失真；headless 另导出重排函数 `formatJsonSource`。

  `view` 改为受控 / 非受控一对：新增 `defaultView` 与 `onViewChange`（Vue `view-change` 与 `v-model:view`，Web Components `view-change` 事件与 `default-view` 属性），只给 `view` 的写法照旧生效。新增原文档自动换行 `wrap` / `defaultWrap` / `onWrapChange`（开启后原文部件投影 `data-wrap`，长行折到下一行）。headless API 新增 `tools`、`wrap`、`copyStatus`、`copied`、`announcement`、`allExpanded`、`setView()`、`setWrap()`、`expandAll()`、`collapseAll()`、`copy()` 与六个部件的 getter，并导出 `JSON_VIEWER_TOOLS` / `resolveJsonViewerTools`；剪贴板写入与停留时长的工具函数挪到共享模块，`writeToClipboard` / `resolveClipboardTimeout` / `CLIPBOARD_TIMEOUT` 的导出名不变。语言包的 json-viewer 桶新增 `toolbar`、`expandAll`、`collapseAll`、`wrap`、`copy`、`copied`、`showText`、`showTree` 八条文案。Vue 的 `useJsonViewer` 新增可选的第三个参数接工具条的三路通知。

  图标集新增 `list-tree`（`ListTreeIcon`，一条根线带两条缩进的子线）。新增字形令牌 `--xh-glyph-mark-copy`、`--xh-glyph-mark-expand-all`、`--xh-glyph-mark-collapse-all`、`--xh-glyph-mark-wrap`、`--xh-glyph-mark-source`、`--xh-glyph-mark-tree`；新增公开槽 `--xh-json-viewer-toolbar-gap` / `-toolbar-mb`、`--xh-json-viewer-tool-icon-size`、`--xh-json-viewer-tool-fg`、`--xh-json-viewer-tool-fg-copied`。

### Patch Changes

- eb7a29b: Table 树形表的父行收起之后能再展开了：此前状态机收到展开请求时只认行定义上的 `expandable`，而展开把手与方向键按「有子行即可展开」放行，没标 `expandable` 的父行于是只收得起、展不开。现在展开判定与摊平同一口径——有子行或标了 `expandable` 的行都可展开，禁用行仍改不动；把手、左右方向键与 `expandRow` / `toggleExpandRow` 一致。
- 111b99c: 文本字段多行 `autoSize` 只剩一层滚动：顶到上限后由 textarea 自己滚，控件外壳只包住它，不再另设 12rem 上限、也不再自己滚。此前 `minRows` / `maxRows` 换算超过 12rem 时（如 15–22 行、24–24 行），外壳被钉在 12rem 并滚动，textarea 也在滚，两条滚动条叠在一起，行数界限也被截掉。现在给了 `maxRows` 时上限就是 `maxRows`；没给时上限取 textarea 的 `max-block-size`，两种情况都不低于 `minRows`。默认皮肤的上限槽随之落到 input 部件上并按它改名为 `--xh-text-field-input-max-h`，旧槽 `--xh-text-field-control-max-h` 留在兜底位，已有的覆盖照常生效。自动高度据此接管 textarea 的 `max-block-size` 内联声明，关闭时与 `block-size`、`overflow-y` 一并归还；没给 `maxRows` 时 `max-block-size` 的计算值须为 `none` 或 px，否则明确失败。
- Updated dependencies [5fcfdbe]
- Updated dependencies [2a0c591]
  - @xihan-ui/viz@4.2.0
  - @xihan-ui/core@4.2.0
  - @xihan-ui/motion@4.2.0
  - @xihan-ui/pointer@4.2.0

## 4.1.0

### Patch Changes

- @xihan-ui/core@4.1.0
- @xihan-ui/motion@4.1.0
- @xihan-ui/pointer@4.1.0
- @xihan-ui/viz@4.1.0

## 4.0.1

### Patch Changes

- 11134bb: Field 的标题指向弹出式触发钮（把字段 id 转交给 Select、DatePicker 等的触发钮）时，点标题只聚焦、不开合，与原生 select 一致。此前浮层展开时点标题收不起来：按下被判在浮层外先收起，标题的原生激活随即又把触发钮点开。纵排字段里标题撑满整列宽，标题文字右侧的空白同样受影响。
  - @xihan-ui/core@4.0.1
  - @xihan-ui/motion@4.0.1
  - @xihan-ui/pointer@4.0.1
  - @xihan-ui/viz@4.0.1

## 4.0.0

### Major Changes

- cda1da2: Accordion 缺省形态由 ghost 改为 outline（一块描边面）；不想要外框时显式写 `variant="ghost"`。标题栏收紧为上下 10px 加一行正文行高（md 41px）、横向 12px，展开项字重 500，指示器 16px、弱一档前景；正文改为淡底、正文色、14px，上下各 8px，展开时与标题栏之间一条分隔线；条与条之间的分隔线改为 border-default 通栏。新增覆盖槽 `--xh-accordion-content-bg`、`--xh-accordion-content-pt`、`--xh-accordion-trigger-font-weight-open`。
- cb92464: Badge 缺省语气由 neutral 改为 danger（未读红点）；在线 / 离线这类状态点请显式写 `tone="success"` / `tone="neutral"`。圆点直径三档改为 4 / 6 / 8px。
- 8cd4faa: CalendarPicker 与 CalendarRangePicker 的格子与标题栏改版：标题栏改为上下 8px、左右 16px 内衬，下沿一道 1px 通栏分隔线（新增覆盖槽 `--xh-<组件>-header-py / -header-px / -header-border`），标题字重 600 → 500；年 / 月钮 24px 高、悬停换浅底而字色不变（退役 `--xh-<组件>-heading-trigger-fg-hover`，新增 `-heading-trigger-bg-hover`）；四颗翻页钮改为 24px 见方的圆（Action Control xs 档）。网格改为上下 12px、左右 16px 内衬（`-grid-py / -grid-px`），标题栏与网格、星期行与首行之间不再留空当；星期行 32px 高、正文字号常规字重；每列不窄于中号控件高（`-cell-min-w`），周期视图与日视图同宽。

  日期格改为 24px 见方的圆，格子上下各 6px 内衬撑出 36px 行距（`-cell-py / -cell-px` 取代 `-cell-gap`），命中区铺满整格，按下只换面不缩放；邻月日字重回到常规（`-cell-font-weight-outside`）。今天改为数字下方一颗 4px 品牌圆点、数字保持正文色（`-today-mark-size / -today-mark-bg` 取代 `-today-bg / -today-border / -today-fg`），强制色下取系统前景、打印改由描边画满。不可用的日子铺整格淡底横条，相邻几天连成一条带（`-cell-bg-disabled / -disabled-inset`），不可用又选中的格退到再深一档的中性面。月 / 季 / 年格铺满格宽（左右各让 4px，`-period-px`）、24px 高、控件圆角，格间不留缝（退役 `-period-py`、`-year-grid-pe`）。

  范围日历的区间轨道改为 32px 高（`--xh-calendar-range-picker-range-inset`，行距上下各收 2px），两端收成半圆帽，跨周折行处是直边（退役 `-range-row-radius`）；月份区间在一行里连成一条；强制色下落定的区间中段在轨道上下沿画实线。

  Headless 的日历格与日期钮带上 `data-view`（当前视图），翻页钮、标题钮与日期格的 `data-xh-action-size` 由 `sm` 改为 `xs`。

- b79a2d7: 日历选择器与日历范围选择器的星期表头缺省改为单字（`weekdayFormat` 缺省 `narrow`，中文「一 二 三」、英文「M T W」）：「周一」这类缩写几乎占满格宽，表头挤在一起和日期数字争视线。要沿用缩写的写 `weekdayFormat: 'short'`；表头的读屏名称仍是星期全称。日期选择器、日期范围选择器的日历面板随之一起变。
- 01c77ac: DatePicker 浮层改版：面板自己不留内衬（`--xh-date-picker-content-py / -content-px` 缺省 0），标题栏与网格的内衬由日历给；浮层里的日历标题取常规字重（新增 `--xh-date-picker-heading-font-weight`）。两张日历并排不再画竖线、不另留空当，两条标题栏的分隔线首尾相接（退役 `--xh-date-picker-panel-gap / -panel-divider`）；日历与时间区、快捷选项列之间的分隔线改取 border-default 档。

  快捷选项改为 24px 高的淡底小钮：静息淡底、悬停 / 高亮 200、按下 300，字取 12px 次级前景，悬停 / 高亮 / 按下时换正文色（新增 `-preset-fg-hover`，暗色下 200 / 300 档底上次级前景不足 4.5:1）；选中仍画末端对号（12px），面与字重不变。快捷选项列内衬 10 / 8px、项距 10px（`-preset-group-py / -preset-group-px` 取代 `-preset-group-padding`；新增 `-preset-bg / -preset-fg / -preset-h / -preset-font-size`，退役 `-preset-py / -preset-fg-selected`）。

  时间列：时间格改为 24px 高的通栏条、不取圆角，列内间距 8px 撑出 32px 行距，不再随尺寸档变高，命中区向上下各补半个间距、格与格之间的缝不落空；列顶的上沿描边接着标题栏分隔线画过去，列与列之间不画线；列底留白让末尾几格也能滚到列顶（`-time-column-py` 取代 `-time-column-padding`，退役 `-time-item-py`）。`--xh-overlay-calendar-column-h` 改为与新日历网格同高（宽松 272px、紧凑 244px）。

  确认钮改为 24px 高的小号主钮（headless 的 `data-xh-action-size` 由 `sm` 改为 `xs`），字取 12px（新增 `-confirm-trigger-font-size`）；直接排在面板里时自带 8px 外边距（`-confirm-trigger-margin`）。

- 4ba24e3: DateRangePicker 浮层与 DatePicker 同一套改版：面板自己不留内衬（`--xh-date-range-picker-content-py / -content-px` 缺省 0），浮层里的日历标题取常规字重（新增 `-heading-font-weight`）；两张日历并排不画竖线、不另留空当，两条标题栏分隔线首尾相接（退役 `-panel-gap / -panel-divider`）；快捷选项改为 24px 高的淡底小钮（静息淡底、悬停 200、按下 300，12px 次级前景、交互时换正文色（新增 `-preset-fg-hover`），选中仍画 12px 末端对号），列内衬 10 / 8px、项距 10px（`-preset-group-py / -preset-group-px` 取代 `-preset-group-padding`；新增 `-preset-bg / -preset-fg / -preset-h / -preset-font-size`，退役 `-preset-py / -preset-fg-selected`）。

  showTime 的起止两组时间列：小标题占满与日历标题栏等高的顶带，时间列顶边的描边接着标题栏分隔线画过去；竖线改画在每一组的行内起始边（日历与起点组、起点组与终点组之间各一道），组内列与列之间不画线，两组之间不另留空当（`-column-group-gap` 缺省 0）；时间格改为 24px 高的通栏条、不取圆角，列内间距 8px（命中区向上下各补半个间距，缝里不落空），列底留白让末尾几格也能滚到列顶（`-time-column-py` 取代 `-time-column-padding`，退役 `-time-item-py`）。

  确认钮改为 24px 高的小号主钮（headless 的 `data-xh-action-size` 由 `sm` 改为 `xs`），字取 12px（新增 `-confirm-trigger-font-size`），直接排在面板里时自带 8px 外边距（`-confirm-trigger-margin`）。

- c4ffcb6: Editable 预览态的盒改为无壳：

  - control 的 `data-variant` 在预览态恒为 `ghost`（读起来就是一段文字，悬停才浮出描边），进编辑态才换成 root 的形态（缺省 `outline`）；root 的 `data-variant` 不变
  - 编辑、确认、取消三颗钮的字形取次要前景 `--xh-fg-muted`；视觉盒仍按字段内钮尺寸表随档（sm / md / lg 取 24 / 28 / 32px，compact 20 / 24 / 28px），确认与取消之间新隔 4px（`--xh-space-1`），紧凑 sm 档两钮中心距不低于 24px
  - 删除动作组与内容段之间的分隔线及覆盖槽 `--xh-editable-trigger-divider`、`--xh-editable-trigger-divider-h`

- d545868: 就地编辑的预览态不再恒为无壳：control 在预览态与编辑态都取 root 的形态（缺省 `outline`），与别的字段同一副外壳，一眼看得出这是个能改的字段。要沿用「读起来像一段文字、悬停才浮出描边」的观感，显式写 `variant="ghost"`。
- 5fcee67: ImageViewer 控制层改为扁平取值：

  - 遮罩改取全局遮罩令牌 `--xh-bg-overlay`
  - 底部工具条改为页面主题的实体面（亮色白面、暗色深面）+ 1px 描边，内距 6 / 16px；连接层在工具条上投影 `data-xh-ink-surface`，条里的钮按工具条底色自成墨色域，视觉盒 36px、字形 16px，悬停 / 按下走白底阶梯。新增组件槽 `--xh-image-viewer-toolbar-bg`
  - 关闭钮的 `data-xh-action-size` 由「比组件低一档」改为与组件同档；翻页钮与关闭钮的视觉盒改取控件高（md 32px）、字形 16px（lg 20px），翻页钮距边 20px、关闭钮距右上角 32px。新增组件槽 `--xh-image-viewer-nav-size`
  - 翻页钮、关闭钮与计数仍压在深色半透明 chrome 上

- b06d0b7: LoadingBar 缺省厚度由 2px 改为强调线宽令牌 `--xh-stroke-strong`（3px）：`LOADING_BAR_HEIGHT` 的值改为 `'var(--xh-stroke-strong)'`，`height` 不传时写进内联样式的就是它。进度段露出的前端改为胶囊圆头（行首贴边一端仍是方头），新增组件槽 `--xh-loading-bar-range-radius`。
- 7eb3d48: NumberField 增减钮改为悬停 / 聚焦时显出，精细指针下上下叠放：

  - 两颗钮的 `data-xh-action-display` 由 `always` 改为 `hover-focus`，control 投影 `data-xh-action-owner`：可悬停的精细指针下平时收起，指针落到盒上或盒里有焦点时显出；粗指针与不能悬停的设备上照旧常显。钮不占 Tab 位，键盘 ↑ / ↓ 步进不受影响
  - 精细指针下两颗钮上下叠在盒的逻辑末端（宽 `--xh-control-indicator-lg`、四周内收 4px、sm 档 2px、各占盒内高一半），显出时铺淡底、悬停 / 按下沿淡底阶梯升一档、两档，字形改为上下箭头、取 `--xh-control-indicator-sm`；盒的末端让出钮那一截，数值与后缀不排到钮底下。新增覆盖槽 `--xh-number-field-stepper-w`、`--xh-number-field-stepper-inset`、`--xh-number-field-stepper-bg`、`--xh-number-field-stepper-bg-hover`
  - 钮字改取次要前景 `--xh-fg-muted`；数值改为从起始缘排起（`--xh-number-field-input-align` 缺省 `start`）
  - 删除输入与动作组之间的分隔线及覆盖槽 `--xh-number-field-trigger-divider`、`--xh-number-field-trigger-divider-h`
  - 皮肤体积随叠放档上调

- 355774f: TimePicker 浮层改版：面板自己不留内衬（`--xh-time-picker-content-py / -content-px` 缺省 0）；每列宽 64px、七格整行高 224px（紧凑 196px），列顶留 4px、列底留出一截空白，末尾几格（23 时、55–59 分）也能滚到列顶，几列的选中落在同一行（新增 `-column-py`）；列与列之间的分隔线与快捷选项列的分隔线改取 border-default 档。时间格改为 24px 高的通栏条、不取圆角，列内间距 8px 撑出 32px 行距，不再随尺寸档变高，命中区向上下各补半个间距、缝里不落空；选中仍是透明底 + 中等字重 + 末端对号。

  快捷选项改为 24px 高的淡底小钮（静息淡底、悬停 200、按下 300，12px 次级前景、交互时换正文色（新增 `-preset-fg-hover`），选中仍画 12px 末端对号），列内衬 10 / 8px、项距 10px，限高与时间列同档（新增 `-preset-group-py / -preset-bg / -preset-h / -preset-font-size`，退役 `-preset-py / -preset-fg-checked`）。

  多选的「添加」钮改为 24px 高的小号主钮（headless 的 `data-xh-action-size` 由 `sm` 改为 `xs`），字取 12px（新增 `-confirm-trigger-font-size`），自带 8px 外边距（`-confirm-trigger-margin` 取代 `-confirm-trigger-gap`）。

  新增语义令牌 `--xh-overlay-time-column-w`（4rem）与 `--xh-overlay-time-column-h`（七格整行）。

- 6c85079: Transfer 搬运钮由 icon outline 方钮改为 icon subtle 圆钮（淡底、无边）；栏头改为一条淡底（新增覆盖槽 `--xh-transfer-panel-header-bg`），不再画下分隔线，上下 12px、标题字重 500；列表去掉内衬改通栏行、行不切圆角，行至少一个同档控件高（md 32px，新增 `--xh-transfer-item-h`），列表定高改为 `--xh-viewport-h-sm`；面板与搬运钮之间 20px。
- 0ca08e5: Tree 缺省形态由 outline 改为 ghost（直接落在页面或宿主面上），要外框时显式写 `variant="outline"`。行内内衬收为一条窄边（sm / md / lg 2 / 4 / 6px），缩进改为「箭头盒 + 箭头到文字的间距」（md 24px，子节点箭头对齐父节点文字起点），行与行之间不再留缝；展开箭头在 16px 盒里只画 12px、改取次级前景；连接线改为 border-default；分支在取子节点时转圈改为品牌色（新增覆盖槽 `--xh-tree-branch-loading-fg`）。

### Minor Changes

- 144c5f1: DatePicker 新增底栏 `footer` 部件：浮层底部的通栏操作区，写在 `content` 里、排在面板主体之后，确认钮通常放在它里面。headless 新增 `getFooterProps`（只带 scope / part，不报角色、不占 Tab 位、不进任何集合的拥有关系）；Vue / React 新增 `XhDatePickerFooter`，Web Components 认 `data-xh-part="footer"`。

  皮肤：底栏独占一行，上沿一道 border-default 分隔线、四周 8px 内衬，字取 12px 次级前景；首个子节点占满余宽排在行首，确认钮落在行尾。底栏里只有确认钮、而确认钮因未开 `showTime` 收起时，底栏一并收起。新增 `--xh-date-picker-footer-gap / -footer-py / -footer-px / -footer-border / -footer-fg / -footer-font-size`。确认钮直接排在 `content` 里的写法照旧可用。

- 16ad922: DateRangePicker 新增底栏 `footer` 部件：浮层底部的通栏操作区，写在 `content` 里、排在面板主体之后，确认钮通常放在它里面。headless 新增 `getFooterProps`（只带 scope / part，不报角色、不占 Tab 位、不进任何集合的拥有关系）；Vue / React 新增 `XhDateRangePickerFooter`，Web Components 认 `data-xh-part="footer"`。

  皮肤：底栏落在日历与起止两组时间列下面独占一行，上沿一道 border-default 分隔线、四周 8px 内衬，字取 12px 次级前景；首个子节点占满余宽排在行首，确认钮落在行尾。底栏里只有确认钮、而确认钮因未开 `showTime` 收起时，底栏一并收起。新增 `--xh-date-range-picker-footer-gap / -footer-py / -footer-px / -footer-border / -footer-fg / -footer-font-size`。确认钮直接排在 `content` 里的写法照旧可用。

- 0b7fd0a: 字段集整组禁用压进子树：组内组件库的控件各自拿到 `disabled`，行为与禁用面一起到位。此前只靠原生 `fieldset[disabled]`：原生表单控件行为上被禁了，外观却不变灰（各家族认的是 `data-disabled`），滑块拇指这类 `div` 交互节点更是照样能用。现在 Fieldset 把禁用作为作用域配置下发（Vue `provideXhConfig`、React `XhConfigProvider`、`<xh-fieldset>` 本身就是作用域），与原生语义一致：外层禁了，组件自己写 `false` 也拦不住；首个 legend 里的控件不受本组禁用，常用来放「启用这一组」的开关。配置新增 `disabled` 键，`<xh-config>` / `provideXhConfig` / `XhConfigProvider` 也可以用它禁用一整棵子树。
- 40c502e: 看片层收起时也能换下标：缩略图墙上点哪一张，先 `setIndex` 再 `setOpen(true)`，一打开就是那一张。此前收起态丢掉换下标，点哪张都从第一张打开；先展开再换下标又会闪一下上次看的那张。
- 318e66d: PageHeader 副标题改与标题同一行（窄于 640px 时仍回到下一行），二者之间一条 1 × 16px 竖线、两侧各 12px（新增覆盖槽 `--xh-page-header-divider`），副标题改 14px、弱一档前景；返回位接动作钮家族的 icon ghost 档（lg 页头取 md 档、其余 sm 档），字取次级前景（新增 `--xh-page-header-back-fg`、`--xh-page-header-back-fg-hover`），不必再给按钮写内联样式。面包屑到标题收到 4px，带面包屑的缺省档上下内衬收到 12px，页脚与标题行再隔 12px；ghost + split 的贴底线改为 border-default。
- a00a675: Spinner 与加载环改为品牌色的 270° 弧：

  - Spinner 三档形态的弧色缺省由 `currentColor` 改为 `--xh-fg-brand`；环档不再画轨道，改为一段 270° 的弧、起始边留缺口（`--xh-spinner-track` 现在给缺口那一段上色，缺省透明）
  - 加载环家族配方同一口径：占位、图表等处的环取品牌色；压在动作钮上的环（Button、Clipboard、DownloadTrigger、Popconfirm、Form 提交）仍随钮的字色
  - 配文改为品牌色、正文字号、中等字重；新增组件槽 `--xh-spinner-label-weight`
  - Spinner 新增 `orientation`（`horizontal` | `vertical`，缺省 `horizontal`，投影 `data-orientation`）：竖排时转圈在上、配文在下，间距 6px
  - 强制色下弧取 Highlight、缺口取 Canvas

- 92acdb6: TimePicker 新增底栏 `footer` 部件：浮层底部的通栏操作区，写在 `content` 里、排在各列之后，多选的「添加」（`confirm-trigger`）通常放在它里面。headless 新增 `getFooterProps`（只带 scope / part，不报角色、不占 Tab 位、不进任何集合的拥有关系）；Vue / React 新增 `XhTimePickerFooter`，Web Components 认 `data-xh-part="footer"`。

  皮肤：有底栏时面板折行，底栏落在快捷选项列与各列下面独占一行，上沿一道 border-default 分隔线、四周 8px 内衬，字取 12px 次级前景；首个子节点占满余宽排在行首，「添加」落在行尾；底栏不参与撑宽，面板的宽仍由各列定。底栏里只有「添加」、而「添加」在单选下收起时，底栏一并收起。新增 `--xh-time-picker-footer-gap / -footer-py / -footer-px / -footer-border / -footer-fg / -footer-font-size`。「添加」直接排在 `content` 里的写法照旧可用。

### Patch Changes

- b3153a4: 图表入场放慢：`--xh-motion-duration-reveal` 由 640ms 调到 960ms，柱长出、扇区扫开与漏斗、雷达、桑基、关系、层级图的入场曲线由 `enter-strong` 换成平缓的 `enter`。原来的强减速把位移压在头一两百毫秒，一张图一闪就画完；现在位移摊在整段里，看得清标记是长出来的。折线描出仍取 `continuous`，数据更新（`morph`，400ms）不变。数值动画不写 `easing` 时首次滚动与图表里的数字同一口径，一起换成 `enter`。
- ddd866c: 图表内核的缺省度量 `radius` 由 4 改为 2，与它对账的 `--xh-shape-inset` 同值（读不到皮肤度量时的兜底不再比皮肤圆一档）。
- 2093b56: 图表新增三套配色方案：在任意祖先上写 `data-xh-chart-palette` 即把分类色槽与色块内文字整套换掉，写在 `<html>` 上全站生效，嵌套区域写 `categorical` 改回缺省的多彩分类。

  - `monochrome` 主题单色：品牌色阶由深到浅，色槽 1 是主题色，随 `data-brand` 换色
  - `brand` 柔和品牌：品牌色相两侧的冷色一族加一抹粉
  - `muted` 莫兰迪柔彩：基础色与中性档混合的低彩度色板

  每套方案都有亮暗两份取值（`--xh-chart-palette-<方案>-N` 与 `--xh-chart-palette-<方案>-on-N`），由门禁按各自的规则复验。画布渲染的图表在方案切换时跟着重画。

  另：有序与顺序色阶改取品牌色阶（基线取值不变，`data-brand` 换色时一起换）；面积淡洗的不透明度 `--xh-chart-area-alpha` 由 0.1 调到 0.2。

- 4a3adf4: Notification：每个位置最新的那一条不再参与上限挤出。此前满员时按「先低优先级」挤，三条警告占满后再来一条成功，成功那条刚创建就被挤掉、看起来像点了没反应；现在挤出只在其余条目里按「先低优先级、同级里先最旧」进行。只留一格（`max: 1`）时最新一条照样留下，旧的报错让位。
- e2552fc: Notification：

  - 叠成一摞时，一条开始退场，其余几条当场补上它让出的层、与它的退场同时走，不再等它播完收起才整摞一跳；退场的那条保留原来的层级压在上面。
  - 还在台上就被移出队列的卡片（超出上限被挤掉、`dismiss` / `dismissAll` 直接删）由列表动效的离场替身在原处播完退场再撤，逐条排开与叠成一摞两种都放；Web Components 删的是包着卡片的元素，外壳里的卡片同样认。队列照旧立即移出。

- adb26bd: TimePicker 与 TimeRangePicker 浮层里按 Tab 不再立即收起：焦点按 Tab 序列在各列、快捷选项列与底栏之间走，走出浮层才收起且不抢回焦点。多选时键盘用户可以 Tab 到「添加」并按 Enter 收进值，列上的 Enter 处理器不再截走底栏按钮的按键。
- 9f1bc72: 视觉尺度整体调整：

  - 圆角：control 与 inset 由 4px 改为 2px，surface 由 8px 改为 4px，overlay 由 12px 改为 4px（`--xh-radius-sm/md/lg` 改为 2 / 4 / 8px，`--xh-shape-overlay` 改指 `--xh-radius-md`）
  - 控件高：comfortable 由 32 / 36 / 40px 改为 28 / 32 / 36px，compact 由 28 / 32 / 36px 改为 24 / 28 / 32px；方格与 Switch 轨道同步换档（Switch md 24px）
  - 中性色换成冷灰阶，亮色正文改取 neutral 900，页面底 `--xh-bg-page` 改取 neutral 100；淡底阶梯随之落在 4.7% / 10.2% / 16.9%
  - 标签与按钮字重 `--xh-text-label-weight` 由 500 改为 400
  - 按压只换面：`--xh-motion-scale-press` 由 0.97 改为 1，主题写回 0.97 即恢复按下回弹
  - 锚定浮层（frosted 配方）改为实体底 + 1px 描边 + 一层 `0 4px 10px` 投影，不再透景模糊；模态与通知面（elevated 配方）投影改为一层 `0 4px 12px`
  - `--xh-elevation-raised` 缺省 none（平面卡片），`--xh-elevation-floating` / `-lifted` / `-sheet` 改为单层柔和投影
  - 表格单元格纵向内距加一档（md 12px）

  依赖控件高度、圆角或浮层透景的页面布局需要复查；要找回旧尺度，在根上覆盖对应令牌即可。

- Updated dependencies [b3153a4]
- Updated dependencies [0116647]
- Updated dependencies [2724f92]
- Updated dependencies [018b5b1]
- Updated dependencies [c2dc637]
- Updated dependencies [3473495]
- Updated dependencies [6cf0550]
  - @xihan-ui/motion@4.0.0
  - @xihan-ui/core@4.0.0
  - @xihan-ui/pointer@4.0.0
  - @xihan-ui/viz@4.0.0

## 3.2.0

### Minor Changes

- 9b0a9d8: 新增十种常用语言的内建语言包：`zhCN`（简体中文）、`zhTW`（繁體中文）、`enUS`、`jaJP`、`koKR`、`frFR`、`deDE`、`esES`、`ptBR`、`ruRU`。

  语言包放在新的 `locale` 子入口，四个包各一个：`@xihan-ui/headless/locale`、`@xihan-ui/vue/locale`、`@xihan-ui/react/locale`、`@xihan-ui/web-components/locale`，主入口体积不变，各语言是独立的具名导出，只打进用到的那几份。一份语言包就是一份全局配置 `{ locale, translations }`（类型 `XhLocale`），直接交给 `provideXhConfig` / `XhConfigProvider` / `setXhConfig`，日期时间类组件的 `locale` 随之一起切换；还要配别的项时展开合并，个别文案仍可在实例上覆盖。

  语言包覆盖组件的每一条文案，含图表摘要、拖拽播报等函数式文案；`enUS` 与其余九份同形，也是组件没配语言包时用的那一份。没有缺省、或缺省取自实例内容的键（作者自写的可见文字与标签、条目自己的名字、`timestamp.justNow`）刻意不收，给了会改变行为。组件新增文案键时，各语言包在类型检查里一并报缺。

- bd63fd4: 组件不再自带英文：界面文字一律取语言包，没配语言包时取英文语言包 `enUS`（现为与其余九份同形的完整语言包）。英文输出与此前逐字相同；新门禁 `check-builtin-text` 拦住把英文兜底写回组件或适配器。

  原先写死、语言包管不到的文字一并收进 translations，九种语言同步补齐：

  - Dialog 新增 `ok` / `cancel` / `actionError`：命令式对话框服务（三端 `createDialogService`）的确定、取消钮与动作失败提示。没传 `okText` / `cancelText` / `actionErrorText` 时取服务 `config`（自定义元素侧取宿主所在处的 `setXhConfig`）里的语言包，此前固定为 `OK` / `Cancel` / 英文失败提示。新增导出 `dialogServiceTranslations()`。
  - Form 新增 `translations` 属性，`FormTranslations` 收进校验报错模板（`required`、`type`、`minLength` 等，形状同 `validateMessages`），三端接全局配置。取值顺序：规则的 `message` → `validateMessages` → `translations`（含全局语言包）→ 英文语言包。`runFieldRules` / `runFormRules` 签名不变。
  - Kbd：`keyName` 有了缺省（读屏键名，按平台区分 Option / Alt、Command / Windows），新增 `keyLabel`（键帽字，Mac 用系统符号）。两者第二个参数是平台；`formatHotkey` 新增可选的第三个参数接收这两条，缺省取英文语言包。
  - Citation 新增 `previewLinkSource` / `previewLinkDocument`（预览卡里打开来源的链接字），API 新增 `previewLinkText(item)` 与 `sourceMetaText(source)`；Vue / React 的缺省渲染改用它们，来源副文字里没有媒体类型的文档不再写死 `Document`，改取 `translations.document`。
  - Mention 新增 `empty`（缺省空态文字），API 新增 `emptyText`，Vue / React 的缺省渲染改用它。

  带英文缺省的公开常量（`CHART_TRANSLATIONS`、`CARTESIAN_TRANSLATIONS` 等七种图表的文案表、`HEATMAP_LEGEND_TEXT`、`SPINNER_DEFAULT_LABEL`、`DATE_SEGMENT_LABEL`、`DATE_FIELD_CLEAR_LABEL`、`default*Summary` 一类函数）名字与签名不变，值改为取自英文语言包。

- b986a55: 图表（CartesianChart、PieChart、FunnelChart、RadarChart、GraphChart、HierarchyChart、SankeyChart）在根末尾追加的视觉隐藏数据表不再撑出祖先的滚动条。此前 1px 的隐藏样式直接写在 `<table>` 上，而表格的 `block-size` 只当最小高度、`overflow` 对表格不生效，表格照样有几十行那么高，绝对定位的盒子算进祖先的可滚动溢出，图表放进 `overflow: auto` 的容器（卡片、面板、对话框正文）就多出一截空滚动。新增部件 `table-region`（`getTableRegionProps()`）：块级、1px、裁掉，视觉隐藏落在它上面，表格放在里面照常排版，读屏读到的数据表不变；`table` 部件不再带隐藏样式。三个适配器同步改为「摘要 + 区域（内含表格）」。
- dfdbf5e: 两处缺省取自实例数据的文案改为实例内容优先，全局配置里的 `translations`（包括内建语言包）不再盖掉它们：

  - CartesianChart 数据表的列名先取轴标题：x 轴写了 `title` 时首列就叫这个名字，`translations.keyLabel` 只在轴没有标题时使用；含散点时的数值列同理，先取 y 轴标题，再用 `translations.valueLabel`。此前 `keyLabel` / `valueLabel` 一旦给出就压过轴标题，全局注入一份中文「类别」会把作者写的「月份」换掉。
  - Heatmap 发散色阶的对照条两端恒写数值（中点减去 / 加上两侧最远距离），`translations.legendLow` / `legendHigh` 只换顺序色阶两端的词。此前两者给出时发散色阶两端也被换成「少 / 多」，读不出哪端是负。需要在发散色阶两端写别的字时，改写 `legend-label` 部件的内容。

- 8b8d520: 浮在内容之上的圆钮（Action Control `floating` 档）整体下移一档：sm / md / lg 由 40 / 48 / 56px 改为 32 / 40 / 48px（compact 28 / 36 / 44px），图标 16 / 20 / 24px，缺省 md 即 40px。48px 的钮在矮视口与小卡片里会叠住内容与彼此（走马灯的翻页钮与播放钮、纵向轨道压住正文）。

  视觉默认变化：BackTop、FloatButton（含展开列表里的动作项）缺省由 48px 变为 40px，`size="lg"` 由 56px 变为 48px；ImageViewer 翻页钮由 48px 变为 40px、关闭钮由 40px 变为 32px；Carousel 翻页与播放钮为 40px。Log / MessageFeed 的回到底部钮缺省仍是 32px。

  新增尺寸档：

  - Carousel 新增 `size`（sm / md / lg，缺省 md），翻页、播放三颗钮同档。
  - ImageViewer 新增 `size`（sm / md / lg，缺省 md），翻页钮同档，关闭钮比它低一档、最低 sm。
  - Log、MessageFeed 的回到底部钮随组件已有的 `size` 换档：比组件低一档、最低 sm（sm / md 时 32px，lg 时 40px）。

  新增的 `size` 与其他组件一样接全局配置，没写时取全局尺寸。

- 68b0410: Dialog 与 Drawer 新增 `unmountOnExit`（缺省 true，行为不变：第一次打开才挂载，退场动画播完就卸载）。设为 false 时打开过之后收起只隐藏、不卸载：Vue 与 React 把定位层以内联 `display: none` 收起、遮罩不留、Portal 视觉桥断开，再打开不重挂，内容里的组件状态、输入与滚动位置都留着，反复开合的重内容面板（设置面板、长表单）不再每次付一遍挂载开销。

  headless 的 Dialog / Drawer connect 多出 `isContentMounted(present)`，与 Collapsible、Accordion 共用同一条挂卸判定；机器 context 多出 `opened`（挂载之后打开过没有）。

  Web Components 的作者节点一向常驻，行为不变；写进 content 里一个 `<template>` 的内容按同一规则挂卸：第一次打开克隆，缺省退场播完撤走，`unmount-on-exit="false"` 时克隆一次之后常驻。

- 5b21815: 四处写死英文的读屏角色说明（`aria-roledescription`）改为可经 `translations` 翻译，缺省仍是原来的英文：

  - Carousel：`rootRoleDescription`（根，缺省 `carousel`）、`itemRoleDescription`（每一张，缺省 `slide`）。
  - Sortable：`itemDragTriggerRoleDescription`（拖拽手柄，缺省 `sortable`）。
  - Table：`columnDragRoleDescription`（列拖拽把手，缺省 `draggable column`）。

  内建语言包同步补齐这四个键，切换语言后读屏不再夹着英文的角色名。

- ecd3fcf: Select 新增 `lazyMount`（缺省 false，行为不变）：列表内容第一次展开时才挂载，之后常驻、来回开合不重建。页面上 Select 很多时，收起态每个实例都背着一整份条目，挂载开销大半在这里——300 个各带 20 个条目、传了 `collection` 的 Select 挂载由约 530ms 降到约 183ms。打开前的选中文字与收起态连打（焦点在触发器上直接打字选中）改按 `collection` 计算；没给 `collection` 时打开前选中文字退回值本身、连打不生效。headless 的 connect 新增 `isContentMounted()`，机器 context 记 `opened`。Web Components 里把条目写进 list 里的一个 `<template>`，第一次展开才克隆（未开 lazy-mount 时模板也照常克隆进来）。

  自绘滚动条在 `disabled` 时容器暂缺不再报「找不到滚动容器」诊断：列表懒挂载、还没展开过时轴先禁用着。

### Patch Changes

- e0bf1ee: HierarchyChart 的绘图区补上读屏角色说明（`aria-roledescription`），取 `translations.chartRoleDescription`，与其余六种图表一致。绘图区是 `role="tree"`、按方向键展开收起，缺省说法因此用 `tree chart`（各语言包同为「树状图表」一类保留「树」字的说法），不用笼统的 `chart`，读屏才不会把树的操作提示盖掉。
- 3f54a40: 模态浮层的背景失活改为只打 `aria-hidden`，不再给背景打 `inert`。`inert` 会让浏览器把被罩住的整棵子树（通常是整个应用根）的样式重算一遍：四千多个节点的后台页面上，打开、关闭一个模态抽屉各多出 40–55 毫秒的长任务，页面越大越慢；`aria-hidden` 不进样式计算，开销与页面大小无关：

  - `hideOutside` 给背景兄弟写 `aria-hidden="true"`（按引用计数叠加，撤销时写回原值），实时区域（`aria-live`、`role="status"` / `alert` / `log`）、脚本与样式节点不藏，模态开着时播报照旧；焦点还留在被藏起的背景里（展开中才切成模态之类）时照 `inert` 的样子放掉，不停在读屏读不到的地方；豁免标记 `data-xh-inert-exempt` 的名字与语义不变。
  - 键盘仍由焦点域收在浮层里；指针由遮罩拦下。没有遮罩的模态层（模态 Popover，或没放遮罩的对话框）在自己的定位层里垫一块铺满视口的透明底板（`data-xh-modal-underlay`，`z-index: -1`，画在本层自己的层叠上下文里），点在底板上即层外交互、照常收起，背景上的控件收不到这次点击。
  - 两件事都与页面大小无关，展开时随宿主提交当场施加、关闭时当场撤下再归还焦点，不再推迟到首帧之后；背景读屏与查找不再晚一两帧消失，关闭后焦点也不再晚两帧回到触发器。

  背景不再 `inert` 后，页内查找（Ctrl+F）与文本选择能落到模态下面的内容上。

- 831acc9: 每个角色节点另带皮肤挂载类 `xh-scope-<组件名>`，与 `data-scope` 一一对应（`data-scope="dialog"` 的节点带 `xh-scope-dialog`）。解剖产出的 attrs 多一项 `class`，Vue 与作者的 class 合并、React 落成 `className` 并与作者的拼接、Web Components 按词增删不覆盖作者写的类；asChild 把部件属性合进自带解剖的子节点时，挂载类随 `data-scope` 一起让位，一个节点不会同时吃两个组件的皮肤。core 新增导出 `SCOPE_CLASS_PREFIX`、`scopeClass()` 与 `stripScopeClass()`。

  挂载类是皮肤产物改以类名领头的前提：浏览器按类名给规则分桶，属性选择器只按属性名分桶，几千条以 `[data-scope=…]` 领头的皮肤规则挤在同一个桶里，每个组件节点每次样式重算都要逐条试一遍。`data-scope` / `data-part` 仍是公开的样式契约，作者的覆盖写法不变。节点的 class 属性因此多了一个词：对 DOM 做快照或精确比对 `className` 的测试需要随之更新。只用 `@xihan-ui/styles`、自己书写标记的页面，要给每个带 `data-scope="x"` 的节点补上 `class="xh-scope-x"`，否则皮肤不命中。

- b991ede: 自绘滚动条挂载更省：首次测量排进微任务，同一批挂载的轴先全部挂完、打完标记再集中读尺寸，整批只排一次布局，量的时机仍在同一拍；粗指针探测（触屏下交给原生滚动）改为全窗口共用一个 `matchMedia('(pointer: coarse)')`，不再每条轴各建一个媒体查询。页面上关着的下拉、选择器里各有一条轴，几百个实例同时挂载时这两处都按实例数线性增长。
- 736fc04: 相对时间的页面可见性监听与视口观察器全页共用：此前每个刷新中的 Timestamp 各挂一个 `visibilitychange` 监听、各建一个 `IntersectionObserver`，且每次到点刷新重入都拆掉重建一遍，表格里几百个「3 分钟前」就是几百个观察器，滚动时浏览器为每个各算一遍交叉。现在整份文档只挂一个可见性监听、整个窗口只用一个交叉观察器，按元素分发进出视口；暂停与补刷的行为不变（页面隐藏或滚出视口时撤计时器，回来时立即补刷一次），刷新仍落在文字会变的那一刻。
- Updated dependencies [a566f82]
- Updated dependencies [3f54a40]
- Updated dependencies [b33ae37]
- Updated dependencies [831acc9]
  - @xihan-ui/core@3.2.0
  - @xihan-ui/motion@3.2.0
  - @xihan-ui/pointer@3.2.0
  - @xihan-ui/viz@3.2.0

## 3.1.0

### Minor Changes

- 525029a: 带清空钮的 15 个组件统一新增清空事件：TextField、ColorField、Select、Combobox、Cascader、TreeSelect、TagsInput、DateField、DatePicker、DateRangePicker、TimeField、TimePicker、TimeRangePicker、FileUpload、SignaturePad。用户按清空钮（`clear-trigger`）清掉了值时，先发值变化、再发清空：headless 为 `onClear`，Vue 为 `@clear`，React 为 `onClear`，Web Components 派发 `clear` 事件。程序化的 `clear()` 与 Escape 清空不发，列表或画板本来就空时按清空钮是空操作，也不发。此前只能从值变为空推断清空，分不出是按了清空钮还是删光了字。
- b96f8ac: ColorPicker 的值改为恒为颜色串数组，并支持多选。

  - **破坏**：`onValueChange` / `value-change` 的 `value`、Vue `update:value`、`api.value` 由字符串改为 `string[]`：单选恒为一项；`setValue` 接收数组。宿主写入的 `value` / `defaultValue` 仍可写裸串，按一项处理。工作色（触发钮色块与值文字显示的那个）改由新增的 `api.color` 读出。迁移：读值处取 `value[0]`，写值处包一层数组。
  - 新增 `selectionMode="multiple"`：浮层里调出的工作色是草稿，按新部件 `confirm-trigger`（`XhColorPickerConfirmTrigger`，文字由作者写）收进值，浮层不收；预设色板点一下切换选中；`maxSelected` 限制个数；同一个颜色按颜色比较只收一份。
  - 多选的选中值在输入行里排成标签：新增 `tag-list` 部件与 `XhColorPickerTagList` / `XhColorPickerTag` / `XhColorPickerTagLabel` / `XhColorPickerOverflowTag` / `XhColorPickerItemDeleteTrigger`，与 Select 多选同一套库内标签，每枚前一个该颜色的色点；值文字收起，触发钮只留色块并成为键盘入口（退格摘掉最后一个）；标签不截短、放不下折行，超过 `maxTagCount`（默认 3）折进 +N；`translations` 新增 `deleteItem` / `overflowTag`；表单一个选中值一份同名隐藏输入。

- 570af4d: DatePicker 多选（`selectionMode="multiple"`）的选中值在输入行里排成标签：新增 `tag-list` 部件与 `XhDatePickerTagList` / `XhDatePickerTag` / `XhDatePickerTagLabel` / `XhDatePickerOverflowTag` / `XhDatePickerItemDeleteTrigger`（Vue / React 的标签行不写子节点即按 `tags` 铺好；Web Components 按 `tags` 渲染 `tag` 节点），与 Select 多选同一套库内标签。段位在多选时收起，日历钮常驻并成为键盘入口：退格摘掉最后一个、点标签上的叉摘掉那一个；超过新增的 `maxTagCount`（默认 3）的折进 +N，`translations` 新增 `deleteItem` / `overflowTag`；没有选中时整条 `placeholder` 落在标签行上；表单一个选中值一份同名隐藏输入（`field.getHiddenInputProps({ value })`）。此前多选时输入行只显示、只编辑第一个日期，隐藏输入也只提交第一个。
- 9ba6c54: DateField / DatePicker 的 `placeholder` 接受字符串：一段都没填、焦点也不在段上时，输入行显示这句整条占位（「请选择生效时间」），段位与分隔符淡出让位，焦点一进到段上就换回 yyyy / mm / dd 段位；给对象仍是逐段的占位串。DatePicker 此前不转发 `placeholder`，现在两种写法都转给内嵌的分段输入。DateRangePicker 新增 `startPlaceholder` / `endPlaceholder`（两组各自的整条占位）与两端共用的逐段 `placeholder`。整条占位以段位组上的 `data-placeholder-shown` 与 `data-placeholder-text` 表出，由皮肤用生成内容画，前景走新增的 `--xh-date-picker-placeholder-fg` / `--xh-date-range-picker-placeholder-fg`（DateField 沿用 `--xh-date-field-placeholder-fg`）；headless 新导出类型 `DateSegmentPlaceholders`。
- df5d988: FloatButton 支持拖动与贴边：`draggable`（Web Components 为 `button-draggable`，避开 HTML 全局属性 `draggable`）打开后可按住触发器拖到别处，移动过激活距离才跟手，起拖时展开的动作组先收起、拖完补派的点击不开合；松手按 `snap` 贴边（`inline` 缺省贴左右两边里近的那条、`block` 贴上下、`nearest` 贴四边里最近的、`none` 停在放手处），甩一下贴到甩去的那一边，弹簧带着松手速度落定。新增 `position` / `defaultPosition` / `onPositionChange`（Vue `v-model:position`、Web Components `position-change` 事件）：贴边位置写 `{ edge, ratio }`，按比例记、换个视口尺寸照样贴在同一侧，停在一点写像素坐标 `{ x, y }`；不给时仍停在 `placement` 那一角。展开组恒朝页面中间长。
- 90ead40: Menu、ContextMenu、Menubar 的数据驱动支持多级：节点写 `children`（一组菜单条目）即为子菜单入口，Vue / React 的默认树按 `children` 递归铺出下一层，深度不限，叶子的选中经菜单树汇到根上；Menubar 在条目上读 `children`。入口只能是普通条目，勾选与单选条目带 `children` 直接报错。此前 `MenuNode` 没有 `children`，用数据描述菜单最多两级，路由菜单这类深度不定的场景只能手写 `Sub` 部件。Vue 的 `XhContextMenuSub`（与 React 对齐）与两端的 `XhMenubarSub` 新增 `collection`，供子层取显示文本与禁用。Web Components 由作者写 Light DOM，不读这一项。
- cf0da15: Table Column 新增 `align` 属性，支持 `'start' | 'center' | 'end'` 三档对齐，写入列头（`column-header`）与数据格（`cell`）的 `data-align`，皮肤按此调整 `text-align` 与 `justify-content`。
- 113c99b: Table 列的 `minWidth` / `maxWidth` 同时管布局：连接层把它们写成列头格与数据格的内联 `min-inline-size` / `max-inline-size`，伸缩分剩余空间时不越过这两条（此前只约束拖动改宽）。`width` 仍是伸缩的基准，三者写成同一个数就是一列定宽；分组表头与横向合并格的上下限按跨过的各列相加。没写上下限的列不变。
- 97fce6f: TimePicker 的值改为恒为 ISO 时间串数组，并支持多选。

  - **破坏**：`onValueChange` / `value-change` 的 `value`、Vue `update:value`、`api.value` 由字符串改为 `string[]`：单选至多一项，还没填全时为空数组（此前是空串）；`setValue` 接收数组。宿主写入的 `value` / `defaultValue` 仍可写裸串，按一项处理。迁移：读值处取 `value[0] ?? ''`，写值处包一层数组。
  - 新增 `selectionMode="multiple"`：各列拼出的是草稿，按新部件 `confirm-trigger`（`XhTimePickerConfirmTrigger`，文字由作者写）收进值，浮层不收；快捷选项点一下切换选中；`maxSelected` 限制个数。
  - 多选的选中值在输入行里排成标签：新增 `tag-list` 部件与 `XhTimePickerTagList` / `XhTimePickerTag` / `XhTimePickerTagLabel` / `XhTimePickerOverflowTag` / `XhTimePickerItemDeleteTrigger`，与 Select 多选同一套库内标签；段位收起，展开钮常驻并成为键盘入口（退格摘掉最后一个）；标签不截短、放不下折行，超过 `maxTagCount`（默认 3）折进 +N；`translations` 新增 `deleteItem` / `overflowTag`；表单一个选中值一份同名隐藏输入。
  - `segment` 不再列为必备部件（`meta.requiredParts` 去掉一条，属放宽）：多选时段位收起，Web Components 作者在多选里不写段不再报 `wc.missing-part`，与 DatePicker 同。

### Patch Changes

- fc9c306: Carousel 在开发期核对张数：挂载后与 `slideCount` 改写时，若渲染出来的条目比 `slideCount` 多（常见是漏传、按 0 张处理），经诊断通道报 `carousel.slide-count-mismatch` 并在控制台告警，不必再靠读文档排查「没有指示点、翻页禁用、播报总数为 0」。按需渲染时 DOM 里的条目少于张数是正常的，不报。core 新增诊断码 `DIAGNOSTIC_CODES.carouselSlideCountMismatch`。
- dbcf03e: CheckboxGroup 与 ColorSwatchPicker 的根只在 `label` 部件真渲染了时才输出 `aria-labelledby`（新增由适配器统计的 `labelled`），不再指向不存在的节点；复选框组没有标题时全选格只念自己的文本，色板选择没有标题时名字交给 `translations.group`。Vue / React 的 `label` 属性在手写选项时同样铺出标题。
- ecccb6b: Dialog 与 Drawer 没给 `initialFocus` 时，初始焦点落在内容里第一个可聚焦的控件上，越过关闭钮、拖动把手与改尺把手：关闭钮写在标题旁（常见布局）时，打开后焦点不再先落在关闭钮上。内容里除了这几样没有别的可聚焦节点时，仍落在关闭钮上；`alertdialog` 照旧落在内容容器本身。
- d960188: FloatButton 的 root 几何（贴边距离等）改为逐条的内联自定义属性：Web Components 只写、只撤自己的那几条 `--xh-_float-button-*`，作者写在 root 上的内联样式（如 `position: static`）不再被整串覆盖。此前 `<xh-float-button>` 里写在 root 上的内联样式会在接线时丢掉，文档里排在示例框内的浮动按钮全部落到了页面右下角。
- ba0fcdb: ImageViewer 放大后快甩平移、投影落点越过边界时，图片照原速滑到边界，碰到的那一刻交给硬弹簧收回；越出边界的那段与拖动越界同一条 80px 橡皮筋，只轻碰一下就停：以 1200px/s 甩向边界越界约 9px，半秒内落定。此前落点被夹到边界后由同一支滑行弹簧带着松手速度冲过去，越界量约为被截掉那段投影的 0.37 倍（同样的速度冲出约 110px，露出视口底色），要三四秒才落定。
- 999d7b9: Marquee 的速度与实测长度改为逐条的内联自定义属性：Web Components 只写、只撤自己的那两条 `--xh-marquee-speed` 与 `--xh-_marquee-measured-span`，作者写在 root 上的内联样式（如 `max-inline-size: 20rem`、`--xh-marquee-span: 300`）不再被整串覆盖。此前 `<xh-marquee>` 里写在 root 上的内联样式会在接线时丢掉，作者自定的一份长度随之失效。
- 44461b4: Popconfirm 补上文档已列出的 `disabled` 与 `dir`：三端根组件声明并转给 popover 状态机，`disabled` 时触发器转原生 `disabled` 并带 `data-disabled`、点按不展开、展开途中转为禁用即收起；`dir` 写在定位层上，浮层搬到落点后仍按作者给的方向排布。此前这两个属性写上后落到根节点上不起作用。
- 5012c46: RadioGroup 的方向键只接落在条目或根节点自身上的按键，并跳过内层已 `preventDefault` 的事件：组里摆着的数字框、下拉等行内编辑控件，方向键照常移光标、换值，不再被当成切换选项。

  根节点只在 `label` 部件真渲染了时才输出 `aria-labelledby`（新增由适配器统计的 `labelled`），不再指向不存在的节点；Vue / React 的 `label` 属性在手写选项时同样铺出标题，与文档「提供后不必再写 label 部件」一致。

- 6d2c38c: Truncate 的行数改为逐条的内联自定义属性：Web Components 只写、只撤自己的那一条 `--xh-_truncate-lines`，作者写在 root 上的内联样式（如 `max-inline-size: 20rem`）不再被整串覆盖。此前 `<xh-truncate>` 里写在 root 上的内联样式会在接线时丢掉。
- cf84bc9: Watermark 的图样与步距改为逐条的内联自定义属性：Web Components 只写、只撤自己的那两条 `--xh-watermark-image` 与 `--xh-watermark-tile`，作者写在 root 上的内联样式（如 `max-inline-size: 20rem`）不再被整串覆盖，文字清空时也只撤这两条。此前 `<xh-watermark>` 里写在 root 上的内联样式会在接线时丢掉，文字清空时整条 `style` 还会被一并移除。
- Updated dependencies [fc9c306]
  - @xihan-ui/core@3.1.0
  - @xihan-ui/motion@3.1.0
  - @xihan-ui/pointer@3.1.0
  - @xihan-ui/viz@3.1.0

## 3.0.0

### Major Changes

- 00b6067: Anchor 的滚动容器 `scrollElement` 改名为 `target`，与 Affix、BackTop 用同一个名字表达同一件事，不保留旧名。三端取值不变：Vue 传元素（`:target="el"`），React 传取值器（`target={() => ref.current}`），Web Components 走 property（`anchor.target = el`）；不给即挂在窗口上。headless 的 `AnchorSchema` refs `getScrollEl` 同步改为 `getTargetEl`。

  迁移：把 `scrollElement` / `:scroll-element` / `el.scrollElement` 全部换成 `target` / `:target` / `el.target`。

- 86c520d: Badge 出现与消失补上进退场：计数从无到有时原地弹出（`xh-pop-in`），清零时缩小淡出（`xh-pop-out`），播完才给 indicator 写 `hidden`，退场途中仍显示清零前的数字（此前出现与消失都是硬切）。首帧就在的角标投影 `data-instant` 直接呈现；呼吸的圆点不叠进场；减弱动效下只剩淡变。

  - 破坏性：`connectBadge(props, normalize)` 改为 `connectBadge(service, normalize)`，显隐与计数仍由 props 算出，新增的 `badgeMachine` 只管进退场。新增导出 `badgeMachine`、`badgeVisible`、`badgeText`、`BADGE_DEFAULT_MAX` 与类型 `BadgeSchema`。直接调用 `connectBadge` 的作者改为先用 `badgeMachine` 建服务。
  - indicator 新增 `id`、`data-state`（`visible` / `hidden`）与 `data-instant`。
  - 三端改为经状态机渲染，公开 props、部件与默认值不变。

- 508a0b5: Cascader 的浮层按面板型浮层定宽：每一列（含一级列）按条目的自然宽度、以 `--xh-overlay-menu-min-w` 托底（不再是字面量 7rem），不随字段盒拉伸，长选项撑到条目上限为止、余下的在条目里截断；搜索框不参与定宽，铺满列撑出的宽度；面板随列数伸展，宽过可用区时收成可用宽度。浮层改锚在字段盒（control）上，面板起始缘与盒对齐；焦点归还仍回触发按钮，`CascaderRefs` 新增 `getTriggerEl`。`--xh-cascader-content-max-w` 缺省改为不封顶，新增 `--xh-cascader-content-min-w` 定面板的下界（缺省 `--xh-overlay-menu-min-w`）。

  面板含多列，材质由 frosted 改为 floating（实体底 + `--xh-border-default` 描边 + `--xh-elevation-floating` 投影，不透景），与时间选择同档：content 不再投影 `data-xh-material`，列间分隔改取 `--xh-material-solid-separator`，条目、分组标题与占位文字改取 `--xh-fg-default` / `--xh-fg-muted`。破坏性：移除 `--xh-cascader-content-backdrop`、`--xh-cascader-content-highlight` 与 `--xh-cascader-loading-min-w`（占位铺满面板宽度，下界改由 `--xh-cascader-content-min-w` 统一给）。

- d990cfd: ColorPicker 新增常驻形态 `inline` 与最近使用色。

  - `inline`（Web Components 属性 `inline`）：取色面直接铺在页面里，与浮层形态同一台机器、同一组部件，只是不写 `control` / `trigger` / `positioner`。恒为展开态，`open` / `defaultOpen` / `onOpenChange` 不起作用；不入层栈、不抢焦点，点外与 Escape 都不收起。content 换成由标题命名的 `role="group"`（不带 `aria-modal` 与 `tabindex`），root 与 content 投影 `data-inline`；皮肤把取色面画成静态内容面：surface 圆角、`--xh-border-default` 描边、实体底、不落影、不播进退场，根不再取字段缺省宽。运行期关掉 `inline` 时收起回到浮层形态（`open` 受控为真则留着）。
  - 最近使用色：一轮取色结束且颜色变了就记一笔，最新的在最前、同色（写法不同也算）只留一份。浮层形态以收起为一轮，常驻形态以焦点离开取色面为一轮；只经 `setValue` 改的不记。`recentColors`（属性 `recent-colors`，逗号分隔）可受控，`defaultRecentColors`（`default-recent-colors`）为非受控初值，`maxRecentColors`（`max-recent-colors`，缺省 8，写 0 即不记）限定个数；变化经 `onRecentColorsChange` / `recent-colors-change` 发出 `{ recentColors }`。
  - 新部件 `recent-swatch-picker`：最近使用色的挂载点，与 `swatch-picker` 同一台色块选择器（`role="radiogroup"`，名字取新文案 `translations.recentSwatchGroup`，缺省 `Recent colors`），挑一格即改值；还没有最近使用色时收起。Vue / React 新增 `XhColorPickerRecentSwatchPicker`，不写子节点时按列表自动铺格；Web Components 由作者按 `recent-colors-change` 铺格。
  - `colorPickerMeta.requiredParts` 去掉 `trigger`：它只在浮层形态才写，常驻形态不写。
  - 插槽作用域 / 函数式 children 新增 `recentColors` 与 `clearRecentColors`；元素新增只读属性 `currentRecentColors` 与方法 `clearRecentColors()`。
  - headless（破坏性）：`ColorPickerServices` 新增必填的 `recentSwatchPicker`，自行组装服务表接 `connectColorPicker` 的调用方要用 `colorPickerRecentSwatchPickerProps` 再建一台色块选择器补上；导出 `colorPickerRecentSwatchPickerProps`、`colorPickerPushRecent`、`colorPickerMaxRecent`、`COLOR_PICKER_MAX_RECENT_COLORS` 与类型 `ColorPickerRecentColorsChangeDetails`；机器 context 新增 `recentColors` / `sessionValue`，事件新增 `SESSION.END` / `RECENT.CLEAR` / `INLINE.SYNC` / `INLINE.CLOSE`。

- 2315792: EmptyState 的开幕只在出现时播放。

  - 随页面首屏就在的空状态直接呈现：页面加载完成之前挂上的、服务端渲染后水合的，图标、标题、说明、操作五个部件投影 `data-instant`，不播开幕。筛选、删除或新数据带来的出现（页面加载完成之后挂上），以及 root 从 `hidden` 恢复显示，照常依次开幕；首屏那一份第一次收起之后，此后每次显出都开幕。
  - 新增 `emptyStateMachine`、`EmptyStateSchema`、`EmptyStateRefs`；`connectEmptyState(props, normalize)` 改为 `connectEmptyState(service, normalize)`，与其余带状态机的组件一致。
  - React 的 `EmptyStateContext` 新增 `rootRef`，自行渲染根节点时要把它接到根元素上。
  - 皮肤的开幕关键帧改写在 `:not([data-instant])` 下。

- 1141fc2: 日期族改用 `@xihan-ui/core/date`，不再依赖 `@internationalized/date`（连带去掉它引入的 `@swc/helpers`）。至此全部库包没有运行时第三方依赖。

  - 周首日按内置的 CLDR 48 周数据确定，同一个 locale 在各浏览器里排出同一张月历。此前 Chrome 取 `Intl.Locale#getWeekInfo`，其余浏览器取依赖自带的旧表，少数地区的首列因浏览器而异。
  - 日历的标题、表头、格子与周期标签只按日期字段格式化，与时区无关；`buildWeekDays`、`buildPeriodGrid`、`calendarPeriodOf`、`calendarPeriodValue` 的 `timeZone` 选项随之删除。组件的 `timeZone` prop 不变，仍决定「今天」是哪一天与日期字段的 `valueAsDate`。
  - 撤掉只在内核里使用的导出：`parseCalendarDate`、`calendarHeadingPieces`、`calendarPeriodStart`、`calendarWeekListedIn`、`isoWeekNumber`、`isoWeekYear`、`isoWeekStart`、`isoWeekOf`、`isoWeeksInYear`、`blocksToDate`、`parseTimeValue`、`draftFromTime`、`timeFromDraft` 与类型 `CalendarHeadingPieces`。

  迁移：

  - `isoWeekNumber(v)` / `isoWeekYear(v)` 改用 `PlainDate.from(v).weekOfYear` / `.yearOfWeek`，`isoWeekStart(year, week)` 改用 `fromIsoWeek(year, week)`，`isoWeeksInYear(year)` 改用 `@xihan-ui/core/date` 的同名函数。
  - `parseCalendarDate(v)` 改用 `PlainDate.from(v)`；它遇到不合法的串抛 `RangeError`，需要空值兜底时自行捕获。
  - 调用上述网格函数时去掉 `timeZone`。

- 1672c7e: IconWrapper 并入 Icon：图标新增 `frame` 底框，删除 IconWrapper 组件。

  - `IconProps` 新增 `frame?: ActionVariant`（`solid` / `subtle` / `outline` / `ghost`），不写即无框；root 上落 `data-frame`。框画在 `<svg>` 自己的盒上，圆形；sm / md / lg 三档直径取 `--xh-control-h-sm/md/lg`，与同档 Avatar 一样大，图元按 `size` 取字形直径居中。其余五档（text、xl、2xl、3xl、4xl）的框沿用 md 档的内衬厚度。
  - `tone` 同时决定框的配色：实心取语气主色与反白前景，淡底取语气淡底与语气文字色，描边取语气描边；不写 `tone` 时实心为品牌色、其余为中性。框只认图标自己身上的 `data-tone`，放在语气容器里的无语气框保持中性。
  - 框里的图元不读外层下发的 `--xh-icon-size`，落在按钮、提示条这类统一图元直径的容器里也按自己的档位。
  - 新增覆盖槽：`--xh-icon-frame-size`、`--xh-icon-frame-glyph-size`、`--xh-icon-frame-radius`、`--xh-icon-frame-bg`、`--xh-icon-frame-border`、`--xh-icon-frame-shadow`；框的前景沿用 `--xh-icon-fg`。
  - 可及名与装饰态不因加框改变。
  - 删除：Vue / React 的 `XhIconWrapper`、`XhIconWrapperProps`，Web Components 的 `<xh-icon-wrapper>` 与 `XhIconWrapperElement`，Headless 的 `connectIconWrapper`、`iconWrapperAnatomy`、`iconWrapperKeyboard`、`iconWrapperMeta` 与 `IconWrapperApi`、`IconWrapperProps`、`IconWrapperTranslations`，皮肤子路径 `@xihan-ui/styles/icon-wrapper.css`，覆盖槽 `--xh-icon-wrapper-*`，以及 `data-scope="icon-wrapper"`。

  迁移：把底座的三个轴搬到图标自己身上，`variant` 改名 `frame`。

  ```vue
  <!-- 之前 -->
  <XhIconWrapper variant="subtle" tone="brand" size="lg">
    <XhIcon :icon="FolderIcon" />
  </XhIconWrapper>

  <!-- 之后 -->
  <XhIcon :icon="FolderIcon" frame="subtle" tone="brand" size="lg" />
  ```

  Web Components 把 `<xh-icon-wrapper variant="subtle"><span data-xh-part="root"><xh-icon>…</xh-icon></span></xh-icon-wrapper>` 换成 `<xh-icon frame="subtle">…</xh-icon>`。原先不写 `variant` 的 IconWrapper 是中性淡底，对应 `frame="subtle"`。覆盖槽对应：`--xh-icon-wrapper-size` → `--xh-icon-frame-size`、`--xh-icon-wrapper-glyph-size` → `--xh-icon-frame-glyph-size`、`--xh-icon-wrapper-radius` → `--xh-icon-frame-radius`、`--xh-icon-wrapper-bg` → `--xh-icon-frame-bg`、`--xh-icon-wrapper-shadow` → `--xh-icon-frame-shadow`、`--xh-icon-wrapper-fg` → `--xh-icon-fg`。

- 93beb41: 滑动指示器改量排布位、位置交给 transform。Segmented 的滑块沿 offsetParent 链量选中段相对根的位置，祖先带缩放（对话框进场）时不再跟着缩小偏位；段或根变尺寸、段增减、字体加载完成都会重量。皮肤以 `transform: translate()` 摆放滑块、只走合成，RTL 下由 `:dir(rtl)` 翻转位移。随之删除导出 `resolveSegmentedIndicator` 与类型 `SegmentedBox`，量测改用内部的共用几何。

  Tabs 的指示条同样改量排布位、位置交给 transform，与标签带平移的 translate 叠加而不互相覆盖；方向缺省从标签带现读，整页 RTL 而没传 `dir` 时不再落错。

  Anchor 的指示条同样改量排布位、位置交给 transform；连接层不再写内联的 `inset-*` 与尺寸，改写私有槽 `--xh-_anchor-indicator-x / -y / -w / -h`，皮肤按排布取主轴那两支；目录或链接变尺寸、链接增减、字体加载完成都会重量。

  NavigationMenu 的指示条同样改量排布位、位置交给 transform；连接层改写私有槽 `--xh-_navigation-menu-indicator-x / -y / -w / -h`，列表或入口变尺寸、入口增减、字体加载完成都会重量。

- a567d6f: LoadingBar 收尾不再按固定毫秒猜淡出何时结束：冲到 100 之后等根节点上真实的淡出过渡播完才归零收起，作者改了皮肤的淡出时长槽 `--xh-loading-bar-fade` 也对得上（此前机器固定等 200ms，皮肤缺省淡出 120ms，改长淡出时条子会在淡出途中先缩回左边）。

  - `fadeDuration` 保留，含义改为淡出时长：给了就写进 `--xh-loading-bar-fade`；不给按退场令牌 `--xh-motion-duration-exit`（此前缺省 200ms）。没有在播的淡出过渡（例如没装皮肤）时即刻收尾。
  - 删去导出 `LOADING_BAR_FADE_DURATION`；`resolveLoadingBarFadeDuration` 没给或给了非有限数时返回 `undefined`（此前退回 200）。
  - 机器事件 `after.fadeDuration` 改名 `FADE.DONE`。根部件新增 `id`。

- e842984: Marquee 新增暂停开关与暂停状态，悬停与聚焦暂停缺省开启。

  - 新增部件 `autoplay-trigger`（Vue / React `XhMarqueeAutoplayTrigger`，Web Components `data-xh-part="autoplay-trigger"`，须写为 `<button>`）：窗口行尾的单图标按钮，指针、键盘与触屏都能停住滚动（WCAG 2.2.2）。可及名随状态切换为下一步的动作（`Pause scrolling` / `Resume scrolling`），`data-state` 投影 `running` / `paused`；不给内容时皮肤画暂停 / 播放图标。减弱动效与打印下随轨道一起收起。
  - 暂停状态改由状态机持有：新增 `defaultPaused`、`translations`、`onPausedChange`（Vue `paused-change` 与 `update:paused`，Web Components `paused-change` 事件与 `setPaused()` 方法）；`paused` 变为受控属性，给了它，暂停开关只通知、由作者写回。新增导出 `marqueeMachine`、`MarqueeSchema`、`MarqueePausedChangeDetails`。
  - `connectMarquee(props, normalize)` 改为 `connectMarquee(service, normalize)`，与其余带状态机的组件一致；`MarqueeApi` 新增 `paused`、`setPaused` 与 `getAutoplayTriggerProps`。
  - `pauseOnHover` 缺省由关改为开，要关掉须显式写 `false`（Web Components 写 `pause-on-hover="false"`）。指针或焦点停在暂停开关上不计入悬停 / 聚焦暂停，按下「继续」即刻恢复滚动。
  - 皮肤新增覆盖槽 `--xh-marquee-trigger-inset`、`--xh-marquee-trigger-bg`、`--xh-marquee-trigger-bg-hover`、`--xh-marquee-trigger-bg-active`、`--xh-marquee-icon-size`；开关压在走动的内容上，底取不透明的面，悬停 / 按下走同一承载面的不透明阶梯。`marquee.css` 因开关的定位、面、图标与减弱动效 / 打印规则增至 6362 字节，并引入动作控件配方。

- dc4e305: 轻提示并入通知：Toast 整个组件删除，同一种「到期自行消失的消息」只剩一个 Notification，用 `preset` 区分两种形态。`card`（缺省）是主动推送的两层卡片，`toast` 是刚才那个操作的一句结果。两种预设的缺省值由 Headless 的 `NOTIFICATION_PRESETS` 统一给出，三端读同一份：

  | 缺省值            | `card`                       | `toast`                                              |
  | ----------------- | ---------------------------- | ---------------------------------------------------- |
  | `placement`       | `bottom-end`                 | `bottom`                                             |
  | `max`（每个落位） | 5                            | 3                                                    |
  | `gap`             | 16                           | 12                                                   |
  | `duration`        | 5000                         | 4000                                                 |
  | `stacked`         | 不叠                         | 叠成一摞，指针或焦点进入即展开，整摞计时一并按住     |
  | `pauseOnPageIdle` | 关闭                         | 开启                                                 |
  | 卡片排版          | 两列网格，叉钉在右上角（sm） | 一行，叉排在行尾（xs），有悬停能力时悬停或聚焦才显现 |

  原 Toast 的能力都在轻提示预设里：加载环与语气字形交叉淡变、`loading` / `promise`、行内动作、倒计时条、叠放与展开、页面闲置暂停、`max` 与 `dedupe`。叠放从轻提示专有变成通知的开关，卡片也可以 `stacked`。旧名一律不保留，没有转发别名。

  ## 服务

  ```ts
  // 之前
  import { createToastService } from "@xihan-ui/vue";
  const toast = createToastService({ placement: "top" });

  // 之后
  import { createNotificationService } from "@xihan-ui/vue";
  const toast = createNotificationService({
    preset: "toast",
    placement: "top",
  });
  ```

  React 与 Web Components（`@xihan-ui/web-components/services`）同样改法。句柄的方法（`create` / `update` / `dismiss` / `info` / `success` / `warning` / `danger` / `loading` / `promise` / `pauseAll` / `resumeAll` / `setConfig` / `dispose`）不变；语气快捷方法的第一个参数仍是标题。

  | 旧                                                                   | 新                                                                                        |
  | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
  | `createToastService(options)`                                        | `createNotificationService({ preset: 'toast', ...options })`                              |
  | `ToastService` / `ToastServiceOptions`                               | `NotificationService` / `NotificationServiceOptions`                                      |
  | `ToastCreateOptions` / `ToastMessageOptions` / `ToastPromiseOptions` | `NotificationCreateOptions` / `NotificationMessageOptions` / `NotificationPromiseOptions` |
  | `ToastTranslationsSource`（React）                                   | `NotificationTranslationsSource`                                                          |
  | 服务选项 `toastTranslations`                                         | `translations`                                                                            |
  | 服务选项里没有的 `stacked` / `duration` / `pauseOnPageIdle` 缺省     | 现在都可以在创建时改写，缺省随预设                                                        |

  ## 组件

  | 旧                                                                                                                                    | 新                                                                                                                                     |
  | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
  | `XhToastRoot`                                                                                                                         | `XhNotificationItem`，写 `preset="toast"`                                                                                              |
  | `XhToastIndicator` / `XhToastContent` / `XhToastTitle` / `XhToastDescription`                                                         | `XhNotificationItemIndicator` / `XhNotificationItemContent` / `XhNotificationItemTitle` / `XhNotificationItemDescription`              |
  | `XhToastActionTrigger` / `XhToastProgress` / `XhToastCloseTrigger`                                                                    | `XhNotificationItemActionTrigger` / `XhNotificationItemProgress` / `XhNotificationItemCloseTrigger`                                    |
  | `XhToast*Props`（React）                                                                                                              | `XhNotificationItem*Props`                                                                                                             |
  | `ToastRootSlotProps`                                                                                                                  | `NotificationItemSlotProps`                                                                                                            |
  | `useToast` / `ToastContext`                                                                                                           | `useNotificationItem` / `NotificationItemContext`                                                                                      |
  | `useToastContext`（React）                                                                                                            | `useNotificationItemContext`                                                                                                           |
  | `<xh-toast>`                                                                                                                          | `<xh-notification-item preset="toast">`                                                                                                |
  | Light DOM 作者节点 `data-xh-part="indicator"` / `content` / `title` / `description` / `action-trigger` / `progress` / `close-trigger` | `item-indicator` / `item-content` / `item-title` / `item-description` / `item-action-trigger` / `item-progress` / `item-close-trigger` |
  | 事件 `status-change` / `action`                                                                                                       | 同名；Vue 的 `action` 现在与 React / Web Components 一样带 `{ id }`                                                                    |

  `XhNotificationRoot` / `<xh-notification>` 新增 `preset` 与 `stacked`；`XhNotificationItem` / `<xh-notification-item>` 新增 `preset`，队列交下来的条目自带 `preset`，自己铺卡片时要带上。单独使用的轻提示条目现在缺省在页面转入后台时暂停计时（原 `<xh-toast>` 单用时缺省关闭），写 `pauseOnPageIdle={false}` / `pause-on-page-idle="false"` 回到旧行为。单独摆放、不在叠放的一摞里的轻提示改走面板的进出场（淡入并轻微缩放），叠放档仍从视口边缘推入。

  新增 `XhNotificationItemContent`：标题与说明的文本列，两种预设都用它包住 `item-title` 与 `item-description`。

  ## Headless

  | 旧                                                                                                 | 新                                                                                                                                              |
  | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
  | `toastMachine` / `ToastSchema` / `ToastApi`                                                        | `notificationItemMachine` / `NotificationItemSchema` / `NotificationItemApi`                                                                    |
  | `connectToast`                                                                                     | `connectNotificationItem`                                                                                                                       |
  | `toastAnatomy` / `toastKeyboard` / `toastMeta`                                                     | `notificationAnatomy` / `notificationKeyboard` / `notificationMeta`                                                                             |
  | `resolveToastDuration(loading, duration)`                                                          | `resolveNotificationDuration(loading, duration, preset)`                                                                                        |
  | `resolveToastId`                                                                                   | `resolveNotificationItemId`                                                                                                                     |
  | `TOAST_DURATION` / `TOAST_GAP` / `TOAST_MAX` / `TOAST_PLACEMENT`                                   | `NOTIFICATION_PRESETS.toast.duration` / `.gap` / `.max` / `.placement`                                                                          |
  | `NOTIFICATION_GAP` / `NOTIFICATION_MAX` / `NOTIFICATION_PLACEMENT`                                 | `NOTIFICATION_PRESETS.card.gap` / `.max` / `.placement`，或 `notificationPresetOf(preset)`                                                      |
  | `createToastStackController` / `ToastStackController` / `ToastStackControllerOptions`              | 删除：叠放由 `notificationMachine` 的 `stacked` 接管，展开状态进了机器（`STACK.EXPAND` / `STACK.COLLAPSE`，Esc 收起）                           |
  | `resolveToastServiceItem` / `ResolvedToastServiceItem` / `ToastServiceDefaults`                    | 删除：服务条目按 `ResolvedNotification` 解析，缺省值取 `notificationPresetOf`                                                                   |
  | `ToastTone` / `ToastStatus` / `ToastPlacement` / `ToastPauseSource` / `ToastPressedPart`           | `NotificationTone` / `NotificationStatus` / `NotificationPlacement` / `NotificationPauseSource`（多一个 `'stack'`） / `NotificationPressedPart` |
  | `ToastRecord` / `ToastOptions` / `ToastTranslations`                                               | `NotificationRecord` / `NotificationOptions` / `NotificationTranslations`                                                                       |
  | `ToastStatusChangeDetails` / `ToastActionDetails`                                                  | `NotificationStatusChangeDetails` / `NotificationActionDetails`                                                                                 |
  | 事件 `TOAST.DISMISS` / `TOAST.ACTION` / `TOAST.PAUSE` / `TOAST.RESUME` / `TOAST.RESET`             | `ITEM.DISMISS` / `ITEM.ACTION` / `ITEM.PAUSE` / `ITEM.RESUME` / `ITEM.RESET`                                                                    |
  | `getRootProps` / `getIndicatorProps` / `getContentProps` / `getTitleProps` / `getDescriptionProps` | `getItemProps` / `getItemIndicatorProps` / `getItemContentProps` / `getItemTitleProps` / `getItemDescriptionProps`                              |
  | `getActionTriggerProps` / `getProgressProps` / `getCloseTriggerProps`                              | `getItemActionTriggerProps` / `getItemProgressProps` / `getItemCloseTriggerProps`                                                               |
  | `createFeedbackServiceController` 的 `idPrefix` 选项                                               | 删除：条目 id 统一由队列生成                                                                                                                    |
  | 全局配置文案桶 `translations.toast`                                                                | `translations.notification`（`region` 与 `close`）                                                                                              |

  ## 样式

  `@xihan-ui/styles/css/toast.css` 子路径删除，轻提示的皮肤在 `css/notification.css` 里按 `[data-preset='toast']` 分支。

  | 旧                                                                                                          | 新                                                                                                                           |
  | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
  | `[data-scope='toast'][data-part='root']`                                                                    | `[data-scope='notification'][data-part='item'][data-preset='toast']`                                                         |
  | `[data-scope='toast'][data-part='group']`                                                                   | `[data-scope='notification'][data-part='group'][data-preset='toast']`（叠放时另带 `data-stacked`，展开时带 `data-expanded`） |
  | `[data-scope='toast'][data-part='<部件>']`                                                                  | `[data-scope='notification'][data-part='item-<部件>']`                                                                       |
  | `--xh-toast-bg` / `-border` / `-shadow` / `-radius` / `-fg`                                                 | `--xh-notification-item-bg` / `-border` / `-shadow` / `-radius` / `-fg`                                                      |
  | `--xh-toast-px` / `-py` / `-gap` / `-font-size` / `-leading`                                                | `--xh-notification-item-px` / `-py` / `-gap` / `-font-size` / `-leading`                                                     |
  | `--xh-toast-inline-size`                                                                                    | `--xh-notification-item-w`                                                                                                   |
  | `--xh-toast-inset` / `--xh-toast-layer`                                                                     | `--xh-notification-inset` / `--xh-notification-layer`                                                                        |
  | `--xh-toast-title-*` / `--xh-toast-description-*`                                                           | `--xh-notification-title-*` / `--xh-notification-description-*`（后缀不变）                                                  |
  | `--xh-toast-icon-fg` / `--xh-toast-icon-size` / `--xh-toast-indicator-p`                                    | `--xh-notification-indicator-fg` / `--xh-notification-icon-size` / `--xh-notification-indicator-p`                           |
  | `--xh-toast-action-*` / `--xh-toast-close-*` / `--xh-toast-progress-*`                                      | `--xh-notification-action-*` / `--xh-notification-close-*` / `--xh-notification-progress-*`（后缀不变）                      |
  | `--xh-toast-scale-collapsed`                                                                                | `--xh-notification-stack-scale`                                                                                              |
  | `--xh-toast-offset-collapsed` / `-offset-expanded` / `-front-height` / `-height` / `-y` / `-scale` / `-dir` | 删除：叠放测量改写私有槽，不再是可覆盖的公开面                                                                               |
  | 关键帧 `xh-toast-in` / `xh-toast-out`                                                                       | `xh-notification-stack-in` / `xh-notification-stack-out`                                                                     |

  通知新增 `--xh-notification-close-border`，两种预设的叉都认它（原来只有 Toast 有）。z 层级令牌 `--xh-layer-toast` / `--xh-z-toast` 保留原名，它说的是这一层，不是组件。

- 0841437: NumberAnimation 的 `easing` 在每轮起跑时解析一次：认下 CSS 缓动函数串（`ease-out`、`steps(4)`、`linear(...)` 等，按 CSS 的曲线播放），认不出的写法在起跑处报错，不再按匀速播放。此前写成 `easing="ease-out"` 一类、实际按匀速播放的，现在按 CSS 的曲线播放；要保持匀速写 `linear`。
- 8c23872: NumberAnimation 的缺省节奏改按数值角色取令牌，与图表里的数字同一口径：不写 `duration` / `easing` 时，首次滚动（挂载、换起点之后的那一轮）按入场档走（`--xh-motion-duration-reveal`、`enter-strong`），换目标按更新档走（`--xh-motion-duration-morph`、`continuous`）；此前缺省是线性 1000ms，同页的 KPI 匀速滚、环形图合计却减速。屏幕外不再空转：首次滚动时根节点不在视口里就停在起点，进了视口再从头滚；换目标时不在视口里直接落到终值。

  破坏性：删除导出 `NUMBER_ANIMATION_DURATION` 与 `resolveNumberAnimationDuration`（缺省时长不再是一个常量）。要固定时长照旧写 `duration`。

- d74d171: Segmented 并入 RadioGroup：删除 Segmented 组件，改用 `RadioGroup` 的 `variant="segmented"`。两者都是 `radiogroup` / `radio` + `aria-checked`、都随表单提交，Segmented 的 props 只比 RadioGroup 多 `loop` 与 `block`，这两个随之并入 RadioGroup。不留兼容别名。

  **删除（破坏性）**

  - Headless：`connectSegmented`、`segmentedMachine`、`segmentedAnatomy`、`segmentedItemQuery`、`segmentedKeyboard`、`segmentedMeta` 与 `Segmented*` 全部类型；`translations` 里的 `segmented` 键。
  - Vue / React：`XhSegmentedRoot`、`XhSegmentedItem`、`XhSegmentedItemIcon`、`XhSegmentedItemText`、`XhSegmentedIndicator`、`XhSegmentedHiddenInput`、`useSegmented`、`useSegmentedContext`、`useSegmentedItemContext` 及对应 props / 上下文类型。
  - Web Components：`<xh-segmented>` 与 `XhSegmentedElement`。
  - 样式：`@xihan-ui/styles/segmented.css` 与全部 `--xh-segmented-*` 组件槽。

  **迁移**

  - `<XhSegmentedRoot …>` → `<XhRadioGroupRoot variant="segmented" …>`，`collection`、`value` / `defaultValue`、`disabled`、`readOnly`、`invalid`、`required`、`name`、`orientation`、`dir`、`loop`、`block`、`tone`、`size` 原样沿用；`XhSegmentedIndicator` → `XhRadioGroupThumb`（部件名 `thumb`，避开行首单选圆圈 `indicator`），`XhSegmentedItemIcon` / `XhSegmentedItemText` → `XhRadioGroupItemIcon` / `XhRadioGroupItemText`。
  - 隐藏输入改为每个条目一份原生 radio（与 RadioGroup 其余形态相同），不再写整组那一份 `hidden-input`；只传 `collection` 时由组件铺出。
  - Web Components：`<xh-segmented>` → `<xh-radio-group variant="segmented">`，滑块写 `data-xh-part="thumb"`，条目用 `<div data-xh-part="item">` 而不是原生 `<button>`（按钮会把 Enter 翻成点击）。
  - 组件槽：轨道 `--xh-segmented-bg / -border / -radius / -track-padding` → `--xh-radio-group-track-*`，段 `--xh-segmented-item-*` → `--xh-radio-group-segment-*`，滑块 `--xh-segmented-indicator-*` → `--xh-radio-group-thumb-*`，段内图标 `--xh-segmented-icon-size` → `--xh-radio-group-icon-size`。

  **键盘统一到 APG 的单选组（破坏性）**

  - segmented 形态按 Enter 不再选中、不再进按压面，Home / End 不再跳到首末段：单选组只有方向键在组内移动、Space 选中当前项。RadioGroup 原有形态的键盘不变。
  - 未传 `dir` 时左右方向键按祖先链上的书写方向翻转（原 RadioGroup 缺省按 ltr），整页 rtl 而组件没传 `dir` 时方向键跟着视觉顺序走。

  **RadioGroup 新增**

  - `variant="segmented"`：一条淡底轨道（surface 圆角）里首尾相接的段，选中段由新部件 `thumb`（`XhRadioGroupThumb`）标出——白色抬起面，写了 `tone` 时换实心语气面；只有换段时才滑，首次落位、窗口缩放、换上正式字体的重量直接到位（`data-instant`），liquid 档由前后沿两支弹簧推着走。段坐在淡底承载面上悬停 200 → 按下 300、只换面不缩放，不投影 Action Control 配方；这一形态不画行首圆圈、缺省横排，`label` 部件视觉隐藏只作可及名，一行排不下时折行。RTL 下滑块位移乘 `--xh-direction-sign`。
  - 新 props：`loop`（方向键尽头是否回绕，缺省 true）、`block`（segmented 形态撑满行宽、各段等分）。`orientation` 没传时随形态取缺省：list / card 竖排，segmented 横排。
  - 新部件 `item-icon`（`XhRadioGroupItemIcon`）：条目文字前的图标位，对读屏隐藏，直径随尺寸档、颜色随条目；节点新增 `icon` 字段，只传 `collection` 时自动铺出。三种形态都可用，卡片与带说明的列表行里图标自成一列。
  - connect API 新增 `variant`、`measure()`、`getThumbProps()`、`getItemIconProps()`；Headless 导出 `radioGroupItemQuery` 与类型 `RadioGroupRefs`、`RadioGroupThumbRect`。
  - 新增组件槽 `--xh-radio-group-icon-size`、`--xh-radio-group-track-*`、`--xh-radio-group-segment-*`、`--xh-radio-group-thumb-*`。

- dcade8f: SideNav 的分组改成合法的列表结构。原先 `group` 渲染成 `<li role="group" aria-labelledby>`，组内的 `item` / `branch` 直接挂在这个 li 里：外层 `<ul>` 的直接子节点多了一个 role=group（axe `list`），组内的 `<li>` 父节点又不是列表（axe `listitem`），读屏既念不出列表项数，也念不对分组。现在 `group` 仍是上一层列表里的一条 `<li>`，不再带 `role` 与 `aria-labelledby`；新增部件 `group-list`（`<ul>`），放在 `group-label` 之后，组内的行挂在它里面，由它以 `aria-labelledby` 指向组标题，读屏念作「标题 + 列表」。不写 `role="group"`：列表项的父节点只能是列表，把 role=group 挪到 ul 上同样会拆散组内的行。搜索时整组收起、折叠态的标题淡出与细分隔、方向键走位与成员收集都不变；新结构下标题与行的落位、宽度、间距与计算样式都与原来一致。

  - Headless：anatomy 新增 `group-list`；新增 `api.getGroupListProps({ value })`；`getGroupProps` 不再输出 `role` / `aria-labelledby`。
  - Vue / React：新增 `XhSideNavGroupList`（React 另有 `XhSideNavGroupListProps`），分组身份取自所在的 `XhSideNavGroup`，不用写 `value`；放在分组外直接报错。
  - Web Components：新增作者角色 `data-xh-part="group-list"`，分组身份认所在的 `group`。
  - 样式：`group-list` 与 `list`、`branch-content` 同一副列表排法（flex 纵排、`--xh-side-nav-gap`、无 UA 缩进与外边距），`--xh-side-nav-gap` 多了一个消费部件。

  迁移：在每个分组里，把 `group-label` 之后的条目包进一层 `group-list`。

  ```vue
  <XhSideNavGroup value="main">
    <XhSideNavGroupLabel value="main">常用</XhSideNavGroupLabel>
    <XhSideNavGroupList>
      <XhSideNavItem>…</XhSideNavItem>
      <XhSideNavBranch value="users">…</XhSideNavBranch>
    </XhSideNavGroupList>
  </XhSideNavGroup>
  ```

  React 写法同上（`<XhSideNavGroupList>` 包住组内的 `XhSideNavItem` / `XhSideNavBranch`）。Web Components：

  ```html
  <li data-xh-part="group" value="main">
    <div data-xh-part="group-label">常用</div>
    <ul data-xh-part="group-list">
      <li data-xh-part="item">…</li>
    </ul>
  </li>
  ```

  直接调 headless 的作者：分组 li 照旧取 `getGroupProps({ value, members })`，新加的 ul 取 `getGroupListProps({ value })`；依赖 `[data-part='group'][role='group']` 的自定义样式或测试改认 `[data-part='group-list']`。

- e89fbe5: Skeleton 刚加载完时不再当场收起：骨架让出版面、原地盖在真实内容之上淡出，播完才收起；挂载时就已加载完的直接收起。

  **破坏性**：`connectSkeleton` 的签名由 `(props, normalize)` 改为 `(service, normalize)`，新增 `skeletonMachine` 与 `SkeletonSchema`。直接使用 `@xihan-ui/headless` 的调用方需先用 `skeletonMachine` 创建服务再连接：

  ```ts
  const service = createService(skeletonMachine, {
    props: () => props,
    runtime,
  });
  const api = connectSkeleton(service, normalize);
  ```

  Vue、React 与 Web Components 组件的用法不变。

- deb0560: Spinner 新增 `delay`（毫秒，默认 0）：挂载后等够时长才露面，请求在这之前回来、转圈被卸掉时它从头到尾不出现。等待期间 root 投影 `data-state="hidden"`，皮肤以 `visibility: hidden` 藏起整块并保留位置、读屏读不到；露面后为 `data-state="visible"`，不再回到等待，等待途中把 `delay` 改成 0 即刻露面。

  破坏性（Headless）：Spinner 改由状态机驱动，新增 `spinnerMachine`、`SpinnerSchema`、`SpinnerState`，`connectSpinner(props, normalize)` 改为 `connectSpinner(service, normalize)`；`SpinnerApi` 新增 `visible`。直接调用 `connectSpinner` 的使用者先用 `spinnerMachine` 建 service 再接线。三个适配器的公开 props 只多了 `delay`。

- d7a2dc7: 时间列的约束收进一份共享算子，时间选择器、时间范围选择器、日期选择器与日期范围选择器的时间列共用。

  - 新增 `timeColumns` / `timeColumnsFor`：按精度、小时制、按单位的步进（`timeStep: { hour?, minute?, second? }`）与 min / max 生成每列的可选值。时的步进按 24 小时制的真实小时取，12 小时制下的显示值与上下午列随之换算。
  - 新增 `resolveTimeStep(step?: TimeStep)`：三个单位各自落定，写坏的值回退为 1。
  - 新增逐值可选性的上下文 `TimeUnavailableContext`（已选的时、分，所属日期，区间的端）与判定签名 `TimeUnavailablePredicate`；`isTimeItemUnavailable` 把时格按 24 小时制换算后交给判定，`timeUnavailableValue` 给出这份换算。
  - 新增 `timeBoundsOnDate`：min / max 带时间段时，与它同一天的那一天取它的时间段作界，界外的日子整天不可选；`laterTimeBound` 取两个下界中较晚的那个。
  - 删除 `timePickerColumns`、`timePickerColumnsFor`、`timePickerItemValue`、`TIME_PICKER_STEP` 与 `TimePickerColumnsOptions`，改用上面的 `timeColumns`、`timeColumnsFor`、`timeItemValue` 与 `TimeColumnsOptions`（入参 `step: number` 改为 `timeStep: TimeStep`）；`resolveTimeStep` 的入参由分钟数改为 `TimeStep`、返回三个单位的步进。`TimePickerColumn` 与 `TimePickerColumnUnit` 保留，与新的 `TimeColumn`、`TimeColumnUnit` 同一类型。

  迁移：`timePickerColumns({ step: 15 })` 写成 `timeColumns({ timeStep: { minute: 15 } })`；`resolveTimeStep(15)` 写成 `resolveTimeStep({ minute: 15 }).minute`。

- e7da287: TimePicker 的步进按单位取，逐格判定带上已选的时。

  - 删除 `step`，新增 `timeStep: { hour?, minute?, second? }`：时、分、秒各有步进，各单位缺省 1；时的步进按 24 小时制的真实小时取，12 小时制下的显示值与上下午列随之换算。Web Components 的 attribute 由 `step` 改为 `time-step`，写 JSON 对象（`time-step='{"minute":15}'`），也可通过 property 传对象。
  - `isTimeUnavailable` 的签名改为 `(value, unit, context)`：时列的 value 恒按 24 小时制给出（12 小时制下也换算成真实的时），`context` 带这份值里已选的时（24 小时制）与分，写得出「9 点只能选 30 分以后」；`date` 与 `index` 在本组件恒为 `null`。
  - api 的 `step: number` 改为 `timeStep`（三个单位都已落定的步进）。

  迁移：`step={15}` 写成 `timeStep={{ minute: 15 }}`（Vue `:time-step="{ minute: 15 }"`，WC `time-step='{"minute":15}'`）；12 小时制下按显示值判定时列的 `isTimeUnavailable` 改按 24 小时制的值判定。

- 098f198: TimeRangePicker 的步进按单位取，逐格判定改收上下文。

  - 删除 `step`，新增 `timeStep: { hour?, minute?, second? }`：时、分、秒各有步进，各单位缺省 1；时的步进按 24 小时制的真实小时取，12 小时制下每一端按自己落在上午还是下午排时列。Web Components 的 attribute 由 `step` 改为 `time-step`（JSON 对象）。
  - `isTimeUnavailable` 的签名由 `(value, unit, index)` 改为 `(value, unit, context)`：端号挪进 `context.index`，`context` 另带这一端已选的时（24 小时制）与分；时列的 value 恒按 24 小时制给出。
  - api 的 `step: number` 改为 `timeStep`（三个单位都已落定的步进）。

  迁移：`step={15}` 写成 `timeStep={{ minute: 15 }}`；`(value, unit, index) => …` 写成 `(value, unit, { index }) => …`。

- 7fe8b46: Timestamp 相对时间自动刷新、支持时区与全部语言，也认将来时态：

  - 相对型不给 `now` 时自动刷新：文字只在跨过分钟、小时、天的边界时才变，就只在那一刻刷新；页面隐藏或元素离开视口时暂停，回来时立即补一次。新增 `refreshInterval`（毫秒）改成固定间隔，给 0 不刷新；它是停留时长，不受减弱动效影响。
  - 新增 `timeZone`（IANA 时区名）：按那个时区的墙钟显示，`datetime` 带上该时区的偏移量；不带偏移量的 `value` 串也按这个时区解读，认不出的时区落 `invalid`。
  - 用词与缺省日期写法改由 `Intl.RelativeTimeFormat` / `Intl.DateTimeFormat` 按 `locale` 给出，任何语言都可用。显示文本随之变化：英文 datetime 为 `08/11/2026, 09:30:05`，中文日期为 `2026/08/11`、相对说法为 `30分钟前`，一分钟以内为该语言的「现在」（`now` / `现在`）。
  - 相对说法认将来的时刻（`in 5 minutes` / `5分钟后`），离现在三十天及以上才退回绝对日期。
  - `TimestampTranslations` 新增 `justNow`，可换掉一分钟以内的说法；组件新增 `translations` prop，全局配置的 timestamp 文案随之生效。

  破坏性变化（headless）：Timestamp 改由状态机驱动，新增 `timestampMachine`；`connectTimestamp` 的第一个参数由 props 对象改为 `service`（`createService(timestampMachine, …)`），与其余组件同形。`formatRelativeTime` 的 `locale` 参数改为必填并新增可选的 `justNow`，将来的时刻不再返回 `undefined`；`toTimeDate`、`formatTimePattern`、`timestampMachineStamp` 各新增一个可选的 `timeZone` 参数。

- f359e57: Toast 与 Notification 删除固定退场窗口 `removeDelay`（Web Components 的 `remove-delay` 属性、三端服务选项与 Headless 导出 `TOAST_REMOVE_DELAY` 一并删除）。卡片进入 dismissing 后改为等根节点上真实的退场动画播完再转 unmounted，与 Dialog、Drawer 同一套 Presence；减弱动效下退场只剩 120ms 淡出，同样等它播完。要调整退场时长，覆盖 `--xh-motion-duration-exit`，或在 `xihan.overrides` 层改写卡片部件的 `animation-duration`。
- 984d31e: Toast 叠放的收拢比例令牌化：新增 `--xh-motion-scale-stack`（每往后一层保留的比例，缺省 0.95，减弱动效下为 1），后层按层深逐层收拢改由皮肤计算；减弱动效下层与层只靠位移分开，不再缩放。堆叠控制器只把层深写进私有槽，`--xh-toast-scale-collapsed` 回到作者覆盖槽的本分（此前由脚本写成内联样式，作者改不动）。`createToastStackController` 删去 `scaleFactor` 选项，要改收拢比例覆盖 `--xh-motion-scale-stack`。
- 0d07820: Truncate 的展开改由独立的 `trigger` 部件承担，并新增中间省略。

  破坏性：开了 `expandable` 后文字盒子（root）不再是按钮——不再带 `role="button"`、`tabindex`、`aria-expanded`，点文字与在文字上按 Enter / Space 都不再展开。展开交互移到文字盒子之后的一颗原生按钮上（Action Control 文字档，ghost、sm），`aria-controls` 指回文字盒子，真被裁了（或已铺开）才出现，否则 `hidden` 不占位；root 的 `data-state` 仍只在能展开时写。Vue / React 开了 `expandable` 时自动铺出这颗按钮，与文字盒子并排交给外层排版，透传属性落在文字盒子上（Vue 设 `inheritAttrs: false`）；按钮内容可由 Vue 的 `trigger` 插槽、React 的 `trigger` prop 换掉，载荷为 `{ open, triggerLabel }`。Web Components 需要作者写一个 `<button data-xh-part="trigger">` 与 root 并排：留空时元素按展开态写入缺省文案，写了内容原样保留。按钮文案走新增的 `translations`（`expand` / `collapse`，缺省 `Show more` / `Show less`），也接全局配置的 `truncate` 分桶。Headless 新增 `getTriggerProps`、`triggerLabel`，`TruncateTranslations` 新增两键，root 新增 `id`。

  新增：`position`（`end` | `middle`，默认 `end`）。`middle` 只对单行生效：真被裁且收着时 root 投影 `data-position="middle"` 与 `data-middle-text`（压好空白的整段文字），皮肤用两个伪元素各画一半——前一半末尾收省略号、后一半反向排露出结尾，原文照旧排着但不上色，溢出照它量、读屏照它念；强制色下退回末尾省略。新增导出类型 `TruncatePosition`（Vue / React 另导出 `TruncateTriggerSlotProps`）。truncate.css 的体积基线随中间省略与按钮规则上调。

- 1c6f692: GradientText 并入 Typography：渐变字是行内文字的一档形态 `variant="gradient"`，删除 GradientText 组件。

  - `TypographyVariant` 新增 `gradient`。文字前景透明、品牌渐变裁进字形；写了 `tone` 时两端取该语气的主色与压深一档；`data-contrast="more"` 作用域、系统高对比、强制色与打印下退回实色文字。
  - 两端颜色与走向改由 text 部件上的覆盖槽表达：`--xh-typography-gradient-from`、`--xh-typography-gradient-to`、`--xh-typography-gradient-direction`（任意 `<angle>` 或 `to <边或角>`，缺省 `to right`）。
  - 删除：Vue / React 的 `XhGradientText`、`XhGradientTextProps`，Web Components 的 `<xh-gradient-text>` 与 `XhGradientTextElement`，Headless 的 `connectGradientText`、`gradientTextAnatomy`、`gradientTextKeyboard`、`gradientTextMeta` 与 `GradientTextApi`、`GradientTextDirection`、`GradientTextProps`、`GradientTextTranslations`，皮肤子路径 `@xihan-ui/styles/gradient-text.css`，覆盖槽 `--xh-gradient-text-from` / `--xh-gradient-text-to`，以及 `data-scope="gradient-text"`。

  迁移：渐变字写成 Typography 的行内文字，放在 `XhTypographyRoot`（`<xh-typography>`）里。

  ```vue
  <!-- 之前 -->
  <XhGradientText
    from="#f97316"
    to="#ec4899"
    direction="to-bottom-right"
    tone="brand"
  >组件库</XhGradientText>

  <!-- 之后 -->
  <XhTypographyRoot>
    <XhTypographyText
      variant="gradient"
      tone="brand"
      style="--xh-typography-gradient-from: #f97316; --xh-typography-gradient-to: #ec4899; --xh-typography-gradient-direction: to bottom right"
    >
      组件库
    </XhTypographyText>
  </XhTypographyRoot>
  ```

  React 写法相同，`style` 传 `{ '--xh-typography-gradient-from': '#f97316', … } as CSSProperties`。Web Components 把 `<xh-gradient-text><span data-xh-part="root">…</span></xh-gradient-text>` 换成 `<xh-typography><div data-xh-part="root"><span data-xh-part="text" variant="gradient">…</span></div></xh-typography>`，两端颜色与走向同样写在 text 节点的 `style` 上。`direction` 的八个档位对应 `to right`、`to left`、`to bottom`、`to top`、`to bottom right`、`to bottom left`、`to top right`、`to top left`。

- 4730ff9: 值类填充不再改变尺寸。Progress 线形的填充铺满轨道，按比例往行首平移、由轨道裁掉，进度变化只走合成，不重排也不重绘；不定进度改为固定宽度的一段平移往复。range 不再由连接层写内联 `inline-size`，改写私有槽 `--xh-_progress-value`（0–1 的比例），自带整套皮肤的使用方改为读这个槽。

  LoadingBar 的进度段同样铺满轨道、按比例平移，末端亮边随之落在露出的前端；range 改写私有槽 `--xh-_loading-bar-value`。减弱动效下作者写进 `--xh-loading-bar-speed` / `--xh-loading-bar-fade` 的时长不作数、退回令牌：平移立刻到位，收尾的淡出保留减弱档的 120ms。

  FileUpload 的传输进度条按同一方式推进，填充不再改宽度。

  Toast 与 Notification 的倒计时条不再缩宽度，改为裁切从行尾往行首收起（共享关键帧 `xh-countdown` 随之改写），RTL 下从左往右收；减弱动效下按秒分段走，段数由连接层写进私有槽 `--xh-_toast-progress-steps` / `--xh-_notification-progress-steps`。

  `loading-bar` 皮肤因补上 RTL 下的反向平移与减弱动效两段时长规则，体积由 1989 涨到 2377 字节（去注释压空白后），单份体积基线随之重落。

- 0edc0ba: Watermark 新增状态机 `watermarkMachine`，承载两件副作用；`connectWatermark` 随之改为 `connectWatermark(service, normalize)`，与其余组件同一种接法（原先的 `connectWatermark(props, normalize)` 不再保留）。

  - 防篡改：删掉水印的根节点会被原位放回，改写它的 `data-scope` / `data-part` / `data-state` / `data-fullscreen` 或内联的图样变量会被改回当下 props 算出的值；观察器由机器效应挂在根节点与它的父节点上，组件卸载时先撤，正常卸载不受影响。防的是直接动 DOM 的抹除，不是访问控制。
  - `image` 除 `data:image/` 内联图片外，也接受 http(s)、`blob:` 与相对路径的地址：按匿名跨域取回、画进 canvas 转成内联 PNG 再进图样，取回之前只印文字；跨域地址须带 `Access-Control-Allow-Origin`，否则拒载或 canvas 被污染，这张图不印并报一条诊断。`javascript:` 等其余协议一律不收。
  - 新增 `fullscreen`（三端同名）：印子固定铺满整个视口、压在模态与轻提示之上，根节点投影 `data-fullscreen` 且不再建层叠上下文；层号经 `--xh-watermark-layer` 覆盖，缺省取 `--xh-layer-tooltip`。

  皮肤 watermark.css 涨在全屏档的固定铺满与层号规则上，体积基线随之重落。

### Minor Changes

- 513fb62: Accordion 首帧不播开合：挂载时已经展开或收起的条目，内容与箭头投影 `data-instant`，直接呈现，不再在页面载入时播一遍展开 / 收起动画（收起项此前会闪过一段内容收起）；某一项第一次开合（用户操作或受控值改写）起撤掉标记，按动效走。
- 292ce8c: AI 披露面与同族对齐：

  - Reasoning 缺省形态由 `subtle` 改为 `outline`（描边 + surface 底，与 ToolCall、Approval、QuestionFlow 一致），缺省尺寸由 `sm` 改为 `md`；要回到淡底卡片写 `variant="subtle"`，要紧凑写 `size="sm"`。
  - Reasoning 与 ToolCall 的内距改用与 Accordion / Collapsible 同一把尺：sm 12 / 12、md 16 / 16、lg 20 / 20（此前 8 / 4、12 / 8、16 / 12），四个披露面的触发条在同一档位下等高。

- 0ca6153: Alert 新增 `banner`：把提示改成页面顶部的横幅，贴着页面或容器的边铺满整行，不取圆角，只在朝向页面内容的块尾画一道 `--xh-border-default` 描边；面、语气、实时区语义与关闭都与页内提示相同。根投影 `data-banner`。它是放置而不是面的形态，所以不走 `variant`，也不是打包缺省值的 `preset`。
- 61fb20f: Alert 关闭补上退场：先淡出，再把占位从整块高度收到 0（内缩与描边一起收掉），下方内容随之平移上来，播完连接层才给根写 `hidden`（此前关闭即 `hidden`，下面的内容整块跳上来）。退场途中根带 `inert`，关闭钮与作者操作不再响应；减弱动效下收占位瞬时完成，淡出照常。

  - 根部件新增 `id`：机器在收起前按它量下整块高度，写进内联私有槽，并等根上的退场动画播完再藏起。
  - 机器新增 context `rendered` / `exitBlockSize` 与事件 `ROOT.RENDERED`。
  - 新增皮肤关键帧 `xh-alert-collapse`（收占位，登记为布局动画例外）；皮肤体积基线随之上调。
  - Web Components 的根显隐改照连接层给的 `hidden`。

- de0d2ce: Anchor 点了目录项平滑滚动时，锁住高亮直到滚动真正停稳：逐帧读滚动位置，动过之后几帧不再变即解锁，一直没动过（目标本在视野里、或减弱动效下瞬移）则多等十几帧。此前固定锁 1000ms，长距离滚动还没到、锁已经松开，途中扫过的区块会把高亮冲掉。机器事件 `after.scrollLock` 改名 `SCROLL.SETTLE`。平滑滚动按滚动目标所在的作用域判断减弱动效。
- ba1275b: Approval 判定在途的环改接加载环家族配方：`footer` 投影 `data-xh-loading-ring` 与 `data-loading`，环画法与 Spinner 环档一致（此前是 1em、1px、无轨道的小环），直径取所在尺寸档的图标档；在途开始与落定时环按 `micro` 淡入淡出，不再一出现就转、一落定就消失。`--xh-approval-loading-duration` 照旧控制转速。
- 354bc2f: Approval 新增 `requireReason`（Web Components 属性 `require-reason`）：用户拒绝时必须写明理由。备注空着（或只有空白）就按拒绝钮或 Escape，不发判定，焦点移到备注框，备注框带 `aria-invalid` 与 `data-invalid`、描边换成无效色；写上理由再按即拒绝，理由随载荷的 `note` 发出。只拦人手按的这两条路：超时、卸载兜底与宿主的 `deny()` 照常落地，没渲染备注框时也照常拒绝。开启后备注框的名字取 `translations.reason`（新增，默认 `Reason for denial`）并带 `aria-required`。API 新增 `reasonMissing`；外观槽新增 `--xh-approval-note-border-invalid` 与 `--xh-approval-note-ring-invalid`（聚焦时焦点环也换成无效色）。
- cca626f: Approval 新增部件 `pending-indicator`（Vue / React `XhApprovalPendingIndicator`，Web Components `data-xh-part="pending-indicator"`）：待决时在右上角显示一颗呼吸的圆点，颜色随语气、缺省取警示色，判定落定即收起；不占作者排的版面，对读屏隐藏，减弱动效下静止，打印时隐藏。根节点随之成为定位基准（`position: relative`）。
- a7e9fbe: Avatar 载入改为交叉淡变：图片载好时回退内容浮在图片之上原地淡出、与图片的淡入同时进行，播完才藏起，中间不再露一拍底色。新增 `fallbackDelay`（毫秒，默认 `AVATAR_FALLBACK_DELAY` = 300）：载入中回退内容等过这段才露面，图片在这段里载好就直接出图，缓存命中与虚拟列表回收行时不再闪首字母；没有 src 或载入失败时回退内容立即露面。回退节点带上 scope 派生的 id；Web Components 的显隐改照连接层的 `hidden`。
- 17b8e12: BackTop 补上进出场：滚过线时按钮弹出（`xh-pop-in`），退回线内时先播完 `xh-pop-out`、根上才写 `hidden` 收起（此前出现与消失都是硬切），退场途中不接指针。按钮新增 `id`，机器按它等退场动画、接液态面；Vue / React 两端改用由 useId 派生的 scope，服务端与水合两侧同号。
- d7e3c59: Breadcrumb 的折叠位改为可操作：新增 `ellipsis-trigger` 部件（Vue / React `XhBreadcrumbEllipsisTrigger`），是一枚键盘可达、读屏可读的按钮（可及名 `translations.ellipsis`，缺省 Show full path），按下即就地展开完整路径，省略位收起，焦点落到第一条展开出来的链接上。`ellipsis` 不再 `aria-hidden`，展开后带 `hidden`；触发器不写内容时皮肤画一枚省略号字形。connect 新增 `expanded`、`expand()` 与 `collapsedRange(count)`，headless 新增纯函数 `breadcrumbCollapsedRange`。

  Web Components 的 `max-items` 开始生效：作者把完整路径逐层写成部件、在首层之后放一个装着触发器的省略位，元素收起中间层并在展开后放出来；紧跟在被收起层或已展开省略位后面的分隔符由皮肤一并收起。

  皮肤 breadcrumb.css 涨在折叠位触发器的家族映射、兜底字形与分隔符的收起规则上，体积基线随之重落。

- c48171d: 新增呼吸动效：共享关键帧 `xh-breathe`（明暗与缩放起伏，峰值在 42%）与 `xh-breathe-halo`（外扩光环），令牌 `--xh-motion-loop-breathe`（3600ms）、`--xh-motion-ease-breathe`（正弦式缓入缓出，原语 `--xh-ease-sine-in-out`）、`--xh-motion-scale-breathe` 与 `--xh-motion-scale-halo`（减弱档归 1）；`@xihan-ui/motion` 的 `easing.sineInOut` 与 `motionEasings.breathe` 同源。

  Badge 新增 `pulse`（Web Components 为 `pulse` attribute）：圆点档呼吸，表达正在进行、给不出进度的状态（直播、录制、通话中）；光环播 3 轮后停，圆点持续到状态结束；数字角标不呼吸；减弱动效下两者都停，圆点停在满不透明度。badge.css 因此引入共享关键帧，体积基线随之上调。

- d56688e: Button 在途改为与 Clipboard、DownloadTrigger 同一种做法：`indicator` 不再常驻占位（静止时标签左侧不再空一格），而是居中压在钮上、钮宽不变；部件空着时由加载环家族配方画一枚环（连接层投影 `data-xh-loading-ring="overlay"` 与 `data-loading`）。进入在途要等一个 `micro` 才起淡，标签、前后缀同刻淡出留位，不到一个 `micro` 就结束的短请求什么都不闪；退出在途不等，环与内容按 `micro` 交叉淡回。作者往 `indicator` 里放了自己的图形时环让位，作者图形按同一节拍淡入淡出并转。示例改用空的 `indicator`。
- 78ec76b: CalendarPicker 与 CalendarRangePicker 新增 `firstDayOfWeek`（0 = 星期日 … 6 = 星期六，与 Heatmap 同一套写法；非整数向下取整后按 7 取模），单独改周首日：表头、每一行的行首与 Home / End 跟着它走，月份名与星期名仍按 `locale`；不给时照旧按 `locale`。Web Components 的 attribute 是 `first-day-of-week`。`week` 粒度仍按 ISO 周成段。

  `buildMonthGrid` 与 `buildWeekDays` 的选项新增 `firstDayOfWeek`；`calendarNavTarget` 的第三个参数放宽为 `WeekStart`（locale 或 ISO 星期序）。

- 03d81f7: CalendarPicker 新增 `maxSelected`（只在 `selectionMode="multiple"` 下生效）：选满后没选中的格子转 `aria-disabled`（仍可聚焦），点击、确认键与公开的 `select` 都加不进去；已选的照旧可以点掉，点掉一个即腾出名额。`setValue` 与受控 `value` 原样收下。非整数向下取整，小于 1 或不是有限数时不设上限。api 新增 `maxSelected`（实际生效的上限，没有时为 `null`）；`isUnavailable` 仍只报界外与作者判定，选满与否不算在内。Web Components 的 attribute 是 `max-selected`。
- e7900a8: CalendarRangePicker 新增 `activeIndex`（`0 | 1`，缺省 0）：为 1 且已有起点时只改终点——起点当锚，点在起点那一天或之后即落终点、起点原样留着；点在起点之前的日子从那一天重新开始挑（它成为新的起点，再点一下落终点）。悬停在起点之后时预览「起点 → 悬停」，焦点格提示这一下是收尾；这一档不进挑到一半的状态，焦点离开网格也不就地收口。Web Components 的 attribute 是 `active-index`。
- 3af3de7: Card 新增整卡可交互形态：

  - `interactive` 加新部件 `trigger`（放在 title 里的原生链接或按钮；Vue / React 的 `XhCardTrigger` 给了 `href` 渲染 `<a>`、不给渲染 `<button type="button">`，路由链接用 `asChild`；WC 作者直接写 `<a data-xh-part="trigger">`）。trigger 的点击区由伪元素铺满整张卡片，可及名与 Tab 位只归它，根上投影 `data-interactive`、不拿焦点也不写 role。
  - 反馈：outline 悬停抬高一档海拔（raised → lifted），按下换到白底阶梯 200；subtle 悬停 200、按下 300；ghost 悬停 100、按下 200。键盘聚焦时焦点环画在整张卡片外沿。脚部叠在点击区之上，里面的按钮照常可点、按下时整卡不换面。新增槽 `--xh-card-shadow-hover`、`--xh-card-bg-hover`、`--xh-card-bg-pressed`、`--xh-card-glint-duration`。
  - `data-material="liquid"` 下，可交互卡片在细指针悬停时描边扫过一道交互光，与 Button 实心钮同一配方。
  - subtle 卡片作为淡底容器向内下发承载面阶梯：放在里面的 ghost / outline 控件悬停与按下改按 200 → 300 换面。

  皮肤涨在可交互形态的三档反馈、点击区与焦点环、交互光与淡底容器的承载面槽上。

- 5dea71a: Carousel 新增 `effect` 换页方式：缺省 `slide` 轨道平移；`fade` 时各张叠放在同一格，新一张淡入、旧一张同时淡出，时长与平移同一档，减弱动效下直接换。`loop` 回绕在 fade 下只是一次淡变；拖拽仍按方向与速度翻页、画面不跟手。fade 一页只放一张，`slidesPerPage` 大于 1 时报错。Web Components 用 `effect` 属性。
- 56ce57b: `carousel` 在 `data-material="liquid"` 下：翻页与播放钮换成液态面（纵向轮播的钮整颗旋转，不挂按住形变），分页点托在一条液态胶囊上，压在任何媒体上都看得清；新增覆盖槽 `--xh-carousel-indicator-group-p`、`--xh-carousel-indicator-group-radius`。三颗控制钮与分页条带上部件 id。standard 档不变。
- 4719d69: Carousel 自动播放看不见就按住：视口滚出可视区或页面切到后台时停表（`pausedBy` 新增来源 `visibility`，`paused` 为真、`autoplayStopped` 不变），看得见了从头计一整个间隔，进度条同口径重走。
- fc40cbe: Carousel 拖拽松手改由弹簧接住松手速度：落点按速度投影 0.2s，轻甩也能翻页，往回甩到起点另一侧则收回原页；翻页后轨道从松手位置带着速度落到目标页，期间投影 `data-animating`、样式层让开过渡。不循环时首末页往外拖越拉越沉（60px 橡皮筋），松手硬弹簧弹回；落定途中再按下从此刻的位置接着拖。

  修正纵向轮播拖拽按 clientX 取坐标；指针被系统收走时不再翻页，弹回原页。状态机新增上下文 `dragBase`、`settleOffset`、`settling` 与 refs `settle`，`DRAG.END` 带 `velocity` 与 `canceled`。

- 687560e: Carousel 的自动起播按根节点判断减弱动效：落在 `data-motion="reduce"` 的容器里时不自己起播（按下播放开关照样播），宿主改写 `autoplay` 时同样按它判断。构造期先按是否配了间隔定初态，宿主提交、拿到根节点后再纠正，仍在首帧绘制之前，一页也不会翻。根部件新增 `id`。
- 157af5d: Carousel：

  - `loop` 下从末页往后翻（或首页往前翻）不再把轨道倒着刷过全部页：轨道继续朝同一方向走一张，首屏（或末屏）的条目临时平移过去接住画面，过渡播完再无动画地归位到真实页（列表投影 `data-snapped`，直到下一次翻页）。按钮、键盘、自动播放与手势松手都走这条路径。
  - 自动播放按住（悬停、聚焦）时进度条回到起点，恢复后与计时器一起从头走满一整个间隔；此前进度条从暂停处续走、计时器却重计，两者对不上。
  - 当前分页点的伸长是尺寸变化，改走 `move` 时长。

- f660e16: `cartesian-chart` 新增注释 `annotations`：画在数据之外、帮读者读数的参照。

  - `line` 参考线、`band` 参考带：`axis` 取 `x`（自变量轴）或 `y`（数值轴），与屏幕方向无关；值计入所在轴的定义域，数据之外的目标值也看得到。参考带垫在数据之下，参考线是结构色的虚线。
  - `point` 标出某个系列的最大、最小、最后一个或指定 x 上的数据（一圈环加值）；`average` 是系列均值处的平均线；`trend` 是最小二乘直线（虚线）或尾随窗口的移动平均（点线，`window` 缺省 3）。它们取所属系列的颜色，随系列淡出与隐藏。
  - 标签缺省写值，与数据标签一起按重要性落位且注释优先；贴着绘图区边缘时翻到线或点的另一侧。
  - 新部件 `annotation`、`annotation-label`，带 `data-kind`（趋势线另带 `data-method`），都 `aria-hidden`；摘要末尾写出参考线、参考带与平均线，新增文案 `referenceLabel`、`averageLabel` 与模板 `annotationSummary`（缺省导出 `defaultCartesianAnnotationSummary`）。
  - 诊断码新增 `chart.annotation-target`：注释指向不存在的系列、不在轴上的类目时按提醒报出，只少画这一条。

- 25ccc68: `cartesian-chart` 新增箱线系列 `mark: 'boxplot'`，另有小提琴画法。

  - `y` 写字段名时同一个 x 上的全部行是一组原始值，按 R-7 求四分位，须线到 1.5 倍四分距以内最远的点，其外为离群点（`outliers: false` 时须线直达两端）；`y` 写成 `{ min, q1, median, q3, max }` 时直接用算好的五数，五个数须依次不减，否则报 `chart.invalid-range`。
  - 新部件 `box`（箱，可聚焦）、`whisker`、`median`、`outlier`：箱铺系列色的淡洗并描出轮廓，中位线加粗，离群点是空心小圆；`box` 上写 `data-style="box|violin"`。
  - `style: 'violin'` 用核密度画出每组分布的对称轮廓，宽度按整个系列里最大的密度归一；要原始值，否则报新诊断码 `chart.violin-raw`。
  - 可及名与提示框按新文案 `boxLabel` 写出五数，数据表五数与离群点各一列（列名 `boxColumns`），锚点落在中位数。

- 52f16f1: `cartesian-chart` 新增刷选。

  - `brush` 取 `x` / `y` / `xy`，缺省 `none`。开启后在绘图区里拖动即刷选（指针是十字，放大后的平移改用缩放条或键盘），拖着时画出框、类目轴取整到首尾类目的整条带，松手派发一次 `onBrushSelectionChange`（Vue `brush-selection-change` 与 `update:brushSelection`，Web Components `brush-selection-change`），载荷是范围 `selection` 与框里的数据 `data`。
  - 范围 `brushSelection` / `defaultBrushSelection` 写法同缩放窗口（定义域里的值，没刷的方向为 `null`），受控时由作者写回。`api.brush` 给出方向、范围与框在绘图区里的矩形，`api.setBrushSelection` 从外部设置。
  - 新部件 `brush`：选中语义的淡底加一圈聚焦色的细边，垫在数据之下；框外的柱、点、K 线与箱线淡出。组件槽 `--xh-cartesian-chart-brush-bg`、`--xh-cartesian-chart-brush-border`。
  - 键盘：Shift + 方向键从锚点起沿自变量刷，每按一次派发一次；Escape 与点一下清掉。
  - 开了刷选时绘图区写 `data-selectable`；绘图区的 `data-touch-axis` 写出缩放与刷选合起来拦下的触屏方向。

- 6dec15e: `cartesian-chart` 新增 K 线系列 `mark: 'candlestick'`。

  - `open` / `high` / `low` / `close` 四个字段，系列 `id` 缺省取收盘字段；自变量轴缺省是类目轴，数值轴盖住最低与最高价、不强制含 0。
  - `style` 缺省 `candle`：新部件 `wick`（影线，最低到最高）与 `candle`（实体，开盘到收盘，十字星至少一像素高）；`ohlc` 是美国线，整根线就是 `candle`。标记上写 `data-trend="rise|fall"` 与 `data-style="candle|ohlc"`，取涨跌色；强制色下涨空心、跌实心。
  - 实体是可聚焦的数据标记：可及名与提示框按新文案 `ohlcLabel` 写出四个价，数据表开高低收各一列（列名 `ohlcColumns`），锚点落在收盘价。
  - 诊断码新增 `chart.ohlc-range`：最低价高于开盘或收盘、最高价低于开盘或收盘。

- 1a821e9: 直角坐标图的数据层可选画在画布上：`renderer: 'svg' | 'canvas' | 'auto'`，缺省 `auto`。

  - `auto`：数据层逐个成节点的标记（柱、点、K 线、箱线……，折线与面积各算一条路径）超过 3000 个时改用画布，以内与 `svg` 完全一样。
  - 画布只画数据层：坐标轴、网格、参考带与十字准线移到画布下面的垫层（新部件 `underlay`），画布是新部件 `canvas`；系列分组、注释、数据标签、激活的点、焦点代理与焦点环、摘要与数据表仍是 SVG / DOM。
  - 颜色从 CSS 来：系列分组里放同部件、同状态、空几何的样式探针，画布逐帧读它们的计算样式——主题与暗色、强制色（画布上画系统色）、打印、纹理、作者对 `--xh-cartesian-chart-series-color` 的覆盖都照样生效；悬停图例时其余系列随分组的 CSS 过渡淡出，画布逐帧跟读。
  - 后备尺寸按设备像素比，浏览器缩放与换屏后重画，打印时按至少 2 倍重画；重绘在宿主提交之后按微任务合并，与 SVG 层同帧。
  - 键盘与读屏不变：绘图区占一个 Tab 位，进来后焦点落在锚点数据的焦点代理上（那根柱、那个点或那根 K 线的 SVG 版本，放回所属系列的分组、叠在画布上）。
  - 画布上不播几何过渡：数据更新、图例切换与缩放直接画终态，画布整体随有无数据淡入淡出。
  - Web Components 侧新增 `renderer` 属性与 `currentRenderer` 只读属性；垫层与画布由元素生成，作者照旧只写空的 `<svg>` plot。

- a85b582: 直角坐标图接受列式数据，百万点的折线、K 线、柱与散点照样跟手。

  - `data` 可以是 `createColumnStore({ fields, columns })` 建的列式数据仓（headless 与三个适配器都转发这个函数及其类型），每个字段一列 `Float64Array`，缺失写 `NaN`，日期写时间戳；系列照常用字段名取列。
  - 列式数据走独立的大数据管线、总是画在画布上：折线与面积按像素列 M4 降采样（尖峰不丢），K 线与柱窄于 3px 时按 2 的幂根一组合并（组按序号对齐），散点按 2px 格稀疏；拾取在有序的自变量列上二分、散点走像素网格；提示框、可及名、键盘与数据表用原始数据。
  - 数据表超过 500 行时按自变量区间聚合成不超过 100 行，表题按新文案 `translations.aggregatedCaption` 注明聚合了多少行；摘要由分块极值直接算。
  - 不支持的写法报 `chart.columns-option`，共用的自变量列乱序报 `chart.columns-unsorted`，整张图不画。
  - 新写法：`xAxis.ordinal`（列式数据按数据点等距排列、跳过休市）、`yAxis.fit: 'window'`（数值轴只按缩放窗口里露出的数据取，两种数据都支持）、柱的 `trend: [from, to]`（按两个字段的涨跌取色，两种数据都支持）。等距排列写在对象数组上、`trend` 与瀑布同写报 `chart.option-conflict`。
  - core 新增诊断码 `chart.columns-option`、`chart.columns-unsorted`、`chart.option-conflict`。

- ef5c1ea: 直角坐标图补齐行情看板要用的写法，大数据的几条主路径进了性能预算。

  - 坐标轴新增 `minSize`（px）：这根轴至少占这么厚，上下叠放的 K 线与成交量写同一个值，绘图区左边对齐；不是非负有限数时报 `chart.scale-param`。viz 的 `layoutAxis` / `solvePlotRect` 对应新增 `minThickness`。
  - 修正：缩放窗口整段落在自变量轴之外（数据还没到、窗口指着已经挤掉的时段）时不再抛错，自变量轴按整条画；viz 的 `domainToWindow` 这时落成贴着那一端的零宽窗口。
  - 刻度格式器按比例尺只建一次，viz 的 `createTimeFormat` 按语言与时区复用、UTC 不再经 Intl 拆字段：时间轴的一次布局快了一个量级，流式每帧与缩放一帧的耗时随之下降。
  - 列式数据的缩放条缩略线改为按列取最低与最高的一遍扫描。

- 942b762: 直角坐标图支持流式数据与时间轴跟随。

  - 图表订阅列式数据仓：`append` / `setLast` / `shift` / `clear` 之后同一帧里的多次推送合成一次刷新（场景、画布、摘要与数据表一起换）；指针停在绘图区里时按原位置重新拾取，准线与提示框跟着指针下面换了的数据走；追加出乱序的时间戳时报 `chart.columns-unsorted`。
  - 新增 `follow` / `defaultFollow`（缺省 true）/ `onFollowChange`：放大后窗口右端贴着数据末端时随新数据右移、宽度不变；用户把窗口拖离末端即停止跟随，拖回或写成 true 恢复（写 true 时一步跳到末端）。对象数组换数据时同样跟随。Vue `v-model:follow` 与 `follow-change`，React `follow` / `onFollowChange`，Web Components `follow` / `default-follow` 属性与 `follow-change` 事件。
  - 放大后 Tab 进来，焦点落在窗口里的第一个数据上，不落在窗外。
  - Web Components 的数据表按位置复用行与单元格、文字变了才写：流式刷新时读屏的浏览缓冲不被整个换掉。

- cecd047: **新增** `cartesian-chart` 组件（直角坐标图），Vue、React 与 Web Components 三端可用：柱与折线共用一根自变量轴与一根数值轴，柱状图、条形图、分组与堆叠柱、折线、面积与百分比堆叠面积都是它的配置。

  - 系列用 `mark` 区分画法，字段名把数据列映射到 `x` / `y`；比例尺按数据推断（类目、时间、数值、对数），有柱时数值轴强制包含 0。
  - 颜色按系列次序取分类色 1–8，`slot` 固定色槽，`tone` 改用语气色；图例切换显隐后幸存系列颜色不变。
  - 提示框缺省按键汇报同一个键上的全部系列（`trigger="axis"`），frosted 材质，画在根内；`activeKey` 受控即可让多张图在同一个键上联动。
  - 绘图区是 `graphics-document`，只占一个 Tab 位，方向键在数据之间移动，折线由焦点代理点承接真实焦点；图例是工具条，按钮 `aria-pressed` 表示显隐。
  - 组件在根内生成视觉隐藏的摘要与数据表；几何量（柱厚上限、线宽、点径、轴标签字体）以 CSS 组件槽为真源，挂载后读取。
  - React 适配器的 SVG 文本属性 `text-anchor` 与 `dominant-baseline` 按 React 写法转换。

- 17d9b4e: `cartesian-chart` 的柱系列新增分箱区间，画直方图。

  - 柱的 `x` 可写成二元组 `[起, 止]`：自变量轴推断为数值轴（或时间轴），定义域盖到最后一箱的止点；柱按区间的真实宽度画，相邻两箱之间留一道表面间隙，宽度不等的箱如实画出。
  - 键的中心与锚点落在箱的正中；提示框、可及名、数据表与摘要把键写成「起 – 止」。
  - 止点不在起点之后时报 `chart.invalid-range`，整张图按规格不合法处理。分箱本身用 `@xihan-ui/viz` 的 `bin()` 或后端算好再给。

- 73703b7: `cartesian-chart` 新增区间、棒棒糖与流图。

  - 柱与折线的 `y` 可写成二元组 `[下, 上]`：柱从下端画到上端浮着（数值轴不再强制含 0），折线只铺一条区间带、不画线，锚点落在带的正中。提示框、可及名与数据表写成「下 – 上」，系列 `id` 缺省取上端字段；区间不参与堆叠，下端高于上端时报 `chart.invalid-range`。
  - 柱的 `shape: 'lollipop'`：新部件 `stem`（细杆）顶一个可聚焦的 `point`；区间时两头各一个点（哑铃），只有上端的点可聚焦。图例与提示框的色标画成圆。
  - 折线堆叠的 `stackOffset` 新增 `silhouette`（以 0 为中线上下对称）与 `wiggle`（流图，层按峰值出现的先后由内向外排）。

- 3d39967: 直角坐标图的数据标签、堆叠合计与线尾标签在数据更新时从旧值滚到新值，与柱的伸缩、线的移动同一个时长和曲线。首次出现的标签等标记长完才淡入，直接写终值；减弱动效与 `animated={false}` 下直接写新值。
- dcde778: 直角坐标图加入数据标签、堆叠合计与线尾标签。

  - 柱系列 `labels: 'inside' | 'end'`：inside 写在柱内居中、字取与色槽配对的前景色；end 写在柱的远端外侧，负值翻到另一侧，堆叠中的段写在段内的远端。放不下、与更要紧的标签重叠时不写。
  - 折线系列 `labels: 'end'` 把数值写在每个点的上方；`endLabel` 在线尾写系列名与末值，末端挤在一起时上下推开，推开的标签用引导线连回线尾。
  - 图级 `totals`：每个堆叠组在整叠外侧写合计，含负值时正负两端各写一个；百分比堆叠不写。
  - 柱端外侧的标签写在绘图区里，数值轴两端各收进一截；线尾标签在右边留出位置。标签只给眼睛看，首次出现等柱长完、笔尖扫到再淡入，所属系列被淡出时一起淡出。
  - 新增部件 `data-label`、`total-label`、`end-label`、`leader-line`；三端都画出场景的前景层。直角坐标图皮肤因标签规则涨约 20%。

- a72c5bb: CartesianChart 的坐标轴新增比例尺与时区：

  - `scale` 新增 `sqrt`、`pow`（指数写 `exponent`，缺省 1）与 `symlog`（对称对数，常数写 `constant`，缺省 1）：数值轴与连续的自变量轴都可以用，跨越正负、含 0 的长尾数据交给 `symlog`。新增类型 `CartesianContinuousScaleKind`。
  - 时间轴的 `timeZone`（IANA 名）：刻度按那个时区的墙上时间排，刻度标签、提示框、可及名与数据表里的日期都按它写。
  - 参数无效（幂指数不是正的有限数、对称对数常数不是正数、时区名无效）时报新增的诊断码 `chart.scale-param`，与其余规格问题一样整张图不画。

- 21e5e7e: `cartesian-chart` 新增散点与气泡系列 `mark: 'scatter'`：看两个量之间的关系与分布。

  - 每行一个点，同一个 `x` 上可以有任意多个点。只有散点时自变量按数据推断为连续轴，两端缺省取整到刻度上，两个方向都画网格；提示框缺省按 `item` 汇报，命中取离指针最近的点。
  - 点的形状缺省随色槽依次取圆、方、菱形、三角……，`symbol` 可指定；图例与提示框的色标画成同一个形状（带 `data-mark="point"` 与 `data-symbol`）。
  - `size` 把一个字段映射到点的面积（半径取平方根），全部散点系列共用一把尺，最大半径等于柱厚上限；大的先画、小的压在上面。连续轴两端收进一截，贴着定义域端点的点也整个落在绘图区里。
  - `jitter` 在类目轴上把点左右散开，偏移以点的身份为种子，重渲染不跳；`datumId` 指定身份字段，数据换序时同一个点落在同一处，过渡里也按它配对。
  - 点本身可聚焦、roving 取 Tab 位，左右键按 x 的次序走，上下键换到另一个系列里 x 最近的点；焦点环按点的大小外扩。
  - 含散点时数据表改为每个数据一行（系列、x、y，有气泡时再加大小），新增文案 `seriesLabel`、`valueLabel`、`sizeLabel`；气泡的缺省可及名与提示框在数值后面补上大小。
  - 修正 `trigger="item"` 时折线命中不到数据点的问题。

- 0b1816a: `cartesian-chart` 的散点新增按值着色 `color` 与根上的色板 `palette`。

  - `color` 把一个字段映射到顺序色阶，全部按值着色的系列共用一把尺；这样的系列不再取分类色（形状照旧随色槽），字段缺失的点取色阶中点。点只用色阶上从 30% 起的一段，最浅的一段压在承载面上看不清。
  - 图例末尾生成色阶：新部件 `legend-scale`、`legend-scale-name`、`legend-scale-bar`、`legend-scale-value`（`data-edge="min|max"`），渐变按点用的同一段画；没有按值着色时整块收起。只有一个系列而有色阶时图例不再收起。
  - `palette`（与热力图同名的十三个色板）把顺序色阶换到基础色板里同名的色相上，起点贴近承载面、终点贴近正文色，亮暗主题下都是值越大越显眼。Web Components 写 `palette` 属性。
  - 连接层在点与提示框的色标上写 `data-seg="low|high"` 与内联 `--xh-_chart-p`，皮肤用一层 `color-mix` 插值；系列分组、图例项与提示框的行带 `data-xh-chart-scale="sequential"`。
  - 新增文案 `colorLabel`；数据表多一列，缺省可及名与提示框在数值后补上颜色对应的值。
  - Chart 家族配方新增顺序色阶的三个锚点私有槽与十三个色板规则，提示框的色标按段插值。

- 1581fda: 直角坐标图新增 `tooltipOrder`（Web Components 属性 `tooltip-order`）：`series` 按图例次序（缺省），`descending` / `ascending` 按数值排提示框里的行，缺失值排在最后；回调里的 `items` 仍按图例次序。
- c86cc04: `cartesian-chart` 的柱系列新增瀑布 `waterfall`。

  - 每一步接在上一步的累计值上浮着，柱上写 `data-trend="rise|fall"`，涨取 `--xh-chart-rise`、跌取 `--xh-chart-fall`；`waterfall.total` 指定小计字段，为真的行从 0 画到当前累计值、保持系列色，它的 `y` 被忽略。
  - 新部件 `connector`：相邻两步之间的细线，与上一步的终点同高，只给眼睛看；缺失的一步不画、不改累计，连接线跨过它。
  - 数据标签与可及名写这一步的增减，小计写累计值；瀑布不参与堆叠。纹理模式、强制色下由纹理与柱的走向区分涨跌。

- c2a25f2: CartesianChart 一步到位的换窗改为补间：键盘 `+` / `−`、鼠标滚轮一格、点缩放条空处、缩放条手柄的方向键与命令式 `setWindow` 按 move 时长补间过去；拖着平移、捏合、触控板连续滑动与刷选照旧跟手。`WINDOW.SET` 事件新增可选的 `step`。减弱动效下直接落到终态。
- 9efa072: `cartesian-chart` 新增缩放与降采样。

  - `zoom` 打开缩放：`x` / `y` / `xy`，缺省 `none`。窗口 `window` / `defaultWindow` 用定义域里的值写两根轴各露出的一段（类目轴写首尾两个类目，连续轴写两端的值，数值轴写 `[下, 上]`，`null` 是整条轴），多张图接到同一份窗口上即联动；变化时派发 `onWindowChange`（Vue `window-change` 与 `update:window`，Web Components `window-change`）。类目轴按窗口露出连续的一段类目；连续轴与数值轴换成窗口对着的定义域，系列与注释按绘图区裁剪（新部件 `clip-path` / `clip-rect`）。
  - 手势：Ctrl（⌘）滚轮以指针为中心缩放，放大后拖动平移，触屏双指捏合、单指平移，只拦能缩放的方向；键盘在绘图区按 + / − 以焦点为中心缩放，焦点走出窗口时窗口跟过去。
  - 竖向图缩放自变量轴时，绘图区下方出一条缩放条：新部件 `zoom-slider`（`role="group"`）、`zoom-track`、`zoom-window`、两个 `zoom-handle`（`role="slider"`，读出窗口那一端对着的类目或值）与轨道里整条轴的缩略线 `zoom-preview` / `zoom-preview-line`。Web Components 侧作者在外壳里放一个空的 `zoom-slider`。新增文案 `zoomLabel`、`zoomStartLabel`、`zoomEndLabel`，组件槽 `--xh-cartesian-chart-zoom-*`。
  - 折线的点比绘图区的像素多一倍以上时按 Largest-Triangle-Three-Buckets 降采样，缩放后只采窗口里的一段；焦点、提示框、摘要与数据表仍是全部数据。

- 0b1442c: Cascader 新增 `filter`，接管搜索的匹配规则：候选是一条可落值的完整路径（`path` 与逐段的 `labels`），检索词已 trim，空串不调用；缺省仍是整条路径的显示名连缀后大小写不敏感包含。新增类型 `CascaderFilter`，`cascaderFilterCandidates` 多收一个可选的 `filter` 参数。Web Components 经 `filter` property 设置。
- ea8043f: Cascader 新增懒加载，与 TreeSelect 同一套契约：节点写 `hasChildren: true` 不给 `children` 即是懒分支，照样算分支、右边开一列；展开路径走到它时由 `loadChildren({ node, path, signal })` 取回直接子项，结果留在组件里并进 `api.collection` 与 `levels`（还没取回时补一个空层）。那一列在途时报 `aria-busy` 并露出新部件 `branch-loading`，失败露出 `branch-error` 与 `branch-retry-trigger`（Action Control text ghost 档，不占 Tab 位；父条目上按 Enter / Space 同样重试），取回空数组即成了叶子。三块由三端在列末自动铺出，文案走新文案 `translations.branchError` / `retry` 与原有的 `loading`。展开路径离开、浮层收起、重试、节点换代与卸载都会中止在途请求，迟到的结果不写回也不发事件。新增 `onBranchLoadStart` / `onBranchLoad` / `onBranchLoadError`（三端事件 `branch-load-start` / `branch-load` / `branch-load-error`）、`api.branchLoadState` / `columnLoadState` / `retryBranch`、`getBranchLoadingProps` / `getBranchErrorProps` / `getBranchRetryTriggerProps`，导出 `isCascaderLazyBranch` / `resolveCascaderCollection` / `findCascaderNode` 与相关类型；`cascaderSearchCandidates` 不再把没取回的懒分支当叶子候选。`api.collection` 改为有效树（作者的 collection 并上已取回的子项）。样式槽 `--xh-cascader-branch-status-*`。
- ab84e80: Cascader 多选的已选路径在触发器里排成标签，与 Select、TreeSelect 同一套呈现：新增 `tag-list` 部件与 `maxTagCount`（默认 3，其余合成 `+N`），标签与 +N 套库里的 tag、走标签行家族配方与列表动效，文字是整条路径按 `separator` 连缀；触发器外可放带删除钮的标签。标签身份写路径的比较键（`api.tags` 里的 `key`）。新增 `api.tags` / `overflowCount` / `overflowText` / `deselect(path)`、`getTagListProps` / `getTagProps({ value })` / `getTagLabelProps` / `getOverflowTagProps` / `getItemDeleteTriggerProps({ value })`、类型 `CascaderTagMeta` / `CascaderTagProps` 与文案 `translations.deleteItem` / `overflowTag`。Vue / React 新增 `XhCascaderTagList`、`XhCascaderTag`、`XhCascaderTagLabel`、`XhCascaderOverflowTag`、`XhCascaderItemDeleteTrigger`；Web Components 用 `tag-list` / `tag` / `overflow-tag` / `item-delete-trigger` 角色并按元素的 `tags` 渲染，另补 `tags` / `overflowCount` / `overflowText` 读口与 `deselect` 方法。行距槽 `--xh-cascader-tag-list-gap`。
- 31ce42a: Cascader 的占位态按设计真源的占位态一节补齐：首次加载时 `loading` 部件在文案前转一枚加载环（连接层投影 `data-xh-loading-ring` 与 `data-loading`，环走加载环家族配方），此前只是一行静态文字；已有候选时后台刷新保留上一帧，列与搜索候选列表按 `micro` 淡到 `--xh-state-disabled-opacity`，淡的是列不是浮起面。占位不再设最小高，内容多高就多高。破坏性：移除 `--xh-cascader-empty-min-h` 与 `--xh-cascader-loading-min-h`（缺省是字面量 5rem）。
- b07b3f0: 新增 Chart 图表家族配方 `@xihan-ui/styles/chart.css`：标题、视口与绘图区、在途、图例、提示框、色标、焦点环、引导线、空态与加载态，以及它们的强制色与打印分支，由 `recipes/chart.recipe.json` 生成这一份真源，直角坐标图与饼图共用。

  - 两个图表在这些部件上投影 `data-xh-chart-part`（取值与部件名相同），皮肤只留各自的色槽、数据标记与标注。
  - 组件覆盖槽不变：`--xh-cartesian-chart-*` 与 `--xh-pie-chart-*` 写在对应部件上接进配方的私有槽，作者在部件或它的祖先上覆盖都照常生效；三端的计算样式与改动前逐项一致。
  - 两份图表皮肤各自 `@import '../family/chart.css'`，单独引入仍成立；全量入口把配方与其它家族一起在组件皮肤之前内联一次。

- 41a393e: **新增** 图表内核：各图表组件共用的数据身份、详情载荷（`ChartDatumDetails`）、文案（`CHART_TRANSLATIONS`、`defaultChartDatumLabel`、`defaultChartSummary`）、度量读取、键盘意图、提示框落点与共享状态片段。诊断码新增 `chart.*` 一组：缺少可及名、字段不存在、系列 id 重复、系列超过 8 个、分类色与语气色混用、色槽越界、堆叠方式冲突、对数轴定义域非正、柱的基线不在 0、占比含负值。
- 1581fda: 图表首次取数的空态：`pending` 而手里还没有可画的数据时，空态写 `translations.loadingText`（缺省 Loading…）并在文字前转一个圈，空态部件带 `data-state="loading"`；取完仍没有数据才写 `emptyText`。减弱动效与打印下圈停下换成点线。新增组件槽 `--xh-cartesian-chart-empty-gap`、`--xh-pie-chart-empty-gap`。饼图皮肤因此涨约 13%。
- 62a45d3: 图表取数中、还没有可画数据时空态部件里那枚环改接加载环家族配方，不再由 Chart 家族配方另画一份：CartesianChart、PieChart、FunnelChart、RadarChart、GraphChart、HierarchyChart、SankeyChart 的 `empty` 部件在取数时投影 `data-xh-loading-ring` 与 `data-loading`，环的画法、减弱动效与打印下的静止点线环、强制色都由配方给；Chart 家族配方只留环占的那一格（配方源 `loading` 段只剩 `ringSize`）。FunnelChart、RadarChart、GraphChart、HierarchyChart、SankeyChart 的皮肤补上 `family/motion.css` 的引入：此前单独引入这几份皮肤时，空态的转圈与入场淡入没有关键帧可用。
- ddb0797: 图表在颜色不可用或不可靠时改用纹理区分系列：强制色与打印下总是开启，作者在任意祖先上写 `data-xh-chart-patterns` 也会开启。

  - 直角坐标图的柱与面积改用本系列的斜线纹理填充并描出轮廓，折线换成各自的线型（实线、长虚线、点线、点划线……）；饼图的扇区改用本色槽的纹理，「其他」不带纹理。图例与提示框的色标画成同一副纹理与线型，压在色块上的标签改用标签色并描一圈承载面色。
  - 8 种纹理（45° 与 135° 各三档疏密，外加斜向与正向两种交叉）与色槽一一对应，语义系列按声明次序取。纹理定义在绘图区开头的 `<defs>` 里，id 由绘图区的 id 派生，服务端渲染与客户端一致；三端都画出它。
  - 新增 API `patterns`、`getDefsProps`、`getPatternProps`、`getPatternLineProps`，新增部件 `defs`、`pattern`、`pattern-line`；系列分组、扇区、图例项与提示框的行带 `data-xh-chart-pattern`。纹理的方向、线距与线型由 Chart 家族配方给出，门禁核对配方与 headless 的纹理形状逐项相同。

- 659c0e0: 图表入场的细节：折线上的数据点等描线的笔尖扫到才出现；饼图的标签与引导线等扫开的边缘到了才出现，环形中心等整圈扫完再淡入；环形中心的合计首次出现从 0 数上去，数据变化或图例切换时从旧值滚到新值。延迟以入场时长的比例写在私有槽 `--xh-_chart-reveal-at` 上，由样式乘上 `--xh-motion-duration-reveal`，作者改时长、系统开减弱动效时一起缩放；减弱动效下数值直接到终值。数据层的标记多于 1000 个时不做几何插值，只淡入淡出。
- b308aed: 图表播放过渡动画：直角坐标图首次出现时柱沿数值轴从基线长出、折线从头描到尾、面积与点淡入，多个系列按图例次序错开；饼图整圈从起始角顺着扫开，标签与引导线随之淡入。之后的数据变化与图例切换从当前位置插值到新位置：留下的柱原地伸缩、扇区角度随之变化，新增的从基线长出，隐藏的收回基线并淡出后才移除；坐标轴刻度按值对齐，两边都有的刻度滑到新位置，其余淡入淡出。

  新增 `animated` 属性（缺省 true），false 时直接画终态，Web Components 写 `animated="false"`。入场取 `--xh-motion-duration-reveal`（640ms），更新取 `--xh-motion-duration-morph`（400ms），在图或它的容器上改写即可调快慢；系统减弱动效或容器写 `data-motion="reduce"` 时几何直接到位，只保留淡入淡出。视口尺寸变化与字体加载后的重排不播过渡。收场中的标记不进可访问树、不可聚焦。

  共享关键帧新增 `xh-draw`（数据关系组），描线期间折线带 `data-drawing` 与 `pathLength="1"`。

- f06dcb3: 新增勾选标记家族配方 `family/check-mark.css`：勾选格里的勾与半选杠常驻，不再按勾选态生成或撤掉内容；按状态以 opacity 淡变（`--xh-motion-duration-micro`）并从 `--xh-motion-scale-enter` 回到原尺寸（`--xh-motion-duration-nudge`），减弱动效下只剩淡变；勾与半选杠叠成两层遮罩，半选淡出途中保持横杠。

  连接层在画标记的节点上投影 `data-xh-check-mark`（`checked` / `indeterminate` / `unchecked`）与 `data-xh-check-mark-profile`（`box`：节点就是方框；`row`：方框画在整行的 `::before`，标记叠在方框正中）：

  - Checkbox `indicator`、CheckboxGroup `indicator`、Transfer `item-checkbox`、Table `select-all-trigger` / `row-select-trigger` / `column-visibility-trigger`、QuestionFlow 多选题的 `item-indicator` 投影 `box`；
  - CheckboxGroup 与 Transfer 的 `select-all-trigger` 投影 `row`。

  随之对齐的取值：CheckboxGroup 勾中方框的填色与独立 Checkbox 同取保证 3:1 的语气 control 色；CheckboxGroup 全选格禁用时标记取 `--xh-fg-disabled`；Table 三颗勾选框不再把前景换成透明来藏勾，禁用且勾中时显示置灰的勾，与 Checkbox 同一档。GridList 行勾选框的描边、底色补上过渡，勾常驻并按同一副取值淡变。

- 0ac39c5: CheckboxGroup 新增结构形态 `variant`（`list` 缺省 | `card`）与说明行部件 `item-description`。

  - `variant="card"` 把每个条目画成一张可点的描边卡，与 RadioGroup 的 card 形态共用选择卡片家族配方：条目换成 Action Control row 档的 `outline` 形态并投影 `data-xh-choice-card`，根投影 `data-variant`；勾中的卡换品牌淡底（有 `tone` 换语气淡底），描边不换，行首方框照常。全选触发器在两种形态里都是一行。
  - 条目新增投影 `data-readonly`，卡面据此在只读时收回悬停与按下面。
  - 新增部件 `item-description`（`XhCheckboxGroupItemDescription`）：文案下方的说明行，13 / `--xh-fg-muted`；`collection` 的节点新增 `description`，数据驱动时自动铺出这一行。
  - 新增组件槽 `--xh-checkbox-group-card-title-font-weight`、`--xh-checkbox-group-item-description-fg`、`--xh-checkbox-group-item-description-font-size`、`--xh-checkbox-group-item-description-fg-disabled`、`--xh-checkbox-group-item-row-gap`。

- 7e78c25: CheckboxGroup 新增选中数上下限 `min` / `max`。

  - 选满 `max` 时没选的条目报 `aria-disabled` 并投影 `data-disabled`（置灰、点不动），降到 `min` 时已选的条目摘不掉；被下限锁住的已选项照常随表单提交。全选只补到 `max` 为止，已满时再按是全不选（仍保住 `min`）。
  - 约束只落在用户的点选、`toggleValue` 与全选上，程序化的 `setValue` 与初值原样落地；`min` 大于 `max` 或不是非负整数时立即报错。
  - API 与插槽载荷新增 `atMax` / `atMin`，Web Components 元素新增同名只读属性与 `min` / `max` 属性；headless 导出 `resolveCheckboxGroupLimits`、`clampCheckboxGroupValue` 与类型 `CheckboxGroupLimits`。

- 4f4b97b: Citation 新增悬停预览与一处多源轮换：

  - 新增 `previewMode`（`inline` 缺省 / `hover`）。hover 档把预览放进新部件 `positioner`（Vue / React `XhCitationPositioner`，Web Components `data-xh-part="positioner"`），锚定在引用编号旁的悬停卡片接定位引擎、搬到 portal 落点、不推动正文；指针停留 `openDelay`（缺省 700ms）出现，离开编号与卡片 `closeDelay`（缺省 300ms）后收起，卡片开着或刚收起不到 `skipDelayDuration`（缺省 300ms）时指向另一处引用直接接替；焦点落到引用上当场打开，Escape 与卡片外按下收起；触屏交给点按。卡片是 frosted 锚定面板，出现与退场走 `xh-overlay-pop-in` / `xh-pop-out`。另新增 `placement`、`offset`。
  - 行内引用新增 `sourceIds`（Web Components 在 `value` 里写空白分隔的几个 id），与 `sourceId` 只写一个；预览新增部件 `prev-trigger`、`next-trigger`、`preview-index`，在一处多源的几个来源之间轮换，只有一个来源时收起。新增文案 `citations`、`previousSource`、`nextSource`。
  - 新增导出 `CITATION_DEFAULT_PLACEMENT` 与类型 `CitationPreviewMode`、`CitationRefs`、`CitationTriggerTarget`；API 新增 `activeGroup`、`previewMode`、`getPositionerProps`、`getPrevTriggerProps`、`getNextTriggerProps`、`getPreviewIndexProps`、`getPreviewPosition`。
  - 行内引用的 `aria-expanded` 只落在打开预览的那一处（从来源列表打开时同来源的引用都算）。
  - 修正 Vue `XhCitationRoot` 只在首帧读取 props：受控写回与改档此前传不进机器。

- dce47c5: Citation 预览按 surface 级披露展开收起：内容区高度从 0 长到整块（`--xh-motion-duration-expand` + `enter-strong`）、收起时收回 0（`collapse` + `exit`），内缩、描边与它前面那道间距一起动，后面的段落随之平移（此前瞬开瞬关、直接推开后面的段落）。首帧就开着的预览投影 `data-instant` 直接呈现；减弱动效下瞬时完成。

  - 收起的那一份先播完收回才写 `hidden`，途中带 `inert`；换来源时旧的收起、新的展开同时进行。
  - 机器新增 context `shownSourceId` / `leavingSourceId` / `moved` / `previewBlockSizes` 与事件 `PREVIEW.MEASURED` / `PREVIEW.LEFT`；预览露面与收起前量下内容区高度，连接层写进内联私有槽。
  - 皮肤新增关键帧 `xh-citation-preview-expand` / `xh-citation-preview-collapse`（登记为布局动画例外）；根改为纵向 flex 排列，预览的盒模型改为 content-box 并裁掉溢出。皮肤体积基线随之上调。

- 0ed99b4: **新增** `Citation` 组件（引用来源）：Vue、React 与 Web Components 同时支持行内引用、来源预览、来源列表、方向键导航及完整可访问关系。

  `sources` 与 `@xihan-ui/chat-stream` 的 `SourcePart[]` 结构兼容；URL 来源也可携带 `anchors`。新增皮肤约 8 KB，包含预览 surface、引用编号和来源列表样式。

- a594e30: Clipboard 复制钮的写入在途改接加载环家族配方：连接层投影 `data-xh-loading-ring="overlay"`，环压在钮正中、直径取钮的图标档，画法与 Spinner 环档一致（一整圈轨道 + 粗环，此前是 1em、1px、无轨道的小环）。进入在途等一个 `micro` 才起淡，钮里的文字与字形随前景同刻淡出留位；退出在途不再硬切，按 `micro` 交叉淡回。`--xh-clipboard-loading-duration` 照旧控制转速。加载环配方新增私有槽 `--xh-_loading-ring-duration`，供承载者把自己的时长槽接进来。
- ac0d04e: CodeView 新增按语法块折叠：

  - 新增 `blockFolding`：按缩进找出语法块（一行之下缩进更深的连续行，夹在中间的空行算在内），块头那一行的行首出现折叠钮，新部件 `line-fold-trigger` 由组件铺在正文最前面；收起的行带 `hidden`、不占高度，块头的行与正文带 `data-folded`，皮肤在正文后面画一枚省略号；root 带 `data-block-folding`。
  - 折叠集合写块头的行号（随 `startLine`）：`folded` 受控（Vue `v-model:folded`）、`defaultFolded` 非受控（Web Components 属性 `folded` / `default-folded`，逗号分隔），变化经 `folded-change` 报出 `{ folded }`。
  - 行首折叠钮合起来只占一个 Tab 位，上下方向键在看得见的钮之间走，Home / End 到首末；可访问名取 `translations.foldBlock(first, last)`，开合由 `aria-expanded` 表达。
  - 新增导出 `findCodeViewFoldRegions` 与类型 `CodeViewFoldRegion`、`CodeViewFoldedChangeDetails`；API 新增 `foldRegions`、`folded`、`isFoldStart`、`toggleFold`、`getLineFoldTriggerProps`。
  - 外观槽：`--xh-code-view-fold-col`、`--xh-code-view-line-fold-trigger-{radius,fg}`、`--xh-code-view-icon-size`、`--xh-code-view-folded-{gap,fg}`。

- 1a05739: CodeView 的 filename 部件留空时显示根上的 `filename`：此前 Vue / React 的 `XhCodeViewFilename` 不写内容、也没给自己的 `filename` 时渲成空节点，头部条看不到文件名，`pre` 的可访问名指向它也读空。三端现在同一条规则：部件自己的内容与 `filename` 优先，都没有时取根上的；Web Components 在作者没写内容时由元素写上。API 新增 `filename`。
- 7e5a87a: Collapsible 首帧不播开合：挂载时已经展开或收起的内容与箭头投影 `data-instant`，直接呈现；第一次开合（用户操作或受控值改写）起撤掉，按动效走。
- fac80f7: 为 Tree、Listbox、Select、Combobox 与 Transfer 增加 CollectionVirtualizer 正式接线协议；完整集合继续负责键盘、检索、选择与 ARIA 位置，Virtualizer 只裁剪窗口 DOM，并在目标条目挂载后完成焦点交接。
- e0c6499: ColorPicker、ColorField 与 ColorSlider 的值串新增 `oklch` 写法（`format="oklch"`）。

  - 输出形如 `oklch(62.8% 0.2577 29.23)`，半透明时带 `/ a`；明度两位百分数、彩度四位、色相两位，8 位 sRGB 往返不丢一档。
  - 三个组件都能解析 `oklch()`：明度写百分数或 0-1 的数，彩度写数或百分数（100% 即 0.4），色相写角度，透明度跟在斜杠后面；只认空白分隔。工作色在 sRGB 内，超出 sRGB 的值按通道夹回。
  - 不收 HSB 作值串格式：它不是 CSS 颜色写法，写进样式或表单都会静默失效；需要 HSB 数值时读取色器的 `hsva`。此前把 `oklch` 当作未知格式报 `format` 错误的写法现在改为正常工作。
  - headless 导出 `colorRgbaToOklch`、`colorOklchToRgba` 与类型 `ColorOklch`；`ColorFormat` 新增 `'oklch'`。

- b85e63d: ColorPicker 的盒接入字段外壳家族：静息无影、悬停取家族的淡底、聚焦边一律 `--xh-border-control-focus`（不随语气），与同族的下拉选择同一套面；新增 `variant`（outline / subtle / ghost，默认 outline）。字段标签字号不再随档；通道输入框的聚焦边不随语气；吸管钮按浮层白底承载阶梯换面（hover 100 → pressed 200）。
- fcfe307: Combobox 多选时已选项在输入框前排成标签，与 Select 同一套呈现：新增 `tag-list` 部件与 `maxTagCount`（默认 3，其余合成 `+N`），标签与 +N 套库里的 tag，标签里的删除钮不占 Tab 位、按下不夺焦，删完焦点仍在输入框；新增 `api.tags` / `overflowCount` / `overflowText` / `deselect`，文案 `translations.deleteItem` / `overflowTag`。已选项被宿主筛出候选后，标签仍显示选中那一刻的文字。Vue / React 的自动结构在 `multiple` 时直接铺出标签行；手写时用 `XhComboboxTagList`、`XhComboboxTag`、`XhComboboxTagLabel`、`XhComboboxOverflowTag`、`XhComboboxItemDeleteTrigger`，Web Components 用 `tag-list` / `tag` / `tag-label` / `overflow-tag` / `item-delete-trigger` 角色并按元素的 `tags` 渲染。输入框缺省最小宽取 `--xh-control-input-min-w`（`--xh-combobox-input-min-w` 可覆盖），行距槽 `--xh-combobox-tag-list-gap`。
- cba8ed7: Combobox 的占位态按设计真源的占位态一节补齐：首次加载时 `loading` 部件在文案前转一枚加载环（连接层投影 `data-xh-loading-ring` 与 `data-loading`，环走加载环家族配方），此前只是一行静态文字；已有候选时后台刷新保留上一帧，条目与分组标题按 `micro` 淡到 `--xh-state-disabled-opacity`，淡的是内容不是磨砂面。分组标题、空态与加载占位的行内内衬改随尺寸档（此前固定 md），与条目文字对齐。
- d8d731a: Command 打开时已有的结果不再逐条冒出来：每次打开，列表接上条目到达的追踪之前投影 `data-instant`，接上时已在的结果直接呈现；之后因检索串换掉而新露面的一批结果按到达顺序错开进场（`--xh-_stagger-index`，封顶 4 个步长），不再按它在可见结果里排第几。
- b8e4f3b: Command 的占位态按设计真源的占位态一节补齐：
  - 首次加载时 `loading` 部件在文案前转一枚加载环（连接层投影 `data-xh-loading-ring` 与 `data-loading`，环走加载环家族配方）。
  - 在途占位只接管首次加载：清单里已有看得见的命令时列表原样留着、按 `micro` 淡到 `--xh-state-disabled-opacity`（此前是硬切），在途占位让位（此前与列表同屏）；没给清单时库判不出有没有候选，在途即露面，与此前一致。
  - 空态与在途占位的上下内距由 `--xh-space-6` 收到与其它集合同档的 `--xh-space-3`，文字与分组标题由 `--xh-fg-subtle` 改为次要文字 `--xh-fg-muted`。
- 3f07235: ContextMenu 新增整张菜单的 `disabled`，与 Menu 同名同义：右键、触摸长按、菜单键与 Shift+F10 都不再展开，也不拦截浏览器自己的右键菜单；触发区撤下 `aria-haspopup` / `aria-controls` / `aria-keyshortcuts` 并退出 Tab 序列，投影 `data-disabled`；条目全部为 `aria-disabled`，命令式 `setOpen(true)` / `openAt` 不生效；展开或长按计时途中转为禁用即收起（受控时只发收起意图）。Web Components 解禁后条目回到作者各自的禁用声明。
- 98dba99: DateField 新增 `hourCycle`（`12 | 24`，缺省 24，不随 locale 推断）：12 时按 granularity 铺段的时刻段收 1-12，分秒之后多出上下午段（按 a / p 或上下键切换），年月日仍按 locale 排；值仍是 24 小时制的 ISO 串。给了 `segments` 时由段集里有没有 `dayPeriod` 决定，`hourCycle` 不插手。Web Components 的 attribute 是 `hour-cycle`。

  `dateSegmentOrder`、`resolveSegmentSet` 多收一个 `hourCycle` 参数，`DateSegmentOptions` 多出 `hourCycle`；新增类型 `DateHourCycle`。

- d89ab21: DatePicker 新增 `firstDayOfWeek` 与 `maxSelected`，原样交给浮层里的日历：前者单独改周首日（0 = 星期日 … 6 = 星期六，输入行的段序仍按 `locale`），后者限定 `selectionMode="multiple"` 下最多选几个周期，带的日期比上限多的快捷选项同时不可按下。Web Components 的 attribute 是 `first-day-of-week` 与 `max-selected`。
- 68d5143: DatePicker / DateRangePicker 的 `showTime` 小时制缺省改为按 `locale` 推断（没给 locale 时 24），与 TimePicker / TimeRangePicker 同一口径；显式给 `hourCycle` 时照给的。
- 46c59c5: DatePicker 的 showTime 接上与时间选择器同一份时间约束。

  - 新增 `hourCycle`（`12 | 24`，缺省 24，不随 locale 推断）：12 时时间列末位多出上下午列、输入行的时刻段后面多出上下午段，值仍是 24 小时制的 ISO 串；上下午列的名字走新文案键 `translations.dayPeriod`（缺省 `AM/PM`），格上的字按 locale 现译。Web Components 的 attribute 是 `hour-cycle`。
  - 新增 `timeStep: { hour?, minute?, second? }`：时间列按单位取样。Web Components 的 attribute 是 `time-step`（JSON 对象）。
  - 新增 `isTimeUnavailable(value, unit, context)`：时列按 24 小时制给值，`context` 带已选的时、分与这份时间所属的日期（还没有值时是聚焦日）。
  - `min` / `max` 可以带时间段（`'2026-09-28T09:30'`）：日历按日期段收，与它同一天时界外的时刻留在列里、标为不可选（`aria-disabled` + `data-disabled`，家族禁用面），按下不写值、方向键跳过；列长不随所选的日子变。
  - api 新增 `hourCycle`、`timeStep`、`getTimeItemText`、`isTimeItemDisabled`；`DatePickerTimeUnit` 放宽到含 `dayPeriod`；新增 `datePickerTimeModel`、`datePickerNormalizeTime`、`datePickerCalendarBound`。Vue / React 的 `TimePanel` 按 `getTimeItemText` 填字，Web Components 新增只读属性 `timeColumns`，时间格内容为空时由元素填字。
  - 皮肤：不可选的时间格选中标记跟着降级，强制色下换 GrayText。

- 7560ab4: DateRangePicker 新增 `firstDayOfWeek`（0 = 星期日 … 6 = 星期六），原样交给浮层里的范围日历：只改表头、行首与 Home / End，两组段位的段序仍按 `locale`。Web Components 的 attribute 是 `first-day-of-week`。
- 4cb8645: DateRangePicker 新增一体化时间 `showTime`（只在 `granularity=day` 下生效）。

  - 两端都升格为不带时区的 `YYYY-MM-DDTHH:mm[:ss]`：两组段位带上时刻段，浮层里起止各多出一组时间列，选完日期不收起，由新部件 `confirm-trigger` 收口。`timeZone` 仍只决定「今天」。
  - 新增部件 `column-group`、`column-group-label`、`time-column`、`time-item`、`confirm-trigger`，列与格与 DatePicker 的时间部件同名，一端的外壳与小标题与 TimeRangePicker 同名，按 `index`（0 起点、1 终点）归属。Vue / React 新增 `XhDateRangePickerTimePanel`（起止两组整组自动铺）与 `XhDateRangePickerConfirmTrigger`；Web Components 由作者写两组 `data-xh-part="column-group"`（`index` 属性区分），新增只读属性 `timeColumnGroups`，时间格内容为空时由元素填字。
  - 新增 `timeGranularity`（`'minute' | 'second'`，缺省 minute；不扩展 `CalendarGranularity`）、`hourCycle`（`12 | 24`，缺省 24）、`timeStep`、`isTimeUnavailable`（`context.index` 是哪一端、`context.date` 是这一端的日期），与时间选择器共用一份约束；`min` / `max` 可以带时间段，同一天界外的时刻标为不可选。起止落在同一天时终点列早于起点时刻的格自动不可选；两端按日期时间比先后，终点早于起点即整份标为不合法。
  - 新增 `defaultTime: [string, string]`：只点日期时给还没有时刻的那一端补上对应时刻；快捷选项同样是「日期拼上这一端此刻的时刻」。
  - 新增 `activeIndex`（`0 | 1`，可受控，配 `onActiveIndexChange` / Vue `update:activeIndex` / Web Components `active-index-change`）：从终点那组段位展开（点它或在它上面按 Alt+ArrowDown）为 1，其余为 0；为 1 且已有起点时日历只改终点。Web Components 的 attribute 是 `show-time`、`time-granularity`、`hour-cycle`、`time-step`、`active-index`，`defaultTime` 与 `isTimeUnavailable` 只能走 property。
  - 文案新增 `startTime`、`endTime`、`hour`、`minute`、`second`、`dayPeriod`；`DateRangePickerValueSource` 放宽到含 `'time'`。
  - 导出 `compareDateRangeEnds`、`dateRangePickerShowTime`、`dateRangePickerTimeGranularity`、`dateRangePickerDefaultTime`、`dateRangePickerJoinTimes` 与相应类型。
  - 皮肤：`date-range-picker.css` 新增两组时间列（外壳、小标题、列、格与选中对号、禁用面）与确认钮的样式，连同强制色与手机档的补丁，去注释压空白后由 18033 字节涨到 29203 字节。

- 84d0111: Descriptions 新增列表之前的头部：`header`（一行）、`title`（左侧标题）、`extra`（右侧操作或状态）三个部件。头部排在根之外——根常写成 `dl`，里面只能放成对的 `dt` / `dd`：Vue 写进 `XhDescriptionsRoot` 的 `header` 插槽，React 经 `header` 传入，Web Components 写成 `root` 的前一个兄弟。标题缺省渲染为 `div`，按页面层级用 `as` 换成 `h2` / `h3`；样式为 Surface 内标题（正文字号、半粗），头部与列表的间距随尺寸档。新增公开槽 `--xh-descriptions-header-gap`、`--xh-descriptions-header-mb`、`--xh-descriptions-extra-gap`、`--xh-descriptions-title-fg`、`--xh-descriptions-title-font-size`、`--xh-descriptions-title-font-weight`。皮肤涨在头部三条规则上。Vue 的 `XhDescriptionsRoot` 写了头部时渲染为片段，作者写在根上的 class 与属性仍落在 `dl` 上。
- 88e41b9: Dialog 新增 `draggable`（Web Components 为 `panel-draggable`，避开 HTML 全局的 `draggable`）：指针按住标题栏（header，没写 header 时是 title）即跟手挪走面板，标题栏里的按钮与表单控件照常点，面板四边始终夹在视口内，每次打开从居中落点起。新增 `drag-trigger` 部件（`XhDialogDragTrigger`）：放在 header 里铺满标题栏的透明把手，方向键挪一步、Shift 大步、Enter / Space 回到居中，初始焦点越过它。拖动走 `@xihan-ui/pointer` 的指针会话，位移写成 content 上的私有槽、按 transform 平移，与进出场关键帧叠加，拖过的面板从拖到的位置退场。`DialogTranslations` 新增 `dragTrigger`，`DialogApi` 新增 `offset` 与 `dragging`。
- 41e5a5a: DiffView 新增行评论钩子：

  - 新增 `commentable`：每行正文前出现一颗评论钮（新部件 `comment-trigger`，由组件铺），点它报出 `comment-request`，detail 为 `{ side, line, change, text }`；一组钮只占一个 Tab 位，上下方向键在组内走，Home / End 到首末。指针设备上钮平时透明，悬停到这一行或焦点进了视口时显出来。root 带 `data-commentable`。
  - 新增 `commentLines`（写 `{ side, line }`）：这些行在代码下方、同一个格里铺出评论容器（新部件 `comment-thread`），内容由作者写——Vue 用 `XhDiffViewBody` 的 `comment` 插槽，React 用 `XhDiffViewBody` 的 `renderComment`，Web Components 监听 `comment-mount`（detail 带 `element`）。单栏里删除行落旧侧、其余落新侧，并排按所在的那一侧。
  - 新增类型 `DiffViewLineRef`、`DiffViewCommentRequestDetails`；API 新增 `commentable`、`commentRefAt`、`hasComment`、`getCommentTriggerProps`、`getCommentThreadProps`；文案新增 `commentOn(line, side)`。
  - 外观槽：`--xh-diff-view-comment-col`、`--xh-diff-view-comment-trigger-{radius,fg}`、`--xh-diff-view-comment-trigger-icon-size`、`--xh-diff-view-comment-thread-{max-w,my,p,border,radius,bg,fg}`。

- 9ac5402: DiffView 两处修正：

  - 没写头部时表格的可访问名改用文件路径：此前模型带路径时表格一律 `aria-labelledby` 指向头部，没渲染头部（比如多文件放进折叠面板、路径写在面板标题上）就指向一个不存在的 id，读屏读空。三端现在登记头部是否在场（Web Components 看作者写没写 `header` 角色节点），在场才指过去，否则直接以路径为名。
  - `parseUnifiedPatch` 取够 hunk 头声明的行数就收：`git diff` 的输出以换行结尾，末尾那个空串此前会被当成一行空的上下文，多出一行、行号也跟着多一。

- 1130d5a: Collapsible 与 Accordion 新增内容挂卸：`lazyMount` 让内容第一次展开才挂载（之后收起只隐藏），`unmountOnExit` 让内容在收起动画播完后卸载、再展开时重新挂载，两者合用即只在展开期间存在。content 节点本身始终在场。挂卸判定在 headless（`api.isContentMounted`，适配器传入自己的退场闸门）。Web Components 里内容写进 content 里的一个 `<template>`：解析时不实例化，挂载时克隆、卸载时丢弃；没写模板时卸载只是把节点暂时摘下、挂载时原样放回。
- e927168: DownloadTrigger 的取数在途改接加载环家族配方：连接层投影 `data-xh-loading-ring="overlay"`，环压在钮正中、直径取钮的图标档，画法与 Spinner 环档一致（此前是 1em、1px、无轨道的小环）。进入在途等一个 `micro` 才起淡，钮里的文字与兜底下载字形随前景同刻淡出留位；退出在途不再硬切，按 `micro` 交叉淡回。`--xh-download-trigger-loading-duration` 照旧控制转速。破坏性：移除关键帧 `xh-download-trigger-content-hide`（文字的隐去改由过渡承担）。
- 6ec16fd: Drawer 新增 `resizable`：新增 `resize-trigger` 部件（`XhDrawerResizeTrigger`，role=separator），落在朝向页面的那条边上，拖动它或聚焦后用方向键推面板厚度（Shift 大步、Home / End 推到上下限），推向页面那一侧变厚，从右往左排版时把手与方向一起翻。厚度夹在 `minPanelSize`（缺省 160）与 `maxPanelSize` 之间且不超出视口或所在容器；`panelSize` / `defaultPanelSize` / `onPanelSizeChange`（Vue 另有 `v-model:panel-size`，Web Components 派发 `panel-size-change`）走受控与非受控，没调过时按 `size` 档绘制。拖动复用对话框机器里的指针会话，步长与 Resizable 同一档；调过的厚度写进 content 的私有槽，压过 size 档。`DrawerTranslations` 新增 `resizeTrigger`，`DrawerApi` 新增 `panelSize` 与 `resizing`。
- c7e7375: FieldArray 新增在指定位置插入 `insert(index, item?)`，Web Components 补上命令式方法。

  - `insert(index, item?)`（Vue 插槽作用域 / React 函数式 children 的 `insert`）：在 `index` 处插入一行（取整后夹到 0 到行数之间，等于行数即追加），后面的行往后挪；给了 `item` 就用它作这一行的数据，缺省由 `createItem` 造。与 `add` 同受 `max` 与禁用、只读约束；新行拿一个没用过的行号，前后各行的号不动；嵌在 Form 里时后面各行的值、规则与错误随之后移。
  - `ITEM.ADD` 事件新增可选 `index` 与 `item`；headless 导出 `fieldArrayInsertIndex`。
  - Web Components 元素新增 `setValue()`、`add()`、`insert()`、`removeItem()`、`move()`、`moveUp()`、`moveDown()` 方法，与另外两端交出的命令一致（删行叫 `removeItem`：`remove` 是 Element 自己的方法）；`move(from, to)` 可以一步挪到任意位置。

- 3b806b0: FieldArray 的行增删与移动有进退场：首次渲染时已有的行直接呈现，新增的行以 `xh-item-in` 进场，删掉的行由替身在原处以 `xh-fade-out` 淡出（替身里的控件摘掉 id 与表单名，不进表单提交），上移、下移与增删带来的换位沿 `translate` 过渡滑到新位置。行照常按 `items` 渲染、删掉即卸载，写法不变。root 部件在列表动效接上之前投影 `data-instant`，并改为定位元素。
- 6c896a5: FileUpload 的三颗钮改接 Action Control 家族，不再各自手绘：
  - 「选择文件」`trigger` 投影 text 档 `outline`、md：静息描边、悬停白底承载 100、按下 200 与 0.97 按压、焦点环与禁用面由家族给，不再悬停抬 raised 影（`--xh-file-upload-trigger-shadow-hover` 仍可自行加影）；字号改随家族 md 档，新增 `--xh-file-upload-trigger-font-weight`。
  - 逐条删除 `item-delete-trigger` 投影 icon 档 `ghost`、xs：悬停 100 / 按下 200，悬停与按下时字换危险色；钮里的兜底叉按 xs 钮的字形尺画（`--xh-glyph-size-sm`），此前随文字号。
  - 清空 `clear-trigger` 投影 text 档 `ghost`、sm：字号改随家族 sm 档（此前是说明字号），空列表时三态前景一起压淡。
    此前三颗钮悬停落 200、按下落 300，白底承载面上高了一档。
- 520284f: FileUpload 新增粘贴上传、作者准入判定 `validate`、并发上限 `maxConcurrentUploads` 与「取消但保留文件」的 `cancelUpload`。

  - `allowPaste`（默认 `true`，Web Components 属性 `allow-paste`，写 `"false"` 关掉）：焦点在组件里（投放区、选择钮、删除钮）时 Ctrl / Cmd+V 收下剪贴板里的文件，与选择、投放走同一道校验并拦下默认行为；剪贴板里没有文件时不拦截，文字照常粘贴。键盘表新增 `file-upload.kbd.paste`。
  - `validate(file, { files, acceptedFiles })`：在类型与大小校验通过之后、数量上限之前逐个调用，返回拒绝码（一个或一组）即拒收，拒收的文件连同返回的码一起进 `onFileReject`、不占数量名额。只接受同步判定。`FileUploadRejection.reasons` 的类型放宽为 `FileUploadRejectCode[]`（内建四种原因之外并入作者的自定义码）。
  - `maxConcurrentUploads`（属性 `max-concurrent-uploads`，默认不限）：到了上限的文件状态报 `queued` 排队，前面的传完、失败、被取消或被删除后按列表顺序补上。
  - `cancelUpload(file)`（插槽作用域 / 函数式 children 的 `cancelUpload`，元素方法 `cancelUpload()`）：中止在传或排队中的文件，文件留在列表里，状态落 `canceled`，发出 `onUploadCancel` / `upload-cancel`（不发 `upload-error`），之后不会被列表变化自动拉起，`startUpload` 让它重新开传。
  - `FileUploadStatus` 新增 `queued` 与 `canceled` 两个取值，条目与进度条的 `data-state` 随之投影。
  - Web Components 元素补上 `uploadOf()` 与 `startUpload()` 两个方法，与 Vue 插槽作用域、React 函数式 children 交出的一致。
  - headless 导出 `normalizeMaxConcurrentUploads` 与类型 `FileUploadCancelDetails`、`FileUploadRejectCode`、`FileUploadValidateContext`；Vue 包转发 `FileUploadValidateContext`。

- d611556: Flex 的 `orientation`、`align`、`justify`、`gap` 接受断点对象 `{ base, sm, md, lg, xl }`，与 Grid 同一套档位按视口逐档接管，逐档落 `data-orientation-<档>` / `data-align-<档>` / `data-justify-<档>` / `data-gap-<档>`；Web Components 在特性上写 JSON 对象，写坏了当没写。换档时交叉轴的缺省对齐跟着当档的方向走（竖排拉伸、横排居中），作者显式写的对齐不被换掉：皮肤改由两个私有槽承载对齐，计算结果与此前一致。Headless 新增 `FlexBreakpoint`、`FlexByBreakpoint`、`FlexResponsive`、`FlexTierName`、`FLEX_TIER_NAMES` 与 `normalizeFlexTier`。flex.css 的体积基线随逐档规则上调。
- 4915299: FloatButton 在 liquid 档下把触发器与展开组里的动作结成液态组：展开时动作从触发器里分离，收起时融回，融回落定后展开组才带 `hidden`，其间 `inert`；状态机新增上下文 `merging` 与 refs `liquidGroup`。展开组投影 `data-xh-liquid`，缺省 outline 的触发器与原生动作项在组里只留前景与磨砂，底色、细线、亮边与投影由色块层沿整组外形画；`--xh-float-button-shadow` 接到整组的投影上。
- 162dbd7: FloatButton 展开列表补上收起退场：标准档下条目逆着冒出的次序逐条缩回（`xh-pop-out`，离触发器最远的先走，错开封顶 4 步），列表等它们播完才藏起（此前一收起就硬消失）；退场途中不接指针。液态档照旧由液态组融回；减弱动效下两档都只剩一段淡出，播完藏起。
- 9382c8f: FloatingPanel 进出最大化补上几何过渡：位置与尺寸按指示档（`--xh-motion-duration-move` + `continuous`）补过去，圆角同步收放，描边与投影淡去（此前位置尺寸瞬切，只有投影淡变，圆角与描边硬切）。只在这一段挂过渡：定位层投影 `data-animating`，过渡播完即撤，拖动与改尺寸照旧跟手；减弱动效下即刻到位；最小化与常规之间不补间。

  - 机器新增 context `windowAnimating` / `settledWindowState` 与事件 `WINDOW_STATE.SETTLED`。
  - 最大化时描边改为只撤颜色（`border-color: transparent`）、不撤宽度，进出时盒子不跳一像素。
  - 定位层的 `left` / `top` / `width` / `height` 过渡登记为布局动画例外。

- 0cbb52b: Form 新增字段级接口：`api.dirty` / `isFieldDirty(name)`（相对 defaultValues 按结构比）、`isFieldTouched(name)`（失焦过一次）、`resetField(name)`（只还原一个字段的值、错误与触碰标记）；不提交的校验 `validateAll()` / `validateField(name)` / `validateFields(names)` 返回 `Promise<FormValidateResult>`（`{ valid, errors, stale }`），不触发 onSubmit / onInvalid、不显示错误摘要、不搬焦点，值在校验结束前被改则作废不写回，校验器抛错时拒绝并照常报 onValidationError。规则新增 `deps`：依赖字段一改，本字段在被触碰过（校验时机不是 submit）或正挂着错误时重新校验。`onSubmit` 可返回 thenable：落定前 `api.submitting` 为真、再提交不发生，提交钮带 `aria-disabled` / `aria-busy` / `data-loading`、表单报 `aria-busy`，拒绝经新增的 `onSubmitError`（三端事件 `submit-error`）报出。Vue 的 `@submit` 改为落在 `onSubmit` prop 上以取得返回值，模板写法不变；Web Components 新增 `submitAction` property 承接异步提交，另补 `dirty` / `submitting` 读口与 `validateAll` / `validateField` / `validateFields` / `resetField` / `isFieldDirty` / `isFieldTouched` 方法。新增类型 `FormValidateResult` / `FormSubmitErrorDetails`，错误摘要相关的 `summaryErrors` / `summaryErrorNames` / `summaryErrorCount` / `getSummaryError` 不变。
- 5b2d09a: Form 错误摘要补上退场：改完最后一处错误或重置时，摘要先淡出（途中仍占位、不可交互，条目与条数停在撤下之前那一版），播完才藏起，下方字段不再在打字时瞬间上跳。摘要的 `data-state` 改为跟摘要自身的显隐走（露面 `invalid`，撤下与退场途中 `idle`）。

  `FormApi` 新增 `summaryErrors` / `summaryErrorNames` / `summaryErrorCount` / `getSummaryError`：摘要此刻画的那版错误表；Vue / React 的摘要与摘要条目插槽参数改读它。Web Components 的摘要与条目显隐改照连接层给的 `hidden`。

- 1d51e7f: 新增 `funnel-chart` 漏斗图：看一个流程里各阶段的保留量与逐级转化率。

  - 每行数据一个阶段（`nameField` / `valueField`），按先后排好；宽度与数值成正比。`shape` 取 `trapezoid`（上下两边接着相邻阶段）或 `bar`，`align` 取 `center` / `start`，`direction="up"` 画成金字塔。
  - 颜色取有序色阶，第一阶段最深、逐级变浅，没有图例，阶段名直接标在阶段上；`palette` 换色相。标签缺省 `outside` 跟在各阶段右边，`inside` 写在阶段里（描一圈承载面色，放不下时写到外侧）。
  - `conversion` 取 `previous` / `first` / `none`：转化率写在左侧、落在相邻阶段的交界处；递增的阶段写成大于 100%。隐藏的阶段不画，转化率跳过它重算。
  - 每个阶段是带可及名的 `graphics-symbol`；摘要写首尾、总转化率与流失最多的一步，数据表四列。上下键跟着画面走，金字塔里对调。负值报 `chart.negative-share`。

- c221a15: GraphChart 新增三项：

  - `layout="preset"` 按节点上写的 `x` / `y` 摆放，整体等比缩放进绘图区；有节点缺有限数的坐标时报 `chart.graph-shape`。
  - 连线可写 `label`：画在两端圆心连线的中点（新部件 `link-label`，描一圈承载面色），和节点或名字压住、越出绘图区时不写；数据表多一列关系（新文案 `translations.linkLabel`）。
  - 画布视图可受控：`view` / `defaultView` / `onViewChange`（Vue `v-model:view`，事件 `view-change`），几张图接同一份视图即同步平移缩放；`zoom` 关着时视图不生效。新增类型 `GraphViewChangeDetails`。

  Web Components 侧原先读此刻视图的 `view` getter 改名为 `currentView`，`view` 成为受控的 JS property。

- c292b0f: 新增 `graph-chart` 关系图：看实体之间的连接关系、聚类与层级结构。

  - 数据是节点（`id` / `name` / `group` / `value`）与连线（`source` / `target` / `value`）。节点重复、端点不存在、自环，或树布局下数据不是一棵树，报新的诊断码 `chart.graph-shape`；多于 500 个节点按提醒报新的 `chart.graph-size`，多于 2000 个报错不画。
  - `layout` 取 `force`（缺省，同步跑到收敛，同样的数据得到同样的布局）、`circular`（按分组等角排在圆上）、`tree`（根在最左）、`radial-tree`（根在圆心）；`root` 指定树的根。
  - 节点按分组分配分类色，`value` 经平方根比例尺定面积，连线的 `value` 定粗细，`directed` 画箭头。名字先量再放，互相压住时连线多的节点先放。
  - 悬停节点时它、邻居与连着它的线留着、线换成它的颜色；方向键朝那个方向 45° 锥形里找最近的节点，Home / End 到阅读序的头尾。
  - 力导布局下可以拖动节点（`draggableNodes`，缺省开；不叫 `draggable`，那是 HTML 的原生属性），松手后模拟冷却到收敛；`zoom` 打开平移缩放（Ctrl / ⌘ 加滚轮、拖动空白处、+ / − / 0 键），`api.zoomBy` / `api.resetView` 供外部调用。

- 953239b: GridList 的加载态按占位态的两种相位画：

  - 还没有行、正在取：`loading` 占位投影 `data-xh-loading-ring` 与 `data-loading`，一枚加载环（加载环家族配方）排在文案之前，直径取尺寸档的图标档。
  - 已有行时重新取数：行保留上一帧、按 `micro` 淡到 `--xh-grid-list-row-loading-opacity`（缺省 `--xh-state-disabled-opacity`），取完淡回；此前是一刀切到禁用透明度。
  - 空态与加载态占位排版统一：字号与行内内衬随尺寸档与条目同档、文字取 `--xh-fg-muted`（此前 `--xh-fg-subtle`，那一档留给占位字与禁用标签）、块向内距 `--xh-space-3`；新增 `--xh-grid-list-state-gap` 管环与文案的间距。

- 4f83a46: GridList 的选中标记与 Table、Transfer 统一：同为「页内持久集合 + 行首勾选框」，选中行铺品牌淡底行面（`--xh-bg-brand-subtle` + `--xh-fg-on-brand-subtle`，悬停 20%、按下 28%），方框留作非颜色通道。此前选中行保持透明面、只靠方框表达，与另外两者是两套标记。

  - 新增组件槽 `--xh-grid-list-row-bg-selected`、`--xh-grid-list-row-fg-selected`，与 `--xh-table-row-bg-selected` / `--xh-transfer-item-bg-selected` 同位。
  - `row-selection-indicator` 投影 `data-xh-check-mark` 与 `data-xh-check-mark-profile="box"`，方框里的勾改由勾选标记配方画（与 Checkbox、Transfer、Table 同一副淡变与缩放），皮肤里复刻的那一份删掉。
  - 指针点过之后留下的高亮行（`data-highlighted` 而非 `:focus-visible`）面退回静息：未选中行透明、选中行回到选中面，指针移入仍按悬停那一档。

- cde7c1e: GridList 多选支持 Shift 范围选：Shift + 方向键 / Home / End 移动焦点并把锚点到新焦点行那一段并进选中，Shift + Space 与 Shift + 点击扩到那一行。每一次扩选都从扩选开始前的选中集重算，往回扩即收回；禁用行占着位置但不被收进去；没有锚点时扩选退化成切换这一行。键盘规格表新增 `grid-list.kbd.extend` 与 `grid-list.kbd.extend-select` 两条。
- 288b106: **新增** GridList 网格列表组件：提供可选择行、行主操作和独立行内按钮的 grid/row/gridcell 语义，支持单选、多选、方向键与连打检索；与 Sortable 组合后支持指针和键盘拖动。Vue、React 与 Web Components 三端同时可用。新增皮肤约 6 kB，包含容器、选择标记、行内动作与状态样式。
- 78fa54b: Grid 的每一格新增 `rowSpan`（Web Components 写在 item 节点的 `row-span` 属性上）：1 至 12 的整数，越界与非整数按没写算；与跨列一样接受断点对象 `{ base, sm, md, lg, xl }` 逐档书写，落 `data-row-span` 及逐档的 `data-row-span-<档>`。皮肤经私有槽 `--xh-_grid-row-span` 写 `grid-row-end: span N`，跨几行就占几条行轨道（连同中间的行间距）。Headless 新增 `GridRowSpan`、`GridRowSpanByBreakpoint`。grid.css 的体积基线随逐档规则上调。
- 8b4dba4: 库自有彩色面接入墨色域：Action Control 的实心档（Button、Toggle、Clipboard、DownloadTrigger、FloatButton、BackTop，以及 Approval、DatePicker、Form、Popconfirm、QuestionFlow、Tour 里的实心动作）与 Tag 实心档在根上投影 `data-xh-ink-surface`，Tooltip 的 content 恒投影它；ImageViewer 的 content 声明 `data-xh-ink="light"`，看片层里的控件、焦点环与作者放进来的动作按深色档取值。
- 37ced59: FloatButton 与 BackTop 的触发器投影 `data-xh-liquid`，状态机启动时把它挂进 core 的液态面、停止时撤出：应用写 `data-material="liquid"` 后，两者按下层自动换色调与通透档，不需要额外安装或调用。
- 65e4e09: **变更** Heatmap 并入图表家族，公开部件与键盘表不变：

  - 分档交给图表引擎的分档比例尺：档数给定时有数据的几档等宽分开（结果与原先相同），给了 `thresholds` 时按分界落档；`thresholds` 里有重复或不是有限数的值时剔除并报 `chart.invalid-range`（原先重复的分界会多出一档永远用不上的空档）。新导出 `normalizeHeatmapThresholds`。
  - `palette` 扩到基础色板的十二个色相加 `gray`：red / orange / amber / yellow / lime / green / teal / cyan / blue / indigo / purple / pink。满档取同名色相的 600 档，不再借用语气色——**视觉变化**：`green` / `blue` / `orange` / `red` 原先取 success / info / warning / danger 的 600 档，现在取 green / blue / orange / red 的 600 档；要回到语气色写 `tone`。
  - 详情条与对照条走 Chart 家族配方：详情条由反白改为与其余图表提示框同一副 frosted 材质、overlay 圆角与正文字号（**视觉变化**）；`--xh-heatmap-tooltip-bg` / `-fg` / `-border` 仍可覆盖颜色，`-py` / `-px` / `-radius` / `-shadow` 的缺省值随配方换成 frosted 那一套。
  - 文档分类从「数据展示」迁到「图表」，页面地址不变。

- cd094b8: Heatmap 新增发散色阶、连续色阶与按下事件：

  - 负数不再落进第 0 档：不写 `scale` 时数据里出现负数即按发散色阶，以 `midpoint`（缺省 0）为界，低于中点兑向负向色、高于中点兑向正向色，中点那一格取中性中点色。显式写 `scale="sequential"` 保留原来的口径。发散色阶取数据色的发散三色，组件槽 `--xh-heatmap-diverging-negative` / `-center` / `-positive` 可单独改写，`tone` 与 `palette` 在这一档不生效；打印时负向一侧的环改用点线。
  - 格子、详情与统计新增 `polarity`（`negative` / `positive` / null）与 `percent`，三张网格新增 `scale`；root 投影 `data-scale="diverging"`，格子与对照条投影 `data-polarity`。对照条从负向满档经中点排到正向满档：api 与插槽作用域新增 `legendItems`、`scaleMode`，WC 元素新增同名只读属性，legend-item 部件读取作者写的 `polarity` 属性；两端文字缺省改为两侧最远的数。新增导出 `heatmapLegendEntries`、`heatmapPlaceOf`。
  - `continuous`：着色按数值的确切比例，不按档位取整；档位、打印纹理与可访问名称照旧按档。
  - `onCellPress`（事件名 `cell-press`）：点击一格或焦点在格上按 Enter 时报告那一格，载荷与详情同源，与图表家族的 `onDatumPress` 同一口径；Space 不接，照常滚动页面。Vue 的 `useHeatmap` 追加第三个回调参数。

- ebccae5: Heatmap 悬停补上两处回执：详情条收起不再 `display: none`，与其余图表的提示框一样按家族配方淡入；详情条正在说的那一格投影 `data-highlighted`，描一圈正文色的粗线（新增覆盖槽 `--xh-heatmap-cell-border-highlighted`），扫过一片格子时看得出条说的是哪一格。
- 6ec7ac2: 热力图加上与其余图表同一套数据动效，新增 `animated` 属性（缺省开，Web Components 写 `animated="false"` 关闭）。

  - 首次出现：网格、星期名、月份名与对照条原样在场，有颜色的格子从空格底色填到自己的档位色，按日期先后（矩阵按列先后）一路扫过去。扫描取 `--xh-motion-duration-reveal`，每格的填色取 `--xh-motion-duration-enter`。数据晚于挂载到达（异步取数，或 Web Components 连上之后才赋 `value`）同样播这段填色，三个适配器一致。
  - 数据变化：各格从旧档的颜色过渡到新档，取 `--xh-motion-duration-morph` 与 `continuous` 曲线；只在这一段过渡，根上写 `data-animating`。格子原先常驻的 `background-color` 状态过渡随之撤掉，主题、语气与色板的换色改为一步到位，与其余图表一致。
  - 减弱动效或容器写了 `data-motion="reduce"`：不再逐格扫过去，各格一起淡变填色；数据变化直接换色。
  - 新关键帧 `xh-heatmap-fill` 随热力图皮肤自带；格子在填色途中带 `data-drawing` 与私有槽 `--xh-_chart-reveal-at`。

- 736adcf: 新增 `hierarchy-chart` 层级图：看层级数据中各部分的占比，并逐层下钻。

  - 数据是嵌套的树（`childrenField`），或扁平的行（`idField` / `parentField`）；只取叶子的值，上层是子孙之和，兄弟按值从大到小排。多根、父节点缺失、成环报 `chart.hierarchy-shape`，负值报 `chart.negative-share`。
  - `layout` 取 `treemap`（缺省，`tile` 取 `squarify` / `binary` / `slice-dice`）、`sunburst`、`icicle`（`orientation` 换方向）、`pack`；`depth`（缺省 2）是同时看得见的层数。
  - `colorBy` 取 `branch`（缺省：第一层分支按数据次序取分类色，后代向承载面混色变浅；多于 8 个分支报 `chart.too-many-series`）、`value`（顺序色阶，`palette` 换色相）或 `uniform`。标签先量再放，放不下的交给提示框与数据表。
  - 点有子节点的节点或按 Enter 下钻，Backspace 与旭日图中间的空洞上钻；下钻路径是一组 nav 语境的按钮。`rootKey` / `defaultRootKey` / `onRootKeyChange` 受控或记住下钻的位置，`api.drillTo` / `api.drillUp` 供外部调用。
  - 绘图区是 `role="tree"`，节点是带 `aria-level` / `aria-setsize` / `aria-posinset` / `aria-expanded` 的 treeitem；左右键在兄弟之间、上下键在父子之间走。数据表列出整棵树的路径、数值与占上一层的比例。

- fd0e9da: HierarchyChart 新增色阶图例：`colorBy="value"` 时每个看得见的层一条色阶（名字、低端的值、渐变条、高端的值），颜色在同一层里各自归一所以一层一条；下钻后跟着换，其余着色方式收起。新部件 `legend`、`legend-scale`、`legend-scale-name`、`legend-scale-bar`、`legend-scale-value`，`api.legendScales` 与类型 `HierarchyLegendScale`，新文案 `translations.levelLabel`；Vue / React 新增 `XhHierarchyChartLegend` 并铺进缺省结构，Web Components 作者可写 `<div data-xh-part="legend">`。新增槽 `--xh-hierarchy-chart-legend-gap`、`--xh-hierarchy-chart-legend-scale-gap`、`--xh-hierarchy-chart-legend-scale-width`、`--xh-hierarchy-chart-legend-scale-bar-radius`。

  新增语义令牌 `--xh-chart-legend-scale-width`（色阶渐变条的长度），CartesianChart 与 HierarchyChart 的同名组件槽都缺省指向它，数值不变。

- c699e05: ImageCropper 出图按所见生效，新增水平 / 垂直翻转。

  - 修复：出图原先直接 `drawImage` 裁切矩形，旋转不进导出图、`shape="round"` 也不裁成圆形。新增 `toCanvas(options?)`（Vue / React 插槽载荷、Web Components 元素方法）：裁切矩形、旋转、翻转与圆形外形一并生效，像素取自 image 部件；圆形裁成内切于裁切矩形的椭圆，椭圆外透明；旋转 90° 的倍数时画布宽高互换，其余角度为旋转后的外接矩形。纯函数 `cropToCanvas` 新增 `rotation` / `flip` / `shape` 三个选项，`width` / `height` 量的是旋转之前的那块内容。
  - 新增翻转：`flip` / `defaultFlip` / `onFlipChange`（`{ horizontal, vertical }`，Vue 走 `v-model:flip`，Web Components 属性写空格分隔的轴名 `flip="horizontal vertical"`，事件 `flip-change`），API `flip` / `setFlip()` / `toggleFlip(axis)`。翻转与缩放、旋转一样同时作用在图片与裁切框上，只改呈现，裁切矩形不变；拖动的位移换算同样拆掉翻转。
  - 新增部件 `flip-trigger`（`XhImageCropperFlipTrigger`，Web Components 作者节点写 `axis="horizontal|vertical"`）：原生按钮报 `aria-pressed`，接 Action Control text 档 sm、缺省 outline，翻着时为品牌淡底选中面，带按压通道。文案新增 `translations.flipHorizontal` / `translations.flipVertical`。
  - 方向键改为跟随屏幕方向：图片转了、翻了，框在屏幕上往哪边挪就按哪个键，旋转取最近的直角（此前按图片像素方向走，旋转 90° 后按右键框会往下走）。headless 新增 `screenStepToImage`、`sameCropFlip`、`IMAGE_CROPPER_NO_FLIP`，`CropProjection` 新增可选 `flip`。
  - Web Components 元素新增只读的 `currentFlip` 与 `setFlip()` / `toggleFlip()` / `toCanvas()` 方法。

- 23d878c: Image 载入改为交叉淡变：占位层（模糊小图、骨架）在图片载好或失败时原地淡出，图片在它底下直接落位，模糊小图的揭开不再被打断、中间不露一拍底色；没有占位层时图片照旧自己淡入。回退内容在图片载好时浮到图片之上淡出，播完才藏起。占位层与回退节点带上 scope 派生的 id；Web Components 的显隐改照连接层的 `hidden`。
- 5cc7978: `image-viewer` 在 `data-material="liquid"` 下：工具条、计数、翻页与关闭钮换成液态面，工具条与计数取胶囊形、叉取圆形；前景随墨色域在黑白之间切换，工具条里的钮悬停 / 按下取墨色淡底阶梯。定位层在非透明遮罩下声明 `data-xh-backdrop="dark"`，替被模态设成 inert 的遮罩告诉液态面身后是什么。工具条、计数与各钮带上部件 id。standard 档仍是那层深色纱。
- a99fab9: ImageViewer 的平移限定在范围内：按放大、旋转后的外接框超出视口的部分算，图比视口小时只能居中；拖出范围越拉越沉（80px 橡皮筋），松手硬弹簧回弹。单指快甩松手后图片顺着速度惯性滑行、逐渐停下，期间投影 `data-animating`；缩放钮、滚轮与旋转后平移收进新范围。状态机新增上下文 `settling` 与 refs `inertia`，`POINTERS.END` 带 `velocity` 与 `canceled`。
- ccb58dd: ImageViewer 的占位态与禁用按设计真源补齐：
  - 取图时画面正中改转一枚加载环（`viewport` 投影 `data-xh-loading-ring`，环走加载环家族配方，随 `data-loading` 淡入淡出），不再垫一块抬起占位面；环与警示字形的尺由新增的 `--xh-image-viewer-status-size` 给，缺省 `--xh-glyph-size-lg`。
  - 取图失败此前没有画面：机器已置 `imageStatus: 'error'`，连接层却只投影 `data-loading`。`viewport` 与 `image` 新增 `data-error`，皮肤在画面正中画一枚取 `--xh-fg-danger` 的警示字形，破图整张让位（替代文字仍在可及树里）；新增 `--xh-image-viewer-error-fg`。
  - 禁用的翻页、缩放钮此前只压低不透明度：改为前景换 `--xh-fg-disabled`（看片层的白墨域里取深色档的禁用色），不再改不透明度。
    破坏性：移除 `--xh-image-viewer-loading-size`、`--xh-image-viewer-loading-radius` 与 `--xh-image-viewer-loading-bg`（占位面已撤，环径改由 `--xh-image-viewer-status-size` 给）。
- 6db2ee9: InfiniteScroll 新增 `edge`：缺省 `end` 在列表末尾往后取；`start` 在列表开头往前取（聊天历史、时间线往回翻），哨兵摆在列表开头。往前取数期间（`loading` 为 true 起、写回 false 之后再守两帧）组件盯住滚动容器，新内容插在前面时补上插入的高度，可视区离内容底部的距离不变，视口不跳。新增导出类型 `InfiniteScrollEdge`。
- cd23ebb: Command、Cascader、Transfer 面板里内嵌的搜索框统一成一种写法：通栏一行，块尺寸取所在尺寸档的 `--xh-control-h-*`、字号取 `--xh-control-font-*`（Command 此前固定正文字号、Transfer 固定 sm 高度、Cascader 由内衬撑高）；只画一道面内分隔的下划线，取所在面材质的分隔令牌（Cascader、Transfer 取 `--xh-material-solid-separator`，Command 与它的底栏上沿取 sheet 面的 `--xh-material-elevated-separator`），Transfer 不再用字段边 `--xh-border-control`。三处搜索框的连接层投影 `data-xh-field-input`，重置与占位前景走字段家族：Cascader、Transfer 的占位文字此前是浏览器默认色，现在与其它字段同取 `--xh-fg-subtle`，新增 `--xh-transfer-placeholder-fg`，Cascader 与值文本的占位共用 `--xh-cascader-placeholder-fg`。破坏性：移除 `--xh-cascader-input-py`，改由新增的 `--xh-cascader-input-h` 定高。
- 0adceaa: JsonViewer 新增搜索：`search` 标出键名与值里含有搜索词的行（不区分大小写，收起的分支里也找得到），命中行投影 `data-match`，它们的祖先分支自动展开（写进展开集合，之后照常能收起），键名与值里命中的那一段铺成新部件 `mark`（品牌淡底 + 品牌深字，与 Highlight 的命中片段同一身份）。在命中之间逐个走：headless API `searchMatches` / `activeMatch` / `nextMatch()` / `prevMatch()` / `setActiveMatch()`，停住的那一行投影 `data-current`、命中片段换成品牌实心，并被滚进视野；强制色下命中片段画一圈正文色的框，停住的取系统高亮。Vue 新增 `toolbar` 插槽、React 新增 `toolbar`，渲染在根之前、载荷是这四样；Web Components 元素新增 `searchMatches` / `activeMatch` 只读属性与 `nextMatch()` / `prevMatch()` 方法。树容器新增 `id`（机器据此把停住的那一条滚进视野）。headless 另导出 `jsonSearch` / `jsonSearchQuery`。新增公开槽 `--xh-json-viewer-mark-bg` / `-fg` / `-radius` 与停住时的 `--xh-json-viewer-mark-bg-current` / `-fg-current`。Vue 的 `XhJsonViewerRoot` 写了工具条时渲染为片段，作者写在根上的 class 与属性仍落在根上。 皮肤涨在命中片段、停住的那一条与强制色下的三组规则上。
- d74d3d4: `layout` 的顶栏在 `headerFixed` 且 `data-material="liquid"` 时换成液态面：内容从它下面滚过时按下层换色调；贴边铺满、不取圆角，边界由下沿墨色细线承担。不吸顶的顶栏保持原样。顶栏带上部件 id。
- e0e52a7: Layout 侧栏的首帧与跨过断点的开合直接落位：侧栏与遮罩投影 `data-instant`，挂载时就窄于断点的覆盖档侧栏不再先闪出展开面板、再播一段收起退场；视口跨过断点这类环境引起的宽度档与开合变化同样不走过渡。落位之后标记撤下，用户按把手、点遮罩、Escape 与 API 的开合照常过渡。
- 7878927: liquid 档的双沿指示器：`data-material="liquid"` 下，Segmented、Tabs、Anchor、NavigationMenu 的指示器起始沿与结束沿各由一支弹簧驱动，去向那一侧用 `spring-lead`、另一侧用 `spring-trail`，移动中被拉长、停下时收回；拉伸比例写成私有槽 `--xh-_<组件>-indicator-stretch`，皮肤据此把块向压到不低于新令牌 `--xh-motion-scale-squash`（0.86，减弱档为 1）。新的点击从当前位置与速度改向；standard 档与减弱动效下直接落位。

  `@xihan-ui/core/visual-environment` 导出 `isLiquidMaterial(el)`：最近一层 `data-material` 声明为 `liquid` 时为真。

- f75c139: Listbox 的占位态按设计真源的占位态一节补齐：首次加载时 `loading` 部件在文案前转一枚加载环（连接层投影 `data-xh-loading-ring` 与 `data-loading`，环走加载环家族配方），此前只是一行静态文字；已有选项时后台刷新保留上一帧，条目与分组标题按 `micro` 淡到 `--xh-state-disabled-opacity`。空态、加载与分组标题的文字由 `--xh-fg-subtle` 改为次要文字 `--xh-fg-muted`，与浮层里的同类占位同档。皮肤补上 `family/motion.css` 的引入，单独引入时加载环照样转。
- 1204d90: LoadingBar 收尾先走满再淡出：`loading` 翻假后进入新相位 `complete`，进度段冲向 100 的平移真正播完才进 `finishing`；`finishing` 里满格先停一个 `--xh-motion-duration-micro` 再按淡出时长淡出，淡出播完才归零收起（此前冲满与淡出同一拍开始，填充 200ms、淡出 120ms，条子大约在八成处就看不见了）。

  - `LoadingBarPhase` 新增 `complete`，`data-state` 相应多出这一值；`finishing` 仍是淡出那一段。
  - 机器新增事件 `FILL.DONE`；进度段部件新增 `id`，机器按它等平移播完。已在满格、没渲染进度段或没装皮肤时直接进淡出。

- efd6410: Log 新增 ANSI 着色、级别过滤与虚拟滚动接线：

  - ANSI 着色：行新增 `ansi`（Vue / React 传原文；Web Components 在行上写 `ansi` 属性、文字就是原文），按 SGR 拆成新部件 `segment`（Vue / React `XhLogSegment`）。八种前景色映射到语义色、可经 `--xh-log-ansi-<颜色>` 覆盖，粗体、暗淡、斜体、下划线各自生效；背景色、256 色的高位与真彩色不着色，其余转义去掉。新增导出 `parseAnsi`、`stripAnsi` 与类型 `LogAnsiColor`、`LogAnsiSegment`；API 新增 `getSegmentProps`。
  - 级别过滤：新增 `levels`，只显示所选级别的行，没写级别的行不受影响；API 新增 `isLevelVisible`。
  - 虚拟滚动：新增 `virtualizer`，接 Virtualizer 的 `collectionVirtualizer`；粘底改跟 Virtualizer 的视口与内容层，日志视口只定高、带 `data-virtualized`、不占 Tab 位。`content` 不再是必需部件（接虚拟滚动时行在 Virtualizer 的条目里）。
  - Virtualizer 的 `CollectionVirtualizer` 新增可选的 `getContentElement`，Virtualizer 交出的桥总带着它。

- 2f98025: `log` 的回到底部在 `data-material="liquid"` 下换成液态面：按下层换色调，按住时液面随手指形变；使用者的底、描边、前景与投影槽照常优先。standard 档不变。
- c2ad137: MarkdownStream 接上行内引用与行内公式：

  - `MarkdownBlock` 新增 `inlines`（与 `@xihan-ui/markdown` 的 `RenderedInline` 同形）；新增 `MARKDOWN_INLINE_ATTR`、`queryMarkdownInlines`、`sameMarkdownInlines` 与类型 `MarkdownInline`、`MarkdownInlineMount`。
  - Vue `XhMarkdownStreamContent` 新增 `citation` / `math` 插槽，React 新增 `renderCitation` / `renderMath`，把引用角标与公式引擎的产物渲进 html 里的占位节点；不接管时占位节点显示降级内容。
  - Web Components `xh-markdown-stream` 每新铺出一个占位节点派发一次 `inline-mount`（detail 为 `{ key, element, block, index, inline }`）；块内容只在与上一轮铺的不同时才重铺，作者挂进占位节点的节点不再被冲掉。
  - Web Components 的角色子树认领：嵌套 `xh-*` 里显式声明 `data-xh-part-owner="<组件>"` 的角色节点由离它最近的那一台同类宿主认领并接线，流式正文里的引用角标因此能接到外层 `xh-citation` 上。
  - React `XhMarkdownStreamContent` 不再每次重渲都重铺 html：内容没变的块沿用上一轮的 `dangerouslySetInnerHTML` 对象，选区不再被冲掉。
  - Citation 的 `text` 与 `trigger` 不再是必需部件：正文里的引用常随流式正文到达，首帧一个引用都没有是真实首帧；只列来源时也可以没有 `text`。

- 2ed6e2d: Marquee 新增 `fade`：窗口两端沿滚动方向渐隐，内容从一端淡入、从另一端淡出，根上投影 `data-fade`，渐隐段长由新公开槽 `--xh-marquee-fade-size`（缺省 `--xh-space-6`）调整。有暂停开关时行尾那一端淡到开关之前，开关所在那一块整块露出、不被淡掉；rtl 与竖排随方向翻转。减弱动效与打印时轨道停住、窗口改成可滚，两端不再淡。 皮肤涨在渐隐的遮罩层、开关留位与减弱动效 / 打印的撤销三组规则上；暂停开关的边长改由根上的同一支私有槽给出，与遮罩留出的位置同源，外观不变。
- e8319e8: Marquee 的速度按每秒像素数逐字成立：挂载后实测一份内容在滚动轴上的长度（随尺寸变化重量），连接层写成根上的内联私有槽 `--xh-_marquee-measured-span`，皮肤按它换算一圈的时长。此前长度取槽里的缺省值 600，位移却按轨道自身宽度算，同一个 `speed` 在 375px 窄窗约 38px/s、1200px 宽窗约 120px/s。使用者写了 `--xh-marquee-span` 仍以它为准。
- dbec25e: BackTop、FloatButton（缺省 outline 档）、Carousel 控制钮、Log 与 MessageFeed 的回到底部改走材质家族配方：交互阶梯统一为悬停 / 按下换不透明淡底一档、二档、键盘聚焦铺 focus surface、带 1px 顶光——Log 与 MessageFeed 的回到底部此前悬停取半透明淡底、键盘聚焦时面变透明、没有顶光，现与其余浮动钮一致。`data-material="liquid"` 下的液态面由配方在同一组私有槽上换值，外观不变。
- 3869da2: 新增材质家族配方 `@xihan-ui/styles/material.css`：投影了 `data-xh-material="frosted"` 的部件从同一份配方取 frosted 面——描边、底、1px 顶光、前景、投影与背景滤镜，覆盖槽 `--xh-frosted-bg/-border/-fg/-shadow/-backdrop/-highlight`。Cascader、Combobox、ContextMenu、FloatingPanel、HoverCard、Mention、Menu、Menubar、Popconfirm、Popover、Select、TreeSelect 的内容面改由它画，组件原有的覆盖槽照常生效。Menu、Select 等 8 个列表浮层的 1px 顶光由伪元素改画在背景最上一层：列表滚动时不再跟着内容滚走。
- 146b646: Mention 支持多行正文：`input` 部件写 `as="textarea"`（Web Components 直接摆 `<textarea data-xh-part="input">`）即多行形态，撤掉单行才有的 `type`、`combobox` 角色与 `aria-expanded`，换 Field Chrome 的多行布局，上下内衬取 `--xh-mention-textarea-py`，只许纵向拉伸；候选收起时 Enter 照常换行。插入后的引用是一个整体：光标紧贴它时 Backspace（在其后）或 Delete（在其前）整条删掉、光标落回它的起点，在它内部改字即退回普通文字，光标停在插完的引用里不再弹候选。新增 `api.mentions`（三端插槽 / children 载荷同名，Web Components 为元素的 `mentions` 只读属性），列出正文里仍然完整的引用：值、文本、前缀与起止下标。
- 69e77be: Mention 的占位态按设计真源的占位态一节补齐：首次加载时 `loading` 部件在文案前转一枚加载环（连接层投影 `data-xh-loading-ring` 与 `data-loading`，环走加载环家族配方），此前只是一行静态文字；已有候选时后台刷新保留上一帧，候选按 `micro` 淡到 `--xh-state-disabled-opacity`，淡的是候选不是磨砂面。
- 3cc9c66: Menu、ContextMenu 与 Menubar 新增 CheckboxItem、RadioGroup、RadioItem 选择型条目，支持受控值、`aria-checked` 与逐条关闭策略。
- 8bf43a2: MessageFeed 首屏的历史消息不再逐条入场：条目到达的追踪接上之前 list 投影 `data-instant`（服务端渲染的首屏同样生效），接上时已在的消息各自带上 `data-instant` 直接呈现；之后新到的一批消息播进场，同一批按到达顺序错开（`--xh-_stagger-index`），不按它排在第几条。
- c9abec4: `message-feed` 的回到底部在 `data-material="liquid"` 下换成液态面：按下层换色调，按住时液面随手指形变；使用者的底、描边、前景与投影槽照常优先。standard 档不变。
- ab3c842: MessageFeed 新增部件 `pending-indicator`（Vue / React `XhMessageFeedPendingIndicator`，Web Components `data-xh-part="pending-indicator"`）：放在列表之后，已发送、等首个片段（`status` 为 `submitted`）时显示为一颗呼吸的圆点，首个片段到来即收起；对读屏隐藏，减弱动效下静止，打印时隐藏。
- b480c22: MessageFeed 新增按日期分隔与回到底部的未读数：

  - 新部件 `separator`（Vue / React `XhMessageFeedSeparator`）：与条目平级写在内容层里，显示「今天」「9 月 27 日」这类标注，两侧各一道内部分隔线，对读屏隐藏。API 新增 `getSeparatorProps`。
  - 新部件 `unread-count`（Vue / React `XhMessageFeedUnreadCount`）：放进回到底部按钮里；离开底部期间 `count` 的增量累加成未读条数，回到底部清零。插槽留空时显示条数（Web Components 由元素写入），没有未读时收起；只放入它时按钮上的向下字形照旧。条数写进按钮的可访问名，文案 `scrollToBottomUnread(count)` 可覆盖。API 新增 `unreadCount` 与 `getUnreadCountProps`。
  - 角标与分隔的外观槽：`--xh-message-feed-unread-count-{size,px,radius,bg,fg,font-size}`、`--xh-message-feed-separator-{gap,fg,font-size,line}`。

- f800e3f: NavigationMenu 面板里的条目可以再带一层子级。新增三个部件：`branch-trigger`（子级开关，原生按钮，`aria-expanded` / `aria-controls` 指向子级）、`branch-indicator`（开关行尾的展开箭头，展开时转向下方）与 `branch-content`（紧跟开关之后的子级容器，`role="group"`，收着时带 `hidden`、被 Tab 整段跳过）；Vue / React 对应导出 `XhNavigationMenuBranchTrigger`、`XhNavigationMenuBranchIndicator`、`XhNavigationMenuBranchContent`，Web Components 由作者用 `data-xh-part` 声明同名节点。

  - 同一张面板只展开一枝，点击或 Enter / Space 开合，焦点留在开关上；焦点在子级里按 Escape 只收起这一枝、焦点回到它的开关，再按一次才收起面板。
  - 每次展开面板都按当前页重新落定子级：`aria-current="page"` 的链接所在的那一枝展开，其余收起。
  - `NavigationMenuNode` 新增 `children`：只给 `collection` 不写结构时，入口的 `children` 铺成面板（`panel` 插槽 / `renderPanel` 仍优先），面板条目的 `children` 铺成一枝子级；子级里只放带 `href` 的链接。`value` 重复、`href` 与 `children` 并存、面板条目两者都没有、子级再往下嵌套都当场报错。`NavigationMenuNodeMeta` 相应多出 `children`。
  - 连接层新增 `getBranchTriggerProps` / `getBranchIndicatorProps` / `getBranchContentProps`、`branchValue` 与 `isBranchOpen`；按压通道的部件多了 `branch-trigger`。
  - 皮肤：开关与面板里的链接同一种行、读链接那一组槽（等高、行首对齐），展开不换面；子级缩进新增槽 `--xh-navigation-menu-branch-content-indent`（缺省 `--xh-space-4`），箭头盒 `--xh-navigation-menu-branch-indicator-size`（缺省指示符档），开关内间距 `--xh-navigation-menu-branch-trigger-gap`。子级不动高度、不播展开动画，只有箭头按 `nudge` 转向；rtl 下收着的箭头随书写方向指向行尾；强制色下箭头取开关按钮的系统前景（禁用取 GrayText），不随底色被换成 Canvas 而消失。`navigation-menu.css` 因此从 13.4 kB 涨到 16.6 kB（去注释压空白后）。

- 62caae4: Notification 的错开开幕改按到达顺序：同一批新到的卡片（同一轮同步调用里连发的几条）按到达先后写 `--xh-_stagger-index` 错开，不再按它在那一摞里排第几——一摞里已有 6 条时，新来的那条不必先等 5 个错开步长。页面载入时就在的卡片同样算第一批，照常进场。三端把作用域包装节点交给队列机器，条目到达的追踪挂在它上面。
- de98c70: Notification 的加载指示接上加载环家族配方：加载中不再转箭头字形，改画与 Spinner 环档同一副加载环（起始边取指示符的语气色）。item-indicator 新增 `data-xh-loading-ring` 与 `data-loading`；兜底的环与语气字形叠在同一格（`::before` 环、`::after` 字形），加载落定时环停在当前角度淡出、字形淡入。
- b6f0e28: NumberAnimation 的文字改由 `Intl.NumberFormat` 铺出：新增 `locale`（未提供时跟随宿主语言，宿主也没有时按 en-US）决定小数点、分组习惯与数字系统，新增 `formatOptions` 交给 Intl 铺货币、百分比、单位与紧凑记数（`useGrouping` 打开即按该语言的习惯分组）。小数位仍归 `precision`，`separator` 仍是分组符，给了即分组。宿主语言不是英语时，缺省小数点随语言变化（如 de-DE 显示 `1234,5`）。`formatNumberAnimation` 新增第 4 个可选参数 `{ locale, options }`，缺省 en-US，原有三参数调用结果不变。
- 2342da7: NumberAnimation 按根节点判断减弱动效：落在 `data-motion="reduce"` 的容器里时一步到位，与同一容器里 CSS 动效的停止一致（此前只看窗口与应用级 override）。根部件新增 `id`。
- 5d3c312: NumberField 长按连发加速，新增失焦夹取开关 `clampValueOnBlur`。

  - 长按加减按钮按住越久越快：从 `changeInterval`（50ms）一拍起，每连发一次间隔缩到上一拍的 0.85，收到新属性 `minChangeInterval`（默认 10ms，Web Components 属性 `min-change-interval`）为止；写成与 `changeInterval` 相同即按固定节奏连发。只缩短间隔、不放大步长。headless 导出 `NUMBER_FIELD_MIN_CHANGE_INTERVAL` 与 `NUMBER_FIELD_CHANGE_ACCELERATION`。
  - 新增 `clampValueOnBlur`（默认 `true`，Web Components 属性 `clamp-value-on-blur`，写 `"false"` 关掉）：关掉后失焦只补格式、不把越界值夹回区间，步进照旧不越界。
  - API 与插槽载荷新增 `outOfRange`（合法数字落在 `[min, max]` 之外），根投影 `data-out-of-range`；Web Components 元素新增只读的 `outOfRange`。

- 5cd5206: Pagination 新增整组 `disabled`：翻页钮、页码与省略位都是原生 disabled（不可聚焦、不接指针与键盘、不进按压面），跳页输入框与每页条数下拉一并禁用，已摊开的省略位收起；当前页照常带 `aria-current`，皮肤把它退成淡底加禁用色，位置仍标得出。命令式 `setPage` 不受约束，`previousPage` / `nextPage` 照常报出。根上投影 `data-disabled`，connect 新增 `disabled`。

  新增 `first-trigger` / `last-trigger` 部件（Vue / React `XhPaginationFirstTrigger` / `XhPaginationLastTrigger`），按需放在上一页之前、下一页之后，一步跳到首页 / 末页，到头那一侧原生 disabled；可及名取 `translations.firstTrigger` / `translations.lastTrigger`（缺省 First page / Last page），不写内容时皮肤画双箭头，rtl 下对调。

  皮肤 pagination.css 涨在首页 / 末页钮并入格子骨架、双箭头兜底字形与禁用当前页的淡底上，体积基线随之重落。

- 549b39b: Pagination 行里的两个字段对齐字段规则：
  - 每页条数控制器（库内 Select）此前取字段缺省宽 16rem，在分页行里过宽；改为按内容定宽，新增 `--xh-pagination-page-size-select-w`（缺省 `max-content`），地板一并放开。
  - 跳页框此前是手绘字段：静息 surface 底 + `--xh-border-default`，悬停 `--xh-border-strong`，没有聚焦换边与校验失败态。改接字段家族：连接层投影 `data-xh-field-chrome`、`data-xh-field-size`、`data-variant="outline"` 与 `data-disabled`，静息透明底 + `--xh-border-control`、悬停升控件悬停边、聚焦换聚焦边加环、禁用面都由家族给；越界的页码按原生约束判校验失败，换失败边与失败环。新增 `--xh-pagination-jumper-bg-disabled`、`-jumper-border-focus`、`-jumper-border-invalid` 覆盖槽。
- 1581fda: 饼图的环形中心跟随激活的扇区：悬停、键盘聚焦或另一张图联动到一个扇区时，中心换成它的占比与名字，离开后回到合计。
- 7e920ec: **新增** `pie-chart` 组件（饼图），Vue、React 与 Web Components 三端可用：一行数据一个扇区，缺省画成环形、中心显示合计。

  - 形态 `variant`（donut / pie）、半环 `sweep="half"`、玫瑰图 `rose`；扇区缺省按数值从大到小、自 12 点顺时针。
  - 超过 `maxSlices`（缺省 6）时最小的几块并成「其他」，取中性色，提示框列出被合并的各项。
  - 外侧标签带两段式引导线，两侧各排一列、推开避免重叠，放不下时去掉最小扇区的标签；也可以写在扇区里或不画。
  - 图例切换显隐后合计与占比重算，颜色不变；受控 `activeKey` 按扇区名与其他图联动。
  - 扇区是 `graphics-symbol`，绘图区只占一个 Tab 位，方向键顺时针走；根内生成视觉隐藏的摘要与数据表。
  - 扇区四角（实心饼含圆心一端）与柱的远端取同一档圆角：图表内核新增圆角度量，缺省 `--xh-shape-inset`，直角坐标图随之新增 `--xh-cartesian-chart-bar-radius` 覆盖槽。

- 9327682: PieChart 新增 `labelContent`：扇区标签写什么。内建 `name-share`（外侧缺省）、`share`（内侧缺省）、`name-value`、`name`、`value`，也可以给函数自己拼，拿到写好的数值与占比；返回空串的扇区不写标签、外侧不画引导线。Web Components 内建写法另有 `label-content` 属性。新增类型 `PieLabelContent`、`PieLabelDetails`。
- 65f29c4: Popconfirm 确认钮的异步挂起改接加载环家族配方：连接层投影 `data-xh-loading-ring="overlay"`，环压在确认钮正中、直径取钮的图标档，画法与 Spinner 环档一致（此前是排在文案之前的 1em、1px、无轨道小环，一挂起就占位转圈）。进入挂起等一个 `micro` 才起淡，确认文案随前景同刻淡出留位、钮宽不变；落定时不等，按 `micro` 交叉淡回。`--xh-popconfirm-loading-duration` 照旧控制转速。
- 0a4ddd6: Popover 新增 `disabled`，与 Tooltip、HoverCard 同名同义：浮层不可打开，触发器转原生 disabled 并投影 `data-disabled`（家族画禁用面、退出 Tab 序列），点按与 `setOpen(true)` 都不展开、不发 `open-change`；展开途中转为禁用即收起（受控时只发收起意图）。
- 4edea3b: **新增** Progress 在量（`semantics="meter"`）下的四样刻画，承担仪表盘与子弹图，三端可用：

  - `thresholds` 分段：升序上界 + 语气 + 名字，画成同族淡色的色带；当前值所在的分段决定填充色，`aria-valuetext` 补上分段名（模板 `translations.segmentValueText`）。
  - `target` 目标刻度、`scale` 量程刻度与刻度值（`{ ticks, format }`，按 `locale` 写）、`indicator="needle"` 仪表盘指针。
  - 线形加分段时画成子弹图：轨道加厚一档，填充收窄压在色带正中。
  - 新部件 threshold / target / scale / scale-tick / scale-label / needle；Web Components 侧由元素生成进作者写的外壳。
  - 在进度语义下写这些属性报新诊断码 `chart.meter-only`；分段或目标越界报 `chart.invalid-range`。
  - 新增组件槽 `--xh-progress-threshold-color`、`--xh-progress-target-color`、`--xh-progress-needle-color`。
  - 文档总览的「图表」分类加一张引用卡，指向进度条的仪表盘示例。

  **修复** 环形与仪表盘的填充被线形那套按比例的平移挪出画面、只剩轨道的问题。

  皮肤体积：`progress.css` 从约 4.6 KB 涨到约 10.6 KB（去注释压空白后），涨在色带、目标刻度、量程刻度、指针三套形态的规则与它们的强制色分支。

- 7bf67f9: Progress 线形新增三样外观：`steps` 把轨道切成等宽的格、填充按整格亮起（读屏仍报实际值）；`striped` 在填充上铺斜纹，进行中沿行向流动、完成与减弱动效下静止；`buffer` 在填充之后画第二段浅色填充，新增 `buffer` 部件（Web Components 由元素生成进 track）。三者只对线形生效，`buffer` 只属于进度语义；写错地方或 `steps` 取值不合法时报新诊断码 `progress.option-ignored` 并按没给处理。填充与缓冲都铺满轨道按比例平移，不动宽度。progress.css 随之增大约 2.3 kB（分段遮罩、条纹与缓冲段的规则，以及它们的减弱动效、强制色与打印分支）。
- ec655d8: PromptInput 发送钮在发送与停止两种身份间切换时，兜底字形不再瞬换：换上来的那一枚淡入（停止的方块从略小处浮出 `xh-pop-in`，发送的箭头 `xh-fade-in`），与按钮换面同一拍；首帧就在的字形直接呈现，减弱动效下只剩淡入。按钮新增 `data-instant`（身份换过之前投影），机器新增 context `modeChanged`。粗指针下按钮的 `::after` 是家族命中区，字形只有 `::before` 一层，旧字形随身份切换当即换下。
- 1c2108d: QuestionFlow 新增选项说明、题目说明与多选的数量要求：

  - 选项新增 `description`，写进新部件 `item-description`（Vue / React `XhQuestionFlowItemDescription`），排在选项之内另起一行、与文字左缘对齐，跟着选项名一起念。
  - 题目新增 `description`，写进新部件 `description`（Vue / React `XhQuestionFlowDescription`，留空时显示数据里的说明；Web Components 由元素写入），成为选项组的 `aria-describedby`；没有说明时该部件收起。
  - 多选题新增 `minSelections`（默认 1，选够之前继续键不可用，写了自由文本同样算作答）与 `maxSelections`（选满之后其余未选项转为 `aria-disabled`，程序化 `toggleOption` 守同一条上限）；选项组带 `data-at-max`。没写题目说明时，数量要求代填进去，文案取新增的 `translations.selectionRange(min, max)`。
  - 新增导出 `questionSelectionLimits` 与类型 `QuestionFlowSelectionLimits`；API 新增 `selectionLimitsOf`、`descriptionOf`、`getDescriptionProps`、`getItemDescriptionProps`。
  - 外观槽：`--xh-question-flow-description-{fg,font-size}`、`--xh-question-flow-item-description-{fg,font-size}`。

- 606ef8d: 新增 `radar-chart` 雷达图：比较少数几个实体在多个指标上的画像。

  - 每行数据一个实体（`nameField` 取实体名），`indicators` 列出 3–10 个指标，自 12 点方向顺时针排开；量程缺省每个指标自己的（`scale: 'independent'`，下限 0、上限取整），`shared` 全部指标共用，指标上可写 `min` / `max` 固定量程。量程按全部实体算，图例隐藏一个实体时其余形状不变。
  - 网格 `shape` 取 `polygon` / `circle`；轮廓 `curve` 取 `linear` / `catmull-rom`；`area` 控制系列色淡洗。缺失的值落在圆心、不画顶点。
  - 悬停按角度落到最近的指标轴并加粗成准线，提示框列出全部实体在这个指标上的值；键盘左右键沿顺时针走指标、上下键换实体。每个实体是 `graphics-object` 分组，每个顶点是带可及名的 `graphics-symbol`；摘要写每个实体最高与最低的指标，数据表每个实体一行、每个指标一列。
  - 入场从圆心张开，数据变化与图例切换在形状之间插值；强制色、打印与纹理模式下淡洗换纹理、轮廓换线型。
  - 新诊断码 `chart.indicator-count`（给了指标但个数不在 3–10 之间；还没给指标时按空态处理，自定义元素在脚本赋值之前连上也不误报）与 `chart.radar-overlap`（多于 3 个实体时按提醒报）。

- 893d36d: RadarChart 新增 `rings`（网格圈数 2–10，缺省 4，上限按圈数取整）与 `ringLabels`：在 12 点方向那根轴的右侧写出每一圈的数值，新部件 `ring-label`，只在各指标量程相同时写。新增槽 `--xh-radar-chart-ring-label-fg`、`--xh-radar-chart-ring-label-opacity`。
- c6c0717: RadioGroup 新增结构形态 `variant`（`list` 缺省 | `card`）与说明行部件 `item-description`；新增选择卡片家族配方。

  - `variant="card"` 把每个条目画成一张可点的描边卡（对应 Mantine Radio.Card、Carbon selectable tile），不新建组件：条目换成 Action Control row 档的 `outline` 形态并投影 `data-xh-choice-card`，根投影 `data-variant`。卡面由新配方 `family/choice-card.css`（子路径 `@xihan-ui/styles/choice-card.css`）给出：surface 圆角、内衬 space-3 / space-4、透明底 + `--xh-border-control`，白底承载阶梯悬停 100 → 按下 200 且不随语气染色；选中卡换「页内持久集合的选中」面（品牌淡底 12 → 20 → 28、前景 `--xh-fg-on-brand-subtle`，写了 `tone` 换语气淡底），描边不换，行首圆圈照常；只读不给悬停与按下面，强制色下选中卡描边换 Highlight，打印时选中卡描边加粗。竖排时卡片撑满一列，横排时各卡等分一行、放不下折行。
  - 新增部件 `item-description`（`XhRadioGroupItemDescription`）：文案下方的说明行，13 / `--xh-fg-muted`，与文案一起构成条目的可及名；`collection` 的节点新增 `description`，数据驱动时自动铺出这一行。列表形态的条目带了说明同样排成两行。
  - 新增组件槽 `--xh-radio-group-card-title-font-weight`、`--xh-radio-group-item-description-fg`、`--xh-radio-group-item-description-font-size`、`--xh-radio-group-item-description-fg-disabled`。
  - 设计真源登记 RadioGroup / CheckboxGroup 的 `list | card` 结构形态、选择卡片的部件归族、surface 形状与选中标记。

- 7f60ef4: Reasoning 在思考中显示已经想了多久：

  - 知道开始时刻（`startTime`）时，思考中的状态文案把已用的整秒数代入新增的 `translations.thinkingFor`（缺省 `Thinking for {seconds}s`），每秒跟着走；想完照旧代入 `thoughtFor`。只换了 `thinking` 没给 `thinkingFor` 时照旧显示 `thinking`。API 新增 `elapsedMs`（思考中是已用时、想完即时长）。
  - 表走在 tool-call 机器里：机器新增 `clock` 属性与 `context.now`，只在运行时每秒记一次当前时刻，停下即拆掉计时器；三端的 Reasoning 打开它，ToolCall 不开。

- 2f6e6b3: 新增 `sankey-chart` 桑基图：看流量从哪里来、到哪里去、在哪里流失。

  - 数据是流带（`links`：`source` / `target` / `value`），节点（`nodes`：`id` / `name` / `group`）缺省从流带推断。成环、自环、端点不存在或节点重复报新的诊断码 `chart.sankey-shape`，负值报 `chart.negative-share`。
  - `orientation` 取 `horizontal` / `vertical`；`nodeAlign` 取 `justify` / `start` / `end` / `center`；`nodeSort` 取 `auto` / `input`。节点厚度取 `--xh-sankey-chart-node-width`，同一列相邻节点至少隔一行字。
  - 节点按分组分配分类色（多于 8 组报 `chart.too-many-series`），有两组及以上时显示图例、按组显隐；流带缺省是半透明的中性色，`linkColor` 取 `source` / `target` / `gradient`。
  - 悬停节点时相连的流带换成它的颜色、其余淡出，提示框列出流入与流出的明细；悬停流带时写流量与它占两端的比例。名字写在列间的空当里，挤的时候只留放得下的。
  - 节点是带可及名的 `graphics-symbol`，流带不占焦点；上下键在同一列里走，左右键沿流向跨到相邻的列、取流量最大的相连节点（竖排时对调），Home / End 到头尾两列。数据表每条流带一行。

- ea60b0e: ScrollArea 新增命令式滚动与两个通知。`scrollTo(options)` 滚动视口，参数与原生 `Element.scrollTo` 的对象形式同形（`top` / `left` / `behavior`），`orientation` 没管的那条轴忽略，`smooth` 在减弱动效下即刻到位；Vue 从组件实例（`expose`）与默认插槽取，React 从函数式 children 取，Web Components 的 `<xh-scroll-area>` 覆写 `scrollTo`，滚的是 viewport 而不是元素自己（数字形式按原生的 `(left, top)` 解读）。新增事件 `scroll-change`（`onScrollChange`）按轴报滚动量、`reach-end`（`onReachEnd`）在某条轴跨过末端那一下报一次，detail 为 `{ orientation, offset, max }`；两者不与原生 `scroll` 同名。Headless 新增 `ScrollAreaScrollDetails`、`ScrollAreaScrollToOptions`，`ScrollAreaApi` 新增 `scrollTo`；Scrollbar 机器新增 `onScrollChange` / `onReachEnd` 两个回调 props。
- f4f9912: MessageFeed 与 Log 的回到底部按钮补上退场：回到底部时 `data-state` 立即转 `hidden`、播完 `xh-pop-out` 才写 `hidden` 属性藏起（此前一回底就硬消失），退场途中不接指针。按钮新增 `id`，机器按它找节点、等浏览器实际起播的退场动画播完；没有可等的动画（例如没装皮肤）时即刻藏起。
- 8d29891: Select 的占位态按设计真源的占位态一节补齐：首次加载时 `loading` 部件在文案前转一枚加载环（连接层投影 `data-xh-loading-ring` 与 `data-loading`，环走加载环家族配方，直径取所在尺寸档的图标档），此前只是一行静态文字；已有选项时后台刷新保留上一帧，`list` 按 `micro` 淡到 `--xh-state-disabled-opacity`，数据到了再淡回。
- bf2d7f5: Select 多选标签行接上列表动效：取消选中的标签替身在行里淡出（标签行成为定位容器，替身裁在行内），其余标签从旧位置滑到新位置，新选中的标签播进场，首帧就在的直接呈现；此前增删都是瞬切、旁边的标签硬跳。
- 6ebc099: SideNav 折叠成图标栏后，只剩图标的入口（顶层叶子；`collapsedPopout` 关掉时也含顶层分支）悬停或聚焦时在行尾一侧显示名称提示。提示就是库内的 Tooltip：一台内嵌的 Tooltip 状态机按受控跑，悬停开延时、收起延时、接替窗口、提示组（含 `XhTooltipProvider` / `xh-tooltip-provider`）、定位、Escape 收起与反白外观都随 Tooltip，指针在两片叶子间挪动或焦点逐行移动时原地换锚、不重播进场；弹出分支不叠提示，平铺与折叠进行中不显示，折叠开关一翻即收。提示对读屏隐藏、行上不挂 `aria-describedby`，可及名仍由行文字承担。Headless 新增 `sideNavTooltipProps(service)`（喂给内嵌提示机的 props）、`findSideNavRowEl(service, value)`（提示锚点），`connectSideNav` 新增可选的第三个参数接内嵌提示机，api 新增 `tooltipText`、`getTooltipPositionerProps()` 与 `getTooltipContentProps()`（投影 tooltip 的 positioner 与 content）。Vue / React 新增 `XhSideNavTooltip`（放一个即可，自带定位层与 Portal）；Web Components 新增 `tooltip-positioner` 与 `tooltip` 两个角色（委派给 tooltip 的 scope）。side-nav.css 引入 tooltip.css，单独引入仍成立。
- 04e2efc: SideNav 新增搜索过滤：放一个 `input` 部件（root 里、list 之前）即可输入即按 `filter`（缺省为标签大小写不敏感包含）过滤导航树，命中入口整枝留下、祖先保留并展开，没命中的列表项、分支整行整枝带 `hidden` 收起，分组的成员一个都没命中就整组收起；方向键只走剩下的行。搜索中的展开单独记，不改写 `expandedValue`、不发 `expanded-value-change`，清空检索词即回到原样。搜索框里下方向键或 Enter 进到剩下的第一行，Escape 先清空检索词；一条都没命中时新部件 `empty` 以 `role="status"` 露面，文案取新增的 `translations.noMatch`，搜索框可及名取 `translations.input`。折叠成图标栏时过滤暂停，搜索框留着高度、不可见也不可聚焦。搜索框走面板内嵌搜索的写法（投影 `data-xh-field-input`，只画一道取实体面分隔令牌的下划线），样式槽 `--xh-side-nav-input-*`、`--xh-side-nav-search-divider`、`--xh-side-nav-placeholder-fg` 与 `--xh-side-nav-empty-*`。新增 `api.inputValue` / `setInputValue` / `searching` / `empty` / `translations` 与 `getInputProps()` / `getEmptyProps()`；`getItemProps` 可带所包链接的 `value`、`getGroupProps` 可带成员 `members`，三端适配器自动收集。Vue / React 新增 `XhSideNavInput`、`XhSideNavEmpty` 与根上的 `filter`，插槽载荷多了 `inputValue` / `setInputValue` / `searching`；Web Components 新增 `input`、`empty` 角色、`filter` property、`inputValue` / `searching` 读口与 `setInputValue` 方法。TreeSelect 的树形检索裁剪改由与 SideNav 共用的一份实现承担，行为不变。side-nav.css 因搜索框、自动填充与空态的规则涨约 15%。
- 7687746: SignaturePad 新增签名数据 `value` / `defaultValue` / `onValueChange` 与撤销、重做。

  - 签名数据是逐笔的点加上笔迹坐标系（`SignaturePadValue = { strokes, surface }`），无损：存下 `value-change` 给出的数据，编辑页交回 `defaultValue` 即原样回显，之后照常续写。提供 `value` 即受控，抬笔、清空、撤销、重做只经 `onValueChange` 送出，落笔途中不发。导出的 SVG 读不回逐笔的点，回显要存数据。Vue 走 `v-model:value`；Web Components 的 `value` / `defaultValue` 只走 property，事件名 `value-change`。
  - 新增部件 `undo-trigger` / `redo-trigger`（`XhSignaturePadUndoTrigger` / `XhSignaturePadRedoTrigger`），与清空按钮同为 Action Control text 档 sm、缺省 outline。一笔、一次清空各是一步，误清之后撤销能找回整份签名；再落一笔或清空后重做栈作废，宿主从外面换了一份签名时撤销与重做栈一并作废。没有可做的一步时按钮投影 `aria-disabled` 与置灰面，焦点仍留在钮上。
  - API 新增 `value`、`canUndo`、`canRedo`、`undo()`、`redo()`；Web Components 元素新增 `undo()` / `redo()` 方法与只读的 `canUndo` / `canRedo`；文案新增 `translations.undoTrigger` / `translations.redoTrigger`；headless 导出 `EMPTY_SIGNATURE`。
  - 表单重置回到 `defaultValue`（未提供时清空）并清掉撤销历史；`draw-end` 在撤销与重做时同样发出。
  - 机器 context 由 `strokes` / `surface` 改为 `value` / `draft` / `past` / `future`，按压通道的 `pressed` 改为记录正被按住的是哪一颗按钮。

- 6f1afc3: Slider 新增反向 `inverted`、整段拖动 `draggableRange` 与不填充轨道 `trackFill`。

  - `inverted`（Web Components 属性 `inverted`）：min 落在轨道末端（横排在行尾、竖排在顶端），拇指、已选区间与刻度都从末端量起，指针换算与方向键跟着对调，方向键跟随屏幕方向。插槽里的 `thumbs[i].percent` 与 `range` 仍按值的位置报。
  - `draggableRange`（属性 `draggable-range`）：多拇指时按住两端拇指之间的轨道拖动，整段一起平移、宽度不变，挪到头就停；按在拇指上仍只推那一个，按在区间外照旧抓最近的拇指；只认刻度落点时不生效。range 部件投影 `data-draggable`，皮肤给出抓取光标；整段拖动时两端拇指都投影 `data-dragging`。
  - `trackFill`（默认 `true`，属性 `track-fill`，写 `"false"` 关掉）：关掉后 range 部件收起（`hidden`），刻度不再按区间上色。
  - headless 导出 `displayPercent`、`shiftThumbValues` 与类型 `SliderDragMode`、`SliderRangeDragOrigin`；`AxisOptions` 新增可选 `inverted`；机器 context 新增 `dragMode` / `rangeOrigin`，`DRAG.START` 事件新增可选 `onThumb`。

- 4c03c34: Sortable 放下后被拖项从松手处带着松手速度落进新位置，不再瞬间跳过去：放下时记下它的屏幕位置，宿主按新顺序重排提交之后量出差值，由弹簧收到零，期间投影 `data-animating`；宿主不接这次排序时照样收回原位。状态机新增上下文 `settle` 与 refs `drop`、`settle`，`POINTER.END` 带 `velocity`。
- 3469140: Sortable 支持跨列表拖放：写了同一个 `group` 的几个列表组成一组（每个列表另写组内不重复的 `listId`），条目能从一个列表拖进另一个列表并落在指定位置。

  - 指针：被拖项的中心进了组里别的列表，那个列表的根投影 `data-drop="inside"`，插入点及其后的项让出一格，末尾垫出同样大的一段让容器长高，落点线画在让出那一格的起始缘上；源列表里被拖项之后的各项合拢。中心落在列表之间的空白里时落点留在上一个列表。
  - 键盘：拿起后本轴方向键在列表内移动，另一条轴上的方向键在相邻列表间移动（竖排列表左右键、横排列表上下键，rtl 下竖排的左右键对调），Escape 取消。键盘表新增 `sortable.kbd.next-list` / `sortable.kbd.prev-list`。
  - 事件：落进别的列表时由源列表发一次 `transfer`（`onTransfer`），载荷 `{ id, fromList, toList, from, to, fromIds, toIds }` 给出两个列表各自的新顺序，写不写回归宿主；不写回时条目收回原位。入组时 `drag-end` 另带 `fromList` / `toList`。宿主接下转移后，落进来的那一项由目标列表从松手处以弹簧收进新位置。
  - 读屏：挪进别的列表时播报列表名、它在组里排第几与新位次，落下时播报落进了哪个列表；`translations` 新增 `movedToList` / `droppedInList`。列表名取列表容器的可及名（`aria-labelledby` 优先）。
  - 非法组合立即报错：写了 `group` 不写 `listId`、换行网格（`orientation="both"`）入组、组内 `listId` 重复。
  - `@xihan-ui/pointer` 新增跨列表插入的几何原语 `projectInsertion`、`insertionOffsets`、`insertionSlot`。
  - 高对比档里落点线改画系统高亮色，不再随底色一起消失。
  - Web Components：连接层写在角色节点上的内联样式改为「写过才撤」对账，下一帧不再给的一条会被撤掉，节点被作者挪进另一台同类宿主时由接管方撤掉前一台留下的位移；此前给 `undefined` 的内联样式会一直钉在节点上。

- 384f1f9: Sparkline 新增 `reference`：一条横贯的细虚线（新部件 `reference-line`），写一个数是目标或阈值，写 `mean` / `median` 按有值的点算出。纵向范围扩到把它包进来，摘要模型新增 `reference` 并在缺省摘要里读出；盈亏形态不画。新增槽 `--xh-sparkline-reference-color`，新增类型 `SparklineReference`。
- 648c368: **新增** `sparkline` 组件（迷你图），Vue、React 与 Web Components 三端可用：在文字、表格单元格或指标卡里一眼看到一组数的趋势形状。

  - 根是 `<svg role="img">`，可及名写在根上的 `aria-label`，`aria-describedby` 指向自动生成的摘要（点数、范围、末值、首末变化率）；不可聚焦，没有坐标轴、图例与提示框。
  - 形态 `variant`：line（缺省）/ area / bar / win-loss；win-loss 只看正负、柱等高，取涨跌色。
  - 标记点 `markers`：last（缺省）/ extremes / none；参考带 `band` 画出正常区间；`curve="monotone"` 平滑。
  - 缺省中性：线取弱化色、末点取品牌色相的分类色 1；写了 `tone` 整条取语气色。
  - 尺寸走组件槽 `--xh-sparkline-width`（缺省 6rem）与 `--xh-sparkline-height`（缺省一行字高）。
  - 首次出现描线、柱从基线长出，数据变化时插值；`animated` 可关，减弱动效下只淡入。
  - 诊断码新增 `chart.invalid-range`：区间两端不是有限数，或下界大于上界。

- 8b5cb84: Splitter 面板折叠 / 展开（Enter、命令式）改为沿过渡让出空间，与 Layout 侧栏折叠同一种节奏：折叠途中根投影 `data-animating`，面板上浏览器实际起播的 `flex-basis` 过渡播完即撤下。拖拽、方向键步进与整份赋值跟手、不带过渡，并当场打断正在播的折叠。
- a7d62ed: ToolCall 状态、Approval 结果、QuestionFlow 结果三种状态 chip 统一：

  - 连接层在这三个部件上投影 `data-tone`（ToolCall：等审批 warning、有结果 success、出错 danger；Approval：批准 success，拒绝与超时 danger；QuestionFlow：交卷 success），皮肤改读共享语气槽 `--xh-_tone-subtle` / `--xh-_tone-fg`，不再各自拼一份颜色公式；各阶段的覆盖槽保留。
  - 几何与 Tag 的 sm 档同一把尺：内衬 2 / 6px、1px 透明边、字号 12、字重 medium、行框 16px，三者等高。

- 1b7ad21: Steps 新增 `percent`（0–100，越界夹回）：当前这一步报出自己的完成比例，当前步的序号圆点外离一道缝画一圈进度环，从 12 点顺时针走（不随书写方向镜像），已完成那段取强调色、轨道取连接线的底色；环落在触发器的内衬里，不挤版面。比例变化时弧沿数值角色的时长走到新值，首帧直接落位；强制色下弧与轨道改取系统色，打印照原色印出。读屏：可操作时比例作为当前步触发器的描述读出（圆点对读屏隐藏，经 `aria-describedby` 供给「60% complete」），只读展示下当前步的圆点是一个 `progressbar`（`aria-valuenow` / `aria-valuetext`）。新增 `translations.progressLabel` 与 `progressValueText`、圆点的 `data-progress` 状态与覆盖槽 `--xh-steps-indicator-ring-track`。进度环只画在序号圆点上：点状形态给了 `percent`、或取值不是有限数时报新诊断码 `steps.option-ignored` 并按没给处理。
- 2cc5a3b: Steps 新增标记形态轴 `variant`：`number`（缺省，盛内容的序号圆点）与 `dot`（不盛内容的小圆点，只标位置，适合步数多或横向空间紧的流程）。点状形态的圆点是纯位置标记，直径走空间尺 sm / md / lg = 8 / 10 / 12px，不随密度换档；三态由形状区分：没走到的空心粗圈、走过的实心标记色、当前步实心品牌外加一圈同色环，四周留出环的位置、换步不挪版面，竖排连接线仍落在圆点中轴上。root 与 indicator 投影 `data-variant`，新增类型 `StepsVariant` 与覆盖槽 `--xh-steps-indicator-ring-bg` / `-ring-bg-disabled`；强制色下实心点与环改取系统色，打印时照原色印出。点状形态的 indicator 留空，走过的步不再画兜底对号。
- 3c6df6f: Steps 新增只读展示形态 `readOnly`（Web Components `read-only`）：只呈现进度，步骤不可点、不可聚焦、不发事件，也不置灰；语义从 tablist 换成有序列表（`list` / `listitem`，当前步 `aria-current="step"`），面板去掉 tabpanel 语义。`trigger` 不再投影 Action Control，只负责「序号 + 标题 + 说明」的排版：Vue / React 渲染为 `<div>`，Web Components 由作者写成 `<div>`；内距与可操作形态同一把尺，版面不跳。connect 新增 `readOnly`。
- c2ab8e6: Switch 提交中滑块里的环改接加载环家族配方：`thumb` 投影 `data-xh-loading-ring`，环画在滑块的 `::before` 上（此前在 `::after`，是 1px、无轨道的细环），画法与 Spinner 环档一致，起始边取强调色；提交开始与落定时按 `micro` 淡入淡出。`--xh-switch-loading-fg` 与 `--xh-switch-loading-duration` 照旧可用。
- 02f7394: Switch 的滑块可以拖：按住横向移动过 3px 即接管，滑块跟手，拖出两端越拉越沉（24px 橡皮筋）；松手按落点投影 0.06s，过中点即切换，滑块由弹簧带着松手速度落到那一端，期间投影 `data-dragging` / `data-animating`。纵向为主的划动留给页面滚动（轨道 `touch-action: pan-y`），不拖的点按照常切换，拖完浏览器补派的那次点击不会再切一次；RTL 下往左拖是打开。
- e4f4f97: Table 行换位落位与冻结列边界提示：

  - 行换位（拖放与 Alt + 方向键）提交之后，宿主按 `ids` 重排的那一次里，行按旧位置反向补偿、经 `translate` 过渡（`--xh-motion-duration-move` / `--xh-motion-ease-continuous`）滑到新位置，详情行随数据行一起走；此前在宿主重渲那一刻瞬移。减弱动效下即时落位。
  - 冻结列的边界提示：横向滚过之后，紧挨滚动区的冻结列（投影 `data-frozen-edge`）朝向滚动区的一侧出现一道 `--xh-border-default` 描边（新增组件槽 `--xh-table-frozen-edge`），只在确有内容被压住时出现——行首冻结列滚离起始端后、行尾冻结列没滚到末端时，按 `micro` 淡入淡出。`root` 以 `data-at-min-horizontal` / `data-at-max-horizontal` 报横向滚动贴着哪一端（没有冻结列或没量过时两端都算贴着）。新增类型 `TableScrollEdges`。

- acd1065: Table 的加载态改按占位态的两种相位画：

  - 表体为空、正在取数：`loading` 占位投影 `data-xh-loading-ring` 与 `data-loading`，一枚加载环（加载环家族配方，与 Spinner 环档同一副画法）排在文案之前，直径取表格尺寸档的图标档；不再让整块占位呼吸。**删除关键帧 `xh-table-loading-pulse`**（关键帧名是公开面）；`--xh-table-loading-duration` 保留，改为环转一圈的时长，缺省 `--xh-motion-loop-spin`。
  - 已有行时重新取数（排序、翻页、筛选）：此前只写 `aria-busy` / `data-loading`，皮肤没有任何可见反馈；现在表体与表尾保留上一帧、按 `micro` 淡到 `--xh-state-disabled-opacity`，取完再淡回，表头不动。
  - 空态与加载态占位的排版按占位态统一：块向内距 `--xh-space-3`、行内与单元格文字对齐（`--xh-control-px-sm`）、环与文案之间取控件间距、不设最小高（`--xh-table-state-min-h` 缺省由 `8rem` 改为 `0`），字号随表格的尺寸档。

- 93154c8: Table 新增单元格合并、表头分组，冻结列不再要求数字宽度：

  - `cellSpan`（与 antd 的 `spanMethod` 同一种写法）：逐格询问合并区的大小。起点格报 `aria-rowspan` / `aria-colspan`，横向合并的宽度按跨过的列相加；同一行被跨过的格子写 `hidden` 不渲染，下面行里被纵向跨过的在合并区最左那一列留占位（`data-covered`，对读屏隐藏、保住列宽）。纵向合并的起点格投影 `data-row-span`，挂载后按实测行位铺满合并的几行（高度写进私有槽，负外边距让回自己那一行）。合并遇到展开的详情行截断。新增 `cellSpanOf`。
  - 列定义新增 `children`：分组列只在表头占格、横跨它的叶子列（`data-group`），不进列号空间。新增 `headerRows` / `headerRowCount`，表头行按 `level` 逐层渲染（`getHeaderRowProps({ level })`、`getColumnHeaderProps({ value, level })`，Vue / React 的 `XhTableRow` 与 `XhTableColumnHeader` 新增 `level`，WC 在表头行上写 `level` 属性）；较浅的叶子列纵向跨到最后一行，数据行的行号与 `aria-rowcount` 把各层表头都算进去。示例「多级表头与表头分组」改为这种写法，不再手写行号与跨列数。
  - 冻结列的吸附偏移：数字宽度直接累加，其余取挂载后实测的列头宽度，不再从第一列没写数字宽度的列起一律贴边。
  - 机器新增挂载后的版面实测（只在有非数字宽度的冻结列、合并或分组时观察），适配器把 root 节点交给它；新增导出 `tableLeafColumns`、`tableColumnAncestors`、`buildTableHeaderRows`、`tableLayoutNeeds`、`measureTableLayout`、`sameTableLayout`、`TABLE_EMPTY_LAYOUT` 与相应类型。

  皮肤涨在纵向合并格、占位格与分组表头三组规则上。

- 5ce48f4: Table 树形表新增级联勾选，与 Tree 的 `cascade` 同一套算法：

  - `cascade`：行声明了 `parentId` 且 `selectionMode` 为 multiple 时生效。勾父行整枝传导，子行全勾上父行跟着勾中，勾了一部分的父行把手投影 `data-indeterminate` 画半选，禁用行的子树整棵冻结；级联下不接 Shift 范围选。
  - `checkedStrategy`：对外选中值的收敛策略，缺省 `child` 只收叶行，`parent` 收到最高整枝，`all` 收全部勾中的行。
  - 全选在级联下逐棵根整枝传导，基数是够得着的叶行，禁用子树不会被连带勾上。
  - 新增导出 `tableCascadeRoots`、`tableCascadeSelectableLeaves`、`tableCascades`。

- 0dee238: Table 接入 Virtualizer 的正式集合接线口：新增 `virtualizer`，传 Virtualizer 的 `collectionVirtualizer`，`count` 必须等于可见数据行的条数（对不上时明确报错），每个虚拟条目装一行数据行。上下键与 Home / End 按完整行序求落点，落点不在窗口里时先滚进来再交焦点；行号照旧按完整行序报；接上后行拖动换位报 `virtualized` 不可用。Web Components 的表格元素从 Virtualizer 交出的行根上接线（行节点写 `data-xh-part-owner="table"`）。示例「只渲染窗口内的行」改为一万行的正式接线写法。
- a49618c: Tabs 新增 `close-trigger` 部件（Vue / React `XhTabsCloseTrigger`）：紧跟在所属标签之后、与它平级，皮肤把它收进标签面的行尾，点按发出与 Delete / Backspace 相同的 `tab-close`，鼠标与触屏也能关标签；它接 Action Control icon 档 ghost 面、xs 档，对读屏隐藏、不占 Tab 位，`closable` 关闭时收起，标签禁用时留在原地但按不动。按 `collection` 铺开的缺省结构在 `closable` 下自动带上关闭钮。

  新增 `lazyMount` / `unmountOnExit`（语义对齐 Ark UI）：前者把面板内容推迟到对应标签第一次被选中才渲染，后者在标签被选走时卸掉面板内容；面板节点本身常在，`aria-controls` 始终指得到它。connect 新增 `isContentMounted(value)`。Web Components 的面板内容写在面板里的 `<template>` 中时，元素按挂载时机把模板克隆进面板或撤走克隆出的节点。

- d48dbf7: Tabs 放不下时可以在标签带行尾放一颗「更多」下拉：新增 `overflow-trigger` 部件（Vue / React `XhTabsOverflowTrigger`，Web Components 在 root 里、紧跟 list 之后写一颗空的 `<button data-xh-part="overflow-trigger">`）。标签带放不下时钮露面，点开是一张 Menu，列出此刻没有整个露在可见区里的标签（可见区扣掉两端显示着的翻页钮，半露的也列），选中一项即选中那个标签并把它挪进可见区；宽度够时钮收起。标签不会被收起，始终留在标签带与 tablist 里，下拉只是可见区外标签的索引，随标签带位移换项；钮的有无只取决于全部标签放不放得下，与翻页钮同进同退，不会因为钮自己挤窄了标签带而一直留着。

  - 键盘：钮在 tablist 之外、紧跟标签带自占一个 Tab 位，不是方向键走位的一站（方向键只在标签之间走、尽头回绕）；Enter / Space / ArrowDown 展开并落到首项，ArrowUp 落到末项，Escape 收起、焦点回到钮上，选中一项后菜单收起、焦点同样回到钮上。
  - 钮接 Action Control 的 icon 档、ghost 形态，与两端翻页钮同档、与标签同高；不写内容时皮肤画一枚横排三点，菜单开着时与悬停同档的中性面；竖排时排在标签带那一列的列尾、横贯列宽。可及名缺省 `More tabs`，由新增的 `translations.overflowTrigger` 换成本地文案。
  - headless：`TabsApi` 新增 `overflowItems` 与 `getOverflowTriggerProps()`，新增 `tabsOverflowMenuProps(service)`（喂给菜单的机器 props）与类型 `TabsOverflowItem`；`TabsTranslations` 新增 `overflowTrigger`。
  - core：新增 `overflowOutsideWindow` 与类型 `OverflowSpan`：滚动带里落在可见窗口之外的条目，与 `fitOverflowCount` 同一把舍入余量。
  - Web Components：`<xh-tabs>` 新增 `portalContainer` property；下拉的定位层、列表与条目由元素自己建，与工具条的「更多」菜单共用一套。

  皮肤 tabs.css 涨在「更多」钮一节：放了钮的 root 换成两轨网格（钮排在标签带之后、面板横跨两轨），钮的尺寸、兜底字形、打开态、竖排落位与打印时隐藏；另修竖排限了高时标签被压扁到一行字高的问题——标签保持控件高，放不下的那截靠位移露出。

- e494a57: Tabs 标签带的平移补间从标签带节点读 `--xh-motion-duration-move` 与 `--xh-motion-ease-continuous`（此前写死 motion 的 `durations.normal` 与 `standard` 曲线），与指示条滑动同源；减弱动效按标签带所在的作用域判断，容器上的 `data-motion="reduce"` 同样一步到位。
- 21d79f9: Tag 关闭补上退场：点关闭钮后标签原地淡出（途中仍占位、不可交互），播完才写 `hidden`，不再瞬间消失。可关闭的标签根节点带上 scope 派生的稳定 `id`；Web Components 的显隐改照连接层给的 `hidden`。
- 9d0391e: TagGroup 接上列表动效：删掉一枚标签时替身在原处淡出、其余标签从旧位置滑到新位置，新加的标签播进场（同一批按到达顺序错开），首帧就在的标签直接呈现；此前增删都是瞬切、旁边的标签硬跳。退场替身不参与方向键、检索与摘除。tag-group.css 因进场、退场与换位三条规则涨约 0.6 kB。
- b74381e: 新增标签行家族配方 `@xihan-ui/styles/tag-list.css`：多选控件把已选值摆成一行标签时共用同一份排法——行只缩不涨、装不下的标签各自截断、+N 那一枚始终完整，新选中的原地弹出、取消选中的在原处淡出、其余滑到新位置。连接层在标签行上投影 `data-xh-tag-list`，行距经桥接槽 `--xh-tag-list-gap` 交给皮肤。Select 的标签行改接这份配方（`--xh-select-tag-list-gap` 照旧生效），外观与动效不变；Headless 里标签的取数与套 tag 的做法抽成共享模块，供 Combobox、TreeSelect、Cascader 复用。
- e09654b: TagsInput 的标签增删有进退场：首次渲染时已有的标签直接呈现，新落下的标签以 `xh-item-in` 进场、同一批按到达顺序错开，删掉的标签由替身在原处以 `xh-fade-out` 淡出，其余标签沿 `translate` 过渡滑到新位置。标签照常按值渲染、删掉即卸载，写法不变。control 部件在列表动效接上之前投影 `data-instant`，并改为定位元素（退场替身的定位基准）。
- d0e41d0: TagsInput 新增准入判定 `validate`、拒收报告 `onTagReject` 与一组断词符。

  - `delimiter` 可以给一组（`string | string[]`）：打出、粘贴或 Enter 提交时其中任何一个都断词，hidden-input 的提交串用第一个拼接；空数组与空串一样是关掉断词。Web Components 的 `delimiter` 属性仍是单个字符串，一组走 property。
  - `validate(tag, { value, tags })`：用户提交的每个新标签（Enter、断词、粘贴、失焦加入、`addValue` 与就地编辑）逐个调用，返回拒绝码（一个或一组）即拒收。有一个被拒这一次提交就整体不生效、文本原样留在框里；粘贴里有被拒的就不接管，照常粘进框里。就地编辑按 Enter 被拒时留在编辑态、焦点留在编辑框，编辑框失焦时被拒则撤销改写。`setValue` 的整份替换不经过它。
  - `onTagReject`（Vue / Web Components 事件 `tag-reject`）：`{ tags: { tag, reasons }[] }`，原因是 `duplicate`（已在集合里，照常被消费掉、值不变）、`too-many-tags`（到了 `max`）或 `validate` 返回的自定义码。
  - headless 导出 `tagsDelimiters`、`editRejection` 与类型 `TagsInputRejectReason`、`TagsInputRejectCode`、`TagsInputRejection`、`TagsInputTagRejectDetails`、`TagsInputValidateContext`；`appendTags` 的结果新增 `rejections`（含重复项），`rejected` 同时收下被 `validate` 拒收的标签；`splitTags` 与 `tagsDelimiter` 接受一组断词符；`EDIT.SUBMIT` 事件新增可选 `blur`。

- 0100320: TextField 的字数与 `maxLength` 改按字素计。

  - `count`、`atLimit` / `data-at-max` 与 `maxLength` 的截断都按字素计（`Intl.Segmenter`）：组合 emoji、国旗与带变音符的字母各算一个字。此前 `count` 按码点、上限按 UTF-16 码元，一个 emoji 在上限里要占两个以上的位置，与显示的字数对不上。只含常用汉字与拉丁字母的文本行为不变。
  - 输入框不再投影原生 `maxlength`（它按 UTF-16 码元计）。一次编辑超出上限时，连接层截掉这次新插入的文本里放不下的那一截，光标前后原有的内容不动、光标落在保留下来的文本之后，与原生 `maxlength` 的做法一致；输入法组合期间不截，`compositionend` 时再按上限收住。作者的 `setValue` 与受控值照旧截尾巴。
  - 引擎没有 `Intl.Segmenter`（Firefox 125 之前）时退化成按码点计，写进支持面的可选增强层表。
  - headless 导出 `fitToMaxLength` 与类型 `TextFieldFitResult`；`VALUE.SET` 事件新增可选 `composing`。

- da90903: 新增加载环家族配方 `@xihan-ui/styles/loading-ring.css`：连接层在承载者上投影 `data-xh-loading-ring`，配方把它的 `::before` 画成与 Spinner 环档同一副加载环（一整圈 `--xh-border-default` 轨道、起始边取私有槽 `--xh-_loading-ring-fg`，缺省 `currentColor`），随同一部件上的 `data-loading` 淡入淡出、转与停；减弱动效与打印下停成点线环，强制色下轨道 `CanvasText`、起始边 `Highlight`。伪元素的有无与尺寸仍由皮肤给。

  Toast 接上这份配方：

  - 加载中不再转箭头字形，改画加载环，起始边取语气色（`--xh-toast-icon-fg`）。root 与 indicator 新增 `data-xh-loading-ring`。
  - 行首那一格叠两层：`::before` 是环，`::after` 是语气字形。加载落定时环停在当前角度淡出、语气字形淡入，同一格里交叉淡变（此前瞬换）；减弱动效下淡变照常。
  - indicator 的兜底字形按根上的 `data-tone` 换（此前按 indicator 自身的 `data-tone` 换，连接层不在 indicator 上发语气，四档都画成信息字形）。

- acbb2a3: ToolCall 与 Reasoning 首帧不播开合：挂载时已经展开或收起（含在跑时自动展开）的内容与箭头投影 `data-instant`，直接呈现；挂载后第一次开合（用户操作、自动开合、程序化或受控改写）起才按动效走。Reasoning 的标签与时长在「想完」那一下的整句替换淡入，也只在挂载后真的想完时播，首帧就已想完的直接呈现。
- 4920b59: Toolbar 放不下时可以把条目收进行尾的「更多」菜单：新增 `overflow-trigger` 部件（Vue / React `XhToolbarOverflowTrigger`，Web Components 在 root 末尾写一颗空的 `<button data-xh-part="overflow-trigger">`）。放了它的工具条不再折行，宽度不够时放不下的条目按文档序从尾部起收起，钮露面，点开是一张 Menu：菜单里的文字取条目的可及名，写了 `aria-pressed` 的开关条目是勾选项，工具条上的分组与分隔线在菜单里画成分隔线，选中一项即替收起的条目触发它自己的点击；全部放得下时钮收起。容器变宽变窄、条目增减或改写、字体加载后自动重算，焦点所在的条目被收起时焦点交给「更多」钮。没放钮的工具条照旧折行。

  - 键盘：「更多」钮是方向键走位的最后一站（End 落到它上面，收起的条目跳过）；横排时 ArrowDown / ArrowUp / Enter / Space 展开菜单，竖排时上下键仍归工具条走位；Escape 收起菜单、焦点回到钮上。工具条只接没被条目处理过的方向键：菜单触发器用上下键展开菜单时不再同时走位。
  - 钮接 Action Control 的 icon 档、ghost 形态，与条目同档；不写内容时皮肤画一枚横排三点，菜单开着时与悬停同档的中性面。可及名缺省 `More`，由新增的 `translations.overflowTrigger` 换成本地文案（Toolbar 新增 `translations` prop）。
  - headless：`ToolbarApi` 新增 `overflowItems` 与 `getOverflowTriggerProps()`，新增 `toolbarOverflowMenuProps(service)`（喂给菜单的机器 props）、`toolbarOverflowTriggerQuery` 与类型 `ToolbarOverflowItem`、`ToolbarRefs`；机器新增 `getRootEl` ref，适配器在挂载前交出 root 节点。
  - core：新增溢出收纳原语 `fitOverflowCount`、`measureOverflowLayout`、`trackOverflowLayout` 与类型 `OverflowAxis`、`OverflowLayout`、`MeasureOverflowOptions`、`TrackOverflowOptions`。
  - Web Components：`<xh-toolbar>` 新增 `translations` 与 `portalContainer` 两个 property；「更多」菜单的定位层、列表与条目由元素自己建。

  皮肤 toolbar.css 涨在收纳一节：放了钮的根不折行、条目不压缩，收起后多出的分隔线与收空的分组让开，组里留下的最后一段补回末端圆角，以及钮的兜底字形、打开态与收起规则，体积基线随之重落。

- 6accada: Tooltip 新增提示组与跟随鼠标。`XhTooltipProvider`（Vue / React）与 `<xh-tooltip-provider>` 容器元素（Web Components，`display: contents`）把子树里的提示放进同一组：组内共用接替窗口、同一时刻只开一个，不同组互不接替；组上的 `openDelay` / `closeDelay` / `skipDelayDuration` 作为组内提示的缺省，提示自己写的优先。Headless 导出 `createTooltipGroup` 与 `TooltipGroup` / `TooltipGroupOptions`，没放进 Provider 的提示归页面级的那一组。`followCursor` 让由指针打开的提示锚在指针落点上并随移动重新落位，触屏与键盘聚焦时锚回触发器；跟随中的定位层投影 `data-follow-cursor`，浮层本体不接指针。
- 3e6adbb: Tooltip 新增跳过等待的接替窗口 `skipDelayDuration`（默认 300ms，Web Components 属性 `skip-delay-duration`）：同页的提示共用这个窗口，另一个提示还开着、或刚收起一个不到这么久时，指向下一个不再等 `openDelay`、也不播进场，直接接替，上一个随之收起（此前每一个都要等 700ms、都要滑入，横扫工具栏时提示一个个等、一个个滑入）。0、负数或非有限数表示不参与接替。

  - 接替打开的提示在 content 上投影 `data-instant`，皮肤的进场写在 `:not([data-instant])` 下；退场照常。
  - 机器新增 context `instant`，窗口时长的缺省值 300ms 登记为停留时长。

- b059a09: Tour 步骤的 `target` 除 CSS 选择器外，还接受元素与返回元素的函数（新类型 `TourTarget`）；已脱离文档的元素按取不到处理。进入某一步时声明的目标还没挂上，组件盯住组件所在的根节点等它出现，期间气泡不露面；等到了即滚进视口、定位并高亮。新增 `targetTimeout`（Web Components `target-timeout`，缺省 3000ms，0 即不等）：等满仍没有，该步改在视口中居中、不画高亮框与箭头，`anchored` 随之为 false，不再等待；目标之后才挂上来时调用 `remeasure()` 重新锚定。展开与每次换步重新开始等，收起即撤掉观察与计时。headless 新增常量 `TOUR_TARGET_TIMEOUT`。
- d944214: Transfer 新增分页 `pageSize`。

  - `pageSize`（Web Components 属性 `page-size`）：给了即分页，两侧各翻各的，只渲染当前这一页，其余条目带 `hidden`，方向键与 roving tabindex 只在这一页里走。全选、三态、`panel-count` 的 `data-count` / `data-checked-count` 与搬运仍按整侧（分侧 + 搜索之后）算。搜索串一变该侧回到第 1 页；条目搬走、全集或每页条数变了之后页数变少时页码夹回最后一页。
  - 面板插槽（Vue 作用域插槽 / React 函数式 children）新增 `total`、`page`、`pageCount` 与 `setPage(page)`，翻页器用分页组件拼进面板；元素新增方法 `filteredItems(side)`、`currentPage(side)`、`pageCount(side)` 与 `setPage(side, page)`。
  - headless：API 新增 `filteredItems`、`pageSize`、`page`、`pageCount`、`setPage`，`visibleItems` 改为分侧 + 搜索 + 分页之后（不分页时与原来相同）；导出 `transferPageSize`、`transferPageCount`、`transferClampPage`、`transferPageItems` 与 `transferPageKey`；机器 context 新增 `sourcePage` / `targetPage`，事件新增 `PAGE.SET`。

- feed42d: Transfer 的占位态按设计真源的占位态一节补齐：
  - 首次加载时 `loading` 部件在文案前转一枚加载环（连接层投影 `data-xh-loading-ring` 与 `data-loading`，环走加载环家族配方）。
  - 在途占位只接管这一侧的首次加载：这一侧已有看得见的条目时列表原样留着、按 `micro` 淡到 `--xh-state-disabled-opacity`，在途占位让位（此前不看有没有条目，一律与列表同屏）。
  - 空态、加载与分组标题的文字由 `--xh-fg-subtle` 改为次要文字 `--xh-fg-muted`。皮肤补上 `family/motion.css` 的引入，单独引入时加载环照样转。
- 3b3c8a8: Tree 新增节点级加载态与缩进参考线：

  - `loadingValue`：正在取子节点的分支，报告 `aria-busy` 并投影 `data-loading`，展开箭头换成转圈、不再按开合转向；减弱动效与打印下转圈停住，静止字形仍在。取数归作者，文档示例「异步加载子节点」改为这种写法，不再放占位行。
  - `lines`：缩进参考线，`tree` 部件投影 `data-lines`，皮肤在每一层子层的行首画一道竖线，落在父节点展开箭头的中线上、贯穿这一层的全部子孙；颜色取内部分隔线，公开槽 `--xh-tree-line-color`，强制色下取 `GrayText`。只是外观，不改结构与键盘。

  皮肤涨在参考线（含强制色）与转圈（含减弱动效与打印的停转）两组规则上。

- 89df97c: Tree 的整树加载态按占位态的两种相位画（节点级的 `loadingValue` 不变）：

  - 还没有节点、正在取：`loading` 占位投影 `data-xh-loading-ring` 与 `data-loading`，一枚加载环（加载环家族配方）排在文案之前，直径取尺寸档的图标档；此前只有一行静态文字。
  - 已有节点时重新取数：`tree` 部件投影 `data-loading`，行保留上一帧、按 `micro` 淡到 `--xh-tree-row-loading-opacity`（缺省 `--xh-state-disabled-opacity`）并不接指针，取完淡回，树框不淡；此前除 `aria-busy` 外没有任何可见反馈。
  - 空态与在途占位排版统一：字号与行内内衬随尺寸档与条目同档、文字取 `--xh-fg-muted`（此前 `--xh-fg-subtle`）、正文行高；新增 `--xh-tree-loading-gap` 管环与文案的间距。

- f389fbd: TreeSelect 多选的已选项在触发器里排成标签，与 Select 同一套呈现：新增 `tag-list` 部件与 `maxTagCount`（默认 3，其余合成 `+N`），标签与 +N 套库里的 tag、走标签行家族配方与列表动效；触发器外可放带删除钮的标签。新增 `api.tags` / `overflowCount` / `overflowText` / `deselect` 与文案 `translations.deleteItem` / `overflowTag`。Vue / React 的自动结构在 `multiple` 时直接铺出标签行，手写时用 `XhTreeSelectTagList`、`XhTreeSelectTag`、`XhTreeSelectTagLabel`、`XhTreeSelectOverflowTag`、`XhTreeSelectItemDeleteTrigger`；Web Components 用 `tag-list` / `tag` / `overflow-tag` / `item-delete-trigger` 角色并按元素的 `tags` 渲染，另补 `deselect` 方法。行距槽 `--xh-tree-select-tag-list-gap`。
- 252e7b4: TreeSelect 的占位态按设计真源的占位态一节补齐：
  - 整树首次加载时 `loading` 部件在文案前转一枚加载环（连接层投影 `data-xh-loading-ring` 与 `data-loading`，环走加载环家族配方），此前只是一行静态文字；已有节点时后台刷新保留上一帧，`tree` 按 `micro` 淡到 `--xh-state-disabled-opacity`。
  - 分支首次展开取子项的 `branch-loading`、`branch-empty`、`branch-error`、`branch-retry-trigger` 此前没有皮肤，补齐：三种占位落在子层的位置、与子层同一缩进，文字取材质的次要文字、字号随档；在途一枚加载环（`branch-loading` 同样投影 `data-xh-loading-ring` 与 `data-loading`），失败一枚取 `--xh-fg-danger` 的警示字形，重试钮排在说明之下、取品牌色，悬停出下划线。新增 `--xh-tree-select-branch-status-py`、`-branch-status-fg`、`-branch-status-font-size`、`-branch-error-fg`、`-branch-retry-fg` 覆盖槽。
- 3148b54: TreeSelect 新增浮层内搜索：`searchable` 打开 `input` 部件（放在 content 中、tree 之前），展开时焦点先落在搜索框上；输入即按 `filter`（缺省为标签大小写不敏感包含）把树裁到只剩命中节点，命中节点保留整棵子树、祖先自动展开，搜索中的展开单独记、不改写 `expandedValue`。手写的整棵树里没命中的节点由连接层带 `hidden` 收起，键盘导航只走命中的那几枝；无命中时空态改说新文案 `translations.noMatch`，搜索框可及名取 `translations.searchInput`。树里打可打印字符接到检索词末尾并把焦点交回搜索框，下方向键从框进树，Escape 先清空检索词，收起浮层即清空。新增 `api.searching` / `inputValue` / `setInputValue` 与 `getInputProps()`；Vue / React 新增 `XhTreeSelectInput`，自动结构在 `searchable` 时铺出搜索框；Web Components 新增 `searchable` 属性、`filter` property、`input` 角色、`searching` / `inputValue` 读口与 `setInputValue` 方法。样式槽 `--xh-tree-select-input-*` 与 `--xh-tree-select-search-divider`。浮层的滚动面从整块 content 改为 tree（与 Select 的 list 同一做法）：content 只作外壳，搜索框与底部操作区钉在树的上下沿不随行滚走，三端的自绘滚动条改接在树上。
- 341c876: TreeSelect 新增 `virtualizer`，与 Tree、Select 同一套 CollectionVirtualizer 接线：`count` 必须等于当前可见行数（不等即报错），键盘、连打检索与展开时的锚点按完整可见行的数据算，由桥把目标行滚进窗口再交接焦点；持焦点的行被窗口淘汰不再清掉锚点。三端自绘滚动条接管 Virtualizer 的视口，Web Components 经 `getRenderedItemRoots` 认领窗口里的节点。与 `searchable` 同开会明确报错：搜索视图的可见行由组件裁剪，外部 `count` 无从对齐。
- f4e3150: Tree 新增 `size` 轴（`sm` / `md` / `lg`，缺省 `md`），三端同名：root 投影 `data-size`，叶子行与分支行按同一档投影 `data-xh-collection-size`（此前固定 `md`）。走集合家族的尺寸档：行的块向内衬取 `--xh-list-option-py-*`、行内内衬 / 间距 / 字号取 `--xh-control-px-*` / `-gap-*` / `-font-*`、展开箭头与对号盒及拖拽把手取 `--xh-control-indicator-*`、层级缩进 sm / md / lg 为 `--xh-space-3` / `-4` / `-5`，行外字形随图标档。md 与此前逐项一致；行字号的缺省由 `--xh-text-body-size` 改为同值的 `--xh-control-font-md`。
- feb8c8b: Typography 行内文字新增 `strikethrough`、`underline`、`mark` 三个开关（Web Components 写在 `text` 节点上的同名布尔属性），投影 `data-strikethrough` / `data-underline` / `data-marked`，与 `variant`、`tone`、`weight` 叠加；删除线与下划线可并存。标记与文本高亮的命中片段同一副淡底、字色与跨行收边，写了 `tone` 时换成该族；强制色下改用系统高亮反色，打印时保留底色。新增组件槽 `--xh-typography-text-underline-offset`、`--xh-typography-mark-px`、`--xh-typography-mark-radius`、`--xh-typography-mark-bg`、`--xh-typography-mark-fg`。需要删除或标出的原生语义时把标签写成 `del` / `s` / `mark`。typography.css 的体积基线随这几条规则与强制色、打印两块上调。
- a11a7ed: Virtualizer 新增三种滚动形态：

  - `scrollContainer: 'window'`：列表铺在页面里、随整页滚动。视口不再是滚动框（皮肤撤掉 overflow 与定高）、不占 Tab 位，投影 `data-scroll-container="window"`；列表在页面里的起点由内核现量，不必再算 `scrollMargin`。
  - 条目增删时钉住视口：视口里第一条按 `getItemKey` 给出的身份放回原处，往前插入条目时视口不跳。`anchor: 'end'` 另外从最新一条看起、贴底时内容再长也继续贴底，用户翻离底部就不再拽回；视口投影 `data-anchor="end"`，不足一屏时条目贴着底部排。写回滚动量时若内容层还没长高、被浏览器夹住，等内容层长高再补上。
  - `stickyIndices`：登记要钉在视口起点的条目（分组标题），滚过之后一直钉着、由下一个接替；条目外壳投影 `data-fixed`，按 `position: sticky` 留在文档流里，新增槽 `--xh-virtualizer-sticky-bg`。快照条目新增 `sticky` 字段。
  - 新增导出类型 `VirtualizerScrollContainer`、`VirtualizerAnchor`。

  皮肤涨在随整页滚动的视口、贴底排布、钉住标题的定位与实底，以及它在高对比档里补的系统描边上。

### Patch Changes

- c915266: Anchor 指示条只在换节时滑：首次落位、同一节的重量（窗口缩放、换上正式字体、链接变高）直接到位，指示条投影 `data-instant`，不再拖尾或伸缩一下。
- 3e8da55: Carousel 轨道的位移由内联 `transform: translateX(…)` 改为独立的 `translate` 属性（横排只写横向一支，竖排写 `0px <位移>`），过渡与拖拽、落定期间的 `will-change` 随之改到 `translate`。画面不变；在样式里给轨道写 `transform` 的作者，现在它会与位移叠加而不是被内联值盖掉。
- 514f427: 直角坐标图的柱、折线点与数据点按自变量的值对齐，不再按位置：类目换了次序时柱在过渡里滑到新位置、高度不变；时间序列往后推一格时同一天的点平移过去，不再与相邻的点串值。标记与焦点代理上的 `data-key` 随之改为按自变量取值。
- 987fe64: 直角坐标图横向时，数值轴的末端落在刻度上：刻度数改按两端标签的实测宽度加两行字高的间隙估算，取整与坐标轴用同一个刻度数。原先取整按 80px 一个刻度估、坐标轴按标签宽度排得更密，两者步长不同，定义域的末端会落在两个刻度之间。
- 6f483bc: Cascader 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- a97c866: Cascader 悬停展开不再闪：`expandTrigger: 'hover'` 下指针每扫过一个父项，子列换一批条目时都重播一遍淡入加 5 级错开。列的进场改为只在列头一次出现时播（浮层展开、此前收着的子列铺出来）；展开路径换到同列另一个父项时，连接层给露面的条目投影 `data-instant`，皮肤的进场写在 `:not([data-instant])` 下，换内容不重播。收起即归零，下次展开照常播。
- 6bc1aee: 图表的数据晚于尺寸到达时仍按首次出现入场，三个适配器的入场动画一致。原先内核只把「从未显示过场景」认作首次出现，Web Components 的 `data` 只走 JS property、总在元素连上并量完尺寸之后才赋值，数据到来被当成一次更新：漏斗图、雷达图不展开，层级图、桑基图反而按更新插值而不是淡入，饼图的标签、引导线与环形中心不等扫开，迷你图的末点不等笔尖；Vue 与 React 异步取数时也一样。

  现在按正在显示的画面里有没有画得出来的数据标记来认：没有就是首次出现，数据到来播完整的入场；空态里已画出的坐标轴与网格从原处过渡，不重新淡入；还没有数据时不播。涉及直角坐标图、漏斗图、关系图、层级图、饼图、雷达图、桑基图与迷你图。

- 1cb1f88: 关闭钮按身份统一：

  - ImageViewer 的叉是悬浮在媒体上的单图标动作，改走 Action Control floating 档 sm（40px、圆形），与翻页钮同一身份；此前 standard 档是 4px 方角、liquid 档才是圆形。
  - Citation 预览面里的收起钮改用控件圆角，与其它面板内的关闭钮一致。

- 2002322: 代码类面的缺省档与强调色对齐：

  - CodeView、DiffView 不写 `size` 时字号改为 md 档，与面内按钮同档（此前正文 sm、按钮 md）。
  - CodeView 行号槽的分隔线改用 `--xh-border-subtle`（内部分隔），与 DiffView 一致。
  - CodeView 高亮行改为中性淡底 + 行首强调条（`--xh-bg-subtle` + `--xh-border-strong`），不再用只表达选中的品牌淡底。
  - Log 行高缺省改走 `--xh-text-code-leading`（1.5rem），与 CodeView 同一把尺；按 `rows` 定高的视口随之变高，要维持原密度可写 `--xh-log-line-height: 1.25rem`。

- f882b05: ColorPicker 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 52f89e3: Combobox 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 90af371: Command 检索过滤筛掉又露出来的结果直接呈现，不再逐键重播上浮与错开；只有新插进列表的命令才按到达顺序上浮错开。
- 31a95f4: Command 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- cb2bddc: ContextMenu 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 42c4d0e: DatePicker 打开时时间列各自停在选中的那一格（直接到位），之后选中值变了，换了格的那一列平滑滚过去；减弱动效下直接到位。
- 67dbe4e: DatePicker 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 40402e8: DateRangePicker 打开时时间列各自停在选中的那一格（直接到位），之后选中值变了，换了格的那一列平滑滚过去；减弱动效下直接到位。
- e6cf5a1: DateRangePicker 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 97bd596: Dialog 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，content 与遮罩投影 `data-instant`、不再在页面载入时播一遍面板升起与遮罩淡入；第一次收起照常播退场，之后每一次打开照常进场。
- 63580f2: Accordion、Collapsible、Reasoning、ToolCall 的内容区中途反向时从此刻的开合程度接着走：展开到一半点收起不再先跳到全开再收，收起到一半再展开也不再先塌成 0。翻转那一刻（宿主提交之后、绘制之前）按上一段的曲线算出开到几成，把新一段关键帧拨到按它自己的曲线恰好是这几成的时间点；时长与曲线仍由皮肤给出。
- 87af61e: Drawer 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，面板与遮罩投影 `data-instant`、不再在页面载入时整幅推入；第一次收起照常播退场，之后每一次打开照常推入。
- e9cab76: FileUpload 的传输收尾与文件列表补上动效。传完那一刻进度条不再当场收起：填充先走满（move），随后整条淡出（exit，延后一个 move），淡出播完机器才让连接层给进度条写 `hidden`；行首对号在同一时刻淡入，与淡出的条子交叉。进度条的显隐改由连接层的 `hidden` 表达（没在传也没刚传完的一律 `hidden`），皮肤只按 `data-state='uploading'` 给不透明。填充的平移乘 `--xh-direction-sign`，撤掉 `:dir(rtl)` 分支。

  文件列表接上 core 的 `trackListMotion`：首帧就在的文件直接呈现（列表在动效接上之前带 `data-instant`），之后收下的一批按到达顺序错开进场，删掉的那一行由替身在原处淡出，其余行滑到新位置；列表晚于根挂上时，后来出现的条目照常进场。替身的 `data-state` 换成 `closed` 后，传完 / 失败的行首标记与失败配色从进度条的 `data-state` 读回，退场途中文件名不再往行首跳。

- 947d249: FloatButton 挂载时已展开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，展开组投影 `data-instant`、里面的动作不再在页面载入时逐条冒出；第一次收起照常逐条缩回，之后每一次展开照常冒出。
- 32c2ee9: FloatingPanel 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- b72b07f: GridList 与 TagGroup 改为共用一份网格集合行为（选中集的归一与切换、方向键与连打检索、Tab 进组的落点、全选、按键分派、行内控件放行），公开 API 不变。统一过程中两者向对方看齐的几处：

  - TagGroup 的键盘入口放行输入法组合态与可编辑目标；按住 Enter / Space 的连发只切换一次（此前复选会来回翻转）；点标签里作者放的链接、按钮不再改选中；`defaultValue` 按 `selectionMode` 归一（`none` 下为空、`single` 截到一条），与 GridList 一致。
  - GridList 在 `single` 模式下调 `toggle(value)` 改为选中这一条；此前会把旧值留下、新值被截掉。

- 039fcb4: GridList 的键盘处理放行输入法组合态与可编辑目标：组合中的按键（`isComposing` 或 `keyCode` 229）归候选框，落在输入框、文本域与可编辑区上的按键归那个控件，包括行外的（空态、加载态里作者放的输入框同在 grid 之内）。此前在这类输入框里打空格会选中焦点行，打字会被连打检索吞掉，确认候选词的那一下 Enter 会触发焦点行的主操作。
- e316d5f: HoverCard 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- cfca3d1: ImageViewer 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 6ecdd56: ImageViewer 图片的平移、旋转与翻转缩放由一条内联 `transform` 拆成独立的 `translate`、`rotate`、`scale` 属性（作用顺序与原来一致，画面不变）；过渡与拖拽、惯性期间的 `will-change` 随之改写。
- dc69845: Menu 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- db92826: Menubar 挂载时已展开某一张（`defaultValue`，或受控 `value` 初值不为空）时直接呈现，那一张 content 投影 `data-instant`、不再在页面载入时播一遍滑入；整条收起照常播退场，之后每一次展开照常进场，换张仍然瞬时。
- d60176f: NavigationMenu 挂载时已展开某一项（`defaultValue`，或受控 `value` 初值不为空）时直接呈现，那一项 content 投影 `data-instant`、不再在页面载入时播一遍弹出；展开项第一次变化起照常进退场。
- 0654f52: NavigationMenu 指示条只在换项时滑：首次落位、同一项的重量（窗口缩放、换上正式字体、入口变宽）直接到位，指示条投影 `data-instant`，不再拖尾或伸缩一下。
- e950665: NavigationMenu 换张瞬时：在两张之间换时两侧 content 都投影 `data-instant`、不播进退场，与 Menubar 一致；用共享外壳（viewport）时不再新旧两张上下叠放、外壳先变高再塌回。外壳自己承担首开弹出与末收收回（投影 `data-state` / `data-instant`），外壳里的面板只随之淡入淡出。
- 25db668: Notification 增删卡片时其余卡片从旧位置过渡到新位置，不再整张跳位：

  - `trackListMotion` 新增 `depart` 选项（缺省 true）：传 false 时不放离场替身，只做到达与换位，给条目自己带退场、播完才收起的集合用；选项类型以 `TrackListMotionOptions` 导出。
  - Notification 的卡片改由它追踪（`depart: false`），皮肤给卡片补上 translate 的 move 过渡。

- 0c8d389: 浮层关闭那一刻就把焦点交回触发器，不再等退场动画播完。此前 Dialog、Drawer、Popover、Popconfirm、Command、Tour、ImageViewer 与 Select 等锚定列表在关闭同一拍把内容设为 inert，焦点被浏览器收到 body 上，要等退场结束再过一帧才归还，这段时间里键盘与读屏用户「不在任何地方」。

  - `createFocusScope` 的返回值新增 `returnFocus()`：立即按原有规则归还焦点，归还过的域卸载时不再重复归还；`reactivate()` 恢复归还资格。返回值类型以 `FocusScopeHandle` 导出。
  - 模态浮层关闭那一刻先撤下背景失活（滚动锁仍保留到退场结束），背景里的触发器才能接住焦点；退场中途重开时补回。

- e215ed3: Pagination 省略位浮层的 `openDelay` / `closeDelay` 改经机器的定时原语：负数、NaN 与无穷此前被 `setTimeout` 当成 0 立即触发，现在与 Tooltip、HoverCard 一样报 `INVALID_DELAY`（开发环境抛出，生产环境上报并不起计时）。合法取值的行为不变。
- 16d130f: Popconfirm 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，content 投影 `data-instant`、不再在页面载入时播一遍弹出；第一次收起照常播退场，之后每一次打开照常进场。
- d61751b: Popover 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，content 投影 `data-instant`、不再在页面载入时播一遍弹出；第一次收起照常播退场，之后每一次打开照常进场。
- ddd8a73: RadarChart 多系列入场按系列次序错开一步（封顶），与 CartesianChart 多系列同一种入场，叠在一起的多边形看得出谁是谁。
- e7f1f93: Select 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- faf5e64: SideNav 折叠 / 展开：整栏宽度按 move 过渡，放在 Layout 侧栏里时与侧栏同步；折叠进行中根投影 `data-animating`，行文字、展开箭头与分组标题先淡出、宽度落定才裁成图标栏（展开时落定之后才淡入），分组标题在图标栏里留着高度并画一道细分隔，行不再上下跳。分支箭头按书写方向转向（rtl 下收起指向左侧）。折叠态弹出分支改按锚定列表的 `xh-overlay-slide-in / out` 进退场。皮肤体积随之增长（side-nav.css 约 2 KB）。
- 90c1249: SideNav 的 `XhSideNavLink` 新增 `asChild`（Vue / React）：借用作者的路由链接当链接，不再渲染自己的 `<a>`，部件的解剖、家族标记、按压与聚焦接线合到路由链接渲出的元素上，跳转交给路由。条目数据没给 `href` 时 connect 不再写出空的 `href` 键，免得盖掉路由链接自己算出的地址。Web Components 的 `link` 本来就是作者写的节点，无需改动。组件文档新增「接路由」一节。
- 9c0a20e: SideNav 折叠态悬停弹出的等待挪进状态机：此前连接层用一个模块级的计时器写死 100ms，同页多台侧栏共用同一个句柄（一台的指针离开会撤掉另一台的等待），卸载时也不撤销，到点仍往停掉的机器送事件。现在每台机器各自持有等待，卸载时撤销；时长取 `HOVER_INTENT_OPEN_DELAY`，与 Menu 子菜单的缺省同源，取值不变。新增内部事件 `POPOUT.HOVER` / `POPOUT.HOVER_END`。
- c4e95ea: Sortable 键盘重排时被拖那一项与让位的邻项同一段一起逐格滑（根投影 `data-drag-mode`）；放下或取消之后各项从原处滑回自己的排布位，取消时不再瞬间回位；指针放下的那一项仍由弹簧收进。
- a714f3f: Sortable 条目的让位、跟手与归位位移，以及落点线的位置，由内联 `transform: translate3d(…)` 改为独立的 `translate` 属性；皮肤的让位过渡与归位期间的 `will-change` 随之改到 `translate`。画面不变。
- f9a8307: Steps 推进时三个通道一起走：连接线沿行向从这一步填到下一步（rtl 翻转、回退时反向收回），标题换色淡变，走过那一步的对号淡入；首帧就走过的步（序号圆点投影 `data-instant`）直接呈现。
- f69e9c9: HierarchyChart 旭日图入场改为与 PieChart 同一手势：扇区都收在整圈的起始角上，起止角一起按比例放开、每一圈顺着扫开，不再各扇区在自己的起始角原地展开。
- 4763e90: Tabs 指示条只在换项时滑：首次落位、同一项的重量（窗口缩放、换上正式字体、标签变宽）直接到位，指示条投影 `data-instant`，不再拖尾或伸缩一下。
- 17ba3f0: Tabs 换位之后（拖动放下、键盘挪位、宿主重排）挪了位置的标签与分隔线从原处滑到新位置，与指示条同一段 move 一起走，不再标签瞬跳、指示条却在滑；减弱动效下直接到位。
- 0b720f0: TimePicker 打开时时间列各自停在选中的那一格（直接到位），之后选中值变了，换了格的那一列平滑滚过去；减弱动效下直接到位。
- eae4884: TimePicker 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 142cdd4: TimeRangePicker 打开时时间列各自停在选中的那一格（直接到位），之后选中值变了，换了格的那一列平滑滚过去；减弱动效下直接到位。
- 9921870: TimeRangePicker 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- ef7e2c1: Tooltip 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，content 投影 `data-instant`、不再在页面载入时播一遍滑入；第一次收起照常播退场，之后每一次打开照常进场。接替窗口内打开直接呈现的行为不变。
- b0237fc: Tour 收起时气泡与高亮框在原处播完退场：此前一收起就把位置与高亮框几何清成 0，退场期间两者会一路滑向视口左上角；改为展开那一刻清掉再量。锚定步在量到高亮框之前不再先按 0 几何画出来（从居中步回到锚定步时框不再从左上角飞过去）。
- 3033774: Tour 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 4cb4c5d: Tour 换步时气泡与聚光框同一段时长、同一条曲线一起滑到下一个目标（定位层与聚光框在这一段投影 `data-animating`），不再卡片先瞬移、光圈后到；减弱动效下同时到位。页面滚动与视口缩放时两者跟手，聚光框不再拖尾。
- fd991c6: 修正 Transfer 与 Virtualizer 组合时的列表布局：虚拟化 viewport 与自绘竖向滚动条现在铺满面板的列表内容区，不再在底部留下空白。
- 8f0dcc0: 修正 Transfer 与 Virtualizer 组合时的滚动条接线：三端自绘滚动条改为跟随每侧真实的 Virtualizer viewport，隐藏原生滚动条，并保持面板布局与普通 Transfer 一致。
- c8582ae: Tree 拖放落下不再瞬移：拖放与 Alt + 方向键提交搬家时，连接层先记下每一行的排布位，宿主写回 `collection` 的那一次重排里，行按旧位置反向补偿、经皮肤的 `translate` 过渡（`--xh-motion-duration-move` / `--xh-motion-ease-continuous`）滑到新位置；换了父、被宿主重建的节点按节点值认回。减弱动效下 move 为 1ms，即时落位。落点线与换父描边的缺省色由 `--xh-border-control-focus` 改为 `--xh-bg-brand`，与 Table、Sortable 同一种（暗色下二者此前不同色）。
- 3e1ebd5: Tree 的 `requiredParts` 不再包含 `item`：空树与由脚本随后铺出条目的写法（虚拟化窗口、异步取数）在挂载那一刻没有条目，自定义元素不再为此报 `wc.missing-part`。
- 975db1c: TreeSelect 挂载时已打开（`defaultOpen`，或受控 `open` 初值为 `true`）时直接呈现，带进场的部件投影 `data-instant`、不再在页面载入时播一遍进场；第一次收起照常播退场，之后每一次打开照常进场。
- 57922f2: 图表的路径类标记在数据更新时按几何参数插值，不再第一帧就跳到终态：

  - `@xihan-ui/viz` 新增 `PathSegment` 与 `segmentsPath()`；`PathMark` 可带 `segments`（由折线段拼成的几何参数），前后两帧段数与每段点数相同时过渡逐点插值并重新生成路径，形状不同时仍只淡变。
  - 直角坐标图的刻度线、棒棒糖的杆、箱线的须与中位线、小提琴轮廓、K 线的影线与美国线、瀑布连接线，以及关系图的箭头都带上折线段几何：值域变化或图例切换时与同一数据的点、实体、刻度字同步移动。刻度线拆成按刻度值键控的独立标记。

- Updated dependencies [c48171d]
- Updated dependencies [df3d2ac]
- Updated dependencies [f660e16]
- Updated dependencies [25ccc68]
- Updated dependencies [6dec15e]
- Updated dependencies [a85b582]
- Updated dependencies [ef5c1ea]
- Updated dependencies [a72c5bb]
- Updated dependencies [41a393e]
- Updated dependencies [fac80f7]
- Updated dependencies [4e619a5]
- Updated dependencies [e19c0b4]
- Updated dependencies [3092b47]
- Updated dependencies [d210959]
- Updated dependencies [d1cca09]
- Updated dependencies [65d6fc3]
- Updated dependencies [467c967]
- Updated dependencies [bc8120d]
- Updated dependencies [f7cec9b]
- Updated dependencies [768b06f]
- Updated dependencies [6356589]
- Updated dependencies [94aee78]
- Updated dependencies [8a2b0fa]
- Updated dependencies [c292b0f]
- Updated dependencies [1b0701c]
- Updated dependencies [7878927]
- Updated dependencies [ad0b9da]
- Updated dependencies [9c6d582]
- Updated dependencies [c17f6e3]
- Updated dependencies [245995e]
- Updated dependencies [684cf13]
- Updated dependencies [7192b57]
- Updated dependencies [5c79ac0]
- Updated dependencies [608cc0a]
- Updated dependencies [cac2eaf]
- Updated dependencies [560242d]
- Updated dependencies [25db668]
- Updated dependencies [8ca7eaa]
- Updated dependencies [0c8d389]
- Updated dependencies [0b00a9b]
- Updated dependencies [a6d52e5]
- Updated dependencies [e90cad8]
- Updated dependencies [f2e9fb0]
- Updated dependencies [4edea3b]
- Updated dependencies [7bf67f9]
- Updated dependencies [606ef8d]
- Updated dependencies [2f6e6b3]
- Updated dependencies [3469140]
- Updated dependencies [648c368]
- Updated dependencies [1b7ad21]
- Updated dependencies [d48dbf7]
- Updated dependencies [4920b59]
- Updated dependencies [6d95e8c]
- Updated dependencies [89d611f]
- Updated dependencies [29b6d45]
- Updated dependencies [018c0e1]
- Updated dependencies [200eccb]
- Updated dependencies [1ce8606]
- Updated dependencies [3536b2b]
- Updated dependencies [f40cf71]
- Updated dependencies [dd883d7]
- Updated dependencies [27a61c2]
- Updated dependencies [02f3921]
- Updated dependencies [f74b290]
- Updated dependencies [3501667]
- Updated dependencies [1937ab6]
- Updated dependencies [57922f2]
- Updated dependencies [a551a9a]
- Updated dependencies [65efb60]
- Updated dependencies [a6d5ad7]
- Updated dependencies [ad17b85]
- Updated dependencies [82b083b]
- Updated dependencies [017ed3c]
- Updated dependencies [6b02e77]
- Updated dependencies [4403744]
- Updated dependencies [cc759f8]
- Updated dependencies [6e39397]
- Updated dependencies [b2f213a]
- Updated dependencies [1898319]
- Updated dependencies [21e59f2]
- Updated dependencies [30ac1bc]
- Updated dependencies [bfbf28b]
  - @xihan-ui/motion@3.0.0
  - @xihan-ui/core@3.0.0
  - @xihan-ui/viz@3.0.0
  - @xihan-ui/pointer@3.0.0

## 2.1.0

### Minor Changes

- 1ed8a8d: Listbox / Select / Combobox / Mention / Command 补上 `item-prefix` 与 `item-suffix` 两个部件和对应的逐条钩子。

  这五家的行首那一格一直空着：它们的 `item-indicator` 是行尾的选中对号，不是前导图标槽（那是菜单族的用法）。所以想给选项配个国旗、给候选人配个头像、给命令配个图标，只能走整条替换的 `item` 插槽 / `renderItem`，代价是文字与副文本全要自己重搭。

  ```vue
  <XhSelectRoot :collection="countries" label="国家">
    <template #item-prefix="node"><CountryFlag :code="node.value" /></template>
  </XhSelectRoot>
  ```

  ```tsx
  <XhMentionRoot
    collection={people}
    renderItemPrefix={(node) => <XhAvatar name={node.label} size="sm" />}
  />
  ```

  - **`item-prefix`** 落家族的 prefix 列（行首），带 `aria-hidden`：它是装饰，可及名由条目文字承担。
  - **`item-suffix`** 落 suffix 列（行尾、选中对号之前），承载计数、徽标一类的任意节点，家族只管落位。
  - 两个钩子都只接管自己那一格，文字、副文本与选中对号照旧由数据与家族负责；`item` / `renderItem` 语义不变。

  Tree / TreeSelect / Transfer 不在其列：它们的行首那一格已经归勾选框与展开箭头，再放作者内容会跟结构件抢位。

- 6f5fd2f: 菜单族三家新增 `item-suffix` 部件与**按槽位的逐条钩子**：想给条目加个图标，不必再把整条重搭。

  此前 `collection` 那条路只有一个整条替换的出口（Vue 的 `item` 插槽 / React 的 `renderItem`）。图标是可渲染内容、进不了 Headless，所以"给每条命令配个 SVG 图标"只能走那个出口——代价是文字、说明、快捷键全部得自己重新搭一遍，数据里写的 `description` / `shortcut` 一个都不生效。

  现在首尾两格各有自己的钩子：

  ```vue
  <XhMenuRoot :collection="actions" trigger-as-child>
    <template #trigger><XhButton variant="subtle">文件</XhButton></template>
    <template #item-prefix="node"><XhIcon :icon="iconOf(node)" size="sm" /></template>
  </XhMenuRoot>
  ```

  ```tsx
  <XhMenuRoot
    collection={actions}
    renderItemPrefix={(node) => <XhIcon icon={iconOf(node)} size="sm" />}
  />
  ```

  - **`item-prefix` / `renderItemPrefix`** 只接管行首那一格（与数据里的 `indicator` 同一个部件，插槽在场时以它为准），文字、说明、快捷键照旧由数据铺。
  - **`item-suffix` / `renderItemSuffix`** 只接管行尾那一格，落新增的 `item-suffix` 部件：家族的 suffix 列排在快捷键之后、选中对号之前，跨两行居中。它承载的是任意节点（计数、徽标、次级图标），所以家族只管落位，不规定字号与颜色。
  - **`item` / `renderItem` 语义不变**，仍是整条的接管口。

  Web Components 由作者自写 Light DOM，不需要钩子，只多一个可用的 `data-xh-part="item-suffix"` 角色。

  文档的"破坏性命令"示例改用 `item-prefix` 重写：现在是三行数据加一个插槽，此前要把整条结构抄一遍。

- 7adbd61: Command 补上快捷键提示，Tree / TreeSelect / Cascader / Transfer 补上行尾那一格——Collection Item 家族的六个槽至此每一格都有归属。

  - **Command 的 `shortcut`**：命令面板本来就是快捷键的主场，`⌘K` 那一列此前没有承载它的部件。新增 `item-shortcut`，贴行尾、与说明同档同色、带 `aria-hidden`，不进检索串。
  - **Tree / TreeSelect / Cascader / Transfer 的 `item-suffix`**：这四家的行首那一格归勾选框与展开箭头，行尾一直空着。现在留给作者放计数、徽标一类的任意节点，家族只管落位。

  至此六个槽的归属：

  | 槽            | 归属                                                                                                 |
  | ------------- | ---------------------------------------------------------------------------------------------------- |
  | `prefix`      | 菜单族 = `item-indicator`（前导图标）；候选列表 = `item-prefix`（作者内容）；树族 = 勾选框与展开箭头 |
  | `text`        | `item-text`，取自 `label`，也是连打检索的取字来源                                                    |
  | `description` | `item-description`，第 2 行、muted 档，全部集合组件可用                                              |
  | `shortcut`    | `item-shortcut`，菜单族与 Command                                                                    |
  | `suffix`      | `item-suffix`，作者内容，全部集合组件可用                                                            |
  | `indicator`   | 选中对号，由库按 `aria-selected` 显隐                                                                |

  导航族（Anchor / Breadcrumb / NavigationMenu / Tabs / SideNav）不在其列：那里的条目表达位置而不是一条可配置的数据行。

- 7fea8a8: 另外九个集合组件补上 `item-description` 部件与节点上的 `description`：条目的第 2 行终于到处都能写了。

  家族的网格里一直留着说明这一行（跨 text 槽的第 2 行、muted 档），但只有 ContextMenu 与 Menubar 拿得到它。一句话说不清的选项——订阅方案、权限档、机型——只能把解释挤进 `label`，或者放弃 `collection` 退回手写部件。

  覆盖 Listbox / Select / Combobox / Mention / Command / Cascader / Tree / TreeSelect / Transfer：

  ```ts
  const plans = [
    {
      value: "team",
      label: "团队版",
      description: "最多 20 人，共享工作区与审计日志",
    },
    {
      value: "enterprise",
      label: "企业版",
      description: "单点登录、私有部署与专属支持",
    },
  ];
  ```

  - 新部件 `item-description`（`getItemDescriptionProps` / `Xh*ItemDescription` / `data-xh-part="item-description"`）跨 text 槽落第 2 行，与快捷键同档同色，**不跟语气**。
  - 代铺的树按数据铺：写了 `description` 的条目才多一个部件，没写的与此前完全一致。
  - 不进检索串：连打检索与命令面板的过滤都只取 `item-text` 那一段。

  SideNav 不在其列：它的入口在折叠成图标栏时只剩一格，第 2 行无处安放。

- 4a82bc7: 带子项的组件，条目契约本身支持逐条语气：数据里写一个 `tone`，这一条就按该族颜色表达。

  此前语气只有整份一份（根上的 `tone`），它决定的是控件、浮层与作者内容的族色，条目一律走家族中性档。想把"移到回收站"标红、把已失效的选项标灰橙，只能放弃 `collection` 退回手写部件，再在条目上写颜色散值——于是每个产品各自一套红。

  十二个组件的节点契约同时补上这一项，形状完全一致：

  | 组件                                   | 写在哪                   |
  | -------------------------------------- | ------------------------ |
  | Menu / ContextMenu / Command           | 条目节点                 |
  | Menubar                                | 条目节点（顶层入口不接） |
  | Listbox / Select / Combobox / Mention  | 选项 / 候选节点          |
  | Cascader / Tree / TreeSelect / SideNav | 任一层节点               |
  | Transfer                               | 条目节点                 |

  ```ts
  const actions = [
    { value: "copy", label: "复制" },
    {
      value: "delete",
      label: "移到回收站",
      tone: "danger",
      separatorBefore: true,
    },
  ];
  ```

  条目随之带上 `data-tone`，由 Collection Item 家族解算：静息只换字色，悬停 / 键盘高亮 / 按下逐档换语气淡底。没写 `tone` 的条目与此前完全一致。

  四条边界由家族与契约一起钉住：

  - **选中 / 当前压过语气，`disabled` 压过一切。** 选中是集合的结构事实，语气只是该条自身的性质。
  - **不向下传导。** 树、级联、侧栏里写在哪一层就只作用于哪一层，子节点各自声明。
  - **根上的 `tone` 不下发给条目。** Menu 与 ContextMenu 的这句文档此前写成了"决定条目高亮使用哪族颜色"，与实现不符，一并改正——家族的中性档本来就不读语气族色。
  - **Menubar 顶层入口与其他 `nav` 语境不接语气**：那里的条目表达的是位置而不是动作。

  三个适配器无需改动：投影在连接层，`collection` 与手写部件两条路都走同一份属性。不提供 `collection` 时连接层不发这个属性，作者直接写在条目部件上的 `data-tone` 原样留着。

  彩字不是唯一通道：破坏性命令与失效选项仍要配图标，Menu 的"破坏性命令"示例按这个口径给出。

- e00c965: Listbox 的选中改成与 TreeSelect 同一种读法：行不换面、不换字色，只在行尾亮对号。

  - 条目的 `data-xh-collection-context` 由 `page` 改为 `overlay`，选中叠悬停 / 按下沿用未选行的 100 → 200 阶梯。
  - forced-colors 下选中行保持 Canvas，只由对号表达；打印时对号按原样印出。

  **破坏性变更**：删除组件槽 `--xh-listbox-item-bg-selected`。`--xh-listbox-item-fg-selected` 保留，缺省改回条目自己的字色。

- 2bd127a: ContextMenu 与 Menubar 补上 `item-shortcut` 部件与节点上的 `shortcut`，菜单族三家至此口径一致。

  三家的文档都写着"条目可组合图标、文字、说明和快捷键提示"，但谁都没有承载快捷键的部件：示例只能在条目末尾塞一个没有槽位的裸 `<span aria-hidden>`，既不落家族的 shortcut 列，也拿不到那一列的字号与颜色。Menu 已在上一版补齐，这一版补另外两家。

  ```ts
  const commands = [
    { value: "copy", label: "复制", description: "连同格式", shortcut: "⌘ C" },
  ];
  ```

  - 新部件 `item-shortcut`（`getItemShortcutProps` / `XhContextMenuItemShortcut` / `XhMenubarItemShortcut` / `data-xh-part="item-shortcut"`）落行尾、跨两行居中，与说明同档同色。
  - 带 `aria-hidden`：可及名由条目文字承担；连打检索只取 `item-text`，这串按键记号不进检索串。
  - Menubar 的 `shortcut` 与 `description` 一样**只在条目上读取**，顶层入口写了不生效。

  示例 `context-menu/03-icon` 与 `menubar/03-icon` 一并改正：图标进 `item-indicator`（此前是裸 `<svg>`，不落 prefix 列），快捷键进 `item-shortcut`。

- 8eeb26b: Menu 新增 `item-shortcut` 部件，`MenuNode` 补上 `indicator` / `description` / `shortcut`——菜单的条目契约至此与 ContextMenu 完全对齐。

  文档从一开始就写着"条目可组合图标、文字、说明和快捷键提示"，但 Menu 既没有说明与快捷键的字段，也没有承载快捷键的部件：示例只能在条目末尾塞一个没有槽位的裸 `<span aria-hidden>`，既不落家族的 shortcut 列，也拿不到那一列的字号与颜色。

  ```ts
  const actions = [
    {
      value: "duplicate",
      label: "创建副本",
      description: "保留当前版本，另存一份",
      shortcut: "⌘ D",
    },
    {
      value: "archive",
      label: "归档",
      description: "移出列表，随时可以恢复",
      shortcut: "⌘ ⇧ A",
      separatorBefore: true,
    },
  ];
  ```

  - **新部件 `item-shortcut`**（`getItemShortcutProps` / `XhMenuItemShortcut` / `data-xh-part="item-shortcut"`）落家族的 shortcut 列：行尾、跨两行居中、排在 `suffix` 之前，与说明同档同色。
  - **纯装饰**：带 `aria-hidden`，可及名由条目文字承担；连打检索只取 `item-text`，这串按键记号不进检索串。
  - **只为真正注册了的组合写提示**，写一个不存在的比不写更糟。

  有一处 DOM 形状变化：代铺的条目此前把 `label` 作为裸文本放进 `item`，现在放进 `item-text` 部件（与 ContextMenu、Menubar 一致）。这修正了两件事——家族的 text 槽此前选不中它，连打检索也会把说明与快捷键的文字一并算进去。手写部件那条路本来就该自己放 `XhMenuItemText`，不受影响。

  `item` 插槽（React `renderItem`）的语义不变：它是**整条**的接管口，写了它就由作者全权负责条目内容，代铺的标记位、说明与快捷键都不再出现。这一点与 ContextMenu / Menubar 的同名插槽不同——那两家填的是文字槽。

- 43b3f69: `MenuNode` 新增 `group` 与 `groupLabel`，`collection` 那条路终于真的铺得出分组。

  此前文档写着"`collection` 可直接生成条目、分组、标记位和分隔线"，`MenuNode` 却没有这两个字段，代铺的树也只认条目与分隔线。示例 `demos/menu/03-group` 照文档传了 `group` / `groupLabel`，浏览器里实测产出 0 个 `group`、0 个 `group-label` —— 一个不工作的示例照着一句不成立的文档写了出来。ContextMenu 与 Menubar 一直是对的，只有 Menu 漏了。

  ```ts
  const actions = [
    { value: "compact", label: "紧凑", group: "density", groupLabel: "行高" },
    { value: "comfortable", label: "宽松", group: "density" },
    {
      value: "sidebar",
      label: "侧栏",
      group: "panels",
      groupLabel: "面板",
      separatorBefore: true,
    },
  ];
  ```

  规则与 ContextMenu 逐条对齐：

  - **相邻同值收进同一个 `group`**，不相邻的同值各成一段（与数据顺序一致，不重排）。
  - **标题取本组首个写了 `groupLabel` 的那条**，本组无人提供时不铺 `group-label`；`group` 靠 `aria-labelledby` 认领它。
  - **领头一个分组的条目，它的 `separatorBefore` 画在 `group` 外面**；组内条目的分隔线留在组里。首条上的标记仍然不产出分隔线。
  - 没写 `group` 的条目直接落在 `content` 上，与分组段互不影响。

  手写部件那条路本来就支持分组，产出的 DOM 与代铺的一致，这次没有变化；Web Components 由作者自写 Light DOM，同样不受影响。

- cd2be1f: `MenuNode` 新增 `tone`：菜单里"移到回收站"这一类命令可以逐条声明自己的性质。

  此前语气只有整张菜单一份（根上的 `tone`），而它决定的是浮层与作者内容的族色，条目一律走中性档——想把删除标红，只能放弃 `collection` 退回手写部件，再在条目上写颜色散值。现在写在数据里：

  ```ts
  const actions = [
    { value: "copy", label: "复制" },
    {
      value: "delete",
      label: "移到回收站",
      tone: "danger",
      separatorBefore: true,
    },
  ];
  ```

  条目随之带上 `data-tone`，由 Collection Item 家族解算：静息只换字色，悬停 / 键盘高亮 / 按下逐档换语气淡底；选中与当前压过它，`disabled` 压过一切。没写 `tone` 的条目与此前完全一致。

  两条要点：

  - **根上的 `tone` 不下发给条目。** 它只为浮层与作者放进来的内容备好族色。这不是行为变化——家族的中性档本来就不读语气族色——只是文档此前把它写成了"决定条目高亮使用哪族颜色"。
  - **不提供 `collection` 时连接层不发这个属性**，作者直接写在条目部件上的 `data-tone` 原样留着。

  红字不是唯一通道：破坏性命令仍要配图标，文档的"破坏性命令"示例按这个口径给出。

- 6c9ff6b: Tree 的展开与选中分开：`expandOnClick` 缺省由 `true` 改为 `false`，与 TreeSelect 一致。

  此前点分支行（或在分支上按确认键）会同时选中并切换展开态，想勾一枝却把它收了起来。现在点行与确认键只选中，展开归展开箭头（`branch-trigger`）与左右方向键；需要文件管理器那种「点目录即展开」的，显式打开 `expandOnClick`（Web Components 写 `expand-on-click`）。

  **破坏性变更**：依赖点行展开的树需要补上 `expandOnClick`，或在分支行里摆一枚 `branch-trigger`——只摆了不可点的 `branch-indicator` 的树，缺省下只能靠方向键展开。

- 9fd2157: Tree 的选中改成与 TreeSelect 同一种读法：行不换面，单选、多选与级联都只在行尾画对号，勾选框部件删除。

  此前页内树有两套标记：单选铺品牌淡底 + 行首对号，勾选档再摆一枚行首方框——方框已经表明了勾选态，淡底又把同一件事说了一遍；而下拉里的树（TreeSelect）一直是透明底 + 行尾对号。现在两者统一：

  - 行投影 Collection Item 的 `overlay` 语境：选中不换面、不换字色，悬停 / 高亮 / 按下沿用未选行的 100 → 200 阶梯。
  - 对号（`item-indicator`）一律排到行尾，作者写在行首也会被排到最后；行尾那一格（`item-suffix`）在它之前。
  - 分支行也放 `item-indicator`：勾选态与级联半选态落在标记自身的 `data-selected` / `data-indeterminate` 上，半选画横杠。
  - forced-colors 下选中行保持 Canvas，只由对号表达；打印时对号按原样印出。

  **破坏性变更**

  - 删除部件 `item-checkbox` / `branch-checkbox`，以及三端对应的 `XhTreeItemCheckbox` / `XhTreeBranchCheckbox`（React 另有 `XhTreeItemCheckboxProps` / `XhTreeBranchCheckboxProps`）和 connect 上的 `getItemCheckboxProps` / `getBranchCheckboxProps`。
  - 删除组件槽 `--xh-tree-checkbox-*`（8 个）与 `--xh-tree-row-bg-selected`。
  - 行的 `data-xh-collection-context` 由 `page` 改为 `overlay`。

  迁移：把勾选框换成对号，分支行同样摆一枚。

  ```vue
  <XhTreeBranchControl>
    <XhTreeBranchTrigger />
    <XhTreeBranchText>华东</XhTreeBranchText>
    <XhTreeItemIndicator />
  </XhTreeBranchControl>
  <XhTreeItem value="sh">
    <XhTreeItemText>上海</XhTreeItemText>
    <XhTreeItemIndicator />
  </XhTreeItem>
  ```

  Web Components 把 `data-xh-part="item-checkbox"` / `"branch-checkbox"` 换成 `data-xh-part="item-indicator"`。

### Patch Changes

- Updated dependencies [1e7bc1d]
- Updated dependencies [abd9e8c]
  - @xihan-ui/core@2.1.0
  - @xihan-ui/motion@2.1.0
  - @xihan-ui/pointer@2.1.0

## 2.0.0

### Major Changes

- 8f810d8: Alert 将 `content` 收为必需文本列，标题与说明必须放在其中；图标、操作和关闭入口仍按需渲染。

  默认外观改为中性抬升表面，语气只强调标题与图标，说明保持次级前景；操作与关闭入口统一排在尾端。

- c5d69ee: Badge 将 `indicator` 收为必需部件，默认语气明确为 `neutral`。

  角标相对宿主的探出比例由二分之一收为四分之一；计数盒三档最小尺寸调整为 16 / 28 / 32px，并移除额外顶光。

- 0e7de3f: **Breadcrumb 链接接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  面包屑此前没有状态机，按 button 的先例补最小机器 `breadcrumbMachine`（state `idle`，context `pressedValue`
  按链接 value 记，事件 `PRESS.START { value, current }` / `PRESS.END { value }`，守卫 `canPress` 把当前页那条
  挡在外面——它带 `aria-current` 与 `aria-disabled`，是不可点的终点）。

  **破坏性：`connectBreadcrumb` 第一参由 props 改为 `Service<BreadcrumbSchema>`**，与其余跑机器的组件同构；
  `BreadcrumbProps` 仍导出（= `BreadcrumbSchema['props']`），新增导出 `breadcrumbMachine` 与 `BreadcrumbSchema`。
  `BreadcrumbLinkProps` 新增必填的 `value`（链接身份，按压通道按它记）。直接调用 headless 的使用者需改为先建机器。

  三端：Vue / React / Web Components 的 Breadcrumb 改跑 `breadcrumbMachine`（公开 props 不变）；Link 部件新增可选
  `value`（Vue / React prop、WC 的 `value` 属性），未声明时由适配器派生一个实例内稳定的键，只作按压通道的键、不写回 DOM；
  按 collection 铺开时取节点的 value。键盘表新增 `breadcrumb.kbd.press`。

- 08850a2: **按钮与悬浮按钮撤掉 `shape`：圆角是形态身份的一部分，不再另开一根轴。**

  `button` 的 `shape`（rounded / pill / square）与 `float-button` 的 `shape`（circle / square）都是在 variant · tone · size 三轴之外另开的一根视觉轴，与「形状身份不随主题、密度改变」的约定相悖，也让同一枚按钮在页面里出现三种圆角。现在按钮与开关、按钮组同为胶囊，悬浮按钮的触发器与展开的每一条动作固定圆形；确实要换档的在任意子树上重声明 `--xh-button-radius` / `--xh-float-button-radius`。三端同步：Vue / React 的 `shape` prop、自定义元素的 `shape` attribute、`data-shape` 状态属性、`ButtonShape` / `FloatButtonShape` / `FLOAT_BUTTON_DEFAULT_SHAPE` 导出一并撤掉；悬浮按钮的「外形」示例移除。

- 1fb94ea: 日历拆成两个组件：`calendar` 改名为 `calendar-picker`（日历选择器，单选 / 多选），区间选择拆到新组件 `calendar-range-picker`（日历范围选择器）。

  - **破坏**：`calendar` 不再存在。单选与多选改用 `calendar-picker`：Headless 的 `calendarMachine` / `connectCalendar` / `calendarAnatomy` / `calendarKeyboard` / `calendarMeta` 改名为 `calendarPickerMachine` / `connectCalendarPicker` / `calendarPickerAnatomy` / `calendarPickerKeyboard` / `calendarPickerMeta`，类型 `CalendarSchema` / `CalendarApi` / `CalendarTranslations` / `CalendarSelectionMode` / `CalendarValueChangeDetails` / `CalendarRefs` 改名为 `CalendarPicker*`；Vue 与 React 的 `XhCalendar*` 改名为 `XhCalendarPicker*`，`useCalendar` 改名为 `useCalendarPicker`；自定义元素 `<xh-calendar>` 改名为 `<xh-calendar-picker>`；皮肤 `calendar.css` 改名为 `calendar-picker.css`，覆盖槽前缀 `--xh-calendar-*` 改为 `--xh-calendar-picker-*`；`data-scope="calendar"` 改为 `data-scope="calendar-picker"`。文案表的键 `calendar` 改为 `calendar-picker`。
  - **破坏**：`calendar-picker` 的 `selectionMode` 只剩 `'single' | 'multiple'`；`isDateUnavailable` 只收一个参数；删除 `allowsNonContiguousRanges`、`rangeAnchor`、`setRangeAnchor`、`data-in-range` / `data-range-start` / `data-range-end` / `data-range-preview` / `data-dragging` 与键盘表里的 `cancel-range` / `commit-range` 两行。
  - **新增** `calendar-range-picker`：值恒为区间两端（升序、长度 2），承接原来 `selectionMode="range"` 的全部行为——先落起点再落终点、按住拖选、拖动已选区间的一端、`Escape` 撤起点、`Tab` 收口、`allowsNonContiguousRanges`、`isDateUnavailable(value, anchor)`、`invalid` 自判、`rangeAnchor` / `dragging` / `setRangeAnchor`。三端部件名与日历选择器逐一相同（`XhCalendarRangePicker*`、`<xh-calendar-range-picker>`），皮肤 `calendar-range-picker.css`，覆盖槽 `--xh-calendar-range-picker-*`。
  - 网格纯数学（`buildMonthGrid` / `calendarPeriodOf` / `calendarPeriodValue` / `parseCalendarDate` 等）与 `CalendarGranularity` / `CalendarView` / `CalendarPeriod` / `CalendarPanel` / `CalendarCellProps` 等领域类型保持原名，两个日历共用；新增 `visibleCountOf` 与 `CalendarPart` 公开导出。
  - **破坏**：`date-picker` 只剩单选与多选，内嵌 `calendar-picker`：删除 `selectionMode="range"`、`endName`、`allowsNonContiguousRanges`、`fieldEnd`、`range-separator` 部件、`getRangeSeparatorProps`、`getSegmentGroupProps({ index })` 的 `index`、`DatePickerSegmentGroupProps`、`datePickerFieldEndProps`、`datePickerFieldAt`、`resolveDatePickerFieldIndex`、`DatePickerFieldIndex`、`datePickerPresetRange` / `datePickerPresetMonth` / `datePickerPresetYear`；`DATE_PICKER_RANGE_SEPARATOR` 改名为 `DATE_PICKER_PRESET_SEPARATOR`；Vue / React 删除 `XhDatePickerRangeSeparator`，`XhDatePickerSegmentGroup` / `XhDatePickerHiddenInput` 不再收 `index`；自定义元素删除 `end-name` 属性、`fieldEndSegments` 只读属性；`DatePickerTranslations` 删除 `startDate` / `endDate`；`isDateUnavailable` 只收一个参数。区间日期由随后的 `date-range-picker` 承接。
  - 文档：两个日历在组件总览里归入「数据录入」，各有独立预览；示例拆成 `calendar-picker`（基础、多选、不可选的日子、格子里放内容）与 `calendar-range-picker`（基础、并排两个月、不可用的日子、按周挑）。

- edaa3dc: Card 收敛为 `default`、`secondary`、`tertiary`、`transparent` 四种语义表面，并将结构统一为 `root / header / title / description / content / footer`。

  移除 `size`、`hoverable`、`split` 属性以及 `media`、`body` 部件；媒体改为普通子节点，卡片统一使用 16px 内边距、12px 段间距与高层圆角。

- 10c198a: 级联选择增加 name/form 原生表单出口，三端自动将每条选中路径编码为独立同名 JSON 字符串数组字段，支持禁用排除与原生重置。

  破坏性变更：value/defaultValue、setValue 和 select 统一拒绝非数组、混合类型、空路径或非字符串段，不再隐式展开字符串或容忍非法路径；保留正式单路径数组简写，零选中使用 []，不使用 [[]]。路径无需预先存在于异步 collection 中。

- f204269: **CodeView 的折叠条接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（disclosure trigger 只换面不缩放）。**
  代码块此前没有状态机，按 button 的先例补最小机器 `codeViewMachine`（state `idle`，context `pressed`，事件 `PRESS.START` / `PRESS.END`，
  守卫 `canPress` 只在代码可折叠时放行——不可折叠时折叠条带 `hidden`；按住途中代码或阈值变了、折叠条随之收起时由机器松开）。

  **破坏性：`connectCodeView` 由 `(props, scope, normalize)` 改为 `(service, normalize)`**，与其余跑机器的组件同构；`CodeViewProps` 仍导出
  （= `CodeViewSchema['props']`），新增导出 `codeViewMachine`、`CodeViewSchema` 与 `isCodeViewFoldable`（connect 与守卫共用的可折叠判据）。
  直接调用 headless 的使用者需改为先建机器并把 scope 交给它。

  三端：Vue / React / Web Components 的 CodeView 改跑 `codeViewMachine`（公开 props、事件与部件不变）；`<xh-code-view>` 只在作者未给
  `highlighter` 时于 wire 阶段请求默认着色包，读 props 的路径不再触发加载。键盘表新增 `code-view.kbd.press`。

- dc64383: **三处收起态从 `hidden` 属性改到 `data-state`。** `hidden` 是瞬时的：属性一加，节点当帧消失，中间没有可播放的时间段。这三处都是能展能收的内容，改成状态属性之后收起态才有一个可被过渡与动画读到的档位。

  | 组件      | 部件             | 从前                                          | 现在                                 |
  | --------- | ---------------- | --------------------------------------------- | ------------------------------------ |
  | `table`   | `expanded-row`   | `hidden`（`data-state` 同时也在发，两位重复） | 只发 `data-state="open" \| "closed"` |
  | `tree`    | `branch-content` | `hidden`（`data-state` 同时也在发，两位重复） | 只发 `data-state="open" \| "closed"` |
  | `heatmap` | `tooltip`        | `hidden`                                      | `data-state="visible" \| "hidden"`   |

  前两处取开合族、末一处取派生显隐族，取值都在既有的状态词汇表里，没有新造。

  **破坏性：这三个部件上不再出现 `hidden` 属性。** 选它的规则（`[data-part='expanded-row'][hidden]` 一类）与断言它的用例（`el.hasAttribute('hidden')`）都会静默失配——前两处换成 `[data-state='closed']`，热力图的详情条换成 `[data-state='hidden']`。作者自己写在这些节点上的 `hidden` 仍然有效：皮肤那条收起规则两位一起收。

  **收起靠的是皮肤那一条规则，不再有 UA 兜底。** `hidden` 属性由浏览器自带 `display: none`，`data-state` 没有；这三个部件的收起态现在只由 `@xihan-ui/styles` 里的规则画出来。不接皮肤、只用无头层自绘的使用者，须自己写这一条。

  **量测口径跟着改。** 表格的行拖拽与树的节点拖拽在量可见行时要跳过收起的那一枝，判据从「祖先带 `hidden`」改成「祖先是收起态的 `expanded-row` / `branch-content`」，作者自己加的 `hidden` 照旧跳过。

- 6c20a6d: **取色器改为组合颜色家族的新组件：色相与透明度两条滑块是内嵌的 `color-slider`，预设色板是内嵌的 `color-swatch-picker`，触发钮里的色块走 Swatch 色块面家族。**

  此前取色器自己手写了两条通道滑杆（`channel-slider` / `channel-slider-track` / `channel-slider-thumb`）与一组色板按钮（`swatch-group` / `swatch-item`），键盘、拖动、渐变、读屏文案各是一份；家族里有了同样的独立组件之后，这些就是重复建设。现在取色器只留三个挂载点，里面跑的是那三件组件自己的机器与连接层，DOM 带各自的 `data-scope`，皮肤也各归各。

  破坏面逐条：

  - **五个部件撤掉，三个挂载点接上。** `channel-slider` / `channel-slider-track` / `channel-slider-thumb` / `swatch-group` / `swatch-item` 不再存在；新增 `hue-slider` / `alpha-slider` / `swatch-picker`，它们同时充当内嵌组件的根节点（内嵌组件自己的 `root` 部件不出现），挂载点之下写的是 `color-slider` 的 `control` / `track` / `thumb` / `label` / `value-text` / `hidden-input` 与 `color-swatch-picker` 的 `item` / `swatch` / `indicator` / `hidden-input`。Vue 的 `XhColorPickerChannelSlider*` / `XhColorPickerSwatchGroup` / `XhColorPickerSwatchItem` 换成 `XhColorPickerHueSlider` / `XhColorPickerAlphaSlider` / `XhColorPickerSwatchPicker`（不写子节点即自动铺开；要自己排就往里放 `XhColorSlider*` / `XhColorSwatchPickerItem`），React 同名；自定义元素照挂载点名写 `data-xh-part`。
  - **`ColorPickerServices` 变形。** `hueSlider` / `alphaSlider` 从一台 `slider` 服务换成 `ColorSliderServices`（`{ root, slider }`），新增 `swatchPicker`；props 由 `colorPickerHueSliderProps` / `colorPickerAlphaSliderProps` / `colorPickerSwatchPickerProps(rootService)` 现算，`colorPickerChannelSliderProps` 撤掉。
  - **API 与事件收窄。** `api.channelState` / `isSwatchSelected` / `getChannelSlider*Props` / `getSwatchGroupProps` / `getSwatchItemProps` 撤掉，换成 `api.hueSlider` / `alphaSlider` / `swatchPicker`（各是内嵌组件的完整 api）与 `getHueSliderProps` / `getAlphaSliderProps` / `getSwatchPickerProps`；机器事件 `CHANNEL.SET` / `CHANNEL.STEP` / `CHANNEL.TO_EDGE` 换成滑块送回的 `HSVA.SET`；键盘表撤掉四行 `color-picker.kbd.channel-*`（归 `color-slider` 那张表）。
  - **色板从一排按钮变成单选组。** 挂载点是 `role="radiogroup"`，每格 `role="radio"` 且 `aria-checked`（此前是 `aria-pressed` 的按钮）；整组只占一个 Tab 位，方向键在格子间走并选中，禁用用 `aria-disabled` 表达；当前颜色的那一格按颜色比选中。
  - **皮肤槽位变化。** `--xh-color-picker-thumb-size` 只剩取色面那一颗拇指用；`--xh-color-picker-track-thickness` / `--xh-color-picker-track-radius` / `--xh-color-picker-checker` / `--xh-color-picker-swatch-item-size` / `--xh-color-picker-swatch-ring` / `--xh-color-picker-swatch-border-hover` 撤掉，两条滑块与色板各读自己那份皮的槽（`--xh-color-slider-*` / `--xh-color-swatch-picker-*`）；挂载点同时充当内嵌根节点，根上那几把尺由取色器自己的槽给：两条滑块是 `--xh-color-picker-slider-thumb-size` / `--xh-color-picker-slider-track-thickness` / `--xh-color-picker-hue-slider-gap` / `--xh-color-picker-alpha-slider-gap`，色板是 `--xh-color-picker-swatch-cell` / `--xh-color-picker-swatch-gap` / `--xh-color-picker-swatch-picker-gap` / `--xh-color-picker-swatch-icon-size`（浮层里的色板缺省用小号格）。触发钮里的色块改由 Swatch 家族画：半透明色铺在棋盘格上，`--xh-color-picker-swatch-size` 缺省跟着色块面的尺寸档走。

  顺带补上的：`color-slider` 新增受控 `hsva` prop（几条并排的滑块共用同一份工作色，推色相时灰度处的色相与透明度都不丢），`onValueChange` / `onValueChangeEnd` 的载荷带上 `hsva`；串没变但工作色变了（灰度处推色相）也会通知一次。

- b908e0e: 建立 ColorPicker 显式错误合同：非法或越界文本不再静默复原、裁切，格式、输入、颜色解析与屏幕取色异常分别保留状态并发出 `color-error`，同时隔离旧输入与迟到取色结果。
- bdbf03c: **三个组件改名、四个组件退役。** 不留别名、不留 `var(新名, 旧名)` 双写、不留转发文件：下面列出的名字在无头层、两个适配器与皮肤里都不再存在，写下它们会得到「组件不存在」而不是降级渲染。

  ## 一、改名三条

  ### `ellipsis` → `truncate`

  `ellipsis` 同时是 breadcrumb 与 pagination 的部件名，一个字面量指两个东西；而 `ellipsis` 命名的是「三个点」这个字形，组件做的是「截断 + 展开」。行为、部件与入口一个都没改，只是换了名字。

  | 已删                                                                                                                                                                    | 换成                                                                        |
  | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
  | Vue `<XhEllipsis>`                                                                                                                                                      | `<XhTruncate>`                                                              |
  | 自定义元素 `<xh-ellipsis>`                                                                                                                                              | `<xh-truncate>`                                                             |
  | `useEllipsis` / 类型 `EllipsisContext` / `EllipsisSlotProps`                                                                                                            | `useTruncate` / `TruncateContext` / `TruncateSlotProps`                     |
  | `connectEllipsis` / `ellipsisAnatomy` / `ellipsisKeyboard` / `ellipsisMachine` / `ellipsisMeta`                                                                         | 同名的 `truncate*` / `connectTruncate`                                      |
  | `ELLIPSIS_DEFAULT_LINES` / `isEllipsisOverflowing` / `resolveEllipsisLines`                                                                                             | `TRUNCATE_DEFAULT_LINES` / `isTruncateOverflowing` / `resolveTruncateLines` |
  | 类型 `EllipsisApi` / `EllipsisSchema` / `EllipsisRefs` / `EllipsisMetrics` / `EllipsisTranslations` / `EllipsisExpandedChangeDetails` / `EllipsisOverflowChangeDetails` | 同名的 `Truncate*`                                                          |
  | 类型 `XhEllipsisElement`                                                                                                                                                | `XhTruncateElement`                                                         |
  | `[data-scope='ellipsis']`                                                                                                                                               | `[data-scope='truncate']`                                                   |
  | 覆盖槽 `--xh-ellipsis-*`、内联私有槽 `--xh-_ellipsis-lines`                                                                                                             | `--xh-truncate-*`、`--xh-_truncate-lines`                                   |
  | 子入口 `@xihan-ui/styles/ellipsis.css`                                                                                                                                  | `@xihan-ui/styles/truncate.css`                                             |
  | 文案覆盖表的 `'ellipsis'` 键                                                                                                                                            | `'truncate'`                                                                |

  breadcrumb 的 `data-part="ellipsis"` **不受影响**，它仍叫这个名字；pagination 那个另见部件改名一批（改为 `ellipsis-trigger`）。

  ### `dynamic-input` → `field-array`

  解剖八个部件（`root` / `item` / `item-content` / `item-action` / `add-trigger` / `item-delete-trigger` / `move-up-trigger` / `move-down-trigger`）里没有 `input`——名字在说一件它不做的事。它做的是「可增删的一组字段行」。

  | 已删                                                                                                                                                                                                                                                          | 换成                                       |
  | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
  | Vue `<XhDynamicInputRoot>` / `<XhDynamicInputItem>` / `<XhDynamicInputItemContent>` / `<XhDynamicInputItemAction>` / `<XhDynamicInputAddTrigger>` / `<XhDynamicInputItemDeleteTrigger>` / `<XhDynamicInputMoveUpTrigger>` / `<XhDynamicInputMoveDownTrigger>` | 同名的 `XhFieldArray*`                     |
  | 自定义元素 `<xh-dynamic-input>`                                                                                                                                                                                                                               | `<xh-field-array>`                         |
  | `useDynamicInput` / `useDynamicInputContext` / `useDynamicInputItemContext` / `provideDynamicInput` / `provideDynamicInputItem`                                                                                                                               | 同名的 `*FieldArray*`                      |
  | `connectDynamicInput` / `dynamicInputAnatomy` / `dynamicInputKeyboard` / `dynamicInputMachine` / `dynamicInputMeta` / `dynamicInputTriggerId`                                                                                                                 | 同名的 `fieldArray*` / `connectFieldArray` |
  | 类型 `DynamicInputApi` / `DynamicInputSchema` / `DynamicInputItem` / `DynamicInputItemProps` / `DynamicInputTranslations` / `DynamicInputValueChangeDetails` / `DynamicInputContext` / `DynamicInputItemContext` / `DynamicInputRootSlotProps`                | 同名的 `FieldArray*`                       |
  | 类型 `XhDynamicInputElement`                                                                                                                                                                                                                                  | `XhFieldArrayElement`                      |
  | `[data-scope='dynamic-input']`                                                                                                                                                                                                                                | `[data-scope='field-array']`               |
  | 覆盖槽 `--xh-dynamic-input-*`（24 个）                                                                                                                                                                                                                        | `--xh-field-array-*`                       |
  | 子入口 `@xihan-ui/styles/dynamic-input.css`                                                                                                                                                                                                                   | `@xihan-ui/styles/field-array.css`         |
  | 文案覆盖表的 `'dynamic-input'` 键                                                                                                                                                                                                                             | `'field-array'`                            |

  部件名、`data-*` 属性与入口语义一个字没动。

  ### `time` → `timestamp`

  库内 `time` 前缀已经有四件（`time` / `time-field` / `time-picker` / `timeline`，`timer` 亦近似），光看 `time` 判不出它渲染的是一个时间戳。

  | 已删                                                                                       | 换成                                                                                                      |
  | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
  | Vue `<XhTime>`                                                                             | `<XhTimestamp>`                                                                                           |
  | 自定义元素 `<xh-time>`                                                                     | `<xh-timestamp>`                                                                                          |
  | `connectTime` / `timeAnatomy` / `timeKeyboard` / `timeMeta` / `timeMachineStamp`           | `connectTimestamp` / `timestampAnatomy` / `timestampKeyboard` / `timestampMeta` / `timestampMachineStamp` |
  | `TIME_RELATIVE_LIMIT`                                                                      | `TIMESTAMP_RELATIVE_LIMIT`                                                                                |
  | 类型 `TimeApi` / `TimeProps` / `TimeState` / `TimeType` / `TimeValue` / `TimeTranslations` | 同名的 `Timestamp*`                                                                                       |
  | 类型 `XhTimeElement`                                                                       | `XhTimestampElement`                                                                                      |
  | `[data-scope='time']`                                                                      | `[data-scope='timestamp']`                                                                                |
  | 覆盖槽 `--xh-time-fg` / `--xh-time-placeholder-fg`                                         | `--xh-timestamp-fg` / `--xh-timestamp-placeholder-fg`                                                     |
  | 子入口 `@xihan-ui/styles/time.css`                                                         | `@xihan-ui/styles/timestamp.css`                                                                          |
  | 文案覆盖表的 `'time'` 键                                                                   | `'timestamp'`                                                                                             |

  三个纯函数 `formatRelativeTime` / `formatTimePattern` / `toTimeDate` **名字不动**：它们说的是「时间」这件事，不是组件的名字。渲染出来的仍然是 `<time datetime>`，标签名没变。

  ## 二、退役四件

  ### `result` → 并入 `empty-state`

  两份解剖逐字相同（`root` / `icon` / `title` / `description` / `action`），而组件名 `result` 又与 approval / question-flow 的 `result` 部件撞名。`empty-state` 吸收 `status`，一次纯加法，`live` 原样保留——两者正交，谁都不丢。

  | 已删                                                                                                       | 换成                                                                                |
  | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
  | Vue `<XhResultRoot>` / `<XhResultIcon>` / `<XhResultTitle>` / `<XhResultDescription>` / `<XhResultAction>` | 同名的 `XhEmptyState*`                                                              |
  | 自定义元素 `<xh-result>`                                                                                   | `<xh-empty-state>`                                                                  |
  | `provideResult` / `useResultContext` / 类型 `ResultContext`                                                | `provideEmptyState` / `useEmptyStateContext` / `EmptyStateContext`                  |
  | `connectResult` / `resultAnatomy` / `resultKeyboard` / `resultMeta`                                        | `connectEmptyState` / `emptyStateAnatomy` / `emptyStateKeyboard` / `emptyStateMeta` |
  | 类型 `ResultApi` / `ResultProps` / `ResultTranslations`                                                    | `EmptyStateApi` / `EmptyStateProps` / `EmptyStateTranslations`                      |
  | 类型 `ResultStatus`（七值 `404` / `403` / `500` / `success` / `warning` / `error` / `info`）               | **`EmptyStateStatus`**，取值一字未变                                                |
  | prop `status`                                                                                              | 同名同值，仍只落成 root 的 `data-status`                                            |
  | `[data-scope='result']`                                                                                    | `[data-scope='empty-state']`                                                        |
  | 覆盖槽 `--xh-result-*`（16 个）                                                                            | `--xh-empty-state-*`                                                                |
  | 子入口 `@xihan-ui/styles/result.css`                                                                       | `@xihan-ui/styles/empty-state.css`                                                  |
  | 文案覆盖表的 `'result'` 键                                                                                 | `'empty-state'`                                                                     |

  **两处静默的视觉变化，迁过来要自己看一眼**：

  - **`live` 缺省是 `polite`**，root 因此带上 `role="status"`。整页结果是随页面首屏一起出现的静态内容，没有「更新」可播报，请显式写 `live="off"`。
  - **尺寸档比 `result` 小一号**：`empty-state` 的 md 档图标框是 `--xh-glyph-size-2xl`、标题是 `--xh-control-font-lg`，`result` 原来是 `3xl` 与 `--xh-text-heading-3-size`。要原来的分量写 `size="lg"`，或者给 `--xh-empty-state-icon-size` / `--xh-empty-state-title-font-size` 写值。

  approval 与 question-flow 的 `data-part="result"` **不受影响**。

  ### `space` → 并入 `flex`

  `flex.types.ts` 与 `space.types.ts` 六个 prop 同名同型（`orientation` / `align` / `justify` / `gap` / `wrap` / `inline`），使用者没有任何依据选其一。`space` 独有的 `split` 部件与两处缺省差全部并进 `flex`。

  | 已删                                                                                              | 换成                                                         |
  | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
  | Vue `<XhSpace>` / `<XhSpaceSplit>`                                                                | `<XhFlex>` / `<XhFlexSplit>`（`split` 具名插槽写法一模一样） |
  | 自定义元素 `<xh-space>`                                                                           | `<xh-flex>`                                                  |
  | `useSpaceContext` / 类型 `SpaceContext`                                                           | `useFlexContext` / `FlexContext`（另新增 `provideFlex`）     |
  | `connectSpace` / `spaceAnatomy` / `spaceKeyboard` / `spaceMeta`                                   | `connectFlex` / `flexAnatomy` / `flexKeyboard` / `flexMeta`  |
  | 类型 `SpaceApi` / `SpaceProps` / `SpaceAlign` / `SpaceJustify` / `SpaceGap` / `SpaceTranslations` | 同名的 `Flex*`                                               |
  | 类型 `XhSpaceElement`                                                                             | `XhFlexElement`                                              |
  | 部件 `data-part="split"`                                                                          | 同名，现在挂在 `[data-scope='flex']` 下                      |
  | 覆盖槽 `--xh-space-root-gap`                                                                      | `--xh-flex-gap`                                              |
  | 子入口 `@xihan-ui/styles/space.css`                                                               | `@xihan-ui/styles/flex.css`                                  |
  | 文案覆盖表的 `'space'` 键                                                                         | `'flex'`                                                     |

  **一处静默的视觉变化，迁过来必须自己补**：`XhSpace` 不写 `gap` 时有 md 间距，`XhFlex` 不写 `gap` 就是 0。**`<XhSpace>` → `<XhFlex gap="md">`**，漏了这一条一整排会挤成一团，且不报任何错。

  反过来，`space` 的「缺省交叉轴对齐随方向走」并进了 `flex`：**横排按中线对齐、竖排拉伸占满**，写了 `align` 仍以它为准。原来靠 `flex` 的浏览器缺省（`stretch`）排横排的地方观感会变，写 `align="stretch"` 即回到原样。

  副作用：`--xh-space-*` 前缀底下从此只有全局间距原语，与组件槽的撞名彻底解除。

  ### `popselect` → 退役，无 1:1 替代件

  它的九个部件全部是 `select` 十七个部件的子集，无一独有；且它没有自己的机器（跑的是 popover + listbox 两台）。名字是别家方言，使用者判不出与 `select` 的差别。

  **两条替代路，按「值随不随表单提交」选**：

  - **随表单提交** → 用 `select`：它有 `hidden-select` 承担表单参与、有标签关联，`popselect` 两样都没有。
  - **不随表单提交、只是就地切一个视图参数**（排序方式、显示密度）→ **把 `listbox` 装进 `popover`**：触发器显示当前选中项，`value-change` 里落值即收起浮层，浮层底部还能放操作按钮。这套组合是官方写法，`listbox` 与 `select` 两页文档都写明了分界，示例见 `listbox` 页的「弹出式选择」。

  ```vue
  <XhPopoverRoot v-model:open="open" placement="bottom-start">
    <XhPopoverTrigger>{{ label }}</XhPopoverTrigger>
    <XhPopoverPositioner>
      <XhPopoverContent>
        <XhListboxRoot v-model:value="value" :collection="options" @value-change="close" />
      </XhPopoverContent>
    </XhPopoverPositioner>
  </XhPopoverRoot>
  ```

  删掉的名字：Vue 的 `XhPopselectRoot` / `Control` / `Trigger` / `ClearTrigger` / `Positioner` / `Content` / `Item` / `ItemText` / `ItemIndicator` 与 `usePopselect` / `usePopselectContext` / `usePopselectItemContext` / `providePopselect` / `providePopselectItem`；自定义元素 `<xh-popselect>`；无头层的 `connectPopselect` / `popselectAnatomy` / `popselectKeyboard` / `popselectMeta` / `popselectItemQuery` / `popselectItemText` / `popselectInitialFocus` / `POPSELECT_DEFAULT_PLACEMENT` 与全部 `Popselect*` 类型；`[data-scope='popselect']` 与 `--xh-popselect-*`（44 个）；子入口 `@xihan-ui/styles/popselect.css`；文案覆盖表的 `'popselect'` 键。

  ### `countdown` → 并入 `timer`

  `timer` 在 prop 面上完全覆盖 `countdown`，两件之间再无差别可写进选型表。「走完了」原来在库内有两个名字（`countdown` 的 `data-finished` 与 `timer` 的 `data-state='completed'`），现在只剩后一个。

  | 已删                                                                                                                                                 | 换成                                                                                                                                  |
  | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
  | Vue `<XhCountdown>` / 类型 `CountdownSlotProps`                                                                                                      | `<XhTimerRoot>` + `<XhTimerDisplay>`（默认插槽给出 `text`）                                                                           |
  | 自定义元素 `<xh-countdown>`                                                                                                                          | `<xh-timer>`                                                                                                                          |
  | `connectCountdown` / `countdownAnatomy` / `countdownKeyboard` / `countdownMachine` / `countdownMeta`                                                 | 同名的 `timer*` / `connectTimer`                                                                                                      |
  | `COUNTDOWN_FORMAT` / `COUNTDOWN_PRECISION` / `COUNTDOWN_PRECISION_MAX`                                                                               | `TIMER_FORMAT` / 无（缺省改了，见下）/ `TIMER_PRECISION_MAX`                                                                          |
  | `formatCountdown` / `quantizeCountdown` / `resolveCountdownPrecision` / `resolveCountdownValue` / `splitCountdown`                                   | `formatTimerText` / `quantizeTimer` / `resolveTimerPrecision` / 无 / `splitTimer`（多一段 `days`）                                    |
  | 类型 `CountdownApi` / `CountdownSchema` / `CountdownParts` / `CountdownPhase` / `CountdownLive` / `CountdownTranslations` / `CountdownFinishDetails` | `TimerApi` / `TimerSchema` / `TimerSegments` / `TimerPhase`（四相位）/ **`TimerLive`** / `TimerTranslations` / `TimerCompleteDetails` |
  | 类型 `XhCountdownElement`                                                                                                                            | `XhTimerElement`                                                                                                                      |
  | prop `value` / `active` / `format` / `precision` / `live`                                                                                            | **五个都在 `timer` 上了**，语义一字未变                                                                                               |
  | `api.text` / `api.parts`                                                                                                                             | `api.text` / `api.segments`（`segmentText(unit)` 取单段）                                                                             |
  | 事件 `onFinish`                                                                                                                                      | `onComplete`（Vue 侧 `@finish` → `@complete`）                                                                                        |
  | root 上的 `data-finished`                                                                                                                            | `data-state="completed"`                                                                                                              |
  | root 上的 `data-state="idle" \| "running"`                                                                                                           | 同名，另有 `paused` / `completed` 两档                                                                                                |
  | `[data-scope='countdown']`                                                                                                                           | `[data-scope='timer']`                                                                                                                |
  | 覆盖槽 `--xh-countdown-fg` / `--xh-countdown-finished-fg`                                                                                            | `--xh-timer-area-fg` / `--xh-timer-completed-fg`                                                                                      |
  | 子入口 `@xihan-ui/styles/countdown.css`                                                                                                              | `@xihan-ui/styles/timer.css`                                                                                                          |
  | 文案覆盖表的 `'countdown'` 键                                                                                                                        | `'timer'`                                                                                                                             |

  `timer` 这一批新增的入口（迁过来的人直接用得上）：

  - **受控通道**：给了 `value`（剩余毫秒）或 `active` 即进受控分支——`value` 就是起点、方向锁成倒着走、终点锁成 0，改写它即从新值重新计时；`active` 翻假停在当前值、翻真接着走；缺省即开跑（与 `countdown` 一致，不必写 `autoStart`）。受控时起停按钮不再改状态，root 上落 `data-controlled`。
  - **`format` / `precision`**：`api.text` 按模板铺字；模板多认一个 `D`（天），没写 `D` 时 `H` 收下全部小时数，与 `countdown` 的 `HH` 语义一致。
  - **`live`**：时间区的读屏播报档位，落成 `aria-live`，缺省仍是 `off`。

  **两处缺省不一样，迁过来要自己补**：

  - **`precision` 缺省是 3（毫秒，不量化）**，`countdown` 原来是 0（整秒）。要原来的行为写 `precision="0"`。
  - **数字自带展示档字号**（`timer` 是一台摆在页面上的计时器），`countdown` 原来不自带字号、跟着上下文走。嵌在一句话里或摆进别人的数值槽时把 `--xh-timer-digit-font-size` 写成 `inherit` 即回到原样。

  ## 皮肤选择器要自己搜一遍

  `[data-scope='ellipsis']`、`[data-scope='dynamic-input']`、`[data-scope='time']`、`[data-scope='result']`、`[data-scope='space']`、`[data-scope='popselect']`、`[data-scope='countdown']` 七个作用域不再有任何节点带上。选择器失配既不报错也不降级，请在自己的代码库里全文搜索这七个串，连同上面各表里的 `--xh-` 覆盖槽名一起换掉。

  ## 文档站的示例去了哪

  改名三件的示例目录跟着改名，内容一字未动。退役四件里：

  | 已删的示例                                                     | 去向                                                                                        |
  | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
  | `result/01-basic` / `04-size` / `05-icon`                      | `empty-state/01-basic` / `02-size` 已覆盖                                                   |
  | `result/02-status`                                             | 迁成 `empty-state/06-status`，四档通用结果各摆一台                                          |
  | `result/03-http`                                               | `empty-state/04-result` 已覆盖，那台现在带上了 `status`                                     |
  | `space/01-basic` / `02-direction` / `04-gap` / `05-align-wrap` | `flex/01-basic` / `02-direction` / `04-gap` / `03-align-justify` / `05-wrap-inline` 已覆盖  |
  | `space/03-split`                                               | 迁成 `flex/06-split`                                                                        |
  | `popselect/01-basic` … `06-clear`                              | 不迁：`select` 那一族与 `listbox/05-popover` 两处已覆盖全部场景，替代写法见上面那段组合示例 |
  | `countdown/01-basic` / `02-format` / `03-slot`                 | `timer/02-countdown` / `04-days` 与 `format` / `precision` 两个新入口已覆盖                 |
  | `countdown/04-control`                                         | 迁成 `timer/07-controlled`，受控通道两版都在                                                |

- 19570ad: **dialog 不再发 `data-position`。** 这个属性恒为 `'center'`：没有入参改得动它，取值集合只有一个元素，自带皮肤里没有一条规则读它，它对任何人都不产生任何信息。半成品不留在公开面上等，删掉。

  **破坏性：`[data-scope='dialog'][data-part='positioner']` 上不再有 `data-position`，选它的 CSS 一条也不会再命中。** `data-*` 没有 IDE 提示，选择器失配既不报错也不降级——请在自己的代码库里全文搜索 `data-position`，凡是选中 dialog 的都删掉这一段（居中是它唯一的落位，不必再限定）。

  `image-cropper` 的 `crop-handle`（八个方位）与 `tour` 的 `positioner`（`anchored` / `center`）照旧发 `data-position`，那两处是真取值，一个字没动。

  要按位置分档（顶部对齐之类）得先补一个 `position` 入参，那是新功能、走 minor；在补上之前，DOM 上不留一个谁也读不出信息的常量。

  ## 默认渲染逐像素未变

  dialog 的定位由皮肤的 `inset` 直接摆，从来不读这个属性。

- f0a2e34: **清掉库里剩下的过渡期安排。** 库里不留兼容、不留兜底：同一件事不再发两份属性，同一个 prop 不再收新旧两种写法。下面两组名字已删除，设它们不再有任何效果。

  ## 一、六个组件不再发 `data-status`

  `data-status` 曾同时承载两件事——`result` 的「结果种类」（`404` / `success` / …）与另外六个组件的生命周期「相位」（`loading` / `streaming` / …）。相位这一轴归 `data-state`，`data-status` 只表达结果种类。现在这六处只发 `data-state`。

  **破坏性：下列节点上不再有 `data-status`，选它的 CSS 一条也不会再命中。** 这一介质没有 IDE 提示，选择器失配既不报错也不降级——请在自己的代码库里全文搜索 `data-status`，凡是选中下表组件的，把属性名换成 `data-state`，取值一字不用改。

  | 组件           | 不再发 `data-status` 的部件   | 换成         | 取值                                          |
  | -------------- | ----------------------------- | ------------ | --------------------------------------------- |
  | `avatar`       | `root` / `image` / `fallback` | `data-state` | `loading` / `loaded` / `error`                |
  | `image`        | `root` / `image` / `fallback` | `data-state` | `loading` / `loaded` / `error`                |
  | `thread`       | `root` / `viewport`           | `data-state` | `idle` / `submitted` / `streaming` / `error`  |
  | `composer`     | `root`                        | `data-state` | `ready` / `submitted` / `streaming` / `error` |
  | `file-upload`  | `item`                        | `data-state` | `uploading` / `done` / `error`                |
  | `message-feed` | `root`                        | `data-state` | `idle` / `submitted` / `streaming` / `error`  |

  前五家的那些部件上，`data-state` 此前就在发同一个值，换个属性名即可；`message-feed` 的 `root` 是唯一一处此前只有 `data-status`、现在改发 `data-state` 的。

  `result` 的 `root` 仍发 `data-status`，没有变化。至此 `[data-status='error']` 只会命中「一整页 500 报错」这一种语义，不会再顺带命中「加载失败的头像」或「一条流到一半出错的消息」。

  ## 二、`tree` 的 `selectionMode` 已删，改用 `multiple`

  树的选择模式此前有新旧两个入口：`multiple?: boolean`（同族的 `tree-select` 与另外六家都用它）与只有两个取值、与布尔等价的 `selectionMode?: 'single' | 'multiple'`。旧入口整条删除，两者同时给时以旧名为准的那条规矩也随之作废。

  **破坏性：下列名字已删。**

  | 已删                                                | 换成                                    |
  | --------------------------------------------------- | --------------------------------------- |
  | `@xihan-ui/headless` 导出的类型 `TreeSelectionMode` | 无——模式是布尔，写 `multiple?: boolean` |
  | `@xihan-ui/headless` 导出的函数 `treeSelectionMode` | 无——直接读 `multiple`                   |
  | Vue `<XhTreeRoot selection-mode="multiple">`        | `<XhTreeRoot multiple>`                 |
  | 自定义元素 `<xh-tree selection-mode="multiple">`    | `<xh-tree multiple>`                    |
  | `useTree()` / `TreeApi` 上的 `selectionMode` getter | `multiple`（布尔）                      |

  `selectionMode` 在 `calendar`、`date-picker`、`listbox`、`table` 上是各自真实的多取值枚举，不在此列，一个字没动。

  ## 三、版本政策不再承诺废弃期

  原先写着「标记废弃后至少保留到下一个 major、且不少于两个 minor，取更长者」，并给新增必备部件留了「一个 major 周期内只报 `warn`」的缓冲档。两条都已撤销：本库不设废弃期、不留别名、不挂 `@deprecated` 让旧名多活一版；移除动作直接落在 major，逐条写进更新日志——那是唯一的迁移材料。新增必备部件从落地那一刻起就按 `error` 报（校验器本来就一直是 `error`，此前那条缓冲档只写在文档里、代码从没实现过）。

  这两种介质都没有 IDE 提示，改错了不会报错，所以上面两张表把旧名与替换写法逐条列全，可以直接照着在自己的代码库里全文搜索。

  ## 默认渲染逐像素未变

  自带皮肤里没有一条规则选中那五个组件的 `data-status`（只有 `result.css` 选 `data-status`），`tree` 的选择模式换入口也不改任何一条选择器。八件像素基线（button / text-field / select / menu / popover / dialog / drawer / toast）无差异。

- 8e35021: **空状态的 `status` 只收 `'404' | '403' | '500'` 三个状态码；成功 / 警示 / 出错 / 提示改走 `tone`。**

  `status` 原来把结果页的状态码与通用结果的语气混在一根轴上：`'error'` 与 `tone="danger"` 说的是同一件事、写法却有两套，也与全库的语气轴对不上。现在 `status` 只表达结果页的状态码，皮肤仍把它们并进最接近的一族语气色；`'success' | 'warning' | 'error' | 'info'` 四档撤掉，改写 `tone="success" | "warning" | "danger" | "info"`，两者都写时以 `tone` 为准。三端同步：`EmptyStateStatus` 收窄，自定义元素的 `status` attribute 取值同步；皮肤撤掉四条按通用结果换色的规则；「结果类型」示例改成语气示例。

- 90564e7: 建立由单一 JSON 真源生成的 Field Chrome Family Recipe，统一 single-line、textarea、multi-tag 三类布局，sm/md/lg 与 compact 尺寸，以及 rest、hover、focus、invalid、readOnly、disabled、loading 状态。

  TextField 首批迁入：Headless 改用 `data-xh-field-*` 投影字段视觉角色，并让 clear 复用 Action Control 的 `field-inset` / `has-value` 合同；移除旧 `data-multiline`、`data-auto-resize` 视觉钩子。独立皮肤与 full bundle 均包含同一份 Field Chrome、placeholder/autofill/forced-colors/reduced-motion 与粗指针 clear 规则。

- 2e9ee9d: Form/Field 的四条状态轴现在会真正进入 TextField 控件机器，而不只停在包装节点的 data/ARIA 属性。

  `disabled`、`readOnly`、`required`、`invalid` 的统一优先级为「实例 > 最近 Field > Form > false」：
  控件未声明时从 FormFieldGroup 继承，Field 包装时继续把结果下传到实际可聚焦的 input。显式
  `false` 是正式的实例覆盖，不再会因为外层 Form 为 disabled 或有规则/错误而被重写。

  Web Components 的 `<xh-field>` 同步支持 `read-only`，并将 Form/Field 状态交给嵌套的
  `<xh-text-field>` 机器；直接放进 `<xh-form>` 字段组的 `<xh-text-field>` 也使用同一优先级。
  此前依赖「Form disabled 仍能编辑内置 TextField」或「显式 false 被外层状态强制改写」的写法需要调整。

- c60f032: Form 字段身份统一为 `FormPath`。`XhFormFieldGroup` 与 `XhFormErrorSummaryItem`
  的 `value` 改为必填 `name`；字符串始终是单个字段（`user.email` 不再被解释为
  层级），嵌套字段必须显式传数组路径。

  Headless 新增 `formPathKey`、`formPathDisplay`、`getFormPathValue`、
  `setFormPathValue` 与 `createFormPathRecord`。数组路径的 values、rules、errors、
  校验任务、DOM id、摘要和落焦均走同一条路径身份，绝不依赖数组隐式转成逗号字符串。
  Web Components 的字符串字段写 `name`；数组路径必须写严格 JSON `data-path`，
  运行期改写会自动重新接线。FieldArray 现在会在 Form 内自动接入路径真源；新增、删除、换序会同时迁移其子字段的 values、rules、errors、进行中的 validation 与已验证错误标记，行字段名改为显式数组 FormPath，绝不拼接或解析字符串下标。

- 294dfa4: 修复表单并发校验的忙碌状态，由当前有效异步任务统一派生。
  任意字段变值、受控值更新、重置或卸载都会撤销旧快照的写回和提交资格，不自动重提。
  整表提交取代先前的字段校验，避免晚到结果覆盖新结果。

  公开类型 FormRefs.validation 改为有效任务 Map，不再保留 seq/fieldSeq 计数结构。
  自定义适配器应由 formMachine 初始化 refs，不应继续手工构造旧批次对象。

- 19570ad: **grid 的列数、跨列与错列有了执行得动的取值范围。** 三个 prop 此前是裸 `number`：`:cols="16"` 编译通过、DOM 上写着 `data-cols="16"`、屏幕上是一列——没有类型错、没有告警、也没有门禁；文档里的「1 至 12」只是一句描述，没有任何执行点。

  现在两头都收紧，与同形态的 `descriptions.columns` 一致：

  - **类型收成字面量联合。** 新增导出 `GridColumnCount`（`1 | 2 | … | 12`，`cols` 与 `span` 用它，断点对象的每一档也是它）与 `GridColumnOffset`（`1 | 2 | … | 11`，`offset` 用它）。
  - **连接层归一。** 范围外的值——0、负数、小数、超过上限——一律按没写算：`cols` 落回一列、`span` 占一列、`offset` 不错列。DOM 上因此只出得来皮肤有规则接的取值：`data-cols` 恒在 1 至 12 之间，`data-span` 与 `data-offset` 要么落在范围内、要么不出现。

  范围与「越界怎么办」都写进了组件文档，不再是口头约定。

  **破坏性：TypeScript 那一路，`cols` / `span` / `offset` 上原来编译得过的任意数字现在报错。** 改法是把值收进范围，或按业务先夹一次再传。HTML 属性与纯 JS 那一路（`cols="16"`、JS 里 `el.cols = 16`）不报错——元素的 `cols` property 在 TypeScript 下同样收了范围，那一路照报——但行为从「落一个没人接的值」变成「按一列排」——写了越界值的地方屏幕上看不出差别，DOM 上的 `data-cols` 会从 `16` 变成 `1`，取它的选择器要跟着改。

  ## 默认渲染逐像素未变

  范围内的取值一个字没动；范围外的取值此前就没有任何一条皮肤规则接得住。

- ab984e8: ToggleGroup 默认外观改为浅色胶囊分段控件，选中项使用品牌淡底；`solid` 继续提供强品牌选中态。组内按压不再缩放，分隔线改为覆盖接缝的半高细线。

  ButtonGroup 与 ToggleGroup 的 `outline` 改由组根绘制一条连续外框，子项不再各自绘制贯穿全高的边框；组内仍使用半高分隔线。

  移除 `--xh-toggle-group-separator-inset` 与 `--xh-toggle-group-separator-gap`，新增 separator size、opacity 与 disabled opacity 覆盖槽。

  ButtonGroup 与 ToggleGroup 默认自动生成相邻项分隔线，并新增 `separators` 属性控制显示。移除 `XhButtonGroupSeparator`、`XhToggleGroupSeparator` 及对应 Headless separator 部件与 connect API；分隔线改为适配器内部结构，不再要求作者手工维护。

  Button、ButtonGroup、Toggle 与 ToggleGroup 皮肤增加浅色/深色交互状态、连续外框和自动分隔线规则；同步更新 CSS 体积基线。

  视觉环境控制器迁入 Core，适配器不再硬依赖 Tokens；`@xihan-ui/tokens/runtime` 保持原导出入口。

- 5f18462: KbdGroup 改为多枚键名共享同一枚 24px 键帽表面，并新增 `default` 与 `light` 两种外观。

  移除分隔符部件与可见加号，同时删除 `size`、`pressed`、`disabled` 属性；整组可访问名称继续保留完整的组合键读法。

- 78ccfcb: 将快捷键展示与行为直接拆成唯一职责边界，不保留旧展示分支。

  新增无状态 `Kbd` / `KbdGroup` family：Vue 与 React 分别公开 `XhKbd`、`XhKbdGroup`，
  Web Components 新增 `<xh-kbd>`、`<xh-kbd-group>`。单枚键帽使用原生 `<kbd>`；组合由
  Headless 统一完成平台格式化、连接符、修饰键身份与整组可读名称，视觉键帽和连接符从无障碍树隐藏，
  整组只朗读一次。`value` / `keys` 必填，空声明和空读屏翻译直接报错。

  `Hotkeys`、`XhHotkeys`、`<xh-hotkeys>` 与 `useHotkeys` 现在只负责注册和匹配，不再生成 DOM。
  删除 `HotkeysApi.segments`、`separator`、`segmentOf`、三个视觉 getter、`HotkeysKeyProps`、
  `HotkeysTranslations` 以及 Hotkeys 的 `size` / `translations` props。`keys` 改为必填；空组合或
  包含多枚主键的组合直接报错。删除 `target='parent'`，局部范围改为返回真实 EventTarget 的显式 resolver；
  SSR 不读取 ambient document，卸载仍精确解绑监听。

  删除 `@xihan-ui/styles/hotkeys.css` 与全部 `--xh-hotkeys-*` 槽，新增 `kbd.css` / `kbd-group.css`。
  键帽使用 20 / 24 / 28px 三档中性实体面、等宽字与内嵌底缘压感；只有显式 `pressed`
  事实或真实可交互 owner 的 `:active` 才轻压。禁用、compact、RTL、forced-colors 与 200% 缩放
  均由新 family 独立承担。

  Command、Menu、ContextMenu 与快捷键文档示例已迁移为显式组合 Hotkeys + KbdGroup，
  没有 `XhHotkeys` 视觉别名或双轨兼容层。

- 66d7ad5: Kbd 收敛为固定 24px 的纯展示键帽，新增 `default` 与 `light` 两种外观。

  移除 `size`、`pressed`、`disabled` 属性以及按钮式压感、单独禁用状态和密度分支；组合与禁用语义继续由 KbdGroup 负责。

- 16f8296: **Kbd 统一为“键盘按键”。** 单键和组合键改用同一个 `keys` 数组输入；默认只展示，显式开启 `register` 后才安装快捷键监听，并继续支持 `target`、`enabled`、`preventDefault` 与 `hot-key`。

  移除重叠的 Hotkeys、KbdGroup、`useHotkeys`、`<xh-hotkeys>`、`<xh-kbd-group>` 和 `kbd-group.css`。对应展示与监听能力均并入 Kbd，不提供旧名称兼容层。

  组合键在同一表面内以 4px 间隙分隔，新增逐键部件、注册状态与禁用色，使 `kbd.css` 的压缩体积由 1185 字节增至 1654 字节；退役的 `kbd-group.css` 同步从体积基线移除。

- f30630d: Layout 的 `siderBreakpoint` 现在跟随运行期属性变化切换媒体查询，移除档位时解除观察并清除窄屏状态。
  切入 sheet 时应用当前档位，受控侧栏仍只发开合意图。旧查询和停机后的迟到事件不会再写回。

  指定断点时必须提供对应 CSS 断点令牌和所属 Window.matchMedia；缺失时明确失败，不再静默跳过。
  监听登记、切换和通知失败会清理取得的资源，下一次有效属性更新可重新建立观察。

- 31ada22: Layout 覆盖式侧栏的 Escape 层级判断改为读取所在运行时显式注入的
  `RuntimeConfig.layerRegistry`，不再按机器 Scope 的 Document 另取默认注册表。使用自定义
  LayerRegistry 时，上层浮层会先处理 Escape；默认注册表里的层不会串进这份自定义层栈。

  `LayoutSchema.refs` 新增并公开 `LayoutRefs.config`。RuntimeConfig、LayerRegistry 与机器 Scope
  必须属于同一 Document，缺少配置或混接会在副作用挂载时明确失败。Vue、React 与 Web Components
  适配器都在机器 mount 前注入配置；Web Components 重连时会按元素当前 ownerDocument 重建。

  直接启动 `layoutMachine` 的调用方必须先建立同源 Scope 与 RuntimeConfig，并在启动运行时之前注入：

  ```ts
  const scope = createScope(root, idGenerator);
  const service = createService(layoutMachine, { props, runtime, scope });
  service.refs.set("config", createRuntimeConfig({ scope, idGenerator }));
  runtime.start();
  ```

- 19570ad: **listbox 的选择模式收成一个入口：`selectionMode`。** 此前它同时收 `multiple?: boolean` 与 `selectionMode?: 'single' | 'multiple' | 'extended'`，还写死了「两者同时给时以 `selectionMode` 为准」的仲裁规矩，并为此导出了一个只做仲裁的函数。同一件事不留两个入口，`multiple` 整条删除。

  留下的是 `selectionMode`：它表达得了 `multiple` 的全部含义，反过来 `multiple` 表达不了 `extended`（裸点替换、Ctrl/Cmd 切换单个、Shift 连选区间）。

  **破坏性：下列名字已删。**

  | 已删                                                   | 换成                                          |
  | ------------------------------------------------------ | --------------------------------------------- |
  | Vue `<XhListboxRoot multiple>`                         | `<XhListboxRoot selection-mode="multiple">`   |
  | 自定义元素 `<xh-listbox multiple>`                     | `<xh-listbox selection-mode="multiple">`      |
  | `XhListboxElement` 上的 `multiple` property            | `selectionMode` property                      |
  | `ListboxSchema['props']` 的 `multiple`                 | `selectionMode: 'multiple'`                   |
  | `@xihan-ui/headless` 导出的函数 `listboxSelectionMode` | 无——直接读 `selectionMode`，缺省是 `'single'` |

  特性名没有 IDE 提示，写错既不报错也不降级：请在自己的代码库里全文搜索 `multiple`，凡是落在 listbox 上的都换成 `selection-mode="multiple"`。

  **方向与 `tree` 那次相反，别照着推断。** `tree` 留的是 `multiple`、删的是 `selectionMode`（它只有两个取值，与布尔等价）。listbox 有三个取值，布尔装不下，因此留的是枚举。同族另外七家（accordion / cascader / combobox / select / toggle-group / tree / tree-select）仍是 `multiple`，一个字没动。

  **popselect 的 `multiple` 没有变。** 它内部跑的是 listbox 机器，现改为按自己的 `multiple` 翻成 `selectionMode`；它自身只有两种模式，对外仍写 `multiple`。

  ## 默认渲染逐像素未变

  选择模式不进任何一条选择器，皮肤一条规则都不读它。

- 0edf9bd: **加载条撤掉 `color` prop：进度段的颜色只走语气 `tone` 或皮肤槽 `--xh-loading-bar-range`。**

  `color` 是一个绕过令牌系统的内联颜色出口：给了之后暗色主题、增强对比与高对比模式都管不到它，与库里「不写颜色散值」的约定相悖，也与 `tone` 两头表达同一件事。现在进度段的内联样式只剩宽度那条轴；要换颜色，六种语气不够就在任意子树上重声明 `--xh-loading-bar-range`。三端同步：Vue / React 的 `color` prop、自定义元素的 `color` attribute、三个加载条服务的 `color` 选项一并撤掉。

- cd74476: **新增** `log` 的 `scroll-button` 与 `live-region` 两个部件：内置的「回到底部」和一块视觉隐藏的播报区，两个适配器同时可用。

  `log` 此前只有 `root` / `viewport` / `content` / `line` 四层：粘底状态透出来了，但离底之后没有归位的入口——每个用它的人都得自己画一颗按钮、自己判断什么时候露出来；而它整块内容会不会被读屏念、什么时候念，作者一点都插不上手。补上这两个部件之后，「任意内容的粘底滚动 + 视口自己是 Tab 停靠点 + 内置回到底部 + 播报区」这一组能力在 `log` 上齐了。

  - `scroll-button`：只按「在不在底」判定露面，不看粘附意图；收起走 `hidden` 不卸载节点，冒出来时带一段淡入缩放。留空则由皮肤画一枚向下的字形，往按钮里塞节点即换成自己的图形。可访问名走 `translations.scrollToBottom`。
  - `live-region`：`role=status` + `aria-live=polite` + `aria-atomic`，宿主往里写整句要念的话。

  **行为变更**：视口现在显式发 `aria-live="off"`。`role=log` 隐含 polite 活区，一行来一句地念会把连成串的输出变成读屏里的噪声；播报改由 `live-region` 承担，宿主决定念哪一句、什么时候念。要保留播报的，渲上 `live-region` 部件并在一段输出收尾时写进整句结论；把每一行原样写进去等于把逐行播报又打开一遍。

  `rows` / `loading` / `threshold` / `onStickChange`、四个原有部件的属性形状，以及 `atBottom` / `sticking` 的语义都不动。

- db52f9b: **`matrix-code` 新增 `data-matrix` 码制与 `gs1` 模式；根上的 `data-modules` 与 api 的 `count` 改为列、行两个数。**

  `format="data-matrix"` 画 Data Matrix ECC 200（ISO/IEC 16022，含 2024 版并入的矩形扩展 DMRE 共 48 档尺寸）：编码器自写，ASCII 模式（数字两两压缩、Latin-1 以外的字符按 UTF-8 并声明 ECI 26），多块交错的 52×52 以上与 144×144 的 8+2 分块都按规范处理；`rectangular` 从矩形尺寸里挑，窄条标签放得下。Data Matrix 没有码眼，只铺模块那一条 `<path>`，L 形定位图形随 `moduleShape` 一起换——点刻打标出来的 Data Matrix 就是一排点。缺省静区按码制的规范值（qr 4、data-matrix 1）。里德-所罗门抽成共享的 `createReedSolomon(primitive, firstRoot)`，QR 与 Data Matrix 各自建域。

  `gs1` 三端同名（自定义元素 attribute `gs1`）：QR 在字节模式段前放 FNC1 首位指示符、Data Matrix 最前面放 FNC1 码字，即 GS1 QR / GS1 DataMatrix；变长 AI 之间用内容里的 GS（U+001D）分隔。`qrEncode` 与 `qrCapacityBytes` 各多一个可选参数。

  破坏性：一张码不再恒是正方形，`MatrixCodeApi.count` 拆成 `columns` 与 `rows`，根上的 `data-modules` 改为 `data-columns` 与 `data-rows`；`pixelSize` 现在是宽度，高按含静区的模块比例算出（正方形码不变）。`data-level` 与 `data-version` 只在 qr 下写。对当前码制没有意义的选项（`level` / `eyeShape` / `logo` 给了 data-matrix、`rectangular` 给了 qr）往诊断通道报一条新的 `matrix-code.option-ignored` 警告，按没给处理，码照画。

- 0daae33: **`mention` 的输入框从可变多行改成单行输入框，与其它输入控件一致。**

  原先 `getInputProps` 走 `normalize.textarea`，三家适配器各自渲一个 `<textarea>`，皮肤给它 `min-block-size` 与 `resize: vertical`——框高按行数撑、还能拖着往下拉。现在它是一个 `<input type="text">`：框高定在控件档（`--xh-mention-input-h` 回退 `--xh-control-h-*`），纵向内距归零，与 `text-field` 的单行档并排时等高。

  破坏面逐条：

  - **渲出来的元素换了。** Vue 的 `XhMentionInput`、React 的 `XhMentionInput` 都渲 `<input>`；Web Components 侧作者自己摆的那个 `input` 角色节点必须从 `<textarea>` 改成 `<input>`。按 `HTMLTextAreaElement` 取件、或用 `rows` / `resize` 之类只有多行才有的属性去接的代码要改。
  - **`as` 入口整个撤掉。** `getInputProps` 不再收参数；`MentionInputHost` 与 `MentionInputProps` 两个类型不再导出；Vue 与 React 的 `XhMentionInput` 不再有 `as` prop；`MentionInputEl` 从 `HTMLTextAreaElement | HTMLInputElement` 收窄成 `HTMLInputElement`。
  - **无障碍属性从「多行那一档」翻到「单行那一档」。** 之前多行宿主上 `role` / `aria-expanded` / `type` 三条一并缺席（`textarea` 的允许角色只有 textbox，而 `aria-expanded` 不在 textbox 的支持属性里）；现在恒发 `role="combobox"`、`type="text"` 与 `aria-expanded="true" | "false"`。断言过这三条为空的用例要改。
  - **回车那一行的说法变了。** 有高亮可提交时照旧吞掉按键；一条候选都提交不了时仍然不吞——只是单行输入框里这一发不再是换行，而是留给表单做隐式提交。键盘表里 `mention.kbd.newline` 随之更名为 `mention.kbd.enter-pass`。
  - **使用者覆盖槽 `--xh-mention-input-py` 撤销**（连同它背后的私有槽 `--xh-_mention-py`）。这两个槽只喂输入框那条 `padding-block`，纵向内距归零之后没有使用者，改它已经不起作用。框高仍走 `--xh-mention-input-h`，尺寸档照旧由 `data-size` 换。

  **需要在多行正文里 @ 人的，本库现在没有替代品。** `prompt-input` 是 AI 场景的提示输入框，形态、键位与提交语义都不是一回事，不能当多行提及用；`text-field` 的多行档没有提及能力。这条能力就是被去掉了，不是搬去了别处。

  浮层落位不受影响：定位引擎的锚点一直是输入框本身（`refs.getInputEl`），从来不按插入符算——换掉宿主标签之后，候选面板照旧贴着整个框的下缘、左缘与框对齐。输入法组合期的行为也没动：组合中的按键一律不接，那一发归输入法候选框。

- c8790c8: **`@xihan-ui/kernel`、`@xihan-ui/machine`、`@xihan-ui/behavior` 三个包合并成 `@xihan-ui/core`。三个旧包名不再发布，也没有转发包。**

  三者原本是一条严格的链（`machine` 依赖 `kernel`，`behavior` 依赖 `kernel` 与 `motion`），从不单独安装：装了任意一个适配器就三个一起来。分成三个包对使用者没有取舍空间，只多出两份包名、两份版本号与两份 README。合并之后公开包从 18 个减到 16 个。

  **导出的名字一个都没有变。** 原先从三个包里导出的东西现在全部从 `@xihan-ui/core` 的主入口导出，签名与行为不变。两处例外：

  - `Dict` 本来就是结构原语那一段的类型，状态机那一段只是转手再导出一遍，现在只剩一处定义。
  - 锁步版本不一致那条诊断（`core.version-mismatch`）的 `detail` 字段由 `kernelVersion` 改名为 `coreVersion`，播报文案里的包名同步改口。读这条诊断做分流的要跟着改字段名。

  ## 包名怎么改

  | 从前                 | 现在             |
  | -------------------- | ---------------- |
  | `@xihan-ui/kernel`   | `@xihan-ui/core` |
  | `@xihan-ui/machine`  | `@xihan-ui/core` |
  | `@xihan-ui/behavior` | `@xihan-ui/core` |

  同一个文件里如果原来从两个或三个旧包各引一行，合并之后是同一个模块说明符，按自己的 lint 规则并成一行即可。

  ## 子路径怎么改

  子入口一条不少，名字原样平移：

  | 从前                          | 现在                        |
  | ----------------------------- | --------------------------- |
  | `@xihan-ui/kernel/metadata`   | `@xihan-ui/core/metadata`   |
  | `@xihan-ui/kernel/skin-check` | `@xihan-ui/core/skin-check` |
  | `@xihan-ui/kernel/vite`       | `@xihan-ui/core/vite`       |
  | `@xihan-ui/machine/vanilla`   | `@xihan-ui/core/vanilla`    |
  | `@xihan-ui/behavior/presence` | `@xihan-ui/core/presence`   |

  ## 依赖怎么改

  `package.json` 里把三个旧包名删掉，换成一条 `@xihan-ui/core`。装适配器的使用者不用动：`@xihan-ui/vue` 与 `@xihan-ui/web-components` 已经改成依赖 `@xihan-ui/core`，升级适配器就一并带过来。

- 14b9dcd: 组合框与树选择删除逗号拼接表单协议，每个选中值生成一个同名原生隐藏字段；零选中不提交空字符串，含逗号的值保持原样。读取多值请使用 FormData.getAll(name)。

  无头 getHiddenInputProps 现要求显式传入 { value }，调用方按 api.value 逐个生成 input，不保留旧无参调用。Vue/React HiddenInput 自动铺开；Web Components 保留一个作者声明节点并管理额外字段。两组件根新增 form 属性，显式关联表单的提交与 reset 使用同一所有者。

- 1f6afdb: **NavigationMenu 入口与面板链接接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副
  按压面。** 机器 context 新增 `pressedPart`（`trigger` / `link`）与 `pressedValue`，根级事件
  `PRESS.START { part, value, disabled? }` / `PRESS.END { part, value }` 三个状态都认；守卫 `canPress` 在整套导航禁用时
  不进，入口自身禁用时不进；`endPress` 只松开 part + value 对应的那一个；按住 Enter 激活链接后面板收起（或换到另一
  张），链接藏进 inert 的面板里不会再来 keyup，机器随 `value` 变化撤下链接的按压；按住途中导航转入禁用时由机器自行
  松开。入口的 Enter / Space 开合现在拦下自动重复（按住不放不再来回翻转）。键盘表新增 `navigation-menu.kbd.press`。

  **破坏性（headless）：`NavigationMenuLinkProps` 新增必填 `value`。** 面板里可以有多条链接，按压通道按它记按住的
  那一条。三端适配器按实例生成（Vue / React `useId`，Web Components 升级时按节点分配一次），作者不必提供；直接消费
  `connectNavigationMenu` 的调用方需给每条链接一个稳定且不重复的串。三端公开 props、attribute 与事件不变。

- e3abd75: **通知队列的 `max` 缺省从不限改成 5，与轻提示服务同一个数。**

  此前 `notification` 不给 `max` 就没有上限：连发多少条，队列里就留多少条、DOM 里就挂多少张卡片。那一摞是一整面固定定位的 flex 列，既不滚动也不折叠，第六张往后直接堆出视口，看不见也关不掉，只能等它们自己到点走。轻提示服务那边一直是「不写 `max` 缺省留 5 条」，同一台队列机器两个出口两种口径。

  现在缺省上限住在 headless 机器里，新增导出常量 `NOTIFICATION_MAX = 5`，`visibleNotifications()` 与 `ITEMS.CREATE` 在 `max` 为 `undefined` 时都取它。三条路一并跟着变：声明式的 `XhNotificationRoot` / `<xh-notification>`、三个适配器的 `createNotificationService()`，谁不写 `max` 谁就是每个位置留 5 条。挤条规则不变：先挤低优先级、同级里挤最旧的，非受控队列被挤掉的那条直接从队列删掉、不排队等位；受控队列只是不显示窗口外的，宿主那份 `items` 原样。

  **破坏面**：依赖「不写 `max` 就全部显示」的调用方，第六条起会被挤掉。要回到不限，显式写 `max: Infinity`（HTML 属性写 `max="Infinity"`）。`max <= 0` 与 `NaN` 仍按不限处理，这一段没动。

  `createToastService()` 的入参、行为与 DOM 全部照旧——它本来就显式传 5；三个适配器的轻提示服务现在改读 `NOTIFICATION_MAX`，同一个数只写在机器一处。

- db84441: 数字字段统一使用 `control` 作为必需的唯一输入壳，不再支持输入与加减按钮脱离 `control` 的三件并排结构。迁移时将 `input` 与可选的两颗动作按钮放进 `control`。

  随旧结构删除的输入框盒与独立动作样式槽不再生效：`--xh-number-field-input-bg*`、`--xh-number-field-input-border*`、`--xh-number-field-input-h`、`--xh-number-field-input-radius`、`--xh-number-field-input-shadow`、`--xh-number-field-trigger-bg*`、`--xh-number-field-trigger-border*` 与 `--xh-number-field-trigger-radius`。

  `subtle` 变体改用无投影的扁平填充面；加减动作与输入之间的分割线缩短为半高并垂直居中。

- 4c287eb: **一名多义收口：`data-type` 拆成五个名字，`data-phase` 并进 `data-state`。** 一个属性名只答一个问题。`data-type` 此前同时答五个：这个值是什么形态、这条消息有多严重、这道题单选还是多选、滚动条什么时候露面、时间按什么格式渲染——使用者看见 `[data-type]` 猜不出选中的是什么，写 `[data-type='error']` 也说不清命中的是哪一类组件。`data-phase` 是同一件事的反面：相位在词汇表里早就属于 `data-state` 的 `phase` 族，`tool-call` 另开了第二个名字，于是想给「出错的那一档」写一条统一规则的人必须写两条。两处都按同一条规矩改完：**不留别名、不留过渡期。**

  **破坏性：下表左列的属性名在 DOM 上不再出现，选它的规则一条也不会再命中。** 这一介质没有 IDE 提示，改名之后选择器只会静默失配，不报错也不降级——请在自己的代码库里全文搜索左列，逐条换成右列。

  | 删掉的名字   | 改成               | 组件 / 部件                                                                                           | 取值                                                                                              |
  | ------------ | ------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
  | `data-type`  | `data-value-type`  | `json-viewer` 的 `item` / `item-value` / `branch`                                                     | `array` / `boolean` / `null` / `number` / `object` / `string`                                     |
  | `data-type`  | `data-severity`    | `toast` 的 `root`，`notification` 的 `item`                                                           | `info` / `success` / `warning` / `error` / `loading`                                              |
  | `data-type`  | `data-select-mode` | `question-flow` 的 `option-group` / `option` / `option-indicator`                                     | `single` / `multiple`                                                                             |
  | `data-type`  | `data-reveal-mode` | `scroll-area` 的 `root` / `scrollbar`，`scrollbar` 的 `root`                                          | `auto` / `always` / `scroll` / `hover` / `scroll-hover`                                           |
  | `data-type`  | `data-format`      | `time` 的 `root`                                                                                      | `date` / `datetime` / `relative`                                                                  |
  | `data-phase` | `data-state`       | `tool-call` 的 `name` / `summary` / `status` / `duration` / `approval` / `input` / `output` / `error` | `input-streaming` / `input-available` / `awaiting-approval` / `output-available` / `output-error` |

  各组件的 `type` / `phase` prop 一个都没动，默认渲染逐像素不变。

  **`tool-call` 的 `root` 与 `trigger` 不再报阶段。** 阶段与开合是两条正交的轴，一个属性只装得下一条：这两个部件的 `data-state` 是开合（`open` / `closed`，与其余折叠件一致），阶段落在上表那八个部件上。自带皮肤里「出错换描边色」那条改成从后代读阶段（`[data-part='root']:has([data-scope='tool-call'][data-state='output-error'])`），八个部件渲出任何一个都命中。要按阶段给整张卡片写规则的，照这个写法接。

  **五个新取值进了 `data-state` 的 `phase` 族**（`input-streaming` / `input-available` / `awaiting-approval` / `output-available` / `output-error`），族内互斥的规矩照旧；`phase` 族的其余 25 个取值不变。

  **门禁补了「一名多义」的另一半。** 原先只认得出「同一个名字既当布尔又当枚举」，认不出「两个组件都当枚举、取值域却完全不相干」——`data-type` 正是后者，一路攒到六种含义都没有一条判据会响。判据 ⑨ 两头收取值域（连接层的字面量 + 皮肤选择器选中的值），发现互不相交的一对就要求在 `state-vocabulary.json` 的 `enum` 段写明这个名字问的是什么；一句话说不清的即须拆名。形态、摆位这类「同一个问题、各家自己的取值」的名字逐条登记在案，登记了却不再互不相交的算名单过期，同样判红。`retired` 段补进 `data-open` / `data-phase` / `data-type` 三条，发了或选了都判红。

- 6b4c5d0: **分页的每页条数控制器换成库里的下拉，省略位补上字形。**

  **`pagination` 的 `page-size-select` 此前是一个抹掉了系统外观的原生 `<select>`**，与库里其它下拉两个长相：文档站上它顶着系统的下拉箭头、展开出来的是操作系统那份列表，旁边的 `select` / `combobox` / `cascader` 却都是自己的浮层。现在它就是 `select`：分页内嵌一台 select 机器（档位与当前档受控于分页机，换档经回调送回来），`page-size-select` 降为挂载点，里头的角色节点带的是 `data-scope="select"`，吃 select 那份皮肤，浮层、键盘、连打检索与三视觉轴一并跟着它走。

  - 档位仍来自 `pageSizeOptions`，每一档的文字改由 `translations.pageSizeOption` 给（此前这条文案在库里声明着却没人用，档位文字只能靠作者自己渲染 `<option>`）。
  - 控件的可及名仍是 `translations.pageSizeSelect`：下拉自己把名字指向「标签 + 当前值」两个节点，而分页行里不摆可见标签，只剩当前值那一段会被念成控件名，所以 `trigger` 与 `list` 两处的名字链在这里换成直给的 `aria-label`。
  - 清空（下拉在收起态收的 Delete / Backspace）不改档位：分页没有「不分页」这一档，落空即不发事件。

  **破坏性变更：**

  - `connectPagination(service, normalize)` 改收两台机器：`connectPagination({ root, pageSizeSelect }, normalize)`。新增导出 `paginationPageSizeSelectProps`（喂给内嵌下拉的那份 props）、`paginationLabels`、`pageSizeOptionsOf` 与类型 `PaginationServices`。
  - `api.getPageSizeSelectProps()` 从 `T['select']` 变成 `T['element']`，只剩挂载点该有的那几个属性；控件本体走新增的 `api.pageSizeSelect`（整份 `SelectApi`）。
  - Vue 的 `XhPaginationPageSizeSelect` 与 React 的同名组件不再收渲染 `<option>` 的插槽（React 侧的 `PaginationPageSizeSelectSlotProps` 一并去掉），它们自己铺完下拉的角色节点；React 侧新增 `container` prop，与 `XhPaginationPositioner` 同义。
  - Web Components 侧作者写的 `<select data-xh-part="page-size-select">` 改成一个空 `<div data-xh-part="page-size-select">`，里头那套角色节点由元素自己建（与自绘滚动条同一条路，自建节点不打 `data-xh-part`）。
  - 皮肤里 `--xh-pagination-page-size-bg` / `-bg-hover` / `-border` / `-border-hover` 四个覆盖槽随原生下拉一并去掉，改用 select 自己那批槽。

  **省略位不写内容时此前是一格空白**：库里没有省略号字形令牌，`ellipsis-trigger` 空着就只剩一个看不出能点的空位。新增 `--xh-glyph-mark-ellipsis`，皮肤按兜底字形那套 `:empty::before` 的 mask 块画三点；作者往部件里塞了自己的图形或文字照旧让位。

- bdbf03c: **32 个部件改名，1 个部件并进另一个。** 不留别名、不留 `var(新名, 旧名)` 双写：下面列出的名字在解剖、连接层、两个适配器与皮肤里都不再存在。写旧名的节点拿不到任何属性，写旧槽名的覆盖不再生效。

  改名分三类：一个字面量在库内指着不同的东西（一名多义）、同一件事全库两个名字（同义两名）、以及重造了一整套集合词汇。

  ## 一、一名多义

  | 组件                          | 旧部件                            | 新部件                               |
  | ----------------------------- | --------------------------------- | ------------------------------------ |
  | `slider`                      | `marks` / `mark` / `mark-label`   | `tick-group` / `tick` / `tick-label` |
  | `date-picker` · `time-picker` | `presets`                         | `preset-group`                       |
  | `signature-pad`               | `segment`                         | `path`                               |
  | `diff-view`                   | `segment` · `stat`                | `inline-change` · `summary`          |
  | `color-picker`                | `area`                            | `saturation-area`                    |
  | `editable`                    | `area`                            | **并进 `control`**                   |
  | `timer`                       | `area`                            | `display`                            |
  | `combobox` · `listbox`        | `item-group` / `item-group-label` | `group` / `group-label`              |
  | `carousel` · `file-upload`    | `item-group`                      | `list`                               |
  | `pagination`                  | `ellipsis`                        | `ellipsis-trigger`                   |

  `editable` 的 `area` 与 `control` 本是两个只作排版落点的盒，职责重叠：预览区与输入框在一个盒里、三颗按钮在另一个盒里。两者并成一个 `control`，DOM 少一层——`preview` / `input` 与三颗按钮现在是它的直接子节点。`XhEditableArea` 与 `getAreaProps` 一并删除。

  ## 二、同义两名

  | 组件                    | 旧部件           | 新部件                  |
  | ----------------------- | ---------------- | ----------------------- |
  | `time-picker`           | `input`          | `segment`               |
  | `page-header`           | `subtitle`       | `description`           |
  | `heatmap`               | `week-day-label` | `week-day`              |
  | `card`                  | `cover`          | `media`                 |
  | `log` · `message-feed`  | `scroll-button`  | `scroll-to-end-trigger` |
  | `clipboard`             | `trigger`        | `copy-trigger`          |
  | `prompt-input`          | `input-row`      | `control`               |
  | `skeleton`              | `bone`           | `item`                  |
  | `avatar-group`          | `overflow`       | `overflow-item`         |
  | `alert` · `empty-state` | `icon`           | `indicator`             |

  ## 三、重造的集合词汇并回共享词汇

  | 组件            | 旧部件                                                           | 新部件                                            |
  | --------------- | ---------------------------------------------------------------- | ------------------------------------------------- |
  | `question-flow` | `option-group` / `option` / `option-indicator` / `option-label`  | `group` / `item` / `item-indicator` / `item-text` |
  | `approval`      | `scope-group` / `scope-item` / `scope-indicator` / `scope-label` | `group` / `item` / `item-indicator` / `item-text` |

  `approval` 的授权项与 `question-flow` 的选项本来就是同一种「方框加文字的一行」，现在两家用同一套名字，皮肤那一层的行盒规则也就对得上了。`approval` 的授权项同批补上按下缩放，与 `question-flow` 的选项一致。

  ## 连带改动

  **连接层的取属性函数**按部件名派生，逐条跟着改：`getMarksProps` / `getMarkProps` / `getMarkLabelProps` → `getTickGroupProps` / `getTickProps` / `getTickLabelProps`，`getPresetsProps` → `getPresetGroupProps`，`getSegmentProps`（signature-pad）→ `getPathProps`，`getStatProps` → `getSummaryProps`，`getSegmentProps`（diff-view）→ `getInlineChangeProps`，`getAreaProps` → `getSaturationAreaProps`（color-picker）/ `getDisplayProps`（timer），`getItemGroupProps` / `getItemGroupLabelProps` → `getGroupProps` / `getGroupLabelProps`（combobox / listbox）与 `getListProps`（carousel / file-upload），`getEllipsisProps` → `getEllipsisTriggerProps`，`getInputProps`（time-picker）→ `getSegmentProps`，`getSubtitleProps` → `getDescriptionProps`，`getWeekDayLabelProps` → `getWeekDayProps`，`getCoverProps` → `getMediaProps`，`getScrollButtonProps` → `getScrollToEndTriggerProps`，`getTriggerProps`（clipboard）→ `getCopyTriggerProps`，`getInputRowProps` → `getControlProps`，`getBoneProps` → `getItemProps`，`getOverflowProps` → `getOverflowItemProps`，`getIconProps`（alert / empty-state）→ `getIndicatorProps`，`getOption*Props` / `getScope*Props` → `getGroupProps` / `getItemProps` / `getItemIndicatorProps` / `getItemTextProps`。

  **读口**：`showScrollButton` → `showScrollToEndTrigger`（log / message-feed）。

  **类型与集合查询**：`SliderMarkProps` → `SliderTickProps`、`SliderMarksMarkSlotProps` → `SliderTickGroupTickSlotProps`、`TimePickerInputProps` → `TimePickerSegmentProps`、`timePickerInputQuery` → `timePickerSegmentQuery`、`DiffViewSegmentProps` → `DiffViewInlineChangeProps`、`ComboboxItemGroupProps` / `ListboxItemGroupProps` → `ComboboxGroupProps` / `ListboxGroupProps`、`PaginationEllipsisProps` → `PaginationEllipsisTriggerProps`、`HeatmapWeekDayLabelProps` → `HeatmapWeekDayProps`、`SkeletonBoneProps` → `SkeletonItemProps`、`QuestionFlowOptionProps` → `QuestionFlowItemProps`、`questionFlowOptionQuery` → `questionFlowItemQuery`。

  **Vue 部件组件**逐个跟着部件名走：`XhSliderMarks` → `XhSliderTickGroup`、`XhDatePickerPresets` / `XhTimePickerPresets` → `Xh*PresetGroup`、`XhTimePickerInput` → `XhTimePickerSegment`、`XhSignaturePadSegment` → `XhSignaturePadPath`、`XhDiffViewStat` → `XhDiffViewSummary`、`XhColorPickerArea` → `XhColorPickerSaturationArea`、`XhTimerArea` → `XhTimerDisplay`、`XhComboboxItemGroup(Label)` / `XhListboxItemGroup(Label)` → `Xh*Group(Label)`、`XhCarouselItemGroup` / `XhFileUploadItemGroup` → `Xh*List`、`XhPaginationEllipsis` → `XhPaginationEllipsisTrigger`、`XhPageHeaderSubtitle` → `XhPageHeaderDescription`、`XhHeatmapWeekDayLabel` → `XhHeatmapWeekDay`、`XhCardCover` → `XhCardMedia`、`XhLogScrollButton` / `XhMessageFeedScrollButton` → `Xh*ScrollToEndTrigger`、`XhClipboardTrigger` → `XhClipboardCopyTrigger`、`XhPromptInputInputRow` → `XhPromptInputControl`、`XhSkeletonBone` → `XhSkeletonItem`、`XhAvatarGroupOverflow` → `XhAvatarGroupOverflowItem`、`XhAlertIcon` / `XhEmptyStateIcon` → `Xh*Indicator`、`XhQuestionFlowOption*` / `XhApprovalScope*` → `Xh*Group` / `Xh*Item` / `Xh*ItemIndicator` / `Xh*ItemText`。`XhSliderTickGroup` 的插槽 `mark` 改名 `tick`，载荷字段同名。

  **自定义元素的 `::part`** 与角色节点的 `data-xh-part` 取值同步改名。

  **覆盖槽**跟着部件段走：`--xh-slider-mark*-*` → `--xh-slider-tick*-*`、`--xh-date-picker-presets-*` / `--xh-time-picker-presets-*` → `-preset-group-*`、`--xh-diff-view-segment-*` → `-inline-change-*`、`--xh-color-picker-area-*` → `-saturation-area-*`、`--xh-editable-area-min-{h,w}` → `--xh-editable-control-min-{h,w}`、`--xh-timer-area-fg` → `--xh-timer-display-fg`、`--xh-combobox-item-group-gap` / `--xh-listbox-item-group-gap` → `--xh-*-group-gap`、`--xh-pagination-ellipsis-fg` → `--xh-pagination-ellipsis-trigger-fg`、`--xh-page-header-subtitle-*` → `-description-*`、`--xh-card-cover-*` → `-media-*`、`--xh-log-scroll-button-*` → `--xh-log-scroll-to-end-trigger-*`、`--xh-message-feed-button-*` → `--xh-message-feed-scroll-to-end-trigger-*`、`--xh-clipboard-trigger-*` → `-copy-trigger-*`、`--xh-skeleton-bone-*` → `-item-*`、`--xh-avatar-group-overflow-*` → `-overflow-item-*`、`--xh-alert-icon-{box,fg}` / `--xh-empty-state-icon-{fg,font-size}` → `-indicator-*`、`--xh-question-flow-option*-*` → `--xh-question-flow-{group,item,item-indicator,item-text}-*`、`--xh-approval-scope*-*` → `--xh-approval-{group,item,item-text}-*`。

  `--xh-<组件>-icon-size` 是全库通用的图标尺度槽、不是部件槽，`alert` 与 `empty-state` 的这一支**不改名**。

  **`--xh-combobox-group-gap` / `--xh-listbox-group-gap` 换了含义**：它们现在管一组内部条目之间的间距（与 `--xh-menu-group-gap` 同义），原先管的「相邻两组之间留白」移到新槽 `--xh-combobox-group-spacing` / `--xh-listbox-group-spacing`。两处都设过值的，两个名字都要改一遍。

- 19570ad: **同一类角色在不同组件里取了对立的部件名，十处逐处定一个赢家。** 部件名是对外契约：它同时是 `data-part` 的取值、CSS 选择器的落点、Vue 部件组件的名字与自定义元素的 `csspart`。名字不统一，读者每换一个组件就得重学一遍，写共用样式时也没法一条选择器覆盖同一类角色。

  七处按「多数家的名字」定案改名，三处判定为不同的东西、把区别写进解剖注释。

  ## 一、改名（破坏性）

  | 组件                         | 已删的部件名    | 换成                 | 为什么是它赢                                                                                                                                                                         |
  | ---------------------------- | --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `approval` / `question-flow` | `announcement`  | `live-region`        | 另外七家（log / markdown-stream / message-feed / sortable / table / tabs / tree）都叫 `live-region`；`announcement` 在这七家里指的是「念的那句文本」（`api.announcement`），一名两义 |
  | `approval`                   | `actions`       | `footer`             | 六家（card / layout / page-header / question-flow / select / table）都叫 `footer`；approval 的这一位与 question-flow 的 `footer` 连注释都一样：「只排布按钮，不承载语义」            |
  | `checkbox-group`             | `trigger`       | `select-all-trigger` | table 的同物就叫 `select-all-trigger`；库里另外 30 家的 `trigger` 一律指「开合这个组件的那一位」，全选不是开合                                                                       |
  | `fieldset`                   | `helper-text`   | `description`        | 十三家都叫 `description`，兄弟件 `field` 也是；`helper-text` 全库仅此一处                                                                                                            |
  | `sortable`                   | `item-handle`   | `item-drag-trigger`  | 另三处都叫「拖谁 + `-drag-trigger`」（tabs 的 `tab-drag-trigger`、table 的 `column-drag-trigger` 与 `row-drag-trigger`）                                                             |
  | `table`                      | `loading-state` | `loading`            | 与同一位置的占位部件 `empty` 成对；`empty` 有四家在用（cascader / combobox / diff-view / table），`loading-state` 全库仅此一处                                                       |
  | `tool-call`                  | `name`          | `label`              | 三十四家都叫 `label`，同一台折叠机器的兄弟件 `reasoning` 也是；`name` 全库仅此一处                                                                                                   |

  跟着改名一起变的名字：

  | 已删                                                        | 换成                                                                               |
  | ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
  | Vue `XhApprovalActions`                                     | `XhApprovalFooter`                                                                 |
  | Vue `XhApprovalAnnouncement`                                | `XhApprovalLiveRegion`                                                             |
  | Vue `XhQuestionFlowAnnouncement`                            | `XhQuestionFlowLiveRegion`                                                         |
  | Vue `XhCheckboxGroupTrigger`                                | `XhCheckboxGroupSelectAllTrigger`                                                  |
  | Vue `XhFieldsetHelperText`                                  | `XhFieldsetDescription`                                                            |
  | Vue `XhSortableItemHandle`                                  | `XhSortableItemDragTrigger`                                                        |
  | Vue `XhTableLoadingState`                                   | `XhTableLoading`                                                                   |
  | Vue `XhToolCallName`                                        | `XhToolCallLabel`                                                                  |
  | `ApprovalApi.getActionsProps`                               | `getFooterProps`                                                                   |
  | `ApprovalApi` / `QuestionFlowApi` 的 `getAnnouncementProps` | `getLiveRegionProps`                                                               |
  | `CheckboxGroupApi.getTriggerProps`                          | `getSelectAllTriggerProps`                                                         |
  | `FieldsetApi.getHelperTextProps`                            | `getDescriptionProps`                                                              |
  | `SortableApi.getItemHandleProps`                            | `getItemDragTriggerProps`                                                          |
  | `TableApi.getLoadingStateProps`                             | `getLoadingProps`                                                                  |
  | `ToolCallApi.getNameProps`                                  | `getLabelProps`                                                                    |
  | `SortableTranslations` 的 `itemHandle`                      | `itemDragTrigger`                                                                  |
  | 组件覆盖槽 `--xh-sortable-handle-bg-hover`                  | `--xh-sortable-drag-bg-hover`（这一段与 tabs、table 的 `--xh-<组件>-drag-*` 同名） |
  | 组件覆盖槽 `--xh-sortable-handle-fg`                        | `--xh-sortable-drag-fg`                                                            |
  | 组件覆盖槽 `--xh-sortable-handle-fg-disabled`               | `--xh-sortable-drag-fg-disabled`                                                   |
  | 组件覆盖槽 `--xh-sortable-handle-fg-hover`                  | `--xh-sortable-drag-fg-hover`                                                      |
  | 组件覆盖槽 `--xh-sortable-handle-radius`                    | `--xh-sortable-drag-radius`                                                        |
  | 组件覆盖槽 `--xh-sortable-handle-size`                      | `--xh-sortable-drag-size`                                                          |
  | 组件覆盖槽 `--xh-sortable-handle-grip-w`                    | `--xh-sortable-drag-grip-w`                                                        |
  | 组件覆盖槽 `--xh-sortable-handle-grip-h`                    | `--xh-sortable-drag-grip-h`                                                        |
  | 组件覆盖槽 `--xh-tool-call-name-font`                       | `--xh-tool-call-label-font`                                                        |
  | 组件覆盖槽 `--xh-checkbox-group-trigger-fg`                 | `--xh-checkbox-group-select-all-trigger-fg`                                        |
  | 组件覆盖槽 `--xh-checkbox-group-trigger-fg-disabled`        | `--xh-checkbox-group-select-all-trigger-fg-disabled`                               |
  | 组件覆盖槽 `--xh-checkbox-group-trigger-font-size`          | `--xh-checkbox-group-select-all-trigger-font-size`                                 |
  | 组件覆盖槽 `--xh-checkbox-group-trigger-font-weight`        | `--xh-checkbox-group-select-all-trigger-font-weight`                               |
  | 组件覆盖槽 `--xh-checkbox-group-trigger-gap`                | `--xh-checkbox-group-select-all-trigger-gap`                                       |
  | 组件覆盖槽 `--xh-checkbox-group-trigger-radius`             | `--xh-checkbox-group-select-all-trigger-radius`                                    |
  | 组件覆盖槽 `--xh-approval-actions-gap`                      | `--xh-approval-footer-gap`                                                         |

  `data-part`、`csspart` 与覆盖槽都没有 IDE 提示，改错了不会报错：请在自己的代码库里全文搜索上表左列的每一个名字。

  `api.announcement`（那句播报文本）没有变，`popselect` / `select` 等的 `footer` 没有变，`field` 的 `description` 与 `error-text` 没有变。

  ## 二、判定为不同的东西（无改动，区别写进解剖注释）

  - **`code-view` 的 `line` 与 `diff-view` 的 `row`。** 带 `role="row"` 与 `aria-rowindex`、住在 `role="table"` 里的那一类叫 `row`（diff-view / table / heatmap）；不带任何表格语义的纯文本行叫 `line`（code-view / log）。判据是 ARIA 结构，不是外观。
  - **`select` 的 `tag` 与 `tag` 组件。** scope 名（`data-scope`）标识的是组件，部件名（`data-part`）标识的是组件里的位置，两把尺子不交叉；`select` 的 `tag` 是它自己画的已选值小片，不是 `tag` 组件的落点。
  - **`approval` 的 `scope-group` / `scope-item` / `scope-indicator` / `scope-label`。** 这里的 scope 指授权范围，与标识组件身份的 `data-scope` 不是一回事；它取的是组件自己的领域词（props 就叫 `scopes` / `grantedScopes`），改名会把入参与部件的同名对应关系拆散。

  ## 默认渲染逐像素未变

  改名逐处同改了皮肤选择器与生成的样式表，没有一条规则的命中面发生变化；三处「判定为不同」的地方一个字符都没动。

- 5bd9ec2: **密码框的明暗态改名：`visible` / `defaultVisible` / `onVisibilityChange` → `revealed` / `defaultRevealed` / `onRevealedChange`。**

  `visible` 在库里是浮层与派生显隐那一轴的词（toast、滚动条、回到顶部），密码框这一位说的却是「明文有没有揭开」——不是开合、也不是显隐，与它们混用会让作者把它当成浮层的 open 去接。现在按这一位真正的含义取名：headless 的 props / context / api（`api.revealed` / `setRevealed` / `toggleRevealed`）与机器事件（`REVEALED.SET` / `REVEALED.TOGGLE`）、Vue 的 `v-model:revealed` 与 `@revealed-change`、React 的 `revealed` / `onRevealedChange`、自定义元素的 `revealed` / `default-revealed` attribute 与 `revealed-change` 事件；载荷类型 `PasswordInputRevealedChangeDetails { revealed }`。部件名 `visibility-trigger`、文案 `visibilityTriggerShow` / `visibilityTriggerHide` 与触发钮上的 `data-state="visible|hidden"`（词表里的派生显隐）不变。

- 680e9a2: 重构 Calendar 与 DatePicker 的周期选择契约。

  - `view` 更名为 `granularity`，支持 `day / week / month / quarter / year`。
  - 删除 `weekSelection`；周成为一级粒度，可独立搭配 single、multiple 或 range。
  - 日期格与粗粒度格统一为 `CalendarPeriod`，包含 `key / start / end / label / outside`。
  - `CalendarDay.value` 改为 `start`，`inMonth` 改为 `outside`；面板与根插槽新增统一的 `periods`。
  - 新增 `calendarPeriodValue`，把单选或区间锚点转换成 `{ granularity, start, end, keys }`。
  - 切换粒度会清空旧选择；切换选择模式会按新模式收口现值。
  - 周面板改为一列一个整周周期格；区间选择仍默认单栏，多面板只由 `visibleCount` 显式开启。
  - 周字段与周面板统一使用 ISO 周历，固定周一到周日，不再随 `locale` 改变周边界。
  - `showTime` 明确只在 `granularity=day + selectionMode=single` 下生效。

  迁移：把 `view="day" + weekSelection` 改为 `granularity="week"`；其他 `view` 用法直接改名为 `granularity`。渲染日期矩阵时使用 `day.start` 作为格子值，以 `day.outside` 判断相邻月份。

- b81590f: **分格输入改成按顺序录入：焦点落在第一个空格上。** 从前每一格都是随手可点、随手可聚焦的原生输入框，前两格还空着也能一头扎到第三格上打字，打完得到一串中间带洞的值；机器那边只把「作者点了第几格」原样记进 `focusedIndex`，没有任何「该落在哪一格」的裁定。现在作者点/聚焦第 i 格时，若存在 j < i 且第 j 格为空，焦点落到第 j 格——一次性验证码这类控件的通行做法。

  **裁定在机器里，连接层只负责搬。** 新增两个纯函数：`firstEmptyPinIndex(value)` 报第一个空格（填满得 -1），`pinFocusTarget(value, index)` 给出该落焦的那一格——还有空格时取 `min(index, 第一个空格)`，填满后原样返回，下标一并夹回格子范围。`INPUT.FOCUS` 记的从此是裁定后的落点。这个函数是幂等的（结果再裁一次仍是它自己），所以连接层照着搬一次就停，不会两格之间来回弹；用例里数过焦点事件的发数，一共两发。

  **还轮不到的格子退出 Tab 序列。** 只把焦点拨回来是不够的：那些格子若仍留在 Tab 序列里，Tab 一停上去就被拨回第一个空格，键盘与读屏用户按多少下都走不出这一组——反向验证里把这条摘掉，Tab 当场卡在 `input[0]` 上出不去。所以第一个空格之后的格子发 `tabindex="-1"`。可落焦的那一段（首格到第一个空格）与填满之后的每一格都不带 `tabindex`，原生 Tab 序列照旧。

  **四条边界的裁决：**

  - **粘贴整串仍从落点那一格起铺开**，这条没变，变的只是落点本身越不过第一个空格。真实交互下作者根本站不到「前面还空着」的格子上，所以从落点铺开与按顺序录入不冲突；铺完之后焦点同样按裁定走，铺出空洞时回到那个洞上。
  - **退格与删除**照旧：`Backspace` 清本格、焦点不动，本格为空则退回上一格并清掉它；`Delete` 清本格、焦点不动。被清空的那一格随即成为第一个空格，焦点就停在它上面——不抢焦点，也不会把用户推到别处。
  - **方向键仍能在已填区间里左右移动**，「改上一格」这条路没堵：左键照走，右键与 `End` 越不过第一个空格。填满之后左右键与 `Home` / `End` 恢复整段自由。
  - **全部填满之后点任意一格就落在那一格**，改哪一位都行；此时没有空格，裁定不介入。

  **`readOnly` 与 `disabled` 不设这道限。** 那两档值本来就改不动，把焦点往回拽只会挡住读与复制，所以点哪一格就落哪一格，`tabindex` 也一律不摘。

  **破坏性变更，会失配的地方：**

  - 断言「点第 i 格焦点就在第 i 格」的用例，值没填满时一律改判。库内三条既有判据按此更新：`data-focus` 那条改用填满的值起手，「一次塞进多个字符」与「粘贴从当前格起铺」两条先把前面的格子填上——它们原本的起手式（前面空着却站在后面）在新规矩下走不到。
  - 方向键判据：没填值的一组里，`ArrowRight` 与 `End` 不再走得到末格。共用套件里那两条改成从填满的值起手，另立一条专管「越不过第一个空格」。
  - 依赖「每一格都是 Tab 停靠点」的脚本会少走几站。
  - `End` 的语义从「移到末格」改成「移到最后一格可落焦的格子」，键盘表照此重写。

  `PinInputApi` 没有增删条目，`focusedIndex` 的含义从「焦点在哪一格」变成「焦点该落在哪一格」（值仍是同一个数，只是它现在经过裁定）。

- 4babe65: **按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 此前按压反馈只挂在 `:active` 上：键盘 Enter 按住、触屏手指按下时按钮纹丝不动，只有鼠标看得见缩放与换底（真源 §9.1 / §9.2）。

  - `@xihan-ui/core` 新增 `createPressTracker({ isPressed, onChange })`：把 Space / Enter 的 keydown / keyup / blur 与触屏的 pointerdown / pointerup / pointercancel 翻成「该按下 / 该松开」，不自存状态、不持有 DOM；长按重复键、输入法组合键、鼠标与笔一律不算。
  - `@xihan-ui/headless` 新增 `pressHandlers(service)` 与 `PressEvent` / `PressService`；`button` 与 `toggle` 的机器接上 `PRESS.START` / `PRESS.END`（context `pressed`），root 投影 `data-pressed`，禁用或进入加载途中按住的由机器自行松开。**破坏性：** `connectButton` 的第一个参数由 props 改为 `Service<ButtonSchema>`——按钮此前没有状态机，现在由 `buttonMachine` 承载按压通道，与其余跑机器的组件同构；`ButtonProps` 仍导出，等于 `ButtonSchema['props']`。
  - `@xihan-ui/styles` 的家族配方 `family/action-control.css` 与 `family/collection-item.css` 把按压选择器改为 `:is(:active, [data-pressed])`，特指度不变；组件皮肤自己写的 `:active` 规则由各组件迁移时改写。
  - 三个适配器的 `Button` 改跑 `buttonMachine`（公开 props 不变），键盘与触屏按住时呈现与指针一致的 0.97 缩放与 pressed 底；`Toggle` 同步接入。
  - `@xihan-ui/testing` 新增 `heldPress` / `heldPressIgnored` 共享步骤，button 与 toggle 套件三端核对按住中间帧。

  其余可按部件（`check-press-feedback` 的 PRESSABLE 表）已随各组件提交逐个接入；`family-backlog.json` 里的 `*:data-pressed` 总豁免随之删除，门禁 ⑧ 对没投影 `data-pressed` 的 getter 直接判红，不再留豁免入口。

- dc64383: **14 组 prop 改名、2 组事件改名。** 不留别名、不留旧名并存：下面左列的名字在无头层与两个适配器里都不再存在，写下它们等于没写。

  ## 一、几何值不再占用三轴的 `size`

  `size` 在三轴里是 `'sm' | 'md' | 'lg'`，`resizable` 与 `floating-panel` 的却是一对像素数——同一个名字两个类型域，写 `size="md"` 得到的是静默的错。两家一并改名 `dimensions`。

  | 组件             | 已删                                                        | 换成                                                                                |
  | ---------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
  | `resizable`      | `size` / `defaultSize` / `onSizeChange` / `onSizeChangeEnd` | `dimensions` / `defaultDimensions` / `onDimensionsChange` / `onDimensionsChangeEnd` |
  | `floating-panel` | `size` / `defaultSize` / `onSizeChange`                     | `dimensions` / `defaultDimensions` / `onDimensionsChange`                           |

  连带：载荷字段 `{ size }` → `{ dimensions }`；机器事件 `SIZE.SET` → `DIMENSIONS.SET`（floating-panel 另有 `SIZE.NUDGE` → `DIMENSIONS.NUDGE`）；api 的 `size` → `dimensions`、`setSize` → `setDimensions`；Vue 的 `v-model:size` → `v-model:dimensions`、事件 `size-change` → `dimensions-change`、`size-change-end` → `dimensions-change-end`；WC 属性 `size` → `dimensions`、`default-size` → `default-dimensions`。

  删掉的导出，逐个换名：

  | 已删                             | 换成                                                                         |
  | -------------------------------- | ---------------------------------------------------------------------------- |
  | `ResizableSize`                  | `ResizableDimensions`                                                        |
  | `ResizableSizeChangeDetails`     | `ResizableDimensionsChangeDetails`                                           |
  | `ResizableSizeChangeEndDetails`  | `ResizableDimensionsChangeEndDetails`                                        |
  | `FloatingPanelSizeChangeDetails` | `FloatingPanelDimensionsChangeDetails`                                       |
  | `RESIZABLE_DEFAULT_SIZE`         | `RESIZABLE_DEFAULT_DIMENSIONS`（值不变，仍是 `{ width: 240, height: 160 }`） |

  标量的不动：`floating-panel` 的 `minSize` / `maxSize` 与类型 `FloatingPanelSize` 保持原样。

  ## 二、`floating-panel` 的形态轴不再叫 `stage`

  `stage` 在库内另有「阶段」义（`data-state` 的 phase 族）。

  | 已删                                                                                             | 换成                                                                                                          |
  | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
  | prop `stage` / `defaultStage` / `onStageChange`                                                  | `windowState` / `defaultWindowState` / `onWindowStateChange`                                                  |
  | 类型 `FloatingPanelStage` / `FloatingPanelStageChangeDetails` / `FloatingPanelStageTriggerProps` | `FloatingPanelWindowState` / `FloatingPanelWindowStateChangeDetails` / `FloatingPanelWindowStateTriggerProps` |
  | 部件 `stage-trigger`                                                                             | `window-state-trigger`                                                                                        |
  | `data-stage` / `data-target-stage`                                                               | `data-window-state` / `data-target-window-state`                                                              |
  | Vue `<XhFloatingPanelStageTrigger>`                                                              | `<XhFloatingPanelWindowStateTrigger>`                                                                         |
  | WC 属性 `stage` / `default-stage`，形态钮上的 `stage="…"`                                        | `window-state` / `default-window-state`，钮上写 `window-state="…"`                                            |
  | 事件 `stage-change`（Vue emit 与 WC CustomEvent 同名）                                           | `window-state-change`                                                                                         |
  | api `stage` / `setStage` / `getStageTriggerProps`                                                | `windowState` / `setWindowState` / `getWindowStateTriggerProps`                                               |

  ## 三、当前步序并进 `value` 家族

  `step` 一名三义：增量（number-field / slider / time-picker）、键盘步进（已叫 `keyboardStep`）、当前步序。第三义并进受控三件套。

  | 组件             | 已删                                    | 换成                                       |
  | ---------------- | --------------------------------------- | ------------------------------------------ |
  | `steps` / `tour` | `step` / `defaultStep` / `onStepChange` | `value` / `defaultValue` / `onValueChange` |

  连带：载荷字段 `{ step }` → `{ value }`；事件 `step-change` → `value-change`；`v-model:step` → `v-model:value`；WC 属性 `step` → `value`、`default-step` → `default-value`；api `step` → `value`、`setStep` → `setValue`；类型 `StepsStepChangeDetails` / `TourStepChangeDetails` → `StepsValueChangeDetails` / `TourValueChangeDetails`。

  `data-step`、`goToNextStep` / `goToPrevStep`、`TourCompleteDetails.step` / `TourSkipDetails.step` 不动——它们说的是「第几步」，不是那个受控值。

  ## 四、展开态收成两种形态

  集合型的展开一律 `expandedValue` 三件套，布尔型的展开一律 `open` 三件套。

  | 组件                                                                        | 已删                                                | 换成                                                  |
  | --------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------- |
  | `diff-view` / `table`                                                       | `expanded` / `defaultExpanded`                      | `expandedValue` / `defaultExpandedValue`              |
  | `json-viewer`                                                               | `flattenJson` 选项 `expanded`                       | `expandedValue`                                       |
  | `diff-view` / `json-viewer` / `side-nav` / `table` / `tree` / `tree-select` | `onExpandedChange`、事件 `expanded-change`          | `onExpandedValueChange`、事件 `expanded-value-change` |
  | `truncate`                                                                  | `expanded` / `defaultExpanded` / `onExpandedChange` | `open` / `defaultOpen` / `onOpenChange`               |

  `truncate` 的 connect 本来发的就是 `aria-expanded` 加 `data-state='open' | 'closed'`，与 `collapsible` 逐字同构，prop 名却与状态编码分叉。连带：事件 `expanded-change` → `open-change`；`v-model:expanded` → `v-model:open`；WC 属性 `expanded` → `open`、`default-expanded` → `default-open`；api `expanded` / `setExpanded` → `open` / `setOpen`；机器状态 `collapsed` / `expanded` → `closed` / `open`；类型 `TruncateExpandedChangeDetails` → `TruncateOpenChangeDetails`。

  `diff-view` 的载荷字段 `{ expanded }` 改成与另外五家一致的 `{ value }`；`diff-view` 的 api `expanded` / `setExpanded` 改成 `expandedValue` / `setExpandedValue`。六个载荷类型一并改名：

  | 已删                              | 换成                                   |
  | --------------------------------- | -------------------------------------- |
  | `DiffViewExpandedChangeDetails`   | `DiffViewExpandedValueChangeDetails`   |
  | `JsonViewerExpandedChangeDetails` | `JsonViewerExpandedValueChangeDetails` |
  | `SideNavExpandedChangeDetails`    | `SideNavExpandedValueChangeDetails`    |
  | `TableExpandedChangeDetails`      | `TableExpandedValueChangeDetails`      |
  | `TreeExpandedChangeDetails`       | `TreeExpandedValueChangeDetails`       |
  | `TreeSelectExpandedChangeDetails` | `TreeSelectExpandedValueChangeDetails` |

  ## 五、只读数据源一律 `collection`

  | 组件           | 已删      | 换成         |
  | -------------- | --------- | ------------ |
  | `image-viewer` | `items`   | `collection` |
  | `anchor`       | `targets` | `collection` |

  ## 六、其余五条

  | 组件                        | 已删                                                            | 换成                                                     | 为什么                                                                                                                      |
  | --------------------------- | --------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
  | `approval` / `prompt-input` | `busy`                                                          | `loading`                                                | 同一件事全库两个名字，`loading` 是多数派，且它配的就是 `data-loading` 与 `aria-busy`                                        |
  | `skeleton`                  | `variant`（`text` / `circle` / `rect`）、类型 `SkeletonVariant` | `shape`、`SkeletonShape`                                 | 三个取值是形状不是形态，与三轴的 `variant` 撞名。骨架条自报形状的属性也从 `variant` 改成 `shape`                            |
  | `grid`                      | `justify`、`data-justify`、类型 `GridJustify`                   | `justifyItems`、`data-justify-items`、`GridJustifyItems` | `grid` 落的是 `justify-items`、`flex` 落的是 `justify-content`，同名不同 CSS 属性。`align` 两边落的都是 `align-items`，不动 |
  | `card`                      | `segmented`                                                     | `split`                                                  | 与 `segmented` 组件撞名；它自己发的状态属性早就叫 `data-split`                                                              |
  | `mention`                   | prop `prefix`、WC 属性 `prefix`                                 | `triggerPrefix`、`trigger-prefix`                        | 与 `prefix` 部件撞名。WC 的 JS 字段本来就叫 `triggerPrefix`，这次属性名跟上                                                 |

  ## 七、两组事件名归一

  | 已删                                 | 换成                                       | 在哪                                                                                       |
  | ------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------ |
  | `onVisibleChange` / `visible-change` | `onVisibilityChange` / `visibility-change` | `back-top`；类型 `BackTopVisibleChangeDetails` → `BackTopVisibilityChangeDetails`          |
  | `onFinish` / `finish`                | `onComplete` / `complete`                  | `number-animation`；类型 `NumberAnimationFinishDetails` → `NumberAnimationCompleteDetails` |

  `onValueChangeEnd`（连续拖动结束）、`onValueComplete`（各段填满）、`onValueCommit`（就地编辑提交）三者答的是三个不同的问题，保持三名分立，已写进规范的事件名词汇表。

- 80e6fdf: **`qr-code` 改名 `matrix-code`，新增 `format` 选码制：二维码不再只有 QR 一种身份。**

  QR Code 之外还有 Data Matrix、PDF417、Aztec 这些同样常用的二维码制，它们与 QR 共用一张码面、一套命名、一块 logo 位与同一份皮肤，只是编码器不同。把组件名钉在 `qr-code` 上就没有地方放它们，于是整个公开面改名：Headless 的 `connectQrCode` / `qrCodeAnatomy` / `qrCodeKeyboard` / `qrCodeMeta` 与 `QrCode*` 类型改为 `connectMatrixCode` / `matrixCodeAnatomy` / `matrixCodeKeyboard` / `matrixCodeMeta` 与 `MatrixCode*`（`QrModuleShape` / `QrEyeShape` 改为 `MatrixCodeModuleShape` / `MatrixCodeEyeShape`）；Vue 与 React 的 `XhQrCode` / `XhQrCodeLogo` 改为 `XhMatrixCode` / `XhMatrixCodeLogo`，上下文与 provide / use 同步；自定义元素 `<xh-qr-code>` 改为 `<xh-matrix-code>`；皮肤子路径 `qr-code.css` 改为 `matrix-code.css`，覆盖槽 `--xh-qr-code-*` 改为 `--xh-matrix-code-*`；`data-scope` 改为 `matrix-code`；诊断码 `qr-code.logo-damage` 改为 `matrix-code.logo-damage`（`DIAGNOSTIC_CODES.qrCodeLogoDamage` → `matrixCodeLogoDamage`）。QR 编码器本身的导出（`qrEncode` / `qrCapacityBytes` / `qrAlignmentPositions` / `QR_MAX_VERSION` / `QrLevel` / `QrMatrix`）不改名，它们描述的就是 QR。

  新增 `format` prop（三端同名，自定义元素 attribute `format`），缺省 `qr`，根上落 `data-format`。给了不认识的值不静默退回 QR：一个模块都不铺，根落到 `error` 态并在 `error` 里说明只认哪些码制——按错码制画出来的码扫得出内容但对不上，作者却看不出哪里错了。当前只有 `qr` 一种取值，其余码制随后各自补上。

- 9c43f67: 重构 Calendar 与 DatePicker 的区间选择模型：起点只记在组件里，两端都落定才写值。

  - **破坏**：区间模式下点第一下不再把 `[起点]` 写进 `value`，`onValueChange` 只在两端齐全时通知（长度恒为 2）；`Escape` 撤掉起点后原来的区间原样还在。原来靠长度为 1 的中间态渲染「起点 → 待定」的用法，改读 `api.rangeAnchor`。
  - 区间支持按住拖选：按下即落起点、拖到另一格松开即收尾；按住已选区间的一端拖动可直接改写那一端，原地松开则从那一端重新开始；触屏按住片刻才开始拖，轻点仍是普通点选。指针在日历（日期选择器则是浮层与输入行）之外松开时，区间就地收在起点到最后悬停的那一格；`Tab` 离开网格同样收口。
  - 确认键落起点后焦点自动前进一格（挑不了就退一格），方向键走到哪儿预览就铺到哪儿。
  - 新增 `allowsNonContiguousRanges`：默认关，落了起点之后可挑范围被夹在两侧最近的不可用日之间；开着时允许跨过，只是那些日子不铺轨道。`isDateUnavailable` 多了第二个参数——当前起点，可据此限制区间长度。
  - 新增 `invalid`（Calendar）：根带 `data-invalid`，已选区间里的格子报 `aria-invalid`；已选区间某一端越界或不可用时也会自己判。DatePicker 的 `invalid` 现在还会在区间终点早于起点时自己置真，`api.invalid` 与根节点同一口径。
  - 区间里两端之间的每一格都报 `aria-selected="true"` 并带 `data-selected`；新增 `CalendarTranslations`（挑区间的两句提示、区间两端的名字、今天），DatePicker 的 `translations` 原样转交。
  - 皮肤：挑到一半的预览与已落定的区间同一副长相（去掉更淡的预览轨道与淡面端点）；实心面按下再压深一档；轨道在行首行尾的圆角与控件同档；日期格一律中等字重；命中区铺满整格；拖动中网格保持手型。区间输入行里起点那组只占自己的宽度，分隔符紧跟在起点后面。

  覆盖槽变动：新增 `--xh-calendar-cell-bg-selected-active`、`--xh-calendar-cell-font-weight`、`--xh-date-picker-range-separator-mx`；删除 `--xh-calendar-range-preview-bg`、`--xh-calendar-range-preview-cap-bg`、`--xh-calendar-range-preview-cap-fg`。

- cd74476: **`thread`、`composer`、`code-block` 三个组件已整体删除。** 不留别名、不留转发、不留提示：下面列出的名字在无头层、两个适配器与皮肤里都不再存在，写下它们会得到「组件不存在」而不是降级渲染。三者各有覆盖它的后继，逐个说清怎么换。

  ## 一、`code-block` → `code-view`

  能力上是严格超集：`code` / `lang` / `complete` / `highlighter` / `highlightWhileStreaming` / `wrap` 六个入口的语义一字未变，`root` / `pre` / `code` / `lang-label` / `token` 五个部件仍在，另外多出行号、指定行高亮、超长折叠与文件名。

  **结构上不是改名。** `code-block` 在 Vue 侧是一个包办到底的 `<XhCodeBlock>`，`code-view` 是拆开的部件族，最小写法要三个：

  ```vue
  <XhCodeViewRoot :code="src" lang="ts" complete>
  <XhCodeViewPre>
    <XhCodeViewCode />
  </XhCodeViewPre>;
  </XhCodeViewRoot>
  ```

  | 已删                                                                            | 换成                                                                                                                                                                          |
  | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Vue `<XhCodeBlock>`                                                             | `<XhCodeViewRoot>` + `<XhCodeViewPre>` + `<XhCodeViewCode>`（文件名与语言标注另有 `<XhCodeViewHeader>` / `<XhCodeViewFilename>` / `<XhCodeViewLangLabel>`）                   |
  | 自定义元素 `<xh-code-block>`                                                    | `<xh-code-view>`                                                                                                                                                              |
  | `connectCodeBlock` / `codeBlockAnatomy` / `codeBlockKeyboard` / `codeBlockMeta` | `connectCodeView` / `codeViewAnatomy` / `codeViewKeyboard` / `codeViewMeta`                                                                                                   |
  | 类型 `CodeBlockApi` / `CodeBlockProps` / `CodeBlockTranslations`                | `CodeViewApi` / `CodeViewProps` / `CodeViewTranslations`                                                                                                                      |
  | `CODE_BLOCK_FALLBACK_LANG`                                                      | `CODE_VIEW_FALLBACK_LANG`                                                                                                                                                     |
  | `countCodeLines`                                                                | `countCodeViewLines`                                                                                                                                                          |
  | 类型 `XhCodeBlockElement`                                                       | `XhCodeViewElement`                                                                                                                                                           |
  | 部件 `data-part="root"` / `"lang-label"` / `"pre"` / `"code"` / `"token"`       | 五个都在，名字不变                                                                                                                                                            |
  | 记号在 DOM 里的位置：`data-part="token"` 直接挂在 `data-part="code"` 下         | 中间多了两层——`code` 下是逐行的 `data-part="line"`，行里是 `data-part="line-content"`，记号挂在它下面。写死层级的后代选择器（`[data-part='code'] > [data-part='token']`）要改 |
  | root 上的 `data-lang` / `data-complete` / `data-wrap`、token 上的 `data-kind`   | 同名同值                                                                                                                                                                      |
  | 子入口 `@xihan-ui/styles/code-block.css`                                        | `@xihan-ui/styles/code-view.css`                                                                                                                                              |
  | 覆盖槽 `--xh-code-block-*`（10 个）                                             | 同名的 `--xh-code-view-*`                                                                                                                                                     |
  | 文案覆盖表的 `'code-block'` 键                                                  | `'code-view'`                                                                                                                                                                 |

  ## 二、`composer` → `prompt-input`

  部件同构（`root` / `input` / `submit-trigger`），`prompt-input` 另有可选的 `input-row` 与形态、语气、尺寸三轴。两处入口语义要改写：

  **运行态从两档字符串变成一个布尔。** `composer` 收 `runStatus: 'ready' | 'streaming'`，`prompt-input` 收 `loading: boolean`：`'streaming'` 对应 `loading` 为真，`'ready'` 对应不写 `loading`。组件真正需要的只有这个二值判断——按钮换不换成停止身份、提交路径挡不挡。类型 `ComposerRunStatus` 没有后继。

  连带一处选择器要改：`composer` 把运行态铺成 root 上的 `data-state`（取值就是 `ready` / `streaming`），`prompt-input` 的 root 上**没有 `data-state`**，生成中改由布尔属性 `data-loading` 表达。`[data-scope='composer'][data-part='root'][data-state='streaming']` 换成 `[data-scope='prompt-input'][data-part='root'][data-loading]`。输入框那一层的 `data-state`（`empty` / `editing` / `disabled`）两边同名同值，不动。

  **回车从布尔变成按键档。** `submitOnEnter` 只能表达「回车提交还是换行」，`submitKey` 表达「哪一组按键才算提交」，本次给它补上 `'none'` 一档后两者可以精确对应。

  | 已删                                                                                                                                      | 换成                                                                                                                  |
  | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
  | Vue `<XhComposerRoot>` / `<XhComposerInput>` / `<XhComposerSubmitTrigger>`                                                                | `<XhPromptInputRoot>` / `<XhPromptInputInput>` / `<XhPromptInputSubmitTrigger>`                                       |
  | 自定义元素 `<xh-composer>`                                                                                                                | `<xh-prompt-input>`                                                                                                   |
  | `useComposer()`                                                                                                                           | `usePromptInput()` / `usePromptInputContext()`                                                                        |
  | `connectComposer` / `composerAnatomy` / `composerKeyboard` / `composerMachine` / `composerMeta`                                           | `connectPromptInput` / `promptInputAnatomy` / `promptInputKeyboard` / `promptInputMachine` / `promptInputMeta`        |
  | 类型 `ComposerApi` / `ComposerSchema` / `ComposerState` / `ComposerTranslations` / `ComposerSubmitDetails` / `ComposerValueChangeDetails` | 同名的 `PromptInput*`                                                                                                 |
  | 类型 `ComposerContext` / `ComposerCallbacks` / `ComposerRootSlotProps` / `XhComposerElement`                                              | `PromptInputContext` / `PromptInputCallbacks` / `PromptInputRootSlotProps` / `XhPromptInputElement`                   |
  | 类型 `ComposerRunStatus`                                                                                                                  | 无——改用布尔 `loading`                                                                                                |
  | prop `runStatus="streaming"`                                                                                                              | `loading`（真）                                                                                                       |
  | prop `runStatus="ready"`                                                                                                                  | 不写 `loading`（假）                                                                                                  |
  | prop `submitOnEnter`（默认真）                                                                                                            | `submitKey="enter"`（默认，不写即是）                                                                                 |
  | prop `:submit-on-enter="false"`                                                                                                           | `submitKey="none"`                                                                                                    |
  | 部件 `data-part="root"` / `"input"` / `"submit-trigger"`                                                                                  | 同名，另有可选的 `data-part="input-row"`                                                                              |
  | root 上的 `data-state="ready"` / `"streaming"`                                                                                            | root 上的 `data-loading`（布尔属性，只在生成中出现）                                                                  |
  | input 上的 `data-state`、submit-trigger 上的 `data-mode="send"` / `"stop"`、root 上的 `data-disabled`                                     | 同名同值                                                                                                              |
  | `translations.input`（必填）                                                                                                              | 同名但可选；**不给就整条 `aria-label` 不输出**，免得盖掉作者的 `<label for>`                                          |
  | 子入口 `@xihan-ui/styles/composer.css`                                                                                                    | `@xihan-ui/styles/prompt-input.css`                                                                                   |
  | 覆盖槽 `--xh-composer-*`（27 个）                                                                                                         | `--xh-prompt-input-*`；发送与停止两态的 `--xh-composer-send-*` / `--xh-composer-stop-*` 改由提交钮的 `data-mode` 分档 |
  | 文案覆盖表的 `'composer'` 键                                                                                                              | `'prompt-input'`                                                                                                      |

  `prompt-input` 另有 `composer` 没有的入口：`allowEmptySubmit`（有附件时允许空值提交）、`clearOnSubmit`（提交后清不清空）与 `variant` / `tone` / `size` 三轴，都是新增，不影响照上表改完的代码。

  ## 三、`thread` → `message-feed` 或 `log`

  `thread` 一件同时管两种场景，后继按场景分成两件：**结构化会话**用 `message-feed`（条目集合语义、条目键盘遍历、统一播报区），**任意内容粘底**用 `log`。`log` 本次补上了 `scroll-button` 与 `live-region`，两条路都不缺件。

  粘底那套入口（`threshold` / `onStickChange` / `translations`）两边同名同义。`thread` 的 `status`（`idle` / `submitted` / `streaming` / `error`）只有 `message-feed` 有；`log` 那侧对应的是布尔 `loading`。

  | 已删                                                                                                                                                            | 换成（结构化会话）                                                                                                                                                                                           | 换成（任意内容粘底）                                                                                                             |
  | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
  | Vue `<XhThreadRoot>` / `<XhThreadViewport>` / `<XhThreadContent>` / `<XhThreadScrollButton>` / `<XhThreadLiveRegion>`                                           | `<XhMessageFeedRoot>` / `<XhMessageFeedViewport>` / `<XhMessageFeedList>` / `<XhMessageFeedScrollToEndTrigger>` / `<XhMessageFeedLiveRegion>`（条目另有 `<XhMessageFeedItem>` / `<XhMessageFeedItemLabel>`） | `<XhLogRoot>` / `<XhLogViewport>` / `<XhLogContent>` / `<XhLogScrollToEndTrigger>` / `<XhLogLiveRegion>`（行另有 `<XhLogLine>`） |
  | 自定义元素 `<xh-thread>`                                                                                                                                        | `<xh-message-feed>`                                                                                                                                                                                          | `<xh-log>`                                                                                                                       |
  | `useThread()` / `useThreadContext()` / `provideThread()`                                                                                                        | `useMessageFeed()` / `useMessageFeedContext()` / `provideMessageFeed()`                                                                                                                                      | `useLog()` / `useLogContext()`                                                                                                   |
  | `connectThread` / `threadAnatomy` / `threadKeyboard` / `threadMachine` / `threadMeta`                                                                           | 同名的 `messageFeed*`                                                                                                                                                                                        | 同名的 `log*`                                                                                                                    |
  | 类型 `ThreadApi` / `ThreadSchema` / `ThreadRefs` / `ThreadStatus` / `ThreadStickChangeDetails` / `ThreadTranslations` / `ThreadContext` / `ThreadRootSlotProps` | 同名的 `MessageFeed*`                                                                                                                                                                                        | `LogApi` / `LogSchema` / `LogTranslations` / `LogContext` / `LogRootSlotProps`                                                   |
  | 类型 `XhThreadElement`                                                                                                                                          | `XhMessageFeedElement`                                                                                                                                                                                       | 无导出的元素类，标签 `<xh-log>` 照常注册                                                                                         |
  | prop `status`                                                                                                                                                   | `status`（同名同值）                                                                                                                                                                                         | `loading`（布尔）                                                                                                                |
  | 部件 `data-part="content"`                                                                                                                                      | `data-part="list"`，且条目必须是它的**直接子节点**（`data-part="item"`，带 `item-id` / `item-index` / 可选 `item-role`）                                                                                     | `data-part="content"`（同名），行是 `data-part="line"`                                                                           |
  | 部件 `data-part="root"` / `"viewport"` / `"scroll-button"` / `"live-region"`                                                                                    | 同名                                                                                                                                                                                                         | 同名                                                                                                                             |
  | viewport 上的 `role="log"` + `tabindex="0"` + `aria-live="off"` + `data-state`                                                                                  | 都不在 viewport 上了：Tab 停靠位与键盘宿主挪到 root，集合语义改由 list 上的 `role="feed"` 承担，viewport 只剩几何                                                                                            | 仍在 viewport 上（`role="log"`、`tabindex="0"`、`aria-live="off"`），但 viewport 上没有 `data-state`                             |
  | root 上的 `data-state="<status>"`                                                                                                                               | 同名同值                                                                                                                                                                                                     | 没有；改看 root 上的 `data-loading` / `data-at-bottom` / `data-sticking`                                                         |
  | scroll-button 上的 `data-state="visible"` / `"hidden"`                                                                                                          | 同名同值                                                                                                                                                                                                     | 同名同值                                                                                                                         |
  | 子入口 `@xihan-ui/styles/thread.css`                                                                                                                            | `@xihan-ui/styles/message-feed.css`                                                                                                                                                                          | `@xihan-ui/styles/log.css`                                                                                                       |
  | 覆盖槽 `--xh-thread-*`（16 个）                                                                                                                                 | `--xh-message-feed-*`                                                                                                                                                                                        | `--xh-log-*`                                                                                                                     |
  | 文案覆盖表的 `'thread'` 键                                                                                                                                      | `'message-feed'`                                                                                                                                                                                             | `'log'`                                                                                                                          |

  `@xihan-ui/chat-stream` 的 `createThreadStore` / `ThreadStore` / `ThreadStatus` / `ThreadSnapshot` / `ThreadStoreOptions` 是那个包自己的数据仓，与本组件同名但无关，一个字没动。

  ## CSS 选择器要自己搜一遍

  `[data-scope='thread']`、`[data-scope='composer']`、`[data-scope='code-block']` 三个作用域不再有任何节点带上。选择器失配既不报错也不降级，请在自己的代码库里全文搜索这三个串，连同上面三张表里的 `--xh-` 覆盖槽名一起换掉。

  ## 文档站的示例去了哪

  三个组件的示例目录整个删掉。迁过去的那些改成了后继组件的写法，Vue 与自定义元素两版都在；没迁的逐条写明理由。

  | 已删的示例                                 | 去向                                                                                                                                                                                                                                                                                                                                                                                   |
  | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `thread/01-basic`                          | `message-feed/01-basic` 已覆盖三层骨架                                                                                                                                                                                                                                                                                                                                                 |
  | `thread/02-stick`                          | `message-feed/02-sticky` 已覆盖粘底与回到底部                                                                                                                                                                                                                                                                                                                                          |
  | `thread/03-status`                         | 迁成 `message-feed/04-status`                                                                                                                                                                                                                                                                                                                                                          |
  | `thread/04-load-more`                      | 迁成 `message-feed/05-load-more`                                                                                                                                                                                                                                                                                                                                                       |
  | `thread/05-scroll-control`                 | `log/03-follow` 已覆盖「不用内置那颗按钮，自己拿 `atBottom` 与 `scrollToBottom` 画一条回到最新」                                                                                                                                                                                                                                                                                       |
  | `thread/06-chat`                           | `prompt-input/02-chat` 已覆盖消息流配输入框的整页                                                                                                                                                                                                                                                                                                                                      |
  | `thread/07-load-earlier`                   | 迁成 `message-feed/06-load-earlier`                                                                                                                                                                                                                                                                                                                                                    |
  | `thread/08-scroll-to`                      | 迁成 `message-feed/07-scroll-to`。跳转不再靠自己算 `offsetTop`：`scrollToItem(id)` 与 `focusItem(id)` 收的就是写在条目上的那个 `item-id`。自定义元素那侧只暴露 `scrollToBottom()`，别的位置仍按 `item-id` 取节点自己滚                                                                                                                                                                 |
  | `composer/01-basic`                        | `prompt-input/01-basic`                                                                                                                                                                                                                                                                                                                                                                |
  | `composer/02-streaming`                    | `prompt-input/02-chat` 与 `prompt-input/03-layout` 已覆盖 `loading` 与原位停止                                                                                                                                                                                                                                                                                                         |
  | `composer/03-enter`                        | 迁成 `prompt-input/04-submit-key`，三档按键各摆一台                                                                                                                                                                                                                                                                                                                                    |
  | `composer/04-disabled`                     | 迁成 `prompt-input/05-disabled`，另加 `allowEmptySubmit` 一档                                                                                                                                                                                                                                                                                                                          |
  | `composer/05-clear` 与 `composer/06-count` | 并成 `prompt-input/06-extras`：附加按钮、`setValue` 清空、`maxlength` 与字数在同一台上                                                                                                                                                                                                                                                                                                 |
  | `composer/07-autosize`                     | 迁成 `prompt-input/07-autosize`                                                                                                                                                                                                                                                                                                                                                        |
  | `composer/08-filter`                       | 不另开一份：改写值走的是同一条路（root 插槽的 `setValue`），`prompt-input/06-extras` 里就是这么写的                                                                                                                                                                                                                                                                                    |
  | `composer/09-focus`                        | 迁成 `prompt-input/08-focus`                                                                                                                                                                                                                                                                                                                                                           |
  | `composer/10-status`                       | 迁成 `prompt-input/09-invalid`，覆盖的变量由 `--xh-composer-border` 换成 `--xh-prompt-input-border`                                                                                                                                                                                                                                                                                    |
  | `code-block/01-basic`                      | `code-view/01-basic`                                                                                                                                                                                                                                                                                                                                                                   |
  | `code-block/02-streaming`                  | 「未闭合默认不着色」那半边由 `code-view/04-streaming` 覆盖；`highlightWhileStreaming` 那半边迁成 `code-view/07-streaming-highlight`                                                                                                                                                                                                                                                    |
  | `code-block/03-highlighter`                | 迁成 `code-view/06-highlighter`                                                                                                                                                                                                                                                                                                                                                        |
  | `code-block/04-line-numbers`               | 不迁：那份示例是在 `code-block` 旁边手搭一栏行号，再用 `--xh-code-block-line-height` / `--xh-code-block-p` / `--xh-code-block-label-py` / `--xh-code-block-label-font-size` 把两栏对齐。`code-view` 自带 `lineNumbers`（配 `startLine`、`highlightLines`），行号由皮肤用 `attr()` 画，复制代码不会带上它，读屏也不念——见 `code-view/02-line-numbers`。那四个用于对齐的槽随皮肤一起没了 |

  指向这三件的文档链接同步改了：AI 对话内核那页的组件清单换成消息流 / 日志 / 提示输入框 / 代码视图四件，流式 Markdown 与代码着色两页指向代码视图，首页的组件清单同改。`message-feed` 与 `log` 互相点明了分界：分得出「第几条、谁说的」用前者，一整段往下追加用后者。

- 3ef5a6e: **`select` 标签里的删除钮退役成 `tag` 的 `close-trigger`：`item-delete-trigger` 不再是本组件的部件，渲出来的节点是 `tag` 的关闭钮（`data-scope="tag" data-part="close-trigger"`），样子归 `tag.css`。**

  上一笔把 `select` 的标签与 `+N` 套成了 `tag` 的 `root`，删除钮却还是 `select` 自己画的一颗——`tag` 本来就有关闭钮，第二份就是另起一套。现在：

  - **连接层**：触发器外的每一枚标签在 `connectSelect` 里各是一份 `connectStaticTag`（受控 `open: true`、`closable: true`、`disabled` 与 `readOnly` 随控件、`translations.close` 取 `translations.deleteItem(标签文字)`；形态由 `tag` 导出的 `tagVariantForControl` 按控件的面派）。删除钮就是这份实例的 `getCloseTriggerProps()`：按它时 `tag` 只发 `onOpenChange({ open: false })`，`select` 在那里送 `VALUE.SET` 把这个值摘掉。`api.getTagProps({ value })` 与 `api.getItemDeleteTriggerProps({ value })` 共用同一份实例，`root` 的产出不看 `closable`，触发器里的标签照旧不渲钮。
  - **禁用 / 只读矩阵由 `tag` 给**：禁用时钮留在原地、原生 `disabled` 并带 `data-disabled`，标签本体置灰；只读时钮同样留位、原生 `disabled`，标签本身不置灰——与 `tag-group` / `tags-input` 里的标签同一条规矩。
  - **可及名**：仍走 `select` 的 `translations.deleteItem`（缺省 `Delete <标签文字>`），只是现在经 `tag` 的 `translations.close` 落到那颗钮上。
  - **三家适配器**：Vue / React 的 `XhSelectItemDeleteTrigger` 名字与用法不变，渲出来的 `<button>` 换成 `tag` 的 `close-trigger`；Web Components 侧作者写法不变（`data-xh-part="item-delete-trigger"`，仍放在 `data-xh-part="tag"` 里），这个作者名以 `delegates` 登记为归 `tag` 的 scope 管。
  - **皮肤**：`select.css` 里 `item-delete-trigger` 的全部规则（尺寸、圆角、悬停、按压、聚焦环、禁用色、兜底字形）整段删掉；那颗钮吃 `tag.css` 的 `close-trigger` 规则——命中区 `--xh-tag-close-size`（缺省不分档的 `--xh-control-indicator-size`）、圆角 `--xh-tag-close-radius`（缺省 `--xh-shape-inset`）、悬停与按压底色从当前前景色兑、`solid` 标签里环取 `currentColor`。

  **破坏面：**

  - `select` 的解剖少一个部件（21 → 20）：`item-delete-trigger` 删除。按 `[data-scope='select'][data-part='item-delete-trigger']` 选择过的皮肤、测试与作者样式要改成 `[data-scope='tag'][data-part='close-trigger']`（要限定在 `select` 里就前缀 `[data-scope='select'][data-part='root']`）。
  - `select.css` 的六个覆盖槽随之删除：`--xh-select-item-delete-size` / `-radius` / `-fg` / `-fg-hover` / `-bg-hover` / `-bg-active`，改用 `tag` 的 `--xh-tag-close-size` / `--xh-tag-close-radius` / `--xh-tag-close-fg` / `--xh-tag-close-bg-hover` / `--xh-tag-close-bg-active`。
  - 禁用时那颗钮从「只标 `data-disabled`、仍可聚焦」变成原生 `disabled`（不可聚焦、不占 Tab 位），与 `tag` 的关闭钮同一条规矩；只读时那颗钮从「可按但不动值」变成原生 `disabled`。
  - 悬停 / 按压底色从 `--xh-bg-subtle-hover` / `-active` 换成由当前前景色兑出的 `color-mix`，与 `tag` 的关闭钮同一副长相；缺省字色从 `--xh-fg-subtle` 换成标签自己的文字色（`currentColor`）。
  - 聚焦环不再由 `select.css` 画，走 `focus.css` 的通用环加 `tag.css` 的 `solid` 上下文规则。

- e3abd75: **`select` 多选标签行封顶：不给 `maxTagCount` 时最多摆 3 枚，其余合成一枚 `+N`；标签行成为部件，`+N` 是一枚 `tag`，三家适配器都渲出来。**

  从前 `maxTagCount` 缺省是「全摆」：选中几项，`api.tags` 就给几枚，`overflowCount` 恒 0；`+N` 没有部件，作者自己拿一个 span 画。触发器是一行控件（盒高钉在 `--xh-control-h-*`，这一点没变），标签排不下就往盒外冲——实测 320px 栏里选 10 项，最后一枚标签的右缘越过盒的右缘 195px，选 30 项越过 1315px，展开箭头一并被推出盒外；600px 栏里选 30 项也越过 1035px。

  现在：

  - **`maxTagCount` 缺省 3**，导出常量 `SELECT_DEFAULT_MAX_TAG_COUNT`。选中 4 项起 `api.tags` 只给前 3 枚，其余进 `overflowCount`。要回到从前的「全摆」，显式传 `maxTagCount: Infinity`。
  - **新增部件 `tag-list`**（`api.getTagListProps()`）：触发器里收着可见标签与 `+N` 的那一行。无选中时带 `hidden`。
  - **`+N` 那一枚**（`api.getOverflowTagProps()`）：折起的标签合成的一枚 `tag`（`data-scope="tag"`，带 `data-count`）；没有折起的标签时是 `tag` 的收起态（`data-state="closed"` + `hidden`），不留空位。文字由 `api.overflowText` 给，走新增的 `translations.overflowTag(count)`，默认 `+N`。与触发器里的标签一样套的是 `tag` 组件，见同批「选择器的标签套 `tag`」那份变更集。
  - **三家适配器**：Vue 新增 `XhSelectTagList` / `XhSelectOverflowTag`，React 同名两件；`+N` 那一枚不写内容即显示 `overflowText`。Web Components 侧作者写 `<span data-xh-part="tag-list">` 与 `<span data-xh-part="overflow-tag">`（后者由元素接成 `tag` 的 root），`+N` 由元素填字（留空归元素、写了内容归作者，与 `value-text` 同一条规矩）。根插槽 / 函数式 children 的载荷多一项 `overflowText`。
  - **皮肤**：`tag-list` 是触发器里可压缩、裁溢出的一行（`flex: 0 1 auto; min-inline-size: 0; overflow: hidden`），行里的标签装不下时各自缩短带省略号，`+N` 不缩；标签与 `+N` 的样子归 `tag.css`，按 `[data-scope="tag"][data-part="root"][data-count]` 覆盖 `--xh-tag-bg` / `--xh-tag-fg` 即可把 `+N` 与选中值区分；新增覆盖槽 `--xh-select-tag-list-gap`。标签行露面时 `value-text` 让位（`display: none`），无选中时反过来——两者同时写在触发器里即可，不必再按 `tags.length` 二选一；`value-text` 留在 DOM 里，触发器的可及名仍从它取到完整的选中项文本。

  同一组量测改后：320px 栏里选 10 项、30 项，标签行、每枚标签与 `+N` 的右缘都不越过盒的右缘，展开箭头留在盒里；192px 的最小盒里三枚长标签都带省略号，`+N` 完整可见；盒高在 0 / 3 / 10 / 30 枚下都是一行控件高。

  **破坏面：**

  - 缺省下选中超过 3 项的多选，`api.tags` 少了、`overflowCount` 不再恒 0。断言过「全摆」的用例要改，或显式传 `maxTagCount: Infinity`。
  - `SelectTranslations` 多一个必填键 `overflowTag`；自己整份实现该接口的要补上。
  - `SelectApi` 多 `overflowText` / `getTagListProps` / `getOverflowTagProps` 三个成员；自己按 `SelectApi` 造对象的要补上。
  - 解剖多一个部件：`tag-list`（`+N` 与标签是 `tag` 的 root，不算 select 的部件）。按部件数断言过的用例要改。
  - 皮肤新增了 `trigger:has(tag-list:not([hidden])) value-text { display: none }` 这条让位规则：从前把标签直接摆在触发器里、又同时渲着 `value-text` 的写法不受影响（没有 `tag-list` 就不让位）；换成 `tag-list` 之后 `value-text` 会在有选中时收起。

- 1f6da9d: **`select` 触发器里的标签与 `+N` 改成套库里的 `tag`：每一枚都是 `tag` 的 `root`（`data-scope="tag"`），样子归 `tag.css`，`select.css` 不再自己画标签。**

  此前 `select` 的多选标签与 `+N` 那一枚是本组件自己的两个部件（`tag` / `overflow-tag`），`select.css` 另画了一副药丸：三档都是 18px 高、12px 字、不随 `size` 变，与库里 `tag` 组件（sm 22 / md 26 / lg 30，字 12 / 13 / 14）是两套长相；`+N` 还另配了一副压一档的配色。现在：

  - **连接层套 `tag` 的连接层**：`connectSelect` 调 `connectStaticTag`（不建机器的那条路）产出标签的 props——触发器里的标签与 `+N` 没有任何能改状态的事件，显隐由 `select` 的选中值决定，一枚一台机器纯属开销。`tone` / `size` 与 `disabled` 从 `select` 传下去，`closable` 恒为假（触发器是按钮，按钮不能套按钮）。标签的 `variant` 不照抄控件的，按控件的面派且恒有值：`outline` / `ghost` 与缺省（控件缺省即 `outline`）的面是画布色或透明，标签摆 `subtle`；`subtle` 控件的面本身就是淡底，标签摆 `outline` 才看得出是一枚标签。形态恒有值，`tone` 才有落点——`tag.css` 的语气规则都挂在形态之下，只给 `tone` 不给 `variant` 的 `select` 标签照样着色，且不写 `variant` 与写 `outline` 的标签一样。
  - **DOM 契约**：`api.getTagProps({ value })` 与 `api.getOverflowTagProps()` 产出的是 `tag` 的 `root`（`data-scope="tag" data-part="root"`），前者另带 `data-value`，后者另带 `data-count`；没有折起的标签时 `+N` 是 `tag` 的收起态（`data-state="closed"` + `hidden`）。新增 `api.getTagLabelProps()`：标签文字所在的块（`tag` 的 `label`），截断落在这一层，标签与 `+N` 共用。
  - **三家适配器**：Vue / React 的 `XhSelectTag` / `XhSelectOverflowTag` 名字不变，渲出来的节点换成 `tag` 的 `root`；插槽 / children 只有文字时替它包一层新增的 `XhSelectTagLabel`（与 `XhTagRoot` 同一条规矩），作者自己写了节点就原样放行。Web Components 侧作者写法不变（`data-xh-part="tag"` / `"overflow-tag"`），两个角色节点接的是 `tag` 的 `root`，元素替只有文字的节点包一层 `label`，`+N` 的文字填进那层 `label`；这两个作者名以 `delegates` 登记为归 `tag` 的 scope 管，不再进 `select` 的解剖。
  - **皮肤**：`select.css` 里画标签与 `+N` 的规则整段删掉，只留标签行（`tag-list`）与行里子项怎么排：行里的 `tag` 允许缩短（`flex: 0 1 auto; min-inline-size: 0`），`+N`（带 `data-count`）不缩。`tag.css` 的覆盖槽（`--xh-tag-bg` / `--xh-tag-fg` / `--xh-tag-radius` 等）写在 `select` 外层即生效。
  - **档位**：标签跟着控件的 `size` 走同一档——sm 控件 28（内 26）里的标签 22、md 32（内 30）里 26、lg 40（内 38）里 30，三档都在盒的内侧，盒高不变。

  **破坏面：**

  - `select` 的解剖少两个部件（23 → 21）：`tag`、`overflow-tag` 删除。按部件数或 `[data-scope='select'][data-part='tag']` / `[data-part='overflow-tag']` 选择过的皮肤、测试与作者样式要改成 `[data-scope='tag'][data-part='root']`（`+N` 加 `[data-count]`）。
  - `select.css` 的十一个覆盖槽随之删除：`--xh-select-tag-bg` / `-fg` / `-font-size` / `-gap` / `-px` / `-radius` 与 `--xh-select-overflow-tag-bg` / `-fg` / `-font-size` / `-px` / `-radius`，改用 `tag` 自己那批槽；`--xh-select-tag-list-gap` 留着（它是标签行自己的间隙）。
  - `+N` 那一枚不再另配压一档的配色，与标签同一副长相；要区分它就按 `[data-scope='tag'][data-part='root'][data-count]` 覆盖 `--xh-tag-bg` / `--xh-tag-fg`。
  - 标签的形态按控件的面派：`subtle` 控件里的标签从淡底变成描边（此前与盒同一块淡底、只剩文字）；写了 `tone` 的 `select` 其标签现在跟着着色。
  - `SelectApi` 多 `getTagLabelProps` 一个成员；自己按 `SelectApi` 造对象的要补上。Vue / React 各多一个 `XhSelectTagLabel`。
  - Web Components 侧 `tag` / `overflow-tag` 节点里只有文字时，元素会把文字挪进一层新建的 `<span data-scope="tag" data-part="label">`；按 `textContent` 读仍是原文，按 `firstChild` 读到的是那层 label。
  - 标签的高度与字号随本次一并变大（三档 18 → 22 / 26 / 30，字 12 → 12 / 13 / 14），圆角从药丸（`--xh-shape-pill`）改为 `tag` 的 `--xh-shape-control`。

- dc64383: **浮层面板的三段分区补齐，文本输入的两套控件盒收成一套。** 不留别名、不留 `var(新名, 旧名)` 双写：下面标为已删的槽名在皮肤里不再存在，设它没有任何效果。

  ## 一、`dialog` / `drawer` 补三段：`header` / `body` / `footer`

  `floating-panel` 早有 `header` 与 `body`，`dialog` 与 `drawer` 一个都没有——面板里做不出「头尾定在原处、正文自己滚」，官方示例只好在 `content` 里手写一个内联的滚动盒。三家现在是同一套角色划分：

  | 部件     | 角色   | 排布契约                                                                                            |
  | -------- | ------ | --------------------------------------------------------------------------------------------------- |
  | `header` | 面板头 | `flex: none`，不参与压缩；`dialog` / `drawer` 里纵向堆叠标题与说明，`floating-panel` 里是横排标题栏 |
  | `body`   | 正文   | `flex: 1 1 auto` + `min-block-size: 0` + `overflow: auto`，面板里唯一会滚的一段                     |
  | `footer` | 面板尾 | `flex: none`，动作按钮排一行靠尾                                                                    |

  `dialog` 与 `drawer` 各新增：

  - 无头层 `getHeaderProps` / `getBodyProps` / `getFooterProps`；
  - Vue `<XhDialogHeader>` / `<XhDialogBody>` / `<XhDialogFooter>`、`<XhDrawerHeader>` / `<XhDrawerBody>` / `<XhDrawerFooter>`；
  - 自定义元素的 `header` / `body` / `footer` 三个角色节点（`data-xh-part`），已接进 `@csspart`；
  - 覆盖槽 `--xh-{dialog,drawer}-header-gap` / `-header-pb` / `-footer-gap` / `-footer-pt`。

  面板的内衬与安全区让位仍由 `content` 一层给出，三段只接手段与段之间那道缝：内衬换成三段各留一份，安全区与局部容器两档就要在三处各算一遍。

  写了 `body` 的那一档，`dialog` 的 `content` 同时封顶（`max-block-size: 100%`）并收起自身溢出——不封顶正文永远没有可滚的余量，滚动条出不来。不写 `body` 的写法与从前逐值相同。

  **新增，不是改名**：既有的 `content` + `title` + `description` 写法一个字不用改。

  ## 二、`text-field` 只剩一个控件盒（BREAKING）

  `text-field.css` 此前有两套完整的盒规则：一套画在 `control` 上，一套画在 `input` 上，两组公开槽并存且互不感知——同一个组件里长了两个盒，同族其余控件的盒都只有一个。现在 `control` 是唯一的视觉盒：描边、圆角、底色、落影与聚焦环全画在它身上，`input` 退成框里的一段透明分段。

  **`input` 必须写在 `control` 里面**，否则输入框没有任何框的观感（不再有「不写 control 就由 input 自己画盒」这一档）。

  已删的覆盖槽（14 支），换成 `control` 上的同名槽：

  | 已删                                   | 换成                                     |
  | -------------------------------------- | ---------------------------------------- |
  | `--xh-text-field-input-h`              | `--xh-text-field-control-h`              |
  | `--xh-text-field-input-min-w`          | `--xh-text-field-control-min-w`          |
  | `--xh-text-field-input-px`             | `--xh-text-field-control-px`             |
  | `--xh-text-field-input-radius`         | `--xh-text-field-control-radius`         |
  | `--xh-text-field-input-bg`             | `--xh-text-field-control-bg`             |
  | `--xh-text-field-input-bg-hover`       | `--xh-text-field-control-bg-hover`       |
  | `--xh-text-field-input-bg-readonly`    | `--xh-text-field-control-bg-readonly`    |
  | `--xh-text-field-input-bg-disabled`    | `--xh-text-field-control-bg-disabled`    |
  | `--xh-text-field-input-border`         | `--xh-text-field-control-border`         |
  | `--xh-text-field-input-border-hover`   | `--xh-text-field-control-border-hover`   |
  | `--xh-text-field-input-border-focus`   | `--xh-text-field-control-border-focus`   |
  | `--xh-text-field-input-border-at-max`  | `--xh-text-field-control-border-at-max`  |
  | `--xh-text-field-input-border-invalid` | `--xh-text-field-control-border-invalid` |
  | `--xh-text-field-input-shadow`         | `--xh-text-field-control-shadow`         |

  仍留在 `input` 上的是文字与自动填充那几支：`--xh-text-field-input-fg` / `-font-size` / `-autofill-bg` / `-autofill-fg`，以及多行宿主的 `--xh-text-field-textarea-py`。

  多行宿主（`as="textarea"`）在框里：`control` 的定高换成由行数撑起（`block-size: auto` + `min-block-size` 走控件行高），纵向内衬仍由 `input` 自己留。

  文档站 18 份示例（`text-field` 16 份、`listbox` 与 `pagination` 各 1 份）已改成把 `input` 写进 `control`；`text-field/11-affix` 的前后缀不再靠绝对定位压在输入框上，改为与输入框同在框里排成一行。

  ## 三、`select` / `listbox` 两页登记官方组合写法

  `popselect` 退役后，「浮层壳 + 条目层」的替代写法成为两页文档里的官方组合示例：浮层只管开合与定位，条目、键盘导航、连打检索与选中语义全在 `listbox` 里。`select` 页新增示例「官方组合：浮层 + 列表框」，`listbox` 页的「弹出式选择」是同一例。

- e6bb853: Spinner 的默认形态由整圈轨道改为渐隐弧，默认颜色继承当前文字色；显式 `ring` 与 `dots` 继续可用。

  三档直径调整为 16 / 24 / 32px，根节点不再接管指针事件。

- f0a2e34: **同义重名收口：13 个 `data-*` 属性名删除，每组只留一个。** 同一件事在不同组件里取了两三个名字，使用者那条 `[data-xxx]` 规则就只能命中其中一部分——想给「拖动中」写一条统一的光标规则，写 `[data-dragging]` 会漏掉图片查看器，写 `[data-panning]` 又只剩它一个。现在每组定一个赢家，输的那个名字从连接层、皮肤、适配器、用例与文档里整个删除，**不留别名、不留过渡期**。

  **破坏性：下表左列的属性名在 DOM 上不再出现，选它的规则一条也不会再命中。** 这一介质没有 IDE 提示，改名之后选择器只会静默失配，不报错也不降级——请在自己的代码库里全文搜索左列这 13 个名字，逐条换成右列。

  | 删掉的名字             | 改成                                  | 组件 / 部件                                                                         |
  | ---------------------- | ------------------------------------- | ----------------------------------------------------------------------------------- |
  | `data-affixed`         | `data-fixed`                          | `affix` 的 `content`                                                                |
  | `data-at-limit`        | `data-at-max`                         | `text-field` 的 `root` / `control` / `input`                                        |
  | `data-autosize`        | `data-auto-resize`                    | `text-field` 的 `input`                                                             |
  | `data-borderless`      | `data-bordered`（**取值反转**，见下） | `table` 的 `root`                                                                   |
  | `data-busy`            | `data-loading`                        | `approval` 的 `root` / `approve-trigger` / `deny-trigger`，`prompt-input` 的 `root` |
  | `data-overflow`        | `data-overflowing`                    | `tags-input` 的 `root` / `control`                                                  |
  | `data-panning`         | `data-dragging`                       | `image-viewer` 的 `viewport` / `image`                                              |
  | `data-row-draggable`   | `data-draggable`                      | `table` 的 `row`                                                                    |
  | `data-ruled`           | `data-split`                          | `table` 的 `root`                                                                   |
  | `data-running`         | `data-loading`                        | `tool-call` 的 `root` / `duration`                                                  |
  | `data-segmented`       | `data-split`                          | `card` 的 `root`                                                                    |
  | `data-sider-collapsed` | `data-collapsed`                      | `layout` 的 `root`                                                                  |
  | `data-sticky`          | `data-fixed`                          | `table` 的 `root` / `header`                                                        |

  **`table` 的外框这一位换成了正面事实，规则要跟着反过来写。** 从前是 `data-borderless` ——「不画外框」时才出现；现在是 `data-bordered` ——「画外框」时出现，缺省就在，写了 `borderless` 才缺席。原先 `[data-scope='table'][data-part='root']:not([data-borderless])` 的写法改成 `[data-scope='table'][data-part='root'][data-bordered]`，原先 `[data-borderless]` 的写法改成 `:not([data-bordered])`。改的只是这一位报的方向，`borderless` 这个 prop 与默认渲染都没有变。

  **`data-fixed` 从此统管「这块钉住不随滚动走」。** `layout` 的页头与侧栏、`table` 的吸顶表头、`affix` 越过判定线之后的内容，说的是同一件事，从前叫三个名字。`layout` 的根节点仍旧发 `data-header-fixed` 与 `data-sider-fixed` ——同一个元素上并存着两段各自的开关，不带部件名就分不开，它们是 `data-fixed` 带部件名的转述，不是另一个名字。`log` 的 `data-sticking` 不在这一组：那一位说的是滚动跟随底部，不是钉住。

  **`data-loading` 从此统管「异步在途」。** `approval` / `prompt-input` 的「等外部结果落定」与 `tool-call` 的「这次调用还在执行」，与 `button` / `table` 那一批的加载中是同一件事，词汇表里 `aria-busy` 早就配对到 `data-loading`。

  **`data-at-max` 统管「已经到上限」，`data-overflowing` 统管「越过了容纳上限」。** 前者与既有的 `data-at-min` 成对；后者的两处含义各自照旧——`ellipsis` 是文本超出容器正在被省略，`tags-input` 是标签数越过 `max`（刚好装满仍是 `data-at-max`）。

  **`data-split` 统管「在相邻块之间画分隔线」**：`list` 的条目之间、`card` 的段之间、`table` 的列之间。`segmented` 这个名字与同名组件 `segmented` 撞脸，`ruled` 只在表格排版里说得通，两者都让位。

  **两个覆盖槽随属性一起改名**，也请一并搜索替换：

  | 删掉的槽名                                | 改成                                    |
  | ----------------------------------------- | --------------------------------------- |
  | `--xh-text-field-control-border-at-limit` | `--xh-text-field-control-border-at-max` |
  | `--xh-text-field-input-border-at-limit`   | `--xh-text-field-input-border-at-max`   |

  全局语义令牌 `--xh-border-at-limit` 不在这次范围里，名字不变；`tags-input` 一直就是这么接的（组件槽叫 `-at-max`，兜底取 `--xh-border-at-limit`），`text-field` 这一改是与它对齐。本条不动各组件的 prop 名（`borderless` / `ruled` / `stickyHeader` / `autoSize` / `allowOverflow`），默认渲染逐像素不变。`card` 的 `segmented` 另由 prop 改名那一条改成 `split`，与它自己发的 `data-split` 对齐。

- f7495fd: **步骤条的 `StepStatus` 收成 `'completed' | 'current' | 'incomplete'`；出错 / 警示改为逐步语气 `tones`。**

  `'error'` 与 `'warning'` 原来混在状态里：一步被打回时它仍然是「当前那一步」或「走过的那一步」，状态位却被语气占掉，皮肤只好另写两套颜色。现在状态只说步序，语气另走全库同一根轴：根上的 `tone` 给整组配色，新增 `tones?: Record<number, Tone>`（以及 collection 单步的 `tone`）给某一步单独标语气，落成 `item` 的 `data-tone`，那一步的标记、标题与连接线在这一级重新从语气层取色，还没走到的那一步也以空心描边加同色数字被看见。三端同步：Vue / React 新增 `tones` prop，自定义元素新增 `tones` property；皮肤撤掉 `data-state='error' | 'warning'` 的规则与对应的 `--xh-steps-*-error / -warning` 槽，改为 `--xh-steps-indicator-*-toned` 与 `--xh-steps-title-fg-toned`；「错误状态」示例改用 `tones`。

- 3ef5a6e: **`tag-group` 的条目套成 `tag`：一枚标签就是 `tag` 的 `root`，文字是 `tag` 的 `label`，摘除钮是 `tag` 的 `close-trigger`；`item` / `item-text` / `item-delete-trigger` 不再是本组件的部件，`tag-group.css` 不再自己画标签。**

  此前 `tag-group` 自己画了一整套标签（三档尺寸、三种形态、语气、置灰、截断、摘除钮、兜底字形），与 `tag.css` 是第二份拷贝。现在：

  - **连接层**：每一枚标签在 `connectTagGroup` 里各是一份 `connectStaticTag`（受控 `open: true`、三轴与 `readOnly` 从整组传下去、`disabled` 与 `closable` 逐枚定、`translations.close` 取 `translations.deleteItem(标签文字)`）。`api.getItemProps()` 是这份实例的 `root` 叠上集合里的那几件事——`role="row"`、`data-value`、roving `tabindex`、`aria-selected` / `aria-disabled`、`data-selectable` / `data-deletable` / `data-highlighted` / `data-selected`、点选与聚焦处理器；`api.getItemTextProps()` 是它的 `label`；`api.getItemDeleteTriggerProps()` 是它的 `close-trigger` 再叠 `tabindex="-1"` 与「主键按下不夺焦」。按叉时 `tag` 只发 `onOpenChange({ open: false })`，`tag-group` 在那里把焦点交给相邻的一枚再送 `ITEM.DELETE`，与键盘 `Delete` / `Backspace` 走同一条路。
  - **选中改成布尔 `data-selected`**（词汇表里 `row` + `aria-selected` 配的就是它），`data-state` 只剩 `tag` 的 `open` 族（宿主根上恒为 `open`）；`cell` 同步带 `data-selected` / `data-highlighted` / `data-disabled`。
  - **禁用 / 只读矩阵由 `tag` 给**：整组或这一枚禁用时标签置灰、钮留位并原生 `disabled`；整组只读时钮留位、原生 `disabled`，标签本身不置灰；没开放摘除时钮连位置一起收起。
  - **三家适配器**：Vue / React 的 `XhTagGroupItem` / `XhTagGroupItemText` / `XhTagGroupItemDeleteTrigger` 名字与用法不变，渲出来的节点换成 `tag` 的 `root` / `label` / `close-trigger`；Web Components 侧作者写法不变（`data-xh-part="item" / "item-text" / "item-delete-trigger"`），这三个作者名以 `delegates` 登记为归 `tag` 的 scope 管。
  - **皮肤**：`tag-group.css` 里画标签的全部规则整段删掉（尺寸三档、形态、语气、置灰、截断、打印、摘除钮、兜底字形、聚焦环的 `solid` 上下文），只留集合层的事——`root` / `label` / `list` 怎么排、`cell` 那一格、以及叠在 `tag` 根上的可点（`cursor` 与按压回执）、锚点与悬停的中性灰轻档（实心档不进）、选中的描边与字色（实心档改用面配对的前景色描边，字不换）、只读的光标。聚焦环全归 `focus.css` 的通用环加 `tag.css` 的 `solid` 上下文规则，`tag-group.css` 不再另写。标签的样子归 `tag.css`，`--xh-tag-*` 覆盖槽在组里照样生效。
  - **新导出 `tagGroupItems(list)`**：按文档序取列表里担 `row` 角色的 `tag` 根（作者塞进格子里的独立标签没有这个角色，不算条目；嵌套的标签组互不吞并），代替原来的 `tagGroupItemQuery`。

  **破坏面：**

  - `tag-group` 的解剖少三个部件（7 → 4）：`item` / `item-text` / `item-delete-trigger` 删除。按 `[data-scope='tag-group'][data-part='item']` 选择过的皮肤、测试与作者样式要改成 `[data-scope='tag-group'][data-part='list'] > [data-scope='tag'][data-part='root']`；`item-text` 改成 `[data-scope='tag'][data-part='label']`，`item-delete-trigger` 改成 `[data-scope='tag'][data-part='close-trigger']`。
  - 选中态从 `data-state="checked" | "unchecked"` 改成布尔 `data-selected`：按 `[data-state='checked']` 写过的样式与断言要改成 `[data-selected]`。
  - `@xihan-ui/headless` 不再导出 `tagGroupItemQuery`（`core` 的 `queryItems` 按容器 scope 过滤，对上不了 `tag` 的 scope），改用 `tagGroupItems(list)`。
  - `tag-group.css` 的这些覆盖槽随之删除：`--xh-tag-group-item-icon-size` / `-px` / `-py` / `-px-deletable` / `-radius` / `-bg` / `-fg` / `-font-size` / `-font-weight` / `-border` / `-shadow` / `-border-disabled` / `-bg-disabled`、`--xh-tag-group-cell-gap`、`--xh-tag-group-item-delete-size` / `-radius` / `-fg` / `-bg-hover` / `-bg-active`；改用 `tag` 的 `--xh-tag-icon-size` / `--xh-tag-gap` / `--xh-tag-px` / `--xh-tag-py` / `--xh-tag-radius` / `--xh-tag-bg` / `--xh-tag-fg` / `--xh-tag-font-size` / `--xh-tag-font-weight` / `--xh-tag-border` / `--xh-tag-shadow` / `--xh-tag-border-disabled` / `--xh-tag-bg-disabled` / `--xh-tag-close-size` / `--xh-tag-close-radius` / `--xh-tag-close-fg` / `--xh-tag-close-bg-hover` / `--xh-tag-close-bg-active`。留下的只有集合层的三个：`--xh-tag-group-item-bg-hover` / `--xh-tag-group-item-border-selected` / `--xh-tag-group-item-fg-selected`。`cell` 那一格的间距照抄所在标签的那一档（`gap: inherit`），改 `--xh-tag-gap` 即可。
  - 标签的尺寸走 `tag` 的三档：md 从 12px 字号、2px 竖向内衬变成 `tag` 的 13px 字号、4px 竖向内衬与不低于指示符的行框（同档标签有没有关闭钮一样高）；sm / lg 同理。
  - 悬停与键盘锚点的中性灰轻档现在也落到写了语气的淡底标签上（此前被形态规则的源序盖住而不生效）；实心标签不论有无语气都不进轻档，面不换（此前没写语气的实心标签会换成灰底、字仍是实心底上的浅字，1.26:1）。
  - 选中的实心标签字不换（仍是 `tag.css` 给的面配对前景色，作者的 `--xh-tag-fg` 照旧生效），描边取字色（`currentColor`）在实心底上描出一圈（此前没写语气的那一档把字换成 `--xh-fg-brand-strong` 压在品牌底上读不出来，写了语气的那一档被形态规则盖住、选中看不出来）。`--xh-tag-group-item-border-selected` 在实心档上照样先于字色生效，`--xh-tag-group-item-fg-selected` 只落到非实心档。
  - 摘除钮的样子不变（此前已与 `tag` 的关闭钮同一副长相），只是覆盖槽换成 `--xh-tag-close-*`；标签与摘除钮的聚焦环改走 `focus.css` 的通用环加 `tag.css` 的 `solid` 上下文规则，`tag-group.css` 不再画环。
  - `tag.css` 的实心档环规则（标签根与关闭钮的 `--xh-_ring-color: currentColor`）排掉置灰档：组里置灰的标签仍是 roving 锚点、落得上焦点，它的字已换成置灰色，环退回默认那一支（此前由 `tag-group.css` 自己的规则排掉，现在归 `tag.css`）。

- 3ef5a6e: **`tags-input` 的标签预览退役成 `tag`：`item-preview` / `item-text` / `item-delete-trigger` 不再是本组件的部件，渲出来的是 `tag` 的 `root` / `label` / `close-trigger`（`data-scope="tag"`），样子归 `tag.css`。**

  标签输入里每一枚标签此前是本组件自己画的一颗胶囊（底色、圆角、字号、删除钮、悬停与按压都另写一套）——`tag` 本来就是这枚胶囊，第二份就是另起一套。现在：

  - **连接层**：每一枚标签在 `connectTagsInput` 里各是一份 `connectStaticTag`（`variant` 按控件的面派：`subtle` 控件里是描边标签，其余含缺省是淡底标签；`tone` / `size` / `disabled` / `readOnly` 随控件；`closable: true`；`translations.close` 取 `translations.deleteItem(标签值)`）。预览就是这份实例的 `getRootProps()`，`open` 只看这一枚是不是正被就地编辑：编辑时 `tag` 按 `open=false` 给 `hidden` 与 `data-state="closed"`，与 `item-input` 的 `hidden` 互斥。文字是 `getLabelProps()`，删除钮是 `getCloseTriggerProps()` 再合上 `tabindex="-1"` 与「按下不夺焦」——按它时 `tag` 只发 `onOpenChange({ open: false })`，`tags-input` 在那里送 `TAG.DELETE` 并把焦点交回输入框（仅当焦点当下正落在这一枚里）。
  - **状态标记留在 `item` 上**：`data-value` / `data-highlighted` / `data-editing` / `data-disabled` / `data-readonly` 仍打在本组件的 `item` 包裹层上，`tag` 的 `root` 只带 `tag` 自己的属性（三轴、`data-state`、`data-disabled`、`hidden`）。光标走到标签上的反白由 `[data-scope='tags-input'][data-part='item'][data-highlighted] > [data-scope='tag'][data-part='root']` 这条跨 scope 规则画在 `tag` 的 `root` 上，覆盖槽仍是 `--xh-tags-input-item-bg-highlight` / `-fg-highlight`。
  - **禁用 / 只读矩阵由 `tag` 给**：禁用时钮留在原地、原生 `disabled` 并带 `data-disabled`，整枚标签置灰；只读时钮同样留位、原生 `disabled`，标签本身不置灰。
  - **可及名**：仍走 `translations.deleteItem`（缺省 `Delete <标签值>`），经 `tag` 的 `translations.close` 落到那颗钮上。
  - **三家适配器**：Vue / React 的 `XhTagsInputItemPreview` / `XhTagsInputItemText` / `XhTagsInputItemDeleteTrigger` 名字与用法不变，渲出来的节点换成 `tag` 的三个部件；Web Components 侧作者写法不变（`data-xh-part="item-preview"` / `"item-text"` / `"item-delete-trigger"`），三个作者名以 `delegates` 登记为归 `tag` 的 scope 管。
  - **皮肤**：`tags-input.css` 里画胶囊的规则整段删掉（`item` 的底色 / 圆角 / 字号 / 反白 / 置灰 / 编辑态透底，`item-preview` 的内衬，`item-text` 的截断，`item-delete-trigger` 的尺寸 / 圆角 / 悬停 / 按压 / 聚焦环 / 禁用色 / 兜底字形）；`item` 只剩「在行里怎么占位」（不缩、不超过一行）。标签吃 `tag.css`：三档高 22 / 26 / 30 装进控件的 28 / 32 / 40 里，框仍是一行控件高；就地编辑框的行框、内衬与字号照 `tag` 那一档写，换进换出时与标签一样高、行不跳。

  **破坏面：**

  - `tags-input` 的解剖少三个部件（12 → 9）：`item-preview` / `item-text` / `item-delete-trigger` 删除。按 `[data-scope='tags-input'][data-part='item-preview' | 'item-text' | 'item-delete-trigger']` 选择过的皮肤、测试与作者样式要改成 `[data-scope='tag'][data-part='root' | 'label' | 'close-trigger']`（要限定在 `tags-input` 里就前缀 `[data-scope='tags-input'][data-part='item']`）。
  - `tags-input.css` 的这些覆盖槽随之删除：`--xh-tags-input-item-bg` / `-fg` / `-gap`，`--xh-tags-input-delete-size` / `-radius` / `-bg` / `-fg` / `-font-size` / `-fg-highlight` / `-bg-hover` / `-fg-hover` / `-bg-active`，改用 `tag` 的 `--xh-tag-bg` / `--xh-tag-fg` / `--xh-tag-gap` / `--xh-tag-close-size` / `--xh-tag-close-radius` / `--xh-tag-close-fg` / `--xh-tag-close-bg-hover` / `--xh-tag-close-bg-active`（写在 `tags-input` 的根上即对整框的标签生效）。`--xh-tags-input-item-radius` / `-py` / `-px` / `-font-size` 只剩就地编辑框在用，`-radius` 的缺省从 `--xh-shape-pill` 改成 `--xh-shape-control`（与 `tag` 同）。
  - 标签的高从随字号算的一档变成 `tag` 的三档 22 / 26 / 30，圆角从胶囊圆改成 `--xh-shape-control`，字重取 `tag` 的 `--xh-font-weight-medium`；反白档描边收成透明。
  - 悬停 / 按压底色从 `--xh-bg-subtle-hover` / `-active` 换成由当前前景色兑出的 `color-mix`；缺省字色从 `--xh-fg-muted` 换成标签自己的文字色。
  - 聚焦环不再由 `tags-input.css` 画，走 `focus.css` 的通用环；反白标签里的叉取 `currentColor`。
  - 只读时删除钮从「原生 `disabled`（由整组只读推得）」保持原生 `disabled` 不变，但现在是 `tag` 的 `readOnly` 给的：钮带 `data-disabled`，标签的 `root` 不带。

- 148f500: TextField textarea 的 `autoSize` 现在完整跟随运行期值与配置：程序化写值、`minRows` / `maxRows`
  变化都会重新测量，切为 `false`、改回 input、节点换代或组件卸载时会归还 helper 首次启用前的
  `block-size` 与 `overflow-y` 内联声明，包括各自的 `!important` priority。作者原本没有声明的项
  才会被移除，不再把作者样式一并清空。

  测量与样式读取严格使用 textarea 所属 Document 的 Window，三端适配器共用同一 helper。
  `minRows` 与 `maxRows` 作为原生 rows 同义的行数边界，给值时必须是大于等于 1 的有限整数，
  且 `minRows` 不得大于 `maxRows`；无效配置现在明确抛错并撤销旧量高结果，不再静默沿用旧配置。
  这项约束收紧了已公开的 `TextFieldAutoSize` 数值语义，因此 Headless 按 major 记录。

- 9ec6c65: TextField textarea 的 `autoSize` 现在用所属 Document 内短暂挂载的 textarea 镜像测量内容与单行高度。
  `line-height: normal` 不再退回 `font-size * 1.2` 或固定 `20px`；`minRows` / `maxRows` 会按浏览器
  实际行盒换算。

  量高同时区分 `content-box` 与 `border-box`：内容的 padding-box、块轴内距和边框先换到同一种
  声明尺寸口径再夹取，避免 content-box 重复计入内距、遗漏边框或在 maxRows 处错误开启滚动。
  现有 helper 管理的是纵向滚动，因此当前只接受 `writing-mode: horizontal-tb`；其他书写模式会明确失败
  并归还 autoSize 接管前的内联声明，不再产生轴向错误的高度。

  对已公开量高函数的书写模式约束改为显式拒绝，因此 Headless 按 major 记录。
  Vue 输入部件也改在挂载或更新完成后量高，不会再从尚未接入 Document 的模板 ref 回调读取排版。

- fb01380: Toast 新增必需的 `content` 文本列与可选 `description`，并将默认卡片改为中性浮层；语气只落到标题和状态图标。

  全局服务默认落在底部，最多显示 3 条、间距 12px；默认停留与退场窗口分别改为 4000ms 和 300ms，关闭入口默认可用，全局服务在页面转入后台时自动暂停计时。

  移除中部三种落位，只保留顶部与底部的六种边缘落位。

- a16f7f2: **轻提示与通知的 `type` 改名 `tone`，取值收成全库语气轴的 `info | success | warning | danger`；加载中从语气里拆出来，独立成 `loading?: boolean`。**

  原来的 `type` 一位说了两件事：既是配色语气，又用 `'loading'` 表达"事情还没完"，于是 `'error'` 得先翻译成语气层的 `danger`，`'loading'` 又得偷偷派生成中性色。现在语气与加载态各占一位：`tone` 直接落到 `data-tone`，决定配色、行首字形与实时区级别（`danger` 走 alert + assertive）；`loading` 落到 `data-loading`，字形换成转圈且不自动消失，配色照语气走，完事后写 `{ loading: false, tone: 'success' }` 收尾。皮肤不再读 `data-severity`。

  三端与服务同步：Vue / React 的 `type` prop、自定义元素的 `type` attribute 改为 `tone` + `loading`；`ToastType` / `NotificationType` 改名 `ToastTone` / `NotificationTone`；轻提示与通知服务的 `error()` 糖改名 `danger()`，`loading()` 糖改为打开 `loading` 位，`promise()` 落定后以 `{ loading: false, tone }` 改写；`@xihan-ui/sound` 的 `withToastSound` 端口同步改成 `danger`，`sounds` 覆盖表的键从 `error` 改为 `danger`（缺省仍发主题里那把 `error` 声）。

- f0a2e34: **读屏文案与排布方向收成单一形状：不再收字符串文案，不再收 `direction` 别名。**

  四处形状此前是为了不推翻既有调用方而放宽的：两处文案收「字符串或函数」的并集，两处排布方向收 `orientation` 与 `direction` 两个同义入参。并集与别名都已收回，只留一种写法。

  ### 删掉的名字

  在自己的代码库里全文搜索以下字符串，命中处按下面的对照改写：

  | 删掉的名字       | 出处                                      |
  | ---------------- | ----------------------------------------- |
  | `FlexDirection`  | `@xihan-ui/headless` 的导出类型           |
  | `direction`      | `flex` 组件的 prop / `<xh-flex>` 的特性   |
  | `direction`      | `space` 组件的 prop / `<xh-space>` 的特性 |
  | `data-direction` | `flex` 根部件发出的属性                   |

  `DiffViewTranslations.expandGap` 与 `MessageFeedTranslations.item` 名字仍在，但只收函数。

  ### 文案：字符串改成函数

  `DiffViewTranslations.expandGap` 由 `string | ((count: number) => string)` 收成 `(count: number) => string`。

  ```ts
  // 旧
  translations: {
    expandGap: "展开";
  }
  // 新：入参是这一格折起来的行数
  translations: {
    expandGap: (count) => `展开折起的 ${count} 行`;
  }
  ```

  `MessageFeedTranslations.item` 由 `string | ((position, size, role?) => string)` 收成 `(position: number, size: number, role?: MessageFeedItemRole) => string`。

  ```ts
  // 旧
  translations: {
    item: "消息";
  }
  // 新：入参是第几条、共几条、谁说的；size 为 -1 表示宿主没声明总数
  translations: {
    item: (position, size, role) => `第 ${position}/${size} 条，${role}`;
  }
  ```

  不想插值的，把原来那句字符串包成常量函数即可：`item: () => '消息'`。

  ### 排布方向：direction 改成 orientation

  `flex` 与 `space` 的 `direction` 入参删除，方向只由 `orientation` 一个入口给；`flex` 根部件不再另发 `data-direction`，方向只由 `data-orientation` 表出。

  ```html
  <!-- 旧 -->
  <xh-flex direction="column">
    <xh-space direction="vertical">
      <!-- 新 -->
      <xh-flex orientation="vertical">
        <xh-space orientation="vertical"></xh-space></xh-flex></xh-space
  ></xh-flex>
  ```

  `flex` 的取值一并换词：`row` → `horizontal`、`column` → `vertical`，与全库其余组件的排布轴说同一句话。写在自己样式表里的 `[data-direction='column']` 一类选择器改成 `[data-orientation='vertical']`。

- 61773be: 完成 TreeSelect 懒分支反馈与自动空态合同：公开 loading/error/retry/loaded-empty 结构和请求事件，收起、重试、节点移除或换代时严格作废旧请求，并为 collection 与手写树自动渲染空态和首次加载态。
- dc64383: **补间不再自带一套缓动曲线，改从共用的那张表取。** `tween.ts` 从前写死四条曲线（`ease-in` 是 `t³`、`ease-out` 是 `1-(1-t)³`），与 `easing.ts` 里同名的那几条**不是同一条曲线**——同一个动作用 CSS 声明和用 JS 逐帧算，走出来的路径不一样。现在补间经 `resolveEasing` 取曲线，JS 侧只剩 `easing.ts` 一张表，而它逐值对着设计令牌，由 `check-motion-source` 对账。

  **删掉的公开面（`@xihan-ui/motion`）**：

  | 删掉                  | 改用                                                  |
  | --------------------- | ----------------------------------------------------- |
  | `TweenEasing` 类型    | `EasingName`（曲线名）或 `EasingFunction`（自带函数） |
  | `tweenEasings` 曲线表 | `easing` 曲线串表 + `resolveEasing`                   |
  | `resolveTweenEasing`  | `resolveEasing`                                       |

  `TweenSpec.easing` 现在收三种写法：曲线名、`cubic-bezier(...)` / `linear` 串，或函数本身。`@xihan-ui/headless` 随之不再转出 `TweenEasing`，改转 `EasingName`。

  **破坏性：`number-animation` 的 `easing` 换了取值域。** 从前的四档 `linear` / `ease-in` / `ease-out` / `ease-in-out` 里，只有 `linear` 还认；另外三个不再是已知曲线名，会退回线性。逐条改成曲线表里的名字：

  | 从前          | 改成        |
  | ------------- | ----------- |
  | `ease-in`     | `easeIn`    |
  | `ease-out`    | `easeOut`   |
  | `ease-in-out` | `easeInOut` |

  同时可选的还有 `standard` / `emphasized` / `decelerate` / `accelerate` / `outStrong`，以及直接写一条 `cubic-bezier(...)` 串。曲线换过之后数字滚动的路径与同名 CSS 声明一致。

  **对账面加一条。** `check-motion-source` 从四对缓动常量扩到五对，把 `ease.in-out` ↔ `easing.easeInOut` 也纳入逐字比对——令牌那条 `$description` 早就写着两者同值，此前没人拦。

- 33c6805: **形态轴收敛为一套词。**

  **字段类默认落 `outline`。** text-field 的 `variant` 未提供时由 connect 落成 `data-variant="outline"`
  （root 与 control 两处一致；此前不发属性，由皮肤基础规则按缺省档绘制）。Field Chrome 家族的基础规则已是
  描边式（canvas 底 + `--xh-border-control` 描边 + 无影），显式落值后皮肤不再依赖缺省档，外观不变；
  自定义皮肤若以"无 `data-variant`"判定默认态需改为读取 `outline`。

  **number-field 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，
  皮肤基础规则按缺省档绘制）。默认外观从「透明描边 + raised 落影」改为「`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边」；皮肤未改，outline 档仍保留 raised 落影，与 Field Chrome 家族的无影对齐留给
  后续配方矩阵。自定义皮肤若以「无 `data-variant`」判定默认态需改为读取 `outline`。

  **color-field 默认落 `outline`。** `variant` 未提供时 root 与 control 都落 `data-variant="outline"`（此前
  不发属性，由 Field Chrome 家族基础规则按缺省档绘制）。家族基础规则与 outline 逐值相同，外观不变；
  自定义皮肤若以「无 `data-variant`」判定默认态需改为读取 `outline`。

  **password-input 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，
  由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影两处都保留），外观不变；自定义皮肤若以「无 `data-variant`」
  判定默认态需改为读取 `outline`。

  **pin-input 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态
  需改为读取 `outline`。

  **date-field 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。基础规则的常态描边是透明、悬停才浮出 `--xh-border-default`；outline 档把常态
  描边换成 `--xh-border-control`、悬停换成 `--xh-border-control-hover`，底色仍是 `--xh-bg-canvas`，raised
  落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以「无 `data-variant`」
  判定默认态需改为读取 `outline`。

  **time-field 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。基础规则的常态描边是透明、悬停才浮出 `--xh-border-default`；outline 档把常态
  描边换成 `--xh-border-control`、悬停换成 `--xh-border-control-hover`、悬停底换成 `--xh-bg-subtle`，
  底色仍是 `--xh-bg-canvas`，raised 落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；
  自定义皮肤若以「无 `data-variant`」判定默认态需改为读取 `outline`。

  **editable 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。editable 的基础规则本就是 `--xh-bg-canvas` 底 + `--xh-border-control` 描边 +
  raised 落影，与 outline 档逐值相同，默认外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需改为
  读取 `outline`。

  **tags-input 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 + `--xh-border-control`
  描边，raised 落影保留），外观不变；内嵌标签仍按 `tagVariantForControl(outline)` 落 subtle，与此前一致。
  自定义皮肤若以「无 `data-variant`」判定默认态需改为读取 `outline`。

  **prompt-input 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按 M1 柔和实体面绘制）。默认外观从「`--xh-material-soft-bg` 底 + `--xh-material-soft-border`
  描边 + 顶光与背景模糊」改为「`--xh-bg-canvas` 底 + `--xh-border-control` 描边，关掉顶光与背景模糊」，
  `--xh-material-soft-shadow` 落影保留；皮肤未改，去掉 soft 材质本身留给后续配方矩阵。自定义皮肤若以
  「无 `data-variant`」判定默认态需改为读取 `outline`。

  **select 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。默认外观从「`--xh-bg-canvas` 底 + 透明描边 + raised 落影」改为
  「`--xh-bg-canvas` 底 + `--xh-border-control` 描边 + 无影」；皮肤未改，由既有 outline 规则承担。内嵌标签
  仍按 `tagVariantForControl(outline)` 落 subtle，与此前一致。自定义皮肤若以「无 `data-variant`」判定默认态
  需改为读取 `outline`。

  **combobox 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **cascader 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **tree-select 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **mention 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **date-picker 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前
  不发属性，由皮肤基础规则按缺省档绘制）。基础规则的输入行常态描边是透明；outline 档把常态描边换成
  `--xh-border-control`、悬停换成 `--xh-border-control-hover`，底色仍是 `--xh-bg-canvas`，raised 落影保留。
  默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **date-range-picker 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前
  不发属性，由皮肤基础规则按缺省档绘制）。基础规则的输入行常态描边是透明；outline 档把常态描边换成
  `--xh-border-control`、悬停换成 `--xh-border-control-hover`、悬停底换成 `--xh-bg-subtle`，底色仍是
  `--xh-bg-canvas`，raised 落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以
  「无 `data-variant`」判定默认态需改为读取 `outline`。

  **time-picker 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前
  不发属性，由皮肤基础规则按缺省档绘制）。基础规则的输入行常态描边是透明；outline 档把常态描边换成
  `--xh-border-control`、悬停换成 `--xh-border-control-hover`、悬停底换成 `--xh-bg-subtle`，底色仍是
  `--xh-bg-canvas`，raised 落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以
  「无 `data-variant`」判定默认态需改为读取 `outline`。

  **time-range-picker 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`
  （此前不发属性，由皮肤基础规则按缺省档绘制）。基础规则的输入行常态描边是透明；outline 档把常态描边换成
  `--xh-border-control`、悬停换成 `--xh-border-control-hover`、悬停底换成 `--xh-bg-subtle`，底色仍是
  `--xh-bg-canvas`，raised 落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以
  「无 `data-variant`」判定默认态需改为读取 `outline`。

  **input-group 改用 `outline` / `subtle` / `ghost`。** `primary` → `outline`、`secondary` → `subtle`，新增
  `ghost`（静息不画底、描边与落影，悬停与聚焦沿用现有规则浮出）；`variant` 未提供时 root 落
  `data-variant="outline"`（此前不发属性，皮肤基础规则按缺省档绘制，与 outline 逐值相同，外观不变）。
  `InputGroupVariant` 类型删除，改用 `ControlVariant`，与组内字段同一套词。皮肤只把 `secondary` 选择器映射到
  `subtle`，outline 基础规则仍是 `--xh-border-subtle` 假边 + raised 落影，回归 `--xh-border-control` 留给后续
  Field Chrome 配方矩阵。

  **card 改用 `outline` / `subtle` / `ghost`。** `default` → `outline`、`secondary` → `subtle`、`tertiary` → `ghost`、
  `transparent` → `ghost`；`variant` 未提供时 root 落 `data-variant="outline"`（此前落 `default`，皮肤基础规则即
  该档，默认外观不变）。`CardVariant` 类型删除，三端改用 `ControlVariant`。皮肤只把 `secondary` / `transparent`
  选择器映射到 `subtle` / `ghost`，规则体不动；`tertiary` 的 `--xh-bg-subtle-hover` 底色档退役，原 tertiary 作者
  迁到 `ghost` 后卡面不再画底与影。本节覆盖未发布 changeset `card-semantic-surfaces.md` 里的四值旧词。

  **tree 改用 `outline` / `subtle` / `ghost`。** `surface` → `outline`、`plain` → `ghost`；`variant` 未提供时 root 落
  `data-variant="outline"`（此前落 `surface`，皮肤基础规则即该档，默认外观不变）。`TreeVariant` 类型删除，三端改用
  `ControlVariant`。皮肤只把 `plain` 选择器映射到 `ghost`，规则体不动；`subtle` 为新增最小规则（描边透明 +
  `--xh-bg-subtle` 底），此前没有对应外观。

  **json-viewer 改用 `outline` / `subtle` / `ghost`。** `surface` → `outline`、`plain` → `ghost`；`variant` 未提供时 root 落
  `data-variant="outline"`（此前落 `surface`，皮肤基础规则即该档，默认外观不变）。`JsonViewerVariant` 类型删除，三端改用
  `ControlVariant`。皮肤只把 `plain` 选择器映射到 `ghost`，规则体不动；`subtle` 为新增最小规则（描边透明 +
  `--xh-bg-subtle` 底），此前没有对应外观。

  **toolbar 改用 `outline` / `subtle` / `ghost`。** `plain` → `ghost`、`surface` → `outline`；`variant` 未提供时 root 落
  `data-variant="ghost"`（此前不发属性，皮肤基础规则即该档，默认外观不变）。`ToolbarVariant` 类型删除，三端改用
  `ControlVariant`。皮肤只把 `plain` / `surface` 选择器映射到 `ghost` / `outline`，规则体不动：outline 本阶段仍是
  `--xh-bg-surface` 底 + raised 落影、无描边，补 `--xh-border-default` 留给后续配方矩阵；`subtle` 为新增最小规则
  （带内距 + `--xh-bg-subtle` 底，无描边无影），此前没有对应外观。

  **accordion 改用 `outline` / `subtle` / `ghost`。** `plain` → `ghost`、`surface` → `outline`、`bordered` → `outline`；
  `variant` 未提供时 root 落 `data-variant="ghost"`（此前不发属性，皮肤基础规则即该档，默认外观不变）。
  `AccordionVariant` 类型删除，三端改用 `ControlVariant`。皮肤把 `surface` 选择器映射到 `outline`，规则体不动；
  `bordered` 的逐条外框形态退役（其 `gap` 与条目 `border` / `border-radius` 规则删除，公开覆盖槽
  `--xh-accordion-item-gap` 随之退役），原 bordered 作者迁到 `outline` 后得到单一连续表面；`subtle` 为新增最小规则
  （同 outline 的连续表面，底换成 `--xh-bg-subtle`），此前没有对应外观。

  **list 的 `bordered` 并入形态轴。** `bordered` → `variant="outline"`；新增 `variant` 轴，取值 `outline` / `subtle` /
  `ghost`，未提供时 root 落 `data-variant="ghost"`（此前不发属性，皮肤基础规则即该档，默认外观不变）。DOM 属性
  `data-bordered` 不再由 list 发出；三端的 `bordered` prop / attribute 删除。皮肤把 `[data-bordered]` 选择器映射到
  `[data-variant='outline']`，规则体不动；`subtle` 为新增最小规则（不画描边，surface 圆角 + `--xh-bg-subtle` 底），
  此前没有对应外观。示例 `list/03-bordered-hoverable` 改名 `list/03-outline-hoverable`。

  **descriptions 的 `bordered` 并入形态轴。** `bordered` → `variant="outline"`；新增 `variant` 轴，取值 `outline` /
  `subtle` / `ghost`，未提供时 root 落 `data-variant="ghost"`（此前不发属性，皮肤基础规则即该档，默认外观不变）。DOM
  属性 `data-bordered` 不再由 descriptions 发出；三端的 `bordered` prop / attribute 删除。皮肤把 `[data-bordered]`
  选择器（含逐档网格线共 17 处）映射到 `[data-variant='outline']`，规则体不动；`subtle` 为新增最小规则（不画描边也不补
  网格线，surface 圆角 + `--xh-bg-subtle` 底），此前没有对应外观。示例 `descriptions/04-bordered` 改名
  `descriptions/04-outline`。

  **table 的 `borderless` 并入形态轴。** `borderless` → `variant="ghost"`；新增 `variant` 轴，取值 `outline` /
  `subtle` / `ghost`，未提供时 root 落 `data-variant="outline"`（此前由 `borderless` 取反发 `data-bordered`，皮肤
  外框规则即该档，默认外观不变）。DOM 属性 `data-bordered` 不再由 table 发出；三端的 `borderless` prop /
  attribute 删除。皮肤把 `[data-bordered]` 选择器映射到 `[data-variant='outline']`，规则体不动；`subtle` 为新增
  最小规则（不画描边，surface 圆角 + `--xh-bg-subtle` 底），此前没有对应外观。

  **page-header 改用 `outline` / `subtle` / `ghost`，`bordered` 改名 `split`。** `plain` → `ghost`、`surface` →
  `outline`、`raised` → `outline`；`variant` 未提供时 root 落 `data-variant="ghost"`（此前不发属性，皮肤基础规则
  即该档，默认外观不变）。`PageHeaderVariant` 类型删除，三端改用 `ControlVariant`。`bordered` 改名 `split`：
  它画的是页头与下方内容之间的分隔线而非有框/无框，DOM 属性 `data-bordered` 改 `data-split`，且只在 `ghost` 上
  画；有面的两档由描边承担边界。皮肤把 `surface` 映射到 `outline` 并合并原 `raised` 的整圈描边，outline 因此恒带
  `--xh-border-subtle` 描边（原 surface 不写 bordered 时无描边）；`raised` 的抬起投影退役，公开覆盖槽
  `--xh-page-header-shadow` 随之删除；`subtle` 为新增最小规则（描边透明 + `--xh-bg-subtle` 底 + 无影），此前没有
  对应外观。示例 `page-header/02-bordered-footer` 改名 `page-header/02-split-footer`。

  **layout 的 `bordered` 改名 `split`。** 它画的是头部、侧栏、脚部与内容之间的分隔线而非有框/无框（layout 根本身
  无壳），与 `data-split` 既有语义一致，因此不加 `variant` 轴；三端的 `bordered` prop / attribute 改名 `split`，DOM
  属性 `data-bordered` 改 `data-split`，皮肤只把 `[data-bordered]` 选择器映射到 `[data-split]`，规则体不动，外观不变。
  至此库内不再有任何组件发出 `data-bordered`，该属性名进入退役清单。

  **tabs 默认变体改为 `line`。** `variant` 未提供时 root 落 `data-variant="line"`（此前不发属性，皮肤基础规则按
  segment 绘制）。默认外观从「浅色标签带 + 浮起选中面」改为「透明标签带 + 底部指示条 + 品牌字色」；原默认外观写
  `variant="segment"` 取得。皮肤基础规则改为 line 取值（Web Components 升级前无 `data-variant` 的一帧与默认一致），
  `segment` 与 `card` 块补齐原来靠基础规则继承的私有槽（触发器描边、选中描边、选中字色），显式写这两档的外观逐值不变。
  指示条不再对「无 `data-variant`」的根隐藏，只对 `segment` / `card` 隐藏。示例 `tabs/03-variant` 改为展示 segment。

  **text-field 清空钮改走 field-inset ghost 档，标签字号不随档。** connect 在 clear-trigger 上补投影
  `data-xh-action-variant="ghost"`；皮肤删除自写的 `--xh-action-bg-rest/-hover/-pressed` 取值（原悬停
  `--xh-bg-subtle-hover`、按下 `--xh-bg-subtle-active` 属淡底承载阶梯），改由家族 ghost 档给：字段底是 canvas，
  清空钮悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）；使用者槽 `--xh-text-field-action-bg`
  /`-bg-hover`/`-bg-active` 保留为覆盖入口，缺省指向家族档值。label 的私有 `--xh-_text-field-label-font-size` 删除，
  `--xh-text-field-label-font-size` 缺省改为 `--xh-text-label-size`：sm 档标签由 13px 升为 14px、lg 档由 16px 降为
  14px，md 不变。control 上补映射 `--xh-field-glyph-size`，`--xh-text-field-icon-size` 使用者槽在视觉盒内重新生效
  （此前被家族 chrome 的 `--xh-icon-size` 覆盖）；清空钮内字形改按 field-inset 档取 `--xh-_action-profile-glyph-size`。

  **color-field 清空钮改走 field-inset ghost 档，标签字号不随档。** connect 在 clear-trigger 上补投影
  `data-xh-action-variant="ghost"`；皮肤不再自写 200/300 的淡底阶梯，清空钮悬停 `--xh-bg-subtle`（100）、按下
  `--xh-bg-subtle-hover`（200），使用者槽 `--xh-color-field-action-bg`/`-bg-hover`/`-bg-active` 保留为覆盖入口。
  label 的私有 `--xh-_color-field-label-font-size` 删除，`--xh-color-field-label-font-size` 缺省改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。control 补映射 `--xh-field-glyph-size`，
  `--xh-color-field-icon-size` 在视觉盒内重新生效；清空钮内字形按 field-inset 档取 `--xh-_action-profile-glyph-size`。

  **number-field 接入 Field Chrome 与 Action Control，默认去 raised 落影，加减钮改为 field-inset 正方盒。**
  connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省
  `outline`），input 上投影 `data-xh-field-input` / `data-xh-field-layout="single-line"` / `data-readonly`，
  prefix / suffix 投影 `data-xh-field-affix`，increment / decrement 投影 `data-xh-action-control` +
  `field-inset` + `ghost` + `always` + size。皮肤删除 control 自画盒与五态、input / affix 自写重置、三档
  variant 块与 `--xh-_number-field-*` 形态私有槽，改为向家族桥接槽映射。默认外观变化：outline 档不再带
  `--xh-elevation-raised` 落影（字段家族不消费 raised）；focus 与 invalid 时底色保持 canvas（原聚焦换
  `--xh-bg-subtle` 底）；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；加减钮由「占满控件高度、
  圆角 0、悬停透明、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 / lg 36px，
  compact 依令牌）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，
  粗指针下不再放大真实按钮盒与控件最小高度，改由家族伪元素外扩 44px 命中区，control 不再 `overflow: hidden`；
  输入与动作组之间的半高分隔线改画在减钮的 `background-image` 上（`::after` 让给粗指针热区），RTL 由
  `[dir='rtl']` 换边，forced-colors 用 `ButtonText` 重画。label 的 `--xh-number-field-label-font-size` 缺省改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。公开覆盖槽退役：`--xh-number-field-touch-target-size`
  （家族热区不读组件槽）、`--xh-number-field-control-bg-focus`、`--xh-number-field-control-bg-invalid`（家族聚焦与
  无效态不换底）；新增 `--xh-number-field-control-fg`、`--xh-number-field-trigger-radius`；
  `--xh-number-field-trigger-bg-active` 改指向家族按压桥接槽，`--xh-number-field-trigger-divider-h` 改按钮高的
  百分比解析（缺省仍 50%）。

  **password-input 接入 Field Chrome 与 Action Control，默认去 raised 落影，无 control 结构不再画盒。**
  connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省
  `outline`），input 上投影 `data-xh-field-input` / `data-xh-field-layout="single-line"` / `data-readonly`，
  visibility-trigger 投影 `data-xh-action-control` + `field-inset` + `ghost` + `always` + size。皮肤删除 control
  自画盒与五态、独立 input 自画盒与五态、四条 autofill、三档 variant 块、tone 语气块与 `--xh-_password-input-*`
  形态私有槽，改为向家族桥接槽映射。默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`（subtle / ghost 的语气淡底改由家族 `--xh-_tone-subtle` 链给）；不写
  `control` 时输入框与按钮是独立元素，不再绘制描边、底与落影的外壳；自动填充由家族用 `--xh-bg-canvas` 实体底
  与 `--xh-fg-default` 前景重绘，不再按形态 / 只读 / 禁用派生；切换钮由「`--xh-control-action-size` 方盒、control
  圆角、悬停 `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 /
  md 32 / lg 36px，compact 依令牌）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+
  0.97 按压，粗指针命中区由家族伪元素外扩 44px；切换钮占 Tab 位，control 内仍保留自己的焦点环以区分两个停靠点。
  输入与切换钮之间的半高分隔线改画在切换钮的 `background-image` 上（`::after` 让给粗指针热区），贴在靠输入的
  那一侧、长度按钮高的 50% 解析，RTL 由 `[dir='rtl']` 换边，forced-colors 用 `CanvasText` / `GrayText` 重画。
  label 的 `--xh-password-input-label-font-size` 缺省改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。
  公开覆盖槽退役（独立 input 不再画盒）：`--xh-password-input-input-bg`、`-input-bg-disabled`、`-input-bg-hover`、
  `-input-bg-readonly`、`-input-border`、`-input-border-focus`、`-input-border-hover`、`-input-border-invalid`、
  `-input-h`、`-input-min-w`、`-input-px`、`-input-radius`、`-input-shadow`；新增 `--xh-password-input-control-fg`。

  **pin-input 每格接入 Field Chrome，默认去 raised 落影，焦点边不随 tone。** connect 在每一格 input 上投影
  `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；格子自身就是视觉盒，
  不投影 `data-xh-field-input`（否则家族会重置格子的边框）。皮肤删除格子自画的描边、底、圆角、落影、悬停与
  invalid / readonly / disabled 面、三档 variant 块与 `--xh-_pin-input-box-*` 形态私有槽，改为向家族桥接槽映射
  （`--xh-pin-input-box-*` 使用者槽全部保留）；自动填充仍由皮肤自写（家族规则命不中），但不再叠加落影。默认
  外观变化：outline 档格子不再带 `--xh-elevation-raised` 落影；当前格与聚焦格的描边一律
  `--xh-border-control-focus`，不再随 `tone`（subtle / ghost 的语气淡底改由家族 `--xh-_tone-subtle` 链给）；
  填满态品牌描边不变。label 的 `--xh-pin-input-label-font-size` 缺省改为 `--xh-text-label-size`（sm 13px → 14px、
  lg 16px → 14px）。

  **date-field 接入 Field Chrome 与 Action Control，默认去 raised 落影，清空钮改走 field-inset ghost 档，段位前景改
  淡底前景。** connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、
  缺省 `outline`）；段位是 div 而非原生输入，不投影 `data-xh-field-input`；clear-trigger 投影 `data-xh-action-control` +
  `field-inset` + `ghost` + `has-value` + size 与 `data-xh-action-has-value`。皮肤删除 control 自画盒与悬停 / 聚焦 /
  invalid / readonly / disabled 五态、三档 variant 块与 `--xh-_date-field-control-*` 形态私有槽，改为向家族桥接槽映射
  （`--xh-date-field-control-*` 使用者槽全部保留，`--xh-date-field-control-shadow` 缺省改为 `none`）。默认外观变化：
  outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`（subtle / ghost
  的语气淡底改由家族 `--xh-_tone-subtle` 链给）；disabled 描边由家族落 `--xh-border-default`；盒上的指针改为
  `default`（段位靠键盘编辑，不是文本光标）。清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停
  `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 /
  lg 36px，compact 依令牌）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，
  粗指针命中区由家族伪元素外扩 44px；使用者槽 `--xh-date-field-action-bg`/`-bg-hover`/`-bg-active`/`-action-radius`
  保留为覆盖入口，`--xh-date-field-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。当前段反白的
  前景由 `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`（淡底前景一律 on-brand-subtle）。label 的私有
  `--xh-_date-field-label-font-size` 删除，`--xh-date-field-label-font-size` 缺省改为 `--xh-text-label-size`
  （sm 13px → 14px、lg 16px → 14px）。

  **time-field 接入 Field Chrome 与 Action Control，默认去 raised 落影，清空钮改走 field-inset ghost 档，段位前景改
  淡底前景。** connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、
  缺省 `outline`）；段位是 div 而非原生输入，不投影 `data-xh-field-input`；clear-trigger 投影 `data-xh-action-control` +
  `field-inset` + `ghost` + `has-value` + size 与 `data-xh-action-has-value`。皮肤删除 control 自画盒与悬停 / 聚焦 /
  invalid / readonly / disabled 五态、三档 variant 块与 `--xh-_time-field-control-*` 形态私有槽，改为向家族桥接槽映射
  （`--xh-time-field-control-*` 使用者槽全部保留，`--xh-time-field-control-shadow` 缺省改为 `none`）。默认外观变化：
  outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`（subtle / ghost
  的语气淡底改由家族 `--xh-_tone-subtle` 链给）；disabled 描边由家族落 `--xh-border-default`；盒上的指针改为
  `default`。段位悬停底由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载阶梯）；当前段反白的前景由
  `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`。清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停
  `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 /
  lg 36px，compact 依令牌）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，
  粗指针命中区由家族伪元素外扩 44px；使用者槽 `--xh-time-field-action-bg`/`-bg-hover`/`-bg-active`/`-action-radius`
  保留为覆盖入口，`--xh-time-field-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。label 的私有
  `--xh-_time-field-label-font-size` 删除，`--xh-time-field-label-font-size` 缺省改为 `--xh-text-label-size`
  （sm 13px → 14px、lg 16px → 14px）。

  **editable 接入 Field Chrome 与 Action Control，默认去 raised 落影，三颗动作钮改为 field-inset 正方盒。** connect
  在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）与
  `data-readonly`，input 上投影 `data-xh-field-input` / `data-xh-field-layout="single-line"` / `data-readonly`，
  edit / submit / cancel 三颗钮投影 `data-xh-action-control` + `field-inset` + `ghost` + `always` + size。皮肤删除
  control 自画盒与悬停 / 聚焦 / invalid / readonly / disabled 五态、input 自写重置 / 五态 / 两条 autofill、三档
  variant 块与 `--xh-_editable-control-*` 形态私有槽，改为向家族桥接槽映射。默认外观变化：outline 档不再带
  `--xh-elevation-raised` 落影；聚焦与 invalid 不再换底（此前聚焦底 `--xh-bg-subtle`）；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`；disabled 描边由 `--xh-border-subtle` 改为家族的 `--xh-border-default`；
  control 不再 `overflow: hidden`（家族粗指针热区伪元素会被它裁掉）。三颗钮由「占满控件高度、圆角 0、悬停透明、
  按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 / lg 36px，compact 依令牌）、inset
  圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，粗指针下不再放大真实按钮盒与
  控件最小高度，改由家族伪元素外扩 44px 命中区；动作组与内容段之间的半高分隔线改画在编辑钮 / 确认钮的
  `background-image` 上（`::after` 让给粗指针热区），RTL 由 `[dir='rtl']` 换边，forced-colors 用 `ButtonText` 重画。
  label 的私有 `--xh-_editable-label-font-size` 删除，`--xh-editable-label-font-size` 缺省改为 `--xh-text-label-size`
  （sm 13px → 14px、lg 16px → 14px）。公开覆盖槽退役：`--xh-editable-touch-target-size`（家族热区不读组件槽）、
  `--xh-editable-control-bg-focus`、`--xh-editable-control-bg-invalid`（家族聚焦与无效态不换底）、`--xh-editable-input-h`
  （盒内 input 由家族撑满控件高度）；新增 `--xh-editable-control-fg`、`--xh-editable-control-px`（缺省 0）、
  `--xh-editable-trigger-radius`；`--xh-editable-trigger-bg` / `-bg-hover` / `-bg-active` / `-bg-disabled` 改指向家族
  ghost 档桥接槽。

  **tags-input 接入 Field Chrome 与 Action Control，默认去 raised 落影，清空钮改走 field-inset ghost 档，键盘走到的
  标签改为当前项淡底。** connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` /
  `data-xh-field-layout="multi-tag"` / `data-variant`（与 root 同源、缺省 `outline`），input 上投影
  `data-xh-field-input`（布局落在 control 上，不重复投影），clear-trigger 投影 `data-xh-action-control` +
  `field-inset` + `ghost` + `has-value` + size 与 `data-xh-action-has-value`。皮肤删除 control 自画盒与悬停 / 聚焦 /
  invalid / readonly / disabled 五态、input 自写重置 / 两条 autofill、三档 variant 块与 `--xh-_tags-input-control-*`
  形态私有槽，改为向家族桥接槽映射（`--xh-tags-input-control-*` 使用者槽保留，`--xh-tags-input-control-shadow`
  缺省改为 `none`）。默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`（subtle / ghost 的语气淡底改由家族 `--xh-_tone-subtle` 链给）；disabled
  描边由家族落 `--xh-border-default`；纵向内衬由 `--xh-space-0_5` 改为家族 multi-tag 布局的 `--xh-space-1`，
  **公开覆盖槽 `--xh-tags-input-control-py` 退役**（纵向内衬由家族布局给，不再读组件槽）；新增
  `--xh-tags-input-input-fg`。键盘走到的标签（`data-highlighted`）由品牌实心 `--xh-bg-brand` + `--xh-fg-on-brand`
  改为当前项淡底 `--xh-bg-brand-subtle` + `--xh-fg-on-brand-subtle`（写了 `tone` 时取 `--xh-_tone-subtle` /
  `--xh-_tone-fg`），删除钮字色随之换成淡底前景；就地编辑框的焦点环改直接取 `--xh-ring-focus`，invalid 时
  `--xh-ring-invalid`。清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停 `--xh-bg-subtle-hover`（200）、
  按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 / lg 36px，compact 依令牌）、inset
  圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，粗指针命中区由家族伪元素外扩
  44px；`--xh-tags-input-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。label 的私有
  `--xh-_tags-input-label-font-size` 删除，`--xh-tags-input-label-font-size` 缺省改为 `--xh-text-label-size`
  （sm 13px → 14px、lg 16px → 14px）。

  **mention 输入框接入 Field Chrome，默认去 raised 落影；候选行接入 Collection Item，补上按下面。** connect 在
  input 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-xh-field-layout="single-line"` / `data-variant`
  （与 root 同源、缺省 `outline`）与 `data-readonly`；输入框自身就是视觉盒，不投影 `data-xh-field-input`。item 投影
  `data-xh-collection-item` / `data-xh-collection-size` / `data-xh-collection-context="overlay"`，item-text 投影
  `data-xh-collection-slot="text"`。皮肤删除 input 自画盒与悬停 / 聚焦 / invalid / readonly / disabled 五态、三档
  variant 块与 `--xh-_mention-input-*` 形态私有槽，改为向家族桥接槽映射（`--xh-mention-input-*` 使用者槽保留，
  `--xh-mention-input-shadow` 缺省改为 `none`）；自动填充仍由皮肤自写（家族按 input 角色给的规则命不中），不再叠
  落影。默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再
  随 `tone`；disabled 描边由家族落 `--xh-border-default`。候选行删除自写的网格 / 内衬 / 圆角 / 字色 / 高亮底 / 禁用
  色，改为映射家族桥接槽：悬停与高亮 `--xh-bg-subtle`（100）不变，新增按下 `--xh-bg-subtle-hover`（200）与按压时长
  （此前零 `:active` 面）；新增 `--xh-mention-item-bg-pressed` 覆盖槽。候选面加 `overscroll-behavior: contain`；三端
  自绘条改传 `size: 'sm'`，条子厚度由 6px 改为浮层 4px 档。label 的 `--xh-mention-label-font-size` 缺省由随档的
  `--xh-_mention-font-size` 改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **combobox 接入 Field Chrome / Action Control / Collection Item，默认去 raised 落影，`data-multiline` 视觉钩子与
  `--xh-combobox-control-py` 槽退役。** connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` /
  `data-variant`（与 root 同源、缺省 `outline`）；input 投影 `data-xh-field-input` 与 `data-xh-field-layout`
  （单行 `single-line`、textarea 宿主 `textarea`），旧 `data-multiline` 属性不再产出，自定义皮肤改读布局值，不提供
  双写兼容。trigger（展开钮，`display="always"`）与 clear-trigger（`display="has-value"` + `data-xh-action-has-value`）
  投影 field-inset ghost 档；item 投影 `data-xh-collection-item` / `-size` / `-context="overlay"`，item-text 与
  item-indicator 各投影 `data-xh-collection-slot`。皮肤删除 control 自画盒与悬停 / 聚焦 / invalid / readonly /
  disabled 五态、三档 variant 块与 `--xh-_combobox-control-*` 形态私有槽，改为映射家族桥接槽（`--xh-combobox-control-*`
  使用者槽保留，`--xh-combobox-control-shadow` 缺省改为 `none`）；多行宿主的 `padding-block` 由家族 textarea 布局给
  （写在 textarea 自身），`--xh-combobox-control-py` 槽删除。input 删除自写重置、占位与两条 autofill，改映射
  `--xh-field-input-*` / `--xh-field-placeholder-fg` / `--xh-field-autofill-*`，新增 `--xh-combobox-input-fg` 覆盖槽。
  默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随
  `tone`；disabled 描边由家族落 `--xh-border-default`。展开钮与清空钮由「`--xh-control-action-size` 方盒、control
  圆角、悬停 `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒
  （sm 24 / md 32 / lg 36px）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97
  按压，粗指针命中区由家族伪元素外扩；`--xh-combobox-action-radius` 缺省由 `--xh-shape-control` 改为
  `--xh-shape-inset`。候选行删除自写的排布 / 内衬 / 圆角 / 字色 / 高亮底 / 禁用色，改为映射家族桥接槽：悬停与高亮
  `--xh-bg-subtle`（100）不变，新增按下 `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面）；新增
  `--xh-combobox-item-bg-pressed` 与 `--xh-combobox-item-check-fg` 覆盖槽（旧 `--xh-combobox-item-indicator-fg`
  留在兜底位）；对号显隐由家族按 `aria-selected` 给。候选面加 `overscroll-behavior: contain`；三端自绘条改传
  `size: 'sm'`，条子厚度由 6px 改为浮层 4px 档。label 的 `--xh-combobox-label-font-size` 缺省由随档的
  `--xh-_combobox-label-font-size` 改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **select 接入 Field Chrome 与 Action Control，默认去 raised 落影，列表接自绘条。** connect 在 control 上投影
  `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；trigger 是撑满盒的
  按钮，不投影 `data-xh-field-input`；clear-trigger 投影 field-inset ghost 档（`display="has-value"` +
  `data-xh-action-has-value`）。皮肤删除 control 自画盒与悬停 / invalid / 聚焦 / readonly / disabled 五态、三档 variant
  块与 `--xh-_select-control-*` 形态私有槽，改为映射家族桥接槽（`--xh-select-control-*` 使用者槽保留，
  `--xh-select-control-shadow` 缺省改为 `none`，盒上指针 `pointer`）。默认外观变化：不写 variant 时描边由透明改为
  `--xh-border-control`（与 outline 档逐值相同），不再带 `--xh-elevation-raised` 落影；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`；disabled 描边由家族落 `--xh-border-default`。清空钮由
  「`--xh-control-action-size` 方盒、control 圆角、悬停 `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`
  （300）」改为 field-inset 档正方盒（sm 24 / md 32 / lg 36px）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下
  `--xh-bg-subtle-hover`（200）+ 0.97 按压，粗指针命中区由家族伪元素外扩；`--xh-select-action-radius` 缺省由
  `--xh-shape-control` 改为 `--xh-shape-inset`。list 三端接入自绘条（壳 positioner、浮层 4px 档）并加
  `overscroll-behavior: contain`；Vue / React 的 select 上下文新增 `controlRef` / `listRef`，层分支由 `[trigger]`
  改为 `[control, positioner]`（点清空钮与按住条子都算层内交互）。label 的 `--xh-select-label-font-size` 缺省由
  随档的 `--xh-_select-label-font-size` 改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **tree-select 接入 Field Chrome / Action Control / Collection Item，默认去 raised 落影，
  `--xh-tree-select-item-selected-font-weight` 改名 `--xh-tree-select-item-font-weight-selected`。** connect 在
  control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；
  clear-trigger 投影 field-inset ghost 档（`display="has-value"` + `data-xh-action-has-value`）；叶子 item 与分支
  branch-control 都投影 `data-xh-collection-item` / `-size` / `-context="overlay"`，item-text / branch-text 投影
  `data-xh-collection-slot="text"`，item-indicator 投影 `"indicator"`，branch-trigger / branch-indicator 投影
  `"prefix"`。皮肤删除 control 自画盒与五态、三档 variant 块与 `--xh-_tree-select-border/-bg/-shadow/-ring` 形态私有
  槽，改为映射家族桥接槽（`--xh-tree-select-control-*` 使用者槽保留，`--xh-tree-select-control-shadow` 缺省改为
  `none`，盒上指针 `pointer`）。默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`；disabled 描边由家族落 `--xh-border-default`。清空钮由
  「`--xh-control-action-size` 方盒、control 圆角、悬停 200、按下 300」改为 field-inset 档正方盒、inset 圆角、
  悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压；`--xh-tree-select-action-radius`
  缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。树行删除自写的排布 / 高亮底 / 选中字色字重 / 禁用色，改为
  映射家族桥接槽：悬停与高亮 `--xh-bg-subtle`（100）不变，新增按下 `--xh-bg-subtle-hover`（200）与按压时长
  （此前零 `:active` 面）；叶子的层级缩进由 `padding-inline-start` 改为家族网格首列的占位伪元素（文字起点不变）；
  新增 `--xh-tree-select-item-bg-pressed` 与 `--xh-tree-select-item-check-fg` 覆盖槽（旧
  `--xh-tree-select-item-indicator-fg` 留在兜底位）；分支行的选中对号与半选横线仍按 `data-selected` /
  `data-indeterminate` 显形；懒分支取数失败（`data-error`）的行面映射回常态，不引入家族告警面，该行仍可激活
  （Enter / 点行重试），悬停与键盘高亮 100、按下 200 与键盘焦点环由皮肤在家族解算点上接回。content 加
  `overscroll-behavior: contain`；三端自绘条改传 `size: 'sm'`，条子厚度由 6px 改为浮层 4px 档。label 的
  `--xh-tree-select-label-font-size` 缺省由随档的私有槽改为 `--xh-text-label-size`（sm 13px → 14px、
  lg 16px → 14px）。

  **cascader 接入 Field Chrome / Action Control / Collection Item，默认去 raised 落影，
  `--xh-cascader-item-selected-font-weight` 改名 `--xh-cascader-item-font-weight-selected`。** connect 在 control
  上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；
  clear-trigger 投影 field-inset ghost 档（`display="has-value"` + `data-xh-action-has-value`）；列内 item 与搜索
  search-item 都投影 `data-xh-collection-item` / `-size` / `-context="overlay"`，item-text 投影
  `data-xh-collection-slot="text"`，item-indicator 投影 `"indicator"`。皮肤删除 control 自画盒与五态、三档 variant
  块与 `--xh-_cascader-border/-bg/-shadow/-ring` 形态私有槽，改为映射家族桥接槽（`--xh-cascader-control-*`
  使用者槽保留，`--xh-cascader-control-shadow` 缺省改为 `none`，盒上指针 `pointer`）。默认外观变化：outline 档
  不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；disabled 描边由
  家族落 `--xh-border-default`。清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停 200、按下 300」改为
  field-inset 档正方盒、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97
  按压；`--xh-cascader-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。列内条目删除自写的
  排布 / 高亮底 / 展开路径底 / 选中字色字重 / 禁用色，改为映射家族桥接槽：悬停与高亮 `--xh-bg-subtle`（100）、
  展开路径 `--xh-cascader-item-bg-active` 缺省 `--xh-bg-subtle`（与悬停同档）不变，新增按下
  `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面）；分支箭头落在家族网格的 suffix 列；新增
  `--xh-cascader-item-bg-pressed` 与 `--xh-cascader-item-check-fg` 覆盖槽（旧 `--xh-cascader-item-indicator-fg`
  留在兜底位）。搜索候选没有正文部件，行保持块级排版、对号仍在末端预留轨内绝对定位，状态面同走家族。
  content / column / search-list 加 `overscroll-behavior: contain`；content 横向自绘条改传 `size: 'sm'`
  （浮层 4px 档）；每一列与搜索列表各自接一路贴层（`anchor: 'layer'`）的自绘竖条，条子节点紧跟在该列 /
  列表之后、贴其行内末端，列的原生细条随之隐藏，列间分隔线改按 `column ~ column` 取后续列；content 上声明
  `--xh-scrollbar-track-bg: transparent`。label 的 `--xh-cascader-label-font-size` 缺省由随档的私有槽改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **date-picker 接入 Field Chrome / Action Control / Collection Item，浮层改 floating 材质，去 raised 落影，
  `--xh-date-picker-content-highlight` / `--xh-date-picker-content-backdrop` 槽退役。** connect 在 control 上投影
  `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；trigger（日历钮，
  `display="always"`）与 clear-trigger（`display="has-value"` + `data-xh-action-has-value`）投影 field-inset ghost 档；
  confirm-trigger 投影 Action Control `profile="text"` / `variant="solid"`（面板内唯一主要动作，固定 sm 档）；preset
  与 time-item 投影 `data-xh-collection-item` / `-size` / `-context="overlay"`。皮肤删除 control 自画盒与五态、
  三档 variant 块与 `--xh-_date-picker-control-*` 形态私有槽，改为映射家族桥接槽（`--xh-date-picker-control-*`
  使用者槽保留，`--xh-date-picker-control-shadow` 缺省改为 `none`，盒上指针 `default`）。默认外观变化：outline 档
  描边由透明改为 `--xh-border-control`，不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，
  不再随 `tone`；打开中的 control 不再另画焦点环；disabled 描边由家族落 `--xh-border-default`；段位反白前景由
  `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`。日历钮与清空钮由「`--xh-control-action-size` 方盒、control 圆角、
  悬停 200、按下 300、打开中 300」改为 field-inset 档正方盒、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下
  `--xh-bg-subtle-hover`（200）+ 0.97 按压，打开中与悬停同档；`--xh-date-picker-action-radius` 缺省由
  `--xh-shape-control` 改为 `--xh-shape-inset`。确认钮的品牌实心、悬停 / 按下 / 按压 / 焦点环改由家族 solid 档给，
  `--xh-date-picker-confirm-trigger-shadow` 缺省由内高光改为 `none`。浮层 content 由「`--xh-border-subtle` 描边 +
  frosted 落影 + 透明顶光」改为 floating 三件套：`--xh-border-default` 描边 + `--xh-bg-surface` 底 +
  `--xh-elevation-floating` 落影，顶光伪元素与 backdrop 两行删除，`--xh-date-picker-content-highlight` /
  `--xh-date-picker-content-backdrop` 槽删除。time-item 选中面由「`--xh-bg-brand-subtle` 底 + `--xh-fg-brand` 字 +
  medium 字重」改为透明底 + 末端对号、正文与字重保持 rest（§7.3 浮层瞬态集合）；preset 与 time-item 新增按下
  `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面），新增 `--xh-date-picker-preset-bg-pressed` /
  `--xh-date-picker-time-item-bg-pressed` 覆盖槽。content / preset-group / time-column 加
  `overscroll-behavior: contain`；三端自绘条改传 `size: 'sm'` 并补横轴（皮肤 `overflow: auto` 两轴都滚）；preset-group
  （竖 + 横）与每一 time-column（竖）各自接一路贴层（`anchor: 'layer'`）的自绘条，条子节点紧跟在该列之后、贴其盒子，
  列的原生细条随之隐藏，content 上声明 `--xh-scrollbar-track-bg: transparent`，选项列与日历之间的空当改按
  `preset-group ~ calendar` 取。time-item 的行字色与字重改按值选择族同一套映射：新增
  `--xh-date-picker-time-item-fg`（rest 字色，缺省家族行字色 `--xh-material-frosted-fg`，各主题与 forced-colors 下
  与 `--xh-fg-default` 同值）与 `--xh-date-picker-time-item-font-weight-selected`（缺省 regular）覆盖槽。label 的
  `--xh-date-picker-label-font-size` 缺省由随档的私有槽改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **date-range-picker 接入 Field Chrome / Action Control / Collection Item，浮层改 floating 材质，去 raised 落影，
  `--xh-date-range-picker-content-highlight` / `--xh-date-range-picker-content-backdrop` 槽退役。** connect 在
  control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；
  trigger（日历钮，`display="always"`）与 clear-trigger（`display="has-value"` + `data-xh-action-has-value`）投影
  field-inset ghost 档；preset 投影 `data-xh-collection-item` / `-size` / `-context="overlay"`。皮肤删除 control
  自画盒与五态、三档 variant 块与 `--xh-_date-range-picker-control-*` 形态私有槽，改为映射家族桥接槽
  （`--xh-date-range-picker-control-*` 使用者槽保留，`--xh-date-range-picker-control-shadow` 缺省改为 `none`，盒上
  指针 `default`）。默认外观变化：outline 档描边由透明改为 `--xh-border-control`，不再带 `--xh-elevation-raised`
  落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；打开中的 control 不再另画焦点环；disabled 描边由
  家族落 `--xh-border-default`；两组段位的反白前景由 `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`。日历钮与清空钮
  由「`--xh-control-action-size` 方盒、control 圆角、悬停 200、按下 300、打开中 300」改为 field-inset 档正方盒、
  inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，打开中与悬停同档；
  `--xh-date-range-picker-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。浮层 content 由
  「`--xh-border-subtle` 描边 + frosted 落影 + 透明顶光」改为 floating 三件套：`--xh-border-default` 描边 +
  `--xh-bg-surface` 底 + `--xh-elevation-floating` 落影，顶光伪元素与 backdrop 两行删除，
  `--xh-date-range-picker-content-highlight` / `--xh-date-range-picker-content-backdrop` 槽删除。preset 新增按下
  `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面），新增 `--xh-date-range-picker-preset-bg-pressed`
  覆盖槽。content 与 preset-group 加 `overscroll-behavior: contain`；三端 content 自绘条改传 `size: 'sm'` 并补横轴
  （皮肤 `overflow: auto` 两轴都滚）；preset-group 接一路贴层（`anchor: 'layer'`，竖 + 横）的自绘条，条子节点紧跟
  在该列之后、贴其盒子，列的原生细条随之隐藏，content 上声明 `--xh-scrollbar-track-bg: transparent`，选项列与
  日历之间的空当改按 `preset-group ~ calendar` 取；Vue 的 `XhDateRangePickerPresetGroup` 因此以片段作根，直通属性由
  组件自己接住落到列节点。label 的 `--xh-date-range-picker-label-font-size` 缺省由随档的私有槽改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **time-picker 接入 Field Chrome / Action Control / Collection Item，浮层改 floating 材质，去 raised 落影，
  时间格选中只留对号，`--xh-time-picker-content-highlight` / `-backdrop` 与 `--xh-time-picker-item-bg-checked` /
  `-bg-checked-hover` / `-fg-checked` / `-weight-checked` 槽退役。** connect 在 control 上投影 `data-xh-field-chrome`
  / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；trigger（展开钮，`display="always"`）与
  clear-trigger（`display="has-value"` + `data-xh-action-has-value`）投影 field-inset ghost 档；preset 与 item 投影
  `data-xh-collection-item` / `-size` / `-context="overlay"`。皮肤删除 control 自画盒与五态、三档 variant 块与
  `--xh-_time-picker-control-*` 形态私有槽，改为映射家族桥接槽（`--xh-time-picker-control-*` 使用者槽保留，
  `--xh-time-picker-control-shadow` 缺省改为 `none`，盒上指针 `default`）。默认外观变化：outline 档描边由透明改为
  `--xh-border-control`，不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随
  `tone`；打开中的 control 不再另画焦点环；disabled 描边由家族落 `--xh-border-default`；段位反白前景由
  `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`，段位悬停底由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`
  （100，canvas 承载）。展开钮与清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停 200、按下 300、打开中
  300」改为 field-inset 档正方盒、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+
  0.97 按压，打开中与悬停同档；`--xh-time-picker-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。
  浮层 content 由「`--xh-border-subtle` 描边 + frosted 落影 + 透明顶光」改为 floating 三件套：`--xh-border-default`
  描边 + `--xh-bg-surface` 底 + `--xh-elevation-floating` 落影，顶光伪元素与 backdrop 两行删除，
  `--xh-time-picker-content-highlight` / `--xh-time-picker-content-backdrop` 槽删除。item 选中面由
  「`--xh-bg-brand-subtle` 底 + `--xh-fg-brand` 字 + medium 字重」改为透明底 + 末端对号、正文与字重保持 rest
  （§7.3 浮层瞬态集合）：`--xh-time-picker-item-bg-checked` / `-bg-checked-hover` / `-weight-checked` 槽删除，
  `--xh-time-picker-item-fg-checked` 改名为 `--xh-time-picker-item-fg-selected`（与值选择族同名），新增
  `--xh-time-picker-item-font-weight-selected`（缺省 regular）；item 的 rest 字色缺省由 `--xh-fg-default` 改为家族
  行字色 `--xh-material-frosted-fg`（各主题与 forced-colors 下同值）。preset 与 item 新增按下 `--xh-bg-subtle-hover`
  （200）与按压时长（此前零 `:active` 面），新增 `--xh-time-picker-preset-bg-pressed` / `--xh-time-picker-item-bg-pressed`
  覆盖槽。preset-group 与各 column 加 `overscroll-behavior: contain`，各自接一路贴层（`anchor: 'layer'`，竖）的
  自绘条：条子节点紧跟在该列之后、贴其盒子，列的原生细条随之隐藏，content 上声明
  `--xh-scrollbar-track-bg: transparent`，列与列之间的分隔线改按 `column ~ column` 取；Vue 的
  `XhTimePickerPresetGroup` / `XhTimePickerColumn` 因此以片段作根，直通属性由组件自己接住落到列节点。label 的
  `--xh-time-picker-label-font-size` 缺省由随档的私有槽改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **time-range-picker 接入 Field Chrome / Action Control / Collection Item，浮层改 floating 材质，去 raised 落影，
  时间格选中只留对号，`--xh-time-range-picker-content-highlight` / `-backdrop` 与 `--xh-time-range-picker-item-bg-checked`
  / `-bg-checked-hover` / `-fg-checked` / `-weight-checked` 槽退役。** 与 time-picker 同构：connect 在 control 上投影
  `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；trigger（展开钮，
  `display="always"`）与 clear-trigger（`display="has-value"` + `data-xh-action-has-value`）投影 field-inset ghost
  档；preset 与 item 投影 `data-xh-collection-item` / `-size` / `-context="overlay"`。皮肤删除 control 自画盒与
  五态、三档 variant 块与 `--xh-_time-range-picker-control-*` 形态私有槽，改为映射家族桥接槽
  （`--xh-time-range-picker-control-*` 使用者槽保留，`--xh-time-range-picker-control-shadow` 缺省改为 `none`，盒上
  指针 `default`）。默认外观变化：outline 档描边由透明改为 `--xh-border-control`，不再带 `--xh-elevation-raised`
  落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；打开中的 control 不再另画焦点环；disabled 描边由
  家族落 `--xh-border-default`；两组段位的反白前景由 `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`，段位悬停底由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100）。展开钮与清空钮由「`--xh-control-action-size` 方盒、
  control 圆角、悬停 200、按下 300、打开中 300」改为 field-inset 档正方盒、inset 圆角、悬停 `--xh-bg-subtle`（100）、
  按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，打开中与悬停同档；`--xh-time-range-picker-action-radius` 缺省由
  `--xh-shape-control` 改为 `--xh-shape-inset`。浮层 content 由「`--xh-border-subtle` 描边 + frosted 落影 + 透明
  顶光」改为 floating 三件套：`--xh-border-default` 描边 + `--xh-bg-surface` 底 + `--xh-elevation-floating` 落影，
  顶光伪元素与 backdrop 两行删除，`--xh-time-range-picker-content-highlight` / `--xh-time-range-picker-content-backdrop`
  槽删除。item 选中面由「`--xh-bg-brand-subtle` 底 + `--xh-fg-brand` 字 + medium 字重」改为透明底 + 末端对号、
  正文与字重保持 rest（§7.3 浮层瞬态集合）：`--xh-time-range-picker-item-bg-checked` / `-bg-checked-hover` /
  `-weight-checked` 槽删除，`--xh-time-range-picker-item-fg-checked` 改名为 `--xh-time-range-picker-item-fg-selected`
  （与值选择族同名），新增 `--xh-time-range-picker-item-font-weight-selected`（缺省 regular）；item 的 rest 字色缺省由
  `--xh-fg-default` 改为家族行字色 `--xh-material-frosted-fg`（各主题与 forced-colors 下同值）。preset 与 item 新增
  按下 `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面），新增 `--xh-time-range-picker-preset-bg-pressed`
  / `--xh-time-range-picker-item-bg-pressed` 覆盖槽。content（横向）、preset-group 与各 column 加
  `overscroll-behavior: contain`；content 的横向自绘条三端接在浮层壳上（`size: 'sm'`，浮层壳记进层分支），
  preset-group 与各 column 各接一路贴层（`anchor: 'layer'`，竖）的自绘条：条子节点紧跟在该列之后、贴其盒子，列的
  原生细条随之隐藏，positioner 与 content 上声明 `--xh-scrollbar-track-bg: transparent`，列与列之间的分隔线改按
  `column ~ column` 取；Vue 的 `XhTimeRangePickerPresetGroup` / `XhTimeRangePickerColumn` 因此以片段作根，直通属性
  由组件自己接住落到列节点。label 的 `--xh-time-range-picker-label-font-size` 缺省由随档的私有槽改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **input-group 组壳改为字段描边式，去 raised 落影。** 组壳（root 的 `::before` 外轮廓）静息描边由 `--xh-border-subtle`
  改为 `--xh-border-control`、悬停由 `--xh-border-default` 改为 `--xh-border-control-hover`；`--xh-input-group-shadow`
  缺省由 `--xh-elevation-raised` 改为 `none`（槽保留）。`subtle` 档悬停浮出的描边由 `--xh-border-default` 改为
  `--xh-border-control`，`ghost` 档悬停同样浮出 `--xh-border-control`（此前 ghost 悬停边取基础规则的
  `--xh-border-default`）。子字段压平规则以 `[data-xh-field-chrome]` 为键，接入家族的字段在组内自动压平为透明，
  不另画一层。

  **prompt-input 接入 Field Chrome 与 Action Control，去 soft 材质与顶光 / 背景模糊，输入段改透明。** connect 在 root
  上投影 `data-xh-field-chrome` / `data-xh-field-size`（缺省 `md`，`data-variant` 已缺省 `outline`），input 投影
  `data-xh-field-input`（刻意不投影 `data-xh-field-layout`），submit-trigger 投影 Action Control `profile="text"` /
  `display="always"` / `size`，`variant` 按 loading 在 `solid`（发送，与 Button 缺省同为品牌实心）与 `subtle`（停止，
  中性淡底）间切换，并与原生 `disabled` 同步投影 `data-disabled`。皮肤删除 root 的 soft 材质私有槽、渐变顶光、
  backdrop 两行、自写 hover / focus-within / disabled 与三档 variant 块，改为映射家族桥接槽（`--xh-prompt-input-bg`
  / `-bg-hover` / `-bg-disabled` / `-border` / `-border-hover` / `-border-focus` / `-shadow` / `-radius` / `-p` /
  `-gap` / `-icon-size` 使用者槽保留为第一参数，`--xh-prompt-input-shadow` 缺省改为 `none`，`--xh-field-control-height`
  落 `auto` 随内容长高）。默认外观变化：root 由「M1 soft 底 + soft 描边 + 顶光 + 背景模糊 + soft 落影」（outline
  档已是 canvas + border-control）改为家族描边式，全部三档不再有落影与顶光；焦点描边一律 `--xh-border-control-focus`，
  不再随 `tone`；disabled 描边由家族落 `--xh-border-default`；生成中（`data-loading`）外框仍保持默认前景与文本光标。
  textarea 由「`--xh-material-soft-focus-surface` 实体阅读底 + `--xh-material-soft-fg` 字」改为透明底 + `--xh-fg-default`
  字（`--xh-prompt-input-input-fg` / `-input-font-size` / `-placeholder-fg` / `-input-autofill-bg` / `-input-autofill-fg`
  使用者槽保留，自动填充底缺省改为 `--xh-bg-canvas`）。发送钮的品牌实心 / 悬停 / 按下 / 0.97 按压 / 焦点环 / 禁用面
  改由家族 text solid 档给（`--xh-prompt-input-send-bg*` / `-send-fg` / `-send-bg-off` / `-stop-bg*` / `-stop-fg` /
  `-submit-px` / `-submit-radius` / `-submit-shadow` / `-submit-font-size` / `-submit-font-weight` 使用者槽保留），
  停止身份的悬停 / 按下由自写 200 / 300 改为家族 subtle 档 200 / 300。

  **field 的 control 接入 Field Chrome，去 raised 落影、加描边。** connect 在 control（作者自己的原生控件）上投影
  `data-xh-field-chrome` / `data-xh-field-size="md"` / `data-variant="outline"`（Field 没有 size / variant 轴，固定投这
  两档），控件自身即视觉盒。皮肤删除 control 自写的边、底、影、圆角、outline、transition 与 hover / focus-visible /
  invalid / disabled 四条规则，改为映射家族桥接槽：`--xh-field-control-h` / `-px` / `-bg` / `-bg-hover` / `-bg-disabled`
  / `-fg` / `-border` / `-border-hover` / `-border-focus` / `-border-invalid` / `-shadow` / `-radius` / `-font-size`
  使用者槽保留，新增 `--xh-field-control-bg-readonly`（只读底，缺省 `--xh-bg-subtle`）；`--xh-field-control-ring` 槽删除
  （焦点环一律公共 `--xh-ring-focus`）。默认外观变化：静息由「透明边 + `--xh-elevation-raised` 落影」改为
  `--xh-border-control` 描边 + `--xh-bg-canvas` 底 + 无影（`--xh-field-control-shadow` 缺省改为 `none`）；悬停描边由
  `--xh-border-default` 改为 `--xh-border-control-hover`；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；
  只读换 `--xh-bg-subtle` 底；禁用由家族落 `--xh-border-default` 描边 + `--xh-bg-subtle` 底 + `--xh-fg-disabled`。
  Vue / React 的 `XhFieldControl` 把属性合并到自带解剖的子节点（库内薄封装或写了 `data-scope` 的元素）时，与
  `data-scope` / `data-part` 一并剔除家族标记（`data-xh-*`）与 `data-variant`，封装根上不会再套一层字段外壳、作者在
  封装上写的形态也不被盖掉；`useFieldControl` 同样只交出接线属性。Web Components 的 `<xh-field>` 把 control 属性直接
  打在作者标出的节点上：`control` 应标在真控件（`<input>` / `<textarea>` / `<select>`）上，标在包裹层上会在真控件外
  多出一层外壳。

  **form 的提交 / 重置钮接入 Action Control，错误摘要去 raised 落影。** connect 在 submit-trigger 上投影
  `data-xh-action-control` / `profile="text"` / `variant="solid"`（表单提交是主要动作，与 Button 缺省同为品牌实心）/
  `display="always"` / `size="md"`，reset-trigger 同样投影但 `variant="outline"`（非 Button 的触发器缺省中性描边）。
  皮肤删除两颗钮自写的盒、底、边、字体、transition、hover / active / 缩放 / disabled 与提交钮的品牌底 / 高光规则，
  改为映射家族桥接槽（`--xh-form-trigger-h` / `-px` / `-radius` / `-font-size` / `-bg` / `-bg-hover` / `-bg-active` /
  `-bg-disabled` / `-fg` / `-border` / `-border-hover` / `-border-disabled` 与 `--xh-form-submit-bg` / `-bg-hover` /
  `-bg-active` / `-fg` / `-border` / `-border-hover` / `-border-active` / `-shadow` 使用者槽保留为第一参数）。默认外观
  变化：重置钮由「`--xh-bg-subtle` 淡底 + `--xh-border-control` 描边、悬停 200 / 按下 300」改为透明底 +
  `--xh-border-control` 描边、悬停 `--xh-bg-subtle`（100）/ 按下 `--xh-bg-subtle-hover`（200）；提交钮的品牌实心、
  悬停 / 按下、0.97 按压、currentColor 焦点环与顶边内高光改由家族给，禁用面由家族落 `--xh-bg-subtle` 底 +
  `--xh-fg-disabled`（`--xh-form-trigger-bg-disabled` / `-border-disabled` 仍可覆盖）；error-summary 的
  `--xh-form-summary-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`（静态反馈面只靠描边分层）。

  **fieldset 的组标题归集合标题角色。** legend 的 `--xh-fieldset-legend-fg` 缺省由 `--xh-fg-default` 改为
  `--xh-fg-muted`（§6.4 集合标题：`--xh-fg-muted`，与组 `--xh-space-2`，字号字重同字段标签）；无效 / 禁用 /
  必填星、说明与错误文案不变。

  **field-array 的四颗把手接入 Action Control，阶梯改 100 / 200。** connect 在 item-delete-trigger /
  move-up-trigger / move-down-trigger 上投影 `data-xh-action-control` / `profile="icon"` / `variant="ghost"` /
  `display="always"` / `size="xs"`（24px 正方盒，与此前 `--xh-control-action-size` 同尺寸），add-trigger 投影
  `profile="text"` / `variant="outline"` / `display="always"` / `size="md"`。皮肤删除四颗钮自写的盒、底、边、字体、
  transition、hover / active / 缩放 / `[aria-disabled]` 规则，改为映射家族桥接槽（`--xh-field-array-trigger-size` /
  `-radius` / `-bg` / `-bg-hover` / `-bg-active` / `-fg` / `-fg-hover` / `-font-size`、`--xh-field-array-item-delete-fg-hover`、
  `--xh-field-array-add-height` / `-px` / `-radius` / `-bg` / `-bg-hover` / `-bg-active` / `-fg` / `-border` /
  `-border-hover` / `-border-disabled` / `-font-size`、`--xh-field-array-action-gap` 使用者槽保留为第一参数）；
  add-trigger 保留 `border-style: dashed`。默认外观变化：三颗行内把手与新增钮的悬停由 `--xh-bg-subtle-hover`（200）
  改为 `--xh-bg-subtle`（100）、按下由 `--xh-bg-subtle-active`（300）改为 `--xh-bg-subtle-hover`（200）（白底承载
  阶梯）；`--xh-field-array-icon-size` 由 root 上的 `--xh-glyph-size-text`（随文 1em）改为各钮按档取
  `--xh-_action-profile-glyph-size`（行内把手 16px、新增钮 20px），只在四颗钮上生效；粗指针下四颗钮由家族
  外扩 44px 热区；禁用面由家族按 `data-disabled` 给（透明底 + `--xh-fg-disabled`，新增钮描边 `--xh-border-subtle`）。

  **card 的 outline 卡面补 `--xh-border-default` 描边，subtle 去落影，标题与说明按 Surface 排版档。**
  `--xh-card-border` 缺省由 `transparent` 改为 `--xh-border-default`（Card 是唯一登记 raised 的静态面，raised
  必带描边，边界由描边承担、落影只是抬起的加成）；subtle 档改为 `--xh-bg-subtle` 淡底 + 透明占位边 + 无影
  （`--xh-card-shadow` 在 subtle 与 ghost 两档的缺省都是 `none`），ghost 档补透明占位边，三档几何一致。
  `--xh-card-title-font-weight` 缺省由 `--xh-font-weight-medium` 改为 `--xh-font-weight-semibold`（Surface 标题
  14/600）；`--xh-card-description-font-size` 缺省由 `--xh-text-label-size` 改为 `--xh-text-secondary-size`、
  `--xh-card-description-leading` 由 `--xh-text-body-leading` 改为 `--xh-leading-normal`（说明 13/fg-muted）；
  `--xh-card-p` 缺省由 `--xh-space-4` 改为 `--xh-surface-pad-lg`（同为 16px，Surface 内衬只走 `--xh-surface-*`）。

  **alert 改中性描边面去 raised 落影，关闭钮接入 Action Control，指示符统一 md 档。** 根面的
  `--xh-alert-border` 缺省由 `transparent` 改为 `--xh-border-default`、`--xh-alert-bg` 缺省直接落 `--xh-bg-surface`、
  `--xh-alert-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`（静态反馈面只靠描边分层，私有槽
  `--xh-_alert-surface` / `--xh-_alert-edge` 删除）；`--xh-alert-icon-size` 在 root 上的缺省由 `--xh-glyph-size-sm`
  改为 `--xh-glyph-size-md`（Feedback 指示符统一 md）。connect 在 close-trigger 上投影 `data-xh-action-control` /
  `profile="icon"` / `variant="ghost"` / `display="always"` / `size="sm"`；皮肤删除关闭钮自写的盒、底、字体、
  transition、hover / active / 缩放 / disabled 规则与粗指针外扩伪元素，改为映射家族桥接槽（`--xh-alert-close-size` /
  `-radius` / `-bg-hover` / `-bg-active` / `-fg` / `-fg-hover` 使用者槽保留为第一参数，`--xh-alert-icon-size` 在关闭钮上
  按 sm 档取 16px）。默认外观变化：关闭钮悬停由 `--xh-_tone-subtle-hover`（20%）改为 `--xh-_tone-subtle`（12%）、按下由
  `--xh-_tone-subtle-active`（28%）改为 `--xh-_tone-subtle-hover`（20%）（白底承载阶梯，随语气）；粗指针热区与禁用面
  （透明底 + `--xh-fg-disabled`）改由家族给。

  **toast 改 sheet 三件套，两颗钮接入 Action Control，指示符统一 md 档，标题与说明按 Feedback 排版档。**
  `--xh-toast-border` 缺省由 `transparent` 改为 `--xh-material-elevated-border`、`--xh-toast-bg` 由 `--xh-bg-surface`
  改为 `--xh-material-elevated-bg`、`--xh-toast-fg` 由 `--xh-fg-default` 改为 `--xh-material-elevated-fg`、
  `--xh-toast-shadow` 由 `--xh-elevation-sheet` 改为 `--xh-material-elevated-shadow`（sheet 面必有 1px 描边，亮暗两档
  同源；亮色 `--xh-material-elevated-bg` 为 oklch 0.99 非纯白，与页面白底有极浅色差，属 sheet 三件套既定取值，与 dialog
  同）。`--xh-toast-icon-size` 在 root 上的缺省由 `--xh-glyph-size-sm` 改为 `--xh-glyph-size-md`；
  `--xh-toast-title-font-weight` 缺省 medium → semibold，`--xh-toast-description-font-size` 缺省 `--xh-text-label-size` →
  `--xh-text-secondary-size`、`--xh-toast-description-leading` `--xh-text-body-leading` → `--xh-leading-normal`。
  connect 在 action-trigger 上投影 `data-xh-action-control` / `profile="text"` / `variant="outline"` / `display="always"` /
  `size="sm"`，close-trigger 投影 `profile="icon"` / `variant="ghost"` / `display="always"` / `size="xs"`（24px，与此前
  `--xh-control-action-size` 同尺寸；显隐仍由皮肤按 root 悬停 / 焦点只压 opacity，不走家族的 hover-focus——那一档用
  visibility 收起，占 Tab 位的叉会被键盘漏掉）。皮肤删除两颗钮自写的盒、底、边、字体、transition、hover / active /
  缩放 / disabled 规则与粗指针外扩伪元素，改为映射家族桥接槽（`--xh-toast-action-h` / `-px` / `-radius` / `-bg` /
  `-bg-hover` / `-bg-active` / `-fg` / `-border` / `-font-weight` 与 `--xh-toast-close-size` / `-radius` / `-bg` /
  `-bg-hover` / `-bg-active` / `-border` / `-fg` / `-fg-hover` 使用者槽保留为第一参数）。默认外观变化：操作钮由
  「`--xh-bg-subtle` 淡底 + `--xh-border-default` 描边、悬停 200 / 按下 300、字号随条子 14px」改为透明底 +
  `--xh-border-control` 描边、悬停 `--xh-bg-subtle`（100）+ `--xh-border-control-hover` / 按下 `--xh-bg-subtle-hover`
  （200）、字号取 sm 档 `--xh-control-font-sm`，底 / 边 / 字钉在中性面上不随 `tone`；关闭钮由「`--xh-bg-subtle` 淡底 +
  `--xh-border-default` 描边、悬停 200 / 按下 300」改为静息透明无边、悬停 `--xh-_tone-subtle`（12%，随语气）/ 按下
  `--xh-_tone-subtle-hover`（20%）；粗指针热区与禁用面改由家族给；compact 密度下关闭钮固定 24px（此前 20px）。

  **notification 卡片改 sheet 三件套，两颗钮接入 Action Control，卡片内图标统一 md 档。**
  `--xh-notification-item-border` 缺省由 `--xh-border-default` 改为 `--xh-material-elevated-border`、`--xh-notification-item-bg`
  由 `--xh-bg-surface-raised` 改为 `--xh-material-elevated-bg`、`--xh-notification-item-fg` 由 `--xh-fg-default` 改为
  `--xh-material-elevated-fg`、`--xh-notification-item-shadow` 由 `--xh-elevation-sheet` 改为 `--xh-material-elevated-shadow`
  （与 toast 同一套 sheet 三件套）；`--xh-notification-icon-size` 在 item 上的缺省由 `--xh-control-indicator-size` 改为
  `--xh-glyph-size-md`（Feedback 指示符统一 md；叉与操作钮的字形改按各自按钮档取值）。connect 在 item-action-trigger 上
  投影 `data-xh-action-control` / `profile="text"` / `variant="outline"` / `display="always"` / `size="sm"`，
  item-close-trigger 投影 `profile="icon"` / `variant="ghost"` / `display="always"` / `size="sm"`（32px，钉在卡片角上的
  叉与浮层角落关闭钮同一档）。皮肤删除两颗钮自写的盒、底、边、字体、transition、hover / active / 缩放 / disabled 规则与
  粗指针外扩伪元素，改为映射家族桥接槽（`--xh-notification-action-h` / `-px` / `-radius` / `-bg` / `-bg-hover` /
  `-bg-active` / `-fg` / `-border` / `-font-weight` 与 `--xh-notification-close-size` / `-radius` / `-bg-hover` /
  `-bg-active` / `-fg` / `-fg-hover` 使用者槽保留为第一参数）。默认外观变化：操作钮由「`--xh-bg-subtle` 淡底 +
  `--xh-border-default` 描边、悬停 200 / 按下 300、字号随卡片 14px」改为透明底 + `--xh-border-control` 描边、悬停
  `--xh-bg-subtle`（100）+ `--xh-border-control-hover` / 按下 `--xh-bg-subtle-hover`（200）、字号取 sm 档
  `--xh-control-font-sm`，底 / 边 / 字钉在中性面上不随 `tone`；叉的悬停由 `--xh-bg-subtle-hover`（200）改为
  `--xh-_tone-subtle`（12%，随语气）/ 按下由 `--xh-bg-subtle-active`（300）改为 `--xh-_tone-subtle-hover`（20%）；
  粗指针热区与禁用面改由家族给。

  **empty-state 的标题与说明按 Surface 排版档。** md 档标题由 `--xh-control-font-lg`（16px）改为 `--xh-text-label-size`
  （14/600，Surface / Feedback 标题档；真源 §6.4 只有 14/600 与页面级 heading-3 两档），sm 档不再另给字号（同 14），
  lg 档仍为 `--xh-text-heading-3-size`；`--xh-empty-state-description-font-size` 缺省由 `--xh-text-body-size` 改为
  `--xh-text-secondary-size`、`--xh-empty-state-description-leading` 由 `--xh-text-body-leading` 改为 `--xh-leading-normal`
  （说明 13/fg-muted）。根面无壳，不画边、底与影，未变。

  **code-view 根面去 raised 落影，折叠条接入 Action Control disclosure-trigger 档。** `--xh-code-view-shadow` 缺省由
  `--xh-elevation-raised` 改为 `none`（静态内容面 = `--xh-border-default` 描边 + `--xh-bg-surface` + 无影，边与底未变）。
  connect 在 fold-trigger 上投影 `data-xh-action-control` / `profile="disclosure-trigger"` / `variant="ghost"` /
  `display="always"` / `size`（随 `size`，缺省 md）。皮肤删除折叠条自写的盒、底、字体、transition、hover 与整条缩放规则，
  改为映射家族桥接槽（`--xh-code-view-px` / `--xh-code-view-fold-py` / `--xh-code-view-header-font-size` /
  `--xh-code-view-fold-fg` / `--xh-code-view-fold-bg-hover` / `--xh-code-view-header-border` 使用者槽保留为第一参数，
  圆角归零贴住卡边，顶边分隔线经家族四个状态的边色槽映射保持在场）。默认外观变化：悬停由 `--xh-bg-subtle-hover`（200）
  改为 `--xh-bg-subtle`（100，白底承载），按下由整条缩放 0.97 改为只换面到 `--xh-bg-subtle-hover`（200）；折叠条的
  最小高度取 md 档 `--xh-control-h-md`（36px，此前随内容约 31px），字与内衬不变。

  **diff-view 根面改 border-default 描边去 raised 落影，折叠格按钮接入 Action Control disclosure-trigger 档，图标改 md 档。**
  `--xh-diff-view-border` 缺省由 `--xh-border-subtle` 改为 `--xh-border-default`、`--xh-diff-view-shadow` 缺省由
  `--xh-elevation-raised` 改为 `none`（静态内容面 = 描边 + `--xh-bg-surface` + 无影，`--xh-border-subtle` 不作根面外边）；
  头部下边、行号列右边与并排接缝的内部分隔线从 `--xh-diff-view-border` 拆出新槽 `--xh-diff-view-divider`（缺省
  `--xh-border-subtle`），此前一把 `--xh-diff-view-border` 同时改根边与分隔线的作者需再写 `--xh-diff-view-divider`。
  `--xh-diff-view-icon-size` 缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md` 并随 `data-size` 换档
  （sm 16 / md 20 / lg 24；截断提示条的警告字形随之）。connect 在 gap-trigger 上投影 `data-xh-action-control` /
  `profile="disclosure-trigger"` / `variant="ghost"` / `display="always"` / `size`（随 `size`，缺省 md）；皮肤删除折叠格按钮
  自写的盒、底、字体、transition、hover 与整条缩放规则，改为映射家族桥接槽（`--xh-diff-view-px` / `--xh-diff-view-font-size` /
  `--xh-diff-view-gap-fg` / `--xh-diff-view-gap-bg-hover` 使用者槽保留为第一参数，高度锚在 `--xh-diff-view-line-height` 上
  与相邻代码行同高），gap 行作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`。默认外观变化：按下由整条缩放 0.97
  改为只换面到 `--xh-bg-subtle-active`（300，淡底承载），悬停仍为 `--xh-bg-subtle-hover`（200）。

  **log 根面改 surface 底，回底钮接入 Action Control floating 档并改 frosted 四件套。** `--xh-log-bg` 缺省由
  `--xh-bg-subtle` 改为 `--xh-bg-surface`（描边与淡底互斥：`--xh-border-default` 描边 + surface 底 + 无影，与
  code-view / diff-view / json-viewer 同走 solid），root 新增 `--xh-log-shadow` 槽（缺省 `none`）。connect 在
  scroll-to-end-trigger 上投影 `data-xh-action-control` / `profile="floating"` / `variant="ghost"` / `display="always"` /
  `size="xs"`（`--xh-control-box-sm` 32px，与此前 `--xh-control-h-sm` 同尺寸）。皮肤删除回底钮自写的盒、边、底、影、
  transition、hover 与缩放规则，改为映射家族桥接槽（`--xh-log-scroll-to-end-trigger-size` / `-radius` / `-bg` / `-bg-hover` /
  `-border` / `-shadow` / `-fg` 使用者槽保留为第一参数）；材质由「`--xh-bg-surface-raised` + `--xh-border-default` +
  `--xh-elevation-raised`」改为角落浮钮族的 frosted 四件套（`--xh-material-frosted-bg / -border / -shadow / -backdrop`，
  字色 `--xh-material-frosted-fg`；raised 只给 Card 与可抬起部件）。`--xh-log-icon-size` 从 root 移到回底钮上，缺省由
  `--xh-glyph-size-text` 改为家族 xs 档字形 `--xh-_action-profile-glyph-size`（16px）。默认外观变化：悬停由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下换面到 `--xh-bg-subtle-hover`（200）并保留
  0.97 缩放；粗指针热区与禁用面改由家族给。

  **json-viewer 三端不再渲染自绘滚动条，分支行补按压换面，图标改 md 档。** 树档 / 原文档容器是页内结构容器
  （与 Tree 同类），真源 §6.6 把自绘条只给浮层与定高小列表：Vue / React / Web Components 删除 `useScrollbars` /
  `ScrollbarsController` 接线，root 下不再挂 `[data-scope="scrollbar"]` 节点、`tree` / `text` 不再带 `data-xh-scrollbar`，
  两档容器走 reset 层的原生细条（依赖 `[data-scope][data-part]` 节点或作者容器的 `data-xh-scroll`）；皮肤删除 root 上的
  `--xh-scrollbar-track-bg: transparent` 死声明与 `position: relative`。以「root 下有条子」为前提的 DOM 查询与样式需改。
  面的写法收敛：`tree` / `text` / `empty` 三块面直接写 `--xh-json-viewer-border` → `--xh-border-default`、
  `--xh-json-viewer-bg` → `--xh-bg-surface`，新增 `--xh-json-viewer-shadow`（缺省 `none`），subtle / ghost 两档改由
  root 的 `data-variant` 向三块面下发透明边与底（此前经私有槽 `--xh-_json-viewer-border` / `-bg` 中转，外观逐值不变）。
  分支行 `branch-control` 新增按下换面 `--xh-json-viewer-row-bg-active`（缺省 `--xh-bg-subtle-hover`，白底承载 hover 100 →
  pressed 200，集合行不允许零反馈）。`--xh-json-viewer-icon-size` 缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md`
  并随 `data-size` 换档（sm 16 / md 20 / lg 24；展开箭头的兜底字形随之）。

  **tool-call 根面改 border-default 描边去 raised 落影，开关接入 Action Control disclosure-trigger 档，退场改 exit 曲线。**
  `--xh-tool-call-border` 缺省由 `--xh-border-subtle` 改为 `--xh-border-default`、`--xh-tool-call-shadow` 缺省由
  `--xh-elevation-raised` 改为 `none`（静态内容面 = 描边 + `--xh-bg-surface` + 无影；subtle 档随之无影；语气色条叠写时
  以 `0 0 0 transparent` 零影占位）；审批位与详情区的内部分隔线从 `--xh-tool-call-border` 拆出新槽 `--xh-tool-call-divider`
  （缺省 `--xh-border-subtle`），此前一把 `--xh-tool-call-border` 同时改根边与分隔线的作者需再写 `--xh-tool-call-divider`。
  connect 在 trigger 上投影 `data-xh-action-control` / `profile="disclosure-trigger"` / `variant="ghost"` / `display="always"` /
  `size`（随 `size`，缺省 md）；皮肤删除开关自写的盒、底、字体、transition、hover / 缩放 / disabled 规则，改为映射家族桥接槽
  （`--xh-tool-call-px` / `-py` / `-font-size` / `-trigger-gap` / `-trigger-fg` / `-trigger-bg-hover` / `-trigger-radius` 使用者槽
  保留为第一参数，内衬沿用卡片档位），subtle 档根面作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`。
  `--xh-tool-call-icon-size` 在 root 上的缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md`，开关内的指示符改按家族档字形取值。
  详情区收起动画的曲线由 `--xh-motion-ease-enter-strong` 改为 `--xh-motion-ease-exit`（§9.4 退场 exit 档）。默认外观变化：
  outline 档悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下由整条缩放 0.97 改为只换面到
  `--xh-bg-subtle-hover`（200）；subtle 档悬停 200 / 按下 300；开关最小高度取 md 档 `--xh-control-h-md`（36px，此前随内容约
  33px），行内文字行高改 `--xh-leading-none`；粗指针热区与禁用面改由家族给。

  **reasoning 淡底面去 raised 落影，outline 档改 border-default 描边，开关接入 Action Control disclosure-trigger 档。**
  `--xh-reasoning-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`（缺省 subtle 淡底面无影；语气色条叠写时以
  `0 0 0 transparent` 零影占位），outline 档 `--xh-reasoning-border` 缺省由 `--xh-border-subtle` 改为 `--xh-border-default`
  （静态内容面 = 描边 + `--xh-bg-surface` + 无影）。connect 在 trigger 上投影 `data-xh-action-control` /
  `profile="disclosure-trigger"` / `variant="ghost"` / `display="always"` / `size`（随 `size`；不写时取 sm，与皮肤缺省字号
  `--xh-control-font-sm` 同档）；皮肤删除开关自写的盒、底、字体、transition、hover / 缩放 / disabled 规则，改为映射家族桥接槽
  （`--xh-reasoning-px` / `-py` / `-font-size` / `-trigger-gap` / `-trigger-fg` / `-trigger-bg-hover` / `-trigger-radius`
  使用者槽保留为第一参数，内衬沿用本组件档位），缺省 subtle 根面作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`
  （200 → 300），outline / ghost 档改回白底阶梯（100 → 200）。`--xh-reasoning-icon-size` 在 root 上的缺省由
  `--xh-glyph-size-text` 改为按 `data-size` 换档（缺省与 sm 档 `--xh-glyph-size-sm` 16px、md 20px、lg 24px，此前 1em），
  与开关的家族档位同步。
  默认外观变化：按下由整条缩放 0.97 改为只换面到 `--xh-bg-subtle-active`（300）；开关最小高度取 sm 档 `--xh-control-h-sm`
  （32px），行内文字行高改 `--xh-leading-none`；开关字色三态停在 `--xh-fg-muted`；粗指针热区与禁用面改由家族给。

  **approval 根面改 border-default 描边去 raised 落影，授权行接入 Action Control row 档，两颗钮接入 text 档。**
  `--xh-approval-border` 缺省由 `--xh-border-strong` 改为 `--xh-border-default`（语气色边只在作者打了 `tone` 时染上，
  拆成独立的 `[data-tone]` 规则）、落定后 `--xh-approval-border-settled` 缺省由 `--xh-border-subtle` 改为
  `--xh-border-default`、`--xh-approval-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`（静态内容面 = 描边 +
  `--xh-bg-surface` + 无影；subtle 档随之无影）。connect 在 item 上投影 `data-xh-action-control` / `profile="row"` /
  `variant="ghost"` / `display="always"` / `size`，在 approve-trigger 上投影 `profile="text"` / `variant="solid"`、在
  deny-trigger 上投影 `profile="text"` / `variant="outline"`（档位随 `size`，缺省 md）；两颗钮新增 `data-disabled`
  （落定时两颗都投，必选项没勾满时只投批准；判定在途仍只走 `data-loading` + `aria-disabled`，家族给在途面）。
  皮肤删除授权行与两颗钮自写的盒、底、边、字体、transition、hover / 缩放 / disabled 规则，改为映射家族桥接槽
  （`--xh-approval-item-*`、`--xh-approval-action-*`、`--xh-approval-approve-*`、`--xh-approval-deny-*` 使用者槽保留为
  第一参数）；subtle 档根面作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`。默认外观变化：授权行悬停由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下由整行缩放 0.97 改为只换面到
  `--xh-bg-subtle-hover`（200），行最小高度取 row 档 `--xh-control-h-md`（36px，此前随内容约 29px），行内文字行高由 UA
  `normal` 改为 `--xh-leading-normal`（皮肤在 item 上写正文行高，不吃家族单行档）；批准钮按下同时换底到 `--xh-bg-brand-active`、
  必选项没勾满时的置灰底 `--xh-approval-approve-bg-off`
  缺省由 `--xh-bg-muted` 改为 `--xh-bg-subtle`；拒绝钮悬停由 200 改为 100、按下换面 200 并浮出 `--xh-border-control-hover`
  描边，落定后的描边 `--xh-approval-deny-border-off` 缺省由 `--xh-border-default` 改为 `--xh-border-subtle`（家族 outline
  禁用面）。标题字重 `--xh-approval-title-font-weight` 缺省由 `--xh-text-label-weight`（500）改为
  `--xh-font-weight-semibold`（600），说明行高由 `--xh-text-body-leading` 改为 `--xh-leading-normal`。connect 在
  approve-trigger 上与根同值投影 `data-tone`（与 Button 同构）：家族的深色 solid 规则只看触发器自身的 `data-tone`，此前
  暗色下批准钮的实心面会落回品牌色，现在亮暗两态都随 `tone` 取语气色。
  `--xh-approval-icon-size` 缺省由 `--xh-glyph-size-text` 改为按 `data-size` 换档（sm 16 / md 20 / lg 24），勾选记号里的勾
  改按指示符盒比例量（0.75 盒宽），新增 `--xh-approval-indicator-icon-size` 覆盖它；在途圆环的圆角由 `--xh-shape-pill`
  改为 `--xh-shape-circle`（正方盒取圆）。

  **question-flow 根面改 border-default 描边去 raised 落影，选项行接入 Action Control row 档，四颗钮接入 icon / text 档。**
  `--xh-question-flow-border` 缺省由 `--xh-border-subtle` 改为 `--xh-border-default`、`--xh-question-flow-shadow` 缺省由
  `--xh-elevation-raised` 改为 `none`（静态内容面 = 描边 + `--xh-bg-surface` + 无影；subtle 档随之无影），三档形态改由
  `data-variant` 规则直接写底与边（此前经私有槽中转，outline / subtle / ghost 观感逐值不变）。connect 在 item 上投影
  `data-xh-action-control` / `profile="row"` / `variant="ghost"`，在 prev-trigger / next-trigger 上投影 `profile="icon"` /
  `variant="ghost"` / `size="xs"`（24px 方格），在 skip-trigger 上投影 `profile="text"` / `variant="ghost"`、在 submit-trigger 上
  投影 `profile="text"` / `variant="solid"`（档位随 `size`，缺省 md）；四颗钮新增 `data-disabled`（与原生 `disabled` 同步，
  家族按它给禁用面）。皮肤删除选项行与四颗钮自写的盒、底、边、字体、transition、hover / 缩放 / disabled 规则，改为映射家族
  桥接槽（`--xh-question-flow-item-*`、`-step-*`、`-action-*`、`-skip-*`、`-submit-*` 使用者槽保留为第一参数）；subtle 档
  根面作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`。默认外观变化：选项行、翻页钮与跳过钮悬停由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下换面到 `--xh-bg-subtle-hover`（200）——选项行
  只换面不再缩放，行最小高度取 row 档 `--xh-control-h-md`（36px，此前随内容约 29px），行内文字行高仍是
  `--xh-leading-normal`（皮肤在 item 上写回正文行高，不吃家族单行档）；
  翻页钮字号取 xs 档 `--xh-control-font-sm`（箭头字形仍按根上的 `--xh-question-flow-icon-size` 量）；提交钮答不动时的置灰底
  `--xh-question-flow-submit-bg-off` 缺省由 `--xh-bg-muted` 改为 `--xh-bg-subtle`。题干字重 `--xh-question-flow-prompt-font-weight`
  缺省由 `--xh-text-label-weight`（500）改为 `--xh-font-weight-semibold`（600）。单选记号盒的圆角
  `--xh-question-flow-indicator-radius-single` 缺省由 `--xh-shape-pill` 改为 `--xh-shape-circle`（正方盒取圆）；记号盒里的勾
  `--xh-question-flow-indicator-icon-size` 缺省由 `--xh-glyph-size-text` 改为按盒比例量（0.75 盒宽）。connect 在
  submit-trigger 上与根同值投影 `data-tone`（与 Button 同构）：家族的深色 solid 规则只看触发器自身的 `data-tone`，此前
  暗色下提交钮的实心面会落回品牌色，现在亮暗两态都随 `tone` 取语气色。

  **message-feed 回底钮接入 Action Control floating 档并改 frosted 四件套，粘底视口补稳定滚动槽。** connect 在
  scroll-to-end-trigger 上投影 `data-xh-action-control` / `profile="floating"` / `variant="ghost"` / `display="always"` /
  `size="xs"`（`--xh-control-box-sm` 32px 正方盒，与此前 `--xh-control-h-sm` 同尺寸）；皮肤删除回底钮自写的盒、边、底、影、
  transition、hover / 缩放规则，改为映射家族桥接槽（`--xh-message-feed-scroll-to-end-trigger-*` 使用者槽保留为第一参数），
  材质由 raised 三件（`--xh-border-default` + `--xh-bg-surface-raised` + `--xh-elevation-raised`）改为 frosted 四件套
  （`--xh-material-frosted-bg` / `-border` / `-shadow` / `-backdrop`，字色 `--xh-material-frosted-fg`；角落浮钮族与
  log / back-top 同档）。默认外观变化：悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下
  缩放并换面到 `--xh-bg-subtle-hover`（200）；`--xh-message-feed-icon-size` 从 root 移到回底钮，缺省由 `--xh-glyph-size-text`
  改为家族 xs 档字形 `--xh-_action-profile-glyph-size`（16px）。viewport 新增 `scrollbar-gutter: stable`（带 `data-xh-scrollbar`
  的容器除外）：流式视口的内容高度一直在变，原生条出现与消失时不再推动文字，右侧常留一条条宽的空道。

  **accordion outline 根面补 border-default 描边，标题栏接入 Action Control disclosure-trigger 档；collapsible 触发器同档接入。**
  accordion 的 outline 档新增使用者槽 `--xh-accordion-border`（缺省 `--xh-border-default`，1px 描边；此前只有底无边），
  与条与条之间的分隔线槽 `--xh-accordion-item-border` 各管各的；subtle 档补一圈透明边位（三档几何一致）并作为淡底承载面
  下发 `--xh-action-host-bg-hover / -pressed`（200 → 300）。两家的 connect 在 trigger 上投影 `data-xh-action-control` /
  `profile="disclosure-trigger"` / `variant="ghost"` / `display="always"` / `size`（随 `size`，缺省 md）；皮肤删除触发器自写的
  盒、底、边、字体、transition、hover / 缩放 / disabled 规则与三档私有槽，改为映射家族桥接槽（`--xh-accordion-trigger-*` /
  `--xh-collapsible-trigger-*` 使用者槽保留为第一参数，三档 gap / 高度 / 内衬 / 字号取家族 disclosure-trigger 档，与迁移前逐值
  相同）。默认外观变化：悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下由整条缩放 0.97 改为
  只换面到 `--xh-bg-subtle-hover`（200）；展开态的标题栏不再排除悬停换面（open 与家族 hover 同档中性，字色仍走
  `-fg-open`）；粗指针热区与禁用面改由家族给。指示器转向由 `--xh-motion-duration-micro` 改为 `--xh-motion-duration-enter`
  （与正文展开同档）；`--xh-accordion-icon-size` / `--xh-collapsible-icon-size` 在 root 上的缺省由 `--xh-glyph-size-text` 改为
  `--xh-glyph-size-md`，触发器内的指示符改按家族档字形取值（sm 16 / md 20 / lg 24）。

  **toolbar outline 改 border-default 描边去 raised 落影，条目接入 Action Control text 档，选中字色改淡底前景。**
  outline 档由「边宽 0 + `--xh-elevation-raised` 落影」改为 `--xh-border-default` 1px 描边 + `--xh-bg-surface` + 无影
  （`--xh-toolbar-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`，静态内容面 = 描边 + surface 底 + 无影）；subtle 档
  补一圈透明边位（与 outline 同一几何）并作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`（200 → 300）。
  connect 在 item 上投影 `data-xh-action-control` / `profile="text"` / `variant="ghost"` / `display="always"` / `size`（随
  `size`，缺省 md）；皮肤删除条目自写的盒、底、边、字体、transition、hover / 缩放 / disabled 规则与分组内的重复三态规则，
  改为映射家族桥接槽（`--xh-toolbar-item-*` 使用者槽保留为第一参数），分组作为淡底承载面下发 host 槽。`aria-pressed`
  选中态的字色 `--xh-toolbar-item-fg-pressed` 缺省由 `--xh-fg-brand-strong` 改为 `--xh-fg-on-brand-subtle`（无滑块开关 =
  品牌淡底 + 淡底前景，§7.3），新增 `--xh-toolbar-item-bg-pressed-active`（缺省 `--xh-bg-brand-subtle-active`）作为选中
  段的按下面（12% → 20% → 28%）。默认外观变化：ghost 根上散落的条目悬停由 `--xh-bg-subtle-hover`（200）改为
  `--xh-bg-subtle`（100，白底承载），按下换面到 `--xh-bg-subtle-hover`（200）并缩放 0.97；分组内条目悬停 200 / 按下 300
  且按下同样缩放（此前分组内不缩放）；条目改为定高盒（`block-size` 取档位，此前 `min-block-size`），
  边由 0 改为 1px 透明边位（与 Button 同构，border-box 下总高不变）。

  **page-header outline 描边改 border-default，subtle 补透明边位，标题字重走标题档令牌。** `--xh-page-header-border`
  在 outline 根面上的缺省由 `--xh-border-subtle` 改为 `--xh-border-default`（静态内容面 = 描边 + `--xh-bg-surface` + 无影；
  ghost 贴底 `split` 那条分隔线仍缺省 `--xh-border-subtle`）；subtle 档补一圈透明边位，与 outline 同一几何。
  `--xh-page-header-title-font-weight` 缺省由字重原语 `--xh-font-weight-semibold` 改为标题档令牌 `--xh-text-heading-3-weight`
  （同为 600，观感不变）。

  **layout 覆盖档侧栏改 sheet 三件套，折叠把手接入 Action Control text 档。** `data-presentation="sheet"` 的侧栏由只有
  `--xh-elevation-sheet` 落影改为 sheet 三件套：`--xh-layout-sider-bg` 在这一档的缺省由 `--xh-bg-subtle` 改为
  `--xh-material-elevated-bg`、`--xh-layout-sider-shadow` 缺省由 `--xh-elevation-sheet` 改为 `--xh-material-elevated-shadow`，
  并在贴着内容那一侧新描一条 `--xh-layout-border`（这一档缺省 `--xh-material-elevated-border`；`placement="end"` 时描在
  行首侧）；占位档的侧栏不变。connect 在 sider-trigger 上投影 `data-xh-action-control` / `profile="text"` / `variant="ghost"` /
  `display="always"` / `size="sm"`（把手是一枚装着文字的小档按钮，几何与此前的 `--xh-control-h-sm` / `--xh-control-px-sm` 逐值
  相同）；皮肤删除把手自写的盒、底、边、字体、transition、hover / 缩放规则，改为映射家族桥接槽（`--xh-layout-sider-trigger-*`
  使用者槽保留为第一参数）；占位档侧栏作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`，覆盖档侧栏换成 elevated
  白底后把阶梯写回 100 / 200。默认外观变化：把手摆在顶栏等白底上时悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`
  （100），按下换面到 `--xh-bg-subtle-hover`（200）；摆进占位档侧栏时仍是 200 / 300，摆进覆盖档侧栏时同白底 100 / 200；
  把手字号由 `--xh-text-secondary-size` 改为家族 sm 档 `--xh-control-font-sm`（同为 13px）。

  **descriptions subtle 补透明边位，标签与取值的间距改 space-2。** subtle 档补一圈 `--xh-stroke-thin` 透明边位，与
  outline 同一边宽（淡底面 = `--xh-bg-subtle` + 透明边位 + 无影）；outline 档仍是 `--xh-border-default` 描边 +
  `--xh-bg-surface` + 无影，网格线 `--xh-border-subtle` 只作内部分隔。标签是每一格的集合标题（14 / 500 /
  `--xh-fg-muted`），叠着排时与取值的间距 `--xh-descriptions-pair-gap` 缺省由 `--xh-space-1`（4px）改为
  `--xh-space-2`（8px，§6.4 集合标题与集合的间距）；sm 档此前继承 md 的 4px，现同为 8px，lg 档不变。标签在左时的
  列间距不变。

  **list subtle 补透明边位，淡底档里的 hoverable 条目悬停抬到 200。** subtle 档补一圈 `--xh-stroke-thin` 透明边位，与
  outline 同一几何（淡底面 = `--xh-bg-subtle` + 透明边位 + 无影）；outline 档仍是 `--xh-border-default` 描边 +
  `--xh-bg-surface` + 无影，`split` 分隔线 `--xh-border-subtle` 只作内部分隔。`--xh-list-item-bg-hover` 的缺省改经根上的
  私有槽 `--xh-_list-item-bg-hover` 下发：白底 / ghost / outline 仍是 `--xh-bg-subtle`（100），subtle 档的根把它抬到
  `--xh-bg-subtle-hover`（200，§7.2 坐在淡底上的条目按承载面取阶梯；此前与淡底同色，悬停看不出来）。皮肤体积
  基线 list.css 3517 → 3883 字节：涨在 subtle 档的透明边位、根上的悬停面私有槽与淡底档对它的覆盖。

  **kbd 字号改次级标注档 12px。** `--xh-kbd-font-size` 缺省由 `--xh-text-label-size`（14px）改为
  `--xh-text-caption-size`（12px，§6.4 快捷键属次级标注）；键帽高 `--xh-space-6`（24px）、最小宽 24px、control 4px 圆角、
  subtle 材质（透明边位 + `--xh-bg-subtle` + 无影）与 `light` 档的透明底都不变，单行行高 `--xh-leading-none` 随字号缩到
  12px，键帽内的字在 24px 盒里仍居中。

  **tag 改胶囊。** `--xh-tag-radius` 缺省由 `--xh-shape-control`（4px）改为 `--xh-shape-pill`（§6.3 pill 只给状态 chip 与
  一维对象，Tag 是状态 chip），四种形态与三档尺寸同一身份；关闭钮 `--xh-tag-close-radius` 仍是 `--xh-shape-inset`
  （随文标记档的 16px 正方盒，与 checkbox 系方框同档，内层圆角不越过外层胶囊）。缺省 subtle 档仍是 soft 材质
  （`--xh-material-soft-border / -bg / -shadow`，§8 登记消费者），outline 描边 `--xh-border-default`、solid / ghost 不变。
  波及复用 tag 皮肤的 select 多选标签、tags-input 条目与 tag-group 成员：它们的默认圆角一并由 4px 变为胶囊；以
  `--xh-tag-radius` 覆盖过的作者不受影响。

  **statistic 涨跌箭头改按字形档取尺。** root 新增使用者槽 `--xh-statistic-icon-size`（映射 `--xh-icon-size`），缺省
  `--xh-glyph-size-sm`（16px，跟着前后缀那一档 14px 字走），lg 档抬到 `--xh-glyph-size-md`（20px）；趋势箭头的兜底字形
  与作者塞进 trend 的图标读同一把尺（此前箭头 `--xh-glyph-size-text` 随文 1em ≈ 14px，作者图标落 `--xh-icon-size` 缺省
  20px，两者不一致）。标签 / 数值 / 前后缀 / 涨跌的字号、字重与颜色不变，无壳无形状。

  **timeline 说明改说明档 13px。** `--xh-timeline-description-font-size` 缺省由 `--xh-text-body-size`（14px）改为
  `--xh-text-secondary-size`（13px，§6.4 说明 / helper 档：13 / `--xh-fg-muted` / `--xh-leading-normal`），字色与行高本就在档上；
  条目标题仍是 `--xh-text-label-weight` 500（它是每条事件的标题，不是 Surface 面板标题），label / time 的 12px 次级标注、
  圆点 circle 与连线 pill 的身份、tone 圆点的 `--xh-fg-muted` 兜底都不变。

  **badge 圆点档改取 circle。** `indicator[data-dot]` 新增使用者槽 `--xh-badge-dot-radius`，缺省 `--xh-shape-circle`
  （§6.3 宽高同槽的正方盒必须取 circle，不得用胶囊冒充圆）；此前圆点档沿用计数档的 `--xh-badge-radius`（`--xh-shape-pill`
  9999px），在 6 / 8 / 10px 的正方盒上画出的仍是圆，像素不变，但作者按圆点覆盖圆角时只能改动计数档那一槽。计数档的
  胶囊身份、`--xh-badge-ring` 切边环、13 / 500 字形与三档尺寸都不变。check-shape-scale 身份表新增
  `badge:indicator[data-dot]=circle`。

  **timer 起停钮接入 Action Control text outline 档，去抬升，阶梯改 100 / 200。** connect 在 control 上投影
  `data-xh-action-control` / `profile="text"` / `variant="outline"` / `display="always"` / `size`（随 `size` 取
  sm / md / lg，缺省 `md`，钮高 32 / 36 / 40px 与此前一致）。皮肤 `@import` 家族 action-control，删除起停钮自写的盒、底、
  边、transition、hover / active / 缩放 / focus-visible / `:disabled` 规则与粗指针 `::before` 外扩，改为映射家族桥接槽
  （`--xh-timer-control-h` / `-px` / `-gap` / `-radius` / `-bg` / `-bg-hover` / `-bg-active` / `-bg-disabled` / `-fg` /
  `-border` / `-border-hover` / `-border-focus` / `-border-disabled` / `-shadow-hover` / `-shadow-active` 使用者槽全部保留为
  第一参数），只留 `--xh-text-label-size` 字号与 `--xh-text-label-weight` 字重；新增使用者槽 `--xh-timer-icon-size`
  （映射 `--xh-icon-size`，缺省按档取 `--xh-_action-profile-glyph-size` 16 / 20 / 24px，作者塞进钮里的图标随档取尺）。
  默认外观变化：静息底由 `--xh-bg-surface` 改为透明（描边仍 `--xh-border-control`、control 圆角、无影）；悬停由
  `--xh-bg-subtle-hover`（200）+ `--xh-elevation-raised` 抬升改为 `--xh-bg-subtle`（100）+ `--xh-border-control-hover`、
  不抬升（§8 raised 只给 Card 与可抬起部件）；按下由 `--xh-bg-subtle-active`（300）改为 `--xh-bg-subtle-hover`（200）
  （白底承载阶梯），0.97 按压与 120 / 200ms 节奏不变；焦点边不再随 `--xh-_tone`，由家族给中性边 + `--xh-ring-focus`
  焦点环（§7.2.5）；粗指针热区由家族外扩到 44px；禁用面由家族按 `data-disabled` 给（透明底 + `--xh-fg-disabled` +
  `--xh-border-subtle`），作者直接写原生 `disabled` 的钮不再有专属禁用面（Headless 未定义该状态）。

  **tabs 按下改为只换面，segment 档选中标签改白色抬起面并补描边，line 档悬停 / 按下改字色三步。** 标签是铺开的一段
  （§9.2 Tabs trigger 归行级），皮肤删除 `:active` 的 0.97 缩放与 transition 里的 `scale` 项，按下改为按形态换面：`card`
  坐在画布上，悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）；`segment`
  坐在淡底轨道里，悬停 200、按下 `--xh-bg-subtle-active`（300），标签带作为淡底承载面向内下发 `--xh-action-host-bg-hover / -pressed`；选中标签不叠按下面（§7.3 有滑块开关无叠加态）。新增使用者槽 `--xh-tabs-trigger-bg-pressed`（缺省按形态取
  私有槽）与 `--xh-tabs-trigger-fg-pressed`（line 档，缺省 `--xh-_tabs-accent-text`）。`line` 档无底，悬停与按下只换前景：
  `--xh-tabs-trigger-fg-hover` 缺省由 `--xh-_tabs-accent-text` 改为 `--xh-fg-default`，静息 muted → 悬停 default → 按下与
  当前页 `--xh-fg-brand-strong` 三步各一档（此前悬停即品牌字色，按住与悬停无可见差别）；当前页补 `--xh-font-weight-medium`
  字重（新增槽 `--xh-tabs-trigger-font-weight-active`，与静息 `--xh-text-label-weight` 同为 500，像素不变）。`segment` 档
  （§7.3 有滑块开关）：选中标签的底由 `--xh-bg-surface` 改为 `--xh-bg-surface-raised`，补 `--xh-stroke-thin` 的
  `--xh-border-default` 描边（未选中标签带同宽透明边位，盒高不变），`--xh-elevation-raised` 影保留；标签带补一圈
  `--xh-stroke-thin solid transparent` 占位边（§8.3 淡底面 = subtle 底 + 透明边位 + 无影，`--xh-tabs-list-border` 在这一档也
  可覆盖它），标签带的盒因此各向外扩 1px。高对比档补按下通道（Highlight / HighlightText）。皮肤体积基线随三条新增规则
  （segment 标签带、segment 选中面、line 按下前景）重落。

  **segmented 轨道改透明占位边，滑块补 border-default 描边，按下改只换面。** 轨道是淡底面（§8.3）：`--xh-segmented-border`
  缺省由 `--xh-border-subtle` 改为 `transparent`（`--xh-bg-subtle` 底 + 同宽透明边位 + 无影，`--xh-border-subtle` 只作内部
  分隔），轨道作为淡底承载面向内下发 `--xh-action-host-bg-hover / -pressed`（200 → 300）。滑块 indicator 是有滑块开关的白色
  抬起面（§7.3）：底由 `--xh-bg-surface` 改为 `--xh-bg-surface-raised`，新增 `--xh-stroke-thin` 的 `--xh-border-default`
  描边（新增使用者槽 `--xh-segmented-indicator-border`；`data-tone` 档描边与实心语气底同色），`--xh-elevation-raised` 影保留；
  描边吃进连接层量出的盒里，滑块与段仍是同一块矩形。段是轨道里铺开的一段（§9.2）：删除 `:active` 的 0.97 缩放与 transition
  里的 `scale` 项，未选中段按下改为换到 `--xh-bg-subtle-active`（300，新增使用者槽 `--xh-segmented-item-bg-pressed`），选中段
  不叠按下面（有滑块开关无叠加态）；悬停 `--xh-bg-subtle-hover`（200）不变。高对比档补按下通道（Highlight / HighlightText）。

  **toggle-group 段接入 Action Control text 档，选中改品牌淡底前景，阶梯按承载面分档。** connect 在 item 上投影
  `data-xh-action-control` / `profile="text"` / `display="always"` / `size`（随 `size`，缺省 md）/ `variant`（随 `variant`，
  缺省 subtle）；皮肤 `@import` 家族 action-control，删除段自写的盒、底、边、transition、hover / active / disabled 规则与粗指针
  `::after` 外扩，改为映射家族桥接槽（`--xh-toggle-group-item-*` 使用者槽全部保留为第一参数），`--xh-action-scale-pressed: none`
  保住共边接缝（按下只换面）。选中段是无滑块开关（§7.3）：`--xh-toggle-group-item-fg-on` 缺省由 `--xh-fg-brand` 改为
  `--xh-fg-on-brand-subtle`，subtle / outline / ghost 三档选中后的悬停与按下面由 `--xh-bg-brand-subtle` 改为
  `--xh-bg-brand-subtle-hover` / `-active`（12% → 20% → 28%，此前选中段悬停与按下不换面），solid 仍是品牌实心；solid 选中段的
  焦点环改经 `--xh-action-ring-color-focus-visible` 灌 currentColor。阶梯按承载面（§7.2）：缺省 subtle 档的段坐在自己的淡底
  上，悬停 200 → 按下 300 不变；outline / ghost 的段坐在画布上，悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`
  （100）、按下由 `--xh-bg-subtle-active`（300）改为 `--xh-bg-subtle-hover`（200）。段改为定高盒并带 `min-inline-size`
  （与 Button 同构，text 档最小宽等于档位高度）；禁用段的光标由家族给 `not-allowed`。

  **radio-group 圆圈补悬停描边与按下换底，集合标题字号不随档、间距改 space-2。** 整行是命中区、回执落在圆圈上（§9.2
  集合行不允许零反馈）：未选中且未校验失败的圆圈在整行悬停时描边升到 `--xh-border-control-hover`（新增使用者槽
  `--xh-radio-group-indicator-border-hover`），整行按下时圆圈换底到 `--xh-bg-subtle-hover`（200，白底承载，新增
  `--xh-radio-group-indicator-bg-pressed`），圆点与几何不动，禁用与只读的行不给回执，选中圈与失败圈保住各自的描边；高对比档
  按下把描边换成 Highlight。集合标题（§6.4）：`--xh-radio-group-label-font-size` 缺省由随档的 `--xh-control-font-*` 改为
  `--xh-text-label-size`（14px 不随 size），单行行高 `--xh-leading-none`，整组禁用时标题落 `--xh-fg-subtle`（新增
  `--xh-radio-group-label-fg-disabled`）；`--xh-radio-group-gap` 缺省由 `--xh-stack-gap-md`（16px）改为 `--xh-space-2`
  （8px），标题到集合与条目之间同为一档紧密关系。皮肤体积基线随新增的四条规则重落。

  **checkbox-group 删除 `variant`，方框改字段家族控制盒，按下补换底，集合标题间距与条目字号归位。** 破坏性：`variant`
  （`primary | secondary`）从 Headless `CheckboxGroupProps`、Vue / React props 与 `<xh-checkbox-group>` 的 `variant` attribute
  中删除，root 不再投影 `data-variant`；它只剩「收掉控制盒海拔」一件事，海拔退出后为空 API（未发布的
  checkbox-group-secondary-variant changeset 一并撤回；独立 Checkbox 的 `CheckboxVariant` 随其自身迁移处理）。方框是字段
  家族的控制盒（§8.3）：`--xh-checkbox-group-indicator-bg` 缺省由 `--xh-material-soft-bg` 改为 `--xh-bg-canvas`，删除顶光
  渐变、静息 `--xh-material-soft-shadow` 与悬停 `--xh-elevation-raised` 抬升（使用者槽 `--xh-checkbox-group-indicator-highlight`
  / `-shadow-hover` / `-shadow-pressed` / `-shadow-disabled` / `-shadow-readonly` 随之删除，`-shadow` 保留、缺省 `none`），悬停时
  未勾选方框描边由语气色改为 `--xh-border-control-hover`（勾中方框悬停不换描边）；按下保留 0.97 缩放并补换底：未勾选换到
  `--xh-bg-subtle-hover`（新增 `--xh-checkbox-group-indicator-bg-pressed`），勾中 / 半选换到 `--xh-_tone-active`（缺省
  `--xh-bg-brand-active`，新增 `--xh-checkbox-group-indicator-bg-checked-pressed`）；禁用面改 `--xh-border-default` +
  `--xh-bg-subtle` + `--xh-fg-disabled`（此前 `--xh-border-control` + `--xh-bg-muted`）。`--xh-checkbox-group-gap` 缺省由
  `--xh-stack-gap-md`（16px）改为 `--xh-space-2`（8px，§6.4 集合标题与集合）；条目与全选格文字改随 size 档
  （`--xh-checkbox-group-item-font-size` / `-select-all-trigger-font-size` 缺省由 `--xh-text-label-size` 改为
  `--xh-control-font-sm / md / lg`，与 checkbox 标签、radio-group 条目统一），全选格圆角由 `--xh-shape-control` 改为
  `--xh-shape-inset`（同值 4px，身份归位）；`--xh-icon-size` 缺省改按方框比例取字形（与 checkbox 同一把尺）。示例
  `checkbox-group/05-tone-size`（变体）改为 `05-size`（尺寸）。

  **checkbox 删除 `variant`，方框改字段家族控制盒，按下补换底，禁用改中性面。** 破坏性：`CheckboxVariant`（`primary | secondary`）类型与 `variant` prop 从 Headless `CheckboxSchema`、Vue / React props 与 `<xh-checkbox>` 的 `variant` attribute 中
  删除，root 不再投影 `data-variant`；它只剩「收掉控制盒海拔」一件事，海拔退出后为空 API（未发布的
  checkbox-secondary-variant changeset 一并撤回）。方框是字段家族的控制盒（§8.3）：
  `--xh-checkbox-bg` 缺省由 `--xh-material-soft-bg` 改为 `--xh-bg-canvas`，删除顶光渐变、静息 `--xh-material-soft-shadow` 与
  悬停 `--xh-elevation-raised` 抬升（使用者槽 `--xh-checkbox-highlight` / `-shadow-hover` / `-shadow-pressed` /
  `-shadow-disabled` / `-shadow-readonly` 随之删除，`-shadow` 保留、缺省 `none`），悬停时未勾选方框描边由语气色改为
  `--xh-border-control-hover`（勾中方框悬停不换描边）；按下保留 0.97 缩放并补换底：未勾选换到 `--xh-bg-subtle-hover`（新增
  `--xh-checkbox-bg-pressed`），勾中 / 半选换到 `--xh-_tone-active`（缺省 `--xh-bg-brand-active`，新增
  `--xh-checkbox-bg-checked-pressed`），按压选择器改 `:is(:active, [data-pressed])`；禁用不再只降 opacity，改为
  `--xh-border-default` 描边 + `--xh-bg-subtle` 底 + `--xh-fg-disabled` 字形（新增 `--xh-checkbox-bg-disabled` /
  `-border-disabled` / `-fg-disabled`），勾中的禁用方框同样退回中性面、勾由置灰色画出；禁用标签色
  `--xh-checkbox-label-fg-disabled` 缺省由 `--xh-fg-disabled` 改为 `--xh-fg-subtle`（§6.4 禁用标签统一）。标签文字保持随
  size 档取 `--xh-control-font-*`（与 checkbox-group 条目同一把尺）。示例 `checkbox/03-tone` 由变体改为语气六档。

  **switch 滑块改 raised 抬起面，按下补换底，禁用改中性面，标签字号随档。** 滑块是可拖起部件（§5.3，逐部件登记 raised）：
  `--xh-switch-thumb` 缺省由 `--xh-material-soft-bg` 改为 `--xh-bg-surface-raised`，`--xh-switch-thumb-border` 缺省由
  `--xh-material-soft-border` 改为 `--xh-border-default`，`--xh-switch-thumb-shadow` 缺省由 `--xh-material-soft-shadow` 改为
  `--xh-elevation-raised`，`--xh-switch-thumb-fg` 缺省改 `--xh-fg-default`；删除顶光渐变（`--xh-switch-thumb-highlight` 随之删除）
  与悬停抬升规则（静息即 raised，`--xh-switch-thumb-shadow-hover` 随之删除）。轨道是定尺控件（§9.1）：按下保留 0.97 缩放并补
  换底——未选中轨道静息已是 `--xh-bg-subtle-active`（300），中性阶梯无更深一档，按下缺省仍取轨道面（新增
  `--xh-switch-bg-pressed`，换面通道由滑块拉伸与压平投影承担），选中轨道换到 `--xh-_tone-active`（缺省 `--xh-bg-brand-active`，
  新增 `--xh-switch-bg-checked-pressed`），按压选择器改 `:is(:active, [data-pressed])`，高对比档按下把轨道 outline 换成
  Highlight。禁用不再只降 opacity：轨道改 `--xh-bg-subtle` 底 + `--xh-border-default` 内描边 + `--xh-fg-disabled` 前景（新增
  `--xh-switch-bg-disabled` / `-border-disabled` / `-fg-disabled`），滑块前景置灰（新增 `--xh-switch-thumb-fg-disabled`），
  选中的禁用轨道同样退回中性面、值由滑块位置读出。只读选中轨道 `--xh-switch-bg-checked-readonly` 缺省由 `--xh-bg-muted` 改为
  `--xh-bg-subtle-active`（与未选中轨道同一中性面，§7.2 交互态的底只从语义面派生）；焦点环改为除禁用外一律灌 currentColor。
  加载环圆角由 `--xh-shape-pill` 改为 `--xh-shape-circle`（正方盒取 circle，像素不变）。标签：
  `--xh-switch-label-font-size` 缺省由 `--xh-text-label-size` 改为随 size 档的 `--xh-control-font-sm / md / lg`（与 checkbox
  标签同形），新增 `--xh-switch-label-leading`（缺省 `--xh-leading-normal`，长文字可换行），禁用标签色
  `--xh-switch-label-fg-disabled` 缺省由 `--xh-fg-disabled` 改为 `--xh-fg-subtle`。

  **calendar-picker 今天改品牌环，格子与钮的阶梯按白底承载分档，按下补换底，年网格滚动链改 auto。** 今天退出品牌淡底
  （§7.3）：`--xh-calendar-picker-today-bg` 缺省由 `--xh-bg-brand-subtle` 改为 `transparent`，`--xh-calendar-picker-today-border`
  缺省由 `transparent` 改为 `--xh-fg-brand`（格子自带的 1px 透明边位画成品牌环），品牌字保留；今天的悬停不再另给品牌淡底
  （`--xh-calendar-picker-today-bg-hover` 删除），走普通格子的阶梯。格子、四颗翻页钮与标题钮坐在日历的白底上：悬停由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100），按下保留 0.97 缩放并补换底到 `--xh-bg-subtle-hover`（200，新增
  `--xh-calendar-picker-cell-bg-pressed` / `-nav-bg-pressed` / `-heading-trigger-bg-pressed`），选中格按下由 `--xh-bg-brand-hover`
  改为 `--xh-bg-brand-active`（§7.3 格状当前 pressed），按压选择器改 `:is(:active, [data-pressed])`，高对比档按下把边换成
  Highlight。不可用又选中的格由 `--xh-bg-muted` 改为 `--xh-bg-subtle` + `--xh-fg-disabled`（新增
  `--xh-calendar-picker-cell-bg-selected-disabled`）。快速选年的网格是页内结构容器（§6.6），删除
  `overscroll-behavior: contain`（嵌进 date-picker 浮层时由那份皮肤补）。翻页钮里的字形 `--xh-calendar-picker-icon-size` 缺省由
  `--xh-glyph-size-text` 改为 sm 档 `--xh-glyph-size-sm`（钮是 `--xh-control-h-sm` 见方的图标钮，§6.5）。

  **calendar-range-picker 今天改品牌环，格子与钮的阶梯按承载面分档，按下补换底，年网格滚动链改 auto。** 与 calendar-picker
  同构：`--xh-calendar-range-picker-today-bg` 缺省由 `--xh-bg-brand-subtle` 改为 `transparent`、`-today-border` 缺省由
  `transparent` 改为 `--xh-fg-brand`，今天的悬停不再另给品牌淡底（`-today-bg-hover` 删除），落在区间里的今天不再单独写透明底
  （环压在淡色带上）；格子、翻页钮与标题钮悬停 200 → 100、按下补换底 200 并保留缩放（新增 `-cell-bg-pressed` /
  `-nav-bg-pressed` / `-heading-trigger-bg-pressed`），端点按下由 `--xh-bg-brand-hover` 改为 `--xh-bg-brand-active`；区间中段的
  格坐在品牌淡底的轨道上，补悬停 `--xh-bg-brand-subtle-hover`（20%）与按下 `--xh-bg-brand-subtle-active`（28%，新增
  `-range-cell-bg-hover` / `-range-cell-bg-pressed`，§7.3 页内选中的叠加态）；按压选择器改 `:is(:active, [data-pressed])`，高对比档
  按下把边换成 Highlight；不可用又选中的格由 `--xh-bg-muted` 改为 `--xh-bg-subtle`（新增 `-cell-bg-selected-disabled`）；年网格删除
  `overscroll-behavior: contain`；翻页钮字形缺省改 `--xh-glyph-size-sm`。两份日历的日期格基础块、今天、选中、悬停与按下自此由
  check-family-parity 的「日历族」钉住同源。

  **pagination 四类格子接入 Action Control text 档，当前页经桥接槽画，面板补滚动隔离。** 上一页 / 下一页 / 页码 /
  省略位由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='text'` + `data-xh-action-variant='ghost'` +
  `data-xh-action-size`，盒型、三档几何、悬停 / 按下 / 禁用面、按压缩放与过渡改由家族配方给（§7.2 缺省中性；§9.1
  0.97 缩放并换底）：非当前页悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100）、按下由 `--xh-bg-subtle-active`
  （300）改为 `--xh-bg-subtle-hover`（200，画布承载阶梯）；使用者槽 `--xh-pagination-item-bg / -bg-hover / -bg-active / -fg / -item-h / -item-px / -item-min-size / -item-radius / -font-size` 改为映射到 `--xh-action-*` 桥接槽，名字与语义不变。当前页
  （§7.3 格状当前）三态与描边、顶高光改经桥接槽交给家族画（`--xh-pagination-item-shadow` 缺省由顶高光改为 `none`，高光
  走家族的 highlight 通道），环色改经 `--xh-action-ring-color-focus-visible` 灌 `currentColor`；省略位三态都压
  `--xh-pagination-ellipsis-trigger-fg`。摊开的页码面板补 `overscroll-behavior: contain`（浮层滚动面，§6.6），三端自绘条改传
  `size: 'sm'`（浮层 4px 档）。`--xh-pagination-icon-size` 缺省由 `--xh-glyph-size-text` 改为随档的 `--xh-glyph-size-sm / md / lg`
  （§6.5）。三端 computed 快照里格子多出家族给的 `gap`（单子节点，像素不变）与 `transition-property`。

  **file-upload 文件条目与禁用投放区的外边改 `--xh-border-default`。** `--xh-file-upload-item-border` 缺省由
  `--xh-border-subtle` 改为 `--xh-border-default`：条目是 `--xh-bg-surface` 底上带四边描边的列表卡面，§8.3 规定
  `--xh-border-subtle` 只作内部分隔线，根面外边一律 `--xh-border-default`。禁用的投放区外边同样由 `--xh-border-subtle`
  改为 `--xh-border-default`（§7.2 第 9 条：disabled = `--xh-border-default` + `--xh-bg-subtle` + `--xh-fg-disabled`，
  与独立 Checkbox / Switch 的禁用边一致）。

  **steps 禁用步骤的指示器描边改 `--xh-border-default`。** `--xh-steps-indicator-border-disabled` 缺省由 `--xh-border-subtle`
  改为 `--xh-border-default`（§7.2 第 9 条：disabled 外边一律 `--xh-border-default`，与独立 Checkbox / Switch 的禁用边一致；
  `--xh-border-subtle` 只作内部分隔线）。

  **tag 禁用标签的描边改 `--xh-border-default`。** `--xh-tag-border-disabled` 缺省由 `--xh-border-subtle` 改为
  `--xh-border-default`（§7.2 第 9 条：disabled 外边一律 `--xh-border-default`；`--xh-border-subtle` 只作内部分隔线）。

  **table 三颗勾选框的禁用描边改 `--xh-border-default`。** select-all-trigger / column-visibility-trigger / row-select-trigger
  禁用时的 `border-color` 由 `--xh-border-subtle` 改为 `--xh-border-default`（§7.2 第 9 条，与独立 Checkbox 的禁用边一致）。

  **transfer 内嵌勾选框的禁用描边改 `--xh-border-default`。** `--xh-transfer-checkbox-border-disabled` 缺省由 `--xh-border-subtle`
  改为 `--xh-border-default`（§7.2 第 9 条，与独立 Checkbox 的禁用边一致；`--xh-border-subtle` 只作内部分隔线）。

  **tree 内嵌勾选框的禁用描边改 `--xh-border-default`。** `--xh-tree-checkbox-border-disabled` 缺省由 `--xh-border-subtle`
  改为 `--xh-border-default`（§7.2 第 9 条，与独立 Checkbox 的禁用边一致；`--xh-border-subtle` 只作内部分隔线）。

  **color-picker 面板改 floating 实体面，自绘条走浮层 4px 档。** content 是取色面域 + 色相 / 透明度滑杆 + 通道输入的
  表单型多列面板，按 §8.4「含网格或多列的锚定面板 → floating」由 frosted 改为 floating：`--xh-color-picker-content-border`
  缺省由 `--xh-material-frosted-border` 改为 `--xh-border-default`、`-content-bg` 由 `--xh-material-frosted-bg` 改为
  `--xh-bg-surface`、`-content-fg` 由 `--xh-material-frosted-fg` 改为 `--xh-fg-default`、`-content-shadow` 由
  `--xh-material-frosted-shadow` 改为 `--xh-elevation-floating`；不再透景、不再画顶部边界光，`--xh-color-picker-content-backdrop`
  与 `--xh-color-picker-content-highlight` 两个槽删除。面板补 `overscroll-behavior: contain`（浮层滚动面，§6.6），三端自绘条
  改传 `size: 'sm'`（浮层 4px 档）。

  **checkbox 方框接入 Action Control icon 档。** root 由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='icon'` +
  `data-xh-action-variant='outline'` + `data-xh-action-display='always'` + `data-xh-action-size`（随 size，缺省 md），盒型、悬停 /
  按下 / 禁用面、0.97 缩放与换底、粗指针 44px 热区、焦点环与过渡改由家族配方给（§9.1「方框」）；边长仍按
  `--xh-control-indicator-sm / md / lg`（皮肤把 `--xh-action-visual-size` 钉在 16px 档），面按字段静息形态取值（canvas 底 +
  `--xh-border-control` 描边 + 无影，悬停只升描边、按下换到 200 档中性面，勾中按下换语气 active 档）。使用者槽
  `--xh-checkbox-bg / -bg-checked / -bg-pressed / -bg-checked-pressed / -bg-disabled / -border / -border-hover / -border-checked / -border-invalid / -border-disabled / -fg / -fg-disabled / -shadow / -radius` 名字与语义不变，改为映射到 `--xh-action-*`
  桥接槽。只读方框由映射钉回静息面：悬停不升描边、按下不缩放不换底。粗指针命中区改由家族 `::after` 外扩到 44px（此前皮肤自写
  14 / 16px 外扩）。三端 computed 快照里方框多出家族给的 `gap: 0`、控件字号 14px 与 `transition-property` 的 box-shadow / opacity。

  **switch 轨道接入 Action Control text 档。** root 由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='text'` +
  `data-xh-action-variant='outline'` + `data-xh-action-display='always'` + `data-xh-action-size`（随 size，缺省 md），按下 /
  禁用面、0.97 缩放与换底、粗指针 44px 热区、焦点环与过渡改由家族配方给（§9.1「轨道」）；轨道宽高仍按
  `--xh-switch-track-h-sm / md / lg` 算（皮肤钉 `--xh-action-visual-size` / `-min-inline-size`），边界仍由内描边经 shadow 通道画、
  border 宽度归零，滑块贴 inline-start（覆盖家族的居中排布）。悬停不换面（静息已是 300 档，阶梯只给按下）。使用者槽
  `--xh-switch-bg / -bg-checked / -bg-pressed / -bg-checked-pressed / -bg-checked-readonly / -bg-disabled / -border / -border-checked / -border-checked-readonly / -border-invalid / -border-disabled / -fg / -fg-checked / -fg-checked-readonly / -fg-disabled / -radius` 名字与语义不变，改经私有槽映射到 `--xh-action-*` 桥接槽。只读与提交中的手型经
  `--xh-action-cursor-*` 给（只读另钉按下不缩放不换底）。forced-colors 下按住的轨道由家族按压块换 Highlight 底，皮肤删自写的
  outline 换色。三端 computed 快照里轨道的边色由描边色改为 transparent（宽度本就为 0）、控件字号 14px、过渡多出
  border-color / opacity。

  **rating 星接入 Action Control icon 档。** item 由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='icon'` +
  `data-xh-action-variant='ghost'` + `data-xh-action-display='always'` + `data-xh-action-size='xs'`（24px 正方盒，与此前
  `--xh-control-action-size` 同尺寸），按下 / 禁用面、0.97 缩放与换底、焦点环与过渡改由家族配方给（§9.1「星」）。静息透明；
  悬停不换底——悬停预览由点亮的星形（`data-highlighted`）表达，再给盒换面是重复的通道；按下换到 200 档中性面。使用者槽
  `--xh-rating-item-fg / -fg-highlighted / -bg-pressed / -radius / -font-size` 名字与语义不变，改为映射到 `--xh-action-*` 桥接槽；
  只读由映射钉回静息面（不缩放、不换底、手型 default）。粗指针下星本身不外扩热区（五颗星密排，44px 热区会压住相邻的星并让
  半颗判定串到邻星），家族 icon 档 `::after` 的 44px 下限在本皮肤归零。forced-colors 下家族把悬停 / 按下的盒填成
  Highlight，会吞掉同为 Highlight 的点亮星形：皮肤把盒钉回 Canvas 底，字色仍按点亮与否取 GrayText / Highlight，按住画一圈
  Highlight 内环。三端 computed 快照里星多出家族的 1px 透明描边与 `gap: 0`，`color` 不再在过渡列表里（作者图标的点亮换色
  改为即时；皮肤字形的点亮仍走 `::after` 的 clip-path 过渡）。皮肤体积基线 rating.css 6675 → 7907，涨在桥接槽映射与
  forced-colors 补救。

  **steps 触发器接入 Action Control row 档，序号圆点改读宿主 host 槽换面。** trigger 由 Headless 投影 `data-xh-action-control` +
  `data-xh-action-profile=row` + `data-xh-action-variant=ghost` + `data-xh-action-display=always` +
  `data-xh-action-size`（随 `size`，缺省 md）：序号 + 标题 + 说明的整块内容行按 §9.2 归行级，悬停 / 按下 / 禁用面、手型、过渡与
  焦点环改由家族给，按下只换面不缩放；悬停 / 按下面改经桥接槽（`--xh-steps-trigger-bg-hover / -bg-pressed` 名字与缺省不变：
  坐画布走 100 → 200）。圆点是格状当前的标记（§7.3），但不是激活宿主，不投影配方：trigger 以 `--xh-action-host-bg-hover / -pressed`
  向内声明自己是圆点的承载面（圆点静息就坐在 `--xh-bg-subtle` 上，阶梯 100 → 200 → 300），圆点在 trigger 的悬停 / 按压选择器下
  读 host 槽的同一来源换面：悬停 200（`--xh-steps-indicator-bg-hover / -bg-completed-hover` 缺省来源改为喂给 host 槽的私有槽
  `--xh-_steps-host-bg-hover`）、按下 300（`--xh-steps-indicator-bg-pressed`，缺省来源 `--xh-_steps-host-bg-pressed`），当前步按下
  换语气 active 档（`--xh-steps-indicator-bg-current-pressed`，缺省 `--xh-_tone-active` / `--xh-bg-brand-active`），不缩放。
  三端 computed 快照里 trigger 多出家族的过渡列表、`user-select: none` 与透明描边色位。

  **table 四颗把手接入 Action Control icon 档，排序把手接入 row 档。** select-all-trigger / row-select-trigger /
  column-visibility-trigger 由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='icon'` +
  `data-xh-action-variant='outline'`，expand-trigger 投 `ghost`，sort-trigger 投 `row` + `ghost`；五者都带
  `data-xh-action-display='always'` 与 `data-xh-action-size`（随 size，缺省 md）。四颗把手的盒型、按下 / 禁用面、0.97 缩放与换底、
  焦点环与过渡改由家族配方给（§9.1「方框」），边长仍钉在 `--xh-control-indicator-size`；三颗勾选框按字段静息形态取值
  （空框由透明底改为 `--xh-bg-canvas` 底 + `--xh-border-control` 描边，与独立 Checkbox 同值），勾中实心品牌面按下派生
  `--xh-bg-brand-active`；禁用底由 `--xh-bg-muted` 改为 `--xh-bg-subtle`（§7.2 第 9 条）。排序把手按表头 host 槽下发的淡底阶梯
  悬停 200 / 按下 300 只换面不缩放，内距与最小高度归零（列头自己已给）；不可排序列的把手手型改为 not-allowed（家族禁用面）。
  使用者槽 `--xh-table-trigger-size / -radius / -bg-pressed / -bg-checked / -bg-checked-pressed / -border / -border-checked / -fg / -expand-fg / -sort-bg-hover / -sort-bg-pressed / -sort-gap` 名字与语义不变，改为映射到 `--xh-action-*` 桥接槽。
  粗指针下四颗把手不外扩热区（coarse-target 登记的密排存量），家族 `::after` 的 44px 下限在本皮肤归零；排序箭头字形的
  `::after` 钉回行内位置。三端 computed 快照里把手多出家族的 1px 透明描边（展开箭头）、`gap: 0`、`line-height` 与过渡列表。

  **transfer 全选格接入 Action Control text 档。** select-all-trigger 由 Headless 投影 `data-xh-action-control` +
  `data-xh-action-profile='text'` + `data-xh-action-variant='ghost'` + `data-xh-action-display='always'` +
  `data-xh-action-size='xs'`：它是「方框 + 文案」的整行命中区（§9.2），悬停 / 按下 / 禁用面与过渡改由家族配方给
  （白底承载 hover 100 → pressed 200），按下只换面不缩放；盒随内容收宽、高度由内容高改为 xs 档的 24px 命中地板
  （16px 方框居中其间），text 档的内距与最小宽度归零。使用者槽 `--xh-transfer-select-all-gap / -radius / -bg-hover / -bg-pressed / -fg / -font-size` 名字与语义不变，改为映射到 `--xh-action-*` 桥接槽。三端 computed 快照里全选格多出家族的
  1px 透明描边与过渡列表。

  **calendar-picker 翻页钮、标题钮与日期格接入 Action Control。** prev-year / prev / next / next-year 四颗方向钮由 Headless 投影
  `data-xh-action-control` + `data-xh-action-profile='icon'` + `data-xh-action-variant='ghost'` + `data-xh-action-size='sm'`
  （32px 正方盒），heading-year / heading-month 两颗标题钮与 cell-trigger 投 `text` + `ghost` + `sm`，都带
  `data-xh-action-display='always'`；悬停 / 按下 / 禁用面、0.97 缩放与换底、焦点环与过渡改由家族配方给（§9.1「日期翻页按钮、日历格」；
  §4.1 格状当前）。日期格几何仍由网格给（家族的固定高归 auto，宽由等分轨道、高按 aspect-ratio），今天 / 选中 / 邻月 / 不可用
  经三支私有槽或桥接槽三态换值；标题钮悬停只换字色不换底，到顶那层手型 default 且不换面；只读日视图的格手型 default。
  使用者槽 `--xh-calendar-picker-nav-size / -nav-radius / -nav-bg / -nav-bg-hover / -nav-bg-pressed / -nav-fg / -nav-fg-hover / -heading-trigger-px / -heading-trigger-radius / -heading-trigger-bg-pressed / -heading-trigger-fg-hover / -heading-fg / -heading-font-size / -cell-size / -cell-radius / -cell-bg-hover / -cell-bg-pressed / -cell-fg / -cell-fg-outside / -cell-font-size / -today-bg / -today-border / -today-fg / -cell-bg-selected / -cell-bg-selected-active / -cell-bg-selected-disabled / -cell-fg-selected`
  名字与语义不变，改为映射到 `--xh-action-*` 桥接槽。粗指针下铺满整格的命中区 `::after` 钉回原几何（家族 text 档用它扩热区）。
  三端 computed 快照里方向钮的 UA 内距 6px 归 0、字号取 sm 档 13px、过渡列表随家族。

  **calendar-range-picker 翻页钮、标题钮与日期格接入 Action Control。** 与 calendar-picker 同构：四颗方向钮投 icon ghost sm、
  两颗标题钮与 cell-trigger 投 text ghost sm。区间中段的格经私有槽把悬停 / 按下换到品牌淡底阶梯（20% / 28%，§7.3 页内选中的
  叠加态），区间两端与单选的选中格重写桥接槽三态（实心品牌、按下 brand-active），邻月的区间格钉回透明底与透明边，不可用格映射
  置灰字与置灰底，只读日视图的格手型 default。使用者槽名字与语义不变，改为映射到 `--xh-action-*` 桥接槽；
  check-family-parity 的「日历族」改比日期格基础块、今天换的三支私有槽与选中格重写的桥接槽（两份皮肤不再各写 :hover / :active）。
  三端 computed 快照里方向钮的 UA 内距归 0、字号取 sm 档、过渡列表随家族。

  **checkbox-group 条目与全选格接入 Action Control row 档，方框改读宿主桥接槽换面、不再缩放。** item 与 select-all-trigger 由
  Headless 投影 `data-xh-action-control` + `data-xh-action-profile='row'` + `data-xh-action-variant='ghost'` +
  `data-xh-action-display='always'` + `data-xh-action-size='xs'`：整行是「方框 + 文案」的行级命中区（§9.2），悬停 / 按下 / 禁用面、
  手型、过渡与焦点环由家族给，按下只换面不缩放；行自己坐画布走 hover 100 → pressed 200（新增使用者槽
  `--xh-checkbox-group-item-bg-hover / -bg-pressed`、`--xh-checkbox-group-select-all-trigger-bg-hover / -bg-pressed`，缺省
  `--xh-bg-subtle` / `--xh-bg-subtle-hover`），同时以 `--xh-action-host-bg-hover / -pressed` 向内声明自己是方框的承载面
  （200 / 300）。方框（indicator 与全选格的 `::before`）不投影配方，在宿主的悬停 / 按压选择器下读宿主 host 槽的同一来源换面：
  按下由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle-active`（300，`--xh-checkbox-group-indicator-bg-pressed` 的缺省来源改为
  喂给 host 槽的私有槽 `--xh-_checkbox-group-host-bg-pressed`），勾中 / 半选按下仍换语气 active 档，不再 0.97 缩放（过渡列表去掉
  `scale`）。条目行高由 16px 变为 xs 档的 24px 命中地板（方框居中其间），组的纵向节奏每项多 8px；只读时从槽上收回整行的悬停 /
  按下面与手型；粗指针下家族 44px 热区归零（条目密排，热区会压进相邻条目）。三端 computed 快照里 item / select-all-trigger 多出
  家族的过渡列表与 `min-height: 24px`，描边色位归透明。皮肤体积基线 checkbox-group.css 11448 → 13421，涨在桥接槽映射。

  **radio-group 条目接入 Action Control row 档，圆圈改读宿主桥接槽换面、与 checkbox-group 逐档一致。** item 由 Headless 投影
  `data-xh-action-control` + `data-xh-action-profile='row'` + `data-xh-action-variant='ghost'` + `data-xh-action-display='always'` +
  `data-xh-action-size='xs'`：整行是「圆圈 + 文案」的行级命中区（§9.2），悬停 / 按下 / 禁用面、手型、过渡与焦点环由家族给，按下只换面
  不缩放；行自己坐画布走 hover 100 → pressed 200（新增使用者槽 `--xh-radio-group-item-bg-hover / -bg-pressed`，缺省 `--xh-bg-subtle` /
  `--xh-bg-subtle-hover`），同时以 `--xh-action-host-bg-hover / -pressed` 向内声明自己是圆圈的承载面（200 / 300）。圆圈不投影配方，在宿主的
  按压选择器下读宿主 host 槽的同一来源换面：按下由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle-active`（300，
  `--xh-radio-group-indicator-bg-pressed` 的缺省来源改为喂给 host 槽的私有槽 `--xh-_radio-group-host-bg-pressed`）；选中圈的描边保住，
  按下换的是圆点（新增 `--xh-radio-group-indicator-dot-pressed`，缺省语气 active / `--xh-bg-brand-active`，与 checkbox-group 勾中方框按下同档）；
  禁用圆圈补上与独立 checkbox 同档的面（新增 `--xh-radio-group-indicator-border-disabled` / `-bg-disabled` / `-dot-disabled`，缺省
  `--xh-border-default` / `--xh-bg-subtle` / `--xh-fg-disabled`），此前禁用只置灰文字、圆圈不变。条目行高由 16px 变为 xs 档的 24px 命中地板
  （圆圈居中其间），组的纵向节奏每项多 8px；只读时从槽上收回整行的悬停 / 按下面与手型；粗指针下家族 44px 热区归零（条目密排）。
  三端 computed 快照里 item 多出家族的过渡列表与 `min-height: 24px`，描边色位归透明。皮肤体积基线 radio-group.css 5328 → 7313，涨在桥接槽映射。

- 4f7ac7a: **虚拟列表的区间回调改名：`onChange` → `onRangeChange`，事件 `change` → `range-change`，载荷类型 `VirtualizerChangeDetails` → `VirtualizerRangeChangeDetails`。**

  `change` 在库里是「值变了」的名字，虚拟列表回的却是该渲哪一段——同一个名字两种含义，作者在表单里同时接 `@change` 时分不清是哪一路。现在按它真回的东西取名。三个适配器同步：Vue `@range-change`、React `onRangeChange`、自定义元素 `range-change` 事件；载荷不变（`virtualItems` / `totalSize` / `startIndex` / `endIndex`）。

- 80f9809: 新增单一 `VisualEnvironmentController`，统一解析、继承、持久化并投影 mode、brand、density、dir、contrast、motion、transparency 七轴；根作用域可显式注入 motion sink 同步 JS 动效，局部作用域只影响自身 DOM 与 Portal 壳。`createThemeController` 改为七轴控制器的五轴视图，`contrast` 基线由无效的 `base` 更正为 CSS 正式值 `default`，启用 `storageKey` 必须提供 `onStorageError`。

  移除三端 `XhConfig.motion` 隐式全局 override。React/Vue 配置改以带显式 root 的 `visualEnvironment` 绑定接线，Web Components 的全局配置接受同一绑定，`<xh-config>` 直接提供七轴局部 scope；嵌套配置不再污染兄弟树。

### Minor Changes

- 2c2e470: **修复**三处按钮的可访问名。

  `question-flow` 的提交键**不再无条件发英文 `aria-label`**。这颗按钮按惯例带可见文字（库里的示例写的是「继续」/「发送」），写死的 `Continue` / `Send answers` 会把那行字盖掉：语音控制照着屏幕上看得见的词说「点击 继续」就再也点不动它。现在与同一份 footer 里的跳过键同一口径——`translations.continue` / `translations.send` 给了才发，不给就让可见文字自己当名字。**注意**：原先靠这两句英文兜底的用法，现在需要显式给 `translations`。

  **新增** `TransferTranslations.toTarget` / `toSource`，两颗搬运钮从此各带一个 `aria-label`（兜底 `Move to target list` / `Move to source list`）。它们默认是空按钮——箭头由皮肤画在伪元素上，伪元素进不了可及树——而这两颗钮是 transfer 唯一的操作出口，名字缺席等于整个组件对读屏不可用。`transfer` 同时补上 `translations` 这个 prop，Vue 与 Web Components 两侧都接得到全局配置。

  **新增** `TableTranslations.selectAll`，全选把手从此带 `aria-label`（兜底 `Select all rows`）。这一格默认没有内容，行内那颗把手又是 `aria-hidden` 的，它是整张表的选择功能对读屏唯一的入口。

- 8cbcd83: **Accordion 的 trigger 接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（disclosure trigger 只换面不缩放）。**
  机器 context 新增 `pressedValue`（正被按住的条目 value），事件 `PRESS.START` / `PRESS.END`；整组或条目禁用时不进，按住途中整组转禁用
  时由机器松开。trigger 的方向键导航与按压跟踪合成为同一个 keydown 处理器。键盘表新增 `accordion.kbd.press`。三端公开 props 与事件不变。
- 3c49382: 建立由单一 JSON 真源生成的 Action Control Family Recipe，统一普通文字动作、icon-only / close、字段内嵌控制与浮动动作四种 profile 的 xs/sm/md/lg 视觉盒、状态、显示策略、逻辑方向和输入能力规则。

  Button 首批迁入该配方：Headless 只投影 `data-xh-action-*` 稳定视觉角色，皮肤保留既有 variant / tone / size / shape 和公开覆盖槽；粗指针下文字动作仅扩块轴，方形动作双轴保持至少 44px，forced-colors 与 reduced-motion 分别复用系统色和全局动效语义令牌。

- fa08fb4: **动作与触发族补能力：三轴铺齐、两个 group 补分隔线与组级禁用、剪贴板补禁用与播报区、按钮补圆角档与标签选择。** 纯新增，公开面一个名字都没删。

  **三轴铺齐。** `toggle-group` 是全族唯一「有 tone 没 variant」的一件，现在补上 `variant`：四档与 `toggle` 一处对一处——未选中那些段的壳与选中那一段用哪一档底都由它定，切换仍由 `data-state='on'` 一条完成。`float-button` 补 `variant` / `tone` / `size`（尺寸缺省与 `lg` 同档，悬浮钮起步就比行内按钮大一号），`back-top` 补 `variant`，`download-trigger` 与 `clipboard` 补 `variant` / `tone` / `size`。五份皮肤同批把颜色改成「使用者令牌 → 私有槽 → 语义令牌」三级：使用者令牌排在形态之前，没写 `data-variant` 时逐值与从前相同。`float-button` 的前景这一支顺带接上语气槽，与 `back-top` 补齐；两颗角落浮钮的按钮块现在逐条同形，`check-family-parity` 立了「角落浮钮族」把它钉住。

  **两个 group。** `button-group` 与 `toggle-group` 各补一个可选的 `separator` 部件（`aria-hidden`，朝向是这条线自己的，与组的排布相反）与 `fullWidth`。`toggle-group` 另补 `hidden-input` 表单出口与 `name`，机器认 `FORM.RESET`，`check-form-reset` 的分母里因此多了一件。插了分隔线之后首末两段不再是 root 的首末子节点，圆角另按元素类型认一遍（条目是原生 `button`，分隔线不是），没有分隔线时与从前逐值相同。

  **组级禁用是真禁用。** `button-group` 补 `disabled`：Vue 侧经注入让组内每颗 `XhButton` 拿到原生 `disabled`，Web Components 侧把 `disabled` 写到组根的每个直接子节点上（作者自己声明的那一份按元素记住首见值，解禁时解得开）。只打 `data-*` 是假禁用——段照样可聚焦、照样派 click。

  **`toggle` 与 `button`。** `toggle` 补 `iconOnly` / `fullWidth` 与三档 `--xh-icon-size`，同一枚图标放进 `button` 与 `toggle` 直径终于一样。`button` 补 `shape`（`rounded` / `pill` / `square`，只换圆角这一个私有槽，不写进尺寸档）与 `as`（`button` / `a`，写成 `a` 时不再产出 `type` 与原生 `disabled`，禁用改由 `aria-disabled` 表达、点击仍被拦下），官方示例里那份「往 `<a>` 上手抄 `data-scope` / `data-part`」的写法可以退休了。

  **`clipboard` 与 `download-trigger`。** `clipboard` 补 `disabled`（守卫在机器层，作者调 `api.copy()` 也绕不过去）、`copy-trigger` 的 `indicator` 补上 `aria-hidden`，并新增一个可选的 `status` 部件：`role="status"` + `aria-live="polite"` 的视觉隐藏播报区，不给内容时念 `translations.copied`——在这之前，复制成功对读屏用户是零反馈。`ClipboardTranslations` 与 `DownloadTriggerTranslations` 从空接口立起来（`copy` / `copied`、`trigger`），两处的可及名都只在作者给了文案时才产出，不凭空盖掉按钮上的可见文字。`download-trigger` 另补兜底字形，新增令牌 `--xh-glyph-mark-download`。

  体积：`clipboard.css` 5630 → 9144 字节、`download-trigger.css` 3143 → 6914 字节，涨的全是四档形态与两档尺寸的槽赋值，与 `button.css` 同形。

- fa08fb4: **AI 与流式族补七项能力，全部是加法：不写新 prop 的既有用法逐值不变。**

  **`tool-call` 补形态轴 `variant`**（`outline` / `subtle` / `ghost`，缺省 `outline`）。三档与 `reasoning` 逐条同形——两件本来就共用一台机器，此前只有 `reasoning` 有形态轴，把两件并排放，一件能收成无壳内联、另一件永远自带一张抬起的面。`ghost` 供卡中卡用：嵌在 `message-feed` 的一条消息里时不再自带投影与描边。海拔改经私有槽 `--xh-_tool-call-shadow` 走，语气档那条 `box-shadow` 一并改读它，缺省档与语气档的计算值不变。

  **`tool-call` 补 `data-settled` / `data-errored` 两位布尔**（落根，配套只读 api 字段 `settled` / `errored` 与纯函数 `isToolCallSettled` / `isToolCallErrored`）。根上的 `data-state` 被开合占着，阶段此前只发在下面八个部件上，作者只渲根节点时选不中「跑完了」「跑砸了」。出错换描边色那条规则现在两条并列：`[data-errored]` 与原来的 `:has([data-state='output-error'])`。

  **`approval` 补形态轴 `variant`**（同三档，缺省 `outline`）。两档排在「判过了描边退回中性」那条之后，`subtle` / `ghost` 的透明描边不会被它按同等特指度盖回来。

  **`log` 补尺寸轴 `size`**（三档，缺省档逐值等于 `md`）。全族此前 8 件有档、只有它没有。三档只改行文字号（`--xh-_log-font-size`）与内衬（`--xh-_log-content-px`）两个私有槽；**行高不入档**——视口按 `rows` 定高读的是同一个基准，三档同值才对得上整数行。

  **`log` 补 `data-level`**（`debug` / `info` / `warn` / `error`）。Vue 侧是 `XhLogLine` 的 `level` prop，Web Components 侧是 line 角色节点上的 `level` 属性；不写就不落属性，行走内容层的前景色。新增 4 个使用者覆盖槽：`--xh-log-level-debug-fg` / `-info-fg` / `-warn-fg` / `-error-fg`。级别只染颜色不动排版——四档必须等高。官方示例 `05-levels` 两版随之改成走这一位，手写的行内级别色删掉。

  **`markdown-stream` 的 `announce` 补 `'assertive'` 一档**，与 `approval` 的 `live` 对齐。这一档下播报区换成 `role="alert"` + `aria-live="assertive"`；`off`（缺省）与 `polite` 两档一字未动。

  **`prompt-input` 新增 1 个公开只读槽 `--xh-prompt-input-computed-px`**：整框内衬的当前值，随尺寸档与 `--xh-prompt-input-p` 一起变。附件条与动作行由作者写在 root 里、不是本组件的部件，此前只能靠猜才对得齐那条内衬线。

- e72ed26: **新增** `RenderedBlock.source`：代码块与公式块除了已消毒的 `html`，另给一份未转义的正文原文。

  代码块给的是剥掉起止围栏的代码，公式块给的是剥掉 `$$` 的公式。`html` 对这两种块只是降级产物——代码要交给代码组件重排行号与着色，公式要交给公式引擎，两者都得拿到未经转义的正文，此前只能从已转义的 html 反解。其余种类的块不带这个字段。

  **新增** `logMachine`，`log` 组件不再借用 `thread` 的机器。

  两者本来就是各自独立的组件，共用一台机器只是历史遗留。这一改顺带修好一处 `<xh-log>` 的全局文案失效：Web Components 侧按机器名给 `<xh-config>` 的文案分桶，`<xh-log>` 此前会去取 `thread` 那一格，作者写在 `<xh-config>` 上的日志区可访问名从来到不了元素；同时元素的行数、载入态与文案三个视图属性此前完全不过全局配置，现在一并接上。

  `stick-change` 事件的载荷类型随之改名为 `LogStickChangeDetails`（形状不变，仍是 `{ atBottom, sticking }`）。

- 262f119: AI 组件族八件统一补齐动效、表面语言与几处真实能力缺口。全部纯增量，没有删名或改名。

  **动效**

  - 卡片进场：`approval` / `tool-call` / `message-feed` 的条目与回到底部按钮都有了淡入上移的进场。
  - 折叠开合：`tool-call` 与 `reasoning` 的详情区改为行高与内缩同帧动的展开收起，收起在动画播完之后才真正落成，退场窗口内由 `inert` 挡住读屏与 Tab 序；折叠指示器的转向与它同一档时长同一条曲线。
  - 位移与高度类动画统一走新的 `--xh-motion-ease-enter-strong`，微交互仍走 `--xh-motion-ease-enter`。
  - 「正在跑 / 正在想」有了表达：`tool-call` 的状态文字与 `reasoning` 的标题会扫一道光，减少动效偏好下自动换回平色。
  - `markdown-stream` 的光标改成等第一个字时闪、开始出字后淡入一次并停在实心；块列表还空着时光标落在根上，「请求已经发出去」第一帧就看得见。

  **表面**

  `approval` / `code-view` / `diff-view` / `tool-call` / `reasoning` / `prompt-input` 的卡面与输入壳统一接了一档静态海拔，各自留有 `--xh-<组件>-shadow` 覆盖槽；`code-view` 补上了此前完全没有的描边与卡片底色。

  **新增的部件与属性**

  - `tool-call`：`summary`（收起态也看得见这次查了什么、改了哪个文件）与 `duration` 两个部件，配 `startTime` / `endTime` 两个属性、`durationMs` 与纯函数 `toolCallDuration()`、文案键 `ranFor`。
  - `reasoning`：`icon` 部件、`variant` 属性（`outline` / `subtle` / `ghost`，`ghost` 是无壳内联形态）、`statusText`（此前声明了却从没被消费的三个文案键现在真的生效）与纯函数 `reasoningStatusText()`。
    自定义元素侧另有只读属性 `element.durationMs`，与 Vue 根插槽的同名字段对齐。
  - `approval`：`note`（附在判定上的自由文本）、`result`（判定落定后看得见的那一格）、`actions` 三个部件，配 `note` / `defaultNote` / `onNoteChange` 与 `ApprovalNoteChangeDetails`。
  - `diff-view`：`stat`（头部的增删统计位）与 `segment`（字级差异高亮）两个部件，配 `wrap` 属性与 `DiffViewSegment` / `DiffViewSegmentProps`。
  - `prompt-input`：可选的 `input-row` 部件——写了它，外壳翻成竖排、输入框与按钮收进这一行，上下两侧腾出来放附件条与工具行。
  - `markdown-stream`：`caret` 开关与 `data-caret` 落点。

  **修复**

  - `code-view` 的行号被语法数字色染成琥珀色（`--xh-code-view-number-fg` 一个名字被两处消费）。
  - `prompt-input` 发送按钮禁用态的字底对比度（浅色 1.96:1、深色 2.08:1）。
  - 八处按下缩放没有过渡，按下与松手都是硬切。
  - `code-view` 的 `<pre>` 挂着 `aria-labelledby` 却没有能承载可访问名的角色，属性无效；现在发 `role="group"`。
  - `message-feed` 的集合语义从最外层挪到直接包着条目的内容层：`role="feed"` 只认 `role="article"` 的子节点，而播报区与回到底部按钮都是最外层的孩子。最外层继续当唯一的 Tab 停靠点与键盘宿主。播报区不再发 `role="status"`，改用等价的 `aria-live` + `aria-atomic` 两条。
  - `approval` 的备注框在根内，组合输入法期间按 Escape 是收候选词框而不是拒绝，现在挡住了组合态。

- eb33c91: **Alert 的关闭按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END`；不可关闭时不进，提示收起（关闭按钮随 root 隐藏）或按住途中
  转成不可关闭时由机器松开。键盘表新增 `alert.kbd.press`。三端公开 props 与事件不变。
- dc0d5ea: Anchor 链接接入 Collection Item 家族的 `nav` 语境：`getLinkProps` 投影 `data-xh-collection-item` / `data-xh-collection-size` / `data-xh-collection-context='nav'`，`getLinkTextProps` 投影 `data-xh-collection-slot='text'`。皮肤删掉手写的 `:hover`、按下与 `[data-current]` 规则及 forced-colors 按下块，改在链接基础规则里把 `--xh-anchor-*` 公开槽映射到家族桥接槽；取值不变：静息 `--xh-fg-muted` + regular，hover `--xh-bg-subtle`（100）+ `--xh-fg-default` → pressed `--xh-bg-subtle-hover`（200）只换面，当前节 `--xh-fg-brand-strong` + medium 并叠加 hover / pressed 面，2px 指示条仍是 list 上的滑动 indicator 部件。
- 121caf3: **Anchor 链接接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器 context
  新增 `pressedValue`（正被按住的链接，按 value 记），事件 `PRESS.START { value }` / `PRESS.END { value }` 挂根级（按住
  Enter 点过去后机器在 `scrolling`，抬起在那里到达）；锚点没有禁用，守卫 `canPress` 恒放行。激活项与按压互相独立。键盘表
  新增 `anchor.kbd.press`。三端公开 props 与事件不变。
- e65c6a5: **新增** `approval` 组件：危险动作执行前的人在环闸门，Vue 与 Web Components 两侧同时可用。

  **超时一律按拒绝收口，这条由机器结构保证、不靠调用方守规矩**：判定的取值域只有批准与拒绝，`expired` 只是显示态；通往批准的转移全机只有一条且必过守卫；到点事件只声明在待决态上，迟到的定时事件落地即静默丢弃；拒绝那条路不吃挂起中、不吃必选项、不吃任何闸门。

  **缺省不给默认超时值**——替宿主定安全策略比不定更危险。时长非有限或非正数时一个计时器都不起、停在待决：既不当 0ms 立刻到期，也绝不当成无限期放行。

  勾选与判定是原子的：批准的载荷带着「批的是哪几项」。拆成两个组件等于让每个宿主自己接线并保证先后顺序，中间必然存在「已批准但范围还没同步」的窗口，而这正是安全闸门最不该有的东西。

  `requestId` 变了即重入待决并按新时长重起计时，**不替旧一轮补一次拒绝**——旧结果由宿主自己作废。「卸载即拒绝」默认关着：机理成立不等于默认值成立，列表换 key、路由切换、热更新任何一次重挂都会替用户发出他没做过的判定。

  待决时批准键用 `aria-disabled` 而不是原生 `disabled`，保住可聚焦、让读屏念得到为什么按不动；授权项是 `role=checkbox`，只认 `Space`；`Escape` 判为拒绝而不是「关闭」——本组件不提供不作答的出口。剩余时间对读屏隐藏，逐秒跳字进活区会不停打断。

  导出 `APPROVAL_DENY_SELECTOR` 供 `dialog` 的 `initialFocus` 用：配 `role="alertdialog"` 并关掉 `closeOnEscape`，浮层就只剩批准与拒绝两个出口。

- b2e1edf: **Approval 的批准钮、拒绝钮与授权项接入按压通道：Space / Enter（授权项只认 Space）与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`（`ApprovalPressedKey`：`approve` / `deny` / `item:<value>`，按键记按住的那一个），事件 `PRESS.START` / `PRESS.END` 只在待决态接；判定在途、必选项未勾满的批准钮与禁用的授权项不进，判定落定或转入在途时由机器松开。
  键盘表新增 `approval.kbd.press` 与 `approval.kbd.item-press`；`ApprovalPressedKey` 进公开面。三端公开 props 与事件不变。
- fa08fb4: **控件下方那一行辅助文字同时只留一段。** 新增 `css/description.css`，`field` 与 `fieldset` 的根一旦带上 `data-invalid`，它们自己那段 `description` 收起，位置让给 `error-text`。两段原先会同时在场，辅助区撑成两行，同一行栅格里的字段高度跟着参差。

  只收视觉：说明的 id 仍挂在控件的 `aria-describedby` 上——直接被 `aria-describedby` 指到的节点，隐藏与否都计入可及描述，读屏两段照旧都念得到。

  限定到直接子节点，字段集无效时收起的是它自己那段说明，不是组内各字段的。scope 逐个列出而不写通配：`description` 这个部件名在提示、气泡、空状态、说明列表上指的是另一段文字。按需引入的人多引一份：`import '@xihan-ui/styles/description.css'`，位置排在组件皮肤之前。

  **表单：字段一被编辑，就清掉它身上那条来自库外的错误。** 服务端返回后经 `setFieldError` 写进来的错误、作者预置的 `defaultErrors`、受控 `errors` 里那些，本库的校验都不认识：`validateOn` 是 `submit` 时两次提交之间没有任何一条路径会重算它们，而 `validate` 与 `rules` 都没给的表单连提交那一路的整表替换也不发生——用户照着提示改完，错误还挂在原处。现在 `FIELD.SET` 会先把这一条清掉，受控档经 `onErrorsChange` 回传。

  校验自己算出来的那几条不动，仍由下一次校验负责收回：提交失败后接着打字，规则报的错照旧留在那里。禁用与只读两档整条 `FIELD.SET` 都吃掉，也就不清。

  **`dialog` 新增 `indicator` 部件。** 语气徽记此前只活在命令式服务的一个私有渲染函数里，声明式写 `<XhDialogRoot role="alertdialog">` 的人拿不到它。现在它是正式部件：Vue 侧 `XhDialogIndicator`、Web Components 侧 `data-part="indicator"`，两条路得到同一个东西。

  圆底与字形两层，圆底是节点自己、字形走 `:empty::before`，作者往里塞节点即整枚换掉。画哪枚字形跟着节点自己那份 `data-tone` 走：`success` 勾、`warning` 三角、`danger` 叉，其余为圆圈问号。颜色取语气层派生的淡底与前景档，新增使用者覆盖槽 `--xh-dialog-indicator-size`、`--xh-dialog-indicator-mark-size`、`--xh-dialog-indicator-radius`、`--xh-dialog-indicator-bg`、`--xh-dialog-indicator-fg`。

  `createDialogService` 的默认模板改渲这个部件，那枚徽记从此由皮肤画：节点位置与标签名都没变，变的是它不再自带内联样式，改为按 `[data-scope="dialog"][data-part="indicator"]` 取样式。

  覆盖槽名、部件名、props、事件与 `data-*` 取值一个没删也没改名。

- c9cf5c8: **BackTop 触发器接入 Action Control floating 档与按压通道。** 连接层的 trigger 新增稳定属性
  `data-xh-action-control` / `data-xh-action-profile="floating"` / `data-xh-action-display="always"` /
  `data-xh-action-size`（随 `size`，缺省 `md`）/ `data-xh-action-variant`（缺省 `outline`，只有 `solid` 才品牌
  实心），root 的 `data-variant` 不传时显式落 `outline`——缺省与显式 `variant="outline"` 从此是同一档，见下；
  机器新增按压通道，Space / Enter 与触屏按住期间 trigger 投影 `data-pressed`，键盘表新增 `back-top.kbd.press`。

  视觉默认变化：触发器直径由 `--xh-control-h-md` 36px 改为 floating 档 md 的 `--xh-control-box-lg` 48px
  （compact 44px；sm 40px、lg 56px），与 FloatButton 同档；图标由随文 1em 改为随档 24px（sm 20 / lg 32）；
  缺省磨砂面的悬停 / 按下由 200 / 300 档改为画布承载阶梯 `--xh-bg-subtle`（100）→ `--xh-bg-subtle-hover`
  （200），ghost 同。显式 `variant="outline"` 自身的观感也变了：迁移前它是磨砂底 + `--xh-_tone-border-control`
  （缺省 `--xh-border-control`，悬停升 `--xh-border-control-hover`）描边、无顶光无 backdrop，`tone` 作用在
  描边上；迁移后它与缺省合流为同一份 M2 磨砂面——描边取 `--xh-material-frosted-border`（悬停不变）、前景取
  `--xh-material-frosted-fg`、带顶光与 backdrop。`tone` 不再作用于 outline 的静息描边与前景，只在悬停 / 按下的底上仍走
  `--xh-_tone-subtle` 阶梯；要一支带语气的描边浮钮，用 `solid` / `subtle` 或写 `--xh-back-top-border`
  覆盖。文档「变体」示例随之去掉与 outline 重复的缺省项。
  皮肤删除触发器自写的盒型、尺寸块、四态面、hover / active / focus-surface 规则与粗指针命中区
  （改由家族配方给出），公开槽 `--xh-back-top-bg / -bg-hover / -bg-active / -fg / -border / -border-hover / -shadow / -radius / -size / -icon-size` 改为桥接到配方之前；`--xh-_back-top-size` 私有槽删除，root 上的
  `data-size` 保留为作者样式钩子（尺寸由触发器的 `data-xh-action-size` 承载）。

- bdf4028: **新增 `bar-code`（条形码）：一维码七种常用码制，三端同时可用。**

  `matrix-code` 管二维码，`bar-code` 管一维码：货号、运单号、序列号、零售商品码、外箱码这些要让扫描枪一枪读出的内容。`format` 选码制——`code128`（缺省，任意 ASCII；`gs1` 打开即 GS1-128，起始符后放 FNC1，内容里的 GS 编成变长 AI 之间的分隔）、`ean13` / `ean8` / `upca` / `upce`（定长数字，校验位不给就补上、给了就核对）、`itf14`（缺省带上下承载条）、`code39`（`checksum` 附 mod 43 校验字符）。编码器自写（ISO/IEC 15417 / 15420 / 16390 / 16388），Code 128 按 GS1 通用规范的规则自动切换 A / B / C 子集与 shift；每种码制都配了独立重写的解码器做回环。

  几何走一个 `<svg>`：全部条合成一条 `<path>`，人读文字（`text`，缺省印）每段一个 `<text>`，EAN / UPC 的数字逐位落在自己那格下面、守卫条按规范延长 5X。`barWidth` 是最窄条的像素宽，整张码等比放大；`height` 是条高；`margin` 是静区，缺省按码制的规范值。内容不合码制规则（字符不在字符集、位数不对、校验位对不上）或码制不认识时一根条都不铺，根落到 `error` 态并在 `error` 里说明——画一张扫出错内容的码比不画更坏。对当前码制没有意义的选项（`gs1` 给了非 code128、`checksum` 给了非 code39、`bearerBars` 给了非 itf14）往诊断通道报一条 `bar-code.option-ignored` 警告，按没给处理。

  皮肤 `bar-code.css`：条色与底色取固定档（`--xh-bar-code-fg` / `--xh-bar-code-bg`），深色主题下不反相；人读文字走等宽字体（`--xh-bar-code-font-family`）。自定义元素 `<xh-bar-code>` 作者只写一个空的 `<svg data-xh-part="root">`。

- 6444083: Breadcrumb 链接接入 Collection Item 家族的 `nav` 语境：`getLinkProps` 投影 `data-xh-collection-item` / `data-xh-collection-size` / `data-xh-collection-context='nav'`，当前页额外投影布尔属性 `data-xh-collection-terminal`（它同时带 `aria-disabled='true'`，不显式标会被家族禁用面吃掉；`aria-current='page'`、`aria-disabled`、`tabindex=-1` 与拦点击不变）。皮肤删掉手写的悬停、按下、`[data-current]` 规则与 forced-colors 按下块，改在链接基础规则里把 `--xh-breadcrumb-*` 公开槽映射到家族桥接槽；取值不变：静息 `--xh-fg-muted` + regular，hover `--xh-bg-subtle`（100）+ 随语气字色 → pressed `--xh-bg-subtle-hover`（200）只换面，当前页透明面 + `--xh-fg-default` + medium + cursor default，不响应 hover / pressed。
- 09f8388: TreeSelect 新增 headless 懒分支加载合同：`hasChildren` 声明未取回的分支，`loadChildren({ node, signal })` 在首次展开时取得直接子项；失败保留 cause，并通过 `api.branchLoadState(value)` 与 `api.retryBranch(value)` 公开。重试、节点移除和卸载都会中止并作废旧请求，过期回调不能覆盖当前有效树。三端均透传 loader，React/Vue 默认树把懒节点渲染为 branch，Web Components 将相位接到既有 branch 属性。
- f408efb: **ButtonGroup 的 variant / tone / size 下发到组内每一段，缺省形态显式落 subtle。** `connectButtonGroup`
  的 api 新增只读的 `variant`（缺省 `subtle`，组缺省中性淡底）、`tone`、`size`，根的 `data-variant` 不传时
  投影 `subtle`。三端适配器按整组禁用同一条路把三轴落到每一段：Vue 的 `provideButtonGroupDisabled` /
  `useButtonGroupDisabled` 改为 `provideButtonGroupContext` / `useButtonGroupContext`（内部 API），React 的
  `ButtonGroupDisabledProvider` 改为 `ButtonGroupProvider`，Web Components 对未自写 `variant` / `tone` /
  `size` 属性的 `<xh-button>` 子节点写入组值并记住作者自写的那一档；段自己写了的优先，组值压过全局配置的
  `size`。段因此自带 `data-xh-action-variant`，颜色由家族形态矩阵给出。皮肤删除向段灌色的
  `--xh-button-bg / -bg-hover / -bg-active / -fg` 与依赖「段不带 data-variant」的选择器；outline 组内每一段
  的描边一律压平（外框由组根画）；solid 段成组时静息不落贴地软影、悬停不抬起，只留顶光；组内段的
  `scale: none` 兼认 `data-pressed`。视觉默认变化：组内 outline / ghost 段的按下面从 300 改家族阶梯的 200。
- 795eaa6: **Button 接入 Action Control 形态矩阵，缺省形态显式落 solid。** 连接层的 root 新增稳定属性
  `data-xh-action-variant`，与 `data-variant` 同源；不传 `variant` 时两者都投影 `solid`——只有 Button
  缺省品牌实心（真源 §7.2 第 2 条），不再存在「不传 variant」的第五种形态。皮肤删除四档形态自写的
  底 / 前景 / 描边、深色品牌实心覆盖与焦点 / 加载回落品牌面的规则，颜色全部由家族形态矩阵给出；公开槽
  `--xh-button-bg / -bg-hover / -bg-active / -fg` 改为桥接到矩阵之前（使用者槽 → 形态矩阵 → 家族缺省），
  只有 solid 一档保留已登记的顶光、贴地软影与悬停 raised。视觉默认变化：ghost / outline 的按下面由
  `--xh-bg-subtle-active`（300）改为家族阶梯的 `--xh-bg-subtle-hover`（200，白底承载 hover 100 → pressed
  200）；subtle 的静息描边由 `--xh-material-soft-border` 改为透明占位边（§8.3 淡底面）。实心面的双环焦点
  选择器改按 `data-xh-action-variant='solid'` 命中。
- 80c0cc0: **CalendarPicker 翻页钮、标题两截与日期格接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active`
  同一副按压面。** 机器 context 新增 `pressed`（`CalendarPickerPressedKey`：`prev-year` / `prev` / `next` / `next-year` /
  `heading-year:面板` / `heading-month:面板` / `cell:ISO`，类型进公开面），根级事件 `PRESS.START { key, disabled? }` /
  `PRESS.END { key }`；守卫 `canPress` 在整张禁用、到界 / 到顶 / 不可选的部件上不进，只读只挡日期格（翻页与钻层照常）；
  按住途中转入禁用或只读、钻层换视图、视窗挪动时由机器自行松开对应的那一个。DatePicker / DateRangePicker 内嵌的日历复用
  同一份 connect，随之接上。皮肤按压面由 Action Control 家族配方给出；键盘表新增 `calendar-picker.kbd.press`。三端公开
  props 与事件不变。
- 701a791: **CalendarRangePicker 翻页钮、标题两截与日期格接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针
  `:active` 同一副按压面。** 机器 context 新增 `pressed`（`CalendarRangePickerPressedKey`：`prev-year` / `prev` / `next` /
  `next-year` / `heading-year:面板` / `heading-month:面板` / `cell:ISO`，类型进公开面），根级事件 `PRESS.START { key, disabled? }`
  / `PRESS.END { key }`；守卫 `canPress` 在整张禁用、到界 / 到顶 / 不可选的部件上不进，只读只挡日期格（翻页与钻层照常）；
  按住途中转入禁用或只读、钻层换视图、视窗挪动、拖选结束时由机器自行松开对应的那一个。触屏按下先投影按压面，拖选起点仍按
  延时落下，两者互不打断；手指滑到另一格抬起时松开先前按住的那一格。DateRangePicker 内嵌的日历复用同一份 connect，随之接上。
  皮肤按压面由 Action Control 家族配方给出；键盘表新增 `calendar-range-picker.kbd.press`。三端公开 props 与事件不变。
- 3e5079c: Cascader 与 Combobox 的 Layer、DismissableLayer 及 Cascader FocusScope 现在由 Headless 共享 Presence 资源控制器持有：逻辑关闭立即令 content `inert` 并退出可访问树，行为资源延后到全部有限 CSS 退场完成后释放；退场中重开会复用原 Layer，并重新激活 Cascader 焦点域。
- cc63f16: **Carousel 翻页 / 播放钮接入 Action Control floating 档，分页点改为圆点 + 当前胶囊。** 连接层的
  `prev-trigger` / `next-trigger` / `autoplay-trigger` 新增稳定属性 `data-xh-action-control` /
  `data-xh-action-profile="floating"` / `data-xh-action-display="always"` / `data-xh-action-size="md"`（组件没有
  size 轴），不投影 `data-xh-action-variant`，面由皮肤桥接到磨砂缺省。

  视觉默认变化：三颗钮的直径由 `--xh-control-h-md` 36px 改为 floating 档 md 的 `--xh-control-box-lg` 48px
  （compact 44px），面由 `--xh-bg-surface-raised` 改为 M2 磨砂四件套（`--xh-material-frosted-bg / -border / -shadow / -backdrop` + 顶光），悬停 / 按下由 200 / 300 档改为画布承载阶梯 `--xh-bg-subtle`（100）→
  `--xh-bg-subtle-hover`（200），图标由随文 1em 改为随档 24px；到头 / 未配自动播放的隐藏改挂在 `data-disabled`
  上。分页点由 16px 透明盒 + 2px 短线改为 8px 圆点（`--xh-border-default`），当前页拉长为 20px 品牌胶囊
  （`--xh-bg-brand`），悬停 / 按下按前景阶梯加深；自动播放时当前胶囊改为品牌淡底轨道（新增公开槽
  `--xh-carousel-indicator-bg-track`，缺省 `--xh-bg-brand-subtle`）+ 品牌填充条按停留间隔长满；粗指针下仍是
  首尾相接的 44px 按钮盒分区，点与进度条改由伪元素画。新增公开槽 `--xh-carousel-indicator-radius-current`
  （缺省 `--xh-shape-pill`）、`--xh-carousel-indicator-bg-active`、`--xh-carousel-indicator-bg-selected-active`、
  `--xh-carousel-indicator-fg-selected`，`--xh-carousel-indicator-size` 缺省由 `--xh-space-4` 改为
  `--xh-space-2`、`--xh-carousel-indicator-size-current` 缺省由 `--xh-space-6` 改为 `--xh-space-5`，
  `--xh-carousel-trigger-bg-hover / -bg-active / -border / -shadow-hover` 等改为桥接到配方之前，新增
  `--xh-carousel-trigger-shadow`。皮肤体积随桥接槽与分页点两套（细 / 粗指针）规则增加约 24%。

- c2ca771: **Carousel 的两端翻页钮、播放开关与指示点接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`（`CarouselPressedKey`：`prev` / `next` / `autoplay` / `indicator:<页码>`），事件 `PRESS.START` / `PRESS.END` 挂根级；到边界的翻页钮与没配自动播放的开关不进，按住途中翻到边界、关掉 `loop` 或去掉 `autoplay` 时由机器松开。
  指示点皮肤的按压规则改为 `:is(:active, [data-pressed])`，并补 `forced-colors: active` 下的系统前景描边。键盘表新增 `carousel.kbd.press`；`CarouselPressedKey` 进公开面。三端公开 props 与事件不变。
- d013ff2: Carousel 将自动播放间隔投影为分页进度时长，当前短线按每页停留时间填充，并在悬停、聚焦或手动暂停时冻结；纵向导航使用内置上下箭头，分页沿视口右侧竖排。

  时间进度、纵向底轨与减弱动效规则使 `carousel.css` 的压缩体积由 10397 字节增至 12550 字节。

- a35d0b2: **级联选择补齐首次加载的默认状态面。** 此前 `Content` 只自动装配 Empty；`collection=[]` 且
  `loading=true` 时，连接层会把 Empty 隐藏，却没有 Loading 接住，浮层只剩一圈没有内容的边框。
  Vue、React 与 Web Components 现在都会在作者未写 Loading 时自动补一枚，并读取新增的
  `CascaderTranslations.loading`（缺省 `Loading`）；作者显式写了 Loading 时只保留作者这一枚，
  不会并排生成第二份。

  Loading 只在当前视图没有候选时占据状态区。已有候选或已展开的祖先列仍保持可见、可操作，
  浮层只用 `aria-busy` 报告后台刷新；空态与在途态都以 `role="status"` 独立于各列的 listbox 语义。

- 92b0a56: **Cascader 列内条目、检索候选与清空按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active`
  同一副按压面。** 机器 context 新增 `pressedPart`（`item` / `search-item` / `clear-trigger`）与 `pressedValue`（条目
  value 或候选整条路径的键，清空按钮记 null），根级事件 `PRESS.START { part, value?, disabled? }` / `PRESS.END { part, value? }` 两个状态都认；守卫 `canPress` 在禁用、只读或加载时三者都不进，条目或候选自身禁用时不进，清空按钮没有值可清
  时不进；`endPress` 只松开 part + value 对应的那一个，open 态 exit 时随浮层收起一并松开，按住途中转入禁用 / 只读 /
  加载或值被清空时由机器自行松开。列内条目自己接键盘与触屏；检索视图里焦点恒在检索框，候选的键盘按压由检索框代发
  （Enter 按住时高亮候选投影），候选自己只接触屏。trigger 与 control 是字段外壳，不接。Collection Item（overlay 语境）
  与 Action Control（field-inset 档）家族配方的按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增
  `cascader.kbd.press` 与 `cascader.kbd.search.press`。三端公开 props 与事件不变。
- 3490b78: **CheckboxGroup 条目与全选格接入按压通道：Space 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（行换面、方框随行换底）。**
  机器 context 新增 `pressedPart`（`item` / `select-all-trigger`，类型 `CheckboxGroupPressedPart`）与 `pressedValue`（按住的条目
  value，全选格为 null），事件 `PRESS.START { part, value?, disabled? }` / `PRESS.END { part, value? }`；守卫 `canPress` 在整组禁用、
  只读或条目自身禁用时不进；`endPress` 只松开 part + value 对应的那一个；按住途中整组转入禁用或只读时由机器自行松开。
  `role=checkbox` 只有 Space 是激活键，Enter 不进按压面；选中与按压互相独立，Space 在 keydown 那一刻照旧翻转。皮肤的按压选择器
  已是 `:is(:active, [data-pressed])`（缩放归零，只换面）；键盘表新增 `checkbox-group.kbd.press`。三端公开 props 与事件不变。
- 4b0f2c0: **Checkbox 方框接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`，根级事件 `PRESS.START` / `PRESS.END`；守卫 `canPress` 在禁用或只读时不进；按住途中
  转入禁用或只读时由机器自行松开。方框是原生按钮，Space 与 Enter 都是激活键，两键都进按压面；按压与勾选态互相
  独立，按住途中勾选态翻转不会丢掉按压面。皮肤按压面由 Action Control 家族配方给出（选择器已是
  `:is(:active, [data-pressed])`）；键盘表新增 `checkbox.kbd.press`。三端公开 props 与事件不变。
- 7df7b1a: **Clipboard 复制钮接入 Action Control 形态矩阵与按压通道。** 连接层的 copy-trigger 新增稳定属性
  `data-xh-action-variant`（缺省 `subtle`，只有 `solid` 才品牌实心），root 的 `data-variant` 不传时显式落
  `subtle`；机器新增按压通道，Space / Enter 与触屏按住期间 copy-trigger 投影 `data-pressed`（禁用或写入在途
  不进入），键盘表新增 `clipboard.kbd.press`。皮肤删除六支形态私有槽、四档形态块、自写的 hover / active /
  :disabled 面与粗指针 ::after，颜色、0.97 按压缩放（此前锁 `scale: none`）、换底与 44px 命中区由家族配方给出；
  公开槽 `--xh-clipboard-copy-trigger-bg / -bg-hover / -bg-active / -bg-disabled / -fg / -border / -border-hover / -border-disabled / -shadow-hover` 改为桥接到矩阵之前（solid 不再悬停抬影，`-shadow-hover`
  缺省 none）；复制成功的前景经桥接槽换，悬停与按下不再退回平时字色；输入框焦点边改为
  `--xh-border-control-focus` 不随 tone；加载环由 pill 改 circle。
- c859508: **新增** `code-view` 组件：一段代码的逐行呈现，Vue 与 Web Components 两侧同时可用。

  它比 `code-block` 多出行号、指定行高亮、超长折叠与文件名四件，而这四件都建立在同一件事上——**逐行切分在连接层完成**。词法器是单趟不回溯的，一个记号可以横跨多行（未闭合的字符串与块注释就是这样），所以「一个记号一个 span」的渲染方式切不出行；行号与高亮行不是皮肤能反推出来的东西。切分保证无损：`lines.map(l => l.text).join('\n')` 逐字等于原文，着色实现即使给不全记号也用纯文本片段补齐。

  `lineNumbers` 的行号由皮肤用 `attr()` 画出来，因此**复制代码不会带上行号**，读屏也不会逐行念数字。`startLine` 让摘录与 patch 片段的行号对得上真实文件，`highlightLines` 收 `'3,7-9'` 或行号数组，写错的片段丢掉而不是让整段代码渲不出来。

  `clamp` 给出折叠阈值，`clamped` 是**纯受控**的：折叠态通常由页面上「全部展开 / 全部折叠」统一持有，组件内建一份只会跟它打架；要非受控就套 `collapsible`。折叠按钮带 `aria-expanded` 与指向代码区的 `aria-controls`。

  `complete` 与 `highlighter` 沿用 `code-block` 的取舍：未闭合默认不着色，着色端口返回 `null` 是合法结果、退回纯文本。渲了文件名节点它就成为代码区的可访问名，没渲则用 `translations.code` 兜底。复制不内建，与 `clipboard` 组合。

  **新增** 语义令牌 `--xh-text-code-leading`：代码行距从此有名字，`code-block` 与 `code-view` 都指向它，不再各写一份字面量。

- 1e79021: **Collapsible 的 trigger 接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（disclosure trigger 只换面不缩放）。**
  机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 在开合两态都接；禁用时不进，按住途中转禁用时由机器松开。
  键盘表新增 `collapsible.kbd.press`。三端公开 props 与事件不变。
- 99e8787: Collection Item 家族配方升级到 version 2：新增 `data-xh-collection-context='overlay' | 'page'` 上下文轴、pressed 与 current 状态。overlay 选中保持透明底 + 行尾对号；page 选中为 `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle` + 前导对号，current 另画起始侧 2px 品牌指示条，selected/current 叠加 hover、按下分别取 `--xh-bg-brand-subtle-hover`、`--xh-bg-brand-subtle-active`；open-path 改为与 hover 同档的 `--xh-bg-subtle`；每类标记附 forced-colors 映射（Highlight / HighlightText / ButtonText）。

  Select 条目投影 `data-xh-collection-context='overlay'`。默认外观变化：条目按下面由 `--xh-bg-subtle-active` 改为 `--xh-bg-subtle-hover`（白底阶梯 hover 100 → pressed 200）并由家族统一提供；对号盒随尺寸档 16 / 20 / 24px（Chromium 会把跨两行的对号盒分一半高度给空的说明行，md / lg 条目因此各高 2px / 4px）；公开槽名与三端 API 不变。

- 270d162: 建立由单一 JSON 真源生成的 Collection Item Family Recipe，统一 sm/md/lg 尺寸节奏，prefix/text/description/shortcut/suffix/indicator 六列，以及 rest、hover、keyboard-highlight、selected、selected+highlight、open-path、checked、disabled、loading、error 状态。

  Select item 首批迁入该配方：Headless 投影 `data-xh-collection-*` 角色，并复用统一状态词汇表达选择事实，三端适配器继续只展开 Headless 属性；持久选择保持末端对号，选中叠加高亮仍使用中性面与独立焦点环，正文不加粗、条目宽度不变化。独立 Select 皮肤与 full bundle 共用同一份生成 CSS。

- fa08fb4: **集合件的三种非条目相位补齐：空 `empty`、在途 `loading`、还有更多 `load-more-trigger`。**

  同一个库里「筛完没有结果」这件事，级联和组合框有正式部件、树没有；「远程取数在途」只有表格有；「还有更多，去取下一页」哪家都没有。三条本来就是同一件事——集合件在没有条目可看时处在哪一种相位——现在按同一套名字、同一套收放判据铺开。

  **`loading` 部件**给到八家：`select` / `combobox` / `tree-select` / `cascader` / `mention` / `transfer` / `listbox` / `tree`。配一个新的 `loading?: boolean` prop，缺省 `false`，不写即与此前逐像素相同。为真时条目容器报 `aria-busy`，在途占位顶上来、空态占位让位——两者摆在同一个位置，永远不同屏。给了 `collection` 时收放全归连接层；条目手写时库数不出有几条，那一档只按 `loading` 收放，其余归作者。相位判据与 `table` 一致：已经有条目可看时两个占位都不顶上来。

  **`empty` 部件**补给 `tree`（放在 `root` 里、`tree` 的兄弟——`role=tree` 只许拥有 `treeitem` 与 `group`）。其余七家此前已有。

  **`load-more-trigger` 部件**给 `table` 与 `listbox`，与 `infinite-scroll` 上那一颗同名同角色：还有没有下一页、点了做什么都归作者，连接层只保证取数在途与整列禁用两档点不动，并按 `data-loading` / `data-disabled` 转述给皮肤。它是一颗铺满一行的按钮，带悬停底色与按压缩放。

  八家的根节点同时多出 `data-loading` 一位，供作者接线；在途的观感由只在取数期在场的 `loading` 部件承载，不额外压灰任何东西。

  **新增部件**：`loading` × 9（含 `table` 已有的那一份不计）、`empty` × 1、`load-more-trigger` × 2。**新增 Vue 组件导出**：`XhSelectLoading`、`XhComboboxLoading`、`XhTreeSelectLoading`、`XhCascaderLoading`、`XhMentionLoading`、`XhTransferLoading`、`XhListboxLoading`、`XhTreeEmpty`、`XhTreeLoading`、`XhListboxLoadMoreTrigger`、`XhTableLoadMoreTrigger`。

- e124792: **ColorField 清空按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器
  context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级，按压与清空同一道 `canClear` 守卫（未开 clearable、
  禁用、只读或没有值时不进）；按住途中值被清空、关掉 clearable 或转入禁用 / 只读时由机器自行松开。清空按钮的
  pointerdown 仍拦默认聚焦，焦点留在输入框。键盘表新增 `color-field.kbd.press`。三端公开 props 与事件不变。
- 74004f7: **新增** `color-field` 组件（颜色字段）：一个能手打颜色串的单行框，旁边一块当前颜色的色块。

  - 认 `#rgb` / `#rrggbb(aa)`、`rgb()` / `rgba()`、`hsl()` / `hsla()`；打字只留草稿（`data-editing`），回车或失焦收下后按 `format` 重写成规范写法，`alpha` 决定带不带透明度；Escape 放弃草稿；收不下的草稿留在框里并标成无效。
  - 空串是合法的「没有颜色」：`clearable` 开清空按钮与 Escape 清空；表单出口经 `hidden-input` 提交收下的值，框里的半截字不会被提交。
  - 视觉盒走 Field Chrome、色块走 Swatch 家族、清空按钮走 Action Control 的 field-inset 档；放进 `field` 里时说明、错误与四条状态轴随字段下发。
  - Vue `XhColorField*` 与 `useColorField`；React 同名组件与 hook；自定义元素 `<xh-color-field>`（`value` / `default-value` / `format` / `alpha` / `clearable` / `name` 等 attribute，`translations` 只走 property；`setValue` / `clear` / `commit` 命令式方法与 `canClear` / `editing` 只读属性）；皮肤 `@xihan-ui/styles/color-field.css`，覆盖槽前缀 `--xh-color-field-*`。

- 33aa758: ColorPicker 与 HoverCard 现在复用 Headless Presence 行为资源控制器：逻辑关闭立即令 content `inert` 并退出可访问树，Layer、DismissableLayer 及 ColorPicker FocusScope 延后到有限 CSS 退场完成后释放；退场中重开复用原资源。
- 740e2e7: **ColorPicker 屏幕取色按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级；禁用、只读或环境没有 EyeDropper 时不进；屏幕取色一开
  （窗口随即失焦）、浮层收起，或按住途中转入禁用 / 只读时由机器松开。皮肤里取色按钮的按压规则由 `:active` 改为
  `:is(:active, [data-pressed])`，并在 `forced-colors: active` 下用系统高亮反色画回按压面。键盘表新增 `color-picker.kbd.press`。
  三端公开 props 与事件不变。
- 8503826: **新增** `color-slider` 组件（颜色滑块）：一条只推颜色某一路的滑杆，值是整个颜色串。

  - `channel` 七选一：`hue`（0-360）、`saturation` / `brightness` / `alpha`（0-100）、`red` / `green` / `blue`（0-255）；`format` 决定写法，`alpha` 决定串里带不带透明度（缺省时推透明度那一路带、其余不带）。
  - 轨道渐变由连接层按当前颜色现算写成内联 `background-image`（其余分量不动，只让本通道从 min 走到 max），拇指填当下那一档的颜色；透明度那一路皮肤垫棋盘格。
  - 拖动、键盘（方向键 / PageUp / PageDown / Home / End）、RTL 掉头与竖直排布整份取自内嵌的 `slider` 机器；`onValueChange` 拖动中连发，`onValueChangeEnd` 松手只发一次；灰度处色相靠锚保住。
  - Vue `XhColorSlider*` 与 `useColorSlider`；React 同名组件与 hook；自定义元素 `<xh-color-slider>`（`value` / `default-value` / `channel` / `format` / `alpha` / `orientation` / `dir` / `size` / `name` 等 attribute，`translations` 只走 property）；皮肤 `@xihan-ui/styles/color-slider.css`，覆盖槽前缀 `--xh-color-slider-*`。

- 45e4ab9: ColorSwatchPicker 的 `label` 部件新增投影 `data-disabled`：整组 `disabled` 时标签随之置灰（皮肤的 `--xh-color-swatch-picker-label-fg-disabled` 从此有了真实的消费状态）；单格禁用只是那一格的事，不写到标签上。三端与一致性套件同步断言。
- 5b8a8fd: **ColorSwatchPicker 色格接入按压通道：Space 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（换描边并缩放）。**
  机器 context 新增 `pressedValue`（正被按住的格子，按颜色串记），事件 `PRESS.START { value, disabled? }` / `PRESS.END { value }`；
  守卫 `canPress` 在整组禁用、只读与格子自身禁用时不进，按住途中整组转入禁用或只读时由机器自行松开。role=radio 只有
  Space 是激活键，Enter 那一路没有按压面。ColorPicker 内嵌的预设色板复用同一份 connect，随之接上。键盘表新增
  `color-swatch-picker.kbd.press`。三端公开 props 与事件不变。
- 1b63bf3: **新增** `color-swatch-picker` 组件（颜色色块选择器）：从一组固定颜色里挑一个，每格是一颗 `role=radio` 的色块。

  - 与单选组同一套 roving tabindex：整组一个 Tab 位，四个方向键移焦点并选中、回绕、跳过禁用格，Space 选中；焦点从组外进来落在已选中的格子上。
  - 选中按颜色比不按串比（`rgb(255, 0, 0)` 与 `#ff0000` 是同一格）；`swatches` 给数据时可及名字与禁用从数据里查，格子部件只报 `value`，不写默认内容时按数据自动铺开。
  - 每格的色块面走 Swatch 家族；`readOnly` 只挡落值不挡焦点；表单出口是每格内一份 `inert` 的隐藏原生 radio。
  - Vue `XhColorSwatchPicker{Root,Label,Item}` 与 `useColorSwatchPicker`；React 同名组件与 hook；自定义元素 `<xh-color-swatch-picker>`（`value` / `default-value` / `disabled` / `read-only` / `invalid` / `required` / `dir` / `name` / `size` attribute，`swatches` 与 `translations` 只走 property；格子部件用 `value` / `label` 属性声明）；皮肤 `@xihan-ui/styles/color-swatch-picker.css`，覆盖槽前缀 `--xh-color-swatch-picker-*`。

- 216095b: **新增** `color-swatch` 组件（颜色色块）与 Swatch 色块面家族配方。

  - 色块把一个颜色画成一小块给人看，不接交互：认 `#rgb` / `#rrggbb(aa)`、`rgb()` / `rgba()`、`hsl()` / `hsla()`，解析不出时只画棋盘格底并带 `data-invalid`；`label` 给读屏一个有含义的名字，不给就念颜色串，两者都没有时整块视为装饰。
  - 家族配方 `@xihan-ui/styles/swatch.css`（`recipes/swatch.recipe.json` 生成）：棋盘格底、颜色填充层、描边与 sm / md / lg 尺寸档只有这一份真源，消费者投影 `data-xh-swatch` / `data-xh-swatch-size` 并经私有槽 `--xh-_swatch-color` 写入颜色；高对比模式退出强制着色保住原色，打印保留底色。色块选择器、颜色字段与取色器里的当前色块随后都改吃它。
  - Vue `XhColorSwatch`；React 同名组件；自定义元素 `<xh-color-swatch>`（`value` / `size` / `label` 三个 attribute）；皮肤 `@xihan-ui/styles/color-swatch.css`，覆盖槽前缀 `--xh-color-swatch-*`。

- e2956f1: **Combobox 候选、展开按钮与清空按钮接入按压通道：Enter / Space 与触屏按住投影 `data-pressed`，与指针 `:active`
  同一副按压面。** 机器 context 新增 `pressedPart`（`item` / `trigger` / `clear-trigger`）与 `pressedValue`（候选
  value，两个按钮记 null），根级事件 `PRESS.START { part, value?, disabled? }` / `PRESS.END { part, value? }` 两个
  状态都认；守卫 `canPress` 在禁用、只读或加载时三者都不进，候选自身禁用（部件声明或 collection）时不进，清空按钮没有
  东西可清时不进；`endPress` 只松开 part + value 对应的那一个，open 态 exit 时候选随浮层收起一并松开，按住途中转入
  禁用 / 只读 / 加载或值与输入串都被清空时由机器自行松开。焦点恒在输入框：候选的键盘按压由输入框代发（Enter 按住时
  高亮候选投影），候选自己只接触屏；两个按钮在焦点落到自己身上时由 Enter / Space 按住投影。Collection Item（overlay
  语境）与 Action Control（field-inset 档）家族配方的按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增
  `combobox.kbd.press`。三端公开 props 与事件不变。
- a2a1be7: **Command 接入 Collection Item 配方：面板改 overlay 圆角 + sheet 三件套，命令补按下面，结果列表三端接自绘条。**

  - 命令投影 `data-xh-collection-item` / `-size` / `-context='overlay'`，`item-text` 落 `text` 槽。`aria-selected` 仍跟着活动候选走，家族的浮层选中面映射到与悬停同一档（`--xh-bg-subtle`），不投影对号槽，视觉上仍不绘制对号或选中底；按下 200（`--xh-bg-subtle-hover`，此前零反馈）与禁用面由家族给，新增 `--xh-command-item-bg-pressed`。
  - 面板由「surface 8px 圆角 + `--xh-bg-surface` + `--xh-elevation-sheet` 无描边」改为与 Dialog 同档：`--xh-shape-overlay` 12px 圆角，`--xh-material-elevated-border` 描边 + `--xh-material-elevated-bg` 底 + `--xh-material-elevated-shadow` 影，新增 `--xh-command-border`；`--xh-command-bg` / `--xh-command-fg` / `--xh-command-shadow` / `--xh-command-radius` 槽名不变、缺省随之改变。
  - 结果列表接自绘条：Vue / React `useScrollbars`、Web Components `ScrollbarsController`，壳是面板自己，条子走 4px 档；list 补 `overscroll-behavior: contain`，content 声明 `--xh-scrollbar-track-bg: transparent`。
  - 定位层与面板上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档。
  - 皮肤体积基线随面板三件套与家族槽映射重落（10621 → 11969 字节）。

- 652936c: **Command 命令接入按压通道：Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器 context 新增
  `pressedValue`（命令 value），根级事件 `PRESS.START { value, disabled? }` / `PRESS.END { value }` 两个状态都认；守卫
  `canPress` 在加载中不进，命令自身禁用（部件声明或清单）时不进；`endPress` 只松开 value 对应的那一条，open 态 exit 时随
  面板收起一并松开，按住途中转入加载时由机器自行松开。焦点恒在检索框，命令的键盘按压由检索框代发（Enter 按住时锚点命令
  投影），命令自己只接触屏。Collection Item（overlay 语境）家族配方的按压选择器已是 `:is(:active, [data-pressed])`；
  键盘表新增 `command.kbd.press`。三端公开 props 与事件不变。
- 57adc57: Command 与 Tooltip 现在由 Headless Presence 资源控制器持有真实退场资源：逻辑关闭立即令 content
  `inert` 并退出可访问树，Layer、DismissableLayer 及 Command 的 FocusScope、滚动锁与背景失活延后
  到全部有限 CSS 退场完成后释放；退场中不重复消解，重开复用原资源。Tooltip 原有开闭延时与
  trigger/content 间悬停语义保持不变。
- 2c5c5ac: **新增** `command` 组件（命令面板）：Vue 与 Web Components 两侧同时可用，组件数 125 → 126。

  一块盖在页面上的检索面板：打字筛出命令，方向键选，回车执行。功能散在很多层菜单里、
  用户知道要做什么却找不到入口时用它。

  它由既有地基组合而成，没有新造轮子：浮层的开合、焦点陷阱、滚动锁与背景失活照 `dialog` 那一套；
  检索框的 `role=combobox` 与 `aria-activedescendant` 照 `combobox`；结果列表是 `role=listbox`；
  唤起的快捷键与行尾的键帽用 `hotkeys`，命中片段的标注用 `highlight`——后两件由使用者组合，
  库不把它们焊进来。

  与 `combobox` 的分工：那一族把过滤留给调用方，这一族自己做。命令清单经 `collection` 交进来，
  按检索串逐词筛（`keywords` 让一条命令同时认英文名、拼音与旧称）、按 `group` 归组、空组自动丢掉。
  条目节点只报 `value`，此刻露不露面由连接层打的 `hidden` 说了算——铺开与手写部件因此产出同一棵 DOM。
  远端检索把 `filter` 置否即可关掉内置过滤。

  承诺的行为：面板是模态浮层，Escape 与点遮罩收起、收起后焦点还给触发按钮；焦点全程在检索框，
  锚点经 `aria-activedescendant` 报给读屏，方向键跳过禁用项；打字后锚点自动钉回首条命中项；
  空态与在途两个占位不同屏。`closeOnSelect` 决定选完收不收。

  实现细节，不进承诺：过滤与方向键落点走的是数据而不是活 DOM（因此开场首帧锚点就准）；
  面板贴着视口上沿摆，位置由皮肤的 inset 排布，不问定位引擎要坐标。

  动效沿用既有关键帧，不新增名字：遮罩 `xh-fade-in` / `xh-fade-out`，面板 `xh-overlay-pop-in`
  （`--xh-_overlay-enter-down` 让它从上方落下一小段）与 `xh-pop-out`，结果逐条 `xh-rise-in`，
  交错间隔走 `--xh-motion-stagger-step`，第六条起统一钉在第五级。

  体积：新增一份皮肤 `command.css`（去注释压空白后 11.1 kB），`.size-limit.json` 里 styles 那条的
  限额未动。

  新增的公开面：`@xihan-ui/headless` 14 个值导出与 13 个类型导出（`connectCommand` / `commandMachine` /
  `commandAnatomy` / `commandMeta` / `commandKeyboard`、过滤那一层的 `normalizeCommandQuery` /
  `matchesCommandTerms` / `flattenCommandGroups` / `resolveCommandGroups` / `resolveCommandNode` /
  `navigateCommandResults` / `COMMAND_UNGROUPED`，以及 `CommandSchema` / `CommandApi` /
  `CommandNode` / `CommandGroup` 等类型）；`@xihan-ui/vue` 12 个组件加 `useCommand` 与
  `CommandRootSlotProps` / `CommandContext`；`@xihan-ui/web-components` 的 `<xh-command>` 与
  `XhCommandElement`（17 个 attribute，另有 `collection` / `groups` / `translations` 三个 property
  与 9 个取数口）；`@xihan-ui/styles` 多一条子路径导出 `@xihan-ui/styles/command.css`，随之出
  55 个使用者槽（`--xh-command-*`）。

- 49ed6b0: **修复**四处「想改一处视觉，改不动，或者调 A 把 B 一起改了」。四处都补了新槽名；被顶替的旧名不留兼容位，删掉的名字逐条列在「摘掉全部旧名兼容层」那份里。

  **toggle-group 整件不接语气轴。** 同族的 toggle 与 segmented 都发 `data-tone`，只有它不发，选中档的底、悬停底、按下底、前景与描边一律钉死在品牌色上——把一组开关放进 `data-tone="danger"` 的区域里，旁边的 toggle 变红，它一点不变。补上 `tone` prop 与 `data-tone`，选中档与「禁用且选中」档改读语气槽（`--xh-_tone` / `-hover` / `-active` / `-on`），没有语气时逐值退回原来的品牌配色。使用者的组件槽仍排在语气之前：写了 `--xh-toggle-group-item-bg-on` 就以它为准。顺带把作用在条目上的圆角槽改名成带部件段的 `--xh-toggle-group-item-radius`，与同文件另外 22 个条目槽同段；`--xh-toggle-group-radius` 已删。

  **button-group 把使用者的圆角槽写成 0。** 组在根上直接写 `--xh-button-radius: 0` 让段与段接成一条，可那正是使用者改按钮圆角的入口：设了胶囊按钮，进了组就静默归零，而且组内怎么写都盖不回来——继承来的值压不过组根上的那条声明。改成写私有槽 `--xh-_button-group-radius`（与同文件高度、内距、间距、字号四项一致），按钮的圆角兜底链插进这一层。不写覆盖时段与段照旧是直角，两端的圆角照旧归 `--xh-button-group-radius` 管。

  **navigation-menu 的两种面板形态共用一个内衬槽。** 逐项面板 content 的默认内衬是一档，共享外壳 viewport 是两档，两处却都读 `--xh-navigation-menu-content-p`——使用者一改，两者一起走，缺省的这一档差值再也调不开。外壳另立 `--xh-navigation-menu-viewport-p`，缺省仍是两档；`--xh-navigation-menu-content-p` 从此只管 content 那一处。

  **typography 一个槽吃掉六个语气。** `--xh-typography-text-fg` 同时管次要文字档与全部六个语气档，两条规则同权重：想把次要文字调淡一点，六族语气当场一起塌成同一个灰。拆成 `--xh-typography-text-fg-muted` 与 `--xh-typography-text-fg-tone`，`--xh-typography-text-fg` 已删。

- 21bcb16: **ContextMenu 接入 Collection Item 配方：条目按下面由 300 改 200，浮层条子走 4px 档并补 overscroll 隔离。**

  - 条目投影 `data-xh-collection-item` / `-size` / `-context='overlay'`，`item-text` 落 `text` 槽、`item-indicator` 落 `prefix` 槽（常显前导图标，不是选中对号）、`item-description` 落 `description` 槽，分隔线投影 `data-xh-collection-separator`；子菜单触发项由子层的 Menu 机器合并同一批标记并在子层开着时报 `data-in-path`。
  - 悬停 / 键盘锚点 100（`--xh-bg-subtle`）、按下 200（`--xh-bg-subtle-hover`，此前是 `--xh-bg-subtle-active` 300）、打开路径与 hover 同档、禁用面都由家族给，皮肤只映射公开槽；`--xh-context-menu-item-bg-pressed` 缺省随之改变。
  - 标记位盒尺改随家族按档下发的 `--xh-icon-size`（md 20px）；根与定位层上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档，content 上的重复声明删除。
  - content 补 `overscroll-behavior: contain`；三端自绘条改传 `size: 'sm'`（浮层里的条子走 4px 档）。

- 921463b: **ContextMenu 条目接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  触发区的长按等待已占用 `PRESS.START` / `PRESS.END`（`closed → pressing`，投影 `data-pressing`），条目的按压另起
  事件 `ITEM.PRESS.START { value, disabled }` / `ITEM.PRESS.END { value }`，写入新增的 context `pressedValue`，不复用
  `pressing` 状态；守卫 `canPressItem` 在条目禁用（部件声明或 collection）时不进，`endItemPress` 只松开 value 对应的
  那一条，open 态 exit 时由机器自行松开。条目 getter 投影 `data-pressed`，Collection Item 家族配方的按压选择器已是
  `:is(:active, [data-pressed])`；键盘表新增 `context-menu.kbd.press`。三端公开 props 与事件不变。
- fa08fb4: **数据展示族补能力：描述列表补跨列、统计数补涨跌、时间线补坐标列、JSON 视图补空态、树与 JSON 视图补形态轴、无限滚动补取下一页的按钮。** 纯新增，公开面一个名字都没删。

  **描述列表的跨列。** `descriptions` 的 `getItemProps` 从零参改成收一个可选的 `DescriptionsItemProps`（`{ span?: number }`），产出 `style.gridColumn`；`span` 钳在 1 与当前 `columns` 之间——跨出网格的格子会另起一行，比截断更难看。旧的零参调用照样成立。Vue 侧 `XhDescriptionsItem` 补 `span` prop，Web Components 侧从格子自己的 `span` 特性上读。

  **统计数的涨跌。** `statistic` 补 `trend` 部件与 `trend` prop（`up` / `down` / `flat`），方向落成部件上的 `data-direction`，皮肤据它出兜底箭头——示例里不必再手打箭头。`trend` 与 `tone` 保持正交，方向与颜色互不联动：跌也可以是好事（差错率、退货率），要不要联动由作者自己定。新增令牌 `--xh-glyph-mark-arrow-down`（`arrow-up` 与 `minus` 早已在册）。

  **时间线的坐标列。** `timeline` 补 `label` 部件：与内容对置的那一列，装这一条的日期或版本号。竖排三种侧别各给它一条轨道——结束侧占线之前那列、起始侧占线之后那列、逐条交替时恒在内容对面，时间戳因此不再跟着内容左右横跳。`time` 留在 `content` 里不动，两者语义不同：`label` 是这一条的坐标，`time` 是内容的一部分。横排不为它单开轨道。

  **JSON 视图的空态。** `json-viewer` 补 `empty` 部件与 `api.isEmpty` / `api.emptyText`：一行也摊不出来时（`value` 没给或给的是 `undefined`）由它说话，有行可摊时组件给它打 `hidden`。文案走新增的 `translations.empty`（缺省 `No data`），Vue 侧另有一个 `empty` 插槽，Web Components 侧由元素铺兜底文案。**这一件会改 DOM**：两个适配器都会在根里多渲一个 `[data-part='empty']` 节点，有数据时它带 `hidden` 不占位置；写了 `:last-child` 一类结构选择器的使用者要复核。

  **两条形态轴。** `tree` 与 `json-viewer` 各补 `variant`（`'plain' | 'surface'`），落成根上的 `data-variant`。**缺省是 `surface`，逐值与从前相同**；`plain` 是新增档，边框留着但转成透明——去掉外框不会让行的位置跳一格。皮肤同批把那两条边框与底色的声明改成「使用者令牌 → 私有槽 → 语义令牌」三级，使用者写的 `--xh-tree-border` / `--xh-json-viewer-bg` 仍排在形态之前。

  **无限滚动的键盘等价通路。** `infinite-scroll` 补 `load-more-trigger` 部件：一颗真按钮，点它与哨兵进可视区走同一段（机器新增 `LOAD` 事件，取数中与关掉两段同样不响应），按钮在这两段自动 `disabled` 并带 `data-loading` / `data-disabled`。读屏在虚拟光标模式下不产生滚动事件，只靠哨兵那条路取不到第二页——这颗按钮是它的等价入口。**文案由作者写在按钮里，组件不代填可及名字**：写死一句英文会与可见文字对不上，读屏念的与眼睛看的就分了家。部件是可选的，不写它的页面 DOM 一字不变。文档首段同批改口径：本组件是「取下一页」的通用触发器，滚动只是默认的触发方式。

  体积（去注释压空白后）：`statistic.css` 2190 → 3559 字节、`timeline.css` 9561 → 11643 字节、`json-viewer.css` 7740 → 8710 字节、`tree.css` 13253 → 13455 字节、`infinite-scroll.css` 447 → 2123 字节；`descriptions.css` 未动。涨的是新增部件的排版块与两条形态轴的槽赋值。

- 441c426: **DateField 清空按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器
  context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级，守卫 `canPress` 与清空按钮的显隐同一口径（可编辑且在用的
  段里填了哪怕一段，禁用、只读或一段都没填时不进）；按住途中段位被清空或转入禁用 / 只读时由机器自行松开。清空按钮的
  pointerdown 仍拦默认聚焦，焦点留在段位上。date-picker / date-range-picker 自家的清空按钮由各自的根机器负责，不在此列。
  键盘表新增 `date-field.kbd.press`。三端公开 props 与事件不变。
- fa05663: **DatePicker 触发钮、清空钮、确认钮、快捷选项与时间格接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针
  `:active` 同一副按压面。** 编排机器 context 新增 `pressed`（按 key 记住正被按住的那一个，新增导出类型 `DatePickerPressedKey`；
  日历里的翻页钮、标题与日期格由 calendar-picker 自己投影），事件 `PRESS.START` / `PRESS.END` 挂根级：整体禁用谁都不进；
  只读时触发钮与确认钮只管开合、照有回执，清空钮、快捷选项与时间格与它们的写值同一道门不进；与模式不配、不可用或作者禁用的
  快捷选项不进，藏起的确认钮不进。浮层收起时浮层里按住的部件由机器自行松开（Enter 在 keydown 即写值 / 确认收起，不再有 keyup）；
  按住途中转入禁用 / 只读或值被清空同样自行松开。键盘表新增 `date-picker.kbd.press`。三端公开 props 与事件不变。
- 9e57b36: **DateRangePicker 触发钮、清空钮与快捷选项接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副
  按压面。** 编排机器 context 新增 `pressed`（按 key 记住正被按住的那一个，新增导出类型 `DateRangePickerPressedKey`；日历里的
  翻页钮、标题与日期格由 calendar-range-picker 自己投影），事件 `PRESS.START` / `PRESS.END` 挂根级：整体禁用谁都不进；只读时
  触发钮照常展开、照有回执，清空钮与快捷选项与它们的写值同一道门不进；不成一对、不可用或作者禁用的快捷选项不进。浮层收起时
  浮层里按住的部件由机器自行松开（Enter 在 keydown 即写值收起，不再有 keyup）；按住途中转入禁用 / 只读或值被清空同样自行松开。
  键盘表新增 `date-range-picker.kbd.press`。三端公开 props 与事件不变。
- d374f89: **新增** `date-range-picker` 组件（日期范围选择器）：起止两组可键入的分段日期框、`range-separator`、日历触发器与内嵌 `calendar-range-picker` 的浮层组合成一个字段，承接原 `date-picker` `selectionMode="range"` 那一路。

  - 值恒为区间两端 `[start, end]`，按位存放，空缺的一端用空串占位（只填了终点是 `['', end]`），受控回写按同一份下标认领；`api.start` / `api.end` 直接取两端，两端都落定时 `periodValue` 给出周期首尾与回显键。
  - `name` 与 `endName` 各自决定两份 `hidden-input` 参不参与提交；`segment-group` 带 `data-index`（0 起点、1 终点），方向键换段不跨组，两组各报「开始日期」「结束日期」（`translations.startDate` / `endDate`）。
  - 浮层里是范围日历：先落起点再落终点，两端都落定才写值并（`closeOnSelect`）收起；`min` / `max` / `isDateUnavailable(value, anchor)` / `allowsNonContiguousRanges` / `visibleCount` / `granularity` 一并转给日历；终点早于起点或任一端越界时整个字段标为不合法。
  - `presets` 只收区间（`start/end` 写法），`dateRangePickerPresetRange` / `dateRangePickerPresetMonth` / `dateRangePickerPresetYear` 三个纯函数按时区算「近 N 天」「本月」「今年」。
  - Vue `XhDateRangePicker*` 与 `useDateRangePicker`；React 同名组件与 hook；自定义元素 `<xh-date-range-picker>`（`value` / `default-value` 是数组，只走 property）；皮肤 `@xihan-ui/styles/date-range-picker.css`，覆盖槽前缀 `--xh-date-range-picker-*`。

- 38efe68: 修复日期时间选择器的完整分段显示，统一清空按钮与选择图标的互斥状态，并为字段聚焦、日历按压和组件内部滚动补齐一致的反馈。
- 1587d60: DatePicker 与 TimePicker 现在复用 Headless Presence 行为资源控制器：逻辑关闭立即令 content `inert` 并退出可访问树，Layer、DismissableLayer 与 FocusScope 延后到有限 CSS 退场完成后释放；退场中重开复用原资源并重新激活焦点域。
- 2c2e470: **修复**三处「操作发生了，但屏幕上看不出来」。

  **context-menu 触屏长按全程零反馈。** 触屏没有右键，菜单靠长按计时打开；此前这段等待里触发区一动不动，用户当成没按上就提前抬手，抬手事件把计时掐掉——症状是「右键菜单在手机上根本打不开」。触发区在按住期间压一档中性轻底当回执，新增使用者槽 `--xh-context-menu-trigger-bg-pressing`。只换底色不做缩放：触发区是作者的整块内容，缩放它会把作者自己的排版一起抖起来。`check-press-feedback` 相应认得第二种形态——反馈由状态属性驱动、比底色而非比缩放——并把 context-menu 收进名单。

  **approval 判定在途时还能按出第二条拒绝。** 提交中批准钮已经锁住，拒绝钮却没有任何闸门：状态机要等宿主回话才落定，这段空窗里再按一次就送出第二条判定，闸门后面的系统会收到两条相互矛盾的结论。拒绝钮按批准钮同构接上 `aria-disabled` / `aria-busy` / `data-loading` 与点击守卫，皮肤补上对应的置灰档（新增 `--xh-approval-deny-border-off` / `--xh-approval-deny-bg-off`）。Escape 是这颗钮的键盘等价物，同一道闸门一起接上——只锁按钮的话，等待期里换只手按 Escape 照样打得出第二条。

  锁的只是人手按的那两条路。机器这一层的 `DENY` 不变：超时、卸载兜底与宿主的 `deny()` 入口照旧无条件走得通，「拒绝永远拒得掉」这条不变量仍由状态机结构保证。

  **file-upload 传失败与传完的行渲染完全一致。** 连接层早已把相位发在 `data-state` 上，皮肤却一条都没消费，于是用户看不出哪一条失败、也就不知道该点哪一条的重试——组件自带的重试能力等于按不到。补上 error 一档：红边加红字（新增 `--xh-file-upload-item-border-error` / `--xh-file-upload-item-fg-error`），并在行首补一枚警示字形——只靠颜色的话，色觉障碍用户与灰度打印下这一档等于没有。

- fc89b39: **`descriptions` 里作者写在某一格上的 `span`，改由皮肤逐档决定认不认。**

  这一格的跨列数此前是连接层直接写死的 `grid-column` 行内样式。行内样式盖过样式表里的一切规则，于是皮肤那条「窄档每格横跨所有列、一行只摆一组」对带 `span` 的格整个失效——而 `span` 的本意是「这一格要比别人宽」，窄档里它反而**比不带 `span` 的邻居窄一半**，宽窄倒过来了。

  实测（300px 视口、`columns=4`、第二格 `span=2`）：不带 `span` 的三格各 300px，带 `span` 的那格只有 **144px**，右边留着 150px 的空底；375px 视口里那一格的取值只分到 **181.5px**，一个地址要多折一行。现在四格都是 300px，取值拿到整行的 375px。

  改法：`getItemProps` 不再写 `style.gridColumn`，改把这个数落成 `--xh-_descriptions-item-span`（没写 `span` 即落空串把槽摘掉）；皮肤在窄档照旧 `grid-column: 1 / -1`，`span` 一律不认，宽档写 `grid-column: span var(--xh-_descriptions-item-span)` 把它接回来。

  逐档的认与不认：

  - 窄档（一行一组）：不认。二到六列每格都占满整行。
  - 768px 档的四列与六列（一行两格）：不认。一行只有两格时，认了 `span` 的那格照样比邻居窄。
  - 768px 档的二列与三列、1024px 档的四五六列（按作者写的列数摆）：认。实测 1100px 视口、`columns=4`，不带 `span` 的格 266px、带 `span=2` 的 544px（两条轨道加中间那道 12px 的缝），与改前逐一相等。

  `span` 的钳位没动（小于 1 按 1 算，超过列数按列数算）。不带 `span` 的格解析成 `span 1`，与从前的 `auto` 摆法等价，计算样式快照里不含 `grid-column`，三家适配器逐帧对拍不受影响。三家适配器都只是把 `getItemProps` 原样铺开，没有各自的改动。

  **够不着的那一档**：带边框时那套画网格线的 `nth-child` 规则按「每格宽度一致」算行首与首行，一份描述里混进 `span` 之后行的相位会错开，某几格的边线画不准。这一条在改动前后一样，不在这次的范围里。

- ae38d9a: **Dialog 触发器与关闭按钮接入 Action Control 与按压通道，说明文字改说明档，模态正文滚动归档。** 连接层的
  trigger 新增稳定属性 `data-xh-action-control` / `data-xh-action-profile="text"` / `data-xh-action-display="always"` /
  `data-xh-action-size="md"` / `data-xh-action-variant="outline"`；close-trigger 新增
  `data-xh-action-profile="icon"` / `data-xh-action-size="sm"` / `data-xh-action-variant="ghost"`。作者以 asChild
  换成自己的按钮时，家族标记不落到它身上。机器新增按压通道（`context.pressed` 记正被按住的那颗：`trigger` /
  `close-trigger`，导出类型 `DialogPressedPart`；Drawer 跑的是同一台机器，其事件表同步多出 `PRESS.START` /
  `PRESS.END`），Space / Enter 与触屏按住期间该按钮投影 `data-pressed`，面板收起时一并松开；键盘表新增
  `dialog.kbd.press`。

  视觉默认变化：trigger 此前是 UA 裸按钮，现由家族配方按 outline 列给出 md 档盒型、中性描边、悬停
  `--xh-bg-subtle`（100）→ 按下 `--xh-bg-subtle-hover`（200）并 0.97 缩放。close-trigger 删除自写的悬停 200 / 按下
  300、聚焦铺 `--xh-material-elevated-focus-surface` 实体底，改由配方 ghost 列给出（悬停 100 → 按下 200，焦点面透明吃
  库环）；作者塞入的图标由随文 1em 改为随档 16px。description 字号缺省 `--xh-text-body-size` 14 →
  `--xh-text-secondary-size` 13。content 的 `--xh-icon-size` 缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md`。
  body 新增 `overscroll-behavior: contain` 与带 `:not([data-xh-scrollbar])` 守卫的 `scrollbar-gutter: stable`。

  公开槽 `--xh-dialog-close-size / -radius / -fg / -fg-hover / -bg-hover / -bg-active / -bg-focus / -fg-focus` 改为桥接
  到配方之前（`-bg-focus` / `-fg-focus` 桥到配方的 focus-visible 面，缺省不再铺实体底而是透明底 + 悬停字色，槽本身
  保留）。

- 09a1a45: Dialog 与共用机器的 Drawer 在退出期间立即失活内容，保持模态资源直到内容和遮罩实际完成退出，并提供 onExitComplete/exit-complete 通知。重开撤销旧退出且恢复原焦点域，卸载立即清理。

  Presence.claimExit 删除 timeoutMs 参数，CSS 退出不再猜测声明时长或首个事件完成，而等待全部实际有限动画对象完成或取消；自定义租约必须由创建方完成或取消。FocusScope 增加 reactivate()，供保留中的焦点域恢复域内焦点。

- 0308154: 新增框架无关的 DialogService controller，统一管理请求排队、单次结算、真实退出身份、动作 attempt 与宿主失败或卸载时的队列清场。

  Vue、React 与 Web Components 的 DialogService 改为共享该控制器；各端公开 API、Promise 结算时点、动作错误语义及渲染结构保持不变。

- ccec02d: **新增** `diff-view` 组件：一份改动的逐行呈现，单栏与并排两种形态，Vue 与 Web Components 两侧同时可用。

  **两个入口归一到同一个模型**：`computeTextDiff(before, after)` 拿新旧两版全文算（Myers 最短编辑脚本），`parseUnifiedPatch(patch)` 解析统一格式的补丁；组件只认模型，两种输入在 AI 场景里都真实存在。另导出 `diffStats(model)` 数增删。

  **着色在建模时一次算好，不在连接层跑。** `computeTextDiff` 手里有两份完整文本，整体切一次再按行取，跨行的块注释与多行字符串才不会着错色；`parseUnifiedPatch` 拿不到完整文件，因此**一律不填着色**——宁可不着色也不错着色，与代码视图「未闭合默认不着色」是同一条取舍。

  `maxLines` 是必须有的上限：AI 会吐超大文件，超出即截断并在根上标出来。编辑距离超过内部上限时整段按「全删全增」呈现——那种情况下两份文本几乎没有共同行，逐行对齐既算不快也读不出意义。

  表格语义完整：`role=table` 配 `role=row` 与 `role=cell`，带 `aria-rowcount` / `aria-rowindex` / `aria-colcount` / `aria-colindex`。**列数只数真正暴露的内容列**——行号不算列，它不给 role、对读屏隐藏、由皮肤用 `attr()` 画出来，所以复制差异不会带上行号。并排视图里空的那一侧**照发格子**，否则列号会串位。每一行都带一段视觉隐藏的变更类型文字：变更不能只靠颜色传达。

  **刻意不采表格那套行级 roving**：只读差异不是网格，给每份差异一个吞方向键的焦点组会把页面滚动抢走，而读屏本来就有表格浏览模式。整份差异只占一个 Tab 停靠点。

  `contextLines` 把远离变更的连续上下文折成一格，展开集合可受控。

  **新增** 语义令牌 `--xh-diff-added-bg` / `--xh-diff-added-fg` / `--xh-diff-removed-bg` / `--xh-diff-removed-fg`：增删两色随主题明暗切换。

- 12958c2: **DiffView 的展开按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（disclosure trigger 只换面不缩放）。**
  diff-view 机器 context 新增 `pressedValue`（按折叠格 id 记），事件 `PRESS.START { value }` / `PRESS.END { value }`；按住途中那一格被展开
  （Enter 在 keydown 即 click，折叠格离开行序）时由机器松开，受控写回同样松开。`<xh-diff-view>` 在行序未变时也刷新展开按钮的属性，
  按压面不再被「内容未变不重铺」挡住。键盘表新增 `diff-view.kbd.press`。三端公开 props 与事件不变。
- 02713ab: **DownloadTrigger 接入 Action Control 形态矩阵与按压通道。** 连接层的 root 新增稳定属性
  `data-xh-action-variant`（缺省 `subtle`，只有 `solid` 才品牌实心），`data-variant` 不传时显式落 `subtle`；
  机器新增按压通道，Space / Enter 与触屏按住期间 root 投影 `data-pressed`（禁用或取数在途不进入），键盘表
  新增 `download-trigger.kbd.press`。皮肤删除六支形态私有槽、四档形态块、三档尺寸块、自写的 hover /
  active / :disabled 面与整段自写盒型（display / 高度 / 内距 / 边 / 底 / 字号 / 手型 / 过渡），颜色、几何、
  0.97 按压缩放（此前锁 `scale: none`）、换底与 44px 命中区由家族配方给出（没写内容的按钮 ::after 被兜底
  字形占着，粗指针命中区改由空着的 ::before 扩）；公开槽 `--xh-download-trigger-bg / -bg-hover / -bg-active / -bg-disabled / -fg / -border / -border-hover / -border-disabled / -shadow-hover / -h / -px / -gap / -font-size / -icon-size` 改为桥接到配方之前（solid 不再悬停抬影，`-shadow-hover` 缺省 none）；取数在途
  的圆环颜色改取加载态前景；加载环由 pill 改 circle。
- 31ab5d8: **Drawer 面板改 M4 sheet 三件套并走 slide 入场，触发器与关闭按钮接入 Action Control 与按压通道。** 连接层的
  trigger 新增稳定属性 `data-xh-action-control` / `data-xh-action-profile="text"` / `data-xh-action-display="always"` /
  `data-xh-action-size="md"` / `data-xh-action-variant="outline"`；close-trigger 新增
  `data-xh-action-profile="icon"` / `data-xh-action-size="sm"` / `data-xh-action-variant="ghost"`。作者以 asChild
  换成自己的按钮时，家族标记不落到它身上。Space / Enter 与触屏按住期间该按钮投影 `data-pressed`（记在与 Dialog 共用的
  机器 `context.pressed` 里，抽屉收起时一并松开），键盘表新增 `drawer.kbd.press`。

  视觉默认变化：content 由 `--xh-bg-surface` 底 + `--xh-elevation-sheet` 影、无描边，改为
  `--xh-material-elevated-border` 1px 描边 + `--xh-material-elevated-bg` 底 + `--xh-material-elevated-shadow`
  （新增公开槽 `--xh-drawer-border`；`--xh-drawer-bg / -shadow / -fg` 缺省随之改为 elevated 令牌）；四向入场由
  `--xh-motion-duration-enter` + `--xh-motion-ease-enter-strong` 改为 `--xh-motion-duration-slide`（320ms）+
  `--xh-motion-ease-slide`，退场不变；blur 遮罩补 `-webkit-backdrop-filter`。trigger 删除自写的描边盒型（静息
  `--xh-bg-canvas` 底、悬停 200、按下 300、只缩放）改由配方 outline 列给出（静息透明底，悬停 `--xh-bg-subtle` 100 →
  按下 `--xh-bg-subtle-hover` 200 并 0.97 缩放）；展开期间的压住面由 `--xh-bg-subtle-active` 改为悬停同档的
  `--xh-bg-subtle`，该态的 currentColor 环规则与 `:disabled` 置灰规则删除；作者塞入的图标由随文 1em 改为随档 20px。
  close-trigger 删除自写的悬停 200 / 按下 300，改由配方 ghost 列给出（悬停 100 → 按下 200）；图标改随档 16px。
  description 字号缺省 14 → `--xh-text-secondary-size` 13。root / content 的 `--xh-icon-size` 缺省改
  `--xh-glyph-size-md`。content 与 body 新增 `overscroll-behavior: contain`，body 新增带 `:not([data-xh-scrollbar])`
  守卫的 `scrollbar-gutter: stable`。

  公开槽 `--xh-drawer-trigger-gap / -h / -px / -radius / -font-size / -bg / -fg / -border / -bg-hover / -border-hover / -bg-active / -bg-open / -border-open`、`--xh-drawer-close-size / -radius / -fg / -fg-hover / -bg-hover / -bg-active`
  改为桥接到配方之前；新增 `--xh-drawer-close-bg-focus` / `--xh-drawer-close-fg-focus`，桥到配方的 focus-visible 面
  （与 Dialog 关闭钮同名同缺省：透明底 + 悬停字色）。

- 009167e: **Editable 编辑 / 提交 / 撤销三颗按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副
  按压面。** 机器 context 新增 `pressed`（按 part 键记住正被按住的那颗，新增导出类型 `EditablePressedPart`），事件
  `PRESS.START` / `PRESS.END`：预览态只认编辑按钮（禁用 / 只读时不进），编辑态只认提交 / 撤销按钮；进出编辑态时由机器
  自行松开（Enter 在 keydown 即激活，随后按钮藏起不再有 keyup），按住编辑按钮途中转入禁用 / 只读同样自行松开。
  提交 / 撤销按钮的 pointerdown 仍把焦点摁在输入框里。键盘表新增 `editable.kbd.press`。三端公开 props 与事件不变。
- 7b187ca: **收敛表单一族的错误播报**：一次校验失败只留一处打断式活区。

  原先 `form` 的错误摘要、`field` 的错误文案、`fieldset` 的错误文案三处都发 `role="alert"`。`role="alert"` 隐含 `aria-live="assertive"`，规范行为是打断当前朗读——整表提交失败时三处同帧翻出，读屏被连着打断，用户听到的是几个半句，一个完整的都没有。

  现在：

  - `form` 的 `error-summary` 保持 `role="alert"`，并补上显式的 `aria-live="assertive"` 与 `aria-atomic="true"`。它是提交失败那一刻唯一打断朗读的活区——只发一次，且带着错误条数与逐条链接，是用户当下最需要立刻知道的那一条。
  - `field` 与 `fieldset` 的 `error-text` 从 `role="alert"` 改为 `role="status"` + `aria-live="polite"` + `aria-atomic="true"`：翻转时排队播报，不打断。这两段文案本来就挂在控件（或 `fieldset` 根）的 `aria-describedby` 上，焦点落过去时读屏会再念一遍；脱离 `form` 单用时按失焦校验翻出的那一条也仍然播报得出来。

  **注意**：靠 `field` / `fieldset` 错误文案打断朗读的用法不再成立，打断式播报统一由 `form` 的错误摘要承担。三处的 `role` 都进了两个适配器发出的 DOM，按 `role="alert"` 定位错误文案的测试需要改成 `role="status"`。

- fa08fb4: **反馈与状态族补十一项能力，全部是加法：不渲染新部件、不写新 prop 的既有用法逐值不变。**

  **`alert` 补 `content` 与 `action` 两个部件。** `content` 是文本列容器，套上它标题与说明就排成真正的一列；不套时 root 那层 `flex-wrap` 的旧排法一字未动。`action` 是操作槽，圈出按钮区、自占一行——此前全族只有 `alert` 是「能关不能做」的一件。Vue 侧新增 `XhAlertContent` / `XhAlertAction`，Web Components 侧新增两个 `csspart`。新增覆盖槽 `--xh-alert-content-gap` 与 `--xh-alert-action-gap`。

  **`toast` 补 `indicator` 与 `progress` 两个部件。** `indicator` 让作者换得掉那枚严重度字形：不渲染它时 root 伪元素上的兜底字形照旧，渲染了就由 `:has()` 让位，一行里不会出现两枚图形；部件为空时皮肤按 `data-severity` 画同一套兜底字形（`loading` 那一档连自转一起带上，并各自配了两块减弱动效停表）。`progress` 是倒计时条：连接层把机器算出的停留时长写进 `--xh-toast-progress-duration`，不自动消失的那些整条收起；指针悬停或焦点停留把计时按住时，动画随 `data-paused` 一并停住。新增 api 只读字段 `duration`，新增覆盖槽 `--xh-toast-progress-thickness` / `--xh-toast-progress-bg`。

  **`notification` 补 `item-progress` 部件**，与 `toast` 的那条同一件事：横跨卡片、走同一条 `xh-countdown`、同样随 `data-paused` 停表。新增 api 只读字段 `duration`，新增覆盖槽 `--xh-notification-progress-thickness` / `-radius` / `-bg`。

  `toast` 与 `notification` 的 `data-paused` 此前登记在 `check-dead-state-attr` 的「解剖里没有能承载停表的部件」名下，两条登记随这两个部件删除。

  **`loading-bar` 补 `peg` 部件**：跟在进度段末端的一道亮边，作者也可以往里塞自己的图形。它是纯装饰，进度仍由 range 的宽度与 root 上的 `aria-valuenow` 表出；高对比档整层背景图被丢弃，这一档由 range 自己的底色接住。新增覆盖槽 `--xh-loading-bar-peg-w` / `-fg`。

  **`empty-state` 补 `media` 部件**：插画槽，与图标槽二选一，尺寸另走一档（缺省由图标档翻一倍派生，跟着三个尺寸档走）。插画塞进按字形量的图标槽会被压到 40px 以下，这是它此前无处可放的原因。新增覆盖槽 `--xh-empty-state-media-size` / `-fg`。

  **`empty-state` 补语气轴 `tone`**（六值，不写即维持中性）。写了就把图标区的强调色接到语气层派生好的前景档上；两条规则排在状态码那几条之后，`status` 与 `tone` 都写时以显式的语气为准。

  **`spinner` 补形态轴 `variant`**（`ring` / `arc` / `dots`，缺省 `ring` 逐值等于现状）。`arc` 用锥形渐变加一圈环形遮罩画渐隐弧，转的还是同一条 `xh-spinner-rotate`；`dots` 是一行三点整组呼吸，自带 `xh-spinner-dots` 与两块减弱动效停表。高对比档会把整层背景图丢掉，两档在那一档里退回描边画法。

  **`skeleton` 补动效轴 `animation`**（`shimmer` / `pulse` / `none`，缺省 `shimmer` 逐值等于现状），落在容器的 `data-animation` 上。`pulse` 撤掉微光那层、整根条子在原色与禁用档之间来回淡（自带 `xh-skeleton-pulse` 与两块停表），`none` 两层动效都撤掉只留底色。新增覆盖槽 `--xh-skeleton-pulse-duration`。

  **`progress` 补语义轴 `semantics`**（`progress` / `meter`，缺省 `progress`）。`meter` 档发 `role="meter"` 并且 `indeterminate` 不再生效——磁盘占用、电量、评分这类量没有「未知」这一档。不新建组件：两者的皮肤逐行同构，拆开只会多出一份要同步维护的孪生皮肤。新增 api 只读字段 `semantics`。

- 4cebbcf: Toast 与 Notification 的默认服务投影现在由 Headless 统一计算：合并计数标题、Toast 默认语气、
  有效停留时长、默认关闭出口及服务级退场/页面暂停值不再由三端适配器分别判断。DialogService 的
  徽记到语气映射也迁入同一核心层；适配器只保留框架节点、Light DOM、宿主挂载和事件桥接。
- 2cbfb51: 新增 Toast 与 Notification 命令式服务共享的框架无关 controller，统一管理服务级暂停、Toast id、行内动作回调、create/update/dismiss、真实退场回收、Promise 三态和 dispose 生命周期。

  记录数组、max、priority 与 dedupe 继续由既有 notificationMachine 统一处理，没有新增第二套队列。三端公开 API、id、顺序、合并、挤条与渲染语义保持不变。

- 1ff2803: **FieldArray 新增把手与行内的删除 / 上移 / 下移把手接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针
  `:active` 同一副按压面。** 机器 context 新增 `pressed`（按 key 记住正被按住的那一个，行内把手按机器分配的行序号区分；
  新增导出类型 `FieldArrayPressedKey`），事件 `PRESS.START` / `PRESS.END` 挂根级；整体禁用 / 只读，以及到上下限、首末行
  这类 aria-disabled 的把手不进。删除 / 换序落地后把手随行离场或换位时由机器当场松开；按住途中转入禁用 / 只读，或作者
  整份换掉值使该行离场时同样松开。键盘表新增 `field-array.kbd.press`。三端公开 props 与事件不变。
- 3480651: Field Chrome 家族的静息形态回到描边式：`--xh-bg-canvas` 底、`--xh-border-control` 描边、control 圆角、无阴影，
  不再消费 `--xh-elevation-raised`；配方新增 `outline` / `subtle` / `ghost` 三档 × 七态矩阵，由
  `[data-xh-field-chrome][data-variant]` 命中，disabled 一律 `--xh-border-default` + `--xh-bg-subtle`，readOnly 只换底色，
  聚焦描边一律 `--xh-border-control-focus`。Text Field 与 Color Field 的默认外观随之变化（默认即 `outline`），
  `--xh-text-field-control-*` / `--xh-color-field-control-*` 的默认来源改为家族形态槽。

  Text Field 与 Color Field 的 control 部件新增 `data-variant` 投影。

- df18553: 统一日期、时间、文本、数字与通用表单字段的默认视觉盒，并将日期区间选择的默认日历面板收为单栏。
- 5c202e3: **FileUpload 选择钮、逐条删除钮与清空钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副
  按压面。** 机器 context 新增 `pressed`（按 key 记住正被按住的那一个，删除钮按文件标识；新增导出类型 `FileUploadPressedKey`），
  事件 `PRESS.START` / `PRESS.END` 挂根级，禁用时不进；按住途中转入禁用，或按住的删除钮随文件一起离开列表（Enter 在 keydown
  即删）时由机器自行松开；选择钮打开系统文件框后随窗口失焦撤下。投放区仍不投影（按下回执由拖入态给出）。皮肤里三颗钮的按压规则
  由 `:active` 改为 `:is(:active, [data-pressed])`，并在 `forced-colors: active` 下用系统高亮反色画回按压面。键盘表新增
  `file-upload.kbd.press`。三端公开 props 与事件不变。
- 1516b35: **FloatButton 触发器接入 Action Control floating 档与按压通道。** 连接层的 trigger 新增稳定属性
  `data-xh-action-control` / `data-xh-action-profile="floating"` / `data-xh-action-display="always"` /
  `data-xh-action-size`（随 `size`，缺省 `md`）/ `data-xh-action-variant`（缺省 `outline`，只有 `solid` 才品牌
  实心），root 的 `data-variant` 不传时显式落 `outline`——缺省与显式 `variant="outline"` 从此是同一档，见下；
  机器新增按压通道，Space / Enter 与触屏按住期间 trigger 投影 `data-pressed`（禁用不进入），键盘表新增
  `float-button.kbd.press`。

  视觉默认变化：触发器直径由 `--xh-control-h-lg` 40px 改为 floating 档 md 的 `--xh-control-box-lg` 48px
  （compact 44px；sm 40px、lg 56px），图标由随文 1em 改为随档 24px（sm 20 / lg 32）；缺省磨砂面的悬停 /
  按下由 200 / 300 档改为画布承载阶梯 `--xh-bg-subtle`（100）→ `--xh-bg-subtle-hover`（200），ghost 同。
  显式 `variant="outline"` 自身的观感也变了：迁移前它是磨砂底 + `--xh-_tone-border-control`（缺省
  `--xh-border-control`，悬停升 `--xh-border-control-hover`）描边、无顶光无 backdrop，`tone` 作用在描边上；
  迁移后它与缺省合流为同一份 M2 磨砂面——描边取 `--xh-material-frosted-border`（悬停不变）、前景取
  `--xh-material-frosted-fg`、带顶光与 backdrop。`tone` 不再作用于 outline 的静息描边与前景，只在悬停 /
  按下的底上仍走 `--xh-_tone-subtle` 阶梯；要一支带语气的描边浮钮，用 `solid` / `subtle` 或写
  `--xh-float-button-border` 覆盖。文档「变体」示例随之去掉与 outline 重复的缺省项。
  皮肤删除触发器自写的盒型、四态面、hover / active / focus-surface / disabled 规则与粗指针命中区（改由家族
  配方给出），公开槽 `--xh-float-button-bg / -bg-hover / -bg-active / -fg / -border / -border-hover / -shadow / -radius / -size / -icon-size` 改为桥接到配方之前；`--xh-_float-button-radius` 私有槽删除。展开列表里的原生
  动作项不是 Headless 部件，仍由皮肤按同一张 floating 档尺寸表与形态表画面。皮肤体积随桥接槽增加约 16%。

- cf2e555: 为 FloatButton 建立专用 Headless 状态机与逻辑浮层生命周期。click/hover 展开后由同一
  Document 的 LayerRegistry 仲裁层外 pointerdown 和全局 Escape，后开的 Drawer/Popover
  优先消解，Toast 反馈通道不占可消解父层；关闭、禁用写回与卸载均精确释放资源。

  受控实例的交互只派发 open-change 意图，父级写回前不改可见 DOM；hover 模式的层外
  pointer/focus 由同一次 pointerleave 收口，disabled watch 每次变更只派一次意图。三端适配器仅桥接 RuntimeConfig、
  LayerRegistry 登记函数与根节点引用。

- 72ac8eb: **FloatingPanel 三种按钮接入 Action Control 与按压通道，当前形态钮改品牌淡底。** 连接层的 trigger 新增
  稳定属性 `data-xh-action-control` / `data-xh-action-profile="text"` / `data-xh-action-display="always"` /
  `data-xh-action-size="md"` / `data-xh-action-variant="outline"`；window-state-trigger 与 close-trigger 新增
  `data-xh-action-profile="icon"` / `data-xh-action-size="sm"` / `data-xh-action-variant="ghost"`。机器新增按压
  通道（`context.pressed` 记正被按住的那颗：`trigger` / `close-trigger` / `window-state:<形态>`，导出类型
  `FloatingPanelPressedPart`），Space / Enter 与触屏按住期间该按钮投影 `data-pressed`（形态钮禁用时不进入，
  按住途中被禁用由机器收面；开合与关闭不受禁用影响），键盘表新增 `floating-panel.kbd.press`。

  视觉默认变化：trigger 删除自写盒型与只缩放不换底的 `:active`，改由家族配方按 outline 列给出——静息底由
  `--xh-bg-surface` 改为透明（描边不变），悬停
  `--xh-bg-subtle`（100）→ 按下 `--xh-bg-subtle-hover`（200）并 0.97 缩放；作者塞入的图标由随文 1em 改为
  随档 20px。形态钮与关闭钮删除自写的悬停 200 / 按下 300、聚焦铺 `--xh-material-frosted-focus-surface` 实体底
  与禁用面，改由配方 ghost 列给出（悬停 100 → 按下 200，焦点面透明吃库环，禁用 `--xh-fg-disabled`）；当前形态
  的按钮（`data-state="on"`）由 `--xh-bg-subtle-active` + `--xh-fg-default` 改为品牌淡底 `--xh-bg-brand-subtle`

  - `--xh-fg-on-brand-subtle`（悬停 20% → 按下 28%），on 态的 currentColor 环规则删除；图标由 1em 改为
    随档 16px。标题字重 `--xh-text-label-weight` 500 → `--xh-font-weight-semibold` 600。root / content 的
    `--xh-icon-size` 缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md`。body 新增
    `overscroll-behavior: contain`。

  公开槽 `--xh-floating-panel-trigger-h / -px / -radius / -bg / -fg / -border`、
  `--xh-floating-panel-action-fg / -fg-hover / -fg-active / -bg-hover / -bg-active / -size / -radius`、
  `--xh-floating-panel-close-size / -radius` 改为桥接到配方之前（`-action-fg-active` / `-action-bg-active`
  现指按下态）；新增 `--xh-floating-panel-action-bg-on / -bg-on-hover / -bg-on-active / -fg-on`。

- fa08fb4: **新增**文本输入与表单外壳族的能力补齐，九个组件共 16 条，全部是加法：部件、prop、覆盖槽都是新增，一个都没删也没改名，不改一行代码升上来渲染逐值不变。

  **装饰段**。`text-field` 与 `number-field` 各补 `prefix` / `suffix` 两个部件，流式排在 `input` 两侧、随 `data-disabled` 变淡、`aria-hidden` 不进可及树。框内摆货币符、单位或图标不必再自己套节点：

  ```vue
  <XhTextFieldControl>
    <XhTextFieldPrefix>¥</XhTextFieldPrefix>
    <XhTextFieldInput />
    <XhTextFieldSuffix>元</XhTextFieldSuffix>
  </XhTextFieldControl>
  ```

  **字数提示**。`text-field` 与 `tags-input` 各补 `count` 部件与 `showCount` prop；不写子节点时自己渲「已用 / 上限」，`TextFieldApi` 另开 `count` / `maxLength` / `showCount` 三个只读项。机器早就算得出 `atLimit`，现在有承载它的落点。

  **口令强度**。`password-input` 补 `strength-meter` 部件与 `strength` prop（0–4 五档，夹回区间后落 `aria-valuenow` 与 `data-level`，不给即整条收起）。打分算法归调用方——库不猜什么叫「强」。

  **分段与只读**。`pin-input` 补 `group` / `separator` 两个部件（`123-456` 这类分段写法有了角色节点，下标仍按文档序算）、逐格补发 `data-empty`，并补 `readOnly` 与 `required` 两个 prop（原生 `readonly` / `required` 加机器守卫，从此不必用全禁用代替只读）。

  **就地编辑的三条轴**。`editable` 补 `variant` / `tone` / `size`：尺寸换根上四个私有槽，形态给 outline / subtle / ghost 三档，语气落在聚焦描边与提交钮上。三颗按钮刻意不进尺寸档——比框小一号是形上的固定关系。

  **数组字段**。`field-array` 补 `invalid` / `readOnly` / `name` 三个 prop 与根级 `FORM.RESET`，给了 `name` 之后每行经 `item.name` 拿到 `名字[下标]`；另补 `item-label` 部件与行级 `data-invalid` / `data-readonly` / `data-at-min` / `data-at-max`。整份数组从此进得了原生表单、也认表单重置。

  **提及框**。`mention` 补 `label` 部件（`for` 写向真输入框）与 `empty` 部件（给了 `collection` 却一条不剩时显出，`role=status`），再补 `name` prop 与根级 `FORM.RESET`。

  **字段组排布**。`fieldset` 补 `field-group`（够宽自动分栏的一段字段）与 `actions`（组末尾那一行按钮）两个部件，并排字段与按钮行不必再自己套裸 `div`。

  配套的覆盖槽同批开出：`--xh-text-field-affix-*` / `-count-*`、`--xh-number-field-affix-*`、`--xh-password-input-strength-*`、`--xh-pin-input-separator-*` 与 `-box-bg-readonly`、`--xh-field-array-item-label-*`、`--xh-mention-label-*` / `-empty-*`、`--xh-tags-input-count-*`、`--xh-fieldset-field-group-*` / `-actions-gap`。

  **未做**：`field-array` 的 `variant` / `tone` 两条轴（那两条说的是控件盒的底与描边，而它的行没有盒，只补 `size` 会成半套三轴）、`fieldset` 的禁用够到 `div` 型控件（两条实现路径一条要拿无障碍换行为正确、一条要越过「只产出属性不改作者 DOM」的契约）。`fieldset` 的 doc 已写明现状：`disabled` 只连坐原生表单控件，组内 `div` 型控件须各自接 `disabled`。

- fee406a: **新增**表单的网格排布档。`layout` 从三档变四档，多出来的 `grid` 把字段排进等宽列；三档老值渲染逐值不变，不改一行代码升上来看不出差别。

  列数走新 prop `columns`，与栅格的 `cols` 同一套写法：整数是各档同一个列数，断点对象 `{ base, sm, md, lg, xl }` 逐档取值，没写的档沿用比它窄的那一档。取值 1 至 4，范围外按一列排。

  ```vue
  <XhFormRoot layout="grid" :columns="{ base: 1, md: 2 }">
    <XhFormFieldGroup value="name">…</XhFormFieldGroup>
    <XhFormFieldGroup value="phone">…</XhFormFieldGroup>
    <XhFormFieldGroup value="address" span="full">…</XhFormFieldGroup>
  </XhFormRoot>
  ```

  跨列由字段容器自报：`FormFieldGroupProps` 补 `span`，收 1 至 4 与 `full` 两种写法，落成 `data-span`。`full` 占满整行且跟着当下的列数走——窄视口收成一列时它仍是一整行；写数字则是固定跨度，比当下列数还大会多撑出一列。

  Web Components 侧 `<xh-form>` 补 `columns` 特性（写整数或 JSON 对象），字段容器的角色节点上再写个 `span` 特性；两者的取值判定与 Vue 侧同一份代码。

  皮肤补 `[data-layout='grid']` 一段：`data-columns` 与逐档的 `data-columns-sm/-md/-lg/-xl` 各接一条规则，`data-span` 接跨列。四个断点宽度与栅格同源。

  **未做**：整份轨道表的使用者覆盖槽（`columns` 已覆盖 1 至 4 与逐档写法，要非等宽的两列直接在自己的表单元素上写 `grid-template-columns`）；`labelWidth` / `labelAlign` 仍只在 `horizontal` 下生效，网格档里标签在控件上方。

- affa413: **Form 提交钮、重置钮与错误摘要条目接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副
  按压面。** 机器 context 新增 `pressed`（按 key 记住正被按住的那一个，摘要条目按字段路径键区分；新增导出类型
  `FormPressedKey`），事件 `PRESS.START` / `PRESS.END` 挂根级；整体禁用一律不进，只读时重置钮不进，所指字段没有错误
  （藏着）的条目不进；异步校验在途（提交或逐字段）时不进，按住途中开跑即由机器松开。按住途中转入禁用 / 只读，或条目所指
  字段改好了时同样松开。皮肤里错误摘要条目补上集合行的换面反馈：悬停 `--xh-bg-subtle`（100）、按下
  `--xh-bg-subtle-hover`（200）只换面不缩放，走按压 / 释放时间线，`forced-colors: active` 下用系统高亮反色画回；新增
  覆盖槽 `--xh-form-summary-item-bg / -bg-hover / -bg-pressed / -px / -radius`。键盘表新增 `form.kbd.press`。三端公开
  props 与事件不变。
- e59b69d: Form 增加独立的 validationError 状态和校验执行异常事件，保留原始 cause、值快照及触发字段。
  同步抛错和异步拒绝都会结束当前快照的校验，不再产生未处理拒绝或卡在忙碌态，也不伪装成字段错误。
  已启动异步规则后再遇到同步异常时，仍将整批 Promise 纳入拒绝处理，不遗漏随后失败的任务。
  新校验、变值和重置清除旧异常，重试由业务显式触发。
  三端均提供异常状态读取；Vue/Web Components 发出 validation-error，React 使用 onValidationError。
- 934a51b: Grid 的单值与逐断点对象/JSON 声明统一由 Headless 归一；Vue、React、Web Components 不再分别解析数字、有限值和断点键。
- 1322aa6: Headless 新增纯数据投影 `groupJsonViewerNodesByParent` / `JsonViewerNodesByParent` 与 `diffViewSides` / `DiffViewSides`，供自定义 JsonViewer 和 DiffView 渲染器复用与官方三端保持一致的数据形状。

  Vue、React 与 Web Components 删除各自重复的父路径分组和差异列序实现，改为调用 Headless 投影；DOM 结构、渲染顺序和公开组件 API 保持不变。

- 5226181: 将 DatePicker 公开部件的面板下标、起止字段身份和字段投影归一逻辑下沉到 Headless。

  三适配器复用同一组纯函数，非法下标回到真实父面板，非区间模式的终点继续如实缺席；
  适配器只保留各框架上下文与 DOM 接线。

- 89b2640: Heatmap 的数字与字符串身份归一改由 Headless 唯一真源提供；三端适配器只读取框架 props 或 Light DOM attribute，不再复制空值与有限数判定。
- 8d395ab: Toggle 接入共享 Action Control 视觉配方，统一尺寸、按压、焦点、禁用与粗指针命中区。默认外观改为浅色胶囊面，按下状态使用品牌淡底；`solid`、`subtle`、`outline` 与 `ghost` 保留各自语义。

  品牌 `solid` 在深色主题中使用深品牌面与浅色文字，与主按钮保持一致。

  Headless 新增 `data-xh-action-control`、profile、display 与 size 视觉角色属性。样式新增 off/on 的 active、border 与 on-hover/on-active 公开覆盖槽。

- f241bea: **ImageViewer 十个 chrome 按钮接入 Action Control。** 连接层的 `prev-trigger` / `next-trigger` 新增稳定属性
  `data-xh-action-control` / `data-xh-action-profile="floating"` / `data-xh-action-display="always"` /
  `data-xh-action-size="md"`，`close-trigger` 投影 icon 档 `lg`，控件带七个按钮投影 icon 档 `xs`；均不投影
  `data-xh-action-variant`，面由皮肤桥接到取景器自己的深色半透明 chrome。

  视觉默认变化：翻页按钮由 40px 胶囊改为 48px 正圆（floating 档 md，compact 44px；正方盒取 circle），
  图标由随文 1em 改为随档（翻页 24px、关闭 24px、控件带 16px）；控件带外壳圆角由 pill 改为
  `--xh-shape-surface`、计数气泡由 pill 改为 `--xh-shape-control`（`--xh-image-viewer-overlay-radius` 仍是两者与
  翻页按钮共用的使用者入口，新增 `--xh-image-viewer-toolbar-radius-outer` / `--xh-image-viewer-counter-radius`
  分别覆盖）；遮罩 blur 变体补 `-webkit-backdrop-filter`；关闭按钮新增前景槽 `--xh-image-viewer-close-fg`。
  皮肤删除十个按钮自写的盒型、hover / active 规则，`--xh-image-viewer-chrome-bg / -action-bg-hover / -action-bg-active / -close-bg-hover / -close-bg-active / -close-size / -close-radius / -toolbar-radius / -icon-size` 改为桥接到配方之前。

- 5e2efdd: `image-viewer` 现在以 Headless 的 Presence 租约为退出生命周期真源：逻辑关闭立即让内容 `inert` 并退出可访问树，内容和遮罩的全部有限退场完成后才释放 Layer、焦点域、滚动锁与背景失活。退场期间不会再次响应 Escape 或外部交互；重开撤销旧租约并重新激活原焦点域，卸载立即释放资源。

  三端均追踪 content 与 backdrop 的退出租约，避免一侧提前完成就提前卸载；不新增 ImageViewer 的退出完成公开事件或回调。

- c87cc26: **ImageViewer 的关闭钮、工具条七颗与两端翻页钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`（`ImageViewerPressedPart`，按 part 键记按住的那一颗），事件 `PRESS.START` / `PRESS.END` 挂根级、只在展开态接；贴住缩放端点的缩放钮与到边界的翻页钮不进，按住途中转禁用或浮层收起时由机器松开。
  键盘表新增 `image-viewer.kbd.press`；`ImageViewerPressedPart` 进公开面。三端公开 props 与事件不变。
- fa08fb4: **Web Components 侧补齐四个命令式反馈服务；轻提示与通知的两套队列合成一套。**

  **四个服务**（新子入口 `@xihan-ui/web-components/services`）：`createToastService` / `createNotificationService` / `createDialogService` / `createLoadingBarService`，句柄与 Vue 侧同名同形，命令在任意模块作用域可调（路由守卫、请求拦截器、store）。在此之前这一整层只有 Vue 有，同一套设计系统的两个适配器在服务层能力不对等。

  形态跟着 WC 的身份走，与 Vue 侧有两点不同：一是没有 `config` 入参也没有 `setConfig`——全局配置沿 DOM 祖先链解析，服务的宿主容器就挂在文档里，`setXhConfig` 与外层 `<xh-config>` 直接说了算；二是模板生成的是真实的自定义元素与角色节点（`<xh-toast>` / `<xh-notification>` / `<xh-dialog>` / `<xh-loading-bar>` 加 `data-xh-part` 子节点），作者拿到的仍是一棵可查、可选中的 DOM。用到的元素在服务建起来时按需注册，不必先 import `/define`。

  **队列合一**：`toast` 服务里那个裸数组撤掉，改跑 `notification` 那台队列机器。此前同一个概念有两套实现、两套上限策略，且只有通知那套能被 WC 复用。合完之后上限、挤条、合并计数全库一份，两个适配器共享。轻提示的公开面一个没动：`createToastService()` 的入参、`ToastService` 的方法、渲染出来的 DOM 与 `data-*` 全部照旧。

  同批补上队列层四样能力，两个适配器、两条服务都有：

  - **行内动作**——`ToastRecord` / `NotificationRecord` 加 `actionLabel`（纯文案，队列记录仍只放可搬运的数据），回调按 id 存在服务侧一张表里，默认模板据此渲染 `action-trigger`。解剖、皮肤与 `action` 事件本就齐全，缺的只是命令式入口够不着它。
  - **`pauseAll` / `resumeAll`**——机器侧的多源暂停计数早就有，缺的是服务把它抬出来。`ToastPauseSource` 加第五路 `'service'`，`toast` 机器加 `paused` prop（起手为真的那条直接落在暂停态），Vue 的 `XhToastRoot` / `XhNotificationItem` 与 WC 的 `<xh-toast>` / `<xh-notification-item>` 一并露出。
  - **`promise()`**——先弹一条 loading，Promise 落定后就地改写成 success / error，结果与拒绝都原样交回调用方。
  - **去重与优先级**——队列加 `dedupe` prop（默认 `'id'`，现行为；给 `'content'` 则语气与两层文本全同的合并成一条并累加 `count`，标题后追加计数），记录加 `priority`。挤条规则从「挤掉最旧的」改成「先挤低优先级、同级里挤最旧」，优先级不给则按语气派生（error=2 / warning=1 / 其余=0）——一条报错不再被随后的五条提示顶掉。

- ea27877: **`infinite-scroll` 的取下一页按钮接入 Action Control row outline 档，默认几何与阶梯会变。** connect 在
  `load-more-trigger` 上投影 `data-xh-action-control` / `profile="row"` / `variant="outline"` / `display="always"` /
  `size="md"`（本组件没有 size 轴，档位固定）。真源 §9.2 把 load-more trigger 归为铺满一行的独立动作条目：宽度由容器给
  （`inline-size: 100%`）、高度随内容（至少一个控件高 36px，内衬 `--xh-list-option-py-md`、正文行高，文案可折行）、按下只换面
  不缩放。此前它是一颗行内 `inline-flex` 描边钮，宽度随文案、按下缩到 0.97。

  皮肤 `@import` 家族 action-control，删除按钮自写的盒、底、边、transition、hover / active / 缩放规则，改为映射家族桥接槽
  （`--xh-infinite-scroll-load-more-gap` / `-h` / `-px` / `-radius` / `-border` / `-border-hover` / `-bg` / `-bg-hover` /
  `-bg-active` / `-fg` / `-font-size` 使用者槽全部保留为第一参数），只留文案居中、正文行高与 `touch-action: manipulation`；
  新增使用者槽 `--xh-infinite-scroll-load-more-icon-size`（映射 `--xh-icon-size`，缺省按档取
  `--xh-_action-profile-glyph-size` 20px）。默认外观变化：静息底由 `--xh-bg-canvas` 改为透明（描边仍 `--xh-border-control`、
  control 圆角、无影）；悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100）+ `--xh-border-control-hover`；按下由
  `--xh-bg-subtle-active`（300）+ 0.97 缩放改为 `--xh-bg-subtle-hover`（200）只换面（白底承载阶梯）；焦点环、禁用面
  （`data-disabled` 时透明底 + `--xh-fg-disabled` + `--xh-border-subtle`）与粗指针 44px 热区由家族给；取数中（`data-loading`）
  不再响应悬停。

  登记如实缩小：check-press-feedback 把 `infinite-scroll:load-more-trigger` 改登记为 `{ feedback: 'surface' }`，family-backlog
  删 press 段 1 条与 ladder 段 hover / pressed 2 条；check-dead-state-attr 删 `infinite-scroll:data-loading` 钩子（在途守卫由家族
  配方消费）。文档示例的取页钮外层不再用 flex 居中，按钮自己铺满一行。

- 714cc99: **InfiniteScroll 的 load-more-trigger 接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（row 档只换面不缩放）。**
  机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级；取数中与关闭时不进，按住途中进入取数 / 关闭两段时由机器松开。
  键盘表新增 `infinite-scroll.kbd.press`。三端公开 props 与事件不变。
- c4e10d5: 为 InputGroup 新增 `primary | secondary` 视觉变体，并将前缀、输入控件与后缀统一为一个输入表面。皮肤体积增加用于补齐外层材质、悬停、聚焦、校验与强制色状态，同时消除子输入重复绘制的背景、描边和阴影。
- fa08fb4: **新增** `input-group` 组件（输入组）：Vue 与 Web Components 两侧同时可用。

  它收编的是一份此前只存在于示例里的写法：输入框与它的前后缀、动作钮拼成一个盒。
  拼法有四处要拿捏——中缝合并、首尾圆角、聚焦那一段的层叠顺序、前后缀块与邻座同高——
  照抄示例意味着每个使用者各写一遍，四处各写各的，这正是同一套控件长出两种模样的来源。

  承诺的部分：`root` 负责中缝与两端圆角，`item` 是不可交互的前后缀块，档位跟着组内控件
  自己的 `data-size` 走（组上写 `size` 可以直接指定）。覆盖入口是 `--xh-input-group-radius`
  与 `--xh-input-group-item-*`。

  实现细节、不作承诺的部分：段的识别只认直接子节点与它下面那一层的控件盒；更深的节点是
  控件自己的内部结构，本组件不去动它。

- 31b54f4: **JsonViewer 的分支行接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（行只换面不缩放）。**
  机器 context 新增 `pressedValue`，事件 `PRESS.START` / `PRESS.END` 按行路径记按住的那一行；键盘那一路由 `branch` 代发（焦点落在它身上），触屏按在 `branch-control` 上。
  皮肤的按压规则改为 `:is(:active, [data-pressed])`，并补 `forced-colors: active` 下的系统高亮反色。键盘表新增 `json-viewer.kbd.press`。三端公开 props 与事件不变。
- fa08fb4: **新增**布局与滚动族的能力补齐（滚动区的边缘渐隐单独一份变更集）。全部是加法，缺省档逐值等于改动前。

  **拖动能撤销了**。`splitter` 新增 `DRAG.CANCEL` 事件，拖动态在文档上听 Escape：按下即把布局退回按下那一刻的快照，`onSizesChangeEnd` 不发。`resizable` 的 `resizing` 态挂同一条通路，Escape 走既有的 `RESIZE.CANCEL`，尺寸与位移一起退回。两条键盘表各多一行 `cancel`。此前拖过头只能再拖回去猜原值，而错值已经发出去了。

  **骨架有名字了**。`splitter` 立 `SplitterTranslations { root, resizeTrigger(index, total) }`，根与每条分隔条从此各带一个 `aria-label`（兜底 `Split panels` / `Resize panel N`）。多条分隔条对读屏不再是一串同名盒子。Vue 侧接 `withXhConfig('splitter')`，Web Components 侧收 `translations` property。

  **拖动排序看得见落点**。`sortable` 新增 `drop-indicator` 部件：拾起时机器记下容器原点，连接层按当前落点算出那条缝并写进内联 `transform`，落点回到起点即 `hidden`。竖排画横线、横排与换行网格画竖线。换行网格里两个方向的项都在动，此前看不出会落到哪一格。同批把 `item-drag-trigger` 的禁用从 `aria-disabled` 改为**同时**发 `data-disabled`（`aria-disabled` 原样保留），全局 `[data-disabled]` 规则从此命中得到它。

  **侧栏会自己收了**。`layout` 新增 `siderBreakpoint`（`sm` / `md` / `lg` / `xl`，落根上的 `data-sider-breakpoint`）：没达到那一档时侧栏按折叠宽显示；同时发 `onSiderBreakpoint({ matched })`，宿主据此换成抽屉。断点像素值现读 `--xh-breakpoint-<档>` 令牌，JS 里不另抄一份。

  **栅格接得住真实版面**。`grid` 新增 `rows`（显式行轨道）、`minColWidth`（四档，走新令牌 `--xh-layout-col-min-xs|sm|md|lg`，皮肤改用 `repeat(auto-fill, minmax(…, 1fr))`，从此做得了「卡片最小 N，放得下几列就几列」）、`rowGap` / `columnGap`（排在 `gap` 档位之后取胜）。`span` 与 `offset` 另外收断点对象：

  ```vue
  <XhGridRoot :cols="{ base: 1, md: 2, lg: 3 }">
    <XhGridItem :span="{ base: 1, lg: 2 }">…</XhGridItem>
  </XhGridRoot>
  ```

  窄屏收成一列时 `span=6` 那一格不再溢出。两个适配器都收 JSON 串写法。

  **未做**：拖起态的观感调整、分隔条的抓手字形、瀑布流的换档动效——三条都是视觉/动效条目，且后者依赖「列与项交给作者持有」那次结构变更。

- ab2417c: **Layout 的 sider-trigger 接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 在两个折叠态都接；把手没有禁用态，按住一律进。
  键盘表新增 `layout.kbd.press`。三端公开 props 与事件不变。
- 2c5c5ac: **侧栏能盖上来了**。`layout` 新增 `siderPresentation`（`inline` / `sheet`）：覆盖档下侧栏移出画外，展开时盖在内容之上并铺一层遮罩，侧栏那一列于是收成零宽、内容占满整宽。缺省仍是 `inline`，不写这个 prop 的骨架逐值等于改动前。

  与已有的 `siderBreakpoint` 配着写就是「宽屏占一列、窄屏覆盖」：覆盖档只在未达那一档时成立，宽屏落回占位档；跨档时侧栏跟着开合（进覆盖档收起、免得一挂上来就盖住内容，回占位档展开），走的仍是 `siderCollapsed` 那条通道，受控宿主照常收到 `onSiderCollapsedChange`。解析后的档位落在根的 `data-sider-presentation` 与侧栏的 `data-presentation` 上，`api.siderPresentation` 读得到同一个值。

  ```vue
  <XhLayoutRoot sider-breakpoint="md" sider-presentation="sheet">
    <XhLayoutHeader><XhLayoutSiderTrigger>菜单</XhLayoutSiderTrigger></XhLayoutHeader>
    <XhLayoutSiderBackdrop />
    <XhLayoutSider>…</XhLayoutSider>
    <XhLayoutContent>…</XhLayoutContent>
  </XhLayoutRoot>
  ```

  **新增 `sider-backdrop` 部件**（Vue 侧 `XhLayoutSiderBackdrop`，Web Components 侧同名 part）：点它收起侧栏；占位档下带 `hidden`，不占位也不吃指针。它与面板同一个层号，渲染时排在 `sider` 之前——谁盖谁由文档序决定。

  **键盘表多一行**：覆盖档下 Escape 收起侧栏（`layout.kbd.dismiss-sider-sheet`）。覆盖档不锁焦点、不把背后的内容标成惰性——它是骨架里的一段，不是模态浮层；要模态用 `drawer`。

  皮肤侧：面板贴死视口那条边、按自身宽度的百分比推出画外，位移与 `visibility` 同拍走 `--xh-motion-duration-slide` / `--xh-motion-ease-slide`；贴边的四条内衬与安全区取大的一头。新增使用者槽 `--xh-layout-sider-layer` / `--xh-layout-sider-shadow` / `--xh-layout-sider-backdrop-layer` / `--xh-layout-sider-backdrop-bg`。`layout.css` 的体积基线因这一档从 5742 涨到 7844 字节。

- 9cb1db6: **Listbox 接入 Collection Item 与 Action Control 配方，选中改页内持久集合的品牌淡底 + 前导对号，列表接自绘条。**

  - 条目投影 `data-xh-collection-item` / `data-xh-collection-size` / `data-xh-collection-context='page'`，文字与对号落在家族网格的 `text` / `indicator` 列；悬停 100、按下 200 只换面（此前按下零反馈），选中行铺 `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle` 前景，对号前置到起始侧（此前透明底 + 行尾对号）；selected + hover 20%、+ pressed 28%。公开槽名不变，新增 `--xh-listbox-item-bg-pressed` / `--xh-listbox-item-bg-selected` / `--xh-listbox-item-check-fg`。
  - 取下一页的钮接 Action Control `row` 档 ghost 形态：铺满一行只换面不缩放（此前 0.97 缩放且不换底）。
  - 根上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档；条目内字形由家族按档下发。
  - 三端把 `content` 接上自绘滚动条（真源 §6.6 定高小列表）：条子挂在 `root` 上、贴层锚定、两轴都摆、走 6px 缺省档；Vue 的 `XhListboxContent` 与 React 的同名组件根节点从此是片段（列表 + 条子），直通属性仍落在列表节点上。

- c6a9c39: 修复 Listbox 零候选时遗留空描边和空分组间距。空集合从列表语义与 Tab 序列退出，作者现有 Empty / Loading 部件承接状态；候选恢复后保留正常键盘入口。默认渲染不添加虚构占位选项或默认提示。

  手写结构按真实 item 和显式 hidden 判断：空白文本、空组、隐藏分组不再撑出框体，隐藏条目不参与导航与全选，禁用候选仍显示。requiredParts 取消 item 必需，允许合法空态与首次加载；Content 契约与现有复合部件 API 保持原样。

  皮肤体积（去注释、压空白）：前一提交源码 8917 字节，当前 9523 字节；登记基线 8916 → 9523，只更新本组件，10% 容差保持不变。

- eb1bc18: **Listbox 条目与「取下一页」接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副
  按压面。** 机器 context 新增 `pressedPart`（`item` / `load-more-trigger`）与 `pressedValue`（条目 value，取下一页记
  null），事件 `PRESS.START { part, value?, disabled? }` / `PRESS.END { part, value? }`；守卫 `canPress` 在整列禁用时
  两者都不进，条目在只读或自身禁用（部件声明或 collection）时不进，取下一页在取数在途中（`loading`）不进；
  `endPress` 只松开 part + value 对应的那一个，按住途中转入禁用 / 只读 / 加载时由机器自行松开。item 与
  load-more-trigger 的 getter 投影 `data-pressed`，Collection Item（page 语境）与 Action Control（row 档）家族配方的
  按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增 `listbox.kbd.press`。三端公开 props 与事件不变。
- 10dd5f4: 新增框架无关的 LoadingBarService controller，统一管理并发在途计数、正常与错误语气、确定进度值，以及 finish、error、finishAll 和 dispose 的状态转换。

  Vue、React 与 Web Components 的命令式 LoadingBar 服务改为消费同一份状态快照；公开 API 和进度条爬升、收尾及淡出视觉语义保持不变。

- 6c876c8: **Log 的回到底部按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  log 机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END`；守卫 `canPress` 只在视口离底（按钮在场）时放行，
  按住途中回到底部、按钮随之收起时由贴底回报一并松开。键盘表新增 `log.kbd.press`。三端公开 props 与事件不变。
- fa08fb4: **标记与身份族补齐四项能力**，全是新增：不写新 prop、不加新部件的既有用法逐值不变。

  **`separator` 补带分节文字的三段形态。** 解剖由 `['root']` 扩为 `['root', 'line', 'content']`：
  渲染了 `content` 之后 `root` 改当容器，两条 `line` 夹着文字，间距、字号与靠边时的线长全部走令牌。
  形态由部件在不在决定，没有开关。Vue 侧新增 `XhSeparatorRoot` / `XhSeparatorLine` /
  `XhSeparatorContent` 三个部件组件；`XhSeparator` 保留为一体式入口——不给插槽仍是今天那一条线，
  给了插槽自动排成三段。此前 `XhSeparator` 收到插槽会投一条 `core.ignored-slot` 诊断并丢掉内容，
  这条诊断随之删除。同批补三个 prop：`align`（`start` / `center` / `end`，缺省居中）、
  `variant`（`default` / `subtle` / `strong`，三档只换线的深浅）、`dashed`（虚线，横竖两个朝向
  各自成立，段长走 `--xh-separator-dash-length` / `--xh-separator-dash-gap`）。
  三者缺省档都不落 DOM 属性。

  **`avatar` 补 `tone` 语气轴。** 落 `root` 的 `data-tone`，换的是淡底与回退字的配色族；
  整块规则带 `[data-tone]` 限定，没写语气的头像逐值不变。不开形态轴——头像只有「淡底 + 字/图」
  一种形态，实心底会压住图片。

  **`watermark` 补字体与图片两项能力。** `fontFamily` 指定印文字的字体（缺省 `sans-serif`，
  与从前产出逐字相同）；`image` 在文字上方印一张图，`imageSize` 给它的像素尺寸（缺省 64 × 64）。
  两条约束写在类型里也写在文档里：印子是当遮罩用的 SVG，遮罩只取透明度，所以图印出来是**剪影**，
  颜色仍由 `--xh-watermark-fg` 给；`image` 只收 `data:image/` 开头的内联图片，别的来源在入口挡下并
  报一条诊断——SVG 当图片用时取不到外部资源，收了也印不出东西。文字与图片都空了才落
  `data-state="empty"`。

  **`tag` 的纯文字自动包 `label`（仅 Vue）。** `<XhTagRoot>前端</XhTagRoot>` 这种写法此前拿不到
  `label` 上的截断规则，文字过长会把关闭钮挤出去；现在默认插槽里只有文字时自动包一层
  `XhTagLabel`，作者自己写了节点就一个都不动。Web Components 侧是 Light DOM，作者自己写节点，
  这件事改到不了，`tag` 的文档里加了一条反模式。

- a0ae74b: **新增** `markdown-stream` 组件：把已经渲好的 Markdown 块列表投影成带稳定 key 的正文结构，Vue 与 Web Components 两侧同时可用。

  它把 `@xihan-ui/markdown` 这个一直没有消费方的流式渲染内核接到了组件层上。**组件不解析 Markdown，也不持有渲染器**：块列表由宿主调 `createStreamRenderer().render(全文)` 得到后传进来——渲染器是有状态的，做成组件的 prop 会诱导使用者共享一个实例、每帧把整张缓存作废。

  块的 `key` 是稳定的：生长中的那一块 key 恒定，定型的块 key 不再变化。两个适配器都按 key 逐条比对复用节点，只有真正在长的那一块每帧重渲——整表重铺会把已定型的块连同用户正在拖的选区一起弄没，而稳定 key 正是为了避免这件事。

  **`html` 只对 markdown 块有效**，这条契约写在类型上：代码块与公式块拿 `source`（未转义的正文原文）交给 `code-view` 或宿主自选的公式引擎，照 `html` 渲会让同一段代码出现两次。没人接管时把原文当正文显示，这个降级是明写的，不是意外。

  流式光标是皮肤的 `::after`，挂在带 `data-live` 的那一块上，减弱动效时停在实心不闪。正文不套 role、也不做成活区——每来一个 token 播报一次会把读屏刷爆；要在一段回复写完时念一句，把 `announce` 设成 `polite` 并渲出播报区。

  **新增** 语义令牌 `--xh-caret-duration`：文本光标闪一次的周期。

- 4e0aadf: Masonry 的 DOM 测量与作者序高度投影现在由 Headless `measureMasonry` 统一提供，
  `sameMasonryHeights` 统一判断连续两次高度序列是否真的变化。React 与 Vue 只保留
  ResizeObserver、框架响应式状态和节点渲染接线，不再各自查询 item、读取矩形或复制数组判等。

  Web Components 保持其 Light DOM“首次见到顺序”合同，不套用依赖稳定 `data-index` wrapper 的
  框架投影，也不改变运行期新增项的顺序语义。

- 8b6b118: **`matrix-code` 新增 `pdf417` 与 `aztec` 两种码制；`level` 的取值域随码制，新增 `columns`。**

  `format="pdf417"` 画 PDF417（ISO/IEC 15438）：字节压缩模式（每 6 个字节按 900 进制压成 5 个码字，含 ASCII 以外的字符时声明 ECI 26），GF(929) 素域里德-所罗门，九档纠错 0–8（缺省按数据量取规范推荐档），行列在宽高比最接近 3:1 的一档里挑，`columns` 可指定数据列数 1–30；每个码字行占 3 个模块高。它是堆叠条码不是点阵，`moduleShape` 不认。

  `format="aztec"` 画 Aztec（ISO/IEC 24778）：大写 / 小写 / 数字三种字符模式贪心切换、其余字节成串二进制移位，紧凑型 1–4 层与完整型 4–32 层自动挑（5 层起插参考网格），字宽随层数取 6 / 8 / 10 / 12 位、各自建 GF(2^m) 域，模式信息走 GF(16)；不需要静区，缺省 `margin` 为 0。

  `level` 现在是 `MatrixCodeLevel`：qr 认 L / M / Q / H，pdf417 认 0–8，aztec 认纠错码字至少占的百分比 5–95（缺省 33）；给了码制不认的值不画码，根落到 `error` 态并在 `error` 里说明取值域——不静默换成缺省档。自定义元素的 `level` attribute 照旧是字符串，数字串交给 connect 核。`columns` 三端同名；`columns` / `moduleShape` / `gs1` 给了不认它们的码制，往诊断通道报 `matrix-code.option-ignored` 警告，按没给处理。共享的 `createReedSolomon` 多一个位宽参数，QR 与 Data Matrix 不受影响。

  四种码制都配了独立重写的解码器做回环，并用 zxing-cpp（WASM）逐一交叉解码过（PDF417 九档级别 × 列数 1–30 × 近容量；Aztec 1–32 层、纠错 5–80%、二进制长短移位）。

- fa08fb4: 媒体与图形族补齐五处能力缺口，全部是加法：既有部件、槽、props 与事件一个都没有改名或退役。

  **`image` 新增 `placeholder` 部件**（`XhImagePlaceholder` / `part="placeholder"`）。此前 `fallback` 一个部件同时承担「还在加载」与「加载失败」，作者只能靠 `showFallback` 载荷自己分流，而它的默认长相是一行居中文字——加载中最需要的占位面没有着落。`placeholder` 只在 `idle` / `loading` 两相露面，铺满图位，默认给一层比根底稍重的面（槽 `--xh-image-placeholder-bg` / `--xh-image-placeholder-fg`），作者把骨架屏或模糊小图放进去即可。默认插槽的载荷同批加 `showPlaceholder`。节点是可选的，不写照旧。

  **`image-viewer` 新增大图的取图相位。** 打开一张几 MB 的原图时，`content` 已经淡入、`image` 还是空的，台前是一整块什么都没有的暗底。现在 `image` 与 `viewport` 两个部件在取图期间带 `data-loading`，`viewport` 同时报 `aria-busy`，皮肤给出 `cursor: progress` 与画面正中的一块占位面（槽 `--xh-image-viewer-loading-size` / `-radius` / `-bg`）；`ImageViewerApi` 加只读的 `imageStatus`（`loading` / `loaded` / `error`），Vue 侧经根组件默认插槽透出。换图与重开都回到 `loading`。

  **`image-viewer` 新增 `+` / `=` / `-` / `0` 四个键位**：放大一档、缩小一档、变换整体复位，与工具条上那三颗钮同一条通道（`ZOOM.BY` / `TRANSFORM.RESET`）。带 `Ctrl` / `Meta` 的同样按键不接，留给浏览器的页面缩放。**注意**：看片浮层打开期间，这三个按键不再冒泡到宿主——原先在宿主上监听 `+` / `-` / `0` 的页面，浮层开着时收不到它们。

  **`image-cropper` 新增 `zoom-slider` / `rotate-slider` 两个部件**（`XhImageCropperZoomSlider` / `XhImageCropperRotateSlider`，两侧都是原生 `<input type="range">`）。示例里早就有「缩放与旋转」这一档，解剖里却一个控制件都没有，作者只能各自拿滑块拼一套。同批把 `rotation` 从只读 prop 补成与 `zoom` 同形的受控通道：新增 `defaultRotation`、`onRotationChange`（Vue 的 `rotation-change` / `update:rotation`，WC 的 `rotation-change` 事件）与 `api.setRotation`；两条滑杆的区间与步长各留 `minZoom` / `maxZoom` / `zoomStep` 与 `minRotation` / `maxRotation` / `rotationStep`（缺省 1–3 步长 0.01、−180–180 步长 1），只约束滑杆，命令式赋值不受它们夹取。给了 `rotation` 的既有用法行为不变。

  **`file-upload` 新增 `item-progress` 部件**（`XhFileUploadItemProgress` / `part="item-progress"`）。机器一直在算 `progress`，解剖里却没有承载它的地方，示例只好自己拼一条进度条。新部件在传输中露面，宽度按连接层写下的比例走（槽 `--xh-file-upload-item-progress-w` / `-h` / `-radius` / `-track` / `-fill`）。同批给传完的那一行补一枚对勾字形（槽 `--xh-file-upload-item-fg-done`），与失败那一行的警示字形对称——此前「传完了」与「还没开始」在行上看不出分别。

- 592ab23: **Mention 候选接入按压通道：触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器 context 新增
  `pressedValue`（候选 value），根级事件 `PRESS.START { value, disabled? }` / `PRESS.END { value }` 两个状态都认；守卫
  `canPress` 在禁用、只读或加载时不进，候选自身禁用（部件声明或 collection）时不进；`endPress` 只松开 value 对应的那一条，
  open 态 exit 时随浮层收起一并松开，按住途中转入禁用 / 只读 / 加载时由机器自行松开。焦点恒在输入框，Enter 在同一次
  keydown 里插入候选并收起浮层，键盘那一路没有可见的按住帧，候选只接触屏。Collection Item（overlay 语境）家族配方的
  按压选择器已是 `:is(:active, [data-pressed])`。三端公开 props 与事件不变。
- 1587d60: Mention 与 TreeSelect 现在复用 Headless Presence 行为资源控制器：逻辑关闭立即令 content
  `inert` 并退出可访问树，Layer、DismissableLayer 与 TreeSelect FocusScope 延后到全部有限 CSS
  退场完成后释放；退场中重开复用原资源并重新激活 TreeSelect 焦点域。
- 858eac5: **Menu 接入 Collection Item 配方：条目按下面由 300 改 200，展开着的触发器改中性面，浮层条子走 4px 档并补 overscroll 隔离。**

  - 条目与子菜单触发项投影 `data-xh-collection-item` / `-size` / `-context='overlay'`，`item-text` 落 `text` 槽、`item-indicator` 落 `prefix` 槽（常显前导图标，不是选中对号）、`item-description` 落 `description` 槽，分隔线投影 `data-xh-collection-separator`；子层开着时子菜单触发项同报 `data-in-path`，打开路径的面由家族按它给。
  - 悬停 / 键盘锚点 100（`--xh-bg-subtle`）、按下 200（`--xh-bg-subtle-hover`，此前是 `--xh-bg-subtle-active` 300）、打开路径与 hover 同档、禁用面都由家族给，皮肤只映射公开槽；`--xh-menu-item-bg-pressed` 缺省随之改变。
  - 展开着的触发器由「品牌淡底、随 tone 换色」改为与家族 hover 同档的 `--xh-bg-subtle`；`--xh-menu-trigger-bg-active` 槽名不变，私有槽 `--xh-_menu-active-bg` 删除。
  - 标记位盒尺改随家族按档下发的 `--xh-icon-size`（md 20px）；content 上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档。
  - content 补 `overscroll-behavior: contain`；三端自绘条改传 `size: 'sm'`（浮层里的条子走 4px 档）。

- c530797: ContextMenu、Menu 与 Menubar 现在由 Headless Presence 生命周期持有行为资源：根菜单与各级子菜单分别等待自己的退出，Menubar 按菜单 value 精确配对当前 Layer owner；逻辑关闭立即令 content `inert` 并退出可访问树，退场中重开复用行为资源。
- 1eae644: **Menu 条目接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器
  context 新增 `pressedValue`（正被按住的条目 value），根级事件 `PRESS.START { value, disabled }` /
  `PRESS.END { value }` 两个状态都认；守卫 `canPress` 在整张菜单禁用或条目自身禁用（部件声明或 collection）时不进，
  `endPress` 只松开 value 对应的那一条，open 态 exit 与按住途中整张菜单被禁用时由机器自行松开。条目与子菜单触发条目的
  getter 投影 `data-pressed`，Collection Item 家族配方的按压选择器已是 `:is(:active, [data-pressed])`，键盘与触屏按住
  呈现与指针一致的 pressed 底；键盘表新增 `menu.kbd.press`。三端公开 props 与事件不变。
- 1042c06: 修正多级 Menu、ContextMenu 与 Menubar 在 Portal 之间悬停时祖先提前关闭的问题。

  `trackHoverIntent` 新增可选的 `getHoverBranches` 端口：调用方可显式登记同一 Document 中、
  逻辑上属于当前悬停树的 Portal 后代。主内容、后代分支与触发器之间均使用实时区域快照和
  安全多边形仲裁；没有登记的 Dialog、Popover 等无关浮层不会被推断成菜单后代。

  Menu 机器新增适配器 ref `getHoverBranches`。React 与 Vue 的 Menu、ContextMenu、Menubar
  组合部件按真实父子关系递归登记仅处于展开态的子菜单 positioner；进入三级、在三级内移动、
  返回二级均不会触发祖先的旧关闭计时。末级选择改为从叶到根同步收链，避免共享 LayerRegistry
  出现非栈顶释放；键盘逐层进入、返回与 Escape 栈顶语义保持不变。

- f12bee3: 将 Menu、ContextMenu 与 Menubar 的多级子菜单所有权下沉到 headless：直属子节点登记、
  递归 Portal 悬停区域、叶到根关闭顺序与唯一根选择通知现在由 `createMenuTreeNode` 统一维护，
  三端适配器只连接宿主上下文、DOM getter、Portal 和生命周期。

  React 与 Vue 删除仅供旧适配器内部收链使用、但曾被误导出的 `MenuChain`、
  `ContextMenuChain`、`MenubarChain` 及对应 Provider / provide / use API。组合部件无需作者接入这些接口。

- d74e0f2: **Menubar 接入 Collection Item 配方：条目按下面由 300 改 200，展开着的入口改中性面并只换面不缩放，下拉菜单三端接自绘条。**

  - 条目投影 `data-xh-collection-item` / `-size` / `-context='overlay'`，`item-text` 落 `text` 槽、`item-indicator` 落 `prefix` 槽（常显前导图标，不是选中对号）、`item-description` 落 `description` 槽，分隔线投影 `data-xh-collection-separator`；子菜单触发项由子层的 Menu 机器合并同一批标记并在子层开着时报 `data-in-path`。
  - 悬停 100（`--xh-bg-subtle`）、按下 200（`--xh-bg-subtle-hover`，此前是 `--xh-bg-subtle-active` 300）、打开路径与 hover 同档、禁用面都由家族给，皮肤只映射公开槽；`--xh-menubar-item-bg-pressed` 缺省随之改变。
  - 展开着的入口由「品牌淡底、随 tone 换色」改为与悬停同档的 `--xh-bg-subtle`；按下由缩放改为只换面到 200，新增 `--xh-menubar-trigger-bg-pressed`；私有槽 `--xh-_menubar-active-bg` 删除。
  - 标记位盒尺改随家族按档下发的 `--xh-icon-size`（md 20px）；根与定位层上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档，content 上的重复声明删除。
  - 下拉菜单接自绘条：Vue / React 每张菜单的 positioner 各配一套（`useScrollbars`，`size: 'sm'`），Web Components 由 `ScrollbarsController` 跟着最近展开的那张菜单走；层分支把当前那张的 positioner 记进去，按住条子拖动不再把菜单消解掉；content 补 `overscroll-behavior: contain`，positioner 声明 `--xh-scrollbar-track-bg: transparent`。

- fd6ec65: **Menubar 入口与条目接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressedPart`（`trigger` / `item`）与 `pressedValue`，根级事件 `PRESS.START { part, value, disabled }` / `PRESS.END { part, value }` 两个状态都认；守卫 `canPress` 在整条菜单栏禁用或部件自身禁用（部件声明或
  collection）时不进，`endPress` 只松开 part + value 对应的那一颗；trigger 的开合与按压互不影响，条目随 open 态 exit
  一并松开，按住途中整条菜单栏被禁用时由机器自行松开。trigger 与 item 的 getter 投影 `data-pressed`，Collection Item
  家族配方（nav / overlay 语境）的按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增 `menubar.kbd.press`。

  `@xihan-ui/testing` 的共享步骤 `heldPress` / `heldPressIgnored` 新增可选 `{ value }`，多条目部件可按 `data-value`
  指定按哪一条（Web Components 只把展开的浮层搬到落点，文档序里第一条不一定是它的）。三端公开 props 与事件不变。

- ccc453d: Menubar 入口接入 Collection Item 家族的 `nav` 语境：`getTriggerProps` 投影 `data-xh-collection-item` / `data-xh-collection-size` / `data-xh-collection-context='nav'`，展开着的那一张新增布尔属性 `data-in-path`（与 Menu 子菜单入口同法；`data-state` open / closed 仍保留给箭头与 positioner）。皮肤删掉手写的悬停、展开、按下、禁用规则与 forced-colors 按下块，改在入口基础规则里把 `--xh-menubar-trigger-*` 公开槽映射到家族桥接槽，并新增 `--xh-menubar-trigger-fg` 静息字色槽（缺省 `--xh-fg-default`，菜单名不取 nav 缺省的 muted）；取值不变：hover `--xh-bg-subtle`（100），打开中与 hover 同档的中性面、不加粗不用品牌色，pressed `--xh-bg-subtle-hover`（200）只换面，禁用由家族按 `aria-disabled` 给字色与 not-allowed。
- 4abf7a4: **新增** `message-feed` 组件：一段会话的消息序列，Vue 与 Web Components 两侧同时可用。

  它把「粘底跟随」和「消息集合语义」合成一件。粘底那一半是内容增高时自动到底、用户上滚即解除、滚回底部阈值内自动恢复，并在往上插入历史消息时补偿滚动位置；集合那一半是 `role=feed` 配 `role=article`，带 `aria-posinset` 与 `aria-setsize`。

  **总数由 `count` 声明，不从 DOM 数**：分页加载或截断历史时，DOM 里的条数不等于会话长度；不给 `count` 就报 `-1`，那是 ARIA 规定的「总数未知」。

  **整份消息列表只占一个 Tab 停靠位。** `PageDown` / `PageUp` 在消息之间走，`Ctrl+End` / `Ctrl+Home` 一步走到消息流之外（会话界面里前者通常就是输入框），方向键一概不接管、留给浏览器滚动。这是对 APG Feed 示例的一处刻意偏离：示例给每个 article 都写 `tabindex="0"`，两百条消息就是两百个 Tab 停靠位。

  「回到底部」只看在不在底、不看粘附意图——粘着但内容还没追上时按钮不该冒出来。

  播报走一个独立的原子活区：一份会话只该有一个，每条消息各开一个会互相打断。消息流本身**不发 `aria-busy`**，它会压住同一棵子树内播报区的播报。

  消息内容全部由作者写：气泡、头像、时间、动作条都不是本组件的部件，按条目上的 `data-role` 出样式即可。

- 86345b1: **MessageFeed 的回到底部按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  message-feed 机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END`；守卫 `canPress` 只在视口离底（按钮在场）时放行，
  按住途中回到底部、按钮随之收起时由贴底回报一并松开。键盘表新增 `message-feed.kbd.press`。三端公开 props 与事件不变。
- fa08fb4: **导航与展开族补一批能力，全部是加法：不渲染新部件、不写新 prop 的既有用法逐值不变。**

  **`menu` 补 `item-text` / `item-indicator` / `item-description` 三个部件，与 `menubar` / `context-menu` 那两家同形。** 连打检索从此优先取 `item-text`，条目里塞的图标与副文本不再算进检索串（没写这个部件时仍退回条目自身文本）。三个部件共用条目那一份 `data-disabled` / `data-highlighted`，样式层各处状态一致。Vue 侧新增 `XhMenuItemText` / `XhMenuItemIndicator` / `XhMenuItemDescription` 与条目上下文 `provideMenuItem` / `useMenuItemContext`，Web Components 侧新增三个 `csspart`。新增导出 `menuItemText`、类型 `MenuItemContext`。

  **`menu` 补 `typeahead` / `disabled` / `translations` 三条 prop。** 首字符连打默认开（APG 的 menu button 模式把它列为必需），收起时缓冲区清空；`disabled` 一票封住触发器与全部条目；`translations.content` 给菜单容器一个名字，不给时仍由触发器经 `aria-labelledby` 代为命名。

  **`menubar` 补 `arrow` / `item-description` 两个部件，`MenubarNode` 补 `group` / `groupLabel` / `separatorBefore` / `description` 四个字段。** 箭头指向它那张菜单自己的锚点（坐标取本菜单名下那份，换菜单时收起中的那张不会跳到新位置），定位引擎因此开始产出箭头落点。相邻同 `group` 的条目并成一段铺进 `group` 部件，段标题取组内首个给出 `groupLabel` 的条目，段首的分隔线落在分组外面——与 `context-menu` 的数据形状逐条对齐。Vue 侧新增 `XhMenubarArrow` / `XhMenubarItemDescription`。

  **`context-menu` 补 `item-description` 部件**，`ContextMenuNode` 随之补 `description`；没给这一项的条目不铺那个部件，行高与此前逐值相同。Vue 侧新增 `XhContextMenuItemDescription`。

  **`navigation-menu` 补 `trigger-indicator` 部件与 `disabled` prop。** 方向标记排在入口文字之后、展开时转 180°，没写内容时由皮肤画兜底字形；`disabled` 一票封住全部入口与面板展开。Vue 侧新增 `XhNavigationMenuTriggerIndicator`。

  **`accordion` 补 `item-separator` 部件与 `variant` / `loop` / `disabled` 三条 prop。** 显式渲染分隔线时原来那条「相邻条目画边」的规则自然不再命中，两条线不会同时出现；`variant` 三档 `plain`（缺省，即现状）/ `surface` / `bordered` 决定条目怎么与页面分开；`loop` 让方向键在首尾之间回绕（缺省仍不回绕）；`disabled` 一票封住整组。新增类型 `AccordionVariant`，Vue 侧新增 `XhAccordionItemSeparator`。

  **`collapsible` 补 `header` 部件与 `tone` / `dir` 两条 prop。** `header` 是触发器与其同排内容住的那一行，只写触发器时可以不渲染它；展开态的字色单开 `--xh-collapsible-trigger-fg-open` 一个槽接语气，不与常态共用一个。Vue 侧新增 `XhCollapsibleHeader`。

  **`pagination` 补 `summary` / `jumper` 两个部件。** 信息区的文本由新的只读字段 `api.summaryText` 给出（文案走 `translations.summary`，默认 `1-10 of 42` 这一形），跳页框敲页码按回车即跳、越界值由 `setPage` 夹回合法区间。两者都与页码格子同一族盒型，并排在一行上平齐。Vue 侧新增 `XhPaginationSummary` / `XhPaginationJumper`，`PaginationTranslations` 新增 `summary` 与 `jumper` 两句。

  **`anchor` 补 `link-text` 部件与 `bounds` prop。** 链接里另塞图标时，省略号只裁 `link-text` 这一段文字；`bounds` 是压线判定的容差（缺省 1px，与此前写死的那一档同值），长目录里靠它调「滚到哪儿才算进入下一节」。Vue 侧新增 `XhAnchorLinkText`，新增导出 `ANCHOR_DEFAULT_BOUNDS`，`resolveActiveAnchor` 多收一个可选参数。

  **`breadcrumb` 补 `link-icon` 部件与 `collection` / `maxItems` 两条 prop。** 折叠算法进 headless（`buildBreadcrumbItems`，纯函数）：层数超过 `maxItems` 才折，折的是中间那一段，首层与末层恒在序列里，展开的层数恒等于 `maxItems`。`api.items` 给出折叠后的序列，省略位自带被折掉的那几层；只交 `collection` 时 Vue 侧按它铺开整套结构。新增类型 `BreadcrumbNode` / `BreadcrumbNodeMeta` / `BreadcrumbItem`，新增导出 `normalizeBreadcrumbNodes`，Vue 侧新增 `XhBreadcrumbLinkIcon`。

  **`side-nav` 补 `tone` / `size` 两条轴。** 尺寸只换根与定位层上那三个私有槽（行高、行内边距、行内间距），中档逐值等于此前写死的那一份；语气把选中行的淡底与强调字、在途枝的字色接到语气层派生好的档上，不写 `data-tone` 时退回品牌色。折叠态的弹出面板被搬去落点、继承不到根上的槽，两条轴因此在 `positioner` 上再输出一次。

  **`toolbar` 补 `variant` 轴**：缺省 `surface` 就是此前那条描边加底色的控件带，新增的 `plain` 档把整块面撤掉、只留排布——嵌在卡片或另一条工具栏里时不会叠成双框。新增类型 `ToolbarVariant`。

  **`steps` 补 `collection` / `statuses` / `loop` / `translations` 四条 prop，`StepStatus` 扩到五档。** `error` 与 `warning` 两档不由步序算出，只能由 `statuses`（按下标覆盖）或 `collection` 显式指定，皮肤给出对应的描边与字色，出错那一步不必再由每个项目各写一套覆盖槽。`count` 缺省取 `collection` 的长度；`loop` 让方向键在首尾之间回绕（缺省仍不回绕）；`translations.list` 给 `role=tablist` 的容器一个名字。新增类型 `StepNode` / `StepNodeMeta`。

  **`tabs` 补 `indicator` / `separator` 两个部件与 `closable` prop。** 指示条照 `anchor` / `navigation-menu` 那一套写：主轴的位置与长度由机器量好写成内联样式、交叉轴的贴边与粗细归皮肤，选中值一变与窗口尺寸一变各重量一次，横竖两排各走一根轴。它是可选部件——不渲染它时选中态仍由标签自己的底色与字色表达，三档形态的画法一条都没动。`closable` 打开后，焦点落在标签上按 Delete / Backspace 即发 `tab-close`（携带关掉这一条之后余下的标签序），库不持有标签序、只发意图。新增类型 `TabsIndicatorRect` / `TabsCloseDetails`，新增导出 `tabsTriggerQuery`，Vue 侧新增 `XhTabsIndicator` / `XhTabsSeparator`。

- 5d97aab: NavigationMenu 入口与面板链接接入 Collection Item 家族的 `nav` 语境：`getTriggerProps` 投影 `data-xh-collection-item` / `data-xh-collection-size` / `data-xh-collection-context='nav'`，展开着的那一张新增布尔属性 `data-in-path`（`data-state` open / closed 仍保留给箭头、positioner 与 viewport）；`getLinkProps` 的 `data-xh-collection-context` 由 `'overlay'` 改为 `'nav'`，当前页（`data-current`）的 `--xh-fg-brand-strong` + medium 改由家族给。皮肤删掉入口手写的悬停、展开、按下、禁用规则、链接的 `[data-current]` 规则与 forced-colors 按下块，改在基础规则里把 `--xh-navigation-menu-trigger-*` / `--xh-navigation-menu-link-*` 公开槽映射到家族桥接槽。默认外观变化：入口悬停字色由 `--xh-fg-muted` 提到 `--xh-fg-default`，入口字重由 label（500）改为 regular（400）与 Anchor / Breadcrumb / Menubar 入口一致（作者可经 `--xh-navigation-menu-trigger-font-weight` 改回）；其余取值不变：静息 muted，hover 100，打开中与 hover 同档且不用品牌色，pressed 200 只换面，链接 hover 100 / pressed 200、当前页 brand-strong + medium 并叠 hover 面。
- 3956657: **NavigationMenu 接入 Collection Item 配方：面板链接由家族给悬停 / 按下面，当前页改 strong 档品牌字色，展开着的入口改中性面并只换面不缩放。**

  - 面板里的链接投影 `data-xh-collection-item` / `-size` / `-context='overlay'`（面板是锚定浮层），悬停 100（`--xh-bg-subtle`）与按下 200（`--xh-bg-subtle-hover`）由家族按 `:hover` / `:focus-visible` / `:active` 给出，此前按下零反馈也没有过渡；新增 `--xh-navigation-menu-link-bg-pressed`。链接不报 `aria-selected`，浮层选中面永不命中。
  - 当前页链接的字色缺省由 `--xh-fg-brand` 改为 `--xh-fg-brand-strong`，字重保持 medium，不再随 `tone` 换色；`--xh-navigation-menu-link-fg-current` 槽名不变。
  - 展开着的入口由「品牌淡底」改为与悬停同档的中性面（`--xh-bg-subtle`），不再随 `tone` 换色；按下由缩放改为只换面到 200，新增 `--xh-navigation-menu-trigger-bg-pressed`；私有槽 `--xh-_navigation-menu-active-bg` / `--xh-_navigation-menu-current-fg` 删除。
  - 根上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档。

- c13579f: **Notification 卡片的关闭按钮与操作按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  卡片复用 toast 状态机，按住的那颗记在它的 `pressed`（`ToastPressedPart`）里，卡片按 part 键比对投影；不可关闭时关闭按钮
  不进，卡片进入退场或按住途中转成不可关闭时由机器松开。notification 自身状态机不变，三端公开 props 与事件不变。
- bc80c37: **NumberField 加减按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器
  context 新增 `pressed`（按 part 键记住正被按住的那颗，新增导出类型 `NumberFieldPressedPart`），事件
  `TRIGGER.PRESS.START` / `TRIGGER.PRESS.END` 挂根级——`PRESS.*` 仍是指针按住连发的事件，按压通道只投影按压面、不改
  步进；守卫 `canPressTrigger` 与按钮的 disabled 同一口径（禁用、只读或该侧已贴住端点时不进）；按住途中值贴到端点、
  区间收紧或转入禁用 / 只读时由机器自行松开。键盘表新增 `number-field.kbd.press`。三端公开 props 与事件不变。
- 1f472ba: **四个条目集合浮层的面板不再窄于触发器。** select / popselect / combobox / tree-select 的浮层宽度此前只由静态档决定：`--xh-<组件>-content-min-w` 加一个 `--xh-overlay-max-w` 的上限，与触发器实际有多宽无关。控件被拉到 320px 时，展开的候选面板仍停在 200 出头，条目文字挤成两行，面板与它自己的触发框对不齐一条竖边。

  定位引擎本来就在量锚点：开了 `size` 的浮层，结果里除 `availableWidth` / `availableHeight` 外还带一份 `anchorWidth`，只是从没有人接。现在这四家的连接层把它写成 positioner 上的内联自定义属性，皮肤的 content 拿它当最小宽的下界：

  ```css
  min-inline-size: max(
    var(--xh-select-content-min-w, var(--xh-overlay-menu-min-w)),
    var(--xh-_select-anchor-w)
  );
  ```

  引擎没落位（或压根没有引擎）时该属性是 0，`max()` 取静态档，与改动前逐值相同。使用者槽仍排在最前：`--xh-<组件>-content-min-w` 写得比触发器还宽时以它为准。

  接线名单只收「已接引擎 size 通道且 content 是条目集合」这四家。气泡类浮层（popover / tooltip / hover-card 一族）的宽度由正文长度决定，不该跟着锚点走，不在此列。

- d51d182: **分页浮层里的视觉轴、拖动中的海拔档、树选择器的叶子对齐，以及折叠区域补上指示符部件。**

  **分页展开省略号后，面板里的页码格子不再塌。** `pagination` 的三档尺寸私有槽（`--xh-_pagination-item-size` / `-item-px` / `-font-size`）与四个语气派生槽此前只声明在 `root` 上，而 `positioner` 会被搬到 portal 落点、不再是 `root` 的后代。面板里的 `item` 取不到这几个槽，`var()` 没有第二层默认值即整条声明在计算值阶段失效：真实浏览器里量到的是最小宽 `auto`（应为 28/32/40px）、行高与字号 16px（应为 13/14/16px）、行内内衬 0（应为 8/12/16px）——三档尺寸全部退回初值，折叠页码丢掉等宽骨架。三轴私有槽现在在 `root` 与 `positioner` 上各声明一次，与同仓其余 11 份浮层皮肤同一种写法。`--xh-icon-size` 也从 `content` 上那份单独声明并进这一处，不再写两遍。

  面板与主区逐项同值这件事由一条浏览器态用例焊住（`overlay-visual-axes.spec.ts` 加了 `pagination`，量最小宽、高、行内内衬、行高与字号五项）。

  **滑杆拖动中的拇指改引 `--xh-elevation-lifted`。** 此前它借的是 `floating`——那是 portal 出去的锚定浮层那一档，浮层为自己调深时跟着手走的拇指会一起变重。新档在 `raised` 与 `floating` 之间，语义独立。`check-elevation-role` 的角色表随之从三档扩到四档，`slider` 的 `thumb` 登记成 `raised` + `lifted`。

  **树选择器的叶子行补上首格对齐。** 分支行的首格是展开箭头，叶子行没有这一格；作者摆了 `item-indicator` 时由它顶着，没摆（勾选档首位直接是作者自己的方框）就得由行盒自己补出来，否则叶子比同级分支往行首缩 24px，层级关系读不出来。`tree` 早有这条补偿，但那条规则的选择器带 `[data-orientation='vertical']` 前置，而 `tree-select` 的连接层一处都不发这个属性，照抄过去一条都不命中，所以这里写的是等价而真能命中的一条。摆了指示符的那档不受影响（`:has()` 匹配即不命中，不会重复缩进）。两档都由新的浏览器态用例 `tree-select-leaf-indent.spec.ts` 量住。

  **`collapsible` 新增 `indicator` 部件。** 折叠区域此前只有 `root` / `trigger` / `content` 三件，开箱的触发器看不出能展开——而触发器的皮肤是按两端对齐排的，却没有第二个部件可排；同构的 `accordion` / `reasoning` / `tool-call` 三家都有这个部件。现在 `connect` 产出 `getIndicatorProps()`（`aria-hidden` + `data-state` + `data-disabled`；开合语义仍由 `trigger` 的 `aria-expanded` 承担），两个适配器各接一处：Vue 是新组件 `XhCollapsibleIndicator`，Web Components 是新 csspart `indicator`。皮肤在部件空着时画一枚兜底箭头（`--xh-glyph-mark-chevron-down`），展开时转 180°；作者往部件里塞了自己的图形，兜底那条即不命中，转向照旧由皮肤按 `data-state` 打。新增使用者覆盖槽 `--xh-collapsible-icon-size`。纯新增，原有的三件与它们的属性一个都没动。

- 1f472ba: **新增**有遮罩的浮层的遮罩形态轴：`dialog` / `drawer` / `image-viewer` 三家收下 `variant`，落成 `backdrop` 上的 `data-variant`。

  三档封闭：`opaque` 是缺省档（不写这个 prop 时逐像素与从前相同）、`blur` 在同一层底色之上再糊背后的页面、`transparent` 去掉底色只留下吃指针的那一层（交互外关闭与滚动锁定照旧）。走 `variant` 而不另开属性名：形态、语气、尺寸三轴之外不再多一个概念。

  `tour` 不在此列：它的暗幕真身是 spotlight 那圈大扩散阴影，`backdrop` 只是下面一层垫子——`transparent` 档改了垫子暗幕照样在，`blur` 档会把洞里的高亮目标一起糊掉。

  **新增**全局令牌 `--xh-overlay-backdrop-blur`（12px）与三条组件覆盖槽 `--xh-dialog-backdrop-blur` / `--xh-drawer-backdrop-blur` / `--xh-image-viewer-backdrop-blur`。

- fa08fb4: **浮层容器族的三处能力补齐**：全是加法，既有的部件名、槽名、props 与事件一个没动。

  **`hover-card` 补 `title` / `description` 两个部件**（`XhHoverCardTitle` / `XhHoverCardDescription`，
  Web Components 侧对应 `title` / `description` 两个 part）。卡片是 `role="dialog"`，它的可及名
  此前恒取触发器：触发器是一张头像时，读屏念出来的对话框名字就是头像的替代文字。补上之后
  `aria-labelledby` 指 `title`、`aria-describedby` 指 `description`。

  **两个部件都不放的写法不受影响**：连接层现读 `getTitleEl` / `getDescriptionEl`，取不到节点
  就把可及名指回触发器、也不发 `aria-describedby`，与升级前逐字一致。皮肤新增
  `--xh-hover-card-title-*` 与 `--xh-hover-card-description-fg` 三支覆盖槽。

  **`popconfirm` 补 `arrow` 部件**（`XhPopconfirmArrow` / `arrow` part）：它此前是族内唯一没有
  尖角的锚定气泡，同一页上与 popover 并排时两者对不上。箭头坐标由它本来就在跑的 popover
  机器给出，几何走共享的 `overlay-arrow.css`，皮肤只出底色与描边色，新增 `--xh-popconfirm-arrow-size`。
  面板同批加了 `position: relative`——箭头的贴边要从面板自己的盒子起算。

  **`tour` 补 `progress-indicator` / `progress-dot` 两个部件**（`XhTourProgressIndicator` /
  `XhTourProgressDot`）：此前的进度只有 `progress-text` 一句话。圆点组挂 `aria-hidden`，
  读屏仍走 `progress-text` 那一份；每颗圆点带 `data-index`，走过的带 `data-complete`、
  当前那颗带 `data-current` 并拉成胶囊，换步时宽度与底色一起过渡。Vue 侧的
  `XhTourProgressIndicator` 不写子节点时按 `steps` 的长度自己铺圆点，Web Components 侧由作者
  逐个写节点、序号取节点上的 `index`（缺省按文档序）。新增 `--xh-tour-progress-indicator-gap`
  与 `--xh-tour-progress-dot-bg` / `-bg-complete` / `-bg-current` 四支覆盖槽；
  高对比档里走过的那几颗改由描边表出。

- 4c287eb: **修复**四个浮层「键盘表白纸黑字写着焦点回到触发器，指针打开的那一次却回不去」。

  **dialog / drawer / popover / image-viewer 关掉之后，焦点显式落回触发器。** 焦点域此前只按「创建前谁持有焦点」这份快照归还，而各平台对「点按按钮给不给焦点」的处理不一致（Safari 不给），指针打开时快照可能就是 `body`。症状是用鼠标打开对话框、按 Escape 关掉，Tab 得从页首重新走一遍。四台机器现在都把触发器交给焦点域的 `restoreTarget`：dialog / drawer / image-viewer 按 connect 落给 `trigger` 的 id 现取，popover 取锚点。没有触发器的用法（程序化展开）取不到落点，照旧走创建前的快照。显式落点只在归还那一刻生效，`restoreFocus: false` 仍然整条关掉归还。

  **`KeyboardRow` 新增可选字段 `restoresFocus`。** 「这一下之后焦点回不回触发器」此前只写在 `does` 的中文措辞里，同一件事有「焦点归还 trigger」「把焦点还给 trigger」「焦点回到 trigger」「焦点还给触发按钮」等七八种写法，`check-focus-restore` 拿措辞去匹配，七家写法不同的组件整体落在盲区外——上面那四个缺口就是这么攒出来的。承诺的真源改成这个字段：`true` 是对外承诺，机器必须为焦点域交出显式落点；`false` 用在明说不归还的键位上（Tab 走 Tab 序列）；与焦点无关的键位不写。字段可选，读键盘表的代码不受影响。

  date-picker 的两行键位跟着补标了 `restoresFocus`，它的归还行为不变——触发器是输入行，点它必然把焦点落到某一段上，创建前的快照就是它本身。

- 05e809c: **浮层不再宽过可用区。**

  定位引擎一直在算 `availableWidth`（与 `availableHeight` 同一处返回），但**从来没有一个 connect 把它下发成 CSS 变量**——14 个 connect 只发了 `available-h`，宽度那一条整个是空的。于是窄屏上浮层会伸出视口，最边上的内容点不到：`combobox` 越界 40.6px、`select` 24.1px、`tour` 13px，`cascader` 更狠——它的 `content` 明明写着 `overflow-x: auto` 却从不生效（外框自己就宽过可用区，盒内不产生溢出），**最右那一列整列在屏外，而 `positioner` 是 `position: fixed`，页面也滚不过去**。

  现在 16 个 connect 下发 `--xh-_<组件>-available-w`，皮肤统一夹取。夹住外框之后 `cascader` 那条 `overflow-x` 自然接管，越界变成面内横滚，最右列够得到。

  **跟随锚宽的那两家要写在 `min` 那一侧。** `select` 与 `combobox` 的 `content` 写的是 `min-inline-size: max(内容下限, 锚宽)`——下拉窄过触发器是视觉缺陷，跟随锚宽是这一族刻意的行为（`menu` / `popover` / `cascader` 都没接锚宽）。而 CSS 里 `min-inline-size` 恒压过 `max-inline-size`，所以夹取只写在 `max` 上是**死声明**：加了等于没加，还看起来像修好了。反向验证专门打了这一条——只留 `max` 侧的夹取时，用例照样判红。

  `popconfirm` 此前连块轴上限都没有（连静态档都没接），一并补齐。

  `date-picker` 只夹外框、内容面内横滚，**刻意不压缩**：压到 375px 会让日历的 28px 格子落在 24px 的网格轨道上、每颗日期钮与右邻重叠 4px。手机档真正的排布改动是另一件事。

  **`check-overlay-size` 跟着扩成宽高两条通道。** 此前它只核 `-available-h` 的机器 / connect / 皮肤三段，宽度这条新通道处在所有门禁之外——删掉某个 connect 的下发行，只有一条浏览器态用例拦得住。宽度那张豁免表三条都给了可查证的理由（`tooltip` 的静态档 320px 比最窄可用区 367px 还小；`floating-panel` 的几何由 geometry 层给、它确实会越界但修法不在这条通道上）。

  这一批同样一句媒体查询都没写：`available-w` 贴的是碰撞边界，比视口宽更准。

- 674ee88: **Pagination 两端翻页钮、页码与省略位接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active`
  同一副按压面。** 机器 context 新增 `pressed`（`PaginationPressedKey`：`prev` / `next` / `item:页号` /
  `ellipsis:侧`，类型进公开面），根级事件 `PRESS.START { key, disabled? }` / `PRESS.END { key }`；守卫 `canPress` 在到
  边界的翻页钮上不进；`endPress` 只松开 key 对应的那一个；摊开的页码面板收起时一并松开（面板里被按住的页码不会再来
  keyup）。皮肤按压面由 Action Control 家族配方给出；键盘表新增 `pagination.kbd.press`。三端公开 props 与事件不变。
- c247435: **PasswordInput 切换按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器
  context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级，按压与切换同一道 `canReveal` 守卫（禁用时不进；
  只读不拦明暗，按压面也照常给）；按住途中明暗翻面不影响按压面，转入禁用时由机器自行松开。键盘表新增
  `password-input.kbd.press`。三端公开 props 与事件不变。
- 2c2e470: **走马灯：自动播放补上暂停控件，并且不再在减弱动效档下自己起播。**

  `autoplay` 一直没有任何播放 / 暂停入口——解剖里没有这样的部件，`connect` 里的 `play` / `pause` / `resume` 三个方法从来没有被接出来过。自动翻页因此是一段用户按不住的动画：读得慢的人永远读不完一张，屏幕上的东西自己在动而没有出口。减弱动效那一路也只关掉了滑动过渡，翻页照走。

  - **新增**部件 `autoplay-trigger`（Vue 的 `XhCarouselAutoplayTrigger`，自定义元素的 `data-xh-part="autoplay-trigger"`）。它承载 `data-state="running" / "paused"`，名字随动作走（`translations.autoplayTriggerPlay` / `autoplayTriggerPause`），没配 `autoplay` 时转原生 `disabled`。
  - **新增** API 成员 `autoplayStopped`：只算「用户按停了没有」，不含悬停与焦点那两路一挪开就自己续上的临时按住。开关的名字与图形跟着它走，指针碰到按钮时不会翻面。
  - **变更**：减弱动效档下 `autoplay` 不再自己起播（停在 `idle`），要播由用户按下开关。偏好探测走 `@xihan-ui/motion` 的 `resolveMotionPreference`，应用级 `setMotionOverride` 同样管用。
  - **新增**字形令牌 `--xh-glyph-mark-play` / `--xh-glyph-mark-pause`，皮肤按 `data-state` 换字形。

  **差异视图：补上截断提示条，展开按钮补上可访问名。**

  超过 `maxLines` 的差异从尾部断开，界面上没有任何痕迹（`data-truncated` 全库无人消费），看着仍像一份完整差异——评审的人会以为自己看完了，而少掉的恰恰是没被审到的那几行。

  - **新增**部件 `truncation`（Vue 的 `XhDiffViewTruncation`，自定义元素的 `data-xh-part="truncation"`）与文案 `translations.truncated`，文字默认由组件自己填。
  - **新增** `DiffModel.truncatedLines` 与 API 的 `truncatedLines` / `truncationText`：砍掉多少行现在是模型的一部分。
  - **修正** `truncated` 的判据：上限改为按新旧两侧各自计，真砍掉了行才置位。旧判据用两侧行数之和，会在一行都没砍的情况下报「截断了」。
  - `DiffViewTranslations.expandGap` 由 `string` 放宽为 `string | ((count: number) => string)`。它是这个组件里唯一没有兜底的文案，此前展开按钮的可访问名就是按钮上那串「⋯ 12」，读屏念出来什么都没说明。给函数就能把折起来的行数念进名字；仍传字符串的调用方一行不用改——收两种形状是为了不把这一条修复变成整个锁步组的主版本。

- 4b4db79: **Popconfirm 三颗按钮接入 Action Control 与按压通道，取消钮改中性描边，内容面接自绘条。** 连接层的 trigger 新增
  稳定属性 `data-xh-action-control` / `data-xh-action-profile="text"` / `data-xh-action-display="always"` /
  `data-xh-action-size="md"` / `data-xh-action-variant="outline"`；confirm-trigger 新增
  `data-xh-action-size="sm"` / `data-xh-action-variant="solid"`（确认是本浮层的主要动作，与 Button 主动作同待遇，语气
  仍随 content 的 `data-tone`）；cancel-trigger 新增 `data-xh-action-size="sm"` / `data-xh-action-variant="outline"`。
  Space / Enter 与触屏按住期间该按钮投影 `data-pressed`（记在共用的 popover 机器 `context.pressed` 里，浮层收起时一并
  松开），键盘表新增 `popconfirm.kbd.press`。

  视觉默认变化：trigger 此前是 UA 裸按钮，现由家族配方按 outline 列给出 md 档盒型与中性描边。确认钮删除自写的顶光、
  soft 影与悬停 `--xh-elevation-raised` 抬升，改由配方 solid 列给出（悬停 / 按下按语气色阶梯换底并 0.97 缩放，无影）。
  取消钮由 soft 材质淡底改为透明底 + `--xh-border-control` 描边，悬停 `--xh-bg-subtle`（100）→ 按下
  `--xh-bg-subtle-hover`（200），聚焦不再铺 `--xh-material-soft-focus-surface` 实体底。挂起圆环由 pill 改为
  `--xh-shape-circle`。description 字号 `--xh-text-body-size` 14 → `--xh-text-secondary-size` 13，颜色
  `--xh-material-frosted-fg-muted` → `--xh-fg-muted`（同值）。content 新增 `overscroll-behavior: contain`，并在三端
  接上与 Popover 同款的自绘滚动条（浮层 4px 档，positioner 记进层分支、轨道透明）。

  公开槽 `--xh-popconfirm-action-px / -radius / -shadow`、`--xh-popconfirm-confirm-bg / -fg / -shadow`、
  `--xh-popconfirm-cancel-bg / -fg / -bg-focus / -fg-focus` 改为桥接到配方之前（`-bg-focus` / `-fg-focus` 桥到配方
  的 focus-visible 面，缺省不再铺实体底而是透明底 + 静息字色，槽本身保留）；新增
  `--xh-popconfirm-cancel-bg-hover / -bg-active / -border / -border-hover`、`--xh-popconfirm-action-font-weight`、
  `--xh-popconfirm-description-font-size`、`--xh-popconfirm-icon-size`。

- 8cbf0be: Popconfirm 的确认动作改为一项明确的事务。`onConfirm` 现在接收任意 `PromiseLike` 返回值，调用前即同步占用；
  跨 realm Promise、自定义 thenable、同步抛错、读取 `then` 时抛错和异步拒绝都走同一条生命周期，不再依赖
  `instanceof Promise`。pending 会阻止重复确认、trigger 切换、`setOpen(false)`、Escape 与层外交互；兑现后才收起。

  新增 `actionError` 状态与 `confirm-error` 通知，`details.cause` 保留原始抛出或拒绝值，包括 `undefined`。
  新一轮确认会清除旧错误。取消会立即解除 pending、关闭浮层并使当前事务票据失效；它不会声称取消业务 Promise，
  迟到的兑现或拒绝不会关闭新会话，也不会写回错误。组件卸载后的旧结算同样失效。
  受控 `open` 的真实关闭再重开也会换一张事务票据并解除 pending；已取消或停机的回调即使返回已拒绝 Promise，
  组件仍会接管其拒绝，避免产生未处理拒绝，但不会恢复已失效事务。

  非模态 Popconfirm 的内容角色由 `alertdialog` 校正为 `dialog`，与不陷焦点、不锁滚动、不隐藏页面其它内容的既有合同一致；
  这次调整没有引入完整模态行为。pending 确认按钮新增 `aria-disabled="true"`，仍保留焦点并通过 `aria-busy` 报告在途。

- 36ff669: **Popover 触发器与关闭按钮接入 Action Control 与按压通道，说明文字改说明档。** 连接层的 trigger 新增稳定属性
  `data-xh-action-control` / `data-xh-action-profile="text"` / `data-xh-action-display="always"` /
  `data-xh-action-size="md"` / `data-xh-action-variant="outline"`；close-trigger 新增
  `data-xh-action-profile="icon"` / `data-xh-action-size="sm"` / `data-xh-action-variant="ghost"`。作者以 asChild
  换成自己的按钮时，家族标记不落到它身上。机器新增按压通道（`context.pressed` 记正被按住的那颗：`trigger` /
  `close-trigger`，导出类型 `PopoverPressedPart`），Space / Enter 与触屏按住期间该按钮投影 `data-pressed`，浮层收起时
  一并松开；键盘表新增 `popover.kbd.press`。

  视觉默认变化：trigger 此前是 UA 裸按钮，现由家族配方按 outline 列给出 md 档盒型、中性描边、悬停
  `--xh-bg-subtle`（100）→ 按下 `--xh-bg-subtle-hover`（200）并 0.97 缩放。close-trigger 删除自写的悬停 200 / 按下
  300、聚焦铺 `--xh-material-frosted-focus-surface` 实体底，改由配方 ghost 列给出（悬停 100 → 按下 200，焦点面透明吃
  库环）；作者塞入的图标由随文 1em 改为随档 16px。description 字号 `--xh-text-body-size` 14 →
  `--xh-text-secondary-size` 13，颜色 `--xh-material-frosted-fg-muted` → `--xh-fg-muted`（两者同值）。content 的
  `--xh-icon-size` 缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md`，并新增 `overscroll-behavior: contain`；
  三端的自绘滚动条改走浮层 4px 档（`size: 'sm'`）。

  公开槽 `--xh-popover-close-size / -radius / -fg / -fg-hover / -bg-hover / -bg-active / -bg-focus / -fg-focus` 改为
  桥接到配方之前（`-bg-focus` / `-fg-focus` 桥到配方的 focus-visible 面，缺省不再铺实体底而是透明底 + 悬停字色，
  槽本身保留）；新增 `--xh-popover-description-font-size`。

- 6c05da3: **新增** `prompt-input` 组件：会话界面的输入框，Vue 与 Web Components 两侧同时可用。

  **发送与停止原位共用一个节点**：生成期间同一颗按钮换成停止身份、恒可用，只翻 `aria-label` 与 `data-mode`。另起一颗停止按钮摆在旁边会让两颗按钮互相挤位置，而按下去的那一刻它正好换了位置。

  `submitKey` 一个 prop 表达两档：`enter` 档 Enter 提交、Shift+Enter 换行、Mod+Enter 也提交；`mod-enter` 档 Enter 换行、只有 Mod+Enter 提交。输入法组合期间的 Enter 一律放行——那一下是在确认候选词；按住 Enter 不放只提交一次。

  **同一个输入框上叠了别的处理器且它已经处理过这一下时，组件让位。** 事件处理器是链式组合的，前一个 `preventDefault` 挡不住后一个，这条判断写在组件的 `onKeyDown` 首行，作者不必再包一层。

  `loading` 用一个布尔而不是四档运行态字符串：组件只需要二值判断，「这一轮走到哪一步」是宿主的事。`allowEmptySubmit` 是唯一为附件留的钩子，附件本身用 `file-upload` 装配。

  输入框的可访问名**只在给了 `translations.input` 时才发**：无条件发会盖掉作者自己的 `<label for>` 与 `aria-label`。三个视觉轴（形态 / 语气 / 尺寸）全接，自动长高仍是皮肤的两行 CSS、不进状态机。

- 7c5f97f: **PromptInput 发送 / 停止按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级；守卫与按钮的可用性同口径——禁用不进，发送身份要可提交
  （空内容、输入法组合中不进），停止身份（loading）恒可用、同样有回执；按钮身份随 loading 切换时由机器松开，提交后清空 /
  组合开始使发送钮转禁用时同样松开。键盘表新增 `prompt-input.kbd.press`。三端公开 props 与事件不变。
- cd74476: **新增** `prompt-input` 的 `submitKey` 第三档 `'none'`：Enter 与 Mod+Enter 都只换行，键盘一个提交出口都不留，提交只剩发送按钮与程序化的 `submit()` 两条路。

  原来的两档表达不出「按键完全不提交」这件事——`enter` 与 `mod-enter` 都至少留着 Mod+Enter 一条键盘通路。要把提交收束到一颗按钮上（长文起草、多段粘贴、提交前要先过一道确认的场景），此前只能在输入框上再叠一个 `onKeyDown` 把 Enter 拦下来，而那样拦掉的是整条链上后面所有处理器的机会。

  `'none'` 档不拦截默认行为：Enter 原样放行给浏览器插换行，与 `mod-enter` 档的裸 Enter 是同一条路径。Shift+Enter 换行、输入法组合期间放行、别人已处理过就让位，三条既有行为在这一档下一字未变。

  纯新增：`'enter'` 与 `'mod-enter'` 两档的行为、默认值 `'enter'`，以及两个适配器的 prop / attribute 形状都不动。

- 80bf4c8: **QuestionFlow 的选项与四颗按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  question-flow 机器 context 新增 `pressed`（按 `QuestionFlowPressedKey` 记：`'prev'` / `'next'` / `'skip'` / `'submit'` / `` `item:${value}` ``，
  类型进公开面），事件 `PRESS.START { key, disabled }`（只在答题态接，部件自身的禁用随事件带入守卫 `canPress`）/ `PRESS.END { key }`；
  换题、题目改写、交卷与关掉跳过时由机器松开。选项是 `role=radio` / `checkbox`，只有 Space 是激活键，Enter 归选项组的前进、不进按压面。
  键盘表新增 `question-flow.kbd.item-press` 与 `question-flow.kbd.press`。三端公开 props 与事件不变。
- 12d3a04: **新增** `question-flow` 组件：动手之前先问几句的澄清问卷，一次一题、答完一起提交，Vue 与 Web Components 两侧同时可用。

  **一次只暴露一题**：题目栈纵向排在轨道上，非当前题对读屏 `aria-hidden`、对键盘 `inert`，里面的可聚焦物另发 `tabindex="-1"`。它们仍留在轨道上，所以卡片高度有得可量，来回翻页也不必重建 DOM。

  **高度与位移是量出来的，不是猜的**：机器在活 DOM 上量当前题的盒，把结果写进 context，连接层只把它格式化成两个私有槽（视口高度与轨道位移）。连接层仍是渲染期纯函数——不查 DOM、不起定时器、不读时钟。

  **单选自动前进，多选等人点继续**：选中一项后隔一小段自动翻到下一题，连着改主意时每改一次都从整段延时重新计。**自动前进只走下一题**——末题上它停住，不替人按发送。

  **一颗按钮两个身份**：不是末题时是「继续」，末题时是「发送」，原位换 `data-mode` 与可访问名，正在按它的人不会按空。跳过关掉时整颗收起，而不是留一颗按不动的按钮；末题上跳过即交卷，否则最后一题没有出口。

  自由文本与选项同等算数：写了一句「都不是，我想要……」就算答过这一题。进度只播报一次——计数那格对读屏隐藏，换题与交卷由播报区念。

  每题是 `role=group`，题干同时是选项组的可访问名；选项组按题型取 `radiogroup` 或 `group`，组内漫游焦点，`Enter` 前进、`Space` 切换、`Home` / `End` 一步到头。上一题 / 下一题只给按钮入口，不吃全局按键——那会和选项漫游抢同一批方向键。

  它与既有的 `approval` 并存、语义不同：`approval` 是危险动作的人在环闸门（批准 / 拒绝，超时按拒绝收口），`question-flow` 收的是「怎么做」，没有拒绝这条路。

- 797a14f: **RadioGroup 条目接入按压通道：Space 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（行与圆圈一起换面）。**
  机器 context 新增 `pressedValue`（按住的条目 value），事件 `PRESS.START { value, disabled? }` / `PRESS.END { value }`；
  守卫 `canPress` 在整组禁用、只读或条目自身禁用时不进；`endPress` 只松开 value 对应的那一个；按住途中整组转入禁用或
  只读时由机器自行松开。`role=radio` 只有 Space 是激活键，Enter 不进按压面；选中与按压互相独立，Space 在 keydown 那一刻
  照旧选中。皮肤的按压选择器已是 `:is(:active, [data-pressed])`（换面落在行与 `indicator`）；键盘表新增
  `radio-group.kbd.press`。三端公开 props 与事件不变。
- 655ac38: Calendar 的区间模式新增 hover 预览状态，连续轨道使用轻量行边界与完整起止圆帽，中间日期不再叠加普通悬停圆底。

  DatePicker 的区间模式新增 `range-separator` 部件及三适配器组件，起止日期输入可使用正式分隔部件组合，不再依赖空白区分。

- 2fca91b: **Rating 星接入按压通道：触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器 context 新增 `pressedValue`
  （正被按住的星，按序号记），事件 `PRESS.START { value }` / `PRESS.END { value }`，守卫沿用 `canInteract`（禁用或只读不进），
  按住途中转入禁用或只读时由机器自行松开；松开不清悬停预览。星是 role=radio 的 span，Space / Enter 在它上面什么都不做
  （评分靠方向键走档），键盘那一路没有按压面。三端公开 props 与事件不变。
- 2c2e470: **修复**两处「此刻按不动，但看不出来」。

  **只读态在四件上没有任何视觉。** calendar / checkbox / mention / radio-group 的连接层一直在发只读标记，皮肤一条都没消费：日格、方框、整行文字与单选条目仍是手型，只读这件事只剩读屏听得出来，看得见的人一路点下去毫无回应。四件各补一条 `cursor: default`——颜色与不透明度都不动，只读不是禁用，值改不动但内容照样要读得清、选得中。四条都排掉了禁用项：新规则的权重高过各自的禁用规则，不排就会把禁止号覆盖回默认光标。calendar 只收日视图那一档，粗粒度视图（月格、年格）点一格是往下钻一层，只读也照做，那些格子仍是按得动的按钮。mention 的候选被搬到浮层落点，根上的标记够不着，定位层因此也带上只读标记（`data-readonly`）。

  **ellipsis 把装得下的短文本也渲成按钮。** 开了 `expandable` 就无条件给 `role="button"` 加 `tabindex="0"` 加手型，可这段文字压根没被裁——按下去什么都不变。读屏念出一颗按不动的按钮，键盘用户 Tab 进去白停一站。改成量出被裁了才给这几件；铺开态无条件算数，那一档量测本就跳过，只按量测结果判会把收回去的入口一并撤掉。皮肤的手型同步收窄，`data-overflowing` 至此有人消费。

- 140cf60: **Reasoning 的 trigger 接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（disclosure trigger 只换面不缩放）。**
  connect 读共用的 tool-call 机器 `context.pressed`，不另建机器；禁用时不进，按住途中转禁用时由机器松开；思考中 trigger 照常可点，按压面同样照有。
  键盘表新增 `reasoning.kbd.press`。三端公开 props 与事件不变。
- fa08fb4: **滚动区补边缘渐隐：新增 `variant` 形态轴与四位到头状态。**

  滚动区此前不暴露「还能往哪边滚」这件事：内容在容器边缘被齐平切断，看不出下面还有没有东西，也没有任何属性给作者自己去画。

  新增 `variant?: 'plain' | 'fade'`，缺省 `plain` 就是现在的样子，逐像素不变。写 `fade` 时视口在两条轴上各按「那一头还滚不滚得动」铺一道渐隐带：还回得去的那一侧把内容淡出，滚到头即收成 0。渐隐由双层 `mask-image` 取交集做出，两条轴互不干扰；自绘滚动条是视口的兄弟节点，不跟着一起淡掉。带宽跟着组件已有的 `size` 走（`sm` / `md` / `lg` 三档），**不另开第二个尺寸类 prop**。

  两条轴各自到没到头同时落成视口上的四位布尔：`data-at-min-vertical` / `data-at-max-vertical` / `data-at-min-horizontal` / `data-at-max-horizontal`。要自己画「还能往下滚」的提示，接这四位即可，不必开 `fade`。判据取滚动量而不是滑块起点——滑块长度有像素下限，贴着末端时那个比例到不了 1。

  从右往左排版时横向那一层的两端对调（渐变没有逻辑方向，只能沿物理方向铺），逻辑侧的取值不动。

  `ScrollAreaAxisState` 随之多出 `atMin` / `atMax` 两项；新增 1 个使用者覆盖槽 `--xh-scroll-area-fade-size`。

- e24a3d3: Scrollbar 新增 `anchor` 属性（`shell` | `layer`，默认 `shell`）：`layer` 时根节点仍挂在定位壳里，
  但按滚动层在壳内的偏移盒（offsetLeft / offsetTop / offsetWidth / offsetHeight）由连接层写成内联几何
  贴在该层的盒子上，根带 `data-anchor="layer"`，皮肤放开壳边的 inset；层与并排兄弟的伸缩、增减都会
  重新测量。多个滚动层并排共用一个壳（级联的列、时间列）时每层各自一套滚动条。三端 `useScrollbars`
  / `ScrollbarsController` 同步接收 `anchor`，Web Components 的 `ScrollbarsController` 另支持
  `scrollables` 多路形态（按当前在场的层逐层建一套、离场即拆），并提供 `dispose()`。
- 6ec0c4b: **Segmented 分段接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressedValue`（按住的段 value），事件 `PRESS.START { value, disabled? }` / `PRESS.END { value }`；
  守卫 `canPress` 在整组禁用、只读或段自身禁用时不进；`endPress` 只松开 value 对应的那一个；按住途中整组转入禁用或
  只读时由机器自行松开。选中与按压互相独立，选中语义照旧由平台把这两个键翻成 click。皮肤的按压选择器已是
  `:is(:active, [data-pressed])`（`--xh-action-scale-pressed: none` 保接缝）；键盘表新增 `segmented.kbd.press`。
  三端公开 props 与事件不变。
- 8efcd86: Select 现在以 Headless Presence 租约管理真实退出：逻辑关闭会立即令 content `inert` 并退出可访问树，Layer、DismissableLayer 与焦点域保留到 content 的全部有限 CSS 退场完成。退场期间不再接受重复消解；重开撤销旧视觉租约、复用 Layer 并重新激活焦点域，卸载立即清理。
- ea9fc5b: **Select 条目与清空按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压
  面。** 机器 context 新增 `pressedPart`（`item` / `clear-trigger`）与 `pressedValue`（条目 value，清空按钮记 null），
  根级事件 `PRESS.START { part, value?, disabled? }` / `PRESS.END { part, value? }` 两个状态都认；守卫 `canPress` 在
  禁用或只读时两者都不进，条目自身禁用（部件声明或 collection）时不进，清空按钮没有值可清时不进；`endPress` 只松开
  part + value 对应的那一个，open 态 exit 时条目随浮层收起一并松开，按住途中转入禁用 / 只读或值被清空时由机器自行
  松开。item 与 clear-trigger 的 getter 投影 `data-pressed`，Collection Item（overlay 语境）与 Action Control
  （field-inset 档）家族配方的按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增 `select.kbd.press`。三端公开
  props 与事件不变。
- fa08fb4: **选择与开关族补七项能力，全部是加法：不渲染新部件、不写新 prop 的既有用法逐值不变。**

  **`select` / `cascader` / `transfer` 补 `group` 与 `group-label` 两个部件。** 段落壳是 `role=group`（列表框允许拥有的两种子节点之一），段标题经 `aria-labelledby` 挂上来；条目照旧归到同一份集合，方向键与连打检索跨段贯通。三家的段标题与条目同一个 `padding-inline`，标题与条目文字因此在一条竖线上。`transfer` 的分组两侧各挂一份，身份连 `side` 一起算，两边的标题 id 不会撞；组内条目搬空或被搜索筛净时整段连标题一起收起。Vue 侧新增 `XhSelectGroup` / `XhSelectGroupLabel`、`XhCascaderGroup` / `XhCascaderGroupLabel`、`XhTransferGroup` / `XhTransferGroupLabel`，Web Components 侧各新增两个 `csspart`（段落壳自报 `value`）。新增类型 `SelectGroupProps` / `CascaderGroupProps` / `TransferGroupProps`。

  **`cascader` / `tree-select` 补 `footer` 部件**，与 `select` 的那条同一件事：浮层底部的操作区，写在 `content` 里，不进列表框与树的拥有关系，方向键与连打检索都走不到。`cascader` 的底栏横跨全部列——底栏在场时浮层壳才允许换行，没写它的浮层列多到放不下时仍是整体横向滚动。Vue 侧新增 `XhCascaderFooter` / `XhTreeSelectFooter`。新增覆盖槽 `--xh-cascader-footer-gap` / `-py` / `-px` / `-border` / `-font-size` 与同名的 `--xh-tree-select-footer-*` 五支。

  **`select` / `listbox` / `tree-select` / `transfer` 补 `empty` 部件。** 它一律待在列表框（或 `role=tree`）之外：`select` 与 `tree-select` 放 `content` 里当 `list` / `tree` 的兄弟，`listbox` 放 `root` 里当 `content` 的兄弟，`transfer` 放面板里当 `list` 的兄弟。露不露面的判据分两档：`transfer` 按本侧此刻可见的条目数由连接层收放；另外三家给了 `collection` 才由连接层按条数判定，条目手写时库数不出有几条，那一档不写 `hidden`，收放归作者。Vue 侧新增 `XhSelectEmpty` / `XhListboxEmpty` / `XhTreeSelectEmpty` / `XhTransferEmpty`。新增覆盖槽为四家各三支 `--xh-<组件>-empty-py` / `-px` / `-fg`（另有 `-font-size`）。

  **`slider` 补 `value-text` 部件**：挂在拇指里的值气泡，跟着拇指走位，默认只在推动那一刻露面（多拇指时只有手真正推着的那一个冒出来）。它是 `aria-hidden` 的，读屏仍走拇指自己的 `aria-valuetext`。新增 api `valueText(index)`：给了 `getValueText` 就是它的产出，否则是值本身；Web Components 侧留空的气泡由元素代填。新增覆盖槽 `--xh-slider-value-text-offset` / `-py` / `-px` / `-radius` / `-bg` / `-fg` / `-font-size`。

  **`rating` 补 `value-text` 部件**：写在 `root` 里、`control` 的兄弟，显示当前该点亮到的那个数（指针预览期间跟着预览值走），数字等宽因此不会带着星星左右挪。它在场时根改成两列栅格，星星带与分值并排、标题仍独占一整行；没写这个部件的评分不命中那条规则，还是原来的竖排。新增 api 只读字段 `valueText`。新增覆盖槽 `--xh-rating-value-text-fg` / `-font-size`。

  **`listbox` 与 `transfer` 补 `tone` / `size` / `invalid` / `readOnly` 四条轴，`checkbox-group` 补 `tone` / `size` 两条。** 尺寸只换根上的几个私有槽（条目内边距、间距、字号，以及 `transfer` / `checkbox-group` 的勾选方框直径），中档逐值等于此前写死的那一份；语气把勾选标记与勾中填色接到语气层派生好的档上，不写 `data-tone` 时退回品牌色。`listbox` / `transfer` 的只读改不动选中值但照常浏览与聚焦（`transfer` 连搬运一起封住、搜索照旧可用），校验失败在 `listbox` 落到列表框描边、在 `transfer` 落到两侧面板描边，两者同时发 `aria-readonly` 与 `aria-invalid`。两件随之登记进 `check-field-wiring` 的分组名单：它们的根有分组角色、焦点在各条目上，不是单一可聚焦控件。

- 1ed8f67: 颜色换算纯函数从 `color-picker` 迁到共享的 `shared/color`，并改用 `color*` 前缀，供即将到来的颜色色块 / 颜色滑块 / 颜色字段 / 色块选择器与取色器共用：`colorParse`、`colorToString`、`colorCss`、`colorHueCss`、`colorSameColor`、`colorSameRgba`、`colorHexToRgba`、`colorRgbaToHex`、`colorRgbaToHsva`、`colorHsvaToRgba`、`colorRgbaToHsla`、`colorHslaToRgba`、`colorNormalizeRgba`、`colorNormalizeHsva`、`colorResolveFormat`、`colorResolveHsva`、`colorToRgba`、`COLOR_FALLBACK`，类型 `ColorFormat`、`ColorRgba`、`ColorHsva`、`ColorHsla`、`ColorAnchor`、`ColorChannelRange`。原 `colorPicker*` / `ColorPicker*` 同名导出不再保留（它们属于版本政策里不受约束的内部算子与伴生类型）。

  通道模型扩到七路：新增 `ColorChannel`（`hue` / `saturation` / `brightness` / `alpha` / `red` / `green` / `blue`）、`COLOR_CHANNELS`、`colorToChannel`、`colorChannelRange`、`colorChannelValue`、`colorWithChannel`；取色器自己那两路（`ColorPickerChannel`）与数值框那几路（`ColorPickerInputChannel`）留在 `color-picker` 里。

- f7cd99b: **SideNav 接入 Collection Item 配方：当前项改品牌淡底 + 2px 指示条，展开路径改中性面，行补按下面。**

  - 链接与分支按钮投影 `data-xh-collection-item` / `-size` / `-context='page'`，文字落 `text` 槽、箭头落 `suffix` 槽；分支按钮在原生 `disabled` 之外同报 `aria-disabled`。
  - 当前项由「品牌淡底 + 品牌深字」改为 `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle` 前景 + 起始侧 2px `--xh-fg-brand` 指示条，字重保持 medium；current + hover 20%、+ pressed 28%。通往当前项的展开分支由「品牌字色」改为与悬停同档的中性面（`--xh-bg-subtle`），字色与字重不变。悬停 100、按下 200 只换面（此前按下零反馈，也没有过渡）。公开槽名不变，`--xh-side-nav-row-fg-active` / `--xh-side-nav-row-fg-in-path` 缺省值随之改变；新增 `--xh-side-nav-row-bg-pressed` / `--xh-side-nav-row-bg-in-path` / `--xh-side-nav-row-fg` / `--xh-side-nav-link-font-size` / `--xh-side-nav-indicator-color`。选中行与在途行不再随 `tone` 换色。
  - 折叠态弹出面板的滚动面补 `overscroll-behavior: contain`（锚定浮层里的滚动面）。
  - 根与定位层上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档。

- 690200f: **SideNav 链接行与分支行接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressedPart`（`link` / `branch-trigger`）与 `pressedValue`（入口 value），根级事件
  `PRESS.START { part, value, disabled? }` / `PRESS.END { part, value }` 平铺与弹出两个状态都认；守卫 `canPress` 在整个侧栏
  禁用时不进，入口自身禁用时不进；`endPress` 只松开 part + value 对应的那一个，弹出面板收起（exit）时一并松开，按住途中
  侧栏转入禁用时由机器自行松开。导航当前（`aria-current`）与按压互相独立；激活与展开语义照旧由同一次按键承担。
  Collection Item（page 语境）家族配方的按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增 `side-nav.kbd.press`。
  三端公开 props 与事件不变。
- 2fdf721: **SignaturePad 画布改按字段外壳规则取值，清空按钮接入 Action Control text 档与按压通道。**
  连接层的 clear-trigger 新增稳定属性 `data-xh-action-control` / `data-xh-action-profile="text"` /
  `data-xh-action-display="always"` / `data-xh-action-size="sm"` / `data-xh-action-variant="outline"`；
  机器新增按压通道，Space / Enter 与触屏按住期间 clear-trigger 投影 `data-pressed`（禁用或只读不进入，
  按住途中转禁用 / 只读由机器收面），键盘表新增 `signature-pad.kbd.press`。

  视觉默认变化：画布 `control` 的圆角由 `--xh-shape-surface` 8px 改为字段身份的 `--xh-shape-control` 4px，
  静息底由 `--xh-bg-surface` 改为字段用的 `--xh-bg-canvas`（亮色同为 neutral-0，暗色 900 → 950），
  禁用面由只换 `--xh-bg-muted` 底改为 `--xh-border-default` 描边 + `--xh-bg-subtle` 底 + `not-allowed` 手型，
  只读新增 `--xh-bg-subtle` 底（描边不动）；新增公开槽 `--xh-signature-pad-bg-readonly` /
  `--xh-signature-pad-border-disabled`。标签由 `--xh-fg-muted` 改为字段标签档 `--xh-fg-default`，禁用标签
  `--xh-fg-subtle`（新增 `--xh-signature-pad-label-fg-disabled`）；根的 gap 由 `--xh-stack-gap-md` 16px 改为
  `--xh-space-2` 8px（画布到清空按钮与状态句），标签到画布收成 `--xh-space-1` 4px（新增
  `--xh-signature-pad-label-gap`）。状态句改说明角色：字号 `--xh-text-secondary-size` 13px、行高
  `--xh-leading-normal`。

  清空按钮：皮肤删除自写的盒型、高度、内距、描边、底、前景、字号、手型、过渡、hover 抬影
  （`--xh-elevation-raised`）、active 与 `:disabled` 面，改由家族配方按 outline 列给出——白底承载阶梯悬停
  `--xh-bg-subtle`（100）→ 按下 `--xh-bg-subtle-hover`（200），此前是 200 → 300 并悬停抬影；各态无影。
  公开槽 `--xh-signature-pad-clear-bg / -bg-hover / -bg-active / -bg-disabled / -fg / -border / -border-hover / -h / -px / -gap / -radius / -shadow-hover` 改为桥接到配方之前（`-shadow-hover` 缺省 none），新增
  `--xh-signature-pad-clear-font-size` / `-clear-icon-size` / `-clear-fg-empty`。皮肤体积基线随桥接槽一并重落。

- 3be9407: Sortable 把手接入 Action Control 家族并按设计真源归位拖起海拔：`item-drag-trigger` 投影 `data-xh-action-control` / `profile=icon` / `variant=ghost` / `display=always` / `size=xs`（24px 正方盒，与此前尺寸相同），盒、悬停 / 按下与 0.97 按压、粗指针热区、焦点环、禁用面由家族配方给，悬停由 `--xh-bg-subtle-hover` 改白底承载的 `--xh-bg-subtle`（100），新增按下面 `--xh-sortable-drag-bg-active`（缺省 `--xh-bg-subtle-hover`，200）与 `--xh-sortable-drag-icon-size`；既有 `--xh-sortable-drag-*` 覆盖槽保留，手型仍为 grab / grabbing；拖起的条目 `--xh-sortable-item-shadow-dragging` 缺省由 `--xh-elevation-raised` 改 `--xh-elevation-lifted`。 皮肤体积基线 3666 → 4255 字节：涨在把手映射到 Action Control 桥接槽的一组声明与拖动中的手型槽。
- 297fb1e: **Sortable 拖动把手接入按压通道：触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器 context 新增 `pressedId`
  （按项 id 记住正被按住的把手），事件 `PRESS.START` / `PRESS.END`；整体禁用或该项禁用时不进。把手的 pointerdown 同时是拖动起点：
  触屏那一下先进按压面、拖动会话同时起步，走够激活距离升级成拖动时由机器撤下，拖动中的回执只剩 `data-dragging`；键盘的
  Space / Enter 在 keydown 即拾起转拖动、按压面随即撤下。按住途中整体转禁用或该项离开 `ids` 时同样松开。键盘表新增
  `sortable.kbd.press`。三端公开 props 与事件不变。
- 295d6e0: **Steps 触发器接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（行与圆点一起
  换面）。** 机器 context 新增 `pressedStep`（按住的那一步的下标），事件 `PRESS.START { step, disabled? }` /
  `PRESS.END { step }`；守卫 `canPress` 在整组禁用、作者自报禁用或 linear 未解锁时不进；`endPress` 只松开 step 对应的那
  一个；按住途中整组转入禁用时由机器自行松开。切步与按压互相独立，Enter / Space 在 keydown 那一刻照旧切步。皮肤按压规则
  已是 `:is(:active, [data-pressed])`（换面落在行与 `indicator`）；键盘表新增 `steps.kbd.press`。三端公开 props 与事件不变。
- 498ce78: **Switch 轨道接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`，根级事件 `PRESS.START` / `PRESS.END`；守卫 `canPress` 在禁用、提交中或只读时不进；按住
  途中转入禁用、提交中或只读时由机器自行松开。轨道是原生按钮，Space 与 Enter 都是激活键，两键都进按压面；按压与开关态
  互相独立，按住途中开关态翻转不会丢掉按压面。皮肤按压规则已是 `:is(:active, [data-pressed])`；键盘表新增
  `switch.kbd.press`。三端公开 props 与事件不变。
- 42f7f15: **Table 表体行接入 Collection Item 配方，选中行改品牌淡底；把手按下换底，排序把手与取页钮补按压面。**

  - 表体行投影 `data-xh-collection-item` / `-size` / `-context='page'`（表头 / 脚注行不投影）；行盒几何逐项盖回：flex、零内衬、零圆角、默认光标，吸附列照旧 inherit 行底。悬停 100、按下 200 只换面（此前按下零反馈）；选中行由中性 `--xh-bg-subtle-active` 改为 `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle` 前景，selected + hover 20%、+ pressed 28%；选中行的焦点环回默认环色。斑马纹改写家族的 rest 槽，悬停 / 选中 / 落点仍按原先先后盖过它。公开槽名不变，新增 `--xh-table-row-bg-pressed` / `--xh-table-row-fg-selected` / `--xh-table-row-cursor`。
  - 四颗把手按下在 0.97 缩放之外同时换底：空框与展开箭头落 200 档（`--xh-table-trigger-bg-pressed`），已勾选的品牌实心框落 `--xh-bg-brand-active`（`--xh-table-trigger-bg-checked-pressed`）；勾选方框圆角改 `--xh-shape-inset` 档（与 control 同值，身份归位）。
  - 排序把手补悬停 / 按下面：坐在表头淡底上，hover 200 → pressed 300 只换面（`--xh-table-sort-bg-hover` / `-pressed`）。
  - 取页钮接 Action Control `row` 档 ghost 形态：铺满一行只换面不缩放（此前缩放且不换底）。
  - 拖行「放进这一行里」的落点面由品牌淡底改为 `--xh-bg-subtle-hover`：品牌淡底专属选中。
  - 根上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档。

- 2c5c5ac: **`table` 补出列设置区与工具条两块，`page-header` 补出形态轴与面包屑 / 头像两个位。**

  排序（`sort` / `sortPriority`）、列宽（`resizable` / `setColumnWidth`）、显隐与列序（`COLUMN_PREF.PATCH`）这三样表格内部一直都有，缺的只是把它们摆出来的那两个部件——于是每个用它的应用都自己长一层几百行的设置面板壳。现在两块都在库里：

  - `toolbar` 是搜索、筛选、密度与列设置这些**对整张表下手**的控件的位置。它是 root 的兄弟不是子节点——root 是 grid 系角色，子节点只能是 row 与 rowgroup，所以 Vue 侧另开一个 `toolbar` 插槽（不写就一个节点都不渲），Web Components 侧照旧由作者写在元素里、摆在 root 之外。它不带 `role`：一条控件带要不要 `role=toolbar` 连同那套方向键 roving 归作者，要就往里放一个 Toolbar。
  - `column-list` + `column-visibility-trigger` 是列设置区与它的显隐把手（`role=checkbox`，勾着＝这一列显示着）。渲什么照新增的 `api.columnSettings` 走：作者定义的那些列按偏好排过序，**藏起来的也在其中**——生效列（`api.columns`）把它们滤掉了，而设置区正是把它们放回来的地方。只剩最后一列显示着时那颗把手转 `aria-disabled`：全藏起来的表是一张没有列的网格，而设置区里的把手都长在列上，用户从那里再也点不出一个把手把列放回来。
  - 冻结档补上写入口：`COLUMN_PREF.PATCH` 收 `sticky`，`api.setColumnSticky(columnId, sticky)` 与显隐、列宽、列序并列。此前 `TableColumnPreference.sticky` 只读得出、改不了，只能整份 `setColumnPreference` 换掉。
  - `columnSettings` 与 `setColumnSticky` 两侧都露：Vue 在两个插槽的载荷里，Web Components 上是 `el.columnSettings` 与 `el.setColumnSticky()`。

  `page-header` 这一侧：

  - 新增 `variant`（`plain` / `surface` / `raised`）。不写即不发 `data-variant`，与写 `plain` 长一个样，既有页头逐值不变；`surface` 加底色、圆角与左右内衬，`raised` 再加一层抬起投影。`bordered` 在有面的两档改画整圈描边——一块切了圆角的面底下横一条直线，两头会露在圆角外面。
  - 新增 `breadcrumb`（整行排在标题之上）与 `media`（头像 / 图标位，排在返回位与标题之间）两个部件，都可缺省。此前面包屑只能塞进 `footer`，而那是标题**下方**的位置。
  - `XhPageHeaderTitle` 收 `as`（默认仍是 `div`）：这一块在页面大纲里确实是一级标题时写 `as="h1"`，组件自己照旧不往文档大纲里插标题。

- 101f8cb: **Table 七个可按部件接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  行（`row`）、全选把手、行选把手、展开把手、列显隐把手、排序把手与取下一页按钮共用一个机器，context 新增
  `pressed`（`TablePressedKey`：`select-all` / `load-more` / `row:<id>` / `row-select:<id>` / `expand:<id>` /
  `column-visibility:<id>` / `sort:<id>`），根级事件 `PRESS.START { key, disabled? }` / `PRESS.END { key }` 四个状态
  都认；守卫 `canPress` 在加载中不进，部件自身禁用（行禁用、不可展开、列不可排序、选择关停、只剩最后一列）时不进；
  `endPress` 只松开键对应的那一个，按住途中转入加载时由机器自行松开。行的按压只认落在行自己（含普通格子）上的
  事件，行里两颗把手与作者放进格子的控件各有自己的按压面。Space / Enter 的选中、排序与展开语义照旧。Action
  Control（icon / row 档）与 Collection Item（page 语境）家族配方的按压选择器已是 `:is(:active, [data-pressed])`；
  键盘表新增 `table.kbd.press`。三端公开 props 与事件不变。
- 5ae85a9: Table 的排序把手改为列头里独立的定尺图标钮，不再撑满整个列头、也不再包着列名：列名装进 `column-header` 里新增的 `column-label` 部件，`sort-trigger` 写在列名之后，被推到列头行尾侧与列宽把手并排（两颗并排时只有排序钮吃 `auto` 外边距，列宽把手紧贴其后）；点列头文字不再排序，点钮才排序。

  Headless 新增 `column-label` 部件（anatomy 登记、`getColumnLabelProps()` 只投部件属性、无状态）：列名装进它而不是裸写在 `column-header` 里。列头是 flex 行，裸文本是匿名 flex item、min-inline-size 为 auto 缩不下去，窄列配长列名时定尺的把手（排序 / 列宽 / 列拖拽）连同 auto 外边距一起被挤出列头盒、被 overflow: hidden 裁掉，排序只剩 Tab 可达；皮肤给不了匿名项 min-inline-size: 0 / text-overflow，只有真实节点接得住。同时新增 `TableTranslations.sort(columnLabel)`（默认 `Sort by <列名>`），写成排序钮的 `aria-label`——钮里只剩一枚箭头，名字得自己说清是给哪一列排序的。`role=button`、Tab 位、Enter / Space、按住 Shift 追加排序链、`aria-disabled`、`data-sort` / `data-sort-index` 都不变；`data-xh-action-profile` 由 `row` 改为 `icon`，与展开箭头同款。

  皮肤侧的破坏性变化：排序钮接进五颗把手共用的 16px 方盒（`--xh-table-trigger-size`，comfortable 16 / compact 14），静息透明、悬停 / 按下按表头淡底阶梯换面（200 → 300）并 0.97 缩放；方向箭头从 `::after` 改画在 `:empty::before` 上（作者塞进钮里的图标整个顶掉兜底），尺寸经钮自己改接的 `--xh-icon-size`（公开槽 `--xh-table-sort-size`，缺省与方盒同边长）量；多列排序的序号角标改画在 `::after`，压在钮的行尾上角（rtl 自动换边）；`--xh-table-sort-gap` 槽随撑满列头那套写法一起退役。**列名应放进 `column-label`**（`[data-scope='table'][data-part='column-label']`：`flex: 1`、`min-inline-size: 0`、省略号，列头里唯一可收窄的一格），排序钮、列宽把手与列拖拽把手写在它旁边作为兄弟；不可排序、不可改宽的列也用它。粗指针下多列排序的序号角标补了 `inset-inline-start: auto`，不再被家族热区的行首起点过约束成方盒的一半（两位数序号此前会被截断）。作者自己给 `sort-trigger::after` 写过覆盖、或依赖把列名塞进 `XhTableSortTrigger` / `<span data-xh-part="sort-trigger">` 的标记要按新写法改：列名装进 `XhTableColumnLabel` / `<span data-xh-part="column-label">`、把手在后。

  三端各新增列名部件：Vue `XhTableColumnLabel`、React `XhTableColumnLabel`、Web Components `data-xh-part="column-label"`（CEM 已登记）；文档站全部表格示例与 03-data-page 的列头改为列名装进部件、把手在旁。

- bf75f85: Tabs 缺省 line 档的页签接入 Collection Item 家族的 `nav` 语境：`getTriggerProps` 在 `variant === 'line'` 时投影 `data-xh-collection-item` / `data-xh-collection-size` / `data-xh-collection-context='nav'`，并对所有变体的选中页签新增 `data-current`（`aria-selected` 与 activation 族 `data-state` 保留）。皮肤把 `--xh-tabs-trigger-*` 公开槽映射到家族桥接槽，悬停与按下由「只换前景」改为白底承载阶梯换面（hover `--xh-bg-subtle` + `--xh-fg-default` → pressed `--xh-bg-subtle-hover`，只换面不缩放），未选中页签字重由 label 500 改为 regular 400，当前页保持透明面 + `--xh-fg-brand-strong` + medium 并叠加 hover / pressed 面；card / segment 档不归族，面与字色规则收进各自形态作用域，取值不变。
- a145f51: **Tabs 页签接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressedValue`（按住的 trigger value），事件 `PRESS.START { value, disabled? }` /
  `PRESS.END { value }`；守卫 `canPress` 在条目禁用时不进（Tabs 没有整组禁用，条目自身的禁用由 connect 判定后随事件
  带入）；`endPress` 只松开 value 对应的那一个。选中（`aria-selected` / `data-current`）与按压互相独立，确认语义照旧由
  同一次按键承担；同一个 pointerdown 先过按压跟踪器再判拖动起手（触屏归按压、鼠标归拖动）。line 档的 Collection Item
  nav 语境与 card / segment 皮肤的按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增 `tabs.kbd.press`。
  三端公开 props 与事件不变。
- ee85e3b: Tabs 的 `indicator` 部件在 `segment` 变体下成为滑动的白色抬起面：与 Segmented 的滑块同一套（`--xh-bg-surface-raised` 底 + `--xh-border-default` 描边 + `--xh-elevation-raised` 影），切换时整块沿标签带滑到当前标签下；标签带里放了它，选中标签自己透空，没放则面仍长在选中标签身上。连接层改为把选中标签的四个几何量写成私有槽 `--xh-_tabs-indicator-x / -y / -w / -h`（此前只写主轴的内联样式）并在部件上投影 `data-variant`，量的是标签带内衬盒的坐标（扣掉标签带自身的描边）。
- 32142f9: Tabs 的标签带放不下时不再折行：标签整体沿主轴位移露出被裁掉的那截。新增 `prev-trigger` / `next-trigger` 两个可选部件（Vue / React 为 `XhTabsPrevTrigger` / `XhTabsNextTrigger`，Web Components 为 `data-xh-part="prev-trigger|next-trigger"`），放在 `list` 里作两端翻页钮：接 Action Control icon 档 ghost 面，对读屏隐藏、不占 Tab 位，放得下时 `hidden`，挪到头那一侧禁用并收起；不写内容时皮肤画 chevron，盖底缺省取 surface（`segment` 轨道取 subtle），使用者槽 `--xh-tabs-scroll-trigger-bg` / `-fg`、`--xh-tabs-scroll-icon-size`。标签带上横向滚轮（触控板两指横划、Shift + 滚轮）按量位移并拦住页面滚动，竖滚轮放行；触屏手指按在标签带上沿主轴拖即跟手平移（走够激活距离才算平移，拖着时撤掉指下标签的按压面，抬手后紧跟的那次 click 不算点选；放不下时 `list` 写 `touch-action: pan-y pinch-zoom` 让出交叉轴，竖排为 `pan-x`），与换位拖动共用同一个指针会话；选中或聚焦的标签被裁在外面时自动挪进视野；位移在机器里按 continuous 档补间，减弱动效下一步到位。`api.overflow` 报两端各还有没有被裁掉的标签，放得下时为 `null`；新增事件 `SCROLL.PREV` / `SCROLL.NEXT` / `SCROLL.BY`。皮肤侧 `list` 改为 `flex-wrap: nowrap` + `overflow: clip visible`（只裁主轴，不是滚动容器：焦点环、粗指针外扩与 segment 抬起面的影都不被裁），`root` 加 `min-inline-size: 0` 让它在一行弹性 / 网格容器里也缩得下；指示条的几何改按排布几何（`offset*`）量，与位移无关。一致性夹具的标签带两端补上两只翻页钮，钉三端把它们建成同一种节点。tabs.css 涨约 3.7KB，全是翻页钮与位移规则。
- a316462: Tag 新增第四种公开 `ghost` variant，与既有 solid、subtle、outline 组成完整形态轴。默认与 subtle 改用 M1 soft material 的背景、边界、文字和轻阴影；outline 与 ghost 明确清除表面阴影，ghost 保持透明并可读取 tone 前景色。

  关闭钮维持 16px 视觉盒，同时用透明伪元素把实际指针命中扩到 24px，不改变标签行高。共同连接层现在通过 `setOpen(false)` 关闭，静态受控标签已经关闭时不会重复发同值 open-change 意图。

  皮肤按去注释、压空白的统一标准从 5581 增至 6314 字节（+733），增量对应 ghost 形态、M1 材质与关闭命中层；只重登记 Tag 基线，逐组件 10% 容差保持不变。

- 86ce3e7: TagGroup 按页内持久集合归位选中语义：新增 `item-indicator` 部件（Headless `getItemIndicatorProps`，Vue / React `XhTagGroupItemIndicator`，Web Components `data-xh-part="item-indicator"`）作为文字前的选中标记，选中时展示、未选中以 `hidden` 收起，内容留空时由皮肤绘制对号；按 `collection` 铺开的默认结构已包含它，手写部件时需自行加入。皮肤侧选中的标签改为品牌淡底 + 配对前景（`--xh-tag-group-item-bg-selected` / `-selected-hover` / `-selected-pressed` 新增，`--xh-tag-group-item-border-selected` 缺省改透明、`--xh-tag-group-item-fg-selected` 缺省改 `--xh-fg-on-brand-subtle`），实心档保留 currentColor 选中环；悬停改白底承载的 100 档，按下在缩放之外同时换底（`--xh-tag-group-item-bg-pressed`，实心档 `--xh-tag-group-item-bg-pressed-solid`）。皮肤体积增长来自选中三态、按下面、前导对号与高对比补救块。
- 61f60de: **TagGroup 标签本体与移除钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressedPart` / `pressedValue`（正被按住的那一枚的哪个部件），事件 `PRESS.START { part, value, disabled? }`
  / `PRESS.END { part, value }`；守卫 `canPress` 在整组禁用、只读，条目禁用、不参与选中的本体、摘不掉的移除钮上不进；按住途中
  整组转入禁用 / 只读、正按着的那一枚被摘掉时由机器自行松开。按压经 `connectStaticTag` 的 `press` 入参交给静态标签，
  `data-pressed` 投影在 tag 的 root 与 close-trigger 上，皮肤按压面已是 `:is(:active, [data-pressed])`。三端公开 props 与事件不变。
- fa08fb4: **新增** `tag-group` 组件（标签组）：Vue 与 Web Components 两侧同时可用。

  它补的是标记族最大的一个缺口：一排可摘标签，此前只能逐枚写 `tag`，而每枚标签的关闭钮
  各占一个 Tab 停靠点——十枚标签就是十个停靠点；`tag` 的文档又明令禁止把标签整块当按钮用，
  却不给替代件。标签组把这一排收成**一个** Tab 停靠点：组内走方向键（roving tabindex），
  摘除走 `Delete` / `Backspace`，每枚标签的 `item-delete-trigger` 一律 `tabindex="-1"`。

  承诺的行为：

  - **焦点有去处**。摘掉一枚之后焦点交给前一枚——摘完之后它在文档里的位置原样不动、节点必然还在；
    前面没有就交给后一枚，一枚不剩就交给列表容器（它恒在，且此刻会重新认领 Tab 停靠点）。
    鼠标点摘除钮同样按这条走，焦点不会掉回页面开头。
  - **条目的去留归宿主**。`item-delete` 只报「用户要摘这一枚」，组件顺手把它从选中集合里去掉，
    节点由宿主改自己的数据摘掉——撤销、二次确认、服务端失败回滚都只有宿主知道。
  - **选中是另一条独立线**。`selectionMode` 取 `none`（默认）/ `single` / `multiple`；
    方向键只搬焦点，落值要按 `Enter` / `Space`，`Ctrl`/`Cmd` + `A` 全选。
    不接选中时不发 `aria-selected`——一排纯标记标签报「未选中」是句假话。

  解剖比单枚 `tag` 多一层 `cell`：摘除钮是可聚焦的按钮，而可聚焦的东西不许待在 `option`
  这类控件角色里（axe 的 `nested-interactive` 会判 serious），`gridcell` 允许，所以
  `list` 发 `role="grid"`、每枚标签发 `role="row"`、标签里那一格发 `role="gridcell"`。
  用 `collection` 时这一层由组件自己铺开，手写部件才需要写它。

  实现细节，不是承诺：这三个角色的具体取值；连打检索的取字处是 `item-text`。

  每一枚标签的观感与 `tag` 同源：形态 · 语气 · 尺寸三轴写在组上，由连接层打到每一枚标签身上。

- 6922cce: **Tag 关闭钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器 context
  新增 `pressed`（`TagPressedPart`：`root` / `close-trigger`，类型进公开面），根级事件 `PRESS.START { part }` / `PRESS.END { part }`；守卫 `canPress` 在禁用、只读时不进，关闭钮还要 `closable`，按住途中转入禁用 / 只读、收回关闭钮或标签收起时由机器
  自行松开。root 同一条通道只在触屏按下时进来，供把标签当条目用的宿主投影。`connectStaticTag` 新增可选的第四个入参 `press`
  （`TagPressPort`）：宿主替静态标签供给按压通道，未提供时两个部件都不接按压，既有调用不受影响。皮肤关闭钮的按压面改为
  `:is(:active, [data-pressed])`；键盘表新增 `tag.kbd.press`。三端公开 props 与事件不变。
- 3ef5a6e: **`tag` 新增 `readOnly`：只锁关闭钮，标签本身不置灰；新导出 `tagVariantForControl`。**

  从前 `tag` 表达「摘不掉」只有两条路：`closable=false` 把关闭钮连同位置一起收起（标签宽度跳变），`disabled` 把整枚标签置灰。宿主整体只读时要的是第三种——叉留在原地但按不动、标签本身照常——`tag` 表达不了，套 `tag` 的宿主只能各自再画一颗钮。

  - **`readOnly`**（Vue / React 同名 prop，Web Components 写 `read-only` 属性）：关闭钮留在原位、带原生 `disabled` 与 `data-disabled`，不打 `hidden`；`root` 不新发任何属性，`data-disabled` 仍只由 `disabled` 决定，皮肤里禁用那一档的置灰不会误伤只读标签。`readOnly` 与 `disabled` 同时在时按禁用那一副画。直接派 click 不收标签、不发 `open-change`，机器路与不建机器的快路同一条规矩。皮肤不改：关闭钮的 `:disabled` 已画成置灰色，光标由公共层给 `not-allowed`。
  - **`tagVariantForControl(variant)`**：控件面到标签形态的映射，`subtle` 的面上摆描边标签、`outline` / `ghost` / 缺省的面上摆淡底标签。此前是 `select` 连接层里的私有函数，套 `tag` 的控件类宿主都要这一份，改从 `tag` 导出。

  判据：headless `tag.spec` 加 5 条（只读的机器路与快路、撤销只读当场解禁、形态映射四个入参）；三侧一致性套件加「readOnly：关闭钮留在原位但禁用，root 不打 data-disabled，直接派 click 也不收标签」；Vue 快路 `tag-static-path.spec` 加 1 条；浏览器态新增 `tag-read-only-skin.spec`（三档形态 × 只读 / 禁用：宽高不跳、只读的底与字与常态逐字相同、禁用退成置灰、只读的叉悬停不换底）。文档站示例新增「只读」一份。

- cb9e315: **TagsInput 清空按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器
  context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级，守卫 `canPress` 与清空按钮的显隐同一口径（禁用、
  只读，或既无标签也无文本时不进）；按住途中标签与文本被清空或转入禁用 / 只读时由机器自行松开。清空按钮的
  pointerdown 仍拦默认聚焦，焦点留在输入框。键盘表新增 `tags-input.kbd.press`。三端公开 props 与事件不变。
- 089ef81: **TextField 清空按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器
  context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级，按压与清空同一道 `canClear` 守卫（未开 clearable、
  禁用、只读或没有值时不进）；按住途中值被清空、关掉 clearable 或转入禁用 / 只读时由机器自行松开。清空按钮的
  pointerdown 仍拦默认聚焦，焦点留在输入框。键盘表新增 `text-field.kbd.press`。三端公开 props 与事件不变。
- 8795555: **补齐十一处缺失的读屏文案位**，都是「屏幕上看得清、读屏里说不明白」那一类。文案只增不减，已有写法一律照旧。

  **新增** `ComboboxTranslations.trigger`（兜底 `Show suggestions`）。展开钮里只有一枚箭头，此前一个 `aria-label` 都不发，读屏念到的是一颗没有名字的按钮——同一个组件里的清空钮早就有名字了。

  **新增** `DatePickerTranslations.hour` / `minute` / `second`。`showTime` 的三列此前直接把内部枚举 `hour` / `minute` / `second` 当 `aria-label` 发出去，作者改不动。现在走文案桶，内建英文与 `time-picker` 那份逐字相同。

  **新增** `ImageViewerTranslations.toolbar`（兜底 `Image tools`）。工具条此前借用对话框那句 `Image preview`，读屏里两块区域同名，走到哪儿分不出来。

  **新增** `MenubarTranslations.root`（兜底 `Menu bar`）与 `menubar` 的 `translations` prop。`role=menubar` 的名字不从内容来，此前整条菜单栏没有名字。

  **新增** `RatingTranslations.item` 与 `rating` 的 `translations` prop。星星那一格里只有符号，亮着与暗着画的还不是同一个，名字此前随高亮在两个符号之间来回变。**不给文案就不发名字**：写死一句会把作者标在星星上的那句盖掉，读屏念到的就不是屏幕上的东西。

  **新增** `TourTranslations.next` / `finish`。末步那颗按钮的语义是「完成」，此前只有一个 `data-last` 供皮肤换样子，没有任何地方能给它一句名字。两句都**不给就不产出 `aria-label`**——这颗按钮通常带可见文字。

  `MessageFeedTranslations.item` 现在**同时收字符串与函数**：给函数拿得到「第几条、共几条、谁说的」，给字符串仍是一句固定名字。它此前写着「模板串由调用方现场代入」，可连接层并不插值，`Message {position} of {size}` 里的占位符会被原样念出来；它也是这个组件唯一没有兜底的一条，现在兜底 `Message 2 of 5, assistant`。已经传字符串的调用方一行都不用改。

  `resizable` 八个把手的兜底名字不再是 `Resize n` / `Resize ne`——内部枚举念给用户听没人懂。改成方位说法（`Resize top edge` / `Resize top right corner`），与 `floating-panel` 那份一致；作者给了 `translations.handle` 仍以作者为准。

  `sortable` 的拖动播报不再念内部 id，退回那一项屏幕上写着的字（与 `table` 的列拖拽、`tabs` 的标签换位同一口径）；项上一个字都取不到时才退回 id。

  `tag` 关闭钮的兜底名字由 `Remove` 改为 `Delete`：摘掉一枚标签这个动作，`select` 与 `tags-input` 念的都是 `Delete`，三处从此用同一个词。

- 8ee8efe: **TimeField 清空按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 机器
  context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级，守卫 `canPress` 与清空按钮的显隐同一口径（可编辑且有值，
  禁用、只读或没有值时不进）；按住途中值被清空或转入禁用 / 只读时由机器自行松开。清空按钮的 pointerdown 仍拦默认聚焦，
  焦点留在段位上。time-picker / time-range-picker 自家的清空按钮由各自的根机器负责，不在此列。键盘表新增
  `time-field.kbd.press`。三端公开 props 与事件不变。
- 134dea9: 时间输入和时间选择器改用轻量分段焦点、弱化分隔符与更清晰的错误态；时间选择器以轻强调面表示选中项，展开空值时将焦点直接落到第一项。
- 2ca7fc2: **TimePicker 触发钮、清空钮、快捷选项与时间格接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副
  按压面。** 机器 context 新增 `pressed`（按 key 记住正被按住的那一个，新增导出类型 `TimePickerPressedKey`），事件 `PRESS.START` /
  `PRESS.END` 挂根级：整体禁用谁都不进；只读时触发钮照常展开、照有回执，清空钮、快捷选项与时间格与它们的写值同一道门不进；越界或
  作者禁用的快捷选项与时间格不进。浮层收起时浮层里按住的部件由机器自行松开（Enter 在 keydown 即写值收起，不再有 keyup）；按住途中
  转入禁用 / 只读或值被清空同样自行松开。键盘表新增 `time-picker.kbd.press`。三端公开 props 与事件不变。
- af55d45: **TimeRangePicker 触发钮、清空钮、快捷选项与时间格接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副
  按压面。** 机器 context 新增 `pressed`（按 key 记住正被按住的那一个（时间格再带起 / 止端下标），新增导出类型 `TimeRangePickerPressedKey`），事件 `PRESS.START` /
  `PRESS.END` 挂根级：整体禁用谁都不进；只读时触发钮照常展开、照有回执，清空钮、快捷选项与时间格与它们的写值同一道门不进；越界或
  作者禁用的快捷选项与时间格不进。浮层收起时浮层里按住的部件由机器自行松开（Enter 在 keydown 即写值收起，不再有 keyup）；按住途中
  转入禁用 / 只读或值被清空同样自行松开。键盘表新增 `time-range-picker.kbd.press`。三端公开 props 与事件不变。
- 0460036: **新增** `time-range-picker` 组件（时间范围选择器）：起止两组可键入的分段时间框、`range-separator`、触发器与浮层里并排的两组时列组合成一个字段；`time-picker` 本身不承接区间，这一路是净新增。

  - 值恒为区间两端 `[start, end]`，按位存放，空缺的一端用空串占位（只填了终点是 `['', end]`），受控回写按同一份下标认领；`api.start` / `api.end` 直接取两端，终点早于起点时 `api.reversed` 为真并把整个字段标为不合法。
  - `name` 与 `endName` 各自决定两份 `hidden-input` 参不参与提交；`segment-group` 带 `data-index`（0 起点、1 终点），方向键换段不跨组，两组各报「开始时间」「结束时间」（`translations.startTime` / `endTime`）。
  - 浮层里是 `column-group` × 2（各带 `column-group-label`），每组按 `granularity` / `hourCycle` / `step` 铺时、分、秒（与上下午）列；`min` / `max` 裁掉两组共同的界外值，另一端一填全再各自收窄一次（终点的下界是起点，起点的上界是终点）；`isTimeUnavailable(value, unit, index)` 多收一个端号，逐格判定；方向键在一组内换列、跨到另一组继续。
  - `presets` 只收区间，值用 `start/end` 写法：`timeRangePickerPresetValue` 拼两端，`timeRangePickerPresetTimes` 拆回，`timeRangePickerPresetFromNow(minutes)` 算「接下来 N 分钟」；不是恰好两端、越界或倒序的快捷项直接置灰。
  - Vue `XhTimeRangePicker*` 与 `useTimeRangePicker`；React 同名组件与 hook；自定义元素 `<xh-time-range-picker>`（`value` / `default-value` 是数组，只走 property；`columnGroups` 只读属性给出两组该铺的列与格）；皮肤 `@xihan-ui/styles/time-range-picker.css`，覆盖槽前缀 `--xh-time-range-picker-*`。

- 6b161da: **Timer 的 control 接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级、四段状态都接；同一颗钮在 running / paused 下语义不同，按住途中起停翻转按压面不丢。按钮没有禁用态，按住一律进。
  键盘表新增 `timer.kbd.press`。三端公开 props 与事件不变。
- 5dfa0f2: **Toast 的关闭按钮与操作按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressed`（`ToastPressedPart`：`'close' | 'action'`，记正被按住的那颗），事件 `PRESS.START` / `PRESS.END`；
  不可关闭时关闭按钮不进，进入退场（点关闭、点操作、到点自动退场）或按住途中转成不可关闭时由机器松开。
  `ToastPressedPart` 类型进入公开面；键盘表新增 `toast.kbd.press`。三端公开 props 与事件不变。
- 0a6b3d2: **ToggleGroup 条目接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressedValue`（按住的条目 value），事件 `PRESS.START { value, disabled? }` / `PRESS.END { value }`；
  守卫 `canPress` 在整组禁用或条目自身禁用时不进；`endPress` 只松开 value 对应的那一个；按住途中整组转入禁用时由机器
  自行松开。开关态（`aria-pressed` / `aria-checked`）与按压互相独立，切换照旧由平台把这两个键翻成 click。Action Control
  家族配方的按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增 `toggle-group.kbd.press`。三端公开 props 与事件不变。
- 9ad1389: **Toggle 接入 Action Control 形态矩阵，按下态前景改淡底前景。** 连接层的 root 新增稳定属性
  `data-xh-action-variant`，由 `variant` × 开关态派生：`solid` 未按下投 `ghost`（透明底，白底承载 hover
  100 → pressed 200）、按下才投 `solid`（品牌实心）；其余三档原样投影；`data-variant` 不传时显式落
  `subtle`（缺省中性淡底，真源 §7.2 第 2 条）。皮肤删除缺省与四档形态自写的未按下面、深色 solid 覆盖，
  颜色由家族矩阵给出，公开槽 `--xh-toggle-bg / -bg-hover / -bg-active / -fg / -border / -bg-disabled / -fg-disabled / -border-disabled` 改为桥接到矩阵之前；按下（on）面按 §7.3 无滑块开关：品牌淡底 12 →
  悬停 20 → 按压 28，前景由 `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`（视觉默认变化），outline 按下
  后描边仍是 `--xh-border-control`；只有 `solid` 按下后的实心面才灌 currentColor 环。family-backlog 删
  selection 段 `toggle:root`，快照重录、CEILING selection 1 → 0；check-family-parity 的按钮形触发器族改比
  基础规则里的 `--xh-action-bg-hover / -pressed` 桥接声明。
  四档按下且禁用仍掺一半中性面保留选中信息（`solid` 取实心面掺 `--xh-bg-subtle`，前景留配对前景），不随
  矩阵 disabled 列退成中性面。
- 1536143: **ToolCall 的 trigger 接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面（disclosure trigger 只换面不缩放）。**
  tool-call 机器 context 新增 `pressed`，事件 `PRESS.START` / `PRESS.END` 挂根级、auto / held 四个叶态都接；禁用时不进，按住途中转禁用时由机器松开；运行中 trigger 照常可点，按压面同样照有。
  键盘表新增 `tool-call.kbd.press`。三端公开 props 与事件不变。
- 252e2d5: **新增** `tool-call` 与 `reasoning` 两个组件：Agent 界面里的「它正在做什么」与「它是怎么想的」，Vue 与 Web Components 两侧同时可用。两者共用同一台机器，但解剖、皮肤与文案各一份——正文形态不同，工具调用的参数与结果是等宽结构块，思考过程是散文。

  **自动开合的锁存靠转移的放置位置，不靠一个布尔位。** 跑起来自动展开、结束自动收起；用户手动开合过一次之后，阶段变化在结构上就够不着任何转移，自动开合永久停用。挂载那一刻已经在跑的调用会**直接展开**——工具块往往是带着「正在跑」被建出来的，等状态「翻真」是等不到的。

  `tool-call` 有五档阶段，比 AI 协议里的工具状态多出 `awaiting-approval` 一档：协议层的审批只改审批状态、不改工具状态，没有这一档的话「在等人批准」会被当成「在跑」。审批闸门是 `approval` 部件，**常驻在开关与详情之间**，不会被折叠藏起来。

  `reasoning` 的「想了多久」由起止两个时刻算出来，**任一缺席即算不出来**——流被中止时兜底收尾不写结束时刻，推理块会只有起点没有终点。名字与时长都排在开关里，「思考过程，用时 12 秒」整句自然构成开关的可访问名，不再另发 `aria-label`。

  两者收起都走 `hidden` + `inert`：退场动画播完之前内容还在渲染，`inert` 把这段窗口挡在读屏与 Tab 序之外。卡片自己都不开活区——一屏若干张各开一个会互相打断；播报文本由 `statusText` 交出去，由宿主写进会话级的那一个播报区。

  另导出两个纯函数：`isToolCallRunning(phase)` 与 `toneOfToolCallPhase(phase)`，后者给徽章之类的纯样式联动用。

- 0d7cd38: **Toolbar 的 item 接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressedValue`，事件 `PRESS.START` / `PRESS.END` 按条目 value 记按住的那一个；整条或条目禁用时不进，按住途中整条转禁用时由机器松开。
  键盘表新增 `toolbar.kbd.press`。三端公开 props 与事件不变。
- 3a3b478: `tour` 以 Headless 的 Presence 租约作为退出生命周期真源：逻辑关闭立即让内容 `inert` 并退出可访问树，Layer、DismissableLayer 与焦点域会等气泡、遮罩和聚光灯的全部有限退场完成后才释放。退场期间不会再次接受 Escape 或层外交互；中途重开会结清旧租约、复用原 Layer 并重新激活焦点域，卸载立即释放资源。

  三端均把真实的 content、backdrop 与 spotlight 接入同一份 Presence。Tour 不新增滚动锁、背景失活、退出完成事件或回调。

- d642ddd: **Tour 气泡改 M4 sheet 三件套，末行三颗按钮与关闭按钮接入 Action Control 与按压通道。** 连接层的
  prev-trigger / next-trigger / skip-trigger 新增稳定属性 `data-xh-action-control` / `data-xh-action-profile="text"` /
  `data-xh-action-display="always"` / `data-xh-action-size="sm"`，variant 分别为 `outline` / `solid` / `ghost`
  （下一步是整条引导的主线动作，显式品牌实心）；close-trigger 新增 `data-xh-action-profile="icon"` /
  `data-xh-action-size="sm"` / `data-xh-action-variant="ghost"`；首步的 prev-trigger 在原生 `disabled` 之外同步投影
  `data-disabled`。Space / Enter 与触屏按住期间该按钮投影 `data-pressed`（记在机器 `context.pressed`，新增事件
  `PRESS.START` / `PRESS.END`，导出类型 `TourPressedPart`，气泡收起时一并松开；首步禁用的上一步不进按压面），
  键盘表新增 `tour.kbd.press`。

  视觉默认变化：content 与 arrow 由 `--xh-border-default` 描边 + `--xh-bg-surface` 底 + `--xh-elevation-sheet` 影，改为
  `--xh-material-elevated-border` / `-bg` / `-shadow` 三件套（`--xh-tour-border / -bg / -shadow / -fg` 缺省随之改为 elevated
  令牌，与 Dialog 同源）。next-trigger 删除自写的品牌实心 + 顶光 + 只缩放的按压，改由配方 solid 列给出（悬停 `--xh-bg-brand-hover`
  → 按下 `--xh-bg-brand-active` 并 0.97 缩放），`--xh-tour-next-shadow` 缺省由顶光改为 `none`；prev-trigger 改由配方 outline
  列给出（静息透明底 + `--xh-border-control` 描边，悬停 `--xh-bg-subtle` 100 → 按下 `--xh-bg-subtle-hover` 200，禁用
  `--xh-border-subtle` + `--xh-fg-disabled`）；skip-trigger 改由配方 ghost 列给出（静息字色由 `--xh-fg-muted` 改为
  `--xh-fg-default`，悬停 100 → 按下 200）；三颗的行内内衬缺省由 `--xh-control-px-md` 改为 sm 档 `--xh-control-px-sm`，字号改
  `--xh-control-font-sm`。close-trigger 删除自写的悬停 200 / 按下 300 与粗指针 `::after`，改由配方 ghost 列给出（悬停 100 →
  按下 200，命中区由家族外扩到 44px）。progress-dot 基础圆角由 `--xh-shape-pill` 改为 `--xh-shape-circle`，当前那颗单独取
  `--xh-shape-pill`（观感不变）。description 字号由 `--xh-text-body-size` 14 改为 `--xh-text-secondary-size` 13、行高改
  `--xh-leading-normal`，并新增 `overscroll-behavior: contain`。root / content 的 `--xh-icon-size` 缺省由 `--xh-glyph-size-text`
  改为 `--xh-glyph-size-md`，四颗按钮内随档取 16px。

  公开槽 `--xh-tour-next-bg / -bg-hover / -fg / -shadow`、`--xh-tour-action-radius`、`--xh-tour-skip-trigger-px`、
  `--xh-tour-close-size / -radius / -fg / -fg-hover / -bg-hover / -bg-active` 改为桥接到配方之前，使用者槽仍优先于形态矩阵。

- 00d9c58: Tour 在每次目标量测时同步目标节点的实际圆角，高亮框会在直角、圆角与胶囊目标之间连续过渡。
- 46a5116: **Transfer 接入 Collection Item 与 Action Control 配方，勾选行改品牌淡底，搬运钮改中性描边，两侧列表接自绘条。**

  - 条目投影 `data-xh-collection-item` / `-size` / `-context='page'`，文字落 `text` 槽、勾选方框是前导标记（`prefix`）；悬停 100、按下 200 只换面（此前按下零反馈），勾中的行铺 `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle` 前景（此前行不染色），selected + hover 20%、+ pressed 28%。新增 `--xh-transfer-item-bg-pressed` / `--xh-transfer-item-bg-selected` / `--xh-transfer-item-fg-selected`。
  - 两颗搬运钮接 Action Control `icon` 档 outline 形态：中性描边、透明底，hover 100 → pressed 200 并 0.97 缩放（此前淡底 + 悬停 raised 抬升 + 200 / 300 阶梯）；`--xh-transfer-trigger-shadow-hover` / `-active` 缺省改 none。
  - 全选把手补悬停 / 按下面（`--xh-transfer-select-all-bg-hover` / `-pressed`），圆角改 `--xh-shape-inset` 档（与 control 同值）。
  - 面板标题字重由 500 改为 `--xh-font-weight-semibold`（Surface 内标题档）；根上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md` 并随 `size` 换档，勾选格里的勾按边长比例取尺。
  - 三端把两侧 `list` 接上自绘滚动条（真源 §6.6 定高小列表）：条子挂在 `root` 上、贴层锚定、紧跟在各自列表后面、两轴都摆、走 6px 缺省档；Vue 的 `XhTransferList` 与 React 的同名组件根节点从此是片段（列表 + 条子），直通属性仍落在列表节点上。

- e416596: 穿梭框增加 name/form 原生表单支持，三端自动为每个目标值装配同名隐藏字段，逗号原值无损提交；支持禁用排除和原生重置恢复声明默认目标与勾选。
- 54c56f6: **Transfer 条目、全选格与两颗搬运按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active`
  同一副按压面。** 四类部件共用一个机器，context 新增 `pressed`（`TransferPressedKey`：`to-target` / `to-source` /
  `item:<side>:<value>` / `select-all:<side>`），根级事件 `PRESS.START { key, disabled? }` / `PRESS.END { key }`；守卫
  `canPress` 在禁用、只读或加载时不进，部件自身不可用（条目禁用或被藏起、全选格无可操作条目、搬运按钮没有勾中的
  条目）时不进；`endPress` 只松开键对应的那一个，按住途中转入禁用 / 只读 / 加载，或按住 Enter 搬完后按钮失去可搬的
  条目（原生 disabled 不再来 keyup）时由机器自行松开。Space 的勾选与搬运语义照旧。Action Control（icon / text 档）
  与 Collection Item（page 语境）家族配方的按压选择器已是 `:is(:active, [data-pressed])`；键盘表新增
  `transfer.kbd.press`。三端公开 props 与事件不变。
- 8ea0ff8: **Tree 接入 Collection Item 配方，页内选中改品牌淡底行面 + 前导标记，行补按下面。**

  - 叶子（`item`）与分支行（`branch-control`）投影 `data-xh-collection-item` / `-size='md'` / `-context='page'`，文字、对号、箭头、勾选把手与拖拽把手各带 `data-xh-collection-slot`；行布局保持 flex（一行可并排多个前导部件与作者内容），间距仍由行的 gap 给。
  - 选中行由「品牌深字 + 中字重」改为 `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle` 前景、字重不变，叶子的对号（或勾选档的前导方框）是唯一标记；selected + hover 20%、+ pressed 28%；悬停 100、按下 200 只换面（此前按下零反馈）。分支行的选中面与禁用守卫按连接层同步的 `data-selected` / `data-disabled` 命中。公开槽名不变，`--xh-tree-row-fg-selected` 缺省改 `--xh-fg-on-brand-subtle`、`--xh-tree-row-selected-font-weight` 缺省改 regular；新增 `--xh-tree-row-bg-pressed` / `--xh-tree-row-bg-selected` / `--xh-tree-item-check-fg`。
  - 拖放「放进节点里」的落点面由品牌淡底改为 `--xh-bg-subtle-hover`：品牌淡底专属选中。
  - 根上 `--xh-icon-size` 缺省由随文字形改为 `--xh-glyph-size-md`；箭头 / 对号盒与叶子占位随家族字形尺，勾选方框里的勾按边长比例取尺。
  - 容器形态由 root 的 `data-variant` 向 `tree` 下发描边与底（删私有槽 `--xh-_tree-border` / `--xh-_tree-bg`），outline 面与 List / Descriptions 同源；外观逐值不变。

- db1dc9a: **Tree 叶子行与分支行接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。**
  机器 context 新增 `pressedPart`（`item` / `branch-control`）与 `pressedValue`（节点 value），事件
  `PRESS.START { part, value, disabled? }` / `PRESS.END { part, value }`；守卫 `canPress` 在整棵树禁用或加载时不进，
  节点自身禁用时不进；`endPress` 只松开 part + value 对应的那一个，按住途中整棵树转入禁用 / 加载时由机器自行松开。
  叶子行自己接键盘与触屏；分支行的焦点落在 branch 上，键盘按压由 branch 代发（只认落在自己身上的按键与失焦，
  子树里冒泡上来的不算），`branch-control` 投影 `data-pressed` 并只接触屏；同一个值按住分支行时叶子不亮。
  Space / Enter 的选中与展开语义照旧由 tree 容器承担，按压只记事实。Collection Item（page 语境）家族配方的按压
  选择器已是 `:is(:active, [data-pressed])`；键盘表新增 `tree.kbd.press`。三端公开 props 与事件不变。
- 261f03d: **TreeSelect 叶子行、分支行与清空按钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active`
  同一副按压面。** 机器 context 新增 `pressedPart`（`item` / `branch-control` / `clear-trigger`）与 `pressedValue`
  （节点 value，清空按钮记 null），根级事件 `PRESS.START { part, value?, disabled? }` / `PRESS.END { part, value? }` 两个
  状态都认；守卫 `canPress` 在禁用、只读或加载时三者都不进，节点自身禁用时不进，清空按钮没有值可清时不进；`endPress`
  只松开 part + value 对应的那一个，open 态 exit 时随浮层收起一并松开，按住途中转入禁用 / 只读 / 加载或值被清空时由
  机器自行松开。叶子行自己接键盘与触屏；分支行的焦点落在 branch 上，键盘按压由 branch 代发（只认落在自己身上的按键与
  失焦，子树里冒泡上来的不算），`branch-control` 投影 `data-pressed` 并只接触屏；同一个值按住分支行时叶子不亮。
  Collection Item（overlay 语境）与 Action Control（field-inset 档）家族配方的按压选择器已是
  `:is(:active, [data-pressed])`；键盘表新增 `tree-select.kbd.press`。三端公开 props 与事件不变。
- fa08fb4: **排版与文字效果族补齐八项能力：富文本排版真源、两条轴、两处语气、行数槽、受控暂停、图标八档直径与旋转翻转。全部是加法，既有写法一行不动。**

  `typography` 多了一个 `prose` 部件——这是库里第一份富文本排版真源。`@xihan-ui/markdown` 与 `markdown-stream` 产出的整段 HTML 套进它就有排版：标题六档字号与 `heading` 部件同源、段与段之间只留一份间距、列表缩进、行内代码与 `text` 的 `code` 形态同源、代码块自己成一片面并横向滚动、引用带起始描边、图片不撑宽容器、表格行线到底。标签选择器一律包在 `:where()` 里，块内嵌 XiHan 组件时那份皮肤仍然赢。两个适配器分别是 `XhTypographyProse` 与 `data-xh-part="prose"`。

  `typography` 同批补 `align`（start / center / end / justify）与 `weight`（regular / medium / semibold / bold）两条轴，落在 `root` 上整块一起换；`weight` 也能只写在一段行内文字上，排在形态之后——与 `variant="strong"` 同写时粗到哪一档由它说了算。

  `highlight` 补 `tone`，落在 `root` 而不是 `mark` 上：一段里的命中片段有好几个，用哪族颜色是整段的属性。`mark` 的字重同批开出 `--xh-highlight-mark-font-weight`。

  `gradient-text` 补 `tone`：两端取该族主色与它压深一档的取值，深浅两态自动跟随；排在 `from` / `to` 之后，作者写了两端颜色即以作者为准。

  `truncate` 的行数开出 `--xh-truncate-lines`，排在连接层写的内联私有槽前面——在外层写一句即可整片改档。

  `marquee` 补受控暂停 `paused` → `data-paused`，排在悬停两条之后：作者说了停就停，指针离开也不会把它带回去走。`speed` 的口径同批在文档里说清——它按 `--xh-marquee-span` 换算成一圈时长，要逐字对上每秒像素数就把这支槽改到内容的真实长度。

  `icon` 的 `size` 从三档放宽到八档 `IconSize`（`text` / `sm` / `md` / `lg` / `xl` / `2xl` / `3xl` / `4xl`，逐档对应 `--xh-glyph-size-*`，`text` 跟着相邻文字的字号走），缺省仍是 `md`；同批补 `rotate`（90 / 180 / 270 三档，其余值不写出）与 `flip`（horizontal / vertical / both），两者是独立属性可以叠加。翻转的 `scale: -1` 登记进 `check-motion-amplitude` 的 `STATIC_GEOMETRY`：翻转是几何不是幅度，减弱动效档压成 1 等于把翻转撤掉。

### Patch Changes

- 0dd39b5: **修复** `calendar-picker` 与 `calendar-range-picker`：指针按在邻月的日子上时，浏览器把焦点落上去那一下不再翻页。

  此前落焦即翻页，网格随之重画，被按的那一格从指针底下挪走：单选日历点邻月的日子只翻页不选中；范围日历收尾时落成的是重画后压在指针下的另一格（点 10 月 1 日再点 11 月 8 日，得到的是 12 月 6 日），反着从上个月的邻月格收尾也一样。现在按下只记聚焦日，翻页留给松开 / click 里的选中那一下，两端都落在被按的那一格上。`FOCUS.SET` 事件新增 `keepVisible`，机器 context 新增 `heldFocus` 记这一拍。

- abcb2c1: 修复日历选择器与日历范围选择器点击邻月日期时，聚焦通知早于视窗翻页导致作者渲染的月份、点击日期与内部状态错位的问题。邻月格在按压期间仅保留临时焦点，确认点击或区间终点后再提交聚焦值并通知重画，正向与反向选择都会落在实际点击的日期。
- 785be0a: **日历的周视图：点或走到某一页的首尾周时视窗不再翻到邻月。**

  周视图一页列的是从当月首日所在周到当月末日所在周，首尾两周常跨到邻月（9 月那一页的第一周从 8 月 31 日起）。此前视窗对齐按「周首日归哪个月」判，点 9 月那一页的首周、或方向键走到它，整窗就翻回 8 月，格子从指针底下挪走。现在按那一页真列出的名单判：那一周只要列在窗内任一页上，视窗就不动。新增 `calendarWeekListedIn(weekStart, monthStart)` 供同一判据复用。

- 17e3d21: **修复** `cascader` 集合为空（首次取数、无数据）时展开的初始焦点。此前焦点域先去落根列，而皮肤在空态下把根列 `display:none` 让位给占位面，浏览器不让它接住 `focus()`，焦点要等焦点域逐帧重试到最后一帧才兜底落到 content 上。现在与连接层「集合为空时由 content 兜底进 Tab 序列」同一口径，初始焦点直接落到 content。
- 0daae33: **`cascader` 的检索档补上键盘规格，并修掉规格照出来的六处缺陷。**

  `searchable` 打开后浮层里多一个检索框，焦点落在它身上时按键归它——浮层壳的 `onKeyDown` 头一句就把落在 `input` 里的事件整个让开。这一档此前在 `cascader.keyboard.ts` 里一行都没有，共享一致性套件的键盘覆盖判据（分母正是这张表）因此从来没核过它：表从 14 行涨到 25 行，覆盖从 14/14 变成 25/25。

  补规格时按「应该怎样」写，写完发现实现对不上的六处，一并修在连接层，机器面没动：

  - **只读时候选选得动。** 列内条目走 `activate()`，头一句就是 `if (!interactive || …) return`；候选走的 `selectSearchResult` 只挡了「整条禁用」，`readOnly` 一路放行——回车或点候选照样改值。现在两条路同一条守卫。
  - **高亮会停在整条禁用的候选上。** 上下键按 `Math.min/Math.max` 夹取下标，不认禁用；`searchIndex` 每次改词重置为 0，首条命中恰好禁用时高亮就落在它身上，`aria-activedescendant` 也指过去，而回车什么都不发生。现在高亮恒落在可选候选上，整批都禁用时没有高亮，且这一下的 `Enter` 不再被吞。
  - **候选列表不回绕。** 列内导航认 `loop`（缺省开），候选列表却是夹取到头就停。同一台机器上两套走法，现在统一认 `loop`。
  - **`Home` / `End` 在候选列表里只移光标。** 候选列表顶着列视图时这两个键该跳首末条可选候选（与 `combobox` 同口径）；检索词为空、列视图还在时仍旧留给光标。
  - **`Tab` 收不起浮层。** 浮层壳让开了检索框里的按键，而检索框自己没接 `Tab`，于是 `cascader.kbd.tab` 承诺的「收起且不归还焦点」在这一档不成立。现在检索框自己发 `CLOSE`。
  - **检索词为空时上下键什么都不做。** 检索框与列之间没有键盘通路：不打字就只能靠 `Tab` 摸进列里。现在检索词为空时上下键把焦点交给列——有锚点条目就落回它，没有则 `ArrowDown` 进当前列首个可用条目、`ArrowUp` 进末个。

  另外把带 `Ctrl` / `Cmd` / `Alt` 的组合从检索框手里放开，与浮层壳同一条家规。

  `searchHighlightIndex` 的语义随之收紧：它恒落在一条可选候选上，没有候选或整批禁用时为 `-1`。读它来自己渲候选高亮的调用方不必再另判禁用。公开面的名字、部件、事件与皮肤槽都没动。

- 1b713d6: 修正 Cascader 搜索结果与列项的选择状态分叉。

  搜索结果现在复用级联聚合后的 `checked` / `indeterminate` 状态，并在级联模式输出对应的 `aria-checked`。`all`、`parent`、`child` 只改变对外值的收敛形式，同一路径在列视图和搜索视图中不再出现相反的选中状态。

  整控件禁用会同步落到搜索结果的 `aria-disabled` / `data-disabled`，并清除虚假高亮；节点自身禁用继续沿整条搜索路径传递。只读仍允许浏览候选，不改变既有只读合同。

- fa08fb4: **修复**复制钮的可访问名。

  `clipboard` 的 `indicator` **不再发 `aria-hidden`**。这个组件的解剖里没有单独的 label 部件，钮上写的字就装在指示器里（库里的示例写的是「复制」/「已复制」），把它藏起来等于把按钮唯一的可及名一起藏掉——浏览器实测判 `button-name` 严重违规，读屏与语音控制都点不动这颗钮。文字回执仍旧由 `status` 那个活区单独播报，两处说的不是同一件事：活区说「复制成功」，钮上的字是它自己的名字。

  **修复** `rating` 禁用态的双重压暗。`value-text` 上那条 `[data-disabled]` 改色规则删掉了：`root` 的禁用规则已经压了一层不透明度，后代再写一次 `fg-disabled` 是叠加，实际渲染比禁用态该有的更淡。禁用时的颜色由 `root` 那一层统一给。

- a880755: CodeView 默认高亮器的异步请求、单例缓存、订阅与失败边界现由 Headless 资源控制器统一管理，三端适配器只注入可选模块 loader 并桥接各自响应式更新。
  显式关闭高亮不会请求默认模块；明确缺少可选 peer 时保持纯文本，已安装模块的加载或初始化异常不再被静默吞掉。
- e63a9fd: ColorSlider 按设计真源归位字段标签、拇指描边与禁用面：标签缺省由 `--xh-fg-muted` 改 `--xh-fg-default`，根的 `--xh-color-slider-gap` 缺省由 `--xh-stack-gap-md` 改贴控件的 `--xh-space-1`，新增 `--xh-color-slider-label-fg-disabled`（缺省 `--xh-fg-subtle`）；拇指是 raised 面，描边缺省由 `--xh-bg-surface` 白边改 `--xh-border-default`（`--xh-color-slider-thumb-border` 覆盖槽不变）；禁用不再整体压暗，改为标签换禁用前景、颜色带与拇指在 control 上压暗一次、拇指收掉抬升（新增 `--xh-color-slider-thumb-shadow-disabled`，缺省 none），禁用的轨道与拇指改 `not-allowed` 手型；组件文档的禁用描述随之更新。
- 66c4abd: Combobox 的无候选与加载相位改为共用 `content` 的唯一浮层表面，不再在空 listbox 下方各画一张独立卡片。
  `empty` 与 `loading` 仍是 listbox 的同级 `role=status`，以同格文字层覆盖 content；候选、状态和 Presence
  因此共享同一套尺寸、边界、圆角、背景、阴影与退场动画。

  content 新增 `--xh-combobox-content-min-h` 覆盖槽，空列表关闭时也保留完整退场高度。只有零候选时才显示
  loading 状态层；已有候选时列表保持可见、可操作，仅由 `aria-busy` 报后台刷新，避免输入框指向或提交不可见旧项。
  自由文本的 Enter 提交逻辑不变。

  自动结构未收到状态文案时不绘制无文字空框；组件不虚构通用空态文案。提供文案后仍使用同一个 content 表面。

  移除已经不再拥有表面的 `--xh-combobox-empty-bg`、`--xh-combobox-empty-border`、
  `--xh-combobox-empty-radius`、`--xh-combobox-empty-shadow`、`--xh-combobox-loading-bg`、
  `--xh-combobox-loading-border`、`--xh-combobox-loading-radius` 与 `--xh-combobox-loading-shadow`。
  不保留可重新画出双层空态卡片的兼容分支。

  皮肤体积（去注释、压空白）：前一提交源码 19073 字节，当前 19182 字节；登记基线 19073 → 19182，只更新本组件，10% 容差保持不变。

- b483c3b: Command 按 WAI-ARIA combobox 的 selection-follows-focus 模式同步活动候选：
  `aria-activedescendant` 当前指向的 option 输出 `aria-selected="true"`，其余 option 显式输出 `false`。

  键盘、指针与过滤导致活动候选变化时两处 ARIA 同步更新；禁用候选不会接管状态，过滤为空或关闭后不留下选中。
  该属性只表示当前活动建议，不新增持久值、`data-state`、对号或选中背景，命令执行事件和关闭行为保持不变。

  规范依据：https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

- ced9f26: Command 的非模态模式不再创建或显示遮罩；全屏 positioner 只负责布局，不截获页面指针，content 自身保持可交互。

  展开期间切换 `modal` 会由无头状态机同步焦点陷阱、Tab 回绕、滚动锁和背景失活。默认模态行为保持不变。

- 02de41e: Command 无可见命令时收起空列表的额外内距，隐藏分组和隐藏条目不会留下空白行；禁用命令仍作为真实候选显示。
  没有作者内容的 Empty / Loading 节点不再占据纯留白。搜索输入、状态文案、底栏及焦点位置保持正常。

  数据集合保持不变，已有 DOM 中明确隐藏的候选退出键盘、指针、执行与 ARIA 高亮；未挂载或虚拟候选不作隐藏推断。
  三端在 List 节点提交和释放时通知私有可见性端口，保持展开替换节点时撤销旧观察并绑定新列表，不扫描整个 Document。

  皮肤体积（去注释、压空白）：前一提交源码 10959 字节，当前 11264 字节；登记基线 10959 → 11264，只更新本组件，10% 容差保持不变。

- 9a7827b: **修复** `date-picker`：展开时没有选中值先落 `defaultFocusedValue` 那一页，再没有才落到今天；此前 `defaultOpen` 与重新展开都会把作者给的起始页覆盖成今天。
- c981f41: **形状令牌按设计真源回正为 4 / 8 / 12px 小圆角阶梯，新增 `--xh-shape-circle`，全部组件按家族身份重新归位圆角。**

  `--xh-shape-control` 由 8px 改为 4px，`--xh-shape-surface` 由 12px 改为 8px，`--xh-shape-overlay` 由 24px 改为 12px；新增 `--xh-shape-circle: 50%` 表示正圆身份。`--xh-shape-inset`（4px）与 `--xh-shape-pill` 不变。

  皮肤按家族身份消费形状令牌：Button、ButtonGroup、Toggle、ToggleGroup、Toolbar 条目、Clipboard 复制钮、DownloadTrigger 从胶囊改为 control 4px；Tabs 分段变体的标签带与 Segmented 轨道改为 surface 8px、标签本体 control 4px；字段外壳（TextField、DateField、DatePicker、DateRangePicker、TimeField、TimePicker、TimeRangePicker、Select、ColorField、NumberField、Field、InputGroup）改为 control 4px；Popover、Menu、ContextMenu、Menubar、HoverCard、Popconfirm、Tour、Dialog、Drawer、Notification、FloatingPanel、Select / Combobox / Cascader / TreeSelect / Mention / DatePicker / DateRangePicker / TimePicker / TimeRangePicker / ColorPicker 的浮层内容、NavigationMenu 内容、Pagination 面板、SideNav 弹出面改为 overlay 12px；Card 改为 surface 8px；日历格子改为 inset 4px；Avatar、AvatarGroup 溢出项、BackTop、FloatButton、Carousel 翻页钮与指示点、Spinner、Steps 指示器、Timeline 指示器、Switch 滑块、Skeleton 圆形、QuestionFlow 圆点、IconWrapper、ImageCropper 把手、Slider / ColorSlider / ColorPicker 拇指、RadioGroup 指示器、Log / MessageFeed 回到底部钮、Dialog 指示器改为 circle。Action Control 家族的 floating profile 同样改为 circle。

  破坏性：依赖旧默认圆角的自定义样式与视觉基线需要更新；`--xh-shape-*` 的值改变会影响所有未显式覆盖组件圆角槽的消费者。定位引擎的箭头端距改为对齐 `--xh-shape-overlay`。

- 7e512dc: Dialog 在 `modal=false` 时不再创建或激活全屏遮罩，定位层不再拦截面板之外的页面指针；展开期间切换 `modal` 会同步更新焦点陷阱、滚动锁、背景失活和遮罩。

  FocusScope 的 `loop` 选项新增 getter 形式，使共享核心能够在不重建焦点域的情况下切换 Tab 边界回绕策略。

- 51f2cbf: **修复**三处「东西在那儿，但用不了」。

  **滚动区的滚动条拖不动。** 滚动区自己那层挂载点同时充当滚动条的根，排布是照独立滚动条那份根规则补齐的，唯独漏了 `pointer-events: auto`。浮层的 positioner 一律不吃指针，条子作为子节点继承下来，于是按不着也拖不动——把滚动区放进弹窗、抽屉或气泡里就会撞上。补上这一行，与独立滚动条那份对齐；收起态那条 `pointer-events: none` 优先级更高，收起时照旧穿透。

  **浮动面板最大化时四角露出底下的页面。** 最大化那一档几何层把面板写成铺满视口，而圆角、描边与投影都还按浮在页面上的那一档画：四个角上露出一圈页面底色，描边缩成贴着视口边缘的多余框线，投影整块落在视口之外。这一档一起撤掉三样。

  **越界的日期只有一小格标红。** 日期输入与日期选择器把「值落在 min/max 之外」只发给出错的那一段，不发给根与外框，而红边长在外框上——用户敲进一个超出范围的日期，除了那一小格没有任何整体反馈。两件的根与外框改成「显式 invalid 或值越界」都算不合法，与同族的时间输入一致；区间选择两端任意一端越界，整份输入都标出来。不新增任何属性或取值：`data-invalid` 本来就在发，只是多了一个触发条件。

- 4640530: Drawer 在 `modal=false` 时不再创建或激活遮罩，定位层继续允许指针穿透到页面；展开期间切换 `modal` 会同步更新焦点陷阱、滚动锁、背景失活和遮罩。
- 651befe: Cascader 空数据/首次加载不再要求 column 或 item，TreeSelect 空树或只有分支时不再要求 item。
  保留触发器、内容区和树容器的必要语义约束，空态可以直接使用正式状态部件，无须添加假选项。
- ce5d75a: 新增 `createEscapeFallback(options)` 与 `EscapeFallbackOptions`，让不登记为 Layer 的覆盖界面使用显式 RuntimeConfig 参与 Document Hub 的 Escape 层级仲裁。每份 LayerRegistry lane 在 capture 阶段冻结 Layer 与 fallback token 快照；当时存在任意 Layer 即消费该 lane 的本次按键，空栈时才在 bubble 阶段复核并调用最近注册且启用的一个 fallback。目标节点取消或阻断原生事件、fallback 注册/启用换代、token ABA 与 Layer 空栈 ABA 都不会提交过期计划。

  Layout 覆盖式侧栏改用该 fallback。相同 LayerRegistry 下同时展开多个侧栏时按最近展开顺序一键收一个；受控侧栏未写回时持续占位，inline 档动态跳过，上层 Layer 即使同步退栈也不会让同一次 Escape 继续关闭侧栏。

- 67a4aeb: **`floating-panel` 的内建默认矩形现在会夹进视口。** 此前 360×240 落在 (24,24)，右缘恒在 384：375 宽的视口上面板连同右侧那三个改尺把手一起落在屏外，指针够不着、方向键也看不见。

  现在挂载时量一次视口，先按「四边各留 24」收尺寸、再把落点推回视口内——375×667 上落成 327×240 在 (24,24)，768 与 1280 两档逐值等于改动前。尺寸不会被收到 `FLOATING_PANEL_MIN_SIZE`（160×120）以下；视口比下限还窄时落点归 0，面板宁可溢出也不塌成一条谁也点不着的窄缝。量不到视口（服务端渲染）时整个夹取跳过。

  写了 `defaultPosition` / `defaultDimensions` 就照写的来，视口不插手：那是明说的落位。没写 `defaultPosition` 时 Enter / Space 送回的落点同样按当前尺寸与视口夹一次——面板被拖出视口后靠这一键收回来，收回去的落点自己不能又在屏外。

  公开面不动：夹取函数只在几何层内部用，`FLOATING_PANEL_DEFAULT_POSITION` / `FLOATING_PANEL_DEFAULT_SIZE` 两个常量仍是 (24,24) 与 360×240。

  作者显式写的 `defaultPosition` / `defaultDimensions` 一律照写的来，那是明说的落位，视口不插手。

  夹取只在挂载时量一次，之后转屏或改窗不重算：面板一旦被用户拖过，位置就归用户，运行期再自动搬会抢走操作。开着面板转屏仍会把它留在屏外，靠 Enter / Space 收回来——这一键的落点也改成按当前尺寸与视口夹一次，收回去的落点自己不能又在屏外。

  取视口这一步走 `floatingPanelViewportFrom(scope)`：`scope.getWin()` 在没有 DOM 的一侧会抛（它的 `getRootNode` 兜底到裸 `document`），而 `context` 与 `connect` 在服务端直出时照样各跑一遍。这一处是被 SSR 一致性套件抓出来的——它先红了 8 条，说明那条判据是活的。

- 147daa4: **焦点域挂载聚焦：宿主提交 DOM 后先补试一次，不再只等下一帧。**

  `createFocusScope` 新增可选的 `flush`（取机器的 flush）。各家「渲染」与「机器效应」的先后不同：Vue / React 先渲染出带 tabindex 的部件再跑效应，建域那一刻同步聚焦即落定；Web Components 行为宿主先把机器 mount 起来才有属性可写，建域时容器还没接线、`initialFocus` 也还是 null，此前只能等 rAF 重试，`defaultOpen` 的浮层在挂载那一拍焦点仍在 body。现在宿主提交之后立刻补试一次，挂载帧里的焦点落点与先渲染后跑效应的框架一致；逐帧 rAF 重试仍作兜底。浮层壳（overlay-shell）与 popover / dialog / drawer / command / image-viewer / tour 的焦点域都交了 flush。

- 8b4d452: 新增公开 `FocusableElement = Element & HTMLOrSVGElement`，并统一 Scope、FocusScope、tabbable 工具与 `focusItem` 的焦点目标类型。`getTabbables` 的返回类型从不准确的 `HTMLElement[]` 修正为 `FocusableElement[]`，可聚焦 SVG/MathML 成为正式合同。

  MessageFeed 的流外焦点候选同步采用 `FocusableElement`，不会再把原生查询可能返回的 SVG 强制断言成 HTMLElement。

- d41017b: Checkbox、Switch、RadioGroup 与 NumberField 现已接入统一的 FormControlContext 状态继承：
  `disabled`、`readOnly`、`invalid`、`required` 按实例、最近 Field、Form、默认值的顺序逐轴解析。
  Vue、React 与 Web Components 共用 Headless resolver；Web Components 同时支持显式 `false` 覆盖继承状态。
- 36b4098: FieldArray、FileUpload、ImageCropper 与 SignaturePad 现已接入统一 FormControlContext 状态继承。
  各组件只消费原有公开状态轴，并按实例、最近 Field、Form、默认值逐轴解析；显式 `false` 可覆盖继承状态。
- 4fe1897: 修复表单正则规则复用带 g/y 标志的 RegExp 时，同一输入交替通过和失败的问题。
  每次校验独立匹配，不读取或修改调用者的 lastIndex；同步首败即停和异步规则顺序保持一致。
- 548ef58: 复用 Headless 内部的数组逐位比较、单值归一与保序去重实现，保持受控值、空值和集合顺序语义不变，同时收回主入口重复运行时代码。
- 8e6070d: 复用浮层连接层的固定坐标、可用空间、锚点宽度与箭头坐标构造器。各组件既有的
  CSS 私有变量名、80/96/160px 下限、0px 坐标与空串撤销语义保持不变，减少整包中
  重复的运行时代码。
- afcb45b: 默认控件高度改为 32 / 36 / 40px，紧凑密度改为 28 / 32 / 36px；控件、表面与大表面的
  圆角基准同步调整为 8 / 12 / 16px。浮层箭头端距跟随新的表面圆角更新为 12px。
- 7640d5c: `hideOutside(getTargets, config, options)` 现在要求 `config` 同时提供 Scope 与 `LayerRegistry`，并只订阅显式传入的注册表。调用方必须从 `config.layerRegistry` 查询 `elementsAbove`；自定义注册表的登记、释放与失败登记补偿现在都会立即重算背景失活状态，不再错误监听 Scope Document 的默认注册表。

  LayerRegistry 新增只读 `ownerDocument`，注册表公共记录在创建后被冻结。`createRuntimeConfig` 与 `hideOutside` 都会拒绝注册表归属和 Scope Document 不一致的配置。Command、Dialog、Drawer 与 ImageViewer 已直接传入各自 RuntimeConfig；双注册表回归测试锁定只响应显式实例的行为，默认注册表、自定义注册表和跨 Document Scope 共用同一份明确合同。

- 21b006a: `trackHoverIntent` 的触发器从误导性的动态 `getTriggerEl` 改为必填 `trigger` 创建快照。跟踪器固定使用该元素所属的 Document 与 Window，严格校验动态 content、计时参数与活动 realm，并在 content 换代、重复安全三角和重复清理时完整释放旧资源。

  Menu 与 SideNav 在各自 effect 的 DOM flush 中解析 trigger；无渲染器或该次提交没有节点时，该 effect 明确保持未绑定。SideNav 后续悬停会话会重新建立状态 effect，Menu 调用方则必须在启动服务前接好锚点引用。

  Vue 与 React 的 `useHoverIntent` 继续接受 nullable trigger getter，并新增各自公开的 `UseHoverIntentOptions`。包装会在 DOM 提交后绑定，随 trigger 与计时参数重建；Vue 的 content getter 和意图回调读取当前响应式选项，React 读取最近一次已提交选项。

- de42a74: **修 `image-viewer` 的退场动画在三家适配器上一帧都播不出来。**

  `connectImageViewer` 收起时给 `backdrop` / `positioner` / `content` 三层都打了 `hidden`。皮肤对 `positioner` 有 `[hidden] { display: none }`，`backdrop` 干脆没声明 `display`、吃的是 UA 那条——整棵内容因此不生成盒子，退场动画根本不启动。

  麻烦在于它看起来是好的：`getComputedStyle` 照常算得出 `animation-name: xh-fade-out`，退场探测据此申领了租约，可 `animationend` 永远不会到来，浮层要一直卡到兜底票（时长 + 200ms）过期才收。用户看到的是没有淡出、而且比该有的多拖约 200ms 才消失。

  `dialog` 与 `drawer` 本来就只给 `content` 打 `hidden`，`image-viewer` 是唯一的例外。现在与它们对齐：`backdrop` 与 `positioner` 不再打 `hidden`，真正的收起由宿主兜住——Vue 与 React 卸载整棵，Web Components 写内联 `display`。

  Web Components 那份 `wc-image-viewer` 规格里「关闭态三层都带 hidden」是写进契约的，跟着改成「只有 content 带 hidden」。

  这个缺陷此前一直没被发现，有两个原因，都记在这里：`jsdom` 不把样式表里的 `animation` 简写算进 `getComputedStyle`（`animationName` 恒为空串），退场探测那条路在 jsdom 里天然走不到；而 `check-hidden-override` 的豁免口径是「部件自己身上挂了 animation」，它的模型里没有「祖先得留在布局里、后代才播得出动画」这一档。判据只查 `animationName` 是不够的——查「`getAnimations()` 里真有这支在跑」才判得出来，新加的 React 退场用例走的是后者。

- 0daae33: **`image-viewer` 底部那条控件带改报 `role="group"`，不再报 `role="toolbar"`。**

  `connectImageViewer` 的 `getToolbarProps` 一直发着 `role="toolbar"`，可整份连接层里 `tabindex` 只出现一处（`content` 上的 `-1`）。`toolbar` 这个角色承诺的是一整套走位：整条只占一个 Tab 位、条内靠方向键在按钮间走、禁用项跳过、RTL 下主轴翻转。这台一样都没有——读屏把它念成工具条，键盘用户却得一颗一颗 Tab 过去。

  补上那套走位不是加法，是拿一样换一样：左右方向键与 `Home` / `End` 在这台上是翻页（`image-viewer.kbd.prev` / `.next` / `.first` / `.last`），条内走位一旦接管这四个键，看片的主交互就从条里那七颗钮上整个消失。何况条里装什么归作者——作者往里多放一颗自带 Tab 位的钮（下载、删除），「整条只占一位」当场就不成立。所以这里改的是角色，不是行为：现在报的 `group` 与实测到的走位完全对得上，每颗钮各占一个 Tab 位，方向键照旧翻页。`aria-label`（`translations.toolbar`，缺省 `Image tools`）无条件照发，不发的话读屏念到的只是页面上一堆散落的钮。

  真需要那套方向键走位的，往这条带里放一个 `Toolbar` 组件即可——与 `table` 的控件带同一条路子（`getToolbarProps` 不给 role，要就自己往里放）。

  同批把这条规矩钉进门禁：`check-aria-shapes` 新增判据 ⑤——连接层里发了 `role="toolbar"` 的，同一份文件必须同时有条内方向键导航（`navigateItems`）与 roving tabindex（条目 `tabindex` 在 `0` / `-1` 之间切），否则判红。眼下全仓只有 `toolbar` 自己发这个角色，它两样都有。

  对使用者的影响：读屏播报从「工具条」变成「分组，Image tools」；键盘走位、皮肤、部件名、槽与事件一律没动。断言过 `role="toolbar"` 的用例要改成 `group`。

- 0e5bed0: **修复** `kbd` 根元素的可读名称对读屏不可见。原生 `kbd` 对应 generic 角色，ARIA 禁止在它身上写 `aria-label`（axe 报 `aria-prohibited-attr`），读屏会直接忽略；视觉键帽各自 `aria-hidden`，整组于是一个名字都没有。根元素现在投影 `role="img"`，由它承接 `aria-label`：放进按钮或菜单项时名字照常汇入宿主的可访问名称。
- 502ee35: **必填星号与错误文案抽到公共层。** `label.css` 新收两段：必填星号（`--xh-glyph-mark-required` + `--xh-space-1` + `--xh-fg-danger`）与无效档标签色（`--xh-fg-danger`），按 `field` 的 `label`、`fieldset` 的 `legend` 自己身上的 `data-required` / `data-invalid` 选中；`description.css` 扩为说明与错误文案的公共层，收进两者逐值相同的外边距、行距、默认字号与字色（说明 `--xh-fg-muted`、错误 `--xh-fg-danger`，都是 `--xh-text-secondary-size`）。`field.css` 与 `fieldset.css` 删掉自己那份同样的声明，只留接覆盖槽的 `color` / `font-size`——`--xh-field-label-star`、`--xh-field-label-fg-invalid`、`--xh-field-description-*`、`--xh-field-error-*` 与 `--xh-fieldset-*` 各槽名字与默认值都没动。像素不变。

  自带标签的字段接入这一层 = connect 在标签部件投影 `data-required`，再把 scope 加进 `label.css` 的列表；控件本体不画星号。按需引入的人两份公共层都要引在组件皮肤之前：`import '@xihan-ui/styles/label.css'`、`import '@xihan-ui/styles/description.css'`。

  `label.css` 从 1162 字节涨到 1548、`description.css` 从 255 涨到 692，涨的就是这四段；`field.css`、`fieldset.css` 各缩 262 / 268 字节。

  **Headless：`field` 的 `getLabelProps` 与 `fieldset` 的 `getLegendProps` 新增投影 `data-required` 与 `data-invalid`。** 公共层按标签自己的状态位画，不再回头看根；根上的同名两位保留，供横排布局等规则用。属性名都已在公开面里，没有新名字。

- 48d6b88: LayerRegistry 现在按每个 Document 的真实逻辑栈派生视觉序号与 lane，并通过统一
  `--xh-_layer` 槽驱动已登记浮层的 z-index。嵌套 popover 高于所属 modal，后来登记的层
  不再被组件静态层级压住；动态 modal 会显式同步 Registry 与视觉绑定。

  删除 `Layer.setModal`。模态性继续由只读 `isModal()` getter 提供，变化后调用
  `LayerRegistry.sync(layer)`；`visualOf(layer)` 返回当前 `visualIndex`、`visualLane` 与可写入
  CSS 的 `visualLayer`。公开组件层级变量仍优先于 Registry 私有槽。

- 0d35f1a: `hostLocale` 与 `resolveLocale` 现在把不可用的 Scope Window 或 navigator 明确视为“宿主未提供语言”，按既有解析链落到 `en-US`，不会在 SSR 阶段要求伪造 DOM，也不会借用其他页面的 ambient Window。

  Calendar、DateField、DatePicker 与 Heatmap 因此可以在未显式配置 locale 时完成服务端渲染。

- 0781fa5: Mention 的候选、空结果与加载相位改为共用 `content` 的唯一浮层表面。`empty`、`loading` 继续作为
  listbox 的同级 `role=status`，只叠加状态文字，不再各画一张边框、背景和阴影卡片；没有状态文案的手写结构
  不会留下空白浮层，自动结构既有的 `No results` 保持不变。

  候选计数与导航现在排除带 `hidden` 的 item。全部候选隐藏或移除后同步清空高亮与
  `aria-activedescendant`，方向键、Enter、程序化点击与指针事件都不会操作不可见旧候选。loading 只在零可见候选时显示；
  已有候选时列表保持可见可操作，仅通过 `aria-busy` 报后台刷新。Mention 的前缀识别、光标位置、
  Enter 插入与无候选时放行回车的语义不变。

  新增 `--xh-mention-content-min-h`。移除不再拥有表面的 `--xh-mention-empty-bg`、
  `--xh-mention-empty-border`、`--xh-mention-empty-radius`、`--xh-mention-empty-shadow`、
  `--xh-mention-loading-bg`、`--xh-mention-loading-border`、`--xh-mention-loading-radius` 与
  `--xh-mention-loading-shadow`，不保留可重新画出双层状态卡片的兼容分支。

  异步示例三端统一显式使用现有 Empty/Loading 部件与 loading/collection 状态，没有新增 API。

  皮肤体积（去注释、压空白）：前一提交源码 12163 字节，当前 12266 字节；登记基线 12163 → 12266，只更新本组件，10% 容差保持不变。

- 82d9e67: **Menubar：浮层里的条目失焦到菜单栏外，三端一并收起。** `MENUBAR.BLUR` 的意思一直是「焦点离开整条菜单栏（含浮层里的菜单）即收起」，但上报只挂在根的 `focusout` 上：浮层被搬去了 portal 落点，条目的 `focusout` 走 DOM 树到不了根——Vue 与 Web Components 在 Alt+Tab、程序化 `blur()` 或进 iframe 时菜单留在原地，React 却因合成事件沿组件树穿过 Portal 而收起，三端行为不一致。

  现在 `content` 自己也接 `focusout`：离开的节点在它子树里、落点（`relatedTarget`）既不在根、不在任何一张浮层、也不在子菜单里，就发 `MENUBAR.BLUR`；`relatedTarget` 为 `null` 按 DOM 语义一律算离场。一次离场只由一个部件上报——根只认自己子树里、且不在任何浮层里的节点——所以 React 合成事件把同一次 `focusout` 送到根时不会再报一回，受控宿主只收到一条 `value-change`。子菜单里的条目失焦仍归子层的 Menu 机器，本次不动。

- 1774c08: NavigationMenu 逻辑关闭后不再立刻释放 Layer 与消解层：三端当前面板的退出 presence 完成前，
  资源继续保持；退场中重开会撤销旧完成订阅并复用原 Layer。该修正不改变 NavigationMenu 的
  公开 props、事件、Portal 或视觉环境轴。
- c1ddd60: 所有浮层机器的 layer effect 现在通过统一的初始化事务登记 LayerRegistry、DismissableLayer、FocusScope、ScrollLock 与背景失活资源。同步步骤或宿主 flush 中延后执行的背景失活初始化失败时，已经取得的 layer 资源都会逆序完整回滚，不再留下占据共享栈顶但没有 effect cleanup 的半初始化 layer。

  正常拆除也复用同一份幂等逆序 cleanup；多项清理同时失败时继续释放其余资源，并通过 AggregateError 完整报告。

- f49e42b: Pagination 的省略位面板与 SideNav 的折叠弹出面板现由 Headless 按视觉 Presence 管理真实退出资源。
  逻辑关闭立即令内容 `inert` 并退出可访问树，Layer、DismissableLayer 与 SideNav 可选 FocusScope
  在对应退出完成前保持；SideNav 按分支身份登记 Presence，换枝时两份资源并存，旧层退出就绪后等待
  重新成为栈顶再安全释放，旧完成信号不会误拆新会话。
- f155ad3: **分格输入受控接法下敲一下就跳一格，不再要按两下。** `value` + `onValueChange` 回写的接法里（文档站「一次性验证码」示例，Vue 的 `v-model:value` 同样），敲第一个数字后焦点停在原格不走，再敲一下才跳格，且第二下会把第一格盖掉——用户看到的是首格填了第二个数字、光标才到第二格。

  根因在连接层写完值之后回读 context 裁落点：受控时 context 里的值直读宿主的 prop，宿主把值写回要等它自己重渲（Vue 的 nextTick、React 的提交），事件处理器里回读到的仍是写之前那份，第一个空格还是刚填过的这一格，落点于是停在原地。Web Components 的 property 写回是同步的，不受影响。

  现在落点在机器里随值一起裁定：`VALUE.FILL` 与 `VALUE.CLEAR_AT` 只按刚写下的值把 `focusedIndex` 挪到该去的格子（铺完落到下一格、`blurOnComplete` 且填满时撤到 -1、清格停在被清的那一格），连接层只照锚点搬焦点，不再按值裁一次；`INPUT.FOCUS` 发现锚点已在这一格上就不再裁，避免焦点事件到达时按旧值把焦点拽回去。方向键的落点同样先交机器裁定。

  `PinInputApi` 没有增删条目。三端各补一条真实键盘的 Chromium 用例：受控与非受控、numeric / alphanumeric、otp 与非 otp、数字小键盘、粘贴整串与退格逐键断言焦点、各格的值与回调发数。

- ed257c8: 让 Vue 与 Web Components 的 Popconfirm 将真实 Presence 句柄交给共享 Popover 状态机。

  逻辑关闭后内容立即失活，但 Layer、消解层与焦点域会继续保留到有限退场动画实际完成；
  退场中重开复用同一组行为资源，卸载仍立即完整释放。

- 80c03ee: Popover 的 `modal` 现在由无头状态机统一兑现完整模态约束：锁住页面滚动、让背景失活，并保留后开的嵌套 Portal 层。

  展开期间可动态切换模态策略；关闭内容立即退出焦点与交互树，滚动锁、背景失活和层登记会保留到实际 CSS 退场完成。退场中重开与组件卸载不会遗留资源。

- 2962b7d: Select 在初始异步加载或无选项时允许 `list` 内没有 `item`。移除静态元数据中错误的必需选项要求，
  保留 trigger / content / list 的结构约束；加载与空态继续由独立的正式部件表达，不用禁用假选项占位。
- ff84284: Separator 的 decorative 模式现在同时输出 `role="none"` 与 `aria-hidden="true"`，确保带可见文案的纯装饰分隔整段退出无障碍树；语义分隔继续使用 `role="separator"`，垂直时才显式输出 `aria-orientation="vertical"`。

  默认线色改用会随浅深主题、对比度与透明度策略变化的 frosted material separator，subtle 档使用 soft material separator，strong 档保留高对比边界。根线与文字两侧端线增加统一的胶囊端点，让 1px 横竖线在实体和玻璃表面都保持细腻边缘。

- 7f77bdd: **状态机初始化：初态 entry 先跑，根 effect 最后挂。**

  `createService` 首次 mount 的编排改为 state effect → machine entry → state entry → 根 effect（此前根 effect 排在 state entry 之前）。根 effect 是整个生命周期的资源——层、焦点域、观察器——建起那一刻读到的必须是进入完毕的初态。此前 `defaultOpen` / `open` 挂载时，浮层的焦点域在 open 态 entry 挑锚点（高亮项、焦点格）之前就同步落焦：Vue / React 先渲出带 tabindex 的部件再跑效应，焦点因此定死在 time-picker / time-range-picker 的整列容器、select 的列表本体上，方向键与 Enter 没有起点，也与 Web Components（升级晚一拍、锚点已就位）的落点不一致。现在挂载那一拍焦点就落在首格 / 选中项上，三端同构。转移（非初始化）的编排不变。

- 9a866b2: 将 Tabs 的默认视觉调整为浅色分段标签带，并保留 line 与 card 显式变体。
- a9f9c2e: TagGroup 现在把标签本体的选择与摘除钮的删除严格分成两个点击边界。摘除钮会先停止 click 向标签行冒泡，再执行 Tag 的删除逻辑；single/multiple 模式下删除已选项只发一次移除后的 `value-change` 与一次 `item-delete`，不会把待删值重新选回。
- 7cf8734: **时间范围选择器在区间编辑期间保持时列结构稳定。** `min`、`max` 与另一端形成的边界不再删除小时、分钟、秒和上下午选项，而是将界外项标为禁用，避免列高、滚动位置和焦点节点随填写进度跳变。
- beab157: 修正 Toast 与 HeroUI 原实现的差异：全局服务改为测量真实高度的 Sonner 式堆叠，最新一条置前，后层按 12px 偏移和 0.05 比例收拢，鼠标或焦点进入后展开并暂停整组计时。

  进场从对应视口边缘落入折叠层级，退场沿相同方向移出；堆叠位移、缩放、高度和透明度使用独立过渡。

  Toast 独立皮肤增加真实堆叠、六个落位与三类进退场规则，压缩后体积由 11,650 字节调整为 14,487 字节。

  宽度覆盖槽由 `--xh-toast-w` 更名为 `--xh-toast-inline-size`，默认宽度对齐为 460px。

- 9e47622: 将 Toolbar 默认调整为无外框工具带，并为 ToolbarItem 提供统一的工具按钮与选中态样式。Toolbar 皮肤体积增长来自新增默认、悬停、按下、选中、禁用和三档尺寸规则。
- d67fd51: 让 `showBackdrop=false` 同时关闭 Spotlight 的全屏暗幕，并保留目标高亮环。
- afeb764: 修复 Truncate 在网页字体加载后不重新测量的问题，并确保尺寸、正文与字体观察器在组件卸载时全部清理。
- 3b7a72b: Clipboard 与 DownloadTrigger 接入 Button 的 Action Control 视觉合同，同时保留中性工具面与各自的状态反馈。

  DownloadTrigger 的准备状态改为延迟显示且不改变按钮尺寸；Clipboard 的独立触发器与 Button 对齐高度、字号和胶囊圆角。

- Updated dependencies [317b582]
- Updated dependencies [bdf4028]
- Updated dependencies [c7966d3]
- Updated dependencies [9658294]
- Updated dependencies [f070bb8]
- Updated dependencies [249819e]
- Updated dependencies [589d192]
- Updated dependencies [7e512dc]
- Updated dependencies [09a1a45]
- Updated dependencies [2dd6293]
- Updated dependencies [d822ffd]
- Updated dependencies [3116bd3]
- Updated dependencies [b23b40a]
- Updated dependencies [19570ad]
- Updated dependencies [f0a2e34]
- Updated dependencies [19570ad]
- Updated dependencies [ce5d75a]
- Updated dependencies [d5576cb]
- Updated dependencies [9bf22c1]
- Updated dependencies [147daa4]
- Updated dependencies [ffe0797]
- Updated dependencies [add5b79]
- Updated dependencies [1540cc1]
- Updated dependencies [8b4d452]
- Updated dependencies [5982974]
- Updated dependencies [3577e4c]
- Updated dependencies [ab984e8]
- Updated dependencies [7640d5c]
- Updated dependencies [8e8d953]
- Updated dependencies [21b006a]
- Updated dependencies [bd67168]
- Updated dependencies [48d6b88]
- Updated dependencies [0d35f1a]
- Updated dependencies [ed347e1]
- Updated dependencies [db52f9b]
- Updated dependencies [1042c06]
- Updated dependencies [c8790c8]
- Updated dependencies [3f9c145]
- Updated dependencies [1f472ba]
- Updated dependencies [fc0ecaf]
- Updated dependencies [963fe2c]
- Updated dependencies [eabcc37]
- Updated dependencies [07e29f9]
- Updated dependencies [c544218]
- Updated dependencies [b991bb5]
- Updated dependencies [ff3593c]
- Updated dependencies [95ebc66]
- Updated dependencies [4babe65]
- Updated dependencies [80e6fdf]
- Updated dependencies [f45e0f7]
- Updated dependencies [5397ae3]
- Updated dependencies [82b5de5]
- Updated dependencies [842da07]
- Updated dependencies [a15f0f3]
- Updated dependencies [7f77bdd]
- Updated dependencies [00bca80]
- Updated dependencies [30a811b]
- Updated dependencies [d366e45]
- Updated dependencies [9c32ad7]
- Updated dependencies [dc64383]
- Updated dependencies [33c6805]
  - @xihan-ui/motion@2.0.0
  - @xihan-ui/core@2.0.0
  - @xihan-ui/pointer@2.0.0

## 1.1.0

### Minor Changes

- 1b03cdb: `carousel` 的划动收进多指会话：`carousel.connect.ts` 里的 `setPointerCapture` 与 `onPointerMove` / `onPointerUp` / `onPointerCancel` 三个处理器一并撤掉，连接层只报落点。至此 M0 记的两处指针捕获遗留清空。

  跟手改挂在文档上：手划出轨道、划出窗口都跟得住，系统收走指针也会收尾——原先靠捕获，这两种情形的表现随浏览器而异。

  会话常驻整个生命周期，不按拖动状态挂卸。常驻的代价是拖动之外几个早退的 `pointermove`，换来的是状态树一行都不用改：拆卸时机由根级效应给，不必为了"有地方拆"去加拖动子状态。

  只交第一根手指进会话——轮播是单指划动，已经在划的时候第二根落下不算数。

- 3d41890: **新增** `image-viewer` 的双指缩放：两指撑开放大、捏合缩小，两指整体平移时只动偏移不动缩放。

  **新增** `@xihan-ui/pointer` 的双指几何（间距、中点、连线角度，以及相对起始那一刻的缩放、位移、转角）与多指会话。

  `image-viewer` 的单指平移一并收进多指会话：监听改挂在文档上，手划出图片、划出窗口都跟得住，不再逐个捕获指针；会话跟着 `open` 状态生死，拖到一半把浮层关掉也不会把监听留在文档上（M0 记的两处遗留之一，另一处是 `carousel`）。

  缩放与位移都相对**起始那一刻**算，不相对上一帧——相对上一帧会把浮点误差一路累起来。点数一变就重拍基准：从双指退回单指时不重拍的话，剩下那根手指会带着上一段的缩放基准继续走，图会跳一下。

- fe95f03: **新增** `@xihan-ui/pointer` 指针会话：一根指针从按下到抬起的跟手、过滤与收尾收在一处，自研，零依赖，压缩后 316 B。

  七个需要跟手的组件（`slider` · `splitter` · `scrollbar` · `color-picker` · `image-cropper` · `floating-panel` · `signature-pad`）此前各自手写了一遍同样的文档监听循环，四个必须一次都不漏的点（监听挂文档、收 `pointercancel`、认 `pointerId`、拆卸摘干净）分散在七处，改一处不会带上另外六处。现在统一走会话，行为不变。

- 442bdcc: **新增** `resizable` 组件：一块能拖着改尺寸的区域，八条边都能推，键盘也能推。

  `edges` 决定开放哪几条边（默认八向全开），没开放的边不显示把手。`minWidth` / `maxWidth` / `minHeight` / `maxHeight` 夹住范围，`aspectRatio` 锁宽高比，`step` 吸附到整数倍。两个回调分工明确：`onSizeChange` 拖动途中连着发，`onSizeChangeEnd` 收尾才发一次，存尺寸用后者。

  键盘按**屏幕方向**推：推东边时右键变宽、推西边时右键变窄，与拖动完全同义；Home / End 直接推到两端。`edge` 说的是逻辑方向——`e` 是行尾侧，从右往左排版时它落在屏幕左边，机器把逻辑边翻成物理边再算几何。

  **推西边与北边时容器的起点会动**，那段位移写成 root 的 `left` / `top`。皮肤已给 `position: relative`，开箱即对；把 root 改成 `static` 会让这两个方向只变尺寸不移位。只用东 / 南 / 东南三向时没有这个前提。

- 5b62d15: **新增** 选中原语 `applySelection` / `toggleSelectAll` / `rangeBetween`：带锚点的范围选与全选，纯集合运算，不碰 DOM。

  `table` / `tree` / `transfer` 三处接上 Shift 范围选（此前只有 `listbox` 有）；`table` 另加 Ctrl/Cmd + A 全选。三处的裸点击语义一点不变——它们是复选框语义（点一下切换），与 `listbox` 的文件管理器语义（点一下替换）本来就不同，范围选是叠上去的新路径。

  `listbox` 私有的那份范围选与全选改走共享原语，46 条既有测试原样通过。

  **范围选带基线**：第一次按住 Shift 时把当下的选中拍成基线，后面每一下都从它重算「基线 ∪ 这一段」。只并不重算的话，连着按 Shift 就只能把选区越拉越大、往回点收不回来。

  `tree` 的范围选按展开后的可见序取，折叠起来的子节点选不进去；级联模式不接范围选。`transfer` 的锚点跨到另一侧时退化成普通切换——两侧是各自独立的列表。

- 97482ad: **新增** `sortable` 组件：列表 / 网格拖拽排序，Vue 与 Web Components 两侧同时可用。

  落点走乐观投影——拖动过程中其余条目实时让位，松手即定，不是拖完才跳一下。判据是被拖项的中心越过了谁的中心，沿轴扫描一遇到没越过的就停，因此落点连续，不会从第 0 位跳到第 5 位。几何一律取按下那一刻的快照：让位之后布局已经变了，拿变形后的几何再算会自激振荡。

  **键盘路径默认开着且关不掉**：空格拾起、方向键挪一格、空格放下、Esc 取消，每一步都写进视觉隐藏的 `role=status` 区域。手柄带 `aria-roledescription="sortable"` 与 `aria-pressed`；拖动中的 Tab 被拦下，焦点一旦移走这一场就没有出口。

  `orientation` 三档：竖排、横排，以及换行网格用的 `both`（按最近中心判落点）。排版方向由首尾两项的先后推出，从右往左排时自动反向。按下之后要走够 `activationDistance`（默认 5px）才算拖动，因此条目本身仍然可以点击。拖到容器边缘会自动滚动，速度随入侵深度线性上升。

  `sort` 事件直接给出重排好的 `ids`，可以直接写回数据源，Vue 侧支持 `v-model:ids`。

  **新增** `@xihan-ui/pointer` 的拖放几何层：排序投影、让位计算、激活阈值与边缘滚动，全部是纯函数，零 DOM、零状态。

- 69577fa: **新增** `table` 的列拖拽排序：列上标了 `reorderable` 才产出拖拽把手，拖到别的列上换位；
  把手自占一个 Tab 位，方向键挪一格、Home / End 挪到可拖区段的首末。

  **新增** 两个部件 `column-drag-trigger` 与 `live-region`，一个属性名 `data-drop`（落点参照列，
  取值 `before` / `after`），以及 `api.draggableColumns` / `api.dropTarget` / `api.announcement`。

  **新增** `shared/drag.ts` 的沿轴落点判定（两档与三档）、插入下标折算与拖拽播报，
  `table.drag.ts` 的可拖列判定与列偏好下标折算。

  拖动中被拖的列**原地不动**，只落 `data-dragging`，落点由参照列上的一条指示线表示。
  不写位移是因为冻结列是 `position: sticky` 的后代，祖先一有 `transform` 就掉出吸附；
  斑马纹与行间线按 DOM 位置算，跟手让位会让它们在拖动全程与行错开。

  键盘不做拾起 / 放下两态：按一下就是一次已过守卫的完整提交，各自播报一句。
  列头里已经有排序把手与改宽把手两个 Tab 位，再加一套模态按键会让三者互相抢键。

  提交走既有的 `COLUMN_PREF.PATCH`，列序仍然只有一处在改。落点按列 id 认而不是按第几个，
  于是隐藏列自然留在原本的邻居旁边，前缀列压根不进落点快照。

  不可拖的列与冻结列都是**屏障**：可拖范围被它们切成段，只有最长的那一段能拖。
  跨过冻结列去落，落下来那一列会夹在两根钉住的列当中一起悬在滚动之上。

  播报区渲在 `root` **之外**。`root` 是 `role=grid`，它的子节点只能是 `row` 与 `rowgroup`，
  塞一个活动区域进去是 `aria-required-children`（critical）——不带 role 只留 `aria-live` 也一样，
  无角色但带全局 aria 属性的节点照样被算进 owned。两个适配器都自己把它渲成 `root` 的兄弟，
  使用者不必操心位置。

- 0a147ba: **新增** `table` 的列宽拖拽：列上标了 `resizable` 就产出改宽把手，拖动与方向键都能调。

  把手是可聚焦的分隔条，报出当前列宽与上下限；拖出表头仍跟手，系统收走指针时宽度退回按下那一刻。方向键一次 8px、按住 Shift 一次 40px，rtl 下左右两键对调而语义恒是「加宽 / 收窄」。列宽落在列偏好里，可以直接存起来下次还原。

  列宽写成百分比这类算不出 px 的写法时不认可改宽——读屏要一个数值，给不出就不该声称自己是可调控件，键盘本来也动不了它。

  **新增** `@xihan-ui/pointer` 的尺寸调整几何层：八向边推动加约束（上下限 / 宽高比 / 吸附步进 / 容器夹取），纯函数。`floating-panel` 的 `resizeFloatingPanel` 与 `clampFloatingPanelSize` 保留签名、内部改走它，行为不变。

- 889c54d: **新增** `table` 的行拖拽排序：`rowReorderable` 打开后整行都是拖动源，拖到别的行上换位；
  焦点在表体里时 `Alt` + 上下键挪一格。搬完发 `onRowMove`，载荷是 `{ id, parent, index, ids }`——
  搬到 `parent` 那一行底下的第 `index` 位（`parent` 为 `null` 即根层，`index` 已算过「先摘后插」），
  `ids` 是重排好的整份行序。

  **新增** 行上的 `data-row-draggable` 与 `data-drop`（`before` / `after` / `inside`），
  以及 `api.rowReorderDisabledReason`。

  行序**不进机器**：`rows` 是 prop，库没有一份自己的行序可写，所以只发意图、写回归宿主。
  这与列不同——列序有 `columnPreference.order` 这个受控通道。

  按下不等于拖动：整行可拖没有把手表明意图，要走够 5px 才算，在那之前界面上一点变化都没有。
  按在行内的输入框、按钮、链接一类控件上不起拖。

  **树形行照样搬**：`rows` 里有行声明了 `parentId` 就是树，落点分三档——拖到一行的上下两端
  是插在它前后（跟着换到那一层），拖到中段是落进它里面、认它当父。只有可展开或已经有子行的行
  给中段那一档，普通数据行不会因为被拖过就凭空长出一层。键盘上 `Alt` + 左右键改缩进层级：
  往里认上一个兄弟当爹，往外变成父行的下一个兄弟，rtl 下两键对调；平表下这两个键不归表格管。
  落进自己的后代会拖出一个环，库自己拦下，指示线也不画。新增 `allowRowDrop` 收业务侧的规矩。

  写回是**两件事**：按 `ids` 重排、再把那一行的 `parentId` 设成 `parent`。只做一件都对不上——
  表格的树是一份带 `parentId` 的扁平数组，结构由 `parentId` 定、同层次序由数组先后定。

  **两条降级**，各自有原因可读：排序链非空（拖出来的新序下一帧就被排序键覆盖）、
  宿主只渲了一段（量到的行数与数据行数对不上，窗口外的行没有矩形）。
  前一条渲染期就知道，后一条按下量过才知道。

  展开着的行按**整块**算：数据行连同紧跟它的详情行是一个落点。不并块的话，
  拖过一个展开着的行时指针明明还在这一块里，落点却因为跨进详情行那一段而反复跳。

  拖动中被拖的行**原地不动**：斑马纹按 `nth-of-type` 算、行间线按兄弟选择器算，
  两者认的都是 DOM 位置，跟手让位会让它们在拖动全程与行错开。

  **触屏不开拖**。纵向手势在按下那一刻就归了浏览器滚动，`touch-action` 事后改不回来；
  而把行设成 `touch-action: none` 又会让长表在行上完全滚不动。触屏那一路要等一个专门的
  拖动把手（不占 Tab 位，自带 `touch-action: none`），单独排。

  **修复** `table` 的键盘处理器不再吞掉落在可编辑单元格里的按键。表体的处理器挂在 `body` 上，
  单元格里输入框冒上来的按键也经过它：焦点先落过行再进输入框时，打空格会被当成
  「切换这一行的选中」、`Ctrl+A` 会全选行、方向键会换行。现在输入法组合中的按键与
  落在可编辑控件上的按键一律放行。

- 161ee77: **新增** `tabs` 的标签拖拽换位：`reorderable` 打开后整个标签都是拖动源，拖到别的标签上换位；
  焦点在标签带里时 `Alt` + **主轴**方向键挪一位。搬完发 `onTabMove`，载荷是
  `{ value, from, to, values }`，`values` 是重排好的整份标签序，可直接写回数据源。

  **新增** `live-region` 部件、标签上的 `data-dragging` / `data-drop` / `data-draggable`、
  `translations` prop，以及 `api.dropTarget` / `api.announcement`。

  轴向跟随 `orientation`：横排量横轴、竖排量纵轴，键盘也只认主轴那两个键——
  另一轴的方向键照常放行给页面滚动与读屏。横排 rtl 下左右对调。

  禁用的标签**仍进落点快照**。它自己挪不动，但别人可以落在它前后；把它摘掉的话，
  指针划过它那一段会没有落点，指示线一闪一闪。

  顺序不进机器：`collection` 是 prop，库没有一份自己的标签序可写，只发意图、写回归宿主。

  **重构** 一维重排的三件算术提到 `shared/drag`：`reorderFlat`、`flatMoveCommand`、
  `flatMoveIntentFromKey`（后者收轴向与文字方向两个参数）。`table` 的行拖拽改指共享实现，
  `moveRowIds` / `rowMoveCommand` / `rowMoveIntentFromKey` 三个行专用名字随之删除——
  它们与本批同属一个未发布的系列，现在合并是免费的。三个组件从此共用同一份重排语义，
  往后要改「先摘后插」这类算术只有一处。

- c0a190f: **新增** 三个拖动把手：`table` 的 `row-drag-trigger`、`tree` 的 `node-drag-trigger`、
  `tabs` 的 `tab-drag-trigger`。它们是**触屏那一路的入口**。

  三处的「整块起手」此前都不认触屏：纵向手势在按下那一刻就归了浏览器滚动，
  `touch-action` 事后改不回来；而把整行 / 整个节点设成 `touch-action: none`
  又会让长列表在上面完全滚不动。把手是一小块专门让出去的地方，自带 `touch-action: none`，
  手势从按下那一刻就是拖动的——同仓的 `column-resize-trigger` 早就是这个机制。

  把手**不占 Tab 位**（`aria-hidden` + `tabindex=-1`）：键盘那一路早就由容器上的
  `Alt` + 方向键承担，把手只是指针侧的第二个入口。整块起手（鼠标与笔）原样保留。

  按下即拖，不等激活距离——把手是专门的入口，意图无歧义。三处的 `*_DRAG.START` 事件
  因此多一个 `activate` 旗标，整块起手仍走激活距离那条路。

  把手常挂即可：开关关着或这一项拖不动时它自报 `data-disabled`、也不再让出滚动。
  按拖不拖得动来决定渲不渲，会让 DOM 结构随状态变。

  **修复** `tabs` 的 Web Components 侧：把手此前只收 `value`，漏了「没给 `collection`、
  禁用写在标记上」那条来路，于是标签禁着而把手仍判可拖。现在与 `trigger` 走同一条判定。

  抓手字形按「线的走向与能拖的方向垂直」转了向：列是横排所以画竖线，行与树节点是纵排
  所以画横线，`tabs` 跟着 `orientation` 两种都给。

- 9ae6c64: **改动** `tree` 的拖拽播报报出落脚处。树的搬家是换父，位次说不清去向：把「甲」拖进「收件箱」
  与拖进「归档」，只要都落在第 1 位，读屏听到的是同一句 `Moved 甲 to position 1 of 3.`，
  用户无从知道东西搬到哪儿了。现在报 `Moved 甲 into 收件箱, position 1 of 3.`，父为 null
  的根层报 `the top level`。

  **新增** `DragAnnounceInput.into` 与 `DragTranslations` 的 `movedInto` / `droppedInto` /
  `canceledInto` / `rootLevel`。`into` 给 `null` 是根层，容器名走 `rootLevel`；不给这一位
  表示这个组件没有层级可言——`table` 的行与列、`tabs` 的标签是一维重排，位次已经够用，
  三处播报一个字都没变。

  作者只本地化了 `moved` / `dropped` / `canceled` 的，树上仍说他的话，只是不报容器；
  要报容器再补 `movedInto` 那三句。播报绝不会一半母语一半英文。

- e14c407: **新增** `tree` 的节点拖拽搬家：`draggable` 打开后整个节点都是拖动源，拖到别的节点上换位或换父。
  焦点在树里时 `Alt` + 上下键在同层兄弟间挪，`Alt` + 左右键改缩进层级。
  搬完发 `onNodeMove`，载荷是 `{ value, parent, index }`——搬到哪个父下面的第几位，父为 `null` 即根层。

  **新增** `allowDrop` 与 `translations` 两个 prop、`live-region` 部件、
  节点上的 `data-dragging` / `data-drop` / `data-draggable`，以及 `api.dropTarget` / `api.announcement`。
  （`TreeTranslations` 以前只有类型没有对应的 prop，空接口所以一直没人发现，这次一并补上。）

  **落点三档**：`before` / `after` 插在同层，`inside` 落进这个分支。叶子上只有前后两档。
  「放进这个文件夹」和「插在这两行之间」是两件事，皮肤上必须一眼分得开。

  **分支量的是 `branch-control` 不是 `branch`**。后者是「这一行 + 整棵子层」的外壳，
  展开着的时候它的矩形把整棵子树都吞进去，落点会永远命中最外层那个分支，一辈子落不到子节点上。

  **自我后代判据用 `indexPath` 前缀，不沿 `parent` 上溯**。作者写出自引用的数据是被支持的
  （`collectNodes` 有祖先链防护），沿 `parent` 走会死循环；而同一个 value 挂在两个父下时
  `parent` 只留先出现的那一支，判出来的祖先也是错的。前缀比较 O(深度) 且天然无环。

  树的**状态树一行未改**：跟手的会话挂在根级效应上常驻，8 个既有事件原地不动。

  **修复** `@xihan-ui/pointer` 的 `createMultiPointerSession`：`onEnd` 现在带 `reason`
  （`pointerup` / `pointercancel`）。此前两者走同一条路、调用方分不开，于是**系统收走指针会被当成落定提交**。
  `carousel` 与 `image-viewer` 不受影响（它们本就把两者同等对待）。

  **修复** `tree` 的键盘处理器不再吞掉落在可编辑节点内容里的按键。处理器挂在 `tree` 部件上，
  节点里输入框冒上来的按键也经过它：打空格会被当成「选中这一项」，打字会被连打检索吃掉。
  `isEditableTarget` 从 `table` 提到 `shared/`——这是它的第二个消费者。

  **触屏不开拖**（与 table 行拖拽同因）。

  **改写** `tree/10-drag-move` 示例。它此前整个用 HTML5 `draggable` + `dataTransfer` 手写，
  只支持「拖进文件夹」、没有前后排序、落点提示是内联 style——正是 AntD 审计点名的那份样板。
  现在落点判定、三档落点、指示线、自我后代守卫全归库，宿主只留按 `{ value, parent, index }`
  搬数组这一段。

### Patch Changes

- ba81107: **修复** 拖动中版面滚走之后落点全错。落点矩形是按下那一刻量的，而拖动中页面、祖先或
  容器自己都可能滚动，快照不跟着动，指示线就指着另一项。参照取**拖动源自己**而不是容器：
  容器自己内部滚动时它的矩形一动不动，量不出来；而拖动中被拖的项原地不动（只画指示线、
  不做跟手让位），它挪了多远，所有人就挪了多远。

  命中与激活分在两个坐标系里判：命中要减掉版面漂移换算回快照坐标，激活看的是「手指动没动」，
  用原始视口坐标——内容滚过去了但手没动，不算拖了一段。

  **修复** `table` 的 `Alt` + 方向键在没打开 `rowReorderable` 时也吞键。另外三处（列、树、
  标签）都是「开关关着就放行给页面」，只有它不一样。降级（排序中、树形行、只渲了一段）时
  照样挡住——键是认下了的，只是这张表此刻搬不动。

  **修复** 八个 Vue 组件收不到全局配置里的读屏文案：`combobox` / `popselect` / `resizable` /
  `sortable` / `table` / `tabs` / `text-field` / `tree`。跑机器的组件经 `useMachine` 只并了
  `locale` 与 `size`（`fillXhConfigDefaults` 只认这两个键），而 `translations` 按组件名分桶、
  只有 `withXhConfig` 认得出自己是谁。`table` 连实例上的 `translations` prop 都没有，一并补上。

  `check-config-wiring` 把「跑了机器」当作 translations 已接线，是这八个一起漏网的原因。
  判据拆开：`size` 认 `useMachine` 或 `withXhConfig`，`translations` 只认 `withXhConfig`。

- be46eab: **修复** 从拖动把手起手之后，焦点停在把手上而不是它所属的那一行 / 那个节点。把手是
  `aria-hidden` 且 `tabindex=-1` 的，而 `tabindex=-1` 的节点点得到焦点——不显式接管的话
  焦点就落在一个对读屏隐藏的节点上，键盘接着按方向键也不知道该从哪儿走。同一行里另外两个
  把手（选择、展开）本来就显式接管，拖动把手是唯一漏掉的。

  **修复** `tree` 拖动中版面滚走之后落点全错，与 `table` / `tabs` 同一条修法：参照取拖动源
  自己，命中减掉漂移换算回快照坐标，激活仍用原始视口坐标。

  **文档** `tabs` 的 `reorderable` 一节点明：只给 `collection` 时代铺的那套标记里没有播报区
  与拖动把手，要读屏播报与触屏拖动得写默认插槽自己渲。

- fad7a5a: **修复** `createMultiPointerSession` 只能用一次：最后一根指针抬起就把会话整个闩死，
  `add()` 从此空转。会话是根级效应建的、整个生命周期只建一次，于是 `tabs` / `tree` /
  `carousel` 三处的拖动**第二次彻底起不来**。「本场收尾」与「会话作废」现在是两件事。

  **修复** `XhTableRoot` 丢掉作者写在它上面的 `class` / `aria-*` / 监听器。它渲的是
  Fragment（表格本体 + 播报区），而 Vue 只在单个元素根上自动透传 attrs——改成 Fragment
  那一批把这条通道弄断了，示例里已经有两处在用（分组表头传 `aria-rowcount`、
  虚拟滚动示例传 `@scroll`）。

  **修复** RTL 下指针与键盘互相矛盾：键盘三处早就跟着文字方向翻，指针这一路漏了。
  RTL 横排的 DOM 首项在最右，它的几何左半是逻辑末侧，而 `hitAlong` 一律按几何判。
  现在它收 `rtl`，横轴两处（列、横排标签）接上；行与树是纵轴，与文字方向无关。

  **修复** 禁用的项仍是拖动源，六处：`tabs` 的整块起手 / `data-draggable` / `Alt` 方向键、
  `tree` 的 `Alt` 方向键、`table` 行的整块起手 / `data-row-draggable` / `Alt` 方向键。
  判据统一成「这一项自己禁用了就不是拖动源」。

  **修复** `tabs` 的拖动轴钉死在挂载那一刻：跟手的会话由根级效应建、只在 INIT 挂一次，
  轴却在效应顶部就求了值。运行期把 `orientation` 从横排改成竖排之后，落点仍按横轴算。

  **修复** `tree` 把「本来就是这个父的末位孩子」也当成一次搬家：落进父节点里算下来还是原位，
  却仍报出一次空的 `onNodeMove`。与同文件 before / after 那一支同一条约定。

  **改动** `tree` 对禁用节点的落点判定收窄成只拦 `inside`。往一个禁用的分支里塞东西说不通，
  但在它前后插只是绕着它排序——`table` 与 `tabs` 那边本来就是这个口径，三处现在一致。

- df08c58: **修复** 按住切换类的键不放时会来回翻转：按住 <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>A</kbd> 会在全选与全不选之间一直闪，按住空格会反复拾起放下。

  浏览器在按住键时会连着发 `keydown`，此前全仓没有一处挡过它。12 处切换类的按键分支补上了守卫：`table` 全选（表体与全选把手两处）、`listbox` 全选与切换、`transfer` 整侧切换与勾选、`sortable` 拾起与放下、`json-viewer` 展开切换、`menubar` 开合、`combobox` / `color-picker` / `tags-input` / `editable` 的提交。

  守卫一律加在 `preventDefault` 之后：键照样吞掉，不让默认行为漏出去，只是不重复执行。

  **步进类的按键不挡**——方向键移动焦点、调尺寸、调列宽，按住连发正是它们的用法。新增门禁 `check-key-repeat` 守住这条界线。

- Updated dependencies [fad7a5a]
- Updated dependencies [3d41890]
- Updated dependencies [fe95f03]
- Updated dependencies [5b62d15]
- Updated dependencies [97482ad]
- Updated dependencies [0a147ba]
- Updated dependencies [03fb633]
- Updated dependencies [e14c407]
  - @xihan-ui/pointer@1.1.0
  - @xihan-ui/behavior@1.1.0
  - @xihan-ui/kernel@1.1.0
  - @xihan-ui/machine@1.1.0
  - @xihan-ui/motion@1.1.0

## 1.0.0

### Major Changes

- bc7eeed: 徽标收窄成「只做角标」，并补齐角标该有的能力。

  原先 badge 与 tag 是一对孪生：`variant` 三形态、`size` 三档、默认插槽放任意内容，
  连档位取值都逐个相同。两个组件做同一件事，使用者只能靠猜。

  现在 badge 只做一件事——挂在别的元素角上的一枚标记：

  ```vue
  <XhBadge :count="5" tone="danger" label="5 条未读">
    <XhButton>收件箱</XhButton>
  </XhBadge>
  ```

  - 解剖从单层 `root` 变成 `root`（锚点）+ `indicator`（角标），定位归组件自己管，
    不再要宿主手写 `position: relative` 与负偏移。
  - 新增 `placement`：`top-end`（默认）/ `top-start` / `bottom-end` / `bottom-start`，
    用逻辑属性写，rtl 下自动落到另一侧。
  - `size` 换的是圆点直径、两位数时的最小宽度与字号，不再是药丸那套内衬与行高。
  - Vue 侧另出 `XhBadgeRoot` / `XhBadgeIndicator`，要往角标里塞自定义内容时用它们。

  **破坏性**：删掉 `variant`；行内的状态药丸请改用 `tag`（`XhTagRoot` + `XhTagLabel`）。
  `data-size` 与 `data-tone` 从 `root` 挪到 `indicator`。

- bc65cb7: 首个公开版本：框架无关的 UI 基座。

  自研薄 FSM 内核 + headless（anatomy / machine / connect）+ 设计令牌与主题运行时 + 样式层，
  102 个组件在 Vue 与 Web Components 两套适配器上共用同一份内核，跨适配器一致性套件与
  真实 Chromium 里的无障碍扫描、浮层定位契约全绿。

  浮层定位、虚拟滚动、Web Components 响应式基类、代码着色、流式 Markdown 均为自研，
  运行时不带第三方依赖。

- 84b1aa3: 新增 Icon 原语，`@xihan-ui/icons` 整包重写为首方图标集。

  旧的 `@xihan-ui/icons` 是 27 个第三方图标集的聚合（约四万个图标），已整体移除并在
  npm 上弃用。新包只收自研图标，第一批 29 个覆盖组件库自用的全部语义，24×24 单色
  描边、`stroke-width` 2。

  用法：

  - `@xihan-ui/kernel` 导出 `IconRecord` / `IconNode` / `IconTag` 三个类型
  - `@xihan-ui/headless` 导出 `connectIcon` / `iconAnatomy` / `iconMeta` / `iconKeyboard`
  - `@xihan-ui/vue` 导出 `XhIcon`，`@xihan-ui/web-components` 注册 `<xh-icon>`
  - `@xihan-ui/styles` 新增 `icon.css`，`data-size` 与 `data-weight` 各三档

  图标记录是结构化节点数组而不是 SVG 字符串，渲染端逐节点建元素，运行期不经 HTML
  解析器。图标数据传的是记录本身而不是名字：按名字查表要把全表静态引进来，摇树会
  整个失效。

  WC 侧要在 `<svg data-xh-part="root">` 里留一个空的 `<g data-xh-part="glyph"></g>`
  作为授权点，元素只在它内部铺图元；不留这个空壳就一个节点都不动，手写内联 SVG 与
  `<use>` 引用两种写法因此都还能用。`icon` 是对象，只能走 property 传，属性里写不出来。

  可及名字两态互斥：`label` 给了非空白文本就输出 `role="img"` 与 `aria-label`，否则
  输出 `aria-hidden="true"`。只有图标的按钮请把名字写在按钮上而不是图标上，两处都写
  读屏会念两遍。

- d43624c: 把跨组件已经分叉的名字统一回一套。part 名与 prop 名在 1.0 之后就是公开 API——皮肤按
  `data-part` 选择、使用者按 prop 名调用——改名一律是破坏性变更，所以趁 alpha 一次改完。

  **time-picker 的列表条目由 `option` 改叫 `item`。** 另外 32 个组件的列表条目都叫 `item`，
  只有它是 `option`。ARIA 角色仍是 `role="option"`（那是角色不是部件名），列里的候选值集合
  `TimePickerColumn.options` 也不动（那是数据不是部件）。

  迁移点：

  - `data-part='option'` 改成 `data-part='item'`；皮肤覆盖槽 `--xh-time-picker-option-*`
    改成 `--xh-time-picker-item-*`（共 10 个）。
  - Vue 组件 `XhTimePickerOption` 改名 `XhTimePickerItem`。
  - WC 的 `::part(option)` 改成 `::part(item)`。
  - headless 导出：`timePickerOptionQuery` → `timePickerItemQuery`、`findTimePickerOption` →
    `findTimePickerItem`、`timePickerOptionValue` → `timePickerItemValue`、
    `TimePickerOptionProps` → `TimePickerItemProps`。
  - `TimePickerApi` 上：`getOptionProps` → `getItemProps`、`isOptionSelected` → `isItemSelected`、
    `isOptionDisabled` → `isItemDisabled`、`focusedOption` → `focusedItem`。
  - 键盘规格号 `time-picker.kbd.option-*` → `time-picker.kbd.item-*`。

  **transfer 的数据入口由 `items` 改叫 `collection`。** 另外 17 个集合组件的数据入口都叫
  `collection`。单条的类型名 `TransferItem`、某一侧看得见的条目 `visibleItems`、纯函数
  `transferVisibleItems` 都不动——它们说的是「条目」，不是「数据入口」。

  迁移点：

  - Vue：`<XhTransferRoot :items="…">` 改成 `:collection="…"`。
  - WC：`el.items = […]` 改成 `el.collection = […]`（这个入口表达不成属性，本来就只能走 property）。
  - `TransferApi.items` → `TransferApi.collection`。

  **checkbox-group 的组内子部件对齐 radio-group。** 同一语义两套名字：checkbox-group 用
  `item-control` / `item-hidden-input`，radio-group 用 `indicator` / `hidden-input`。裸名是全仓
  多数（`indicator` 13 处、`hidden-input` 10 处），checkbox-group 随大流。`item-text` 不动
  （21 份解剖都这么叫）。

  迁移点：

  - `data-part='item-control'` → `'indicator'`，`data-part='item-hidden-input'` → `'hidden-input'`。
  - 皮肤覆盖槽 `--xh-checkbox-group-control-*` → `--xh-checkbox-group-indicator-*`（10 个），
    与 radio-group 的 `--xh-radio-group-indicator-*` 对齐。
  - `CheckboxGroupApi.getItemControlProps` → `getIndicatorProps`，
    `getItemHiddenInputProps` → `getHiddenInputProps`（两个名字 radio-group 早就在用）。
  - Vue 组件 `XhCheckboxGroupItemControl` → `XhCheckboxGroupIndicator`。

  **table 的空态部件由 `empty-state` 改叫 `empty`。** 部件名不该与组件的 scope 名撞车——
  `empty-state` 是一个独立组件的 `data-scope`，再拿它当 table 的部件名，写皮肤时
  `[data-part='empty-state']` 与 `[data-scope='empty-state']` 混在一起读不出谁是谁。
  combobox 早就叫 `empty`。独立的 `empty-state` 组件本身不动。

  迁移点：

  - `data-part='empty-state'` → `'empty'`。
  - `TableApi.getEmptyStateProps` → `getEmptyProps`。
  - Vue 组件 `XhTableEmptyState` → `XhTableEmpty`（`XhEmptyState*` 那一族是另一个组件，不变）。
  - WC 的 `::part(empty-state)` → `::part(empty)`。

  **transfer 的 `onSelectedChange` 改叫 `onSelectionChange`。** table 与 tree 都叫
  `onSelectionChange`。

  - `TransferSelectedChangeDetails` → `TransferSelectionChangeDetails`。
  - Vue 事件 `@selected-change` → `@selection-change`；WC 的 `selected-change` 事件同改。

  **`size` 不再一名两用。** 三轴里的 `size` 是语气枚举，而 qr-code 的 `size` 是像素数值、
  splitter 的 `size` 是百分比数组——两者占着同一个名字却是完全不同的类型，使用者写
  `size="md"` 得到的是静默的错。

  - qr-code：`size` → `pixelSize`（WC 属性 `size` → `pixel-size`）。中心 logo 挖空区的
    `QrCodeLogoArea.size` 是模块数标量，不动。
  - splitter：数组值的一律改复数——`size` → `sizes`、`defaultSize` → `defaultSizes`、
    `onSizeChange` → `onSizesChange`、`onSizeChangeEnd` → `onSizesChangeEnd`、载荷字段
    `{ size }` → `{ sizes }`、机器事件 `SIZE.SET` → `SIZES.SET`、Vue 的 `v-model:size` →
    `v-model:sizes`、WC 属性 `size` → `sizes`。标量的不动：每块面板的 `collapsedSize`、
    `BOUNDARY.SET` 的 `size`、`setPanelSize`、`SplitterPanelState.size`。

  **「移除列表里的一项」统一叫 `item-delete-trigger`。** 同一个动作四个组件三个名字：tags-input
  与 file-upload 已经是 `item-delete-trigger`，select 叫 `tag-remove`、dynamic-input 叫
  `remove-trigger`。tag 的 `close-trigger` 不动——它关的是标签自身，不是列表里的一项。

  迁移点：

  - select：`data-part='tag-remove'` → `'item-delete-trigger'`；皮肤覆盖槽
    `--xh-select-tag-remove-*` → `--xh-select-item-delete-*`（6 个）；
    `SelectApi.getTagRemoveProps` → `getItemDeleteTriggerProps`；Vue 组件 `XhSelectTagRemove` →
    `XhSelectItemDeleteTrigger`；WC 的 `::part(tag-remove)` → `::part(item-delete-trigger)`。
  - dynamic-input：`data-part='remove-trigger'` → `'item-delete-trigger'`；皮肤覆盖槽
    `--xh-dynamic-input-remove-fg-hover` → `--xh-dynamic-input-item-delete-fg-hover`；
    `DynamicInputApi.getRemoveTriggerProps` → `getItemDeleteTriggerProps`；Vue 组件
    `XhDynamicInputRemoveTrigger` → `XhDynamicInputItemDeleteTrigger`；WC 的
    `::part(remove-trigger)` → `::part(item-delete-trigger)`。

  **这枚按钮的文案键统一叫 `deleteItem`。** 四个组件的签名各不相同，统一的是命名形态。

  - select：`SelectTranslations.removeTag: string` → `deleteItem: (label: string) => string`，
    由定值串改成接收标签文本的函数，缺省 `Delete ${label}`。
  - tags-input：`deleteTagTrigger` → `deleteItem`。
  - file-upload：`deleteFile` → `deleteItem`；`FileUploadApi.deleteFile` 方法与 `FILE.DELETE`
    事件名不动——那是动作不是文案。
  - dynamic-input：`removeTrigger` → `deleteItem`。

  **没有合并的一处，记在这里免得后人重新翻案。** 就绪度审计说 pin-input 的 `onValueComplete`、
  editable 的 `onValueCommit`、slider 的 `onValueChangeEnd` 是「三个名字表达同一语义」，
  逐条读过源码后判定不成立：`onValueComplete` 是「每格都填满的那一刻」（值的形状谓词），
  `onValueCommit` 是「提交那一刻」（用户显式确认），`onValueChangeEnd` 是「一次操作结束」
  （手势结束，splitter 的 `onSizesChangeEnd` 用的是同一套）。三件不同的事，合并会让 API 更差。

- e788896: Select 支持多选，选中值由单值改为集合，公开 API 破坏性变更。

  多选打开方式是 `multiple`：点中条目即在集合里增删该项，列表不收起；单选行为不变，只是选中值
  的容器形状统一成了数组（单选恒为长度 ≤ 1）。

  迁移点：

  - `SelectValueChangeDetails.value` 由 `string | null` 变 `string[]`。原先判空写 `details.value === null`
    的，改判 `details.value.length === 0`；取单选值写 `details.value[0]`。
  - `SelectApi` 的 `value` 与 `valueText` 由单值变数组，两者逐项对应；`setValue` 签名变
    `(next: string | string[]) => void`，裸串按单选简写处理；新增 `multiple`。
    想拿「显示成什么字」不必自己拼，用 `displayText`：有选中取选中项文本（多选按半角逗号加空格连起来），
    否则取 `placeholder`。
  - Vue 默认插槽暴露的 `value` 与 `setValue` 随之变化；`update:value` 的载荷由单值变数组，
    因此 `v-model:value` 绑定的变量类型要一并改。`value` / `default-value` 两个 prop 仍接受裸串与 `null`。
  - WC `value-change` 事件的 `detail` 由 `{ value: string | null }` 变 `{ value: string[] }`；
    新增 `multiple` 属性。`value` 属性只递得进单值，多选集合请写 property。
    表单影子 `hidden-select` 不再写 `value`，选中态一律由 `option` 的 `selected` 表达（多选时开原生
    `multiple`）—— 靠读 `hidden-select.value` 反查选中项的代码要改成读 `selectedOptions`。

- d0202b2: **选择态一族（table / tree / transfer）的选中集合统一叫 `selection`。** 三个组件表达的是同一件事，
  却各叫各的：table 是 `selection`、tree 是 `selectedValue`、transfer 是 `selected`。1.0 之后 prop 名
  就是公开 API，趁 alpha 一次改完，不留别名。

  三家统一为 `selection` / `defaultSelection`，回调仍是 `onSelectionChange`，载荷字段一律 `{ value }`
  （全库同类载荷都用 `value`，transfer 的 `{ selected }` 是唯一破例）。

  迁移点：

  - tree：prop `selectedValue` → `selection`、`defaultSelectedValue` → `defaultSelection`；
    `TreeApi.selectedValue` → `selection`、`setSelectedValue` → `setSelection`；
    机器事件 `SELECTED.SET` → `SELECTION.SET`；Vue 的 `v-model:selectedValue` → `v-model:selection`；
    WC 的 `el.selectedValue` → `el.selection`、`el.defaultSelectedValue` → `el.defaultSelection`。
  - transfer：prop `selected` → `selection`、`defaultSelected` → `defaultSelection`；
    载荷 `TransferSelectionChangeDetails.selected` → `value`；
    `TransferApi.selected` → `selection`、`setSelected` → `setSelection`；
    机器事件 `SELECTED.SET { selected }` → `SELECTION.SET { value }`；
    纯函数入参与 `TransferMoveInput` / `TransferMoveResult` 的 `selected` 字段 → `selection`；
    Vue 的 `v-model:selected` → `v-model:selection`，默认插槽载荷 `selected` → `selection`、
    `setSelected` → `setSelection`；WC 的 `el.selected` → `el.selection`、
    `el.defaultSelected` → `el.defaultSelection`。
  - table 本来就是这套名字，不变。

  三者的语义各不相同，改的只是名字：table 的 `selection` 可以是 `'all'`，tree 分单选/复选，
  transfer 的 `selection` 是两侧的勾选集合，与「已搬到右侧」的 `value` 是两回事。

- 5a1aedd: 轻提示与通知分家：新增 notification，toast 收窄成操作反馈，toaster 删除。

  原先 toast 一个组件担了两件事——「用户刚点了一下，告诉他结果」和「系统主动推来一条消息」。
  两者的信息量、停留时长、落位习惯、谁触发都不一样，混在一起的结果是标题加正文两层文本、
  九宫格落位、堆叠上限这些只有后者需要的东西全压在轻提示上，而轻提示自己反倒要靠一个
  额外的容器组件才能用起来。

  **通知（新增）**

  ```vue
  <XhNotificationRoot v-slot="{ create, dismiss }">
    <XhNotificationGroup>
      <template #default="{ item }">
        <XhNotificationItem :id="item.id" :title="item.title" :description="item.description">
          <XhNotificationItemIndicator />
          <XhNotificationItemTitle />
          <XhNotificationItemDescription />
          <XhNotificationItemCloseTrigger />
        </XhNotificationItem>
      </template>
    </XhNotificationGroup>
  </XhNotificationRoot>
  ```

  队列与卡片是同一个组件的两层：`root`（队列的作用域包装）/ `group`（某个位置上的那一摞，也是 `role=region` 的地标）/ `item` 起是单条卡片。
  九宫格落位、`max` 上限、同 id 就地改写、逐条计时与暂停都在这里。
  Web Components 侧是 `<xh-notification>` 与 `<xh-notification-item>`。

  单条卡片的生命周期复用 toast 那台机器——「会自己消失的卡片」这一行为与消息来源无关。

  通知另有命令式的 `createNotificationService`：推送连接的回调、后台任务的收尾、
  拦截器里的一条系统消息，调用点都在组件之外，让它们各自去找一份队列上下文并不现实。
  队列要长在页面结构里（通知中心那一栏自己排版）时用组件形态，两者不共享队列。

  **轻提示（收窄）**

  - 解剖去掉 `description`：一次操作的结果一句话说得完，说不完的那是通知。
  - 新增 `group` 部件：同时在场的几条叠成一摞。这一摞由全局服务渲染，没有对应的容器组件——
    反馈落在哪儿是整个服务的口径，不该让每个业务页面各挂一份容器再各自决定。
  - `createToastService` 的队列改为服务内部私有，`info` / `success` / `warning` / `error` /
    `loading` / `create` / `update` / `dismiss` / `dismissAll` 签名不变，调用点零改动。
    服务选项新增 `placement`（默认 `top`）、`max`（默认 5）、`gap`。

  **破坏性**

  - 删除 toaster：`XhToasterRoot` / `XhToasterGroup` / `useToaster` / `<xh-toaster>` /
    `connectToaster` / `toasterMachine` / `toasterAnatomy` / `@xihan-ui/styles/toaster.css` 等
    一并移除。组件树内的通知队列改用 notification，命令式轻提示继续用 `createToastService`。
  - toast 删掉 `description` 部件与 `getDescriptionProps`；`<xh-toast>` 的 `description` 属性同时移除。
    机器上的 `description` prop 保留——notification 的卡片复用同一台机器。
  - `ToastOptions` / `ToastRecord` 不再带 `placement`：轻提示的落位归服务，不逐条各去一处。
  - 覆盖槽 `--xh-toaster-inset` / `--xh-toaster-layer` 改名为 `--xh-notification-inset` /
    `--xh-notification-layer`；`--xh-toast-description-*` 随部件一起移除。

### Minor Changes

- 906b712: 真机 axe 扫出的无障碍缺陷逐条修，并把三个模态补进扫描名单。

  **dialog / drawer / image-viewer 此前从没被真机 axe 扫过**：它们的 presence 模型与共享套件对不上，各自单开了一份 WC 规格，因而不在扫描名单里——而焦点陷阱、`aria-modal`、背景 inert 恰恰最该在真浏览器里验。补进名单后三者全绿。

  同一次扫描照出四类既有缺陷：

  - **side-nav 折叠成图标栏后，行按钮与链接没有可及名**（critical + serious，14 条）：皮肤把 `branch-text` / `link-text` 整个 `display: none`，可及名随之归零——读屏用户在折叠侧栏里完全不知道每一项是什么。改成仓内既有的视觉隐藏配方（文字仍在无障碍树里），可及名恒等于可见文本，不必再让连接层去猜名字，也不会覆盖作者自己写的 `aria-label`。
  - **side-nav 的 `ul` 直接装 `a`**（serious，19 条）：Vue 适配器早就偷偷包了一层没登记的 `<li>`。把它提成正式的 `item` 部件（解剖 / connect / meta / 两个适配器 / 套件 / 示例同步），与同族的 breadcrumb、anchor、navigation-menu 一致。
  - **有值时下拉钮被藏掉**（date-picker / time-picker / combobox）：清空钮的互斥契约此前让「清空钮顶替下拉钮」，但这三家的 `trigger` 是打开浮层的那颗按钮而不是装饰箭头——藏掉它，鼠标用户在有值之后没有入口，浮层收起时的焦点归还也会落到隐藏节点上，键盘用户当场丢失位置（真机里 Escape 后焦点掉到 `body`）。改为只有纯装饰的 `indicator` 才让位（select / cascader / tree-select 那三家），这三家的清空钮与下拉钮并排显示。
  - select 的隐藏原生 `select` 在派生用例里被插了两份，第二份没有接线因而没有可及名——套件的 fixture 助手补幂等判断。

  `data-name` 这类写成常量再当计算键用的属性，此前公开面采集器的正则扫不到，基线漏登记；采集器补上常量形态。新增 `check-release-tag`：标签写的版本号必须与 changesets 的 pre 模式对得上，否则打 `v1.0.0` 却发出 `1.0.0-alpha.N`、或退出 pre 后打 `v1.0.0-rc.1` 直接占掉 `latest`。

- e12e337: 日历可以并排展示连续几个月，date-picker 的区间选择默认就是两个。

  区间的起止常常跨月，只有一个面板就得「点起点 → 翻页 → 点终点」，翻的时候还看不见起点在哪。
  两个并排是这类选择器的通行做法，也是这次补上的。

  - **calendar 新增 `visibleCount`**（默认 1）与 **`panels`**：一个锚点铺出 N 个连续月，
    翻页只动锚点、整窗一起走一个月，不是各翻各的。跨年自然接上（12 月的下一个面板是次年 1 月）。
  - **`getGridProps` / `getHeadingProps` 收面板下标**，每个面板一份标题 id，网格各由自己那行标题命名。
    不给下标即首个面板，旧调用一字不改。
  - **`CalendarCellProps` 多一个 `index`**：同一天会同时出现在两个面板里（8 月末那几天也铺在 9 月首行），
    「是不是本月」只有连着面板一起看才判得出来。
  - **往后翻的边界按整窗算**：新露出来的是窗口末尾再往后一个月。单面板时与从前逐字一致。
  - **date-picker 新增 `visibleCount`**，缺省单选 1、区间 2。
  - 皮肤只在 `content` 直接摆了两张日历时才横排（`:has`），并给第二张起画一道左分隔线——
    `showTime` 那套结构里 content 的直属子节点是作者自己的包裹块与确认行，无条件横排会把它们并到日历旁边去。

  旧字段 `weeks` / `visibleMonth` / `headingLabel` 保留，恒指首个面板。

- ff84a16: 日历补上按月 / 季度 / 年 / 周挑，并修掉多面板下的两处硬伤。

  **面板粒度 `view`**（`day` 默认 / `month` / `quarter` / `year`）

  格子的值一律是「那段时间的第一天」的 ISO 串，不另立一套值形态——min/max 比较、区间逻辑、
  不可用判定、表单出口于是全都原样复用。点 Q3 落的就是 `2026-07-01`。

  - 月面板一年 12 格、季度 4 格、年面板一页十年（两端各带一格邻十年，与日视图带邻月同一套做法）
  - 一页翻多久跟着视图走：日 1 个月、月与季度 12 个月、年 120 个月；翻页边界同样按整页算
  - 标题按 locale 出：`2026年8月` / `2026年` / `2020年-2029年`
  - 网格上多一个 `data-view`，皮肤据此换排布（月与年 3 列、季度 4 列）；日视图一个字没动

  **周选 `weekSelection`**：点任意一天落的是它所在的整整一周（两端一起给），周首日随 locale。
  只在 `view=day` 且区间模式下生效，其余情形照旧只落这一天。

  **修：点第二个面板里的日子会整窗往后翻一页**

  视窗起点此前直接由聚焦日反推，于是点右边那个面板 → 聚焦日落到下个月 → 整窗跟着走，
  看着就像「点一下翻一页、根本选不中」。现在视窗是独立的浏览位置，只在聚焦日走出视窗时
  才挪过去，挪到刚好把它露出来的那一端。

  **修：浮层展开后指针那条路没有出口**

  上一版把触发钮变成可选部件后，点输入行只能展开、不能收起——而段位里敲出来的值又不触发
  「选完即收」（那时人还在打字），于是浮层关不掉。现在点输入行是开合对称的，段上按 `Enter`
  也收起（`Alt+ArrowDown` 展开的对偶）。

- a55c76e: 日历补上快速翻年、周选整周预览，日期示例按粒度重整。

  **« / » 快速翻**：新增 `prev-year-trigger` / `next-year-trigger` 两个可选部件（不写即不渲染），
  步长跟着视图走——日视图一年，月与季度十年，年视图一百年（它的 `‹ ›` 本来就走十年，
  大步得更大才有用）。边界与 `‹ ›` 各判各的：上界卡在今年之内时，下一页还翻得动、整年跳出去就按不动了。

  **周选悬停整周亮**：`weekSelection` 下指针扫过哪一行哪一行整整七天一起亮，与点下去的结果对得上。
  此前沿用的是「起点 → 悬停点」那一段，一格一格拉出来的区间在周选里讲不通。不开周选时照旧。

  **示例重整**

  - 天 / 周 / 月 / 季度 / 年归拢成一个「五种粒度」示例，一套结构走完
  - 「区间选择」补齐五种粒度，都是并排两页
  - 删掉旧的「按月选择」——它是 `view` 出现之前手搓的一版面板（拿 `XhButton` 拼的），
    与新的 `view="month"` 长相不一致；它想演的「输入行只留年月两段」并进新示例，
    按年挑就只留年那一段

- a19bbaa: 级联选择补空态兜底：新增 empty 部件，搜索无候选或 collection 为空（根列没有条目）时露面，其余时候带 hidden。

  - headless：`getEmptyProps` 管空态占位的露面与收起；`getSearchListProps` 无候选时带 `data-empty`，`getContentProps` 根列没有条目时带 `data-empty`；新增 `translations` prop（`empty` / `noMatch` 两键，默认英文）与 api 上并入默认后的完整一份。
  - vue：`XhCascaderContent` 自动补渲空态占位，`empty` 插槽可换内容，缺省文案按视图取无匹配或无数据；`translations` prop 接入全局 `provideXhConfig` 注入点（`translations.cascader`）。
  - web-components：新增可缺省的 `empty` 部件，元素代管其 hidden，文案归作者。
  - styles：空态占位居中排版（`--xh-cascader-empty-min-h` / `--xh-cascader-empty-p` / `--xh-cascader-empty-fg` 可覆写）；无候选时候选列表不再占位，根列没有条目时空列让位。

- ea78591: checkbox 与 switch 能进 HTML 表单了。表单字段组件从 18 个变成 20 个，五个缺口清完。

  **先纠正一条我此前记错的约束**：我曾把这两个记为「要单独一轮，因为 HTML 内容模型禁止 button 有
  交互后代」。查规范后不成立——interactive content 的定义里 `input` 那条写的是「**type 属性不处于
  Hidden 状态时**」，所以 `<input type="hidden">` 不是交互内容，放进 `<button>` 里是合法的。
  DOM 不必重构，与 color-picker、combobox 同一条路。

  - 新增 `hidden-input` 部件、`name` 与 `value` 两个 prop（`value` 缺省 `'on'`，与原生一致）。
  - **勾上才带 `name`**：没勾就整条不参与提交，这是原生复选框的语义。
  - **半选按未勾处理**：原生里 indeterminate 只是外观，提交与否看 `checked`。
  - Vue 侧由组件自己渲染（单体控件没有子部件插槽，作者递不进来），**给了 `name` 才有这个节点**——
    没给就与从前逐字节相同。WC 侧照旧由作者写 `data-xh-part="hidden-input"`。

  **两者的重置走转移而不是写 context**：它们的值就是机器状态（`on` / `off` / `indeterminate`），
  没有值 cell 可 reset。`FORM.RESET` 因此是一组带守卫的转移，受控时只发意图、非受控才真的转过去；
  已经停在默认态就不白发一次通知。

  如实记一处限制：`onCheckedChange` 的载荷刻意只有布尔（「用户交互的落点只可能是全选或全不选」），
  表达不了半选。所以回落点是半选时状态照常转、通知不发；受控且默认半选的组合因此拿不到重置。
  不为这一处去改已公开的载荷类型。

- 089db90: 清空 / 关闭 / 移除按钮收成四类契约，`check-clear-trigger` 门禁固化。

  **内嵌清空钮**（cascader · tree-select · combobox · date-picker · time-picker · text-field · tags-input · select，以及新增部件的 popselect · date-field · time-field）统一为：`tabindex=-1` 不占 Tab 位但**不再 aria-hidden**——读屏按 `aria-label` 找得到它，文案统一走 `translations.clearTrigger`（缺省 `'Clear'`；select 的 `clear` 键改名）；pointerdown 不夺焦，点完发 `VALUE.CLEAR` 并把焦点送回宿主（trigger / input / 第一段）；没值就 `hidden`，不再同时打 `disabled`/`data-disabled`、皮肤也不再留一颗永远看不见的灰钮；尺寸与圆角统一为 `var(--xh-<c>-action-size, var(--xh-control-action-size))` / `var(--xh-<c>-action-radius, var(--xh-shape-control))`——text-field 此前与输入框等高、select / tags-input 按指示符尺寸走 pill，`--xh-text-field-clear-*` / `--xh-tags-input-clear-*` / `--xh-select-clear-*` 槽改名 `action-*`；互斥一律由 connect 在被让位的部件上打 `data-clearable`、皮肤一条 `display: none`——select 去掉了 `:has()` 让位与 `:hover` 才显形（触屏此前根本看不到清空钮），清空钮改为 trigger 的兄弟并排（`--xh-select-control-gap`）。

  **键盘清空**：select · cascader · tree-select · popselect 此前没有任何键盘清空路径。现在焦点在 trigger、有值且可编辑时 **Delete 清空全部、Backspace 单选清空 / 多选去掉最后一个**，键盘表与一致性套件同步。

  **select** 补 `readOnly`（浮层照常展开、值改不动、清不掉）与 `VALUE.CLEAR` 事件（`api.clear()` 不再借 `VALUE.SET []`）；Vue 的 select / combobox Root 新增 `clearable`（缺省 false）决定 collection 自动渲染树是否带清空钮——combobox 此前无条件渲染，示例已补 `clearable`。

  **独立动作钮**（file-upload · signature-pad）：file-upload 的 `api.clearFiles()` 改名 `clear()`、`translations.clearFiles` 改名 `clearTrigger`；列表为空时不再原生 disabled（清完焦点会掉回 body），只打 `data-empty` 压淡。

  **浮层关闭钮**（dialog · drawer · popover · tour · toast · alert · floating-panel · image-viewer）统一 `var(--xh-<c>-close-size, var(--xh-control-h-sm))` / `var(--xh-<c>-close-radius, var(--xh-shape-control))`，dialog / drawer / popover / tour 补上使用者槽；image-viewer 保持 `--xh-control-h-lg`（全屏看片的 chrome 钮按触控靶走）但圆角归 control。**标签内移除钮**（tag · tags-input item · select tag）尺寸基准 `--xh-control-indicator-size`、圆角 `--xh-shape-inset`；行级删除钮（file-upload item · dynamic-input）按 `--xh-control-action-size` / `--xh-shape-control`。

  四类按钮都补了 `:active` 按压反馈（`--xh-motion-scale-press`），27 处登记进 `check-press-feedback`。

  `--xh-select-clear-*` / `--xh-tags-input-clear-*` / `--xh-text-field-clear-*` 共 20 个槽名变更是公开面删减，基线已推。

- 72dc39c: color-picker 能进 HTML 表单了。

  此前它既没有 `name` prop 也没有表单影子——放进 `<form>` 里提交，`FormData` 里没有这个字段。
  同仓 11 个组件早就做全了这件事，它是缺口之一。

  照仓内既成的形状补：新增 `hidden-input` 部件（`type=hidden`，排在解剖末位）、`name?: string` prop、
  `ColorPickerApi.getHiddenInputProps()`。影子产出的属性恰好五条——parts 属性、`type`、`name`、`value`、
  `disabled`——`type` 必须排在 `value` 前（改 type 会重置输入的值），`name` 不给就整条不产出、这份输入
  不参与提交，禁用时带原生 `disabled` 不提交值，只读照常提交。

  **这是纯增量**：影子是作者自己写的可选部件（Vue 侧新增 `XhColorPickerHiddenInput`，WC 侧新增
  `::part(hidden-input)`），不写它就不存在，既有 DOM 与皮肤选择器一个字节不变。

- a7e8755: combobox 能进 HTML 表单了。

  此前它既没有 `name` prop 也没有表单影子——放进 `<form>` 提交，`FormData` 里没有这个字段。

  **形状照 tree-select，不另起一套**：单个 `hidden-input` 部件（`type=hidden`，排在解剖末位），
  多选按逗号拼成一串。同为多值浮层选择器的 tree-select 已经是这个形状，combobox 换一种（比如
  一值一个影子输入、或隐藏 `<select multiple>`）会凭空造出第二套约定。

  如实记一笔：逗号拼串对含逗号的值不可逆，也不是原生的多值 `FormData`（`name=a&name=b`）。
  这是 tree-select 已有的性质，要改得两个一起改，是另一件事。

  纯增量：影子是作者自己写的可选部件，不写它就不存在，既有 DOM 与皮肤选择器一个字节不变。
  判据也按这个形状加——只在本用例的 fixture 里挂影子，其余用例的 order/counts 一条没改。

  **顺带被门禁逼出来的一件事**：加了 `name` 之后 `check-form-reset` 当场变红——带 `name` 就是表单
  字段，就必须认表单重置。combobox 因此一并接上了 `FORM.RESET`：值与输入串是两条独立受控轴各判各的，
  高亮锚点一并清（它指向的条目可能已被过滤掉）。表单字段组件从 17 个变成 18 个。

- 1461cec: 段位改成可自由拼装的小块，新增季度、周、上下午三块。纯函数层先落地。

  此前段集是一条固定阶梯：`granularity: day | hour | minute | second` 一对一映射出段集，
  年月日是硬编码必有的，时分秒往后追加。于是「只要年 + 季度」「只要年 + 周」「只要时分」
  这类组合压根表达不了——不是缺格式化，是段集不可组合。

  现在段集是一份有序清单，作者要哪几块写哪几块：

  ```
  ['year', 'quarter']                      → 2026 - Q2
  ['year', 'week']                         → 2026 - 33周
  ['hour', 'minute']                       → 14 : 30
  ['year','month','day','hour','dayPeriod'] → 2026-08-17 09 上午
  ```

  **值的形态不动**，仍是 ISO 日期（时间）串。季度与周不另立值形态，各自派生：
  季度 n 是那一季的头一个月，周 n 是那一周的周首日（锚点取 1 月 4 日——ISO 规定第 1 周必含它）。
  缺的粗段按「那一段的头」补，于是「只有年」得到 1 月 1 日、「年 + 季度」得到那一季的头一天，
  与面板那边落的值一致。min/max 比较、区间两端、表单出口因此全都原样复用。

  互斥有两处，都是同一个量被两种写法同时指定：季度与月、周与日。两边都写时留细的那个
  （月胜季度、日胜周）——细的表达力更强，粗的本就能由它推出来。

  上下午自己不带独立的量，只改写小时（12 AM 是 0 点、12 PM 是 12 点），因此不计入「填齐了没有」。

  这一笔只动纯函数层（`date-field.blocks.ts`，27 条测试覆盖归一、互推、往返一致与脏值兜底），
  连接层与两个适配器还没接上——`granularity` 那条路一字未动，现有行为完全不变。

- f1b2c16: date-picker 补上 `defaultFocusedValue`，决定展开时先落在哪一页。

  日历一直有这个 prop，date-picker 没往外露：它的聚焦日单元格默认值写死为 `null`，只能退回首个选中值、再退回今天。没有初始值又想让面板先停在某个月（报表默认看上个月、排期表默认看下个月）此前没有出口。

  补上之后三路收口不变：写过的聚焦日 → `defaultFocusedValue` → 首个选中值 → 今天。表单重置回到 `defaultFocusedValue`，与其余 `default*` 一致。Web Components 那侧是 `default-focused-value`。

  顺带说明一处已有的误用：`defaultFocusedValue` 此前不是 date-picker 的 prop，测试里写了也不生效，那几条其实是靠「今天」恰好落在同一个月才通过的。现在它们真的按写的那一天算。

- 7f8021e: 日期区间的框选改成逐行横杠，面板数按区间跨不跨页现算，面板号写在日历上一处即可。

  **区间底色画成了一整块实心方块。** 底色铺在格子的背景上，格子上下的内衬也算背景区，
  而行与行之间没有间距——七月一整月被选中时，五行底色首尾相接连成一个大方块，
  两端那两枚圆点像是被按在方块上，看不出区间是一天一天连起来的。

  底色改由格子的 `::before` 铺：横向铺满格子，相邻两格接成一条；纵向收在格子内衬里，
  行与行之间留出 4px 空当。每一行的行首与行尾各自收圆，跨周的区间于是是一行一条两头圆的横杠。
  摆了周序号格的行里，行首那一格排在周序号后面，圆角跟着落到它身上。

  **两端那一格只铺半格**，另外半格由选中圆片占满：区间收在圆点上而不是收在格子边上。
  起止落在同一天时两条一起生效，底色宽度归零，只剩那枚圆点。

  **邻月的日子不再吃区间底色与选中圆片。** 并排两张面板里同一天会各出现一次
  （7 月 31 日既在七月的末行、也在八月的首行），两张都画就成了两个端点、两段底色。
  邻月的日子回到「压暗的数字」这一档。

  **粗粒度视图的邻月判定修正。** 月/季度/年三档里格子的值是那一段的第一天，与面板起点比月份恒不相等，
  于是除首格外整页都被判成邻月、整页压暗。这三档改用网格自报的 `inView`。

  **区间默认铺几个面板改成现算**：已选的两端落在同一页里就一张，跨页才并排两张；
  只落了一端（还在挑）时仍按两张算。日历同时恒渲染六行（新 prop `fixedWeeks`，默认开），
  并排的两张面板等高，翻页时浮层高度也不再跟着月份变。

  **面板号写在 `XhDatePickerCalendar` 上一处即可**：新增 `index` prop，面板内的
  `Heading` / `HeadingYearTrigger` / `HeadingMonthTrigger` / `Grid` / `Cell` 不写就跟着它走，
  自己写了仍按自己写的算。此前这五个部件各要写一遍，漏掉任何一个都会静默落到面板 0——
  两张面板显示同一个月份、第二张面板的邻月判定整片错位，都是这么来的。五个 prop 一并兼收字符串。

  **快捷选项列的高度由并排的日历给。** 此前这一列按内容收、上限写死一档，
  右侧那道分隔线只画到最后一条选项，比日历矮一截；它与旁边那张日历之间也补上了与两张日历之间同样的空当。

- e2292bf: date-picker 与 time-picker 补上三条视觉轴：`variant` / `tone` / `size`。

  这两个组件此前是全仓仅有的两处「有输入行却没有形态轴」——同一张表单里，
  文本框、数字框、分段日期、分段时间都能换档，唯独这两个换不了，只能靠覆盖令牌硬凑。
  它们各自内嵌的 `date-field` / 分段时间输入早就有三轴，缺的一直是外层这一份。

  轴的落法与全仓一致：三个属性只写在 `root` 上，输入行、日历格与浮层里的列都从那里继承皮肤声明的私有槽，
  所以换一档不必给每个部件各写一条选择器。

  皮肤同步把两份里原先散着的写死值收成私有槽：

  - 尺寸档换 `control-h` / `control-px` / 两档字号（time-picker 还多一个列表格子的内边距）
  - 形态档换底色与两档描边；输入类照例不做实心档——填满一个要往里打字的框，字与底没法同时读
  - 语气只落在聚焦环、段位反白、时间列选中与确认按钮上，正文与日期数字不归它管

  不写这三个属性时一个 `data-*` 都不产出，皮肤走缺省档，观感与之前逐像素一致。

- d0202b2: 开箱默认语言跟随运行时，兜底英文。

  此前是自相矛盾的：i18n 文档明写「内建文案默认是英文」，而日期系的兜底 locale 写死 `zh-CN`（calendar / heatmap / time 三处常量）——开箱就是**英文按钮配中文月份名**，热力图图例还是「少 / 多」。命令式 dialog 的按钮也硬编码着「确定 / 取消」，而那个服务自建 `createApp` 挂在 body 上，根本读不到组件树里的 `provideXhConfig`。

  现在 kernel 提供一条解析链 `resolveLocale(locale, scope)`：**作者显式传的 locale → 全局配置 → 宿主 `navigator.language` → `en-US`**。宿主读取一律经 `config.scope`（SSR 安全）。calendar / heatmap / date-field / date-picker / time 全部接上；`RuntimeConfig.locale` 的 `zh-CN` 兜底同改。

  **行为变更（预期之内）**：默认周首日随之从周一变成周日（`en-US` 口径）——要固定就显式传 `locale` 或 `firstDayOfWeek`。同时修掉一个此前没有测试覆盖的连带 bug：日历的周序号原先取每行**行首**那天算 ISO 周数，注释写着「行首正是周一」；周首日变成周日后，周日在 ISO 里属于上一周，整列周序号会集体少 1——改成取行内第 4 天，两种周首日下都必落在本行覆盖的那个 ISO 周内。

  `TimeProps.locale` 此前是 `'zh-CN' | 'en'` 的窄联合，与全局配置的 BCP 47 `locale` 对不上：配 `de-DE` 会让所有非 `'en'` 的语言（含 `en-US`）拿到中文用词。类型放开为 `string`，判据改成 `zh` 前缀匹配，`TimeLocale` 直接删除、不留别名。`HEATMAP_LEGEND_TEXT` 的「少 / 多」改 `Less / More`。

  `createDialogService` / `createToastService` 新增 `config?: XhConfig` 选项——服务在自己那棵子树里 `provideXhConfig` 一次，不造全局单例；按钮兜底改 `OK` / `Cancel`。

  登记未接的两处（都写进了 i18n 文档）：`time-picker` / `time-field` 的 `locale` 只影响小时制推断，接上宿主会让 `en-US` 环境静默翻成 12 时制，属另一条裁决；`heatmap` 的 `firstDayOfWeek` 是独立的 prop 轴，不随 locale 走。

- 0be028c: 抽屉可以挂在页面里的某一块区域上了，`portalContainer` 也不再是个死字段。

  `RuntimeConfig.portalContainer` 自打声明起就没人读过——全部浮层的搬运目标一律写死 `'body'`，
  所以「局部抽屉」根本做不出来。这次两头一起接：

  - **drawer 新增 `contained`**：遮罩与定位层从 `fixed` 换成 `absolute`，只罩住最近的定位祖先而不是盖满整屏。
    `data-contained` 同时落在 root / backdrop / positioner / content 上，页面里那半边与被搬走的那半边都能选到。
  - **Vue 新增 `container`**（选择器或元素）：浮层搬进那个容器，并**隐含 `contained`**——
    一处给定、两件事从它派生，不会出现「搬进去了但还画着全屏遮罩」这种两边各说各话。
    显式写了 `contained` 以显式的为准。
  - **`portalContainer` 真正接上**：`XhConfig` 多一个同名字段，应用级注入一次，
    没写 `container` 的浮层就落到它给的容器里；都没有才落 `body`。
  - **Web Components** 是 Light DOM，作者写在哪浮层就在哪，因此只需要 `contained` 这一个属性来让皮肤按容器画。

  那个容器要自己带 `position`（`relative` 之类），否则 `absolute` 会往上找到别的定位祖先——
  这一条写进了 props 说明与示例。

- 1b7a5f1: 统一性审计收口后的六条遗留项。

  **px 与 rem 按口径归位。** 字号七档 `--xh-font-size-xs…3xl` 从 px 改为 rem（0.75 / 0.8125 / 0.875 / 1 / 1.125 / 1.375 / 1.75rem，根字号 16 时像素不变，使用者改根字号时整套排版随之缩放）；字形与控件几何改为 px：`--xh-glyph-size-sm/md/lg` 16 / 20 / 24px、`--xh-glyph-size-xl…4xl` 32 / 40 / 56 / 72px、`--xh-control-action-size` 24px（compact 20px）、`--xh-control-indicator-size` 16px（compact 14px）；color-picker 的动作钮与色块同样归 px。

  **side-nav 折叠态换枝播退场。** 机器里弹出面板的坐标改为按分支记账（`popoutPlacements`），换枝时旧面板保留坐标、`data-state=closed` 播 `xh-pop-out`，新面板同帧 `open` 播 `xh-pop-in`；此前旧面板的坐标在新枝 OPEN 那一拍被作废，退场瞬时。

  **tree-select 的 Vue Root 补 collection 自动渲染树。** 没给默认插槽且传了 `collection` 时自动铺 label? / trigger / clear-trigger? / positioner / content / tree（分支与叶子递归），新增 `label` prop 与插槽、`clearable` prop（缺省 false）；自动树与手写树 DOM 逐字同构，与 select / combobox 同口径。

  **门禁与测试整洁。** 三道浮层门禁共用 `tooling/scripts/lib/overlay-families.mjs`（名单与核实逻辑一份，各门禁的子集差异写明）；27 处测试里为旧 kernel 缺省桩的 `matchMedia` 删掉（减弱动效探测无 matchMedia 时已一律不减弱）。

- e50a7c9: 复合控件开始响应表单重置。这一版落地机制本身与首个组件 radio-group，其余 16 个随后。

  实测过的缺陷：把本库的控件放进 `<form>`，调 `form.reset()`（或点 `XhFormResetTrigger`），
  显示与提交值都停在用户改后的状态——原生重置只还原原生控件，而这些控件的值攥在机器里，
  没有任何一处监听所属表单的 reset。

  **机制**：认重置的机器在根级声明一条无守卫、无载荷的 `FORM.RESET`，动作只做一件事——
  对若干个 cell 各调一次 `context.reset(key)`，即**重新求一遍那个 cell 自己的 `defaultValue` 表达式**
  再走原来的 `set`。落点因此与 cell 定义是同一份代码，不会各写一份而漂移；受控分支原样保留，
  所以「受控只发意图」是免费守住的。适配器侧只在唯一的机器接入点（Vue 的 `useMachine`）挂桥，
  组件文件零改动。

  一句话：`FORM.RESET` = 「把这个组件变回它此刻挂载会长成的样子」。

  **落点不取挂载时冻结的 `initial`，而是按当下 props 重算**。宿主换了 `defaultValue`（比如切去编辑
  另一条记录）就该回到新的那一份，这与原生 `reset()` 回到「当下的 default」一致。

  **受控且宿主没声明 `defaultValue` 时一动不动。** 这是最要紧的一条：cell 里那句 `?? 兜底` 把
  「宿主声明的默认值」和「组件的空值」烘在同一个表达式里（radio-group 是 `null`、rating 是 `0`、
  tags-input 是空数组）。照直落下去，受控分支会把这个空值当意图发给宿主——重置就从「没反应」
  变成「把宿主的数据抹掉」。`resetDeclaredValue` 把这一步挡住了，并有专门的判据钉着。
  **受控组件要拿到重置，必须显式传 `defaultValue`**，这是本库与「受控 reset 是纯空操作」的分歧点。

  **监听挂在锚点的 root node 上**，不挂在那个 form 上：form 会被条件渲染换掉、组件也会被搬走。
  归属在事件那一刻用 `closest('form')` 现算，因此嵌套表单不会误伤。重置被 `preventDefault` 拦下时
  不动——那时同表单的原生控件也没还原，组件单方面还原会拼出半份默认值。

  无 form、无 DOM、作者没写影子输入三种情形都不需要特别处理：归属判定不命中、服务端根本不挂效应、
  锚点是组件根节点而不是影子输入。

  BREAKING CHANGE: `Bindable` 新增必填成员 `reset()`，`ContextFacade` 新增 `reset(key)`。
  自建 `ReactiveRuntime`（写第三个适配器）的实现方需要补上 `reset`。仓内三处实现已全部跟进。

- 98d7ffe: 其余 16 个表单字段组件全部接上表单重置，并立一道门禁盯着以后新加的。

  现在 17 个带 `name` 的组件——checkbox-group、color-picker、date-field、date-picker、editable、
  file-upload、number-field、pin-input、radio-group、rating、select、slider、tags-input、text-field、
  time-field、time-picker、tree-select——放进 `<form>` 里点重置，都会回到各自的默认值。

  **逐组件不是一刀切**，几处照直做会错的地方分别绕开了：

  - `file-upload` 直写 cell，不走 `FILES.SET`：它的 intake 只在有文件通过校验时才写，空数组是空操作、清不掉列表。
  - `date-picker` 的重置不带 `src`：带了会命中 `closesOnSelect` 顺手收起浮层，或走进区间选择的截断分支。
  - `pin-input` 直写 cell，不走 `commitValue`：默认值是满格时它会白发一次「填完了」。
  - `color-picker` 的锚只在非受控时丢：锚是按值串缓存的色相，值受控时它还对应着宿主那份值，
    丢了会让灰度色的色相塌回 0°——值一个字节没变而色相滑块当场跳。
  - `rating` 一并清悬停缓冲，否则指针悬着会盖住重置后的显示。
  - `editable` 的 `committedValue`（Escape 撤销的落点）跟着值一起写：它的 cell 默认是 `prop('value') ?? …`，
    受控时直接重置会把它停在宿主旧值。
  - `tags-input` 的 `value` 与 `inputValue` 是两条独立受控轴，各判各的。
  - `tree-select` 的展开态不动：它不带 `name`、不参与提交，还原只会多派一次 `onExpandedChange`。
  - 焦点锚点、悬停位置、浮层开合、能力探测这类非表单 UI 状态一律不动——原生重置也不碰它们。

  **新增门禁 `check-form-reset`**：分母从源码扫出来（`*.types.ts` 的 props 里有 `name?: string` 即表单字段），
  不是手写名单——新加一个表单组件它自动进等式，忘了接线就红。豁免要写明理由，理由过期也报错。
  拿改动前的仓库实跑过它有分辨力。

- 1e90ce6: 热力图新增 `palette` 色板轴：`green` / `blue` / `orange` / `purple` / `red` / `gray`，直接按颜色点名色阶满档那一端，三种形态与图例一起跟着走。它是装饰性的一条轴，不是第四条语义轴——与 `tone` 同时写时听色板的，两条都压不过作者自己写的 `--xh-heatmap-ink`；不写时行为与之前逐字一致。

  令牌层随之补上紫色原语 `--xh-color-purple-600`：明度与彩度照 danger 的 600 档，只把色相换成 302。

- 843e17a: json-viewer 补原文视图：`view="text"` 直接出缩进过的 JSON 原文。

  树档是拿来"翻"的——折叠、逐层看结构；而"核对这份报文与后端下发的是不是一字不差"、
  "把它整段拷走"这两件事树档做不到：值受 `maxStringLength` 截断、成员受 `maxItems` 折减，
  分支摘要与把手还带 `user-select: none`，框选拿到的不是原文。原文档就是补这一件事，
  因此它刻意不吃那两个折减选项。

  `api.text` 在两档下都取得到，作者要做"复制原文"按钮时不必自己再序列化一遍。
  序列化与树同源：同一个 `jsonEntries` 排键（`sortKeys` 一样生效）、同一条祖先链判环
  （环落成 `"[Circular]"`，两条不相干分支共享同一个对象照样摊开），
  `bigint` / `undefined` / 函数这些 JSON 没有写法的值退回树上那份文本并按字符串写出，
  整份始终解析得动。

  新增 headless 出口 `jsonText` 与类型 `JsonViewerView`，解剖新增 `text` 部件。
  皮肤与树档共用同一套边框、内衬与高度令牌，两档切过去盒子不跳。

- 8d35702: 动效与浮层口径收口。

  **减弱动效只剩一条通道。** 此前 kernel 的 `RuntimeConfig.reducedMotion` 只读系统 matchMedia、motion 包的 `setMotionOverride` 只有 animate / 滚动 / 数字动画在听，presence 与 stick-to-bottom 感知不到应用级覆盖；无 matchMedia 的宿主两包还给出相反答案（kernel 直接抛 TypeError、motion 报 reduce）。现在 kernel 依赖 motion，`reducedMotion` 缺省即 `resolveMotionPreference() === 'reduce'`（覆盖 ?? 系统偏好），没有 matchMedia 一律不减弱；glyph 转圈、backgrounds、滚动、数字动画全部走同一函数。CSS 侧 `tokens.css` 新增 `:where([data-motion='reduce'])` 块，与 `@media (prefers-reduced-motion: reduce)` 同源生成、逐条相同——作者把 `data-motion="reduce"` 打在任意容器即局部减弱。全局配置加 `motion?: 'reduce' | 'no-preference'`，Vue `provideXhConfig` / WC `<xh-config motion>` 收到即调 `setMotionOverride`。

  **缓动与时长的真源是令牌。** motion 包新增 `durations = { fast, normal, slow }`，`animate()` 缺省与 `@xihan-ui/animations` 的缺省时长都引它；`check-motion-source` 比对 primitive.json 与 easing.ts / durations.ts，值不等即红；`check-reduced-motion-channel` 禁止 motion 包之外再出现 `matchMedia('(prefers-reduced-motion')`。

  **皮肤的 reduce 块归口。** 只在两种情况自写：无限循环动画要整个停掉、有使用者时长槽的过渡要兜住穿透。image-viewer / side-nav / layout 三份纯重复令牌层的块删掉；table 的 `0.01ms !important` 改 `animation: none`；保留的 10 份每块配一份等价的 `[data-motion='reduce']` 规则。animation / transition 不再直引 `--xh-duration-*` 原语：spinner 走 `--xh-spin-duration`，skeleton 走新令牌 `--xh-shimmer-duration`（1600ms）。`check-infinite-motion` / `check-motion-primitives` 守住。

  **浮层的 placement / offset 默认值只有两种语义。** `OVERLAY_PLACEMENT_ANCHORED = 'bottom'`（气泡类）与 `OVERLAY_PLACEMENT_LIST = 'bottom-start'`（列表类）、`OVERLAY_OFFSET = 8` 从 headless 共享导出，各组件的 `<C>_DEFAULT_PLACEMENT` 改为引用它们（tooltip / hover-card / popover / popconfirm / popselect 新增导出常量），所有机器显式传 offset，不再隐式靠引擎兜底；`check-overlay-defaults` 守住。

  **层级覆盖槽齐全、后缀统一。** 22 个浮层族的 positioner / backdrop、toaster、navigation-menu 面板都有了 `--xh-<c>-layer` 槽（缺省仍是 `--xh-layer-*`）；tour / table / heatmap 的 `-z` 后缀槽改名 `-layer`（7 个，公开面变更，基线已推）。

  **进退场对称。** toast 退场位移从 distance-sm 改 distance-md（与进场、与 dialog 一致）；tour 的气泡改用 pop 族，聚光灯补退场；side-nav 折叠态弹出面板补进退场并在 Vue / WC 接上退场租约。

  **navigation-menu 的定位登记变成可验证的。** 三道浮层门禁此前按「anatomy 有 positioner」发现族，它从没被检查过；现在 `SKIN_POSITIONED` 名单要求它没有 positioner、不接引擎、面板由皮肤 absolute 排布，任一条不成立即红。`check-arrow-geometry` 增比对 JS 箭头常量（8·√2 / 8）与令牌（8px 边长 / 8px 圆角）。

- 3c033ca: 通知按卡片重排：左侧类型字形、右上角关闭钮、两列网格。

  它的皮肤是从旧的 toast 卡片逐字搬来的，搬完没人按「通知该长什么样」审过一遍，
  于是留下三处硬伤：

  - **叉掉到了卡片左下方**。`item` 是竖排 flex，而叉上写着
    `align-self: flex-start` + `margin-inline-start: auto`——交叉轴上的 auto 外边距
    会让对齐属性整条失效（flexbox §9.6），`align-self` 那行一点作用都没有，
    叉成了正文下面的第三行。实测它落在距卡片顶 55px 处，卡片因此高出一截。
    三家参考实现（Ant Design / Element Plus / Naive UI）都是绝对定位钉在右上角内衬处。
  - **组件路径下一个类型指示物都没有**。徽记只由服务档的默认模板画，
    12 份示例与所有 Web Components 使用者拿到的卡片，语气全靠起始侧那条 4px 色条承载，
    而它压在卡片底上只有 1.9–2.8:1，`loading` 与 `info` 除颜色外完全同形。
  - **字号比轻提示还小一档**（13px），标题与说明只差 7.7%，两层文字挤成一片。

  现在：

  - 新增 `item-indicator` 部件。作者留空即由皮肤按 `data-type` 画一枚兜底字形
    （info / success / warning / error 各一枚，`loading` 给转圈），
    颜色取 `--xh-_tone-fg`——与 alert 的状态图标同档，压在卡片底上十二组最低 4.08:1。
  - **两列网格**：左列字形、右列标题与说明；叉绝对定位钉在右上角，标题自动让位
    （写法照 dialog / drawer）。起始侧那条语气色条随之删除——三家都没有，
    语气改由字形承载。
  - 卡片宽 320 → 384px（`--xh-overlay-max-w-lg`，与 Ant Design 同值），
    内衬四边 16px，字号回到正文档 14px。
  - 服务档的默认模板改成四个节点平铺（不再套一层皮肤够不着的行容器），
    说明部件恒渲染——`aria-describedby` 是无条件发的，节点缺席就成了悬空引用。
  - 地标 `role="region"` 从 `root` 搬到 `group`。root 是 `display: contents` 的作用域包装，
    量出来 0×0，地标挂在它身上跳过去落不到任何看得见的地方；那一摞才是真盒子。

  顺带补上三处从来没有门禁看管的地方：`check-elevation-role`、`check-press-feedback`、
  `check-clear-trigger` 三份名单都没登记过 notification，眼下合规纯属巧合。

  **破坏性**：删掉 `--xh-notification-accent` 与 `--xh-notification-accent-width`
  两个覆盖槽（色条没了）。另有几个槽的默认值变了：`--xh-notification-w`（20rem → 24rem）、
  `--xh-notification-py` / `-px`（12/16 → 16/16）、`--xh-notification-font-size`（13 → 14）、
  `--xh-notification-gap` 的语义从「行距」改为「图标与正文的列距」（行距另开
  `--xh-notification-row-gap`）。地标从 root 挪到 group，按 `root[role=region]` 写过
  自动化断言的要跟着改。

- b04e182: number-field 新增 `parse` / `format`：千位分隔符、单位后缀这类带格式的数字，现在不用把组件拆开自己拼了。

  `parse` 把显示串读成数（默认 `Number()`，`'12abc'` 判为非法），`format` 把数写回显示串（默认 `String()`）。
  两个方向必须互逆——`format` 出来的串要能被 `parse` 读回同一个数，否则按一下加号值就会漂。

  落点分得很清楚：

  - **`parse` 管所有"读"**：步进、取端点、失焦规范化、`aria-valuenow`、`valueAsNumber`、贴边判定，
    全都从它拿数。读屏念的因此是数，不是那串带逗号的显示文本。
  - **`format` 只管组件自己改写显示的那三处**：步进、取端点、失焦规范化。
    用户正在打字时一律不碰——中途补格式会打断光标位置。

  界仍按数比而不按串比，越界时先夹回区间再补格式。作者的 `parse` 返回了非数按 `NaN` 处理、
  `format` 返回了非串退回 `String(value)`，坏的返回值不会顺着流进后续计算。

- 239eb5d: 浮层箭头改为指向锚点，不再钉死在浮层中点。

  定位结果新增箭头落点：`PositionResult.arrow` 给出箭头中心距浮层起始缘的距离（上下两侧给 x、左右两侧给 y），由调用方在 `PositionOptions.arrow` 里交出箭头的尺寸与让开圆角的余量才计算，不要就缺席。落点算在翻面与挪位之后，两者的位移因此自动带上；锚点落在浮层之外时钳到最近的合法点。

  六个带箭头的浮层（popover / tooltip / hover-card / menu / context-menu / tour）接上这条链路：机器把箭头的量交给引擎，连接层把落点写成内联自定义属性，皮肤消费它、引擎没给时退回原来的居中。此前只要 placement 带 `-start` / `-end` 对齐、浮层比锚点宽、或引擎为避让把浮层挪了位，箭头就指向空处。

  tooltip 的箭头补了 `data-placement`，皮肤的四条侧向规则从挂祖先 positioner 改为挂箭头自己，与其余五个统一。

- 1a36b7e: 省略号能摊开了：折进去的那几页现在有路走到。

  原先省略位是 `aria-hidden` + `pointer-events: none` 的死占位，而 `pages` 序列
  只说「这里折了一段」，说不出折的是哪几页——那几页除了手打跳页输入框没有任何入口。

  分页因此升级成浮层族，新增 `positioner` 与 `content` 两个部件：

  ```vue
  <XhPaginationRoot v-slot="{ pageItems }" :count="2000" :page-size="10">
    <template v-for="item in pageItems">
      <XhPaginationEllipsis v-if="item.type === 'ellipsis'" :side="item.side" />
      <XhPaginationItem v-else :value="item.value">{{ item.value }}</XhPaginationItem>
    </template>
    <XhPaginationPositioner>
      <XhPaginationContent v-slot="{ pages }">
        <XhPaginationItem v-for="p in pages" :key="p" :value="p">{{ p }}</XhPaginationItem>
      </XhPaginationContent>
    </XhPaginationPositioner>
  </XhPaginationRoot>
  ```

  - 新增 `api.pageItems`：与 `pages` 同一串序列，但省略位带着被折叠的那几页。
    `pages` 由它派生，两者的窗口数学只有一份。旧的 `pages` 写法一行不用改。
  - 悬停摊开（`openDelay` / `closeDelay`），**点一下也摊开**——纯悬停会把键盘用户挡在外面。
    Escape 与点外面都能收起（走消解层）。
  - 至多两个省略位，用 `side`（`'start' | 'end'`）区分；同时只开一个，一份定位层就够。
    Web Components 侧由作者在节点上写 `side="end"`，与页码按钮自报 `value` 同一套写法。
  - 浮层 portal 到统一落点，三视觉轴在 `positioner` 上重打一遍。

  **破坏性**：`getEllipsisProps()` 改为收 `{ side }`；省略位从 `<span>` 变 `<button>`、
  不再带 `aria-hidden`。

- 911d0b7: 每页条数控制器随分页一起给了。

  ```vue
  <XhPaginationPageSizeSelect v-slot="{ options }">
    <option v-for="o in options" :key="o" :value="String(o)">{{ o }} 条 / 页</option>
  </XhPaginationPageSizeSelect>
  ```

  用**原生 `<select>`** 而不是再造一个浮层：档位就那么几档，浮层带不来什么，
  却要多接一层定位、消解与键盘；原生控件在 Web Components 侧也一样能用，键盘天然可达。
  不给插槽时按 `pageSizeOptions` 渲染默认档位。

  受控时会把 DOM 的选中项同步回填：宿主不写回的话，用户改过的原生 select 与真正生效的
  档位会对不上，而 vdom 那边没有变化就不会打补丁——这一条两个适配器共用。

- 720cf75: 每页条数从只读 prop 升成真状态。

  原先 `pageSize` 只是个 prop：组件读它算总页数，改档只能由宿主自己写回，
  换档后当前页越界还得宿主自己夹。现在它住进 cell，与 `page` 同一套受控/非受控语义：

  - `pageSize` 给定即受控——**与升级前一字不差**，现有写法一行不用改；
  - 只给 `defaultPageSize` 则由组件自持；
  - 新增 `pageSizeOptions`（缺省 `[10, 20, 50, 100]`，升序去重、每档至少 1）、
    `onPageSizeChange`、`api.setPageSize()`。

  **换档时页码跟着换算，而不是夹取。** 10 条一页看到第 5 页（第 41 条起），换成 50 条一页时
  夹取会给出第 2 页（第 51 条起）——刚在看的那条反而不见了。改为按改档前第一条换算，
  给出第 1 页，第 41 条仍在页内。换算结果天然落在合法区间，不必再夹一次。

  `onPageChange` 报出的 `pageSize` 现在取自当下的档位；非受控改档后它跟着变，
  不再是 prop 上那个陈旧值。

- e31cc0a: date-picker 与 time-picker：点输入行就展开，不必再去点那个小箭头。

  日期和时间多数人是来「挑」的，先点一下框、再瞄准旁边那个 ▾ 才打得开，多了一步没必要的。
  现在点输入行任意处即展开，触发钮随之退成可选部件。

  关键是**不抢焦点**：点段位那一下的用意往往是打字，把焦点搬进浮层就打不了字了。
  所以展开时记下这一轮是从哪儿来的——

  - **点输入行（`src: 'control'`）**：浮层展开，焦点原地留在刚点的那个段位上。
    实现上是把当下的落焦点原样交回焦点域：它一拿到非空落点就认账，
    于是既不搬走焦点，也不会退而去聚焦浮层里头一个可聚焦元素。
  - **触发钮、键盘、命令式入口**：照旧把焦点送进浮层（日期落到聚焦日那一格，时间落到锚点那一格）。

  已经展开时再点输入行不会把它关掉——那时你多半正在编辑段位。
  点清空钮不算展开；禁用时点不开。

  触发钮既然成了可选的，键盘那条入口就不能只挂在它身上：**段上新增 `Alt+ArrowDown` 展开**
  （下拉类控件通用的展开键，段位原本就不认它）。date-picker 挂在 `role=group` 的分段容器上——
  段位属于分段输入那份解剖，keydown 冒上来一样收得到。

- d738f78: `date-picker` 与 `time-picker` 新增快捷选项：给 `presets` 数据就在浮层里多排一列（「今天」「近 7 天」「此刻」这类），点一条整份写进值。新增 `presets` / `preset` 两个部件、`getPresetsProps` / `getPresetProps` 两个产出与两条键盘行；这一列自成一套 listbox 键盘，与日历网格、时分秒那几列互不抢键。

  单日的值就是一条 ISO 日期串，区间用 ISO 8601 的区间写法把两端拼起来（`2026-08-15/2026-08-21`），一个串同时充当这一项的身份。日子由使用者算好传进来——连接层每帧求值，`today()` 放进渲染期会跨零点算出两个答案；headless 备了 `datePickerPresetDay` / `-Range` / `-Month` / `-Year` 与 `timePickerPresetNow` 五个纯函数。

  date-picker 的收起沿用 `closeOnSelect` 那条守卫（区间要两端齐、showTime 仍由确认按钮收口）；time-picker 的快捷选项给的是整份时间，写完即收。

- 93fdcb8: pin-input 新增 `pattern`：每格接受哪些字符可以自己定，不再只有 numeric / alphabetic / alphanumeric 三档。

  `pattern` 收一段正则源码，内部补上首尾锚与 `u` 标志后逐个字符整格匹配——作者写 `[0-9A-Fa-f]`
  就够，不必自己写锚点，代理对（emoji 这类）也匹得上。给了它就盖过 `type` 的准入表；
  写坏了（编不成正则）**退回 `type` 的准入表而不是放行一切**，也不抛。

  敲、粘贴、外部 `setValue` 三条写值的路都过同一份准入表。

  `type` 保留原职：它仍然决定移动端弹哪种键盘。准入放宽到字母时记得把 `type` 一并改掉，
  否则弹的还是数字键盘、那几个字符敲不进来——这一条写进了 props 说明与示例。

- 516bd46: 浮层搬进单一落点，层号与背景失活跟着改口。

  ## 浮层不再原地渲染

  此前 20 个带 positioner 的浮层里只有 dialog / drawer / image-viewer 搬走，其余 16 个
  留在触发器旁边。坐标一直是对的（定位引擎特意处理了「祖先抢走包含块」），坏的是层叠序：
  宿主应用的祖先只要建了层叠上下文——`transform` / `translate` / `scale` / `filter` /
  `backdrop-filter` / `opacity` 小于 1 / `contain` / `will-change` / `position: sticky` /
  定位元素带 `z-index` / `isolation`——浮层的层号就退化成那个上下文里的局部序号，被任何
  上层兄弟盖住。这是库无法从自身约束的：宿主怎么写 DOM 不归库管。

  kernel 新增 `ensurePortalRoot(doc)`，在 body 末尾维护单一 `#xh-portal-root`，
  `RuntimeConfig.portalContainer` 的默认值指向它。Vue 侧 19 个浮层的 positioner
  （tour 连同 backdrop 与 spotlight）一律 Teleport 过去。落点自身一条样式都不写——
  子元素全是 `position: fixed`，不占布局，而任何 `position` / `transform` / `contain` /
  `isolation` 都会平白建出新的层叠上下文，正是要躲的东西。

  WC 适配器是 Light DOM，解剖契约就是「作者写在哪就在哪」，搬不动。改为在浮层展开时
  沿祖先链探一次层叠上下文，命中就投一条诊断，指名是哪个祖先的哪条属性。

  **破坏性**：浮层的 DOM 位置变了。按 `wrapper.querySelector` 之类以挂载根为基准取浮层
  节点的代码要改从 `document` 取。

  ## 遮罩式浮层并到同一档层号

  `--xh-z-drawer` 删除，`--xh-layer-drawer` 与 `--xh-layer-modal` 解析到同一个值。

  原先抽屉 1000 低于对话框 1100，而两者都在同一个栈上下文里，纯靠数字定序：从对话框里
  拉出抽屉时，抽屉连同自己的遮罩一起沉在对话框遮罩底下，用户只看到画面又暗一层、什么都
  没出现，而焦点已经陷进看不见的面板。反方向是对的，所以这是只在一个方向上炸的组合。
  并档之后先后交给 portal 顺序决定，与对话框套对话框的现有行为一致。

  **破坏性**：`--xh-z-drawer` 这个名字没有了。改用 `--xh-layer-drawer`。

  ## 背景失活改走祖先链

  `hideOutside` 此前只遍历 body 直接子元素，判据是「这个子元素包含 target 就整块放行」。
  WC 适配器的浮层长在作者写它的位置，应用只要有一层根容器（`#app` 之类）就会因包含浮层
  被整块豁免——模态对话框身后的整个应用对读屏依然完全可遍历，不认外点关闭的
  `alertdialog` 更是完全可点。改成沿每个 target 到 body 的祖先链逐层罩住其余兄弟。

  `data-xh-inert-exempt` 的语义随之扩大：带标记的元素及其后代不被罩住，**其祖先只递归、
  不整块罩住**。通知队列因此在任意嵌套深度都能保持可点，外点判定也一并豁免（点通知不再
  把模态关掉）。

  ## 其余

  - `--xh-editable-preview-line-height` 删除，改用 `--xh-editable-preview-min-h`：预览态
    原先拿行高冒充高度，实测比同组件的编辑态高 2px，切换时跳一下。
  - tooltip 与 navigation-menu 入层栈，Escape 不再连它们下面的对话框一起关掉。
  - 定位引擎新增 size 中间件，回报可用空间与锚点宽度；菜单族补上高度上限与内部滚动。
  - 包含块判定补齐 `translate` / `rotate` / `scale` 独立属性与 `backdrop-filter`。
  - 滚动锁补滚动条补偿与滚动根探测。

- a41b931: 进度条新增环形与仪表盘两种形态。

  - 新增 `variant` 轴：`line`（缺省，行为逐字不变）/ `circle` / `dashboard`，以及 `canvas`（承载环的 svg）与 `label`（环心那一块）两个可缺省部件。
  - 新增 props：`strokeWidth`（环的线宽，viewBox 单位，缺省 6）、`gapDegree` 与 `gapPosition`（仪表盘的缺口，缺省 75 度朝下）、`valueText`（进度不是百分比时给读屏念的那句话）。线宽是 prop 不是令牌——它改的是几何，半径要跟着往里收；线形的厚度仍走 `--xh-progress-thickness`。
  - 环的直径、底槽色、进度色与端点形状走令牌（`--xh-progress-size` / `-track` / `-range` / `-linecap`），几何由连接层算好写进标记，皮肤只上色。

  顺带两处修正：

  - 退化输入不再算成满进度：`max` 不为正或不是数时回落 100，`value` 不是数时按 0 处理（此前 `max=0` 会让进度算成满格）。
  - 线形的长度不再取整：`value=3 / max=8` 由 38% 改为 37.5%，相邻两档不会再看起来一样长。

- 466f143: 新增两个包：`@xihan-ui/motion` 收动效原语，`@xihan-ui/animations` 收现成的动效。

  动效的东西原先散在三处：缓动表与减弱动效探测在 `behavior`，补间与帧循环在 `headless/src/shared`，两套缓动的档名和值还对不上。`@xihan-ui/motion` 把它们收成一处，并补上真正缺的两样——解析解弹簧与 Web Animations 的薄封装。缓动从此只有一份来源：CSS 侧的 cubic-bezier 串与 JS 侧的采样函数同名同源。弹簧按阻尼比分三支算沉降时长，与 dt=0.1ms 的四阶龙格-库塔积分逐点对拍。减弱动效在系统偏好之上叠了一层应用级 override，接得上产品自己的"减弱动效"设置项。

  `behavior` 与 `headless` 原样重新导出搬走的名字，公开面一个没少。

  `@xihan-ui/animations` 是建在上面的效果层：11 个进场预设、6 个注意预设、错开起播与文字拆分。一段动画是一份可 JSON 序列化的配方，能存进数据库、由界面下拉切换。减弱动效的降级由 `motion` 统一兜住，这一层不另开通道——降级只影响中间帧存不存在，不影响控制流。

- 24721f4: RTL 下浮层的 `start` / `end` 第一次真的翻过来了。

  皮肤层一直是干净的（108 份皮肤零物理方向属性），坏的是运行时那一半：定位引擎对文字方向完全无感，
  `alignOn` 把 `start` 直接算成物理左缘。于是 RTL 页面里 `placement="bottom-start"` 的浮层仍然贴着
  锚点左缘——而 `start` 在 RTL 里应当是右缘。15 个吃引擎坐标的浮层组件全受影响。

  - `PositionOptions` 与计算层新增 `dir`，缺省 `ltr`。
  - **只改写行内轴**：`top` / `bottom` 两侧的横向对齐随方向翻转；`left` / `right` 两侧的纵向对齐是块轴，
    与文字方向无关，一个像素都不动。这条有单独的判据钉着。
  - 15 个浮层组件把自己的 `dir` 接到引擎；其中 combobox、date-picker、mention、popover、time-picker、
    tooltip、tour 这 7 个此前连 `dir` 接口都没有，一并补上（可选 prop，纯增量）。

  不传 `dir` 与传 `'ltr'` 的结果逐字相同，所以既有用法一个像素都不变。

  仍未做完、如实记账：`Placement` 仍是物理的（`Side = 'top' | 'right' | 'bottom' | 'left'`），
  没有 `inline-start` 这类逻辑关键字；`RuntimeConfig.dir` 仍是死字段，方向还得逐组件传。
  这两件都是加法，不阻塞现在这一版。

- 9548330: 新增 `scrollbar` 组件：自绘滚动条，挂在**任意一个**滚动容器上——表格的滚动盒、虚拟滚动的视口、随手一个 `overflow: auto` 的 div 都行，不必是本组件的后代。此前这套东西焊在 `scroll-area` 里，只有连视口带内容一起交出去的场景用得上。

  解剖 `root` / `track` / `thumb` 三层必需、`corner` 可选（横竖两条同时摆着时写在其中一条里补交叉口，配合 `gutter` 让两条各自让出那一格）；四种露面时机（`auto` / `always` / `scroll` / `hover`）带收起延时；拖滑块、点轨道跳转、RTL 双向换算、滑块像素下限、成段的 `scroll-start` / `scroll-end` 与 `drag-start` / `drag-end` 都在库里。`focusable` 打开后滑块进 Tab 序、报 `role="scrollbar"` 与三个 `aria-value*`，方向键 / 翻页键 / Home / End 可用；缺省不进 Tab 序也对读屏隐藏——滚动本身由滚动容器报，同一件事没必要报两遍。触屏（粗指针）上默认交给原生滚动，整条不画并带 `data-native`，`forceVisible` 打开才画。收起不再打 `hidden`，而是 `data-state=hidden` 由皮肤淡出（`visibility` 随退场播完才收），露出同样淡入；根上另有 `data-hover` 标指针在不在这一片。

  **`scroll-area` 改由 `scrollbar` 组装。** 滚动区不再有自己的机器：它是视口加两条 scrollbar——`scrollbar` 角色节点是那条滚动条的挂载点、同时充当它的根，里面照 scrollbar 的写法摆 `track` / `thumb` / `corner`（戴 `data-scope="scrollbar"`），显隐、拖动、键盘、几何、触屏原生、淡入淡出全是 scrollbar 那一套，两个组件共用一份滚动条。Vue 新增 `XhScrollAreaTrack`；交叉口 `corner` 改写在竖条的挂载点里，两条都显形时才露；`scroll-area` 新增 `size` / `forceVisible`；视口的占道改打在视口自己身上（`data-lane-vertical` / `data-lane-horizontal`），不再依赖 `:has()`。原 `--xh-scroll-area-thumb-*` / `-bar-*` / `-corner-bg` 那几个槽随之归到 `--xh-scrollbar-*` 名下；`scrollAreaMachine` / `ScrollAreaSchema` / `SCROLL_AREA_*` 导出不再有，连接层改收两台 scrollbar 机器与 props（`scrollAreaScrollbarProps` 给出每台的 props）。挂了自绘滚动条的容器带 `data-xh-scrollbar`（挂在它身上的条数），皮肤据此藏掉原生滚动条的外观——表格放进滚动区即可滚（吸顶表头与吸附列钉在视口上），虚拟滚动的视口给个 id 用 `controls` 挂上即可。

  滚动容器换了会自动把监听挪过去（`scrollable` / `controls` 指向另一个节点、或条件渲染的容器重建）；查不到时投一条 `scrollbar.missing-scrollable` 诊断，不静默，容器后到时调一次 `api.measure()` 即接上。容器里内容长短变了会自动重量（`MutationObserver` 盯着子树，一拍内合并成一次），量不到的场合另有 `api.measure()`。

- abe790b: 滚动条新增 `scroll-hover` 档，并把它定为缺省档。

  **新增 `'scroll-hover'`**：滚动时露出，指针进入滚动容器或滚动条时也露出；指针占着容器时滚动只重画滑块、不起收起倒计时，指针离开或停手满 `hideDelay` 才收起。它是 `hover` 与 `scroll` 两档显形条件的并集，与那两档一样浮在内容之上——`data-lane-*` 的判据只认 `auto` / `always`，视口宽度一点不减（横条同理不占高度）。

  **缺省档由 `'hover'` 改为 `'scroll-hover'`**：`scrollbar` 与 `scroll-area` 不写 `type` 时都走新档。显形集合是原缺省档的严格超集，没有一条本来看得见的滚动条会消失；占道与否、触屏交给原生滚动那一路都不变。

  **需要跟着改的代码**：对 `ScrollbarType` 做穷尽 `switch` / 映射表的地方要补 `'scroll-hover'` 分支；读 `ScrollbarApi.type` 或 `data-type` 并按值分派的代码会收到这个新值。

  状态机的两个判据改了名：`isHoverType` → `showsOnHover`、`isScrollType` → `showsOnScroll`（原名在新档下会读成谎话）。判据名只在机器内部与文档的「状态机」小节露面，不进公开 API。

  日志的视口那条 `scrollbar-gutter` 收窄到「还在用原生条」的情形：带 `data-xh-scrollbar` 的容器原生条已被藏成零宽，空道对它没有布局作用。没挂自绘条时空道照留，原生滚动条出现与消失仍不推动文字。

- 35c9b65: 四家分段控件（date-field · time-field · date-picker · time-picker）的盒内布局统一。

  **解剖新增 `segment-group`**：包住全部段位与作者写在段间的分隔符。date-field / time-field /
  time-picker 三家新增这个部件，date-picker 已有的分段容器 `input` 改名为它——四家从此同名同职。
  time-picker 的 `input` 仍是段位本身（多实例），语义不动。

  破坏性改动：

  - `date-picker` 的 `input` 部件改名 `segment-group`，不留别名。
    - `getInputProps` → `getSegmentGroupProps`；`DatePickerInputProps` → `DatePickerSegmentGroupProps`。
    - Vue `XhDatePickerInput` → `XhDatePickerSegmentGroup`。
    - WC `@csspart input` → `@csspart segment-group`（作者标记写 `data-xh-part="segment-group"`）。
  - `--xh-time-field-segment-fg-placeholder` → `--xh-time-field-placeholder-fg`；
    `--xh-time-picker-segment-fg-placeholder` → `--xh-time-picker-placeholder-fg`。
  - `--xh-time-picker-column-max-h` → `--xh-time-picker-column-h`（列改定高）。
  - `--xh-date-picker-content-p` → `--xh-date-picker-content-py` / `-px`；
    `--xh-time-picker-content-p` → `--xh-time-picker-content-py` / `-px`。

  作者要把段位与分隔符挪进 `segment-group` 里，清空钮与展开钮留在 `control` 直属：

  ```html
  <div data-xh-part="control">
    <div data-xh-part="segment-group">
      <span data-xh-part="segment"></span>
      <span>:</span>
      <span data-xh-part="segment"></span>
    </div>
    <button data-xh-part="clear-trigger"></button>
  </div>
  ```

  行为与外观：

  - 尾部按钮一律靠框内末端，靠 `segment-group` 的 `flex: 1 1 auto` 顶；
    time-field 清空钮与 time-picker 展开钮的 `margin-inline-start: auto` 删掉。
  - 四家 `control` 的 `gap` / `block-size` / `padding-inline` / `min-inline-size` 逐条同值，
    `gap` 随尺寸档走 `--xh-control-gap-sm/md/lg`。
  - 时间列定高：`time-picker` 的 `column` 与 `date-picker` 的 `time-column` 走 `--xh-viewport-h-sm`，
    两家的快捷选项列同档；两家浮层补上最大高度。
  - 段位内衬统一 `--xh-space-1`；标题不再写 `cursor`；`:focus-within` 一律带 `:not([data-disabled])`；
    time-picker 聚焦时补画聚焦环；图标尺寸随尺寸档走 `--xh-glyph-size-sm/md/lg`。

- bbc3431: select 浮层多出一个底部操作区：「新建」「全选」这类按钮终于有地方放了。

  原来放不进去有两条硬理由，都不是样式能绕的：`content` 既是 `role="listbox"`
  （而 listbox 只许拥有 option 与 group，塞按钮进去是违规），又是那个 `overflow-y: auto` 的滚动容器
  （放进去的按钮会跟着条目滚走）。所以这次把两件事拆开：

  - **`content` 退成浮层外壳** —— 描边、底色、阴影、整体尺寸与键盘收口归它，它自己不滚。
  - **新增 `list` 部件** —— `role="listbox"`、条目的拥有关系、滚动与那个「无锚点时兜底的 Tab 位」全在它身上。
  - **新增 `footer` 部件** —— `list` 的兄弟。因此它既不进列表框的拥有关系，方向键与连打检索也走不到它，
    条目多到要滚时它仍贴在下沿不动。

  **破坏性变更（alpha 期）**：条目现在要写在 `list` 里。

  - Vue：`<XhSelectContent>` 与条目之间加一层 `<XhSelectList>`；底部操作区用新增的 `<XhSelectFooter>`。
    只传 `collection`、不写插槽的那条路由组件自己铺好，一个字都不用改。
  - Web Components：`<div data-xh-part="content">` 里加一层 `<div data-xh-part="list">` 包住条目。
    `list` 已列进 `requiredParts`，忘了写会在诊断通道上报 `wc.missing-part`，不会静默丢掉列表框语义。
  - `trigger` 的 `aria-controls` 随之改指 `list`（它才是那个列表框）。

- 309feb2: DOM 状态属性收成一套词汇（`tooling/scripts/state-vocabulary.json` 是真源，`check-state-vocabulary` 七条判据守住）。皮肤靠这些 `data-*` 选中状态，使用者的全局规则同样靠它们，所以同一含义只留一个名字：

  - **当前项**：`aria-current` 在 data 侧一律配 `data-current`。anchor 的 `data-active`、carousel 指示点 / pagination 页码 / side-nav 链接的 `data-selected` 都改过来；steps 保持 `data-state=current`（步骤族）。
  - **`data-active` 一名三义退役**：展开 / 选中路径上的祖先改 `data-in-path`（cascader 列项、side-nav 分支），滑杆刻度已被越过改 `data-passed`（slider mark / mark-label）。
  - **混合态一个词**：checkbox-group / table 表头 / transfer 列头的组级汇总 `data-state` 从 `all | some | none` 改为 `checked | unchecked | indeterminate`，与 checkbox 同词（`CheckboxGroupCheckedState` / `TableSelectionState` / `TransferCheckState` 的取值随之改）。
  - **显隐**：有开合交互的 tag，`data-state` 从 `visible | hidden` 改 `open | closed`（机器状态名同改，`onOpenChange` 不变）；派生显隐的 back-top 从布尔 `data-visible` 改 `data-state: visible | hidden`。
  - **折叠**：layout 侧栏从 `data-state=collapsed|expanded` 改布尔 `data-collapsed`，与 side-nav / splitter 同写法。
  - **死属性删除**：button 与 infinite-scroll 根上皮肤零引用的 `data-state`；scroll-area / scrollbar 的 `data-hover`（悬停走 `:hover`）。calendar 格子的 `data-focused` 改 `data-focus`。

  退役的四个属性名（`data-active` / `data-focused` / `data-hover` / `data-visible`）与四个 `data-state` 取值（`all` / `some` / `none` / `collapsed`）是公开面删减，基线已推。

- fb97d76: 生命周期相位改走 `data-state`，`data-status` 退回「结果种类」一轴。

  `data-status` 一直同时承载两件毫不相干的事：`result` 报的是**结果种类**
  （404 / 403 / 500 / success / warning / error / info——它没有生命周期，也不会随时间往前走），
  而 `avatar` / `image` / `thread` / `composer` / `file-upload` 报的是**生命周期相位**
  （loading / streaming / uploading / …）。于是使用者写一条 `[data-status='error']`
  的全局规则，会同时命中「加载失败的头像」和「一整页 500 报错」——两义共用一个名字，
  写规则的人必然错一半。

  相位那五家现在改发 `data-state`，取值一个不变（它们本来就都登记在词汇表的 `phase` 族里）。
  `data-status` 在这五家上**再发一个大版本**作为兼容位，下个大版本移除；`result` 的
  `data-status` 不动，此后它是这一轴唯一的含义。

  要做的事：读这五个组件相位的选择器与断言改指 `data-state`，例如
  `[data-scope='avatar'][data-status='loading']` → `[data-scope='avatar'][data-state='loading']`。
  读 `result` 的不用改。

  `check-state-vocabulary` 新增一条判据钉住这条分轴：`data-status` 的取值只许是结果种类，
  过渡期那五家登记在 `state-vocabulary.json` 的 `deprecatedDual` 里，且必须两条一起发——
  只留旧的等于没迁；名单里的组件哪天不再发 `data-status` 了，门禁会提醒把登记删掉。

- f942e75: 表格补列偏好：一份可序列化的状态 + 几个写入口。

  ```ts
  interface TableColumnPreference {
    order?: string[]; // 列序
    hidden?: string[]; // 藏起来的列
    widths?: Record<string, number | string>; // 列宽覆盖
    sticky?: Record<string, boolean | "start" | "end">; // 冻结覆盖
  }
  ```

  `columnPreference` 给定即受控，`defaultColumnPreference` 非受控，
  变更走 `onColumnPreferenceChange`。写入口四个：`setColumnHidden` / `moveColumn` /
  `setColumnWidth` / `setColumnPreference`。

  **存到哪儿归使用者**——存 localStorage、存后端、跟着用户设置同步，都是应用的事；
  把存储通道焊进组件库只会让它绑死一种后端。库只负责把偏好算进生效列。

  三条语义值得单说：

  - `order` 只列一部分也成立：列到的排在前面，没列到的按原顺序跟在后面，
    于是「把某一列挪到最前」不必把全表列一遍。
  - 隐藏列**不占列号**，其余列跟着重排——让它继续占，读屏会报出一个数不到的格子。
  - 前缀列不受偏好摆布：它们是结构性的，由 `prefixColumns` 说了算。

- 9b8a795: 表格补前缀列、树形子行与行号。

  **前缀列**：`prefixColumns: ['index', 'select', 'expand']` 按给定顺序插在最前面，
  并**占住列号**——不占的话右侧所有列的 `aria-colindex` 会整体串位，而这正是使用者
  手工往 `columns` 里塞假列的原因。作者照 `api.columns` 渲染即可，每一项自报 `kind`。
  默认一列都不插，现有用法一行不用改。

  **树形子行**：`TableRowDef.parentId` 指父行。有子行的行不再产出详情行——
  一行不可能同时既展开出子行、又展开出一块详情。`aria-level` / `aria-posinset` /
  `aria-setsize` 从写死的 1 与 2 改成按真实层级给。

  **行号** `api.rowNumber(rowId)`：

  - 平表是**分页全局序号** `(page - 1) * pageSize + 可见序`，翻到第二页不会又从 1 开始；
    `page` / `pageSize` 只用来算序号，不参与切片（切片归调用方或分页组件的 `api.slice`）。
  - 树形是**大纲编号**（`1` / `1.1` / `1.2`），取的是「在父的 children 里的下标」
    而不是可见序：**收起某一枝时，仍在场的行编号一个都不变**。取可见序的话收起一枝，
    其后所有行的号会整体前移，用户看到的是「序号跳了」。

- 902cc49: 不可关闭的标签不再建状态机，挂载开销减半。

  标签的事件只有 OPEN / CLOSE 两个，都从关闭钮或 `setOpen` 来。不给关闭钮时这两条路
  都走不到，状态恒等于 `open ?? defaultOpen ?? true`——一台机器在这里纯属开销，
  而表格一页几十行、每行几个状态药丸就是几百台。

  量过：400 枚标签从 39.1ms 降到 18.3ms，每枚 0.095ms → 0.043ms。

  连接层主体抽成一份，`connectTag`（机器路）与新增的 `connectStaticTag`（快路）
  各调它一次，语义不会漂。受控/非受控两态与机器路逐条一致，包括「受控期间的
  `setOpen` 不许偷偷落进内部值」——那一条只有在宿主把 `open` 撤回 `undefined`
  转非受控的那一刻才看得出来。

- 8d6e450: 整洁度归队（统一性审计的最后一批）。

  **令牌**：dialog / drawer 的宽度档提为 `--xh-overlay-sheet-w-sm/md/lg`（24/32/48rem）与 `--xh-overlay-drawer-w-sm/md/lg`（16/20/28rem），empty-state / result 的图标档提为 `--xh-glyph-size-xl/2xl/3xl/4xl`；`--xh-control-gap-lg` 此前与 md 恒等，改为 space-3（compact space-2）；补 `--xh-fg-warning` / `--xh-fg-info`（与 success 同构）。tokens README 写明 px 与 rem 的口径，以及「单行控件本体的槽一律叫 control」。

  **皮肤**：number-field 的 `--xh-number-field-input-h` 在 control 上用错部件名，改 `--xh-number-field-control-h`；spinner 三档归 glyph 尺寸族、anchor / pagination / steps / composer / menubar 的内衬对齐 control-px 阶梯；back-top / card / float-button / switch / dynamic-input 的阴影补使用者槽；timeline / typography / field / slider 的字面残留改令牌；30 处与令牌同值却不引令牌的兜底改引（15 处登记理由）；checkbox-group / transfer 的指示符字形与 checkbox 同一配方。菜单与列表族的条目高亮只认 `[data-highlighted]`（菜单族此前还并挂 `:focus` / `:focus-visible`）。

  **无障碍**：select 的触发器按 APG select-only combobox 打 `role=combobox` + `aria-haspopup=listbox` + `aria-controls`（popselect 是按钮式弹出保持 button）；image-viewer 触发器补 `aria-controls`；83 处 `aria-hidden` 统一写布尔；iconOnly 按钮没有 `aria-label` / `aria-labelledby` 时开发模式提醒一次（Vue / WC 把作者写在根节点上的可及名转告连接层）。

  **共享配方**：visually-hidden 的 9 条声明收成 headless 的 `VISUALLY_HIDDEN_STYLE`，六份 connect 引它；七份皮肤各自那份必须与 `visually-hidden.css` 逐条一致。

  **门禁**：`check-literal-fallbacks`（兜底字面量与令牌同值即红）、`check-visually-hidden`、`check-tone-contrast`（自算 oklch → WCAG 对比度，六族 × 两主题 26 组配对，1 组已知例外登记理由）、`check-aria-shapes`（aria-hidden 字符串写法 / listbox 触发器角色）；`check-elevation-role` 增「阴影必须带使用者槽」。

- bb47c3d: time-picker 的上午/下午在浮层里也成列：从此点得中，不必回到输入行敲。

  此前 12 小时制下浮层只排时分秒三列，上下午只有输入行里那一段能改——指针用户点开浮层，
  挑完时与分还得把手挪回段上，一次选值走两个地方。

  - 列的单位与分段输入里的段同名同域（新增 `dayPeriod`），恒排在末位、只在 12 小时制下出现；
    两格写 `'00'` / `'01'`，与这一段在 `aria-valuenow` 上报的数同一个域，
    选中比对、写值换算于是全都复用现成的那条路，浮层里挑与段上按 a / p 落到同一个 `setTimeDayPeriod`。
  - 新增 `getItemText`：格子上的文字改由它给，数字列还是格子自己的值，上下午列按 locale 译成
    「上午 / 下午」。两个适配器都改用它填文本，保证同构。
  - 上下午列跟着 min / max 收窄：当前小时翻到另一半天即出界时，那一格不可选（与时列互为对方的裁剪条件）。
    这与段上按 a / p 的处置不同——段上照写只做越界标注，列里则直接裁掉，两条路本来的语义就不一样。
  - 两端那一段的外角与浮层其余列一致；`granularity` 与它无关，`hour` 档也照排。

  `TimePickerColumn` 因此带上了单位的类型参数（缺省仍是全集，写 `TimePickerColumn` 的地方不用改）。
  date-picker 内嵌的时间面板恒为 24 小时制，用新增的 `DatePickerTimeUnit` 把「没有上下午那一列」写进类型里。

  顺带把 `custom-elements.json` 与 `public-surface.json` 重新生成：前者自 number-field 的
  control 部件落地起就没跟着更新过，后者漏了 kernel 的两个子路径入口。

- 0148cf7: 树的节点补一条 `childrenOrientation`：由作者指定「我这一层子节点怎么排」。

  ```ts
  const collection = [
    {
      value: "approval",
      label: "审批中心",
      // 这层全是按钮：横排一行铺完
      childrenOrientation: "horizontal",
      children: [
        { value: "approval:audit", label: "审核" },
        { value: "approval:revoke", label: "撤回" },
        { value: "approval:delete", label: "删除" },
        { value: "approval:export", label: "导出" },
      ],
    },
  ];
  ```

  标了就以它为准，`vertical` 也压得过树级的 `leafOrientation`；没标才退回原来的结构判据
  （`leafOrientation` 加「子节点全是叶子」）。纯新增，现有行为一点不变。

  树级 `leafOrientation` 认的是结构，别处凑巧「子节点全是叶子」的层会跟着一起横过来，
  还会随数据增减变来变去；节点标记落在哪一层，横排就只到哪一层。

  根层不受影响，恒竖排。方向键照旧是层级操作，不随排布方向改写。

- a69cead: 树补一条 `leafOrientation`：末端那一层可以横排。

  只作用于「子节点全是叶子」的那一层——菜单授权里就是按钮那层。一个菜单下十几个按钮，
  横排一行铺完，省掉大量纵向翻找：

  ```vue
  <XhTreeRoot :collection="menus" leaf-orientation="horizontal" />
  ```

  **中间层与整棵树恒是竖排，不提供开关。** 它们承载的是层级本身，横过来层级就读没了。
  判据是「这一层不再往下分」而不是「深度等于几」：同一棵树里各枝深浅不一，
  按深度判会把浅枝的中间层也横过来。

  **方向键不跟着改。** 树上左右是层级操作（收起 / 展开、回父层 / 进子层）、上下走可见行，
  这是 treeview 的规范语义，横排只是排布。

  顺带修一处：叶子行在竖排下会自己补出「箭头那一格」与同级分支对齐，横排下补出来的
  是节点之间的空隙而不是层级，那条规则因此按行盒**所在的那层容器**判定方向。

- e7d404a: 树补 `multiple` 布尔，`selectionMode` 转为它的旧写法。

  `TreeSelectionMode` 只有 `single | multiple` 两个取值，与一个布尔完全等价；而同族的
  `tree-select` 与另外六家（accordion / cascader / combobox / listbox / select / toggle-group）
  表达同一件事时用的都是 `multiple?: boolean`。同一个概念，树上要写
  `selection-mode="multiple"`、下拉树上要写 `multiple`——记不住是必然的。

  树现在也收 `multiple`（Vue 的 prop、自定义元素的 `multiple` 属性、api 上的 `multiple` 布尔）。
  `selectionMode` 保留一个大版本，标为 deprecated；**两者同时给时以 `selectionMode` 为准**，
  与 listbox 的规矩一致——所以已经在用 `selectionMode` 的代码行为一点不变，不必赶着改。

  `listbox` 的 `selectionMode` 不动：它有 `single | multiple | extended` 三个取值，
  不是布尔能表达的。`calendar` / `date-picker` 的同名 prop 同理。

- 4b949c2: 摇树第一次真的生效：只用一个组件不再拖来整个库。

  此前七个库包都是单入口打包，500+ 模块被摊平进一份 `dist/index.js`，`sideEffects: false` 随之失效——
  使用者只 `import { XhBadge }`，打出来的东西和全量 barrel 一样大。

  产物改为保留模块结构（每个源文件一份产物），实测（esbuild 打真实 dist，gzip）：

  | 用例                | 改前      | 改后         |
  | ------------------- | --------- | ------------ |
  | 只用 `XhBadge`      | 168,947 B | **538 B**    |
  | 只用 `XhButton`     | 168,947 B | **1,029 B**  |
  | 只用 `XhDialogRoot` | 168,947 B | **11,374 B** |
  | 全量 barrel         | 173,005 B | 178,768 B    |

  单组件占全量从 **97.7% 降到 0.3%**。全量 barrel 略涨 3%，是模块边界不再被合并的代价，值得。

  **判据补上了此前没有的分辨力。** `.size-limit.json` 原有 18 条全是整包 barrel，改回单入口不会让任何
  一条变红。新增三条带 `import` 字段的按组件预算（badge / button / dialog），退回打包形态时它们会
  立刻超标一个数量级。

  顺带修掉两处被这次改动照出来的既有缺陷：

  - **公开面基线虚高 81 个名字。** `build-public-surface.mjs` 抽类型名的正则里 `export` 是可选的，
    于是把打包版 d.ts 里那些**没有导出**的内部类型别名（`AccordionProps` 这类局部别名共 72 个）也算
    成了受 semver 约束的公开名。实测确认它们从来就 import 不到（`TS2305: has no exported member`）。
    正则补上 `export`，基线随之收敛。
  - **文档生成器只认 `declare`。** 拆包后 barrel 里不再有 `declare`，导致 102 页组件文档的
    「Vue 组件」整列凭空消失。改成 import 与 export 两种形态都收。

  新增一个公开类型 `TweenEasing`：`NumberAnimationEasing` 本就是它的别名，拆包后别名要能被命名，
  这一支就必须公开。

- 35c9b65: 相似组件与组合组件的视觉、动效、行为收成一套口径。

  **盒的定义统一了。** 此前 16 个输入 / 选择控件有三种「盒」：9 家由 `control` 画描边与底、5 家由 `trigger`（一个 `<button>`）当盒、2 家由 `input` 自画。盒是 button 的那 5 家（select · cascader · tree-select · popselect · color-picker）没法把清空钮放进框里，只能贴在框外——这就是「清空钮位置不统一」的总根因。现在判据只有一条：**解剖里有 `control` 就是盒**，`trigger` 退化成盒内那颗 `flex: 1 1 auto; border: 0; background: transparent` 的按钮，聚焦环改画在 `control:focus-within` 上。cascader / tree-select / popselect / color-picker / text-field 的解剖新增 `control` 部件。

  **尾部按钮一律在框内最右。** 盒内布局恒为「内容区 `flex: 1` → 尾钮组 `flex: none`」。段位并排、没有单一容器的四家（date-field · time-field · date-picker · time-picker）新增 `segment-group` 部件把段位与分隔符包起来当内容区（date-picker 原有的 `input` 分段容器改名 `segment-group`，四家从此同名同职），`margin-inline-start: auto` 那套 hack 删掉。行内动作钮（清空 / 展开 / 明暗切换 / 加减）一律 `--xh-control-action-size` 方钮——number-field 的加减钮与 password-input 的明暗钮此前是「贴边的控件高钮」。

  **并排成对的面板定高。** 新增 `--xh-viewport-h-sm/md/lg`（12/16/24rem，compact 同比例收）。transfer 两侧列表此前是 `min 8rem / max 16rem`，条目搬走后整个组件跟着变矮——现在定高 `--xh-viewport-h-md`，左右等高、空侧也占满。cascader 的列、date-picker / time-picker 的时间列同样定高；单个浮层面板仍内容驱动，但补上了此前缺失的高度上限。

  **菜单族三家逐条同值。** `menu` / `menubar` / `context-menu` 共用同一台机器，皮肤却各写各的：menubar 根本没有 `item[data-state='open']` 这条规则，所以「发送到…」展开时不像 menu 那样加粗高亮。现在条目内衬 / 字号 / 圆角 / 行高 / 展开态 / 高亮态 / `content` 外观 / `separator` / `group-label` 全族同值，menu 补齐 `group` / `group-label` / `separator` 部件，子菜单箭头走字形令牌。navigation-menu 与 side-nav 的弹出面板按同族口径归队。

  **浮层面板与输入族小件归队。** `content` 一律双槽内衬 + 族档 min-w / max-w；cascader 的 48rem、color-picker 的 15rem、tour 的 22rem 等裸值改令牌（新增 `--xh-overlay-max-w-xl`）；label 颜色与间距、图标尺寸随档、聚焦环私有槽（invalid 时变红）、`:focus-within` 的禁用守卫、disabled / readonly 的三样齐——逐条统一。password-input 的明暗钮用上了新的 `--xh-glyph-mark-eye` / `-eye-off` 字形令牌。

  **门禁**：`check-control-box`（盒结构 12 条判据）、`check-panel-height`（面板高度只走滚动面令牌、并排面板必须定高）、`check-family-parity`（菜单族 / 分段族 / 下拉族 / 气泡族逐条同值）。

  公开面：五家 `--xh-<c>-trigger-*` → `--xh-<c>-control-*` 槽改名、date-picker 的 `input` 部件与 `XhDatePickerInput` 组件改名 `segment-group` / `XhDatePickerSegmentGroup`、`--xh-hover-card-font-size` 与 transfer 的 `-list-min-h` / `-list-max-h` 删除，共 43 项，基线已推。

- 520b847: 周序号成为一等部件 `week-number`，不再由使用者自己拼一列出来。

  上一版只把数字算出来（`panel.weekNumbers`），列宽得作者用行内 `grid-template-columns` 自己撑，
  库不管它的皮——同一份东西在不同项目里会长得不一样，这不是组件库该留的样子。

  - 解剖新增 `week-number`（可选部件，不写即不渲染），语义是这一行的表头（`role=rowheader`）：
    在 `role=grid` 里，一行的标号本就该是 rowheader，而不是又一个可选的格子
  - `getWeekNumberProps` / `getWeekNumberText` 两条，文字由两个适配器各自填，保证同构；
    表头那一格是占位、不带值，解析不了不抛、给空串占住列宽
  - 皮肤接管列宽与字样：摆了周序号格的行自动让出行首一列
    （`--xh-calendar-week-number-w`，默认 2.25rem），数字比日子小一号、颜色压下去、不跟着选中态走
  - 新增 `XhCalendarWeekNumber` / `XhDatePickerWeekNumber`；WC 侧写
    `<span data-xh-part="week-number" value="行首那天">` 即可

  选择器那条列宽规则写的是 `:not([hidden]):has(...)`——同特指度的规则谁在后面谁赢，
  不带这一道的话收起态会被这条 `display` 掀开（上一轮刚栽过一次，已有门禁拦着）。

- c2b9748: 对着成熟日期控件逐条比过，修三处与它们对不上的地方。

  **周选是「第几周 → 第几周」，不是「某天到某天」**

  此前点一下就把整份值替成那一周，第二下把第一下覆盖掉，压根挑不出跨周的区间。
  现在第一下落起点周，第二下落终点周，两端取各自朝外那一头——选出来的恒是整周的整数倍。
  反着挑（先点靠后那周）也对。悬停预览跟着走，从起点周一路铺到悬停那一周。

  **粗粒度视图的视窗每点一下就整窗翻页**

  视窗对齐那条按「月」算跨度，可粗粒度视图的一页不是一个月（月与季度是一年、年是十年）。
  于是点第二个面板里的格子会被判成「走出视窗了」，整窗跟着翻。
  按月挑一段 2026-04 → 2027-05，两个面板本该停在 2026 / 2027、中间十四格全亮，
  实际只剩五格、起点那一端都认不出来。对齐改为按视图的页长算。

  **周序号**

  新增 `isoWeekNumber`（ISO 8601，周一起算、含当年第一个周四那周为第 1 周），
  `CalendarPanel` 多一个与 `weeks` 逐行对应的 `weekNumbers`。周选时把它渲染成行首那一列，
  不然光看日期看不出挑的是第几周。自己算而不走 `Intl`——它至今没有周序号字段。

  顺带：`VALUE.SET` 落值时清掉挑到一半的那个起点，否则下一次点还以为在续上一段。

### Patch Changes

- 6456704: date-picker 展开态初值为真且铺了格子时，不再抛 `SEND_BEFORE_MOUNT`。

  `defaultOpen` 为真时浮层在首帧就是展开的，编排机挂载那一刻焦点域把焦点送进了聚焦日那一格，格子的 `focus` 于是回调到日历机器的 `FOCUS.SET`。四台机器按创建顺序注册挂载回调，编排机排在日历前面——那一下发出去时日历还是 `NotStarted`，机器按契约抛错。

  日历的 `focusAt` 加一道未挂载守卫：这一路只是「把焦点落在哪一格记下来」，而那一下的落点本就是按 props 算出来的聚焦日，记不记都一样，直接丢掉。键盘与点击那一路（`focusInGrid`）走的是另一个出口，不受影响。

  `tests/date-picker-panel-index.spec.ts` 改用 `defaultOpen` 挂载，同时钉住这一条。

- 97cbb2a: 修两处日期选择器的交互缺陷：点第二个面板变成翻页、以及段位敲出来的值收不掉浮层。

  **点第二个面板里的日子会整窗往后推一格。** 视窗（最左那个面板是哪个月）此前直接由聚焦日反推，
  于是点第二个面板里的日子——聚焦日落到了下个月——视窗就跟着走，看着像「点一下翻一页、选不中」。
  多面板一上来这条就藏不住了。

  现在视窗与聚焦日是两件事：日历自己记着「用户翻到哪儿了」，聚焦日**走出视窗才**把它挪过去，
  且只挪到刚好露出那一天的那一端；落在窗内一动不动。三条路各自收口：

  - 翻页由 `pageVisibleStart` 独占（多面板下翻一页只挪一个月、落点仍在窗内，靠"走出去才挪"是推不动窗的）；
    受控 `focusedValue` 时宿主不写回，视窗也不动。
  - 点格子走"走出去才挪"，两条不叠加——叠加就走了双份。
  - 视窗在建机器时就钉住，不是等第一次改焦点才懒加载：内嵌进 date-picker 时日历的 `focusedValue`
    是受控的，点格子那一下宿主会先把它改成刚点的那天，懒到那时再钉就把「改之前看的月份」读成了「刚点的月份」。
  - 连接层保留同一条规则做最后推导，宿主直接改写 `focusedValue`（重新展开拉回选中值之类）也对得上。

  **段位敲出来的值收不掉浮层。** 日历上选完会自动收起，段位敲出来的不会——那时人还在打字，
  中途收起是打断。可触发钮如今是可选部件，于是这条路没有了收口手势。现在**段上按 Enter 收起**，
  与展开的 `Alt+ArrowDown` 成对。

- ada8a01: 全局配置做成真正的 ConfigProvider：全局默认 + 局部覆盖，两个适配器一份语义。

  **嵌套注入改成逐键合并。** 此前子树里再 `provideXhConfig` 会把外层整份遮蔽——只想改一句文案，外层的 `locale` 与 `portalContainer` 一并丢掉，而文档一直把「不同子树各注各的」当卖点。现在键缺席与写成 `undefined` 都算「这一层没说」，一律回落外层；同一个组件下的文案也按键并。

  **Web Components 侧补上作用域。** 新增 `<xh-config>`：包住一棵子树，里面的元素沿 DOM 祖先链解析配置，合并规则与 Vue 侧完全一样（那边找组件树，这边找 DOM 树）。`setXhConfig` 仍管整页。元素自己不渲染任何东西，`display: contents`。

  **新增两个字段。** `size` 是尺寸档的应用级默认（对齐 AntD 的 `componentSize`），落到每个声明了三轴 `size` 的组件上；`floating-panel` 的 `size` 是一对像素数、同名不同义，两侧都在豁免名单里。`scrollRoot` 交出真正在滚的那个元素——宿主把滚动搬进内容容器时 `body` 本身不滚，模态浮层的滚动锁此前是空操作。`dir` 刻意不收：它走 DOM，行为层从计算样式读，再加一条 JS 通道只会对不上。

  **补上三处漏接。** `context-menu` 与 `tree-select` 声明了 `translations` 却没走 `withXhConfig`，全局文案对它们一直静默失效；`XhTranslationOverrides['date-field']` 指的是 `DatePickerTranslations`（`startDate` / `endDate`），而 `date-field` 的文案是逐段映射，类型过得去、运行期 100% 不命中，现改为 `DateFieldTranslations` 并把它从空接口填成段位映射。

  新增 `check-config-wiring` 门禁：两侧配置面字段必须一致、`size` 豁免名单两侧一致且与 headless 的类型对得上、声明了 `translations` 或三轴 `size` 的 Vue 组件必须真接上配置通道。

- 3469066: 官网作为第一个真实消费方落地时暴露的四条问题，全部改代码，文档随后如实描述。

  **背景层不再压掉宿主用类名写的定位。** `createBackgroundSurface` 原先在建面时就无条件量一次宿主定位，
  量到 `static`（或算不出来的空串）就写一句内联 `position: relative`。而 Vue 的函数式 ref 在元素进文档
  之前触发，此时 `getComputedStyle` 什么都算不出，于是这一句必写——内联样式压过任何层里的规则，
  宿主用类名写的 `position: absolute` 从此再也赢不回来，塌成高度 0，画布跟着 100% × 0，
  不报错、不告警、什么都不画。

  改为：宿主自带定位（内联或类名）一个字不动；量出来是 `static` 才写兜底；**还没进文档时既不写定位、
  也不挂画布**——不在文档树里的画布逃不到别的祖先上，那句投机性写入因此整个不必发生。
  宿主进文档拿到盒子的那一刻由 `ResizeObserver` 定夺，销毁时撤销观察。
  没有 `ResizeObserver` 的环境退回原行为。

  **未注册的内置效果名，错误信息不再给行不通的建议。** 原先一律指向 `registerEffect()`，可它收的是
  效果对象不是名字，照着写连类型都不过，也不提示这个效果本就在包里、导出名叫什么。
  现在内置名单独给一条，点名 `registerBuiltinEffects()` / `registerEffects([xxxEffect])` 与直接传对象三条路。
  内置效果仍然不自动注册——注册表一旦静态引上这 14 个，每个用到 `createBackgroundSurface` 的应用都要
  多吃约 35 kB（gzip 约 8.6 kB），占整包四成。新增 `BUILTIN_EFFECT_NAMES` 纯字符串清单供校验用。

  **`TabsVariant` 补上 `line`。** 文档一直写「line / card / segment，缺省是 line」，类型里却只有两档，
  使用者自然写下的 `variant="line"` 编译不过。line 是缺省档、皮肤里没有它的选择器，
  显式写与不写渲染逐值相同。

  **`tokens.css` 自带完整层序声明。** 级联层的顺序由首次声明定死，而 `tokens.css` 原先只有
  `@layer xihan.tokens { }` 取值块。先引令牌再引皮肤（此前文档推荐的顺序）会让 `xihan.tokens`
  抢在 `xihan.reset` 前面注册，实际层序与 `layers.css` 声明的不符。现在两份入口各自带一份逐字相同的
  完整声明，谁先被引到层序都成立；重复声明幂等。新增 `check-layer-order` 门禁盯住两份不许漂移，
  `pnpm gate` 由十五项变十六项。

- 378d511: 点字段的标题现在聚得到控件了。

  标签的 `for` 只对可标注元素生效（`input` / `select` / `textarea` / `button` 等）。
  `XhFieldControl` 把 `id` 合到它唯一的子节点上，而子节点是复合控件时那是组件的根——
  一个 `div`。`for` 指过去什么也不会发生，**而且不报错**：点标题聚不了焦，
  这是表单最基本的一条交互。

  字段的标签补上焦点转交：`for` 没落到实处时，把焦点送给控件里第一个可 tab 的节点
  （复用 `getTabbables`，藏起来的原生 `select` 那类 `tabindex="-1"` 的节点自动排除）。
  控件根本身就是真控件时查的是它的子节点，查不到东西，浏览器的 `for` 照旧管用。

  这条在字段那一层，库里的封装与作者自己写的封装一样受用。

- 82afde0: 套进表单字段的复合控件念得出字段的标签了。

  复合控件的可聚焦部件自带 `aria-labelledby`，指的是它自己的 `label` 部件。套进字段时
  作者用的是字段的标签、组件那个 `label` 部件根本没渲染，这条引用于是悬空——按 accname
  规则悬空 IDREF 直接跳过；名字也回退不到 `label` 的 `for`，因为 `for` 指的是封装根那个
  `div`，只对可标注元素生效。结果是焦点所在的那个控件**一个名字都没有**：下拉只念得出
  当前值，输入框连值都没有，读屏进去就是一句「编辑框」。

  `FieldApi` 补 `labelId`；Vue 侧新增 `useFieldLabelWiring()`，11 个单一可聚焦控件的封装
  在真控件那一层把字段的标签**并进**名字链最前面（不是覆盖：只换上去会挤掉当前值）。
  `check-field-wiring` 一并钉住这半边。

  Web Components 侧还没有字段接线这一层（状态那半边同样没有），此次不涉及。

- 56310b8: select / combobox / popselect 的条目 `pointerleave` 改按「还在不在容器里」判早退，条目之间有间距时高亮不再一跨一闪。

  此前三家判的是 `relatedTarget` 有没有落在另一个条目上。条目紧贴时这条判据成立，一旦条目之间留出间距，指针从 A 挪到 B 途中会先落在缝上，`relatedTarget` 是容器而不是相邻条目，于是每跨一条就清一次高亮——select 与 popselect 还会顺手把焦点还给容器，`aria-activedescendant` 与 roving tabindex 跟着反复变更，读屏一路播报。

  改用 menu / context-menu 一直在用的判据：`relatedTarget` 仍在本浮层容器里就早退。select 取 `list`（指针挪到 footer 上仍按离开处理），combobox 与 popselect 取 `content`。指针真的移出列表时 `relatedTarget` 落在容器之外或为空，照旧清高亮、归还焦点。

- ac885c9: number-field 新增可选 `control` 部件:加减按钮叠进输入框内,与输入框成为视觉一体。

  此前加减钮与输入框是兄弟节点,受 HTML 约束进不了框内,只能三件并排。现在把输入框与两个按钮
  放进 `control` 部件,皮肤把描边、底色、聚焦环(改为 `:focus-within`)整体画在 control 上:
  框内 input 退成透明,减钮在左、加钮在右、输入框居中(顺序由作者模板决定),前后缀图标/文字
  直接流式插在 input 两侧,不用绝对定位;悬停/按下/贴边禁用沿用原有语义色。

  - **Vue**:新增 `XhNumberFieldControl`;`data-disabled` / `data-readonly` / `data-invalid`
    三个状态属性由 connect 落到 control 上。
  - **Web Components**:作者写 `<div data-xh-part="control">` 包裹即得同样的一体式。
  - **不写 control 时完全退回旧观感**:control 是可选部件,旧模板一行不改照常渲染,三档
    variant / tone / size 与旧式并排布局一致。

  一致性测试的 fixture 改成一体的 control 结构,两个适配器的 conformance 同步通过。

- 89d8c54: 修四处在真实宿主里才现形的缺陷，`hideOutside` 的入参形状随之变化。

  **嵌套浮层不再被外层罩死。** 对话框里再开一个对话框（或抽屉），内层 portal 到 `body` 之后也是
  `body` 的直接子元素，会被外层背景失活的 `MutationObserver` 一并打上 `inert`——看得见、点不动。
  层注册表新增 `elementsAbove(layer)`，给出栈中位于该层之上的各层全部节点；`dialog` 与 `drawer`
  把它并进背景失活的目标集。

  **破坏性变更**：`hideOutside(targets, scope, options)` 的第一个参数由 `Element[]` 改为
  `() => Element[]`。施加 `inert` 的时机横跨整个展开期，晚于调用时刻才挂载的节点必须也能被算进目标，
  定死的数组做不到。调用点把数组包成箭头函数即可。同时 `LayerRegistry` 新增 `elementsAbove` 成员，
  自行实现该接口的需要补上。

  **破坏性变更**：`@xihan-ui/machine` 的 `Dict` 改为从 `@xihan-ui/kernel` 转出。两个包此前对同一个
  名字给出不同泛型元数（`Record<string, T>` 与 `Record<string, any>`），从哪个包导入会决定
  `Dict<string>` 编不编得过。

  **首屏即展开的对话框与抽屉能服务端直出了。** `rendered` 的初值此前整块圈在「有 document」的分支里，
  服务端算不出它，只发一个 23 字节的空占位：首屏没有对话框、没有可被索引与读屏读到的正文，
  客户端水合时再整棵补出来。初值改取状态机的展开态。

  **没有 window 的宿主里不再抛异常。** `prefersReducedMotion`、`onReducedMotionChange`、
  `createEnvSignals` 的默认参数写的是裸 `window`，而默认参数在函数体的守卫之前求值——三者的注释都
  承诺 SSR 期回落，实际是 `ReferenceError`。改走 `globalThis.window`，签名不变。

- 0a57e2f: popconfirm 与 float-button 的组件文档页第一次有了 Props 表。

  这两个组件没有自己的机器，props 写成 `Omit<PopoverSchema['props'], …> & …` 这样的类型别名；
  文档生成器只认 `interface`，于是 102 页里这两页的 Props 小节整段缺席——不是「暂缺」，是压根
  没生成，页面上看不出少了东西。生成器改走类型检查器解析，其余 100 页产出逐字不变。

- 52729a1: 104 个组件全部留出 `<Comp>Translations` 的位，哪怕眼下一句文案都没有。

  原先只有 32 个组件有 `Translations` 类型，其余 72 个什么都没有。将来某个组件要外露一句读屏文案时，
  得同时补：类型、子入口导出、包级 barrel、`XhTranslationOverrides` 的一行、两个适配器的全局配置能否命中。
  五处漏一处就是「配了没生效」，而且不报错。

  现在类型一律先在，空接口也是接口：

  ```ts
  /** 读屏用的文案。本组件目前没有需要外露的文案，位先留着。 */
  export interface BadgeTranslations {}
  ```

  `XhTranslationOverrides` 相应从 31 条扩到 104 条，全局配置对每个组件都有落点。
  `date-field` 与 `date-picker` 共用一份文案的既有映射原样保留。

  新增 `check-translations-slots` 门禁守住两件事：每个组件都有自己的 `Translations`、
  且都挂进了覆盖表。加了新组件却忘了留位，当场红。`pnpm gate` 二十项 → 二十一项。

- 1126110: 树上三个对读屏隐藏的把手不再被指针聚焦，勾选把手补上焦点接管。

  branch-trigger / item-checkbox / branch-checkbox 都是 `aria-hidden` + `tabindex="-1"`：
  隐藏是对的，退出 Tab 序列也是对的，但 `tabindex="-1"` 的节点仍然点得到焦点，
  而焦点归属是在 mousedown 的默认动作里定的——浏览器随即报
  "Blocked aria-hidden on an element because its descendant retained focus"。
  箭头原有的补救写在 onClick 里，晚了一拍，拦不住这条告警；两个勾选把手连补救都没有。

  三处统一拦掉指针的默认聚焦（写法同 tree-select 的清空钮），
  两个勾选把手再把焦点交给所在的那一行——不接管的话点勾选框焦点原地不动，
  roving tabindex 的锚点跟不上，treeitem 的 onFocus 也不触发。

- ba3b3aa: 自定义元素补上全局文案层：`setXhConfig`。

  `provideXhConfig` 一直只有 Vue 适配器有。自定义元素拿不到 provide/inject，文案又是对象、
  只能走 property 不能走 attribute，于是 31 个元素只能在 JS 里逐实例各设一次 `.translations`——
  一个中文应用要为此写几十行。而 `guide/i18n.md` 通篇把 `provideXhConfig` 当作「这套机制」讲，
  一次都没提 Web Components，读的人会以为两端通用。

  现在两端各有一处全局出口，取值优先级一致：**实例 → 全局 → 组件内建默认（英文）**，
  `translations` 逐键合并。切语言再调一次 `setXhConfig` 即可，已挂载的元素跟着重渲。

  接线落在 `MachineController` 一处——31 个元素的机器 props 都从那里过，不必逐个改。

  `XhTranslationOverrides` 那张 31 条的映射表下沉到 `@xihan-ui/headless`，两个适配器共用一份。
  在 WC 侧另抄一份是唯一的替代方案，而两份 31 条的表迟早会漂。Vue 侧原样再导出，导出名不变。

  与 Vue 侧的两处差别写进文档了：`setXhConfig` 是整份替换而非深合并；它是模块级的，
  没有「只在某棵子树里换语言」的能力。

- Updated dependencies [e73b671]
- Updated dependencies [d0202b2]
- Updated dependencies [7da1272]
- Updated dependencies [bc65cb7]
- Updated dependencies [e50a7c9]
- Updated dependencies [ed01a81]
- Updated dependencies [84b1aa3]
- Updated dependencies [a321a50]
- Updated dependencies
- Updated dependencies [8d35702]
- Updated dependencies [239eb5d]
- Updated dependencies [89d8c54]
- Updated dependencies [516bd46]
- Updated dependencies [466f143]
- Updated dependencies [24721f4]
- Updated dependencies [9548330]
- Updated dependencies [7a5d898]
- Updated dependencies [4b949c2]
  - @xihan-ui/kernel@1.0.0
  - @xihan-ui/machine@1.0.0
  - @xihan-ui/behavior@1.0.0
  - @xihan-ui/motion@1.0.0

## 1.0.0-preview.0

### Major Changes

- bc7eeed: 徽标收窄成「只做角标」，并补齐角标该有的能力。

  原先 badge 与 tag 是一对孪生：`variant` 三形态、`size` 三档、默认插槽放任意内容，
  连档位取值都逐个相同。两个组件做同一件事，使用者只能靠猜。

  现在 badge 只做一件事——挂在别的元素角上的一枚标记：

  ```vue
  <XhBadge :count="5" tone="danger" label="5 条未读">
    <XhButton>收件箱</XhButton>
  </XhBadge>
  ```

  - 解剖从单层 `root` 变成 `root`（锚点）+ `indicator`（角标），定位归组件自己管，
    不再要宿主手写 `position: relative` 与负偏移。
  - 新增 `placement`：`top-end`（默认）/ `top-start` / `bottom-end` / `bottom-start`，
    用逻辑属性写，rtl 下自动落到另一侧。
  - `size` 换的是圆点直径、两位数时的最小宽度与字号，不再是药丸那套内衬与行高。
  - Vue 侧另出 `XhBadgeRoot` / `XhBadgeIndicator`，要往角标里塞自定义内容时用它们。

  **破坏性**：删掉 `variant`；行内的状态药丸请改用 `tag`（`XhTagRoot` + `XhTagLabel`）。
  `data-size` 与 `data-tone` 从 `root` 挪到 `indicator`。

- 5a1aedd: 轻提示与通知分家：新增 notification，toast 收窄成操作反馈，toaster 删除。

  原先 toast 一个组件担了两件事——「用户刚点了一下，告诉他结果」和「系统主动推来一条消息」。
  两者的信息量、停留时长、落位习惯、谁触发都不一样，混在一起的结果是标题加正文两层文本、
  九宫格落位、堆叠上限这些只有后者需要的东西全压在轻提示上，而轻提示自己反倒要靠一个
  额外的容器组件才能用起来。

  **通知（新增）**

  ```vue
  <XhNotificationRoot v-slot="{ create, dismiss }">
    <XhNotificationGroup>
      <template #default="{ item }">
        <XhNotificationItem :id="item.id" :title="item.title" :description="item.description">
          <XhNotificationItemIndicator />
          <XhNotificationItemTitle />
          <XhNotificationItemDescription />
          <XhNotificationItemCloseTrigger />
        </XhNotificationItem>
      </template>
    </XhNotificationGroup>
  </XhNotificationRoot>
  ```

  队列与卡片是同一个组件的两层：`root`（队列的作用域包装）/ `group`（某个位置上的那一摞，也是 `role=region` 的地标）/ `item` 起是单条卡片。
  九宫格落位、`max` 上限、同 id 就地改写、逐条计时与暂停都在这里。
  Web Components 侧是 `<xh-notification>` 与 `<xh-notification-item>`。

  单条卡片的生命周期复用 toast 那台机器——「会自己消失的卡片」这一行为与消息来源无关。

  通知另有命令式的 `createNotificationService`：推送连接的回调、后台任务的收尾、
  拦截器里的一条系统消息，调用点都在组件之外，让它们各自去找一份队列上下文并不现实。
  队列要长在页面结构里（通知中心那一栏自己排版）时用组件形态，两者不共享队列。

  **轻提示（收窄）**

  - 解剖去掉 `description`：一次操作的结果一句话说得完，说不完的那是通知。
  - 新增 `group` 部件：同时在场的几条叠成一摞。这一摞由全局服务渲染，没有对应的容器组件——
    反馈落在哪儿是整个服务的口径，不该让每个业务页面各挂一份容器再各自决定。
  - `createToastService` 的队列改为服务内部私有，`info` / `success` / `warning` / `error` /
    `loading` / `create` / `update` / `dismiss` / `dismissAll` 签名不变，调用点零改动。
    服务选项新增 `placement`（默认 `top`）、`max`（默认 5）、`gap`。

  **破坏性**

  - 删除 toaster：`XhToasterRoot` / `XhToasterGroup` / `useToaster` / `<xh-toaster>` /
    `connectToaster` / `toasterMachine` / `toasterAnatomy` / `@xihan-ui/styles/toaster.css` 等
    一并移除。组件树内的通知队列改用 notification，命令式轻提示继续用 `createToastService`。
  - toast 删掉 `description` 部件与 `getDescriptionProps`；`<xh-toast>` 的 `description` 属性同时移除。
    机器上的 `description` prop 保留——notification 的卡片复用同一台机器。
  - `ToastOptions` / `ToastRecord` 不再带 `placement`：轻提示的落位归服务，不逐条各去一处。
  - 覆盖槽 `--xh-toaster-inset` / `--xh-toaster-layer` 改名为 `--xh-notification-inset` /
    `--xh-notification-layer`；`--xh-toast-description-*` 随部件一起移除。

### Minor Changes

- f1b2c16: date-picker 补上 `defaultFocusedValue`，决定展开时先落在哪一页。

  日历一直有这个 prop，date-picker 没往外露：它的聚焦日单元格默认值写死为 `null`，只能退回首个选中值、再退回今天。没有初始值又想让面板先停在某个月（报表默认看上个月、排期表默认看下个月）此前没有出口。

  补上之后三路收口不变：写过的聚焦日 → `defaultFocusedValue` → 首个选中值 → 今天。表单重置回到 `defaultFocusedValue`，与其余 `default*` 一致。Web Components 那侧是 `default-focused-value`。

  顺带说明一处已有的误用：`defaultFocusedValue` 此前不是 date-picker 的 prop，测试里写了也不生效，那几条其实是靠「今天」恰好落在同一个月才通过的。现在它们真的按写的那一天算。

- 7f8021e: 日期区间的框选改成逐行横杠，面板数按区间跨不跨页现算，面板号写在日历上一处即可。

  **区间底色画成了一整块实心方块。** 底色铺在格子的背景上，格子上下的内衬也算背景区，
  而行与行之间没有间距——七月一整月被选中时，五行底色首尾相接连成一个大方块，
  两端那两枚圆点像是被按在方块上，看不出区间是一天一天连起来的。

  底色改由格子的 `::before` 铺：横向铺满格子，相邻两格接成一条；纵向收在格子内衬里，
  行与行之间留出 4px 空当。每一行的行首与行尾各自收圆，跨周的区间于是是一行一条两头圆的横杠。
  摆了周序号格的行里，行首那一格排在周序号后面，圆角跟着落到它身上。

  **两端那一格只铺半格**，另外半格由选中圆片占满：区间收在圆点上而不是收在格子边上。
  起止落在同一天时两条一起生效，底色宽度归零，只剩那枚圆点。

  **邻月的日子不再吃区间底色与选中圆片。** 并排两张面板里同一天会各出现一次
  （7 月 31 日既在七月的末行、也在八月的首行），两张都画就成了两个端点、两段底色。
  邻月的日子回到「压暗的数字」这一档。

  **粗粒度视图的邻月判定修正。** 月/季度/年三档里格子的值是那一段的第一天，与面板起点比月份恒不相等，
  于是除首格外整页都被判成邻月、整页压暗。这三档改用网格自报的 `inView`。

  **区间默认铺几个面板改成现算**：已选的两端落在同一页里就一张，跨页才并排两张；
  只落了一端（还在挑）时仍按两张算。日历同时恒渲染六行（新 prop `fixedWeeks`，默认开），
  并排的两张面板等高，翻页时浮层高度也不再跟着月份变。

  **面板号写在 `XhDatePickerCalendar` 上一处即可**：新增 `index` prop，面板内的
  `Heading` / `HeadingYearTrigger` / `HeadingMonthTrigger` / `Grid` / `Cell` 不写就跟着它走，
  自己写了仍按自己写的算。此前这五个部件各要写一遍，漏掉任何一个都会静默落到面板 0——
  两张面板显示同一个月份、第二张面板的邻月判定整片错位，都是这么来的。五个 prop 一并兼收字符串。

  **快捷选项列的高度由并排的日历给。** 此前这一列按内容收、上限写死一档，
  右侧那道分隔线只画到最后一条选项，比日历矮一截；它与旁边那张日历之间也补上了与两张日历之间同样的空当。

- 843e17a: json-viewer 补原文视图：`view="text"` 直接出缩进过的 JSON 原文。

  树档是拿来"翻"的——折叠、逐层看结构；而"核对这份报文与后端下发的是不是一字不差"、
  "把它整段拷走"这两件事树档做不到：值受 `maxStringLength` 截断、成员受 `maxItems` 折减，
  分支摘要与把手还带 `user-select: none`，框选拿到的不是原文。原文档就是补这一件事，
  因此它刻意不吃那两个折减选项。

  `api.text` 在两档下都取得到，作者要做"复制原文"按钮时不必自己再序列化一遍。
  序列化与树同源：同一个 `jsonEntries` 排键（`sortKeys` 一样生效）、同一条祖先链判环
  （环落成 `"[Circular]"`，两条不相干分支共享同一个对象照样摊开），
  `bigint` / `undefined` / 函数这些 JSON 没有写法的值退回树上那份文本并按字符串写出，
  整份始终解析得动。

  新增 headless 出口 `jsonText` 与类型 `JsonViewerView`，解剖新增 `text` 部件。
  皮肤与树档共用同一套边框、内衬与高度令牌，两档切过去盒子不跳。

- 3c033ca: 通知按卡片重排：左侧类型字形、右上角关闭钮、两列网格。

  它的皮肤是从旧的 toast 卡片逐字搬来的，搬完没人按「通知该长什么样」审过一遍，
  于是留下三处硬伤：

  - **叉掉到了卡片左下方**。`item` 是竖排 flex，而叉上写着
    `align-self: flex-start` + `margin-inline-start: auto`——交叉轴上的 auto 外边距
    会让对齐属性整条失效（flexbox §9.6），`align-self` 那行一点作用都没有，
    叉成了正文下面的第三行。实测它落在距卡片顶 55px 处，卡片因此高出一截。
    三家参考实现（Ant Design / Element Plus / Naive UI）都是绝对定位钉在右上角内衬处。
  - **组件路径下一个类型指示物都没有**。徽记只由服务档的默认模板画，
    12 份示例与所有 Web Components 使用者拿到的卡片，语气全靠起始侧那条 4px 色条承载，
    而它压在卡片底上只有 1.9–2.8:1，`loading` 与 `info` 除颜色外完全同形。
  - **字号比轻提示还小一档**（13px），标题与说明只差 7.7%，两层文字挤成一片。

  现在：

  - 新增 `item-indicator` 部件。作者留空即由皮肤按 `data-type` 画一枚兜底字形
    （info / success / warning / error 各一枚，`loading` 给转圈），
    颜色取 `--xh-_tone-fg`——与 alert 的状态图标同档，压在卡片底上十二组最低 4.08:1。
  - **两列网格**：左列字形、右列标题与说明；叉绝对定位钉在右上角，标题自动让位
    （写法照 dialog / drawer）。起始侧那条语气色条随之删除——三家都没有，
    语气改由字形承载。
  - 卡片宽 320 → 384px（`--xh-overlay-max-w-lg`，与 Ant Design 同值），
    内衬四边 16px，字号回到正文档 14px。
  - 服务档的默认模板改成四个节点平铺（不再套一层皮肤够不着的行容器），
    说明部件恒渲染——`aria-describedby` 是无条件发的，节点缺席就成了悬空引用。
  - 地标 `role="region"` 从 `root` 搬到 `group`。root 是 `display: contents` 的作用域包装，
    量出来 0×0，地标挂在它身上跳过去落不到任何看得见的地方；那一摞才是真盒子。

  顺带补上三处从来没有门禁看管的地方：`check-elevation-role`、`check-press-feedback`、
  `check-clear-trigger` 三份名单都没登记过 notification，眼下合规纯属巧合。

  **破坏性**：删掉 `--xh-notification-accent` 与 `--xh-notification-accent-width`
  两个覆盖槽（色条没了）。另有几个槽的默认值变了：`--xh-notification-w`（20rem → 24rem）、
  `--xh-notification-py` / `-px`（12/16 → 16/16）、`--xh-notification-font-size`（13 → 14）、
  `--xh-notification-gap` 的语义从「行距」改为「图标与正文的列距」（行距另开
  `--xh-notification-row-gap`）。地标从 root 挪到 group，按 `root[role=region]` 写过
  自动化断言的要跟着改。

- 1a36b7e: 省略号能摊开了：折进去的那几页现在有路走到。

  原先省略位是 `aria-hidden` + `pointer-events: none` 的死占位，而 `pages` 序列
  只说「这里折了一段」，说不出折的是哪几页——那几页除了手打跳页输入框没有任何入口。

  分页因此升级成浮层族，新增 `positioner` 与 `content` 两个部件：

  ```vue
  <XhPaginationRoot v-slot="{ pageItems }" :count="2000" :page-size="10">
    <template v-for="item in pageItems">
      <XhPaginationEllipsis v-if="item.type === 'ellipsis'" :side="item.side" />
      <XhPaginationItem v-else :value="item.value">{{ item.value }}</XhPaginationItem>
    </template>
    <XhPaginationPositioner>
      <XhPaginationContent v-slot="{ pages }">
        <XhPaginationItem v-for="p in pages" :key="p" :value="p">{{ p }}</XhPaginationItem>
      </XhPaginationContent>
    </XhPaginationPositioner>
  </XhPaginationRoot>
  ```

  - 新增 `api.pageItems`：与 `pages` 同一串序列，但省略位带着被折叠的那几页。
    `pages` 由它派生，两者的窗口数学只有一份。旧的 `pages` 写法一行不用改。
  - 悬停摊开（`openDelay` / `closeDelay`），**点一下也摊开**——纯悬停会把键盘用户挡在外面。
    Escape 与点外面都能收起（走消解层）。
  - 至多两个省略位，用 `side`（`'start' | 'end'`）区分；同时只开一个，一份定位层就够。
    Web Components 侧由作者在节点上写 `side="end"`，与页码按钮自报 `value` 同一套写法。
  - 浮层 portal 到统一落点，三视觉轴在 `positioner` 上重打一遍。

  **破坏性**：`getEllipsisProps()` 改为收 `{ side }`；省略位从 `<span>` 变 `<button>`、
  不再带 `aria-hidden`。

- 911d0b7: 每页条数控制器随分页一起给了。

  ```vue
  <XhPaginationPageSizeSelect v-slot="{ options }">
    <option v-for="o in options" :key="o" :value="String(o)">{{ o }} 条 / 页</option>
  </XhPaginationPageSizeSelect>
  ```

  用**原生 `<select>`** 而不是再造一个浮层：档位就那么几档，浮层带不来什么，
  却要多接一层定位、消解与键盘；原生控件在 Web Components 侧也一样能用，键盘天然可达。
  不给插槽时按 `pageSizeOptions` 渲染默认档位。

  受控时会把 DOM 的选中项同步回填：宿主不写回的话，用户改过的原生 select 与真正生效的
  档位会对不上，而 vdom 那边没有变化就不会打补丁——这一条两个适配器共用。

- 720cf75: 每页条数从只读 prop 升成真状态。

  原先 `pageSize` 只是个 prop：组件读它算总页数，改档只能由宿主自己写回，
  换档后当前页越界还得宿主自己夹。现在它住进 cell，与 `page` 同一套受控/非受控语义：

  - `pageSize` 给定即受控——**与升级前一字不差**，现有写法一行不用改；
  - 只给 `defaultPageSize` 则由组件自持；
  - 新增 `pageSizeOptions`（缺省 `[10, 20, 50, 100]`，升序去重、每档至少 1）、
    `onPageSizeChange`、`api.setPageSize()`。

  **换档时页码跟着换算，而不是夹取。** 10 条一页看到第 5 页（第 41 条起），换成 50 条一页时
  夹取会给出第 2 页（第 51 条起）——刚在看的那条反而不见了。改为按改档前第一条换算，
  给出第 1 页，第 41 条仍在页内。换算结果天然落在合法区间，不必再夹一次。

  `onPageChange` 报出的 `pageSize` 现在取自当下的档位；非受控改档后它跟着变，
  不再是 prop 上那个陈旧值。

- abe790b: 滚动条新增 `scroll-hover` 档，并把它定为缺省档。

  **新增 `'scroll-hover'`**：滚动时露出，指针进入滚动容器或滚动条时也露出；指针占着容器时滚动只重画滑块、不起收起倒计时，指针离开或停手满 `hideDelay` 才收起。它是 `hover` 与 `scroll` 两档显形条件的并集，与那两档一样浮在内容之上——`data-lane-*` 的判据只认 `auto` / `always`，视口宽度一点不减（横条同理不占高度）。

  **缺省档由 `'hover'` 改为 `'scroll-hover'`**：`scrollbar` 与 `scroll-area` 不写 `type` 时都走新档。显形集合是原缺省档的严格超集，没有一条本来看得见的滚动条会消失；占道与否、触屏交给原生滚动那一路都不变。

  **需要跟着改的代码**：对 `ScrollbarType` 做穷尽 `switch` / 映射表的地方要补 `'scroll-hover'` 分支；读 `ScrollbarApi.type` 或 `data-type` 并按值分派的代码会收到这个新值。

  状态机的两个判据改了名：`isHoverType` → `showsOnHover`、`isScrollType` → `showsOnScroll`（原名在新档下会读成谎话）。判据名只在机器内部与文档的「状态机」小节露面，不进公开 API。

  日志的视口那条 `scrollbar-gutter` 收窄到「还在用原生条」的情形：带 `data-xh-scrollbar` 的容器原生条已被藏成零宽，空道对它没有布局作用。没挂自绘条时空道照留，原生滚动条出现与消失仍不推动文字。

- fb97d76: 生命周期相位改走 `data-state`，`data-status` 退回「结果种类」一轴。

  `data-status` 一直同时承载两件毫不相干的事：`result` 报的是**结果种类**
  （404 / 403 / 500 / success / warning / error / info——它没有生命周期，也不会随时间往前走），
  而 `avatar` / `image` / `thread` / `composer` / `file-upload` 报的是**生命周期相位**
  （loading / streaming / uploading / …）。于是使用者写一条 `[data-status='error']`
  的全局规则，会同时命中「加载失败的头像」和「一整页 500 报错」——两义共用一个名字，
  写规则的人必然错一半。

  相位那五家现在改发 `data-state`，取值一个不变（它们本来就都登记在词汇表的 `phase` 族里）。
  `data-status` 在这五家上**再发一个大版本**作为兼容位，下个大版本移除；`result` 的
  `data-status` 不动，此后它是这一轴唯一的含义。

  要做的事：读这五个组件相位的选择器与断言改指 `data-state`，例如
  `[data-scope='avatar'][data-status='loading']` → `[data-scope='avatar'][data-state='loading']`。
  读 `result` 的不用改。

  `check-state-vocabulary` 新增一条判据钉住这条分轴：`data-status` 的取值只许是结果种类，
  过渡期那五家登记在 `state-vocabulary.json` 的 `deprecatedDual` 里，且必须两条一起发——
  只留旧的等于没迁；名单里的组件哪天不再发 `data-status` 了，门禁会提醒把登记删掉。

- f942e75: 表格补列偏好：一份可序列化的状态 + 几个写入口。

  ```ts
  interface TableColumnPreference {
    order?: string[]; // 列序
    hidden?: string[]; // 藏起来的列
    widths?: Record<string, number | string>; // 列宽覆盖
    sticky?: Record<string, boolean | "start" | "end">; // 冻结覆盖
  }
  ```

  `columnPreference` 给定即受控，`defaultColumnPreference` 非受控，
  变更走 `onColumnPreferenceChange`。写入口四个：`setColumnHidden` / `moveColumn` /
  `setColumnWidth` / `setColumnPreference`。

  **存到哪儿归使用者**——存 localStorage、存后端、跟着用户设置同步，都是应用的事；
  把存储通道焊进组件库只会让它绑死一种后端。库只负责把偏好算进生效列。

  三条语义值得单说：

  - `order` 只列一部分也成立：列到的排在前面，没列到的按原顺序跟在后面，
    于是「把某一列挪到最前」不必把全表列一遍。
  - 隐藏列**不占列号**，其余列跟着重排——让它继续占，读屏会报出一个数不到的格子。
  - 前缀列不受偏好摆布：它们是结构性的，由 `prefixColumns` 说了算。

- 9b8a795: 表格补前缀列、树形子行与行号。

  **前缀列**：`prefixColumns: ['index', 'select', 'expand']` 按给定顺序插在最前面，
  并**占住列号**——不占的话右侧所有列的 `aria-colindex` 会整体串位，而这正是使用者
  手工往 `columns` 里塞假列的原因。作者照 `api.columns` 渲染即可，每一项自报 `kind`。
  默认一列都不插，现有用法一行不用改。

  **树形子行**：`TableRowDef.parentId` 指父行。有子行的行不再产出详情行——
  一行不可能同时既展开出子行、又展开出一块详情。`aria-level` / `aria-posinset` /
  `aria-setsize` 从写死的 1 与 2 改成按真实层级给。

  **行号** `api.rowNumber(rowId)`：

  - 平表是**分页全局序号** `(page - 1) * pageSize + 可见序`，翻到第二页不会又从 1 开始；
    `page` / `pageSize` 只用来算序号，不参与切片（切片归调用方或分页组件的 `api.slice`）。
  - 树形是**大纲编号**（`1` / `1.1` / `1.2`），取的是「在父的 children 里的下标」
    而不是可见序：**收起某一枝时，仍在场的行编号一个都不变**。取可见序的话收起一枝，
    其后所有行的号会整体前移，用户看到的是「序号跳了」。

- 902cc49: 不可关闭的标签不再建状态机，挂载开销减半。

  标签的事件只有 OPEN / CLOSE 两个，都从关闭钮或 `setOpen` 来。不给关闭钮时这两条路
  都走不到，状态恒等于 `open ?? defaultOpen ?? true`——一台机器在这里纯属开销，
  而表格一页几十行、每行几个状态药丸就是几百台。

  量过：400 枚标签从 39.1ms 降到 18.3ms，每枚 0.095ms → 0.043ms。

  连接层主体抽成一份，`connectTag`（机器路）与新增的 `connectStaticTag`（快路）
  各调它一次，语义不会漂。受控/非受控两态与机器路逐条一致，包括「受控期间的
  `setOpen` 不许偷偷落进内部值」——那一条只有在宿主把 `open` 撤回 `undefined`
  转非受控的那一刻才看得出来。

- 0148cf7: 树的节点补一条 `childrenOrientation`：由作者指定「我这一层子节点怎么排」。

  ```ts
  const collection = [
    {
      value: "approval",
      label: "审批中心",
      // 这层全是按钮：横排一行铺完
      childrenOrientation: "horizontal",
      children: [
        { value: "approval:audit", label: "审核" },
        { value: "approval:revoke", label: "撤回" },
        { value: "approval:delete", label: "删除" },
        { value: "approval:export", label: "导出" },
      ],
    },
  ];
  ```

  标了就以它为准，`vertical` 也压得过树级的 `leafOrientation`；没标才退回原来的结构判据
  （`leafOrientation` 加「子节点全是叶子」）。纯新增，现有行为一点不变。

  树级 `leafOrientation` 认的是结构，别处凑巧「子节点全是叶子」的层会跟着一起横过来，
  还会随数据增减变来变去；节点标记落在哪一层，横排就只到哪一层。

  根层不受影响，恒竖排。方向键照旧是层级操作，不随排布方向改写。

- a69cead: 树补一条 `leafOrientation`：末端那一层可以横排。

  只作用于「子节点全是叶子」的那一层——菜单授权里就是按钮那层。一个菜单下十几个按钮，
  横排一行铺完，省掉大量纵向翻找：

  ```vue
  <XhTreeRoot :collection="menus" leaf-orientation="horizontal" />
  ```

  **中间层与整棵树恒是竖排，不提供开关。** 它们承载的是层级本身，横过来层级就读没了。
  判据是「这一层不再往下分」而不是「深度等于几」：同一棵树里各枝深浅不一，
  按深度判会把浅枝的中间层也横过来。

  **方向键不跟着改。** 树上左右是层级操作（收起 / 展开、回父层 / 进子层）、上下走可见行，
  这是 treeview 的规范语义，横排只是排布。

  顺带修一处：叶子行在竖排下会自己补出「箭头那一格」与同级分支对齐，横排下补出来的
  是节点之间的空隙而不是层级，那条规则因此按行盒**所在的那层容器**判定方向。

- e7d404a: 树补 `multiple` 布尔，`selectionMode` 转为它的旧写法。

  `TreeSelectionMode` 只有 `single | multiple` 两个取值，与一个布尔完全等价；而同族的
  `tree-select` 与另外六家（accordion / cascader / combobox / listbox / select / toggle-group）
  表达同一件事时用的都是 `multiple?: boolean`。同一个概念，树上要写
  `selection-mode="multiple"`、下拉树上要写 `multiple`——记不住是必然的。

  树现在也收 `multiple`（Vue 的 prop、自定义元素的 `multiple` 属性、api 上的 `multiple` 布尔）。
  `selectionMode` 保留一个大版本，标为 deprecated；**两者同时给时以 `selectionMode` 为准**，
  与 listbox 的规矩一致——所以已经在用 `selectionMode` 的代码行为一点不变，不必赶着改。

  `listbox` 的 `selectionMode` 不动：它有 `single | multiple | extended` 三个取值，
  不是布尔能表达的。`calendar` / `date-picker` 的同名 prop 同理。

### Patch Changes

- 6456704: date-picker 展开态初值为真且铺了格子时，不再抛 `SEND_BEFORE_MOUNT`。

  `defaultOpen` 为真时浮层在首帧就是展开的，编排机挂载那一刻焦点域把焦点送进了聚焦日那一格，格子的 `focus` 于是回调到日历机器的 `FOCUS.SET`。四台机器按创建顺序注册挂载回调，编排机排在日历前面——那一下发出去时日历还是 `NotStarted`，机器按契约抛错。

  日历的 `focusAt` 加一道未挂载守卫：这一路只是「把焦点落在哪一格记下来」，而那一下的落点本就是按 props 算出来的聚焦日，记不记都一样，直接丢掉。键盘与点击那一路（`focusInGrid`）走的是另一个出口，不受影响。

  `tests/date-picker-panel-index.spec.ts` 改用 `defaultOpen` 挂载，同时钉住这一条。

- 378d511: 点字段的标题现在聚得到控件了。

  标签的 `for` 只对可标注元素生效（`input` / `select` / `textarea` / `button` 等）。
  `XhFieldControl` 把 `id` 合到它唯一的子节点上，而子节点是复合控件时那是组件的根——
  一个 `div`。`for` 指过去什么也不会发生，**而且不报错**：点标题聚不了焦，
  这是表单最基本的一条交互。

  字段的标签补上焦点转交：`for` 没落到实处时，把焦点送给控件里第一个可 tab 的节点
  （复用 `getTabbables`，藏起来的原生 `select` 那类 `tabindex="-1"` 的节点自动排除）。
  控件根本身就是真控件时查的是它的子节点，查不到东西，浏览器的 `for` 照旧管用。

  这条在字段那一层，库里的封装与作者自己写的封装一样受用。

- 82afde0: 套进表单字段的复合控件念得出字段的标签了。

  复合控件的可聚焦部件自带 `aria-labelledby`，指的是它自己的 `label` 部件。套进字段时
  作者用的是字段的标签、组件那个 `label` 部件根本没渲染，这条引用于是悬空——按 accname
  规则悬空 IDREF 直接跳过；名字也回退不到 `label` 的 `for`，因为 `for` 指的是封装根那个
  `div`，只对可标注元素生效。结果是焦点所在的那个控件**一个名字都没有**：下拉只念得出
  当前值，输入框连值都没有，读屏进去就是一句「编辑框」。

  `FieldApi` 补 `labelId`；Vue 侧新增 `useFieldLabelWiring()`，11 个单一可聚焦控件的封装
  在真控件那一层把字段的标签**并进**名字链最前面（不是覆盖：只换上去会挤掉当前值）。
  `check-field-wiring` 一并钉住这半边。

  Web Components 侧还没有字段接线这一层（状态那半边同样没有），此次不涉及。

- 56310b8: select / combobox / popselect 的条目 `pointerleave` 改按「还在不在容器里」判早退，条目之间有间距时高亮不再一跨一闪。

  此前三家判的是 `relatedTarget` 有没有落在另一个条目上。条目紧贴时这条判据成立，一旦条目之间留出间距，指针从 A 挪到 B 途中会先落在缝上，`relatedTarget` 是容器而不是相邻条目，于是每跨一条就清一次高亮——select 与 popselect 还会顺手把焦点还给容器，`aria-activedescendant` 与 roving tabindex 跟着反复变更，读屏一路播报。

  改用 menu / context-menu 一直在用的判据：`relatedTarget` 仍在本浮层容器里就早退。select 取 `list`（指针挪到 footer 上仍按离开处理），combobox 与 popselect 取 `content`。指针真的移出列表时 `relatedTarget` 落在容器之外或为空，照旧清高亮、归还焦点。

- 1126110: 树上三个对读屏隐藏的把手不再被指针聚焦，勾选把手补上焦点接管。

  branch-trigger / item-checkbox / branch-checkbox 都是 `aria-hidden` + `tabindex="-1"`：
  隐藏是对的，退出 Tab 序列也是对的，但 `tabindex="-1"` 的节点仍然点得到焦点，
  而焦点归属是在 mousedown 的默认动作里定的——浏览器随即报
  "Blocked aria-hidden on an element because its descendant retained focus"。
  箭头原有的补救写在 onClick 里，晚了一拍，拦不住这条告警；两个勾选把手连补救都没有。

  三处统一拦掉指针的默认聚焦（写法同 tree-select 的清空钮），
  两个勾选把手再把焦点交给所在的那一行——不接管的话点勾选框焦点原地不动，
  roving tabindex 的锚点跟不上，treeitem 的 onFocus 也不触发。

- Updated dependencies [e73b671]
  - @xihan-ui/kernel@1.0.0-preview.0
  - @xihan-ui/machine@1.0.0-preview.0
  - @xihan-ui/behavior@1.0.0-preview.0
  - @xihan-ui/motion@1.0.0-preview.0

## 1.0.0-alpha.3

### Major Changes

- d0202b2: **选择态一族（table / tree / transfer）的选中集合统一叫 `selection`。** 三个组件表达的是同一件事，
  却各叫各的：table 是 `selection`、tree 是 `selectedValue`、transfer 是 `selected`。1.0 之后 prop 名
  就是公开 API，趁 alpha 一次改完，不留别名。

  三家统一为 `selection` / `defaultSelection`，回调仍是 `onSelectionChange`，载荷字段一律 `{ value }`
  （全库同类载荷都用 `value`，transfer 的 `{ selected }` 是唯一破例）。

  迁移点：

  - tree：prop `selectedValue` → `selection`、`defaultSelectedValue` → `defaultSelection`；
    `TreeApi.selectedValue` → `selection`、`setSelectedValue` → `setSelection`；
    机器事件 `SELECTED.SET` → `SELECTION.SET`；Vue 的 `v-model:selectedValue` → `v-model:selection`；
    WC 的 `el.selectedValue` → `el.selection`、`el.defaultSelectedValue` → `el.defaultSelection`。
  - transfer：prop `selected` → `selection`、`defaultSelected` → `defaultSelection`；
    载荷 `TransferSelectionChangeDetails.selected` → `value`；
    `TransferApi.selected` → `selection`、`setSelected` → `setSelection`；
    机器事件 `SELECTED.SET { selected }` → `SELECTION.SET { value }`；
    纯函数入参与 `TransferMoveInput` / `TransferMoveResult` 的 `selected` 字段 → `selection`；
    Vue 的 `v-model:selected` → `v-model:selection`，默认插槽载荷 `selected` → `selection`、
    `setSelected` → `setSelection`；WC 的 `el.selected` → `el.selection`、
    `el.defaultSelected` → `el.defaultSelection`。
  - table 本来就是这套名字，不变。

  三者的语义各不相同，改的只是名字：table 的 `selection` 可以是 `'all'`，tree 分单选/复选，
  transfer 的 `selection` 是两侧的勾选集合，与「已搬到右侧」的 `value` 是两回事。

### Minor Changes

- 906b712: 真机 axe 扫出的无障碍缺陷逐条修，并把三个模态补进扫描名单。

  **dialog / drawer / image-viewer 此前从没被真机 axe 扫过**：它们的 presence 模型与共享套件对不上，各自单开了一份 WC 规格，因而不在扫描名单里——而焦点陷阱、`aria-modal`、背景 inert 恰恰最该在真浏览器里验。补进名单后三者全绿。

  同一次扫描照出四类既有缺陷：

  - **side-nav 折叠成图标栏后，行按钮与链接没有可及名**（critical + serious，14 条）：皮肤把 `branch-text` / `link-text` 整个 `display: none`，可及名随之归零——读屏用户在折叠侧栏里完全不知道每一项是什么。改成仓内既有的视觉隐藏配方（文字仍在无障碍树里），可及名恒等于可见文本，不必再让连接层去猜名字，也不会覆盖作者自己写的 `aria-label`。
  - **side-nav 的 `ul` 直接装 `a`**（serious，19 条）：Vue 适配器早就偷偷包了一层没登记的 `<li>`。把它提成正式的 `item` 部件（解剖 / connect / meta / 两个适配器 / 套件 / 示例同步），与同族的 breadcrumb、anchor、navigation-menu 一致。
  - **有值时下拉钮被藏掉**（date-picker / time-picker / combobox）：清空钮的互斥契约此前让「清空钮顶替下拉钮」，但这三家的 `trigger` 是打开浮层的那颗按钮而不是装饰箭头——藏掉它，鼠标用户在有值之后没有入口，浮层收起时的焦点归还也会落到隐藏节点上，键盘用户当场丢失位置（真机里 Escape 后焦点掉到 `body`）。改为只有纯装饰的 `indicator` 才让位（select / cascader / tree-select 那三家），这三家的清空钮与下拉钮并排显示。
  - select 的隐藏原生 `select` 在派生用例里被插了两份，第二份没有接线因而没有可及名——套件的 fixture 助手补幂等判断。

  `data-name` 这类写成常量再当计算键用的属性，此前公开面采集器的正则扫不到，基线漏登记；采集器补上常量形态。新增 `check-release-tag`：标签写的版本号必须与 changesets 的 pre 模式对得上，否则打 `v1.0.0` 却发出 `1.0.0-alpha.N`、或退出 pre 后打 `v1.0.0-rc.1` 直接占掉 `latest`。

- e12e337: 日历可以并排展示连续几个月，date-picker 的区间选择默认就是两个。

  区间的起止常常跨月，只有一个面板就得「点起点 → 翻页 → 点终点」，翻的时候还看不见起点在哪。
  两个并排是这类选择器的通行做法，也是这次补上的。

  - **calendar 新增 `visibleCount`**（默认 1）与 **`panels`**：一个锚点铺出 N 个连续月，
    翻页只动锚点、整窗一起走一个月，不是各翻各的。跨年自然接上（12 月的下一个面板是次年 1 月）。
  - **`getGridProps` / `getHeadingProps` 收面板下标**，每个面板一份标题 id，网格各由自己那行标题命名。
    不给下标即首个面板，旧调用一字不改。
  - **`CalendarCellProps` 多一个 `index`**：同一天会同时出现在两个面板里（8 月末那几天也铺在 9 月首行），
    「是不是本月」只有连着面板一起看才判得出来。
  - **往后翻的边界按整窗算**：新露出来的是窗口末尾再往后一个月。单面板时与从前逐字一致。
  - **date-picker 新增 `visibleCount`**，缺省单选 1、区间 2。
  - 皮肤只在 `content` 直接摆了两张日历时才横排（`:has`），并给第二张起画一道左分隔线——
    `showTime` 那套结构里 content 的直属子节点是作者自己的包裹块与确认行，无条件横排会把它们并到日历旁边去。

  旧字段 `weeks` / `visibleMonth` / `headingLabel` 保留，恒指首个面板。

- ff84a16: 日历补上按月 / 季度 / 年 / 周挑，并修掉多面板下的两处硬伤。

  **面板粒度 `view`**（`day` 默认 / `month` / `quarter` / `year`）

  格子的值一律是「那段时间的第一天」的 ISO 串，不另立一套值形态——min/max 比较、区间逻辑、
  不可用判定、表单出口于是全都原样复用。点 Q3 落的就是 `2026-07-01`。

  - 月面板一年 12 格、季度 4 格、年面板一页十年（两端各带一格邻十年，与日视图带邻月同一套做法）
  - 一页翻多久跟着视图走：日 1 个月、月与季度 12 个月、年 120 个月；翻页边界同样按整页算
  - 标题按 locale 出：`2026年8月` / `2026年` / `2020年-2029年`
  - 网格上多一个 `data-view`，皮肤据此换排布（月与年 3 列、季度 4 列）；日视图一个字没动

  **周选 `weekSelection`**：点任意一天落的是它所在的整整一周（两端一起给），周首日随 locale。
  只在 `view=day` 且区间模式下生效，其余情形照旧只落这一天。

  **修：点第二个面板里的日子会整窗往后翻一页**

  视窗起点此前直接由聚焦日反推，于是点右边那个面板 → 聚焦日落到下个月 → 整窗跟着走，
  看着就像「点一下翻一页、根本选不中」。现在视窗是独立的浏览位置，只在聚焦日走出视窗时
  才挪过去，挪到刚好把它露出来的那一端。

  **修：浮层展开后指针那条路没有出口**

  上一版把触发钮变成可选部件后，点输入行只能展开、不能收起——而段位里敲出来的值又不触发
  「选完即收」（那时人还在打字），于是浮层关不掉。现在点输入行是开合对称的，段上按 `Enter`
  也收起（`Alt+ArrowDown` 展开的对偶）。

- a55c76e: 日历补上快速翻年、周选整周预览，日期示例按粒度重整。

  **« / » 快速翻**：新增 `prev-year-trigger` / `next-year-trigger` 两个可选部件（不写即不渲染），
  步长跟着视图走——日视图一年，月与季度十年，年视图一百年（它的 `‹ ›` 本来就走十年，
  大步得更大才有用）。边界与 `‹ ›` 各判各的：上界卡在今年之内时，下一页还翻得动、整年跳出去就按不动了。

  **周选悬停整周亮**：`weekSelection` 下指针扫过哪一行哪一行整整七天一起亮，与点下去的结果对得上。
  此前沿用的是「起点 → 悬停点」那一段，一格一格拉出来的区间在周选里讲不通。不开周选时照旧。

  **示例重整**

  - 天 / 周 / 月 / 季度 / 年归拢成一个「五种粒度」示例，一套结构走完
  - 「区间选择」补齐五种粒度，都是并排两页
  - 删掉旧的「按月选择」——它是 `view` 出现之前手搓的一版面板（拿 `XhButton` 拼的），
    与新的 `view="month"` 长相不一致；它想演的「输入行只留年月两段」并进新示例，
    按年挑就只留年那一段

- 089db90: 清空 / 关闭 / 移除按钮收成四类契约，`check-clear-trigger` 门禁固化。

  **内嵌清空钮**（cascader · tree-select · combobox · date-picker · time-picker · text-field · tags-input · select，以及新增部件的 popselect · date-field · time-field）统一为：`tabindex=-1` 不占 Tab 位但**不再 aria-hidden**——读屏按 `aria-label` 找得到它，文案统一走 `translations.clearTrigger`（缺省 `'Clear'`；select 的 `clear` 键改名）；pointerdown 不夺焦，点完发 `VALUE.CLEAR` 并把焦点送回宿主（trigger / input / 第一段）；没值就 `hidden`，不再同时打 `disabled`/`data-disabled`、皮肤也不再留一颗永远看不见的灰钮；尺寸与圆角统一为 `var(--xh-<c>-action-size, var(--xh-control-action-size))` / `var(--xh-<c>-action-radius, var(--xh-shape-control))`——text-field 此前与输入框等高、select / tags-input 按指示符尺寸走 pill，`--xh-text-field-clear-*` / `--xh-tags-input-clear-*` / `--xh-select-clear-*` 槽改名 `action-*`；互斥一律由 connect 在被让位的部件上打 `data-clearable`、皮肤一条 `display: none`——select 去掉了 `:has()` 让位与 `:hover` 才显形（触屏此前根本看不到清空钮），清空钮改为 trigger 的兄弟并排（`--xh-select-control-gap`）。

  **键盘清空**：select · cascader · tree-select · popselect 此前没有任何键盘清空路径。现在焦点在 trigger、有值且可编辑时 **Delete 清空全部、Backspace 单选清空 / 多选去掉最后一个**，键盘表与一致性套件同步。

  **select** 补 `readOnly`（浮层照常展开、值改不动、清不掉）与 `VALUE.CLEAR` 事件（`api.clear()` 不再借 `VALUE.SET []`）；Vue 的 select / combobox Root 新增 `clearable`（缺省 false）决定 collection 自动渲染树是否带清空钮——combobox 此前无条件渲染，示例已补 `clearable`。

  **独立动作钮**（file-upload · signature-pad）：file-upload 的 `api.clearFiles()` 改名 `clear()`、`translations.clearFiles` 改名 `clearTrigger`；列表为空时不再原生 disabled（清完焦点会掉回 body），只打 `data-empty` 压淡。

  **浮层关闭钮**（dialog · drawer · popover · tour · toast · alert · floating-panel · image-viewer）统一 `var(--xh-<c>-close-size, var(--xh-control-h-sm))` / `var(--xh-<c>-close-radius, var(--xh-shape-control))`，dialog / drawer / popover / tour 补上使用者槽；image-viewer 保持 `--xh-control-h-lg`（全屏看片的 chrome 钮按触控靶走）但圆角归 control。**标签内移除钮**（tag · tags-input item · select tag）尺寸基准 `--xh-control-indicator-size`、圆角 `--xh-shape-inset`；行级删除钮（file-upload item · dynamic-input）按 `--xh-control-action-size` / `--xh-shape-control`。

  四类按钮都补了 `:active` 按压反馈（`--xh-motion-scale-press`），27 处登记进 `check-press-feedback`。

  `--xh-select-clear-*` / `--xh-tags-input-clear-*` / `--xh-text-field-clear-*` 共 20 个槽名变更是公开面删减，基线已推。

- 1461cec: 段位改成可自由拼装的小块，新增季度、周、上下午三块。纯函数层先落地。

  此前段集是一条固定阶梯：`granularity: day | hour | minute | second` 一对一映射出段集，
  年月日是硬编码必有的，时分秒往后追加。于是「只要年 + 季度」「只要年 + 周」「只要时分」
  这类组合压根表达不了——不是缺格式化，是段集不可组合。

  现在段集是一份有序清单，作者要哪几块写哪几块：

  ```
  ['year', 'quarter']                      → 2026 - Q2
  ['year', 'week']                         → 2026 - 33周
  ['hour', 'minute']                       → 14 : 30
  ['year','month','day','hour','dayPeriod'] → 2026-08-17 09 上午
  ```

  **值的形态不动**，仍是 ISO 日期（时间）串。季度与周不另立值形态，各自派生：
  季度 n 是那一季的头一个月，周 n 是那一周的周首日（锚点取 1 月 4 日——ISO 规定第 1 周必含它）。
  缺的粗段按「那一段的头」补，于是「只有年」得到 1 月 1 日、「年 + 季度」得到那一季的头一天，
  与面板那边落的值一致。min/max 比较、区间两端、表单出口因此全都原样复用。

  互斥有两处，都是同一个量被两种写法同时指定：季度与月、周与日。两边都写时留细的那个
  （月胜季度、日胜周）——细的表达力更强，粗的本就能由它推出来。

  上下午自己不带独立的量，只改写小时（12 AM 是 0 点、12 PM 是 12 点），因此不计入「填齐了没有」。

  这一笔只动纯函数层（`date-field.blocks.ts`，27 条测试覆盖归一、互推、往返一致与脏值兜底），
  连接层与两个适配器还没接上——`granularity` 那条路一字未动，现有行为完全不变。

- e2292bf: date-picker 与 time-picker 补上三条视觉轴：`variant` / `tone` / `size`。

  这两个组件此前是全仓仅有的两处「有输入行却没有形态轴」——同一张表单里，
  文本框、数字框、分段日期、分段时间都能换档，唯独这两个换不了，只能靠覆盖令牌硬凑。
  它们各自内嵌的 `date-field` / 分段时间输入早就有三轴，缺的一直是外层这一份。

  轴的落法与全仓一致：三个属性只写在 `root` 上，输入行、日历格与浮层里的列都从那里继承皮肤声明的私有槽，
  所以换一档不必给每个部件各写一条选择器。

  皮肤同步把两份里原先散着的写死值收成私有槽：

  - 尺寸档换 `control-h` / `control-px` / 两档字号（time-picker 还多一个列表格子的内边距）
  - 形态档换底色与两档描边；输入类照例不做实心档——填满一个要往里打字的框，字与底没法同时读
  - 语气只落在聚焦环、段位反白、时间列选中与确认按钮上，正文与日期数字不归它管

  不写这三个属性时一个 `data-*` 都不产出，皮肤走缺省档，观感与之前逐像素一致。

- d0202b2: 开箱默认语言跟随运行时，兜底英文。

  此前是自相矛盾的：i18n 文档明写「内建文案默认是英文」，而日期系的兜底 locale 写死 `zh-CN`（calendar / heatmap / time 三处常量）——开箱就是**英文按钮配中文月份名**，热力图图例还是「少 / 多」。命令式 dialog 的按钮也硬编码着「确定 / 取消」，而那个服务自建 `createApp` 挂在 body 上，根本读不到组件树里的 `provideXhConfig`。

  现在 kernel 提供一条解析链 `resolveLocale(locale, scope)`：**作者显式传的 locale → 全局配置 → 宿主 `navigator.language` → `en-US`**。宿主读取一律经 `config.scope`（SSR 安全）。calendar / heatmap / date-field / date-picker / time 全部接上；`RuntimeConfig.locale` 的 `zh-CN` 兜底同改。

  **行为变更（预期之内）**：默认周首日随之从周一变成周日（`en-US` 口径）——要固定就显式传 `locale` 或 `firstDayOfWeek`。同时修掉一个此前没有测试覆盖的连带 bug：日历的周序号原先取每行**行首**那天算 ISO 周数，注释写着「行首正是周一」；周首日变成周日后，周日在 ISO 里属于上一周，整列周序号会集体少 1——改成取行内第 4 天，两种周首日下都必落在本行覆盖的那个 ISO 周内。

  `TimeProps.locale` 此前是 `'zh-CN' | 'en'` 的窄联合，与全局配置的 BCP 47 `locale` 对不上：配 `de-DE` 会让所有非 `'en'` 的语言（含 `en-US`）拿到中文用词。类型放开为 `string`，判据改成 `zh` 前缀匹配，`TimeLocale` 直接删除、不留别名。`HEATMAP_LEGEND_TEXT` 的「少 / 多」改 `Less / More`。

  `createDialogService` / `createToastService` 新增 `config?: XhConfig` 选项——服务在自己那棵子树里 `provideXhConfig` 一次，不造全局单例；按钮兜底改 `OK` / `Cancel`。

  登记未接的两处（都写进了 i18n 文档）：`time-picker` / `time-field` 的 `locale` 只影响小时制推断，接上宿主会让 `en-US` 环境静默翻成 12 时制，属另一条裁决；`heatmap` 的 `firstDayOfWeek` 是独立的 prop 轴，不随 locale 走。

- 0be028c: 抽屉可以挂在页面里的某一块区域上了，`portalContainer` 也不再是个死字段。

  `RuntimeConfig.portalContainer` 自打声明起就没人读过——全部浮层的搬运目标一律写死 `'body'`，
  所以「局部抽屉」根本做不出来。这次两头一起接：

  - **drawer 新增 `contained`**：遮罩与定位层从 `fixed` 换成 `absolute`，只罩住最近的定位祖先而不是盖满整屏。
    `data-contained` 同时落在 root / backdrop / positioner / content 上，页面里那半边与被搬走的那半边都能选到。
  - **Vue 新增 `container`**（选择器或元素）：浮层搬进那个容器，并**隐含 `contained`**——
    一处给定、两件事从它派生，不会出现「搬进去了但还画着全屏遮罩」这种两边各说各话。
    显式写了 `contained` 以显式的为准。
  - **`portalContainer` 真正接上**：`XhConfig` 多一个同名字段，应用级注入一次，
    没写 `container` 的浮层就落到它给的容器里；都没有才落 `body`。
  - **Web Components** 是 Light DOM，作者写在哪浮层就在哪，因此只需要 `contained` 这一个属性来让皮肤按容器画。

  那个容器要自己带 `position`（`relative` 之类），否则 `absolute` 会往上找到别的定位祖先——
  这一条写进了 props 说明与示例。

- 1b7a5f1: 统一性审计收口后的六条遗留项。

  **px 与 rem 按口径归位。** 字号七档 `--xh-font-size-xs…3xl` 从 px 改为 rem（0.75 / 0.8125 / 0.875 / 1 / 1.125 / 1.375 / 1.75rem，根字号 16 时像素不变，使用者改根字号时整套排版随之缩放）；字形与控件几何改为 px：`--xh-glyph-size-sm/md/lg` 16 / 20 / 24px、`--xh-glyph-size-xl…4xl` 32 / 40 / 56 / 72px、`--xh-control-action-size` 24px（compact 20px）、`--xh-control-indicator-size` 16px（compact 14px）；color-picker 的动作钮与色块同样归 px。

  **side-nav 折叠态换枝播退场。** 机器里弹出面板的坐标改为按分支记账（`popoutPlacements`），换枝时旧面板保留坐标、`data-state=closed` 播 `xh-pop-out`，新面板同帧 `open` 播 `xh-pop-in`；此前旧面板的坐标在新枝 OPEN 那一拍被作废，退场瞬时。

  **tree-select 的 Vue Root 补 collection 自动渲染树。** 没给默认插槽且传了 `collection` 时自动铺 label? / trigger / clear-trigger? / positioner / content / tree（分支与叶子递归），新增 `label` prop 与插槽、`clearable` prop（缺省 false）；自动树与手写树 DOM 逐字同构，与 select / combobox 同口径。

  **门禁与测试整洁。** 三道浮层门禁共用 `tooling/scripts/lib/overlay-families.mjs`（名单与核实逻辑一份，各门禁的子集差异写明）；27 处测试里为旧 kernel 缺省桩的 `matchMedia` 删掉（减弱动效探测无 matchMedia 时已一律不减弱）。

- 1e90ce6: 热力图新增 `palette` 色板轴：`green` / `blue` / `orange` / `purple` / `red` / `gray`，直接按颜色点名色阶满档那一端，三种形态与图例一起跟着走。它是装饰性的一条轴，不是第四条语义轴——与 `tone` 同时写时听色板的，两条都压不过作者自己写的 `--xh-heatmap-ink`；不写时行为与之前逐字一致。

  令牌层随之补上紫色原语 `--xh-color-purple-600`：明度与彩度照 danger 的 600 档，只把色相换成 302。

- 8d35702: 动效与浮层口径收口。

  **减弱动效只剩一条通道。** 此前 kernel 的 `RuntimeConfig.reducedMotion` 只读系统 matchMedia、motion 包的 `setMotionOverride` 只有 animate / 滚动 / 数字动画在听，presence 与 stick-to-bottom 感知不到应用级覆盖；无 matchMedia 的宿主两包还给出相反答案（kernel 直接抛 TypeError、motion 报 reduce）。现在 kernel 依赖 motion，`reducedMotion` 缺省即 `resolveMotionPreference() === 'reduce'`（覆盖 ?? 系统偏好），没有 matchMedia 一律不减弱；glyph 转圈、backgrounds、滚动、数字动画全部走同一函数。CSS 侧 `tokens.css` 新增 `:where([data-motion='reduce'])` 块，与 `@media (prefers-reduced-motion: reduce)` 同源生成、逐条相同——作者把 `data-motion="reduce"` 打在任意容器即局部减弱。全局配置加 `motion?: 'reduce' | 'no-preference'`，Vue `provideXhConfig` / WC `<xh-config motion>` 收到即调 `setMotionOverride`。

  **缓动与时长的真源是令牌。** motion 包新增 `durations = { fast, normal, slow }`，`animate()` 缺省与 `@xihan-ui/animations` 的缺省时长都引它；`check-motion-source` 比对 primitive.json 与 easing.ts / durations.ts，值不等即红；`check-reduced-motion-channel` 禁止 motion 包之外再出现 `matchMedia('(prefers-reduced-motion')`。

  **皮肤的 reduce 块归口。** 只在两种情况自写：无限循环动画要整个停掉、有使用者时长槽的过渡要兜住穿透。image-viewer / side-nav / layout 三份纯重复令牌层的块删掉；table 的 `0.01ms !important` 改 `animation: none`；保留的 10 份每块配一份等价的 `[data-motion='reduce']` 规则。animation / transition 不再直引 `--xh-duration-*` 原语：spinner 走 `--xh-spin-duration`，skeleton 走新令牌 `--xh-shimmer-duration`（1600ms）。`check-infinite-motion` / `check-motion-primitives` 守住。

  **浮层的 placement / offset 默认值只有两种语义。** `OVERLAY_PLACEMENT_ANCHORED = 'bottom'`（气泡类）与 `OVERLAY_PLACEMENT_LIST = 'bottom-start'`（列表类）、`OVERLAY_OFFSET = 8` 从 headless 共享导出，各组件的 `<C>_DEFAULT_PLACEMENT` 改为引用它们（tooltip / hover-card / popover / popconfirm / popselect 新增导出常量），所有机器显式传 offset，不再隐式靠引擎兜底；`check-overlay-defaults` 守住。

  **层级覆盖槽齐全、后缀统一。** 22 个浮层族的 positioner / backdrop、toaster、navigation-menu 面板都有了 `--xh-<c>-layer` 槽（缺省仍是 `--xh-layer-*`）；tour / table / heatmap 的 `-z` 后缀槽改名 `-layer`（7 个，公开面变更，基线已推）。

  **进退场对称。** toast 退场位移从 distance-sm 改 distance-md（与进场、与 dialog 一致）；tour 的气泡改用 pop 族，聚光灯补退场；side-nav 折叠态弹出面板补进退场并在 Vue / WC 接上退场租约。

  **navigation-menu 的定位登记变成可验证的。** 三道浮层门禁此前按「anatomy 有 positioner」发现族，它从没被检查过；现在 `SKIN_POSITIONED` 名单要求它没有 positioner、不接引擎、面板由皮肤 absolute 排布，任一条不成立即红。`check-arrow-geometry` 增比对 JS 箭头常量（8·√2 / 8）与令牌（8px 边长 / 8px 圆角）。

- b04e182: number-field 新增 `parse` / `format`：千位分隔符、单位后缀这类带格式的数字，现在不用把组件拆开自己拼了。

  `parse` 把显示串读成数（默认 `Number()`，`'12abc'` 判为非法），`format` 把数写回显示串（默认 `String()`）。
  两个方向必须互逆——`format` 出来的串要能被 `parse` 读回同一个数，否则按一下加号值就会漂。

  落点分得很清楚：

  - **`parse` 管所有"读"**：步进、取端点、失焦规范化、`aria-valuenow`、`valueAsNumber`、贴边判定，
    全都从它拿数。读屏念的因此是数，不是那串带逗号的显示文本。
  - **`format` 只管组件自己改写显示的那三处**：步进、取端点、失焦规范化。
    用户正在打字时一律不碰——中途补格式会打断光标位置。

  界仍按数比而不按串比，越界时先夹回区间再补格式。作者的 `parse` 返回了非数按 `NaN` 处理、
  `format` 返回了非串退回 `String(value)`，坏的返回值不会顺着流进后续计算。

- e31cc0a: date-picker 与 time-picker：点输入行就展开，不必再去点那个小箭头。

  日期和时间多数人是来「挑」的，先点一下框、再瞄准旁边那个 ▾ 才打得开，多了一步没必要的。
  现在点输入行任意处即展开，触发钮随之退成可选部件。

  关键是**不抢焦点**：点段位那一下的用意往往是打字，把焦点搬进浮层就打不了字了。
  所以展开时记下这一轮是从哪儿来的——

  - **点输入行（`src: 'control'`）**：浮层展开，焦点原地留在刚点的那个段位上。
    实现上是把当下的落焦点原样交回焦点域：它一拿到非空落点就认账，
    于是既不搬走焦点，也不会退而去聚焦浮层里头一个可聚焦元素。
  - **触发钮、键盘、命令式入口**：照旧把焦点送进浮层（日期落到聚焦日那一格，时间落到锚点那一格）。

  已经展开时再点输入行不会把它关掉——那时你多半正在编辑段位。
  点清空钮不算展开；禁用时点不开。

  触发钮既然成了可选的，键盘那条入口就不能只挂在它身上：**段上新增 `Alt+ArrowDown` 展开**
  （下拉类控件通用的展开键，段位原本就不认它）。date-picker 挂在 `role=group` 的分段容器上——
  段位属于分段输入那份解剖，keydown 冒上来一样收得到。

- d738f78: `date-picker` 与 `time-picker` 新增快捷选项：给 `presets` 数据就在浮层里多排一列（「今天」「近 7 天」「此刻」这类），点一条整份写进值。新增 `presets` / `preset` 两个部件、`getPresetsProps` / `getPresetProps` 两个产出与两条键盘行；这一列自成一套 listbox 键盘，与日历网格、时分秒那几列互不抢键。

  单日的值就是一条 ISO 日期串，区间用 ISO 8601 的区间写法把两端拼起来（`2026-08-15/2026-08-21`），一个串同时充当这一项的身份。日子由使用者算好传进来——连接层每帧求值，`today()` 放进渲染期会跨零点算出两个答案；headless 备了 `datePickerPresetDay` / `-Range` / `-Month` / `-Year` 与 `timePickerPresetNow` 五个纯函数。

  date-picker 的收起沿用 `closeOnSelect` 那条守卫（区间要两端齐、showTime 仍由确认按钮收口）；time-picker 的快捷选项给的是整份时间，写完即收。

- 93fdcb8: pin-input 新增 `pattern`：每格接受哪些字符可以自己定，不再只有 numeric / alphabetic / alphanumeric 三档。

  `pattern` 收一段正则源码，内部补上首尾锚与 `u` 标志后逐个字符整格匹配——作者写 `[0-9A-Fa-f]`
  就够，不必自己写锚点，代理对（emoji 这类）也匹得上。给了它就盖过 `type` 的准入表；
  写坏了（编不成正则）**退回 `type` 的准入表而不是放行一切**，也不抛。

  敲、粘贴、外部 `setValue` 三条写值的路都过同一份准入表。

  `type` 保留原职：它仍然决定移动端弹哪种键盘。准入放宽到字母时记得把 `type` 一并改掉，
  否则弹的还是数字键盘、那几个字符敲不进来——这一条写进了 props 说明与示例。

- 516bd46: 浮层搬进单一落点，层号与背景失活跟着改口。

  ## 浮层不再原地渲染

  此前 20 个带 positioner 的浮层里只有 dialog / drawer / image-viewer 搬走，其余 16 个
  留在触发器旁边。坐标一直是对的（定位引擎特意处理了「祖先抢走包含块」），坏的是层叠序：
  宿主应用的祖先只要建了层叠上下文——`transform` / `translate` / `scale` / `filter` /
  `backdrop-filter` / `opacity` 小于 1 / `contain` / `will-change` / `position: sticky` /
  定位元素带 `z-index` / `isolation`——浮层的层号就退化成那个上下文里的局部序号，被任何
  上层兄弟盖住。这是库无法从自身约束的：宿主怎么写 DOM 不归库管。

  kernel 新增 `ensurePortalRoot(doc)`，在 body 末尾维护单一 `#xh-portal-root`，
  `RuntimeConfig.portalContainer` 的默认值指向它。Vue 侧 19 个浮层的 positioner
  （tour 连同 backdrop 与 spotlight）一律 Teleport 过去。落点自身一条样式都不写——
  子元素全是 `position: fixed`，不占布局，而任何 `position` / `transform` / `contain` /
  `isolation` 都会平白建出新的层叠上下文，正是要躲的东西。

  WC 适配器是 Light DOM，解剖契约就是「作者写在哪就在哪」，搬不动。改为在浮层展开时
  沿祖先链探一次层叠上下文，命中就投一条诊断，指名是哪个祖先的哪条属性。

  **破坏性**：浮层的 DOM 位置变了。按 `wrapper.querySelector` 之类以挂载根为基准取浮层
  节点的代码要改从 `document` 取。

  ## 遮罩式浮层并到同一档层号

  `--xh-z-drawer` 删除，`--xh-layer-drawer` 与 `--xh-layer-modal` 解析到同一个值。

  原先抽屉 1000 低于对话框 1100，而两者都在同一个栈上下文里，纯靠数字定序：从对话框里
  拉出抽屉时，抽屉连同自己的遮罩一起沉在对话框遮罩底下，用户只看到画面又暗一层、什么都
  没出现，而焦点已经陷进看不见的面板。反方向是对的，所以这是只在一个方向上炸的组合。
  并档之后先后交给 portal 顺序决定，与对话框套对话框的现有行为一致。

  **破坏性**：`--xh-z-drawer` 这个名字没有了。改用 `--xh-layer-drawer`。

  ## 背景失活改走祖先链

  `hideOutside` 此前只遍历 body 直接子元素，判据是「这个子元素包含 target 就整块放行」。
  WC 适配器的浮层长在作者写它的位置，应用只要有一层根容器（`#app` 之类）就会因包含浮层
  被整块豁免——模态对话框身后的整个应用对读屏依然完全可遍历，不认外点关闭的
  `alertdialog` 更是完全可点。改成沿每个 target 到 body 的祖先链逐层罩住其余兄弟。

  `data-xh-inert-exempt` 的语义随之扩大：带标记的元素及其后代不被罩住，**其祖先只递归、
  不整块罩住**。通知队列因此在任意嵌套深度都能保持可点，外点判定也一并豁免（点通知不再
  把模态关掉）。

  ## 其余

  - `--xh-editable-preview-line-height` 删除，改用 `--xh-editable-preview-min-h`：预览态
    原先拿行高冒充高度，实测比同组件的编辑态高 2px，切换时跳一下。
  - tooltip 与 navigation-menu 入层栈，Escape 不再连它们下面的对话框一起关掉。
  - 定位引擎新增 size 中间件，回报可用空间与锚点宽度；菜单族补上高度上限与内部滚动。
  - 包含块判定补齐 `translate` / `rotate` / `scale` 独立属性与 `backdrop-filter`。
  - 滚动锁补滚动条补偿与滚动根探测。

- 9548330: 新增 `scrollbar` 组件：自绘滚动条，挂在**任意一个**滚动容器上——表格的滚动盒、虚拟滚动的视口、随手一个 `overflow: auto` 的 div 都行，不必是本组件的后代。此前这套东西焊在 `scroll-area` 里，只有连视口带内容一起交出去的场景用得上。

  解剖 `root` / `track` / `thumb` 三层必需、`corner` 可选（横竖两条同时摆着时写在其中一条里补交叉口，配合 `gutter` 让两条各自让出那一格）；四种露面时机（`auto` / `always` / `scroll` / `hover`）带收起延时；拖滑块、点轨道跳转、RTL 双向换算、滑块像素下限、成段的 `scroll-start` / `scroll-end` 与 `drag-start` / `drag-end` 都在库里。`focusable` 打开后滑块进 Tab 序、报 `role="scrollbar"` 与三个 `aria-value*`，方向键 / 翻页键 / Home / End 可用；缺省不进 Tab 序也对读屏隐藏——滚动本身由滚动容器报，同一件事没必要报两遍。触屏（粗指针）上默认交给原生滚动，整条不画并带 `data-native`，`forceVisible` 打开才画。收起不再打 `hidden`，而是 `data-state=hidden` 由皮肤淡出（`visibility` 随退场播完才收），露出同样淡入；根上另有 `data-hover` 标指针在不在这一片。

  **`scroll-area` 改由 `scrollbar` 组装。** 滚动区不再有自己的机器：它是视口加两条 scrollbar——`scrollbar` 角色节点是那条滚动条的挂载点、同时充当它的根，里面照 scrollbar 的写法摆 `track` / `thumb` / `corner`（戴 `data-scope="scrollbar"`），显隐、拖动、键盘、几何、触屏原生、淡入淡出全是 scrollbar 那一套，两个组件共用一份滚动条。Vue 新增 `XhScrollAreaTrack`；交叉口 `corner` 改写在竖条的挂载点里，两条都显形时才露；`scroll-area` 新增 `size` / `forceVisible`；视口的占道改打在视口自己身上（`data-lane-vertical` / `data-lane-horizontal`），不再依赖 `:has()`。原 `--xh-scroll-area-thumb-*` / `-bar-*` / `-corner-bg` 那几个槽随之归到 `--xh-scrollbar-*` 名下；`scrollAreaMachine` / `ScrollAreaSchema` / `SCROLL_AREA_*` 导出不再有，连接层改收两台 scrollbar 机器与 props（`scrollAreaScrollbarProps` 给出每台的 props）。挂了自绘滚动条的容器带 `data-xh-scrollbar`（挂在它身上的条数），皮肤据此藏掉原生滚动条的外观——表格放进滚动区即可滚（吸顶表头与吸附列钉在视口上），虚拟滚动的视口给个 id 用 `controls` 挂上即可。

  滚动容器换了会自动把监听挪过去（`scrollable` / `controls` 指向另一个节点、或条件渲染的容器重建）；查不到时投一条 `scrollbar.missing-scrollable` 诊断，不静默，容器后到时调一次 `api.measure()` 即接上。容器里内容长短变了会自动重量（`MutationObserver` 盯着子树，一拍内合并成一次），量不到的场合另有 `api.measure()`。

- 35c9b65: 四家分段控件（date-field · time-field · date-picker · time-picker）的盒内布局统一。

  **解剖新增 `segment-group`**：包住全部段位与作者写在段间的分隔符。date-field / time-field /
  time-picker 三家新增这个部件，date-picker 已有的分段容器 `input` 改名为它——四家从此同名同职。
  time-picker 的 `input` 仍是段位本身（多实例），语义不动。

  破坏性改动：

  - `date-picker` 的 `input` 部件改名 `segment-group`，不留别名。
    - `getInputProps` → `getSegmentGroupProps`；`DatePickerInputProps` → `DatePickerSegmentGroupProps`。
    - Vue `XhDatePickerInput` → `XhDatePickerSegmentGroup`。
    - WC `@csspart input` → `@csspart segment-group`（作者标记写 `data-xh-part="segment-group"`）。
  - `--xh-time-field-segment-fg-placeholder` → `--xh-time-field-placeholder-fg`；
    `--xh-time-picker-segment-fg-placeholder` → `--xh-time-picker-placeholder-fg`。
  - `--xh-time-picker-column-max-h` → `--xh-time-picker-column-h`（列改定高）。
  - `--xh-date-picker-content-p` → `--xh-date-picker-content-py` / `-px`；
    `--xh-time-picker-content-p` → `--xh-time-picker-content-py` / `-px`。

  作者要把段位与分隔符挪进 `segment-group` 里，清空钮与展开钮留在 `control` 直属：

  ```html
  <div data-xh-part="control">
    <div data-xh-part="segment-group">
      <span data-xh-part="segment"></span>
      <span>:</span>
      <span data-xh-part="segment"></span>
    </div>
    <button data-xh-part="clear-trigger"></button>
  </div>
  ```

  行为与外观：

  - 尾部按钮一律靠框内末端，靠 `segment-group` 的 `flex: 1 1 auto` 顶；
    time-field 清空钮与 time-picker 展开钮的 `margin-inline-start: auto` 删掉。
  - 四家 `control` 的 `gap` / `block-size` / `padding-inline` / `min-inline-size` 逐条同值，
    `gap` 随尺寸档走 `--xh-control-gap-sm/md/lg`。
  - 时间列定高：`time-picker` 的 `column` 与 `date-picker` 的 `time-column` 走 `--xh-viewport-h-sm`，
    两家的快捷选项列同档；两家浮层补上最大高度。
  - 段位内衬统一 `--xh-space-1`；标题不再写 `cursor`；`:focus-within` 一律带 `:not([data-disabled])`；
    time-picker 聚焦时补画聚焦环；图标尺寸随尺寸档走 `--xh-glyph-size-sm/md/lg`。

- bbc3431: select 浮层多出一个底部操作区：「新建」「全选」这类按钮终于有地方放了。

  原来放不进去有两条硬理由，都不是样式能绕的：`content` 既是 `role="listbox"`
  （而 listbox 只许拥有 option 与 group，塞按钮进去是违规），又是那个 `overflow-y: auto` 的滚动容器
  （放进去的按钮会跟着条目滚走）。所以这次把两件事拆开：

  - **`content` 退成浮层外壳** —— 描边、底色、阴影、整体尺寸与键盘收口归它，它自己不滚。
  - **新增 `list` 部件** —— `role="listbox"`、条目的拥有关系、滚动与那个「无锚点时兜底的 Tab 位」全在它身上。
  - **新增 `footer` 部件** —— `list` 的兄弟。因此它既不进列表框的拥有关系，方向键与连打检索也走不到它，
    条目多到要滚时它仍贴在下沿不动。

  **破坏性变更（alpha 期）**：条目现在要写在 `list` 里。

  - Vue：`<XhSelectContent>` 与条目之间加一层 `<XhSelectList>`；底部操作区用新增的 `<XhSelectFooter>`。
    只传 `collection`、不写插槽的那条路由组件自己铺好，一个字都不用改。
  - Web Components：`<div data-xh-part="content">` 里加一层 `<div data-xh-part="list">` 包住条目。
    `list` 已列进 `requiredParts`，忘了写会在诊断通道上报 `wc.missing-part`，不会静默丢掉列表框语义。
  - `trigger` 的 `aria-controls` 随之改指 `list`（它才是那个列表框）。

- 309feb2: DOM 状态属性收成一套词汇（`tooling/scripts/state-vocabulary.json` 是真源，`check-state-vocabulary` 七条判据守住）。皮肤靠这些 `data-*` 选中状态，使用者的全局规则同样靠它们，所以同一含义只留一个名字：

  - **当前项**：`aria-current` 在 data 侧一律配 `data-current`。anchor 的 `data-active`、carousel 指示点 / pagination 页码 / side-nav 链接的 `data-selected` 都改过来；steps 保持 `data-state=current`（步骤族）。
  - **`data-active` 一名三义退役**：展开 / 选中路径上的祖先改 `data-in-path`（cascader 列项、side-nav 分支），滑杆刻度已被越过改 `data-passed`（slider mark / mark-label）。
  - **混合态一个词**：checkbox-group / table 表头 / transfer 列头的组级汇总 `data-state` 从 `all | some | none` 改为 `checked | unchecked | indeterminate`，与 checkbox 同词（`CheckboxGroupCheckedState` / `TableSelectionState` / `TransferCheckState` 的取值随之改）。
  - **显隐**：有开合交互的 tag，`data-state` 从 `visible | hidden` 改 `open | closed`（机器状态名同改，`onOpenChange` 不变）；派生显隐的 back-top 从布尔 `data-visible` 改 `data-state: visible | hidden`。
  - **折叠**：layout 侧栏从 `data-state=collapsed|expanded` 改布尔 `data-collapsed`，与 side-nav / splitter 同写法。
  - **死属性删除**：button 与 infinite-scroll 根上皮肤零引用的 `data-state`；scroll-area / scrollbar 的 `data-hover`（悬停走 `:hover`）。calendar 格子的 `data-focused` 改 `data-focus`。

  退役的四个属性名（`data-active` / `data-focused` / `data-hover` / `data-visible`）与四个 `data-state` 取值（`all` / `some` / `none` / `collapsed`）是公开面删减，基线已推。

- 8d6e450: 整洁度归队（统一性审计的最后一批）。

  **令牌**：dialog / drawer 的宽度档提为 `--xh-overlay-sheet-w-sm/md/lg`（24/32/48rem）与 `--xh-overlay-drawer-w-sm/md/lg`（16/20/28rem），empty-state / result 的图标档提为 `--xh-glyph-size-xl/2xl/3xl/4xl`；`--xh-control-gap-lg` 此前与 md 恒等，改为 space-3（compact space-2）；补 `--xh-fg-warning` / `--xh-fg-info`（与 success 同构）。tokens README 写明 px 与 rem 的口径，以及「单行控件本体的槽一律叫 control」。

  **皮肤**：number-field 的 `--xh-number-field-input-h` 在 control 上用错部件名，改 `--xh-number-field-control-h`；spinner 三档归 glyph 尺寸族、anchor / pagination / steps / composer / menubar 的内衬对齐 control-px 阶梯；back-top / card / float-button / switch / dynamic-input 的阴影补使用者槽；timeline / typography / field / slider 的字面残留改令牌；30 处与令牌同值却不引令牌的兜底改引（15 处登记理由）；checkbox-group / transfer 的指示符字形与 checkbox 同一配方。菜单与列表族的条目高亮只认 `[data-highlighted]`（菜单族此前还并挂 `:focus` / `:focus-visible`）。

  **无障碍**：select 的触发器按 APG select-only combobox 打 `role=combobox` + `aria-haspopup=listbox` + `aria-controls`（popselect 是按钮式弹出保持 button）；image-viewer 触发器补 `aria-controls`；83 处 `aria-hidden` 统一写布尔；iconOnly 按钮没有 `aria-label` / `aria-labelledby` 时开发模式提醒一次（Vue / WC 把作者写在根节点上的可及名转告连接层）。

  **共享配方**：visually-hidden 的 9 条声明收成 headless 的 `VISUALLY_HIDDEN_STYLE`，六份 connect 引它；七份皮肤各自那份必须与 `visually-hidden.css` 逐条一致。

  **门禁**：`check-literal-fallbacks`（兜底字面量与令牌同值即红）、`check-visually-hidden`、`check-tone-contrast`（自算 oklch → WCAG 对比度，六族 × 两主题 26 组配对，1 组已知例外登记理由）、`check-aria-shapes`（aria-hidden 字符串写法 / listbox 触发器角色）；`check-elevation-role` 增「阴影必须带使用者槽」。

- bb47c3d: time-picker 的上午/下午在浮层里也成列：从此点得中，不必回到输入行敲。

  此前 12 小时制下浮层只排时分秒三列，上下午只有输入行里那一段能改——指针用户点开浮层，
  挑完时与分还得把手挪回段上，一次选值走两个地方。

  - 列的单位与分段输入里的段同名同域（新增 `dayPeriod`），恒排在末位、只在 12 小时制下出现；
    两格写 `'00'` / `'01'`，与这一段在 `aria-valuenow` 上报的数同一个域，
    选中比对、写值换算于是全都复用现成的那条路，浮层里挑与段上按 a / p 落到同一个 `setTimeDayPeriod`。
  - 新增 `getItemText`：格子上的文字改由它给，数字列还是格子自己的值，上下午列按 locale 译成
    「上午 / 下午」。两个适配器都改用它填文本，保证同构。
  - 上下午列跟着 min / max 收窄：当前小时翻到另一半天即出界时，那一格不可选（与时列互为对方的裁剪条件）。
    这与段上按 a / p 的处置不同——段上照写只做越界标注，列里则直接裁掉，两条路本来的语义就不一样。
  - 两端那一段的外角与浮层其余列一致；`granularity` 与它无关，`hour` 档也照排。

  `TimePickerColumn` 因此带上了单位的类型参数（缺省仍是全集，写 `TimePickerColumn` 的地方不用改）。
  date-picker 内嵌的时间面板恒为 24 小时制，用新增的 `DatePickerTimeUnit` 把「没有上下午那一列」写进类型里。

  顺带把 `custom-elements.json` 与 `public-surface.json` 重新生成：前者自 number-field 的
  control 部件落地起就没跟着更新过，后者漏了 kernel 的两个子路径入口。

- 35c9b65: 相似组件与组合组件的视觉、动效、行为收成一套口径。

  **盒的定义统一了。** 此前 16 个输入 / 选择控件有三种「盒」：9 家由 `control` 画描边与底、5 家由 `trigger`（一个 `<button>`）当盒、2 家由 `input` 自画。盒是 button 的那 5 家（select · cascader · tree-select · popselect · color-picker）没法把清空钮放进框里，只能贴在框外——这就是「清空钮位置不统一」的总根因。现在判据只有一条：**解剖里有 `control` 就是盒**，`trigger` 退化成盒内那颗 `flex: 1 1 auto; border: 0; background: transparent` 的按钮，聚焦环改画在 `control:focus-within` 上。cascader / tree-select / popselect / color-picker / text-field 的解剖新增 `control` 部件。

  **尾部按钮一律在框内最右。** 盒内布局恒为「内容区 `flex: 1` → 尾钮组 `flex: none`」。段位并排、没有单一容器的四家（date-field · time-field · date-picker · time-picker）新增 `segment-group` 部件把段位与分隔符包起来当内容区（date-picker 原有的 `input` 分段容器改名 `segment-group`，四家从此同名同职），`margin-inline-start: auto` 那套 hack 删掉。行内动作钮（清空 / 展开 / 明暗切换 / 加减）一律 `--xh-control-action-size` 方钮——number-field 的加减钮与 password-input 的明暗钮此前是「贴边的控件高钮」。

  **并排成对的面板定高。** 新增 `--xh-viewport-h-sm/md/lg`（12/16/24rem，compact 同比例收）。transfer 两侧列表此前是 `min 8rem / max 16rem`，条目搬走后整个组件跟着变矮——现在定高 `--xh-viewport-h-md`，左右等高、空侧也占满。cascader 的列、date-picker / time-picker 的时间列同样定高；单个浮层面板仍内容驱动，但补上了此前缺失的高度上限。

  **菜单族三家逐条同值。** `menu` / `menubar` / `context-menu` 共用同一台机器，皮肤却各写各的：menubar 根本没有 `item[data-state='open']` 这条规则，所以「发送到…」展开时不像 menu 那样加粗高亮。现在条目内衬 / 字号 / 圆角 / 行高 / 展开态 / 高亮态 / `content` 外观 / `separator` / `group-label` 全族同值，menu 补齐 `group` / `group-label` / `separator` 部件，子菜单箭头走字形令牌。navigation-menu 与 side-nav 的弹出面板按同族口径归队。

  **浮层面板与输入族小件归队。** `content` 一律双槽内衬 + 族档 min-w / max-w；cascader 的 48rem、color-picker 的 15rem、tour 的 22rem 等裸值改令牌（新增 `--xh-overlay-max-w-xl`）；label 颜色与间距、图标尺寸随档、聚焦环私有槽（invalid 时变红）、`:focus-within` 的禁用守卫、disabled / readonly 的三样齐——逐条统一。password-input 的明暗钮用上了新的 `--xh-glyph-mark-eye` / `-eye-off` 字形令牌。

  **门禁**：`check-control-box`（盒结构 12 条判据）、`check-panel-height`（面板高度只走滚动面令牌、并排面板必须定高）、`check-family-parity`（菜单族 / 分段族 / 下拉族 / 气泡族逐条同值）。

  公开面：五家 `--xh-<c>-trigger-*` → `--xh-<c>-control-*` 槽改名、date-picker 的 `input` 部件与 `XhDatePickerInput` 组件改名 `segment-group` / `XhDatePickerSegmentGroup`、`--xh-hover-card-font-size` 与 transfer 的 `-list-min-h` / `-list-max-h` 删除，共 43 项，基线已推。

- 520b847: 周序号成为一等部件 `week-number`，不再由使用者自己拼一列出来。

  上一版只把数字算出来（`panel.weekNumbers`），列宽得作者用行内 `grid-template-columns` 自己撑，
  库不管它的皮——同一份东西在不同项目里会长得不一样，这不是组件库该留的样子。

  - 解剖新增 `week-number`（可选部件，不写即不渲染），语义是这一行的表头（`role=rowheader`）：
    在 `role=grid` 里，一行的标号本就该是 rowheader，而不是又一个可选的格子
  - `getWeekNumberProps` / `getWeekNumberText` 两条，文字由两个适配器各自填，保证同构；
    表头那一格是占位、不带值，解析不了不抛、给空串占住列宽
  - 皮肤接管列宽与字样：摆了周序号格的行自动让出行首一列
    （`--xh-calendar-week-number-w`，默认 2.25rem），数字比日子小一号、颜色压下去、不跟着选中态走
  - 新增 `XhCalendarWeekNumber` / `XhDatePickerWeekNumber`；WC 侧写
    `<span data-xh-part="week-number" value="行首那天">` 即可

  选择器那条列宽规则写的是 `:not([hidden]):has(...)`——同特指度的规则谁在后面谁赢，
  不带这一道的话收起态会被这条 `display` 掀开（上一轮刚栽过一次，已有门禁拦着）。

- c2b9748: 对着成熟日期控件逐条比过，修三处与它们对不上的地方。

  **周选是「第几周 → 第几周」，不是「某天到某天」**

  此前点一下就把整份值替成那一周，第二下把第一下覆盖掉，压根挑不出跨周的区间。
  现在第一下落起点周，第二下落终点周，两端取各自朝外那一头——选出来的恒是整周的整数倍。
  反着挑（先点靠后那周）也对。悬停预览跟着走，从起点周一路铺到悬停那一周。

  **粗粒度视图的视窗每点一下就整窗翻页**

  视窗对齐那条按「月」算跨度，可粗粒度视图的一页不是一个月（月与季度是一年、年是十年）。
  于是点第二个面板里的格子会被判成「走出视窗了」，整窗跟着翻。
  按月挑一段 2026-04 → 2027-05，两个面板本该停在 2026 / 2027、中间十四格全亮，
  实际只剩五格、起点那一端都认不出来。对齐改为按视图的页长算。

  **周序号**

  新增 `isoWeekNumber`（ISO 8601，周一起算、含当年第一个周四那周为第 1 周），
  `CalendarPanel` 多一个与 `weeks` 逐行对应的 `weekNumbers`。周选时把它渲染成行首那一列，
  不然光看日期看不出挑的是第几周。自己算而不走 `Intl`——它至今没有周序号字段。

  顺带：`VALUE.SET` 落值时清掉挑到一半的那个起点，否则下一次点还以为在续上一段。

### Patch Changes

- 97cbb2a: 修两处日期选择器的交互缺陷：点第二个面板变成翻页、以及段位敲出来的值收不掉浮层。

  **点第二个面板里的日子会整窗往后推一格。** 视窗（最左那个面板是哪个月）此前直接由聚焦日反推，
  于是点第二个面板里的日子——聚焦日落到了下个月——视窗就跟着走，看着像「点一下翻一页、选不中」。
  多面板一上来这条就藏不住了。

  现在视窗与聚焦日是两件事：日历自己记着「用户翻到哪儿了」，聚焦日**走出视窗才**把它挪过去，
  且只挪到刚好露出那一天的那一端；落在窗内一动不动。三条路各自收口：

  - 翻页由 `pageVisibleStart` 独占（多面板下翻一页只挪一个月、落点仍在窗内，靠"走出去才挪"是推不动窗的）；
    受控 `focusedValue` 时宿主不写回，视窗也不动。
  - 点格子走"走出去才挪"，两条不叠加——叠加就走了双份。
  - 视窗在建机器时就钉住，不是等第一次改焦点才懒加载：内嵌进 date-picker 时日历的 `focusedValue`
    是受控的，点格子那一下宿主会先把它改成刚点的那天，懒到那时再钉就把「改之前看的月份」读成了「刚点的月份」。
  - 连接层保留同一条规则做最后推导，宿主直接改写 `focusedValue`（重新展开拉回选中值之类）也对得上。

  **段位敲出来的值收不掉浮层。** 日历上选完会自动收起，段位敲出来的不会——那时人还在打字，
  中途收起是打断。可触发钮如今是可选部件，于是这条路没有了收口手势。现在**段上按 Enter 收起**，
  与展开的 `Alt+ArrowDown` 成对。

- ada8a01: 全局配置做成真正的 ConfigProvider：全局默认 + 局部覆盖，两个适配器一份语义。

  **嵌套注入改成逐键合并。** 此前子树里再 `provideXhConfig` 会把外层整份遮蔽——只想改一句文案，外层的 `locale` 与 `portalContainer` 一并丢掉，而文档一直把「不同子树各注各的」当卖点。现在键缺席与写成 `undefined` 都算「这一层没说」，一律回落外层；同一个组件下的文案也按键并。

  **Web Components 侧补上作用域。** 新增 `<xh-config>`：包住一棵子树，里面的元素沿 DOM 祖先链解析配置，合并规则与 Vue 侧完全一样（那边找组件树，这边找 DOM 树）。`setXhConfig` 仍管整页。元素自己不渲染任何东西，`display: contents`。

  **新增两个字段。** `size` 是尺寸档的应用级默认（对齐 AntD 的 `componentSize`），落到每个声明了三轴 `size` 的组件上；`floating-panel` 的 `size` 是一对像素数、同名不同义，两侧都在豁免名单里。`scrollRoot` 交出真正在滚的那个元素——宿主把滚动搬进内容容器时 `body` 本身不滚，模态浮层的滚动锁此前是空操作。`dir` 刻意不收：它走 DOM，行为层从计算样式读，再加一条 JS 通道只会对不上。

  **补上三处漏接。** `context-menu` 与 `tree-select` 声明了 `translations` 却没走 `withXhConfig`，全局文案对它们一直静默失效；`XhTranslationOverrides['date-field']` 指的是 `DatePickerTranslations`（`startDate` / `endDate`），而 `date-field` 的文案是逐段映射，类型过得去、运行期 100% 不命中，现改为 `DateFieldTranslations` 并把它从空接口填成段位映射。

  新增 `check-config-wiring` 门禁：两侧配置面字段必须一致、`size` 豁免名单两侧一致且与 headless 的类型对得上、声明了 `translations` 或三轴 `size` 的 Vue 组件必须真接上配置通道。

- ac885c9: number-field 新增可选 `control` 部件:加减按钮叠进输入框内,与输入框成为视觉一体。

  此前加减钮与输入框是兄弟节点,受 HTML 约束进不了框内,只能三件并排。现在把输入框与两个按钮
  放进 `control` 部件,皮肤把描边、底色、聚焦环(改为 `:focus-within`)整体画在 control 上:
  框内 input 退成透明,减钮在左、加钮在右、输入框居中(顺序由作者模板决定),前后缀图标/文字
  直接流式插在 input 两侧,不用绝对定位;悬停/按下/贴边禁用沿用原有语义色。

  - **Vue**:新增 `XhNumberFieldControl`;`data-disabled` / `data-readonly` / `data-invalid`
    三个状态属性由 connect 落到 control 上。
  - **Web Components**:作者写 `<div data-xh-part="control">` 包裹即得同样的一体式。
  - **不写 control 时完全退回旧观感**:control 是可选部件,旧模板一行不改照常渲染,三档
    variant / tone / size 与旧式并排布局一致。

  一致性测试的 fixture 改成一体的 control 结构,两个适配器的 conformance 同步通过。

- Updated dependencies [d0202b2]
- Updated dependencies [7da1272]
- Updated dependencies [ed01a81]
- Updated dependencies [a321a50]
- Updated dependencies [8d35702]
- Updated dependencies [516bd46]
- Updated dependencies [9548330]
  - @xihan-ui/kernel@1.0.0-alpha.3
  - @xihan-ui/motion@1.0.0-alpha.3
  - @xihan-ui/behavior@1.0.0-alpha.3
  - @xihan-ui/machine@1.0.0-alpha.3

## 1.0.0-alpha.2

### Minor Changes

- 466f143: 新增两个包：`@xihan-ui/motion` 收动效原语，`@xihan-ui/animations` 收现成的动效。

  动效的东西原先散在三处：缓动表与减弱动效探测在 `behavior`，补间与帧循环在 `headless/src/shared`，两套缓动的档名和值还对不上。`@xihan-ui/motion` 把它们收成一处，并补上真正缺的两样——解析解弹簧与 Web Animations 的薄封装。缓动从此只有一份来源：CSS 侧的 cubic-bezier 串与 JS 侧的采样函数同名同源。弹簧按阻尼比分三支算沉降时长，与 dt=0.1ms 的四阶龙格-库塔积分逐点对拍。减弱动效在系统偏好之上叠了一层应用级 override，接得上产品自己的"减弱动效"设置项。

  `behavior` 与 `headless` 原样重新导出搬走的名字，公开面一个没少。

  `@xihan-ui/animations` 是建在上面的效果层：11 个进场预设、6 个注意预设、错开起播与文字拆分。一段动画是一份可 JSON 序列化的配方，能存进数据库、由界面下拉切换。减弱动效的降级由 `motion` 统一兜住，这一层不另开通道——降级只影响中间帧存不存在，不影响控制流。

### Patch Changes

- 3469066: 官网作为第一个真实消费方落地时暴露的四条问题，全部改代码，文档随后如实描述。

  **背景层不再压掉宿主用类名写的定位。** `createBackgroundSurface` 原先在建面时就无条件量一次宿主定位，
  量到 `static`（或算不出来的空串）就写一句内联 `position: relative`。而 Vue 的函数式 ref 在元素进文档
  之前触发，此时 `getComputedStyle` 什么都算不出，于是这一句必写——内联样式压过任何层里的规则，
  宿主用类名写的 `position: absolute` 从此再也赢不回来，塌成高度 0，画布跟着 100% × 0，
  不报错、不告警、什么都不画。

  改为：宿主自带定位（内联或类名）一个字不动；量出来是 `static` 才写兜底；**还没进文档时既不写定位、
  也不挂画布**——不在文档树里的画布逃不到别的祖先上，那句投机性写入因此整个不必发生。
  宿主进文档拿到盒子的那一刻由 `ResizeObserver` 定夺，销毁时撤销观察。
  没有 `ResizeObserver` 的环境退回原行为。

  **未注册的内置效果名，错误信息不再给行不通的建议。** 原先一律指向 `registerEffect()`，可它收的是
  效果对象不是名字，照着写连类型都不过，也不提示这个效果本就在包里、导出名叫什么。
  现在内置名单独给一条，点名 `registerBuiltinEffects()` / `registerEffects([xxxEffect])` 与直接传对象三条路。
  内置效果仍然不自动注册——注册表一旦静态引上这 14 个，每个用到 `createBackgroundSurface` 的应用都要
  多吃约 35 kB（gzip 约 8.6 kB），占整包四成。新增 `BUILTIN_EFFECT_NAMES` 纯字符串清单供校验用。

  **`TabsVariant` 补上 `line`。** 文档一直写「line / card / segment，缺省是 line」，类型里却只有两档，
  使用者自然写下的 `variant="line"` 编译不过。line 是缺省档、皮肤里没有它的选择器，
  显式写与不写渲染逐值相同。

  **`tokens.css` 自带完整层序声明。** 级联层的顺序由首次声明定死，而 `tokens.css` 原先只有
  `@layer xihan.tokens { }` 取值块。先引令牌再引皮肤（此前文档推荐的顺序）会让 `xihan.tokens`
  抢在 `xihan.reset` 前面注册，实际层序与 `layers.css` 声明的不符。现在两份入口各自带一份逐字相同的
  完整声明，谁先被引到层序都成立；重复声明幂等。新增 `check-layer-order` 门禁盯住两份不许漂移，
  `pnpm gate` 由十五项变十六项。

- 52729a1: 104 个组件全部留出 `<Comp>Translations` 的位，哪怕眼下一句文案都没有。

  原先只有 32 个组件有 `Translations` 类型，其余 72 个什么都没有。将来某个组件要外露一句读屏文案时，
  得同时补：类型、子入口导出、包级 barrel、`XhTranslationOverrides` 的一行、两个适配器的全局配置能否命中。
  五处漏一处就是「配了没生效」，而且不报错。

  现在类型一律先在，空接口也是接口：

  ```ts
  /** 读屏用的文案。本组件目前没有需要外露的文案，位先留着。 */
  export interface BadgeTranslations {}
  ```

  `XhTranslationOverrides` 相应从 31 条扩到 104 条，全局配置对每个组件都有落点。
  `date-field` 与 `date-picker` 共用一份文案的既有映射原样保留。

  新增 `check-translations-slots` 门禁守住两件事：每个组件都有自己的 `Translations`、
  且都挂进了覆盖表。加了新组件却忘了留位，当场红。`pnpm gate` 二十项 → 二十一项。

- ba3b3aa: 自定义元素补上全局文案层：`setXhConfig`。

  `provideXhConfig` 一直只有 Vue 适配器有。自定义元素拿不到 provide/inject，文案又是对象、
  只能走 property 不能走 attribute，于是 31 个元素只能在 JS 里逐实例各设一次 `.translations`——
  一个中文应用要为此写几十行。而 `guide/i18n.md` 通篇把 `provideXhConfig` 当作「这套机制」讲，
  一次都没提 Web Components，读的人会以为两端通用。

  现在两端各有一处全局出口，取值优先级一致：**实例 → 全局 → 组件内建默认（英文）**，
  `translations` 逐键合并。切语言再调一次 `setXhConfig` 即可，已挂载的元素跟着重渲。

  接线落在 `MachineController` 一处——31 个元素的机器 props 都从那里过，不必逐个改。

  `XhTranslationOverrides` 那张 31 条的映射表下沉到 `@xihan-ui/headless`，两个适配器共用一份。
  在 WC 侧另抄一份是唯一的替代方案，而两份 31 条的表迟早会漂。Vue 侧原样再导出，导出名不变。

  与 Vue 侧的两处差别写进文档了：`setXhConfig` 是整份替换而非深合并；它是模块级的，
  没有「只在某棵子树里换语言」的能力。

- Updated dependencies [466f143]
- Updated dependencies [7a5d898]
  - @xihan-ui/motion@1.0.0-alpha.2
  - @xihan-ui/behavior@1.0.0-alpha.2
  - @xihan-ui/kernel@1.0.0-alpha.2
  - @xihan-ui/machine@1.0.0-alpha.2

## 1.0.0-alpha.1

### Major Changes

- d43624c: 把跨组件已经分叉的名字统一回一套。part 名与 prop 名在 1.0 之后就是公开 API——皮肤按
  `data-part` 选择、使用者按 prop 名调用——改名一律是破坏性变更，所以趁 alpha 一次改完。

  **time-picker 的列表条目由 `option` 改叫 `item`。** 另外 32 个组件的列表条目都叫 `item`，
  只有它是 `option`。ARIA 角色仍是 `role="option"`（那是角色不是部件名），列里的候选值集合
  `TimePickerColumn.options` 也不动（那是数据不是部件）。

  迁移点：

  - `data-part='option'` 改成 `data-part='item'`；皮肤覆盖槽 `--xh-time-picker-option-*`
    改成 `--xh-time-picker-item-*`（共 10 个）。
  - Vue 组件 `XhTimePickerOption` 改名 `XhTimePickerItem`。
  - WC 的 `::part(option)` 改成 `::part(item)`。
  - headless 导出：`timePickerOptionQuery` → `timePickerItemQuery`、`findTimePickerOption` →
    `findTimePickerItem`、`timePickerOptionValue` → `timePickerItemValue`、
    `TimePickerOptionProps` → `TimePickerItemProps`。
  - `TimePickerApi` 上：`getOptionProps` → `getItemProps`、`isOptionSelected` → `isItemSelected`、
    `isOptionDisabled` → `isItemDisabled`、`focusedOption` → `focusedItem`。
  - 键盘规格号 `time-picker.kbd.option-*` → `time-picker.kbd.item-*`。

  **transfer 的数据入口由 `items` 改叫 `collection`。** 另外 17 个集合组件的数据入口都叫
  `collection`。单条的类型名 `TransferItem`、某一侧看得见的条目 `visibleItems`、纯函数
  `transferVisibleItems` 都不动——它们说的是「条目」，不是「数据入口」。

  迁移点：

  - Vue：`<XhTransferRoot :items="…">` 改成 `:collection="…"`。
  - WC：`el.items = […]` 改成 `el.collection = […]`（这个入口表达不成属性，本来就只能走 property）。
  - `TransferApi.items` → `TransferApi.collection`。

  **checkbox-group 的组内子部件对齐 radio-group。** 同一语义两套名字：checkbox-group 用
  `item-control` / `item-hidden-input`，radio-group 用 `indicator` / `hidden-input`。裸名是全仓
  多数（`indicator` 13 处、`hidden-input` 10 处），checkbox-group 随大流。`item-text` 不动
  （21 份解剖都这么叫）。

  迁移点：

  - `data-part='item-control'` → `'indicator'`，`data-part='item-hidden-input'` → `'hidden-input'`。
  - 皮肤覆盖槽 `--xh-checkbox-group-control-*` → `--xh-checkbox-group-indicator-*`（10 个），
    与 radio-group 的 `--xh-radio-group-indicator-*` 对齐。
  - `CheckboxGroupApi.getItemControlProps` → `getIndicatorProps`，
    `getItemHiddenInputProps` → `getHiddenInputProps`（两个名字 radio-group 早就在用）。
  - Vue 组件 `XhCheckboxGroupItemControl` → `XhCheckboxGroupIndicator`。

  **table 的空态部件由 `empty-state` 改叫 `empty`。** 部件名不该与组件的 scope 名撞车——
  `empty-state` 是一个独立组件的 `data-scope`，再拿它当 table 的部件名，写皮肤时
  `[data-part='empty-state']` 与 `[data-scope='empty-state']` 混在一起读不出谁是谁。
  combobox 早就叫 `empty`。独立的 `empty-state` 组件本身不动。

  迁移点：

  - `data-part='empty-state'` → `'empty'`。
  - `TableApi.getEmptyStateProps` → `getEmptyProps`。
  - Vue 组件 `XhTableEmptyState` → `XhTableEmpty`（`XhEmptyState*` 那一族是另一个组件，不变）。
  - WC 的 `::part(empty-state)` → `::part(empty)`。

  **transfer 的 `onSelectedChange` 改叫 `onSelectionChange`。** table 与 tree 都叫
  `onSelectionChange`。受控的 `selected` prop 与载荷字段 `{ selected }` 不动——那是「被勾中的值」，
  与回调名说的不是一回事。

  - `TransferSelectedChangeDetails` → `TransferSelectionChangeDetails`。
  - Vue 事件 `@selected-change` → `@selection-change`；WC 的 `selected-change` 事件同改。
  - `v-model:selected` 不变。

  **`size` 不再一名两用。** 三轴里的 `size` 是语气枚举，而 qr-code 的 `size` 是像素数值、
  splitter 的 `size` 是百分比数组——两者占着同一个名字却是完全不同的类型，使用者写
  `size="md"` 得到的是静默的错。

  - qr-code：`size` → `pixelSize`（WC 属性 `size` → `pixel-size`）。中心 logo 挖空区的
    `QrCodeLogoArea.size` 是模块数标量，不动。
  - splitter：数组值的一律改复数——`size` → `sizes`、`defaultSize` → `defaultSizes`、
    `onSizeChange` → `onSizesChange`、`onSizeChangeEnd` → `onSizesChangeEnd`、载荷字段
    `{ size }` → `{ sizes }`、机器事件 `SIZE.SET` → `SIZES.SET`、Vue 的 `v-model:size` →
    `v-model:sizes`、WC 属性 `size` → `sizes`。标量的不动：每块面板的 `collapsedSize`、
    `BOUNDARY.SET` 的 `size`、`setPanelSize`、`SplitterPanelState.size`。

  **没有合并的一处，记在这里免得后人重新翻案。** 就绪度审计说 pin-input 的 `onValueComplete`、
  editable 的 `onValueCommit`、slider 的 `onValueChangeEnd` 是「三个名字表达同一语义」，
  逐条读过源码后判定不成立：`onValueComplete` 是「每格都填满的那一刻」（值的形状谓词），
  `onValueCommit` 是「提交那一刻」（用户显式确认），`onValueChangeEnd` 是「一次操作结束」
  （手势结束，splitter 的 `onSizesChangeEnd` 用的是同一套）。三件不同的事，合并会让 API 更差。

### Minor Changes

- a19bbaa: 级联选择补空态兜底：新增 empty 部件，搜索无候选或 collection 为空（根列没有条目）时露面，其余时候带 hidden。

  - headless：`getEmptyProps` 管空态占位的露面与收起；`getSearchListProps` 无候选时带 `data-empty`，`getContentProps` 根列没有条目时带 `data-empty`；新增 `translations` prop（`empty` / `noMatch` 两键，默认英文）与 api 上并入默认后的完整一份。
  - vue：`XhCascaderContent` 自动补渲空态占位，`empty` 插槽可换内容，缺省文案按视图取无匹配或无数据；`translations` prop 接入全局 `provideXhConfig` 注入点（`translations.cascader`）。
  - web-components：新增可缺省的 `empty` 部件，元素代管其 hidden，文案归作者。
  - styles：空态占位居中排版（`--xh-cascader-empty-min-h` / `--xh-cascader-empty-p` / `--xh-cascader-empty-fg` 可覆写）；无候选时候选列表不再占位，根列没有条目时空列让位。

- ea78591: checkbox 与 switch 能进 HTML 表单了。表单字段组件从 18 个变成 20 个，五个缺口清完。

  **先纠正一条我此前记错的约束**：我曾把这两个记为「要单独一轮，因为 HTML 内容模型禁止 button 有
  交互后代」。查规范后不成立——interactive content 的定义里 `input` 那条写的是「**type 属性不处于
  Hidden 状态时**」，所以 `<input type="hidden">` 不是交互内容，放进 `<button>` 里是合法的。
  DOM 不必重构，与 color-picker、combobox 同一条路。

  - 新增 `hidden-input` 部件、`name` 与 `value` 两个 prop（`value` 缺省 `'on'`，与原生一致）。
  - **勾上才带 `name`**：没勾就整条不参与提交，这是原生复选框的语义。
  - **半选按未勾处理**：原生里 indeterminate 只是外观，提交与否看 `checked`。
  - Vue 侧由组件自己渲染（单体控件没有子部件插槽，作者递不进来），**给了 `name` 才有这个节点**——
    没给就与从前逐字节相同。WC 侧照旧由作者写 `data-xh-part="hidden-input"`。

  **两者的重置走转移而不是写 context**：它们的值就是机器状态（`on` / `off` / `indeterminate`），
  没有值 cell 可 reset。`FORM.RESET` 因此是一组带守卫的转移，受控时只发意图、非受控才真的转过去；
  已经停在默认态就不白发一次通知。

  如实记一处限制：`onCheckedChange` 的载荷刻意只有布尔（「用户交互的落点只可能是全选或全不选」），
  表达不了半选。所以回落点是半选时状态照常转、通知不发；受控且默认半选的组合因此拿不到重置。
  不为这一处去改已公开的载荷类型。

- 72dc39c: color-picker 能进 HTML 表单了。

  此前它既没有 `name` prop 也没有表单影子——放进 `<form>` 里提交，`FormData` 里没有这个字段。
  同仓 11 个组件早就做全了这件事，它是缺口之一。

  照仓内既成的形状补：新增 `hidden-input` 部件（`type=hidden`，排在解剖末位）、`name?: string` prop、
  `ColorPickerApi.getHiddenInputProps()`。影子产出的属性恰好五条——parts 属性、`type`、`name`、`value`、
  `disabled`——`type` 必须排在 `value` 前（改 type 会重置输入的值），`name` 不给就整条不产出、这份输入
  不参与提交，禁用时带原生 `disabled` 不提交值，只读照常提交。

  **这是纯增量**：影子是作者自己写的可选部件（Vue 侧新增 `XhColorPickerHiddenInput`，WC 侧新增
  `::part(hidden-input)`），不写它就不存在，既有 DOM 与皮肤选择器一个字节不变。

- a7e8755: combobox 能进 HTML 表单了。

  此前它既没有 `name` prop 也没有表单影子——放进 `<form>` 提交，`FormData` 里没有这个字段。

  **形状照 tree-select，不另起一套**：单个 `hidden-input` 部件（`type=hidden`，排在解剖末位），
  多选按逗号拼成一串。同为多值浮层选择器的 tree-select 已经是这个形状，combobox 换一种（比如
  一值一个影子输入、或隐藏 `<select multiple>`）会凭空造出第二套约定。

  如实记一笔：逗号拼串对含逗号的值不可逆，也不是原生的多值 `FormData`（`name=a&name=b`）。
  这是 tree-select 已有的性质，要改得两个一起改，是另一件事。

  纯增量：影子是作者自己写的可选部件，不写它就不存在，既有 DOM 与皮肤选择器一个字节不变。
  判据也按这个形状加——只在本用例的 fixture 里挂影子，其余用例的 order/counts 一条没改。

  **顺带被门禁逼出来的一件事**：加了 `name` 之后 `check-form-reset` 当场变红——带 `name` 就是表单
  字段，就必须认表单重置。combobox 因此一并接上了 `FORM.RESET`：值与输入串是两条独立受控轴各判各的，
  高亮锚点一并清（它指向的条目可能已被过滤掉）。表单字段组件从 17 个变成 18 个。

- e50a7c9: 复合控件开始响应表单重置。这一版落地机制本身与首个组件 radio-group，其余 16 个随后。

  实测过的缺陷：把本库的控件放进 `<form>`，调 `form.reset()`（或点 `XhFormResetTrigger`），
  显示与提交值都停在用户改后的状态——原生重置只还原原生控件，而这些控件的值攥在机器里，
  没有任何一处监听所属表单的 reset。

  **机制**：认重置的机器在根级声明一条无守卫、无载荷的 `FORM.RESET`，动作只做一件事——
  对若干个 cell 各调一次 `context.reset(key)`，即**重新求一遍那个 cell 自己的 `defaultValue` 表达式**
  再走原来的 `set`。落点因此与 cell 定义是同一份代码，不会各写一份而漂移；受控分支原样保留，
  所以「受控只发意图」是免费守住的。适配器侧只在唯一的机器接入点（Vue 的 `useMachine`）挂桥，
  组件文件零改动。

  一句话：`FORM.RESET` = 「把这个组件变回它此刻挂载会长成的样子」。

  **落点不取挂载时冻结的 `initial`，而是按当下 props 重算**。宿主换了 `defaultValue`（比如切去编辑
  另一条记录）就该回到新的那一份，这与原生 `reset()` 回到「当下的 default」一致。

  **受控且宿主没声明 `defaultValue` 时一动不动。** 这是最要紧的一条：cell 里那句 `?? 兜底` 把
  「宿主声明的默认值」和「组件的空值」烘在同一个表达式里（radio-group 是 `null`、rating 是 `0`、
  tags-input 是空数组）。照直落下去，受控分支会把这个空值当意图发给宿主——重置就从「没反应」
  变成「把宿主的数据抹掉」。`resetDeclaredValue` 把这一步挡住了，并有专门的判据钉着。
  **受控组件要拿到重置，必须显式传 `defaultValue`**，这是本库与「受控 reset 是纯空操作」的分歧点。

  **监听挂在锚点的 root node 上**，不挂在那个 form 上：form 会被条件渲染换掉、组件也会被搬走。
  归属在事件那一刻用 `closest('form')` 现算，因此嵌套表单不会误伤。重置被 `preventDefault` 拦下时
  不动——那时同表单的原生控件也没还原，组件单方面还原会拼出半份默认值。

  无 form、无 DOM、作者没写影子输入三种情形都不需要特别处理：归属判定不命中、服务端根本不挂效应、
  锚点是组件根节点而不是影子输入。

  BREAKING CHANGE: `Bindable` 新增必填成员 `reset()`，`ContextFacade` 新增 `reset(key)`。
  自建 `ReactiveRuntime`（写第三个适配器）的实现方需要补上 `reset`。仓内三处实现已全部跟进。

- 98d7ffe: 其余 16 个表单字段组件全部接上表单重置，并立一道门禁盯着以后新加的。

  现在 17 个带 `name` 的组件——checkbox-group、color-picker、date-field、date-picker、editable、
  file-upload、number-field、pin-input、radio-group、rating、select、slider、tags-input、text-field、
  time-field、time-picker、tree-select——放进 `<form>` 里点重置，都会回到各自的默认值。

  **逐组件不是一刀切**，几处照直做会错的地方分别绕开了：

  - `file-upload` 直写 cell，不走 `FILES.SET`：它的 intake 只在有文件通过校验时才写，空数组是空操作、清不掉列表。
  - `date-picker` 的重置不带 `src`：带了会命中 `closesOnSelect` 顺手收起浮层，或走进区间选择的截断分支。
  - `pin-input` 直写 cell，不走 `commitValue`：默认值是满格时它会白发一次「填完了」。
  - `color-picker` 的锚只在非受控时丢：锚是按值串缓存的色相，值受控时它还对应着宿主那份值，
    丢了会让灰度色的色相塌回 0°——值一个字节没变而色相滑块当场跳。
  - `rating` 一并清悬停缓冲，否则指针悬着会盖住重置后的显示。
  - `editable` 的 `committedValue`（Escape 撤销的落点）跟着值一起写：它的 cell 默认是 `prop('value') ?? …`，
    受控时直接重置会把它停在宿主旧值。
  - `tags-input` 的 `value` 与 `inputValue` 是两条独立受控轴，各判各的。
  - `tree-select` 的展开态不动：它不带 `name`、不参与提交，还原只会多派一次 `onExpandedChange`。
  - 焦点锚点、悬停位置、浮层开合、能力探测这类非表单 UI 状态一律不动——原生重置也不碰它们。

  **新增门禁 `check-form-reset`**：分母从源码扫出来（`*.types.ts` 的 props 里有 `name?: string` 即表单字段），
  不是手写名单——新加一个表单组件它自动进等式，忘了接线就红。豁免要写明理由，理由过期也报错。
  拿改动前的仓库实跑过它有分辨力。

- 239eb5d: 浮层箭头改为指向锚点，不再钉死在浮层中点。

  定位结果新增箭头落点：`PositionResult.arrow` 给出箭头中心距浮层起始缘的距离（上下两侧给 x、左右两侧给 y），由调用方在 `PositionOptions.arrow` 里交出箭头的尺寸与让开圆角的余量才计算，不要就缺席。落点算在翻面与挪位之后，两者的位移因此自动带上；锚点落在浮层之外时钳到最近的合法点。

  六个带箭头的浮层（popover / tooltip / hover-card / menu / context-menu / tour）接上这条链路：机器把箭头的量交给引擎，连接层把落点写成内联自定义属性，皮肤消费它、引擎没给时退回原来的居中。此前只要 placement 带 `-start` / `-end` 对齐、浮层比锚点宽、或引擎为避让把浮层挪了位，箭头就指向空处。

  tooltip 的箭头补了 `data-placement`，皮肤的四条侧向规则从挂祖先 positioner 改为挂箭头自己，与其余五个统一。

- a41b931: 进度条新增环形与仪表盘两种形态。

  - 新增 `variant` 轴：`line`（缺省，行为逐字不变）/ `circle` / `dashboard`，以及 `canvas`（承载环的 svg）与 `label`（环心那一块）两个可缺省部件。
  - 新增 props：`strokeWidth`（环的线宽，viewBox 单位，缺省 6）、`gapDegree` 与 `gapPosition`（仪表盘的缺口，缺省 75 度朝下）、`valueText`（进度不是百分比时给读屏念的那句话）。线宽是 prop 不是令牌——它改的是几何，半径要跟着往里收；线形的厚度仍走 `--xh-progress-thickness`。
  - 环的直径、底槽色、进度色与端点形状走令牌（`--xh-progress-size` / `-track` / `-range` / `-linecap`），几何由连接层算好写进标记，皮肤只上色。

  顺带两处修正：

  - 退化输入不再算成满进度：`max` 不为正或不是数时回落 100，`value` 不是数时按 0 处理（此前 `max=0` 会让进度算成满格）。
  - 线形的长度不再取整：`value=3 / max=8` 由 38% 改为 37.5%，相邻两档不会再看起来一样长。

- 24721f4: RTL 下浮层的 `start` / `end` 第一次真的翻过来了。

  皮肤层一直是干净的（108 份皮肤零物理方向属性），坏的是运行时那一半：定位引擎对文字方向完全无感，
  `alignOn` 把 `start` 直接算成物理左缘。于是 RTL 页面里 `placement="bottom-start"` 的浮层仍然贴着
  锚点左缘——而 `start` 在 RTL 里应当是右缘。15 个吃引擎坐标的浮层组件全受影响。

  - `PositionOptions` 与计算层新增 `dir`，缺省 `ltr`。
  - **只改写行内轴**：`top` / `bottom` 两侧的横向对齐随方向翻转；`left` / `right` 两侧的纵向对齐是块轴，
    与文字方向无关，一个像素都不动。这条有单独的判据钉着。
  - 15 个浮层组件把自己的 `dir` 接到引擎；其中 combobox、date-picker、mention、popover、time-picker、
    tooltip、tour 这 7 个此前连 `dir` 接口都没有，一并补上（可选 prop，纯增量）。

  不传 `dir` 与传 `'ltr'` 的结果逐字相同，所以既有用法一个像素都不变。

  仍未做完、如实记账：`Placement` 仍是物理的（`Side = 'top' | 'right' | 'bottom' | 'left'`），
  没有 `inline-start` 这类逻辑关键字；`RuntimeConfig.dir` 仍是死字段，方向还得逐组件传。
  这两件都是加法，不阻塞现在这一版。

- 4b949c2: 摇树第一次真的生效：只用一个组件不再拖来整个库。

  此前七个库包都是单入口打包，500+ 模块被摊平进一份 `dist/index.js`，`sideEffects: false` 随之失效——
  使用者只 `import { XhBadge }`，打出来的东西和全量 barrel 一样大。

  产物改为保留模块结构（每个源文件一份产物），实测（esbuild 打真实 dist，gzip）：

  | 用例                | 改前      | 改后         |
  | ------------------- | --------- | ------------ |
  | 只用 `XhBadge`      | 168,947 B | **538 B**    |
  | 只用 `XhButton`     | 168,947 B | **1,029 B**  |
  | 只用 `XhDialogRoot` | 168,947 B | **11,374 B** |
  | 全量 barrel         | 173,005 B | 178,768 B    |

  单组件占全量从 **97.7% 降到 0.3%**。全量 barrel 略涨 3%，是模块边界不再被合并的代价，值得。

  **判据补上了此前没有的分辨力。** `.size-limit.json` 原有 18 条全是整包 barrel，改回单入口不会让任何
  一条变红。新增三条带 `import` 字段的按组件预算（badge / button / dialog），退回打包形态时它们会
  立刻超标一个数量级。

  顺带修掉两处被这次改动照出来的既有缺陷：

  - **公开面基线虚高 81 个名字。** `build-public-surface.mjs` 抽类型名的正则里 `export` 是可选的，
    于是把打包版 d.ts 里那些**没有导出**的内部类型别名（`AccordionProps` 这类局部别名共 72 个）也算
    成了受 semver 约束的公开名。实测确认它们从来就 import 不到（`TS2305: has no exported member`）。
    正则补上 `export`，基线随之收敛。
  - **文档生成器只认 `declare`。** 拆包后 barrel 里不再有 `declare`，导致 102 页组件文档的
    「Vue 组件」整列凭空消失。改成 import 与 export 两种形态都收。

  新增一个公开类型 `TweenEasing`：`NumberAnimationEasing` 本就是它的别名，拆包后别名要能被命名，
  这一支就必须公开。

### Patch Changes

- 89d8c54: 修四处在真实宿主里才现形的缺陷，`hideOutside` 的入参形状随之变化。

  **嵌套浮层不再被外层罩死。** 对话框里再开一个对话框（或抽屉），内层 portal 到 `body` 之后也是
  `body` 的直接子元素，会被外层背景失活的 `MutationObserver` 一并打上 `inert`——看得见、点不动。
  层注册表新增 `elementsAbove(layer)`，给出栈中位于该层之上的各层全部节点；`dialog` 与 `drawer`
  把它并进背景失活的目标集。

  **破坏性变更**：`hideOutside(targets, scope, options)` 的第一个参数由 `Element[]` 改为
  `() => Element[]`。施加 `inert` 的时机横跨整个展开期，晚于调用时刻才挂载的节点必须也能被算进目标，
  定死的数组做不到。调用点把数组包成箭头函数即可。同时 `LayerRegistry` 新增 `elementsAbove` 成员，
  自行实现该接口的需要补上。

  **破坏性变更**：`@xihan-ui/machine` 的 `Dict` 改为从 `@xihan-ui/kernel` 转出。两个包此前对同一个
  名字给出不同泛型元数（`Record<string, T>` 与 `Record<string, any>`），从哪个包导入会决定
  `Dict<string>` 编不编得过。

  **首屏即展开的对话框与抽屉能服务端直出了。** `rendered` 的初值此前整块圈在「有 document」的分支里，
  服务端算不出它，只发一个 23 字节的空占位：首屏没有对话框、没有可被索引与读屏读到的正文，
  客户端水合时再整棵补出来。初值改取状态机的展开态。

  **没有 window 的宿主里不再抛异常。** `prefersReducedMotion`、`onReducedMotionChange`、
  `createEnvSignals` 的默认参数写的是裸 `window`，而默认参数在函数体的守卫之前求值——三者的注释都
  承诺 SSR 期回落，实际是 `ReferenceError`。改走 `globalThis.window`，签名不变。

- 0a57e2f: popconfirm 与 float-button 的组件文档页第一次有了 Props 表。

  这两个组件没有自己的机器，props 写成 `Omit<PopoverSchema['props'], …> & …` 这样的类型别名；
  文档生成器只认 `interface`，于是 102 页里这两页的 Props 小节整段缺席——不是「暂缺」，是压根
  没生成，页面上看不出少了东西。生成器改走类型检查器解析，其余 100 页产出逐字不变。

- Updated dependencies [e50a7c9]
- Updated dependencies [239eb5d]
- Updated dependencies [89d8c54]
- Updated dependencies [24721f4]
- Updated dependencies [4b949c2]
  - @xihan-ui/machine@1.0.0-alpha.1
  - @xihan-ui/behavior@1.0.0-alpha.1
  - @xihan-ui/kernel@1.0.0-alpha.1

## 1.0.0-alpha.0

### Major Changes

- bc65cb7: 首个公开版本：框架无关的 UI 基座。

  自研薄 FSM 内核 + headless（anatomy / machine / connect）+ 设计令牌与主题运行时 + 样式层，
  102 个组件在 Vue 与 Web Components 两套适配器上共用同一份内核，跨适配器一致性套件与
  真实 Chromium 里的无障碍扫描、浮层定位契约全绿。

  浮层定位、虚拟滚动、Web Components 响应式基类、代码着色、流式 Markdown 均为自研，
  运行时不带第三方依赖。

- 84b1aa3: 新增 Icon 原语，`@xihan-ui/icons` 整包重写为首方图标集。

  旧的 `@xihan-ui/icons` 是 27 个第三方图标集的聚合（约四万个图标），已整体移除并在
  npm 上弃用。新包只收自研图标，第一批 29 个覆盖组件库自用的全部语义，24×24 单色
  描边、`stroke-width` 2。

  用法：

  - `@xihan-ui/kernel` 导出 `IconRecord` / `IconNode` / `IconTag` 三个类型
  - `@xihan-ui/headless` 导出 `connectIcon` / `iconAnatomy` / `iconMeta` / `iconKeyboard`
  - `@xihan-ui/vue` 导出 `XhIcon`，`@xihan-ui/web-components` 注册 `<xh-icon>`
  - `@xihan-ui/styles` 新增 `icon.css`，`data-size` 与 `data-weight` 各三档

  图标记录是结构化节点数组而不是 SVG 字符串，渲染端逐节点建元素，运行期不经 HTML
  解析器。图标数据传的是记录本身而不是名字：按名字查表要把全表静态引进来，摇树会
  整个失效。

  WC 侧要在 `<svg data-xh-part="root">` 里留一个空的 `<g data-xh-part="glyph"></g>`
  作为授权点，元素只在它内部铺图元；不留这个空壳就一个节点都不动，手写内联 SVG 与
  `<use>` 引用两种写法因此都还能用。`icon` 是对象，只能走 property 传，属性里写不出来。

  可及名字两态互斥：`label` 给了非空白文本就输出 `role="img"` 与 `aria-label`，否则
  输出 `aria-hidden="true"`。只有图标的按钮请把名字写在按钮上而不是图标上，两处都写
  读屏会念两遍。

- e788896: Select 支持多选，选中值由单值改为集合，公开 API 破坏性变更。

  多选打开方式是 `multiple`：点中条目即在集合里增删该项，列表不收起；单选行为不变，只是选中值
  的容器形状统一成了数组（单选恒为长度 ≤ 1）。

  迁移点：

  - `SelectValueChangeDetails.value` 由 `string | null` 变 `string[]`。原先判空写 `details.value === null`
    的，改判 `details.value.length === 0`；取单选值写 `details.value[0]`。
  - `SelectApi` 的 `value` 与 `valueText` 由单值变数组，两者逐项对应；`setValue` 签名变
    `(next: string | string[]) => void`，裸串按单选简写处理；新增 `multiple`。
    想拿「显示成什么字」不必自己拼，用 `displayText`：有选中取选中项文本（多选按半角逗号加空格连起来），
    否则取 `placeholder`。
  - Vue 默认插槽暴露的 `value` 与 `setValue` 随之变化；`update:value` 的载荷由单值变数组，
    因此 `v-model:value` 绑定的变量类型要一并改。`value` / `default-value` 两个 prop 仍接受裸串与 `null`。
  - WC `value-change` 事件的 `detail` 由 `{ value: string | null }` 变 `{ value: string[] }`；
    新增 `multiple` 属性。`value` 属性只递得进单值，多选集合请写 property。
    表单影子 `hidden-select` 不再写 `value`，选中态一律由 `option` 的 `selected` 表达（多选时开原生
    `multiple`）—— 靠读 `hidden-select.value` 反查选中项的代码要改成读 `selectedOptions`。

### Patch Changes

- Updated dependencies [bc65cb7]
- Updated dependencies [84b1aa3]
  - @xihan-ui/kernel@1.0.0-alpha.0
  - @xihan-ui/machine@1.0.0-alpha.0
  - @xihan-ui/behavior@1.0.0-alpha.0
