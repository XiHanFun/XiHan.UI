来源：https://ui.docs.xihanfun.com/components/markdown-stream

# MarkdownStream 流式正文 `alpha`

把已渲染的 Markdown 块列表投影为带稳定 key 的正文结构，按块的种类分流。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/markdown-stream" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/markdown-stream.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/markdown-stream" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/markdown-stream" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/markdown-stream.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

块列表由宿主用流式渲染器得到，组件只按 key 铺开、按种类分流

```vue
<script setup lang="ts">
import type { MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/vue";
import { shallowRef } from "vue";

const article = `## 结论

先给**结论**：这段正文是一次性渲好的。

- 块列表由渲染器产出
- 每块带一个稳定的 key
`;

// 渲染器是有状态的，谁持有谁负责：一个实例只喂同一条消息的全文
const renderer = createStreamRenderer();
const blocks = shallowRef<readonly MarkdownBlock[]>(
  renderer.render(article, { ended: true }) as readonly MarkdownBlock[],
);
</script>

<template>
  <XhMarkdownStreamRoot :blocks="blocks" style="inline-size: 100%;">
    <XhMarkdownStreamContent />
  </XhMarkdownStreamRoot>
</template>
```

```tsx
import type { MarkdownBlock } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/react";

const article = `## 结论

先给**结论**：这段正文是一次性渲好的。

- 块列表由渲染器产出
- 每块带一个稳定的 key
`;

// 渲染器是有状态的，谁持有谁负责：一个实例只喂同一条消息的全文
const renderer = createStreamRenderer();
const blocks = renderer.render(article, { ended: true }) as readonly MarkdownBlock[];

export default function Demo(): ReactNode {
  return (
    <XhMarkdownStreamRoot blocks={blocks} style={{ inlineSize: "100%" }}>
      <XhMarkdownStreamContent />
    </XhMarkdownStreamRoot>
  );
}
```

```html
<xh-markdown-stream id="markdown-stream-basic" style="inline-size: 100%">
  <div data-xh-part="root">
    <div data-xh-part="content"></div>
  </div>
</xh-markdown-stream>

<script type="module">
  // 真实应用里这份数组来自 @xihan-ui/markdown 的 createStreamRenderer().render(全文)；
  // 这份示例是裸 HTML，没有打包器，所以把渲染器的产出直接写在这里
  const stream = document.getElementById("markdown-stream-basic");
  stream.blocks = [
    { key: "0:a", kind: "markdown", html: "<h2>结论</h2>", complete: true },
    {
      key: "1:b",
      kind: "markdown",
      html: "<p>先给<strong>结论</strong>：这段正文是一次性渲好的。</p>",
      complete: true,
    },
    {
      key: "2:c",
      kind: "markdown",
      html: "<ul>\n<li>块列表由渲染器产出</li>\n<li>每块带一个稳定的 key</li>\n</ul>",
      complete: true,
    },
  ];
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="markdown-stream"`：**`root`** · **`content`** · `block` · `live-region`

## 示例

### 流式增长

只有生长中的块每帧重渲，定型的块 key 不变、节点原地保留，选区与滚动位置才能保持；生长块里没写完的加粗先按闭合显示，不露出星号

```vue
<script setup lang="ts">
import type { MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamLiveRegion, XhMarkdownStreamRoot } from "@xihan-ui/vue";
import { onBeforeUnmount, onMounted, shallowRef } from "vue";

const article = `## 增量渲染

每来一批字符只重渲**最后一块**。

前面的块已经冻结，key 不再变化。
`;

const renderer = createStreamRenderer();
const blocks = shallowRef<readonly MarkdownBlock[]>([]);
const streaming = shallowRef(true);

let at = 0;
let timer = 0;
function tick() {
  at = Math.min(at + 3, article.length);
  const ended = at >= article.length;
  blocks.value = renderer.render(article.slice(0, at), { ended }) as readonly MarkdownBlock[];
  streaming.value = !ended;
  if (!ended)
    timer = window.setTimeout(tick, 70);
}
// 挂载后才开始追加：<script setup> 顶层在服务端渲染时也执行，那里没有 window
onMounted(tick);

onBeforeUnmount(() => {
  window.clearTimeout(timer);
  renderer.dispose();
});
</script>

<template>
  <!-- announce 开着，写完那一刻在播报区念一句；还在写的时候不念 -->
  <XhMarkdownStreamRoot
    :blocks="blocks"
    :streaming="streaming"
    announce="polite"
    style="inline-size: 100%;"
  >
    <XhMarkdownStreamContent />
    <XhMarkdownStreamLiveRegion />
  </XhMarkdownStreamRoot>
</template>
```

```tsx
import type { MarkdownBlock } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamLiveRegion, XhMarkdownStreamRoot } from "@xihan-ui/react";
import { useEffect, useState } from "react";

const article = `## 增量渲染

每来一批字符只重渲**最后一块**。

前面的块已经冻结，key 不再变化。
`;

export default function Demo(): ReactNode {
  const [blocks, setBlocks] = useState<readonly MarkdownBlock[]>([]);
  const [streaming, setStreaming] = useState(true);

  // 挂载后才开始追加：组件函数体在服务端渲染时也执行，那里没有 window
  useEffect(() => {
    const renderer = createStreamRenderer();
    let at = 0;
    let timer = 0;
    function tick(): void {
      at = Math.min(at + 3, article.length);
      const ended = at >= article.length;
      setBlocks(renderer.render(article.slice(0, at), { ended }) as readonly MarkdownBlock[]);
      setStreaming(!ended);
      if (!ended)
        timer = window.setTimeout(tick, 70);
    }
    tick();

    return () => {
      window.clearTimeout(timer);
      renderer.dispose();
    };
  }, []);

  return (
    // announce 开着，写完那一刻在播报区念一句；还在写的时候不念
    <XhMarkdownStreamRoot
      blocks={blocks}
      streaming={streaming}
      announce="polite"
      style={{ inlineSize: "100%" }}
    >
      <XhMarkdownStreamContent />
      <XhMarkdownStreamLiveRegion />
    </XhMarkdownStreamRoot>
  );
}
```

```html
<xh-markdown-stream id="markdown-stream-streaming" streaming announce="polite" style="inline-size: 100%">
  <div data-xh-part="root">
    <div data-xh-part="content"></div>
    <div data-xh-part="live-region"></div>
  </div>
</xh-markdown-stream>

<script type="module">
  // 真实应用里这份数组来自 @xihan-ui/markdown 的渲染器；这里手写两块来演示 key 的作用：
  // 第一块 key 不变、节点原地留着，末块 key 恒为 live、每帧重渲。
  // 原文是「每来一批字符只重渲**最后一块**。」：加粗还没写完时渲染器已按闭合产出 strong，星号不露出来
  const stream = document.getElementById("markdown-stream-streaming");
  const plain = "每来一批字符只重渲";
  const bold = "最后一块";
  const total = plain.length + bold.length + 1;

  let at = 0;
  const tick = () => {
    if (!stream.isConnected) return;
    at = Math.min(at + 3, total);
    const ended = at >= total;
    const strong = at > plain.length ? `<strong>${bold.slice(0, at - plain.length)}</strong>` : "";
    stream.blocks = [
      { key: "0:a", kind: "markdown", html: "<h2>增量渲染</h2>", complete: true },
      {
        key: ended ? "1:b" : "live",
        kind: "markdown",
        html: `<p>${plain.slice(0, at)}${strong}${ended ? "。" : ""}</p>`,
        complete: ended,
      },
    ];
    stream.toggleAttribute("streaming", !ended);
    if (!ended) setTimeout(tick, 70);
  };
  tick();
</script>
```

### 代码块交给代码视图

markdown 块铺设 html，代码块取 source 交出：按 html 渲染会使同一段代码出现两次

```vue
<script setup lang="ts">
import type { MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
import {
  XhCodeViewCode,
  XhCodeViewPre,
  XhCodeViewRoot,
  XhMarkdownStreamContent,
  XhMarkdownStreamRoot,
} from "@xihan-ui/vue";
import { shallowRef } from "vue";

const article = `先看这段实现：

\`\`\`typescript
export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}
\`\`\`

两端都夹住，越界的输入不会漏过去。
`;

const renderer = createStreamRenderer();
const blocks = shallowRef<readonly MarkdownBlock[]>(
  renderer.render(article, { ended: true }) as readonly MarkdownBlock[],
);
</script>

<template>
  <XhMarkdownStreamRoot :blocks="blocks" style="inline-size: 100%;">
    <XhMarkdownStreamContent>
      <!-- 只接管代码块，其余块留给组件按 html 铺 -->
      <template #block="{ block }">
        <XhCodeViewRoot
          v-if="block.kind === 'code'"
          :code="block.source ?? ''"
          :lang="block.lang"
          :complete="block.complete"
          line-numbers
        >
          <XhCodeViewPre>
            <XhCodeViewCode />
          </XhCodeViewPre>
        </XhCodeViewRoot>
        <div v-else v-html="block.html" />
      </template>
    </XhMarkdownStreamContent>
  </XhMarkdownStreamRoot>
</template>
```

```tsx
import type { MarkdownBlock } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { createStreamRenderer } from "@xihan-ui/markdown";
import {
  XhCodeViewCode,
  XhCodeViewPre,
  XhCodeViewRoot,
  XhMarkdownStreamContent,
  XhMarkdownStreamRoot,
} from "@xihan-ui/react";

const article = `先看这段实现：

\`\`\`typescript
export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}
\`\`\`

两端都夹住，越界的输入不会漏过去。
`;

const renderer = createStreamRenderer();
const blocks = renderer.render(article, { ended: true }) as readonly MarkdownBlock[];

export default function Demo(): ReactNode {
  return (
    <XhMarkdownStreamRoot blocks={blocks} style={{ inlineSize: "100%" }}>
      <XhMarkdownStreamContent>
        {/* 只接管代码块，其余块留给组件按 html 铺 */}
        {({ block }) => (
          block.kind === "code"
            ? (
                <XhCodeViewRoot
                  code={block.source ?? ""}
                  lang={block.lang}
                  complete={block.complete}
                  lineNumbers
                >
                  <XhCodeViewPre>
                    <XhCodeViewCode />
                  </XhCodeViewPre>
                </XhCodeViewRoot>
              )
            : <div dangerouslySetInnerHTML={{ __html: block.html }} />
        )}
      </XhMarkdownStreamContent>
    </XhMarkdownStreamRoot>
  );
}
```

```html
<xh-markdown-stream id="markdown-stream-code" style="inline-size: 100%">
  <div data-xh-part="root">
    <div data-xh-part="content"></div>
  </div>
</xh-markdown-stream>

<script type="module">
  // 元素只把代码块的原文当正文铺出来；要交给 <xh-code-view> 就自己看住那个块节点。
  // 判据用 data-kind，它是元素打在块上的
  const stream = document.getElementById("markdown-stream-code");
  const code = [
    "export function clamp(n: number, min: number, max: number) {",
    "  return Math.min(Math.max(n, min), max)",
    "}",
  ].join("\n");

  stream.blocks = [
    { key: "0:a", kind: "markdown", html: "<p>先看这段实现：</p>", complete: true },
    { key: "1:b", kind: "code", html: "", complete: true, lang: "typescript", source: code },
    { key: "2:c", kind: "markdown", html: "<p>两端都夹住，越界的输入不会漏过去。</p>", complete: true },
  ];

  // 元素铺完块之后把代码那一格换成 <xh-code-view>
  requestAnimationFrame(() => {
    const slot = stream.querySelector('[data-xh-part="block"][data-kind="code"]');
    if (!slot) return;
    slot.textContent = "";
    const view = document.createElement("xh-code-view");
    view.setAttribute("code", code);
    view.setAttribute("code-lang", "typescript");
    view.setAttribute("complete", "");
    view.setAttribute("line-numbers", "");
    view.innerHTML =
      '<div data-xh-part="root"><pre data-xh-part="pre"><code data-xh-part="code"></code></pre></div>';
    slot.appendChild(view);
  });
</script>
```

### 流式光标

尚未收到任何块时光标就已存在，caret 设为 false 可以整个关闭

```vue
<script setup lang="ts">
import type { MarkdownBlock } from "@xihan-ui/headless";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/vue";

// 生长中的那一块 key 恒为 live，光标贴在正文最后一个字后面
const growing: readonly MarkdownBlock[] = [
  { key: "live", kind: "markdown", html: "<p>正在写的这一句。</p>", complete: false },
];

const cases: { label: string; blocks: readonly MarkdownBlock[]; caret: boolean }[] = [
  { label: "等第一个字：块列表还是空的", blocks: [], caret: true },
  { label: "正在出字：光标贴在最后一个字后面", blocks: growing, caret: true },
  { label: "caret 设成 false：一竖都不画", blocks: growing, caret: false },
];
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px;">
    <div v-for="item in cases" :key="item.label">
      <p>{{ item.label }}</p>
      <XhMarkdownStreamRoot :blocks="item.blocks" :caret="item.caret" streaming>
        <XhMarkdownStreamContent />
      </XhMarkdownStreamRoot>
    </div>
  </div>
</template>
```

```tsx
import type { MarkdownBlock } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/react";

// 生长中的那一块 key 恒为 live，光标贴在正文最后一个字后面
const growing: readonly MarkdownBlock[] = [
  { key: "live", kind: "markdown", html: "<p>正在写的这一句。</p>", complete: false },
];

const cases: { label: string; blocks: readonly MarkdownBlock[]; caret: boolean }[] = [
  { label: "等第一个字：块列表还是空的", blocks: [], caret: true },
  { label: "正在出字：光标贴在最后一个字后面", blocks: growing, caret: true },
  { label: "caret 设成 false：一竖都不画", blocks: growing, caret: false },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {cases.map(item => (
        <div key={item.label}>
          <p>{item.label}</p>
          <XhMarkdownStreamRoot blocks={item.blocks} caret={item.caret} streaming>
            <XhMarkdownStreamContent />
          </XhMarkdownStreamRoot>
        </div>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 16px">
  <div>
    <p>等第一个字：块列表还是空的</p>
    <xh-markdown-stream id="markdown-stream-caret-waiting" streaming>
      <div data-xh-part="root">
        <div data-xh-part="content"></div>
      </div>
    </xh-markdown-stream>
  </div>
  <div>
    <p>正在出字：光标贴在最后一个字后面</p>
    <xh-markdown-stream id="markdown-stream-caret-growing" streaming>
      <div data-xh-part="root">
        <div data-xh-part="content"></div>
      </div>
    </xh-markdown-stream>
  </div>
  <div>
    <p>caret 设成 false：一竖都不画</p>
    <xh-markdown-stream id="markdown-stream-caret-off" streaming caret="false">
      <div data-xh-part="root">
        <div data-xh-part="content"></div>
      </div>
    </xh-markdown-stream>
  </div>
</div>

<script type="module">
  // 生长中的那一块 key 恒为 live，光标贴在正文最后一个字后面
  const growing = [
    { key: "live", kind: "markdown", html: "<p>正在写的这一句。</p>", complete: false },
  ];

  document.getElementById("markdown-stream-caret-waiting").blocks = [];
  document.getElementById("markdown-stream-caret-growing").blocks = growing;
  document.getElementById("markdown-stream-caret-off").blocks = growing;
</script>
```

### 尺寸

size 改变正文字号与块间距，三档共用同一份块列表

```vue
<script setup lang="ts">
import type { MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/vue";
import { shallowRef } from "vue";

const article = `## 结论

先给**结论**：这段正文是一次性渲好的。
`;

const renderer = createStreamRenderer();
const blocks = shallowRef<readonly MarkdownBlock[]>(
  renderer.render(article, { ended: true }) as readonly MarkdownBlock[],
);
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 12px">
    <XhMarkdownStreamRoot
      v-for="size in ['sm', 'md', 'lg']"
      :key="size"
      :blocks="blocks"
      :size="size"
      style="inline-size: 100%"
    >
      <XhMarkdownStreamContent />
    </XhMarkdownStreamRoot>
  </div>
</template>
```

```tsx
import type { MarkdownBlock } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/react";

const article = `## 结论

先给**结论**：这段正文是一次性渲好的。
`;

const renderer = createStreamRenderer();
const blocks = renderer.render(article, { ended: true }) as readonly MarkdownBlock[];

const sizes = ["sm", "md", "lg"] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {sizes.map(size => (
        <XhMarkdownStreamRoot
          key={size}
          blocks={blocks}
          size={size}
          style={{ inlineSize: "100%" }}
        >
          <XhMarkdownStreamContent />
        </XhMarkdownStreamRoot>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 12px">
  <xh-markdown-stream class="markdown-stream-size" size="sm" style="inline-size: 100%">
    <div data-xh-part="root">
      <div data-xh-part="content"></div>
    </div>
  </xh-markdown-stream>

  <xh-markdown-stream class="markdown-stream-size" style="inline-size: 100%">
    <div data-xh-part="root">
      <div data-xh-part="content"></div>
    </div>
  </xh-markdown-stream>

  <xh-markdown-stream class="markdown-stream-size" size="lg" style="inline-size: 100%">
    <div data-xh-part="root">
      <div data-xh-part="content"></div>
    </div>
  </xh-markdown-stream>
</div>

<script type="module">
  // 真实应用里这份数组来自 @xihan-ui/markdown 的 createStreamRenderer().render(全文)；
  // 这份示例是裸 HTML，没有打包器，所以把渲染器的产出直接写在这里
  const blocks = [
    { key: "0:a", kind: "markdown", html: "<h2>结论</h2>", complete: true },
    {
      key: "1:b",
      kind: "markdown",
      html: "<p>先给<strong>结论</strong>：这段正文是一次性渲好的。</p>",
      complete: true,
    },
  ];
  for (const stream of document.querySelectorAll(".markdown-stream-size")) stream.blocks = blocks;
</script>
```

### GFM 扩展

任务列表、脚注与裸地址自动成链：渲染器按 GFM 认出它们，脚注角标按首次引用编号并链到文末定义

```vue
<script setup lang="ts">
import type { MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/vue";
import { shallowRef } from "vue";

const article = `发布前的检查[^1]：

- [x] 构建通过
- [x] 门禁通过
- [ ] 更新日志

详见 https://ui.docs.xihanfun.com 的发版说明。

[^1]: 按仓库的发版流程逐项确认。
`;

// 同一页上有几段正文带脚注时各传一个 idPrefix，锚点才不会串到别的消息上
const renderer = createStreamRenderer({ idPrefix: "release-" });
const blocks = shallowRef<readonly MarkdownBlock[]>(
  renderer.render(article, { ended: true }) as readonly MarkdownBlock[],
);
</script>

<template>
  <XhMarkdownStreamRoot :blocks="blocks" style="inline-size: 100%;">
    <XhMarkdownStreamContent />
  </XhMarkdownStreamRoot>
</template>
```

```tsx
import type { MarkdownBlock } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/react";

const article = `发布前的检查[^1]：

- [x] 构建通过
- [x] 门禁通过
- [ ] 更新日志

详见 https://ui.docs.xihanfun.com 的发版说明。

[^1]: 按仓库的发版流程逐项确认。
`;

// 同一页上有几段正文带脚注时各传一个 idPrefix，锚点才不会串到别的消息上
const renderer = createStreamRenderer({ idPrefix: "release-" });
const blocks = renderer.render(article, { ended: true }) as readonly MarkdownBlock[];

export default function Demo(): ReactNode {
  return (
    <XhMarkdownStreamRoot blocks={blocks} style={{ inlineSize: "100%" }}>
      <XhMarkdownStreamContent />
    </XhMarkdownStreamRoot>
  );
}
```

```html
<xh-markdown-stream id="markdown-stream-gfm" style="inline-size: 100%">
  <div data-xh-part="root">
    <div data-xh-part="content"></div>
  </div>
</xh-markdown-stream>

<script type="module">
  // 真实应用里这份数组来自 @xihan-ui/markdown 的 createStreamRenderer({ idPrefix: "release-" }).render(全文)；
  // 这份示例是裸 HTML，没有打包器，所以把渲染器的产出直接写在这里
  const stream = document.getElementById("markdown-stream-gfm");
  stream.blocks = [
    {
      key: "0:a",
      kind: "markdown",
      html: '<p>发布前的检查<sup data-footnote-ref><a href="#release-fn-1" id="release-fnref-1">1</a></sup>：</p>',
      complete: true,
    },
    {
      key: "1:b",
      kind: "markdown",
      html: '<ul>\n<li data-task="done"><input type="checkbox" disabled checked> 构建通过</li>\n<li data-task="done"><input type="checkbox" disabled checked> 门禁通过</li>\n<li data-task="open"><input type="checkbox" disabled> 更新日志</li>\n</ul>',
      complete: true,
    },
    {
      key: "2:c",
      kind: "markdown",
      html: '<p>详见 <a href="https://ui.docs.xihanfun.com">https://ui.docs.xihanfun.com</a> 的发版说明。</p>',
      complete: true,
    },
    {
      key: "3:d",
      kind: "markdown",
      html: '<section data-footnotes>\n<ol>\n<li id="release-fn-1" value="1"><p>按仓库的发版流程逐项确认。 <a href="#release-fnref-1" data-footnote-backref aria-label="Back to reference 1">↩</a></p></li>\n</ol>\n</section>',
      complete: true,
    },
  ];
</script>
```

### 行内引用与公式

正文里的 [@来源] 与 $…$ 在 html 里是占位节点，citation / math 插槽把引用角标与公式渲进去；角标就是引用来源组件的 trigger

```vue
<script setup lang="ts">
import type { CitationSource, MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
import {
  XhCitationList,
  XhCitationPreview,
  XhCitationRoot,
  XhCitationText,
  XhCitationTrigger,
  XhMarkdownStreamContent,
  XhMarkdownStreamRoot,
} from "@xihan-ui/vue";
import { shallowRef } from "vue";

const sources: CitationSource[] = [
  {
    type: "source-url",
    sourceId: "report",
    title: "2026 design systems report",
    url: "https://example.com/report",
    anchors: [{ sourceId: "report", quote: "Shared primitives reduce product inconsistency." }],
  },
  {
    type: "source-document",
    sourceId: "spec",
    title: "Accessibility specification",
    mediaType: "application/pdf",
    anchors: [{ sourceId: "spec", quote: "Relationships must remain available to assistive technology." }],
  },
];

const article = `共享原语可以减少产品之间的不一致[@report]，可访问关系要对辅助技术保持可见[@spec]。

面积按 $A = \\pi r^2$ 计算。
`;

const renderer = createStreamRenderer();
const blocks = shallowRef<readonly MarkdownBlock[]>(
  renderer.render(article, { ended: true }) as readonly MarkdownBlock[],
);

// 角标显示来源在列表里的序号
const ordinal = (sourceId: string): number => sources.findIndex(source => source.sourceId === sourceId) + 1;
</script>

<template>
  <XhCitationRoot :sources="sources">
    <XhCitationText>
      <XhMarkdownStreamRoot :blocks="blocks">
        <XhMarkdownStreamContent>
          <template #citation="{ sourceIds, block, index }">
            <XhCitationTrigger :source-id="sourceIds[0]!" :citation-id="`${block.key}-${index}`">
              {{ ordinal(sourceIds[0]!) }}
            </XhCitationTrigger>
          </template>
          <!-- 公式交给宿主选的引擎；这里只把 TeX 原文放进 code 里示意挂点 -->
          <template #math="{ source }">
            <code>{{ source }}</code>
          </template>
        </XhMarkdownStreamContent>
      </XhMarkdownStreamRoot>
    </XhCitationText>
    <XhCitationPreview v-for="source in sources" :key="source.sourceId" :source-id="source.sourceId" />
    <XhCitationList />
  </XhCitationRoot>
</template>
```

```tsx
import type { CitationSource, MarkdownBlock } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { createStreamRenderer } from "@xihan-ui/markdown";
import {
  XhCitationList,
  XhCitationPreview,
  XhCitationRoot,
  XhCitationText,
  XhCitationTrigger,
  XhMarkdownStreamContent,
  XhMarkdownStreamRoot,
} from "@xihan-ui/react";

const sources: CitationSource[] = [
  {
    type: "source-url",
    sourceId: "report",
    title: "2026 design systems report",
    url: "https://example.com/report",
    anchors: [{ sourceId: "report", quote: "Shared primitives reduce product inconsistency." }],
  },
  {
    type: "source-document",
    sourceId: "spec",
    title: "Accessibility specification",
    mediaType: "application/pdf",
    anchors: [{ sourceId: "spec", quote: "Relationships must remain available to assistive technology." }],
  },
];

const article = `共享原语可以减少产品之间的不一致[@report]，可访问关系要对辅助技术保持可见[@spec]。

面积按 $A = \\pi r^2$ 计算。
`;

const renderer = createStreamRenderer();
const blocks = renderer.render(article, { ended: true }) as readonly MarkdownBlock[];

// 角标显示来源在列表里的序号
const ordinal = (sourceId: string): number => sources.findIndex(source => source.sourceId === sourceId) + 1;

export default function Demo(): ReactNode {
  return (
    <XhCitationRoot sources={sources}>
      <XhCitationText>
        <XhMarkdownStreamRoot blocks={blocks}>
          <XhMarkdownStreamContent
            renderCitation={({ sourceIds, block, index }) => (
              <XhCitationTrigger sourceId={sourceIds[0]!} citationId={`${block.key}-${index}`}>
                {ordinal(sourceIds[0]!)}
              </XhCitationTrigger>
            )}
            // 公式交给宿主选的引擎；这里只把 TeX 原文放进 code 里示意挂点
            renderMath={({ source }) => <code>{source}</code>}
          />
        </XhMarkdownStreamRoot>
      </XhCitationText>
      {sources.map(source => <XhCitationPreview key={source.sourceId} sourceId={source.sourceId} />)}
      <XhCitationList />
    </XhCitationRoot>
  );
}
```

```html
<xh-citation id="markdown-stream-inline-citation">
  <div data-xh-part="root">
    <div data-xh-part="text">
      <xh-markdown-stream id="markdown-stream-inline">
        <div data-xh-part="root">
          <div data-xh-part="content"></div>
        </div>
      </xh-markdown-stream>
    </div>

    <section data-xh-part="preview" value="report">
      <header data-xh-part="preview-header">
        <span>
          <strong data-xh-part="preview-title">2026 design systems report</strong>
          <span data-xh-part="preview-meta">example.com</span>
        </span>
        <button data-xh-part="close-trigger"></button>
      </header>
      <blockquote data-xh-part="quote">Shared primitives reduce product inconsistency.</blockquote>
      <a data-xh-part="preview-link">Open source</a>
    </section>

    <section data-xh-part="preview" value="spec">
      <header data-xh-part="preview-header">
        <span>
          <strong data-xh-part="preview-title">Accessibility specification</strong>
          <span data-xh-part="preview-meta">application/pdf</span>
        </span>
        <button data-xh-part="close-trigger"></button>
      </header>
      <blockquote data-xh-part="quote">Relationships must remain available to assistive technology.</blockquote>
      <button data-xh-part="preview-link">Open document</button>
    </section>

    <ol data-xh-part="list">
      <li data-xh-part="source" value="report">
        <button data-xh-part="source-link">
          <span data-xh-part="source-index">1</span>
          <span><span data-xh-part="source-title">2026 design systems report</span><span data-xh-part="source-meta">example.com</span></span>
        </button>
      </li>
      <li data-xh-part="source" value="spec">
        <button data-xh-part="source-link">
          <span data-xh-part="source-index">2</span>
          <span><span data-xh-part="source-title">Accessibility specification</span><span data-xh-part="source-meta">application/pdf</span></span>
        </button>
      </li>
    </ol>
  </div>
</xh-citation>

<script type="module">
  const citation = document.getElementById("markdown-stream-inline-citation");
  const stream = document.getElementById("markdown-stream-inline");
  const sources = [
    {
      type: "source-url",
      sourceId: "report",
      title: "2026 design systems report",
      url: "https://example.com/report",
      anchors: [{ sourceId: "report", quote: "Shared primitives reduce product inconsistency." }],
    },
    {
      type: "source-document",
      sourceId: "spec",
      title: "Accessibility specification",
      mediaType: "application/pdf",
      anchors: [{ sourceId: "spec", quote: "Relationships must remain available to assistive technology." }],
    },
  ];
  citation.sources = sources;

  // 新铺出的占位节点逐个报上来：引用放一个 trigger，并声明归外层 xh-citation 管；公式交给宿主的引擎，这里用 code 示意
  stream.addEventListener("inline-mount", (event) => {
    const { element, block, index, inline } = event.detail;
    element.replaceChildren();
    if (inline.kind === "citation") {
      const trigger = document.createElement("button");
      trigger.setAttribute("data-xh-part", "trigger");
      trigger.setAttribute("data-xh-part-owner", "citation");
      trigger.setAttribute("value", inline.sourceIds[0]);
      trigger.setAttribute("name", `${block.key}-${index}`);
      trigger.textContent = String(sources.findIndex(source => source.sourceId === inline.sourceIds[0]) + 1);
      element.append(trigger);
      return;
    }
    const code = document.createElement("code");
    code.textContent = inline.source;
    element.append(code);
  });

  // 真实应用里这份数组来自 @xihan-ui/markdown 的 createStreamRenderer().render(全文)；
  // 这份示例是裸 HTML，没有打包器，所以把渲染器的产出直接写在这里
  stream.blocks = [
    {
      key: "0:a",
      kind: "markdown",
      html: '<p>共享原语可以减少产品之间的不一致<span data-md-inline="0" data-md-citation="report">[report]</span>，可访问关系要对辅助技术保持可见<span data-md-inline="1" data-md-citation="spec">[spec]</span>。</p>',
      complete: true,
      inlines: [
        { kind: "citation", sourceIds: ["report"] },
        { kind: "citation", sourceIds: ["spec"] },
      ],
    },
    {
      key: "1:b",
      kind: "markdown",
      html: '<p>面积按 <span data-md-inline="0" data-md-math="inline">A = \\pi r^2</span> 计算。</p>',
      complete: true,
      inlines: [{ kind: "math", source: "A = \\pi r^2", display: false }],
    },
  ];
</script>
```

## 设计指引

### 何时使用

- 展示 AI 回复的正文，且正文边生成边显示。
- 正文中混有代码块与公式，需要分别交给专门的组件渲染。

### 何时不用

- 正文是一次性获取的静态文档时，直接渲染，不经过流式内核。
- 只是一段纯文本时，使用[排印](./typography)。

### 相近组件

- [排印](./typography)：`prose` 直接排版一段已经成形的 HTML，不管块的身份，也没有流式光标，而流式正文给每块一个稳定 key，生长中的块原地更新文本、不重建节点，代码块与公式块分流给专门的渲染方；正文一次性取到、不会边生成边变时选它。

### 特性

- 组件不解析 Markdown，也不持有渲染器。块列表由宿主调用 `@xihan-ui/markdown` 的 `createStreamRenderer().render(全文)` 得到后传入；渲染器有状态，由持有方负责。
- 块的 `key` 稳定：生长中的块 key 不变，定型的块 key 不再变化。框架据此复用同一份 DOM 只更新文本；每收到一个字就重建节点会丢失选区与滚动位置。
- `html` 只对 markdown 块有效。代码块取 `source` 交给[代码视图](./code-view)，公式块取 `source` 交给宿主选择的公式引擎；不接管时的降级结果是把原文作为正文显示。
- 流式光标是外壳的 `::after`，不做成组件。整段流式期间外壳带 `data-caret`，光标始终是同一个：尚无任何块时它是外壳里唯一的一行，请求刚发出、尚无内容时页面上也有反馈；出字后它贴在正文最后一个字后面，块定稿、换到下一块时跟着走，不换节点。`caret` 设为 `false` 时不发该属性。
- 光标在等待第一个字时闪烁，出字后停为实心：正文本身在变化，继续闪烁只是噪声。流结束时光标在最后一个字后面原地淡出。
- 光标的落点由 `trackMarkdownStreamCaret(root)` 量出：取最后一个排出来的字的矩形，写进外壳上的私有槽，不往已消毒的 html 里注入节点。三个适配器的外壳都已接好；自己拼外壳时在挂载后调用它、卸载时调用返回的释放函数。
- 生长块不露原始符号：渲染器对还在生长的最后一块做行内容错，没写完的 `**粗`、`*斜`、`~~删`、`` `代码 `` 先按闭合显示，开符号后面还没有字时先不显示这个符号；写到一半的链接只显示文字，图片、行内引用与脚注写到一半时整段先不显示。块定型或流结束后按原文严格解析，没闭合的符号原样显示。
- 渲染器认 GFM 的任务列表（`- [ ]` / `- [x]`，渲成只读勾选框，`li` 带 `data-task`）、脚注（`[^标签]` 角标按首次引用编号，`[^标签]:` 定义渲成带回链的脚注列表）与裸地址自动成链（`https://…`、`www.…`）。同一页上有几段正文带脚注时，给各自的渲染器传不同的 `idPrefix`。
- 行内引用 `[@来源]`（一处多源写 `[@甲; @乙]`）与行内公式 `$…$` 在 html 里是占位节点（带 `data-md-inline`），块的 `inlines` 按出现先后给出挂点内容。`citation` / `math` 插槽（React 为 `renderCitation` / `renderMath`，Web Components 为 `inline-mount` 事件）把引用角标与公式引擎的产物渲进占位节点；不接管时占位节点显示降级内容（来源 id、TeX 原文）。金额里的美元符号（`$5 和 $10`）不成公式。

### 组合

- 代码块交给[代码视图](./code-view)，整段正文放入[消息流](./message-feed)的一条消息。
- 逐字输出的节奏由使用者驱动：`@xihan-ui/chat-stream` 的 `visibleLength` 是纯函数，时间原点与 rAF 循环由持有方编写。
- 行内来源角标接[引用来源](./citation)：把流式正文放进引用来源的 `text` 部件，`citation` 插槽里渲 `XhCitationTrigger`，角标与来源预览、来源列表共用同一套可访问关系。Web Components 在 `inline-mount` 里放一个 `data-xh-part="trigger"` 并声明 `data-xh-part-owner="citation"`，外层 `xh-citation` 即认领并接线。
- 行内公式交给宿主选的公式引擎：`math` 插槽拿到未经转义的 TeX 原文与 `display`，块级 `$$` 公式仍走 `block` 插槽。组件不向已消毒的 html 里插入别的节点，挂点只有这些占位节点。

### 最佳实践

- 块列表整份传入，不在外部切片：稳定 key 依赖整份列表的下标与内容。
- 交出代码块时一并传递 `complete`，代码组件据此决定是否着色。

### 反模式

- 每帧新建渲染器：缓存失效，长回复后段会明显卡顿。
- 同时渲染代码块的 `html` 与交给代码组件的内容：同一段代码会出现两次。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-markdown-stream>` |
| Vue / React 组件 | `XhMarkdownStreamContent` `XhMarkdownStreamLiveRegion` `XhMarkdownStreamRoot` |
| Vue 组合式函数 | `useMarkdownStream` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/markdown-stream.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `announce` | `'off' \| 'polite' \| 'assertive'` |  | 播报档位，默认 off：会话级播报区在消息流层，不在每条回复中各开一个。 |
| `blocks` | `readonly MarkdownBlock[]` | 是 | 已渲染完成的块列表。 |
| `caret` | `boolean` |  | 是否绘制流式光标，默认绘制。设为 false 时不发出任何 data-caret。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。 |
| `streaming` | `boolean` |  | 该段正文是否仍在增长，只写 data-streaming。 |
| `translations` | `Partial<MarkdownStreamTranslations>` |  |  |

### MarkdownBlock

`blocks` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `key` | `string` | 是 | 稳定 key。生长中的块恒为 {@link MARKDOWN_STREAM_LIVE_KEY}。 |
| `kind` | `'markdown' \| 'code' \| 'math' \| 'html'` | 是 |  |
| `html` | `string` | 是 | 已消毒的 HTML。只对 kind 为 markdown 的块有效，见 {@link markdownBlockHtml}。 |
| `complete` | `boolean` | 是 | 该块是否已闭合。 |
| `lang` | `string` |  | 围栏语言标注，仅 code 块有。 |
| `source` | `string` |  | 块正文原文，仅 code 与 math 块有。 |
| `inlines` | `readonly MarkdownInline[]` |  | 块正文里的行内挂点（行内引用与行内公式），按在 html 里出现的先后排；没有时缺席。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `inline-mount` | `MarkdownInlineMount` | 新铺出一个行内挂点的占位节点；detail 为 `{ key, element, block, index, inline }` |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhMarkdownStreamContent` | `block` | `MarkdownStreamBlockSlotProps` |  |
| `XhMarkdownStreamContent` | `citation` | `MarkdownStreamCitationSlotProps` |  |
| `XhMarkdownStreamContent` | `math` | `MarkdownStreamMathSlotProps` |  |
| `XhMarkdownStreamRoot` | `default` | `MarkdownStreamRootSlotProps` |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhMarkdownStreamContent` | `children` | `SlotChildren<MarkdownStreamBlockSlotProps>` |  | 逐块接管该块的正文；未提供时按块类型铺设。 |
| `XhMarkdownStreamContent` | `renderCitation` | `(props: MarkdownStreamCitationSlotProps) => ReactNode` |  | 渲染行内引用：渲进 html 里的占位节点，未提供时占位节点显示来源 id。 |
| `XhMarkdownStreamContent` | `renderMath` | `(props: MarkdownStreamMathSlotProps) => ReactNode` |  | 渲染行内公式：渲进 html 里的占位节点，未提供时占位节点显示 TeX 原文。 |
| `XhMarkdownStreamRoot` | `children` | `SlotChildren<MarkdownStreamRootSlotProps>` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'streaming' \| 'complete' |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `blocks` | `readonly MarkdownBlock[]` |  |
| `streaming` | `boolean` |  |
| `announcement` | `string \| undefined` | 播报文本；announce 为 off、或正文仍在增长时为 undefined。 |
| `getRootProps` | `() => T['element']` |  |
| `getContentProps` | `() => T['element']` |  |
| `getBlockProps` | `(props: { block: MarkdownBlock }) => T['element']` |  |
| `getLiveRegionProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

WAI-ARIA APG 没有与之对应的组件模式，键盘要求以 [WCAG 2.1 技术 G202（所有功能都能用键盘操作）](https://www.w3.org/WAI/WCAG21/Techniques/general/G202)为准。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
|  | 任何时候 | 组件不接管任何按键；块内的链接、代码块各自的停靠点由它们自己提供 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `live-region` | `aria-atomic` | 'true' |
| `live-region` | `aria-live` | 'assertive' \| 'polite' |
| `live-region` | `role` | 'alert' \| 'status' |

- 正文不加 role，也不做成活动区域：每个 token 播报一次会淹没读屏。
- 需要在一段回复完成时播报一句，把 `announce` 设为 `polite` 并渲染播报区。一个会话中只应有一个活动区域，多个会互相打断。

## 样式参考

### 皮肤

`@xihan-ui/styles/markdown-stream.css` 按 `[data-scope="markdown-stream"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-markdown-stream` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 与 `xihan.motion` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-caret` | ''（条件成立时才出现） |
| `root` | `data-empty` | ''（条件成立时才出现） |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `root` | `data-state` | 'streaming' \| 'complete' |
| `block` | `data-complete` | ''（条件成立时才出现） |
| `block` | `data-kind` | 'code' \| 'markdown' \| 'math' \| 'html' |
| `block` | `data-lang` | block.lang |
| `block` | `data-live` | ''（条件成立时才出现） |
| `live-region` | `data-xh-visually-hidden` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-markdown-stream-caret-bg` | `root` | `background` | `default` | `--xh-fg-default` | markdown-stream 的 root 部件 background 覆盖槽。 |
| `--xh-markdown-stream-caret-duration` | `root` | `animation` | `caret`<br>`empty` | `--xh-motion-loop-caret` | markdown-stream 的 root 部件 animation 覆盖槽。 |
| `--xh-markdown-stream-caret-enter-duration` | `root` | `animation` | `caret`<br>`empty` | `--xh-motion-duration-enter` | markdown-stream 的 root 部件 animation 覆盖槽。 |
| `--xh-markdown-stream-caret-gap` | `root` | `inset-inline-start`<br>`margin-inline-start` | `default` | `0.1em` | markdown-stream 的 root 部件 inset-inline-start、margin-inline-start 覆盖槽。 |
| `--xh-markdown-stream-caret-h` | `root` | `block-size` | `default` | `1.05em` | markdown-stream 的 root 部件 block-size 覆盖槽。 |
| `--xh-markdown-stream-caret-radius` | `root` | `border-radius` | `default` | `--xh-shape-inset` | markdown-stream 的 root 部件 border-radius 覆盖槽。 |
| `--xh-markdown-stream-caret-shift` | `root` | `translate` | `default` | `-0.5px` | markdown-stream 的 root 部件 translate 覆盖槽。 |
| `--xh-markdown-stream-caret-w` | `root` | `inline-size`<br>`inset-inline-start` | `default` | `--xh-stroke-thick` | markdown-stream 的 root 部件 inline-size、inset-inline-start 覆盖槽。 |
| `--xh-markdown-stream-fg` | `root` | `color` | `default` | `--xh-fg-default` | markdown-stream 的 root 部件 color 覆盖槽。 |
| `--xh-markdown-stream-font-size` | `root` | `font-size` | `default` | `--xh-_markdown-stream-font-size` | markdown-stream 的 root 部件 font-size 覆盖槽。 |
| `--xh-markdown-stream-gap` | `content` | `gap` | `default` | `--xh-_markdown-stream-gap` | markdown-stream 的 content 部件 gap 覆盖槽。 |
| `--xh-markdown-stream-leading` | `root` | `line-height` | `default` | `--xh-text-prose-leading` | markdown-stream 的 root 部件 line-height 覆盖槽。 |
| `--xh-markdown-stream-mono` | `block` | `font-family` | `kind=code`<br>`kind=math` | `--xh-font-family-mono` | markdown-stream 的 block 部件 font-family 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：出现 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-markdown-stream-caret-duration` · `--xh-markdown-stream-caret-enter-duration`。

关键帧 `xh-markdown-stream-caret` · `xh-markdown-stream-caret-in` 随皮肤自带，不引用别处文件里的名字。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

`prefers-reduced-motion: reduce` 下本组件另有降级规则。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
