# 常见问题

按「选型 → 安装与样式 → 行为与交互 → 开发与诊断 → 参与开发」分组。答案都对应当前源码，行为问题优先在文档站的组件示例里复现：Vue、React 与自定义元素的写法在示例里并排。

## 选型与版本

### 有哪些组件

[组件总览](./components/)按分类列出全部组件，每个组件一页。每个组件同时有无头内核、Vue / React 组件、自定义元素与默认皮肤。

### 支持哪些 Vue 与 React 版本

`@xihan-ui/vue` 的 peer 依赖是 `vue@^3.5.0`，`@xihan-ui/react` 的是 `react@^19.0.0` 与 `react-dom@^19.0.0`。React 18 及以下不支持：状态机要求宿主提交完当前帧、DOM 落定之后再运行回调，`flushSync` 与 `useSyncExternalStore` 在 React 19 上的行为是这条契约的基础，见 [React 适配器](./adapters/react)。

Node 版本、模块格式（只发 ESM）与浏览器硬底线见[版本与兼容性政策 · 支持面](./guide/versioning#支持面)。

### 是否支持 Svelte、Solid 等其他框架

提供 Vue、React 与 Web Components 三个适配器。

自定义元素在各框架中都可以直接使用（Light DOM，无 Shadow DOM 封装），这是通用路径。编写原生适配器需要三个部分：一份 `ReactiveRuntime`（`cell`、`track`、`flush`、`onMount`、`onCleanup` 五个接口）、一份 `NormalizeProps`、一层组件包装。`@xihan-ui/core/vanilla` 是这套契约的参考实现。三端怎么选见[概念 · 三端怎么选](/concepts/choosing-adapter)。

### 组件的 props 在哪里查看

以 TypeScript 类型为准。`@xihan-ui/headless` 为每个组件导出 `XxxSchema`（含 `props`、`context`、`event` 等）与 `XxxApi`，编辑器可以直接跳转，注释也在类型上。

文档侧给出的是结构契约（解剖部件、必备部件、键盘表），这部分无法从类型中直接读出。两者配合查看。

### 可以不使用默认皮肤吗

可以，这是设计上支持的用法。组件只向 DOM 写入 `data-scope` / `data-part` / `data-state` 等属性，不依赖 `@xihan-ui/styles` 的任何规则。

只引入令牌自行编写皮肤，或连令牌一起移除，都可以。见[皮肤与样式分层](./guide/styling#完全自定义皮肤)。

### 自定义元素为什么需要自行编写 HTML

因为它是 Light DOM 行为宿主，不是 Shadow DOM 组件。Shadow DOM 会封闭结构：无法更换标签、无法插入自定义节点、外部 CSS 无法进入、表单关联与跨边界 `aria-*` 引用都需要额外机制。本库的定位是行为可复用、外观完全由使用者决定。

代价是需要编写结构。带标准结构的元素（对话框、抽屉等）一个部件都不写时按标准结构生成；缺少必备部件不会静默失败，诊断通道会明确报告。见 [Web Components 适配器](./adapters/web-components)。

## 安装与样式

### 组件渲染成没有样式的裸元素

按下图从上往下排查，大多数情况停在前三步：

<FaqStyleTroubleshootDiagram caption="样式没生效时的排查顺序：先看部件属性，再看皮肤是否加载，再看宿主的无层 reset，最后看个别声明" />

- 节点上没有 `data-scope` / `data-part`：自定义元素漏写了 `data-xh-part`，或用组合式函数自行渲染时没把 `getXxxProps()` 绑到对应节点上。
- 皮肤没加载：按需引入漏了这份皮肤，见下一问。
- 盒模型属性全没生效：宿主带无层的 reset，见[安装与接入 · 宿主有无层 reset 时改用无层版](./installation#宿主有无层-reset-时改用无层版)。
- 只有个别声明失效：先检查是否引用了不存在的令牌名。孤儿引用不报错也不降级，整条声明在计算值阶段静默失效，仓库中的 `check-token-refs` 门禁专门检查这一点。其次检查层序：按组件引入样式时必须先引入 `@xihan-ui/styles/layers.css` 或 `@xihan-ui/tokens/tokens.css` 之一（两者都带完整层序声明），否则级联顺序会退化为引入顺序；自己的覆盖写进 `@layer xihan.overrides`。

### 按需引入后某个组件没有样式

手引单皮肤时，少引一份不会报错，该组件渲染成裸元素。组件内部借用的组件（分页里的每页条数下拉、日期选择器里的日历）也要各引一份。两种查法：

- 用 Vite 插件 `XiHanUIStyles()` 时，开发服务器默认开着漏引探测（`skinCheck`），控制台会提示把组件名补进 `include`。常见原因是组件写在扫描范围之外，例如由别的包渲染。
- 手引时在开发模式下调用 `@xihan-ui/core/skin-check` 的 `startSkinCheck()`，诊断码是 `styles.missing-skin`。

两种都见[安装与接入 · 样式的三种接法](./installation#样式的三种接法)。没有明确的体积压力时，直接全量引入 `@xihan-ui/styles` 最省事。

### 与 Tailwind CSS 共存

关键是层序。CSS 层的先后由首次出现的顺序决定，越晚出现的层优先级越高；子层（`xihan.components`、`xihan.overrides`）整体跟着父层 `xihan` 排序。

Tailwind v4 把预检样式放在 `base` 层、工具类放在 `utilities` 层。两种引入顺序各有问题：

| 引入顺序 | 结果 |
| --- | --- |
| 先 Tailwind 后皮肤 | 皮肤压过工具类，给组件加的 `p-4`、`w-full` 不生效 |
| 先皮肤后 Tailwind | 预检样式压过皮肤，按钮的内边距与底色被清掉 |

在最先加载的样式表开头写一条层序声明，让预检排在皮肤之前、工具类排在皮肤之后：

```css
/* 应用的主样式表，放在一切 @import 之前 */
@layer theme, base, xihan, components, utilities;

@import "tailwindcss";
```

再照常在入口 `import "@xihan-ui/styles"`，并保证这份样式表先于它加载。只用 Tailwind 的主题与工具类、不要它的预检样式时，`base` 可以省掉不引，库自己的 reset 只作用于组件节点。

Tailwind v3 的预检样式是无层的，会压过一切有层声明，改引 `@xihan-ui/styles/index.unlayered.css`。此时工具类同样无层，按特异性竞争：单类工具类低于皮肤的 `[data-scope][data-part]`，要压过皮肤得提高特异性。

### 服务端渲染时首屏闪一下

两种闪烁，各有解法：

- 明暗、品牌闪：视觉环境在服务端用八轴基线，客户端接管后才换成读者的偏好。在服务端把 `data-theme` 等八个属性直接渲染到 `<html>` 上；Nuxt 项目用 `@xihan-ui/vue/nuxt` 模块，它会在首帧前读回读者存过的偏好。自定义品牌在服务端用 `brandScaleCss` 生成取值块随 HTML 下发。
- 浮层内容闪：自定义元素在 JS 到达之前不会升级，`@xihan-ui/styles` 的 `not-defined.css` 先把未升级浮层的内容收起。

见[安装与接入 · 服务端渲染](./installation#服务端渲染)与[服务端渲染](/practice/ssr)。

### TypeScript 报 TS2882 找不到样式模块

开了 `noUncheckedSideEffectImports` 时（Vite 脚手架的 TypeScript 模板缺省开着），只带副作用的 import 也要能解析到模块声明。`@xihan-ui/styles` 的入口是 CSS 文件，按需注入用的 `virtual:xihan-ui/styles` 是虚拟模块，两者都没有类型声明。在项目的类型声明文件里按用到的那种补一行：

```ts
// src/env.d.ts
declare module "@xihan-ui/styles";
declare module "virtual:xihan-ui/styles";
```

`./app.css` 这类以 `.css` 结尾的路径不受影响，`vite/client` 的类型里已经声明了 `*.css`。

### 切换品牌为什么没有效果

预设品牌（`BRAND_PRESETS`，如 `blue`、`green`）在 `tokens.css` 中各有一个 `[data-brand='<id>']` 取值块，切换即换色。只有自定义品牌 id 需要先注册：`registerBrand(id, 种子色)` 注入该 id 的原语取值块，切换到该品牌才有视觉变化；不注册只会把 `data-brand` 写到 DOM 上。

八条轴都有基线取值，除了切到未注册的自定义品牌，切换即生效。见[设计令牌与主题](./guide/theme#八轴视觉环境运行时)。

## 行为与交互

### 受控组件点击后没有反应

这是预期行为。受控时组件不会自行改变：它只发出变更意图（`value-change` / `open-change`），由使用者写回新值后才真正改变。

传入受控属性就必须处理变更事件并写回。只需要初值、不需要管理后续时，使用 `default*` 走非受控。

### 打开对话框后页面还能滚动

模态浮层锁的是页面的滚动根。应用把滚动移进了某个内容容器（`body` 本身不滚动）时，滚动锁锁的是不滚动的那个，等于没锁。在全局配置里用 `scrollRoot` 指出实际滚动的元素：

```ts
provideXhConfig({ scrollRoot: () => document.querySelector<HTMLElement>("#app-main") });
```

React 写进 `XhConfigProvider` 的 `config`，自定义元素写进 `setXhConfig`，字段相同，见[全局配置](./runtime/config#字段)。

### 浮层位置整体偏移了一个滚动距离

坐标系不一致。状态机传给定位引擎的 `strategy`、`connect` 产出的内联 `position`、皮肤中 `positioner` 规则的 `position`，三处必须为同一个值。

`check-overlay-strategy` 门禁检查这三处，但只覆盖登记在名单中的浮层组件。见[浮层定位](./guide/position#两套坐标系)。

### 关闭浮层时退场动画未播完就消失

检查 `data-state` 的提交时机。适配器必须在 `data-state` 已提交到 DOM 之后才通知进出场原语：先改属性再让 CSS 过渡启动，顺序相反时动画不会播放。

使用现成组件时这一条已经接好；自行使用 `api` 渲染时需要注意。

## 开发与诊断

### 生产环境看不到诊断信息

默认如此。生产环境诊断阈值是 `silent`，投递直接丢弃，不产生开销。

需要在生产环境收集时，显式调用 `setDiagnosticsLevel('error')` 并挂载自己的订阅（`onDiagnostic`）。见[诊断通道](./guide/diagnostics)。

### 开发时也看不到诊断信息

开发与生产的区分读的是 `import.meta.env.DEV`。Vite 会替换它；没有这个约定的打包器里读不到，一律按生产处理，阈值是 `silent`、不打控制台。这时在应用入口显式打开：

```ts
import { setDiagnosticsConsoleOutput, setDiagnosticsLevel } from "@xihan-ui/core";

setDiagnosticsLevel("warn");
setDiagnosticsConsoleOutput(true);
```

在代码里直接用 `@xihan-ui/core` 时，记得把它列进项目的依赖，见[安装与接入 · 选择要装的包](./installation#选择要装的包)。

### 控制台提示版本不一致，或自定义元素报已注册

全部库包锁步发版，必须装同一个版本号。混装时开发模式下会报 `core.version-mismatch`；同一个 `xh-` 标签被两个版本注册时，Web Components 适配器直接抛错，不会静默覆盖。用 `pnpm why @xihan-ui/core` 查出是谁带进了另一份版本，把所有 `@xihan-ui/*` 统一到同一版本。见[版本与兼容性政策](./guide/versioning)。

### 如何让 AI 正确编写本库的代码

模型没有见过这套契约，凭印象编写的代码多数是 React 生态的写法：给组件传 `class`、用 `color` 作为形态 prop、样式中写死颜色与时长。把文档站构建期生成、与库同源的机读资产交给它即可：资产清单与单页 Markdown 的取法见 [LLMs.txt](./ai/llms)，MCP、CLI 与使用规范见 [For Agents](./ai/agents)。

## 参与开发

### 如何新增组件

一个组件要同时落到 Headless 契约、Vue / React / Web Components 三个适配器、共享皮肤与一致性套件，登记点分散在多处，不要手工逐个新建。在 `ui/` 下用脚手架 `pnpm new:component` 生成骨架：先带 `--dry-run --show-hunks` 预演、核对全部落点，再正式生成。完整步骤与验收顺序见仓库根 [`AGENTS.md` 的「新组件流程」](https://github.com/XiHanFun/XiHan.UI/blob/dev/AGENTS.md#新组件流程)。

键盘规格表是先行确立的契约：用例通过 `covers` 反查行 id，缺一行即套件失败。

### 无障碍问题何时修复

没有承诺的时间表。当前状态记录在[无障碍与键盘规格 · 存量违规登记表](./guide/a11y#存量违规登记表)。

登记表有一条自净规则：一条都不再命中时判定登记过期，修复后必须从表中删除。

## 其他问题

- 源码仓库：[GitHub](https://github.com/XiHanFun/XiHan.UI) · [Gitee](https://gitee.com/XiHanFun/XiHan.UI) · [GitCode](https://gitcode.com/XiHanFun/XiHan.UI)
- 文档站的组件示例覆盖全部组件，Vue、React 与自定义元素的写法并排，行为问题优先在那里复现
