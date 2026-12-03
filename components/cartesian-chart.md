来源：https://ui.docs.xihanfun.com/components/cartesian-chart

# CartesianChart 直角坐标图 `new`

在直角坐标系里画柱、折线、散点、K 线与箱线：一根自变量轴（类目、数值或时间），一根数值轴，任意多个系列共用这两根轴。柱状图、条形图、分组与堆叠柱、折线、面积与堆叠面积、散点与气泡、K 线、箱线都是它的不同配置，不是不同的组件。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/cartesian-chart" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/cartesian-chart.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/cartesian-chart" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/cartesian-chart" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/cartesian-chart.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一个柱系列：x 取类目字段，y 取数值字段，悬停或用方向键逐个查看

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const sales = [
  { month: "一月", amount: 1204 },
  { month: "二月", amount: 986 },
  { month: "三月", amount: 1530 },
  { month: "四月", amount: 1382 },
  { month: "五月", amount: 1745 },
  { month: "六月", amount: 1618 },
];
</script>

<template>
  <!-- 不写默认插槽即铺开缺省结构：视口与绘图区、提示框、空态；一个系列时不出图例 -->
  <XhCartesianChartRoot
    :data="sales"
    :series="[{ mark: 'bar', x: 'month', y: 'amount', name: '销售额' }]"
  >
    <template #caption>月度销售额</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const sales = [
  { month: "一月", amount: 1204 },
  { month: "二月", amount: 986 },
  { month: "三月", amount: 1530 },
  { month: "四月", amount: 1382 },
  { month: "五月", amount: 1745 },
  { month: "六月", amount: 1618 },
];

export default function Demo(): ReactNode {
  return (
    // 不写 children 即铺开缺省结构：视口与绘图区、提示框、空态；一个系列时不出图例
    <XhCartesianChartRoot
      data={sales}
      series={[{ mark: "bar", x: "month", y: "amount", name: "销售额" }]}
      caption="月度销售额"
    />
  );
}
```

```html
<!-- 元素只认作者写的外壳：网格、坐标轴、柱与图例项由它按数据生成进 plot 与 legend -->
<!-- 宿主元素缺省是行内元素，放进 flex / grid 时给它一个宽度，图才铺得开 -->
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-basic">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">月度销售额</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  // 数据与系列是数组，只走 property
  const chart = document.getElementById("cartesian-chart-basic");
  chart.data = [
    { month: "一月", amount: 1204 },
    { month: "二月", amount: 986 },
    { month: "三月", amount: 1530 },
    { month: "四月", amount: 1382 },
    { month: "五月", amount: 1745 },
    { month: "六月", amount: 1618 },
  ];
  chart.series = [{ mark: "bar", x: "month", y: "amount", name: "销售额" }];
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="cartesian-chart"`：**`root`** · `caption` · `legend` · `legend-item` · `legend-swatch` · `legend-label` · `legend-scale` · `legend-scale-name` · `legend-scale-bar` · `legend-scale-value` · **`viewport`** · `underlay` · `canvas` · **`plot`** · `defs` · `pattern` · `pattern-line` · `clip-path` · `clip-rect` · `grid` · `grid-line` · `axis` · `axis-line` · `tick` · `tick-label` · `axis-title` · `series` · `bar` · `stem` · `connector` · `candle` · `wick` · `box` · `whisker` · `median` · `outlier` · `line` · `area-fill` · `dot` · `point` · `data-label` · `total-label` · `end-label` · `leader-line` · `annotation` · `annotation-label` · `brush` · `crosshair` · `focus-ring` · `tooltip` · `tooltip-header` · `tooltip-row` · `tooltip-swatch` · `tooltip-value` · `tooltip-name` · `empty` · `zoom-slider` · `zoom-track` · `zoom-window` · `zoom-handle` · `zoom-preview` · `zoom-preview-line` · `summary` · `table-region` · `table`

## 示例

### 多系列折线

三条折线共用坐标轴，图例点一下隐藏或恢复一个系列，其余系列颜色不变

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const visits = [
  { month: "1月", web: 820, ios: 540, android: 610 },
  { month: "2月", web: 760, ios: 580, android: 650 },
  { month: "3月", web: 910, ios: 640, android: 720 },
  { month: "4月", web: 880, ios: 700, android: 760 },
  { month: "5月", web: 950, ios: 760, android: 840 },
  { month: "6月", web: 1010, ios: 830, android: 900 },
  { month: "7月", web: 970, ios: 880, android: 960 },
  { month: "8月", web: 1040, ios: 920, android: 1010 },
];

// 系列的 id 缺省取 y 的字段名；name 是图例与提示框里的字
const series = [
  { mark: "line", x: "month", y: "web", name: "网页" },
  { mark: "line", x: "month", y: "ios", name: "iOS" },
  { mark: "line", x: "month", y: "android", name: "Android" },
] as const;
</script>

<template>
  <XhCartesianChartRoot :data="visits" :series="series">
    <template #caption>各端月活跃用户（千人）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const visits = [
  { month: "1月", web: 820, ios: 540, android: 610 },
  { month: "2月", web: 760, ios: 580, android: 650 },
  { month: "3月", web: 910, ios: 640, android: 720 },
  { month: "4月", web: 880, ios: 700, android: 760 },
  { month: "5月", web: 950, ios: 760, android: 840 },
  { month: "6月", web: 1010, ios: 830, android: 900 },
  { month: "7月", web: 970, ios: 880, android: 960 },
  { month: "8月", web: 1040, ios: 920, android: 1010 },
];

// 系列的 id 缺省取 y 的字段名；name 是图例与提示框里的字
const series = [
  { mark: "line", x: "month", y: "web", name: "网页" },
  { mark: "line", x: "month", y: "ios", name: "iOS" },
  { mark: "line", x: "month", y: "android", name: "Android" },
] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={visits} series={series} caption="各端月活跃用户（千人）" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-lines">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各端月活跃用户（千人）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-lines");
  chart.data = [
    { month: "1月", web: 820, ios: 540, android: 610 },
    { month: "2月", web: 760, ios: 580, android: 650 },
    { month: "3月", web: 910, ios: 640, android: 720 },
    { month: "4月", web: 880, ios: 700, android: 760 },
    { month: "5月", web: 950, ios: 760, android: 840 },
    { month: "6月", web: 1010, ios: 830, android: 900 },
    { month: "7月", web: 970, ios: 880, android: 960 },
    { month: "8月", web: 1040, ios: 920, android: 1010 },
  ];
  // 系列的 id 缺省取 y 的字段名；name 是图例与提示框里的字
  chart.series = [
    { mark: "line", x: "month", y: "web", name: "网页" },
    { mark: "line", x: "month", y: "ios", name: "iOS" },
    { mark: "line", x: "month", y: "android", name: "Android" },
  ];
</script>
```

### 堆叠柱

同一个 stack 名的柱系列首尾相接，柱高是各部分之和，相邻两段之间留一道表面缝

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const revenue = [
  { quarter: "一季度", online: 320, store: 210, partner: 90 },
  { quarter: "二季度", online: 380, store: 190, partner: 120 },
  { quarter: "三季度", online: 410, store: 230, partner: 140 },
  { quarter: "四季度", online: 520, store: 260, partner: 180 },
];

// 三个系列写同一个 stack 名即堆叠；图例次序即自下而上的次序
const series = [
  { mark: "bar", x: "quarter", y: "online", name: "线上", stack: "channel" },
  { mark: "bar", x: "quarter", y: "store", name: "门店", stack: "channel" },
  { mark: "bar", x: "quarter", y: "partner", name: "分销", stack: "channel" },
] as const;
</script>

<template>
  <XhCartesianChartRoot :data="revenue" :series="series">
    <template #caption>各渠道季度营收（万元）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const revenue = [
  { quarter: "一季度", online: 320, store: 210, partner: 90 },
  { quarter: "二季度", online: 380, store: 190, partner: 120 },
  { quarter: "三季度", online: 410, store: 230, partner: 140 },
  { quarter: "四季度", online: 520, store: 260, partner: 180 },
];

// 三个系列写同一个 stack 名即堆叠；图例次序即自下而上的次序
const series = [
  { mark: "bar", x: "quarter", y: "online", name: "线上", stack: "channel" },
  { mark: "bar", x: "quarter", y: "store", name: "门店", stack: "channel" },
  { mark: "bar", x: "quarter", y: "partner", name: "分销", stack: "channel" },
] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={revenue} series={series} caption="各渠道季度营收（万元）" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-stack">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各渠道季度营收（万元）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-stack");
  chart.data = [
    { quarter: "一季度", online: 320, store: 210, partner: 90 },
    { quarter: "二季度", online: 380, store: 190, partner: 120 },
    { quarter: "三季度", online: 410, store: 230, partner: 140 },
    { quarter: "四季度", online: 520, store: 260, partner: 180 },
  ];
  // 三个系列写同一个 stack 名即堆叠；图例次序即自下而上的次序
  chart.series = [
    { mark: "bar", x: "quarter", y: "online", name: "线上", stack: "channel" },
    { mark: "bar", x: "quarter", y: "store", name: "门店", stack: "channel" },
    { mark: "bar", x: "quarter", y: "partner", name: "分销", stack: "channel" },
  ];
</script>
```

### 横向条形图

orientation="horizontal" 把整张图转置：类目名竖排可以读全，数值横向延伸

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 条形图的次序就是阅读次序：先按数值排好再交给组件，组件不排序
const tickets = [
  { team: "支付与结算平台", count: 184 },
  { team: "会员与营销中心", count: 152 },
  { team: "订单履约服务", count: 131 },
  { team: "商品与库存系统", count: 97 },
  { team: "客服工作台", count: 64 },
];
</script>

<template>
  <XhCartesianChartRoot
    :data="tickets"
    :series="[{ mark: 'bar', x: 'team', y: 'count', name: '工单数' }]"
    orientation="horizontal"
  >
    <template #caption>本月各团队工单数</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 条形图的次序就是阅读次序：先按数值排好再交给组件，组件不排序
const tickets = [
  { team: "支付与结算平台", count: 184 },
  { team: "会员与营销中心", count: 152 },
  { team: "订单履约服务", count: 131 },
  { team: "商品与库存系统", count: 97 },
  { team: "客服工作台", count: 64 },
];

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={tickets}
      series={[{ mark: "bar", x: "team", y: "count", name: "工单数" }]}
      orientation="horizontal"
      caption="本月各团队工单数"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-horizontal" orientation="horizontal">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">本月各团队工单数</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-horizontal");
  // 条形图的次序就是阅读次序：先按数值排好再交给组件，组件不排序
  chart.data = [
    { team: "支付与结算平台", count: 184 },
    { team: "会员与营销中心", count: 152 },
    { team: "订单履约服务", count: 131 },
    { team: "商品与库存系统", count: 97 },
    { team: "客服工作台", count: 64 },
  ];
  chart.series = [{ mark: "bar", x: "team", y: "count", name: "工单数" }];
</script>
```

### 百分比堆叠面积

stackOffset: 'expand' 把每个键归一到 100%，看的是构成随时间的变化而不是总量

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const sources = [
  { month: "1月", search: 420, direct: 260, social: 110, ads: 90 },
  { month: "2月", search: 400, direct: 270, social: 140, ads: 100 },
  { month: "3月", search: 390, direct: 250, social: 180, ads: 120 },
  { month: "4月", search: 370, direct: 260, social: 220, ads: 130 },
  { month: "5月", search: 350, direct: 250, social: 260, ads: 150 },
  { month: "6月", search: 330, direct: 240, social: 300, ads: 160 },
];

// 折线写 area 即铺面积，同一个 stack 名即堆叠；数值轴随之换成百分比
const share = { area: true, stack: "source", stackOffset: "expand" } as const;
const series = [
  { mark: "line", x: "month", y: "search", name: "搜索", ...share },
  { mark: "line", x: "month", y: "direct", name: "直接访问", ...share },
  { mark: "line", x: "month", y: "social", name: "社交", ...share },
  { mark: "line", x: "month", y: "ads", name: "广告", ...share },
] as const;
</script>

<template>
  <XhCartesianChartRoot :data="sources" :series="series">
    <template #caption>访问来源构成</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const sources = [
  { month: "1月", search: 420, direct: 260, social: 110, ads: 90 },
  { month: "2月", search: 400, direct: 270, social: 140, ads: 100 },
  { month: "3月", search: 390, direct: 250, social: 180, ads: 120 },
  { month: "4月", search: 370, direct: 260, social: 220, ads: 130 },
  { month: "5月", search: 350, direct: 250, social: 260, ads: 150 },
  { month: "6月", search: 330, direct: 240, social: 300, ads: 160 },
];

// 折线写 area 即铺面积，同一个 stack 名即堆叠；数值轴随之换成百分比
const share = { area: true, stack: "source", stackOffset: "expand" } as const;
const series = [
  { mark: "line", x: "month", y: "search", name: "搜索", ...share },
  { mark: "line", x: "month", y: "direct", name: "直接访问", ...share },
  { mark: "line", x: "month", y: "social", name: "社交", ...share },
  { mark: "line", x: "month", y: "ads", name: "广告", ...share },
] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={sources} series={series} caption="访问来源构成" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-share">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">访问来源构成</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-share");
  chart.data = [
    { month: "1月", search: 420, direct: 260, social: 110, ads: 90 },
    { month: "2月", search: 400, direct: 270, social: 140, ads: 100 },
    { month: "3月", search: 390, direct: 250, social: 180, ads: 120 },
    { month: "4月", search: 370, direct: 260, social: 220, ads: 130 },
    { month: "5月", search: 350, direct: 250, social: 260, ads: 150 },
    { month: "6月", search: 330, direct: 240, social: 300, ads: 160 },
  ];
  // 折线写 area 即铺面积，同一个 stack 名即堆叠；数值轴随之换成百分比
  const share = { area: true, stack: "source", stackOffset: "expand" };
  chart.series = [
    { mark: "line", x: "month", y: "search", name: "搜索", ...share },
    { mark: "line", x: "month", y: "direct", name: "直接访问", ...share },
    { mark: "line", x: "month", y: "social", name: "社交", ...share },
    { mark: "line", x: "month", y: "ads", name: "广告", ...share },
  ];
</script>
```

### 时间轴

自变量给 Date，横轴换成时间比例尺：刻度按日期取整，间隔不均的日期按真实间距排开

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 两个月的日订单量，由日序号算出，每次打开都长一样
const orders = Array.from({ length: 61 }, (_, i) => ({
  date: new Date(2026, 6, 1 + i),
  count: Math.round(420 + i * 3 + Math.sin(i / 5) * 40 + Math.cos(i / 11) * 25),
}));

// monotone 平滑且不越过数据点，不会画出数据里没有的峰谷
const series = [{ mark: "line", x: "date", y: "count", name: "订单量", curve: "monotone", area: true }] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="orders"
    :series="series"
    :x-axis="{ format: { month: 'numeric', day: 'numeric' } }"
  >
    <template #caption>日订单量</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 两个月的日订单量，由日序号算出，每次打开都长一样
const orders = Array.from({ length: 61 }, (_, i) => ({
  date: new Date(2026, 6, 1 + i),
  count: Math.round(420 + i * 3 + Math.sin(i / 5) * 40 + Math.cos(i / 11) * 25),
}));

// monotone 平滑且不越过数据点，不会画出数据里没有的峰谷
const series = [{ mark: "line", x: "date", y: "count", name: "订单量", curve: "monotone", area: true }] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={orders}
      series={series}
      xAxis={{ format: { month: "numeric", day: "numeric" } }}
      caption="日订单量"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-time">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">日订单量</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-time");
  // 两个月的日订单量，由日序号算出，每次打开都长一样
  chart.data = Array.from({ length: 61 }, (_, i) => ({
    date: new Date(2026, 6, 1 + i),
    count: Math.round(420 + i * 3 + Math.sin(i / 5) * 40 + Math.cos(i / 11) * 25),
  }));
  // monotone 平滑且不越过数据点，不会画出数据里没有的峰谷
  chart.series = [{ mark: "line", x: "date", y: "count", name: "订单量", curve: "monotone", area: true }];
  chart.xAxis = { format: { month: "numeric", day: "numeric" } };
</script>
```

### 语义系列

颜色本身带好坏含义时写 tone：收入取成功色、支出取危险色，不再按次序取分类色

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const cashflow = [
  { month: "1月", income: 86, expense: 64 },
  { month: "2月", income: 72, expense: 70 },
  { month: "3月", income: 95, expense: 68 },
  { month: "4月", income: 88, expense: 91 },
  { month: "5月", income: 104, expense: 77 },
  { month: "6月", income: 112, expense: 80 },
];

// 同一张图只用一种颜色角色：要么都写 tone，要么都按次序取分类色
const series = [
  { mark: "bar", x: "month", y: "income", name: "收入", tone: "success" },
  { mark: "bar", x: "month", y: "expense", name: "支出", tone: "danger" },
] as const;
</script>

<template>
  <XhCartesianChartRoot :data="cashflow" :series="series">
    <template #caption>月度收支（万元）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const cashflow = [
  { month: "1月", income: 86, expense: 64 },
  { month: "2月", income: 72, expense: 70 },
  { month: "3月", income: 95, expense: 68 },
  { month: "4月", income: 88, expense: 91 },
  { month: "5月", income: 104, expense: 77 },
  { month: "6月", income: 112, expense: 80 },
];

// 同一张图只用一种颜色角色：要么都写 tone，要么都按次序取分类色
const series = [
  { mark: "bar", x: "month", y: "income", name: "收入", tone: "success" },
  { mark: "bar", x: "month", y: "expense", name: "支出", tone: "danger" },
] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={cashflow} series={series} caption="月度收支（万元）" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-tone">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">月度收支（万元）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-tone");
  chart.data = [
    { month: "1月", income: 86, expense: 64 },
    { month: "2月", income: 72, expense: 70 },
    { month: "3月", income: 95, expense: 68 },
    { month: "4月", income: 88, expense: 91 },
    { month: "5月", income: 104, expense: 77 },
    { month: "6月", income: 112, expense: 80 },
  ];
  // 同一张图只用一种颜色角色：要么都写 tone，要么都按次序取分类色
  chart.series = [
    { mark: "bar", x: "month", y: "income", name: "收入", tone: "success" },
    { mark: "bar", x: "month", y: "expense", name: "支出", tone: "danger" },
  ];
</script>
```

### 两张图联动

两个量纲不共用一根 y 轴：两张图接到同一个受控的 activeKey，在同一个键上一起指示

```vue
<script setup lang="ts">
import type { ChartKey } from "@xihan-ui/headless";
import { XhCartesianChartRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const weeks = [
  { week: "第 1 周", orders: 1320, rate: 0.031 },
  { week: "第 2 周", orders: 1485, rate: 0.034 },
  { week: "第 3 周", orders: 1610, rate: 0.029 },
  { week: "第 4 周", orders: 1540, rate: 0.036 },
  { week: "第 5 周", orders: 1790, rate: 0.041 },
  { week: "第 6 周", orders: 1720, rate: 0.038 },
];

// 任一张图上的指针或键盘换了键，另一张跟着显示十字准线与提示框
const activeKey = ref<ChartKey | null>(null);
</script>

<template>
  <div :style="{ display: 'grid', gap: 'var(--xh-space-6)', width: '100%' }">
    <XhCartesianChartRoot
      v-model:active-key="activeKey"
      :data="weeks"
      :series="[{ mark: 'bar', x: 'week', y: 'orders', name: '订单量' }]"
    >
      <template #caption>周订单量</template>
    </XhCartesianChartRoot>
    <XhCartesianChartRoot
      v-model:active-key="activeKey"
      :data="weeks"
      :series="[{ mark: 'line', x: 'week', y: 'rate', name: '转化率' }]"
      :y-axis="{ format: { style: 'percent', precision: { type: 'fixed', digits: 1 } } }"
    >
      <template #caption>周转化率</template>
    </XhCartesianChartRoot>
  </div>
</template>
```

```tsx
import type { ChartKey } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";
import { useState } from "react";

const weeks = [
  { week: "第 1 周", orders: 1320, rate: 0.031 },
  { week: "第 2 周", orders: 1485, rate: 0.034 },
  { week: "第 3 周", orders: 1610, rate: 0.029 },
  { week: "第 4 周", orders: 1540, rate: 0.036 },
  { week: "第 5 周", orders: 1790, rate: 0.041 },
  { week: "第 6 周", orders: 1720, rate: 0.038 },
];

export default function Demo(): ReactNode {
  // 任一张图上的指针或键盘换了键，另一张跟着显示十字准线与提示框
  const [activeKey, setActiveKey] = useState<ChartKey | null>(null);
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-6)", width: "100%" }}>
      <XhCartesianChartRoot
        activeKey={activeKey}
        onActiveKeyChange={details => setActiveKey(details.activeKey)}
        data={weeks}
        series={[{ mark: "bar", x: "week", y: "orders", name: "订单量" }]}
        caption="周订单量"
      />
      <XhCartesianChartRoot
        activeKey={activeKey}
        onActiveKeyChange={details => setActiveKey(details.activeKey)}
        data={weeks}
        series={[{ mark: "line", x: "week", y: "rate", name: "转化率" }]}
        yAxis={{ format: { style: "percent", precision: { type: "fixed", digits: 1 } } }}
        caption="周转化率"
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-6); width: 100%">
  <xh-cartesian-chart id="cartesian-chart-linked-orders">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">周订单量</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
  <xh-cartesian-chart id="cartesian-chart-linked-rate">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">周转化率</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const weeks = [
    { week: "第 1 周", orders: 1320, rate: 0.031 },
    { week: "第 2 周", orders: 1485, rate: 0.034 },
    { week: "第 3 周", orders: 1610, rate: 0.029 },
    { week: "第 4 周", orders: 1540, rate: 0.036 },
    { week: "第 5 周", orders: 1790, rate: 0.041 },
    { week: "第 6 周", orders: 1720, rate: 0.038 },
  ];
  const orders = document.getElementById("cartesian-chart-linked-orders");
  const rate = document.getElementById("cartesian-chart-linked-rate");
  orders.data = weeks;
  orders.series = [{ mark: "bar", x: "week", y: "orders", name: "订单量" }];
  rate.data = weeks;
  rate.series = [{ mark: "line", x: "week", y: "rate", name: "转化率" }];
  rate.yAxis = { format: { style: "percent", precision: { type: "fixed", digits: 1 } } };

  // 任一张图上的指针或键盘换了键，另一张跟着显示十字准线与提示框
  for (const chart of [orders, rate]) {
    chart.addEventListener("active-key-change", (event) => {
      orders.activeKey = event.detail.activeKey;
      rate.activeKey = event.detail.activeKey;
    });
  }
</script>
```

### 数据更新

换一组数据时柱从当前高度走到新高度，柱端的数随之滚动；关掉动画后直接画终态

```vue
<script setup lang="ts">
import { XhButton, XhCartesianChartRoot, XhSwitch } from "@xihan-ui/vue";
import { computed, ref } from "vue";

const months = ["一月", "二月", "三月", "四月", "五月", "六月"];
const years = [
  { year: 2024, online: [82, 96, 110, 104, 128, 140], store: [64, 70, 66, 72, 80, 78] },
  { year: 2025, online: [120, 132, 118, 150, 162, 176], store: [70, 62, 74, 68, 76, 82] },
  { year: 2026, online: [150, 144, 170, 186, 172, 204], store: [58, 66, 60, 54, 62, 70] },
];

const index = ref(0);
const animated = ref(true);
const current = computed(() => years[index.value]!);
// 同一批月份、不同的数：柱按月份对上，原地伸缩
const data = computed(() => months.map((month, i) => ({
  month,
  online: current.value.online[i],
  store: current.value.store[i],
})));
</script>

<template>
  <div :style="{ display: 'grid', gap: 'var(--xh-space-4)', width: '100%' }">
    <div :style="{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--xh-space-4)' }">
      <XhButton @click="index = (index + 1) % years.length">
        换一组数据
      </XhButton>
      <label :style="{ display: 'flex', alignItems: 'center', gap: 'var(--xh-space-2)' }">
        <XhSwitch v-model:checked="animated" />
        动画
      </label>
    </div>
    <XhCartesianChartRoot
      :data="data"
      :series="[
        { mark: 'bar', x: 'month', y: 'online', name: '线上', labels: 'end' },
        { mark: 'bar', x: 'month', y: 'store', name: '门店', labels: 'end' },
      ]"
      :animated="animated"
    >
      <template #caption>
        {{ current.year }} 年上半年销售额（万元）
      </template>
    </XhCartesianChartRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhCartesianChartRoot, XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

const months = ["一月", "二月", "三月", "四月", "五月", "六月"];
const years = [
  { year: 2024, online: [82, 96, 110, 104, 128, 140], store: [64, 70, 66, 72, 80, 78] },
  { year: 2025, online: [120, 132, 118, 150, 162, 176], store: [70, 62, 74, 68, 76, 82] },
  { year: 2026, online: [150, 144, 170, 186, 172, 204], store: [58, 66, 60, 54, 62, 70] },
];

const series = [
  { mark: "bar", x: "month", y: "online", name: "线上", labels: "end" },
  { mark: "bar", x: "month", y: "store", name: "门店", labels: "end" },
] as const;

export default function Demo(): ReactNode {
  const [index, setIndex] = useState(0);
  const [animated, setAnimated] = useState(true);
  const current = years[index]!;
  // 同一批月份、不同的数：柱按月份对上，原地伸缩
  const data = months.map((month, i) => ({ month, online: current.online[i], store: current.store[i] }));

  return (
    <div style={{ display: "grid", gap: "var(--xh-space-4)", width: "100%" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--xh-space-4)" }}>
        <XhButton onClick={() => setIndex(i => (i + 1) % years.length)}>换一组数据</XhButton>
        <label style={{ display: "flex", alignItems: "center", gap: "var(--xh-space-2)" }}>
          <XhSwitch checked={animated} onCheckedChange={details => setAnimated(details.checked)} />
          动画
        </label>
      </div>
      <XhCartesianChartRoot
        data={data}
        series={series}
        animated={animated}
        caption={`${current.year} 年上半年销售额（万元）`}
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4); width: 100%">
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-4)">
    <xh-button id="cartesian-chart-transition-next">
      <button data-xh-part="root">换一组数据</button>
    </xh-button>
    <label style="display: flex; align-items: center; gap: var(--xh-space-2)">
      <xh-switch id="cartesian-chart-transition-animated" default-checked>
        <button data-xh-part="root">
          <span data-xh-part="thumb"></span>
        </button>
      </xh-switch>
      动画
    </label>
  </div>
  <xh-cartesian-chart id="cartesian-chart-transition">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption"></figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-transition");
  // 部件的 id 归元素管（接线时换成它生成的那个），标题按部件取
  const caption = chart.querySelector('[data-xh-part="caption"]');
  const months = ["一月", "二月", "三月", "四月", "五月", "六月"];
  const years = [
    { year: 2024, online: [82, 96, 110, 104, 128, 140], store: [64, 70, 66, 72, 80, 78] },
    { year: 2025, online: [120, 132, 118, 150, 162, 176], store: [70, 62, 74, 68, 76, 82] },
    { year: 2026, online: [150, 144, 170, 186, 172, 204], store: [58, 66, 60, 54, 62, 70] },
  ];
  let index = 0;

  // 同一批月份、不同的数：柱按月份对上，原地伸缩
  function show() {
    const current = years[index];
    caption.textContent = `${current.year} 年上半年销售额（万元）`;
    chart.data = months.map((month, i) => ({ month, online: current.online[i], store: current.store[i] }));
  }

  chart.series = [
    { mark: "bar", x: "month", y: "online", name: "线上", labels: "end" },
    { mark: "bar", x: "month", y: "store", name: "门店", labels: "end" },
  ];
  show();
  document.getElementById("cartesian-chart-transition-next").addEventListener("click", () => {
    index = (index + 1) % years.length;
    show();
  });
  document.getElementById("cartesian-chart-transition-animated").addEventListener("checked-change", (event) => {
    chart.animated = event.detail.checked;
  });
</script>
```

### 数据标签与合计

labels="inside" 把每一段的数写在柱内，totals 在整叠外侧写合计；段太矮放不下时不写

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const quarters = [
  { quarter: "一季度", online: 42, store: 28, partner: 15 },
  { quarter: "二季度", online: 51, store: 26, partner: 18 },
  { quarter: "三季度", online: 48, store: 31, partner: 9 },
  { quarter: "四季度", online: 63, store: 34, partner: 21 },
];
</script>

<template>
  <XhCartesianChartRoot
    :data="quarters"
    :series="[
      { mark: 'bar', x: 'quarter', y: 'online', name: '线上', stack: 'sales', labels: 'inside' },
      { mark: 'bar', x: 'quarter', y: 'store', name: '门店', stack: 'sales', labels: 'inside' },
      { mark: 'bar', x: 'quarter', y: 'partner', name: '渠道', stack: 'sales', labels: 'inside' },
    ]"
    totals
  >
    <template #caption>各季度销售额（万元）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const quarters = [
  { quarter: "一季度", online: 42, store: 28, partner: 15 },
  { quarter: "二季度", online: 51, store: 26, partner: 18 },
  { quarter: "三季度", online: 48, store: 31, partner: 9 },
  { quarter: "四季度", online: 63, store: 34, partner: 21 },
];

const series = [
  { mark: "bar", x: "quarter", y: "online", name: "线上", stack: "sales", labels: "inside" },
  { mark: "bar", x: "quarter", y: "store", name: "门店", stack: "sales", labels: "inside" },
  { mark: "bar", x: "quarter", y: "partner", name: "渠道", stack: "sales", labels: "inside" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={quarters}
      series={series}
      totals
      caption="各季度销售额（万元）"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-labels" totals>
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各季度销售额（万元）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-labels");
  chart.data = [
    { quarter: "一季度", online: 42, store: 28, partner: 15 },
    { quarter: "二季度", online: 51, store: 26, partner: 18 },
    { quarter: "三季度", online: 48, store: 31, partner: 9 },
    { quarter: "四季度", online: 63, store: 34, partner: 21 },
  ];
  chart.series = [
    { mark: "bar", x: "quarter", y: "online", name: "线上", stack: "sales", labels: "inside" },
    { mark: "bar", x: "quarter", y: "store", name: "门店", stack: "sales", labels: "inside" },
    { mark: "bar", x: "quarter", y: "partner", name: "渠道", stack: "sales", labels: "inside" },
  ];
</script>
```

### 线尾标签

endLabel 把系列名与末值写在线尾，末端挨着时上下推开、用引导线连回线尾；折线不多时读者不用对照图例

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const months = [
  { month: "一月", web: 820, ios: 540, android: 610 },
  { month: "二月", web: 760, ios: 580, android: 650 },
  { month: "三月", web: 910, ios: 640, android: 720 },
  { month: "四月", web: 880, ios: 700, android: 760 },
  { month: "五月", web: 950, ios: 760, android: 840 },
  { month: "六月", web: 1010, ios: 880, android: 900 },
];
</script>

<template>
  <XhCartesianChartRoot
    :data="months"
    :series="[
      { mark: 'line', x: 'month', y: 'web', name: '网页', endLabel: true },
      { mark: 'line', x: 'month', y: 'ios', name: 'iOS', endLabel: true },
      { mark: 'line', x: 'month', y: 'android', name: 'Android', endLabel: true },
    ]"
  >
    <template #caption>各端月活跃用户（千人）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const months = [
  { month: "一月", web: 820, ios: 540, android: 610 },
  { month: "二月", web: 760, ios: 580, android: 650 },
  { month: "三月", web: 910, ios: 640, android: 720 },
  { month: "四月", web: 880, ios: 700, android: 760 },
  { month: "五月", web: 950, ios: 760, android: 840 },
  { month: "六月", web: 1010, ios: 880, android: 900 },
];

const series = [
  { mark: "line", x: "month", y: "web", name: "网页", endLabel: true },
  { mark: "line", x: "month", y: "ios", name: "iOS", endLabel: true },
  { mark: "line", x: "month", y: "android", name: "Android", endLabel: true },
] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={months} series={series} caption="各端月活跃用户（千人）" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-end-label">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各端月活跃用户（千人）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-end-label");
  chart.data = [
    { month: "一月", web: 820, ios: 540, android: 610 },
    { month: "二月", web: 760, ios: 580, android: 650 },
    { month: "三月", web: 910, ios: 640, android: 720 },
    { month: "四月", web: 880, ios: 700, android: 760 },
    { month: "五月", web: 950, ios: 760, android: 840 },
    { month: "六月", web: 1010, ios: 880, android: 900 },
  ];
  chart.series = [
    { mark: "line", x: "month", y: "web", name: "网页", endLabel: true },
    { mark: "line", x: "month", y: "ios", name: "iOS", endLabel: true },
    { mark: "line", x: "month", y: "android", name: "Android", endLabel: true },
  ];
</script>
```

### 纹理

祖先写上 data-xh-chart-patterns，柱改用纹理、折线换线型，图例画成同一副；强制色与打印下总是这样

```vue
<script setup lang="ts">
import { XhCartesianChartRoot, XhSwitch } from "@xihan-ui/vue";
import { ref } from "vue";

const quarters = [
  { quarter: "一季度", online: 42, store: 28, target: 75 },
  { quarter: "二季度", online: 51, store: 26, target: 80 },
  { quarter: "三季度", online: 48, store: 31, target: 85 },
  { quarter: "四季度", online: 63, store: 34, target: 90 },
];
const patterns = ref(true);
</script>

<template>
  <div :style="{ display: 'grid', gap: 'var(--xh-space-4)', width: '100%' }">
    <label :style="{ display: 'flex', alignItems: 'center', gap: 'var(--xh-space-2)' }">
      <XhSwitch v-model:checked="patterns" />
      纹理
    </label>
    <div :data-xh-chart-patterns="patterns ? '' : undefined">
      <XhCartesianChartRoot
        :data="quarters"
        :series="[
          { mark: 'bar', x: 'quarter', y: 'online', name: '线上', stack: 'sales' },
          { mark: 'bar', x: 'quarter', y: 'store', name: '门店', stack: 'sales' },
          { mark: 'line', x: 'quarter', y: 'target', name: '目标' },
        ]"
      >
        <template #caption>
          各渠道季度销售额与目标（万元）
        </template>
      </XhCartesianChartRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot, XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

const quarters = [
  { quarter: "一季度", online: 42, store: 28, target: 75 },
  { quarter: "二季度", online: 51, store: 26, target: 80 },
  { quarter: "三季度", online: 48, store: 31, target: 85 },
  { quarter: "四季度", online: 63, store: 34, target: 90 },
];

const series = [
  { mark: "bar", x: "quarter", y: "online", name: "线上", stack: "sales" },
  { mark: "bar", x: "quarter", y: "store", name: "门店", stack: "sales" },
  { mark: "line", x: "quarter", y: "target", name: "目标" },
] as const;

export default function Demo(): ReactNode {
  const [patterns, setPatterns] = useState(true);

  return (
    <div style={{ display: "grid", gap: "var(--xh-space-4)", width: "100%" }}>
      <label style={{ display: "flex", alignItems: "center", gap: "var(--xh-space-2)" }}>
        <XhSwitch checked={patterns} onCheckedChange={details => setPatterns(details.checked)} />
        纹理
      </label>
      <div data-xh-chart-patterns={patterns ? "" : undefined}>
        <XhCartesianChartRoot data={quarters} series={series} caption="各渠道季度销售额与目标（万元）" />
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4); width: 100%">
  <label style="display: flex; align-items: center; gap: var(--xh-space-2)">
    <xh-switch id="cartesian-chart-patterns-toggle" default-checked>
      <button data-xh-part="root">
        <span data-xh-part="thumb"></span>
      </button>
    </xh-switch>
    纹理
  </label>
  <div id="cartesian-chart-patterns-host" data-xh-chart-patterns>
    <xh-cartesian-chart id="cartesian-chart-patterns">
      <figure data-xh-part="root">
        <figcaption data-xh-part="caption">各渠道季度销售额与目标（万元）</figcaption>
        <div data-xh-part="legend"></div>
        <div data-xh-part="viewport">
          <svg data-xh-part="plot"></svg>
          <div data-xh-part="empty"></div>
        </div>
        <div data-xh-part="tooltip"></div>
      </figure>
    </xh-cartesian-chart>
  </div>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-patterns");
  const host = document.getElementById("cartesian-chart-patterns-host");
  chart.data = [
    { quarter: "一季度", online: 42, store: 28, target: 75 },
    { quarter: "二季度", online: 51, store: 26, target: 80 },
    { quarter: "三季度", online: 48, store: 31, target: 85 },
    { quarter: "四季度", online: 63, store: 34, target: 90 },
  ];
  chart.series = [
    { mark: "bar", x: "quarter", y: "online", name: "线上", stack: "sales" },
    { mark: "bar", x: "quarter", y: "store", name: "门店", stack: "sales" },
    { mark: "line", x: "quarter", y: "target", name: "目标" },
  ];
  // 纹理是环境属性：写在任意祖先上，其中的图表一起改用纹理
  document.getElementById("cartesian-chart-patterns-toggle").addEventListener("checked-change", (event) => {
    host.toggleAttribute("data-xh-chart-patterns", event.detail.checked);
  });
</script>
```

### 散点

每行一个点，看两个量有没有关系、点在哪里扎堆；两个系列的点形状也不同

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 两个班各 20 名学生的每周学习时长与成绩，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const students = Array.from({ length: 40 }, (_, i) => {
  const hours = Math.round((2 + noise(i) * 12) * 10) / 10;
  const score = Math.round(50 + hours * 3 + (i % 2 ? 6 : 0) + (noise(i + 100) - 0.5) * 20);
  return i % 2 ? { hours, second: score } : { hours, first: score };
});

// 一个班一个系列：y 字段缺失的行不属于这个系列
const series = [
  { mark: "scatter", x: "hours", y: "first", name: "一班" },
  { mark: "scatter", x: "hours", y: "second", name: "二班" },
] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="students"
    :series="series"
    :x-axis="{ title: '每周学习时长（小时）' }"
    :y-axis="{ title: '成绩' }"
  >
    <template #caption>学习时长与成绩</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 两个班各 20 名学生的每周学习时长与成绩，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const students = Array.from({ length: 40 }, (_, i) => {
  const hours = Math.round((2 + noise(i) * 12) * 10) / 10;
  const score = Math.round(50 + hours * 3 + (i % 2 ? 6 : 0) + (noise(i + 100) - 0.5) * 20);
  return i % 2 ? { hours, second: score } : { hours, first: score };
});

// 一个班一个系列：y 字段缺失的行不属于这个系列
const series = [
  { mark: "scatter", x: "hours", y: "first", name: "一班" },
  { mark: "scatter", x: "hours", y: "second", name: "二班" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={students}
      series={series}
      xAxis={{ title: "每周学习时长（小时）" }}
      yAxis={{ title: "成绩" }}
      caption="学习时长与成绩"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-scatter">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">学习时长与成绩</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-scatter");
  // 两个班各 20 名学生的每周学习时长与成绩，由序号算出，每次打开都长一样
  function noise(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  chart.data = Array.from({ length: 40 }, (_, i) => {
    const hours = Math.round((2 + noise(i) * 12) * 10) / 10;
    const score = Math.round(50 + hours * 3 + (i % 2 ? 6 : 0) + (noise(i + 100) - 0.5) * 20);
    return i % 2 ? { hours, second: score } : { hours, first: score };
  });
  // 一个班一个系列：y 字段缺失的行不属于这个系列
  chart.series = [
    { mark: "scatter", x: "hours", y: "first", name: "一班" },
    { mark: "scatter", x: "hours", y: "second", name: "二班" },
  ];
  chart.xAxis = { title: "每周学习时长（小时）" };
  chart.yAxis = { title: "成绩" };
</script>
```

### 气泡

size 把第三个量映射到点的面积：面积与数值成正比，读的是大小之比而不是半径之比

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const cities = [
  { city: "甲", income: 9.2, commute: 48, population: 2180 },
  { city: "乙", income: 8.4, commute: 45, population: 1870 },
  { city: "丙", income: 7.1, commute: 38, population: 1290 },
  { city: "丁", income: 6.5, commute: 41, population: 1530 },
  { city: "戊", income: 5.8, commute: 33, population: 940 },
  { city: "己", income: 5.2, commute: 29, population: 620 },
  { city: "庚", income: 4.6, commute: 31, population: 780 },
  { city: "辛", income: 3.9, commute: 26, population: 410 },
];

const series = [{ mark: "scatter", x: "income", y: "commute", size: "population", name: "城市", datumId: "city" }] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="cities"
    :series="series"
    :x-axis="{ title: '人均年收入（万元）' }"
    :y-axis="{ title: '平均通勤（分钟）' }"
    :translations="{ sizeLabel: '人口（万）' }"
  >
    <template #caption>收入、通勤与城市规模</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const cities = [
  { city: "甲", income: 9.2, commute: 48, population: 2180 },
  { city: "乙", income: 8.4, commute: 45, population: 1870 },
  { city: "丙", income: 7.1, commute: 38, population: 1290 },
  { city: "丁", income: 6.5, commute: 41, population: 1530 },
  { city: "戊", income: 5.8, commute: 33, population: 940 },
  { city: "己", income: 5.2, commute: 29, population: 620 },
  { city: "庚", income: 4.6, commute: 31, population: 780 },
  { city: "辛", income: 3.9, commute: 26, population: 410 },
];

const series = [{ mark: "scatter", x: "income", y: "commute", size: "population", name: "城市", datumId: "city" }] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={cities}
      series={series}
      xAxis={{ title: "人均年收入（万元）" }}
      yAxis={{ title: "平均通勤（分钟）" }}
      translations={{ sizeLabel: "人口（万）" }}
      caption="收入、通勤与城市规模"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-bubble">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">收入、通勤与城市规模</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-bubble");
  chart.data = [
    { city: "甲", income: 9.2, commute: 48, population: 2180 },
    { city: "乙", income: 8.4, commute: 45, population: 1870 },
    { city: "丙", income: 7.1, commute: 38, population: 1290 },
    { city: "丁", income: 6.5, commute: 41, population: 1530 },
    { city: "戊", income: 5.8, commute: 33, population: 940 },
    { city: "己", income: 5.2, commute: 29, population: 620 },
    { city: "庚", income: 4.6, commute: 31, population: 780 },
    { city: "辛", income: 3.9, commute: 26, population: 410 },
  ];
  chart.series = [{ mark: "scatter", x: "income", y: "commute", size: "population", name: "城市", datumId: "city" }];
  chart.xAxis = { title: "人均年收入（万元）" };
  chart.yAxis = { title: "平均通勤（分钟）" };
  chart.translations = { sizeLabel: "人口（万）" };
</script>
```

### 类目上的分布

散点落在类目轴上时用 jitter 左右散开，看每个类目里的点怎么分布，而不是叠成一条竖线

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 一周五天、每天 16 次接口的响应时间，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const days = ["周一", "周二", "周三", "周四", "周五"];
const samples = days.flatMap((day, d) =>
  Array.from({ length: 16 }, (_, i) => ({
    day,
    ms: Math.round(120 + d * 18 + noise(d * 16 + i) ** 2 * 260),
  })),
);

const series = [{ mark: "scatter", x: "day", y: "ms", name: "响应时间", jitter: 0.6 }] as const;
</script>

<template>
  <XhCartesianChartRoot :data="samples" :series="series" :y-axis="{ title: '毫秒' }">
    <template #caption>各天的接口响应时间</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 一周五天、每天 16 次接口的响应时间，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const days = ["周一", "周二", "周三", "周四", "周五"];
const samples = days.flatMap((day, d) =>
  Array.from({ length: 16 }, (_, i) => ({
    day,
    ms: Math.round(120 + d * 18 + noise(d * 16 + i) ** 2 * 260),
  })),
);

const series = [{ mark: "scatter", x: "day", y: "ms", name: "响应时间", jitter: 0.6 }] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={samples} series={series} yAxis={{ title: "毫秒" }} caption="各天的接口响应时间" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-strip">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各天的接口响应时间</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-strip");
  // 一周五天、每天 16 次接口的响应时间，由序号算出，每次打开都长一样
  function noise(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  const days = ["周一", "周二", "周三", "周四", "周五"];
  chart.data = days.flatMap((day, d) =>
    Array.from({ length: 16 }, (_, i) => ({
      day,
      ms: Math.round(120 + d * 18 + noise(d * 16 + i) ** 2 * 260),
    })),
  );
  chart.series = [{ mark: "scatter", x: "day", y: "ms", name: "响应时间", jitter: 0.6 }];
  chart.yAxis = { title: "毫秒" };
</script>
```

### 按值着色

color 把第三个量映射到顺序色阶，图例末尾多一条色阶；palette 把色阶换到别的色相上

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 一片区域里 60 个监测点的位置与 PM2.5 读数，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const stations = Array.from({ length: 60 }, (_, i) => {
  const east = Math.round(noise(i) * 100);
  const north = Math.round(noise(i + 60) * 100);
  const pm = Math.round(20 + (east + north) * 0.6 + noise(i + 120) * 30);
  return { east, north, pm };
});

const series = [{ mark: "scatter", x: "east", y: "north", color: "pm", name: "监测点" }] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="stations"
    :series="series"
    palette="teal"
    :x-axis="{ title: '向东（千米）' }"
    :y-axis="{ title: '向北（千米）' }"
    :translations="{ colorLabel: 'PM2.5' }"
  >
    <template #caption>各监测点的 PM2.5</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 一片区域里 60 个监测点的位置与 PM2.5 读数，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const stations = Array.from({ length: 60 }, (_, i) => {
  const east = Math.round(noise(i) * 100);
  const north = Math.round(noise(i + 60) * 100);
  const pm = Math.round(20 + (east + north) * 0.6 + noise(i + 120) * 30);
  return { east, north, pm };
});

const series = [{ mark: "scatter", x: "east", y: "north", color: "pm", name: "监测点" }] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={stations}
      series={series}
      palette="teal"
      xAxis={{ title: "向东（千米）" }}
      yAxis={{ title: "向北（千米）" }}
      translations={{ colorLabel: "PM2.5" }}
      caption="各监测点的 PM2.5"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-color" palette="teal">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各监测点的 PM2.5</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-color");
  // 一片区域里 60 个监测点的位置与 PM2.5 读数，由序号算出，每次打开都长一样
  function noise(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  chart.data = Array.from({ length: 60 }, (_, i) => {
    const east = Math.round(noise(i) * 100);
    const north = Math.round(noise(i + 60) * 100);
    const pm = Math.round(20 + (east + north) * 0.6 + noise(i + 120) * 30);
    return { east, north, pm };
  });
  chart.series = [{ mark: "scatter", x: "east", y: "north", color: "pm", name: "监测点" }];
  chart.xAxis = { title: "向东（千米）" };
  chart.yAxis = { title: "向北（千米）" };
  chart.translations = { colorLabel: "PM2.5" };
</script>
```

### 参考线、参考带与极值点

annotations 在数据之外画出目标、正常区间与最高的那一天，读者不用自己去比

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const latency = [
  { day: "周一", p95: 182 },
  { day: "周二", p95: 176 },
  { day: "周三", p95: 241 },
  { day: "周四", p95: 198 },
  { day: "周五", p95: 169 },
  { day: "周六", p95: 152 },
  { day: "周日", p95: 158 },
];

const series = [{ mark: "line", x: "day", y: "p95", name: "P95 延迟" }] as const;

// 参考线与参考带的值计入数值轴：目标 250 比数据都高，也画得出来
const annotations = [
  { kind: "band", axis: "y", from: 150, to: 200, label: "常态" },
  { kind: "line", axis: "y", value: 250, label: "目标 250ms" },
  { kind: "point", series: "p95", at: "max" },
] as const;
</script>

<template>
  <XhCartesianChartRoot :data="latency" :series="series" :annotations="annotations" :y-axis="{ title: '毫秒' }">
    <template #caption>接口 P95 延迟</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const latency = [
  { day: "周一", p95: 182 },
  { day: "周二", p95: 176 },
  { day: "周三", p95: 241 },
  { day: "周四", p95: 198 },
  { day: "周五", p95: 169 },
  { day: "周六", p95: 152 },
  { day: "周日", p95: 158 },
];

const series = [{ mark: "line", x: "day", y: "p95", name: "P95 延迟" }] as const;

// 参考线与参考带的值计入数值轴：目标 250 比数据都高，也画得出来
const annotations = [
  { kind: "band", axis: "y", from: 150, to: 200, label: "常态" },
  { kind: "line", axis: "y", value: 250, label: "目标 250ms" },
  { kind: "point", series: "p95", at: "max" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={latency}
      series={series}
      annotations={annotations}
      yAxis={{ title: "毫秒" }}
      caption="接口 P95 延迟"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-annotations">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">接口 P95 延迟</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-annotations");
  chart.data = [
    { day: "周一", p95: 182 },
    { day: "周二", p95: 176 },
    { day: "周三", p95: 241 },
    { day: "周四", p95: 198 },
    { day: "周五", p95: 169 },
    { day: "周六", p95: 152 },
    { day: "周日", p95: 158 },
  ];
  chart.series = [{ mark: "line", x: "day", y: "p95", name: "P95 延迟" }];
  // 参考线与参考带的值计入数值轴：目标 250 比数据都高，也画得出来
  chart.annotations = [
    { kind: "band", axis: "y", from: 150, to: 200, label: "常态" },
    { kind: "line", axis: "y", value: 250, label: "目标 250ms" },
    { kind: "point", series: "p95", at: "max" },
  ];
  chart.yAxis = { title: "毫秒" };
</script>
```

### 趋势线

trend 画移动平均或最小二乘直线：看的是走向，不是某一天的起伏

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 30 天的日活，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const days = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  active: Math.round(1200 + i * 18 + (noise(i) - 0.5) * 320),
}));

const series = [{ mark: "line", x: "day", y: "active", name: "日活", symbols: "none" }] as const;

// 移动平均抹平日间的起伏；直线看整个月是涨是跌
const annotations = [
  { kind: "trend", series: "active", method: "moving-average", window: 7, label: "7 日均线" },
  { kind: "trend", series: "active", method: "linear" },
] as const;
</script>

<template>
  <XhCartesianChartRoot :data="days" :series="series" :annotations="annotations" :x-axis="{ title: '日' }">
    <template #caption>本月日活</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 30 天的日活，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const days = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  active: Math.round(1200 + i * 18 + (noise(i) - 0.5) * 320),
}));

const series = [{ mark: "line", x: "day", y: "active", name: "日活", symbols: "none" }] as const;

// 移动平均抹平日间的起伏；直线看整个月是涨是跌
const annotations = [
  { kind: "trend", series: "active", method: "moving-average", window: 7, label: "7 日均线" },
  { kind: "trend", series: "active", method: "linear" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={days}
      series={series}
      annotations={annotations}
      xAxis={{ title: "日" }}
      caption="本月日活"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-trend">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">本月日活</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-trend");
  // 30 天的日活，由序号算出，每次打开都长一样
  function noise(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  chart.data = Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    active: Math.round(1200 + i * 18 + (noise(i) - 0.5) * 320),
  }));
  chart.series = [{ mark: "line", x: "day", y: "active", name: "日活", symbols: "none" }];
  // 移动平均抹平日间的起伏；直线看整个月是涨是跌
  chart.annotations = [
    { kind: "trend", series: "active", method: "moving-average", window: 7, label: "7 日均线" },
    { kind: "trend", series: "active", method: "linear" },
  ];
  chart.xAxis = { title: "日" };
</script>
```

### 瀑布

waterfall 让每一步接在上一步的累计值上，涨跌分色；total 为真的行是小计，从 0 画到累计值

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const profit = [
  { item: "营收", amount: 820 },
  { item: "成本", amount: -410 },
  { item: "毛利", total: true },
  { item: "销售", amount: -120 },
  { item: "研发", amount: -95 },
  { item: "其他收益", amount: 36 },
  { item: "净利", total: true },
];

const series = [{ mark: "bar", x: "item", y: "amount", name: "利润（万元）", waterfall: { total: "total" }, labels: "end" }] as const;
</script>

<template>
  <XhCartesianChartRoot :data="profit" :series="series">
    <template #caption>本季利润构成（万元）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const profit = [
  { item: "营收", amount: 820 },
  { item: "成本", amount: -410 },
  { item: "毛利", total: true },
  { item: "销售", amount: -120 },
  { item: "研发", amount: -95 },
  { item: "其他收益", amount: 36 },
  { item: "净利", total: true },
];

const series = [{ mark: "bar", x: "item", y: "amount", name: "利润（万元）", waterfall: { total: "total" }, labels: "end" }] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={profit} series={series} caption="本季利润构成（万元）" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-waterfall">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">本季利润构成（万元）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-waterfall");
  chart.data = [
    { item: "营收", amount: 820 },
    { item: "成本", amount: -410 },
    { item: "毛利", total: true },
    { item: "销售", amount: -120 },
    { item: "研发", amount: -95 },
    { item: "其他收益", amount: 36 },
    { item: "净利", total: true },
  ];
  chart.series = [{ mark: "bar", x: "item", y: "amount", name: "利润（万元）", waterfall: { total: "total" }, labels: "end" }];
</script>
```

### 直方图

柱的 x 写成 [起, 止] 分箱区间，柱按区间的真实宽度画在数值轴上；分箱用 @xihan-ui/viz 的 bin() 或后端算好

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 200 次请求的耗时，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const samples = Array.from({ length: 200 }, (_, i) => Math.round(80 + (noise(i) + noise(i + 500) + noise(i + 900)) * 60));

// 每 20 毫秒一箱；高尾合成一箱，宽度照实画出
const edges = [80, 100, 120, 140, 160, 180, 200, 220, 260];
const bins = edges.slice(0, -1).map((from, i) => ({
  from,
  to: edges[i + 1]!,
  count: samples.filter(v => v >= from && (i === edges.length - 2 ? v <= edges[i + 1]! : v < edges[i + 1]!)).length,
}));

const series = [{ mark: "bar", x: ["from", "to"], y: "count", name: "请求数" }] as const;
</script>

<template>
  <XhCartesianChartRoot :data="bins" :series="series" :x-axis="{ title: '耗时（毫秒）' }">
    <template #caption>请求耗时分布</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 200 次请求的耗时，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const samples = Array.from({ length: 200 }, (_, i) => Math.round(80 + (noise(i) + noise(i + 500) + noise(i + 900)) * 60));

// 每 20 毫秒一箱；高尾合成一箱，宽度照实画出
const edges = [80, 100, 120, 140, 160, 180, 200, 220, 260];
const bins = edges.slice(0, -1).map((from, i) => ({
  from,
  to: edges[i + 1]!,
  count: samples.filter(v => v >= from && (i === edges.length - 2 ? v <= edges[i + 1]! : v < edges[i + 1]!)).length,
}));

const series = [{ mark: "bar", x: ["from", "to"], y: "count", name: "请求数" }] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={bins} series={series} xAxis={{ title: "耗时（毫秒）" }} caption="请求耗时分布" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-histogram">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">请求耗时分布</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-histogram");
  // 200 次请求的耗时，由序号算出，每次打开都长一样
  function noise(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  const samples = Array.from({ length: 200 }, (_, i) => Math.round(80 + (noise(i) + noise(i + 500) + noise(i + 900)) * 60));
  // 每 20 毫秒一箱；高尾合成一箱，宽度照实画出
  const edges = [80, 100, 120, 140, 160, 180, 200, 220, 260];
  chart.data = edges.slice(0, -1).map((from, i) => ({
    from,
    to: edges[i + 1],
    count: samples.filter(v => v >= from && (i === edges.length - 2 ? v <= edges[i + 1] : v < edges[i + 1])).length,
  }));
  chart.series = [{ mark: "bar", x: ["from", "to"], y: "count", name: "请求数" }];
  chart.xAxis = { title: "耗时（毫秒）" };
</script>
```

### K 线

mark: 'candlestick' 把开高低收画在同一根上，涨跌分色；style="ohlc" 换成美国线

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 20 个交易日的开高低收，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
let close = 42;
const days = Array.from({ length: 20 }, (_, i) => {
  const open = close;
  close = Math.round((open + (noise(i) - 0.48) * 4) * 100) / 100;
  const high = Math.round((Math.max(open, close) + noise(i + 40) * 1.2) * 100) / 100;
  const low = Math.round((Math.min(open, close) - noise(i + 80) * 1.2) * 100) / 100;
  return { day: `9/${i + 1}`, open, high, low, close };
});

const series = [{ mark: "candlestick", x: "day", open: "open", high: "high", low: "low", close: "close", name: "收盘价" }] as const;
</script>

<template>
  <XhCartesianChartRoot :data="days" :series="series" :y-axis="{ format: { precision: { type: 'fixed', digits: 2 } } }">
    <template #caption>近 20 个交易日</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 20 个交易日的开高低收，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
let close = 42;
const days = Array.from({ length: 20 }, (_, i) => {
  const open = close;
  close = Math.round((open + (noise(i) - 0.48) * 4) * 100) / 100;
  const high = Math.round((Math.max(open, close) + noise(i + 40) * 1.2) * 100) / 100;
  const low = Math.round((Math.min(open, close) - noise(i + 80) * 1.2) * 100) / 100;
  return { day: `9/${i + 1}`, open, high, low, close };
});

const series = [{ mark: "candlestick", x: "day", open: "open", high: "high", low: "low", close: "close", name: "收盘价" }] as const;

export default function Demo(): ReactNode {
  return <XhCartesianChartRoot data={days} series={series} yAxis={{ format: { precision: { type: "fixed", digits: 2 } } }} caption="近 20 个交易日" />;
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-candlestick">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">近 20 个交易日</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-candlestick");
  // 20 个交易日的开高低收，由序号算出，每次打开都长一样
  function noise(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  let close = 42;
  chart.data = Array.from({ length: 20 }, (_, i) => {
    const open = close;
    close = Math.round((open + (noise(i) - 0.48) * 4) * 100) / 100;
    const high = Math.round((Math.max(open, close) + noise(i + 40) * 1.2) * 100) / 100;
    const low = Math.round((Math.min(open, close) - noise(i + 80) * 1.2) * 100) / 100;
    return { day: `9/${i + 1}`, open, high, low, close };
  });
  chart.series = [{ mark: "candlestick", x: "day", open: "open", high: "high", low: "low", close: "close", name: "收盘价" }];
  chart.yAxis = { format: { precision: { type: "fixed", digits: 2 } } };
</script>
```

### 箱线与小提琴

mark: 'boxplot' 按 x 分组统计原始值，画出中位数、四分位与离群点；style="violin" 画分布的轮廓

```vue
<script setup lang="ts">
import { XhCartesianChartRoot, XhSwitch } from "@xihan-ui/vue";
import { computed, ref } from "vue";

// 三个机房各 60 次请求的耗时，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const rooms = ["北京", "上海", "广州"];
const samples = rooms.flatMap((room, r) =>
  Array.from({ length: 60 }, (_, i) => ({
    room,
    ms: Math.round(90 + r * 25 + (noise(r * 60 + i) + noise(r * 60 + i + 500)) * (40 + r * 20) + (i % 23 === 0 ? 180 : 0)),
  })),
);

const violin = ref(false);
const series = computed(() => [{ mark: "boxplot", x: "room", y: "ms", name: "耗时", style: violin.value ? "violin" : "box" }] as const);
</script>

<template>
  <div :style="{ display: 'grid', gap: 'var(--xh-space-4)', width: '100%' }">
    <label :style="{ display: 'flex', alignItems: 'center', gap: 'var(--xh-space-2)' }">
      <XhSwitch v-model:checked="violin" />
      小提琴
    </label>
    <XhCartesianChartRoot :data="samples" :series="series" :y-axis="{ title: '毫秒' }">
      <template #caption>各机房请求耗时</template>
    </XhCartesianChartRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot, XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

// 三个机房各 60 次请求的耗时，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const rooms = ["北京", "上海", "广州"];
const samples = rooms.flatMap((room, r) =>
  Array.from({ length: 60 }, (_, i) => ({
    room,
    ms: Math.round(90 + r * 25 + (noise(r * 60 + i) + noise(r * 60 + i + 500)) * (40 + r * 20) + (i % 23 === 0 ? 180 : 0)),
  })),
);

export default function Demo(): ReactNode {
  const [violin, setViolin] = useState(false);
  const series = [{ mark: "boxplot", x: "room", y: "ms", name: "耗时", style: violin ? "violin" : "box" }] as const;

  return (
    <div style={{ display: "grid", gap: "var(--xh-space-4)", width: "100%" }}>
      <label style={{ display: "flex", alignItems: "center", gap: "var(--xh-space-2)" }}>
        <XhSwitch checked={violin} onCheckedChange={details => setViolin(details.checked)} />
        小提琴
      </label>
      <XhCartesianChartRoot data={samples} series={series} yAxis={{ title: "毫秒" }} caption="各机房请求耗时" />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4); width: 100%">
  <label style="display: flex; align-items: center; gap: var(--xh-space-2)">
    <xh-switch id="cartesian-chart-boxplot-toggle">
      <button data-xh-part="root">
        <span data-xh-part="thumb"></span>
      </button>
    </xh-switch>
    小提琴
  </label>
  <xh-cartesian-chart id="cartesian-chart-boxplot">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各机房请求耗时</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-boxplot");
  // 三个机房各 60 次请求的耗时，由序号算出，每次打开都长一样
  function noise(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  const rooms = ["北京", "上海", "广州"];
  chart.data = rooms.flatMap((room, r) =>
    Array.from({ length: 60 }, (_, i) => ({
      room,
      ms: Math.round(90 + r * 25 + (noise(r * 60 + i) + noise(r * 60 + i + 500)) * (40 + r * 20) + (i % 23 === 0 ? 180 : 0)),
    })),
  );
  const seriesOf = violin => [{ mark: "boxplot", x: "room", y: "ms", name: "耗时", style: violin ? "violin" : "box" }];
  chart.series = seriesOf(false);
  chart.yAxis = { title: "毫秒" };
  document.getElementById("cartesian-chart-boxplot-toggle").addEventListener("checked-change", (event) => {
    chart.series = seriesOf(event.detail.checked);
  });
</script>
```

### 哑铃

y 写成 [下, 上] 是区间，棒棒糖形态两头各一个点：一眼看出每一项从哪里变到哪里

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 上一期与本期的满意度：区间的两端就是两期
const scores = [
  { dept: "研发", before: 68, after: 81 },
  { dept: "产品", before: 72, after: 78 },
  { dept: "设计", before: 75, after: 84 },
  { dept: "销售", before: 61, after: 66 },
  { dept: "客服", before: 58, after: 73 },
  { dept: "行政", before: 70, after: 72 },
];

const series = [{ mark: "bar", x: "dept", y: ["before", "after"], shape: "lollipop", name: "满意度" }] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="scores"
    :series="series"
    orientation="horizontal"
  >
    <template #caption>各部门员工满意度（分）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 上一期与本期的满意度：区间的两端就是两期
const scores = [
  { dept: "研发", before: 68, after: 81 },
  { dept: "产品", before: 72, after: 78 },
  { dept: "设计", before: 75, after: 84 },
  { dept: "销售", before: 61, after: 66 },
  { dept: "客服", before: 58, after: 73 },
  { dept: "行政", before: 70, after: 72 },
];

const series = [{ mark: "bar", x: "dept", y: ["before", "after"], shape: "lollipop", name: "满意度" }] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={scores}
      series={series}
      orientation="horizontal"
      caption="各部门员工满意度（分）"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-dumbbell">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各部门员工满意度（分）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-dumbbell");
  // 上一期与本期的满意度：区间的两端就是两期
  const scores = [
    { dept: "研发", before: 68, after: 81 },
    { dept: "产品", before: 72, after: 78 },
    { dept: "设计", before: 75, after: 84 },
    { dept: "销售", before: 61, after: 66 },
    { dept: "客服", before: 58, after: 73 },
    { dept: "行政", before: 70, after: 72 },
  ];
  const series = [{ mark: "bar", x: "dept", y: ["before", "after"], shape: "lollipop", name: "满意度" }];
  chart.data = scores;
  chart.series = series;
  chart.orientation = "horizontal";
</script>
```

### 区间带

折线的 y 写成 [下, 上] 只铺一条带：预测值的上下限画成带，实际值照常画成线

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 前八周是实际值，后四周是预测值与它的上下限
const weeks = [
  { week: "W1", actual: 42 },
  { week: "W2", actual: 45 },
  { week: "W3", actual: 44 },
  { week: "W4", actual: 48 },
  { week: "W5", actual: 51 },
  { week: "W6", actual: 50 },
  { week: "W7", actual: 54 },
  { week: "W8", actual: 56, forecast: 56, low: 56, high: 56 },
  { week: "W9", forecast: 58, low: 55, high: 61 },
  { week: "W10", forecast: 60, low: 55, high: 65 },
  { week: "W11", forecast: 61, low: 54, high: 68 },
  { week: "W12", forecast: 63, low: 54, high: 72 },
];

// 区间带先声明，压在线的下面
const series = [
  { mark: "line", x: "week", y: ["low", "high"], name: "预测区间" },
  { mark: "line", x: "week", y: "actual", name: "实际" },
  { mark: "line", x: "week", y: "forecast", name: "预测" },
] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="weeks"
    :series="series"
  >
    <template #caption>周订单量与预测（千单）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 前八周是实际值，后四周是预测值与它的上下限
const weeks = [
  { week: "W1", actual: 42 },
  { week: "W2", actual: 45 },
  { week: "W3", actual: 44 },
  { week: "W4", actual: 48 },
  { week: "W5", actual: 51 },
  { week: "W6", actual: 50 },
  { week: "W7", actual: 54 },
  { week: "W8", actual: 56, forecast: 56, low: 56, high: 56 },
  { week: "W9", forecast: 58, low: 55, high: 61 },
  { week: "W10", forecast: 60, low: 55, high: 65 },
  { week: "W11", forecast: 61, low: 54, high: 68 },
  { week: "W12", forecast: 63, low: 54, high: 72 },
];

// 区间带先声明，压在线的下面
const series = [
  { mark: "line", x: "week", y: ["low", "high"], name: "预测区间" },
  { mark: "line", x: "week", y: "actual", name: "实际" },
  { mark: "line", x: "week", y: "forecast", name: "预测" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={weeks}
      series={series}
      caption="周订单量与预测（千单）"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-band">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">周订单量与预测（千单）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-band");
  // 前八周是实际值，后四周是预测值与它的上下限
  const weeks = [
    { week: "W1", actual: 42 },
    { week: "W2", actual: 45 },
    { week: "W3", actual: 44 },
    { week: "W4", actual: 48 },
    { week: "W5", actual: 51 },
    { week: "W6", actual: 50 },
    { week: "W7", actual: 54 },
    { week: "W8", actual: 56, forecast: 56, low: 56, high: 56 },
    { week: "W9", forecast: 58, low: 55, high: 61 },
    { week: "W10", forecast: 60, low: 55, high: 65 },
    { week: "W11", forecast: 61, low: 54, high: 68 },
    { week: "W12", forecast: 63, low: 54, high: 72 },
  ];
  // 区间带先声明，压在线的下面
  const series = [
    { mark: "line", x: "week", y: ["low", "high"], name: "预测区间" },
    { mark: "line", x: "week", y: "actual", name: "实际" },
    { mark: "line", x: "week", y: "forecast", name: "预测" },
  ];
  chart.data = weeks;
  chart.series = series;
</script>
```

### 流图

折线堆叠写 stackOffset: 'wiggle'：各层以中线上下铺开、整体摆动最小，读的是每层的宽窄与起落

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const sales = [
  { week: 1, books: 12, games: 4, music: 8, video: 3 },
  { week: 2, books: 14, games: 6, music: 7, video: 4 },
  { week: 3, books: 13, games: 9, music: 7, video: 6 },
  { week: 4, books: 11, games: 14, music: 6, video: 9 },
  { week: 5, books: 10, games: 18, music: 6, video: 12 },
  { week: 6, books: 9, games: 15, music: 8, video: 16 },
  { week: 7, books: 10, games: 11, music: 11, video: 18 },
  { week: 8, books: 12, games: 8, music: 14, video: 15 },
  { week: 9, books: 15, games: 6, music: 16, video: 11 },
  { week: 10, books: 17, games: 5, music: 13, video: 8 },
];

// 同一个 stack 的折线写 wiggle：流图
const series = [
  { mark: "line", x: "week", y: "books", name: "图书", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
  { mark: "line", x: "week", y: "games", name: "游戏", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
  { mark: "line", x: "week", y: "music", name: "音乐", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
  { mark: "line", x: "week", y: "video", name: "影视", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="sales"
    :series="series"
  >
    <template #caption>各品类的周销量走势</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const sales = [
  { week: 1, books: 12, games: 4, music: 8, video: 3 },
  { week: 2, books: 14, games: 6, music: 7, video: 4 },
  { week: 3, books: 13, games: 9, music: 7, video: 6 },
  { week: 4, books: 11, games: 14, music: 6, video: 9 },
  { week: 5, books: 10, games: 18, music: 6, video: 12 },
  { week: 6, books: 9, games: 15, music: 8, video: 16 },
  { week: 7, books: 10, games: 11, music: 11, video: 18 },
  { week: 8, books: 12, games: 8, music: 14, video: 15 },
  { week: 9, books: 15, games: 6, music: 16, video: 11 },
  { week: 10, books: 17, games: 5, music: 13, video: 8 },
];

// 同一个 stack 的折线写 wiggle：流图
const series = [
  { mark: "line", x: "week", y: "books", name: "图书", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
  { mark: "line", x: "week", y: "games", name: "游戏", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
  { mark: "line", x: "week", y: "music", name: "音乐", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
  { mark: "line", x: "week", y: "video", name: "影视", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={sales}
      series={series}
      caption="各品类的周销量走势"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-stream">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各品类的周销量走势</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-stream");
  const sales = [
    { week: 1, books: 12, games: 4, music: 8, video: 3 },
    { week: 2, books: 14, games: 6, music: 7, video: 4 },
    { week: 3, books: 13, games: 9, music: 7, video: 6 },
    { week: 4, books: 11, games: 14, music: 6, video: 9 },
    { week: 5, books: 10, games: 18, music: 6, video: 12 },
    { week: 6, books: 9, games: 15, music: 8, video: 16 },
    { week: 7, books: 10, games: 11, music: 11, video: 18 },
    { week: 8, books: 12, games: 8, music: 14, video: 15 },
    { week: 9, books: 15, games: 6, music: 16, video: 11 },
    { week: 10, books: 17, games: 5, music: 13, video: 8 },
  ];
  // 同一个 stack 的折线写 wiggle：流图
  const series = [
    { mark: "line", x: "week", y: "books", name: "图书", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
    { mark: "line", x: "week", y: "games", name: "游戏", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
    { mark: "line", x: "week", y: "music", name: "音乐", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
    { mark: "line", x: "week", y: "video", name: "影视", area: true, curve: "monotone", symbols: "none", stack: "all", stackOffset: "wiggle" },
  ];
  chart.data = sales;
  chart.series = series;
</script>
```

### 缩放

zoom 打开自变量轴的缩放：按住 Ctrl（⌘）滚轮以指针为中心缩放，放大后拖动平移，缩放条拖两端改窗口；点多时按像素降采样

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 一整年的日访问量，由日序号算出，每次打开都长一样
const visits = Array.from({ length: 365 }, (_, i) => ({
  date: new Date(2026, 0, 1 + i),
  visits: Math.round(3200 + i * 6 + Math.sin(i / 7) * 420 + Math.sin(i / 29) * 650),
}));

const series = [{ mark: "line", x: "date", y: "visits", name: "访问量", symbols: "none" }] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="visits"
    :series="series"
    zoom="x"
  >
    <template #caption>全年日访问量</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 一整年的日访问量，由日序号算出，每次打开都长一样
const visits = Array.from({ length: 365 }, (_, i) => ({
  date: new Date(2026, 0, 1 + i),
  visits: Math.round(3200 + i * 6 + Math.sin(i / 7) * 420 + Math.sin(i / 29) * 650),
}));

const series = [{ mark: "line", x: "date", y: "visits", name: "访问量", symbols: "none" }] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={visits}
      series={series}
      zoom="x"
      caption="全年日访问量"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-zoom">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">全年日访问量</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="zoom-slider"></div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-zoom");
  // 一整年的日访问量，由日序号算出，每次打开都长一样
  const visits = Array.from({ length: 365 }, (_, i) => ({
    date: new Date(2026, 0, 1 + i),
    visits: Math.round(3200 + i * 6 + Math.sin(i / 7) * 420 + Math.sin(i / 29) * 650),
  }));
  const series = [{ mark: "line", x: "date", y: "visits", name: "访问量", symbols: "none" }];
  chart.data = visits;
  chart.series = series;
  chart.zoom = "x";
</script>
```

### 刷选

brush 打开刷选：在绘图区里拖动框出一块，框外的点淡出，松手派发一次范围与框里的数据，统计跟着框走；点一下或按 Escape 清掉，回到全部门店

```vue
<script setup lang="ts">
import type { CartesianBrushSelectionChangeDetails } from "@xihan-ui/headless";
import { XhCartesianChartRoot } from "@xihan-ui/vue";
import { ref } from "vue";

// 60 家门店的面积（m²）与月销售额（万元），由序号算出，每次打开都长一样
const stores = Array.from({ length: 60 }, (_, i) => {
  const area = Math.round(40 + (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1) * 160);
  const sales = Math.round((area * 0.9 + ((Math.abs(Math.sin(i * 78.233) * 12345.678) % 1) - 0.5) * 60) * 10) / 10;
  return { area, sales };
});

const series = [{ mark: "scatter", x: "area", y: "sales", name: "门店" }] as const;

// 一组门店的家数与平均月销售额
function statsOf(rows: readonly { sales: number }[]): string {
  const average = rows.reduce((sum, row) => sum + row.sales, 0) / Math.max(1, rows.length);
  return `${rows.length} 家门店，平均月销售额 ${average.toFixed(1)} 万元`;
}

// 框里的门店；没有框时是全部
const picked = ref<readonly { area: number; sales: number }[] | null>(null);

function pick(details: CartesianBrushSelectionChangeDetails): void {
  picked.value = details.selection ? details.data.map(item => item.datum as { area: number; sales: number }) : null;
}
</script>

<template>
  <div style="width: 100%">
    <XhCartesianChartRoot
      :data="stores"
      :series="series"
      brush="xy"
      @brush-selection-change="pick"
    >
      <template #caption>门店面积与月销售额（拖动框选）</template>
    </XhCartesianChartRoot>
    <p aria-live="polite" data-demo-output>
      {{ picked ? `框选了 ${statsOf(picked)}` : `全部 ${statsOf(stores)}` }}
    </p>
  </div>
</template>
```

```tsx
import type { CartesianBrushSelectionChangeDetails } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";
import { useState } from "react";

// 60 家门店的面积（m²）与月销售额（万元），由序号算出，每次打开都长一样
const stores = Array.from({ length: 60 }, (_, i) => {
  const area = Math.round(40 + (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1) * 160);
  const sales = Math.round((area * 0.9 + ((Math.abs(Math.sin(i * 78.233) * 12345.678) % 1) - 0.5) * 60) * 10) / 10;
  return { area, sales };
});

const series = [{ mark: "scatter", x: "area", y: "sales", name: "门店" }] as const;

// 一组门店的家数与平均月销售额
function statsOf(rows: readonly { sales: number }[]): string {
  const average = rows.reduce((sum, row) => sum + row.sales, 0) / Math.max(1, rows.length);
  return `${rows.length} 家门店，平均月销售额 ${average.toFixed(1)} 万元`;
}

export default function Demo(): ReactNode {
  // 框里的门店；没有框时是全部
  const [picked, setPicked] = useState<readonly { area: number; sales: number }[] | null>(null);

  function pick(details: CartesianBrushSelectionChangeDetails): void {
    setPicked(details.selection ? details.data.map(item => item.datum as { area: number; sales: number }) : null);
  }

  return (
    <div style={{ width: "100%" }}>
      <XhCartesianChartRoot
        data={stores}
        series={series}
        brush="xy"
        onBrushSelectionChange={pick}
        caption="门店面积与月销售额（拖动框选）"
      />
      <p aria-live="polite" data-demo-output>
        {picked ? `框选了 ${statsOf(picked)}` : `全部 ${statsOf(stores)}`}
      </p>
    </div>
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-brush" brush="xy">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">门店面积与月销售额（拖动框选）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
  <p id="cartesian-chart-brush-stats" aria-live="polite" data-demo-output></p>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-brush");
  const stats = document.getElementById("cartesian-chart-brush-stats");
  // 60 家门店的面积（m²）与月销售额（万元），由序号算出，每次打开都长一样
  const stores = Array.from({ length: 60 }, (_, i) => {
    const area = Math.round(40 + (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1) * 160);
    const sales = Math.round((area * 0.9 + ((Math.abs(Math.sin(i * 78.233) * 12345.678) % 1) - 0.5) * 60) * 10) / 10;
    return { area, sales };
  });
  chart.data = stores;
  chart.series = [{ mark: "scatter", x: "area", y: "sales", name: "门店" }];

  // 一组门店的家数与平均月销售额
  function statsOf(rows) {
    const average = rows.reduce((sum, row) => sum + row.sales, 0) / Math.max(1, rows.length);
    return `${rows.length} 家门店，平均月销售额 ${average.toFixed(1)} 万元`;
  }

  // 框里的门店；清掉框时回到全部
  chart.addEventListener("brush-selection-change", (event) => {
    const { selection, data } = event.detail;
    stats.textContent = selection ? `框选了 ${statsOf(data.map(item => item.datum))}` : `全部 ${statsOf(stores)}`;
  });
  stats.textContent = `全部 ${statsOf(stores)}`;
</script>
```

### 对称对数轴

yAxis.scale 写 symlog：长尾数据跨越正负、含 0 也画得出，0 附近铺得开、尾部压得住；还有 sqrt 与 pow（指数写 exponent）

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const changes = [
  { store: "华北", delta: -1800 },
  { store: "华东", delta: -40 },
  { store: "华中", delta: 0 },
  { store: "华南", delta: 12 },
  { store: "西南", delta: 260 },
  { store: "西北", delta: 9600 },
];

const series = [{ mark: "bar", x: "store", y: "delta", name: "库存变化" }] as const;

// 对称对数：线性轴上 9600 会把其余几根压成一条线，对数轴又画不了负数与 0
const yAxis = { scale: "symlog" } as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="changes"
    :series="series"
    :y-axis="yAxis"
  >
    <template #caption>各仓库本周库存变化（件）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const changes = [
  { store: "华北", delta: -1800 },
  { store: "华东", delta: -40 },
  { store: "华中", delta: 0 },
  { store: "华南", delta: 12 },
  { store: "西南", delta: 260 },
  { store: "西北", delta: 9600 },
];

const series = [{ mark: "bar", x: "store", y: "delta", name: "库存变化" }] as const;

// 对称对数：线性轴上 9600 会把其余几根压成一条线，对数轴又画不了负数与 0
const yAxis = { scale: "symlog" } as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={changes}
      series={series}
      yAxis={yAxis}
      caption="各仓库本周库存变化（件）"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-symlog">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各仓库本周库存变化（件）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-symlog");
  const changes = [
    { store: "华北", delta: -1800 },
    { store: "华东", delta: -40 },
    { store: "华中", delta: 0 },
    { store: "华南", delta: 12 },
    { store: "西南", delta: 260 },
    { store: "西北", delta: 9600 },
  ];
  const series = [{ mark: "bar", x: "store", y: "delta", name: "库存变化" }];
  // 对称对数：线性轴上 9600 会把其余几根压成一条线，对数轴又画不了负数与 0
  const yAxis = { scale: "symlog" };
  chart.data = changes;
  chart.series = series;
  chart.yAxis = yAxis;
</script>
```

### 按时区排时间刻度

xAxis.timeZone 写 IANA 名：整点与整天落在那个时区的墙上时间上，刻度标签、提示框与数据表里的日期都按它写

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 数据按 UTC 采样，第一条是东京 3 月 2 日零点
const points = Array.from({ length: 13 }, (_, i) => ({
  time: new Date(Date.UTC(2024, 2, 1, 15 + i * 6)),
  requests: Math.round(40 + 30 * Math.sin(i / 2)),
}));

const series = [{ mark: "line", x: "time", y: "requests", name: "请求量" }] as const;

// 刻度按东京的墙上时间排：看的人在哪儿都一样
const xAxis = { scale: "utc", timeZone: "Asia/Tokyo" } as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="points"
    :series="series"
    :x-axis="xAxis"
  >
    <template #caption>东京机房每 6 小时请求量（万次）</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 数据按 UTC 采样，第一条是东京 3 月 2 日零点
const points = Array.from({ length: 13 }, (_, i) => ({
  time: new Date(Date.UTC(2024, 2, 1, 15 + i * 6)),
  requests: Math.round(40 + 30 * Math.sin(i / 2)),
}));

const series = [{ mark: "line", x: "time", y: "requests", name: "请求量" }] as const;

// 刻度按东京的墙上时间排：看的人在哪儿都一样
const xAxis = { scale: "utc", timeZone: "Asia/Tokyo" } as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={points}
      series={series}
      xAxis={xAxis}
      caption="东京机房每 6 小时请求量（万次）"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-time-zone">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">东京机房每 6 小时请求量（万次）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-time-zone");
  // 数据按 UTC 采样，第一条是东京 3 月 2 日零点
  const points = Array.from({ length: 13 }, (_, i) => ({
    time: new Date(Date.UTC(2024, 2, 1, 15 + i * 6)),
    requests: Math.round(40 + 30 * Math.sin(i / 2)),
  }));
  const series = [{ mark: "line", x: "time", y: "requests", name: "请求量" }];
  // 刻度按东京的墙上时间排：看的人在哪儿都一样
  const xAxis = { scale: "utc", timeZone: "Asia/Tokyo" };
  chart.data = points;
  chart.series = series;
  chart.xAxis = xAxis;
</script>
```

### 加载态

loading 表示正在取数：首次还没有数据时空态写「加载中」并转圈，之后重取时保留上一帧、整体变淡，取回来再过渡到新值

```vue
<script setup lang="ts">
import { XhButton, XhCartesianChartRoot } from "@xihan-ui/vue";
import { ref } from "vue";

// 两批数据轮流取回，模拟每次刷新拿到的新结果
const batches = [
  [
    { month: "一月", amount: 1204 },
    { month: "二月", amount: 986 },
    { month: "三月", amount: 1530 },
    { month: "四月", amount: 1382 },
    { month: "五月", amount: 1745 },
    { month: "六月", amount: 1618 },
  ],
  [
    { month: "一月", amount: 1310 },
    { month: "二月", amount: 1120 },
    { month: "三月", amount: 1480 },
    { month: "四月", amount: 1600 },
    { month: "五月", amount: 1705 },
    { month: "六月", amount: 1890 },
  ],
];

const data = ref<{ month: string; amount: number }[]>([]);
const loading = ref(false);
let turn = 0;

function load(): void {
  loading.value = true;
  setTimeout(() => {
    data.value = batches[turn++ % batches.length]!;
    loading.value = false;
  }, 1000);
}

load();
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
    <XhButton variant="subtle" :disabled="loading" @click="load">刷新</XhButton>
    <XhCartesianChartRoot
      :data="data"
      :series="[{ mark: 'bar', x: 'month', y: 'amount', name: '销售额' }]"
      :loading="loading"
      style="width: 100%"
    >
      <template #caption>月度销售额</template>
    </XhCartesianChartRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhCartesianChartRoot } from "@xihan-ui/react";
import { useEffect, useState } from "react";

// 两批数据轮流取回，模拟每次刷新拿到的新结果
const batches = [
  [
    { month: "一月", amount: 1204 },
    { month: "二月", amount: 986 },
    { month: "三月", amount: 1530 },
    { month: "四月", amount: 1382 },
    { month: "五月", amount: 1745 },
    { month: "六月", amount: 1618 },
  ],
  [
    { month: "一月", amount: 1310 },
    { month: "二月", amount: 1120 },
    { month: "三月", amount: 1480 },
    { month: "四月", amount: 1600 },
    { month: "五月", amount: 1705 },
    { month: "六月", amount: 1890 },
  ],
];

const series = [{ mark: "bar", x: "month", y: "amount", name: "销售额" }] as const;

export default function Demo(): ReactNode {
  const [data, setData] = useState<{ month: string; amount: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [turn, setTurn] = useState(0);

  // loading 一打开就去取：取回来换上数据、关掉 loading
  useEffect(() => {
    if (!loading)
      return;
    const timer = setTimeout(() => {
      setData(batches[turn % batches.length]!);
      setTurn(turn + 1);
      setLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, [loading, turn]);

  return (
    <div style={{ display: "grid", gap: "var(--xh-space-3)", justifyItems: "start", width: "100%" }}>
      <XhButton variant="subtle" disabled={loading} onClick={() => setLoading(true)}>刷新</XhButton>
      <XhCartesianChartRoot
        data={data}
        series={series}
        loading={loading}
        caption="月度销售额"
        style={{ width: "100%" }}
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
  <xh-button id="cartesian-chart-loading-refresh" variant="subtle">
    <button data-xh-part="root">刷新</button>
  </xh-button>
  <xh-cartesian-chart id="cartesian-chart-loading" style="width: 100%">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">月度销售额</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-loading");
  const refresh = document.getElementById("cartesian-chart-loading-refresh");
  // 两批数据轮流取回，模拟每次刷新拿到的新结果
  const batches = [
    [
      { month: "一月", amount: 1204 },
      { month: "二月", amount: 986 },
      { month: "三月", amount: 1530 },
      { month: "四月", amount: 1382 },
      { month: "五月", amount: 1745 },
      { month: "六月", amount: 1618 },
    ],
    [
      { month: "一月", amount: 1310 },
      { month: "二月", amount: 1120 },
      { month: "三月", amount: 1480 },
      { month: "四月", amount: 1600 },
      { month: "五月", amount: 1705 },
      { month: "六月", amount: 1890 },
    ],
  ];
  chart.series = [{ mark: "bar", x: "month", y: "amount", name: "销售额" }];

  let turn = 0;
  function load() {
    chart.loading = true;
    refresh.disabled = true;
    setTimeout(() => {
      chart.data = batches[turn++ % batches.length];
      chart.loading = false;
      refresh.disabled = false;
    }, 1000);
  }

  refresh.addEventListener("click", load);
  load();
</script>
```

### 下钻

onDatumPress 接住点下的那根柱（Enter / Space 同样）：换成这个地区按月的数据，旁边放一个按钮回到全部地区

```vue
<script setup lang="ts">
import type { ChartDatumDetails } from "@xihan-ui/headless";
import { XhButton, XhCartesianChartRoot } from "@xihan-ui/vue";
import { computed, ref } from "vue";

const regions = [
  { region: "华东", amount: 4820 },
  { region: "华南", amount: 3960 },
  { region: "华北", amount: 3120 },
  { region: "西部", amount: 1780 },
];
const months = ["一月", "二月", "三月", "四月", "五月", "六月"];

// 一个地区六个月的销售额：按地区合计与月份算出，每次打开都一样
function monthsOf(region: string): { month: string; amount: number }[] {
  const total = regions.find(r => r.region === region)!.amount;
  return months.map((month, i) => ({ month, amount: Math.round(total / 6 * (0.8 + 0.08 * i)) }));
}

// null 是全部地区；点下一根柱就换成那个地区
const region = ref<string | null>(null);
const data = computed(() => (region.value ? monthsOf(region.value) : regions));
const series = computed(() => (region.value
  ? [{ mark: "bar", x: "month", y: "amount", name: `${region.value}销售额` }] as const
  : [{ mark: "bar", x: "region", y: "amount", name: "销售额" }] as const));

function drill(details: ChartDatumDetails): void {
  if (!region.value)
    region.value = String(details.key);
}
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
    <XhButton variant="subtle" :disabled="!region" @click="region = null">返回全部地区</XhButton>
    <XhCartesianChartRoot
      :data="data"
      :series="series"
      style="width: 100%"
      @datum-press="drill"
    >
      <template #caption>{{ region ? `${region} · 按月` : "各地区销售额（点一根柱查看按月）" }}</template>
    </XhCartesianChartRoot>
  </div>
</template>
```

```tsx
import type { ChartDatumDetails } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhButton, XhCartesianChartRoot } from "@xihan-ui/react";
import { useState } from "react";

const regions = [
  { region: "华东", amount: 4820 },
  { region: "华南", amount: 3960 },
  { region: "华北", amount: 3120 },
  { region: "西部", amount: 1780 },
];
const months = ["一月", "二月", "三月", "四月", "五月", "六月"];

// 一个地区六个月的销售额：按地区合计与月份算出，每次打开都一样
function monthsOf(region: string): { month: string; amount: number }[] {
  const total = regions.find(r => r.region === region)!.amount;
  return months.map((month, i) => ({ month, amount: Math.round(total / 6 * (0.8 + 0.08 * i)) }));
}

export default function Demo(): ReactNode {
  // null 是全部地区；点下一根柱就换成那个地区
  const [region, setRegion] = useState<string | null>(null);

  function drill(details: ChartDatumDetails): void {
    if (!region)
      setRegion(String(details.key));
  }

  return (
    <div style={{ display: "grid", gap: "var(--xh-space-3)", justifyItems: "start", width: "100%" }}>
      <XhButton variant="subtle" disabled={!region} onClick={() => setRegion(null)}>返回全部地区</XhButton>
      <XhCartesianChartRoot
        data={region ? monthsOf(region) : regions}
        series={region
          ? [{ mark: "bar", x: "month", y: "amount", name: `${region}销售额` }]
          : [{ mark: "bar", x: "region", y: "amount", name: "销售额" }]}
        onDatumPress={drill}
        caption={region ? `${region} · 按月` : "各地区销售额（点一根柱查看按月）"}
        style={{ width: "100%" }}
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
  <xh-button id="cartesian-chart-drill-back" variant="subtle" disabled>
    <button data-xh-part="root">返回全部地区</button>
  </xh-button>
  <xh-cartesian-chart id="cartesian-chart-drill" style="width: 100%">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各地区销售额（点一根柱查看按月）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-drill");
  const back = document.getElementById("cartesian-chart-drill-back");
  const caption = chart.querySelector('[data-xh-part="caption"]');
  const regions = [
    { region: "华东", amount: 4820 },
    { region: "华南", amount: 3960 },
    { region: "华北", amount: 3120 },
    { region: "西部", amount: 1780 },
  ];
  const months = ["一月", "二月", "三月", "四月", "五月", "六月"];

  // 一个地区六个月的销售额：按地区合计与月份算出，每次打开都一样
  function monthsOf(region) {
    const total = regions.find(r => r.region === region).amount;
    return months.map((month, i) => ({ month, amount: Math.round(total / 6 * (0.8 + 0.08 * i)) }));
  }

  // null 是全部地区；点下一根柱就换成那个地区
  let region = null;
  function show(next) {
    region = next;
    chart.data = region ? monthsOf(region) : regions;
    chart.series = region
      ? [{ mark: "bar", x: "month", y: "amount", name: `${region}销售额` }]
      : [{ mark: "bar", x: "region", y: "amount", name: "销售额" }];
    caption.textContent = region ? `${region} · 按月` : "各地区销售额（点一根柱查看按月）";
    back.disabled = !region;
  }

  chart.addEventListener("datum-press", (event) => {
    if (!region)
      show(String(event.detail.key));
  });
  back.addEventListener("click", () => show(null));
  show(null);
</script>
```

### 画布渲染

两万个点超过节点预算，数据层自动画在画布上；坐标轴、提示框、图例与键盘照常

```vue
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

// 两个机房各一万次请求：当时的并发数与响应时间，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const requests = Array.from({ length: 20000 }, (_, i) => {
  const load = Math.round(noise(i) * 800);
  const latency = Math.round(20 + load * (i % 2 ? 0.12 : 0.08) + noise(i + 7) ** 3 * 180);
  return i % 2 ? { load, south: latency } : { load, north: latency };
});

// renderer 缺省 auto：逐个成节点的点超过 3000 个就改用画布
const series = [
  { mark: "scatter", x: "load", y: "north", name: "北区" },
  { mark: "scatter", x: "load", y: "south", name: "南区" },
] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="requests"
    :series="series"
    :x-axis="{ title: '并发数' }"
    :y-axis="{ title: '响应时间（ms）' }"
  >
    <template #caption>并发与响应时间</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

// 两个机房各一万次请求：当时的并发数与响应时间，由序号算出，每次打开都长一样
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const requests = Array.from({ length: 20000 }, (_, i) => {
  const load = Math.round(noise(i) * 800);
  const latency = Math.round(20 + load * (i % 2 ? 0.12 : 0.08) + noise(i + 7) ** 3 * 180);
  return i % 2 ? { load, south: latency } : { load, north: latency };
});

// renderer 缺省 auto：逐个成节点的点超过 3000 个就改用画布
const series = [
  { mark: "scatter", x: "load", y: "north", name: "北区" },
  { mark: "scatter", x: "load", y: "south", name: "南区" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={requests}
      series={series}
      xAxis={{ title: "并发数" }}
      yAxis={{ title: "响应时间（ms）" }}
      caption="并发与响应时间"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-canvas">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">并发与响应时间</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-canvas");
  // 两个机房各一万次请求：当时的并发数与响应时间，由序号算出，每次打开都长一样
  function noise(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }
  chart.data = Array.from({ length: 20000 }, (_, i) => {
    const load = Math.round(noise(i) * 800);
    const latency = Math.round(20 + load * (i % 2 ? 0.12 : 0.08) + noise(i + 7) ** 3 * 180);
    return i % 2 ? { load, south: latency } : { load, north: latency };
  });
  // renderer 缺省 auto：逐个成节点的点超过 3000 个就改用画布；垫层与画布由元素生成
  chart.series = [
    { mark: "scatter", x: "load", y: "north", name: "北区" },
    { mark: "scatter", x: "load", y: "south", name: "南区" },
  ];
  chart.xAxis = { title: "并发数" };
  chart.yAxis = { title: "响应时间（ms）" };
</script>
```

### 百万点采集曲线

data 写成 createColumnStore 建的列式数据：一百万个采样点按像素列降采样，尖峰不丢；缩放、悬停、键盘与数据表照常

```vue
<script setup lang="ts">
import { createColumnStore, XhCartesianChartRoot } from "@xihan-ui/vue";

// 振动传感器 1 kHz 采样一千秒：一百万个点，由序号算出，每次打开都长一样；每隔十万个点左右有一次冲击
const count = 1_000_000;
const t = new Float64Array(count);
const v = new Float64Array(count);
const start = Date.UTC(2026, 8, 1, 8);
for (let i = 0; i < count; i++) {
  t[i] = start + i;
  v[i] = Math.sin(i / 20000) * 2 + Math.sin(i / 7) * 0.4 + (i % 99991 === 50000 ? 6 : 0);
}
const samples = createColumnStore({ fields: ["t", "v"], columns: { t, v } });

// 列式数据总是画在画布上；放大后数值轴只按窗口里露出的点取
const series = [{ mark: "line", x: "t", y: "v", name: "振幅" }] as const;
const annotations = [{ kind: "point", series: "v", at: "max" }] as const;
</script>

<template>
  <XhCartesianChartRoot
    :data="samples"
    :series="series"
    :x-axis="{ scale: 'utc' }"
    :y-axis="{ title: '振幅（mm/s）', fit: 'window' }"
    :annotations="annotations"
    zoom="x"
  >
    <template #caption>振动采集</template>
  </XhCartesianChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { createColumnStore, XhCartesianChartRoot } from "@xihan-ui/react";

// 振动传感器 1 kHz 采样一千秒：一百万个点，由序号算出，每次打开都长一样；每隔十万个点左右有一次冲击
const count = 1_000_000;
const t = new Float64Array(count);
const v = new Float64Array(count);
const start = Date.UTC(2026, 8, 1, 8);
for (let i = 0; i < count; i++) {
  t[i] = start + i;
  v[i] = Math.sin(i / 20000) * 2 + Math.sin(i / 7) * 0.4 + (i % 99991 === 50000 ? 6 : 0);
}
const samples = createColumnStore({ fields: ["t", "v"], columns: { t, v } });

// 列式数据总是画在画布上；放大后数值轴只按窗口里露出的点取
const series = [{ mark: "line", x: "t", y: "v", name: "振幅" }] as const;
const annotations = [{ kind: "point", series: "v", at: "max" }] as const;

export default function Demo(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={samples}
      series={series}
      xAxis={{ scale: "utc" }}
      yAxis={{ title: "振幅（mm/s）", fit: "window" }}
      annotations={annotations}
      zoom="x"
      caption="振动采集"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-cartesian-chart id="cartesian-chart-columns" zoom="x">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">振动采集</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="zoom-slider"></div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  import { createColumnStore } from "@xihan-ui/web-components";

  // 振动传感器 1 kHz 采样一千秒：一百万个点，由序号算出，每次打开都长一样；每隔十万个点左右有一次冲击
  const count = 1_000_000;
  const t = new Float64Array(count);
  const v = new Float64Array(count);
  const start = Date.UTC(2026, 8, 1, 8);
  for (let i = 0; i < count; i++) {
    t[i] = start + i;
    v[i] = Math.sin(i / 20000) * 2 + Math.sin(i / 7) * 0.4 + (i % 99991 === 50000 ? 6 : 0);
  }

  const chart = document.getElementById("cartesian-chart-columns");
  chart.data = createColumnStore({ fields: ["t", "v"], columns: { t, v } });
  // 列式数据总是画在画布上；放大后数值轴只按窗口里露出的点取
  chart.series = [{ mark: "line", x: "t", y: "v", name: "振幅" }];
  chart.xAxis = { scale: "utc" };
  chart.yAxis = { title: "振幅（mm/s）", fit: "window" };
  chart.annotations = [{ kind: "point", series: "v", at: "max" }];
</script>
```

### 实时行情流

列式数据仓 append 新成交，同一帧里的多次推送合成一次重画；窗口跟着最新价走，拖离末端即暂停，受控的 follow 一键回到最新

```vue
<script setup lang="ts">
import { createColumnStore, XhButton, XhCartesianChartRoot } from "@xihan-ui/vue";
import { onBeforeUnmount, onMounted, ref } from "vue";

// 最多留两万笔成交，更早的从头部挤掉；价格是确定的随机游走，每次打开都长一样
const trades = createColumnStore({ fields: ["t", "price"], capacity: 20000 });
let seed = 7;
let price = 62000;
let time = Date.UTC(2026, 8, 1);
function trade(): void {
  seed = (seed * 16807) % 2147483647;
  price += (seed / 2147483647 - 0.5) * 40;
  time += 500;
  trades.append({ t: time, price });
}
for (let i = 0; i < 5000; i++)
  trade();

// 每 100 ms 到五笔：图表按帧合并，不是每笔重画一次；挂上之后才开始推
let timer = 0;
onMounted(() => {
  timer = window.setInterval(() => {
    for (let i = 0; i < 5; i++)
      trade();
  }, 100);
});
onBeforeUnmount(() => window.clearInterval(timer));

// 初始窗口是最近十分钟；拖动、滚轮或键盘让窗口离开末端时 follow 变 false
const follow = ref(true);
const recent = { x: [new Date(time - 10 * 60_000), new Date(time)], y: null };
const series = [{ mark: "line", x: "t", y: "price", name: "BTC/USDT" }] as const;
const annotations = [{ kind: "point", series: "price", at: "last" }] as const;
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
    <XhButton variant="subtle" :disabled="follow" @click="follow = true">回到最新</XhButton>
    <XhCartesianChartRoot
      v-model:follow="follow"
      :data="trades"
      :series="series"
      :x-axis="{ scale: 'time' }"
      :y-axis="{ fit: 'window' }"
      :annotations="annotations"
      :default-window="recent"
      zoom="x"
      style="width: 100%"
    >
      <template #caption>BTC/USDT 逐笔成交</template>
    </XhCartesianChartRoot>
  </div>
</template>
```

```tsx
import type { ColumnStore } from "@xihan-ui/react";
import type { ReactNode } from "react";
import { createColumnStore, XhButton, XhCartesianChartRoot } from "@xihan-ui/react";
import { useEffect, useState } from "react";

interface Market {
  readonly trades: ColumnStore;
  readonly trade: () => void;
  readonly recent: { x: [Date, Date]; y: null };
}

// 最多留两万笔成交，更早的从头部挤掉；价格是确定的随机游走，每次打开都长一样
function createMarket(): Market {
  const trades = createColumnStore({ fields: ["t", "price"], capacity: 20000 });
  let seed = 7;
  let price = 62000;
  let time = Date.UTC(2026, 8, 1);
  const trade = (): void => {
    seed = (seed * 16807) % 2147483647;
    price += (seed / 2147483647 - 0.5) * 40;
    time += 500;
    trades.append({ t: time, price });
  };
  for (let i = 0; i < 5000; i++)
    trade();
  // 初始窗口是最近十分钟
  return { trades, trade, recent: { x: [new Date(time - 10 * 60_000), new Date(time)], y: null } };
}

const series = [{ mark: "line", x: "t", y: "price", name: "BTC/USDT" }] as const;
const annotations = [{ kind: "point", series: "price", at: "last" }] as const;

export default function Demo(): ReactNode {
  const [market] = useState(createMarket);
  // 拖动、滚轮或键盘让窗口离开末端时 follow 变 false
  const [follow, setFollow] = useState(true);
  // 每 100 ms 到五笔：图表按帧合并，不是每笔重画一次
  useEffect(() => {
    const timer = setInterval(() => {
      for (let i = 0; i < 5; i++)
        market.trade();
    }, 100);
    return () => clearInterval(timer);
  }, [market]);
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-3)", justifyItems: "start", width: "100%" }}>
      <XhButton variant="subtle" disabled={follow} onClick={() => setFollow(true)}>回到最新</XhButton>
      <XhCartesianChartRoot
        data={market.trades}
        series={series}
        xAxis={{ scale: "time" }}
        yAxis={{ fit: "window" }}
        annotations={annotations}
        defaultWindow={market.recent}
        zoom="x"
        follow={follow}
        onFollowChange={details => setFollow(details.follow)}
        style={{ width: "100%" }}
        caption="BTC/USDT 逐笔成交"
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
  <xh-button id="cartesian-chart-trades-latest" variant="subtle" disabled>
    <button data-xh-part="root">回到最新</button>
  </xh-button>
  <xh-cartesian-chart id="cartesian-chart-trades" zoom="x" follow style="width: 100%">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">BTC/USDT 逐笔成交</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="zoom-slider"></div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  import { createColumnStore } from "@xihan-ui/web-components";

  // 最多留两万笔成交，更早的从头部挤掉；价格是确定的随机游走，每次打开都长一样
  const trades = createColumnStore({ fields: ["t", "price"], capacity: 20000 });
  let seed = 7;
  let price = 62000;
  let time = Date.UTC(2026, 8, 1);
  function trade() {
    seed = (seed * 16807) % 2147483647;
    price += (seed / 2147483647 - 0.5) * 40;
    time += 500;
    trades.append({ t: time, price });
  }
  for (let i = 0; i < 5000; i++)
    trade();

  const chart = document.getElementById("cartesian-chart-trades");
  const latest = document.getElementById("cartesian-chart-trades-latest");
  // 初始窗口是最近十分钟
  chart.defaultWindow = { x: [new Date(time - 10 * 60_000), new Date(time)], y: null };
  chart.data = trades;
  chart.series = [{ mark: "line", x: "t", y: "price", name: "BTC/USDT" }];
  chart.xAxis = { scale: "time" };
  chart.yAxis = { fit: "window" };
  chart.annotations = [{ kind: "point", series: "price", at: "last" }];

  // 拖动、滚轮或键盘让窗口离开末端时 follow 变 false；写回元素才生效，按钮再把它写回 true
  chart.addEventListener("follow-change", (event) => {
    chart.follow = event.detail.follow;
    latest.disabled = event.detail.follow;
  });
  latest.addEventListener("click", () => {
    chart.follow = true;
    latest.disabled = true;
  });

  // 每 100 ms 到五笔：图表按帧合并，不是每笔重画一次；图表被移出文档就收手
  const timer = window.setInterval(() => {
    if (!chart.isConnected) {
      window.clearInterval(timer);
      return;
    }
    for (let i = 0; i < 5; i++)
      trade();
  }, 100);
</script>
```

### 股票 K 线 + 成交量

两张图接到同一份缩放窗口与激活键上联动；成交量按开收涨跌取色，数值轴写同样的 minSize 让两张图的绘图区左边对齐

```vue
<script setup lang="ts">
import type { CartesianWindow, ChartKey } from "@xihan-ui/headless";
import { XhCartesianChartRoot } from "@xihan-ui/vue";
import { ref } from "vue";

// 一年的交易日：跳过周末，按类目等距排开；开高低收与成交量由日序号算出，每次打开都长一样
const days: { day: string; open: number; high: number; low: number; close: number; volume: number }[] = [];
let close = 32;
for (let i = 0; days.length < 240; i++) {
  const date = new Date(Date.UTC(2025, 9, 1 + i));
  if (date.getUTCDay() === 0 || date.getUTCDay() === 6)
    continue;
  const open = close;
  close = Math.round((open + Math.sin(i / 5) * 0.9 + Math.sin(i / 23) * 0.6 + 0.05) * 100) / 100;
  const swing = 0.3 + Math.abs(Math.sin(i * 1.7)) * 0.8;
  days.push({
    day: `${date.getUTCMonth() + 1}/${date.getUTCDate()}`,
    open,
    high: Math.round((Math.max(open, close) + swing) * 100) / 100,
    low: Math.round((Math.min(open, close) - swing) * 100) / 100,
    close,
    volume: Math.round(80000 + Math.abs(close - open) * 60000 + Math.abs(Math.sin(i / 3)) * 40000),
  });
}

// 两张图共用窗口与激活键：缩放、平移、悬停与键盘在哪张图上做，另一张都跟着走
const range = ref<CartesianWindow>({ x: [days[180]!.day, days[239]!.day], y: null });
const activeKey = ref<ChartKey | null>(null);
const candles = [{ mark: "candlestick", x: "day", open: "open", high: "high", low: "low", close: "close", name: "示例股份" }] as const;
const volume = [{ mark: "bar", x: "day", y: "volume", name: "成交量", trend: ["open", "close"] }] as const;
// 价格铺满窗口；两根数值轴同样宽，十字准线在两张图上是同一条竖线
const valueAxis = { fit: "window", minSize: 64 } as const;
</script>

<template>
  <div :style="{ display: 'grid', gap: 'var(--xh-space-4)', width: '100%' }">
    <XhCartesianChartRoot
      v-model:window="range"
      v-model:active-key="activeKey"
      :data="days"
      :series="candles"
      :y-axis="valueAxis"
      zoom="x"
    >
      <template #caption>示例股份 · 日 K</template>
    </XhCartesianChartRoot>
    <XhCartesianChartRoot
      v-model:window="range"
      v-model:active-key="activeKey"
      :data="days"
      :series="volume"
      :y-axis="valueAxis"
      zoom="x"
    >
      <template #caption>成交量</template>
    </XhCartesianChartRoot>
  </div>
</template>
```

```tsx
import type { CartesianWindow, ChartKey } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";
import { useState } from "react";

// 一年的交易日：跳过周末，按类目等距排开；开高低收与成交量由日序号算出，每次打开都长一样
const days: { day: string; open: number; high: number; low: number; close: number; volume: number }[] = [];
let close = 32;
for (let i = 0; days.length < 240; i++) {
  const date = new Date(Date.UTC(2025, 9, 1 + i));
  if (date.getUTCDay() === 0 || date.getUTCDay() === 6)
    continue;
  const open = close;
  close = Math.round((open + Math.sin(i / 5) * 0.9 + Math.sin(i / 23) * 0.6 + 0.05) * 100) / 100;
  const swing = 0.3 + Math.abs(Math.sin(i * 1.7)) * 0.8;
  days.push({
    day: `${date.getUTCMonth() + 1}/${date.getUTCDate()}`,
    open,
    high: Math.round((Math.max(open, close) + swing) * 100) / 100,
    low: Math.round((Math.min(open, close) - swing) * 100) / 100,
    close,
    volume: Math.round(80000 + Math.abs(close - open) * 60000 + Math.abs(Math.sin(i / 3)) * 40000),
  });
}

const candles = [{ mark: "candlestick", x: "day", open: "open", high: "high", low: "low", close: "close", name: "示例股份" }] as const;
const volume = [{ mark: "bar", x: "day", y: "volume", name: "成交量", trend: ["open", "close"] }] as const;
// 价格铺满窗口；两根数值轴同样宽，十字准线在两张图上是同一条竖线
const valueAxis = { fit: "window", minSize: 64 } as const;

export default function Demo(): ReactNode {
  // 两张图共用窗口与激活键：缩放、平移、悬停与键盘在哪张图上做，另一张都跟着走
  const [range, setRange] = useState<CartesianWindow>({ x: [days[180]!.day, days[239]!.day], y: null });
  const [activeKey, setActiveKey] = useState<ChartKey | null>(null);
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-4)", width: "100%" }}>
      <XhCartesianChartRoot
        data={days}
        series={candles}
        yAxis={valueAxis}
        zoom="x"
        window={range}
        onWindowChange={details => setRange(details.window)}
        activeKey={activeKey}
        onActiveKeyChange={details => setActiveKey(details.activeKey)}
        caption="示例股份 · 日 K"
      />
      <XhCartesianChartRoot
        data={days}
        series={volume}
        yAxis={valueAxis}
        zoom="x"
        window={range}
        onWindowChange={details => setRange(details.window)}
        activeKey={activeKey}
        onActiveKeyChange={details => setActiveKey(details.activeKey)}
        caption="成交量"
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4); width: 100%">
  <xh-cartesian-chart id="cartesian-chart-market-kline" zoom="x">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">示例股份 · 日 K</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="zoom-slider"></div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
  <xh-cartesian-chart id="cartesian-chart-market-volume" zoom="x">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">成交量</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="zoom-slider"></div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-cartesian-chart>
</div>

<script type="module">
  // 一年的交易日：跳过周末，按类目等距排开；开高低收与成交量由日序号算出，每次打开都长一样
  const days = [];
  let close = 32;
  for (let i = 0; days.length < 240; i++) {
    const date = new Date(Date.UTC(2025, 9, 1 + i));
    if (date.getUTCDay() === 0 || date.getUTCDay() === 6)
      continue;
    const open = close;
    close = Math.round((open + Math.sin(i / 5) * 0.9 + Math.sin(i / 23) * 0.6 + 0.05) * 100) / 100;
    const swing = 0.3 + Math.abs(Math.sin(i * 1.7)) * 0.8;
    days.push({
      day: `${date.getUTCMonth() + 1}/${date.getUTCDate()}`,
      open,
      high: Math.round((Math.max(open, close) + swing) * 100) / 100,
      low: Math.round((Math.min(open, close) - swing) * 100) / 100,
      close,
      volume: Math.round(80000 + Math.abs(close - open) * 60000 + Math.abs(Math.sin(i / 3)) * 40000),
    });
  }
  const kline = document.getElementById("cartesian-chart-market-kline");
  const volume = document.getElementById("cartesian-chart-market-volume");
  // 价格铺满窗口；两根数值轴同样宽，十字准线在两张图上是同一条竖线
  const valueAxis = { fit: "window", minSize: 64 };
  kline.data = days;
  kline.series = [{ mark: "candlestick", x: "day", open: "open", high: "high", low: "low", close: "close", name: "示例股份" }];
  kline.yAxis = valueAxis;
  volume.data = days;
  volume.series = [{ mark: "bar", x: "day", y: "volume", name: "成交量", trend: ["open", "close"] }];
  volume.yAxis = valueAxis;

  // 两张图共用窗口与激活键：缩放、平移、悬停与键盘在哪张图上做，另一张都跟着走
  const recent = { x: [days[180].day, days[239].day], y: null };
  kline.window = recent;
  volume.window = recent;
  for (const chart of [kline, volume]) {
    chart.addEventListener("window-change", (event) => {
      kline.window = event.detail.window;
      volume.window = event.detail.window;
    });
    chart.addEventListener("active-key-change", (event) => {
      kline.activeKey = event.detail.activeKey;
      volume.activeKey = event.detail.activeKey;
    });
  }
</script>
```

### 配色方案

祖先写上 data-xh-chart-palette 整套换掉分类色槽：主题单色随品牌色由深到浅，柔和品牌、莫兰迪柔彩各是一套；写在 html 上即全站生效

```vue
<script setup lang="ts">
import { XhCartesianChartRoot, XhRadioGroupRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const quarters = [
  { quarter: "一季度", north: 42, east: 51, south: 38, west: 26 },
  { quarter: "二季度", north: 48, east: 56, south: 41, west: 30 },
  { quarter: "三季度", north: 45, east: 62, south: 47, west: 33 },
  { quarter: "四季度", north: 57, east: 68, south: 52, west: 37 },
];

const schemes = [
  { value: "categorical", label: "多彩分类" },
  { value: "monochrome", label: "主题单色" },
  { value: "brand", label: "柔和品牌" },
  { value: "muted", label: "莫兰迪柔彩" },
];

const scheme = ref<string | null>("monochrome");
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
    <XhRadioGroupRoot v-model:value="scheme" variant="segmented" :collection="schemes" aria-label="配色方案" />
    <div :data-xh-chart-palette="scheme ?? undefined" style="width: 100%">
      <XhCartesianChartRoot
        :data="quarters"
        :series="[
          { mark: 'bar', x: 'quarter', y: 'north', name: '华北' },
          { mark: 'bar', x: 'quarter', y: 'east', name: '华东' },
          { mark: 'bar', x: 'quarter', y: 'south', name: '华南' },
          { mark: 'bar', x: 'quarter', y: 'west', name: '西部' },
        ]"
      >
        <template #caption>
          各区域季度销售额（万元）
        </template>
      </XhCartesianChartRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCartesianChartRoot, XhRadioGroupRoot } from "@xihan-ui/react";
import { useState } from "react";

const quarters = [
  { quarter: "一季度", north: 42, east: 51, south: 38, west: 26 },
  { quarter: "二季度", north: 48, east: 56, south: 41, west: 30 },
  { quarter: "三季度", north: 45, east: 62, south: 47, west: 33 },
  { quarter: "四季度", north: 57, east: 68, south: 52, west: 37 },
];

const series = [
  { mark: "bar", x: "quarter", y: "north", name: "华北" },
  { mark: "bar", x: "quarter", y: "east", name: "华东" },
  { mark: "bar", x: "quarter", y: "south", name: "华南" },
  { mark: "bar", x: "quarter", y: "west", name: "西部" },
] as const;

const schemes = [
  { value: "categorical", label: "多彩分类" },
  { value: "monochrome", label: "主题单色" },
  { value: "brand", label: "柔和品牌" },
  { value: "muted", label: "莫兰迪柔彩" },
];

export default function Demo(): ReactNode {
  const [scheme, setScheme] = useState<string | null>("monochrome");
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-3)", justifyItems: "start", width: "100%" }}>
      <XhRadioGroupRoot
        variant="segmented"
        value={scheme}
        onValueChange={details => setScheme(details.value)}
        collection={schemes}
        aria-label="配色方案"
      />
      <div data-xh-chart-palette={scheme ?? undefined} style={{ width: "100%" }}>
        <XhCartesianChartRoot data={quarters} series={series} caption="各区域季度销售额（万元）" />
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
  <xh-radio-group id="cartesian-chart-palette-choice" variant="segmented" default-value="monochrome">
    <div data-xh-part="root" aria-label="配色方案">
      <span data-xh-part="thumb"></span>
      <div data-xh-part="item" value="categorical">
        <span data-xh-part="item-text">多彩分类</span>
      </div>
      <div data-xh-part="item" value="monochrome">
        <span data-xh-part="item-text">主题单色</span>
      </div>
      <div data-xh-part="item" value="brand">
        <span data-xh-part="item-text">柔和品牌</span>
      </div>
      <div data-xh-part="item" value="muted">
        <span data-xh-part="item-text">莫兰迪柔彩</span>
      </div>
    </div>
  </xh-radio-group>
  <div id="cartesian-chart-palette-host" data-xh-chart-palette="monochrome" style="width: 100%">
    <xh-cartesian-chart id="cartesian-chart-palette">
      <figure data-xh-part="root">
        <figcaption data-xh-part="caption">各区域季度销售额（万元）</figcaption>
        <div data-xh-part="legend"></div>
        <div data-xh-part="viewport">
          <svg data-xh-part="plot"></svg>
          <div data-xh-part="empty"></div>
        </div>
        <div data-xh-part="tooltip"></div>
      </figure>
    </xh-cartesian-chart>
  </div>
</div>

<script type="module">
  const chart = document.getElementById("cartesian-chart-palette");
  const host = document.getElementById("cartesian-chart-palette-host");
  chart.data = [
    { quarter: "一季度", north: 42, east: 51, south: 38, west: 26 },
    { quarter: "二季度", north: 48, east: 56, south: 41, west: 30 },
    { quarter: "三季度", north: 45, east: 62, south: 47, west: 33 },
    { quarter: "四季度", north: 57, east: 68, south: 52, west: 37 },
  ];
  chart.series = [
    { mark: "bar", x: "quarter", y: "north", name: "华北" },
    { mark: "bar", x: "quarter", y: "east", name: "华东" },
    { mark: "bar", x: "quarter", y: "south", name: "华南" },
    { mark: "bar", x: "quarter", y: "west", name: "西部" },
  ];
  // 配色方案是环境属性：写在任意祖先上，其中的图表一起换色
  document.getElementById("cartesian-chart-palette-choice").addEventListener("value-change", (event) => {
    host.setAttribute("data-xh-chart-palette", event.detail.value);
  });
</script>
```

## 设计指引

### 何时使用

- 比较若干类目上的数值：各月销售额、各渠道转化量。
- 观察一个量随时间的变化趋势，或几个量的走势是否同步。
- 查看整体由哪几部分构成、各部分占比如何随类目变化（堆叠、百分比堆叠）。
- 看两个量之间有没有关系、点在哪里扎堆、有没有离群的点（散点）；再叠一个量用面积表达（气泡）。
- 看价格在每个周期里怎么走（K 线）：开盘、最高、最低、收盘四个价画在同一根上。
- 比较几组数的分布：中位数、四分位与离群点（箱线），或分布的轮廓（小提琴）。
- 看一个量的分布形状（直方图）：柱的 `x` 写成分箱区间，不要把每个取值当成一个类目画柱。
- 行情与采集：几十万到上百万个点，或一直在追加的实时数据，用列式数据，见[大数据与实时数据](../guide/charts#大数据与实时数据)。

### 何时不用

- 只报告一个数，或一个数与它的同比：使用[统计数值](./statistic)。
- 少量类目在整体中的占比：使用[饼图](./pie-chart)。
- 类目多于 7 个且每个都需要读出准确数字：使用[表格](./table)，或表格与图并列。
- 两个量纲（如金额与转化率）：画两张图并用 `activeKey` 联动，不在一张图里放第二根 y 轴。两根 y 轴的零点与比例都可以任意选，读者会把两条线的交叉读成含义，而它只是刻度选择的巧合。
- 看强度分布而不是具体数值：使用[热力图](./heatmap)。

### 相近组件

| 组件 | 数据形状 | 适合 |
| --- | --- | --- |
| [饼图](./pie-chart) | 一组类目各一个数（`nameField` / `valueField`），部分之和就是那个整体 | 少量类目的占比 |
| [漏斗图](./funnel-chart) | 按先后排好的阶段，每阶段一个数，相邻阶段之间写转化率（`conversion`） | 流程里逐级留下多少 |
| [雷达图](./radar-chart) | 少数几个实体，每个在同一组指标（`indicators`）上各有一个数 | 几个实体的长短画像 |
| [热力图](./heatmap) | 按日期（`{ date, count }`）或行列（`{ row, column, value }`）定位的格子，数值分档成颜色深浅 | 看分布、节奏与空档 |
| [迷你图](./sparkline) | 一串数，没有坐标轴、图例与提示框，高度缺省一行字高 | 表格单元格、指标卡里的走势 |

### 特性

- 颜色、纹理、联动、提示框、加载、入场与过渡、缩放与刷选、列式数据与画布渲染等共用行为见[图表共用约定](../guide/charts)，下面只写直角坐标图自己的部分。
- 系列用 `mark` 区分画法：`bar`、`line`、`scatter`、`candlestick` 与 `boxplot`，同一张图可以混放，共用坐标轴。`x` 是自变量、`y` 是数值，与屏幕方向无关：`orientation="horizontal"` 把整张图转置成条形图，`xAxis` / `yAxis` 的配置不用跟着对调。
- 比例尺缺省按数据推断：含柱系列或自变量不是数字与日期时为 `band`，自变量是 `Date` 时为 `time`，是数字时为 `linear`。`scale` 可显式取 `band` / `point` / `linear` / `log` / `sqrt` / `pow` / `symlog` / `time` / `utc`：`log` 的定义域必须全为正数；`pow` 的指数写在 `exponent`（正的有限数，缺省 1）；跨越正负、含 0 的长尾数据用 `symlog`，常数写在 `constant`（正数，缺省 1，越小越接近对数）。参数无效时报 `chart.scale-param`。时间轴的 `timeZone`（IANA 时区名）让整点、整天、月初这些刻度落在那个时区的墙上时间上，标签、提示框、可及名与数据表里的日期都按它写，看的人在哪个时区都一样；缺省 `time` 按运行环境所在时区、`utc` 按 UTC。
- 有柱系列时数值轴强制包含 0：柱的长度就是它编码的量；只有折线时定义域贴合数据，要从 0 起时写 `yAxis.zero`。数值轴两端缺省取整到刻度上（`nice`），刻度数量按绘图区长度估算，`ticks` 可给数量提示或显式的刻度值。类目轴的顺序缺省是数据中首次出现的顺序，只在 `xAxis.domain` 里的类目也会占位。
- 同一 `stack` 名的系列堆叠在一起：柱逐段累加，折线成为堆叠面积；`stackOffset: 'expand'` 时数值轴随之换成百分比格式。折线另有 `silhouette`（以 0 为中线上下对称）与 `wiggle`（流图），这两种只表达每层的厚度。不堆叠的柱系列并排分组，柱厚不超过 `--xh-chart-bar-max`（缺省 24px），多出的空间留作类目间距；柱只在离基线最远的一端有圆角。
- 柱的 `x` 写成 `[起, 止]` 是分箱区间（直方图），分箱本身用 `@xihan-ui/viz` 的 `bin()` 或由后端算好再给；柱与折线的 `y` 写成 `[下, 上]` 是区间，折线只铺一条区间带、不画线（置信区间、正常范围）。止点不在起点之后、下端高于上端时报 `chart.invalid-range`。
- 柱的 `shape: 'lollipop'` 画棒棒糖，`y` 是区间时成哑铃，只有上端的点可聚焦；`waterfall` 的相邻两步之间连一道结构色的细线（`connector` 部件），缺失的一步不画、不改累计，数据标签与可及名写这一步的增减、小计写累计值；`trend: [from, to]` 按两个字段的涨跌取色，成交量随 K 线写 `['open', 'close']`，与瀑布同写报 `chart.option-conflict`。
- `boxplot`：`y` 写字段名时，同一个 x 上的全部行是一组原始值，按 R-7 求四分位，须线到 1.5 倍四分距以内最远的点；`y` 写成 `{ min, q1, median, q3, max }` 时直接用算好的五数，须依次不减，否则报 `chart.invalid-range`。`style: 'violin'` 用核密度画出每组分布的轮廓，要原始值，否则报 `chart.violin-raw`。可及名、提示框与数据表写出五数（`translations.boxLabel` / `boxColumns`），锚点落在中位数。
- `candlestick`：`open` / `high` / `low` / `close` 四个字段，系列 `id` 缺省取收盘字段；数值轴盖住最低与最高价、不强制含 0。收盘不低于开盘为涨、低于开盘为跌，强制色下涨空心、跌实心。不满足 low ≤ open、close ≤ high 时报 `chart.ohlc-range`。可及名、提示框与数据表写出四个价（`translations.ohlcLabel` / `ohlcColumns`），锚点与十字准线落在收盘价。
- 折线的 `curve`：`monotone` 平滑且不越过数据点；`step` / `step-before` / `step-after` 画成阶梯，台阶分别落在两点正中、前一点与后一点处，适合在某一刻跳变的量。`symbols: 'auto'` 在相邻点间距不小于 16px 时才画点，聚焦或悬停到的那一个点总会画出。点比绘图区的像素多一倍以上时降采样（保留峰谷），锚点、焦点、提示框与数据表仍是全部数据。
- 散点每行一个点：只有散点时自变量按连续轴推断、两个方向都画网格；点的形状随色槽依次取圆、方、菱形、三角……颜色分不清时形状还分得开。气泡（`size`）最大的点半径等于柱厚上限，大的先画、小的压在上面；按值着色（`color`）只用色阶上从 30% 起的一段，最浅的一段压在承载面上看不清，图例末尾多一条色阶（`translations.colorLabel`）；提示框里气泡的大小名取 `translations.sizeLabel`。
- `annotations` 画帮读者读数的参照：`line` 参考线、`band` 参考带（两者的值计入定义域，数据之外的目标也看得到）、`point` 标出某个系列的最大、最小、最后一个或指定 x 上的数据、`average` 平均线、`trend` 最小二乘直线或移动平均（`window` 缺省 3）。参考带垫在数据之下，参考线是结构色的虚线，其余取所属系列的颜色、随系列淡出与隐藏；标签缺省写值，平均线写 `translations.averageLabel` 加均值。指向不存在的系列或不在轴上的类目时报 `chart.annotation-target`，只少画这一条。
- 标签按重要性落位：注释的标签最先，其次合计（`totals`）与线尾标签（`endLabel`，挤不下时去掉末值最小的），最后逐个数据的标签（`labels`）；它们都只给眼睛看，数值由可及名、摘要与数据表承担。
- 提示框缺省按系列推断：只有散点时 `item`，否则 `axis`。`axis` 吸附到最近的键，列出该键上全部可见系列，不淡出其余系列；`item` 只报告离指针最近的那一个数据，并淡出其余系列。`tooltipOrder` 只改提示框里的行序，回调里的 `items` 仍按图例次序。
- 坐标轴的 `minSize`（px）让这根轴至少占这么厚，上下叠放的几张图写同一个值，绘图区的那一边就对齐。`yAxis.fit: 'window'` 让数值轴只按缩放窗口里露出的数据取，行情放大后价格铺满纵向；`xAxis.ordinal`（只用于列式数据）让自变量按点等距排列、跳过休市与周末，缩放窗口仍写自变量的值；写在对象数组上报 `chart.option-conflict`，对象数组要跳过休市时把键写成文字画在类目轴上。
- 数据更新时标记按自变量的值对齐而不是按位置：类目换了次序时柱滑到新位置，时间序列往后推一格时整条线平移、新点从边上进来。全部系列被隐藏时坐标轴保留，图例仍可把系列点回来。
- Web Components 侧的数据、系列与坐标轴只走 JS property；朝向、提示框模式、`loading` 与 `locale` 另有同名属性，类目键的 `activeKey` 可写成 `active-key` 属性，数值与日期键走 property。外壳里可以另放一个空的 `zoom-slider`；元素的 `currentRenderer` 读出 `renderer="auto"` 解析的结果。

### 最佳实践

- 为图写标题：`caption` 是图的可访问名称，也是读者判断这张图在说什么的第一处。
- 折线不超过 4 条时，用 `endLabel` 把系列名写在线尾，读者不用在图例与线之间来回对照。
- 只在读者要读出准确数字时打开数据标签；每根柱都写数的图更像一张表，这时直接给表格。
- 类目名较长、或类目较多需要竖向滚读时改用横向条形图，而不是让横轴标签斜着排：竖排的类目名可以完整读出。
- 柱状图的类目顺序本身就是信息：没有自然顺序（如月份）的类目按数值排序后再给组件，组件不排序。
- 一张图的系列保持在 5 个以内，超过时读者需要反复对照图例；系列之间需要逐个比较时考虑分成几张小图。
- 自变量是时间时给 `Date`，不要先格式化成字符串：字符串会被当成类目，间隔不均匀的日期会被画成等距。
- 堆叠只在各部分之和有意义时使用：堆叠后只有最底下一段和总量能准确比较，中间各段的起点不齐。
- 行情看板把 K 线与成交量上下叠成两张图：共用 `window` 与 `activeKey`，两根数值轴写同一个 `minSize`，十字准线与窗口一条竖线贯通；成交量的柱写 `trend: ['open', 'close']`。

### 反模式

- 柱状图的数值轴不从 0 起：组件已强制包含 0，不要用 `min` 把它截掉。
- 用颜色区分同一个系列里的类目：颜色区分的是系列，类目已在坐标轴上。
- 把几十个系列放进同一张图，再靠图例逐个点开：这时需要的是表格或筛选。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-cartesian-chart>` |
| Vue / React 组件 | `XhCartesianChartCaption` `XhCartesianChartEmpty` `XhCartesianChartLegend` `XhCartesianChartPlot` `XhCartesianChartRoot` `XhCartesianChartTooltip` `XhCartesianChartViewport` `XhCartesianChartZoomSlider` |
| Vue 组合式函数 | `useCartesianChart` |
| 状态机 | `cartesianChartMachine` |
| 皮肤 | `@xihan-ui/styles/cartesian-chart.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `data` | `readonly ChartRow[] \| ColumnSource` |  | 数据：对象数组，系列用字段名把列映射到通道；或 createColumnStore 建的列式数据，走大数据的管线、总是画在画布上。 |
| `series` | `readonly CartesianSeries[]` |  |  |
| `xAxis` | `CartesianAxis` |  |  |
| `yAxis` | `CartesianAxis` |  |  |
| `orientation` | `CartesianOrientation` |  | 朝向，缺省 vertical。 |
| `renderer` | `CartesianRenderer` |  | 数据层画在哪：svg、canvas，或 auto（缺省）——数据层逐个成节点的标记超过节点预算时改用画布。 画布只画数据层：坐标轴、网格、注释、焦点代理、摘要与数据表仍是 SVG / DOM。 |
| `trigger` | `CartesianTrigger` |  | 提示框汇报什么；缺省含柱或折线时 axis，只有散点时 item。 |
| `totals` | `boolean` |  | 堆叠柱的合计：每个堆叠组在最外端写出合计，含负值时正负两端各写一个；百分比堆叠不写。缺省 false。 |
| `tooltipOrder` | `CartesianTooltipOrder` |  | 提示框里各系列的行序，缺省 series（按图例次序）；系列多、要一眼找到最大的时按数值排。 |
| `palette` | `ChartPalette` |  | 顺序色阶的色板：按值着色的点与色阶图例换到这个色相上；不写时取顺序色阶令牌。 |
| `annotations` | `readonly CartesianAnnotation[]` |  | 注释：参考线、参考带、标出的数据、平均线与趋势线；只给眼睛看，摘要写出参考线、参考带与平均线。 |
| `zoom` | `CartesianZoom` |  | 缩放：x 沿自变量轴、y 沿数值轴、xy 两个方向，缺省 none。开启后按住 Ctrl（⌘）滚轮、触屏捏合、键盘 + / − 缩放， 放大后拖动绘图区平移；自变量方向可缩放时缩放条（zoom-slider）可用。 |
| `window` | `CartesianWindow` |  | 缩放窗口（受控）：两根轴各露出的一段，写定义域里的值；不写或写 null 的轴是整条。 |
| `defaultWindow` | `CartesianWindow` |  | 初始缩放窗口（非受控）。 |
| `onWindowChange` | `(details: CartesianWindowChangeDetails) => void` |  | 滚轮、捏合、拖动、键盘或缩放条改了窗口时通知。 |
| `follow` | `boolean` |  | 缩放窗口跟随最新的数据（受控）：窗口右端贴着数据末端时，新数据到来窗口随之右移、宽度不变。 拖动、滚轮或键盘让窗口右端离开数据末端即变为 false，回到末端变回 true；写成 true 时窗口一步跳到末端。 |
| `defaultFollow` | `boolean` |  | 初始是否跟随（非受控），缺省 true。 |
| `onFollowChange` | `(details: CartesianFollowChangeDetails) => void` |  | 跟随的开关变了：用户把窗口拖离或拖回数据末端时通知。 |
| `brush` | `CartesianBrush` |  | 刷选：x 沿自变量轴、y 沿数值轴、xy 框矩形，缺省 none。开启后在绘图区拖动即刷选（放大后改用缩放条或键盘平移）， Shift + 方向键从锚点起沿自变量扩展或收缩，Escape 清掉。 |
| `brushSelection` | `CartesianBrushSelection \| null` |  | 刷选的范围（受控）：定义域里的值，写法同缩放窗口；null 为没有刷选。 |
| `defaultBrushSelection` | `CartesianBrushSelection \| null` |  | 初始刷选范围（非受控）。 |
| `onBrushSelectionChange` | `(details: CartesianBrushSelectionChangeDetails) => void` |  | 刷选的范围变了：指针松手时派发一次，键盘每按一次派发一次。 |
| `translations` | `Partial<CartesianChartTranslations>` |  |  |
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

### CartesianSeries

`series` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `mark` | `'bar'` | 是 |  |
| `x` | `string \| readonly [string, string]` | 是 | 自变量字段。写成二元组 [起, 止] 是分箱区间（直方图）：柱按区间的真实宽度画，自变量轴是数值轴， 相邻两箱之间留一道表面间隙；提示框、可及名与数据表把键写成「起 – 止」。 |
| `y` | `string \| readonly [string, string]` | 是 | 数值字段。写成二元组 [下, 上] 是区间：柱从下端画到上端浮着（浮动柱，数值轴不强制含 0）， 棒棒糖形态时两头各一个点（哑铃）；提示框、可及名与数据表写成「下 – 上」。区间不参与堆叠。 |
| `shape` | `'bar' \| 'lollipop'` |  | 形态：bar 实心柱（缺省），lollipop 一根细杆顶一个点，类目多、柱挤在一起时更轻。 |
| `stack` | `string` |  | 同名的柱系列堆叠在一起。 |
| `stackOffset` | `'none' \| 'expand' \| 'diverging'` |  | 堆叠方式：none 逐段累加，expand 每列归一成百分比，diverging 正值向上、负值向下；同一堆叠组须一致。含负值时缺省 diverging。 |
| `labels` | `'none' \| 'inside' \| 'end'` |  | 数据标签：inside 写在柱内居中，end 写在柱的远端外侧（负值翻到另一侧；堆叠中的段写在段内的远端）。 放不下、与更要紧的标签重叠时不写。缺省 none。 |
| `waterfall` | `{ total?: string }` |  | 瀑布：每一步接在上一步的累计值上，涨取涨色、跌取跌色；total 字段为真的行是小计，从 0 画到当前累计值， 它的 y 被忽略。相邻两步之间连一道细线。瀑布不参与堆叠。 |
| `trend` | `readonly [string, string]` |  | 按两个字段的涨跌取色：to ≥ from 为涨、否则为跌，取涨跌色（成交量随 K 线写 ['open', 'close']）； 两个字段缺一个的行保持系列色。瀑布按每一步的增减取色，不与它同写。 |
| `id` | `string` |  | 系列 id，缺省取 y 的字段名；图例显隐、hiddenSeries 与部件上的 data-series-id 都用它。 |
| `name` | `string` |  | 图例与提示框里的名字，缺省同 id。 |
| `slot` | `number` |  | 固定色槽 1–8：同一业务实体在不同图表里保持同色。 |
| `tone` | `Tone` |  | 语义系列：颜色本身带好坏含义时写语气，改用语气色；同一张图不混用分类色与语气色。 |
| `curve` | `CartesianCurve` |  | 插值，缺省 linear。 |
| `area` | `boolean` |  | 画面积：折线下铺一层系列色淡洗。 |
| `symbols` | `'auto' \| 'always' \| 'none'` |  | 数据点：auto 点间距足够时显示，always 始终显示，none 不显示。缺省 auto。 |
| `connectNulls` | `boolean` |  | 缺失值处连上而不断开，缺省 false。 |
| `endLabel` | `boolean` |  | 线尾标签：在折线末端写系列名与末值，几条线挤在一起时上下推开；系列不多时可以代替图例。缺省 false。 |
| `size` | `string` |  | 气泡：按面积映射这个字段（半径取平方根），全部散点系列共用一把尺；缺失、负值或 0 的行不画。 |
| `symbol` | `SymbolName` |  | 点的形状；缺省按色槽依次取圆、方、菱形、三角……颜色之外再多一道身份。 |
| `jitter` | `number` |  | 类目轴上的横向抖动：类目步长的比例 0–1。以数据身份为种子，重渲染不跳；数据会换序时给 datumId，同一个点才落在同一处。缺省 0。 |
| `datumId` | `string` |  | 数据身份字段：过渡里同一个点从旧位置滑到新位置、抖动的种子都取它；缺省按 x 与同一 x 上的出现次序。 |
| `color` | `string` |  | 按值着色：点的颜色取这个字段在顺序色阶上的位置，全部按值着色的系列共用一把尺，图例里多一条色阶。 写了它，这个系列不再取分类色（形状照旧随色槽）；这个字段缺失的点取色阶中点。 |
| `open` | `string` | 是 |  |
| `high` | `string` | 是 |  |
| `low` | `string` | 是 |  |
| `close` | `string` | 是 |  |
| `style` | `'candle' \| 'ohlc'` |  | candle 蜡烛（实体加影线，缺省），ohlc 美国线（竖线加左开右收两道短横）。 |
| `outliers` | `boolean` |  | 画离群点，缺省 true；false 时须线直达最小与最大值。 |

### CartesianAnnotation

`annotations` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `kind` | `'line'` | 是 | 参考线：目标、阈值、上一期的水平。 |
| `axis` | `'x' \| 'y'` | 是 |  |
| `value` | `number \| string \| Date` | 是 |  |
| `label` | `string` |  |  |
| `from` | `number \| string \| Date` | 是 |  |
| `to` | `number \| string \| Date` | 是 |  |
| `series` | `string` | 是 |  |
| `at` | `'max' \| 'min' \| 'last' \| { x: number \| string \| Date }` | 是 |  |
| `method` | `'linear' \| 'moving-average'` | 是 |  |
| `window` | `number` |  |  |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `hidden-series-change` | `ChartHiddenSeriesChangeDetails` | 图例切换显隐；detail 为 `{ hiddenSeries: string[] }` |
| `active-key-change` | `ChartActiveKeyChangeDetails` | 指针或键盘换了激活的键；detail 为 `{ activeKey }`，收起时为 null |
| `window-change` | `CartesianWindowChangeDetails` | 滚轮、捏合、拖动、键盘或缩放条改了缩放窗口；detail 为 `{ window }` |
| `follow-change` | `CartesianFollowChangeDetails` | 用户把窗口拖离或拖回数据末端，跟随的开关变了；detail 为 `{ follow }` |
| `brush-selection-change` | `CartesianBrushSelectionChangeDetails` | 刷选范围变了（指针松手时一次，键盘每按一次）；detail 为 `{ selection, data }` |
| `datum-active` | `ChartDatumDetails` | 悬停或聚焦到某个数据；detail 为数据详情，收起时为 null |
| `datum-press` | `ChartDatumDetails` | 指针点击、Enter 或 Space 按在某个数据上；detail 为数据详情 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhCartesianChartRoot` | `default` | `CartesianChartRootSlotProps` | 自行摆放部件；不写时铺开缺省结构：图例、视口（绘图区与空态）、提示框。 |
| `XhCartesianChartRoot` | `caption` | — | 缺省结构里的标题内容。 |
| `XhCartesianChartRoot` | `tooltip` | `CartesianChartTooltipSlotProps` | 缺省结构里的提示框内容。 |
| `XhCartesianChartRoot` | `empty` | — | 缺省结构里的空态内容。 |
| `XhCartesianChartTooltip` | `default` | `CartesianChartTooltipSlotProps` |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhCartesianChartRoot` | `caption` | `ReactNode` |  | 缺省结构里的标题内容。 |
| `XhCartesianChartRoot` | `renderTooltip` | `(props: CartesianChartTooltipSlotProps) => ReactNode` |  | 缺省结构里的提示框内容。 |
| `XhCartesianChartRoot` | `empty` | `ReactNode` |  | 缺省结构里的空态内容。 |
| `XhCartesianChartRoot` | `children` | `SlotChildren<CartesianChartRootSlotProps>` |  | 自行摆放部件；不写时铺开缺省结构：图例、视口（绘图区与空态）、提示框。 |
| `XhCartesianChartTooltip` | `children` | `SlotChildren<CartesianChartTooltipSlotProps>` |  | 替换缺省内容；函数式 children 拿到激活的数据与缺省的内容模型。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'error'（条件成立时才出现） |
| `tooltip` | 'visible' \| 'hidden' |
| `empty` | 'loading'（条件成立时才出现） |

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`WINDOW.SET` · `DRAG.START` · `DRAG.END` · `BRUSH.START` · `BRUSH.MOVE` · `BRUSH.END` · `BRUSH.SET` · `BRUSH.ANCHOR` · `DATA.TICK`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `model` | `CartesianModel` | 管线产物：比例尺、布局、场景与无障碍模型。 |
| `renderer` | `'svg' \| 'canvas'` | 解析后的渲染器：数据层画在 SVG 还是画布上。 |
| `layers` | `CartesianLayers` | 按渲染器分好层的标记：适配器照它画垫层与绘图区，不自己拼层序。 |
| `scene` | `Scene` | 要画的场景；尚未测量时为空场景。 |
| `overlay` | `CartesianOverlay` | 前景层：随激活与聚焦变化的标记。绘图区按 back → under → data → over 的次序画： 十字准线与类目带淡底在数据之下，激活的点与焦点环在数据之上。 |
| `measured` | `boolean` | 视口尚未测量（服务端与首帧）：绘图区只输出空的 svg。 |
| `empty` | `boolean` | 没有可画的数据：空态部件据此显示。 |
| `legendItems` | `readonly CartesianLegendItem[]` |  |
| `legendScale` | `CartesianLegendScale \| null` | 按值着色时图例里的色阶；没有按值着色的系列时为 null。 |
| `patterns` | `readonly ChartPattern[]` | 各系列的纹理：画在绘图区的 defs 里，强制色、打印与环境开启纹理时柱与面积用它填充。 |
| `active` | `ChartDatumDetails \| null` | 激活的数据；没有时为 null。 |
| `tooltip` | `CartesianTooltipModel \| null` | 提示框内容：从没露过面时为 null；收起后留着上一回的内容供退场淡出，露不露看 getTooltipProps 的 data-state。 |
| `summary` | `string` | 摘要文字。 |
| `table` | `TableModel` | 数据表模型：视觉隐藏的数据表用它，也可以喂给 Table 组件做可见的表格视图。 |
| `emptyText` | `string` | 空态文字。 |
| `tableCaption` | `string` | 数据表的标题。 |
| `activeKey` | `ChartKey \| null` | 激活的自变量键。 |
| `hiddenSeries` | `string[]` |  |
| `toggleSeries` | `(id: string) => void` | 切换某个系列的显隐。 |
| `setFocusedDatum` | `(ref: { seriesId: string, index: number } \| null) => void` | 移动键盘锚点。只改锚点不移动 DOM 焦点，也不派发回调； 需要焦点跟随时自行调用元素的 focus()。 |
| `markTag` | `(mark: Mark) => CartesianMarkTag` | 标记画成什么元素。 |
| `zoom` | `{ readonly x: boolean, readonly y: boolean, readonly window: CartesianWindow, readonly ratio: CartesianWindowRatio }` | 缩放：两个方向能不能缩放、当前的窗口，与它在两根轴上的比例（不能缩放的方向是整条轴）。 |
| `clip` | `{ readonly id: string, readonly x: number, readonly y: number, readonly width: number, readonly height: number } \| null` | 缩放后要裁到的矩形（绘图区）与它在 defs 里的 clipPath id；没缩放连续轴与数值轴时为 null。 |
| `setWindow` | `(window: CartesianWindow) => void` | 设置缩放窗口（定义域里的值）；不能缩放的方向保持整条轴。 |
| `brush` | `{ readonly x: boolean readonly y: boolean readonly selection: CartesianBrushSelection \| null readonly rect: { readonly x: number, readonly y: number, readonly width: number, readonly height: number } \| null }` | 刷选：两个方向能不能刷、当前的范围，与它在绘图区里的矩形（没有刷选为 null）。 |
| `setBrushSelection` | `(selection: CartesianBrushSelection \| null) => void` | 设置刷选范围（定义域里的值），null 清掉；派发 onBrushSelectionChange。 |
| `getRootProps` | `() => T['element']` |  |
| `getCaptionProps` | `() => T['element']` |  |
| `getLegendProps` | `() => T['element']` |  |
| `getLegendItemProps` | `(item: CartesianLegendItem) => T['button']` |  |
| `getLegendSwatchProps` | `(item: CartesianLegendItem) => T['element']` |  |
| `getLegendLabelProps` | `(item: CartesianLegendItem) => T['element']` |  |
| `getLegendScaleProps` | `() => T['element']` | 色阶图例：名字、低端的值、渐变条、高端的值依次排开，只给眼睛看。 |
| `getLegendScaleNameProps` | `() => T['element']` |  |
| `getLegendScaleBarProps` | `() => T['element']` |  |
| `getLegendScaleValueProps` | `(edge: 'min' \| 'max') => T['element']` |  |
| `getViewportProps` | `() => T['element']` |  |
| `getPlotProps` | `() => T['element']` |  |
| `getUnderlayProps` | `() => T['element']` | 垫层：画布模式下垫在画布之下的 svg，网格、坐标轴、参考带与准线画在这里。 |
| `getCanvasProps` | `() => T['element']` | 画布：画布模式下的数据层；后备尺寸由机器按视口与 DPR 设。 |
| `getDefsProps` | `() => T['element']` | 绘图区的第一个子节点：各系列的纹理定义在这里。 |
| `getPatternProps` | `(pattern: ChartPattern) => T['element']` |  |
| `getPatternLineProps` | `(pattern: ChartPattern) => T['element']` |  |
| `getMarkProps` | `(mark: Mark) => T['element']` | 场景里一个标记的属性（含 path 的 d、文字的坐标）。 |
| `getTooltipProps` | `() => T['element']` |  |
| `getTooltipHeaderProps` | `() => T['element']` |  |
| `getTooltipRowProps` | `(row: CartesianTooltipRow) => T['element']` |  |
| `getTooltipSwatchProps` | `(row: CartesianTooltipRow) => T['element']` |  |
| `getTooltipValueProps` | `(row: CartesianTooltipRow) => T['element']` |  |
| `getTooltipNameProps` | `(row: CartesianTooltipRow) => T['element']` |  |
| `getEmptyProps` | `() => T['element']` |  |
| `getClipPathProps` | `() => T['element']` | 裁剪区：画在绘图区的 defs 里，clip 为 null 时不画。 |
| `getClipRectProps` | `() => T['element']` |  |
| `getZoomSliderProps` | `() => T['element']` | 缩放条：作者放置，轨道、窗口与两端的手柄由组件生成；自变量方向不能缩放时收起。 |
| `getZoomTrackProps` | `() => T['element']` |  |
| `getZoomWindowProps` | `() => T['element']` |  |
| `getZoomHandleProps` | `(edge: 'start' \| 'end') => T['element']` |  |
| `getZoomPreviewProps` | `() => T['element']` | 缩放条轨道里的缩略线：整条轴上的走势，只给眼睛看；轨道里跟在窗口后面，一个 svg 里一条 path。 |
| `getZoomPreviewLineProps` | `() => T['element']` |  |
| `getSummaryProps` | `() => T['element']` |  |
| `getTableRegionProps` | `() => T['element']` | 数据表的视觉隐藏区域：块级、1px、裁掉，表格放在里面；隐藏不写在表格上，表格的高度收不住。 |
| `getTableProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[工具栏（Toolbar）模式](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

绘图区是 `role="graphics-document"` 的图形文档，不是工具栏：它也只占一个 Tab 位、进去后用方向键在数据之间走，这一套约定借自工具栏模式。图例是 `role="toolbar"` 的工具栏，照工具栏模式：整体只占一个 Tab 位，左右键在图例项之间移动，Enter / Space 切换显隐。缩放条的两个手柄是 `role="slider"`，按键与滑块一致：方向键移一步，PageUp / PageDown 移一大步，Home / End 移到最远。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | 总是 | 绘图区只占一个 Tab 位：焦点落到锚点数据，首次为第一个可见系列的第一个数据；图例同样只占一个 Tab 位 |
| `ArrowRight` | 焦点在绘图区 | 沿自变量方向移到下一个键（跳过缺失值）；horizontal 时由 ArrowDown 承担；已在末尾则原地不动 |
| `ArrowLeft` | 焦点在绘图区 | 沿自变量方向移到上一个键；horizontal 时由 ArrowUp 承担 |
| `ArrowUp` | 焦点在绘图区 | 在同一个键上换到视觉次序的下一个系列（堆叠自下而上、分组自左而右），跳过隐藏系列与缺失值；horizontal 时由 ArrowRight 承担 |
| `ArrowDown` | 焦点在绘图区 | 在同一个键上换到上一个系列；horizontal 时由 ArrowLeft 承担 |
| `Home` | 焦点在绘图区 | 当前系列的第一个数据 |
| `End` | 焦点在绘图区 | 当前系列的最后一个数据 |
| `PageUp` / `PageDown` | 焦点在绘图区 | 跨 10% 的键，至少 1 个 |
| `Enter` / `Space` | 焦点在绘图区 | 报告聚焦的数据（onDatumPress） |
| `+` / `=` | 焦点在绘图区且开了 zoom | 以聚焦的数据为中心放大 1.5 倍；类目轴按整个类目缩放，每按一次至少少露一个类目，最少露出一个 |
| `-` / `_` | 焦点在绘图区且开了 zoom | 以聚焦的数据为中心缩小 1.5 倍，类目轴每按一次至少多露一个类目，到整条轴为止；焦点走出窗口时窗口平移过去 |
| `ArrowLeft` / `ArrowRight` / `ArrowDown` / `ArrowUp` / `PageUp` / `PageDown` / `Home` / `End` | 焦点在缩放条的手柄 | 左右键（下上键同）把这一端移一步：类目轴一个类目，连续轴 1%；按住 Shift 或 PageUp / PageDown 移 10%（至少一个类目），Home / End 把这一端移到能到的最远处；两端之间至少留一个类目或 1% 的轴 |
| `Shift+ArrowRight` / `Shift+ArrowLeft` / `Shift+Home` / `Shift+End` / `Shift+PageUp` / `Shift+PageDown` | 焦点在绘图区且 brush 为 x 或 xy | 从锚点起沿自变量刷到焦点所在的键，每按一次派发 onBrushSelectionChange；锚点是开始按 Shift 时焦点所在的键，松开 Shift 移动焦点后放下，范围留着；horizontal 时由 Shift+ArrowDown / Shift+ArrowUp 承担 |
| `Escape` | 提示框显示着或有刷选范围 | 收起提示框、清掉刷选（派发 onBrushSelectionChange，范围为 null），焦点留在原处；按键不拦截，外层浮层的关闭仍归它自己 |
| `ArrowLeft` / `ArrowRight` / `Home` / `End` | 焦点在图例 | 在图例项之间移动，左右键跟随文字方向的视觉次序 |
| `Enter` / `Space` | 焦点在图例项 | 切换该系列的显隐（原生按钮行为） |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-busy` | 'true'（条件成立时才出现） |
| `legend` | `aria-label` | translations.legendLabel |
| `legend` | `role` | 'toolbar' |
| `legend-item` | `aria-pressed` | 'false' \| 'true' |
| `legend-swatch` | `aria-hidden` | 'true' |
| `legend-scale` | `aria-hidden` | 'true' |
| `underlay` | `aria-hidden` | 'true' |
| `canvas` | `aria-hidden` | 'true' |
| `plot` | `aria-describedby` | `summary` 部件的 id |
| `plot` | `aria-roledescription` | translations.chartRoleDescription |
| `plot` | `role` | 'graphics-document' |
| `tooltip` | `aria-hidden` | 'true' |
| `zoom-slider` | `aria-label` | translations.zoomLabel |
| `zoom-slider` | `role` | 'group' |
| `zoom-handle` | `aria-label` | translations.zoomStartLabel \| translations.zoomEndLabel |
| `zoom-handle` | `aria-orientation` | 'horizontal' |
| `zoom-handle` | `aria-valuemax` | 100 |
| `zoom-handle` | `aria-valuemin` | 0 |
| `zoom-handle` | `aria-valuenow` | 数值 |
| `zoom-handle` | `aria-valuetext` | edgeText(shown.x[edge], edge) |
| `zoom-handle` | `role` | 'slider' |
| `zoom-preview` | `aria-hidden` | 'true' |
| `mark` | `aria-hidden` | 'true'（条件成立时才出现） |
| `mark` | `aria-label` | spec?.name（条件成立时才出现） |
| `mark` | `aria-roledescription` | translations.seriesRoleDescription（条件成立时才出现） |
| `mark` | `role` | 'graphics-object'（条件成立时才出现） |

- 根、绘图区、图例、焦点环、提示框、摘要与数据表的共用规则见[图表共用约定](../guide/charts#无障碍)。
- 每个系列是一个 `role="graphics-object"` 的分组；每根柱、每个散点、每个焦点代理点是 `role="graphics-symbol"`，名称缺省形如“键, 系列名 值”，气泡与按值着色的点在末尾补上大小与颜色对应的值。
- 摘要写系列数、自变量的范围以及每个系列的最小值与最大值，末尾按 `translations.annotationSummary` 写出参考线、参考带与平均线的名字与值（没写标签的取 `referenceLabel`）；标出的点与趋势线不写，前者的值在数据表里，后者由数据推出。
- 数据表首列是自变量（列名取 x 轴标题，没有时用 `translations.keyLabel`），其余每个可见系列一列，缺失值写 `translations.missingValue`。含散点时改为每个数据一行，系列、x、y 各一列（`translations.seriesLabel`，y 轴没有标题时用 `translations.valueLabel`），有气泡或按值着色时各加一列。
- 柱与散点直接获得焦点，散点按 x 的次序走，上下键换到另一个系列里 x 最近的点；折线由绘图区为聚焦的数据生成一个焦点代理点。放大后焦点落在窗口里的第一个数据上。
- 颜色之外，折线与柱的色标形状不同，散点的形状随色槽轮换，色阶图例只给眼睛看。

## 样式参考

### 皮肤

`@xihan-ui/styles/cartesian-chart.css` 按 `[data-scope="cartesian-chart"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-cartesian-chart` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-orientation` | 'horizontal' \| 'vertical' |
| `root` | `data-palette` | props.palette |
| `root` | `data-state` | 'error'（条件成立时才出现） |
| `root` | `data-xh-chart-part` | 'root' |
| `caption` | `data-xh-chart-part` | 'caption' |
| `legend` | `data-xh-chart-part` | 'legend' |
| `legend-item` | `data-pressed` | ''（条件成立时才出现） |
| `legend-item` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `legend-item` | `data-value` | item.id |
| `legend-item` | `data-xh-action-control` | '' |
| `legend-item` | `data-xh-action-profile` | 'text' |
| `legend-item` | `data-xh-action-size` | 'xs' |
| `legend-item` | `data-xh-action-variant` | 'ghost' |
| `legend-item` | `data-xh-chart-part` | 'legend-item' |
| `legend-item` | `data-xh-chart-pattern` | patternOf(item.id) |
| `legend-item` | `data-xh-chart-scale` | 'sequential'（条件成立时才出现） |
| `legend-item` | `data-xh-chart-slot` | 数值（条件成立时才出现） |
| `legend-swatch` | `data-mark` | 'point' \| 'line' \| 'bar' |
| `legend-swatch` | `data-symbol` | 'circle' \| 'square' \| 'diamond' \| 'triangle' \| 'triangleDown' \| 'cross' \| 'star' \| 'wye'（条件成立时才出现） |
| `legend-swatch` | `data-xh-chart-part` | 'legend-swatch' |
| `legend-scale-value` | `data-edge` | 'min' \| 'max' |
| `viewport` | `data-xh-chart-part` | 'viewport' |
| `canvas` | `data-empty` | ''（条件成立时才出现） |
| `plot` | `data-dragging` | ''（条件成立时才出现） |
| `plot` | `data-selectable` | ''（条件成立时才出现） |
| `plot` | `data-touch-axis` | 'both' \| 'horizontal' \| 'vertical'（条件成立时才出现） |
| `plot` | `data-xh-chart-part` | 'plot' |
| `plot` | `data-zoomed` | ''（条件成立时才出现） |
| `defs` | `data-xh-chart-part` | 'defs' |
| `pattern` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `pattern` | `data-xh-chart-part` | 'pattern' |
| `pattern` | `data-xh-chart-slot` | 数值（条件成立时才出现） |
| `pattern-line` | `data-xh-chart-part` | 'pattern-line' |
| `tooltip` | `data-placement` | 'top' \| 'bottom'-'right' \| 'left'（条件成立时才出现） |
| `tooltip` | `data-state` | 'visible' \| 'hidden' |
| `tooltip` | `data-xh-chart-part` | 'tooltip' |
| `tooltip-header` | `data-xh-chart-part` | 'tooltip-header' |
| `tooltip-row` | `data-current` | ''（条件成立时才出现） |
| `tooltip-row` | `data-series-id` | row.seriesId |
| `tooltip-row` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `tooltip-row` | `data-xh-chart-part` | 'tooltip-row' |
| `tooltip-row` | `data-xh-chart-pattern` | patternOf(row.seriesId) |
| `tooltip-row` | `data-xh-chart-scale` | 'sequential'（条件成立时才出现） |
| `tooltip-row` | `data-xh-chart-slot` | 数值（条件成立时才出现） |
| `tooltip-swatch` | `data-mark` | 'point' \| 'line' \| 'bar' |
| `tooltip-swatch` | `data-stop` | 'low' \| 'high'（条件成立时才出现） |
| `tooltip-swatch` | `data-symbol` | 'circle' \| 'square' \| 'diamond' \| 'triangle' \| 'triangleDown' \| 'cross' \| 'star' \| 'wye'（条件成立时才出现） |
| `tooltip-swatch` | `data-xh-chart-part` | 'tooltip-swatch' |
| `tooltip-value` | `data-xh-chart-part` | 'tooltip-value' |
| `tooltip-name` | `data-xh-chart-part` | 'tooltip-name' |
| `empty` | `data-loading` | ''（条件成立时才出现） |
| `empty` | `data-state` | 'loading'（条件成立时才出现） |
| `empty` | `data-xh-chart-part` | 'empty' |
| `empty` | `data-xh-loading-ring` | '' |
| `zoom-slider` | `data-dragging` | ''（条件成立时才出现） |
| `zoom-handle` | `data-placement` | 'start' \| 'end' |
| `mark` | `data-axis` | mark.key.slice('axis:'.length)（条件成立时才出现） |
| `mark` | `data-dimmed` | ''（条件成立时才出现） |
| `mark` | `data-drawing` | ''（条件成立时才出现） |
| `mark` | `data-kind` | 'point' \| 'line' \| 'band' \| 'average' \| 'trend'（条件成立时才出现） |
| `mark` | `data-mark` | 'line' \| 'bar' \| 'scatter' \| 'candlestick' \| 'boxplot'（条件成立时才出现） |
| `mark` | `data-placement` | 'end' \| 'inside'（条件成立时才出现） |
| `mark` | `data-series-id` | mark.key.slice('series:'.length) |
| `mark` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `mark` | `data-xh-chart-part` | 'focus-ring' \| 'leader-line'（条件成立时才出现） |
| `mark` | `data-xh-chart-pattern` | patternOf(id) |
| `mark` | `data-xh-chart-scale` | 'sequential'（条件成立时才出现） |
| `mark` | `data-xh-chart-slot` | 数值（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-cartesian-chart-bar-max` | `root` | `--xh-_chart-metric-bar-max` | `default` | `--xh-chart-bar-max` | cartesian-chart 的 root 部件 --xh-_chart-metric-bar-max 覆盖槽。 |
| `--xh-cartesian-chart-bar-radius` | `root` | `--xh-_chart-metric-radius` | `default` | `--xh-shape-inset` | cartesian-chart 的 root 部件 --xh-_chart-metric-radius 覆盖槽。 |
| `--xh-cartesian-chart-brush-bg` | `brush` | `fill` | `default` | `--xh-bg-brand-subtle` | cartesian-chart 的 brush 部件 fill 覆盖槽。 |
| `--xh-cartesian-chart-brush-border` | `brush` | `stroke` | `default` | `--xh-border-control-focus` | cartesian-chart 的 brush 部件 stroke 覆盖槽。 |
| `--xh-cartesian-chart-empty-gap` | `empty` | `gap` | `state=loading` | `--xh-space-2` | cartesian-chart 的 empty 部件 gap 覆盖槽。 |
| `--xh-cartesian-chart-gap` | `root` | `gap` | `default` | `--xh-space-3` | cartesian-chart 的 root 部件 gap 覆盖槽。 |
| `--xh-cartesian-chart-h` | `viewport` | `block-size` | `default` | `--xh-chart-height` | cartesian-chart 的 viewport 部件 block-size 覆盖槽。 |
| `--xh-cartesian-chart-legend-gap` | `legend` | `gap` | `default` | `--xh-space-1` | cartesian-chart 的 legend 部件 gap 覆盖槽。 |
| `--xh-cartesian-chart-legend-scale-bar-radius` | `legend-scale-bar` | `border-radius` | `default` | `--xh-shape-inset` | cartesian-chart 的 legend-scale-bar 部件 border-radius 覆盖槽。 |
| `--xh-cartesian-chart-legend-scale-gap` | `legend-scale` | `gap` | `default` | `--xh-space-2` | cartesian-chart 的 legend-scale 部件 gap 覆盖槽。 |
| `--xh-cartesian-chart-legend-scale-w` | `legend-scale-bar` | `inline-size` | `default` | `--xh-chart-legend-scale-width` | cartesian-chart 的 legend-scale-bar 部件 inline-size 覆盖槽。 |
| `--xh-cartesian-chart-legend-swatch-line-radius` | `legend-swatch` | `border-radius` | `mark=line` | `--xh-shape-pill` | cartesian-chart 的 legend-swatch 部件 border-radius 覆盖槽。 |
| `--xh-cartesian-chart-legend-swatch-radius` | `legend-swatch` | `border-radius` | `default` | `--xh-shape-inset` | cartesian-chart 的 legend-swatch 部件 border-radius 覆盖槽。 |
| `--xh-cartesian-chart-line-thickness` | `annotation`<br>`candle`<br>`legend-swatch`<br>`line`<br>`median`<br>`root`<br>`stem`<br>`tooltip-swatch` | `background`<br>`block-size`<br>`stroke-dasharray`<br>`stroke-width` | `@media (forced-colors: active)`<br>`@media print`<br>`default`<br>`drawing`<br>`kind=trend`<br>`mark=line`<br>`method=moving-average`<br>`not([data-drawing])`<br>`style=ohlc`<br>`where([data-xh-chart-patterns])`<br>`xh-chart-pattern`<br>`xh-chart-pattern=2`<br>`xh-chart-pattern=3`<br>`xh-chart-pattern=4`<br>`xh-chart-pattern=5`<br>`xh-chart-pattern=6`<br>`xh-chart-pattern=7`<br>`xh-chart-pattern=8`<br>`xh-chart-patterns` | `--xh-chart-line-width` | cartesian-chart 的 annotation、candle、legend-swatch、line、median、root、stem、tooltip-swatch 部件 background、block-size、stroke-dasharray、stroke-width 覆盖槽。 |
| `--xh-cartesian-chart-point-size` | `legend-swatch`<br>`root`<br>`tooltip-swatch` | `background` | `@media (forced-colors: active)`<br>`@media print`<br>`where([data-xh-chart-patterns])`<br>`xh-chart-pattern`<br>`xh-chart-pattern=1`<br>`xh-chart-pattern=2`<br>`xh-chart-pattern=3`<br>`xh-chart-pattern=4`<br>`xh-chart-pattern=5`<br>`xh-chart-pattern=6`<br>`xh-chart-pattern=7`<br>`xh-chart-pattern=8`<br>`xh-chart-patterns` | `--xh-chart-point-size` | cartesian-chart 的 legend-swatch、root、tooltip-swatch 部件 background 覆盖槽。 |
| `--xh-cartesian-chart-series-color` | `annotation`<br>`area-fill`<br>`bar`<br>`box`<br>`candle`<br>`dot`<br>`legend-item`<br>`legend-swatch`<br>`line`<br>`median`<br>`outlier`<br>`pattern-line`<br>`point`<br>`stem`<br>`tooltip-swatch`<br>`whisker`<br>`wick` | `background`<br>`border`<br>`fill`<br>`stroke` | `@media (forced-colors: active)`<br>`@media print`<br>`kind=average`<br>`kind=point`<br>`kind=trend`<br>`mark=line`<br>`mark=point`<br>`not([data-symbol='circle'], [data-symbol='square'])`<br>`style=ohlc`<br>`symbol=circle`<br>`symbol=square`<br>`tone`<br>`where([data-xh-chart-patterns])`<br>`xh-chart-pattern`<br>`xh-chart-pattern=1`<br>`xh-chart-pattern=2`<br>`xh-chart-pattern=3`<br>`xh-chart-pattern=4`<br>`xh-chart-pattern=5`<br>`xh-chart-pattern=6`<br>`xh-chart-pattern=7`<br>`xh-chart-pattern=8`<br>`xh-chart-patterns`<br>`xh-chart-slot=1`<br>`xh-chart-slot=2`<br>`xh-chart-slot=3`<br>`xh-chart-slot=4`<br>`xh-chart-slot=5`<br>`xh-chart-slot=6`<br>`xh-chart-slot=7`<br>`xh-chart-slot=8` | `--xh-_tone`<br>`--xh-chart-categorical-1`<br>`--xh-chart-categorical-2`<br>`--xh-chart-categorical-3`<br>`--xh-chart-categorical-4`<br>`--xh-chart-categorical-5`<br>`--xh-chart-categorical-6`<br>`--xh-chart-categorical-7`<br>`--xh-chart-categorical-8` | cartesian-chart 的 annotation、area-fill、bar、box、candle、dot、legend-item、legend-swatch、line、median、outlier、pattern-line、point、stem、tooltip-swatch、whisker、wick 部件 background、border、fill、stroke 覆盖槽。 |
| `--xh-cartesian-chart-tooltip-gap` | `tooltip` | `gap` | `default` | `--xh-space-1` | cartesian-chart 的 tooltip 部件 gap 覆盖槽。 |
| `--xh-cartesian-chart-tooltip-px` | `tooltip` | `padding-inline` | `default` | `--xh-surface-pad-sm` | cartesian-chart 的 tooltip 部件 padding-inline 覆盖槽。 |
| `--xh-cartesian-chart-tooltip-py` | `tooltip` | `padding-block` | `default` | `--xh-surface-pad-sm` | cartesian-chart 的 tooltip 部件 padding-block 覆盖槽。 |
| `--xh-cartesian-chart-tooltip-radius` | `tooltip` | `border-radius` | `default` | `--xh-shape-overlay` | cartesian-chart 的 tooltip 部件 border-radius 覆盖槽。 |
| `--xh-cartesian-chart-tooltip-row-gap` | `tooltip-row` | `gap` | `default` | `--xh-space-2` | cartesian-chart 的 tooltip-row 部件 gap 覆盖槽。 |
| `--xh-cartesian-chart-tooltip-shadow` | `tooltip` | `box-shadow` | `default` | `--xh-material-frosted-shadow` | cartesian-chart 的 tooltip 部件 box-shadow 覆盖槽。 |
| `--xh-cartesian-chart-tooltip-swatch-line-radius` | `tooltip-swatch` | `border-radius` | `mark=line` | `--xh-shape-pill` | cartesian-chart 的 tooltip-swatch 部件 border-radius 覆盖槽。 |
| `--xh-cartesian-chart-tooltip-swatch-radius` | `tooltip-swatch` | `border-radius` | `default` | `--xh-shape-inset` | cartesian-chart 的 tooltip-swatch 部件 border-radius 覆盖槽。 |
| `--xh-cartesian-chart-zoom-h` | `zoom-slider` | `block-size` | `default` | `--xh-space-6` | cartesian-chart 的 zoom-slider 部件 block-size 覆盖槽。 |
| `--xh-cartesian-chart-zoom-handle-bg` | `zoom-handle` | `background` | `default` | `--xh-bg-brand` | cartesian-chart 的 zoom-handle 部件 background 覆盖槽。 |
| `--xh-cartesian-chart-zoom-handle-radius` | `zoom-handle` | `border-radius` | `default` | `--xh-shape-inset` | cartesian-chart 的 zoom-handle 部件 border-radius 覆盖槽。 |
| `--xh-cartesian-chart-zoom-handle-w` | `zoom-handle` | `inline-size` | `default` | `--xh-space-2` | cartesian-chart 的 zoom-handle 部件 inline-size 覆盖槽。 |
| `--xh-cartesian-chart-zoom-preview-color` | `zoom-preview-line` | `stroke` | `default` | `--xh-chart-deemphasis` | cartesian-chart 的 zoom-preview-line 部件 stroke 覆盖槽。 |
| `--xh-cartesian-chart-zoom-track-bg` | `zoom-track` | `background` | `default` | `--xh-bg-subtle` | cartesian-chart 的 zoom-track 部件 background 覆盖槽。 |
| `--xh-cartesian-chart-zoom-track-radius` | `zoom-track` | `border-radius` | `default` | `--xh-shape-inset` | cartesian-chart 的 zoom-track 部件 border-radius 覆盖槽。 |
| `--xh-cartesian-chart-zoom-window-bg` | `zoom-window` | `background` | `default` | `--xh-bg-brand-subtle` | cartesian-chart 的 zoom-window 部件 background 覆盖槽。 |
| `--xh-cartesian-chart-zoom-window-radius` | `zoom-window` | `border-radius` | `default` | `--xh-shape-inset` | cartesian-chart 的 zoom-window 部件 border-radius 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态 · 出现（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-draw` · `xh-fade-in` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`background-color` · `border-color` · `opacity` · `visibility` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

`prefers-reduced-motion: reduce` 下本组件另有降级规则。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；另有按 `dir` 分支的规则。

- 绘图区不随文字方向镜像：时间在 rtl 页面上同样从左向右，左方向键始终向左。
- 横向条形图的类目标签在 rtl 下同样位于左侧，数值轴同样从左向右增长。
- 缩放条对着绘图区的横轴，同样不镜像：窗口的起点在左，左方向键把手柄往左移。
