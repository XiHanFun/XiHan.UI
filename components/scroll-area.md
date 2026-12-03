来源：https://ui.docs.xihanfun.com/components/scroll-area

# ScrollArea 滚动区域

提供带自定义滚动条的内容区域。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/scroll-area" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/scroll-area.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/scroll-area" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/scroll-area" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/scroll-area.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

创建纵向滚动区域

```vue
<script setup lang="ts">
import {
  XhScrollAreaContent,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
} from "@xihan-ui/vue";

const items = [
  { id: 1, tone: "brand", width: "76%" },
  { id: 2, tone: "info", width: "58%" },
  { id: 3, tone: "success", width: "84%" },
  { id: 4, tone: "warning", width: "66%" },
  { id: 5, tone: "danger", width: "72%" },
  { id: 6, tone: "neutral", width: "54%" },
  { id: 7, tone: "brand", width: "80%" },
  { id: 8, tone: "info", width: "62%" },
  { id: 9, tone: "success", width: "74%" },
  { id: 10, tone: "warning", width: "56%" },
] as const;
</script>

<template>
  <XhScrollAreaRoot reveal-mode="always" aria-label="纵向滚动占位区块" style="block-size: 180px; inline-size: min(360px, 100%); border-radius: var(--xh-shape-surface); background: var(--xh-bg-subtle)">
    <XhScrollAreaViewport>
      <XhScrollAreaContent style="padding: 12px 16px">
        <span
          v-for="item in items"
          :key="item.id"
          data-demo-block="line"
          :data-tone="item.tone"
          :style="{ '--xh-demo-block-inline-size': item.width, 'marginBlock': '14px' }"
        />
      </XhScrollAreaContent>
    </XhScrollAreaViewport>
    <XhScrollAreaScrollbar orientation="vertical">
      <XhScrollAreaTrack>
        <XhScrollAreaThumb />
      </XhScrollAreaTrack>
    </XhScrollAreaScrollbar>
  </XhScrollAreaRoot>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import {
  XhScrollAreaContent,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
} from "@xihan-ui/react";

const items = [
  { id: 1, tone: "brand", width: "76%" },
  { id: 2, tone: "info", width: "58%" },
  { id: 3, tone: "success", width: "84%" },
  { id: 4, tone: "warning", width: "66%" },
  { id: 5, tone: "danger", width: "72%" },
  { id: 6, tone: "neutral", width: "54%" },
  { id: 7, tone: "brand", width: "80%" },
  { id: 8, tone: "info", width: "62%" },
  { id: 9, tone: "success", width: "74%" },
  { id: 10, tone: "warning", width: "56%" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhScrollAreaRoot revealMode="always" aria-label="纵向滚动占位区块" style={{ blockSize: "180px", inlineSize: "min(360px, 100%)", borderRadius: "var(--xh-shape-surface)", background: "var(--xh-bg-subtle)" }}>
      <XhScrollAreaViewport>
        <XhScrollAreaContent style={{ padding: "12px 16px" }}>
          {items.map(item => (
            <span
              key={item.id}
              data-demo-block="line"
              data-tone={item.tone}
              style={{ "--xh-demo-block-inline-size": item.width, "marginBlock": "14px" } as CSSProperties}
            />
          ))}
        </XhScrollAreaContent>
      </XhScrollAreaViewport>
      <XhScrollAreaScrollbar orientation="vertical">
        <XhScrollAreaTrack>
          <XhScrollAreaThumb />
        </XhScrollAreaTrack>
      </XhScrollAreaScrollbar>
    </XhScrollAreaRoot>
  );
}
```

```html
<xh-scroll-area reveal-mode="always" aria-label="纵向滚动占位区块" style="display: contents">
  <div data-xh-part="root" style="block-size: 180px; inline-size: min(360px, 100%); border-radius: var(--xh-shape-surface); background: var(--xh-bg-subtle)">
    <div data-xh-part="viewport">
      <div data-xh-part="content" style="padding: 12px 16px">
        <span data-demo-block="line" data-tone="brand" style="--xh-demo-block-inline-size: 76%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="info" style="--xh-demo-block-inline-size: 58%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="success" style="--xh-demo-block-inline-size: 84%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="warning" style="--xh-demo-block-inline-size: 66%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="danger" style="--xh-demo-block-inline-size: 72%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="neutral" style="--xh-demo-block-inline-size: 54%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="brand" style="--xh-demo-block-inline-size: 80%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="info" style="--xh-demo-block-inline-size: 62%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="success" style="--xh-demo-block-inline-size: 74%; margin-block: 14px"></span>
        <span data-demo-block="line" data-tone="warning" style="--xh-demo-block-inline-size: 56%; margin-block: 14px"></span>
      </div>
    </div>
    <div data-xh-part="scrollbar" orientation="vertical"><div data-xh-part="track"><div data-xh-part="thumb"></div></div></div>
  </div>
</xh-scroll-area>
```

## 组件结构

加粗的是必需部件。

`data-scope="scroll-area"`：**`root`** · **`viewport`** · **`content`** · `scrollbar`

## 示例

### 滚动方向

orientation 决定组件管理哪条轴：缺省 both 两个方向都能滚，两条滚动条交会处由 corner 补齐；horizontal 只启用横向滚动

```vue
<script setup lang="ts">
import {
  XhScrollAreaContent,
  XhScrollAreaCorner,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
} from "@xihan-ui/vue";

const tones = ["brand", "info", "success", "warning", "danger", "neutral"] as const;
const rows = Array.from({ length: 10 }, (_, index) => ({ id: index + 1, tone: tones[index % tones.length] }));
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
    <XhScrollAreaRoot
      reveal-mode="always"
      aria-label="双轴滚动占位区块"
      style="block-size: 160px; inline-size: min(420px, 100%); border-radius: var(--xh-shape-surface); background: var(--xh-bg-subtle)"
    >
      <XhScrollAreaViewport>
        <XhScrollAreaContent style="padding: 12px 16px">
          <span
            v-for="row in rows"
            :key="row.id"
            data-demo-block="line"
            :data-tone="row.tone"
            style="--xh-demo-block-inline-size: 560px; margin-block: 14px"
          />
        </XhScrollAreaContent>
      </XhScrollAreaViewport>
      <XhScrollAreaScrollbar orientation="vertical">
        <XhScrollAreaTrack>
          <XhScrollAreaThumb />
        </XhScrollAreaTrack>
        <XhScrollAreaCorner />
      </XhScrollAreaScrollbar>
      <XhScrollAreaScrollbar orientation="horizontal">
        <XhScrollAreaTrack>
          <XhScrollAreaThumb />
        </XhScrollAreaTrack>
      </XhScrollAreaScrollbar>
    </XhScrollAreaRoot>

    <XhScrollAreaRoot
      orientation="horizontal"
      reveal-mode="always"
      style="block-size: 110px; inline-size: min(420px, 100%); border-radius: var(--xh-shape-surface)"
    >
      <XhScrollAreaViewport>
        <XhScrollAreaContent style="display: flex; gap: 10px; padding: 10px 12px">
          <div
            v-for="tone in tones"
            :key="tone"
            data-demo-block
            :data-tone="tone"
            style="
              flex: none;
              inline-size: 96px;
              block-size: 64px;
            "
          />
        </XhScrollAreaContent>
      </XhScrollAreaViewport>
      <XhScrollAreaScrollbar orientation="horizontal">
        <XhScrollAreaTrack>
          <XhScrollAreaThumb />
        </XhScrollAreaTrack>
      </XhScrollAreaScrollbar>
    </XhScrollAreaRoot>
  </div>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import {
  XhScrollAreaContent,
  XhScrollAreaCorner,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
} from "@xihan-ui/react";

const tones = ["brand", "info", "success", "warning", "danger", "neutral"] as const;
const rows = Array.from({ length: 10 }, (_, index) => ({ id: index + 1, tone: tones[index % tones.length] }));

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-6)" }}>
      <XhScrollAreaRoot
        revealMode="always"
        aria-label="双轴滚动占位区块"
        style={{ blockSize: "160px", inlineSize: "min(420px, 100%)", borderRadius: "var(--xh-shape-surface)", background: "var(--xh-bg-subtle)" }}
      >
        <XhScrollAreaViewport>
          <XhScrollAreaContent style={{ padding: "12px 16px" }}>
            {rows.map(row => (
              <span
                key={row.id}
                data-demo-block="line"
                data-tone={row.tone}
                style={{ "--xh-demo-block-inline-size": "560px", "marginBlock": "14px" } as CSSProperties}
              />
            ))}
          </XhScrollAreaContent>
        </XhScrollAreaViewport>
        <XhScrollAreaScrollbar orientation="vertical">
          <XhScrollAreaTrack>
            <XhScrollAreaThumb />
          </XhScrollAreaTrack>
          <XhScrollAreaCorner />
        </XhScrollAreaScrollbar>
        <XhScrollAreaScrollbar orientation="horizontal">
          <XhScrollAreaTrack>
            <XhScrollAreaThumb />
          </XhScrollAreaTrack>
        </XhScrollAreaScrollbar>
      </XhScrollAreaRoot>

      <XhScrollAreaRoot
        orientation="horizontal"
        revealMode="always"
        style={{ blockSize: "110px", inlineSize: "min(420px, 100%)", borderRadius: "var(--xh-shape-surface)" }}
      >
        <XhScrollAreaViewport>
          <XhScrollAreaContent style={{ display: "flex", gap: "10px", padding: "10px 12px" }}>
            {tones.map(tone => (
              <div
                key={tone}
                data-demo-block
                data-tone={tone}
                style={{
                  flex: "none",
                  inlineSize: "96px",
                  blockSize: "64px",
                }}
              />
            ))}
          </XhScrollAreaContent>
        </XhScrollAreaViewport>
        <XhScrollAreaScrollbar orientation="horizontal">
          <XhScrollAreaTrack>
            <XhScrollAreaThumb />
          </XhScrollAreaTrack>
        </XhScrollAreaScrollbar>
      </XhScrollAreaRoot>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
  <xh-scroll-area reveal-mode="always" aria-label="双轴滚动占位区块" style="display: contents">
    <div data-xh-part="root" style="block-size: 160px; inline-size: min(420px, 100%); border-radius: var(--xh-shape-surface); background: var(--xh-bg-subtle)">
      <div data-xh-part="viewport">
        <div data-xh-part="content" style="padding: 12px 16px">
          <span data-demo-block="line" data-tone="brand" style="--xh-demo-block-inline-size: 560px; margin-block: 14px"></span>
          <span data-demo-block="line" data-tone="info" style="--xh-demo-block-inline-size: 560px; margin-block: 14px"></span>
          <span data-demo-block="line" data-tone="success" style="--xh-demo-block-inline-size: 560px; margin-block: 14px"></span>
          <span data-demo-block="line" data-tone="warning" style="--xh-demo-block-inline-size: 560px; margin-block: 14px"></span>
          <span data-demo-block="line" data-tone="danger" style="--xh-demo-block-inline-size: 560px; margin-block: 14px"></span>
          <span data-demo-block="line" data-tone="neutral" style="--xh-demo-block-inline-size: 560px; margin-block: 14px"></span>
          <span data-demo-block="line" data-tone="brand" style="--xh-demo-block-inline-size: 560px; margin-block: 14px"></span>
          <span data-demo-block="line" data-tone="info" style="--xh-demo-block-inline-size: 560px; margin-block: 14px"></span>
        </div>
      </div>
      <div data-xh-part="scrollbar" orientation="vertical"><div data-xh-part="track"><div data-xh-part="thumb"></div></div><div data-xh-part="corner"></div></div>
      <div data-xh-part="scrollbar" orientation="horizontal"><div data-xh-part="track"><div data-xh-part="thumb"></div></div></div>
    </div>
  </xh-scroll-area>

  <xh-scroll-area id="scroll-area-horizontal" orientation="horizontal" reveal-mode="always" style="display: contents">
    <div data-xh-part="root" style="block-size: 110px; inline-size: min(420px, 100%); border-radius: var(--xh-shape-surface)">
      <div data-xh-part="viewport"><div data-xh-part="content" style="display: flex; gap: 10px; padding: 10px 12px"><div data-demo-block data-tone="brand" style="flex: none; inline-size: 96px; block-size: 64px"></div><div data-demo-block data-tone="info" style="flex: none; inline-size: 96px; block-size: 64px"></div><div data-demo-block data-tone="success" style="flex: none; inline-size: 96px; block-size: 64px"></div><div data-demo-block data-tone="warning" style="flex: none; inline-size: 96px; block-size: 64px"></div><div data-demo-block data-tone="danger" style="flex: none; inline-size: 96px; block-size: 64px"></div><div data-demo-block data-tone="neutral" style="flex: none; inline-size: 96px; block-size: 64px"></div></div></div>
      <div data-xh-part="scrollbar" orientation="horizontal"><div data-xh-part="track"><div data-xh-part="thumb"></div></div></div>
    </div>
  </xh-scroll-area>
</div>
```

### 边缘渐隐

提示还有更多内容

```vue
<script setup lang="ts">
import {
  XhScrollAreaContent,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
} from "@xihan-ui/vue";

const tones = ["brand", "info", "success", "warning", "danger", "neutral"] as const;
const rows = Array.from({ length: 12 }, (_, index) => ({ id: index + 1, tone: tones[index % tones.length], width: `${56 + (index % 4) * 8}%` }));
</script>

<template>
  <XhScrollAreaRoot
    variant="fade"
    size="lg"
    style="block-size: 180px; inline-size: min(320px, 100%); border-radius: var(--xh-shape-surface); background: var(--xh-bg-subtle)"
  >
    <XhScrollAreaViewport>
      <XhScrollAreaContent style="padding: 12px 16px">
        <span v-for="row in rows" :key="row.id" data-demo-block="line" :data-tone="row.tone" :style="{ '--xh-demo-block-inline-size': row.width, 'marginBlock': '15px' }" />
      </XhScrollAreaContent>
    </XhScrollAreaViewport>
    <XhScrollAreaScrollbar orientation="vertical">
      <XhScrollAreaTrack>
        <XhScrollAreaThumb />
      </XhScrollAreaTrack>
    </XhScrollAreaScrollbar>
  </XhScrollAreaRoot>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import {
  XhScrollAreaContent,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
} from "@xihan-ui/react";

const tones = ["brand", "info", "success", "warning", "danger", "neutral"] as const;
const rows = Array.from({ length: 12 }, (_, index) => ({ id: index + 1, tone: tones[index % tones.length], width: `${56 + (index % 4) * 8}%` }));

export default function Demo(): ReactNode {
  return (
    <XhScrollAreaRoot
      variant="fade"
      size="lg"
      style={{ blockSize: "180px", inlineSize: "min(320px, 100%)", borderRadius: "var(--xh-shape-surface)", background: "var(--xh-bg-subtle)" }}
    >
      <XhScrollAreaViewport>
        <XhScrollAreaContent style={{ padding: "12px 16px" }}>
          {rows.map(row => (
            <span key={row.id} data-demo-block="line" data-tone={row.tone} style={{ "--xh-demo-block-inline-size": row.width, "marginBlock": "15px" } as CSSProperties} />
          ))}
        </XhScrollAreaContent>
      </XhScrollAreaViewport>
      <XhScrollAreaScrollbar orientation="vertical">
        <XhScrollAreaTrack>
          <XhScrollAreaThumb />
        </XhScrollAreaTrack>
      </XhScrollAreaScrollbar>
    </XhScrollAreaRoot>
  );
}
```

```html
<xh-scroll-area variant="fade" size="lg" style="display: contents">
  <div data-xh-part="root" style="block-size: 180px; inline-size: min(320px, 100%); border-radius: var(--xh-shape-surface); background: var(--xh-bg-subtle)">
    <div data-xh-part="viewport">
      <div data-xh-part="content" style="padding: 12px 16px">
        <span data-demo-block="line" data-tone="brand" style="--xh-demo-block-inline-size: 56%; margin-block: 15px"></span><span data-demo-block="line" data-tone="info" style="--xh-demo-block-inline-size: 64%; margin-block: 15px"></span><span data-demo-block="line" data-tone="success" style="--xh-demo-block-inline-size: 72%; margin-block: 15px"></span><span data-demo-block="line" data-tone="warning" style="--xh-demo-block-inline-size: 80%; margin-block: 15px"></span>
        <span data-demo-block="line" data-tone="danger" style="--xh-demo-block-inline-size: 56%; margin-block: 15px"></span><span data-demo-block="line" data-tone="neutral" style="--xh-demo-block-inline-size: 64%; margin-block: 15px"></span><span data-demo-block="line" data-tone="brand" style="--xh-demo-block-inline-size: 72%; margin-block: 15px"></span><span data-demo-block="line" data-tone="info" style="--xh-demo-block-inline-size: 80%; margin-block: 15px"></span>
        <span data-demo-block="line" data-tone="success" style="--xh-demo-block-inline-size: 56%; margin-block: 15px"></span><span data-demo-block="line" data-tone="warning" style="--xh-demo-block-inline-size: 64%; margin-block: 15px"></span><span data-demo-block="line" data-tone="danger" style="--xh-demo-block-inline-size: 72%; margin-block: 15px"></span><span data-demo-block="line" data-tone="neutral" style="--xh-demo-block-inline-size: 80%; margin-block: 15px"></span>
      </div>
    </div>
    <div data-xh-part="scrollbar" orientation="vertical"><div data-xh-part="track"><div data-xh-part="thumb"></div></div></div>
  </div>
</xh-scroll-area>
```

### 命令式滚动与到底通知

scrollTo 滚动视口，reach-end 在滚到底那一下通知一次，常用来提示或续载

```vue
<script setup lang="ts">
import type { ScrollAreaScrollDetails } from "@xihan-ui/headless";
import {
  XhButton,
  XhScrollAreaContent,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
} from "@xihan-ui/vue";
import { ref } from "vue";

const rows = Array.from({ length: 20 }, (_, i) => `第 ${i + 1} 条记录`);
const status = ref("往下滚到底看看");

function onReachEnd(details: ScrollAreaScrollDetails): void {
  if (details.orientation === "vertical")
    status.value = "已经到底了";
}
</script>

<template>
  <div style="display: grid; gap: 12px; justify-items: start; inline-size: min(360px, 100%)">
    <XhScrollAreaRoot
      v-slot="{ scrollTo }"
      reveal-mode="always"
      aria-label="记录列表"
      style="block-size: 180px; inline-size: 100%; border-radius: var(--xh-shape-surface); background: var(--xh-bg-subtle)"
      @reach-end="onReachEnd"
    >
      <XhScrollAreaViewport>
        <XhScrollAreaContent style="padding: 8px 16px">
          <p v-for="row in rows" :key="row" style="margin: 8px 0">{{ row }}</p>
        </XhScrollAreaContent>
      </XhScrollAreaViewport>
      <XhScrollAreaScrollbar orientation="vertical">
        <XhScrollAreaTrack>
          <XhScrollAreaThumb />
        </XhScrollAreaTrack>
      </XhScrollAreaScrollbar>
      <div style="position: absolute; inset-block-end: 8px; inset-inline-end: 20px">
        <XhButton size="sm" variant="outline" @click="scrollTo({ top: 0, behavior: 'smooth' }); status = '往下滚到底看看'">
          回到顶部
        </XhButton>
      </div>
    </XhScrollAreaRoot>
    <span aria-live="polite">{{ status }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhScrollAreaContent,
  XhScrollAreaRoot,
  XhScrollAreaScrollbar,
  XhScrollAreaThumb,
  XhScrollAreaTrack,
  XhScrollAreaViewport,
} from "@xihan-ui/react";
import { useState } from "react";

const rows = Array.from({ length: 20 }, (_, i) => `第 ${i + 1} 条记录`);

export default function Demo(): ReactNode {
  const [status, setStatus] = useState("往下滚到底看看");

  return (
    <div style={{ display: "grid", gap: 12, justifyItems: "start", inlineSize: "min(360px, 100%)" }}>
      <XhScrollAreaRoot
        revealMode="always"
        aria-label="记录列表"
        style={{ blockSize: 180, inlineSize: "100%", borderRadius: "var(--xh-shape-surface)", background: "var(--xh-bg-subtle)" }}
        onReachEnd={(details) => {
          if (details.orientation === "vertical")
            setStatus("已经到底了");
        }}
      >
        {({ scrollTo }) => (
          <>
            <XhScrollAreaViewport>
              <XhScrollAreaContent style={{ padding: "8px 16px" }}>
                {rows.map(row => <p key={row} style={{ margin: "8px 0" }}>{row}</p>)}
              </XhScrollAreaContent>
            </XhScrollAreaViewport>
            <XhScrollAreaScrollbar orientation="vertical">
              <XhScrollAreaTrack>
                <XhScrollAreaThumb />
              </XhScrollAreaTrack>
            </XhScrollAreaScrollbar>
            <div style={{ position: "absolute", insetBlockEnd: 8, insetInlineEnd: 20 }}>
              <XhButton
                size="sm"
                variant="outline"
                onClick={() => {
                  scrollTo({ top: 0, behavior: "smooth" });
                  setStatus("往下滚到底看看");
                }}
              >
                回到顶部
              </XhButton>
            </div>
          </>
        )}
      </XhScrollAreaRoot>
      <span aria-live="polite">{status}</span>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 12px; justify-items: start; inline-size: min(360px, 100%)">
  <xh-scroll-area id="scroll-area-scroll-to" reveal-mode="always" aria-label="记录列表" style="display: contents">
    <div data-xh-part="root" style="block-size: 180px; inline-size: 100%; border-radius: var(--xh-shape-surface); background: var(--xh-bg-subtle)">
      <div data-xh-part="viewport">
        <div data-xh-part="content" style="padding: 8px 16px"></div>
      </div>
      <div data-xh-part="scrollbar" orientation="vertical"><div data-xh-part="track"><div data-xh-part="thumb"></div></div></div>
      <div style="position: absolute; inset-block-end: 8px; inset-inline-end: 20px">
        <xh-button id="scroll-area-scroll-to-top" size="sm" variant="outline">
          <button data-xh-part="root">回到顶部</button>
        </xh-button>
      </div>
    </div>
  </xh-scroll-area>
  <span id="scroll-area-scroll-to-status" aria-live="polite">往下滚到底看看</span>
</div>

<script type="module">
  const area = document.getElementById("scroll-area-scroll-to");
  const status = document.getElementById("scroll-area-scroll-to-status");
  const content = area.querySelector('[data-xh-part="content"]');

  for (let i = 1; i <= 20; i++) {
    const row = document.createElement("p");
    row.style.margin = "8px 0";
    row.textContent = `第 ${i} 条记录`;
    content.append(row);
  }

  // 元素的 scrollTo 滚的是 viewport，参数与原生同形
  document.getElementById("scroll-area-scroll-to-top").addEventListener("click", () => {
    area.scrollTo({ top: 0, behavior: "smooth" });
    status.textContent = "往下滚到底看看";
  });

  area.addEventListener("reach-end", (event) => {
    if (event.detail.orientation === "vertical")
      status.textContent = "已经到底了";
  });
</script>
```

## 设计指引

### 何时使用

- 统一不同平台的滚动区域样式。
- 控制滚动条的方向和显示时机。

### 何时不用

- 整页滚动交给浏览器。
- 大量列表数据使用[虚拟滚动](./virtualizer)。
- 滚动加载使用[无限滚动](./infinite-scroll)。

### 相近组件

- [滚动条](./scrollbar)：只给一个已有的滚动容器补上自绘的轨道与滑块，不提供视口，也不给容器加 Tab 位，而滚动区域连视口、内容层一起提供；滚动容器已经在、只差一套统一的滚动条时选它。
- [虚拟滚动](./virtualizer)：只挂载视口附近的条目，总长按估算的条目尺寸撑出来，而滚动区域里的内容全部挂在 DOM 里；条目上千、DOM 节点成了瓶颈时选它。
- [无限滚动](./infinite-scroll)：在内容末尾放一个哨兵，滚到附近时请求下一批，也可以换成「加载更多」按钮，而滚动区域只管滚动、不管取数；内容要边滚边加载时选它。

### 特性

- `fade` 形态在可滚动边缘显示渐隐提示。
- `scrollTo` 滚动视口，参数与原生 `Element.scrollTo` 的对象形式同形；`smooth` 在减弱动效下即刻到位。Vue 从组件实例与默认插槽取，React 从函数式 children 取，Web Components 直接调元素的 `scrollTo`。
- `scroll-change` 与 `reach-end` 都不与原生 `scroll` 同名，不会冒泡进祖先的滚动监听。

### 组合

- 可用于[分栏](./splitter)、[对话框](./dialog)、[菜单](./menu)和[表格](./table)。

### 最佳实践

- 根节点应设置明确高度。
- 内容可滚动时提供渐隐边缘或可见滚动条提示。

### 反模式

- 不要嵌套过多滚动区域。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-scroll-area>` |
| Vue / React 组件 | `XhScrollAreaContent` `XhScrollAreaCorner` `XhScrollAreaRoot` `XhScrollAreaScrollbar` `XhScrollAreaThumb` `XhScrollAreaTrack` `XhScrollAreaViewport` |
| Vue 组合式函数 | `useScrollArea` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/scroll-area.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `dir` | `Direction` |  | 排版方向，默认随文档。只影响横轴：RTL 下滚动量的正负、指针位移的方向都要翻转。 必须显式提供：组件不读取计算样式，无法感知从 RTL 祖先继承的方向。 |
| `forceVisible` | `boolean` |  | 触屏（粗指针）上也绘制自绘滚动条，默认 false：默认交给原生滚动。 |
| `hideDelay` | `number` |  | 收起前的等待毫秒（revealMode 为 scroll / hover / scroll-hover 时生效），默认 600。 |
| `onReachEnd` | `(details: ScrollAreaScrollDetails) => void` |  | 某条轴滚到了末端：只在跨过末端那一下通知，停在末端不重复；内容不溢出时不通知。 |
| `onScrollChange` | `(details: ScrollAreaScrollDetails) => void` |  | 某条轴的滚动量变了（滚轮、键盘、拖动与命令式滚动都算），按轴分别通知。 |
| `orientation` | `ScrollAreaOrientation` |  | 归本组件管理的轴，默认 both。 |
| `revealMode` | `ScrollbarRevealMode` |  | 滚动条显示的时机，默认 scroll-hover。 |
| `size` | `Size` |  | 尺寸：sm / md / lg，影响滚动条厚度，也是边缘渐隐的带宽。 |
| `variant` | `ScrollAreaVariant` |  | 形态：plain / fade，默认 plain。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `scroll-change` | `ScrollAreaScrollDetails` | 某条轴的滚动量变了，按轴分别派发；detail 为 `{ orientation, offset, max }` |
| `reach-end` | `ScrollAreaScrollDetails` | 某条轴滚到了末端，只在跨过末端那一下派发；detail 为 `{ orientation, offset, max }` |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhScrollAreaRoot` | `default` | `ScrollAreaRootSlotProps` |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhScrollAreaRoot` | `children` | `SlotChildren<ScrollAreaRootSlotProps>` |  |  |
| `XhScrollAreaScrollbar` | `orientation` | `Orientation` |  | 该滚动条管理哪条轴。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `scrollbar` | 'visible' \| 'hidden' |
| `corner` | 'visible' \| 'hidden' |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `revealMode` | `ScrollbarRevealMode` |  |
| `orientation` | `ScrollAreaOrientation` |  |
| `vertical` | `ScrollAreaAxisState` |  |
| `horizontal` | `ScrollAreaAxisState` |  |
| `draggingAxis` | `Orientation \| null` | 正被拖动的轴；未拖动时为 null。 |
| `cornerVisible` | `boolean` | 右下角补丁是否应显示：两条滚动条同时在场才有它的位置。 |
| `scrollTo` | `(options: ScrollAreaScrollToOptions) => void` | 滚动视口，与原生 Element.scrollTo 的对象形式同形；视口还没挂上时什么也不做。 |
| `getRootProps` | `() => T['element']` |  |
| `getViewportProps` | `() => T['element']` |  |
| `getContentProps` | `() => T['element']` |  |
| `getScrollbarProps` | `(props: ScrollAreaScrollbarProps) => T['element']` | 某条轴的滚动条挂载点，同时充当该 scrollbar 的根节点。 |
| `getTrackProps` | `(props: ScrollAreaScrollbarProps) => T['element']` |  |
| `getThumbProps` | `(props: ScrollAreaScrollbarProps) => T['element']` |  |
| `getCornerProps` | `() => T['element']` | 交叉口补丁，写在竖条的挂载点中；只有两条都在场时才显示。 |

## 无障碍

### 交互模式

WAI-ARIA APG 没有与之对应的组件模式，键盘要求以 [WCAG 2.1 技术 G202（所有功能都能用键盘操作）](https://www.w3.org/WAI/WCAG21/Techniques/general/G202)为准。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | 焦点走到滚动区 | 视口带 tabindex=0，键盘用户能停在滚动区上；组件只在这一处动过 Tab 序列 |
| `PageUp` / `PageDown` | focus in viewport | 按视口高度翻页滚动；组件不监听、不拦截 |
| `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` | focus in viewport | 逐行/逐列滚动；组件不监听、不拦截 |
| `Home` / `End` | focus in viewport | 滚到内容两端；组件不监听、不拦截 |
| `Space` / `Shift+Space` | focus in viewport | 整屏翻页；组件不监听、不拦截 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `scrollbar` | `aria-hidden` | 'true' |

## 样式参考

### 皮肤

`@xihan-ui/styles/scroll-area.css` 按 `[data-scope="scroll-area"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-scroll-area` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-dragging` | ''（条件成立时才出现） |
| `root` | `data-orientation` | 'horizontal' \| 'vertical' \| 'both'（条件成立时才出现） |
| `root` | `data-reveal-mode` | 'auto' \| 'always' \| 'scroll' \| 'hover' \| 'scroll-hover'（条件成立时才出现） |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `root` | `data-variant` | 'plain' \| 'fade'（条件成立时才出现） |
| `viewport` | `data-at-max-horizontal` | ''（条件成立时才出现） |
| `viewport` | `data-at-max-vertical` | ''（条件成立时才出现） |
| `viewport` | `data-at-min-horizontal` | ''（条件成立时才出现） |
| `viewport` | `data-at-min-vertical` | ''（条件成立时才出现） |
| `viewport` | `data-lane-horizontal` | ''（条件成立时才出现） |
| `viewport` | `data-lane-vertical` | ''（条件成立时才出现） |
| `viewport` | `data-native` | ''（条件成立时才出现） |
| `viewport` | `data-orientation` | 'horizontal' \| 'vertical' \| 'both'（条件成立时才出现） |
| `viewport` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `viewport` | `data-variant` | 'plain' \| 'fade'（条件成立时才出现） |
| `content` | `data-orientation` | 'horizontal' \| 'vertical' \| 'both'（条件成立时才出现） |
| `scrollbar` | `data-dragging` | ''（条件成立时才出现） |
| `scrollbar` | `data-gutter` | ''（条件成立时才出现） |
| `scrollbar` | `data-native` | ''（条件成立时才出现） |
| `scrollbar` | `data-orientation` | 'horizontal' \| 'vertical' |
| `scrollbar` | `data-reveal-mode` | 'auto' \| 'always' \| 'scroll' \| 'hover' \| 'scroll-hover'（条件成立时才出现） |
| `scrollbar` | `data-scrolling` | ''（条件成立时才出现） |
| `scrollbar` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `scrollbar` | `data-state` | 'visible' \| 'hidden' |
| `corner` | `data-state` | 'visible' \| 'hidden' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-scroll-area-fade-size` | `viewport` | `-webkit-mask-image`<br>`mask-image` | `at-max-horizontal`<br>`at-max-vertical`<br>`at-min-horizontal`<br>`at-min-vertical`<br>`not([data-at-max-horizontal])`<br>`not([data-at-max-vertical])`<br>`not([data-at-min-horizontal])`<br>`not([data-at-min-vertical])`<br>`size=lg`<br>`size=sm`<br>`variant=fade` | `--xh-space-4`<br>`--xh-space-6`<br>`--xh-space-8` | scroll-area 的 viewport 部件 -webkit-mask-image、mask-image 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态 · 出现（见[动效规范](../design/motion#角色)）。

`opacity` · `visibility` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；另有按 `dir` 分支的规则。
