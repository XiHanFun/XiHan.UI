来源：https://ui.docs.xihanfun.com/components/pin-input

# PinInput 分格输入

把一串短码拆成若干格子，一格一个字符。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/pin-input" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/pin-input.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/pin-input" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/pin-input" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/pin-input.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

每格都是原生输入框，输入一个字符自动跳到下一格；粘贴整串会从落点格起按格铺开

```vue
<script setup lang="ts">
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhPinInputRoot :length="4" placeholder="·">
    <XhPinInputLabel>验证码</XhPinInputLabel>
    <!-- 格间距长在格子自己身上，这层包裹只负责排成一行、不要再加 gap -->
    <div style="display: flex">
      <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
    </div>
  </XhPinInputRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/react";

const cells = Array.from({ length: 4 }, (_, i) => i);

export default function Demo(): ReactNode {
  return (
    <XhPinInputRoot length={4} placeholder="·">
      <XhPinInputLabel>验证码</XhPinInputLabel>
      {/* 格间距长在格子自己身上，这层包裹只负责排成一行、不要再加 gap */}
      <div style={{ display: "flex" }}>
        {cells.map(i => <XhPinInputInput key={i} index={i} />)}
      </div>
    </XhPinInputRoot>
  );
}
```

```html
<xh-pin-input length="4" placeholder="·">
  <div data-xh-part="root">
    <label data-xh-part="label">验证码</label>
    <!-- 格间距长在格子自己身上，这层包裹只负责排成一行、不要再加 gap -->
    <div style="display: flex">
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
    </div>
  </div>
</xh-pin-input>
```

## 组件结构

加粗的是必需部件。

`data-scope="pin-input"`：**`root`** · `label` · `group` · **`input`** · `separator` · `hidden-input`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

次序是标题、分段、表单影子：给了 `label` 才铺标题；一段 `group` 装下 `length` 个格子，每格写上自己的下标；给了 `name` 再带表单影子（`hidden-input`）。要分段（123-456）时手写结构。

标准结构不铺的部件：`separator`。

## 示例

### 一次性验证码

otp 补上 autocomplete=one-time-code，隐藏输入把拼接后的整串交给表单，填满时发出 value-complete

```vue
<script setup lang="ts">
import {
  XhPinInputHiddenInput,
  XhPinInputInput,
  XhPinInputLabel,
  XhPinInputRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const code = ref<string[]>([]);
const submitted = ref("");
</script>

<template>
  <XhPinInputRoot
    v-model:value="code"
    :length="6"
    name="code"
    placeholder="·"
    otp
    @value-complete="submitted = $event.valueAsString"
  >
    <XhPinInputLabel>短信验证码</XhPinInputLabel>
    <div style="display: flex">
      <XhPinInputInput v-for="i in 6" :key="i" :index="i - 1" />
    </div>
    <XhPinInputHiddenInput />
  </XhPinInputRoot>
  <span data-demo-output>填满时拿到：{{ submitted || "（未填满）" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhPinInputHiddenInput,
  XhPinInputInput,
  XhPinInputLabel,
  XhPinInputRoot,
} from "@xihan-ui/react";
import { useState } from "react";

const cells = Array.from({ length: 6 }, (_, i) => i);

export default function Demo(): ReactNode {
  const [code, setCode] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState("");

  return (
    <>
      <XhPinInputRoot
        value={code}
        onValueChange={details => setCode(details.value)}
        length={6}
        name="code"
        placeholder="·"
        otp
        onValueComplete={details => setSubmitted(details.valueAsString)}
      >
        <XhPinInputLabel>短信验证码</XhPinInputLabel>
        <div style={{ display: "flex" }}>
          {cells.map(i => <XhPinInputInput key={i} index={i} />)}
        </div>
        <XhPinInputHiddenInput />
      </XhPinInputRoot>
      <span data-demo-output>{`填满时拿到：${submitted || "（未填满）"}`}</span>
    </>
  );
}
```

```html
<xh-pin-input id="pin-input-otp" length="6" name="code" placeholder="·" otp>
  <div data-xh-part="root">
    <label data-xh-part="label">短信验证码</label>
    <div style="display: flex">
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
    </div>
    <input data-xh-part="hidden-input" />
  </div>
</xh-pin-input>
<span data-demo-output>填满时拿到：<span id="pin-input-otp-value">（未填满）</span></span>

<script type="module">
  const pin = document.getElementById("pin-input-otp");
  const readout = document.getElementById("pin-input-otp-value");

  pin.addEventListener("value-complete", (event) => {
    readout.textContent = event.detail.valueAsString;
  });
</script>
```

### 遮蔽与字符类别

mask 把每格转为密码框，type 决定哪类字符可以输入，其余按键既不进入值也不留在框中

```vue
<script setup lang="ts">
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhPinInputRoot :length="4" mask>
    <XhPinInputLabel>支付密码（遮蔽）</XhPinInputLabel>
    <div style="display: flex">
      <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
    </div>
  </XhPinInputRoot>

  <XhPinInputRoot :length="4" type="alphanumeric">
    <XhPinInputLabel>兑换码（数字与字母）</XhPinInputLabel>
    <div style="display: flex">
      <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
    </div>
  </XhPinInputRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/react";

const cells = Array.from({ length: 4 }, (_, i) => i);

export default function Demo(): ReactNode {
  return (
    <>
      <XhPinInputRoot length={4} mask>
        <XhPinInputLabel>支付密码（遮蔽）</XhPinInputLabel>
        <div style={{ display: "flex" }}>
          {cells.map(i => <XhPinInputInput key={i} index={i} />)}
        </div>
      </XhPinInputRoot>

      <XhPinInputRoot length={4} type="alphanumeric">
        <XhPinInputLabel>兑换码（数字与字母）</XhPinInputLabel>
        <div style={{ display: "flex" }}>
          {cells.map(i => <XhPinInputInput key={i} index={i} />)}
        </div>
      </XhPinInputRoot>
    </>
  );
}
```

```html
<xh-pin-input length="4" mask>
  <div data-xh-part="root">
    <label data-xh-part="label">支付密码（遮蔽）</label>
    <div style="display: flex">
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
    </div>
  </div>
</xh-pin-input>

<xh-pin-input length="4" type="alphanumeric">
  <div data-xh-part="root">
    <label data-xh-part="label">兑换码（数字与字母）</label>
    <div style="display: flex">
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
    </div>
  </div>
</xh-pin-input>
```

### 形态、语气、尺寸与状态

variant 只改变每格的颜色槽位，tone 决定使用哪族颜色、与 variant 正交，跳格与粘贴铺开的行为各档一致；每格的边长随 size 换档；disabled 使每格都带原生 disabled 且不参与提交，read-only 带原生 readonly、可聚焦可选中复制但不可修改，invalid 只做标注、照常可以修改

```vue
<script setup lang="ts">
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/vue";

const variants = ["outline", "subtle", "ghost"] as const;
const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;

// 中间一档不写 size，用 undefined 表达
const sizes = [
  { size: "sm", label: "小" },
  { size: undefined, label: "默认" },
  { size: "lg", label: "大" },
] as const;
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-4)">
    <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)">
      <XhPinInputRoot v-for="v in variants" :key="v" :variant="v" :length="4" placeholder="·">
        <XhPinInputLabel>{{ v }}</XhPinInputLabel>
        <!-- 格间距长在格子自己身上，这层包裹只负责排成一行 -->
        <div style="display: flex">
          <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
        </div>
      </XhPinInputRoot>
    </div>

    <!-- 语气这一行固定 outline，只看语气的差别 -->
    <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)">
      <XhPinInputRoot
        v-for="t in tones"
        :key="t"
        variant="outline"
        :tone="t"
        :length="4"
        placeholder="·"
      >
        <XhPinInputLabel>{{ t }}</XhPinInputLabel>
        <div style="display: flex">
          <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
        </div>
      </XhPinInputRoot>
    </div>

    <div style="display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--xh-space-5)">
      <XhPinInputRoot v-for="s in sizes" :key="s.label" :size="s.size" :length="4" placeholder="·">
        <XhPinInputLabel>{{ s.label }}</XhPinInputLabel>
        <div style="display: flex">
          <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
        </div>
      </XhPinInputRoot>
    </div>

    <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)">
      <XhPinInputRoot :length="4" :default-value="['1', '2', '3', '4']" disabled>
        <XhPinInputLabel>禁用</XhPinInputLabel>
        <div style="display: flex">
          <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
        </div>
      </XhPinInputRoot>

      <XhPinInputRoot :length="4" :default-value="['8', '1', '9', '2']" read-only>
        <XhPinInputLabel>只读</XhPinInputLabel>
        <div style="display: flex">
          <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
        </div>
      </XhPinInputRoot>

      <XhPinInputRoot :length="4" :default-value="['1', '2', '3', '4']" invalid>
        <XhPinInputLabel>校验失败</XhPinInputLabel>
        <div style="display: flex">
          <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
        </div>
      </XhPinInputRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/react";

const variants = ["outline", "subtle", "ghost"] as const;
const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;

// 中间一档不写 size，用 undefined 表达
const sizes = [
  { size: "sm", label: "小" },
  { size: undefined, label: "默认" },
  { size: "lg", label: "大" },
] as const;
const cells = Array.from({ length: 4 }, (_, i) => i);

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-4)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-5)" }}>
        {variants.map(v => (
          <XhPinInputRoot key={v} variant={v} length={4} placeholder="·">
            <XhPinInputLabel>{v}</XhPinInputLabel>
            {/* 格间距长在格子自己身上，这层包裹只负责排成一行 */}
            <div style={{ display: "flex" }}>
              {cells.map(i => <XhPinInputInput key={i} index={i} />)}
            </div>
          </XhPinInputRoot>
        ))}
      </div>

      {/* 语气这一行固定 outline，只看语气的差别 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-5)" }}>
        {tones.map(t => (
          <XhPinInputRoot
            key={t}
            variant="outline"
            tone={t}
            length={4}
            placeholder="·"
          >
            <XhPinInputLabel>{t}</XhPinInputLabel>
            <div style={{ display: "flex" }}>
              {cells.map(i => <XhPinInputInput key={i} index={i} />)}
            </div>
          </XhPinInputRoot>
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "var(--xh-space-5)" }}>
        {sizes.map(s => (
          <XhPinInputRoot key={s.label} size={s.size} length={4} placeholder="·">
            <XhPinInputLabel>{s.label}</XhPinInputLabel>
            <div style={{ display: "flex" }}>
              {cells.map(i => <XhPinInputInput key={i} index={i} />)}
            </div>
          </XhPinInputRoot>
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-5)" }}>
        <XhPinInputRoot length={4} defaultValue={["1", "2", "3", "4"]} disabled>
          <XhPinInputLabel>禁用</XhPinInputLabel>
          <div style={{ display: "flex" }}>
            {cells.map(i => <XhPinInputInput key={i} index={i} />)}
          </div>
        </XhPinInputRoot>

        <XhPinInputRoot length={4} defaultValue={["8", "1", "9", "2"]} readOnly>
          <XhPinInputLabel>只读</XhPinInputLabel>
          <div style={{ display: "flex" }}>
            {cells.map(i => <XhPinInputInput key={i} index={i} />)}
          </div>
        </XhPinInputRoot>

        <XhPinInputRoot length={4} defaultValue={["1", "2", "3", "4"]} invalid>
          <XhPinInputLabel>校验失败</XhPinInputLabel>
          <div style={{ display: "flex" }}>
            {cells.map(i => <XhPinInputInput key={i} index={i} />)}
          </div>
        </XhPinInputRoot>
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4)">
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)">
    <xh-pin-input variant="outline" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">outline</label>
        <!-- 格间距长在格子自己身上，这层包裹只负责排成一行 -->
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input variant="subtle" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">subtle</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input variant="ghost" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">ghost</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>
  </div>

  <!-- 语气这一行固定 outline，只看语气的差别 -->
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)">
    <xh-pin-input variant="outline" tone="brand" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">brand</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input variant="outline" tone="neutral" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">neutral</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input variant="outline" tone="success" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">success</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input variant="outline" tone="warning" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">warning</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input variant="outline" tone="danger" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">danger</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input variant="outline" tone="info" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">info</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--xh-space-5)">
    <xh-pin-input size="sm" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">小</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <!-- 中间一档不写 size -->
    <xh-pin-input length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">默认</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input size="lg" length="4" placeholder="·">
      <div data-xh-part="root">
        <label data-xh-part="label">大</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-5)">
    <xh-pin-input length="4" default-value="1234" disabled>
      <div data-xh-part="root">
        <label data-xh-part="label">禁用</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input length="4" default-value="8192" read-only>
      <div data-xh-part="root">
        <label data-xh-part="label">只读</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>

    <xh-pin-input length="4" default-value="1234" invalid>
      <div data-xh-part="root">
        <label data-xh-part="label">校验失败</label>
        <div style="display: flex">
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
          <input data-xh-part="input" />
        </div>
      </div>
    </xh-pin-input>
  </div>
</div>
```

### 分组排布

格子由作者逐个写出，中间可插入任意内容；下标接续排列，跳格与整串粘贴仍按文档序进行

```vue
<script setup lang="ts">
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhPinInputRoot :length="6" type="alphanumeric" placeholder="·">
    <XhPinInputLabel>邀请码（3 + 3）</XhPinInputLabel>
    <div style="display: flex; align-items: center">
      <XhPinInputInput v-for="i in 3" :key="`a${i}`" :index="i - 1" />
      <span style="margin-inline: 8px">—</span>
      <XhPinInputInput v-for="i in 3" :key="`b${i}`" :index="i + 2" />
    </div>
  </XhPinInputRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/react";

const head = [0, 1, 2];
const tail = [3, 4, 5];

export default function Demo(): ReactNode {
  return (
    <XhPinInputRoot length={6} type="alphanumeric" placeholder="·">
      <XhPinInputLabel>邀请码（3 + 3）</XhPinInputLabel>
      <div style={{ display: "flex", alignItems: "center" }}>
        {head.map(i => <XhPinInputInput key={`a${i}`} index={i} />)}
        <span style={{ marginInline: "8px" }}>—</span>
        {tail.map(i => <XhPinInputInput key={`b${i}`} index={i} />)}
      </div>
    </XhPinInputRoot>
  );
}
```

```html
<xh-pin-input length="6" type="alphanumeric" placeholder="·">
  <div data-xh-part="root">
    <label data-xh-part="label">邀请码（3 + 3）</label>
    <div style="display: flex; align-items: center">
      <input data-xh-part="input" index="0" />
      <input data-xh-part="input" index="1" />
      <input data-xh-part="input" index="2" />
      <span style="margin-inline: 8px">—</span>
      <input data-xh-part="input" index="3" />
      <input data-xh-part="input" index="4" />
      <input data-xh-part="input" index="5" />
    </div>
  </div>
</xh-pin-input>
```

### 填满才可提交

每格都有字符才算填满，作者据此启用提交按钮；重填一次清空整组

```vue
<script setup lang="ts">
import { XhButton, XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const submitted = ref("");

function reset(clear: () => void) {
  clear();
  submitted.value = "";
}
</script>

<template>
  <XhPinInputRoot v-slot="{ complete, valueAsString, clear }" :length="4" placeholder="·">
    <XhPinInputLabel>兑换码</XhPinInputLabel>
    <div style="display: flex">
      <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
    </div>
    <div style="display: flex; gap: 8px">
      <XhButton size="sm" :disabled="!complete" @click="submitted = valueAsString">提交</XhButton>
      <XhButton variant="outline" size="sm" @click="reset(clear)">重填</XhButton>
    </div>
  </XhPinInputRoot>
  <span data-demo-output>{{ submitted ? `已提交：${submitted}` : "四格都填满才能提交" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/react";
import { useState } from "react";

const cells = Array.from({ length: 4 }, (_, i) => i);

export default function Demo(): ReactNode {
  const [submitted, setSubmitted] = useState("");

  function reset(clear: () => void): void {
    clear();
    setSubmitted("");
  }

  return (
    <>
      <XhPinInputRoot length={4} placeholder="·">
        {({ complete, valueAsString, clear }) => (
          <>
            <XhPinInputLabel>兑换码</XhPinInputLabel>
            <div style={{ display: "flex" }}>
              {cells.map(i => <XhPinInputInput key={i} index={i} />)}
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <XhButton size="sm" disabled={!complete} onClick={() => setSubmitted(valueAsString)}>提交</XhButton>
              <XhButton variant="outline" size="sm" onClick={() => reset(clear)}>重填</XhButton>
            </div>
          </>
        )}
      </XhPinInputRoot>
      <span data-demo-output>{submitted ? `已提交：${submitted}` : "四格都填满才能提交"}</span>
    </>
  );
}
```

```html
<form id="pin-input-complete-form">
  <xh-pin-input id="pin-input-complete" length="4" placeholder="·">
    <div data-xh-part="root">
      <label data-xh-part="label">兑换码</label>
      <div style="display: flex">
        <input data-xh-part="input" />
        <input data-xh-part="input" />
        <input data-xh-part="input" />
        <input data-xh-part="input" />
      </div>
      <div style="display: flex; gap: 8px">
        <xh-button id="pin-input-complete-submit" size="sm" disabled>
          <button data-xh-part="root">提交</button>
        </xh-button>
        <!-- 重填走原生表单重置，组件认它并把整组清回落点 -->
        <xh-button type="reset" variant="outline" size="sm">
          <button data-xh-part="root">重填</button>
        </xh-button>
      </div>
    </div>
  </xh-pin-input>
  <span id="pin-input-complete-readout" data-demo-output>四格都填满才能提交</span>
</form>

<script type="module">
  const form = document.getElementById("pin-input-complete-form");
  const pin = document.getElementById("pin-input-complete");
  const root = pin.querySelector('[data-xh-part="root"]');
  const submit = document.getElementById("pin-input-complete-submit");
  const readout = document.getElementById("pin-input-complete-readout");
  let code = "";

  // 填满与否由组件写在根上，照它点亮提交按钮
  function sync() {
    submit.disabled = !root.hasAttribute("data-complete");
  }

  new MutationObserver(sync).observe(root, {
    attributes: true,
    attributeFilter: ["data-complete"],
  });
  sync();

  pin.addEventListener("value-change", (event) => (code = event.detail.valueAsString));
  submit.addEventListener("click", () => (readout.textContent = `已提交：${code}`));
  form.addEventListener("reset", () => (readout.textContent = "四格都填满才能提交"));
</script>
```

### 自定义准入字符

pattern 是一段正则源码，逐个字符整格匹配；写法无效时退回 type 的准入表

```vue
<script setup lang="ts">
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/vue";
</script>

<template>
  <!-- 十六进制：准入放宽到 A-F，type 也一并改成 alphanumeric，
       否则移动端弹的还是数字键盘、那几个字母敲不进来 -->
  <XhPinInputRoot :length="6" type="alphanumeric" pattern="[0-9A-Fa-f]" placeholder="·">
    <XhPinInputLabel>颜色值（十六进制）</XhPinInputLabel>
    <div style="display: flex">
      <XhPinInputInput v-for="i in 6" :key="i" :index="i - 1" />
    </div>
  </XhPinInputRoot>

  <!-- 只收这四个字，粘贴整串时同样按它过滤 -->
  <XhPinInputRoot :length="4" type="alphanumeric" pattern="[上下左右]" placeholder="·">
    <XhPinInputLabel>方向口令</XhPinInputLabel>
    <div style="display: flex">
      <XhPinInputInput v-for="i in 4" :key="i" :index="i - 1" />
    </div>
  </XhPinInputRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPinInputInput, XhPinInputLabel, XhPinInputRoot } from "@xihan-ui/react";

const six = Array.from({ length: 6 }, (_, i) => i);
const four = Array.from({ length: 4 }, (_, i) => i);

export default function Demo(): ReactNode {
  return (
    <>
      {/* 十六进制：准入放宽到 A-F，type 也一并改成 alphanumeric，
          否则移动端弹的还是数字键盘、那几个字母敲不进来 */}
      <XhPinInputRoot length={6} type="alphanumeric" pattern="[0-9A-Fa-f]" placeholder="·">
        <XhPinInputLabel>颜色值（十六进制）</XhPinInputLabel>
        <div style={{ display: "flex" }}>
          {six.map(i => <XhPinInputInput key={i} index={i} />)}
        </div>
      </XhPinInputRoot>

      {/* 只收这四个字，粘贴整串时同样按它过滤 */}
      <XhPinInputRoot length={4} type="alphanumeric" pattern="[上下左右]" placeholder="·">
        <XhPinInputLabel>方向口令</XhPinInputLabel>
        <div style={{ display: "flex" }}>
          {four.map(i => <XhPinInputInput key={i} index={i} />)}
        </div>
      </XhPinInputRoot>
    </>
  );
}
```

```html
<!-- 十六进制：准入放宽到 A-F，type 也一并改成 alphanumeric，
     否则移动端弹的还是数字键盘、那几个字母敲不进来 -->
<xh-pin-input length="6" type="alphanumeric" pattern="[0-9A-Fa-f]" placeholder="·">
  <div data-xh-part="root">
    <label data-xh-part="label">颜色值（十六进制）</label>
    <div style="display: flex">
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
    </div>
  </div>
</xh-pin-input>

<!-- 只收这四个字，粘贴整串时同样按它过滤 -->
<xh-pin-input length="4" type="alphanumeric" pattern="[上下左右]" placeholder="·">
  <div data-xh-part="root">
    <label data-xh-part="label">方向口令</label>
    <div style="display: flex">
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
      <input data-xh-part="input" />
    </div>
  </div>
</xh-pin-input>
```

## 设计指引

### 何时使用

- 一次性验证码、支付密码、邀请码等定长的短串。

### 何时不用

- 长度不固定或较长时，使用[文本字段](./text-field)。
- 输入密码时，使用 `type="password"` 的文本输入，密码管理器能识别它。

### 相近组件

- [文本字段](./text-field)：一个输入框，`mask` 也能排出固定格式，长度可以不固定；本组件按 `length` 铺出几格、每格一个字符，按顺序逐格录入，粘贴整串时按格拆开。一般的文本与编号选它。
- [密码输入](./password-input)：长度不定的密码，带显隐切换、大写锁定提示与强度条；登录与注册的密码选它。

### 特性

- 按顺序录入：焦点落在第一个空格上，尚未轮到的格子既不可点击、也不是 Tab 停靠点；回退修改已填的格子照常可用，填满之后任一格都可修改。值被外部整份改写（如提交失败后清空）时，焦点若在组内即回到第一个空格。`readOnly` 与 `disabled` 不设此限制。
- 粘贴整串时按格拆开填入。
- `group` 与 `separator` 把格子分段排列（123-456），下标仍按文档序计算。

### 组合

- 与[表单](./form)配合，填满后才允许提交。

### 最佳实践

- 验证码务必开启 `otp`，否则短信中的码需要用户手动输入。
- 填满后自动提交，不让用户再寻找按钮。

### 反模式

- 格数超过八个，视觉上不再是一串短码。
- 遮蔽验证码，用户无法看到输错的位置。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-pin-input>` |
| Vue / React 组件 | `XhPinInputGroup` `XhPinInputHiddenInput` `XhPinInputInput` `XhPinInputLabel` `XhPinInputRoot` `XhPinInputSeparator` |
| Vue 组合式函数 | `usePinInput` |
| 状态机 | `pinInputMachine` |
| 皮肤 | `@xihan-ui/styles/pin-input.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `labelled` | `boolean` |  | 作者渲染了 label 部件时置真，由适配器统计而不是判断标题文字是否有值。 为假时可聚焦部件不把 label 的 id 写进 aria-labelledby：指向未渲染的 id 是无效引用，作者写在控件上的 aria-label 也会被它压住。 |
| `ariaLabel` | `string` |  | 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上。 放进字段（字段接线）或渲染了 label 部件时名字以它们为准，aria-labelledby 盖过它。 |
| `value` | `string[]` |  | 逐格的值。提供即受控：cell 直读 prop，写入只发 onValueChange 不落内部值。 |
| `defaultValue` | `string[]` |  |  |
| `length` | `number` |  | 格数，默认 6。值的长度恒归一到它。 |
| `type` | `PinInputType` |  | 接受的字符类别，默认 numeric。同时决定移动端弹出的键盘类型。 |
| `pattern` | `string` |  | 自定义准入：一段正则源码，逐个字符整格匹配（内部自动加首尾锚与 u 标志， 因此写 `[0-9A-Fa-f]` 即可，不必自行写 `^...$`）。提供后覆盖 type 的准入表。 弹出的键盘类型仍由 type 决定：准入放宽到字母时需要把 type 一并修改， 否则移动端弹出的仍是数字键盘，用户无法输入这些字符。 无法编译为正则时回退为 type 的准入表，不抛错。 |
| `mask` | `boolean` |  | 遮蔽显示：输入框改为 type=password。 |
| `otp` | `boolean` |  | 一次性验证码：补充 autocomplete=one-time-code，短信验证码才能被系统自动填入。 |
| `placeholder` | `string` |  | 空格子的占位字符。 |
| `disabled` | `boolean` |  | 禁用：每格都带原生 disabled（不可聚焦、不可输入），隐藏输入不参与提交。 |
| `readOnly` | `boolean` |  | 只读：每格仍可聚焦、可复制，不可写入；隐藏输入照常参与提交。 |
| `required` | `boolean` |  | 必填标注：每格都带原生 required。 |
| `invalid` | `boolean` |  | 校验失败标注。 |
| `blurOnComplete` | `boolean` |  | 填满即移走焦点，常用于填满后自动提交的表单。 |
| `name` | `string` |  | 表单字段名；提供后隐藏输入才带 name，整串值随表单一并提交。 |
| `variant` | `ControlVariant` |  | 形态：outline / subtle / ghost，决定底色与描边的绘制方式。默认 outline。 |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。 |
| `translations` | `Partial<PinInputTranslations>` |  |  |
| `onValueChange` | `(details: PinInputValueChangeDetails) => void` |  | value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 |
| `onValueComplete` | `(details: PinInputValueChangeDetails) => void` |  | 每格都填满时触发；值未实际变化时不重复触发。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `value-change` | `PinInputValueChangeDetails` | 值变化；detail 为 `{ value: string[], valueAsString: string }` |
| `value-complete` | `PinInputValueChangeDetails` | 每格都填满；detail 同上 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhPinInputRoot` | `default` | `PinInputRootSlotProps` |  |
| `XhPinInputRoot` | `label` | — | 不写默认插槽时标题的内容，代替 label 文字。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhPinInputInput` | `index` | `number \| string` | 是 | 下标由作者声明；兼收字符串，与另外两个适配器读取的是同一份声明。 |
| `XhPinInputRoot` | `label` | `ReactNode` |  | 标题。不给 children 时铺 label 部件。 |
| `XhPinInputRoot` | `children` | `SlotChildren<PinInputRootSlotProps>` |  |  |

### 状态

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`VALUE.SET` · `VALUE.FILL` · `VALUE.CLEAR_AT` · `VALUE.CLEAR` · `INPUT.FOCUS` · `INPUT.BLUR` · `FORM.RESET`

**判据**：`canEdit`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `value` | `string[]` | 逐格的值，长度恒等于 length。 |
| `valueAsString` | `string` |  |
| `complete` | `boolean` | 每格都已填满。作者据此启用提交按钮。 |
| `length` | `number` |  |
| `focusedIndex` | `number` | 焦点应落在哪一格；焦点在组外时为 -1。按顺序录入时它不会越过第一个空格。 |
| `disabled` | `boolean` |  |
| `readOnly` | `boolean` |  |
| `invalid` | `boolean` |  |
| `setValue` | `(next: string[]) => void` |  |
| `clear` | `() => void` |  |
| `getRootProps` | `() => T['element']` |  |
| `getLabelProps` | `() => T['label']` |  |
| `getGroupProps` | `() => T['element']` | 相邻的几格划为一段（123-456 这类分段写法）；纯排版，不参与下标计算。 |
| `getInputProps` | `(props: PinInputInputProps) => T['input']` |  |
| `getSeparatorProps` | `() => T['element']` | 段与段之间的分隔；对读屏隐藏，朗读只会打断验证码。 |
| `getHiddenInputProps` | `() => T['input']` | 整份验证码的表单出口：一份 type=hidden 的原生输入，随表单提交拼接后的串。 |

## 无障碍

### 交互模式

键盘行为沿用 HTML 标准里的[原生文本与搜索输入框](https://html.spec.whatwg.org/multipage/input.html#text-(type=text)-state-and-search-state-(type=search))。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `ArrowRight` | focus in a box, not disabled | 焦点移到下一格；越不过第一个空格，已在末格则不动，不回绕 |
| `ArrowLeft` | focus in a box, not disabled | 焦点移到上一格；已在首格则不动，不回绕 |
| `Home` | focus in a box, not disabled | 焦点移到首格 |
| `End` | focus in a box, not disabled | 焦点移到最后一格可落焦的格子：填满时是末格，还有空格时是第一个空格 |
| `Backspace` | focus in a box, not disabled | 本格有值则清本格；本格为空则退回上一格并清掉上一格 |
| `Delete` | focus in a box, not disabled | 清掉本格，焦点不动 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-label` | props.ariaLabel |
| `root` | `aria-labelledby` | `label` 部件的 id（条件成立时才出现） |
| `root` | `role` | 'group' |
| `input` | `aria-invalid` | 'true' \| 'false' |
| `input` | `aria-label` | label.input(index + 1, length) |
| `separator` | `aria-hidden` | 'true' |

## 样式参考

### 皮肤

`@xihan-ui/styles/pin-input.css` 按 `[data-scope="pin-input"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-pin-input` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-complete` | ''（条件成立时才出现） |
| `root` | `data-disabled` | ''（条件成立时才出现） |
| `root` | `data-invalid` | ''（条件成立时才出现） |
| `root` | `data-readonly` | ''（条件成立时才出现） |
| `root` | `data-size` | props.size |
| `root` | `data-tone` | props.tone |
| `root` | `data-variant` | 'outline' \| 'subtle' \| 'ghost' |
| `label` | `data-disabled` | ''（条件成立时才出现） |
| `group` | `data-disabled` | ''（条件成立时才出现） |
| `group` | `data-invalid` | ''（条件成立时才出现） |
| `input` | `data-disabled` | ''（条件成立时才出现） |
| `input` | `data-empty` | ''（条件成立时才出现） |
| `input` | `data-focus` | ''（条件成立时才出现） |
| `input` | `data-index` | 数值 |
| `input` | `data-invalid` | ''（条件成立时才出现） |
| `input` | `data-readonly` | ''（条件成立时才出现） |
| `input` | `data-variant` | 'outline' \| 'subtle' \| 'ghost' |
| `input` | `data-xh-field-chrome` | '' |
| `input` | `data-xh-field-size` | props.size |
| `separator` | `data-disabled` | ''（条件成立时才出现） |
| `hidden-input` | `data-xh-visually-hidden` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-pin-input-box-autofill-bg` | `input` | `box-shadow` | `-webkit-autofill`<br>`autofill` | `--xh-bg-canvas` | pin-input 的 input 部件 box-shadow 覆盖槽。 |
| `--xh-pin-input-box-autofill-fg` | `input` | `-webkit-text-fill-color` | `-webkit-autofill`<br>`autofill` | `--xh-fg-default` | pin-input 的 input 部件 -webkit-text-fill-color 覆盖槽。 |
| `--xh-pin-input-box-bg` | `input` | `background-color` | `xh-field-chrome` | `--xh-_field-variant-bg-rest` | pin-input 的 input 部件 background-color 覆盖槽。 |
| `--xh-pin-input-box-bg-disabled` | `input` | `background-color` | `disabled`<br>`xh-field-chrome` | `--xh-_field-variant-bg-disabled` | pin-input 的 input 部件 background-color 覆盖槽。 |
| `--xh-pin-input-box-bg-hover` | `input` | `background-color` | `disabled`<br>`hover`<br>`invalid`<br>`loading`<br>`not(:focus-within)`<br>`not([data-disabled])`<br>`not([data-invalid])`<br>`not([data-loading])`<br>`not([data-readonly])`<br>`readonly`<br>`xh-field-chrome` | `--xh-_field-variant-bg-hover` | pin-input 的 input 部件 background-color 覆盖槽。 |
| `--xh-pin-input-box-bg-readonly` | `input` | `background-color` | `readonly`<br>`xh-field-chrome` | `--xh-_field-variant-bg-read-only` | pin-input 的 input 部件 background-color 覆盖槽。 |
| `--xh-pin-input-box-border` | `input` | `border` | `xh-field-chrome` | `--xh-_field-variant-border-rest` | pin-input 的 input 部件 border 覆盖槽。 |
| `--xh-pin-input-box-border-complete` | `input`<br>`root` | `border-color` | `complete`<br>`invalid`<br>`not([data-invalid], :disabled)` | `--xh-_pin-input-accent` | pin-input 的 input、root 部件 border-color 覆盖槽。 |
| `--xh-pin-input-box-border-focus` | `input` | `border-color`<br>`box-shadow` | `disabled`<br>`focus`<br>`focus-within`<br>`not([data-disabled])`<br>`xh-field-chrome` | `--xh-_field-variant-border-focus` | pin-input 的 input 部件 border-color、box-shadow 覆盖槽。 |
| `--xh-pin-input-box-border-hover` | `input` | `border-color` | `disabled`<br>`hover`<br>`invalid`<br>`loading`<br>`not(:focus-within)`<br>`not([data-disabled])`<br>`not([data-invalid])`<br>`not([data-loading])`<br>`not([data-readonly])`<br>`readonly`<br>`xh-field-chrome` | `--xh-_field-variant-border-hover` | pin-input 的 input 部件 border-color 覆盖槽。 |
| `--xh-pin-input-box-border-invalid` | `input` | `border-color` | `invalid`<br>`xh-field-chrome` | `--xh-_field-variant-border-invalid` | pin-input 的 input 部件 border-color 覆盖槽。 |
| `--xh-pin-input-box-fg` | `input` | `color` | `xh-field-chrome` | `--xh-fg-default` | pin-input 的 input 部件 color 覆盖槽。 |
| `--xh-pin-input-box-font-size` | `input` | `font-size` | `default` | `--xh-_pin-input-box-font-size` | pin-input 的 input 部件 font-size 覆盖槽。 |
| `--xh-pin-input-box-gap` | `input` | `margin-inline-start` | `default` | `--xh-_pin-input-box-gap` | pin-input 的 input 部件 margin-inline-start 覆盖槽。 |
| `--xh-pin-input-box-radius` | `input` | `border-radius` | `xh-field-chrome` | `--xh-shape-control` | pin-input 的 input 部件 border-radius 覆盖槽。 |
| `--xh-pin-input-box-shadow` | `input` | `box-shadow` | `xh-field-chrome` | `none` | pin-input 的 input 部件 box-shadow 覆盖槽。 |
| `--xh-pin-input-box-size` | `input` | `block-size`<br>`inline-size`<br>`min-block-size` | `default`<br>`has([data-xh-field-input][data-xh-field-layout='multi-tag'])`<br>`has([data-xh-field-input][data-xh-field-layout='single-line'])`<br>`has([data-xh-field-input][data-xh-field-layout='textarea'])`<br>`xh-field-chrome`<br>`xh-field-input`<br>`xh-field-layout=multi-tag`<br>`xh-field-layout=single-line`<br>`xh-field-layout=textarea` | `--xh-_pin-input-box-size` | pin-input 的 input 部件 block-size、inline-size、min-block-size 覆盖槽。 |
| `--xh-pin-input-gap` | `label`<br>`root` | `gap`<br>`margin-block-end` | `default` | `--xh-space-1` | pin-input 的 label、root 部件 gap、margin-block-end 覆盖槽。 |
| `--xh-pin-input-label-fg` | `label` | `color` | `default` | `--xh-fg-muted` | pin-input 的 label 部件 color 覆盖槽。 |
| `--xh-pin-input-label-fg-disabled` | `label` | `color` | `disabled` | `--xh-fg-muted` | pin-input 的 label 部件 color 覆盖槽。 |
| `--xh-pin-input-label-font-size` | `label` | `font-size` | `default` | `--xh-text-label-size` | pin-input 的 label 部件 font-size 覆盖槽。 |
| `--xh-pin-input-label-font-weight` | `label` | `font-weight` | `default` | `--xh-text-label-weight` | pin-input 的 label 部件 font-weight 覆盖槽。 |
| `--xh-pin-input-label-gap` | `label` | `margin-block-end` | `default` | `--xh-space-2` | pin-input 的 label 部件 margin-block-end 覆盖槽。 |
| `--xh-pin-input-placeholder-fg` | `input` | `color` | `placeholder` | `--xh-fg-subtle` | pin-input 的 input 部件 color 覆盖槽。 |
| `--xh-pin-input-separator-fg` | `separator` | `color` | `default` | `--xh-fg-muted` | pin-input 的 separator 部件 color 覆盖槽。 |
| `--xh-pin-input-separator-fg-disabled` | `separator` | `color` | `disabled` | `--xh-fg-disabled` | pin-input 的 separator 部件 color 覆盖槽。 |
| `--xh-pin-input-separator-font-size` | `separator` | `font-size` | `default` | `--xh-_pin-input-box-font-size` | pin-input 的 separator 部件 font-size 覆盖槽。 |
| `--xh-pin-input-separator-gap` | `separator` | `margin-inline` | `default` | `--xh-_pin-input-box-gap` | pin-input 的 separator 部件 margin-inline 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

本组件皮肤不含过渡与关键帧，也没有脚本驱动的动效：状态一变，外观立即到位。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
