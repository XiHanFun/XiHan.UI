来源：https://ui.docs.xihanfun.com/guide/charts

# 图表共用约定

所有图表组件共用同一套颜色、纹理、交互、提示框、加载、过渡与无障碍规则。本页把这些规则写在一处，各组件页只写自己的差异。

除非另行说明，下文说的「图表」指根为 `<figure>` 的那几种：直角坐标图、饼图、雷达图、漏斗图、桑基图、关系图与层级图。热力图与迷你图的例外，在相应各节末尾注明。

## 概念

### 图表在库里怎样组成

图表与其它组件一样分成 [headless](/concepts/headless) 与适配器两层，几何计算再交给一个独立的引擎包：

- **headless 图表模型**：读作者给的数据与选项，算出坐标系、标记、图例、键盘焦点与过渡计划；从绘图区的计算样式读取组件槽（柱厚、线宽、字号、动效时长）再算几何。
- **`@xihan-ui/viz` 引擎**：比例尺、刻度、数值格式、形状路径、布局、降采样与可及性模型，全部是纯函数，不碰 DOM，没有第三方依赖。
- **适配器**：把模型交给 Vue、React 或 Web Components 渲染成 SVG（数据量大时数据层改画在画布上）。

同一份模型有三个出口：看得见的画面、读屏读到的摘要与数据表、只给眼睛看的提示框。

> 图：作者给数据，headless 借 viz 的纯函数算出图表模型，再分成绘图区、摘要与数据表、提示框三个出口

### 选哪种图

| 组件 | 看什么 |
| --- | --- |
| [直角坐标图](../components/cartesian-chart) | 类目比较、趋势、构成、分布、相关与行情：柱、折线、散点、K 线与箱线都是它的配置 |
| [饼图](../components/pie-chart) | 少量类目在整体中的占比 |
| [雷达图](../components/radar-chart) | 少数几个实体在多个指标上的画像 |
| [漏斗图](../components/funnel-chart) | 流程各阶段的保留量与逐级转化率 |
| [桑基图](../components/sankey-chart) | 流量从哪里来、到哪里去、在哪里流失 |
| [关系图](../components/graph-chart) | 实体之间的连接、聚类与层级结构 |
| [层级图](../components/hierarchy-chart) | 层级数据中各部分的占比，逐层下钻 |
| [热力图](../components/heatmap) | 网格上的强度分布：日历、月历或行列矩阵 |
| [迷你图](../components/sparkline) | 随文排版的一段趋势形状 |

几条选择建议：

- 能用直角坐标图表达的，优先用它。长度与位置比角度和面积更容易读准：饼图的类目多于 6 个时，改用横向条形图。
- 两个量纲（如金额与转化率）画两张联动的图，不在一张图里放第二根 y 轴。
- 雷达图只适合少数几个实体；实体多了多边形互相遮挡，改用分面的条形图。

### 取舍

| 选择 | 选 A 的代价 | 选 B 的代价 | 建议 |
| --- | --- | --- | --- |
| SVG 与画布（`renderer`） | SVG：标记多时节点多，布局与过渡变慢 | 画布：不播几何过渡，样式要在绘制时读取 | 用缺省的 `auto`：标记少时用 SVG，超过阈值自动改用画布 |
| 对象数组与列式数据 | 对象数组：几十万行时光是建对象就要花掉一帧以上 | 列式数据：只支持部分写法，数据要按列组织 | 几千行以内用对象数组；更多或要持续追加时用列式数据 |
| 内建提示框与[文字提示](../components/tooltip) | 内建提示框：不进浮层引擎，不避让视口 | 文字提示：要自己挂在标记上 | 默认用内建提示框；需要避让视口时再换 |

## 快速开始

一个柱系列：`x` 取类目字段，`y` 取数值字段。Vue 与 React 不写默认内容时铺开缺省结构；Web Components 由作者写外壳，数据与系列只走 property：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { XhCartesianChartRoot } from "@xihan-ui/vue";

const sales = [
  { month: "一月", amount: 1204 },
  { month: "二月", amount: 986 },
  { month: "三月", amount: 1530 },
];
</script>

<template>
  <XhCartesianChartRoot
    :data="sales"
    :series="[{ mark: 'bar', x: 'month', y: 'amount', name: '销售额' }]"
  >
    <template #caption>
      月度销售额
    </template>
  </XhCartesianChartRoot>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { XhCartesianChartRoot } from "@xihan-ui/react";

const sales = [
  { month: "一月", amount: 1204 },
  { month: "二月", amount: 986 },
  { month: "三月", amount: 1530 },
];

export default function SalesChart(): ReactNode {
  return (
    <XhCartesianChartRoot
      data={sales}
      series={[{ mark: "bar", x: "month", y: "amount", name: "销售额" }]}
      caption="月度销售额"
    />
  );
}
```

```html [Web Components]
<xh-cartesian-chart id="sales" style="display: block">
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

<script type="module">
  const chart = document.getElementById("sales");
  chart.data = [
    { month: "一月", amount: 1204 },
    { month: "二月", amount: 986 },
    { month: "三月", amount: 1530 },
  ];
  chart.series = [{ mark: "bar", x: "month", y: "amount", name: "销售额" }];
</script>
```

:::

悬停或用方向键逐个查看数据：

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

## 数据与报错

- 数据由作者给出，组件只读不写。
- 直角坐标图与迷你图里，缺失值（`null`、`undefined`、`NaN`）是缺失，不按 0 画：折线在缺失处断开，柱不画。
- 输入不合法时向[诊断通道](./diagnostics)报一条 `chart.*` 码。立即报错的输入在根上写 `data-state="error"`：对数轴定义域不全为正、分类系列多于 8 个、同一张图混用分类色与语气色、占比类图表（饼图、漏斗图、层级图）出现负值、桑基数据成环、层级数据多根或成环等。只是提醒的（如关系图节点多到交互会变慢、雷达图多于 3 个实体）照常画出。各条码与触发条件写在组件页的「特性」里。

## 颜色

图表颜色只经 `--xh-chart-*` 数据色取，每类颜色只有一种用途，色值与门槛见[数据色板](../design/colors#数据色板)。

- 分类色：系列（饼图是扇区，雷达图是实体，关系图与桑基图是节点分组）按声明次序依次取分类色 1–8。隐藏、筛选、排序都不重新分配，同一个类目在不同图里保持同色；直角坐标图的 `slot` 可以把系列固定在某一色槽。
- 没有第 9 色：分类系列多于 8 个时报 `chart.too-many-series`，先合并成「其他」或拆成几张图。散点、气泡、雷达这类任意两个标记都可能挨着的形态，只有前 3 个色槽保证两两分得开。
- 语气色：颜色本身带好坏含义（收入与支出、达标与超标）时改写 `tone`，改用语气色，并在旁边用文字说明好坏。同一张图不混用分类色与语气色。
- 按值着色：直角坐标图按值着色的散点、层级图的 `colorBy="value"` 与漏斗图的阶段取单色相的色阶，`palette` 把色阶换到基础色板里同名的色相上（`red`、`orange`、`amber`、`yellow`、`lime`、`green`、`teal`、`cyan`、`blue`、`indigo`、`purple`、`pink` 与 `gray`）。热力图的 `palette` 用同一组色相名。
- 涨跌：K 线、瀑布、柱的 `trend` 与迷你图的盈亏形态取 `--xh-chart-rise` / `--xh-chart-fall`，缺省绿涨红跌；在主题里对调两支令牌即换成红涨绿跌，写法见[涨跌与图表家具](../design/colors#涨跌与图表家具)。
- 配色方案：在任意祖先上写 `data-xh-chart-palette`（`categorical` / `monochrome` / `brand` / `muted`），把分类色槽与色块内文字整套换掉，写在 `<html>` 上全站生效，见[配色方案](../design/colors#配色方案)。
- 不提供任意颜色的 prop：要换某个系列的颜色，覆盖系列部件上的组件槽 `--xh-<组件>-series-color`。
- 图表里的文字不用系列色：数值、标签与图例文字取文字令牌，身份由旁边的色标承担。

## 纹理与强制色

- 颜色不可用或不可靠时改用纹理区分系列：强制色与打印下总是开启，作者在任意祖先上写 `data-xh-chart-patterns` 也会开启。柱、面积与扇区改用本系列的斜线纹理填充并描出轮廓，折线换成各自的线型（实线、长虚线、点线、点划线……），图例与提示框的色标画成同一副纹理与线型。
- 8 种纹理与色槽一一对应：45° 与 135° 两个方向各有稀、中、密三档，另有斜向与正向两种交叉。纹理定义在绘图区的 `<defs>` 里，id 由绘图区的 id 派生，服务端渲染与客户端一致。
- 常规模式下不用纹理与线型：图里的虚线表达的是预测或阈值。
- 用纹理与线型的是直角坐标图、饼图与雷达图；关系图、桑基图、漏斗图与层级图把名字写在图上，强制色下节点（阶段）画成系统底色的面加系统前景色的描边。
- 强制色下色标与纹理线取系统前景色，焦点环取系统高亮色，图例里隐藏的项仍是空心色标加删除线。
- 打印时提示框与焦点环不印，数据色按原色印出，纹理开启。

## 交互

- 悬停或键盘聚焦一个数据时，其余系列淡出到 `--xh-chart-dim-alpha`（缺省 0.3）；被指着的标记不位移、不放大，几何不变，只换状态。悬停图例项时同样只留那个系列。
- 命中区至少 `--xh-chart-hit-min`（24px）见方，触控与触笔下至少 `--xh-control-hit-coarse`（44px）；比命中区细的节点与流带朝外放宽到这个尺寸。密集的标记取离指针最近的那个，不要求指针落在标记正中。
- 图例一项一个系列，点击切换显隐（`hiddenSeries` / `defaultHiddenSeries` / `onHiddenSeriesChange`）；隐藏的项是空心色标、次级字色加删除线。
- 联动：多张图接到同一份受控的 `activeKey` 上时，在同一个键上一起指示。从外部写入的键不触发 `onDatumActive`，只有本图上的指针与键盘才触发，联动不会来回回调。两个量纲（如金额与转化率）画两张联动的图，不在一张图里放第二根 y 轴。
- `onDatumActive` 按数据去重，同一个数据不重复通知；`onDatumPress` 只报告被点击或按下的数据，图表不内建选中态。

## 提示框

- 提示框放在根内部，按锚点所在的半边翻到另一侧，不越出绘图区。它不进入浮层引擎，不参与浮层的层级与关闭协议；需要会避让视口的浮层时，在标记上挂[文字提示](../components/tooltip)。
- 面与菜单、文字提示同一副[浮层面](../design/shadow#frosted-浮层面)、正文排版，不反白：色标按图表所在的承载面校准，换成彩色实底会让色标失真。
- 键盘聚焦与指针悬停显示同样的内容。跟着指针移动时不做位置过渡；出现时淡入，隐去时淡出，淡出途中留着上一回的内容与落点。
- Escape 收起提示框但不拦截按键，外层浮层的关闭仍由其自身处理。
- 提示框 `aria-hidden`：它显示的内容与数据的可访问名称是同一份，读两遍反而干扰。任何数值都不能只靠提示框读到，要能从标签、摘要或数据表读到。
- 热力图的详情条同样画在根里、不进浮层引擎、对读屏隐藏，落点规则见[热力图](../components/heatmap)；它的内容由作者编写，因此不能写进可访问名称里没有的信息。

## 加载与空态

- `loading` 表示正在重新取数：保留上一帧，视口整体淡到 `--xh-chart-loading-alpha`（缺省 0.6），根上写 `aria-busy`；不闪骨架，也不跳布局。
- 首次取数、手里还没有数据时，空态写 `translations.loadingText`（缺省 Loading…）并转一个加载环；取完仍没有数据才写 `translations.emptyText`。相位与[占位态](../design/patterns#占位态)一致。
- `loading` 结束后到来的新数据按更新处理，不再重播入场。
- 热力图的网格与月份行同样淡到 `--xh-chart-loading-alpha`，对照条照常，空态叠在网格上居中；迷你图没有空态文字，没有一个有值的点时根上写 `data-state="empty"`、什么都不画。

## 入场与过渡

- 首次出现时播放入场：柱沿数值轴从基线长出，折线从头描到尾，扇区顺着扫开，节点从圆心长出，其余淡入；数据点、标签与引导线等描线的笔尖或扫开的边缘到了才出现。多个系列按图例次序错开，至多 5 步，同一系列内不错开。各图的入场手势写在组件页。
- 数据晚于挂载到达（异步取数，或 Web Components 连上之后才赋数据）时同样播这段入场；空态里已画出的坐标轴与网格从原处移到新位置，不重新淡入。
- 之后的数据变化与图例切换从当前画面插值到新画面：留下的标记从原位走到新位，新增的从基线出现，删掉的收回并淡出后才移除；标签与合计上的数从旧值滚到新值。
- 数据层的标记多于 1000 个时不做几何插值，只淡入淡出。视口尺寸变化与字体加载完成后的重排不播过渡。
- `animated={false}`（Web Components 写 `animated="false"`）关闭过渡，数据一变直接画终态。系统开了减弱动效或容器写了 `data-motion="reduce"` 时几何直接到位，只保留淡入淡出。
- 过渡只改画面：数据的名称、摘要、数据表与焦点次序在数据变化的那一刻就按新数据更新；收场中的标记 `aria-hidden`、不可聚焦，也不响应指针。

过渡的快慢由[动效令牌](./motion)决定，组件从绘图区的计算样式读取。在图或它的容器上改写它们只影响这张图，例如 `style="--xh-motion-duration-reveal: 1s"`。

| 场景 | 时长 | 曲线 |
| --- | --- | --- |
| 入场 | `--xh-motion-duration-reveal`（缺省 960ms） | `--xh-motion-ease-enter`；折线描出取 `--xh-motion-ease-continuous` |
| 数据更新、图例切换、删除 | `--xh-motion-duration-morph`（缺省 400ms） | `--xh-motion-ease-continuous` |
| 点与标签淡入 | `--xh-motion-duration-enter` | `--xh-motion-ease-enter` |
| 缩放一步到位的换窗 | `--xh-motion-duration-move` | `--xh-motion-ease-continuous` |

## 尺寸与几何

- 宽度随容器，高度取组件槽 `--xh-<组件>-h`（缺省 `--xh-chart-height`，20rem）；视口的高度包含坐标轴与标签带，卡片里不出现嵌套的纵向滚动。视口尺寸变化时重新布局。
- 服务端与首帧只输出空的绘图区，挂载测量之后才生成标记；图例、摘要与数据表服务端即输出，首屏不跳动。
- 柱的厚度上限、线宽、点的直径、刻度标签字号这些几何量的真源是组件槽：组件从根的计算样式读取它们再计算几何，改写组件槽就能改变几何，不需要布局属性；密度档切换时重新读取。
- 相邻的填充（堆叠段、扇区、树图格）之间留 `--xh-chart-gap`（2px）的表面缝，靠缝区分，不画描边。
- 根不画外边、不填底，透出宿主面；需要框时放进[卡片](../components/card)。放进淡底容器时由宿主改写 `--xh-chart-surface`，表面缝与点外的描边环才与底色一致。

## 无障碍

- 根是 `<figure>`，可访问名称来自 `caption`（`<figcaption>`）；不放标题时在根上写 `aria-label` 或 `aria-labelledby`。绘图区念同一个名字：有 caption 时引用它，没有时沿用根上的那一条。两者都没有时开发期报 `chart.missing-name`。
- 绘图区是 `role="graphics-document"`（层级图是 `tree`），`aria-roledescription` 取 `translations.chartRoleDescription`，`aria-describedby` 指向组件生成的摘要。成组的系列是 `role="graphics-object"`，名称是系列名；可聚焦的数据标记是 `role="graphics-symbol"`，名称取 `translations.datumLabel`，缺省取当前语言包。
- 坐标轴、网格、标签、引导线、注释与焦点环一律 `aria-hidden`：它们的信息由每个数据的名称、摘要与数据表承担。
- 绘图区只占一个 Tab 位，进入后焦点落在一个真实的元素上，方向键在数据之间移动（各图的键盘表见组件页）。焦点环是独立的 `focus-ring` 部件，画在标记之外，不依赖 SVG 元素的 outline，只在键盘聚焦时出现。
- 图例是 `role="toolbar"`，名称取 `translations.legendLabel`；每一项是 `<button aria-pressed>`，按下表示可见。图例整体只占一个 Tab 位，左右键跟随视觉次序在项之间移动。
- 组件在根的末尾生成一段摘要与一张数据表，二者视觉隐藏、对读屏可见，服务端即输出；三个适配器都一样，作者不需要放置。摘要的模板是 `translations.summary`。
- 需要可见的表格视图时，把 `api.table` 交给[表格](../components/table)组件：Vue 与 React 从根的作用域插槽 / 函数式 children 取 `table`，Web Components 读元素的 `table`。列名、数值格式与图同一份，不要在图下方另写一份数据。
- 颜色不是区分系列的唯一线索：图例、提示框与数据的名称都写出系列名，强制色与打印下还有纹理与线型。
- 热力图不走 `<figure>` 与隐藏的数据表：网格本身就是一张 `role="grid"` 的只读二维表，每格的可访问名称自带完整身份与数值。迷你图是 `<svg role="img">`，不可聚焦，名称由作者写在根上的 `aria-label` 给出。

## 本地化与数值格式

- `locale` 决定数字与日期的格式；未提供时按全局配置，再按宿主语言。内建文案的语言不跟它走，由 `translations` 与全局语言包决定。
- `translations` 逐条覆盖内建文案（摘要模板、可及名模板、空态与加载文字、图例名称等），没给的条目取当前语言包，见[国际化](./i18n)。
- `format` 指定数值格式（`NumberFormatSpec` 或函数）：提示框、标签、可及名与数据表共用这一份。直角坐标图的格式写在坐标轴上，其余图表写在根上。饼图的占比与漏斗图的转化率固定写成一位小数的百分数。

## RTL

- 绘图区不随文字方向镜像：坐标系、顺时针与流向是数据约定，rtl 页面上时间同样从左向右，绘图区里方向键的含义也不翻转。各图的具体约定写在组件页。
- 图例、标题、下钻路径与提示框的内容随文字方向排列，图例的左右键跟随视觉次序翻转。
- 热力图例外：网格沿 inline 方向排列，rtl 下视觉次序整体翻转，左右方向键跟着翻转。

## 三端写法

- Vue 与 React 不写默认内容时铺开缺省结构：标题、图例、视口与绘图区、空态、提示框，各图另有自己的部件（如饼图的环形中心、层级图的下钻路径）。提示框内容可由作用域插槽 / 函数式 children 替换。
- Web Components 侧作者写外壳：root、caption、legend、viewport 与其中空的 `<svg>` plot，可选 empty 与 tooltip；网格、标记、图例项与提示框的缺省内容由元素生成进去，按标记的 key 复用节点。
- Web Components 侧的数据、系列与数值格式这类对象只走 JS property；字符串、数字与布尔的选项另有同名属性（如 `active-key`、`animated="false"`），各组件页列出。
- 宿主元素缺省是行内元素，放进 flex / grid 时要给它一个宽度，否则图按标题与图例的宽度收窄。

## 缩放与刷选

直角坐标图与关系图的 `zoom` 打开缩放。两者共用同一组手势：按住 Ctrl（⌘）滚动滚轮以指针为中心缩放，不按时滚轮照常滚动页面；放大后拖动平移，内容跟着指针走。拖动、捏合与触控板的连续滑动跟手；键盘缩放这类一步到位的换窗从当前帧补间到新窗口（直角坐标图的滚轮一格与点缩放条同样补间）。关系图只缩放节点的位置，节点与名字的大小不变，视图写法见[关系图](../components/graph-chart)。

直角坐标图另有这些：

- `zoom` 取 `x`（只缩放自变量轴）、`y`（只缩放数值轴）或 `xy`。窗口 `window` / `defaultWindow` 写两根轴各露出的一段，用定义域里的值：`x` 在类目轴上是首尾两个类目（含两端，如 `['三月', '六月']`），在连续轴上是两端的值（时间轴写 `Date`），`y` 是数值轴的 `[下, 上]`，不写或写 `null` 的轴是整条。多张图接到同一份受控窗口上即联动缩放。
- 窗口两端的类目不在数据里时取轴的那一端，数据往后推时窗口照样有效，连续轴越出整条轴的部分夹回来。类目轴按窗口露出连续的一段类目，柱照样按露出的类目排满；连续轴与数值轴换成窗口对着的定义域，两端不再取整，刻度重新取，系列与注释按绘图区裁剪。
- 触屏双指捏合缩放、单指拖动平移，只在能缩放的方向上拦截，另一个方向照常滚动页面。键盘缩放以聚焦的数据为中心；方向键把焦点移出窗口时，窗口平移到以它为中心。窗口最窄到只露出一个类目，连续轴放大到 100 倍为止。
- 自变量轴能缩放、图是竖向时，绘图区下方有一条缩放条（`zoom-slider`）：轨道对着整条轴，里面一条弱化色的缩略线画出第一个系列在整条轴上的走势，窗口是选中范围的淡底，两端各一个手柄。拖窗口平移，拖手柄改一端，按轨道空处把窗口移过去。横向条形图不出缩放条。Web Components 侧作者在外壳里放一个空的 `zoom-slider`，其余由元素生成。
- 缩放条是 `role="group"`，名称取 `translations.zoomLabel`；手柄是 `role="slider"`，值是窗口那一端在整条轴上的百分比，`aria-valuetext` 读出那一端对着的类目或值。缩放后摘要与数据表仍写全部数据，窗口只改画面。
- `brush` 打开刷选，方向写法同 `zoom`。开启后在绘图区里拖动即刷选，指针是十字，放大后的平移改用缩放条或键盘。拖着时框已经画出（类目轴取整到首尾类目的整条带），松手才派发一次 `onBrushSelectionChange`，载荷是范围 `selection` 与框里的数据 `data`：锚点（柱顶、点、线上的点、K 线的收盘、箱线的中位数）落在框里即算，按图例次序、再按自变量排。
- 刷选框垫在数据之下，是选中语义的淡底加一圈聚焦色的细边；框外的柱、点、K 线与箱线淡出，折线与面积是整条路径，不分框里框外。点一下（没拖开）或按 Escape 清掉刷选。刷选框 `aria-hidden`，框里有什么由作者按需播报。

## 大数据与实时数据

这一节只适用于直角坐标图。

- 几千行以内用对象数组；更多、或要一直追加时用列式数据：对象数组每一行都是一个对象，几十万行时光是建它们就要花掉一帧以上。
- `createColumnStore({ fields, columns })` 建列式数据仓（三个适配器都转发这个函数），每个字段一列 `Float64Array`，缺失写 `NaN`，日期写时间戳，系列照常用字段名取列。列式数据总是画在画布上：折线与面积按像素列降采样（每列保留首、末、最小、最大四点，尖峰不丢），K 线与柱窄到不足 3px 时按 2 的幂根一组合并（组按序号对齐，平移时不抖），散点按 2px 的格子稀疏；百万点的折线缩放平移照样跟手。提示框、可及名、键盘与数据表用原始数据。
- 列式数据支持折线（`linear` 与三种阶梯、`area`、区间带、`connectNulls`、`symbols: 'auto'`）、散点（`size`、`color`、`symbol`）、K 线、单值柱（`trend`），x 轴取 time、utc 或 linear，注释取 `line`、`band` 与 `point`。其余写法报 `chart.columns-option`，共用的自变量列乱序报 `chart.columns-unsorted`，整张图不画。缩放最窄到窗口里只剩两个点。
- 数据仓可以一直追加：`append` 追加行，`setLast` 改写末行（还在走的那根 K 线），`shift` 从头部挤掉，`clear` 清空，`capacity` 设最多留多少行（滑动窗口）。图表订阅数据仓，同一帧里的多次推送合成一次刷新；指针停在绘图区里时，准线与提示框跟着指针下面换了的那个数据走。流式数据不要每来一笔就换一整个对象数组。
- `follow`（缺省 true）让放大后的窗口跟着最新的数据走：窗口右端贴着数据末端时，新数据到来窗口随之右移、宽度不变；用户把窗口右端拖离末端即变为 false，回到末端变回 true；对象数组换数据时同样跟随。Vue 用 `v-model:follow`，Web Components 写 `follow` 属性、监听 `follow-change`。
- `renderer` 决定数据层画在哪：`svg` 每根柱、每个点一个节点，`canvas` 画在一块画布上，缺省 `auto` 在逐个成节点的标记超过 3000 个时改用画布。画布模式下坐标轴、网格、参考带与十字准线在画布下面的垫层里，注释、标签、激活的点与焦点环仍在最上面的 SVG 绘图区。画布的颜色、线宽、纹理与淡出读绘图区里同部件的计算样式，主题、暗色、强制色、打印与作者对系列色的覆盖照样生效。画布上不播几何过渡，数据更新直接画终态，整块画布随有无数据淡入淡出。
- 画布与列式数据下读屏听到的与 SVG 模式相同：焦点落在锚点数据的 SVG 焦点代理上，名称、方向键与提示框一致。列式数据的数据表在不超过 500 行时逐行写出，超过时按自变量区间聚合成不超过 100 行，每行写区间与每个系列在区间里的范围，表题按 `translations.aggregatedCaption` 注明聚合方式。

## 图表引擎

图表的几何计算都在 `@xihan-ui/viz` 里。它是适配器的依赖，装适配器时一并安装；要在自己的代码里直接 import，需要把它列进项目依赖，版本与适配器同号。

自己画一张库里没有的图、在服务端预先计算刻度、或者给表格格式化与图表一致的数值时，可以直接调用它：

```ts
import { createNumberFormat, roundToTotal, scaleBand, scaleLinear } from "@xihan-ui/viz";

const x = scaleBand({ domain: ["一月", "二月", "三月"], range: [0, 300], paddingInner: 0.2 });
const y = scaleLinear({ domain: [0, 87], range: [200, 0] }).nice();

y.domain; // [0, 90]：两端取整到刻度上
y.ticks(5); // [0, 20, 40, 60, 80]
x.map("二月"); // 二月那根柱的起点（像素）
x.bandwidth; // 柱宽（像素）

createNumberFormat("zh-CN", { notation: "compact" })(123456789); // '1.2亿'
roundToTotal([33.333, 33.333, 33.334], 100, 0); // [33, 33, 34]：取整后的和仍是 100
```

比例尺是对象而不是函数：`map` 把值换成像素，`invert` 把像素换回值。参数不合法时抛 `VizError`，用 `isVizError(error)` 判断，`error.code` 是稳定的错误码，例如对数比例尺的定义域含 0 时是 `XH_VIZ_LOG_DOMAIN`。

包入口与子路径：

| 入口 | 内容 |
| --- | --- |
| `@xihan-ui/viz` | 比例尺（线性、幂、对数、对称对数、时间、类目、分档、顺序与发散色阶）、刻度、数值与时间格式、形状路径、坐标轴布局、统计（箱线五数、核密度、回归、移动平均、瀑布）、降采样、拾取、文字测量与折行、过渡计划、可及性模型（摘要、数据表、键盘遍历）、色板校验 |
| `@xihan-ui/viz/columns` | 列式数据仓与流式追加、按像素降采样、K 线与柱的合并、散点稀疏、像素网格拾取 |
| `@xihan-ui/viz/canvas` | 画布绘制的原语：类型化数组上的路径、与 CSS 一致的颜色解析和色阶查找表 |
| `@xihan-ui/viz/graph` | 力导、环形与分层有向图布局，直角连线路由，拓扑序与找环 |
| `@xihan-ui/viz/hierarchy` | 层级节点、按父 id 组树、矩形树图、分区（冰柱与旭日）、圆堆积、树与树状图 |
| `@xihan-ui/viz/sankey` | 桑基布局 |

关系、层级与桑基布局走子路径，不从包入口导出：只画直角坐标图的应用不需要为它们付出体积。

## 大型项目建议

- **配色在主题里统一。** 全站的配色方案写在 `<html>` 的 `data-xh-chart-palette` 上；涨跌方向在主题里对调 `--xh-chart-rise` / `--xh-chart-fall`。不要在各个页面里逐图改色。
- **数值格式集中定义。** 金额、百分比、紧凑记数各定义一份 `NumberFormatSpec`，图表的 `format` 与表格列共用，摘要、提示框与数据表读到的数字就一致。
- **同一类目保持同色。** 色槽按声明次序分配，隐藏、筛选、排序都不重新分配。多张图展示同一组类目时，系列按同样的次序声明；需要固定时用直角坐标图的 `slot`。
- **看板联动用受控的 `activeKey`。** 几张图接到同一份 `activeKey` 上一起指示；缩放联动接同一份受控窗口。
- **大数据走列式数据仓。** 实时行情、监控曲线用 `createColumnStore` 持续追加，配合 `capacity` 做滑动窗口，不要每来一笔就换一整个对象数组。
- **服务端渲染。** 服务端与首帧只输出空的绘图区，图例、摘要与数据表服务端即输出；给图表容器留好高度（组件槽 `--xh-<组件>-h`），首屏不跳动。
- **CI 里订阅诊断。** `chart.*` 码报出的问题（类目过多、字段不存在、混用色类）都在[诊断通道](./diagnostics)里，测试中订阅即可拦下。

## 扩展与二次开发

- **换某个系列的颜色**：图表不提供任意颜色的 prop。覆盖系列部件上的组件槽 `--xh-<组件>-series-color`，例如直角坐标图是 `--xh-cartesian-chart-series-color`。
- **改几何**：柱的厚度上限、线宽、点的直径、刻度标签字号都是组件槽，改写组件槽就能改变几何，不需要布局属性。
- **自定义提示框内容**：Vue 与 React 用作用域插槽 / 函数式 children 替换提示框内容；Web Components 在外壳里写 `tooltip` 部件。内容应与数据的可访问名称一致，不写名称里没有的信息。
- **可见的数据表**：把 `api.table` 交给[表格](../components/table)组件，列名与数值格式与图同一份。
- **画库里没有的图**：用 `@xihan-ui/viz` 的比例尺、刻度与形状算出几何，自己渲染 SVG；可及性模型（`buildSummaryModel`、`buildTableModel`、`buildTraversal`）可以帮你生成摘要、数据表与键盘遍历次序。

## 常见问题

**图在 flex 或 grid 容器里很窄？**

Web Components 的宿主元素缺省是行内元素，放进 flex / grid 时给它一个宽度（例如 `display: block` 或 `inline-size: 100%`）。

**整张图不画，根上是 `data-state="error"`？**

输入不合法。订阅[诊断通道](./diagnostics)查看 `chart.*` 码，常见的有分类系列多于 8 个、对数轴定义域含 0、占比类图表出现负值。

**加了第 9 个系列，颜色不够？**

分类色只有 8 个色槽。先把小类合并成「其他」，或者拆成几张图。

**数据更新时没有过渡？**

数据层标记多于 1000 个、画布模式、`animated={false}`、系统开启减弱动效时，都不做几何插值。

**怎样让读屏用户也能读到数值？**

组件已经在根的末尾生成视觉隐藏的摘要与数据表，不需要额外处理。任何数值都不能只靠提示框传达。

## 延伸阅读

- [数据色板](../design/colors#数据色板)：分类、顺序、发散与涨跌色的取值与门槛
- [动效](../design/motion)：入场与更新的时长角色
- [组件家族与模式](../design/patterns)：占位态等跨组件的模式
- [诊断通道](./diagnostics)：`chart.*` 码的订阅方式
- [国际化](./i18n)：`locale` 与 `translations`
- [W3C：WAI-ARIA Graphics Module](https://www.w3.org/TR/graphics-aria-1.0/)：`graphics-document`、`graphics-object`、`graphics-symbol` 角色
- [W3C WAI：复杂图像](https://www.w3.org/WAI/tutorials/images/complex/)：图表的文字替代
- [MDN：SVG](https://developer.mozilla.org/zh-CN/docs/Web/SVG)
- [MDN：Canvas API](https://developer.mozilla.org/zh-CN/docs/Web/API/Canvas_API)
