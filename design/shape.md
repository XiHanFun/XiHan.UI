来源：https://ui.docs.xihanfun.com/design/shape

# 形状与边界

圆角与边线是最容易长出第二套规则的地方——一个组件 6px、另一个 5px，看着都"差不多"。这里的规则是：圆角只有一颗种子、一条语义阶梯，边界只由描边承担，两者都由门禁逐条扫。

## 圆角阶梯

圆角只有一颗种子 `--xh-radius-seed`（缺省 8px），各档都是它的正系数倍：`--xh-radius-2xs / xs / sm / md / lg` 依次是 0.25 / 0.5 / 0.75 / 1 / 1.25 倍（缺省 2 / 4 / 6 / 8 / 10px）。组件不引这一层，只引下面的形状角色；换风格只改种子，各档按比例一起变，嵌套圆角的比例不漂。

<XhTokenTable
  kind="radius"
  :names="['--xh-shape-inset', '--xh-shape-control', '--xh-shape-surface', '--xh-shape-overlay', '--xh-shape-sheet', '--xh-shape-circle', '--xh-shape-pill']"
  :notes="{
    '--xh-shape-inset': '4px（xs）· 嵌在控件、面与浮层里的小块：勾选方框、集合行（浮层里的选项与菜单项、Listbox / Tree 的行）、轨道里的段与滑块（Tabs segment、单选组 segmented 形态）、字段里的已选标签、字段内的清空钮、表格行选择框、色块',
    '--xh-shape-control': '8px（md）· 控件本体：Button、Input、Select trigger、Toggle、kbd、tooltip、Tabs / Steps trigger、单选组 segmented 形态的轨道；方签 Tag、状态方签（ToolCall 状态、Approval / QuestionFlow 结果）与 Alert 提示条',
    '--xh-shape-surface': '8px（md）· 成面的静态容器：Card、Panel、列表容器、Tabs segment 的轨道、选择卡片、分页的描边方块',
    '--xh-shape-overlay': '8px（md）· 脱离文档流的弹层：Popover、Menu、Select / Combobox 等候选面板与无锚弹层；引用 surface，只改承载面圆角时浮层跟着走',
    '--xh-shape-sheet': '10px（lg）· 模态与强反馈面：Dialog、Notification 卡片预设、Drawer 朝向页面的两个角；比浮层再圆一档。Notification 轻提示预设取 control',
    '--xh-shape-circle': '50% · 宽高相等的圆：头像、单选圈、开关与滑杆的拇指、步骤圆点、加载环、悬浮单图标动作',
    '--xh-shape-pill': '9999px · 只两类身份：状态 chip（Badge；Tag 与结果标记是方签，取 control）与一维对象（轨道、进度条、指示条、手柄、滚动条滑块）',
  }"
/>

强制规则：

- 缺省 inset 4px、control / surface / overlay 8px、sheet 10px，都由种子派生；组件不写字面圆角，也不直接引 `--xh-radius-*`。
- pill 只给明确的胶囊身份；普通按钮、字段、卡片与浮层不用 pill。Tag 与结果标记是方签，取 control。
- 正方盒（inline-size 与 block-size 同槽）必须取 circle，不得用 pill 冒充圆。
- 内层圆角不超过外层圆角减去内边距：surface 8px 的轨道留 2px 内距，里面的段与滑块取 inset 4px；浮层 8px 留 4px 内距，里面的选项行取 inset 4px；字段 8px、有标签时起始留 4px，里面的标签取 inset 4px。相连控件（InputGroup、ButtonGroup）消除相接侧圆角。
- 锚定浮层里的列表（Menu 族、Select、Combobox、TreeSelect、Mention、Cascader 列、时间列）与 Command、Transfer 的列表两侧各留 4px 内距，列表行取 inset，悬停与选中的面是行内一块圆角面；Listbox、Tree 的行同样取 inset。
- 贴边铺满的通栏（Alert `banner`）不取圆角：它的边就是页面或容器的边。贴边面板（Drawer）贴住视口的两个角不取圆角，朝向页面的两个角取 sheet，与 Dialog 同一把尺。
- 亮色、暗色与紧凑密度不改变形状身份。
- PromptInput 是登记过的例外：对话输入条允许 `--xh-shape-surface`。

## 描边宽度

<XhTokenTable
  :names="['--xh-stroke-thin', '--xh-stroke-thick', '--xh-stroke-strong']"
  :notes="{
    '--xh-stroke-thin': '一切描边与分隔线',
    '--xh-stroke-thick': '选中指示条、滑杆拇指描边',
    '--xh-stroke-strong': '只给刻意登记的粗把手（图片裁切框、可调尺寸的拖柄）',
  }"
/>

焦点环不随语气：一道 2px 实线 `--xh-ring-width`（= thick）+ `--xh-ring-offset`（负一个环宽），画在元素自己的盒内，外沿与边框外沿重合，不出盒、不改布局盒；环色 `--xh-ring-focus`，实心面上也不换，改在环内侧衬一道 1px 底色间隔线 `--xh-ring-gap`。首尾相接的行与格同取这一档，压不到相邻的行。字段外壳聚焦时换色的描边加内侧 inset 线合起来就是环（见下文「字段外壳」）。

## 边界三选一

任何根面 / 主面只能取下表之一，阴影与淡底都不作为边界：

| 形态 | variant | 描边 | 底 | 影 |
| --- | --- | --- | --- | --- |
| 描边 | `outline`（缺省） | `--xh-stroke-thin solid --xh-border-default`；字段与控件盒用 `--xh-border-control`（缺省档与 default 同色） | `--xh-bg-surface`；字段外壳与 SignaturePad 画布铺 `--xh-bg-field`，FileUpload 拖放区铺 `--xh-bg-subtle`，勾选方框与单选圈 `transparent`，露出宿主的面 | none（Card 加 `--xh-elevation-raised`，sm 档） |
| 淡底 | `subtle` | `--xh-stroke-thin solid transparent`（占位边，尺寸不跳） | `--xh-bg-subtle`（有语气时 `--xh-tone-subtle`） | none |
| 无壳 | `ghost` | 不写 | 不写 | 不写；只允许分隔线 |

- 有框 / 无框只走 `variant` 这一条轴：`outline | subtle | ghost`，可按下的表面多一档 `solid`。不存在 `bordered`、`borderless`、`plain | surface` 这类私有轴。
- `--xh-border-subtle` / `--xh-border-strong` 不得出现在根面 `border` 简写里，只能作 `border-block-start` 类分隔线与 `::after` 分隔伪元素。
- raised 面（Card、Tabs segment 的滑块）必带 `--xh-border-default` 描边，影只是加成：`--xh-elevation-raised` 取阴影三档里的 sm；只有可交互时允许 hover 抬升（抬到 md）。

## 字段外壳：白底、聚焦换品牌描边

字段外壳（输入框壳、InputGroup 组壳、ColorPicker 控件、SignaturePad 画布）静息是描边形态：

- 静息 `--xh-bg-field`（缺省与承载面同色，即白底）+ `--xh-border-control` + `--xh-shape-control` + 无影。主题要淡底字段只改 `--xh-bg-field` 这一支。描边缺省档与浮层面板、卡片的 `--xh-border-default` 同色，页面里只有一种边线重量；`prefers-contrast: more` 才换到 3:1 的档。
- hover 底不变，描边升 `--xh-border-strong`。
- focus-within 底换 `--xh-bg-surface`（缺省档与静息同色）、描边换 `--xh-border-control-focus`，描边内侧再补一道 inset 线，合起来一个环宽，就是画在盒内的焦点环，不另画 outline；强制色档 inset 线被去掉，描边换 Highlight 并补一道同宽的 Highlight 环。
- invalid 换 `--xh-border-invalid` 并铺 4% 失效色淡底，聚焦时让位给聚焦态。
- readOnly 只填 `--xh-bg-subtle` 不动描边；disabled = `--xh-border-default` + `--xh-bg-subtle` + `--xh-fg-disabled`，不靠 opacity。
- 字段的 `subtle` / `ghost` 只限有壳容器内（InputGroup、Command 面板、Toolbar）使用，hover / focus 必须浮出 `--xh-border-control`。
- 登记过的例外：面板内嵌搜索（Command、Cascader、TreeSelect、Transfer、SideNav）不画字段外壳，只画一道 `border-block-end` 下划线，聚焦不画环、下划线也不换色；SignaturePad 不投影字段配方而自绘外壳，值必须与字段规则一致。

需要淡底的宿主写对应组件的底色槽，如 `--xh-text-field-control-bg: var(--xh-bg-subtle)`；盒里的清空钮、可见性钮等按盒铺的底取承载阶梯，淡底档没聚焦时走淡底阶梯。

## 其余控件盒

字段外壳之外带边框的控件盒：

- FileUpload 拖放区是一块可放置的面：静息铺 `--xh-bg-subtle` 淡底、画 1px `--xh-border-control` 虚线；悬停描边升 `--xh-border-strong`、淡底升一档，拖入换品牌描边，底仍是中性淡底一档。
- Checkbox / CheckboxGroup / Transfer / Table 的方框与 RadioGroup / QuestionFlow 的圆圈是 16px 的小盒，透明底、描边重一档取 `--xh-border-strong`，一眼认得出；悬停升 `--xh-border-control-hover`。
- `--xh-bg-canvas` 保留给自动填充遮罩、色块选中环等必须不透明的地方，不作控件盒的底。

## 选中与当前态的标记

按语义分类，每类只允许一种标记（门禁 `check-selection-marker` 逐成员核）：

| 语义 | 对象 | 唯一标记 |
| --- | --- | --- |
| 对号集合的选中 | Select、Combobox、TreeSelect、Cascader、时间列、Mention、Tree、Listbox、TagGroup | 透明底 + 行尾对号（`--xh-fg-brand`），正文颜色保持 rest，字重升到 medium；树族单选的分支行也放对号。Tree、TreeSelect、Listbox 与 Cascader 的多选不用对号，改用行首勾选框，半选在方框里画横杠；TagGroup 保持标签自身的面，只多一枚文字后的对号 |
| 页内持久集合的选中 | Table row、Transfer、GridList、SideNav 当前项、选择卡片 | `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle`；Table row / Transfer / GridList 另有行首勾选框。SideNav 当前项是行面与字色，字重提到 semibold、行取 surface 圆角，不画指示条 |
| 导航当前页 | Tabs line、Anchor、NavigationMenu、Breadcrumb | 透明面 + 2px 指示条 + `--xh-fg-brand` + medium；Breadcrumb 当前页不可点、无指示条 |
| 格状当前 | Steps indicator、Calendar 选中格 | 实心 `--xh-bg-brand` + `--xh-fg-on-brand`，不加粗 |
| 分页当前页 | Pagination item | 品牌描边 + `--xh-bg-brand-subtle` + `--xh-fg-on-brand-subtle`，不加粗（字重一变页码就变宽） |
| 开关型（有滑块） | Tabs segment | 轨道 `--xh-bg-subtle` 内的白色抬起 indicator |
| 分段选中 | 单选组 segmented 形态 | 字段同款轨道（`--xh-bg-field` + `--xh-border-control`）内的实心主色滑块 `--xh-bg-segment-selected`（与 `--xh-bg-brand` 同值），字 `--xh-fg-segment-selected`（反白）+ medium |
| 开关型（无滑块） | Toggle、ToggleGroup item、Toolbar `aria-pressed` | 实心 `--xh-bg-brand` + `--xh-fg-on-brand`；ToggleGroup 的 `subtle` 变体才退回品牌淡底 |
| 展开路径 / 打开中（不是选中） | Menu / Menubar / NavigationMenu trigger、Cascader in-path、Date / Time trigger | 与所在家族 hover 同档的中性面，不用品牌色 |

选中对号一律落在行尾，不放行首：行首一格归前导图标、展开箭头、拖拽把手与勾选框。多选的标记不是对号而是勾选框，落在行首。

`--xh-bg-brand-subtle` 专属"选中 / 当前"：Calendar 的今天改成 inset 1px `--xh-fg-brand` 环 + 品牌字。Steps 已完成是唯一的例外，取品牌淡底 + 品牌对号（走过的步与当前步同属一段已点亮的进度）；点状形态的圆点不盛内容，三态由形状区分：没走到的空心圈、走过的实心标记色、当前步实心品牌并放大一档。

## 相关

- [色彩](/design/colors) · [阴影与材质](/design/shadow)
- 指南：[设计令牌与主题](/guide/theme)
