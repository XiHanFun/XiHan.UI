来源：https://ui.docs.xihanfun.com/design/layout

# 布局

布局的尺度只有一把尺：4px 网格。间距、控件高度、字段宽度、面的内衬、断点全部锚在它上面，组件里没有第二套数。这一页讲这把尺怎么分档、密度怎么收紧、字段与浮层为什么是固定宽，以及断点与表单排布的规则。

> 图：间距阶梯以 4px 为步长，2 / 6 / 10px 三个半阶只作几何补偿；控件三档高度在紧凑密度下各降 4px

## 间距阶梯

<XhTokenTable
  kind="space"
  :names="['--xh-space-0_5', '--xh-space-1', '--xh-space-1_5', '--xh-space-2', '--xh-space-2_5', '--xh-space-3', '--xh-space-4', '--xh-space-5', '--xh-space-6', '--xh-space-7', '--xh-space-8']"
  :notes="{
    '--xh-space-0_5': '半阶补偿：图标基线、几何对齐',
    '--xh-space-1': '紧挨着的：图标贴文字、小控件的内部间隙',
    '--xh-space-1_5': '半阶补偿：紧凑控件',
    '--xh-space-2': '同一组里的相邻项：字段标签与控件、控件内图标与文字（md）',
    '--xh-space-2_5': '半阶补偿',
    '--xh-space-3': '控件的行内内衬（md）',
    '--xh-space-4': '不同信息组之间',
    '--xh-space-5': '表单字段之间',
    '--xh-space-6': '区块之间',
    '--xh-space-8': '页面级分段',
  }"
/>

**规则**：

- 所有 padding、gap 与布局间距走令牌。
- 2 / 6 / 10px 只用于图标基线、紧凑控件与几何补偿，不出现 5 / 7 / 9 / 13 / 15px 这类散值。
- 信息关系越紧密间距越小，不同信息组至少提升一个档位。

**为什么**：间距表达的是关系。标签与它的控件隔 8px、两个字段隔 20px，读者不用看分组框就知道谁和谁是一组；如果间距随手取值，关系就读不出来。只用 4 的倍数，相邻组件的边缘落在同一条网格线上，并排的卡片、表单列与侧栏能对齐。

**取舍**：4px 网格比 8px 网格细，紧凑界面有更多档可选；代价是档位多了容易乱用，所以按「关系越近越小」的原则给每一档一个用途。半阶只用于补偿：比如 16px 的图标放进 28px 高的控件，上下各留 6px。

**在代码里**：

- 面的内衬只走 `--xh-surface-*`（`px-sm / md`、`py-sm / md`、`pad-xs … xl`）。
- 页面分段走 `--xh-section-py-*`，纵向堆叠的间隙走 `--xh-stack-gap-*`。
- 布局组件的列隙走 `--xh-layout-gap-xs … xl`，列的最小宽走 `--xh-layout-col-min-xs … lg`。
- stylelint 规则拒绝内衬与间隙写裸长度；`check-spacing-slots` 要求每处内衬与间隙都留一个使用者覆盖槽；`check-size-ladder` 要求三档私有槽在两种密度下都严格递增。

## 控件高度与密度

<XhTokenTable
  :names="['--xh-control-h-sm', '--xh-control-h-md', '--xh-control-h-lg']"
  resolve
  value-label="comfortable（缺省）"
  :modes="['compact']"
/>

**规则**：md 是缺省尺寸；同一 `size` 不随断点自动改变高度；一行里的输入框、下拉、按钮同档等高。

**为什么**：控件高度是跨组件对齐的那把尺。一行里的输入框、下拉、按钮各自凑一个高度，就再也对不齐；尺一改，凑出来的那个也不跟着走。高度不随断点变，是因为同一个页面在窄屏上突然变矮或变高，会让用户以为换了一种控件。

**取舍**：需要更紧的界面时切密度，而不是逐个组件改 `size`：密度是环境轴，一处切换整片区域一起收紧，组件之间的相对关系不变。

尺寸档同时换这几样：

| 槽 | sm | md | lg | 紧凑档 |
| --- | ---: | ---: | ---: | --- |
| 高度 `--xh-control-h-*` | 28 | 32 | 36 | 24 / 28 / 32 |
| 行内内衬 `--xh-control-px-*` | 8 | 12 | 16 | 6 / 8 / 12 |
| 内部间隙 `--xh-control-gap-*` | 4 | 8 | 12 | md、lg 收紧 |
| 控件内图标 | 16 | 18 | 20 | 不变 |
| 控件字号 `--xh-control-font-*` | 随档 | 随档 | 随档 | 不变 |

按钮这类文字档动作控件的行内内衬宽一档：sm / md / lg = 12 / 16 / 20px，让文字两侧更松。

**密度只收紧盒子**：`data-density="compact"` 收紧高度、内距、间隙和勾选框这类指示器，不缩字号与控件内图标。字号一缩，紧凑档恰恰用在的数据密集页面就更难读。

其余几类与控件高度挂钩的尺寸：

- 图标按钮的视觉盒遵循同一高度；粗指针命中区至少 44×44px，用伪元素扩展，不改布局盒。日历网格的格子首尾相接，外扩会压到相邻格：粗指针下行距与列宽下限加到 44px，格子本身就是 44×44 的触摸盒，日期钮仍是 24px 的圆。
- PinInput 的格是字段外壳，边长取 `--xh-control-h-*`，与同一行里的字段等高。
- 浮在内容之上的圆钮（Carousel 翻页、回到底部等 floating 动作钮）走 `--xh-control-box-sm / md / lg` = 28 / 36 / 44px（紧凑 24 / 32 / 40px）；独立浮在页面一角的 FloatButton 与 BackTop 的 md 档取 `--xh-control-float-md` = 40px（紧凑 36px），sm / lg 仍取 box 档。
- 盛内容的圆（Avatar、带框 Icon）直径取 `--xh-control-h-*`，与同档控件等高；Steps 序号圆点是状态圆，取 `--xh-marker-size-sm / md / lg` = 24 / 28 / 32px（紧凑 20 / 24 / 28px），比同档控件矮一档。
- 导航行（SideNav 的分支与链接）比同档控件高一截：`--xh-nav-row-h-sm / md / lg` = 32 / 40 / 44px（紧凑 28 / 36 / 40px），整列扫读更松。
- 状态 chip（Tag）比同档控件矮一截：`--xh-chip-h-sm / md / lg` = 20 / 24 / 28px（紧凑 18 / 20 / 24px）。

**在代码里**：`check-control-height` 要求可交互控件的高度只来自控件尺度令牌且档位对得上，`check-coarse-target` 查细指针 24×24、粗指针 44×44 两档命中区。

## 字段的宽度

**规则**：单行字段不传尺寸时一族同宽，根缺省 `inline-size: var(--xh-control-w)`（16rem），宽度不随内容走，选中一条很长的选项，触发器也不变宽，文字在盒内截断。另有一条底线 `--xh-control-min-w`（12rem）：字段被 flex / grid 容器压缩时收到这里为止，容器比底线还窄时收成容器宽，不越出去。

**为什么**：一个表单里的输入框、选择器、日期选择器宽度各不相同，表单就排不整齐；随内容变宽的选择器在用户选值后会推挤同一行的其他控件。

**取舍**：

| 选择 | 得到 | 代价 |
| --- | --- | --- |
| 缺省固定宽（现行） | 字段一族同宽，选值前后不跳动 | 长选项被截断；需要更宽时要显式改 |
| 随内容撑开 | 内容总是完整可见 | 同一行的控件互相推挤，表单列对不齐 |
| 缺省铺满容器 | 放进表单天然对齐 | 放在工具栏、筛选条里会撑满整行 |

所以放进表单字段（Field）时，字段族控件铺满字段宽，跟着表单的列走；Field 之外保持缺省宽，要铺满由使用者改 `--xh-control-w` 或在根上写 `inline-size: 100%`。横排一行流的表单里字段仍取缺省宽，免得字段宽与表单宽互相依赖塌成内容宽。

盒里与已选标签并排的输入框（TagsInput、多选的 Combobox）另有一条 `--xh-control-input-min-w`（4rem）：标签再多也给打字留出这一截，TagsInput 的输入框换到下一行，多选 Combobox 的标签先截断、再折进 +N。

登记过的例外只有几件：

- DateRangePicker 与别的字段同取缺省宽：起止两组按日带时刻的段位放不进时，两组按各自内容宽的比例一起收，各在组内裁掉放不下的段位，键盘走到时组跟着滚过去；要整段露出，经 `--xh-date-range-picker-control-w` 钉宽。
- PinInput 由格数与格宽定宽；PromptInput 铺满宿主。
- Pagination 里的每页条数选择器按内容定宽。

**在代码里**：`check-control-box` 逐条核对输入与选择族的盒结构与缺省宽，例外登记在它的豁免表里。槽名与放开方式见指南的[皮肤与样式分层](/guide/styling)。

## 侧栏的宽度

<XhTokenTable
  :names="['--xh-sider-w', '--xh-sider-collapsed-w']"
  :notes="{
    '--xh-sider-w': '展开',
    '--xh-sider-collapsed-w': '折叠成图标栏',
  }"
/>

页面侧栏的两档宽度只有这一处真源：[Layout](/components/layout) 的侧栏与 [SideNav](/components/side-nav) 缺省都读这两支令牌。改令牌，两件一起换宽；只改一处时写该组件的覆盖槽（`--xh-layout-sider-w` / `--xh-layout-sider-collapsed-w`、`--xh-side-nav-w` / `--xh-side-nav-collapsed-w`），槽压过令牌。SideNav 放进 Layout 的侧栏时，侧栏内衬缺省归零，导航正好铺满侧栏。

## 断点

<XhTokenTable
  :names="['--xh-breakpoint-sm', '--xh-breakpoint-md', '--xh-breakpoint-lg', '--xh-breakpoint-xl']"
  :notes="{
    '--xh-breakpoint-sm': '手机横屏起',
    '--xh-breakpoint-md': '平板；浮层里的多列面板在此以下改单列',
    '--xh-breakpoint-lg': '桌面；Layout 的 siderBreakpoint 常取这一档，以下折叠侧栏',
    '--xh-breakpoint-xl': '宽桌面',
  }"
/>

**规则**：断点只用 `min-width` 自窄到宽依次接管，写了哪档就在哪档切换；只在窄档生效的规则写它的补集 `not all and (min-width: …)`，不写 `max-width`，也不写区间写法 `(width < …)`。

**为什么**：`max-width: 640px` 在 640px 这一点上与 `min-width: 640px` 同时成立，同一宽度下两档规则叠在一起；只用 `min-width` 时每个宽度只落在一档。区间写法要 Safari 16.4 起才认，高于库声明的浏览器底线，不认它的引擎把整条查询判作不成立、规则静默丢失，门禁 `check-css-floor` 因此拒绝在 `@media` 里写区间。媒体查询不改选择器权重，所以按断点覆盖样式时不会意外压过别的规则。

**取舍**：CSS 自定义属性在媒体查询里不生效，`@media (min-width: var(--xh-breakpoint-md))` 是无效写法，所以皮肤里只能写断点的字面量；门禁 `check-breakpoints` 要求每个查询里的宽度都出自断点令牌清单，替代 `var()` 的约束力。脚本里要按断点换结构时读同一份令牌，见指南的[行为原语](/guide/behavior)。

多数「窄处坏掉」的问题不靠断点解决：`flex-wrap`、`min-inline-size: 0`、`overflow-wrap`、把死地板改成能让步的 `min(…, 100%)`，这些规则在窄视口与窄容器（1280px 宽屏里的 260px 侧栏）两种情形下同时成立，而断点只看视口。

## 布局组件

| 组件 | 管什么 |
| --- | --- |
| [Layout](/components/layout) | 页面骨架：页头、侧栏、内容、页脚；侧栏可折叠、可在断点以下改成覆盖层 |
| [Flex](/components/flex) | 一维排列，间隙走 `--xh-layout-gap-*` |
| [Grid](/components/grid) | 二维栅格，列的最小宽走 `--xh-layout-col-min-*` |
| [Masonry](/components/masonry) | 瀑布流 |
| [Splitter](/components/splitter) / [Resizable](/components/resizable) | 可拖动分栏与可拖动尺寸 |
| [Separator](/components/separator) | 分隔线，缺省取 `--xh-border-default` 并自带留白（横线上下各 20px、竖线左右各 12px） |
| [ScrollArea](/components/scroll-area) | 组件内滚动面，自绘条或原生细条 |

布局原语只接受令牌化的间距与断点，不承载语义角色，也不长出交互状态；需要语义的排列（列表、网格导航、表格）用对应的集合组件。为什么布局原语可以不满足「新增组件」的条件，见[设计原则](/design/principles#是否新增组件)。

## 表单排布

[Form](/components/form) 有四种排布：

| `layout` | 排法 | 适合 |
| --- | --- | --- |
| `vertical`（缺省） | 标签在上、控件在下，纵向一列 | 大多数表单；窄屏与长标签都不会挤 |
| `horizontal` | 标签左置两列，整表标签列宽由 `--xh-form-label-w` 统一对齐（缺省为表单宽的 5/24） | 字段多、标签短的后台表单，节省纵向空间 |
| `inline` | 横向一行流，放不下自动换行 | 筛选条、搜索条 |
| `grid` | 等宽列网格，列数 1 – 4，可逐断点声明，单个字段可跨列或占满整行 | 字段多、需要多列对齐的录入页 |

间距规则：

- 字段标签与控件隔 `--xh-space-2`；说明与错误文案紧贴控件，占一行最小高 `--xh-space-5` 的辅助行。
- 字段与字段之间走 `--xh-form-gap`（缺省 `--xh-space-5`）。没报错时，留给错误文案的那一行空着，就是项距的一部分；报错时错误文案落进这一行，字段不会因此撑高、把下面的内容往下推。
- `inline` 列距 `--xh-form-inline-gap`（缺省 `--xh-space-6`）、行距 `--xh-form-inline-row-gap`（缺省 `--xh-space-2`）。

**取舍**：为错误文案预留一行，空表单看起来字段间距略大；不预留的话，每次校验失败下方所有字段都会跳一下。

## 浮层尺寸

锚定浮层的宽高走 `--xh-overlay-*`：

| 槽 | 值 |
| --- | --- |
| 面板最小宽 `--xh-overlay-min-w` | 12rem |
| 菜单最小宽 `--xh-overlay-menu-min-w` | 10rem |
| 最大宽 `--xh-overlay-max-w-sm` / `--xh-overlay-max-w` / `-lg` / `-xl` | 16 / 20 / 24 / 48rem |
| 菜单与候选列表最大高 `--xh-overlay-menu-max-h` | 20rem（紧凑 17rem） |
| Dialog 宽 `--xh-overlay-sheet-w-sm / md / lg` | 24 / 32 / 48rem |
| Drawer 宽 `--xh-overlay-drawer-w-sm / md / lg` | 16 / 20 / 28rem |

浮层宽度按内容分三种，不由组件自定：

| 类型 | 组件 | 宽度 |
| --- | --- | --- |
| 列表型 | Select、Combobox、TreeSelect 的候选面板 | 锚在字段盒上、与它等宽；长选项在条目里截断，面板不随最长的一条变宽 |
| 面板型 | DatePicker、TimePicker、ColorPicker、Cascader 等带网格或多列的面板 | 按内容的自然宽度，与字段盒起始对齐 |
| 菜单 | Menu、ContextMenu、Menubar | 按条目自然宽度，受最小宽与最大宽夹取，不跟随触发器 |

锚定浮层同时接可用高度与可用宽度：视口放不下时先收自己，再翻面。定位怎么算见指南的[浮层定位](/guide/position)。

## 相关

- [形状与边界](/design/shape) · [字体](/design/typography)
- 指南：[皮肤与样式分层](/guide/styling) · [浮层定位](/guide/position)
