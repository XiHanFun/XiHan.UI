来源：https://ui.docs.xihanfun.com/examples/data-page

# 数据页

一张订单列表：搜索、状态、时间粒度三道筛选收窄同一份数据，表格排序与勾选各管各的，筛没了换空状态，表体为空又在取数时换加载态。

```vue
<script setup lang="ts">
import type { SelectNode } from "@xihan-ui/headless";
import {
  XhButton,
  XhEmptyStateDescription,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
  XhPageHeaderDescription,
  XhPageHeaderExtra,
  XhPageHeaderRoot,
  XhPageHeaderTitle,
  XhPaginationEllipsisTrigger,
  XhPaginationItem,
  XhPaginationNextTrigger,
  XhPaginationPrevTrigger,
  XhPaginationRoot,
  XhPaginationSummary,
  XhRadioGroupRoot,
  XhSelectRoot,
  XhSeparator,
  XhSpinner,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableEmpty,
  XhTableHeader,
  XhTableLoading,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
  XhTableSelectAllTrigger,
  XhTableSortTrigger,
  XhTagLabel,
  XhTagRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";
import { computed, ref, watch } from "vue";

interface Order {
  id: string;
  no: string;
  customer: string;
  amount: number;
  status: "paid" | "shipping" | "refund";
  days: number;
}

const statusMeta = {
  paid: { label: "已付款", tone: "success" as const },
  shipping: { label: "配送中", tone: "info" as const },
  refund: { label: "退款中", tone: "warning" as const },
};

const columns = [
  { id: "select", width: "3rem" },
  { id: "no", label: "单号", width: "10rem", sortable: true },
  { id: "customer", label: "客户" },
  { id: "amount", label: "金额", width: "7rem", sortable: true },
  { id: "status", label: "状态", width: "6rem" },
];

const source: Order[] = [
  { id: "o1", no: "SO-2041", customer: "远岫科技", amount: 1280, status: "paid", days: 1 },
  { id: "o2", no: "SO-2042", customer: "青川物流", amount: 640, status: "shipping", days: 2 },
  { id: "o3", no: "SO-2043", customer: "海塘制造", amount: 3990, status: "refund", days: 5 },
  { id: "o4", no: "SO-2044", customer: "远岫科技", amount: 210, status: "paid", days: 9 },
  { id: "o5", no: "SO-2045", customer: "临江商贸", amount: 1750, status: "shipping", days: 12 },
  { id: "o6", no: "SO-2046", customer: "海塘制造", amount: 880, status: "paid", days: 20 },
];

const statuses: SelectNode[] = [
  { value: "all", label: "全部状态" },
  { value: "paid", label: "已付款" },
  { value: "shipping", label: "配送中" },
  { value: "refund", label: "退款中" },
];

const ranges = [
  { value: "7", label: "近 7 天" },
  { value: "14", label: "近 14 天" },
  { value: "30", label: "近 30 天" },
];

const keyword = ref("");
const status = ref<string[]>(["all"]);
const range = ref("30");
const sort = ref<{ id: string; direction: "asc" | "desc" }[]>([]);
const selection = ref<string[] | "all">([]);
const page = ref(1);
const pageSize = 4;
const loading = ref(false);

// 三道筛选依次收窄：时间粒度、状态、关键词，再按排序链排一遍
const filtered = computed(() => {
  const days = Number(range.value);
  const wanted = status.value[0] ?? "all";
  const text = keyword.value.trim();
  const rows = source.filter(
    order =>
      order.days <= days
      && (wanted === "all" || order.status === wanted)
      && (text === "" || order.no.includes(text) || order.customer.includes(text)),
  );
  if (sort.value.length === 0)
    return rows;
  return [...rows].sort((a, b) => {
    for (const rule of sort.value) {
      const diff = rule.id === "amount"
        ? a.amount - b.amount
        : a.no.localeCompare(b.no, "zh");
      if (diff !== 0)
        return rule.direction === "asc" ? diff : -diff;
    }
    return 0;
  });
});

const paged = computed(() =>
  filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);

const rows = computed(() => paged.value.map(order => ({ id: order.id })));

// 筛选条件一动就退回第一页，否则会停在一页不存在的页码上
watch([keyword, status, range], () => {
  page.value = 1;
});

function resetFilters(): void {
  keyword.value = "";
  status.value = ["all"];
  range.value = "30";
  sort.value = [];
  selection.value = [];
}

// 取数用定时器代替真实请求，露一下加载态
let timer = 0;
function refresh(): void {
  window.clearTimeout(timer);
  loading.value = true;
  timer = window.setTimeout(() => {
    loading.value = false;
  }, 900);
}
</script>

<template>
  <div class="data-page">
    <XhPageHeaderRoot>
      <XhPageHeaderTitle>订单列表</XhPageHeaderTitle>
      <XhPageHeaderDescription>共 {{ source.length }} 条，筛选后 {{ filtered.length }} 条</XhPageHeaderDescription>
      <XhPageHeaderExtra>
        <XhButton variant="ghost" size="sm" @click="refresh">刷新</XhButton>
        <XhButton variant="solid" size="sm">导出</XhButton>
      </XhPageHeaderExtra>
    </XhPageHeaderRoot>

    <div class="data-page__filters">
      <XhTextFieldRoot v-model:value="keyword" placeholder="搜单号或客户">
        <XhTextFieldLabel>关键词</XhTextFieldLabel>
        <XhTextFieldControl class="data-page__search">
          <XhTextFieldInput />
        </XhTextFieldControl>
      </XhTextFieldRoot>

      <XhSelectRoot
        v-model:value="status"
        :collection="statuses"
        label="状态"
        placeholder="全部状态"
      />

      <XhRadioGroupRoot v-model:value="range" variant="segmented" :collection="ranges" aria-label="时间粒度" />

      <XhSeparator orientation="vertical" class="data-page__divider" />

      <!-- 触发器本身就是那颗按钮：提示只补一句说明，不另起一个控件 -->
      <XhTooltipRoot>
        <XhTooltipTrigger @click="resetFilters">清空条件</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>
            关键词、状态、粒度、排序链与勾选一起清空
            <XhTooltipArrow />
          </XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>
    </div>

    <XhTableRoot
      v-model:sort="sort"
      v-model:selection="selection"
      :columns="columns"
      :rows="rows"
      :loading="loading"
      selection-mode="multiple"
    >
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader value="select">
            <XhTableSelectAllTrigger />
          </XhTableColumnHeader>
          <XhTableColumnHeader value="no">
            <XhTableColumnLabel>单号</XhTableColumnLabel>
            <XhTableSortTrigger />
          </XhTableColumnHeader>
          <XhTableColumnHeader value="customer"><XhTableColumnLabel>客户</XhTableColumnLabel></XhTableColumnHeader>
          <XhTableColumnHeader value="amount">
            <XhTableColumnLabel>金额</XhTableColumnLabel>
            <XhTableSortTrigger />
          </XhTableColumnHeader>
          <XhTableColumnHeader value="status"><XhTableColumnLabel>状态</XhTableColumnLabel></XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>

      <XhTableBody>
        <XhTableRow v-for="order in paged" :key="order.id" :value="order.id">
          <XhTableCell value="select">
            <XhTableRowSelectTrigger />
          </XhTableCell>
          <XhTableCell value="no">{{ order.no }}</XhTableCell>
          <XhTableCell value="customer">{{ order.customer }}</XhTableCell>
          <XhTableCell value="amount">{{ order.amount.toLocaleString("zh-CN") }}</XhTableCell>
          <XhTableCell value="status">
            <!-- 状态列是一枚标签：语气跟着状态走，颜色不在这里手写 -->
            <XhTagRoot :tone="statusMeta[order.status].tone" size="sm">
              <XhTagLabel>{{ statusMeta[order.status].label }}</XhTagLabel>
            </XhTagRoot>
          </XhTableCell>
        </XhTableRow>
      </XhTableBody>

      <XhTableLoading>
        <span class="data-page__loading">
          <XhSpinner size="sm" />
          正在取数…
        </span>
      </XhTableLoading>

      <!-- 空态槽里放的就是空态组件，表格不必自己再造一套 -->
      <XhTableEmpty>
        <XhEmptyStateRoot>
          <XhEmptyStateTitle>这一组条件下没有订单</XhEmptyStateTitle>
          <XhEmptyStateDescription>放宽时间粒度，或者清空条件重来。</XhEmptyStateDescription>
        </XhEmptyStateRoot>
      </XhTableEmpty>
    </XhTableRoot>

    <XhPaginationRoot
      v-slot="{ pages }"
      v-model:page="page"
      class="data-page__pager"
      :count="filtered.length"
      :page-size="pageSize"
    >
      <XhPaginationSummary />
      <XhPaginationPrevTrigger />
      <template v-for="(item, index) in pages" :key="`${item}-${index}`">
        <XhPaginationEllipsisTrigger v-if="item === 'ellipsis'">…</XhPaginationEllipsisTrigger>
        <XhPaginationItem v-else :value="item">{{ item }}</XhPaginationItem>
      </template>
      <XhPaginationNextTrigger />
    </XhPaginationRoot>
  </div>
</template>

<style scoped>
.data-page {
  display: flex;
  flex-direction: column;
  gap: var(--xh-space-4);
  inline-size: 100%;
}

/* 各控件自带标题，按底边对齐，输入区才在一条线上 */
.data-page__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--xh-space-3);
}

.data-page__search {
  inline-size: 200px;
}

/* 竖线要有确定高度才画得出来，取控件行高那一档 */
.data-page__divider {
  block-size: var(--xh-control-h-md);
}

.data-page__loading {
  display: inline-flex;
  align-items: center;
  gap: var(--xh-space-2);
}

.data-page__pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--xh-space-2);
}
</style>
```

```tsx
import type { SelectNode, TableSelection, TableSortDescriptor } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import {
  XhButton,
  XhEmptyStateDescription,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
  XhPageHeaderDescription,
  XhPageHeaderExtra,
  XhPageHeaderRoot,
  XhPageHeaderTitle,
  XhPaginationEllipsisTrigger,
  XhPaginationItem,
  XhPaginationNextTrigger,
  XhPaginationPrevTrigger,
  XhPaginationRoot,
  XhPaginationSummary,
  XhRadioGroupRoot,
  XhSelectRoot,
  XhSeparator,
  XhSpinner,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableEmpty,
  XhTableHeader,
  XhTableLoading,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
  XhTableSelectAllTrigger,
  XhTableSortTrigger,
  XhTagLabel,
  XhTagRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";

interface Order {
  id: string;
  no: string;
  customer: string;
  amount: number;
  status: "paid" | "shipping" | "refund";
  days: number;
}

const statusMeta = {
  paid: { label: "已付款", tone: "success" as const },
  shipping: { label: "配送中", tone: "info" as const },
  refund: { label: "退款中", tone: "warning" as const },
};

const columns = [
  { id: "select", width: "3rem" },
  { id: "no", label: "单号", width: "10rem", sortable: true },
  { id: "customer", label: "客户" },
  { id: "amount", label: "金额", width: "7rem", sortable: true },
  { id: "status", label: "状态", width: "6rem" },
];

const source: Order[] = [
  { id: "o1", no: "SO-2041", customer: "远岫科技", amount: 1280, status: "paid", days: 1 },
  { id: "o2", no: "SO-2042", customer: "青川物流", amount: 640, status: "shipping", days: 2 },
  { id: "o3", no: "SO-2043", customer: "海塘制造", amount: 3990, status: "refund", days: 5 },
  { id: "o4", no: "SO-2044", customer: "远岫科技", amount: 210, status: "paid", days: 9 },
  { id: "o5", no: "SO-2045", customer: "临江商贸", amount: 1750, status: "shipping", days: 12 },
  { id: "o6", no: "SO-2046", customer: "海塘制造", amount: 880, status: "paid", days: 20 },
];

const statuses: SelectNode[] = [
  { value: "all", label: "全部状态" },
  { value: "paid", label: "已付款" },
  { value: "shipping", label: "配送中" },
  { value: "refund", label: "退款中" },
];

const ranges = [
  { value: "7", label: "近 7 天" },
  { value: "14", label: "近 14 天" },
  { value: "30", label: "近 30 天" },
];

const pageSize = 4;

const pageStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--xh-space-4)",
  inlineSize: "100%",
};

// 各控件自带标题，按底边对齐，输入区才在一条线上
const filtersStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "end",
  gap: "var(--xh-space-3)",
};

const searchStyle: CSSProperties = { inlineSize: "200px" };

// 竖线要有确定高度才画得出来，取控件行高那一档
const dividerStyle: CSSProperties = { blockSize: "var(--xh-control-h-md)" };

const loadingStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "var(--xh-space-2)",
};

const pagerStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--xh-space-2)",
};

export default function Demo(): ReactNode {
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<string[]>(["all"]);
  const [range, setRange] = useState<string | null>("30");
  const [sort, setSort] = useState<TableSortDescriptor[]>([]);
  const [selection, setSelection] = useState<TableSelection>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // 三道筛选依次收窄：时间粒度、状态、关键词，再按排序链排一遍
  const filtered = useMemo(() => {
    const days = Number(range);
    const wanted = status[0] ?? "all";
    const text = keyword.trim();
    const rows = source.filter(
      order =>
        order.days <= days
        && (wanted === "all" || order.status === wanted)
        && (text === "" || order.no.includes(text) || order.customer.includes(text)),
    );
    if (sort.length === 0)
      return rows;
    return [...rows].sort((a, b) => {
      for (const rule of sort) {
        const diff = rule.id === "amount"
          ? a.amount - b.amount
          : a.no.localeCompare(b.no, "zh");
        if (diff !== 0)
          return rule.direction === "asc" ? diff : -diff;
      }
      return 0;
    });
  }, [keyword, status, range, sort]);

  const paged = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page],
  );

  const rows = useMemo(() => paged.map(order => ({ id: order.id })), [paged]);

  // 筛选条件一动就退回第一页，否则会停在一页不存在的页码上
  useEffect(() => {
    setPage(1);
  }, [keyword, status, range]);

  function resetFilters(): void {
    setKeyword("");
    setStatus(["all"]);
    setRange("30");
    setSort([]);
    setSelection([]);
  }

  // 取数用定时器代替真实请求，露一下加载态
  const timer = useRef(0);
  function refresh(): void {
    window.clearTimeout(timer.current);
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setLoading(false);
    }, 900);
  }

  return (
    <div style={pageStyle}>
      <XhPageHeaderRoot>
        <XhPageHeaderTitle>订单列表</XhPageHeaderTitle>
        <XhPageHeaderDescription>
          {`共 ${source.length} 条，筛选后 ${filtered.length} 条`}
        </XhPageHeaderDescription>
        <XhPageHeaderExtra>
          <XhButton variant="ghost" size="sm" onClick={refresh}>刷新</XhButton>
          <XhButton variant="solid" size="sm">导出</XhButton>
        </XhPageHeaderExtra>
      </XhPageHeaderRoot>

      <div style={filtersStyle}>
        <XhTextFieldRoot
          value={keyword}
          placeholder="搜单号或客户"
          onValueChange={details => setKeyword(details.value)}
        >
          <XhTextFieldLabel>关键词</XhTextFieldLabel>
          <XhTextFieldControl style={searchStyle}>
            <XhTextFieldInput />
          </XhTextFieldControl>
        </XhTextFieldRoot>

        <XhSelectRoot
          value={status}
          collection={statuses}
          label="状态"
          placeholder="全部状态"
          onValueChange={details => setStatus(details.value)}
        />

        <XhRadioGroupRoot
          variant="segmented"
          value={range}
          collection={ranges}
          aria-label="时间粒度"
          onValueChange={details => setRange(details.value)}
        />

        <XhSeparator orientation="vertical" style={dividerStyle} />

        {/* 触发器本身就是那颗按钮：提示只补一句说明，不另起一个控件 */}
        <XhTooltipRoot>
          <XhTooltipTrigger onClick={resetFilters}>清空条件</XhTooltipTrigger>
          <XhTooltipPositioner>
            <XhTooltipContent>
              关键词、状态、粒度、排序链与勾选一起清空
              <XhTooltipArrow />
            </XhTooltipContent>
          </XhTooltipPositioner>
        </XhTooltipRoot>
      </div>

      <XhTableRoot
        sort={sort}
        selection={selection}
        columns={columns}
        rows={rows}
        loading={loading}
        selectionMode="multiple"
        onSortChange={details => setSort(details.value)}
        onSelectionChange={details => setSelection(details.value)}
      >
        <XhTableHeader>
          <XhTableRow>
            <XhTableColumnHeader value="select">
              <XhTableSelectAllTrigger />
            </XhTableColumnHeader>
            <XhTableColumnHeader value="no">
              <XhTableColumnLabel>单号</XhTableColumnLabel>
              <XhTableSortTrigger />
            </XhTableColumnHeader>
            <XhTableColumnHeader value="customer"><XhTableColumnLabel>客户</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="amount">
              <XhTableColumnLabel>金额</XhTableColumnLabel>
              <XhTableSortTrigger />
            </XhTableColumnHeader>
            <XhTableColumnHeader value="status"><XhTableColumnLabel>状态</XhTableColumnLabel></XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>

        <XhTableBody>
          {paged.map(order => (
            <XhTableRow key={order.id} value={order.id}>
              <XhTableCell value="select">
                <XhTableRowSelectTrigger />
              </XhTableCell>
              <XhTableCell value="no">{order.no}</XhTableCell>
              <XhTableCell value="customer">{order.customer}</XhTableCell>
              <XhTableCell value="amount">{order.amount.toLocaleString("zh-CN")}</XhTableCell>
              <XhTableCell value="status">
                {/* 状态列是一枚标签：语气跟着状态走，颜色不在这里手写 */}
                <XhTagRoot tone={statusMeta[order.status].tone} size="sm">
                  <XhTagLabel>{statusMeta[order.status].label}</XhTagLabel>
                </XhTagRoot>
              </XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>

        <XhTableLoading>
          <span style={loadingStyle}>
            <XhSpinner size="sm" />
            正在取数…
          </span>
        </XhTableLoading>

        {/* 空态槽里放的就是空态组件，表格不必自己再造一套 */}
        <XhTableEmpty>
          <XhEmptyStateRoot>
            <XhEmptyStateTitle>这一组条件下没有订单</XhEmptyStateTitle>
            <XhEmptyStateDescription>放宽时间粒度，或者清空条件重来。</XhEmptyStateDescription>
          </XhEmptyStateRoot>
        </XhTableEmpty>
      </XhTableRoot>

      <XhPaginationRoot
        page={page}
        style={pagerStyle}
        count={filtered.length}
        pageSize={pageSize}
        onPageChange={details => setPage(details.page)}
      >
        {({ pages }) => (
          <>
            <XhPaginationSummary />
            <XhPaginationPrevTrigger />
            {pages.map((item, index) => (
              <Fragment key={`${item}-${index}`}>
                {item === "ellipsis"
                  ? <XhPaginationEllipsisTrigger>…</XhPaginationEllipsisTrigger>
                  : <XhPaginationItem value={item}>{item}</XhPaginationItem>}
              </Fragment>
            ))}
            <XhPaginationNextTrigger />
          </>
        )}
      </XhPaginationRoot>
    </div>
  );
}
```

```html
<div
  id="data-page"
  style="display: flex; flex-direction: column; gap: var(--xh-space-4); inline-size: 100%"
>
  <xh-page-header>
    <div data-xh-part="root">
      <div data-xh-part="title">订单列表</div>
      <div data-xh-part="description">共 6 条，筛选后 6 条</div>
      <div data-xh-part="extra">
        <xh-button id="data-page-refresh" variant="ghost" size="sm">
          <button data-xh-part="root">刷新</button>
        </xh-button>
        <xh-button variant="solid" size="sm">
          <button data-xh-part="root">导出</button>
        </xh-button>
      </div>
    </div>
  </xh-page-header>

  <!-- 各控件自带标题，按底边对齐，输入区才在一条线上 -->
  <div style="display: flex; flex-wrap: wrap; align-items: end; gap: var(--xh-space-3)">
    <xh-text-field id="data-page-keyword" value="" placeholder="搜单号或客户">
      <div data-xh-part="root">
        <label data-xh-part="label">关键词</label>
        <div data-xh-part="control" style="inline-size: 200px">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-select id="data-page-status" value="all" placeholder="全部状态">
      <div data-xh-part="root">
        <span data-xh-part="label">状态</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
              <div data-xh-part="item" value="all">
                <span data-xh-part="item-text">全部状态</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="paid">
                <span data-xh-part="item-text">已付款</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="shipping">
                <span data-xh-part="item-text">配送中</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="refund">
                <span data-xh-part="item-text">退款中</span>
                <span data-xh-part="item-indicator"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-select>

    <xh-radio-group id="data-page-range" variant="segmented" value="30">
      <div data-xh-part="root" aria-label="时间粒度">
        <span data-xh-part="thumb"></span>
        <div data-xh-part="item" value="7">
          <span data-xh-part="item-text">近 7 天</span>
        </div>
        <div data-xh-part="item" value="14">
          <span data-xh-part="item-text">近 14 天</span>
        </div>
        <div data-xh-part="item" value="30">
          <span data-xh-part="item-text">近 30 天</span>
        </div>
      </div>
    </xh-radio-group>

    <xh-separator orientation="vertical" style="display: contents">
      <!-- 竖线要有确定高度才画得出来，取控件行高那一档 -->
      <div data-xh-part="root" style="block-size: var(--xh-control-h-md)"></div>
    </xh-separator>

    <!-- 触发器本身就是那颗按钮：提示只补一句说明，不另起一个控件 -->
    <xh-tooltip id="data-page-reset">
      <button data-xh-part="trigger">清空条件</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          关键词、状态、粒度、排序链与勾选一起清空
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>
  </div>

  <xh-table id="data-page-table" selection-mode="multiple">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="select">
            <span data-xh-part="select-all-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="no">
            <span data-xh-part="column-label">单号</span>
            <span data-xh-part="sort-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="customer"><span data-xh-part="column-label">客户</span></div>
          <div data-xh-part="column-header" value="amount">
            <span data-xh-part="column-label">金额</span>
            <span data-xh-part="sort-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="status"><span data-xh-part="column-label">状态</span></div>
        </div>
      </div>
      <div data-xh-part="body"></div>

      <div data-xh-part="loading">
        <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
          <xh-spinner size="sm" label="正在取数">
            <span data-xh-part="root"></span>
          </xh-spinner>
          正在取数…
        </span>
      </div>

      <!-- 空态槽里放的就是空态组件，表格不必自己再造一套 -->
      <div data-xh-part="empty">
        <xh-empty-state>
          <div data-xh-part="root">
            <p data-xh-part="title">这一组条件下没有订单</p>
            <p data-xh-part="description">放宽时间粒度，或者清空条件重来。</p>
          </div>
        </xh-empty-state>
      </div>
    </div>
  </xh-table>

  <xh-pagination id="data-page-pager" count="6" page-size="4" page="1" style="inline-size: 100%">
    <nav
      data-xh-part="root"
      style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-2)"
    >
      <span data-xh-part="summary"></span>
      <button data-xh-part="prev-trigger"></button>
      <button data-xh-part="item" value="1">1</button>
      <button data-xh-part="next-trigger"></button>
    </nav>
  </xh-pagination>
</div>

<script type="module">
  const statusMeta = {
    paid: { label: "已付款", tone: "success" },
    shipping: { label: "配送中", tone: "info" },
    refund: { label: "退款中", tone: "warning" },
  };

  const source = [
    { id: "o1", no: "SO-2041", customer: "远岫科技", amount: 1280, status: "paid", days: 1 },
    { id: "o2", no: "SO-2042", customer: "青川物流", amount: 640, status: "shipping", days: 2 },
    { id: "o3", no: "SO-2043", customer: "海塘制造", amount: 3990, status: "refund", days: 5 },
    { id: "o4", no: "SO-2044", customer: "远岫科技", amount: 210, status: "paid", days: 9 },
    { id: "o5", no: "SO-2045", customer: "临江商贸", amount: 1750, status: "shipping", days: 12 },
    { id: "o6", no: "SO-2046", customer: "海塘制造", amount: 880, status: "paid", days: 20 },
  ];

  const stage = document.getElementById("data-page");
  const keywordField = stage.querySelector("#data-page-keyword");
  const statusSelect = stage.querySelector("#data-page-status");
  const rangeGroup = stage.querySelector("#data-page-range");
  const table = stage.querySelector("#data-page-table");
  const body = table.querySelector('[data-xh-part="body"]');
  const pager = stage.querySelector("#data-page-pager");
  const pagerRoot = pager.querySelector('[data-xh-part="root"]');
  const pagerNext = pagerRoot.querySelector('[data-xh-part="next-trigger"]');
  const summary = pagerRoot.querySelector('[data-xh-part="summary"]');
  // 角色节点的 id 归元素所有（可及关系靠它接线），作者要认这些节点只能按部件名取
  const countLine = stage.querySelector('xh-page-header [data-xh-part="description"]');

  // 两份定义都是数组，只能走 property
  table.columns = [
    { id: "select", width: "3rem" },
    { id: "no", label: "单号", width: "10rem", sortable: true },
    { id: "customer", label: "客户" },
    { id: "amount", label: "金额", width: "7rem", sortable: true },
    { id: "status", label: "状态", width: "6rem" },
  ];

  let keyword = "";
  let status = "all";
  let range = "30";
  let sort = [];
  let selection = [];
  let page = 1;

  // 三道筛选依次收窄：时间粒度、状态、关键词，再按排序链排一遍
  function filtered() {
    const days = Number(range);
    const text = keyword.trim();
    const rows = source.filter(
      (order) =>
        order.days <= days &&
        (status === "all" || order.status === status) &&
        (text === "" || order.no.includes(text) || order.customer.includes(text)),
    );
    if (sort.length === 0) return rows;
    return [...rows].sort((a, b) => {
      for (const rule of sort) {
        const diff =
          rule.id === "amount" ? a.amount - b.amount : a.no.localeCompare(b.no, "zh");
        if (diff !== 0) return rule.direction === "asc" ? diff : -diff;
      }
      return 0;
    });
  }

  function makeCell(id) {
    const cell = document.createElement("div");
    cell.dataset.xhPart = "cell";
    cell.setAttribute("value", id);
    return cell;
  }

  function makeRow(order) {
    const row = document.createElement("div");
    row.dataset.xhPart = "row";
    row.setAttribute("value", order.id);

    const select = makeCell("select");
    const box = document.createElement("span");
    box.dataset.xhPart = "row-select-trigger";
    select.append(box);

    const no = makeCell("no");
    no.textContent = order.no;
    const customer = makeCell("customer");
    customer.textContent = order.customer;
    const amount = makeCell("amount");
    amount.textContent = order.amount.toLocaleString("zh-CN");

    // 状态列是一枚标签：语气跟着状态走，颜色不在这里手写
    const state = makeCell("status");
    const tag = document.createElement("xh-tag");
    tag.setAttribute("tone", statusMeta[order.status].tone);
    tag.setAttribute("size", "sm");
    const tagRoot = document.createElement("span");
    tagRoot.dataset.xhPart = "root";
    const tagLabel = document.createElement("span");
    tagLabel.dataset.xhPart = "label";
    tagLabel.textContent = statusMeta[order.status].label;
    tagRoot.append(tagLabel);
    tag.append(tagRoot);
    state.append(tag);

    row.append(select, no, customer, amount, state);
    return row;
  }

  // 换页与筛选都会重铺页码格子：几号页、哪里出省略号由元素说了算
  function renderPager(total) {
    for (const node of pagerRoot.querySelectorAll(
      '[data-xh-part="item"], [data-xh-part="ellipsis-trigger"]',
    ))
      node.remove();
    // 筛没了是 0 页，序列随之为空；页码格子是必需部件，这时留第 1 格当兜底读数
    const items = pager.pageItems.length > 0 ? pager.pageItems : [{ type: "page", value: 1 }];
    for (const item of items) {
      const el = document.createElement("button");
      if (item.type === "ellipsis") {
        el.dataset.xhPart = "ellipsis-trigger";
        el.setAttribute("side", item.side);
        el.textContent = "…";
      } else {
        el.dataset.xhPart = "item";
        el.setAttribute("value", String(item.value));
        el.textContent = String(item.value);
      }
      pagerRoot.insertBefore(el, pagerNext);
    }
    const { start, end } = pager.pageRange;
    summary.textContent = `第 ${start}-${end} 条，共 ${total} 条`;
  }

  function render() {
    const list = filtered();
    // 受控：总条数与页码都先写回元素，切出来的才是这一页
    pager.count = list.length;
    pager.page = page;
    const shown = pager.slice(list);
    body.replaceChildren(...shown.map(makeRow));
    // 行序的事实源跟着这一页走
    table.rows = shown.map((order) => ({ id: order.id }));
    table.sort = sort;
    table.selection = selection;
    renderPager(list.length);
    countLine.textContent = `共 ${source.length} 条，筛选后 ${list.length} 条`;
  }

  // 筛选条件一动就退回第一页，否则会停在一页不存在的页码上
  function refilter() {
    page = 1;
    render();
  }

  keywordField.addEventListener("value-change", (event) => {
    keyword = event.detail.value;
    keywordField.value = keyword;
    refilter();
  });

  statusSelect.addEventListener("value-change", (event) => {
    statusSelect.value = event.detail.value;
    status = event.detail.value[0] ?? "all";
    refilter();
  });

  rangeGroup.addEventListener("value-change", (event) => {
    rangeGroup.value = event.detail.value ?? "30";
    range = rangeGroup.value;
    refilter();
  });

  table.addEventListener("sort-change", (event) => {
    sort = event.detail.value;
    render();
  });

  table.addEventListener("selection-change", (event) => {
    selection = event.detail.value;
    render();
  });

  pager.addEventListener("page-change", (event) => {
    page = event.detail.page;
    render();
  });

  stage.querySelector("#data-page-reset").addEventListener("click", () => {
    keyword = "";
    keywordField.value = "";
    status = "all";
    statusSelect.value = ["all"];
    range = "30";
    rangeGroup.value = "30";
    sort = [];
    selection = [];
    refilter();
  });

  // 取数用定时器代替真实请求，露一下加载态
  let timer = 0;
  stage.querySelector("#data-page-refresh").addEventListener("click", () => {
    window.clearTimeout(timer);
    table.loading = true;
    timer = window.setTimeout(() => {
      // 元素被移出文档就收手，别让定时器在卸载后继续跑
      if (table.isConnected) table.loading = false;
    }, 900);
  });

  render();
</script>
```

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

> 图：页头、筛选条、表格、分页从上到下；表格里的表体、加载与空态三个部件互斥，同一时刻只露一个

- **筛选条是一行，不是一堆。** 文本字段、选择器、分段形态的单选组与按钮同高对齐，靠的是同一组控件高度令牌；容器写 `align-items: end`，各控件自带的标题在上、输入区落在同一条底线上。那道竖线是[分隔线](../components/separator)组件，高度取控件行高那一档。
- **列宽写在 `columns` 里。** 列宽与列序的唯一事实源是 `columns`，行序与行号的唯一事实源是 `rows`；标记只管长相，改了标记不会串位。
- **状态列是标签不是色块。** 每种状态对应一档[语气](../guide/styling#在自定义节点上使用语气)，颜色由语气派生，页面里一个色值都没写。
- **三种表体状态各有其位。** 表体有行时渲行；`loading` 为真且表体为空时露加载部件；表体为空且不在取数时露空态部件，里面放的就是[空状态](../components/empty-state)组件，表格不必自己再造一套。已经有行时再取数，行原样留着、照常可操作，只在根上报 `aria-busy`。

## 关键交互

> 图：谁来算筛选、排序与切页决定了表格的接法：示例在宿主里算，数据驱动模式交给表格，远程模式交给服务端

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
