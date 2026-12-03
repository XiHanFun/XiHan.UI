来源：https://ui.docs.xihanfun.com/design/shadow

# 阴影与材质

阴影在这里只表达「离页面多远」，不表达边界，边界归描边（见[形状与边界](/design/shape)）。阴影只有三档，按面的类型取，组件不自选：贴在页面上的取 sm，被拎起来的与锚定浮层取 md，模态与强反馈面取 lg。材质配方把底、边、影、高光与前景打包成几套，组件只挑一套，不自己配光。令牌怎么分层见[设计令牌](/concepts/design-tokens)。

> 图：离页面越远投影越深：贴页面的面取 sm，被拎起来的与锚定浮层取 md，模态与通知取 lg；同一组令牌名在高对比、减少透明、强制色与打印下原位降级

## 海拔角色

<XhTokenTable
  kind="shadow"
  :names="['--xh-elevation-raised', '--xh-elevation-lifted', '--xh-elevation-floating', '--xh-elevation-sheet']"
  :notes="{
    '--xh-elevation-raised': 'sm 档 · 贴在页面上、略抬起的面：Card、Switch 的拇指、Tabs segmented 的滑块。边界仍由 border-default 描边承担，影只是加成',
    '--xh-elevation-lifted': 'md 档 · 被指针拎起来、正跟着手移动的东西：拖动中的 Sortable 与 FieldArray 条目；可交互 Card 的悬停抬起',
    '--xh-elevation-floating': 'md 档 · 含网格或多列的锚定面板：日期与时间选择器面板、Cascader、ColorPicker、NavigationMenu 面板、SideNav 弹出层、分页的跳页面板',
    '--xh-elevation-sheet': 'lg 档 · 模态与强反馈面的海拔；Dialog、Drawer、Command、Tour、Notification 经 sheet 材质的 --xh-material-elevated-shadow 取同一档',
  }"
/>

**规则**：浅色档的四个角色直接引原语：raised 引 `--xh-shadow-sm`，lifted 与 floating 引 `--xh-shadow-md`，sheet 引 `--xh-shadow-lg`。皮肤只引角色，不引 `--xh-shadow-*`，也不给 `box-shadow` 写字面值；能投影的部件逐个登记角色，登记表之外的部件不消费阴影。

**为什么**：层级先靠描边与间距分，阴影只表达真实的抬升。如果每个组件自选阴影，同一页上就会出现五六种深浅，读不出谁在谁上面；按角色取，同一层的东西一定同深。原语每档三层：贴边层画出面与底的交界、主层给出方向、环境层铺开大范围的暗；投影色取中性色阶最暗那一档的色相，比纯黑更融进页面。

**取舍**：lifted 不另成一档，与 floating 同取 md：被拎起的条目和锚定浮层都离页面一层，再分一档肉眼分不出。阴影只有三档，「更高一点的浮层」没有位置，这是有意的：比模态还高的东西应该是另一个模态，而不是更深的影。

**在代码里**：`check-elevation-role` 逐部件核对阴影只走角色令牌、角色与部件的登记对得上。

## 材质

**规则**：每套材质提供同名的一组令牌，组件只挑一套：

| 后缀 | 用途 |
| --- | --- |
| `bg` · `backdrop` | 底色 · 背景滤镜 |
| `border` · `highlight` · `shadow` | 外边界 · 顶部高光 · 投影 |
| `separator` | 面内分段线 |
| `fg` · `fg-muted` | 正文与次要文字，始终不透明 |
| `focus-surface` | 键盘聚焦时铺在焦点环内侧的实体隔离底 |

| 材质 | 令牌 | 给谁 | 光学 |
| --- | --- | --- | --- |
| solid | `--xh-material-solid-*` | 静态内容面缺省：border-default 描边 + surface 底 + 无影；字段静息同为描边式，铺 `--xh-bg-field`（缺省白底） | 实体底色，无高光、无投影 |
| soft | `--xh-material-soft-*` | 柔和淡底的次级面，留给主题与自定义面；不用于 Card 与字段，库内只有 Separator 取它的分隔色 | 实体底色，细微顶光与两段接触投影，无背景模糊 |
| frosted | `--xh-material-frosted-*` | 短列表、菜单、Tooltip、气泡等锚定瞬态浮层，以及 FloatingPanel 与图表提示 | 实体 surface 底，无背景模糊，1px border-default 描边，md 档投影，无顶光 |
| sheet | `--xh-material-elevated-*` | Dialog、Drawer、Command、Tour、Notification 等模态与强反馈面，必有 1px 描边 | 实体 surface 底，无背景模糊，lg 档投影 |

另有两种由海拔组成的叠加，没有 `--xh-material-*` 令牌：raised = solid 描边 + solid 底 + `--xh-elevation-raised`（Card 与可抬起、可拖起的部件）；floating = solid 底 + `--xh-border-default` + `--xh-elevation-floating`（含网格或多列的锚定面板）。

**为什么打包**：底、边、影、高光、前景是一起变的。浮层底换成半透明时，前景要保证还读得清、焦点环内侧要有实体底、减少透明时要整套退回实体；把它们打成一套，组件只说「我是浮层面」，这些连带关系由材质负责。

**取舍**：材质只有这几套，组件不能「frosted 的底配 sheet 的影」。需要介于两者之间的面时，应该先问它到底是不是浮层：含网格或多列的面板读起来更像一块页面，所以取 floating 而不是 frosted。

**在代码里**：frosted 的实现只有一份，在材质家族配方 `family/material.css`：连接层在部件上投影 `data-xh-material="frosted"`，配方声明私有槽并直接画浮层面；皮肤只把使用者槽接到桥接槽 `--xh-frosted-*`。`material-frosted.spec.ts` 与 `material-elevated.spec.ts` 在浅色、深色下按黑、白、中灰、纯色、页面与品牌背景核正文与次要文字至少 4.5:1，焦点隔离底与品牌环至少 3:1。

### frosted 浮层面

- 名字沿用 frosted，取值是实体弹出层：`--xh-bg-surface` 不透明底、1px `--xh-border-default` 描边、md 档投影（浅色引 `--xh-shadow-md`，深色是同样三层的深色投影），不采样背后内容，没有顶部高光。
- 只用于锚定瞬态浮层；正文、表单主体、Card、Table、Notification 与 Dialog 主阅读面不用。
- 必须有 1px 可见边界，不能只靠投影分层。
- 背景滤镜与顶光两条通道保留给主题：要磨砂透景时，给 `--xh-material-frosted-bg` 半透明底、给 backdrop 一档 blur（不高于 16px，saturate 不高于 1.08）、给 highlight 不超过 1px 的内侧顶光；减少透明、强制色与打印下这些通道一律退回实体面。开了透景的主题不把 `backdrop-filter` 放在页面根、大滚动区或重叠的多层表面上，也不对模糊半径做动画。
- 没有 glass 材质，也没有任何兼容别名。

**为什么缺省不透景**：透景的面要采样背后的内容，背后是表格、图表或另一层浮层时，前景的对比度随内容漂移；背景滤镜在大面积上还会拖慢滚动。缺省给实体面，把透景留给愿意承担这两点的主题。

Tooltip 不反白，与 Popover 同一副浮层面：底、字、边取 frosted 材质，再用三支紧凑配方 `--xh-material-frosted-compact-alpha / -backdrop / -shadow` 组合，缺省不透明、无模糊、md 档投影。写了 `tone` 才换语气实底，边改取 on 色 20% 拼色承担 1px 可见边界，因为中性描边压在彩色底上看不见。高对比、强制色与打印去掉它的投影；减少透明时保留投影，表达浮层的位置。

### 液态材质

`--xh-material-liquid-*` 只在根上写了 `data-material="liquid"` 时出现，给浮在内容之上、自身内容很短的导航层：BackTop、FloatButton、回到底部钮、Carousel 的翻页与播放控件、ImageViewer 的工具条与翻页钮、吸顶的 Layout 顶栏。表格、表单、正文容器、Dialog 与 Notification 都不用：它们是阅读与决策面，透景会与内容抢对比度。液态面也不嵌液态面。

**在代码里**：`check-material-scope` 要求每个投影 `data-xh-liquid` 的部件在登记表里写明它浮在什么之上。接法与覆盖槽见指南的[设计令牌与主题](/guide/theme)「材质配方」一节。

## 深色档的投影

**规则**：深色主题的投影色留在纯黑，各档不透明度比浅色高；海拔角色在投影之后各带一道浅色细线把面提出来：

| 角色 | 深色档的末尾一道 |
| --- | --- |
| `--xh-elevation-raised` | `inset 0 1px 0 0`，白色 5%：只画上沿，不绕四周 |
| `--xh-elevation-lifted` · `--xh-elevation-floating` | `0 0 0 1px`，白色 6%：绕四周一圈 |
| `--xh-elevation-sheet` | `0 0 0 1px`，白色 8%：绕四周一圈 |

frosted 与 sheet 两套材质在深色档分别取 md 与 lg 同样三层的深色投影，不带这道细线：材质自己有 1px 描边。

**为什么**：中性色阶最暗的一档比深色页面底还亮，拿它当投影压不出深度，所以投影回到纯黑并加浓。深色下光从上方来的线索很弱，raised 面贴着页面，只补一道上沿高光；浮层离页面更远，四周一圈细线把它从同样深的背景里勾出来。

**取舍**：raised 那道只画上沿，是因为 Card、Switch 拇指本身已有描边，再绕四周一圈会与描边并成相距 1px 的两道线。

## 环境轴上的降级

同一令牌名原位降级，皮肤一处都不用改：

| 环境 | 投影与材质的变化 |
| --- | --- |
| 高对比（`data-contrast="more"`） | 边界加深；sheet 材质与 Tooltip 去投影，soft 去顶光，液态面退回实体面 |
| 减少透明（`data-transparency="reduce"`） | 关掉全部背景滤镜，紧凑 alpha 与液态面取不透明；投影保留 |
| 强制色 | 各材质的底取 `Canvas`、边取 `CanvasText`，滤镜与投影都去掉 |
| 打印 | 四个海拔角色置 none，各材质换成实体底 + border-default 描边、去高光与投影；只作用于库自己的节点，宿主页面的投影由宿主决定 |

具体怎么切换这几条轴，见[暗黑模式](/design/dark)与指南的[设计令牌与主题](/guide/theme)。

## 相关

- [形状与边界](/design/shape) · [暗黑模式](/design/dark) · [动效](/design/motion)
- 指南：[设计令牌与主题](/guide/theme) · [皮肤与样式分层](/guide/styling)
