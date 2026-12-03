来源：https://ui.docs.xihanfun.com/components/grid

# Grid 栅格

按行列排列内容。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/grid" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/grid.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/grid" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/grid" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/grid.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

创建等宽列

```vue
<script setup lang="ts">
import { XhGridItem, XhGridRoot } from "@xihan-ui/vue";

const tones = ["brand", "info", "success"] as const;
</script>

<template>
  <XhGridRoot :columns="3" gap="md" aria-label="三列等宽占位区块" style="inline-size: min(600px, 100%)">
    <XhGridItem v-for="tone in tones" :key="tone">
      <span data-demo-block :data-tone="tone" style="--xh-demo-block-block-size: 96px" />
    </XhGridItem>
  </XhGridRoot>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhGridItem, XhGridRoot } from "@xihan-ui/react";

const tones = ["brand", "info", "success"] as const;
const blockStyle = { "--xh-demo-block-block-size": "96px" } as CSSProperties;

export default function Demo(): ReactNode {
  return (
    <XhGridRoot columns={3} gap="md" aria-label="三列等宽占位区块" style={{ inlineSize: "min(600px, 100%)" }}>
      {tones.map(tone => (
        <XhGridItem key={tone}>
          <span data-demo-block data-tone={tone} style={blockStyle} />
        </XhGridItem>
      ))}
    </XhGridRoot>
  );
}
```

```html
<xh-grid id="grid-basic" columns="3" gap="md" aria-label="三列等宽占位区块" style="display: contents">
  <div data-xh-part="root" style="inline-size: min(600px, 100%)">
    <div data-xh-part="item"><span data-demo-block data-tone="brand" style="--xh-demo-block-block-size: 96px"></span></div>
    <div data-xh-part="item"><span data-demo-block data-tone="info" style="--xh-demo-block-block-size: 96px"></span></div>
    <div data-xh-part="item"><span data-demo-block data-tone="success" style="--xh-demo-block-block-size: 96px"></span></div>
  </div>
</xh-grid>
```

## 组件结构

加粗的是必需部件。

`data-scope="grid"`：**`root`** · `item`

## 示例

### 自适应列

根据最小列宽自动排列

```vue
<script setup lang="ts">
import { XhGridItem, XhGridRoot } from "@xihan-ui/vue";

const features = [
  { id: 1, tone: "brand" },
  { id: 2, tone: "info" },
  { id: 3, tone: "success" },
  { id: 4, tone: "warning" },
  { id: 5, tone: "danger" },
  { id: 6, tone: "neutral" },
] as const;
</script>

<template>
  <XhGridRoot min-col-width="sm" gap="sm" style="inline-size: min(640px, 100%)">
    <XhGridItem
      v-for="feature in features"
      :key="feature.id"
      data-demo-block
      :data-tone="feature.tone"
    />
  </XhGridRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhGridItem, XhGridRoot } from "@xihan-ui/react";

const features = [
  { id: 1, tone: "brand" },
  { id: 2, tone: "info" },
  { id: 3, tone: "success" },
  { id: 4, tone: "warning" },
  { id: 5, tone: "danger" },
  { id: 6, tone: "neutral" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhGridRoot minColWidth="sm" gap="sm" style={{ inlineSize: "min(640px, 100%)" }}>
      {features.map(feature => <XhGridItem key={feature.id} data-demo-block data-tone={feature.tone} />)}
    </XhGridRoot>
  );
}
```

```html
<xh-grid id="grid-adaptive" min-col-width="sm" gap="sm" style="display: contents">
  <div data-xh-part="root" style="inline-size: min(640px, 100%)">
    <div data-xh-part="item" data-demo-block data-tone="brand"></div>
    <div data-xh-part="item" data-demo-block data-tone="info"></div>
    <div data-xh-part="item" data-demo-block data-tone="success"></div>
    <div data-xh-part="item" data-demo-block data-tone="warning"></div>
    <div data-xh-part="item" data-demo-block data-tone="danger"></div>
    <div data-xh-part="item" data-demo-block data-tone="neutral"></div>
  </div>
</xh-grid>
```

### 跨列与错列

控制内容占用的列

```vue
<script setup lang="ts">
import { XhGridItem, XhGridRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhGridRoot :columns="4" gap="sm" style="inline-size: min(640px, 100%)">
    <XhGridItem :span="3" data-demo-block data-tone="brand" />
    <XhGridItem data-demo-block data-tone="info" />
    <XhGridItem :span="2" data-demo-block data-tone="success" />
    <XhGridItem :span="2" data-demo-block data-tone="warning" />
    <XhGridItem :offset="1" :span="2" data-demo-block data-tone="danger" />
  </XhGridRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhGridItem, XhGridRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhGridRoot columns={4} gap="sm" style={{ inlineSize: "min(640px, 100%)" }}>
      <XhGridItem span={3} data-demo-block data-tone="brand" />
      <XhGridItem data-demo-block data-tone="info" />
      <XhGridItem span={2} data-demo-block data-tone="success" />
      <XhGridItem span={2} data-demo-block data-tone="warning" />
      <XhGridItem offset={1} span={2} data-demo-block data-tone="danger" />
    </XhGridRoot>
  );
}
```

```html
<xh-grid id="grid-span" columns="4" gap="sm" style="display: contents">
  <div data-xh-part="root" style="inline-size: min(640px, 100%)">
    <div data-xh-part="item" span="3" data-demo-block data-tone="brand"></div>
    <div data-xh-part="item" data-demo-block data-tone="info"></div>
    <div data-xh-part="item" span="2" data-demo-block data-tone="success"></div>
    <div data-xh-part="item" span="2" data-demo-block data-tone="warning"></div>
    <div data-xh-part="item" offset="1" span="2" data-demo-block data-tone="danger"></div>
  </div>
</xh-grid>
```

### 间距

设置栅格间距

```vue
<script setup lang="ts">
import { XhGridItem, XhGridRoot } from "@xihan-ui/vue";

const groups = [
  { gap: "sm", label: "紧凑" },
  { gap: "md", label: "标准" },
  { gap: "lg", label: "宽松" },
] as const;
</script>

<template>
  <div style="display: grid; gap: 16px; inline-size: min(480px, 100%)">
    <div v-for="group in groups" :key="group.gap">
      <div style="margin-block-end: 6px; color: var(--xh-fg-muted); font-size: 13px">{{ group.label }}</div>
      <XhGridRoot :columns="3" :gap="group.gap">
        <XhGridItem
          v-for="item in 3"
          :key="item"
          data-demo-block
          data-tone="brand"
          style="block-size: 32px; --xh-demo-block-radius: var(--xh-shape-control)"
        />
      </XhGridRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhGridItem, XhGridRoot } from "@xihan-ui/react";

const groups = [
  { gap: "sm", label: "紧凑" },
  { gap: "md", label: "标准" },
  { gap: "lg", label: "宽松" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "16px", inlineSize: "min(480px, 100%)" }}>
      {groups.map(group => (
        <div key={group.gap}>
          <div style={{ marginBlockEnd: "6px", color: "var(--xh-fg-muted)", fontSize: "13px" }}>{group.label}</div>
          <XhGridRoot columns={3} gap={group.gap}>
            {[1, 2, 3].map(item => <XhGridItem key={item} data-demo-block data-tone="brand" style={{ blockSize: "32px" }} />)}
          </XhGridRoot>
        </div>
      ))}
    </div>
  );
}
```

```html
<style>
  #grid-gap { display: grid; gap: 16px; inline-size: min(480px, 100%); }
  #grid-gap [data-label] { margin-block-end: 6px; color: var(--xh-fg-muted); font-size: 13px; }
</style>
<div id="grid-gap">
  <div><div data-label>紧凑</div><xh-grid columns="3" gap="sm" style="display: contents"><div data-xh-part="root"><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div></div></xh-grid></div>
  <div><div data-label>标准</div><xh-grid columns="3" gap="md" style="display: contents"><div data-xh-part="root"><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div></div></xh-grid></div>
  <div><div data-label>宽松</div><xh-grid columns="3" gap="lg" style="display: contents"><div data-xh-part="root"><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div><div data-xh-part="item" data-demo-block data-tone="brand" style="block-size: 32px"></div></div></xh-grid></div>
</div>
```

### 响应式列

在不同视口使用不同列数

```vue
<script setup lang="ts">
import { XhGridItem, XhGridRoot } from "@xihan-ui/vue";

const sections = [
  { id: 1, tone: "brand" },
  { id: 2, tone: "info" },
  { id: 3, tone: "success" },
  { id: 4, tone: "warning" },
] as const;
</script>

<template>
  <XhGridRoot :columns="{ base: 1, sm: 2, lg: 4 }" gap="sm" style="inline-size: min(720px, 100%)">
    <XhGridItem
      v-for="section in sections"
      :key="section.id"
      data-demo-block
      :data-tone="section.tone"
    />
  </XhGridRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhGridItem, XhGridRoot } from "@xihan-ui/react";

const sections = [
  { id: 1, tone: "brand" },
  { id: 2, tone: "info" },
  { id: 3, tone: "success" },
  { id: 4, tone: "warning" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhGridRoot columns={{ base: 1, sm: 2, lg: 4 }} gap="sm" style={{ inlineSize: "min(720px, 100%)" }}>
      {sections.map(section => <XhGridItem key={section.id} data-demo-block data-tone={section.tone} />)}
    </XhGridRoot>
  );
}
```

```html
<xh-grid id="grid-responsive" columns='{"base":1,"sm":2,"lg":4}' gap="sm" style="display: contents">
  <div data-xh-part="root" style="inline-size: min(720px, 100%)">
    <div data-xh-part="item" data-demo-block data-tone="brand"></div>
    <div data-xh-part="item" data-demo-block data-tone="info"></div>
    <div data-xh-part="item" data-demo-block data-tone="success"></div>
    <div data-xh-part="item" data-demo-block data-tone="warning"></div>
  </div>
</xh-grid>
```

### 跨行

row-span 让一格占几条行轨道，常用来放一块比同行其余格子更高的主内容

```vue
<script setup lang="ts">
import { XhGridItem, XhGridRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhGridRoot :columns="3" gap="sm" style="inline-size: min(640px, 100%)">
    <XhGridItem :row-span="2" data-demo-block data-tone="brand" style="--xh-demo-block-block-size: auto" />
    <XhGridItem data-demo-block data-tone="info" />
    <XhGridItem data-demo-block data-tone="success" />
    <XhGridItem data-demo-block data-tone="warning" />
    <XhGridItem data-demo-block data-tone="danger" />
  </XhGridRoot>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhGridItem, XhGridRoot } from "@xihan-ui/react";

// 示例块的高度槽改成 auto，才会被拉满它占的两条行轨道
const tall = { "--xh-demo-block-block-size": "auto" } as CSSProperties;

export default function Demo(): ReactNode {
  return (
    <XhGridRoot columns={3} gap="sm" style={{ inlineSize: "min(640px, 100%)" }}>
      <XhGridItem rowSpan={2} data-demo-block data-tone="brand" style={tall} />
      <XhGridItem data-demo-block data-tone="info" />
      <XhGridItem data-demo-block data-tone="success" />
      <XhGridItem data-demo-block data-tone="warning" />
      <XhGridItem data-demo-block data-tone="danger" />
    </XhGridRoot>
  );
}
```

```html
<xh-grid id="grid-row-span" columns="3" gap="sm" style="display: contents">
  <div data-xh-part="root" style="inline-size: min(640px, 100%)">
    <div data-xh-part="item" row-span="2" data-demo-block data-tone="brand" style="--xh-demo-block-block-size: auto"></div>
    <div data-xh-part="item" data-demo-block data-tone="info"></div>
    <div data-xh-part="item" data-demo-block data-tone="success"></div>
    <div data-xh-part="item" data-demo-block data-tone="warning"></div>
    <div data-xh-part="item" data-demo-block data-tone="danger"></div>
  </div>
</xh-grid>
```

### 格线

split 画外框与格与格之间的横竖线，跨行跨列的格子里不出线；画格线时间距档位不生效

```vue
<script setup lang="ts">
import { XhGridItem, XhGridRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhGridRoot :columns="4" split style="inline-size: min(640px, 100%)">
    <XhGridItem>申请人</XhGridItem>
    <XhGridItem>王小明</XhGridItem>
    <XhGridItem>部门</XhGridItem>
    <XhGridItem>研发部</XhGridItem>
    <XhGridItem>事由</XhGridItem>
    <XhGridItem :span="3">参加前端技术大会，往返两天</XhGridItem>
    <XhGridItem :row-span="2">附件</XhGridItem>
    <XhGridItem :span="3">会议邀请函.pdf</XhGridItem>
    <XhGridItem :span="3">行程单.pdf</XhGridItem>
  </XhGridRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhGridItem, XhGridRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhGridRoot columns={4} split style={{ inlineSize: "min(640px, 100%)" }}>
      <XhGridItem>申请人</XhGridItem>
      <XhGridItem>王小明</XhGridItem>
      <XhGridItem>部门</XhGridItem>
      <XhGridItem>研发部</XhGridItem>
      <XhGridItem>事由</XhGridItem>
      <XhGridItem span={3}>参加前端技术大会，往返两天</XhGridItem>
      <XhGridItem rowSpan={2}>附件</XhGridItem>
      <XhGridItem span={3}>会议邀请函.pdf</XhGridItem>
      <XhGridItem span={3}>行程单.pdf</XhGridItem>
    </XhGridRoot>
  );
}
```

```html
<xh-grid id="grid-split" columns="4" split style="display: contents">
  <div data-xh-part="root" style="inline-size: min(640px, 100%)">
    <div data-xh-part="item">申请人</div>
    <div data-xh-part="item">王小明</div>
    <div data-xh-part="item">部门</div>
    <div data-xh-part="item">研发部</div>
    <div data-xh-part="item">事由</div>
    <div data-xh-part="item" span="3">参加前端技术大会，往返两天</div>
    <div data-xh-part="item" row-span="2">附件</div>
    <div data-xh-part="item" span="3">会议邀请函.pdf</div>
    <div data-xh-part="item" span="3">行程单.pdf</div>
  </div>
</xh-grid>
```

## 设计指引

### 何时使用

- 排列表单字段、卡片或统计数据。
- 根据视口宽度调整列数。

### 何时不用

- 单轴排列使用[弹性布局](./flex)。
- 不需要行对齐的错落内容使用[瀑布流](./masonry)。

### 相近组件

- [弹性布局](./flex)：只沿一根轴排，子项宽度由内容决定，换行后各行不按列对齐，还能在子项之间自动铺分隔符，而栅格把子项落进固定的列；子项只是排成一行或一列、不需要列对齐时选它。
- [瀑布流](./masonry)：等宽不等高的项按最短列落位，行与行不对齐，落位会改动 DOM 顺序（`sequential` 改为按顺序逐列填），而栅格每行对齐、焦点顺序与书写顺序一致；卡片高度参差、想少留空白时选它。

### 特性

- 支持 1 至 12 列和响应式列数。
- 支持自适应最小列宽。
- 支持统一或独立的行列间距。
- 支持跨列、错列和格内对齐。
- 每一格可用 `rowSpan` 跨 1 至 12 行，与跨列一样接受断点对象逐档书写；Web Components 写在 item 节点的 `row-span` 属性上。
- `split` 画外框与格与格之间的横竖线，跨行跨列的格子里不出线，用来排带合并单元格的表格式布局。画格线时行列间距为 0、`gap` 档位不生效，格子铺满所在格、`align` 与 `justifyItems` 不生效；格子要铺满整行，空着的位置里没有格线。

### 组合

- 可与[表单字段](./field)组合为响应式表单。

### 最佳实践

- 响应式配置从 `base` 开始定义。
- 需要超过 12 列时拆分为多个栅格区域。

### 反模式

- 不要用栅格替代整页[布局](./layout)。
- 不要为等宽格子设置固定宽度。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-grid>` |
| Vue / React 组件 | `XhGridItem` `XhGridRoot` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/grid.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `align` | `GridAlign` |  | 每一项在所在格中的块向对齐：start / center / end / stretch / baseline，未提供时铺满格高。 |
| `columnGap` | `GridGap` |  | 只改列间距，档位同 gap；未提供时跟随 gap。 |
| `columns` | `GridColumns` |  | 列数：1 至 12 的整数，未提供时按一列排列；范围外的值也按一列排列。 各列等宽，且每列的下限是 0，长内容不会把所在列撑宽。 也接受断点对象 `{ base, sm, md, lg, xl }`，逐档写各自的列数，未写的档沿用更窄的一档。 |
| `gap` | `GridGap` |  | 行列间距档位：xs / sm / md / lg / xl，未提供时不留间距。档位对应的数值由皮肤决定。 |
| `justifyItems` | `GridJustifyItems` |  | 每一项在所在格中的行内对齐：start / center / end / stretch，未提供时铺满格宽。 |
| `minColWidth` | `GridMinColWidth` |  | 每列的最小宽度：xs / sm / md / lg 四档，各对应一个列宽下限令牌。提供后列数改由容器宽度 除以该下限得出（放得下几列即几列），`columns` 的轨道表不再生效。不接受裸像素值。 |
| `rowGap` | `GridGap` |  | 只改行间距，档位同 gap；未提供时跟随 gap。 |
| `rows` | `GridRowCount` |  | 行数：1 至 12 的整数，未提供时行数由内容撑出；范围外的值按未提供处理。 提供后把这几行排为显式轨道，超出的项落入隐式行。 |
| `split` | `boolean` |  | 画格线：外框加格与格之间的横竖线，写为 root 上的 data-split。每道线只画一次，跨行跨列的格子里不出线。 画格线时行列间距一律为 0，`gap` / `rowGap` / `columnGap` 不生效；格子要铺满，空着的位置没有线。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhGridItem` | `span` | `GridColumnCount \| string \| GridSpanByBreakpoint` |  | 跨几列：1 至 12 的整数，或逐档写的断点对象；也接受字符串与 JSON 串。 |
| `XhGridItem` | `offset` | `GridColumnOffset \| string \| GridOffsetByBreakpoint` |  | 向后偏移几列：1 至 11 的整数，或逐档写的断点对象；也接受字符串与 JSON 串。 |
| `XhGridItem` | `rowSpan` | `GridRowCount \| string \| GridRowSpanByBreakpoint` |  | 跨几行：1 至 12 的整数，或逐档写的断点对象；也接受字符串与 JSON 串。 |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `getRootProps` | `() => T['element']` |  |
| `getItemProps` | `(props?: GridItemProps) => T['element']` |  |

## 无障碍

### 交互模式

[WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) 没有与之对应的组件模式。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

## 样式参考

### 皮肤

`@xihan-ui/styles/grid.css` 按 `[data-scope="grid"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-grid` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-align` | 'start' \| 'end' \| 'center' \| 'stretch' \| 'baseline'（条件成立时才出现） |
| `root` | `data-column-gap` | 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xs'（条件成立时才出现） |
| `root` | `data-columns` | columns.base |
| `root` | `data-columns-lg` | columns.lg |
| `root` | `data-columns-md` | columns.md |
| `root` | `data-columns-sm` | columns.sm |
| `root` | `data-columns-xl` | columns.xl |
| `root` | `data-gap` | 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xs'（条件成立时才出现） |
| `root` | `data-justify-items` | 'start' \| 'end' \| 'center' \| 'stretch'（条件成立时才出现） |
| `root` | `data-min-col` | 'sm' \| 'md' \| 'lg' \| 'xs'（条件成立时才出现） |
| `root` | `data-row-gap` | 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xs'（条件成立时才出现） |
| `root` | `data-rows` | tier(props.rows, MAX_COLUMN_COUNT) |
| `root` | `data-split` | ''（条件成立时才出现） |
| `item` | `data-offset` | offset.base |
| `item` | `data-offset-lg` | offset.lg |
| `item` | `data-offset-md` | offset.md |
| `item` | `data-offset-sm` | offset.sm |
| `item` | `data-offset-xl` | offset.xl |
| `item` | `data-row-span` | rowSpan.base |
| `item` | `data-row-span-lg` | rowSpan.lg |
| `item` | `data-row-span-md` | rowSpan.md |
| `item` | `data-row-span-sm` | rowSpan.sm |
| `item` | `data-row-span-xl` | rowSpan.xl |
| `item` | `data-span` | span.base |
| `item` | `data-span-lg` | span.lg |
| `item` | `data-span-md` | span.md |
| `item` | `data-span-sm` | span.sm |
| `item` | `data-span-xl` | span.xl |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-grid-column-gap` | `root` | `column-gap` | `column-gap=lg`<br>`column-gap=md`<br>`column-gap=sm`<br>`column-gap=xl`<br>`column-gap=xs` | `--xh-layout-gap-lg`<br>`--xh-layout-gap-md`<br>`--xh-layout-gap-sm`<br>`--xh-layout-gap-xl`<br>`--xh-layout-gap-xs` | grid 的 root 部件 column-gap 覆盖槽。 |
| `--xh-grid-columns` | `root` | `grid-template-columns` | `default`<br>`min-col` | `--xh-_grid-col-min`<br>`--xh-_grid-columns` | grid 的 root 部件 grid-template-columns 覆盖槽。 |
| `--xh-grid-divider` | `item`<br>`root` | `border`<br>`border-block-end`<br>`border-inline-end` | `split` | `--xh-border-default` | grid 的 item、root 部件 border、border-block-end、border-inline-end 覆盖槽。 |
| `--xh-grid-gap` | `root` | `gap` | `default`<br>`gap=lg`<br>`gap=md`<br>`gap=sm`<br>`gap=xl`<br>`gap=xs` | `--xh-layout-gap-lg`<br>`--xh-layout-gap-md`<br>`--xh-layout-gap-sm`<br>`--xh-layout-gap-xl`<br>`--xh-layout-gap-xs`<br>`--xh-space-0` | grid 的 root 部件 gap 覆盖槽。 |
| `--xh-grid-row-gap` | `root` | `row-gap` | `row-gap=lg`<br>`row-gap=md`<br>`row-gap=sm`<br>`row-gap=xl`<br>`row-gap=xs` | `--xh-layout-gap-lg`<br>`--xh-layout-gap-md`<br>`--xh-layout-gap-sm`<br>`--xh-layout-gap-xl`<br>`--xh-layout-gap-xs` | grid 的 root 部件 row-gap 覆盖槽。 |
| `--xh-grid-rows` | `root` | `grid-template-rows` | `rows` | `--xh-_grid-rows` | grid 的 root 部件 grid-template-rows 覆盖槽。 |
| `--xh-grid-split-p` | `item`<br>`root` | `padding` | `split` | `--xh-space-1_5` | grid 的 item、root 部件 padding 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

本组件皮肤不含过渡与关键帧，也没有脚本驱动的动效：状态一变，外观立即到位。

### 响应式

皮肤按视口分档：`min-width: 1024px` · `min-width: 1280px` · `min-width: 640px` · `min-width: 768px`。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
