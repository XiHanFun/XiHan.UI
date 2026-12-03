来源：https://ui.docs.xihanfun.com/components/heatmap

# Heatmap 热力图

按网格铺开的强度图：一格是一个观测点，颜色深浅表示数值所在的档位。三种形态共用同一套分档、色阶、图例与详情条，只是格子的排列方式不同：连续周列的一年日历、按自然月分块的月历、行列由作者提供的矩阵。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/heatmap" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/heatmap.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/heatmap" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/heatmap" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/heatmap.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一整年铺为周列 × 星期行的方格阵，颜色深浅表示当天数值所在的档位

```vue
<script setup lang="ts">
import type { HeatmapDatum } from "@xihan-ui/headless";
import { formatHeatmapDate } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/vue";

const DAY_MS = 86_400_000;

// 一整年的提交量：工作日多、周末少，三月与十月各有一波冲刺，八月是长假的空档。
// 数值由天序号哈希出来，同一年恒出同一份数据，示例每次打开都长一样
function buildYear(year: number): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  let index = 0;
  for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const month = at.getUTCMonth();
    // 冲刺月的量翻倍，八月压到最低；周末一律减半
    const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? peak / 2 : peak;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.16 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

const activity = buildYear(2024);
</script>

<template>
  <!-- 不写默认插槽即按区间自动铺开：月份行、七行星期与图例一并渲染。
       一整年 53 列，一屏放不下时网格自己横着滚，行首的星期名钉在原地 -->
  <XhHeatmapRoot
    :value="activity"
    start-date="2024-01-01"
    end-date="2024-12-31"
  />
</template>
```

```tsx
import type { HeatmapDatum } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { formatHeatmapDate } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/react";

const DAY_MS = 86_400_000;

// 一整年的提交量：工作日多、周末少，三月与十月各有一波冲刺，八月是长假的空档。
// 数值由天序号哈希出来，同一年恒出同一份数据，示例每次打开都长一样
function buildYear(year: number): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  let index = 0;
  for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const month = at.getUTCMonth();
    // 冲刺月的量翻倍，八月压到最低；周末一律减半
    const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? peak / 2 : peak;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.16 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

const activity = buildYear(2024);

export default function Demo(): ReactNode {
  return (
    // 不写函数式 children 即按区间自动铺开：月份行、七行星期与图例一并渲染。
    // 一整年 53 列，一屏放不下时网格自己横着滚，行首的星期名钉在原地
    <XhHeatmapRoot
      value={activity}
      startDate="2024-01-01"
      endDate="2024-12-31"
    />
  );
}
```

```html
<!-- 只写 root：月份行、七行星期、空态与图例由元素按区间生成。
     装热力图的这一层是 flex / grid 项时，会被一整年的网格撑到内容宽；
     给它 min-width: 0，网格才收进容器宽度、自己横着滚 -->
<div style="min-width: 0">
  <xh-heatmap id="heatmap-basic" start-date="2024-01-01" end-date="2024-12-31">
    <div data-xh-part="root"></div>
  </xh-heatmap>
</div>

<script type="module">
  const DAY_MS = 86400000;

  // 一整年的提交量：工作日多、周末少，三月与十月各有一波冲刺，八月是长假的空档。
  // 数值由天序号哈希出来，同一年恒出同一份数据，示例每次打开都长一样
  function buildYear(year) {
    const days = [];
    let index = 0;
    for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
      const at = new Date(time);
      const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
      const month = at.getUTCMonth();
      // 冲刺月的量翻倍，八月压到最低；周末一律减半
      const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
      const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
      const ceiling = weekend ? peak / 2 : peak;
      days.push({
        date: at.toISOString().slice(0, 10),
        count: noise < 0.16 ? 0 : Math.round(noise * ceiling),
      });
    }
    return days;
  }

  // 数据是数组，只走 property：HTML 属性装不下它
  document.getElementById("heatmap-basic").value = buildYear(2024);
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="heatmap"`：**`root`** · **`grid`** · `month-block` · `row` · `week-day` · `month-label` · `row-label` · `column-label` · `cell` · `tooltip` · `legend` · `legend-label` · `legend-item` · `empty`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

按 `variant` 铺网格，次序是网格、详情条、空态、对照条：

- `calendar` 先铺一行月份名，再铺网格，每行行首一个星期名；`month` 每月一个 `month-block`，块内是月份名、一行星期名与各周的行；`matrix` 首行是表头（角落占位加列名），其后每行行首一个行名。对照条两端各一个 `legend-label`，中间是逐档色块。
- 详情条只在写了内容时才铺（`tooltip` 插槽 / `renderTooltip`）；`cell` / `renderCell` 的载荷是日历格或矩阵格，用 `'date' in cell` 区分。
- Web Components 可以在 `root` 的末尾另写 `tooltip`、`empty`、`legend`，元素只补其余部分，生成的节点带 `data-xh-gen`；详情条的内容经 `datum-active` 事件自行填写，手写的对照条从元素的 `legendText` 读两端文字。在 `root` 里写了 `grid` 时元素不生成任何节点，由作者照 `grid` / `monthGrid` / `matrixGrid` 三个只读属性铺设（每次读取都重算整张网格，读一次后缓存）。
- 自己铺网格时，锚点从载荷的 `focusedCell` / `anchorCell` 读、用 `setFocusedCell` 移动，这一组三种形态通用；带 `Date` 的那一组在矩阵形态下始终为 null。

## 示例

### 语气、色板与尺寸

tone 按语气族换色，palette 直接按颜色指定、取基础色板同名色相的满档一端，两者都只换色阶两端、不改分档；size 改变格子边长与行首星期名的留白，一屏能放下的周数随之变化

```vue
<script setup lang="ts">
import type { HeatmapDatum, HeatmapPalette } from "@xihan-ui/headless";
import { formatHeatmapDate } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/vue";

const DAY_MS = 86_400_000;

// 换色两行用同一份四周数据各铺一遍，肉眼比的就只有颜色这一件事
const fourWeeks = [
  { date: "2024-01-02", count: 1 },
  { date: "2024-01-04", count: 3 },
  { date: "2024-01-08", count: 6 },
  { date: "2024-01-11", count: 2 },
  { date: "2024-01-15", count: 9 },
  { date: "2024-01-17", count: 4 },
  { date: "2024-01-22", count: 12 },
  { date: "2024-01-25", count: 7 },
  { date: "2024-01-27", count: 2 },
];

const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;
const palettes: HeatmapPalette[] = ["red", "orange", "amber", "yellow", "lime", "green", "teal", "cyan", "blue", "indigo", "purple", "pink", "gray"];

// 尺寸一行与基础用法同一份年度数据：只换尺寸档，看同一年占多宽
function buildYear(year: number): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  let index = 0;
  for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const month = at.getUTCMonth();
    const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? peak / 2 : peak;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.16 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

const activity = buildYear(2024);
</script>

<template>
  <!-- 装着一整年网格的这一层是舞台的 flex 项：min-width: 0 让它收进舞台宽度，放不下的那一档才自己横着滚 -->
  <div style="display: flex; flex-direction: column; gap: var(--xh-space-8); min-width: 0">
    <!-- 语气只换颜色族：档位怎么分由数据与 levels 决定，与它无关 -->
    <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)">
      <div v-for="tone in tones" :key="tone" style="display: grid; gap: var(--xh-space-1)">
        <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">{{ tone }}</span>
        <XhHeatmapRoot
          :value="fourWeeks"
          start-date="2024-01-01"
          end-date="2024-01-28"
          :tone="tone"
        />
      </div>
    </div>

    <!-- 只写 palette：色板管的只有满档实心底那一端，档位怎么分与它无关 -->
    <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)">
      <div v-for="palette in palettes" :key="palette" style="display: grid; gap: var(--xh-space-1)">
        <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">{{ palette }}</span>
        <XhHeatmapRoot
          :value="fourWeeks"
          start-date="2024-01-01"
          end-date="2024-01-28"
          :palette="palette"
        />
      </div>
    </div>

    <div style="display: grid; gap: var(--xh-space-4)">
      <!-- sm 档格子最小：同样一整年 53 列，md 档要 774px，这一档 660px，一屏放得下 -->
      <XhHeatmapRoot
        :value="activity"
        start-date="2024-01-01"
        end-date="2024-12-31"
        size="sm"
      />
      <!-- lg 档格子 12px：一整年要 880px 上下，多数容器里都会横向滚 -->
      <XhHeatmapRoot
        :value="activity"
        start-date="2024-01-01"
        end-date="2024-12-31"
        size="lg"
      />
    </div>
  </div>
</template>
```

```tsx
import type { HeatmapDatum, HeatmapPalette } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { formatHeatmapDate } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/react";

const DAY_MS = 86_400_000;

// 换色两行用同一份四周数据各铺一遍，肉眼比的就只有颜色这一件事
const fourWeeks = [
  { date: "2024-01-02", count: 1 },
  { date: "2024-01-04", count: 3 },
  { date: "2024-01-08", count: 6 },
  { date: "2024-01-11", count: 2 },
  { date: "2024-01-15", count: 9 },
  { date: "2024-01-17", count: 4 },
  { date: "2024-01-22", count: 12 },
  { date: "2024-01-25", count: 7 },
  { date: "2024-01-27", count: 2 },
];

const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;
const palettes: HeatmapPalette[] = ["red", "orange", "amber", "yellow", "lime", "green", "teal", "cyan", "blue", "indigo", "purple", "pink", "gray"];

// 尺寸一行与基础用法同一份年度数据：只换尺寸档，看同一年占多宽
function buildYear(year: number): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  let index = 0;
  for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const month = at.getUTCMonth();
    const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? peak / 2 : peak;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.16 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

const activity = buildYear(2024);

const caption = { color: "var(--xh-fg-muted)", fontSize: "var(--xh-text-caption-size)" } as const;

export default function Demo(): ReactNode {
  return (
    // 装着一整年网格的这一层是舞台的 flex 项：min-width: 0 让它收进舞台宽度，放不下的那一档才自己横着滚
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-8)", minWidth: 0 }}>
      {/* 语气只换颜色族：档位怎么分由数据与 levels 决定，与它无关 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-5)" }}>
        {tones.map(tone => (
          <div key={tone} style={{ display: "grid", gap: "var(--xh-space-1)" }}>
            <span style={caption}>{tone}</span>
            <XhHeatmapRoot
              value={fourWeeks}
              startDate="2024-01-01"
              endDate="2024-01-28"
              tone={tone}
            />
          </div>
        ))}
      </div>

      {/* 只写 palette：色板管的只有满档实心底那一端，档位怎么分与它无关 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-5)" }}>
        {palettes.map(palette => (
          <div key={palette} style={{ display: "grid", gap: "var(--xh-space-1)" }}>
            <span style={caption}>{palette}</span>
            <XhHeatmapRoot
              value={fourWeeks}
              startDate="2024-01-01"
              endDate="2024-01-28"
              palette={palette}
            />
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gap: "var(--xh-space-4)" }}>
        {/* sm 档格子最小：同样一整年 53 列，md 档要 774px，这一档 660px，一屏放得下 */}
        <XhHeatmapRoot
          value={activity}
          startDate="2024-01-01"
          endDate="2024-12-31"
          size="sm"
        />
        {/* lg 档格子 12px：一整年要 880px 上下，多数容器里都会横向滚 */}
        <XhHeatmapRoot
          value={activity}
          startDate="2024-01-01"
          endDate="2024-12-31"
          size="lg"
        />
      </div>
    </div>
  );
}
```

```html
<!-- 装着一整年网格的这一层是舞台的 flex 项：min-width: 0 让它收进舞台宽度，放不下的那一档才自己横着滚 -->
<div style="display: flex; flex-direction: column; gap: var(--xh-space-8); min-width: 0">
  <!-- 语气只换颜色族：档位怎么分由数据与 levels 决定，与它无关 -->
  <div id="heatmap-tone-mount" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)"></div>

  <!-- 只写 palette：色板管的只有满档实心底那一端，档位怎么分与它无关 -->
  <div id="heatmap-palette-mount" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)"></div>

  <!-- 只写 root，一整年的结构由元素生成。宿主自己就是 grid 项，min-width: 0 写在它身上，放不下的那一档才在栏内横着滚 -->
  <div id="heatmap-size-mount" style="display: grid; gap: var(--xh-space-4)">
    <xh-heatmap start-date="2024-01-01" end-date="2024-12-31" size="sm" style="min-width: 0">
      <div data-xh-part="root"></div>
    </xh-heatmap>
    <xh-heatmap start-date="2024-01-01" end-date="2024-12-31" size="lg" style="min-width: 0">
      <div data-xh-part="root"></div>
    </xh-heatmap>
  </div>
</div>

<!-- 换色两行每格一样：只写 root，结构由元素生成 -->
<template id="heatmap-color-template">
  <div style="display: grid; gap: var(--xh-space-1)">
    <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)"></span>
    <xh-heatmap start-date="2024-01-01" end-date="2024-01-28">
      <div data-xh-part="root"></div>
    </xh-heatmap>
  </div>
</template>

<script type="module">
  // 换色两行用同一份四周数据各铺一遍，肉眼比的就只有颜色这一件事
  const fourWeeks = [
    { date: "2024-01-02", count: 1 },
    { date: "2024-01-04", count: 3 },
    { date: "2024-01-08", count: 6 },
    { date: "2024-01-11", count: 2 },
    { date: "2024-01-15", count: 9 },
    { date: "2024-01-17", count: 4 },
    { date: "2024-01-22", count: 12 },
    { date: "2024-01-25", count: 7 },
    { date: "2024-01-27", count: 2 },
  ];

  const template = document.getElementById("heatmap-color-template");

  function mountEach(mount, attribute, values) {
    for (const value of values) {
      const fragment = template.content.cloneNode(true);
      fragment.querySelector("span").textContent = value;
      const heatmap = fragment.querySelector("xh-heatmap");
      heatmap.setAttribute(attribute, value);
      mount.append(fragment);
      // 数据是数组，只走 property：HTML 属性装不下它
      heatmap.value = fourWeeks;
    }
  }

  mountEach(document.getElementById("heatmap-tone-mount"), "tone", ["brand", "neutral", "success", "warning", "danger", "info"]);
  mountEach(document.getElementById("heatmap-palette-mount"), "palette", ["red", "orange", "amber", "yellow", "lime", "green", "teal", "cyan", "blue", "indigo", "purple", "pink", "gray"]);

  const DAY_MS = 86400000;

  // 尺寸一行与基础用法同一份年度数据：只换尺寸档，看同一年占多宽。
  // sm 档格子最小，同样一整年 53 列只要 660px，md 档要 774px，lg 档要 880px
  function buildYear(year) {
    const days = [];
    let index = 0;
    for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
      const at = new Date(time);
      const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
      const month = at.getUTCMonth();
      const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
      const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
      const ceiling = weekend ? peak / 2 : peak;
      days.push({
        date: at.toISOString().slice(0, 10),
        count: noise < 0.16 ? 0 : Math.round(noise * ceiling),
      });
    }
    return days;
  }

  const activity = buildYear(2024);
  for (const heatmap of document.getElementById("heatmap-size-mount").querySelectorAll("xh-heatmap"))
    heatmap.value = activity;
</script>
```

### 档数

levels 决定分几档，图例与格子共用同一条色阶

```vue
<script setup lang="ts">
import { XhHeatmapRoot } from "@xihan-ui/vue";

const activity = [
  { date: "2024-01-02", count: 1 },
  { date: "2024-01-04", count: 3 },
  { date: "2024-01-08", count: 6 },
  { date: "2024-01-11", count: 2 },
  { date: "2024-01-15", count: 9 },
  { date: "2024-01-17", count: 4 },
  { date: "2024-01-22", count: 12 },
  { date: "2024-01-25", count: 7 },
  { date: "2024-01-27", count: 2 },
];
</script>

<template>
  <!-- 三档：没有数据、少、多。要自己定分档边界就改传 thresholds -->
  <XhHeatmapRoot
    :value="activity"
    start-date="2024-01-01"
    end-date="2024-01-28"
    :levels="3"
  />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhHeatmapRoot } from "@xihan-ui/react";

const activity = [
  { date: "2024-01-02", count: 1 },
  { date: "2024-01-04", count: 3 },
  { date: "2024-01-08", count: 6 },
  { date: "2024-01-11", count: 2 },
  { date: "2024-01-15", count: 9 },
  { date: "2024-01-17", count: 4 },
  { date: "2024-01-22", count: 12 },
  { date: "2024-01-25", count: 7 },
  { date: "2024-01-27", count: 2 },
];

export default function Demo(): ReactNode {
  return (
    // 三档：没有数据、少、多。要自己定分档边界就改传 thresholds
    <XhHeatmapRoot
      value={activity}
      startDate="2024-01-01"
      endDate="2024-01-28"
      levels={3}
    />
  );
}
```

```html
<!-- 三档：没有数据、少、多。要自己定分档边界就改传 thresholds -->
<xh-heatmap id="heatmap-levels" start-date="2024-01-01" end-date="2024-01-28" levels="3">
  <div data-xh-part="root"></div>
</xh-heatmap>

<script type="module">
  // 数据是数组，只走 property：HTML 属性装不下它
  document.getElementById("heatmap-levels").value = [
    { date: "2024-01-02", count: 1 },
    { date: "2024-01-04", count: 3 },
    { date: "2024-01-08", count: 6 },
    { date: "2024-01-11", count: 2 },
    { date: "2024-01-15", count: 9 },
    { date: "2024-01-17", count: 4 },
    { date: "2024-01-22", count: 12 },
    { date: "2024-01-25", count: 7 },
    { date: "2024-01-27", count: 2 },
  ];
</script>
```

### 月历形态

按自然月分块，每块是一张真实月历，1 号落在它实际的星期几上

```vue
<script setup lang="ts">
import { XhHeatmapRoot } from "@xihan-ui/vue";

const activity = [
  { date: "2024-01-16", count: 1 },
  { date: "2024-01-18", count: 3 },
  { date: "2024-01-22", count: 6 },
  { date: "2024-01-25", count: 2 },
  { date: "2024-01-29", count: 9 },
  { date: "2024-01-31", count: 4 },
  { date: "2024-02-05", count: 12 },
  { date: "2024-02-08", count: 7 },
  { date: "2024-02-10", count: 2 },
];
</script>

<template>
  <!-- 连续周列看不出月界，按自然月分块才比得了逐月的分布 -->
  <XhHeatmapRoot
    variant="month"
    :value="activity"
    start-date="2024-01-15"
    end-date="2024-02-11"
  />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhHeatmapRoot } from "@xihan-ui/react";

const activity = [
  { date: "2024-01-16", count: 1 },
  { date: "2024-01-18", count: 3 },
  { date: "2024-01-22", count: 6 },
  { date: "2024-01-25", count: 2 },
  { date: "2024-01-29", count: 9 },
  { date: "2024-01-31", count: 4 },
  { date: "2024-02-05", count: 12 },
  { date: "2024-02-08", count: 7 },
  { date: "2024-02-10", count: 2 },
];

export default function Demo(): ReactNode {
  return (
    // 连续周列看不出月界，按自然月分块才比得了逐月的分布
    <XhHeatmapRoot
      variant="month"
      value={activity}
      startDate="2024-01-15"
      endDate="2024-02-11"
    />
  );
}
```

```html
<!-- 连续周列看不出月界，按自然月分块才比得了逐月的分布 -->
<xh-heatmap id="heatmap-month" variant="month" start-date="2024-01-15" end-date="2024-02-11">
  <div data-xh-part="root"></div>
</xh-heatmap>

<script type="module">
  // 数据是数组，只走 property：HTML 属性装不下它
  document.getElementById("heatmap-month").value = [
    { date: "2024-01-16", count: 1 },
    { date: "2024-01-18", count: 3 },
    { date: "2024-01-22", count: 6 },
    { date: "2024-01-25", count: 2 },
    { date: "2024-01-29", count: 9 },
    { date: "2024-01-31", count: 4 },
    { date: "2024-02-05", count: 12 },
    { date: "2024-02-08", count: 7 },
    { date: "2024-02-10", count: 2 },
  ];
</script>
```

### 矩阵形态

行列都由作者提供，数据按行列定位而不按日期：星期 × 时段的活跃度

```vue
<script setup lang="ts">
import { XhHeatmapRoot } from "@xihan-ui/vue";

const rows = ["周一", "周二", "周三", "周四", "周五"];
const columns = ["09:00", "12:00", "15:00", "18:00", "21:00"];
const traffic = [
  { row: "周一", column: "09:00", value: 12 },
  { row: "周一", column: "12:00", value: 30 },
  { row: "周一", column: "18:00", value: 22 },
  { row: "周二", column: "12:00", value: 26 },
  { row: "周二", column: "21:00", value: 9 },
  { row: "周三", column: "09:00", value: 6 },
  { row: "周三", column: "15:00", value: 18 },
  { row: "周四", column: "12:00", value: 34 },
  { row: "周四", column: "18:00", value: 28 },
  { row: "周五", column: "15:00", value: 14 },
  { row: "周五", column: "18:00", value: 40 },
  { row: "周五", column: "21:00", value: 25 },
];
</script>

<template>
  <!-- 行名与列名都是真表头，读屏报某一格时会连着念出它属于哪一行哪一列 -->
  <XhHeatmapRoot
    variant="matrix"
    :rows="rows"
    :columns="columns"
    :value="traffic"
    style="--xh-heatmap-column-w: 44px; --xh-heatmap-row-h: 28px"
  />
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhHeatmapRoot } from "@xihan-ui/react";

const rows = ["周一", "周二", "周三", "周四", "周五"];
const columns = ["09:00", "12:00", "15:00", "18:00", "21:00"];
const traffic = [
  { row: "周一", column: "09:00", value: 12 },
  { row: "周一", column: "12:00", value: 30 },
  { row: "周一", column: "18:00", value: 22 },
  { row: "周二", column: "12:00", value: 26 },
  { row: "周二", column: "21:00", value: 9 },
  { row: "周三", column: "09:00", value: 6 },
  { row: "周三", column: "15:00", value: 18 },
  { row: "周四", column: "12:00", value: 34 },
  { row: "周四", column: "18:00", value: 28 },
  { row: "周五", column: "15:00", value: 14 },
  { row: "周五", column: "18:00", value: 40 },
  { row: "周五", column: "21:00", value: 25 },
];

export default function Demo(): ReactNode {
  return (
    // 行名与列名都是真表头，读屏报某一格时会连着念出它属于哪一行哪一列
    <XhHeatmapRoot
      variant="matrix"
      rows={rows}
      columns={columns}
      value={traffic}
      style={{ "--xh-heatmap-column-w": "44px", "--xh-heatmap-row-h": "28px" } as CSSProperties}
    />
  );
}
```

```html
<!-- 行名与列名都是真表头，读屏报某一格时会连着念出它属于哪一行哪一列 -->
<xh-heatmap id="heatmap-matrix" variant="matrix">
  <div data-xh-part="root" style="--xh-heatmap-column-w: 44px; --xh-heatmap-row-h: 28px"></div>
</xh-heatmap>

<script type="module">
  // 行、列与数据都是数组，只走 property：HTML 属性装不下它们
  const matrix = document.getElementById("heatmap-matrix");
  matrix.rows = ["周一", "周二", "周三", "周四", "周五"];
  matrix.columns = ["09:00", "12:00", "15:00", "18:00", "21:00"];
  matrix.value = [
    { row: "周一", column: "09:00", value: 12 },
    { row: "周一", column: "12:00", value: 30 },
    { row: "周一", column: "18:00", value: 22 },
    { row: "周二", column: "12:00", value: 26 },
    { row: "周二", column: "21:00", value: 9 },
    { row: "周三", column: "09:00", value: 6 },
    { row: "周三", column: "15:00", value: 18 },
    { row: "周四", column: "12:00", value: 34 },
    { row: "周四", column: "18:00", value: 28 },
    { row: "周五", column: "15:00", value: 14 },
    { row: "周五", column: "18:00", value: 40 },
    { row: "周五", column: "21:00", value: 25 },
  ];
</script>
```

### 悬停详情

指针悬停与键盘聚焦经同一条路径：详情条跟随该格，Escape 收起

```vue
<script setup lang="ts">
import type { HeatmapDatum, HeatmapDatumDetails } from "@xihan-ui/headless";
import { formatHeatmapDate } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/vue";

const DAY_MS = 86_400_000;

function buildYear(year: number): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  let index = 0;
  for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const month = at.getUTCMonth();
    const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? peak / 2 : peak;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.16 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

const activity = buildYear(2024);

// 详情条里写什么由作者定，组件只报是哪一格、数值多少
function readout(details: HeatmapDatumDetails | null): string {
  return details ? `${details.date}：${details.formatted.value} 次（第 ${details.level} 档）` : "";
}

// 详情条对读屏是藏起来的，同一句必须同时当每格的可及名字，两处才不会各说各的
const translations = { cellLabel: readout };
</script>

<template>
  <!-- 写了 tooltip 插槽才会铺出详情条；同一份文字也在每格的可及名字里，读屏不缺信息。
       详情条按网格的内边距盒定位，横着滚到年末也照样贴着那一格 -->
  <XhHeatmapRoot
    :value="activity"
    :translations="translations"
    start-date="2024-01-01"
    end-date="2024-12-31"
  >
    <template #tooltip="details">{{ readout(details) }}</template>
  </XhHeatmapRoot>
</template>
```

```tsx
import type { HeatmapDatum, HeatmapDatumDetails } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { formatHeatmapDate } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/react";

const DAY_MS = 86_400_000;

function buildYear(year: number): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  let index = 0;
  for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const month = at.getUTCMonth();
    const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? peak / 2 : peak;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.16 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

const activity = buildYear(2024);

// 详情条里写什么由作者定，组件只报是哪一格、数值多少
function readout(details: HeatmapDatumDetails | null): string {
  return details ? `${details.date}：${details.formatted.value} 次（第 ${details.level} 档）` : "";
}

// 详情条对读屏是藏起来的，同一句必须同时当每格的可及名字，两处才不会各说各的
const translations = { cellLabel: readout };

export default function Demo(): ReactNode {
  return (
    // 写了 renderTooltip 才会铺出详情条；同一份文字也在每格的可及名字里，读屏不缺信息。
    // 详情条按网格的内边距盒定位，横着滚到年末也照样贴着那一格
    <XhHeatmapRoot
      value={activity}
      translations={translations}
      startDate="2024-01-01"
      endDate="2024-12-31"
      renderTooltip={details => readout(details)}
    />
  );
}
```

```html
<!-- 详情条要作者自己写进 root；一整年的网格、空态与图例由元素生成 -->
<div style="min-width: 0">
  <xh-heatmap id="heatmap-detail" start-date="2024-01-01" end-date="2024-12-31">
    <div data-xh-part="root">
      <div data-xh-part="tooltip"></div>
    </div>
  </xh-heatmap>
</div>

<script type="module">
  const DAY_MS = 86400000;

  function buildYear(year) {
    const days = [];
    let index = 0;
    for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
      const at = new Date(time);
      const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
      const month = at.getUTCMonth();
      const peak = month === 2 || month === 9 ? 16 : month === 7 ? 3 : 8;
      const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
      const ceiling = weekend ? peak / 2 : peak;
      days.push({
        date: at.toISOString().slice(0, 10),
        count: noise < 0.16 ? 0 : Math.round(noise * ceiling),
      });
    }
    return days;
  }

  // 详情条里那一句
  const readout = (details) =>
    details ? `${details.date}：${details.formatted.value} 次（第 ${details.level} 档）` : "";

  const heatmap = document.getElementById("heatmap-detail");
  const tip = heatmap.querySelector('[data-xh-part="tooltip"]');
  // 详情条对读屏是藏起来的，同一句必须同时当每格的可及名字，两处才不会各说各的
  heatmap.translations = { cellLabel: readout };
  // 数据是数组，只走 property：HTML 属性装不下它
  heatmap.value = buildYear(2024);

  // 详情该显示哪一格经 datum-active 事件回来，收起时 detail 为 null
  heatmap.addEventListener("datum-active", (event) => {
    tip.textContent = readout(event.detail);
  });
</script>
```

### 年份切换

一排按钮切换的是区间，网格、月份段、色阶与锚点全部按新区间重新计算

```vue
<script setup lang="ts">
import type { HeatmapDatum } from "@xihan-ui/headless";
import { formatHeatmapDate } from "@xihan-ui/headless";
import { XhButton, XhHeatmapRoot } from "@xihan-ui/vue";
import { computed, ref } from "vue";

const DAY_MS = 86_400_000;

// 一段区间的提交量：数值由天序号哈希出来，同一段区间恒出同一份数据
function buildRange(start: string, end: string): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${end}T00:00:00Z`);
  let index = 0;
  for (let time = from; time <= to; time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? 4 : 8;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.2 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

// 今天按 UTC 取整到当天零点，「最近一年」从它往回数 364 天
const today = Math.floor(Date.now() / DAY_MS) * DAY_MS;

const ranges = [
  { key: "recent", label: "最近一年", start: formatHeatmapDate(today - 364 * DAY_MS), end: formatHeatmapDate(today) },
  { key: "2024", label: "2024", start: "2024-01-01", end: "2024-12-31" },
  { key: "2023", label: "2023", start: "2023-01-01", end: "2023-12-31" },
  { key: "2022", label: "2022", start: "2022-01-01", end: "2022-12-31" },
];

const activeKey = ref(ranges[0].key);
const active = computed(() => ranges.find(r => r.key === activeKey.value) ?? ranges[0]);
// 数据跟着区间换：区间外的日子不进网格，也不把档位标尺顶高
const activity = computed(() => buildRange(active.value.start, active.value.end));
</script>

<template>
  <div style="display: grid; gap: 12px">
    <div style="display: flex; flex-wrap: wrap; gap: 8px">
      <XhButton
        v-for="range in ranges"
        :key="range.key"
        size="sm"
        :variant="range.key === activeKey ? 'solid' : 'outline'"
        @click="activeKey = range.key"
      >
        {{ range.label }}
      </XhButton>
    </div>
    <!-- 换区间不必自己动手清理：上一次聚焦的那一格不在新区间里时，
         Tab 位自动退回新网格文档序的头一格 -->
    <XhHeatmapRoot
      :value="activity"
      :start-date="active.start"
      :end-date="active.end"
    />
  </div>
</template>
```

```tsx
import type { HeatmapDatum } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { formatHeatmapDate } from "@xihan-ui/headless";
import { XhButton, XhHeatmapRoot } from "@xihan-ui/react";
import { useMemo, useState } from "react";

const DAY_MS = 86_400_000;

// 一段区间的提交量：数值由天序号哈希出来，同一段区间恒出同一份数据
function buildRange(start: string, end: string): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${end}T00:00:00Z`);
  let index = 0;
  for (let time = from; time <= to; time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? 4 : 8;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.2 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

// 今天按 UTC 取整到当天零点，「最近一年」从它往回数 364 天
const today = Math.floor(Date.now() / DAY_MS) * DAY_MS;

const recent = {
  key: "recent",
  label: "最近一年",
  start: formatHeatmapDate(today - 364 * DAY_MS),
  end: formatHeatmapDate(today),
};

const ranges = [
  recent,
  { key: "2024", label: "2024", start: "2024-01-01", end: "2024-12-31" },
  { key: "2023", label: "2023", start: "2023-01-01", end: "2023-12-31" },
  { key: "2022", label: "2022", start: "2022-01-01", end: "2022-12-31" },
];

export default function Demo(): ReactNode {
  const [activeKey, setActiveKey] = useState(recent.key);
  const active = ranges.find(r => r.key === activeKey) ?? recent;
  // 数据跟着区间换：区间外的日子不进网格，也不把档位标尺顶高
  const activity = useMemo(() => buildRange(active.start, active.end), [active.start, active.end]);

  return (
    <div style={{ display: "grid", gap: "12px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {ranges.map(range => (
          <XhButton
            key={range.key}
            size="sm"
            variant={range.key === activeKey ? "solid" : "outline"}
            onClick={() => setActiveKey(range.key)}
          >
            {range.label}
          </XhButton>
        ))}
      </div>
      {/* 换区间不必自己动手清理：上一次聚焦的那一格不在新区间里时，
          Tab 位自动退回新网格文档序的头一格 */}
      <XhHeatmapRoot
        value={activity}
        startDate={active.start}
        endDate={active.end}
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: 12px">
  <div id="heatmap-year-tabs" style="display: flex; flex-wrap: wrap; gap: 8px"></div>
  <div id="heatmap-year-mount" style="min-width: 0"></div>
</div>

<!-- 只写 root：换区间之后元素按新网格重排月份行、七行星期与图例 -->
<template id="heatmap-year-template">
  <xh-heatmap>
    <div data-xh-part="root"></div>
  </xh-heatmap>
</template>

<script type="module">
  const DAY_MS = 86400000;

  // 一段区间的提交量：数值由天序号哈希出来，同一段区间恒出同一份数据
  function buildRange(start, end) {
    const days = [];
    const from = Date.parse(`${start}T00:00:00Z`);
    const to = Date.parse(`${end}T00:00:00Z`);
    let index = 0;
    for (let time = from; time <= to; time += DAY_MS) {
      const at = new Date(time);
      const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
      const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
      const ceiling = weekend ? 4 : 8;
      days.push({
        date: at.toISOString().slice(0, 10),
        count: noise < 0.2 ? 0 : Math.round(noise * ceiling),
      });
    }
    return days;
  }

  // 今天按 UTC 取整到当天零点，「最近一年」从它往回数 364 天
  const today = Math.floor(Date.now() / DAY_MS) * DAY_MS;
  const iso = (time) => new Date(time).toISOString().slice(0, 10);

  const ranges = [
    { key: "recent", label: "最近一年", start: iso(today - 364 * DAY_MS), end: iso(today) },
    { key: "2024", label: "2024", start: "2024-01-01", end: "2024-12-31" },
    { key: "2023", label: "2023", start: "2023-01-01", end: "2023-12-31" },
    { key: "2022", label: "2022", start: "2022-01-01", end: "2022-12-31" },
  ];

  const fragment = document
    .getElementById("heatmap-year-template")
    .content.cloneNode(true);
  const heatmap = fragment.querySelector("xh-heatmap");
  const tabs = document.getElementById("heatmap-year-tabs");

  const buttons = ranges.map((range) => {
    const host = document.createElement("xh-button");
    host.setAttribute("size", "sm");
    const button = document.createElement("button");
    button.dataset.xhPart = "root";
    button.textContent = range.label;
    button.addEventListener("click", () => show(range.key));
    host.append(button);
    tabs.append(host);
    return host;
  });

  /** 换区间：属性与数据一起换，结构由元素按新区间重排。 */
  function show(key) {
    const range = ranges.find((item) => item.key === key) ?? ranges[0];
    buttons.forEach((host, index) => {
      host.setAttribute("variant", ranges[index].key === key ? "solid" : "outline");
    });
    heatmap.setAttribute("start-date", range.start);
    heatmap.setAttribute("end-date", range.end);
    // 数据是数组，只走 property：HTML 属性装不下它
    heatmap.value = buildRange(range.start, range.end);
  }

  // 换区间不必自己动手清理：上一次聚焦的那一格不在新区间里时，
  // Tab 位自动退回新网格文档序的头一格
  document.getElementById("heatmap-year-mount").append(fragment);
  show(ranges[0].key);
</script>
```

### 数据统计

总天数、空白天数与占比、最大值、平均值都从网格模型直接读取，不必再遍历一遍数据

```vue
<script setup lang="ts">
import type { HeatmapDatum } from "@xihan-ui/headless";
import { buildHeatmapGrid, formatHeatmapDate } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/vue";
import { computed } from "vue";

const DAY_MS = 86_400_000;
const START = "2024-01-01";
const END = "2024-12-31";

// 一整年的提交量：数值由天序号哈希出来，同一年恒出同一份数据
function buildYear(year: number): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  let index = 0;
  for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? 4 : 10;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.22 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

const activity = buildYear(2024);

// 网格的推导是纯函数，与组件内部用的是同一份；写默认插槽时载荷里的 grid 也是它
const grid = computed(() => buildHeatmapGrid({ value: activity, startDate: START, endDate: END }));

const stats = computed(() => {
  const days = grid.value.cells.size;
  // 空白 = 值为 0 的格子：没有数据的日子与写了 0 的日子都算。
  // 它不是「色阶第 0 档的格子数」——这里没给 thresholds，首个下界恒为 1，两个数才恰好相等
  const empty = grid.value.emptyCount;
  return [
    { label: "总天数", value: `${days} 天` },
    { label: "空白", value: `${empty} 天（${days ? Math.round((empty / days) * 100) : 0}%）` },
    { label: "最多", value: `${grid.value.max} 次` },
    { label: "平均", value: `${days ? (grid.value.total / days).toFixed(1) : "0.0"} 次/天` },
  ];
});
</script>

<template>
  <div style="display: grid; gap: 12px">
    <XhHeatmapRoot :value="activity" :start-date="START" :end-date="END" />
    <div style="display: flex; flex-wrap: wrap; gap: 16px">
      <span v-for="item in stats" :key="item.label">
        {{ item.label }}：<strong>{{ item.value }}</strong>
      </span>
    </div>
  </div>
</template>
```

```tsx
import type { HeatmapDatum } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { buildHeatmapGrid, formatHeatmapDate } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/react";

const DAY_MS = 86_400_000;
const START = "2024-01-01";
const END = "2024-12-31";

// 一整年的提交量：数值由天序号哈希出来，同一年恒出同一份数据
function buildYear(year: number): HeatmapDatum[] {
  const days: HeatmapDatum[] = [];
  let index = 0;
  for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
    const at = new Date(time);
    const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const ceiling = weekend ? 4 : 10;
    days.push({ date: formatHeatmapDate(time), count: noise < 0.22 ? 0 : Math.round(noise * ceiling) });
  }
  return days;
}

const activity = buildYear(2024);

// 网格的推导是纯函数，与组件内部用的是同一份；写函数式 children 时载荷里的 grid 也是它
const grid = buildHeatmapGrid({ value: activity, startDate: START, endDate: END });

const days = grid.cells.size;
// 空白 = 值为 0 的格子：没有数据的日子与写了 0 的日子都算。
// 它不是「色阶第 0 档的格子数」——这里没给 thresholds，首个下界恒为 1，两个数才恰好相等
const empty = grid.emptyCount;

const stats = [
  { label: "总天数", value: `${days} 天` },
  { label: "空白", value: `${empty} 天（${days ? Math.round((empty / days) * 100) : 0}%）` },
  { label: "最多", value: `${grid.max} 次` },
  { label: "平均", value: `${days ? (grid.total / days).toFixed(1) : "0.0"} 次/天` },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "12px" }}>
      <XhHeatmapRoot value={activity} startDate={START} endDate={END} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
        {stats.map(item => (
          <span key={item.label}>
            {`${item.label}：`}
            <strong>{item.value}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 12px">
  <div id="heatmap-stats-mount" style="min-width: 0"></div>
  <div id="heatmap-stats-readout" style="display: flex; flex-wrap: wrap; gap: 16px"></div>
</div>

<!-- 只写 root，结构由元素生成；统计从只读的 grid 读取 -->
<template id="heatmap-stats-template">
  <xh-heatmap start-date="2024-01-01" end-date="2024-12-31">
    <div data-xh-part="root"></div>
  </xh-heatmap>
</template>

<script type="module">
  const DAY_MS = 86400000;

  // 一整年的提交量：数值由天序号哈希出来，同一年恒出同一份数据
  function buildYear(year) {
    const days = [];
    let index = 0;
    for (let time = Date.UTC(year, 0, 1); time <= Date.UTC(year, 11, 31); time += DAY_MS) {
      const at = new Date(time);
      const noise = ((Math.imul(++index, 2654435761) >>> 8) % 1000) / 1000;
      const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
      const ceiling = weekend ? 4 : 10;
      days.push({
        date: at.toISOString().slice(0, 10),
        count: noise < 0.22 ? 0 : Math.round(noise * ceiling),
      });
    }
    return days;
  }

  const fragment = document
    .getElementById("heatmap-stats-template")
    .content.cloneNode(true);
  const heatmap = fragment.querySelector("xh-heatmap");
  const readout = document.getElementById("heatmap-stats-readout");

  document.getElementById("heatmap-stats-mount").append(fragment);
  // 数据是数组，只走 property：HTML 属性装不下它
  heatmap.value = buildYear(2024);

  // 只读的 grid 一次取出来用：每读一次都重算一遍整张网格
  const grid = heatmap.grid;

  const days = grid.cells.size;
  // 空白 = 值为 0 的格子：没有数据的日子与写了 0 的日子都算。
  // 它不是「色阶第 0 档的格子数」——这里没给 thresholds，首个下界恒为 1，两个数才恰好相等
  const empty = grid.emptyCount;
  const stats = [
    { label: "总天数", value: `${days} 天` },
    { label: "空白", value: `${empty} 天（${days ? Math.round((empty / days) * 100) : 0}%）` },
    { label: "最多", value: `${grid.max} 次` },
    { label: "平均", value: `${days ? (grid.total / days).toFixed(1) : "0.0"} 次/天` },
  ];
  for (const item of stats) {
    const line = document.createElement("span");
    line.append(`${item.label}：`);
    const strong = document.createElement("strong");
    strong.textContent = item.value;
    line.append(strong);
    readout.append(line);
  }
</script>
```

### 发散色阶

数据里有负数时以 0 为中点分两侧着色：相关系数矩阵，负相关与正相关各走一种颜色

```vue
<script setup lang="ts">
import { XhHeatmapRoot } from "@xihan-ui/vue";

const metrics = ["时长", "页数", "跳出", "转化"];
// 对角线是自己和自己，恒为 1；其余两两之间在 ±1 之间
const correlation = [
  { row: "时长", column: "时长", value: 1 },
  { row: "时长", column: "页数", value: 0.72 },
  { row: "时长", column: "跳出", value: -0.65 },
  { row: "时长", column: "转化", value: 0.41 },
  { row: "页数", column: "时长", value: 0.72 },
  { row: "页数", column: "页数", value: 1 },
  { row: "页数", column: "跳出", value: -0.58 },
  { row: "页数", column: "转化", value: 0.36 },
  { row: "跳出", column: "时长", value: -0.65 },
  { row: "跳出", column: "页数", value: -0.58 },
  { row: "跳出", column: "跳出", value: 1 },
  { row: "跳出", column: "转化", value: -0.47 },
  { row: "转化", column: "时长", value: 0.41 },
  { row: "转化", column: "页数", value: 0.36 },
  { row: "转化", column: "跳出", value: -0.47 },
  { row: "转化", column: "转化", value: 1 },
];
</script>

<template>
  <!-- 不必写 scale：出现负数即按发散色阶，对照条两端的文字缺省就是两侧最远的数 -->
  <XhHeatmapRoot
    variant="matrix"
    :rows="metrics"
    :columns="metrics"
    :value="correlation"
    style="--xh-heatmap-column-w: 44px; --xh-heatmap-row-h: 28px"
  />
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhHeatmapRoot } from "@xihan-ui/react";

const metrics = ["时长", "页数", "跳出", "转化"];
// 对角线是自己和自己，恒为 1；其余两两之间在 ±1 之间
const correlation = [
  { row: "时长", column: "时长", value: 1 },
  { row: "时长", column: "页数", value: 0.72 },
  { row: "时长", column: "跳出", value: -0.65 },
  { row: "时长", column: "转化", value: 0.41 },
  { row: "页数", column: "时长", value: 0.72 },
  { row: "页数", column: "页数", value: 1 },
  { row: "页数", column: "跳出", value: -0.58 },
  { row: "页数", column: "转化", value: 0.36 },
  { row: "跳出", column: "时长", value: -0.65 },
  { row: "跳出", column: "页数", value: -0.58 },
  { row: "跳出", column: "跳出", value: 1 },
  { row: "跳出", column: "转化", value: -0.47 },
  { row: "转化", column: "时长", value: 0.41 },
  { row: "转化", column: "页数", value: 0.36 },
  { row: "转化", column: "跳出", value: -0.47 },
  { row: "转化", column: "转化", value: 1 },
];

export default function Demo(): ReactNode {
  return (
    // 不必写 scale：出现负数即按发散色阶，对照条两端的文字缺省就是两侧最远的数
    <XhHeatmapRoot
      variant="matrix"
      rows={metrics}
      columns={metrics}
      value={correlation}
      style={{ "--xh-heatmap-column-w": "44px", "--xh-heatmap-row-h": "28px" } as CSSProperties}
    />
  );
}
```

```html
<!-- 对照条从负向满档经中点排到正向满档，两端文字是两侧最远的数 -->
<xh-heatmap id="heatmap-diverging" variant="matrix">
  <div data-xh-part="root" style="--xh-heatmap-column-w: 44px; --xh-heatmap-row-h: 28px"></div>
</xh-heatmap>

<script type="module">
  // 对角线是自己和自己，恒为 1；其余两两之间在 ±1 之间
  const heatmap = document.getElementById("heatmap-diverging");
  heatmap.rows = ["时长", "页数", "跳出", "转化"];
  heatmap.columns = ["时长", "页数", "跳出", "转化"];
  heatmap.value = [
    { row: "时长", column: "时长", value: 1 },
    { row: "时长", column: "页数", value: 0.72 },
    { row: "时长", column: "跳出", value: -0.65 },
    { row: "时长", column: "转化", value: 0.41 },
    { row: "页数", column: "时长", value: 0.72 },
    { row: "页数", column: "页数", value: 1 },
    { row: "页数", column: "跳出", value: -0.58 },
    { row: "页数", column: "转化", value: 0.36 },
    { row: "跳出", column: "时长", value: -0.65 },
    { row: "跳出", column: "页数", value: -0.58 },
    { row: "跳出", column: "跳出", value: 1 },
    { row: "跳出", column: "转化", value: -0.47 },
    { row: "转化", column: "时长", value: 0.41 },
    { row: "转化", column: "页数", value: 0.36 },
    { row: "转化", column: "跳出", value: -0.47 },
    { row: "转化", column: "转化", value: 1 },
  ];
</script>
```

### 连续色阶

着色按数值的确切比例，不按档位取整：挤在同一档里的几格也分得出高低

```vue
<script setup lang="ts">
import { XhHeatmapRoot } from "@xihan-ui/vue";

const rooms = ["华北", "华东", "华南"];
const hours = ["00", "04", "08", "12", "16", "20"];
// 各机房逐时段的 CPU 利用率（%）：午间几格落在同一档，分档画出来一样深
const utilization = [
  { row: "华北", column: "00", value: 31 },
  { row: "华北", column: "04", value: 28 },
  { row: "华北", column: "08", value: 57 },
  { row: "华北", column: "12", value: 74 },
  { row: "华北", column: "16", value: 69 },
  { row: "华北", column: "20", value: 48 },
  { row: "华东", column: "00", value: 35 },
  { row: "华东", column: "04", value: 30 },
  { row: "华东", column: "08", value: 62 },
  { row: "华东", column: "12", value: 81 },
  { row: "华东", column: "16", value: 77 },
  { row: "华东", column: "20", value: 55 },
  { row: "华南", column: "00", value: 29 },
  { row: "华南", column: "04", value: 26 },
  { row: "华南", column: "08", value: 54 },
  { row: "华南", column: "12", value: 70 },
  { row: "华南", column: "16", value: 72 },
  { row: "华南", column: "20", value: 51 },
];
</script>

<template>
  <!-- 档位照常算：读屏与打印仍按档报，只有颜色走连续比例 -->
  <XhHeatmapRoot
    variant="matrix"
    continuous
    :rows="rooms"
    :columns="hours"
    :value="utilization"
    style="--xh-heatmap-column-w: 36px; --xh-heatmap-row-h: 28px"
  />
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhHeatmapRoot } from "@xihan-ui/react";

const rooms = ["华北", "华东", "华南"];
const hours = ["00", "04", "08", "12", "16", "20"];
// 各机房逐时段的 CPU 利用率（%）：午间几格落在同一档，分档画出来一样深
const utilization = [
  { row: "华北", column: "00", value: 31 },
  { row: "华北", column: "04", value: 28 },
  { row: "华北", column: "08", value: 57 },
  { row: "华北", column: "12", value: 74 },
  { row: "华北", column: "16", value: 69 },
  { row: "华北", column: "20", value: 48 },
  { row: "华东", column: "00", value: 35 },
  { row: "华东", column: "04", value: 30 },
  { row: "华东", column: "08", value: 62 },
  { row: "华东", column: "12", value: 81 },
  { row: "华东", column: "16", value: 77 },
  { row: "华东", column: "20", value: 55 },
  { row: "华南", column: "00", value: 29 },
  { row: "华南", column: "04", value: 26 },
  { row: "华南", column: "08", value: 54 },
  { row: "华南", column: "12", value: 70 },
  { row: "华南", column: "16", value: 72 },
  { row: "华南", column: "20", value: 51 },
];

export default function Demo(): ReactNode {
  return (
    // 档位照常算：读屏与打印仍按档报，只有颜色走连续比例
    <XhHeatmapRoot
      variant="matrix"
      continuous
      rows={rooms}
      columns={hours}
      value={utilization}
      style={{ "--xh-heatmap-column-w": "36px", "--xh-heatmap-row-h": "28px" } as CSSProperties}
    />
  );
}
```

```html
<!-- 档位照常算：读屏与打印仍按档报，只有颜色走连续比例 -->
<xh-heatmap id="heatmap-continuous" variant="matrix" continuous>
  <div data-xh-part="root" style="--xh-heatmap-column-w: 36px; --xh-heatmap-row-h: 28px"></div>
</xh-heatmap>

<script type="module">
  // 各机房逐时段的 CPU 利用率（%）：午间几格落在同一档，分档画出来一样深
  const heatmap = document.getElementById("heatmap-continuous");
  heatmap.rows = ["华北", "华东", "华南"];
  heatmap.columns = ["00", "04", "08", "12", "16", "20"];
  heatmap.value = [
    { row: "华北", column: "00", value: 31 },
    { row: "华北", column: "04", value: 28 },
    { row: "华北", column: "08", value: 57 },
    { row: "华北", column: "12", value: 74 },
    { row: "华北", column: "16", value: 69 },
    { row: "华北", column: "20", value: 48 },
    { row: "华东", column: "00", value: 35 },
    { row: "华东", column: "04", value: 30 },
    { row: "华东", column: "08", value: 62 },
    { row: "华东", column: "12", value: 81 },
    { row: "华东", column: "16", value: 77 },
    { row: "华东", column: "20", value: 55 },
    { row: "华南", column: "00", value: 29 },
    { row: "华南", column: "04", value: 26 },
    { row: "华南", column: "08", value: 54 },
    { row: "华南", column: "12", value: 70 },
    { row: "华南", column: "16", value: 72 },
    { row: "华南", column: "20", value: 51 },
  ];
</script>
```

### 按下下钻

点一格或焦点在格上按 Enter，报告那一格：据此打开明细

```vue
<script setup lang="ts">
import type { HeatmapDatumDetails } from "@xihan-ui/headless";
import { XhHeatmapRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const days = ["周一", "周二", "周三"];
const slots = ["上午", "下午", "夜里"];
const orders = [
  { row: "周一", column: "上午", value: 12 },
  { row: "周一", column: "下午", value: 30 },
  { row: "周一", column: "夜里", value: 8 },
  { row: "周二", column: "上午", value: 26 },
  { row: "周二", column: "下午", value: 18 },
  { row: "周二", column: "夜里", value: 4 },
  { row: "周三", column: "上午", value: 6 },
  { row: "周三", column: "下午", value: 34 },
  { row: "周三", column: "夜里", value: 15 },
];

const picked = ref<HeatmapDatumDetails | null>(null);
</script>

<template>
  <!-- 载荷与详情同源：行、列、写好的数值与档位都在里面，不必回头查数据 -->
  <XhHeatmapRoot
    variant="matrix"
    :rows="days"
    :columns="slots"
    :value="orders"
    style="--xh-heatmap-column-w: 44px; --xh-heatmap-row-h: 28px"
    @datum-press="picked = $event"
  />
  <p data-demo-output aria-live="polite">
    {{ picked ? `${picked.row} ${picked.column}：${picked.formatted.value} 单` : "点一格查看明细" }}
  </p>
</template>
```

```tsx
import type { HeatmapDatumDetails } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import { XhHeatmapRoot } from "@xihan-ui/react";
import { useState } from "react";

const days = ["周一", "周二", "周三"];
const slots = ["上午", "下午", "夜里"];
const orders = [
  { row: "周一", column: "上午", value: 12 },
  { row: "周一", column: "下午", value: 30 },
  { row: "周一", column: "夜里", value: 8 },
  { row: "周二", column: "上午", value: 26 },
  { row: "周二", column: "下午", value: 18 },
  { row: "周二", column: "夜里", value: 4 },
  { row: "周三", column: "上午", value: 6 },
  { row: "周三", column: "下午", value: 34 },
  { row: "周三", column: "夜里", value: 15 },
];

export default function Demo(): ReactNode {
  const [picked, setPicked] = useState<HeatmapDatumDetails | null>(null);
  return (
    <>
      {/* 载荷与详情同源：行、列、写好的数值与档位都在里面，不必回头查数据 */}
      <XhHeatmapRoot
        variant="matrix"
        rows={days}
        columns={slots}
        value={orders}
        style={{ "--xh-heatmap-column-w": "44px", "--xh-heatmap-row-h": "28px" } as CSSProperties}
        onDatumPress={setPicked}
      />
      <p data-demo-output aria-live="polite">
        {picked ? `${picked.row} ${picked.column}：${picked.formatted.value} 单` : "点一格查看明细"}
      </p>
    </>
  );
}
```

```html
<xh-heatmap id="heatmap-press" variant="matrix">
  <div data-xh-part="root" style="--xh-heatmap-column-w: 44px; --xh-heatmap-row-h: 28px"></div>
</xh-heatmap>
<p id="heatmap-press-output" data-demo-output aria-live="polite">点一格查看明细</p>

<script type="module">
  const heatmap = document.getElementById("heatmap-press");
  heatmap.rows = ["周一", "周二", "周三"];
  heatmap.columns = ["上午", "下午", "夜里"];
  heatmap.value = [
    { row: "周一", column: "上午", value: 12 },
    { row: "周一", column: "下午", value: 30 },
    { row: "周一", column: "夜里", value: 8 },
    { row: "周二", column: "上午", value: 26 },
    { row: "周二", column: "下午", value: 18 },
    { row: "周二", column: "夜里", value: 4 },
    { row: "周三", column: "上午", value: 6 },
    { row: "周三", column: "下午", value: 34 },
    { row: "周三", column: "夜里", value: 15 },
  ];

  // 载荷与详情同源：行、列、写好的数值与档位都在里面，不必回头查数据
  const output = document.getElementById("heatmap-press-output");
  heatmap.addEventListener("datum-press", (event) => {
    const { row, column, formatted } = event.detail;
    output.textContent = `${row} ${column}：${formatted.value} 单`;
  });
</script>
```

## 设计指引

### 何时使用

- 查看一段连续日期上的多少分布，以及是否存在成片的空档。
- 查看逐月分布，月与月之间需要对齐比较。
- 查看两条离散坐标交叉产生的强度：“星期 × 小时”的活跃度、“品类 × 月份”的销量、相关系数矩阵。
- 强调节奏与分布，而不是某一格的准确数值。

### 何时不用

- 需要选择日期或区间时，使用[日历选择器](./calendar-picker)或[日历范围选择器](./calendar-range-picker)：热力图的格子只报告按下，没有选中语义，受控的 `activeKey` 只描圈，不是表单值。
- 需要读取准确数字、排序或筛选时，使用[表格](./table)。
- 只报告一个总量或同比时，使用[统计数值](./statistic)。

### 相近组件

- [直角坐标图](./cartesian-chart)：数值编码成长度或位置，读得出准确的数，多个系列可以画在同一张图上；本组件把数值分档成颜色深浅，读的是分布与节奏，不是某一格的准数。要比较具体数值时选它。
- [日历选择器](./calendar-picker)：同样按月铺日期格，但格子是可以选中的日期（`gridcell` 带选中态），值是选中的日期，格子里还能放日程；本组件的格子按数据着色，没有选中态。要让用户挑日期时选它。

### 特性

- 加载、过渡开关、详情条与本地化等与其余图表共用的行为见[图表共用约定](../guide/charts)，下面只写热力图的差异。
- 典型用法是一整年：`calendar` 铺出 53 个周列 × 7 行；`month` 的每一块是一张真实月历，连续周列看不出月界时用它；`matrix` 的数据按 `(row, column)` 定位，与日期无关。
- 日期只接受 ISO 的 `YYYY-MM-DD` 串，加减以 UTC 计算。区间起点不在周首日时不补占位格：日历形态里排在起点星期之前的几行从下一列起，月历形态的 1 号落在真实的星期位置。月份名落在该月 1 号所在的列上，第 0 列按区间首日所在的月归属。
- 格子 sm 8px / md 10px / lg 12px，横纵格距相同（缺省 4px）。矩阵形态的格子宽取 `--xh-heatmap-column-w`、高取 `--xh-heatmap-row-h`：行高缺省是格宽尺的两倍（sm 16px / md 20px / lg 24px），列宽缺省取行高，格子为正方形；行高不随密度档变化。
- 日历形态的星期名隔行绘制（周首日是星期一时留下“二 / 四 / 六”），七个字连写会上下重叠；要七行全画时把 `--xh-heatmap-week-day-skip` 改为可见颜色，如 `var(--xh-heatmap-label-fg, var(--xh-fg-subtle))`。
- 一屏放不下时网格横向滚动，行首的星期名列（矩阵是行名）固定在起始缘，自带 `--xh-bg-surface` 底色：整块放在卡片这类别的底色上时改写 `--xh-heatmap-bg`，否则该列会形成色块。月历形态的月块换行排列、不滚动。
- `tone` 专表好坏；`palette` 按颜色点名，满档取同名色相的 600 档，不参与语气层的悬停、淡底与前景派生。`palette="gray"` 在暗色下满档改取更亮一档的中性色，`tone="neutral"` 没有这层处理。要色板之外的颜色时改写 `--xh-heatmap-ink`（满档）与 `--xh-heatmap-empty`（0 档），优先级高于色板与语气。
- 发散色阶取数据色的发散三色（组件槽 `--xh-heatmap-diverging-*` 可改写）：两侧共用同一套档数，离中点同样远的正负两格深浅相同，格子与详情带 `polarity`（中点那一格为 null）；对照条两端写两侧最远的数，打印时负向一侧改用点线。显式写 `sequential` 时负数落第 0 档。
- `continuous` 只改着色，对照条仍是分档的色块，作为刻度参照。
- 未提供 `thresholds` 时把 (0, 最大值] 等宽分档（分界取整、逐档至少加 1）；`thresholds` 里有重复或不是有限数的值时剔除并在诊断通道报 `chart.invalid-range`，档数按剩下的算。
- 对照条两端各有一个词（缺省 `Less` / `More`，取 `translations.legendLow` / `legendHigh`），一排色块本身说明不了哪端表示多。
- 三张网格都带 `max`、`total` 与 `emptyCount`，格子总数读 `cells.size`，在图外报告统计不必再遍历数据。`emptyCount` 统计值为 0 的格子（含没有数据的日期），提供 `thresholds` 后不再等于第 0 档的格子数。网格的推导是纯函数（`buildHeatmapGrid` / `buildHeatmapMonthGrid` / `buildHeatmapMatrixGrid`），可脱离组件预生成。
- 按下与悬停的载荷同源：联动键、日期或行列、原始值、`formatted.value`、档位、侧别与色阶位置。受控的 `activeKey` 不打开详情条；日期一律写 ISO 日期串，`Date` 对象不命中：热力图的日期是不带时区的墙上日期，组件不替使用者换算。
- 空态的判据是「没有数据」而不是「全为 0」：写了 0 的条目也算数据。
- 详情条随网格一起横向滚动，上下按格子的行序摆，左右朝两侧空间较大的一边延伸，不越过滚动容器的末缘；容器窄到两侧都放不下时会被裁掉一截。`--xh-heatmap-tooltip-bg` / `-fg` / `-border` 只换颜色。
- 首次出现时网格与轴原样在场，有颜色的格子按日期先后（矩阵按列先后）从空格底色填到档位色：扫描取 `--xh-motion-duration-reveal`，每格取 `--xh-motion-duration-enter`；数据变化从旧档过渡到新档，取 `--xh-motion-duration-morph`，换主题、语气与色板一步到位。减弱动效下各格一起淡变，数据变化直接换色。

### 组合

- 需要会翻转、会避让视口的浮层时，在格子上挂[文字提示](./tooltip)。
- 与[日历选择器](./calendar-picker)并排：一个查看分布，一个选择日期。

### 最佳实践

- 图例两端的词要换说法时改 `translations.legendLow` / `legendHigh`，不要删除。
- 一张图只选一条轴：表达“这一族数据是告警”时写 `tone`，表达“这张图使用绿色”时写 `palette`。色板不改变语义：`palette="red"` 的格子不代表这些天出了问题。
- 数据中出现极端值时自行提供 `thresholds`：按最大值均分会把其余格子压到第 0、1 档，整张图只剩一个亮点。
- 数据有天然的中点时（相关系数的 0、目标完成率的 100%）写 `scale="diverging"` 与 `midpoint`；只有大小没有方向的数据（次数、时长）用顺序色阶。
- 一屏放不下时让网格横向滚动，不要把格子压到无法辨认：整年在 `md` 档约需 774px，`sm` 档约 660px。
- 矩阵的列名较长时整体调大 `--xh-heatmap-column-w`，并一并调高 `--xh-heatmap-row-h`，两者在 1.5 : 1 左右最易读；一屏放不下时减少列数而不压扁行。
- 矩阵的行列顺序就是渲染顺序，按希望读者阅读的次序提供，组件不排序。

### 反模式

- 一次铺多年：列数上千后既看不出节奏，键盘也无法走到尽头。
- 改写 `translations` 时把数值从格子的名称里拿掉：没有数值的方格阵对读屏用户等于空白。
- 矩阵形态中期望组件从数据推断行列：轴上没有的行列，数据中写了也不进入网格。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-heatmap>` |
| Vue / React 组件 | `XhHeatmapCell` `XhHeatmapColumnLabel` `XhHeatmapEmpty` `XhHeatmapGrid` `XhHeatmapLegend` `XhHeatmapLegendItem` `XhHeatmapLegendLabel` `XhHeatmapMonthBlock` `XhHeatmapMonthLabel` `XhHeatmapRoot` `XhHeatmapRow` `XhHeatmapRowLabel` `XhHeatmapTooltip` `XhHeatmapWeekDay` |
| Vue 组合式函数 | `useHeatmap` |
| 状态机 | `heatmapMachine` |
| 皮肤 | `@xihan-ui/styles/heatmap.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `variant` | `HeatmapVariant` |  | 形态：calendar 连续周列、month 按自然月分块、matrix 行列由作者提供；默认 calendar。 |
| `value` | `HeatmapValue[]` |  | 数据。日期形态接受 { date, count }，矩阵形态接受 { row, column, value }；同一格出现多次即累加。 |
| `rows` | `HeatmapAxisInput[]` |  | 矩阵的行，顺序即渲染顺序；只写身份或身份与文本分开写均可。 |
| `columns` | `HeatmapAxisInput[]` |  | 矩阵的列，顺序即渲染顺序。 |
| `startDate` | `string` |  | 区间起点（含），ISO YYYY-MM-DD。未提供或非法时为空网格。 |
| `endDate` | `string` |  | 区间终点（含）。早于起点即空网格。 |
| `levels` | `number` |  | 档数，默认 5；提供 thresholds 时档数由它决定。 |
| `thresholds` | `number[]` |  | 各档的下界，升序；提供后 levels 不再生效。发散色阶里它是离中点的距离，两侧共用。 |
| `scale` | `HeatmapScaleMode` |  | 色阶：sequential 从空格底色单向加深；diverging 以 midpoint 为界往两侧各自加深， 低于中点取负向色、高于中点取正向色（相关系数、同比涨跌、盈亏）。缺省按数据定：出现负数即 diverging。 发散色阶取数据色的发散三色，tone 与 palette 不再生效。 |
| `midpoint` | `number` |  | 发散色阶的中点，缺省 0。 |
| `continuous` | `boolean` |  | 连续色阶：不分档，按数值在色阶上的确切位置着色；档位照常算，打印与读屏仍按档。缺省 false。 |
| `firstDayOfWeek` | `number` |  | 周首日，0 = 星期日，默认 1。 |
| `locale` | `string` |  | 月份名与星期名的书写 locale，未提供时按宿主语言，宿主也没有时按 en-US。 |
| `dir` | `Direction` |  | 文字方向。只作显式覆盖：未提供时方向从 DOM 读取， 左右方向键的语义跟随视觉次序，上下键与它无关。 |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色。 |
| `palette` | `HeatmapPalette` |  | 色板：基础色板的十二个色相加 gray，直接指定色阶满档一端的颜色；同时提供 tone 时以色板为准。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。 |
| `animated` | `boolean` |  | 播放过渡，默认开：首次出现时有数据的格子按先后从空格底色填到自己的档位色， 之后的数据变化从旧档的颜色过渡到新档。关闭后直接画终态。 |
| `format` | `NumberFormatSpec \| ((value: number) => string)` |  | 数值格式：详情、格子的可及名与发散色阶对照条两端共用；缺省按 locale 的常规数字写法。 |
| `loading` | `boolean` |  | 数据重取中：保留上一帧，网格整体降低不透明度，根上 aria-busy。 |
| `activeKey` | `string \| null` |  | 激活的键（受控）：日期形态是 ISO 日期，矩阵形态是 `heatmapMatrixKey(row, column)`。 指针与键盘都不在网格上时，键命中的那一格描出与悬停相同的一圈，用来与别的图联动； 字符串之外的键不命中任何一格。 |
| `onActiveKeyChange` | `(details: HeatmapActiveKeyChangeDetails) => void` |  | 指针或键盘把激活的格子换掉时通知；收起时为 null。 |
| `translations` | `Partial<HeatmapTranslations>` |  |  |
| `onDatumActive` | `(details: HeatmapDatumDetails \| null) => void` |  | 详情应显示哪一格：指针悬停或键盘聚焦都会走到这里，收起时为 null。 详情条的内容由作者决定，组件只报告是哪一格、数值多少。 |
| `onDatumPress` | `(details: HeatmapDatumDetails) => void` |  | 一格被按下：指针点击，或焦点在格上按 Enter。载荷与 onDatumActive 同形， 用来下钻到那一天或那一对行列。Space 不接，照常滚动页面。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `datum-active` | `HeatmapDatumDetails` | 详情应显示哪一格（悬停或聚焦）；detail 为 `{ key, date, row, column, count, level, polarity, percent, formatted }`，收起时为 null |
| `datum-press` | `HeatmapDatumDetails` | 点按一格，或焦点在格上按 Enter；detail 与 datum-active 同形 |
| `active-key-change` | `HeatmapActiveKeyChangeDetails` | 指针或键盘换了激活的格子；detail 为 `{ activeKey }`，收起时为 null |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhHeatmapRoot` | `default` | `HeatmapRootSlotProps` |  |
| `XhHeatmapRoot` | `cell` | `HeatmapCellSlotProps` | 铺开网格时每一格的内容插槽，默认是空格子；三种形态都铺设。 |
| `XhHeatmapRoot` | `tooltip` | `HeatmapDatumDetails \| null` | 详情条的内容插槽；写了它才会铺设 tooltip 部件。 |
| `XhHeatmapRoot` | `empty` | — | 缺省结构里的空态内容；未写时是空态文案。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhHeatmapCell` | `value` | `string` | 是 | 日期形态是 ISO 日期，矩阵形态是列身份。 |
| `XhHeatmapCell` | `row` | `string` |  | 矩阵形态：行身份；写在行中时不必再写一遍。 |
| `XhHeatmapColumnLabel` | `value` | `string` | 是 | 列身份。 |
| `XhHeatmapLegendItem` | `value` | `number \| string` | 是 | 档位，兼收字符串。 |
| `XhHeatmapLegendItem` | `polarity` | `HeatmapPolarity` |  | 发散色阶下这一格在中点的哪一侧；顺序色阶与中点那一格不写。 |
| `XhHeatmapLegendLabel` | `value` | `HeatmapLegendBound` | 是 | 挂在哪一端：low 是色阶起点，high 是终点。 |
| `XhHeatmapMonthBlock` | `value` | `string` | 是 | 月份身份 YYYY-MM。 |
| `XhHeatmapMonthLabel` | `value` | `string` | 是 | 月份身份 YYYY-MM。 |
| `XhHeatmapRoot` | `renderCell` | `(cell: HeatmapCellSlotProps) => ReactNode` |  | 铺开网格时每一格的内容；未提供时是空格子。 |
| `XhHeatmapRoot` | `renderTooltip` | `(details: HeatmapDatumDetails \| null) => ReactNode` |  | 详情条的内容；提供后才铺设 tooltip 部件。 |
| `XhHeatmapRoot` | `renderEmpty` | `() => ReactNode` |  | 缺省结构里的空态内容；未提供时是空态文案。 |
| `XhHeatmapRoot` | `children` | `SlotChildren<HeatmapRootSlotProps>` |  |  |
| `XhHeatmapRow` | `value` | `number \| string` |  | 行的身份。日历形态是行序 0-6，月历形态是月内第几周，矩阵形态是行身份； 未写即坐标轴行。 |
| `XhHeatmapRow` | `month` | `string` |  | 月历形态：所属月份 YYYY-MM；写在月块中时不必再写一遍。 |
| `XhHeatmapRowLabel` | `value` | `string` |  | 行身份；未写即表头行行首的角落占位。 |
| `XhHeatmapWeekDay` | `value` | `number \| string` |  | 行序 0-6；未提供即坐标轴行行首的占位。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `tooltip` | 'hidden' \| 'visible' |
| `empty` | 'loading'（条件成立时才出现） |

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`CELL.FOCUS` · `CELL.BLUR` · `CELL.ENTER` · `CELL.LEAVE` · `DETAIL.DISMISS` · `FOCUS.SET` · `TRANSITION.END`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `variant` | `HeatmapVariant` | 当前形态。 |
| `scaleMode` | `HeatmapScaleMode` | 生效的色阶：显式给的，或按数据定出来的。 |
| `legendItems` | `readonly HeatmapLegendEntry[]` | 对照条上的一排，作者按它逐个铺 legend-item：顺序色阶从第 0 档到满档， 发散色阶从负向满档经中点到正向满档。 |
| `grid` | `HeatmapGrid` | 日历网格：行是星期几、列是周次，另带月份段、星期名与档位标尺。其余形态下是一张空网格。 |
| `monthGrid` | `HeatmapMonthGrid \| null` | 月历网格：按自然月分块；不是 month 形态时为 null。 |
| `matrixGrid` | `HeatmapMatrixGrid \| null` | 矩阵网格：行列由作者提供；不是 matrix 形态时为 null。 |
| `focusedCell` | `HeatmapCellRef \| null` | 最后一次被聚焦的格；从未聚焦过时为 null。 |
| `focusedDate` | `string \| null` | 最后一次被聚焦的日期；矩阵形态下恒为 null。 |
| `anchorCell` | `HeatmapCellRef \| null` | 当前占据 Tab 位的格：锚点仍在网格中即为它，否则回退为文档序首格。 |
| `anchorDate` | `string \| null` | 当前占据 Tab 位的日期；矩阵形态下恒为 null。 |
| `activeCell` | `HeatmapDatumDetails \| null` | 详情应显示的格的数据：身份、原始值、档位与色阶位置；不显示时为 null。 |
| `tooltipCell` | `HeatmapDatumDetails \| null` | 详情条里该写的那一格：显示时同 activeCell；隐去时留着上一回露面的那一格，淡出途中条里的字不先变空。 往详情条里填内容取这一份，判断「此刻有没有激活的格」取 activeCell |
| `activeKey` | `string \| null` | 激活的键：指针、键盘或受控的 activeKey 给出的那一格；没有时为 null。 |
| `empty` | `boolean` | 网格里一条数据都没有。 |
| `emptyText` | `string` | 空态的文字：取数中写加载文案，否则写空态文案。 |
| `detailOpen` | `boolean` | 详情条当前是否显示。 |
| `legendText` | `{ low: string, high: string }` | 对照条两端的文字，作者按它渲染 legend-label 部件。 与 `getLegendLabelProps` 同源，修改 translations 两处一起变化。 |
| `cellAt` | `(date: string) => HeatmapCellMeta \| null` | 按日期取一格；不在区间内时为 null。矩阵形态下恒为 null。 |
| `setFocusedCell` | `(cell: HeatmapCellRef \| null) => void` | 移动锚点。只改锚点不移动 DOM 焦点；需要焦点跟随时自行调用元素的 focus()。 |
| `setFocusedDate` | `(date: string \| null) => void` | 按日期移动锚点，等同于 `setFocusedCell({ date })`。 |
| `getRootProps` | `() => T['element']` |  |
| `getGridProps` | `() => T['element']` |  |
| `getMonthBlockProps` | `(props: HeatmapMonthBlockProps) => T['element']` |  |
| `getRowProps` | `(props: HeatmapRowProps) => T['element']` |  |
| `getWeekDayProps` | `(props: HeatmapWeekDayProps) => T['element']` |  |
| `getMonthLabelProps` | `(props: HeatmapMonthLabelProps) => T['element']` |  |
| `getRowLabelProps` | `(props: HeatmapRowLabelProps) => T['element']` |  |
| `getColumnLabelProps` | `(props: HeatmapColumnLabelProps) => T['element']` |  |
| `getCellProps` | `(props: HeatmapCellProps) => T['element']` |  |
| `getTooltipProps` | `() => T['element']` |  |
| `getLegendProps` | `() => T['element']` |  |
| `getLegendLabelProps` | `(props: HeatmapLegendLabelProps) => T['element']` |  |
| `getLegendItemProps` | `(props: HeatmapLegendItemProps) => T['element']` |  |
| `getEmptyProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[网格（Grid）模式的数据网格一节](https://www.w3.org/WAI/ARIA/apg/patterns/grid/#dataGrid)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | 总是 | 整张网格只占一个 Tab 位：焦点落到锚点那一格，一格都没有时落网格自己 |
| `ArrowLeft` | focus in grid | 焦点横着退一格：日历形态是上一周的同一天，月历形态是前一天（跨得过月块），矩阵形态是左边一列；已在头一格则原地不动。dir=rtl 时改由 ArrowRight 承担 |
| `ArrowRight` | focus in grid | 焦点横着进一格：日历形态是下一周的同一天，月历形态是后一天（跨得过月块），矩阵形态是右边一列；已在末一格则原地不动。dir=rtl 时改由 ArrowLeft 承担 |
| `ArrowUp` | focus in grid | 焦点竖着退一格：日历形态是前一天，月历形态是上一周的同一天，矩阵形态是上面一行；走出网格则原地不动 |
| `ArrowDown` | focus in grid | 焦点竖着进一格：日历形态是后一天，月历形态是下一周的同一天，矩阵形态是下面一行；走出网格则原地不动 |
| `Home` | focus in grid | 焦点移到本行头一格：日历形态是这个星期几最早的一天，月历形态是这一周在本月里的头一天，矩阵形态是头一列 |
| `End` | focus in grid | 焦点移到本行末一格：日历形态是这个星期几最晚的一天，月历形态是这一周在本月里的末一天，矩阵形态是末一列 |
| `Ctrl+Home` | focus in grid | 焦点移到整张网格文档序的头一格 |
| `Ctrl+End` | focus in grid | 焦点移到整张网格文档序的末一格 |
| `Escape` | 详情条显示着 | 收起详情条；焦点留在原处，按键不拦截（外层浮层的关闭仍归它自己管） |
| `Enter` | focus in grid | 按下焦点那一格：报告它（onDatumPress，载荷与详情同源），用来下钻；Space 不接，照常滚动页面 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-busy` | 'true'（条件成立时才出现） |
| `grid` | `aria-colcount` | 数值（条件成立时才出现） |
| `grid` | `aria-label` | gridLabel |
| `grid` | `aria-readonly` | 'true' |
| `grid` | `aria-rowcount` | 数值（条件成立时才出现） |
| `grid` | `role` | 'grid' |
| `month-block` | `aria-label` | monthBlockOf.get(block.value)?.long |
| `month-block` | `role` | 'rowgroup' |
| `row` | `aria-hidden` | 'true' |
| `row` | `aria-label` | grid.weekDays[row.weekDay]?.long（条件成立时才出现） |
| `row` | `aria-rowindex` | 1 |
| `row` | `role` | 'row' |
| `week-day` | `aria-hidden` | 'true' |
| `month-label` | `aria-hidden` | 'true' |
| `row-label` | `aria-colindex` | 1 |
| `row-label` | `aria-hidden` | 'true' |
| `row-label` | `role` | 'rowheader' |
| `column-label` | `aria-colindex` | 数值（条件成立时才出现） |
| `column-label` | `role` | 'columnheader' |
| `cell` | `aria-colindex` | 数值（条件成立时才出现） |
| `cell` | `aria-label` | matrixCellLabel(heatmapDatumDetails({ row, column }, … |
| `cell` | `role` | 'gridcell' |
| `tooltip` | `aria-hidden` | 'true' |
| `legend` | `aria-label` | legendLabel |
| `legend` | `role` | 'group' |
| `legend-item` | `aria-hidden` | 'true' |

- 月历形态的每个自然月是一个 `role="rowgroup"`，名称是该月的全称；矩阵形态的行列总数把两条表头计入，首行可能少一格时靠 `aria-colindex` 报对列号。
- 格子的可访问名称由文案拼出：日期形态取 `translations.cellLabel`（日期 + 数值），矩阵形态取 `translations.matrixCellLabel`（行 + 列 + 数值）；发散色阶下写带符号的原始值，不靠颜色区分正负。
- 星期名、月份名与对照条的色块一律 `aria-hidden`。日历形态的每一行另带 `aria-label`，写该行星期的全称；它与月块的名称都跟随 `locale`、不进 `translations`，与坐标轴上的词逐字一致。
- 对照条两端的词是真实文字、不隐藏，说明色阶的方向。
- 月历形态里上下键按周走、可以跨月块，月块并排换行时视觉上像跳向右上方；按块阅读时用左右键逐日移动。

## 样式参考

### 皮肤

`@xihan-ui/styles/heatmap.css` 按 `[data-scope="heatmap"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-heatmap` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 与 `xihan.motion` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-animating` | ''（条件成立时才出现） |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-palette` | props.palette |
| `root` | `data-scale` | 'diverging'（条件成立时才出现） |
| `root` | `data-size` | props.size |
| `root` | `data-tone` | props.tone |
| `root` | `data-variant` | props.variant |
| `row` | `data-week` | 数值 |
| `row` | `data-week-day` | 数值（条件成立时才出现） |
| `week-day` | `data-week-day` | 数值（条件成立时才出现） |
| `cell` | `data-drawing` | ''（条件成立时才出现） |
| `cell` | `data-highlighted` | ''（条件成立时才出现） |
| `cell` | `data-level` | 数值 |
| `cell` | `data-polarity` | place.polarity |
| `tooltip` | `data-inline-anchor` | 'start' \| 'end'（条件成立时才出现） |
| `tooltip` | `data-placement` | 'block-start' \| 'block-end'（条件成立时才出现） |
| `tooltip` | `data-state` | 'hidden' \| 'visible' |
| `tooltip` | `data-xh-chart-part` | 'tooltip' |
| `legend` | `data-xh-chart-part` | 'legend' |
| `legend-label` | `data-bound` | 'low' \| 'high' |
| `legend-item` | `data-level` | 数值 |
| `legend-item` | `data-polarity` | 'negative' \| 'positive'（条件成立时才出现） |
| `empty` | `data-loading` | ''（条件成立时才出现） |
| `empty` | `data-state` | 'loading'（条件成立时才出现） |
| `empty` | `data-xh-chart-part` | 'empty' |
| `empty` | `data-xh-loading-ring` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-heatmap-bg` | `root`<br>`row-label`<br>`week-day` | `background` | `default` | `--xh-bg-surface` | heatmap 的 root、row-label、week-day 部件 background 覆盖槽。 |
| `--xh-heatmap-block-gap` | `grid`<br>`root` | `gap` | `variant=month` | `--xh-_heatmap-gutter` | heatmap 的 grid、root 部件 gap 覆盖槽。 |
| `--xh-heatmap-block-inner-gap` | `month-block` | `gap` | `default` | `--xh-_heatmap-gap` | heatmap 的 month-block 部件 gap 覆盖槽。 |
| `--xh-heatmap-cell-bg` | `cell`<br>`legend-item` | `background` | `default` | `--xh-_heatmap-ink` | heatmap 的 cell、legend-item 部件 background 覆盖槽。 |
| `--xh-heatmap-cell-border` | `cell`<br>`legend-item` | `box-shadow` | `default` | `--xh-border-default` | heatmap 的 cell、legend-item 部件 box-shadow 覆盖槽。 |
| `--xh-heatmap-cell-border-highlighted` | `cell` | `box-shadow` | `highlighted` | `--xh-fg-default` | heatmap 的 cell 部件 box-shadow 覆盖槽。 |
| `--xh-heatmap-cell-radius` | `cell`<br>`legend-item` | `border-radius` | `default` | `--xh-shape-inset` | heatmap 的 cell、legend-item 部件 border-radius 覆盖槽。 |
| `--xh-heatmap-cell-size` | `cell`<br>`legend-item`<br>`month-label`<br>`root`<br>`row`<br>`week-day` | `block-size`<br>`border`<br>`inline-size`<br>`margin-inline-start` | `@media print`<br>`default`<br>`first-child`<br>`level=1`<br>`level=2`<br>`level=3`<br>`size=lg`<br>`size=sm`<br>`variant=month`<br>`week`<br>`week-day` | `--xh-space-2`<br>`--xh-space-2_5`<br>`--xh-space-3` | heatmap 的 cell、legend-item、month-label、root、row、week-day 部件 block-size、border、inline-size、margin-inline-start 覆盖槽。 |
| `--xh-heatmap-column-w` | `cell`<br>`column-label`<br>`root` | `inline-size` | `default`<br>`variant=matrix` | `--xh-_heatmap-row-h` | heatmap 的 cell、column-label、root 部件 inline-size 覆盖槽。 |
| `--xh-heatmap-diverging-center` | `cell`<br>`legend-item`<br>`root` | `background`<br>`background-color` | `@keyframes xh-heatmap-fill`<br>`scale=diverging` | `--xh-chart-diverging-center` | heatmap 的 cell、legend-item、root 部件 background、background-color 覆盖槽。 |
| `--xh-heatmap-diverging-negative` | `cell`<br>`legend-item`<br>`root` | `background` | `is([data-scope='heatmap'][data-part='cell'], [data-scope='heatmap'][data-part='legend-item'])`<br>`polarity=negative`<br>`scale=diverging` | `--xh-chart-diverging-negative` | heatmap 的 cell、legend-item、root 部件 background 覆盖槽。 |
| `--xh-heatmap-diverging-positive` | `cell`<br>`legend-item`<br>`root` | `background` | `is([data-scope='heatmap'][data-part='cell'], [data-scope='heatmap'][data-part='legend-item'])`<br>`polarity=positive`<br>`scale=diverging` | `--xh-chart-diverging-positive` | heatmap 的 cell、legend-item、root 部件 background 覆盖槽。 |
| `--xh-heatmap-empty` | `cell`<br>`legend-item`<br>`root` | `background`<br>`background-color` | `@keyframes xh-heatmap-fill`<br>`default` | `--xh-bg-subtle-opaque` | heatmap 的 cell、legend-item、root 部件 background、background-color 覆盖槽。 |
| `--xh-heatmap-empty-gap` | `empty` | `gap` | `state=loading` | `--xh-space-2` | heatmap 的 empty 部件 gap 覆盖槽。 |
| `--xh-heatmap-fg` | `root` | `color` | `default` | `--xh-fg-muted` | heatmap 的 root 部件 color 覆盖槽。 |
| `--xh-heatmap-font-size` | `root` | `font-size` | `default` | `--xh-_heatmap-font-size` | heatmap 的 root 部件 font-size 覆盖槽。 |
| `--xh-heatmap-gap` | `root` | `gap` | `default` | `--xh-space-2` | heatmap 的 root 部件 gap 覆盖槽。 |
| `--xh-heatmap-grid-gap` | `grid` | `gap` | `default` | `--xh-_heatmap-gap` | heatmap 的 grid 部件 gap 覆盖槽。 |
| `--xh-heatmap-gutter` | `grid`<br>`root`<br>`row-label`<br>`week-day` | `gap`<br>`inline-size`<br>`scroll-padding-inline-start` | `default`<br>`size=sm`<br>`variant=month` | `--xh-space-6`<br>`--xh-space-8` | heatmap 的 grid、root、row-label、week-day 部件 gap、inline-size、scroll-padding-inline-start 覆盖槽。 |
| `--xh-heatmap-ink` | `cell`<br>`legend-item`<br>`root` | `background` | `default`<br>`is([data-theme='dark'] *, [data-theme='dark'])`<br>`palette=amber`<br>`palette=blue`<br>`palette=cyan`<br>`palette=gray`<br>`palette=green`<br>`palette=indigo`<br>`palette=lime`<br>`palette=orange`<br>`palette=pink`<br>`palette=purple`<br>`palette=red`<br>`palette=teal`<br>`palette=yellow`<br>`theme=dark`<br>`tone` | `--xh-_tone`<br>`--xh-bg-brand`<br>`--xh-color-amber-600`<br>`--xh-color-blue-600`<br>`--xh-color-cyan-600`<br>`--xh-color-green-600`<br>`--xh-color-indigo-600`<br>`--xh-color-lime-600`<br>`--xh-color-neutral-450`<br>`--xh-color-neutral-600`<br>`--xh-color-orange-600`<br>`--xh-color-pink-600`<br>`--xh-color-purple-600`<br>`--xh-color-red-600`<br>`--xh-color-teal-600`<br>`--xh-color-yellow-600` | heatmap 的 cell、legend-item、root 部件 background 覆盖槽。 |
| `--xh-heatmap-label-fg` | `column-label`<br>`legend`<br>`month-label`<br>`root`<br>`row-label`<br>`week-day` | `color` | `default`<br>`variant=month`<br>`week-day=0`<br>`week-day=2`<br>`week-day=4`<br>`week-day=6` | `--xh-fg-subtle` | heatmap 的 column-label、legend、month-label、root、row-label、week-day 部件 color 覆盖槽。 |
| `--xh-heatmap-legend-gap` | `legend` | `gap` | `default` | `--xh-_heatmap-gap` | heatmap 的 legend 部件 gap 覆盖槽。 |
| `--xh-heatmap-py` | `root` | `padding-block` | `default` | `--xh-_heatmap-gap` | heatmap 的 root 部件 padding-block 覆盖槽。 |
| `--xh-heatmap-row-gap` | `row` | `gap` | `default` | `--xh-_heatmap-gap` | heatmap 的 row 部件 gap 覆盖槽。 |
| `--xh-heatmap-row-h` | `cell`<br>`column-label`<br>`root` | `block-size`<br>`inline-size` | `default`<br>`size=lg`<br>`size=sm`<br>`variant=matrix` | `--xh-space-4`<br>`--xh-space-5`<br>`--xh-space-6` | heatmap 的 cell、column-label、root 部件 block-size、inline-size 覆盖槽。 |
| `--xh-heatmap-sticky-layer` | `row-label`<br>`week-day` | `z-index` | `default` | `1` | heatmap 的 row-label、week-day 部件 z-index 覆盖槽。 |
| `--xh-heatmap-title-fg` | `month-label`<br>`root` | `color` | `variant=month` | `--xh-fg-default` | heatmap 的 month-label、root 部件 color 覆盖槽。 |
| `--xh-heatmap-tooltip-bg` | `tooltip` | `background-color` | `default` | `--xh-material-frosted-bg` | heatmap 的 tooltip 部件 background-color 覆盖槽。 |
| `--xh-heatmap-tooltip-border` | `tooltip` | `border-color` | `default` | `--xh-material-frosted-border` | heatmap 的 tooltip 部件 border-color 覆盖槽。 |
| `--xh-heatmap-tooltip-fg` | `tooltip` | `color` | `default` | `--xh-material-frosted-fg` | heatmap 的 tooltip 部件 color 覆盖槽。 |
| `--xh-heatmap-tooltip-font-size` | `tooltip` | `font-size` | `default` | `--xh-text-body-size` | heatmap 的 tooltip 部件 font-size 覆盖槽。 |
| `--xh-heatmap-tooltip-layer` | `tooltip` | `z-index` | `default` | `2` | heatmap 的 tooltip 部件 z-index 覆盖槽。 |
| `--xh-heatmap-tooltip-max-w` | `tooltip` | `max-inline-size` | `default` | `--xh-overlay-max-w` | heatmap 的 tooltip 部件 max-inline-size 覆盖槽。 |
| `--xh-heatmap-tooltip-px` | `tooltip` | `padding-inline` | `default` | `--xh-surface-pad-sm` | heatmap 的 tooltip 部件 padding-inline 覆盖槽。 |
| `--xh-heatmap-tooltip-py` | `tooltip` | `padding-block` | `default` | `--xh-surface-pad-sm` | heatmap 的 tooltip 部件 padding-block 覆盖槽。 |
| `--xh-heatmap-tooltip-radius` | `tooltip` | `border-radius` | `default` | `--xh-shape-overlay` | heatmap 的 tooltip 部件 border-radius 覆盖槽。 |
| `--xh-heatmap-tooltip-shadow` | `tooltip` | `box-shadow` | `default` | `--xh-material-frosted-shadow` | heatmap 的 tooltip 部件 box-shadow 覆盖槽。 |
| `--xh-heatmap-week-day-skip` | `root`<br>`week-day` | `color` | `week-day=0`<br>`week-day=2`<br>`week-day=4`<br>`week-day=6` | `transparent` | heatmap 的 root、week-day 部件 color 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态 · 出现（见[动效规范](../design/motion#角色)）。

关键帧 `xh-heatmap-fill` 随皮肤自带，不引用别处文件里的名字；`background-color` · `border-color` · `box-shadow` · `opacity` · `visibility` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。

- 网格沿 inline 方向排列，rtl 下视觉次序整体翻转，左右方向键跟随翻转，上下键不受影响；祖先链上任意一处 `dir` 或 CSS `direction` 都有效。详情条的落点同样按逻辑方向计算。
