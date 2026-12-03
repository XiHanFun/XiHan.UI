来源：https://ui.docs.xihanfun.com/components/progress

# Progress 进度条

表示一件事的完成程度，或一个量在已知区间里的位置。线形、环形与仪表盘三种形态；量加上分段、目标与刻度，就是仪表盘与子弹图。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/progress" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/progress.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/progress" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/progress" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/progress.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

value 与 max 共同决定百分比

```vue
<script setup lang="ts">
import { XhProgress } from "@xihan-ui/vue";
</script>

<template>
  <div style="width: 100%; display: grid; gap: 12px">
    <XhProgress :value="30" />
    <XhProgress :value="72" />
    <XhProgress :value="3" :max="4" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", display: "grid", gap: "12px" }}>
      <XhProgress value={30} />
      <XhProgress value={72} />
      <XhProgress value={3} max={4} />
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: 12px">
  <xh-progress value="30">
    <div data-xh-part="root">
      <div data-xh-part="track">
        <div data-xh-part="range"></div>
      </div>
    </div>
  </xh-progress>

  <xh-progress value="72">
    <div data-xh-part="root">
      <div data-xh-part="track">
        <div data-xh-part="range"></div>
      </div>
    </div>
  </xh-progress>

  <xh-progress value="3" max="4">
    <div data-xh-part="root">
      <div data-xh-part="track">
        <div data-xh-part="range"></div>
      </div>
    </div>
  </xh-progress>
</div>
```

## 组件结构

加粗的是必需部件。

`data-scope="progress"`：**`root`** · `canvas` · `track` · `range` · `buffer` · `label` · `threshold` · `target` · `scale` · `scale-tick` · `scale-label` · `needle`

## 示例

### 配文字说明

进度条自身只绘制轨道与进度，百分比文字由使用者放置

```vue
<script setup lang="ts">
import { XhButton, XhProgress } from "@xihan-ui/vue";
import { ref } from "vue";

const value = ref(64);
</script>

<template>
  <div style="width: 100%; display: grid; gap: 8px">
    <div style="display: flex; justify-content: space-between">
      <span>上传中</span>
      <span>{{ value }}%</span>
    </div>
    <XhProgress :value="value" />
    <div style="display: flex; gap: 8px">
      <XhButton size="sm" variant="outline" @click="value = Math.max(0, value - 10)">-10</XhButton>
      <XhButton size="sm" variant="outline" @click="value = Math.min(100, value + 10)">+10</XhButton>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhProgress } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [value, setValue] = useState(64);

  return (
    <div style={{ width: "100%", display: "grid", gap: "8px" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>上传中</span>
        <span>{`${value}%`}</span>
      </div>
      <XhProgress value={value} />
      <div style={{ display: "flex", gap: "8px" }}>
        <XhButton size="sm" variant="outline" onClick={() => setValue(v => Math.max(0, v - 10))}>-10</XhButton>
        <XhButton size="sm" variant="outline" onClick={() => setValue(v => Math.min(100, v + 10))}>+10</XhButton>
      </div>
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: 8px">
  <div style="display: flex; justify-content: space-between">
    <span>上传中</span>
    <span id="progress-labelled-text">64%</span>
  </div>
  <xh-progress id="progress-labelled" value="64">
    <div data-xh-part="root">
      <div data-xh-part="track">
        <div data-xh-part="range"></div>
      </div>
    </div>
  </xh-progress>
  <div style="display: flex; gap: 8px">
    <xh-button size="sm" variant="outline">
      <button data-xh-part="root" id="progress-labelled-dec">-10</button>
    </xh-button>
    <xh-button size="sm" variant="outline">
      <button data-xh-part="root" id="progress-labelled-inc">+10</button>
    </xh-button>
  </div>
</div>

<script type="module">
  // 进度值与文字由使用者一起改
  const progress = document.getElementById("progress-labelled");
  const text = document.getElementById("progress-labelled-text");
  let value = 64;

  function set(next) {
    value = Math.min(100, Math.max(0, next));
    progress.setAttribute("value", value);
    text.textContent = `${value}%`;
  }

  document
    .getElementById("progress-labelled-dec")
    .addEventListener("click", () => set(value - 10));
  document
    .getElementById("progress-labelled-inc")
    .addEventListener("click", () => set(value + 10));
</script>
```

### 语气与尺寸

tone 决定进度段用哪族颜色，不写时沿用品牌色；size 只改变轨道厚度，不写即默认中档

```vue
<script setup lang="ts">
import { XhProgress } from "@xihan-ui/vue";

const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;
</script>

<template>
  <div style="width: 100%; display: grid; gap: var(--xh-space-6)">
    <div style="display: grid; gap: var(--xh-space-3)">
      <div v-for="t in tones" :key="t" style="display: flex; gap: var(--xh-space-3); align-items: center">
        <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">{{ t }}</span>
        <XhProgress :value="65" :tone="t" style="flex: 1" />
      </div>
    </div>

    <div style="display: grid; gap: var(--xh-space-4)">
      <div style="display: flex; gap: var(--xh-space-3); align-items: center">
        <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">sm</span>
        <XhProgress :value="65" size="sm" style="flex: 1" />
      </div>
      <div style="display: flex; gap: var(--xh-space-3); align-items: center">
        <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">缺省</span>
        <XhProgress :value="65" style="flex: 1" />
      </div>
      <div style="display: flex; gap: var(--xh-space-3); align-items: center">
        <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">lg</span>
        <XhProgress :value="65" size="lg" style="flex: 1" />
      </div>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;

const labelStyle = { minWidth: "64px", fontSize: "var(--xh-text-caption-size)", color: "var(--xh-fg-muted)" };
const rowStyle = { display: "flex", gap: "var(--xh-space-3)", alignItems: "center" };

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", display: "grid", gap: "var(--xh-space-6)" }}>
      <div style={{ display: "grid", gap: "var(--xh-space-3)" }}>
        {tones.map(t => (
          <div key={t} style={rowStyle}>
            <span style={labelStyle}>{t}</span>
            <XhProgress value={65} tone={t} style={{ flex: 1 }} />
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gap: "var(--xh-space-4)" }}>
        <div style={rowStyle}>
          <span style={labelStyle}>sm</span>
          <XhProgress value={65} size="sm" style={{ flex: 1 }} />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>缺省</span>
          <XhProgress value={65} style={{ flex: 1 }} />
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>lg</span>
          <XhProgress value={65} size="lg" style={{ flex: 1 }} />
        </div>
      </div>
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: var(--xh-space-6)">
  <div style="display: grid; gap: var(--xh-space-3)">
    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">brand</span>
      <xh-progress value="65" tone="brand" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>

    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">neutral</span>
      <xh-progress value="65" tone="neutral" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>

    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">success</span>
      <xh-progress value="65" tone="success" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>

    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">warning</span>
      <xh-progress value="65" tone="warning" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>

    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">danger</span>
      <xh-progress value="65" tone="danger" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>

    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">info</span>
      <xh-progress value="65" tone="info" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>
  </div>

  <div style="display: grid; gap: var(--xh-space-4)">
    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">sm</span>
      <xh-progress value="65" size="sm" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>

    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">缺省</span>
      <xh-progress value="65" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>

    <div style="display: flex; gap: var(--xh-space-3); align-items: center">
      <span style="min-width: 64px; font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">lg</span>
      <xh-progress value="65" size="lg" style="flex: 1">
        <div data-xh-part="root">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
        </div>
      </xh-progress>
    </div>
  </div>
</div>
```

### 环形

variant="circle" 把同一份进度绘制为环，尺寸档改变的是直径

```vue
<script setup lang="ts">
import { XhProgress } from "@xihan-ui/vue";
</script>

<template>
  <div style="display: flex; align-items: center; gap: 24px; flex-wrap: wrap">
    <XhProgress variant="circle" :value="30" size="sm" />
    <XhProgress variant="circle" :value="72" />
    <XhProgress variant="circle" :value="100" size="lg" tone="success" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "24px", flexWrap: "wrap" }}>
      <XhProgress variant="circle" value={30} size="sm" />
      <XhProgress variant="circle" value={72} />
      <XhProgress variant="circle" value={100} size="lg" tone="success" />
    </div>
  );
}
```

```html
<div style="display: flex; align-items: center; gap: 24px; flex-wrap: wrap">
  <xh-progress variant="circle" value="30" size="sm">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
    </div>
  </xh-progress>

  <xh-progress variant="circle" value="72">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
    </div>
  </xh-progress>

  <xh-progress variant="circle" value="100" size="lg" tone="success">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
    </div>
  </xh-progress>
</div>
```

### 缺口

variant="dashboard" 在环上留一个缺口，gapDegree 与 gapPosition 决定缺口大小与朝向

```vue
<script setup lang="ts">
import { XhProgress } from "@xihan-ui/vue";
</script>

<template>
  <div style="display: flex; align-items: center; gap: 24px; flex-wrap: wrap">
    <XhProgress variant="dashboard" :value="64" />
    <XhProgress variant="dashboard" :value="64" :gap-degree="140" />
    <XhProgress variant="dashboard" :value="64" gap-position="top" tone="warning" />
    <XhProgress variant="dashboard" :value="64" gap-position="left" :gap-degree="40" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "24px", flexWrap: "wrap" }}>
      <XhProgress variant="dashboard" value={64} />
      <XhProgress variant="dashboard" value={64} gapDegree={140} />
      <XhProgress variant="dashboard" value={64} gapPosition="top" tone="warning" />
      <XhProgress variant="dashboard" value={64} gapPosition="left" gapDegree={40} />
    </div>
  );
}
```

```html
<div style="display: flex; align-items: center; gap: 24px; flex-wrap: wrap">
  <xh-progress variant="dashboard" value="64">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
    </div>
  </xh-progress>

  <xh-progress variant="dashboard" value="64" gap-degree="140">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
    </div>
  </xh-progress>

  <xh-progress variant="dashboard" value="64" gap-position="top" tone="warning">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
    </div>
  </xh-progress>

  <xh-progress variant="dashboard" value="64" gap-position="left" gap-degree="40">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
    </div>
  </xh-progress>
</div>
```

### 环心文字

组件只负责把内容放置到环心，写什么由使用者决定

```vue
<script setup lang="ts">
import { CheckIcon } from "@xihan-ui/icons";
import { XhIcon, XhProgress } from "@xihan-ui/vue";
</script>

<template>
  <div style="display: flex; align-items: center; gap: 24px; flex-wrap: wrap">
    <XhProgress variant="circle" :value="72">
      <strong style="font-size: 20px">72%</strong>
    </XhProgress>

    <!-- 进度不是百分比时补一句 value-text：读屏念到的要和眼睛看到的一致 -->
    <XhProgress variant="circle" :value="3" :max="8" value-text="第 3 步，共 8 步">
      <span>3 / 8</span>
    </XhProgress>

    <XhProgress variant="circle" :value="100" tone="success">
      <span style="font-size: 24px"><XhIcon :icon="CheckIcon" /></span>
    </XhProgress>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { CheckIcon } from "@xihan-ui/icons";
import { XhIcon, XhProgress } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "24px", flexWrap: "wrap" }}>
      <XhProgress variant="circle" value={72}>
        <strong style={{ fontSize: "20px" }}>72%</strong>
      </XhProgress>

      {/* 进度不是百分比时补一句 value-text：读屏念到的要和眼睛看到的一致 */}
      <XhProgress variant="circle" value={3} max={8} valueText="第 3 步，共 8 步">
        <span>3 / 8</span>
      </XhProgress>

      <XhProgress variant="circle" value={100} tone="success">
        <span style={{ fontSize: "24px" }}><XhIcon icon={CheckIcon} /></span>
      </XhProgress>
    </div>
  );
}
```

```html
<div style="display: flex; align-items: center; gap: 24px; flex-wrap: wrap">
  <xh-progress variant="circle" value="72">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
      <div data-xh-part="label">
        <strong style="font-size: 20px">72%</strong>
      </div>
    </div>
  </xh-progress>

  <!-- 进度不是百分比时补一句 value-text：读屏念到的要和眼睛看到的一致 -->
  <xh-progress variant="circle" value="3" max="8" value-text="第 3 步，共 8 步">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
      <div data-xh-part="label">
        <span>3 / 8</span>
      </div>
    </div>
  </xh-progress>

  <xh-progress variant="circle" value="100" tone="success">
    <div data-xh-part="root">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
      <div data-xh-part="label">
        <span style="font-size: 24px"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5L9.5 18L20 6"/></svg></span>
      </div>
    </div>
  </xh-progress>
</div>
```

### 自定义外观

轨道色、进度段色、轨道厚度与环的直径、端点各是一个组件令牌，纯色与渐变都可以使用；环的线宽经 strokeWidth：它改变的是几何，半径随之向内收缩

```vue
<script setup lang="ts">
import { XhProgress } from "@xihan-ui/vue";
</script>

<template>
  <div style="width: 100%; display: grid; gap: var(--xh-space-6)">
    <div style="display: grid; gap: var(--xh-space-4)">
      <!-- 进度段与轨道各换一个颜色，语气档之外的配色写在这里 -->
      <XhProgress
        :value="45"
        style="--xh-progress-range: #f0a020; --xh-progress-track: rgba(240, 160, 32, 0.2)"
      />

      <!-- 进度段接的是 background，写渐变一样成立 -->
      <XhProgress
        :value="80"
        style="--xh-progress-range: linear-gradient(90deg, #22d3ee, #2563eb)"
      />

      <!-- 厚度是单独一个令牌，三个尺寸档之外的数值直接写死 -->
      <XhProgress :value="60" style="--xh-progress-thickness: 14px" />
    </div>

    <div style="display: flex; align-items: center; gap: var(--xh-space-6); flex-wrap: wrap">
      <!-- 线宽是 prop：半径要跟着它变，算在几何里而不是皮肤里 -->
      <XhProgress variant="circle" :value="64" :stroke-width="2" />
      <XhProgress variant="circle" :value="64" :stroke-width="14" />

      <!-- 直径、底槽色与端点形状走令牌 -->
      <XhProgress
        variant="circle"
        :value="64"
        style="
          --xh-progress-size: 140px;
          --xh-progress-track: #e9d5ff;
          --xh-progress-range: #7c3aed;
          --xh-progress-linecap: butt;
        "
      />
    </div>
  </div>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

// 进度段与轨道各换一个颜色，语气档之外的配色写在这里
const amber = {
  "--xh-progress-range": "#f0a020",
  "--xh-progress-track": "rgba(240, 160, 32, 0.2)",
} as CSSProperties;

// 进度段接的是 background，写渐变一样成立
const gradient = {
  "--xh-progress-range": "linear-gradient(90deg, #22d3ee, #2563eb)",
} as CSSProperties;

// 厚度是单独一个令牌，三个尺寸档之外的数值直接写死
const thick = { "--xh-progress-thickness": "14px" } as CSSProperties;

// 直径、底槽色与端点形状走令牌
const violet = {
  "--xh-progress-size": "140px",
  "--xh-progress-track": "#e9d5ff",
  "--xh-progress-range": "#7c3aed",
  "--xh-progress-linecap": "butt",
} as CSSProperties;

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", display: "grid", gap: "var(--xh-space-6)" }}>
      <div style={{ display: "grid", gap: "var(--xh-space-4)" }}>
        <XhProgress value={45} style={amber} />
        <XhProgress value={80} style={gradient} />
        <XhProgress value={60} style={thick} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "var(--xh-space-6)", flexWrap: "wrap" }}>
        {/* 线宽是 prop：半径要跟着它变，算在几何里而不是皮肤里 */}
        <XhProgress variant="circle" value={64} strokeWidth={2} />
        <XhProgress variant="circle" value={64} strokeWidth={14} />

        <XhProgress variant="circle" value={64} style={violet} />
      </div>
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: var(--xh-space-6)">
  <div style="display: grid; gap: var(--xh-space-4)">
    <!-- 进度段与轨道各换一个颜色，语气档之外的配色写在这里 -->
    <xh-progress value="45">
      <div
        data-xh-part="root"
        style="--xh-progress-range: #f0a020; --xh-progress-track: rgba(240, 160, 32, 0.2)"
      >
        <div data-xh-part="track">
          <div data-xh-part="range"></div>
        </div>
      </div>
    </xh-progress>

    <!-- 进度段接的是 background，写渐变一样成立 -->
    <xh-progress value="80">
      <div
        data-xh-part="root"
        style="--xh-progress-range: linear-gradient(90deg, #22d3ee, #2563eb)"
      >
        <div data-xh-part="track">
          <div data-xh-part="range"></div>
        </div>
      </div>
    </xh-progress>

    <!-- 厚度是单独一个令牌，三个尺寸档之外的数值直接写死 -->
    <xh-progress value="60">
      <div data-xh-part="root" style="--xh-progress-thickness: 14px">
        <div data-xh-part="track">
          <div data-xh-part="range"></div>
        </div>
      </div>
    </xh-progress>
  </div>

  <div style="display: flex; align-items: center; gap: var(--xh-space-6); flex-wrap: wrap">
    <!-- 线宽是属性：半径要跟着它变，算在几何里而不是皮肤里 -->
    <xh-progress variant="circle" value="64" stroke-width="2">
      <div data-xh-part="root">
        <svg data-xh-part="canvas">
          <circle data-xh-part="track"></circle>
          <circle data-xh-part="range"></circle>
        </svg>
      </div>
    </xh-progress>

    <xh-progress variant="circle" value="64" stroke-width="14">
      <div data-xh-part="root">
        <svg data-xh-part="canvas">
          <circle data-xh-part="track"></circle>
          <circle data-xh-part="range"></circle>
        </svg>
      </div>
    </xh-progress>

    <!-- 直径、底槽色与端点形状走令牌 -->
    <xh-progress variant="circle" value="64">
      <div
        data-xh-part="root"
        style="
          --xh-progress-size: 140px;
          --xh-progress-track: #e9d5ff;
          --xh-progress-range: #7c3aed;
          --xh-progress-linecap: butt;
        "
      >
        <svg data-xh-part="canvas">
          <circle data-xh-part="track"></circle>
          <circle data-xh-part="range"></circle>
        </svg>
      </div>
    </xh-progress>
  </div>
</div>
```

### 仪表盘

量（semantics="meter"）的仪表盘：thresholds 画出分段色带，scale 画出量程刻度，indicator 选填充或指针

```vue
<script setup lang="ts">
import type { ProgressThreshold } from "@xihan-ui/headless";
import { XhProgress } from "@xihan-ui/vue";

// 分段按上界升序：当前值落在哪一段，填充就取那一段的语气，读屏在数值后补上分段名
const zones: ProgressThreshold[] = [
  { value: 60, tone: "success", label: "正常" },
  { value: 85, tone: "warning", label: "警戒" },
  { value: 100, tone: "danger", label: "过载" },
];
// 读屏文字的模板按语言改写：缺省是英文的「72%, 警戒」
const translations = { segmentValueText: ({ value, label }: { value: string; label: string }) => `${value}，${label}` };
</script>

<template>
  <div :style="{ display: 'flex', alignItems: 'center', gap: 'var(--xh-space-8)', flexWrap: 'wrap' }">
    <XhProgress
      variant="dashboard"
      semantics="meter"
      :value="72"
      :thresholds="zones"
      scale
      size="lg"
      :translations="translations"
      aria-label="CPU 占用"
    >
      <strong :style="{ fontSize: 'var(--xh-text-heading-3-size)' }">72%</strong>
    </XhProgress>
    <XhProgress
      variant="dashboard"
      semantics="meter"
      :value="72"
      :thresholds="zones"
      scale
      indicator="needle"
      size="lg"
      :translations="translations"
      aria-label="CPU 占用"
    >
      <span>72%</span>
    </XhProgress>
  </div>
</template>
```

```tsx
import type { ProgressThreshold } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

// 分段按上界升序：当前值落在哪一段，填充就取那一段的语气，读屏在数值后补上分段名
const zones: ProgressThreshold[] = [
  { value: 60, tone: "success", label: "正常" },
  { value: 85, tone: "warning", label: "警戒" },
  { value: 100, tone: "danger", label: "过载" },
];
// 读屏文字的模板按语言改写：缺省是英文的「72%, 警戒」
const translations = { segmentValueText: ({ value, label }: { value: string; label: string }) => `${value}，${label}` };

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--xh-space-8)", flexWrap: "wrap" }}>
      <XhProgress
        variant="dashboard"
        semantics="meter"
        value={72}
        thresholds={zones}
        scale
        size="lg"
        translations={translations}
        aria-label="CPU 占用"
      >
        <strong style={{ fontSize: "var(--xh-text-heading-3-size)" }}>72%</strong>
      </XhProgress>
      <XhProgress
        variant="dashboard"
        semantics="meter"
        value={72}
        thresholds={zones}
        scale
        indicator="needle"
        size="lg"
        translations={translations}
        aria-label="CPU 占用"
      >
        <span>72%</span>
      </XhProgress>
    </div>
  );
}
```

```html
<!-- 色带、刻度与指针由元素按数据生成进 canvas 与 root，作者只写外壳 -->
<div style="display: flex; align-items: center; gap: var(--xh-space-8); flex-wrap: wrap">
  <xh-progress data-demo="progress-gauge" variant="dashboard" semantics="meter" value="72" size="lg" scale>
    <div data-xh-part="root" aria-label="CPU 占用">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
      <div data-xh-part="label"><strong style="font-size: var(--xh-text-heading-3-size)">72%</strong></div>
    </div>
  </xh-progress>

  <xh-progress data-demo="progress-gauge" variant="dashboard" semantics="meter" value="72" size="lg" indicator="needle" scale>
    <div data-xh-part="root" aria-label="CPU 占用">
      <svg data-xh-part="canvas">
        <circle data-xh-part="track"></circle>
        <circle data-xh-part="range"></circle>
      </svg>
      <div data-xh-part="label"><span>72%</span></div>
    </div>
  </xh-progress>
</div>

<script type="module">
  // 分段按上界升序：当前值落在哪一段，填充就取那一段的语气，读屏在数值后补上分段名
  for (const el of document.querySelectorAll("[data-demo='progress-gauge']")) {
    el.thresholds = [
      { value: 60, tone: "success", label: "正常" },
      { value: 85, tone: "warning", label: "警戒" },
      { value: 100, tone: "danger", label: "过载" },
    ];
    // 读屏文字的模板按语言改写：缺省是英文的「72%, 警戒」
    el.translations = { segmentValueText: ({ value, label }) => `${value}，${label}` };
  }
</script>
```

### 子弹图

线形的量加上分段与目标：色带是好坏区间，中间一条是实际值，竖线是目标，下方是量程刻度

```vue
<script setup lang="ts">
import type { ProgressThreshold } from "@xihan-ui/headless";
import { XhProgress } from "@xihan-ui/vue";

// 本季销售额（万元）：0–240 差、240–320 良、320–400 优，目标 340
const ranges: ProgressThreshold[] = [
  { value: 240, tone: "danger", label: "差" },
  { value: 320, tone: "warning", label: "良" },
  { value: 400, tone: "success", label: "优" },
];
</script>

<template>
  <div :style="{ display: 'grid', gap: 'var(--xh-space-2)', inlineSize: '100%', maxInlineSize: '28rem' }">
    <span :style="{ color: 'var(--xh-fg-muted)', fontSize: 'var(--xh-text-caption-size)' }">本季销售额（万元）</span>
    <XhProgress
      semantics="meter"
      :value="286"
      :max="400"
      :thresholds="ranges"
      :target="340"
      scale
      aria-label="本季销售额"
      :translations="{ segmentValueText: ({ value, label }) => `${value}，${label}` }"
    />
  </div>
</template>
```

```tsx
import type { ProgressThreshold } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

// 本季销售额（万元）：0–240 差、240–320 良、320–400 优，目标 340
const ranges: ProgressThreshold[] = [
  { value: 240, tone: "danger", label: "差" },
  { value: 320, tone: "warning", label: "良" },
  { value: 400, tone: "success", label: "优" },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-2)", inlineSize: "100%", maxInlineSize: "28rem" }}>
      <span style={{ color: "var(--xh-fg-muted)", fontSize: "var(--xh-text-caption-size)" }}>本季销售额（万元）</span>
      <XhProgress
        semantics="meter"
        value={286}
        max={400}
        thresholds={ranges}
        target={340}
        scale
        aria-label="本季销售额"
        translations={{ segmentValueText: ({ value, label }) => `${value}，${label}` }}
      />
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-2); inline-size: 100%; max-inline-size: 28rem">
  <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">本季销售额（万元）</span>
  <!-- 宿主元素缺省是行内元素：要铺满容器时给它 display: block -->
  <xh-progress id="progress-bullet" semantics="meter" value="286" max="400" target="340" scale style="display: block">
    <div data-xh-part="root" aria-label="本季销售额">
      <div data-xh-part="track">
        <div data-xh-part="range"></div>
      </div>
    </div>
  </xh-progress>
</div>

<script type="module">
  const bullet = document.getElementById("progress-bullet");
  // 本季销售额（万元）：0–240 差、240–320 良、320–400 优，目标 340
  bullet.thresholds = [
    { value: 240, tone: "danger", label: "差" },
    { value: 320, tone: "warning", label: "良" },
    { value: 400, tone: "success", label: "优" },
  ];
  bullet.translations = { segmentValueText: ({ value, label }) => `${value}，${label}` };
</script>
```

### 分段

steps 把轨道切成等宽的格，填充按整格亮起；读屏报的仍是实际值

```vue
<script setup lang="ts">
import { XhButton, XhProgress } from "@xihan-ui/vue";
import { ref } from "vue";

const step = ref(3);
</script>

<template>
  <div style="width: 100%; display: grid; gap: 8px">
    <XhProgress
      :value="step"
      :max="5"
      :steps="5"
      :value-text="`第 ${step} 步，共 5 步`"
      aria-label="注册进度"
    />
    <div style="display: flex; gap: 8px">
      <XhButton size="sm" variant="outline" @click="step = Math.max(0, step - 1)">上一步</XhButton>
      <XhButton size="sm" variant="outline" @click="step = Math.min(5, step + 1)">下一步</XhButton>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhProgress } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [step, setStep] = useState(3);

  return (
    <div style={{ width: "100%", display: "grid", gap: "8px" }}>
      <XhProgress
        value={step}
        max={5}
        steps={5}
        valueText={`第 ${step} 步，共 5 步`}
        aria-label="注册进度"
      />
      <div style={{ display: "flex", gap: "8px" }}>
        <XhButton size="sm" variant="outline" onClick={() => setStep(v => Math.max(0, v - 1))}>上一步</XhButton>
        <XhButton size="sm" variant="outline" onClick={() => setStep(v => Math.min(5, v + 1))}>下一步</XhButton>
      </div>
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: 8px">
  <xh-progress
    id="progress-steps"
    value="3"
    max="5"
    steps="5"
    value-text="第 3 步，共 5 步"
    aria-label="注册进度"
  >
    <div data-xh-part="root">
      <div data-xh-part="track">
        <div data-xh-part="range"></div>
      </div>
    </div>
  </xh-progress>
  <div style="display: flex; gap: 8px">
    <xh-button size="sm" variant="outline">
      <button data-xh-part="root" id="progress-steps-prev">上一步</button>
    </xh-button>
    <xh-button size="sm" variant="outline">
      <button data-xh-part="root" id="progress-steps-next">下一步</button>
    </xh-button>
  </div>
</div>

<script type="module">
  // 步数与读屏文字一起改
  const progress = document.getElementById("progress-steps");
  let step = 3;

  function set(next) {
    step = Math.min(5, Math.max(0, next));
    progress.setAttribute("value", step);
    progress.setAttribute("value-text", `第 ${step} 步，共 5 步`);
  }

  document.getElementById("progress-steps-prev").addEventListener("click", () => set(step - 1));
  document.getElementById("progress-steps-next").addEventListener("click", () => set(step + 1));
</script>
```

### 条纹

striped 在填充上铺一层斜纹，进行中沿行向流动，完成后静止；减弱动效下不流动

```vue
<script setup lang="ts">
import { XhProgress } from "@xihan-ui/vue";
</script>

<template>
  <div style="width: 100%; display: grid; gap: 12px">
    <XhProgress :value="45" striped aria-label="导出进度" />
    <XhProgress :value="100" striped tone="success" aria-label="已完成的导出" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", display: "grid", gap: "12px" }}>
      <XhProgress value={45} striped aria-label="导出进度" />
      <XhProgress value={100} striped tone="success" aria-label="已完成的导出" />
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: 12px">
  <xh-progress value="45" striped aria-label="导出进度">
    <div data-xh-part="root">
      <div data-xh-part="track">
        <div data-xh-part="range"></div>
      </div>
    </div>
  </xh-progress>
  <xh-progress value="100" striped tone="success" aria-label="已完成的导出">
    <div data-xh-part="root">
      <div data-xh-part="track">
        <div data-xh-part="range"></div>
      </div>
    </div>
  </xh-progress>
</div>
```

### 缓冲

buffer 在填充之后画第二段浅色填充，表示已经就绪、还没用到的那一截，如视频已缓冲到的位置

```vue
<script setup lang="ts">
import { XhProgress } from "@xihan-ui/vue";
</script>

<template>
  <XhProgress :value="30" :buffer="65" value-text="已播放 30%" aria-label="播放进度" style="width: 100%" />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhProgress } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhProgress value={30} buffer={65} valueText="已播放 30%" aria-label="播放进度" style={{ width: "100%" }} />
  );
}
```

```html
<xh-progress value="30" buffer="65" value-text="已播放 30%" aria-label="播放进度" style="width: 100%">
  <div data-xh-part="root">
    <div data-xh-part="track">
      <div data-xh-part="range"></div>
    </div>
  </div>
</xh-progress>
```

## 设计指引

### 何时使用

- 上传、导出、批处理等有确定完成度的过程。
- 容量、配额等比例值。
- 一个量对照好坏区间或目标值：CPU 占用对照警戒线（仪表盘），本季销售额对照目标（子弹图）。

### 何时不用

- 完成度未知时，使用[加载指示器](./spinner)或[加载条](./loading-bar)的爬升模式。
- 表示步骤而不是比例时，使用[步骤条](./steps)。
- 要看一个量随时间怎么走：使用[迷你图](./sparkline)或[直角坐标图](./cartesian-chart)，仪表盘只报此刻。
- 比较多个量的大小：使用直角坐标图的横向条形图，一排仪表盘难以互相比较。

### 相近组件

- [加载条](./loading-bar)：贴在页面或容器顶边的一条细线，不确定进度时自行往前爬、不到 100%，收到完成信号才补满淡出，不显示数值；路由切换、整页刷新这类只需「正在进行」的过程时选它。
- [加载指示器](./spinner)：一枚转圈，`role="status"`，不报任何数值，可以配一句文案、可以盖住一块内容，而进度条的 `indeterminate` 仍是一条往复动画的 `progressbar`；没有版面可占位、只要一个等待标记时选它。
- [步骤条](./steps)：把流程拆成有标题、说明与状态的几步，当前步可以再画一圈自己的完成比例（`percent`），而进度条只报一个比例；用户需要知道走到哪一步、下一步是什么时选它。

### 特性

- 环心可以放置文字，文字 12px、次级色。
- 线形轨道厚 sm / md / lg = 4 / 8 / 12px、两端全圆，底槽（线形与环形同）取中性淡底；已完成的那段取语气实色，成功 / 警告 / 危险写 `tone`。
- `steps`、`striped`、`buffer` 只属于线形，写在环形上会报 `progress.option-ignored` 并按没给处理。强制色下 `striped` 退掉斜纹、只留高亮色填充。`buffer` 在 `semantics="meter"` 下同样报错不画；缓冲段由 Vue 与 React 直接渲染，Web Components 侧由元素生成进 track、排在 range 之前。
- `thresholds`、`target`、`scale`、`indicator` 四样只属于量（`semantics="meter"`），在进度语义下写了会报 `chart.meter-only` 并按没给处理：
  - `thresholds` 的色带取各段语气的同族淡色。第一段从 0 起、含 0，其余每段含上界、不含下界，超出最后一段上界的值不属于任何一段、填充取 `tone`。上界不合法时报 `chart.invalid-range`。
  - `scale` 为 `true` 时约 5 个刻度；刻度从 0 到满值取好读的步长，刻度值按 `locale` 写。线形的刻度排在轨道下方，两端的刻度值贴着轨道两端对齐；环形的刻度画在弧的内侧。
  - `indicator="needle"` 用一根指针指出当前值，弧上的填充收起、只留色带，环心内容让到缺口那一侧；数值变化时指针转动。写在仪表盘以外的形态上会报一条警告并按 `fill` 处理。
- 线形加上分段时画成子弹图：轨道加厚一档，填充收窄成中间一条压在色带上，色带在填充两侧照样读得出。
- 色带、目标刻度、刻度与指针按数据生成：Vue 与 React 直接渲染，Web Components 侧由元素生成进作者写的外壳（线形在 track 与 root 里，环形在 canvas 与 root 里）；分段与刻度的配置只走 JS property。

### 组合

- 与[统计数值](./statistic)并排；文件上传的每一项配一条。
- 仪表盘的环心放当前值；读数旁写清量的名字与单位。

### 最佳实践

- 长任务给出剩余时间或剩余数量，只有百分比难以判断等待时长。
- 到 100% 后要有明确的完成态，不停留在满格。
- 分段写上名字（「正常」「警戒」）：读屏据此在数值后补上所在的分段，颜色不是唯一线索。
- 用 `steps` 表达「第几步」时同时给 `valueText`（「第 3 步，共 5 步」），读屏才念得出步数而不是百分比。
- 条纹只用来提示「仍在进行」，不拿它区分语气或类别。
- 分段的语气只表达好坏；没有好坏之分的区间用同一种语气，不要为了好看换颜色。

### 反模式

- 进度倒退。
- 用假进度条掩盖未知的等待。
- 一页铺满仪表盘：一个仪表盘只报一个此刻的量，多个量的比较交给条形图。
- 用进度语义画分段与目标：进度只有完成多少，没有警戒区。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-progress>` |
| Vue / React 组件 | `XhProgress` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/progress.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `buffer` | `number` |  | 缓冲值：在填充之后画第二段浅色填充，表示已经就绪、还没用到的那一截（如视频已缓冲到的位置）， 越界夹到 [0, max]，低于 value 的部分被填充盖住。只在进度语义的线形下生效；进度未知时不画。 |
| `gapDegree` | `number` |  | 缺口角度，默认 75。只对 dashboard 生效。 |
| `gapPosition` | `ProgressGapPosition` |  | 缺口朝向，默认 bottom。只对 dashboard 生效。 |
| `indeterminate` | `boolean` |  | 进度未知：进度条改为往复动画，读屏侧不报数。 置真时 aria-valuenow 整体不发出：ARIA 规定不确定进度以该属性缺席表达。 |
| `indicator` | `ProgressIndicator` |  | 仪表盘的指示方式，缺省 fill。只在 meter 语义下生效，只对 dashboard 形态有意义。 |
| `locale` | `string` |  | 刻度值与读屏文字的语言；未提供时按宿主语言。 |
| `max` | `number` |  | 满值上限，默认 100；非有限值或不为正时回退为 100。 |
| `scale` | `boolean \| ProgressScaleOptions` |  | 量程刻度与刻度值：true 取缺省，也可以给刻度数量与数字格式。只在 meter 语义下生效。 |
| `semantics` | `ProgressSemantics` |  | 报告的是进度还是量，默认 progress。meter 档发出 role="meter"，且 indeterminate 不再生效。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。线形影响轨道厚度，环形影响直径 |
| `steps` | `number` |  | 分段显示：把线形轨道切成这么多等宽的格，格与格之间留一道间隙。填充按整格走，不足一格的部分不画； 读屏报的仍是实际值。取不小于 2 的整数，只对线形生效；取值不合法或写在环形上时报错、按没给处理。 |
| `striped` | `boolean` |  | 条纹：填充上铺一层斜纹，进行中沿行向流动，完成后静止；减弱动效下始终静止。只对线形生效。 |
| `strokeWidth` | `number` |  | 环的线宽，使用 viewBox 单位（整个环绘制在 100×100 中），默认 6。 只对 circle / dashboard 生效：它修改的是几何（半径随之向内收缩），因此是 prop 而不是令牌； 线形的厚度仍使用 --xh-progress-thickness。 |
| `target` | `number` |  | 目标值：画一道目标刻度。只在 meter 语义下生效；不在 [0, max] 内时报错、不画。 |
| `thresholds` | `readonly ProgressThreshold[]` |  | 分段：升序的上界，每段带语气与名字，画成轨道上的色带；当前值所在的那一段决定填充色。 只在 meter 语义下生效。上界不升序、不是有限数或落在 (0, max] 之外时报错，整组不画。 |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色 |
| `translations` | `Partial<ProgressTranslations>` |  |  |
| `value` | `number` |  | 当前进度值，越界会被夹到 [0, max]；非有限值按 0 处理。 |
| `valueText` | `string` |  | 读屏播报的文字，覆盖默认的数值播报（进度不是百分比时使用，如「第 3 步，共 8 步」）。 |
| `variant` | `ProgressVariant` |  | 形态，默认 line。circle 绘制整环，dashboard 在环上留出一个缺口。 |

### ProgressThreshold

`thresholds` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `number` | 是 | 这一段的上界，在 (0, max] 内。 |
| `tone` | `Tone` | 是 |  |
| `label` | `string` |  | 分段的名字（如「警戒」）：当前值落在这一段时并进读屏文字。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'indeterminate' \| 'complete' \| 'loading' |
| `label` | 'complete' \| 'loading' |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `variant` | `ProgressVariant` | 落定后的形态。 |
| `semantics` | `ProgressSemantics` | 落定后的语义。 |
| `ratio` | `number` | 进度比例，[0,1]。 |
| `percent` | `number` | 进度百分比，取整。 |
| `steps` | `number` | 落定后的分段数：没分段时为 0。 |
| `buffer` | `number \| null` | 缓冲值占满值的比例；没有缓冲值或不画缓冲时为 null。 |
| `getRootProps` | `() => T['element']` |  |
| `getCanvasProps` | `() => T['element']` | 承载环的 &lt;svg&gt;；线形不渲染它。 |
| `getTrackProps` | `() => T['element']` |  |
| `getRangeProps` | `() => T['element']` |  |
| `getBufferProps` | `() => T['element']` | 缓冲段：线形画在轨道里、填充之前；没有缓冲值时带 hidden。 |
| `getLabelProps` | `() => T['element']` | 环心区域：落位归皮肤，内容归作者。线形不使用。 |
| `bands` | `readonly ProgressBand[]` | 分段色带；不在 meter 语义下或没有分段时为空。 |
| `ticks` | `readonly ProgressTick[]` | 量程刻度；没开刻度时为空。 |
| `target` | `number \| null` | 目标值占满值的比例；没有目标时为 null。 |
| `indicator` | `ProgressIndicator` | 落定后的指示方式：只有 meter 语义下的 dashboard 才会是 needle。 |
| `getThresholdProps` | `(band: ProgressBand) => T['element']` | 线形画在轨道里、环形画在 canvas 里。 |
| `getTargetProps` | `() => T['element']` | 线形是轨道外的一道竖线，环形是横穿弧的一道短线。 |
| `getScaleProps` | `() => T['element']` | 刻度值的容器：线形排在轨道下方，环形叠在环上。 |
| `getScaleTickProps` | `(tick: ProgressTick) => T['element']` | 线形画在 scale 里，环形画在 canvas 里。 |
| `getScaleLabelProps` | `(tick: ProgressTick) => T['element']` |  |
| `getNeedleProps` | `() => T['element']` | 仪表盘的指针，画在 canvas 里。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[计量器（Meter）模式](https://www.w3.org/WAI/ARIA/apg/patterns/meter/)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-valuemax` | 数值 |
| `root` | `aria-valuemin` | '0' |
| `root` | `aria-valuenow` | 数值（条件成立时才出现） |
| `root` | `aria-valuetext` | props.valueText |
| `root` | `role` | 'meter' \| 'progressbar' |
| `canvas` | `aria-hidden` | 'true' |
| `scale` | `aria-hidden` | 'true' |

- 进度是 `role="progressbar"`，量是 `role="meter"`；`aria-valuenow`、`aria-valuemin`、`aria-valuemax` 由组件写出，名字由作者写在根上（`aria-label` 或 `aria-labelledby`）。
- 当前值落在带名字的分段里时，`aria-valuetext` 写成「百分数, 分段名」（模板是 `translations.segmentValueText`，缺省取当前语言包）；作者给了 `valueText` 时只念作者那句。
- 色带、目标刻度、刻度与指针都是装饰：`role="meter"` 的子节点对读屏是表象，刻度值另在 `scale` 上 `aria-hidden`。
- 强制色下填充取系统高亮色；线形色带退成每段末端的一道分界线，环形色带退掉，分段名仍由读屏文字给出。

## 样式参考

### 皮肤

`@xihan-ui/styles/progress.css` 按 `[data-scope="progress"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-progress` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 与 `xihan.motion` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-banded` | ''（条件成立时才出现） |
| `root` | `data-indicator` | 'needle'（条件成立时才出现） |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `root` | `data-state` | 'indeterminate' \| 'complete' \| 'loading' |
| `root` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `root` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |
| `canvas` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |
| `track` | `data-stepped` | ''（条件成立时才出现） |
| `range` | `data-empty` | ''（条件成立时才出现） |
| `range` | `data-indicator` | 'needle'（条件成立时才出现） |
| `range` | `data-striped` | ''（条件成立时才出现） |
| `range` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `buffer` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `buffer` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |
| `label` | `data-indicator` | 'needle'（条件成立时才出现） |
| `label` | `data-state` | 'complete' \| 'loading' |
| `label` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |
| `threshold` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info' |
| `threshold` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |
| `target` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |
| `scale` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |
| `scale-tick` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |
| `scale-label` | `data-variant` | 'line' \| 'circle' \| 'dashboard'（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-progress-buffer` | `buffer` | `background` | `default` | `--xh-_tone-subtle-active` | progress 的 buffer 部件 background 覆盖槽。 |
| `--xh-progress-buffer-radius` | `buffer` | `border-radius` | `default` | `--xh-progress-range-radius` | progress 的 buffer 部件 border-radius 覆盖槽。 |
| `--xh-progress-indeterminate-duration` | `range` | `animation` | `state=indeterminate` | `--xh-motion-loop-shimmer` | progress 的 range 部件 animation 覆盖槽。 |
| `--xh-progress-label-fg` | `label` | `color` | `default` | `--xh-fg-muted` | progress 的 label 部件 color 覆盖槽。 |
| `--xh-progress-label-font-size` | `label` | `font-size` | `default` | `--xh-text-caption-size` | progress 的 label 部件 font-size 覆盖槽。 |
| `--xh-progress-linecap` | `range` | `stroke-linecap` | `variant=circle`<br>`variant=dashboard` | `round` | progress 的 range 部件 stroke-linecap 覆盖槽。 |
| `--xh-progress-needle-color` | `needle` | `fill` | `default` | `--xh-fg-default` | progress 的 needle 部件 fill 覆盖槽。 |
| `--xh-progress-range` | `range` | `background`<br>`stroke` | `default`<br>`variant=circle`<br>`variant=dashboard` | `--xh-_tone-soft` | progress 的 range 部件 background、stroke 覆盖槽。 |
| `--xh-progress-range-radius` | `buffer`<br>`range` | `border-radius` | `default` | `--xh-shape-pill` | progress 的 buffer、range 部件 border-radius 覆盖槽。 |
| `--xh-progress-size` | `root` | `block-size`<br>`inline-size` | `size=lg`<br>`size=sm`<br>`variant=circle`<br>`variant=dashboard` | `10rem`<br>`5rem`<br>`7.5rem` | progress 的 root 部件 block-size、inline-size 覆盖槽。 |
| `--xh-progress-step-gap` | `track` | `-webkit-mask-image`<br>`mask-image` | `stepped` | `--xh-space-0_5` | progress 的 track 部件 -webkit-mask-image、mask-image 覆盖槽。 |
| `--xh-progress-stripe-color` | `range` | `background-image` | `striped` | `--xh-_tone-active` | progress 的 range 部件 background-image 覆盖槽。 |
| `--xh-progress-stripe-duration` | `range` | `animation` | `state=loading`<br>`striped` | `--xh-motion-loop-shimmer` | progress 的 range 部件 animation 覆盖槽。 |
| `--xh-progress-stripe-size` | `range` | `background-position`<br>`background-size` | `@keyframes xh-progress-stripes`<br>`striped` | `--xh-space-4` | progress 的 range 部件 background-position、background-size 覆盖槽。 |
| `--xh-progress-target-color` | `target` | `background`<br>`stroke` | `variant=circle`<br>`variant=dashboard`<br>`variant=line` | `--xh-fg-default` | progress 的 target 部件 background、stroke 覆盖槽。 |
| `--xh-progress-target-radius` | `target` | `border-radius` | `variant=line` | `--xh-shape-pill` | progress 的 target 部件 border-radius 覆盖槽。 |
| `--xh-progress-thickness` | `root`<br>`target`<br>`track` | `block-size` | `banded`<br>`default`<br>`size=lg`<br>`size=sm`<br>`variant=line` | `--xh-track-band-thickness-lg`<br>`--xh-track-band-thickness-md`<br>`--xh-track-band-thickness-sm`<br>`--xh-track-thickness-lg`<br>`--xh-track-thickness-md`<br>`--xh-track-thickness-sm` | progress 的 root、target、track 部件 block-size 覆盖槽。 |
| `--xh-progress-threshold-color` | `threshold` | `background`<br>`stroke` | `variant=circle`<br>`variant=dashboard`<br>`variant=line` | `--xh-_tone-subtle-active` | progress 的 threshold 部件 background、stroke 覆盖槽。 |
| `--xh-progress-track` | `track` | `background`<br>`stroke` | `default`<br>`variant=circle`<br>`variant=dashboard` | `--xh-bg-subtle-hover` | progress 的 track 部件 background、stroke 覆盖槽。 |
| `--xh-progress-track-radius` | `track` | `border-radius` | `default` | `--xh-shape-pill` | progress 的 track 部件 border-radius 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：指示与换位 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-progress-indeterminate-duration` · `--xh-progress-stripe-duration`。

关键帧 `xh-progress-indeterminate` · `xh-progress-stripes` 随皮肤自带，不引用别处文件里的名字；`background-color` · `rotate` · `stroke` · `stroke-dashoffset` · `translate` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

`prefers-reduced-motion: reduce` 下本组件另有降级规则。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；只认物理方向的量乘 `--xh-direction-sign` 换向，按就近的 `dir` 走；另有按 `dir` 分支的规则。
