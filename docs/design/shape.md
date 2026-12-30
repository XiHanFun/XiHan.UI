# 形状与边界

圆角与边线最容易长出第二套规则：一个组件 6px、另一个 5px，看着都差不多。这一页的规则是：圆角只有一颗种子和一组形状角色，描边只有三档宽度，边界只由描边承担。三条都由门禁逐份皮肤扫。令牌本身怎么分层见[设计令牌](/concepts/design-tokens)，怎么覆盖见指南的[设计令牌与主题](/guide/theme)。

<DesignShapeRadiusDiagram caption="一颗种子按正系数乘出五档圆角，形状角色只引其中三档；circle 与 pill 不随种子，嵌套时内层圆角不超过外层减内衬" />

## 圆角阶梯

**规则**：圆角只有一颗种子 `--xh-radius-seed`（缺省 8px），`--xh-radius-2xs / xs / sm / md / lg` 依次是它的 0.25 / 0.5 / 0.75 / 1 / 1.25 倍（缺省 2 / 4 / 6 / 8 / 10px）。组件不引这一层，只引下表的形状角色；角色之外的档不直接给部件用。

**为什么**：系数恒为正，任何种子都得到单调递增的刻度，嵌套圆角的比例也不会漂。换风格只改种子：[主题设计器](/design/theme-designer)的「方正」「圆润」就是把种子改成 4px、12px，各角色一起变。

**取舍**：如果让组件直接写像素或直接引 `--xh-radius-*`，主题改种子时有的组件跟、有的不跟；如果每个角色各给一个独立数值，「整体更圆一点」就要改五支令牌，还可能改出内层比外层圆的组合。

<XhTokenTable
  kind="radius"
  :names="['--xh-shape-inset', '--xh-shape-control', '--xh-shape-surface', '--xh-shape-overlay', '--xh-shape-sheet', '--xh-shape-circle', '--xh-shape-pill']"
  :notes="{
    '--xh-shape-inset': '4px（xs）· 嵌在控件、面与浮层里的小块：勾选方框、集合行（浮层里的选项与菜单项、Listbox / Tree 的行）、轨道里的段与滑块、字段里的已选标签、字段内的 field-inset 钮、色块、骨架屏文本条；柱形的远端与矩形树图格这类数据标记',
    '--xh-shape-control': '8px（md）· 按钮与字段：Button、TextField、Select trigger、Toggle、Kbd、Tooltip、Tabs / Steps trigger、Rating 条目；方签 Tag 与状态方签（ToolCall 状态、Approval / QuestionFlow 结果）、Alert 提示条、单选组 segmented 形态的轨道、日期与时间面板的快捷项',
    '--xh-shape-surface': '8px（md）· 成面的静态容器：Card、Panel、列表容器、Tabs segmented 的轨道、选择卡片、分页的描边方块',
    '--xh-shape-overlay': '8px（md）· 脱离文档流的弹层：Popover、Menu、Select / Combobox 等候选面板、Tour 气泡与无锚弹层；引用 surface，只改承载面圆角时浮层跟着走',
    '--xh-shape-sheet': '10px（lg）· 模态与强反馈面：Dialog、Command、Notification 卡片预设、Drawer 朝向页面的两个角；比浮层再圆一档。Notification 轻提示预设取 control',
    '--xh-shape-circle': '50% · 宽高相等的圆：头像、加了底框的 Icon、单选圈、开关与滑杆的拇指、Steps / Timeline 圆点、加载环、悬浮单图标动作、字段里的清空钮、日历日视图的日期格与「今天」圆点、图表的数据点',
    '--xh-shape-pill': '9999px · 只两类身份：状态 chip（Badge）与一维对象（开关轨道、滑杆与进度的轨道、滑动指示条、拖柄、滚动条滑块、位置指示点的当前拉长态）',
  }"
/>

强制规则：

- pill 只给胶囊身份；普通按钮、字段、卡片与浮层不用 pill。Tag 与结果标记是方签，取 control。
- 正方盒（`inline-size` 与 `block-size` 同槽）必须取 circle，不用 pill 冒充圆。
- 内层圆角不超过外层圆角减去内衬：surface 8px 的轨道留 2px 内衬，里面的段与滑块取 inset 4px；浮层 8px 留 4px 内衬，里面的选项行取 inset 4px；字段 8px、有标签时起始留 4px，里面的标签取 inset 4px。
- 相连控件（InputGroup、ButtonGroup）消除相接侧的圆角，不用负外边距伪造连接。
- 锚定浮层里的列表（Menu 族、Select、Combobox、TreeSelect、Mention、Cascader 列、时间列）与 Command、Listbox、Tree 的面板留 `--xh-space-1` 内衬，行取 inset，悬停与选中的面随行内缩；Transfer 的列表只留两侧内衬。
- 贴边铺满的通栏（Alert `banner`）不取圆角：它的边就是页面或容器的边，圆了会在两个角露出底下的页面。Drawer 贴住视口的两个角不取圆角，朝向页面的两个角取 sheet，要另定经 `--xh-drawer-radius`。
- 位置指示点（Carousel 指示器、Tour 进度点）是 6px 圆点、点距 8px，当前项拉长成 20px 胶囊。
- 亮色、暗色与紧凑密度不改变形状身份。
- PromptInput 是登记过的例外：对话输入条允许 `--xh-shape-surface`，静息描边仍是 `--xh-border-control`。

**在代码里**：`check-shape-scale` 拒绝皮肤直接引 `--xh-radius-*` 或写字面圆角；取 circle 与 pill 的部件要在它的身份表里登记。

## 描边宽度

<XhTokenTable
  :names="['--xh-stroke-thin', '--xh-stroke-thick', '--xh-stroke-strong']"
  :notes="{
    '--xh-stroke-thin': '1px · 一切描边与分隔线',
    '--xh-stroke-thick': '2px · 焦点环宽、导航指示条、Slider 轨道与拇指描边、进度与加载环、图表折线',
    '--xh-stroke-strong': '3px · LoadingBar 的厚度、Slider lg 档轨道、ImageCropper 裁切框的把手、Drawer 与 Resizable 的拖柄指示线',
  }"
/>

**规则**：皮肤里的描边宽度只写 `0`、三档描边令牌或组件槽，不写字面像素。

**为什么**：边框算在盒子尺寸里，控件高度表是按 1px 描边算出来的。某一份皮肤写成字面 `1px`，把 `--xh-stroke-thin` 调成 1.5px 时那一处不跟，相邻控件的可见高度就差半像素；按钮组、分段控件的合边算法也依赖同一个数。

**取舍**：三档覆盖了分隔、强调与把手。再细的 0.5px 线在低分屏上会被舍成 0 或 1，表现不稳定，不设这一档。

**在代码里**：`check-stroke-scale` 扫 `border` 与 `outline` 的简写和宽度长属性。

## 焦点环

**规则**：焦点环不随语气：一道 2px 实线 `--xh-ring-width`（= thick），偏移 `--xh-ring-offset`（负一个环宽），画在元素自己的盒内，外沿与边框外沿重合，不出盒、不改布局盒。环色 `--xh-ring-focus` 在实心面上也不换，改在环内侧衬一道 1px 底色间隔线 `--xh-ring-gap`。字段外壳聚焦时，换色的描边加内侧 inset 线合起来就是环（见下文「字段外壳」）。

**为什么**：环画在盒外会被滚动区、`overflow: hidden` 的卡片裁掉，首尾相接的行与格也会互相压住；画在盒内，元素放进什么容器里环都完整，应用侧不必给它留位。环外侧贴着承载面，`--xh-ring-focus` 对承载面成立 3:1。

**取舍**：盒内环会盖住边框，所以实心面（实心按钮、勾中的方框、日历选中格、色块）要靠底色间隔线把环与面分开；描边与环同色的小拇指把环收进描边以内。

**在代码里**：`check-focus-ring` 与 `check-focus-ring-surface` 不许皮肤改写环，实心面只能用库里那一支间隔线；关环的部件（如面板内嵌搜索）要登记由谁画焦点。

## 边界三选一

**规则**：任何根面与主面只能取下表之一，阴影与淡底都不作为边界：

| 形态 | variant | 描边 | 底 | 影 |
| --- | --- | --- | --- | --- |
| 描边 | `outline`（缺省） | `--xh-stroke-thin solid --xh-border-default`；字段与控件盒用 `--xh-border-control`（缺省档与 default 同色） | `--xh-bg-surface`；字段外壳与 SignaturePad 画布铺 `--xh-bg-field`，FileUpload 拖放区铺 `--xh-bg-subtle`，勾选方框与单选圈 `transparent`，露出宿主的面 | none（Card 加 `--xh-elevation-raised`） |
| 淡底 | `subtle` | `--xh-stroke-thin solid transparent`（占位边，换形态时尺寸不跳） | `--xh-bg-subtle`（有语气时 `--xh-tone-subtle`） | none |
| 无壳 | `ghost` | 不写 | 不写 | 不写；只允许分隔线 |

**为什么**：投影在暗色、高对比与打印下都会被削弱或去掉，淡底在白底页面上与承载面几乎同色。只有描边在所有环境下都读得出边界，所以边界只交给它，阴影只表达「抬起来了」。

**取舍**：如果允许阴影当边界，同一张卡片在亮色下有边、暗色下就没了；如果允许淡底当边界，淡底容器放进淡底页面就融化了。

- 有框与无框只走 `variant` 一条轴：`outline | subtle | ghost`，可按下的表面多一档 `solid`。不另设 `bordered`、`borderless` 这类私有轴。
- `--xh-border-subtle` 与 `--xh-border-strong` 不出现在根面 `border` 简写里，只作 `border-block-start` 一类分隔线与 `::after` 分隔伪元素；唯一的状态例外是字段外壳的悬停描边。
- raised 面（Card、Tabs segmented 的滑块）必带 `--xh-border-default` 描边，影只是加成；只有可交互时允许悬停抬升，Card 抬到 `--xh-elevation-lifted`。阴影见[阴影与材质](/design/shadow)。

**在代码里**：`check-surface-edge` 逐份核对受管部件的根面只取三种形态之一。

## 字段外壳

字段外壳（输入框壳、InputGroup 组壳、ColorPicker 控件、SignaturePad 画布）静息是描边形态，白底、聚焦换品牌描边：

- 静息 `--xh-bg-field`（缺省与承载面同色，即白底）+ `--xh-border-control` + `--xh-shape-control` + 无影。主题要淡底字段只改 `--xh-bg-field` 这一支。描边缺省档与浮层面板、卡片的 `--xh-border-default` 同色，页面里只有一种边线重量；高对比档才加深，对画布与面都不低于 4.5:1。
- 悬停底不变，描边升 `--xh-border-strong`。
- `focus-within` 底换 `--xh-bg-surface`（缺省档与静息同色）、描边换 `--xh-border-control-focus`，描边内侧再补一道 inset 线，合起来一个环宽，就是画在盒内的焦点环，不另画 outline；强制色档 inset 线被去掉，描边换 Highlight 并补一道同宽的 Highlight 环。
- 校验失败换 `--xh-border-invalid` 并铺 4% 失效色淡底，聚焦时让位给聚焦态。
- 只读与禁用填 `--xh-bg-subtle`；禁用不靠 `opacity`。
- 字段的 `subtle` 与 `ghost` 只限有壳容器内（InputGroup、Command 面板、Toolbar）使用，悬停与聚焦必须浮出 `--xh-border-control`。
- 字段里的清空钮有值且指针在字段盒上、或焦点在盒内时才出现，取 circle；触屏没有悬停，有值即常显。下拉一类的展开箭头只在清空钮显出来时让位。

**为什么白底而不是淡底**：淡底字段在淡底页面与淡底卡片里会和承载面同色，只剩一道描边可读；白底加描边在任何承载面上都是同一副样子。

**取舍**：白底字段在白色卡片里与卡片同色，靠描边区分；需要淡底的宿主写对应组件的底色槽，如 `--xh-text-field-control-bg: var(--xh-bg-subtle)`。盒里的清空钮、可见性钮按盒当前铺的底取悬停阶梯，由 Field Chrome 配方经 `--xh-action-host-bg-*` 向内下发，组件皮肤不各写一套。

登记过的例外：

- 面板内嵌搜索（Command、Cascader、TreeSelect、Transfer、SideNav）不画字段外壳，只画一道 `border-block-end` 下划线。聚焦不画环、下划线也不换色，插入符就是焦点指示。
- SignaturePad 按 `aspect-ratio` 撑高，不投影字段配方而自绘外壳，值必须与字段规则一致。

## 其余控件盒

字段外壳之外带边框的控件盒：

- FileUpload 拖放区是一块可放置的面：静息铺 `--xh-bg-subtle` 淡底、画 1px `--xh-border-control` 虚线；悬停描边升 `--xh-border-strong`、淡底升一档，拖入换品牌描边，底仍是中性淡底一档。
- Checkbox、CheckboxGroup、Transfer、Table 的方框与 RadioGroup、QuestionFlow 的圆圈是 16px 的小盒，透明底、描边重一档取 `--xh-border-strong`，一眼认得出；悬停升 `--xh-border-control-hover`。
- Switch 轨道是实体面，静息不画描边，只读与失效才换有色的一圈。
- `--xh-bg-canvas` 保留给自动填充遮罩、色块选中环等必须不透明的地方，不作控件盒的底。

## 选中与当前态的标记

**规则**：按语义分类，每类只允许一种标记：

| 语义 | 对象 | 唯一标记 |
| --- | --- | --- |
| 对号集合的选中 | Select、Combobox、TreeSelect、Cascader、时间列、Mention、Tree、Listbox、TagGroup | 透明底 + 行尾对号（`--xh-fg-brand`），正文颜色保持静息，字重升到 medium。Tree、TreeSelect、Listbox 与 Cascader 的多选改用行首勾选框，半选在方框里画横杠；TagGroup 保持标签自身的面，只多一枚文字后的对号 |
| 快捷项的选中 | 日期与时间选择器的快捷项 | 静息就是淡底小钮，选中只多一枚行尾对号，面、字色与字重都不变 |
| 页内持久集合的选中 | Table 行、Transfer、GridList、SideNav 当前项、选择卡片 | `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle`；Table 行、Transfer、GridList 另有行首勾选框。SideNav 当前项字重提到 semibold、行取 surface 圆角，不画指示条 |
| 导航当前页 | Tabs line、Anchor、NavigationMenu、Breadcrumb | 透明面 + 2px 指示条 + `--xh-fg-brand` + medium；Breadcrumb 当前页不可点，取正文色 + medium、无指示条 |
| 格状当前 | Steps 当前步、Calendar 选中格 | 实心 `--xh-bg-brand` + `--xh-fg-on-brand`，不加粗 |
| 分页当前页 | Pagination 条目 | 品牌描边 + `--xh-bg-brand-subtle` + `--xh-fg-on-brand-subtle`，不加粗（字重一变页码就变宽） |
| 开关型（有滑块） | Tabs segmented | 淡底轨道内的白色抬起滑块：`--xh-bg-surface-raised` + `--xh-border-default` + `--xh-elevation-raised` |
| 分段选中 | 单选组 segmented 形态 | 字段同款轨道内的实心主色滑块 `--xh-bg-segment-selected`（与 `--xh-bg-brand` 同值），字 `--xh-fg-segment-selected`（反白）+ medium |
| 开关型（无滑块） | Toggle、ToggleGroup 条目、Toolbar 的 `aria-pressed` 项 | 实心 `--xh-bg-brand` + `--xh-fg-on-brand`；ToggleGroup 的 `subtle` 变体才退回品牌淡底 |
| 展开路径与打开中（不是选中） | Menu、Menubar、NavigationMenu 的触发器，Cascader 与 SideNav 的展开路径，日期与时间触发器 | 与所在家族悬停同档的中性面，不用品牌色、不加粗 |

**为什么**：一类语义同时出现两种标记（又是品牌淡底、又是对号），使用者分不清哪个才是「选中」；不同语义共用一种标记（展开路径也涂品牌色），打开的子菜单就被读成已选项。

**取舍**：对号集合不涂行面，因为它们多半在浮层里、行很密，整行涂色会和悬停面打架；页内持久集合涂行面，因为它们在页面上停留很久，要能一眼扫到选了哪几行。

- 选中对号一律落在行尾，不放行首：行首一格归前导图标、展开箭头、拖拽把手与勾选框。多选的标记是勾选框，落在行首。
- 选中又禁用只有一个式子：选中面往承载面兑一半，仍看得出选的是哪一个、又一眼看出动不了。
- `--xh-bg-brand-subtle` 专属「选中与当前」，不给「今天」与「打开中」：Calendar 的今天是数字下方一颗 4px `--xh-fg-brand` 圆点，数字保持正文色。Steps 走过的步是一枚品牌对号、不垫圆底；作者给它写了序号时是唯一例外，取品牌淡底 + 品牌字（走过的步与当前步同属一段已点亮的进度）。点状形态的圆点不盛内容，三态由形状区分：没走到的空心圈、走过的实心标记色、当前步实心品牌并放大一档。

**在代码里**：`check-selection-marker` 逐成员核对每类只用一种标记；集合行的标记由 Collection Item 配方按 `data-xh-collection-context`（`overlay`、`page`、`nav`）分派，皮肤只映射桥接槽。

## 相关

- [色彩](/design/colors) · [阴影与材质](/design/shadow) · [组件家族与模式](/design/patterns)
- 指南：[设计令牌与主题](/guide/theme) · [皮肤与样式分层](/guide/styling)
