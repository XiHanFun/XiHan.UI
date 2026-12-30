来源：https://ui.docs.xihanfun.com/components/timeline

# Timeline 时间线

按时间顺序排列的一串事件，每条有标记、连接线与内容。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/timeline" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/timeline.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/timeline" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/timeline" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/timeline.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

一条竖向的事件流：每条一个圆点，圆点之间连一段线，末条的线自动收起

```vue
<script setup lang="ts">
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/vue";

const events = [
  {
    at: "2026-07-01T09:12",
    label: "7 月 1 日 09:12",
    title: "订单已创建",
    description: "下单来源：网页端",
  },
  {
    at: "2026-07-01T10:30",
    label: "7 月 1 日 10:30",
    title: "已发货",
    description: "承运商已揽收",
  },
  {
    at: "2026-07-02T14:05",
    label: "7 月 2 日 14:05",
    title: "已签收",
    description: "本人签收",
  },
];
</script>

<template>
  <XhTimelineRoot style="max-inline-size: 360px">
    <XhTimelineItem v-for="e in events" :key="e.at">
      <XhTimelineIndicator />
      <XhTimelineConnector />
      <XhTimelineContent>
        <!-- datetime 由作者写，组件不代填机读时间 -->
        <XhTimelineTime :datetime="e.at">{{ e.label }}</XhTimelineTime>
        <XhTimelineTitle>{{ e.title }}</XhTimelineTitle>
        <XhTimelineDescription>{{ e.description }}</XhTimelineDescription>
      </XhTimelineContent>
    </XhTimelineItem>
  </XhTimelineRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/react";

const events = [
  {
    at: "2026-07-01T09:12",
    label: "7 月 1 日 09:12",
    title: "订单已创建",
    description: "下单来源：网页端",
  },
  {
    at: "2026-07-01T10:30",
    label: "7 月 1 日 10:30",
    title: "已发货",
    description: "承运商已揽收",
  },
  {
    at: "2026-07-02T14:05",
    label: "7 月 2 日 14:05",
    title: "已签收",
    description: "本人签收",
  },
];

export default function Demo(): ReactNode {
  return (
    <XhTimelineRoot style={{ maxInlineSize: "360px" }}>
      {events.map(e => (
        <XhTimelineItem key={e.at}>
          <XhTimelineIndicator />
          <XhTimelineConnector />
          <XhTimelineContent>
            {/* datetime 由作者写，组件不代填机读时间 */}
            <XhTimelineTime dateTime={e.at}>{e.label}</XhTimelineTime>
            <XhTimelineTitle>{e.title}</XhTimelineTitle>
            <XhTimelineDescription>{e.description}</XhTimelineDescription>
          </XhTimelineContent>
        </XhTimelineItem>
      ))}
    </XhTimelineRoot>
  );
}
```

```html
<xh-timeline>
  <ol data-xh-part="root" style="max-inline-size: 360px">
    <li data-xh-part="item">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <!-- datetime 由作者写，组件不代填机读时间 -->
        <time data-xh-part="time" datetime="2026-07-01T09:12">7 月 1 日 09:12</time>
        <div data-xh-part="title">订单已创建</div>
        <div data-xh-part="description">下单来源：网页端</div>
      </div>
    </li>
    <li data-xh-part="item">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time" datetime="2026-07-01T10:30">7 月 1 日 10:30</time>
        <div data-xh-part="title">已发货</div>
        <div data-xh-part="description">承运商已揽收</div>
      </div>
    </li>
    <li data-xh-part="item">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time" datetime="2026-07-02T14:05">7 月 2 日 14:05</time>
        <div data-xh-part="title">已签收</div>
        <div data-xh-part="description">本人签收</div>
      </div>
    </li>
  </ol>
</xh-timeline>
```

## 组件结构

加粗的是必需部件。

`data-scope="timeline"`：**`root`** · **`item`** · `label` · `indicator` · `connector` · `content` · `title` · `description` · `time`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

给了 `collection` 才铺：`<ol>` 里每条一个 `<li>`，依次是坐标列、圆点、连线与内容，内容里依次是时刻、标题与说明；条目字段与部件同名（`label`、`time`、`title`、`description`），给了哪项才铺哪一块，`datetime` 写成 `<time>` 的机读时间。圆点里的图标与待定项的转圈要用时手写结构。

## 示例

### 语气与尺寸

tone 写在条目上，只为该条的圆点上色，不写 tone 的条目是中性圆点；size 改变圆点直径、条目间距与字号，不传 size 即默认档

```vue
<script setup lang="ts">
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/vue";

// 第一条不写 tone，用 undefined 表达
const events = [
  { tone: undefined, label: "09:12", title: "收到请求", description: "队列长度 3" },
  { tone: "info", label: "09:13", title: "开始构建", description: "拉取依赖" },
  { tone: "warning", label: "09:21", title: "两条依赖有告警", description: "已按锁文件继续" },
  { tone: "danger", label: "09:26", title: "单元测试失败", description: "3 个用例未通过" },
  { tone: "success", label: "09:41", title: "重跑后通过", description: "产物已上传" },
] as const;

// 中间一档不写 size，用 undefined 表达
const sizes = [
  { size: "sm", label: "小" },
  { size: undefined, label: "默认" },
  { size: "lg", label: "大" },
] as const;

const steps = [
  { title: "提交", description: "12 个文件" },
  { title: "合并", description: "两条评审意见" },
];
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-8)">
    <XhTimelineRoot style="max-inline-size: 360px">
      <XhTimelineItem v-for="e in events" :key="e.title" :tone="e.tone">
        <XhTimelineIndicator />
        <XhTimelineConnector />
        <XhTimelineContent>
          <XhTimelineTime>{{ e.label }}</XhTimelineTime>
          <XhTimelineTitle>{{ e.title }}</XhTimelineTitle>
          <XhTimelineDescription>{{ e.description }}</XhTimelineDescription>
        </XhTimelineContent>
      </XhTimelineItem>
    </XhTimelineRoot>

    <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-6)">
      <div v-for="s in sizes" :key="s.label" style="inline-size: 200px">
        <div style="margin-block-end: var(--xh-space-2); color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">
          {{ s.label }}
        </div>
        <XhTimelineRoot :size="s.size">
          <XhTimelineItem v-for="e in steps" :key="e.title">
            <XhTimelineIndicator />
            <XhTimelineConnector />
            <XhTimelineContent>
              <XhTimelineTitle>{{ e.title }}</XhTimelineTitle>
              <XhTimelineDescription>{{ e.description }}</XhTimelineDescription>
            </XhTimelineContent>
          </XhTimelineItem>
        </XhTimelineRoot>
      </div>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/react";

// 第一条不写 tone，用 undefined 表达
const events = [
  { tone: undefined, label: "09:12", title: "收到请求", description: "队列长度 3" },
  { tone: "info", label: "09:13", title: "开始构建", description: "拉取依赖" },
  { tone: "warning", label: "09:21", title: "两条依赖有告警", description: "已按锁文件继续" },
  { tone: "danger", label: "09:26", title: "单元测试失败", description: "3 个用例未通过" },
  { tone: "success", label: "09:41", title: "重跑后通过", description: "产物已上传" },
] as const;

// 中间一档不写 size，用 undefined 表达
const sizes = [
  { size: "sm", label: "小" },
  { size: undefined, label: "默认" },
  { size: "lg", label: "大" },
] as const;

const steps = [
  { title: "提交", description: "12 个文件" },
  { title: "合并", description: "两条评审意见" },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-8)" }}>
      <XhTimelineRoot style={{ maxInlineSize: "360px" }}>
        {events.map(e => (
          <XhTimelineItem key={e.title} tone={e.tone}>
            <XhTimelineIndicator />
            <XhTimelineConnector />
            <XhTimelineContent>
              <XhTimelineTime>{e.label}</XhTimelineTime>
              <XhTimelineTitle>{e.title}</XhTimelineTitle>
              <XhTimelineDescription>{e.description}</XhTimelineDescription>
            </XhTimelineContent>
          </XhTimelineItem>
        ))}
      </XhTimelineRoot>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "var(--xh-space-6)" }}>
        {sizes.map(s => (
          <div key={s.label} style={{ inlineSize: "200px" }}>
            <div
              style={{
                marginBlockEnd: "var(--xh-space-2)",
                color: "var(--xh-fg-muted)",
                fontSize: "var(--xh-text-caption-size)",
              }}
            >
              {s.label}
            </div>
            <XhTimelineRoot size={s.size}>
              {steps.map(e => (
                <XhTimelineItem key={e.title}>
                  <XhTimelineIndicator />
                  <XhTimelineConnector />
                  <XhTimelineContent>
                    <XhTimelineTitle>{e.title}</XhTimelineTitle>
                    <XhTimelineDescription>{e.description}</XhTimelineDescription>
                  </XhTimelineContent>
                </XhTimelineItem>
              ))}
            </XhTimelineRoot>
          </div>
        ))}
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-8)">
  <div style="display: grid">
    <xh-timeline>
      <ol data-xh-part="root" style="max-inline-size: 360px">
        <!-- 第一条不写 tone -->
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <time data-xh-part="time">09:12</time>
            <div data-xh-part="title">收到请求</div>
            <div data-xh-part="description">队列长度 3</div>
          </div>
        </li>
        <li data-xh-part="item" tone="info">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <time data-xh-part="time">09:13</time>
            <div data-xh-part="title">开始构建</div>
            <div data-xh-part="description">拉取依赖</div>
          </div>
        </li>
        <li data-xh-part="item" tone="warning">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <time data-xh-part="time">09:21</time>
            <div data-xh-part="title">两条依赖有告警</div>
            <div data-xh-part="description">已按锁文件继续</div>
          </div>
        </li>
        <li data-xh-part="item" tone="danger">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <time data-xh-part="time">09:26</time>
            <div data-xh-part="title">单元测试失败</div>
            <div data-xh-part="description">3 个用例未通过</div>
          </div>
        </li>
        <li data-xh-part="item" tone="success">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <time data-xh-part="time">09:41</time>
            <div data-xh-part="title">重跑后通过</div>
            <div data-xh-part="description">产物已上传</div>
          </div>
        </li>
      </ol>
    </xh-timeline>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-6)">
    <div style="inline-size: 200px">
      <div style="margin-block-end: var(--xh-space-2); color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">小</div>
      <xh-timeline size="sm">
        <ol data-xh-part="root">
          <li data-xh-part="item">
            <span data-xh-part="indicator"></span>
            <span data-xh-part="connector"></span>
            <div data-xh-part="content">
              <div data-xh-part="title">提交</div>
              <div data-xh-part="description">12 个文件</div>
            </div>
          </li>
          <li data-xh-part="item">
            <span data-xh-part="indicator"></span>
            <span data-xh-part="connector"></span>
            <div data-xh-part="content">
              <div data-xh-part="title">合并</div>
              <div data-xh-part="description">两条评审意见</div>
            </div>
          </li>
        </ol>
      </xh-timeline>
    </div>

    <div style="inline-size: 200px">
      <div style="margin-block-end: var(--xh-space-2); color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">默认</div>
      <!-- 这一档不写 size -->
      <xh-timeline>
        <ol data-xh-part="root">
          <li data-xh-part="item">
            <span data-xh-part="indicator"></span>
            <span data-xh-part="connector"></span>
            <div data-xh-part="content">
              <div data-xh-part="title">提交</div>
              <div data-xh-part="description">12 个文件</div>
            </div>
          </li>
          <li data-xh-part="item">
            <span data-xh-part="indicator"></span>
            <span data-xh-part="connector"></span>
            <div data-xh-part="content">
              <div data-xh-part="title">合并</div>
              <div data-xh-part="description">两条评审意见</div>
            </div>
          </li>
        </ol>
      </xh-timeline>
    </div>

    <div style="inline-size: 200px">
      <div style="margin-block-end: var(--xh-space-2); color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">大</div>
      <xh-timeline size="lg">
        <ol data-xh-part="root">
          <li data-xh-part="item">
            <span data-xh-part="indicator"></span>
            <span data-xh-part="connector"></span>
            <div data-xh-part="content">
              <div data-xh-part="title">提交</div>
              <div data-xh-part="description">12 个文件</div>
            </div>
          </li>
          <li data-xh-part="item">
            <span data-xh-part="indicator"></span>
            <span data-xh-part="connector"></span>
            <div data-xh-part="content">
              <div data-xh-part="title">合并</div>
              <div data-xh-part="description">两条评审意见</div>
            </div>
          </li>
        </ol>
      </xh-timeline>
    </div>
  </div>
</div>
```

### 内容所在的一侧

placement 决定内容落在线的哪一侧；alternate 是逐条交替，线位于中间

```vue
<script setup lang="ts">
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTitle,
} from "@xihan-ui/vue";

// 中间一档不写 placement，用 undefined 表达
const placements = [
  { placement: undefined, label: "默认（内容在结束侧）" },
  { placement: "start", label: "start（内容在起始侧）" },
  { placement: "alternate", label: "alternate（逐条交替）" },
] as const;

const events = [
  { title: "立项", description: "需求评审通过" },
  { title: "开发", description: "三个迭代" },
  { title: "上线", description: "灰度两周" },
];
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 24px">
    <div v-for="p in placements" :key="p.label">
      <div style="margin-block-end: 8px; font-size: 12px">{{ p.label }}</div>
      <XhTimelineRoot :placement="p.placement" style="inline-size: 100%">
        <XhTimelineItem v-for="e in events" :key="e.title">
          <XhTimelineIndicator />
          <XhTimelineConnector />
          <XhTimelineContent>
            <XhTimelineTitle>{{ e.title }}</XhTimelineTitle>
            <XhTimelineDescription>{{ e.description }}</XhTimelineDescription>
          </XhTimelineContent>
        </XhTimelineItem>
      </XhTimelineRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTitle,
} from "@xihan-ui/react";

// 中间一档不写 placement，用 undefined 表达
const placements = [
  { placement: undefined, label: "默认（内容在结束侧）" },
  { placement: "start", label: "start（内容在起始侧）" },
  { placement: "alternate", label: "alternate（逐条交替）" },
] as const;

const events = [
  { title: "立项", description: "需求评审通过" },
  { title: "开发", description: "三个迭代" },
  { title: "上线", description: "灰度两周" },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {placements.map(p => (
        <div key={p.label}>
          <div style={{ marginBlockEnd: "8px", fontSize: "12px" }}>{p.label}</div>
          <XhTimelineRoot placement={p.placement} style={{ inlineSize: "100%" }}>
            {events.map(e => (
              <XhTimelineItem key={e.title}>
                <XhTimelineIndicator />
                <XhTimelineConnector />
                <XhTimelineContent>
                  <XhTimelineTitle>{e.title}</XhTimelineTitle>
                  <XhTimelineDescription>{e.description}</XhTimelineDescription>
                </XhTimelineContent>
              </XhTimelineItem>
            ))}
          </XhTimelineRoot>
        </div>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 24px">
  <div>
    <div style="margin-block-end: 8px; font-size: 12px">默认（内容在结束侧）</div>
    <!-- 这一档不写 placement -->
    <xh-timeline>
      <ol data-xh-part="root" style="inline-size: 100%">
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">立项</div>
            <div data-xh-part="description">需求评审通过</div>
          </div>
        </li>
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">开发</div>
            <div data-xh-part="description">三个迭代</div>
          </div>
        </li>
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">上线</div>
            <div data-xh-part="description">灰度两周</div>
          </div>
        </li>
      </ol>
    </xh-timeline>
  </div>

  <div>
    <div style="margin-block-end: 8px; font-size: 12px">start（内容在起始侧）</div>
    <xh-timeline placement="start">
      <ol data-xh-part="root" style="inline-size: 100%">
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">立项</div>
            <div data-xh-part="description">需求评审通过</div>
          </div>
        </li>
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">开发</div>
            <div data-xh-part="description">三个迭代</div>
          </div>
        </li>
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">上线</div>
            <div data-xh-part="description">灰度两周</div>
          </div>
        </li>
      </ol>
    </xh-timeline>
  </div>

  <div>
    <div style="margin-block-end: 8px; font-size: 12px">alternate（逐条交替）</div>
    <xh-timeline placement="alternate">
      <ol data-xh-part="root" style="inline-size: 100%">
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">立项</div>
            <div data-xh-part="description">需求评审通过</div>
          </div>
        </li>
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">开发</div>
            <div data-xh-part="description">三个迭代</div>
          </div>
        </li>
        <li data-xh-part="item">
          <span data-xh-part="indicator"></span>
          <span data-xh-part="connector"></span>
          <div data-xh-part="content">
            <div data-xh-part="title">上线</div>
            <div data-xh-part="description">灰度两周</div>
          </div>
        </li>
      </ol>
    </xh-timeline>
  </div>
</div>
```

### 横排

orientation="horizontal" 把事件从左向右排列，连线随之转为横向

```vue
<script setup lang="ts">
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/vue";

const events = [
  { tone: "success", label: "Q1", title: "内测" },
  { tone: "success", label: "Q2", title: "公测" },
  { tone: "info", label: "Q3", title: "商业化" },
  { tone: undefined, label: "Q4", title: "海外版" },
] as const;
</script>

<template>
  <XhTimelineRoot orientation="horizontal" style="inline-size: 100%">
    <XhTimelineItem v-for="e in events" :key="e.label" :tone="e.tone">
      <XhTimelineIndicator />
      <XhTimelineConnector />
      <XhTimelineContent>
        <XhTimelineTime>{{ e.label }}</XhTimelineTime>
        <XhTimelineTitle>{{ e.title }}</XhTimelineTitle>
      </XhTimelineContent>
    </XhTimelineItem>
  </XhTimelineRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/react";

const events = [
  { tone: "success", label: "Q1", title: "内测" },
  { tone: "success", label: "Q2", title: "公测" },
  { tone: "info", label: "Q3", title: "商业化" },
  { tone: undefined, label: "Q4", title: "海外版" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhTimelineRoot orientation="horizontal" style={{ inlineSize: "100%" }}>
      {events.map(e => (
        <XhTimelineItem key={e.label} tone={e.tone}>
          <XhTimelineIndicator />
          <XhTimelineConnector />
          <XhTimelineContent>
            <XhTimelineTime>{e.label}</XhTimelineTime>
            <XhTimelineTitle>{e.title}</XhTimelineTitle>
          </XhTimelineContent>
        </XhTimelineItem>
      ))}
    </XhTimelineRoot>
  );
}
```

```html
<xh-timeline orientation="horizontal">
  <ol data-xh-part="root" style="inline-size: 100%">
    <li data-xh-part="item" tone="success">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">Q1</time>
        <div data-xh-part="title">内测</div>
      </div>
    </li>
    <li data-xh-part="item" tone="success">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">Q2</time>
        <div data-xh-part="title">公测</div>
      </div>
    </li>
    <li data-xh-part="item" tone="info">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">Q3</time>
        <div data-xh-part="title">商业化</div>
      </div>
    </li>
    <li data-xh-part="item">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">Q4</time>
        <div data-xh-part="title">海外版</div>
      </div>
    </li>
  </ol>
</xh-timeline>
```

### 坐标列

label 与内容对置：逐条交替排布时时间戳仍停在同一侧，不随内容左右跳动

```vue
<script setup lang="ts">
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineLabel,
  XhTimelineRoot,
  XhTimelineTitle,
} from "@xihan-ui/vue";

const releases = [
  { at: "2026-05-12", title: "1.0.0", description: "首个正式版" },
  { at: "2026-06-30", title: "1.1.0", description: "拖拽排序与滚动条" },
  { at: "2026-08-10", title: "1.2.0", description: "AI 组件族" },
];
</script>

<template>
  <XhTimelineRoot placement="alternate" style="max-inline-size: 520px">
    <XhTimelineItem v-for="r in releases" :key="r.title">
      <XhTimelineLabel>{{ r.at }}</XhTimelineLabel>
      <XhTimelineIndicator />
      <XhTimelineConnector />
      <XhTimelineContent>
        <XhTimelineTitle>{{ r.title }}</XhTimelineTitle>
        <XhTimelineDescription>{{ r.description }}</XhTimelineDescription>
      </XhTimelineContent>
    </XhTimelineItem>
  </XhTimelineRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineLabel,
  XhTimelineRoot,
  XhTimelineTitle,
} from "@xihan-ui/react";

const releases = [
  { at: "2026-05-12", title: "1.0.0", description: "首个正式版" },
  { at: "2026-06-30", title: "1.1.0", description: "拖拽排序与滚动条" },
  { at: "2026-08-10", title: "1.2.0", description: "AI 组件族" },
];

export default function Demo(): ReactNode {
  return (
    <XhTimelineRoot placement="alternate" style={{ maxInlineSize: "520px" }}>
      {releases.map(r => (
        <XhTimelineItem key={r.title}>
          <XhTimelineLabel>{r.at}</XhTimelineLabel>
          <XhTimelineIndicator />
          <XhTimelineConnector />
          <XhTimelineContent>
            <XhTimelineTitle>{r.title}</XhTimelineTitle>
            <XhTimelineDescription>{r.description}</XhTimelineDescription>
          </XhTimelineContent>
        </XhTimelineItem>
      ))}
    </XhTimelineRoot>
  );
}
```

```html
<xh-timeline placement="alternate">
  <ol data-xh-part="root" style="max-inline-size: 520px">
    <li data-xh-part="item">
      <div data-xh-part="label">2026-05-12</div>
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <div data-xh-part="title">1.0.0</div>
        <div data-xh-part="description">首个正式版</div>
      </div>
    </li>
    <li data-xh-part="item">
      <div data-xh-part="label">2026-06-30</div>
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <div data-xh-part="title">1.1.0</div>
        <div data-xh-part="description">拖拽排序与滚动条</div>
      </div>
    </li>
    <li data-xh-part="item">
      <div data-xh-part="label">2026-08-10</div>
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <div data-xh-part="title">1.2.0</div>
        <div data-xh-part="description">AI 组件族</div>
      </div>
    </li>
  </ol>
</xh-timeline>
```

### 自定义圆点

圆点里放了图标就直接显示图标，不垫圆底；颜色随这一条的语气，大小随 size 换档

```vue
<script setup lang="ts">
import { PackageIcon, ReceiptIcon, TruckIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/vue";

const events = [
  { tone: "success", icon: ReceiptIcon, time: "09-26 10:02", title: "已下单", description: "订单号 A-20931" },
  { tone: "success", icon: PackageIcon, time: "09-26 16:40", title: "已出库", description: "上海仓 · 2 件" },
  { tone: "info", icon: TruckIcon, time: "09-27 08:15", title: "运输中", description: "预计明天送达" },
] as const;
</script>

<template>
  <XhTimelineRoot style="max-inline-size: 360px">
    <XhTimelineItem v-for="e in events" :key="e.title" :tone="e.tone">
      <XhTimelineIndicator><XhIcon :icon="e.icon" /></XhTimelineIndicator>
      <XhTimelineConnector />
      <XhTimelineContent>
        <XhTimelineTime>{{ e.time }}</XhTimelineTime>
        <XhTimelineTitle>{{ e.title }}</XhTimelineTitle>
        <XhTimelineDescription>{{ e.description }}</XhTimelineDescription>
      </XhTimelineContent>
    </XhTimelineItem>
  </XhTimelineRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { PackageIcon, ReceiptIcon, TruckIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/react";

const events = [
  { tone: "success", icon: ReceiptIcon, time: "09-26 10:02", title: "已下单", description: "订单号 A-20931" },
  { tone: "success", icon: PackageIcon, time: "09-26 16:40", title: "已出库", description: "上海仓 · 2 件" },
  { tone: "info", icon: TruckIcon, time: "09-27 08:15", title: "运输中", description: "预计明天送达" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhTimelineRoot style={{ maxInlineSize: "360px" }}>
      {events.map(e => (
        <XhTimelineItem key={e.title} tone={e.tone}>
          <XhTimelineIndicator><XhIcon icon={e.icon} /></XhTimelineIndicator>
          <XhTimelineConnector />
          <XhTimelineContent>
            <XhTimelineTime>{e.time}</XhTimelineTime>
            <XhTimelineTitle>{e.title}</XhTimelineTitle>
            <XhTimelineDescription>{e.description}</XhTimelineDescription>
          </XhTimelineContent>
        </XhTimelineItem>
      ))}
    </XhTimelineRoot>
  );
}
```

```html
<xh-timeline>
  <ol data-xh-part="root" style="max-inline-size: 360px">
    <li data-xh-part="item" tone="success">
      <span data-xh-part="indicator">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M5 2.5h14v19l-2.33-1.5-2.34 1.5-2.33-1.5-2.34 1.5-2.33-1.5-2.33 1.5Z"/><path d="M8.5 8h7"/><path d="M8.5 12h7"/><path d="M8.5 16h4"/></svg>
      </span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">09-26 10:02</time>
        <div data-xh-part="title">已下单</div>
        <div data-xh-part="description">订单号 A-20931</div>
      </div>
    </li>
    <li data-xh-part="item" tone="success">
      <span data-xh-part="indicator">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"/><path d="M4 7.5L12 12L20 7.5"/><path d="M12 12v9"/><path d="M8 5.25L16 9.75"/></svg>
      </span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">09-26 16:40</time>
        <div data-xh-part="title">已出库</div>
        <div data-xh-part="description">上海仓 · 2 件</div>
      </div>
    </li>
    <li data-xh-part="item" tone="info">
      <span data-xh-part="indicator">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M14 17.5V6a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v10.5a1 1 0 0 0 1 1h2"/><path d="M9 17.5h6"/><path d="M19 17.5h2a1 1 0 0 0 1-1v-3a1 1 0 0 0-0.29-0.71L18.7 9.3a1 1 0 0 0-0.7-0.3H14"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/></svg>
      </span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">09-27 08:15</time>
        <div data-xh-part="title">运输中</div>
        <div data-xh-part="description">预计明天送达</div>
      </div>
    </li>
  </ol>
</xh-timeline>
```

### 待定项

还在等的那一步写在末尾：圆点换成转圈，文字说明在等什么；办成后换成普通条目

```vue
<script setup lang="ts">
import {
  XhSpinner,
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/vue";

const events = [
  { tone: "success", time: "09-25 14:20", title: "提交报销", description: "差旅费 · ¥3,280" },
  { tone: "success", time: "09-25 17:05", title: "部门经理通过", description: "王五 · 附言“同意”" },
] as const;
</script>

<template>
  <XhTimelineRoot style="max-inline-size: 360px">
    <XhTimelineItem v-for="e in events" :key="e.title" :tone="e.tone">
      <XhTimelineIndicator />
      <XhTimelineConnector />
      <XhTimelineContent>
        <XhTimelineTime>{{ e.time }}</XhTimelineTime>
        <XhTimelineTitle>{{ e.title }}</XhTimelineTitle>
        <XhTimelineDescription>{{ e.description }}</XhTimelineDescription>
      </XhTimelineContent>
    </XhTimelineItem>
    <!-- 待定的一步：没有时刻，只说在等什么 -->
    <XhTimelineItem>
      <XhTimelineIndicator>
        <XhSpinner size="sm" label="等待财务审批" />
      </XhTimelineIndicator>
      <XhTimelineContent>
        <XhTimelineTitle>等待财务审批</XhTimelineTitle>
        <XhTimelineDescription>通常在一个工作日内处理</XhTimelineDescription>
      </XhTimelineContent>
    </XhTimelineItem>
  </XhTimelineRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhSpinner,
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/react";

const events = [
  { tone: "success", time: "09-25 14:20", title: "提交报销", description: "差旅费 · ¥3,280" },
  { tone: "success", time: "09-25 17:05", title: "部门经理通过", description: "王五 · 附言“同意”" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhTimelineRoot style={{ maxInlineSize: "360px" }}>
      {events.map(e => (
        <XhTimelineItem key={e.title} tone={e.tone}>
          <XhTimelineIndicator />
          <XhTimelineConnector />
          <XhTimelineContent>
            <XhTimelineTime>{e.time}</XhTimelineTime>
            <XhTimelineTitle>{e.title}</XhTimelineTitle>
            <XhTimelineDescription>{e.description}</XhTimelineDescription>
          </XhTimelineContent>
        </XhTimelineItem>
      ))}
      {/* 待定的一步：没有时刻，只说在等什么 */}
      <XhTimelineItem>
        <XhTimelineIndicator>
          <XhSpinner size="sm" label="等待财务审批" />
        </XhTimelineIndicator>
        <XhTimelineContent>
          <XhTimelineTitle>等待财务审批</XhTimelineTitle>
          <XhTimelineDescription>通常在一个工作日内处理</XhTimelineDescription>
        </XhTimelineContent>
      </XhTimelineItem>
    </XhTimelineRoot>
  );
}
```

```html
<xh-timeline>
  <ol data-xh-part="root" style="max-inline-size: 360px">
    <li data-xh-part="item" tone="success">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">09-25 14:20</time>
        <div data-xh-part="title">提交报销</div>
        <div data-xh-part="description">差旅费 · ¥3,280</div>
      </div>
    </li>
    <li data-xh-part="item" tone="success">
      <span data-xh-part="indicator"></span>
      <span data-xh-part="connector"></span>
      <div data-xh-part="content">
        <time data-xh-part="time">09-25 17:05</time>
        <div data-xh-part="title">部门经理通过</div>
        <div data-xh-part="description">王五 · 附言“同意”</div>
      </div>
    </li>
    <!-- 待定的一步：没有时刻，只说在等什么 -->
    <li data-xh-part="item">
      <span data-xh-part="indicator">
        <xh-spinner size="sm" label="等待财务审批">
          <span data-xh-part="root"></span>
        </xh-spinner>
      </span>
      <div data-xh-part="content">
        <div data-xh-part="title">等待财务审批</div>
        <div data-xh-part="description">通常在一个工作日内处理</div>
      </div>
    </li>
  </ol>
</xh-timeline>
```

### 数据写法

只给 collection、不写结构时按标准结构铺：一条一个事件，坐标列、时刻、标题与说明给了哪项铺哪项，语气只染该条的圆点

```vue
<script setup lang="ts">
import type { TimelineNode } from "@xihan-ui/headless";
import { XhTimelineRoot } from "@xihan-ui/vue";

const events: TimelineNode[] = [
  { value: "submit", time: "09-25 14:20", datetime: "2026-09-25T14:20", title: "提交报销", description: "差旅费 · ¥3,280", tone: "success" },
  { value: "manager", time: "09-25 17:05", datetime: "2026-09-25T17:05", title: "部门经理通过", description: "附言“同意”", tone: "success" },
  { value: "finance", time: "09-26 10:12", datetime: "2026-09-26T10:12", title: "财务退回", description: "缺少住宿发票", tone: "danger" },
];
</script>

<template>
  <XhTimelineRoot :collection="events" style="max-inline-size: 360px" />
</template>
```

```tsx
import type { TimelineNode } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhTimelineRoot } from "@xihan-ui/react";

const events: TimelineNode[] = [
  { value: "submit", time: "09-25 14:20", datetime: "2026-09-25T14:20", title: "提交报销", description: "差旅费 · ¥3,280", tone: "success" },
  { value: "manager", time: "09-25 17:05", datetime: "2026-09-25T17:05", title: "部门经理通过", description: "附言“同意”", tone: "success" },
  { value: "finance", time: "09-26 10:12", datetime: "2026-09-26T10:12", title: "财务退回", description: "缺少住宿发票", tone: "danger" },
];

export default function Demo(): ReactNode {
  return <XhTimelineRoot collection={events} style={{ maxInlineSize: 360 }} />;
}
```

```html
<xh-timeline id="timeline-collection">
  <ol data-xh-part="root" style="max-inline-size: 360px"></ol>
</xh-timeline>

<script type="module">
  document.getElementById("timeline-collection").collection = [
    { value: "submit", time: "09-25 14:20", datetime: "2026-09-25T14:20", title: "提交报销", description: "差旅费 · ¥3,280", tone: "success" },
    { value: "manager", time: "09-25 17:05", datetime: "2026-09-25T17:05", title: "部门经理通过", description: "附言“同意”", tone: "success" },
    { value: "finance", time: "09-26 10:12", datetime: "2026-09-26T10:12", title: "财务退回", description: "缺少住宿发票", tone: "danger" },
  ];
</script>
```

## 设计指引

### 何时使用

- 展示已经发生的事件序列：审批记录、物流轨迹、变更历史。

### 何时不用

- 表达后续步骤时，使用[步骤条](./steps)：时间线是回顾，步骤条是前瞻。
- 事件之间没有时间关系时，使用[列表](./list)。

### 相近组件

- [步骤条](./steps)：一个流程的若干步与当前所在的一步（`value`），每一步有状态，步骤可以点击切换（`tab` / `tabpanel`）；本组件只罗列已经发生的事件（`list` / `listitem`），不可交互。引导用户往下走时选它。
- [列表](./list)：同构条目，没有标记点与连接线，每条可以放媒体与操作位；条目之间没有先后关系时选它。

### 特性

- 逐条可以有自己的语气（成功 / 失败 / 进行中）。
- 圆点里放图标或加载环就直接显示它本身，颜色随语气、大小随 `size`；同一条线里可以与普通圆点混用，轴线仍对齐。要落在圆底上时，在根上给 `--xh-timeline-indicator-bg`、`--xh-timeline-indicator-fg` 与 `--xh-timeline-indicator-size`。
- `label` 列与内容对置：逐条交替排布时坐标不随内容左右跳动。

### 组合

- 时间位放[时间戳](./timestamp)；内容内放[卡片](./card)或[描述列表](./descriptions)。

### 最佳实践

- 顺序保持一致：始终最新在上，或始终最早在上，不混用。
- 每条写明时刻，只写“刚刚”在回溯时没有价值。

### 反模式

- 条数很多却不折叠，一条时间线占据十屏。
- 用颜色区分事件类型却不提供文字。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-timeline>` |
| Vue / React 组件 | `XhTimelineConnector` `XhTimelineContent` `XhTimelineDescription` `XhTimelineIndicator` `XhTimelineItem` `XhTimelineLabel` `XhTimelineRoot` `XhTimelineTime` `XhTimelineTitle` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/timeline.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `collection` | `readonly TimelineNode[]` |  | 事件数据：给了且不写结构时（Vue 不写默认插槽、React 不给 children、Web Components 只写 root）按它铺出标准结构。 作者手写结构时不读它。 |
| `orientation` | `Orientation` |  | 事件排列方向：vertical 自上而下、horizontal 自起点向终点，默认 vertical。 |
| `placement` | `TimelinePlacement` |  | 内容位于线的哪一侧：start / end / alternate，未提供时内容落在结束侧。 |
| `size` | `Size` |  | 尺寸：sm / md / lg，决定圆点直径、条目间距与字号。 |

### TimelineNode

`collection` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` |  | 条目身份，同一条时间线里唯一；不写时取下标。 |
| `label` | `string` |  | 与内容对置的那一列：这一条的坐标（日期、版本号）。 |
| `time` | `string` |  | 时刻文本，铺进 time。 |
| `datetime` | `string` |  | time 的机读时间（`&lt;time datetime&gt;`）；组件拿不到时区与精度，不代填，给了才写。 |
| `title` | `string` |  | 事件标题。 |
| `description` | `string` |  | 标题下的说明。 |
| `tone` | `Tone` |  | 该条的语气，只为该条的圆点上色。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhTimelineItem` | `tone` | `Tone` |  | 该条的语气，只在本条内生效，下传给它自己的圆点。 |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `collection` | `readonly TimelineNodeMeta[]` | 由 collection 推导的条目元信息，按数据顺序排列；未提供 collection 时为空数组。 |
| `getRootProps` | `() => T['element']` |  |
| `getItemProps` | `() => T['element']` |  |
| `getLabelProps` | `() => T['element']` | 与内容对置的一列，放置该条的坐标；排布随整条线的方向与侧别变化。 |
| `getIndicatorProps` | `(props: TimelineItemProps) => T['element']` | 圆点的语气取自它所属的条目。 |
| `getConnectorProps` | `() => T['element']` |  |
| `getContentProps` | `() => T['element']` |  |
| `getTitleProps` | `() => T['element']` |  |
| `getDescriptionProps` | `() => T['element']` |  |
| `getTimeProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

[WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) 没有与之对应的组件模式。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `role` | 'list' |
| `item` | `role` | 'listitem' |
| `indicator` | `aria-hidden` | 'true' |
| `connector` | `aria-hidden` | 'true' |

## 样式参考

### 皮肤

`@xihan-ui/styles/timeline.css` 按 `[data-scope="timeline"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-timeline` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |
| `root` | `data-placement` | 'start' \| 'end' \| 'alternate'（条件成立时才出现） |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `item` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |
| `item` | `data-placement` | 'start' \| 'end' \| 'alternate'（条件成立时才出现） |
| `label` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |
| `label` | `data-placement` | 'start' \| 'end' \| 'alternate'（条件成立时才出现） |
| `indicator` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `connector` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-timeline-connector-bg` | `connector` | `background` | `default` | `--xh-border-default` | timeline 的 connector 部件 background 覆盖槽。 |
| `--xh-timeline-connector-min-length` | `connector`<br>`item` | `min-block-size`<br>`min-inline-size` | `@media (min-width: 768px)`<br>`default`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-space-4` | timeline 的 connector、item 部件 min-block-size、min-inline-size 覆盖槽。 |
| `--xh-timeline-connector-radius` | `connector` | `border-radius` | `default` | `--xh-shape-pill` | timeline 的 connector 部件 border-radius 覆盖槽。 |
| `--xh-timeline-connector-thickness` | `connector`<br>`item` | `block-size`<br>`inline-size` | `@media (min-width: 768px)`<br>`default`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-stroke-thin` | timeline 的 connector、item 部件 block-size、inline-size 覆盖槽。 |
| `--xh-timeline-content-gap` | `content` | `gap` | `default` | `--xh-space-1` | timeline 的 content 部件 gap 覆盖槽。 |
| `--xh-timeline-content-pb` | `content`<br>`item` | `padding-block-end` | `@media (min-width: 768px)`<br>`nth-child(even)`<br>`orientation=horizontal`<br>`placement=alternate`<br>`placement=start` | `--xh-space-4` | timeline 的 content、item 部件 padding-block-end 覆盖槽。 |
| `--xh-timeline-content-pt` | `content`<br>`item` | `padding-block-start` | `@media (min-width: 768px)`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-space-4` | timeline 的 content、item 部件 padding-block-start 覆盖槽。 |
| `--xh-timeline-description-fg` | `description` | `color` | `default` | `--xh-fg-muted` | timeline 的 description 部件 color 覆盖槽。 |
| `--xh-timeline-description-font-size` | `description` | `font-size` | `default` | `--xh-text-secondary-size` | timeline 的 description 部件 font-size 覆盖槽。 |
| `--xh-timeline-fg` | `root` | `color` | `default` | `--xh-fg-default` | timeline 的 root 部件 color 覆盖槽。 |
| `--xh-timeline-gutter` | `item` | `column-gap` | `default` | `--xh-_timeline-gutter` | timeline 的 item 部件 column-gap 覆盖槽。 |
| `--xh-timeline-icon-size` | `connector`<br>`indicator`<br>`item`<br>`root` | `--xh-icon-size`<br>`block-size`<br>`inline-size`<br>`margin-block`<br>`margin-block-end`<br>`margin-block-start`<br>`margin-inline` | `@media (min-width: 768px)`<br>`has(> *)`<br>`has(> [data-scope='timeline'][data-part='item'] > [data-scope='timeline'][data-part='indicator'] > *)`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-_timeline-icon-size` | timeline 的 connector、indicator、item、root 部件 --xh-icon-size、block-size、inline-size、margin-block、margin-block-end、margin-block-start、margin-inline 覆盖槽。 |
| `--xh-timeline-indicator-bg` | `indicator` | `background` | `default`<br>`has(> *)` | `--xh-_tone-soft`<br>`transparent` | timeline 的 indicator 部件 background 覆盖槽。 |
| `--xh-timeline-indicator-fg` | `indicator` | `color` | `default`<br>`has(> *)` | `--xh-_tone-on`<br>`--xh-_tone-soft` | timeline 的 indicator 部件 color 覆盖槽。 |
| `--xh-timeline-indicator-font-size` | `indicator` | `font-size` | `default` | `--xh-_timeline-caption-font-size` | timeline 的 indicator 部件 font-size 覆盖槽。 |
| `--xh-timeline-indicator-radius` | `indicator` | `border-radius` | `default` | `--xh-shape-circle` | timeline 的 indicator 部件 border-radius 覆盖槽。 |
| `--xh-timeline-indicator-size` | `connector`<br>`indicator`<br>`item`<br>`root` | `block-size`<br>`inline-size`<br>`margin-block`<br>`margin-block-end`<br>`margin-block-start`<br>`margin-inline` | `@media (min-width: 768px)`<br>`default`<br>`has(> *)`<br>`has(> [data-scope='timeline'][data-part='item'] > [data-scope='timeline'][data-part='indicator'] > *)`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-_timeline-dot-size`<br>`--xh-timeline-icon-size` | timeline 的 connector、indicator、item、root 部件 block-size、inline-size、margin-block、margin-block-end、margin-block-start、margin-inline 覆盖槽。 |
| `--xh-timeline-item-gap` | `content`<br>`item` | `padding-block-end`<br>`padding-inline-end` | `@media (min-width: 768px)`<br>`default`<br>`has(> [data-scope='timeline'][data-part='label'])`<br>`orientation=horizontal` | `--xh-_timeline-item-gap` | timeline 的 content、item 部件 padding-block-end、padding-inline-end 覆盖槽。 |
| `--xh-timeline-label-fg` | `label` | `color` | `default` | `--xh-fg-subtle` | timeline 的 label 部件 color 覆盖槽。 |
| `--xh-timeline-label-font-size` | `label` | `font-size` | `default` | `--xh-_timeline-caption-font-size` | timeline 的 label 部件 font-size 覆盖槽。 |
| `--xh-timeline-time-fg` | `time` | `color` | `default` | `--xh-fg-subtle` | timeline 的 time 部件 color 覆盖槽。 |
| `--xh-timeline-time-font-size` | `time` | `font-size` | `default` | `--xh-_timeline-caption-font-size` | timeline 的 time 部件 font-size 覆盖槽。 |
| `--xh-timeline-title-fg` | `title` | `color` | `default` | `--xh-fg-default` | timeline 的 title 部件 color 覆盖槽。 |
| `--xh-timeline-title-font-size` | `connector`<br>`indicator`<br>`item`<br>`label`<br>`root`<br>`title` | `font-size`<br>`line-height`<br>`margin-block-end`<br>`margin-block-start` | `default` | `--xh-_timeline-title-font-size` | timeline 的 connector、indicator、item、label、root、title 部件 font-size、line-height、margin-block-end、margin-block-start 覆盖槽。 |
| `--xh-timeline-title-font-weight` | `title` | `font-weight` | `default` | `--xh-text-label-weight` | timeline 的 title 部件 font-weight 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态（见[动效规范](../design/motion#角色)）。

`background-color` · `color` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### 响应式

皮肤按视口分档：`min-width: 768px`。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
