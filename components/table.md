来源：https://ui.docs.xihanfun.com/components/table

# Table 表格

多行同构记录按列排开，支持排序、选择、展开与吸顶。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/table" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/table.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/table" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/table" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/table.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

给 data 与 columns 就是一张会排序、会筛选、会分页的表：列 id 即字段名，排序、筛选与切页都由表格自己算，表后自动铺一组分页

```vue
<script setup lang="ts">
import type { TableColumnDef } from "@xihan-ui/headless";
import { XhTableRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
const levels = ["P5", "P6", "P7", "P8"];

interface Member {
  id: string;
  name: string;
  dept: string;
  level: string;
  joined: number;
}

// 列 id 即字段名：排序按字段值比，给了 filterOptions 的列在列头铺一颗筛选钮。
// 标上行类型后 id 只能写 Member 的字段，format 的 value 也是那个字段的类型
const columns: TableColumnDef<Member>[] = [
  { id: "name", label: "姓名", width: "8rem", sortable: true },
  { id: "dept", label: "部门", sortable: true, filterOptions: depts.map(value => ({ value })) },
  { id: "level", label: "职级", width: "6rem", sortable: true, filterOptions: levels.map(value => ({ value })) },
  { id: "joined", label: "入职", width: "6rem", sortable: true, format: value => `${value} 年` },
];

const members: Member[] = Array.from({ length: 36 }, (_, i) => ({
  id: `u${i + 1}`,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length]!,
  level: levels[(i * 7) % levels.length]!,
  joined: 2016 + ((i * 5) % 9),
}));

const page = ref(1);
</script>

<template>
  <div style="width: 100%; max-width: 640px; display: grid; gap: 12px">
    <XhTableRoot
      v-model:page="page"
      :columns="columns"
      :data="members"
      :page-size="8"
      pagination
      aria-label="成员"
    />
    <span data-demo-output>第 {{ page }} 页</span>
  </div>
</template>
```

```tsx
import type { TableColumnDef } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhTableRoot } from "@xihan-ui/react";
import { useState } from "react";

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
const levels = ["P5", "P6", "P7", "P8"];

interface Member {
  id: string;
  name: string;
  dept: string;
  level: string;
  joined: number;
}

// 列 id 即字段名：排序按字段值比，给了 filterOptions 的列在列头铺一颗筛选钮。
// 标上行类型后 id 只能写 Member 的字段，format 的 value 也是那个字段的类型
const columns: TableColumnDef<Member>[] = [
  { id: "name", label: "姓名", width: "8rem", sortable: true },
  { id: "dept", label: "部门", sortable: true, filterOptions: depts.map(value => ({ value })) },
  { id: "level", label: "职级", width: "6rem", sortable: true, filterOptions: levels.map(value => ({ value })) },
  { id: "joined", label: "入职", width: "6rem", sortable: true, format: value => `${value} 年` },
];

const members: Member[] = Array.from({ length: 36 }, (_, i) => ({
  id: `u${i + 1}`,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length]!,
  level: levels[(i * 7) % levels.length]!,
  joined: 2016 + ((i * 5) % 9),
}));

export default function Demo(): ReactNode {
  const [page, setPage] = useState(1);
  return (
    <div style={{ width: "100%", maxWidth: "640px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        columns={columns}
        data={members}
        pageSize={8}
        pagination
        page={page}
        onPageChange={({ value }) => setPage(value)}
        aria-label="成员"
      />
      <span data-demo-output>{`第 ${page} 页`}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 640px; display: grid; gap: 12px">
  <!-- 只写 root：表头、表体与空态由元素照标准结构生成，分页生成在 root 之后 -->
  <xh-table id="table-data-driven" pagination page-size="8">
    <div data-xh-part="root" aria-label="成员"></div>
  </xh-table>
  <span id="table-data-driven-value" data-demo-output></span>
</div>

<script type="module">
  const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
  const levels = ["P5", "P6", "P7", "P8"];

  const table = document.getElementById("table-data-driven");
  const readout = document.getElementById("table-data-driven-value");

  // 列 id 即字段名：排序按字段值比，给了 filterOptions 的列在列头铺一颗筛选钮
  table.columns = [
    { id: "name", label: "姓名", width: "8rem", sortable: true },
    { id: "dept", label: "部门", sortable: true, filterOptions: depts.map((value) => ({ value })) },
    { id: "level", label: "职级", width: "6rem", sortable: true, filterOptions: levels.map((value) => ({ value })) },
    { id: "joined", label: "入职", width: "6rem", sortable: true, format: (value) => `${value} 年` },
  ];

  table.data = Array.from({ length: 36 }, (_, i) => ({
    id: `u${i + 1}`,
    name: `员工 ${i + 1}`,
    dept: depts[i % depts.length],
    level: levels[(i * 7) % levels.length],
    joined: 2016 + ((i * 5) % 9),
  }));

  const show = (page) => {
    readout.textContent = `第 ${page} 页`;
  };
  table.addEventListener("page-change", (event) => show(event.detail.value));
  show(1);
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="table"`：**`root`** · `header` · **`body`** · `footer` · `row` · `column-header` · `column-label` · `cell` · `caption` · `toolbar` · `column-list` · `column-visibility-trigger` · `select-all-trigger` · `row-select-trigger` · `sort-trigger` · `column-resize-trigger` · `column-drag-trigger` · `row-drag-trigger` · `expand-trigger` · `expanded-row` · `empty` · `loading` · `load-more-trigger` · `live-region`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

表头逐层铺列头，表体只铺数据行，再是在途与空态占位。序号列铺 `#` 与序号；选择列铺行选把手，多选时列头是全选把手；数据列的列头按声明铺列拖拽把手、列名、排序钮、筛选钮与改宽把手。格子可由 `cell` 插槽接管（React 是 `renderCell`，Web Components 在宿主直接子节点上写 `slot="cell:<行 id>:<列 id>"`），空态可由 `empty` 插槽接管（React 是 `renderEmpty`）。播报区 `live-region` 由组件自己挂在 `root` 之外。开 `virtual` 时表体只铺滚到的那一屏行，滚的是表格根节点，虚拟滚动那一块开了才加载。

标准结构不铺的部件：`footer` · `caption` · `toolbar` · `column-list` · `column-visibility-trigger` · `row-drag-trigger` · `expand-trigger` · `expanded-row` · `load-more-trigger` · `live-region`。

## 示例

### 排序

列上标注 sortable 才识别排序按钮；按住 Shift 点击是追加到排序链，直接点击是整条链换为该列

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableSortTrigger,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

interface Member {
  id: string;
  name: string;
  dept: string;
  level: string;
}

const columns = [
  { id: "name", label: "姓名", width: "8rem", sortable: true },
  { id: "dept", label: "部门", sortable: true },
  { id: "level", label: "职级", width: "6rem" },
];

const members: Member[] = [
  { id: "u1", name: "赵一", dept: "平台研发", level: "P6" },
  { id: "u2", name: "钱二", dept: "前端体验", level: "P7" },
  { id: "u3", name: "孙三", dept: "基础架构", level: "P6" },
  { id: "u4", name: "李四", dept: "前端体验", level: "P5" },
];

// 排序链是有序的：下标即优先级，第一个是主排序字段
const sort = ref<{ id: string; direction: "asc" | "desc" }[]>([]);

const sorted = computed(() => {
  if (!sort.value.length)
    return members;
  return [...members].sort((a, b) => {
    for (const s of sort.value) {
      const diff = String(a[s.id as keyof Member]).localeCompare(
        String(b[s.id as keyof Member]),
        "zh",
      );
      if (diff !== 0)
        return s.direction === "asc" ? diff : -diff;
    }
    return 0;
  });
});

// 行序的事实源跟着排序结果走
const rows = computed(() => sorted.value.map(m => ({ id: m.id })));
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot v-model:sort="sort" :columns="columns" :rows="rows">
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
            <XhTableSortTrigger v-if="col.sortable" />
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="m in sorted" :key="m.id" :value="m.id">
          <XhTableCell value="name">{{ m.name }}</XhTableCell>
          <XhTableCell value="dept">{{ m.dept }}</XhTableCell>
          <XhTableCell value="level">{{ m.level }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>
      排序链：{{
        sort.length ? sort.map((s) => `${s.id} ${s.direction}`).join(" → ") : "（无）"
      }}
    </span>
  </div>
</template>
```

```tsx
import type { TableSortDescriptor } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableSortTrigger,
} from "@xihan-ui/react";
import { useMemo, useState } from "react";

interface Member {
  id: string;
  name: string;
  dept: string;
  level: string;
}

const columns = [
  { id: "name", label: "姓名", width: "8rem", sortable: true },
  { id: "dept", label: "部门", sortable: true },
  { id: "level", label: "职级", width: "6rem" },
];

const members: Member[] = [
  { id: "u1", name: "赵一", dept: "平台研发", level: "P6" },
  { id: "u2", name: "钱二", dept: "前端体验", level: "P7" },
  { id: "u3", name: "孙三", dept: "基础架构", level: "P6" },
  { id: "u4", name: "李四", dept: "前端体验", level: "P5" },
];

export default function Demo(): ReactNode {
  // 排序链是有序的：下标即优先级，第一个是主排序字段
  const [sort, setSort] = useState<TableSortDescriptor[]>([]);

  const sorted = useMemo(() => {
    if (!sort.length)
      return members;
    return [...members].sort((a, b) => {
      for (const s of sort) {
        const diff = String(a[s.id as keyof Member]).localeCompare(
          String(b[s.id as keyof Member]),
          "zh",
        );
        if (diff !== 0)
          return s.direction === "asc" ? diff : -diff;
      }
      return 0;
    });
  }, [sort]);

  // 行序的事实源跟着排序结果走
  const rows = useMemo(() => sorted.map(m => ({ id: m.id })), [sorted]);

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        sort={sort}
        columns={columns}
        rows={rows}
        onSortChange={details => setSort(details.value)}
      >
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                {col.sortable && <XhTableSortTrigger />}
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {sorted.map(m => (
            <XhTableRow key={m.id} value={m.id}>
              <XhTableCell value="name">{m.name}</XhTableCell>
              <XhTableCell value="dept">{m.dept}</XhTableCell>
              <XhTableCell value="level">{m.level}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>
        {`排序链：${sort.length ? sort.map(s => `${s.id} ${s.direction}`).join(" → ") : "（无）"}`}
      </span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table id="table-sort">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name">
            <span data-xh-part="column-label">姓名</span>
            <span data-xh-part="sort-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="dept">
            <span data-xh-part="column-label">部门</span>
            <span data-xh-part="sort-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="level"><span data-xh-part="column-label">职级</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="u1">
          <div data-xh-part="cell" value="name">赵一</div>
          <div data-xh-part="cell" value="dept">平台研发</div>
          <div data-xh-part="cell" value="level">P6</div>
        </div>
        <div data-xh-part="row" value="u2">
          <div data-xh-part="cell" value="name">钱二</div>
          <div data-xh-part="cell" value="dept">前端体验</div>
          <div data-xh-part="cell" value="level">P7</div>
        </div>
        <div data-xh-part="row" value="u3">
          <div data-xh-part="cell" value="name">孙三</div>
          <div data-xh-part="cell" value="dept">基础架构</div>
          <div data-xh-part="cell" value="level">P6</div>
        </div>
        <div data-xh-part="row" value="u4">
          <div data-xh-part="cell" value="name">李四</div>
          <div data-xh-part="cell" value="dept">前端体验</div>
          <div data-xh-part="cell" value="level">P5</div>
        </div>
      </div>
    </div>
  </xh-table>
  <span id="table-sort-value" data-demo-output></span>
</div>

<script type="module">
  const members = [
    { id: "u1", name: "赵一", dept: "平台研发", level: "P6" },
    { id: "u2", name: "钱二", dept: "前端体验", level: "P7" },
    { id: "u3", name: "孙三", dept: "基础架构", level: "P6" },
    { id: "u4", name: "李四", dept: "前端体验", level: "P5" },
  ];

  const table = document.getElementById("table-sort");
  const body = table.querySelector('[data-xh-part="body"]');
  const readout = document.getElementById("table-sort-value");

  table.columns = [
    { id: "name", label: "姓名", width: "8rem", sortable: true },
    { id: "dept", label: "部门", sortable: true },
    { id: "level", label: "职级", width: "6rem" },
  ];

  // 排序链是有序的：下标即优先级，第一个是主排序字段
  let sort = [];

  function sorted() {
    if (!sort.length) return members;
    return [...members].sort((a, b) => {
      for (const s of sort) {
        const diff = String(a[s.id]).localeCompare(String(b[s.id]), "zh");
        if (diff !== 0) return s.direction === "asc" ? diff : -diff;
      }
      return 0;
    });
  }

  function render() {
    const list = sorted();
    // 行序的事实源跟着排序结果走，行节点跟着搬位置
    table.rows = list.map((m) => ({ id: m.id }));
    table.sort = sort;
    for (const m of list)
      body.append(body.querySelector(`[data-xh-part="row"][value="${m.id}"]`));
    readout.textContent = `排序链：${
      sort.length ? sort.map((s) => `${s.id} ${s.direction}`).join(" → ") : "（无）"
    }`;
  }

  render();
  table.addEventListener("sort-change", (event) => {
    sort = event.detail.value;
    render();
  });
</script>
```

### 多选

selectionMode 默认 none，声明 multiple 才有选择机制；选择列写进 prefixColumns，由库插在最前面并占住列号，columns 里不另写一列。按住 Shift 点击勾选框选中一段，焦点落在表体中按 Ctrl/Cmd + A 全选，禁用行占据顺序位置但不被选入

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
  XhTableSelectAllTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const columns = [
  { id: "name", label: "姓名", width: "8rem" },
  { id: "dept", label: "部门" },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发" },
  { id: "u2", name: "钱二", dept: "前端体验" },
  { id: "u3", name: "孙三", dept: "基础架构" },
  { id: "u4", name: "李四（禁用）", dept: "质量保障" },
  { id: "u5", name: "周五", dept: "平台研发" },
  { id: "u6", name: "吴六", dept: "前端体验" },
];

// 禁用行选不动，也不算进全选的基数；Shift 选一段时它占着位置但被跳过
const rows = [
  { id: "u1" },
  { id: "u2" },
  { id: "u3" },
  { id: "u4", disabled: true },
  { id: "u5" },
  { id: "u6" },
];

const selection = ref<string[] | "all">(["u2"]);
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot
      v-model:selection="selection"
      :columns="columns"
      :prefix-columns="['select']"
      :rows="rows"
      selection-mode="multiple"
    >
      <XhTableCaption>
        点一行的勾选框，再按住 Shift 点另一行，中间整段一起选上；焦点在表体里按 Ctrl/Cmd + A 全选
      </XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <!-- 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 -->
          <XhTableColumnHeader value="__select__">
            <!-- 全选把手是三态的唯一载体，自己占一个 Tab 位 -->
            <XhTableSelectAllTrigger />
          </XhTableColumnHeader>
          <XhTableColumnHeader value="name"><XhTableColumnLabel>姓名</XhTableColumnLabel></XhTableColumnHeader>
          <XhTableColumnHeader value="dept"><XhTableColumnLabel>部门</XhTableColumnLabel></XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="m in members" :key="m.id" :value="m.id">
          <XhTableCell value="__select__">
            <XhTableRowSelectTrigger />
          </XhTableCell>
          <XhTableCell value="name">{{ m.name }}</XhTableCell>
          <XhTableCell value="dept">{{ m.dept }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>
      选中：{{
        selection === "all"
          ? "全部"
          : selection.length
            ? selection.join("、")
            : "（无）"
      }}
    </span>
  </div>
</template>
```

```tsx
import type { TableSelection } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
  XhTableSelectAllTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

const columns = [
  { id: "name", label: "姓名", width: "8rem" },
  { id: "dept", label: "部门" },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发" },
  { id: "u2", name: "钱二", dept: "前端体验" },
  { id: "u3", name: "孙三", dept: "基础架构" },
  { id: "u4", name: "李四（禁用）", dept: "质量保障" },
  { id: "u5", name: "周五", dept: "平台研发" },
  { id: "u6", name: "吴六", dept: "前端体验" },
];

// 禁用行选不动，也不算进全选的基数；Shift 选一段时它占着位置但被跳过
const rows = [
  { id: "u1" },
  { id: "u2" },
  { id: "u3" },
  { id: "u4", disabled: true },
  { id: "u5" },
  { id: "u6" },
];

export default function Demo(): ReactNode {
  const [selection, setSelection] = useState<TableSelection>(["u2"]);

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        selection={selection}
        columns={columns}
        prefixColumns={["select"]}
        rows={rows}
        selectionMode="multiple"
        onSelectionChange={details => setSelection(details.value)}
      >
        <XhTableCaption>
          点一行的勾选框，再按住 Shift 点另一行，中间整段一起选上；焦点在表体里按 Ctrl/Cmd + A 全选
        </XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            {/* 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 */}
            <XhTableColumnHeader value="__select__">
              {/* 全选把手是三态的唯一载体，自己占一个 Tab 位 */}
              <XhTableSelectAllTrigger />
            </XhTableColumnHeader>
            <XhTableColumnHeader value="name"><XhTableColumnLabel>姓名</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="dept"><XhTableColumnLabel>部门</XhTableColumnLabel></XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {members.map(m => (
            <XhTableRow key={m.id} value={m.id}>
              <XhTableCell value="__select__">
                <XhTableRowSelectTrigger />
              </XhTableCell>
              <XhTableCell value="name">{m.name}</XhTableCell>
              <XhTableCell value="dept">{m.dept}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>
        {`选中：${selection === "all" ? "全部" : selection.length ? selection.join("、") : "（无）"}`}
      </span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table id="table-selection" selection-mode="multiple">
    <div data-xh-part="root">
      <div data-xh-part="caption">
        点一行的勾选框，再按住 Shift 点另一行，中间整段一起选上；焦点在表体里按 Ctrl/Cmd + A 全选
      </div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <!-- 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 -->
          <div data-xh-part="column-header" value="__select__">
            <!-- 全选把手是三态的唯一载体，自己占一个 Tab 位 -->
            <span data-xh-part="select-all-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
          <div data-xh-part="column-header" value="dept"><span data-xh-part="column-label">部门</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="u1">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="name">赵一</div>
          <div data-xh-part="cell" value="dept">平台研发</div>
        </div>
        <div data-xh-part="row" value="u2">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="name">钱二</div>
          <div data-xh-part="cell" value="dept">前端体验</div>
        </div>
        <div data-xh-part="row" value="u3">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="name">孙三</div>
          <div data-xh-part="cell" value="dept">基础架构</div>
        </div>
        <div data-xh-part="row" value="u4">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="name">李四（禁用）</div>
          <div data-xh-part="cell" value="dept">质量保障</div>
        </div>
        <div data-xh-part="row" value="u5">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="name">周五</div>
          <div data-xh-part="cell" value="dept">平台研发</div>
        </div>
        <div data-xh-part="row" value="u6">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="name">吴六</div>
          <div data-xh-part="cell" value="dept">前端体验</div>
        </div>
      </div>
    </div>
  </xh-table>
  <span id="table-selection-value" data-demo-output></span>
</div>

<script type="module">
  const table = document.getElementById("table-selection");
  const readout = document.getElementById("table-selection-value");

  // 选择列由库插在最前面并占住列号，数组只走属性
  table.prefixColumns = ["select"];
  table.columns = [
    { id: "name", label: "姓名", width: "8rem" },
    { id: "dept", label: "部门" },
  ];
  // 禁用行选不动，也不算进全选的基数；Shift 选一段时它占着位置但被跳过
  table.rows = [
    { id: "u1" },
    { id: "u2" },
    { id: "u3" },
    { id: "u4", disabled: true },
    { id: "u5" },
    { id: "u6" },
  ];

  function apply(selection) {
    table.selection = selection;
    readout.textContent = `选中：${
      selection === "all"
        ? "全部"
        : selection.length
          ? selection.join("、")
          : "（无）"
    }`;
  }

  apply(["u2"]);
  table.addEventListener("selection-change", (event) => apply(event.detail.value));
</script>
```

### 行展开

行上标注 expandable 才识别展开按钮与左右方向键；详情行占一个真实行号，收起只加 hidden 不卸载内部节点

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableExpandedRow,
  XhTableExpandTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { ref } from "vue";

const columns = [
  { id: "expand", width: "2.5rem" },
  { id: "order", label: "订单号", width: "9rem" },
  { id: "amount", label: "金额" },
];

const orders = [
  { id: "o1", no: "XH-2026-0001", amount: "¥ 1,280", detail: "键盘 ×1、鼠标 ×2" },
  { id: "o2", no: "XH-2026-0002", amount: "¥ 320", detail: "显示器支架 ×1" },
  { id: "o3", no: "XH-2026-0003", amount: "¥ 96", detail: "线材若干" },
];

const rows = orders.map(o => ({ id: o.id, expandable: true }));

const expanded = ref<string[]>(["o1"]);
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot v-model:expanded-value="expanded" :columns="columns" :rows="rows">
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader value="expand" />
          <XhTableColumnHeader value="order"><XhTableColumnLabel>订单号</XhTableColumnLabel></XhTableColumnHeader>
          <XhTableColumnHeader value="amount"><XhTableColumnLabel>金额</XhTableColumnLabel></XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <template v-for="o in orders" :key="o.id">
          <XhTableRow :value="o.id">
            <XhTableCell value="expand">
              <XhTableExpandTrigger />
            </XhTableCell>
            <XhTableCell value="order">{{ o.no }}</XhTableCell>
            <XhTableCell value="amount">{{ o.amount }}</XhTableCell>
          </XhTableRow>
          <!-- 详情行紧跟它所属的数据行，整行铺开靠 colspan -->
          <XhTableExpandedRow :value="o.id">
            <XhTableCell value="expand" :colspan="3">明细：{{ o.detail }}</XhTableCell>
          </XhTableExpandedRow>
        </template>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>展开：{{ expanded.length ? expanded.join("、") : "（无）" }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableExpandedRow,
  XhTableExpandTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { Fragment, useState } from "react";

const columns = [
  { id: "expand", width: "2.5rem" },
  { id: "order", label: "订单号", width: "9rem" },
  { id: "amount", label: "金额" },
];

const orders = [
  { id: "o1", no: "XH-2026-0001", amount: "¥ 1,280", detail: "键盘 ×1、鼠标 ×2" },
  { id: "o2", no: "XH-2026-0002", amount: "¥ 320", detail: "显示器支架 ×1" },
  { id: "o3", no: "XH-2026-0003", amount: "¥ 96", detail: "线材若干" },
];

const rows = orders.map(o => ({ id: o.id, expandable: true }));

export default function Demo(): ReactNode {
  const [expanded, setExpanded] = useState<string[]>(["o1"]);

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        expandedValue={expanded}
        columns={columns}
        rows={rows}
        onExpandedValueChange={details => setExpanded(details.value)}
      >
        <XhTableHeader>
          <XhTableRow>
            <XhTableColumnHeader value="expand" />
            <XhTableColumnHeader value="order"><XhTableColumnLabel>订单号</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="amount"><XhTableColumnLabel>金额</XhTableColumnLabel></XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {orders.map(o => (
            <Fragment key={o.id}>
              <XhTableRow value={o.id}>
                <XhTableCell value="expand">
                  <XhTableExpandTrigger />
                </XhTableCell>
                <XhTableCell value="order">{o.no}</XhTableCell>
                <XhTableCell value="amount">{o.amount}</XhTableCell>
              </XhTableRow>
              {/* 详情行紧跟它所属的数据行，整行铺开靠 colspan */}
              <XhTableExpandedRow value={o.id}>
                <XhTableCell value="expand" colspan={3}>{`明细：${o.detail}`}</XhTableCell>
              </XhTableExpandedRow>
            </Fragment>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>{`展开：${expanded.length ? expanded.join("、") : "（无）"}`}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table id="table-expand">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="expand"></div>
          <div data-xh-part="column-header" value="order"><span data-xh-part="column-label">订单号</span></div>
          <div data-xh-part="column-header" value="amount"><span data-xh-part="column-label">金额</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="o1">
          <div data-xh-part="cell" value="expand">
            <span data-xh-part="expand-trigger"></span>
          </div>
          <div data-xh-part="cell" value="order">XH-2026-0001</div>
          <div data-xh-part="cell" value="amount">¥ 1,280</div>
        </div>
        <!-- 详情行紧跟它所属的数据行，整行铺开靠 colspan -->
        <div data-xh-part="expanded-row" value="o1">
          <div data-xh-part="cell" value="expand" colspan="3">
            明细：键盘 ×1、鼠标 ×2
          </div>
        </div>

        <div data-xh-part="row" value="o2">
          <div data-xh-part="cell" value="expand">
            <span data-xh-part="expand-trigger"></span>
          </div>
          <div data-xh-part="cell" value="order">XH-2026-0002</div>
          <div data-xh-part="cell" value="amount">¥ 320</div>
        </div>
        <div data-xh-part="expanded-row" value="o2">
          <div data-xh-part="cell" value="expand" colspan="3">
            明细：显示器支架 ×1
          </div>
        </div>

        <div data-xh-part="row" value="o3">
          <div data-xh-part="cell" value="expand">
            <span data-xh-part="expand-trigger"></span>
          </div>
          <div data-xh-part="cell" value="order">XH-2026-0003</div>
          <div data-xh-part="cell" value="amount">¥ 96</div>
        </div>
        <div data-xh-part="expanded-row" value="o3">
          <div data-xh-part="cell" value="expand" colspan="3">明细：线材若干</div>
        </div>
      </div>
    </div>
  </xh-table>
  <span id="table-expand-value" data-demo-output></span>
</div>

<script type="module">
  const table = document.getElementById("table-expand");
  const readout = document.getElementById("table-expand-value");

  table.columns = [
    { id: "expand", width: "2.5rem" },
    { id: "order", label: "订单号", width: "9rem" },
    { id: "amount", label: "金额" },
  ];
  table.rows = [
    { id: "o1", expandable: true },
    { id: "o2", expandable: true },
    { id: "o3", expandable: true },
  ];

  function apply(expanded) {
    table.expandedValue = expanded;
    readout.textContent = `展开：${expanded.length ? expanded.join("、") : "（无）"}`;
  }

  apply(["o1"]);
  table.addEventListener("expanded-value-change", (event) => apply(event.detail.value));
</script>
```

### 密度

size 只写为 root 的 data-size，改变的是单元格纵向内边距与字号；三档并排，差别在行高上

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";

const columns = [
  { id: "name", label: "姓名" },
  { id: "level", label: "职级" },
];

const members = [
  { id: "u1", name: "赵一", level: "P6" },
  { id: "u2", name: "钱二", level: "P7" },
  { id: "u3", name: "孙三", level: "P6" },
  { id: "u4", name: "李四", level: "P5" },
  { id: "u5", name: "周五", level: "P7" },
];

const rows = members.map(m => ({ id: m.id }));

// 中间档不传 size，缺省即中密度
const densities = [
  { key: "sm", size: "sm", label: "sm 紧凑" },
  { key: "md", size: undefined, label: "缺省" },
  { key: "lg", size: "lg", label: "lg 宽松" },
];
</script>

<template>
  <div
    style="display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start"
  >
    <div
      v-for="d in densities"
      :key="d.key"
      style="flex: 1 1 190px; min-width: 190px"
    >
      <XhTableRoot :columns="columns" :rows="rows" :size="d.size">
        <XhTableCaption>{{ d.label }}</XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            <XhTableColumnHeader
              v-for="col in columns"
              :key="col.id"
              :value="col.id"
            >
              <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
            </XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          <XhTableRow v-for="m in members" :key="m.id" :value="m.id">
            <XhTableCell value="name">{{ m.name }}</XhTableCell>
            <XhTableCell value="level">{{ m.level }}</XhTableCell>
          </XhTableRow>
        </XhTableBody>
      </XhTableRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

const columns = [
  { id: "name", label: "姓名" },
  { id: "level", label: "职级" },
];

const members = [
  { id: "u1", name: "赵一", level: "P6" },
  { id: "u2", name: "钱二", level: "P7" },
  { id: "u3", name: "孙三", level: "P6" },
  { id: "u4", name: "李四", level: "P5" },
  { id: "u5", name: "周五", level: "P7" },
];

const rows = members.map(m => ({ id: m.id }));

// 中间档不传 size，缺省即中密度
const densities = [
  { key: "sm", size: "sm", label: "sm 紧凑" },
  { key: "md", size: undefined, label: "缺省" },
  { key: "lg", size: "lg", label: "lg 宽松" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start" }}>
      {densities.map(d => (
        <div key={d.key} style={{ flex: "1 1 190px", minWidth: "190px" }}>
          <XhTableRoot columns={columns} rows={rows} size={d.size}>
            <XhTableCaption>{d.label}</XhTableCaption>
            <XhTableHeader>
              <XhTableRow>
                {columns.map(col => (
                  <XhTableColumnHeader key={col.id} value={col.id}>
                    <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                  </XhTableColumnHeader>
                ))}
              </XhTableRow>
            </XhTableHeader>
            <XhTableBody>
              {members.map(m => (
                <XhTableRow key={m.id} value={m.id}>
                  <XhTableCell value="name">{m.name}</XhTableCell>
                  <XhTableCell value="level">{m.level}</XhTableCell>
                </XhTableRow>
              ))}
            </XhTableBody>
          </XhTableRoot>
        </div>
      ))}
    </div>
  );
}
```

```html
<div
  id="table-size"
  style="display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start"
>
  <div style="flex: 1 1 190px; min-width: 190px">
    <xh-table size="sm">
      <div data-xh-part="root">
        <div data-xh-part="caption">sm 紧凑</div>
        <div data-xh-part="header">
          <div data-xh-part="row">
            <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
            <div data-xh-part="column-header" value="level"><span data-xh-part="column-label">职级</span></div>
          </div>
        </div>
        <div data-xh-part="body">
          <div data-xh-part="row" value="u1">
            <div data-xh-part="cell" value="name">赵一</div>
            <div data-xh-part="cell" value="level">P6</div>
          </div>
          <div data-xh-part="row" value="u2">
            <div data-xh-part="cell" value="name">钱二</div>
            <div data-xh-part="cell" value="level">P7</div>
          </div>
          <div data-xh-part="row" value="u3">
            <div data-xh-part="cell" value="name">孙三</div>
            <div data-xh-part="cell" value="level">P6</div>
          </div>
          <div data-xh-part="row" value="u4">
            <div data-xh-part="cell" value="name">李四</div>
            <div data-xh-part="cell" value="level">P5</div>
          </div>
          <div data-xh-part="row" value="u5">
            <div data-xh-part="cell" value="name">周五</div>
            <div data-xh-part="cell" value="level">P7</div>
          </div>
        </div>
      </div>
    </xh-table>
  </div>

  <!-- 中间档不写 size，缺省即中密度 -->
  <div style="flex: 1 1 190px; min-width: 190px">
    <xh-table>
      <div data-xh-part="root">
        <div data-xh-part="caption">缺省</div>
        <div data-xh-part="header">
          <div data-xh-part="row">
            <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
            <div data-xh-part="column-header" value="level"><span data-xh-part="column-label">职级</span></div>
          </div>
        </div>
        <div data-xh-part="body">
          <div data-xh-part="row" value="u1">
            <div data-xh-part="cell" value="name">赵一</div>
            <div data-xh-part="cell" value="level">P6</div>
          </div>
          <div data-xh-part="row" value="u2">
            <div data-xh-part="cell" value="name">钱二</div>
            <div data-xh-part="cell" value="level">P7</div>
          </div>
          <div data-xh-part="row" value="u3">
            <div data-xh-part="cell" value="name">孙三</div>
            <div data-xh-part="cell" value="level">P6</div>
          </div>
          <div data-xh-part="row" value="u4">
            <div data-xh-part="cell" value="name">李四</div>
            <div data-xh-part="cell" value="level">P5</div>
          </div>
          <div data-xh-part="row" value="u5">
            <div data-xh-part="cell" value="name">周五</div>
            <div data-xh-part="cell" value="level">P7</div>
          </div>
        </div>
      </div>
    </xh-table>
  </div>

  <div style="flex: 1 1 190px; min-width: 190px">
    <xh-table size="lg">
      <div data-xh-part="root">
        <div data-xh-part="caption">lg 宽松</div>
        <div data-xh-part="header">
          <div data-xh-part="row">
            <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
            <div data-xh-part="column-header" value="level"><span data-xh-part="column-label">职级</span></div>
          </div>
        </div>
        <div data-xh-part="body">
          <div data-xh-part="row" value="u1">
            <div data-xh-part="cell" value="name">赵一</div>
            <div data-xh-part="cell" value="level">P6</div>
          </div>
          <div data-xh-part="row" value="u2">
            <div data-xh-part="cell" value="name">钱二</div>
            <div data-xh-part="cell" value="level">P7</div>
          </div>
          <div data-xh-part="row" value="u3">
            <div data-xh-part="cell" value="name">孙三</div>
            <div data-xh-part="cell" value="level">P6</div>
          </div>
          <div data-xh-part="row" value="u4">
            <div data-xh-part="cell" value="name">李四</div>
            <div data-xh-part="cell" value="level">P5</div>
          </div>
          <div data-xh-part="row" value="u5">
            <div data-xh-part="cell" value="name">周五</div>
            <div data-xh-part="cell" value="level">P7</div>
          </div>
        </div>
      </div>
    </xh-table>
  </div>
</div>

<script type="module">
  // 三档摆同一份数据，只有 size 不同
  const stage = document.getElementById("table-size");

  for (const table of stage.querySelectorAll("xh-table")) {
    table.columns = [
      { id: "name", label: "姓名" },
      { id: "level", label: "职级" },
    ];
    table.rows = [
      { id: "u1" },
      { id: "u2" },
      { id: "u3" },
      { id: "u4" },
      { id: "u5" },
    ];
  }
</script>
```

### 空态与加载态

两个占位节点常驻只依靠 hidden 显隐：表体为空且在取数时显示加载环，取完没有行才显示空态；已有行时重新取数不换占位，表体原样留着、不淡化

```vue
<script setup lang="ts">
import {
  XhButton,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableEmpty,
  XhTableHeader,
  XhTableLoading,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

interface Task {
  id: string;
  name: string;
  owner: string;
}

const columns = [
  { id: "name", label: "任务", width: "10rem" },
  { id: "owner", label: "负责人" },
];

const source: Task[] = [
  { id: "t1", name: "构建流水线", owner: "赵一" },
  { id: "t2", name: "组件回归", owner: "钱二" },
  { id: "t3", name: "文档校订", owner: "孙三" },
];

const tasks = ref<Task[]>([]);
const loading = ref(false);
let timer = 0;

function load(): void {
  window.clearTimeout(timer);
  tasks.value = [];
  loading.value = true;
  timer = window.setTimeout(() => {
    tasks.value = source;
    loading.value = false;
  }, 1200);
}

function refresh(): void {
  if (tasks.value.length === 0) {
    load();
    return;
  }
  window.clearTimeout(timer);
  loading.value = true;
  timer = window.setTimeout(() => {
    tasks.value = [...tasks.value].reverse();
    loading.value = false;
  }, 1200);
}

function reset(): void {
  window.clearTimeout(timer);
  tasks.value = [];
  loading.value = false;
}

// 表体为空与否按 rows 推导，不必另写 empty
const rows = computed(() => tasks.value.map(t => ({ id: t.id })));
</script>

<template>
  <div style="width: 100%; max-width: 480px; display: grid; gap: 12px">
    <div style="display: flex; gap: 8px">
      <XhButton size="sm" variant="outline" @click="load">取数</XhButton>
      <XhButton size="sm" variant="outline" @click="refresh">刷新</XhButton>
      <XhButton size="sm" variant="outline" @click="reset">清空</XhButton>
    </div>

    <XhTableRoot :columns="columns" :rows="rows" :loading="loading">
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="t in tasks" :key="t.id" :value="t.id">
          <XhTableCell value="name">{{ t.name }}</XhTableCell>
          <XhTableCell value="owner">{{ t.owner }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
      <XhTableLoading>正在取数…</XhTableLoading>
      <XhTableEmpty>还没有任务，点「取数」拉一份。</XhTableEmpty>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableEmpty,
  XhTableHeader,
  XhTableLoading,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { useMemo, useRef, useState } from "react";

interface Task {
  id: string;
  name: string;
  owner: string;
}

const columns = [
  { id: "name", label: "任务", width: "10rem" },
  { id: "owner", label: "负责人" },
];

const source: Task[] = [
  { id: "t1", name: "构建流水线", owner: "赵一" },
  { id: "t2", name: "组件回归", owner: "钱二" },
  { id: "t3", name: "文档校订", owner: "孙三" },
];

export default function Demo(): ReactNode {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef(0);

  function load(): void {
    window.clearTimeout(timer.current);
    setTasks([]);
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setTasks(source);
      setLoading(false);
    }, 1200);
  }

  function refresh(): void {
    if (tasks.length === 0) {
      load();
      return;
    }
    window.clearTimeout(timer.current);
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setTasks(current => [...current].reverse());
      setLoading(false);
    }, 1200);
  }

  function reset(): void {
    window.clearTimeout(timer.current);
    setTasks([]);
    setLoading(false);
  }

  // 表体为空与否按 rows 推导，不必另写 empty
  const rows = useMemo(() => tasks.map(t => ({ id: t.id })), [tasks]);

  return (
    <div style={{ width: "100%", maxWidth: "480px", display: "grid", gap: "12px" }}>
      <div style={{ display: "flex", gap: "8px" }}>
        <XhButton size="sm" variant="outline" onClick={load}>取数</XhButton>
        <XhButton size="sm" variant="outline" onClick={refresh}>刷新</XhButton>
        <XhButton size="sm" variant="outline" onClick={reset}>清空</XhButton>
      </div>

      <XhTableRoot columns={columns} rows={rows} loading={loading}>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {tasks.map(t => (
            <XhTableRow key={t.id} value={t.id}>
              <XhTableCell value="name">{t.name}</XhTableCell>
              <XhTableCell value="owner">{t.owner}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
        <XhTableLoading>正在取数…</XhTableLoading>
        <XhTableEmpty>还没有任务，点「取数」拉一份。</XhTableEmpty>
      </XhTableRoot>
    </div>
  );
}
```

```html
<div id="table-states" style="width: 100%; max-width: 480px; display: grid; gap: 12px">
  <div style="display: flex; gap: 8px">
    <xh-button id="table-states-load" size="sm" variant="outline">
      <button data-xh-part="root">取数</button>
    </xh-button>
    <xh-button id="table-states-refresh" size="sm" variant="outline">
      <button data-xh-part="root">刷新</button>
    </xh-button>
    <xh-button id="table-states-reset" size="sm" variant="outline">
      <button data-xh-part="root">清空</button>
    </xh-button>
  </div>

  <xh-table id="table-states-table">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">任务</span></div>
          <div data-xh-part="column-header" value="owner"><span data-xh-part="column-label">负责人</span></div>
        </div>
      </div>
      <div data-xh-part="body"></div>
      <div data-xh-part="loading">正在取数…</div>
      <div data-xh-part="empty">还没有任务，点「取数」拉一份。</div>
    </div>
  </xh-table>
</div>

<script type="module">
  const source = [
    { id: "t1", name: "构建流水线", owner: "赵一" },
    { id: "t2", name: "组件回归", owner: "钱二" },
    { id: "t3", name: "文档校订", owner: "孙三" },
  ];

  const stage = document.getElementById("table-states");
  const table = stage.querySelector("#table-states-table");
  const body = table.querySelector('[data-xh-part="body"]');

  table.columns = [
    { id: "name", label: "任务", width: "10rem" },
    { id: "owner", label: "负责人" },
  ];

  // 表体为空与否按 rows 推导，不必另写 empty
  function setTasks(tasks) {
    current = tasks;
    body.replaceChildren(
      ...tasks.map((task) => {
        const row = document.createElement("div");
        row.dataset.xhPart = "row";
        row.setAttribute("value", task.id);
        for (const [id, text] of [
          ["name", task.name],
          ["owner", task.owner],
        ]) {
          const cell = document.createElement("div");
          cell.dataset.xhPart = "cell";
          cell.setAttribute("value", id);
          cell.textContent = text;
          row.append(cell);
        }
        return row;
      }),
    );
    table.rows = tasks.map((task) => ({ id: task.id }));
  }

  let timer = 0;
  let current = [];

  function load() {
    window.clearTimeout(timer);
    setTasks([]);
    table.loading = true;
    timer = window.setTimeout(() => {
      setTasks(source);
      table.loading = false;
    }, 1200);
  }

  stage.querySelector("#table-states-load").addEventListener("click", load);

  stage.querySelector("#table-states-refresh").addEventListener("click", () => {
    if (current.length === 0) {
      load();
      return;
    }
    window.clearTimeout(timer);
    table.loading = true;
    timer = window.setTimeout(() => {
      setTasks([...current].reverse());
      table.loading = false;
    }, 1200);
  });

  stage.querySelector("#table-states-reset").addEventListener("click", () => {
    window.clearTimeout(timer);
    setTasks([]);
    table.loading = false;
  });

  setTasks([]);
</script>
```

### 多行表尾

footerRows 把行号空间的最后几行留给表尾，每一行表尾写明 level；表尾单元格不属于任何数据行，也就没有选中与禁用

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableFooter,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { computed } from "vue";

const columns = [
  { id: "item", label: "条目", width: "10rem" },
  { id: "count", label: "数量", width: "5rem" },
  { id: "amount", label: "金额" },
];

const lines = [
  { id: "l1", item: "键盘", count: 2, amount: 1280 },
  { id: "l2", item: "鼠标", count: 3, amount: 447 },
  { id: "l3", item: "显示器支架", count: 1, amount: 320 },
];

const rows = lines.map(l => ({ id: l.id }));

const totalCount = computed(() => lines.reduce((sum, l) => sum + l.count, 0));
const totalAmount = computed(() => lines.reduce((sum, l) => sum + l.amount, 0));
const averagePrice = computed(() => Math.round(totalAmount.value / totalCount.value));
</script>

<template>
  <div style="width: 100%; max-width: 560px">
    <XhTableRoot :columns="columns" :rows="rows" :footer-rows="2">
      <XhTableCaption>采购清单</XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="l in lines" :key="l.id" :value="l.id">
          <XhTableCell value="item">{{ l.item }}</XhTableCell>
          <XhTableCell value="count">{{ l.count }}</XhTableCell>
          <XhTableCell value="amount">¥ {{ l.amount }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
      <XhTableFooter>
        <!-- 表尾行不给 value，写明是第几行表尾：它们占的是行号空间的最后几行 -->
        <XhTableRow :level="1">
          <XhTableCell value="item">合计</XhTableCell>
          <XhTableCell value="count">{{ totalCount }}</XhTableCell>
          <XhTableCell value="amount">¥ {{ totalAmount }}</XhTableCell>
        </XhTableRow>
        <XhTableRow :level="2">
          <XhTableCell value="item">均价</XhTableCell>
          <XhTableCell value="count" />
          <XhTableCell value="amount">¥ {{ averagePrice }}</XhTableCell>
        </XhTableRow>
      </XhTableFooter>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableFooter,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

const columns = [
  { id: "item", label: "条目", width: "10rem" },
  { id: "count", label: "数量", width: "5rem" },
  { id: "amount", label: "金额" },
];

const lines = [
  { id: "l1", item: "键盘", count: 2, amount: 1280 },
  { id: "l2", item: "鼠标", count: 3, amount: 447 },
  { id: "l3", item: "显示器支架", count: 1, amount: 320 },
];

const rows = lines.map(l => ({ id: l.id }));

const totalCount = lines.reduce((sum, l) => sum + l.count, 0);
const totalAmount = lines.reduce((sum, l) => sum + l.amount, 0);
const averagePrice = Math.round(totalAmount / totalCount);

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: "560px" }}>
      <XhTableRoot columns={columns} rows={rows} footerRows={2}>
        <XhTableCaption>采购清单</XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {lines.map(l => (
            <XhTableRow key={l.id} value={l.id}>
              <XhTableCell value="item">{l.item}</XhTableCell>
              <XhTableCell value="count">{l.count}</XhTableCell>
              <XhTableCell value="amount">{`¥ ${l.amount}`}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
        <XhTableFooter>
          {/* 表尾行不给 value，写明是第几行表尾：它们占的是行号空间的最后几行 */}
          <XhTableRow level={1}>
            <XhTableCell value="item">合计</XhTableCell>
            <XhTableCell value="count">{totalCount}</XhTableCell>
            <XhTableCell value="amount">{`¥ ${totalAmount}`}</XhTableCell>
          </XhTableRow>
          <XhTableRow level={2}>
            <XhTableCell value="item">均价</XhTableCell>
            <XhTableCell value="count" />
            <XhTableCell value="amount">{`¥ ${averagePrice}`}</XhTableCell>
          </XhTableRow>
        </XhTableFooter>
      </XhTableRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px">
  <xh-table id="table-footer" footer-rows="2">
    <div data-xh-part="root">
      <div data-xh-part="caption">采购清单</div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="item"><span data-xh-part="column-label">条目</span></div>
          <div data-xh-part="column-header" value="count"><span data-xh-part="column-label">数量</span></div>
          <div data-xh-part="column-header" value="amount"><span data-xh-part="column-label">金额</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="l1">
          <div data-xh-part="cell" value="item">键盘</div>
          <div data-xh-part="cell" value="count">2</div>
          <div data-xh-part="cell" value="amount">¥ 1280</div>
        </div>
        <div data-xh-part="row" value="l2">
          <div data-xh-part="cell" value="item">鼠标</div>
          <div data-xh-part="cell" value="count">3</div>
          <div data-xh-part="cell" value="amount">¥ 447</div>
        </div>
        <div data-xh-part="row" value="l3">
          <div data-xh-part="cell" value="item">显示器支架</div>
          <div data-xh-part="cell" value="count">1</div>
          <div data-xh-part="cell" value="amount">¥ 320</div>
        </div>
      </div>
      <div data-xh-part="footer">
        <!-- 表尾行不给 value，写明是第几行表尾：它们占的是行号空间的最后几行 -->
        <div data-xh-part="row" level="1">
          <div data-xh-part="cell" value="item">合计</div>
          <div data-xh-part="cell" value="count">6</div>
          <div data-xh-part="cell" value="amount">¥ 2047</div>
        </div>
        <div data-xh-part="row" level="2">
          <div data-xh-part="cell" value="item">均价</div>
          <div data-xh-part="cell" value="count"></div>
          <div data-xh-part="cell" value="amount">¥ 341</div>
        </div>
      </div>
    </div>
  </xh-table>
</div>

<script type="module">
  const table = document.getElementById("table-footer");

  table.columns = [
    { id: "item", label: "条目", width: "10rem" },
    { id: "count", label: "数量", width: "5rem" },
    { id: "amount", label: "金额" },
  ];
  table.rows = [{ id: "l1" }, { id: "l2" }, { id: "l3" }];
</script>
```

### 表头吸顶、表尾吸底与列吸附

root 自身就是滚动容器：stickyHeader 固定表头，stickyFooter 固定表尾，列上标注 sticky 的固定该列

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableFooter,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";

// 首列吸附，其余列给足宽度让表格横向溢出，滚起来才看得出钉住的效果
const columns = [
  { id: "name", label: "姓名", width: "7rem", sticky: true },
  { id: "dept", label: "部门", width: "9rem" },
  { id: "city", label: "城市", width: "7rem" },
  { id: "ext", label: "分机", width: "7rem" },
  { id: "mail", label: "邮箱", width: "13rem" },
];

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
const cities = ["杭州", "上海", "北京", "成都"];

const members = Array.from({ length: 16 }, (_, i) => ({
  id: `u${i + 1}`,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length],
  city: cities[i % cities.length],
  ext: `8${(100 + i).toString()}`,
  mail: `member${i + 1}@example.com`,
}));

const rows = members.map(m => ({ id: m.id }));
</script>

<template>
  <div style="width: 100%; max-width: 420px">
    <XhTableRoot :columns="columns" :rows="rows" sticky-header sticky-footer :footer-rows="1">
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="m in members" :key="m.id" :value="m.id">
          <XhTableCell value="name">{{ m.name }}</XhTableCell>
          <XhTableCell value="dept">{{ m.dept }}</XhTableCell>
          <XhTableCell value="city">{{ m.city }}</XhTableCell>
          <XhTableCell value="ext">{{ m.ext }}</XhTableCell>
          <XhTableCell value="mail">{{ m.mail }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
      <XhTableFooter>
        <XhTableRow>
          <XhTableCell value="name">共 {{ members.length }} 人</XhTableCell>
          <XhTableCell value="dept" />
          <XhTableCell value="city" />
          <XhTableCell value="ext" />
          <XhTableCell value="mail" />
        </XhTableRow>
      </XhTableFooter>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableFooter,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

// 首列吸附，其余列给足宽度让表格横向溢出，滚起来才看得出钉住的效果
const columns = [
  { id: "name", label: "姓名", width: "7rem", sticky: true },
  { id: "dept", label: "部门", width: "9rem" },
  { id: "city", label: "城市", width: "7rem" },
  { id: "ext", label: "分机", width: "7rem" },
  { id: "mail", label: "邮箱", width: "13rem" },
];

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
const cities = ["杭州", "上海", "北京", "成都"];

const members = Array.from({ length: 16 }, (_, i) => ({
  id: `u${i + 1}`,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length],
  city: cities[i % cities.length],
  ext: `8${(100 + i).toString()}`,
  mail: `member${i + 1}@example.com`,
}));

const rows = members.map(m => ({ id: m.id }));

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: "420px" }}>
      <XhTableRoot columns={columns} rows={rows} stickyHeader stickyFooter footerRows={1}>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {members.map(m => (
            <XhTableRow key={m.id} value={m.id}>
              <XhTableCell value="name">{m.name}</XhTableCell>
              <XhTableCell value="dept">{m.dept}</XhTableCell>
              <XhTableCell value="city">{m.city}</XhTableCell>
              <XhTableCell value="ext">{m.ext}</XhTableCell>
              <XhTableCell value="mail">{m.mail}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
        <XhTableFooter>
          <XhTableRow>
            <XhTableCell value="name">{`共 ${members.length} 人`}</XhTableCell>
            <XhTableCell value="dept" />
            <XhTableCell value="city" />
            <XhTableCell value="ext" />
            <XhTableCell value="mail" />
          </XhTableRow>
        </XhTableFooter>
      </XhTableRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 420px">
  <xh-table id="table-sticky" sticky-header sticky-footer footer-rows="1">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
          <div data-xh-part="column-header" value="dept"><span data-xh-part="column-label">部门</span></div>
          <div data-xh-part="column-header" value="city"><span data-xh-part="column-label">城市</span></div>
          <div data-xh-part="column-header" value="ext"><span data-xh-part="column-label">分机</span></div>
          <div data-xh-part="column-header" value="mail"><span data-xh-part="column-label">邮箱</span></div>
        </div>
      </div>
      <div data-xh-part="body"></div>
      <div data-xh-part="footer">
        <div data-xh-part="row">
          <div data-xh-part="cell" value="name">共 16 人</div>
          <div data-xh-part="cell" value="dept"></div>
          <div data-xh-part="cell" value="city"></div>
          <div data-xh-part="cell" value="ext"></div>
          <div data-xh-part="cell" value="mail"></div>
        </div>
      </div>
    </div>
  </xh-table>
</div>

<script type="module">
  const table = document.getElementById("table-sticky");
  const body = table.querySelector('[data-xh-part="body"]');

  // 首列吸附，其余列给足宽度让表格横向溢出，滚起来才看得出钉住的效果
  table.columns = [
    { id: "name", label: "姓名", width: "7rem", sticky: true },
    { id: "dept", label: "部门", width: "9rem" },
    { id: "city", label: "城市", width: "7rem" },
    { id: "ext", label: "分机", width: "7rem" },
    { id: "mail", label: "邮箱", width: "13rem" },
  ];

  const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
  const cities = ["杭州", "上海", "北京", "成都"];

  const members = Array.from({ length: 16 }, (_, i) => ({
    id: `u${i + 1}`,
    name: `员工 ${i + 1}`,
    dept: depts[i % depts.length],
    city: cities[i % cities.length],
    ext: `8${(100 + i).toString()}`,
    mail: `member${i + 1}@example.com`,
  }));

  // 行数多，行节点由脚本逐条写进表体
  for (const member of members) {
    const row = document.createElement("div");
    row.dataset.xhPart = "row";
    row.setAttribute("value", member.id);
    for (const id of ["name", "dept", "city", "ext", "mail"]) {
      const cell = document.createElement("div");
      cell.dataset.xhPart = "cell";
      cell.setAttribute("value", id);
      cell.textContent = member[id];
      row.append(cell);
    }
    body.append(row);
  }

  table.rows = members.map((m) => ({ id: m.id }));
</script>
```

### 单选

selectionMode 设为 single：选中集合最多一个元素，再次点击已选中的行即清空，焦点行按空格同理

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const columns = [
  { id: "plan", label: "套餐", width: "8rem" },
  { id: "price", label: "价格" },
];

const plans = [
  { id: "p1", plan: "入门版", price: "¥ 0 / 月" },
  { id: "p2", plan: "团队版", price: "¥ 99 / 月" },
  { id: "p3", plan: "企业版", price: "¥ 399 / 月" },
];

const rows = plans.map(p => ({ id: p.id }));

const selection = ref<string[]>(["p2"]);
</script>

<template>
  <div style="width: 100%; max-width: 480px; display: grid; gap: 12px">
    <XhTableRoot
      v-model:selection="selection"
      :columns="columns"
      :prefix-columns="['select']"
      :rows="rows"
      selection-mode="single"
    >
      <XhTableHeader>
        <XhTableRow>
          <!-- 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 -->
          <!-- 单选下全选把手不生效，表头那一格空着即可 -->
          <XhTableColumnHeader value="__select__" />
          <XhTableColumnHeader value="plan"><XhTableColumnLabel>套餐</XhTableColumnLabel></XhTableColumnHeader>
          <XhTableColumnHeader value="price"><XhTableColumnLabel>价格</XhTableColumnLabel></XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="p in plans" :key="p.id" :value="p.id">
          <XhTableCell value="__select__">
            <XhTableRowSelectTrigger />
          </XhTableCell>
          <XhTableCell value="plan">{{ p.plan }}</XhTableCell>
          <XhTableCell value="price">{{ p.price }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>已选：{{ selection.length ? selection.join("、") : "（无）" }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

const columns = [
  { id: "plan", label: "套餐", width: "8rem" },
  { id: "price", label: "价格" },
];

const plans = [
  { id: "p1", plan: "入门版", price: "¥ 0 / 月" },
  { id: "p2", plan: "团队版", price: "¥ 99 / 月" },
  { id: "p3", plan: "企业版", price: "¥ 399 / 月" },
];

const rows = plans.map(p => ({ id: p.id }));

export default function Demo(): ReactNode {
  const [selection, setSelection] = useState<string[]>(["p2"]);

  return (
    <div style={{ width: "100%", maxWidth: "480px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        selection={selection}
        columns={columns}
        prefixColumns={["select"]}
        rows={rows}
        selectionMode="single"
        onSelectionChange={details => setSelection(Array.isArray(details.value) ? details.value : [])}
      >
        <XhTableHeader>
          <XhTableRow>
            {/* 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 */}
            {/* 单选下全选把手不生效，表头那一格空着即可 */}
            <XhTableColumnHeader value="__select__" />
            <XhTableColumnHeader value="plan"><XhTableColumnLabel>套餐</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="price"><XhTableColumnLabel>价格</XhTableColumnLabel></XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {plans.map(p => (
            <XhTableRow key={p.id} value={p.id}>
              <XhTableCell value="__select__">
                <XhTableRowSelectTrigger />
              </XhTableCell>
              <XhTableCell value="plan">{p.plan}</XhTableCell>
              <XhTableCell value="price">{p.price}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>{`已选：${selection.length ? selection.join("、") : "（无）"}`}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 480px; display: grid; gap: 12px">
  <xh-table id="table-single" selection-mode="single">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <!-- 单选下全选把手不生效，表头那一格空着即可 -->
          <!-- 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 -->
          <div data-xh-part="column-header" value="__select__"></div>
          <div data-xh-part="column-header" value="plan"><span data-xh-part="column-label">套餐</span></div>
          <div data-xh-part="column-header" value="price"><span data-xh-part="column-label">价格</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="p1">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="plan">入门版</div>
          <div data-xh-part="cell" value="price">¥ 0 / 月</div>
        </div>
        <div data-xh-part="row" value="p2">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="plan">团队版</div>
          <div data-xh-part="cell" value="price">¥ 99 / 月</div>
        </div>
        <div data-xh-part="row" value="p3">
          <div data-xh-part="cell" value="__select__">
            <span data-xh-part="row-select-trigger"></span>
          </div>
          <div data-xh-part="cell" value="plan">企业版</div>
          <div data-xh-part="cell" value="price">¥ 399 / 月</div>
        </div>
      </div>
    </div>
  </xh-table>
  <span id="table-single-value" data-demo-output></span>
</div>

<script type="module">
  const table = document.getElementById("table-single");
  const readout = document.getElementById("table-single-value");

  // 选择列由库插在最前面并占住列号，数组只走属性
  table.prefixColumns = ["select"];
  table.columns = [
    { id: "plan", label: "套餐", width: "8rem" },
    { id: "price", label: "价格" },
  ];
  table.rows = [{ id: "p1" }, { id: "p2" }, { id: "p3" }];

  function apply(selection) {
    table.selection = selection;
    readout.textContent = `已选：${selection.length ? selection.join("、") : "（无）"}`;
  }

  apply(["p2"]);
  table.addEventListener("selection-change", (event) => apply(event.detail.value));
</script>
```

### 跨列单元格

colspan 从它自己的列向后计算，报告为 aria-colspan；1 与省略同义，因此只在真正跨列时写

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";

const columns = [
  { id: "team", label: "小组", width: "8rem" },
  { id: "h1", label: "上半年" },
  { id: "h2", label: "下半年" },
];

const teams = [
  { id: "t1", team: "平台研发", h1: "42", h2: "51" },
  { id: "t2", team: "前端体验", h1: "36", h2: "39" },
];

// 汇总行也占一个行号，只是它那格横跨了两列
const rows = [...teams.map(t => ({ id: t.id })), { id: "sum" }];
</script>

<template>
  <div style="width: 100%; max-width: 520px">
    <XhTableRoot :columns="columns" :rows="rows">
      <XhTableCaption>交付单量</XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="t in teams" :key="t.id" :value="t.id">
          <XhTableCell value="team">{{ t.team }}</XhTableCell>
          <XhTableCell value="h1">{{ t.h1 }}</XhTableCell>
          <XhTableCell value="h2">{{ t.h2 }}</XhTableCell>
        </XhTableRow>
        <XhTableRow value="sum">
          <XhTableCell value="team">全年</XhTableCell>
          <!-- 从 h1 起跨两列，这一行因此只写两个格子 -->
          <XhTableCell value="h1" :colspan="2">168</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

const columns = [
  { id: "team", label: "小组", width: "8rem" },
  { id: "h1", label: "上半年" },
  { id: "h2", label: "下半年" },
];

const teams = [
  { id: "t1", team: "平台研发", h1: "42", h2: "51" },
  { id: "t2", team: "前端体验", h1: "36", h2: "39" },
];

// 汇总行也占一个行号，只是它那格横跨了两列
const rows = [...teams.map(t => ({ id: t.id })), { id: "sum" }];

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: "520px" }}>
      <XhTableRoot columns={columns} rows={rows}>
        <XhTableCaption>交付单量</XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {teams.map(t => (
            <XhTableRow key={t.id} value={t.id}>
              <XhTableCell value="team">{t.team}</XhTableCell>
              <XhTableCell value="h1">{t.h1}</XhTableCell>
              <XhTableCell value="h2">{t.h2}</XhTableCell>
            </XhTableRow>
          ))}
          <XhTableRow value="sum">
            <XhTableCell value="team">全年</XhTableCell>
            {/* 从 h1 起跨两列，这一行因此只写两个格子 */}
            <XhTableCell value="h1" colspan={2}>168</XhTableCell>
          </XhTableRow>
        </XhTableBody>
      </XhTableRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 520px">
  <xh-table id="table-colspan">
    <div data-xh-part="root">
      <div data-xh-part="caption">交付单量</div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="team"><span data-xh-part="column-label">小组</span></div>
          <div data-xh-part="column-header" value="h1"><span data-xh-part="column-label">上半年</span></div>
          <div data-xh-part="column-header" value="h2"><span data-xh-part="column-label">下半年</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="t1">
          <div data-xh-part="cell" value="team">平台研发</div>
          <div data-xh-part="cell" value="h1">42</div>
          <div data-xh-part="cell" value="h2">51</div>
        </div>
        <div data-xh-part="row" value="t2">
          <div data-xh-part="cell" value="team">前端体验</div>
          <div data-xh-part="cell" value="h1">36</div>
          <div data-xh-part="cell" value="h2">39</div>
        </div>
        <div data-xh-part="row" value="sum">
          <div data-xh-part="cell" value="team">全年</div>
          <!-- 从 h1 起跨两列，这一行因此只写两个格子 -->
          <div data-xh-part="cell" value="h1" colspan="2">168</div>
        </div>
      </div>
    </div>
  </xh-table>
</div>

<script type="module">
  const table = document.getElementById("table-colspan");

  table.columns = [
    { id: "team", label: "小组", width: "8rem" },
    { id: "h1", label: "上半年" },
    { id: "h2", label: "下半年" },
  ];
  // 汇总行也占一个行号，只是它那格横跨了两列
  table.rows = [{ id: "t1" }, { id: "t2" }, { id: "sum" }];
</script>
```

### 单元格就地编辑

表体的方向键与 Home/End 是挂在 body 上的冒泡监听，可编辑控件上阻止冒泡后这些键就回归输入框自身

```vue
<script setup lang="ts">
import {
  XhNumberFieldControl,
  XhNumberFieldInput,
  XhNumberFieldRoot,
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const columns = [
  { id: "item", label: "条目", width: "9rem" },
  { id: "count", label: "数量", width: "6rem" },
  { id: "note", label: "备注" },
];

// 数量是数字框的原始串，合计时再读成数
const lines = ref([
  { id: "l1", item: "键盘", count: "2", note: "机械轴" },
  { id: "l2", item: "鼠标", count: "3", note: "无线" },
  { id: "l3", item: "显示器支架", count: "1", note: "" },
]);

// 行序不随编辑变化，rows 取一次即可
const rows = lines.value.map(line => ({ id: line.id }));

// Escape 把焦点交还所在行，表体的方向键随即恢复
function onEditKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape")
    return;
  const input = event.currentTarget as HTMLElement;
  input.closest<HTMLElement>("[data-part='row']")?.focus();
}
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot :columns="columns" :rows="rows">
      <XhTableCaption>采购清单</XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="line in lines" :key="line.id" :value="line.id">
          <XhTableCell value="item">{{ line.item }}</XhTableCell>
          <XhTableCell value="count">
            <XhNumberFieldRoot v-model:value="line.count" :min="0" size="sm">
              <XhNumberFieldControl>
                <!-- keydown 掐断冒泡：不然上下键与 Home/End 会被表体收走去搬焦点行 -->
                <XhNumberFieldInput :aria-label="`${line.item} 数量`" @keydown.stop="onEditKeydown" />
              </XhNumberFieldControl>
            </XhNumberFieldRoot>
          </XhTableCell>
          <XhTableCell value="note">
            <XhTextFieldRoot v-model:value="line.note" placeholder="可以打空格" size="sm">
              <XhTextFieldControl>
                <XhTextFieldInput :aria-label="`${line.item} 备注`" @keydown.stop="onEditKeydown" />
              </XhTextFieldControl>
            </XhTextFieldRoot>
          </XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>
      合计 {{ lines.reduce((sum, line) => sum + (Number(line.count) || 0), 0) }} 件
    </span>
  </div>
</template>
```

```tsx
import type { KeyboardEvent, ReactNode } from "react";
import {
  XhNumberFieldControl,
  XhNumberFieldInput,
  XhNumberFieldRoot,
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useState } from "react";

const columns = [
  { id: "item", label: "条目", width: "9rem" },
  { id: "count", label: "数量", width: "6rem" },
  { id: "note", label: "备注" },
];

// 数量是数字框的原始串，合计时再读成数
const initial = [
  { id: "l1", item: "键盘", count: "2", note: "机械轴" },
  { id: "l2", item: "鼠标", count: "3", note: "无线" },
  { id: "l3", item: "显示器支架", count: "1", note: "" },
];

// 行序不随编辑变化，rows 取一次即可
const rows = initial.map(line => ({ id: line.id }));

// keydown 掐断冒泡：不然上下键与 Home/End 会被表体收走去搬焦点行。
// Escape 把焦点交还所在行，表体的方向键随即恢复
function onEditKeydown(event: KeyboardEvent<HTMLInputElement>): void {
  event.stopPropagation();
  if (event.key !== "Escape")
    return;
  event.currentTarget.closest<HTMLElement>("[data-part='row']")?.focus();
}

export default function Demo(): ReactNode {
  const [lines, setLines] = useState(initial);

  function patch(id: string, next: Partial<(typeof initial)[number]>): void {
    setLines(prev => prev.map(line => (line.id === id ? { ...line, ...next } : line)));
  }

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot columns={columns} rows={rows}>
        <XhTableCaption>采购清单</XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {lines.map(line => (
            <XhTableRow key={line.id} value={line.id}>
              <XhTableCell value="item">{line.item}</XhTableCell>
              <XhTableCell value="count">
                <XhNumberFieldRoot
                  value={line.count}
                  onValueChange={details => patch(line.id, { count: details.value })}
                  min={0}
                  size="sm"
                >
                  <XhNumberFieldControl>
                    <XhNumberFieldInput aria-label={`${line.item} 数量`} onKeyDown={onEditKeydown} />
                  </XhNumberFieldControl>
                </XhNumberFieldRoot>
              </XhTableCell>
              <XhTableCell value="note">
                <XhTextFieldRoot
                  value={line.note}
                  onValueChange={details => patch(line.id, { note: details.value })}
                  placeholder="可以打空格"
                  size="sm"
                >
                  <XhTextFieldControl>
                    <XhTextFieldInput aria-label={`${line.item} 备注`} onKeyDown={onEditKeydown} />
                  </XhTextFieldControl>
                </XhTextFieldRoot>
              </XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>
        {`合计 ${lines.reduce((sum, line) => sum + (Number(line.count) || 0), 0)} 件`}
      </span>
    </div>
  );
}
```

```html
<div id="table-edit" style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table id="table-edit-table">
    <div data-xh-part="root">
      <div data-xh-part="caption">采购清单</div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="item"><span data-xh-part="column-label">条目</span></div>
          <div data-xh-part="column-header" value="count"><span data-xh-part="column-label">数量</span></div>
          <div data-xh-part="column-header" value="note"><span data-xh-part="column-label">备注</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="l1">
          <div data-xh-part="cell" value="item">键盘</div>
          <div data-xh-part="cell" value="count">
            <xh-number-field default-value="2" min="0" size="sm">
              <div data-xh-part="root">
                <div data-xh-part="control">
                  <input data-xh-part="input" aria-label="键盘 数量" />
                </div>
              </div>
            </xh-number-field>
          </div>
          <div data-xh-part="cell" value="note">
            <xh-text-field default-value="机械轴" placeholder="可以打空格" size="sm">
              <div data-xh-part="root">
                <div data-xh-part="control">
                  <input data-xh-part="input" aria-label="键盘 备注" />
                </div>
              </div>
            </xh-text-field>
          </div>
        </div>
        <div data-xh-part="row" value="l2">
          <div data-xh-part="cell" value="item">鼠标</div>
          <div data-xh-part="cell" value="count">
            <xh-number-field default-value="3" min="0" size="sm">
              <div data-xh-part="root">
                <div data-xh-part="control">
                  <input data-xh-part="input" aria-label="鼠标 数量" />
                </div>
              </div>
            </xh-number-field>
          </div>
          <div data-xh-part="cell" value="note">
            <xh-text-field default-value="无线" placeholder="可以打空格" size="sm">
              <div data-xh-part="root">
                <div data-xh-part="control">
                  <input data-xh-part="input" aria-label="鼠标 备注" />
                </div>
              </div>
            </xh-text-field>
          </div>
        </div>
        <div data-xh-part="row" value="l3">
          <div data-xh-part="cell" value="item">显示器支架</div>
          <div data-xh-part="cell" value="count">
            <xh-number-field default-value="1" min="0" size="sm">
              <div data-xh-part="root">
                <div data-xh-part="control">
                  <input data-xh-part="input" aria-label="显示器支架 数量" />
                </div>
              </div>
            </xh-number-field>
          </div>
          <div data-xh-part="cell" value="note">
            <xh-text-field placeholder="可以打空格" size="sm">
              <div data-xh-part="root">
                <div data-xh-part="control">
                  <input data-xh-part="input" aria-label="显示器支架 备注" />
                </div>
              </div>
            </xh-text-field>
          </div>
        </div>
      </div>
    </div>
  </xh-table>
  <span id="table-edit-total" data-demo-output></span>
</div>

<script type="module">
  const stage = document.getElementById("table-edit");
  const table = stage.querySelector("#table-edit-table");
  const total = stage.querySelector("#table-edit-total");

  table.columns = [
    { id: "item", label: "条目", width: "9rem" },
    { id: "count", label: "数量", width: "6rem" },
    { id: "note", label: "备注" },
  ];
  // 行序不随编辑变化，rows 给一次即可
  table.rows = [{ id: "l1" }, { id: "l2" }, { id: "l3" }];

  // 每个数字框的当前数量各记一份，合计从这里读
  const counts = new Map();

  function sum() {
    let n = 0;
    for (const count of counts.values()) n += count || 0;
    total.textContent = `合计 ${n} 件`;
  }

  for (const field of table.querySelectorAll("xh-number-field")) {
    counts.set(field, Number(field.getAttribute("default-value")));
    field.addEventListener("value-change", (event) => {
      counts.set(field, event.detail.valueAsNumber);
      sum();
    });
  }

  for (const field of table.querySelectorAll("xh-number-field, xh-text-field")) {
    // 掐断冒泡：不然上下键与 Home/End 会被表体收走去搬焦点行
    field.addEventListener("keydown", (event) => {
      event.stopPropagation();
      // Escape 把焦点交还所在行，表体的方向键随即恢复
      if (event.key === "Escape")
        field.closest('[data-xh-part="row"]').focus();
    });
  }

  sum();
</script>
```

### 多级表头与表头分组

列给出 children 即为分组：表头按 headerRows 逐层渲染，分组格的跨列数、行号与较浅列头的纵向跨行都由表格算出

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";

// 分组只在表头占格：列号、列宽与数据都按叶子列算，分组内的叶子列要给出宽度
const columns = [
  { id: "team", label: "小组", width: "8rem" },
  {
    id: "h1",
    label: "上半年",
    children: [
      { id: "q1", label: "Q1", width: "5rem" },
      { id: "q2", label: "Q2", width: "5rem" },
    ],
  },
  {
    id: "h2",
    label: "下半年",
    children: [
      { id: "q3", label: "Q3", width: "5rem" },
      { id: "q4", label: "Q4", width: "5rem" },
    ],
  },
];

const teams = [
  { id: "t1", team: "平台研发", q1: 12, q2: 15, q3: 18, q4: 21 },
  { id: "t2", team: "前端体验", q1: 9, q2: 11, q3: 14, q4: 16 },
  { id: "t3", team: "基础架构", q1: 7, q2: 8, q3: 10, q4: 12 },
];

const rows = teams.map(t => ({ id: t.id }));
const leaves = ["team", "q1", "q2", "q3", "q4"] as const;
</script>

<template>
  <div style="width: 100%; max-width: 620px">
    <XhTableRoot v-slot="{ headerRows }" :columns="columns" :rows="rows">
      <XhTableCaption>季度交付单量</XhTableCaption>
      <XhTableHeader>
        <!-- 每层一行，写明第几行；「小组」在第一行纵向跨满两行，第二行那一格是占位，照样渲 -->
        <XhTableRow v-for="(cells, i) in headerRows" :key="i" :level="i + 1">
          <XhTableColumnHeader v-for="cell in cells" :key="cell.id" :value="cell.id">
            <XhTableColumnLabel>{{ cell.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="t in teams" :key="t.id" :value="t.id">
          <XhTableCell v-for="id in leaves" :key="id" :value="id">{{ t[id] }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

// 分组只在表头占格：列号、列宽与数据都按叶子列算，分组内的叶子列要给出宽度
const columns = [
  { id: "team", label: "小组", width: "8rem" },
  {
    id: "h1",
    label: "上半年",
    children: [
      { id: "q1", label: "Q1", width: "5rem" },
      { id: "q2", label: "Q2", width: "5rem" },
    ],
  },
  {
    id: "h2",
    label: "下半年",
    children: [
      { id: "q3", label: "Q3", width: "5rem" },
      { id: "q4", label: "Q4", width: "5rem" },
    ],
  },
];

const teams = [
  { id: "t1", team: "平台研发", q1: 12, q2: 15, q3: 18, q4: 21 },
  { id: "t2", team: "前端体验", q1: 9, q2: 11, q3: 14, q4: 16 },
  { id: "t3", team: "基础架构", q1: 7, q2: 8, q3: 10, q4: 12 },
];

const rows = teams.map(t => ({ id: t.id }));
const leaves = ["team", "q1", "q2", "q3", "q4"] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: 620 }}>
      <XhTableRoot columns={columns} rows={rows}>
        {({ headerRows }) => (
          <>
            <XhTableCaption>季度交付单量</XhTableCaption>
            <XhTableHeader>
              {/* 每层一行，写明第几行；「小组」在第一行纵向跨满两行，第二行那一格是占位，照样渲 */}
              {headerRows.map((cells, i) => (
                <XhTableRow key={i} level={i + 1}>
                  {cells.map(cell => (
                    <XhTableColumnHeader key={cell.id} value={cell.id}>
                      <XhTableColumnLabel>{cell.label}</XhTableColumnLabel>
                    </XhTableColumnHeader>
                  ))}
                </XhTableRow>
              ))}
            </XhTableHeader>
            <XhTableBody>
              {teams.map(t => (
                <XhTableRow key={t.id} value={t.id}>
                  {leaves.map(id => <XhTableCell key={id} value={id}>{t[id]}</XhTableCell>)}
                </XhTableRow>
              ))}
            </XhTableBody>
          </>
        )}
      </XhTableRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 620px">
  <xh-table id="table-group-header">
    <div data-xh-part="root">
      <div data-xh-part="caption">季度交付单量</div>
      <!-- 表头按 headerRows 逐层铺：每层一行，row 上写 level -->
      <div data-xh-part="header" data-header></div>
      <div data-xh-part="body" data-body></div>
    </div>
  </xh-table>
</div>

<script type="module">
  const table = document.getElementById("table-group-header");
  const header = table.querySelector("[data-header]");
  const body = table.querySelector("[data-body]");

  // 分组只在表头占格：列号、列宽与数据都按叶子列算，分组内的叶子列要给出宽度
  const columns = [
    { id: "team", label: "小组", width: "8rem" },
    {
      id: "h1",
      label: "上半年",
      children: [
        { id: "q1", label: "Q1", width: "5rem" },
        { id: "q2", label: "Q2", width: "5rem" },
      ],
    },
    {
      id: "h2",
      label: "下半年",
      children: [
        { id: "q3", label: "Q3", width: "5rem" },
        { id: "q4", label: "Q4", width: "5rem" },
      ],
    },
  ];
  const teams = [
    { id: "t1", team: "平台研发", q1: 12, q2: 15, q3: 18, q4: 21 },
    { id: "t2", team: "前端体验", q1: 9, q2: 11, q3: 14, q4: 16 },
    { id: "t3", team: "基础架构", q1: 7, q2: 8, q3: 10, q4: 12 },
  ];
  const leaves = ["team", "q1", "q2", "q3", "q4"];

  table.columns = columns;
  table.rows = teams.map(t => ({ id: t.id }));

  function part(tag, name, attrs = {}, text) {
    const el = document.createElement(tag);
    el.dataset.xhPart = name;
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
    if (text != null) el.textContent = text;
    return el;
  }

  // 「小组」在第一行纵向跨满两行，第二行那一格是占位，照样铺
  header.replaceChildren(...table.headerRows.map((cells, i) => {
    const row = part("div", "row", { level: i + 1 });
    row.append(...cells.map((cell) => {
      const th = part("div", "column-header", { value: cell.id });
      th.append(part("span", "column-label", {}, cell.label ?? ""));
      return th;
    }));
    return row;
  }));
  body.replaceChildren(...teams.map((t) => {
    const row = part("div", "row", { value: t.id });
    row.append(...leaves.map(id => part("div", "cell", { value: id }, t[id])));
    return row;
  }));
</script>
```

### 列过滤

过滤按钮是列标题中的一段内容，过滤结果就是宿主计算后传入的 rows；表头是表体的兄弟，按钮上的按键不会被表体接管

```vue
<script setup lang="ts">
import { FilterIcon } from "@xihan-ui/icons";
import {
  XhButton,
  XhCheckboxGroupRoot,
  XhIcon,
  XhPopoverContent,
  XhPopoverPositioner,
  XhPopoverRoot,
  XhPopoverTitle,
  XhPopoverTrigger,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableEmpty,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

const columns = [
  { id: "name", label: "姓名", width: "7rem" },
  { id: "dept", label: "部门", width: "9rem" },
  { id: "city", label: "城市" },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发", city: "杭州" },
  { id: "u2", name: "钱二", dept: "前端体验", city: "上海" },
  { id: "u3", name: "孙三", dept: "基础架构", city: "北京" },
  { id: "u4", name: "李四", dept: "前端体验", city: "杭州" },
  { id: "u5", name: "周五", dept: "质量保障", city: "成都" },
  { id: "u6", name: "吴六", dept: "平台研发", city: "上海" },
];

const deptOptions = [...new Set(members.map(m => m.dept))].map(d => ({ value: d, label: d }));
const cityOptions = [...new Set(members.map(m => m.city))].map(c => ({ value: c, label: c }));

// 过滤态由宿主持有，一个都没勾就是不过滤
const deptFilter = ref<string[]>([]);
const cityFilter = ref<string[]>([]);

const visible = computed(() =>
  members.filter(
    m =>
      (deptFilter.value.length === 0 || deptFilter.value.includes(m.dept))
      && (cityFilter.value.length === 0 || cityFilter.value.includes(m.city)),
  ),
);

// 行序的事实源跟着过滤结果走
const rows = computed(() => visible.value.map(m => ({ id: m.id })));

const menuStyle = { display: "grid", gap: "6px", minInlineSize: "8rem" };
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot :columns="columns" :rows="rows">
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader value="name"><XhTableColumnLabel>姓名</XhTableColumnLabel></XhTableColumnHeader>
          <XhTableColumnHeader value="dept">
            <XhTableColumnLabel>部门</XhTableColumnLabel>
            <XhPopoverRoot placement="bottom-start" size="sm">
              <XhPopoverTrigger
                aria-label="按部门过滤"
                :style="deptFilter.length ? { color: 'var(--xh-fg-brand)' } : undefined"
              >
                <XhIcon :icon="FilterIcon" />
              </XhPopoverTrigger>
              <XhPopoverPositioner>
                <XhPopoverContent>
                  <XhPopoverTitle>按部门过滤</XhPopoverTitle>
                  <div :style="menuStyle">
                    <XhCheckboxGroupRoot v-model:value="deptFilter" :collection="deptOptions" aria-label="部门" size="sm" />
                    <XhButton size="sm" variant="outline" @click="deptFilter = []">不限</XhButton>
                  </div>
                </XhPopoverContent>
              </XhPopoverPositioner>
            </XhPopoverRoot>
          </XhTableColumnHeader>
          <XhTableColumnHeader value="city">
            <XhTableColumnLabel>城市</XhTableColumnLabel>
            <XhPopoverRoot placement="bottom-start" size="sm">
              <XhPopoverTrigger
                aria-label="按城市过滤"
                :style="cityFilter.length ? { color: 'var(--xh-fg-brand)' } : undefined"
              >
                <XhIcon :icon="FilterIcon" />
              </XhPopoverTrigger>
              <XhPopoverPositioner>
                <XhPopoverContent>
                  <XhPopoverTitle>按城市过滤</XhPopoverTitle>
                  <div :style="menuStyle">
                    <XhCheckboxGroupRoot v-model:value="cityFilter" :collection="cityOptions" aria-label="城市" size="sm" />
                    <XhButton size="sm" variant="outline" @click="cityFilter = []">不限</XhButton>
                  </div>
                </XhPopoverContent>
              </XhPopoverPositioner>
            </XhPopoverRoot>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="m in visible" :key="m.id" :value="m.id">
          <XhTableCell value="name">{{ m.name }}</XhTableCell>
          <XhTableCell value="dept">{{ m.dept }}</XhTableCell>
          <XhTableCell value="city">{{ m.city }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
      <XhTableEmpty>这组条件下没有人。</XhTableEmpty>
    </XhTableRoot>
    <span data-demo-output>
      命中 {{ visible.length }} / {{ members.length }} 人 · 部门：{{
        deptFilter.length ? deptFilter.join("、") : "不限"
      }}
      · 城市：{{ cityFilter.length ? cityFilter.join("、") : "不限" }}
    </span>
  </div>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { FilterIcon } from "@xihan-ui/icons";
import {
  XhButton,
  XhCheckboxGroupRoot,
  XhIcon,
  XhPopoverContent,
  XhPopoverPositioner,
  XhPopoverRoot,
  XhPopoverTitle,
  XhPopoverTrigger,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableEmpty,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { useMemo, useState } from "react";

const columns = [
  { id: "name", label: "姓名", width: "7rem" },
  { id: "dept", label: "部门", width: "9rem" },
  { id: "city", label: "城市" },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发", city: "杭州" },
  { id: "u2", name: "钱二", dept: "前端体验", city: "上海" },
  { id: "u3", name: "孙三", dept: "基础架构", city: "北京" },
  { id: "u4", name: "李四", dept: "前端体验", city: "杭州" },
  { id: "u5", name: "周五", dept: "质量保障", city: "成都" },
  { id: "u6", name: "吴六", dept: "平台研发", city: "上海" },
];

const deptOptions = [...new Set(members.map(m => m.dept))].map(d => ({ value: d, label: d }));
const cityOptions = [...new Set(members.map(m => m.city))].map(c => ({ value: c, label: c }));

const menuStyle: CSSProperties = { display: "grid", gap: "6px", minInlineSize: "8rem" };

export default function Demo(): ReactNode {
  // 过滤态由宿主持有，一个都没勾就是不过滤
  const [deptFilter, setDeptFilter] = useState<string[]>([]);
  const [cityFilter, setCityFilter] = useState<string[]>([]);

  const visible = useMemo(
    () =>
      members.filter(
        m =>
          (deptFilter.length === 0 || deptFilter.includes(m.dept))
          && (cityFilter.length === 0 || cityFilter.includes(m.city)),
      ),
    [deptFilter, cityFilter],
  );

  // 行序的事实源跟着过滤结果走
  const rows = useMemo(() => visible.map(m => ({ id: m.id })), [visible]);

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot columns={columns} rows={rows}>
        <XhTableHeader>
          <XhTableRow>
            <XhTableColumnHeader value="name"><XhTableColumnLabel>姓名</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="dept">
              <XhTableColumnLabel>部门</XhTableColumnLabel>
              <XhPopoverRoot placement="bottom-start" size="sm">
                <XhPopoverTrigger
                  aria-label="按部门过滤"
                  style={deptFilter.length ? { color: "var(--xh-fg-brand)" } : undefined}
                >
                  <XhIcon icon={FilterIcon} />
                </XhPopoverTrigger>
                <XhPopoverPositioner>
                  <XhPopoverContent>
                    <XhPopoverTitle>按部门过滤</XhPopoverTitle>
                    <div style={menuStyle}>
                      <XhCheckboxGroupRoot
                        value={deptFilter}
                        onValueChange={details => setDeptFilter(details.value)}
                        collection={deptOptions}
                        aria-label="部门"
                        size="sm"
                      />
                      <XhButton size="sm" variant="outline" onClick={() => setDeptFilter([])}>不限</XhButton>
                    </div>
                  </XhPopoverContent>
                </XhPopoverPositioner>
              </XhPopoverRoot>
            </XhTableColumnHeader>
            <XhTableColumnHeader value="city">
              <XhTableColumnLabel>城市</XhTableColumnLabel>
              <XhPopoverRoot placement="bottom-start" size="sm">
                <XhPopoverTrigger
                  aria-label="按城市过滤"
                  style={cityFilter.length ? { color: "var(--xh-fg-brand)" } : undefined}
                >
                  <XhIcon icon={FilterIcon} />
                </XhPopoverTrigger>
                <XhPopoverPositioner>
                  <XhPopoverContent>
                    <XhPopoverTitle>按城市过滤</XhPopoverTitle>
                    <div style={menuStyle}>
                      <XhCheckboxGroupRoot
                        value={cityFilter}
                        onValueChange={details => setCityFilter(details.value)}
                        collection={cityOptions}
                        aria-label="城市"
                        size="sm"
                      />
                      <XhButton size="sm" variant="outline" onClick={() => setCityFilter([])}>不限</XhButton>
                    </div>
                  </XhPopoverContent>
                </XhPopoverPositioner>
              </XhPopoverRoot>
            </XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {visible.map(m => (
            <XhTableRow key={m.id} value={m.id}>
              <XhTableCell value="name">{m.name}</XhTableCell>
              <XhTableCell value="dept">{m.dept}</XhTableCell>
              <XhTableCell value="city">{m.city}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
        <XhTableEmpty>这组条件下没有人。</XhTableEmpty>
      </XhTableRoot>
      <span data-demo-output>
        {`命中 ${visible.length} / ${members.length} 人 · 部门：${deptFilter.length ? deptFilter.join("、") : "不限"} · 城市：${cityFilter.length ? cityFilter.join("、") : "不限"}`}
      </span>
    </div>
  );
}
```

```html
<div id="table-filter" style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table id="table-filter-table">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
          <div data-xh-part="column-header" value="dept">
            <span data-xh-part="column-label">部门</span>
            <xh-popover placement="bottom-start" size="sm">
              <button data-xh-part="trigger" aria-label="按部门过滤" data-mark><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 5h17L14 12.5V19l-4 2v-8.5L3.5 5Z"/></svg></button>
              <div data-xh-part="positioner">
                <div data-xh-part="content">
                  <h2 data-xh-part="title">按部门过滤</h2>
                  <div style="display: grid; gap: 6px; min-inline-size: 8rem">
                    <xh-checkbox-group id="table-filter-dept" size="sm">
                      <div data-xh-part="root" aria-label="部门">
                        <div data-xh-part="item" value="平台研发">
                          <input data-xh-part="hidden-input" />
                          <span data-xh-part="indicator"></span>
                          <span data-xh-part="item-text">平台研发</span>
                        </div>
                        <div data-xh-part="item" value="前端体验">
                          <input data-xh-part="hidden-input" />
                          <span data-xh-part="indicator"></span>
                          <span data-xh-part="item-text">前端体验</span>
                        </div>
                        <div data-xh-part="item" value="基础架构">
                          <input data-xh-part="hidden-input" />
                          <span data-xh-part="indicator"></span>
                          <span data-xh-part="item-text">基础架构</span>
                        </div>
                        <div data-xh-part="item" value="质量保障">
                          <input data-xh-part="hidden-input" />
                          <span data-xh-part="indicator"></span>
                          <span data-xh-part="item-text">质量保障</span>
                        </div>
                      </div>
                    </xh-checkbox-group>
                    <xh-button id="table-filter-dept-clear" size="sm" variant="outline">
                      <button data-xh-part="root">不限</button>
                    </xh-button>
                  </div>
                </div>
              </div>
            </xh-popover>
          </div>
          <div data-xh-part="column-header" value="city">
            <span data-xh-part="column-label">城市</span>
            <xh-popover placement="bottom-start" size="sm">
              <button data-xh-part="trigger" aria-label="按城市过滤" data-mark><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 5h17L14 12.5V19l-4 2v-8.5L3.5 5Z"/></svg></button>
              <div data-xh-part="positioner">
                <div data-xh-part="content">
                  <h2 data-xh-part="title">按城市过滤</h2>
                  <div style="display: grid; gap: 6px; min-inline-size: 8rem">
                    <xh-checkbox-group id="table-filter-city" size="sm">
                      <div data-xh-part="root" aria-label="城市">
                        <div data-xh-part="item" value="杭州">
                          <input data-xh-part="hidden-input" />
                          <span data-xh-part="indicator"></span>
                          <span data-xh-part="item-text">杭州</span>
                        </div>
                        <div data-xh-part="item" value="上海">
                          <input data-xh-part="hidden-input" />
                          <span data-xh-part="indicator"></span>
                          <span data-xh-part="item-text">上海</span>
                        </div>
                        <div data-xh-part="item" value="北京">
                          <input data-xh-part="hidden-input" />
                          <span data-xh-part="indicator"></span>
                          <span data-xh-part="item-text">北京</span>
                        </div>
                        <div data-xh-part="item" value="成都">
                          <input data-xh-part="hidden-input" />
                          <span data-xh-part="indicator"></span>
                          <span data-xh-part="item-text">成都</span>
                        </div>
                      </div>
                    </xh-checkbox-group>
                    <xh-button id="table-filter-city-clear" size="sm" variant="outline">
                      <button data-xh-part="root">不限</button>
                    </xh-button>
                  </div>
                </div>
              </div>
            </xh-popover>
          </div>
        </div>
      </div>
      <div data-xh-part="body"></div>
      <div data-xh-part="empty">这组条件下没有人。</div>
    </div>
  </xh-table>
  <span id="table-filter-value" data-demo-output></span>
</div>

<script type="module">
  const members = [
    { id: "u1", name: "赵一", dept: "平台研发", city: "杭州" },
    { id: "u2", name: "钱二", dept: "前端体验", city: "上海" },
    { id: "u3", name: "孙三", dept: "基础架构", city: "北京" },
    { id: "u4", name: "李四", dept: "前端体验", city: "杭州" },
    { id: "u5", name: "周五", dept: "质量保障", city: "成都" },
    { id: "u6", name: "吴六", dept: "平台研发", city: "上海" },
  ];

  const stage = document.getElementById("table-filter");
  const table = stage.querySelector("#table-filter-table");
  const body = table.querySelector('[data-xh-part="body"]');
  const readout = stage.querySelector("#table-filter-value");

  table.columns = [
    { id: "name", label: "姓名", width: "7rem" },
    { id: "dept", label: "部门", width: "9rem" },
    { id: "city", label: "城市" },
  ];

  // 行节点建一次，过滤只决定谁留在表体里
  const nodes = new Map(
    members.map((m) => {
      const row = document.createElement("div");
      row.dataset.xhPart = "row";
      row.setAttribute("value", m.id);
      for (const id of ["name", "dept", "city"]) {
        const cell = document.createElement("div");
        cell.dataset.xhPart = "cell";
        cell.setAttribute("value", id);
        cell.textContent = m[id];
        row.append(cell);
      }
      return [m.id, row];
    }),
  );

  // 过滤态由宿主持有，一个都没勾就是不过滤
  const picked = { dept: [], city: [] };

  function render() {
    const { dept, city } = picked;
    const visible = members.filter(
      (m) =>
        (dept.length === 0 || dept.includes(m.dept)) &&
        (city.length === 0 || city.includes(m.city)),
    );

    // 行序的事实源跟着过滤结果走
    table.rows = visible.map((m) => ({ id: m.id }));
    body.replaceChildren(...visible.map((m) => nodes.get(m.id)));

    for (const mark of stage.querySelectorAll("[data-mark]")) {
      const field = mark.closest('[data-xh-part="column-header"]').getAttribute("value");
      mark.innerHTML = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 5h17L14 12.5V19l-4 2v-8.5L3.5 5Z"/></svg>`;
      mark.style.color = picked[field].length ? "var(--xh-fg-brand)" : "";
    }

    readout.textContent = `命中 ${visible.length} / ${members.length} 人 · 部门：${
      dept.length ? dept.join("、") : "不限"
    } · 城市：${city.length ? city.join("、") : "不限"}`;
  }

  // 两组勾选受控：勾选与「不限」都经这里写回
  for (const field of Object.keys(picked)) {
    const group = document.getElementById(`table-filter-${field}`);
    const apply = (next) => {
      picked[field] = next;
      group.value = next;
      render();
    };
    group.value = picked[field];
    group.addEventListener("value-change", (event) => apply(event.detail.value));
    document.getElementById(`table-filter-${field}-clear`).addEventListener("click", () => apply([]));
  }

  render();
</script>
```

### 树形表格

rows 按契约就是一条已摊平的可见行序列：层级三项逐行声明，缩进落在首格的内边距上

```vue
<script setup lang="ts">
import { ChevronRightIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

interface Node {
  id: string;
  label: string;
  owner: string;
  children?: Node[];
}

const columns = [
  { id: "name", label: "组织", width: "13rem" },
  { id: "owner", label: "负责人" },
];

const tree: Node[] = [
  {
    id: "rd",
    label: "研发中心",
    owner: "赵一",
    children: [
      {
        id: "rd-web",
        label: "前端组",
        owner: "钱二",
        children: [
          { id: "rd-web-1", label: "组件库", owner: "孙三" },
          { id: "rd-web-2", label: "控制台", owner: "李四" },
        ],
      },
      { id: "rd-api", label: "服务端组", owner: "周五" },
    ],
  },
  {
    id: "ops",
    label: "运维中心",
    owner: "吴六",
    children: [{ id: "ops-1", label: "值班平台", owner: "郑七" }],
  },
];

const expanded = ref<string[]>(["rd"]);

interface FlatRow {
  id: string;
  label: string;
  owner: string;
  level: number;
  pos: number;
  size: number;
  branch: boolean;
  open: boolean;
}

// 收起分支的子树整段不出现在序列里，行号因此永远连续
const flat = computed<FlatRow[]>(() => {
  const out: FlatRow[] = [];
  const walk = (nodes: Node[], level: number): void => {
    nodes.forEach((node, i) => {
      const branch = !!node.children?.length;
      const open = branch && expanded.value.includes(node.id);
      out.push({
        id: node.id,
        label: node.label,
        owner: node.owner,
        level,
        pos: i + 1,
        size: nodes.length,
        branch,
        open,
      });
      if (open)
        walk(node.children!, level + 1);
    });
  };
  walk(tree, 1);
  return out;
});

const rows = computed(() => flat.value.map(row => ({ id: row.id })));

function toggle(id: string): void {
  expanded.value = expanded.value.includes(id)
    ? expanded.value.filter(v => v !== id)
    : [...expanded.value, id];
}

// 焦点行是父级时左右方向键切换开合；连接层遇到不可展开的行原样放行这两个键
function onBodyKeydown(event: KeyboardEvent, focused: string | null): void {
  if (focused == null)
    return;
  const row = flat.value.find(r => r.id === focused);
  if (!row?.branch)
    return;
  const wantOpen = event.key === "ArrowRight";
  const wantClose = event.key === "ArrowLeft";
  if ((wantOpen && !row.open) || (wantClose && row.open)) {
    event.preventDefault();
    toggle(focused);
  }
}

const twistyStyle = {
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  justifyContent: "center",
  inlineSize: "1rem",
  blockSize: "1rem",
  cursor: "pointer",
};
</script>

<template>
  <div style="width: 100%; max-width: 520px; display: grid; gap: 12px">
    <!-- 行有层级，root 报 treegrid -->
    <XhTableRoot v-slot="{ focusedRow }" :columns="columns" :rows="rows" role="treegrid">
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody @keydown="onBodyKeydown($event, focusedRow)">
        <XhTableRow
          v-for="row in flat"
          :key="row.id"
          :value="row.id"
          :aria-level="row.level"
          :aria-posinset="row.pos"
          :aria-setsize="row.size"
          :aria-expanded="row.branch ? String(row.open) : undefined"
        >
          <!-- 缩进是首格的内边距，与层级号同源 -->
          <XhTableCell
            value="name"
            :style="{ paddingInlineStart: `${row.level * 16}px` }"
          >
            <!-- 开合箭头只服务指针，键盘那一路走左右方向键，因此对读屏隐藏 -->
            <span
              v-if="row.branch"
              aria-hidden="true"
              :style="twistyStyle"
              @click="toggle(row.id)"
            >
              <XhIcon
                :icon="ChevronRightIcon"
                :style="{ rotate: row.open ? '90deg' : '0deg' }"
              />
            </span>
            <span v-else aria-hidden="true" :style="twistyStyle" />
            {{ row.label }}
          </XhTableCell>
          <XhTableCell value="owner">{{ row.owner }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>展开：{{ expanded.length ? expanded.join("、") : "（无）" }}</span>
  </div>
</template>
```

```tsx
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { ChevronRightIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { useMemo, useState } from "react";

interface Node {
  id: string;
  label: string;
  owner: string;
  children?: Node[];
}

const columns = [
  { id: "name", label: "组织", width: "13rem" },
  { id: "owner", label: "负责人" },
];

const tree: Node[] = [
  {
    id: "rd",
    label: "研发中心",
    owner: "赵一",
    children: [
      {
        id: "rd-web",
        label: "前端组",
        owner: "钱二",
        children: [
          { id: "rd-web-1", label: "组件库", owner: "孙三" },
          { id: "rd-web-2", label: "控制台", owner: "李四" },
        ],
      },
      { id: "rd-api", label: "服务端组", owner: "周五" },
    ],
  },
  {
    id: "ops",
    label: "运维中心",
    owner: "吴六",
    children: [{ id: "ops-1", label: "值班平台", owner: "郑七" }],
  },
];

interface FlatRow {
  id: string;
  label: string;
  owner: string;
  level: number;
  pos: number;
  size: number;
  branch: boolean;
  open: boolean;
}

const twistyStyle: CSSProperties = {
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  justifyContent: "center",
  inlineSize: "1rem",
  blockSize: "1rem",
  cursor: "pointer",
};

export default function Demo(): ReactNode {
  const [expanded, setExpanded] = useState<string[]>(["rd"]);

  // 收起分支的子树整段不出现在序列里，行号因此永远连续
  const flat = useMemo<FlatRow[]>(() => {
    const out: FlatRow[] = [];
    const walk = (nodes: Node[], level: number): void => {
      nodes.forEach((node, i) => {
        const branch = !!node.children?.length;
        const open = branch && expanded.includes(node.id);
        out.push({
          id: node.id,
          label: node.label,
          owner: node.owner,
          level,
          pos: i + 1,
          size: nodes.length,
          branch,
          open,
        });
        if (open)
          walk(node.children!, level + 1);
      });
    };
    walk(tree, 1);
    return out;
  }, [expanded]);

  const rows = useMemo(() => flat.map(row => ({ id: row.id })), [flat]);

  function toggle(id: string): void {
    setExpanded(prev => (prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]));
  }

  // 焦点行是父级时左右方向键切换开合；连接层遇到不可展开的行原样放行这两个键
  function onBodyKeydown(event: KeyboardEvent<HTMLDivElement>, focused: string | null): void {
    if (focused == null)
      return;
    const row = flat.find(r => r.id === focused);
    if (!row?.branch)
      return;
    const wantOpen = event.key === "ArrowRight";
    const wantClose = event.key === "ArrowLeft";
    if ((wantOpen && !row.open) || (wantClose && row.open)) {
      event.preventDefault();
      toggle(focused);
    }
  }

  return (
    <div style={{ width: "100%", maxWidth: "520px", display: "grid", gap: "12px" }}>
      {/* 行有层级，root 报 treegrid */}
      <XhTableRoot columns={columns} rows={rows} role="treegrid">
        {({ focusedRow }) => (
          <>
            <XhTableHeader>
              <XhTableRow>
                {columns.map(col => (
                  <XhTableColumnHeader key={col.id} value={col.id}>
                    <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                  </XhTableColumnHeader>
                ))}
              </XhTableRow>
            </XhTableHeader>
            <XhTableBody onKeyDown={event => onBodyKeydown(event, focusedRow)}>
              {flat.map(row => (
                <XhTableRow
                  key={row.id}
                  value={row.id}
                  aria-level={row.level}
                  aria-posinset={row.pos}
                  aria-setsize={row.size}
                  aria-expanded={row.branch ? row.open : undefined}
                >
                  {/* 缩进是首格的内边距，与层级号同源 */}
                  <XhTableCell
                    value="name"
                    style={{ paddingInlineStart: `${row.level * 16}px` }}
                  >
                    {/* 开合箭头只服务指针，键盘那一路走左右方向键，因此对读屏隐藏 */}
                    {row.branch
                      ? (
                          <span
                            aria-hidden="true"
                            style={twistyStyle}
                            onClick={() => toggle(row.id)}
                          >
                            <XhIcon
                              icon={ChevronRightIcon}
                              style={{ rotate: row.open ? "90deg" : "0deg" }}
                            />
                          </span>
                        )
                      : <span aria-hidden="true" style={twistyStyle} />}
                    {row.label}
                  </XhTableCell>
                  <XhTableCell value="owner">{row.owner}</XhTableCell>
                </XhTableRow>
              ))}
            </XhTableBody>
          </>
        )}
      </XhTableRoot>
      <span data-demo-output>{`展开：${expanded.length ? expanded.join("、") : "（无）"}`}</span>
    </div>
  );
}
```

```html
<div id="table-tree-rows" style="width: 100%; max-width: 520px; display: grid; gap: 12px">
  <xh-table data-host>
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">组织</span></div>
          <div data-xh-part="column-header" value="owner"><span data-xh-part="column-label">负责人</span></div>
        </div>
      </div>
      <div data-xh-part="body" data-body></div>
    </div>
  </xh-table>
  <span data-readout data-demo-output></span>
</div>

<script type="module">
  const scope = document.getElementById("table-tree-rows");
  const table = scope.querySelector("[data-host]");
  const body = scope.querySelector("[data-body]");
  const readout = scope.querySelector("[data-readout]");

  table.columns = [
    { id: "name", label: "组织", width: "13rem" },
    { id: "owner", label: "负责人" },
  ];

  const tree = [
    {
      id: "rd",
      label: "研发中心",
      owner: "赵一",
      children: [
        {
          id: "rd-web",
          label: "前端组",
          owner: "钱二",
          children: [
            { id: "rd-web-1", label: "组件库", owner: "孙三" },
            { id: "rd-web-2", label: "控制台", owner: "李四" },
          ],
        },
        { id: "rd-api", label: "服务端组", owner: "周五" },
      ],
    },
    {
      id: "ops",
      label: "运维中心",
      owner: "吴六",
      children: [{ id: "ops-1", label: "值班平台", owner: "郑七" }],
    },
  ];

  let expanded = ["rd"];

  // 收起分支的子树整段不出现在序列里，行号因此永远连续
  function flatten() {
    const out = [];
    const walk = (nodes, level) => {
      nodes.forEach((node, i) => {
        const branch = !!node.children?.length;
        const open = branch && expanded.includes(node.id);
        out.push({ ...node, level, pos: i + 1, size: nodes.length, branch, open });
        if (open) walk(node.children, level + 1);
      });
    };
    walk(tree, 1);
    return out;
  }

  const TWISTY_STYLE =
    "display: inline-flex; flex: none; align-items: center; justify-content: center; inline-size: 1rem; block-size: 1rem";
  const CHEVRON = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6L15 12L9 18"/></svg>`;

  function rowNode(row) {
    const el = document.createElement("div");
    el.dataset.xhPart = "row";
    el.setAttribute("value", row.id);
    // 层级三件套逐行自报：摊平的序列在 DOM 上不嵌套，层级只能这样说出来
    el.setAttribute("aria-level", String(row.level));
    el.setAttribute("aria-posinset", String(row.pos));
    el.setAttribute("aria-setsize", String(row.size));
    if (row.branch) el.setAttribute("aria-expanded", String(row.open));

    const name = document.createElement("div");
    name.dataset.xhPart = "cell";
    name.setAttribute("value", "name");
    // 缩进是首格的内边距，与层级号同源
    name.style.paddingInlineStart = `${row.level * 16}px`;
    // 开合箭头只服务指针，键盘那一路走左右方向键，因此对读屏隐藏
    const twisty = document.createElement("span");
    twisty.setAttribute("aria-hidden", "true");
    twisty.setAttribute("style", TWISTY_STYLE);
    if (row.branch) {
      twisty.dataset.twisty = row.id;
      twisty.style.cursor = "pointer";
      twisty.style.rotate = row.open ? "90deg" : "0deg";
      twisty.innerHTML = CHEVRON;
    }
    name.append(twisty, row.label);

    const owner = document.createElement("div");
    owner.dataset.xhPart = "cell";
    owner.setAttribute("value", "owner");
    owner.textContent = row.owner;

    el.append(name, owner);
    return el;
  }

  function render() {
    const flat = flatten();
    table.rows = flat.map((row) => ({ id: row.id }));
    body.replaceChildren(...flat.map(rowNode));
    readout.textContent = `展开：${expanded.length ? expanded.join("、") : "（无）"}`;
  }

  function toggle(id) {
    expanded = expanded.includes(id)
      ? expanded.filter((value) => value !== id)
      : [...expanded, id];
    render();
  }

  body.addEventListener("click", (event) => {
    const twisty = event.target.closest("[data-twisty]");
    if (twisty) toggle(twisty.dataset.twisty);
  });

  // 焦点行是父级时左右方向键切换开合；连接层遇到不可展开的行原样放行这两个键
  body.addEventListener("keydown", (event) => {
    const el = event.target.closest('[data-xh-part="row"]');
    if (!el) return;
    const id = el.getAttribute("value");
    const row = flatten().find((item) => item.id === id);
    if (!row?.branch) return;
    const wantOpen = event.key === "ArrowRight";
    const wantClose = event.key === "ArrowLeft";
    if ((wantOpen && !row.open) || (wantClose && row.open)) {
      event.preventDefault();
      toggle(id);
    }
  });

  render();
</script>
```

### 拖拽调整列宽

列上标注 resizable 才识别改宽把手；拖出表头仍跟随，方向键一次 8px、按住 Shift 一次 40px

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableColumnResizeTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { ref } from "vue";

// 列宽写成数字即按 px 处理；minWidth / maxWidth 是拖动的上下限
const columns = [
  { id: "name", label: "姓名", width: 120, resizable: true, minWidth: 72 },
  { id: "dept", label: "部门", width: 150, resizable: true, minWidth: 90, maxWidth: 260 },
  { id: "city", label: "城市", width: 120 },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发", city: "杭州" },
  { id: "u2", name: "钱二", dept: "前端体验", city: "上海" },
  { id: "u3", name: "孙三", dept: "基础架构", city: "北京" },
  { id: "u4", name: "李四", dept: "质量保障", city: "成都" },
];

const rows = members.map(m => ({ id: m.id }));

// 改宽落在列偏好里，可以直接存起来下次还原
const preference = ref<Record<string, unknown>>({});
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot
      v-model:column-preference="preference"
      :columns="columns"
      :rows="rows"
    >
      <XhTableCaption>拖动列标题右侧那条竖线；也可以 Tab 到它用方向键调</XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
            <!-- 把手压在两列的接缝上；没标 resizable 的列它自己不显示 -->
            <XhTableColumnResizeTrigger />
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="m in members" :key="m.id" :value="m.id">
          <XhTableCell value="name">{{ m.name }}</XhTableCell>
          <XhTableCell value="dept">{{ m.dept }}</XhTableCell>
          <XhTableCell value="city">{{ m.city }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>列宽偏好：{{ JSON.stringify(preference.widths ?? {}) }}</span>
  </div>
</template>
```

```tsx
import type { TableColumnPreference } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableColumnResizeTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { useState } from "react";

// 列宽写成数字即按 px 处理；minWidth / maxWidth 是拖动的上下限
const columns = [
  { id: "name", label: "姓名", width: 120, resizable: true, minWidth: 72 },
  { id: "dept", label: "部门", width: 150, resizable: true, minWidth: 90, maxWidth: 260 },
  { id: "city", label: "城市", width: 120 },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发", city: "杭州" },
  { id: "u2", name: "钱二", dept: "前端体验", city: "上海" },
  { id: "u3", name: "孙三", dept: "基础架构", city: "北京" },
  { id: "u4", name: "李四", dept: "质量保障", city: "成都" },
];

const rows = members.map(m => ({ id: m.id }));

export default function Demo(): ReactNode {
  // 改宽落在列偏好里，可以直接存起来下次还原
  const [preference, setPreference] = useState<TableColumnPreference>({});

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        columnPreference={preference}
        columns={columns}
        rows={rows}
        onColumnPreferenceChange={details => setPreference(details.value)}
      >
        <XhTableCaption>拖动列标题右侧那条竖线；也可以 Tab 到它用方向键调</XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                {/* 把手压在两列的接缝上；没标 resizable 的列它自己不显示 */}
                <XhTableColumnResizeTrigger />
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {members.map(m => (
            <XhTableRow key={m.id} value={m.id}>
              <XhTableCell value="name">{m.name}</XhTableCell>
              <XhTableCell value="dept">{m.dept}</XhTableCell>
              <XhTableCell value="city">{m.city}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>{`列宽偏好：${JSON.stringify(preference.widths ?? {})}`}</span>
    </div>
  );
}
```

```html
<div id="table-resize" style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table id="table-resize-table">
    <div data-xh-part="root">
      <div data-xh-part="caption">拖动列标题右侧那条竖线；也可以 Tab 到它用方向键调</div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name">
            <span data-xh-part="column-label">姓名</span>
            <!-- 把手压在两列的接缝上；没标 resizable 的列它自己不显示 -->
            <span data-xh-part="column-resize-trigger" value="name"></span>
          </div>
          <div data-xh-part="column-header" value="dept">
            <span data-xh-part="column-label">部门</span>
            <span data-xh-part="column-resize-trigger" value="dept"></span>
          </div>
          <div data-xh-part="column-header" value="city">
            <span data-xh-part="column-label">城市</span>
            <span data-xh-part="column-resize-trigger" value="city"></span>
          </div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="u1">
          <div data-xh-part="cell" value="name">赵一</div>
          <div data-xh-part="cell" value="dept">平台研发</div>
          <div data-xh-part="cell" value="city">杭州</div>
        </div>
        <div data-xh-part="row" value="u2">
          <div data-xh-part="cell" value="name">钱二</div>
          <div data-xh-part="cell" value="dept">前端体验</div>
          <div data-xh-part="cell" value="city">上海</div>
        </div>
        <div data-xh-part="row" value="u3">
          <div data-xh-part="cell" value="name">孙三</div>
          <div data-xh-part="cell" value="dept">基础架构</div>
          <div data-xh-part="cell" value="city">北京</div>
        </div>
        <div data-xh-part="row" value="u4">
          <div data-xh-part="cell" value="name">李四</div>
          <div data-xh-part="cell" value="dept">质量保障</div>
          <div data-xh-part="cell" value="city">成都</div>
        </div>
      </div>
    </div>
  </xh-table>
  <span id="table-resize-value" data-demo-output></span>
</div>

<script type="module">
  const stage = document.getElementById("table-resize");
  const table = stage.querySelector("#table-resize-table");
  const readout = stage.querySelector("#table-resize-value");

  // 列宽写成数字即按 px 处理；minWidth / maxWidth 是拖动的上下限
  table.columns = [
    { id: "name", label: "姓名", width: 120, resizable: true, minWidth: 72 },
    { id: "dept", label: "部门", width: 150, resizable: true, minWidth: 90, maxWidth: 260 },
    { id: "city", label: "城市", width: 120 },
  ];

  table.rows = [{ id: "u1" }, { id: "u2" }, { id: "u3" }, { id: "u4" }];

  // 改宽落在列偏好里，可以直接存起来下次还原
  table.addEventListener("column-preference-change", (event) => {
    readout.textContent = `列宽偏好：${JSON.stringify(event.detail.value.widths ?? {})}`;
  });

  readout.textContent = "列宽偏好：{}";
</script>
```

### 只渲染窗口内的行

一万行交给 Virtualizer：表格经 virtualizer 接上它的 collectionVirtualizer，行号与方向键仍按完整行序走，DOM 里只有窗口那十几行

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhVirtualizerContent,
  XhVirtualizerItem,
  XhVirtualizerRoot,
  XhVirtualizerViewport,
} from "@xihan-ui/vue";

const columns = [
  { id: "no", label: "编号", width: "6rem" },
  { id: "name", label: "姓名", width: "8rem" },
  { id: "dept", label: "部门" },
];

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];

const people = Array.from({ length: 10000 }, (_, i) => ({
  id: `u${i + 1}`,
  no: `#${i + 1}`,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length],
}));

// 行号与总数按全量算，与挂了哪几行无关
const rows = people.map(p => ({ id: p.id }));
</script>

<template>
  <!-- 表格根节点自己滚：虚拟滚动取最近的可滚动祖先（ancestor），吸顶表头、横向溢出与行在同一个滚动面里；视口不定高、不滚动，也不占 Tab 位 -->
  <!-- 行高不写死：estimateFromMeasured 按量到的行高估算还没渲染的行，换尺寸、密度或皮肤都跟得上 -->
  <XhVirtualizerRoot
    v-slot="{ virtualItems, collectionVirtualizer }"
    :count="people.length"
    estimate-from-measured
    scroll-container="ancestor"
    style="inline-size: 100%; max-inline-size: 520px"
  >
    <XhTableRoot
      :columns="columns"
      :rows="rows"
      :virtualizer="collectionVirtualizer"
      sticky-header
    >
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhVirtualizerViewport>
          <XhVirtualizerContent>
            <XhVirtualizerItem v-for="item in virtualItems" :key="item.key" :value="item.index" measure>
              <XhTableRow :value="people[item.index]!.id">
                <XhTableCell value="no">{{ people[item.index]!.no }}</XhTableCell>
                <XhTableCell value="name">{{ people[item.index]!.name }}</XhTableCell>
                <XhTableCell value="dept">{{ people[item.index]!.dept }}</XhTableCell>
              </XhTableRow>
            </XhVirtualizerItem>
          </XhVirtualizerContent>
        </XhVirtualizerViewport>
      </XhTableBody>
    </XhTableRoot>
  </XhVirtualizerRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhVirtualizerContent,
  XhVirtualizerItem,
  XhVirtualizerRoot,
  XhVirtualizerViewport,
} from "@xihan-ui/react";

const columns = [
  { id: "no", label: "编号", width: "6rem" },
  { id: "name", label: "姓名", width: "8rem" },
  { id: "dept", label: "部门" },
];

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];

const people = Array.from({ length: 10000 }, (_, i) => ({
  id: `u${i + 1}`,
  no: `#${i + 1}`,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length],
}));

// 行号与总数按全量算，与挂了哪几行无关
const rows = people.map(p => ({ id: p.id }));

export default function Demo(): ReactNode {
  return (
    // 表格根节点自己滚：虚拟滚动取最近的可滚动祖先（ancestor），吸顶表头、横向溢出与行在同一个滚动面里；视口不定高、不滚动，也不占 Tab 位
    // 行高不写死：estimateFromMeasured 按量到的行高估算还没渲染的行，换尺寸、密度或皮肤都跟得上
    <XhVirtualizerRoot
      count={people.length}
      estimateFromMeasured
      scrollContainer="ancestor"
      style={{ inlineSize: "100%", maxInlineSize: 520 }}
    >
      {({ virtualItems, collectionVirtualizer }) => (
        <XhTableRoot
          columns={columns}
          rows={rows}
          virtualizer={collectionVirtualizer}
          stickyHeader
        >
          <XhTableHeader>
            <XhTableRow>
              {columns.map(col => (
                <XhTableColumnHeader key={col.id} value={col.id}>
                  <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                </XhTableColumnHeader>
              ))}
            </XhTableRow>
          </XhTableHeader>
          <XhTableBody>
            <XhVirtualizerViewport>
              <XhVirtualizerContent>
                {virtualItems.map((item) => {
                  const p = people[item.index]!;
                  return (
                    <XhVirtualizerItem key={item.key} value={item.index} measure>
                      <XhTableRow value={p.id}>
                        <XhTableCell value="no">{p.no}</XhTableCell>
                        <XhTableCell value="name">{p.name}</XhTableCell>
                        <XhTableCell value="dept">{p.dept}</XhTableCell>
                      </XhTableRow>
                    </XhVirtualizerItem>
                  );
                })}
              </XhVirtualizerContent>
            </XhVirtualizerViewport>
          </XhTableBody>
        </XhTableRoot>
      )}
    </XhVirtualizerRoot>
  );
}
```

```html
<!-- 表格根节点自己滚：虚拟滚动取最近的可滚动祖先（ancestor），吸顶表头、横向溢出与行在同一个滚动面里；视口不定高、不滚动，也不占 Tab 位 -->
<xh-table id="table-virtual-rows" sticky-header style="display: block; inline-size: 100%; max-inline-size: 520px">
  <div data-xh-part="root">
    <div data-xh-part="header">
      <div data-xh-part="row">
        <div data-xh-part="column-header" value="no"><span data-xh-part="column-label">编号</span></div>
        <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
        <div data-xh-part="column-header" value="dept"><span data-xh-part="column-label">部门</span></div>
      </div>
    </div>
    <div data-xh-part="body">
      <!-- 行高不写死：estimateFromMeasured 按量到的行高估算还没渲染的行，换尺寸、密度或皮肤都跟得上 -->
      <xh-virtualizer id="table-virtual-rows-virtualizer" count="10000" estimate-from-measured scroll-container="ancestor">
        <div data-xh-part="root">
          <div data-xh-part="viewport">
            <div data-xh-part="content"></div>
          </div>
        </div>
      </xh-virtualizer>
    </div>
  </div>
</xh-table>

<script type="module">
  const table = document.getElementById("table-virtual-rows");
  const virtualizer = document.getElementById("table-virtual-rows-virtualizer");
  const content = virtualizer.querySelector('[data-xh-part="content"]');

  const columns = [
    { id: "no", label: "编号", width: "6rem" },
    { id: "name", label: "姓名", width: "8rem" },
    { id: "dept", label: "部门" },
  ];

  const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];

  const people = Array.from({ length: 10000 }, (_, i) => ({
    id: `u${i + 1}`,
    no: `#${i + 1}`,
    name: `员工 ${i + 1}`,
    dept: depts[i % depts.length],
  }));

  // 行号与总数按全量算，与挂了哪几行无关
  const rows = people.map(p => ({ id: p.id }));

  table.columns = columns;
  table.rows = rows;

  // 行装在虚拟条目里、隔着一层 xh-virtualizer：data-xh-part-owner 声明它们归表格，两台宿主不争同一个节点
  function row(p) {
    const el = document.createElement("div");
    el.dataset.xhPart = "row";
    el.dataset.xhPartOwner = "table";
    el.setAttribute("value", p.id);
    el.append(...columns.map((col) => {
      const cell = document.createElement("div");
      cell.dataset.xhPart = "cell";
      cell.setAttribute("value", col.id);
      cell.textContent = p[col.id];
      return cell;
    }));
    return el;
  }

  function render(virtualItems) {
    content.replaceChildren(...virtualItems.map((item) => {
      const shell = document.createElement("div");
      shell.dataset.xhPart = "item";
      shell.setAttribute("value", item.index);
      // 量出真实行高交给 virtualizer，还没渲染的行按它估算
      shell.setAttribute("measure", "");
      shell.append(row(people[item.index]));
      return shell;
    }));
    virtualizer.requestUpdate();
    table.virtualizer = virtualizer.collectionVirtualizer;
    table.requestUpdate();
  }

  render(virtualizer.virtualItems);
  virtualizer.addEventListener("range-change", event => render(event.detail.virtualItems));
</script>
```

### 放进滚动区

表格交给滚动区的视口滚动，两条自绘滚动条与吸顶表头、吸附列一起工作；表格自身不再定高

```vue
<script setup lang="ts">
import {
  XhScrollAreaContent,
  XhScrollAreaCorner,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";

const columns = [
  { id: "name", label: "姓名", width: "7rem", sticky: true },
  { id: "dept", label: "部门", width: "9rem" },
  { id: "city", label: "城市", width: "7rem" },
  { id: "ext", label: "分机", width: "7rem" },
  { id: "mail", label: "邮箱", width: "13rem" },
];

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
const cities = ["杭州", "上海", "北京", "成都"];

const members = Array.from({ length: 24 }, (_, i) => ({
  id: `u${i + 1}`,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length],
  city: cities[i % cities.length],
  ext: `8${(100 + i).toString()}`,
  mail: `member${i + 1}@example.com`,
}));

const rows = members.map(m => ({ id: m.id }));
</script>

<template>
  <!-- 滚动区定高，表格不再自己滚；两条轴各写一条滚动条，交叉口写在竖条里 -->
  <XhScrollAreaRoot reveal-mode="auto" style="block-size: 260px; inline-size: 100%; max-inline-size: 420px">
    <XhScrollAreaViewport>
      <XhScrollAreaContent>
        <XhTableRoot :columns="columns" :rows="rows" sticky-header>
          <XhTableHeader>
            <XhTableRow>
              <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
                <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
              </XhTableColumnHeader>
            </XhTableRow>
          </XhTableHeader>
          <XhTableBody>
            <XhTableRow v-for="m in members" :key="m.id" :value="m.id">
              <XhTableCell value="name">{{ m.name }}</XhTableCell>
              <XhTableCell value="dept">{{ m.dept }}</XhTableCell>
              <XhTableCell value="city">{{ m.city }}</XhTableCell>
              <XhTableCell value="ext">{{ m.ext }}</XhTableCell>
              <XhTableCell value="mail">{{ m.mail }}</XhTableCell>
            </XhTableRow>
          </XhTableBody>
        </XhTableRoot>
      </XhScrollAreaContent>
    </XhScrollAreaViewport>
    <XhScrollAreaScrollbar orientation="vertical">
      <XhScrollAreaTrack>
        <XhScrollAreaThumb />
      </XhScrollAreaTrack>
      <XhScrollAreaCorner />
    </XhScrollAreaScrollbar>
    <XhScrollAreaScrollbar orientation="horizontal">
      <XhScrollAreaTrack>
        <XhScrollAreaThumb />
      </XhScrollAreaTrack>
    </XhScrollAreaScrollbar>
  </XhScrollAreaRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhScrollAreaContent,
  XhScrollAreaCorner,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

const columns = [
  { id: "name", label: "姓名", width: "7rem", sticky: true },
  { id: "dept", label: "部门", width: "9rem" },
  { id: "city", label: "城市", width: "7rem" },
  { id: "ext", label: "分机", width: "7rem" },
  { id: "mail", label: "邮箱", width: "13rem" },
];

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
const cities = ["杭州", "上海", "北京", "成都"];

const members = Array.from({ length: 24 }, (_, i) => ({
  id: `u${i + 1}`,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length],
  city: cities[i % cities.length],
  ext: `8${(100 + i).toString()}`,
  mail: `member${i + 1}@example.com`,
}));

const rows = members.map(m => ({ id: m.id }));

export default function Demo(): ReactNode {
  return (
    // 滚动区定高，表格不再自己滚；两条轴各写一条滚动条，交叉口写在竖条里
    <XhScrollAreaRoot
      revealMode="auto"
      style={{ blockSize: "260px", inlineSize: "100%", maxInlineSize: "420px" }}
    >
      <XhScrollAreaViewport>
        <XhScrollAreaContent>
          <XhTableRoot columns={columns} rows={rows} stickyHeader>
            <XhTableHeader>
              <XhTableRow>
                {columns.map(col => (
                  <XhTableColumnHeader key={col.id} value={col.id}>
                    <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                  </XhTableColumnHeader>
                ))}
              </XhTableRow>
            </XhTableHeader>
            <XhTableBody>
              {members.map(m => (
                <XhTableRow key={m.id} value={m.id}>
                  <XhTableCell value="name">{m.name}</XhTableCell>
                  <XhTableCell value="dept">{m.dept}</XhTableCell>
                  <XhTableCell value="city">{m.city}</XhTableCell>
                  <XhTableCell value="ext">{m.ext}</XhTableCell>
                  <XhTableCell value="mail">{m.mail}</XhTableCell>
                </XhTableRow>
              ))}
            </XhTableBody>
          </XhTableRoot>
        </XhScrollAreaContent>
      </XhScrollAreaViewport>
      <XhScrollAreaScrollbar orientation="vertical">
        <XhScrollAreaTrack>
          <XhScrollAreaThumb />
        </XhScrollAreaTrack>
        <XhScrollAreaCorner />
      </XhScrollAreaScrollbar>
      <XhScrollAreaScrollbar orientation="horizontal">
        <XhScrollAreaTrack>
          <XhScrollAreaThumb />
        </XhScrollAreaTrack>
      </XhScrollAreaScrollbar>
    </XhScrollAreaRoot>
  );
}
```

```html
<!-- 滚动区定高，表格不再自己滚；两条轴各写一条滚动条，交叉口写在竖条里。
     嵌套的 xh-* 元素各管各的角色节点：xh-table 的部件不会被 xh-scroll-area 接线 -->
<xh-scroll-area reveal-mode="auto">
  <div data-xh-part="root" style="block-size: 260px; inline-size: 100%; max-inline-size: 420px">
    <div data-xh-part="viewport">
      <div data-xh-part="content">
        <xh-table id="table-scroll-area" sticky-header>
          <div data-xh-part="root">
            <div data-xh-part="header">
              <div data-xh-part="row">
                <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
                <div data-xh-part="column-header" value="dept"><span data-xh-part="column-label">部门</span></div>
                <div data-xh-part="column-header" value="city"><span data-xh-part="column-label">城市</span></div>
                <div data-xh-part="column-header" value="ext"><span data-xh-part="column-label">分机</span></div>
                <div data-xh-part="column-header" value="mail"><span data-xh-part="column-label">邮箱</span></div>
              </div>
            </div>
            <div data-xh-part="body"></div>
          </div>
        </xh-table>
      </div>
    </div>
    <div data-xh-part="scrollbar" orientation="vertical">
      <div data-xh-part="track">
        <div data-xh-part="thumb"></div>
      </div>
      <div data-xh-part="corner"></div>
    </div>
    <div data-xh-part="scrollbar" orientation="horizontal">
      <div data-xh-part="track">
        <div data-xh-part="thumb"></div>
      </div>
    </div>
  </div>
</xh-scroll-area>

<script type="module">
  const table = document.getElementById("table-scroll-area");
  const body = table.querySelector('[data-xh-part="body"]');

  table.columns = [
    { id: "name", label: "姓名", width: "7rem", sticky: true },
    { id: "dept", label: "部门", width: "9rem" },
    { id: "city", label: "城市", width: "7rem" },
    { id: "ext", label: "分机", width: "7rem" },
    { id: "mail", label: "邮箱", width: "13rem" },
  ];

  const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
  const cities = ["杭州", "上海", "北京", "成都"];

  const members = Array.from({ length: 24 }, (_, i) => ({
    id: `u${i + 1}`,
    name: `员工 ${i + 1}`,
    dept: depts[i % depts.length],
    city: cities[i % cities.length],
    ext: `8${(100 + i).toString()}`,
    mail: `member${i + 1}@example.com`,
  }));

  for (const member of members) {
    const row = document.createElement("div");
    row.dataset.xhPart = "row";
    row.setAttribute("value", member.id);
    for (const id of ["name", "dept", "city", "ext", "mail"]) {
      const cell = document.createElement("div");
      cell.dataset.xhPart = "cell";
      cell.setAttribute("value", id);
      cell.textContent = member[id];
      row.append(cell);
    }
    body.append(row);
  }

  table.rows = members.map((m) => ({ id: m.id }));
</script>
```

### 前缀列与分页序号

prefix-columns 让库把序号/多选列插在最前面并占用列号；序号是分页全局序号，翻到第二页不会重新从 1 开始

```vue
<script setup lang="ts">
import {
  XhPaginationEllipsisTrigger,
  XhPaginationItem,
  XhPaginationNextTrigger,
  XhPaginationPrevTrigger,
  XhPaginationRoot,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
  XhTableSelectAllTrigger,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

const columns = [
  { id: "name", label: "名称" },
  { id: "owner", label: "负责人" },
  { id: "status", label: "状态" },
];

const all = Array.from({ length: 43 }, (_, i) => ({
  id: `r${i + 1}`,
  name: `资源 ${i + 1}`,
  owner: ["曦寒", "碧落", "葳蕤"][i % 3],
  status: i % 4 === 0 ? "停用" : "启用",
}));

const page = ref(1);
const pageSize = 10;
// 切片归调用方（或分页组件的 api.slice）：表格只拿 page/pageSize 算序号
const pageRows = computed(() => all.slice((page.value - 1) * pageSize, page.value * pageSize));
const selection = ref<string[]>([]);
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 12px; inline-size: 100%">
    <XhTableRoot
      v-slot="{ columns: cols, rowNumber }"
      v-model:selection="selection"
      :columns="columns"
      :rows="pageRows.map((r) => ({ id: r.id }))"
      :prefix-columns="['index', 'select']"
      :page="page"
      :page-size="pageSize"
      selection-mode="multiple"
      striped
    >
      <XhTableHeader>
        <XhTableRow value="__head__">
          <XhTableColumnHeader v-for="c in cols" :key="c.id" :value="c.id">
            <XhTableSelectAllTrigger v-if="c.kind === 'select'" />
            <XhTableColumnLabel v-else-if="c.kind === 'index'">#</XhTableColumnLabel>
            <XhTableColumnLabel v-else>{{ c.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>

      <XhTableBody>
        <XhTableRow v-for="row in pageRows" :key="row.id" :value="row.id">
          <XhTableCell v-for="c in cols" :key="c.id" :value="c.id" :row="row.id">
            <XhTableRowSelectTrigger v-if="c.kind === 'select'" :value="row.id" />
            <template v-else-if="c.kind === 'index'">{{ rowNumber(row.id) }}</template>
            <template v-else>{{ (row as Record<string, string>)[c.id] }}</template>
          </XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>

    <XhPaginationRoot
      v-slot="{ pages }"
      v-model:page="page"
      :count="all.length"
      :page-size="pageSize"
      style="display: flex; gap: 4px"
    >
      <XhPaginationPrevTrigger />
      <template v-for="(p, i) in pages" :key="`${p}-${i}`">
        <XhPaginationEllipsisTrigger v-if="p === 'ellipsis'" />
        <XhPaginationItem v-else :value="p">{{ p }}</XhPaginationItem>
      </template>
      <XhPaginationNextTrigger />
    </XhPaginationRoot>

    <span data-demo-output>已选 {{ selection.length }} 项 · 序号跨页连续</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhPaginationEllipsisTrigger,
  XhPaginationItem,
  XhPaginationNextTrigger,
  XhPaginationPrevTrigger,
  XhPaginationRoot,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
  XhTableSelectAllTrigger,
} from "@xihan-ui/react";
import { Fragment, useState } from "react";

const columns = [
  { id: "name", label: "名称" },
  { id: "owner", label: "负责人" },
  { id: "status", label: "状态" },
];

const all = Array.from({ length: 43 }, (_, i) => ({
  id: `r${i + 1}`,
  name: `资源 ${i + 1}`,
  owner: ["曦寒", "碧落", "葳蕤"][i % 3],
  status: i % 4 === 0 ? "停用" : "启用",
}));

const pageSize = 10;

export default function Demo(): ReactNode {
  const [page, setPage] = useState(1);
  const [selection, setSelection] = useState<string[]>([]);

  // 切片归调用方（或分页组件的 api.slice）：表格只拿 page/pageSize 算序号
  const pageRows = all.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px", inlineSize: "100%" }}>
      <XhTableRoot
        selection={selection}
        columns={columns}
        rows={pageRows.map(r => ({ id: r.id }))}
        prefixColumns={["index", "select"]}
        page={page}
        pageSize={pageSize}
        selectionMode="multiple"
        striped
        onSelectionChange={details => setSelection(Array.isArray(details.value) ? details.value : [])}
      >
        {({ columns: cols, rowNumber }) => (
          <>
            <XhTableHeader>
              <XhTableRow value="__head__">
                {cols.map(c => (
                  <XhTableColumnHeader key={c.id} value={c.id}>
                    {c.kind === "select"
                      ? <XhTableSelectAllTrigger />
                      : <XhTableColumnLabel>{c.kind === "index" ? "#" : c.label}</XhTableColumnLabel>}
                  </XhTableColumnHeader>
                ))}
              </XhTableRow>
            </XhTableHeader>

            <XhTableBody>
              {pageRows.map(row => (
                <XhTableRow key={row.id} value={row.id}>
                  {cols.map(c => (
                    <XhTableCell key={c.id} value={c.id}>
                      {c.kind === "select"
                        ? <XhTableRowSelectTrigger />
                        : c.kind === "index"
                          ? rowNumber(row.id)
                          : (row as Record<string, string>)[c.id]}
                    </XhTableCell>
                  ))}
                </XhTableRow>
              ))}
            </XhTableBody>
          </>
        )}
      </XhTableRoot>

      <XhPaginationRoot
        page={page}
        count={all.length}
        pageSize={pageSize}
        style={{ display: "flex", gap: "4px" }}
        onPageChange={details => setPage(details.page)}
      >
        {({ pages }) => (
          <>
            <XhPaginationPrevTrigger />
            {pages.map((p, i) => (
              <Fragment key={`${p}-${i}`}>
                {p === "ellipsis"
                  ? <XhPaginationEllipsisTrigger />
                  : <XhPaginationItem value={p}>{p}</XhPaginationItem>}
              </Fragment>
            ))}
            <XhPaginationNextTrigger />
          </>
        )}
      </XhPaginationRoot>

      <span data-demo-output>{`已选 ${selection.length} 项 · 序号跨页连续`}</span>
    </div>
  );
}
```

```html
<div
  id="table-prefix-columns"
  style="display: flex; flex-direction: column; gap: 12px; inline-size: 100%"
>
  <xh-table data-host selection-mode="multiple" page="1" page-size="10" striped>
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row" value="__head__">
          <!-- 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 -->
          <div data-xh-part="column-header" value="__index__"><span data-xh-part="column-label">#</span></div>
          <div data-xh-part="column-header" value="__select__">
            <span data-xh-part="select-all-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">名称</span></div>
          <div data-xh-part="column-header" value="owner"><span data-xh-part="column-label">负责人</span></div>
          <div data-xh-part="column-header" value="status"><span data-xh-part="column-label">状态</span></div>
        </div>
      </div>
      <div data-xh-part="body" data-body></div>
    </div>
  </xh-table>

  <xh-pagination data-pagination count="43" page-size="10">
    <nav data-xh-part="root">
      <button data-xh-part="prev-trigger"></button>
      <button data-xh-part="item" value="1">1</button>
      <button data-xh-part="item" value="2">2</button>
      <button data-xh-part="item" value="3">3</button>
      <button data-xh-part="item" value="4">4</button>
      <button data-xh-part="item" value="5">5</button>
      <button data-xh-part="next-trigger"></button>
    </nav>
  </xh-pagination>

  <span data-readout data-demo-output></span>
</div>

<script type="module">
  const scope = document.getElementById("table-prefix-columns");
  const table = scope.querySelector("[data-host]");
  const pagination = scope.querySelector("[data-pagination]");
  const body = scope.querySelector("[data-body]");
  const readout = scope.querySelector("[data-readout]");

  const PAGE_SIZE = 10;

  const all = Array.from({ length: 43 }, (_, i) => ({
    id: `r${i + 1}`,
    name: `资源 ${i + 1}`,
    owner: ["曦寒", "碧落", "葳蕤"][i % 3],
    status: i % 4 === 0 ? "停用" : "启用",
  }));

  // 序号与多选两列由库插在最前面，作者只管照这个顺序渲格子。数组只走属性
  table.prefixColumns = ["index", "select"];
  table.columns = [
    { id: "name", label: "名称" },
    { id: "owner", label: "负责人" },
    { id: "status", label: "状态" },
  ];

  let page = 1;
  let selection = [];

  function cell(id, content) {
    const el = document.createElement("div");
    el.dataset.xhPart = "cell";
    el.setAttribute("value", id);
    if (typeof content === "string") el.textContent = content;
    else el.append(content);
    return el;
  }

  function renderReadout() {
    readout.textContent = `已选 ${selection.length} 项 · 序号跨页连续`;
  }

  function render() {
    // 切片归调用方：表格只拿 page/pageSize 算序号
    const pageRows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    table.page = page;
    table.selection = selection;
    table.rows = pageRows.map((row) => ({ id: row.id }));

    body.replaceChildren(
      ...pageRows.map((row, i) => {
        const el = document.createElement("div");
        el.dataset.xhPart = "row";
        el.setAttribute("value", row.id);
        const mark = document.createElement("span");
        mark.dataset.xhPart = "row-select-trigger";
        el.append(
          // 序号是分页全局序号：前面几页的条数照样算进去
          cell("__index__", String((page - 1) * PAGE_SIZE + i + 1)),
          cell("__select__", mark),
          cell("name", row.name),
          cell("owner", row.owner),
          cell("status", row.status),
        );
        return el;
      }),
    );

    renderReadout();
  }

  // 选中集合只改回显，行不必重建
  table.addEventListener("selection-change", (event) => {
    selection = event.detail.value;
    table.selection = selection;
    renderReadout();
  });

  pagination.addEventListener("page-change", (event) => {
    page = event.detail.page;
    render();
  });

  render();
</script>
```

### 拖拽调整列位

列上标注 reorderable 才识别拖拽把手；也可以 Tab 到它用方向键移动，Home / End 到两端

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnDragTrigger,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { ref } from "vue";

// 标了 reorderable 的列才产出把手。没标的列是屏障：拖不过去，也落不到它身上
const columns = [
  { id: "name", label: "姓名", width: 120, reorderable: true },
  { id: "dept", label: "部门", width: 150, reorderable: true },
  { id: "city", label: "城市", width: 120, reorderable: true },
  { id: "ops", label: "操作", width: 100 },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发", city: "杭州" },
  { id: "u2", name: "钱二", dept: "前端体验", city: "上海" },
  { id: "u3", name: "孙三", dept: "基础架构", city: "北京" },
];

const rows = members.map(m => ({ id: m.id }));

// 换位落在列偏好的 order 里，可以直接存起来下次还原
const preference = ref<Record<string, unknown>>({});

// 列序由偏好决定，渲染顺序读 api.columns；这里照它取每行的格子
function cell(m: (typeof members)[number], id: string): string {
  return ({ name: m.name, dept: m.dept, city: m.city, ops: "编辑" })[id] ?? "";
}
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot
      v-slot="{ columns: effective }"
      v-model:column-preference="preference"
      :columns="columns"
      :rows="rows"
    >
      <XhTableCaption>拖列标题左侧的抓手换位；「操作」列没标 reorderable，拖不动也拖不过去</XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in effective" :key="col.id" :value="col.id">
            <!-- 把手在标题之前；不可拖的列它自己报不可用 -->
            <XhTableColumnDragTrigger />
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="m in members" :key="m.id" :value="m.id">
          <XhTableCell v-for="col in effective" :key="col.id" :value="col.id" :row="m.id">
            {{ cell(m, col.id) }}
          </XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>列序：{{ (preference.order as string[] | undefined)?.join(" → ") ?? "（还没改过）" }}</span>
  </div>
</template>
```

```tsx
import type { TableColumnPreference } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnDragTrigger,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { useState } from "react";

// 标了 reorderable 的列才产出把手。没标的列是屏障：拖不过去，也落不到它身上
const columns = [
  { id: "name", label: "姓名", width: 120, reorderable: true },
  { id: "dept", label: "部门", width: 150, reorderable: true },
  { id: "city", label: "城市", width: 120, reorderable: true },
  { id: "ops", label: "操作", width: 100 },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发", city: "杭州" },
  { id: "u2", name: "钱二", dept: "前端体验", city: "上海" },
  { id: "u3", name: "孙三", dept: "基础架构", city: "北京" },
];

const rows = members.map(m => ({ id: m.id }));

// 列序由偏好决定，渲染顺序读 api.columns；这里照它取每行的格子
function cell(m: (typeof members)[number], id: string): string {
  return ({ name: m.name, dept: m.dept, city: m.city, ops: "编辑" } as Record<string, string>)[id] ?? "";
}

export default function Demo(): ReactNode {
  // 换位落在列偏好的 order 里，可以直接存起来下次还原
  const [preference, setPreference] = useState<TableColumnPreference>({});

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        columnPreference={preference}
        columns={columns}
        rows={rows}
        onColumnPreferenceChange={details => setPreference(details.value)}
      >
        {({ columns: effective }) => (
          <>
            <XhTableCaption>拖列标题左侧的抓手换位；「操作」列没标 reorderable，拖不动也拖不过去</XhTableCaption>
            <XhTableHeader>
              <XhTableRow>
                {effective.map(col => (
                  <XhTableColumnHeader key={col.id} value={col.id}>
                    {/* 把手在标题之前；不可拖的列它自己报不可用 */}
                    <XhTableColumnDragTrigger />
                    <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                  </XhTableColumnHeader>
                ))}
              </XhTableRow>
            </XhTableHeader>
            <XhTableBody>
              {members.map(m => (
                <XhTableRow key={m.id} value={m.id}>
                  {effective.map(col => (
                    <XhTableCell key={col.id} value={col.id}>
                      {cell(m, col.id)}
                    </XhTableCell>
                  ))}
                </XhTableRow>
              ))}
            </XhTableBody>
          </>
        )}
      </XhTableRoot>
      <span data-demo-output>{`列序：${preference.order?.join(" → ") ?? "（还没改过）"}`}</span>
    </div>
  );
}
```

```html
<div id="table-column-drag" style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table data-host>
    <div data-xh-part="root">
      <div data-xh-part="caption">
        拖列标题左侧的抓手换位；「操作」列没标 reorderable，拖不动也拖不过去
      </div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <!-- 把手在标题之前；不可拖的列它自己报不可用 -->
          <div data-xh-part="column-header" value="name">
            <span data-xh-part="column-drag-trigger"></span>
            <span data-xh-part="column-label">姓名</span>
          </div>
          <div data-xh-part="column-header" value="dept">
            <span data-xh-part="column-drag-trigger"></span>
            <span data-xh-part="column-label">部门</span>
          </div>
          <div data-xh-part="column-header" value="city">
            <span data-xh-part="column-drag-trigger"></span>
            <span data-xh-part="column-label">城市</span>
          </div>
          <div data-xh-part="column-header" value="ops">
            <span data-xh-part="column-drag-trigger"></span>
            <span data-xh-part="column-label">操作</span>
          </div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="u1">
          <div data-xh-part="cell" value="name">赵一</div>
          <div data-xh-part="cell" value="dept">平台研发</div>
          <div data-xh-part="cell" value="city">杭州</div>
          <div data-xh-part="cell" value="ops">编辑</div>
        </div>
        <div data-xh-part="row" value="u2">
          <div data-xh-part="cell" value="name">钱二</div>
          <div data-xh-part="cell" value="dept">前端体验</div>
          <div data-xh-part="cell" value="city">上海</div>
          <div data-xh-part="cell" value="ops">编辑</div>
        </div>
        <div data-xh-part="row" value="u3">
          <div data-xh-part="cell" value="name">孙三</div>
          <div data-xh-part="cell" value="dept">基础架构</div>
          <div data-xh-part="cell" value="city">北京</div>
          <div data-xh-part="cell" value="ops">编辑</div>
        </div>
      </div>
    </div>
  </xh-table>
  <span data-readout data-demo-output></span>
</div>

<script type="module">
  const scope = document.getElementById("table-column-drag");
  const table = scope.querySelector("[data-host]");
  const readout = scope.querySelector("[data-readout]");

  // 标了 reorderable 的列才产出把手。没标的列是屏障：拖不过去，也落不到它身上
  const columns = [
    { id: "name", label: "姓名", width: 120, reorderable: true },
    { id: "dept", label: "部门", width: 150, reorderable: true },
    { id: "city", label: "城市", width: 120, reorderable: true },
    { id: "ops", label: "操作", width: 100 },
  ];

  table.columns = columns;
  table.rows = [{ id: "u1" }, { id: "u2" }, { id: "u3" }];

  // 偏好里的 order 只列了一部分时，没列到的按原顺序跟在后面
  function effectiveOrder(preference) {
    const ids = columns.map((column) => column.id);
    const order = (preference.order ?? []).filter((id) => ids.includes(id));
    return [...order, ...ids.filter((id) => !order.includes(id))];
  }

  // 库只算生效列序，格子的先后归标记：表头与每一行都照这份顺序重排一遍
  table.addEventListener("column-preference-change", (event) => {
    const preference = event.detail.value;
    table.columnPreference = preference;
    const order = effectiveOrder(preference);
    for (const row of scope.querySelectorAll('[data-xh-part="row"]')) {
      row.append(...order.map((id) => row.querySelector(`[value="${id}"]`)));
    }
    readout.textContent = `列序：${order.join(" → ")}`;
  });

  // 换位落在列偏好的 order 里，可以直接存起来下次还原
  readout.textContent = "列序：（还没改过）";
</script>
```

### 拖拽调整行位

整行都是拖动源，鼠标或笔按住拖到目标位置松手；触屏要按住行首的把手才能拖动，代价是该小块区域不再随表格滚动；也可以 Tab 进表体后按 Alt + 上下键移动。库只报告新行序，写回归使用者

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowDragTrigger,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

const columns = [
  { id: "step", label: "序号", width: "4rem" },
  { id: "name", label: "环节", width: "10rem" },
  { id: "owner", label: "负责人" },
];

const steps = ref([
  { id: "s1", name: "需求评审", owner: "赵一" },
  { id: "s2", name: "方案设计", owner: "钱二" },
  { id: "s3", name: "开发实现", owner: "孙三" },
  { id: "s4", name: "测试验收", owner: "李四" },
  { id: "s5", name: "发布上线", owner: "周五" },
]);

// 行序的主人是这份数组，跟着它走
const rows = computed(() => steps.value.map(s => ({ id: s.id })));

// details.ids 是已经重排好的整份行序，照它取一遍就是新数组。
// 平表没有层级，details.parent 恒为 null、index 就是搬完之后的第几行
function onRowMove(details: {
  id: string;
  parent: string | null;
  index: number;
  ids: string[];
}) {
  const byId = new Map(steps.value.map(s => [s.id, s]));
  steps.value = details.ids.flatMap(id => byId.get(id) ?? []);
}

// 表头没有把手，补一块同宽的空位，列标题才和下面的格子对得上
const spacerStyle = "flex: none; inline-size: var(--xh-table-row-drag-size, var(--xh-control-indicator-size))";
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot :columns="columns" :rows="rows" row-reorderable @row-move="onRowMove">
      <XhTableCaption>
        鼠标按住任意一行拖动换位，手机上按住行首的抓手拖；也可以 Tab 进表体，用 Alt + 上下键挪
      </XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <span aria-hidden="true" :style="spacerStyle" />
          <XhTableColumnHeader value="step"><XhTableColumnLabel>序号</XhTableColumnLabel></XhTableColumnHeader>
          <XhTableColumnHeader value="name"><XhTableColumnLabel>环节</XhTableColumnLabel></XhTableColumnHeader>
          <XhTableColumnHeader value="owner"><XhTableColumnLabel>负责人</XhTableColumnLabel></XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="(s, i) in steps" :key="s.id" :value="s.id">
          <!-- 把手排在所有格子之前；它对读屏隐藏也不占 Tab 位，键盘换位走表体上的 Alt + 上下键 -->
          <XhTableRowDragTrigger />
          <XhTableCell value="step">{{ i + 1 }}</XhTableCell>
          <XhTableCell value="name">{{ s.name }}</XhTableCell>
          <XhTableCell value="owner">{{ s.owner }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>当前顺序：{{ steps.map((s) => s.name).join(" → ") }}</span>
  </div>
</template>
```

```tsx
import type { TableRowMoveDetails } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowDragTrigger,
} from "@xihan-ui/react";
import { useMemo, useState } from "react";

const columns = [
  { id: "step", label: "序号", width: "4rem" },
  { id: "name", label: "环节", width: "10rem" },
  { id: "owner", label: "负责人" },
];

const initial = [
  { id: "s1", name: "需求评审", owner: "赵一" },
  { id: "s2", name: "方案设计", owner: "钱二" },
  { id: "s3", name: "开发实现", owner: "孙三" },
  { id: "s4", name: "测试验收", owner: "李四" },
  { id: "s5", name: "发布上线", owner: "周五" },
];

// 表头没有把手，补一块同宽的空位，列标题才和下面的格子对得上
const spacerStyle: CSSProperties = {
  flex: "none",
  inlineSize: "var(--xh-table-row-drag-size, var(--xh-control-indicator-size))",
};

export default function Demo(): ReactNode {
  const [steps, setSteps] = useState(initial);

  // 行序的主人是这份数组，跟着它走
  const rows = useMemo(() => steps.map(s => ({ id: s.id })), [steps]);

  // details.ids 是已经重排好的整份行序，照它取一遍就是新数组。
  // 平表没有层级，details.parent 恒为 null、index 就是搬完之后的第几行
  function onRowMove(details: TableRowMoveDetails): void {
    setSteps((prev) => {
      const byId = new Map(prev.map(s => [s.id, s]));
      return details.ids.flatMap(id => byId.get(id) ?? []);
    });
  }

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot columns={columns} rows={rows} rowReorderable onRowMove={onRowMove}>
        <XhTableCaption>
          鼠标按住任意一行拖动换位，手机上按住行首的抓手拖；也可以 Tab 进表体，用 Alt + 上下键挪
        </XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            <span aria-hidden="true" style={spacerStyle} />
            <XhTableColumnHeader value="step"><XhTableColumnLabel>序号</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="name"><XhTableColumnLabel>环节</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="owner"><XhTableColumnLabel>负责人</XhTableColumnLabel></XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {steps.map((s, i) => (
            <XhTableRow key={s.id} value={s.id}>
              {/* 把手排在所有格子之前；它对读屏隐藏也不占 Tab 位，键盘换位走表体上的 Alt + 上下键 */}
              <XhTableRowDragTrigger />
              <XhTableCell value="step">{i + 1}</XhTableCell>
              <XhTableCell value="name">{s.name}</XhTableCell>
              <XhTableCell value="owner">{s.owner}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>{`当前顺序：${steps.map(s => s.name).join(" → ")}`}</span>
    </div>
  );
}
```

```html
<div
  id="table-row-drag"
  style="width: 100%; max-width: 560px; display: grid; gap: 12px"
>
  <xh-table data-host row-reorderable>
    <div data-xh-part="root">
      <div data-xh-part="caption">
        鼠标按住任意一行拖动换位，手机上按住行首的抓手拖；也可以 Tab 进表体，用 Alt + 上下键挪
      </div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <!-- 表头没有把手，补一块同宽的空位，列标题才和下面的格子对得上 -->
          <span
            aria-hidden="true"
            style="
              flex: none;
              inline-size: var(--xh-table-row-drag-size, var(--xh-control-indicator-size));
            "
          ></span>
          <div data-xh-part="column-header" value="step"><span data-xh-part="column-label">序号</span></div>
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">环节</span></div>
          <div data-xh-part="column-header" value="owner"><span data-xh-part="column-label">负责人</span></div>
        </div>
      </div>
      <div data-xh-part="body" data-body>
        <div data-xh-part="row" value="s1">
          <!-- 把手排在所有格子之前；它对读屏隐藏也不占 Tab 位，键盘换位走表体上的 Alt + 上下键 -->
          <span data-xh-part="row-drag-trigger"></span>
          <div data-xh-part="cell" value="step">1</div>
          <div data-xh-part="cell" value="name">需求评审</div>
          <div data-xh-part="cell" value="owner">赵一</div>
        </div>
        <div data-xh-part="row" value="s2">
          <span data-xh-part="row-drag-trigger"></span>
          <div data-xh-part="cell" value="step">2</div>
          <div data-xh-part="cell" value="name">方案设计</div>
          <div data-xh-part="cell" value="owner">钱二</div>
        </div>
        <div data-xh-part="row" value="s3">
          <span data-xh-part="row-drag-trigger"></span>
          <div data-xh-part="cell" value="step">3</div>
          <div data-xh-part="cell" value="name">开发实现</div>
          <div data-xh-part="cell" value="owner">孙三</div>
        </div>
        <div data-xh-part="row" value="s4">
          <span data-xh-part="row-drag-trigger"></span>
          <div data-xh-part="cell" value="step">4</div>
          <div data-xh-part="cell" value="name">测试验收</div>
          <div data-xh-part="cell" value="owner">李四</div>
        </div>
        <div data-xh-part="row" value="s5">
          <span data-xh-part="row-drag-trigger"></span>
          <div data-xh-part="cell" value="step">5</div>
          <div data-xh-part="cell" value="name">发布上线</div>
          <div data-xh-part="cell" value="owner">周五</div>
        </div>
      </div>
    </div>
  </xh-table>
  <span data-readout data-demo-output></span>
</div>

<script type="module">
  const scope = document.getElementById("table-row-drag");
  const table = scope.querySelector("[data-host]");
  const body = scope.querySelector("[data-body]");
  const readout = scope.querySelector("[data-readout]");

  table.columns = [
    { id: "step", label: "序号", width: "4rem" },
    { id: "name", label: "环节", width: "10rem" },
    { id: "owner", label: "负责人" },
  ];

  // 行序的主人是这份数组，跟着它走
  let steps = [
    { id: "s1", name: "需求评审" },
    { id: "s2", name: "方案设计" },
    { id: "s3", name: "开发实现" },
    { id: "s4", name: "测试验收" },
    { id: "s5", name: "发布上线" },
  ];

  const nodeOf = new Map(
    [...body.children].map((row) => [row.getAttribute("value"), row]),
  );

  // 行序变了要动三处：rows 定义、表体里的节点次序、序号那一列
  function render() {
    table.rows = steps.map((step) => ({ id: step.id }));
    body.append(...steps.map((step) => nodeOf.get(step.id)));
    steps.forEach((step, i) => {
      nodeOf.get(step.id).querySelector('[value="step"]').textContent = String(i + 1);
    });
    readout.textContent = `当前顺序：${steps.map((step) => step.name).join(" → ")}`;
  }

  // detail.ids 是已经重排好的整份行序，照它取一遍就是新数组。
  // 平表没有层级，detail.parent 恒为 null、index 就是搬完之后的第几行
  table.addEventListener("row-move", (event) => {
    const byId = new Map(steps.map((step) => [step.id, step]));
    steps = event.detail.ids.flatMap((id) => byId.get(id) ?? []);
    render();
  });

  render();
</script>
```

### 树形表拖拽

行声明了 parentId 即为树：拖到一行中段是放进该行（更换父节点），拖到上下两端仍是插在它前后；键盘使用 Alt + 上下键同层移动、Alt + 左右键改变缩进。库报告的是移动到哪个父节点下的第几位外加重排后的整份行序，写回归宿主：按 ids 重排、再把该行的 parentId 设为 parent，两件都做才一致。是否允许移动由 allowRowDrop 决定

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableExpandTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

/** 库报的落点：把 id 那一行搬到 parent 下面的第 index 位；parent 为 null 即根层。 */
interface RowMove {
  id: string;
  parent: string | null;
  index: number;
  /** 已经算好的整份行序，直接拿去重排。 */
  ids: string[];
}

interface Task {
  id: string;
  label: string;
  owner: string;
  /** 父行 id，根层为 null。 */
  parentId: string | null;
  /** 分组行：收得下子行，被搬空了也还收得下。 */
  group?: boolean;
}

const columns = [
  { id: "name", label: "任务", width: "14rem" },
  { id: "owner", label: "负责人" },
];

// 表格的树是一份带 parentId 的扁平数组：父子归属由 parentId 定，同层次序由数组里的先后定
const tasks = ref<Task[]>([
  { id: "client", label: "客户端", owner: "赵一", parentId: null, group: true },
  { id: "t1", label: "登录页改版", owner: "钱二", parentId: "client" },
  { id: "t2", label: "离线缓存", owner: "孙三", parentId: "client" },
  { id: "server", label: "服务端", owner: "李四", parentId: null, group: true },
  { id: "t3", label: "限流中间件", owner: "周五", parentId: "server" },
  { id: "archive", label: "已归档", owner: "吴六", parentId: null, group: true },
  { id: "t4", label: "旧版导出", owner: "郑七", parentId: "archive" },
]);

const byId = computed(() => new Map(tasks.value.map(task => [task.id, task])));

// 行序与父子归属的事实源就是这份数组。分组行标上 expandable：
// 有子行的行本来就展得开，标了它的分组被搬空之后也仍收得下东西
const rows = computed(() =>
  tasks.value.map(task => ({
    id: task.id,
    parentId: task.parentId ?? undefined,
    expandable: task.group,
  })),
);

const expanded = ref(["client", "server", "archive"]);

const log = ref("按住任意一行拖走，或 Tab 进表体按 Alt + 方向键搬");

// 这一次搬家许不许。库自己兜住「落在自己身上 / 落进自己的后代 / 算下来还是原位」，
// 「落进普通数据行」也早被挡掉——只有可展开或已经有子行的行才给中段那一档。
// 剩下的是这份数据的规矩：已归档那一组只出不进
const allowRowDrop = (move: RowMove): boolean => move.parent !== "archive";

// 写回是两件事：按 ids 重排，再把搬走那一行的 parentId 换成 parent。
// 只重排它会留在原来的父下面，只换父则同层次序对不上，缺一件都是错的
function onRowMove(move: RowMove): void {
  const known = byId.value;
  tasks.value = move.ids.flatMap((id) => {
    const task = known.get(id);
    if (!task)
      return [];
    return [id === move.id ? { ...task, parentId: move.parent } : task];
  });
  const where = move.parent == null ? "根层" : (known.get(move.parent)?.label ?? move.parent);
  log.value = `${known.get(move.id)?.label ?? move.id} 搬到了${where}第 ${move.index + 1} 位`;
}

// 叶子行没有开合把手，补一块同宽的空位，两种行的文字才起在同一处
const twistySpacer
  = "display: inline-flex; flex: none; inline-size: var(--xh-table-trigger-size, var(--xh-control-indicator-size))";
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot
      v-slot="{ visibleRows }"
      v-model:expanded-value="expanded"
      :columns="columns"
      :rows="rows"
      :allow-row-drop="allowRowDrop"
      row-reorderable
      @row-move="onRowMove"
    >
      <XhTableCaption>
        拖到一行中段是放进这一行，拖到上下两端是插在它前后；也可以 Tab
        进表体，用「Alt + 上下键」同层挪、「Alt + 左右键」改缩进。已归档那一组只出不进
      </XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <!-- 收起的分组连着它的子行整段不出现；摊平、层级号与 aria 三件套都归库，这里只管渲 -->
        <XhTableRow
          v-for="row in visibleRows.filter((item) => item.kind === 'data')"
          :key="row.id"
          :value="row.id"
        >
          <!-- 缩进是首格的内边距，与库报的层级号同源 -->
          <XhTableCell value="name" :style="{ paddingInlineStart: `${row.level * 16}px` }">
            <!-- 把手只服务指针，键盘那一路走裸左右方向键，因此它对读屏隐藏也不占 Tab 位 -->
            <XhTableExpandTrigger v-if="row.expandable" />
            <span v-else aria-hidden="true" :style="twistySpacer" />
            {{ byId.get(row.id)?.label }}
          </XhTableCell>
          <XhTableCell value="owner">{{ byId.get(row.id)?.owner }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>{{ log }}</span>
  </div>
</template>
```

```tsx
import type { TableRowMoveDetails } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableExpandTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { useMemo, useState } from "react";

interface Task {
  id: string;
  label: string;
  owner: string;
  /** 父行 id，根层为 null。 */
  parentId: string | null;
  /** 分组行：收得下子行，被搬空了也还收得下。 */
  group?: boolean;
}

const columns = [
  { id: "name", label: "任务", width: "14rem" },
  { id: "owner", label: "负责人" },
];

// 表格的树是一份带 parentId 的扁平数组：父子归属由 parentId 定，同层次序由数组里的先后定
const initial: Task[] = [
  { id: "client", label: "客户端", owner: "赵一", parentId: null, group: true },
  { id: "t1", label: "登录页改版", owner: "钱二", parentId: "client" },
  { id: "t2", label: "离线缓存", owner: "孙三", parentId: "client" },
  { id: "server", label: "服务端", owner: "李四", parentId: null, group: true },
  { id: "t3", label: "限流中间件", owner: "周五", parentId: "server" },
  { id: "archive", label: "已归档", owner: "吴六", parentId: null, group: true },
  { id: "t4", label: "旧版导出", owner: "郑七", parentId: "archive" },
];

// 这一次搬家许不许。库自己兜住「落在自己身上 / 落进自己的后代 / 算下来还是原位」，
// 「落进普通数据行」也早被挡掉——只有可展开或已经有子行的行才给中段那一档。
// 剩下的是这份数据的规矩：已归档那一组只出不进
const allowRowDrop = (move: TableRowMoveDetails): boolean => move.parent !== "archive";

// 叶子行没有开合把手，补一块同宽的空位，两种行的文字才起在同一处
const twistySpacer: CSSProperties = {
  display: "inline-flex",
  flex: "none",
  inlineSize: "var(--xh-table-trigger-size, var(--xh-control-indicator-size))",
};

export default function Demo(): ReactNode {
  const [tasks, setTasks] = useState<Task[]>(initial);
  const [expanded, setExpanded] = useState<string[]>(["client", "server", "archive"]);
  const [log, setLog] = useState("按住任意一行拖走，或 Tab 进表体按 Alt + 方向键搬");

  const byId = useMemo(() => new Map(tasks.map(task => [task.id, task])), [tasks]);

  // 行序与父子归属的事实源就是这份数组。分组行标上 expandable：
  // 有子行的行本来就展得开，标了它的分组被搬空之后也仍收得下东西
  const rows = useMemo(
    () =>
      tasks.map(task => ({
        id: task.id,
        parentId: task.parentId ?? undefined,
        expandable: task.group,
      })),
    [tasks],
  );

  // 写回是两件事：按 ids 重排，再把搬走那一行的 parentId 换成 parent。
  // 只重排它会留在原来的父下面，只换父则同层次序对不上，缺一件都是错的
  function onRowMove(move: TableRowMoveDetails): void {
    const known = byId;
    setTasks(move.ids.flatMap((id) => {
      const task = known.get(id);
      if (!task)
        return [];
      return [id === move.id ? { ...task, parentId: move.parent } : task];
    }));
    const where = move.parent == null ? "根层" : (known.get(move.parent)?.label ?? move.parent);
    setLog(`${known.get(move.id)?.label ?? move.id} 搬到了${where}第 ${move.index + 1} 位`);
  }

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        expandedValue={expanded}
        columns={columns}
        rows={rows}
        allowRowDrop={allowRowDrop}
        rowReorderable
        onExpandedValueChange={details => setExpanded(details.value)}
        onRowMove={onRowMove}
      >
        {({ visibleRows }) => (
          <>
            <XhTableCaption>
              拖到一行中段是放进这一行，拖到上下两端是插在它前后；也可以 Tab
              进表体，用「Alt + 上下键」同层挪、「Alt + 左右键」改缩进。已归档那一组只出不进
            </XhTableCaption>
            <XhTableHeader>
              <XhTableRow>
                {columns.map(col => (
                  <XhTableColumnHeader key={col.id} value={col.id}>
                    <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                  </XhTableColumnHeader>
                ))}
              </XhTableRow>
            </XhTableHeader>
            <XhTableBody>
              {/* 收起的分组连着它的子行整段不出现；摊平、层级号与 aria 三件套都归库，这里只管渲 */}
              {visibleRows.filter(item => item.kind === "data").map(row => (
                <XhTableRow key={row.id} value={row.id}>
                  {/* 缩进是首格的内边距，与库报的层级号同源 */}
                  <XhTableCell value="name" style={{ paddingInlineStart: `${row.level * 16}px` }}>
                    {/* 把手只服务指针，键盘那一路走裸左右方向键，因此它对读屏隐藏也不占 Tab 位 */}
                    {row.expandable
                      ? <XhTableExpandTrigger />
                      : <span aria-hidden="true" style={twistySpacer} />}
                    {byId.get(row.id)?.label}
                  </XhTableCell>
                  <XhTableCell value="owner">{byId.get(row.id)?.owner}</XhTableCell>
                </XhTableRow>
              ))}
            </XhTableBody>
          </>
        )}
      </XhTableRoot>
      <span data-demo-output>{log}</span>
    </div>
  );
}
```

```html
<div id="table-tree-drag" style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table data-host row-reorderable>
    <div data-xh-part="root">
      <div data-xh-part="caption">
        拖到一行中段是放进这一行，拖到上下两端是插在它前后；也可以 Tab 进表体，用「Alt +
        上下键」同层挪、「Alt + 左右键」改缩进。已归档那一组只出不进
      </div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">任务</span></div>
          <div data-xh-part="column-header" value="owner"><span data-xh-part="column-label">负责人</span></div>
        </div>
      </div>
      <div data-xh-part="body" data-body></div>
    </div>
  </xh-table>
  <span data-log data-demo-output>按住任意一行拖走，或 Tab 进表体按 Alt + 方向键搬</span>
</div>

<script type="module">
  const scope = document.getElementById("table-tree-drag");
  const table = scope.querySelector("[data-host]");
  const body = scope.querySelector("[data-body]");
  const log = scope.querySelector("[data-log]");

  table.columns = [
    { id: "name", label: "任务", width: "14rem" },
    { id: "owner", label: "负责人" },
  ];

  // 表格的树是一份带 parentId 的扁平数组：父子归属由 parentId 定，同层次序由数组里的先后定
  let tasks = [
    { id: "client", label: "客户端", owner: "赵一", parentId: null, group: true },
    { id: "t1", label: "登录页改版", owner: "钱二", parentId: "client" },
    { id: "t2", label: "离线缓存", owner: "孙三", parentId: "client" },
    { id: "server", label: "服务端", owner: "李四", parentId: null, group: true },
    { id: "t3", label: "限流中间件", owner: "周五", parentId: "server" },
    { id: "archive", label: "已归档", owner: "吴六", parentId: null, group: true },
    { id: "t4", label: "旧版导出", owner: "郑七", parentId: "archive" },
  ];

  let expanded = ["client", "server", "archive"];

  // 叶子行没有开合把手，补一块同宽的空位，两种行的文字才起在同一处
  const SPACER_STYLE =
    "display: inline-flex; flex: none; inline-size: var(--xh-table-trigger-size, var(--xh-control-indicator-size))";

  const byId = () => new Map(tasks.map((task) => [task.id, task]));

  // 收起的分组连着它的子行整段不出现；这份摊平与库算行号用的是同一条口径：
  // 根行按数组先后，子行紧跟各自的父
  function visible() {
    const children = new Map();
    for (const task of tasks) {
      const list = children.get(task.parentId) ?? [];
      list.push(task);
      children.set(task.parentId, list);
    }
    const out = [];
    const walk = (parentId, level) => {
      for (const task of children.get(parentId) ?? []) {
        const kids = children.get(task.id) ?? [];
        const expandable = kids.length > 0 || !!task.group;
        out.push({ task, level, expandable });
        if (expandable && expanded.includes(task.id)) walk(task.id, level + 1);
      }
    };
    walk(null, 1);
    return out;
  }

  function rowNode(entry) {
    const el = document.createElement("div");
    el.dataset.xhPart = "row";
    el.setAttribute("value", entry.task.id);

    const name = document.createElement("div");
    name.dataset.xhPart = "cell";
    name.setAttribute("value", "name");
    // 缩进是首格的内边距，与库报的层级号同源
    name.style.paddingInlineStart = `${entry.level * 16}px`;
    const twisty = document.createElement("span");
    if (entry.expandable) {
      // 把手只服务指针，键盘那一路走裸左右方向键，因此它对读屏隐藏也不占 Tab 位
      twisty.dataset.xhPart = "expand-trigger";
    } else {
      twisty.setAttribute("aria-hidden", "true");
      twisty.setAttribute("style", SPACER_STYLE);
    }
    name.append(twisty, entry.task.label);

    const owner = document.createElement("div");
    owner.dataset.xhPart = "cell";
    owner.setAttribute("value", "owner");
    owner.textContent = entry.task.owner;

    el.append(name, owner);
    return el;
  }

  // 行序与父子归属的事实源就是这份数组。分组行标上 expandable：
  // 有子行的行本来就展得开，标了它的分组被搬空之后也仍收得下东西
  function render() {
    table.expandedValue = expanded;
    table.rows = tasks.map((task) => ({
      id: task.id,
      parentId: task.parentId ?? undefined,
      expandable: task.group,
    }));
    body.replaceChildren(...visible().map(rowNode));
  }

  // 这一次搬家许不许。库自己兜住「落在自己身上 / 落进自己的后代 / 算下来还是原位」，
  // 「落进普通数据行」也早被挡掉——只有可展开或已经有子行的行才给中段那一档。
  // 剩下的是这份数据的规矩：已归档那一组只出不进。它是函数，只走属性
  table.allowRowDrop = (move) => move.parent !== "archive";

  table.addEventListener("expanded-value-change", (event) => {
    expanded = event.detail.value;
    render();
  });

  // 写回是两件事：按 ids 重排，再把搬走那一行的 parentId 换成 parent。
  // 只重排它会留在原来的父下面，只换父则同层次序对不上，缺一件都是错的
  table.addEventListener("row-move", (event) => {
    const move = event.detail;
    const known = byId();
    tasks = move.ids.flatMap((id) => {
      const task = known.get(id);
      if (!task) return [];
      return [id === move.id ? { ...task, parentId: move.parent } : task];
    });
    render();
    const where = move.parent == null ? "根层" : (known.get(move.parent)?.label ?? move.parent);
    log.textContent = `${known.get(move.id)?.label ?? move.id} 搬到了${where}第 ${
      move.index + 1
    } 位`;
  });

  render();
</script>
```

### 列设置与工具条

工具条渲染为表的兄弟排在表前（root 是 grid，工具条不能进入其中）；列设置区按 columnSettings 渲染，隐藏的列也在其中，只剩最后一列显示时该按钮转为禁用

```vue
<script setup lang="ts">
import {
  XhPopoverContent,
  XhPopoverPositioner,
  XhPopoverRoot,
  XhPopoverTitle,
  XhPopoverTrigger,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableColumnList,
  XhTableColumnVisibilityTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableToolbar,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

interface Member {
  id: string;
  name: string;
  dept: string;
  city: string;
  level: string;
}

const columns = [
  { id: "name", label: "姓名", width: "7rem" },
  { id: "dept", label: "部门", width: "9rem" },
  { id: "city", label: "城市", width: "7rem" },
  { id: "level", label: "职级" },
];

const members: Member[] = [
  { id: "u1", name: "赵一", dept: "平台研发", city: "杭州", level: "P6" },
  { id: "u2", name: "钱二", dept: "前端体验", city: "上海", level: "P7" },
  { id: "u3", name: "孙三", dept: "基础架构", city: "北京", level: "P6" },
  { id: "u4", name: "李四", dept: "前端体验", city: "杭州", level: "P5" },
];

const rows = members.map(m => ({ id: m.id }));

// 偏好存哪儿归使用者：这里只把它显示出来，存 localStorage 还是存后端都是应用的事
const saved = ref<string>("尚未改过");
const rowStyle = { display: "flex", alignItems: "center", gap: "8px" };
const nameStyle = { cursor: "pointer" };
const cell = (m: Member, id: string) => m[id as keyof Member];
const toolbarTitle = computed(() => `成员 ${members.length} 人`);
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot
      :columns="columns"
      :rows="rows"
      @column-preference-change="saved = JSON.stringify($event.value)"
    >
      <template #toolbar="{ columnSettings, setColumnHidden }">
        <XhTableToolbar>
          <span>{{ toolbarTitle }}</span>
          <XhPopoverRoot placement="bottom-end" size="sm">
            <XhPopoverTrigger aria-label="列设置">列设置</XhPopoverTrigger>
            <XhPopoverPositioner>
              <XhPopoverContent>
                <XhPopoverTitle>列设置</XhPopoverTitle>
                <XhTableColumnList>
                  <div v-for="col in columnSettings" :key="col.id" :style="rowStyle">
                    <XhTableColumnVisibilityTrigger :value="col.id" />
                    <span
                      :style="nameStyle"
                      @click="col.toggleable && setColumnHidden(col.id, !col.hidden)"
                    >
                      {{ col.label }}
                    </span>
                  </div>
                </XhTableColumnList>
              </XhPopoverContent>
            </XhPopoverPositioner>
          </XhPopoverRoot>
        </XhTableToolbar>
      </template>
      <template #default="{ columns: shown }">
        <XhTableHeader>
          <XhTableRow>
            <XhTableColumnHeader v-for="col in shown" :key="col.id" :value="col.id">
              <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
            </XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          <XhTableRow v-for="m in members" :key="m.id" :value="m.id">
            <XhTableCell v-for="col in shown" :key="col.id" :value="col.id">
              {{ cell(m, col.id) }}
            </XhTableCell>
          </XhTableRow>
        </XhTableBody>
      </template>
    </XhTableRoot>
    <span data-demo-output>存下来的列偏好：{{ saved }}</span>
  </div>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import {
  XhPopoverContent,
  XhPopoverPositioner,
  XhPopoverRoot,
  XhPopoverTitle,
  XhPopoverTrigger,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableColumnList,
  XhTableColumnVisibilityTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableToolbar,
} from "@xihan-ui/react";
import { useState } from "react";

interface Member {
  id: string;
  name: string;
  dept: string;
  city: string;
  level: string;
}

const columns = [
  { id: "name", label: "姓名", width: "7rem" },
  { id: "dept", label: "部门", width: "9rem" },
  { id: "city", label: "城市", width: "7rem" },
  { id: "level", label: "职级" },
];

const members: Member[] = [
  { id: "u1", name: "赵一", dept: "平台研发", city: "杭州", level: "P6" },
  { id: "u2", name: "钱二", dept: "前端体验", city: "上海", level: "P7" },
  { id: "u3", name: "孙三", dept: "基础架构", city: "北京", level: "P6" },
  { id: "u4", name: "李四", dept: "前端体验", city: "杭州", level: "P5" },
];

const rows = members.map(m => ({ id: m.id }));

const rowStyle: CSSProperties = { display: "flex", alignItems: "center", gap: "8px" };
const nameStyle: CSSProperties = { cursor: "pointer" };
const cell = (m: Member, id: string): string => m[id as keyof Member];
const toolbarTitle = `成员 ${members.length} 人`;

export default function Demo(): ReactNode {
  // 偏好存哪儿归使用者：这里只把它显示出来，存 localStorage 还是存后端都是应用的事
  const [saved, setSaved] = useState<string>("尚未改过");

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        columns={columns}
        rows={rows}
        onColumnPreferenceChange={details => setSaved(JSON.stringify(details.value))}
        toolbar={({ columnSettings, setColumnHidden }) => (
          <XhTableToolbar>
            <span>{toolbarTitle}</span>
            <XhPopoverRoot placement="bottom-end" size="sm">
              <XhPopoverTrigger aria-label="列设置">列设置</XhPopoverTrigger>
              <XhPopoverPositioner>
                <XhPopoverContent>
                  <XhPopoverTitle>列设置</XhPopoverTitle>
                  <XhTableColumnList>
                    {columnSettings.map(col => (
                      <div key={col.id} style={rowStyle}>
                        <XhTableColumnVisibilityTrigger value={col.id} />
                        <span
                          style={nameStyle}
                          onClick={() => col.toggleable && setColumnHidden(col.id, !col.hidden)}
                        >
                          {col.label}
                        </span>
                      </div>
                    ))}
                  </XhTableColumnList>
                </XhPopoverContent>
              </XhPopoverPositioner>
            </XhPopoverRoot>
          </XhTableToolbar>
        )}
      >
        {({ columns: shown }) => (
          <>
            <XhTableHeader>
              <XhTableRow>
                {shown.map(col => (
                  <XhTableColumnHeader key={col.id} value={col.id}>
                    <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                  </XhTableColumnHeader>
                ))}
              </XhTableRow>
            </XhTableHeader>
            <XhTableBody>
              {members.map(m => (
                <XhTableRow key={m.id} value={m.id}>
                  {shown.map(col => (
                    <XhTableCell key={col.id} value={col.id}>
                      {cell(m, col.id)}
                    </XhTableCell>
                  ))}
                </XhTableRow>
              ))}
            </XhTableBody>
          </>
        )}
      </XhTableRoot>
      <span data-demo-output>{`存下来的列偏好：${saved}`}</span>
    </div>
  );
}
```

```html
<div id="table-settings" style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table id="table-settings-table">
    <div data-xh-part="toolbar">
      <span>成员 4 人</span>
      <!-- 设置区直接摆在工具条里：角色节点归它外面最近的那个 xh-* 元素，
           套进另一个自定义元素（比如浮层）里就不再是这张表的部件了 -->
      <div data-xh-part="column-list" id="table-settings-list"></div>
    </div>
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
          <div data-xh-part="column-header" value="dept"><span data-xh-part="column-label">部门</span></div>
          <div data-xh-part="column-header" value="city"><span data-xh-part="column-label">城市</span></div>
          <div data-xh-part="column-header" value="level"><span data-xh-part="column-label">职级</span></div>
        </div>
      </div>
      <div data-xh-part="body" id="table-settings-body"></div>
    </div>
  </xh-table>
  <span id="table-settings-readout" data-demo-output>存下来的列偏好：尚未改过</span>
</div>

<script type="module">
  const stage = document.getElementById("table-settings");
  const table = document.getElementById("table-settings-table");
  const list = document.getElementById("table-settings-list");
  const body = document.getElementById("table-settings-body");
  const readout = document.getElementById("table-settings-readout");

  const columns = [
    { id: "name", label: "姓名", width: "7rem" },
    { id: "dept", label: "部门", width: "9rem" },
    { id: "city", label: "城市", width: "7rem" },
    { id: "level", label: "职级" },
  ];
  const members = [
    { id: "u1", name: "赵一", dept: "平台研发", city: "杭州", level: "P6" },
    { id: "u2", name: "钱二", dept: "前端体验", city: "上海", level: "P7" },
    { id: "u3", name: "孙三", dept: "基础架构", city: "北京", level: "P6" },
    { id: "u4", name: "李四", dept: "前端体验", city: "杭州", level: "P5" },
  ];

  table.columns = columns;
  table.rows = members.map((m) => ({ id: m.id }));

  // 行与格子是作者写的：这里一次建好，之后只改显隐
  body.replaceChildren(
    ...members.map((m) => {
      const row = document.createElement("div");
      row.setAttribute("data-xh-part", "row");
      row.setAttribute("value", m.id);
      for (const col of columns) {
        const cell = document.createElement("div");
        cell.setAttribute("data-xh-part", "cell");
        cell.setAttribute("value", col.id);
        cell.textContent = m[col.id];
        row.append(cell);
      }
      return row;
    }),
  );

  // 设置区一列一行：一颗显隐把手加一段列名
  list.replaceChildren(
    ...columns.map((col) => {
      const line = document.createElement("div");
      line.style.cssText = "display: flex; align-items: center; gap: 8px";
      const trigger = document.createElement("span");
      trigger.setAttribute("data-xh-part", "column-visibility-trigger");
      trigger.setAttribute("value", col.id);
      const name = document.createElement("span");
      name.textContent = col.label;
      line.append(trigger, name);
      return line;
    }),
  );

  // WC 这一侧标记归作者：藏起来的列，它的表头格与单元格由作者自己收起
  function syncColumns() {
    const hidden = new Set(table.columnSettings.filter((c) => c.hidden).map((c) => c.id));
    for (const el of stage.querySelectorAll('[data-xh-part="column-header"], [data-xh-part="cell"]')) {
      el.hidden = hidden.has(el.getAttribute("value"));
    }
  }

  table.addEventListener("column-preference-change", (event) => {
    readout.textContent = `存下来的列偏好：${JSON.stringify(event.detail.value)}`;
    syncColumns();
  });

  syncColumns();
</script>
```

### 树形表级联勾选

cascade 与树的级联同一套算法：勾父行整枝带上，子行勾满父行跟着勾中、勾了一部分显示半选，禁用行的子树不动；对外值缺省只收叶行

```vue
<script setup lang="ts">
import type { TableSelection } from "@xihan-ui/headless";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableExpandTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
  XhTableSelectAllTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const columns = [
  { id: "name", label: "组织", width: "13rem" },
  { id: "owner", label: "负责人" },
];

const units = [
  { id: "rd", label: "研发中心", owner: "赵一", parentId: undefined },
  { id: "rd-web", label: "前端组", owner: "钱二", parentId: "rd" },
  { id: "rd-api", label: "服务端组", owner: "孙三", parentId: "rd" },
  { id: "rd-lab", label: "实验室（冻结）", owner: "李四", parentId: "rd", disabled: true },
  { id: "ops", label: "运维中心", owner: "周五", parentId: undefined },
  { id: "ops-sre", label: "稳定性组", owner: "吴六", parentId: "ops" },
];

const byId = new Map(units.map(unit => [unit.id, unit]));
const rows = units.map(unit => ({ id: unit.id, parentId: unit.parentId, disabled: unit.disabled }));
const selection = ref<TableSelection>([]);
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 12px">
    <XhTableRoot
      v-slot="{ visibleRows }"
      v-model:selection="selection"
      :columns="columns"
      :prefix-columns="['select']"
      :rows="rows"
      :default-expanded-value="['rd', 'ops']"
      selection-mode="multiple"
      cascade
    >
      <XhTableHeader>
        <XhTableRow>
          <!-- 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 -->
          <XhTableColumnHeader value="__select__"><XhTableSelectAllTrigger /></XhTableColumnHeader>
          <XhTableColumnHeader value="name"><XhTableColumnLabel>组织</XhTableColumnLabel></XhTableColumnHeader>
          <XhTableColumnHeader value="owner"><XhTableColumnLabel>负责人</XhTableColumnLabel></XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow
          v-for="row in visibleRows.filter((item) => item.kind === 'data')"
          :key="row.id"
          :value="row.id"
        >
          <XhTableCell value="__select__"><XhTableRowSelectTrigger /></XhTableCell>
          <XhTableCell value="name" :style="{ paddingInlineStart: `${row.level * 16}px` }">
            <XhTableExpandTrigger v-if="row.level === 1" />
            {{ byId.get(row.id)?.label }}
          </XhTableCell>
          <XhTableCell value="owner">{{ byId.get(row.id)?.owner }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>选中：{{ selection === "all" ? "全部" : selection.length ? selection.join("、") : "（无）" }}</span>
  </div>
</template>
```

```tsx
import type { TableSelection } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableExpandTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
  XhTableSelectAllTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

const columns = [
  { id: "name", label: "组织", width: "13rem" },
  { id: "owner", label: "负责人" },
];

const units = [
  { id: "rd", label: "研发中心", owner: "赵一", parentId: undefined },
  { id: "rd-web", label: "前端组", owner: "钱二", parentId: "rd" },
  { id: "rd-api", label: "服务端组", owner: "孙三", parentId: "rd" },
  { id: "rd-lab", label: "实验室（冻结）", owner: "李四", parentId: "rd", disabled: true },
  { id: "ops", label: "运维中心", owner: "周五", parentId: undefined },
  { id: "ops-sre", label: "稳定性组", owner: "吴六", parentId: "ops" },
];

const byId = new Map(units.map(unit => [unit.id, unit]));
const rows = units.map(unit => ({ id: unit.id, parentId: unit.parentId, disabled: unit.disabled }));

export default function Demo(): ReactNode {
  const [selection, setSelection] = useState<TableSelection>([]);
  return (
    <div style={{ width: "100%", maxWidth: 560, display: "grid", gap: 12 }}>
      <XhTableRoot
        columns={columns}
        prefixColumns={["select"]}
        rows={rows}
        defaultExpandedValue={["rd", "ops"]}
        selectionMode="multiple"
        cascade
        selection={selection}
        onSelectionChange={details => setSelection(details.value)}
      >
        {({ visibleRows }) => (
          <>
            <XhTableHeader>
              <XhTableRow>
                {/* 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 */}
                <XhTableColumnHeader value="__select__"><XhTableSelectAllTrigger /></XhTableColumnHeader>
                <XhTableColumnHeader value="name"><XhTableColumnLabel>组织</XhTableColumnLabel></XhTableColumnHeader>
                <XhTableColumnHeader value="owner"><XhTableColumnLabel>负责人</XhTableColumnLabel></XhTableColumnHeader>
              </XhTableRow>
            </XhTableHeader>
            <XhTableBody>
              {visibleRows.filter(item => item.kind === "data").map(row => (
                <XhTableRow key={row.id} value={row.id}>
                  <XhTableCell value="__select__"><XhTableRowSelectTrigger /></XhTableCell>
                  <XhTableCell value="name" style={{ paddingInlineStart: `${row.level * 16}px` }}>
                    {row.level === 1 ? <XhTableExpandTrigger /> : null}
                    {byId.get(row.id)?.label}
                  </XhTableCell>
                  <XhTableCell value="owner">{byId.get(row.id)?.owner}</XhTableCell>
                </XhTableRow>
              ))}
            </XhTableBody>
          </>
        )}
      </XhTableRoot>
      <span data-demo-output>{`选中：${selection === "all" ? "全部" : selection.length ? selection.join("、") : "（无）"}`}</span>
    </div>
  );
}
```

```html
<div id="table-tree-cascade" style="width: 100%; max-width: 560px; display: grid; gap: 12px">
  <xh-table data-host selection-mode="multiple" cascade>
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <!-- 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 -->
          <div data-xh-part="column-header" value="__select__"><span data-xh-part="select-all-trigger"></span></div>
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">组织</span></div>
          <div data-xh-part="column-header" value="owner"><span data-xh-part="column-label">负责人</span></div>
        </div>
      </div>
      <div data-xh-part="body" data-body></div>
    </div>
  </xh-table>
  <span data-log data-demo-output>选中：（无）</span>
</div>

<script type="module">
  const scope = document.getElementById("table-tree-cascade");
  const table = scope.querySelector("[data-host]");
  const body = scope.querySelector("[data-body]");
  const log = scope.querySelector("[data-log]");

  const units = [
    { id: "rd", label: "研发中心", owner: "赵一", parentId: undefined },
    { id: "rd-web", label: "前端组", owner: "钱二", parentId: "rd" },
    { id: "rd-api", label: "服务端组", owner: "孙三", parentId: "rd" },
    { id: "rd-lab", label: "实验室（冻结）", owner: "李四", parentId: "rd", disabled: true },
    { id: "ops", label: "运维中心", owner: "周五", parentId: undefined },
    { id: "ops-sre", label: "稳定性组", owner: "吴六", parentId: "ops" },
  ];

  // 选择列由库插在最前面并占住列号，数组只走属性
  table.prefixColumns = ["select"];
  table.columns = [
    { id: "name", label: "组织", width: "13rem" },
    { id: "owner", label: "负责人" },
  ];
  table.rows = units.map(unit => ({ id: unit.id, parentId: unit.parentId, disabled: unit.disabled }));
  table.defaultExpandedValue = ["rd", "ops"];
  const unitOf = new Map(units.map(unit => [unit.id, unit]));

  // 按元素给的可见行铺表体：收起的那一枝不在其中，层级也由它给出
  function render() {
    const visible = table.visibleRows.filter(meta => meta.kind === "data");
    body.replaceChildren(...visible.map((meta) => {
      const unit = unitOf.get(meta.id);
      const row = document.createElement("div");
      row.dataset.xhPart = "row";
      row.setAttribute("value", unit.id);
      const select = document.createElement("div");
      select.dataset.xhPart = "cell";
      select.setAttribute("value", "__select__");
      const trigger = document.createElement("span");
      trigger.dataset.xhPart = "row-select-trigger";
      select.append(trigger);
      const name = document.createElement("div");
      name.dataset.xhPart = "cell";
      name.setAttribute("value", "name");
      name.style.paddingInlineStart = `${meta.level * 16}px`;
      if (meta.expandable) {
        const expand = document.createElement("span");
        expand.dataset.xhPart = "expand-trigger";
        name.append(expand);
      }
      name.append(unit.label);
      const owner = document.createElement("div");
      owner.dataset.xhPart = "cell";
      owner.setAttribute("value", "owner");
      owner.textContent = unit.owner;
      row.append(select, name, owner);
      return row;
    }));
  }

  // 展开集合变了就按新的可见行重铺
  table.addEventListener("expanded-value-change", async () => {
    await table.updateComplete;
    render();
  });
  table.addEventListener("selection-change", (event) => {
    const value = event.detail.value;
    log.textContent = `选中：${value === "all" ? "全部" : value.length ? value.join("、") : "（无）"}`;
  });

  await table.updateComplete;
  render();
</script>
```

### 单元格合并

cellSpan 逐格询问合并区的大小：部门列按连续相同的值纵向合并，汇总行的两个季度横向合并；作者照常逐格渲染，被合并掉的格子由表格收起或留成占位

```vue
<script setup lang="ts">
import type { TableCellSpan, TableCellSpanDetails } from "@xihan-ui/headless";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";

const columns = [
  { id: "dept", label: "部门", width: "7rem" },
  { id: "name", label: "姓名", width: "7rem" },
  { id: "q1", label: "Q1", width: "5rem" },
  { id: "q2", label: "Q2", width: "5rem" },
];

const people = [
  { id: "p1", dept: "研发", name: "赵一", q1: "12", q2: "15" },
  { id: "p2", dept: "研发", name: "钱二", q1: "9", q2: "11" },
  { id: "p3", dept: "研发", name: "孙三", q1: "7", q2: "10" },
  { id: "p4", dept: "运维", name: "李四", q1: "5", q2: "6" },
  { id: "p5", dept: "运维", name: "周五", q1: "4", q2: "8" },
  { id: "sum", dept: "合计", name: "—", q1: "上半年 104", q2: "" },
];

const rows = people.map(p => ({ id: p.id }));

// 部门列：同一部门的第一行往下合并到这个部门的最后一行；汇总行的 Q1 横跨两列
function cellSpan({ row, rowIndex, column }: TableCellSpanDetails): TableCellSpan | null {
  const person = people[rowIndex]!;
  if (column.id === "dept" && row.id !== "sum") {
    if (rowIndex > 0 && people[rowIndex - 1]!.dept === person.dept)
      return null;
    let span = 1;
    while (people[rowIndex + span]?.dept === person.dept)
      span += 1;
    return { rowSpan: span };
  }
  if (row.id === "sum" && column.id === "q1")
    return { colSpan: 2 };
  return null;
}
</script>

<template>
  <div style="width: 100%; max-width: 560px">
    <XhTableRoot :columns="columns" :rows="rows" :cell-span="cellSpan" split>
      <XhTableCaption>季度交付单量</XhTableCaption>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="p in people" :key="p.id" :value="p.id">
          <XhTableCell v-for="col in columns" :key="col.id" :value="col.id">
            {{ p[col.id as keyof typeof p] }}
          </XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { TableCellSpan, TableCellSpanDetails } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

const columns = [
  { id: "dept", label: "部门", width: "7rem" },
  { id: "name", label: "姓名", width: "7rem" },
  { id: "q1", label: "Q1", width: "5rem" },
  { id: "q2", label: "Q2", width: "5rem" },
];

const people = [
  { id: "p1", dept: "研发", name: "赵一", q1: "12", q2: "15" },
  { id: "p2", dept: "研发", name: "钱二", q1: "9", q2: "11" },
  { id: "p3", dept: "研发", name: "孙三", q1: "7", q2: "10" },
  { id: "p4", dept: "运维", name: "李四", q1: "5", q2: "6" },
  { id: "p5", dept: "运维", name: "周五", q1: "4", q2: "8" },
  { id: "sum", dept: "合计", name: "—", q1: "上半年 104", q2: "" },
];

const rows = people.map(p => ({ id: p.id }));

// 部门列：同一部门的第一行往下合并到这个部门的最后一行；汇总行的 Q1 横跨两列
function cellSpan({ row, rowIndex, column }: TableCellSpanDetails): TableCellSpan | null {
  const person = people[rowIndex]!;
  if (column.id === "dept" && row.id !== "sum") {
    if (rowIndex > 0 && people[rowIndex - 1]!.dept === person.dept)
      return null;
    let span = 1;
    while (people[rowIndex + span]?.dept === person.dept)
      span += 1;
    return { rowSpan: span };
  }
  if (row.id === "sum" && column.id === "q1")
    return { colSpan: 2 };
  return null;
}

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: 560 }}>
      <XhTableRoot columns={columns} rows={rows} cellSpan={cellSpan} split>
        <XhTableCaption>季度交付单量</XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {people.map(p => (
            <XhTableRow key={p.id} value={p.id}>
              {columns.map(col => (
                <XhTableCell key={col.id} value={col.id}>{p[col.id as keyof typeof p]}</XhTableCell>
              ))}
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px">
  <xh-table id="table-cell-span" split>
    <div data-xh-part="root">
      <div data-xh-part="caption">季度交付单量</div>
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="dept"><span data-xh-part="column-label">部门</span></div>
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
          <div data-xh-part="column-header" value="q1"><span data-xh-part="column-label">Q1</span></div>
          <div data-xh-part="column-header" value="q2"><span data-xh-part="column-label">Q2</span></div>
        </div>
      </div>
      <div data-xh-part="body" data-body></div>
    </div>
  </xh-table>
</div>

<script type="module">
  const table = document.getElementById("table-cell-span");
  const body = table.querySelector("[data-body]");

  const columns = [
    { id: "dept", label: "部门", width: "7rem" },
    { id: "name", label: "姓名", width: "7rem" },
    { id: "q1", label: "Q1", width: "5rem" },
    { id: "q2", label: "Q2", width: "5rem" },
  ];

  const people = [
    { id: "p1", dept: "研发", name: "赵一", q1: "12", q2: "15" },
    { id: "p2", dept: "研发", name: "钱二", q1: "9", q2: "11" },
    { id: "p3", dept: "研发", name: "孙三", q1: "7", q2: "10" },
    { id: "p4", dept: "运维", name: "李四", q1: "5", q2: "6" },
    { id: "p5", dept: "运维", name: "周五", q1: "4", q2: "8" },
    { id: "sum", dept: "合计", name: "—", q1: "上半年 104", q2: "" },
  ];

  const rows = people.map(p => ({ id: p.id }));

  // 部门列：同一部门的第一行往下合并到这个部门的最后一行；汇总行的 Q1 横跨两列
  function cellSpan({ row, rowIndex, column }) {
    const person = people[rowIndex];
    if (column.id === "dept" && row.id !== "sum") {
      if (rowIndex > 0 && people[rowIndex - 1].dept === person.dept)
        return null;
      let span = 1;
      while (people[rowIndex + span]?.dept === person.dept)
        span += 1;
      return { rowSpan: span };
    }
    if (row.id === "sum" && column.id === "q1")
      return { colSpan: 2 };
    return null;
  }

  table.columns = columns;
  table.rows = rows;
  // 合并询问是函数，只走属性
  table.cellSpan = cellSpan;
  // 作者照常逐格写：被合并掉的格子由元素写上 hidden 或留成占位
  body.replaceChildren(...people.map((p) => {
    const row = document.createElement("div");
    row.dataset.xhPart = "row";
    row.setAttribute("value", p.id);
    row.append(...columns.map((col) => {
      const cell = document.createElement("div");
      cell.dataset.xhPart = "cell";
      cell.setAttribute("value", col.id);
      cell.textContent = p[col.id];
      return cell;
    }));
    return row;
  }));
</script>
```

### 导出 CSV

工具条里放一个下载按钮：点击时按当前的排序与列头现拼 CSV，Excel 打开不乱码要带 BOM，字段里的逗号、引号与换行按规则转义

```vue
<script setup lang="ts">
import { DownloadIcon } from "@xihan-ui/icons";
import {
  XhDownloadTrigger,
  XhIcon,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableSortTrigger,
  XhTableToolbar,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

interface Member {
  id: string;
  name: string;
  dept: string;
  note: string;
}

const columns = [
  { id: "name", label: "姓名", width: "7rem", sortable: true },
  { id: "dept", label: "部门", width: "8rem", sortable: true },
  { id: "note", label: "备注" },
];

const members: Member[] = [
  { id: "u1", name: "赵一", dept: "平台研发", note: "负责网关，兼管发布" },
  { id: "u2", name: "钱二", dept: "前端体验", note: "组件库, 设计系统" },
  { id: "u3", name: "孙三", dept: "基础架构", note: "口头禅是\"先压测\"" },
  { id: "u4", name: "李四", dept: "前端体验", note: "控制台" },
];

type Sort = { id: string; direction: "asc" | "desc" }[];

function sortMembers(sort: Sort): Member[] {
  if (!sort.length)
    return members;
  return [...members].sort((a, b) => {
    for (const s of sort) {
      const diff = a[s.id as keyof Member].localeCompare(b[s.id as keyof Member], "zh");
      if (diff !== 0)
        return s.direction === "asc" ? diff : -diff;
    }
    return 0;
  });
}

// 含逗号、引号或换行的字段整段加引号，里面的引号写两遍
function field(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll("\"", "\"\"")}"` : value;
}

// 列头取 columns 的 label，行序取当前排序；开头的 BOM 让 Excel 按 UTF-8 读
function toCsv(list: Member[]): string {
  const lines = [
    columns.map(col => field(col.label)).join(","),
    ...list.map(m => columns.map(col => field(m[col.id as keyof Member])).join(",")),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

const sort = ref<Sort>([]);
const sorted = computed(() => sortMembers(sort.value));
const rows = computed(() => sorted.value.map(m => ({ id: m.id })));
</script>

<template>
  <div style="width: 100%; max-width: 560px">
    <XhTableRoot v-model:sort="sort" :columns="columns" :rows="rows">
      <template #toolbar>
        <XhTableToolbar>
          <span>成员 {{ members.length }} 人</span>
          <!-- 点击时才拼：导出的是那一刻的排序结果 -->
          <XhDownloadTrigger
            :data="() => toCsv(sorted)"
            file-name="members.csv"
            mime-type="text/csv"
            size="sm"
          >
            <XhIcon :icon="DownloadIcon" /> 导出 CSV
          </XhDownloadTrigger>
        </XhTableToolbar>
      </template>
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
            <XhTableSortTrigger v-if="col.sortable" />
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="m in sorted" :key="m.id" :value="m.id">
          <XhTableCell value="name">{{ m.name }}</XhTableCell>
          <XhTableCell value="dept">{{ m.dept }}</XhTableCell>
          <XhTableCell value="note">{{ m.note }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { DownloadIcon } from "@xihan-ui/icons";
import {
  XhDownloadTrigger,
  XhIcon,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableSortTrigger,
  XhTableToolbar,
} from "@xihan-ui/react";
import { useState } from "react";

interface Member {
  id: string;
  name: string;
  dept: string;
  note: string;
}

const columns = [
  { id: "name", label: "姓名", width: "7rem", sortable: true },
  { id: "dept", label: "部门", width: "8rem", sortable: true },
  { id: "note", label: "备注" },
];

const members: Member[] = [
  { id: "u1", name: "赵一", dept: "平台研发", note: "负责网关，兼管发布" },
  { id: "u2", name: "钱二", dept: "前端体验", note: "组件库, 设计系统" },
  { id: "u3", name: "孙三", dept: "基础架构", note: "口头禅是\"先压测\"" },
  { id: "u4", name: "李四", dept: "前端体验", note: "控制台" },
];

type Sort = { id: string; direction: "asc" | "desc" }[];

function sortMembers(sort: Sort): Member[] {
  if (!sort.length)
    return members;
  return [...members].sort((a, b) => {
    for (const s of sort) {
      const diff = a[s.id as keyof Member].localeCompare(b[s.id as keyof Member], "zh");
      if (diff !== 0)
        return s.direction === "asc" ? diff : -diff;
    }
    return 0;
  });
}

// 含逗号、引号或换行的字段整段加引号，里面的引号写两遍
function field(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll("\"", "\"\"")}"` : value;
}

// 列头取 columns 的 label，行序取当前排序；开头的 BOM 让 Excel 按 UTF-8 读
function toCsv(list: Member[]): string {
  const lines = [
    columns.map(col => field(col.label)).join(","),
    ...list.map(m => columns.map(col => field(m[col.id as keyof Member])).join(",")),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

export default function Demo(): ReactNode {
  const [sort, setSort] = useState<Sort>([]);
  const sorted = sortMembers(sort);
  return (
    <div style={{ width: "100%", maxWidth: 560 }}>
      <XhTableRoot
        columns={columns}
        rows={sorted.map(m => ({ id: m.id }))}
        sort={sort}
        onSortChange={details => setSort(details.value)}
        toolbar={() => (
          <XhTableToolbar>
            <span>{`成员 ${members.length} 人`}</span>
            {/* 点击时才拼：导出的是那一刻的排序结果 */}
            <XhDownloadTrigger data={() => toCsv(sorted)} fileName="members.csv" mimeType="text/csv" size="sm">
              <XhIcon icon={DownloadIcon} />
              {" "}
              导出 CSV
            </XhDownloadTrigger>
          </XhTableToolbar>
        )}
      >
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
                {col.sortable ? <XhTableSortTrigger /> : null}
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {sorted.map(m => (
            <XhTableRow key={m.id} value={m.id}>
              <XhTableCell value="name">{m.name}</XhTableCell>
              <XhTableCell value="dept">{m.dept}</XhTableCell>
              <XhTableCell value="note">{m.note}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px">
  <xh-table id="table-export-csv">
    <div data-xh-part="toolbar">
      <span>成员 4 人</span>
      <!-- 点击时才拼：导出的是那一刻的排序结果 -->
      <xh-download-trigger id="table-export-csv-download" file-name="members.csv" mime-type="text/csv" size="sm">
        <button data-xh-part="root">
          <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10L12 15L17 10"/><path d="M12 3V15"/></svg>
          导出 CSV
        </button>
      </xh-download-trigger>
    </div>
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name">
            <span data-xh-part="column-label">姓名</span>
            <span data-xh-part="sort-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="dept">
            <span data-xh-part="column-label">部门</span>
            <span data-xh-part="sort-trigger"></span>
          </div>
          <div data-xh-part="column-header" value="note"><span data-xh-part="column-label">备注</span></div>
        </div>
      </div>
      <div data-xh-part="body" data-body></div>
    </div>
  </xh-table>
</div>

<script type="module">
  const table = document.getElementById("table-export-csv");
  const download = document.getElementById("table-export-csv-download");
  const body = table.querySelector("[data-body]");

  const columns = [
    { id: "name", label: "姓名", width: "7rem", sortable: true },
    { id: "dept", label: "部门", width: "8rem", sortable: true },
    { id: "note", label: "备注" },
  ];

  const members = [
    { id: "u1", name: "赵一", dept: "平台研发", note: "负责网关，兼管发布" },
    { id: "u2", name: "钱二", dept: "前端体验", note: "组件库, 设计系统" },
    { id: "u3", name: "孙三", dept: "基础架构", note: "口头禅是\"先压测\"" },
    { id: "u4", name: "李四", dept: "前端体验", note: "控制台" },
  ];

  function sortMembers(sort) {
    if (!sort.length)
      return members;
    return [...members].sort((a, b) => {
      for (const s of sort) {
        const diff = a[s.id].localeCompare(b[s.id], "zh");
        if (diff !== 0)
          return s.direction === "asc" ? diff : -diff;
      }
      return 0;
    });
  }

  // 含逗号、引号或换行的字段整段加引号，里面的引号写两遍
  function field(value) {
    return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  }

  // 列头取 columns 的 label，行序取当前排序；开头的 BOM 让 Excel 按 UTF-8 读
  function toCsv(list) {
    const lines = [
      columns.map(col => field(col.label)).join(","),
      ...list.map(m => columns.map(col => field(m[col.id])).join(",")),
    ];
    return `\uFEFF${lines.join("\r\n")}`;
  }

  let sorted = members;

  function render() {
    table.rows = sorted.map(m => ({ id: m.id }));
    body.replaceChildren(...sorted.map((m) => {
      const row = document.createElement("div");
      row.dataset.xhPart = "row";
      row.setAttribute("value", m.id);
      row.append(...columns.map((col) => {
        const cell = document.createElement("div");
        cell.dataset.xhPart = "cell";
        cell.setAttribute("value", col.id);
        cell.textContent = m[col.id];
        return cell;
      }));
      return row;
    }));
  }

  table.columns = columns;
  table.addEventListener("sort-change", (event) => {
    sorted = sortMembers(event.detail.value);
    render();
  });
  // 取数函数只走属性；点击时才拼
  download.data = () => toCsv(sorted);
  render();
</script>
```

### 行主操作

点一行报告行与点中的那一列，焦点停在行上按 Enter 报告行：据此下钻或联动

```vue
<script setup lang="ts">
import type { TableActionDetails } from "@xihan-ui/headless";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";
import { ref } from "vue";

const columns = [
  { id: "region", label: "大区", width: "8rem" },
  { id: "orders", label: "订单", align: "end" as const },
  { id: "amount", label: "金额", align: "end" as const },
];

const sales = [
  { id: "north", region: "华北", orders: "1,204", amount: "¥ 386,200" },
  { id: "east", region: "华东", orders: "2,318", amount: "¥ 742,900" },
  { id: "south", region: "华南", orders: "1,876", amount: "¥ 590,400" },
];

const rows = sales.map(s => ({ id: s.id }));
const picked = ref<TableActionDetails | null>(null);
</script>

<template>
  <div style="width: 100%; max-width: 560px; display: grid; gap: 8px">
    <XhTableRoot :columns="columns" :rows="rows" @action="picked = $event">
      <XhTableHeader>
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="s in sales" :key="s.id" :value="s.id">
          <XhTableCell value="region">{{ s.region }}</XhTableCell>
          <XhTableCell value="orders">{{ s.orders }}</XhTableCell>
          <XhTableCell value="amount">{{ s.amount }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
    <span data-demo-output>
      {{ picked ? `行 ${picked.value}，列 ${picked.column ?? "（键盘）"}` : "点一行，或焦点停在行上按 Enter" }}
    </span>
  </div>
</template>
```

```tsx
import type { TableActionDetails } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { useState } from "react";

const columns = [
  { id: "region", label: "大区", width: "8rem" },
  { id: "orders", label: "订单", align: "end" as const },
  { id: "amount", label: "金额", align: "end" as const },
];

const sales = [
  { id: "north", region: "华北", orders: "1,204", amount: "¥ 386,200" },
  { id: "east", region: "华东", orders: "2,318", amount: "¥ 742,900" },
  { id: "south", region: "华南", orders: "1,876", amount: "¥ 590,400" },
];

const rows = sales.map(s => ({ id: s.id }));

export default function Demo(): ReactNode {
  const [picked, setPicked] = useState<TableActionDetails | null>(null);

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "8px" }}>
      <XhTableRoot columns={columns} rows={rows} onAction={setPicked}>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {sales.map(s => (
            <XhTableRow key={s.id} value={s.id}>
              <XhTableCell value="region">{s.region}</XhTableCell>
              <XhTableCell value="orders">{s.orders}</XhTableCell>
              <XhTableCell value="amount">{s.amount}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>
        {picked ? `行 ${picked.value}，列 ${picked.column ?? "（键盘）"}` : "点一行，或焦点停在行上按 Enter"}
      </span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px; display: grid; gap: 8px">
  <xh-table id="table-row-action">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="region"><span data-xh-part="column-label">大区</span></div>
          <div data-xh-part="column-header" value="orders"><span data-xh-part="column-label">订单</span></div>
          <div data-xh-part="column-header" value="amount"><span data-xh-part="column-label">金额</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="north">
          <div data-xh-part="cell" value="region">华北</div>
          <div data-xh-part="cell" value="orders">1,204</div>
          <div data-xh-part="cell" value="amount">¥ 386,200</div>
        </div>
        <div data-xh-part="row" value="east">
          <div data-xh-part="cell" value="region">华东</div>
          <div data-xh-part="cell" value="orders">2,318</div>
          <div data-xh-part="cell" value="amount">¥ 742,900</div>
        </div>
        <div data-xh-part="row" value="south">
          <div data-xh-part="cell" value="region">华南</div>
          <div data-xh-part="cell" value="orders">1,876</div>
          <div data-xh-part="cell" value="amount">¥ 590,400</div>
        </div>
      </div>
    </div>
  </xh-table>
  <span id="table-row-action-output" data-demo-output>点一行，或焦点停在行上按 Enter</span>
</div>

<script type="module">
  // 两份定义都是数组，只能走 property
  const table = document.getElementById("table-row-action");
  table.columns = [
    { id: "region", label: "大区", width: "8rem" },
    { id: "orders", label: "订单", align: "end" },
    { id: "amount", label: "金额", align: "end" },
  ];
  table.rows = [{ id: "north" }, { id: "east" }, { id: "south" }];

  // 指针给出点中的那一列，键盘触发时列为 null
  const output = document.getElementById("table-row-action-output");
  table.addEventListener("action", (event) => {
    const { value, column } = event.detail;
    output.textContent = `行 ${value}，列 ${column ?? "（键盘）"}`;
  });
</script>
```

### 单元格导航

navigation="cell" 照 treegrid 在格子之间走：Tab 进表体落在行上，右键进到格子，方向键在格子之间走、上下键走同一列；Enter 或 F2 进格内的输入框编辑，编辑时方向键归输入框，Esc 退回格子

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableExpandTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTextFieldRoot,
} from "@xihan-ui/vue";

const columns = [
  { id: "label", label: "显示名", width: "16rem" },
  { id: "value", label: "取值" },
];

// 选项树：父子由 parentId 定
const options = [
  { id: "east", label: "华东", value: "east" },
  { id: "sh", label: "上海", value: "shanghai", parentId: "east" },
  { id: "hz", label: "杭州", value: "hangzhou", parentId: "east" },
  { id: "south", label: "华南", value: "south" },
  { id: "gz", label: "广州", value: "guangzhou", parentId: "south" },
];

const byId = new Map(options.map(option => [option.id, option]));
const rows = options.map(option => ({ id: option.id, parentId: option.parentId }));
</script>

<template>
  <XhTableRoot
    v-slot="{ visibleRows }"
    :columns="columns"
    :rows="rows"
    :default-expanded-value="['east', 'south']"
    navigation="cell"
    aria-label="地区选项"
    style="width: 100%; max-width: 560px"
  >
    <XhTableHeader>
      <XhTableRow>
        <XhTableColumnHeader value="label"><XhTableColumnLabel>显示名</XhTableColumnLabel></XhTableColumnHeader>
        <XhTableColumnHeader value="value"><XhTableColumnLabel>取值</XhTableColumnLabel></XhTableColumnHeader>
      </XhTableRow>
    </XhTableHeader>
    <XhTableBody>
      <XhTableRow
        v-for="row in visibleRows.filter((item) => item.kind === 'data')"
        :key="row.id"
        :value="row.id"
      >
        <XhTableCell value="label" :style="{ paddingInlineStart: `${row.level * 16}px` }">
          <XhTableExpandTrigger v-if="row.level === 1" />
          <XhTextFieldRoot size="sm" :default-value="byId.get(row.id)?.label" :aria-label="`${byId.get(row.id)?.label}的显示名`" />
        </XhTableCell>
        <XhTableCell value="value">
          <XhTextFieldRoot size="sm" :default-value="byId.get(row.id)?.value" :aria-label="`${byId.get(row.id)?.label}的取值`" />
        </XhTableCell>
      </XhTableRow>
    </XhTableBody>
  </XhTableRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableExpandTrigger,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTextFieldRoot,
} from "@xihan-ui/react";

const columns = [
  { id: "label", label: "显示名", width: "16rem" },
  { id: "value", label: "取值" },
];

// 选项树：父子由 parentId 定
const options = [
  { id: "east", label: "华东", value: "east" },
  { id: "sh", label: "上海", value: "shanghai", parentId: "east" },
  { id: "hz", label: "杭州", value: "hangzhou", parentId: "east" },
  { id: "south", label: "华南", value: "south" },
  { id: "gz", label: "广州", value: "guangzhou", parentId: "south" },
];

const byId = new Map(options.map(option => [option.id, option]));
const rows = options.map(option => ({ id: option.id, parentId: option.parentId }));

export default function Demo(): ReactNode {
  return (
    <XhTableRoot
      columns={columns}
      rows={rows}
      defaultExpandedValue={["east", "south"]}
      navigation="cell"
      aria-label="地区选项"
      style={{ width: "100%", maxWidth: 560 }}
    >
      {({ visibleRows }) => (
        <>
          <XhTableHeader>
            <XhTableRow>
              <XhTableColumnHeader value="label"><XhTableColumnLabel>显示名</XhTableColumnLabel></XhTableColumnHeader>
              <XhTableColumnHeader value="value"><XhTableColumnLabel>取值</XhTableColumnLabel></XhTableColumnHeader>
            </XhTableRow>
          </XhTableHeader>
          <XhTableBody>
            {visibleRows.filter(item => item.kind === "data").map(row => (
              <XhTableRow key={row.id} value={row.id}>
                <XhTableCell value="label" style={{ paddingInlineStart: `${row.level * 16}px` }}>
                  {row.level === 1 ? <XhTableExpandTrigger /> : null}
                  <XhTextFieldRoot size="sm" defaultValue={byId.get(row.id)?.label} ariaLabel={`${byId.get(row.id)?.label}的显示名`} />
                </XhTableCell>
                <XhTableCell value="value">
                  <XhTextFieldRoot size="sm" defaultValue={byId.get(row.id)?.value} ariaLabel={`${byId.get(row.id)?.label}的取值`} />
                </XhTableCell>
              </XhTableRow>
            ))}
          </XhTableBody>
        </>
      )}
    </XhTableRoot>
  );
}
```

```html
<div id="table-cell-navigation" style="width: 100%; max-width: 560px">
  <xh-table data-host navigation="cell" aria-label="地区选项">
    <div data-xh-part="root">
      <div data-xh-part="header">
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="label"><span data-xh-part="column-label">显示名</span></div>
          <div data-xh-part="column-header" value="value"><span data-xh-part="column-label">取值</span></div>
        </div>
      </div>
      <div data-xh-part="body" data-body></div>
    </div>
  </xh-table>
</div>

<script type="module">
  const scope = document.getElementById("table-cell-navigation");
  const table = scope.querySelector("[data-host]");
  const body = scope.querySelector("[data-body]");

  table.columns = [
    { id: "label", label: "显示名", width: "16rem" },
    { id: "value", label: "取值" },
  ];

  // 选项树：父子由 parentId 定
  const options = [
    { id: "east", label: "华东", value: "east" },
    { id: "sh", label: "上海", value: "shanghai", parentId: "east" },
    { id: "hz", label: "杭州", value: "hangzhou", parentId: "east" },
    { id: "south", label: "华南", value: "south" },
    { id: "gz", label: "广州", value: "guangzhou", parentId: "south" },
  ];

  let expanded = ["east", "south"];

  function textField(value, label) {
    const field = document.createElement("xh-text-field");
    field.setAttribute("size", "sm");
    field.setAttribute("default-value", value);
    field.setAttribute("aria-label", label);
    field.innerHTML =
      '<div data-xh-part="root"><div data-xh-part="control"><input data-xh-part="input" /></div></div>';
    return field;
  }

  function rowNode(option) {
    const level = option.parentId ? 2 : 1;
    const el = document.createElement("div");
    el.dataset.xhPart = "row";
    el.setAttribute("value", option.id);

    const label = document.createElement("div");
    label.dataset.xhPart = "cell";
    label.setAttribute("value", "label");
    label.style.paddingInlineStart = `${level * 16}px`;
    if (level === 1) {
      const trigger = document.createElement("span");
      trigger.dataset.xhPart = "expand-trigger";
      label.append(trigger);
    }
    label.append(textField(option.label, `${option.label}的显示名`));

    const value = document.createElement("div");
    value.dataset.xhPart = "cell";
    value.setAttribute("value", "value");
    value.append(textField(option.value, `${option.label}的取值`));

    el.append(label, value);
    return el;
  }

  // 行节点建一次留着用：收起再展开，格里改过的内容还在
  const nodes = new Map(options.map((option) => [option.id, rowNode(option)]));

  // 收起的父行连着子行整段不出现。只插入、摘掉子行，不挪父行：挪动持有焦点的节点会丢焦点
  function render() {
    table.expandedValue = expanded;
    table.rows = options.map((option) => ({ id: option.id, parentId: option.parentId }));
    const visible = options
      .filter((option) => !option.parentId || expanded.includes(option.parentId))
      .map((option) => nodes.get(option.id));
    for (const node of [...body.children]) {
      if (!visible.includes(node)) node.remove();
    }
    visible.forEach((node, index) => {
      if (body.children[index] !== node) body.insertBefore(node, body.children[index] ?? null);
    });
  }

  table.addEventListener("expanded-value-change", (event) => {
    expanded = event.detail.value;
    render();
  });

  render();
</script>
```

### 手写部件

columns 是列号与列宽的唯一事实源，rows 是行序与行号的唯一事实源，标记只负责外观；列名装在 column-label 里，它是列头里唯一可收窄的一格，排序与列宽把手写在它旁边

```vue
<script setup lang="ts">
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/vue";

const columns = [
  { id: "name", label: "姓名", width: "8rem" },
  { id: "dept", label: "部门" },
  { id: "level", label: "职级", width: "6rem" },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发", level: "P6" },
  { id: "u2", name: "钱二", dept: "前端体验", level: "P7" },
  { id: "u3", name: "孙三", dept: "基础架构", level: "P6" },
  { id: "u4", name: "李四", dept: "质量保障", level: "P5" },
];

const rows = members.map(m => ({ id: m.id }));
</script>

<template>
  <div style="width: 100%; max-width: 560px">
    <XhTableRoot :columns="columns" :rows="rows">
      <XhTableCaption>团队成员</XhTableCaption>
      <XhTableHeader>
        <!-- 表头行不给 value，它恒占行号空间的第 1 行 -->
        <XhTableRow>
          <XhTableColumnHeader v-for="col in columns" :key="col.id" :value="col.id">
            <XhTableColumnLabel>{{ col.label }}</XhTableColumnLabel>
          </XhTableColumnHeader>
        </XhTableRow>
      </XhTableHeader>
      <XhTableBody>
        <XhTableRow v-for="m in members" :key="m.id" :value="m.id">
          <XhTableCell value="name">{{ m.name }}</XhTableCell>
          <XhTableCell value="dept">{{ m.dept }}</XhTableCell>
          <XhTableCell value="level">{{ m.level }}</XhTableCell>
        </XhTableRow>
      </XhTableBody>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";

const columns = [
  { id: "name", label: "姓名", width: "8rem" },
  { id: "dept", label: "部门" },
  { id: "level", label: "职级", width: "6rem" },
];

const members = [
  { id: "u1", name: "赵一", dept: "平台研发", level: "P6" },
  { id: "u2", name: "钱二", dept: "前端体验", level: "P7" },
  { id: "u3", name: "孙三", dept: "基础架构", level: "P6" },
  { id: "u4", name: "李四", dept: "质量保障", level: "P5" },
];

const rows = members.map(m => ({ id: m.id }));

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: "560px" }}>
      <XhTableRoot columns={columns} rows={rows}>
        <XhTableCaption>团队成员</XhTableCaption>
        <XhTableHeader>
          {/* 表头行不给 value，它恒占行号空间的第 1 行 */}
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {members.map(m => (
            <XhTableRow key={m.id} value={m.id}>
              <XhTableCell value="name">{m.name}</XhTableCell>
              <XhTableCell value="dept">{m.dept}</XhTableCell>
              <XhTableCell value="level">{m.level}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px">
  <xh-table id="table-basic">
    <div data-xh-part="root">
      <div data-xh-part="caption">团队成员</div>
      <div data-xh-part="header">
        <!-- 表头行不给 value，它恒占行号空间的第 1 行 -->
        <div data-xh-part="row">
          <div data-xh-part="column-header" value="name"><span data-xh-part="column-label">姓名</span></div>
          <div data-xh-part="column-header" value="dept"><span data-xh-part="column-label">部门</span></div>
          <div data-xh-part="column-header" value="level"><span data-xh-part="column-label">职级</span></div>
        </div>
      </div>
      <div data-xh-part="body">
        <div data-xh-part="row" value="u1">
          <div data-xh-part="cell" value="name">赵一</div>
          <div data-xh-part="cell" value="dept">平台研发</div>
          <div data-xh-part="cell" value="level">P6</div>
        </div>
        <div data-xh-part="row" value="u2">
          <div data-xh-part="cell" value="name">钱二</div>
          <div data-xh-part="cell" value="dept">前端体验</div>
          <div data-xh-part="cell" value="level">P7</div>
        </div>
        <div data-xh-part="row" value="u3">
          <div data-xh-part="cell" value="name">孙三</div>
          <div data-xh-part="cell" value="dept">基础架构</div>
          <div data-xh-part="cell" value="level">P6</div>
        </div>
        <div data-xh-part="row" value="u4">
          <div data-xh-part="cell" value="name">李四</div>
          <div data-xh-part="cell" value="dept">质量保障</div>
          <div data-xh-part="cell" value="level">P5</div>
        </div>
      </div>
    </div>
  </xh-table>
</div>

<script type="module">
  // 两份定义都是数组，只能走 property
  const table = document.getElementById("table-basic");

  table.columns = [
    { id: "name", label: "姓名", width: "8rem" },
    { id: "dept", label: "部门" },
    { id: "level", label: "职级", width: "6rem" },
  ];
  table.rows = [{ id: "u1" }, { id: "u2" }, { id: "u3" }, { id: "u4" }];
</script>
```

### 格子插槽

数据驱动下要在格子里放标签、链接这类内容时接管那一格：参数里有记录、字段值与本来要显示的文字，别的列照常交出文字；不读字段的列写 field: null，文字由 format 从整条记录拼

```vue
<script setup lang="ts">
import type { TableColumnDef } from "@xihan-ui/headless";
import { XhTableRoot, XhTagLabel, XhTagRoot } from "@xihan-ui/vue";

const statusMeta = {
  todo: { label: "待办", tone: "neutral" as const },
  doing: { label: "进行中", tone: "brand" as const },
  done: { label: "已完成", tone: "success" as const },
};

type Status = keyof typeof statusMeta;

interface Task {
  id: string;
  name: string;
  owner: string;
  status: Status;
  done: number;
  total: number;
}

// 筛选项的 label 是给人看的字，value 与字段值比
const columns: TableColumnDef<Task>[] = [
  { id: "name", label: "任务", sortable: true },
  { id: "owner", label: "负责人", width: "7rem" },
  {
    id: "status",
    label: "状态",
    width: "8rem",
    filterOptions: Object.entries(statusMeta).map(([value, meta]) => ({ value, label: meta.label })),
  },
  // 不读字段的列：文字由 format 从整条记录拼，排序靠 compare
  {
    id: "progress",
    field: null,
    label: "进度",
    width: "6rem",
    sortable: true,
    compare: (a, b) => a.done / a.total - b.done / b.total,
    format: (_, task) => `${task.done}/${task.total}`,
  },
];

const tasks: Task[] = [
  { id: "t1", name: "接入单点登录", owner: "赵一", status: "doing", done: 3, total: 5 },
  { id: "t2", name: "导出报表", owner: "钱二", status: "todo", done: 0, total: 4 },
  { id: "t3", name: "表格虚拟滚动", owner: "孙三", status: "done", done: 6, total: 6 },
  { id: "t4", name: "暗色主题", owner: "李四", status: "doing", done: 1, total: 3 },
];

const statusOf = (task: Task | undefined): (typeof statusMeta)[Status] => statusMeta[task?.status ?? "todo"];
</script>

<template>
  <div style="width: 100%; max-width: 560px">
    <XhTableRoot :columns="columns" :data="tasks" aria-label="任务">
      <!-- 状态那一列放一枚标签，语气跟着状态走；别的列交出本来要显示的文字 -->
      <template #cell="{ column, record, text }">
        <XhTagRoot v-if="column.id === 'status'" :tone="statusOf(record).tone" size="sm">
          <XhTagLabel>{{ statusOf(record).label }}</XhTagLabel>
        </XhTagRoot>
        <template v-else>
          {{ text }}
        </template>
      </template>
    </XhTableRoot>
  </div>
</template>
```

```tsx
import type { TableColumnDef } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhTableRoot, XhTagLabel, XhTagRoot } from "@xihan-ui/react";

const statusMeta = {
  todo: { label: "待办", tone: "neutral" as const },
  doing: { label: "进行中", tone: "brand" as const },
  done: { label: "已完成", tone: "success" as const },
};

type Status = keyof typeof statusMeta;

interface Task {
  id: string;
  name: string;
  owner: string;
  status: Status;
  done: number;
  total: number;
}

// 筛选项的 label 是给人看的字，value 与字段值比
const columns: TableColumnDef<Task>[] = [
  { id: "name", label: "任务", sortable: true },
  { id: "owner", label: "负责人", width: "7rem" },
  {
    id: "status",
    label: "状态",
    width: "8rem",
    filterOptions: Object.entries(statusMeta).map(([value, meta]) => ({ value, label: meta.label })),
  },
  // 不读字段的列：文字由 format 从整条记录拼，排序靠 compare
  {
    id: "progress",
    field: null,
    label: "进度",
    width: "6rem",
    sortable: true,
    compare: (a, b) => a.done / a.total - b.done / b.total,
    format: (_, task) => `${task.done}/${task.total}`,
  },
];

const tasks: Task[] = [
  { id: "t1", name: "接入单点登录", owner: "赵一", status: "doing", done: 3, total: 5 },
  { id: "t2", name: "导出报表", owner: "钱二", status: "todo", done: 0, total: 4 },
  { id: "t3", name: "表格虚拟滚动", owner: "孙三", status: "done", done: 6, total: 6 },
  { id: "t4", name: "暗色主题", owner: "李四", status: "doing", done: 1, total: 3 },
];

const statusOf = (task: Task | undefined): (typeof statusMeta)[Status] => statusMeta[task?.status ?? "todo"];

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: "560px" }}>
      <XhTableRoot
        columns={columns}
        data={tasks}
        aria-label="任务"
        // 状态那一列放一枚标签，语气跟着状态走；别的列交出本来要显示的文字
        renderCell={({ column, record, text }) =>
          column.id === "status"
            ? (
                <XhTagRoot tone={statusOf(record).tone} size="sm">
                  <XhTagLabel>{statusOf(record).label}</XhTagLabel>
                </XhTagRoot>
              )
            : text}
      />
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 560px">
  <xh-table id="table-data-cell">
    <div data-xh-part="root" aria-label="任务"></div>
  </xh-table>
</div>

<script type="module">
  const statusMeta = {
    todo: { label: "待办", tone: "neutral" },
    doing: { label: "进行中", tone: "brand" },
    done: { label: "已完成", tone: "success" },
  };

  const tasks = [
    { id: "t1", name: "接入单点登录", owner: "赵一", status: "doing", done: 3, total: 5 },
    { id: "t2", name: "导出报表", owner: "钱二", status: "todo", done: 0, total: 4 },
    { id: "t3", name: "表格虚拟滚动", owner: "孙三", status: "done", done: 6, total: 6 },
    { id: "t4", name: "暗色主题", owner: "李四", status: "doing", done: 1, total: 3 },
  ];

  const table = document.getElementById("table-data-cell");

  // 筛选项的 label 是给人看的字，value 与字段值比
  table.columns = [
    { id: "name", label: "任务", sortable: true },
    { id: "owner", label: "负责人", width: "7rem" },
    {
      id: "status",
      label: "状态",
      width: "8rem",
      filterOptions: Object.entries(statusMeta).map(([value, meta]) => ({ value, label: meta.label })),
    },
    // 不读字段的列：文字由 format 从整条记录拼，排序靠 compare
    {
      id: "progress",
      field: null,
      label: "进度",
      width: "6rem",
      sortable: true,
      compare: (a, b) => a.done / a.total - b.done / b.total,
      format: (_, task) => `${task.done}/${task.total}`,
    },
  ];
  table.data = tasks;

  // 状态那一列逐格接管：宿主的直接子节点写 slot="cell:<行 id>:<列 id>"，元素把它搬进对应的格子；
  // 行被筛掉时它跟着回到宿主里，行回来再搬进去
  for (const task of tasks) {
    const meta = statusMeta[task.status];
    const tag = document.createElement("xh-tag");
    tag.setAttribute("slot", `cell:${task.id}:status`);
    tag.setAttribute("tone", meta.tone);
    tag.setAttribute("size", "sm");
    const root = document.createElement("span");
    root.setAttribute("data-xh-part", "root");
    const label = document.createElement("span");
    label.setAttribute("data-xh-part", "label");
    label.textContent = meta.label;
    root.append(label);
    tag.append(root);
    table.append(tag);
  }
</script>
```

### 数据驱动的虚拟滚动

一万行只加一个 virtual：表体只铺滚到的那一屏，滚的是表格根节点，吸顶表头、排序与方向键仍按完整的一万行算；Virtualizer 那一块开了才加载

```vue
<script setup lang="ts">
import type { TableColumnDef } from "@xihan-ui/headless";
import { XhTableRoot } from "@xihan-ui/vue";

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];

interface Person {
  id: string;
  no: number;
  name: string;
  dept: string;
}

const columns: TableColumnDef<Person>[] = [
  { id: "no", label: "编号", width: "6rem", sortable: true },
  { id: "name", label: "姓名", width: "8rem" },
  { id: "dept", label: "部门", filterOptions: depts.map(value => ({ value })) },
];

const people: Person[] = Array.from({ length: 10000 }, (_, i) => ({
  id: `u${i + 1}`,
  no: i + 1,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length]!,
}));
</script>

<template>
  <XhTableRoot
    :columns="columns"
    :data="people"
    virtual
    sticky-header
    aria-label="员工"
    style="inline-size: 100%; max-inline-size: 520px"
  />
</template>
```

```tsx
import type { TableColumnDef } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhTableRoot } from "@xihan-ui/react";

const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];

interface Person {
  id: string;
  no: number;
  name: string;
  dept: string;
}

const columns: TableColumnDef<Person>[] = [
  { id: "no", label: "编号", width: "6rem", sortable: true },
  { id: "name", label: "姓名", width: "8rem" },
  { id: "dept", label: "部门", filterOptions: depts.map(value => ({ value })) },
];

const people: Person[] = Array.from({ length: 10000 }, (_, i) => ({
  id: `u${i + 1}`,
  no: i + 1,
  name: `员工 ${i + 1}`,
  dept: depts[i % depts.length]!,
}));

export default function Demo(): ReactNode {
  return (
    <XhTableRoot
      columns={columns}
      data={people}
      virtual
      stickyHeader
      aria-label="员工"
      style={{ inlineSize: "100%", maxInlineSize: "520px" }}
    />
  );
}
```

```html
<xh-table id="table-data-virtual" virtual sticky-header>
  <div data-xh-part="root" aria-label="员工" style="inline-size: 100%; max-inline-size: 520px"></div>
</xh-table>

<script type="module">
  const depts = ["平台研发", "前端体验", "基础架构", "质量保障"];
  const table = document.getElementById("table-data-virtual");

  table.columns = [
    { id: "no", label: "编号", width: "6rem", sortable: true },
    { id: "name", label: "姓名", width: "8rem" },
    { id: "dept", label: "部门", filterOptions: depts.map((value) => ({ value })) },
  ];

  table.data = Array.from({ length: 10000 }, (_, i) => ({
    id: `u${i + 1}`,
    no: i + 1,
    name: `员工 ${i + 1}`,
    dept: depts[i % depts.length],
  }));
</script>
```

### 远程模式

开 remote 后表格只铺服务端交来的这一页：排序钮、筛选菜单与分页照常可点，只改写状态、发事件，取数归宿主；分页按 recordCount 算页数，取数在途时表体照留、根上报 aria-busy

```vue
<script setup lang="ts">
import type { TableColumnDef, TableFilterValue, TableSortDescriptor } from "@xihan-ui/headless";
import { XhTableRoot } from "@xihan-ui/vue";
import { ref, watch } from "vue";

interface Order {
  id: string;
  customer: string;
  status: string;
  amount: number;
}

const statuses = ["待付款", "已发货", "已完成"];
const PAGE_SIZE = 8;

// 模拟服务端：整份数据只在这里，按排序、筛选与页码切好一页再交出去
const orders: Order[] = Array.from({ length: 57 }, (_, i) => ({
  id: `o${i + 1}`,
  customer: `客户 ${String(i + 1).padStart(2, "0")}`,
  status: statuses[i % statuses.length]!,
  amount: ((i * 37) % 900) + 100,
}));

interface Query {
  page: number;
  sort: TableSortDescriptor[];
  filterValue: TableFilterValue;
}

function fetchOrders({ page, sort, filterValue }: Query): Promise<{ rows: Order[]; total: number }> {
  const picked = filterValue.status ?? [];
  const hit = orders.filter(order => picked.length === 0 || picked.includes(order.status));
  const [by] = sort;
  if (by) {
    const sign = by.direction === "asc" ? 1 : -1;
    hit.sort((a, b) => sign * (by.id === "amount" ? a.amount - b.amount : a.customer.localeCompare(b.customer)));
  }
  const rows = hit.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return new Promise(resolve => setTimeout(resolve, 400, { rows, total: hit.length }));
}

const columns: TableColumnDef<Order>[] = [
  { id: "customer", label: "客户", sortable: true },
  { id: "status", label: "状态", filterOptions: statuses.map(value => ({ value })) },
  { id: "amount", label: "金额", sortable: true, align: "end", format: value => `¥ ${value}` },
];

const page = ref(1);
const sort = ref<TableSortDescriptor[]>([]);
const filterValue = ref<TableFilterValue>({});
const rows = ref<Order[]>([]);
const total = ref(0);
const loading = ref(false);

// 筛选一变表格自己回到第 1 页：两处改动同一拍落下，这里只取一次数；晚到的旧请求不覆盖新结果
let ticket = 0;
watch([page, sort, filterValue], async () => {
  const mine = ++ticket;
  loading.value = true;
  const result = await fetchOrders({ page: page.value, sort: sort.value, filterValue: filterValue.value });
  if (mine !== ticket)
    return;
  rows.value = result.rows;
  total.value = result.total;
  loading.value = false;
}, { immediate: true });
</script>

<template>
  <div style="width: 100%; max-width: 640px; display: grid; gap: 12px">
    <XhTableRoot
      v-model:page="page"
      v-model:sort="sort"
      v-model:filter-value="filterValue"
      :columns="columns"
      :data="rows"
      :record-count="total"
      :page-size="PAGE_SIZE"
      :loading="loading"
      remote
      pagination
      aria-label="订单"
    />
    <span data-demo-output>第 {{ page }} 页 · 共 {{ total }} 条{{ loading ? " · 取数中" : "" }}</span>
  </div>
</template>
```

```tsx
import type { TableColumnDef, TableFilterValue, TableSortDescriptor } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhTableRoot } from "@xihan-ui/react";
import { useEffect, useState } from "react";

interface Order {
  id: string;
  customer: string;
  status: string;
  amount: number;
}

const statuses = ["待付款", "已发货", "已完成"];
const PAGE_SIZE = 8;

// 模拟服务端：整份数据只在这里，按排序、筛选与页码切好一页再交出去
const orders: Order[] = Array.from({ length: 57 }, (_, i) => ({
  id: `o${i + 1}`,
  customer: `客户 ${String(i + 1).padStart(2, "0")}`,
  status: statuses[i % statuses.length]!,
  amount: ((i * 37) % 900) + 100,
}));

interface Query {
  page: number;
  sort: TableSortDescriptor[];
  filterValue: TableFilterValue;
}

function fetchOrders({ page, sort, filterValue }: Query): Promise<{ rows: Order[]; total: number }> {
  const picked = filterValue.status ?? [];
  const hit = orders.filter(order => picked.length === 0 || picked.includes(order.status));
  const [by] = sort;
  if (by) {
    const sign = by.direction === "asc" ? 1 : -1;
    hit.sort((a, b) => sign * (by.id === "amount" ? a.amount - b.amount : a.customer.localeCompare(b.customer)));
  }
  const rows = hit.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return new Promise(resolve => setTimeout(resolve, 400, { rows, total: hit.length }));
}

const columns: TableColumnDef<Order>[] = [
  { id: "customer", label: "客户", sortable: true },
  { id: "status", label: "状态", filterOptions: statuses.map(value => ({ value })) },
  { id: "amount", label: "金额", sortable: true, align: "end", format: value => `¥ ${value}` },
];

export default function Demo(): ReactNode {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<TableSortDescriptor[]>([]);
  const [filterValue, setFilterValue] = useState<TableFilterValue>({});
  const [rows, setRows] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  // 筛选一变表格自己回到第 1 页：两处改动同一拍落下，这里只取一次数；晚到的旧请求不覆盖新结果
  useEffect(() => {
    let alive = true;
    setLoading(true);
    void fetchOrders({ page, sort, filterValue }).then((result) => {
      if (!alive)
        return;
      setRows(result.rows);
      setTotal(result.total);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [page, sort, filterValue]);

  return (
    <div style={{ width: "100%", maxWidth: "640px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        columns={columns}
        data={rows}
        recordCount={total}
        pageSize={PAGE_SIZE}
        loading={loading}
        remote
        pagination
        page={page}
        onPageChange={({ value }) => setPage(value)}
        sort={sort}
        onSortChange={({ value }) => setSort(value)}
        filterValue={filterValue}
        onFilterValueChange={({ value }) => setFilterValue(value)}
        aria-label="订单"
      />
      <span data-demo-output>{`第 ${page} 页 · 共 ${total} 条${loading ? " · 取数中" : ""}`}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 640px; display: grid; gap: 12px">
  <!-- 只写 root：表头、表体与空态由元素照标准结构生成，分页生成在 root 之后 -->
  <xh-table id="table-data-remote" remote pagination page-size="8">
    <div data-xh-part="root" aria-label="订单"></div>
  </xh-table>
  <span id="table-data-remote-value" data-demo-output></span>
</div>

<script type="module">
  const statuses = ["待付款", "已发货", "已完成"];
  const PAGE_SIZE = 8;

  // 模拟服务端：整份数据只在这里，按排序、筛选与页码切好一页再交出去
  const orders = Array.from({ length: 57 }, (_, i) => ({
    id: `o${i + 1}`,
    customer: `客户 ${String(i + 1).padStart(2, "0")}`,
    status: statuses[i % statuses.length],
    amount: ((i * 37) % 900) + 100,
  }));

  function fetchOrders({ page, sort, filterValue }) {
    const picked = filterValue.status ?? [];
    const hit = orders.filter((order) => picked.length === 0 || picked.includes(order.status));
    const [by] = sort;
    if (by) {
      const sign = by.direction === "asc" ? 1 : -1;
      hit.sort((a, b) => sign * (by.id === "amount" ? a.amount - b.amount : a.customer.localeCompare(b.customer)));
    }
    const rows = hit.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return new Promise((resolve) => setTimeout(resolve, 400, { rows, total: hit.length }));
  }

  const table = document.getElementById("table-data-remote");
  const readout = document.getElementById("table-data-remote-value");

  table.columns = [
    { id: "customer", label: "客户", sortable: true },
    { id: "status", label: "状态", filterOptions: statuses.map((value) => ({ value })) },
    { id: "amount", label: "金额", sortable: true, align: "end", format: (value) => `¥ ${value}` },
  ];
  // 第一页到之前先给一份空数据：表格一开始就在数据驱动模式里，在途占位与分页立刻铺好
  table.data = [];

  const query = { page: 1, sort: [], filterValue: {} };
  let total = 0;
  let ticket = 0;
  let queued = false;

  const show = () => {
    readout.textContent = `第 ${query.page} 页 · 共 ${total} 条${table.loading ? " · 取数中" : ""}`;
  };

  // 筛选一变表格自己回到第 1 页，两个事件接连派发：排到同一个微任务里只取一次数；晚到的旧请求不覆盖新结果
  function load() {
    if (queued)
      return;
    queued = true;
    queueMicrotask(async () => {
      queued = false;
      const mine = ++ticket;
      table.loading = true;
      show();
      const result = await fetchOrders(query);
      if (mine !== ticket)
        return;
      table.data = result.rows;
      table.recordCount = result.total;
      total = result.total;
      table.loading = false;
      show();
    });
  }

  table.addEventListener("page-change", (event) => {
    query.page = event.detail.value;
    load();
  });
  table.addEventListener("sort-change", (event) => {
    query.sort = event.detail.value;
    load();
  });
  table.addEventListener("filter-value-change", (event) => {
    query.filterValue = event.detail.value;
    load();
  });
  load();
</script>
```

### 单元格省略

列上标 truncate：放不下的字收成一行省略号，指针停在被裁掉的格子上时原生提示给出全文；放得下的格子不出提示，读屏照旧念全文

```vue
<script setup lang="ts">
import type { TableColumnDef } from "@xihan-ui/headless";
import { XhTableRoot } from "@xihan-ui/vue";

interface Asset {
  id: string;
  name: string;
  path: string;
  size: string;
}

const columns: TableColumnDef<Asset>[] = [
  { id: "name", label: "文件", width: "8rem" },
  { id: "path", label: "路径", truncate: true },
  { id: "size", label: "大小", width: "5rem", align: "end" },
];

const assets: Asset[] = [
  { id: "a1", name: "logo.svg", path: "/assets/brand/logo.svg", size: "4 KB" },
  { id: "a2", name: "cover.png", path: "/assets/marketing/campaigns/2026-spring/landing/hero/cover.png", size: "812 KB" },
  { id: "a3", name: "report.pdf", path: "/shared/finance/quarterly-reports/2026/q1/board-meeting/final/report.pdf", size: "2.3 MB" },
  { id: "a4", name: "notes.md", path: "/docs/notes.md", size: "6 KB" },
];
</script>

<template>
  <div style="width: 100%; max-width: 480px">
    <XhTableRoot :columns="columns" :data="assets" aria-label="文件" />
  </div>
</template>
```

```tsx
import type { TableColumnDef } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhTableRoot } from "@xihan-ui/react";

interface Asset {
  id: string;
  name: string;
  path: string;
  size: string;
}

const columns: TableColumnDef<Asset>[] = [
  { id: "name", label: "文件", width: "8rem" },
  { id: "path", label: "路径", truncate: true },
  { id: "size", label: "大小", width: "5rem", align: "end" },
];

const assets: Asset[] = [
  { id: "a1", name: "logo.svg", path: "/assets/brand/logo.svg", size: "4 KB" },
  { id: "a2", name: "cover.png", path: "/assets/marketing/campaigns/2026-spring/landing/hero/cover.png", size: "812 KB" },
  { id: "a3", name: "report.pdf", path: "/shared/finance/quarterly-reports/2026/q1/board-meeting/final/report.pdf", size: "2.3 MB" },
  { id: "a4", name: "notes.md", path: "/docs/notes.md", size: "6 KB" },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: "480px" }}>
      <XhTableRoot columns={columns} data={assets} aria-label="文件" />
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 480px">
  <!-- 只写 root：表头与表体由元素照标准结构生成 -->
  <xh-table id="table-data-truncate">
    <div data-xh-part="root" aria-label="文件"></div>
  </xh-table>
</div>

<script type="module">
  const table = document.getElementById("table-data-truncate");

  table.columns = [
    { id: "name", label: "文件", width: "8rem" },
    { id: "path", label: "路径", truncate: true },
    { id: "size", label: "大小", width: "5rem", align: "end" },
  ];

  table.data = [
    { id: "a1", name: "logo.svg", path: "/assets/brand/logo.svg", size: "4 KB" },
    { id: "a2", name: "cover.png", path: "/assets/marketing/campaigns/2026-spring/landing/hero/cover.png", size: "812 KB" },
    { id: "a3", name: "report.pdf", path: "/shared/finance/quarterly-reports/2026/q1/board-meeting/final/report.pdf", size: "2.3 MB" },
    { id: "a4", name: "notes.md", path: "/docs/notes.md", size: "6 KB" },
  ];
</script>
```

### 单选筛选

列写 filterMode: "single"，列头的筛选菜单换成单选：选一项即收起，换一项就替换，再选一次已选的那一项撤掉这一列的筛选

```vue
<script setup lang="ts">
import type { TableColumnDef, TableFilterValue } from "@xihan-ui/headless";
import { XhTableRoot } from "@xihan-ui/vue";
import { ref } from "vue";

interface Ticket {
  id: string;
  title: string;
  priority: string;
}

const priorities = ["紧急", "高", "普通"];

const columns: TableColumnDef<Ticket>[] = [
  { id: "title", label: "工单" },
  { id: "priority", label: "优先级", width: "7rem", filterMode: "single", filterOptions: priorities.map(value => ({ value })) },
];

const tickets: Ticket[] = Array.from({ length: 9 }, (_, i) => ({
  id: `t${i + 1}`,
  title: `工单 ${i + 1}`,
  priority: priorities[(i * 2) % priorities.length]!,
}));

const filterValue = ref<TableFilterValue>({});
</script>

<template>
  <div style="width: 100%; max-width: 480px; display: grid; gap: 12px">
    <XhTableRoot v-model:filter-value="filterValue" :columns="columns" :data="tickets" aria-label="工单" />
    <span data-demo-output>优先级：{{ filterValue.priority?.[0] ?? "不限" }}</span>
  </div>
</template>
```

```tsx
import type { TableColumnDef, TableFilterValue } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhTableRoot } from "@xihan-ui/react";
import { useState } from "react";

interface Ticket {
  id: string;
  title: string;
  priority: string;
}

const priorities = ["紧急", "高", "普通"];

const columns: TableColumnDef<Ticket>[] = [
  { id: "title", label: "工单" },
  { id: "priority", label: "优先级", width: "7rem", filterMode: "single", filterOptions: priorities.map(value => ({ value })) },
];

const tickets: Ticket[] = Array.from({ length: 9 }, (_, i) => ({
  id: `t${i + 1}`,
  title: `工单 ${i + 1}`,
  priority: priorities[(i * 2) % priorities.length]!,
}));

export default function Demo(): ReactNode {
  const [filterValue, setFilterValue] = useState<TableFilterValue>({});
  return (
    <div style={{ width: "100%", maxWidth: "480px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        columns={columns}
        data={tickets}
        filterValue={filterValue}
        onFilterValueChange={({ value }) => setFilterValue(value)}
        aria-label="工单"
      />
      <span data-demo-output>{`优先级：${filterValue.priority?.[0] ?? "不限"}`}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 480px; display: grid; gap: 12px">
  <!-- 只写 root：表头与表体由元素照标准结构生成，筛选菜单生成在列头里 -->
  <xh-table id="table-data-filter-single">
    <div data-xh-part="root" aria-label="工单"></div>
  </xh-table>
  <span id="table-data-filter-single-value" data-demo-output>优先级：不限</span>
</div>

<script type="module">
  const priorities = ["紧急", "高", "普通"];

  const table = document.getElementById("table-data-filter-single");
  const readout = document.getElementById("table-data-filter-single-value");

  table.columns = [
    { id: "title", label: "工单" },
    { id: "priority", label: "优先级", width: "7rem", filterMode: "single", filterOptions: priorities.map((value) => ({ value })) },
  ];

  table.data = Array.from({ length: 9 }, (_, i) => ({
    id: `t${i + 1}`,
    title: `工单 ${i + 1}`,
    priority: priorities[(i * 2) % priorities.length],
  }));

  table.addEventListener("filter-value-change", (event) => {
    readout.textContent = `优先级：${event.detail.value.priority?.[0] ?? "不限"}`;
  });
</script>
```

### 自定义筛选面板

列写 filterMode: "custom"，列头上筛选那一格交给 filter 插槽：这里放一个气泡卡片，里面的文本框按关键字筛；筛选值仍是字符串数组，命中由列的 filter 判

```vue
<script setup lang="ts">
import type { TableColumnDef, TableFilterValue } from "@xihan-ui/headless";
import { FilterIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhPopoverContent,
  XhPopoverPositioner,
  XhPopoverRoot,
  XhPopoverTitle,
  XhPopoverTrigger,
  XhTableRoot,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

interface Member {
  id: string;
  name: string;
  city: string;
}

// 筛选值是这一列的关键字（至多一项），命中由 filter 判：名字里含有它
const columns: TableColumnDef<Member>[] = [
  { id: "name", label: "姓名", filterMode: "custom", filter: (record, values) => record.name.includes(values[0] ?? "") },
  { id: "city", label: "城市", width: "7rem" },
];

const members: Member[] = [
  { id: "u1", name: "赵一帆", city: "杭州" },
  { id: "u2", name: "钱二宁", city: "上海" },
  { id: "u3", name: "孙一鸣", city: "北京" },
  { id: "u4", name: "李四海", city: "杭州" },
  { id: "u5", name: "周五洲", city: "成都" },
];

const filterValue = ref<TableFilterValue>({});
</script>

<template>
  <div style="width: 100%; max-width: 480px; display: grid; gap: 12px">
    <XhTableRoot v-model:filter-value="filterValue" :columns="columns" :data="members" aria-label="成员">
      <template #filter="{ value, setValue, label }">
        <XhPopoverRoot placement="bottom-end" size="sm">
          <!-- 名字取插槽给的 label，与内建筛选钮同一句 -->
          <XhPopoverTrigger :aria-label="label" :style="value.length ? { color: 'var(--xh-fg-brand)' } : undefined">
            <XhIcon :icon="FilterIcon" />
          </XhPopoverTrigger>
          <XhPopoverPositioner>
            <XhPopoverContent>
              <XhPopoverTitle>按关键字筛选</XhPopoverTitle>
              <XhTextFieldRoot
                aria-label="姓名关键字"
                placeholder="输入姓名里的字"
                clearable
                :value="value[0] ?? ''"
                @value-change="(details) => setValue(details.value ? [details.value] : [])"
              />
            </XhPopoverContent>
          </XhPopoverPositioner>
        </XhPopoverRoot>
      </template>
    </XhTableRoot>
    <span data-demo-output>关键字：{{ filterValue.name?.[0] ?? "（无）" }}</span>
  </div>
</template>
```

```tsx
import type { TableColumnDef, TableFilterValue } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { FilterIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhPopoverContent,
  XhPopoverPositioner,
  XhPopoverRoot,
  XhPopoverTitle,
  XhPopoverTrigger,
  XhTableRoot,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useState } from "react";

interface Member {
  id: string;
  name: string;
  city: string;
}

// 筛选值是这一列的关键字（至多一项），命中由 filter 判：名字里含有它
const columns: TableColumnDef<Member>[] = [
  { id: "name", label: "姓名", filterMode: "custom", filter: (record, values) => record.name.includes(values[0] ?? "") },
  { id: "city", label: "城市", width: "7rem" },
];

const members: Member[] = [
  { id: "u1", name: "赵一帆", city: "杭州" },
  { id: "u2", name: "钱二宁", city: "上海" },
  { id: "u3", name: "孙一鸣", city: "北京" },
  { id: "u4", name: "李四海", city: "杭州" },
  { id: "u5", name: "周五洲", city: "成都" },
];

export default function Demo(): ReactNode {
  const [filterValue, setFilterValue] = useState<TableFilterValue>({});
  return (
    <div style={{ width: "100%", maxWidth: "480px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        columns={columns}
        data={members}
        filterValue={filterValue}
        onFilterValueChange={({ value }) => setFilterValue(value)}
        aria-label="成员"
        renderFilter={({ value, setValue, label }) => (
          <XhPopoverRoot placement="bottom-end" size="sm">
            {/* 名字取参数里的 label，与内建筛选钮同一句 */}
            <XhPopoverTrigger aria-label={label} style={value.length ? { color: "var(--xh-fg-brand)" } : undefined}>
              <XhIcon icon={FilterIcon} />
            </XhPopoverTrigger>
            <XhPopoverPositioner>
              <XhPopoverContent>
                <XhPopoverTitle>按关键字筛选</XhPopoverTitle>
                <XhTextFieldRoot
                  ariaLabel="姓名关键字"
                  placeholder="输入姓名里的字"
                  clearable
                  value={value[0] ?? ""}
                  onValueChange={({ value: text }) => setValue(text ? [text] : [])}
                />
              </XhPopoverContent>
            </XhPopoverPositioner>
          </XhPopoverRoot>
        )}
      />
      <span data-demo-output>{`关键字：${filterValue.name?.[0] ?? "（无）"}`}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 480px; display: grid; gap: 12px">
  <!-- 只写 root：表头与表体由元素照标准结构生成；写了 slot="filter:name" 的节点挪进姓名那一列的列头 -->
  <xh-table id="table-data-filter-custom">
    <div data-xh-part="root" aria-label="成员"></div>
    <xh-popover slot="filter:name" placement="bottom-end" size="sm">
      <button data-xh-part="trigger" aria-label="按姓名筛选"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 5h17L14 12.5V19l-4 2v-8.5L3.5 5Z"/></svg></button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          <h2 data-xh-part="title">按关键字筛选</h2>
          <xh-text-field id="table-data-filter-custom-keyword" aria-label="姓名关键字" placeholder="输入姓名里的字" clearable>
            <div data-xh-part="root">
              <div data-xh-part="control">
                <input data-xh-part="input" />
                <button data-xh-part="clear-trigger"></button>
              </div>
            </div>
          </xh-text-field>
        </div>
      </div>
    </xh-popover>
  </xh-table>
  <span id="table-data-filter-custom-value" data-demo-output>关键字：（无）</span>
</div>

<script type="module">
  const table = document.getElementById("table-data-filter-custom");
  const keyword = document.getElementById("table-data-filter-custom-keyword");
  const trigger = table.querySelector('xh-popover [data-xh-part="trigger"]');
  const readout = document.getElementById("table-data-filter-custom-value");

  // 筛选值是这一列的关键字（至多一项），命中由 filter 判：名字里含有它
  table.columns = [
    { id: "name", label: "姓名", filterMode: "custom", filter: (record, values) => record.name.includes(values[0] ?? "") },
    { id: "city", label: "城市", width: "7rem" },
  ];

  table.data = [
    { id: "u1", name: "赵一帆", city: "杭州" },
    { id: "u2", name: "钱二宁", city: "上海" },
    { id: "u3", name: "孙一鸣", city: "北京" },
    { id: "u4", name: "李四海", city: "杭州" },
    { id: "u5", name: "周五洲", city: "成都" },
  ];

  // 面板里的文本框经 setFilter 写回这一列；筛选值变了再回读
  keyword.addEventListener("value-change", (event) => {
    const text = event.detail.value;
    table.setFilter("name", text ? [text] : []);
  });
  table.addEventListener("filter-value-change", (event) => {
    const text = event.detail.value.name?.[0];
    trigger.style.color = text ? "var(--xh-fg-brand)" : "";
    readout.textContent = `关键字：${text ?? "（无）"}`;
  });
</script>
```

## 设计指引

### 何时使用

- 每条记录有多个字段需要按列对照。
- 需要排序、筛选、批量选择。

### 何时不用

- 每条只有标题和一句描述时，使用[列表](./list)，表格的列头是额外负担。
- 移动端窄屏上横向滚动的表格难以使用，考虑换成卡片列表。

### 相近组件

- [列表](./list)：一列同构条目，每条只有媒体、标题、描述与操作位，没有列头，也不排序、不筛选；每条只有一两项信息时选它。
- [网格列表](./grid-list)：每行能选中、触发主操作并放独立按钮，但没有列，也不排序、不筛选；记录不需要按列对照时选它。
- [描述列表](./descriptions)：一条记录的若干对标签与值；详情页只展示一条记录时选它。
- [字段数组](./field-array)：`layout="table"` 时同样排成表格样式，但每格是可编辑的表单控件，Tab 逐格经过；在表单里录入多行数据时选它。
- [树](./tree)：本组件开 `tree` 后同样能展开父子行（根节点报告为 `treegrid`），树则没有列，只有一列节点；层级数据只有名字、不需要多列属性时选它。

### 特性

- 手写列头时列名放进 `column-label`：它是列头里唯一可收窄、出省略号的一格，裸写的文字缩不下去，会把把手挤出列头，不可排序、不可改宽的列也要用它。点列名不排序，点排序钮才排序。
- 拖动改过宽的列钉在拖出的宽度上，不再参与剩余空间的分配。
- 手写多级表头时按 `headerRows` 逐层铺表头行，占位格也要渲；列偏好把一个分组的叶子列拆开时，分组格按连续的段各出一格。
- 单元格合并（`cellSpan`）时作者照常逐格渲染，被合并掉的格子也写内容：只渲了一段行时（虚拟滚动或宿主分页），起点行滚出窗口后由第一条在场的行接替起点、露出它那一格。
- 冻结列只在确有内容被压在下面时，在靠滚动区的一侧出一道描边；`scrollIntoView` 与焦点移入让目标落在冻结列之外。放进[滚动区](./scroll-area)的表格不画这道边。
- 行换位后宿主按 `row-move` 的 `ids` 写回行序，表格把这一次重排播成行从旧位置滑到新位置。
- 手写结构接[虚拟滚动](./virtualizer)：把 `collectionVirtualizer` 交给 `virtualizer`，虚拟滚动写 `scrollContainer="ancestor"`、视口放进表体且不定高，滚动面留在表格根节点上，吸顶表头与冻结列才和行对齐；Web Components 下行节点写 `data-xh-part-owner="table"`。
- 数据驱动模式（给了 `data`）下表格自己排序、筛选、分页，表后铺一组[分页](./pagination)。没写宽度的数据列以 8rem、序号列以 4rem 为伸缩基准，列头与格子才对得齐。服务端排序、筛选与分页的表开 `remote`：表格只改写状态、发事件，宿主取数后写回 `data`。
- 列筛选的形态取列的 `filterMode`：`multiple`（缺省）勾任意几项；`single` 选一项即收起，再选已选的那一项撤掉筛选；`custom` 把列头上筛选那一格交给作者（Vue 的 `filter` 插槽、React 的 `renderFilter`、Web Components 的 `slot="filter:<列 id>"` 加 `setFilter(列 id, 值)`），文本、日期、数值区间这类筛选靠它。
- 行类型按 `data` 的元素类型推断：列 id、`field` 与 `rowKey` 写错字段编译即报错，回调与 `cell` 插槽拿到的记录跟着收窄；列定义另写成常量时标成 `TableColumnDef<行类型>[]`。没给 `data` 的表格不检查列名，Vue 的 `h()` 推断不了泛型。
- 手写树形表按 `visibleRows` 铺表体，展开集合一变就照新的可见行重铺。一开始平铺、要让用户把行挪成层级的表开 `tree`。
- 运行中全部展开 / 收起用 `expandAll()` / `collapseAll()`；受控时把 `expandableTableRows(rows)`（`@xihan-ui/headless` 导出）写进 `expandedValue`。
- 工具条与列设置区都放在 `root` 之外：`root` 是 grid 系角色，子节点只能是行与行组。
- 行主操作 `onAction` 用来下钻或联动；点行本身不选中。
- `navigation="cell"` 下格子里的控件平时退出 Tab 序，焦点进到哪一格（Enter、F2 或指针点进去）才放开那一格，离开即收回。
- 占位态照[集合的占位规则](../design/patterns#占位态)；取下一页按钮的行为由作者决定，取数在途时自动停用。

### 组合

- 单元格内放[就地编辑](./editable)、[徽标](./badge)、[头像](./avatar)；末尾接[分页](./pagination)；空态使用[空状态](./empty-state)。
- 导出放进工具条：[下载按钮](./download-trigger)的 `data` 给一个取数函数，点击时按当前排序与列头现拼 CSV，导出的就是那一刻看到的顺序。

### 最佳实践

- 列宽尽量固定，不让内容长度决定列宽，否则翻页时整张表会重排。
- 批量选择要显示已选条数，并在跨页时说明选中范围。

### 反模式

- 列多到必须横向滚动却不吸附首列，滚动后无法分辨行。
- 用表格做页面布局。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-table>` |
| Vue / React 组件 | `XhTableBody` `XhTableCaption` `XhTableCell` `XhTableColumnDragTrigger` `XhTableColumnHeader` `XhTableColumnLabel` `XhTableColumnList` `XhTableColumnResizeTrigger` `XhTableColumnVisibilityTrigger` `XhTableEmpty` `XhTableExpandTrigger` `XhTableExpandedRow` `XhTableFooter` `XhTableHeader` `XhTableLoadMoreTrigger` `XhTableLoading` `XhTableRoot` `XhTableRow` `XhTableRowDragTrigger` `XhTableRowSelectTrigger` `XhTableSelectAllTrigger` `XhTableSortTrigger` `XhTableToolbar` |
| Vue 组合式函数 | `useTable` |
| 状态机 | `tableMachine` |
| 皮肤 | `@xihan-ui/styles/table.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `captioned` | `boolean` |  | 作者渲染了 caption 部件时置真，由适配器统计而不是判断标题文字是否有值。 为假时根不输出 aria-labelledby：指向未渲染的 id 是无效引用，作者写在根上的 aria-label / aria-labelledby 也会被它压住。 |
| `columns` | `TableColumnDef<TRow>[]` |  | 列定义，列号与列总数的唯一事实源。默认为空表。 |
| `rows` | `TableRowDef[]` |  | 行定义，行序与行号的唯一事实源。默认为空表。给了 data 时不再读它，行定义由 data 推出。 |
| `data` | `readonly TRow[]` |  | 数据驱动模式：给了它，表格自己按排序链、筛选值与页码算出当前页的记录，行定义随之推出（rows 不再读）。 列 id 即记录里的字段名（或列的 field）；不写结构时按标准结构铺出表头、表体与空态，格子的文字取 format 或字段值。 服务端排序、筛选与分页这类只交一页数据进来的表格开 remote。 |
| `remote` | `boolean` |  | 远程模式：data 就是服务端排好、筛好、切好的这一页，表格不再自己排序、筛选与切页，原样铺出； 排序钮、筛选菜单与分页照常可用，只改写排序链、筛选值、页码与每页条数并发出 onSortChange / onFilterValueChange / onPageChange / onPageSizeChange，取数归宿主。开了 pagination 时页数按 recordCount 算。只在数据驱动模式下生效，缺省 false。 |
| `recordCount` | `number` |  | 远程模式下服务端报的总条数（筛过之后的），分页按它算页数；缺省取 data 的条数。本地模式不读它。 |
| `rowKey` | `TableField<TRow> \| ((record: TableRecordOf<TRow>) => string)` |  | 数据驱动模式下记录的行 id：字段名或取值函数，缺省取 id 字段；记录里没有时退回它在 data 里的下标。 |
| `filterValue` | `TableFilterValue` |  | 筛选值（列 id → 勾选的值）。提供即受控：写入只发 onFilterValueChange。只在数据驱动模式下参与计算。 |
| `defaultFilterValue` | `TableFilterValue` |  |  |
| `pagination` | `boolean` |  | 数据驱动模式下分页：按 page 与 pageSize 切出当前页，表后铺一组分页按筛过的总条数算页数。 筛选值一变回到第 1 页；数据变短时页码夹到最后一页。远程模式下不切片，页数按 recordCount 算。 |
| `defaultPage` | `number` |  | 非受控初始页码，默认 1。 |
| `sort` | `TableSortDescriptor[]` |  | 排序链。提供即受控：cell 直读 prop，写入只发 onSortChange 不落内部值。 |
| `defaultSort` | `TableSortDescriptor[]` |  |  |
| `selection` | `TableSelection` |  | 选中集合。提供即受控，语义同上。 |
| `defaultSelection` | `TableSelection` |  |  |
| `expandedValue` | `string[]` |  | 展开集合。提供即受控，语义同上。 |
| `defaultExpandedValue` | `string[]` |  |  |
| `defaultExpandAll` | `boolean` |  | 非受控的初始展开：展开全部可展开的行——有子行的，与声明了 expandable 的（详情行）。 挂载时 rows 还是空的（数据晚到），等第一份非空的到了再展开，之后不再跟随。 同时给了 defaultExpandedValue 时以它为准；受控（给了 expandedValue）时无效。 |
| `selectionMode` | `TableSelectionMode` |  | 默认 none：未声明则没有选择机制，行也不报告 aria-selected。 |
| `virtualizer` | `CollectionVirtualizer` |  | 与 Virtualizer 的正式接线口（Virtualizer 的 `collectionVirtualizer`）：count 必须等于可见数据行的条数， 每个虚拟条目装一行数据行（展开的详情行跟在同一个条目里）。接上后上下键与 Home / End 按完整行序计算， 落点不在窗口里时先把它滚进来再交焦点；行号照旧按完整行序报；行拖动换位不可用（窗口外的行没有落点）。 |
| `cellSpan` | `(details: TableCellSpanDetails) => TableCellSpan \| null \| undefined` |  | 单元格合并（与 antd 的 spanMethod 同一种写法）：逐格询问，返回合并区的大小。 表格按它算出起点格的 aria-rowspan / aria-colspan：同一行里被横向合并的格子不渲染（hidden）， 下面被纵向跨过的行在那一列留一格占位保住列宽、对读屏隐藏。作者照常逐格渲染，由连接层决定谁显谁藏。 合并只在可见数据行之间，遇到展开的详情行截断。焦点仍是行级：上下键逐行走，合并格随它的起点行读出。 |
| `footerCellSpan` | `(details: TableFooterCellSpanDetails) => TableCellSpan \| null \| undefined` |  | 表尾单元格合并，与 cellSpan 同一种写法：逐格询问第几行表尾的哪一格，返回合并区的大小。 起点格报 aria-colspan / aria-rowspan，同一行里被横向合并的格子不渲染（hidden），下面的表尾行里被纵向跨过的 在那一列留一格占位、对读屏隐藏。纵向只在表尾行之间，不跨进表体。表尾格子须写明所在的第几行（getCellProps 的 footer）。 |
| `cascade` | `boolean` |  | 树形表（行声明了 parentId）在 multiple 下父子级联勾选，与 Tree 的 cascade 同一套算法： 勾父整枝传导、子全勾父勾、部分勾选的父行把手显示半选，禁用行的子树整棵冻结。 级联下不接 Shift 范围选。默认 false；平表与 single 下无效。 |
| `tree` | `boolean` |  | 声明这是一棵树，不必等某一行带上 parentId：根节点报 treegrid、行写 aria-level， Alt + 左右键改层级归表格，任何一行都能接受「放进去」（仍经 allowRowDrop 把关）， 叶子行不写 aria-expanded。缺省 false：按行有没有 parentId 推断。 |
| `checkedStrategy` | `CascadeStrategy` |  | 级联下对外选中值的收敛策略，默认 child（只收叶行）；parent = 最高整枝，all = 全部勾中的行。与 Tree 同义。 |
| `prefixColumns` | `TableColumnKind[]` |  | 需要的前缀列，按给定顺序插在最前面，默认不插入任何列。 它们由库插入并占用列号：不占用时右侧所有列的 aria-colindex 会整体错位， 这正是使用者手工向 columns 中添加假列的原因。作者按 `api.columns` 渲染即可， 每一项都声明 `kind`。 |
| `columnPreference` | `TableColumnPreference` |  | 列偏好。提供即受控：内部不自行修改，写入只发 onColumnPreferenceChange。 持久化归使用者：库只负责把它计算进生效列。 |
| `defaultColumnPreference` | `TableColumnPreference` |  |  |
| `page` | `number` |  | 当前页码与每页条数。手写结构时只用于计算序号，不参与切片：切片归调用方（或分页组件的 `api.slice`）， 都未提供时序号回退为可见序。数据驱动模式开了 pagination 时表格按它们切片，pageSize 缺省 10； 两个都是提供即受控，写入只发 onPageChange / onPageSizeChange。 |
| `pageSize` | `number` |  |  |
| `defaultPageSize` | `number` |  | 数据驱动模式开了 pagination 时的非受控初始每页条数，默认 10。 |
| `pageSizeOptions` | `number[]` |  | 数据驱动模式开了 pagination 时表后分页里可选的每页条数档位，与分页组件的同名属性同义； 给了才铺每页条数下拉，换档时页码按改档前的第一条换算，第一条仍留在页内。 |
| `loading` | `boolean` |  | 数据加载中：root 报告 aria-busy；表体为空时加载态节点显示，已有行时表体原样保留、照常可操作。 |
| `empty` | `boolean` |  | 显式声明表体为空；未提供时按 rows 是否为空推导。 |
| `stickyHeader` | `boolean` |  | 表头吸顶：只写 data-fixed（布尔），固定的实现归皮肤。列冻结使用 data-frozen，两者不同名。 |
| `striped` | `boolean` |  | 斑马纹：表体偶数行换一层浅底。 |
| `variant` | `ControlVariant` |  | 形态：outline 画外框与圆角（默认），ghost 去掉外框只留行间横线，subtle 淡底。默认 outline。 |
| `split` | `boolean` |  | 列与列之间加竖分隔线，写为 root 上的 data-split。 |
| `footerRows` | `number` |  | 表尾行数，缺省 0。行号空间的最后几行留给它们，aria-rowcount 也把它们计入； 每一行表尾经 getFooterRowProps 写明第几行（level）。 |
| `stickyFooter` | `boolean` |  | 表尾吸底：只写 data-fixed（布尔），钉在滚动容器下沿的实现归皮肤，与 stickyHeader 对称。 |
| `loop` | `boolean` |  | 上下键到达首尾是否回绕，默认 false。 |
| `navigation` | `TableNavigation` |  | 表体的键盘导航粒度，缺省 row（只落在行上）；cell 时格子也是焦点落点，见 TableNavigation。 |
| `dir` | `Direction` |  | 文字方向，默认 ltr；只对调左右方向键的展开 / 收起语义。 |
| `size` | `Size` |  | 密度：sm / md / lg。只影响单元格的纵向内边距与字号，列宽算法不受影响。 |
| `translations` | `Partial<TableTranslations>` |  |  |
| `rowReorderable` | `boolean` |  | 行可以拖动换位。整行都是拖动源；另有一个不占 Tab 位的拖动把手， 触屏路径只经它（见 getRowDragTriggerProps）。 |
| `onRowMove` | `(details: TableRowMoveDetails) => void` |  |  |
| `allowRowDrop` | `(move: TableRowMoveDetails) => boolean` |  | 本次移动是否允许。收到的是折算后的落点。 未提供时全部允许：落进自身后代与落在禁用行上两条由库自行拦截。 |
| `onColumnPreferenceChange` | `(details: TableColumnPreferenceChangeDetails) => void` |  |  |
| `onSortChange` | `(details: TableSortChangeDetails) => void` |  |  |
| `onFilterValueChange` | `(details: TableFilterValueChangeDetails) => void` |  |  |
| `onPageChange` | `(details: TablePageChangeDetails) => void` |  |  |
| `onPageSizeChange` | `(details: TablePageSizeChangeDetails) => void` |  |  |
| `onSelectionChange` | `(details: TableSelectionChangeDetails) => void` |  |  |
| `onExpandedValueChange` | `(details: TableExpandedValueChangeDetails) => void` |  |  |
| `onAction` | `(details: TableActionDetails) => void` |  | 行主操作：指针主键点在数据行上（column 是点中那一格的列 id），或焦点停在行上按 Enter（column 为 null）。 点在行内的交互控件与表格自己的把手上、行拖动松手的那一次点击、禁用行、详情行、表头与脚注都不触发； 选中、展开与 Space 的语义不变。 |

### TableColumnDef

`columns` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 是 | 全表唯一：既是 DOM 身份（data-value），也是排序链与列号索引的键。 数据驱动模式下没写 field 时它也是记录里的字段名：给了行类型时只能写它的字段，写错编译即报错。 |
| `field` | `TableField<TRow> \| null` |  | 数据驱动模式下这一列读记录里的哪个字段，缺省即列 id。列 id 想另起名字（同一个字段铺两列）时写在这里； 写 null 是不读字段的列（操作列、由几个字段拼出来的列），格子的文字靠 format 或 cell 插槽，排序与筛选靠 compare / filter。 |
| `label` | `string` |  | 展示名。只供调用方渲染，不作为可及名。 |
| `sortable` | `boolean` |  | 可排序：提供后才产出 aria-sort，排序把手也才响应按键与点击。 |
| `sticky` | `boolean \| 'start' \| 'end'` |  | 横向冻结（左右滚动时该列固定），写为条目上的 data-frozen。true 等于 'start'（固定在行首侧），'end' 固定在行尾侧。 与表头吸顶的 data-fixed 是两件事：那是布尔，这个带方向，同名会使 [data-fixed] 一条选择器命中两种语义。 同侧有多列吸附时，连接层按前面各列的宽度累加出偏移，写入 --xh-table-sticky-inset： 数字列宽直接累加，不是数字（没写、百分比、fr 这类）的列取挂载后实测的列头宽度，量到之前该侧从该列起暂时贴边。 |
| `width` | `string \| number` |  | 列宽。数字按 px 处理，字符串原样写入内联 inline-size。它是伸缩的基准：表格比各列之和宽时 与其余列一起分剩余空间，窄时一起收；要定宽就把 minWidth / maxWidth 写成与它同一个数。 |
| `minWidth` | `number` |  | 列宽下限（px）：布局里伸缩时不窄过它，拖动改宽也不窄过它。 未提供时布局下限是皮肤的 --xh-table-cell-min-w，拖动下限是 TABLE_COLUMN_MIN_WIDTH。 |
| `maxWidth` | `number` |  | 列宽上限（px）：布局里伸缩时不宽过它，拖动改宽也不宽过它。未提供时不封顶。 |
| `resizable` | `boolean` |  | 该列的宽度可以拖动修改。提供后才产出改宽把手。 |
| `children` | `TableColumnDef<TRow>[]` |  | 表头分组：给了 children 即为分组列，只在表头占一格、横跨它全部叶子列，不进列号空间， 也不承载数据、排序、改宽与冻结。叶子列才是生效列；嵌套几层表头就有几行， 较浅的叶子列（含前缀列）的列头纵向跨到最后一行。分组内的叶子列都要给出宽度， 分组那一格的宽度才能按叶子列之和算准。 |
| `reorderable` | `boolean` |  | 该列可以拖动换位。提供后才产出拖拽把手：每个把手都是一个 Tab 位， 未声明的表格不承担该代价。 不可拖动的列与冻结列一样是屏障：跨过它落下会把它挤走，而作者已声明该列不动。 |
| `align` | `'start' \| 'center' \| 'end'` |  | 列内容的对齐方向，写为列头与数据格上的 data-align。 不提供时由皮肤决定（默认 start）。 |
| `rowHeader` | `boolean \| ((row: TableRowDef, rowIndex: number) => boolean)` |  | 行表头列：表体与脚注里这一列的格子写 role="rowheader"，读屏报某一格时连着念出它所在行的表头 （交叉表的行维度、分组标签、合计行的标题格）。列头不受影响，仍是 columnheader；合并格的起点跟着所在的列走。 给函数时按行决定：表体里这一列的格子问一次，入参是行定义与它在可见数据行里的序号（0 起算，与 cellSpan 的 rowIndex 相同），返回 true 才报 rowheader。分组报表只让组头行与小计行的分组格报行表头，明细行照旧是 gridcell。 表尾格子没有行定义，函数不调用，按行表头处理。 |
| `compare` | `(a: TableRecordOf<TRow>, b: TableRecordOf<TRow>) => number` |  | 数据驱动模式（给了 data）下这一列的升序比较，两条记录比大小：负数排前、正数排后。降序由表格倒过来用。 不给时按这一列的字段值比：数字与日期按大小，其余按字符串（数字串按数值序），空值无论升降都排最后。 只在列声明了 sortable 时用到。 |
| `filterOptions` | `TableFilterOption[]` |  | 数据驱动模式下的筛选项：给了它，列头铺一颗筛选钮，点开是一组勾选项；勾了几项就只留下命中的行， 一项都不勾即不筛。勾选值存在 filterValue 里，按列 id 分开。 |
| `filterMode` | `TableFilterMode` |  | 数据驱动模式下这一列的筛选形态，缺省 multiple，见 TableFilterMode。 |
| `filter` | `(record: TableRecordOf<TRow>, values: readonly string[]) => boolean` |  | 数据驱动模式下一条记录是否命中这一列的筛选值（values 至少一项）。 不给时把这一列的字段值转成字符串，在 values 里即命中；字段是数组时有一项在里面就算。 自定义面板（filterMode 为 custom）的筛选值由作者编码，命中靠它来判。 |
| `truncate` | `boolean` |  | 这一列的格子单行省略：放不下的字收成省略号，格子写 data-truncate。指针移进格子时量一次， 真被裁掉了才把整段文字交给平台的原生提示（title），移出即撤；读屏照旧念全文。 |
| `format` | `(value: TValue, record: TableRecordOf<TRow>) => string` |  | 数据驱动模式下格子里显示的文字，value 是这一列的字段值（不读字段的列恒为 undefined）。 不给时把字段值转成字符串，空值显示为空。要放图标、徽标这类内容时改用 cell 插槽。 |

### TableRowDef

`rows` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 是 | 全表唯一：DOM 身份（data-value）、选中 / 展开集合的元素、连接层查询行的键。 |
| `disabled` | `boolean` |  | 行禁用：不可选中也不可展开，但仍可聚焦、仍是方向键的起点，也不计入全选基数。 |
| `expandable` | `boolean` |  | 可展开：提供后才报告 aria-expanded，左右方向键与展开把手也才识别该行。 只要有一行提供，root 就从 role=grid 改为 role=treegrid。 有子行的行不提供也可展开，展开的是它的子行。 |
| `parentId` | `string` |  | 父行 id。提供后该行即为该父行的子行，收起父行时它随之隐藏。 有子行的行不再产出详情行：一行不可能同时既展开出子行、又展开出一块详情。 指向不存在的父行时按根行处理，不丢弃该行。 |

### TableSortDescriptor

`sort` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 是 |  |
| `direction` | `TableSortDirection` | 是 |  |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `sort-change` | `TableSortChangeDetails` | 排序链变化；detail 为 `{ value: { id, direction }[] }` |
| `filter-value-change` | `TableFilterValueChangeDetails` | 筛选值变化（数据驱动模式）；detail 为 `{ value: Record&lt;列 id, string[]&gt; }` |
| `page-change` | `TablePageChangeDetails` | 页码变化（数据驱动模式开了分页）；detail 为 `{ value: number }` |
| `page-size-change` | `TablePageSizeChangeDetails` | 每页条数变化（数据驱动模式开了分页、给了 pageSizeOptions）；detail 为 `{ value: number }` |
| `column-preference-change` | `TableFooterCellSpanDetails` | 列偏好变化；detail 为 `{ value: TableColumnPreference }` |
| `selection-change` | `TableSelectionChangeDetails` | 选中集合变化；detail 为 `{ value: string[] \| 'all' }` |
| `expanded-value-change` | `TableExpandedValueChangeDetails` | 展开集合变化；detail 为 `{ value: string[] }` |
| `action` | `TableActionDetails` | 行主操作：点在数据行上或焦点在行上按 Enter；detail 为 `{ value, column }`，value 是行 id，column 是点中那一格的列 id、键盘触发时为 null |
| `row-move` | `TableRowMoveDetails` | 行换位；detail 为 `{ id, parent, index, ids }`，parent 为 null 即根层，index 是在该层的落位（已经过先移除后插入的修正），ids 是重排后的整份行序 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhTableRoot` | `default` | `TableRootSlotProps` |  |
| `XhTableRoot` | `toolbar` | `TableToolbarSlotProps` | 工具条槽：搜索、筛选、密度与列设置等作用于整张表的控件写在这里。 它渲染为 root 的兄弟排在表前：root 是 grid 系角色，子节点只能是 row 与 rowgroup。 |
| `XhTableRoot` | `cell` | `TableCellSlotData` | 标准结构里一格的内容：参数里有记录、字段值与本来要显示的文字，别的列交出 text 即可。 |
| `XhTableRoot` | `filter` | `TableFilterSlotData` | 标准结构里 filterMode 为 custom 的列头上筛选的那一格：触发钮与面板都由作者摆， 参数里有这一列、它的筛选值、写回方法与内建筛选钮会用的名字；几列共用时按 column.id 分开。 |
| `XhTableRoot` | `empty` | — | 标准结构里空态占位的内容。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhTableCell` | `value` | `string` | 是 | 列 id。 |
| `XhTableCell` | `colspan` | `number \| string` |  | 跨列数，从 value 所在列向后计算。 |
| `XhTableColumnHeader` | `value` | `string` | 是 |  |
| `XhTableColumnHeader` | `level` | `number \| string` |  | 多级表头里这一格所在的表头行；省略时取所在表头行写明的层号。 |
| `XhTableColumnVisibilityTrigger` | `value` | `string` |  | 列 id。写在列设置区中时必须提供；写在列标题中时可省略，跟随该列。 |
| `XhTableExpandedRow` | `value` | `string` | 是 | 所属数据行的 id。 |
| `XhTableRoot` | `virtual` | `boolean` |  | 标准结构的虚拟化开关：表体只铺滚到的那一屏行，滚的是表格根节点（吸顶表头、冻结列与行在同一个滚动面里）。 Virtualizer 那一块开了才加载；给了 children 时不用它，照旧自己套 Virtualizer。 |
| `XhTableRoot` | `estimateSize` | `number` |  | 开了 virtual 时数据行的预估高度（px），缺省 40；还没量到的行按已量到的平均高度估。 |
| `XhTableRoot` | `renderCell` | `(cell: TableCellSlotData<TRow>) => ReactNode` |  | 标准结构里一格的内容：参数里有记录、字段值与本来要显示的文字，别的列交出 text 即可。 |
| `XhTableRoot` | `renderFilter` | `(filter: TableFilterSlotData) => ReactNode` |  | 标准结构里 filterMode 为 custom 的列头上筛选的那一格：触发钮与面板都由作者摆， 参数里有这一列、它的筛选值、写回方法与内建筛选钮会用的名字；几列共用时按 column.id 分开。 |
| `XhTableRoot` | `renderEmpty` | `() => ReactNode` |  | 标准结构里空态占位的内容。 |
| `XhTableRoot` | `toolbar` | `SlotChildren<TableToolbarSlotProps>` |  | 工具条槽：搜索、筛选、密度与列设置等作用于整张表的控件写在这里。 它渲染为 root 的兄弟排在表前：root 是 grid 系角色，子节点只能是 row 与 rowgroup。 |
| `XhTableRoot` | `children` | `SlotChildren<TableRootSlotProps>` |  |  |
| `XhTableRow` | `value` | `string` |  | 行 id：数据行必须提供，表头行与脚注行省略。 |
| `XhTableRow` | `level` | `number \| string` |  | 多级表头写明这是第几行表头、多行表尾写明这是第几行表尾（1 起算），行里的列头与表尾格子据此定位；只有一行时省略。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `row` | 'open' \| 'closed'（条件成立时才出现） |
| `column-visibility-trigger` | 'unchecked' \| 'checked' |
| `select-all-trigger` | 'checked' \| 'unchecked' \| 'indeterminate' |
| `row-select-trigger` | 'open' \| 'closed'（条件成立时才出现） |
| `expand-trigger` | 'open' \| 'closed'（条件成立时才出现） |
| `expanded-row` | 'open' \| 'closed' |

以下名称仅用于内部状态机。

**状态**：`idle` · `resizing` · `columnDragging` · `rowDragging`

**事件**：`SORT.SET` · `SORT.TOGGLE` · `FILTER.SET` · `PAGE.SET` · `PAGE_SIZE.SET` · `CELL.HINT` · `COLUMN_PREF.SET` · `COLUMN_RESIZE.START` · `COLUMN_RESIZE.MOVE` · `COLUMN_RESIZE.END` · `COLUMN_RESIZE.CANCEL` · `COLUMN_RESIZE.STEP` · `COLUMN_DRAG.START` · `COLUMN_DRAG.MOVE` · `COLUMN_DRAG.END` · `COLUMN_DRAG.CANCEL` · `COLUMN.MOVE_BY` · `ROW_DRAG.START` · `ROW_DRAG.MOVE` · `ROW_DRAG.END` · `ROW_DRAG.CANCEL` · `ROW.MOVE_BY` · `ROW.REORDER_BLOCKED` · `COLUMN_PREF.PATCH` · `SELECTION.SET` · `ROW.SELECT` · `SELECTION.ALL_TOGGLE` · `EXPANDED.SET` · `ROW.EXPAND` · `ROW.COLLAPSE` · `ROW.EXPAND_TOGGLE` · `ROW_MOTION.TRACKED` · `ROW.FOCUS` · `CELL.FOCUS` · `TABLE.BLUR` · `PRESS.START` · `PRESS.END`

**判据**：`canPress`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `columns` | `readonly TableColumn[]` | 生效的列：前缀列在前、数据列在后，各自声明 kind。 列号、渲染顺序都以它为准；不需要前缀列时它与作者提供的一致。 |
| `draggableColumns` | `readonly string[]` | 可以拖动换位的列 id 段。声明了 `reorderable`、不是冻结列、且彼此相连。 冻结列与不可拖动的列是屏障，把可拖动范围切分为段；这里给出的是最长的一段。 用它决定是否渲染把手，与库内部判定能否落下的口径是同一份。 |
| `rowReorderDisabledReason` | `TableRowReorderReason \| null` | 行不可拖动的原因，可拖动时为 null。声明了 rowReorderable 才可能非空。 库不自行弹出提示：是否把原因显示给用户由使用者决定。 |
| `dropTarget` | `TableDropTarget \| null` | 当前的落点；松手即落在此处。没有合法落点时为 null，指示线随之消失。 |
| `announcement` | `string` | 读屏播报文本。渲染进 live-region，不进入视觉版面。 |
| `rows` | `readonly TableRowDef[]` | 作者提供的行定义。 |
| `visibleRows` | `readonly TableVisibleRow[]` | 展开展平后的可见行序列（详情行插在所属数据行之后）。 |
| `sort` | `TableSortDescriptor[]` |  |
| `dataDriven` | `boolean` | 给了 data，表格自己算排序、筛选与分页（远程模式下这三样归服务端）。 |
| `remote` | `boolean` | 数据驱动模式开了 remote：data 原样就是这一页，表格只改写状态、发事件。 |
| `records` | `readonly TableRecord[]` | 数据驱动模式下当前页的记录，排过序、筛过，与表体的数据行一一对应；远程模式下就是 data；手写结构时为空数组。 |
| `recordCount` | `number` | 数据驱动模式下筛过之后的总条数，分页按它算页数：本地模式是表格自己筛出来的，远程模式是 recordCount（缺省 data 的条数）； 手写结构时为可见数据行的条数。 |
| `recordOf` | `(rowId: string) => TableRecord \| undefined` | 一行的记录（整份 data 里的，不止当前页）；手写结构时恒为 undefined。 |
| `cellText` | `(rowId: string, columnId: string) => string` | 某一行某一列格子里显示的文字：列的 format，没有就取字段值转字符串；手写结构时为空串。 |
| `filterValue` | `TableFilterValue` |  |
| `setFilter` | `(columnId: string, values: string[]) => void` | 改写一列的筛选值，空数组即这一列不筛；随之回到第 1 页。 |
| `paginated` | `boolean` | 数据驱动模式开了 pagination：表格按页切片，表后铺分页。 |
| `page` | `number` | 当前页码：开了分页时已夹到有效范围；否则为 page 的原值，缺省 1。 |
| `pageSize` | `number` | 每页条数：开了分页时缺省 10；否则为 pageSize 的原值，没给时为 0。 |
| `pageCount` | `number` | 总页数：开了分页时按筛过的总条数算，至少 1；否则为 1。 |
| `pageSizeOptions` | `readonly number[] \| null` | 表后分页里的每页条数档位，作者给了 pageSizeOptions 才有；没给时为 null，分页不铺每页条数下拉。 |
| `setPage` | `(page: number) => void` |  |
| `setPageSize` | `(pageSize: number) => void` | 换每页条数：页码按改档前的第一条换算，第一条仍留在页内。 |
| `translations` | `TableTranslations` | 解析后的文案：排序钮、筛选钮的名字，空态与在途占位的字。 |
| `selection` | `TableSelection` |  |
| `selectionState` | `TableSelectionState` | 全选把手的三态，只按可选行（未禁用）计算。 |
| `selectionMode` | `TableSelectionMode` |  |
| `expandedValue` | `string[]` |  |
| `focusedRow` | `string \| null` | 焦点锚点；焦点不在表体中时为 null。 |
| `focusedColumn` | `string \| null` | navigation 为 cell 时锚点所在的列，焦点在行上或不在表体中时为 null。 |
| `navigation` | `TableNavigation` | 表体的键盘导航粒度。 |
| `loading` | `boolean` |  |
| `empty` | `boolean` | 表体为空（显式声明或 rows 为空）。 |
| `rowCount` | `number` | aria-rowcount：表头行 + 可见行 + 表尾行。 |
| `footerRowCount` | `number` | 表尾占几行，即 footerRows 取整后的值。 |
| `columnCount` | `number` | aria-colcount：列定义的条数。 |
| `headerRows` | `readonly (readonly TableHeaderCell[])[]` | 表头按层排好的格子，每层一行；没有分组时只有一行、每格是一列。 多级表头按它逐层渲染表头行与列头（带上 level），占位格也要渲。 |
| `headerRowCount` | `number` | 表头占几行，数据行的行号从它之后起算。 |
| `cellSpanOf` | `(rowId: string, columnId: string) => { rowSpan: number, colSpan: number, covered: boolean }` | 某一格此刻的合并情形：起点给出跨度，被合并掉的给 covered。没有 cellSpan 时恒是 1×1、不被合并。 作者据此省掉被合并格的内容，或在自绘时跳过它。 |
| `isSelected` | `(value: string) => boolean` |  |
| `isExpanded` | `(value: string) => boolean` |  |
| `sortDirection` | `(value: string) => TableSortDirection \| null` | 该列当前的排序方向；不参与排序时为 null。 |
| `sortPriority` | `(value: string) => number` | 该列在排序链里的优先级，1 起算；不参与排序时为 0。 |
| `setSort` | `(next: TableSortDescriptor[]) => void` |  |
| `toggleSort` | `(value: string, options?: { append?: boolean }) => void` |  |
| `setSelection` | `(next: TableSelection) => void` |  |
| `selectRow` | `(value: string, options?: { extend?: boolean }) => void` | 选中某一行。extend 为真时选中锚点到该行的范围（仅复选）。 |
| `toggleSelectAll` | `() => void` |  |
| `setExpandedValue` | `(next: string[]) => void` |  |
| `expandAll` | `() => void` | 展开全部可展开的行（有子行的与带详情的）；已展开的保持不动。 |
| `collapseAll` | `() => void` | 收起全部行。 |
| `expandRow` | `(value: string) => void` |  |
| `collapseRow` | `(value: string) => void` |  |
| `toggleExpandRow` | `(value: string) => void` |  |
| `getRootProps` | `() => T['element']` |  |
| `getCaptionProps` | `() => T['element']` |  |
| `getToolbarProps` | `() => T['element']` | 工具条：搜索、筛选、密度与列设置这些作用于整张表的控件放置在此。 它是 root 的兄弟不是子节点：root 是 grid 系角色，子节点只能是 row 与 rowgroup。 不提供 role：一条控件带是否需要 role=toolbar（连同该套方向键 roving）由作者决定， 需要时向其中放置一个 Toolbar 组件。 |
| `getColumnListProps` | `() => T['element']` | 列设置区：一列一行，行中放显隐把手、列名与作者自行编写的宽度 / 冻结 / 排序控件。 渲染内容按 `columnSettings`。 |
| `getColumnVisibilityTriggerProps` | `(props: TableColumnProps) => T['element']` | 一列的显隐把手（复选形态）。最后一列显示时它为 aria-disabled。 |
| `getHeaderProps` | `() => T['element']` |  |
| `getBodyProps` | `() => T['element']` |  |
| `getFooterProps` | `() => T['element']` |  |
| `getHeaderRowProps` | `(props?: TableHeaderRowProps) => T['element']` | 表头行：占行号空间最前面的几行；多级表头下写明第几行。 |
| `getFooterRowProps` | `(props?: TableFooterRowProps) => T['element']` | 表尾行：占行号空间最后的几行；多行表尾下写明第几行。 |
| `rowNumber` | `(rowId: string) => string` | 该行显示的序号。平表是分页全局序号，树形是大纲编号。 不显示序号列时仍可调用：它是纯计算，不依赖是否有该列。 |
| `columnPreference` | `TableColumnPreference` | 当前的列偏好。原样交出即可存储。 |
| `columnSettings` | `readonly TableColumnSetting[]` | 列设置区按它渲染：作者定义的列，按偏好排序，隐藏的也在其中。 每条自带显隐、冻结、宽度与排序，足以渲染一整行设置项而不必回头比对两份数组。 |
| `setColumnHidden` | `(columnId: string, hidden: boolean) => void` | 隐藏 / 显示一列。 |
| `setColumnSticky` | `(columnId: string, sticky: boolean \| 'start' \| 'end') => void` | 修改一列的冻结档。false 为不冻结，true 等于 'start'。 |
| `moveColumn` | `(columnId: string, toIndex: number) => void` | 把一列移到某个位次（只在作者定义的列之间计算，0 起算）。 |
| `setColumnWidth` | `(columnId: string, width: number \| string) => void` | 修改一列的宽度。 |
| `setColumnPreference` | `(next?: TableColumnPreference) => void` | 整份偏好替换；未提供时清空，回到作者定义的原样。 |
| `getRowProps` | `(props: TableRowProps) => T['element']` |  |
| `getColumnHeaderProps` | `(props: TableColumnProps) => T['element']` |  |
| `getColumnLabelProps` | `() => T['element']` | 列名。列头里唯一可收窄的一格：排序钮、列宽把手与列拖拽把手都是它的兄弟， 列名太长时由它出省略号，把手不会被挤出列头。只投部件属性，不带状态。 |
| `getCellProps` | `(props: TableCellProps) => T['element']` |  |
| `getSelectAllTriggerProps` | `() => T['element']` |  |
| `getRowSelectTriggerProps` | `(props: TableRowProps) => T['element']` |  |
| `getSortTriggerProps` | `(props: TableColumnProps) => T['element']` | 排序钮。独立的定尺图标钮，排在列名之后；列名留在 column-header 上， 钮的可及名取 translations.sort(列名)。只有 sortable 的列才渲染它。 |
| `getColumnResizeTriggerProps` | `(props: TableColumnProps) => T['element']` | 列宽把手。只有 resizable 的列才渲染它。 |
| `getColumnDragTriggerProps` | `(props: TableColumnProps) => T['element']` | 列拖拽把手。只有 reorderable 的列才渲染它。 |
| `getRowDragTriggerProps` | `(props: TableRowProps) => T['element']` | 行拖动把手。触屏路径唯一的入口，不占 Tab 位。 常驻即可：rowReorderable 关闭或该表不可拖动时它声明 data-disabled、也不再让出滚动， 渲染不会出错。按是否可拖动决定是否渲染，会使 DOM 结构随状态变化。 |
| `getExpandTriggerProps` | `(props: TableRowProps) => T['element']` |  |
| `getExpandedRowProps` | `(props: TableRowProps) => T['element']` |  |
| `getEmptyProps` | `() => T['element']` |  |
| `getLoadingProps` | `() => T['element']` |  |
| `getLoadMoreTriggerProps` | `() => T['element']` | 取下一页的入口：是否还有下一页、点击后的行为都由作者决定， 连接层只保证取数在途期间不可点击。 |
| `getLiveRegionProps` | `() => T['element']` | 拖动过程的读屏播报区。视觉隐藏，文本取自 `announcement`。 它必须在拖动开始之前就在 DOM 上：读屏不播报后插入的节点。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[网格（Grid）模式的数据网格一节](https://www.w3.org/WAI/ARIA/apg/patterns/grid/#dataGrid)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Enter` / `Space` | held on 可按部件, 未加载且部件自身未禁用 | 按住期间行、全选 / 行选 / 展开 / 列显隐把手、排序把手或取下一页按钮投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下，取数在途由机器撤下。选中、排序与展开语义照旧由这一次按键承担 |
| `Tab` / `Shift+Tab` | focus outside the table body | 表体只占一个 Tab 位：焦点进入锚点行，无锚点时先落 body 再由它转投；再按一次 Tab 整体离开表体 |
| `ArrowDown` | focus in table body | 焦点移到下一个可见数据行（禁用行跳过；详情行不是落点；loop 默认关，末行不回绕） |
| `ArrowUp` | focus in table body | 焦点移到上一个可见数据行（禁用行跳过；loop 默认关，首行不回绕） |
| `Home` | focus in table body | 焦点移到首个可见数据行 |
| `End` | focus in table body | 焦点移到末个可见数据行 |
| `Enter` | focus on row, 该行未禁用 | 触发行主操作（onAction，column 为 null），用来下钻或联动；焦点停在行内控件上时 Enter 归那个控件，选中仍归 Space |
| `Space` | focus on row, selectionMode 非 none 且该行未禁用 | 切换焦点行的选中（单选替换、复选增删）；选不动时不吞这个键，页面照常滚动 |
| `ArrowRight` | focus on 可展开且收起的行（dir=rtl 时改由 ArrowLeft 承担） | 就地展开当前行，焦点不动；不可展开、已展开或禁用的行上什么都不做且不吞键 |
| `ArrowLeft` | focus on 可展开且已展开的行（dir=rtl 时改由 ArrowRight 承担） | 就地收起当前行，焦点不动；其余情形什么都不做且不吞键 |
| `Enter` / `Space` | focus on sort-trigger, 该列 sortable | 排序方向按 升序 → 降序 → 不排序 循环；按住 Shift 是追加到排序链而不是替换整条链 |
| `Enter` / `Space` | focus on select-all-trigger, selectionMode=multiple | 当前可选行全选中就整段清空，否则整段选上；三态由 aria-checked 报出（半选为 mixed） |
| `Enter` / `Space` | focus on column-visibility-trigger | 藏起 / 放出这一列；设置区不是 roving 集合，一列一个 Tab 位，Tab 一路走下去即可逐列开关。只剩最后一列显示着时它转 aria-disabled，按了不动 |
| `Ctrl+A` / `Cmd+A` | focus in table body, selectionMode=multiple | 与全选把手同义：当前可选行全选中就整段清空，否则整段选上（禁用行不算进基数）。单选与不可选的表格不吞这个键，交还浏览器的整页全选；按住不放的连发只算一次 |
| `ArrowLeft` / `ArrowRight` | focus in column-resize-trigger，该列 resizable | 把这一列按 8px 收窄 / 加宽；往行尾侧推是加宽，rtl 下左右两键对调，语义恒是「加宽 / 收窄」 |
| `Shift+ArrowLeft` / `Shift+ArrowRight` | focus in column-resize-trigger，该列 resizable | 按 40px 收窄 / 加宽，方向规则同上 |
| `ArrowLeft` / `ArrowRight` | focus in column-drag-trigger，该列在可拖的那一段里 | 把这一列往前 / 往后挪一位，按一下就是一次完整提交；往行首侧挪是往前，rtl 下左右两键对调，语义恒是「往前 / 往后」；已在段首 / 段末就不动，也不回绕 |
| `Home` / `End` | focus in column-drag-trigger，该列在可拖的那一段里 | 把这一列挪到可拖那一段的段首 / 段末；rtl 下两键对调，语义恒是「段首 / 段末」；已经在那儿就不动 |
| `ArrowRight` | navigation=cell，focus on 已展开或不可展开的行（dir=rtl 时改由 ArrowLeft 承担） | 焦点进到这一行的首格；收起的可展开行上仍是展开 |
| `ArrowLeft` | navigation=cell，focus on 收起或不可展开、且有父行的行（dir=rtl 时改由 ArrowRight 承担） | 焦点回到父行；已展开的行上仍是收起，根层的行上什么都不做且不吞键 |
| `ArrowRight` / `ArrowLeft` | navigation=cell，focus on 表体格子 | 焦点在这一行的格子之间走一格；已在末格就停住，首格再往回走一格回到行；被合并掉的格子跳过。rtl 下两键对调，语义恒是「下一格 / 上一格」 |
| `ArrowDown` / `ArrowUp` | navigation=cell，focus on 表体格子 | 焦点移到下一个 / 上一个可见数据行的同一列（禁用行跳过，loop 默认关）；那一行的这一列被合并掉时落到行上 |
| `Home` / `End` | navigation=cell，focus on 表体格子 | 焦点移到本行的首格 / 末格 |
| `Ctrl+Home` / `Ctrl+End` | navigation=cell，focus in table body | 焦点在格子上时移到本列的首行 / 末行，在行上时移到首行 / 末行 |
| `Enter` / `F2` | navigation=cell，focus on 表体格子 | 放开这一格的控件、焦点交给其中第一个（格内编辑），编辑时方向键等按键都归控件；格内没有控件时 Enter 触发行主操作（onAction，column 是这一格的列 id），F2 无事可做 |
| `Tab` / `Shift+Tab` | navigation=cell，focus in 表体格子里的控件 | 只在这一格的控件之间走，到头回绕，不离开这一格；格里只有一个控件时停在它上面；控件自己用掉了 Tab 时不管 |
| `Escape` / `F2` | navigation=cell，focus in 表体格子里的控件 | 退出格内编辑，焦点回到这一格；控件自己用掉了 Escape（比如收起它的下拉）时不退出 |
| `Alt+ArrowUp` / `Alt+ArrowDown` | focus in table body，rowReorderable 且行拖拽没有被阻断的原因 | 把焦点行往前 / 往后挪一位，按一下就是一次完整提交，不进拖动态；纵轴与文字方向无关，rtl 下两键不对调；已在首行 / 末行就不动，也不回绕；焦点锚点跟着搬走的那一行，连按几下能一路挪到位。裸方向键仍是导航、Space 仍是选中、左右键仍是展开收起 |
| `Alt+ArrowLeft` / `Alt+ArrowRight` | focus in table body，声明了 tree 或 rows 里有行声明了 parentId，rowReorderable 且行拖拽没有被阻断的原因 | 把焦点行改一层缩进：往里是认上一个兄弟当爹，往外是变成父行的下一个兄弟；按一下就是一次完整提交，不进拖动态；横轴跟着文字方向翻，rtl 下两键对调，语义恒是「往里 / 往外」；没有上一个兄弟就缩不进去、已在根层就退不出来，两种情形都不动。没声明 tree、rows 里也一行都不带 parentId 时这两个键不归表格管，放行给页面 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-busy` | 'true'（条件成立时才出现） |
| `root` | `aria-colcount` | 数值（条件成立时才出现） |
| `root` | `aria-labelledby` | `caption` 部件的 id（条件成立时才出现） |
| `root` | `aria-multiselectable` | 'true' \| 'false' |
| `root` | `aria-rowcount` | 数值 |
| `root` | `role` | 'treegrid' \| 'grid' |
| `header` | `role` | 'rowgroup' |
| `body` | `role` | 'rowgroup' |
| `footer` | `role` | 'rowgroup' |
| `row` | `aria-controls` | `detail` 部件的 id（条件成立时才出现） |
| `row` | `aria-disabled` | 'true' \| 'false' |
| `row` | `aria-expanded` | 'true' \| 'false'（条件成立时才出现） |
| `row` | `aria-level` | 数值（条件成立时才出现） |
| `row` | `aria-posinset` | 数值（条件成立时才出现） |
| `row` | `aria-rowindex` | 数值（条件成立时才出现） |
| `row` | `aria-selected` | 'true' \| 'false'（条件成立时才出现） |
| `row` | `aria-setsize` | 数值（条件成立时才出现） |
| `row` | `role` | 'row' |
| `column-header` | `aria-colindex` | 数值 |
| `column-header` | `aria-colspan` | 数值（条件成立时才出现） |
| `column-header` | `aria-hidden` | 'true' |
| `column-header` | `aria-rowspan` | 数值（条件成立时才出现） |
| `column-header` | `aria-sort` | 'ascending' \| 'descending' \| 'none'（条件成立时才出现） |
| `column-header` | `role` | 'columnheader' |
| `cell` | `aria-colindex` | 数值（条件成立时才出现） |
| `cell` | `aria-colspan` | 数值（条件成立时才出现） |
| `cell` | `aria-hidden` | 'true' |
| `cell` | `aria-rowspan` | 数值（条件成立时才出现） |
| `cell` | `role` | 'rowheader' \| 'gridcell' |
| `toolbar` | `aria-label` | label.toolbar |
| `column-list` | `aria-label` | label.columnList |
| `column-list` | `role` | 'group' |
| `column-visibility-trigger` | `aria-checked` | 'false' \| 'true' |
| `column-visibility-trigger` | `aria-disabled` | 'false' \| 'true' |
| `column-visibility-trigger` | `aria-label` | label.columnVisibility(def?.label ?? column.value) |
| `column-visibility-trigger` | `role` | 'checkbox' |
| `select-all-trigger` | `aria-checked` | 'true' \| 'mixed' \| 'false' |
| `select-all-trigger` | `aria-disabled` | 'false' \| 'true' |
| `select-all-trigger` | `aria-label` | label.selectAll |
| `select-all-trigger` | `role` | 'checkbox' |
| `row-select-trigger` | `aria-hidden` | 'true' |
| `sort-trigger` | `aria-disabled` | 'false' \| 'true' |
| `sort-trigger` | `aria-label` | label.sort(def?.label ?? column.value) |
| `sort-trigger` | `role` | 'button' |
| `column-resize-trigger` | `aria-disabled` | 'false' \| 'true' |
| `column-resize-trigger` | `aria-label` | label.columnResize(def?.label ?? column.value) |
| `column-resize-trigger` | `aria-orientation` | 'vertical' |
| `column-resize-trigger` | `aria-valuemax` | 数值（条件成立时才出现） |
| `column-resize-trigger` | `aria-valuemin` | 数值（条件成立时才出现） |
| `column-resize-trigger` | `aria-valuenow` | 数值（条件成立时才出现） |
| `column-resize-trigger` | `role` | 'separator' |
| `column-drag-trigger` | `aria-disabled` | 'false' \| 'true' |
| `column-drag-trigger` | `aria-label` | label.columnDrag(def?.label ?? column.value) |
| `column-drag-trigger` | `aria-roledescription` | label.columnDragRoleDescription |
| `column-drag-trigger` | `role` | 'button' |
| `row-drag-trigger` | `aria-hidden` | 'true' |
| `expand-trigger` | `aria-hidden` | 'true' |
| `expanded-row` | `aria-level` | 数值（条件成立时才出现） |
| `expanded-row` | `aria-posinset` | 1（条件成立时才出现） |
| `expanded-row` | `aria-rowindex` | 数值（条件成立时才出现） |
| `expanded-row` | `aria-setsize` | 1（条件成立时才出现） |
| `expanded-row` | `role` | 'row' |
| `live-region` | `aria-atomic` | 'true' |
| `live-region` | `aria-live` | 'polite' |
| `live-region` | `role` | 'status' |
| `header-row` | `aria-rowindex` | 数值 |
| `footer-row` | `aria-rowindex` | 数值（条件成立时才出现） |
| `header-row` | `role` | 'row' |
| `footer-row` | `role` | 'row' |

- 表格的名字来自 `caption`；不放 caption 时在根上写 `aria-label` 或 `aria-labelledby`，写在 `<xh-table>` 宿主上的也会转到根上。
- 排序钮、改宽把手与列拖拽把手各占一个 Tab 位；排序方向由列头的 `aria-sort` 报出。行内的勾选框与展开箭头对读屏隐藏，选中与展开由行自身承担。
- 行换位后 `live-region` 播报新位次；树形表说放进了哪一层，父行名经 `translations.item` 取，根层取 `translations.rootLevel`。
- 级联的半选只画在行选把手上：`row` 没有 mixed 这一档，半选的父行报 `aria-selected=false`。

## 样式参考

### 皮肤

`@xihan-ui/styles/table.css` 按 `[data-scope="table"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-table` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-at-max-horizontal` | ''（条件成立时才出现） |
| `root` | `data-at-min-horizontal` | ''（条件成立时才出现） |
| `root` | `data-empty` | ''（条件成立时才出现） |
| `root` | `data-fixed` | ''（条件成立时才出现） |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-size` | props.size |
| `root` | `data-split` | ''（条件成立时才出现） |
| `root` | `data-striped` | ''（条件成立时才出现） |
| `root` | `data-variant` | props.variant |
| `header` | `data-fixed` | ''（条件成立时才出现） |
| `body` | `data-empty` | ''（条件成立时才出现） |
| `body` | `data-instant` | ''（条件成立时才出现） |
| `footer` | `data-fixed` | ''（条件成立时才出现） |
| `row` | `data-disabled` | ''（条件成立时才出现） |
| `row` | `data-draggable` | ''（条件成立时才出现） |
| `row` | `data-dragging` | ''（条件成立时才出现） |
| `row` | `data-drop` | 'before' \| 'after' \| 'inside' |
| `row` | `data-highlighted` | ''（条件成立时才出现） |
| `row` | `data-pressed` | ''（条件成立时才出现） |
| `row` | `data-section` | 'body' |
| `row` | `data-selected` | ''（条件成立时才出现） |
| `row` | `data-state` | 'open' \| 'closed'（条件成立时才出现） |
| `row` | `data-xh-collection-context` | 'page' |
| `row` | `data-xh-collection-item` | '' |
| `row` | `data-xh-collection-size` | props.size |
| `column-header` | `data-align` | 'start' \| 'end' \| 'center'（条件成立时才出现） |
| `column-header` | `data-covered` | ''（条件成立时才出现） |
| `column-header` | `data-dragging` | ''（条件成立时才出现） |
| `column-header` | `data-drop` | 'before' \| 'after' |
| `column-header` | `data-filtered` | ''（条件成立时才出现） |
| `column-header` | `data-frozen` | undefined |
| `column-header` | `data-frozen-edge` | ''（条件成立时才出现） |
| `column-header` | `data-group` | ''（条件成立时才出现） |
| `column-header` | `data-row-span` | ''（条件成立时才出现） |
| `column-header` | `data-sort` | 'asc' \| 'desc' |
| `column-header` | `data-sort-index` | 数值（条件成立时才出现） |
| `column-header` | `data-sortable` | ''（条件成立时才出现） |
| `cell` | `data-align` | 'start' \| 'end' \| 'center'（条件成立时才出现） |
| `cell` | `data-covered` | ''（条件成立时才出现） |
| `cell` | `data-disabled` | ''（条件成立时才出现）（条件成立时才出现） |
| `cell` | `data-dragging` | ''（条件成立时才出现） |
| `cell` | `data-drop` | 'before' \| 'after' |
| `cell` | `data-frozen` | undefined |
| `cell` | `data-frozen-edge` | ''（条件成立时才出现） |
| `cell` | `data-row-span` | ''（条件成立时才出现） |
| `cell` | `data-selected` | ''（条件成立时才出现）（条件成立时才出现） |
| `cell` | `data-truncate` | ''（条件成立时才出现） |
| `toolbar` | `data-size` | props.size |
| `column-list` | `data-size` | props.size |
| `column-visibility-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `column-visibility-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `column-visibility-trigger` | `data-state` | 'unchecked' \| 'checked' |
| `column-visibility-trigger` | `data-xh-action-control` | '' |
| `column-visibility-trigger` | `data-xh-action-display` | 'always' |
| `column-visibility-trigger` | `data-xh-action-profile` | 'icon' |
| `column-visibility-trigger` | `data-xh-action-size` | props.size |
| `column-visibility-trigger` | `data-xh-action-variant` | 'outline' |
| `column-visibility-trigger` | `data-xh-check-mark` | 'unchecked' \| 'checked' |
| `column-visibility-trigger` | `data-xh-check-mark-profile` | 'box' |
| `select-all-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `select-all-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `select-all-trigger` | `data-state` | 'checked' \| 'unchecked' \| 'indeterminate' |
| `select-all-trigger` | `data-xh-action-control` | '' |
| `select-all-trigger` | `data-xh-action-display` | 'always' |
| `select-all-trigger` | `data-xh-action-profile` | 'icon' |
| `select-all-trigger` | `data-xh-action-size` | props.size |
| `select-all-trigger` | `data-xh-action-variant` | 'outline' |
| `select-all-trigger` | `data-xh-check-mark` | 'checked' \| 'unchecked' \| 'indeterminate' |
| `select-all-trigger` | `data-xh-check-mark-profile` | 'box' |
| `row-select-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `row-select-trigger` | `data-highlighted` | ''（条件成立时才出现） |
| `row-select-trigger` | `data-indeterminate` | ''（条件成立时才出现） |
| `row-select-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `row-select-trigger` | `data-selected` | ''（条件成立时才出现） |
| `row-select-trigger` | `data-state` | 'open' \| 'closed'（条件成立时才出现） |
| `row-select-trigger` | `data-xh-action-control` | '' |
| `row-select-trigger` | `data-xh-action-display` | 'always' |
| `row-select-trigger` | `data-xh-action-profile` | 'icon' |
| `row-select-trigger` | `data-xh-action-size` | props.size |
| `row-select-trigger` | `data-xh-action-variant` | 'outline' |
| `row-select-trigger` | `data-xh-check-mark` | 'checked' \| 'indeterminate' \| 'unchecked' |
| `row-select-trigger` | `data-xh-check-mark-profile` | 'box' |
| `sort-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `sort-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `sort-trigger` | `data-sort` | 'asc' \| 'desc' |
| `sort-trigger` | `data-sort-index` | 数值（条件成立时才出现） |
| `sort-trigger` | `data-xh-action-control` | '' |
| `sort-trigger` | `data-xh-action-display` | 'always' |
| `sort-trigger` | `data-xh-action-profile` | 'icon' |
| `sort-trigger` | `data-xh-action-size` | props.size |
| `sort-trigger` | `data-xh-action-variant` | 'ghost' |
| `sort-trigger` | `data-xh-glyph` | '' |
| `column-resize-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `column-resize-trigger` | `data-resizing` | ''（条件成立时才出现） |
| `column-drag-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `column-drag-trigger` | `data-dragging` | ''（条件成立时才出现） |
| `row-drag-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `row-drag-trigger` | `data-dragging` | ''（条件成立时才出现） |
| `expand-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `expand-trigger` | `data-highlighted` | ''（条件成立时才出现） |
| `expand-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `expand-trigger` | `data-selected` | ''（条件成立时才出现） |
| `expand-trigger` | `data-state` | 'open' \| 'closed'（条件成立时才出现） |
| `expand-trigger` | `data-xh-action-control` | '' |
| `expand-trigger` | `data-xh-action-display` | 'always' |
| `expand-trigger` | `data-xh-action-profile` | 'icon' |
| `expand-trigger` | `data-xh-action-size` | props.size |
| `expand-trigger` | `data-xh-action-variant` | 'ghost' |
| `expand-trigger` | `data-xh-glyph` | '' |
| `expanded-row` | `data-dragging` | ''（条件成立时才出现） |
| `expanded-row` | `data-state` | 'open' \| 'closed' |
| `empty` | `data-xh-placeholder` | 'empty' |
| `loading` | `data-loading` | ''（条件成立时才出现） |
| `loading` | `data-xh-loading-ring` | '' |
| `loading` | `data-xh-placeholder` | 'loading' |
| `load-more-trigger` | `data-loading` | ''（条件成立时才出现） |
| `load-more-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `load-more-trigger` | `data-xh-action-control` | '' |
| `load-more-trigger` | `data-xh-action-display` | 'always' |
| `load-more-trigger` | `data-xh-action-profile` | 'row' |
| `load-more-trigger` | `data-xh-action-size` | props.size |
| `load-more-trigger` | `data-xh-action-variant` | 'ghost' |
| `live-region` | `data-xh-visually-hidden` | '' |
| `header-row` | `data-section` | 'header' |
| `footer-row` | `data-section` | 'footer' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-table-bg` | `root` | `background` | `default`<br>`variant=outline`<br>`variant=subtle` | `--xh-bg-subtle`<br>`--xh-bg-surface` | table 的 root 部件 background 覆盖槽。 |
| `--xh-table-border` | `root` | `border` | `variant=outline` | `--xh-border-default` | table 的 root 部件 border 覆盖槽。 |
| `--xh-table-caption-fg` | `caption` | `color` | `default` | `--xh-fg-muted` | table 的 caption 部件 color 覆盖槽。 |
| `--xh-table-caption-font-size` | `caption` | `font-size` | `default` | `--xh-text-label-size` | table 的 caption 部件 font-size 覆盖槽。 |
| `--xh-table-caption-font-weight` | `caption` | `font-weight` | `default` | `--xh-text-label-weight` | table 的 caption 部件 font-weight 覆盖槽。 |
| `--xh-table-caption-px` | `caption` | `padding-inline` | `default` | `--xh-space-3` | table 的 caption 部件 padding-inline 覆盖槽。 |
| `--xh-table-caption-py` | `caption` | `padding-block` | `default` | `--xh-space-2` | table 的 caption 部件 padding-block 覆盖槽。 |
| `--xh-table-cell-gap` | `cell`<br>`column-header` | `gap` | `default` | `--xh-control-gap-md` | table 的 cell、column-header 部件 gap 覆盖槽。 |
| `--xh-table-cell-min-w` | `cell`<br>`column-header` | `min-inline-size` | `default` | `3rem` | table 的 cell、column-header 部件 min-inline-size 覆盖槽。 |
| `--xh-table-cell-px` | `cell`<br>`column-header`<br>`root` | `padding-inline`<br>`padding-inline-end` | `default`<br>`not(:last-child)`<br>`split` | `--xh-_table-cell-px` | table 的 cell、column-header、root 部件 padding-inline、padding-inline-end 覆盖槽。 |
| `--xh-table-cell-py` | `cell`<br>`column-header` | `padding-block` | `default` | `--xh-_table-cell-py` | table 的 cell、column-header 部件 padding-block 覆盖槽。 |
| `--xh-table-column-fg` | `column-header` | `color` | `default` | `--xh-fg-default` | table 的 column-header 部件 color 覆盖槽。 |
| `--xh-table-column-font-weight` | `column-header` | `font-weight` | `default` | `--xh-font-weight-medium` | table 的 column-header 部件 font-weight 覆盖槽。 |
| `--xh-table-column-list-fg` | `column-list` | `color` | `default` | `--xh-fg-default` | table 的 column-list 部件 color 覆盖槽。 |
| `--xh-table-column-list-font-size` | `column-list` | `font-size` | `default` | `--xh-text-secondary-size` | table 的 column-list 部件 font-size 覆盖槽。 |
| `--xh-table-column-list-gap` | `column-list` | `gap` | `default` | `--xh-_table-column-list-gap` | table 的 column-list 部件 gap 覆盖槽。 |
| `--xh-table-detail-bg` | `expanded-row` | `background` | `default` | `--xh-bg-subtle` | table 的 expanded-row 部件 background 覆盖槽。 |
| `--xh-table-detail-px` | `cell`<br>`expanded-row` | `padding-inline` | `default` | `--xh-_table-cell-px` | table 的 cell、expanded-row 部件 padding-inline 覆盖槽。 |
| `--xh-table-detail-py` | `cell`<br>`expanded-row` | `padding-block` | `default` | `--xh-space-3` | table 的 cell、expanded-row 部件 padding-block 覆盖槽。 |
| `--xh-table-drag-fg` | `column-drag-trigger` | `color` | `default` | `--xh-fg-subtle` | table 的 column-drag-trigger 部件 color 覆盖槽。 |
| `--xh-table-drag-fg-disabled` | `column-drag-trigger` | `color` | `disabled` | `--xh-fg-disabled` | table 的 column-drag-trigger 部件 color 覆盖槽。 |
| `--xh-table-drag-fg-dragging` | `column-drag-trigger` | `color` | `disabled`<br>`dragging`<br>`hover`<br>`not([data-disabled])` | `--xh-fg-default` | table 的 column-drag-trigger 部件 color 覆盖槽。 |
| `--xh-table-drag-grip-h` | `column-drag-trigger` | `block-size` | `empty` | `--xh-space-2` | table 的 column-drag-trigger 部件 block-size 覆盖槽。 |
| `--xh-table-drag-grip-w` | `column-drag-trigger` | `inline-size` | `empty` | `--xh-space-1` | table 的 column-drag-trigger 部件 inline-size 覆盖槽。 |
| `--xh-table-drag-size` | `column-drag-trigger` | `block-size`<br>`inline-size` | `default` | `--xh-control-indicator-size` | table 的 column-drag-trigger 部件 block-size、inline-size 覆盖槽。 |
| `--xh-table-dragging-opacity` | `cell`<br>`column-header`<br>`expanded-row`<br>`row` | `opacity` | `dragging` | `--xh-state-dragging-opacity` | table 的 cell、column-header、expanded-row、row 部件 opacity 覆盖槽。 |
| `--xh-table-drop-fg` | `cell`<br>`column-header`<br>`row` | `background`<br>`box-shadow` | `drop`<br>`drop=after`<br>`drop=before`<br>`drop=inside`<br>`frozen`<br>`is([data-drop='before'], [data-drop='after'])`<br>`not([data-frozen])` | `--xh-bg-brand` | table 的 cell、column-header、row 部件 background、box-shadow 覆盖槽。 |
| `--xh-table-drop-inside-bg` | `body`<br>`root`<br>`row` | `background` | `disabled`<br>`drop=inside`<br>`not([data-disabled])` | `--xh-bg-subtle-hover-opaque` | table 的 body、root、row 部件 background 覆盖槽。 |
| `--xh-table-drop-line` | `cell`<br>`column-header`<br>`row` | `block-size`<br>`box-shadow`<br>`inline-size` | `drop`<br>`drop=after`<br>`drop=before`<br>`drop=inside`<br>`frozen`<br>`is([data-drop='before'], [data-drop='after'])`<br>`not([data-frozen])` | `--xh-stroke-thick` | table 的 cell、column-header、row 部件 block-size、box-shadow、inline-size 覆盖槽。 |
| `--xh-table-expand-fg` | `expand-trigger` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-fg-subtle` | table 的 expand-trigger 部件 color 覆盖槽。 |
| `--xh-table-fg` | `root` | `color` | `default` | `--xh-fg-default` | table 的 root 部件 color 覆盖槽。 |
| `--xh-table-filter-fg` | `column-header`<br>`trigger` | `color` | `default` | `--xh-fg-subtle` | table 的 column-header、trigger 部件 color 覆盖槽。 |
| `--xh-table-filter-fg-filtered` | `column-header`<br>`trigger` | `color` | `filtered` | `--xh-fg-brand` | table 的 column-header、trigger 部件 color 覆盖槽。 |
| `--xh-table-filter-size` | `column-header`<br>`trigger` | `--xh-icon-size` | `default` | `--xh-_table-trigger-size` | table 的 column-header、trigger 部件 --xh-icon-size 覆盖槽。 |
| `--xh-table-font-size` | `empty`<br>`loading`<br>`root`<br>`row` | `--xh-placeholder-font-size`<br>`font-size` | `default` | `--xh-_table-font-size` | table 的 empty、loading、root、row 部件 --xh-placeholder-font-size、font-size 覆盖槽。 |
| `--xh-table-footer-bg` | `cell`<br>`footer`<br>`row` | `background` | `default`<br>`fixed`<br>`frozen` | `--xh-bg-subtle`<br>`--xh-bg-subtle-opaque` | table 的 cell、footer、row 部件 background 覆盖槽。 |
| `--xh-table-footer-border` | `footer` | `border-block-start` | `default` | `--xh-border-subtle` | table 的 footer 部件 border-block-start 覆盖槽。 |
| `--xh-table-footer-font-weight` | `footer` | `font-weight` | `default` | `--xh-font-weight-medium` | table 的 footer 部件 font-weight 覆盖槽。 |
| `--xh-table-frozen-edge` | `cell`<br>`column-header` | `background` | `frozen-edge`<br>`is([data-part='column-header'], [data-part='cell'])` | `--xh-border-default` | table 的 cell、column-header 部件 background 覆盖槽。 |
| `--xh-table-header-bg` | `column-header`<br>`header` | `background` | `default`<br>`frozen` | `--xh-_table-header-bg` | table 的 column-header、header 部件 background 覆盖槽。 |
| `--xh-table-header-border` | `header` | `border-block-end` | `default` | `--xh-border-subtle` | table 的 header 部件 border-block-end 覆盖槽。 |
| `--xh-table-icon-size` | `root` | `--xh-icon-size` | `default`<br>`size=lg`<br>`size=sm` | `--xh-glyph-size-lg`<br>`--xh-glyph-size-md`<br>`--xh-glyph-size-sm` | table 的 root 部件 --xh-icon-size 覆盖槽。 |
| `--xh-table-load-more-trigger-bg-hover` | `load-more-trigger` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | table 的 load-more-trigger 部件 background-color 覆盖槽。 |
| `--xh-table-load-more-trigger-fg` | `load-more-trigger` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-fg-brand-strong` | table 的 load-more-trigger 部件 color 覆盖槽。 |
| `--xh-table-load-more-trigger-font-size` | `load-more-trigger` | `font-size` | `default` | `--xh-_table-font-size` | table 的 load-more-trigger 部件 font-size 覆盖槽。 |
| `--xh-table-load-more-trigger-gap` | `load-more-trigger` | `gap` | `default` | `--xh-space-2` | table 的 load-more-trigger 部件 gap 覆盖槽。 |
| `--xh-table-load-more-trigger-px` | `load-more-trigger` | `padding-inline` | `default` | `--xh-space-4` | table 的 load-more-trigger 部件 padding-inline 覆盖槽。 |
| `--xh-table-load-more-trigger-py` | `load-more-trigger` | `padding-block` | `xh-action-profile=row` | `--xh-space-3` | table 的 load-more-trigger 部件 padding-block 覆盖槽。 |
| `--xh-table-load-more-trigger-radius` | `load-more-trigger` | `border-radius` | `default` | `--xh-shape-control` | table 的 load-more-trigger 部件 border-radius 覆盖槽。 |
| `--xh-table-loading-duration` | `loading` | `animation` | `xh-loading-ring` | `--xh-motion-loop-spin` | table 的 loading 部件 animation 覆盖槽。 |
| `--xh-table-max-h` | `root` | `max-block-size` | `default` | `--xh-viewport-h-lg` | table 的 root 部件 max-block-size 覆盖槽。 |
| `--xh-table-pagination-gap` | `root` | `margin-block-start` | `default` | `--xh-space-3` | table 的 root 部件 margin-block-start 覆盖槽。 |
| `--xh-table-radius` | `root` | `border-radius` | `variant=outline`<br>`variant=subtle` | `--xh-shape-surface` | table 的 root 部件 border-radius 覆盖槽。 |
| `--xh-table-resize-fg` | `column-resize-trigger` | `background` | `default` | `--xh-border-default` | table 的 column-resize-trigger 部件 background 覆盖槽。 |
| `--xh-table-resize-fg-resizing` | `column-resize-trigger` | `background` | `hover`<br>`resizing` | `--xh-bg-brand` | table 的 column-resize-trigger 部件 background 覆盖槽。 |
| `--xh-table-resize-line` | `column-resize-trigger` | `inline-size` | `default` | `--xh-stroke-thin` | table 的 column-resize-trigger 部件 inline-size 覆盖槽。 |
| `--xh-table-resize-line-length` | `column-resize-trigger` | `block-size` | `default` | `60%` | table 的 column-resize-trigger 部件 block-size 覆盖槽。 |
| `--xh-table-resize-radius` | `column-resize-trigger` | `border-radius` | `default` | `--xh-shape-pill` | table 的 column-resize-trigger 部件 border-radius 覆盖槽。 |
| `--xh-table-resize-w` | `column-resize-trigger` | `inline-size` | `default` | `--xh-space-2` | table 的 column-resize-trigger 部件 inline-size 覆盖槽。 |
| `--xh-table-row-bg` | `row` | `background-color` | `default` | `--xh-bg-surface` | table 的 row 部件 background-color 覆盖槽。 |
| `--xh-table-row-bg-hover` | `row` | `background-color` | `disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:focus-visible, [data-highlighted])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])` | `--xh-bg-subtle-opaque` | table 的 row 部件 background-color 覆盖槽。 |
| `--xh-table-row-bg-pressed` | `row` | `background-color` | `disabled`<br>`error`<br>`is(:active, [data-pressed])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed` | `--xh-bg-subtle-hover-opaque` | table 的 row 部件 background-color 覆盖槽。 |
| `--xh-table-row-bg-selected` | `row` | `background-color` | `disabled`<br>`error`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`selected`<br>`xh-collection-context=page` | `--xh-bg-brand-subtle` | table 的 row 部件 background-color 覆盖槽。 |
| `--xh-table-row-bg-striped` | `body`<br>`root`<br>`row` | `background-color` | `striped`<br>`where(:nth-of-type(even)`<br>`where([data-scope='table'][data-part='root'][data-striped] [data-scope='table'][data-part='body'])` | `--xh-bg-subtle-opaque` | table 的 body、root、row 部件 background-color 覆盖槽。 |
| `--xh-table-row-border` | `body`<br>`cell`<br>`column-header`<br>`expanded-row`<br>`footer`<br>`header`<br>`item`<br>`root`<br>`row` | `border-block-start`<br>`border-inline-end` | `index=0`<br>`is([data-part='header'], [data-part='body'], [data-part='footer'])`<br>`is([data-part='row'], [data-part='expanded-row'])`<br>`not(:last-child)`<br>`not([data-index='0'])`<br>`not([hidden])`<br>`split` | `--xh-border-subtle` | table 的 body、cell、column-header、expanded-row、footer、header、item、root、row 部件 border-block-start、border-inline-end 覆盖槽。 |
| `--xh-table-row-cursor` | `row` | `cursor` | `default`<br>`disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:active, [data-pressed])`<br>`is(:focus-visible, [data-highlighted])`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`selected`<br>`xh-collection-context=page` | `default` | table 的 row 部件 cursor 覆盖槽。 |
| `--xh-table-row-drag-fg` | `row-drag-trigger` | `color` | `default` | `--xh-fg-subtle` | table 的 row-drag-trigger 部件 color 覆盖槽。 |
| `--xh-table-row-drag-fg-disabled` | `row-drag-trigger` | `color` | `disabled` | `--xh-fg-disabled` | table 的 row-drag-trigger 部件 color 覆盖槽。 |
| `--xh-table-row-drag-fg-dragging` | `row-drag-trigger` | `color` | `disabled`<br>`dragging`<br>`hover`<br>`not([data-disabled])` | `--xh-fg-default` | table 的 row-drag-trigger 部件 color 覆盖槽。 |
| `--xh-table-row-drag-grip-long` | `row-drag-trigger` | `inline-size` | `empty` | `--xh-space-2` | table 的 row-drag-trigger 部件 inline-size 覆盖槽。 |
| `--xh-table-row-drag-grip-short` | `row-drag-trigger` | `block-size` | `empty` | `--xh-space-1` | table 的 row-drag-trigger 部件 block-size 覆盖槽。 |
| `--xh-table-row-drag-size` | `row-drag-trigger` | `block-size`<br>`inline-size` | `default` | `--xh-control-indicator-size` | table 的 row-drag-trigger 部件 block-size、inline-size 覆盖槽。 |
| `--xh-table-row-fg-selected` | `row` | `color` | `disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:active, [data-pressed])`<br>`is(:focus-visible, [data-highlighted])`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`selected`<br>`xh-collection-context=page` | `--xh-fg-on-brand-subtle` | table 的 row 部件 color 覆盖槽。 |
| `--xh-table-sort-bg-hover` | `column-header`<br>`sort-trigger`<br>`trigger` | `background`<br>`background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover`<br>`--xh-bg-subtle-hover` | table 的 column-header、sort-trigger、trigger 部件 background、background-color 覆盖槽。 |
| `--xh-table-sort-bg-pressed` | `sort-trigger` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-bg-pressed` | table 的 sort-trigger 部件 background-color 覆盖槽。 |
| `--xh-table-sort-fg` | `sort-trigger` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-fg-subtle` | table 的 sort-trigger 部件 color 覆盖槽。 |
| `--xh-table-sort-fg-pressed` | `sort-trigger` | `color` | `disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`sort`<br>`sort-index` | `--xh-fg-default` | table 的 sort-trigger 部件 color 覆盖槽。 |
| `--xh-table-sort-size` | `sort-trigger` | `--xh-icon-size` | `default` | `--xh-_table-trigger-size` | table 的 sort-trigger 部件 --xh-icon-size 覆盖槽。 |
| `--xh-table-span-layer` | `cell`<br>`column-header` | `z-index` | `is([data-part='cell'], [data-part='column-header'])`<br>`row-span` | `1` | table 的 cell、column-header 部件 z-index 覆盖槽。 |
| `--xh-table-state-fg` | `empty`<br>`loading` | `--xh-placeholder-fg` | `default` | `--xh-fg-muted` | table 的 empty、loading 部件 --xh-placeholder-fg 覆盖槽。 |
| `--xh-table-state-gap` | `empty`<br>`loading` | `--xh-placeholder-gap` | `default` | `--xh-control-gap-md` | table 的 empty、loading 部件 --xh-placeholder-gap 覆盖槽。 |
| `--xh-table-state-min-h` | `empty`<br>`loading` | `min-block-size` | `default` | `0` | table 的 empty、loading 部件 min-block-size 覆盖槽。 |
| `--xh-table-state-px` | `empty`<br>`loading` | `--xh-placeholder-px` | `default` | `--xh-control-px-sm` | table 的 empty、loading 部件 --xh-placeholder-px 覆盖槽。 |
| `--xh-table-state-py` | `empty`<br>`loading` | `--xh-placeholder-py` | `default` | `--xh-space-3` | table 的 empty、loading 部件 --xh-placeholder-py 覆盖槽。 |
| `--xh-table-sticky-column-layer` | `cell`<br>`column-header`<br>`row` | `z-index` | `drop`<br>`drop=after`<br>`drop=before`<br>`drop=inside`<br>`focus-visible`<br>`frozen`<br>`is([data-drop='before'], [data-drop='after'])`<br>`not([data-drop])` | `1` | table 的 cell、column-header、row 部件 z-index 覆盖槽。 |
| `--xh-table-sticky-footer-layer` | `footer` | `z-index` | `fixed` | `--xh-layer-sticky` | table 的 footer 部件 z-index 覆盖槽。 |
| `--xh-table-sticky-header-layer` | `header` | `z-index` | `fixed` | `--xh-layer-sticky` | table 的 header 部件 z-index 覆盖槽。 |
| `--xh-table-sticky-inset` | `cell`<br>`column-header` | `inset-inline-end`<br>`inset-inline-start` | `frozen=end`<br>`frozen=start` | `0` | table 的 cell、column-header 部件 inset-inline-end、inset-inline-start 覆盖槽。 |
| `--xh-table-toolbar-fg` | `toolbar` | `color` | `default` | `--xh-fg-default` | table 的 toolbar 部件 color 覆盖槽。 |
| `--xh-table-toolbar-gap` | `toolbar` | `gap` | `default` | `--xh-_table-toolbar-gap` | table 的 toolbar 部件 gap 覆盖槽。 |
| `--xh-table-toolbar-py` | `toolbar` | `padding-block` | `default` | `--xh-space-2` | table 的 toolbar 部件 padding-block 覆盖槽。 |
| `--xh-table-trigger-bg-checked` | `column-visibility-trigger`<br>`expand-trigger`<br>`row-select-trigger`<br>`select-all-trigger`<br>`sort-trigger` | `--xh-ink-surface`<br>`background-color`<br>`border`<br>`border-color` | `disabled`<br>`focus-visible`<br>`hover`<br>`indeterminate`<br>`is(:active, [data-pressed])`<br>`is([data-selected], [data-indeterminate])`<br>`is([data-state='checked'], [data-state='indeterminate'])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`selected`<br>`state=checked`<br>`state=indeterminate`<br>`xh-ink-surface` | `--xh-bg-brand` | table 的 column-visibility-trigger、expand-trigger、row-select-trigger、select-all-trigger、sort-trigger 部件 --xh-ink-surface、background-color、border、border-color 覆盖槽。 |
| `--xh-table-trigger-bg-checked-pressed` | `column-visibility-trigger`<br>`expand-trigger`<br>`row-select-trigger`<br>`select-all-trigger`<br>`sort-trigger` | `background-color` | `disabled`<br>`indeterminate`<br>`is(:active, [data-pressed])`<br>`is([data-selected], [data-indeterminate])`<br>`is([data-state='checked'], [data-state='indeterminate'])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`selected`<br>`state=checked`<br>`state=indeterminate` | `--xh-bg-brand-active` | table 的 column-visibility-trigger、expand-trigger、row-select-trigger、select-all-trigger、sort-trigger 部件 background-color 覆盖槽。 |
| `--xh-table-trigger-bg-pressed` | `column-visibility-trigger`<br>`expand-trigger`<br>`row-select-trigger`<br>`select-all-trigger`<br>`sort-trigger` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-bg-subtle-hover` | table 的 column-visibility-trigger、expand-trigger、row-select-trigger、select-all-trigger、sort-trigger 部件 background-color 覆盖槽。 |
| `--xh-table-trigger-border` | `column-visibility-trigger`<br>`expand-trigger`<br>`row-select-trigger`<br>`select-all-trigger`<br>`sort-trigger` | `border`<br>`border-color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-border-strong` | table 的 column-visibility-trigger、expand-trigger、row-select-trigger、select-all-trigger、sort-trigger 部件 border、border-color 覆盖槽。 |
| `--xh-table-trigger-border-checked` | `column-visibility-trigger`<br>`expand-trigger`<br>`row-select-trigger`<br>`select-all-trigger`<br>`sort-trigger` | `border`<br>`border-color` | `disabled`<br>`focus-visible`<br>`hover`<br>`indeterminate`<br>`is(:active, [data-pressed])`<br>`is([data-selected], [data-indeterminate])`<br>`is([data-state='checked'], [data-state='indeterminate'])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`selected`<br>`state=checked`<br>`state=indeterminate` | `--xh-table-trigger-bg-checked` | table 的 column-visibility-trigger、expand-trigger、row-select-trigger、select-all-trigger、sort-trigger 部件 border、border-color 覆盖槽。 |
| `--xh-table-trigger-fg` | `column-visibility-trigger`<br>`row-select-trigger`<br>`select-all-trigger` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-fg-on-brand` | table 的 column-visibility-trigger、row-select-trigger、select-all-trigger 部件 color 覆盖槽。 |
| `--xh-table-trigger-radius` | `column-drag-trigger`<br>`column-header`<br>`column-visibility-trigger`<br>`expand-trigger`<br>`row-drag-trigger`<br>`row-select-trigger`<br>`select-all-trigger`<br>`sort-trigger`<br>`trigger` | `border-radius` | `default` | `--xh-shape-control`<br>`--xh-shape-inset` | table 的 column-drag-trigger、column-header、column-visibility-trigger、expand-trigger、row-drag-trigger、row-select-trigger、select-all-trigger、sort-trigger、trigger 部件 border-radius 覆盖槽。 |
| `--xh-table-trigger-size` | `column-header`<br>`column-visibility-trigger`<br>`expand-trigger`<br>`row-select-trigger`<br>`select-all-trigger`<br>`sort-trigger`<br>`trigger` | `--xh-icon-size`<br>`block-size`<br>`inline-size`<br>`min-block-size`<br>`min-inline-size` | `default`<br>`xh-action-profile=icon`<br>`xh-action-profile=row` | `--xh-control-indicator-size` | table 的 column-header、column-visibility-trigger、expand-trigger、row-select-trigger、select-all-trigger、sort-trigger、trigger 部件 --xh-icon-size、block-size、inline-size、min-block-size、min-inline-size 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 切换 · 指示与换位 · 披露 · 出现 · 列表 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-table-loading-duration`。

共享关键帧 `xh-fade-out` · `xh-item-in` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`-webkit-mask-size` · `background-color` · `clip-path` · `color` · `mask-size` · `opacity` · `rotate` · `scale` · `translate` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### 响应式

皮肤另按输入能力分档：`pointer: coarse`：同一份皮肤在触屏与带指针的设备上不一样，与视口宽度无关。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；另有按 `dir` 分支的规则。
