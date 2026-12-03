来源：https://ui.docs.xihanfun.com/introduction

# XiHan.UI 视图组件

XiHan.UI 是一套框架无关的 Headless UI 组件库，面向企业级前端的设计系统运行时：状态机与无障碍逻辑位于无头内核，每个前端框架只有一层薄适配器，外观交给可以整份替换的纯 CSS 皮肤。

## 它是什么

每个组件在仓库里同时有五份产物：无头内核、Vue 组件、React 组件、自定义元素与默认皮肤。五份同源，行为只在内核里定义一次，适配器负责接入各自框架的渲染与事件机制，皮肤只认 DOM 上的部件与状态属性。

这种拆法叫 Headless（无头）组件：把「组件做什么、怎么响应键盘与读屏」与「组件长什么样、用什么框架渲染」分开。概念本身见[概念 · Headless 组件](/concepts/headless)，组件行为为什么写成状态机见[概念 · 状态机](/concepts/state-machine)。

> 图：两条轴划出四类组件库：行为是否绑定某个框架、外观是否随组件绑死。XiHan.UI 落在行为与框架无关、外观可替换的那一格

| 层 | 包 | 职责 |
| --- | --- | --- |
| 适配器 | `@xihan-ui/vue`、`@xihan-ui/react`、`@xihan-ui/web-components` | 将同一份属性和行为接到各自宿主 |
| 无头内核 | `@xihan-ui/headless` | 解剖、状态机与 `connect` |
| 原语 | `@xihan-ui/core`、`position`、`motion`、`pointer`、`viz`、`expression` | 运行时、定位、动效、指针会话、图表引擎与受限表达式 |
| 表现 | `@xihan-ui/tokens`、`@xihan-ui/styles` | 共享令牌与纯 CSS 皮肤 |

完整的分层与依赖规则见[架构总览](./overview)。

## 解决什么问题

| 常见痛点 | 起因 | XiHan.UI 的做法 |
| --- | --- | --- |
| 换框架或多框架并存时，组件要整套重写 | 行为写在某个框架的组件模型里 | 行为只在无头内核写一次，Vue、React、原生自定义元素运行同一个状态机 |
| 重写之后键盘交互与读屏支持悄悄丢了 | 无障碍散落在各个组件的实现细节里 | 每个组件一份机读键盘规格表，三端共用一套一致性与无障碍测试 |
| 改品牌色、改圆角要覆盖大量选择器，甚至改 JS | 样式与组件逻辑、框架类名绑在一起 | 皮肤是纯 CSS，只消费设计令牌与 `data-*` 属性；换主题改令牌，换皮肤换一份 CSS |
| 依赖树深，升级与供应链风险难控 | 日期、定位、代码着色等能力各引一个第三方 | 这些能力全部自研，运行时只依赖宿主框架 |

由此带来四条可验证的性质：

- 同一份行为，三种宿主。Vue、React 与自定义元素共享状态机和 `connect`；文档站提供对应框架示例，覆盖情况由示例门禁核对。
- 样式与逻辑解耦。皮肤按 `data-scope` / `data-part` 与 `data-*` 状态属性书写，不依赖框架，也不依赖框架生成的类名；发布产物以挂载类 `.xh-scope-<组件>` 领头，特异性不变（见[皮肤与样式分层](./guide/styling)）。整体更换皮肤不需要修改 JS。
- 无障碍是判据。每个组件都有一份机读的键盘规格表，它同时是测试的分母：用例少覆盖一条即判套件失败。
- 依赖面收敛。库包的运行时代码不引入第三方依赖，适配器只依赖各自的宿主框架。日期运算、定位、代码着色、Web Components 响应式基类均为自研。

## 取舍

框架无关不是免费的。下表把得到的与付出的放在一起：

| 方面 | 得到 | 代价 |
| --- | --- | --- |
| 组件按部件拆分（`XhDialogRoot`、`XhDialogTrigger`、`XhDialogContent` …） | 结构可以任意插入自己的节点，三端部件名一一对应 | 写法比单标签组件长。不少组件另有标准结构：只传标题、说明这类 props 就按缺省结构铺好 |
| 自定义元素采用 Light DOM | 外部 CSS 直接生效，表单关联与 `aria-*` 引用不跨影子边界 | 不写标准结构时要自己写 HTML，用 `data-xh-part` 标出部件 |
| 皮肤放在 `@layer` 里 | 覆盖不靠拼特异性，写进 `@layer xihan.overrides` 即可 | 宿主带无层 reset 时要改用无层产物，见[安装与接入](./installation#宿主有无层-reset-时改用无层版) |
| 皮肤刻意不写降级值 | 令牌、`oklch()`、`color-mix()` 一套到底，没有两套写法 | 低于浏览器硬底线不会降级，而是无样式，底线见[版本与兼容性政策 · 支持面](./guide/versioning#支持面) |
| 运行时不引第三方 | 依赖树浅，体积与升级可控 | 生态插件少；本库没覆盖的能力需要自己扩展，扩展点见[二次开发](/practice/extending) |
| 全部库包锁步发版 | 不会出现内核与适配器版本对不上的组合 | 升级是整组一起升，不能只升一个包 |

## 适合谁

| 场景 | 建议 |
| --- | --- |
| 同一产品里 Vue 管理端、React 站点与原生页面并存 | 很适合：三端共用一套行为与皮肤 |
| 对键盘可达、读屏支持有要求的项目 | 适合：键盘规格与无障碍扫描是测试的一部分 |
| 有自己的设计系统，需要深度定制品牌与外观 | 适合：令牌与皮肤可以整份替换，组件只写属性 |
| 中后台业务（表格、表单、筛选、日期、树） | 适合：XiHan.BasicApp 的前端就是这样用的，可以照着看 |
| AI 对话界面 | 适合：协议内核与消息流、流式 Markdown 等组件配套 |
| 必须兼容低于硬底线的浏览器 | 先别选：低于底线时组件没有样式 |
| 停在 React 18 及以下或 Vue 2 的项目 | 先别选：适配器要求 React 19、Vue 3.5 以上，先升级宿主框架 |
| 只能用 CommonJS 加载依赖的运行环境 | 先别选：全部库包只发 ESM |
| 永远只用一个框架、只要开箱即用的成品组件 | 可以用，皮肤与令牌照样省事，但框架无关这项收益用不上 |

## 三条阅读路线

按自己的情况选一条，不必从头读到尾。

**刚接触前端组件库**：目标是把一个小项目跑起来。

1. 不熟悉模块、包管理器时，先读概念一册的 [HTML、CSS 与 JavaScript](/concepts/web-basics)、[ES 模块与打包](/concepts/es-modules)、[npm、pnpm 与 monorepo](/concepts/package-manager)；
2. [安装与接入](./installation)装好包、引好样式；
3. [快速上手](./quickstart)写出第一个对话框；
4. [小型项目：一页跑起来](/practice/small-project)照着搭一个完整页面；
5. 之后按需查[组件总览](./components/)。

**做大型项目的专业开发者**：目标是把组件库纳入工程体系。

1. [架构总览](./overview)看清分层与依赖；
2. 概念一册的 [Headless 组件](/concepts/headless)、[状态机](/concepts/state-machine)、[CSS 层叠层](/concepts/cascade-layers)，再读内核三篇：[解剖与部件契约](./guide/anatomy)、[状态机运行时](./guide/machine)、[connect 与属性产出](./guide/connect)；
3. [大型项目的组织](/practice/large-project)、[性能](/practice/performance)、[服务端渲染](/practice/ssr)；
4. 主题与样式：[设计令牌与主题](./guide/theme)、[皮肤与样式分层](./guide/styling)；
5. 升级前读[版本与兼容性政策](./guide/versioning)。

**要二次开发的开发者**：目标是换皮、包裹组件或编写自己的组件。

1. [二次开发](/practice/extending)给出总路线；
2. 换皮与改令牌：[皮肤与样式分层 · 完全自定义皮肤](./guide/styling#完全自定义皮肤)、[设计令牌与主题](./guide/theme)；
3. 统一缺省与文案：[全局配置](./runtime/config)、[国际化](./guide/i18n)；
4. 编写同形态的自定义元素：[编写自己的元素](./adapters/authoring)；
5. 让 AI 编程工具按契约写代码：[For Agents](./ai/agents)。

## 速查入口

| 目标 | 入口 |
| --- | --- |
| 了解整体架构 | [架构总览](./overview) |
| 接入现有项目 | [安装与接入](./installation) |
| 编写第一个组件 | [快速上手](./quickstart) |
| 查询组件的部件与键盘支持 | [组件总览](./components/) |
| 修改主题与皮肤 | [设计令牌与主题](./guide/theme)、[皮肤与样式分层](./guide/styling) |
| 使用 Vue / React / 原生自定义元素 | [Vue 适配器](./adapters/vue)、[React 适配器](./adapters/react)、[Web Components 适配器](./adapters/web-components) |
| 三端怎么选 | [概念 · 三端怎么选](/concepts/choosing-adapter) |
| 构建 AI 对话界面 | [AI 对话内核](./guide/ai) |

## 相关

- 源码仓库：[GitHub](https://github.com/XiHanFun/XiHan.UI) · [Gitee](https://gitee.com/XiHanFun/XiHan.UI) · [GitCode](https://gitcode.com/XiHanFun/XiHan.UI)
- 同生态的另外两个仓库：[XiHan.Framework 开发框架](https://framework.docs.xihanfun.com/)、[XiHan.BasicApp 基础应用](https://basicapp.docs.xihanfun.com/)。后端与应用层的概念分别见[开发框架 · 概念](https://framework.docs.xihanfun.com/concepts/)与[基础应用 · 概念](https://basicapp.docs.xihanfun.com/concepts/)

::: tip 与 XiHan.BasicApp 的关系
XiHan.BasicApp 的前端整体构建于 XiHan.UI 之上，是组件库在真实业务中体量最大的消费方。要看组件库在中后台里怎么组织、怎么接主题，可以读它的前端源码与[基础应用前端手册](https://basicapp.docs.xihanfun.com/frontend/introduction)。
:::
