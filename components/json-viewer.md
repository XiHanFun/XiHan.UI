来源：https://ui.docs.xihanfun.com/components/json-viewer

# JsonViewer JSON 视图

把一份 JSON 展开为可折叠的树：键名、值与值类型各自成块，对象与数组可以逐层收起。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/json-viewer" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/json-viewer.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/json-viewer" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/json-viewer" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/json-viewer.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一份 JSON 展开为可折叠的树：键名与值各自成块，六种类型各自上色，默认只展开根行

```vue
<script setup lang="ts">
import { XhJsonViewerRoot } from "@xihan-ui/vue";

const payload = {
  name: "曦寒视图",
  version: "1.0.0-alpha.2",
  stars: 128,
  active: true,
  homepage: null,
  tags: ["框架无关", "跨端", "无障碍"],
  author: { name: "曦寒", site: "xihanfun.com" },
};
</script>

<template>
  <XhJsonViewerRoot
    :value="payload"
    style="inline-size: 100%; max-inline-size: 420px"
  />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhJsonViewerRoot } from "@xihan-ui/react";

const payload = {
  name: "曦寒视图",
  version: "1.0.0-alpha.2",
  stars: 128,
  active: true,
  homepage: null,
  tags: ["框架无关", "跨端", "无障碍"],
  author: { name: "曦寒", site: "xihanfun.com" },
};

export default function Demo(): ReactNode {
  return (
    <XhJsonViewerRoot
      value={payload}
      style={{ inlineSize: "100%", maxInlineSize: "420px" }}
    />
  );
}
```

```html
<!-- 属性里写的是一段 JSON 文本；直接喂对象走 property（el.value = {...}） -->
<xh-json-viewer
  value='{"name":"曦寒视图","version":"1.0.0-alpha.2","stars":128,"active":true,"homepage":null,"tags":["框架无关","跨端","无障碍"],"author":{"name":"曦寒","site":"xihanfun.com"}}'
>
  <div data-xh-part="root" style="inline-size: 100%; max-inline-size: 420px"></div>
</xh-json-viewer>
```

## 组件结构

加粗的是必需部件。

`data-scope="json-viewer"`：**`root`** · `tree` · `item` · `item-key` · `item-value` · `branch` · `branch-control` · `branch-trigger` · `branch-indicator` · `branch-text` · `branch-summary` · `branch-content` · `preview` · `text` · `token` · `empty` · `mark` · `toolbar` · `expand-trigger` · `wrap-trigger` · `copy-trigger` · `view-trigger` · `status`

## 示例

### 默认展开层数

defaultExpandedDepth 决定初次展开到第几层：1 只展开根行，3 连孙层一起铺开

```vue
<script setup lang="ts">
import { XhJsonViewerRoot } from "@xihan-ui/vue";

const payload = {
  server: {
    host: "127.0.0.1",
    port: 5173,
    tls: { enabled: false, cert: null },
  },
  build: { target: "es2022", minify: true },
};
</script>

<template>
  <div style="display: grid; gap: 16px; inline-size: 100%; max-inline-size: 420px">
    <XhJsonViewerRoot :value="payload" :default-expanded-depth="1" />
    <XhJsonViewerRoot :value="payload" :default-expanded-depth="3" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhJsonViewerRoot } from "@xihan-ui/react";

const payload = {
  server: {
    host: "127.0.0.1",
    port: 5173,
    tls: { enabled: false, cert: null },
  },
  build: { target: "es2022", minify: true },
};

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "16px", inlineSize: "100%", maxInlineSize: "420px" }}>
      <XhJsonViewerRoot value={payload} defaultExpandedDepth={1} />
      <XhJsonViewerRoot value={payload} defaultExpandedDepth={3} />
    </div>
  );
}
```

```html
<div style="display: grid; gap: 16px; inline-size: 100%; max-inline-size: 420px">
  <xh-json-viewer id="json-depth-1" default-expanded-depth="1">
    <div data-xh-part="root"></div>
  </xh-json-viewer>

  <xh-json-viewer id="json-depth-3" default-expanded-depth="3">
    <div data-xh-part="root"></div>
  </xh-json-viewer>
</div>

<script type="module">
  // 同一份数据喂给两个视图，差别只在初次摊到第几层
  const payload = {
    server: {
      host: "127.0.0.1",
      port: 5173,
      tls: { enabled: false, cert: null },
    },
    build: { target: "es2022", minify: true },
  };

  for (const id of ["json-depth-1", "json-depth-3"]) {
    document.getElementById(id).value = payload;
  }
</script>
```

### 受控展开

传入 expandedValue 后由宿主决定，组件只发 expanded-value-change 不落内部值，写回后才变化

```vue
<script setup lang="ts">
import { JSON_VIEWER_ROOT_PATH, jsonExpandedPathsToDepth } from "@xihan-ui/headless";
import { XhButton, XhJsonViewerRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const payload = {
  request: { method: "POST", path: "/api/login" },
  response: { code: 200, body: { token: "eyJhbGciOi…", expiresIn: 7200 } },
};

const expanded = ref<string[]>([JSON_VIEWER_ROOT_PATH]);

function onExpandedValueChange(details: { value: string[] }) {
  expanded.value = details.value;
}
</script>

<template>
  <div style="display: grid; gap: 12px; inline-size: 100%; max-inline-size: 420px">
    <div style="display: flex; gap: 8px">
      <XhButton variant="outline" size="sm" @click="expanded = jsonExpandedPathsToDepth(payload, 9)">
        全部展开
      </XhButton>
      <XhButton variant="outline" size="sm" @click="expanded = []">全部收起</XhButton>
    </div>

    <XhJsonViewerRoot
      :value="payload"
      :expanded-value="expanded"
      @expanded-value-change="onExpandedValueChange"
    />
  </div>

  <span data-demo-output>展开了 {{ expanded.length }} 处</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import { JSON_VIEWER_ROOT_PATH, jsonExpandedPathsToDepth } from "@xihan-ui/headless";
import { XhButton, XhJsonViewerRoot } from "@xihan-ui/react";
import { useState } from "react";

const payload = {
  request: { method: "POST", path: "/api/login" },
  response: { code: 200, body: { token: "eyJhbGciOi…", expiresIn: 7200 } },
};

export default function Demo(): ReactNode {
  const [expanded, setExpanded] = useState<string[]>([JSON_VIEWER_ROOT_PATH]);

  return (
    <>
      <div style={{ display: "grid", gap: "12px", inlineSize: "100%", maxInlineSize: "420px" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          <XhButton variant="outline" size="sm" onClick={() => setExpanded(jsonExpandedPathsToDepth(payload, 9))}>
            全部展开
          </XhButton>
          <XhButton variant="outline" size="sm" onClick={() => setExpanded([])}>全部收起</XhButton>
        </div>

        <XhJsonViewerRoot
          value={payload}
          expandedValue={expanded}
          onExpandedValueChange={details => setExpanded(details.value)}
        />
      </div>

      <span data-demo-output>{`展开了 ${expanded.length} 处`}</span>
    </>
  );
}
```

```html
<div style="display: grid; gap: 12px; inline-size: 100%; max-inline-size: 420px">
  <div style="display: flex; gap: 8px">
    <xh-button id="json-controlled-expand" variant="outline" size="sm">
      <button data-xh-part="root">全部展开</button>
    </xh-button>
    <xh-button id="json-controlled-collapse" variant="outline" size="sm">
      <button data-xh-part="root">全部收起</button>
    </xh-button>
  </div>

  <xh-json-viewer id="json-controlled">
    <div data-xh-part="root"></div>
  </xh-json-viewer>
</div>

<span data-demo-output>展开了 <span id="json-controlled-count">1</span> 处</span>

<script type="module">
  const viewer = document.getElementById("json-controlled");
  const countOut = document.getElementById("json-controlled-count");

  const payload = {
    request: { method: "POST", path: "/api/login" },
    response: { code: 200, body: { token: "eyJhbGciOi…", expiresIn: 7200 } },
  };
  viewer.value = payload;

  // 路径就是展开集合的元素：根是 $，往下每层用 [键的 JSON 串] 接着拼
  const ROOT = "$";
  const ALL = [
    ROOT,
    `${ROOT}["request"]`,
    `${ROOT}["response"]`,
    `${ROOT}["response"]["body"]`,
  ];

  // 展开集合由这段脚本持有：组件只发意图，写回才真的改
  function setExpanded(value) {
    viewer.expandedValue = value;
    countOut.textContent = String(value.length);
  }

  setExpanded([ROOT]);
  viewer.addEventListener("expanded-value-change", (event) =>
    setExpanded(event.detail.value),
  );

  const button = (id) =>
    document.getElementById(id).querySelector('[data-xh-part="root"]');

  button("json-controlled-expand").addEventListener("click", () => setExpanded(ALL));
  button("json-controlled-collapse").addEventListener("click", () => setExpanded([]));
</script>
```

### 大数据

maxItems 把超长数组折为一行占位，maxStringLength 截断过长的字符串，一份大 JSON 不会拖慢页面

```vue
<script setup lang="ts">
import { XhJsonViewerRoot } from "@xihan-ui/vue";

const payload = {
  total: 240,
  cursor:
    "eyJvZmZzZXQiOjAsImxpbWl0IjoyMCwic29ydCI6ImNyZWF0ZWRfYXQgZGVzYyJ9-very-long-token",
  items: Array.from({ length: 240 }, (_, i) => `第 ${i + 1} 条`),
};
</script>

<template>
  <XhJsonViewerRoot
    :value="payload"
    :default-expanded-depth="2"
    :max-items="5"
    :max-string-length="24"
    style="inline-size: 100%; max-inline-size: 420px"
  />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhJsonViewerRoot } from "@xihan-ui/react";

const payload = {
  total: 240,
  cursor:
    "eyJvZmZzZXQiOjAsImxpbWl0IjoyMCwic29ydCI6ImNyZWF0ZWRfYXQgZGVzYyJ9-very-long-token",
  items: Array.from({ length: 240 }, (_, i) => `第 ${i + 1} 条`),
};

export default function Demo(): ReactNode {
  return (
    <XhJsonViewerRoot
      value={payload}
      defaultExpandedDepth={2}
      maxItems={5}
      maxStringLength={24}
      style={{ inlineSize: "100%", maxInlineSize: "420px" }}
    />
  );
}
```

```html
<xh-json-viewer
  id="json-large"
  default-expanded-depth="2"
  max-items="5"
  max-string-length="24"
>
  <div data-xh-part="root" style="inline-size: 100%; max-inline-size: 420px"></div>
</xh-json-viewer>

<script type="module">
  // 240 条只摊出 5 条，其余收成一行占位
  document.getElementById("json-large").value = {
    total: 240,
    cursor:
      "eyJvZmZzZXQiOjAsImxpbWl0IjoyMCwic29ydCI6ImNyZWF0ZWRfYXQgZGVzYyJ9-very-long-token",
    items: Array.from({ length: 240 }, (_, i) => `第 ${i + 1} 条`),
  };
</script>
```

### 键排序

sortKeys 使对象键按字典序排列，数组顺序不变；接口返回的字段顺序不稳定时使用它

```vue
<script setup lang="ts">
import { XhJsonViewerRoot } from "@xihan-ui/vue";

const payload = {
  zone: "cn-east-1",
  action: "deploy",
  meta: { retries: 2, at: "2026-08-20", by: "ci" },
  steps: ["build", "test", "publish"],
};
</script>

<template>
  <XhJsonViewerRoot
    :value="payload"
    :default-expanded-depth="2"
    sort-keys
    style="inline-size: 100%; max-inline-size: 420px"
  />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhJsonViewerRoot } from "@xihan-ui/react";

const payload = {
  zone: "cn-east-1",
  action: "deploy",
  meta: { retries: 2, at: "2026-08-20", by: "ci" },
  steps: ["build", "test", "publish"],
};

export default function Demo(): ReactNode {
  return (
    <XhJsonViewerRoot
      value={payload}
      defaultExpandedDepth={2}
      sortKeys
      style={{ inlineSize: "100%", maxInlineSize: "420px" }}
    />
  );
}
```

```html
<xh-json-viewer id="json-sort-keys" default-expanded-depth="2" sort-keys>
  <div data-xh-part="root" style="inline-size: 100%; max-inline-size: 420px"></div>
</xh-json-viewer>

<script type="module">
  document.getElementById("json-sort-keys").value = {
    zone: "cn-east-1",
    action: "deploy",
    meta: { retries: 2, at: "2026-08-20", by: "ci" },
    steps: ["build", "test", "publish"],
  };
</script>
```

### 循环引用

值出现在自己的祖先链上即停止并标为 [Circular]，不会无限递归；共享引用不算环，照常展开

```vue
<script setup lang="ts">
import { XhJsonViewerRoot } from "@xihan-ui/vue";

const shared = { id: 1 };
const node: Record<string, unknown> = { name: "root", left: shared, right: shared };
// 指回自己：摊到这里就停
node.parent = node;
</script>

<template>
  <XhJsonViewerRoot
    :value="node"
    :default-expanded-depth="2"
    style="inline-size: 100%; max-inline-size: 420px"
  />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhJsonViewerRoot } from "@xihan-ui/react";

const shared = { id: 1 };
const node: Record<string, unknown> = { name: "root", left: shared, right: shared };
// 指回自己：摊到这里就停
node.parent = node;

export default function Demo(): ReactNode {
  return (
    <XhJsonViewerRoot
      value={node}
      defaultExpandedDepth={2}
      style={{ inlineSize: "100%", maxInlineSize: "420px" }}
    />
  );
}
```

```html
<xh-json-viewer id="json-circular" default-expanded-depth="2">
  <div data-xh-part="root" style="inline-size: 100%; max-inline-size: 420px"></div>
</xh-json-viewer>

<script type="module">
  const shared = { id: 1 };
  const node = { name: "root", left: shared, right: shared };
  // 指回自己：摊到这里就停
  node.parent = node;

  document.getElementById("json-circular").value = node;
</script>
```

### 形态与尺寸

variant 只换外框：outline 带描边与底色，subtle 淡底无描边，ghost 去掉外框与底色；size 三档只改变字号与层级缩进，行的结构与配色都不变

```vue
<script setup lang="ts">
import { XhJsonViewerRoot } from "@xihan-ui/vue";

const payload = { id: 7, label: "曦寒", nested: { ok: true } };
const variants = ["outline", "subtle", "ghost"] as const;
const sizes = ["sm", "md", "lg"] as const;
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-4); inline-size: 100%; max-inline-size: 420px">
    <div style="display: grid; gap: var(--xh-space-3)">
      <XhJsonViewerRoot
        v-for="variant in variants"
        :key="variant"
        :value="payload"
        :default-expanded-depth="2"
        :variant="variant"
      />
    </div>

    <div style="display: grid; gap: var(--xh-space-3)">
      <XhJsonViewerRoot
        v-for="size in sizes"
        :key="size"
        :value="payload"
        :default-expanded-depth="2"
        :size="size"
      />
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhJsonViewerRoot } from "@xihan-ui/react";

const payload = { id: 7, label: "曦寒", nested: { ok: true } };
const variants = ["outline", "subtle", "ghost"] as const;
const sizes = ["sm", "md", "lg"] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-4)", inlineSize: "100%", maxInlineSize: "420px" }}>
      <div style={{ display: "grid", gap: "var(--xh-space-3)" }}>
        {variants.map(variant => (
          <XhJsonViewerRoot key={variant} value={payload} defaultExpandedDepth={2} variant={variant} />
        ))}
      </div>

      <div style={{ display: "grid", gap: "var(--xh-space-3)" }}>
        {sizes.map(size => (
          <XhJsonViewerRoot key={size} value={payload} defaultExpandedDepth={2} size={size} />
        ))}
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4); inline-size: 100%; max-inline-size: 420px">
  <div style="display: grid; gap: var(--xh-space-3)">
    <xh-json-viewer id="json-variant-outline" default-expanded-depth="2" variant="outline">
      <div data-xh-part="root"></div>
    </xh-json-viewer>

    <xh-json-viewer id="json-variant-subtle" default-expanded-depth="2" variant="subtle">
      <div data-xh-part="root"></div>
    </xh-json-viewer>

    <xh-json-viewer id="json-variant-ghost" default-expanded-depth="2" variant="ghost">
      <div data-xh-part="root"></div>
    </xh-json-viewer>
  </div>

  <div style="display: grid; gap: var(--xh-space-3)">
    <xh-json-viewer id="json-size-sm" default-expanded-depth="2" size="sm">
      <div data-xh-part="root"></div>
    </xh-json-viewer>

    <xh-json-viewer id="json-size-md" default-expanded-depth="2" size="md">
      <div data-xh-part="root"></div>
    </xh-json-viewer>

    <xh-json-viewer id="json-size-lg" default-expanded-depth="2" size="lg">
      <div data-xh-part="root"></div>
    </xh-json-viewer>
  </div>
</div>

<script type="module">
  const payload = { id: 7, label: "曦寒", nested: { ok: true } };
  const ids = [
    "json-variant-outline",
    "json-variant-subtle",
    "json-variant-ghost",
    "json-size-sm",
    "json-size-md",
    "json-size-lg",
  ];
  for (const id of ids) {
    document.getElementById(id).value = payload;
  }
</script>
```

### 原文视图

view="text" 直接输出缩进后的 JSON 原文：整块可框选可复制，且不受 maxStringLength / maxItems 折减

```vue
<script setup lang="ts">
import { XhJsonViewerRoot, XhSwitch } from "@xihan-ui/vue";
import { ref } from "vue";

const payload = {
  orderNo: "SO-2026-0825-0417",
  amount: 12.5,
  items: [
    { sku: "A-1001", qty: 2 },
    { sku: "B-2003", qty: 1 },
  ],
  remark: "跨境订单，需人工复核收件地址与税号",
};

const view = ref<"tree" | "text">("text");
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 8px; inline-size: 100%; max-inline-size: 420px">
    <XhSwitch :checked="view === 'text'" @update:checked="view = $event ? 'text' : 'tree'">
      原文视图
    </XhSwitch>
    <XhJsonViewerRoot :value="payload" :view="view" :default-expanded-depth="2" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhJsonViewerRoot, XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

const payload = {
  orderNo: "SO-2026-0825-0417",
  amount: 12.5,
  items: [
    { sku: "A-1001", qty: 2 },
    { sku: "B-2003", qty: 1 },
  ],
  remark: "跨境订单，需人工复核收件地址与税号",
};

export default function Demo(): ReactNode {
  const [view, setView] = useState<"tree" | "text">("text");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", inlineSize: "100%", maxInlineSize: "420px" }}>
      <XhSwitch
        checked={view === "text"}
        onCheckedChange={details => setView(details.checked ? "text" : "tree")}
      >
        原文视图
      </XhSwitch>
      <XhJsonViewerRoot value={payload} view={view} defaultExpandedDepth={2} />
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 8px; inline-size: 100%; max-inline-size: 420px">
  <xh-switch id="json-text-toggle" default-checked>
    <label data-xh-part="label">
      <button data-xh-part="root">
        <span data-xh-part="thumb"></span>
      </button>
      <span data-xh-part="text">原文视图</span>
    </label>
  </xh-switch>
  <xh-json-viewer id="json-text" view="text" default-expanded-depth="2">
    <div data-xh-part="root"></div>
  </xh-json-viewer>
</div>

<script type="module">
  const viewer = document.getElementById("json-text");
  // 开着看原文，关掉回到树
  document.getElementById("json-text-toggle").addEventListener("checked-change", (event) => {
    viewer.view = event.detail.checked ? "text" : "tree";
  });

  viewer.value = {
    orderNo: "SO-2026-0825-0417",
    amount: 12.5,
    items: [
      { sku: "A-1001", qty: 2 },
      { sku: "B-2003", qty: 1 },
    ],
    remark: "跨境订单，需人工复核收件地址与税号",
  };
</script>
```

### 空态

一行都无法展开时显示空态格：上一份改写了空态文字，下一份不写即铺 translations.empty 那句话

```vue
<script setup lang="ts">
import { XhButton, XhJsonViewerRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const payload = ref<unknown>(undefined);

function toggle(): void {
  payload.value = payload.value === undefined ? { id: 7, label: "曦寒" } : undefined;
}
</script>

<template>
  <div style="display: grid; gap: 12px; inline-size: 100%; max-inline-size: 420px">
    <XhButton size="sm" variant="outline" @click="toggle">
      {{ payload === undefined ? "喂一份数据" : "把数据撤掉" }}
    </XhButton>

    <!-- 不写插槽即铺 translations.empty 那句话 -->
    <XhJsonViewerRoot :value="payload" :default-expanded-depth="2">
      <template #empty>这份接口还没有返回内容</template>
    </XhJsonViewerRoot>

    <XhJsonViewerRoot :value="payload" :default-expanded-depth="2" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhJsonViewerRoot } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [payload, setPayload] = useState<unknown>(undefined);

  function toggle(): void {
    setPayload(payload === undefined ? { id: 7, label: "曦寒" } : undefined);
  }

  return (
    <div style={{ display: "grid", gap: "12px", inlineSize: "100%", maxInlineSize: "420px" }}>
      <XhButton size="sm" variant="outline" onClick={toggle}>
        {payload === undefined ? "喂一份数据" : "把数据撤掉"}
      </XhButton>

      {/* 不写这一格即铺 translations.empty 那句话 */}
      <XhJsonViewerRoot value={payload} defaultExpandedDepth={2} empty="这份接口还没有返回内容" />

      <XhJsonViewerRoot value={payload} defaultExpandedDepth={2} />
    </div>
  );
}
```

```html
<div style="display: grid; gap: 12px; inline-size: 100%; max-inline-size: 420px">
  <xh-button size="sm" variant="outline">
    <button id="json-empty-toggle" data-xh-part="root">喂一份数据</button>
  </xh-button>

  <xh-json-viewer id="json-empty-a" default-expanded-depth="2">
    <div data-xh-part="root"></div>
  </xh-json-viewer>

  <xh-json-viewer id="json-empty-b" default-expanded-depth="2">
    <div data-xh-part="root"></div>
  </xh-json-viewer>
</div>

<script type="module">
  const viewers = ["json-empty-a", "json-empty-b"].map((id) => document.getElementById(id));
  const toggle = document.getElementById("json-empty-toggle");

  // 文案走 translations，缺省是英文的 No data；它是对象，只走属性
  viewers[0].translations = { empty: "这份接口还没有返回内容" };

  toggle.addEventListener("click", () => {
    const next = viewers[0].value === undefined ? { id: 7, label: "曦寒" } : undefined;
    for (const el of viewers) el.value = next;
    toggle.textContent = next === undefined ? "喂一份数据" : "把数据撤掉";
  });
</script>
```

### 搜索

search 标出键名与值里含有搜索词的行并展开它们的祖先，命中的那一段铺成 mark；工具条里的上一条 / 下一条在命中之间逐个走，停住的那一条换成实心并滚进视野

```vue
<script setup lang="ts">
import {
  XhButton,
  XhJsonViewerRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const payload = {
  name: "曦寒视图",
  version: "1.0.0-alpha.2",
  author: { name: "曦寒", site: "xihanfun.com" },
  packages: [
    { name: "@xihan-ui/vue", size: 128 },
    { name: "@xihan-ui/react", size: 131 },
    { name: "@xihan-ui/web-components", size: 142 },
  ],
};

const query = ref("xihan");
</script>

<template>
  <XhJsonViewerRoot :value="payload" :search="query" style="inline-size: 100%; max-inline-size: 460px">
    <template #toolbar="{ searchMatches, activeMatch, nextMatch, prevMatch }">
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-block-end: 8px">
        <XhTextFieldRoot v-model:value="query" placeholder="搜索键名或值" size="sm">
          <XhTextFieldControl>
            <XhTextFieldInput aria-label="搜索 JSON" />
          </XhTextFieldControl>
        </XhTextFieldRoot>
        <XhButton variant="outline" size="sm" :disabled="!searchMatches.length" @click="prevMatch">上一条</XhButton>
        <XhButton variant="outline" size="sm" :disabled="!searchMatches.length" @click="nextMatch">下一条</XhButton>
        <span aria-live="polite">
          {{ searchMatches.length ? `${activeMatch ? searchMatches.indexOf(activeMatch) + 1 : 0} / ${searchMatches.length}` : "无命中" }}
        </span>
      </div>
    </template>
  </XhJsonViewerRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhJsonViewerRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useState } from "react";

const payload = {
  name: "曦寒视图",
  version: "1.0.0-alpha.2",
  author: { name: "曦寒", site: "xihanfun.com" },
  packages: [
    { name: "@xihan-ui/vue", size: 128 },
    { name: "@xihan-ui/react", size: 131 },
    { name: "@xihan-ui/web-components", size: 142 },
  ],
};

export default function Demo(): ReactNode {
  const [query, setQuery] = useState("xihan");
  return (
    <XhJsonViewerRoot
      value={payload}
      search={query}
      style={{ inlineSize: "100%", maxInlineSize: "460px" }}
      toolbar={({ searchMatches, activeMatch, nextMatch, prevMatch }) => (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBlockEnd: "8px" }}>
          <XhTextFieldRoot value={query} onValueChange={({ value }) => setQuery(value)} placeholder="搜索键名或值" size="sm">
            <XhTextFieldControl>
              <XhTextFieldInput aria-label="搜索 JSON" />
            </XhTextFieldControl>
          </XhTextFieldRoot>
          <XhButton variant="outline" size="sm" disabled={!searchMatches.length} onClick={prevMatch}>上一条</XhButton>
          <XhButton variant="outline" size="sm" disabled={!searchMatches.length} onClick={nextMatch}>下一条</XhButton>
          <span aria-live="polite">
            {searchMatches.length
              ? `${activeMatch ? searchMatches.indexOf(activeMatch) + 1 : 0} / ${searchMatches.length}`
              : "无命中"}
          </span>
        </div>
      )}
    />
  );
}
```

```html
<!-- 工具条写在根之前；搜索词经 search 属性交给元素，上一条 / 下一条调用元素的 prevMatch / nextMatch -->
<div style="inline-size: 100%; max-inline-size: 460px">
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-block-end: 8px">
    <xh-text-field id="json-search-field" placeholder="搜索键名或值" size="sm" value="xihan">
      <div data-xh-part="root">
        <div data-xh-part="control">
          <input data-xh-part="input" aria-label="搜索 JSON" />
        </div>
      </div>
    </xh-text-field>
    <xh-button id="json-search-prev" variant="outline" size="sm">
      <button data-xh-part="root">上一条</button>
    </xh-button>
    <xh-button id="json-search-next" variant="outline" size="sm">
      <button data-xh-part="root">下一条</button>
    </xh-button>
    <span id="json-search-count" aria-live="polite"></span>
  </div>
  <xh-json-viewer id="json-search-viewer" search="xihan">
    <div data-xh-part="root"></div>
  </xh-json-viewer>
</div>

<script type="module">
  const viewer = document.getElementById("json-search-viewer");
  const field = document.getElementById("json-search-field");
  const count = document.getElementById("json-search-count");
  viewer.value = {
  name: "曦寒视图",
  version: "1.0.0-alpha.2",
  author: { name: "曦寒", site: "xihanfun.com" },
  packages: [
    { name: "@xihan-ui/vue", size: 128 },
    { name: "@xihan-ui/react", size: 131 },
    { name: "@xihan-ui/web-components", size: 142 },
  ],
};

  // 计数与两颗按钮跟着命中走：命中与停在哪一条都是即时算出的，改完搜索词就能读
  function refresh() {
    const matches = viewer.searchMatches;
    const at = viewer.activeMatch ? matches.indexOf(viewer.activeMatch) + 1 : 0;
    count.textContent = matches.length ? `${at} / ${matches.length}` : "无命中";
    for (const id of ["json-search-prev", "json-search-next"])
      document.getElementById(id).disabled = matches.length === 0;
  }

  field.addEventListener("value-change", (event) => {
    field.value = event.detail.value;
    viewer.search = event.detail.value;
    refresh();
  });
  document.getElementById("json-search-prev").addEventListener("click", () => {
    viewer.prevMatch();
    refresh();
  });
  document.getElementById("json-search-next").addEventListener("click", () => {
    viewer.nextMatch();
    refresh();
  });
  refresh();
</script>
```

### 内建工具条

tools 打开内建工具条：树档有展开全部 / 收起全部，原文档有自动换行，复制原文与原文开关固定在末端；数组只铺列出的几项

```vue
<script setup lang="ts">
import { XhJsonViewerRoot } from "@xihan-ui/vue";

const payload = {
  traceId: "9ef5a8c3e1b44f0f",
  request: {
    method: "POST",
    url: "/api/workflow/definition/new-version?tenant=hangzhou-branch&operator=owner&reason=quarterly-review",
    headers: { "content-type": "application/json", "x-request-id": "c0d1e2f3" },
  },
  response: { status: 200, elapsed: 35, body: { id: "207795978470952990", version: 3 } },
};
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; inline-size: 100%; max-inline-size: 480px">
    <XhJsonViewerRoot :value="payload" tools :default-expanded-depth="2" />
    <XhJsonViewerRoot :value="payload" :tools="['copy', 'view']" default-view="text" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhJsonViewerRoot } from "@xihan-ui/react";

const payload = {
  traceId: "9ef5a8c3e1b44f0f",
  request: {
    method: "POST",
    url: "/api/workflow/definition/new-version?tenant=hangzhou-branch&operator=owner&reason=quarterly-review",
    headers: { "content-type": "application/json", "x-request-id": "c0d1e2f3" },
  },
  response: { status: 200, elapsed: 35, body: { id: "207795978470952990", version: 3 } },
};

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px", inlineSize: "100%", maxInlineSize: "480px" }}>
      <XhJsonViewerRoot value={payload} tools defaultExpandedDepth={2} />
      <XhJsonViewerRoot value={payload} tools={["copy", "view"]} defaultView="text" />
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 16px; inline-size: 100%; max-inline-size: 480px">
  <xh-json-viewer class="json-tools-demo" tools default-expanded-depth="2">
    <div data-xh-part="root"></div>
  </xh-json-viewer>
  <xh-json-viewer class="json-tools-demo" tools="copy view" default-view="text">
    <div data-xh-part="root"></div>
  </xh-json-viewer>
</div>

<script type="module">
  const payload = {
    traceId: "9ef5a8c3e1b44f0f",
    request: {
      method: "POST",
      url: "/api/workflow/definition/new-version?tenant=hangzhou-branch&operator=owner&reason=quarterly-review",
      headers: { "content-type": "application/json", "x-request-id": "c0d1e2f3" },
    },
    response: { status: 200, elapsed: 35, body: { id: "207795978470952990", version: 3 } },
  };

  for (const viewer of document.querySelectorAll(".json-tools-demo"))
    viewer.value = payload;
</script>
```

## 设计指引

### 何时使用

- 调试面板、接口返回体、配置文件的只读呈现。
- 日志详情中的大段结构化字段，直接铺开会淹没正文。

### 何时不用

- 数据可编辑时，本组件只读；修改值需要自行接入[表单](./form)与[文本字段](./text-field)。
- 数据只是一段带语法高亮的源码时，使用[代码视图](./code-view)。
- 层级数据不是 JSON、键名与类型没有语义时，使用[树](./tree)；它处理通用层级数据与选中，本组件处理 JSON 的类型语义（键名、值形态、按类型着色、循环引用）。
- 只有几个字段需要平铺展示时，使用[描述列表](./descriptions)。

### 相近组件

- [树](./tree)：节点来自作者给的 `collection`，可以选中、勾选、拖放换位与懒加载子项；本组件直接吃任意 JSON 值，行由组件展开，只读。用户要在层级里选择、操作节点时选它。
- [代码视图](./code-view)：按语言给源码着色，带行号与折叠；本组件的原文档（`view="text"`）只认 JSON，并能切回可折叠的树档。不是 JSON 的源码选它。
- [描述列表](./descriptions)：一条记录的几对标签与值平铺展示；给业务用户看几项字段时选它。

### 特性

- 行结构由 `value` 展开，作者不写任何行标记，根容器内原有内容由组件接管。对象内确实存在值为 `undefined` 的成员时，该行照常展开。
- 非受控的展开集合按 `defaultExpandedDepth` 计算：数据晚于组件挂载到达（自定义元素常先升级、再由脚本写 `.value`）也能计算，第一次展开或收起之后固定，不再跟随数据。
- 循环引用展开到即停，标记为 `[Circular]`，不会无限递归。
- 每一行带 `data-value-type`，六种值形态各自着色。原文档同样着色：原文按类别切成 `token` 部件（`data-kind` 为 `key`、`string`、`number`、`boolean`、`null`、`punctuation`），与树档使用同一组覆盖槽与语法令牌；原文无法识别为 JSON 时整段不着色。
- 没有任何行可展开时由 `empty` 部件说明，文案使用 `translations.empty`，作者也可以自行写入内容。
- 内建工具条（`tools`）是根的第一个孩子：展开 / 收起全部是一颗切换钮，只在树档出现，还有收着的分支时按下展开全部，已经全部展开时按下收回顶层；「自动换行」只在原文档出现；复制与树 / 原文切换钮固定在末端，切换形态时这两颗不移动，切换钮的名称与字形取要切去的那一档。
- 复制钮写入的是原文档那一份文本（不受 `maxStringLength` / `maxItems` 折减），无论当前处于哪一档；成功后钮换成对钩约 3 秒。剪贴板接口要求安全上下文。
- 给了 `source` 时，headless 另导出它用的那个重排函数 `formatJsonSource`。
- 只支持 JSON 能表达的形状，传入活对象时呈现有损：`Date` / `Map` / `Set` 一律按自有可枚举键展开，因此显示为 `{}`；`undefined` 归入 `null` 一档、显示为 `undefined`；`bigint` 归入 `number`；函数与 symbol 归入 `string`，按各自的字符串形式呈现。需要如实展示这些值时先转换为 JSON 能表达的形状。
- 自定义元素侧：`value` 属性接受一段 JSON 文本（无法解析时按字符串值展示），对象与数组直接赋 property（`el.value = { … }`）；`expandedValue` / `defaultExpandedValue` / `translations` 没有对应属性，只能通过 property 设置，写成 `expanded-value='["$"]'` 不会生效。

### 组合

- 搜索：`search` 命中行的祖先分支展开之后照常能收起，命中的那一段铺成 `mark` 部件。搜索框与上一条 / 下一条由作者摆在树之前：Vue 写进 `toolbar` 插槽，React 经 `toolbar` 传入，载荷是 `searchMatches`、`activeMatch`、`nextMatch`、`prevMatch`；Web Components 在元素上取 `searchMatches` / `activeMatch` 并调用 `nextMatch()` / `prevMatch()`。停住的那一条投影 `data-current`、命中片段换成实心，并被滚进视野。
- 放入[标签页](./tabs)或[抽屉](./drawer)作为调试面板；行数多时套一层[滚动区域](./scroll-area)。
- 只需要复制原文时打开 `tools` 的 `copy` 一项；复制钮要放在别处或换成带文字的样式时，改用[剪贴板](./clipboard)并把 `jsonText(value, sortKeys)` 的结果交给它。
- 搜索框（`toolbar` 插槽）与内建工具条可以同时使用：插槽内容排在根之前，内建工具条排在根内的最前面。
- 自定义渲染器用 headless 导出的 `groupJsonViewerNodesByParent(nodes)` 把可见行按父路径分组：保留父路径首次出现的顺序、组内的输入顺序与节点身份。

### 最佳实践

- 大数据必须提供 `maxItems` 与 `maxStringLength`：一次展开几万行会让页面停滞。
- 默认展开层数不宜过大：`defaultExpandedDepth` 超过 2 会把整份数据铺满屏幕。
- 值的类型只靠颜色区分不够，字符串的引号、`null` 的字面量都要保留。
- 用 `setExpandedValue`、`collapseAll()` 或受控的 `expandedValue` 从外部收起分支时，焦点若在被收起的子层里，那一行离开 DOM、焦点落回 `<body>`；组件不替这条路径归还焦点，从外部收起前先把焦点交回分支行。

### 反模式

- 将它用作日志流：日志是时间序的条目，使用[日志](./log)。
- 把几 MB 的响应体原样传入，让用户自行查找。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-json-viewer>` |
| Vue / React 组件 | `XhJsonViewerRoot` |
| Vue 组合式函数 | `useJsonViewer` |
| 状态机 | `jsonViewerMachine` |
| 皮肤 | `@xihan-ui/styles/json-viewer.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `unknown` |  | 要展示的值，任意形状。未提供时为空视图（不展开任何行）。 |
| `view` | `JsonViewerView` |  | 展示形态。提供即受控：cell 直读 prop，原文开关只发 onViewChange 不落内部值。 text 档直接输出 JSON 原文：整块可框选可复制，且不受 maxStringLength / maxItems 折减： 目的是与后端下发的内容完全一致。展开集合与键盘导航在该档上不生效。 |
| `defaultView` | `JsonViewerView` |  | 非受控初值，默认 tree。 |
| `source` | `string` |  | 值的原文（如后端下发的那段 JSON 文本）。提供时原文档与复制钮一律取它：能解析成 JSON 就只按两格缩进重排， 数字、字符串等字面量一字不改；解析不了就原样。value 是解析过的值，超出安全整数的数字已经失真， 原文才是与后端一致的那一份。不提供时由 value 序列化。树档照旧展示 value。 |
| `wrap` | `boolean` |  | 原文档是否自动换行。提供即受控，写入只发 onWrapChange。缺省不换行：长行横向滚动，缩进不被折乱。 |
| `defaultWrap` | `boolean` |  | 非受控初值，默认 false。 |
| `tools` | `boolean \| readonly JsonViewerTool[]` |  | 内建工具条：不提供即没有工具条；true 铺出全部工具；数组只铺列出的几项。 钮的排列由组件定（展开 / 收起、换行、复制、原文开关依次排在条的末端），与数组顺序无关； 数组里出现未知的工具名即抛错。 |
| `variant` | `ControlVariant` |  | 外框形态：outline 带描边与底色（默认），subtle 淡底无描边，ghost 去掉描边与底色只保留内容。 |
| `expandedValue` | `string[]` |  | 展开集合（元素是行路径）。提供即受控：cell 直读 prop，写入只发 onExpandedValueChange 不落内部值。 |
| `defaultExpandedValue` | `string[]` |  | 非受控初值；未提供时按 defaultExpandedDepth 计算。 |
| `defaultExpandedDepth` | `number` |  | 初始展开到第几层（层级号不超过它的分支全部展开），默认 1，即只展开根行。 |
| `maxStringLength` | `number` |  | 字符串值超过该字符数即截断并补省略号；未提供时不截断。 |
| `maxItems` | `number` |  | 同一层最多展开该数量的成员，其余收为一行占位；未提供时全部展开。 |
| `sortKeys` | `boolean` |  | 对象键按字典序排列；数组顺序不受影响。 |
| `loop` | `boolean` |  | 上下键到达首尾是否回绕，默认 false。 |
| `dir` | `Direction` |  | 文字方向，只对调左右方向键的展开 / 收起语义；未提供时从 DOM 读取。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。 |
| `search` | `string` |  | 搜索词：键名与值文本里含有它（不区分大小写）的行即为命中。 命中行的祖先分支自动展开（写进展开集合），命中片段由作者按 `api.segments` 铺成 mark 部件。 空串与只含空白视为没有搜索。 |
| `translations` | `Partial<JsonViewerTranslations>` |  |  |
| `onExpandedValueChange` | `(details: JsonViewerExpandedValueChangeDetails) => void` |  |  |
| `onViewChange` | `(details: JsonViewerViewChangeDetails) => void` |  | 原文开关切换了展示形态；受控时由宿主据此回写 view。 |
| `onWrapChange` | `(details: JsonViewerWrapChangeDetails) => void` |  | 换行开关切换了原文档的换行；受控时由宿主据此回写 wrap。 |
| `onCopyError` | `(details: JsonViewerCopyErrorDetails) => void` |  | 复制钮写入剪贴板失败时通知；此时复制钮已回到常态，不留下「已复制」的假象。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `expanded-value-change` | `JsonViewerExpandedValueChangeDetails` | 展开集合变化；detail 为 `{ value: string[] }` |
| `view-change` | `JsonViewerViewChangeDetails` | 原文开关切换了展示形态；detail 为 `{ view: 'tree' \| 'text' }` |
| `wrap-change` | `JsonViewerWrapChangeDetails` | 换行开关切换了原文档的换行；detail 为 `{ wrap: boolean }` |
| `copy-error` | `JsonViewerCopyErrorDetails` | 复制钮写入剪贴板失败；detail 为 `{ error: unknown, value: string }` |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhJsonViewerRoot` | `empty` | — |  |
| `XhJsonViewerRoot` | `toolbar` | `JsonViewerToolbarSlotProps` | 树之前的一条：放搜索框与上一条 / 下一条，渲染为根的前一个兄弟。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhJsonViewerRoot` | `empty` | `ReactNode` |  | 空态格子的内容；未写时铺设 translations 中的兜底文案。 |
| `XhJsonViewerRoot` | `toolbar` | `SlotChildren<JsonViewerToolbarSlotProps>` |  | 树之前的一条：放搜索框与上一条 / 下一条，渲染为根的前一个兄弟。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `branch` | 'open' \| 'closed' |
| `branch-control` | 'open' \| 'closed' |
| `branch-trigger` | 'open' \| 'closed' |
| `branch-indicator` | 'open' \| 'closed' |
| `branch-text` | 'open' \| 'closed' |
| `branch-summary` | 'open' \| 'closed' |
| `branch-content` | 'open' \| 'closed' |
| `preview` | 'open' \| 'closed' |
| `expand-trigger` | 'open' \| 'closed' |
| `wrap-trigger` | 'on' \| 'off' |
| `copy-trigger` | 'idle' \| 'copying' \| 'copied' |
| `status` | 'idle' \| 'copying' \| 'copied' |

以下名称仅用于内部状态机。

**状态**：`idle` · `copying` · `copied`

**事件**：`EXPANDED.SET` · `BRANCH.EXPAND` · `BRANCH.COLLAPSE` · `BRANCH.TOGGLE` · `NODE.FOCUS` · `VIEWER.BLUR` · `PRESS.START` · `PRESS.END` · `MATCH.SET` · `SEARCH.SYNC` · `VIEW.SET` · `WRAP.SET` · `COPY.TRIGGER` · `COPY.SUCCESS` · `COPY.ERROR` · `after.timeout` · `TOOL.PRESS.START` · `TOOL.PRESS.END`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `visibleNodes` | `readonly JsonViewerNode[]` | 当前可见行序列（收起分支的子行不在其中）。 方向键、Home/End 都在它上面移动，适配器也按它铺设 DOM。 |
| `expandedValue` | `string[]` |  |
| `focusedValue` | `string \| null` | roving tabindex 的锚点行：焦点在树内时即当前行，焦点离开后仍保留（Tab 回来时落回它）； 它已随分支收起而不再可见时为 null。 |
| `isFocusWithin` | `boolean` | 焦点当前是否在树内。行的高亮标记随它变化，锚点不随之变化。 |
| `isExpanded` | `(value: string) => boolean` |  |
| `previewText` | `(node: JsonViewerNode) => string` | 分支收起摘要的显示文字（如 `{…} 3`），只用于视觉；叶子行返回空串。 |
| `branchSummary` | `(node: JsonViewerNode) => string` | 分支的可及名字（键名，根行取 translations.root；收起时带上成员数），铺进 branch-summary。 |
| `valueText` | `(node: JsonViewerNode) => string` | 值的显示文字；截断占位行返回其余 N 项的文案。 |
| `setExpandedValue` | `(next: string[]) => void` |  |
| `expand` | `(value: string) => void` |  |
| `collapse` | `(value: string) => void` |  |
| `toggle` | `(value: string) => void` |  |
| `view` | `JsonViewerView` | 当前生效的展示形态。 |
| `wrap` | `boolean` | 原文档当前是否自动换行。 |
| `tools` | `readonly JsonViewerTool[]` | 工具条上铺的工具，按条上的排列顺序；没有工具条时为空。 |
| `copyStatus` | `JsonViewerCopyStatus` | 复制钮的写入相位。 |
| `copied` | `boolean` | 已复制成功且仍在停留窗口内：复制钮换成对钩、播报区念出成功回执的唯一判据。 |
| `announcement` | `string` | 播报区该念的语句；未到已复制档时为空串。 |
| `setView` | `(view: JsonViewerView) => void` |  |
| `setWrap` | `(wrap: boolean) => void` |  |
| `expandAll` | `() => void` | 展开全部分支（maxItems 折掉的成员与循环引用照旧不展开）。 |
| `collapseAll` | `() => void` | 收起到只剩顶层：根行留着展开，其下的分支全部收起。 |
| `allExpanded` | `boolean` | 每一层的分支都已展开（maxItems 折掉的成员与循环引用不算分支）。展开 / 收起钮据此决定这一下是展开还是收起； 只有根一层分支、没有可展开的子层时为 false。原文档不算，恒为 false。 |
| `copy` | `() => void` | 把 JSON 原文写进剪贴板，与点复制钮走同一路径。 |
| `isEmpty` | `boolean` | 无法展开任何一行：value 未提供或为 undefined。空态部件随它显隐。 |
| `emptyText` | `string` | 空态的兜底文案，作者未向空态部件写入内容时铺设它。 |
| `text` | `string` | 原文档展示、复制钮写入的那份文本：提供了 source 时是它重排缩进后的样子，否则由 value 序列化（键序与环路记号与树档一致）。 |
| `textSegments` | `readonly JsonViewerTextSegment[]` | 原文按类别切成的段，依次拼接恒等于 text：键名、标量与标点各成一段，铺成 token 部件着色，空白按纯文本铺。 原文解析不了时整段一个不着色的段。只在原文档切分，树档为空：树档用不上，不白算一遍。 |
| `searchMatches` | `readonly string[]` | 命中搜索词的行路径，按树序排列；没有搜索时为空。 |
| `activeMatch` | `string \| null` | 在命中之间逐个走时停在哪一行；没有时为 null。 |
| `nextMatch` | `() => void` | 停到下一条命中（走到末尾回到第一条），并把它滚进视野。 |
| `prevMatch` | `() => void` | 停到上一条命中（走到开头回到最后一条），并把它滚进视野。 |
| `setActiveMatch` | `(value: string \| null) => void` |  |
| `keySegments` | `(node: JsonViewerNode) => readonly HighlightSegment[]` | 键名按搜索词切成的片段，依次拼接恒等于键名；命中的片段铺成 mark 部件。 没有搜索或没有键名时整段是一个不命中的片段。 |
| `valueSegments` | `(node: JsonViewerNode) => readonly HighlightSegment[]` | 值文本（即 valueText）按搜索词切成的片段；截断占位行的文案不参与命中。 |
| `getRootProps` | `() => T['element']` |  |
| `getTreeProps` | `() => T['element']` |  |
| `getTextProps` | `() => T['element']` |  |
| `getTokenProps` | `(props: JsonViewerTokenProps) => T['element']` | 原文档里有类别的一段（键名、标量、标点），带 data-kind 供皮肤按树档同一套颜色着色。 |
| `getItemProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getItemKeyProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getItemValueProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getBranchProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getBranchControlProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getBranchTriggerProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getBranchIndicatorProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getBranchTextProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getBranchSummaryProps` | `(props: JsonViewerNodeProps) => T['element']` | 视觉隐藏的分支名字，分支行的可及名字即取自它。 |
| `getBranchContentProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getPreviewProps` | `(props: JsonViewerNodeProps) => T['element']` |  |
| `getEmptyProps` | `() => T['element']` |  |
| `getMarkProps` | `() => T['element']` | 键名与值文本里命中搜索词的那一段。 |
| `getToolbarProps` | `() => T['element']` | 内建工具条：根的第一个孩子，各颗钮按 tools 铺在其中。 报告 `role=group`：一组有名字的控件，每颗钮各占一个 Tab 位； 不报告 `role=toolbar`，那个角色承诺条内靠方向键移动。 |
| `getExpandTriggerProps` | `() => T['button']` | 展开 / 收起全部的切换钮：data-state 为 open 时已全部展开（再按收起），closed 时还有收着的（再按展开）。 |
| `getWrapTriggerProps` | `() => T['button']` |  |
| `getCopyTriggerProps` | `() => T['button']` |  |
| `getViewTriggerProps` | `() => T['button']` |  |
| `getStatusProps` | `() => T['element']` | 复制成功的播报区：视觉隐藏的 polite 实时区，只要有复制钮就常驻，内容取 announcement。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[树视图（Tree View）模式](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/#keyboardinteraction)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | focus outside the tree | 整棵树只占一个 Tab 位：第一次进来落首行，之后回到上次停留的那一行 |
| `ArrowDown` | focus in tree | 焦点移到下一个可见行（loop 默认关，末行不回绕） |
| `ArrowUp` | focus in tree | 焦点移到上一个可见行（loop 默认关，首行不回绕） |
| `Home` | focus in tree | 焦点移到首个可见行 |
| `End` | focus in tree | 焦点移到末个可见行（展开着的子层也算行） |
| `ArrowRight` | focus on branch（dir=rtl 时改由 ArrowLeft 承担） | 收起的对象/数组就地展开；已展开则把焦点移到首个子行；标量行什么都不做且不吞键 |
| `ArrowLeft` | focus in tree（dir=rtl 时改由 ArrowRight 承担） | 展开的对象/数组就地收起；收起的分支与标量行则把焦点移到父行；根行什么都不做 |
| `Enter` / `Space` | focus on branch | 切换该分支的展开态；焦点在标量行上时不吞这两个键 |
| `Enter` / `Space` | held on branch | 按住期间该分支行（branch-control）投影 data-pressed，与指针 :active 同一副按压面（行只换面不缩放）；抬起或失焦撤下。展开态的切换照旧由这一次按键承担 |
| `*` | focus in tree | 展开与焦点行同一父级的全部分支（已展开的不动）；同级没有可展开的分支时不吞这个键 |
| `Enter` / `Space` | focus on a toolbar trigger（开启 tools 时） | 触发该钮：展开 / 收起全部、切换自动换行或原文、复制原文；按住期间投影 data-pressed，抬起或失焦撤下。工具钮各占一个 Tab 位，条内不靠方向键移动 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `tree` | `aria-label` | label.tree |
| `tree` | `role` | 'tree' |
| `item` | `aria-level` | 数值（条件成立时才出现） |
| `item` | `aria-posinset` | 数值（条件成立时才出现） |
| `item` | `aria-setsize` | 数值（条件成立时才出现） |
| `item` | `role` | 'treeitem' |
| `branch` | `aria-expanded` | 'true' \| 'false' |
| `branch` | `aria-level` | 数值（条件成立时才出现） |
| `branch` | `aria-posinset` | 数值（条件成立时才出现） |
| `branch` | `aria-setsize` | 数值（条件成立时才出现） |
| `branch` | `role` | 'treeitem' |
| `branch-trigger` | `aria-hidden` | 'true' |
| `branch-indicator` | `aria-hidden` | 'true' |
| `branch-text` | `aria-hidden` | 'true' |
| `branch-content` | `role` | 'group' |
| `preview` | `aria-hidden` | 'true' |
| `text` | `aria-label` | label.text |
| `text` | `role` | 'region' |
| `toolbar` | `aria-label` | label.toolbar |
| `toolbar` | `role` | 'group' |
| `wrap-trigger` | `aria-pressed` | 'true' \| 'false' |
| `status` | `aria-atomic` | 'true' |
| `status` | `aria-live` | 'polite' |
| `status` | `role` | 'status' |

- 树是 `role=tree`，每一行是 `role=treeitem`，层级三项（`aria-level` / `aria-posinset` / `aria-setsize`）取自展开结果。
- 展开箭头对读屏隐藏，它重复的是分支自身已报出的 `aria-expanded` 与左右方向键。
- 分支的名称取自己那一行的内容，实际读出的是视觉隐藏的 `branch-summary`；不显式给 `aria-label`：展开后子层的文字也算这一行看得见的字，显式名称装不下它们。
- 收起摘要（`{…} 3`）是排版记号，对读屏隐藏；其中的成员数并入分支的可访问名称（默认读为 `tags, 3 items`，整句可用 `translations.collapsedBranchLabel` 替换）。
- 工具条是 `role=group` 并带可访问名称（`translations.toolbar`），不报告 `role=toolbar`。钮里只有字形，名称取自 `translations`；自动换行是开关钮，开关状态由 `aria-pressed` 报告、名称不变；展开 / 收起与树 / 原文两颗切换钮的名称随动作变化（如「展开全部」「收起全部」），不再另报 `aria-pressed`，免得名称与按下态各说各的。
- 复制成功的回执由视觉隐藏的 `status` 部件（`aria-live="polite"`）读出，钮上的对钩只是视觉标记。

## 样式参考

### 皮肤

`@xihan-ui/styles/json-viewer.css` 按 `[data-scope="json-viewer"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-json-viewer` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-size` | props.size |
| `root` | `data-variant` | 'outline' \| 'subtle' \| 'ghost' |
| `root` | `data-view` | 'tree' \| 'text' |
| `item` | `data-circular` | ''（条件成立时才出现） |
| `item` | `data-current` | ''（条件成立时才出现） |
| `item` | `data-highlighted` | ''（条件成立时才出现） |
| `item` | `data-match` | ''（条件成立时才出现） |
| `item` | `data-truncated` | ''（条件成立时才出现） |
| `item` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `item-key` | `data-circular` | ''（条件成立时才出现） |
| `item-key` | `data-current` | ''（条件成立时才出现） |
| `item-key` | `data-highlighted` | ''（条件成立时才出现） |
| `item-key` | `data-match` | ''（条件成立时才出现） |
| `item-key` | `data-truncated` | ''（条件成立时才出现） |
| `item-key` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `item-value` | `data-circular` | ''（条件成立时才出现） |
| `item-value` | `data-current` | ''（条件成立时才出现） |
| `item-value` | `data-highlighted` | ''（条件成立时才出现） |
| `item-value` | `data-match` | ''（条件成立时才出现） |
| `item-value` | `data-truncated` | ''（条件成立时才出现） |
| `item-value` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `branch` | `data-circular` | ''（条件成立时才出现） |
| `branch` | `data-current` | ''（条件成立时才出现） |
| `branch` | `data-highlighted` | ''（条件成立时才出现） |
| `branch` | `data-match` | ''（条件成立时才出现） |
| `branch` | `data-state` | 'open' \| 'closed' |
| `branch` | `data-truncated` | ''（条件成立时才出现） |
| `branch` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `branch-control` | `data-circular` | ''（条件成立时才出现） |
| `branch-control` | `data-current` | ''（条件成立时才出现） |
| `branch-control` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-control` | `data-match` | ''（条件成立时才出现） |
| `branch-control` | `data-pressed` | ''（条件成立时才出现） |
| `branch-control` | `data-state` | 'open' \| 'closed' |
| `branch-control` | `data-truncated` | ''（条件成立时才出现） |
| `branch-control` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `branch-trigger` | `data-circular` | ''（条件成立时才出现） |
| `branch-trigger` | `data-current` | ''（条件成立时才出现） |
| `branch-trigger` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-trigger` | `data-match` | ''（条件成立时才出现） |
| `branch-trigger` | `data-state` | 'open' \| 'closed' |
| `branch-trigger` | `data-truncated` | ''（条件成立时才出现） |
| `branch-trigger` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `branch-indicator` | `data-circular` | ''（条件成立时才出现） |
| `branch-indicator` | `data-current` | ''（条件成立时才出现） |
| `branch-indicator` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-indicator` | `data-match` | ''（条件成立时才出现） |
| `branch-indicator` | `data-state` | 'open' \| 'closed' |
| `branch-indicator` | `data-truncated` | ''（条件成立时才出现） |
| `branch-indicator` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `branch-indicator` | `data-xh-glyph` | '' |
| `branch-text` | `data-circular` | ''（条件成立时才出现） |
| `branch-text` | `data-current` | ''（条件成立时才出现） |
| `branch-text` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-text` | `data-match` | ''（条件成立时才出现） |
| `branch-text` | `data-state` | 'open' \| 'closed' |
| `branch-text` | `data-truncated` | ''（条件成立时才出现） |
| `branch-text` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `branch-summary` | `data-circular` | ''（条件成立时才出现） |
| `branch-summary` | `data-current` | ''（条件成立时才出现） |
| `branch-summary` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-summary` | `data-match` | ''（条件成立时才出现） |
| `branch-summary` | `data-state` | 'open' \| 'closed' |
| `branch-summary` | `data-truncated` | ''（条件成立时才出现） |
| `branch-summary` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `branch-content` | `data-circular` | ''（条件成立时才出现） |
| `branch-content` | `data-current` | ''（条件成立时才出现） |
| `branch-content` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-content` | `data-match` | ''（条件成立时才出现） |
| `branch-content` | `data-state` | 'open' \| 'closed' |
| `branch-content` | `data-truncated` | ''（条件成立时才出现） |
| `branch-content` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `preview` | `data-circular` | ''（条件成立时才出现） |
| `preview` | `data-current` | ''（条件成立时才出现） |
| `preview` | `data-highlighted` | ''（条件成立时才出现） |
| `preview` | `data-match` | ''（条件成立时才出现） |
| `preview` | `data-state` | 'open' \| 'closed' |
| `preview` | `data-truncated` | ''（条件成立时才出现） |
| `preview` | `data-value-type` | 'string' \| 'number' \| 'boolean' \| 'object' \| 'null' \| 'array'（条件成立时才出现） |
| `text` | `data-wrap` | ''（条件成立时才出现） |
| `token` | `data-kind` | 'string' \| 'number' \| 'boolean' \| 'key' \| 'null' \| 'punctuation' |
| `toolbar` | `data-view` | 'tree' \| 'text' |
| `expand-trigger` | `data-state` | 'open' \| 'closed' |
| `expand-trigger` | `data-xh-action-control` | '' |
| `expand-trigger` | `data-xh-action-display` | 'always' |
| `expand-trigger` | `data-xh-action-profile` | 'icon' |
| `expand-trigger` | `data-xh-action-size` | 'md' \| 'sm' |
| `expand-trigger` | `data-xh-action-variant` | 'ghost' |
| `wrap-trigger` | `data-state` | 'on' \| 'off' |
| `wrap-trigger` | `data-xh-action-control` | '' |
| `wrap-trigger` | `data-xh-action-display` | 'always' |
| `wrap-trigger` | `data-xh-action-profile` | 'icon' |
| `wrap-trigger` | `data-xh-action-size` | 'md' \| 'sm' |
| `wrap-trigger` | `data-xh-action-variant` | 'ghost' |
| `copy-trigger` | `data-copied` | ''（条件成立时才出现） |
| `copy-trigger` | `data-state` | 'idle' \| 'copying' \| 'copied' |
| `copy-trigger` | `data-xh-action-control` | '' |
| `copy-trigger` | `data-xh-action-display` | 'always' |
| `copy-trigger` | `data-xh-action-profile` | 'icon' |
| `copy-trigger` | `data-xh-action-size` | 'md' \| 'sm' |
| `copy-trigger` | `data-xh-action-variant` | 'ghost' |
| `view-trigger` | `data-view` | 'tree' \| 'text' |
| `view-trigger` | `data-xh-action-control` | '' |
| `view-trigger` | `data-xh-action-display` | 'always' |
| `view-trigger` | `data-xh-action-profile` | 'icon' |
| `view-trigger` | `data-xh-action-size` | 'md' \| 'sm' |
| `view-trigger` | `data-xh-action-variant` | 'ghost' |
| `status` | `data-state` | 'idle' \| 'copying' \| 'copied' |
| `status` | `data-xh-visually-hidden` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-json-viewer-bg` | `empty`<br>`root`<br>`text`<br>`tree` | `background` | `default`<br>`is([data-scope='json-viewer'][data-part='tree'], [data-scope='json-viewer'][data-part='text'], [data-scope='json-viewer'][data-part='empty'])`<br>`variant=subtle` | `--xh-bg-subtle`<br>`--xh-bg-surface` | json-viewer 的 empty、root、text、tree 部件 background 覆盖槽。 |
| `--xh-json-viewer-boolean-fg` | `item-value`<br>`token` | `color` | `kind=boolean`<br>`value-type=boolean` | `--xh-syntax-keyword` | json-viewer 的 item-value、token 部件 color 覆盖槽。 |
| `--xh-json-viewer-border` | `empty`<br>`text`<br>`tree` | `border` | `default` | `--xh-border-default` | json-viewer 的 empty、text、tree 部件 border 覆盖槽。 |
| `--xh-json-viewer-empty-fg` | `empty` | `color` | `default` | `--xh-fg-muted` | json-viewer 的 empty 部件 color 覆盖槽。 |
| `--xh-json-viewer-empty-gap` | `empty` | `gap` | `default` | `--xh-space-2` | json-viewer 的 empty 部件 gap 覆盖槽。 |
| `--xh-json-viewer-empty-px` | `empty` | `padding-inline` | `default` | `--xh-space-4` | json-viewer 的 empty 部件 padding-inline 覆盖槽。 |
| `--xh-json-viewer-empty-py` | `empty` | `padding-block` | `default` | `--xh-space-6` | json-viewer 的 empty 部件 padding-block 覆盖槽。 |
| `--xh-json-viewer-fg` | `root` | `color` | `default` | `--xh-fg-default` | json-viewer 的 root 部件 color 覆盖槽。 |
| `--xh-json-viewer-font` | `root`<br>`text` | `font-family` | `default` | `--xh-font-family-mono` | json-viewer 的 root、text 部件 font-family 覆盖槽。 |
| `--xh-json-viewer-font-size` | `root` | `font-size` | `default` | `--xh-_json-viewer-font-size` | json-viewer 的 root 部件 font-size 覆盖槽。 |
| `--xh-json-viewer-icon-size` | `root` | `--xh-icon-size` | `default`<br>`size=lg`<br>`size=sm` | `--xh-glyph-size-lg`<br>`--xh-glyph-size-md`<br>`--xh-glyph-size-sm` | json-viewer 的 root 部件 --xh-icon-size 覆盖槽。 |
| `--xh-json-viewer-indent` | `branch-content` | `padding-inline-start` | `default` | `--xh-_json-viewer-indent` | json-viewer 的 branch-content 部件 padding-inline-start 覆盖槽。 |
| `--xh-json-viewer-indicator-fg` | `branch-trigger` | `color` | `default` | `--xh-fg-subtle` | json-viewer 的 branch-trigger 部件 color 覆盖槽。 |
| `--xh-json-viewer-indicator-size` | `branch-trigger` | `--xh-icon-size`<br>`inline-size` | `default` | `--xh-control-indicator-size` | json-viewer 的 branch-trigger 部件 --xh-icon-size、inline-size 覆盖槽。 |
| `--xh-json-viewer-key-fg` | `branch-text`<br>`item-key`<br>`token` | `color` | `default`<br>`kind=key` | `--xh-fg-brand-strong` | json-viewer 的 branch-text、item-key、token 部件 color 覆盖槽。 |
| `--xh-json-viewer-key-font-weight` | `branch-text`<br>`item-key`<br>`token` | `font-weight` | `default`<br>`kind=key` | `--xh-font-weight-medium` | json-viewer 的 branch-text、item-key、token 部件 font-weight 覆盖槽。 |
| `--xh-json-viewer-mark-bg` | `mark` | `background` | `default` | `--xh-bg-brand-subtle` | json-viewer 的 mark 部件 background 覆盖槽。 |
| `--xh-json-viewer-mark-bg-current` | `branch`<br>`branch-control`<br>`branch-text`<br>`item`<br>`item-key`<br>`item-value`<br>`mark` | `background` | `current` | `--xh-bg-brand` | json-viewer 的 branch、branch-control、branch-text、item、item-key、item-value、mark 部件 background 覆盖槽。 |
| `--xh-json-viewer-mark-fg` | `mark` | `color` | `default` | `--xh-fg-brand-strong` | json-viewer 的 mark 部件 color 覆盖槽。 |
| `--xh-json-viewer-mark-fg-current` | `branch`<br>`branch-control`<br>`branch-text`<br>`item`<br>`item-key`<br>`item-value`<br>`mark` | `color` | `current` | `--xh-fg-on-brand` | json-viewer 的 branch、branch-control、branch-text、item、item-key、item-value、mark 部件 color 覆盖槽。 |
| `--xh-json-viewer-mark-radius` | `mark` | `border-radius` | `default` | `--xh-shape-inset` | json-viewer 的 mark 部件 border-radius 覆盖槽。 |
| `--xh-json-viewer-max-h` | `text`<br>`tree` | `max-block-size` | `default` | `--xh-viewport-max-h` | json-viewer 的 text、tree 部件 max-block-size 覆盖槽。 |
| `--xh-json-viewer-null-fg` | `item-value`<br>`token` | `color` | `kind=null`<br>`value-type=null` | `--xh-fg-subtle` | json-viewer 的 item-value、token 部件 color 覆盖槽。 |
| `--xh-json-viewer-number-fg` | `item-value`<br>`token` | `color` | `kind=number`<br>`value-type=number` | `--xh-syntax-number` | json-viewer 的 item-value、token 部件 color 覆盖槽。 |
| `--xh-json-viewer-preview-fg` | `preview` | `color` | `default` | `--xh-fg-muted` | json-viewer 的 preview 部件 color 覆盖槽。 |
| `--xh-json-viewer-preview-font-size` | `preview` | `font-size` | `default` | `--xh-text-caption-size` | json-viewer 的 preview 部件 font-size 覆盖槽。 |
| `--xh-json-viewer-punctuation-fg` | `branch-text`<br>`item-key`<br>`item-value`<br>`token` | `color` | `default`<br>`kind=punctuation`<br>`value-type=array`<br>`value-type=object` | `--xh-fg-subtle` | json-viewer 的 branch-text、item-key、item-value、token 部件 color 覆盖槽。 |
| `--xh-json-viewer-px` | `text`<br>`tree` | `padding-inline` | `default` | `--xh-space-2` | json-viewer 的 text、tree 部件 padding-inline 覆盖槽。 |
| `--xh-json-viewer-py` | `text`<br>`tree` | `padding-block` | `default` | `--xh-space-2` | json-viewer 的 text、tree 部件 padding-block 覆盖槽。 |
| `--xh-json-viewer-radius` | `empty`<br>`text`<br>`tree` | `border-radius` | `default` | `--xh-shape-surface` | json-viewer 的 empty、text、tree 部件 border-radius 覆盖槽。 |
| `--xh-json-viewer-row-bg-hover` | `branch-control`<br>`item` | `background` | `highlighted`<br>`is(:hover, [data-highlighted])` | `--xh-bg-subtle` | json-viewer 的 branch-control、item 部件 background 覆盖槽。 |
| `--xh-json-viewer-row-bg-pressed` | `branch-control` | `background` | `disabled`<br>`is(:active, [data-pressed])`<br>`not([data-disabled])`<br>`pressed` | `--xh-bg-subtle-hover` | json-viewer 的 branch-control 部件 background 覆盖槽。 |
| `--xh-json-viewer-row-gap` | `branch-control`<br>`item` | `gap` | `default` | `--xh-space-1` | json-viewer 的 branch-control、item 部件 gap 覆盖槽。 |
| `--xh-json-viewer-row-px` | `branch-control`<br>`item` | `padding-inline` | `default` | `--xh-space-1` | json-viewer 的 branch-control、item 部件 padding-inline 覆盖槽。 |
| `--xh-json-viewer-row-py` | `branch-control`<br>`item` | `padding-block` | `default` | `--xh-_json-viewer-row-py` | json-viewer 的 branch-control、item 部件 padding-block 覆盖槽。 |
| `--xh-json-viewer-row-radius` | `branch-control`<br>`item` | `border-radius` | `default` | `--xh-shape-inset` | json-viewer 的 branch-control、item 部件 border-radius 覆盖槽。 |
| `--xh-json-viewer-shadow` | `empty`<br>`text`<br>`tree` | `box-shadow` | `default` | `none` | json-viewer 的 empty、text、tree 部件 box-shadow 覆盖槽。 |
| `--xh-json-viewer-string-fg` | `item-value`<br>`token` | `color` | `kind=string`<br>`value-type=string` | `--xh-syntax-string` | json-viewer 的 item-value、token 部件 color 覆盖槽。 |
| `--xh-json-viewer-text-fg` | `text` | `color` | `default` | `--xh-fg-default` | json-viewer 的 text 部件 color 覆盖槽。 |
| `--xh-json-viewer-tool-fg` | `status`<br>`toolbar` | `color` | `focus-visible`<br>`where(:not([data-part='status'])` | `--xh-fg-muted` | json-viewer 的 status、toolbar 部件 color 覆盖槽。 |
| `--xh-json-viewer-tool-fg-copied` | `copy-trigger` | `color` | `copied`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-fg-success` | json-viewer 的 copy-trigger 部件 color 覆盖槽。 |
| `--xh-json-viewer-tool-icon-size` | `status`<br>`toolbar` | `--xh-icon-size` | `where(:not([data-part='status'])` | `--xh-_action-profile-glyph-size` | json-viewer 的 status、toolbar 部件 --xh-icon-size 覆盖槽。 |
| `--xh-json-viewer-toolbar-gap` | `toolbar` | `gap` | `default` | `--xh-space-0_5` | json-viewer 的 toolbar 部件 gap 覆盖槽。 |
| `--xh-json-viewer-toolbar-mb` | `toolbar` | `margin-block-end` | `default` | `--xh-space-1` | json-viewer 的 toolbar 部件 margin-block-end 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态 · 披露（见[动效规范](../design/motion#角色)）。

`background-color` · `color` · `rotate` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；另有按 `dir` 分支的规则。

- 左右方向键的展开 / 收起语义跟随书写方向：未传 `dir` 时从 DOM 读取，整页 `dir="rtl"` 也能识别。
