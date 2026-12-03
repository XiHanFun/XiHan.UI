来源：https://ui.docs.xihanfun.com/components/toggle-group

# ToggleGroup 切换按钮组

将多个切换按钮组合为单选或多选控件。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/toggle-group" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/toggle-group.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/toggle-group" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/toggle-group" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/toggle-group.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

同时切换多个文本格式

```vue
<script setup lang="ts">
import { BoldIcon, ItalicIcon, StrikethroughIcon, UnderlineIcon } from "@xihan-ui/icons";
import { XhIcon, XhToggleGroupItem, XhToggleGroupRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhToggleGroupRoot :default-value="['bold']" multiple>
    <XhToggleGroupItem value="bold" aria-label="粗体"><XhIcon :icon="BoldIcon" /></XhToggleGroupItem>
    <XhToggleGroupItem value="italic" aria-label="斜体"><XhIcon :icon="ItalicIcon" /></XhToggleGroupItem>
    <XhToggleGroupItem value="underline" aria-label="下划线"><XhIcon :icon="UnderlineIcon" /></XhToggleGroupItem>
    <XhToggleGroupItem value="strike" aria-label="删除线"><XhIcon :icon="StrikethroughIcon" /></XhToggleGroupItem>
  </XhToggleGroupRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { BoldIcon, ItalicIcon, StrikethroughIcon, UnderlineIcon } from "@xihan-ui/icons";
import { XhIcon, XhToggleGroupItem, XhToggleGroupRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhToggleGroupRoot defaultValue={["bold"]} multiple>
      <XhToggleGroupItem value="bold" aria-label="粗体">
        <XhIcon icon={BoldIcon} />
      </XhToggleGroupItem>
      <XhToggleGroupItem value="italic" aria-label="斜体">
        <XhIcon icon={ItalicIcon} />
      </XhToggleGroupItem>
      <XhToggleGroupItem value="underline" aria-label="下划线">
        <XhIcon icon={UnderlineIcon} />
      </XhToggleGroupItem>
      <XhToggleGroupItem value="strike" aria-label="删除线">
        <XhIcon icon={StrikethroughIcon} />
      </XhToggleGroupItem>
    </XhToggleGroupRoot>
  );
}
```

```html
<xh-toggle-group default-value="bold" multiple>
  <div data-xh-part="root">
    <button data-xh-part="item" value="bold" aria-label="粗体"><strong>B</strong></button>
    <button data-xh-part="item" value="italic" aria-label="斜体"><em>I</em></button>
    <button data-xh-part="item" value="underline" aria-label="下划线"><u>U</u></button>
    <button data-xh-part="item" value="strike" aria-label="删除线"><s>S</s></button>
  </div>
</xh-toggle-group>
```

## 组件结构

加粗的是必需部件。

`data-scope="toggle-group"`：**`root`** · `item` · `hidden-input`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

每一条一个按钮，末尾一份表单影子，给了 `name` 才参与提交。Web Components 里某一条的内容可以写在宿主的直接子节点上接管：`slot="item:<值>"`。

## 示例

### 受控状态

由外部状态控制选中值

```vue
<script setup lang="ts">
import { XhToggleGroupRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const value = ref<string | null>("week");
const options = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
];
</script>

<template>
  <XhToggleGroupRoot v-model:value="value" :collection="options" :allow-empty="false" />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhToggleGroupRoot } from "@xihan-ui/react";
import { useState } from "react";

const options = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
];

export default function Demo(): ReactNode {
  const [value, setValue] = useState<string | null>("week");
  return (
    <XhToggleGroupRoot
      value={value}
      collection={options}
      allowEmpty={false}
      onValueChange={details => setValue(details.value as string | null)}
    />
  );
}
```

```html
<xh-toggle-group id="toggle-group-controlled" value="week" allow-empty="false">
  <div data-xh-part="root">
    <button data-xh-part="item" value="day">日</button>
    <button data-xh-part="item" value="week">周</button>
    <button data-xh-part="item" value="month">月</button>
  </div>
</xh-toggle-group>

<script type="module">
  const group = document.getElementById("toggle-group-controlled");
  group.addEventListener("value-change", (event) => {
    group.value = event.detail.value;
  });
</script>
```

### 形态、尺寸与状态

variant 设置整组外观，size 提供三种尺寸；状态落在单个选项上，禁用的那一项不可切换

```vue
<script setup lang="ts">
import { XhToggleGroupRoot } from "@xihan-ui/vue";

const options = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
];
const variants = ["solid", "subtle", "outline", "ghost"] as const;

const aligns = [
  { value: "left", label: "左对齐" },
  { value: "center", label: "居中", disabled: true },
  { value: "right", label: "右对齐" },
];
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-6)">
    <div style="display: grid; gap: var(--xh-space-3); justify-items: start">
      <XhToggleGroupRoot
        v-for="variant in variants"
        :key="variant"
        :collection="options"
        default-value="week"
        :variant="variant"
      />
    </div>

    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-3)">
      <XhToggleGroupRoot :collection="options" default-value="day" size="sm" />
      <XhToggleGroupRoot :collection="options" default-value="week" />
      <XhToggleGroupRoot :collection="options" default-value="month" size="lg" />
    </div>

    <div style="display: flex">
      <XhToggleGroupRoot :collection="aligns" default-value="center" />
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhToggleGroupRoot } from "@xihan-ui/react";

const options = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
];
const variants = ["solid", "subtle", "outline", "ghost"] as const;

const aligns = [
  { value: "left", label: "左对齐" },
  { value: "center", label: "居中", disabled: true },
  { value: "right", label: "右对齐" },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-6)" }}>
      <div style={{ display: "grid", gap: "var(--xh-space-3)", justifyItems: "start" }}>
        {variants.map(variant => (
          <XhToggleGroupRoot
            key={variant}
            collection={options}
            defaultValue="week"
            variant={variant}
          />
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--xh-space-3)" }}>
        <XhToggleGroupRoot collection={options} defaultValue="day" size="sm" />
        <XhToggleGroupRoot collection={options} defaultValue="week" />
        <XhToggleGroupRoot collection={options} defaultValue="month" size="lg" />
      </div>

      <div style={{ display: "flex" }}>
        <XhToggleGroupRoot collection={aligns} defaultValue="center" />
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-6)">
  <div style="display: grid; gap: var(--xh-space-3); justify-items: start">
    <xh-toggle-group default-value="week" variant="solid">
      <div data-xh-part="root">
        <button data-xh-part="item" value="day">日</button>
        <button data-xh-part="item" value="week">周</button>
        <button data-xh-part="item" value="month">月</button>
      </div>
    </xh-toggle-group>
    <xh-toggle-group default-value="week" variant="subtle">
      <div data-xh-part="root">
        <button data-xh-part="item" value="day">日</button>
        <button data-xh-part="item" value="week">周</button>
        <button data-xh-part="item" value="month">月</button>
      </div>
    </xh-toggle-group>
    <xh-toggle-group default-value="week" variant="outline">
      <div data-xh-part="root">
        <button data-xh-part="item" value="day">日</button>
        <button data-xh-part="item" value="week">周</button>
        <button data-xh-part="item" value="month">月</button>
      </div>
    </xh-toggle-group>
    <xh-toggle-group default-value="week" variant="ghost">
      <div data-xh-part="root">
        <button data-xh-part="item" value="day">日</button>
        <button data-xh-part="item" value="week">周</button>
        <button data-xh-part="item" value="month">月</button>
      </div>
    </xh-toggle-group>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-3)">
    <xh-toggle-group default-value="day" size="sm">
      <div data-xh-part="root">
        <button data-xh-part="item" value="day">日</button>
        <button data-xh-part="item" value="week">周</button>
        <button data-xh-part="item" value="month">月</button>
      </div>
    </xh-toggle-group>
    <xh-toggle-group default-value="week">
      <div data-xh-part="root">
        <button data-xh-part="item" value="day">日</button>
        <button data-xh-part="item" value="week">周</button>
        <button data-xh-part="item" value="month">月</button>
      </div>
    </xh-toggle-group>
    <xh-toggle-group default-value="month" size="lg">
      <div data-xh-part="root">
        <button data-xh-part="item" value="day">日</button>
        <button data-xh-part="item" value="week">周</button>
        <button data-xh-part="item" value="month">月</button>
      </div>
    </xh-toggle-group>
  </div>

  <div style="display: flex">
    <xh-toggle-group default-value="center">
      <div data-xh-part="root">
        <button data-xh-part="item" value="left">左对齐</button>
        <button data-xh-part="item" value="center" aria-disabled="true">居中</button>
        <button data-xh-part="item" value="right">右对齐</button>
      </div>
    </xh-toggle-group>
  </div>
</div>
```

### 方向

水平或垂直排列

```vue
<script setup lang="ts">
import { XhToggleGroupRoot } from "@xihan-ui/vue";

const options = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
];
</script>

<template>
  <XhToggleGroupRoot :collection="options" default-value="day" />
  <XhToggleGroupRoot :collection="options" default-value="day" orientation="vertical" />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhToggleGroupRoot } from "@xihan-ui/react";

const options = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
];

export default function Demo(): ReactNode {
  return (
    <>
      <XhToggleGroupRoot collection={options} defaultValue="day" />
      <XhToggleGroupRoot collection={options} defaultValue="day" orientation="vertical" />
    </>
  );
}
```

```html
<xh-toggle-group default-value="day">
  <div data-xh-part="root">
    <button data-xh-part="item" value="day">日</button>
    <button data-xh-part="item" value="week">周</button>
    <button data-xh-part="item" value="month">月</button>
  </div>
</xh-toggle-group>
<xh-toggle-group default-value="day" orientation="vertical">
  <div data-xh-part="root">
    <button data-xh-part="item" value="day">日</button>
    <button data-xh-part="item" value="week">周</button>
    <button data-xh-part="item" value="month">月</button>
  </div>
</xh-toggle-group>
```

### 宽度充满

选项等分可用宽度

```vue
<script setup lang="ts">
import { XhToggleGroupRoot } from "@xihan-ui/vue";

const options = [
  { value: "list", label: "列表" },
  { value: "grid", label: "网格" },
  { value: "board", label: "看板" },
];
</script>

<template>
  <div style="inline-size: min(100%, 360px)">
    <XhToggleGroupRoot :collection="options" default-value="list" full-width />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhToggleGroupRoot } from "@xihan-ui/react";

const options = [
  { value: "list", label: "列表" },
  { value: "grid", label: "网格" },
  { value: "board", label: "看板" },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ inlineSize: "min(100%, 360px)" }}>
      <XhToggleGroupRoot collection={options} defaultValue="list" fullWidth />
    </div>
  );
}
```

```html
<div style="inline-size: min(100%, 360px)">
  <xh-toggle-group default-value="list" full-width>
    <div data-xh-part="root">
      <button data-xh-part="item" value="list">列表</button>
      <button data-xh-part="item" value="grid">网格</button>
      <button data-xh-part="item" value="board">看板</button>
    </div>
  </xh-toggle-group>
</div>
```

### 无分隔线

split 设为 false，段与段之间不画分隔线

```vue
<script setup lang="ts">
import { BoldIcon, ItalicIcon, UnderlineIcon } from "@xihan-ui/icons";
import { XhIcon, XhToggleGroupItem, XhToggleGroupRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhToggleGroupRoot :default-value="['bold']" :split="false" multiple>
    <XhToggleGroupItem value="bold" aria-label="粗体"><XhIcon :icon="BoldIcon" /></XhToggleGroupItem>
    <XhToggleGroupItem value="italic" aria-label="斜体"><XhIcon :icon="ItalicIcon" /></XhToggleGroupItem>
    <XhToggleGroupItem value="underline" aria-label="下划线"><XhIcon :icon="UnderlineIcon" /></XhToggleGroupItem>
  </XhToggleGroupRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { BoldIcon, ItalicIcon, UnderlineIcon } from "@xihan-ui/icons";
import { XhIcon, XhToggleGroupItem, XhToggleGroupRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhToggleGroupRoot defaultValue={["bold"]} split={false} multiple>
      <XhToggleGroupItem value="bold" aria-label="粗体">
        <XhIcon icon={BoldIcon} />
      </XhToggleGroupItem>
      <XhToggleGroupItem value="italic" aria-label="斜体">
        <XhIcon icon={ItalicIcon} />
      </XhToggleGroupItem>
      <XhToggleGroupItem value="underline" aria-label="下划线">
        <XhIcon icon={UnderlineIcon} />
      </XhToggleGroupItem>
    </XhToggleGroupRoot>
  );
}
```

```html
<xh-toggle-group default-value="bold" split="false" multiple>
  <div data-xh-part="root">
    <button data-xh-part="item" value="bold" aria-label="粗体"><strong>B</strong></button>
    <button data-xh-part="item" value="italic" aria-label="斜体"><em>I</em></button>
    <button data-xh-part="item" value="underline" aria-label="下划线"><u>U</u></button>
  </div>
</xh-toggle-group>
```

## 设计指引

### 何时使用

- 在少量选项之间切换视图或显示方式。
- 同时启用多个格式或工具状态。

### 何时不用

- 选项较多或需要搜索时，使用[选择器](./select)。
- 选项需要完整表单标签时，使用[单选组](./radio-group)；选的是一个随表单提交的值、要画成分段轨道时，使用单选组的 `variant="segmented"`。
- 各项只执行操作时，使用[按钮组](./button-group)。
- 需要面板关联时，使用[标签页](./tabs)。

### 相近组件

- [单选组](./radio-group)：只能单选，方向键移到哪项就选中哪项（APG 单选组模式），条目可带说明（`item-description`），有 list、card、segmented 三种形态，而切换按钮组的方向键只移动焦点，按 Space 或 Enter 才改选中，并且支持多选；在表单里选一个值、选项需要说明文字时选它。
- [按钮组](./button-group)：外形同样连成一体，但每段只是触发动作的普通按钮，没有选中态，也不随表单提交；各段是动作而不是选项时选它。
- [标签页](./tabs)：每个标签用 `aria-controls` 关联一块 `tabpanel`，选中即换面板，而切换按钮组只改一个值，显示什么由宿主决定；切换的是同一区域里的几块内容面板时选它。

### 特性

- 支持单选和多选模式。
- 支持受控和非受控状态。
- 默认在相邻条目之间显示分隔线，可通过 `split=false` 关闭。
- 值可以是数字、对象等任意类型，规则同[选择器](./select#特性)；形状随 `multiple`：写了时是数组，没写时是一个值或 `null`，单选却绑数组编译即报错。

### 组合

- 每一项就是一个[切换按钮](./toggle)；放入[工具栏](./toolbar)与其他按钮组成一排。

### 最佳实践

- 每组使用二到五个简短选项。
- 同组条目应保持相近宽度。
- 必须保留一个选中项时把 `allowEmpty` 设为 false。
- 关闭 `rovingFocus` 时，提供其他组内导航方式。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-toggle-group>` |
| Vue / React 组件 | `XhToggleGroupHiddenInput` `XhToggleGroupItem` `XhToggleGroupRoot` |
| Vue 组合式函数 | `useToggleGroup` |
| 状态机 | `toggleGroupMachine` |
| 皮肤 | `@xihan-ui/styles/toggle-group.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `collection` | `ToggleGroupNode<V>[]` |  | 条目数据，显示文本与禁用的事实源。提供后条目部件只需声明 value。 未提供时回到文本与禁用都写在条目部件上的方式。 |
| `valueKey` | `SelectionValueKey<V>` |  | 对象值怎样取键：字段名或取值函数。同一个选项每次都是新对象（接口刚取回来）时给它； 不给时按对象身份认。值不是对象时用不着。键也是条目的 data-value 与随表单提交的值。 |
| `value` | `ToggleGroupValue<V>` |  | 选中值。提供即受控：内部不再自行修改，只发 onValueChange。 |
| `defaultValue` | `ToggleGroupValue<V>` |  |  |
| `multiple` | `boolean` |  | 允许多项同时选中；false 时选中一项即替换其余。 |
| `ariaLabel` | `string` |  | 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上。 放进字段（字段接线）或渲染了 label 部件时名字以它们为准，aria-labelledby 盖过它。 |
| `disabled` | `boolean` |  | 整组禁用：条目全部 aria-disabled，点击与方向键都不生效。 |
| `readOnly` | `boolean` |  | 只读：条目仍可聚焦、方向键照常走，点击与 Space / Enter 不改选中，也不进按压面。 |
| `invalid` | `boolean` |  | 校验失败标注：单选组写 aria-invalid；多选是 role=group，只写 data-invalid。 |
| `required` | `boolean` |  | 必填：单选组写 aria-required，表单影子写原生 required；多选只写 data-required 与原生 required。 |
| `allowEmpty` | `boolean` |  | 允许清空值，默认 true（可以点击为无选中）。写 false 时单选模式下点击当前选中项不再取消它， 多选模式下不可移除最后一个。 |
| `variant` | `ActionVariant` |  | 形态：solid / subtle / outline / ghost，决定段的底色与描边使用方式。 |
| `tone` | `Tone` |  | 颜色：brand / neutral / success / warning / danger / info。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。 |
| `fullWidth` | `boolean` |  | 撑满行宽：整组占满可用宽度，每段等分剩余空间。 |
| `split` | `boolean` |  | 是否自动在相邻条目之间插入分隔线，默认 true。 |
| `name` | `string` |  | 表单字段名。提供后隐藏输入才带 name 并参与提交。 |
| `orientation` | `Orientation` |  | 视觉排布，默认 horizontal。方向键接受的轴与它无关（四个方向键恒响应）。 |
| `dir` | `Direction` |  | 文字方向，默认 ltr；只改写左右方向键的语义，上下键与之无关。 |
| `loop` | `boolean` |  | 方向键到达末尾是否回绕，默认 true。 |
| `rovingFocus` | `boolean` |  | roving tabindex，默认开启：整组只占一个 Tab 位，组内依靠方向键移动。 关闭后每个条目自成一个 Tab 停靠点，方向键不再接管。 |
| `onValueChange` | `(details: ToggleGroupValueChangeDetails<V>) => void` |  | value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 |

### ToggleGroupNode

`collection` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `V` | 是 |  |
| `label` | `string` |  | 展示文本；默认回退为值（不是字符串的值退回它的键）。 |
| `disabled` | `boolean` |  | 条目禁用：方向键跳过它，但它仍可聚焦、仍是导航起点。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `value-change` | `ToggleGroupValueChangeDetails` | 选中值变化；detail 为 `{ value: 值 \| 值[] \| null }`（形态随 multiple 决定），值是 value / collection 里交进来的原值（字符串、数字或对象） |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhToggleGroupRoot` | `default` | — |  |
| `XhToggleGroupRoot` | `item` | `ToggleGroupNodeMeta<V>` | 每个条目的内容；不写时用数据里的 label。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhToggleGroupItem` | `value` | `unknown` | 是 | 条目代表的值，与根上的值同类型：字符串、数字或对象。 |
| `XhToggleGroupItem` | `disabled` | `boolean` |  | 默认交给 connect 查询 collection，写死 false 会覆盖数据中的禁用。 |
| `XhToggleGroupRoot` | `renderItem` | `(node: ToggleGroupNodeMeta<V>) => ReactNode` |  | 每个条目的自定义内容；未提供时使用 collection 中的 label。 |
| `XhToggleGroupRoot` | `children` | `ReactNode` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `item` | 'on' \| 'off' |

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`VALUE.SET` · `ITEM.TOGGLE` · `ITEM.FOCUS` · `GROUP.BLUR` · `FORM.RESET` · `PRESS.START` · `PRESS.END`

**判据**：`canPress` · `canToggle`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `value` | `V[]` | 当前选中集合，恒为数组（单选时长度 ≤ 1）。 |
| `collection` | `readonly ToggleGroupNodeMeta<V>[]` | 由 collection 推导的条目元信息，按数据顺序排列；未提供 collection 时为空数组。 |
| `focusedValue` | `V \| null` | 焦点在组外时为 null。 |
| `multiple` | `boolean` |  |
| `disabled` | `boolean` |  |
| `readOnly` | `boolean` |  |
| `invalid` | `boolean` |  |
| `required` | `boolean` |  |
| `orientation` | `Orientation` |  |
| `split` | `boolean` |  |
| `isSelected` | `(value: V) => boolean` |  |
| `setValue` | `(next: ToggleGroupValue<V>) => void` | 传单值 / 数组 / null 均可，内部按 multiple 归一。 |
| `getRootProps` | `() => T['element']` |  |
| `getItemProps` | `(props: ToggleGroupItemProps<V>) => T['button']` |  |
| `getHiddenInputProps` | `() => T['input']` | 表单出口：整组只有一份，提交的即当前选中值。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[工具栏（Toolbar）模式](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/#keyboardinteraction)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | rovingFocus 开启（默认） | 整组只占一个 Tab 位：焦点落到锚点条目，无锚点时先落容器再由它转投 |
| `ArrowRight` / `ArrowDown` | focus in group, 组未禁用且 rovingFocus 开启 | 焦点移到下一个可停留条目（禁用项跳过、尽头按 loop 回绕），不改选中；dir=rtl 时改由 ArrowLeft 承担 |
| `ArrowLeft` / `ArrowUp` | focus in group, 组未禁用且 rovingFocus 开启 | 焦点移到上一个可停留条目，不改选中；dir=rtl 时改由 ArrowRight 承担 |
| `Home` | focus in group, 组未禁用且 rovingFocus 开启 | 焦点移到首个可停留条目 |
| `End` | focus in group, 组未禁用且 rovingFocus 开启 | 焦点移到末个可停留条目 |
| `Enter` / `Space` | focus on item, 条目未禁用 | 切换该条目；条目是原生 button，这两个键由平台翻成 click |
| `Enter` / `Space` | held on item, 条目未禁用且组未禁用 | 按住期间该条目投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下，按住途中整组转入禁用也撤下。开关态与按压互相独立，切换照旧由平台把这一次按键翻成 click |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-invalid` | 'true' \| 'false'（条件成立时才出现） |
| `root` | `aria-label` | props.ariaLabel |
| `root` | `aria-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |
| `root` | `aria-readonly` | 'true' \| 'false'（条件成立时才出现） |
| `root` | `aria-required` | 'true' \| 'false'（条件成立时才出现） |
| `root` | `role` | 'group' \| 'radiogroup' |
| `item` | `aria-checked` | 'true' \| 'false'（条件成立时才出现） |
| `item` | `aria-disabled` | 'true' \| 'false' |
| `item` | `aria-pressed` | 'true' \| 'false'（条件成立时才出现） |
| `item` | `role` | 'radio'（条件成立时才出现） |
| `hidden-input` | `aria-hidden` | 'true' |

## 样式参考

### 皮肤

`@xihan-ui/styles/toggle-group.css` 按 `[data-scope="toggle-group"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-toggle-group` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-disabled` | ''（条件成立时才出现） |
| `root` | `data-full-width` | ''（条件成立时才出现） |
| `root` | `data-invalid` | ''（条件成立时才出现） |
| `root` | `data-orientation` | 'horizontal' \| 'vertical' |
| `root` | `data-readonly` | ''（条件成立时才出现） |
| `root` | `data-required` | ''（条件成立时才出现） |
| `root` | `data-size` | props.size |
| `root` | `data-tone` | props.tone |
| `root` | `data-variant` | props.variant |
| `item` | `data-disabled` | ''（条件成立时才出现） |
| `item` | `data-invalid` | ''（条件成立时才出现） |
| `item` | `data-pressed` | ''（条件成立时才出现） |
| `item` | `data-readonly` | ''（条件成立时才出现） |
| `item` | `data-state` | 'on' \| 'off' |
| `item` | `data-xh-action-control` | '' |
| `item` | `data-xh-action-display` | 'always' |
| `item` | `data-xh-action-profile` | 'text' |
| `item` | `data-xh-action-size` | props.size |
| `item` | `data-xh-action-variant` | props.variant |
| `hidden-input` | `data-xh-visually-hidden` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-toggle-group-border-invalid` | `root` | `border` | `invalid` | `--xh-border-invalid` | toggle-group 的 root 部件 border 覆盖槽。 |
| `--xh-toggle-group-item-bg` | `item` | `--xh-ink-surface`<br>`background-color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`readonly`<br>`xh-ink-surface` | `--xh-_toggle-group-item-bg` | toggle-group 的 item 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-toggle-group-item-bg-disabled` | `item` | `--xh-ink-surface`<br>`background-color` | `disabled`<br>`xh-ink-surface` | `--xh-bg-subtle` | toggle-group 的 item 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-toggle-group-item-bg-hover` | `item` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_toggle-group-item-bg-hover` | toggle-group 的 item 部件 background-color 覆盖槽。 |
| `--xh-toggle-group-item-bg-on` | `item` | `--xh-ink-surface`<br>`background-color` | `disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`readonly`<br>`state=on`<br>`xh-ink-surface` | `--xh-_toggle-group-item-bg-on` | toggle-group 的 item 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-toggle-group-item-bg-on-disabled` | `item` | `--xh-ink-surface`<br>`background-color` | `disabled`<br>`state=on`<br>`xh-ink-surface` | `--xh-_toggle-group-item-bg-on` | toggle-group 的 item 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-toggle-group-item-bg-on-hover` | `item` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`state=on` | `--xh-_toggle-group-item-bg-on-hover` | toggle-group 的 item 部件 background-color 覆盖槽。 |
| `--xh-toggle-group-item-bg-on-pressed` | `item` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`state=on` | `--xh-_toggle-group-item-bg-on-active` | toggle-group 的 item 部件 background-color 覆盖槽。 |
| `--xh-toggle-group-item-bg-pressed` | `item` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_toggle-group-item-bg-active` | toggle-group 的 item 部件 background-color 覆盖槽。 |
| `--xh-toggle-group-item-border` | `item` | `border`<br>`border-color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_toggle-group-item-border` | toggle-group 的 item 部件 border、border-color 覆盖槽。 |
| `--xh-toggle-group-item-border-disabled` | `item` | `border-color` | `disabled` | `--xh-border-subtle` | toggle-group 的 item 部件 border-color 覆盖槽。 |
| `--xh-toggle-group-item-border-on` | `item` | `border`<br>`border-color` | `disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`state=on` | `--xh-_toggle-group-item-border-on` | toggle-group 的 item 部件 border、border-color 覆盖槽。 |
| `--xh-toggle-group-item-border-on-disabled` | `item` | `border-color` | `disabled`<br>`state=on` | `--xh-_toggle-group-item-border-on` | toggle-group 的 item 部件 border-color 覆盖槽。 |
| `--xh-toggle-group-item-fg` | `item` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_toggle-group-item-fg` | toggle-group 的 item 部件 color 覆盖槽。 |
| `--xh-toggle-group-item-fg-disabled` | `item` | `color` | `disabled` | `--xh-fg-disabled` | toggle-group 的 item 部件 color 覆盖槽。 |
| `--xh-toggle-group-item-fg-on` | `item` | `color` | `disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`state=on` | `--xh-_toggle-group-item-fg-on` | toggle-group 的 item 部件 color 覆盖槽。 |
| `--xh-toggle-group-item-fg-on-disabled` | `item` | `color` | `disabled`<br>`state=on` | `--xh-_toggle-group-item-fg-on` | toggle-group 的 item 部件 color 覆盖槽。 |
| `--xh-toggle-group-item-font-size` | `item` | `font-size` | `default` | `--xh-_toggle-group-font-size` | toggle-group 的 item 部件 font-size 覆盖槽。 |
| `--xh-toggle-group-item-font-weight` | `item` | `font-weight` | `default` | `--xh-text-label-weight` | toggle-group 的 item 部件 font-weight 覆盖槽。 |
| `--xh-toggle-group-item-gap` | `item` | `gap` | `default` | `--xh-_toggle-group-gap` | toggle-group 的 item 部件 gap 覆盖槽。 |
| `--xh-toggle-group-item-h` | `item` | `block-size` | `default` | `--xh-_toggle-group-h` | toggle-group 的 item 部件 block-size 覆盖槽。 |
| `--xh-toggle-group-item-px` | `item` | `padding-inline` | `default` | `--xh-_toggle-group-px` | toggle-group 的 item 部件 padding-inline 覆盖槽。 |
| `--xh-toggle-group-item-radius` | `item`<br>`root` | `border-end-end-radius`<br>`border-end-start-radius`<br>`border-radius`<br>`border-start-end-radius`<br>`border-start-start-radius` | `first-child`<br>`first-of-type`<br>`invalid`<br>`last-child`<br>`last-of-type`<br>`orientation=horizontal`<br>`orientation=vertical`<br>`variant=outline` | `--xh-shape-control` | toggle-group 的 item、root 部件 border-end-end-radius、border-end-start-radius、border-radius、border-start-end-radius、border-start-start-radius 覆盖槽。 |
| `--xh-toggle-group-item-shadow` | `item`<br>`root` | `box-shadow` | `disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`is(:hover, [data-loading])`<br>`is(:not([data-variant])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`state=on`<br>`variant`<br>`variant=solid` | `--xh-_toggle-group-item-highlight-on`<br>`--xh-ring-width` | toggle-group 的 item、root 部件 box-shadow 覆盖槽。 |
| `--xh-toggle-group-outline-border` | `root` | `border` | `variant=outline` | `--xh-_tone-border-control` | toggle-group 的 root 部件 border 覆盖槽。 |
| `--xh-toggle-group-separator-bg` | `root` | `background` | `xh-toggle-group-separator` | `--xh-fg-default` | toggle-group 的 root 部件 background 覆盖槽。 |
| `--xh-toggle-group-separator-bg-disabled` | `root` | `background` | `disabled`<br>`xh-toggle-group-separator` | `--xh-toggle-group-separator-color-disabled` | toggle-group 的 root 部件 background 覆盖槽。 |
| `--xh-toggle-group-separator-color-disabled` | `root` | `background` | `disabled`<br>`xh-toggle-group-separator` | `--xh-border-subtle` | toggle-group 的 root 部件 background 覆盖槽。 |
| `--xh-toggle-group-separator-opacity` | `root` | `opacity` | `xh-toggle-group-separator` | `--xh-control-separator-opacity` | toggle-group 的 root 部件 opacity 覆盖槽。 |
| `--xh-toggle-group-separator-opacity-disabled` | `root` | `opacity` | `disabled`<br>`xh-toggle-group-separator` | `--xh-control-separator-disabled-opacity` | toggle-group 的 root 部件 opacity 覆盖槽。 |
| `--xh-toggle-group-separator-radius` | `root` | `border-radius` | `xh-toggle-group-separator` | `--xh-shape-pill` | toggle-group 的 root 部件 border-radius 覆盖槽。 |
| `--xh-toggle-group-separator-size` | `root` | `block-size`<br>`inline-size` | `orientation=horizontal`<br>`orientation=vertical`<br>`xh-toggle-group-separator` | `--xh-_group-separator-size` | toggle-group 的 root 部件 block-size、inline-size 覆盖槽。 |
| `--xh-toggle-group-separator-thickness` | `root` | `block-size`<br>`inline-size`<br>`margin-block-start`<br>`margin-inline-start` | `orientation=horizontal`<br>`orientation=vertical`<br>`xh-toggle-group-separator` | `--xh-stroke-thin` | toggle-group 的 root 部件 block-size、inline-size、margin-block-start、margin-inline-start 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态（见[动效规范](../design/motion#角色)）。

`opacity` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
