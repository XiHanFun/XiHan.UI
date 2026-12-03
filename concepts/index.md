来源：https://ui.docs.xihanfun.com/concepts/

# 这一册讲什么

这一册讲 XiHan.UI 用到的前端泛化概念：每一页先把概念本身讲清楚，再说它落在本库的哪一层、哪一页，最后给出取舍建议。

## 为什么要单独一册

组件库的文档通常默认读者已经懂 ES 模块、peer 依赖、CSS 层叠层、WAI-ARIA 这些词。XiHan.UI 的设计又恰好重度依赖它们：组件行为放在与框架无关的无头内核里，皮肤按 `data-*` 属性与挂载类选中节点，全部样式住在 `@layer` 里，键盘交互按 W3C 的模式逐条立表。不懂这些概念，读指南时就只能照抄，遇到「皮肤没生效」「水合对不上」「读屏读不出名字」时无从下手。

所以把泛化概念收在这一册：

- 指南、适配器、设计各册只写本库「怎么用」，遇到泛化概念点一句并链到这里。
- 这里只讲「是什么、为什么、怎么取舍」，本库的落地部分给出最小代码，细节链回各册。
- 只属于某一个包的概念（解剖、connect、定位引擎的翻面与避让）在那个包的页面里讲，不放在这里。

## 概念地图

> 图：左边是概念，中间是它在本库落在哪一层，右边是讲落地细节的那一页

## 全册各页

| 分组 | 页 | 讲什么 |
| --- | --- | --- |
| 前端基础 | [HTML、CSS 与 JavaScript](./web-basics) | 三者分工、DOM、事件的冒泡与非冒泡、`data-*` 与 `aria-*`、属性选择器；组件怎样把状态写成属性、皮肤怎样选中 |
| 前端基础 | [ES 模块与打包](./es-modules) | `import` / `export`、动态 `import()`、`exports` 条件与子路径、`sideEffects` 与 tree-shaking；本库只出 ESM、有哪些子入口、哪些能力延迟加载 |
| 前端基础 | [npm、pnpm 与 monorepo](./package-manager) | 包管理器、锁文件、依赖的几种类型、workspace 与任务编排；使用方怎么装、仓库怎么组织 |
| 框架与组件模型 | [渐进式框架](./progressive-framework) | 「渐进式」的含义；本库从只用令牌到用上命令式服务的分级采用 |
| 框架与组件模型 | [Vue](./vue) | Vue 的组件模型与响应式，本库的 Vue 适配器 |
| 框架与组件模型 | [React](./react) | React 的组件模型与渲染，本库的 React 适配器 |
| 框架与组件模型 | [Web Components](./web-components) | 自定义元素、Light DOM 与 Shadow DOM，本库的自定义元素 |
| 框架与组件模型 | [三端怎么选](./choosing-adapter) | 按项目情况选 Vue、React 或自定义元素 |
| 框架与组件模型 | [Headless 组件](./headless) | 行为与外观分离，无头内核与 `connect` |
| 框架与组件模型 | [状态机](./state-machine) | 有限状态机描述组件行为，受控与非受控 |
| 样式与视觉 | [设计令牌](./design-tokens) | DTCG 令牌、原语层与语义层 |
| 样式与视觉 | [主题与皮肤](./theming) | 主题、皮肤、视觉环境的分工 |
| 样式与视觉 | [CSS 层叠层](./cascade-layers) | `@layer` 的层序、无层样式与 `!important` 的规则；本库的五个层与两份产物 |
| 质量与运行 | [无障碍与 WAI-ARIA](./accessibility) | WCAG、WAI-ARIA、APG 模式、键盘与焦点、实时区域；本库的键盘规格表与真实浏览器验证 |
| 质量与运行 | [客户端渲染与服务端渲染](./rendering) | CSR、SSR、SSG、水合与首屏闪烁；本库在服务端怎么跑、怎么避免闪烁 |

## 怎么读

### 刚开始做前端，或者只是做一个小项目

按侧栏顺序读，每页读到「本库怎么落地」为止即可，「怎么取舍」与「常见误区」可以等遇到问题再回来看。

| 顺序 | 读什么 | 读完能做什么 |
| --- | --- | --- |
| 先读 | [HTML、CSS 与 JavaScript](./web-basics)、[ES 模块与打包](./es-modules)、[npm、pnpm 与 monorepo](./package-manager) | 看懂安装命令、`import` 语句与 DevTools 里组件身上的属性 |
| 再读 | [渐进式框架](./progressive-framework)，再读自己用的那一端（[Vue](./vue)、[React](./react) 或 [Web Components](./web-components)） | 知道自己该从哪一级用起 |
| 然后 | [设计令牌](./design-tokens)、[主题与皮肤](./theming) | 改品牌色、切深色 |
| 动手 | [小型项目：一页跑起来](/practice/small-project) | 一页跑起来 |

### 有框架经验，做大型项目或二次开发

前端基础三页可以跳过，直接读与本库设计取舍关系最大的几页：

| 关心的问题 | 读哪页 |
| --- | --- |
| 为什么行为与外观分开、自己渲染结构要做什么 | [Headless 组件](./headless)、[状态机](./state-machine) |
| 多个框架并存、要不要用自定义元素 | [三端怎么选](./choosing-adapter) |
| 宿主样式与组件皮肤谁压谁、和 Tailwind 等共存 | [CSS 层叠层](./cascade-layers) |
| 合规要求、读屏与键盘 | [无障碍与 WAI-ARIA](./accessibility) |
| Nuxt、Next.js、首屏主题闪烁 | [客户端渲染与服务端渲染](./rendering) |
| 首包体积与按需加载 | [ES 模块与打包](./es-modules#本库怎么落地) |

读完再去[大型项目的组织](/practice/large-project)、[性能](/practice/performance)与[二次开发](/practice/extending)。

## 每页的结构

每页大体按同一条线展开，按主题取舍：

1. 是什么、解决什么问题
2. 优缺点与适用场景
3. 本库怎么落地，带最小可跑的代码
4. 怎么取舍：一张表写清各选项的代价，再给选择建议
5. 常见误区
6. 延伸阅读：只引官方文档与维基百科，中文版优先

本库落地部分出现的每个包名、函数名、属性名都与当前源码一致；概念部分讲的是行业通行的含义，不限于本库。

## 三站分工

XiHan 生态有三个文档站，各自的「概念」一册只讲自己那一层：

| 站 | 讲哪些概念 | 概念总览 |
| --- | --- | --- |
| 视图组件（本站） | HTML / CSS / JS、ES 模块、包管理与 monorepo、Vue、React、Web Components、渐进式框架、Headless 组件、状态机、设计令牌、主题与皮肤、CSS 层叠层、无障碍、CSR / SSR | 就是这一册 |
| 开发框架 | .NET、HTTP、gRPC、MCP、依赖注入、模块化、微内核、DDD、CQRS 等后端概念 | [开发框架 · 概念](https://framework.docs.xihanfun.com/concepts/) |
| 基础应用 | 前后端分离、中后台、多租户、权限模型、部署运维等应用层概念 | [基础应用 · 概念](https://basicapp.docs.xihanfun.com/concepts/) |

前端页面怎么调用后端接口、权限码怎么控制按钮显隐，属于后两站的范围；本站只讲组件库自己的事。

## 延伸阅读

- [MDN 学习 Web 开发](https://developer.mozilla.org/zh-CN/docs/Learn_web_development)：HTML、CSS、JavaScript 的系统入门
- [Vue 官方文档 · 简介](https://cn.vuejs.org/guide/introduction)
- [React 官方文档](https://zh-hans.react.dev/learn)
