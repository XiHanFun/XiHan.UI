来源：https://ui.docs.xihanfun.com/components/tooltip

# Tooltip 文字提示

悬停或聚焦时出现的一句纯文字说明。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/tooltip" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/tooltip.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/tooltip" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/tooltip" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/tooltip.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

悬停或聚焦触发器即显示；指针停在提示上也不收起

```vue
<script setup lang="ts">
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTooltipRoot>
    <XhTooltipTrigger>保存</XhTooltipTrigger>
    <XhTooltipPositioner>
      <XhTooltipContent>
        写入草稿箱，不会发布
        <XhTooltipArrow />
      </XhTooltipContent>
    </XhTooltipPositioner>
  </XhTooltipRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTooltipRoot>
      <XhTooltipTrigger>保存</XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent>
          写入草稿箱，不会发布
          <XhTooltipArrow />
        </XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>
  );
}
```

```html
<xh-tooltip>
  <button data-xh-part="trigger">保存</button>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      写入草稿箱，不会发布
      <div data-xh-part="arrow"></div>
    </div>
  </div>
</xh-tooltip>
```

## 组件结构

加粗的是必需部件。

`data-scope="tooltip"`：**`trigger`** · `positioner` · **`content`** · `text` · `shortcut` · `arrow`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件。

铺一颗触发按钮，定位层里的 content 先是装提示文字的 `text`、再是箭头。触发按钮的内容取 `trigger-text`（React 是 `trigger`）或 `trigger` 插槽，提示文字取 `content` 或 `content` 插槽；Web Components 是 `trigger-text`、`content` 两个属性与宿主直接子节点上的 `slot="trigger"` / `slot="content"`。触发器总是一颗库生成的按钮，要借用自己的控件当触发器（`asChild`）时手写部件。`shortcut` 只在委托模式下由组件自己铺。

标准结构不铺的部件：`shortcut`。

## 示例

### 朝向

placement 是请求值，空间不足时由定位引擎避让；箭头跟随最终落定的一面

```vue
<script setup lang="ts">
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";

const placements = [
  { value: "top", label: "上方" },
  { value: "right", label: "右侧" },
  { value: "bottom", label: "下方" },
  { value: "left", label: "左侧" },
] as const;
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 24px">
    <XhTooltipRoot
      v-for="p in placements"
      :key="p.value"
      :placement="p.value"
      :open-delay="0"
    >
      <XhTooltipTrigger>{{ p.label }}</XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent>
          请求朝向 {{ p.value }}
          <XhTooltipArrow />
        </XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";

const placements = [
  { value: "top", label: "上方" },
  { value: "right", label: "右侧" },
  { value: "bottom", label: "下方" },
  { value: "left", label: "左侧" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "24px" }}>
      {placements.map(p => (
        <XhTooltipRoot key={p.value} placement={p.value} openDelay={0}>
          <XhTooltipTrigger>{p.label}</XhTooltipTrigger>
          <XhTooltipPositioner>
            <XhTooltipContent>
              {`请求朝向 ${p.value}`}
              <XhTooltipArrow />
            </XhTooltipContent>
          </XhTooltipPositioner>
        </XhTooltipRoot>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 24px">
  <xh-tooltip placement="top" open-delay="0">
    <button data-xh-part="trigger">上方</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        请求朝向 top
        <div data-xh-part="arrow"></div>
      </div>
    </div>
  </xh-tooltip>

  <xh-tooltip placement="right" open-delay="0">
    <button data-xh-part="trigger">右侧</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        请求朝向 right
        <div data-xh-part="arrow"></div>
      </div>
    </div>
  </xh-tooltip>

  <xh-tooltip placement="bottom" open-delay="0">
    <button data-xh-part="trigger">下方</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        请求朝向 bottom
        <div data-xh-part="arrow"></div>
      </div>
    </div>
  </xh-tooltip>

  <xh-tooltip placement="left" open-delay="0">
    <button data-xh-part="trigger">左侧</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        请求朝向 left
        <div data-xh-part="arrow"></div>
      </div>
    </div>
  </xh-tooltip>
</div>
```

### 延时

openDelay 默认 150ms 用于防误触，closeDelay 默认 100ms 留出指针移动的余地；聚焦不经这两段等待

```vue
<script setup lang="ts">
import {
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 24px">
    <XhTooltipRoot>
      <XhTooltipTrigger>默认（150 / 100）</XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent>停够 150ms 才出来</XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>

    <XhTooltipRoot :open-delay="0" :close-delay="0">
      <XhTooltipTrigger>无延时</XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent>指针一进就出，一走就收</XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>

    <XhTooltipRoot :open-delay="1500">
      <XhTooltipTrigger>慢一点（1500）</XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent>用 Tab 聚焦它，立刻就出来</XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "24px" }}>
      <XhTooltipRoot>
        <XhTooltipTrigger>默认（150 / 100）</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>停够 150ms 才出来</XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>

      <XhTooltipRoot openDelay={0} closeDelay={0}>
        <XhTooltipTrigger>无延时</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>指针一进就出，一走就收</XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>

      <XhTooltipRoot openDelay={1500}>
        <XhTooltipTrigger>慢一点（1500）</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>用 Tab 聚焦它，立刻就出来</XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 24px">
  <xh-tooltip>
    <button data-xh-part="trigger">默认（150 / 100）</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content">停够 150ms 才出来</div>
    </div>
  </xh-tooltip>

  <xh-tooltip open-delay="0" close-delay="0">
    <button data-xh-part="trigger">无延时</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content">指针一进就出，一走就收</div>
    </div>
  </xh-tooltip>

  <xh-tooltip open-delay="1500">
    <button data-xh-part="trigger">慢一点（1500）</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content">用 Tab 聚焦它，立刻就出来</div>
    </div>
  </xh-tooltip>
</div>
```

### 语气、尺寸与状态

六种语气更换浮层实心底与其上的文字色，箭头一并随之变化；size 三档只改变浮层的内边距，字号不变，不写即默认档；disabled 只关闭提示本身，被包裹的触发器照常可点击、可聚焦。把指针停在触发器上（或用 Tab 聚焦）查看差别

```vue
<script setup lang="ts">
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const tones = [
  { value: "brand", label: "品牌" },
  { value: "neutral", label: "中性" },
  { value: "success", label: "成功" },
  { value: "warning", label: "警告" },
  { value: "danger", label: "危险" },
  { value: "info", label: "信息" },
] as const;

const sizes = [
  { value: "sm", label: "小" },
  { value: undefined, label: "缺省" },
  { value: "lg", label: "大" },
] as const;

const clicks = ref(0);

const rowStyle = "display: flex; flex-wrap: wrap; gap: var(--xh-space-6)";
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-8)">
    <div :style="rowStyle">
      <XhTooltipRoot
        v-for="t in tones"
        :key="t.value"
        :tone="t.value"
        placement="bottom"
        :open-delay="0"
      >
        <XhTooltipTrigger>{{ t.label }}</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>
            tone = {{ t.value }}
            <XhTooltipArrow />
          </XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>
    </div>

    <div :style="rowStyle">
      <XhTooltipRoot
        v-for="s in sizes"
        :key="s.label"
        :size="s.value"
        placement="bottom"
        :open-delay="0"
      >
        <XhTooltipTrigger>{{ s.label }}</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>
            size = {{ s.value ?? "未指定" }}
            <XhTooltipArrow />
          </XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>
    </div>

    <div style="display: flex">
      <XhTooltipRoot disabled>
        <XhTooltipTrigger @click="clicks++">点我（提示已关）</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>这段话不会出现</XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>
    </div>
  </div>
  <span data-demo-output>已点 {{ clicks }} 次</span>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

const tones = [
  { value: "brand", label: "品牌" },
  { value: "neutral", label: "中性" },
  { value: "success", label: "成功" },
  { value: "warning", label: "警告" },
  { value: "danger", label: "危险" },
  { value: "info", label: "信息" },
] as const;

const sizes = [
  { value: "sm", label: "小" },
  { value: undefined, label: "缺省" },
  { value: "lg", label: "大" },
] as const;

const rowStyle: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "var(--xh-space-6)" };

export default function Demo(): ReactNode {
  const [clicks, setClicks] = useState(0);

  return (
    <>
      <div style={{ display: "grid", gap: "var(--xh-space-8)" }}>
        <div style={rowStyle}>
          {tones.map(t => (
            <XhTooltipRoot key={t.value} tone={t.value} placement="bottom" openDelay={0}>
              <XhTooltipTrigger>{t.label}</XhTooltipTrigger>
              <XhTooltipPositioner>
                <XhTooltipContent>
                  {`tone = ${t.value}`}
                  <XhTooltipArrow />
                </XhTooltipContent>
              </XhTooltipPositioner>
            </XhTooltipRoot>
          ))}
        </div>

        <div style={rowStyle}>
          {sizes.map(s => (
            <XhTooltipRoot key={s.label} size={s.value} placement="bottom" openDelay={0}>
              <XhTooltipTrigger>{s.label}</XhTooltipTrigger>
              <XhTooltipPositioner>
                <XhTooltipContent>
                  {`size = ${s.value ?? "未指定"}`}
                  <XhTooltipArrow />
                </XhTooltipContent>
              </XhTooltipPositioner>
            </XhTooltipRoot>
          ))}
        </div>

        <div style={{ display: "flex" }}>
          <XhTooltipRoot disabled>
            <XhTooltipTrigger onClick={() => setClicks(n => n + 1)}>点我（提示已关）</XhTooltipTrigger>
            <XhTooltipPositioner>
              <XhTooltipContent>这段话不会出现</XhTooltipContent>
            </XhTooltipPositioner>
          </XhTooltipRoot>
        </div>
      </div>
      <span data-demo-output>{`已点 ${clicks} 次`}</span>
    </>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-8)">
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-6)">
    <xh-tooltip tone="brand" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">品牌</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = brand
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="neutral" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">中性</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = neutral
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="success" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">成功</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = success
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="warning" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">警告</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = warning
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="danger" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">危险</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = danger
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="info" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">信息</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = info
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-6)">
    <xh-tooltip size="sm" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">小</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          size = sm
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip placement="bottom" open-delay="0">
      <button data-xh-part="trigger">缺省</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          size = 未指定
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip size="lg" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">大</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          size = lg
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>
  </div>

  <div style="display: flex">
    <xh-tooltip id="tooltip-disabled" disabled>
      <button data-xh-part="trigger">点我（提示已关）</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">这段话不会出现</div>
      </div>
    </xh-tooltip>
    <span data-demo-output>已点 <span id="tooltip-disabled-clicks">0</span> 次</span>
  </div>
</div>

<script type="module">
  // 触发器的点击照常到达，计数跟着走
  const tooltip = document.getElementById("tooltip-disabled");
  const trigger = tooltip.querySelector('[data-xh-part="trigger"]');
  const readout = document.getElementById("tooltip-disabled-clicks");
  let clicks = 0;
  trigger.addEventListener("click", () => {
    clicks += 1;
    readout.textContent = String(clicks);
  });
</script>
```

### 受控

传入 open 后由宿主决定；悬停、聚焦、Escape 都只发意图，最终是否写回由外部的这份状态决定

```vue
<script setup lang="ts">
import {
  XhButton,
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const open = ref(false);
const log = ref<string[]>([]);

// 只留最近三条意图
function onOpenChange(details: { open: boolean }) {
  log.value = [details.open ? "要展开" : "要收起", ...log.value].slice(0, 3);
}
</script>

<template>
  <XhTooltipRoot
    v-model:open="open"
    placement="bottom"
    :open-delay="0"
    @open-change="onOpenChange"
  >
    <XhTooltipTrigger>把指针停上来</XhTooltipTrigger>
    <XhTooltipPositioner>
      <XhTooltipContent>
        显隐完全跟着 open 走
        <XhTooltipArrow />
      </XhTooltipContent>
    </XhTooltipPositioner>
  </XhTooltipRoot>

  <XhButton variant="outline" @click="open = !open">
    {{ open ? "收起" : "展开" }}
  </XhButton>
  <span data-demo-output>最近意图：{{ log.join(" ← ") || "（还没动过）" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  // 只留最近三条意图
  function onOpenChange(details: { open: boolean }): void {
    setOpen(details.open);
    setLog(list => [details.open ? "要展开" : "要收起", ...list].slice(0, 3));
  }

  return (
    <>
      <XhTooltipRoot
        open={open}
        placement="bottom"
        openDelay={0}
        onOpenChange={onOpenChange}
      >
        <XhTooltipTrigger>把指针停上来</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>
            显隐完全跟着 open 走
            <XhTooltipArrow />
          </XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>

      <XhButton variant="outline" onClick={() => setOpen(!open)}>
        {open ? "收起" : "展开"}
      </XhButton>
      <span data-demo-output>{`最近意图：${log.join(" ← ") || "（还没动过）"}`}</span>
    </>
  );
}
```

```html
<xh-tooltip id="tooltip-controlled" open="false" placement="bottom" open-delay="0">
  <button data-xh-part="trigger">把指针停上来</button>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      显隐完全跟着 open 走
      <div data-xh-part="arrow"></div>
    </div>
  </div>
</xh-tooltip>

<xh-button variant="outline">
  <button data-xh-part="root" id="tooltip-controlled-toggle">展开</button>
</xh-button>
<span data-demo-output>最近意图：<span id="tooltip-controlled-log">（还没动过）</span></span>

<script type="module">
  // 开合由外面这份状态说了算，组件报上来的意图先记一笔再写回去
  const tooltip = document.getElementById("tooltip-controlled");
  const toggle = document.getElementById("tooltip-controlled-toggle");
  const readout = document.getElementById("tooltip-controlled-log");
  let log = [];

  function apply(open) {
    tooltip.open = open;
    toggle.textContent = open ? "收起" : "展开";
  }

  tooltip.addEventListener("open-change", (event) => {
    // 只留最近三条意图
    log = [event.detail.open ? "要展开" : "要收起", ...log].slice(0, 3);
    readout.textContent = log.join(" ← ");
    apply(event.detail.open);
  });
  toggle.addEventListener("click", () => apply(!tooltip.open));
</script>
```

### 长文案

提示到达宽度上限后换行，不会拉成一条横线；上限是 content 上的 --xh-tooltip-max-w 槽位

```vue
<script setup lang="ts">
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";

const text = "导出会把当前筛选条件下的全部行写进文件，行数很多时要等上一会儿。";
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 24px">
    <XhTooltipRoot placement="bottom" :open-delay="0">
      <XhTooltipTrigger>缺省上限</XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent>
          {{ text }}
          <XhTooltipArrow />
        </XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>

    <XhTooltipRoot placement="bottom" :open-delay="0">
      <XhTooltipTrigger>放宽到 360px</XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent style="--xh-tooltip-max-w: 360px">
          {{ text }}
          <XhTooltipArrow />
        </XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>
  </div>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";

const text = "导出会把当前筛选条件下的全部行写进文件，行数很多时要等上一会儿。";

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "24px" }}>
      <XhTooltipRoot placement="bottom" openDelay={0}>
        <XhTooltipTrigger>缺省上限</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>
            {text}
            <XhTooltipArrow />
          </XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>

      <XhTooltipRoot placement="bottom" openDelay={0}>
        <XhTooltipTrigger>放宽到 360px</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent style={{ "--xh-tooltip-max-w": "360px" } as CSSProperties}>
            {text}
            <XhTooltipArrow />
          </XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 24px">
  <xh-tooltip placement="bottom" open-delay="0">
    <button data-xh-part="trigger">缺省上限</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        导出会把当前筛选条件下的全部行写进文件，行数很多时要等上一会儿。
        <div data-xh-part="arrow"></div>
      </div>
    </div>
  </xh-tooltip>

  <xh-tooltip placement="bottom" open-delay="0">
    <button data-xh-part="trigger">放宽到 360px</button>
    <div data-xh-part="positioner">
      <div data-xh-part="content" style="--xh-tooltip-max-w: 360px">
        导出会把当前筛选条件下的全部行写进文件，行数很多时要等上一会儿。
        <div data-xh-part="arrow"></div>
      </div>
    </div>
  </xh-tooltip>
</div>
```

### 提示组

XhTooltipProvider 把一排提示放进同一组：没写延时的取组的缺省，组里另一个开着时指向下一个直接接替，同一时刻只开一个

```vue
<script setup lang="ts">
import {
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipProvider,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";

const tools = [
  { label: "加粗", tip: "加粗（Ctrl+B）" },
  { label: "斜体", tip: "斜体（Ctrl+I）" },
  { label: "下划线", tip: "下划线（Ctrl+U）" },
];
</script>

<template>
  <XhTooltipProvider :open-delay="400" :skip-delay="500">
    <div style="display: flex; gap: 8px">
      <XhTooltipRoot v-for="tool in tools" :key="tool.label">
        <XhTooltipTrigger>{{ tool.label }}</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>{{ tool.tip }}</XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>
    </div>
  </XhTooltipProvider>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipProvider,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";

const tools = [
  { label: "加粗", tip: "加粗（Ctrl+B）" },
  { label: "斜体", tip: "斜体（Ctrl+I）" },
  { label: "下划线", tip: "下划线（Ctrl+U）" },
];

export default function Demo(): ReactNode {
  return (
    <XhTooltipProvider openDelay={400} skipDelay={500}>
      <div style={{ display: "flex", gap: "8px" }}>
        {tools.map(tool => (
          <XhTooltipRoot key={tool.label}>
            <XhTooltipTrigger>{tool.label}</XhTooltipTrigger>
            <XhTooltipPositioner>
              <XhTooltipContent>{tool.tip}</XhTooltipContent>
            </XhTooltipPositioner>
          </XhTooltipRoot>
        ))}
      </div>
    </XhTooltipProvider>
  );
}
```

```html
<xh-tooltip-provider open-delay="400" skip-delay="500">
  <div style="display: flex; gap: 8px">
    <xh-tooltip>
      <button data-xh-part="trigger">加粗</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">加粗（Ctrl+B）</div>
      </div>
    </xh-tooltip>
    <xh-tooltip>
      <button data-xh-part="trigger">斜体</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">斜体（Ctrl+I）</div>
      </div>
    </xh-tooltip>
    <xh-tooltip>
      <button data-xh-part="trigger">下划线</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">下划线（Ctrl+U）</div>
      </div>
    </xh-tooltip>
  </div>
</xh-tooltip-provider>
```

### 跟随鼠标

followCursor 让提示锚在指针落点上并随移动更新；触屏与键盘聚焦时仍锚在触发器上

```vue
<script setup lang="ts">
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTooltipRoot follow-cursor :open-delay="0">
    <XhTooltipTrigger style="inline-size: 100%; block-size: 96px">在这块区域里移动指针</XhTooltipTrigger>
    <XhTooltipPositioner>
      <XhTooltipContent>
        提示跟着指针走
        <XhTooltipArrow />
      </XhTooltipContent>
    </XhTooltipPositioner>
  </XhTooltipRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTooltipRoot followCursor openDelay={0}>
      <XhTooltipTrigger style={{ inlineSize: "100%", blockSize: "96px" }}>在这块区域里移动指针</XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent>
          提示跟着指针走
          <XhTooltipArrow />
        </XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>
  );
}
```

```html
<xh-tooltip follow-cursor open-delay="0">
  <button data-xh-part="trigger" style="inline-size: 100%; block-size: 96px">在这块区域里移动指针</button>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      提示跟着指针走
      <div data-xh-part="arrow"></div>
    </div>
  </div>
</xh-tooltip>
```

### 委托

delegate 让一个提示管一整排按钮：文字取按钮的 data-xh-tooltip 或可及名，快捷键取 aria-keyshortcuts；指针在按钮之间挪动时提示直接换过去

```vue
<script setup lang="ts">
import {
  XhButton,
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";

const tools = [
  { label: "撤销", keys: "Control+Z" },
  { label: "重做", keys: "Control+Shift+Z" },
  { label: "删除", tip: "删除选中的对象", keys: "Delete" },
];
</script>

<template>
  <XhTooltipRoot delegate="button">
    <XhTooltipTrigger>
      <div style="display: flex; gap: 8px">
        <XhButton
          v-for="tool in tools"
          :key="tool.label"
          variant="outline"
          :aria-keyshortcuts="tool.keys"
          :data-xh-tooltip="tool.tip"
        >
          {{ tool.label }}
        </XhButton>
      </div>
    </XhTooltipTrigger>
    <XhTooltipPositioner>
      <XhTooltipContent>
        <XhTooltipArrow />
      </XhTooltipContent>
    </XhTooltipPositioner>
  </XhTooltipRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";

const tools = [
  { label: "撤销", keys: "Control+Z" },
  { label: "重做", keys: "Control+Shift+Z" },
  { label: "删除", tip: "删除选中的对象", keys: "Delete" },
];

export default function Demo(): ReactNode {
  return (
    <XhTooltipRoot delegate="button">
      <XhTooltipTrigger>
        <div style={{ display: "flex", gap: "8px" }}>
          {tools.map(tool => (
            <XhButton key={tool.label} variant="outline" aria-keyshortcuts={tool.keys} data-xh-tooltip={tool.tip}>
              {tool.label}
            </XhButton>
          ))}
        </div>
      </XhTooltipTrigger>
      <XhTooltipPositioner>
        <XhTooltipContent>
          <XhTooltipArrow />
        </XhTooltipContent>
      </XhTooltipPositioner>
    </XhTooltipRoot>
  );
}
```

```html
<xh-tooltip delegate="button">
  <div data-xh-part="trigger">
    <div style="display: flex; gap: 8px">
      <xh-button variant="outline"><button data-xh-part="root" aria-keyshortcuts="Control+Z">撤销</button></xh-button>
      <xh-button variant="outline"><button data-xh-part="root" aria-keyshortcuts="Control+Shift+Z">重做</button></xh-button>
      <xh-button variant="outline"><button data-xh-part="root" aria-keyshortcuts="Delete" data-xh-tooltip="删除选中的对象">删除</button></xh-button>
    </div>
  </div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <div data-xh-part="arrow"></div>
    </div>
  </div>
</xh-tooltip>
```

### props 写法

不写结构时按标准结构铺：触发器文字与提示文字两个属性写出一条提示，箭头随结构一并铺上

```vue
<script setup lang="ts">
import { XhTooltipRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhTooltipRoot trigger-text="保存" content="写入草稿箱，不会发布" />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTooltipRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return <XhTooltipRoot trigger="保存" content="写入草稿箱，不会发布" />;
}
```

```html
<xh-tooltip trigger-text="保存" content="写入草稿箱，不会发布"></xh-tooltip>
```

## 设计指引

### 何时使用

- 补充说明图标按钮的含义，或截断文字的全文。
- 内容是纯文字，且没有任何可交互元素。

### 何时不用

- 内容中有按钮或链接时，使用[气泡卡片](./popover)，提示无法交互。
- 信息重要到不能错过时，写在界面上，不放进悬停。
- 触摸设备是主要场景时，没有悬停。

### 相近组件

- [悬浮卡片](./hover-card)：同样由悬停或聚焦触发，但它是 `aria-modal="false"` 的 `dialog`，有标题与说明，缺省停 700ms 才出、离开 300ms 才收，而文字提示是 `role="tooltip"`，只作为触发器的描述、内容不可聚焦；要预览一个对象（人、文档、商品）时选它。
- [气泡卡片](./popover)：点击才打开，`role="dialog"`，打开后焦点进入浮层，里面可以放按钮、输入框，`modal` 时还能陷住焦点；内容需要交互时选它。

### 特性

- `openDelay` / `closeDelay` 防止指针经过时连续闪烁。
- 同页的提示共用一个接替窗口（`skipDelay`）：横扫一排工具栏钮时提示一个个跟上，不再逐个等延时。
- `XhTooltipProvider`（Web Components 为 `<xh-tooltip-provider>` 容器元素）把子树里的提示放进同一组：组内共用接替窗口、同一时刻只开一个，不同组之间互不接替、互不收起；组上的 `openDelay` / `closeDelay` / `skipDelay` 是组内提示的缺省，提示自己写了就以提示为准。没放进 Provider 的提示同属页面级的那一组。Provider 自身不渲染节点，Web Components 那个元素是 `display: contents`。
- `followCursor` 下跟随中的浮层不接指针，免得挡住触发器上的移动；位置跟手，不做过渡。
- `delegate` 让一个提示管一整个容器，一条工具栏不必每个按钮各包一个提示：
  - trigger 此时是容器，皮肤让它不占盒子。锚点之间换过去时不再等延时、也不重播进场。
  - 指针移出容器或焦点离开容器时收起；按下仍让位给真正的操作，随按下而来的聚焦不打开。
  - 锚点的 `aria-keyshortcuts` 用规范写法（如 `Control+Shift+Z`），按 `platform` 显示成 ⌘⇧Z 或 Ctrl+Shift+Z。文字与快捷键铺在 content 里的 `text` 与 `shortcut` 部件里，排在作者写的箭头之后。
  - 原生禁用的按钮仍收得到指针事件，悬停照样出提示；键盘本来就停不到它。
- `crossOffset`、`flip` 与 `boundary` 原样交给定位引擎，不写就留给引擎缺省。
- content 里的内容缺省常驻、收起只隐藏；`lazyMount` / `unmountOnExit` 改变这一点时，委托模式下组件铺的 `text` 与 `shortcut` 一同挂卸。Web Components 写进 content 里一个 `<template>` 的内容按同一规则挂卸。
- 收起时 `onOpenChange` 带上关闭原因 `reason`：指针移开、等过 `closeDelay` 与同组另一处提示露面把它顶掉报 `hover`；焦点离开、点在提示外报 `interact-outside`；按下触发器报 `close-trigger`；Escape 报 `esc`；`setOpen(false)` 报 `programmatic`。展开时不带。
- 按下触发器即收起，让位给真正的操作；点击带来的那次聚焦不再把提示打开，指针移开再回来、或用键盘聚焦时照常出现。
- 长句在最大宽度内换行，连续长词也会断行，不会把浮层撑出窄屏。
- 默认与[气泡卡片](./popover)同一副浮层面：底、字、边取同一种磨砂材质，两个主题都不反白，与气泡卡片靠一行字的尺寸与控件圆角区分。写了 `tone` 换实心语气底配不透明文字，边界由 on 色 20% 的拼色描边承担（中性描边压在彩色底上看不见）。箭头和气泡同色同边，不画顶部高光；圆角取控件档。
- 正文 14px；内距缺省纵 8 横 12，`sm` 只收纵向（纵 4 横 12），`lg` 纵 12 横 16。
- 进退场与其他锚定列表浮层同一节奏：从锚点一侧短移、淡入放大，退场缩小淡出；入场 `--xh-motion-duration-enter`（200ms），退场 `--xh-motion-duration-exit`（150ms）。

### 组合

- 挂在[图标](./icon)按钮、[切换按钮](./toggle)、[文本截断](./truncate)上。

### 最佳实践

- 一句话说完，超过一行应换其他形式。
- 图标按钮的可访问名称写在按钮上（`aria-label`），提示只是视觉补充。

### 反模式

- 把唯一的操作说明放进提示，触摸用户无法看到。
- 提示内放链接。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-tooltip>` |
| Vue / React 组件 | `XhTooltipArrow` `XhTooltipContent` `XhTooltipPositioner` `XhTooltipProvider` `XhTooltipRoot` `XhTooltipShortcut` `XhTooltipText` `XhTooltipTrigger` |
| Vue 组合式函数 | `useTooltip` |
| 状态机 | `tooltipMachine` |
| 皮肤 | `@xihan-ui/styles/tooltip.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `open` | `boolean` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `placement` | `Placement` |  | 请求的浮层朝向，默认 bottom；空间不足时由定位引擎避让。 |
| `dir` | `Direction` |  | 文字方向，默认 ltr。只改写浮层在行内轴上 start 与 end 的落点。 |
| `offset` | `number` |  | 浮层与锚点的间距（px）。 |
| `crossOffset` | `number` |  | 交叉轴上再挪多少，缺省 0。正值往交叉轴的结束方向挪：落在上下两侧时往行内结束方向（RTL 下向左）， 落在左右两侧时往下；先于翻面与贴边挪位，箭头仍对着触发器中心。 |
| `flip` | `boolean` |  | 空间不足时翻到对侧，默认 true；false 时守着 placement 那一侧，交叉轴贴边挪位照旧。 |
| `boundary` | `Element \| VirtualAnchor \| null` |  | 碰撞边界：提示只在这块区域与视口的交集里摆，翻面与贴边挪位都以交集为界。 收元素或带 getBoundingClientRect() 的对象；缺省只受视口与裁剪祖先约束。 |
| `lazyMount` | `boolean` |  | 第一次展开时才挂载 content 里的内容，默认 false。表格、工具栏里成排的提示收起态各背着一份内容，开了它首屏只建触发器。 positioner 与 content 节点照旧常驻；trigger 只在展开期间指向 content，收起态的提示本来就不进描述。 |
| `unmountOnExit` | `boolean` |  | 收起动画播完后卸载 content 里的内容，默认 false；下次展开重新挂载。 |
| `openDelay` | `number` |  | 悬停进入到展开的等待毫秒，默认 150。 |
| `closeDelay` | `number` |  | 悬停移出到收起的等待毫秒，默认 100。 |
| `skipDelay` | `number` |  | 跳过等待的窗口毫秒，默认 300：另一个提示还开着，或刚收起一个不到这么久时，指向这一个不等 openDelay、 也不播进场，直接接替（上一个随之收起）。0 或负数表示不参与接替，每次都等 openDelay。 |
| `disabled` | `boolean` |  | 只关闭提示本身，不影响被包裹控件的可用性。 |
| `followCursor` | `boolean` |  | 跟随鼠标：由指针打开的提示锚在指针落点上，随指针在 trigger 上移动而更新，默认 false。 触屏没有悬停落点、聚焦打开没有指针，这两种情形退回锚定到 trigger。 |
| `delegate` | `string` |  | 委托模式：值是一个 CSS 选择器。trigger 此时是容器，容器里命中选择器的元素在悬停或键盘聚焦时打开提示， 提示锚在这个元素上；指针或焦点挪到另一个锚点时提示直接换过去。文字取锚点的 data-xh-tooltip， 没写时取锚点的可及名；快捷键取锚点的 aria-keyshortcuts。 |
| `platform` | `KbdPlatform` |  | 委托模式下快捷键按哪个平台的写法显示：auto（缺省）在指向锚点时测一次。 |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定提示的底色与其上的文字色。 |
| `size` | `Size` |  | 尺寸：sm / md / lg，只换内距，三档字号相同。 |
| `translations` | `Partial<TooltipTranslations>` |  |  |
| `onOpenChange` | `(details: TooltipOpenChangeDetails) => void` |  | open 变化意图回调；受控时是唯一出口，非受控时随内部转移一并通知。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `open-change` | `TooltipOpenChangeDetails` | open 状态变化；detail 为 `{ open: boolean, reason?: OverlayCloseReason }`，收起时带关闭原因 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhTooltipRoot` | `default` | `TooltipRootSlotProps` |  |
| `XhTooltipRoot` | `trigger` | — | 触发按钮的内容，压过 trigger-text；委托模式下是装在容器里的一个个锚点。 |
| `XhTooltipRoot` | `content` | — | 提示文字，压过 content。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhTooltipPositioner` | `container` | `() => Element \| null` |  | 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 |
| `XhTooltipProvider` | `openDelay` | `number` |  | 组内提示悬停进入到展开的缺省等待毫秒；提示自己写了就以提示为准。 |
| `XhTooltipProvider` | `closeDelay` | `number` |  | 组内提示悬停移出到收起的缺省等待毫秒。 |
| `XhTooltipProvider` | `skipDelay` | `number` |  | 组内提示的缺省接替窗口毫秒；0 表示组内不接替。 |
| `XhTooltipProvider` | `children` | `ReactNode` |  |  |
| `XhTooltipRoot` | `trigger` | `ReactNode` |  | 触发按钮的内容；委托模式下是装在容器里的一个个锚点。 |
| `XhTooltipRoot` | `content` | `ReactNode` |  | 提示文字。 |
| `XhTooltipRoot` | `children` | `SlotChildren<TooltipRootSlotProps>` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `trigger` | 'open' \| 'closed' |
| `positioner` | 'open' \| 'closed' |
| `content` | 'open' \| 'closed' |

以下名称仅用于内部状态机。

**状态**：`closed` · `opening` · `visible` · `visible.open` · `visible.closing`

**事件**：`POINTER.ENTER` · `POINTER.MOVE` · `POINTER.LEAVE` · `POINTER.DOWN` · `FOCUS` · `BLUR` · `ESCAPE` · `OPEN` · `CLOSE` · `after.openDelay` · `after.closeDelay` · `CONTROLLED.OPEN` · `CONTROLLED.CLOSE`

**判据**：`isOpenControlled` · `isDisabled` · `isFocusOpened` · `hasAnchor`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `open` | `boolean` |  |
| `setOpen` | `(next: boolean) => void` |  |
| `delegated` | `boolean` | 委托模式：trigger 是容器，content 里由组件铺 text 与 shortcut。 |
| `text` | `string` | 委托模式下当前锚点的提示文字；还没有锚点时为空串。 |
| `shortcut` | `string \| null` | 当前锚点的快捷键，按平台写成一串字（⌘⇧Z、Ctrl+Shift+Z）；没有时为 null。 |
| `getTriggerProps` | `() => T['button']` |  |
| `getPositionerProps` | `() => T['element']` |  |
| `getContentProps` | `() => T['element']` |  |
| `getArrowProps` | `() => T['element']` |  |
| `getTextProps` | `() => T['element']` |  |
| `getShortcutProps` | `() => T['element']` |  |
| `isContentMounted` | `(present: boolean) => boolean` | content 里的内容（含委托模式下组件铺的 text 与 shortcut）此刻该不该挂载。`present` 是适配器的退场闸门： 展开中或收起动画还没播完为真。缺省恒为真；lazyMount 下没展开过为假；unmountOnExit 下闸门落下（退场播完）即为假。 positioner 与 content 节点不受它管，一向常驻。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[工具提示（Tooltip）模式](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/#keyboardinteraction)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | not disabled | 焦点进入 trigger 立即展开、离开立即收起，都不走延时 |
| `Escape` | 展开中且本层在层栈栈顶，或 focus in trigger 且等待展开中 | 立即收起，不等 closeDelay；下层浮层不受这一次按键影响 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `trigger` | `aria-describedby` | `content` 部件的 id（条件成立时才出现） |
| `content` | `aria-hidden` | 'true'（条件成立时才出现） |
| `content` | `role` | 'tooltip' |
| `shortcut` | `aria-hidden` | 'true' |
| `arrow` | `aria-hidden` | 'true' |

- 委托模式下提示文字与锚点的名字不同（写了 `data-xh-tooltip`）时，锚点的 `aria-describedby` 引用 `text`；相同就不引用，读屏不念两遍。快捷键只由锚点自己的 `aria-keyshortcuts` 报给读屏。

## 样式参考

### 皮肤

`@xihan-ui/styles/tooltip.css` 按 `[data-scope="tooltip"][data-part="trigger"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-tooltip` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `trigger` | `data-delegate` | '' |
| `trigger` | `data-disabled` | ''（条件成立时才出现） |
| `trigger` | `data-state` | 'open' \| 'closed' |
| `trigger` | `data-xh-own` | 'data-disabled'（条件成立时才出现） |
| `positioner` | `data-follow-cursor` | ''（条件成立时才出现） |
| `positioner` | `data-hidden` | ''（条件成立时才出现） |
| `positioner` | `data-placement` | 定位引擎算出的实际落位 |
| `positioner` | `data-positioned` | ''（条件成立时才出现） |
| `positioner` | `data-state` | 'open' \| 'closed' |
| `content` | `data-instant` | ''（条件成立时才出现） |
| `content` | `data-size` | props.size |
| `content` | `data-state` | 'open' \| 'closed' |
| `content` | `data-tone` | props.tone |
| `content` | `data-xh-ink-surface` | ''（条件成立时才出现） |
| `arrow` | `data-placement` | 定位引擎算出的实际落位 |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-tooltip-arrow-size` | `arrow` | `--xh-_overlay-arrow-size` | `default` | `--xh-overlay-arrow-size` | tooltip 的 arrow 部件 --xh-_overlay-arrow-size 覆盖槽。 |
| `--xh-tooltip-backdrop` | `content` | `-webkit-backdrop-filter`<br>`backdrop-filter` | `default` | `--xh-material-frosted-compact-backdrop` | tooltip 的 content 部件 -webkit-backdrop-filter、backdrop-filter 覆盖槽。 |
| `--xh-tooltip-bg` | `arrow`<br>`content` | `--xh-ink-surface`<br>`background` | `default`<br>`xh-ink-surface` | `--xh-_tooltip-solid` | tooltip 的 arrow、content 部件 --xh-ink-surface、background 覆盖槽。 |
| `--xh-tooltip-border` | `arrow`<br>`content` | `border` | `default` | `--xh-_tooltip-border` | tooltip 的 arrow、content 部件 border 覆盖槽。 |
| `--xh-tooltip-fg` | `content` | `color` | `default` | `--xh-_tooltip-on` | tooltip 的 content 部件 color 覆盖槽。 |
| `--xh-tooltip-font-size` | `content` | `font-size` | `default` | `--xh-_tooltip-font-size` | tooltip 的 content 部件 font-size 覆盖槽。 |
| `--xh-tooltip-highlight` | `content` | `box-shadow` | `default` | `transparent` | tooltip 的 content 部件 box-shadow 覆盖槽。 |
| `--xh-tooltip-layer` | `positioner` | `z-index` | `default` | `--xh-_layer` | tooltip 的 positioner 部件 z-index 覆盖槽。 |
| `--xh-tooltip-max-w` | `content` | `max-inline-size` | `default` | `--xh-overlay-max-w` | tooltip 的 content 部件 max-inline-size 覆盖槽。 |
| `--xh-tooltip-px` | `content` | `padding-inline` | `default` | `--xh-_tooltip-px` | tooltip 的 content 部件 padding-inline 覆盖槽。 |
| `--xh-tooltip-py` | `content` | `padding-block` | `default` | `--xh-_tooltip-py` | tooltip 的 content 部件 padding-block 覆盖槽。 |
| `--xh-tooltip-radius` | `content` | `border-radius` | `default` | `--xh-shape-control` | tooltip 的 content 部件 border-radius 覆盖槽。 |
| `--xh-tooltip-shadow` | `content` | `box-shadow` | `default` | `--xh-material-frosted-compact-shadow` | tooltip 的 content 部件 box-shadow 覆盖槽。 |
| `--xh-tooltip-trigger-gap` | `trigger` | `gap` | `default` | `--xh-control-gap-sm` | tooltip 的 trigger 部件 gap 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：出现（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-overlay-pop-in` · `xh-pop-out` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

皮肤之外还有一段：退场由适配器的退场闸门把关，动画播完才真收起。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
