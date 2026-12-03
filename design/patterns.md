来源：https://ui.docs.xihanfun.com/design/patterns

# 组件家族与模式

新组件先归族，再决定局部样式。家族给出尺寸、状态、焦点、禁用与按压的配方，组件只映射自己的覆盖槽；门禁按家族逐成员比对，同族成员的同类部件逐条同值。这一页讲家族的边界、配方怎么落到部件上、视觉轴、状态与占位态，最后是组件分类怎么选。

## 配方怎么落到部件上

家族配方是一份共享样式：一个家族的尺寸档、状态阶梯、焦点环、禁用与按压只写一次。Headless 的 connect 在部件上投影 `data-xh-*` 属性，配方按属性命中；组件皮肤只把自己的公开覆盖槽桥接到配方的私有槽上。

> 图：配方真源生成或手写成 family 下的配方样式，connect 在部件上投影 data-xh-* 属性命中配方，组件皮肤只映射覆盖槽

| 做法 | 好处 | 代价 |
| --- | --- | --- |
| 家族配方 + 组件覆盖槽（现行） | 同族成员的悬停、按下、焦点、禁用逐档一致；改一份配方全族跟着走 | 组件想要「特殊一点」时必须先改配方或登记例外 |
| 每个组件各写一套状态样式 | 单个组件改起来自由 | 同一种控件长出十几种悬停与焦点，改一处要找齐所有副本 |

配方里 Action Control、Field Chrome、Collection Item 与图表四份由 JSON 真源（`@xihan-ui/styles` 的 `recipes/*.recipe.json`）生成样式，其余（勾选标记、加载环、占位态、选择卡片、字形、材质、色块、标签列表）是共享的手写配方。新增配方要满足其一：已有两个明确消费者，或单个组件有不可共享但稳定的结构身份，并经过专项评审。不允许多个组件复制同一组状态样式后各自维护。

## 组件家族

归族的判据是功能，不是长相：

| 家族 | 判据 | 典型组件 | 配方给什么 |
| --- | --- | --- | --- |
| Action Control | 用户直接触发动作 | Button、Toggle、ToggleGroup item、分页按钮、图标按钮、Toolbar item、RadioGroup segmented 形态的段、Tabs trigger、各类 trigger | 高度、内衬、图标随档、缺省语气、按承载面的交互阶梯、按压、焦点、禁用、加载 |
| Field Chrome | 用户输入或选择值 | TextField（单行与多行）、NumberField、Select trigger、DateField / TimeField、Combobox、Cascader、TagsInput、PinInput、PromptInput | 静息描边外壳、`outline` / `subtle` / `ghost` 三档 × 静息、悬停、聚焦、校验失败、只读、禁用、加载七态、占位、前后缀、清空、标签与说明排版、缺省宽 |
| Collection Item | 用户在集合里导航、选择或操作条目 | Menu item、Listbox item、Tree node、Table row、Transfer item、SideNav link、Tabs line trigger、Anchor / Breadcrumb link、NavigationMenu / Menubar trigger | 高亮、按集合语境的选中与当前标记、按下只换面、禁用、缩进、指示器 |
| Surface | 组件长期承载一组内容 | Card、Alert、Panel、CodeView、DiffView、Log、JsonViewer、ToolCall、Reasoning、Approval、QuestionFlow，以及 Tree、Listbox、Transfer、Table 等的容器面 | 边界三选一、抬起投影逐部件登记、标题与说明排版、内衬只走 `--xh-surface-*` |
| Overlay | 脱离文档流、临时覆盖页面 | Popover、Menu、Select content、Dialog、Drawer、Tooltip、NavigationMenu content、日期与时间面板 | Portal、定位、遮罩、材质按内容判定、进退场按锚定关系、浮层滚动面、焦点归还 |
| Feedback | 表达任务过程或结果 | Notification（卡片与轻提示两种预设）、Progress、Skeleton | 状态语气、sheet 面描边、计时、暂停、消除、加载与即时反馈 |

图表另有两个家族，只在图表内部使用：

| 家族 | 对象 | 规则 |
| --- | --- | --- |
| 图表家具 | 网格线、坐标轴、刻度、轴标签、十字准线、参考线与参考带 | 只用 `--xh-chart-*` 家具令牌；网格是 1px 实线，虚线只表达阈值与目标；文字用文字令牌，不用系列色 |
| 数据标记 | 柱、线、面积、点、扇区、节点、流带、树图格 | 颜色只来自数据色；不投影 Action Control、不做按压缩放；相邻标记用 2px 表面间隙分隔，不画描边 |

### 一个部件一个身份

一个组件可以组合多个家族，但每个部件只有一个主要身份。几个容易归错的例子：

| 部件 | 归族 | 为什么 |
| --- | --- | --- |
| Select 的 trigger / option / content | Field Chrome / Collection Item / Overlay | 三个部件分别是填值的盒、候选的一行、弹出的面 |
| Tabs line 的 trigger | Collection Item（导航语境） | 当前项用指示条加字色标出，属于导航集合，不是一排按钮 |
| Tabs segmented 的滑块 | 抬起部件 | 白色抬起面 + `--xh-border-default` 描边 + 抬起投影 |
| RadioGroup segmented 的滑块 | 选中面 | 实心品牌面 `--xh-bg-segment-selected`，无边无影 |
| Pagination 的页码 | Action Control `text` profile | 描边方块，当前页是品牌描边加品牌淡底 |
| Badge 与 Tag | 都是状态签，形状不同 | Badge 是胶囊（pill），Tag 是方签（control 圆角） |
| 面板内的关闭钮 | Action Control `icon` profile、ghost | Dialog、Drawer、Popover 等处的叉同一把尺，字形取 `--xh-glyph-size-xs` |

### Action Control 的 profile

同一个家族里，动作控件按「宽度由什么决定、按下怎么反馈」分成几种 profile，经 `data-xh-action-profile` 投影：

| profile | 用在哪里 | 盒与按下 |
| --- | --- | --- |
| `text` | 普通文字按钮 | 标签决定宽度，行内内衬 sm / md / lg = 12 / 16 / 20px；按下可缩放 |
| `icon` | 只有图标的按钮、关闭钮 | 正方形视觉盒，边长等于控件高度；按下可缩放 |
| `field-inset` | 字段里的清空、显示密码、步进钮 | 紧凑方盒、inset 圆角，面比视觉盒内收一个环宽，不贴字段的焦点环 |
| `floating` | 浮在页面或媒体上的单图标动作（FloatButton、BackTop、Carousel 翻页） | 圆形，视觉盒取 `--xh-control-box-*`，比同档控件大一号 |
| `row` | 铺满一行的动作或可选条目（加载更多、审批项、选择卡片） | 宽度由容器给、高度随内容，按下只换面 |
| `disclosure-trigger` | 展开收起的整行触发条（Accordion、Collapsible、Reasoning、ToolCall） | 文本靠起始端、指示器靠末端，按下只换面 |

形态由 `data-xh-action-variant` 投影，矩阵有 `solid`、`subtle`、`outline`、`ghost` 四档，Button 另多 `dashed` 与 `link`。

## 视觉轴

组件只允许这几条公共轴：

| 轴 | 取值 | 说明 |
| --- | --- | --- |
| `size` | `sm` / `md` / `lg` | md 缺省；换高度、内衬、间隙、字号与图标，不随断点改 |
| `variant` | `outline` / `subtle` / `ghost`，可按下的表面多一档 `solid` | 结构形态，不表达业务状态；缺省等价 `outline` |
| `tone` | `neutral` / `brand` / `info` / `success` / `warning` / `danger` | 语气；缺省中性，Button 缺省品牌，Badge 缺省 `danger`（未读红点） |
| `density` | `comfortable` / `compact` | 环境轴，由视觉环境控制器写到 `data-density` 上，组件不各自定义 |
| `orientation` | `horizontal` / `vertical` | 只在结构确实支持两种方向时提供 |

**为什么只有这几条**：同一个视觉结果只能有一种写法。`bordered`、`borderless`、`plain`、`primary | secondary` 这类私有轴一旦存在，「无边框」就会有 `variant="ghost"` 与 `bordered={false}` 两种说法，皮肤要处理两者组合出来的四种情况。有框无框统一走 `variant`，主次走 `variant` + `tone`；同样不允许用 `type`、`color`、`status` 等多套 props 重复表达同一视觉结果。

几类登记过的例外：

| 例外 | 组件 | 原因 |
| --- | --- | --- |
| 缺省 `ghost` | Accordion、Descriptions、List、PageHeader、Toolbar、Tree | 它们是排版骨架，通常嵌在 Card、Panel 或页面分区里，自带一圈描边会与宿主叠成两道边 |
| 结构形态轴 | Tabs `line` / `card` / `segmented`（缺省 `line`）、RadioGroup 与 CheckboxGroup `list` / `card`（RadioGroup 另有 `segmented`）、Steps `number` / `dot` | 换的是条目的结构，不是有框无框 |
| 不设 `variant` | Alert、CodeView、DiffView、Log、Collapsible、Citation | 面是固定的：Alert 由 `tone` 承担语义，代码类面依赖描边底，Collapsible 没有自己的壳 |
| Button 多两档 | `dashed`（与 outline 同底同阶梯，描边虚线，用于「添加一项」）、`link`（不铺面的文字钮，盒高照按钮档） | 只给 Button，其余按钮形触发器不开放 |
| 预设轴 `preset` | Notification `card` / `toast` | 打包一组缺省值（落位、上限、间距、停留、是否叠摞），不是视觉轴 |
| 放置 `banner` | Alert | 说的是贴边铺满整行还是一块内容面，面与语义不变 |

## 状态

每个组件按实际能力补齐状态，由 Headless 投影成状态属性，皮肤只映射。补的顺序固定：

```text
rest → hover → pressed → focus-visible → selected / open
→ disabled → loading → invalid → 退出
```

- 悬停、按下、选中从当前语义面派生，不切换到无关颜色；展开中、在路径上与所在家族的悬停同档，不占独立灰阶。
- 禁用同时调整前景或背景并关闭交互，不只降透明度。
- 错误、选择、加载与警告不能只靠颜色。
- 暗色下浮层必须能从 canvas 与 surface 中辨认出来。

**为什么定顺序**：先画静息再按顺序补，能保证叠加态（悬停叠选中、聚焦叠按下）都从前一个状态派生，而不是各画各的。任何一个状态缺失，都算组件没做完。

## 占位态

集合、浮层、图表与媒体此刻没有可看的内容时画占位。占位只有四个相位，占同一个位置、同一副排版，同一时刻只出现一种；占位自己不画底、描边与投影，这些归宿主。

| 相位 | 条件 | 画面 |
| --- | --- | --- |
| 加载 | 还没有数据、正在取 | 一枚加载环排在一句文案之前 |
| 刷新 | 已有数据、后台在取 | 不换成占位：保留上一帧的内容，容器报 `aria-busy`。刷新期间仍可操作的内容（选择器与命令面板的条目、穿梭框、表格的表体）不淡化，淡到禁用透明度会把文字压到 4.5:1 以下；刷新期间不接交互的行（Tree、GridList）淡下，数据到了再淡回 |
| 空 | 取完没有条目、筛完没有匹配 | 一句文案，由作者或 `translations` 给；没给文案时不渲染一块空白 |
| 错误 | 取数或载入失败 | 一枚 `--xh-glyph-mark-warning` 字形（`--xh-fg-danger`）排在一句说明之前，能重试时另给重试入口 |

文字与所在尺寸档的条目同字号，取次要文字色；块向内距 `--xh-space-3`，不设最小高，占位不撑出空白。

**取舍**：刷新时换成整块骨架屏或加载占位，会让已经在看的内容一闪而过，用户丢掉阅读位置；保留上一帧只多一个 `aria-busy`。页内整块的首次等待用 Skeleton。

**在代码里**：占位态配方 `family/placeholder.css` 按 `data-xh-placeholder="empty | loading | error"` 命中，加载环走 `family/loading-ring.css`（`data-xh-loading-ring`），组件皮肤只把自己的覆盖槽桥到配方读的 `--xh-placeholder-py`、`--xh-placeholder-px`、`--xh-placeholder-fg` 等入口。

## 分类怎么选

组件总览按用途分类，与家族是两个维度：分类回答「我要做什么」，家族回答「它长什么样」。

| 分类 | 选型要点 |
| --- | --- |
| [通用](/components/#通用) | Button 只给动作，导航用链接；Toggle 表达开关态而不是触发动作；Clipboard、DownloadTrigger 是带结果反馈的动作钮 |
| [布局](/components/#布局) | 页面骨架用 Layout，局部排列用 Flex / Grid，可拖动分栏用 Splitter；见[布局](/design/layout) |
| [导航](/components/#导航) | 页内切换用 Tabs，站内层级用 SideNav / NavigationMenu / Menubar，位置用 Breadcrumb / Anchor / Steps，右键与更多用 ContextMenu / Menu |
| [数据录入](/components/#数据录入) | 互斥项少、需要一眼看全时用 RadioGroup，项多时用 Select；可输入的候选用 Combobox；多选用 CheckboxGroup 或 TagsInput；日期优先分段输入（DateField），需要日历时用 DatePicker；整表用 Form + Field 承担校验与重置 |
| [数据展示](/components/#数据展示) | 记录用 Table，层级用 Tree，键值对用 Descriptions，长列表用 Virtualizer / InfiniteScroll，状态用 Tag / Badge |
| [图表](/components/#图表) | 按数据任务选：比较与趋势用 CartesianChart（柱、线、散点、K 线、箱线），占比用 PieChart，多维对比用 RadarChart，流向用 SankeyChart，层级占比用 HierarchyChart，关系用 GraphChart，转化用 FunnelChart，类目 × 类目的密度用 Heatmap，行内趋势用 Sparkline |
| [反馈](/components/#反馈) | 页内静态提示用 Alert，操作结果用 Notification 的轻提示预设（短、自动消失），主动推送的消息用它的卡片预设（可停留、可动作），进行中用 Progress / Spinner / Skeleton / LoadingBar |
| [浮层](/components/#浮层) | 轻量补充用 Tooltip / HoverCard / Popover，需要确认用 Popconfirm，需要打断用 Dialog，侧边任务流用 Drawer，命令入口用 Command |
| [AI 对话](/components/#ai-对话) | 输入用 PromptInput，流式正文用 MarkdownStream / MessageFeed，工具与推理用 ToolCall / Reasoning，审批与提问用 Approval / QuestionFlow |

图表按「数据任务 + 坐标系」划分：同一坐标系里标记种类不同的是系列类型（CartesianChart 的 `mark`），不是另一个组件，所以柱状图与条形图、折线图与面积图都在 CartesianChart 里。Heatmap 单列是因为它的两条坐标都是离散的，没有可挂的数值轴。

## 示例与总览

- 第一个示例用最少结构展示核心用途；一个示例只证明一个意图；不为覆盖 API 保留重复示例；示例不写内联宽度，让文档展示缺省宽。
- 示例覆盖 Vue、React 与 Web Components 三端；示例里的控件一律用组件库自己的，不写原生控件。
- 组件总览的每张卡片是一张内联 SVG 示意图，不挂真实组件：240 × 160 画布，文字画成圆头条，颜色只取语义令牌，随明暗、高对比与强制色走；画缺省形态，浮层类画已打开的面板，图表画示意图形而不是真实数据。门禁 `check-catalog-preview` 逐条核对。
- 复杂业务组合放到[示例](/examples/)一册，不塞进基础组件专页。

## 相关

- [设计原则](/design/principles) · [形状与边界](/design/shape) · [动效](/design/motion)
- 指南：[解剖与部件契约](/guide/anatomy) · [connect 与属性产出](/guide/connect)
