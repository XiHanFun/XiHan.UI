来源：https://ui.docs.xihanfun.com/components/funnel-chart

# FunnelChart 漏斗图 `new`

看一个流程里各阶段的保留量与逐级转化率。每个阶段一行，宽度与数值成正比，相邻阶段之间写出转化率。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/funnel-chart" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/funnel-chart.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/funnel-chart" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/funnel-chart" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/funnel-chart.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一行数据一个阶段、按先后排好：宽度与数值成正比，相邻阶段之间写出相对上一阶段的转化率

```vue
<script setup lang="ts">
import { XhFunnelChartRoot } from "@xihan-ui/vue";

// 每行一个阶段，次序就是流程的先后
const steps = [
  { stage: "浏览商品", users: 12800 },
  { stage: "加入购物车", users: 5200 },
  { stage: "提交订单", users: 2300 },
  { stage: "完成支付", users: 1850 },
  { stage: "再次购买", users: 620 },
];
</script>

<template>
  <XhFunnelChartRoot
    :data="steps"
    name-field="stage"
    value-field="users"
  >
    <template #caption>本月购买流程</template>
  </XhFunnelChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhFunnelChartRoot } from "@xihan-ui/react";

// 每行一个阶段，次序就是流程的先后
const steps = [
  { stage: "浏览商品", users: 12800 },
  { stage: "加入购物车", users: 5200 },
  { stage: "提交订单", users: 2300 },
  { stage: "完成支付", users: 1850 },
  { stage: "再次购买", users: 620 },
];

export default function Demo(): ReactNode {
  return (
    <XhFunnelChartRoot
      data={steps}
      nameField="stage"
      valueField="users"
      caption="本月购买流程"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-funnel-chart id="funnel-chart-basic" name-field="stage" value-field="users">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">本月购买流程</figcaption>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-funnel-chart>
</div>

<script type="module">
  const chart = document.getElementById("funnel-chart-basic");
  // 每行一个阶段，次序就是流程的先后
  const steps = [
    { stage: "浏览商品", users: 12800 },
    { stage: "加入购物车", users: 5200 },
    { stage: "提交订单", users: 2300 },
    { stage: "完成支付", users: 1850 },
    { stage: "再次购买", users: 620 },
  ];
  chart.data = steps;
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="funnel-chart"`：**`root`** · `caption` · **`viewport`** · **`plot`** · `stage` · `stage-label` · `conversion` · `focus-ring` · `tooltip` · `tooltip-header` · `tooltip-row` · `tooltip-swatch` · `tooltip-value` · `tooltip-name` · `empty` · `summary` · `table-region` · `table`

## 示例

### 条形

shape="bar" 画成等高的条形：阶段之间要仔细比较宽度时比梯形的斜边好对齐

```vue
<script setup lang="ts">
import { XhFunnelChartRoot } from "@xihan-ui/vue";

const steps = [
  { stage: "浏览商品", users: 12800 },
  { stage: "加入购物车", users: 5200 },
  { stage: "提交订单", users: 2300 },
  { stage: "完成支付", users: 1850 },
  { stage: "再次购买", users: 620 },
];
</script>

<template>
  <XhFunnelChartRoot
    :data="steps"
    name-field="stage"
    value-field="users"
    shape="bar"
  >
    <template #caption>本月购买流程</template>
  </XhFunnelChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhFunnelChartRoot } from "@xihan-ui/react";

const steps = [
  { stage: "浏览商品", users: 12800 },
  { stage: "加入购物车", users: 5200 },
  { stage: "提交订单", users: 2300 },
  { stage: "完成支付", users: 1850 },
  { stage: "再次购买", users: 620 },
];

export default function Demo(): ReactNode {
  return (
    <XhFunnelChartRoot
      data={steps}
      nameField="stage"
      valueField="users"
      shape="bar"
      caption="本月购买流程"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-funnel-chart id="funnel-chart-bar" name-field="stage" value-field="users" shape="bar">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">本月购买流程</figcaption>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-funnel-chart>
</div>

<script type="module">
  const chart = document.getElementById("funnel-chart-bar");
  const steps = [
    { stage: "浏览商品", users: 12800 },
    { stage: "加入购物车", users: 5200 },
    { stage: "提交订单", users: 2300 },
    { stage: "完成支付", users: 1850 },
    { stage: "再次购买", users: 620 },
  ];
  chart.data = steps;
</script>
```

### 相对第一阶段

conversion="first" 让每个阶段写相对第一阶段的转化率：读者关心从头到尾留下多少

```vue
<script setup lang="ts">
import { XhFunnelChartRoot } from "@xihan-ui/vue";

const steps = [
  { stage: "浏览商品", users: 12800 },
  { stage: "加入购物车", users: 5200 },
  { stage: "提交订单", users: 2300 },
  { stage: "完成支付", users: 1850 },
  { stage: "再次购买", users: 620 },
];
</script>

<template>
  <XhFunnelChartRoot
    :data="steps"
    name-field="stage"
    value-field="users"
    conversion="first"
  >
    <template #caption>本月购买流程</template>
  </XhFunnelChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhFunnelChartRoot } from "@xihan-ui/react";

const steps = [
  { stage: "浏览商品", users: 12800 },
  { stage: "加入购物车", users: 5200 },
  { stage: "提交订单", users: 2300 },
  { stage: "完成支付", users: 1850 },
  { stage: "再次购买", users: 620 },
];

export default function Demo(): ReactNode {
  return (
    <XhFunnelChartRoot
      data={steps}
      nameField="stage"
      valueField="users"
      conversion="first"
      caption="本月购买流程"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-funnel-chart id="funnel-chart-first" name-field="stage" value-field="users" conversion="first">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">本月购买流程</figcaption>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-funnel-chart>
</div>

<script type="module">
  const chart = document.getElementById("funnel-chart-first");
  const steps = [
    { stage: "浏览商品", users: 12800 },
    { stage: "加入购物车", users: 5200 },
    { stage: "提交订单", users: 2300 },
    { stage: "完成支付", users: 1850 },
    { stage: "再次购买", users: 620 },
  ];
  chart.data = steps;
</script>
```

### 靠左对齐

align="start" 让阶段靠起始边对齐，逐级缩短看得更清楚

```vue
<script setup lang="ts">
import { XhFunnelChartRoot } from "@xihan-ui/vue";

const steps = [
  { stage: "收到简历", users: 860 },
  { stage: "简历通过", users: 310 },
  { stage: "一面", users: 150 },
  { stage: "二面", users: 64 },
  { stage: "发放录用", users: 18 },
];
</script>

<template>
  <XhFunnelChartRoot
    :data="steps"
    name-field="stage"
    value-field="users"
    align="start"
    shape="bar"
  >
    <template #caption>招聘流程</template>
  </XhFunnelChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhFunnelChartRoot } from "@xihan-ui/react";

const steps = [
  { stage: "收到简历", users: 860 },
  { stage: "简历通过", users: 310 },
  { stage: "一面", users: 150 },
  { stage: "二面", users: 64 },
  { stage: "发放录用", users: 18 },
];

export default function Demo(): ReactNode {
  return (
    <XhFunnelChartRoot
      data={steps}
      nameField="stage"
      valueField="users"
      align="start"
      shape="bar"
      caption="招聘流程"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-funnel-chart id="funnel-chart-start" name-field="stage" value-field="users" align="start" shape="bar">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">招聘流程</figcaption>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-funnel-chart>
</div>

<script type="module">
  const chart = document.getElementById("funnel-chart-start");
  const steps = [
    { stage: "收到简历", users: 860 },
    { stage: "简历通过", users: 310 },
    { stage: "一面", users: 150 },
    { stage: "二面", users: 64 },
    { stage: "发放录用", users: 18 },
  ];
  chart.data = steps;
</script>
```

### 金字塔

direction="up" 画成金字塔：第一阶段在最下面，往上逐级收窄；层级之间是包含关系，不写转化率

```vue
<script setup lang="ts">
import { XhFunnelChartRoot } from "@xihan-ui/vue";

const steps = [
  { stage: "普通会员", users: 48000 },
  { stage: "银卡", users: 12500 },
  { stage: "金卡", users: 3100 },
  { stage: "钻石", users: 420 },
];
</script>

<template>
  <XhFunnelChartRoot
    :data="steps"
    name-field="stage"
    value-field="users"
    direction="up"
    conversion="none"
  >
    <template #caption>会员等级分布</template>
  </XhFunnelChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhFunnelChartRoot } from "@xihan-ui/react";

const steps = [
  { stage: "普通会员", users: 48000 },
  { stage: "银卡", users: 12500 },
  { stage: "金卡", users: 3100 },
  { stage: "钻石", users: 420 },
];

export default function Demo(): ReactNode {
  return (
    <XhFunnelChartRoot
      data={steps}
      nameField="stage"
      valueField="users"
      direction="up"
      conversion="none"
      caption="会员等级分布"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-funnel-chart id="funnel-chart-pyramid" name-field="stage" value-field="users" direction="up" conversion="none">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">会员等级分布</figcaption>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-funnel-chart>
</div>

<script type="module">
  const chart = document.getElementById("funnel-chart-pyramid");
  const steps = [
    { stage: "普通会员", users: 48000 },
    { stage: "银卡", users: 12500 },
    { stage: "金卡", users: 3100 },
    { stage: "钻石", users: 420 },
  ];
  chart.data = steps;
</script>
```

## 设计指引

### 何时使用

- 流程有固定的先后，每一步都从上一步里留下一部分：访问 → 注册 → 下单、线索 → 商机 → 成交。
- 读者要找的是「在哪一步流失最多」，以及从头到尾留下多少。
- 金字塔（`direction="up"`）用于层级之间有包含关系、越往上越少的构成：人口年龄段、组织层级。

### 何时不用

- 阶段之间没有先后，只是几个并列的类目：用[直角坐标图](./cartesian-chart)的横向条形图，读者会把漏斗宽度的递减读成流失。
- 要看各部分占整体的比例：用[饼图](./pie-chart)。
- 要看转化随时间的变化：一串漏斗读不出趋势，把每一步的转化率画成折线。
- 只有两个阶段：一个百分比就说清了，用[统计数值](./statistic)。

### 相近组件

- [直角坐标图](./cartesian-chart)：横向条形图同样每个类目一根条，但类目之间没有先后，也不写转化率；本组件按数据顺序排列阶段，宽度与数值成正比，`conversion` 写出相对上一级或第一级的转化率。并列的类目比大小时选它。
- [桑基图](./sankey-chart)：节点加带流量 `value` 的连线，一级可以分流到几处、几处也可以汇进一级；本组件是一条直线的流程，每级只有留下与离开。流程有分支或汇合时选它。

### 特性

- 联动、提示框、加载、入场与过渡等共用行为见[图表共用约定](../guide/charts)，下面只写漏斗图自己的部分。
- 数值为负时报 `chart.negative-share`，字段不存在时报 `chart.unknown-field`，根上写 `data-state="error"`；阶段值不要求递减，递增时转化率写成大于 100%。
- 阶段的宽度与数值成正比，最宽的阶段铺满漏斗占的宽度。`trapezoid`（缺省）的上下两条边分别接着自己与下一阶段的宽度，最后一个阶段两条边一样宽；`bar` 画成等高的条形，各阶段之间更好比较。`align="start"` 靠起始边对齐，逐级缩短看得更清楚；`direction="up"` 的金字塔第一阶段在最下面，往上逐级收窄。
- 颜色取顺序色阶：第一阶段最深，往后逐级变浅，到色阶的 30% 为止（更浅的一段压在承载面上看不清）。阶段有固有次序，不用分类色，也就没有图例，阶段名直接标在阶段上。
- 阶段标签写阶段名与数值：`outside`（缺省）跟在各阶段的右边，漏斗让出最长那条标签的宽度；`inside` 写在阶段里、描一圈承载面色，放不下时写到阶段右边。
- `conversion` 取 `previous`（相对上一阶段）或 `first`（相对第一阶段）时，转化率写在左侧一列、落在两个阶段的交界处；`none` 不写，左侧不留列。
- 指着一行就命中那个阶段，窄的阶段两侧的空白也算；提示框写数值与两种转化率（第一阶段只有数值），其余阶段与它们的标签淡出。
- `hiddenSeries` 隐藏的阶段不画，转化率跳过它按相邻的可见阶段重算。
- 多张图联动时按阶段名与其他图的类目对齐。
- 首次出现时各阶段从中线（`align="start"` 时从起始边）一起横向展开，标签与转化率淡入；之后从当前宽度插值到新宽度。
- Web Components 侧另有同名属性的：字段名、形状、对齐、方向、转化率、标签、色板与 `active-key`。

### 最佳实践

- 为图写标题：`caption` 是图的可访问名称，也要说明流程是什么、统计的是哪段时间。
- 阶段保持在 3–7 个；更长的流程拆成几段，或把相近的步骤并起来。
- 读者关心逐步流失时用 `previous`，关心从头到尾留下多少时用 `first`；两种都要时读提示框与数据表。
- 各阶段之间要仔细比较数值时改用 `shape="bar"`，梯形的斜边会让宽度难以对齐。

### 反模式

- 把不同时间段、不同口径的数放进同一个漏斗：转化率失去含义。
- 为了好看让阶段宽度不按数值：漏斗的形状本身就是数据。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-funnel-chart>` |
| Vue / React 组件 | `XhFunnelChartCaption` `XhFunnelChartEmpty` `XhFunnelChartPlot` `XhFunnelChartRoot` `XhFunnelChartTooltip` `XhFunnelChartViewport` |
| Vue 组合式函数 | `useFunnelChart` |
| 状态机 | `funnelChartMachine` |
| 皮肤 | `@xihan-ui/styles/funnel-chart.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `data` | `readonly ChartRow[]` |  | 数据：对象数组，按阶段的先后排好，每行一个阶段。 |
| `nameField` | `string` |  | 阶段名所在的字段。 |
| `valueField` | `string` |  | 数值所在的字段。 |
| `shape` | `FunnelShape` |  | 阶段的形状，缺省 trapezoid。 |
| `align` | `FunnelAlign` |  | 阶段的对齐，缺省 center。 |
| `direction` | `FunnelDirection` |  | 排列方向，缺省 down；up 即金字塔。 |
| `conversion` | `FunnelConversion` |  | 转化率的基准，缺省 previous。 |
| `labels` | `FunnelLabels` |  | 阶段标签，缺省 outside。 |
| `palette` | `ChartPalette` |  | 顺序色阶的色板：阶段由深入浅取这个色相；不写时取顺序色阶令牌。 |
| `format` | `NumberFormatSpec \| ((value: number) => string)` |  | 数值格式：标签、提示框、可及名与数据表共用。 |
| `translations` | `Partial<FunnelChartTranslations>` |  |  |
| `hiddenSeries` | `string[]` |  | 隐藏的系列（受控）；饼图的「系列」是扇区。 |
| `defaultHiddenSeries` | `string[]` |  | 初始隐藏的系列（非受控）。 |
| `onHiddenSeriesChange` | `(details: ChartHiddenSeriesChangeDetails) => void` |  | 图例切换显隐时通知。 |
| `activeKey` | `ChartKey \| null` |  | 激活的自变量键（受控）。多张图接到同一份状态上时，十字准线与提示框随之联动： 两个量纲不共用一根 y 轴，而是两张图在同一个键上一起指示。 |
| `onActiveKeyChange` | `(details: ChartActiveKeyChangeDetails) => void` |  | 指针或键盘把激活的键换掉时通知；收起时为 null。 |
| `loading` | `boolean` |  | 数据重取中：保留上一帧，整体降低不透明度，根上 aria-busy。 |
| `animated` | `boolean` |  | 播放过渡动画，缺省 true：首次出现时柱从基线长出、扇区扫开、折线描出，数据变化与图例切换时从当前位置插值到新位置。 false 时直接画终态。系统开了减弱动效或容器写了 data-motion="reduce" 时几何直接落到终态，只保留淡入淡出。 |
| `locale` | `string` |  | 数字与日期的格式；未提供时按全局配置，再按宿主语言。内建文案的语言由 translations 与全局语言包决定。 |
| `onDatumActive` | `(details: ChartDatumDetails \| null) => void` |  | 悬停或聚焦到某个数据时通知；收起时为 null。同一个数据不重复通知。 |
| `onDatumPress` | `(details: ChartDatumDetails) => void` |  | 指针点击、Enter 或 Space 按在某个数据上时通知。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `hidden-series-change` | `ChartHiddenSeriesChangeDetails` | 阶段的显隐变了；detail 为 `{ hiddenSeries: string[] }` |
| `active-key-change` | `ChartActiveKeyChangeDetails` | 指针或键盘换了激活的阶段；detail 为 `{ activeKey }`，收起时为 null |
| `datum-active` | `ChartDatumDetails` | 悬停或聚焦到某个阶段；detail 为阶段详情，收起时为 null |
| `datum-press` | `ChartDatumDetails` | 指针点击、Enter 或 Space 按在某个阶段上；detail 为阶段详情 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhFunnelChartRoot` | `default` | `FunnelChartRootSlotProps` | 自行摆放部件；不写时铺开缺省结构：视口（绘图区与空态）、提示框。 |
| `XhFunnelChartRoot` | `caption` | — | 缺省结构里的标题内容。 |
| `XhFunnelChartRoot` | `tooltip` | `FunnelChartTooltipSlotProps` | 缺省结构里的提示框内容。 |
| `XhFunnelChartRoot` | `empty` | — | 缺省结构里的空态内容。 |
| `XhFunnelChartTooltip` | `default` | `FunnelChartTooltipSlotProps` |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhFunnelChartRoot` | `caption` | `ReactNode` |  | 缺省结构里的标题内容。 |
| `XhFunnelChartRoot` | `renderTooltip` | `(props: FunnelChartTooltipSlotProps) => ReactNode` |  | 缺省结构里的提示框内容。 |
| `XhFunnelChartRoot` | `empty` | `ReactNode` |  | 缺省结构里的空态内容。 |
| `XhFunnelChartRoot` | `children` | `SlotChildren<FunnelChartRootSlotProps>` |  | 自行摆放部件；不写时铺开缺省结构：视口（绘图区与空态）、提示框。 |
| `XhFunnelChartTooltip` | `children` | `SlotChildren<FunnelChartTooltipSlotProps>` |  | 替换缺省内容；函数式 children 拿到激活的阶段与缺省的内容模型。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'error'（条件成立时才出现） |
| `tooltip` | 'visible' \| 'hidden' |
| `empty` | 'loading'（条件成立时才出现） |

以下名称仅用于内部状态机。

**状态**：`idle`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `model` | `FunnelModel` | 管线产物：阶段、布局、场景与无障碍模型。 |
| `scene` | `Scene` | 要画的场景；尚未测量时为空场景。 |
| `overlay` | `FunnelOverlay` | 前景层：焦点环画在阶段之上。 |
| `measured` | `boolean` | 视口尚未测量（服务端与首帧）。 |
| `empty` | `boolean` | 没有可画的阶段。 |
| `active` | `ChartDatumDetails \| null` | 激活的阶段；没有时为 null。 |
| `tooltip` | `FunnelTooltipModel \| null` | 提示框内容：从没露过面时为 null；收起后留着上一回的内容供退场淡出，露不露看 getTooltipProps 的 data-state。 |
| `summary` | `string` |  |
| `table` | `TableModel` | 数据表模型：阶段名、数值、相对上一阶段、相对第一阶段四列。 |
| `emptyText` | `string` |  |
| `tableCaption` | `string` |  |
| `activeKey` | `ChartKey \| null` |  |
| `hiddenSeries` | `string[]` |  |
| `toggleSeries` | `(id: string) => void` | 切换某个阶段的显隐：隐藏的阶段不画，转化率跳过它重算。 |
| `setFocusedDatum` | `(ref: { seriesId: string, index: number } \| null) => void` | 移动键盘锚点：只改锚点，不移动 DOM 焦点，也不派发回调。 |
| `markTag` | `(mark: Mark) => FunnelMarkTag` |  |
| `getRootProps` | `() => T['element']` |  |
| `getCaptionProps` | `() => T['element']` |  |
| `getViewportProps` | `() => T['element']` |  |
| `getPlotProps` | `() => T['element']` |  |
| `getMarkProps` | `(mark: Mark) => T['element']` |  |
| `getTooltipProps` | `() => T['element']` |  |
| `getTooltipHeaderProps` | `() => T['element']` |  |
| `getTooltipRowProps` | `(row: FunnelTooltipRow) => T['element']` |  |
| `getTooltipSwatchProps` | `(row: FunnelTooltipRow) => T['element']` |  |
| `getTooltipValueProps` | `(row: FunnelTooltipRow) => T['element']` |  |
| `getTooltipNameProps` | `(row: FunnelTooltipRow) => T['element']` |  |
| `getEmptyProps` | `() => T['element']` |  |
| `getSummaryProps` | `() => T['element']` |  |
| `getTableRegionProps` | `() => T['element']` | 数据表的视觉隐藏区域：块级、1px、裁掉，表格放在里面；隐藏不写在表格上，表格的高度收不住。 |
| `getTableProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[工具栏（Toolbar）模式](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

漏斗图没有图例，也没有工具栏。绘图区是 `role="graphics-document"` 的图形文档，不是工具栏：它也只占一个 Tab 位、进去后用方向键在数据之间走，这一套约定借自工具栏模式。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | 总是 | 绘图区只占一个 Tab 位：焦点落到锚点阶段，首次为第一阶段 |
| `ArrowDown` / `ArrowRight` | 焦点在绘图区 | 下一阶段；金字塔里由 ArrowUp 承担；已在最后一个则原地不动 |
| `ArrowUp` / `ArrowLeft` | 焦点在绘图区 | 上一阶段；金字塔里由 ArrowDown 承担 |
| `Home` | 焦点在绘图区 | 第一阶段 |
| `End` | 焦点在绘图区 | 最后一个阶段 |
| `PageUp` / `PageDown` | 焦点在绘图区 | 跨 10% 的阶段，至少 1 个 |
| `Enter` / `Space` | 焦点在绘图区 | 报告聚焦的阶段（onDatumPress） |
| `Escape` | 提示框显示着 | 收起提示框，焦点留在原处；按键不拦截，外层浮层的关闭仍归它自己 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-busy` | 'true'（条件成立时才出现） |
| `plot` | `aria-describedby` | `summary` 部件的 id |
| `plot` | `aria-roledescription` | translations.chartRoleDescription |
| `plot` | `role` | 'graphics-document' |
| `tooltip` | `aria-hidden` | 'true' |
| `mark` | `aria-hidden` | 'true' |

- 共用的根、绘图区与数据表规则见[图表共用约定](../guide/charts#无障碍)。
- 每个阶段是 `role="graphics-symbol"`，名称缺省形如「阶段名, 数值, 相对上一阶段的转化率」。
- 阶段标签与转化率 `aria-hidden`：它们的内容已在阶段的名称里。
- 摘要写阶段数、首尾两个阶段、从头到尾的转化率与流失最多的一步；数据表四列是阶段名、数值、相对上一阶段与相对第一阶段（列名取 `nameLabel`、`valueLabel`、`previousLabel`、`firstLabel`）。
- 颜色不承载身份：阶段名写在阶段上，次序由位置表达。

## 样式参考

### 皮肤

`@xihan-ui/styles/funnel-chart.css` 按 `[data-scope="funnel-chart"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-funnel-chart` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-palette` | props.palette |
| `root` | `data-state` | 'error'（条件成立时才出现） |
| `root` | `data-xh-chart-part` | 'root' |
| `caption` | `data-xh-chart-part` | 'caption' |
| `viewport` | `data-xh-chart-part` | 'viewport' |
| `plot` | `data-xh-chart-part` | 'plot' |
| `tooltip` | `data-placement` | 'top' \| 'bottom'-'right' \| 'left'（条件成立时才出现） |
| `tooltip` | `data-state` | 'visible' \| 'hidden' |
| `tooltip` | `data-xh-chart-part` | 'tooltip' |
| `tooltip-header` | `data-xh-chart-part` | 'tooltip-header' |
| `tooltip-row` | `data-xh-chart-part` | 'tooltip-row' |
| `tooltip-swatch` | `data-stop` | 'low' \| 'high'（条件成立时才出现） |
| `tooltip-swatch` | `data-xh-chart-part` | 'tooltip-swatch' |
| `tooltip-value` | `data-xh-chart-part` | 'tooltip-value' |
| `tooltip-name` | `data-xh-chart-part` | 'tooltip-name' |
| `empty` | `data-loading` | ''（条件成立时才出现） |
| `empty` | `data-state` | 'loading'（条件成立时才出现） |
| `empty` | `data-xh-chart-part` | 'empty' |
| `empty` | `data-xh-loading-ring` | '' |
| `mark` | `data-dimmed` | ''（条件成立时才出现） |
| `mark` | `data-placement` | 'inside' \| 'outside'（条件成立时才出现） |
| `mark` | `data-xh-chart-part` | 'focus-ring'（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-funnel-chart-empty-gap` | `empty` | `gap` | `state=loading` | `--xh-space-2` | funnel-chart 的 empty 部件 gap 覆盖槽。 |
| `--xh-funnel-chart-gap` | `root` | `gap` | `default` | `--xh-space-3` | funnel-chart 的 root 部件 gap 覆盖槽。 |
| `--xh-funnel-chart-h` | `viewport` | `block-size` | `default` | `--xh-chart-height` | funnel-chart 的 viewport 部件 block-size 覆盖槽。 |
| `--xh-funnel-chart-stage-gap` | `root` | `--xh-_chart-metric-gap` | `default` | `--xh-chart-gap` | funnel-chart 的 root 部件 --xh-_chart-metric-gap 覆盖槽。 |
| `--xh-funnel-chart-tooltip-gap` | `tooltip` | `gap` | `default` | `--xh-space-1` | funnel-chart 的 tooltip 部件 gap 覆盖槽。 |
| `--xh-funnel-chart-tooltip-px` | `tooltip` | `padding-inline` | `default` | `--xh-surface-pad-sm` | funnel-chart 的 tooltip 部件 padding-inline 覆盖槽。 |
| `--xh-funnel-chart-tooltip-py` | `tooltip` | `padding-block` | `default` | `--xh-surface-pad-sm` | funnel-chart 的 tooltip 部件 padding-block 覆盖槽。 |
| `--xh-funnel-chart-tooltip-radius` | `tooltip` | `border-radius` | `default` | `--xh-shape-overlay` | funnel-chart 的 tooltip 部件 border-radius 覆盖槽。 |
| `--xh-funnel-chart-tooltip-row-gap` | `tooltip-row` | `gap` | `default` | `--xh-space-2` | funnel-chart 的 tooltip-row 部件 gap 覆盖槽。 |
| `--xh-funnel-chart-tooltip-shadow` | `tooltip` | `box-shadow` | `default` | `--xh-material-frosted-shadow` | funnel-chart 的 tooltip 部件 box-shadow 覆盖槽。 |
| `--xh-funnel-chart-tooltip-swatch-radius` | `tooltip-swatch` | `border-radius` | `default` | `--xh-shape-inset` | funnel-chart 的 tooltip-swatch 部件 border-radius 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态 · 出现（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-fade-in` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`background-color` · `border-color` · `opacity` · `visibility` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。

- 绘图区不随文字方向镜像：`align="start"` 始终靠左缘，转化率在左、外侧标签在右。
