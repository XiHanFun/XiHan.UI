来源：https://ui.docs.xihanfun.com/components/navigation-menu

# NavigationMenu 导航菜单

用于站点顶部的多级导航菜单。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/navigation-menu" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/navigation-menu.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/navigation-menu" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/navigation-menu" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/navigation-menu.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

从顶部入口展开站点导航

```vue
<script setup lang="ts">
import { XhNavigationMenuLink, XhNavigationMenuRoot } from "@xihan-ui/vue";

const entries = [
  { value: "products", label: "产品" },
  { value: "docs", label: "文档" },
  { value: "resources", label: "资源" },
];
const panels: Record<string, Array<{ href: string; title: string; description: string }>> = {
  products: [
    { href: "#/products/headless", title: "无头内核", description: "框架无关的行为与状态" },
    { href: "#/products/adapters", title: "多端适配器", description: "Vue、React 与 Web Components" },
  ],
  docs: [
    { href: "#/docs/guide", title: "快速开始", description: "安装并创建第一个组件" },
    { href: "#/docs/components", title: "组件文档", description: "浏览组件与 API" },
  ],
  resources: [
    { href: "#/resources/themes", title: "主题", description: "令牌与视觉定制" },
    { href: "#/resources/examples", title: "示例", description: "常见界面组合" },
  ],
};
</script>

<template>
  <div style="inline-size: min(720px, 100%); padding-block-end: 180px">
    <XhNavigationMenuRoot :collection="entries">
      <template #panel="node">
        <XhNavigationMenuLink
          v-for="item in panels[node.value]"
          :key="item.href"
          :href="item.href"
          style="align-items: flex-start"
        >
          <span style="display: grid; gap: 2px">
            <strong>{{ item.title }}</strong>
            <span style="color: var(--xh-fg-muted)">{{ item.description }}</span>
          </span>
        </XhNavigationMenuLink>
      </template>
    </XhNavigationMenuRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhNavigationMenuLink, XhNavigationMenuRoot } from "@xihan-ui/react";

const entries = [
  { value: "products", label: "产品" },
  { value: "docs", label: "文档" },
  { value: "resources", label: "资源" },
];
const panels: Record<string, Array<{ href: string; title: string; description: string }>> = {
  products: [
    { href: "#/products/headless", title: "无头内核", description: "框架无关的行为与状态" },
    { href: "#/products/adapters", title: "多端适配器", description: "Vue、React 与 Web Components" },
  ],
  docs: [
    { href: "#/docs/guide", title: "快速开始", description: "安装并创建第一个组件" },
    { href: "#/docs/components", title: "组件文档", description: "浏览组件与 API" },
  ],
  resources: [
    { href: "#/resources/themes", title: "主题", description: "令牌与视觉定制" },
    { href: "#/resources/examples", title: "示例", description: "常见界面组合" },
  ],
};

export default function Demo(): ReactNode {
  return (
    <div style={{ inlineSize: "min(720px, 100%)", paddingBlockEnd: "180px" }}>
      <XhNavigationMenuRoot
        collection={entries}
        renderPanel={node => panels[node.value]?.map(item => (
          <XhNavigationMenuLink key={item.href} href={item.href} style={{ alignItems: "flex-start" }}>
            <span style={{ display: "grid", gap: "2px" }}>
              <strong>{item.title}</strong>
              <span style={{ color: "var(--xh-fg-muted)" }}>{item.description}</span>
            </span>
          </XhNavigationMenuLink>
        ))}
      />
    </div>
  );
}
```

```html
<div style="inline-size: min(720px, 100%); padding-block-end: 180px">
  <xh-navigation-menu style="display: contents">
    <nav data-xh-part="root">
      <ul data-xh-part="list">
        <li data-xh-part="item"><button data-xh-part="trigger" value="products">产品</button><div data-xh-part="content" value="products"><a data-xh-part="link" href="#/products/headless"><span><strong>无头内核</strong><br><span style="color: var(--xh-fg-muted)">框架无关的行为与状态</span></span></a><a data-xh-part="link" href="#/products/adapters"><span><strong>多端适配器</strong><br><span style="color: var(--xh-fg-muted)">Vue、React 与 Web Components</span></span></a></div></li>
        <li data-xh-part="item"><button data-xh-part="trigger" value="docs">文档</button><div data-xh-part="content" value="docs"><a data-xh-part="link" href="#/docs/guide"><span><strong>快速开始</strong><br><span style="color: var(--xh-fg-muted)">安装并创建第一个组件</span></span></a><a data-xh-part="link" href="#/docs/components"><span><strong>组件文档</strong><br><span style="color: var(--xh-fg-muted)">浏览组件与 API</span></span></a></div></li>
        <li data-xh-part="item"><button data-xh-part="trigger" value="resources">资源</button><div data-xh-part="content" value="resources"><a data-xh-part="link" href="#/resources/themes"><span><strong>主题</strong><br><span style="color: var(--xh-fg-muted)">令牌与视觉定制</span></span></a><a data-xh-part="link" href="#/resources/examples"><span><strong>示例</strong><br><span style="color: var(--xh-fg-muted)">常见界面组合</span></span></a></div></li>
        <li data-xh-part="indicator"></li>
      </ul>
    </nav>
  </xh-navigation-menu>
</div>
```

## 组件结构

加粗的是必需部件。

`data-scope="navigation-menu"`：**`root`** · **`list`** · **`item`** · `trigger` · `trigger-indicator` · `content` · `branch-trigger` · `branch-indicator` · `branch-content` · **`link`** · `indicator` · `viewport`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

列表里一项一个 li，带 `href` 的入口是直达链接，其余是入口按钮（文字取 `label`）加紧跟其后的面板，面板按 `children` 铺链接与子级（开关里是文字与展开方向标记，子级里同样逐层铺）；列表末尾是指示条。面板内容可由 `panel` 插槽整块接管（Web Components 用宿主直接子节点 `slot="panel:<值>"`）。

标准结构不铺的部件：`trigger-indicator` · `viewport`。

## 示例

### 竖向排列

在侧栏旁展开子级导航

```vue
<script setup lang="ts">
import { XhNavigationMenuLink, XhNavigationMenuRoot } from "@xihan-ui/vue";

const entries = [
  { value: "system", label: "系统管理" },
  { value: "monitor", label: "运行监控" },
  { value: "tool", label: "系统工具" },
];

const panels: Record<string, Array<{ href: string; label: string }>> = {
  system: [
    { href: "#/system/user", label: "用户" },
    { href: "#/system/role", label: "角色" },
  ],
  monitor: [
    { href: "#/monitor/online", label: "在线用户" },
    { href: "#/monitor/job", label: "定时任务" },
  ],
  tool: [{ href: "#/tool/codegen", label: "代码生成" }],
};
</script>

<template>
  <div style="inline-size: min(480px, 100%); padding-block-end: 40px">
    <XhNavigationMenuRoot
      :collection="entries"
      orientation="vertical"
      style="inline-size: 180px"
    >
      <template #panel="node">
        <XhNavigationMenuLink
          v-for="l in panels[node.value]"
          :key="l.href"
          :href="l.href"
        >
          {{ l.label }}
        </XhNavigationMenuLink>
      </template>
    </XhNavigationMenuRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhNavigationMenuLink, XhNavigationMenuRoot } from "@xihan-ui/react";

const entries = [
  { value: "system", label: "系统管理" },
  { value: "monitor", label: "运行监控" },
  { value: "tool", label: "系统工具" },
];

const panels: Record<string, Array<{ href: string; label: string }>> = {
  system: [
    { href: "#/system/user", label: "用户" },
    { href: "#/system/role", label: "角色" },
  ],
  monitor: [
    { href: "#/monitor/online", label: "在线用户" },
    { href: "#/monitor/job", label: "定时任务" },
  ],
  tool: [{ href: "#/tool/codegen", label: "代码生成" }],
};

export default function Demo(): ReactNode {
  return (
    <div style={{ inlineSize: "min(480px, 100%)", paddingBlockEnd: "40px" }}>
      <XhNavigationMenuRoot
        collection={entries}
        orientation="vertical"
        style={{ inlineSize: "180px" }}
        renderPanel={node => panels[node.value]?.map(l => (
          <XhNavigationMenuLink key={l.href} href={l.href}>
            {l.label}
          </XhNavigationMenuLink>
        ))}
      />
    </div>
  );
}
```

```html
<div style="inline-size: min(480px, 100%); padding-block-end: 40px">
  <xh-navigation-menu orientation="vertical" style="display: contents">
    <nav data-xh-part="root" style="inline-size: 180px">
      <ul data-xh-part="list">
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="system">系统管理</button>
          <div data-xh-part="content" value="system">
            <a data-xh-part="link" href="#/system/user">用户</a>
            <a data-xh-part="link" href="#/system/role">角色</a>
          </div>
        </li>
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="monitor">运行监控</button>
          <div data-xh-part="content" value="monitor">
            <a data-xh-part="link" href="#/monitor/online">在线用户</a>
            <a data-xh-part="link" href="#/monitor/job">定时任务</a>
          </div>
        </li>
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="tool">系统工具</button>
          <div data-xh-part="content" value="tool">
            <a data-xh-part="link" href="#/tool/codegen">代码生成</a>
          </div>
        </li>
        <li data-xh-part="indicator"></li>
      </ul>
    </nav>
  </xh-navigation-menu>
</div>
```

### 直达链接

混合下拉入口与普通链接

```vue
<script setup lang="ts">
import { XhNavigationMenuLink, XhNavigationMenuRoot } from "@xihan-ui/vue";

const entries = [
  { value: "products", label: "产品" },
  { value: "docs", label: "文档" },
  { value: "changelog", label: "更新日志", href: "#/changelog" },
];

const panels: Record<string, Array<{ href: string; label: string }>> = {
  products: [
    { href: "#/products/runtime", label: "运行时内核" },
    { href: "#/products/vue", label: "Vue 适配器" },
  ],
  docs: [
    { href: "#/docs/guide", label: "上手指南" },
    { href: "#/docs/anatomy", label: "部件解剖" },
  ],
};
</script>

<template>
  <div style="inline-size: min(640px, 100%); padding-block-end: 150px">
    <XhNavigationMenuRoot :collection="entries">
      <template #panel="node">
        <XhNavigationMenuLink
          v-for="l in panels[node.value]"
          :key="l.href"
          :href="l.href"
        >
          {{ l.label }}
        </XhNavigationMenuLink>
      </template>
    </XhNavigationMenuRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhNavigationMenuLink, XhNavigationMenuRoot } from "@xihan-ui/react";

const entries = [
  { value: "products", label: "产品" },
  { value: "docs", label: "文档" },
  { value: "changelog", label: "更新日志", href: "#/changelog" },
];

const panels: Record<string, Array<{ href: string; label: string }>> = {
  products: [
    { href: "#/products/runtime", label: "运行时内核" },
    { href: "#/products/vue", label: "Vue 适配器" },
  ],
  docs: [
    { href: "#/docs/guide", label: "上手指南" },
    { href: "#/docs/anatomy", label: "部件解剖" },
  ],
};

export default function Demo(): ReactNode {
  return (
    <div style={{ inlineSize: "min(640px, 100%)", paddingBlockEnd: "150px" }}>
      <XhNavigationMenuRoot
        collection={entries}
        renderPanel={node => panels[node.value]?.map(l => (
          <XhNavigationMenuLink key={l.href} href={l.href}>
            {l.label}
          </XhNavigationMenuLink>
        ))}
      />
    </div>
  );
}
```

```html
<div style="inline-size: min(640px, 100%); padding-block-end: 150px">
  <xh-navigation-menu style="display: contents">
    <nav data-xh-part="root">
      <ul data-xh-part="list">
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="products">产品</button>
          <div data-xh-part="content" value="products">
            <a data-xh-part="link" href="#/products/runtime">运行时内核</a>
            <a data-xh-part="link" href="#/products/vue">Vue 适配器</a>
          </div>
        </li>
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="docs">文档</button>
          <div data-xh-part="content" value="docs">
            <a data-xh-part="link" href="#/docs/guide">上手指南</a>
            <a data-xh-part="link" href="#/docs/anatomy">部件解剖</a>
          </div>
        </li>
        <li data-xh-part="item">
          <a data-xh-part="link" href="#/changelog">更新日志</a>
        </li>
        <li data-xh-part="indicator"></li>
      </ul>
    </nav>
  </xh-navigation-menu>
</div>
```

### 共享面板

在固定位置切换不同导航内容

```vue
<script setup lang="ts">
import {
  XhNavigationMenuContent,
  XhNavigationMenuItem,
  XhNavigationMenuLink,
  XhNavigationMenuList,
  XhNavigationMenuRoot,
  XhNavigationMenuTrigger,
  XhNavigationMenuViewport,
} from "@xihan-ui/vue";

const groups = [
  {
    value: "products",
    label: "产品",
    links: [
      { href: "#/products/runtime", label: "运行时内核" },
      { href: "#/products/vue", label: "Vue 适配器" },
      { href: "#/products/wc", label: "Web Components 适配器" },
    ],
  },
  {
    value: "docs",
    label: "文档",
    links: [{ href: "#/docs/guide", label: "上手指南" }],
  },
  {
    value: "about",
    label: "关于",
    links: [
      { href: "#/about/team", label: "团队" },
      { href: "#/about/contact", label: "联系我们" },
    ],
  },
];
</script>

<template>
  <div style="inline-size: min(640px, 100%); padding-block-end: 180px">
    <XhNavigationMenuRoot>
      <XhNavigationMenuList>
        <XhNavigationMenuItem v-for="g in groups" :key="g.value">
          <XhNavigationMenuTrigger :value="g.value">
            {{ g.label }}
          </XhNavigationMenuTrigger>
        </XhNavigationMenuItem>
      </XhNavigationMenuList>

      <XhNavigationMenuViewport>
        <XhNavigationMenuContent
          v-for="g in groups"
          :key="g.value"
          :value="g.value"
        >
          <XhNavigationMenuLink
            v-for="l in g.links"
            :key="l.href"
            :href="l.href"
          >
            {{ l.label }}
          </XhNavigationMenuLink>
        </XhNavigationMenuContent>
      </XhNavigationMenuViewport>
    </XhNavigationMenuRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhNavigationMenuContent,
  XhNavigationMenuItem,
  XhNavigationMenuLink,
  XhNavigationMenuList,
  XhNavigationMenuRoot,
  XhNavigationMenuTrigger,
  XhNavigationMenuViewport,
} from "@xihan-ui/react";

const groups = [
  {
    value: "products",
    label: "产品",
    links: [
      { href: "#/products/runtime", label: "运行时内核" },
      { href: "#/products/vue", label: "Vue 适配器" },
      { href: "#/products/wc", label: "Web Components 适配器" },
    ],
  },
  {
    value: "docs",
    label: "文档",
    links: [{ href: "#/docs/guide", label: "上手指南" }],
  },
  {
    value: "about",
    label: "关于",
    links: [
      { href: "#/about/team", label: "团队" },
      { href: "#/about/contact", label: "联系我们" },
    ],
  },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ inlineSize: "min(640px, 100%)", paddingBlockEnd: "180px" }}>
      <XhNavigationMenuRoot>
        <XhNavigationMenuList>
          {groups.map(g => (
            <XhNavigationMenuItem key={g.value}>
              <XhNavigationMenuTrigger value={g.value}>
                {g.label}
              </XhNavigationMenuTrigger>
            </XhNavigationMenuItem>
          ))}
        </XhNavigationMenuList>

        <XhNavigationMenuViewport>
          {groups.map(g => (
            <XhNavigationMenuContent key={g.value} value={g.value}>
              {g.links.map(l => (
                <XhNavigationMenuLink key={l.href} href={l.href}>
                  {l.label}
                </XhNavigationMenuLink>
              ))}
            </XhNavigationMenuContent>
          ))}
        </XhNavigationMenuViewport>
      </XhNavigationMenuRoot>
    </div>
  );
}
```

```html
<div style="inline-size: min(640px, 100%); padding-block-end: 180px">
  <xh-navigation-menu style="display: contents">
    <nav data-xh-part="root">
      <ul data-xh-part="list">
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="products">产品</button>
        </li>
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="docs">文档</button>
        </li>
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="about">关于</button>
        </li>
      </ul>

      <div data-xh-part="viewport">
        <div data-xh-part="content" value="products">
          <a data-xh-part="link" href="#/products/runtime">运行时内核</a>
          <a data-xh-part="link" href="#/products/vue">Vue 适配器</a>
          <a data-xh-part="link" href="#/products/wc">Web Components 适配器</a>
        </div>
        <div data-xh-part="content" value="docs">
          <a data-xh-part="link" href="#/docs/guide">上手指南</a>
        </div>
        <div data-xh-part="content" value="about">
          <a data-xh-part="link" href="#/about/team">团队</a>
          <a data-xh-part="link" href="#/about/contact">联系我们</a>
        </div>
      </div>
    </nav>
  </xh-navigation-menu>
</div>
```

### 面板子级

面板里的条目逐层原地展开，当前页所在的那几层随面板一起展开

```vue
<script setup lang="ts">
import { XhNavigationMenuRoot } from "@xihan-ui/vue";

const entries = [
  {
    value: "products",
    label: "产品",
    children: [
      { value: "overview", label: "产品概览", href: "#/products" },
      {
        value: "adapters",
        label: "框架适配器",
        children: [
          { value: "vue", label: "Vue", href: "#/products/vue" },
          { value: "react", label: "React", href: "#/products/react" },
          { value: "wc", label: "Web Components", href: "#/products/wc" },
          {
            value: "kits",
            label: "配套集成",
            children: [
              { value: "router", label: "路由集成", href: "#/products/router" },
              { value: "form", label: "表单集成", href: "#/products/form" },
            ],
          },
        ],
      },
      {
        value: "tools",
        label: "开发工具",
        children: [
          { value: "cli", label: "命令行", href: "#/products/cli" },
          { value: "figma", label: "设计插件", href: "#/products/figma" },
        ],
      },
    ],
  },
  {
    value: "docs",
    label: "文档",
    children: [
      { value: "guide", label: "上手指南", href: "#/docs/guide" },
      { value: "components", label: "组件文档", href: "#/docs/components" },
    ],
  },
];
</script>

<template>
  <div style="inline-size: min(640px, 100%); padding-block-end: 260px">
    <XhNavigationMenuRoot :collection="entries" />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhNavigationMenuRoot } from "@xihan-ui/react";

const entries = [
  {
    value: "products",
    label: "产品",
    children: [
      { value: "overview", label: "产品概览", href: "#/products" },
      {
        value: "adapters",
        label: "框架适配器",
        children: [
          { value: "vue", label: "Vue", href: "#/products/vue" },
          { value: "react", label: "React", href: "#/products/react" },
          { value: "wc", label: "Web Components", href: "#/products/wc" },
          {
            value: "kits",
            label: "配套集成",
            children: [
              { value: "router", label: "路由集成", href: "#/products/router" },
              { value: "form", label: "表单集成", href: "#/products/form" },
            ],
          },
        ],
      },
      {
        value: "tools",
        label: "开发工具",
        children: [
          { value: "cli", label: "命令行", href: "#/products/cli" },
          { value: "figma", label: "设计插件", href: "#/products/figma" },
        ],
      },
    ],
  },
  {
    value: "docs",
    label: "文档",
    children: [
      { value: "guide", label: "上手指南", href: "#/docs/guide" },
      { value: "components", label: "组件文档", href: "#/docs/components" },
    ],
  },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ inlineSize: "min(640px, 100%)", paddingBlockEnd: "260px" }}>
      <XhNavigationMenuRoot collection={entries} />
    </div>
  );
}
```

```html
<div style="inline-size: min(640px, 100%); padding-block-end: 260px">
  <xh-navigation-menu style="display: contents">
    <nav data-xh-part="root">
      <ul data-xh-part="list">
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="products">产品</button>
          <div data-xh-part="content" value="products">
            <a data-xh-part="link" href="#/products">产品概览</a>
            <button data-xh-part="branch-trigger" value="adapters">框架适配器<span data-xh-part="branch-indicator" value="adapters"></span></button>
            <div data-xh-part="branch-content" value="adapters">
              <a data-xh-part="link" href="#/products/vue">Vue</a>
              <a data-xh-part="link" href="#/products/react">React</a>
              <a data-xh-part="link" href="#/products/wc">Web Components</a>
              <button data-xh-part="branch-trigger" value="kits">配套集成<span data-xh-part="branch-indicator" value="kits"></span></button>
              <div data-xh-part="branch-content" value="kits">
                <a data-xh-part="link" href="#/products/router">路由集成</a>
                <a data-xh-part="link" href="#/products/form">表单集成</a>
              </div>
            </div>
            <button data-xh-part="branch-trigger" value="tools">开发工具<span data-xh-part="branch-indicator" value="tools"></span></button>
            <div data-xh-part="branch-content" value="tools">
              <a data-xh-part="link" href="#/products/cli">命令行</a>
              <a data-xh-part="link" href="#/products/figma">设计插件</a>
            </div>
          </div>
        </li>
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="docs">文档</button>
          <div data-xh-part="content" value="docs">
            <a data-xh-part="link" href="#/docs/guide">上手指南</a>
            <a data-xh-part="link" href="#/docs/components">组件文档</a>
          </div>
        </li>
        <li data-xh-part="indicator"></li>
      </ul>
    </nav>
  </xh-navigation-menu>
</div>
```

### 侧向弹出

子级贴着开关侧向弹出，悬停即开，适合面板里还要往下分好几层的顶栏

```vue
<script setup lang="ts">
import { XhNavigationMenuRoot } from "@xihan-ui/vue";

const entries = [
  {
    value: "products",
    label: "产品",
    children: [
      { value: "overview", label: "产品概览", href: "#/products" },
      {
        value: "adapters",
        label: "框架适配器",
        children: [
          { value: "vue", label: "Vue", href: "#/products/vue" },
          { value: "react", label: "React", href: "#/products/react" },
          { value: "wc", label: "Web Components", href: "#/products/wc" },
          {
            value: "kits",
            label: "配套集成",
            children: [
              { value: "router", label: "路由集成", href: "#/products/router" },
              { value: "form", label: "表单集成", href: "#/products/form" },
            ],
          },
        ],
      },
      {
        value: "tools",
        label: "开发工具",
        children: [
          { value: "cli", label: "命令行", href: "#/products/cli" },
          { value: "figma", label: "设计插件", href: "#/products/figma" },
        ],
      },
    ],
  },
  {
    value: "docs",
    label: "文档",
    children: [
      { value: "guide", label: "上手指南", href: "#/docs/guide" },
      { value: "components", label: "组件文档", href: "#/docs/components" },
    ],
  },
];
</script>

<template>
  <div style="inline-size: min(640px, 100%); padding-block-end: 200px">
    <XhNavigationMenuRoot :collection="entries" branch-popout />
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhNavigationMenuRoot } from "@xihan-ui/react";

const entries = [
  {
    value: "products",
    label: "产品",
    children: [
      { value: "overview", label: "产品概览", href: "#/products" },
      {
        value: "adapters",
        label: "框架适配器",
        children: [
          { value: "vue", label: "Vue", href: "#/products/vue" },
          { value: "react", label: "React", href: "#/products/react" },
          { value: "wc", label: "Web Components", href: "#/products/wc" },
          {
            value: "kits",
            label: "配套集成",
            children: [
              { value: "router", label: "路由集成", href: "#/products/router" },
              { value: "form", label: "表单集成", href: "#/products/form" },
            ],
          },
        ],
      },
      {
        value: "tools",
        label: "开发工具",
        children: [
          { value: "cli", label: "命令行", href: "#/products/cli" },
          { value: "figma", label: "设计插件", href: "#/products/figma" },
        ],
      },
    ],
  },
  {
    value: "docs",
    label: "文档",
    children: [
      { value: "guide", label: "上手指南", href: "#/docs/guide" },
      { value: "components", label: "组件文档", href: "#/docs/components" },
    ],
  },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ inlineSize: "min(640px, 100%)", paddingBlockEnd: "200px" }}>
      <XhNavigationMenuRoot collection={entries} branchPopout />
    </div>
  );
}
```

```html
<div style="inline-size: min(640px, 100%); padding-block-end: 200px">
  <xh-navigation-menu branch-popout style="display: contents">
    <nav data-xh-part="root">
      <ul data-xh-part="list">
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="products">产品</button>
          <div data-xh-part="content" value="products">
            <a data-xh-part="link" href="#/products">产品概览</a>
            <button data-xh-part="branch-trigger" value="adapters">框架适配器<span data-xh-part="branch-indicator" value="adapters"></span></button>
            <div data-xh-part="branch-content" value="adapters">
              <a data-xh-part="link" href="#/products/vue">Vue</a>
              <a data-xh-part="link" href="#/products/react">React</a>
              <a data-xh-part="link" href="#/products/wc">Web Components</a>
              <button data-xh-part="branch-trigger" value="kits">配套集成<span data-xh-part="branch-indicator" value="kits"></span></button>
              <div data-xh-part="branch-content" value="kits">
                <a data-xh-part="link" href="#/products/router">路由集成</a>
                <a data-xh-part="link" href="#/products/form">表单集成</a>
              </div>
            </div>
            <button data-xh-part="branch-trigger" value="tools">开发工具<span data-xh-part="branch-indicator" value="tools"></span></button>
            <div data-xh-part="branch-content" value="tools">
              <a data-xh-part="link" href="#/products/cli">命令行</a>
              <a data-xh-part="link" href="#/products/figma">设计插件</a>
            </div>
          </div>
        </li>
        <li data-xh-part="item">
          <button data-xh-part="trigger" value="docs">文档</button>
          <div data-xh-part="content" value="docs">
            <a data-xh-part="link" href="#/docs/guide">上手指南</a>
            <a data-xh-part="link" href="#/docs/components">组件文档</a>
          </div>
        </li>
        <li data-xh-part="indicator"></li>
      </ul>
    </nav>
  </xh-navigation-menu>
</div>
```

## 设计指引

### 何时使用

- 门户、营销站或文档站具有多组导航链接。

### 何时不用

- 操作命令使用[菜单](./menu)。
- 后台层级导航使用[侧栏导航](./side-nav)。

### 相近组件

- [菜单](./menu)：`role="menu"` 的命令列表，焦点靠方向键在条目间走，选中即执行并收起，而导航菜单的面板里是普通链接，Tab 依次经过；收纳的是操作而不是去处时选它。
- [菜单栏](./menubar)：同样横排一列入口，但每个入口展开的是 `role="menu"` 的命令菜单，点按或按方向键才展开，展开着时左右键直接切到相邻那张；桌面应用式的命令栏时选它。
- [侧栏导航](./side-nav)：竖排在侧栏里，入口树可以层层展开，带检索框，还能折叠成图标栏，选中项随路由走，而导航菜单是顶部横排的一级入口，面板里的子级逐层原地展开或侧向弹出；后台的层级导航、要检索或要折叠成图标栏时选它。

### 特性

- 面板里的条目可以带一枝子级，子级里的条目还可以再带，层数不限：`branch-trigger` 展开紧跟其后的 `branch-content`，每一层同时只展开一枝。
- 子级有两种展开方式。缺省原地展开（竖向）：子级是面板里缩进一档的一段，行尾的 `branch-indicator` 转向下方，不另起浮层、不动高度、不播展开动画。开了 `branchPopout` 即侧向弹出（横向）：子级是贴着开关行尾一侧的一块浮面，悬停即弹出、停到别的行即换过去（指针正斜着赶往子级时路过的行不算），行尾空间不够时翻到另一侧，进退场淡入淡出，弹出着的那一行箭头掉头朝行首；顶栏这类面板里还要往下分好几层的导航用它，面板不会越铺越长。
- 每次展开面板都重新落定子级：原地展开时当前页链接所在的那几层展开、其余收起，打开面板就看得到自己在哪；侧向弹出时全部收着。
- `value` 全树唯一，不合法的嵌套当场报错。
- `viewport` 可让所有面板在同一位置切换。
- 指针离开整套导航后等 `closeDelay`（缺省 300ms）才收起，从入口划向面板时穿过两者之间的空隙不会收起，期间回到入口或面板里即撤销。
- 当前链接自带一条静态指示线（横排的直达链接贴底边，竖排与面板里的链接贴起始缘）；`indicator` 部件指的是开着的面板，两者各说各的。

### 组合

- 窄屏时切换为抽屉或侧栏导航，不压缩顶部入口。

### 接路由

- Vue / React 的 `link`（直达链接与面板里的链接）缺省渲染 `<a>`，`href` 由作者写或取自 `collection`。接客户端路由时给 `XhNavigationMenuLink` 加 `asChild`，把路由链接放进去当唯一的子节点：部件属性与按压接线合到它渲出的元素上，跳转交给路由，点击后照常收起面板；子节点不是恰好一个元素时直接报错。
- 当前页由作者按路由判定后写 `current`。
- Web Components 不需要 `asChild`：路由库的链接元素或自行拦截点击的 `<a>` 直接标 `data-xh-part="link"`（与 Vue / React 的差异见[asChild 与事件取消](../adapters/#aschild-与事件取消)）。

```vue
<XhNavigationMenuLink :current="route.path === '/docs'" as-child>
  <RouterLink to="/docs">文档</RouterLink>
</XhNavigationMenuLink>
```

```tsx
<XhNavigationMenuLink current={pathname === "/docs"} asChild>
  <Link to="/docs">文档</Link>
</XhNavigationMenuLink>;
```

### 最佳实践

- 使用短标题和简洁说明组织链接。
- 保留默认展开延时，避免指针经过时连续闪动。

### 反模式

- 不要在导航面板中放置表单。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-navigation-menu>` |
| Vue / React 组件 | `XhNavigationMenuBranchContent` `XhNavigationMenuBranchIndicator` `XhNavigationMenuBranchTrigger` `XhNavigationMenuContent` `XhNavigationMenuIndicator` `XhNavigationMenuItem` `XhNavigationMenuLink` `XhNavigationMenuList` `XhNavigationMenuRoot` `XhNavigationMenuTrigger` `XhNavigationMenuTriggerIndicator` `XhNavigationMenuViewport` |
| Vue 组合式函数 | `useNavigationMenu` |
| 状态机 | `navigationMenuMachine` |
| 皮肤 | `@xihan-ui/styles/navigation-menu.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `collection` | `NavigationMenuNode[]` |  | 入口数据，入口文本与禁用的事实源。提供后 trigger / branch-trigger 部件只需声明 value； 没写结构时按它铺开整套导航：入口的 children 铺成面板，面板条目的 children 铺成一枝子级。 未提供时回到文本与禁用都写在部件上的方式。 |
| `value` | `string \| null` |  | 当前展开项，提供即受控；null 表示全部收起。 |
| `defaultValue` | `string \| null` |  |  |
| `orientation` | `Orientation` |  | 方向键轴向，默认 horizontal。 |
| `branchPopout` | `boolean` |  | 子级的展开方式。缺省 false：原地展开在开关之后，靠缩进表出层级（竖向）；true：贴着开关侧向弹出一块浮面， 悬停即开（横向），适合顶栏这类面板里还要往下分好几层的导航。两种都可以多级嵌套，每一层同时只展开一枝。 |
| `openDelay` | `number` |  | 悬停 / 聚焦到 trigger 后等待多久才展开，默认 200ms。 |
| `closeDelay` | `number` |  | 指针离开整套导航后等待多久才收起，默认 300ms；期间指针回到入口、面板或外壳里即撤销。 入口与面板之间隔着一段空隙，指针从入口划向面板时会先离开导航 |
| `skipDelay` | `number` |  | 收起之后的静默窗口，默认 300ms；窗口内再次触及任意 trigger 直接展开。 |
| `dir` | `Direction` |  | 文字方向，默认 ltr。 |
| `loop` | `boolean` |  | 方向键到达末尾是否回绕，默认 true。 |
| `disabled` | `boolean` |  | 整套导航禁用：所有入口都为 aria-disabled，面板不再展开。 |
| `translations` | `Partial<NavigationMenuTranslations>` |  |  |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。 |
| `onValueChange` | `(details: NavigationMenuValueChangeDetails) => void` |  | value 变化回调。 |

### NavigationMenuNode

`collection` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | 是 |  |
| `label` | `string` |  | 入口文本；默认回退为 value。 |
| `disabled` | `boolean` |  | 入口禁用：方向键跳过它，但它仍可聚焦、仍是导航起点。面板与子级里带子级的条目禁用即展不开。 |
| `href` | `string` |  | 直达目标。提供后该项即为一条链接：顶层没有面板，面板与子级里没有下一层。与 children 互斥。 |
| `current` | `boolean` |  | 指向当前页面的链接：输出 aria-current="page"。 |
| `children` | `NavigationMenuNode[]` |  | 下一层条目。顶层入口给了它，缺省结构就按它铺开面板（面板插槽 / renderPanel 仍优先）； 面板与子级里的条目给了它即为一枝可展开的子级，里面的条目同样要么是链接、要么再带一枝。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `value-change` | `NavigationMenuValueChangeDetails` | 展开项变化；detail 为 `{ value: string \| null }` |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhNavigationMenuRoot` | `default` | — |  |
| `XhNavigationMenuRoot` | `panel` | `NavigationMenuNodeMeta` | 带面板的条目展开后的面板内容。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhNavigationMenuBranchContent` | `value` | `string` | 是 |  |
| `XhNavigationMenuBranchIndicator` | `value` | `string` | 是 |  |
| `XhNavigationMenuBranchTrigger` | `value` | `string` | 是 |  |
| `XhNavigationMenuBranchTrigger` | `disabled` | `boolean` |  | 默认交给 connect 查询 collection，写死 false 会覆盖数据中的禁用。 |
| `XhNavigationMenuContent` | `value` | `string` | 是 |  |
| `XhNavigationMenuLink` | `current` | `boolean` |  |  |
| `XhNavigationMenuRoot` | `renderPanel` | `(node: NavigationMenuNodeMeta) => ReactNode` |  | 每张面板的内容；只提供 collection 时由它承载。 |
| `XhNavigationMenuRoot` | `children` | `ReactNode` |  |  |
| `XhNavigationMenuTrigger` | `value` | `string` | 是 |  |
| `XhNavigationMenuTrigger` | `disabled` | `boolean` |  | 默认交给 connect 查询 collection，写死 false 会覆盖数据中的禁用。 |
| `XhNavigationMenuTriggerIndicator` | `value` | `string` | 是 |  |
| `XhNavigationMenuTriggerIndicator` | `disabled` | `boolean` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'open' \| 'closed' |
| `trigger` | 'open' \| 'closed' |
| `trigger-indicator` | 'open' \| 'closed' |
| `content` | 'open' \| 'closed' |
| `branch-trigger` | 'open' \| 'closed' |
| `branch-indicator` | 'open' \| 'closed' |
| `branch-content` | 'open' \| 'closed' |
| `indicator` | 'open' \| 'closed' |
| `viewport` | 'open' \| 'closed' |

以下名称仅用于内部状态机。

**状态**：`idle` · `opening` · `closing` · `skipping`

**事件**：`TRIGGER.POINTER` · `TRIGGER.FOCUS` · `TRIGGER.TOGGLE` · `POINTER.LEAVE` · `POINTER.ENTER` · `DISMISS` · `VALUE.SET` · `PRESENCE.SET` · `after.openDelay` · `after.closeDelay` · `after.skipDelay` · `PRESS.START` · `PRESS.END` · `BRANCH.TOGGLE` · `BRANCH.DISMISS` · `BRANCH.HOVER` · `BRANCH.EXIT` · `BRANCH.FOCUS`

**判据**：`hasValue` · `isCurrent` · `shouldKeepOpen` · `canPress`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `value` | `string \| null` | 当前展开的项；全部收起时为 null。 |
| `collection` | `readonly NavigationMenuNodeMeta[]` | 由 collection 推导的入口元信息，按数据顺序排列；未提供 collection 时为空数组。 |
| `open` | `boolean` | 是否有面板展开。 |
| `isOpen` | `(value: string) => boolean` |  |
| `branchValue` | `string \| null` | 最里层展开着的那一枝子级；都收着时为 null。 |
| `branchPath` | `readonly string[]` | 展开着的子级，由外到内一层一枝；都收着时为空。 |
| `isBranchOpen` | `(value: string) => boolean` | 这一枝是否展开着（在展开路径上）。 |
| `setValue` | `(next: string \| null) => void` |  |
| `getRootProps` | `() => T['element']` |  |
| `getListProps` | `() => T['element']` |  |
| `getItemProps` | `() => T['element']` |  |
| `getTriggerProps` | `(props: NavigationMenuTriggerProps) => T['button']` |  |
| `getTriggerIndicatorProps` | `(props: NavigationMenuTriggerProps) => T['element']` |  |
| `getContentProps` | `(props: NavigationMenuContentProps) => T['element']` |  |
| `getBranchTriggerProps` | `(props: NavigationMenuTriggerProps) => T['button']` | 面板里一枝子级的开关：身份与禁用的声明同入口。 |
| `getBranchIndicatorProps` | `(props: NavigationMenuContentProps) => T['element']` | 子级开关里的展开方向标记，按 value 与所在的开关配对。 |
| `getBranchContentProps` | `(props: NavigationMenuContentProps) => T['element']` | 一枝子级的容器，按 value 与它的开关配对。原地展开时收着即 hidden；侧向弹出时收着淡出、撤出交互与可访问树。 |
| `getLinkProps` | `(props: NavigationMenuLinkProps) => T['element']` |  |
| `getIndicatorProps` | `() => T['element']` |  |
| `getViewportProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 展开收起（Disclosure）模式下的[「导航菜单式展开收起」示例](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Enter` / `Space` | held on trigger / branch-trigger / link, 导航未禁用且条目未禁用 | 按住期间入口、子级开关或面板链接投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下，子级开关与链接随面板收起一并撤下。开合与激活语义照旧由这一次按键承担 |
| `ArrowRight` / `ArrowDown` | focus in trigger, 按键与 orientation 同轴 | 焦点移到下一个 trigger（禁用项跳过、尽头按 loop 回绕）；随后的自动展开走 openDelay |
| `ArrowLeft` / `ArrowUp` | focus in trigger, 按键与 orientation 同轴 | 焦点移到上一个 trigger |
| `Home` | focus in trigger | 焦点移到首个可停留 trigger |
| `End` | focus in trigger | 焦点移到末个可停留 trigger |
| `Enter` / `Space` | focus in trigger, not disabled | 立即展开对应面板（不走 openDelay）；面板是自动弹出来的那一次不收起，再按一次才收起 |
| `Enter` / `Space` | focus in branch-trigger, not disabled | 展开或收起这一枝子级，焦点留在开关上；每一层只展开一枝，展开这一枝时同层另一枝连同里面的收起。子级紧跟在开关之后，展开后 Tab 走进去；收着的原地展开时带 hidden、侧向弹出时带 inert，都被整段跳过 |
| `Escape` | focus in 展开的 branch-content | 只收起焦点所在的那一枝子级（连同它里面的）并把焦点归还它的 branch-trigger，外面几层与面板仍开着；一层层按回去，最后一次才收起面板 |
| `Escape` | open, 焦点不在展开的 branch-content 里 | 收起面板并把焦点归还对应 trigger；静默窗口内这一次归还不会把面板重新弹出来 |
| `Tab` / `Shift+Tab` | open, focus in trigger | 走进展开的面板：面板就在 trigger 之后，收起的面板带 hidden 因而被整个跳过。面板装在共享外壳 viewport 里时按同一顺序走：Tab 从入口进面板、走完面板到下一项，Shift+Tab 反过来 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-label` | resolveTranslations(NAVIGATION_MENU_EN_US, prop('tran… |
| `trigger` | `aria-controls` | `content` 部件的 id |
| `trigger` | `aria-disabled` | 'true' \| 'false' |
| `trigger` | `aria-expanded` | 'true' \| 'false' |
| `trigger-indicator` | `aria-hidden` | 'true' |
| `content` | `aria-hidden` | 'true'（条件成立时才出现） |
| `content` | `aria-labelledby` | `trigger` 部件的 id |
| `content` | `role` | 'group' |
| `branch-trigger` | `aria-controls` | `branch-content` 部件的 id |
| `branch-trigger` | `aria-disabled` | 'true' \| 'false' |
| `branch-trigger` | `aria-expanded` | 'true' \| 'false' |
| `branch-indicator` | `aria-hidden` | 'true' |
| `branch-content` | `aria-hidden` | 'true'（条件成立时才出现） |
| `branch-content` | `aria-labelledby` | `branch-trigger` 部件的 id |
| `branch-content` | `role` | 'group' |
| `link` | `aria-current` | 'page'（条件成立时才出现） |
| `indicator` | `aria-hidden` | 'true' |
| `viewport` | `aria-hidden` | 'true'（条件成立时才出现） |

- 子级开关是原生按钮，`aria-expanded` / `aria-controls` 指向子级。侧向弹出的子级在文档序里仍紧跟开关，Tab 照样顺着走进去，收着时带 `inert` 被跳过。
- 面板装在 `viewport` 里时文档序上外壳排在整条列表之后，Tab 仍按「面板紧跟入口」走：从展开的入口进面板，走完面板到下一项，Shift+Tab 反过来。
- Escape 一层层往回收：先收焦点所在的那一枝、焦点还给它的开关，最后才收起面板。

## 样式参考

### 皮肤

`@xihan-ui/styles/navigation-menu.css` 按 `[data-scope="navigation-menu"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-navigation-menu` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 与 `xihan.motion` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-orientation` | 'horizontal' \| 'vertical' |
| `root` | `data-size` | props.size |
| `root` | `data-state` | 'open' \| 'closed' |
| `root` | `data-tone` | props.tone |
| `list` | `data-orientation` | 'horizontal' \| 'vertical' |
| `trigger` | `data-disabled` | ''（条件成立时才出现） |
| `trigger` | `data-in-path` | ''（条件成立时才出现） |
| `trigger` | `data-orientation` | 'horizontal' \| 'vertical' |
| `trigger` | `data-pressed` | ''（条件成立时才出现） |
| `trigger` | `data-state` | 'open' \| 'closed' |
| `trigger` | `data-xh-collection-context` | 'nav' |
| `trigger` | `data-xh-collection-item` | '' |
| `trigger` | `data-xh-collection-size` | props.size |
| `trigger-indicator` | `data-disabled` | ''（条件成立时才出现） |
| `trigger-indicator` | `data-orientation` | 'horizontal' \| 'vertical' |
| `trigger-indicator` | `data-state` | 'open' \| 'closed' |
| `trigger-indicator` | `data-xh-glyph` | '' |
| `content` | `data-instant` | ''（条件成立时才出现） |
| `content` | `data-orientation` | 'horizontal' \| 'vertical' |
| `content` | `data-state` | 'open' \| 'closed' |
| `content` | `data-switching` | ''（条件成立时才出现） |
| `branch-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `branch-trigger` | `data-in-path` | ''（条件成立时才出现） |
| `branch-trigger` | `data-popout` | ''（条件成立时才出现） |
| `branch-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `branch-trigger` | `data-state` | 'open' \| 'closed' |
| `branch-trigger` | `data-xh-collection-context` | 'nav' |
| `branch-trigger` | `data-xh-collection-item` | '' |
| `branch-trigger` | `data-xh-collection-size` | props.size |
| `branch-indicator` | `data-popout` | ''（条件成立时才出现） |
| `branch-indicator` | `data-state` | 'open' \| 'closed' |
| `branch-indicator` | `data-xh-glyph` | '' |
| `branch-content` | `data-placement` | 'top-start' \| 'top-end' \| 'bottom-start' \| 'bottom-end' \| 'top' \| 'right' \| 'bottom' \| 'left' \| 'top-center' \| 'right-start' \| 'right-end' \| 'right-center' \| 'bottom-center' \| 'left-start' \| 'left-end' \| 'left-center'（条件成立时才出现） |
| `branch-content` | `data-popout` | '' |
| `branch-content` | `data-positioned` | ''（条件成立时才出现） |
| `branch-content` | `data-state` | 'open' \| 'closed' |
| `link` | `data-current` | ''（条件成立时才出现） |
| `link` | `data-pressed` | ''（条件成立时才出现） |
| `link` | `data-xh-collection-context` | 'nav' |
| `link` | `data-xh-collection-item` | '' |
| `link` | `data-xh-collection-size` | props.size |
| `indicator` | `data-instant` | ''（条件成立时才出现） |
| `indicator` | `data-orientation` | 'horizontal' \| 'vertical' |
| `indicator` | `data-state` | 'open' \| 'closed' |
| `indicator` | `data-value` | context.get('value') |
| `viewport` | `data-instant` | ''（条件成立时才出现） |
| `viewport` | `data-orientation` | 'horizontal' \| 'vertical' |
| `viewport` | `data-state` | 'open' \| 'closed' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-navigation-menu-branch-content-indent` | `branch-content` | `padding-inline-start` | `default` | `--xh-space-4` | navigation-menu 的 branch-content 部件 padding-inline-start 覆盖槽。 |
| `--xh-navigation-menu-branch-indicator-size` | `branch-indicator` | `--xh-icon-size`<br>`block-size`<br>`inline-size` | `default` | `--xh-control-indicator-size` | navigation-menu 的 branch-indicator 部件 --xh-icon-size、block-size、inline-size 覆盖槽。 |
| `--xh-navigation-menu-branch-trigger-gap` | `branch-trigger` | `gap` | `default` | `--xh-_navigation-menu-trigger-gap` | navigation-menu 的 branch-trigger 部件 gap 覆盖槽。 |
| `--xh-navigation-menu-content-bg` | `branch-content`<br>`content`<br>`viewport` | `background` | `default`<br>`popout` | `--xh-bg-surface` | navigation-menu 的 branch-content、content、viewport 部件 background 覆盖槽。 |
| `--xh-navigation-menu-content-border` | `branch-content`<br>`content`<br>`viewport` | `border` | `default`<br>`popout` | `--xh-border-default` | navigation-menu 的 branch-content、content、viewport 部件 border 覆盖槽。 |
| `--xh-navigation-menu-content-gap` | `branch-content`<br>`content` | `gap` | `default` | `--xh-space-1` | navigation-menu 的 branch-content、content 部件 gap 覆盖槽。 |
| `--xh-navigation-menu-content-max-w` | `branch-content`<br>`content`<br>`viewport` | `max-inline-size` | `default`<br>`popout` | `--xh-overlay-max-w-xl` | navigation-menu 的 branch-content、content、viewport 部件 max-inline-size 覆盖槽。 |
| `--xh-navigation-menu-content-min-w` | `branch-content`<br>`content` | `min-inline-size` | `default`<br>`popout` | `--xh-overlay-menu-min-w` | navigation-menu 的 branch-content、content 部件 min-inline-size 覆盖槽。 |
| `--xh-navigation-menu-content-offset` | `content`<br>`viewport` | `inset-block-start`<br>`inset-inline-start` | `default`<br>`orientation=vertical` | `--xh-space-1` | navigation-menu 的 content、viewport 部件 inset-block-start、inset-inline-start 覆盖槽。 |
| `--xh-navigation-menu-content-p` | `branch-content`<br>`content` | `padding` | `default`<br>`popout` | `--xh-surface-pad-xs` | navigation-menu 的 branch-content、content 部件 padding 覆盖槽。 |
| `--xh-navigation-menu-content-radius` | `branch-content`<br>`content`<br>`viewport` | `border-radius` | `default`<br>`popout` | `--xh-shape-overlay` | navigation-menu 的 branch-content、content、viewport 部件 border-radius 覆盖槽。 |
| `--xh-navigation-menu-content-shadow` | `branch-content`<br>`content`<br>`viewport` | `box-shadow` | `default`<br>`popout` | `--xh-elevation-floating` | navigation-menu 的 branch-content、content、viewport 部件 box-shadow 覆盖槽。 |
| `--xh-navigation-menu-fg` | `root` | `color` | `default` | `--xh-fg-default` | navigation-menu 的 root 部件 color 覆盖槽。 |
| `--xh-navigation-menu-font-size` | `root`<br>`trigger` | `font-size` | `default` | `--xh-_navigation-menu-font-size` | navigation-menu 的 root、trigger 部件 font-size 覆盖槽。 |
| `--xh-navigation-menu-gap` | `list` | `gap` | `default` | `--xh-space-1` | navigation-menu 的 list 部件 gap 覆盖槽。 |
| `--xh-navigation-menu-icon-size` | `root` | `--xh-icon-size` | `default`<br>`size=lg`<br>`size=sm` | `--xh-glyph-size-lg`<br>`--xh-glyph-size-md`<br>`--xh-glyph-size-sm` | navigation-menu 的 root 部件 --xh-icon-size 覆盖槽。 |
| `--xh-navigation-menu-indicator-bg` | `indicator`<br>`link` | `background` | `current`<br>`default` | `--xh-_navigation-menu-accent` | navigation-menu 的 indicator、link 部件 background 覆盖槽。 |
| `--xh-navigation-menu-indicator-radius` | `indicator`<br>`link` | `border-radius` | `current`<br>`default` | `--xh-shape-pill` | navigation-menu 的 indicator、link 部件 border-radius 覆盖槽。 |
| `--xh-navigation-menu-indicator-thickness` | `indicator`<br>`item`<br>`link`<br>`list` | `block-size`<br>`inline-size`<br>`inset-block-end` | `current`<br>`default`<br>`orientation=horizontal`<br>`orientation=vertical` | `--xh-stroke-thick` | navigation-menu 的 indicator、item、link、list 部件 block-size、inline-size、inset-block-end 覆盖槽。 |
| `--xh-navigation-menu-layer` | `content`<br>`viewport` | `z-index` | `default` | `--xh-_layer` | navigation-menu 的 content、viewport 部件 z-index 覆盖槽。 |
| `--xh-navigation-menu-link-bg-hover` | `branch-trigger`<br>`link` | `background-color` | `disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`in-path`<br>`is(:focus-visible, [data-highlighted])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`xh-collection-context=nav` | `--xh-_navigation-menu-highlight-bg` | navigation-menu 的 branch-trigger、link 部件 background-color 覆盖槽。 |
| `--xh-navigation-menu-link-bg-pressed` | `branch-trigger`<br>`link` | `background-color` | `disabled`<br>`error`<br>`is(:active, [data-pressed])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`xh-collection-context=nav` | `--xh-bg-subtle-hover` | navigation-menu 的 branch-trigger、link 部件 background-color 覆盖槽。 |
| `--xh-navigation-menu-link-fg` | `branch-trigger`<br>`link` | `color` | `default`<br>`disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`in-path`<br>`is(:active, [data-pressed])`<br>`is(:focus-visible, [data-highlighted])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`xh-collection-context=nav` | `--xh-fg-default` | navigation-menu 的 branch-trigger、link 部件 color 覆盖槽。 |
| `--xh-navigation-menu-link-fg-current` | `link` | `color` | `current`<br>`disabled`<br>`error`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`xh-collection-context=nav` | `--xh-fg-brand` | navigation-menu 的 link 部件 color 覆盖槽。 |
| `--xh-navigation-menu-link-font-size` | `branch-trigger`<br>`link` | `font-size` | `default` | `--xh-_navigation-menu-link-font-size` | navigation-menu 的 branch-trigger、link 部件 font-size 覆盖槽。 |
| `--xh-navigation-menu-link-font-weight-current` | `link` | `font-weight` | `current`<br>`disabled`<br>`error`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`xh-collection-context=nav` | `--xh-font-weight-medium` | navigation-menu 的 link 部件 font-weight 覆盖槽。 |
| `--xh-navigation-menu-link-px` | `branch-trigger`<br>`link` | `padding-inline` | `default` | `--xh-_navigation-menu-link-px` | navigation-menu 的 branch-trigger、link 部件 padding-inline 覆盖槽。 |
| `--xh-navigation-menu-link-py` | `branch-trigger`<br>`link` | `padding-block` | `default` | `--xh-_navigation-menu-link-py` | navigation-menu 的 branch-trigger、link 部件 padding-block 覆盖槽。 |
| `--xh-navigation-menu-link-radius` | `branch-trigger`<br>`link` | `border-radius` | `default` | `--xh-shape-control` | navigation-menu 的 branch-trigger、link 部件 border-radius 覆盖槽。 |
| `--xh-navigation-menu-trigger-bg-hover` | `trigger` | `background-color` | `disabled`<br>`error`<br>`hover`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`xh-collection-context=nav` | `--xh-_navigation-menu-highlight-bg` | navigation-menu 的 trigger 部件 background-color 覆盖槽。 |
| `--xh-navigation-menu-trigger-bg-open` | `trigger` | `background-color` | `in-path`<br>`xh-collection-context=nav` | `--xh-_navigation-menu-highlight-bg` | navigation-menu 的 trigger 部件 background-color 覆盖槽。 |
| `--xh-navigation-menu-trigger-bg-pressed` | `trigger` | `background-color` | `disabled`<br>`error`<br>`is(:active, [data-pressed])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`xh-collection-context=nav` | `--xh-bg-subtle-hover` | navigation-menu 的 trigger 部件 background-color 覆盖槽。 |
| `--xh-navigation-menu-trigger-fg` | `trigger` | `color` | `default`<br>`xh-collection-context=nav` | `--xh-fg-muted` | navigation-menu 的 trigger 部件 color 覆盖槽。 |
| `--xh-navigation-menu-trigger-font-weight` | `trigger` | `font-weight` | `default`<br>`xh-collection-context=nav` | `--xh-font-weight-regular` | navigation-menu 的 trigger 部件 font-weight 覆盖槽。 |
| `--xh-navigation-menu-trigger-gap` | `trigger` | `gap` | `default` | `--xh-_navigation-menu-trigger-gap` | navigation-menu 的 trigger 部件 gap 覆盖槽。 |
| `--xh-navigation-menu-trigger-h` | `trigger` | `block-size` | `default` | `--xh-_navigation-menu-trigger-h` | navigation-menu 的 trigger 部件 block-size 覆盖槽。 |
| `--xh-navigation-menu-trigger-px` | `trigger` | `padding-inline` | `default` | `--xh-_navigation-menu-trigger-px` | navigation-menu 的 trigger 部件 padding-inline 覆盖槽。 |
| `--xh-navigation-menu-trigger-radius` | `trigger` | `border-radius` | `default` | `--xh-shape-control` | navigation-menu 的 trigger 部件 border-radius 覆盖槽。 |
| `--xh-navigation-menu-viewport-p` | `viewport` | `padding` | `default` | `--xh-space-2` | navigation-menu 的 viewport 部件 padding 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 切换 · 指示与换位 · 出现（见[动效规范](../design/motion#角色)）。

关键帧 `xh-navigation-menu-branch-in` 随皮肤自带，不引用别处文件里的名字；共享关键帧 `xh-fade-in` · `xh-fade-out` · `xh-overlay-pop-in` · `xh-pop-out` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`block-size` · `inline-size` · `opacity` · `rotate` · `translate` · `visibility` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

皮肤之外还有一段：退场由适配器的退场闸门把关，动画播完才真收起。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；只认物理方向的量乘 `--xh-direction-sign` 换向，按就近的 `dir` 走；另有按 `dir` 分支的规则。
