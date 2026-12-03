来源：https://ui.docs.xihanfun.com/components/fieldset

# Fieldset 字段集

把若干相关字段收成一组，组标题由 `legend` 提供，禁用与无效沿这一组下发。

根节点是原生 `<fieldset>`：整组禁用只需写一个属性，浏览器会停用组内所有表单控件。这是本组件存在的理由，换成 `<div>` 只剩一层灰色样式。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/fieldset" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/fieldset.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/fieldset" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/fieldset" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/fieldset.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一组字段收进原生 fieldset：legend 是该组的名字，说明文案自动派生 id 并接入 aria-describedby

```vue
<script setup lang="ts">
import { XhCheckbox, XhFieldsetDescription, XhFieldsetLegend, XhFieldsetRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhFieldsetRoot style="inline-size: 320px;">
    <XhFieldsetLegend>通知方式</XhFieldsetLegend>
    <XhCheckbox default-checked>站内消息</XhCheckbox>
    <XhCheckbox>邮件</XhCheckbox>
    <XhCheckbox>短信</XhCheckbox>
    <XhFieldsetDescription>至少保留一种，重要变更会照此通知你</XhFieldsetDescription>
  </XhFieldsetRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCheckbox, XhFieldsetDescription, XhFieldsetLegend, XhFieldsetRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhFieldsetRoot style={{ inlineSize: "320px" }}>
      <XhFieldsetLegend>通知方式</XhFieldsetLegend>
      <XhCheckbox defaultChecked>站内消息</XhCheckbox>
      <XhCheckbox>邮件</XhCheckbox>
      <XhCheckbox>短信</XhCheckbox>
      <XhFieldsetDescription>至少保留一种，重要变更会照此通知你</XhFieldsetDescription>
    </XhFieldsetRoot>
  );
}
```

```html
<xh-fieldset>
  <fieldset data-xh-part="root" style="inline-size: 320px">
    <legend data-xh-part="legend">通知方式</legend>
    <xh-checkbox default-checked>
      <label data-xh-part="label">
        <button data-xh-part="root">
          <span data-xh-part="indicator"></span>
        </button>
        <span data-xh-part="text">站内消息</span>
      </label>
    </xh-checkbox>
    <xh-checkbox>
      <label data-xh-part="label">
        <button data-xh-part="root">
          <span data-xh-part="indicator"></span>
        </button>
        <span data-xh-part="text">邮件</span>
      </label>
    </xh-checkbox>
    <xh-checkbox>
      <label data-xh-part="label">
        <button data-xh-part="root">
          <span data-xh-part="indicator"></span>
        </button>
        <span data-xh-part="text">短信</span>
      </label>
    </xh-checkbox>
    <p data-xh-part="description">至少保留一种，重要变更会照此通知你</p>
  </fieldset>
</xh-fieldset>
```

## 组件结构

加粗的是必需部件。

`data-scope="fieldset"`：**`root`** · **`legend`** · `description` · `field-group` · `actions` · `error-text`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

组标题恒铺在最前，文字取 `legend`；说明、字段区、错误文案、按钮行给了内容才铺，依次排在后面。Vue 是 `legend`、`description`、`fieldGroup`、`errorText`、`actions` 具名插槽，React 是同名属性，Web Components 是宿主直接子节点上的 `slot="legend"`、`slot="description"`、`slot="field-group"`、`slot="error-text"`、`slot="actions"`。

## 示例

### 整组禁用

disabled 写为原生 fieldset[disabled]，组内每个控件一并禁用，不必逐个写 disabled

```vue
<script setup lang="ts">
import {
  XhCheckbox,
  XhFieldControl,
  XhFieldLabel,
  XhFieldRoot,
  XhFieldsetDescription,
  XhFieldsetLegend,
  XhFieldsetRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const locked = ref(true);
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 12px; inline-size: 320px;">
    <XhCheckbox :checked="locked" @update:checked="locked = $event === true">锁定这段设置</XhCheckbox>
    <XhFieldsetRoot :disabled="locked">
      <XhFieldsetLegend>发票抬头</XhFieldsetLegend>
      <XhFieldRoot>
        <XhFieldLabel>公司名称</XhFieldLabel>
        <XhFieldControl>
          <input type="text">
        </XhFieldControl>
      </XhFieldRoot>
      <XhFieldRoot>
        <XhFieldLabel>纳税人识别号</XhFieldLabel>
        <XhFieldControl>
          <input type="text">
        </XhFieldControl>
      </XhFieldRoot>
      <XhFieldsetDescription>锁定期间这两个输入框既不能聚焦，也不参与提交</XhFieldsetDescription>
    </XhFieldsetRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhCheckbox,
  XhFieldControl,
  XhFieldLabel,
  XhFieldRoot,
  XhFieldsetDescription,
  XhFieldsetLegend,
  XhFieldsetRoot,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [locked, setLocked] = useState(true);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px", inlineSize: "320px" }}>
      <XhCheckbox checked={locked} onCheckedChange={details => setLocked(details.checked === true)}>
        锁定这段设置
      </XhCheckbox>
      <XhFieldsetRoot disabled={locked}>
        <XhFieldsetLegend>发票抬头</XhFieldsetLegend>
        <XhFieldRoot>
          <XhFieldLabel>公司名称</XhFieldLabel>
          <XhFieldControl>
            <input type="text" />
          </XhFieldControl>
        </XhFieldRoot>
        <XhFieldRoot>
          <XhFieldLabel>纳税人识别号</XhFieldLabel>
          <XhFieldControl>
            <input type="text" />
          </XhFieldControl>
        </XhFieldRoot>
        <XhFieldsetDescription>锁定期间这两个输入框既不能聚焦，也不参与提交</XhFieldsetDescription>
      </XhFieldsetRoot>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 12px; inline-size: 320px">
  <xh-checkbox id="fieldset-lock" default-checked>
    <label data-xh-part="label">
      <button data-xh-part="root">
        <span data-xh-part="indicator"></span>
      </button>
      <span data-xh-part="text">锁定这段设置</span>
    </label>
  </xh-checkbox>
  <xh-fieldset id="fieldset-billing" disabled>
    <fieldset data-xh-part="root">
      <legend data-xh-part="legend">发票抬头</legend>
      <xh-field>
        <div data-xh-part="root">
          <label data-xh-part="label">公司名称</label>
          <input data-xh-part="control" type="text" />
        </div>
      </xh-field>
      <xh-field>
        <div data-xh-part="root">
          <label data-xh-part="label">纳税人识别号</label>
          <input data-xh-part="control" type="text" />
        </div>
      </xh-field>
      <p data-xh-part="description">锁定期间这两个输入框既不能聚焦，也不参与提交</p>
    </fieldset>
  </xh-fieldset>
</div>

<script type="module">
  const lock = document.getElementById("fieldset-lock");
  const billing = document.getElementById("fieldset-billing");
  lock.addEventListener("checked-change", (event) => {
    billing.disabled = event.detail.checked === true;
  });
</script>
```

### 无效态

invalid 切换后，错误文案接入描述链并显示；它带 role=status，读屏在空闲时播报

```vue
<script setup lang="ts">
import {
  XhFieldControl,
  XhFieldLabel,
  XhFieldRoot,
  XhFieldsetDescription,
  XhFieldsetErrorText,
  XhFieldsetLegend,
  XhFieldsetRoot,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

const email = ref("");
const phone = ref("");
// 整组的校验结论由宿主判定，字段集只负责把它铺成属性
const invalid = computed(() => email.value === "" && phone.value === "");
</script>

<template>
  <XhFieldsetRoot :invalid="invalid" style="inline-size: 320px;">
    <XhFieldsetLegend>联系方式</XhFieldsetLegend>
    <XhFieldRoot>
      <XhFieldLabel>邮箱</XhFieldLabel>
      <XhFieldControl>
        <input v-model="email" type="email">
      </XhFieldControl>
    </XhFieldRoot>
    <XhFieldRoot>
      <XhFieldLabel>手机号</XhFieldLabel>
      <XhFieldControl>
        <input v-model="phone" type="tel">
      </XhFieldControl>
    </XhFieldRoot>
    <XhFieldsetDescription>两者填一个即可</XhFieldsetDescription>
    <XhFieldsetErrorText>请至少填写一种联系方式</XhFieldsetErrorText>
  </XhFieldsetRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhFieldControl,
  XhFieldLabel,
  XhFieldRoot,
  XhFieldsetDescription,
  XhFieldsetErrorText,
  XhFieldsetLegend,
  XhFieldsetRoot,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  // 整组的校验结论由宿主判定，字段集只负责把它铺成属性
  const invalid = email === "" && phone === "";

  return (
    <XhFieldsetRoot invalid={invalid} style={{ inlineSize: "320px" }}>
      <XhFieldsetLegend>联系方式</XhFieldsetLegend>
      <XhFieldRoot>
        <XhFieldLabel>邮箱</XhFieldLabel>
        <XhFieldControl>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} />
        </XhFieldControl>
      </XhFieldRoot>
      <XhFieldRoot>
        <XhFieldLabel>手机号</XhFieldLabel>
        <XhFieldControl>
          <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} />
        </XhFieldControl>
      </XhFieldRoot>
      <XhFieldsetDescription>两者填一个即可</XhFieldsetDescription>
      <XhFieldsetErrorText>请至少填写一种联系方式</XhFieldsetErrorText>
    </XhFieldsetRoot>
  );
}
```

```html
<xh-fieldset id="fieldset-contact" invalid>
  <fieldset data-xh-part="root" style="inline-size: 320px">
    <legend data-xh-part="legend">联系方式</legend>
    <xh-field>
      <div data-xh-part="root">
        <label data-xh-part="label">邮箱</label>
        <input data-xh-part="control" type="email" />
      </div>
    </xh-field>
    <xh-field>
      <div data-xh-part="root">
        <label data-xh-part="label">手机号</label>
        <input data-xh-part="control" type="tel" />
      </div>
    </xh-field>
    <p data-xh-part="description">两者填一个即可</p>
    <p data-xh-part="error-text">请至少填写一种联系方式</p>
  </fieldset>
</xh-fieldset>

<script type="module">
  // 整组的校验结论由宿主判定，字段集只负责把它铺成属性
  const contact = document.getElementById("fieldset-contact");
  const inputs = [...contact.querySelectorAll("input")];
  const sync = () => {
    contact.invalid = inputs.every((el) => el.value === "");
  };
  for (const el of inputs) el.addEventListener("input", sync);
  sync();
</script>
```

### 必填标记

required 写为 data-required，皮肤据此为组标题加星号；星号只是视觉冗余，必填这一信息要一并写进文案

```vue
<script setup lang="ts">
import { XhFieldsetDescription, XhFieldsetLegend, XhFieldsetRoot, XhRadioGroupRoot } from "@xihan-ui/vue";

const slots = [
  { value: "am", label: "上午（9:00–12:00）" },
  { value: "pm", label: "下午（13:00–18:00）" },
];
</script>

<template>
  <XhFieldsetRoot required style="inline-size: 320px;">
    <XhFieldsetLegend>配送时段</XhFieldsetLegend>
    <!-- 组标题只命名外层这一段，内层的单选组要自己的名字 -->
    <XhRadioGroupRoot :collection="slots" name="fieldset-slot" aria-label="配送时段" />
    <XhFieldsetDescription>必选一项，下单后不可更改</XhFieldsetDescription>
  </XhFieldsetRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhFieldsetDescription, XhFieldsetLegend, XhFieldsetRoot, XhRadioGroupRoot } from "@xihan-ui/react";

const slots = [
  { value: "am", label: "上午（9:00–12:00）" },
  { value: "pm", label: "下午（13:00–18:00）" },
];

export default function Demo(): ReactNode {
  return (
    <XhFieldsetRoot required style={{ inlineSize: "320px" }}>
      <XhFieldsetLegend>配送时段</XhFieldsetLegend>
      {/* 组标题只命名外层这一段，内层的单选组要自己的名字 */}
      <XhRadioGroupRoot collection={slots} name="fieldset-slot" aria-label="配送时段" />
      <XhFieldsetDescription>必选一项，下单后不可更改</XhFieldsetDescription>
    </XhFieldsetRoot>
  );
}
```

```html
<xh-fieldset required>
  <fieldset data-xh-part="root" style="inline-size: 320px">
    <legend data-xh-part="legend">配送时段</legend>
    <!-- 组标题只命名外层这一段，内层的单选组要自己的名字 -->
    <xh-radio-group name="fieldset-slot">
      <div data-xh-part="root" aria-label="配送时段">
        <div data-xh-part="item" value="am">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">上午（9:00–12:00）</span>
        </div>
        <div data-xh-part="item" value="pm">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">下午（13:00–18:00）</span>
        </div>
      </div>
    </xh-radio-group>
    <p data-xh-part="description">必选一项，下单后不可更改</p>
  </fieldset>
</xh-fieldset>
```

### 总开关放进 legend

按 HTML 规范，首个 legend 中的控件不受 fieldset[disabled] 连带影响，总开关因此始终可点击

```vue
<script setup lang="ts">
import {
  XhCheckbox,
  XhFieldsetDescription,
  XhFieldsetLegend,
  XhFieldsetRoot,
  XhSelectRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const enabled = ref(false);
const frequencies = [
  { value: "daily", label: "每天" },
  { value: "weekly", label: "每周" },
];
</script>

<template>
  <XhFieldsetRoot :disabled="!enabled" style="inline-size: 320px;">
    <XhFieldsetLegend>
      <XhCheckbox :checked="enabled" @update:checked="enabled = $event === true">启用自动备份</XhCheckbox>
    </XhFieldsetLegend>
    <XhSelectRoot :collection="frequencies" :default-value="['daily']" label="备份频率" />
    <XhCheckbox>失败时发通知</XhCheckbox>
    <XhFieldsetDescription>关掉总开关，下面两项跟着停用，唯独总开关自己还能点</XhFieldsetDescription>
  </XhFieldsetRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhCheckbox,
  XhFieldsetDescription,
  XhFieldsetLegend,
  XhFieldsetRoot,
  XhSelectRoot,
} from "@xihan-ui/react";
import { useState } from "react";

const frequencies = [
  { value: "daily", label: "每天" },
  { value: "weekly", label: "每周" },
];

export default function Demo(): ReactNode {
  const [enabled, setEnabled] = useState(false);

  return (
    <XhFieldsetRoot disabled={!enabled} style={{ inlineSize: "320px" }}>
      <XhFieldsetLegend>
        <XhCheckbox checked={enabled} onCheckedChange={details => setEnabled(details.checked === true)}>
          启用自动备份
        </XhCheckbox>
      </XhFieldsetLegend>
      <XhSelectRoot collection={frequencies} defaultValue={["daily"]} label="备份频率" />
      <XhCheckbox>失败时发通知</XhCheckbox>
      <XhFieldsetDescription>关掉总开关，下面两项跟着停用，唯独总开关自己还能点</XhFieldsetDescription>
    </XhFieldsetRoot>
  );
}
```

```html
<xh-fieldset id="fieldset-backup" disabled>
  <fieldset data-xh-part="root" style="inline-size: 320px">
    <legend data-xh-part="legend">
      <xh-checkbox id="fieldset-backup-toggle">
        <label data-xh-part="label">
          <button data-xh-part="root">
            <span data-xh-part="indicator"></span>
          </button>
          <span data-xh-part="text">启用自动备份</span>
        </label>
      </xh-checkbox>
    </legend>
    <xh-select default-value="daily">
      <div data-xh-part="root">
        <span data-xh-part="label">备份频率</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
              <div data-xh-part="item" value="daily">
                <span data-xh-part="item-text">每天</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="weekly">
                <span data-xh-part="item-text">每周</span>
                <span data-xh-part="item-indicator"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-select>
    <xh-checkbox>
      <label data-xh-part="label">
        <button data-xh-part="root">
          <span data-xh-part="indicator"></span>
        </button>
        <span data-xh-part="text">失败时发通知</span>
      </label>
    </xh-checkbox>
    <p data-xh-part="description">关掉总开关，下面两项跟着停用，唯独总开关自己还能点</p>
  </fieldset>
</xh-fieldset>

<script type="module">
  const backup = document.getElementById("fieldset-backup");
  const toggle = document.getElementById("fieldset-backup-toggle");
  toggle.addEventListener("checked-change", (event) => {
    backup.disabled = event.detail.checked !== true;
  });
</script>
```

## 设计指引

### 何时使用

- 表单中有几段主题相同的字段（收货信息、发票抬头、通知偏好），需要一个组标题。
- 需要一次禁用一整段字段，而不是逐个控件写 `disabled`。
- 一组单选或复选选项需要共用一个问句作为组名。

### 何时不用

- 只有一个控件加一个标签时，使用[表单字段](./field)；字段负责单个控件，字段集负责一组。
- 需要整表的值管理与校验时，外层使用[表单](./form)，字段集只负责分组。
- 只在视觉上分段、没有共同的组名与禁用语义时，使用[分隔线](./separator)或[卡片](./card)。

### 相近组件

- [表单字段](./field)：给一个控件接标签、说明与错误；本组件给一组控件接组名，组名由原生 `<legend>` 提供，禁用与无效沿整组下发。只有一个控件时选它。
- [表单](./form)：存值、校验、提交与重置；本组件不存值，只分组并下发禁用与无效。要管整张表的值时，把它放在外层。
- [卡片](./card)：只画一块有边界的面，组内控件不会因此禁用，读屏也不读组名；只要视觉上的分块时选它。

### 特性

- `disabled` 落为原生 `fieldset[disabled]`，同时作为作用域配置压进子树：组内组件库的控件各自拿到 `disabled`，不可聚焦、不可编辑、不参与提交，禁用面也一起到位，不需要逐个控件接线。组内的[字段](./field)同样拿到 `disabled`，标题与说明随控件一起变淡。作者自己写的 `div` 型交互节点不在原生 `fieldset[disabled]` 的管辖内，需要各自接 `disabled`。
- [滚动条](./scrollbar)不受连坐：组内的滚动区照常可以滚动、拖动，选择器列表里内嵌的滚动条也不随选择器禁用；要停用滚动条，在它自己身上写 `disabled`。
- 不用本组件、直接写原生 `<fieldset disabled>` 也一样：组件库的控件认得出自己落在禁用的原生 fieldset 里，与写在本组件上的 `disabled` 走同一条路，整套按禁用处理；首个 `<legend>` 里的不算，撤掉 fieldset 的 `disabled` 即恢复。Vue 与 React 在挂载后从组件的节点往上判，首次绘制前就已是禁用面。
- 原生 fieldset 里的原生按钮与输入框交给浏览器停用，组件不在它们身上另写 `disabled`：撤掉 fieldset 的 `disabled` 当场就能聚焦、随表单提交，不必等组件重渲；`aria-disabled` 与禁用面随组件重渲跟上。Portal 出去的浮层内容不在 fieldset 里，组件照写 `disabled`。
- `invalid` 时组标题转为警示色；`required` 时组标题画星号。
- `field-group` 把并排的几个字段圈成一段（宽度足够时自动分栏），`actions` 承载组末尾的按钮行。

### 组合

- 内部按顺序放若干[表单字段](./field)，每个字段自行管理标签与错误文案。
- 一组单选放[单选组](./radio-group)、一组多选放[复选框组](./checkbox-group)。这两个组仍要写自己的 `label` 部件：字段集的标题命名的是外层这一段，内层的组需要自己的名称，legend 不会向下传递。

### 最佳实践

- 组标题写成可读通的名词短语或问句（“通知方式”而不是“选项”），读屏进组时读的就是它。
- 错误文案说明整组哪里不满足（“至少填写一种联系方式”），单个字段的错误留给该字段。

### 反模式

- 只用一条分割线和一行加粗文字表示分组：视觉上像一组，无障碍树中仍是分散的。
- 一个字段集内放入多个互不相关的主题，标题只能写成“其他”。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-fieldset>` |
| Vue / React 组件 | `XhFieldsetActions` `XhFieldsetDescription` `XhFieldsetErrorText` `XhFieldsetFieldGroup` `XhFieldsetLegend` `XhFieldsetRoot` |
| Vue 组合式函数 | `useFieldset` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/fieldset.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `disabled` | `boolean` |  | 整组禁用。root 是原生 `&lt;fieldset&gt;`，该条落为原生 disabled 属性， 浏览器会把组内每个表单控件一并禁用（首个 `&lt;legend&gt;` 中的控件按 HTML 规范除外）。 |
| `invalid` | `boolean` |  | 校验失败态：root 上写 data-invalid，错误文案接入描述链并显示。 |
| `parts` | `FieldsetRenderedParts` |  | 作者实际渲染了哪些部件，由适配器统计；省略即按都在场处理（服务端直出与挂载前）。 不在场的部件不进 root 的描述链：指向不存在的 id 会被判为无效引用。 description 渲染了但读不出一句话（没有可见的文字，也没有带名字的节点）也按不在场处理。 |
| `required` | `boolean` |  | 必填标记：落为 data-required，供皮肤给组标题加星号，校验仍由宿主负责。 不产出 aria-required：该属性在 group 角色上不受支持，写入也不进入无障碍树。 |
| `translations` | `Partial<FieldsetTranslations>` |  | 文案覆盖。本组件当前没有外露文案，保留该位，接全局配置的通道由适配器铺设。 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhFieldsetRoot` | `default` | — |  |
| `XhFieldsetRoot` | `legend` | — |  |
| `XhFieldsetRoot` | `description` | — |  |
| `XhFieldsetRoot` | `fieldGroup` | — |  |
| `XhFieldsetRoot` | `errorText` | — |  |
| `XhFieldsetRoot` | `actions` | — |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhFieldsetRoot` | `legend` | `ReactNode` |  | 组标题。不给 children 时铺 legend 部件。 |
| `XhFieldsetRoot` | `description` | `ReactNode` |  | 组标题下的说明。不给 children 时铺 description 部件。 |
| `XhFieldsetRoot` | `fieldGroup` | `ReactNode` |  | 组里的字段。不给 children 时铺进 field-group 部件：宽度够时并排分栏，只放一个容器时它占满整行。 |
| `XhFieldsetRoot` | `errorText` | `ReactNode` |  | 错误文案。不给 children 时铺 error-text 部件，invalid 时显示。 |
| `XhFieldsetRoot` | `actions` | `ReactNode` |  | 组末尾的按钮行。不给 children 时铺 actions 部件。 |
| `XhFieldsetRoot` | `children` | `ReactNode` |  |  |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `disabled` | `boolean` |  |
| `invalid` | `boolean` |  |
| `required` | `boolean` |  |
| `getRootProps` | `() => T['element']` |  |
| `getLegendProps` | `() => T['element']` |  |
| `getDescriptionProps` | `() => T['element']` |  |
| `getFieldGroupProps` | `() => T['element']` | 把并排的几个字段划为一段；纯排版，不承担分组语义（组名与描述归 root）。 |
| `getActionsProps` | `() => T['element']` | 组末尾的按钮行；纯排版。 |
| `getErrorTextProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

键盘行为沿用 HTML 标准里的[原生 `<fieldset>` 元素](https://html.spec.whatwg.org/multipage/form-elements.html#the-fieldset-element)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-describedby` | [ props.parts?.description !== false ? ids.descriptio… |
| `error-text` | `aria-atomic` | 'true' |
| `error-text` | `aria-live` | 'polite' |
| `error-text` | `role` | 'status' |

- 组名来自原生 `<legend>`，它必须是 `<fieldset>` 的首个子节点，否则浏览器不将其视为组名。
- 组标题不另发 `aria-labelledby`：多一份名称来源会与原生名称叠加，读屏会读两遍。
- 说明文字与错误文案自动派生 `id` 并接入根节点的 `aria-describedby`，作者不需要写 `id`。描述链只引用实际渲染了的部件：没写说明、或说明读不出一句话（没有文字，或只有对读屏隐藏的内容）时不留 id，引用不会落空；说明后补上内容时跟着接上。
- 错误文案节点常驻、通过 `hidden` 显隐，`invalid` 翻转时读屏排队播报，不打断当前朗读。整表提交失败时的打断式播报只由 Form 的错误摘要发出。
- 根节点不产出 `aria-invalid` / `aria-required`：这两个属性在 `group` 角色上不受支持，写了也不进入无障碍树；无效与必填的读屏出口是错误文案与描述链。
- 只要 `invalid` 可能为真，就必须渲染错误文案部件。它是该状态唯一的读屏出口：组标题变色只是视觉提示，无障碍树不会变化。
- 必填要写进组标题的可见文字或说明文案（“通知方式（必填）”“以下三项至少填一项”）。皮肤的星号是 CSS 生成内容，用户自定义样式表关闭 `content` 或读屏不朗读生成内容时它不存在，只能作为视觉冗余。
- 按 HTML 规范，首个 `<legend>` 内的控件不受 `fieldset[disabled]` 影响。需要让某个开关在整组停用时仍可操作（例如“启用本段”的总开关），把它放进 `<legend>`。

## 样式参考

### 皮肤

`@xihan-ui/styles/fieldset.css` 按 `[data-scope="fieldset"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-fieldset` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-disabled` | ''（条件成立时才出现） |
| `root` | `data-invalid` | ''（条件成立时才出现） |
| `root` | `data-required` | ''（条件成立时才出现） |
| `legend` | `data-disabled` | ''（条件成立时才出现） |
| `legend` | `data-invalid` | ''（条件成立时才出现） |
| `legend` | `data-required` | ''（条件成立时才出现） |
| `description` | `data-disabled` | ''（条件成立时才出现） |
| `field-group` | `data-disabled` | ''（条件成立时才出现） |
| `actions` | `data-disabled` | ''（条件成立时才出现） |
| `error-text` | `data-xh-hidden-visible` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-fieldset-actions-gap` | `actions` | `gap` | `default` | `--xh-space-2` | fieldset 的 actions 部件 gap 覆盖槽。 |
| `--xh-fieldset-description-fg` | `description` | `color` | `default` | `--xh-fg-subtle` | fieldset 的 description 部件 color 覆盖槽。 |
| `--xh-fieldset-description-fg-disabled` | `description` | `color` | `disabled` | `--xh-fg-subtle` | fieldset 的 description 部件 color 覆盖槽。 |
| `--xh-fieldset-description-font-size` | `description` | `font-size` | `default` | `--xh-text-caption-size` | fieldset 的 description 部件 font-size 覆盖槽。 |
| `--xh-fieldset-error-fg` | `error-text` | `color` | `default` | `--xh-fg-danger` | fieldset 的 error-text 部件 color 覆盖槽。 |
| `--xh-fieldset-error-font-size` | `error-text` | `font-size` | `default` | `--xh-text-caption-size` | fieldset 的 error-text 部件 font-size 覆盖槽。 |
| `--xh-fieldset-field-group-col-w` | `field-group` | `grid-template-columns` | `default` | `--xh-layout-col-min-sm` | fieldset 的 field-group 部件 grid-template-columns 覆盖槽。 |
| `--xh-fieldset-field-group-gap` | `field-group` | `gap` | `default` | `--xh-space-3` | fieldset 的 field-group 部件 gap 覆盖槽。 |
| `--xh-fieldset-gap` | `root` | `margin-block-end` | `where(:not(:last-child)`<br>`where([data-scope='fieldset'][data-part='root'])` | `--xh-space-5` | fieldset 的 root 部件 margin-block-end 覆盖槽。 |
| `--xh-fieldset-legend-fg` | `legend` | `color` | `default` | `--xh-fg-default` | fieldset 的 legend 部件 color 覆盖槽。 |
| `--xh-fieldset-legend-fg-disabled` | `legend`<br>`root` | `color` | `disabled` | `--xh-fg-subtle` | fieldset 的 legend、root 部件 color 覆盖槽。 |
| `--xh-fieldset-legend-fg-invalid` | `legend` | `color` | `invalid` | `--xh-fg-danger` | fieldset 的 legend 部件 color 覆盖槽。 |
| `--xh-fieldset-legend-font-size` | `legend` | `font-size` | `default` | `--xh-text-heading-3-size` | fieldset 的 legend 部件 font-size 覆盖槽。 |
| `--xh-fieldset-legend-font-weight` | `legend` | `font-weight` | `default` | `--xh-text-heading-3-weight` | fieldset 的 legend 部件 font-weight 覆盖槽。 |
| `--xh-fieldset-legend-gap` | `legend` | `margin-block-end` | `default` | `--xh-space-4` | fieldset 的 legend 部件 margin-block-end 覆盖槽。 |
| `--xh-fieldset-legend-star` | `legend` | `color` | `required` | `--xh-fg-danger` | fieldset 的 legend 部件 color 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态（见[动效规范](../design/motion#角色)）。

`color` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。
