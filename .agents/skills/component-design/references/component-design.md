# XiHan.UI 统一组件设计方案

状态：已生效。

本文只规定组件应当怎样设计、怎样确定样式、怎样实现和怎样验收。所有后续组件和现有组件重构必须遵守；单个组件不得自行偏离。

## 1. 规范级别

- **必须**：不满足即不能合并。
- **应当**：默认执行；只有存在明确的组件语义冲突时才能例外，并在文档和测试中说明。
- **可以**：按组件能力选择，不构成统一公开契约。

当局部组件需求与本规范冲突时，先修改本规范并完成评审，再改组件。禁止在组件 CSS、适配器或示例中偷偷形成第二套规则。

## 2. 组件设计步骤

每个组件按以下顺序设计，不得从画样式开始：

1. 确认组件是否有必要存在。
2. 定义用户任务、何时使用、何时不用。
3. 归入组件家族。
4. 定义 anatomy、状态、事件和键盘行为。
5. 确定受控/非受控、异步和生命周期契约。
6. 按统一规则确定尺寸、圆角、材质、颜色和动效。
7. 实现 Headless，再实现三个适配器和共享皮肤。
8. 完成文档、示例、生成物、测试和 changeset。
9. 验证通过后独立提交。

### 2.1 是否新增组件

同时满足以下条件才新增：

- 解决一个稳定、可重复出现的用户任务。
- 现有组件组合无法在不复制行为的前提下完成。
- 拥有明确的语义、状态或生命周期边界。
- 能定义稳定 anatomy，而不是某个页面的临时布局。
- 至少有一个可验证的无障碍和交互契约。

以下情况不新增：

- 只是现有组件换颜色、圆角或间距。
- 只是某个业务页面的固定排列。
- 只为缩短少量模板代码。
- 需要大量互斥 props 才能解释其身份。
- 与现有组件功能相同，仅名称不同。
- 与现有组件跑同一台状态机、只差一组缺省值（落位、上限、停留、叠摞外观）：做成现有组件的预设，如 Notification 的 `preset: 'toast'`。

布局原语（Flex、Grid、Masonry 这类只排列子节点的容器）是刻意的例外：它们没有自己的交互与状态，不满足「可验证的无障碍和交互契约」一条，但把断点、间距档与对齐收进同一套令牌，避免各页面各写一份散值。它们只接受令牌化的间距与断点对象，不承载语义角色，也不得长出交互状态；需要语义的排列（列表、网格导航、表格）用对应的集合组件。

图表类组件按「数据任务 + 坐标系 / 布局」划分：同一坐标系里标记种类不同的是系列类型（`mark`），同一标记外观不同的是样式轴。柱状图与条形图、折线图与面积图、散点图与气泡图、饼图与环形图、矩形树图与旭日图都不是两个组件；仪表盘与子弹图是 Progress 在 meter 语义下的形态，不另建组件。

Heatmap 与 CartesianChart 是两种布局，分立：直角坐标图至少有一根数值轴，标记沿它定位；热力图的两条坐标都是离散的（类目 × 类目的矩阵、按周列或月块排布的日历），数值只由格子的色阶档位表达，不占任何一根轴，放进直角坐标系里没有数值轴可挂。它的无障碍契约同样是例外，见 §13。

## 3. 分层实现

```text
Primitive Tokens
  └─ Semantic Tokens
      └─ Family Recipes
          └─ Component Slots

Core Behaviors
  └─ Headless Component
      ├─ Vue Adapter
      ├─ React Adapter
      └─ Web Components Adapter
          └─ Shared CSS Skin
```

### 3.1 Core

Core 只放跨组件可复用的行为原语：

- 焦点、选区、集合导航、Portal、Dismiss、Presence。
- 图层仲裁、滚动锁定、表单重置、环境检测。
- 与框架、组件名称和具体 DOM 结构无关的算法。

### 3.2 Headless

Headless 是组件行为真源，必须包含：

- Props、Context、State、Event、Action、Guard 和 Effect。
- `connect` 产生的 DOM 属性、事件处理器和状态属性。
- anatomy、required parts、键盘表和元数据。
- 默认值、非法输入校验和可访问名称生成。

跨框架行为不得在适配器中重新实现。

### 3.3 适配器

Vue、React、Web Components 只负责：

- 框架响应式接入。
- DOM 引用、Portal 目标和原生监听器。
- 将同一 Headless API 渲染为各自节点。
- 生命周期的绑定与释放。

适配器不得改变状态语义、默认值、键盘行为或事件载荷。

### 3.4 共享皮肤

- 三端必须消费同一份 CSS。
- CSS 只依赖 `data-scope`、`data-part`、状态属性和语义令牌。
- 不以框架类名、组件实现细节或 DOM 顺序作为唯一选择依据。
- 组件状态由 Headless 发出，CSS 不通过内容猜测业务状态。
- 浏览器按标签给的缺省外观（原生外观、内衬、描边、底色、字体与字色、项目符号、表单控件里自带的清除钮与显示密码钮）统一由 `css/reset.css` 收掉，皮肤与配方不各收各的，也不写原生伪元素的重置；媒体元素（img / svg / video / canvas）按块排也在这一层。库节点的样子不取决于它渲染成什么标签；用原生控件承载行为时（图片裁切的滑杆是原生 `range`）样子由皮肤自己画，不留给浏览器。

## 4. 组件家族

新组件必须先归族，再决定局部样式。

| 家族 | 典型组件 | 必须复用的规则 |
| --- | --- | --- |
| Action Control | Button、Toggle、ToggleGroup item、分页按钮、图标按钮、Toolbar item、RadioGroup segmented 形态的段、Tabs trigger、各类 trigger | 高度、内边距、图标随档、缺省语气（§7.2）、按承载面的交互阶梯（§7.2）、按压（§9.1）、焦点、禁用、加载 |
| Field Chrome | Input、Textarea、Select Trigger、Date/Time Field、Combobox、Cascader、TagsInput、PinInput、PromptInput | 静息描边外壳（§8.3）、`outline\|subtle\|ghost` 三档 × rest/hover/focus/invalid/disabled/readOnly/loading 七态、placeholder、前后缀、清空、标签与说明排版（§6.4） |
| Collection Item | Menu Item、Listbox Item、Tree Node、Table Row、Transfer Item、SideNav Link、Tabs line trigger、Anchor link、Breadcrumb link、NavigationMenu / Menubar trigger | highlighted、按集合语境的 selected/current 标记（§7.3）、pressed 只换面（§9.2）、disabled、缩进、指示器 |
| Surface | Card、Alert、Panel、CodeView、DiffView、Log、JsonViewer、ToolCall、Reasoning、Approval、QuestionFlow、Accordion/Toolbar/PageHeader 的 outline 档、Tree/Listbox/Transfer/List/Descriptions/Table 容器面 | 边界三选一（§8.3）、raised 逐部件登记（§8）、标题/说明排版（§6.4）、内衬只走 `--xh-surface-*`、层级 |
| Overlay | Popover、Menu、Select content、Dialog、Drawer、Tooltip、NavigationMenu content、日期/时间面板 | Portal、定位、遮罩、材质按内容判定（§8.4）、进退场按锚定关系（§9.5）、浮层滚动面（§6.6）、焦点归还 |
| Feedback | Notification（卡片与轻提示两种预设）、Progress、Skeleton | 状态语气、sheet 面描边（§8.4）、计时、暂停、消除、加载和即时反馈 |
| 图表家具 | 网格线、坐标轴、刻度、轴标签、十字准线、参考线 / 参考带 | 只用 `--xh-chart-*` 家具令牌；网格为 1px 实线；文字用文字令牌，不用系列色（§6.7） |
| 数据标记 | 柱、线、面积、点、扇区、节点、流带、树图格 | 颜色只来自数据色（§7.6）；不投影 Action Control、不做按压缩放；相邻标记用 2px 表面间隙分隔，不画描边（§6.7） |

新增 Family Recipe 必须满足以下任一条件：

- 已有两个明确消费者。
- 单个组件具有不可共享但稳定的结构身份，并经过专项评审。

禁止多个组件复制相同状态样式后再各自维护。

### 4.1 部件归族表

一个组件可以横跨多个家族，但每个部件只能有一个主要身份；下表为门禁登记与家族比对的依据。

| 部件 | 家族 | 备注 |
| --- | --- | --- |
| Tabs segmented 的轨道 | Surface（淡底面） | 形状 surface；见 §6.3 |
| RadioGroup segmented 形态的轨道 | 字段外壳同款的静息面 | 轨道就是 root：`--xh-bg-field` + 1px `--xh-border-control` + control 形状 + `--xh-space-0_5` 内衬（加描边段离外沿 3px）；见 §6.3 |
| Tabs segmented 的滑块 indicator | raised 部件 | 白色抬起面 + border-default；见 §7.3 |
| RadioGroup segmented 形态的滑块 thumb | 选中面 | 平面的实心主色 `--xh-bg-segment-selected`（与 `--xh-bg-brand` 同值，字反白），无边无影；见 §7.3。滑块另立 `thumb` 部件，不占行首单选圆圈的 `indicator` |
| RadioGroup segmented 形态的段 | 行级（只换面） | 不投影 Action Control 配方（与 Tabs segmented 同）：面与字写在段上，轨道底与字段外壳同为白底，按白底承载阶梯 100 → 200，段与滑块取 inset 形状（§6.3 嵌套圆角）；选中段由滑块标出、字取 `--xh-fg-segment-selected` + medium、不叠按下面；段间 1px `--xh-border-default` 分隔线（长为段高一半减 2px），与选中段、悬停段相邻的收起；分隔线画在后一段的起始缘上，折行后下一行首段的起始缘同样会画出一道——样式层拿不到段落在第几行，这一道不收，轨道应尽量一行排下（段数与文字长度受控，排不下改竖排或 Select）；不画行首圆圈，组标题视觉隐藏只作可及名 |
| Toggle、ToggleGroup item、Toolbar `aria-pressed` 项 | Action Control（无滑块开关） | 按下 / 选中 = 实心品牌 + 反白，与格状当前同一组令牌；见 §7.3 |
| Toolbar 「更多」钮（overflow-trigger） | Action Control `icon` profile、ghost、与条目同档 | 不写内容时画横排三点；菜单开着时与悬停同档的中性面；见 §6.6 |
| Tabs 「更多」钮（overflow-trigger） | Action Control `icon` profile、ghost、与两端翻页钮同档 | root 的孩子、排在 list 之后（不进 tablist），自占一个 Tab 位、不是方向键走位的一站；盒取标签同高的正方形（竖排横贯列宽），不写内容时画横排三点；菜单开着时与悬停同档的中性面；见 §6.6 |
| Tabs line trigger、Anchor link、SideNav link、NavigationMenu trigger / 面板 link | Collection Item（导航当前） | 当前 = 指示条 / 字色；SideNav link 投影 `data-xh-collection-context='page'`，其余投影 `'nav'`（Tabs 只在 line 档投影，另投 `data-current`；NavigationMenu trigger 展开时投影 `data-in-path`）；见 §7.3 |
| Breadcrumb link | Collection Item（导航当前） | 当前页是不可点位置：`aria-current="page"`，`--xh-fg-default` + medium，无指示条；投影 `data-xh-collection-context='nav'`，当前页再投影 `data-xh-collection-terminal`（它同时带 `aria-disabled`，不显式标会被家族禁用面吃掉）；见 §7.3 |
| Menubar trigger | Collection Item（展开路径 / 打开中） | 没有当前态：open 与家族 hover 同档的中性面，不用品牌色、不加粗；投影 `data-xh-collection-context='nav'`，展开时投影 `data-in-path`；见 §7.3 |
| Steps indicator、Calendar cell | Action Control（格状当前） | 当前 = 实心品牌；见 §7.3 |
| Pagination item | Action Control `text` profile、描边方块 | 静息 1px 装饰边、surface 圆角；当前 = 品牌描边 + 品牌淡底 + 淡底前景；见 §7.3 |
| CheckboxGroup item / select-all trigger、RadioGroup item、Steps trigger | Action Control `row` profile | 只换面不缩放；方框 / 圆圈 / 圆点是宿主内的标记，读宿主 host 槽；见 §9.2 |
| RadioGroup / CheckboxGroup 的 card 档条目（选择卡片） | Action Control `row` profile、`outline` 形态 | 选择卡片家族配方（`family/choice-card.css`，连接层投影 `data-xh-choice-card`）：surface 形状、内衬 space-3 / space-4、透明底 + `--xh-border-control`，白底承载阶梯 100 → 200 且不随语气染色；选中取「页内持久集合的选中」面（§7.3），行首圆圈 / 方框照常；说明行 13 / muted 落在文案下方同一列；只换面不缩放 |
| Accordion / Collapsible / Reasoning / ToolCall trigger、CodeView fold-trigger、DiffView gap-trigger | disclosure trigger | 只换面，不缩放；见 §9.2 |
| FloatButton、BackTop、Carousel 翻页、Log/MessageFeed 回底、ImageViewer 翻页 | Action Control `floating` profile | 形状 circle；见 §6.3 |
| Badge | 状态 chip | 形状 pill；见 §6.3 |
| Tag、ToolCall status、Approval result、QuestionFlow result | 状态 chip（方签） | 形状 control，块尺寸取 `--xh-chip-h-*`（结果与状态取 sm 档）、竖向内衬 0、语气淡底；见 §6.3 |
| 图表根 | 无壳 | 不画外边、不填底，透出宿主面；需要框时由作者放进 Card |
| 图例项 | Action Control `text` profile、ghost、xs 档 | 按压换面；显隐标记见 §7.3「图例显隐」 |
| 面板内关闭钮（Dialog、Drawer、Tour、Notification 卡片预设、Popover、FloatingPanel、Alert、Citation 预览） | Action Control `icon` profile、ghost、sm 档（Citation 为 xs），control 形状 | 叉一律取 `--xh-glyph-size-xs`（12px），比钮的随档字形低一档，七处同一把尺；静息字取所在面的次要字色（frosted 面上取材质的 muted），悬停与按下回到正文色；聚焦 = 透明底 + 悬停字色、按下 = 换底 + 悬停字色，都由悬停那一档推出来，不另开聚焦或按下的覆盖槽。绝对定位在右上角，内缩 `--xh-surface-action-inset`；Dialog、Drawer 的钮距右 `--xh-space-4`（Drawer 贴屏幕边，先让出行向安全区再量）、竖向落在头部带（`--xh-overlay-header-h`）的中线上；Notification 卡片的叉同取 12px，钮距右 `--xh-surface-action-inset`、竖向落在标题首行的中线上（上内衬 + (标题行高 − 钮边长) / 2，舒适档距上 18px、紧凑 16px）；Popover 气泡内衬比面板小一档，内缩取 `--xh-space-2`，否则叉会伸出气泡的盒子被裁掉；FloatingPanel 的叉排在 header 流里；Alert 的叉行内垂直居中 |
| Notification 轻提示预设的关闭钮 | Action Control `icon` profile、ghost、xs 档 | 轻提示一句话一行，叉排在行尾、取 xs，叉 12px（`--xh-glyph-size-xs`）；可悬停设备上悬停或聚焦才显，触屏常显 |
| ImageViewer 关闭钮 | Action Control `floating` profile、与组件同档、视觉盒取控件高（md 32px）、circle | 悬浮在媒体上的单图标动作，与翻页钮同一身份、同一把尺 |
| ImageViewer 工具条 | 页面主题的实体面 + 1px `--xh-border-default`、surface 形状 | 压在看片层的白墨域里：面色在域外取，连接层投影 `data-xh-ink-surface`，条里七颗钮（icon 档 xs 字形 16px、视觉盒 `control-box-md`）按它的底色自成墨色域，悬停 / 按下走白底阶梯；翻页钮、关闭钮与计数留在深纱上（白面压在亮图上分不出来） |
| Tag / TagsInput 标签内的移除钮 | 行内标记，不投影 Action Control | 字形与命中区取指示符档（`--xh-control-indicator-size`），悬停只换 currentColor 淡底；胶囊内放不下 xs 视觉盒 |
| 图例色标 | 标记 | 柱、面积系列为方块（inset）；折线为 2px 短线（pill）；散点为该系列的符号 |
| 图表提示框（含 Heatmap 详情条） | Overlay：frosted | 不反白；见 §8.4 |
| 图表十字准线标签 | 反白小标签 | 反白底、control 形状：贴在坐标轴上，要与绘图区一眼分开（Tooltip 已改走浮层面，见 §8.4，这里不跟） |
| 图表参考线 | 图表家具 | 1px 虚线 `--xh-fg-muted`：虚线只表达阈值 / 目标，网格不用虚线 |
| 图表缩放窗口、刷选框 | 选中范围 | `--xh-bg-brand-subtle`（选中语义）；刷选框另加 1px `--xh-border-control-focus` |
| 图表缩放手柄 | 拖动手柄 | pill；粗指针 44px 命中区 |


## 5. 样式确定方法

组件样式必须按以下决策顺序确定。

### 5.1 第一步：确定功能身份

| 问题 | 结果 |
| --- | --- |
| 用户是否直接触发动作 | Action Control |
| 用户是否输入或选择值 | Field Chrome |
| 用户是否在集合中导航、选择或操作条目 | Collection Item |
| 组件是否长期承载一组内容 | Surface |
| 组件是否脱离文档流并临时覆盖页面 | Overlay |
| 组件是否表达任务过程或结果 | Feedback |

一个组件可以组合多个家族，但每个部件只能有一个主要身份。例如 Select 的 trigger 属于 Field Chrome，option 属于 Collection Item，content 属于 Overlay。

### 5.2 第二步：确定视觉轴

只允许使用以下公共轴：

- `size`：sm、md、lg。
- `variant`：结构形态，不表达业务状态。输入类与容器类共用 `ControlVariant = outline | subtle | ghost`，可按下的表面在其上多一档 `solid`（`ActionVariant`）。缺省等价于 `outline`，Headless 默认值必须落 `variant: 'outline'`，不允许存在「不传 variant」的第四种形态。三档的面定义见 §8.3：outline = 描边、subtle = 淡底、ghost = 无壳。Button 另多两档（`ButtonVariant = ActionVariant | dashed | link`），面由 Action Control 配方给、其余按钮形触发器与 ButtonGroup 不开放：`dashed` 与 outline 同一套底、字与阶梯，描边改虚线，用于「添加一项」一类入口；`link` 是不铺面的文字钮，盒的高度与内衬照按钮档（与同排按钮对齐），字取 `--xh-fg-brand`（写了 tone 取语气前景），悬停与按下只换一档字色并加下划线（`text-underline-offset` 取 `--xh-space-1`），不铺底、不画边，禁用取 `--xh-fg-disabled` 且不画下划线，聚焦环照常。有框/无框只走这一条轴：废弃 `bordered`、`borderless`、`plain | surface`、`primary | secondary` 等私有轴（`surface ≡ outline`、`plain ≡ ghost`；Card 的 `secondary` → `subtle`、`tertiary` → `ghost`）。Tabs 的缺省 `variant` 为 `line`。
- `tone`：neutral、brand、info、success、warning、danger。
- `density`：comfortable、compact，由环境统一控制；comfortable 是基线。
- `orientation`：horizontal、vertical，仅结构确实支持两种方向时提供。

缺省形态的两类刻意例外：

- 缺省 `ghost`：Accordion、Descriptions、List、PageHeader、Toolbar、Tree。它们是排版骨架，通常嵌在 Card、Panel 或页面分区里，自带一圈描边会与宿主面叠成两道边；需要独立成面时由作者显式写 `outline` / `subtle`。Headless 仍须显式给出 `ghost` 缺省，不允许「不传」成为第四种形态。
- 结构形态轴：Tabs 的 `line | card | segmented`（缺省 `line`）、RadioGroup / CheckboxGroup 的 `list | card`（缺省 `list`：一列「标记 + 文案」的行；`card`：一组可点的选择卡片，见 §4.1），RadioGroup 另有 `segmented`（一条字段外壳同款的轨道里首尾相接的段，选中段由滑动的 `thumb` 标出；缺省横排，`block` 撑满行宽；原 Segmented 组件并入于此，见 §4.1、§7.3）、Steps 的 `number | dot`（缺省 `number`：盛内容的序号圆点；`dot`：不盛内容的小圆点，步数多或横向空间紧时用）。它们换的是条目的结构，不是有框 / 无框，不走 ControlVariant。
- 不设 `variant` 轴：Alert（语义由 `tone` 承担，面固定为语气淡底面：语气淡边 `--xh-_tone-border`（语气 40% 混承载面）+ 语气 12% 淡底，标题与正文取正文色，彩色只落在边、底与图标上）、CodeView / DiffView / Log（代码类面固定为描边面，行号槽与高亮依赖这层底）、Collapsible（只有触发条与内容，没有自己的壳）、Citation（随文引用，形态固定）。新增此类组件同样登记在这里，不用私有轴补形态。
- 预设轴 `preset`：只给 Notification（`card | toast`，缺省 `card`）。它打包一组缺省值：落位、上限、间距、停留、页面转入后台时是否暂停与是否叠摞仍可逐项覆盖，卡片排版与关闭钮档位随预设走（卡片是标题加正文的两列网格、叉 sm 钉在右上角；轻提示是一行、叉 xs 排在行尾）。它不是视觉轴，不表达语气或状态，缺省值由 Headless 定。新增此类组件同样登记在这里。
- 放置 `banner`：只给 Alert（布尔，缺省 false）。它说的是提示贴在哪儿（贴着页面或容器顶边铺满整行的通栏，还是内容里的一块面），不是面的形态，也不打包缺省值：面、语气、实时区语义与关闭都不变，只把贴边的几条边与圆角交还给页面（§6.3、§8.3）。不走 `variant`：Alert 不设 variant 轴，通栏也不是描边 / 淡底 / 无壳之外的第四种面；不做成 `preset`：它不改任何行为缺省值。新增此类组件同样登记在这里。

禁止用 `type`、`color`、`status`、`danger` 等多套 props 重复表达同一视觉结果。

### 5.3 第三步：确定层级

从低到高：

```text
canvas → solid（描边面）/ subtle（淡底面）→ raised → floating / frosted → sheet
```

- 页面背景使用 canvas；页面级的底（布局内容区）取 `--xh-bg-page`（亮色 neutral 100 的冷灰），白卡放在灰底上，层级差交给描边与底色差，subtle 阶梯不动。
- 静态内容面缺省使用 solid：`--xh-border-default` 描边 + `--xh-bg-surface` + 无影（§8.3）。
- 淡底面使用 subtle：`--xh-bg-subtle` + 透明边位 + 无影；淡底与描边互斥、淡底与阴影互斥。
- raised 只给 Card 与「可抬起 / 可拖起」的部件（Tabs segmented 滑块、Switch thumb、Button soft），逐部件登记；raised 面必须带 `--xh-border-default` 描边，影只是加成——`--xh-elevation-raised` 缺省取阴影三档的 sm（见下）；亮色 raised 背景不分档。
- 锚定瞬态浮层按内容判定：短列表 / 菜单 / tooltip 用 frosted（名字沿用，取值是实体弹出层，§8.1）；含网格或多列的锚定面板用 floating（§8.4）。
- Dialog、Drawer、Command、Notification、Tour 等模态与强反馈面统一 sheet（`--xh-material-elevated-*`）。
- 阴影只有三档，按面的类型取，组件不自选：raised 取 sm（`--xh-shadow-sm`，Card 与可抬起部件），floating 与 frosted 取 md（`--xh-shadow-md`，锚定浮层），sheet 取 lg（`--xh-shadow-lg`，模态与强反馈面）。暗色另有一套同样三档的深色投影。

同一页面不允许用更多阴影表达同一级别。层级优先通过描边和间距确定，背景差只在暗色下补充，阴影只表达真实抬升；`--xh-border-subtle` 只作内部分隔，不作任何根面外边。

### 5.4 第四步：确定状态

先画 rest，再按固定顺序补齐：

```text
hover → active/pressed → focus-visible → selected/open
→ disabled → loading/pending → invalid/error → dismissing/unmounted
```

不能只完成默认状态。任何状态缺失都视为组件未完成。

selected / current 的标记方式不由组件自定，按 §7.3 的「语义 → 标记」表取唯一一种；open / in-path 与家族 hover 同档，不占独立灰阶。

### 5.5 第五步：确定环境变化

每个视觉决定必须回答：

- 暗色下是否仍保持相同层级。
- compact 下哪些尺寸和间距改变。
- RTL 下方向是否镜像。
- 粗指针下命中区是否足够。
- reduced motion 下如何保留反馈。
- reduced transparency 下模糊材质如何转为实体面。
- forced colors 下边界和状态如何可见。
- 打印时是否应隐藏、转实体或回到正常流。

## 6. 强制视觉尺度

### 6.1 间距

| 类型 | 允许值 |
| --- | --- |
| 基础网格 | 4px |
| 半阶补偿 | 2、6、10px |
| 常用间距 | 4、8、12、16、20、24、32px |

规则：

- 所有 padding、gap 和布局间距必须走令牌。
- 2/6/10px 只用于图标基线、紧凑控件和几何补偿。
- 不允许 5、7、9、13、15px 等散值。
- 信息关系越紧密，间距越小；不同信息组至少提升一个间距档位。

### 6.2 控件高度

| 密度 | sm | md | lg |
| --- | ---: | ---: | ---: |
| comfortable | 28px | 32px | 36px |
| compact | 24px | 28px | 32px |

- md 是默认尺寸。
- 同一 `size` 不随断点自动改变高度。
- 图标按钮视觉盒遵循同一高度。
- 粗指针命中区至少 44×44px；可以用伪元素扩展，不能改变布局盒。格子首尾相接的日历网格外扩会压到相邻格：粗指针下加大行距、抬高列宽下限到 44，格子本身就是 44×44 的触摸盒，钮的视觉尺寸不变。

字段的宽度同样是一族一个数，不随内容走：

| 槽 | 令牌 | 值 | 含义 |
| --- | --- | ---: | --- |
| `--xh-<c>-control-w` | `--xh-control-w` | 16rem | 不传尺寸时单行字段根的 `inline-size`；选中一条很长的选项触发器也不变宽，文字在盒内截断 |
| `--xh-<c>-control-min-w` | `--xh-control-min-w` | 12rem | 被 flex / grid 容器压缩时的底线；根上写成 `min(缺省宽, 底线, 100%)`，底线不高过缺省宽，容器比底线还窄时收成容器宽 |

- 根另带 `max-inline-size: 100%`；盒（control）只写家族的 `min(…, 100%)` 地板，由根撑开。
- 放进 Field 即铺满表单列：Field 根把 `--xh-control-w` 改成 `100%`，单个组件的 `--xh-<c>-control-w` 仍压过它；Form `layout="inline"` 一行流里字段宽由控件撑出，Form 把字段还原成缺省宽，避免两者互相依赖塌成内容宽。Field 之外要铺满由使用者改 `--xh-control-w` 或在根上写 `inline-size: 100%`。
- 盒里与已选标签并排的输入框（TagsInput、多选 Combobox）最小宽取 `--xh-control-input-min-w`（4rem）：标签再多也给打字留出这一截——TagsInput 的输入框换到下一行，多选 Combobox 的标签先截断、再折进 +N。
- DateRangePicker 与别的字段同取缺省宽 `--xh-control-w`：起止两组按日带时刻的段位放不进时，两组按各自内容宽的比例一起收、各在组内裁掉放不下的段位（键盘走到时组跟着滚过去），分隔符与日历钮始终留在框里；要整段露出经 `--xh-date-range-picker-control-w` 钉宽。
- 刻意例外（须登记进 check-control-box 的 EXEMPT）：PinInput 由格数与格宽定宽；PromptInput 铺满宿主；Clipboard 只放复制钮的用法是独立按钮，缺省宽只给带输入框的用法（`:has(control)`）。
- 嵌入位改写字段缺省宽同样是例外（须登记进 check-control-box 的 EMBEDDED_WIDTH，并经嵌入方自己的使用者槽）：Pagination 的每页条数控制器是一个库内 Select，选项是「10 条 / 页」一类短串，在分页行里按内容定宽（`--xh-pagination-page-size-select-w`，缺省 `max-content`，地板一并放开）。
- InputGroup 整组是一个字段：缺省宽走 `--xh-input-group-w` → `--xh-control-w`，组里带字段外壳的控件占满前后缀与动作之外的剩余宽度，前后缀与按钮按内容宽。
- 示例不写内联宽度，让文档展示缺省宽；只有演示宽度本身的示例才改槽。

浮层的宽度按内容分三种，不由组件自定：

| 类型 | 组件 | 宽度 |
| --- | --- | --- |
| 列表型 | Select、Combobox、TreeSelect 的候选面板 | 锚在字段盒上、与它等宽；长选项在条目里截断，面板不随最长的一条变宽。字段盒比 `--xh-overlay-menu-min-w` 还窄时取这个下界，比可用区还宽时收成可用宽度；限高统一 `--xh-overlay-menu-max-h` |
| 面板型 | DatePicker、TimePicker、ColorPicker、Cascader 等带网格或多列的面板 | 按内容的自然宽度，与字段盒起始对齐，不随字段盒拉伸 |
| 菜单 | Menu、ContextMenu、Menubar | 不跟随触发器（触发器多是一颗按钮），按条目自然宽度，受 `--xh-overlay-menu-min-w` 与 `--xh-overlay-max-w` 夹取 |

- 列表型浮层的锚点是字段盒（control），不是盒里的触发按钮：锚在触发按钮上时面板左缘会缩进一截内距。
- 作者要给列表封顶写 `--xh-<c>-content-max-w`，要抬下界写 `--xh-<c>-content-min-w`；缺省没有上界。
- Cascader 是多列的面板：锚在字段盒上、与盒起始缘对齐；每一列（含一级列）按条目的自然宽度、受 `--xh-overlay-cascade-min-w`（7.5rem，比菜单窄一档）托底，长选项撑到条目上限 `--xh-overlay-max-w` 为止、余下的在条目里截断；搜索框不参与定宽，铺满列撑出的宽度；面板随列数伸展、宽过可用区时收成可用宽度并在面内横滚；每列定高、列内自滚，不走列表档限高。

### 6.3 形状身份

圆角只有一颗种子 `--xh-radius-seed`（缺省 8px），各档都是它的正系数倍：2xs 0.25 / xs 0.5 / sm 0.75 / md 1 / lg 1.25（缺省 2 / 4 / 6 / 8 / 10px）。角色只引档，换风格只改种子；系数恒为正，任何种子都得到单调递增、嵌套比例不漂的刻度。

| 角色 | 圆角 | 给谁 |
| --- | ---: | --- |
| inset | 4px（xs） | 嵌在 control、surface、overlay 内的小块：checkbox 系方框、集合行（浮层里的选项与菜单项、页内 Listbox / Tree 的行）、嵌在轨道里的段与滑块（Tabs segmented 的 trigger 与滑块、RadioGroup segmented 形态的段与滑块）、字段里的已选标签、字段内 field-inset 钮、table 行选择框、select-all 方框、色块 item、骨架屏文本条；数据标记：柱的远端（基线端直角）、矩形树图 / 冰柱格、桑基节点、图例的柱色标（均夹到短边一半） |
| control | 8px（md） | 一切在 chrome 内或随文的按钮与字段：Button、Input、Select Trigger、Toggle、分页按钮、close trigger、kbd、tooltip、rating item、tabs / steps trigger；随文方签 Tag 与状态方签 ToolCall status、Approval result、QuestionFlow result；Alert 提示条；RadioGroup segmented 形态的轨道；日期与时间面板的快捷项（24 高的淡底小钮） |
| surface | 8px（md） | Card、Panel、列表容器、Tabs segmented 的轨道、选择卡片（RadioGroup / CheckboxGroup card 档条目） |
| overlay | 8px（md） | Popover、Menu、Select / Combobox 等候选面板、Tour 气泡（材质是 sheet，但贴着锚点，圆角留在浮层档）、Tooltip 以外的锚定浮层与无锚弹层（Tooltip 通常只有一行字、高度接近控件，取 control）。令牌层引用 surface：使用者只改承载面圆角时浮层跟着走，面与浮层不各圆各的 |
| sheet | 10px（lg） | 模态与强反馈面：Dialog、Command（带遮罩、宽度与 Dialog 同一组令牌）、Notification 卡片预设、Drawer 朝向页面的两个角（贴边的两个角不取圆角；Notification 轻提示预设是一行短消息，取 control）。比浮层再圆一档，读得出「这是一张独立的面」 |
| circle | 50% | 宽高相等的圆形对象：avatar、加了底框的 icon、radio / question-flow 单选指示器及内点、switch / slider / color thumb、steps / timeline indicator、spinner 与全部加载环、色块选中徽标、skeleton circle、Citation 来源列表的序号；以及悬浮于内容之上的单图标动作（FloatButton、BackTop、Carousel 翻页、Log / MessageFeed 回底、ImageViewer 翻页与关闭，走 Action Control `floating` profile）；字段里的清空钮（§8.3）；图表的数据点与端点、关系图节点；日历日视图的 24px 日期格、日期面板的翻页钮与「今天」圆点（月 / 季 / 年格不是一维对象，仍取 control） |
| pill | 9999px | 仅两类身份：(a) 状态 chip：Badge（Tag、ToolCall status、Approval result、QuestionFlow result 是方签，取 control）；(b) 一维对象：switch 轨道、slider / progress / strength / upload 的 track 与 range、顶部加载条进度段露出的前端（行首贴边方头）、tick、hairline separator、tabs / anchor / navigation-menu 滑动指示条、resize / drag 手柄、scrollbar thumb、sortable 落点线、位置指示点的当前拉长态、图例的折线色标、图表缩放手柄、不贴边的 liquid 一维栏（§8.5）、随文的引用编号（Citation trigger）、日视图日期区间轨道的两端帽（周期格的帽随端点胶囊取圆角，见 §6.8 日历行） |

强制规则：

- 普通按钮、字段、卡片和浮层不得使用 pill。
- 正方盒（inline-size 与 block-size 同槽）必须取 circle，不得用 pill 冒充圆。
- 位置指示点（Carousel indicator、Tour progress-dot）统一为一种语言：6px 圆点（circle）、点距 8px，当前项拉长为 20px 胶囊（pill）。
- 图标直接显示，不垫圆底或色块：Dialog 语气徽记、写了语气的 EmptyState、Steps 走过那一步的对号与放进圆点的图标、Timeline 圆点里的图标，都只画图形本身，语气由图形的颜色表达。皮肤保留的底色槽缺省透明，只有使用者给了值才有底。压在任意颜色上的标记（ColorSwatchPicker 的选中徽标）不在此列：底是为了在任何色块上都看得清。
- 序号状态圆点（Steps / Timeline indicator）取 circle；可点分页按钮（Pagination item）是描边方块，取 surface，二者不互相对齐。
- 盛内容的圆（Avatar、带框 Icon）直径同一把尺：`--xh-control-h-sm/md/lg`，随密度换档，与同档控件等高；圆里的字形另按字形或指示符档取尺。Avatar 的回退字号取直径的一半，底取 `--xh-bg-subtle-active-opaque`、字取 `--xh-fg-default`；AvatarGroup 三档叠放量同为 8px，「+N」与组里的头像同一副面。Steps 序号圆点是状态圆，取 `--xh-marker-size-sm/md/lg`（24 / 28 / 32px，比同档控件矮一档，随密度换档），圆里的序号 16px（sm 14px）；圆底只衬序号，对号与放进去的图标直接显示，圆点的盒照旧占位。Timeline 圆点与 Steps 点状形态（`variant="dot"`）的圆点不盛内容，是纯位置标记，走自己的小尺（`--xh-space-*`，不随密度换档）：Timeline 圆点 sm / md / lg = 4 / 6 / 8px，缺省品牌色，圆点里放了图标或加载环时直接显示它本身、不垫圆底，取控件内图标档（§6.5）与圆点同一支语气色，标记列整列按图标留宽，混用的圆点在列内居中；Steps 点状 md 8px、当前步放大一档到 10px（sm 6 / 8px、lg 10 / 12px），每个点都按当前步的直径占位。
- 组件不得写字面圆角，只引形状角色；角色之外的档（种子的其他倍数）不直接给部件用。
- 内层圆角不得大于外层圆角减去内边距：surface 8px 轨道内 2px 内衬，滑块取 inset 4px 满足；浮层 8px 内衬 4px，选项行取 inset 4px 满足；字段 8px、有标签时起始内衬 4px，标签取 inset 4px 满足。
- 相连控件消除相接侧圆角，不使用负 margin 伪造连接。
- 贴边铺满的通栏（Alert `banner`）不取圆角：它的边就是页面或容器的边，圆了会在两个角露出底下的页面。
- 贴边面板（Drawer）贴住视口的那两个角不取圆角，朝向页面的那两个角取 sheet 圆角，与 Dialog 同一把尺；要另定经 `--xh-drawer-radius`，同样只作用于朝向页面的那两个角。
- 亮色、暗色和 compact 不改变形状身份。
- 取 circle / pill 的新部件必须在 check-shape-scale 的身份表登记。
- 数据标记之间用 2px 表面间隙分隔，不画描边；数据标记的圆角只取 inset 或 circle。

### 6.4 排版

- 正文和控件默认使用 14px；控件字号随 size 档，标签字号不随档。
- 字体不由组件定：组件继承宿主的 `font-family`，皮肤不得自写字体（代码、等宽数字取 `--xh-font-family-mono` 除外）。缺省无衬线栈收在令牌 `--xh-font-family-sans`（`system-ui, -apple-system, "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif`），由可选的全局入口 `@xihan-ui/styles/global.css` 落到 `:root`（`:where()` 零特指度，宿主自己写的字体照样压得住）；不引入它时一切照旧继承，`index.css` 不含这份入口。
- 标题、正文、说明、占位和标签必须使用语义排版令牌，并按下表取角色：

| 角色 | 字号 / 字重 / 颜色 | 与相邻元素的间距 |
| --- | --- | --- |
| 字段标签（单字段与复合单字段：Slider、Rating、Signature、Color*） | `--xh-text-label-size` 14 / `--xh-text-label-weight` 400 / `--xh-fg-muted` | 竖排与控件 `--xh-space-2`；Form 横排时标签列占一行的 5 / 24、与控件 `--xh-space-4` |
| 集合标题（RadioGroup、CheckboxGroup、Listbox、Tree、TagGroup、Descriptions） | 14 / `--xh-text-label-weight` 400 / `--xh-fg-muted` | 与集合 `--xh-space-2` |
| 字段说明 / helper（Field、Fieldset） | `--xh-text-caption-size` 12 / `--xh-fg-subtle` / `--xh-leading-normal`；禁用不另变色 | 紧贴控件，辅助行最小高 `--xh-space-5` |
| 其余说明（Card、Alert、Dialog 等面内的 description） | `--xh-text-secondary-size` 13 / `--xh-fg-muted` / `--xh-leading-normal`；Steps 的步骤说明压在标题下，取次级标注 12 / `--xh-fg-subtle` | — |
| 错误文案 | 12 / `--xh-fg-danger` | 与说明共用控件下方那一行辅助行 |
| 浮层内与小面标题（Popover、HoverCard、Popconfirm、FloatingPanel、Approval、EmptyState、Citation） | 14 / `--xh-font-weight-medium` / `--xh-leading-tight`，字取所在面的前景（frosted 浮层上 `--xh-material-frosted-fg`，其余 `--xh-fg-default`）；EmptyState 的 lg 档升到区块标题，行高随之取 `--xh-text-heading-3-leading`。气泡族三家的标题与说明登在 check-family-parity | — |
| 区块与面板标题（Card、Descriptions、Alert、Notification、Steps；Dialog、Drawer、Tour；Fieldset 组标题） | heading-3：16 / 500，行高 `--xh-text-heading-3-leading`（1.5，行框 24px）；面板角上的关闭钮与通知的类型字形按这一行的中线对齐。Steps 是一排标题，同一档字重读不出走到了哪一步：只有当前步取 500，其余步取 `--xh-text-label-weight` 400，走过的步另靠正文色与没走到的拉开（sm 档字号收回正文 14） | — |
| 页面标题（PageHeader） | heading-2：20 / 500 | — |
| 气泡正文（Popover、Popconfirm、HoverCard 的 description） | `--xh-text-body-size` 14 / `--xh-fg-muted` / `--xh-leading-normal` | 与标题 `--xh-space-1` |
| 通知卡片正文（Notification 卡片预设的 item-description；轻提示预设的说明仍按其余说明档） | `--xh-text-body-size` 14 / `--xh-fg-default`，行高随卡片取 `--xh-text-body-leading` | 与标题 `--xh-space-2` |
| 页头副标题（PageHeader description） | `--xh-text-body-size` 14 / `--xh-fg-subtle` | 与标题同一行，中间 1 × 16px 竖线、两侧 `--xh-space-3` |
| 大号数值（Statistic、Timer、NumberAnimation） | sm / md / lg 依次取 heading-2 / heading-1 / display（20 / 24 / 28） | — |
| 次级标注（计数、快捷键、时间戳、序号） | `--xh-text-caption-size` 12 / `--xh-fg-muted`；不取 `--xh-fg-subtle`，那一档留给占位字与禁用标签。计数做成实心徽标时不另画：取 Badge 的对应档（MessageFeed 回到底部钮上的未读数取 sm 档） | — |
| 列表型候选面板的底栏（Select、TreeSelect、Cascader、Command 的 footer） | `--xh-text-secondary-size` 13 / 所在面的次要字色（frosted 浮层上取 `--xh-material-frosted-fg-muted`，floating 与 sheet 上取 `--xh-fg-muted`）；不随尺寸档变 | — |
| 集合分组标题（Menu 族、Select、Combobox、Cascader、Listbox、Transfer、Command、SideNav） | `--xh-text-caption-size` 12 / `--xh-font-weight-medium` / 所在面的次要字色（frosted 浮层上取 `--xh-material-frosted-fg-muted`，实体面、floating 与 sheet 上取 `--xh-fg-muted`）；不取 `--xh-fg-subtle`，那一档留给占位字与禁用标签 | 内缩与条目文字对齐；菜单族上方让出 `--xh-space-2`；组与组之间见 §7.5 |
| 图表轴标签、数据标签、轴标题 | `--xh-text-caption-size` 12 / `--xh-fg-muted`；轴刻度用等宽数字（`tabular-nums`）；不使用系列色 | 刻度标签与刻度线 `--xh-space-1` |

- 必填星号与错误文案是公共层规则：星号 `--xh-glyph-mark-required` 排在标签文字之前（`::before`，带空替代文本、不进控件可及名，必填由 `aria-required` 表达），取 `--xh-text-caption-size` + `--xh-fg-danger`、与文字隔 `--xh-space-1`，自带标签的字段不得各画一套。
- 表单项距 `--xh-space-5`：给错误文案留了一行、那一行空着的字段，那一行（最小高 `--xh-space-5`）就是项距，不再另留；说明是字、不算留白，带说明的字段在说明下面照常留项距，带说明与不带说明的字段交替排，上一项看得见的内容到下一项标签都隔一段项距；无效时错误文案顶替说明那一行，项距不变；一行流档列距 `--xh-space-6`、行距 `--xh-space-2`；字段集组内项距同一套（`--xh-space-5`，组里字段留不留项距的判据与表单相同），组标题取 heading-3 + `--xh-fg-default`、与组内首项隔 `--xh-space-4`。出错的字段不另画起始缘色带，错误由警示色标签与错误文案承担。
- 字段标签与字段说明禁用不另变色（标签仍取 `--xh-fg-muted`、说明仍取 `--xh-fg-subtle`）：再淡一档与静息分不出，`--xh-fg-disabled` 只有 2.66:1，无障碍扫描把关联禁用控件的标签当正文判对比度；禁用由控件自己的禁用面表出。其余标签禁用取 `--xh-fg-subtle`；单行标签 `--xh-leading-none`。
- 层级通过字号、字重、行高和间距共同表达，不能只调颜色。
- 不使用极小字号换取信息密度。
- 单行控件文字必须垂直居中；多行内容使用正文行高。
- 标题、标签和按钮不写多余句号。
- 动作区对齐按用途分两种：决策面（Dialog、Drawer 页脚、Popconfirm、Approval、Tour 步骤）整组贴行尾，主动作排在最后、次要动作在它之前；Card 页脚是内容的延续而不是一次决策，与正文同起点对齐。RTL 下行尾与起点随书写方向镜像，主动作仍在阅读顺序的最后。

### 6.5 图标尺寸

- 控件内图标随 size 档：sm 16 / md 18 / lg 20（`--xh-glyph-size-sm/md/lg`；14px 字的 md 控件配 18px 图标，与 naive / vean 的 17.5–18 对齐，24 格 2px 线的图标在 20px 下比同行文字重一圈）；Action Control、Field Chrome、Collection Item 三份配方按档下发，皮肤缺省值只能是 `var(--xh-<comp>-icon-size, var(--xh-glyph-size-md))` 并随 `data-size` 换档。
- `--xh-glyph-size-text`（随文 1em）只允许在纯行内文字组件（Tag、Kbd、Breadcrumb、Typography、Highlight）里使用。
- Feedback 指示符（Alert、Notification）统一 `--xh-glyph-size-md`；Notification 卡片预设左列那枚类型字形是例外，与面板标题的一行同高（heading-3 的行框 24px），不随控件内图标档。
- 兜底字形（作者没往部件里放内容时皮肤在 `:empty::before` 上画的那一枚：叉、箭头、对号……）由 `family/glyph.css` 统一画，皮肤只给 `--xh-_glyph-mark` 并在要画的那一态写 `content: ''`；连接层在这些部件上投影 `data-xh-glyph`，盒按 `--xh-icon-size` 量，与作者塞进来的图标同一把尺。
- 配方内不写 24px / 12px / 14px 等字面尺寸：xs 视觉盒（含 field-inset sm）走 `--xh-control-action-size`；field-inset 字形 xs / sm / md 走 `--xh-control-indicator-sm`、lg 走 `--xh-control-indicator-md`，随密度换档（字段里的钮是辅助动作，字形比控件内图标小一圈）。
- 组件自绘的状态字形（排序方向、勾、半选杠、展开方向、抓手等）是指示符，不是控件内图标：按指示符档 `--xh-control-indicator-*` 取尺、与它所在的方盒 / 把手同一支令牌（勾选格里的勾与半选杠按方盒边长 × 0.75，与 Checkbox 同比例；方向字形与盒同边长），随密度一起换档（comfortable 16 / compact 14）。`--xh-<comp>-icon-size` / `--xh-icon-size` 只管作者放进单元格、把手与插槽里的图标，状态字形不得读它——按图标档取的 18px 会比 16px 的方盒与同行文字都大一圈。

### 6.6 组件内滚动

滚动条形态只有两档，按滚动面身份固定：

| 档 | 适用面 | 表达 |
| --- | --- | --- |
| 自绘条（Scrollbar 组件接线） | Overlay 家族所有 positioner 下的 content / list / column；定高小列表（Listbox content、Transfer list、时间列、Cascader column） | `type` 默认 `scroll-hover`（静止隐形、悬停 / 滚动淡入），浮层 4px、页内 6px，壳上 `--xh-scrollbar-track-bg: transparent`，宿主不写 `scrollbar-gutter` |
| 原生细条 | 页内结构容器：Table、Tree、Transfer 面板、Virtualizer viewport、Dialog / Drawer / FloatingPanel body、Layout sider / content、SideNav popout、Log / MessageFeed 视口、日历年网格、Typography pre、作者自建滚动容器 | 统一细条规则住在 reset 层：`:where([data-scope][data-part], [data-xh-scroll])` 上 `scrollbar-width: thin` + `scrollbar-color: var(--xh-fg-scrollbar-thumb) var(--xh-bg-scrollbar-track)`；皮肤不得手写 `scrollbar-width` / `scrollbar-color`；作者容器与文档示例加 `data-xh-scroll` |

边界行为：

- `overscroll-behavior: contain` 只给 Overlay 家族滚动面、模态 body 与粘底视口；页内结构容器保持 auto。
- `scrollbar-gutter: stable` 只给内容高度动态变化的容器（Log、MessageFeed、Dialog / Drawer body），并带 `:not([data-xh-scrollbar])` 守卫。
- 边缘渐隐只在 ScrollArea 的 fade 变体与 Marquee 提供；粘底只由 Core `createStickToBottom` 提供。
- 滑块色阶维持 15 / 25 / 35% 三级；文档站页面滚动条与组件滚动条同一 `type`，不另写覆写。
- 声明了 `--xh-scrollbar-track-bg` 却未接线为宿主的皮肤视为死声明。
- 横向控件带排不下时分三路：Menubar / NavigationMenu / RadioGroup segmented 形态折行；Toolbar 放了行尾的「更多」钮（`overflow-trigger`）时不折行——条目按文档序从尾部起收进它弹出的 Menu，量测由 Headless 在挂载后按自然排布做（容器变宽变窄、条目增减或改写即重量），全部放得下时钮收起、一个不收；收起的条目在菜单里按可及名取文字，写了 `aria-pressed` 的是勾选项，工具条上的分组与分隔线在菜单里画成分隔线，选中一项即替条目触发它自己的点击；钮接 Action Control icon 档 ghost 面、与条目同档，是方向键走位的最后一站，焦点所在的条目被收起时焦点交给它；它前面收空的分组与多出的分隔线一并让开；没放钮的 Toolbar 仍折行。Tabs 不折行——标签带只裁主轴（`overflow: clip visible`，不是滚动容器，交叉轴上的焦点环、粗指针外扩与 raised 影都不被裁），标签整体沿主轴 `translate` 位移（机器按 continuous 档补间写进 `--xh-_tabs-scroll`），两端 `prev-trigger` / `next-trigger` 接 Action Control icon 档 ghost 面、静息底换成所在面的盖底（`--xh-tabs-scroll-trigger-bg`，缺省 surface、segment 轨道取 subtle）、挪到头那一侧 `opacity: 0`（与 Carousel 同），横向滚轮按量位移、竖滚轮留给页面，触屏手指沿主轴拖即跟手平移（放不下时 `list` 写 `touch-action: pan-y pinch-zoom`，交叉轴仍归页面），选中 / 聚焦的标签被裁时自动挪进视野；root 里紧跟 list 放了「更多」钮（`overflow-trigger`）时，放不下即在标签带行尾（竖排为列尾）露面，弹出的 Menu 列出没有整个露在可见区（标签带露出的那一段，扣掉两端显示着的翻页钮）里的标签、半露的也列，选中一项即选中并挪进可见区；标签不收起，下拉只是可见区外标签的索引，项随位移换；钮的有无与翻页钮同进同退，放不放得下按让回钮那一截算（钮挤窄了标签带也不会自己把自己留住）；不铺边缘渐隐。

### 6.7 数据标记与图表家具

| 标记 | 规格 |
| --- | --- |
| 柱 | 厚度 ≤ `--xh-chart-bar-max`（24px），带内余量留白；远端圆角 `--xh-shape-inset`，基线端直角；负值柱圆角在下端 |
| 折线 | `--xh-chart-line-width`（2px），圆角连接与端点 |
| 点、端点 | `--xh-chart-point-size`（8px），外带 2px `--xh-chart-surface` 描边环 |
| 面积 | 系列色 × `--xh-chart-area-alpha`（20%）淡洗，上沿为 2px 折线 |
| 相邻填充（堆叠段、相邻柱、扇区、树图格） | 2px `--xh-chart-surface` 表面间隙，不画描边 |
| 网格线 | 1px 实线 `--xh-chart-grid`（= `--xh-border-subtle`）；不用虚线 |
| 轴线、刻度 | 1px `--xh-chart-axis`（= `--xh-border-default`） |

- `--xh-chart-surface` 是承载面：缺省 `--xh-bg-surface`；图表放在淡底容器里时由宿主下发，间隙与描边环才与底色一致。
- 只标需要的标签：端点、极值或故事所在的那条系列，不在每个点上标数值。
- 标签放不下时不裁切：柱的标签移到柱外，仍放不下交给提示框；堆叠中段放不下就不标，由图例、提示框与数据表承担。
- 单系列不显示图例，标题已说明；2 个及以上系列始终显示图例，≤ 4 条折线时建议再加线端直接标签。
- 视口块尺寸包含坐标轴带，卡片里不出现嵌套的纵向滚动。

### 6.8 组件尺寸：缺省、下限与上限

组件尺寸只取语义尺寸令牌。组件槽（`--xh-<c>-…-w`、`-h`、`-size`、`-min-*`、`-max-*`）的缺省值引用令牌，作者改槽，不改私有槽。三种量：

- 缺省：不传 `size`、不改槽时的尺寸。`size` 只有 sm / md / lg（Action Control 另有 xs），md 缺省。
- 下限：被 flex / grid 压缩或内容很少时的底线。
- 上限：内容再多也不越过；越出的部分在面内滚动或在条目里截断，不撑大外框。浮层的上限一律再与可用区取 `min()`（`--xh-_<c>-available-w` / `-h`），窗口小时以可用区为准。

强制规则：

- 新组件先在下表找同类，按同类取档；没有对应档时先加语义令牌，再在皮肤里引用，不在皮肤写字面尺寸。
- 有上限就必须有去处：面内滚动（按 §6.6 的两档滚动条）或条目截断。
- 限高只取 `--xh-viewport-h-sm` / `md` / `lg`、`--xh-viewport-max-h`，浮层另取 `--xh-overlay-max-h` / `--xh-overlay-menu-max-h`（Menubar 的下拉与子菜单例外，只按可用区封顶）。按 px 定高的面板（日期面板、时间面板）不再叠 rem 上限。
- 尺寸不随断点换档；粗指针命中区至少 44×44px（`--xh-control-hit-coarse`），经伪元素外扩，不改表里的视觉尺寸。外扩不越过相邻目标与标签：朝标签那一侧最多扩到标签间距，少扩的一截挪到另一侧补齐。日历网格格子首尾相接，改由粗指针下加大行距与列宽兑现（见下表 CalendarPicker 一行）。
- 表中 sm / md / lg 并列时以「/」分隔；compact 列为空表示不随密度换档。

#### 尺寸令牌

| 令牌 | comfortable | compact | 用途 |
| --- | --- | --- | --- |
| `--xh-control-h-sm` / `md` / `lg` | 28 / 32 / 36px | 24 / 28 / 32px | 单行控件、按钮、集合行、标签页与导航 trigger 的高；盛内容的圆的直径 |
| `--xh-control-box-sm` / `md` / `lg` | 28 / 36 / 44px | 24 / 32 / 40px | 方格：floating 动作钮 |
| `--xh-control-float-md` | 40px | 36px | 独立浮在页面一角的圆钮（BackTop、FloatButton）md 档的直径 |
| `--xh-control-action-size` | 24px | 20px | xs 动作钮、sm 字段里的 field-inset 钮 |
| `--xh-control-hit-coarse` | 44px | | 粗指针命中区下限：视觉盒不够时伪元素外扩补足到它 |
| `--xh-control-target-min` | 24px | | 细指针下可点目标的最小边长（SC 2.5.8）：视觉盒比它小的目标由伪元素把命中区补到它；压在画面上、不能再大的小圆钮（Carousel 翻页与播放钮 sm / md）直接取它当视觉盒 |
| `--xh-chip-h-sm` / `md` / `lg` | 20 / 24 / 28px | 18 / 20 / 24px | 状态 chip（Tag、ToolCall status、Approval result、QuestionFlow result）的块尺寸：比同档控件矮一截；日历 lg 档的日期格与标题栏钮取 `chip-h-lg` |
| `--xh-marker-size-sm` / `md` / `lg` | 24 / 28 / 32px | 20 / 24 / 28px | 盛序号或对号的状态圆（Steps 序号圆点）的直径：比同档控件矮一档 |
| `--xh-surface-header-h` | 46px | 40px | 卡片头部条的最小块尺寸：一行区块标题加上下留白 |
| `--xh-nav-row-h-sm` / `md` / `lg` | 32 / 40 / 44px | 28 / 36 / 40px | 导航行（SideNav 分支与链接）：比同档控件高一截，整列扫读更松 |
| `--xh-control-indicator-sm` / `md` / `lg` | 12 / 16 / 20px | 10 / 14 / 18px | 勾选方框、单选圆、状态字形、行内拖拽把手 |
| `--xh-control-indicator-xs` | 10px | 8px | 只有半个控件高的盒里的字形（NumberField 叠放步进钮的上下箭头），不高过钮 |
| `--xh-glyph-size-sm` … `4xl` | 16 / 18 / 20 / 32 / 40 / 56 / 72px | | 图标与插图，见 §6.5；sm / md / lg 是控件内图标三档，xl 起是展示型大图标 |
| `--xh-glyph-size-xs` | 12px | | 面板角上关闭钮的叉，比控件内图标低一档 |
| `--xh-switch-track-h-sm` / `md` / `lg` | 16 / 24 / 28px | 14 / 20 / 24px | Switch 轨道高 |
| `--xh-track-thumb-size-sm` / `md` / `lg` | 10 / 12 / 16px | | Slider 拇指直径 |
| `--xh-track-thickness-sm` / `md` / `lg` | 4 / 8 / 12px | | Progress 线形轨道厚度（naive 8、vean 10，4px 的细线在卡片里读不出是进度） |
| `--xh-track-band-thickness-sm` / `md` / `lg` | 8 / 12 / 16px | | Progress 带分段色带（子弹图）的轨道厚度，各比同档线形厚一档 |
| `--xh-track-thickness`、`--xh-track-thumb-size` | 6px、18px | | 不分档的两支：PasswordInput 强度条厚度、ColorSlider 拇指直径 |
| `--xh-control-w`、`--xh-control-min-w`、`--xh-control-input-min-w` | 16rem、12rem、4rem | | 字段缺省宽、压缩底线、标签旁输入框的最小宽 |
| `--xh-viewport-h-sm` / `md` / `lg` | 12 / 16 / 24rem | 10 / 14 / 20rem | 页内与面板内滚动面的定高与限高 |
| `--xh-viewport-max-h` | 24rem | 20rem | 长文本视口限高 |
| `--xh-overlay-menu-min-w`、`--xh-overlay-min-w` | 10rem、12rem | | 菜单与候选面板的下限；带输入的面板宽 |
| `--xh-overlay-column-min-w` | 3.5rem | | 与日历并排的时间列下限 |
| `--xh-overlay-time-column-w`、`--xh-overlay-time-column-h` | 4rem、224px | —、196px | 时间选择器一列的宽与定高（七格整行：一格 `control-action-size` 加 `space-2` 列内间距） |
| `--xh-overlay-max-w-sm`、`--xh-overlay-max-w`、`-lg`、`-xl` | 16、20、24、48rem | | 浮层宽的上限 |
| `--xh-overlay-max-h` | 16rem | 14rem | 卡片类浮层限高 |
| `--xh-overlay-menu-max-h` | 20rem | 17rem | 菜单与候选列表限高 |
| `--xh-overlay-sheet-w-sm` / `md` / `lg` | 24 / 32 / 48rem | | Dialog、Command 宽的上限 |
| `--xh-overlay-drawer-w-sm` / `md` / `lg` | 16 / 20 / 28rem | | Drawer 厚度 |
| `--xh-overlay-header-h` | 48px | 44px | Dialog、Drawer 头部带：一颗中号控件加上下各 `space-2`，标题首行与关闭钮落在它的中线上 |
| `--xh-overlay-sheet-px`、`-body-py`、`-footer-py` | 20、24、16px | 16、20、12px | Dialog 三段的横向内衬、正文与尾段的纵向内衬；Drawer 的尾段纵向同取 `-footer-py` |
| `--xh-overlay-notification-w`、`--xh-overlay-notification-p` | 18.75rem、20px | —、16px | 通知卡片缺省宽、四边内衬（上下与左右同值） |
| `--xh-overlay-toast-w` | 28.75rem | | 轻提示卡宽：一行排开指示符、正文、行内动作与关闭钮 |
| `--xh-sider-w`、`--xh-sider-collapsed-w` | 13.75rem、4rem | | 侧栏展开与收起宽 |
| `--xh-app-header-h` | 3.75rem | | 应用顶栏高 |
| `--xh-nav-link-max-w` | 12rem | | 导航链接上限 |
| `--xh-measure-prose` | 32rem | | 说明文字行宽上限 |
| `--xh-chart-height`、`--xh-chart-bar-max` | 20rem、24px | | 图表视口高、柱厚上限 |
| `--xh-stroke-thin` / `thick` / `strong` | 1 / 2 / 3px | | 分隔线、指示条与细进度、把手 |

#### 动作控件

| profile | 用于 | xs | sm | md | lg |
| --- | --- | --- | --- | --- | --- |
| text / icon | Button、Toggle、ToggleGroup 与 Toolbar 条目、各组件的触发与提交钮 | `control-action-size` | `control-h-sm` | `control-h-md` | `control-h-lg` |
| field-inset | 字段里的清空、展开、步进、可见性钮，档位随所在字段 | `control-action-size` | `control-action-size` | `control-h-sm` | `control-h-md` |
| floating | 浮在内容之上的单图标圆钮：Log / MessageFeed 回底与 FloatButton、BackTop 的 sm / lg 档取本行；FloatButton、BackTop 的 md 档，Carousel 翻页与播放钮，ImageViewer 翻页与关闭钮另有尺寸，见表下 | `control-action-size` | `control-box-sm` | `control-box-md` | `control-box-lg` |

- text 档宽按内容，下限等于高；icon、field-inset、floating 是正方盒。
- field-inset 的面比视觉盒内收一个环宽（`--xh-ring-width`）：表里的尺寸是视觉盒，也是命中盒，上下各离字段盒沿一个环宽；面若铺满就顶在字段的聚焦环上。内收之后环之内再空出一个环宽，方面的圆角仍是 inset、与字段盒同心，圆面仍是圆。由 Action Control 配方给（四周内衬 + 面只铺到内容盒 + 外圆角加一圈），组件皮肤不各写；自己定了四周内收的（NumberField 叠放的增减钮）把 `--xh-action-face-inset` 置 `0px`。
- 字形：text / icon 为 16 / 16 / 18 / 20px；field-inset 为 `control-indicator-sm`、`control-indicator-sm`、`control-indicator-sm`、`control-indicator-md`（12 / 12 / 12 / 16px）；floating 为 16 / 16 / 18 / 20px。
- floating 缺省 md（box-md 36px，compact 32px）：浮在内容之上的圆钮在矮视口与小卡片里不叠住内容与彼此。独立浮在页面一角的 BackTop 与 FloatButton 的 md 档取 `control-float-md`（40px，compact 36px），sm / lg 仍取 box 档，字形 sm / md 16px、lg 20px，贴视口边 24px；FloatButton 的触发器与展开组里的动作项同一张尺寸表、同一块面（subtle 档取不透明淡底）。主控制钮（Carousel 与 ImageViewer 的翻页、BackTop、FloatButton）随组件 `size` 同档；从属的钮（Log / MessageFeed 的回到底部）比组件低一档、最低 sm。Carousel 的翻页与播放钮随组件 `size` 取 24 / 24 / 28px（`control-target-min` / 同 / `control-h-sm`）、字形 12 / 16 / 20px：钮不压画面，sm 不低于 24px 的最小目标、只把字形收小；sm / md 不随密度收，紧凑档 lg 随 `control-h-sm` 收到 24px——floating 档在细指针下不外扩命中区，视觉盒就是命中区，紧凑档也不能低于 24px。ImageViewer 的翻页与关闭钮同档，视觉盒取控件高 `control-h-*`（md 32px）、字形 sm / md 16px、lg 20px，距边分别为 20px 与 32px：看片台上的媒体控制不压画面。
- Dialog、Drawer、Popover、Tour、Notification 的关闭钮取 `control-h-sm`。
- NumberField 的增减钮：可悬停的精细指针下上下叠在盒的逻辑末端（宽 `--xh-control-indicator-lg`、四周内收 `--xh-space-1`，sm 档 `--xh-space-0_5`，各占盒内高一半、共边相接只换面），平时收起、悬停或聚焦字段时显出（`data-xh-action-display="hover-focus"`），淡底 `--xh-bg-subtle` → 悬停 200 → 按下 300、上下箭头字形取 `--xh-control-indicator-xs`（一颗钮 sm / md 档只有 11px、紧凑 9px，字形不高过钮）；粗指针与不能悬停的设备上是两颗 field-inset 正方钮横排在末端、常显：叠放的一颗只有半个控件高，够不着触控目标尺寸。叠放钮在精细指针下也到不了 SC 2.5.8 的 24×24、凑不出间距例外，按其「等价控件」例外处理——同一个值由旁边不低于 24px 高的 spinbutton 键入或按 ↑ / ↓ 同样改得了，粗指针下横排钮另有 44px 外扩兜底；登在 check-coarse-target 登记表的 `equivalent` 段，不进 backlog。

#### 字段

| 组件 | 缺省 | 下限 | 上限 |
| --- | --- | --- | --- |
| 单行字段（TextField、Select、Combobox、TreeSelect、Cascader、NumberField、PasswordInput、DateField、TimeField、DatePicker、TimePicker、TimeRangePicker、ColorField、ColorPicker、Mention、TagsInput、Editable、Clipboard、InputGroup） | 宽 16rem；高 `control-h` 随 size | 宽 `min(16rem, 12rem, 100%)` | 宽 100%；长值在盒内截断 |
| 放进 Field 的字段 | 铺满 Field；Form `layout="inline"` 还原 16rem | 同上 | 100% |
| TextField 多行 | 随内容长高 | 一行 `control-h` | `viewport-h-sm`，超出内滚 |
| TagsInput | 标签折行长高 | 输入框 4rem | `viewport-h-sm`，超出内滚 |
| 多选 Combobox | 标签与输入框同行 | 输入框 4rem | 标签先截断、再折进 +N |
| PromptInput | 铺满宿主 | 一行 | 8 行，超出内滚 |
| NumberField 输入框 | 5em | | |
| PinInput | 格边长取 `control-h` 随 size，格间距 `--xh-space-1`，字号取 `--xh-control-font-*`；根宽 = 格数 × 格宽 + 间距；当前格换承载面 + 聚焦描边，不另画环 | | |
| DateRangePicker | 16rem，放不下的段位在组内收住 | 12rem | 100% |
| Pagination 每页条数、跳页框 | `max-content`、64px | 放开 | |

| 组类控件 | 尺寸 |
| --- | --- |
| Checkbox、Radio、CheckboxGroup、RadioGroup、Transfer、GridList、Tree 的方框与圆 | `control-indicator` 随 size |
| RadioGroup segmented | 轨道外盒高 `control-h`（段高 = control-h − 2 × 2px 内衬 − 2 × 1px 描边），内衬 `--xh-space-0_5`；段横向内距 `control-px`（md 12px）；段间分隔线长 control-h / 2 − 2px（md 14px）；粗指针命中区由段的伪元素补足到 `--xh-control-hit-coarse`，轨道 `isolation: isolate`、伪元素垫在负一层，折行与竖排时相邻段的盒压过别段外扩的那一截；块首最多越出轨道外沿一格 `--xh-space-2`（不压字段标签），少扩的落到块尾 |
| ColorSwatchPicker 色块 | `control-h` 随 size |
| Switch | 轨道高 `switch-track-h` 随 size；宽 = 2 × 高 − 2 × 内距；滑块 = 高 − 2 × 内距 |
| Slider | 轨道 2px（`--xh-stroke-thick`，lg 3px）、拇指 `--xh-track-thumb-size-*` 12px（sm 10 / lg 16px；悬停与拖动都不放大）、刻度点 8px；竖向长度 10rem。拇指是白底 + 2px 品牌描边的平面圆，不投影、不走 raised；聚焦与拖动画同一道环，环与描边同色，收进描边以内；ColorSlider、ColorPicker 的拇指同此，面是任意颜色，环内侧再衬底色间隔线。粗指针下控件沿交叉轴外扩，总量为 `--xh-control-hit-coarse` − 拇指直径；横排块首不越过标签间距（`--xh-slider-label-gap`），余下挪到块尾 |
| ColorSlider | 轨道 12px、滑块 `--xh-track-thumb-size` 18px；竖向长度 10rem |
| Rating | 星 sm / md / lg 取 `glyph-size-md / lg / xl`（18 / 20 / 32px，星是主体，比控件内图标大一档），盒比星大 4px、不小于细指针最小目标 `--xh-control-target-min`（24 / 24 / 36px，lg 与 lg 控件同高）；悬停（只在能悬停的设备上）与键盘聚焦放大到 `--xh-motion-scale-emphasis`（1.2，减弱动效 1），按下保持放大并换 200 档面（按压反馈的登记例外，见 §9.1） |

#### 浮层

| 组件 | 宽 | 高 |
| --- | --- | --- |
| Tooltip | 内容宽，上限 20rem | 内容高 |
| Popover、Popconfirm、HoverCard | 内容宽，上限随 size 16 / 20 / 24rem | 上限 `overlay-max-h` |
| Tour | 内容宽，上限 24rem | 上限 `overlay-max-h` |
| Citation 预览 | 上限 20rem | 上限 `overlay-max-h` |
| Menu、ContextMenu、SideNav 弹出层 | 条目自然宽，下限 10rem，上限 20rem | 上限 `overlay-menu-max-h` |
| Menubar 的下拉与它的子菜单 | 条目自然宽，下限 10rem，上限 20rem | 只按落定那一侧的可用高度封顶，与桌面应用的菜单栏一致，不叠 `overlay-menu-max-h`；Menu 写 `fitAvailableHeight` 同此 |
| NavigationMenu | 下限 10rem，上限 48rem | 内容高 |
| Select、Combobox、TreeSelect | 与字段盒等宽，下限 10rem，缺省无上限 | 下限一行 `control-h`，上限 `overlay-menu-max-h` |
| Mention | 下限 12rem，上限 20rem | 下限一行 `control-h`，上限 `overlay-max-h` |
| Cascader | 每列自然宽、下限 `--xh-overlay-cascade-min-w`（7.5rem），条目上限 20rem；整面上限为可用宽，超出横滚 | 列定高 `viewport-h-sm`，列内滚 |
| DatePicker、DateRangePicker | 内容宽（面板不留内衬，由日历的七列与内衬撑出）；时间列下限 3.5rem；底栏 `footer` 不参与撑宽 | 上限为可用高；时间列与日历网格同高（`overlay-calendar-column-h`，粗指针下日历格长到 44 见方，取 `overlay-calendar-column-h-coarse`），列顶让出标题栏那一带；时间格 `control-action-size` 高、列内间距 8；快捷项 `control-action-size` 高；预设组上限 `viewport-h-lg`；底栏 `footer` 独占末行、内衬 8，上沿一道 `border-default`，确认钮落在行尾 |
| TimePicker、TimeRangePicker | 内容宽（面板不留内衬）；列宽 `overlay-time-column-w`；TimePicker 的底栏 `footer` 不参与撑宽 | 列定高 `overlay-time-column-h`，列底留白让末格滚到列顶；列与底栏都按 px 排，面板缺省不另设上限；预设组上限 `overlay-time-column-h`；TimePicker 的底栏 `footer` 独占末行、内衬 8，上沿一道 `border-default`，「添加」落在行尾 |
| ColorPicker | 定宽 `overlay-max-w-sm`（16rem）；取色区高 `--xh-overlay-color-area-h`（11rem），排在最前时贴顶通栏、不取圆角；取色区拇指与内嵌滑块拇指 `control-indicator-md`（16px），滑块拇指是白盘 + 1px 描边 + 8px 当前色点；取色区拇指是白环，环内侧一道 1px `--xh-border-default-opaque` 装饰边（inset，不是投影）把它从取色区左上的白里框出来，聚焦与拖动时环收进白环以内、内侧换上底色间隔线；色板区上方一条通栏分隔（材质描边档），预设色块 16px、间距 8px（16px 格要 24px 间距才过 2.5.8 的间隔例外），粗指针格子回到 `control-h-sm`；通道输入照字段外壳、高 `control-action-size`、说明档字号 | 上限 `viewport-h-lg` |
| Pagination 下拉 | 上限 20rem | 上限 `overlay-max-h` |
| Dialog | 铺满可用宽，上限随 size 24 / 32 / 48rem | 上限为视口可用高，正文内滚；分三段时内衬由三段各给（头横 20、正文纵 24 横 20、尾纵 16 横 20），头下尾上各一条贴边的 1px `--xh-border-subtle` 分隔线，面是实体 sheet，不叠渐变与顶光 |
| Command | 铺满可用宽，上限随 size 24 / 32 / 48rem | 上限 `overlay-max-h` |
| Drawer | 厚度随 size 16 / 20 / 28rem，不超过视口；可拖拽时夹在 `minPanelSize`（缺省 160px）与 `maxPanelSize` 之间 | 贴边铺满；分三段时面板一层只让出安全区，三段横向内衬 `--xh-surface-px-sm`（16px），正文纵向 `--xh-surface-py-sm`（12px），尾段纵向 16px，头下尾上各一条贴边的 1px `--xh-border-subtle` 分隔线 |
| FloatingPanel | 缺省 360 × 240px，下限 `minSize` 缺省 160 × 120px，上限 `maxSize` 缺省不封顶；头部与正文横向内衬同取 `--xh-surface-px-sm`（16px，紧凑 12px），标题与正文的起始线对齐 | 同左 |
| Notification | 卡宽 `overlay-notification-w`（300px），toast 档 `overlay-toast-w`；不超过视口宽 − 32px | 描述上限 `viewport-h-md`，超出内滚 |
| ImageViewer | 图片上限 90% 视口宽 | 图片上限 85% 视口高 |

#### 页内滚动面与数据展示

| 组件 | 尺寸 |
| --- | --- |
| Table | 表头底取头部带令牌 `--xh-bg-header`（淡底的 55% 兑进承载面的实色，比表体的悬停淡底浅一档，吸顶时不透底；Transfer 面板标头、Descriptions 描边档的标签格同取它）；限高 `viewport-h-lg`；单元格最小宽 3rem；列 `width` 是伸缩基准，`minWidth` / `maxWidth` 落成内联上下限，三者同值即定宽；空态与加载态最小高 0 |
| Tree | 限高 `viewport-h-lg` |
| Listbox | 限高 `viewport-h-md` |
| Transfer | 列表定高 `viewport-h-md` |
| FileUpload | 随 `size` 换档：选择文件钮取 Action Control 同档（`control-h-sm` / `md` / `lg`），文件名字号取 `control-font-sm` / `md` / `lg`；清空钮（独立动作钮，基准 `control-h-sm`）与逐条删除钮不随档。列表限高 `viewport-h-md`；拖放区最小高 `--xh-dropzone-min-h`（10rem）；文件行是无描边的淡底行，行内与行间距 12px，失败行底回承载面、只把文件名标红；预览是 `glyph-size-sm` 的品牌色无底图标位（空着画文件字形）；删除叉取 `control-indicator-sm`；文件名最小宽 12rem；进度条宽 2 × `control-h-md` |
| JsonViewer、DiffView | 限高 `viewport-max-h` |
| Log | 视口 16 行 |
| CalendarPicker、CalendarRangePicker | 随 `size` 换档：日期格是可点目标，圆不小于细指针下限 24——sm、md 取 `control-action-size`，lg 取 `chip-h-lg`；列宽下限与星期行高取 `control-h-sm` / `md` / `lg`，日期与星期的字号取 `control-font-sm` / `md` / `lg`，标题栏的翻页钮与年月钮 sm、md 为 Action Control xs 档、lg 升到 sm 档（栏高随之加高到 `chip-h-lg`）；嵌在 DatePicker / DateRangePicker 面板里的网格不随字段档，取 md。以下按 md 写：标题栏内衬 8 / 16、内容 `control-action-size` 高，下沿 1px 分隔线；网格内衬 12 / 16；日期格 `control-action-size` 见方的圆，格上下内距 6 撑出 36 的行距；列宽下限与星期行高 `control-h-md`；粗指针下行距与列宽下限都加到 44，命中区铺满整格、到 44×44 且互不重叠（视口窄到七列放不下 44 时，列宽下限取视口宽扣掉两侧 `space-4` 页边、网格内衬与周数列后的七分之一，日历不撑出视口；按视口不按容器，宽视口里塞进窄于七个 44 的容器仍会溢出），钮仍是 `control-action-size` 的圆，嵌进 DatePicker / DateRangePicker 的网格同一套、并排的时间列随之加高；周期格铺满格宽、`control-action-size` 高，周期视图的网格与日视图同宽；禁用横条与区间轨道以格子中线为轴、比细指针行距上下各收 2（粗指针下不跟着变粗），日视图区间两端的帽从格中线减轨道半高起算、与端点圆同心；周期格区间两端的帽与端点胶囊同心：横、竖半径取胶囊圆角各加上轨道比胶囊多出的那截（左右是周期格内衬、上下是格内衬减轨道收边，缺省 8 + 4 = 12），轨道外沿到胶囊外沿处处等距，不取半圆；年网格限高 `viewport-h-sm` |
| Image | 宽 100%，高随比例；兜底最小高 `control-h-lg` |
| Typography | 行宽上限 68ch |
| EmptyState | 说明行宽上限 32rem |
| CodeView | 页头最小高 `control-h-lg` |
| Marquee | 块高 10rem |
| Card | 根不留内衬；头部条最小高 `--xh-surface-header-h`（46 / 紧凑 40px）、横向内衬 16px、底边 1px `--xh-border-subtle`，标题 heading-3；正文内衬 16px（紧凑纵向 `--xh-surface-pad-lg` 12px）、14px `--xh-fg-muted`；页脚与正文同起点 |

#### 标记与小件

| 组件 | 缺省 | sm / lg |
| --- | --- | --- |
| Avatar、AvatarGroup、Icon 底框 | `control-h-md` | `control-h-sm` / `control-h-lg` |
| Steps 序号圆 | `marker-size-md`（28px），序号 16px | `marker-size-sm` / `marker-size-lg`（24 / 32px），序号 14 / 16px |
| Steps 点状 | 8px，当前步 10px | 6 / 8px、10 / 12px |
| Timeline 圆点 | 6px；放图标时图标 18px | 4 / 8px；图标 16 / 20px |
| Badge 计数 | 最小 20px | 14 / 24px |
| Badge 圆点 | 8px | 6 / 10px |
| Spinner | 20px | 16 / 24px |
| EmptyState 图标（写不写语气都一样） | 40px；媒体区高为图标 2 倍 | 32 / 56px |
| Kbd | 高 24px，最小宽 24px | |
| Skeleton | 圆与矩形 `control-h-lg`；文本条高一行正文行框 `--xh-text-body-line-h`（14 × 1.5 = 21px）、条间距 16px；扫光取 `--xh-bg-subtle` 叠在条底上（浅色暗带、深色亮带） | |
| Progress | 线形厚 `--xh-track-thickness-md` 8px，带分段色带时 `--xh-track-band-thickness-md` 12px；底槽 `--xh-bg-subtle-hover`；环形直径 7.5rem；环心文字 12px `--xh-fg-muted` | 线形厚 4 / 12px，带色带 8 / 16px |
| LoadingBar | 厚 `--xh-stroke-strong`（3px），缺省值由 Headless 写进内联样式 | |
| Carousel、Tour 位置点 | 6px、点距 8px；当前项 20px；Carousel 点细指针命中区两向不低于 24px，粗指针 44px | |
| Sparkline | 6rem × 一行正文高 | |
| 图表视口 | 高 20rem，含坐标轴带；缩放条高 24px | |

#### 布局与导航

| 组件 | 尺寸 |
| --- | --- |
| Layout | 页头高 `--xh-app-header-h`（3.75rem）；侧栏 13.75rem，收起 4rem；侧栏限高 100vh；头与侧栏同是白底，缺省各画一条 `--xh-border-subtle` 内部分隔 |
| SideNav | 宽 13.75rem，收起 4rem；行高 `nav.row-h` 随 size |
| Tabs line | trigger 高取导航行高 `nav.row-h` 随 size（32 / 40 / 44，紧凑 28 / 36 / 40）；标签之间不留缝，横内衬 12 / 16 / 20，相邻两段文字隔两倍内衬 |
| Tabs card / segmented、NavigationMenu | trigger 高 `control-h` 随 size |
| Breadcrumb、Anchor | 链接上限 12rem，超出截断 |
| Splitter、Resizable | Splitter 拖拽条 4px；Resizable 边柄 8px、角柄 16px |

## 7. 颜色

### 7.1 语义角色

- 背景：canvas、surface、surface-raised、subtle、overlay。
- 前景：default、muted、subtle、disabled、inverse。
- 品牌：brand / fg-on-brand、brand-subtle / fg-on-brand-subtle。brand-subtle 为 12% 品牌拼色（与 tone subtle 同曲线 12 / 20 / 28），专属「选中 / 当前」语义，不再用于 today、open 等未选中语义；Steps 走过又写了序号的步是唯一登记的例外（§7.3）。
- 状态：info、success、warning、danger、neutral。
- 边界：default（一切根面外边与 raised 面描边）、subtle（仅内部分隔线与分隔伪元素）、strong（仅 contrast-more 与刻意登记的强调边）、control / control-hover / control-focus（字段与焦点边）、danger。

每个实色和柔和语气必须提供匹配的 foreground；组件不得自行计算文字颜色。
- 基础色板：十二个色相 × 11 档（`--xh-color-<red|orange|amber|yellow|lime|green|teal|cyan|blue|indigo|purple|pink>-<50…950>`），由 `tokens/palette.seeds.json` 经 `build/emit-palette.mjs` 按品牌曲线派生，同一档跨色相同一明度。它只给使用者、按颜色点名的色板轴（Heatmap `purple`）与数据色语义层（§7.6）用；皮肤只消费语义角色、语气轴与 `--xh-chart-*` 数据色，不直接取色板。
- 缺省品牌：OKLCH 色相 277 的靛蓝。各档明度按原缺省品牌（色相 258）那一档的 WCAG 相对亮度反求，与 `data-brand` 预设同一做法，brand-600 实心底上的白字保持 5.08:1。不直接取 Tailwind 的 indigo-500：它上面的白字只有 4.47:1。原缺省色相 258 即基础色板的 `indigo`，作为 `data-brand="indigo"` 预设保留。

### 7.2 使用规则

1. 页面主体保持中性，品牌色只用于主要动作、选中 / 当前、焦点和关键进度。
2. 缺省语气：只有 Button 缺省为品牌实心（`solid`）；其余按钮形触发器（Toggle、ToggleGroup item、Clipboard、DownloadTrigger、FloatButton、BackTop、Pagination 非当前、Toolbar item、Tabs trigger、RadioGroup segmented 形态的段、Accordion / Collapsible / Menu / Menubar / NavigationMenu trigger、Carousel / Calendar / ImageViewer 控制、所有 field-inset 动作）缺省中性，只有写了 `data-tone` 才切到语气淡底。浮层里的确认 / 主线动作钮（Popconfirm confirm、Tour next）是该浮层的主要动作，与 Button 主动作同待遇，由连接层显式投影 `solid`；这不属缺省语气，同一浮层里的次要出口（Popconfirm cancel）仍是中性 `outline`。Action Control 上写 `data-tone="neutral"` 与不写等价：中性就是缺省面，不另铺 neutral 淡底、不换深色描边，同一个次要动作只有一副长相；Tag、Alert、Badge 等语气面的 neutral 仍取 neutral 淡底。
3. 交互阶梯按承载面而不是按家族：坐在 canvas / surface 白底上的控件 hover `--xh-bg-subtle`（100）→ pressed `--xh-bg-subtle-hover`（200）；坐在 subtle 淡底（轨道、淡底容器）上的控件 hover `--xh-bg-subtle-hover`（200）→ pressed `--xh-bg-subtle-active`（300）；300 只留给 pressed。Collection Item 的 `nav` 语境固定按白底承载阶梯生成（rest 透明面 + `--xh-fg-muted` + regular，hover 100 + `--xh-fg-default`，pressed 200 只换面）。承载面通过 `--xh-action-host-bg-hover / -pressed` 向内下发（Action Control 配方的 ghost / outline 悬停与按下面读这两支，缺省画布承载）；`--xh-action-bg-hover / -pressed` 是控件自身的桥接槽，控件皮肤在自己身上赋值，不能作容器下发口。一个部件既投影 Action Control 又承载内嵌标记时，自己的面必须用 `--xh-action-bg-*` 钉住，`--xh-action-host-bg-*` 只对后代生效（否则 ghost / outline 会把自己身上的 host 槽读成自己的面）。状态桥接槽按配方 JSON 的 `fallbacks` 回落：皮肤没给这一态时先读链上的上游态，链上都没写才落这一态自己的缺省（Action Control 的高光与光标 hover → rest、pressed → hover、focus-visible → rest，高光另有 disabled → rest；面、字与边 focus-visible → rest：键盘聚焦只加环、不换面，形态矩阵里每种形态的聚焦面都与静息面同值，生成器只许在两态缺省同值的颜色通道上连边；Collection Item 选中叠加态的对号色、字重回落到选中态，高亮面回落到 selected+hover，current 叠加态的对号色、字重与字色回落到 current+hover，光标的高亮与按下回落到 hover），皮肤只在与上游态不同的那一态赋值；除此之外，面、字、边与投影的缺省随形态、语境与状态变，皮肤又常只给静息态，不进链，照旧逐态写（投影的聚焦缺省是环里的间隔线，不回落）。其余的链只登记逐支核过的通道：全库凡写了上游态的规则，这一态要么另写、要么同值。Collection Item 的桥接槽只给条目自己：嵌在别的集合条目里的条目（表格行、网格列表行里作者放的列表、标签页……）不继承外层条目的槽，配方为登记的宿主（表格行、网格列表行）另生成一份复位（family/collection-nest.css，只由宿主皮肤引入），在里层条目上把家族读的公开槽全部复位成未定义，里层落回自己的缺省；复位只有 0-1-0 的特指度，皮肤写在条目自己身上的槽照常生效。新的「行里装作者内容」的宿主要登记进生成器的宿主表并引入这一份。Action Control 的状态槽只写在投影了配方的部件自己身上，Action Control 之间不嵌套，没有祖先往下传，与配方缺省同值的复位赋值（投影 `none`、高光 `transparent`、形态本就透明时的 `border-rest: transparent`）不写。
4. 品牌淡底上的阶梯：rest `--xh-bg-brand-subtle`（12%）→ hover `--xh-bg-brand-subtle-hover`（20%）→ pressed `--xh-bg-brand-subtle-active`（28%）；前景一律 `--xh-fg-on-brand-subtle`。
5. 焦点边框一律 `--xh-border-control-focus`，不随 tone；焦点环不随 tone：一道 2px 品牌色实线 `--xh-ring-focus`（`--xh-ring-width`，outline，偏移 `--xh-ring-offset` = 负一个环宽），画在元素自己的盒内，外沿与边框外沿重合。环不出盒：元素多大、放进什么裁切容器里（滚动区、`overflow: hidden` 的卡片、首尾相接的行与格），环都完整、不压到相邻元素，应用侧不必给它留位。环外侧贴着承载面，`--xh-ring-focus` 对承载面成立 3:1（WCAG 1.4.11）。面是实心或任意颜色的那几档（实心按钮与实心标签、勾中的方框、选中的开关轨道、日历选中格、轮播点、色块与取色拇指、热力图格、滚动条拇指）在环内侧衬一道 `--xh-ring-gap-width`（1px）的底色间隔线 `--xh-ring-gap`（承载面底色），环两侧都是底色，压在什么颜色的面上都读得出来：皮肤在实心档写 `--xh-_ring-gap: var(--xh-ring-gap)`，公共层画成 inset 投影（自己写了投影的部件把它接在投影最前）；彩色面里的子元素由墨色域把环换成墨色，不衬。字段的环是换色后的描边加内侧补足一个环宽的 inset 线，不另画 outline。描边与环同色的小控件（Slider 等的拇指）把环收进描边以内（`calc(var(--xh-ring-offset) - var(--xh-stroke-thick))`）。关环的部件在 check-focus-ring-surface 的 ringless 里登记由谁画焦点。强制色档 box-shadow 被去掉，只剩环，换 Highlight；字段补一道同宽的 Highlight 环。图表的数据标记（柱、点、扇区）另由 focus-ring 部件沿标记外侧描一圈，是这条规则唯一登记的例外。
6. 状态色表达任务结果，不表达空间层级。
7. danger 动作与 error 状态分开定义，不共用业务语义。
8. hover、active、selected 从当前语义面派生，不切换到无关颜色；open / in-path 与所在家族的 hover 同档。
9. disabled 不能只降低 opacity，必须同时调整前景或背景并关闭交互；透明度只取状态令牌：拖起的那一项 `--xh-state-dragging-opacity`，停下来的不定态（Progress 减弱动效档）`--xh-state-disabled-opacity`，组件不写透明度散值；登记的例外是 Splitter 禁用时的整块压暗：压的是宿主塞进面板的正文，按禁用档压完黑字白底只剩 3.94:1，地板留在 0.6，经 `--xh-splitter-disabled-opacity` 可调；字段 disabled = `--xh-border-default` + `--xh-bg-subtle` + `--xh-fg-disabled`，readOnly 只换 `--xh-bg-subtle` 不动描边。
10. 错误、选择、加载和警告不能只靠颜色，必须有图标、形状、文案或结构通道。
11. 暗色不是简单反相；overlay 必须能从 canvas 和 surface 中辨认。
12. 所有背景 / 前景组合必须通过对比度门禁；令牌提交附亮 / 暗 × 淡底 / 前景 / 指示条对比度表。语气色画成非文字图形（色条、指示条、进度填充、转圈的弧、面的语气描边）时同样要对承载面 3:1：取按主题兜过底的 `--xh-_tone-soft` / `--xh-_tone-border-control`，不取裸主色 `--xh-_tone`（浅色档的 warning 主色只有 2.70:1）；兑了底色的 `--xh-_tone-border`（40%）只给 Alert 这类语气淡底面的装饰外边。Tag 的描边档与 Icon 的描边框同是「语气淡底 + 语气描边的小盒」，同取控件描边档。
13. 语气不跨组件继承：有 `tone` 的组件没写就用自己的缺省语气，不接外层容器的。`tone.css` 在这些组件的根（Menu、Tooltip 是内容部件）与浮层壳上把 `--xh-_tone*` 清回未声明，名单由 `check-tone-boundary` 与连接层核对；Portal 视觉桥不带 `data-tone`。组给子组件的语气由连接层显式写到子组件的 `data-tone` 上（ButtonGroup 的段、TagGroup / TagsInput / 选择器的值标签、Menu 的子菜单、Tabs 的「更多」下拉），不靠继承；组自己的条目是部件，照旧从根继承，没有 `tone` 的组件夹在中间不挡。

### 7.3 选中与当前态

按语义分类，每类只允许一种标记；配方通过 `data-xh-collection-context='overlay|page|nav'` 与 `data-current` 区分，皮肤只映射桥接槽、连接层只投影：

| 语义 | 对象 | 唯一标记 | 叠加态 | forced-colors |
| --- | --- | --- | --- | --- |
| 对号集合的选中 | Select、Combobox、TreeSelect、Cascader、时间列、Mention、Tree、Listbox、TagGroup | 透明底 + 行尾对号（`--xh-glyph-mark-check`，`--xh-fg-brand`）；正文颜色保持 rest，字重升到 `--xh-font-weight-medium`。TagGroup 保持标签自身的面，选中只多一枚文字后的对号。树族（Tree、TreeSelect）单选与 Tree 的 extended 用行尾对号；多选（TreeSelect `multiple`、Tree `selectionMode="multiple"`，含级联）换成行首勾选框：点行是勾上这一项而不是换掉已选的那一项，行尾对号读不出这一层。方框落家族网格的 `check` 列（展开箭头之后、文字之前），勾与半选杠由勾选标记配方画（§9.13），静息 `--xh-border-strong` 透明底、勾上与半选填品牌实心面（条目语气不改它）；分支行同样摆这一枚，半选画横杠（`--xh-glyph-mark-minus`）。Listbox 的 `multiple` 与 Cascader 多选同样换成行首勾选框（落 `check-lead` 列，排在行首图标、头像之前；Listbox 的 `extended` 仍是对号，Cascader 的搜索候选仍在行尾标勾）。Select、Combobox 多选与 TagGroup 照旧是对号：前两者的已选值在触发器里排成标签，多选一目了然。Tree 另有 `checkable`：勾选与选中两份状态，选中（当前项）改由品牌淡底行面表达（行走 page 语境） | highlighted = 家族 hover 档；selected + highlighted = hover 档 + 对号 | Highlight / HighlightText |
| 快捷项的选中 | DatePicker、DateRangePicker、TimePicker、TimeRangePicker 的快捷项 | 静息就是淡底小钮（`--xh-bg-subtle`，control 形状），选中只多一枚行尾对号（`--xh-glyph-mark-check`，`--xh-fg-brand`），面、字色与字重都不变：快捷项是一组一键写值的小钮，不是一行候选，字重一升小钮就变宽、并排的几颗跟着挪位；行尾始终留着对号轨 | highlighted / hover = 200、pressed = 300（淡底承载阶梯），叠在选中上同档；底升档时次级前景换 `--xh-fg-default` | Highlight / HighlightText |
| 页内持久集合的选中 | Table row、Transfer、GridList、SideNav 当前项、选择卡片（RadioGroup / CheckboxGroup card 档条目） | `--xh-bg-brand-subtle` 行面 + `--xh-fg-on-brand-subtle`；Table row / Transfer / GridList 另有行首勾选框（勾由勾选标记配方画），方框是非颜色通道，行面是扫读通道，两者都留；选择卡片行首照常是圆圈 / 方框，描边不换、写了 `data-tone` 时面换语气淡底。配方 `markers.page.glyph` 为 trailing：page 语境若再接对号部件，对号同样落在行尾。SideNav 当前项是行面与字色，另把字重提到 `--xh-font-weight-semibold`、行取 surface 圆角，不画起始侧指示条（配方 `markers.page.current: none`） | selected + hover = 20%、selected + pressed = 28% | Highlight / HighlightText |
| 导航当前页 | Tabs line、Anchor、NavigationMenu、Breadcrumb | `nav` 语境：透明面 + 2px 指示条 + 字色 `--xh-fg-brand` + `--xh-font-weight-medium`；指示条由组件自己的滑动 indicator 部件承担（Tabs / Anchor / NavigationMenu，机器量几何、皮肤画在 list 上）；list 里没放该部件时，当前项在自己的 `::after` 上自画一条同规格的静态线（厚度 / 颜色 / 圆角读各自 `--xh-<c>-indicator-*` 同一组槽，不做动画，rtl 随逻辑属性镜像，放了部件即收起）：Tabs 横向贴底、纵向贴行向末端（与部件同侧）；Anchor 竖排贴行向起始缘、横排贴底边（链接为省略号收着 overflow，线画在链接盒内、主轴两端各退 `--xh-space-1` 避开圆角，部件则骑在 list 的轨道上）；NavigationMenu 的 `indicator` 部件表达的是「哪张面板开着」而非当前页，指向当前页面的链接始终自画静态线、不随部件收起（横排 list 里的直达链接贴底边，竖排的直达链接与面板里的链接贴行向起始缘，两端同样退 `--xh-space-1`）；Breadcrumb 当前页为不可点位置，投影 `data-xh-collection-terminal`：`--xh-fg-default` + medium、cursor default、无 hover / pressed | current + hover = 100、current + pressed = 200（terminal 不叠加） | ButtonText |
| 格状当前 | Steps indicator、Calendar 选中格 | 实心 `--xh-bg-brand` + `--xh-fg-on-brand`，不加粗 | pressed = `--xh-bg-brand-active` | Highlight / HighlightText |
| 开关型（有滑块） | Tabs segmented | 轨道 `--xh-bg-subtle`（surface 形状）内的白色抬起滑块（`indicator` 部件）：`--xh-bg-surface-raised` + `--xh-border-default` 描边 + `--xh-elevation-raised`，字 `--xh-fg-default` | — | ButtonText 边 |
| 分段选中 | RadioGroup segmented 形态 | 字段外壳同款轨道（`--xh-bg-field` + `--xh-border-control`，control 形状）内的实心主色滑块（`thumb` 部件；作者不放滑块时选中段只靠反白字 + medium 标出）：`--xh-bg-segment-selected`（与 `--xh-bg-brand` 同值，实心按钮同一块面），无边无影；字 `--xh-fg-segment-selected`（与 `--xh-fg-on-brand` 同值）+ medium | 选中 + hover = `--xh-bg-segment-selected-hover`（与 `--xh-bg-brand-hover` 同值）；禁用选中 = `-disabled`（主色往承载面兑一半）+ `--xh-fg-segment-selected-disabled`（仍是反白）；不叠按下面；键盘焦点落在选中段上时环内侧衬底色间隔线。写了语气：滑块取语气的实心面、字取面上前景，悬停走语气层的明暗一档，禁用选中把面兑淡一半、字照旧 | ButtonText 边 |
| 分页当前页 | Pagination item | 品牌描边（`--xh-bg-brand`）+ `--xh-bg-brand-subtle` + `--xh-fg-on-brand-subtle`，不加粗（字重一变页码就变宽） | hover 20% → pressed 28%，边不变 | Highlight / HighlightText |
| 开关型（无滑块） | Toggle、ToggleGroup item、Toolbar `aria-pressed` 项 | 实心 `--xh-bg-brand` + `--xh-fg-on-brand`（与格状当前同一组令牌；形态只决定未按下 / 未选中的壳，ToggleGroup 的 `subtle` 变体才退回品牌淡底；Toolbar 没有语气轴，恒取品牌） | hover `--xh-bg-brand-hover` → pressed `--xh-bg-brand-active`；键盘焦点环内侧衬底色间隔线 | Highlight / HighlightText |
| 展开路径 / 打开中（不是选中） | Menu / Menubar / NavigationMenu trigger open、Cascader in-path、SideNav in-path、Date / Time trigger open | 与所在家族 hover 同档的中性面，不用品牌色、不加粗；非颜色通道由 chevron 转向与子面板承担。Menubar / NavigationMenu trigger 投影 `data-in-path`，`nav` 语境 open-path = `--xh-bg-subtle` | — | — |
| 图例显隐（开是常态） | 图表图例项（`aria-pressed`） | 显示：实心色标 + `--xh-fg-default` 文字；隐藏：空心色标（只留描边）+ `--xh-fg-subtle` 文字 + 删除线；不用品牌淡底，否则整排图例都成了品牌底 | hover 100 → pressed 200（白底承载面阶梯） | 色标 CanvasText；隐藏态保留空心与删除线 |

- 选中又禁用只有一个式子：选中面往承载面兑一半，仍看得出选的是哪一个、又一眼看出动不了；字留选中面的配对前景。品牌实心取 `--xh-bg-brand-disabled`（分段的 `--xh-bg-segment-selected-disabled` 引它），品牌淡底取 `--xh-bg-brand-subtle-disabled`，语气面取语气层的 `--xh-_tone-disabled`；面由形态或作者改写时按同一个式子兑（`color-mix(in oklab, 选中面 50%, var(--xh-bg-surface))`），不另取中性淡底。
- `--xh-bg-brand-subtle` 退出 today、open 语义：Calendar today 改为数字下方一颗 4px `--xh-fg-brand` 圆点、数字保持正文色（强制色下退出强制换色取 `CanvasText`，打印改由描边画满）。Steps 序号圆点三态都无边无影：没走到的 `--xh-bg-subtle` + `--xh-fg-muted`，当前步实心品牌（格状当前）+ 反白字，走过的步是一枚品牌对号、不垫圆底（作者给走过的步写了序号时是登记的例外，取 `--xh-bg-brand-subtle` + 品牌字：走过的步与当前步同属一段已点亮的进度，阶梯 12 → 20 → 28）；标了语气又没走到的步取语气实心 + 反白字（出错的那一步是危险色实心）。圆点里放图标时各态都只显示图标：没走到的 `--xh-fg-muted`，走过的、当前步与标了语气的取强调色的字色，悬停与按下的反馈由承载它的行给。标题取 heading-3 字号（sm 收回正文字号），当前步取 heading-3 字重、正文色，走过的步正文色，没走到的步次级色；说明 12px `--xh-fg-subtle`；连接线 1px，没走到的那截 `--xh-border-default`、走过的那截品牌色。点状形态没有放对号的地方，三态改由形状区分：没走到的空心圈、走过的实心标记色（`--xh-fg-brand`）、当前步实心品牌（格状当前）并放大一档。
- 集合行不允许零按压反馈；pressed 只换面（§9.2）。
- 集合行都按 inset 内缩：锚定浮层里的列表（Menu 族、Select、Combobox、TreeSelect、Mention、Cascader 列、日期与时间面板的时间列）、Command 结果列表与 Listbox、Tree 的面板留 `--xh-space-1` 内衬，行取 inset 4px，悬停淡底与选中面随行内缩；Transfer 列表同样侧边内衬 `--xh-space-1`、行取 inset，上下不留内衬。
- 选中对号一律落在行尾（`indicator` 列），不放行首：行首一格归前导图标、展开箭头、拖拽把手与勾选框；TagGroup 选中标签的对号同样在标签尾部。树族多选的标记不是对号而是勾选框，落 `check` 列，见上表。

### 7.4 集合行的语气

Collection Item 家族的 `tone` 表达条目**动作自身的性质**（删除是 danger、停用是 warning），不表达选中、当前、校验结果或加载。不写 `data-tone` 的条目保持中性，与家族缺省逐档一致；写了才切到语气。

| 状态 | 面 | 字 |
| --- | --- | --- |
| rest | 透明（不换面） | `--xh-tone-fg` |
| hover / keyboard-highlight | `--xh-tone-subtle`（12%） | `--xh-tone-fg` |
| pressed | `--xh-tone-subtle-hover`（20%） | `--xh-tone-fg` |

- 静息不换面：整行彩底会把菜单读成色块表，语气由字色承担即可。面只在指针或键盘落到该行时出现，节奏与层级同中性行的「透明 → 100 → 200」，只是换了族色。
- 字色固定取 `--xh-tone-fg`，不取 `--xh-tone-solid`：前者是按 WCAG 兑到 60% 的可读文字色，对本家族会遇到的透明面、语气淡底三态与抬起面共五种底、六个语气全部 ≥4.5（见 `css/tone.css` 的实测记录）。
- 说明行保持 `--xh-collection-description-fg` 的 muted，不跟随语气：一条里出现两种彩字，语气就失去指向。
- 优先级：selected / current 的标记（§7.3）压过语气，disabled 压过一切。同一条既选中又带 danger 时面归选中、语气退出——选中是集合的结构事实，语气只是该条动作的性质。
- `nav` 语境（Tabs line trigger、Anchor / Breadcrumb link、Menubar / NavigationMenu trigger）不接语气：那里的条目表达的是位置而不是动作，语气轴在该语境下不生效，写了也不产出语气面。
- 语气不改字重、缩进和指示器颜色。非颜色通道由图标承担（§7.2 第 10 条）：danger 条目必须同时给图标，不允许只靠红字区分。
- forced-colors 下语气面与语气字一并退出，回到家族的系统色，只保留图标与文案通道。

### 7.5 集合行的槽位

一行按 `prefix | text | shortcut | suffix | indicator` 五列排布，说明占 text 列的第 2 行；带勾选框的行再多开一列——`check-lead` 开在 prefix 之前，`check` 开在 prefix 之后，一行只开其中一列，没有勾选框的行两列都不存在。条目里没声明落位的作者节点（直属的裸图标、尾部提示）靠网格自动落位，按 DOM 顺序填空着的格子：正文前的落 prefix，正文后的依次落 shortcut 与 suffix；所以空列不能常驻，否则尾部提示会被排进去、跑到正文前面。每一格的归属固定：

| 槽 | 归属 | 内容来源 |
| --- | --- | --- |
| `prefix` | 菜单族是行首图标（`item-icon`，数据里的 `icon` 与 `item-prefix` 插槽都落这里）；候选列表是作者内容（`item-prefix`）；树族归展开箭头与拖拽把手；穿梭框归勾选框 | 数据里的字形，或适配器的逐条钩子 |
| `check-lead` | 列表类多选的行首勾选框（Listbox `multiple`、Cascader 多选）：prefix 是行首内容（图标、头像），勾选框排在它之前、一行的最前面 | 库 |
| `check` | 树族多选的行首勾选框（`item-indicator` 在多选时投影 `data-xh-collection-slot="check"` 与勾选标记的两位）：prefix 是结构性前导（展开箭头），勾选框排在它之后、文字之前；Tree 的行是 flex，按 `order` 排到同一位置 | 库 |
| `text` | `item-text`，也是连打检索的取字来源 | `label` |
| `description` | 第 2 行，跨 text 列 | 数据 |
| `shortcut` | 行尾，菜单族与 Command 才有 | 数据 |
| `suffix` | 行尾，排在快捷键之后、对号之前 | 适配器的逐条钩子 |
| `indicator` | 选中对号，由库按 `aria-selected` 显隐；分支行按标记自身的 `data-selected` / `data-indeterminate` 显形，半选画横杠。菜单族的 `item-indicator` 只当对号、只在勾选与单选条目上，标准结构里是条目的最后一个部件、落这一列（手写结构写在哪，皮肤都按 `order` 排来），与子菜单箭头同列，没勾时只隐不塌；同一层有勾选条目时，普通条目在行尾留出同宽的一格，快捷键同列 | 库 |

- 行首与行尾两格承载任意节点（图标、头像、计数、徽标），家族只管落位，不规定字号与颜色——它们不是文字。
- 行首那一格是装饰：可及名由 `text` 承担，该格一律 `aria-hidden`。
- 行首图标列整层对齐：同一个弹出层或列表层（跨分组与分隔线，子菜单与级联的每一列各算一层）里只要有一条带行首格，所有条目都空出这一格（宽度取图标格加间距），正文左缘对齐；整层都没有就不留。菜单族的 `item-icon` 宽高都取图标尺寸，候选列表的 `item-prefix` 至少一个图标宽；格里的图标上下居中，与正文中线对齐，盒高不靠行高撑。树没有行首图标格（行首是展开箭头与缩进），不适用。
- 导航族（Tabs、Anchor、Breadcrumb、NavigationMenu、SideNav）不接这套槽：那里的条目表达位置，不是一条可配置的数据行。

一行里最多两处次级文字：跨 text 槽第 2 行的说明，和行尾跨两行居中的快捷键提示。两者同档、同色，只是落位不同。

| 槽 | 落位 | 字号 | 颜色 |
| --- | --- | --- | --- |
| `description` | text 槽第 2 行 | `--xh-control-caption-*` 随档（sm / md / lg = 12 / 13 / 14） | `--xh-collection-description-fg` |
| `shortcut` | 行尾 `shortcut` 列，跨两行居中，排在 `suffix` 之前 | `--xh-control-caption-*` 随档（sm / md / lg = 12 / 13 / 14） | `--xh-collection-description-fg` |

- 两者都走控件内次级文字档（`--xh-control-caption-*`，比同档主文字低一级），不是 §6.4 表里给非控件语境的 `--xh-text-caption-size`；由 Collection Item 配方按条目的尺寸档给（`--xh-_collection-caption-size`），皮肤不钉成某一档。
- 两者都不跟随语气（§7.4）：一行里出现两种彩字，语气就失去指向。
- 快捷键提示不换行：它是一串按键记号，折行会读成两个组合。
- 快捷键是纯装饰，可及名由条目自己的文字承担；只为真正注册了的快捷键显示提示，写一个不存在的组合比不写更糟。
- 浮层与页内列表（overlay 语境）的说明只占一行，放不下截断，不把列表撑出横向滚动；命令面板与页面级、导航语境的说明可以折行。
- 说明与快捷键可以同时出现，此时说明占第 2 行、快捷键仍贴行尾；条目高度由说明行撑开，快捷键不额外增高。

集合行高按语境取，不由组件自定：

| 语境 | 组件 | 行高来源 |
| --- | --- | --- |
| 浮层集合 | 锚定浮层里的 Menu 族、Select / Combobox / TreeSelect / Cascader / Mention 选项、Command | 一行文字的行定高 `--xh-list-option-h-*`（32 / 36 / 40，紧凑 28 / 32 / 36），比同档字段高一级；皮肤经家族桥接槽 `--xh-collection-row-h` 显式接入（overlay 语境本身不带定高，页内列表、树与时间格同属这一语境），内距仍取 `--xh-list-option-py-*`，说明行再撑高一行 |
| 页内候选 | Listbox、Tree | `--xh-list-option-py-*` 内距加一行文字撑开，说明行再撑高一行 |
| 面板快捷项 | DatePicker、DateRangePicker、TimePicker、TimeRangePicker 的快捷项 | 24 高的淡底小钮（`--xh-control-action-size`），字取说明档，不随尺寸档变高；日期面板在窄档横排成一条，其余竖排成一列；相邻两颗只隔 `--xh-space-1`，一列选项不比旁边的日历网格松 |
| 时间列 | TimePicker、TimeRangePicker 与 DatePicker / DateRangePicker 的时间格 | 24 高的条（`--xh-control-action-size`），随列的侧边内衬 `--xh-space-1` 内缩、取 inset，列内间距 `--xh-space-2` 撑出 32 的行距，不随尺寸档变高；列底留白让末尾几格也能滚到列顶 |
| 页面级导航 | SideNav | 最小行高取 `--xh-control-h-*`，与折叠窄栏的方形图标位、同档控件等高 |
| 随文目录 | Anchor | 块向内距 `--xh-space-1`，贴近正文阅读节奏，不按控件高 |

- 浮层与页内列表的条目不收缩（`flex-shrink: 0`，由配方给）：列表限高时由容器滚动，带说明的两行条目不会被压到单行高。
- 新增集合组件从上表的语境里取一种，不另立行高；同一语境内 sm / md / lg 只随控件档变。
- 组与组之间：浮层里的候选面板（Select、Combobox、Cascader）在后继分组顶上画一道所在面的面内分隔线（frosted 取 `--xh-material-frosted-separator`，floating 取 `--xh-material-solid-separator`），线下留 `--xh-space-1_5`；页内列表与命令面板（Listbox、Transfer、Command）不画线，后继分组只隔 `--xh-space-1_5`。菜单族不自动画线，要分段由作者放 `separator` 部件。三家的 `--xh-<c>-group-spacing` 都管这一段留白（画线的管线下那一截）。
- 菜单族的 `separator` 由 Collection Item 配方画（连接层投影 `data-xh-collection-separator`）：与条目的面齐平——内容面的内衬已把面内缩 `--xh-space-1`，线不再另缩——上下各留 `--xh-space-0_5`，1px 细线取 pill，颜色取所在面的面内分隔，强制色下换 `CanvasText`。皮肤只把 `--xh-<c>-separator-*` 使用者槽桥到 `--xh-collection-separator-*`，不各写几何与颜色。
- 行高不随选中、当前或语气改变：这些状态只换面与字色。

### 7.6 数据色

图表颜色按职责分五类，每类只有一种结构：

| 职责 | 编码 | 结构 | 令牌 |
| --- | --- | --- | --- |
| 分类 | 身份（哪个系列） | 8 个固定顺序的色槽，按系列声明顺序分配 | `--xh-chart-categorical-1…8`、`-other`、`--xh-chart-deemphasis` |
| 顺序 | 大小；漏斗阶段的次序 | 单色相由浅到深；暗色下翻转锚点，小值贴近表面。漏斗阶段第一段取终点、逐段变浅，退到色阶的 30% 为止，`palette` 换色相 | `--xh-chart-sequential-start / -mid / -end` |
| 发散 | 高于 / 低于基线 | 冷暖两个色相 + 中性灰中点，两臂等档 | `--xh-chart-diverging-negative / -center / -positive` |
| 语气 | 好坏 | 复用语气轴，必须配图标或文字 | `--xh-tone-*` |
| 涨跌 | K 线、瀑布、盈亏 | 两色浅色调；缺省绿涨红跌，主题覆盖一行即可换为红涨绿跌 | `--xh-chart-rise / -fall` |

- 颜色跟随实体：色槽按系列在 `series` 中的声明顺序分配，隐藏、筛选、排序都不重新分配；系列可用 `slot` 固定色槽。
- 不循环、不生成第 9 色：分类系列超过 8 个立即报错，由作者合并为「其他」或拆成多张小图。散点、气泡、雷达这类任意两个标记都可能相邻的形态，只有前 3 个色槽保证两两可分，超过 3 个系列给出开发期提示。
- 单系列用色槽 1；不按数值给名义类目上色；突出一个系列时，其余系列改用 `--xh-chart-deemphasis`。
- 同一张图不混用分类色与语气色。
- 文字不用系列色：数值、标签、图例文字用文字令牌，身份由旁边的色标承担；写在色块内部的标签用 `--xh-chart-on-categorical-N`（构建期按色块亮度在白字与墨字之间择一）。
- 顺序与发散色阶在运行时不由 JS 计算颜色：headless 写入色阶位置 t，皮肤用 `color-mix()` 在令牌锚点之间插值，主题与暗色自动跟随。顺序色阶的锚点同色相，用 `in oklch`；发散色阶的中点是中性色、没有色相，用 `in oklab`，oklch 插值会绕着色相环走出一段杂色。
- 不提供任意颜色的 prop；需要时覆盖系列部件上的组件槽 `--xh-<组件>-series-color`（如 `--xh-cartesian-chart-series-color`）。

分类色板由基础色板计算得出（`tokens/build/emit-chart-palette.mjs`），是浅色调：每个色槽取基础色板的一档往纯白里在 oklab 里按 90% / 75% / 60% / 45% 混合。亮暗两套分别通过以下检查，由门禁从 `tokens.css` 复验：

| 检查 | 门槛 |
| --- | --- |
| 明度带 | OKLCH L：亮色 0.72–0.84，暗色 0.68–0.80 |
| 彩度带 | 0.07 ≤ C ≤ 0.14：低于下限读成灰，高于上限在亮端发荧光 |
| 色觉障碍分离 | 以 Machado–Oliveira–Fernandes 2009（严重度 1.0）模拟红色弱与绿色弱，相邻色槽与前 3 个色槽两两的 OKLab ΔE×100 ≥ 8；6–8 只在有非颜色通道时合法，色板自身按 8 取 |
| 正常视觉下限 | 相邻与前 3 个色槽两两 ΔE ≥ 15，硬门槛 |
| 任意两色 | 正常视觉 ΔE ≥ 8：隐藏、筛选都不重新分配颜色，原本不相邻的两色随时会挨在一起；浅色调挤在亮端，门槛与莫兰迪柔彩同档 |
| 色相分散 | 任意 45° 扇区（8 个色槽的平均间隔）里至多 2 个色槽，同一色系不挤在一起 |
| 离开告警色 | 与 danger 语气每一档的正常视觉 ΔE ≥ 10：图里的红色会被读成告警 |
| 对比度 | 色槽对表面 ≥ 1.6:1：浅色调到不了 3:1，系列身份由图例、色块内文字与数据表补偿；涨跌同 1.6:1；顺序终点、发散两端与「其他」仍 ≥ 3:1 |
| 固定顺序 | 顺序本身是可分性的保证，不随主题改变；色槽 1 是品牌色相 |

- 基础色板同一档跨色相同一明度，分类色必须跨档、跨混合比例取值，相邻色槽之间才有明度差。
- 满足全部检查的排法里取相邻色槽在两种色觉障碍模拟下最小 ΔE 最大的一种，并列时取任意两色 ΔE 更大的一种；搜索是确定的，同一份基础色板永远得到同一套结果。
- red 与发红的 orange 由「离开告警色」挡在外面；yellow 整族不进分类色板，浅色调的明度带里它在亮色发土黄、在暗色只剩橄榄色。
- 颜色按浏览器在 sRGB 显示器上的画法换算：基础色板的中档允许略出 sRGB 色域，出界的通道逐个截断，不按降彩度收回。
- 顺序色阶是浅色调（亮色品牌 50 / 300 / 500）、小值贴近承载面，压在两段上的文字取 `--xh-chart-on-sequential-low / -high`；发散色阶两臂同档、中点是贴近承载面的中性色；涨跌两色在色觉障碍模拟下靠明度拉开。这几组同样由门禁复验。顺序色阶取品牌色阶，随 `data-brand` 换色。

配色方案：上面的分类色板是缺省的多彩分类（`categorical`），四套方案都是浅色调。任意祖先写 `data-xh-chart-palette` 即把分类色槽与色块内文字整套换成另一套方案，写在根上全站生效，嵌套区域写 `categorical` 改回缺省；方案只在令牌层切换（`--xh-chart-palette-<方案>-N` 随主题翻转，取值块把 `--xh-chart-categorical-N` 改指过去），皮肤与组件不分方案。

| 方案 | 取色 | 与多彩分类不同的规则 |
| --- | --- | --- |
| `monochrome` 主题单色 | 品牌色阶由深到浅的浅色调：亮色 500 → 50，末两档往承载面里混；暗色 300 → 950 | 只靠明度区分：色相随品牌、对比度逐档递减、色槽 1 ≥ 1.6:1、前 4 色相邻 ΔE ≥ 5；浅档更弱，由图例与数据表补偿，系列超过 4 个改用多彩分类 |
| `brand` 柔和品牌 | 品牌色相两侧的冷色一族（indigo、purple、blue、cyan、teal）加 pink，与多彩分类同样往纯白里混出浅色调，同一色相至多两档 | 明度带、彩度带与对比度同多彩分类；不查色相分散；相邻 ΔE ≥ 12、色觉障碍 ≥ 6；任意两色 ΔE ≥ 7 |
| `muted` 莫兰迪柔彩 | 基础色往浅灰（中性 300）里在 oklab 里按 35% / 50% / 65% 混合，带灰的浅色 | 彩度 0.035–0.10；明度带亮色 0.70–0.82、暗色 0.64–0.76；对比度同多彩分类；相邻 ΔE ≥ 12、色觉障碍 ≥ 6；任意两色 ≥ 8；45° 扇区至多 3 色 |

非颜色通道：

| 通道 | 何时启用 |
| --- | --- |
| 图例 | 2 个及以上系列时始终存在 |
| 符号 | 散点缺省启用；折线在点可见时启用；色槽 N 对应第 N 个符号 |
| 线型、纹理 | 强制色、打印，或任意祖先写了 `data-xh-chart-patterns`；常规模式下不用，因为虚线表达的是预测或阈值 |
| 数据表 | 始终存在（视觉隐藏），见 §13 |

### 7.7 墨色与彩色面

墨色是所在面的前景基色：浅色面上是纯黑，深色面上是纯白。中性装饰（描边、分隔、淡底、交互阶梯）不取不透明灰，而取墨色按比例透明。不透明灰的显著度随底色变化十几倍（neutral 200 描边在黄底上 1.06:1、黑底上 16.68:1），墨色在任何底色上显著度一致，颜色取底色自身的深浅变体。

墨色由域决定。域是声明了自身底色极性的面：

| 声明 | 含义 |
| --- | --- |
| `data-xh-ink="dark"` | 浅色底，黑墨 |
| `data-xh-ink="light"` | 深色底，白墨 |
| `data-xh-ink="auto"` + `--xh-ink-surface` | 由底色以相对颜色语法按相对亮度 0.179 选墨色（与 `tone.css` 的黑白字分界同一个数）；写在 `@supports` 内，不支持时等于未声明。auto 只决定墨色与中性装饰，语气色与表面沿用外层主题；需要它们随极性切换时声明 dark / light |
| `data-xh-ink-margin="ample"` | 底色离分界足够远，允许弱化文字；缺省 `tight` |

库自己渲染的彩色面自动成为域：

| 面 | 做法 |
| --- | --- |
| 实心语气面（Action Control 实心档、Tag solid）、写了 tone 的 Tooltip | 连接层打 `data-xh-ink-surface`，皮肤把自己当前的底色写进 `--xh-ink-surface`；域落在面的直接子元素上，按 auto 同一套规则选墨，更深的后代沿继承取值。面自身的底、字与焦点环仍按外层取值 |
| ImageViewer 看片层 | 两种主题下都压在深色遮罩上，content 声明 `data-xh-ink="light"`；这一层自己的面取原语。底部工具条是页面主题的实体面：面色、描边与字色在域外（定位层）取，连接层在它身上打 `data-xh-ink-surface`，条里的钮按它的底色取墨色 |
| liquid 材质 | 液态面按下层写 `data-xh-ink`（§8.5） |

- 域不落在彩色面自己身上：这些面的底色取自 `--xh-bg-brand`、`--xh-fg-default` 等被域改写的令牌，落在自身时底色随域翻转，auto 下还会与墨色互相引用成环。作者自己的区块同理：声明了域的区块，底色取原语或在域外取值。
- 禁用等换底的状态同步换 `--xh-ink-surface`；悬停、按下、在途不翻极性，按静息面取。
- 面内按 auto 求值，需要相对颜色语法；更早的引擎里面内内容保持外层取值。

域内重映射：

| 令牌 | 域内取值（浅色档） |
| --- | --- |
| `--xh-fg-default` | 墨色 |
| `--xh-fg-muted`、占位文字 | `ample` 时墨色 72%；`tight` 时等于墨色，层级只靠字号与字重 |
| `--xh-border-default` / `-control` | 墨色 10% |
| `--xh-border-subtle`、`--xh-bg-subtle` | 墨色 4.5% |
| 白底阶梯 hover → pressed | 墨色 4.5% → 10% |
| 淡底阶梯 hover → pressed | 墨色 10% → 17% |
| `--xh-ring-focus`、`--xh-border-control-focus` | 墨色 |
| Button solid | 墨色实心 + 域底色字 |
| 选中面（原 `--xh-bg-brand-subtle`） | 墨色 12% + 选中字重 |
| 分段选中面（`--xh-bg-segment-selected` / `-hover` / `-disabled`） | 与实心品牌面同口径：墨色实心 / 88% / 50%；选中字与禁用选中字都取域底色（与 `--xh-fg-on-brand` 同） |
| Switch 打开 | 墨色轨道 + 域底色拇指 |

- 未声明域的缺省面同样用墨色表达描边与淡底，墨色取主题极性；作者自建的彩色区块即使不声明，描边与淡底也是洁净的，只剩文字需要声明域。置灰字属于文字，缺省面上保持实色，只在域里换成墨色：多段描边拼成的图标置灰时，半透明的交点会叠深。
- 比例由令牌构建生成，皮肤与作者不手填，按「与原中性色对比度相等」求：描边画在面上，在页面底、画布、缺省面与 elevated 面上各求一个比例取最大值，哪种面上都不比原中性色淡；淡底是承载文字、对号与焦点环的面，只按缺省面求，压在它上面的内容对比度不降。浅色档与原中性色一致；深色档描边按最深的页面底（neutral 950）定为 22%，缺省面上略重，淡底 6.2%。
- 墨色淡底与描边是半透明的：要盖住下层内容的面（粘性表头、固定列、浮在内容上的钮、层叠的头像、自动填充遮罩）与压在任意内容上的框（滑杆拇指、裁剪把手）取 `-opaque` 不透明档——同一比例的墨色叠在缺省面上的实色，淡底四支与 `--xh-border-default-opaque`。
- 淡底叠淡底、描边压在自身淡底上会按墨色叠深，这是墨色的本义，不另处理；与半透明色做 color-mix 时取不透明档，否则混出来的面也跟着半透明。
- 半透明色的取色：相对颜色语法只看分量、不看透明度，给 `--xh-ink-surface` 写淡底时写它的不透明档。
- 半透明描边相叠会加深：段间共用描边的组合控件（ButtonGroup、InputGroup、ToggleGroup、Pagination、日历网格、表格单元格）只画一侧，不以负外边距叠边。
- 正文墨色取纯黑 / 纯白，不取 neutral 950 / 50：底色相对亮度 0.15–0.24 时，后两者都到不了 4.5:1。
- 余量：黑墨在相对亮度 ≥ 0.5 的底上、白墨在 ≤ 0.05 的底上才声明 `ample`。
- 放文字的彩色面避开相对亮度 0.15–0.24；品牌色阶 500 落在其中，所以浅色档品牌实心取 600（白字 5.08:1），暗色档取 500 配深字。
- 语气色（danger、success 等）在域内保留自己的实心或淡底面，文字落在自己的面上，不改成墨色。
- contrast more 下域内装饰回到实色（与缺省面同一套高对比取值）；forced colors 下取 `CanvasText` / `Canvas`。

## 8. 材质

| 材质 | 用途 | 强制表达 |
| --- | --- | --- |
| solid | 静态内容面缺省（Surface 家族根面、outline 档容器、Collection 容器面） | `--xh-material-solid-border`（= border-default）描边 + `--xh-material-solid-bg`（= surface）+ `box-shadow: none`；内部分隔用 `--xh-material-solid-separator`（= border-subtle） |
| subtle | 淡底面（Tabs segmented 轨道、Kbd、`subtle` 档容器、Card subtle） | `--xh-bg-subtle` + `--xh-stroke-thin solid transparent` 占位边 + 无影 |
| soft | 次级操作（Button soft、Tag 等已登记消费者） | 柔和淡底，不加无意义阴影；不用于字段与内容面 |
| raised | Card 与可抬起 / 可拖起部件，逐部件登记 | solid 描边 + solid 底 + `--xh-elevation-raised`；描边必须在，影只是加成；只有可交互时允许 hover 抬升 |
| floating | 含网格或多列的锚定面板（NavigationMenu content、Date / Time / DateRange / TimeRange picker content、Cascader content） | solid 底 + `--xh-border-default` + `--xh-elevation-floating`，不透景；面内分隔取 `--xh-material-solid-separator` |
| frosted | 短列表 / 菜单 / tooltip 等锚定瞬态浮层 | `--xh-material-frosted-*` 四件套：实体 `--xh-bg-surface` 底 + 无背景滤镜 + `--xh-border-default` 描边 + md 档投影 |
| sheet | Dialog、Drawer、Command、Tour、Notification | `--xh-material-elevated-border` + `--xh-material-elevated-bg` + `--xh-material-elevated-shadow` 三件套，必有 1px 描边 |
| liquid | `data-material="liquid"` 下浮在内容之上的导航层：浮动钮、媒体控制、悬浮栏（§8.5） | `--xh-material-liquid-*`：取样 + 折射 + 按下层着色 + 墨色细线与 1px 边缘光 + floating 影；standard 档下这些部件取原材质 |

### 8.1 Frosted（浮层面）

- 名字沿用 frosted，取值是实体弹出层：`--xh-bg-surface` 不透明底、`--xh-border-default` 1px 描边、阴影三档的 md（`--xh-shadow-md`；深色取深色那一套的 md），不采样背后内容，没有顶部边界光。
- 只用于锚定瞬态浮层（短列表、菜单、气泡、提示框）；大段正文、表单、Card、Table、Notification、Dialog 主阅读面不使用 frosted。
- 必须有 1px 可见边界，不能只靠投影分层。
- 背景滤镜与顶光两条通道保留：主题要磨砂透景时，给 `--xh-material-frosted-bg` 半透明底、给 backdrop 一档 blur（不高于 16px，saturate 不高于 1.08）、给 highlight 不超过 1px 的内侧顶光；reduced transparency、forced colors 和 print 下这些通道一律退回实体面。
- 实现只有一份：材质家族配方 `family/material.css`。连接层在部件上投影 `data-xh-material="frosted"`，配方声明私有槽 `--xh-_material-*`（底、悬停 / 按下 / 键盘聚焦面、前景、描边、投影、背景滤镜、顶光）；锚定浮层的内容面由配方直接画四件套与顶光，皮肤只把使用者槽接到桥接槽 `--xh-frosted-*`；浮动钮（BackTop / FloatButton 的 outline 档、Carousel 控制钮、Log / MessageFeed 回到底部）的面归 Action Control，皮肤把 `--xh-action-*` 指向这组私有槽，悬停 / 按下换不透明淡底一档、二档，键盘聚焦铺 focus surface。1px 顶光画在背景最上一层，不用伪元素：滚动的内容面里伪元素会跟着内容滚走。

### 8.2 禁止 Glass

- 不允许 `glass` 材质、variant、令牌或配方。
- 不允许将非法的 `glass` 值自动映射为 frosted。
- 发现旧 glass 消费者时必须显式迁移，并按公开面变化提供 changeset。
- liquid（§8.5）是独立角色，不是 glass 的别名：不接受 `glass` 值，不复用 glass 的旧槽名，也不用于 glass 曾经覆盖的内容面与浮层。

### 8.3 边界三选一

边界只由描边承担，阴影与淡底不作为边界。任何根面 / 主面只能取下表之一：

| 形态 | variant | border | background | box-shadow |
| --- | --- | --- | --- | --- |
| 描边 | outline（缺省） | `--xh-stroke-thin solid --xh-border-default`；字段用 `--xh-border-control`（缺省档与 `--xh-border-default` 同色，高对比档才加深） | `--xh-bg-surface`；字段外壳与 SignaturePad 画布铺 `--xh-bg-field`，FileUpload 拖放区铺 `--xh-bg-subtle`，勾选方框与单选圈 `transparent`、露出宿主的面 | none（Card 加 `--xh-elevation-raised`） |
| 淡底 | subtle | `--xh-stroke-thin solid transparent` | `--xh-bg-subtle`（有 tone 时 `--xh-tone-subtle`） | none |
| 无壳 | ghost | 不写 | 不写 | 不写；只允许分隔线 |

- `--xh-border-subtle` / `--xh-border-strong` 不得出现在根面 `border` 简写里，只能出现在 `border-block-start / inline-start` 类分隔线与 `::after` 分隔伪元素中；唯一的状态例外是字段外壳的悬停描边（下一条）。
- 字段静息形态 = 描边：`--xh-bg-field`（缺省与承载面同色，即白底；主题要淡底字段只改这一支）+ `--xh-border-control` + `--xh-shape-control` + 无影；hover 底不变、描边升 `--xh-border-strong`；focus-within 底换 `--xh-bg-surface`（缺省档与静息同色）、描边换 `--xh-border-control-focus`，描边内侧再补一道 inset 线，合起来一个环宽（`--xh-ring-width`），就是画在盒内的焦点环，不另画 outline；校验失败的字段聚焦时聚焦态胜出；强制色档 inset 线被去掉，描边换 Highlight 并补一道同宽的 Highlight 环；invalid 用 `--xh-border-invalid` + 4% 失效色淡底，聚焦时让位给聚焦态；readOnly / disabled 填 `--xh-bg-subtle`。字段家族不消费 `--xh-elevation-raised`。
- 所有带边框的控件盒描边同一条规则：字段外壳（输入框壳、InputGroup 组壳、ColorPicker 控件、SignaturePad 画布）静息铺 `--xh-bg-field`，FileUpload 拖放区静息铺 `--xh-bg-subtle`（1px 虚线，悬停升 `--xh-border-strong` + 淡底一档，拖入换品牌描边、底仍是中性淡底一档），描边都取 `--xh-border-control`；Switch 轨道是实体面，静息不画描边，只读 / 失效才换有色的一圈；Checkbox / CheckboxGroup / Transfer / Table 的方框与 RadioGroup / QuestionFlow 的圆圈是 16px 的小盒，透明底、描边重一档取 `--xh-border-strong`，悬停升 `--xh-border-control-hover`。`--xh-border-control` 在缺省档与浮层面板、卡片的 `--xh-border-default` 同色，`prefers-contrast: more` 才换到 neutral 600 / 400（对承载面不低于 4.5:1，WCAG 1.4.11 的 3:1 随之满足）。`--xh-bg-canvas` 保留给自动填充遮罩、色块选中环等必须不透明的地方，不再是控件盒的底。
- 字段的 `subtle` / `ghost` 只限有壳容器内（InputGroup、Command 面板、Toolbar）使用，hover / focus 必须浮出 `--xh-border-control`。
- 字段里的 field-inset 钮（清空、可见性、增减、就地编辑）按盒当前铺的底取阶梯：白底（描边档静息与聚焦、任何档聚焦后）与透明（ghost 档静息）走白底阶梯 100 → 200；淡底（subtle 档没聚焦时，或主题把 `--xh-bg-field` 改回淡底）走淡底承载阶梯 `--xh-bg-subtle-hover` → `--xh-bg-subtle-active`。由 Field Chrome 配方经 `--xh-action-host-bg-*` 向内下发，组件皮肤不各写一套；配方按 subtle 档判淡底，主题把 `--xh-bg-field` 改回淡底时同时把字段盒上的 `--xh-action-host-bg-hover / -pressed` 改回淡底阶梯。
- 字段里的清空钮有值且指针在字段盒上、或焦点在盒内时才出现：可悬停设备上走 Action Control 的 `hover-focus` 显示策略（字段盒投影 `data-xh-action-owner`），触屏没有悬停、有值即常显；钮取圆形 `--xh-shape-circle`，静息字形取次级前景兑 50%，指到钮上换满色并走上一条的阶梯（vean 同）。下拉一类（Select、Combobox、Cascader、TreeSelect、日期与时间选择器）的展开箭头只在清空钮显出来时让位，同一位置换图标，指针离开字段盒箭头回来；焦点正在展开钮上时它不让位（收起有焦点的钮会把焦点丢到 body）。
- 字段里的已选标签（标签行家族的多选控件与 TagsInput）取 inset 圆角（§6.3 嵌套圆角）。白底盒里标签保持自己的淡底；只有盒铺着淡底时（subtle 档没聚焦，或主题把 `--xh-bg-field` 改回淡底）才把淡底标签换成白底 `--xh-bg-surface` + `--xh-border-default`、叉悬停 / 按下走白底阶梯 100 → 200，聚焦后回到标签自己的淡底；写了语气的、禁用盒里的不换。有标签时盒的起始内衬与标签间距都是 `--xh-space-1`，lg 档字段里标签字号钉 `--xh-text-caption-size`。标签面写在 tag.css 的字段宿主档，`--xh-tag-*` 覆盖槽照旧优先。
- 刻意例外（须登记）：面板内嵌搜索（Command、Cascader、TreeSelect、Transfer、SideNav 的搜索框）不画字段外壳，只画一道 `border-block-end` 下划线，五处同一种写法：通栏一行，块尺寸取所在尺寸档的 `--xh-control-h-*`、字号取 `--xh-control-font-*`；下划线是面内分隔，取所在面材质的分隔令牌（实体面与 floating 取 `--xh-material-solid-separator`，sheet 取 `--xh-material-elevated-separator`），不取字段边 `--xh-border-control`；连接层投影 `data-xh-field-input`，重置与占位前景走字段家族，自动填充铺的底取所在面板的面；聚焦不画环、下划线也不换色，插入符就是焦点指示（框没有外壳，全局那圈环只会压在通栏一行上），五份皮肤各在搜索框的 `:focus-visible` 上关环并登进焦点环门禁的 ringless；PromptInput 允许 `--xh-shape-surface`，但静息描边仍为 `--xh-border-control`、不用 soft；SignaturePad 画布是画布型字段，按 `aspect-ratio` 撑高、吃不下字段家族配方钉死的控件行高，允许不投影 `data-xh-field-chrome` 而自绘外壳，但值必须与字段规则一致（静息 `--xh-bg-field` 底 + `--xh-border-control` + `--xh-shape-control` + 无影，悬停描边升 `--xh-border-strong`，落笔与字段聚焦同一副面：`--xh-bg-surface` + `--xh-border-control-focus`，校验失败铺 `--xh-bg-field-invalid`（失效色兑 4%），disabled / readOnly 按 §7.2 第 9 条；强制色档落笔与失效的描边换 Highlight）。
- Form 内外字段同形；InputGroup 组壳画 outline 描边并铺字段淡底，子字段压平为透明；悬停、只读与禁用面只认组里带字段外壳的那一段，单独禁用一颗按钮不影响整组；组里的实心按钮（未禁用）压在组壳描边之上、面铺到组的外沿，静息与悬停一致——半透明的中性描边压在有颜色的面上会多出一圈暗边；前后缀块铺 `--xh-bg-subtle`、取正文色（组里的字段禁用时随禁用面取 `--xh-fg-disabled`）、两侧内距对称，与相邻段之间一道满高的 `--xh-border-default`（只画朝里那一侧，两块前后缀相邻时只由后一块画）。
- 贴边通栏（Alert `banner`）只留朝内容那一侧的语气淡边（block-end）：贴边的三条边是页面或容器自己的边，不画。底色与页内提示相同。

### 8.4 浮层材质判据

- 内容为短列表、菜单、tooltip、气泡 → frosted 四件套（实体弹出层）。
- Tooltip 两个主题都不反白，与 Popover 同一副浮层面：走 compact 档 frosted（`--xh-material-frosted-compact-*` 的 backdrop / shadow / alpha + 光学层，缺省都是实体），底 `--xh-material-frosted-bg`、字 `--xh-material-frosted-fg`、边 `--xh-material-frosted-border`，箭头同底同边；与普通浮层靠一行字的尺寸与 control 圆角区分，不靠反色。写了 `tone` 才换语气实底 + 语气 on 色，边取 on 色 20% 拼色（彩色面上中性描边看不见），这时是彩色面，连接层才打 `data-xh-ink-surface`。正文 `--xh-text-body-size` 14px、control 圆角，内距纵 8 横 12，sm 只收纵向到 4，lg 纵 12 横 16，三档不换字号。
- 刻意例外（须登记）：图表提示框（含 Heatmap 的详情条）走标准 frosted 四件套 + overlay 形状：内容是多行系列读数，不取 Tooltip 的 compact 档与 control 圆角，也不接语气实底——提示框里有系列色标，色槽色按图表所在表面校准，换成彩色实底会让色标失去校准；跟随指针时不做位置过渡；出现淡入、隐去淡出，隐去时 Headless 留着上一回露面的内容与落点，淡出途中不先变空、不跳回绘图区原点；`aria-hidden`，朗读由数据标记承担（§13）。
- 内容含网格或多列（日历、时间列、导航大面板）→ floating（solid + border-default + elevation-floating）。
- 模态遮罩取 `--xh-bg-overlay`：浅色 neutral-900 兑 40%（naive 同档，背后仍认得出是哪一页），深色纯黑 60%（深底上 40% 压不出层次）；磨砂只在作者写 `variant="blur"` 时加。
- 模态与强反馈面 → sheet 三件套；任何浮层不得只靠 box-shadow 分层，content / item 部件必须有非透明 border 或 material-*-border。
- 瞬态浮层与模态不使用 liquid。

完整细则见《交互触感与浮层材质规范》。

### 8.5 Liquid

liquid 是导航层材质：浮在内容之上、内容会从它下面滚过、自身内容很短的控制面。它只在应用级轴 `data-material="liquid"` 下出现（视觉环境控制器的 `material` 轴，缺省 `standard`，由 Portal 视觉桥投影，最近的祖先生效）；standard 档下同一部件取原材质。

| 允许 | 部件 |
| --- | --- |
| 浮动钮 | FloatButton trigger 与列表项、BackTop、MessageFeed / Log 回底按钮 |
| 媒体控制 | Carousel 翻页钮与指示器、ImageViewer 工具条 / 翻页钮 / 关闭钮 / 计数 |
| 悬浮栏 | Layout 顶栏、底栏（sticky 或 fixed 时）、Toolbar 悬浮档 |

- 不允许：瞬态浮层、模态、Notification、Card、Table、表单、正文容器；liquid 内再嵌 liquid。栏内的 RadioGroup segmented 形态、Tabs 继承栏的材质，自身不叠材质。允许的部件逐个登记在门禁 `check-material-scope`，连接层投影 `data-xh-liquid`（Layout 顶栏只在吸顶时投影）。
- 液态档下的形态：Carousel 分页条托在一条液态胶囊上；ImageViewer 的工具条与计数取 pill、叉取 circle，前景随墨色域在黑白之间切换，不再钉在浅字上；Layout 吸顶顶栏贴边铺满、不取圆角，边界由下沿墨色细线承担。
- 结构五层，自下而上：
  1. 取样：`--xh-material-liquid-backdrop`（blur sm 8px + saturate 140%）。
  2. 折射：只在距边缘 `--xh-material-liquid-bezel`（18px）以内，按边缘法线向内位移。
  3. 着色：色调浅 / 深 × 不透明度；材质自身是一个墨色域（§7.7）。
  4. 边界：墨色 12% 细线承担可见边界，外加 1px 边缘光环；面内无高光、无反射线。
  5. 投影：`--xh-elevation-floating`。
- 可读下限：浅色调不透明度 ≥ 0.48、深色调 ≥ 0.61，标签文字在任何下层上 ≥ 4.5:1。下层均匀且色调已知时可降到通透档（浅 0.24 / 深 0.34）；下层杂乱、有文字、未知，以及首次判定完成前，一律取可读下限。
- 色调按下层决定，不按主题：作者在图片、视频、画布区域声明 `data-xh-backdrop="light | dark"`（杂乱时加 `data-xh-backdrop-busy`），其余读 DOM 计算色；相对亮度 0.179 ± 0.04 滞回。不读像素、不申请设备方向权限。图片、视频、画布、内嵌 SVG 没有声明时按未知；模态把背景设为 inert、命中栈里读不到时同样只按主题猜色调，不换通透档。库自己知道的下层由连接层声明（ImageViewer 的定位层替被 inert 的深色遮罩声明 `dark`，透明遮罩不声明）。
- 重读时机：滚动、窗口缩放、进入视口，以及下层原地变样——媒体加载完、过渡与动画播完、状态机驱动的平移落定（`data-animating` 撤掉）。
- 光源：细指针下 1px 边缘光沿周长的亮度随指针方向转动；粗指针与无指针固定左上（RTL 右上）。
- 折射只在 Chromium 内核启用，按内核品牌门控（其余引擎能解析 SVG 背景滤镜却不渲染，不能用 `CSS.supports` 判断）；其余引擎为模糊 + 饱和。尺寸超过 640 × 120 或同一视口超过 3 个时只取样不折射。
- 选中不用品牌色字：品牌字压在彩色下层上会失去对比。选中只用指示块 + 字重。
- 形状：不贴边的一维栏取 pill，浮动钮与媒体控制钮取 circle，贴边铺满的栏不取圆角。
- 环境：reduced transparency 下不透明度 1、无背景滤镜与折射，细线与边缘光保留；contrast more 下不透明度 1、细线 3:1、无光环；forced colors 下 `Canvas` / `CanvasText` + 系统边框；print 随导航层隐藏；reduced motion 下色调切换保留 `micro`（150ms）淡变、光源固定。
- 投影了 `data-xh-material` 的部件，液态档的取值由材质家族配方在同一组私有槽上换出（皮肤不另写液态块）；其余液态部件（Carousel 分页条、ImageViewer 控制层、Layout 顶栏）直接读液态层的 `--xh-_liquid-*`。
- 下层判定、折射与光源由 core 的液态面（`@xihan-ui/core/visual-environment` 的 `trackLiquidSurface`）承担，同一文档的部件共用一套监听；组件的状态机在启动时把投影了 `data-xh-liquid` 的部件挂进去，作者只需写 `data-material`，不再额外安装或调用。这些行为不改变结构、语义与状态表达；服务端与挂载前输出静态形态（色调随主题、不透明度取可读下限）。
- 按下形变：按住液态面时面朝手指鼓出、沿指向拉长、另一个方向压扁（不低于 `--xh-motion-scale-squash`）；拖离时越拉越长，按越界跟手的衰减趋近上限（沿指向伸长 35%）。松手由 `spring-toggle` 带回原形。形变写成 `--xh-_liquid-deform`，只挂在可交互的面上，定位壳上不挂 transform（会抢走 fixed 的包含块）；减弱动效下不形变。

## 9. 动效

动效只做四件事：确认操作、交代去向、提示进行中与变化，以及在极少数情况下引导注意。全库动效归为以下角色；组件只选择角色，不自定时长、缓动与幅度。

| 角色 | 用途 | 可动属性 | 时长 / 缓动 | 减弱动效 |
| --- | --- | --- | --- | --- |
| 按压 | 确认按下（§9.1–§9.3） | `scale` + 换面 | `press` / `press`，`release` / `release` | 只换面 |
| 状态 | hover、选中、焦点、校验的换色；liquid 档的交互光（§9.12） | 颜色、描边色、阴影、`opacity`；交互光只动描边上的渐变位置；焦点环即时 | `micro` / `enter`；交互光 `glint` / `enter` | 保留淡变；交互光不播 |
| 切换 | 开关滑块、单选圆点、勾选标记（§9.13） | `translate`、`scale`；勾选标记另可动 `clip-path`（描线）与 `mask-size`（全选 / 半选换形） | `nudge` / `continuous`（勾选标记的缓动取 `enter`）；短边 ≤ 32px 部件的缩放可用 `settle`；liquid 档的滑块用弹簧 `spring-toggle` | 瞬时 |
| 指示 | 选中指示器在项之间移动（§9.8） | `translate`；尺寸为登记例外 | `move` / `continuous`；liquid 档用双沿弹簧 `spring-lead` / `spring-trail` | 瞬时 |
| 披露 | 内容展开收起（§9.4） | `grid-template-rows`、内缩、`opacity`；指示器 `rotate` | `expand` / `disclosure`；`collapse` / `disclosure` | 瞬时 |
| 出现 | 挂载与卸载（§9.5） | `opacity`、小幅 `translate` / `scale` | `enter` / `enter` 或 `enter-strong`；`exit` / `exit` | 淡变 |
| 列表 | 加入、移除、重排、错开（§9.6） | 同出现；重排用 `translate` | 同出现；重排 `move` / `continuous` | 淡变，无错开 |
| 导航 | 整幅位移：抽屉、覆盖式侧栏、走马灯翻页、平滑滚动 | `translate`、滚动位置 | 进 `slide` / `slide`；出 `exit` / `exit` | 抽屉类淡变，其余瞬时 |
| 数值 | 进度、计数、倒计时（§9.7） | `translate`、`clip-path`、文本 | `move` / `continuous` | 瞬时；倒计时分段 |
| 手势 | 拖拽跟手、松手归位、快甩、越界回弹 | `translate`、`scale`（`scale-drag`） | 跟手无过渡；松手用弹簧并交接松手速度（§9.11）：归位与快甩 `smooth`、越界回弹 `stiff` | 瞬时归位 |
| 循环 | 转圈、微光、脉冲、光标、不定进度、呼吸（§9.12） | `rotate`、`background-position`、`opacity`、`translate`；呼吸只动 `opacity`、`scale` | 循环时长 / `loop`；呼吸 `loop-breathe` / `breathe` | 停止并显示静态替代 |
| 注意 | 抖动、脉冲强调 | — | 只在 `@xihan-ui/animations` 中使用：`attention`，摆幅以 `--xh-motion-distance-md` 为准 | 不播放 |
| 数据 | 图表入场、更新、退出（§9.10） | 几何参数、`scale`、`stroke-dashoffset`、`opacity` | 入场 `reveal` / `enter`，描线 `reveal` / `continuous`；更新与删除 `morph` / `continuous`；淡入 `enter` | 几何瞬时，淡变保留 |
| 氛围 | 动态背景、跑马灯 | 着色器时间轴、`translate` | 由速度决定 | 冻结或停止 |

表中时长省略前缀 `--xh-motion-duration-`，缓动省略前缀 `--xh-motion-ease-`；弹簧名是 `@xihan-ui/motion` 的预设，由令牌生成。

- 时长只有两档基调：换色 150ms（`micro`、`press`、`exit` 都引 `--xh-duration-fast`），几何 200ms（`nudge`、`move`、`enter`、`release`、`expand`、`collapse` 都引 `--xh-duration-normal`）；`slide`（320ms）与循环、数据、氛围、注意类另计。同值的几支仍按角色分开写，主题可以只调其中一支。

- 带位移、缩放、旋转或尺寸变化的动画不得使用 `micro`、`enter`、`exit` 三支时长：这三支在减弱动效下保留为淡变（§14.4）。
- 屏内换位与尺寸变化（占位式侧栏折叠、分栏折叠、标签带滚动、指示器滑移）归指示 / 列表的 `move`，不归导航；导航只管整幅位移。
- 走马灯的淡变换页（Carousel `effect="fade"`）仍归导航：各张叠放在同一格，新一张压在上面淡入、旧一张同一段淡出、淡完才藏起，取 `slide` / `slide`，与平移换页同一档；减弱动效下与平移一样直接换，不按状态换色保留 `micro` 淡变——两张叠着淡过去读起来是重影。淡变一页只放一张，一页多张时两页共有的那几张得在途中换格。
- 时间列（TimePicker、TimeRangePicker 与 DatePicker / DateRangePicker 的时间列）打开时每一列都把选中的那一格停到列顶，几列的选中落在同一行；这一下是首帧内容，直接到位。之后选中值变了，只有换了格的那一列平滑滚过去（导航角色的平滑滚动，减弱动效下直接到位），没换的列留在用户自己滚到的位置。
- 焦点环（`outline` 与实心面的间隔线 `box-shadow`）即时出现、即时撤下，不进过渡：键盘用户要焦点当场落位；部件的 `box-shadow` 另有过渡（投影抬升、描边换色）时，聚焦态把它的过渡归零，间隔线不跟着投影慢慢长出来。字段的描边与底色换色照常 `micro` 淡变。
- `move` 与 `nudge` 的分界：跨位置的换位与尺寸变化（指示器滑移、进度增长、堆叠重排、视口长高）取 `move`（200ms）；原地的小幅几何变化（开关滑块、勾选标记、展开箭头）与跟手的拖拽让位、查看器缩放平移取 `nudge`（缺省与 `move` 同为 200ms）。
- 例外：进出场（出现、列表加入与移除、整幅滑出）用 `enter` / `exit` 与对应曲线，关键帧与过渡同一条，前提是其中的位移与缩放只取 `--xh-motion-distance-*`、`--xh-motion-scale-*`、`--xh-motion-travel`：减弱动效下归零，剩下的只有淡变。整幅滑入仍走 `slide`。

### 9.1 离散动作控件

按压缩放只给「定尺的独立动作控件」：inline-size 由 Action Control profile（text / icon / field-inset / floating）决定的按钮、把手、方框、轨道、星、色块、表格排序钮与展开钮（列头里的排序钮不包列名，是列名之后一颗独立的 icon 档 ghost 钮）。日历格的命中区铺满整格、挂在格子上（钮不当定位盒），按下只换面不缩放（`--xh-action-scale-pressed: none`）：缩放会让钮成为包含块，命中区当场缩回钮里。它们必须投影 `data-xh-action-control` 并使用同一配方，同时换底：

| 阶段 | 时长 | 结果 | 缓动 |
| --- | ---: | --- | --- |
| 按下 | `--xh-motion-duration-press`（150ms） | 背景进入 active；scale 1 → `--xh-motion-scale-press`（缺省 1，只换面） | `--xh-motion-ease-press` |
| 释放 | `--xh-motion-duration-release`（200ms） | 背景、描边、字色按 `--xh-motion-duration-micro` 回到 hover/rest；scale 回到 1 | `--xh-motion-ease-release`（换面 `--xh-motion-ease-enter`） |

- transform origin 固定为 center。
- 共边相接的分段（ButtonGroup 段、ToggleGroup item、Toolbar group 里的 item）按下只换面不缩放：分段零间距相接，缩放任一段都会撕开两侧接缝；皮肤在该部件上写 `--xh-action-scale-pressed: none`，换底照常。散落的独立条目仍缩放。
- 指针 `:active`、键盘 Press 和 Headless `data-pressed` 必须一致。
- 不采用点击波纹。
- 不允许组件自行设置 0.94、0.96、0.98 等缩放。
- 登记例外：Rating 的星。悬停与键盘聚焦把星放大到 `--xh-motion-scale-emphasis`（1.2）强调落点，按下保持放大、只换到 200 档面，不取 `--xh-motion-scale-press`；悬停放大只写在 `@media (hover: hover)` 里，触屏点过之后残留的 `:hover` 不把星停在放大态；减弱动效下 emphasis 归 1，只留换色。
- 业务事件不能等待动画结束；按下首帧必须先于异步 loading 状态可见。

### 9.2 行级与 disclosure trigger

主体规则含 `inline-size: 100%`、`flex: 1`、含文本的 grid / flex 或高度随内容多行的部件——Menu Item、Listbox Item、Tree Node、Table Row、SideNav link、Accordion / Collapsible / Reasoning / ToolCall trigger、CodeView fold-trigger、DiffView gap-trigger、Tabs trigger、RadioGroup segmented 形态的段、NavigationMenu / Menubar trigger、Anchor / Breadcrumb link、load-more trigger：

- 按下 `press`（150ms）切到 active 面；松开与悬停进入一样按 micro 回到 hover / rest。换面的过渡分不出「悬停进入」与「按压释放」两种来路，所以换面只取一个时长，释放时长只给缩放。
- 只换面：active 背景，不缩放整个条目。
- 集合行投影 `data-xh-collection-item`（Tabs line trigger、Anchor / Breadcrumb link、NavigationMenu / Menubar trigger 投影 `nav` 语境）；铺满一行的独立动作条目（load-more trigger、审批项）登记 Action Control `row` profile，disclosure trigger 登记 `disclosure-trigger` profile。两档 `press: surface`、`fill: true`：宽度由容器给、高度随内容、按下 `scale: none` 只换面；不允许零反馈。
- Space / Enter 与粗指针触屏由 Headless / pointer 会话投影 `data-pressed`，皮肤 `:is(:active, [data-pressed])`。
- 带内嵌标记的行级宿主（CheckboxGroup item / select-all trigger 的方框、RadioGroup item 的圆圈、Steps trigger 的序号圆点）：激活落在宿主上，宿主投影 `row` profile、`ghost` 形态并在自己身上用 `--xh-action-bg-hover / -pressed` 钉住画布阶梯（100 → 200），同时以 `--xh-action-host-bg-hover / -pressed` 向内声明自己是标记的承载面（200 → 300）；aria-hidden 的方框 / 圆圈 / 圆点不投影配方，只在宿主的 `:hover` / `:is(:active, [data-pressed])` 下换面，走同一时间线（按下 `--xh-motion-duration-press`、释放 micro），不缩放。桥接槽只写不读：host 槽的值由皮肤的私有槽（`--xh-_<c>-host-bg-*`）供给，标记读同一支私有槽即与宿主的 host 槽同源。取值与投影了配方的同类控件逐档一致（CheckboxGroup 方框 = 独立 Checkbox：悬停 `--xh-border-control-hover`、按下承载面阶梯上一档、勾中语气 active、禁用 `--xh-border-default` + `--xh-bg-subtle`；RadioGroup 圆圈同一条阶梯，选中圈描边不换、按下换的是圆点（语气 active）、禁用圆点 `--xh-fg-disabled`；Steps 圆点是格状当前标记，当前步按下 `--xh-bg-brand-active`）。

### 9.3 状态叠加

| 状态 | 强制规则 |
| --- | --- |
| hover + pressed | pressed 优先，使用 active 面（缩放取 `--xh-motion-scale-press`） |
| focus-visible + pressed | 保留焦点环，按压只改变内部表面 |
| selected + pressed | 保留 selected 身份，在其上派生 active 面 |
| danger + pressed | 保持 danger 语气 |
| pending | 首次反馈后锁定重复操作，不持续缩放 |
| disabled | 无 hover、pressed、scale 和业务事件 |
| reduced motion | 取消 scale/translate；换面保留（颜色淡变不属于运动，§14.4） |

### 9.4 Disclosure

- Surface 级 disclosure（Accordion、Collapsible、Reasoning、ToolCall）内容统一行高 `minmax(0, 0fr) → minmax(0, 1fr)`，内缩与 `opacity` 同帧动；展开 `--xh-motion-duration-expand`、收起 `--xh-motion-duration-collapse`，两支等长、同一条 `--xh-motion-ease-disclosure`（缓起缓停：下方内容的起终点都在可视区内，开头不猛冲、收尾不硬停）；等长同曲线才能让单开切换时一收一展的总高度一路单调，长度或曲线不一样，下方内容会先过冲再弹回。两支时长在减弱动效下瞬时完成。
- 行轨道的下限必须写 0：裸 `0fr` 的下限是 `auto`，正文是文本节点时匿名网格项写不了 `min-height`，轨道被内容高度撑住，整段动画只剩内缩在动。
- 内容区的 `hidden` 与内联 `display: none` 都跟退场闸门走，退场播完才落。宿主的 `[hidden]{display:none!important}`（Tailwind preflight）压得过皮肤，`hidden` 跟着开合走退场就一帧都播不出来。退场窗口内靠 `inert` 挡住焦点。
- 展开与收起不换字重、不铺底、不画占高度的线：字重一换标题宽度就跳，底与线会跟着 `data-state` 一下子出现；层次只靠字色（标题 `fg-default`、正文 `fg-muted`）。
- Accordion 与 Collapsible 的指示器缺省排在标题之前，收起时朝行尾（`rotate: -90deg`，rtl 下 `90deg`）、展开回正朝下；作者把它写在标题之后即落到行尾。
- 密集 disclosure（Tree、TreeSelect、JsonViewer、SideNav 内联子层）子层里排着多行、套不上单行网格，由 `trackDisclosureMotion` 按实测高度补间：展开时块尺寸从 0 补到实测高度、同帧淡入，收起时在原处放一个替身从原高度缩到 0、同帧淡出，播完即移除；父级的行距随高度一起让出，展开第一帧与收起最后一帧都不跳。时长与曲线和 Surface 级展开同档（`expand` / `collapse`、`disclosure`），指示器随子层同时长、同曲线转向；收起中途再展开从替身此刻的高度接着长。搜索换枝、侧栏折叠换装与一次翻动超过三枝的批量展开当场落定；虚拟滚动的行会被回收复用，不补。替身不可交互、不进条目查询与键盘导航。
- Table 详情行与上面几种同一套补间：详情行随它的数据行一起来去（收起父行）时交给行的进退场，不另补。
- FloatingPanel 收拢与还原时内容面的高度从旧的一档补到新的一档：收拢时正文当场藏起，原处的替身随内容面一路收短、同帧淡出；还原时正文当场露出，随内容面展开。
- Avatar 与 Image 换图时，新图载入期间旧图的替身原样盖在原处，新图载好（或失败）那一刻替身淡出、播完即移除，与新图的淡入交叉，中间不露一拍底色或回退内容。
- ToolCall 进入待审批时审批面按实测高度展开，批过（或拒绝）之后由替身缩回去、同帧淡出，下面的结果区随之挪过去；阶段状态 chip 换档时底色与字色淡变。Approval 判过之后待决圆点停下呼吸、原地淡出，播完才藏起，与结果那一格的露面交接。
- Alert 关掉之后再显示时按实测高度展开（`expandIn`：块尺寸、内缩、边框与透明度从 0 补到原样，父级的行距随之让出），与退场的「先淡出、再收占位」对称；挂载时就显示着的直接呈现。Skeleton 加载完之后再开始加载时淡入，挂载时就在加载的直接呈现。
- Truncate 铺开与收回由 `tweenBlockSize` 补块尺寸：状态改之前量下此刻的高度，宿主提交之后从它补到新排法的高度；收回时补间里仍按铺开的排法摆着，盒子收到夹紧的高度那一刻才换回行数夹紧与省略号，多出来的行随盒子收进去，不先被一刀裁掉。
- 指示器与内容同档：内容有动画时随内容用 `expand` / `collapse` 与同一条 `disclosure` 曲线；内容瞬时（CodeView 折叠的行、NavigationMenu 面板里的子级）时用 `--xh-motion-duration-nudge`，曲线仍是 `disclosure`，两个方向同一档。
- 触发器上的标记随浮层开合转向不属于披露：Select、Combobox、Cascader、TreeSelect 的下拉箭头，NavigationMenu 入口的面板标记，FloatButton 的「+」转成「×」。浮层是另一张面，进出场自有一档（§9.5）；标记只在原地交代开合，按原地形变取 `nudge` / `enter-strong`，打开与收起同一档，减弱动效下即刻到位。
- 初始即展开的内容直接呈现，不播展开动画（§9.6 首帧规则）。
- 中途反向从此刻接着走：展开到一半点收起（或反过来），新一段按自己的曲线从当前开合程度继续，不先跳到全开再收、也不先塌成 0 再展。关键帧不能打断，由 Headless 在翻转那一刻（绘制之前）把新一段拨到对应的时间点。
- 关键帧集中在 `family/motion.css`，皮肤只引用。

### 9.5 浮层进出场

按锚定关系与面的类型分组：

| 关系 | 关键帧 | 组件 |
| --- | --- | --- |
| 弹层（锚定与无锚定同一套） | `xh-overlay-pop-in` / `xh-pop-out`：淡入 + 从 `--xh-motion-scale-enter` 放大 + 从锚点一侧移 `--xh-motion-distance-sm`；无锚定时不写方向，位移为 0 | 锚定列表与菜单：Menu、Select、Combobox、Cascader、ContextMenu、Menubar、Mention、TreeSelect、Date / Time picker、ColorPicker、SideNav 弹出分支、Pagination 省略页码面板、Tooltip（入场 `--xh-motion-duration-enter`）；锚定面板：Popover、HoverCard、Popconfirm、Tour、Command；无锚定：NavigationMenu、FloatingPanel、FloatButton 列表、BackTop、Log / MessageFeed 回底按钮 |
| 面板（sheet） | `xh-sheet-in / out`（位移 md + scale-enter） | Dialog、逐条排开的轻提示 |
| 整幅滑入（slide） | `xh-slide-in / out`（位移 `--xh-motion-travel`） | Drawer、Layout 抽屉式侧栏：入场 `--xh-motion-duration-slide` + `--xh-motion-ease-slide`，退场 `--xh-motion-duration-exit` + `--xh-motion-ease-exit` |

遮罩与全屏面 `xh-fade-in / out`。皮肤内不得重定义共享关键帧。

带退场的部件，`hidden` 与内联 `display: none` 都跟退场闸门走，退场播完才落：connect 给的 `hidden` 跟着开合走，由适配器按闸门覆盖。宿主的 `[hidden]{display:none!important}`（Tailwind preflight、VitePress 默认主题都有这条）压得过皮肤声明的 `display`，`hidden` 跟着开合走退场就一帧都播不出来。退场窗口内靠 `inert` 或 Layer 状态挡住交互。部件的收起态由公共层 `hidden.css` 统一给：`[data-scope][data-part][hidden]` 不显示，排在全部皮肤之后、特异度 (0,5,0)，皮肤里给部件写的 `display` 不得高过这一档（`check-hidden-override` 守着），也不再逐个补 `[hidden]{display:none}`；带着 `hidden` 仍要显示的部件（字段与字段集的错误文案）由连接层投影 `data-xh-hidden-visible` 退出。

弹层只有一套进出场，锚定关系只决定有没有位移：面板贴着一个锚点就从锚点一侧短移，不贴锚点就原地淡入放大。原点同样只有一套：锚定弹层一律从贴着锚点的那条边放大——主轴按落定的那一侧取（落在下方原点在上缘，依此类推），交叉轴按 placement 的对齐取（start / end 对齐时从那一端涨开，上下两侧的 start / end 随书写方向，居中对齐留在中线）；落位到原点的映射只写在定位层公共层 `css/overlay-origin.css` 里，皮肤不各写。Tour 只认锚定步（居中步原地放大）、Command 没有锚点，原点留在各自皮肤里。SideNav 折叠态的弹出分支贴着分支行，Pagination 摊开的页码面板贴着省略位，两者都按锚定取位移；Pagination 的页大小选择是 Select，归 Select。浮层不再引 `xh-overlay-slide-*` 与 `xh-pop-in`；`xh-pop-in` 只留给页内浮现的小件与标签行的列表加入（§9.6）。

- Notification 从视口边缘推入属出现，不属整幅滑入：卡片小、距离短，时长取 `enter` / `exit`；`slide` 时长只给以视口尺度移动的面（抽屉、覆盖式侧栏、走马灯翻页）。
  - 逐条排开的卡片预设从所贴的那条边整张推进来、边推边淡入（`xh-slide-in` + `xh-slide-fade-in`，位移取卡片自身的整宽或整高 `--xh-motion-travel`）：贴行尾 / 行首的从行尾 / 行首进，居中的顶、底两个位从顶边、底边进，中线那一行只上浮 `--xh-motion-distance-lg`。退场只淡出（`xh-fade-out`）、不往回推，空位由列表换位以 `move` 收拢。逐条排开的轻提示走 `xh-sheet-in / out`。
  - 叠摞（轻提示预设的缺省）的进出场位移取 `--xh-motion-distance-lg`、不取整卡高（一句话整张推进来又快又远，读起来是一下猛冲），另带层深位移与收拢比例，关键帧由 Notification 皮肤自己定义。一条开始退场，其余几条当场补上它让出的层、与它的退场同时走；退场的那条保留原来的层级压在上面。最前那条沿叠放方向退一小段，后层的条目原地淡出，不从前面那张底下穿过去。
  - 还在台上就被移出队列的条目（超出上限被挤掉、`dismiss` / `dismissAll` 直接删）没有自己的退场，由列表动效的离场替身在原处播完再撤；队列照旧立即移出。每个位置最新的那一条不参与上限挤出。
- 日历翻月、年月视图切换不做方向动画：日期格是查阅对象，横移途中读格会读错；方向由标题里的年月文字交代。新的一页网格原地淡入（`enter`），区间并排的两面一起淡入。

- 首帧：挂载时已经打开的浮层（`defaultOpen`，或受控 `open` / `value` 的初值即打开）属于首帧内容，content 与带进场的遮罩、定位层、聚光框、展开组投影 `data-instant` 直接呈现；机器在进入收起态（按展开项开合的族：展开项第一次变化）时撤掉标记，之后每一次打开照常进场，第一次收起照常播退场。Mention、Pagination 弹层与 SideNav 弹出分支只由用户操作打开，没有挂载即开的那一次。
- 换张：Menubar 在同一条里的两张之间换，两侧都投影 `data-instant`、瞬时换张，与操作系统的菜单栏一致（交叉的进退场读起来是闪烁）；NavigationMenu 换张时旧的一张投影 `data-instant` 当场撤下、新的一张投影 `data-switching` 原地淡入。两者都只有首开进场、末收退场。NavigationMenu 用共享外壳（viewport）时外壳承担弹出与收回，外壳里的面板回到静态流、只随外壳淡入淡出，时长与外壳同档；换张时外壳留在原处，宿主提交之前量下它的尺寸、提交之后补到新的一张（`tweenBoxSize`，`move` / `continuous`）。
- Slider 按下时点到轨道上的那一跳、键盘与程序改值，拇指与区间的位置与长度从旧值补到新值（`move` / `continuous`）；按住之后一挪动就跟手（`data-following`），不带过渡，否则区间会一直追在指针后面。
- GraphChart 按 `+` / `-` / `0` 缩放与回到原样时视图从此刻补到目标（`move` / `continuous`）：缩放走几何插值、平移按缩放线性走，绕绘图区中心缩放时中心那一点全程不动；滚轮与拖动跟手，当场落定。
- 滑动指示器（Anchor、NavigationMenu）没有可指的项时（锚点滚出全部区块、导航菜单收起面板）先在原处淡出、播完才藏起；之前落过位、又有了可指的项时原地淡入，首次落位直接呈现。
- Tour 展开着换步时，气泡里的标题与说明原地淡入，随气泡一起滑到新位置。
- MarkdownStream 的流式光标挂在外壳上（外壳的 `::after`），整段流式期间是同一个：出字后贴在正文最后一个字后面，块定稿、换到下一块时跟着走、不重播进场；流结束时在最后一个字后面原地淡出（`exit`），播完才藏起。
- 进场必有退场：凡有进场关键帧的部件必须有对应退场；退场一律经 Presence 等待动画结束再卸载，不用固定计时器。
- 分层：遮罩与面板同时开始、同时退场，在最长的那个结束后卸载；面板内列表的错开从面板进场开始计时。
- 打断：退场中途重新打开时取消退场，从当前透明度继续进场，不先跳回不可见。
- 焦点与事件：进场开始即移入焦点，退场开始即归还；退场中的节点不可命中、不接收键盘；业务回调不等待动画。

### 9.6 列表

- 加入用 `xh-item-in`（竖向上浮），移除用 `xh-fade-out`，都经 Presence。行内横排的胶囊集合（TagsInput、TagGroup、Select 标签行）加入用 `xh-pop-in`：竖向上浮与它们的来源方向不符，还会探出字段外壳的底边。重排用 FLIP：读取旧位置、写入新布局、以 `translate` 反向补偿后过渡到 0，`--xh-motion-duration-move` + `--xh-motion-ease-continuous`。
- 条目由作者渲染、删掉即卸载的集合，离场由列表动效在原位置放一个退场态的替身：绝对定位在原排布位、`inert`、摘掉 id 与表单名，播完即移除。作者的列表写法不为退场改变。
- 一批增删分成先全部量、再全部改两步，不逐条「写完就读」：每读一次浏览器就重算一遍整页样式，几百条的列表会卡住页面。列表自己滚动时，从旧位置到新位置一路都在可视范围之外的条目不播换位、不放替身，直接落定。
- 错开步长 `--xh-motion-stagger-step`，只对同一批到达的条目按到达顺序计数，最多 5 步；不按 DOM 位置（`nth-child`）计数。
- 首帧规则：初始渲染时已存在的内容（默认展开的披露、默认打开的浮层、历史消息、初始列表）直接呈现，只有用户操作或新数据导致的出现才播进场。headless 以共享状态属性 `data-instant` 标记这类内容，皮肤的进场写在 `:not([data-instant])` 下。
- 启用列表增删动效的集合：TagsInput、FieldArray、GridList、FilterBuilder，以及已有的 Notification、MessageFeed、Command、Cascader 等；树形表格只在展开、收起子行的那一批播，排序、换页与刷新换来的整批行直接呈现；Transfer 只在搬运那一批播：搬过去的在目标一侧进场，原来那一侧由替身淡出；Tabs 增删标签时新加的原地放大淡入、关掉的由替身收小淡出（标签带位移占着 translate，进退场只动 scale 与 opacity）；Breadcrumb 换路径时新到的层级与分隔符淡入、走掉的由替身淡出、留下来的滑到新位置。InfiniteScroll（批量追加作者节点）不启用；DiffView 点开折叠格、CodeView 点开折叠块露出来的行播入场，收起折回的是一整段上下文，与一次翻一大片的批量展开同一条规则，当场落定。
- 检索过滤不算到达：Command 这类随输入即时换一批结果的集合，筛掉又露出来的条目直接呈现，不重播进场与错开（逐键重播会让列表一直在动、读不稳）；只有新插进列表的条目（宿主追加、异步取回的一批）才上浮错开。
- 占位到内容的交叉只动占位：Skeleton 刚加载完时让出版面（原地抬出文档流、钉住原来的尺寸），盖在补上来的真实内容之上以 `exit` 淡出，播完才收起；挂载时就已加载完的直接收起，不播这一段。与 Image / Avatar 的占位层淡出同一个做法，内容在底下直接落位。
- 换位的条目 translate 另有用途、过渡清单又归家族配方时（Tabs 的标签：标签带整体位移占着 translate），换位改走 transform 上的一段 Web 动画（core `glideBy`），时长与曲线同样读 `move` / `continuous`；Tabs 拖动放下、键盘挪位之后挪了位置的标签与分隔线这样滑到新位置，选中标签跟着挪时指示条同一段一起滑。Sortable 放下或取消之后，撤掉拖动位移的那几项按撤之前的屏幕位置同样滑回（`glideFrom`），指针拖动放下的那一项仍由弹簧带着松手速度收进。

### 9.7 数值

- 进度类填充（Progress、LoadingBar、FileUpload 进度）不动 `inline-size`：填充铺满轨道、按比例 `translate`，由轨道裁掉，只走合成；前端圆角保留，行首由轨道圆角裁出。倒计时条自己就是填充、父级不裁，以 `clip-path: inset(…)` 裁切收起；Carousel 自动播放的分页进度同样自己带圆角、父级不裁，以 `clip-path: inset(… round …)` 从行尾裁着长满（分页点的盒子一裁，细指针外扩的命中区就跟着被裁掉）。
- 不定进度以固定宽度的段做 `translate` 往复。
- Steps 推进时连接线的点亮层沿行向以 `clip-path: inset(…)` 从这一步填到下一步（左右两侧乘 `--xh-direction-sign`，rtl 翻转；回退时反向收回），`move` / `continuous`；标题换色与圆点换面同一段 `micro`，走过那一步的对号淡入，首帧就走过的直接呈现。
- Steps 当前步的进度环（`percent`）画在序号圆点外一道缝处，与点状形态当前步那圈环同一副几何（缝 `--xh-space-0_5`、环宽 `--xh-stroke-thick`，落在触发器内衬里）：弧从 12 点顺时针走、不随 RTL 镜像，已完成那段取强调色、轨道取连接线的底色；比例写进登记为数值的私有槽，变化时沿 `move` / `continuous` 走到新值，首帧直接落位，走到 / 离开这一步时环按状态角色淡入淡出。
- 倒计时共用一份关键帧；减弱动效下按秒分段显示剩余时间。
- 数值补间（NumberAnimation）的时长由属性给出，减弱动效下直接落到终值。
- 角标（Badge）露面期间换数：计数逐位排出，变了的那几位整格沿块向滚一格（变大往上、变小往下），没变的位不动；多出、少掉的一位（含「+」）列宽 `grid-template-columns` 在 0fr 与 1fr 之间补，角标宽度跟着伸缩，滚走的那一位播完才摘掉。`move` / `continuous`，减弱动效下直接换字。

### 9.8 指示器与性能

- 滑动指示器（Tabs、RadioGroup segmented 形态的滑块、Anchor、NavigationMenu）共用一套测量：取当前项相对列表容器的 `offset*` 几何，投影为私有槽。只有换项才滑：首次落位、同一项的重量（容器与条目尺寸变化、换上正式字体）直接到位，连接层在这一落点投影 `data-instant`，皮肤在它身上撤掉几何过渡；连续缩放窗口时指示器不拖尾。不用 `getBoundingClientRect`，因为祖先的进场缩放会让测量值失真。位置用 `translate`，尺寸用 `inline-size` / `block-size`；Tabs 的标签带滚动已占用 `translate`，指示条的位置叠在 `transform` 上，两者互不覆盖。Tour 聚光框是 `position: fixed` 的视口坐标，按目标的屏幕矩形定位；换步时聚光框与气泡定位层同一段时长、同一条曲线一起滑（只在换步那一段投影 `data-animating`，两者的过渡播完即撤），页面滚动与视口缩放时两者跟手、不补过渡。
- 优先动可合成属性：`translate`、`scale`、`rotate`、`opacity`；`clip-path` 只触发重绘，可以使用。
- 布局属性动画只允许下列登记例外：披露内容的 `grid-template-rows` 与 padding；密集展开子层的 `block-size`、上下内缩与起始外边距（子层里排着多行，只在开合那一段由脚本补间，静止时不留内联样式）；Truncate 铺开与收回的 `block-size`（新高度只有排完才知道，只在换档那一段补）；FloatingPanel 收拢与还原时内容面的 `block-size`；Alert 重新显示时根的 `block-size`、内缩、边框与起始外边距；NavigationMenu 共享外壳换张时的两向尺寸；Slider 拇指位置与区间长度（只在跳位、键盘与程序改值时过渡，跟手时撤掉）；指示器尺寸（绝对定位、`contain: layout` 的独立小元素）；Switch 滑块按下伸长；Carousel 当前指示点与 Tour 进度点伸长；Badge 换数时多出、少掉的那一位的列宽（一格单列网格 0fr ↔ 1fr，角标绝对定位，重排只在它里面）；Layout 侧栏与 SideNav 折叠（同一段 `move`，SideNav 放在侧栏里时随侧栏直接落位；行文字先淡出、宽度落定才裁成图标栏，分组标题留着高度）；Splitter 面板折叠与展开（拖拽与步进跟手，不带过渡）；QuestionFlow 视口与 Notification 叠摞的高度；Tour 换步时聚光框的位置与尺寸、气泡定位层的位置（`position: fixed` 的独立框，只在换步那一段挂）。新增例外须登记理由（门禁 `check-motion-layout`）。
- `will-change` 只写在动画进行中的状态下：拖拽中（`data-dragging`）、机器驱动的补间进行中（`data-animating`），以及 Presence 管理的部件的收起态（`data-state='closed'`，只在退场那一段留在屏上）。开态常驻会使文字模糊；不可合成的属性不写 `will-change`。
- transition 列表写长名：`background-color`、`border-color`、`outline-color`、`box-shadow`、`opacity`、`translate`、`scale`、`rotate`；不写 `background`、`border`、`outline` 与 `transform` 简写。需要一次性组合多个变换、且顺序是独立属性表达不了的，才写 `transform`，并登记理由。
- liquid 档的双沿指示器：起始沿与结束沿各由一支弹簧驱动，去向那一侧用 `spring-lead`、另一侧用 `spring-trail`，移动中被拉长、停下时收回；拉长时块向收到不低于 `--xh-motion-scale-squash`（0.86）。测量与绘制沿用上面的共享几何与登记例外；新的点击从当前位置与速度改向。standard 档保持曲线。

### 9.9 JS 动效

- JS 动效只经 `@xihan-ui/motion`：不直接调用 `requestAnimationFrame` 或以动画为目的的 `setInterval`，不写固定毫秒。
- 时长与缓动从元素读取令牌（`readMotion`），作者对组件槽的覆盖与容器上的 `data-motion` 同时生效；无计算样式时（SSR）用由令牌生成的常量。
- 判断减弱动效必须传入组件自己的元素或窗口，不用全局默认。
- 停留时长（提示停留、自动播放间隔、自动前进、滚动条隐藏延迟、提示存留）不是动效，作为组件属性给出缺省值，不受减弱动效影响；自动播放例外：减弱动效下不自动播放。Tooltip 悬停到打开 150ms、离开到收起 100ms、接替窗口 300ms（与 vean / naive 同一量级，700ms 让一行提示显得迟钝）；HoverCard 是内容预览、移进去要细看，仍是 700 / 300。
- 弹簧只用于这几处：手势松手（缺省），以及 liquid 档的切换、指示与按下形变回弹。其余角色用曲线：出现与披露经 Presence 等待 `animationend`，弹簧没有确定的结束时间；数值必须精确落在终值。
- 适配器中不写动画代码。

### 9.10 图表

| 场景 | 做法 | 时长 / 缓动 |
| --- | --- | --- |
| 柱入场 | `scale` 沿值轴从 0 到 1，原点在基线 | `reveal` / `enter` |
| 折线描出 | 共享关键帧 `xh-draw`（`pathLength="1"` + `stroke-dashoffset`） | `reveal` / `continuous` |
| 扇区扫开 | 饼图与旭日图同一手势：扇区收在整圈的起始角上，起止角一起按比例放开 | `reveal` / `enter` |
| 数据更新、图例切换 | JS 参数插值（按几何参数插值，不按路径字符串插值），坐标轴刻度同步插值 | `morph` / `continuous` |
| 点、标签淡入 | 淡入 | `enter` / `enter` |
| 条目删除 | 收回基线并淡出后移除，与邻居的重排同一段 | `morph` / `continuous` |
| 缩放换窗 | 一步到位的换窗（键盘缩放、滚轮一格、点缩放条、命令式）从当前帧补间到新窗口；拖动平移、捏合与触控板连续滑动跟手 | `move` / `continuous` |
| 悬停、聚焦 | 不改几何，只换状态属性 | `micro` / `enter` |

- 入场是一段长时长（`reveal` 960ms）配平缓的 `enter` 减速曲线：位移摊在整段里，读者看得清标记是长出来的；`enter-strong` 把位移压在头一两百毫秒，一张图一闪就画完。
- 错开按系列（直角坐标图与雷达图的多系列同一规则），最多 5 步；同一系列内的点不错开。
- 首次挂载播放入场；重取数据后的变化按「更新」处理，不再次播放入场。
- 十字准线与提示框跟随指针时不做位置过渡。

### 9.11 弹簧

| 场景 | 档 | 参数 |
| --- | --- | --- |
| 手势松手：Carousel 翻页 / 归位、Sortable 放下归位、ImageViewer 平移惯性、Switch 拖动拇指 | 缺省 | `smooth`（刚度 300 / 阻尼 30，超调 0.4%，落定约 283ms） |
| 越界回弹 | 缺省 | `stiff`（600 / 42，超调 0.5%，约 195ms） |
| 惯性滑行：ImageViewer 平移快甩 | 缺省 | 临界阻尼、固有频率 1 / τ（motion 的 `glideSpring`，τ 为投影时间）：以投影落点为目标时恰是指数减速，停在落点；落点越过边界时滑到边界交给越界回弹 |
| 切换滑块 | liquid | `spring-toggle`（420 / 26，超调 7.5%） |
| 指示器前沿 / 后沿 | liquid | `spring-lead`（520 / 34）/ `spring-trail`（210 / 24） |
| 按下形变回弹 | liquid | `spring-toggle` |

- standard 档超调不超过 3%，liquid 档不超过 8%；`bouncy` 不进入核心组件。
- 速度交接：指针会话（单指与多指）保留最近 80ms 的采样，松手时的速度（px/s）作为弹簧初速度；落点取「当前位置 + 速度 × 投影时间」最近的吸附点。投影时间：Switch 拇指 0.06s、Carousel 翻页 0.2s、ImageViewer 惯性 0.3s。Carousel 往回甩到起点另一侧算收回，不翻到反方向；落定途中再按下时从弹簧此刻的位置接着拖。被系统收走（pointercancel）时不按速度投影，回到原位。
- 越界跟手按 `(1 − 1 / (x × 0.55 / d + 1)) × d` 衰减（motion 的 `rubberBand`）：拇指 24px、卡片（Carousel 首末页）60px、面板（ImageViewer 平移范围）80px。
- 惯性滑行撞边：投影落点越过边界时照原速滑到边界，碰到的那一刻以那一刻的速度（越过边界那段投影 ÷ τ）交给越界回弹 `stiff`；越出的那段与越界跟手同一条橡皮筋，越界量到不了橡皮筋尺寸，轻碰一下再停。不把落点截到边界再交给同一支滑行弹簧：临界阻尼弹簧带着松手速度奔向截短的目标会冲过头，越界量约为截掉那段的 1 / e，快甩时露出视口底色。
- 中途改向：以当前值与当前速度为初始条件重新求解，位置与速度都不跳变。
- 实现：`@xihan-ui/motion` 的有状态弹簧经 `frameLoop` 驱动；减弱动效下直接落到终态。CSS 侧的弹簧曲线令牌 `--xh-motion-ease-spring`（`linear()`，`@supports` 守卫，兜底 `cubic-bezier`）待落地（见 §19），落地后只用于 liquid 档的点击切换；手势一律走 JS。
- Slider 拇指、FloatingPanel、Splitter、Resizable 不用弹簧：值必须精确跟手，或松手即停在原位。

### 9.12 呼吸与光

呼吸只表达「正在进行、给不出进度、需要被察觉」：Badge 圆点的 `pulse`（直播、录制、通话中）、MessageFeed 已发送待首个片段、Approval 待审。有进度用 Progress，只是等待用 Spinner，静态状态（在线、已完成）不呼吸。

- 周期 `--xh-motion-loop-breathe`（3600ms），缓动 `--xh-motion-ease-breathe`（正弦式缓入缓出）；圆点不透明度 0.5 ↔ 1、缩放 0.82 ↔ 1；外扩光环缩放 1 → 2.6、不透明度 0.32 → 0，只播 3 个周期后停止，圆点持续到状态结束。
- 共享关键帧 `xh-breathe` / `xh-breathe-halo`；两道减弱开关，静态替代为满不透明度的圆点；状态必须同时有文字或可及名。
- 状态点是装饰部件、对读屏隐藏，只在等待时出现，各组件统一叫 `pending-indicator`：MessageFeed 的放在列表之后，只在 `status` 为 `submitted` 时出现，首个片段到来即收；Approval 的钉在右上角（不占版面），颜色随语气、缺省取警示色，判定落定即收。强制色下取 `CanvasText`，打印时隐藏。

光分三类：

| 类别 | 例子 | 规则 |
| --- | --- | --- |
| 状态光 | 思考中文字、骨架屏、工具调用进行中的扫光 | 循环角色，共享 `xh-shimmer` |
| 交互光 | Button solid 悬停时光沿描边扫过一次（`::after` 只留 1px 描边环，光取面上前景色）；可交互 Card（`interactive`）悬停时同一配方，光取卡片前景色 | 只在 liquid 档、`(hover: hover) and (pointer: fine)`、非强制色；不循环；`--xh-motion-duration-glint`（640ms，减弱档 1ms），共享关键帧 `xh-glint` |
| 边缘光 | liquid 1px 光环（frosted 缺省没有顶光，主题可开） | 材质的一部分（§8.1、§8.5） |

- 光只走描边，不进面：浅色档 Button solid（品牌 600 底、白字）面内叠 8% 白光，文字对比就从 5.08:1 降到 4.46:1。凡是字压在面上的部件，面内都不加光。

### 9.13 勾选标记与单选圆点

勾选格里的勾与半选杠只有一份实现：`family/check-mark.css`，Checkbox、CheckboxGroup、Transfer、Table、GridList、QuestionFlow 多选与 Tree / TreeSelect / Listbox / Cascader 多选共用。标记常驻，不按状态生成或撤掉。

| 变化 | 做法 | 时长 / 缓动 |
| --- | --- | --- |
| 勾上 | 勾从左到右描出：`clip-path: inset(0 100% 0 0)` → `inset(0)`，先露短边再露长边；同时淡入 | 描线 `nudge` / `enter`；淡入 `micro` / `enter` |
| 取消 | 倒擦回去并淡出 | `exit` / `exit` |
| 全选 ↔ 半选 | 勾与横杠两层遮罩以中心为原点交叉缩放：一层 `mask-size` 100% → 0，另一层 0 → 100% | `nudge` / `enter` |
| 进出未选态 | 形状切换延后一个 `micro`，淡出途中保持原形，半选淡出时不闪出一枚勾 | — |

- 勾的字形不随书写方向镜像，描线方向在 RTL 下同样从左到右。
- 方框填色只换色（`micro`），不做由中心铺开；未选中的方框与圆圈描边取中性 `--xh-border-strong`，不取语气色。
- 单选圆点：选中时 `scale` 0 → 1 带轻微过冲（`nudge` / `settle`，过冲量落在圈内、不碰描边）；收起用强减速、不过冲（`nudge` / `enter-strong`），过冲曲线收到 0 会冲成负缩放。
- 开关滑块：平移 `nudge` / `continuous`；按住时向行进方向拉长（§9.8 登记的布局属性例外），松开收回。
- 减弱动效：描线、换形、圆点缩放与滑块平移瞬时完成，只留淡变与换色。

## 10. Anatomy

- 每个可样式化节点必须有稳定 `data-scope` + `data-part`。
- 部件名表达语义，不表达位置、颜色或实现方式。
- Root 承担组件级状态；子部件只接自身状态。
- CSS Parts、Vue/React 导出和 Web Components 作者节点必须对应。
- 可选部件缺席时不得留下空布局。
- required part 缺失必须显式诊断。
- 部件不得因为样式方便重复表达同一语义。

## 11. 状态契约

每个交互组件至少覆盖：

| 状态 | 视觉要求 | 行为要求 |
| --- | --- | --- |
| rest | 可识别但不过度强调 | 原生语义成立 |
| hover | 面或前景变化 | 不能成为唯一入口 |
| active/pressed | 统一触感或集合项换面 | 不延迟事件 |
| focus-visible | 盒内 2px 环，实心面衬间隔线（§7.2 第 5 条） | 键盘路径完整 |
| disabled | 前景和表面同时降级 | 不响应、不提交 |
| loading/pending | 尺寸不跳动 | 防重复提交 |
| invalid/error | 语气 + 非颜色通道 | 关联错误说明 |
| selected/checked/open | 与 hover 明确区分 | 受控/非受控一致 |
| dismissing/unmounted | 退出和移除顺序明确 | 生命周期回调一次 |

集合和浮层还必须覆盖空、异步、部分成功、超长内容、滚动边界、嵌套和退出中的交互屏蔽。

### 11.1 占位态

集合、浮层、图表与媒体「此刻没有可看的内容」时画占位。占位只有四个相位，占同一个位置、同一副排版，同一时刻只出现一种；占位自己不画面（底、描边、投影归宿主）。

| 相位 | 条件 | 画面 |
| --- | --- | --- |
| 加载 | 还没有数据、正在取 | 一枚加载环排在一句文案之前。环走加载环家族配方（`family/loading-ring.css`，与 Spinner 环档同一副画法：一段 270° 的弧、不画轨道、起始边留缺口，`--xh-stroke-thick`，弧取 `--xh-fg-brand`）；连接层在占位部件上投影 `data-xh-loading-ring` 与 `data-loading`，环随之按 `micro` 淡入淡出、转与停 |
| 刷新 | 已有数据、后台在取 | 不换成占位：保留上一帧的内容，容器报 `aria-busy`；加载占位在这一相位让位。内容在刷新期间仍可操作（Select、Combobox、Listbox、Mention、Cascader、TreeSelect、Command、Transfer 的条目，Table 的表体）时不淡化——淡到禁用透明度会把文字压到 4.5:1 以下，WCAG 1.4.3 只豁免失效控件；刷新期间不接交互的内容（Tree 与 GridList 的行）才按 `micro` 淡到 `--xh-state-disabled-opacity`，数据到了再淡回 |
| 空 | 取完没有条目、筛完没有匹配 | 一句文案，由作者或 `translations` 供给；没给文案时不渲染一块空白 |
| 错误 | 取数或载入失败 | 一枚 `--xh-glyph-mark-warning` 字形（`--xh-fg-danger`，非颜色通道）排在一句说明之前；有重试能力时另给重试入口。媒体在画面正中画同一枚字形，不露浏览器的破图 |

- 文字：字号与所在尺寸档的条目同档（`--xh-control-font-*`），颜色取次要文字：实体面、floating 与 sheet 上 `--xh-fg-muted`，frosted 浮层上取材质的 `--xh-material-frosted-fg-muted`（常规档二者同值，强制色下后者退成 `CanvasText`）。不取 `--xh-fg-subtle`：那一档留给占位字与禁用标签。
- 排版：块向内距 `--xh-space-3`，行内内距与条目文字对齐（取条目的行内内衬槽），内容居中，单行取 `--xh-leading-none`；不设最小高，占位不撑出空白。浮层与字段盒等宽时占位铺满这一宽度。登记的例外：Cascader 每列定高，占位撑到一列的高（`--xh-viewport-h-sm`）、居中落在面板里，免得面板在开合之间跳高。
- 实现：占位态家族配方（`family/placeholder.css`，连接层在占位部件上投影 `data-xh-placeholder="empty | loading | error"`）给排版、颜色缺省、加载环那一格、错误字形、露面淡入与 `[hidden]`；组件皮肤只把使用者槽桥到 `--xh-placeholder-py / -px / -fg / -font-size / -gap`，叠放、网格落位与例外的最小高留在皮肤里。Select、Combobox、TreeSelect、Cascader、Mention、ExpressionInput、Listbox、Transfer、Tree、GridList、Table、Command、SideNav 已接。
- 加载环：直径取所在尺寸档的图标档 `--xh-icon-size`，与文案的间距取控件间距；减弱动效与打印下换成静止的点线环，淡入淡出照常（配方给）。
- Spinner 独立成件，环档自己画（它另有渐隐弧与三点两档、语气与延迟露面），但与加载环配方逐项同值：环粗、270° 的弧与缺口、弧色（品牌色）、圆角与转圈节拍；三档直径同控件内图标档（sm 16 / md 18 / lg 20）。配文取品牌色、正文字号、中等字重；`orientation="vertical"` 时转圈在上、配文在下，间距 6px。强制色下弧取 Highlight、缺口取 Canvas。
- 进行中的动作钮（Button、Clipboard、DownloadTrigger、Popconfirm 确认钮）是同一种环（弧随钮的字色，不取品牌色），只有一种做法：钮宽不变，环居中压在钮上（承载者投影 `data-xh-loading-ring="overlay"`）；进入在途要等一个 `micro` 才起淡，钮里原有的内容同一刻淡出留位，不到一个 `micro` 就结束的短请求什么都不闪；退出在途不等，环与内容按 `micro` 交叉淡回，不硬切。
- 行内的在途标记（Approval 判定在途、Switch 拇指、Toast / Notification 行首）同样走加载环配方，只是环排在自己的位置上，不压在内容上。
- 页内整块的等待用 Skeleton。图表的加载与空态走 Chart 家族配方：环同样由加载环配方画在空态部件上（空态部件投影 `data-xh-loading-ring` 与 `data-loading`），刷新相位同本节保留上一帧淡下；图表没有尺寸档，文字取说明档 `--xh-text-secondary-size`、环径取 `--xh-glyph-size-md`。

## 12. API

### 12.1 公开模型

- 复杂组件使用 Compound Parts 暴露完整结构。
- 便利 props 只覆盖唯一、无歧义的常见写法。
- 不为减少几行模板增加会与 Parts 冲突的快捷入口。

### 12.2 Props

- 受控值统一 `value/onValueChange`。
- 开合统一 `open/onOpenChange`。悬停开合的延时统一 `openDelay / closeDelay`（毫秒），刚收起时指向另一处直接接替的窗口叫 `skipDelay`。
- 布尔 prop 使用肯定命名：单词能说清的能力开关用 `-able`（`clearable`、`closable`、`reorderable`），需要宾语的用 `allowX`（`allowHalf`、`allowCustomValue`、`allowEmpty`），不用 `allowsX`、`disallowX`；关掉一项能力一律 `disabled`，不用正向的 `enabled`。
- 时长与读数一律毫秒、不带单位后缀（`timeout`、`duration`、`interval`、`…Delay`）；与受控 `value` 同一读数的起止叫 `startValue / targetValue`（Timer）。
- 可及名：交互控件与没有可见标题部件的容器用 `ariaLabel`；不可交互的图形件（Icon、BarCode、MatrixCode、ColorSwatch、Badge）用 `label`，它直接落成 `role="img"` / `status` 的名字，不写就按装饰处理或回退到值本身。
- 覆盖槽的状态后缀一词一义，落在名字末尾（`--xh-<c>-<部件>-<属性>-<状态>`）：按下 `-pressed`、展开路径 `-open`、当前项 `-current`、选中 `-selected`、开关类开着 `-on`、悬停 `-hover`、禁用 `-disabled`；专门状态用自己的词（`-dragging`、`-resizing`、`-passed`、`-filtered`、`-picking`）。不用 `-active`：它曾同时指按下、展开路径与当前项，`check-component-tokens` 拦。属性后缀同样一套：内衬 `-p / -px / -py`，尺寸 `-w / -h / -size / -min-* / -max-*`，字重 `-font-weight`，行距 `-leading`，线粗 `-thickness`，只读 `-readonly`；线类部件（分隔线、指示条、引导线）的颜色按落到的属性写 `-bg` / `-border` / `-fg`，`-color` 只留给系列、连线、填充这类数据色与图形色；组与组之间的间隔叫 `-group-spacing`，组内间距叫 `-group-gap`。
- 画分隔线的布尔一律 `split`（Layout、List、PageHeader、Grid、Table、ButtonGroup、ToggleGroup），投影 `data-split`。
- 上下限：数值的上下限用裸 `min / max`（NumberField、Slider、Progress、DateField）；条数的上下限用 `<min|max><对象>`：选中数 `minSelected / maxSelected`、行数 `minItems / maxItems`、标签数 `maxTags`、文件数 `maxFiles`、同时显示几条 `maxVisible`（Notification、AvatarGroup），折叠成计数的 `maxTagCount`。
- 选中集合：单一选中集合的组件用 `value / onValueChange`；同时有选中、勾选、展开几套集合的数据视图（Table、Tree、Transfer）用 `selection / defaultSelection / onSelectionChange` 指选中那一套，Tree 的勾选集合叫 `checked / defaultChecked / onCheckedChange`。
- 多选开关：只有单 / 多两档的字段与选择器用布尔 `multiple`（Select、Combobox、Cascader、TreeSelect、DatePicker、TimePicker、ColorPicker、CalendarPicker、Accordion、ToggleGroup）；能关掉选择、或另有 extended 档的集合用 `selectionMode`（Listbox、Tree、Table、GridList、TagGroup）。
- 取数在途统一 `loading`（图表、集合、动作钮同一个名字）；`pending` 只留给确认门（Dialog、Drawer、Popconfirm 的异步确认进行中）。
- 方位统一 `placement`（浮层落在锚点哪一侧、抽屉贴哪条边），投影 `data-placement`；轴向统一 `orientation: horizontal | vertical`，不用布尔 `horizontal`。
- 拖动重排：开关叫 `<对象>Reorderable`（Tabs `reorderable`、Table `rowReorderable`、Tree `nodeReorderable`、FieldArray `reorderable`），这一次落点许不许的校验函数叫 `allow<对象>Drop`（`allowRowDrop`、`allowNodeDrop`）；接不接外部拖进来的东西是布尔 `droppable`（FileUpload）。拖动位置不改次序的（GraphChart 的 `draggableNodes`）不叫重排。
- 移除：收起一个之后还会再出现的面用 close（`closable`、`close-trigger`：Alert、Tag、Dialog、Popover、Citation 等，Tag 的显隐走 `open / onOpenChange`）；把条目从集合里拿掉用 delete（`deletable`、`item-delete-trigger`、`onItemDelete`：TagGroup 与带标签行的选择器、FieldArray、FileUpload），去留由宿主决定。Tabs 的 `closable / onTabClose` 按标签页的通行说法登记为例外。
- 默认值在 Headless 定义，三个适配器不得各自设置。
- 非法组合立即报错，不静默修正。
- `asChild` 或 render prop 只在确实需要替换语义宿主时提供。
- 任意像素调整走 CSS 变量，不扩散成布局 props。

### 12.3 事件

- 复杂事件使用 details 对象。
- 事件名表达已发生事实或明确意图。
- 同一事件三端载荷结构一致。
- 原始 DOM 事件只在调用方确实需要时保留。
- 退出、完成、选择和变更回调必须定义触发时机和次数。

### 12.4 服务

- Notification、Dialog、LoadingBar 等服务必须绑定 Provider 或目标文档。
- 同一类反馈只有一个服务工厂：轻提示是 `createNotificationService({ preset: 'toast' })`，不另立工厂；每个服务实例各自持有队列。
- 不创建脱离当前配置上下文的静态渲染兜底。
- create/update/dismiss 使用稳定 id。
- update 保持原位置和生命周期，不先删除再创建。
- 跨边界队列只保存可序列化数据，业务回调由宿主侧按 id 管理。

### 12.5 图表

- 数据用 `data`（对象数组）加系列的字段通道（`x`、`y`、`size`、`open`……）表达。`x` / `y` 表示自变量与因变量，不表示屏幕方向；`orientation: 'horizontal'` 即坐标转置。
- 系列类型的判别键是 `mark`，注释的判别键是 `kind`；不用 `type`（§5.2）。
- 缺失值（null、undefined、NaN）是缺失，不按 0 处理：折线断开、柱不画、提示框显示缺失文案。
- 受控对：`hiddenSeries`、`window`、`brushSelection`、`activeKey`，各带 `default*` 与 `on*Change`。多图联动由作者把受控状态接到同一份状态上，不提供全局联动注册表。
- 回调：`onDatumActive(details | null)`（悬停或聚焦，按数据去重）、`onDatumPress(details)`；三端载荷一致。
- 不提供双 y 轴：两个量纲用两张联动的图，或指数化到同一基准。
- 立即报错的输入：对数轴定义域含 0 或跨正负；柱系列所在值轴不含 0；分类系列超过 8 个；同图混用分类色与语气色；同一堆叠组的偏移方式不一致；占比类（饼、漏斗、层级）出现负值；K 线不满足 low ≤ open、close ≤ high；桑基数据成环；层级数据多根、缺父或成环。
- 块级结构（图例、视口、提示框、缩放条）以组合部件暴露，由作者摆放；绘图区里的标记按数据生成，作者不逐个书写。
- 不提供导出（PNG / SVG / 数据下载）：图表只负责展示与交互，导出涉及字体嵌入、主题解析与打印尺寸，交给宿主应用按自身需求实现；需要打印时走 §14.5 的打印规则。

## 13. 无障碍

- 优先使用原生 button、input、dialog、table、progress 等元素。
- 无原生语义时遵循 WAI-ARIA APG。
- 每个交互出口必须有可访问名称。
- 标题、说明、错误和状态必须与目标控件关联。
- 键盘表逐行写明按键、生效条件、行为和焦点结果。
- Modal、Popover、Menu 覆盖焦点进入、循环、关闭和归还。
- 非冒泡事件由适配器使用原生监听器。
- 状态不能只靠颜色。
- 视觉隐藏和 DOM 隐藏必须按语义选择，不能互相替代。
- 视觉隐藏只有一份配方（`visually-hidden.css`，与 core 的 `VISUALLY_HIDDEN_STYLE` 逐条同值）。始终隐藏的部件（活动区域、读屏回执、表单提交用的隐藏输入）由连接层投影 `data-xh-visually-hidden`，皮肤引入配方、不再各写一份；只在某种布局下才隐藏的部件（RadioGroup segmented 形态的组标题、SideNav 收成图标栏时的链接文字）由皮肤按条件套同一份配方。
- 图表的根为 `<figure>`，可及名来自 caption 部件或根上的 `aria-label` / `aria-labelledby`。绘图区 `role="graphics-document"` + `aria-roledescription`，系列 `role="graphics-object"`，数据标记 `role="graphics-symbol"` + `aria-label`；层级图改用 `tree` / `treeitem`；坐标轴、网格、注释 `aria-hidden`。
- 图表绘图区只占一个 Tab 位，roving 真实焦点。没有逐点元素的系列（折线、面积）由绘图区为激活数据生成一个以数据 key 为 id 的焦点代理元素；焦点环是独立部件，不依赖 SVG 元素的 outline。
- 图表必须自动生成摘要与视觉隐藏的数据表，服务端即输出；提示框只是增强，`aria-hidden`，任何数值都不能只靠提示框读到。
- 例外：Heatmap 不走 `<figure>` + 视觉隐藏数据表，网格部件取 `role="grid"`（`aria-readonly`）。它的格子排成的就是一张二维表：行列头是两条坐标，每格的可及名自带完整身份与数值，整张网格占一个 Tab 位、方向键逐格走（APG grid）；再生成一张隐藏表会让同一批数值被读两遍。坐标轴文字与色阶图例的色块照旧 `aria-hidden`，详情条同图表提示框。
- 图表命中区至少 24px，粗指针 44px；密集标记用最近点拾取，不要求指针落在标记正中。

## 14. 跨环境

### 14.1 暗色

- 保持与亮色相同的层级关系。
- 浮层不能只靠黑色阴影分层，必须有背景差或内边界。
- 状态色重新校准前景对比，不直接复用亮色色值。

### 14.2 RTL

- 布局、间距、边界和定位使用逻辑属性。
- 只有物理键位、图表轴和时间方向等稳定身份可以固定方向。
- 图表绘图区的几何不随 RTL 镜像，方向键跟随视觉次序；图例、提示框、caption、缩放条外壳按逻辑属性镜像。

### 14.3 SSR

- 首屏不得读取 `document`、`navigator` 或布局测量决定结构。
- 平台和尺寸测量在挂载后更新，服务端输出必须稳定。
- 图表的视口块尺寸由令牌固定（含坐标轴带），绘图区在挂载测量后才生成标记；图例、摘要与数据表服务端即输出，首屏无布局偏移。

### 14.4 Reduced Motion

减弱动效是「去位移、留淡变」：

| 类别 | 减弱动效下 |
| --- | --- |
| 位移、缩放、旋转、尺寸变化 | 瞬时完成：幅度令牌归零、缩放归 1，`move`、`expand`、`collapse`、`slide`、`nudge`、`press`、`release` 为 1ms |
| 透明度、颜色、描边、阴影 | 保留短淡变：`micro`、`enter`、`exit` 为 150ms（与常态换色同值） |
| 错开 | 取消 |
| 循环 | 停止，并显示静态替代（虚线圆、静态底色、常亮光标、半透明条） |
| 注意动效 | 不播放 |
| 弹簧 | 直接落到终态；跟手拖动不受影响（跟手不是动画） |
| 交互光 | 不播放 |
| 倒计时 | 按秒分段 |
| 平滑滚动 | 改为 `auto` |

- 作用域：`data-motion="reduce" | "default"` 可以写在任意元素上，最近的祖先生效；CSS 与 JS 读同一个作用域，应用级覆盖同时写到文档根。
- 无限循环必须同时有 `@media (prefers-reduced-motion: reduce)` 与 `:where([data-motion='reduce'])` 两道停止。
- `data-motion="default"` 只恢复令牌：皮肤里循环的停止与静态替代按系统偏好与祖先上的 `reduce` 判定，`default` 子树里不恢复。选择器表达不了「最近的一层生效」，令牌靠继承才做得到；要换静态替代的循环写不成一支令牌，所以两道停止留在皮肤里。
- 几何类时长减弱为 1ms 而不是 0，保证 `animationend` 仍会触发。
- 保留颜色、边界、图标或文案反馈。
- 不通过 0.01ms 动画规避生命周期逻辑。

### 14.5 Forced Colors 与打印

- 强制色使用系统颜色表达边界、焦点和状态。
- 瞬态浮层打印时隐藏。
- 必须打印的内容转为实体背景并移除模糊、透明和动画。

### 14.6 断点

尺寸档按视口，不按容器：容器查询会让组件根不再由内容撑宽，组件落在收缩包裹的祖先链里就塌掉，库无法控制作者的祖先链。

| 档 | 条件 | 写法 |
| --- | --- | --- |
| 紧凑 | 视口宽 < 640px | `@media not all and (min-width: 640px)` |
| 中等 | 640–1023px | `@media (min-width: 640px)` 起 |
| 宽松 | ≥ 1024px | `@media (min-width: 1024px)` |
| 粗指针 | `(pointer: coarse)` | 与宽度正交 |

- 低于断点只用补集写法：它在地板内可用，并与 `min-width` 规则在断点处严格互补。不写 `max-width` / `max-height`，不写媒体查询范围语法（`width < …`，Safari 16.4 起支持，高于地板）。
- 小屏与触屏的专门适配（浮层换成底部面板或全屏、触屏手势、悬停守卫、粗指针字号、软键盘让位）暂缓，另行规划；在那之前组件不按这些方向改形态。

## 15. 文档

组件文档固定顺序：

1. 概述。
2. 用法。
3. 组件结构。
4. 示例。
5. 设计指引。
6. API 参考。
7. 无障碍。
8. 样式参考。

### 15.1 示例

- 第一个示例必须用最少结构展示核心用途。
- 一个示例只证明一个意图。
- 不为覆盖 API 保留重复或低质量示例。
- 组件总览的每张卡片放一张内联 SVG 示意图，不挂真实组件，写法见 §15.2。
- 复杂业务组合放到模式页，不塞进基础组件专页。
- 示例必须覆盖 Vue、React、Web Components；确实不适用时登记原因。
- 示例里的控件一律用组件库自己的（按钮、文本框、选择器、开关……），不写原生控件，也不给原生控件手写外观；只有组件契约本身要作者自带的节点例外：放进 Field control 的原生输入框，Web Components 带 `data-xh-part` 的 Light DOM 节点。
- 回读状态的文字（当前值、已选几项、事件记录）标 `data-demo-output`，由文档舞台钉在底边的输出栏里，不与组件同排：文字长短一变，组件跟着挪、舞台跟着变宽变高，观感就乱了。一份示例只放一处，几条事实合成一行。
- 图表的第一个示例只写根、视口与绘图区；作为双 y 轴替代的多图联动示例放在显眼处。
- 文档另设《选图指南》（待落地，见 §19）：按数据任务选组件，并给出系列数量阶梯。

### 15.2 总览示意图

组件总览（`docs/components/index.md`）同时摆出全部组件，每张卡片只放一张内联 SVG 示意图：源文件是 `docs/.vitepress/catalog/<组件>.vue`，跨分类引用的卡片用清单里 `preview` 指定的文件名。示意图只画识别该组件所需的特征，不挂真实组件、不引 `@xihan-ui/*` 运行时。门禁 `check-catalog-preview` 逐条核对本节。

卡片（`docs/.vitepress/theme/XhComponentCard.vue`）从上到下是标题、示意图：标题在预览面上方，组件名取 `--xh-text-heading-3-size`（16px）+ `--xh-font-weight-bold`，中文名与状态标在同一行、取次级字色；预览面是描边面，底取淡彩、无影。

**文件与根**

- 文件只有一个 `<template>`，里面只有一个 `<svg>` 根；不写 `<script>`、`<style>`。
- 根属性固定为 `viewBox="0 0 240 160" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"`，不写 `width` / `height` / `style` / `class`。卡片标题已给可及名，示意图对读屏隐藏。
- 画布只有 240 × 160 一档。卡片把 SVG 铺满内容区、按比例缩放，宽屏下与画布 1:1：示意图与真实组件同比例，32 高的控件就是 md 档，圆角直接取真实组件的像素值，不另做换算。
- 元素只用 `g`、`path`、`rect`、`circle`、`defs`、`linearGradient`、`stop`。不写 `<text>`、`<foreignObject>`、`<image>`、`<use>`、`<style>`、`<animate*>` / `<set>`，不写 `transform`、事件与 Vue 绑定。
- 渐变的 `id` 以文件名开头（`<组件>-<用途>`）：全部示意图内联在同一页，撞名时后一张会取到前一张的渐变。
- 一张图的元素不超过 40 个；同色、同线宽、相邻绘制的文字条与字形合并成一条 `path`。

**网格与尺度**

- 尺寸与间距按 §6.1 的 4 格取值，半阶 2 / 6 / 10 只用于居中补偿；1 线宽的描边落在半格（`x="24.5"`），外框仍对齐整格；`rect` / `circle` 的坐标与尺寸取 0.5 的倍数。
- 内容框两档：常规 x 16–224（宽 208），单行字段 x 40–200（宽 160）。构图上下居中，离画布边不少于 8；遮罩与跑马灯这类铺满或越出视口的构件除外。

| 构件 | 尺寸 | 形状 |
| --- | --- | --- |
| 控件：按钮、字段、触发器 | 高 32 | control 8 |
| 面板里的紧凑按钮、快捷项与导航行（Menubar、NavigationMenu 的触发器，SideNav 的行） | 高 20–24 | control 8 |
| 面板里的行（锚定浮层里的 Menu 族、Select、Combobox、TreeSelect、Mention、Cascader 列，日期与时间面板的时间格，Listbox、Command、Transfer） | 高 24；面板内衬 4，悬停面与选中面左右比面板内沿各收 4，多列面板收到列分隔线前；列分隔线取 `border-default` | inset 4 |
| 页内树的行（Tree） | 高 24；悬停面左右各内缩 4 | inset 4 |
| 复选框、色块 | 16 × 16、24 × 24（ColorSwatch 40 × 40） | inset 4 |
| 分页的页码、翻页钮与省略位 | 32 × 32 | surface 8（描边方块） |
| 单选圈、头像、浮动钮、节点 | — | `<circle>` |
| 开关 | 32 × 16，拇指半径 6 | 胶囊 |
| 轨道：滑块、进度、滚动条 | 线宽 2 / 4 / 6 的圆头线（Slider 2，Progress 4） | 胶囊 |
| 标签与状态方签（Tag、TagGroup、ToolCall 状态） | 高 24 | control 8 |
| 嵌在字段里的小块（TagsInput 的标签、Mention 的提及、日期与时间字段的当前段） | 高 16–20 | inset 4 |
| 徽标（Badge） | 高 16–20 | 胶囊 |
| 内容面：Card、列表与表格容器 | — | surface 8 |
| 锚定浮层：Popover、Menu 与候选面板 | — | overlay 8 |
| 模态与强反馈面：Dialog、Notification 卡片 | — | sheet 10 |
| 贴边面板：Drawer | 贴着画布一侧铺满 | 朝内一侧 sheet 10，贴边一侧随画布外框取 8 |
| 字形 | 16 × 16 格 | 线宽 2 |

- 圆角与 §6.3 的真实组件同值，按外沿算（`rx` 加半个线宽，与 CSS 的 `border-radius` 同一个量）：实心盒写 `rx="4 / 8 / 10"`，1 线宽描边压半格的盒写 `rx="3.5 / 7.5 / 9.5"`；胶囊是外沿等于短边一半；圆用 `<circle>`。门禁从 `--xh-radius-seed` 读这三档，种子变了这里跟着判红。
- sheet 只给 Dialog、Drawer、Notification。短边不小于 28 的盒是控件或面，不取 inset（ColorSwatch 的色块与矩形树图的格登记在门禁里）；16 以下的小方块只取 inset。数据标记按 §6.3 取 inset（4，夹到短边一半）。
- 用 `path` 画的圆角（只圆一侧的段、铺满画布的遮罩、贴着面内沿的底）随所贴的面取同一组值：外沿 4 / 8 / 10，沿描边中线各收 0.5，贴描边内沿各收 1。图片占位里的山从圆角末端起笔，不从外框的直角起。
- 线宽只有五档：1 描边、分隔、网格与坐标轴；2 字形、焦点边、指示条、折线；4 / 6 / 8 文字条与轨道。虚线只画不存在实体边的范围（拖放区、视口外的虚拟行），取 `stroke-dasharray="4 4"`。

**文字条**

文字一律画成圆头线 `<path d="M x y h len" stroke-width="…">`，不写真实文案：语言、字体与字宽都不进示意图。数字与字母同样画成短条。条长取偶数，只示意字数多少，并列的几条长短错开；圆头向两端各伸出半个线宽，按可见长度排版。

| 角色 | 线宽 | 颜色 |
| --- | --- | --- |
| 大号数值、页面标题 | 8 | `--xh-fg-default` |
| 标题、控件里的值与按钮字 | 6 | `--xh-fg-default` |
| 条目与正文里的主文字 | 6 | `--xh-fg-muted` |
| 占位 | 6 | `--xh-fg-disabled` |
| 字段标签、列头 | 4 | `--xh-fg-default` |
| 段落、说明 | 4 | `--xh-fg-muted` |
| 次级标注、时间、计数 | 4 | `--xh-fg-subtle` |
| 图表刻度与标签 | 4 | `--xh-chart-label` |
| 品牌实心面上 | 6 / 4 | `--xh-fg-on-brand` |
| 选中面上 | 6 / 4 | `--xh-fg-on-brand-subtle` |
| 链接、当前项 | 6 / 4 | `--xh-fg-brand` / `--xh-fg-brand-strong` |

**颜色**

颜色分两层：示意图文件只按下表的角色写语义令牌，不决定色相；卡片在预览面上把这些令牌重写成分类色相的一条曲线（淡彩域），全部示意图因此是同一套配色，亮暗两档跟着色槽与 `--xh-bg-canvas` 走。

- `fill`、`stroke`、`stop-color` 只写 `var(--xh-*)` 语义令牌、同文件渐变 `url(#…)` 或 `none`；不写十六进制、`rgb()`、具名色与 `currentColor`。
- 可用的令牌族：`--xh-bg-*`、`--xh-fg-*`、`--xh-border-*`、`--xh-chart-*` 的颜色、`--xh-syntax-*`、`--xh-gradient-brand-*`；语气色写在 `<g data-tone="…">` 里取 `--xh-tone-solid / -fg / -on / -subtle / -border`；基础色板 `--xh-color-*` 只给画颜色本身的组件（ColorField、ColorPicker、ColorSlider、ColorSwatch、ColorSwatchPicker），只取 300 档与中性的 0 / 500，深档的色块在淡彩页面上会跳出来。
- 透明度只取令牌：`fill-opacity` 取 `--xh-chart-area-alpha` / `--xh-chart-link-alpha`；渐变的 `stop-opacity` 只取 0 / 1。
- 淡彩域写在 `XhComponentCard.vue`，取值只有 `var()` 与 `color-mix(in oklab, 令牌 N%, 令牌 / transparent)`。示意图用到的中性、品牌与图表家具令牌都要在域里重写，新用一支就加一条，否则那张图会漏出原色；只有 `--xh-fg-on-brand`（实心面上的字条）与 `--xh-bg-mark`（Highlight 的标记色）不重写。分类色、色样与品牌渐变本来就各有颜色，不进域。
- 要更高对比（`prefers-contrast: more`）的用户不进域，示意图退回原本的语义令牌；强制色档照旧按令牌名换成系统色线稿。

色相按分类取分类色槽，一个分类一个色相，取值由 §7.6 的色板门禁保证两档主题都浅。图表分类只有家具取色相，数据标记仍取数据色。

| 分类 | 色槽 | | 分类 | 色槽 | | 分类 | 色槽 |
| --- | ---: | --- | --- | ---: | --- | --- | ---: |
| 通用 | 1 | | 数据录入 | 5 | | 反馈 | 2 |
| 布局 | 8 | | 数据展示 | 6 | | 浮层 | 3 |
| 导航 | 7 | | 图表 | 1 | | AI 对话 | 4 |

| 角色 | 淡彩域取值（色相占比） |
| --- | --- |
| 卡片底 `--xh-bg-page` | 10%，兑 `--xh-bg-canvas` |
| 内容面、浮层面 | 2%，兑原来的承载面 |
| 淡底 `--xh-bg-subtle` / `-hover` / `-active` | 14% / 24% / 36%，兑透明；`-opaque` 两支（图片占位）同比例兑 canvas |
| 文字条 `--xh-fg-default` / `-muted` / `-subtle` / `-disabled` | 84% / 62% / 46% / 32%，兑 canvas |
| 描边 `--xh-border-strong` / `-control` / `-default` / `-subtle` | 与文字条同一条曲线，84% / 62% / 46% / 32% |
| 实心与选中标记 `--xh-bg-brand`、`--xh-fg-brand*`、聚焦描边 | 色相本身 |
| 选中面 `--xh-bg-brand-subtle` | 28%，兑承载面 |
| 遮罩 `--xh-bg-overlay` | 36%，兑透明 |
| 语气实底与语气字、状态色、语法色 | 原色 60%，兑 canvas |
| 顺序色阶 start / mid / end | 淡底 `-hover-opaque`、文字条 62%、色相本身 |

| 构件 | 取色 |
| --- | --- |
| 卡片底 | 不画，透出卡片的 `--xh-bg-page` |
| 内容面 | `--xh-bg-surface` 底 + `--xh-border-default` 描边 |
| 浮层面 | `--xh-bg-surface-raised` 底 + `--xh-border-default` 描边 |
| 字段外壳：输入框、选择器触发器、日期与时间字段、输入组、PinInput 格、签名画布 | `--xh-bg-field` 底（缺省白底）+ `--xh-border-control` 描边；聚焦换 `--xh-border-control-focus` 描边 + 内侧 inset 线（合起来一个环宽）；校验失败换 `--xh-border-invalid` 描边 + `--xh-bg-field-invalid` 底 |
| 只读输入框（Clipboard） | `--xh-bg-subtle` 底 + `--xh-border-control` 描边；与复制钮共一个外框时只铺输入框那段，复制钮那段透明 |
| 复选框、单选圈 | 只描 `--xh-border-strong`（比字段边重一档），不填底 |
| 拖放区 | `--xh-bg-subtle` 底 + `--xh-border-control` 虚线描边 |
| 按钮 | 主动作 `--xh-bg-brand` 实心；次要动作 `--xh-border-default` 描边；中性触发器 `--xh-bg-subtle` 淡底 |
| 选中 / 当前 | 行与开关面 `--xh-bg-brand-subtle`；对号与指示条 `--xh-fg-brand`；格状当前 `--xh-bg-brand` |
| 分页 | 页码、翻页钮与省略位都描 `--xh-border-default`、不填底；当前页 `--xh-bg-brand-subtle` 底 + `--xh-bg-brand` 描边，页码条取 `--xh-fg-on-brand-subtle` |
| 悬停行、打开中的触发器 | `--xh-bg-subtle` |
| 轨道 | Slider 与 Progress 的底槽 `--xh-bg-subtle-hover`，已走过的一段 `--xh-bg-brand`；Slider 拇指 `--xh-bg-surface` 底 + 2 线宽 `--xh-bg-brand` 描边；开关等其余轨道 `--xh-bg-subtle-active` |
| 分隔线 | `--xh-border-subtle`；面的外边 `--xh-border-default` |
| 图片占位 | `--xh-bg-subtle-hover-opaque` 底，山与日 `--xh-bg-subtle-active-opaque` |
| 遮罩 | `--xh-bg-overlay` |
| 数据标记 | 数据色（§7.6）；相邻填充之间用 `--xh-chart-surface` 线宽 2 分开 |

**画什么**

- 画组件缺省形态的识别特征：md 档、缺省 variant；语气即核心用途的组件（Alert、Badge、Progress、Notification）可以画非中性语气。
- 浮层类画已打开的静态面板：触发器 + 面板，带箭头的浮层画箭头，模态画遮罩；不只画触发器。
- 同族组件用同一套构件拼：字段类是控件盒 + 值条 + 尾部字形；下拉类是触发器 + 下方隔 4 的浮层面 + 24 高的内缩行；集合类是 24 高的行、悬停面与行尾对号；图表类画示意性的数据图形（网格、坐标轴、刻度条与数据色），不画真实数据。
- 各张图的信息量相近：主体占画布的一半到七成，不画说明性的注释与引线。
- 不画动效：转圈、骨架、跑马灯与流式光标都画静止的一帧，没有循环、进场与悬停反馈。

**字形**

字形在 16 × 16 格里画，线宽 2，`stroke` 取前景令牌。写成「起点 + 相对命令」：起点相对格的左上角，挪位置只改起点。

| 字形 | 起点 | 相对命令 |
| --- | --- | --- |
| `chevron-down` | 4, 6 | `l4 4 4-4` |
| `chevron-up` | 4, 10 | `l4-4 4 4` |
| `chevron-right` | 6, 4 | `l4 4-4 4` |
| `chevron-left` | 10, 4 | `l-4 4 4 4` |
| `check` | 3, 8 | `l3 3 7-7` |
| `close` | 4, 4 | `l8 8m0-8l-8 8` |
| `plus` | 8, 3 | `v10m-5-5h10` |
| `minus` | 3, 8 | `h10` |
| `more` | 3, 8 | `h0m5 0h0m5 0h0` |
| `grip` | 6, 3 | `h0m4 0h0m-4 5h0m4 0h0m-4 5h0m4 0h0` |
| `search` | 12, 7 | `a5 5 0 1 1-10 0a5 5 0 1 1 10 0m-1.5 3.5l3.5 3.5` |
| `zoom-in` | 12, 7 | `a5 5 0 1 1-10 0a5 5 0 1 1 10 0m-1.5 3.5l3.5 3.5m-7-9v4m-2-2h4` |
| `zoom-out` | 12, 7 | `a5 5 0 1 1-10 0a5 5 0 1 1 10 0m-1.5 3.5l3.5 3.5m-9-7h4` |
| `arrow-up` | 8, 14 | `v-12m-5 5l5-5 5 5` |
| `arrow-right` | 2, 8 | `h12m-5-5l5 5-5 5` |
| `download` | 8, 2 | `v8m-4-4l4 4 4-4m-10 8h12` |
| `upload` | 8, 10 | `v-8m-4 4l4-4 4 4m-10 8h12` |
| `copy` | 6, 6 | `h8v8h-8zm-4 4v-8h8` |
| `pencil` | 2, 14 | `l1-4 8-8 3 3-8 8z` |
| `calendar` | 2, 4 | `h12v10h-12zm0 4h12m-9-6v3m6-3v3` |
| `clock` | 14, 8 | `a6 6 0 1 1-12 0a6 6 0 1 1 12 0m-6-3v3l2 2` |
| `info` | 14, 8 | `a6 6 0 1 1-12 0a6 6 0 1 1 12 0m-6-.5v3.5m0-6h0` |
| `check-circle` | 14, 8 | `a6 6 0 1 1-12 0a6 6 0 1 1 12 0m-8.5 0l2 2 3-3.5` |
| `alert` | 8, 2 | `l6.5 11.5h-13zm0 4.5v3m0 2.5h0` |
| `bell` | 3, 12 | `h10l-1.5-2.5v-3a3.5 3.5 0 0 0-7 0v3zm3.5 2h3` |
| `user` | 10.5, 5.5 | `a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0m-7.5 8.5a5 5 0 0 1 10 0` |
| `home` | 2, 8 | `l6-5 6 5m-10-1v7h8v-7` |
| `file` | 3, 2 | `h6l4 4v8h-10zm6 0v4h4` |
| `folder` | 2, 4 | `h4l2 2h6v7h-12z` |
| `image` | 2, 3 | `h12v10h-12zm0 8l4-4 3 3 2-2 3 3` |
| `link` | 6.5, 9.5 | `l3-3m-4.5.5l-1.5 1.5a2.8 2.8 0 0 0 4 4l1.5-1.5m2-2l1.5-1.5a2.8 2.8 0 0 0-4-4l-1.5 1.5` |
| `eye` | 1, 8 | `q7-8 14 0q-7 8-14 0zm7-2a2 2 0 1 1 0 4a2 2 0 1 1 0-4` |
| `paperclip` | 12, 7 | `l-5 5a2 2 0 0 1-3-3l6-6a3 3 0 0 1 4 4l-6 6` |
| `sparkle` | 8, 2 | `q1 5 6 6q-5 1-6 6q-1-5-6-6q5-1 6-6z` |
| `align-left` | 2, 4 | `h12m-12 4h8m-8 4h10` |
| `align-center` | 2, 4 | `h12m-10 4h8m-9 4h10` |
| `align-right` | 2, 4 | `h12m-8 4h8m-10 4h10` |
| `play` | 5, 3 | `v10l8-5z` |
| `pause` | 5.5, 3 | `v10m5-10v10` |
| `refresh` | 13, 8 | `a5 5 0 1 1-1.5-3.5m1.5-2.5v4h-4` |
| `rotate` | 3, 8 | `a5 5 0 1 1 1.5 3.5m-1.5 2.5v-4h4` |
| `resize` | 14, 4 | `l-10 10m10-5l-5 5` |

**环境**

- 方向：示意图画的是界面布局，RTL 下整张水平镜像。方向固定的内容不镜像，根上写 `data-direction="fixed"`：图表分类的全部卡片（绘图区不随 RTL 镜像，§14.2），条码与二维码，代码、差异、JSON 与日志。
- 强制色：卡片把示意图转成系统色线稿：有填充的形状画成 `Canvas` 面 + `CanvasText` 边，线与文字条取 `CanvasText`，引用品牌令牌的取 `Highlight` / `HighlightText`，禁用取 `GrayText`。示意图只按语义取令牌，不写强制色分支。
- 密度与高对比：控件高度与线宽按画布固定，密度不改示意图；高对比随令牌加深描边。

### 15.3 文案

- 使用短句、事实和约束。
- 先说用户能完成什么，不描述实现过程。
- 同一概念始终使用同一个词。
- 错误文案说明发生了什么以及下一步怎么做，不责怪用户。
- 标题、标签、按钮和单句提示不写多余标点。

### 15.4 自动生成内容

Props、事件、插槽、anatomy、键盘表、状态属性、CSS 变量和 CEM 必须由源码生成或校验，不允许手工维护两份不一致的事实。

## 16. 实现与验收顺序

### 16.1 实现

1. Core 公共原语。
2. Headless 状态机和 connect。
3. Headless 单测。
4. Vue、React、Web Components 适配器。
5. 共享 CSS 和组件令牌。
6. 三端一致性与真实浏览器测试。
7. 文档、示例、总览示意图和生成物。
8. changeset。

不得在重建共享 dist 时并行运行依赖该 dist 的适配器测试。测试一次只跑一个包，绝对禁止全量单测（见 `AGENTS.md`「分包跑，禁止全量」）。

### 16.2 必测内容

- Props 默认值、非法输入和受控/非受控。
- 键盘、焦点、表单和原生事件。
- 所有标准状态和状态叠加。
- 单行、多行、空、超长、异步和嵌套内容。
- comfortable/compact、light/dark、LTR/RTL。
- pointer、keyboard、coarse pointer。
- reduced motion、reduced transparency、forced colors、print。
- 进入、退出、卸载和回调次数。
- 三端 DOM、属性和计算样式一致性。

### 16.3 提交

- 一个组件或一个共享配方一个提交。
- 不混入无关格式化、重命名或清理。
- 公开面变化必须有 changeset。
- 生成物与源文件同一提交。
- 提交前必须通过相关测试、主门禁和生产构建。

## 17. Definition of Done

- [ ] 用户任务、何时不用和反模式已明确。
- [ ] 已归入正确组件家族。
- [ ] Core/Headless 是行为唯一真源。
- [ ] anatomy、状态、事件和键盘表完整。
- [ ] 三个适配器契约一致。
- [ ] 圆角按 §6.3 角色取档（缺省 inset 4 / control 8 / surface 8 / overlay 8 / sheet 10px，都由 `--xh-radius-seed` 派生），嵌套圆角成立。
- [ ] 根面边界取描边 / 淡底 / 无壳之一；raised 已逐部件登记且带 border-default。
- [ ] 字段静息为描边式、铺 `--xh-bg-field`（缺省白底），聚焦换品牌描边 + 内侧 inset 线（合起来一个环宽、画在盒内），variant 缺省落 outline；带边框的控件盒描边取 `--xh-border-control`。
- [ ] 单行字段根缺省宽走 `--xh-<c>-control-w` → `--xh-control-w`，地板不高过缺省宽；例外已登记。
- [ ] selected / current 按 §7.3 语义表取唯一标记；open / in-path 与 hover 同档。
- [ ] 交互阶梯按承载面取档；缺省语气正确（只有 Button 品牌实心）。
- [ ] 形状按 §6.3 身份表取值，正方盒未用 pill。
- [ ] 滚动面按 §6.6 归档，无手写 scrollbar-* 与死 track-bg。
- [ ] 标签 / 说明 / 标题 / 图标按 §6.4、§6.5 角色取值。
- [ ] 离散动作控件按下换面（缩放取 `--xh-motion-scale-press`，缺省 1）；行级与 disclosure trigger 只换面，无零反馈。
- [ ] 动效已按 §9 选定角色；几何动画不用 `micro` / `enter` / `exit` 时长；有进场即有退场；初始内容不播进场；JS 无固定毫秒。
- [ ] 未使用 glass；frosted 使用范围正确。
- [ ] 正常、交互、禁用、加载、错误和退出状态齐全。
- [ ] 亮暗、密度、RTL、指针和无障碍环境通过。
- [ ] 组件槽、文档、CEM 和公开面闭环。
- [ ] 示例无冗余，总览有按 §15.2 画的示意图。
- [ ] 单测、一致性、浏览器和构建门禁通过。
- [ ] 图表：数据色经 `--xh-chart-*` 且色板门禁通过；摘要与数据表存在；非颜色通道齐备；SSR 首屏无偏移。
- [ ] changeset 和独立提交完成。

## 18. 禁止项

- 禁止在适配器复制跨框架行为。
- 禁止通过内容或 DOM 顺序猜测状态。
- 禁止同一语义存在多套 prop、事件、状态属性或令牌名。
- 禁止普通 control、Card 和 Overlay 使用 pill。
- 禁止组件写未登记的间距、圆角、颜色、阴影和动效散值。
- 禁止用阴影或淡底充当边界；禁止 `--xh-border-subtle` / `--xh-border-strong` 作根面外边。
- 禁止字段静息消费 raised 阴影或透明边。
- 禁止用 `bordered` / `borderless` / `plain|surface` / `primary|secondary` 等私有轴表达有框无框。
- 禁止 `--xh-bg-brand-subtle` 用于未选中语义（today、open，以及 Steps 以外的 completed）；Steps 走过又写了序号的步是唯一登记的例外，见 §7.3。
- 禁止 hover 与 pressed 同档，或在白底上 hover 直接落 200。
- 禁止除 Button 外的触发器缺省品牌实心。
- 禁止正方盒取 pill、禁止分页点两种语言。
- 禁止整行 / disclosure trigger 缩放，禁止集合行零按压反馈。
- 禁止皮肤手写 scrollbar-width / scrollbar-color。
- 禁止总览卡片挂真实组件；禁止总览示意图写散色、文字与动画。
- 禁止 glass 材质及其兼容别名。
- 禁止 liquid 用于内容层、瞬态浮层与模态；禁止 liquid 嵌套；禁止 liquid 上的选中用品牌色字。
- 禁止皮肤直接取 `--xh-color-neutral-*` 原语画描边与淡底（墨色域无法重映射）。
- 禁止面内交互光；禁止交互光循环。
- 禁止 standard 档弹簧超调超过 3%；禁止 `bouncy` 进入核心组件；禁止数值、出现、披露用弹簧。
- 禁止呼吸表达有进度的过程或静态状态。
- 禁止点击波纹和组件私有按压参数。
- 禁止只用颜色表达状态。
- 禁止只降低 opacity 表达 disabled。
- 禁止无边界的透明模糊面。
- 禁止静默修正非法输入和非法结构。
- 禁止脱离配置上下文创建服务实例。
- 禁止文档重复实现过程、营销描述和无用途示例。
- 禁止未验证就提交，或多个无关组件合并提交。
- 禁止为同一数据任务、同一坐标系只因样式不同另建图表组件。
- 禁止双 y 轴。
- 禁止图表文字使用系列色；禁止网格用虚线；禁止用描边分隔相邻数据标记。
- 禁止生成第 9 个分类色、按排名或数值给名义类目着色、随筛选重新分配颜色。
- 禁止提示框成为读取数值的唯一途径。
- 禁止几何动画使用 `micro`、`enter`、`exit` 时长（进出场的幅度令牌位移例外，见 §9）。
- 禁止有进场无退场；禁止用固定计时器代替 Presence 等待退场。
- 禁止初始内容播放进场动画。
- 禁止在 JS 中写动画时长字面量，或直接调用 `requestAnimationFrame` 做动画。
- 禁止未登记的布局属性动画与常驻 `will-change`。
- 禁止 `max-width` / `max-height` 媒体查询与媒体查询范围语法。
- 禁止用 `maximum-scale` 或 `user-scalable=no` 规避 iOS 聚焦放大。
- 禁止用容器查询给组件根换档。

## 19. 待落地条款

以下条款已生效，但实现尚未完成。落地前现有代码可以暂不满足；新代码不得与之冲突，也不得为了满足它们去改动尚未排期迁移的组件。完成一项即从本表删除。

| 条款 | 待完成 |
| --- | --- |
| §8.5 liquid | FloatButton 展开组里的动作项（现为磨砂面）；Toolbar 悬浮档（Toolbar 还没有悬浮形态，等它落地再接） |
| §9.11 弹簧 | `--xh-motion-ease-spring` |
| §15 图表文档 | 《选图指南》：按数据任务选组件，并给出系列数量阶梯 |
| 第一组细节的像素基线 | 上面各条改了外观的截图在容器里重跑 `pnpm visual:baseline --update` |
