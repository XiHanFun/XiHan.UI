来源：https://ui.docs.xihanfun.com/design/typography

# 字体

组件不指定正文字族：控件与面板跟着宿主页面的字走，库只定等宽字族、字号阶梯、字重、行高与排版角色。层级由字号、字重、行高和间距共同表达，不能只调颜色。

> 图：九档字号从 12px 到 36px，正文、标签与 md 档控件都落在 14px，标题与大号数值逐档往上取

## 字族

**规则**：组件继承宿主的 `font-family`，皮肤不写正文字体；只有代码、密钥、哈希、快捷键这类内容取等宽字族 `--xh-font-family-mono`。

**为什么**：组件库嵌在别人的产品里，产品通常已经定了品牌字体；组件自带一套字族，就会出现「表单里的字和页面标题不是一种字」。继承宿主字族让组件天然融进页面。

**取舍**：不引入任何字体时，组件用的是浏览器的缺省字体，在没有设置字体的空白页上可能是衬线体。库为此备了一个缺省无衬线栈 `--xh-font-family-sans`，但它只经可选的全局入口 `@xihan-ui/styles/global.css` 落到页面根上（零特指度，宿主自己写的字体照样压得住）；不引入这个入口时一切照旧继承，`@xihan-ui/styles` 的主入口不含它。怎么引入见指南的[设计令牌与主题](/guide/theme)。

<XhTokenTable
  :names="['--xh-font-family-sans', '--xh-font-family-mono']"
  :notes="{
    '--xh-font-family-sans': '缺省无衬线栈：系统字优先，中文落到苹方、冬青黑体、微软雅黑或思源黑体；只经可选的全局入口落到页面根上',
    '--xh-font-family-mono': '代码、密钥、哈希、快捷键：Kbd、Clipboard、CodeView、JsonViewer、Typography 的 code',
  }"
/>

数字密集的表格与统计面板打开 `font-variant-numeric: tabular-nums`，让每一位数字等宽、上下行对齐。NumberField、Statistic、Timer、Timestamp、Clipboard、分段日期与时间框、分页与图表刻度这类以数字为主的组件已自带。

## 字号阶梯

九档，以 `rem` 记，随宿主根字号缩放：

<XhTokenTable
  kind="text"
  :names="['--xh-font-size-xs', '--xh-font-size-sm', '--xh-font-size-md', '--xh-font-size-lg', '--xh-font-size-xl', '--xh-font-size-2xl', '--xh-font-size-3xl', '--xh-font-size-4xl', '--xh-font-size-5xl']"
  :notes="{
    '--xh-font-size-xs': '12px · 次级标注：计数、快捷键、时间戳、序号；字段说明与错误文案',
    '--xh-font-size-sm': '13px · 面内说明、sm 档控件',
    '--xh-font-size-md': '14px · 正文、标签、浮层内与小面标题、md 档控件',
    '--xh-font-size-lg': '16px · heading-3：区块与面板标题；lg 档控件',
    '--xh-font-size-xl': '20px · heading-2：页面标题',
    '--xh-font-size-2xl': '24px · heading-1',
    '--xh-font-size-3xl': '28px · display：大号数值的 lg 档',
    '--xh-font-size-4xl': '32px · Typography 长文的二级标题',
    '--xh-font-size-5xl': '36px · Typography 长文的一级标题',
  }"
/>

**规则**：正文和控件缺省 14px；控件字号随尺寸档，`--xh-control-font-sm / md / lg` = 13 / 14 / 16px；控件里的次级文字（提示、计数、快捷键、清空钮、标签项）取 `--xh-control-caption-*`（12 / 13 / 14px），比同档主文字低一级。字段标签的字号不随档。密度不改字号。

**为什么用 rem**：用户在浏览器里调大缺省字号时，整套字号跟着放大，组件不会成为页面里唯一不跟着变的那一块。

**为什么标签不随档**：一张表单里常混排不同尺寸的控件，如果标签跟着控件变，同一列的标签就会大小不一。

**取舍**：14px 正文比面向内容阅读的站点（常见 16px）小一号，适合信息密集的中后台；面向长文阅读时，用 Typography 组件，它的正文与标题另有一套更松的尺寸。

## 字重与行高

<XhTokenTable
  :names="['--xh-font-weight-regular', '--xh-font-weight-medium', '--xh-font-weight-semibold', '--xh-font-weight-bold', '--xh-leading-none', '--xh-leading-tight', '--xh-leading-normal', '--xh-leading-relaxed']"
  :notes="{
    '--xh-font-weight-regular': '正文、字段标签、集合标题、按钮字',
    '--xh-font-weight-medium': '各级标题（heading-1 / 2 / 3）、浮层内与小面标题、选中的候选项、导航当前项、表格列头、当前页的面包屑',
    '--xh-font-weight-semibold': 'SideNav 当前项；标题统一取 medium，不用它',
    '--xh-font-weight-bold': '只给 Typography 的加粗，以及打印时替代底色的强调（Alert 标题、日历选中格、分段选中段）',
    '--xh-leading-none': '单行标签、控件内文字',
    '--xh-leading-tight': '标题、色板标注',
    '--xh-leading-normal': '正文、说明',
    '--xh-leading-relaxed': '长文（Typography 的段落）',
  }"
/>

**规则**：标题统一取 medium（500），不靠加粗拉开层级；选中与当前项把字重提到 medium。

**为什么**：中后台界面里标题很多（卡片、面板、对话框、分组），都用 600 或 700 会让整屏发重。字重只差一档、配合字号差，层级已经足够清楚。

**取舍**：选中项提字重的代价是文字会变宽一点。所以字重一变就会挤动邻居的地方不提：分页当前页、快捷项与日历格都不加粗，改由面或对号表达。

## 排版角色

**规则**：皮肤按角色取值，不直接取字号原语。

**为什么**：皮肤直接点名原语，「所有控件文字小一号」就得改几十份皮肤；按角色取值，改一支语义令牌就够了。

**在代码里**：`check-text-scale` 拒绝皮肤直接取 `--xh-font-size-*`，`check-text-role` 逐条核对下表的角色。

| 角色 | 字号 / 字重 / 颜色 | 与相邻元素的间距 |
| --- | --- | --- |
| 字段标签（单字段与 Slider、Rating、Signature、Color* 等复合单字段） | `--xh-text-label-size` <XhTokenValue name="--xh-text-label-size" px /> / `--xh-text-label-weight` <XhTokenValue name="--xh-text-label-weight" /> / `--xh-fg-muted` | 竖排与控件 `--xh-space-2`；Form 横排时标签列占一行的 5 / 24、与控件 `--xh-space-4` |
| 集合标题（RadioGroup、CheckboxGroup、Listbox、Tree、TagGroup、Descriptions） | <XhTokenValue name="--xh-text-label-size" px /> / `--xh-text-label-weight` <XhTokenValue name="--xh-text-label-weight" /> / `--xh-fg-muted` | 与集合 `--xh-space-2` |
| 整行控件的标签（Checkbox、Switch） | 随档 `--xh-control-font-sm / md / lg` / regular / `--xh-fg-default`，禁用 `--xh-fg-subtle` | 与方框 `--xh-space-2` |
| 字段说明（Field、Fieldset） | `--xh-text-caption-size` <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-fg-subtle` / `--xh-leading-normal`；禁用不另变色 | 紧贴控件，辅助行最小高 `--xh-space-5` |
| 其余说明（Card、Alert、Dialog 等面内的 description） | `--xh-text-secondary-size` <XhTokenValue name="--xh-text-secondary-size" px /> / `--xh-fg-muted` / `--xh-leading-normal`；Steps 的步骤说明取次级标注 <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-fg-subtle` | — |
| 错误文案 | <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-fg-danger` | 与说明共用控件下方那一行辅助行 |
| 浮层内与小面标题（Popover、HoverCard、Popconfirm、FloatingPanel、Approval、EmptyState、Citation） | <XhTokenValue name="--xh-text-body-size" px /> / `--xh-font-weight-medium` / `--xh-leading-tight` | — |
| 区块与面板标题（Card、Descriptions、Alert、Notification、Steps；Dialog、Drawer、Tour；Fieldset 组标题） | heading-3（`--xh-text-heading-3-*`）：<XhTokenValue name="--xh-text-heading-3-size" px /> / <XhTokenValue name="--xh-text-heading-3-weight" />，行高 `--xh-text-heading-3-leading` | 面板角上的关闭钮按这一行的中线对齐 |
| 页面标题（PageHeader） | heading-2（`--xh-text-heading-2-*`）：<XhTokenValue name="--xh-text-heading-2-size" px /> / <XhTokenValue name="--xh-text-heading-2-weight" /> | — |
| 大号数值（Statistic、Timer、NumberAnimation） | sm / md / lg 依次取 heading-2 / heading-1 / display（`--xh-text-display-size`）：<XhTokenValue name="--xh-text-heading-2-size" px /> / <XhTokenValue name="--xh-text-heading-1-size" px /> / <XhTokenValue name="--xh-text-display-size" px /> | — |
| 次级标注（计数、快捷键、时间戳、序号） | `--xh-text-caption-size` <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-fg-muted` | — |
| 集合分组标题（Menu 族、Select、Combobox、Listbox、Command、SideNav 等） | <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-font-weight-medium` / 所在面的次要字色 | 内缩与条目文字对齐 |
| 图表轴标签、数据标签 | <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-fg-muted`，刻度用等宽数字，不用系列色 | 刻度标签与刻度线 `--xh-space-1` |
| 代码 | `--xh-font-family-mono` / `--xh-text-code-leading` <XhTokenValue name="--xh-text-code-leading" /> | — |

几条公共层规则：

- 必填星号 `--xh-glyph-mark-required` 排在标签文字之前，取 `--xh-text-caption-size` + `--xh-fg-danger`、与文字隔 `--xh-space-1`；星号不进控件的可及名，必填由 `aria-required` 表达。自带标签的字段不各画一套。
- 字段标签与字段说明禁用时不另变色：再淡一档就与静息分不出，`--xh-fg-disabled` 的对比度又太低，无障碍扫描会把关联禁用控件的标签当正文判对比度；禁用由控件自己的禁用面表达。其余标签禁用取 `--xh-fg-subtle`。
- 次级文字取 `--xh-fg-muted` 而不是 `--xh-fg-subtle`：后者留给占位字与禁用标签。
- 不用极小字号换取信息密度；单行控件文字垂直居中，多行内容用正文行高。

## 文案

- 标签是名词或名词短语，不带冒号；说明是一句完整的话；标题、标签和按钮不写多余句号；错误文案说清楚「怎么改」，不只说「格式不对」。
- 按钮是动词或动宾短语（「保存」「删除标签」），主要动作只有一个；破坏性动作用 danger 语气，并在 Popconfirm 里二次确认。
- 动作区对齐按用途分两种：决策面（Dialog、Drawer 页脚、Popconfirm、Approval、Tour 步骤）整组贴行尾，主动作排在最后；Card 页脚是内容的延续，与正文同起点对齐。RTL 下随书写方向镜像，主动作仍在阅读顺序的最后。
- 空状态说清楚「为什么空」与「下一步做什么」，[EmptyState](/components/empty-state) 自带动作位。
- 数字用 `tabular-nums` 对齐，时间用 [Timestamp](/components/timestamp) 按本地化格式化，不手拼。

## 相关

- [布局](/design/layout) · [图标](/design/icons)
- 指南：[设计令牌与主题](/guide/theme) · [国际化](/guide/i18n)
