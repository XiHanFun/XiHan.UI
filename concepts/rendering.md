来源：https://ui.docs.xihanfun.com/concepts/rendering

# 客户端渲染与服务端渲染

同一个页面可以在浏览器里由 JS 生成（客户端渲染），也可以先在服务器上生成 HTML 再发给浏览器（服务端渲染），或者在构建时就生成好（静态生成）。三者决定了用户多久能看到内容、搜索引擎读不读得到、服务器要做多少事。本页讲清这几个词与「水合」「首屏闪烁」，再看本库在每个阶段做了什么。

## 是什么

### 客户端渲染

服务器只返回一个几乎空白的 HTML 与一份 JS。浏览器下载并执行 JS 后，由框架在页面里生成全部 DOM。用 Vite 新建的 Vue、React 单页应用默认就是这样（CSR，Client-Side Rendering）。

### 服务端渲染

每次请求时，服务器先在 Node 里把组件渲染成完整的 HTML 字符串发给浏览器。浏览器收到就能画出内容，同时照常下载 JS；JS 到达后再让页面「活过来」（SSR，Server-Side Rendering）。Nuxt、Next.js 是常见的服务端渲染框架。

### 静态生成

与服务端渲染相同，只是在构建时就把每个页面渲染成 HTML 文件，部署后直接作为静态文件分发，不再按请求渲染（SSG，Static Site Generation）。本文档站就是用 VitePress 静态生成的。

### 水合

服务端渲染与静态生成发出的 HTML 只是一张「画好的图」：按钮看得见，点了没反应。JS 到达后，框架在客户端把同一份组件再跑一遍，但不重新创建 DOM，而是认领已有的节点、接上事件与状态，这一步叫水合（hydration）。

水合要求两端生成的结构完全一致。服务端输出浅色、客户端第一次渲染却输出深色，或者两端生成的 id 不同，框架就会报水合不匹配，轻则警告，重则丢弃服务端的 DOM 重新渲染。

自定义元素没有水合这一步，对应的是升级：元素定义注册后，浏览器把页面上已有的同名标签升级成这个类的实例，并调用它的生命周期回调。

### 首屏闪烁

首帧画出来之后、JS 生效之前，页面与最终样子不一致，用户就会看到一闪：

- **主题闪烁**：用户选了深色，服务端不知道，先输出浅色，JS 读到偏好后才切成深色。
- **未升级内容裸露**：对话框、下拉面板的内容写在 HTML 里，自定义元素还没升级时它们按普通文本排在页面流中。
- **样式闪烁**：CSS 晚于 HTML 到达，先看到一帧没有样式的页面。

| | 客户端渲染 | 服务端渲染 | 静态生成 |
| --- | --- | --- | --- |
| 首屏内容何时可见 | JS 下载执行完之后 | HTML 到达即可见 | HTML 到达即可见 |
| 搜索引擎 | 要能执行 JS 才读得到 | 直接读 HTML | 直接读 HTML |
| 服务器 | 只发静态文件 | 每个请求都要渲染 | 只发静态文件 |
| 内容时效 | 实时 | 实时 | 构建时定格，变了要重新构建 |
| 要处理水合 | 不需要 | 需要 | 需要 |

## 解决什么问题

- **首屏速度**：服务端渲染与静态生成让用户在 JS 到达前就看到内容，在慢网络、低端设备上差别尤其明显。
- **搜索与分享**：内容在 HTML 里，搜索引擎与社交平台的预览抓取都读得到。
- **无 JS 时可读**：脚本加载失败或被拦截时，至少内容还在。

客户端渲染则反过来解决了「服务器不想做渲染」「页面以交互为主、内容不需要被搜索」的问题。

## 优缺点

| | 好处 | 代价 |
| --- | --- | --- |
| 客户端渲染 | 部署简单，只需静态托管；前后端彻底分离 | 首屏要等 JS；搜索引擎友好度差 |
| 服务端渲染 | 首屏快、内容可被搜索、内容实时 | 要运行 Node 服务；代码要同时能在两端运行；要处理水合 |
| 静态生成 | 首屏快、可被搜索、托管便宜 | 内容随构建定格；页面多时构建慢；同样要处理水合 |

「代码要同时能在两端运行」是服务端渲染最常见的坑：服务端没有 `window`、`document`、`localStorage`，也没有媒体查询，写在组件初始化阶段的浏览器代码在服务端会直接报错。

## 适用场景

- **客户端渲染**：登录后才能用的中后台、编辑器、仪表盘，内容不需要被搜索。
- **服务端渲染**：电商、资讯、社区等内容常变、又要被搜索的页面。
- **静态生成**：文档、博客、官网等内容由构建产出、变动不频繁的站点。

一个应用也可以混用：营销页静态生成，商品页服务端渲染，后台客户端渲染。

## 本库怎么落地

> 图：一次服务端渲染从请求到可交互的五个阶段，标签是本库在每一段做的事

### 服务端分支

运行时用 `typeof window === "undefined"` 判断是否在服务端。在服务端，组件照常输出结构与属性，但不挂事件、不读媒体查询、不写 DOM，视觉环境取基线值（浅色、默认密度、默认对比度与动效）。这保证组件模块在 Node 里求值、渲染都不报错。

需要 `document` 的东西不能在服务端运行：命令式服务（通知、对话框等）在服务端调用会抛错，`registerBrand` 也一样。服务在 `onMounted`、`useEffect` 或只在客户端执行的插件里创建；自定义品牌在服务端用 `brandScaleCss` 生成取值块，随首屏 HTML 下发。

### 首帧主题

要避免主题闪烁，就让首帧的 HTML 已经带上正确的视觉环境属性。在服务端用 `@xihan-ui/tokens/runtime` 解出八个属性，渲染到 `<html>` 上：

```ts
import { resolveVisualEnvironment, SSR_ENV, toVisualEnvironmentAttrs } from "@xihan-ui/tokens/runtime";

// 偏好通常来自用户的 cookie 或账号设置
const attrs = toVisualEnvironmentAttrs(resolveVisualEnvironment({ mode: "dark" }, SSR_ENV));
// { "data-theme": "dark", "data-brand": "xihan", "data-density": "comfortable",
//   "data-contrast": "default", "data-motion": "default", "data-transparency": "default",
//   "data-material": "standard", dir: "ltr" }
```

服务端读不到系统偏好，`mode: "system"` 在这里会解成浅色。只想跟随系统明暗时，不必解析，直接在 HTML 里写 `data-theme="system"`：令牌里为它写好了 `prefers-color-scheme` 媒体查询，系统是深色就取深色的一套，不经任何 JS，首帧就对：

```html
<html data-theme="system">
```

明暗、密度等属性怎么起作用见[主题与皮肤](/concepts/theming)与[设计令牌与主题](/guide/theme)。

### Nuxt

Nuxt 项目装上 Nuxt 模块，上面这些由它代劳：

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@xihan-ui/vue/nuxt"],
  xihanUI: {
    visualEnvironment: { storageKey: "my-app-visual" },
  },
});
```

模块在服务端把视觉环境属性写到 `<html>` 上，并在 `<head>` 里放一段首帧脚本：浏览器绘制第一帧之前，它从 localStorage 读回用户存过的偏好、改好属性，所以选了深色的用户第一帧就是深色。客户端随后建好视觉环境控制器，经 `useNuxtApp().$xhVisual` 交给应用切换。选项全表见 [Vue 适配器 · Nuxt](/adapters/vue#nuxt)。

### React Server Components

React 适配器里用到客户端能力的模块（组件、hook、全局配置的 Provider、命令式服务）在产物里各自带 `'use client'` 指令。Next.js App Router 的服务端组件可以直接导入并渲染库组件，只要传的 props 可序列化；事件回调、`ref` 与全局配置的 Provider 写在自己的客户端组件里。详见 [React 适配器 · React Server Components](/adapters/react#react-server-components)。

### Web Components

自定义元素的结构由作者写在 HTML 里，服务端渲染时这份 HTML 原样输出，内容在 JS 到达前就在页面上。服务端没有 `customElements`，`defineXhElements()` 在那里一个元素也不注册、也不报错；注册写在客户端脚本里，JS 到达后元素升级，写入 `data-scope` 与 `data-part`。

升级之前，浮层的内容会以裸文本出现在页面流中。`@xihan-ui/styles` 的全量入口包含 `not-defined.css`：它用 `:not(:defined)` 选中还没升级的浮层元素，按作者写的 `data-xh-part` 先把内容、定位层、遮罩收起来。按组件引皮肤时要自己引 `@xihan-ui/styles/not-defined.css`，见[皮肤与样式分层 · 升级前的形态](/guide/styling#升级前的形态)。

### 两端一致的 id

组件给 `aria-labelledby`、`aria-controls` 等关联生成的 id 两端一致：Vue 取自 Vue 的 `useId`，React 取自 React 的 `useId`，服务端与客户端按同样的组件树位置生成同样的值，不会因 id 造成水合不匹配。

## 怎么取舍

| 渲染方式 | 搭配本库要做的事 |
| --- | --- |
| 客户端渲染 | 什么都不用做。首屏的主题可以在入口脚本里尽早建视觉环境控制器，或在 HTML 里写 `data-theme="system"` |
| 服务端渲染（Nuxt） | 装 Nuxt 模块，配 `storageKey` 记住用户偏好 |
| 服务端渲染（Next.js 等 React 框架） | 服务端组件直接用库组件；Provider 与回调放进客户端组件；在服务端把视觉环境属性写到 `<html>` 上 |
| 服务端渲染或静态生成（Web Components） | 引全量皮肤或单独引 `not-defined.css`；注册放在客户端脚本里 |
| 静态生成 | 构建时不知道用户偏好：跟随系统就写 `data-theme="system"`；要记住用户选择，就在 `<head>` 里放一段内联脚本，首帧前读回偏好写到 `<html>` 上 |

选择建议：

- **按内容是否要被搜索、首屏是否敏感来选渲染方式**，组件库不应成为选择的理由：本库三种方式都支持。
- **用服务端渲染时优先用框架的集成**：Nuxt 有现成的模块；React 框架照 Server Components 的规则摆好客户端边界即可。
- **主题跟随系统是最省事的首帧方案**：`data-theme="system"` 一行，不需要脚本，也不会闪。

完整的服务端渲染方案（项目结构、偏好存储、部署）见[服务端渲染](/practice/ssr)。

## 常见误区

- **服务端按明暗或屏幕宽度分支渲染**：服务端没有媒体查询，总是取基线，客户端第一次渲染却按真实偏好，两边对不上就是水合不匹配。按状态分支的内容放到 `onMounted` 或 `useEffect` 之后再渲染。
- **在组件初始化时读 `window`、`localStorage`**：服务端没有这些对象，会直接报错。放进挂载后的钩子，或先判断是否在客户端。
- **在服务端创建命令式服务**：通知、对话框服务需要 `document`，在服务端会抛错。在客户端挂载后或只在客户端执行的插件里创建。
- **嫌 `not-defined.css` 多余而去掉**：去掉后，自定义元素升级前浮层内容会以正文出现，被搜索引擎与读屏读到，升级时还会跳一下。
- **以为服务端渲染之后就不需要 JS**：服务端渲染只解决「看得见」，点击、键盘、焦点仍要等水合或升级之后才生效。

## 延伸阅读

- [MDN 术语 · 服务端渲染](https://developer.mozilla.org/zh-CN/docs/Glossary/SSR)、[MDN 术语 · 客户端渲染](https://developer.mozilla.org/zh-CN/docs/Glossary/CSR)、[MDN 术语 · 静态站点生成](https://developer.mozilla.org/zh-CN/docs/Glossary/SSG)
- [Vue 文档 · 服务端渲染](https://cn.vuejs.org/guide/scaling-up/ssr)
- [React 文档 · hydrateRoot](https://zh-hans.react.dev/reference/react-dom/client/hydrateRoot)、[React 文档 · 服务器组件](https://zh-hans.react.dev/reference/rsc/server-components)
- [Nuxt 文档 · 渲染模式](https://nuxt.com/docs/guide/concepts/rendering)
- [MDN · :defined](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Reference/Selectors/:defined)
