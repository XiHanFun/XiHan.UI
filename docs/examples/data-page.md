# 数据页

一张订单列表：搜索、状态、时间粒度三道筛选收窄同一份数据，表格排序与勾选各管各的，筛没了换空状态，表体为空又在取数时换加载态。

<XhDemo src="examples/03-data-page" />

## 这个场景解决什么问题

列表页是中后台出现最多的一类页面：上面一行筛选，中间一张表，下面一组分页。它要处理的是几份状态之间的关系：

- 筛选条件、排序链、勾选、页码各是一份状态，谁变了要牵动谁？
- 表体有三种样子：有行、没行、正在取数，各由谁来画？
- 状态列一眼要能看出好坏，颜色从哪里来？

这一页把这几件事都摊开写在页面里：数据在内存里筛、排、切页，表格只负责把行画出来并报出排序与勾选。换成服务端取数时，表格还有另外两种接法，见下文「可替换的部分」。

- **适合**：订单、用户、日志这类按列对照的记录列表。
- **不适合**：每条只有标题、描述与一两个操作的条目，用[列表](../components/list)；需要逐条选中并触发主操作、但不需要按列对照的，用[网格列表](../components/grid-list)。

## 用到的组件

| 区域 | 组件 | 在这一屏做什么 |
| --- | --- | --- |
| 页面头部 | [页头](../components/page-header) · [按钮](../components/button) | 标题、条数说明，右侧「刷新」与「导出」 |
| 筛选条 | [文本字段](../components/text-field) | 关键词，`v-model:value` 直接接页面状态 |
| 筛选条 | [选择器](../components/select) | 状态；选择器的值是数组，单选时取第一项 |
| 筛选条 | [单选组](../components/radio-group) | `variant="segmented"` 的分段形态，切时间粒度；没有可见标题，用 `aria-label` 命名 |
| 筛选条 | [分隔线](../components/separator) · [文字提示](../components/tooltip) | 竖线隔开筛选与操作；「清空条件」本身就是提示的触发器 |
| 表格 | [表格](../components/table) | `columns` 与 `rows` 给出列与行的身份，`v-model:sort` 是排序链，`v-model:selection` 是勾选，`loading` 报取数在途 |
| 表格内 | [标签](../components/tag) | 状态列，一种状态一档语气 |
| 表格内 | [加载指示器](../components/spinner) · [空状态](../components/empty-state) | 分别放进表格的 `loading` 与 `empty` 部件 |
| 表后 | [分页](../components/pagination) | `count` 是筛后条数，`v-model:page` 是页码 |

## 布局结构

<ExamplesDataPageLayoutDiagram caption="页头、筛选条、表格、分页从上到下；表格里的表体、加载与空态三个部件互斥，同一时刻只露一个" />

- **筛选条是一行，不是一堆。** 文本字段、选择器、分段形态的单选组与按钮同高对齐，靠的是同一组控件高度令牌；容器写 `align-items: end`，各控件自带的标题在上、输入区落在同一条底线上。那道竖线是[分隔线](../components/separator)组件，高度取控件行高那一档。
- **列宽写在 `columns` 里。** 列宽与列序的唯一事实源是 `columns`，行序与行号的唯一事实源是 `rows`；标记只管长相，改了标记不会串位。
- **状态列是标签不是色块。** 每种状态对应一档[语气](../guide/styling#在自定义节点上使用语气)，颜色由语气派生，页面里一个色值都没写。
- **三种表体状态各有其位。** 表体有行时渲行；`loading` 为真且表体为空时露加载部件；表体为空且不在取数时露空态部件，里面放的就是[空状态](../components/empty-state)组件，表格不必自己再造一套。已经有行时再取数，行原样留着、照常可操作，只在根上报 `aria-busy`。

## 关键交互

<ExamplesDataPagePipelineDiagram caption="谁来算筛选、排序与切页决定了表格的接法：示例在宿主里算，数据驱动模式交给表格，远程模式交给服务端" />

- **筛选一动就退回第一页。** 页码是一份独立状态，条件变了不复位就会停在一页不存在的页码上；这条在示例里是三行 `watch`，手写结构时你的项目里同样要有。数据驱动模式下表格自己会做。
- **排序链与勾选互不相干。** 点排序钮在升序、降序、不排序之间循环，整条链被这一列替换；按住 Shift 再点，这一列追加到链尾。排序链是有序数组，下标即优先级。勾选是另一份值，换页与重排都不动它；全选是裸值 `'all'`，用户一经操作就展开成显式 id 数组。
- **列名不排序，排序钮才排序。** 列名放进 `XhTableColumnLabel`，它是列头里唯一可收窄、出省略号的一格；排序钮各占一个 Tab 位，排序方向由列头的 `aria-sort` 报出。
- **一键清空。** 「清空条件」把关键词、状态、粒度、排序链与勾选一起还原；页码随条件变化自动回到第一页。

## 大型项目里怎么拆

列表页多起来以后，重复的是两样东西：状态到外观的映射，以及「条件一变页码归一、取数期间置 loading」这套接线。

**状态映射收进业务组件。** 订单状态对应哪个文案、哪档语气，全站只登记一次：

::: code-group

```vue [Vue]
<!-- OrderStatusTag.vue：订单状态 → 标签文案与语气，全站只在这里登记 -->
<script setup lang="ts">
import { XhTagLabel, XhTagRoot } from "@xihan-ui/vue";
import { computed } from "vue";

type OrderStatus = "paid" | "shipping" | "refund";

const props = defineProps<{ status: OrderStatus }>();

const META = {
  paid: { label: "已付款", tone: "success" },
  shipping: { label: "配送中", tone: "info" },
  refund: { label: "退款中", tone: "warning" },
} as const;

const meta = computed(() => META[props.status]);
</script>

<template>
  <XhTagRoot :tone="meta.tone" size="sm">
    <XhTagLabel>{{ meta.label }}</XhTagLabel>
  </XhTagRoot>
</template>
```

```tsx [React]
import { XhTagLabel, XhTagRoot } from "@xihan-ui/react";

type OrderStatus = "paid" | "shipping" | "refund";

const META = {
  paid: { label: "已付款", tone: "success" },
  shipping: { label: "配送中", tone: "info" },
  refund: { label: "退款中", tone: "warning" },
} as const;

export function OrderStatusTag({ status }: { status: OrderStatus }) {
  const meta = META[status];
  return (
    <XhTagRoot tone={meta.tone} size="sm">
      <XhTagLabel>{meta.label}</XhTagLabel>
    </XhTagRoot>
  );
}
```

```js [Web Components]
const META = {
  paid: { label: "已付款", tone: "success" },
  shipping: { label: "配送中", tone: "info" },
  refund: { label: "退款中", tone: "warning" },
};

// <order-status-tag status="paid">：按 status 重建里面那枚 xh-tag
class OrderStatusTag extends HTMLElement {
  static observedAttributes = ["status"];

  attributeChangedCallback() {
    const meta = META[this.getAttribute("status")] ?? META.paid;
    const tag = document.createElement("xh-tag");
    tag.setAttribute("tone", meta.tone);
    tag.setAttribute("size", "sm");
    const root = document.createElement("span");
    root.dataset.xhPart = "root";
    const label = document.createElement("span");
    label.dataset.xhPart = "label";
    label.textContent = meta.label;
    root.append(label);
    tag.append(root);
    this.replaceChildren(tag);
  }
}

customElements.define("order-status-tag", OrderStatusTag);
```

:::

**取数接线收进一个组合式函数或 hook。** 把「筛选条件 → 请求参数」「条件变了页码归一」「请求在途置 `loading`」「晚到的旧请求不覆盖新结果」写成一份 `useListQuery`，每个列表页只交出筛选条件与取数函数。页面里只剩筛选条的控件和一张表。

**表格的列定义集中管理。** `columns` 是普通数组，可以放在页面之外按业务实体维护，列宽、对齐、`format` 与可排序都在这里声明；列设置（显隐、顺序）写回同一份数组。

## 可替换的部分

| 想换什么 | 怎么换 |
| --- | --- |
| 数据交给表格算 | 给 `data` 代替 `rows`，再开 `pagination`：表格自己按排序链、筛选值与页码算出当前页，筛选值一变回到第 1 页，表后自带一组分页 |
| 数据交给服务端算 | 在数据驱动模式上再开 `remote`：`data` 就是服务端切好的这一页，分页按 `record-count` 算页数；排序、筛选、翻页只改写状态并发事件，取数归你 |
| 条目上万 | 表体换成只渲染窗口内的行：数据驱动模式开 `virtual`，手写结构把[虚拟滚动](../components/virtualizer)接到表格的 `virtualizer` 上 |
| 分页换成「再来一些」 | 去掉分页，改用[无限滚动](../components/infinite-scroll)；它和虚拟滚动给的是两种体验，一个给确定位置，一个给「再来一些」，不要同时上 |
| 状态颜色 | 换语气即可，`success`、`info`、`warning`、`danger` 的颜色来自主题；改品牌或深浅模式时自动跟着变 |
| 空态与加载态的内容 | `empty`、`loading` 两个部件里放什么都行：插画、引导按钮、骨架屏 |

远程模式的接法（完整的取数与竞态处理见表格的[远程模式](../components/table#远程模式)示例）：

```vue
<XhTableRoot
  v-model:page="page"
  v-model:sort="sort"
  :columns="columns"
  :data="rows"
  :record-count="total"
  :page-size="20"
  :loading="loading"
  remote
  pagination
/>
```

## 常见问题

::: details 点了「刷新」，为什么没有出现加载指示器？
表体里已经有行时，取数在途不替换表体：行原样留着、照常可操作，只在表格根上报 `aria-busy`。加载部件只在表体为空时露面。需要整表遮罩时在表格外层自己加。
:::

::: details 筛选后停在了一页空白的页码上？
手写结构时页码由你维护，条件变化要把页码设回 1，见示例里的 `watch`。数据驱动模式（`data` + `pagination`）下表格自己处理，数据变短时页码也会夹到最后一页。
:::

::: details 全选之后翻页，勾选还在吗？
勾选与页码互不相干，翻页不清空。全选是 `'all'`，服务端分页下表示跨页全选；用户再点任何一行的勾选，它就展开为当前可选行的显式 id 数组，跨页的部分随之丢掉。
:::

## 相关

- [表格](../components/table) · [分页](../components/pagination) · [空状态](../components/empty-state)
- [后台壳](./admin-shell)：这张列表通常放在外壳的正文区
- [皮肤与样式分层](../guide/styling)
