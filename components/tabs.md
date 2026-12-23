来源：https://ui.docs.xihanfun.com/components/tabs

# Tabs 标签页

用于在同一区域内切换并列内容。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/tabs" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/tabs.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/tabs" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/tabs" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/tabs.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

在并列内容之间切换

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTabsRoot default-value="overview" style="inline-size: 360px; max-inline-size: 100%">
    <XhTabsList aria-label="项目视图">
      <XhTabsTrigger value="overview">概览</XhTabsTrigger>
      <XhTabsTrigger value="analytics">分析</XhTabsTrigger>
      <XhTabsTrigger value="reports">报告</XhTabsTrigger>
      <XhTabsIndicator />
    </XhTabsList>

    <XhTabsContent value="overview">查看项目概览与近期活动。</XhTabsContent>
    <XhTabsContent value="analytics">分析访问趋势与关键指标。</XhTabsContent>
    <XhTabsContent value="reports">浏览已生成的项目报告。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTabsRoot defaultValue="overview" style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
      <XhTabsList aria-label="项目视图">
        <XhTabsTrigger value="overview">概览</XhTabsTrigger>
        <XhTabsTrigger value="analytics">分析</XhTabsTrigger>
        <XhTabsTrigger value="reports">报告</XhTabsTrigger>
        <XhTabsIndicator />
      </XhTabsList>

      <XhTabsContent value="overview">查看项目概览与近期活动。</XhTabsContent>
      <XhTabsContent value="analytics">分析访问趋势与关键指标。</XhTabsContent>
      <XhTabsContent value="reports">浏览已生成的项目报告。</XhTabsContent>
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs default-value="overview">
  <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="项目视图">
      <button data-xh-part="trigger" value="overview">概览</button>
      <button data-xh-part="trigger" value="analytics">分析</button>
      <button data-xh-part="trigger" value="reports">报告</button>
      <div data-xh-part="indicator"></div>
    </div>

    <div data-xh-part="content" value="overview">查看项目概览与近期活动。</div>
    <div data-xh-part="content" value="analytics">分析访问趋势与关键指标。</div>
    <div data-xh-part="content" value="reports">浏览已生成的项目报告。</div>
  </div>
</xh-tabs>
```

## 组件结构

加粗的是必需部件。

`data-scope="tabs"`：`root` · **`list`** · **`trigger`** · `close-trigger` · `indicator` · `separator` · `prev-trigger` · `next-trigger` · `overflow-trigger` · `add-trigger` · **`content`** · `tab-drag-trigger` · `live-region`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

标签带里每条一个标签（文字取 `label`，给了 `icon` 时图标排在文字之前），能关的标签后面紧跟它的关闭钮，`addable` 时标签带之后是新增钮，再是每条一块面板；没有条目时什么都不铺。面板内容由 Vue 的 `panel` 插槽、React 的 `renderPanel` 或 Web Components 宿主直接子节点 `slot="panel:<值>"` 接管。

标准结构不铺的部件：`indicator` · `separator` · `prev-trigger` · `next-trigger` · `overflow-trigger` · `tab-drag-trigger` · `live-region`。

## 示例

### 垂直布局

用于侧栏式内容导航

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTabsRoot default-value="account" orientation="vertical" style="inline-size: 420px; max-inline-size: 100%">
    <XhTabsList aria-label="账户设置">
      <XhTabsTrigger value="account">账户</XhTabsTrigger>
      <XhTabsTrigger value="security">安全</XhTabsTrigger>
      <XhTabsTrigger value="notifications">通知</XhTabsTrigger>
      <XhTabsIndicator />
    </XhTabsList>

    <XhTabsContent value="account">管理账户资料与偏好。</XhTabsContent>
    <XhTabsContent value="security">配置密码与登录验证。</XhTabsContent>
    <XhTabsContent value="notifications">设置消息通知方式。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTabsRoot defaultValue="account" orientation="vertical" style={{ inlineSize: "420px", maxInlineSize: "100%" }}>
      <XhTabsList aria-label="账户设置">
        <XhTabsTrigger value="account">账户</XhTabsTrigger>
        <XhTabsTrigger value="security">安全</XhTabsTrigger>
        <XhTabsTrigger value="notifications">通知</XhTabsTrigger>
        <XhTabsIndicator />
      </XhTabsList>

      <XhTabsContent value="account">管理账户资料与偏好。</XhTabsContent>
      <XhTabsContent value="security">配置密码与登录验证。</XhTabsContent>
      <XhTabsContent value="notifications">设置消息通知方式。</XhTabsContent>
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs default-value="account" orientation="vertical">
  <div data-xh-part="root" style="inline-size: 420px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="账户设置">
      <button data-xh-part="trigger" value="account">账户</button>
      <button data-xh-part="trigger" value="security">安全</button>
      <button data-xh-part="trigger" value="notifications">通知</button>
      <div data-xh-part="indicator"></div>
    </div>

    <div data-xh-part="content" value="account">管理账户资料与偏好。</div>
    <div data-xh-part="content" value="security">配置密码与登录验证。</div>
    <div data-xh-part="content" value="notifications">设置消息通知方式。</div>
  </div>
</xh-tabs>
```

### 形态与状态

分段形态使用浅色标签带与浮起的选中面；禁用的标签留在原位，保留暂不可用的内容入口

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-6)">
    <XhTabsRoot default-value="overview" variant="segmented" style="inline-size: 360px; max-inline-size: 100%">
      <XhTabsList aria-label="数据视图">
        <XhTabsTrigger value="overview">概览</XhTabsTrigger>
        <XhTabsTrigger value="analytics">分析</XhTabsTrigger>
        <XhTabsTrigger value="reports">报告</XhTabsTrigger>
        <XhTabsIndicator />
      </XhTabsList>
      <XhTabsContent value="overview">查看项目概览。</XhTabsContent>
      <XhTabsContent value="analytics">查看项目分析。</XhTabsContent>
      <XhTabsContent value="reports">查看项目报告。</XhTabsContent>
    </XhTabsRoot>

    <XhTabsRoot default-value="active" style="inline-size: 360px; max-inline-size: 100%">
      <XhTabsList aria-label="标签状态">
        <XhTabsTrigger value="active">当前</XhTabsTrigger>
        <XhTabsTrigger value="disabled" disabled>不可用</XhTabsTrigger>
        <XhTabsTrigger value="available">可用</XhTabsTrigger>
        <XhTabsIndicator />
      </XhTabsList>
      <XhTabsContent value="active">当前标签可以正常切换。</XhTabsContent>
      <XhTabsContent value="disabled">此内容暂不可用。</XhTabsContent>
      <XhTabsContent value="available">此标签可以选择。</XhTabsContent>
    </XhTabsRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-6)" }}>
      <XhTabsRoot defaultValue="overview" variant="segmented" style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
        <XhTabsList aria-label="数据视图">
          <XhTabsTrigger value="overview">概览</XhTabsTrigger>
          <XhTabsTrigger value="analytics">分析</XhTabsTrigger>
          <XhTabsTrigger value="reports">报告</XhTabsTrigger>
          <XhTabsIndicator />
        </XhTabsList>
        <XhTabsContent value="overview">查看项目概览。</XhTabsContent>
        <XhTabsContent value="analytics">查看项目分析。</XhTabsContent>
        <XhTabsContent value="reports">查看项目报告。</XhTabsContent>
      </XhTabsRoot>

      <XhTabsRoot defaultValue="active" style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
        <XhTabsList aria-label="标签状态">
          <XhTabsTrigger value="active">当前</XhTabsTrigger>
          <XhTabsTrigger value="disabled" disabled>不可用</XhTabsTrigger>
          <XhTabsTrigger value="available">可用</XhTabsTrigger>
          <XhTabsIndicator />
        </XhTabsList>
        <XhTabsContent value="active">当前标签可以正常切换。</XhTabsContent>
        <XhTabsContent value="disabled">此内容暂不可用。</XhTabsContent>
        <XhTabsContent value="available">此标签可以选择。</XhTabsContent>
      </XhTabsRoot>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-6)">
  <xh-tabs default-value="overview" variant="segmented">
    <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
      <div data-xh-part="list" aria-label="数据视图">
        <button data-xh-part="trigger" value="overview">概览</button>
        <button data-xh-part="trigger" value="analytics">分析</button>
        <button data-xh-part="trigger" value="reports">报告</button>
        <div data-xh-part="indicator"></div>
      </div>
      <div data-xh-part="content" value="overview">查看项目概览。</div>
      <div data-xh-part="content" value="analytics">查看项目分析。</div>
      <div data-xh-part="content" value="reports">查看项目报告。</div>
    </div>
  </xh-tabs>

  <xh-tabs default-value="active">
    <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
      <div data-xh-part="list" aria-label="标签状态">
        <button data-xh-part="trigger" value="active">当前</button>
        <button data-xh-part="trigger" value="disabled" disabled>不可用</button>
        <button data-xh-part="trigger" value="available">可用</button>
        <div data-xh-part="indicator"></div>
      </div>
      <div data-xh-part="content" value="active">当前标签可以正常切换。</div>
      <div data-xh-part="content" value="disabled">此内容暂不可用。</div>
      <div data-xh-part="content" value="available">此标签可以选择。</div>
    </div>
  </xh-tabs>
</div>
```

### 图标标签

图标辅助识别内容类别

```vue
<script setup lang="ts">
import { ActivityIcon, ChartBarIcon, FileTextIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTabsRoot default-value="activity" style="inline-size: 360px; max-inline-size: 100%">
    <XhTabsList aria-label="项目数据">
      <XhTabsTrigger value="activity"><XhIcon :icon="ActivityIcon" />活动</XhTabsTrigger>
      <XhTabsTrigger value="analytics"><XhIcon :icon="ChartBarIcon" />分析</XhTabsTrigger>
      <XhTabsTrigger value="reports"><XhIcon :icon="FileTextIcon" />报告</XhTabsTrigger>
      <XhTabsIndicator />
    </XhTabsList>

    <XhTabsContent value="activity">查看项目近期活动。</XhTabsContent>
    <XhTabsContent value="analytics">查看项目分析数据。</XhTabsContent>
    <XhTabsContent value="reports">查看项目报告。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { ActivityIcon, ChartBarIcon, FileTextIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTabsRoot defaultValue="activity" style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
      <XhTabsList aria-label="项目数据">
        <XhTabsTrigger value="activity">
          <XhIcon icon={ActivityIcon} />
          活动
        </XhTabsTrigger>
        <XhTabsTrigger value="analytics">
          <XhIcon icon={ChartBarIcon} />
          分析
        </XhTabsTrigger>
        <XhTabsTrigger value="reports">
          <XhIcon icon={FileTextIcon} />
          报告
        </XhTabsTrigger>
        <XhTabsIndicator />
      </XhTabsList>

      <XhTabsContent value="activity">查看项目近期活动。</XhTabsContent>
      <XhTabsContent value="analytics">查看项目分析数据。</XhTabsContent>
      <XhTabsContent value="reports">查看项目报告。</XhTabsContent>
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs default-value="activity">
  <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="项目数据">
      <button data-xh-part="trigger" value="activity">
        <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3,12 7,12 10,5 14,19 17,12 21,12"/></svg>
        活动
      </button>
      <button data-xh-part="trigger" value="analytics">
        <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16h16"/><line x1="8" y1="20" x2="8" y2="14"/><line x1="13" y1="20" x2="13" y2="10"/><line x1="18" y1="20" x2="18" y2="6"/></svg>
        分析
      </button>
      <button data-xh-part="trigger" value="reports">
        <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V6a2 2 0 0 0 2 2h3.5"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>
        报告
      </button>
      <div data-xh-part="indicator"></div>
    </div>

    <div data-xh-part="content" value="activity">查看项目近期活动。</div>
    <div data-xh-part="content" value="analytics">查看项目分析数据。</div>
    <div data-xh-part="content" value="reports">查看项目报告。</div>
  </div>
</xh-tabs>
```

### 分隔线

在相邻标签之间增加视觉分组

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsSeparator,
  XhTabsTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTabsRoot default-value="monthly" style="inline-size: 360px; max-inline-size: 100%">
    <XhTabsList aria-label="账单周期">
      <XhTabsTrigger value="monthly">按月</XhTabsTrigger>
      <XhTabsSeparator />
      <XhTabsTrigger value="quarterly">按季</XhTabsTrigger>
      <XhTabsSeparator />
      <XhTabsTrigger value="yearly">按年</XhTabsTrigger>
      <XhTabsIndicator />
    </XhTabsList>

    <XhTabsContent value="monthly">每月自动续费，可随时取消。</XhTabsContent>
    <XhTabsContent value="quarterly">每三个月结算一次。</XhTabsContent>
    <XhTabsContent value="yearly">按年结算可享优惠。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsSeparator,
  XhTabsTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTabsRoot defaultValue="monthly" style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
      <XhTabsList aria-label="账单周期">
        <XhTabsTrigger value="monthly">按月</XhTabsTrigger>
        <XhTabsSeparator />
        <XhTabsTrigger value="quarterly">按季</XhTabsTrigger>
        <XhTabsSeparator />
        <XhTabsTrigger value="yearly">按年</XhTabsTrigger>
        <XhTabsIndicator />
      </XhTabsList>

      <XhTabsContent value="monthly">每月自动续费，可随时取消。</XhTabsContent>
      <XhTabsContent value="quarterly">每三个月结算一次。</XhTabsContent>
      <XhTabsContent value="yearly">按年结算可享优惠。</XhTabsContent>
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs default-value="monthly">
  <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="账单周期">
      <button data-xh-part="trigger" value="monthly">按月</button>
      <div data-xh-part="separator"></div>
      <button data-xh-part="trigger" value="quarterly">按季</button>
      <div data-xh-part="separator"></div>
      <button data-xh-part="trigger" value="yearly">按年</button>
      <div data-xh-part="indicator"></div>
    </div>

    <div data-xh-part="content" value="monthly">每月自动续费，可随时取消。</div>
    <div data-xh-part="content" value="quarterly">每三个月结算一次。</div>
    <div data-xh-part="content" value="yearly">按年结算可享优惠。</div>
  </div>
</xh-tabs>
```

### 放不下时滚动

标签带只裁主轴，两端翻页钮与滚轮把被裁掉的标签挪进视野

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsNextTrigger,
  XhTabsPrevTrigger,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";

const regions = [
  "华北",
  "华东",
  "华南",
  "华中",
  "西南",
  "西北",
  "东北",
  "港澳台",
  "海外",
];
</script>

<template>
  <XhTabsRoot default-value="华北" style="inline-size: 360px; max-inline-size: 100%">
    <XhTabsList aria-label="销售区域">
      <XhTabsPrevTrigger />
      <XhTabsTrigger v-for="region in regions" :key="region" :value="region">{{ region }}大区</XhTabsTrigger>
      <XhTabsIndicator />
      <XhTabsNextTrigger />
    </XhTabsList>

    <XhTabsContent v-for="region in regions" :key="region" :value="region">{{ region }}大区的销售概览。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsNextTrigger,
  XhTabsPrevTrigger,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";

const regions = ["华北", "华东", "华南", "华中", "西南", "西北", "东北", "港澳台", "海外"];

export default function Demo(): ReactNode {
  return (
    <XhTabsRoot defaultValue="华北" style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
      <XhTabsList aria-label="销售区域">
        <XhTabsPrevTrigger />
        {regions.map(region => (
          <XhTabsTrigger key={region} value={region}>
            {`${region}大区`}
          </XhTabsTrigger>
        ))}
        <XhTabsIndicator />
        <XhTabsNextTrigger />
      </XhTabsList>

      {regions.map(region => (
        <XhTabsContent key={region} value={region}>
          {`${region}大区的销售概览。`}
        </XhTabsContent>
      ))}
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs default-value="华北">
  <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="销售区域">
      <button data-xh-part="prev-trigger"></button>
      <button data-xh-part="trigger" value="华北">华北大区</button>
      <button data-xh-part="trigger" value="华东">华东大区</button>
      <button data-xh-part="trigger" value="华南">华南大区</button>
      <button data-xh-part="trigger" value="华中">华中大区</button>
      <button data-xh-part="trigger" value="西南">西南大区</button>
      <button data-xh-part="trigger" value="西北">西北大区</button>
      <button data-xh-part="trigger" value="东北">东北大区</button>
      <button data-xh-part="trigger" value="港澳台">港澳台大区</button>
      <button data-xh-part="trigger" value="海外">海外大区</button>
      <div data-xh-part="indicator"></div>
      <button data-xh-part="next-trigger"></button>
    </div>

    <div data-xh-part="content" value="华北">华北大区的销售概览。</div>
    <div data-xh-part="content" value="华东">华东大区的销售概览。</div>
    <div data-xh-part="content" value="华南">华南大区的销售概览。</div>
    <div data-xh-part="content" value="华中">华中大区的销售概览。</div>
    <div data-xh-part="content" value="西南">西南大区的销售概览。</div>
    <div data-xh-part="content" value="西北">西北大区的销售概览。</div>
    <div data-xh-part="content" value="东北">东北大区的销售概览。</div>
    <div data-xh-part="content" value="港澳台">港澳台大区的销售概览。</div>
    <div data-xh-part="content" value="海外">海外大区的销售概览。</div>
  </div>
</xh-tabs>
```

### 增删标签

行尾的新增钮与关闭钮只发意图，标签序由数据源持有；条目上的 closable 让「概览」固定不可关

```vue
<script setup lang="ts">
import {
  XhTabsAddTrigger,
  XhTabsCloseTrigger,
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

interface Tab {
  value: string;
  label: string;
  closable?: boolean;
}

const tabs = ref<Tab[]>([
  { value: "overview", label: "概览", closable: false },
  { value: "draft-1", label: "草稿 1" },
  { value: "draft-2", label: "草稿 2" },
]);
const selected = ref<string | null>("overview");
let next = 3;

// 新建的标签追加到末尾并选中它：焦点留在新增钮上，Shift+Tab 回到这枚新标签
function add(): void {
  const value = `draft-${next}`;
  tabs.value = [...tabs.value, { value, label: `草稿 ${next}` }];
  selected.value = value;
  next += 1;
}

// 关掉的是选中标签时，选中挪到原位置上的下一枚（没有就是上一枚）
function close(details: { value: string; values: string[] }): void {
  const index = tabs.value.findIndex(tab => tab.value === details.value);
  tabs.value = tabs.value.filter(tab => tab.value !== details.value);
  if (selected.value === details.value)
    selected.value = details.values[Math.min(index, details.values.length - 1)] ?? null;
}
</script>

<template>
  <XhTabsRoot
    v-model:value="selected"
    :collection="tabs"
    closable
    addable
    style="inline-size: 420px; max-inline-size: 100%"
    @tab-add="add"
    @tab-close="close"
  >
    <XhTabsList aria-label="草稿">
      <template v-for="tab in tabs" :key="tab.value">
        <XhTabsTrigger :value="tab.value">{{ tab.label }}</XhTabsTrigger>
        <XhTabsCloseTrigger :value="tab.value" />
      </template>
      <XhTabsIndicator />
    </XhTabsList>
    <XhTabsAddTrigger />

    <XhTabsContent v-for="tab in tabs" :key="tab.value" :value="tab.value">{{ tab.label }}的正文。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsAddTrigger,
  XhTabsCloseTrigger,
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";
import { Fragment, useRef, useState } from "react";

interface Tab {
  value: string;
  label: string;
  closable?: boolean;
}

export default function Demo(): ReactNode {
  const [tabs, setTabs] = useState<Tab[]>([
    { value: "overview", label: "概览", closable: false },
    { value: "draft-1", label: "草稿 1" },
    { value: "draft-2", label: "草稿 2" },
  ]);
  const [selected, setSelected] = useState<string | null>("overview");
  const next = useRef(3);

  // 新建的标签追加到末尾并选中它：焦点留在新增钮上，Shift+Tab 回到这枚新标签
  function add(): void {
    const value = `draft-${next.current}`;
    setTabs([...tabs, { value, label: `草稿 ${next.current}` }]);
    setSelected(value);
    next.current += 1;
  }

  // 关掉的是选中标签时，选中挪到原位置上的下一枚（没有就是上一枚）
  function close(details: { value: string; values: string[] }): void {
    const index = tabs.findIndex(tab => tab.value === details.value);
    setTabs(tabs.filter(tab => tab.value !== details.value));
    if (selected === details.value)
      setSelected(details.values[Math.min(index, details.values.length - 1)] ?? null);
  }

  return (
    <XhTabsRoot
      value={selected}
      collection={tabs}
      closable
      addable
      style={{ inlineSize: "420px", maxInlineSize: "100%" }}
      onValueChange={({ value }) => setSelected(value)}
      onTabAdd={add}
      onTabClose={close}
    >
      <XhTabsList aria-label="草稿">
        {tabs.map(tab => (
          <Fragment key={tab.value}>
            <XhTabsTrigger value={tab.value}>{tab.label}</XhTabsTrigger>
            <XhTabsCloseTrigger value={tab.value} />
          </Fragment>
        ))}
        <XhTabsIndicator />
      </XhTabsList>
      <XhTabsAddTrigger />

      {tabs.map(tab => (
        <XhTabsContent key={tab.value} value={tab.value}>
          {`${tab.label}的正文。`}
        </XhTabsContent>
      ))}
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs id="tabs-editable" value="overview" closable addable>
  <div data-xh-part="root" style="inline-size: 420px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="草稿">
      <button data-xh-part="trigger" value="overview">概览</button>
      <button data-xh-part="close-trigger" value="overview"></button>
      <button data-xh-part="trigger" value="draft-1">草稿 1</button>
      <button data-xh-part="close-trigger" value="draft-1"></button>
      <button data-xh-part="trigger" value="draft-2">草稿 2</button>
      <button data-xh-part="close-trigger" value="draft-2"></button>
      <div data-xh-part="indicator"></div>
    </div>
    <button data-xh-part="add-trigger"></button>

    <div data-xh-part="content" value="overview">概览的正文。</div>
    <div data-xh-part="content" value="draft-1">草稿 1的正文。</div>
    <div data-xh-part="content" value="draft-2">草稿 2的正文。</div>
  </div>
</xh-tabs>

<script type="module">
  // 标签序由页面持有：元素只发 tab-add / tab-close，建不建、删不删、选中挪到哪由这里决定
  const tabs = document.getElementById("tabs-editable");
  const root = tabs.querySelector('[data-xh-part="root"]');
  const list = tabs.querySelector('[data-xh-part="list"]');
  const indicator = tabs.querySelector('[data-xh-part="indicator"]');
  // 「概览」固定不可关：条目上的 closable 压过整组
  const pinned = new Set(["overview"]);
  const values = () => [...list.querySelectorAll('[data-xh-part="trigger"]')].map((el) => {
    const value = el.getAttribute("value");
    return pinned.has(value) ? { value, closable: false } : { value };
  });
  let next = 3;
  tabs.collection = values();

  tabs.addEventListener("value-change", (event) => {
    tabs.value = event.detail.value;
  });
  // 关掉的是选中标签时，选中挪到原位置上的下一枚（没有就是上一枚）
  tabs.addEventListener("tab-close", (event) => {
    const { value, values: rest } = event.detail;
    const index = tabs.collection.findIndex((node) => node.value === value);
    tabs.querySelectorAll(`[value="${value}"]`).forEach((el) => el.remove());
    tabs.collection = values();
    if (tabs.value === value) tabs.value = rest[Math.min(index, rest.length - 1)] ?? "";
  });
  // 新建的标签追加到末尾并选中它：焦点留在新增钮上，Shift+Tab 回到这枚新标签
  tabs.addEventListener("tab-add", () => {
    const value = `draft-${next}`;
    const label = `草稿 ${next}`;
    next += 1;
    const trigger = document.createElement("button");
    trigger.dataset.xhPart = "trigger";
    trigger.setAttribute("value", value);
    trigger.textContent = label;
    const close = document.createElement("button");
    close.dataset.xhPart = "close-trigger";
    close.setAttribute("value", value);
    list.insertBefore(trigger, indicator);
    list.insertBefore(close, indicator);
    const content = document.createElement("div");
    content.dataset.xhPart = "content";
    content.setAttribute("value", value);
    content.textContent = `${label}的正文。`;
    root.append(content);
    tabs.collection = values();
    tabs.value = value;
  });
</script>
```

### 拖拽排序

按住标签拖到新位置，或焦点在标签上按 Alt + 方向键挪一位

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const views = ref([
  { value: "board", label: "看板" },
  { value: "list", label: "列表" },
  { value: "calendar", label: "日历" },
  { value: "timeline", label: "时间线" },
]);

// 元素只报重排好的新顺序，写回数据源才算挪动
function move(details: { values: string[] }): void {
  views.value = details.values.map(value => views.value.find(view => view.value === value)!);
}
</script>

<template>
  <XhTabsRoot default-value="board" :collection="views" reorderable style="inline-size: 420px; max-inline-size: 100%" @tab-move="move">
    <XhTabsList aria-label="视图">
      <XhTabsTrigger v-for="view in views" :key="view.value" :value="view.value">{{ view.label }}</XhTabsTrigger>
      <XhTabsIndicator />
    </XhTabsList>

    <XhTabsContent v-for="view in views" :key="view.value" :value="view.value">按{{ view.label }}查看任务。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

interface View {
  value: string;
  label: string;
}

export default function Demo(): ReactNode {
  const [views, setViews] = useState<View[]>([
    { value: "board", label: "看板" },
    { value: "list", label: "列表" },
    { value: "calendar", label: "日历" },
    { value: "timeline", label: "时间线" },
  ]);

  // 元素只报重排好的新顺序，写回数据源才算挪动
  function move(details: { values: string[] }): void {
    setViews(details.values.map(value => views.find(view => view.value === value)!));
  }

  return (
    <XhTabsRoot
      defaultValue="board"
      collection={views}
      reorderable
      style={{ inlineSize: "420px", maxInlineSize: "100%" }}
      onTabMove={move}
    >
      <XhTabsList aria-label="视图">
        {views.map(view => (
          <XhTabsTrigger key={view.value} value={view.value}>{view.label}</XhTabsTrigger>
        ))}
        <XhTabsIndicator />
      </XhTabsList>

      {views.map(view => (
        <XhTabsContent key={view.value} value={view.value}>
          {`按${view.label}查看任务。`}
        </XhTabsContent>
      ))}
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs id="tabs-reorderable" default-value="board" reorderable>
  <div data-xh-part="root" style="inline-size: 420px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="视图">
      <button data-xh-part="trigger" value="board">看板</button>
      <button data-xh-part="trigger" value="list">列表</button>
      <button data-xh-part="trigger" value="calendar">日历</button>
      <button data-xh-part="trigger" value="timeline">时间线</button>
      <div data-xh-part="indicator"></div>
    </div>

    <div data-xh-part="content" value="board">按看板查看任务。</div>
    <div data-xh-part="content" value="list">按列表查看任务。</div>
    <div data-xh-part="content" value="calendar">按日历查看任务。</div>
    <div data-xh-part="content" value="timeline">按时间线查看任务。</div>
  </div>
</xh-tabs>

<script type="module">
  // 元素只报重排好的新顺序：按它把标签节点挪到位，再写回 collection 才算挪动
  const tabs = document.getElementById("tabs-reorderable");
  const list = tabs.querySelector('[data-xh-part="list"]');
  const indicator = tabs.querySelector('[data-xh-part="indicator"]');
  tabs.collection = [...list.querySelectorAll('[data-xh-part="trigger"]')].map((el) => ({ value: el.getAttribute("value") }));
  tabs.addEventListener("tab-move", (event) => {
    for (const value of event.detail.values)
      list.insertBefore(list.querySelector(`[data-xh-part="trigger"][value="${value}"]`), indicator);
    tabs.collection = event.detail.values.map((value) => ({ value }));
  });
</script>
```

### 更多下拉

标签带放不下时，行尾的更多按钮列出可见区外的标签，选中即切过去

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsOverflowTrigger,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";

const branches = [
  "北京",
  "上海",
  "广州",
  "深圳",
  "杭州",
  "成都",
  "武汉",
  "西安",
  "南京",
  "重庆",
];
</script>

<template>
  <XhTabsRoot default-value="北京" style="inline-size: 360px; max-inline-size: 100%">
    <XhTabsList aria-label="分公司">
      <XhTabsTrigger v-for="branch in branches" :key="branch" :value="branch">{{ branch }}分公司</XhTabsTrigger>
      <XhTabsIndicator />
    </XhTabsList>
    <XhTabsOverflowTrigger />

    <XhTabsContent v-for="branch in branches" :key="branch" :value="branch">{{ branch }}分公司的本月业绩。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsOverflowTrigger,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";

const branches = ["北京", "上海", "广州", "深圳", "杭州", "成都", "武汉", "西安", "南京", "重庆"];

export default function Demo(): ReactNode {
  return (
    <XhTabsRoot defaultValue="北京" style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
      <XhTabsList aria-label="分公司">
        {branches.map(branch => (
          <XhTabsTrigger key={branch} value={branch}>
            {`${branch}分公司`}
          </XhTabsTrigger>
        ))}
        <XhTabsIndicator />
      </XhTabsList>
      <XhTabsOverflowTrigger />

      {branches.map(branch => (
        <XhTabsContent key={branch} value={branch}>
          {`${branch}分公司的本月业绩。`}
        </XhTabsContent>
      ))}
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs default-value="北京">
  <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="分公司">
      <button data-xh-part="trigger" value="北京">北京分公司</button>
      <button data-xh-part="trigger" value="上海">上海分公司</button>
      <button data-xh-part="trigger" value="广州">广州分公司</button>
      <button data-xh-part="trigger" value="深圳">深圳分公司</button>
      <button data-xh-part="trigger" value="杭州">杭州分公司</button>
      <button data-xh-part="trigger" value="成都">成都分公司</button>
      <button data-xh-part="trigger" value="武汉">武汉分公司</button>
      <button data-xh-part="trigger" value="西安">西安分公司</button>
      <button data-xh-part="trigger" value="南京">南京分公司</button>
      <button data-xh-part="trigger" value="重庆">重庆分公司</button>
      <div data-xh-part="indicator"></div>
    </div>
    <button data-xh-part="overflow-trigger"></button>

    <div data-xh-part="content" value="北京">北京分公司的本月业绩。</div>
    <div data-xh-part="content" value="上海">上海分公司的本月业绩。</div>
    <div data-xh-part="content" value="广州">广州分公司的本月业绩。</div>
    <div data-xh-part="content" value="深圳">深圳分公司的本月业绩。</div>
    <div data-xh-part="content" value="杭州">杭州分公司的本月业绩。</div>
    <div data-xh-part="content" value="成都">成都分公司的本月业绩。</div>
    <div data-xh-part="content" value="武汉">武汉分公司的本月业绩。</div>
    <div data-xh-part="content" value="西安">西安分公司的本月业绩。</div>
    <div data-xh-part="content" value="南京">南京分公司的本月业绩。</div>
    <div data-xh-part="content" value="重庆">重庆分公司的本月业绩。</div>
  </div>
</xh-tabs>
```

### 标签带在下方

placement 设为 end 时标签带排到面板之后，读屏与 Tab 序照旧先到标签带

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTabsRoot default-value="preview" placement="end" style="inline-size: 360px; max-inline-size: 100%">
    <XhTabsList aria-label="查看方式">
      <XhTabsTrigger value="preview">预览</XhTabsTrigger>
      <XhTabsTrigger value="source">源码</XhTabsTrigger>
      <XhTabsTrigger value="history">历史</XhTabsTrigger>
      <XhTabsIndicator />
    </XhTabsList>

    <XhTabsContent value="preview">页面渲染后的样子。</XhTabsContent>
    <XhTabsContent value="source">页面的源码。</XhTabsContent>
    <XhTabsContent value="history">页面的修改记录。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTabsRoot defaultValue="preview" placement="end" style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
      <XhTabsList aria-label="查看方式">
        <XhTabsTrigger value="preview">预览</XhTabsTrigger>
        <XhTabsTrigger value="source">源码</XhTabsTrigger>
        <XhTabsTrigger value="history">历史</XhTabsTrigger>
        <XhTabsIndicator />
      </XhTabsList>

      <XhTabsContent value="preview">页面渲染后的样子。</XhTabsContent>
      <XhTabsContent value="source">页面的源码。</XhTabsContent>
      <XhTabsContent value="history">页面的修改记录。</XhTabsContent>
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs default-value="preview" placement="end">
  <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="查看方式">
      <button data-xh-part="trigger" value="preview">预览</button>
      <button data-xh-part="trigger" value="source">源码</button>
      <button data-xh-part="trigger" value="history">历史</button>
      <div data-xh-part="indicator"></div>
    </div>

    <div data-xh-part="content" value="preview">页面渲染后的样子。</div>
    <div data-xh-part="content" value="source">页面的源码。</div>
    <div data-xh-part="content" value="history">页面的修改记录。</div>
  </div>
</xh-tabs>
```

### 等分铺满

fullWidth 让标签按标签带的宽度平分，适合两三个并列入口撑满一栏

```vue
<script setup lang="ts">
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhTabsRoot default-value="sign-in" full-width style="inline-size: 360px; max-inline-size: 100%">
    <XhTabsList aria-label="账号">
      <XhTabsTrigger value="sign-in">登录</XhTabsTrigger>
      <XhTabsTrigger value="sign-up">注册</XhTabsTrigger>
      <XhTabsIndicator />
    </XhTabsList>

    <XhTabsContent value="sign-in">用已有账号登录。</XhTabsContent>
    <XhTabsContent value="sign-up">创建一个新账号。</XhTabsContent>
  </XhTabsRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTabsContent,
  XhTabsIndicator,
  XhTabsList,
  XhTabsRoot,
  XhTabsTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTabsRoot defaultValue="sign-in" fullWidth style={{ inlineSize: "360px", maxInlineSize: "100%" }}>
      <XhTabsList aria-label="账号">
        <XhTabsTrigger value="sign-in">登录</XhTabsTrigger>
        <XhTabsTrigger value="sign-up">注册</XhTabsTrigger>
        <XhTabsIndicator />
      </XhTabsList>

      <XhTabsContent value="sign-in">用已有账号登录。</XhTabsContent>
      <XhTabsContent value="sign-up">创建一个新账号。</XhTabsContent>
    </XhTabsRoot>
  );
}
```

```html
<xh-tabs default-value="sign-in" full-width>
  <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="账号">
      <button data-xh-part="trigger" value="sign-in">登录</button>
      <button data-xh-part="trigger" value="sign-up">注册</button>
      <div data-xh-part="indicator"></div>
    </div>

    <div data-xh-part="content" value="sign-in">用已有账号登录。</div>
    <div data-xh-part="content" value="sign-up">创建一个新账号。</div>
  </div>
</xh-tabs>
```

## 设计指引

### 何时使用

- 内容属于同一对象的不同类别。
- 用户需要在少量内容面板之间切换。

### 何时不用

- 内容需要同时比较时并排展示。
- 存在先后顺序时使用[步骤条](./steps)。
- 切换单个状态时使用[切换按钮组](./toggle-group)。

### 相近组件

- [切换按钮组](./toggle-group)：只改一个值，不关联面板，可以多选，方向键只挪焦点、按 Space 或 Enter 才选中，而标签页的每个标签用 `aria-controls` 关联一块 `tabpanel`，`activationMode` 缺省 `automatic`，方向键移到哪个标签就选中哪个；切换的是同一份内容的显示方式（列表视图、卡片视图）而不是不同内容时选它。
- [步骤条](./steps)：同样是一排可切换的标签，但有先后，每步带完成、当前、未完成状态，`linear` 时只能回到走过的步；内容要按顺序一步步完成时选它。
- [手风琴](./accordion)：几块内容上下堆叠，各自展开收起，`multiple` 时能同时展开几块，标题落在 heading 里，而标签页一次只露一块；窄屏上、或需要同时看几块时选它。
- [锚点](./anchor)：所有章节都留在页面上连着排，点链接是滚过去，当前项按滚动位置高亮，而标签页把没选中的面板藏起来；内容需要连续阅读、只要快速跳转时选它。

### 特性

- 默认 `line` 形态是透明标签带，当前页由品牌字色与指示线表达；`segmented` 是浅色标签带，选中项为带描边的白色抬起面；`card` 用于文档式标签。
- `placement="end"` 时 `line` 档的基线与指示线换到标签带朝向面板的那一边，`card` 档的顶边条换到底边。
- 关掉的是选中标签时，选中改到哪一个由数据源决定。
- 标签带放不下时不折行：标签整体沿主轴位移露出被裁掉的那截，两端的翻页钮按页翻，横向滚轮（触控板两指横划、Shift + 滚轮）按滚了多少挪多少，触屏手指按在标签带上沿主轴拖即跟手平移（交叉轴仍让给页面滚动，抬手后紧跟的那次 click 不算点选），选中或聚焦的标签被裁在外面时自动挪进视野；放得下时两只翻页钮收起，`api.overflow` 为 `null`。
- 放了「更多」钮（`overflow-trigger`）时，标签带放不下就露出它，点开是一张菜单，列出此刻没有整个露在可见区里的标签（半露的也算，翻页钮盖住的那一截不算可见），选中一项即选中那个标签并把它挪进可见区。标签不会被收起，始终留在 tablist 里，菜单只是可见区外标签的一份索引，所以菜单里的项随位移而换；按钮的有无只取决于全部标签放不放得下，与翻页钮同进同退。

### 组合

- `indicator` 是滑动的当前标记：`line` 形态下是一条指示线，不放它时选中标签自画静态线（横向贴底、纵向贴行向末端），放了它静态线收起、不重复画；`segmented` 形态下是那块白色抬起面，放了它选中标签自己透空、面跟着滑，不放则面长在选中标签身上；`card` 形态不用它。
- `separator` 在相邻标签之间增加分隔线。
- `close-trigger` 紧跟在所属 `trigger` 之后、与它平级（不嵌进标签按钮里），写同一个 `value`；皮肤把它收进标签面的行尾。禁用随 `collection`；不给 `collection` 时，禁用的标签在关闭钮上同样写 `disabled`。不写内容时由皮肤画一枚叉。
- `prev-trigger` / `next-trigger` 放在 `list` 里、与标签平级（通常一头一尾）；不放它们时滚轮与焦点跟随照常工作。不写内容时由皮肤画一枚 chevron，盖底缺省取 surface，标签页坐在别的面上时改 `--xh-tabs-scroll-trigger-bg`。
- `overflow-trigger` 与 `add-trigger` 放在 `root` 里、排在 `list` 之后，按 DOM 序在标签带的行尾（竖排是列尾）依次排开，一般新增钮在后；不写内容时由皮肤分别画横排三点与加号。「更多」钮可以与翻页钮同时使用，也可以单独使用；Web Components 只写一颗空的 `<button data-xh-part="overflow-trigger">`，菜单的浮层与条目由元素自己建。
- Web Components 的面板内容由作者直接写在 DOM 里，本就已渲染；要 `lazy-mount` / `unmount-on-exit` 生效，把面板内容包进面板里的 `<template>`，元素在该渲染时把模板克隆进面板、该卸掉时移除克隆出来的节点。

### 最佳实践

- 标签数量控制在七个以内；确实更多（按数据生成的标签）时放上两端翻页钮，并把选中标签同步给 `value`，让它首帧就露在视野里。
- 标签很多、用户需要直接跳到远处的某一个时再放 `overflow-trigger`：翻页钮适合顺序浏览，「更多」菜单适合按名字直达。
- 需要保留选择时，将当前标签同步到地址。
- 新建标签后把它写回 `value`，用户一眼看到新建的是哪一个，键盘用户 Shift+Tab 也直接回到它。
- 面板之下才是操作焦点（播放器、预览、底部导航式的切换）时再用 `placement="end"`；常规内容切换把标签带放在面板之前。

### 反模式

- 不要嵌套标签页。
- 不要把 `overflow-trigger` 或 `add-trigger` 放进 `list`：tablist 里只能有标签，放进去是无效的 ARIA 结构。
- 不要为了把标签带放到下方而把它挪到面板之后的 DOM 位置：用 `placement="end"`，读屏与 Tab 序照旧先到标签带。
- 避免面板高度差异过大造成布局跳动。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-tabs>` |
| Vue / React 组件 | `XhTabsAddTrigger` `XhTabsCloseTrigger` `XhTabsContent` `XhTabsIndicator` `XhTabsList` `XhTabsLiveRegion` `XhTabsNextTrigger` `XhTabsOverflowTrigger` `XhTabsPrevTrigger` `XhTabsRoot` `XhTabsSeparator` `XhTabsTabDragTrigger` `XhTabsTrigger` |
| Vue 组合式函数 | `useTabs` |
| 状态机 | `tabsMachine` |
| 皮肤 | `@xihan-ui/styles/tabs.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `trailing` | `boolean` |  | 作者把「更多」钮或新增钮直接放在 root 里时置真（钮收着也算），由适配器统计； 钮包在作者自己的盒子里时为假，由那个盒子排版。 为真时 root 带 data-trailing，标签带与钮排成一行（竖排是一列）。省略时看此刻有没有钮要露面： 开了 addable，或标签带放不下；服务端直出与挂载前按这条走。 |
| `collection` | `TabsNode[]` |  | 条目数据，标签文本、禁用、逐条可关闭与图标的事实源。提供后 trigger 部件只需声明 value。 未提供时回到文本与禁用都写在 trigger 上的方式，可关闭只有整组的 closable。 |
| `value` | `string \| null` |  | 选中值。提供即受控：内部不再自行修改，只发 onValueChange。 |
| `defaultValue` | `string \| null` |  |  |
| `orientation` | `Orientation` |  | 方向键轴向，默认 horizontal；不同轴的方向键放行给页面滚动与读屏。 |
| `placement` | `TabsPlacement` |  | 标签带落在面板的哪一侧，默认 start；轴向仍由 orientation 定（横排上 / 下，竖排行首侧 / 行尾侧）。 只换版面，不改 DOM 序：标签带在读屏与 Tab 序里照旧排在面板之前。 |
| `fullWidth` | `boolean` |  | 横排的标签按标签带的宽度平分，默认 false（标签只占自己的字宽）。标签带本就撑满一行， 这一项让标签把它铺满；segmented 本就平分，竖排不受影响。 |
| `dir` | `Direction` |  | 文字方向，默认 ltr；只影响水平轴上 ArrowLeft / ArrowRight 的前后语义。 |
| `activationMode` | `TabsActivationMode` |  | 方向键移动焦点时是否同时切换选中，默认 automatic。 |
| `loop` | `boolean` |  | 方向键到达末尾是否回绕，默认 true。 |
| `variant` | `TabsVariant` |  | 形态：line / card / segmented，决定选中态的绘制方式。默认 line。 |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。 |
| `reorderable` | `boolean` |  | 标签可以拖动换位。整个标签都是拖动源，不另设把手。 顺序不进入状态机：collection 是 prop，库没有自己的标签序可写，只发 onTabMove。 |
| `onTabMove` | `(details: TabsMoveDetails) => void` |  |  |
| `closable` | `boolean` |  | 标签可关闭：点 close-trigger，或焦点在标签上按 Delete / Backspace，即发 onTabClose。 库不持有标签序，只发意图，是否删除由数据源决定。这是整组的缺省，collection 的条目可以逐条覆盖。 |
| `onTabClose` | `(details: TabsCloseDetails) => void` |  | 标签被关闭。 |
| `addable` | `boolean` |  | 显示新增钮：点 add-trigger 即发 onTabAdd，默认 false。库不建标签，只发意图：新标签由数据源追加、 写回 collection，要选中它就一并写回 value。焦点留在新增钮上，不跟着挪。 |
| `onTabAdd` | `() => void` |  | 新增钮被按下。 |
| `lazyMount` | `boolean` |  | 面板内容等到对应标签第一次被选中才渲染，默认 false（全部面板首帧即渲染）。 面板节点本身常在，只推迟里面的内容。 |
| `unmountOnExit` | `boolean` |  | 标签被选走后卸掉面板内容，默认 false（选走只 hidden，内容与其状态留着）。 与 lazyMount 同开时只有选中面板有内容。 |
| `translations` | `Partial<TabsTranslations>` |  |  |
| `onValueChange` | `(details: TabsValueChangeDetails) => void` |  | value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 |

### TabsNode

`collection` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | 是 |  |
| `label` | `string` |  | 标签上的文本；默认回退为 value。 |
| `disabled` | `boolean` |  | 条目禁用：方向键跳过它，但它仍可聚焦、仍是导航起点。 |
| `closable` | `boolean` |  | 这一条能不能关。写了以这一条为准，没写随整组的 closable：整组可关时也能把某一条固定住， 整组不可关时也能单独放开某一条。不能关的标签收起关闭钮，Delete / Backspace 也不发关闭意图。 |
| `icon` | `IconRecord` |  | 图标：标准结构把它铺在标签文字之前。纯装饰，读屏从标签文字取名； 手写结构时图标由作者自己放进 trigger，这一项不参与。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `value-change` | `TabsValueChangeDetails` | 选中值变化；detail 为 `{ value: string \| null }` |
| `tab-move` | `TabsMoveDetails` | 标签换位；detail 为 `{ value, from, to, values }`，values 是重排后的整份标签序 |
| `tab-close` | `TabsCloseDetails` | 标签被关闭；detail 为 `{ value, values }`，values 是关闭该标签之后剩余的标签序 |
| `tab-add` | — | 新增钮被按下；没有 detail，新标签由使用方追加进自己的数据源 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhTabsRoot` | `default` | — |  |
| `XhTabsRoot` | `panel` | `TabsNodeMeta` | 每个标签对应面板的内容。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhTabsCloseTrigger` | `value` | `string` | 是 | 所属标签的 value。 |
| `XhTabsCloseTrigger` | `disabled` | `boolean` |  | 默认交给 connect 查询 collection，与所属标签同一条来路。 |
| `XhTabsContent` | `value` | `string` | 是 |  |
| `XhTabsRoot` | `renderPanel` | `(node: TabsNodeMeta) => ReactNode` |  | 每块面板的内容；未提供时为空面板。 |
| `XhTabsRoot` | `children` | `ReactNode` |  |  |
| `XhTabsTabDragTrigger` | `value` | `string` | 是 | 所属标签的 value。 |
| `XhTabsTrigger` | `value` | `string` | 是 |  |
| `XhTabsTrigger` | `disabled` | `boolean` |  | 默认交给 connect 查询 collection，写死 false 会覆盖数据中的禁用。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `trigger` | 'active' \| 'inactive' |
| `content` | 'active' \| 'inactive' |

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`VALUE.SET` · `LIST.TRACKED` · `TRIGGER.SELECT` · `TRIGGER.FOCUS` · `TRIGGER.NAVIGATE` · `LIST.BLUR` · `TAB_DRAG.START` · `TAB_DRAG.MOVE` · `TAB_DRAG.END` · `TAB_DRAG.CANCEL` · `TAB.MOVE_BY` · `TAB.CLOSE` · `TAB.ADD` · `ADD.PRESS` · `PRESS.START` · `PRESS.END` · `SCROLL.PREV` · `SCROLL.NEXT` · `SCROLL.BY` · `SCROLL.FRAME` · `PAN.START` · `PAN.MOVE` · `PAN.END` · `PAN.CANCEL` · `OVERFLOW.SELECT`

**判据**：`isAutomatic` · `canPress`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `value` | `string \| null` |  |
| `collection` | `readonly TabsNodeMeta[]` | 由 collection 推导的条目元信息，按数据顺序排列；未提供 collection 时为空数组。 |
| `focusedValue` | `string \| null` | 焦点在组外时为 null。 |
| `dropTarget` | `DropTarget \| null` | 当前的落点；松手即落在此处。未落在任何标签上时为 null。 |
| `announcement` | `string` | 读屏播报文本。渲染进 live-region，不进入视觉版面。 |
| `overflow` | `TabsOverflow \| null` | 标签带放不放得下：放得下时为 null，放不下时记两端各还有没有被裁掉的标签。 |
| `overflowItems` | `readonly TabsOverflowItem[]` | 列在「更多」下拉里的标签（此刻没有整个露在可见区里的），文档序；放得下时为空数组。 |
| `setValue` | `(next: string \| null) => void` | 传 null 清空选中：context.value 与受控 value 都能表达无选中，写入侧同样接受。 |
| `getRootProps` | `() => T['element']` |  |
| `getListProps` | `() => T['element']` |  |
| `getTriggerProps` | `(props: TabsTriggerProps) => T['button']` |  |
| `getCloseTriggerProps` | `(props: TabsTriggerProps) => T['button']` | 标签的关闭钮：紧跟在所属 trigger 之后、与它平级。点按发 onTabClose，与标签上按 Delete / Backspace 同一个意图。 鼠标与触屏专用：对读屏隐藏、不占 Tab 位，键盘那一路在标签自己身上。这一条不能关时 hidden（条目的 closable， 没写随整组），所属标签禁用时 disabled。 |
| `getAddTriggerProps` | `() => T['button']` | 新增钮：root 的孩子、排在标签带之后（不进 tablist），自占一个 Tab 位，不是方向键走位的一站。 点按（键盘 Enter / Space 走原生按钮的激活）发 onTabAdd，焦点留在钮上。addable 关闭时 hidden。 |
| `isContentMounted` | `(value: string) => boolean` | 该面板此刻是否渲染内容：选中的面板总是渲染；未选中的面板按 lazyMount / unmountOnExit 判—— 从没被选中过且开了 lazyMount 的不渲染，被选中过又被选走且开了 unmountOnExit 的不渲染，其余照常渲染（只 hidden）。 |
| `getIndicatorProps` | `() => T['element']` | 选中标签下的滑条；位置由状态机测量后写为内联样式，没有选中项时 hidden。 |
| `getSeparatorProps` | `() => T['element']` | 标签之间的细分隔线，纯装饰。 |
| `getPrevTriggerProps` | `() => T['button']` | 标签带的前后翻页钮：标签带放不下时显示，挪到尽头的那一侧禁用；不占 Tab 位、对读屏隐藏—— 键盘用户用方向键在标签间移动，焦点落到被裁掉的标签上时标签带自己挪过去。 |
| `getNextTriggerProps` | `() => T['button']` |  |
| `getOverflowTriggerProps` | `() => T['button']` | 标签带之后的「更多」钮，也是「更多」下拉（一张 Menu）的触发器：放不下时露面，放得下时 hidden。 它在 tablist 之外、自占一个 Tab 位，不是方向键走位的一站。适配器按 asChild 的规则把菜单的开合接线合进来， 解剖标记归标签页。 |
| `getContentProps` | `(props: TabsContentProps) => T['element']` |  |
| `getTabDragTriggerProps` | `(props: TabsTriggerProps) => T['element']` | 标签拖动把手。触屏路径唯一的入口，不占 Tab 位。 常驻即可：reorderable 关闭或该标签禁用时它声明 data-disabled、也不再让出滚动， 渲染不会出错。按是否可拖动决定是否渲染，会使 DOM 结构随状态变化。 |
| `getLiveRegionProps` | `() => T['element']` | 拖动过程的读屏播报区。视觉隐藏，文本取自 announcement。 它必须在拖动开始之前就在 DOM 上：读屏不播报后插入的节点。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[标签页（Tabs）模式](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/#keyboardinteraction)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `ArrowRight` / `ArrowDown` | focus in list, 按键与 orientation 同轴 | 焦点移到下一个 trigger（禁用项跳过、尽头按 loop 回绕）；automatic 模式顺带切换选中 |
| `ArrowLeft` / `ArrowUp` | focus in list, 按键与 orientation 同轴 | 焦点移到上一个 trigger；automatic 模式顺带切换选中 |
| `Home` | focus in list | 焦点移到首个可停留 trigger |
| `End` | focus in list | 焦点移到末个可停留 trigger |
| `Enter` / `Space` | focus in trigger, not disabled | 把选中切到焦点所在 trigger（manual 模式的确认键） |
| `Enter` / `Space` | held in trigger, not disabled | 按住期间该 trigger 投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下。选中与按压互相独立，确认语义照旧由这一次按键承担 |
| `Delete` / `Backspace` | focus in trigger, 这一条可关闭（条目的 closable，没写随整组）, not disabled | 关闭焦点所在标签：发 onTabClose（被关的标签与剩余标签序），与点 close-trigger 同一个意图；库不改标签序，标签由数据源删掉。条目上写了 closable: false 的标签按了不发 |
| `Tab` / `Shift+Tab` | addable 开启、新增钮在场 | 新增钮在标签带之后自占一个 Tab 位（与「更多」钮并存时按 DOM 序先后）：从标签带往后 Tab 先落到它、再到面板。它在 tablist 之外、不是方向键走位的一站，方向键只在标签之间走 |
| `Enter` / `Space` | 焦点在新增钮上 | 发 onTabAdd（与点按同一个意图，走原生按钮的激活）。库不建标签、不挪焦点：焦点留在新增钮上，可以连着新建；数据源追加标签并把它写回 value 时，新标签接过整组的 Tab 停靠点，Shift+Tab 回到它、Tab 进到它的面板。要让焦点直接落到新标签上，由作者在写回之后自己聚焦 |
| `Enter` / `Space` | held on add-trigger | 按住期间新增钮投影 data-pressed，与指针 :active 同一副按压面；抬起、失焦或指针取消撤下 |
| `Tab` / `Shift+Tab` | focus in list | 整组只有锚点 trigger 留在 Tab 序列内，一次 Tab 进出；无锚点时由 list 兜底，焦点进来后转投锚点 trigger（即选中项），锚点缺席或被禁用才落首个可停留项 |
| `Tab` / `Shift+Tab` | 标签带放不下、「更多」钮露面 | 「更多」钮在标签带之后自占一个 Tab 位：从标签带往后 Tab 先落到它、再到面板。它在 tablist 之外、不是方向键走位的一站，方向键只在标签之间走，尽头按 loop 回绕到另一端的标签 |
| `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 焦点在「更多」钮上 | 展开「更多」下拉：Enter / Space / ArrowDown 落到首项，ArrowUp 落到末项；下拉里选中一项即选中那个标签并把它挪进可见区，下拉收起、焦点回到钮上 |
| `Escape` | 「更多」下拉展开 | 收起下拉，焦点回到「更多」钮 |
| `Alt+ArrowLeft` / `Alt+ArrowRight` / `Alt+ArrowUp` / `Alt+ArrowDown` | focus in list, reorderable 开启, 按键与 orientation 同轴 | 把焦点标签在标签带里往前 / 往后挪一位，按一下就是一次完整提交，不进拖动态；横轴跟着文字方向翻、rtl 下左右两键对调，竖排的上下两键不对调；已是首位 / 末位就不动，也不回绕；标签序不进库，只报一次重排好的新顺序。裸方向键仍是导航、Enter/Space 仍是确认 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `list` | `aria-orientation` | 'horizontal' \| 'vertical' |
| `list` | `role` | 'tablist' |
| `trigger` | `aria-controls` | `content` 部件的 id |
| `trigger` | `aria-disabled` | 'true' \| 'false' |
| `trigger` | `aria-selected` | 'true' \| 'false' |
| `trigger` | `role` | 'tab' |
| `close-trigger` | `aria-hidden` | 'true' |
| `indicator` | `aria-hidden` | 'true' |
| `separator` | `aria-hidden` | 'true' |
| `prev-trigger` | `aria-hidden` | 'true' |
| `next-trigger` | `aria-hidden` | 'true' |
| `overflow-trigger` | `aria-label` | translations.overflowTrigger |
| `add-trigger` | `aria-label` | translations.addTrigger |
| `content` | `aria-labelledby` | `trigger` 部件的 id |
| `content` | `role` | 'tabpanel' |
| `tab-drag-trigger` | `aria-hidden` | 'true' |
| `live-region` | `aria-atomic` | 'true' |
| `live-region` | `aria-live` | 'polite' |
| `live-region` | `role` | 'status' |

- 关闭钮与翻页钮是指针的辅助入口，对读屏隐藏、不占 Tab 位。
- 「更多」钮与新增钮的可及名缺省为 `More tabs` 与 `Add tab`，分别用 `translations.overflowTrigger` 与 `translations.addTrigger` 换成本地文案；「更多」菜单里的文字取标签的 `aria-label`，没有时取标签文字，禁用的标签在菜单里同样禁用。
- 面板节点常在，`lazyMount` / `unmountOnExit` 只管面板里的内容，标签的 `aria-controls` 始终指得到它。

## 样式参考

### 皮肤

`@xihan-ui/styles/tabs.css` 按 `[data-scope="tabs"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-tabs` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-full-width` | ''（条件成立时才出现） |
| `root` | `data-orientation` | 'horizontal' \| 'vertical' |
| `root` | `data-placement` | 'start' \| 'end' |
| `root` | `data-size` | props.size |
| `root` | `data-tone` | props.tone |
| `root` | `data-trailing` | ''（条件成立时才出现） |
| `root` | `data-variant` | 'card' \| 'line' \| 'segmented' |
| `list` | `data-instant` | ''（条件成立时才出现） |
| `trigger` | `data-closable` | ''（条件成立时才出现） |
| `trigger` | `data-current` | ''（条件成立时才出现） |
| `trigger` | `data-disabled` | ''（条件成立时才出现） |
| `trigger` | `data-draggable` | ''（条件成立时才出现） |
| `trigger` | `data-dragging` | ''（条件成立时才出现） |
| `trigger` | `data-drop` | 'before' \| 'after' |
| `trigger` | `data-pressed` | ''（条件成立时才出现） |
| `trigger` | `data-state` | 'active' \| 'inactive' |
| `trigger` | `data-xh-collection-context` | 'nav'（条件成立时才出现） |
| `trigger` | `data-xh-collection-item` | ''（条件成立时才出现） |
| `trigger` | `data-xh-collection-size` | props.size（条件成立时才出现） |
| `close-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `close-trigger` | `data-xh-action-control` | '' |
| `close-trigger` | `data-xh-action-display` | 'always' |
| `close-trigger` | `data-xh-action-profile` | 'icon' |
| `close-trigger` | `data-xh-action-size` | 'xs' |
| `close-trigger` | `data-xh-action-variant` | 'ghost' |
| `close-trigger` | `data-xh-glyph` | '' |
| `indicator` | `data-instant` | ''（条件成立时才出现） |
| `indicator` | `data-orientation` | 'horizontal' \| 'vertical' |
| `indicator` | `data-placement` | 'start' \| 'end' |
| `indicator` | `data-value` | context.get('value') |
| `indicator` | `data-variant` | 'card' \| 'line' \| 'segmented' |
| `separator` | `data-orientation` | 'horizontal' \| 'vertical' |
| `prev-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `prev-trigger` | `data-orientation` | 'horizontal' \| 'vertical' |
| `prev-trigger` | `data-xh-action-control` | '' |
| `prev-trigger` | `data-xh-action-display` | 'always' |
| `prev-trigger` | `data-xh-action-profile` | 'icon' |
| `prev-trigger` | `data-xh-action-size` | props.size |
| `prev-trigger` | `data-xh-action-variant` | 'ghost' |
| `prev-trigger` | `data-xh-glyph` | '' |
| `next-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `next-trigger` | `data-orientation` | 'horizontal' \| 'vertical' |
| `next-trigger` | `data-xh-action-control` | '' |
| `next-trigger` | `data-xh-action-display` | 'always' |
| `next-trigger` | `data-xh-action-profile` | 'icon' |
| `next-trigger` | `data-xh-action-size` | props.size |
| `next-trigger` | `data-xh-action-variant` | 'ghost' |
| `next-trigger` | `data-xh-glyph` | '' |
| `overflow-trigger` | `data-orientation` | 'horizontal' \| 'vertical' |
| `overflow-trigger` | `data-xh-action-control` | '' |
| `overflow-trigger` | `data-xh-action-display` | 'always' |
| `overflow-trigger` | `data-xh-action-profile` | 'icon' |
| `overflow-trigger` | `data-xh-action-size` | props.size |
| `overflow-trigger` | `data-xh-action-variant` | 'ghost' |
| `overflow-trigger` | `data-xh-glyph` | '' |
| `add-trigger` | `data-orientation` | 'horizontal' \| 'vertical' |
| `add-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `add-trigger` | `data-xh-action-control` | '' |
| `add-trigger` | `data-xh-action-display` | 'always' |
| `add-trigger` | `data-xh-action-profile` | 'icon' |
| `add-trigger` | `data-xh-action-size` | props.size |
| `add-trigger` | `data-xh-action-variant` | 'ghost' |
| `add-trigger` | `data-xh-glyph` | '' |
| `content` | `data-state` | 'active' \| 'inactive' |
| `tab-drag-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `tab-drag-trigger` | `data-dragging` | ''（条件成立时才出现） |
| `live-region` | `data-xh-visually-hidden` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-tabs-content-fg` | `content` | `color` | `default` | `--xh-fg-default` | tabs 的 content 部件 color 覆盖槽。 |
| `--xh-tabs-content-py` | `content` | `padding-block` | `default` | `--xh-stack-gap-md` | tabs 的 content 部件 padding-block 覆盖槽。 |
| `--xh-tabs-drag-fg` | `tab-drag-trigger` | `color` | `default` | `--xh-fg-subtle` | tabs 的 tab-drag-trigger 部件 color 覆盖槽。 |
| `--xh-tabs-drag-fg-disabled` | `tab-drag-trigger` | `color` | `disabled` | `--xh-fg-disabled` | tabs 的 tab-drag-trigger 部件 color 覆盖槽。 |
| `--xh-tabs-drag-fg-dragging` | `tab-drag-trigger` | `color` | `disabled`<br>`dragging`<br>`hover`<br>`not([data-disabled])` | `--xh-fg-default` | tabs 的 tab-drag-trigger 部件 color 覆盖槽。 |
| `--xh-tabs-drag-grip-long` | `root`<br>`tab-drag-trigger` | `block-size`<br>`inline-size` | `empty`<br>`orientation=vertical` | `--xh-space-2` | tabs 的 root、tab-drag-trigger 部件 block-size、inline-size 覆盖槽。 |
| `--xh-tabs-drag-grip-short` | `root`<br>`tab-drag-trigger` | `block-size`<br>`inline-size` | `empty`<br>`orientation=vertical` | `--xh-space-1` | tabs 的 root、tab-drag-trigger 部件 block-size、inline-size 覆盖槽。 |
| `--xh-tabs-drag-radius` | `tab-drag-trigger` | `border-radius` | `default` | `--xh-shape-control` | tabs 的 tab-drag-trigger 部件 border-radius 覆盖槽。 |
| `--xh-tabs-drag-size` | `tab-drag-trigger` | `block-size`<br>`inline-size` | `default` | `--xh-control-indicator-size` | tabs 的 tab-drag-trigger 部件 block-size、inline-size 覆盖槽。 |
| `--xh-tabs-dragging-opacity` | `trigger` | `opacity` | `dragging` | `--xh-state-dragging-opacity` | tabs 的 trigger 部件 opacity 覆盖槽。 |
| `--xh-tabs-drop-fg` | `trigger` | `background` | `drop=after`<br>`drop=before`<br>`is([data-drop='before'], [data-drop='after'])` | `--xh-bg-brand` | tabs 的 trigger 部件 background 覆盖槽。 |
| `--xh-tabs-drop-line` | `root`<br>`trigger` | `block-size`<br>`inline-size` | `drop=after`<br>`drop=before`<br>`is([data-drop='before'], [data-drop='after'])`<br>`orientation=horizontal`<br>`orientation=vertical` | `--xh-stroke-thick` | tabs 的 root、trigger 部件 block-size、inline-size 覆盖槽。 |
| `--xh-tabs-gap` | `root` | `column-gap`<br>`gap`<br>`row-gap` | `default`<br>`orientation=vertical`<br>`trailing` | `--xh-stack-gap-md` | tabs 的 root 部件 column-gap、gap、row-gap 覆盖槽。 |
| `--xh-tabs-indicator-bg` | `indicator`<br>`root`<br>`trigger` | `background` | `current`<br>`default`<br>`drop`<br>`not([data-drop])`<br>`variant=line` | `--xh-_tabs-accent` | tabs 的 indicator、root、trigger 部件 background 覆盖槽。 |
| `--xh-tabs-indicator-radius` | `indicator`<br>`root`<br>`trigger` | `border-radius` | `current`<br>`default`<br>`drop`<br>`not([data-drop])`<br>`variant=line` | `--xh-shape-pill` | tabs 的 indicator、root、trigger 部件 border-radius 覆盖槽。 |
| `--xh-tabs-indicator-thickness` | `indicator`<br>`root`<br>`trigger` | `block-size`<br>`inline-size` | `current`<br>`default`<br>`drop`<br>`not([data-drop])`<br>`not([data-variant='segmented'])`<br>`orientation=horizontal`<br>`orientation=vertical`<br>`variant=line`<br>`variant=segmented` | `--xh-stroke-thick` | tabs 的 indicator、root、trigger 部件 block-size、inline-size 覆盖槽。 |
| `--xh-tabs-list-bg` | `list` | `background` | `default` | `--xh-_tabs-list-bg` | tabs 的 list 部件 background 覆盖槽。 |
| `--xh-tabs-list-border` | `list`<br>`root` | `border`<br>`border-block-end`<br>`border-block-start`<br>`border-inline-end`<br>`border-inline-start` | `default`<br>`not([data-variant='segmented'])`<br>`placement=end`<br>`variant=segmented` | `--xh-border-default`<br>`transparent` | tabs 的 list、root 部件 border、border-block-end、border-block-start、border-inline-end、border-inline-start 覆盖槽。 |
| `--xh-tabs-list-gap` | `close-trigger`<br>`list`<br>`root` | `gap`<br>`margin-block-start`<br>`margin-inline-start` | `default`<br>`orientation=vertical` | `--xh-_tabs-list-gap` | tabs 的 close-trigger、list、root 部件 gap、margin-block-start、margin-inline-start 覆盖槽。 |
| `--xh-tabs-list-p` | `list`<br>`next-trigger`<br>`prev-trigger` | `inset-block-end`<br>`inset-block-start`<br>`inset-inline`<br>`inset-inline-end`<br>`inset-inline-start`<br>`padding` | `default`<br>`orientation=vertical` | `--xh-_tabs-list-p` | tabs 的 list、next-trigger、prev-trigger 部件 inset-block-end、inset-block-start、inset-inline、inset-inline-end、inset-inline-start、padding 覆盖槽。 |
| `--xh-tabs-list-radius` | `list` | `border-radius` | `default` | `--xh-_tabs-list-radius` | tabs 的 list 部件 border-radius 覆盖槽。 |
| `--xh-tabs-scroll-icon-size` | `next-trigger`<br>`prev-trigger` | `--xh-icon-size` | `default` | `--xh-_action-profile-glyph-size` | tabs 的 next-trigger、prev-trigger 部件 --xh-icon-size 覆盖槽。 |
| `--xh-tabs-scroll-trigger-bg` | `next-trigger`<br>`prev-trigger` | `--xh-ink-surface`<br>`background-color` | `default`<br>`disabled`<br>`focus-visible`<br>`xh-ink-surface` | `--xh-_tabs-scroll-trigger-bg` | tabs 的 next-trigger、prev-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-tabs-scroll-trigger-fg` | `next-trigger`<br>`prev-trigger` | `color` | `default`<br>`focus-visible` | `--xh-fg-muted` | tabs 的 next-trigger、prev-trigger 部件 color 覆盖槽。 |
| `--xh-tabs-separator-bg` | `separator` | `background` | `default` | `--xh-border-default` | tabs 的 separator 部件 background 覆盖槽。 |
| `--xh-tabs-separator-radius` | `separator` | `border-radius` | `default` | `--xh-shape-pill` | tabs 的 separator 部件 border-radius 覆盖槽。 |
| `--xh-tabs-separator-size` | `separator` | `block-size` | `default` | `--xh-space-4` | tabs 的 separator 部件 block-size 覆盖槽。 |
| `--xh-tabs-separator-thickness` | `separator` | `block-size`<br>`inline-size` | `default`<br>`orientation=vertical` | `--xh-stroke-thin` | tabs 的 separator 部件 block-size、inline-size 覆盖槽。 |
| `--xh-tabs-trigger-bg` | `root`<br>`trigger` | `background`<br>`background-color` | `is([data-variant='card'], [data-variant='segmented'])`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `transparent` | tabs 的 root、trigger 部件 background、background-color 覆盖槽。 |
| `--xh-tabs-trigger-bg-current` | `indicator`<br>`root`<br>`trigger` | `background`<br>`background-color` | `current`<br>`disabled`<br>`error`<br>`is([data-variant='card'], [data-variant='segmented'])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`state=active`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `--xh-_tabs-trigger-bg-active`<br>`--xh-_tone-subtle`<br>`transparent` | tabs 的 indicator、root、trigger 部件 background、background-color 覆盖槽。 |
| `--xh-tabs-trigger-bg-current-hover` | `root`<br>`trigger` | `background`<br>`background-color` | `current`<br>`disabled`<br>`error`<br>`hover`<br>`is([data-variant='card'], [data-variant='segmented'])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`not([data-disabled])`<br>`state=active`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `--xh-_tabs-trigger-bg-active-hover`<br>`--xh-bg-subtle` | tabs 的 root、trigger 部件 background、background-color 覆盖槽。 |
| `--xh-tabs-trigger-bg-hover` | `root`<br>`trigger` | `background`<br>`background-color` | `disabled`<br>`error`<br>`hover`<br>`is([data-variant='card'], [data-variant='segmented'])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`not([data-disabled])`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `--xh-_tabs-trigger-bg-hover`<br>`--xh-bg-subtle` | tabs 的 root、trigger 部件 background、background-color 覆盖槽。 |
| `--xh-tabs-trigger-bg-pressed` | `root`<br>`trigger` | `background`<br>`background-color` | `disabled`<br>`error`<br>`is(:active, [data-pressed])`<br>`is([data-variant='card'], [data-variant='segmented'])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`not([data-disabled])`<br>`not([data-state='active'])`<br>`pressed`<br>`state=active`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `--xh-_tabs-trigger-bg-pressed`<br>`--xh-bg-subtle-hover` | tabs 的 root、trigger 部件 background、background-color 覆盖槽。 |
| `--xh-tabs-trigger-border` | `trigger` | `border` | `default` | `--xh-_tabs-trigger-border` | tabs 的 trigger 部件 border 覆盖槽。 |
| `--xh-tabs-trigger-border-current` | `indicator`<br>`root`<br>`trigger` | `border`<br>`border-color` | `is([data-variant='card'], [data-variant='segmented'])`<br>`state=active`<br>`variant=card`<br>`variant=segmented` | `--xh-_tabs-trigger-border-active`<br>`--xh-_tone-border` | tabs 的 indicator、root、trigger 部件 border、border-color 覆盖槽。 |
| `--xh-tabs-trigger-fg` | `root`<br>`trigger` | `color` | `is([data-variant='card'], [data-variant='segmented'])`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `--xh-fg-muted` | tabs 的 root、trigger 部件 color 覆盖槽。 |
| `--xh-tabs-trigger-fg-current` | `root`<br>`trigger` | `color` | `current`<br>`disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:active, [data-pressed])`<br>`is(:focus-visible, [data-highlighted])`<br>`is([data-variant='card'], [data-variant='segmented'])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`state=active`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `--xh-_tabs-accent-text`<br>`--xh-_tabs-accent-text-strong` | tabs 的 root、trigger 部件 color 覆盖槽。 |
| `--xh-tabs-trigger-fg-hover` | `root`<br>`trigger` | `color` | `disabled`<br>`error`<br>`hover`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`variant=line`<br>`xh-collection-context=nav` | `--xh-fg-default` | tabs 的 root、trigger 部件 color 覆盖槽。 |
| `--xh-tabs-trigger-fg-pressed` | `root`<br>`trigger` | `color` | `disabled`<br>`error`<br>`is(:active, [data-pressed])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`variant=line`<br>`xh-collection-context=nav` | `--xh-fg-default` | tabs 的 root、trigger 部件 color 覆盖槽。 |
| `--xh-tabs-trigger-font-size` | `trigger` | `font-size` | `default` | `--xh-_tabs-trigger-font-size` | tabs 的 trigger 部件 font-size 覆盖槽。 |
| `--xh-tabs-trigger-font-weight` | `root`<br>`trigger` | `font-weight` | `is([data-variant='card'], [data-variant='segmented'])`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `--xh-font-weight-regular`<br>`--xh-text-label-weight` | tabs 的 root、trigger 部件 font-weight 覆盖槽。 |
| `--xh-tabs-trigger-font-weight-current` | `root`<br>`trigger` | `font-weight` | `current`<br>`disabled`<br>`error`<br>`is([data-variant='card'], [data-variant='segmented'])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`state=active`<br>`variant=card`<br>`variant=line`<br>`variant=segmented`<br>`xh-collection-context=nav` | `--xh-font-weight-medium` | tabs 的 root、trigger 部件 font-weight 覆盖槽。 |
| `--xh-tabs-trigger-gap` | `trigger` | `gap` | `default` | `--xh-control-gap-md` | tabs 的 trigger 部件 gap 覆盖槽。 |
| `--xh-tabs-trigger-h` | `add-trigger`<br>`close-trigger`<br>`next-trigger`<br>`overflow-trigger`<br>`prev-trigger`<br>`root`<br>`trigger` | `block-size`<br>`inline-size`<br>`margin-block-end`<br>`margin-block-start`<br>`margin-inline-end`<br>`margin-inline-start`<br>`padding-inline-end` | `default`<br>`has(+ [data-scope='tabs'][data-part='close-trigger']:not([hidden])`<br>`orientation=vertical`<br>`xh-action-profile=icon` | `--xh-_tabs-trigger-h` | tabs 的 add-trigger、close-trigger、next-trigger、overflow-trigger、prev-trigger、root、trigger 部件 block-size、inline-size、margin-block-end、margin-block-start、margin-inline-end、margin-inline-start、padding-inline-end 覆盖槽。 |
| `--xh-tabs-trigger-px` | `trigger` | `padding-inline` | `default` | `--xh-_tabs-trigger-px` | tabs 的 trigger 部件 padding-inline 覆盖槽。 |
| `--xh-tabs-trigger-radius` | `indicator`<br>`trigger` | `border-radius` | `default`<br>`variant=segmented` | `--xh-_tabs-trigger-radius`<br>`--xh-shape-inset` | tabs 的 indicator、trigger 部件 border-radius 覆盖槽。 |
| `--xh-tabs-trigger-shadow-current` | `indicator`<br>`root`<br>`trigger` | `box-shadow` | `is([data-variant='card'], [data-variant='segmented'])`<br>`state=active`<br>`variant=card`<br>`variant=segmented` | `--xh-_tabs-trigger-shadow-active`<br>`--xh-elevation-raised` | tabs 的 indicator、root、trigger 部件 box-shadow 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 指示与换位 · 出现 · 列表（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-fade-in` · `xh-pop-in` · `xh-pop-out` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`background-color` · `block-size` · `border-color` · `box-shadow` · `color` · `inline-size` · `opacity` · `transform` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

皮肤之外还有一段：值由内核逐帧算出（`frameLoop` · `isTweenDone` · `tweenValueAt`），皮肤里看不到这段；退场由适配器的退场闸门把关，动画播完才真收起；内核按组件所在的作用域判断减弱动效（最近的 `data-motion`、应用级覆盖、系统偏好），据此决定要不要动。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断；内核驱动的那段不经令牌层，由内核按元素判断后自行降级。

### 响应式

皮肤另按输入能力分档：`pointer: coarse`：同一份皮肤在触屏与带指针的设备上不一样，与视口宽度无关。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；另有按 `dir` 分支的规则。
