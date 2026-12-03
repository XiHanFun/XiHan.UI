来源：https://ui.docs.xihanfun.com/concepts/progressive-framework

# 渐进式框架

「渐进式」说的是：一个框架或库可以只用一小部分，需要更多时再往上加，加的时候不必推翻已经写好的部分。这个词因 Vue 的自我介绍而广为人知；放到组件库里，它意味着令牌、皮肤、行为与现成组件可以分开采用。本页先讲这个词的原意，再看本库能分几级采用、每一级写什么。

## 是什么

### Vue 说的渐进式

Vue 在官方介绍里称自己是「渐进式框架」，意思是同一个框架覆盖从简单到复杂的多种用法，按需取用：

- 不经构建，直接在已有的静态 HTML 页面上加一点交互；
- 作为 Web Components 嵌进任意页面；
- 写完整的单页应用；
- 服务端渲染或静态站点生成；
- 桌面、移动端等其他目标。

核心库只管视图层；路由、状态管理、构建工具都是官方提供但可选的配套。一个项目可以从「在页面里放一个 Vue 组件」开始，后面逐步加上路由与构建，前面写的组件照样能用。

### 引申到组件库

组件库里的「渐进」指的是分层：每一层只依赖它下面的层，使用者可以停在任意一层，往上加一层时不用改动下面的写法。

| | 一体式组件库 | 分层的组件库 |
| --- | --- | --- |
| 采用方式 | 引入就是整套：结构、行为、外观绑在一起 | 可以只要配色变量，或只要行为，或要整套 |
| 想换外观 | 覆盖内置样式，越改越难维护 | 换掉皮肤层，行为不动 |
| 想换结构 | 通常做不到，只能等组件提供插槽或选项 | 下沉到行为层，结构自己写 |
| 学习成本 | 低：只学组件的 props | 高一些：要知道每一层管什么 |

## 解决什么问题

- **已有设计系统**：团队已有自己的视觉规范，只想借用键盘、焦点、ARIA 这些难做对的行为，不想要库的外观。
- **只想统一视觉**：老项目的组件不打算换，但希望配色、间距、圆角与新页面一致。
- **逐步替换**：老页面一块一块换成新组件，新旧共存期间不冲突。
- **碰到定制天花板**：现成组件的结构满足不了某个需求时，下沉一级自己写结构，而不是换一个库。

## 优缺点

| 好处 | 代价 |
| --- | --- |
| 用多少引多少，没用到的层不进产物 | 概念多：要知道令牌、皮肤、无头层、组件各管什么 |
| 外观与行为可以分别替换 | 停得越靠上，自己负责的越多：结构、标签选择、样式都要自己写对 |
| 现成组件满足不了时有退路，不必推翻重来 | 同一件事有几种写法，团队内要约定停在哪一级 |

## 适用场景

- 新项目、没有现成设计规范：直接用现成组件加默认皮肤，这是最省事的一级。
- 有自己设计规范的团队：用现成组件或无头层，皮肤换成自己的，或只用令牌自己写样式。
- 个别组件要特殊结构：其余照用现成组件，只这一处下沉到无头层。

## 本库怎么落地

本库从下到上分成令牌、皮肤、无头层、适配器四层（见[架构总览](/overview)），落到使用者手里是五级，可以停在任意一级，也可以不同页面停在不同级：

> 图：五级采用方式：越往上自己写得越多、自由度越高，越往下库包办得越多

下面每一级都用同一个开关举例，便于对比。

### 只用令牌

只引令牌，结构与样式全部自己写，但颜色、间距、圆角等取库的语义令牌：

```ts
import "@xihan-ui/tokens/tokens.css";
```

```css
.settings-card {
  padding: var(--xh-space-4);
  border: var(--xh-stroke-thin) solid var(--xh-border-subtle);
  border-radius: var(--xh-shape-surface);
  background: var(--xh-bg-surface);
  color: var(--xh-fg-default);
}
```

令牌文件里已经写好了亮色、暗色与「跟随系统」三套取值。在根元素上写 `data-theme="system"`，页面就随系统明暗切换，不需要任何 JS：

```html
<html data-theme="system">
```

要让用户自己切换并记住选择，再从 `@xihan-ui/tokens/runtime` 取视觉环境控制器，它把明暗、品牌、密度等偏好写到根元素的 `data-*` 属性上：

```ts
import { createVisualEnvironmentController } from "@xihan-ui/tokens/runtime";

const visual = createVisualEnvironmentController({ root: document.documentElement });
visual.setPreference({ mode: "dark" });
```

**适合**：已有组件不打算换，只想与本库同一套配色；或者打算整套自己写皮肤。令牌的分层与命名见[设计令牌](/concepts/design-tokens)。

### 加上皮肤

`@xihan-ui/styles` 是全部组件的皮肤，自带令牌与层序声明，引一行即可：

```ts
import "@xihan-ui/styles";
```

皮肤按挂载类 `xh-scope-*`（源码里写作 `data-scope`）与 `data-part`、`data-state` 等属性选中节点上色（见 [HTML、CSS 与 JavaScript](./web-basics#本库怎么落地)）。这些属性通常由下一级的无头层产出；只引皮肤时，能直接用在自己节点上的有几样：

```css
.status-card {
  padding: var(--xh-space-4);
  border: var(--xh-stroke-thin) solid var(--xh-tone-border);
  background: var(--xh-tone-subtle);
  color: var(--xh-tone-fg);
}
```

```html
<!-- data-tone 打开语气族，换成 success、warning 等即换一族颜色 -->
<div class="status-card" data-tone="danger">同步失败</div>

<!-- data-xh-scroll 让自己的滚动容器用上与组件一致的细滚动条 -->
<div data-xh-scroll style="max-block-size: 240px; overflow: auto">…</div>
```

另有一份可选的 `@xihan-ui/styles/global.css`，给页面根一套缺省字体栈。

自己手写组件的标记也能被皮肤选中，但要把 `data-scope`、挂载类、`data-state` 与对应的 ARIA 属性一个不漏地写对，状态变化时还要自己改。凡是有交互的部件，这些交给下一级。

**适合**：配合无头层或现成组件使用；或者自己的节点想用上库的语气色与滚动条。

### 用无头层自己渲染

无头层（headless）给出组件的状态、键盘、焦点、ARIA 与事件，产出一份属性字典，由你决定渲染成什么标签、摆成什么结构。Vue 与 React 适配器把它包成以 `use` 开头的组合式函数：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { useSwitch } from "@xihan-ui/vue";

const { api } = useSwitch(
  { defaultChecked: true, ariaLabel: "Wi-Fi" },
  details => console.log(details.checked),
);
</script>

<template>
  <button v-bind="api.getRootProps()">
    <span v-bind="api.getThumbProps()" />
  </button>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { useSwitch } from "@xihan-ui/react";

export function WifiSwitch(): ReactNode {
  const { api } = useSwitch({
    defaultChecked: true,
    ariaLabel: "Wi-Fi",
    onCheckedChange: details => console.log(details.checked),
  });

  return (
    <button {...api.getRootProps()}>
      <span {...api.getThumbProps()} />
    </button>
  );
}
```

:::

`getRootProps()` 返回的字典里有 `role="switch"`、`aria-checked`、`data-scope`、`data-part`、`data-state`、挂载类与事件处理器。引了皮肤，这个按钮就是库的开关外观；不引皮肤，用 `[data-part='root'][data-state='checked']` 这样的选择器自己写样式。完全不用框架时，可以用 `@xihan-ui/core/vanilla` 的运行时自己创建服务，见 [connect 与属性产出 · 直接使用 api 渲染](/guide/connect#直接使用-api-渲染)。

**适合**：现成组件的结构满足不了，或团队有自己的标记规范；只想要行为、外观全部自己做。无头层的设计思路见[无头组件](/concepts/headless)。

### 用现成组件

现成组件在无头层之上铺好了标准结构：开关给了文字时自动包进 `label`，给了 `name` 时生成随表单提交的影子输入。多部件的组件同时提供组合写法（如 `XhAccordionRoot`、`XhAccordionItem`），可以按部件拼装：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { XhSwitch } from "@xihan-ui/vue";
import { ref } from "vue";

const wifi = ref(true);
</script>

<template>
  <XhSwitch v-model:checked="wifi">
    Wi-Fi
  </XhSwitch>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

export function WifiSetting(): ReactNode {
  const [wifi, setWifi] = useState(true);

  return (
    <XhSwitch checked={wifi} onCheckedChange={details => setWifi(details.checked)}>
      Wi-Fi
    </XhSwitch>
  );
}
```

```html [Web Components]
<xh-switch default-checked aria-label="Wi-Fi">
  <button data-xh-part="root">
    <span data-xh-part="thumb"></span>
  </button>
</xh-switch>

<script type="module">
  import { defineXhElements } from "@xihan-ui/web-components/define";

  defineXhElements();
</script>
```

:::

**适合**：绝大多数业务页面。三个适配器怎么选见[怎么选适配器](/concepts/choosing-adapter)，各自的接入细节见[三端共同约定](/adapters/)。

### 加上命令式服务与能力包

有些界面不在组件树里声明，而是在代码里「调一下就出来」：请求失败时弹一条提示、操作前弹确认框。命令式服务在应用启动处创建一次，之后在拦截器、路由守卫、store 里都能调用：

```ts
import { createNotificationService } from "@xihan-ui/vue";

const toast = createNotificationService({ preset: "toast" });

toast.success("已保存");
```

React 从 `@xihan-ui/react` 取，Web Components 从 `@xihan-ui/web-components/services` 取，方法同名同形，见[命令式服务](/runtime/services)。

能力包是不属于任何单个组件的可选能力，用到才装：

| 需要 | 包 | 说明 |
| --- | --- | --- |
| 流式渲染 Markdown | `@xihan-ui/markdown` | [流式 Markdown](/runtime/markdown) |
| 代码视图的语法着色 | `@xihan-ui/code-highlight` | [代码着色](/runtime/code-highlight)，适配器的可选 peer |
| 受限表达式求值 | `@xihan-ui/expression` | [受限表达式](/runtime/expression) |
| 导出 Excel 表格 | `@xihan-ui/xlsx` | [表格导出](/runtime/xlsx) |
| 界面音效 | `@xihan-ui/sound` | [声音层](/guide/sound)，适配器的可选 peer |
| 背景特效 | `@xihan-ui/backgrounds` | [背景层](/guide/backgrounds)，适配器的可选 peer |
| 入场、强调等动画 | `@xihan-ui/animations` | [动画层](/guide/animations) |
| AI 对话的流式内核 | `@xihan-ui/chat-stream` | [AI 对话内核](/guide/ai) |

**适合**：已经在用现成组件，需要全局提示、对话框，或上表里的某项能力。

## 怎么取舍

| 停在 | 你得到 | 你要自己负责 | 选它的信号 |
| --- | --- | --- | --- |
| 令牌 | 一套成体系的配色、间距、圆角，明暗切换 | 结构、行为、无障碍、样式全部 | 不打算用库的组件，只要视觉一致 |
| 皮肤 | 上面这些，加整套组件外观、语气族与滚动条 | 有交互的部件的属性与状态 | 几乎不单独停在这里，通常与下两级一起用 |
| 无头层 | 状态、键盘、焦点、ARIA、事件 | 标签选择与结构；不引皮肤时还有样式 | 结构有特殊要求，或外观完全自己做 |
| 现成组件 | 上面全部，加标准结构 | 业务数据与事件处理 | 默认选择 |
| 服务与能力包 | 命令式调用与可选能力 | 调用时机与文案 | 需要全局提示、对话框或某项能力时 |

选择建议：

- **先从现成组件开始**。只有在某个组件确实不够用时，才把那一处下沉到无头层，其余照旧。
- **外观与行为分开决定**：要不要库的外观，决定引不引皮肤；要不要库的结构，决定用组件还是无头层。两件事互不牵连，「无头层 + 默认皮肤」与「现成组件 + 自己的皮肤」都是正式支持的组合。
- **只用令牌是一条完整的路**，不是半成品：组件只写属性、外观完全由你的 CSS 决定，见[安装与接入 · 样式的三种接法](/installation#样式的三种接法)。
- 一个项目里可以混用：大部分页面用现成组件，个别复杂交互用无头层，老页面只接令牌。

## 常见误区

- **以为下沉到无头层就要放弃默认皮肤**：无头层产出的属性就是皮肤认的属性，引着皮肤照样是库的外观。
- **只引皮肤就手写交互组件的标记**：状态、ARIA 与挂载类都要自己维护，很容易漏，状态一变就对不上。有交互就用无头层或现成组件。
- **为了改一点外观就下沉到无头层**：只是颜色、尺寸、间距不同时，用组件令牌或在 `xihan.overrides` 层覆盖即可，见[主题与皮肤](/concepts/theming)与 [CSS 层叠层](./cascade-layers)。
- **每个页面各创建一个通知服务**：服务在应用启动处创建一次、全局共用，多个实例会出现多个宿主容器，提示互相遮盖。
- **把可选能力包当成必装**：用不到 Markdown、表格导出、音效、背景时不必安装，也不会进产物。

## 延伸阅读

- [Vue 文档 · 简介 · 渐进式框架](https://cn.vuejs.org/guide/introduction#the-progressive-framework)
- [Vue 文档 · 使用 Vue 的多种方式](https://cn.vuejs.org/guide/extras/ways-of-using-vue)
- [MDN 术语 · 渐进增强](https://developer.mozilla.org/zh-CN/docs/Glossary/Progressive_Enhancement)
