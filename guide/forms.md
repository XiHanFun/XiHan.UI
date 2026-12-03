来源：https://ui.docs.xihanfun.com/guide/forms

# 表单参与与重置

本页讲库内录入控件怎样像原生输入框一样参与 `<form>`：随表单提交、随表单重置、接入 `XhFormRoot` 的值表，以及在字段里拿到正确的标签与名称。

## 概念

### 为什么需要这一层

浏览器只认原生表单控件。`<form>` 提交时，它收集表单里带 `name` 的 `input`、`select`、`textarea`；表单重置时，它让这些控件回到各自的默认值。

复合控件（开关、评分、下拉、日期选择器……）的值保存在自己的[状态机](/guide/machine)里，浏览器看不见，所以默认既不会被提交，也不会被重置。库用两件事把它们接回原生表单：

- **表单影子**：给了 `name` 才渲染的原生输入，把状态机里的值写成浏览器能收集的形态。
- **重置桥**：监听所属表单的 `reset` 事件，转成状态机里的一次重置。

> 图：提交时值从状态机经影子输入交给浏览器；重置时浏览器的 reset 事件经重置桥回到状态机，受控与非受控分两条路落地

此外，`XhFormRoot` 自己维护一张值表。控件放进它的字段组后，按字段名直接读写这张表，不需要再手动接值。

### 怎么选

| 做法 | 适合 | 代价 | 建议 |
| --- | --- | --- | --- |
| 原生 `<form>` + 控件的 `name` | 传统表单提交、服务端渲染页面、渐进增强 | 值都是字符串，校验要自己做或交给原生约束 | 页面已经是原生表单，或者提交走浏览器默认行为 |
| `XhFormRoot` + 字段组 | 中后台的录入与编辑页，需要校验、错误汇总、提交在途 | 值表与校验都在 JavaScript 里 | 大多数业务表单的首选 |
| 每个控件各自受控 | 字段之间强联动、值来自全局状态 | 每个控件都要接值和回调，重置也要自己处理 | 只在确实需要逐个控制时使用 |

三种做法可以叠加：在 `XhFormRoot` 里的控件同样可以写 `name`，参与原生提交。

## 快速开始

给控件写上 `name`，它就和原生输入框一样随表单提交、随表单重置：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { XhSwitch } from "@xihan-ui/vue";
</script>

<template>
  <form>
    <label><XhSwitch name="notify" default-checked /> 接收通知</label>
    <button type="reset">重置</button>
    <button type="submit">提交</button>
  </form>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { XhSwitch } from "@xihan-ui/react";

export default function Settings(): ReactNode {
  return (
    <form>
      <label>
        <XhSwitch name="notify" defaultChecked />
        接收通知
      </label>
      <button type="reset">重置</button>
      <button type="submit">提交</button>
    </form>
  );
}
```

```html [Web Components]
<form>
  <label>
    <!-- 不写子节点时由元素生成标准结构；给了 name 才带上影子输入 -->
    <xh-switch name="notify" default-checked></xh-switch>
    接收通知
  </label>
  <button type="reset">重置</button>
  <button type="submit">提交</button>
</form>
```

:::

开着时提交 `notify=on`，关着时整个字段不进 `FormData`，与原生复选框一致。`value` 可以替换默认的 `on`：例如 `<XhSwitch name="theme" value="dark" />` 提交 `theme=dark`。

下面的示例在提交时列出 `FormData` 收到的字段：

```vue
<script setup lang="ts">
import { XhButton, XhSwitch } from "@xihan-ui/vue";
import { ref } from "vue";

const submitted = ref("");

function onSubmit(event: Event) {
  const data = new FormData(event.target as HTMLFormElement);
  const keys = [...data.entries()].map(([k, v]) => `${k}=${v}`);
  submitted.value = keys.length ? keys.join("  ") : "（一个字段都没提交）";
}
</script>

<template>
  <form style="display: grid; gap: 12px" @submit.prevent="onSubmit">
    <label><XhSwitch name="notify" default-checked /> 接收通知（开着，提交 notify=on）</label>
    <label><XhSwitch name="beta" /> 加入内测（没开就整条不进 FormData）</label>
    <!-- value 换掉默认的 on -->
    <label><XhSwitch name="theme" value="dark" default-checked /> 深色主题（提交 theme=dark）</label>

    <div>
      <XhButton type="submit" size="sm">提交</XhButton>
    </div>
  </form>

  <span data-demo-output>表单收到：{{ submitted || "（尚未提交）" }}</span>
</template>
```

```tsx
import type { FormEvent, ReactNode } from "react";
import { XhButton, XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [submitted, setSubmitted] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const keys = [...data.entries()].map(([k, v]) => `${k}=${v}`);
    setSubmitted(keys.length ? keys.join("  ") : "（一个字段都没提交）");
  }

  return (
    <>
      <form style={{ display: "grid", gap: "12px" }} onSubmit={onSubmit}>
        <label>
          <XhSwitch name="notify" defaultChecked />
          {" 接收通知（开着，提交 notify=on）"}
        </label>
        <label>
          <XhSwitch name="beta" />
          {" 加入内测（没开就整条不进 FormData）"}
        </label>
        {/* value 换掉默认的 on */}
        <label>
          <XhSwitch name="theme" value="dark" defaultChecked />
          {" 深色主题（提交 theme=dark）"}
        </label>

        <div>
          <XhButton type="submit" size="sm">提交</XhButton>
        </div>
      </form>

      <span data-demo-output>{`表单收到：${submitted || "（尚未提交）"}`}</span>
    </>
  );
}
```

```html
<form id="switch-form" style="display: grid; gap: 12px">
  <label>
    <xh-switch name="notify" default-checked>
      <button data-xh-part="root">
        <span data-xh-part="thumb"></span>
        <input data-xh-part="hidden-input" />
      </button>
    </xh-switch>
    接收通知（开着，提交 notify=on）
  </label>
  <label>
    <xh-switch name="beta">
      <button data-xh-part="root">
        <span data-xh-part="thumb"></span>
        <input data-xh-part="hidden-input" />
      </button>
    </xh-switch>
    加入内测（没开就整条不进 FormData）
  </label>
  <!-- value 换掉默认的 on -->
  <label>
    <xh-switch name="theme" value="dark" default-checked>
      <button data-xh-part="root">
        <span data-xh-part="thumb"></span>
        <input data-xh-part="hidden-input" />
      </button>
    </xh-switch>
    深色主题（提交 theme=dark）
  </label>

  <div>
    <xh-button type="submit" size="sm">
      <button data-xh-part="root">提交</button>
    </xh-button>
  </div>
</form>

<span id="switch-form-result" data-demo-output>表单收到：（尚未提交）</span>

<script type="module">
  // 提交时把 FormData 里收到的字段列出来
  const form = document.getElementById("switch-form");
  const result = document.getElementById("switch-form-result");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const fields = [...new FormData(form).entries()].map(([k, v]) => `${k}=${v}`);
    result.textContent = `表单收到：${fields.length ? fields.join("  ") : "（一个字段都没提交）"}`;
  });
</script>
```

## 表单影子

只有提供了 `name` 才会生成影子。未提供时整个组件不参与提交，DOM 也保持不变。

不同组件的值形状不同，影子的形态也不同：

| 形态 | 组件 | 说明 |
| --- | --- | --- |
| 一个 `type=hidden` 输入 | checkbox、switch、color-field、color-slider、date-field、number-field、pin-input、time-field、image-cropper、tags-input | tags-input 用第一个分隔符把多个值拼成一串 |
| 一个视觉隐藏的文本输入 | rating、tag-group、toggle-group、signature-pad、color-picker | 用文本输入而不是 hidden，原生 `required` 才能拦住提交。tag-group 与 toggle-group 的多个值按逗号拼接，signature-pad 提交 SVG 字符串 |
| 每个值一个同名输入 | combobox、tree-select、cascader、transfer、date-picker、time-picker、多选的 color-picker、slider（每个滑块一个） | 与原生多选一样，后端按同名多值读取。值为空且必填时，combobox、cascader、tree-select、transfer 改用一个视觉隐藏的必填文本输入 |
| 起止两个输入 | date-range-picker、time-range-picker | 起点用 `name`，终点用 `endName`；不给 `endName` 时终点不提交 |
| 每个选项一个原生 checkbox 或 radio | checkbox-group、radio-group、color-swatch-picker | 与原生选项组同构，靠 `checked` 表达选中；color-swatch-picker 的 radio 带 `inert`，不进入 Tab 序列 |
| 隐藏的 `<select>` | select | 多选时直接开启原生 `multiple` |
| `type=file` | file-upload | 浏览器按文件提交 |
| 原生输入自己带 `name` | text-field、password-input、mention、editable、expression-input | 控件本身就是原生输入，不需要影子 |

field-array 的 `name` 是 `XhFormRoot` 值表里的路径（`FormPath`），只用于表单值表，不生成影子。

勾选类控件的语义与原生一致：

- 未勾选时整个字段不进入 `FormData`，而不是提交空值。
- checkbox 的半选（`indeterminate`）按未勾选处理。在原生控件里半选也只是外观，是否提交由 `checked` 决定。

### 影子节点从哪里来

- **Vue 与 React**：
  - 单体控件（checkbox、switch）由组件自己渲染影子，给了 `name` 才有这个节点。
  - 有子部件的组件由作者写出对应部件，例如 `<XhComboboxHiddenInput />`。
- **Web Components**：
  - 元素生成标准结构时，给了 `name` 就一并生成影子节点。
  - 作者手写结构时，写一个 `data-xh-part="hidden-input"` 的原生 `input` 作为锚点。需要多个影子时，元素会照着它在旁边克隆出其余几个。

::: tip 为什么 `type=hidden` 可以放进 `<button>`
checkbox 与 switch 的根是 `<button>`，而 HTML 的内容模型禁止 button 含有交互内容后代。`<input type="hidden">` 不在此列：规范中 input 只有在「type 属性不处于 Hidden 状态时」才算交互内容，所以这种嵌套是合法的。
:::

## 表单重置

带 `name` 的组件都响应表单重置。点击 `<button type="reset">` 或调用 `form.reset()` 时，它们各自回到自己的默认值，和旁边的原生输入框一样：

::: code-group

```vue [Vue]
<template>
  <form>
    <XhRadioGroupRoot name="plan" default-value="standard">
      …
    </XhRadioGroupRoot>
    <XhRatingRoot name="score" :default-value="3">
      …
    </XhRatingRoot>
    <button type="reset">重置</button>
  </form>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { XhRadioGroupRoot, XhRatingRoot } from "@xihan-ui/react";

export function PlanForm(): ReactNode {
  return (
    <form>
      <XhRadioGroupRoot name="plan" defaultValue="standard">…</XhRadioGroupRoot>
      <XhRatingRoot name="score" defaultValue={3}>…</XhRatingRoot>
      <button type="reset">重置</button>
    </form>
  );
}
```

```html [Web Components]
<form>
  <xh-radio-group name="plan" default-value="standard">…</xh-radio-group>
  <xh-rating name="score" default-value="3">…</xh-rating>
  <button type="reset">重置</button>
</form>
```

:::

### 重置落到哪里

- **非受控组件**：回到当前的 `defaultValue`。落点按重置那一刻的 props 计算，而不是挂载时记下的值。宿主更换了 `defaultValue`（例如切换去编辑另一条记录），重置就回到新的默认值，与原生 `reset()` 回到当前 default 一致。
- **受控组件**：组件不自己改状态，只调用一次 `onValueChange`（或 `onCheckedChange`），由宿主决定是否写回。

::: warning 受控组件要响应重置，必须显式传 `defaultValue`
受控且没写 `defaultValue` 时，组件对重置不做任何动作，也不发出任何回调。

原因是组件的「空值」各不相同：radio-group 是 `null`，rating 是 `0`，tags-input 是空数组。如果在没有默认值时把空值当作默认值发给宿主，重置就变成了清空数据。
:::

### 什么时候不动作

- **重置被拦截时。** 表单侧调用了 `event.preventDefault()`，同一表单里的原生控件也不会还原；组件这时如果单方面还原，就会出现一半还原一半没还原。
- **不属于这个表单时。** 归属在事件发生时计算，嵌套或相邻的表单不会互相影响。

### 怎样认定所属表单

- 声明了 `form` 属性的组件，先按这个 ID 在组件所在的 Document 或 ShadowRoot 里查找表单；没声明时，才关联最近的祖先表单。
- 声明了 `form` 但 ID 为空、找不到、或找到的不是表单时，不再关联其他表单。
- 关联在重置发生时才读取，所以目标表单晚于组件创建、或者 `form` 属性后来改了，都不需要重新挂载组件。
- 监听挂在组件所在的根节点上，而不是挂在 `<form>` 上：表单可能被条件渲染替换，组件也可能被移动。
- 表单按事件目标的原生元素品牌与节点名识别，不依赖顶层的 `HTMLFormElement` 构造器。组件与表单位于 iframe 中，或表单从另一个 Window 收养进当前 Document，都照常工作；普通元素派发的同名事件不会被当成表单重置。

以下三种情形不需要特别处理：

- 组件不在任何表单内：归属判定不命中，什么也不做。
- 服务端渲染：没有 DOM，不挂载监听。
- 作者没写影子输入：重置桥的锚点是组件根节点，不依赖影子输入。

## 放进表单字段组

库内的录入控件放进 `XhFormFieldGroup` 后，按字段组的 `name` 读写 `XhFormRoot` 的值表，不必再接 `v-model`、`value` / `onValueChange`，也不必监听 `value-change` 后回写。Web Components 写成 `data-xh-part="field-group"` 的节点：

::: code-group

```vue [Vue]
<template>
  <XhFormRoot :default-values="{ title: '', notify: true }">
    <XhFormFieldGroup name="title">
      <XhTextFieldRoot placeholder="一句话说清现象" />
    </XhFormFieldGroup>
    <XhFormFieldGroup name="notify">
      <XhSwitch aria-label="接收通知" />
    </XhFormFieldGroup>
  </XhFormRoot>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { XhFormFieldGroup, XhFormRoot, XhSwitch, XhTextFieldRoot } from "@xihan-ui/react";

export function IssueForm(): ReactNode {
  return (
    <XhFormRoot defaultValues={{ title: "", notify: true }}>
      <XhFormFieldGroup name="title">
        <XhTextFieldRoot placeholder="一句话说清现象" />
      </XhFormFieldGroup>
      <XhFormFieldGroup name="notify">
        <XhSwitch ariaLabel="接收通知" />
      </XhFormFieldGroup>
    </XhFormRoot>
  );
}
```

```html [Web Components]
<xh-form>
  <form data-xh-part="root">
    <div data-xh-part="field-group" name="title">
      <xh-text-field placeholder="一句话说清现象"></xh-text-field>
    </div>
    <div data-xh-part="field-group" name="notify">
      <xh-switch aria-label="接收通知"></xh-switch>
    </div>
  </form>
</xh-form>

<script type="module">
  // 对象只能经 property 设置
  document.querySelector("xh-form").defaultValues = { title: "", notify: true };
</script>
```

:::

规则如下：

- **值落在哪个属性由控件决定。** 多数控件是 `value`，开关与复选框是 `checked`，文件上传是 `files`。对应关系登记在 headless 的值通道表里，按组件名经 `formModelOf` 查询。
- **控件自己给了值就不接。** 控件显式给了值（`null` 也算）时，表单的值既不读也不写。作用域插槽里的 `value` / `setValue` 手动接法照常可用。
- **字段有值时控件是受控的。**
  - 字段在 `defaultValues` 里有值时，表单重置或 `setFieldValue` 改了这个字段，控件都跟着变。
  - 这时初值与重置都归表单管：控件自己写的 `defaultValue` / `defaultChecked` 不生效；原生表单的 `reset` 也不会让控件用自己的初值覆盖表单刚还原的值。
  - 字段还没有值时，控件照旧是非受控的，自己的初值照用；第一次改动写进表单后转为受控。
- **一个字段组里的多个控件接同一个字段。** 例如滑块旁边放一个数字框，显示同一个值。
- **借来的子控件不接。** 组件内部借用的子控件不接表单值，例如颜色选择器里的滑块、日期选择器里的日期输入、分页里的每页条数下拉。`XhFieldBoundary` 与浮层 Portal 后面的实例也不接。
- **状态由表单下传。** 禁用、只读、必填与错误态都由表单传下来，不必再写 `:invalid="invalid"`。错误文案仍从作用域插槽的 `error` 取。

表单本身的校验、错误汇总与提交见[表单](/components/form)。

## 控件在薄封装内

`XhFieldControl` 默认把接线属性（`id` 与各条 `aria-*`）合并到它唯一的子节点上。子节点是组件时，属性合并到组件的根节点；而薄封装的根往往是一个 `div`。

问题在于，标签的 `for` 只对可标注元素生效（`input`、`select`、`textarea`、`button` 等）。指向 `div` 时没有任何效果，也不会报错。

这个问题分两半：

- **点击标题聚焦控件**：这一半由库处理。`for` 没落到实处时，字段会把焦点送给控件里第一个可 Tab 的节点，无论封装是库内的还是自己写的。
- **读屏读出名称**：这一半取决于下面两种写法。

**控件的根就是可聚焦元素**：保持默认即可，不需要额外处理。

```vue
<XhFieldControl>
  <input type="email" />
</XhFieldControl>
```

**控件位于封装内**：关闭 `asChild`，让封装内部自己取接线属性，绑定到真正可聚焦的节点上：

::: code-group

```vue [Vue]
<!-- 使用处 -->
<XhFieldControl :as-child="false">
  <MyInput />
</XhFieldControl>

<!-- MyInput.vue -->
<script setup lang="ts">
import { useFieldControl } from "@xihan-ui/vue";

const controlProps = useFieldControl();
</script>

<template>
  <div class="my-input">
    <input v-bind="controlProps">
  </div>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { useFieldControl, XhFieldControl } from "@xihan-ui/react";

function MyInput(): ReactNode {
  const controlProps = useFieldControl();
  return (
    <div className="my-input">
      <input {...controlProps} />
    </div>
  );
}

export function EmailField(): ReactNode {
  return (
    <XhFieldControl asChild={false}>
      <MyInput />
    </XhFieldControl>
  );
}
```

:::

`useFieldControl` 在字段外调用时返回空对象，所以封装仍可以单独使用。不关闭 `asChild` 时属性会被合并两次，一次在封装根上、一次在真正的控件上，页面上会出现两个相同的 `id`。

Web Components 没有 `asChild` 这一层：原生控件直接标成 `xh-field` 的 `control` 部件；库内控件放进 `xh-field` 后，字段把接线并进它真正可聚焦的部件（输入框、触发钮、组根、拇指）。

库自身的控件不需要这样处理。select、text-field、date-picker 等封装在内部已经把两份接线取到真正可聚焦的部件上：一份是说明与校验状态，一份是字段的标签。直接放进 `XhFieldControl` 即可，`asChild` 保持默认。

标签那份是并入而不是覆盖：

- 字段的标签排在最前，控件自己的部分（例如下拉的当前值）跟在后面，两者都能读出。
- 控件自带的 `aria-labelledby` 指向它自己的 `label` 部件。使用字段标签时这个部件不渲染；如果只保留它，就会形成悬空引用。按 accname 规则，悬空引用被跳过，名称又无法回退到 `for`（`for` 指向的是封装根的 `div`），获得焦点的控件就没有名称。

## 不显示出来的名字

库内的表单控件都接受 `ariaLabel`，用在没有可见标题的地方，例如表格的一格、工具条上单独放的控件、组合输入里的一段。它写成 `aria-label`，落在字段标签会接到的那个部件上。

名称按以下顺序取：

1. 放进字段时，取字段的标签。
2. 其次是控件自己渲染的 `label` 部件。
3. 前两者都不在时，才用 `ariaLabel`。

前两者在场时，`ariaLabel` 不进入名称。select、cascader、tree-select、color-picker 的名称是「标签 + 当前值」；只给 `ariaLabel` 时是「`ariaLabel` + 当前值」。

三端的写法：

::: code-group

```vue [Vue]
<!-- 写 aria-label 也落到同一个 prop 上 -->
<XhNumberFieldRoot aria-label="数量">
…
</XhNumberFieldRoot>
```

```tsx [React]
import type { ReactNode } from "react";
import { XhNumberFieldRoot } from "@xihan-ui/react";

// JSX 里的 aria-label 是透传到根节点的 DOM 属性，不是这一项
export function Quantity(): ReactNode {
  return <XhNumberFieldRoot ariaLabel="数量">…</XhNumberFieldRoot>;
}
```

```html [Web Components]
<!-- 写在宿主的 aria-label 特性上，或给元素的 ariaLabel 属性赋值，改了随时跟着变 -->
<xh-number-field aria-label="数量"></xh-number-field>
```

:::

两个特例：

- field-array 只在表格排布下有落点，即表格本体。
- transfer 平时只是一个容器，给了名称才作为一个具名的组。

名称与无障碍的更多约定见[无障碍](/guide/a11y)。

## 参与的组件

checkbox、cascader、checkbox-group、color-field、color-picker、color-slider、color-swatch-picker、combobox、date-field、date-picker、date-range-picker、editable、expression-input、field-array、file-upload、image-cropper、mention、number-field、password-input、pin-input、radio-group、rating、select、signature-pad、slider、switch、tag-group、tags-input、text-field、time-field、time-picker、time-range-picker、toggle-group、transfer、tree-select。

这份名单由门禁守着，不是手写约定：

- `check-form-reset` 从源码扫描出所有表单字段组件（`types` 的 props 里有 `name?:`，字段名可以是字符串或 `FormPath`），没接入重置的会被拦下。
- `check-form-model` 检查每个表单字段组件是否登记了值通道，以及组件内部借来跑的子控件是否写了 `formField: false`。

## 大型项目建议

- **统一用 `XhFormRoot` 管值。** 业务表单把初值、校验与提交都交给表单值表；只在需要原生提交（例如文件直传、服务端渲染页面）的字段上额外写 `name`。
- **编辑页切换记录时换 `defaultValues`。** 落点按重置那一刻的 props 计算，换了默认值，重置就回到新记录的值，不需要重新挂载表单。
- **后端按同名多值读取。** 多选类控件每个值一个同名输入，后端要按数组接收（例如 `FormData.getAll(name)`），不要假设是逗号拼接的一串。
- **范围选择器记得写 `endName`。** 否则终点不会提交。
- **自定义控件参与表单时**，渲染一个原生影子输入，并监听所属表单的 `reset` 事件回到默认值；规则与本页一致，用户才不会在同一张表里遇到两种行为。

## 扩展与二次开发

- **包裹库内控件**：写薄封装时保持根节点透传接线属性，或者按上文关闭 `asChild` 并在封装内调用 `useFieldControl`。
- **自己写的录入组件**：在字段里调用 `useFieldControl` 拿到 `id` 与 `aria-*`，绑定到真正可聚焦的节点；在字段组里用作用域插槽的 `value` / `setValue` 接值。
- **库内新增表单组件**：在 headless 的值通道表（`form/form.value-channel.ts`）登记值通道；组件内部借用其他控件时，给借来的实例写 `formField: false`。两个门禁会检查这两点。

## 常见问题

**控件写了 `name`，提交时却没有这个字段？**

- 勾选类控件未勾选时本来就不提交。
- Vue 与 React 中有子部件的组件，要写出对应的影子部件（例如 `<XhComboboxHiddenInput />`）。
- 范围选择器的终点需要 `endName`。

**点了重置，受控的控件没变？**

受控组件要显式传 `defaultValue`（开关与复选框是 `defaultChecked`），重置时组件才会用它调用一次 `onValueChange`。

**放进字段组后，控件自己的 `defaultValue` 不生效？**

字段在 `defaultValues` 里有值时，初值归表单管。把初值写进 `XhFormRoot` 的 `defaultValues`。

**点击标签能聚焦控件，读屏却读不出名称？**

控件在薄封装内，接线属性落在了封装的 `div` 上。关闭 `asChild`，在封装内用 `useFieldControl` 绑定到真正的控件。

## 延伸阅读

- [表单](/components/form)：值表、校验、错误汇总与提交
- [字段](/components/field)：标签、说明、错误文案的接线
- [无障碍](/guide/a11y)：名称计算与键盘约定
- [MDN：FormData](https://developer.mozilla.org/zh-CN/docs/Web/API/FormData)
- [MDN：HTMLFormElement 的 reset 事件](https://developer.mozilla.org/zh-CN/docs/Web/API/HTMLFormElement/reset_event)
- [MDN：input type=hidden](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Element/input/hidden)
