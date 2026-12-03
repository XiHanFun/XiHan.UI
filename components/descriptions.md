来源：https://ui.docs.xihanfun.com/components/descriptions

# Descriptions 描述列表

成对的标签与值，按列排开。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/descriptions" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/descriptions.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/descriptions" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/descriptions" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/descriptions.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

标签与取值的配对依靠 dl / dt / dd 表达，组件只提供身份与排版；不传 columns 即每行一组

```vue
<script setup lang="ts">
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/vue";

const order = [
  { label: "订单号", value: "XH-20260810-0042" },
  { label: "下单时间", value: "2026-08-10 09:31" },
  { label: "支付方式", value: "余额支付" },
];
</script>

<template>
  <XhDescriptionsRoot style="max-inline-size: 420px">
    <XhDescriptionsItem v-for="row in order" :key="row.label">
      <XhDescriptionsLabel>{{ row.label }}</XhDescriptionsLabel>
      <XhDescriptionsValue>{{ row.value }}</XhDescriptionsValue>
    </XhDescriptionsItem>
  </XhDescriptionsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/react";

const order = [
  { label: "订单号", value: "XH-20260810-0042" },
  { label: "下单时间", value: "2026-08-10 09:31" },
  { label: "支付方式", value: "余额支付" },
];

export default function Demo(): ReactNode {
  return (
    <XhDescriptionsRoot style={{ maxInlineSize: "420px" }}>
      {order.map(row => (
        <XhDescriptionsItem key={row.label}>
          <XhDescriptionsLabel>{row.label}</XhDescriptionsLabel>
          <XhDescriptionsValue>{row.value}</XhDescriptionsValue>
        </XhDescriptionsItem>
      ))}
    </XhDescriptionsRoot>
  );
}
```

```html
<xh-descriptions>
  <dl data-xh-part="root" style="max-inline-size: 420px">
    <div data-xh-part="item">
      <dt data-xh-part="label">订单号</dt>
      <dd data-xh-part="value">XH-20260810-0042</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">下单时间</dt>
      <dd data-xh-part="value">2026-08-10 09:31</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">支付方式</dt>
      <dd data-xh-part="value">余额支付</dd>
    </div>
  </dl>
</xh-descriptions>
```

## 组件结构

加粗的是必需部件。

`data-scope="descriptions"`：**`root`** · `header` · `title` · `extra` · `item` · `label` · `value`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

给了 `collection` 才铺：`dl` 里每组一格，格子里 `dt` 标签在前、`dd` 取值在后。描述列表只读、没有选中一说，条目的 `value` 只是身份。取值可由 Vue 的 `value` 插槽、React 的 `renderValue` 或 Web Components 宿主直接子节点 `slot="value:<身份>"` 接管。头部排在 `dl` 之外、不由结构铺，写法见组合。

标准结构不铺的部件：`header` · `title` · `extra`。

## 示例

### 列数

columns 决定每行排几组，一到六列；排版使用 CSS Grid，不使用表格

```vue
<script setup lang="ts">
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/vue";

const rows = [
  { label: "姓名", value: "张三" },
  { label: "工号", value: "A-1024" },
  { label: "部门", value: "技术部" },
  { label: "岗位", value: "前端工程师" },
  { label: "入职", value: "2024-03-01" },
  { label: "座机", value: "8021" },
];
</script>

<template>
  <XhDescriptionsRoot :columns="3">
    <XhDescriptionsItem v-for="row in rows" :key="row.label">
      <XhDescriptionsLabel>{{ row.label }}</XhDescriptionsLabel>
      <XhDescriptionsValue>{{ row.value }}</XhDescriptionsValue>
    </XhDescriptionsItem>
  </XhDescriptionsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/react";

const rows = [
  { label: "姓名", value: "张三" },
  { label: "工号", value: "A-1024" },
  { label: "部门", value: "技术部" },
  { label: "岗位", value: "前端工程师" },
  { label: "入职", value: "2024-03-01" },
  { label: "座机", value: "8021" },
];

export default function Demo(): ReactNode {
  return (
    <XhDescriptionsRoot columns={3}>
      {rows.map(row => (
        <XhDescriptionsItem key={row.label}>
          <XhDescriptionsLabel>{row.label}</XhDescriptionsLabel>
          <XhDescriptionsValue>{row.value}</XhDescriptionsValue>
        </XhDescriptionsItem>
      ))}
    </XhDescriptionsRoot>
  );
}
```

```html
<xh-descriptions columns="3">
  <dl data-xh-part="root">
    <div data-xh-part="item">
      <dt data-xh-part="label">姓名</dt>
      <dd data-xh-part="value">张三</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">工号</dt>
      <dd data-xh-part="value">A-1024</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">部门</dt>
      <dd data-xh-part="value">技术部</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">岗位</dt>
      <dd data-xh-part="value">前端工程师</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">入职</dt>
      <dd data-xh-part="value">2024-03-01</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">座机</dt>
      <dd data-xh-part="value">8021</dd>
    </div>
  </dl>
</xh-descriptions>
```

### 标签位置

placement 决定标签在上还是在左，不传即在上

```vue
<script setup lang="ts">
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/vue";

const rows = [
  { label: "订单号", value: "XH-20260810-0042" },
  { label: "下单时间", value: "2026-08-10 09:31" },
];

// 上面那一档不写 placement，用 undefined 表达
const placements = [
  { placement: undefined, caption: "标签在上（默认）" },
  { placement: "left", caption: "标签在左" },
] as const;
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 24px">
    <div v-for="p in placements" :key="p.caption" style="inline-size: 260px">
      <p>{{ p.caption }}</p>
      <XhDescriptionsRoot :placement="p.placement">
        <XhDescriptionsItem v-for="row in rows" :key="row.label">
          <XhDescriptionsLabel>{{ row.label }}</XhDescriptionsLabel>
          <XhDescriptionsValue>{{ row.value }}</XhDescriptionsValue>
        </XhDescriptionsItem>
      </XhDescriptionsRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/react";

const rows = [
  { label: "订单号", value: "XH-20260810-0042" },
  { label: "下单时间", value: "2026-08-10 09:31" },
];

// 上面那一档不写 placement，用 undefined 表达
const placements = [
  { placement: undefined, caption: "标签在上（默认）" },
  { placement: "left", caption: "标签在左" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "24px" }}>
      {placements.map(p => (
        <div key={p.caption} style={{ inlineSize: "260px" }}>
          <p>{p.caption}</p>
          <XhDescriptionsRoot placement={p.placement}>
            {rows.map(row => (
              <XhDescriptionsItem key={row.label}>
                <XhDescriptionsLabel>{row.label}</XhDescriptionsLabel>
                <XhDescriptionsValue>{row.value}</XhDescriptionsValue>
              </XhDescriptionsItem>
            ))}
          </XhDescriptionsRoot>
        </div>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 24px">
  <div style="inline-size: 260px">
    <p>标签在上（默认）</p>
    <xh-descriptions>
      <dl data-xh-part="root">
        <div data-xh-part="item">
          <dt data-xh-part="label">订单号</dt>
          <dd data-xh-part="value">XH-20260810-0042</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">下单时间</dt>
          <dd data-xh-part="value">2026-08-10 09:31</dd>
        </div>
      </dl>
    </xh-descriptions>
  </div>

  <div style="inline-size: 260px">
    <p>标签在左</p>
    <xh-descriptions placement="left">
      <dl data-xh-part="root">
        <div data-xh-part="item">
          <dt data-xh-part="label">订单号</dt>
          <dd data-xh-part="value">XH-20260810-0042</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">下单时间</dt>
          <dd data-xh-part="value">2026-08-10 09:31</dd>
        </div>
      </dl>
    </xh-descriptions>
  </div>
</div>
```

### 形态与尺寸

ghost 不画壳，subtle 铺一层淡底，outline 绘制一圈描边并在格与格之间补上网格线；size 改变每格的内边距、组与组的间距与整体字号，不传即默认档

```vue
<script setup lang="ts">
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/vue";

const orderRows = [
  { label: "商品", value: "机械键盘" },
  { label: "单价", value: "￥499.00" },
  { label: "数量", value: "2" },
  { label: "小计", value: "￥998.00" },
];

const variants = [
  { variant: "ghost", label: "无壳" },
  { variant: "subtle", label: "淡底" },
  { variant: "outline", label: "描边" },
] as const;

const shippingRows = [
  { label: "状态", value: "已发货" },
  { label: "承运商", value: "顺丰速运" },
];

// 中间一档不写 size，用 undefined 表达
const sizes = [
  { size: "sm", label: "小" },
  { size: undefined, label: "默认" },
  { size: "lg", label: "大" },
] as const;
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: var(--xh-space-8)">
    <div style="display: flex; flex-direction: column; gap: var(--xh-space-4)">
      <XhDescriptionsRoot
        v-for="v in variants"
        :key="v.variant"
        :variant="v.variant"
        :columns="2"
        placement="left"
      >
        <XhDescriptionsItem v-for="row in orderRows" :key="row.label">
          <XhDescriptionsLabel>{{ v.label }} · {{ row.label }}</XhDescriptionsLabel>
          <XhDescriptionsValue>{{ row.value }}</XhDescriptionsValue>
        </XhDescriptionsItem>
      </XhDescriptionsRoot>
    </div>

    <div style="display: flex; flex-direction: column; gap: var(--xh-space-4)">
      <XhDescriptionsRoot
        v-for="s in sizes"
        :key="s.label"
        :size="s.size"
        variant="outline"
        :columns="2"
        placement="left"
      >
        <XhDescriptionsItem v-for="row in shippingRows" :key="row.label">
          <XhDescriptionsLabel>{{ s.label }} · {{ row.label }}</XhDescriptionsLabel>
          <XhDescriptionsValue>{{ row.value }}</XhDescriptionsValue>
        </XhDescriptionsItem>
      </XhDescriptionsRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/react";

const orderRows = [
  { label: "商品", value: "机械键盘" },
  { label: "单价", value: "￥499.00" },
  { label: "数量", value: "2" },
  { label: "小计", value: "￥998.00" },
];

const variants = [
  { variant: "ghost", label: "无壳" },
  { variant: "subtle", label: "淡底" },
  { variant: "outline", label: "描边" },
] as const;

const shippingRows = [
  { label: "状态", value: "已发货" },
  { label: "承运商", value: "顺丰速运" },
];

// 中间一档不写 size，用 undefined 表达
const sizes = [
  { size: "sm", label: "小" },
  { size: undefined, label: "默认" },
  { size: "lg", label: "大" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-8)" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-4)" }}>
        {variants.map(v => (
          <XhDescriptionsRoot key={v.variant} variant={v.variant} columns={2} placement="left">
            {orderRows.map(row => (
              <XhDescriptionsItem key={row.label}>
                <XhDescriptionsLabel>{`${v.label} · ${row.label}`}</XhDescriptionsLabel>
                <XhDescriptionsValue>{row.value}</XhDescriptionsValue>
              </XhDescriptionsItem>
            ))}
          </XhDescriptionsRoot>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-4)" }}>
        {sizes.map(s => (
          <XhDescriptionsRoot
            key={s.label}
            size={s.size}
            variant="outline"
            columns={2}
            placement="left"
          >
            {shippingRows.map(row => (
              <XhDescriptionsItem key={row.label}>
                <XhDescriptionsLabel>{`${s.label} · ${row.label}`}</XhDescriptionsLabel>
                <XhDescriptionsValue>{row.value}</XhDescriptionsValue>
              </XhDescriptionsItem>
            ))}
          </XhDescriptionsRoot>
        ))}
      </div>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: var(--xh-space-8)">
  <div style="display: flex; flex-direction: column; gap: var(--xh-space-4)">
    <xh-descriptions variant="ghost" columns="2" placement="left">
      <dl data-xh-part="root">
        <div data-xh-part="item">
          <dt data-xh-part="label">无壳 · 商品</dt>
          <dd data-xh-part="value">机械键盘</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">无壳 · 单价</dt>
          <dd data-xh-part="value">￥499.00</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">无壳 · 数量</dt>
          <dd data-xh-part="value">2</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">无壳 · 小计</dt>
          <dd data-xh-part="value">￥998.00</dd>
        </div>
      </dl>
    </xh-descriptions>

    <xh-descriptions variant="subtle" columns="2" placement="left">
      <dl data-xh-part="root">
        <div data-xh-part="item">
          <dt data-xh-part="label">淡底 · 商品</dt>
          <dd data-xh-part="value">机械键盘</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">淡底 · 单价</dt>
          <dd data-xh-part="value">￥499.00</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">淡底 · 数量</dt>
          <dd data-xh-part="value">2</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">淡底 · 小计</dt>
          <dd data-xh-part="value">￥998.00</dd>
        </div>
      </dl>
    </xh-descriptions>

    <xh-descriptions variant="outline" columns="2" placement="left">
      <dl data-xh-part="root">
        <div data-xh-part="item">
          <dt data-xh-part="label">描边 · 商品</dt>
          <dd data-xh-part="value">机械键盘</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">描边 · 单价</dt>
          <dd data-xh-part="value">￥499.00</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">描边 · 数量</dt>
          <dd data-xh-part="value">2</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">描边 · 小计</dt>
          <dd data-xh-part="value">￥998.00</dd>
        </div>
      </dl>
    </xh-descriptions>
  </div>

  <div style="display: flex; flex-direction: column; gap: var(--xh-space-4)">
    <xh-descriptions size="sm" variant="outline" columns="2" placement="left">
      <dl data-xh-part="root">
        <div data-xh-part="item">
          <dt data-xh-part="label">小 · 状态</dt>
          <dd data-xh-part="value">已发货</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">小 · 承运商</dt>
          <dd data-xh-part="value">顺丰速运</dd>
        </div>
      </dl>
    </xh-descriptions>

    <!-- 中间这一档不写 size -->
    <xh-descriptions variant="outline" columns="2" placement="left">
      <dl data-xh-part="root">
        <div data-xh-part="item">
          <dt data-xh-part="label">默认 · 状态</dt>
          <dd data-xh-part="value">已发货</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">默认 · 承运商</dt>
          <dd data-xh-part="value">顺丰速运</dd>
        </div>
      </dl>
    </xh-descriptions>

    <xh-descriptions size="lg" variant="outline" columns="2" placement="left">
      <dl data-xh-part="root">
        <div data-xh-part="item">
          <dt data-xh-part="label">大 · 状态</dt>
          <dd data-xh-part="value">已发货</dd>
        </div>
        <div data-xh-part="item">
          <dt data-xh-part="label">大 · 承运商</dt>
          <dd data-xh-part="value">顺丰速运</dd>
        </div>
      </dl>
    </xh-descriptions>
  </div>
</div>
```

### 跨列

一格写 span 横跨几列，上限是当前列数；长文本字段因此不必另开一份描述列表

```vue
<script setup lang="ts">
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/vue";
</script>

<template>
  <XhDescriptionsRoot :columns="3" variant="outline" style="max-inline-size: 720px">
    <XhDescriptionsItem>
      <XhDescriptionsLabel>订单号</XhDescriptionsLabel>
      <XhDescriptionsValue>XH-20260810-0042</XhDescriptionsValue>
    </XhDescriptionsItem>
    <XhDescriptionsItem>
      <XhDescriptionsLabel>下单时间</XhDescriptionsLabel>
      <XhDescriptionsValue>2026-08-10 09:31</XhDescriptionsValue>
    </XhDescriptionsItem>
    <XhDescriptionsItem>
      <XhDescriptionsLabel>支付方式</XhDescriptionsLabel>
      <XhDescriptionsValue>余额支付</XhDescriptionsValue>
    </XhDescriptionsItem>

    <XhDescriptionsItem :span="2">
      <XhDescriptionsLabel>收货地址</XhDescriptionsLabel>
      <XhDescriptionsValue>浙江省杭州市余杭区文一西路 969 号</XhDescriptionsValue>
    </XhDescriptionsItem>
    <XhDescriptionsItem>
      <XhDescriptionsLabel>联系电话</XhDescriptionsLabel>
      <XhDescriptionsValue>138 0000 0000</XhDescriptionsValue>
    </XhDescriptionsItem>

    <!-- 超过 columns 时按 columns 算，不会跨出网格另起一行 -->
    <XhDescriptionsItem :span="9">
      <XhDescriptionsLabel>备注</XhDescriptionsLabel>
      <XhDescriptionsValue>工作日 09:00–18:00 送达，到前电联。</XhDescriptionsValue>
    </XhDescriptionsItem>
  </XhDescriptionsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhDescriptionsRoot columns={3} variant="outline" style={{ maxInlineSize: "720px" }}>
      <XhDescriptionsItem>
        <XhDescriptionsLabel>订单号</XhDescriptionsLabel>
        <XhDescriptionsValue>XH-20260810-0042</XhDescriptionsValue>
      </XhDescriptionsItem>
      <XhDescriptionsItem>
        <XhDescriptionsLabel>下单时间</XhDescriptionsLabel>
        <XhDescriptionsValue>2026-08-10 09:31</XhDescriptionsValue>
      </XhDescriptionsItem>
      <XhDescriptionsItem>
        <XhDescriptionsLabel>支付方式</XhDescriptionsLabel>
        <XhDescriptionsValue>余额支付</XhDescriptionsValue>
      </XhDescriptionsItem>

      <XhDescriptionsItem span={2}>
        <XhDescriptionsLabel>收货地址</XhDescriptionsLabel>
        <XhDescriptionsValue>浙江省杭州市余杭区文一西路 969 号</XhDescriptionsValue>
      </XhDescriptionsItem>
      <XhDescriptionsItem>
        <XhDescriptionsLabel>联系电话</XhDescriptionsLabel>
        <XhDescriptionsValue>138 0000 0000</XhDescriptionsValue>
      </XhDescriptionsItem>

      {/* 超过 columns 时按 columns 算，不会跨出网格另起一行 */}
      <XhDescriptionsItem span={9}>
        <XhDescriptionsLabel>备注</XhDescriptionsLabel>
        <XhDescriptionsValue>工作日 09:00–18:00 送达，到前电联。</XhDescriptionsValue>
      </XhDescriptionsItem>
    </XhDescriptionsRoot>
  );
}
```

```html
<xh-descriptions columns="3" variant="outline">
  <dl data-xh-part="root" style="max-inline-size: 720px">
    <div data-xh-part="item">
      <dt data-xh-part="label">订单号</dt>
      <dd data-xh-part="value">XH-20260810-0042</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">下单时间</dt>
      <dd data-xh-part="value">2026-08-10 09:31</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">支付方式</dt>
      <dd data-xh-part="value">余额支付</dd>
    </div>

    <div data-xh-part="item" span="2">
      <dt data-xh-part="label">收货地址</dt>
      <dd data-xh-part="value">浙江省杭州市余杭区文一西路 969 号</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">联系电话</dt>
      <dd data-xh-part="value">138 0000 0000</dd>
    </div>

    <!-- 超过 columns 时按 columns 算，不会跨出网格另起一行 -->
    <div data-xh-part="item" span="9">
      <dt data-xh-part="label">备注</dt>
      <dd data-xh-part="value">工作日 09:00–18:00 送达，到前电联。</dd>
    </div>
  </dl>
</xh-descriptions>
```

### 标签对齐

标签在左时同一列的标签收到这一列最长的那个，竖线上下对齐；跨列的格与没摆满的最后一行照常画线

```vue
<script setup lang="ts">
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/vue";

const rows = [
  { label: "申请人", value: "张三" },
  { label: "状态", value: "待审批" },
  { label: "申请对象", value: "财务部 · 报销审批", span: 2 },
  { label: "申请原因", value: "季度结算期间临时代审，结算完成后收回", span: 2 },
  { label: "期望有效期", value: "2026-10-14 至 2026-11-14", span: 2 },
  { label: "申请时间", value: "2026-10-14 09:30" },
];
</script>

<template>
  <XhDescriptionsRoot :columns="2" variant="outline" placement="left" style="max-inline-size: 640px">
    <XhDescriptionsItem v-for="row in rows" :key="row.label" :span="row.span">
      <XhDescriptionsLabel>{{ row.label }}</XhDescriptionsLabel>
      <XhDescriptionsValue>{{ row.value }}</XhDescriptionsValue>
    </XhDescriptionsItem>
  </XhDescriptionsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsValue,
} from "@xihan-ui/react";

const rows = [
  { label: "申请人", value: "张三" },
  { label: "状态", value: "待审批" },
  { label: "申请对象", value: "财务部 · 报销审批", span: 2 },
  { label: "申请原因", value: "季度结算期间临时代审，结算完成后收回", span: 2 },
  { label: "期望有效期", value: "2026-10-14 至 2026-11-14", span: 2 },
  { label: "申请时间", value: "2026-10-14 09:30" },
];

export default function Demo(): ReactNode {
  return (
    <XhDescriptionsRoot columns={2} variant="outline" placement="left" style={{ maxInlineSize: "640px" }}>
      {rows.map(row => (
        <XhDescriptionsItem key={row.label} span={row.span}>
          <XhDescriptionsLabel>{row.label}</XhDescriptionsLabel>
          <XhDescriptionsValue>{row.value}</XhDescriptionsValue>
        </XhDescriptionsItem>
      ))}
    </XhDescriptionsRoot>
  );
}
```

```html
<xh-descriptions columns="2" variant="outline" placement="left">
  <dl data-xh-part="root" style="max-inline-size: 640px">
    <div data-xh-part="item">
      <dt data-xh-part="label">申请人</dt>
      <dd data-xh-part="value">张三</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">状态</dt>
      <dd data-xh-part="value">待审批</dd>
    </div>
    <div data-xh-part="item" span="2">
      <dt data-xh-part="label">申请对象</dt>
      <dd data-xh-part="value">财务部 · 报销审批</dd>
    </div>
    <div data-xh-part="item" span="2">
      <dt data-xh-part="label">申请原因</dt>
      <dd data-xh-part="value">季度结算期间临时代审，结算完成后收回</dd>
    </div>
    <div data-xh-part="item" span="2">
      <dt data-xh-part="label">期望有效期</dt>
      <dd data-xh-part="value">2026-10-14 至 2026-11-14</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">申请时间</dt>
      <dd data-xh-part="value">2026-10-14 09:30</dd>
    </div>
  </dl>
</xh-descriptions>
```

### 标题与附加内容

列表之前的头部放标题与作用于整份描述的操作；它排在 dl 之外，标题标签按页面层级由作者选

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDescriptionsExtra,
  XhDescriptionsHeader,
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsTitle,
  XhDescriptionsValue,
} from "@xihan-ui/vue";

const order = [
  { label: "订单号", value: "XH-20260810-0042" },
  { label: "下单时间", value: "2026-08-10 09:31" },
  { label: "支付方式", value: "余额支付" },
  { label: "收货人", value: "林一" },
];
</script>

<template>
  <XhDescriptionsRoot :columns="2" variant="outline" style="max-inline-size: 560px">
    <template #header>
      <XhDescriptionsHeader>
        <XhDescriptionsTitle as="h3">订单信息</XhDescriptionsTitle>
        <XhDescriptionsExtra>
          <XhButton variant="outline" size="sm">编辑</XhButton>
        </XhDescriptionsExtra>
      </XhDescriptionsHeader>
    </template>
    <XhDescriptionsItem v-for="row in order" :key="row.label">
      <XhDescriptionsLabel>{{ row.label }}</XhDescriptionsLabel>
      <XhDescriptionsValue>{{ row.value }}</XhDescriptionsValue>
    </XhDescriptionsItem>
  </XhDescriptionsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDescriptionsExtra,
  XhDescriptionsHeader,
  XhDescriptionsItem,
  XhDescriptionsLabel,
  XhDescriptionsRoot,
  XhDescriptionsTitle,
  XhDescriptionsValue,
} from "@xihan-ui/react";

const order = [
  { label: "订单号", value: "XH-20260810-0042" },
  { label: "下单时间", value: "2026-08-10 09:31" },
  { label: "支付方式", value: "余额支付" },
  { label: "收货人", value: "林一" },
];

export default function Demo(): ReactNode {
  return (
    <XhDescriptionsRoot
      columns={2}
      variant="outline"
      style={{ maxInlineSize: "560px" }}
      header={(
        <XhDescriptionsHeader>
          <XhDescriptionsTitle as="h3">订单信息</XhDescriptionsTitle>
          <XhDescriptionsExtra>
            <XhButton variant="outline" size="sm">编辑</XhButton>
          </XhDescriptionsExtra>
        </XhDescriptionsHeader>
      )}
    >
      {order.map(row => (
        <XhDescriptionsItem key={row.label}>
          <XhDescriptionsLabel>{row.label}</XhDescriptionsLabel>
          <XhDescriptionsValue>{row.value}</XhDescriptionsValue>
        </XhDescriptionsItem>
      ))}
    </XhDescriptionsRoot>
  );
}
```

```html
<!-- 头部写成 dl 的前一个兄弟：dl 里面只能放成对的 dt / dd -->
<xh-descriptions columns="2" variant="outline" style="display: block; max-inline-size: 560px">
  <div data-xh-part="header">
    <h3 data-xh-part="title">订单信息</h3>
    <div data-xh-part="extra">
      <xh-button variant="outline" size="sm">
        <button data-xh-part="root">编辑</button>
      </xh-button>
    </div>
  </div>
  <dl data-xh-part="root">
    <div data-xh-part="item">
      <dt data-xh-part="label">订单号</dt>
      <dd data-xh-part="value">XH-20260810-0042</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">下单时间</dt>
      <dd data-xh-part="value">2026-08-10 09:31</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">支付方式</dt>
      <dd data-xh-part="value">余额支付</dd>
    </div>
    <div data-xh-part="item">
      <dt data-xh-part="label">收货人</dt>
      <dd data-xh-part="value">林一</dd>
    </div>
  </dl>
</xh-descriptions>
```

### 数据写法

只给 collection、不写结构时按标准结构铺：一组一格，dt 标签与 dd 取值照数据成对，span 让一格横跨几列

```vue
<script setup lang="ts">
import type { DescriptionsNode } from "@xihan-ui/headless";
import { XhDescriptionsRoot } from "@xihan-ui/vue";

const order: DescriptionsNode[] = [
  { label: "订单号", content: "XH-20260810-0042" },
  { label: "下单时间", content: "2026-08-10 09:31" },
  { label: "支付方式", content: "余额支付" },
  { label: "商品件数", content: 3 },
  { label: "收货地址", content: "浙江省杭州市余杭区文一西路 969 号", span: 2 },
];
</script>

<template>
  <XhDescriptionsRoot :collection="order" :columns="2" style="max-inline-size: 560px" />
</template>
```

```tsx
import type { DescriptionsNode } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhDescriptionsRoot } from "@xihan-ui/react";

const order: DescriptionsNode[] = [
  { label: "订单号", content: "XH-20260810-0042" },
  { label: "下单时间", content: "2026-08-10 09:31" },
  { label: "支付方式", content: "余额支付" },
  { label: "商品件数", content: 3 },
  { label: "收货地址", content: "浙江省杭州市余杭区文一西路 969 号", span: 2 },
];

export default function Demo(): ReactNode {
  return <XhDescriptionsRoot collection={order} columns={2} style={{ maxInlineSize: 560 }} />;
}
```

```html
<xh-descriptions id="descriptions-collection" columns="2">
  <dl data-xh-part="root" style="max-inline-size: 560px"></dl>
</xh-descriptions>

<script type="module">
  document.getElementById("descriptions-collection").collection = [
    { label: "订单号", content: "XH-20260810-0042" },
    { label: "下单时间", content: "2026-08-10 09:31" },
    { label: "支付方式", content: "余额支付" },
    { label: "商品件数", content: 3 },
    { label: "收货地址", content: "浙江省杭州市余杭区文一西路 969 号", span: 2 },
  ];
</script>
```

## 设计指引

### 何时使用

- 详情页的属性列表：订单信息、设备参数、用户资料。

### 何时不用

- 数据是多行同构的记录时，使用[表格](./table)。
- 只有一两对时，直接书写。

### 相近组件

- [表格](./table)：多条同构记录，每条一行、字段按列对齐，可以排序与选择；本组件是一条记录的若干对标签与值（`dt` / `dd`）。数据有许多条时选它。
- [列表](./list)：一列同构条目，每条是一个对象（媒体、标题、描述与操作位），不是一对标签与值；通知、文件、成员这类条目选它。
- [JSON 视图](./json-viewer)：原样展开任意嵌套的 JSON，键名与值按类型着色，可以逐层折叠；数据是嵌套的原始结构、给开发者看时选它。

### 特性

- 语义是 `dt` / `dd`，组件只提供身份与排版。
- 标签在左时，同一列的标签宽度取这一列最长的那个，标签与值之间的竖线上下对齐；各列各取各的。依赖 CSS 子网格（Chrome 117 起），更早的引擎里每格按自己的标签定宽。
- 窄档一行只放一组时 `span` 不生效。
- 网格线与跨列、行里摆了几格无关；最后一行没摆满时，最后一格与空着的列连成一格。

### 组合

- 列表之前可放头部：标题与作用于整份描述的操作（编辑、复制）或一枚状态[标签](./tag)。头部排在 `dl` 之外（`dl` 里只能放成对的 `dt` / `dd`）：Vue 写进 `header` 插槽，React 经 `header` 传入，Web Components 写成 `root` 的前一个兄弟。标题缺省是 `div`，按页面层级用 `as` 换成 `h2` / `h3`。
- 放入[卡片](./card)或[页头](./page-header)的页脚。

### 最佳实践

- 值为空时写“—”，不留空白，避免用户无法区分没有值与未加载。
- 要让各列的标签也一样宽，用 `--xh-descriptions-label-w` 定一个宽度。
- 长文本字段用 `span` 占满整行，不为它另开一份描述列表。

### 反模式

- 用它排版表格。
- 标签比值更长。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-descriptions>` |
| Vue / React 组件 | `XhDescriptionsExtra` `XhDescriptionsHeader` `XhDescriptionsItem` `XhDescriptionsLabel` `XhDescriptionsRoot` `XhDescriptionsTitle` `XhDescriptionsValue` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/descriptions.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `collection` | `readonly DescriptionsNode[]` |  | 各组的数据：给了且不写结构时（Vue 不写默认插槽、React 不给 children、Web Components 只写 root）按它铺出标准结构。 作者手写结构时不读它。 |
| `columns` | `DescriptionsColumns` |  | 每行放置几组，一到六列；未提供时每行一组。 |
| `placement` | `DescriptionsPlacement` |  | 标签的位置：top / left；未提供时标签在上。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。 |
| `variant` | `ControlVariant` |  | 形态：ghost 不画壳（默认），outline 绘制外框并在格与格之间补网格线，subtle 淡底。默认 ghost。 |

### DescriptionsNode

`collection` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` |  | 条目身份，同一份描述列表里唯一；不写时取下标。Web Components 用 `slot="value:&lt;身份&gt;"` 接管取值时要写。 |
| `label` | `string` | 是 | 标签。 |
| `content` | `string \| number` |  | 取值；数字原样转成文字。不写时这一格的取值是空的。 |
| `span` | `number` |  | 该格横跨几列，未写即占一列；上限是根上的 columns。 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhDescriptionsRoot` | `default` | — |  |
| `XhDescriptionsRoot` | `header` | — | 列表之前的头部：放 XhDescriptionsHeader（内含 Title 与 Extra）。 它渲染为根的兄弟排在列表前：根常写成 dl，dl 的子节点只能是成对的 dt / dd。 |
| `XhDescriptionsRoot` | `value` | `DescriptionsNodeMeta` | 标准结构里一格的取值，载荷是这一组的元信息；不写时取值铺 collection 里的 value。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhDescriptionsItem` | `as` | `ElementType` |  | 每一格渲染为哪个标签，默认 div。 |
| `XhDescriptionsItem` | `span` | `number` |  | 该格横跨几列，未写即占一列；上限是根上的 columns。 |
| `XhDescriptionsLabel` | `as` | `ElementType` |  | 标签渲染为哪个标签，默认 dt。 |
| `XhDescriptionsRoot` | `renderValue` | `(item: DescriptionsNodeMeta) => ReactNode` |  | 标准结构里一格的取值，可得到这一组的元信息；未提供时取值铺 collection 里的 value。 |
| `XhDescriptionsRoot` | `as` | `ElementType` |  | 根渲染为哪个标签，默认 dl。 |
| `XhDescriptionsRoot` | `header` | `ReactNode` |  | 列表之前的头部：放 XhDescriptionsHeader（内含 Title 与 Extra）。 它渲染为根的兄弟排在列表前：根常写成 dl，dl 的子节点只能是成对的 dt / dd。 |
| `XhDescriptionsTitle` | `as` | `ElementType` |  | 标题渲染为哪个标签，默认 div：组件不往文档大纲里插标题，作者按页面层级改写成 h2 / h3。 |
| `XhDescriptionsValue` | `as` | `ElementType` |  | 取值渲染为哪个标签，默认 dd。 |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `collection` | `readonly DescriptionsNodeMeta[]` | 由 collection 推导的各组元信息，按数据顺序排列；未提供 collection 时为空数组。 |
| `getRootProps` | `() => T['element']` |  |
| `getHeaderProps` | `() => T['element']` | 列表之前的头部：左侧标题、右侧附加内容（操作、状态）。 它排在根之外：根常写成 dl，dl 的子节点只能是成对的 dt / dd。 |
| `getTitleProps` | `() => T['element']` | 标题。作者按页面层级选标题标签（h2 / h3…），组件不替作者定层级。 |
| `getExtraProps` | `() => T['element']` | 附加内容：编辑、复制等作用于整份描述的操作，或一枚状态标签。 |
| `getItemProps` | `(props?: DescriptionsItemProps) => T['element']` |  |
| `getLabelProps` | `() => T['element']` |  |
| `getValueProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

[WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) 没有与之对应的组件模式。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

## 样式参考

### 皮肤

`@xihan-ui/styles/descriptions.css` 按 `[data-scope="descriptions"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-descriptions` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `header` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-descriptions-bg` | `root` | `background` | `variant=outline`<br>`variant=subtle` | `--xh-bg-subtle`<br>`--xh-bg-surface` | descriptions 的 root 部件 background 覆盖槽。 |
| `--xh-descriptions-border` | `root` | `border` | `variant=outline` | `--xh-border-default` | descriptions 的 root 部件 border 覆盖槽。 |
| `--xh-descriptions-divider` | `item`<br>`label`<br>`root` | `border-block-end`<br>`border-inline-end` | `@media (min-width: 768px)`<br>`placement=left`<br>`variant=outline` | `--xh-border-default` | descriptions 的 item、label、root 部件 border-block-end、border-inline-end 覆盖槽。 |
| `--xh-descriptions-extra-gap` | `extra` | `gap` | `default` | `--xh-space-2` | descriptions 的 extra 部件 gap 覆盖槽。 |
| `--xh-descriptions-fg` | `root` | `color` | `default` | `--xh-fg-default` | descriptions 的 root 部件 color 覆盖槽。 |
| `--xh-descriptions-font-size` | `root` | `font-size` | `default` | `--xh-_descriptions-font-size` | descriptions 的 root 部件 font-size 覆盖槽。 |
| `--xh-descriptions-gap` | `root` | `gap` | `default` | `--xh-_descriptions-row-gap` | descriptions 的 root 部件 gap 覆盖槽。 |
| `--xh-descriptions-header-gap` | `header` | `gap` | `default` | `--xh-space-3` | descriptions 的 header 部件 gap 覆盖槽。 |
| `--xh-descriptions-header-mb` | `header` | `margin-block-end` | `default` | `--xh-_descriptions-header-mb` | descriptions 的 header 部件 margin-block-end 覆盖槽。 |
| `--xh-descriptions-item-px` | `item`<br>`label`<br>`root`<br>`value` | `padding-inline` | `@media (min-width: 768px)`<br>`is([data-scope='descriptions'][data-part='label'], [data-scope='descriptions'][data-part='value'])`<br>`placement=left`<br>`variant=outline` | `--xh-_descriptions-px` | descriptions 的 item、label、root、value 部件 padding-inline 覆盖槽。 |
| `--xh-descriptions-item-py` | `item`<br>`label`<br>`root`<br>`value` | `padding-block` | `@media (min-width: 768px)`<br>`is([data-scope='descriptions'][data-part='label'], [data-scope='descriptions'][data-part='value'])`<br>`placement=left`<br>`variant=outline` | `--xh-_descriptions-py` | descriptions 的 item、label、root、value 部件 padding-block 覆盖槽。 |
| `--xh-descriptions-label-bg` | `item`<br>`label`<br>`root` | `background` | `@media (min-width: 768px)`<br>`placement=left`<br>`variant=outline` | `--xh-bg-header` | descriptions 的 item、label、root 部件 background 覆盖槽。 |
| `--xh-descriptions-label-fg` | `label` | `color` | `default` | `--xh-fg-muted` | descriptions 的 label 部件 color 覆盖槽。 |
| `--xh-descriptions-label-font-weight` | `label` | `font-weight` | `default` | `--xh-font-weight-medium` | descriptions 的 label 部件 font-weight 覆盖槽。 |
| `--xh-descriptions-label-gap` | `item`<br>`root` | `column-gap` | `@media (min-width: 768px)`<br>`placement=left` | `--xh-_descriptions-label-gap` | descriptions 的 item、root 部件 column-gap 覆盖槽。 |
| `--xh-descriptions-label-w` | `item`<br>`root` | `grid-template-columns` | `@media (min-width: 768px)`<br>`@supports (grid-template-columns: subgrid)`<br>`columns=2`<br>`columns=3`<br>`columns=4`<br>`columns=5`<br>`columns=6`<br>`placement=left` | `--xh-_descriptions-label-w` | descriptions 的 item、root 部件 grid-template-columns 覆盖槽。 |
| `--xh-descriptions-pair-gap` | `item` | `gap` | `default` | `--xh-_descriptions-pair-gap` | descriptions 的 item 部件 gap 覆盖槽。 |
| `--xh-descriptions-radius` | `root` | `border-radius` | `variant=outline`<br>`variant=subtle` | `--xh-shape-surface` | descriptions 的 root 部件 border-radius 覆盖槽。 |
| `--xh-descriptions-title-fg` | `title` | `color` | `default` | `--xh-fg-default` | descriptions 的 title 部件 color 覆盖槽。 |
| `--xh-descriptions-title-font-size` | `title` | `font-size` | `default` | `--xh-text-heading-3-size` | descriptions 的 title 部件 font-size 覆盖槽。 |
| `--xh-descriptions-title-font-weight` | `title` | `font-weight` | `default` | `--xh-text-heading-3-weight` | descriptions 的 title 部件 font-weight 覆盖槽。 |
| `--xh-descriptions-value-fg` | `value` | `color` | `default` | `--xh-fg-default` | descriptions 的 value 部件 color 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

本组件皮肤不含过渡与关键帧，也没有脚本驱动的动效：状态一变，外观立即到位。

### 响应式

皮肤按视口分档：`min-width: 1024px` · `min-width: 768px`。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
