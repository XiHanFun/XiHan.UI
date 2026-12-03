来源：https://ui.docs.xihanfun.com/components/text-field

# TextField 文本字段

单行或多行的自由文本输入。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/text-field" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/text-field.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/text-field" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/text-field" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/text-field.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

只写根组件就按标准结构铺出标题与输入框，clearable 带上清空按钮；不传 value 即为非受控，组件自行维护值

```vue
<script setup lang="ts">
import { XhTextFieldRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhTextFieldRoot label="邮箱" name="email" type="email" placeholder="输入你的邮箱" clearable />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTextFieldRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return <XhTextFieldRoot label="邮箱" name="email" type="email" placeholder="输入你的邮箱" clearable />;
}
```

```html
<xh-text-field label="邮箱" name="email" type="email" placeholder="输入你的邮箱" clearable></xh-text-field>
```

## 组件结构

加粗的是必需部件。

`data-scope="text-field"`：**`root`** · `label` · `control` · `prefix` · **`input`** · `suffix` · `loading` · `clear-trigger` · `count`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

次序是标题、盒、字数：给了 `label` 才铺标题；盒里先是输入框（开了 `multiline` 铺 textarea，否则是单行 input），其后开了 `loading` 铺在途指示、开了 `clearable` 铺清空按钮；开了 `showCount` 才铺字数。Web Components 里标题可以写在宿主的直接子节点上接管：`slot="label"`。

标准结构不铺的部件：`prefix` · `suffix`。

## 示例

### 受控

传入 value 后由宿主决定，组件自身不再修改状态；变化经 value-change 报告，是否写回由宿主决定

```vue
<script setup lang="ts">
import {
  XhButton,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const nickname = ref("曦寒");
</script>

<template>
  <XhTextFieldRoot v-model:value="nickname" placeholder="请输入昵称">
    <XhTextFieldLabel>昵称</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldInput />
    </XhTextFieldControl>
  </XhTextFieldRoot>
  <XhButton variant="outline" size="sm" @click="nickname = '曦寒'">重置</XhButton>
  <span data-demo-output>当前：{{ nickname || "（空）" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhTextFieldControl, XhTextFieldInput, XhTextFieldLabel, XhTextFieldRoot } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [nickname, setNickname] = useState("曦寒");

  return (
    <>
      <XhTextFieldRoot
        value={nickname}
        onValueChange={details => setNickname(details.value)}
        placeholder="请输入昵称"
      >
        <XhTextFieldLabel>昵称</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
        </XhTextFieldControl>
      </XhTextFieldRoot>
      <XhButton variant="outline" size="sm" onClick={() => setNickname("曦寒")}>重置</XhButton>
      <span data-demo-output>{`当前：${nickname || "（空）"}`}</span>
    </>
  );
}
```

```html
<xh-text-field id="text-field-controlled" value="曦寒" placeholder="请输入昵称">
  <div data-xh-part="root">
    <label data-xh-part="label">昵称</label>
    <div data-xh-part="control">
      <input data-xh-part="input" />
    </div>
  </div>
</xh-text-field>
<xh-button id="text-field-controlled-reset" variant="outline" size="sm">
  <button data-xh-part="root">重置</button>
</xh-button>
<span data-demo-output>当前：<span id="text-field-controlled-value">曦寒</span></span>

<script type="module">
  // 值由外面这份状态持有，组件报上来才写回去
  const field = document.getElementById("text-field-controlled");
  const readout = document.getElementById("text-field-controlled-value");
  const reset = document.getElementById("text-field-controlled-reset");

  function apply(next) {
    field.value = next;
    readout.textContent = next || "（空）";
  }

  field.addEventListener("value-change", (event) => apply(event.detail.value));
  reset.addEventListener("click", () => apply("曦寒"));
</script>
```

### 可清空与字数上限

Control 把输入框与清空按钮圈进同一个框，clearable 使清空按钮可用并接管 Escape，maxLength 按字素计（一个组合 emoji 算一个字），超出的部分从新打进来的文字里截掉

```vue
<script setup lang="ts">
import {
  XhTextFieldClearTrigger,
  XhTextFieldControl,
  XhTextFieldCount,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTextFieldRoot
    default-value="曦寒"
    placeholder="最多 10 个字符"
    :max-length="10"
    clearable
    show-count
  >
    <XhTextFieldLabel>昵称</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldInput />
      <XhTextFieldClearTrigger />
    </XhTextFieldControl>
    <!-- 字数按字素计，顶到上限换色 -->
    <XhTextFieldCount />
  </XhTextFieldRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTextFieldClearTrigger,
  XhTextFieldControl,
  XhTextFieldCount,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTextFieldRoot
      defaultValue="曦寒"
      placeholder="最多 10 个字符"
      maxLength={10}
      clearable
      showCount
    >
      <XhTextFieldLabel>昵称</XhTextFieldLabel>
      <XhTextFieldControl>
        <XhTextFieldInput />
        <XhTextFieldClearTrigger />
      </XhTextFieldControl>
      {/* 字数按字素计，顶到上限换色 */}
      <XhTextFieldCount />
    </XhTextFieldRoot>
  );
}
```

```html
<xh-text-field
  default-value="曦寒"
  placeholder="最多 10 个字符"
  max-length="10"
  clearable
  show-count
>
  <div data-xh-part="root">
    <label data-xh-part="label">昵称</label>
    <div data-xh-part="control">
      <input data-xh-part="input" />
      <button data-xh-part="clear-trigger"></button>
    </div>
    <!-- 字数按字素计，由元素填入，顶到上限换色 -->
    <span data-xh-part="count"></span>
  </div>
</xh-text-field>
```

### 形态、语气、尺寸与状态

variant 决定底色与描边的绘制方式（描边、淡色填底、无框，没有实心档）；tone 与 variant 正交，固定 subtle 时底色差别不必聚焦即可看到；size 只改变高度、内边距与字号，标签与清空按钮一起换档；disabled 与 readOnly 都不可修改值，invalid 只标注 aria-invalid、不拦截输入

```vue
<script setup lang="ts">
import {
  XhTextFieldClearTrigger,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";

const variants = ["outline", "subtle", "ghost"] as const;

const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;

const rowStyle = "display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)";
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-6); inline-size: 100%">
    <!-- 无框档平时只看得见字，把指针移上去或聚焦才浮出边界 -->
    <div :style="rowStyle">
      <XhTextFieldRoot
        v-for="v in variants"
        :key="v"
        :variant="v"
        placeholder="请输入内容"
      >
        <XhTextFieldLabel>{{ v }}</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
        </XhTextFieldControl>
      </XhTextFieldRoot>
    </div>

    <!-- 正文颜色不归语气管，语气只落在底色、悬停描边与聚焦环上 -->
    <div :style="rowStyle">
      <XhTextFieldRoot
        v-for="t in tones"
        :key="t"
        variant="subtle"
        :tone="t"
        placeholder="点进来看聚焦环"
      >
        <XhTextFieldLabel>{{ t }}</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
        </XhTextFieldControl>
      </XhTextFieldRoot>
    </div>

    <!-- 固定 outline 形态，只看档位的差别 -->
    <div :style="rowStyle">
      <XhTextFieldRoot variant="outline" size="sm" default-value="小" clearable>
        <XhTextFieldLabel>sm</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
          <XhTextFieldClearTrigger />
        </XhTextFieldControl>
      </XhTextFieldRoot>

      <XhTextFieldRoot variant="outline" default-value="缺省" clearable>
        <XhTextFieldLabel>缺省</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
          <XhTextFieldClearTrigger />
        </XhTextFieldControl>
      </XhTextFieldRoot>

      <XhTextFieldRoot variant="outline" size="lg" default-value="大" clearable>
        <XhTextFieldLabel>lg</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
          <XhTextFieldClearTrigger />
        </XhTextFieldControl>
      </XhTextFieldRoot>
    </div>

    <div :style="rowStyle">
      <XhTextFieldRoot default-value="改不动" disabled>
        <XhTextFieldLabel>禁用</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
        </XhTextFieldControl>
      </XhTextFieldRoot>

      <XhTextFieldRoot default-value="只能看" read-only>
        <XhTextFieldLabel>只读</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
        </XhTextFieldControl>
      </XhTextFieldRoot>

      <XhTextFieldRoot default-value="格式不对" invalid>
        <XhTextFieldLabel>校验失败</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
        </XhTextFieldControl>
      </XhTextFieldRoot>
    </div>
  </div>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import {
  XhTextFieldClearTrigger,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/react";

const variants = ["outline", "subtle", "ghost"] as const;

const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;

const rowStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--xh-space-3)",
};

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-6)", inlineSize: "100%" }}>
      {/* 无框档平时只看得见字，把指针移上去或聚焦才浮出边界 */}
      <div style={rowStyle}>
        {variants.map(v => (
          <XhTextFieldRoot key={v} variant={v} placeholder="请输入内容">
            <XhTextFieldLabel>{v}</XhTextFieldLabel>
            <XhTextFieldControl>
              <XhTextFieldInput />
            </XhTextFieldControl>
          </XhTextFieldRoot>
        ))}
      </div>

      {/* 正文颜色不归语气管，语气只落在底色、悬停描边与聚焦环上 */}
      <div style={rowStyle}>
        {tones.map(t => (
          <XhTextFieldRoot key={t} variant="subtle" tone={t} placeholder="点进来看聚焦环">
            <XhTextFieldLabel>{t}</XhTextFieldLabel>
            <XhTextFieldControl>
              <XhTextFieldInput />
            </XhTextFieldControl>
          </XhTextFieldRoot>
        ))}
      </div>

      {/* 固定 outline 形态，只看档位的差别 */}
      <div style={rowStyle}>
        <XhTextFieldRoot variant="outline" size="sm" defaultValue="小" clearable>
          <XhTextFieldLabel>sm</XhTextFieldLabel>
          <XhTextFieldControl>
            <XhTextFieldInput />
            <XhTextFieldClearTrigger />
          </XhTextFieldControl>
        </XhTextFieldRoot>

        <XhTextFieldRoot variant="outline" defaultValue="缺省" clearable>
          <XhTextFieldLabel>缺省</XhTextFieldLabel>
          <XhTextFieldControl>
            <XhTextFieldInput />
            <XhTextFieldClearTrigger />
          </XhTextFieldControl>
        </XhTextFieldRoot>

        <XhTextFieldRoot variant="outline" size="lg" defaultValue="大" clearable>
          <XhTextFieldLabel>lg</XhTextFieldLabel>
          <XhTextFieldControl>
            <XhTextFieldInput />
            <XhTextFieldClearTrigger />
          </XhTextFieldControl>
        </XhTextFieldRoot>
      </div>

      <div style={rowStyle}>
        <XhTextFieldRoot defaultValue="改不动" disabled>
          <XhTextFieldLabel>禁用</XhTextFieldLabel>
          <XhTextFieldControl>
            <XhTextFieldInput />
          </XhTextFieldControl>
        </XhTextFieldRoot>

        <XhTextFieldRoot defaultValue="只能看" readOnly>
          <XhTextFieldLabel>只读</XhTextFieldLabel>
          <XhTextFieldControl>
            <XhTextFieldInput />
          </XhTextFieldControl>
        </XhTextFieldRoot>

        <XhTextFieldRoot defaultValue="格式不对" invalid>
          <XhTextFieldLabel>校验失败</XhTextFieldLabel>
          <XhTextFieldControl>
            <XhTextFieldInput />
          </XhTextFieldControl>
        </XhTextFieldRoot>
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-6); inline-size: 100%">
  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <xh-text-field variant="outline" placeholder="请输入内容">
      <div data-xh-part="root">
        <label data-xh-part="label">outline</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-text-field variant="subtle" placeholder="请输入内容">
      <div data-xh-part="root">
        <label data-xh-part="label">subtle</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <!-- 无框档平时只看得见字，把指针移上去或聚焦才浮出边界 -->
    <xh-text-field variant="ghost" placeholder="请输入内容">
      <div data-xh-part="root">
        <label data-xh-part="label">ghost</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <!-- 正文颜色不归语气管，语气只落在底色、悬停描边与聚焦环上 -->
    <xh-text-field variant="subtle" tone="brand" placeholder="点进来看聚焦环">
      <div data-xh-part="root">
        <label data-xh-part="label">brand</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-text-field variant="subtle" tone="neutral" placeholder="点进来看聚焦环">
      <div data-xh-part="root">
        <label data-xh-part="label">neutral</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-text-field variant="subtle" tone="success" placeholder="点进来看聚焦环">
      <div data-xh-part="root">
        <label data-xh-part="label">success</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-text-field variant="subtle" tone="warning" placeholder="点进来看聚焦环">
      <div data-xh-part="root">
        <label data-xh-part="label">warning</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-text-field variant="subtle" tone="danger" placeholder="点进来看聚焦环">
      <div data-xh-part="root">
        <label data-xh-part="label">danger</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-text-field variant="subtle" tone="info" placeholder="点进来看聚焦环">
      <div data-xh-part="root">
        <label data-xh-part="label">info</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <!-- 固定 outline 形态，只看档位的差别 -->
    <xh-text-field variant="outline" size="sm" default-value="小" clearable>
      <div data-xh-part="root">
        <label data-xh-part="label">sm</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
          <button data-xh-part="clear-trigger"></button>
        </div>
      </div>
    </xh-text-field>

    <xh-text-field variant="outline" default-value="缺省" clearable>
      <div data-xh-part="root">
        <label data-xh-part="label">缺省</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
          <button data-xh-part="clear-trigger"></button>
        </div>
      </div>
    </xh-text-field>

    <xh-text-field variant="outline" size="lg" default-value="大" clearable>
      <div data-xh-part="root">
        <label data-xh-part="label">lg</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
          <button data-xh-part="clear-trigger"></button>
        </div>
      </div>
    </xh-text-field>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <xh-text-field default-value="改不动" disabled>
      <div data-xh-part="root">
        <label data-xh-part="label">禁用</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-text-field default-value="只能看" read-only>
      <div data-xh-part="root">
        <label data-xh-part="label">只读</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>

    <xh-text-field default-value="格式不对" invalid>
      <div data-xh-part="root">
        <label data-xh-part="label">校验失败</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-text-field>
  </div>
</div>
```

### 程序化改值

setValue 直接写值，只受禁用、只读与字数上限约束；clear 执行清空意图，canClear 不成立时不做任何处理

```vue
<script setup lang="ts">
import {
  XhButton,
  XhTextFieldControl,
  XhTextFieldCount,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTextFieldRoot
    v-slot="{ value, canClear, setValue, clear }"
    placeholder="等着被写入"
    :max-length="12"
    clearable
    show-count
  >
    <XhTextFieldLabel>收货人</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldInput />
    </XhTextFieldControl>
    <XhTextFieldCount />
    <div style="display: flex; gap: 8px">
      <XhButton variant="outline" size="sm" @click="setValue('曦寒')">写入</XhButton>
      <XhButton variant="outline" size="sm" @click="setValue(`${value}·`)">追加一个点</XhButton>
      <XhButton variant="outline" size="sm" :disabled="!canClear" @click="clear()">清空</XhButton>
    </div>
  </XhTextFieldRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhTextFieldControl,
  XhTextFieldCount,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTextFieldRoot placeholder="等着被写入" maxLength={12} clearable showCount>
      {({ value, canClear, setValue, clear }) => (
        <>
          <XhTextFieldLabel>收货人</XhTextFieldLabel>
          <XhTextFieldControl>
            <XhTextFieldInput />
          </XhTextFieldControl>
          <XhTextFieldCount />
          <div style={{ display: "flex", gap: "8px" }}>
            <XhButton variant="outline" size="sm" onClick={() => setValue("曦寒")}>写入</XhButton>
            <XhButton variant="outline" size="sm" onClick={() => setValue(`${value}·`)}>追加一个点</XhButton>
            <XhButton variant="outline" size="sm" disabled={!canClear} onClick={() => clear()}>清空</XhButton>
          </div>
        </>
      )}
    </XhTextFieldRoot>
  );
}
```

```html
<xh-text-field id="text-field-programmatic" placeholder="等着被写入" max-length="12" clearable show-count>
  <div data-xh-part="root">
    <label data-xh-part="label">收货人</label>
    <div data-xh-part="control">
      <input data-xh-part="input" />
    </div>
    <span data-xh-part="count"></span>
  </div>
</xh-text-field>
<div style="display: flex; gap: 8px">
  <xh-button id="text-field-programmatic-write" variant="outline" size="sm">
    <button data-xh-part="root">写入</button>
  </xh-button>
  <xh-button id="text-field-programmatic-append" variant="outline" size="sm">
    <button data-xh-part="root">追加一个点</button>
  </xh-button>
  <xh-button id="text-field-programmatic-clear" variant="outline" size="sm">
    <button data-xh-part="root">清空</button>
  </xh-button>
</div>

<script type="module">
  const field = document.getElementById("text-field-programmatic");
  const clear = document.getElementById("text-field-programmatic-clear");

  // 值的真本住在组件里，这里只跟着 value-change 抄一份，用来拼「追加」的下一个值
  let value = "";

  // 清得了清不了由组件说了算，外面这颗钮跟着它禁用
  function sync() {
    clear.disabled = !field.canClear;
  }

  field.addEventListener("value-change", (event) => {
    value = event.detail.value;
    sync();
  });

  // 超出 12 个字的那截由组件截掉，截完的那份才落进值
  document
    .getElementById("text-field-programmatic-write")
    .addEventListener("click", () => field.setValue("曦寒"));
  document
    .getElementById("text-field-programmatic-append")
    .addEventListener("click", () => field.setValue(`${value}·`));
  clear.addEventListener("click", () => field.clear());

  sync();
</script>
```

### 原生输入框

input 部件就是一个原生 input：写在它上面的属性直接落到真正的输入框，自动填充与移动端键盘类型由它们决定；聚焦失焦等原生事件也写在它上面，值的变化另经组件的 value-change；取得它的节点即可聚焦、全选、把光标移到末尾

```vue
<script setup lang="ts">
import {
  XhButton,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const input = ref<HTMLInputElement | null>(null);
const log = ref<string[]>([]);

// 组件只渲染一个 input，实例上的 $el 就是它
function bindInput(instance: unknown): void {
  input.value = (instance as { $el: HTMLInputElement } | null)?.$el ?? null;
}

// 新的排在最前，只留最近三条
function push(text: string): void {
  log.value = [text, ...log.value].slice(0, 3);
}

function onValueChange(details: { value: string }): void {
  push(`value-change：${details.value || "（空）"}`);
}

function selectAll(): void {
  input.value?.focus();
  input.value?.select();
}

function caretToEnd(): void {
  const el = input.value;
  if (!el)
    return;
  el.focus();
  el.setSelectionRange(el.value.length, el.value.length);
}
</script>

<template>
  <XhTextFieldRoot
    default-value="hi@xihan.dev"
    placeholder="you@example.com"
    clearable
    @value-change="onValueChange"
  >
    <XhTextFieldLabel>邮箱</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldInput
        :ref="bindInput"
        autocomplete="email"
        inputmode="email"
        spellcheck="false"
        @focus="push('focus')"
        @blur="push('blur')"
      />
    </XhTextFieldControl>
    <div style="display: flex; gap: var(--xh-space-2)">
      <XhButton variant="outline" size="sm" @click="input?.focus()">聚焦</XhButton>
      <XhButton variant="outline" size="sm" @click="selectAll">全选</XhButton>
      <XhButton variant="outline" size="sm" @click="caretToEnd">光标移到末尾</XhButton>
    </div>
  </XhTextFieldRoot>

  <span data-demo-output>{{ log.join(" · ") || "还没有事件" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useRef, useState } from "react";

export default function Demo(): ReactNode {
  // 组件只渲染一个 input，ref 直接落在它身上
  const input = useRef<HTMLInputElement | null>(null);
  const [log, setLog] = useState<string[]>([]);

  // 新的排在最前，只留最近三条
  function push(text: string): void {
    setLog(prev => [text, ...prev].slice(0, 3));
  }

  function onValueChange(details: { value: string }): void {
    push(`value-change：${details.value || "（空）"}`);
  }

  function selectAll(): void {
    input.current?.focus();
    input.current?.select();
  }

  function caretToEnd(): void {
    const el = input.current;
    if (!el)
      return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }

  return (
    <>
      <XhTextFieldRoot
        defaultValue="hi@xihan.dev"
        placeholder="you@example.com"
        clearable
        onValueChange={onValueChange}
      >
        <XhTextFieldLabel>邮箱</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput
            ref={input}
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            onFocus={() => push("focus")}
            onBlur={() => push("blur")}
          />
        </XhTextFieldControl>
        <div style={{ display: "flex", gap: "var(--xh-space-2)" }}>
          <XhButton variant="outline" size="sm" onClick={() => input.current?.focus()}>聚焦</XhButton>
          <XhButton variant="outline" size="sm" onClick={selectAll}>全选</XhButton>
          <XhButton variant="outline" size="sm" onClick={caretToEnd}>光标移到末尾</XhButton>
        </div>
      </XhTextFieldRoot>

      <span data-demo-output>{log.join(" · ") || "还没有事件"}</span>
    </>
  );
}
```

```html
<xh-text-field
  id="text-field-native"
  default-value="hi@xihan.dev"
  placeholder="you@example.com"
  clearable
>
  <div data-xh-part="root">
    <label data-xh-part="label">邮箱</label>
    <div data-xh-part="control">
      <input
        data-xh-part="input"
        autocomplete="email"
        inputmode="email"
        spellcheck="false"
      />
    </div>
    <div style="display: flex; gap: var(--xh-space-2)">
      <xh-button id="text-field-native-focus" variant="outline" size="sm">
        <button data-xh-part="root">聚焦</button>
      </xh-button>
      <xh-button id="text-field-native-select" variant="outline" size="sm">
        <button data-xh-part="root">全选</button>
      </xh-button>
      <xh-button id="text-field-native-caret" variant="outline" size="sm">
        <button data-xh-part="root">光标移到末尾</button>
      </xh-button>
    </div>
  </div>
</xh-text-field>

<span id="text-field-native-log" data-demo-output>还没有事件</span>

<script type="module">
  const field = document.getElementById("text-field-native");
  const input = field.querySelector('[data-xh-part="input"]');
  const readout = document.getElementById("text-field-native-log");
  let log = [];

  // 新的排在最前，只留最近三条
  function push(text) {
    log = [text, ...log].slice(0, 3);
    readout.textContent = log.join(" · ");
  }

  field.addEventListener("value-change", (event) => {
    push(`value-change：${event.detail.value || "（空）"}`);
  });
  input.addEventListener("focus", () => push("focus"));
  input.addEventListener("blur", () => push("blur"));

  document.getElementById("text-field-native-focus").addEventListener("click", () => {
    input.focus();
  });
  document.getElementById("text-field-native-select").addEventListener("click", () => {
    input.focus();
    input.select();
  });
  document.getElementById("text-field-native-caret").addEventListener("click", () => {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
</script>
```

### 框内前后缀

前后缀与输入框同在 control 这一个框里排成一行，共用它的描边与底色

```vue
<script setup lang="ts">
import {
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldPrefix,
  XhTextFieldRoot,
  XhTextFieldSuffix,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTextFieldRoot placeholder="0.00">
    <XhTextFieldLabel>金额</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldPrefix>¥</XhTextFieldPrefix>
      <XhTextFieldInput inputmode="decimal" />
      <XhTextFieldSuffix>元</XhTextFieldSuffix>
    </XhTextFieldControl>
  </XhTextFieldRoot>

  <XhTextFieldRoot placeholder="170">
    <XhTextFieldLabel>身高</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldInput inputmode="numeric" />
      <XhTextFieldSuffix>cm</XhTextFieldSuffix>
    </XhTextFieldControl>
  </XhTextFieldRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldPrefix,
  XhTextFieldRoot,
  XhTextFieldSuffix,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <>
      <XhTextFieldRoot placeholder="0.00">
        <XhTextFieldLabel>金额</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldPrefix>¥</XhTextFieldPrefix>
          <XhTextFieldInput inputMode="decimal" />
          <XhTextFieldSuffix>元</XhTextFieldSuffix>
        </XhTextFieldControl>
      </XhTextFieldRoot>

      <XhTextFieldRoot placeholder="170">
        <XhTextFieldLabel>身高</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput inputMode="numeric" />
          <XhTextFieldSuffix>cm</XhTextFieldSuffix>
        </XhTextFieldControl>
      </XhTextFieldRoot>
    </>
  );
}
```

```html
<xh-text-field placeholder="0.00">
  <div data-xh-part="root">
    <label data-xh-part="label">金额</label>
    <div data-xh-part="control">
      <span data-xh-part="prefix">¥</span>
      <input data-xh-part="input" inputmode="decimal" />
      <span data-xh-part="suffix">元</span>
    </div>
  </div>
</xh-text-field>

<xh-text-field placeholder="170">
  <div data-xh-part="root">
    <label data-xh-part="label">身高</label>
    <div data-xh-part="control">
      <input data-xh-part="input" inputmode="numeric" />
      <span data-xh-part="suffix">cm</span>
    </div>
  </div>
</xh-text-field>
```

### 限制可输入的字符

beforeinput 直接写在 input 部件上，非法字符无法进入框，值与框中的内容始终一致

```vue
<script setup lang="ts">
import {
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";

// 这次要插入的文本：键入与输入法走 data，粘贴与拖入走 dataTransfer
function incoming(event: Event): string {
  const e = event as InputEvent;
  return e.data ?? e.dataTransfer?.getData("text/plain") ?? "";
}

function onlyDigits(event: Event) {
  const text = incoming(event);
  if (text !== "" && /\D/.test(text)) {
    event.preventDefault();
  }
}

function noSpace(event: Event) {
  if (/\s/.test(incoming(event))) {
    event.preventDefault();
  }
}
</script>

<template>
  <XhTextFieldRoot placeholder="只收数字" :max-length="11">
    <XhTextFieldLabel>手机号</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldInput inputmode="numeric" @beforeinput="onlyDigits" />
    </XhTextFieldControl>
  </XhTextFieldRoot>

  <XhTextFieldRoot placeholder="空格进不来">
    <XhTextFieldLabel>账号</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldInput @beforeinput="noSpace" />
    </XhTextFieldControl>
  </XhTextFieldRoot>
</template>
```

```tsx
import type { FormEvent, ReactNode } from "react";
import {
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/react";

// 这次要插入的文本：键入与输入法走 data，粘贴与拖入走 dataTransfer
function incoming(event: FormEvent<HTMLInputElement>): string {
  const e = event.nativeEvent as InputEvent;
  return e.data ?? e.dataTransfer?.getData("text/plain") ?? "";
}

function onlyDigits(event: FormEvent<HTMLInputElement>): void {
  const text = incoming(event);
  if (text !== "" && /\D/.test(text)) {
    event.preventDefault();
  }
}

function noSpace(event: FormEvent<HTMLInputElement>): void {
  if (/\s/.test(incoming(event))) {
    event.preventDefault();
  }
}

export default function Demo(): ReactNode {
  return (
    <>
      <XhTextFieldRoot placeholder="只收数字" maxLength={11}>
        <XhTextFieldLabel>手机号</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput inputMode="numeric" onBeforeInput={onlyDigits} />
        </XhTextFieldControl>
      </XhTextFieldRoot>

      <XhTextFieldRoot placeholder="空格进不来">
        <XhTextFieldLabel>账号</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput onBeforeInput={noSpace} />
        </XhTextFieldControl>
      </XhTextFieldRoot>
    </>
  );
}
```

```html
<xh-text-field id="text-field-filter-digits" placeholder="只收数字" max-length="11">
  <div data-xh-part="root">
    <label data-xh-part="label">手机号</label>
    <div data-xh-part="control">
      <input data-xh-part="input" inputmode="numeric" />
    </div>
  </div>
</xh-text-field>

<xh-text-field id="text-field-filter-space" placeholder="空格进不来">
  <div data-xh-part="root">
    <label data-xh-part="label">账号</label>
    <div data-xh-part="control">
      <input data-xh-part="input" />
    </div>
  </div>
</xh-text-field>

<script type="module">
  // 这次要插入的文本：键入与输入法走 data，粘贴与拖入走 dataTransfer
  function incoming(event) {
    return event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
  }

  const digits = document
    .getElementById("text-field-filter-digits")
    .querySelector('[data-xh-part="input"]');
  digits.addEventListener("beforeinput", (event) => {
    const text = incoming(event);
    if (text !== "" && /\D/.test(text)) {
      event.preventDefault();
    }
  });

  const account = document
    .getElementById("text-field-filter-space")
    .querySelector('[data-xh-part="input"]');
  account.addEventListener("beforeinput", (event) => {
    if (/\s/.test(incoming(event))) {
      event.preventDefault();
    }
  });
</script>
```

### 掩码

mask 把输入排成固定格式：9 收数字、a 收字母，分隔符按到那一位时自动补上；值含分隔符，value-change 另带去掉分隔符的 unmaskedValue

```vue
<script setup lang="ts">
import {
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const digits = ref("");
</script>

<template>
  <XhTextFieldRoot
    name="phone"
    mask="999 9999 9999"
    placeholder="138 0000 0000"
    @value-change="(details) => (digits = details.unmaskedValue ?? '')"
  >
    <XhTextFieldLabel>手机号</XhTextFieldLabel>
    <XhTextFieldControl>
      <XhTextFieldInput />
    </XhTextFieldControl>
  </XhTextFieldRoot>
  <span data-demo-output>去掉分隔符：{{ digits || "（未输入）" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [digits, setDigits] = useState("");
  return (
    <>
      <XhTextFieldRoot
        name="phone"
        mask="999 9999 9999"
        placeholder="138 0000 0000"
        onValueChange={details => setDigits(details.unmaskedValue ?? "")}
      >
        <XhTextFieldLabel>手机号</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput />
        </XhTextFieldControl>
      </XhTextFieldRoot>
      <span data-demo-output>
        去掉分隔符：
        {digits || "（未输入）"}
      </span>
    </>
  );
}
```

```html
<xh-text-field id="text-field-mask" name="phone" mask="999 9999 9999" placeholder="138 0000 0000">
  <div data-xh-part="root">
    <label data-xh-part="label">手机号</label>
    <div data-xh-part="control">
      <input data-xh-part="input" />
    </div>
  </div>
</xh-text-field>
<span data-demo-output>去掉分隔符：<span id="text-field-mask-digits">（未输入）</span></span>

<script type="module">
  const field = document.getElementById("text-field-mask");
  const digits = document.getElementById("text-field-mask-digits");
  field.addEventListener("value-change", (event) => {
    digits.textContent = event.detail.unmaskedValue || "（未输入）";
  });
</script>
```

### 输入组

放进 InputGroup，与按钮或固定前后缀拼为一体：中缝合成一条描边，圆角只留在两端

```vue
<script setup lang="ts">
import {
  XhButton,
  XhInputGroupItem,
  XhInputGroupRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
</script>

<template>
  <XhInputGroupRoot>
    <XhTextFieldRoot placeholder="搜索文档" clearable>
      <XhTextFieldControl>
        <XhTextFieldInput aria-label="站内搜索" />
      </XhTextFieldControl>
    </XhTextFieldRoot>
    <XhButton>搜索</XhButton>
  </XhInputGroupRoot>

  <XhInputGroupRoot>
    <XhInputGroupItem>https://</XhInputGroupItem>
    <XhTextFieldRoot placeholder="xihanfun">
      <XhTextFieldControl>
        <XhTextFieldInput aria-label="域名" />
      </XhTextFieldControl>
    </XhTextFieldRoot>
    <XhInputGroupItem>.com</XhInputGroupItem>
  </XhInputGroupRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhInputGroupItem,
  XhInputGroupRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <>
      <XhInputGroupRoot>
        <XhTextFieldRoot placeholder="搜索文档" clearable>
          <XhTextFieldControl>
            <XhTextFieldInput aria-label="站内搜索" />
          </XhTextFieldControl>
        </XhTextFieldRoot>
        <XhButton>搜索</XhButton>
      </XhInputGroupRoot>

      <XhInputGroupRoot>
        <XhInputGroupItem>https://</XhInputGroupItem>
        <XhTextFieldRoot placeholder="xihanfun">
          <XhTextFieldControl>
            <XhTextFieldInput aria-label="域名" />
          </XhTextFieldControl>
        </XhTextFieldRoot>
        <XhInputGroupItem>.com</XhInputGroupItem>
      </XhInputGroupRoot>
    </>
  );
}
```

```html
<xh-input-group>
  <div data-xh-part="root">
    <xh-text-field placeholder="搜索文档" clearable>
      <div data-xh-part="root">
        <div data-xh-part="control">
          <input data-xh-part="input" aria-label="站内搜索" />
        </div>
      </div>
    </xh-text-field>
    <xh-button>
      <button data-xh-part="root">搜索</button>
    </xh-button>
  </div>
</xh-input-group>

<xh-input-group>
  <div data-xh-part="root">
    <span data-xh-part="item">https://</span>
    <xh-text-field placeholder="xihanfun">
      <div data-xh-part="root">
        <div data-xh-part="control">
          <input data-xh-part="input" aria-label="域名" />
        </div>
      </div>
    </xh-text-field>
    <span data-xh-part="item">.com</span>
  </div>
</xh-input-group>
```

### 多行与自动增高

input 部件写为 textarea 即多行宿主；autoSize 使高度跟随内容，对象形态固定行数上下限（达到 maxRows 后内部滚动）

```vue
<script setup lang="ts">
import {
  XhTextFieldControl,
  XhTextFieldCount,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const note = ref("");
</script>

<template>
  <div style="display: grid; gap: 16px; inline-size: 320px">
    <XhTextFieldRoot v-model:value="note" :auto-size="{ minRows: 2, maxRows: 6 }" :max-length="120" show-count placeholder="说点什么">
      <XhTextFieldLabel>备注（2-6 行自动长高）</XhTextFieldLabel>
      <XhTextFieldControl>
        <XhTextFieldInput as="textarea" />
      </XhTextFieldControl>
      <XhTextFieldCount />
    </XhTextFieldRoot>

    <XhTextFieldRoot auto-size placeholder="不设行数界限：随内容长高，到上限后框内滚动">
      <XhTextFieldLabel>随写随长</XhTextFieldLabel>
      <XhTextFieldControl>
        <XhTextFieldInput as="textarea" />
      </XhTextFieldControl>
    </XhTextFieldRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTextFieldControl,
  XhTextFieldCount,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [note, setNote] = useState("");

  return (
    <div style={{ display: "grid", gap: "16px", inlineSize: "320px" }}>
      <XhTextFieldRoot
        value={note}
        onValueChange={details => setNote(details.value)}
        autoSize={{ minRows: 2, maxRows: 6 }}
        maxLength={120}
        showCount
        placeholder="说点什么"
      >
        <XhTextFieldLabel>备注（2-6 行自动长高）</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput as="textarea" />
        </XhTextFieldControl>
        <XhTextFieldCount />
      </XhTextFieldRoot>

      <XhTextFieldRoot autoSize placeholder="不设行数界限：随内容长高，到上限后框内滚动">
        <XhTextFieldLabel>随写随长</XhTextFieldLabel>
        <XhTextFieldControl>
          <XhTextFieldInput as="textarea" />
        </XhTextFieldControl>
      </XhTextFieldRoot>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 16px; inline-size: 320px">
  <xh-text-field id="text-field-multiline" max-length="120" show-count placeholder="说点什么">
    <div data-xh-part="root">
      <label data-xh-part="label">备注（2-6 行自动长高）</label>
      <div data-xh-part="control">
        <textarea data-xh-part="input"></textarea>
      </div>
      <span data-xh-part="count"></span>
    </div>
  </xh-text-field>

  <xh-text-field auto-size placeholder="不设行数界限：随内容长高，到上限后框内滚动">
    <div data-xh-part="root">
      <label data-xh-part="label">随写随长</label>
      <div data-xh-part="control">
        <textarea data-xh-part="input"></textarea>
      </div>
    </div>
  </xh-text-field>
</div>

<script type="module">
  // 行数上下限是对象，只能经 property 交给元素
  const field = document.getElementById("text-field-multiline");
  field.autoSize = { minRows: 2, maxRows: 6 };
</script>
```

### 回车搜索与在途

onValueCommit 在回车时带出当前值，输入法选字的回车不算；loading 让输入框报告 aria-busy、盒里转一枚加载环，输入照常可用

```vue
<script setup lang="ts">
import { XhTextFieldRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const loading = ref(false);
const searched = ref("");
let timer = 0;

// 模拟一次远程查询：回车即发起，上一轮没落地的先撤掉
function search(details: { value: string }): void {
  window.clearTimeout(timer);
  loading.value = true;
  timer = window.setTimeout(() => {
    loading.value = false;
    searched.value = details.value.trim() || "全部成员";
  }, 800);
}
</script>

<template>
  <XhTextFieldRoot
    label="搜索成员"
    type="search"
    placeholder="输入姓名后按回车"
    clearable
    :loading="loading"
    @value-commit="search"
  />
  <span data-demo-output>{{ loading ? "查询中…" : searched ? `已查询：${searched}` : "（还没查询）" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTextFieldRoot } from "@xihan-ui/react";
import { useRef, useState } from "react";

export default function Demo(): ReactNode {
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState("");
  const timer = useRef(0);

  // 模拟一次远程查询：回车即发起，上一轮没落地的先撤掉
  function search(details: { value: string }): void {
    window.clearTimeout(timer.current);
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setLoading(false);
      setSearched(details.value.trim() || "全部成员");
    }, 800);
  }

  return (
    <>
      <XhTextFieldRoot
        label="搜索成员"
        type="search"
        placeholder="输入姓名后按回车"
        clearable
        loading={loading}
        onValueCommit={search}
      />
      <span data-demo-output>{loading ? "查询中…" : searched ? `已查询：${searched}` : "（还没查询）"}</span>
    </>
  );
}
```

```html
<xh-text-field
  id="text-field-search"
  label="搜索成员"
  type="search"
  placeholder="输入姓名后按回车"
  clearable
></xh-text-field>
<span data-demo-output id="text-field-search-output">（还没查询）</span>

<script type="module">
  const field = document.getElementById("text-field-search");
  const output = document.getElementById("text-field-search-output");
  let timer = 0;

  // 模拟一次远程查询：回车即发起，上一轮没落地的先撤掉
  field.addEventListener("value-commit", (event) => {
    window.clearTimeout(timer);
    field.loading = true;
    output.textContent = "查询中…";
    const query = event.detail.value.trim() || "全部成员";
    timer = window.setTimeout(() => {
      field.loading = false;
      output.textContent = `已查询：${query}`;
    }, 800);
  });
</script>
```

## 设计指引

### 何时使用

- 姓名、标题、描述、搜索词等没有固定候选的文本。

### 何时不用

- 值来自已知清单时，使用[选择器](./select)或[组合框](./combobox)。
- 输入数字并需要加减时，使用[数字字段](./number-field)。
- 输入日期或时间时，使用[日期字段](./date-field)、[时间字段](./time-field)。
- 收集验证码这类定长分段的值时，使用[分格输入](./pin-input)。

### 相近组件

- [密码输入](./password-input)：在密码框外加显隐切换钮、大写锁定提示与强度条；登录、注册的密码框选它。
- [数字字段](./number-field)：`role="spinbutton"`，方向键与加减钮按 `step` 增减，按 `min` / `max` 与 `precision` 收值；要参与计算的数量、金额选它。
- [分格输入](./pin-input)：按 `length` 铺出几格、每格一个字符，粘贴整串时按格拆开；本组件的 `mask` 也能排出固定格式，但始终是一个输入框。验证码、一次性密码选它。
- [就地编辑](./editable)：平时显示为文字，点击、双击或聚焦才换成输入框，提交或取消后回到文字；在标题、表格里改一个短值时选它。
- [表达式输入框](./expression-input)：边输入边检查，并补全可引用的名字与函数，值是一段表达式；要写公式时选它。
- [输入组](./input-group)：把静态的前后缀段、一个控件与组尾按钮并成同一块输入面；本组件的 `prefix` / `suffix` 部件只是框内的装饰位。要把单位做成独立的一段、或紧挨一颗按钮时选它。

### 特性

- `type` 覆盖 `text` / `password` / `email` / `tel` / `url` / `search`。
- 搜索框用 `onValueCommit` 在回车时发起查询，写了 `mask` 时另带 `unmaskedValue`。
- `loading` 在盒里露出的加载环与加载指示器同一副画法，直径取控件内图标档，缺省品牌色。
- 手写结构时，输入部件用 `as="textarea"` 切换到多行。`autoSize` 的对象形态 `{ minRows, maxRows }` 限定行数：两个边界必须是大于等于 1 的有限整数，且 `minRows` 不得大于 `maxRows`；无效配置会明确失败，不夹取也不沿用旧配置。
- 自动高度只有一层滚动：顶到上限后由 textarea 自己滚，控件外壳只包住它，不设上限也不滚。给了 `maxRows` 时上限就是 `maxRows`；没给时上限取 textarea 的 `max-block-size` 计算值，默认皮肤为 `--xh-text-field-input-max-h`（缺省退到 `--xh-viewport-h-sm`）。两种情况都不低于 `minRows`。没给 `maxRows` 时 `max-block-size` 的计算值只接受 `none` 或 px，百分比等要等布局才知道多高的取值会明确失败。
- 自动高度跟随输入、程序化写值与运行期配置变化重新测量。量高结果写进 `block-size`，`max-block-size` 由自动高度接管为 `none`，`overflow-y` 按是否顶到上限切换。关闭 `autoSize`、换回单行、替换输入节点或卸载组件时，归还启用前的这三项内联声明及其 priority；只移除作者原本没有写的声明。
- 自动高度按真实排版量高：`line-height: normal` 不按字号推测，`content-box` 与 `border-box` 分别按自己的声明盒计算内距和边框。测量要求 textarea 已连接到带 Window 的 Document，且当前只接受 `writing-mode: horizontal-tb`，其他书写模式会明确失败。没有排版的环境（jsdom 一类单测环境）里取不到写入方向、盒模型或行高，或量出的高度为 0，这时安静跳过，不抛错也不改高度；行数配置非法照旧明确失败。
- `prefix` / `suffix` 在框内放置货币符、单位或图标。
- 自定义皮肤可以读字段共用的角色属性：真实视觉盒、输入、装饰段分别带 `data-xh-field-chrome`、`data-xh-field-input`、`data-xh-field-affix`，单行与 textarea 由 `data-xh-field-layout` 区分。
- 多行且不自动高度时，纵向拖拽由视觉盒承担，拖拽角落在外框的角上，textarea 撑满盒高、自己不出拖拽角；盒内的行内衬与盒尾的清空按钮、后缀不再把拖拽角挤进框里。自动高度时不出拖拽角。
- `outline` 是 `--xh-bg-field` 底、`--xh-border-control` 描边、control 圆角、无阴影，不写 `variant` 时 root 与 control 也落 `data-variant="outline"`；`subtle` 为中性填充、`ghost` 为透明底，两者在悬停与聚焦时浮出描边，聚焦描边一律 `--xh-border-control-focus`。
- 开启 `clearable` 后，清空按钮在空值时收起；有值且可编辑时，指针落在字段盒上或焦点在盒内才显出（触屏上常显），圆形钮、静息字形半透明，粗指针命中区、按压、聚焦与强制色外观与其他字段的框内按钮一致；字段聚焦边界平滑过渡。
- 字数达到 `maxLength` 时换色。一次编辑超出上限时，光标落在保留下来的文本之后。
- `mask` 排值时，`onValueChange` 另带去掉分隔符的 `unmaskedValue`，`maskComplete` 说明是否填满。光标落在排好之后的位置；删掉一个分隔符时光标退到它前面，再删一次才删到字符。只收数字的掩码让移动端弹出数字键盘。
- 放在 FormFieldGroup 内时，未声明的 `disabled` / `readOnly` / `required` / `invalid` 从最近的 Field 或 Form 继承；实例显式写 `false` 时以实例为准。Field 的标签、说明和错误描述链保持挂到 input。
- 输入组由作者组合，组件不预设；固定格式的输入用 `mask`。

### 组合

- 外层放[表单字段](./field)获取标签与错误文本；与[按钮](./button)组成输入组。

### 最佳实践

- `type` 必须正确：移动端软键盘按它切换，写错会增加用户的按键次数。
- 密码框的明暗切换按钮要有可访问名称，并在切换后更新。

### 反模式

- 输入时就报格式错误。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-text-field>` |
| Vue / React 组件 | `XhTextFieldClearTrigger` `XhTextFieldControl` `XhTextFieldCount` `XhTextFieldInput` `XhTextFieldLabel` `XhTextFieldLoading` `XhTextFieldPrefix` `XhTextFieldRoot` `XhTextFieldSuffix` |
| Vue 组合式函数 | `useTextField` |
| 状态机 | `textFieldMachine` |
| 皮肤 | `@xihan-ui/styles/text-field.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `labelled` | `boolean` |  | 作者渲染了 label 部件时置真，由适配器统计而不是判断标题文字是否有值。 为假时可聚焦部件不把 label 的 id 写进 aria-labelledby：指向未渲染的 id 是无效引用，作者写在控件上的 aria-label 也会被它压住。 |
| `ariaLabel` | `string` |  | 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上。 放进字段（字段接线）或渲染了 label 部件时名字以它们为准，aria-labelledby 盖过它。 |
| `value` | `string` |  | 受控值；提供后由宿主决定，状态机不自行修改。 |
| `defaultValue` | `string` |  | 非受控初值。 |
| `type` | `TextFieldType` |  | 单行宿主的输入类型，默认 text；as 为 textarea 时不发该属性。 |
| `placeholder` | `string` |  |  |
| `disabled` | `boolean` |  |  |
| `readOnly` | `boolean` |  |  |
| `required` | `boolean` |  |  |
| `invalid` | `boolean` |  |  |
| `name` | `string` |  | 表单字段名；提供后才参与提交。 |
| `maxLength` | `number` |  | 字数上限，按字素计（组合 emoji、国旗、带变音符的字母都算一个），与 count 同一口径。 原生 maxlength 按 UTF-16 码元计，会把一个 emoji 算成两个以上，因此不投影； 超出的部分由连接层从这次新插入的文本里截掉（与原生 maxlength 同样的做法），输入法组合期间不截、落定时再截。 |
| `mask` | `string` |  | 掩码：`9` 收数字，`a` 收字母，`*` 收字母或数字，其余字符是分隔符、按到那一位时自动补上； 在 9 / a / * / \ 前面写 `\` 即当分隔符原样写出。例如手机号 `999 9999 9999`。 值是排好的串（含分隔符）；非受控初值按它排一遍，受控值按原样显示。 |
| `clearable` | `boolean` |  | 开启清空能力：有值时显示清空按钮、Escape 接管。关闭时按钮带 hidden 收起。 |
| `showCount` | `boolean` |  | 显示字数部件：关闭时 count 部件带 hidden 收起。 |
| `loading` | `boolean` |  | 在途：远程搜索、远程校验进行中。输入框报告 aria-busy，根与盒带 data-loading，loading 部件露出一枚加载环； 输入照常可用，不算禁用也不拦回车。关闭时 loading 部件带 hidden 收起。 |
| `autoSize` | `boolean \| TextFieldAutoSize` |  | 多行宿主的自动高度：按横向书写的真实行盒随内容增高，顶到上限后在 textarea 内部滚动；对象形态固定行数上下限。 |
| `variant` | `ControlVariant` |  | 形态：outline / subtle / ghost，决定底色与描边的绘制方式。默认 outline。 |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定聚焦强调使用哪族颜色。 |
| `size` | `Size` |  | 尺寸：sm / md / lg，决定输入框与清空按钮的几何档位。 |
| `translations` | `Partial<TextFieldTranslations>` |  | 读屏文案；默认英文。 |
| `onValueChange` | `(details: TextFieldValueChangeDetails) => void` |  |  |
| `onValueCommit` | `(details: TextFieldValueCommitDetails) => void` |  | 单行输入框里按下回车时发出，带当前值：搜索框据此发起查询。输入法组合期间的回车是在选字，不算； 多行宿主里回车是换行，也不发；禁用、只读与按住不放的连发都不发。 回车的缺省行为照旧：放在表单里仍会触发表单的隐式提交，不想提交时由宿主拦下。 |
| `onClear` | `() => void` |  | 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `value-change` | `TextFieldValueChangeDetails` | 值变化；detail 为 `{ value: string, unmaskedValue?: string }`，写了 mask 时带去掉分隔符的值 |
| `clear` | — | 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 |
| `value-commit` | `TextFieldValueChangeDetails` | 单行输入框里按下回车；detail 为 `{ value: string, unmaskedValue?: string }`。输入法组合期间、多行宿主、禁用与只读时不发 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhTextFieldCount` | `default` | `TextFieldCountSlotProps` |  |
| `XhTextFieldRoot` | `default` | `TextFieldRootSlotProps` |  |
| `XhTextFieldRoot` | `label` | — |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhTextFieldCount` | `children` | `SlotChildren<TextFieldCountSlotProps>` |  |  |
| `XhTextFieldInput` | `as` | `TextFieldInputHost` |  | 输入框渲染为哪个标签，默认 input；写 textarea 即多行宿主，接入 autoSize 自动高度。 |
| `XhTextFieldRoot` | `label` | `ReactNode` |  | 标题。不给 children 时铺 label 部件。 |
| `XhTextFieldRoot` | `multiline` | `boolean` |  | 不给 children 时输入框铺 textarea（多行，接入 autoSize 自动高度）；手写部件时由 XhTextFieldInput 的 as 决定。 |
| `XhTextFieldRoot` | `children` | `SlotChildren<TextFieldRootSlotProps>` |  |  |

### 状态

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`VALUE.SET` · `VALUE.CLEAR` · `FORM.RESET` · `PRESS.START` · `PRESS.END`

**判据**：`canEdit` · `canClear`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `value` | `string` |  |
| `empty` | `boolean` | 值为空串。作者据此显示占位说明等内容。 |
| `disabled` | `boolean` |  |
| `readOnly` | `boolean` |  |
| `invalid` | `boolean` |  |
| `clearable` | `boolean` |  |
| `atLimit` | `boolean` | 已到达 maxLength：无法再输入，作者据此把字数提示标红。 |
| `count` | `number` | 当前字数，按字素计（一个组合 emoji 算一个）。作者用它渲染 count 部件中的数字。 |
| `maxLength` | `number \| undefined` | 字数上限的原样透传；未设上限时为 undefined，此时只渲染当前字数。 |
| `showCount` | `boolean` | 字数部件当前是否显示（开启了 showCount）。 |
| `loading` | `boolean` | 在途（开启了 loading）。 |
| `unmaskedValue` | `string` | 写了 mask 时去掉分隔符的值；没写 mask 时与 value 相同。 |
| `maskComplete` | `boolean` | 写了 mask 且每个占位符都填上了；没写 mask 时为 false。 |
| `canClear` | `boolean` | 清空按钮当前是否可用（开启 clearable、可编辑、且有值）。 |
| `setValue` | `(next: string) => void` | 直接写值，只受 disabled / readOnly 与 maxLength 约束，与 clearable 无关。 |
| `clear` | `() => void` | 发起清空意图，受 canClear 约束；无条件清空使用 setValue('')。 |
| `autoSize` | `boolean \| TextFieldAutoSize` | 自动高度配置的原样透传；适配器在程序化写值后据此补测一次。 |
| `getRootProps` | `() => T['element']` |  |
| `getControlProps` | `() => T['element']` | 视觉盒；提供后由它绘制描边与聚焦环，未提供时输入框自身作为盒。 |
| `getLabelProps` | `() => T['label']` |  |
| `getInputProps` | `(props?: TextFieldInputProps) => T['input']` | 传 as: 'textarea' 即多行宿主：去除 type、接入自动高度。 |
| `getPrefixProps` | `() => T['element']` | 输入框前的装饰段（货币符、单位、图标）；对读屏隐藏，不参与名字链。 |
| `getSuffixProps` | `() => T['element']` | 输入框后的装饰段；对读屏隐藏，不参与名字链。 |
| `getClearTriggerProps` | `() => T['button']` |  |
| `getLoadingProps` | `() => T['element']` | 在途指示：盒里输入框之后的一枚加载环，对读屏隐藏（在途经输入框的 aria-busy 上报）；未开启 loading 时带 hidden 收起。 |
| `getCountProps` | `() => T['element']` | 字数部件：承载 count / maxLength 两个数字，未开启 showCount 时带 hidden 收起。 |

## 无障碍

### 交互模式

键盘行为沿用 HTML 标准里的[原生文本与搜索输入框](https://html.spec.whatwg.org/multipage/input.html#text-(type=text)-state-and-search-state-(type=search))。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Escape` | focus in input, clearable 且值非空, not disabled/readOnly | 清空值；三个条件缺一即不接管该键，交回给外层与浏览器 |
| `Enter` | focus in 单行 input, not disabled/readOnly, 不在输入法组合中 | 发出 onValueCommit，带当前值；不拦回车的缺省行为，放在表单里照常触发隐式提交。多行宿主里回车是换行，不发；按住不放的连发也不发 |
| `Enter` / `Space` | held in clear-trigger, clearable 且值非空, not disabled/readOnly | 按住期间清空按钮投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下，值清空后按钮藏起一并撤下。清空按钮不占 Tab 位，键盘这一路只在焦点落到它身上时有面 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `prefix` | `aria-hidden` | 'true' |
| `input` | `aria-busy` | 'true'（条件成立时才出现） |
| `input` | `aria-invalid` | 'true' \| 'false' |
| `input` | `aria-label` | props.ariaLabel |
| `input` | `aria-labelledby` | `label` 部件的 id（条件成立时才出现） |
| `input` | `aria-readonly` | 'true' \| 'false' |
| `input` | `aria-required` | 'true' \| 'false' |
| `suffix` | `aria-hidden` | 'true' |
| `loading` | `aria-hidden` | 'true' |
| `clear-trigger` | `aria-label` | label.clearTrigger |
| `count` | `aria-hidden` | 'true' |

## 样式参考

### 皮肤

`@xihan-ui/styles/text-field.css` 按 `[data-scope="text-field"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-text-field` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-at-max` | ''（条件成立时才出现） |
| `root` | `data-disabled` | ''（条件成立时才出现） |
| `root` | `data-empty` | ''（条件成立时才出现） |
| `root` | `data-invalid` | ''（条件成立时才出现） |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-readonly` | ''（条件成立时才出现） |
| `root` | `data-size` | props.size |
| `root` | `data-tone` | props.tone |
| `root` | `data-variant` | 'outline' \| 'subtle' \| 'ghost' |
| `label` | `data-disabled` | ''（条件成立时才出现） |
| `control` | `data-at-max` | ''（条件成立时才出现） |
| `control` | `data-disabled` | ''（条件成立时才出现） |
| `control` | `data-empty` | ''（条件成立时才出现） |
| `control` | `data-invalid` | ''（条件成立时才出现） |
| `control` | `data-loading` | ''（条件成立时才出现） |
| `control` | `data-readonly` | ''（条件成立时才出现） |
| `control` | `data-variant` | 'outline' \| 'subtle' \| 'ghost' |
| `control` | `data-xh-action-owner` | '' |
| `control` | `data-xh-field-chrome` | '' |
| `control` | `data-xh-field-size` | props.size |
| `prefix` | `data-disabled` | ''（条件成立时才出现） |
| `prefix` | `data-xh-field-affix` | 'prefix' |
| `input` | `data-at-max` | ''（条件成立时才出现） |
| `input` | `data-disabled` | ''（条件成立时才出现） |
| `input` | `data-empty` | ''（条件成立时才出现） |
| `input` | `data-invalid` | ''（条件成立时才出现） |
| `input` | `data-xh-field-auto-size` | ''（条件成立时才出现） |
| `input` | `data-xh-field-input` | '' |
| `input` | `data-xh-field-layout` | 'textarea' \| 'single-line' |
| `suffix` | `data-disabled` | ''（条件成立时才出现） |
| `suffix` | `data-xh-field-affix` | 'suffix' |
| `loading` | `data-loading` | ''（条件成立时才出现） |
| `loading` | `data-xh-loading-ring` | '' |
| `clear-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `clear-trigger` | `data-xh-action-control` | '' |
| `clear-trigger` | `data-xh-action-display` | 'has-value' |
| `clear-trigger` | `data-xh-action-has-value` | ''（条件成立时才出现） |
| `clear-trigger` | `data-xh-action-profile` | 'field-inset' |
| `clear-trigger` | `data-xh-action-size` | props.size |
| `clear-trigger` | `data-xh-action-variant` | 'ghost' |
| `clear-trigger` | `data-xh-glyph` | '' |
| `count` | `data-at-max` | ''（条件成立时才出现） |
| `count` | `data-disabled` | ''（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-text-field-action-bg` | `clear-trigger` | `--xh-ink-surface`<br>`background-color` | `default`<br>`focus-visible`<br>`xh-ink-surface` | `--xh-_action-variant-bg-rest` | text-field 的 clear-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-text-field-action-bg-hover` | `clear-trigger` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | text-field 的 clear-trigger 部件 background-color 覆盖槽。 |
| `--xh-text-field-action-bg-pressed` | `clear-trigger` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-bg-pressed` | text-field 的 clear-trigger 部件 background-color 覆盖槽。 |
| `--xh-text-field-action-fg` | `clear-trigger` | `color` | `default`<br>`focus-visible` | `--xh-fg-field-clear` | text-field 的 clear-trigger 部件 color 覆盖槽。 |
| `--xh-text-field-action-fg-hover` | `clear-trigger` | `color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-fg-default` | text-field 的 clear-trigger 部件 color 覆盖槽。 |
| `--xh-text-field-action-font-size` | `clear-trigger` | `font-size` | `default` | `--xh-_text-field-action-font-size` | text-field 的 clear-trigger 部件 font-size 覆盖槽。 |
| `--xh-text-field-action-radius` | `clear-trigger` | `border-radius` | `default`<br>`xh-action-profile=field-inset` | `--xh-shape-circle` | text-field 的 clear-trigger 部件 border-radius 覆盖槽。 |
| `--xh-text-field-action-size` | `clear-trigger` | `block-size`<br>`inline-size`<br>`min-inline-size` | `default`<br>`xh-action-profile=field-inset` | `--xh-_action-profile-visual-size` | text-field 的 clear-trigger 部件 block-size、inline-size、min-inline-size 覆盖槽。 |
| `--xh-text-field-affix-fg` | `prefix`<br>`suffix` | `color` | `xh-field-affix` | `--xh-fg-muted` | text-field 的 prefix、suffix 部件 color 覆盖槽。 |
| `--xh-text-field-affix-fg-disabled` | `prefix`<br>`suffix` | `color` | `disabled`<br>`xh-field-affix` | `--xh-fg-disabled` | text-field 的 prefix、suffix 部件 color 覆盖槽。 |
| `--xh-text-field-affix-font-size` | `prefix`<br>`suffix` | `font-size` | `xh-field-affix` | `--xh-_text-field-font-size` | text-field 的 prefix、suffix 部件 font-size 覆盖槽。 |
| `--xh-text-field-control-bg` | `control` | `background-color` | `xh-field-chrome` | `--xh-_field-variant-bg-rest` | text-field 的 control 部件 background-color 覆盖槽。 |
| `--xh-text-field-control-bg-disabled` | `control` | `background-color` | `disabled`<br>`xh-field-chrome` | `--xh-_field-variant-bg-disabled` | text-field 的 control 部件 background-color 覆盖槽。 |
| `--xh-text-field-control-bg-hover` | `control` | `background-color` | `disabled`<br>`hover`<br>`invalid`<br>`loading`<br>`not(:focus-within)`<br>`not([data-disabled])`<br>`not([data-invalid])`<br>`not([data-loading])`<br>`not([data-readonly])`<br>`readonly`<br>`xh-field-chrome` | `--xh-_field-variant-bg-hover` | text-field 的 control 部件 background-color 覆盖槽。 |
| `--xh-text-field-control-bg-readonly` | `control` | `background-color` | `readonly`<br>`xh-field-chrome` | `--xh-_field-variant-bg-read-only` | text-field 的 control 部件 background-color 覆盖槽。 |
| `--xh-text-field-control-border` | `control` | `border` | `xh-field-chrome` | `--xh-_field-variant-border-rest` | text-field 的 control 部件 border 覆盖槽。 |
| `--xh-text-field-control-border-at-max` | `control` | `border-color` | `at-max`<br>`invalid`<br>`not([data-invalid])` | `--xh-border-at-limit` | text-field 的 control 部件 border-color 覆盖槽。 |
| `--xh-text-field-control-border-focus` | `control` | `border-color`<br>`box-shadow` | `disabled`<br>`focus-within`<br>`not([data-disabled])`<br>`xh-field-chrome` | `--xh-_field-variant-border-focus` | text-field 的 control 部件 border-color、box-shadow 覆盖槽。 |
| `--xh-text-field-control-border-hover` | `control` | `border-color` | `disabled`<br>`hover`<br>`invalid`<br>`loading`<br>`not(:focus-within)`<br>`not([data-disabled])`<br>`not([data-invalid])`<br>`not([data-loading])`<br>`not([data-readonly])`<br>`readonly`<br>`xh-field-chrome` | `--xh-_field-variant-border-hover` | text-field 的 control 部件 border-color 覆盖槽。 |
| `--xh-text-field-control-border-invalid` | `control` | `border-color` | `invalid`<br>`xh-field-chrome` | `--xh-_field-variant-border-invalid` | text-field 的 control 部件 border-color 覆盖槽。 |
| `--xh-text-field-control-fg` | `control` | `color` | `xh-field-chrome` | `--xh-fg-default` | text-field 的 control 部件 color 覆盖槽。 |
| `--xh-text-field-control-gap` | `control` | `gap` | `xh-field-chrome` | `--xh-_text-field-gap` | text-field 的 control 部件 gap 覆盖槽。 |
| `--xh-text-field-control-h` | `control` | `block-size`<br>`min-block-size` | `has([data-xh-field-input][data-xh-field-layout='multi-tag'])`<br>`has([data-xh-field-input][data-xh-field-layout='single-line'])`<br>`has([data-xh-field-input][data-xh-field-layout='textarea'])`<br>`xh-field-chrome`<br>`xh-field-input`<br>`xh-field-layout=multi-tag`<br>`xh-field-layout=single-line`<br>`xh-field-layout=textarea` | `--xh-_text-field-h` | text-field 的 control 部件 block-size、min-block-size 覆盖槽。 |
| `--xh-text-field-control-min-w` | `control`<br>`root` | `min-inline-size` | `default`<br>`xh-field-chrome` | `--xh-control-min-w` | text-field 的 control、root 部件 min-inline-size 覆盖槽。 |
| `--xh-text-field-control-px` | `control` | `padding-inline` | `xh-field-chrome` | `--xh-_text-field-px` | text-field 的 control 部件 padding-inline 覆盖槽。 |
| `--xh-text-field-control-radius` | `control` | `border-radius` | `xh-field-chrome` | `--xh-shape-control` | text-field 的 control 部件 border-radius 覆盖槽。 |
| `--xh-text-field-control-shadow` | `control` | `box-shadow` | `xh-field-chrome` | `none` | text-field 的 control 部件 box-shadow 覆盖槽。 |
| `--xh-text-field-control-w` | `root` | `inline-size`<br>`min-inline-size` | `default` | `--xh-control-w` | text-field 的 root 部件 inline-size、min-inline-size 覆盖槽。 |
| `--xh-text-field-count-fg` | `count` | `color` | `default` | `--xh-fg-muted` | text-field 的 count 部件 color 覆盖槽。 |
| `--xh-text-field-count-fg-at-max` | `count` | `color` | `at-max` | `--xh-fg-warning` | text-field 的 count 部件 color 覆盖槽。 |
| `--xh-text-field-count-fg-disabled` | `count` | `color` | `disabled` | `--xh-fg-disabled` | text-field 的 count 部件 color 覆盖槽。 |
| `--xh-text-field-count-font-size` | `count` | `font-size` | `default` | `--xh-_text-field-action-font-size` | text-field 的 count 部件 font-size 覆盖槽。 |
| `--xh-text-field-gap` | `label`<br>`root` | `gap`<br>`margin-block-end` | `default` | `--xh-space-1` | text-field 的 label、root 部件 gap、margin-block-end 覆盖槽。 |
| `--xh-text-field-icon-size` | `control`<br>`root` | `--xh-icon-size` | `default`<br>`size=lg`<br>`size=sm`<br>`xh-field-chrome` | `--xh-_field-size-glyph-size`<br>`--xh-glyph-size-lg`<br>`--xh-glyph-size-md`<br>`--xh-glyph-size-sm` | text-field 的 control、root 部件 --xh-icon-size 覆盖槽。 |
| `--xh-text-field-input-autofill-bg` | `input` | `box-shadow` | `-webkit-autofill`<br>`autofill`<br>`xh-field-input` | `--xh-bg-canvas` | text-field 的 input 部件 box-shadow 覆盖槽。 |
| `--xh-text-field-input-autofill-fg` | `input` | `-webkit-text-fill-color` | `-webkit-autofill`<br>`autofill`<br>`xh-field-input` | `--xh-fg-default` | text-field 的 input 部件 -webkit-text-fill-color 覆盖槽。 |
| `--xh-text-field-input-fg` | `input` | `color` | `xh-field-input` | `--xh-fg-default` | text-field 的 input 部件 color 覆盖槽。 |
| `--xh-text-field-input-font-size` | `input` | `font-size` | `xh-field-input` | `--xh-_text-field-font-size` | text-field 的 input 部件 font-size 覆盖槽。 |
| `--xh-text-field-input-max-h` | `input` | `max-block-size` | `xh-field-auto-size` | `--xh-viewport-h-sm` | text-field 的 input 部件 max-block-size 覆盖槽。 |
| `--xh-text-field-label-fg` | `label` | `color` | `default` | `--xh-fg-muted` | text-field 的 label 部件 color 覆盖槽。 |
| `--xh-text-field-label-fg-disabled` | `label` | `color` | `disabled` | `--xh-fg-muted` | text-field 的 label 部件 color 覆盖槽。 |
| `--xh-text-field-label-font-size` | `label` | `font-size` | `default` | `--xh-text-label-size` | text-field 的 label 部件 font-size 覆盖槽。 |
| `--xh-text-field-label-font-weight` | `label` | `font-weight` | `default` | `--xh-text-label-weight` | text-field 的 label 部件 font-weight 覆盖槽。 |
| `--xh-text-field-label-gap` | `label` | `margin-block-end` | `default` | `--xh-space-2` | text-field 的 label 部件 margin-block-end 覆盖槽。 |
| `--xh-text-field-loading-duration` | `loading` | `animation` | `xh-loading-ring` | `--xh-motion-loop-spin` | text-field 的 loading 部件 animation 覆盖槽。 |
| `--xh-text-field-loading-fg` | `loading` | `border`<br>`border-color` | `@media (prefers-reduced-motion: reduce)`<br>`@media print`<br>`motion=reduce`<br>`where([data-motion='reduce'])`<br>`xh-loading-ring`<br>`xh-loading-ring=overlay` | `--xh-fg-brand` | text-field 的 loading 部件 border、border-color 覆盖槽。 |
| `--xh-text-field-placeholder-fg` | `input` | `color` | `placeholder`<br>`xh-field-input` | `--xh-fg-subtle` | text-field 的 input 部件 color 覆盖槽。 |
| `--xh-text-field-textarea-py` | `input` | `padding-block` | `xh-field-input`<br>`xh-field-layout=textarea` | `--xh-space-1` | text-field 的 input 部件 padding-block 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 出现 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-text-field-loading-duration`。

共享关键帧 `xh-fade-in` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`color` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
