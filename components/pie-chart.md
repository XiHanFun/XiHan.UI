来源：https://ui.docs.xihanfun.com/components/pie-chart

# PieChart 饼图 `new`

一眼看出少量类目在整体中的占比。缺省画成环形，中心显示合计；也可以画成实心饼、上半环或按数值画半径的玫瑰图。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/pie-chart" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/pie-chart.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/pie-chart" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/pie-chart" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/pie-chart.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一行数据一个扇区：nameField 取扇区名字段，valueField 取数值字段；缺省画成环形，中心显示合计

```vue
<script setup lang="ts">
import { XhPieChartRoot } from "@xihan-ui/vue";

// 缺省按数值从大到小、自 12 点顺时针排列，外侧标签带引导线
const rows = [
  { channel: "搜索", visits: 4200 },
  { channel: "直接访问", visits: 2600 },
  { channel: "社交", visits: 1800 },
  { channel: "邮件", visits: 900 },
  { channel: "广告", visits: 500 },
];
</script>

<template>
  <XhPieChartRoot
    :data="rows"
    name-field="channel"
    value-field="visits"
  >
    <template #caption>访问来源</template>
  </XhPieChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPieChartRoot } from "@xihan-ui/react";

// 缺省按数值从大到小、自 12 点顺时针排列，外侧标签带引导线
const rows = [
  { channel: "搜索", visits: 4200 },
  { channel: "直接访问", visits: 2600 },
  { channel: "社交", visits: 1800 },
  { channel: "邮件", visits: 900 },
  { channel: "广告", visits: 500 },
];

export default function Demo(): ReactNode {
  return (
    <XhPieChartRoot
      data={rows}
      nameField="channel"
      valueField="visits"
      caption="访问来源"
    />
  );
}
```

```html
<!-- 元素只认作者写的外壳：扇区、标签与图例项由它按数据生成进 plot 与 legend；center 留空时写入合计 -->
<!-- 宿主元素缺省是行内元素，放进 flex / grid 时给它一个宽度，图才铺得开 -->
<div style="width: 100%">
  <xh-pie-chart id="pie-chart-basic" name-field="channel" value-field="visits">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">访问来源</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  // 缺省按数值从大到小、自 12 点顺时针排列，外侧标签带引导线
  // 数据是数组，只走 property
  document.getElementById("pie-chart-basic").data = [
    { channel: "搜索", visits: 4200 },
    { channel: "直接访问", visits: 2600 },
    { channel: "社交", visits: 1800 },
    { channel: "邮件", visits: 900 },
    { channel: "广告", visits: 500 },
  ];
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="pie-chart"`：**`root`** · `caption` · `legend` · `legend-item` · `legend-swatch` · `legend-label` · **`viewport`** · **`plot`** · `defs` · `pattern` · `pattern-line` · `slice` · `leader-line` · `slice-label` · `focus-ring` · `center` · `center-value` · `center-label` · `tooltip` · `tooltip-header` · `tooltip-row` · `tooltip-swatch` · `tooltip-value` · `tooltip-name` · `empty` · `summary` · `table-region` · `table`

## 示例

### 实心饼

variant="pie" 去掉中心的空洞；扇区装得下时把占比写在扇区里

```vue
<script setup lang="ts">
import { XhPieChartRoot } from "@xihan-ui/vue";

// labels="inside" 把占比写在扇区里，装不下的扇区不写
const rows = [
  { channel: "搜索", visits: 4200 },
  { channel: "直接访问", visits: 2600 },
  { channel: "社交", visits: 1800 },
  { channel: "邮件", visits: 900 },
  { channel: "广告", visits: 500 },
];
</script>

<template>
  <XhPieChartRoot
    :data="rows"
    name-field="channel"
    value-field="visits"
    variant="pie"
    labels="inside"
  >
    <template #caption>访问来源</template>
  </XhPieChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPieChartRoot } from "@xihan-ui/react";

// labels="inside" 把占比写在扇区里，装不下的扇区不写
const rows = [
  { channel: "搜索", visits: 4200 },
  { channel: "直接访问", visits: 2600 },
  { channel: "社交", visits: 1800 },
  { channel: "邮件", visits: 900 },
  { channel: "广告", visits: 500 },
];

export default function Demo(): ReactNode {
  return (
    <XhPieChartRoot
      data={rows}
      nameField="channel"
      valueField="visits"
      variant="pie"
      labels="inside"
      caption="访问来源"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-pie-chart id="pie-chart-pie" name-field="channel" value-field="visits" variant="pie" labels="inside">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">访问来源</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  // labels="inside" 把占比写在扇区里，装不下的扇区不写
  // 数据是数组，只走 property
  document.getElementById("pie-chart-pie").data = [
    { channel: "搜索", visits: 4200 },
    { channel: "直接访问", visits: 2600 },
    { channel: "社交", visits: 1800 },
    { channel: "邮件", visits: 900 },
    { channel: "广告", visits: 500 },
  ];
</script>
```

### 自定义中心

center 插槽替换环形中心的缺省合计：这里写出结论，而不是再放一个数字

```vue
<script setup lang="ts">
import { XhPieChartRoot } from "@xihan-ui/vue";

const tasks = [
  { status: "已完成", count: 72 },
  { status: "进行中", count: 18 },
  { status: "未开始", count: 10 },
];

// 中心写的是「完成了多少」，读者不用自己去加
const done = Math.round((tasks[0]!.count / tasks.reduce((sum, t) => sum + t.count, 0)) * 100);
</script>

<template>
  <XhPieChartRoot :data="tasks" name-field="status" value-field="count" sort="none">
    <template #caption>本迭代任务</template>
    <template #center>
      <span :style="{ fontSize: 'var(--xh-text-heading-3-size)', fontWeight: 'var(--xh-font-weight-semibold)' }">{{ done }}%</span>
      <span :style="{ color: 'var(--xh-fg-muted)', fontSize: 'var(--xh-text-secondary-size)' }">已完成</span>
    </template>
  </XhPieChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPieChartRoot } from "@xihan-ui/react";

const tasks = [
  { status: "已完成", count: 72 },
  { status: "进行中", count: 18 },
  { status: "未开始", count: 10 },
];

// 中心写的是「完成了多少」，读者不用自己去加
const done = Math.round((tasks[0]!.count / tasks.reduce((sum, t) => sum + t.count, 0)) * 100);

export default function Demo(): ReactNode {
  return (
    <XhPieChartRoot
      data={tasks}
      nameField="status"
      valueField="count"
      sort="none"
      caption="本迭代任务"
      renderCenter={() => (
        <>
          <span style={{ fontSize: "var(--xh-text-heading-3-size)", fontWeight: "var(--xh-font-weight-semibold)" }}>
            {`${done}%`}
          </span>
          <span style={{ color: "var(--xh-fg-muted)", fontSize: "var(--xh-text-secondary-size)" }}>已完成</span>
        </>
      )}
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-pie-chart id="pie-chart-center" name-field="status" value-field="count" sort="none">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">本迭代任务</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <!-- center 里写了内容就归作者，元素不再写入合计 -->
        <div data-xh-part="center">
          <span id="pie-chart-center-done" style="font-size: var(--xh-text-heading-3-size); font-weight: var(--xh-font-weight-semibold)"></span>
          <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-secondary-size)">已完成</span>
        </div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  const tasks = [
    { status: "已完成", count: 72 },
    { status: "进行中", count: 18 },
    { status: "未开始", count: 10 },
  ];
  document.getElementById("pie-chart-center").data = tasks;
  // 中心写的是「完成了多少」，读者不用自己去加
  const done = Math.round((tasks[0].count / tasks.reduce((sum, t) => sum + t.count, 0)) * 100);
  document.getElementById("pie-chart-center-done").textContent = `${done}%`;
</script>
```

### 玫瑰图

rose 让角度均分、半径按数值：面积与数值成正比，适合各项差距悬殊时拉开层次

```vue
<script setup lang="ts">
import { XhPieChartRoot } from "@xihan-ui/vue";

// 季度有自然次序，sort="none" 按数据次序排，不按大小
const rows = [
  { quarter: "一季度", users: 120 },
  { quarter: "二季度", users: 210 },
  { quarter: "三季度", users: 340 },
  { quarter: "四季度", users: 460 },
];
</script>

<template>
  <XhPieChartRoot
    :data="rows"
    name-field="quarter"
    value-field="users"
    rose
    sort="none"
  >
    <template #caption>各季度新增用户（千人）</template>
  </XhPieChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPieChartRoot } from "@xihan-ui/react";

// 季度有自然次序，sort="none" 按数据次序排，不按大小
const rows = [
  { quarter: "一季度", users: 120 },
  { quarter: "二季度", users: 210 },
  { quarter: "三季度", users: 340 },
  { quarter: "四季度", users: 460 },
];

export default function Demo(): ReactNode {
  return (
    <XhPieChartRoot
      data={rows}
      nameField="quarter"
      valueField="users"
      rose
      sort="none"
      caption="各季度新增用户（千人）"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-pie-chart id="pie-chart-rose" name-field="quarter" value-field="users" rose sort="none">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各季度新增用户（千人）</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  // 季度有自然次序，sort="none" 按数据次序排，不按大小
  // 数据是数组，只走 property
  document.getElementById("pie-chart-rose").data = [
    { quarter: "一季度", users: 120 },
    { quarter: "二季度", users: 210 },
    { quarter: "三季度", users: 340 },
    { quarter: "四季度", users: 460 },
  ];
</script>
```

### 半环

sweep="half" 自 9 点扫到 3 点，高度只要一半，适合放在指标卡上方

```vue
<script setup lang="ts">
import { XhPieChartRoot } from "@xihan-ui/vue";

// 半环的圆心在弦上，合计整块放在弦的上方、内圈里
const rows = [
  { item: "已支出", amount: 62 },
  { item: "已冻结", amount: 18 },
  { item: "可用", amount: 20 },
];
</script>

<template>
  <XhPieChartRoot
    :data="rows"
    name-field="item"
    value-field="amount"
    sweep="half"
    sort="none"
  >
    <template #caption>预算执行</template>
  </XhPieChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPieChartRoot } from "@xihan-ui/react";

// 半环的圆心在弦上，合计整块放在弦的上方、内圈里
const rows = [
  { item: "已支出", amount: 62 },
  { item: "已冻结", amount: 18 },
  { item: "可用", amount: 20 },
];

export default function Demo(): ReactNode {
  return (
    <XhPieChartRoot
      data={rows}
      nameField="item"
      valueField="amount"
      sweep="half"
      sort="none"
      caption="预算执行"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-pie-chart id="pie-chart-half" name-field="item" value-field="amount" sweep="half" sort="none">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">预算执行</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  // 半环的圆心在弦上，合计整块放在弦的上方、内圈里
  // 数据是数组，只走 property
  document.getElementById("pie-chart-half").data = [
    { item: "已支出", amount: 62 },
    { item: "已冻结", amount: 18 },
    { item: "可用", amount: 20 },
  ];
</script>
```

### 「其他」合并

扇区多于 maxSlices 时最小的几块并成「其他」，排在最后、取中性色，提示框里列出被合并的各项

```vue
<script setup lang="ts">
import { XhPieChartRoot } from "@xihan-ui/vue";

// maxSlices 含「其他」那一块：这里保留 4 个省份加「其他」
const rows = [
  { province: "广东", orders: 3200 },
  { province: "浙江", orders: 2400 },
  { province: "江苏", orders: 2100 },
  { province: "山东", orders: 1300 },
  { province: "四川", orders: 800 },
  { province: "湖北", orders: 600 },
  { province: "福建", orders: 500 },
  { province: "河南", orders: 400 },
];
</script>

<template>
  <XhPieChartRoot
    :data="rows"
    name-field="province"
    value-field="orders"
    :max-slices="5"
  >
    <template #caption>各省订单占比</template>
  </XhPieChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPieChartRoot } from "@xihan-ui/react";

// maxSlices 含「其他」那一块：这里保留 4 个省份加「其他」
const rows = [
  { province: "广东", orders: 3200 },
  { province: "浙江", orders: 2400 },
  { province: "江苏", orders: 2100 },
  { province: "山东", orders: 1300 },
  { province: "四川", orders: 800 },
  { province: "湖北", orders: 600 },
  { province: "福建", orders: 500 },
  { province: "河南", orders: 400 },
];

export default function Demo(): ReactNode {
  return (
    <XhPieChartRoot
      data={rows}
      nameField="province"
      valueField="orders"
      maxSlices={5}
      caption="各省订单占比"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-pie-chart id="pie-chart-other" name-field="province" value-field="orders" max-slices="5">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各省订单占比</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  // maxSlices 含「其他」那一块：这里保留 4 个省份加「其他」
  // 数据是数组，只走 property
  document.getElementById("pie-chart-other").data = [
    { province: "广东", orders: 3200 },
    { province: "浙江", orders: 2400 },
    { province: "江苏", orders: 2100 },
    { province: "山东", orders: 1300 },
    { province: "四川", orders: 800 },
    { province: "湖北", orders: 600 },
    { province: "福建", orders: 500 },
    { province: "河南", orders: 400 },
  ];
</script>
```

### 数据更新

换一组数据时扇区从当前角度走到新角度；关掉动画后直接画终态

```vue
<script setup lang="ts">
import { XhButton, XhPieChartRoot, XhSwitch } from "@xihan-ui/vue";
import { computed, ref } from "vue";

const channels = ["搜索", "直接访问", "社交", "邮件"];
const weeks = [
  { week: 1, visits: [4200, 2800, 1800, 1200] },
  { week: 2, visits: [3000, 3400, 2400, 1200] },
  { week: 3, visits: [3600, 2200, 3000, 1600] },
];

const index = ref(0);
const animated = ref(true);
const current = computed(() => weeks[index.value]!);
const rows = computed(() => channels.map((channel, i) => ({ channel, visits: current.value.visits[i] })));
</script>

<template>
  <div :style="{ display: 'grid', gap: 'var(--xh-space-4)', width: '100%' }">
    <div :style="{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--xh-space-4)' }">
      <XhButton @click="index = (index + 1) % weeks.length">
        换一组数据
      </XhButton>
      <label :style="{ display: 'flex', alignItems: 'center', gap: 'var(--xh-space-2)' }">
        <XhSwitch v-model:checked="animated" />
        动画
      </label>
    </div>
    <!-- 按数据次序排列：扇区不随数值换位，只在原处伸缩 -->
    <XhPieChartRoot
      :data="rows"
      name-field="channel"
      value-field="visits"
      sort="none"
      :animated="animated"
    >
      <template #caption>
        第 {{ current.week }} 周访问来源
      </template>
    </XhPieChartRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhPieChartRoot, XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

const channels = ["搜索", "直接访问", "社交", "邮件"];
const weeks = [
  { week: 1, visits: [4200, 2800, 1800, 1200] },
  { week: 2, visits: [3000, 3400, 2400, 1200] },
  { week: 3, visits: [3600, 2200, 3000, 1600] },
];

export default function Demo(): ReactNode {
  const [index, setIndex] = useState(0);
  const [animated, setAnimated] = useState(true);
  const current = weeks[index]!;
  const rows = channels.map((channel, i) => ({ channel, visits: current.visits[i] }));

  return (
    <div style={{ display: "grid", gap: "var(--xh-space-4)", width: "100%" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--xh-space-4)" }}>
        <XhButton onClick={() => setIndex(i => (i + 1) % weeks.length)}>换一组数据</XhButton>
        <label style={{ display: "flex", alignItems: "center", gap: "var(--xh-space-2)" }}>
          <XhSwitch checked={animated} onCheckedChange={details => setAnimated(details.checked)} />
          动画
        </label>
      </div>
      {/* 按数据次序排列：扇区不随数值换位，只在原处伸缩 */}
      <XhPieChartRoot
        data={rows}
        nameField="channel"
        valueField="visits"
        sort="none"
        animated={animated}
        caption={`第 ${current.week} 周访问来源`}
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4); width: 100%">
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-4)">
    <xh-button id="pie-chart-transition-next">
      <button data-xh-part="root">换一组数据</button>
    </xh-button>
    <label style="display: flex; align-items: center; gap: var(--xh-space-2)">
      <xh-switch id="pie-chart-transition-animated" default-checked>
        <button data-xh-part="root">
          <span data-xh-part="thumb"></span>
        </button>
      </xh-switch>
      动画
    </label>
  </div>
  <!-- 按数据次序排列：扇区不随数值换位，只在原处伸缩 -->
  <xh-pie-chart id="pie-chart-transition" name-field="channel" value-field="visits" sort="none">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption"></figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  const chart = document.getElementById("pie-chart-transition");
  // 部件的 id 归元素管（接线时换成它生成的那个），标题按部件取
  const caption = chart.querySelector('[data-xh-part="caption"]');
  const channels = ["搜索", "直接访问", "社交", "邮件"];
  const weeks = [
    { week: 1, visits: [4200, 2800, 1800, 1200] },
    { week: 2, visits: [3000, 3400, 2400, 1200] },
    { week: 3, visits: [3600, 2200, 3000, 1600] },
  ];
  let index = 0;

  function show() {
    const current = weeks[index];
    caption.textContent = `第 ${current.week} 周访问来源`;
    chart.data = channels.map((channel, i) => ({ channel, visits: current.visits[i] }));
  }

  show();
  document.getElementById("pie-chart-transition-next").addEventListener("click", () => {
    index = (index + 1) % weeks.length;
    show();
  });
  document.getElementById("pie-chart-transition-animated").addEventListener("checked-change", (event) => {
    chart.animated = event.detail.checked;
  });
</script>
```

### 标签内容

labelContent 决定标签写什么：取 name-value 等内建写法，或给函数自己拼；返回空串的扇区不写标签

```vue
<script setup lang="ts">
import type { PieLabelDetails } from "@xihan-ui/headless";
import { XhPieChartRoot } from "@xihan-ui/vue";

const rows = [
  { category: "服饰", revenue: 386 },
  { category: "数码", revenue: 274 },
  { category: "家居", revenue: 158 },
  { category: "美妆", revenue: 96 },
  { category: "图书", revenue: 42 },
];

// 写金额与占比两样；不到 5% 的扇区交给图例与提示框
function labelOf(slice: PieLabelDetails): string {
  return slice.share < 0.05 ? "" : `${slice.name} ${slice.formatted.value} 万（${slice.formatted.share}）`;
}
</script>

<template>
  <XhPieChartRoot
    :data="rows"
    name-field="category"
    value-field="revenue"
    :label-content="labelOf"
  >
    <template #caption>各品类营收</template>
  </XhPieChartRoot>
</template>
```

```tsx
import type { PieLabelDetails } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhPieChartRoot } from "@xihan-ui/react";

const rows = [
  { category: "服饰", revenue: 386 },
  { category: "数码", revenue: 274 },
  { category: "家居", revenue: 158 },
  { category: "美妆", revenue: 96 },
  { category: "图书", revenue: 42 },
];

// 写金额与占比两样；不到 5% 的扇区交给图例与提示框
function labelOf(slice: PieLabelDetails): string {
  return slice.share < 0.05 ? "" : `${slice.name} ${slice.formatted.value} 万（${slice.formatted.share}）`;
}

export default function Demo(): ReactNode {
  return (
    <XhPieChartRoot
      data={rows}
      nameField="category"
      valueField="revenue"
      labelContent={labelOf}
      caption="各品类营收"
    />
  );
}
```

```html
<div style="width: 100%">
  <xh-pie-chart id="pie-chart-label-content" name-field="category" value-field="revenue">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">各品类营收</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  const chart = document.getElementById("pie-chart-label-content");
  chart.data = [
    { category: "服饰", revenue: 386 },
    { category: "数码", revenue: 274 },
    { category: "家居", revenue: 158 },
    { category: "美妆", revenue: 96 },
    { category: "图书", revenue: 42 },
  ];
  // 写金额与占比两样；不到 5% 的扇区交给图例与提示框。函数只走 property，内建写法另有 label-content 属性
  chart.labelContent = slice => (slice.share < 0.05 ? "" : `${slice.name} ${slice.formatted.value} 万（${slice.formatted.share}）`);
</script>
```

### 可见的数据表

根的作用域交出 table：交给表格组件就是一张看得见的数据表，列名、数值格式与占比口径都与图同一份，不必在图下另写一遍数据

```vue
<script setup lang="ts">
import {
  XhPieChartCaption,
  XhPieChartCenter,
  XhPieChartEmpty,
  XhPieChartLegend,
  XhPieChartPlot,
  XhPieChartRoot,
  XhPieChartTooltip,
  XhPieChartViewport,
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";

const rows = [
  { channel: "搜索", visits: 4200 },
  { channel: "直接访问", visits: 2600 },
  { channel: "社交", visits: 1800 },
  { channel: "邮件", visits: 900 },
  { channel: "广告", visits: 500 },
];
</script>

<template>
  <!-- 写了默认插槽就不再铺缺省结构：图的各部件照常摆出来，表格接在后面 -->
  <XhPieChartRoot v-slot="{ table }" :data="rows" name-field="channel" value-field="visits">
    <XhPieChartCaption>访问来源</XhPieChartCaption>
    <XhPieChartLegend />
    <XhPieChartViewport>
      <XhPieChartPlot />
      <XhPieChartCenter />
      <XhPieChartEmpty />
    </XhPieChartViewport>
    <XhPieChartTooltip />
    <XhTableRoot :columns="[...table.columns]" :rows="table.rows.map(row => ({ id: String(row.key) }))">
      <XhTableCaption>各来源的访问量</XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="column in table.columns" :key="column.id" :value="column.id">
            <XhTableColumnLabel>{{ column.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="row in table.rows" :key="String(row.key)" :value="String(row.key)">
          <XhTableCell v-for="(cell, i) in row.cells" :key="table.columns[i]!.id" :value="table.columns[i]!.id">
            {{ cell.text }}
          </XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
  </XhPieChartRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhPieChartCaption,
  XhPieChartCenter,
  XhPieChartEmpty,
  XhPieChartLegend,
  XhPieChartPlot,
  XhPieChartRoot,
  XhPieChartTooltip,
  XhPieChartViewport,
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

const rows = [
  { channel: "搜索", visits: 4200 },
  { channel: "直接访问", visits: 2600 },
  { channel: "社交", visits: 1800 },
  { channel: "邮件", visits: 900 },
  { channel: "广告", visits: 500 },
];

export default function Demo(): ReactNode {
  return (
    // 写了函数式 children 就不再铺缺省结构：图的各部件照常摆出来，表格接在后面
    <XhPieChartRoot data={rows} nameField="channel" valueField="visits">
      {({ table }) => (
        <>
          <XhPieChartCaption>访问来源</XhPieChartCaption>
          <XhPieChartLegend />
          <XhPieChartViewport>
            <XhPieChartPlot />
            <XhPieChartCenter />
            <XhPieChartEmpty />
          </XhPieChartViewport>
          <XhPieChartTooltip />
          <XhTableRoot columns={[...table.columns]} rows={table.rows.map(row => ({ id: String(row.key) }))}>
            <XhTableCaption>各来源的访问量</XhTableCaption>
            <XhTableHeader>
              <XhTableRow>
                {table.columns.map(column => (
                  <XhTableColumnHeader key={column.id} value={column.id}>
                    <XhTableColumnLabel>{column.label}</XhTableColumnLabel>
                  </XhTableColumnHeader>
                ))}
              </XhTableRow>
            </XhTableHeader>
            <XhTableBody>
              {table.rows.map(row => (
                <XhTableRow key={String(row.key)} value={String(row.key)}>
                  {row.cells.map((cell, i) => (
                    <XhTableCell key={table.columns[i]!.id} value={table.columns[i]!.id}>{cell.text}</XhTableCell>
                  ))}
                </XhTableRow>
              ))}
            </XhTableBody>
          </XhTableRoot>
        </>
      )}
    </XhPieChartRoot>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4); width: 100%">
  <xh-pie-chart id="pie-chart-table" name-field="channel" value-field="visits">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">访问来源</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
  <xh-table id="pie-chart-table-view">
    <div data-xh-part="root">
      <div data-xh-part="caption">各来源的访问量</div>
      <div data-xh-part="header">
        <div id="pie-chart-table-head" data-xh-part="row"></div>
      </div>
      <div id="pie-chart-table-body" data-xh-part="body"></div>
    </div>
  </xh-table>
</div>

<script type="module">
  const chart = document.getElementById("pie-chart-table");
  const view = document.getElementById("pie-chart-table-view");
  const rows = [
    { channel: "搜索", visits: 4200 },
    { channel: "直接访问", visits: 2600 },
    { channel: "社交", visits: 1800 },
    { channel: "邮件", visits: 900 },
    { channel: "广告", visits: 500 },
  ];
  chart.data = rows;

  // 元素上的 table 与根里视觉隐藏的那张表同一份：等它按数据算好，再照着铺表格的节点
  await chart.updateComplete;
  const { columns, rows: tableRows } = chart.table;
  view.columns = columns;
  view.rows = tableRows.map(row => ({ id: String(row.key) }));

  function part(name, value, text) {
    const el = document.createElement("div");
    el.dataset.xhPart = name;
    if (value)
      el.setAttribute("value", value);
    if (text !== undefined)
      el.textContent = text;
    return el;
  }
  document.getElementById("pie-chart-table-head").append(...columns.map((column) => {
    const header = part("column-header", column.id);
    const label = document.createElement("span");
    label.dataset.xhPart = "column-label";
    label.textContent = column.label;
    header.append(label);
    return header;
  }));
  document.getElementById("pie-chart-table-body").append(...tableRows.map((row) => {
    const tr = part("row", String(row.key));
    tr.append(...row.cells.map((cell, i) => part("cell", columns[i].id, cell.text)));
    return tr;
  }));
</script>
```

### 从外面强调一块

受控的 activeKey 写扇区名，图就强调那一块、中心与提示框跟着显示它：图外的筛选、列表或别的图都能这样指给读者看

```vue
<script setup lang="ts">
import type { ChartKey } from "@xihan-ui/headless";
import { XhPieChartRoot, XhRadioGroupRoot } from "@xihan-ui/vue";
import { computed, ref } from "vue";

const rows = [
  { channel: "搜索", visits: 4200 },
  { channel: "直接访问", visits: 2600 },
  { channel: "社交", visits: 1800 },
  { channel: "邮件", visits: 900 },
  { channel: "广告", visits: 500 },
];

const choices = [
  { value: "none", label: "不突出" },
  ...rows.map(row => ({ value: row.channel, label: row.channel })),
];

// 图外选中的那一项；「不突出」对应 null
const choice = ref<string | null>("none");
const activeKey = computed<ChartKey | null>(() => (choice.value === "none" ? null : choice.value));
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
    <XhRadioGroupRoot v-model:value="choice" variant="segmented" :collection="choices" aria-label="突出显示的渠道" />
    <XhPieChartRoot
      :data="rows"
      name-field="channel"
      value-field="visits"
      :active-key="activeKey"
      style="width: 100%"
    >
      <template #caption>访问来源</template>
    </XhPieChartRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPieChartRoot, XhRadioGroupRoot } from "@xihan-ui/react";
import { useState } from "react";

const rows = [
  { channel: "搜索", visits: 4200 },
  { channel: "直接访问", visits: 2600 },
  { channel: "社交", visits: 1800 },
  { channel: "邮件", visits: 900 },
  { channel: "广告", visits: 500 },
];

const choices = [
  { value: "none", label: "不突出" },
  ...rows.map(row => ({ value: row.channel, label: row.channel })),
];

export default function Demo(): ReactNode {
  // 图外选中的那一项；「不突出」对应 null
  const [choice, setChoice] = useState<string | null>("none");
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-3)", justifyItems: "start", width: "100%" }}>
      <XhRadioGroupRoot
        variant="segmented"
        value={choice}
        onValueChange={details => setChoice(details.value)}
        collection={choices}
        aria-label="突出显示的渠道"
      />
      <XhPieChartRoot
        data={rows}
        nameField="channel"
        valueField="visits"
        activeKey={choice === "none" ? null : choice}
        caption="访问来源"
        style={{ width: "100%" }}
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-3); justify-items: start; width: 100%">
  <xh-radio-group id="pie-chart-emphasis-choice" variant="segmented" default-value="none">
    <div data-xh-part="root" aria-label="突出显示的渠道">
      <span data-xh-part="thumb"></span>
      <div data-xh-part="item" value="none">
        <span data-xh-part="item-text">不突出</span>
      </div>
      <div data-xh-part="item" value="搜索">
        <span data-xh-part="item-text">搜索</span>
      </div>
      <div data-xh-part="item" value="直接访问">
        <span data-xh-part="item-text">直接访问</span>
      </div>
      <div data-xh-part="item" value="社交">
        <span data-xh-part="item-text">社交</span>
      </div>
      <div data-xh-part="item" value="邮件">
        <span data-xh-part="item-text">邮件</span>
      </div>
      <div data-xh-part="item" value="广告">
        <span data-xh-part="item-text">广告</span>
      </div>
    </div>
  </xh-radio-group>
  <xh-pie-chart id="pie-chart-emphasis" name-field="channel" value-field="visits" style="width: 100%">
    <figure data-xh-part="root">
      <figcaption data-xh-part="caption">访问来源</figcaption>
      <div data-xh-part="legend"></div>
      <div data-xh-part="viewport">
        <svg data-xh-part="plot"></svg>
        <div data-xh-part="center"></div>
        <div data-xh-part="empty"></div>
      </div>
      <div data-xh-part="tooltip"></div>
    </figure>
  </xh-pie-chart>
</div>

<script type="module">
  const chart = document.getElementById("pie-chart-emphasis");
  const rows = [
    { channel: "搜索", visits: 4200 },
    { channel: "直接访问", visits: 2600 },
    { channel: "社交", visits: 1800 },
    { channel: "邮件", visits: 900 },
    { channel: "广告", visits: 500 },
  ];
  chart.data = rows;

  // 图外选中的那一项写进 activeKey；「不突出」对应 null
  document.getElementById("pie-chart-emphasis-choice").addEventListener("value-change", (event) => {
    chart.activeKey = event.detail.value === "none" ? null : event.detail.value;
  });
</script>
```

## 设计指引

### 何时使用

- 整体由少数几部分构成，读者要看的是「哪一块大、大约占多少」：渠道构成、预算分配、问卷选项占比。
- 部分之和有意义，并且就是读者关心的那个整体。
- 与柱状图或表格并排，给出同一组数据的构成视角。

### 何时不用

- 类目多于 6 个：改用[直角坐标图](./cartesian-chart)的横向条形图，长度比角度容易比较。
- 要比较几个相近的数值（如 23% 与 25%）：角度差异难以分辨，改用条形图。
- 只有 2 个类目：使用[统计数值](./statistic)或[进度条](./progress)，一个百分比就够了。
- 数值有正有负，或部分之和不是一个有意义的整体（多选题的选择率）：占比无从谈起。
- 看构成随时间的变化：使用直角坐标图的百分比堆叠面积，一串饼图读不出趋势。

### 相近组件

- [直角坐标图](./cartesian-chart)：横向条形图用长度比大小，类目多、数值相近也分得清，百分比堆叠还能看占比随类目或时间的变化；本组件用角度表达占比，一眼看出哪块大。类目多或要精确比较时选它。
- [层级图](./hierarchy-chart)：占比不止一层，`treemap`、`sunburst` 等布局逐层切分，可以下钻；部分还要再细分时选它。
- [漏斗图](./funnel-chart)：各阶段按先后排列，后一阶段是前一阶段留下的部分，不是整体里并列的一块；流程的逐级转化选它。

### 特性

- 颜色、纹理、联动、提示框、加载、入场与过渡等共用行为见[图表共用约定](../guide/charts)，下面只写饼图自己的部分。
- 每行一个扇区：`nameField` 指定扇区名、`valueField` 指定数值所在的字段。数值为负时报错并在根上写 `data-state="error"`；全部为 0 或全部隐藏时显示空态。
- `donut`（缺省）的内半径是外半径的 0.6，中心显示可见扇区的合计；`pie` 实心饼没有中心。`sweep="half"` 画成上半环（自 9 点扫到 3 点），适合放在指标卡上方；`rose` 是南丁格尔玫瑰图：角度均分，半径按数值的平方根，面积与数值成正比。两者可以同时使用。
- 扇区缺省按数值从大到小、自 12 点方向顺时针排列，最大的一块在最前面最容易比较；`sort="none"` 按数据次序。颜色按数据次序分配，改 `sort`、隐藏扇区都不改变颜色。
- 超过 `maxSlices`（缺省 6，含「其他」）时，最小的几块并成「其他」，排在最后、取中性色，提示框里列出被合并的各项；只并入一项时不合并。纹理模式下「其他」不带纹理，仍是它自己的中性色。
- 扇区标签：`outside`（缺省）画在外侧、带两段式引导线，两侧各排一列、自上而下推开，放不下时去掉最小扇区的标签，视口窄到外侧标签会把饼挤得太小时整体不画；`inside` 把占比写在扇区里，装不下时不写；`none` 不画。
- `labelContent` 的内建写法是 `name-share`（名字加占比，外侧缺省）、`share`（内侧缺省）、`name-value`、`name` 与 `value`；给函数时，它拿到扇区的 `id`、`name`（「其他」已换成文案）、原始的 `value` 与 `share`、按 `locale` 与 `format` 写好的 `formatted.value` / `formatted.share`，以及是不是「其他」；返回空串的扇区不写标签，外侧也不画引导线。内侧标签照样先量再放，写得越长越容易装不下。
- 相邻扇区之间的表面缝沿半径保持等宽。被指着的扇区不位移、不放大，位移会改变读者对面积的判断。
- 图例一个扇区一项；隐藏的扇区从合计中移除，其余扇区的占比随之重新计算。
- 环形中心是 HTML 叠层，缺省显示合计与说明文字（`translations.centerLabel`，缺省 Total）；悬停、聚焦或联动到一个扇区时换成它的占比与名字，离开后回到合计。Vue 用 `center` 插槽、React 用 `renderCenter`、Web Components 在 center 部件里写内容，都可以替换。
- 多张图联动时按扇区名与其他图的类目对齐：在柱状图上悬停「华东」，饼图的「华东」扇区一起指示。
- 首次出现时整圈从起始角顺着扫开，环形中心等整圈扫完再淡入，合计从 0 数上去；更新时从当前角度插值到新角度，`sort="none"` 时扇区不换位、只在原处伸缩。
- Web Components 侧另有同名属性的：字段名、形态、次序、`max-slices`、标签、`label-content`（内建写法）与 `active-key`；自己拼标签的函数给 `labelContent` property 赋值。

### 最佳实践

- 为图写标题：`caption` 是图的可访问名称，饼图尤其需要说明「整体」是什么。
- 扇区保持在 5 个以内；更多的类目交给「其他」，或者换成条形图。
- 需要读出准确数字时把 `labels` 留在 `outside`，或给出可见的表格视图。
- 环形中心写整体的合计或一个结论（如「完成 72%」），不要再放一张小图。
- 同一页的几张饼图要比较时，保持相同的 `sort` 与颜色次序，读者才能按位置对照。

### 反模式

- 用 3D 饼图或把扇区拉出来强调：透视与位移都会歪曲面积。
- 用多张饼图表达时间变化：读者要在几张图之间来回比角度，改用堆叠面积或条形图。
- 把图例当作读取数值的唯一途径：数值要能从标签、提示框、摘要或数据表读到。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-pie-chart>` |
| Vue / React 组件 | `XhPieChartCaption` `XhPieChartCenter` `XhPieChartEmpty` `XhPieChartLegend` `XhPieChartPlot` `XhPieChartRoot` `XhPieChartTooltip` `XhPieChartViewport` |
| Vue 组合式函数 | `usePieChart` |
| 状态机 | `pieChartMachine` |
| 皮肤 | `@xihan-ui/styles/pie-chart.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `data` | `readonly ChartRow[]` |  | 数据：对象数组，每行一个扇区。 |
| `nameField` | `string` |  | 扇区名所在的字段。 |
| `valueField` | `string` |  | 数值所在的字段。 |
| `variant` | `PieVariant` |  | 形态，缺省 donut。 |
| `rose` | `boolean` |  | 南丁格尔玫瑰图：角度均分，半径按数值。 |
| `sweep` | `PieSweep` |  | 扫过的角度，缺省 full。 |
| `sort` | `PieSort` |  | 扇区次序，缺省 descending。 |
| `maxSlices` | `number` |  | 最多保留几个扇区（含「其他」），缺省 6；多出来的小扇区并成「其他」。 |
| `labels` | `PieLabels` |  | 扇区标签，缺省 outside。 |
| `labelContent` | `PieLabelContent \| ((details: PieLabelDetails) => string)` |  | 扇区标签写什么：取一种内建写法，或给一个函数自己拼（返回空串的扇区不写）。 缺省外侧写名字加占比、内侧只写占比。 |
| `format` | `NumberFormatSpec \| ((value: number) => string)` |  | 数值格式：提示框、标签、中心合计与数据表共用。 |
| `translations` | `Partial<PieChartTranslations>` |  |  |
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
| `hidden-series-change` | `PieLabelDetails` | 图例切换显隐；detail 为 `{ hiddenSeries: string[] }` |
| `active-key-change` | `ChartActiveKeyChangeDetails` | 指针或键盘换了激活的扇区；detail 为 `{ activeKey }`，收起时为 null |
| `datum-active` | `ChartDatumDetails` | 悬停或聚焦到某个扇区；detail 为扇区详情，收起时为 null |
| `datum-press` | `ChartDatumDetails` | 指针点击、Enter 或 Space 按在某个扇区上；detail 为扇区详情 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhPieChartCenter` | `default` | `PieChartCenterSlotProps` |  |
| `XhPieChartRoot` | `default` | `PieChartRootSlotProps` | 自行摆放部件；不写时铺开缺省结构：图例、视口（绘图区、环形中心与空态）、提示框。 |
| `XhPieChartRoot` | `caption` | — | 缺省结构里的标题内容。 |
| `XhPieChartRoot` | `center` | `PieChartCenterSlotProps` | 缺省结构里的环形中心内容。 |
| `XhPieChartRoot` | `tooltip` | `PieChartTooltipSlotProps` | 缺省结构里的提示框内容。 |
| `XhPieChartRoot` | `empty` | — | 缺省结构里的空态内容。 |
| `XhPieChartTooltip` | `default` | `PieChartTooltipSlotProps` |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhPieChartCenter` | `children` | `SlotChildren<PieChartCenterSlotProps>` |  | 替换缺省内容；函数式 children 拿到合计与激活的扇区。 |
| `XhPieChartRoot` | `caption` | `ReactNode` |  | 缺省结构里的标题内容。 |
| `XhPieChartRoot` | `renderCenter` | `(props: PieChartCenterSlotProps) => ReactNode` |  | 缺省结构里的环形中心内容。 |
| `XhPieChartRoot` | `renderTooltip` | `(props: PieChartTooltipSlotProps) => ReactNode` |  | 缺省结构里的提示框内容。 |
| `XhPieChartRoot` | `empty` | `ReactNode` |  | 缺省结构里的空态内容。 |
| `XhPieChartRoot` | `children` | `SlotChildren<PieChartRootSlotProps>` |  | 自行摆放部件；不写时铺开缺省结构：图例、视口（绘图区、环形中心与空态）、提示框。 |
| `XhPieChartTooltip` | `children` | `SlotChildren<PieChartTooltipSlotProps>` |  | 替换缺省内容；函数式 children 拿到激活的扇区与缺省的内容模型。 |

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
| `model` | `PieModel` | 管线产物：扇区、布局、场景与无障碍模型。 |
| `scene` | `Scene` | 要画的场景；尚未测量时为空场景。 |
| `overlay` | `PieOverlay` | 前景层：焦点环画在扇区之上。 |
| `measured` | `boolean` | 视口尚未测量（服务端与首帧）。 |
| `empty` | `boolean` | 没有可画的数据（全部为 0、没有数据或全部隐藏）。 |
| `legendItems` | `readonly PieLegendItem[]` |  |
| `patterns` | `readonly ChartPattern[]` | 各扇区的纹理：画在绘图区的 defs 里，强制色、打印与环境开启纹理时扇区用它填充；「其他」没有纹理。 |
| `active` | `ChartDatumDetails \| null` | 激活的扇区；没有时为 null。 |
| `tooltip` | `PieTooltipModel \| null` | 提示框内容：从没露过面时为 null；收起后留着上一回的内容供退场淡出，露不露看 getTooltipProps 的 data-state。 |
| `center` | `{ readonly value: string, readonly label: string }` | 环形中心的缺省内容：可见扇区的合计与说明文字。 |
| `summary` | `string` |  |
| `table` | `TableModel` | 数据表模型：扇区名、数值、占比三列。 |
| `emptyText` | `string` |  |
| `tableCaption` | `string` |  |
| `activeKey` | `ChartKey \| null` |  |
| `hiddenSeries` | `string[]` |  |
| `toggleSeries` | `(id: string) => void` | 切换某个扇区的显隐。 |
| `setFocusedDatum` | `(ref: { seriesId: string, index: number } \| null) => void` | 移动键盘锚点：只改锚点，不移动 DOM 焦点，也不派发回调。 |
| `markTag` | `(mark: Mark) => PieMarkTag` |  |
| `getRootProps` | `() => T['element']` |  |
| `getCaptionProps` | `() => T['element']` |  |
| `getLegendProps` | `() => T['element']` |  |
| `getLegendItemProps` | `(item: PieLegendItem) => T['button']` |  |
| `getLegendSwatchProps` | `(item: PieLegendItem) => T['element']` |  |
| `getLegendLabelProps` | `(item: PieLegendItem) => T['element']` |  |
| `getViewportProps` | `() => T['element']` |  |
| `getPlotProps` | `() => T['element']` |  |
| `getDefsProps` | `() => T['element']` | 绘图区的第一个子节点：各扇区的纹理定义在这里。 |
| `getPatternProps` | `(pattern: ChartPattern) => T['element']` |  |
| `getPatternLineProps` | `(pattern: ChartPattern) => T['element']` |  |
| `getMarkProps` | `(mark: Mark) => T['element']` |  |
| `getCenterProps` | `() => T['element']` |  |
| `getCenterValueProps` | `() => T['element']` |  |
| `getCenterLabelProps` | `() => T['element']` |  |
| `getTooltipProps` | `() => T['element']` |  |
| `getTooltipHeaderProps` | `() => T['element']` |  |
| `getTooltipRowProps` | `(row: PieTooltipRow) => T['element']` |  |
| `getTooltipSwatchProps` | `(row: PieTooltipRow) => T['element']` |  |
| `getTooltipValueProps` | `(row: PieTooltipRow) => T['element']` |  |
| `getTooltipNameProps` | `(row: PieTooltipRow) => T['element']` |  |
| `getEmptyProps` | `() => T['element']` |  |
| `getSummaryProps` | `() => T['element']` |  |
| `getTableRegionProps` | `() => T['element']` | 数据表的视觉隐藏区域：块级、1px、裁掉，表格放在里面；隐藏不写在表格上，表格的高度收不住。 |
| `getTableProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[工具栏（Toolbar）模式](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

绘图区是 `role="graphics-document"` 的图形文档，不是工具栏：它也只占一个 Tab 位、进去后用方向键在数据之间走，这一套约定借自工具栏模式。图例是 `role="toolbar"` 的工具栏，照工具栏模式：整体只占一个 Tab 位，左右键在图例项之间移动，Enter / Space 切换显隐。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | 总是 | 绘图区只占一个 Tab 位：焦点落到锚点扇区，首次为 12 点方向的第一个扇区；图例同样只占一个 Tab 位 |
| `ArrowRight` / `ArrowDown` | 焦点在绘图区 | 顺时针移到下一个扇区；已在最后一个则原地不动 |
| `ArrowLeft` / `ArrowUp` | 焦点在绘图区 | 逆时针移到上一个扇区 |
| `Home` | 焦点在绘图区 | 第一个扇区 |
| `End` | 焦点在绘图区 | 最后一个扇区 |
| `Enter` / `Space` | 焦点在绘图区 | 报告聚焦的扇区（onDatumPress） |
| `Escape` | 提示框显示着 | 收起提示框，焦点留在原处；按键不拦截，外层浮层的关闭仍归它自己 |
| `ArrowLeft` / `ArrowRight` / `Home` / `End` | 焦点在图例 | 在图例项之间移动，左右键跟随文字方向的视觉次序 |
| `Enter` / `Space` | 焦点在图例项 | 切换该扇区的显隐（原生按钮行为） |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-busy` | 'true'（条件成立时才出现） |
| `legend` | `aria-label` | translations.legendLabel |
| `legend` | `role` | 'toolbar' |
| `legend-item` | `aria-pressed` | 'false' \| 'true' |
| `legend-swatch` | `aria-hidden` | 'true' |
| `plot` | `aria-describedby` | `summary` 部件的 id |
| `plot` | `aria-roledescription` | translations.chartRoleDescription |
| `plot` | `role` | 'graphics-document' |
| `tooltip` | `aria-hidden` | 'true' |
| `mark` | `aria-hidden` | 'true' |

- 共用的根、绘图区、图例与数据表规则见[图表共用约定](../guide/charts#无障碍)。
- 每个扇区是 `role="graphics-symbol"`，名称缺省形如「名字, 数值, 占比」。
- 引导线、扇区标签与环形中心都 `aria-hidden` 或不在可访问树中：它们的内容已在扇区的名称里。
- 摘要写扇区数、合计以及最大与最小的扇区；数据表三列是扇区名、数值与占比。
- 颜色之外，外侧标签写出扇区名，强制色与打印下扇区还有各自的纹理。

## 样式参考

### 皮肤

`@xihan-ui/styles/pie-chart.css` 按 `[data-scope="pie-chart"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-pie-chart` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-state` | 'error'（条件成立时才出现） |
| `root` | `data-xh-chart-part` | 'root' |
| `caption` | `data-xh-chart-part` | 'caption' |
| `legend` | `data-xh-chart-part` | 'legend' |
| `legend-item` | `data-pressed` | ''（条件成立时才出现） |
| `legend-item` | `data-value` | item.id |
| `legend-item` | `data-xh-action-control` | '' |
| `legend-item` | `data-xh-action-profile` | 'text' |
| `legend-item` | `data-xh-action-size` | 'xs' |
| `legend-item` | `data-xh-action-variant` | 'ghost' |
| `legend-item` | `data-xh-chart-part` | 'legend-item' |
| `legend-item` | `data-xh-chart-pattern` | patternAttr(item.slot, item.other) |
| `legend-item` | `data-xh-chart-slot` | slotAttr(item.slot, item.other) |
| `legend-swatch` | `data-xh-chart-part` | 'legend-swatch' |
| `viewport` | `data-xh-chart-part` | 'viewport' |
| `plot` | `data-xh-chart-part` | 'plot' |
| `defs` | `data-xh-chart-part` | 'defs' |
| `pattern` | `data-xh-chart-part` | 'pattern' |
| `pattern` | `data-xh-chart-slot` | 数值（条件成立时才出现） |
| `pattern-line` | `data-xh-chart-part` | 'pattern-line' |
| `center` | `data-drawing` | ''（条件成立时才出现） |
| `center` | `data-placement` | 'top'（条件成立时才出现） |
| `tooltip` | `data-placement` | 'top' \| 'bottom'-'right' \| 'left'（条件成立时才出现） |
| `tooltip` | `data-state` | 'visible' \| 'hidden' |
| `tooltip` | `data-xh-chart-part` | 'tooltip' |
| `tooltip-header` | `data-xh-chart-part` | 'tooltip-header' |
| `tooltip-row` | `data-series-id` | row.key |
| `tooltip-row` | `data-xh-chart-part` | 'tooltip-row' |
| `tooltip-row` | `data-xh-chart-pattern` | patternAttr(row.slot, row.other) |
| `tooltip-row` | `data-xh-chart-slot` | slotAttr(row.slot, row.other) |
| `tooltip-swatch` | `data-xh-chart-part` | 'tooltip-swatch' |
| `tooltip-value` | `data-xh-chart-part` | 'tooltip-value' |
| `tooltip-name` | `data-xh-chart-part` | 'tooltip-name' |
| `empty` | `data-loading` | ''（条件成立时才出现） |
| `empty` | `data-state` | 'loading'（条件成立时才出现） |
| `empty` | `data-xh-chart-part` | 'empty' |
| `empty` | `data-xh-loading-ring` | '' |
| `mark` | `data-dimmed` | ''（条件成立时才出现） |
| `mark` | `data-drawing` | '' |
| `mark` | `data-xh-chart-part` | 'focus-ring' \| 'leader-line'（条件成立时才出现） |
| `mark` | `data-xh-chart-slot` | slotAttr(slice.slot, slice.other)（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-pie-chart-center-gap` | `center` | `gap` | `default` | `--xh-space-0_5` | pie-chart 的 center 部件 gap 覆盖槽。 |
| `--xh-pie-chart-center-value-font-size` | `center-value` | `font-size` | `default` | `--xh-text-heading-3-size` | pie-chart 的 center-value 部件 font-size 覆盖槽。 |
| `--xh-pie-chart-empty-gap` | `empty` | `gap` | `state=loading` | `--xh-space-2` | pie-chart 的 empty 部件 gap 覆盖槽。 |
| `--xh-pie-chart-gap` | `root` | `gap` | `default` | `--xh-space-3` | pie-chart 的 root 部件 gap 覆盖槽。 |
| `--xh-pie-chart-h` | `viewport` | `block-size` | `default` | `--xh-chart-height` | pie-chart 的 viewport 部件 block-size 覆盖槽。 |
| `--xh-pie-chart-legend-gap` | `legend` | `gap` | `default` | `--xh-space-1` | pie-chart 的 legend 部件 gap 覆盖槽。 |
| `--xh-pie-chart-legend-swatch-radius` | `legend-swatch` | `border-radius` | `default` | `--xh-shape-inset` | pie-chart 的 legend-swatch 部件 border-radius 覆盖槽。 |
| `--xh-pie-chart-series-color` | `legend-swatch`<br>`pattern-line`<br>`slice`<br>`tooltip-swatch` | `background`<br>`border`<br>`fill`<br>`stroke` | `@media (forced-colors: active)`<br>`@media print`<br>`mark=line`<br>`where([data-xh-chart-patterns])`<br>`xh-chart-pattern`<br>`xh-chart-pattern=1`<br>`xh-chart-pattern=2`<br>`xh-chart-pattern=3`<br>`xh-chart-pattern=4`<br>`xh-chart-pattern=5`<br>`xh-chart-pattern=6`<br>`xh-chart-pattern=7`<br>`xh-chart-pattern=8`<br>`xh-chart-patterns`<br>`xh-chart-slot=1`<br>`xh-chart-slot=2`<br>`xh-chart-slot=3`<br>`xh-chart-slot=4`<br>`xh-chart-slot=5`<br>`xh-chart-slot=6`<br>`xh-chart-slot=7`<br>`xh-chart-slot=8` | `--xh-chart-categorical-1`<br>`--xh-chart-categorical-2`<br>`--xh-chart-categorical-3`<br>`--xh-chart-categorical-4`<br>`--xh-chart-categorical-5`<br>`--xh-chart-categorical-6`<br>`--xh-chart-categorical-7`<br>`--xh-chart-categorical-8` | pie-chart 的 legend-swatch、pattern-line、slice、tooltip-swatch 部件 background、border、fill、stroke 覆盖槽。 |
| `--xh-pie-chart-slice-gap` | `root` | `--xh-_chart-metric-gap` | `default` | `--xh-chart-gap` | pie-chart 的 root 部件 --xh-_chart-metric-gap 覆盖槽。 |
| `--xh-pie-chart-slice-radius` | `root` | `--xh-_chart-metric-radius` | `default` | `--xh-shape-inset` | pie-chart 的 root 部件 --xh-_chart-metric-radius 覆盖槽。 |
| `--xh-pie-chart-tooltip-gap` | `tooltip` | `gap` | `default` | `--xh-space-1` | pie-chart 的 tooltip 部件 gap 覆盖槽。 |
| `--xh-pie-chart-tooltip-px` | `tooltip` | `padding-inline` | `default` | `--xh-surface-pad-sm` | pie-chart 的 tooltip 部件 padding-inline 覆盖槽。 |
| `--xh-pie-chart-tooltip-py` | `tooltip` | `padding-block` | `default` | `--xh-surface-pad-sm` | pie-chart 的 tooltip 部件 padding-block 覆盖槽。 |
| `--xh-pie-chart-tooltip-radius` | `tooltip` | `border-radius` | `default` | `--xh-shape-overlay` | pie-chart 的 tooltip 部件 border-radius 覆盖槽。 |
| `--xh-pie-chart-tooltip-row-gap` | `tooltip-row` | `gap` | `default` | `--xh-space-2` | pie-chart 的 tooltip-row 部件 gap 覆盖槽。 |
| `--xh-pie-chart-tooltip-shadow` | `tooltip` | `box-shadow` | `default` | `--xh-material-frosted-shadow` | pie-chart 的 tooltip 部件 box-shadow 覆盖槽。 |
| `--xh-pie-chart-tooltip-swatch-radius` | `tooltip-swatch` | `border-radius` | `default` | `--xh-shape-inset` | pie-chart 的 tooltip-swatch 部件 border-radius 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态 · 出现（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-fade-in` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`background-color` · `border-color` · `opacity` · `visibility` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。

- 绘图区不随文字方向镜像：扇区自 12 点顺时针排列，右键始终是顺时针的下一个。
