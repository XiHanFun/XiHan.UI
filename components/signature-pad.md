来源：https://ui.docs.xihanfun.com/components/signature-pad

# SignaturePad 签名板

用指针书写的画布：按下落笔、移动成迹、抬起收笔，输出可缩放、可直接提交的 SVG；签名数据可存下后原样回显，逐步撤销与重做。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/signature-pad" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/signature-pad.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/signature-pad" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/signature-pad" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/signature-pad.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一块画布加一条笔迹路径即可：按下落笔、移动成迹、抬起收笔

```vue
<script setup lang="ts">
import { XhSignaturePadControl, XhSignaturePadPath, XhSignaturePadRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhSignaturePadRoot style="max-inline-size: 22rem">
    <!-- 画布是 svg，笔迹全落在它里面那一条 path 上 -->
    <XhSignaturePadControl>
      <XhSignaturePadPath />
    </XhSignaturePadControl>
  </XhSignaturePadRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhSignaturePadControl, XhSignaturePadPath, XhSignaturePadRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhSignaturePadRoot style={{ maxInlineSize: "22rem" }}>
      {/* 画布是 svg，笔迹全落在它里面那一条 path 上 */}
      <XhSignaturePadControl>
        <XhSignaturePadPath />
      </XhSignaturePadControl>
    </XhSignaturePadRoot>
  );
}
```

```html
<xh-signature-pad>
  <div data-xh-part="root" style="max-inline-size: 22rem">
    <!-- 画布是 svg，笔迹全落在它里面那一条 path 上 -->
    <svg data-xh-part="control">
      <path data-xh-part="path"></path>
    </svg>
  </div>
</xh-signature-pad>
```

## 组件结构

加粗的是必需部件。

`data-scope="signature-pad"`：**`root`** · `label` · **`control`** · `guide` · **`path`** · `undo-trigger` · `redo-trigger` · `clear-trigger` · `status` · `hidden-input`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

次序是标题、画布（先基准线、后笔迹）、清空按钮、状态，给了 `name` 再带表单影子；清空按钮的字与状态句取 translations。Web Components 里标题可以写在宿主的直接子节点 `slot="label"` 上接管。

标准结构不铺的部件：`undo-trigger` · `redo-trigger`。

## 示例

### 标题、基准线与清空

基准线是纯画面（带 aria-hidden），清空按钮是原生 button，读屏朗读的是 translations 中的文案

```vue
<script setup lang="ts">
import {
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadLabel,
  XhSignaturePadPath,
  XhSignaturePadRoot,
} from "@xihan-ui/vue";
</script>

<template>
  <XhSignaturePadRoot
    :translations="{ label: '手写签名', clearTrigger: '清空签名' }"
    style="max-inline-size: 22rem"
  >
    <XhSignaturePadLabel>请在下方签名</XhSignaturePadLabel>
    <XhSignaturePadControl>
      <XhSignaturePadGuide />
      <XhSignaturePadPath />
    </XhSignaturePadControl>
    <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
  </XhSignaturePadRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadLabel,
  XhSignaturePadPath,
  XhSignaturePadRoot,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhSignaturePadRoot
      translations={{ label: "手写签名", clearTrigger: "清空签名" }}
      style={{ maxInlineSize: "22rem" }}
    >
      <XhSignaturePadLabel>请在下方签名</XhSignaturePadLabel>
      <XhSignaturePadControl>
        <XhSignaturePadGuide />
        <XhSignaturePadPath />
      </XhSignaturePadControl>
      <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
    </XhSignaturePadRoot>
  );
}
```

```html
<xh-signature-pad id="xh-signature-guide">
  <div data-xh-part="root" style="max-inline-size: 22rem">
    <span data-xh-part="label">请在下方签名</span>
    <svg data-xh-part="control">
      <line data-xh-part="guide"></line>
      <path data-xh-part="path"></path>
    </svg>
    <button data-xh-part="clear-trigger">清空</button>
  </div>
</xh-signature-pad>

<script type="module">
  // 文案是对象，只走 property；属性装不下它
  document.getElementById("xh-signature-guide").translations = {
    label: "手写签名",
    clearTrigger: "清空签名",
  };
</script>
```

### 参与表单

提供 name 后带上表单影子，提交的是一份独立 SVG；表单重置会把画布清空

```vue
<script setup lang="ts">
import {
  XhButton,
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadHiddenInput,
  XhSignaturePadLabel,
  XhSignaturePadPath,
  XhSignaturePadRoot,
  XhSignaturePadStatus,
} from "@xihan-ui/vue";
</script>

<template>
  <form style="display: flex; flex-direction: column; gap: 12px; max-inline-size: 22rem" @submit.prevent>
    <XhSignaturePadRoot
      name="signature"
      required
      :translations="{ clearTrigger: '清空签名', statusEmpty: '尚未签名', statusSigned: '已签名' }"
    >
      <XhSignaturePadLabel>验收签名（必填）</XhSignaturePadLabel>
      <XhSignaturePadControl>
        <XhSignaturePadGuide />
        <XhSignaturePadPath />
      </XhSignaturePadControl>
      <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
      <!-- 画布是一张图，签没签只能从这块活区域听出来；签上与清空都会播报一次 -->
      <XhSignaturePadStatus />
      <!-- 表单影子视觉隐藏，但 required 会拦住空签名的提交 -->
      <XhSignaturePadHiddenInput />
    </XhSignaturePadRoot>
    <div style="display: flex; gap: 8px">
      <XhButton type="submit" variant="solid">提交</XhButton>
      <XhButton type="reset" variant="outline">重置</XhButton>
    </div>
  </form>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadHiddenInput,
  XhSignaturePadLabel,
  XhSignaturePadPath,
  XhSignaturePadRoot,
  XhSignaturePadStatus,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <form
      style={{ display: "flex", flexDirection: "column", gap: "12px", maxInlineSize: "22rem" }}
      onSubmit={event => event.preventDefault()}
    >
      <XhSignaturePadRoot
        name="signature"
        required
        translations={{ clearTrigger: "清空签名", statusEmpty: "尚未签名", statusSigned: "已签名" }}
      >
        <XhSignaturePadLabel>验收签名（必填）</XhSignaturePadLabel>
        <XhSignaturePadControl>
          <XhSignaturePadGuide />
          <XhSignaturePadPath />
        </XhSignaturePadControl>
        <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
        {/* 画布是一张图，签没签只能从这块活区域听出来；签上与清空都会播报一次 */}
        <XhSignaturePadStatus />
        {/* 表单影子视觉隐藏，但 required 会拦住空签名的提交 */}
        <XhSignaturePadHiddenInput />
      </XhSignaturePadRoot>
      <div style={{ display: "flex", gap: "8px" }}>
        <XhButton type="submit" variant="solid">提交</XhButton>
        <XhButton type="reset" variant="outline">重置</XhButton>
      </div>
    </form>
  );
}
```

```html
<form id="xh-signature-form" style="display: flex; flex-direction: column; gap: 12px; max-inline-size: 22rem">
  <xh-signature-pad id="xh-signature-form-pad" name="signature" required>
    <div data-xh-part="root">
      <span data-xh-part="label">验收签名（必填）</span>
      <svg data-xh-part="control">
        <line data-xh-part="guide"></line>
        <path data-xh-part="path"></path>
      </svg>
      <button data-xh-part="clear-trigger">清空</button>
      <!-- 画布是一张图，签没签只能从这块活区域听出来；签上与清空都会播报一次 -->
      <span data-xh-part="status"></span>
      <!-- 表单影子视觉隐藏，但 required 会拦住空签名的提交 -->
      <input data-xh-part="hidden-input" />
    </div>
  </xh-signature-pad>
  <div style="display: flex; gap: 8px">
    <xh-button type="submit" variant="solid">
      <button data-xh-part="root">提交</button>
    </xh-button>
    <xh-button type="reset" variant="outline">
      <button data-xh-part="root">重置</button>
    </xh-button>
  </div>
</form>

<script type="module">
  // 演示页不真发请求，拦下提交即可；required 的拦截由浏览器自己完成
  document
    .getElementById("xh-signature-form")
    .addEventListener("submit", (event) => event.preventDefault());

  // 文案是对象，只走 property；属性装不下它。钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文
  document.getElementById("xh-signature-form-pad").translations = {
    clearTrigger: "清空签名",
    statusEmpty: "尚未签名",
    statusSigned: "已签名",
  };
</script>
```

### 笔迹外形

drawing 调整笔宽与压感：thinning 越大，划得越快笔画越细，simulatePressure 决定压感取设备值还是按速度计算

```vue
<script setup lang="ts">
import { XhSignaturePadControl, XhSignaturePadGuide, XhSignaturePadPath, XhSignaturePadRoot } from "@xihan-ui/vue";
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; max-inline-size: 22rem">
    <!-- 默认：4px 恒定粗细，压感不参与 -->
    <XhSignaturePadRoot>
      <XhSignaturePadControl>
        <XhSignaturePadGuide />
        <XhSignaturePadPath />
      </XhSignaturePadControl>
    </XhSignaturePadRoot>
    <!-- 粗笔加重压感：起笔厚、划快了收细 -->
    <XhSignaturePadRoot :drawing="{ size: 10, thinning: 0.8 }">
      <XhSignaturePadControl>
        <XhSignaturePadGuide />
        <XhSignaturePadPath />
      </XhSignaturePadControl>
    </XhSignaturePadRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhSignaturePadControl, XhSignaturePadGuide, XhSignaturePadPath, XhSignaturePadRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxInlineSize: "22rem" }}>
      {/* 默认：4px 恒定粗细，压感不参与 */}
      <XhSignaturePadRoot>
        <XhSignaturePadControl>
          <XhSignaturePadGuide />
          <XhSignaturePadPath />
        </XhSignaturePadControl>
      </XhSignaturePadRoot>
      {/* 粗笔加重压感：起笔厚、划快了收细 */}
      <XhSignaturePadRoot drawing={{ size: 10, thinning: 0.8 }}>
        <XhSignaturePadControl>
          <XhSignaturePadGuide />
          <XhSignaturePadPath />
        </XhSignaturePadControl>
      </XhSignaturePadRoot>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 16px; max-inline-size: 22rem">
  <!-- 默认：4px 恒定粗细，压感不参与 -->
  <xh-signature-pad>
    <div data-xh-part="root">
      <svg data-xh-part="control">
        <line data-xh-part="guide"></line>
        <path data-xh-part="path"></path>
      </svg>
    </div>
  </xh-signature-pad>
  <!-- 粗笔加重压感：起笔厚、划快了收细 -->
  <xh-signature-pad id="xh-signature-pen">
    <div data-xh-part="root">
      <svg data-xh-part="control">
        <line data-xh-part="guide"></line>
        <path data-xh-part="path"></path>
      </svg>
    </div>
  </xh-signature-pad>
</div>

<script type="module">
  // 笔迹外形是对象，只走 property
  document.getElementById("xh-signature-pen").drawing = { size: 10, thinning: 0.8 };
</script>
```

### 只读与禁用

只读时已绘制的笔迹可见但不可修改，禁用时连清空按钮都不可按下；两者都使用原生 disabled，不只是视觉置灰

```vue
<script setup lang="ts">
import {
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadLabel,
  XhSignaturePadPath,
  XhSignaturePadRoot,
} from "@xihan-ui/vue";

// 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文
const translations = { clearTrigger: "清空签名" };
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; max-inline-size: 22rem">
    <XhSignaturePadRoot read-only :translations="translations">
      <XhSignaturePadLabel>只读</XhSignaturePadLabel>
      <XhSignaturePadControl>
        <XhSignaturePadGuide />
        <XhSignaturePadPath />
      </XhSignaturePadControl>
      <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
    </XhSignaturePadRoot>
    <XhSignaturePadRoot disabled :translations="translations">
      <XhSignaturePadLabel>禁用</XhSignaturePadLabel>
      <XhSignaturePadControl>
        <XhSignaturePadGuide />
        <XhSignaturePadPath />
      </XhSignaturePadControl>
      <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
    </XhSignaturePadRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadLabel,
  XhSignaturePadPath,
  XhSignaturePadRoot,
} from "@xihan-ui/react";

// 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文
const translations = { clearTrigger: "清空签名" };

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxInlineSize: "22rem" }}>
      <XhSignaturePadRoot readOnly translations={translations}>
        <XhSignaturePadLabel>只读</XhSignaturePadLabel>
        <XhSignaturePadControl>
          <XhSignaturePadGuide />
          <XhSignaturePadPath />
        </XhSignaturePadControl>
        <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
      </XhSignaturePadRoot>
      <XhSignaturePadRoot disabled translations={translations}>
        <XhSignaturePadLabel>禁用</XhSignaturePadLabel>
        <XhSignaturePadControl>
          <XhSignaturePadGuide />
          <XhSignaturePadPath />
        </XhSignaturePadControl>
        <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
      </XhSignaturePadRoot>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 16px; max-inline-size: 22rem">
  <xh-signature-pad id="xh-signature-readonly" read-only>
    <div data-xh-part="root">
      <span data-xh-part="label">只读</span>
      <svg data-xh-part="control">
        <line data-xh-part="guide"></line>
        <path data-xh-part="path"></path>
      </svg>
      <button data-xh-part="clear-trigger">清空</button>
    </div>
  </xh-signature-pad>
  <xh-signature-pad id="xh-signature-disabled" disabled>
    <div data-xh-part="root">
      <span data-xh-part="label">禁用</span>
      <svg data-xh-part="control">
        <line data-xh-part="guide"></line>
        <path data-xh-part="path"></path>
      </svg>
      <button data-xh-part="clear-trigger">清空</button>
    </div>
  </xh-signature-pad>
</div>

<script type="module">
  // 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文；对象只走 property
  const translations = { clearTrigger: "清空签名" };
  document.getElementById("xh-signature-readonly").translations = translations;
  document.getElementById("xh-signature-disabled").translations = translations;
</script>
```

### 取出签名

签名定稿时 draw-end 带上一份可直接入库的 SVG；提交前用 empty 拦截一次，空签名不应离开客户端

```vue
<script setup lang="ts">
import {
  XhButton,
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadPath,
  XhSignaturePadRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const size = ref(0);

// 签名定稿才发一次：抬笔、清空与表单重置三条路径都会走到这里
function onDrawEnd(details: { paths: string[]; svg: string }) {
  size.value = details.svg.length;
}
</script>

<template>
  <!-- 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文 -->
  <XhSignaturePadRoot
    v-slot="{ empty }"
    :translations="{ clearTrigger: '清空签名' }"
    style="max-inline-size: 22rem"
    @draw-end="onDrawEnd"
  >
    <XhSignaturePadControl>
      <XhSignaturePadGuide />
      <XhSignaturePadPath />
    </XhSignaturePadControl>
    <div style="display: flex; gap: 8px; align-items: center">
      <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
      <!-- 空签名与"签了但很潦草"是两回事，前者应该在客户端就挡住 -->
      <XhButton variant="solid" size="sm" :disabled="empty">提交</XhButton>
    </div>
  </XhSignaturePadRoot>
  <span data-demo-output>SVG {{ size }} 字节</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadPath,
  XhSignaturePadRoot,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [size, setSize] = useState(0);

  return (
    <>
      <XhSignaturePadRoot
        // 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文
        translations={{ clearTrigger: "清空签名" }}
        style={{ maxInlineSize: "22rem" }}
        // 签名定稿才发一次：抬笔、清空与表单重置三条路径都会走到这里
        onDrawEnd={details => setSize(details.svg.length)}
      >
        {({ empty }) => (
          <>
            <XhSignaturePadControl>
              <XhSignaturePadGuide />
              <XhSignaturePadPath />
            </XhSignaturePadControl>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
              {/* 空签名与「签了但很潦草」是两回事，前者应该在客户端就挡住 */}
              <XhButton variant="solid" size="sm" disabled={empty}>提交</XhButton>
            </div>
          </>
        )}
      </XhSignaturePadRoot>
      <span data-demo-output>{`SVG ${size} 字节`}</span>
    </>
  );
}
```

```html
<xh-signature-pad id="xh-signature-export">
  <div data-xh-part="root" style="max-inline-size: 22rem">
    <svg data-xh-part="control">
      <line data-xh-part="guide"></line>
      <path data-xh-part="path"></path>
    </svg>
    <div style="display: flex; gap: 8px; align-items: center">
      <button data-xh-part="clear-trigger">清空</button>
      <!-- 空签名与"签了但很潦草"是两回事，前者应该在客户端就挡住 -->
      <xh-button id="xh-signature-submit" variant="solid" size="sm" disabled>
        <button data-xh-part="root">提交</button>
      </xh-button>
    </div>
  </div>
</xh-signature-pad>
<span id="xh-signature-size" data-demo-output>SVG 0 字节</span>

<script type="module">
  const host = document.getElementById("xh-signature-export");
  const submit = document.getElementById("xh-signature-submit");
  const size = document.getElementById("xh-signature-size");
  // 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文；对象只走 property
  host.translations = { clearTrigger: "清空签名" };
  // 清空与表单重置同样发 draw-end，一个监听器就够，不必去嗅探清空按钮
  host.addEventListener("draw-end", (event) => {
    size.textContent = `SVG ${event.detail.svg.length} 字节`;
    submit.disabled = event.detail.svg.length === 0;
  });
</script>
```

### 撤销与重做

一笔或一次清空是一步；没有可撤销、可重做的一步时按钮置灰，焦点仍留在原处

```vue
<script setup lang="ts">
import {
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadPath,
  XhSignaturePadRedoTrigger,
  XhSignaturePadRoot,
  XhSignaturePadUndoTrigger,
} from "@xihan-ui/vue";

// 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文
const translations = { undoTrigger: "撤销上一笔", redoTrigger: "重做一笔", clearTrigger: "清空签名" };
</script>

<template>
  <XhSignaturePadRoot :translations="translations" style="max-inline-size: 22rem">
    <XhSignaturePadControl>
      <XhSignaturePadGuide />
      <XhSignaturePadPath />
    </XhSignaturePadControl>
    <div style="display: flex; gap: var(--xh-space-2)">
      <XhSignaturePadUndoTrigger>撤销</XhSignaturePadUndoTrigger>
      <XhSignaturePadRedoTrigger>重做</XhSignaturePadRedoTrigger>
      <!-- 清空也是一步：误清之后按撤销能把整份签名找回来 -->
      <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
    </div>
  </XhSignaturePadRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhSignaturePadClearTrigger,
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadPath,
  XhSignaturePadRedoTrigger,
  XhSignaturePadRoot,
  XhSignaturePadUndoTrigger,
} from "@xihan-ui/react";

// 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文
const translations = { undoTrigger: "撤销上一笔", redoTrigger: "重做一笔", clearTrigger: "清空签名" };

export default function Demo(): ReactNode {
  return (
    <XhSignaturePadRoot translations={translations} style={{ maxInlineSize: "22rem" }}>
      <XhSignaturePadControl>
        <XhSignaturePadGuide />
        <XhSignaturePadPath />
      </XhSignaturePadControl>
      <div style={{ display: "flex", gap: "var(--xh-space-2)" }}>
        <XhSignaturePadUndoTrigger>撤销</XhSignaturePadUndoTrigger>
        <XhSignaturePadRedoTrigger>重做</XhSignaturePadRedoTrigger>
        {/* 清空也是一步：误清之后按撤销能把整份签名找回来 */}
        <XhSignaturePadClearTrigger>清空</XhSignaturePadClearTrigger>
      </div>
    </XhSignaturePadRoot>
  );
}
```

```html
<xh-signature-pad id="xh-signature-history">
  <div data-xh-part="root" style="max-inline-size: 22rem">
    <svg data-xh-part="control">
      <line data-xh-part="guide"></line>
      <path data-xh-part="path"></path>
    </svg>
    <div style="display: flex; gap: var(--xh-space-2)">
      <button data-xh-part="undo-trigger">撤销</button>
      <button data-xh-part="redo-trigger">重做</button>
      <!-- 清空也是一步：误清之后按撤销能把整份签名找回来 -->
      <button data-xh-part="clear-trigger">清空</button>
    </div>
  </div>
</xh-signature-pad>

<script type="module">
  // 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文；对象只走 property
  document.getElementById("xh-signature-history").translations = {
    undoTrigger: "撤销上一笔",
    redoTrigger: "重做一笔",
    clearTrigger: "清空签名",
  };
</script>
```

### 回显已存的签名

存下 value-change 给出的数据，编辑页把它交回 defaultValue 即原样回显，之后照常续写与撤销

```vue
<script setup lang="ts">
import type { SignaturePadStroke, SignaturePadValue } from "@xihan-ui/headless";
import {
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadPath,
  XhSignaturePadRoot,
  XhSignaturePadUndoTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

function line(points: [number, number][]): SignaturePadStroke {
  return { points: points.map(([x, y]) => ({ x, y, pressure: 0.5 })) };
}

// 上一次存下的签名：逐笔的点加上当时的坐标系，画布宽窄不同也按比例铺开
const saved: SignaturePadValue = {
  surface: { width: 352, height: 141 },
  strokes: [
    line([[40, 90], [60, 60], [80, 50], [95, 70], [100, 95], [115, 70], [140, 55], [160, 80], [175, 95], [200, 70]]),
    line([[215, 95], [240, 60], [260, 55], [270, 80], [290, 90], [312, 70]]),
  ],
};

const strokes = ref(saved.strokes.length);

// 定稿的数据原样存下即可，下次回显时交回 defaultValue
function onValueChange(details: { value: SignaturePadValue }) {
  strokes.value = details.value.strokes.length;
}
</script>

<template>
  <!-- 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文 -->
  <XhSignaturePadRoot
    :default-value="saved"
    :translations="{ undoTrigger: '撤销上一笔' }"
    style="max-inline-size: 22rem"
    @value-change="onValueChange"
  >
    <XhSignaturePadControl>
      <XhSignaturePadGuide />
      <XhSignaturePadPath />
    </XhSignaturePadControl>
    <XhSignaturePadUndoTrigger>撤销</XhSignaturePadUndoTrigger>
  </XhSignaturePadRoot>
  <span data-demo-output>共 {{ strokes }} 笔</span>
</template>
```

```tsx
import type { SignaturePadStroke, SignaturePadValue } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhSignaturePadControl,
  XhSignaturePadGuide,
  XhSignaturePadPath,
  XhSignaturePadRoot,
  XhSignaturePadUndoTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

function line(points: [number, number][]): SignaturePadStroke {
  return { points: points.map(([x, y]) => ({ x, y, pressure: 0.5 })) };
}

// 上一次存下的签名：逐笔的点加上当时的坐标系，画布宽窄不同也按比例铺开
const saved: SignaturePadValue = {
  surface: { width: 352, height: 141 },
  strokes: [
    line([[40, 90], [60, 60], [80, 50], [95, 70], [100, 95], [115, 70], [140, 55], [160, 80], [175, 95], [200, 70]]),
    line([[215, 95], [240, 60], [260, 55], [270, 80], [290, 90], [312, 70]]),
  ],
};

export default function Demo(): ReactNode {
  const [strokes, setStrokes] = useState(saved.strokes.length);

  return (
    <>
      <XhSignaturePadRoot
        defaultValue={saved}
        // 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文
        translations={{ undoTrigger: "撤销上一笔" }}
        style={{ maxInlineSize: "22rem" }}
        // 定稿的数据原样存下即可，下次回显时交回 defaultValue
        onValueChange={details => setStrokes(details.value.strokes.length)}
      >
        <XhSignaturePadControl>
          <XhSignaturePadGuide />
          <XhSignaturePadPath />
        </XhSignaturePadControl>
        <XhSignaturePadUndoTrigger>撤销</XhSignaturePadUndoTrigger>
      </XhSignaturePadRoot>
      <span data-demo-output>{`共 ${strokes} 笔`}</span>
    </>
  );
}
```

```html
<xh-signature-pad id="xh-signature-restore">
  <div data-xh-part="root" style="max-inline-size: 22rem">
    <svg data-xh-part="control">
      <line data-xh-part="guide"></line>
      <path data-xh-part="path"></path>
    </svg>
    <button data-xh-part="undo-trigger">撤销</button>
  </div>
</xh-signature-pad>
<span id="xh-signature-restore-count" data-demo-output>共 2 笔</span>

<script type="module">
  const host = document.getElementById("xh-signature-restore");
  const count = document.getElementById("xh-signature-restore-count");
  // 钮上的字要包含在读屏名里：名字取 translations，给一句以可见字开头的中文；对象只走 property
  host.translations = { undoTrigger: "撤销上一笔" };
  function line(points) {
    return { points: points.map(([x, y]) => ({ x, y, pressure: 0.5 })) };
  }

  // 上一次存下的签名：逐笔的点加上当时的坐标系，画布宽窄不同也按比例铺开；对象只走 property
  host.defaultValue = {
    surface: { width: 352, height: 141 },
    strokes: [
      line([[40, 90], [60, 60], [80, 50], [95, 70], [100, 95], [115, 70], [140, 55], [160, 80], [175, 95], [200, 70]]),
      line([[215, 95], [240, 60], [260, 55], [270, 80], [290, 90], [312, 70]]),
    ],
  };

  // 定稿的数据原样存下即可，下次回显时交回 defaultValue
  host.addEventListener("value-change", (event) => {
    count.textContent = `共 ${event.detail.value.strokes.length} 笔`;
  });
</script>
```

## 设计指引

### 何时使用

- 承诺书、回执、验收单上需要手写签名。
- 交付确认、上门服务签收等需要留下确认痕迹的场景。

### 何时不用

- 需要已有的签名图片时，属于上传，使用[文件上传](./file-upload)。
- 需要打字签名或姓名核对时，属于一行文本，使用[文本字段](./text-field)。
- 需要在图片上圈画批注时，本组件只绘制自己的画布，不承载底图。

### 相近组件

- [文件上传](./file-upload)：提交用户手上已有的文件，包括签名的扫描件或图片；本组件让人当场用指针书写，值是逐笔的点，可导出 SVG。签名图片已经存在时选它。

### 特性

- 笔迹是 SVG 填充路径，放大不模糊；每一笔是同一条路径上的一条子路径。
- 第一笔落下时测量一次画布并固定这套坐标，画布的 `viewBox` 与导出的 SVG 都使用它：容器变宽变窄时，已有笔迹跟随缩放而不是停留在原像素上错位。清空后重新测量。
- `drawing` 一组选项调整笔画外形：`size` 决定粗细，`thinning` 让粗细随压感变化，`simulatePressure` 决定压感取设备值还是按落笔速度计算。
- 签名数据 `value` 是逐笔的点加上笔迹坐标系（`{ strokes, surface }`），无损：交回 `defaultValue` 回显之后照常续写、撤销与重做。导出的 SVG 是它的一种画法，轮廓已偏移成填充面，读不回逐笔的点。
- 撤销与重做以一步为单位，一笔、一次清空都是一步，误清之后撤销能找回整份签名。宿主从外面换了一份签名（受控写回另一条记录、换了 `defaultValue` 后重置）时撤销与重做栈一并作废；落笔途中不认撤销与重做。
- 表单提交的是一份独立的 SVG 文档；表单重置时一并清掉撤销历史。
- 指针划出画布甚至划出窗口都持续跟随，抬起即收笔；落笔的指针被捕获，手掌与第二根手指的移动不会续进这一笔。
- 画布是一块字段外壳：静息字段底 + `--xh-border-control` 描边 + 控件圆角、无影；落笔时描边加深，只读只换淡底，禁用退到 `--xh-border-default` + `--xh-bg-subtle`。画布按宽高比撑高，不受控件行高约束。
- 标签走字段标签档（14 / 500 / `--xh-fg-default`），贴画布 `--xh-space-1`；状态句是说明角色（13 / `--xh-fg-muted`）。
- 清空按钮是 sm 尺寸的描边文字按钮，悬停与按下逐级换底；空画布时只把静息前景压淡，按钮照常可按。
- 撤销与重做按钮与清空按钮同一副外观；没有可撤销、可重做的一步时置灰。
- 画布这一族部件必须落在特定标签上，写错不报错，但画不出来：`control` 是 `<svg>`，`guide` 与 `path` 是 `control` 里的 `<line>` 与 `<path>`，`undo-trigger`、`redo-trigger`、`clear-trigger` 是原生 `<button>`，`hidden-input` 是原生 `<input>`。Vue 的 `XhSignaturePadGuide` 与 `XhSignaturePadPath` 同样要写在 `XhSignaturePadControl` 里：SVG 命名空间由这棵子树带下，移出去就成了 HTML 元素。`viewBox` 由组件写入，`control` 上不要再写。
- `status` 部件里不必自己写字：节点为空时由适配器填入语言包里的文案，写了文字以作者的为准。

### 组合

- 与[表单字段](./field)搭配：标题、说明与错误提示交给字段，签名板只负责画布。直接放进字段时，字段的标题并进画布的名字，说明与错误文案进描述链；点字段标题，焦点交给签名板里第一颗可聚焦的按钮（画布本身不可聚焦，一笔都没有时按钮都不可用，焦点不动）。
- 放入[表单](./form)，提供 `name` 后随表单提交与重置。
- 与[对话框](./dialog)搭配做签名确认：确认按钮的可用状态读取 `empty`。

### 最佳实践

- 给清空按钮一句可见文字或稳定的图标语义，不只依靠一个叉。
- 自定义清空按钮时不要在空画布上禁用或收起它，否则焦点会回到 `<body>`，键盘用户每清空一次就丢失一次位置；确需收起时，清空后显式把焦点交给下一个落点。
- 提交前用 `empty` 拦截：空签名与潦草签名是两回事，前者应在客户端拦截。
- 需要缓存待提交的 SVG 时按 `draw-end` 缓存：清空与表单重置同样会发出它，缓存不会停留在旧版本。不要嗅探清空按钮的点击。
- 存储的是 SVG 文本，不是位图。需要位图时在服务端渲染，不在前端截屏。
- 需要在编辑页回显、续写的签名，同时存下 `value-change` 给出的数据；只存 SVG 的签名只能展示，不能再改。

### 反模式

- 把画布做得很窄：手写需要面积，过窄的画布只会产生无法辨认的字迹。
- 把签名图当作身份凭证。它证明的是有人在画布上书写过，不是书写者的身份。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-signature-pad>` |
| Vue / React 组件 | `XhSignaturePadClearTrigger` `XhSignaturePadControl` `XhSignaturePadGuide` `XhSignaturePadHiddenInput` `XhSignaturePadLabel` `XhSignaturePadPath` `XhSignaturePadRedoTrigger` `XhSignaturePadRoot` `XhSignaturePadStatus` `XhSignaturePadUndoTrigger` |
| Vue 组合式函数 | `useSignaturePad` |
| 状态机 | `signaturePadMachine` |
| 皮肤 | `@xihan-ui/styles/signature-pad.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `labelled` | `boolean` |  | 作者渲染了 label 部件时置真，由适配器统计而不是判断标题文字是否有值。 为假时可聚焦部件不把 label 的 id 写进 aria-labelledby：指向未渲染的 id 是无效引用，作者写在控件上的 aria-label 也会被它压住。 |
| `ariaLabel` | `string` |  | 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上。 放进字段（字段接线）或渲染了 label 部件时名字以它们为准，aria-labelledby 盖过它。 |
| `disabled` | `boolean` |  | 整块不可交互：不响应落笔，清空、撤销与重做按钮也不可按下。 |
| `readOnly` | `boolean` |  | 只读：已绘制的签名照常显示，但不可修改。 |
| `required` | `boolean` |  |  |
| `invalid` | `boolean` |  | 校验未通过的标记，只改变外观与表单影子上的 aria-invalid。 |
| `name` | `string` |  | 表单字段名；提供后表单影子才带 name 并参与提交。 |
| `value` | `SignaturePadValue` |  | 签名数据。提供即受控：抬笔、清空、撤销与重做都只发 onValueChange，由宿主写回。 |
| `defaultValue` | `SignaturePadValue` |  | 非受控的初值，也是表单重置回到的那一份；编辑页回显已存的签名用它。 |
| `drawing` | `SignaturePadDrawingOptions` |  | 笔迹外形。默认为 4px 恒定粗细。 |
| `translations` | `Partial<SignaturePadTranslations>` |  |  |
| `onDraw` | `(details: SignaturePadDrawDetails) => void` |  | 每收进一个点通知一次，清空、撤销、重做与表单重置时也通知一次。 |
| `onDrawEnd` | `(details: SignaturePadDrawEndDetails) => void` |  | 签名定稿时通知一次并附带可直接提交的 SVG：抬笔、清空、撤销、重做与表单重置都发出。 |
| `onValueChange` | `(details: SignaturePadValueChangeDetails) => void` |  | 签名数据变了：与 onDrawEnd 同一批时机，落笔途中不发。受控时是唯一出口。 |
| `onClear` | `() => void` |  | 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `draw` | `SignaturePadDrawDetails` | 笔迹变化时通知一次（含清空、撤销、重做与表单重置）；detail 为 `{ paths: string[], path: string }` |
| `draw-end` | `SignaturePadDrawEndDetails` | 签名定稿时通知一次（抬笔、清空、撤销、重做、表单重置）；detail 为 `{ paths: string[], svg: string }`，svg 可直接存储 |
| `value-change` | `SignaturePadValueChangeDetails` | 签名数据定稿，时机同 draw-end；detail 为 `{ value: { strokes, surface } }`，可原样存下再赋回 defaultValue 回显 |
| `clear` | — | 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhSignaturePadRoot` | `default` | `SignaturePadRootSlotProps` |  |
| `XhSignaturePadRoot` | `label` | — |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhSignaturePadRoot` | `label` | `ReactNode` |  | 标题。不给 children 时铺 label 部件。 |
| `XhSignaturePadRoot` | `children` | `SlotChildren<SignaturePadRootSlotProps>` |  |  |

### 状态

以下名称仅用于内部状态机。

**状态**：`drawing` · `idle`

**事件**：`DRAW.START` · `DRAW.MOVE` · `DRAW.END` · `STROKES.CLEAR` · `HISTORY.UNDO` · `HISTORY.REDO` · `FORM.RESET` · `PRESS.START` · `PRESS.END`

**判据**：`canDraw` · `canPress`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `value` | `SignaturePadValue` | 已定稿的签名数据，可原样存下、再作为 value / defaultValue 交回来回显。 |
| `paths` | `readonly string[]` | 逐笔的填充轮廓 d 串，按落笔先后排列（含正在写的那一笔）。 |
| `empty` | `boolean` | 没有任何笔迹。 |
| `drawing` | `boolean` | 笔正落在画布上。 |
| `disabled` | `boolean` |  |
| `readOnly` | `boolean` |  |
| `canUndo` | `boolean` | 有可撤销的一步：上一笔、上一次清空或上一次重做。 |
| `canRedo` | `boolean` | 有被撤销、还能重做的一步。 |
| `statusText` | `string` | 是否已签名的文案，写入 status 部件；适配器在作者未自行编写文字时把它填入节点。 |
| `translations` | `SignaturePadTranslations` | 合上作者覆盖后的文案。 |
| `toSvg` | `() => string` | 当前签名的独立 SVG 文档，与表单影子提交的是同一份；空签名为空串。 |
| `clear` | `() => void` |  |
| `undo` | `() => void` | 撤销最近一步（一笔、一次清空或一次重做）；没有可撤销的就什么都不做。 |
| `redo` | `() => void` | 重做最近撤销的一步；没有可重做的就什么都不做。 |
| `getRootProps` | `() => T['element']` |  |
| `getLabelProps` | `() => T['element']` |  |
| `getControlProps` | `() => T['element']` |  |
| `getGuideProps` | `() => T['element']` |  |
| `getPathProps` | `() => T['element']` |  |
| `getClearTriggerProps` | `() => T['button']` |  |
| `getUndoTriggerProps` | `() => T['button']` | 撤销按钮：没有可撤销的一步时 aria-disabled，焦点留在原处。 |
| `getRedoTriggerProps` | `() => T['button']` | 重做按钮：没有可重做的一步时 aria-disabled，焦点留在原处。 |
| `getStatusProps` | `() => T['element']` | 状态出口：一块 role=status 的活区域，签名与清空都会播报一次。 |
| `getHiddenInputProps` | `() => T['input']` | 表单出口：一份视觉隐藏的原生输入，随表单提交当前签名。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[按钮（Button）模式](https://www.w3.org/WAI/ARIA/apg/patterns/button/#keyboardinteraction)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Enter` / `Space` | focus on clear-trigger, 未禁用且非只读 | 清空整块画布；清空也是一步，可撤销找回；按钮是原生 button，这两个键由平台翻成 click |
| `Enter` / `Space` | focus on undo-trigger, 未禁用且非只读，且有可撤销的一步 | 撤销最近一步（一笔或一次清空）；没有可撤销的一步时按钮 aria-disabled，按下是空操作，焦点留在原处 |
| `Enter` / `Space` | focus on redo-trigger, 未禁用且非只读，且有被撤销的一步 | 重做最近撤销的一步；再落一笔或清空后重做栈作废，按钮 aria-disabled |
| `Enter` / `Space` | held in clear-trigger / undo-trigger / redo-trigger, 未禁用、非只读且按钮可用 | 按住期间投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `control` | `aria-label` | props.ariaLabel |
| `control` | `aria-labelledby` | `label` 部件的 id（条件成立时才出现） |
| `control` | `role` | 'img' |
| `guide` | `aria-hidden` | 'true' |
| `undo-trigger` | `aria-disabled` | 'true'（条件成立时才出现） |
| `undo-trigger` | `aria-label` | translations.undoTrigger |
| `redo-trigger` | `aria-disabled` | 'true'（条件成立时才出现） |
| `redo-trigger` | `aria-label` | translations.redoTrigger |
| `clear-trigger` | `aria-label` | translations.clearTrigger |
| `status` | `aria-atomic` | 'true' |
| `status` | `aria-live` | 'polite' |
| `status` | `role` | 'status' |
| `hidden-input` | `aria-hidden` | 'true' |
| `hidden-input` | `aria-invalid` | 'true' \| 'false' |

- 签名天然依赖指针，键盘和读屏无法完成。凡是要求签名的流程，必须同时提供一条不依赖指针的替代路径：打字签名、上传签名图或线下核验。只放一块画布等于把这些用户挡在流程之外。
- 画布报告为 `role="img"`，不是控件：它不接受键盘、不进入 Tab 序列，伪装成控件只会让读屏用户进入无法操作的位置。
- 画布的名称来自 `label` 部件；未渲染标题时退回 `translations.label`。
- 是否已签名由 `status` 部件播报。画布是 `role="img"`，名称固定，签名、清空、表单重置后读屏读出的都是同一句，用户无法确认笔迹是否保留。`status` 是 `role="status"` 的活动区域，值每变一次播报一次，文案使用 `translations.statusEmpty` / `translations.statusSigned`。要求签名的表单请渲染它。
- 基准线是纯画面，带 `aria-hidden`，读屏不读。没有 `translations.guide` 文案：给装饰线命名只会增加无信息量的播报。
- 撤销、重做与清空按钮都是原生 `<button>`；按钮内只有图标时读屏读 `translations.undoTrigger` / `translations.redoTrigger` / `translations.clearTrigger`。
- 撤销、重做没东西可做时用 `aria-disabled` 而不是原生 `disabled`：刚把最后一笔撤掉的那颗钮若变成原生禁用，焦点会掉回 `<body>`，键盘用户每撤到头一次就丢失一次位置。整块禁用或只读时三颗按钮才走原生 `disabled`。

## 样式参考

### 皮肤

`@xihan-ui/styles/signature-pad.css` 按 `[data-scope="signature-pad"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-signature-pad` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-disabled` | ''（条件成立时才出现） |
| `root` | `data-drawing` | ''（条件成立时才出现） |
| `root` | `data-empty` | ''（条件成立时才出现） |
| `root` | `data-invalid` | ''（条件成立时才出现） |
| `root` | `data-readonly` | ''（条件成立时才出现） |
| `label` | `data-disabled` | ''（条件成立时才出现） |
| `control` | `data-disabled` | ''（条件成立时才出现） |
| `control` | `data-drawing` | ''（条件成立时才出现） |
| `control` | `data-empty` | ''（条件成立时才出现） |
| `control` | `data-invalid` | ''（条件成立时才出现） |
| `control` | `data-readonly` | ''（条件成立时才出现） |
| `guide` | `data-disabled` | ''（条件成立时才出现） |
| `path` | `data-empty` | ''（条件成立时才出现） |
| `undo-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `undo-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `undo-trigger` | `data-xh-action-control` | '' |
| `undo-trigger` | `data-xh-action-display` | 'always' |
| `undo-trigger` | `data-xh-action-profile` | 'text' |
| `undo-trigger` | `data-xh-action-size` | 'sm' |
| `undo-trigger` | `data-xh-action-variant` | 'outline' |
| `redo-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `redo-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `redo-trigger` | `data-xh-action-control` | '' |
| `redo-trigger` | `data-xh-action-display` | 'always' |
| `redo-trigger` | `data-xh-action-profile` | 'text' |
| `redo-trigger` | `data-xh-action-size` | 'sm' |
| `redo-trigger` | `data-xh-action-variant` | 'outline' |
| `clear-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `clear-trigger` | `data-empty` | ''（条件成立时才出现） |
| `clear-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `clear-trigger` | `data-xh-action-control` | '' |
| `clear-trigger` | `data-xh-action-display` | 'always' |
| `clear-trigger` | `data-xh-action-profile` | 'text' |
| `clear-trigger` | `data-xh-action-size` | 'sm' |
| `clear-trigger` | `data-xh-action-variant` | 'outline' |
| `status` | `data-empty` | ''（条件成立时才出现） |
| `hidden-input` | `data-disabled` | ''（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-signature-pad-aspect-ratio` | `control` | `aspect-ratio` | `default` | `5 / 2` | signature-pad 的 control 部件 aspect-ratio 覆盖槽。 |
| `--xh-signature-pad-bg` | `control` | `background` | `default` | `--xh-bg-field` | signature-pad 的 control 部件 background 覆盖槽。 |
| `--xh-signature-pad-bg-disabled` | `control` | `background` | `disabled` | `--xh-bg-subtle` | signature-pad 的 control 部件 background 覆盖槽。 |
| `--xh-signature-pad-bg-drawing` | `control` | `background` | `drawing` | `--xh-bg-surface` | signature-pad 的 control 部件 background 覆盖槽。 |
| `--xh-signature-pad-bg-invalid` | `control` | `background` | `invalid` | `--xh-bg-field-invalid` | signature-pad 的 control 部件 background 覆盖槽。 |
| `--xh-signature-pad-bg-readonly` | `control` | `background` | `disabled`<br>`not([data-disabled])`<br>`readonly` | `--xh-bg-subtle` | signature-pad 的 control 部件 background 覆盖槽。 |
| `--xh-signature-pad-border` | `control` | `border` | `default` | `--xh-border-control` | signature-pad 的 control 部件 border 覆盖槽。 |
| `--xh-signature-pad-border-disabled` | `control` | `border-color` | `disabled` | `--xh-border-default` | signature-pad 的 control 部件 border-color 覆盖槽。 |
| `--xh-signature-pad-border-drawing` | `control` | `border-color` | `drawing` | `--xh-border-control-focus` | signature-pad 的 control 部件 border-color 覆盖槽。 |
| `--xh-signature-pad-border-hover` | `control` | `border-color` | `disabled`<br>`drawing`<br>`hover`<br>`invalid`<br>`not([data-disabled])`<br>`not([data-drawing])`<br>`not([data-invalid])`<br>`not([data-readonly])`<br>`readonly` | `--xh-border-strong` | signature-pad 的 control 部件 border-color 覆盖槽。 |
| `--xh-signature-pad-clear-bg` | `clear-trigger` | `--xh-ink-surface`<br>`background-color` | `default`<br>`focus-visible`<br>`xh-ink-surface` | `--xh-_action-variant-bg-focus-visible`<br>`--xh-_action-variant-bg-rest` | signature-pad 的 clear-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-signature-pad-clear-bg-disabled` | `clear-trigger` | `--xh-ink-surface`<br>`background-color` | `disabled`<br>`xh-ink-surface` | `--xh-_action-variant-bg-disabled` | signature-pad 的 clear-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-signature-pad-clear-bg-hover` | `clear-trigger` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | signature-pad 的 clear-trigger 部件 background-color 覆盖槽。 |
| `--xh-signature-pad-clear-bg-pressed` | `clear-trigger` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-bg-pressed` | signature-pad 的 clear-trigger 部件 background-color 覆盖槽。 |
| `--xh-signature-pad-clear-border` | `clear-trigger` | `border`<br>`border-color` | `default`<br>`focus-visible` | `--xh-_action-variant-border-focus-visible`<br>`--xh-_action-variant-border-rest` | signature-pad 的 clear-trigger 部件 border、border-color 覆盖槽。 |
| `--xh-signature-pad-clear-border-hover` | `clear-trigger` | `border-color` | `disabled`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-border-hover`<br>`--xh-_action-variant-border-pressed` | signature-pad 的 clear-trigger 部件 border-color 覆盖槽。 |
| `--xh-signature-pad-clear-fg` | `clear-trigger` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-fg-focus-visible`<br>`--xh-_action-variant-fg-hover`<br>`--xh-_action-variant-fg-pressed`<br>`--xh-_action-variant-fg-rest` | signature-pad 的 clear-trigger 部件 color 覆盖槽。 |
| `--xh-signature-pad-clear-fg-empty` | `clear-trigger` | `color` | `empty`<br>`focus-visible` | `--xh-fg-muted` | signature-pad 的 clear-trigger 部件 color 覆盖槽。 |
| `--xh-signature-pad-clear-font-size` | `clear-trigger` | `font-size` | `default` | `--xh-_action-profile-font-size` | signature-pad 的 clear-trigger 部件 font-size 覆盖槽。 |
| `--xh-signature-pad-clear-gap` | `clear-trigger` | `gap` | `default` | `--xh-_action-profile-gap` | signature-pad 的 clear-trigger 部件 gap 覆盖槽。 |
| `--xh-signature-pad-clear-h` | `clear-trigger` | `block-size` | `default` | `--xh-_action-profile-visual-size` | signature-pad 的 clear-trigger 部件 block-size 覆盖槽。 |
| `--xh-signature-pad-clear-icon-size` | `clear-trigger` | `--xh-icon-size` | `default` | `--xh-_action-profile-glyph-size` | signature-pad 的 clear-trigger 部件 --xh-icon-size 覆盖槽。 |
| `--xh-signature-pad-clear-px` | `clear-trigger` | `padding-inline` | `default` | `--xh-_action-profile-padding-inline` | signature-pad 的 clear-trigger 部件 padding-inline 覆盖槽。 |
| `--xh-signature-pad-clear-radius` | `clear-trigger` | `border-radius` | `default` | `--xh-shape-control` | signature-pad 的 clear-trigger 部件 border-radius 覆盖槽。 |
| `--xh-signature-pad-clear-shadow-hover` | `clear-trigger` | `box-shadow` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `none` | signature-pad 的 clear-trigger 部件 box-shadow 覆盖槽。 |
| `--xh-signature-pad-control-border-invalid` | `control` | `border-color` | `invalid` | `--xh-border-invalid` | signature-pad 的 control 部件 border-color 覆盖槽。 |
| `--xh-signature-pad-gap` | `label`<br>`root` | `gap`<br>`margin-block-end` | `default` | `--xh-space-2` | signature-pad 的 label、root 部件 gap、margin-block-end 覆盖槽。 |
| `--xh-signature-pad-guide-stroke` | `guide` | `stroke` | `default` | `--xh-border-control` | signature-pad 的 guide 部件 stroke 覆盖槽。 |
| `--xh-signature-pad-ink` | `path` | `fill` | `default` | `--xh-fg-default` | signature-pad 的 path 部件 fill 覆盖槽。 |
| `--xh-signature-pad-label-fg` | `label` | `color` | `default` | `--xh-fg-muted` | signature-pad 的 label 部件 color 覆盖槽。 |
| `--xh-signature-pad-label-fg-disabled` | `label` | `color` | `disabled` | `--xh-fg-muted` | signature-pad 的 label 部件 color 覆盖槽。 |
| `--xh-signature-pad-label-font-size` | `label` | `font-size` | `default` | `--xh-text-label-size` | signature-pad 的 label 部件 font-size 覆盖槽。 |
| `--xh-signature-pad-label-font-weight` | `label` | `font-weight` | `default` | `--xh-text-label-weight` | signature-pad 的 label 部件 font-weight 覆盖槽。 |
| `--xh-signature-pad-label-gap` | `label` | `margin-block-end` | `default` | `--xh-space-2` | signature-pad 的 label 部件 margin-block-end 覆盖槽。 |
| `--xh-signature-pad-radius` | `control` | `border-radius` | `default` | `--xh-shape-control` | signature-pad 的 control 部件 border-radius 覆盖槽。 |
| `--xh-signature-pad-status-fg` | `status` | `color` | `default` | `--xh-fg-muted` | signature-pad 的 status 部件 color 覆盖槽。 |
| `--xh-signature-pad-status-font-size` | `status` | `font-size` | `default` | `--xh-text-secondary-size` | signature-pad 的 status 部件 font-size 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态（见[动效规范](../design/motion#角色)）。

`background-color` · `border-color` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### 响应式

- 画布宽度铺满外层容器，高度由宽高比（`--xh-signature-pad-aspect-ratio`，默认 5 / 2）决定，窄屏上自动变矮。
- 签名过程中转屏、拖动面板改变宽度时，已有笔迹按 `viewBox` 整体缩放，后续新笔与它落在同一套坐标。
- 触摸设备上画布关闭浏览器的滚动与缩放手势，避免手指划动时页面滚动。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。

- 画布与基准线不区分左右：笔迹按落笔坐标记录，方向由书写者决定。
- 标题与清空按钮的排布跟随文档方向，皮肤全部使用逻辑属性。
