来源：https://ui.docs.xihanfun.com/design/icons

# 图标

图标是界面里最小的一种「字」：跟着文字的字号、颜色与基线走，不自己发光。库里有两条图标通道：使用者放进部件的图标（`@xihan-ui/icons` 或任何 SVG 集），与皮肤自绘的兜底字形（`--xh-glyph-mark-*`）。两条通道取同一把尺、同一支颜色。

> 图：作者放进部件的图标与皮肤的兜底字形取同一把尺与同一支颜色；控件内图标按尺寸档 16 / 18 / 20px，指示符另走一把随密度换档的尺

## 首方图标集

`@xihan-ui/icons` 是一套结构化数据：每枚图标是名字、`viewBox` 与若干节点，渲染端逐节点创建元素，运行期不解析 HTML 或 XML 字符串。每枚图标是一个独立的具名导出，打包器按引用逐枚摇树。

首方集逐枚手绘，统一 24×24 网格、2px 单色描边、圆头端点与连接，覆盖中后台的常用语义：方向、文件、编辑、媒体、通信、状态、图表、系统、商业，以及设计器画布与表格的编辑命令。它不打算穷尽：要换第三方图标集或自绘集，把 SVG 目录交给转换器（`xihan-icons` 命令或 `@xihan-ui/icons/codegen`），产出同一种结构化数据。用法与转换见指南的[图标集](/guide/icons)。

**为什么是结构化数据而不是 SVG 字符串**：字符串要在运行期用 `innerHTML` 解析，既有注入风险，也不能在服务端渲染与三端适配器里用同一种方式渲染；结构化数据由各端逐节点创建元素，行为一致。

**取舍**：转换器只收白名单里的图元与属性，并把坐标归一到 24 网格。外部集里白名单外的属性丢掉并记下；`<use>`、`<text>`、`<style>` 这类记录表达不了的标签让那一枚报错跳过，因为画错一枚比缺一枚更难发现。需要文字、外部引用或动画的插图不适合走图标通道，直接用图片。

## 尺寸随控件档

<XhTokenTable
  :names="['--xh-glyph-size-text', '--xh-glyph-size-xs', '--xh-glyph-size-sm', '--xh-glyph-size-md', '--xh-glyph-size-lg', '--xh-glyph-size-xl', '--xh-glyph-size-2xl', '--xh-glyph-size-3xl', '--xh-glyph-size-4xl']"
  :notes="{
    '--xh-glyph-size-text': '随文 1em：Tag、TagGroup、Breadcrumb 这类行内文字组件的图标位；Icon 的 text 档',
    '--xh-glyph-size-xs': '面板内关闭钮的叉：Dialog、Drawer、Popover、Tour、Notification、Alert、FloatingPanel 同一把尺',
    '--xh-glyph-size-sm': 'sm 档控件内图标',
    '--xh-glyph-size-md': 'md 档控件内图标（缺省）；Alert、Notification 的状态字形',
    '--xh-glyph-size-lg': 'lg 档控件内图标',
    '--xh-glyph-size-xl': 'EmptyState sm 档的插图位；Rating lg 档的星；Icon 的 xl 档',
    '--xh-glyph-size-2xl': 'EmptyState 缺省档的插图位；Icon 的 2xl 档',
    '--xh-glyph-size-3xl': 'EmptyState lg 档的插图位；Icon 的 3xl 档',
    '--xh-glyph-size-4xl': 'Icon 的 4xl 档',
  }"
/>

**规则**：控件内图标随 `size` 档取 16 / 18 / 20px。Action Control、Field Chrome、Collection Item 三份配方按档下发 `--xh-icon-size`，皮肤缺省值只能是 `var(--xh-<组件>-icon-size, var(--xh-glyph-size-md))` 并随 `data-size` 换档。

**为什么**：14px 字的 md 控件配 18px 图标，24 网格、2px 线的图标在这个尺寸下与同行文字的视觉重量相当；再大一档，图标就比文字重一圈。图标不随密度缩，原因与字号不随密度缩相同：紧凑档只收盒子，不收内容。

**取舍**：组件自绘的状态字形（排序方向、勾、半选杠、展开方向、抓手）是指示符，不是控件内图标：它们按指示符档 `--xh-control-indicator-*` 取尺（xs / sm / md / lg = 10 / 12 / 16 / 20px，紧凑 8 / 10 / 14 / 18px），与所在的方盒或把手同一支令牌、随密度一起换档。勾选格里的勾与半选杠按方盒边长 × 0.75。如果它们也读图标档，18px 的勾会比 16px 的方框还大。字段里的清空、显示密码这类内嵌钮是辅助动作，字形同样走指示符档，比控件内图标小一圈。

其他几条：

- 描边三档 `--xh-glyph-stroke-light / regular / bold` = 1.5 / 2 / 2.5px；行内图标以 `--xh-glyph-baseline-shift`（-0.125em）压回文字基线。
- 图标颜色一律 `currentColor`：随语气、悬停、禁用与前景一起变，不单独上色。
- 面板内的关闭叉统一取 `--xh-glyph-size-xs`（12px），比钮的随档字形低一档：叉是退出口，不该比面板标题还抢眼。

**在代码里**：Action Control 配方按 `data-xh-action-size` 给 `--xh-_action-profile-glyph-size`（xs / sm 取 `--xh-glyph-size-sm`，md、lg 各取同名档），`field-inset` profile 改取 `--xh-control-indicator-sm / md`。`check-icon-size` 要求画了兜底字形的皮肤把 `--xh-icon-size` 接上、兜底字形的盒也按它量：作者把兜底字形换成 `<XhIcon>` 时尺寸不跳。

## 兜底字形

作者没向部件放内容时，皮肤画一个默认字形：勾、叉、加减号、展开箭头、排序方向、必填星号。它们不是字符，是图标包里对应 SVG 在构建期内联成的 `data:` URI，皮肤拿它当 `mask-image`、以 `currentColor` 着色，与用 `<XhIcon>` 放进去的结果一致。单个部件放了作者内容时，兜底字形自动让位。

| 令牌 | 用途 |
| --- | --- |
| `--xh-glyph-mark-check` | 勾选方框与菜单选中项（经 `family/check-mark.css`、`family/menu-choice.css`）、选择器与列表的选中勾、步骤条已完成、色块选中 |
| `--xh-glyph-mark-minus` · `-plus` | 半选横杠；数字框的增减钮；标签页的新增钮、悬浮按钮；浮动面板的最小化；统计数值的持平趋势 |
| `--xh-glyph-mark-close` | 清空钮、关闭钮、标签与文件条目的删除钮 |
| `--xh-glyph-mark-chevron-*` · `-chevrons-*` | 展开箭头、树与侧栏的分支把手、翻页、回到顶部 |
| `--xh-glyph-mark-arrow-up` · `-arrow-down` · `-sort*` · `-filter` | 排序方向与表格筛选 |
| `--xh-glyph-mark-info` · `-warning` | 命令式对话框的类型徽记、通知的状态字形、占位态的错误字形 |
| `--xh-glyph-mark-edit` · `-download` · `-file` · `-star` · `-eye` · `-eye-off` · `-calendar` · `-clock` · `-ellipsis` · `-play` · `-pause` | 就地编辑、下载、文件条目、评分、密码明暗、日期与时间触发器、折叠项的更多、轮播与跑马灯的播放暂停 |
| `--xh-glyph-mark-zoom-*` · `-rotate-*` · `-flip-*` · `-undo` · `-maximize` · `-restore` | 图片查看器与浮动面板的工具条 |
| `--xh-glyph-mark-copy` · `-expand-all` · `-collapse-all` · `-wrap` · `-tree` · `-source` | JsonViewer 的工具条 |
| `--xh-glyph-mark-slash` | 面包屑的分隔符 |
| `--xh-glyph-mark-required` | 必填星号（这是文字 `*`，不是图标） |

**为什么用 mask 而不是字体图标或字符**：字体图标要额外加载一个字体文件，加载前显示成方块；用 `✕`、`›` 这类字符，不同系统字体画出来的粗细与位置各不相同。`mask-image` + `currentColor` 不依赖字体，颜色又跟着前景走。

**取舍**：换整套兜底字形只需覆盖这些令牌；但令牌是 `data:` URI，覆盖时要给完整的 `url("data:image/svg+xml,…")`。只想换某一个组件里的图标，直接往部件里放作者内容更简单。

**在代码里**：字形家族配方 `family/glyph.css` 统一画兜底字形，皮肤只给 `--xh-_glyph-mark` 并在要画的那一态写 `content: ''`；连接层在这些部件上投影 `data-xh-glyph`，盒按 `--xh-icon-size` 量，与作者塞进来的图标同一把尺。四道门禁守这条约定：`check-glyph-slots` 拦皮肤里写字面字符当字形，并核对声明的令牌有人用、用到的令牌声明过；`check-glyph-recipe` 核对皮肤给字形的部件连接层都投影了 `data-xh-glyph`；`check-glyph-layer` 要求方框与字形分两层，免得遮罩连方框一起裁掉；`check-forced-glyphs` 要求强制色下字形改取系统色，不随底色一起消失。

## 怎么用

- 图标与文字同框时，间隙由家族配方按尺寸档给出（控件内取 `--xh-control-gap-*`），不手写。
- 只有图标的按钮必须有可访问名称（`aria-label`），走 Action Control 的 `icon` profile：正方视觉盒与控件同高。
- 状态不能只靠图标或颜色：错误、成功与警告同时给文案或结构通道。
- Icon 不给 `label` 时按装饰处理（`aria-hidden`）；给了 `label` 就是 `role="img"` 加 `aria-label`。图标记录里不留 `<title>`，名字只从 `label` 来，免得读屏念两遍。

## 相关

- [字体](/design/typography) · [组件家族与模式](/design/patterns)
- 指南：[图标集](/guide/icons) · 组件：[Icon](/components/icon)
