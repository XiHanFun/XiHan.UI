来源：https://ui.docs.xihanfun.com/components/empty-state

# EmptyState 空状态

没有数据时的占位区域：说明为什么为空，以及可以做什么。

空状态与结果页共用同一套结构：图标、标题、说明、操作四段与整页结果完全一致，404、403、500 等结果页也使用本组件。`status` 只接受这三个状态码，只落为 root 的 `data-status`，皮肤据此把图标区并入最接近的一族语气色，不改变语义、不带插画资源；成功、警示、出错、提示等通用结果使用全库统一的 `tone` 轴。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/empty-state" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/empty-state.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/empty-state" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/empty-state" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/empty-state.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

图标、标题、说明、操作四个槽都可选，只有 root 是必需的

```vue
<script setup lang="ts">
import {
  XhButton,
  XhEmptyStateAction,
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
} from "@xihan-ui/vue";
</script>

<template>
  <XhEmptyStateRoot style="inline-size: 100%">
    <!-- 图标是装饰性的，内容由作者塞：字形、内联 svg 都行 -->
    <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
    <XhEmptyStateTitle>还没有任何工单</XhEmptyStateTitle>
    <XhEmptyStateDescription>
      新建一条工单，或者换个筛选条件再看看。
    </XhEmptyStateDescription>
    <XhEmptyStateAction>
      <XhButton variant="solid">新建工单</XhButton>
      <XhButton variant="ghost">清空筛选</XhButton>
    </XhEmptyStateAction>
  </XhEmptyStateRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhEmptyStateAction,
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhEmptyStateRoot style={{ inlineSize: "100%" }}>
      {/* 图标是装饰性的，内容由作者塞：字形、内联 svg 都行 */}
      <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
      <XhEmptyStateTitle>还没有任何工单</XhEmptyStateTitle>
      <XhEmptyStateDescription>
        新建一条工单，或者换个筛选条件再看看。
      </XhEmptyStateDescription>
      <XhEmptyStateAction>
        <XhButton variant="solid">新建工单</XhButton>
        <XhButton variant="ghost">清空筛选</XhButton>
      </XhEmptyStateAction>
    </XhEmptyStateRoot>
  );
}
```

```html
<xh-empty-state>
  <div data-xh-part="root" style="inline-size: 100%">
    <!-- 图标是装饰性的，内容由作者塞：字形、内联 svg 都行 -->
    <span data-xh-part="indicator">∅</span>
    <p data-xh-part="title">还没有任何工单</p>
    <p data-xh-part="description">新建一条工单，或者换个筛选条件再看看。</p>
    <div data-xh-part="action">
      <xh-button variant="solid">
        <button data-xh-part="root">新建工单</button>
      </xh-button>
      <xh-button variant="ghost">
        <button data-xh-part="root">清空筛选</button>
      </xh-button>
    </div>
  </div>
</xh-empty-state>
```

## 组件结构

加粗的是必需部件。

`data-scope="empty-state"`：**`root`** · `media` · `indicator` · `title` · `description` · `action`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

依次铺插画、图标、标题、说明、操作，给了哪段才铺哪段。标题与说明取 `title`、`description` 或同名插槽，插画、图标与操作区只来自插槽。Vue 是 `media`、`indicator`、`title`、`description`、`action` 五个具名插槽，React 是同名的五个属性，Web Components 是宿主直接子节点上的同名 `slot`；Web Components 的标题文字写作 `title-text`，宿主上的全局 `title` 会出浏览器原生提示。

## 示例

### 语气与尺寸

tone 为图标区上语气色，与全库同一根轴，绘制什么图标仍由作者放置；size 只改变留白与字号，语义不变，不传即 md

```vue
<script setup lang="ts">
import { CheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from "@xihan-ui/icons";
import {
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
  XhIcon,
} from "@xihan-ui/vue";

const results = [
  { tone: "success", glyph: CheckIcon, title: "全部导入成功", description: "128 条记录已入库。" },
  { tone: "warning", glyph: TriangleAlertIcon, title: "部分行被跳过", description: "有 6 行缺少必填字段。" },
  { tone: "danger", glyph: XIcon, title: "导入没有完成", description: "这次改动已经整体回滚。" },
  { tone: "info", glyph: InfoIcon, title: "任务已排队", description: "前面还有 3 个任务在跑。" },
] as const;
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: var(--xh-space-8)">
    <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-4)">
      <!-- 随页面一起出现的静态结果，不是就地更新的活区，所以关掉播报 -->
      <XhEmptyStateRoot
        v-for="r in results"
        :key="r.tone"
        :tone="r.tone"
        live="off"
        size="sm"
        style="inline-size: 200px"
      >
        <XhEmptyStateIndicator><XhIcon :icon="r.glyph" /></XhEmptyStateIndicator>
        <XhEmptyStateTitle>{{ r.title }}</XhEmptyStateTitle>
        <XhEmptyStateDescription>{{ r.description }}</XhEmptyStateDescription>
      </XhEmptyStateRoot>
    </div>

    <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-4)">
      <XhEmptyStateRoot size="sm" style="inline-size: 220px">
        <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
        <XhEmptyStateTitle>sm</XhEmptyStateTitle>
        <XhEmptyStateDescription>塞进侧栏或卡片里的那一档。</XhEmptyStateDescription>
      </XhEmptyStateRoot>

      <XhEmptyStateRoot style="inline-size: 220px">
        <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
        <XhEmptyStateTitle>md</XhEmptyStateTitle>
        <XhEmptyStateDescription>缺省档，列表与表格用它。</XhEmptyStateDescription>
      </XhEmptyStateRoot>

      <XhEmptyStateRoot size="lg" style="inline-size: 220px">
        <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
        <XhEmptyStateTitle>lg</XhEmptyStateTitle>
        <XhEmptyStateDescription>整页只有这一块时用它。</XhEmptyStateDescription>
      </XhEmptyStateRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { CheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from "@xihan-ui/icons";
import {
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
  XhIcon,
} from "@xihan-ui/react";

const results = [
  { tone: "success", glyph: CheckIcon, title: "全部导入成功", description: "128 条记录已入库。" },
  { tone: "warning", glyph: TriangleAlertIcon, title: "部分行被跳过", description: "有 6 行缺少必填字段。" },
  { tone: "danger", glyph: XIcon, title: "导入没有完成", description: "这次改动已经整体回滚。" },
  { tone: "info", glyph: InfoIcon, title: "任务已排队", description: "前面还有 3 个任务在跑。" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-8)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "var(--xh-space-4)" }}>
        {/* 随页面一起出现的静态结果，不是就地更新的活区，所以关掉播报 */}
        {results.map(r => (
          <XhEmptyStateRoot
            key={r.tone}
            tone={r.tone}
            live="off"
            size="sm"
            style={{ inlineSize: "200px" }}
          >
            <XhEmptyStateIndicator><XhIcon icon={r.glyph} /></XhEmptyStateIndicator>
            <XhEmptyStateTitle>{r.title}</XhEmptyStateTitle>
            <XhEmptyStateDescription>{r.description}</XhEmptyStateDescription>
          </XhEmptyStateRoot>
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "var(--xh-space-4)" }}>
        <XhEmptyStateRoot size="sm" style={{ inlineSize: "220px" }}>
          <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
          <XhEmptyStateTitle>sm</XhEmptyStateTitle>
          <XhEmptyStateDescription>塞进侧栏或卡片里的那一档。</XhEmptyStateDescription>
        </XhEmptyStateRoot>

        <XhEmptyStateRoot style={{ inlineSize: "220px" }}>
          <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
          <XhEmptyStateTitle>md</XhEmptyStateTitle>
          <XhEmptyStateDescription>缺省档，列表与表格用它。</XhEmptyStateDescription>
        </XhEmptyStateRoot>

        <XhEmptyStateRoot size="lg" style={{ inlineSize: "220px" }}>
          <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
          <XhEmptyStateTitle>lg</XhEmptyStateTitle>
          <XhEmptyStateDescription>整页只有这一块时用它。</XhEmptyStateDescription>
        </XhEmptyStateRoot>
      </div>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: var(--xh-space-8)">
  <!-- 随页面一起出现的静态结果，不是就地更新的活区，所以关掉播报 -->
  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-4)">
    <xh-empty-state tone="success" live="off" size="sm">
      <div data-xh-part="root" style="inline-size: 200px">
        <span data-xh-part="indicator"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5L9.5 18L20 6"/></svg></span>
        <p data-xh-part="title">全部导入成功</p>
        <p data-xh-part="description">128 条记录已入库。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state tone="warning" live="off" size="sm">
      <div data-xh-part="root" style="inline-size: 200px">
        <span data-xh-part="indicator"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4L21 20H3Z"/><path d="M12 10V14"/><path d="M12 17.5h.01"/></svg></span>
        <p data-xh-part="title">部分行被跳过</p>
        <p data-xh-part="description">有 6 行缺少必填字段。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state tone="danger" live="off" size="sm">
      <div data-xh-part="root" style="inline-size: 200px">
        <span data-xh-part="indicator"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6L18 18"/><path d="M18 6L6 18"/></svg></span>
        <p data-xh-part="title">导入没有完成</p>
        <p data-xh-part="description">这次改动已经整体回滚。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state tone="info" live="off" size="sm">
      <div data-xh-part="root" style="inline-size: 200px">
        <span data-xh-part="indicator"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11V16.5"/><path d="M12 7.5h.01"/></svg></span>
        <p data-xh-part="title">任务已排队</p>
        <p data-xh-part="description">前面还有 3 个任务在跑。</p>
      </div>
    </xh-empty-state>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-4)">
    <xh-empty-state size="sm">
      <div data-xh-part="root" style="inline-size: 220px">
        <span data-xh-part="indicator">∅</span>
        <p data-xh-part="title">sm</p>
        <p data-xh-part="description">塞进侧栏或卡片里的那一档。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state>
      <div data-xh-part="root" style="inline-size: 220px">
        <span data-xh-part="indicator">∅</span>
        <p data-xh-part="title">md</p>
        <p data-xh-part="description">缺省档，列表与表格用它。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state size="lg">
      <div data-xh-part="root" style="inline-size: 220px">
        <span data-xh-part="indicator">∅</span>
        <p data-xh-part="title">lg</p>
        <p data-xh-part="description">整页只有这一块时用它。</p>
      </div>
    </xh-empty-state>
  </div>
</div>
```

### 播报方式

默认 polite 使 root 成为活区，筛选完成后就地播报；off 使它只是一个普通容器

```vue
<script setup lang="ts">
import {
  XhButton,
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
  XhInputGroupRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const keyword = ref("曦寒");
const hits = ref<string[]>([]);

function search(): void {
  // 演示用：偶数长度的关键词当作有结果
  hits.value = keyword.value.length % 2 === 0 ? ["一条命中的记录"] : [];
}
</script>

<template>
  <div style="inline-size: 100%; display: grid; gap: 12px">
    <XhInputGroupRoot>
      <XhTextFieldRoot v-model:value="keyword" type="search">
        <XhTextFieldControl>
          <XhTextFieldInput aria-label="关键词" />
        </XhTextFieldControl>
      </XhTextFieldRoot>
      <XhButton variant="outline" @click="search">搜索</XhButton>
    </XhInputGroupRoot>

    <!-- 结果换成空的那一刻，读屏会在不打断当前朗读的前提下把标题念出来 -->
    <XhEmptyStateRoot v-if="!hits.length" live="polite">
      <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
      <XhEmptyStateTitle>没有匹配「{{ keyword }}」的结果</XhEmptyStateTitle>
      <XhEmptyStateDescription>换个词，或者去掉几个筛选条件。</XhEmptyStateDescription>
    </XhEmptyStateRoot>
    <p v-else style="margin: 0">{{ hits[0] }}</p>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
  XhInputGroupRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [keyword, setKeyword] = useState("曦寒");
  const [hits, setHits] = useState<string[]>([]);

  function search(): void {
    // 演示用：偶数长度的关键词当作有结果
    setHits(keyword.length % 2 === 0 ? ["一条命中的记录"] : []);
  }

  return (
    <div style={{ inlineSize: "100%", display: "grid", gap: "12px" }}>
      <XhInputGroupRoot>
        <XhTextFieldRoot
          value={keyword}
          onValueChange={details => setKeyword(details.value)}
          type="search"
        >
          <XhTextFieldControl>
            <XhTextFieldInput aria-label="关键词" />
          </XhTextFieldControl>
        </XhTextFieldRoot>
        <XhButton variant="outline" onClick={search}>搜索</XhButton>
      </XhInputGroupRoot>

      {/* 结果换成空的那一刻，读屏会在不打断当前朗读的前提下把标题念出来 */}
      {hits.length
        ? <p style={{ margin: 0 }}>{hits[0]}</p>
        : (
            <XhEmptyStateRoot live="polite">
              <XhEmptyStateIndicator>∅</XhEmptyStateIndicator>
              <XhEmptyStateTitle>{`没有匹配「${keyword}」的结果`}</XhEmptyStateTitle>
              <XhEmptyStateDescription>换个词，或者去掉几个筛选条件。</XhEmptyStateDescription>
            </XhEmptyStateRoot>
          )}
    </div>
  );
}
```

```html
<div id="empty-state-live" style="inline-size: 100%; display: grid; gap: 12px">
  <xh-input-group>
    <div data-xh-part="root">
      <xh-text-field id="empty-state-live-keyword" type="search" default-value="曦寒">
        <div data-xh-part="root">
          <div data-xh-part="control">
            <input data-xh-part="input" aria-label="关键词" />
          </div>
        </div>
      </xh-text-field>
      <xh-button id="empty-state-live-search" variant="outline">
        <button data-xh-part="root">搜索</button>
      </xh-button>
    </div>
  </xh-input-group>

  <!-- 结果换成空的那一刻，读屏会在不打断当前朗读的前提下把标题念出来 -->
  <xh-empty-state live="polite">
    <div data-xh-part="root" id="empty-state-live-root">
      <span data-xh-part="indicator">∅</span>
      <p data-xh-part="title" id="empty-state-live-title">没有匹配「曦寒」的结果</p>
      <p data-xh-part="description">换个词，或者去掉几个筛选条件。</p>
    </div>
  </xh-empty-state>
  <p id="empty-state-live-hit" hidden style="margin: 0">一条命中的记录</p>
</div>

<script type="module">
  // 演示用：偶数长度的关键词当作有结果
  const title = document.getElementById("empty-state-live-title");
  const root = document.getElementById("empty-state-live-root");
  const hit = document.getElementById("empty-state-live-hit");
  // 文本框非受控，报上来的新值记在这里，按下搜索时再用
  let keyword = "曦寒";
  document.getElementById("empty-state-live-keyword").addEventListener("value-change", (event) => {
    keyword = event.detail.value;
  });
  document.getElementById("empty-state-live-search").addEventListener("click", () => {
    const found = keyword.length % 2 === 0;
    title.textContent = `没有匹配「${keyword}」的结果`;
    // 活区节点常挂着，两块用 hidden 互相收起
    root.hidden = found;
    hit.hidden = !found;
  });
</script>
```

### 用作结果页

同一套部件也承载 404、403 等结果：status 为图标区上语气色，操作槽中放置回退出口

```vue
<script setup lang="ts">
import {
  XhButton,
  XhEmptyStateAction,
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
} from "@xihan-ui/vue";

const results = [
  {
    status: "404" as const,
    glyph: "?",
    title: "404 页面不存在",
    description: "地址可能敲错了，或者这条记录已经被删掉。",
    action: "回到首页",
  },
  {
    status: "403" as const,
    glyph: "⊘",
    title: "403 没有权限",
    description: "这块内容需要更高的角色，找管理员要一下。",
    action: "申请权限",
  },
  {
    status: "500" as const,
    glyph: "!",
    title: "500 服务出错",
    description: "请求没能处理完，稍后再试一次。",
    action: "重试",
  },
];
</script>

<template>
  <!-- 随页面一起出现的静态结果，不是就地更新的活区，所以关掉播报 -->
  <XhEmptyStateRoot
    v-for="r in results"
    :key="r.title"
    :status="r.status"
    live="off"
    size="sm"
    style="inline-size: 240px"
  >
    <XhEmptyStateIndicator>{{ r.glyph }}</XhEmptyStateIndicator>
    <XhEmptyStateTitle>{{ r.title }}</XhEmptyStateTitle>
    <XhEmptyStateDescription>{{ r.description }}</XhEmptyStateDescription>
    <XhEmptyStateAction>
      <XhButton size="sm" variant="outline">{{ r.action }}</XhButton>
    </XhEmptyStateAction>
  </XhEmptyStateRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhEmptyStateAction,
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
} from "@xihan-ui/react";

const results = [
  {
    status: "404" as const,
    glyph: "?",
    title: "404 页面不存在",
    description: "地址可能敲错了，或者这条记录已经被删掉。",
    action: "回到首页",
  },
  {
    status: "403" as const,
    glyph: "⊘",
    title: "403 没有权限",
    description: "这块内容需要更高的角色，找管理员要一下。",
    action: "申请权限",
  },
  {
    status: "500" as const,
    glyph: "!",
    title: "500 服务出错",
    description: "请求没能处理完，稍后再试一次。",
    action: "重试",
  },
];

export default function Demo(): ReactNode {
  return (
    <>
      {/* 随页面一起出现的静态结果，不是就地更新的活区，所以关掉播报 */}
      {results.map(r => (
        <XhEmptyStateRoot
          key={r.title}
          status={r.status}
          live="off"
          size="sm"
          style={{ inlineSize: "240px" }}
        >
          <XhEmptyStateIndicator>{r.glyph}</XhEmptyStateIndicator>
          <XhEmptyStateTitle>{r.title}</XhEmptyStateTitle>
          <XhEmptyStateDescription>{r.description}</XhEmptyStateDescription>
          <XhEmptyStateAction>
            <XhButton size="sm" variant="outline">{r.action}</XhButton>
          </XhEmptyStateAction>
        </XhEmptyStateRoot>
      ))}
    </>
  );
}
```

```html
<!-- 随页面一起出现的静态结果，不是就地更新的活区，所以关掉播报 -->
<xh-empty-state status="404" live="off" size="sm">
  <div data-xh-part="root" style="inline-size: 240px">
    <span data-xh-part="indicator">?</span>
    <p data-xh-part="title">404 页面不存在</p>
    <p data-xh-part="description">地址可能敲错了，或者这条记录已经被删掉。</p>
    <div data-xh-part="action">
      <xh-button size="sm" variant="outline">
        <button data-xh-part="root">回到首页</button>
      </xh-button>
    </div>
  </div>
</xh-empty-state>

<xh-empty-state status="403" live="off" size="sm">
  <div data-xh-part="root" style="inline-size: 240px">
    <span data-xh-part="indicator">⊘</span>
    <p data-xh-part="title">403 没有权限</p>
    <p data-xh-part="description">这块内容需要更高的角色，找管理员要一下。</p>
    <div data-xh-part="action">
      <xh-button size="sm" variant="outline">
        <button data-xh-part="root">申请权限</button>
      </xh-button>
    </div>
  </div>
</xh-empty-state>

<xh-empty-state status="500" live="off" size="sm">
  <div data-xh-part="root" style="inline-size: 240px">
    <span data-xh-part="indicator">!</span>
    <p data-xh-part="title">500 服务出错</p>
    <p data-xh-part="description">请求没能处理完，稍后再试一次。</p>
    <div data-xh-part="action">
      <xh-button size="sm" variant="outline">
        <button data-xh-part="root">重试</button>
      </xh-button>
    </div>
  </div>
</xh-empty-state>
```

### 图标自带语气

图标槽中放置一个带 tone 的图标，着色落在图标自身上，不经过根上的 tone

```vue
<script setup lang="ts">
import {
  XhButton,
  XhEmptyStateAction,
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
  XhIcon,
} from "@xihan-ui/vue";

const CheckCircleIcon = {
  name: "check-circle",
  viewBox: "0 0 24 24",
  attrs: {
    "fill": "none",
    "stroke": "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
  nodes: [
    { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
    { tag: "path", attrs: { d: "M8 12.5L11 15.5L16 9" } },
  ],
} as const;

const AlertIcon = {
  name: "alert",
  viewBox: "0 0 24 24",
  attrs: {
    "fill": "none",
    "stroke": "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
  nodes: [
    { tag: "path", attrs: { d: "M12 4L21 19H3Z" } },
    { tag: "path", attrs: { d: "M12 10V14" } },
    { tag: "path", attrs: { d: "M12 16.5V17" } },
  ],
} as const;

const CrossCircleIcon = {
  name: "cross-circle",
  viewBox: "0 0 24 24",
  attrs: {
    "fill": "none",
    "stroke": "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
  nodes: [
    { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
    { tag: "path", attrs: { d: "M9 9L15 15" } },
    { tag: "path", attrs: { d: "M15 9L9 15" } },
  ],
} as const;

const results = [
  {
    icon: CheckCircleIcon,
    tone: "success",
    title: "全部导入成功",
    description: "128 条记录已入库，没有需要人工处理的行。",
    action: "查看结果",
  },
  {
    icon: AlertIcon,
    tone: "warning",
    title: "部分行被跳过",
    description: "有 6 行缺少必填字段，这次没有导入它们。",
    action: "下载跳过清单",
  },
  {
    icon: CrossCircleIcon,
    tone: "danger",
    title: "导入没有完成",
    description: "文件读到一半中断，这次改动已经整体回滚。",
    action: "重新上传",
  },
];
</script>

<template>
  <!-- 图标槽收任意内容，放一枚带语气的图标，着色就落在这一处，标题与说明不动 -->
  <XhEmptyStateRoot
    v-for="r in results"
    :key="r.title"
    live="off"
    size="sm"
    style="inline-size: 240px"
  >
    <XhEmptyStateIndicator>
      <XhIcon :icon="r.icon" :tone="r.tone" size="lg" />
    </XhEmptyStateIndicator>
    <XhEmptyStateTitle>{{ r.title }}</XhEmptyStateTitle>
    <XhEmptyStateDescription>{{ r.description }}</XhEmptyStateDescription>
    <XhEmptyStateAction>
      <XhButton size="sm" variant="outline">{{ r.action }}</XhButton>
    </XhEmptyStateAction>
  </XhEmptyStateRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhEmptyStateAction,
  XhEmptyStateDescription,
  XhEmptyStateIndicator,
  XhEmptyStateRoot,
  XhEmptyStateTitle,
  XhIcon,
} from "@xihan-ui/react";

const CheckCircleIcon = {
  name: "check-circle",
  viewBox: "0 0 24 24",
  attrs: {
    "fill": "none",
    "stroke": "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
  nodes: [
    { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
    { tag: "path", attrs: { d: "M8 12.5L11 15.5L16 9" } },
  ],
} as const;

const AlertIcon = {
  name: "alert",
  viewBox: "0 0 24 24",
  attrs: {
    "fill": "none",
    "stroke": "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
  nodes: [
    { tag: "path", attrs: { d: "M12 4L21 19H3Z" } },
    { tag: "path", attrs: { d: "M12 10V14" } },
    { tag: "path", attrs: { d: "M12 16.5V17" } },
  ],
} as const;

const CrossCircleIcon = {
  name: "cross-circle",
  viewBox: "0 0 24 24",
  attrs: {
    "fill": "none",
    "stroke": "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
  nodes: [
    { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
    { tag: "path", attrs: { d: "M9 9L15 15" } },
    { tag: "path", attrs: { d: "M15 9L9 15" } },
  ],
} as const;

const results = [
  {
    icon: CheckCircleIcon,
    tone: "success",
    title: "全部导入成功",
    description: "128 条记录已入库，没有需要人工处理的行。",
    action: "查看结果",
  },
  {
    icon: AlertIcon,
    tone: "warning",
    title: "部分行被跳过",
    description: "有 6 行缺少必填字段，这次没有导入它们。",
    action: "下载跳过清单",
  },
  {
    icon: CrossCircleIcon,
    tone: "danger",
    title: "导入没有完成",
    description: "文件读到一半中断，这次改动已经整体回滚。",
    action: "重新上传",
  },
] as const;

export default function Demo(): ReactNode {
  return (
    <>
      {/* 图标槽收任意内容，放一枚带语气的图标，着色就落在这一处，标题与说明不动 */}
      {results.map(r => (
        <XhEmptyStateRoot
          key={r.title}
          live="off"
          size="sm"
          style={{ inlineSize: "240px" }}
        >
          <XhEmptyStateIndicator>
            <XhIcon icon={r.icon} tone={r.tone} size="lg" />
          </XhEmptyStateIndicator>
          <XhEmptyStateTitle>{r.title}</XhEmptyStateTitle>
          <XhEmptyStateDescription>{r.description}</XhEmptyStateDescription>
          <XhEmptyStateAction>
            <XhButton size="sm" variant="outline">{r.action}</XhButton>
          </XhEmptyStateAction>
        </XhEmptyStateRoot>
      ))}
    </>
  );
}
```

```html
<!-- 图标槽收任意内容，放一枚带语气的图标，着色就落在这一处，标题与说明不动 -->
<xh-empty-state live="off" size="sm">
  <div data-xh-part="root" style="inline-size: 240px">
    <span data-xh-part="indicator">
      <xh-icon id="empty-state-tone-success" tone="success" size="lg">
        <svg data-xh-part="root"><g data-xh-part="glyph"></g></svg>
      </xh-icon>
    </span>
    <p data-xh-part="title">全部导入成功</p>
    <p data-xh-part="description">128 条记录已入库，没有需要人工处理的行。</p>
    <div data-xh-part="action">
      <xh-button size="sm" variant="outline">
        <button data-xh-part="root">查看结果</button>
      </xh-button>
    </div>
  </div>
</xh-empty-state>

<xh-empty-state live="off" size="sm">
  <div data-xh-part="root" style="inline-size: 240px">
    <span data-xh-part="indicator">
      <xh-icon id="empty-state-tone-warning" tone="warning" size="lg">
        <svg data-xh-part="root"><g data-xh-part="glyph"></g></svg>
      </xh-icon>
    </span>
    <p data-xh-part="title">部分行被跳过</p>
    <p data-xh-part="description">有 6 行缺少必填字段，这次没有导入它们。</p>
    <div data-xh-part="action">
      <xh-button size="sm" variant="outline">
        <button data-xh-part="root">下载跳过清单</button>
      </xh-button>
    </div>
  </div>
</xh-empty-state>

<xh-empty-state live="off" size="sm">
  <div data-xh-part="root" style="inline-size: 240px">
    <span data-xh-part="indicator">
      <xh-icon id="empty-state-tone-danger" tone="danger" size="lg">
        <svg data-xh-part="root"><g data-xh-part="glyph"></g></svg>
      </xh-icon>
    </span>
    <p data-xh-part="title">导入没有完成</p>
    <p data-xh-part="description">文件读到一半中断，这次改动已经整体回滚。</p>
    <div data-xh-part="action">
      <xh-button size="sm" variant="outline">
        <button data-xh-part="root">重新上传</button>
      </xh-button>
    </div>
  </div>
</xh-empty-state>

<script type="module">
  // 图标记录是对象，只走 property
  const stroke = {
    "fill": "none",
    "stroke": "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  };
  document.getElementById("empty-state-tone-success").icon = {
    name: "check-circle",
    viewBox: "0 0 24 24",
    attrs: stroke,
    nodes: [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
      { tag: "path", attrs: { d: "M8 12.5L11 15.5L16 9" } },
    ],
  };
  document.getElementById("empty-state-tone-warning").icon = {
    name: "alert",
    viewBox: "0 0 24 24",
    attrs: stroke,
    nodes: [
      { tag: "path", attrs: { d: "M12 4L21 19H3Z" } },
      { tag: "path", attrs: { d: "M12 10V14" } },
      { tag: "path", attrs: { d: "M12 16.5V17" } },
    ],
  };
  document.getElementById("empty-state-tone-danger").icon = {
    name: "cross-circle",
    viewBox: "0 0 24 24",
    attrs: stroke,
    nodes: [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
      { tag: "path", attrs: { d: "M9 9L15 15" } },
      { tag: "path", attrs: { d: "M15 9L9 15" } },
    ],
  };
</script>
```

### props 写法

不写结构时按标准结构铺：标题与说明两个属性写出一块空状态，图标与操作用同名插槽

```vue
<script setup lang="ts">
import { XhButton, XhEmptyStateRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhEmptyStateRoot
    title="还没有任何工单"
    description="新建一条工单，或者换个筛选条件再看看。"
    style="inline-size: 100%"
  >
    <template #indicator>∅</template>
    <template #action>
      <XhButton variant="solid">新建工单</XhButton>
    </template>
  </XhEmptyStateRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhEmptyStateRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhEmptyStateRoot
      title="还没有任何工单"
      description="新建一条工单，或者换个筛选条件再看看。"
      indicator="∅"
      action={<XhButton variant="solid">新建工单</XhButton>}
      style={{ inlineSize: "100%" }}
    />
  );
}
```

```html
<xh-empty-state title-text="还没有任何工单" description="新建一条工单，或者换个筛选条件再看看。">
  <!-- 只写一个空的 root 承载样式，各段由元素生成 -->
  <div data-xh-part="root" style="inline-size: 100%"></div>
  <span slot="indicator">∅</span>
  <xh-button slot="action" variant="solid">
    <button data-xh-part="root">新建工单</button>
  </xh-button>
</xh-empty-state>
```

## 设计指引

### 何时使用

- 列表、表格、搜索结果为空。
- 首次使用、还没有任何数据。

### 何时不用

- 数据加载中时，使用[骨架屏](./skeleton)或[加载指示器](./spinner)。
- 一次轻量操作的反馈使用[通知](./notification)的轻提示预设。

### 相近组件

- [骨架屏](./skeleton)：数据还在路上，按内容的轮廓占位，取回后被真实内容替换；本组件说明已经确定没有数据，并给出下一步操作。仍在取数时选它。

### 特性

- 图标、标题、描述、操作四段都可选。
- 写了 `tone` 时图标取语气色，直接显示、不垫圆底，大小与没写时同一档；要圆底时给 `--xh-empty-state-indicator-bg` 与 `--xh-empty-state-indicator-box`。
- `live` 决定内容出现时读屏如何播报，搜索结果变空时尤其重要。
- 开幕只在出现时播放：页面加载完成之前挂上或服务端渲染后水合的空状态直接呈现；筛选、删除或新数据带来的出现，以及 root 从 `hidden` 恢复显示，图标、标题、说明、操作依次开幕。

### 组合

- 图标位放[图标](./icon)；操作使用[按钮](./button)。

### 最佳实践

- 区分三种空：从未有数据、筛选后为空、搜索无结果，三者的文案完全不同。
- 提供一条出路：新建、清除筛选、更换关键词。
- 用作结果页时每一页都提供回退出口：回首页、重试、联系支持，403 与 500 尤其需要。
- 失败页提供可追溯的标识（请求号、时间），便于用户报障。

### 反模式

- 只显示一个空盒子加“暂无数据”，用户不知道下一步做什么。
- 首次使用的空状态与筛选无结果的外观相同。
- 只写“出错了”，不说明错误内容，也不提供下一步。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-empty-state>` |
| Vue / React 组件 | `XhEmptyStateAction` `XhEmptyStateDescription` `XhEmptyStateIndicator` `XhEmptyStateMedia` `XhEmptyStateRoot` `XhEmptyStateTitle` |
| Vue 组合式函数 | `useEmptyState` |
| 状态机 | `emptyStateMachine` |
| 皮肤 | `@xihan-ui/styles/empty-state.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `live` | `EmptyStateLive` |  | 默认 polite。 |
| `size` | `Size` |  | 尺寸档位，只影响留白与字号，不改变语义。 |
| `status` | `EmptyStateStatus` |  | 结果页的状态码，只写为 root 的 data-status；皮肤据此把图标区并入最接近的一族语气色，图标内容由作者放入图标槽。 |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定图标区使用哪族颜色；与 status 都提供时以它为准。未提供时保持中性。 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhEmptyStateRoot` | `default` | — |  |
| `XhEmptyStateRoot` | `media` | — | 插画，与 indicator 二选一。 |
| `XhEmptyStateRoot` | `indicator` | — | 装饰图标。 |
| `XhEmptyStateRoot` | `title` | — | 标题，压过 title。 |
| `XhEmptyStateRoot` | `description` | — | 说明，压过 description。 |
| `XhEmptyStateRoot` | `action` | — | 操作按钮。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhEmptyStateRoot` | `media` | `ReactNode` |  | 插画，铺进 media 部件；与 indicator 二选一。 |
| `XhEmptyStateRoot` | `indicator` | `ReactNode` |  | 装饰图标，铺进 indicator 部件。 |
| `XhEmptyStateRoot` | `title` | `ReactNode` |  | 标题。是字符串时作文字，是别的节点时由标题部件装着。 |
| `XhEmptyStateRoot` | `description` | `ReactNode` |  | 说明。是字符串时作文字，是别的节点时由说明部件装着。 |
| `XhEmptyStateRoot` | `action` | `ReactNode` |  | 操作按钮，铺进 action 部件。 |

### 状态

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`APPEARANCE.RELEASE`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `live` | `EmptyStateLive` | 生效的播报方式，默认值补齐后的结果。 |
| `getRootProps` | `() => T['element']` |  |
| `getMediaProps` | `() => T['element']` | 插画槽：按自身的尺寸档测量，与字形槽二选一。 |
| `getIndicatorProps` | `() => T['element']` |  |
| `getTitleProps` | `() => T['element']` |  |
| `getDescriptionProps` | `() => T['element']` |  |
| `getActionProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

WAI-ARIA APG 没有与之对应的组件模式，语义以 [WAI-ARIA 1.2 的`aria-live` 属性](https://www.w3.org/TR/wai-aria-1.2/#aria-live)为准。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `role` | 'status'（条件成立时才出现） |
| `media` | `aria-hidden` | 'true' |
| `indicator` | `aria-hidden` | 'true' |

## 样式参考

### 皮肤

`@xihan-ui/styles/empty-state.css` 按 `[data-scope="empty-state"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-empty-state` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-size` | props.size |
| `root` | `data-status` | '404' \| '403' \| '500'（条件成立时才出现） |
| `root` | `data-tone` | props.tone |
| `media` | `data-instant` | ''（条件成立时才出现） |
| `indicator` | `data-instant` | ''（条件成立时才出现） |
| `title` | `data-instant` | ''（条件成立时才出现） |
| `description` | `data-instant` | ''（条件成立时才出现） |
| `action` | `data-instant` | ''（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-empty-state-action-gap` | `action` | `gap` | `default` | `--xh-space-2` | empty-state 的 action 部件 gap 覆盖槽。 |
| `--xh-empty-state-description-fg` | `description` | `color` | `default` | `--xh-fg-muted` | empty-state 的 description 部件 color 覆盖槽。 |
| `--xh-empty-state-description-font-size` | `description` | `font-size` | `default` | `--xh-text-secondary-size` | empty-state 的 description 部件 font-size 覆盖槽。 |
| `--xh-empty-state-description-leading` | `description` | `line-height` | `default` | `--xh-leading-normal` | empty-state 的 description 部件 line-height 覆盖槽。 |
| `--xh-empty-state-description-max-w` | `description` | `max-inline-size` | `default` | `--xh-measure-prose` | empty-state 的 description 部件 max-inline-size 覆盖槽。 |
| `--xh-empty-state-fg` | `root` | `color` | `default` | `--xh-fg-default` | empty-state 的 root 部件 color 覆盖槽。 |
| `--xh-empty-state-gap` | `description`<br>`root`<br>`title` | `gap`<br>`margin-block-start` | `default` | `--xh-_empty-state-gap` | empty-state 的 description、root、title 部件 gap、margin-block-start 覆盖槽。 |
| `--xh-empty-state-icon-size` | `indicator`<br>`root` | `--xh-icon-size`<br>`block-size`<br>`inline-size` | `default`<br>`tone` | `--xh-_empty-state-icon-size` | empty-state 的 indicator、root 部件 --xh-icon-size、block-size、inline-size 覆盖槽。 |
| `--xh-empty-state-indicator-bg` | `indicator`<br>`root` | `background` | `tone` | `transparent` | empty-state 的 indicator、root 部件 background 覆盖槽。 |
| `--xh-empty-state-indicator-box` | `indicator`<br>`root` | `block-size`<br>`inline-size` | `tone` | `--xh-empty-state-icon-size` | empty-state 的 indicator、root 部件 block-size、inline-size 覆盖槽。 |
| `--xh-empty-state-indicator-fg` | `indicator` | `color` | `default` | `--xh-_empty-state-accent` | empty-state 的 indicator 部件 color 覆盖槽。 |
| `--xh-empty-state-indicator-font-size` | `indicator` | `font-size` | `default` | `--xh-_empty-state-icon-size` | empty-state 的 indicator 部件 font-size 覆盖槽。 |
| `--xh-empty-state-indicator-radius` | `indicator`<br>`root` | `border-radius` | `tone` | `--xh-shape-circle` | empty-state 的 indicator、root 部件 border-radius 覆盖槽。 |
| `--xh-empty-state-media-fg` | `media` | `color` | `default` | `--xh-_empty-state-accent` | empty-state 的 media 部件 color 覆盖槽。 |
| `--xh-empty-state-media-size` | `media` | `block-size` | `default` | `--xh-_empty-state-icon-size` | empty-state 的 media 部件 block-size 覆盖槽。 |
| `--xh-empty-state-px` | `root` | `padding-inline` | `default` | `--xh-space-6` | empty-state 的 root 部件 padding-inline 覆盖槽。 |
| `--xh-empty-state-py` | `root` | `padding-block` | `default` | `--xh-_empty-state-py` | empty-state 的 root 部件 padding-block 覆盖槽。 |
| `--xh-empty-state-title-fg` | `title` | `color` | `default` | `--xh-fg-default` | empty-state 的 title 部件 color 覆盖槽。 |
| `--xh-empty-state-title-font-size` | `title` | `font-size` | `default` | `--xh-_empty-state-title-size` | empty-state 的 title 部件 font-size 覆盖槽。 |
| `--xh-empty-state-title-font-weight` | `title` | `font-weight` | `default` | `--xh-font-weight-medium` | empty-state 的 title 部件 font-weight 覆盖槽。 |
| `--xh-empty-state-title-leading` | `title` | `line-height` | `default` | `--xh-_empty-state-title-leading` | empty-state 的 title 部件 line-height 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：出现（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-rise-in` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
