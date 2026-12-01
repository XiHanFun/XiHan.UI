来源：https://ui.docs.xihanfun.com/design/typography

# 字体

组件不指定正文字族：皮肤里写的是 `font-family: inherit`，控件与面板跟着宿主页面的字走，库只定等宽字族、字号阶梯、字重、行高与排版角色。层级由字号、字重、行高和间距共同表达，不能只调颜色。

## 字族

<XhTokenTable
  :names="['--xh-font-family-mono']"
  :notes="{ '--xh-font-family-mono': '代码、密钥、哈希、快捷键：Kbd、Clipboard、CodeView、JsonViewer、Typography 的 code' }"
/>

正文字族由宿主决定。文档站用的是 Inter 与系统无衬线字，那是文档站的选择，不是库的默认；库备的缺省无衬线栈 `--xh-font-family-sans` 只经可选入口落到页面根上，见[缺省字族](/guide/theme#缺省字族)。中后台产品建议用系统字栈（`-apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif` 一类），数字密集的表格与统计面板打开 `font-variant-numeric: tabular-nums`——NumberField、Statistic、Timer、Timestamp、Clipboard、分段日期与时间框已自带。

## 字号阶梯

九档，以 `rem` 记，随宿主根字号缩放：

<XhTokenTable
  kind="text"
  :names="['--xh-font-size-xs', '--xh-font-size-sm', '--xh-font-size-md', '--xh-font-size-lg', '--xh-font-size-xl', '--xh-font-size-2xl', '--xh-font-size-3xl', '--xh-font-size-4xl', '--xh-font-size-5xl']"
  :notes="{
    '--xh-font-size-xs': '12px · 次级标注：计数、快捷键、时间戳、序号',
    '--xh-font-size-sm': '13px · 说明、sm 档控件',
    '--xh-font-size-md': '14px · 正文、标签、浮层内与小面标题、md 档控件',
    '--xh-font-size-lg': '16px · heading-3：区块与面板标题；lg 档控件',
    '--xh-font-size-xl': '20px · heading-2：页面标题',
    '--xh-font-size-2xl': '24px · heading-1',
    '--xh-font-size-3xl': '28px · display：大号数值的 lg 档',
    '--xh-font-size-4xl': '32px · 原语储备，暂无语义角色取用',
    '--xh-font-size-5xl': '36px · 原语储备，暂无语义角色取用',
  }"
/>

控件字号随尺寸档：`--xh-control-font-sm / md / lg` = 13 / 14 / 16px；控件里的次级文字（提示、计数、快捷键、清空钮、标签项）取 `--xh-control-caption-*`，比同档主文字低一级。密度不改字号。

## 字重与行高

<XhTokenTable
  :names="['--xh-font-weight-regular', '--xh-font-weight-medium', '--xh-font-weight-semibold', '--xh-font-weight-bold', '--xh-leading-none', '--xh-leading-tight', '--xh-leading-normal', '--xh-leading-relaxed']"
  :notes="{
    '--xh-font-weight-regular': '正文、字段标签、集合标题、按钮字',
    '--xh-font-weight-medium': '各级标题（heading-1 / 2 / 3）、浮层内与小面标题、选中的候选项、导航当前项、表格列头、当前页的面包屑',
    '--xh-font-weight-semibold': 'SideNav 当前项；标题统一取 medium，不用它',
    '--xh-font-weight-bold': '只给 Typography 的加粗与个别强调（打印时的 Alert 标题、日历的今天）',
    '--xh-leading-none': '单行标签、控件内文字',
    '--xh-leading-tight': '标题、色板标注',
    '--xh-leading-normal': '正文、说明',
    '--xh-leading-relaxed': '长文（Typography 的段落）',
  }"
/>

## 排版角色

皮肤按角色取值，不直接取字号原语；门禁 `check-text-role` 逐条核。

| 角色 | 字号 / 字重 / 颜色 | 与相邻元素的间距 |
| --- | --- | --- |
| 字段标签（单字段与 Slider、Rating、Signature、Color* 等复合单字段） | `--xh-text-label-size` <XhTokenValue name="--xh-text-label-size" px /> / `--xh-text-label-weight` <XhTokenValue name="--xh-text-label-weight" /> / `--xh-fg-muted` | 竖排与控件 `--xh-space-2`；Form 横排时标签列占一行的 5 / 24、与控件 `--xh-space-4` |
| 集合标题（RadioGroup、CheckboxGroup、Listbox、Tree、TagGroup、Descriptions） | <XhTokenValue name="--xh-text-label-size" px /> / `--xh-text-label-weight` <XhTokenValue name="--xh-text-label-weight" /> / `--xh-fg-muted` | 与集合 `--xh-space-2` |
| 整行控件的标签（Checkbox、Switch） | 随档 `--xh-control-font-sm / md / lg` / regular / `--xh-fg-default`，禁用 `--xh-fg-subtle` | 与方框 `--xh-space-2` |
| 字段说明 / helper（Field、Fieldset） | `--xh-text-caption-size` <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-fg-subtle` / `--xh-leading-normal`；禁用不另变色 | 紧贴控件，辅助行最小高 `--xh-space-5` |
| 其余说明（Card、Alert、Dialog 等面内的 description） | `--xh-text-secondary-size` <XhTokenValue name="--xh-text-secondary-size" px /> / `--xh-fg-muted` / `--xh-leading-normal`；Steps 的步骤说明取次级标注 <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-fg-subtle` | — |
| 错误文案 | <XhTokenValue name="--xh-text-caption-size" px /> / `--xh-fg-danger` | 与说明共用控件下方那一行辅助行 |
| 浮层内与小面标题（Popover、HoverCard、Popconfirm、FloatingPanel、Approval、EmptyState、Citation） | <XhTokenValue name="--xh-text-body-size" px /> / `--xh-font-weight-medium` | — |
| 区块与面板标题（Card、Descriptions、Alert、Notification、Steps；Dialog、Drawer、Tour） | heading-3（`--xh-text-heading-3-*`）：<XhTokenValue name="--xh-text-heading-3-size" px /> / <XhTokenValue name="--xh-text-heading-3-weight" /> | — |
| 页面标题（PageHeader） | heading-2（`--xh-text-heading-2-*`）：<XhTokenValue name="--xh-text-heading-2-size" px /> / <XhTokenValue name="--xh-text-heading-2-weight" /> | — |
| 大号数值（Statistic、Timer、NumberAnimation） | sm / md / lg 依次取 heading-2 / heading-1 / display（`--xh-text-display-size`）：<XhTokenValue name="--xh-text-heading-2-size" px /> / <XhTokenValue name="--xh-text-heading-1-size" px /> / <XhTokenValue name="--xh-text-display-size" px /> | — |
| 次级标注（计数、快捷键、时间戳、序号） | `--xh-text-caption-size` <XhTokenValue name="--xh-text-caption-size" px /> | — |
| 代码 | `--xh-font-family-mono` / `--xh-text-code-leading` <XhTokenValue name="--xh-text-code-leading" /> | — |

必填星号与错误文案是公共层规则：星号 `--xh-glyph-mark-required` 排在标签文字之前，取 `--xh-text-caption-size` + `--xh-fg-danger`、与文字隔 `--xh-space-1`，自带标签的字段不各画一套；字段标签与字段说明禁用不另变色，其余标签禁用取 `--xh-fg-subtle`；单行标签 `--xh-leading-none`。

## 文案

- 标签是名词或名词短语，不带冒号；说明是一句完整的话，句末不加句号；错误文案说清楚"怎么改"，不只说"格式不对"。
- 按钮是动词或动宾短语（"保存"、"删除标签"），主要动作只有一个；破坏性动作用 danger 语气并在 Popconfirm 里二次确认。
- 空状态说清楚"为什么空"与"下一步做什么"，[EmptyState](/components/empty-state) 自带动作位。
- 数字用 `tabular-nums` 对齐，时间用 [Timestamp](/components/timestamp) 按本地化格式化，不手拼。

## 相关

- [布局](/design/layout) · [图标](/design/icons)
- 指南：[设计令牌与主题 · 缺省字族](/guide/theme#缺省字族) · [国际化](/guide/i18n)
