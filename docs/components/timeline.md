# Timeline 时间线

按时间顺序排列的一串事件，每条有标记、连接线与内容。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/timeline" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/timeline.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/timeline" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/timeline" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/timeline.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一条竖向的事件流：每条一个圆点，圆点之间连一段线，末条的线自动收起

<XhDemo src="timeline/01-basic" />

## 组件结构

加粗的是必需部件。

`data-scope="timeline"`：**`root`** · **`item`** · `label` · `indicator` · `connector` · `content` · `title` · `description` · `time`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

给了 `collection` 才铺：`<ol>` 里每条一个 `<li>`，依次是坐标列、圆点、连线与内容，内容里依次是时刻、标题与说明；条目字段与部件同名（`label`、`time`、`title`、`description`），给了哪项才铺哪一块，`datetime` 写成 `<time>` 的机读时间。圆点里的图标与待定项的转圈要用时手写结构。

## 示例

### 语气与尺寸

tone 写在条目上，只为该条的圆点上色，不写 tone 的条目是中性圆点；size 改变圆点直径、条目间距与字号，不传 size 即默认档

<XhDemo src="timeline/02-tone-size" />

### 内容所在的一侧

placement 决定内容落在线的哪一侧；alternate 是逐条交替，线位于中间

<XhDemo src="timeline/03-placement" />

### 横排

orientation="horizontal" 把事件从左向右排列，连线随之转为横向

<XhDemo src="timeline/04-horizontal" />

### 坐标列

label 与内容对置：逐条交替排布时时间戳仍停在同一侧，不随内容左右跳动

<XhDemo src="timeline/06-label" />

### 自定义圆点

圆点里放了图标就直接显示图标，不垫圆底；颜色随这一条的语气，大小随 size 换档

<XhDemo src="timeline/07-custom-indicator" />

### 待定项

还在等的那一步写在末尾：圆点换成转圈，文字说明在等什么；办成后换成普通条目

<XhDemo src="timeline/08-pending" />

### 数据写法

只给 collection、不写结构时按标准结构铺：一条一个事件，坐标列、时刻、标题与说明给了哪项铺哪项，语气只染该条的圆点

<XhDemo src="timeline/09-collection" />

## 设计指引

### 何时使用

- 展示已经发生的事件序列：审批记录、物流轨迹、变更历史。

### 何时不用

- 表达后续步骤时，使用[步骤条](./steps)：时间线是回顾，步骤条是前瞻。
- 事件之间没有时间关系时，使用[列表](./list)。

### 相近组件

- [步骤条](./steps)：一个流程的若干步与当前所在的一步（`value`），每一步有状态，步骤可以点击切换（`tab` / `tabpanel`）；本组件只罗列已经发生的事件（`list` / `listitem`），不可交互。引导用户往下走时选它。
- [列表](./list)：同构条目，没有标记点与连接线，每条可以放媒体与操作位；条目之间没有先后关系时选它。

### 特性

- 逐条可以有自己的语气（成功 / 失败 / 进行中）。
- 圆点里放图标或加载环就直接显示它本身，颜色随语气、大小随 `size`；同一条线里可以与普通圆点混用，轴线仍对齐。要落在圆底上时，在根上给 `--xh-timeline-indicator-bg`、`--xh-timeline-indicator-fg` 与 `--xh-timeline-indicator-size`。
- `label` 列与内容对置：逐条交替排布时坐标不随内容左右跳动。

### 组合

- 时间位放[时间戳](./timestamp)；内容内放[卡片](./card)或[描述列表](./descriptions)。

### 最佳实践

- 顺序保持一致：始终最新在上，或始终最早在上，不混用。
- 每条写明时刻，只写“刚刚”在回溯时没有价值。

### 反模式

- 条数很多却不折叠，一条时间线占据十屏。
- 用颜色区分事件类型却不提供文字。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-timeline>` |
| Vue / React 组件 | `XhTimelineConnector` `XhTimelineContent` `XhTimelineDescription` `XhTimelineIndicator` `XhTimelineItem` `XhTimelineLabel` `XhTimelineRoot` `XhTimelineTime` `XhTimelineTitle` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/timeline.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `collection` | `readonly TimelineNode[]` |  | 事件数据：给了且不写结构时（Vue 不写默认插槽、React 不给 children、Web Components 只写 root）按它铺出标准结构。 作者手写结构时不读它。 |
| `orientation` | `Orientation` |  | 事件排列方向：vertical 自上而下、horizontal 自起点向终点，默认 vertical。 |
| `placement` | `TimelinePlacement` |  | 内容位于线的哪一侧：start / end / alternate，未提供时内容落在结束侧。 |
| `size` | `Size` |  | 尺寸：sm / md / lg，决定圆点直径、条目间距与字号。 |

### TimelineNode

`collection` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` |  | 条目身份，同一条时间线里唯一；不写时取下标。 |
| `label` | `string` |  | 与内容对置的那一列：这一条的坐标（日期、版本号）。 |
| `time` | `string` |  | 时刻文本，铺进 time。 |
| `datetime` | `string` |  | time 的机读时间（`&lt;time datetime&gt;`）；组件拿不到时区与精度，不代填，给了才写。 |
| `title` | `string` |  | 事件标题。 |
| `description` | `string` |  | 标题下的说明。 |
| `tone` | `Tone` |  | 该条的语气，只为该条的圆点上色。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhTimelineItem` | `tone` | `Tone` |  | 该条的语气，只在本条内生效，下传给它自己的圆点。 |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `collection` | `readonly TimelineNodeMeta[]` | 由 collection 推导的条目元信息，按数据顺序排列；未提供 collection 时为空数组。 |
| `getRootProps` | `() => T['element']` |  |
| `getItemProps` | `() => T['element']` |  |
| `getLabelProps` | `() => T['element']` | 与内容对置的一列，放置该条的坐标；排布随整条线的方向与侧别变化。 |
| `getIndicatorProps` | `(props: TimelineItemProps) => T['element']` | 圆点的语气取自它所属的条目。 |
| `getConnectorProps` | `() => T['element']` |  |
| `getContentProps` | `() => T['element']` |  |
| `getTitleProps` | `() => T['element']` |  |
| `getDescriptionProps` | `() => T['element']` |  |
| `getTimeProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

[WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) 没有与之对应的组件模式。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `role` | 'list' |
| `item` | `role` | 'listitem' |
| `indicator` | `aria-hidden` | 'true' |
| `connector` | `aria-hidden` | 'true' |

## 样式参考

### 皮肤

`@xihan-ui/styles/timeline.css` 按 `[data-scope="timeline"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-timeline` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |
| `root` | `data-placement` | 'start' \| 'end' \| 'alternate'（条件成立时才出现） |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `item` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |
| `item` | `data-placement` | 'start' \| 'end' \| 'alternate'（条件成立时才出现） |
| `label` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |
| `label` | `data-placement` | 'start' \| 'end' \| 'alternate'（条件成立时才出现） |
| `indicator` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `connector` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-timeline-connector-bg` | `connector` | `background` | `default` | `--xh-border-default` | timeline 的 connector 部件 background 覆盖槽。 |
| `--xh-timeline-connector-min-length` | `connector`<br>`item` | `min-block-size`<br>`min-inline-size` | `@media (min-width: 768px)`<br>`default`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-space-4` | timeline 的 connector、item 部件 min-block-size、min-inline-size 覆盖槽。 |
| `--xh-timeline-connector-radius` | `connector` | `border-radius` | `default` | `--xh-shape-pill` | timeline 的 connector 部件 border-radius 覆盖槽。 |
| `--xh-timeline-connector-thickness` | `connector`<br>`item` | `block-size`<br>`inline-size` | `@media (min-width: 768px)`<br>`default`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-stroke-thin` | timeline 的 connector、item 部件 block-size、inline-size 覆盖槽。 |
| `--xh-timeline-content-gap` | `content` | `gap` | `default` | `--xh-space-1` | timeline 的 content 部件 gap 覆盖槽。 |
| `--xh-timeline-content-pb` | `content`<br>`item` | `padding-block-end` | `@media (min-width: 768px)`<br>`nth-child(even)`<br>`orientation=horizontal`<br>`placement=alternate`<br>`placement=start` | `--xh-space-4` | timeline 的 content、item 部件 padding-block-end 覆盖槽。 |
| `--xh-timeline-content-pt` | `content`<br>`item` | `padding-block-start` | `@media (min-width: 768px)`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-space-4` | timeline 的 content、item 部件 padding-block-start 覆盖槽。 |
| `--xh-timeline-description-fg` | `description` | `color` | `default` | `--xh-fg-muted` | timeline 的 description 部件 color 覆盖槽。 |
| `--xh-timeline-description-font-size` | `description` | `font-size` | `default` | `--xh-text-secondary-size` | timeline 的 description 部件 font-size 覆盖槽。 |
| `--xh-timeline-fg` | `root` | `color` | `default` | `--xh-fg-default` | timeline 的 root 部件 color 覆盖槽。 |
| `--xh-timeline-gutter` | `item` | `column-gap` | `default` | `--xh-_timeline-gutter` | timeline 的 item 部件 column-gap 覆盖槽。 |
| `--xh-timeline-icon-size` | `connector`<br>`indicator`<br>`item`<br>`root` | `--xh-icon-size`<br>`block-size`<br>`inline-size`<br>`margin-block`<br>`margin-block-end`<br>`margin-block-start`<br>`margin-inline` | `@media (min-width: 768px)`<br>`has(> *)`<br>`has(> [data-scope='timeline'][data-part='item'] > [data-scope='timeline'][data-part='indicator'] > *)`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-_timeline-icon-size` | timeline 的 connector、indicator、item、root 部件 --xh-icon-size、block-size、inline-size、margin-block、margin-block-end、margin-block-start、margin-inline 覆盖槽。 |
| `--xh-timeline-indicator-bg` | `indicator` | `background` | `default`<br>`has(> *)` | `--xh-_tone-soft`<br>`transparent` | timeline 的 indicator 部件 background 覆盖槽。 |
| `--xh-timeline-indicator-fg` | `indicator` | `color` | `default`<br>`has(> *)` | `--xh-_tone-on`<br>`--xh-_tone-soft` | timeline 的 indicator 部件 color 覆盖槽。 |
| `--xh-timeline-indicator-font-size` | `indicator` | `font-size` | `default` | `--xh-_timeline-caption-font-size` | timeline 的 indicator 部件 font-size 覆盖槽。 |
| `--xh-timeline-indicator-radius` | `indicator` | `border-radius` | `default` | `--xh-shape-circle` | timeline 的 indicator 部件 border-radius 覆盖槽。 |
| `--xh-timeline-indicator-size` | `connector`<br>`indicator`<br>`item`<br>`root` | `block-size`<br>`inline-size`<br>`margin-block`<br>`margin-block-end`<br>`margin-block-start`<br>`margin-inline` | `@media (min-width: 768px)`<br>`default`<br>`has(> *)`<br>`has(> [data-scope='timeline'][data-part='item'] > [data-scope='timeline'][data-part='indicator'] > *)`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-_timeline-dot-size`<br>`--xh-timeline-icon-size` | timeline 的 connector、indicator、item、root 部件 block-size、inline-size、margin-block、margin-block-end、margin-block-start、margin-inline 覆盖槽。 |
| `--xh-timeline-item-gap` | `content`<br>`item` | `padding-block-end`<br>`padding-inline-end` | `@media (min-width: 768px)`<br>`default`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-_timeline-item-gap` | timeline 的 content、item 部件 padding-block-end、padding-inline-end 覆盖槽。 |
| `--xh-timeline-label-fg` | `label` | `color` | `default` | `--xh-fg-subtle` | timeline 的 label 部件 color 覆盖槽。 |
| `--xh-timeline-label-font-size` | `label` | `font-size` | `default` | `--xh-_timeline-caption-font-size` | timeline 的 label 部件 font-size 覆盖槽。 |
| `--xh-timeline-time-fg` | `time` | `color` | `default` | `--xh-fg-subtle` | timeline 的 time 部件 color 覆盖槽。 |
| `--xh-timeline-time-font-size` | `time` | `font-size` | `default` | `--xh-_timeline-caption-font-size` | timeline 的 time 部件 font-size 覆盖槽。 |
| `--xh-timeline-title-fg` | `title` | `color` | `default` | `--xh-fg-default` | timeline 的 title 部件 color 覆盖槽。 |
| `--xh-timeline-title-font-size` | `connector`<br>`indicator`<br>`item`<br>`label`<br>`root`<br>`title` | `font-size`<br>`line-height`<br>`margin-block-end`<br>`margin-block-start` | `default` | `--xh-_timeline-title-font-size` | timeline 的 connector、indicator、item、label、root、title 部件 font-size、line-height、margin-block-end、margin-block-start 覆盖槽。 |
| `--xh-timeline-title-font-weight` | `title` | `font-weight` | `default` | `--xh-text-label-weight` | timeline 的 title 部件 font-weight 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态（见[动效规范](../design/motion#角色)）。

`background-color` · `color` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### 响应式

皮肤按视口分档：`min-width: 768px`。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
