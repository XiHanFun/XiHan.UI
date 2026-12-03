来源：https://ui.docs.xihanfun.com/components/diff-view

# DiffView 差异视图

一份改动的逐行呈现：并排或单栏、双侧行号、变更类型的读屏文字，以及远离变更处的折叠。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/diff-view" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/diff-view.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/diff-view" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/diff-view" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/diff-view.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

两个入口归一到同一个模型：这里用新旧两版全文计算，着色在建模时一次算好

```vue
<script setup lang="ts">
import { createHighlighter } from "@xihan-ui/code-highlight";
import { computeTextDiff } from "@xihan-ui/headless";
import { XhDiffViewBody, XhDiffViewHeader, XhDiffViewRoot, XhDiffViewViewport } from "@xihan-ui/vue";
import { computed } from "vue";

const before = `export function clamp(n: number, min: number) {
  return Math.max(n, min)
}`;

const after = `export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}`;

// 着色在建模时一次算好：这里手里有完整文本，跨行的记号才切得准
const model = computed(() =>
  computeTextDiff(before, after, { lang: "typescript", highlighter: createHighlighter() }),
);
</script>

<template>
  <XhDiffViewRoot :model="model">
    <XhDiffViewHeader>src/clamp.ts</XhDiffViewHeader>
    <XhDiffViewViewport>
      <XhDiffViewBody />
    </XhDiffViewViewport>
  </XhDiffViewRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { createHighlighter } from "@xihan-ui/code-highlight";
import { computeTextDiff } from "@xihan-ui/headless";
import { XhDiffViewBody, XhDiffViewHeader, XhDiffViewRoot, XhDiffViewViewport } from "@xihan-ui/react";

const before = `export function clamp(n: number, min: number) {
  return Math.max(n, min)
}`;

const after = `export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}`;

// 着色在建模时一次算好：这里手里有完整文本，跨行的记号才切得准
const model = computeTextDiff(before, after, { lang: "typescript", highlighter: createHighlighter() });

export default function Demo(): ReactNode {
  return (
    <XhDiffViewRoot model={model}>
      <XhDiffViewHeader>src/clamp.ts</XhDiffViewHeader>
      <XhDiffViewViewport>
        <XhDiffViewBody />
      </XhDiffViewViewport>
    </XhDiffViewRoot>
  );
}
```

```html
<xh-diff-view id="diff-view-unified">
  <div data-xh-part="root">
    <div data-xh-part="header">src/clamp.ts</div>
    <div data-xh-part="viewport">
      <div data-xh-part="body"></div>
    </div>
  </div>
</xh-diff-view>

<script type="module">
  // 真实应用里这份模型来自 computeTextDiff 或 parseUnifiedPatch；
  // 这份示例是裸 HTML、没有打包器，所以把模型直接写在这里
  const view = document.getElementById("diff-view-unified");
  view.model = {
    hunks: [
      {
        header: "@@ -1,3 +1,3 @@",
        oldStart: 1,
        oldLines: 3,
        newStart: 1,
        newLines: 3,
        lines: [
          { change: "removed", oldNumber: 1, text: "export function clamp(n: number, min: number) {" },
          { change: "added", newNumber: 1, text: "export function clamp(n: number, min: number, max: number) {" },
          { change: "removed", oldNumber: 2, text: "  return Math.max(n, min)" },
          { change: "added", newNumber: 2, text: "  return Math.min(Math.max(n, min), max)" },
          { change: "context", oldNumber: 3, newNumber: 3, text: "}" },
        ],
      },
    ],
  };
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="diff-view"`：**`root`** · `header` · `summary` · **`viewport`** · **`body`** · `row` · `line-number` · `line-content` · `change-label` · `inline-change` · `token` · `gap` · `gap-cell` · `gap-trigger` · `empty` · `truncation` · `comment-trigger` · `comment-thread`

## 示例

### 并排与折叠

并排两列都发出格子，空的一侧照发；远离变更的连续上下文折为一格，点击即展开

```vue
<script setup lang="ts">
import { computeTextDiff } from "@xihan-ui/headless";
import { XhDiffViewBody, XhDiffViewHeader, XhDiffViewRoot, XhDiffViewSummary, XhDiffViewViewport } from "@xihan-ui/vue";
import { computed, ref } from "vue";

const before = Array.from({ length: 24 }, (_, i) => `const step${i} = pipeline.at(${i})`).join("\n");
const after = before
  .replace("const step1 = pipeline.at(1)", "const step1 = pipeline.head()")
  .replace("const step22 = pipeline.at(22)", "const step22 = pipeline.tail()");

// contextLines 给大一点，让模型里保住整段上下文，折叠交给组件
const model = computed(() => computeTextDiff(before, after, { contextLines: 24 }));
const expanded = ref<string[]>([]);
</script>

<template>
  <XhDiffViewRoot v-model:expanded-value="expanded" :model="model" view="split" :context-lines="3">
    <XhDiffViewHeader>
      <span>src/pipeline.ts</span>
      <XhDiffViewSummary change="added" />
      <XhDiffViewSummary change="removed" />
    </XhDiffViewHeader>
    <XhDiffViewViewport>
      <XhDiffViewBody />
    </XhDiffViewViewport>
  </XhDiffViewRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { computeTextDiff } from "@xihan-ui/headless";
import { XhDiffViewBody, XhDiffViewHeader, XhDiffViewRoot, XhDiffViewSummary, XhDiffViewViewport } from "@xihan-ui/react";
import { useState } from "react";

const before = Array.from({ length: 24 }, (_, i) => `const step${i} = pipeline.at(${i})`).join("\n");
const after = before
  .replace("const step1 = pipeline.at(1)", "const step1 = pipeline.head()")
  .replace("const step22 = pipeline.at(22)", "const step22 = pipeline.tail()");

// contextLines 给大一点，让模型里保住整段上下文，折叠交给组件
const model = computeTextDiff(before, after, { contextLines: 24 });

export default function Demo(): ReactNode {
  const [expanded, setExpanded] = useState<string[]>([]);

  return (
    <XhDiffViewRoot
      expandedValue={expanded}
      onExpandedValueChange={details => setExpanded(details.value)}
      model={model}
      view="split"
      contextLines={3}
    >
      <XhDiffViewHeader>
        <span>src/pipeline.ts</span>
        <XhDiffViewSummary change="added" />
        <XhDiffViewSummary change="removed" />
      </XhDiffViewHeader>
      <XhDiffViewViewport>
        <XhDiffViewBody />
      </XhDiffViewViewport>
    </XhDiffViewRoot>
  );
}
```

```html
<xh-diff-view id="diff-view-split" view="split" context-lines="3">
  <div data-xh-part="root">
    <div data-xh-part="header">
      <span>src/pipeline.ts</span>
      <span data-xh-part="summary" data-change="added"></span>
      <span data-xh-part="summary" data-change="removed"></span>
    </div>
    <div data-xh-part="viewport">
      <div data-xh-part="body"></div>
    </div>
  </div>
</xh-diff-view>

<script type="module">
  // 真实应用里这份模型来自 computeTextDiff；展开集合非受控，元素自己记
  const view = document.getElementById("diff-view-split");
  view.model = {
    "hunks": [
      {
        "header": "@@ -1,24 +1,24 @@",
        "oldStart": 1,
        "oldLines": 24,
        "newStart": 1,
        "newLines": 24,
        "lines": [
          {
            "change": "context",
            "oldNumber": 1,
            "newNumber": 1,
            "text": "const step0 = pipeline.at(0)"
          },
          {
            "change": "removed",
            "oldNumber": 2,
            "text": "const step1 = pipeline.at(1)"
          },
          {
            "change": "added",
            "newNumber": 2,
            "text": "const step1 = pipeline.head()"
          },
          {
            "change": "context",
            "oldNumber": 3,
            "newNumber": 3,
            "text": "const step2 = pipeline.at(2)"
          },
          {
            "change": "context",
            "oldNumber": 4,
            "newNumber": 4,
            "text": "const step3 = pipeline.at(3)"
          },
          {
            "change": "context",
            "oldNumber": 5,
            "newNumber": 5,
            "text": "const step4 = pipeline.at(4)"
          },
          {
            "change": "context",
            "oldNumber": 6,
            "newNumber": 6,
            "text": "const step5 = pipeline.at(5)"
          },
          {
            "change": "context",
            "oldNumber": 7,
            "newNumber": 7,
            "text": "const step6 = pipeline.at(6)"
          },
          {
            "change": "context",
            "oldNumber": 8,
            "newNumber": 8,
            "text": "const step7 = pipeline.at(7)"
          },
          {
            "change": "context",
            "oldNumber": 9,
            "newNumber": 9,
            "text": "const step8 = pipeline.at(8)"
          },
          {
            "change": "context",
            "oldNumber": 10,
            "newNumber": 10,
            "text": "const step9 = pipeline.at(9)"
          },
          {
            "change": "context",
            "oldNumber": 11,
            "newNumber": 11,
            "text": "const step10 = pipeline.at(10)"
          },
          {
            "change": "context",
            "oldNumber": 12,
            "newNumber": 12,
            "text": "const step11 = pipeline.at(11)"
          },
          {
            "change": "context",
            "oldNumber": 13,
            "newNumber": 13,
            "text": "const step12 = pipeline.at(12)"
          },
          {
            "change": "context",
            "oldNumber": 14,
            "newNumber": 14,
            "text": "const step13 = pipeline.at(13)"
          },
          {
            "change": "context",
            "oldNumber": 15,
            "newNumber": 15,
            "text": "const step14 = pipeline.at(14)"
          },
          {
            "change": "context",
            "oldNumber": 16,
            "newNumber": 16,
            "text": "const step15 = pipeline.at(15)"
          },
          {
            "change": "context",
            "oldNumber": 17,
            "newNumber": 17,
            "text": "const step16 = pipeline.at(16)"
          },
          {
            "change": "context",
            "oldNumber": 18,
            "newNumber": 18,
            "text": "const step17 = pipeline.at(17)"
          },
          {
            "change": "context",
            "oldNumber": 19,
            "newNumber": 19,
            "text": "const step18 = pipeline.at(18)"
          },
          {
            "change": "context",
            "oldNumber": 20,
            "newNumber": 20,
            "text": "const step19 = pipeline.at(19)"
          },
          {
            "change": "context",
            "oldNumber": 21,
            "newNumber": 21,
            "text": "const step20 = pipeline.at(20)"
          },
          {
            "change": "context",
            "oldNumber": 22,
            "newNumber": 22,
            "text": "const step21 = pipeline.at(21)"
          },
          {
            "change": "removed",
            "oldNumber": 23,
            "text": "const step22 = pipeline.at(22)"
          },
          {
            "change": "added",
            "newNumber": 23,
            "text": "const step22 = pipeline.tail()"
          },
          {
            "change": "context",
            "oldNumber": 24,
            "newNumber": 24,
            "text": "const step23 = pipeline.at(23)"
          }
        ]
      }
    ]
  };
</script>
```

### 长行换行与词级差异

开启 wrap 使长行原地折行；配对的删改行之间再比较一次词，只有真正改动的片段上底色

```vue
<script setup lang="ts">
import { createHighlighter } from "@xihan-ui/code-highlight";
import { computeTextDiff } from "@xihan-ui/headless";
import { XhDiffViewBody, XhDiffViewHeader, XhDiffViewRoot, XhDiffViewSummary, XhDiffViewViewport } from "@xihan-ui/vue";
import { computed } from "vue";

const before = `const endpoint = "https://api.example.com/v1/workspaces/{id}/documents?include=revisions&limit=50"
const timeout = 3000
export const client = createClient({ endpoint, timeout })`;

const after = `const endpoint = "https://api.example.com/v2/workspaces/{id}/documents?include=revisions,authors&limit=100"
const timeout = 8000
export const client = createClient({ endpoint, timeout })`;

// 词级差异默认就算，wordDiff: false 可以关掉
const model = computed(() =>
  computeTextDiff(before, after, { lang: "typescript", highlighter: createHighlighter() }),
);
</script>

<template>
  <XhDiffViewRoot :model="model" wrap>
    <XhDiffViewHeader>
      <span>src/client.ts</span>
      <XhDiffViewSummary change="added" />
      <XhDiffViewSummary change="removed" />
    </XhDiffViewHeader>
    <XhDiffViewViewport>
      <XhDiffViewBody />
    </XhDiffViewViewport>
  </XhDiffViewRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { createHighlighter } from "@xihan-ui/code-highlight";
import { computeTextDiff } from "@xihan-ui/headless";
import { XhDiffViewBody, XhDiffViewHeader, XhDiffViewRoot, XhDiffViewSummary, XhDiffViewViewport } from "@xihan-ui/react";

const before = `const endpoint = "https://api.example.com/v1/workspaces/{id}/documents?include=revisions&limit=50"
const timeout = 3000
export const client = createClient({ endpoint, timeout })`;

const after = `const endpoint = "https://api.example.com/v2/workspaces/{id}/documents?include=revisions,authors&limit=100"
const timeout = 8000
export const client = createClient({ endpoint, timeout })`;

// 词级差异默认就算，wordDiff: false 可以关掉
const model = computeTextDiff(before, after, { lang: "typescript", highlighter: createHighlighter() });

export default function Demo(): ReactNode {
  return (
    <XhDiffViewRoot model={model} wrap>
      <XhDiffViewHeader>
        <span>src/client.ts</span>
        <XhDiffViewSummary change="added" />
        <XhDiffViewSummary change="removed" />
      </XhDiffViewHeader>
      <XhDiffViewViewport>
        <XhDiffViewBody />
      </XhDiffViewViewport>
    </XhDiffViewRoot>
  );
}
```

```html
<xh-diff-view id="diff-view-wrap" wrap>
  <div data-xh-part="root">
    <div data-xh-part="header">
      <span>src/client.ts</span>
      <span data-xh-part="summary" data-change="added"></span>
      <span data-xh-part="summary" data-change="removed"></span>
    </div>
    <div data-xh-part="viewport">
      <div data-xh-part="body"></div>
    </div>
  </div>
</xh-diff-view>

<script type="module">
  // 真实应用里这份模型来自 computeTextDiff，词级片段也由它算好；
  // 这份示例是裸 HTML、没有打包器，所以把模型直接写在这里
  const view = document.getElementById("diff-view-wrap");
  view.model = {
    hunks: [
      {
        header: "@@ -1,3 +1,3 @@",
        oldStart: 1,
        oldLines: 3,
        newStart: 1,
        newLines: 3,
        lines: [
          {
            change: "removed",
            oldNumber: 1,
            text: 'const endpoint = "https://api.example.com/v1/workspaces/{id}/documents?include=revisions&limit=50"',
            segments: [
              { text: 'const endpoint = "https://api.example.com/', changed: false },
              { text: "v1", changed: true },
              { text: "/workspaces/{id}/documents?include=revisions&limit=", changed: false },
              { text: "50", changed: true },
              { text: '"', changed: false },
            ],
          },
          {
            change: "added",
            newNumber: 1,
            text: 'const endpoint = "https://api.example.com/v2/workspaces/{id}/documents?include=revisions,authors&limit=100"',
            segments: [
              { text: 'const endpoint = "https://api.example.com/', changed: false },
              { text: "v2", changed: true },
              { text: "/workspaces/{id}/documents?include=revisions", changed: false },
              { text: ",authors", changed: true },
              { text: "&limit=", changed: false },
              { text: "100", changed: true },
              { text: '"', changed: false },
            ],
          },
          {
            change: "removed",
            oldNumber: 2,
            text: "const timeout = 3000",
            segments: [
              { text: "const timeout = ", changed: false },
              { text: "3000", changed: true },
            ],
          },
          {
            change: "added",
            newNumber: 2,
            text: "const timeout = 8000",
            segments: [
              { text: "const timeout = ", changed: false },
              { text: "8000", changed: true },
            ],
          },
          {
            change: "context",
            oldNumber: 3,
            newNumber: 3,
            text: "export const client = createClient({ endpoint, timeout })",
          },
        ],
      },
    ],
  };
</script>
```

### 超长差异的截断提示

超过 maxLines 的部分被截去，提示条向读者说明截去了多少行

```vue
<script setup lang="ts">
import { computeTextDiff } from "@xihan-ui/headless";
import {
  XhDiffViewBody,
  XhDiffViewHeader,
  XhDiffViewRoot,
  XhDiffViewTruncation,
  XhDiffViewViewport,
} from "@xihan-ui/vue";
import { computed } from "vue";

const before = Array.from({ length: 30 }, (_, i) => `const item${i} = ${i}`).join("\n");
const after = before.replace("const item2 = 2", "const item2 = 200");

// 上限压到 6 行，两侧各砍掉 24 行
const model = computed(() => computeTextDiff(before, after, { maxLines: 6 }));
</script>

<template>
  <XhDiffViewRoot :model="model" :context-lines="2">
    <XhDiffViewHeader>src/items.ts</XhDiffViewHeader>
    <XhDiffViewViewport>
      <XhDiffViewBody />
    </XhDiffViewViewport>
    <!-- 断掉的差异看着仍像一份完整差异，没有这一条读的人会以为自己看完了 -->
    <XhDiffViewTruncation />
  </XhDiffViewRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { computeTextDiff } from "@xihan-ui/headless";
import {
  XhDiffViewBody,
  XhDiffViewHeader,
  XhDiffViewRoot,
  XhDiffViewTruncation,
  XhDiffViewViewport,
} from "@xihan-ui/react";

const before = Array.from({ length: 30 }, (_, i) => `const item${i} = ${i}`).join("\n");
const after = before.replace("const item2 = 2", "const item2 = 200");

// 上限压到 6 行，两侧各砍掉 24 行
const model = computeTextDiff(before, after, { maxLines: 6 });

export default function Demo(): ReactNode {
  return (
    <XhDiffViewRoot model={model} contextLines={2}>
      <XhDiffViewHeader>src/items.ts</XhDiffViewHeader>
      <XhDiffViewViewport>
        <XhDiffViewBody />
      </XhDiffViewViewport>
      {/* 断掉的差异看着仍像一份完整差异，没有这一条读的人会以为自己看完了 */}
      <XhDiffViewTruncation />
    </XhDiffViewRoot>
  );
}
```

```html
<xh-diff-view id="diff-view-truncated" context-lines="2">
  <div data-xh-part="root">
    <div data-xh-part="header">src/items.ts</div>
    <div data-xh-part="viewport">
      <div data-xh-part="body"></div>
    </div>
    <!-- 断掉的差异看着仍像一份完整差异，没有这一条读的人会以为自己看完了 -->
    <div data-xh-part="truncation"></div>
  </div>
</xh-diff-view>

<script type="module">
  // 真实应用里这份模型来自 computeTextDiff（它会自己算出被砍掉多少行）；
  // 这份示例是裸 HTML、没有打包器，所以把模型直接写在这里
  const view = document.getElementById("diff-view-truncated");
  view.model = {
    truncated: true,
    truncatedLines: 48,
    hunks: [
      {
        header: "@@ -1,6 +1,6 @@",
        oldStart: 1,
        oldLines: 6,
        newStart: 1,
        newLines: 6,
        lines: [
          { change: "context", oldNumber: 1, newNumber: 1, text: "const item0 = 0" },
          { change: "context", oldNumber: 2, newNumber: 2, text: "const item1 = 1" },
          { change: "removed", oldNumber: 3, text: "const item2 = 2" },
          { change: "added", newNumber: 3, text: "const item2 = 200" },
          { change: "context", oldNumber: 4, newNumber: 4, text: "const item3 = 3" },
          { change: "context", oldNumber: 5, newNumber: 5, text: "const item4 = 4" },
        ],
      },
    ],
  };
</script>
```

### 尺寸

size 改变字号、行高与行号槽的宽度，三档并列对照

```vue
<script setup lang="ts">
import { computeTextDiff } from "@xihan-ui/headless";
import { XhDiffViewBody, XhDiffViewHeader, XhDiffViewRoot, XhDiffViewViewport } from "@xihan-ui/vue";
import { computed } from "vue";

const before = `export function clamp(n: number, min: number) {
  return Math.max(n, min)
}`;

const after = `export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}`;

const model = computed(() => computeTextDiff(before, after));
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 12px">
    <XhDiffViewRoot v-for="size in ['sm', 'md', 'lg']" :key="size" :model="model" :size="size">
      <XhDiffViewHeader>src/clamp.ts · {{ size }}</XhDiffViewHeader>
      <XhDiffViewViewport>
        <XhDiffViewBody />
      </XhDiffViewViewport>
    </XhDiffViewRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { computeTextDiff } from "@xihan-ui/headless";
import { XhDiffViewBody, XhDiffViewHeader, XhDiffViewRoot, XhDiffViewViewport } from "@xihan-ui/react";

const before = `export function clamp(n: number, min: number) {
  return Math.max(n, min)
}`;

const after = `export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}`;

const model = computeTextDiff(before, after);

const sizes = ["sm", "md", "lg"] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {sizes.map(size => (
        <XhDiffViewRoot key={size} model={model} size={size}>
          <XhDiffViewHeader>{`src/clamp.ts · ${size}`}</XhDiffViewHeader>
          <XhDiffViewViewport>
            <XhDiffViewBody />
          </XhDiffViewViewport>
        </XhDiffViewRoot>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 12px">
  <xh-diff-view class="diff-view-size" size="sm">
    <div data-xh-part="root">
      <div data-xh-part="header">src/clamp.ts · sm</div>
      <div data-xh-part="viewport">
        <div data-xh-part="body"></div>
      </div>
    </div>
  </xh-diff-view>

  <xh-diff-view class="diff-view-size">
    <div data-xh-part="root">
      <div data-xh-part="header">src/clamp.ts · md</div>
      <div data-xh-part="viewport">
        <div data-xh-part="body"></div>
      </div>
    </div>
  </xh-diff-view>

  <xh-diff-view class="diff-view-size" size="lg">
    <div data-xh-part="root">
      <div data-xh-part="header">src/clamp.ts · lg</div>
      <div data-xh-part="viewport">
        <div data-xh-part="body"></div>
      </div>
    </div>
  </xh-diff-view>
</div>

<script type="module">
  // 真实应用里这份模型来自 computeTextDiff 或 parseUnifiedPatch；
  // 这份示例是裸 HTML、没有打包器，所以把模型直接写在这里
  const model = {
    hunks: [
      {
        header: "@@ -1,3 +1,3 @@",
        oldStart: 1,
        oldLines: 3,
        newStart: 1,
        newLines: 3,
        lines: [
          { change: "removed", oldNumber: 1, text: "export function clamp(n: number, min: number) {" },
          { change: "added", newNumber: 1, text: "export function clamp(n: number, min: number, max: number) {" },
          { change: "removed", oldNumber: 2, text: "  return Math.max(n, min)" },
          { change: "added", newNumber: 2, text: "  return Math.min(Math.max(n, min), max)" },
          { change: "context", oldNumber: 3, newNumber: 3, text: "}" },
        ],
      },
    ],
  };
  for (const view of document.querySelectorAll(".diff-view-size")) view.model = model;
</script>
```

### 行评论

commentable 在每行正文前给一颗评论钮，点它报出 comment-request；挂在 commentLines 里的行在代码下方铺出评论容器，内容由 comment 插槽写

```vue
<script setup lang="ts">
import type { DiffViewCommentRequestDetails, DiffViewLineRef } from "@xihan-ui/headless";
import { computeTextDiff } from "@xihan-ui/headless";
import {
  XhButton,
  XhDiffViewBody,
  XhDiffViewHeader,
  XhDiffViewRoot,
  XhDiffViewSummary,
  XhDiffViewViewport,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

const before = `export function createClient(base: string) {
  return fetchJson(base, { timeout: 5000 })
}`;
const after = `export function createClient(base: string, token?: string) {
  const headers = token ? { authorization: token } : {}
  return fetchJson(base, { timeout: 30000, headers })
}`;
const model = computeTextDiff(before, after);

const keyOf = (ref: DiffViewLineRef): string => `${ref.side}:${ref.line}`;

// 已有的评论，一行一条
const comments = ref(new Map([["new:3", "超时从 5 秒放到 30 秒，网关那边的超时也要一起改。"]]));
// 正在写的那一条
const draft = ref<DiffViewLineRef | null>(null);
const draftText = ref("");

const commentLines = computed<DiffViewLineRef[]>(() => {
  const lines = [...comments.value.keys()].map((key) => {
    const [side, line] = key.split(":");
    return { side: side as DiffViewLineRef["side"], line: Number(line) };
  });
  if (draft.value && !comments.value.has(keyOf(draft.value)))
    lines.push(draft.value);
  return lines;
});

function request(details: DiffViewCommentRequestDetails): void {
  draft.value = { side: details.side, line: details.line };
  draftText.value = comments.value.get(keyOf(details)) ?? "";
}

function save(): void {
  if (draft.value && draftText.value.trim() !== "")
    comments.value = new Map(comments.value).set(keyOf(draft.value), draftText.value.trim());
  draft.value = null;
}
</script>

<template>
  <XhDiffViewRoot :model="model" commentable :comment-lines="commentLines" @comment-request="request">
    <XhDiffViewHeader>
      <span>src/client.ts</span>
      <XhDiffViewSummary change="added" />
      <XhDiffViewSummary change="removed" />
    </XhDiffViewHeader>
    <XhDiffViewViewport>
      <XhDiffViewBody>
        <template #comment="{ side, line }">
          <div v-if="draft && keyOf(draft) === keyOf({ side, line })" style="display: grid; gap: 8px">
            <XhTextFieldRoot v-model:value="draftText">
              <XhTextFieldLabel>{{ side === "old" ? "旧" : "新" }}第 {{ line }} 行的评论</XhTextFieldLabel>
              <XhTextFieldControl>
                <XhTextFieldInput />
              </XhTextFieldControl>
            </XhTextFieldRoot>
            <div style="display: flex; gap: 8px">
              <XhButton size="sm" @click="save">保存</XhButton>
              <XhButton size="sm" variant="ghost" @click="draft = null">取消</XhButton>
            </div>
          </div>
          <template v-else>
            {{ comments.get(keyOf({ side, line })) }}
          </template>
        </template>
      </XhDiffViewBody>
    </XhDiffViewViewport>
  </XhDiffViewRoot>
</template>
```

```tsx
import type { DiffViewCommentRequestDetails, DiffViewLineRef } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { computeTextDiff } from "@xihan-ui/headless";
import {
  XhButton,
  XhDiffViewBody,
  XhDiffViewHeader,
  XhDiffViewRoot,
  XhDiffViewSummary,
  XhDiffViewViewport,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useMemo, useState } from "react";

const before = `export function createClient(base: string) {
  return fetchJson(base, { timeout: 5000 })
}`;
const after = `export function createClient(base: string, token?: string) {
  const headers = token ? { authorization: token } : {}
  return fetchJson(base, { timeout: 30000, headers })
}`;
const model = computeTextDiff(before, after);

function keyOf(ref: DiffViewLineRef): string {
  return `${ref.side}:${ref.line}`;
}

export default function Demo(): ReactNode {
  // 已有的评论，一行一条
  const [comments, setComments] = useState(() => new Map([["new:3", "超时从 5 秒放到 30 秒，网关那边的超时也要一起改。"]]));
  // 正在写的那一条
  const [draft, setDraft] = useState<DiffViewLineRef | null>(null);
  const [draftText, setDraftText] = useState("");

  const commentLines = useMemo(() => {
    const lines: DiffViewLineRef[] = [...comments.keys()].map((key) => {
      const [side, line] = key.split(":");
      return { side: side as DiffViewLineRef["side"], line: Number(line) };
    });
    if (draft && !comments.has(keyOf(draft)))
      lines.push(draft);
    return lines;
  }, [comments, draft]);

  function request(details: DiffViewCommentRequestDetails): void {
    setDraft({ side: details.side, line: details.line });
    setDraftText(comments.get(keyOf(details)) ?? "");
  }

  function save(): void {
    if (draft && draftText.trim() !== "")
      setComments(new Map(comments).set(keyOf(draft), draftText.trim()));
    setDraft(null);
  }

  return (
    <XhDiffViewRoot model={model} commentable commentLines={commentLines} onCommentRequest={request}>
      <XhDiffViewHeader>
        <span>src/client.ts</span>
        <XhDiffViewSummary change="added" />
        <XhDiffViewSummary change="removed" />
      </XhDiffViewHeader>
      <XhDiffViewViewport>
        <XhDiffViewBody
          renderComment={({ side, line }) => (draft && keyOf(draft) === keyOf({ side, line })
            ? (
                <div style={{ display: "grid", gap: "8px" }}>
                  <XhTextFieldRoot value={draftText} onValueChange={details => setDraftText(details.value)}>
                    <XhTextFieldLabel>{`${side === "old" ? "旧" : "新"}第 ${line} 行的评论`}</XhTextFieldLabel>
                    <XhTextFieldControl>
                      <XhTextFieldInput />
                    </XhTextFieldControl>
                  </XhTextFieldRoot>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <XhButton size="sm" onClick={save}>保存</XhButton>
                    <XhButton size="sm" variant="ghost" onClick={() => setDraft(null)}>取消</XhButton>
                  </div>
                </div>
              )
            : comments.get(keyOf({ side, line })))}
        />
      </XhDiffViewViewport>
    </XhDiffViewRoot>
  );
}
```

```html
<xh-diff-view id="diff-view-comments" commentable>
  <div data-xh-part="root">
    <div data-xh-part="header">
      <span>src/client.ts</span>
      <span data-xh-part="summary" data-change="added"></span>
      <span data-xh-part="summary" data-change="removed"></span>
    </div>
    <div data-xh-part="viewport">
      <div data-xh-part="body"></div>
    </div>
  </div>
</xh-diff-view>

<script type="module">
  // 真实应用里这份模型来自 computeTextDiff
  const view = document.getElementById("diff-view-comments");
  view.model = {
    hunks: [{
      header: "@@ -1,3 +1,4 @@",
      oldStart: 1,
      oldLines: 3,
      newStart: 1,
      newLines: 4,
      lines: [
        { change: "removed", oldNumber: 1, text: "export function createClient(base: string) {" },
        { change: "removed", oldNumber: 2, text: "  return fetchJson(base, { timeout: 5000 })" },
        {
          change: "added",
          newNumber: 1,
          text: "export function createClient(base: string, token?: string) {",
          segments: [
            { text: "export function createClient(base: string", changed: false },
            { text: ", token?: string", changed: true },
            { text: ") {", changed: false },
          ],
        },
        { change: "added", newNumber: 2, text: "  const headers = token ? { authorization: token } : {}" },
        { change: "added", newNumber: 3, text: "  return fetchJson(base, { timeout: 30000, headers })" },
        { change: "context", oldNumber: 3, newNumber: 4, text: "}" },
      ],
    }],
  };

  const keyOf = ref => `${ref.side}:${ref.line}`;
  // 已有的评论，一行一条；draft 是正在写的那一条
  const comments = new Map([["new:3", "超时从 5 秒放到 30 秒，网关那边的超时也要一起改。"]]);
  let draft = null;

  function sync() {
    const lines = [...comments.keys()].map((key) => {
      const [side, line] = key.split(":");
      return { side, line: Number(line) };
    });
    if (draft && !comments.has(keyOf(draft)))
      lines.push(draft);
    view.commentLines = lines;
  }

  // 评论容器由元素铺，内容由这里放：写着的那一行放输入框，其余放评论正文
  function fill(element, ref) {
    if (!draft || keyOf(draft) !== keyOf(ref)) {
      element.textContent = comments.get(keyOf(ref)) ?? "";
      return;
    }
    element.innerHTML = `
      <div style="display: grid; gap: 8px">
        <xh-text-field>
          <div data-xh-part="root">
            <label data-xh-part="label">${ref.side === "old" ? "旧" : "新"}第 ${ref.line} 行的评论</label>
            <div data-xh-part="control"><input data-xh-part="input" /></div>
          </div>
        </xh-text-field>
        <div style="display: flex; gap: 8px">
          <xh-button size="sm"><button data-xh-part="root" data-action="save">保存</button></xh-button>
          <xh-button size="sm" variant="ghost"><button data-xh-part="root" data-action="cancel">取消</button></xh-button>
        </div>
      </div>`;
    const input = element.querySelector("input");
    input.value = comments.get(keyOf(ref)) ?? "";
    element.querySelector('[data-action="save"]').addEventListener("click", () => {
      if (input.value.trim() !== "")
        comments.set(keyOf(ref), input.value.trim());
      draft = null;
      refill();
    });
    element.querySelector('[data-action="cancel"]').addEventListener("click", () => {
      draft = null;
      refill();
    });
  }

  // 已经铺着的容器不会再派发 comment-mount：开合编辑时把它们的内容重填一遍
  function refill() {
    sync();
    for (const element of view.querySelectorAll('[data-part="comment-thread"]')) {
      const [side, line] = element.dataset.value.split(":");
      fill(element, { side, line: Number(line) });
    }
  }

  view.addEventListener("comment-mount", event => fill(event.detail.element, event.detail));
  view.addEventListener("comment-request", (event) => {
    draft = { side: event.detail.side, line: event.detail.line };
    refill();
  });
  sync();
</script>
```

### 多文件

parseUnifiedPatch 把一份多文件补丁拆成每个文件一份模型；逐份放进折叠面板，标题栏写路径与增删数，差异视图不再写头部，表格直接以路径为名

```vue
<script setup lang="ts">
import { diffStats, parseUnifiedPatch } from "@xihan-ui/headless";
import {
  XhAccordionContent,
  XhAccordionHeader,
  XhAccordionIndicator,
  XhAccordionItem,
  XhAccordionRoot,
  XhAccordionTrigger,
  XhDiffViewBody,
  XhDiffViewRoot,
  XhDiffViewViewport,
} from "@xihan-ui/vue";

const patch = `diff --git a/src/client.ts b/src/client.ts
--- a/src/client.ts
+++ b/src/client.ts
@@ -1,3 +1,4 @@
 export function createClient(base: string) {
-  return fetchJson(base, { timeout: 5000 })
+  const headers = { accept: "application/json" }
+  return fetchJson(base, { timeout: 30000, headers })
 }
diff --git a/src/retry.ts b/src/retry.ts
--- a/src/retry.ts
+++ b/src/retry.ts
@@ -1,4 +1,4 @@
-export const MAX_RETRIES = 3
+export const MAX_RETRIES = 5
 export function shouldRetry(status: number) {
   return status >= 500
 }
`;

// git 的补丁路径带 a/ b/ 前缀，展示与作表格名字时去掉
const files = parseUnifiedPatch(patch).map((model) => {
  const path = (model.newPath ?? model.oldPath ?? "").replace(/^[ab]\//, "");
  return { path, model: { ...model, oldPath: path, newPath: path }, stats: diffStats(model) };
});
const added = files.reduce((sum, file) => sum + file.stats.added, 0);
const removed = files.reduce((sum, file) => sum + file.stats.removed, 0);
</script>

<template>
  <div style="display: grid; gap: 8px; inline-size: 100%">
    <span>{{ files.length }} 个文件，+{{ added }} −{{ removed }}</span>
    <XhAccordionRoot multiple :default-value="files.map(file => file.path)">
      <XhAccordionItem v-for="file in files" :key="file.path" :value="file.path">
        <XhAccordionHeader>
          <XhAccordionTrigger>
            <span>{{ file.path }}</span>
            <span style="display: flex; align-items: center; gap: 8px">
              <span>+{{ file.stats.added }} −{{ file.stats.removed }}</span>
              <XhAccordionIndicator />
            </span>
          </XhAccordionTrigger>
        </XhAccordionHeader>
        <XhAccordionContent>
          <XhDiffViewRoot :model="file.model">
            <XhDiffViewViewport>
              <XhDiffViewBody />
            </XhDiffViewViewport>
          </XhDiffViewRoot>
        </XhAccordionContent>
      </XhAccordionItem>
    </XhAccordionRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { diffStats, parseUnifiedPatch } from "@xihan-ui/headless";
import {
  XhAccordionContent,
  XhAccordionHeader,
  XhAccordionIndicator,
  XhAccordionItem,
  XhAccordionRoot,
  XhAccordionTrigger,
  XhDiffViewBody,
  XhDiffViewRoot,
  XhDiffViewViewport,
} from "@xihan-ui/react";

const patch = `diff --git a/src/client.ts b/src/client.ts
--- a/src/client.ts
+++ b/src/client.ts
@@ -1,3 +1,4 @@
 export function createClient(base: string) {
-  return fetchJson(base, { timeout: 5000 })
+  const headers = { accept: "application/json" }
+  return fetchJson(base, { timeout: 30000, headers })
 }
diff --git a/src/retry.ts b/src/retry.ts
--- a/src/retry.ts
+++ b/src/retry.ts
@@ -1,4 +1,4 @@
-export const MAX_RETRIES = 3
+export const MAX_RETRIES = 5
 export function shouldRetry(status: number) {
   return status >= 500
 }
`;

// git 的补丁路径带 a/ b/ 前缀，展示与作表格名字时去掉
const files = parseUnifiedPatch(patch).map((model) => {
  const path = (model.newPath ?? model.oldPath ?? "").replace(/^[ab]\//, "");
  return { path, model: { ...model, oldPath: path, newPath: path }, stats: diffStats(model) };
});
const added = files.reduce((sum, file) => sum + file.stats.added, 0);
const removed = files.reduce((sum, file) => sum + file.stats.removed, 0);

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "8px", inlineSize: "100%" }}>
      <span>{`${files.length} 个文件，+${added} −${removed}`}</span>
      <XhAccordionRoot multiple defaultValue={files.map(file => file.path)}>
        {files.map(file => (
          <XhAccordionItem key={file.path} value={file.path}>
            <XhAccordionHeader>
              <XhAccordionTrigger>
                <span>{file.path}</span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>{`+${file.stats.added} −${file.stats.removed}`}</span>
                  <XhAccordionIndicator />
                </span>
              </XhAccordionTrigger>
            </XhAccordionHeader>
            <XhAccordionContent>
              <XhDiffViewRoot model={file.model}>
                <XhDiffViewViewport>
                  <XhDiffViewBody />
                </XhDiffViewViewport>
              </XhDiffViewRoot>
            </XhAccordionContent>
          </XhAccordionItem>
        ))}
      </XhAccordionRoot>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 8px; inline-size: 100%">
  <span>2 个文件，+3 −2</span>
  <xh-accordion id="diff-view-multi-file" multiple>
    <div data-xh-part="root">
      <div data-xh-part="item" value="src/client.ts">
        <h3 data-xh-part="header">
          <button data-xh-part="trigger">
            <span>src/client.ts</span>
            <span style="display: flex; align-items: center; gap: 8px">
              <span>+2 −1</span>
              <span data-xh-part="indicator"></span>
            </span>
          </button>
        </h3>
        <div data-xh-part="content">
          <xh-diff-view data-file="src/client.ts">
            <div data-xh-part="root">
              <div data-xh-part="viewport"><div data-xh-part="body"></div></div>
            </div>
          </xh-diff-view>
        </div>
      </div>
      <div data-xh-part="item" value="src/retry.ts">
        <h3 data-xh-part="header">
          <button data-xh-part="trigger">
            <span>src/retry.ts</span>
            <span style="display: flex; align-items: center; gap: 8px">
              <span>+1 −1</span>
              <span data-xh-part="indicator"></span>
            </span>
          </button>
        </h3>
        <div data-xh-part="content">
          <xh-diff-view data-file="src/retry.ts">
            <div data-xh-part="root">
              <div data-xh-part="viewport"><div data-xh-part="body"></div></div>
            </div>
          </xh-diff-view>
        </div>
      </div>
    </div>
  </xh-accordion>
</div>

<script type="module">
  // 真实应用里这两份模型来自 parseUnifiedPatch(补丁)，路径已去掉 a/ b/ 前缀
  const models = {
    "src/client.ts": {
      oldPath: "src/client.ts",
      newPath: "src/client.ts",
      hunks: [{
        header: "@@ -1,3 +1,4 @@",
        oldStart: 1,
        oldLines: 3,
        newStart: 1,
        newLines: 4,
        lines: [
          { change: "context", oldNumber: 1, newNumber: 1, text: "export function createClient(base: string) {" },
          { change: "removed", oldNumber: 2, text: "  return fetchJson(base, { timeout: 5000 })" },
          { change: "added", newNumber: 2, text: "  const headers = { accept: \"application/json\" }" },
          { change: "added", newNumber: 3, text: "  return fetchJson(base, { timeout: 30000, headers })" },
          { change: "context", oldNumber: 3, newNumber: 4, text: "}" },
        ],
      }],
    },
    "src/retry.ts": {
      oldPath: "src/retry.ts",
      newPath: "src/retry.ts",
      hunks: [{
        header: "@@ -1,4 +1,4 @@",
        oldStart: 1,
        oldLines: 4,
        newStart: 1,
        newLines: 4,
        lines: [
          {
            change: "removed",
            oldNumber: 1,
            text: "export const MAX_RETRIES = 3",
            segments: [{ text: "export const MAX_RETRIES = ", changed: false }, { text: "3", changed: true }],
          },
          {
            change: "added",
            newNumber: 1,
            text: "export const MAX_RETRIES = 5",
            segments: [{ text: "export const MAX_RETRIES = ", changed: false }, { text: "5", changed: true }],
          },
          { change: "context", oldNumber: 2, newNumber: 2, text: "export function shouldRetry(status: number) {" },
          { change: "context", oldNumber: 3, newNumber: 3, text: "  return status >= 500" },
          { change: "context", oldNumber: 4, newNumber: 4, text: "}" },
        ],
      }],
    },
  };
  for (const view of document.querySelectorAll("#diff-view-multi-file xh-diff-view"))
    view.model = models[view.dataset.file];

  // 展开集合是数组，只走 property：一开始全部展开，每次变更写回
  const accordion = document.getElementById("diff-view-multi-file");
  accordion.value = Object.keys(models);
  accordion.addEventListener("value-change", (event) => {
    accordion.value = event.detail.value;
  });
</script>
```

## 设计指引

### 何时使用

- 展示 AI 提议的代码改动，或两版文本的对比。
- 已有统一格式的补丁，或有新旧两版全文。

### 何时不用

- 只展示一段代码时，使用[代码视图](./code-view)。
- 展示 AI 提议的数据编辑并逐条取舍时，使用带多选的[表格](./table)。

### 相近组件

- [代码视图](./code-view)：只呈现一份代码，带行号、指定行高亮、超长折叠、按语法块折叠与可选的语法着色，没有增删标记；只展示一段代码、或要指出其中几行时选它。

### 特性

- 两个入口归一到同一个模型：`computeTextDiff(before, after)` 用两版全文计算，`parseUnifiedPatch(patch)` 解析补丁；组件只接受模型。
- 自定义渲染器可调用 `diffViewSides(view)` 取得列序：单栏为旧侧，分栏按旧侧、新侧排列。
- 着色在建模时一次计算，不在连接层执行：`computeTextDiff` 持有完整文本，整体切分一次再按行取用，跨行的块注释与多行字符串才不会着错色。`parseUnifiedPatch` 拿不到完整文件，因此一律不着色。
- 词级差异：配对的一条删除行与一条新增行之间再比较一次词，只有实际变动的片段加底色；整行改写与超长行不比较。两个入口都产出，`wordDiff: false` 关闭。
- `contextLines` 把 hunk 内远离变更的连续上下文折成一格，点击展开。展开集合可受控，便于“全部展开”等操作统一持有。
- `wrap` 让长行原地折行，容器不再横向滚动；窄栏与并排视图下尤其有用。
- 头部自带增删统计位 `summary`，增删各一个，数字取自模型，着色跟随变更类型。
- `maxLines` 是必需的上限：AI 可能输出超大文件，新旧两侧各自超出时从尾部截断。截断行数由模型带出，`truncation` 提示条向读者说明。
- 行号与列号一律从模型计算，不从 DOM 反推。
- 行评论：`commentable` 在每行正文前给一颗评论钮，点它报出 `comment-request`（这一行的侧、行号、变更类型与文本）；挂在 `commentLines` 里的行在代码下方铺出 `comment-thread` 容器，内容由作者写（Vue 用 `comment` 插槽，React 用 `XhDiffViewBody` 的 `renderComment`，Web Components 监听 `comment-mount` 往容器里放）。评论落在哪一行按侧与行号记：单栏里删除行落旧侧、其余落新侧，并排按所在的那一侧。评论与代码同住一个格，表格的行序与列号不受影响。组件只管位置与入口，评论的存储、输入与多条回复都归宿主。

### 组合

- 单栏与并排的切换使用[切换按钮组](./toggle-group)；增删统计已有成品位（只需要数字时可用 `diffStats(model)`）。
- 多文件：`parseUnifiedPatch` 把一份多文件补丁拆成每个文件一份模型，逐份渲染一个差异视图。文件多时外面套[折叠面板](./accordion)（`multiple`），标题栏写路径与 `diffStats` 算出的增删数；这时差异视图不必再写头部，表格直接以路径为名。git 补丁的路径带 `a/`、`b/` 前缀，展示前自行去掉。组件不内建文件列表：列表的排序、筛选、已读标记与跳转都随产品而变。
- 放入[工具调用](./tool-call)的详情区，展示本次调用的改动。
- 需要对 AI 提议的编辑逐条取舍并应用时，使用[表格](./table)的选择机制承载行级取舍，单元格内放[复选框](./checkbox)，页脚的计数与“应用”使用[按钮](./button)。差异视图本身只读，不接这套交互。

### 最佳实践

- 并排视图给足宽度：两列各自还要横向滚动；窄栏下单栏更易读，或开启 `wrap` 让长行折行。
- 折叠阈值取三到五行：过少时需要频繁展开，过多时折叠失去意义。

### 反模式

- 截断后不渲染 `truncation`：截断的差异看起来仍像完整差异，评审者会误以为已经看完。
- 对补丁计算出的差异着色：文本不完整，跨行的记号必然切错。
- 用颜色作为变更类型的唯一线索：色觉障碍与高对比度模式下会失效。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-diff-view>` |
| Vue / React 组件 | `XhDiffViewBody` `XhDiffViewEmpty` `XhDiffViewHeader` `XhDiffViewRoot` `XhDiffViewSummary` `XhDiffViewTruncation` `XhDiffViewViewport` |
| Vue 组合式函数 | `useDiffView` |
| 状态机 | `diffViewMachine` |
| 皮肤 | `@xihan-ui/styles/diff-view.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `model` | `DiffModel` |  | 差异模型，唯一入口。补丁与新旧两版文本都先归一到它。 |
| `view` | `DiffViewMode` |  |  |
| `contextLines` | `number` |  | 变更两侧各显示的上下文行数，其余折叠；未提供或非有限值时不折叠。 |
| `expandedValue` | `readonly string[]` |  | 展开的折叠格 id 集合，提供即受控。 |
| `defaultExpandedValue` | `readonly string[]` |  |  |
| `wrap` | `boolean` |  | 长行原地折行，不再横向滚动；默认关闭。 |
| `labelled` | `boolean` |  | 作者渲染了 header 部件时置真，由适配器统计。为真且模型带路径时表格的可访问名指向头部； 否则直接用路径（没有路径时用 translations.diff）作名字——指向未渲染的 id 会让读屏读空。 |
| `commentable` | `boolean` |  | 每行正文前给一颗评论钮，点它报出 comment-request，默认关闭。 一组钮只占一个 Tab 位，上下方向键在组内走；指针设备上悬停到这一行或键盘聚焦时才露出来。 |
| `commentLines` | `readonly DiffViewLineRef[]` |  | 挂着评论的行：这些行的正文格里、代码下方铺出 comment-thread 部件，内容由作者写。 |
| `size` | `Size` |  |  |
| `translations` | `Partial<DiffViewTranslations>` |  |  |
| `onExpandedValueChange` | `(details: DiffViewExpandedValueChangeDetails) => void` |  |  |
| `onCommentRequest` | `(details: DiffViewCommentRequestDetails) => void` |  | 在某一行上点了评论钮：宿主据此打开输入框，把这一行加进 commentLines。 |

### DiffViewLineRef

`commentLines` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `side` | `DiffSide` | 是 |  |
| `line` | `number` | 是 |  |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `expanded-value-change` | `DiffViewExpandedValueChangeDetails` | 展开集合变化；detail 为 `{ value: string[] }` |
| `comment-request` | `DiffViewCommentRequestDetails` | 在某一行上点了评论钮；detail 为 `{ side, line, change, text }` |
| `comment-mount` | `DiffViewCommentMount` | 新铺出一个评论容器；detail 为 `{ side, line, change, text, element }` |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhDiffViewBody` | `default` | — |  |
| `XhDiffViewBody` | `comment` | `DiffViewCommentRequestDetails` |  |
| `XhDiffViewRoot` | `default` | `DiffViewRootSlotProps` |  |
| `XhDiffViewSummary` | `default` | `{ count: number }` |  |
| `XhDiffViewTruncation` | `default` | `{ count: number }` |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhDiffViewBody` | `renderComment` | `(details: DiffViewCommentRequestDetails) => ReactNode` |  | 挂着评论的那一行在代码下方铺出评论容器，内容由它给；入参是这一行的侧、行号、变更类型与文本。 |
| `XhDiffViewRoot` | `children` | `SlotChildren<DiffViewRootSlotProps>` |  |  |
| `XhDiffViewSummary` | `change` | `Extract<DiffChange, 'added' \| 'removed'>` | 是 |  |
| `XhDiffViewSummary` | `children` | `SlotChildren<{ count: number }>` |  |  |
| `XhDiffViewTruncation` | `children` | `SlotChildren<{ count: number }>` |  |  |

### 状态

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`GAP.EXPAND` · `GAP.COLLAPSE` · `CONTROLLED.EXPANDED.SET` · `PRESS.START` · `PRESS.END` · `COMMENT.FOCUS`

**判据**：`isExpandedControlled`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `view` | `DiffViewMode` |  |
| `rows` | `readonly DiffViewRow[]` | 折叠后的可见行序，含折叠的格。 |
| `expandedValue` | `string[]` |  |
| `stats` | `{ added: number, removed: number }` | 增删的行数。 |
| `truncated` | `boolean` | 模型被上限截断过。 |
| `truncatedLines` | `number` | 被上限截断、未进入模型的源文本行数；未截断时为 0。 |
| `truncationText` | `string` | 截断提示条的文字，已代入行数；未截断时为空串。 |
| `isEmpty` | `boolean` | 没有任何变更。 |
| `setExpandedValue` | `(next: string[]) => void` |  |
| `toggleGap` | `(id: string) => void` |  |
| `commentable` | `boolean` | 开了行评论；适配器据此决定要不要在正文格里建评论钮。 |
| `commentRefAt` | `(props: DiffViewCellProps) => DiffViewLineRef \| undefined` | 这一格的评论落在哪一行；空侧与折叠格为 undefined。 |
| `hasComment` | `(props: DiffViewCellProps) => boolean` | 这一格挂着评论（在 commentLines 里）；适配器据此在代码下方铺出 comment-thread 部件。 |
| `getCommentTriggerProps` | `(props: DiffViewCellProps) => T['button']` |  |
| `getCommentThreadProps` | `(props: DiffViewCellProps) => T['element']` | 挂在这一格里的评论容器，内容由作者写。 |
| `getRootProps` | `() => T['element']` |  |
| `getHeaderProps` | `() => T['element']` |  |
| `getSummaryProps` | `(props: { change: DiffChange }) => T['element']` | 头部右侧的增删统计位，增删各一个。 |
| `getViewportProps` | `() => T['element']` |  |
| `getBodyProps` | `() => T['element']` |  |
| `getRowProps` | `(props: DiffViewRowProps) => T['element']` |  |
| `getLineNumberProps` | `(props: DiffViewCellProps) => T['element']` |  |
| `getLineContentProps` | `(props: DiffViewCellProps) => T['element']` |  |
| `getChangeLabelProps` | `(props: { change: DiffChange }) => T['element']` |  |
| `getInlineChangeProps` | `(props: DiffViewInlineChangeProps) => T['element']` |  |
| `getTokenProps` | `(token: CodeToken) => T['element']` |  |
| `getGapProps` | `(props: DiffViewGapProps) => T['element']` |  |
| `getGapCellProps` | `() => T['element']` |  |
| `getGapTriggerProps` | `(props: DiffViewGapProps) => T['button']` |  |
| `getEmptyProps` | `() => T['element']` |  |
| `getTruncationProps` | `() => T['element']` | 截断提示条；未截断时带 hidden。 |
| `changeLabel` | `(change: DiffChange) => string` | 变更类型对应的读屏文字，写入视觉隐藏的格。 |
| `cellText` | `(props: DiffViewCellProps) => string \| undefined` | 该行在该侧的文本；split 下空侧为 undefined。 |
| `cellNumber` | `(props: DiffViewCellProps) => number \| undefined` | 该行在该侧的行号；不存在时为 undefined。 |
| `cellTokens` | `(props: DiffViewCellProps) => readonly CodeToken[]` | 该行在该侧的着色片段；不着色或空侧时为空数组。 |
| `cellSegments` | `(props: DiffViewCellProps) => readonly DiffViewSegment[]` | 该行在该侧的词级片段，着色记号已按片段边界切分。 未计算词级差异时为空数组，此时按 cellTokens / cellText 铺设。 |

## 无障碍

### 交互模式

WAI-ARIA APG 没有与之对应的组件模式，键盘要求以 [WCAG 2.1 技术 G202（所有功能都能用键盘操作）](https://www.w3.org/WAI/WCAG21/Techniques/general/G202)为准。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` | 差异视图在 Tab 序列中 | 滚动容器自身可聚焦，随后方向键的横纵滚动交给浏览器，组件不接管 |
| `Enter` / `Space` | 焦点在展开按钮上 | 展开该处折起来的上下文行；组件只接 click，按键走原生 button 的默认行为 |
| `Enter` / `Space` | 按住展开按钮 | 按住期间该格的 gap-trigger 投影 data-pressed，与指针 :active 同一副按压面（disclosure trigger 只换面不缩放）；抬起、失焦或该格展开撤下 |
| `Tab` | 开了行评论 | 一组评论钮只占一个 Tab 位：落在上次聚焦的那颗，它不在可见行里时落在第一颗 |
| `Enter` / `Space` | 焦点在评论钮上 | 报出 comment-request（这一行的侧、行号、变更类型与文本），走原生 button 的激活 |
| `ArrowDown` / `ArrowUp` | 焦点在评论钮上 | 移到下一颗 / 上一颗评论钮，到头不回绕；并排视图按先旧侧后新侧、逐行往下 |
| `Home` / `End` | 焦点在评论钮上 | 移到第一颗 / 最后一颗评论钮 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `body` | `aria-colcount` | 2 \| 1 |
| `body` | `aria-label` | model.newPath（条件成立时才出现） |
| `body` | `aria-labelledby` | `header` 部件的 id（条件成立时才出现） |
| `body` | `aria-rowcount` | 数值 |
| `body` | `role` | 'table' |
| `row` | `aria-rowindex` | 数值 |
| `row` | `role` | 'row' |
| `line-number` | `aria-hidden` | 'true' |
| `line-content` | `aria-colindex` | 2 \| 1 |
| `line-content` | `role` | 'cell' |
| `gap` | `role` | 'row' |
| `gap-cell` | `aria-colindex` | 1 |
| `gap-cell` | `role` | 'cell' |
| `gap-trigger` | `aria-expanded` | 'true' \| 'false' |
| `gap-trigger` | `aria-label` | expandGapLabel(hiddenCountOf(gapId)) |
| `comment-trigger` | `aria-label` | commentLabel(ref.line, ref.side)（条件成立时才出现） |

- 表格语义：`role=table` 配 `role=row` 与 `role=cell`，带 `aria-rowcount` / `aria-rowindex` / `aria-colcount` / `aria-colindex`。列数只计算实际暴露的内容列，行号不算列。
- 表格的名字：渲染了头部且模型带路径时指向头部；没渲染头部时直接用路径，没有路径时用 `translations.diff`。
- 每一行都带一段视觉隐藏的变更类型文字，变更不只靠颜色传达。
- 变更行还有一条非颜色线索：新增绘制实心色条，删除绘制同宽的斜纹条，灰度与高对比度下也可区分。
- 行号对读屏隐藏，由皮肤用 `attr()` 绘制，复制差异不会带上行号。
- 不采用表格的行级 roving：只读差异不是网格，吞掉方向键的焦点组会抢走页面滚动，读屏本身也有表格浏览模式。这是显式决定。
- 评论钮合起来只占一个 Tab 位，上下方向键在钮之间走、Home / End 到首末；方向键只在焦点落在钮上时才被接管，视口本身的滚动不受影响。可访问名写侧与行号（`translations.commentOn`）。指针设备上钮平时透明但仍可聚焦，悬停到这一行或焦点进了视口就显出来。

## 样式参考

### 皮肤

`@xihan-ui/styles/diff-view.css` 按 `[data-scope="diff-view"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-diff-view` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-commentable` | ''（条件成立时才出现） |
| `root` | `data-size` | props.size |
| `root` | `data-truncated` | ''（条件成立时才出现） |
| `root` | `data-view` | 'split' \| 'unified' |
| `root` | `data-wrap` | ''（条件成立时才出现） |
| `summary` | `data-change` | 'added' \| 'removed' \| 'context' |
| `row` | `data-change` | 'added' \| 'removed' \| 'context'（条件成立时才出现） |
| `row` | `data-revealed` | ''（条件成立时才出现） |
| `line-number` | `data-change` | 'added' \| 'removed' \| 'context'（条件成立时才出现） |
| `line-number` | `data-line-number` | cellNumber({ rowIndex, side })?.toString() |
| `line-number` | `data-side` | 'old' \| 'new' |
| `line-content` | `data-change` | 'added' \| 'removed' \| 'context'（条件成立时才出现） |
| `line-content` | `data-empty` | ''（条件成立时才出现） |
| `line-content` | `data-side` | 'old' \| 'new' |
| `change-label` | `data-change` | 'added' \| 'removed' \| 'context' |
| `change-label` | `data-xh-visually-hidden` | '' |
| `inline-change` | `data-change` | 'added' \| 'removed' \| 'context'（条件成立时才出现） |
| `token` | `data-kind` | 'string' \| 'number' \| 'plain' \| 'punctuation' \| 'comment' \| 'keyword' |
| `gap` | `data-expanded` | ''（条件成立时才出现） |
| `gap` | `data-value` | 数值:0 |
| `gap-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `gap-trigger` | `data-value` | 数值:0 |
| `gap-trigger` | `data-xh-action-control` | '' |
| `gap-trigger` | `data-xh-action-display` | 'always' |
| `gap-trigger` | `data-xh-action-profile` | 'disclosure-trigger' |
| `gap-trigger` | `data-xh-action-size` | props.size |
| `gap-trigger` | `data-xh-action-variant` | 'ghost' |
| `comment-trigger` | `data-side` | 'old' \| 'new'（条件成立时才出现） |
| `comment-trigger` | `data-xh-action-control` | '' |
| `comment-trigger` | `data-xh-action-display` | 'always' |
| `comment-trigger` | `data-xh-action-profile` | 'icon' |
| `comment-trigger` | `data-xh-action-size` | props.size |
| `comment-trigger` | `data-xh-action-variant` | 'ghost' |
| `comment-thread` | `data-side` | 'old' \| 'new'（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-diff-view-added-bg` | `row` | `background` | `change=added` | `--xh-diff-added-bg` | diff-view 的 row 部件 background 覆盖槽。 |
| `--xh-diff-view-added-fg` | `inline-change`<br>`line-content`<br>`line-number`<br>`row`<br>`summary` | `background`<br>`box-shadow`<br>`color` | `change=added` | `--xh-diff-added-fg` | diff-view 的 inline-change、line-content、line-number、row、summary 部件 background、box-shadow、color 覆盖槽。 |
| `--xh-diff-view-bg` | `root` | `background` | `default` | `--xh-bg-surface` | diff-view 的 root 部件 background 覆盖槽。 |
| `--xh-diff-view-border` | `root` | `border` | `default` | `--xh-border-default` | diff-view 的 root 部件 border 覆盖槽。 |
| `--xh-diff-view-change-bar` | `row` | `background`<br>`box-shadow` | `change=added`<br>`change=removed` | `--xh-stroke-thick` | diff-view 的 row 部件 background、box-shadow 覆盖槽。 |
| `--xh-diff-view-comment-col` | `comment-trigger`<br>`line-content`<br>`root` | `block-size`<br>`inline-size`<br>`min-block-size`<br>`min-inline-size`<br>`padding-inline-start` | `commentable`<br>`xh-action-profile=disclosure-trigger`<br>`xh-action-profile=icon` | `--xh-diff-view-leading` | diff-view 的 comment-trigger、line-content、root 部件 block-size、inline-size、min-block-size、min-inline-size、padding-inline-start 覆盖槽。 |
| `--xh-diff-view-comment-fg` | `token` | `color` | `kind=comment` | `--xh-fg-muted` | diff-view 的 token 部件 color 覆盖槽。 |
| `--xh-diff-view-comment-thread-bg` | `comment-thread` | `background` | `default` | `--xh-bg-surface` | diff-view 的 comment-thread 部件 background 覆盖槽。 |
| `--xh-diff-view-comment-thread-border` | `comment-thread` | `border` | `default` | `--xh-border-default` | diff-view 的 comment-thread 部件 border 覆盖槽。 |
| `--xh-diff-view-comment-thread-fg` | `comment-thread` | `color` | `default` | `--xh-fg-default` | diff-view 的 comment-thread 部件 color 覆盖槽。 |
| `--xh-diff-view-comment-thread-max-w` | `comment-thread` | `max-inline-size` | `default` | `--xh-measure-prose` | diff-view 的 comment-thread 部件 max-inline-size 覆盖槽。 |
| `--xh-diff-view-comment-thread-my` | `comment-thread` | `margin-block` | `default` | `--xh-space-2` | diff-view 的 comment-thread 部件 margin-block 覆盖槽。 |
| `--xh-diff-view-comment-thread-p` | `comment-thread` | `padding` | `default` | `--xh-space-3` | diff-view 的 comment-thread 部件 padding 覆盖槽。 |
| `--xh-diff-view-comment-thread-radius` | `comment-thread` | `border-radius` | `default` | `--xh-shape-surface` | diff-view 的 comment-thread 部件 border-radius 覆盖槽。 |
| `--xh-diff-view-comment-trigger-fg` | `comment-trigger` | `color` | `default`<br>`focus-visible` | `--xh-fg-muted` | diff-view 的 comment-trigger 部件 color 覆盖槽。 |
| `--xh-diff-view-comment-trigger-icon-size` | `comment-trigger` | `--xh-icon-size` | `default` | `--xh-glyph-size-sm` | diff-view 的 comment-trigger 部件 --xh-icon-size 覆盖槽。 |
| `--xh-diff-view-comment-trigger-radius` | `comment-trigger` | `border-radius` | `default` | `--xh-shape-control` | diff-view 的 comment-trigger 部件 border-radius 覆盖槽。 |
| `--xh-diff-view-divider` | `header`<br>`line-number`<br>`root` | `border-block-end`<br>`border-inline-end`<br>`border-inline-start` | `@media (min-width: 1024px)`<br>`default`<br>`side=new`<br>`view=split` | `--xh-border-subtle` | diff-view 的 header、line-number、root 部件 border-block-end、border-inline-end、border-inline-start 覆盖槽。 |
| `--xh-diff-view-empty-bg` | `line-content` | `background` | `empty` | `--xh-bg-subtle` | diff-view 的 line-content 部件 background 覆盖槽。 |
| `--xh-diff-view-empty-fg` | `empty` | `color` | `default` | `--xh-fg-muted` | diff-view 的 empty 部件 color 覆盖槽。 |
| `--xh-diff-view-font` | `body`<br>`header` | `font-family` | `default` | `--xh-font-family-mono` | diff-view 的 body、header 部件 font-family 覆盖槽。 |
| `--xh-diff-view-font-size` | `body`<br>`gap-trigger` | `font-size` | `default` | `--xh-_diff-view-font-size` | diff-view 的 body、gap-trigger 部件 font-size 覆盖槽。 |
| `--xh-diff-view-gap-bg` | `gap` | `background` | `default` | `--xh-bg-subtle` | diff-view 的 gap 部件 background 覆盖槽。 |
| `--xh-diff-view-gap-bg-hover` | `gap-trigger` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | diff-view 的 gap-trigger 部件 background-color 覆盖槽。 |
| `--xh-diff-view-gap-fg` | `gap-trigger` | `color` | `default`<br>`focus-visible` | `--xh-fg-muted` | diff-view 的 gap-trigger 部件 color 覆盖槽。 |
| `--xh-diff-view-gutter` | `line-number` | `inline-size` | `default` | `4ch` | diff-view 的 line-number 部件 inline-size 覆盖槽。 |
| `--xh-diff-view-header-fg` | `header` | `color` | `default` | `--xh-fg-muted` | diff-view 的 header 部件 color 覆盖槽。 |
| `--xh-diff-view-header-font-size` | `empty`<br>`header`<br>`truncation` | `font-size` | `default` | `--xh-text-secondary-size` | diff-view 的 empty、header、truncation 部件 font-size 覆盖槽。 |
| `--xh-diff-view-header-gap` | `header` | `gap` | `default` | `--xh-space-2` | diff-view 的 header 部件 gap 覆盖槽。 |
| `--xh-diff-view-icon-size` | `root` | `--xh-icon-size` | `default`<br>`size=lg`<br>`size=sm` | `--xh-glyph-size-lg`<br>`--xh-glyph-size-md`<br>`--xh-glyph-size-sm` | diff-view 的 root 部件 --xh-icon-size 覆盖槽。 |
| `--xh-diff-view-inline-change-radius` | `inline-change` | `border-radius` | `change` | `--xh-shape-inset` | diff-view 的 inline-change 部件 border-radius 覆盖槽。 |
| `--xh-diff-view-keyword-fg` | `token` | `color` | `kind=keyword` | `--xh-syntax-keyword` | diff-view 的 token 部件 color 覆盖槽。 |
| `--xh-diff-view-keyword-font-weight` | `token` | `font-weight` | `kind=keyword` | `--xh-font-weight-semibold` | diff-view 的 token 部件 font-weight 覆盖槽。 |
| `--xh-diff-view-leading` | `body`<br>`comment-trigger`<br>`gap`<br>`gap-trigger`<br>`line-content`<br>`root`<br>`row` | `block-size`<br>`inline-size`<br>`line-height`<br>`min-block-size`<br>`min-inline-size`<br>`padding-inline-start` | `commentable`<br>`default`<br>`xh-action-profile=disclosure-trigger`<br>`xh-action-profile=icon` | `--xh-text-code-leading` | diff-view 的 body、comment-trigger、gap、gap-trigger、line-content、root、row 部件 block-size、inline-size、line-height、min-block-size、min-inline-size、padding-inline-start 覆盖槽。 |
| `--xh-diff-view-max-h` | `viewport` | `max-block-size` | `default` | `--xh-viewport-max-h` | diff-view 的 viewport 部件 max-block-size 覆盖槽。 |
| `--xh-diff-view-number-fg` | `line-number` | `color` | `default` | `--xh-fg-subtle` | diff-view 的 line-number 部件 color 覆盖槽。 |
| `--xh-diff-view-number-token-fg` | `token` | `color` | `kind=number` | `--xh-syntax-number` | diff-view 的 token 部件 color 覆盖槽。 |
| `--xh-diff-view-punctuation-fg` | `token` | `color` | `kind=punctuation` | `--xh-fg-subtle` | diff-view 的 token 部件 color 覆盖槽。 |
| `--xh-diff-view-px` | `empty`<br>`gap-trigger`<br>`header`<br>`line-content`<br>`line-number`<br>`truncation` | `padding-inline`<br>`padding-inline-end` | `default` | `--xh-_diff-view-px` | diff-view 的 empty、gap-trigger、header、line-content、line-number、truncation 部件 padding-inline、padding-inline-end 覆盖槽。 |
| `--xh-diff-view-py` | `empty`<br>`header`<br>`truncation` | `padding-block` | `default` | `--xh-_diff-view-py` | diff-view 的 empty、header、truncation 部件 padding-block 覆盖槽。 |
| `--xh-diff-view-radius` | `root` | `border-radius` | `default` | `--xh-shape-surface` | diff-view 的 root 部件 border-radius 覆盖槽。 |
| `--xh-diff-view-removed-bg` | `row` | `background` | `change=removed` | `--xh-diff-removed-bg` | diff-view 的 row 部件 background 覆盖槽。 |
| `--xh-diff-view-removed-fg` | `inline-change`<br>`line-content`<br>`line-number`<br>`row`<br>`summary` | `background`<br>`color` | `change=removed` | `--xh-diff-removed-fg` | diff-view 的 inline-change、line-content、line-number、row、summary 部件 background、color 覆盖槽。 |
| `--xh-diff-view-shadow` | `root` | `box-shadow` | `default` | `none` | diff-view 的 root 部件 box-shadow 覆盖槽。 |
| `--xh-diff-view-string-fg` | `token` | `color` | `kind=string` | `--xh-syntax-string` | diff-view 的 token 部件 color 覆盖槽。 |
| `--xh-diff-view-truncation-bg` | `truncation` | `background` | `default` | `--xh-fg-warning` | diff-view 的 truncation 部件 background 覆盖槽。 |
| `--xh-diff-view-truncation-border` | `truncation` | `border-block-start` | `default` | `--xh-border-subtle` | diff-view 的 truncation 部件 border-block-start 覆盖槽。 |
| `--xh-diff-view-truncation-fg` | `truncation` | `color` | `default` | `--xh-fg-warning` | diff-view 的 truncation 部件 color 覆盖槽。 |
| `--xh-diff-view-truncation-gap` | `truncation` | `gap` | `default` | `--xh-space-2` | diff-view 的 truncation 部件 gap 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 出现 · 列表（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-drop-in` · `xh-item-in` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### 响应式

皮肤按视口分档：`min-width: 1024px`。

皮肤另按输入能力分档：`hover: hover`：同一份皮肤在触屏与带指针的设备上不一样，与视口宽度无关。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
