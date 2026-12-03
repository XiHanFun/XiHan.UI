来源：https://ui.docs.xihanfun.com/installation

# 安装与接入

本页把 XiHan.UI 接进一个已有项目：选包、装包、在入口引样式、注册组件，再按项目体量选一种样式接法。没接触过 npm 包与打包器的读者，先读[概念 · ES 模块与打包](/concepts/es-modules)与[概念 · npm、pnpm 与 monorepo](/concepts/package-manager)。

## 选择要装的包

XiHan.UI 的公开包都已发布到 npm，同属一个版本组、始终同号。当前版本号以 npm 为准：`npm view @xihan-ui/vue version`。

按项目用的框架选一个适配器，再加默认皮肤。不确定选哪个适配器时见[概念 · 三端怎么选](/concepts/choosing-adapter)。

::: code-group

```bash [Vue]
pnpm add @xihan-ui/vue @xihan-ui/styles
```

```bash [React]
pnpm add @xihan-ui/react @xihan-ui/styles
```

```bash [Web Components]
# 原生页面或其它框架（Svelte、Angular、Solid…）的项目
pnpm add @xihan-ui/web-components @xihan-ui/styles
```

:::

用 npm 或 yarn 时把 `pnpm add` 换成 `npm install` 或 `yarn add`，包名不变。其余按需添加：

| 需要 | 再装 |
| --- | --- |
| 在代码里切明暗、品牌、密度（视觉环境控制器、`registerBrand`） | `@xihan-ui/tokens` |
| 在代码里订阅诊断、开皮肤探测（`setDiagnosticsLevel`、`startSkinCheck`） | `@xihan-ui/core` |
| 背景特效 | `@xihan-ui/backgrounds`（适配器的可选 peer） |
| 界面音效 | `@xihan-ui/sound`（适配器的可选 peer） |
| 代码视图的语法着色 | `@xihan-ui/code-highlight`（适配器的可选 peer） |
| 只要设计令牌，自己写皮肤 | 只装 `@xihan-ui/tokens`，不装 `@xihan-ui/styles` |

几点说明：

- 适配器的引擎侧依赖（`core`、`headless`、`position`、`pointer`、`expression`，以及它们再带进来的 `motion` 与 `viz`）写在 `dependencies` 中，安装适配器时一并安装。只有在自己的代码里直接 import 它们时，才需要列进项目的依赖：pnpm 默认只让项目访问直接依赖。手动列出的版本与适配器保持同号。
- `@xihan-ui/vue` 的 peer 依赖是 `vue@^3.5.0`，`@xihan-ui/react` 的是 `react@^19.0.0` 与 `react-dom@^19.0.0`，由项目提供；`@xihan-ui/web-components` 没有框架 peer。
- `backgrounds`、`sound`、`code-highlight` 是三个适配器共同的可选 peer，不装不影响其余组件。未安装 `code-highlight` 时，代码视图渲染纯文本，不报错。
- `@xihan-ui/styles` 不是必需的：组件不依赖默认皮肤，只用令牌自己写样式是正式支持的用法，见下文[样式的三种接法](#样式的三种接法)。

除了从 npm 安装，也可以在本地构建后[链接进现有项目](#链接进现有项目)，适合跟随仓库最新改动。参与本仓库开发（克隆、构建、跑文档站与门禁）见[贡献指南](https://github.com/XiHanFun/XiHan.UI/blob/dev/CONTRIBUTING_cn.md)。

::: warning 图标
`@xihan-ui/icons` 只收录自研的一等图标集，覆盖组件与常见界面所需，不追求完整。需要整套图标时请自行准备，或用 `XhIcon` 接入任意图标源：它接受 `IconRecord` 纯数据，任何来源都可以转换，见[图标](./guide/icons)。
:::

## 环境要求

安装使用的 Node 版本、模块格式（只发 ESM）与浏览器硬底线见[版本与兼容性政策 · 支持面](./guide/versioning#支持面)。低于浏览器硬底线时组件不会降级，而是没有样式，上线前先核对目标用户的浏览器。

## 在入口接入

三端的入口文件都只做两件事：引一次样式，按需注册组件。

::: code-group

```ts [Vue · main.ts]
import { createApp } from "vue";
import App from "./App.vue";

// 皮肤入口自带层序声明与令牌，只引这一行
import "@xihan-ui/styles";

createApp(App).mount("#app");
```

```tsx [React · main.tsx]
import { createRoot } from "react-dom/client";
import { App } from "./App";

// 皮肤入口自带层序声明与令牌，只引这一行
import "@xihan-ui/styles";

createRoot(document.getElementById("root")!).render(<App />);
```

```ts [Web Components · main.ts]
import { defineXhElements } from "@xihan-ui/web-components/define";

// 皮肤入口自带层序声明与令牌，只引这一行
import "@xihan-ui/styles";

// 注册全部 xh-* 元素。主入口 import 本身不注册，必须显式调用这一行
defineXhElements();
```

:::

TypeScript 开着 `noUncheckedSideEffectImports` 时（Vite 脚手架的 TypeScript 模板缺省开着），只带副作用的 `import "@xihan-ui/styles"` 也要能解析到模块声明，否则类型检查报 TS2882。在项目的类型声明文件里补一行 `declare module "@xihan-ui/styles";`，见[常见问题](./faq#typescript-报-ts2882-找不到样式模块)。

### Vue

组件按需从主入口取，不需要注册插件（也可以自动引入或全量注册，见 [Vue 适配器 · 注册方式](./adapters/vue#注册方式)）：

```vue
<script setup lang="ts">
import { XhDialogContent, XhDialogRoot, XhDialogTitle, XhDialogTrigger } from "@xihan-ui/vue";
</script>
```

包声明了 `sideEffects: false`，打包器会移除未使用的组件。库包不提供每个组件独立的子路径导出，按需引入依靠 tree-shaking。

### Nuxt

装上同样的 `@xihan-ui/vue` 与 `@xihan-ui/styles`，在 `nuxt.config.ts` 里加一个模块，上面的皮肤引入、视觉环境控制器与组件 import 都不必写：

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@xihan-ui/vue/nuxt"],
});
```

模块做三件事：模板里直接写 `<XhButton>` 即按名字从主入口导入；注入皮肤（缺省有层的 `@xihan-ui/styles`，宿主带无层 reset 时在 `xihanUI` 配置里写 `styles: "unlayered"`，自己管样式时写 `false`）；在服务端把视觉环境渲染到 `<html>` 上，并在首帧前读回读者存过的偏好。选项与 `$xhVisual` 的用法见 [Vue 适配器 · Nuxt](./adapters/vue#nuxt)。

### React

组件按名称从主入口取，没有必须安装的 provider：

```tsx
import { XhDialogContent, XhDialogRoot, XhDialogTitle, XhDialogTrigger } from "@xihan-ui/react";
```

只支持 React 19。受控与非受控、函数式 children、服务端组件里怎么用，见 [React 适配器](./adapters/react)。

### Web Components

注册之后在 HTML 中直接写标签。结构由作者编写，用 `data-xh-part` 标出角色节点：

```html
<xh-button variant="solid">
  <button data-xh-part="root">提交</button>
</xh-button>
```

只用到几个元素时可以逐个注册，没用到的元素类随 tree-shaking 去掉：

```ts
import { defineXhElement, XhButtonElement, XhDialogElement } from "@xihan-ui/web-components/define";

defineXhElement("xh-button", XhButtonElement);
defineXhElement("xh-dialog", XhDialogElement);
```

同标签被两个版本注册会直接抛错，不会静默覆盖。详见 [Web Components 适配器](./adapters/web-components)。

### 中文文案与全局配置

组件的内建文案（关闭按钮的读屏名称、分页的翻页说明等）默认为英文；日期时间类组件另接受 `locale`，未提供时跟随浏览器语言，读取失败时使用 `en-US`。要整体切成中文，把内建的 `zhCN` 语言包交给全局配置一次，文案与 `locale` 一起切换，不需要逐实例传 `translations`：

::: code-group

```ts [Vue]
// 应用根组件的 <script setup> 中
import { provideXhConfig } from "@xihan-ui/vue";
import { zhCN } from "@xihan-ui/vue/locale";

provideXhConfig(zhCN);
```

```tsx [React]
import { XhConfigProvider } from "@xihan-ui/react";
import { zhCN } from "@xihan-ui/react/locale";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <XhConfigProvider config={zhCN}>
    <App />
  </XhConfigProvider>,
);
```

```ts [Web Components]
// 注册元素之后调用一次
import { setXhConfig } from "@xihan-ui/web-components";
import { zhCN } from "@xihan-ui/web-components/locale";

setXhConfig(zhCN);
```

:::

全局配置还能统一尺寸档、浮层落点、组件级缺省等，见[全局配置](./runtime/config)；个别说法的覆盖见[国际化](./guide/i18n)。文档站的示例是孤立片段，因此逐个传入 `translations`，真实应用不应如此。

### 明暗与品牌

明暗、品牌、密度等八轴视觉环境由 `@xihan-ui/tokens/runtime` 的 `createVisualEnvironmentController` 写到 `<html>` 上，应用入口建一台即可：

```ts
import { createVisualEnvironmentController } from "@xihan-ui/tokens/runtime";

const visual = createVisualEnvironmentController();
visual.setPreference({ mode: "dark" });
```

持久化、品牌注册与订阅见[设计令牌与主题 · 八轴视觉环境运行时](./guide/theme#八轴视觉环境运行时)。

## 样式的三种接法

`@xihan-ui/styles` 的皮肤是纯 CSS，不需要任何 JS 运行时；包依赖 `@xihan-ui/tokens`，另带两个 JS 入口：Vite 插件 `@xihan-ui/styles/vite` 与组件令牌名类型 `@xihan-ui/styles/component-tokens`。层与层序是什么见[概念 · CSS 层叠层](/concepts/cascade-layers)。

> 图：样式的三种接法：全量省心、按组件省体积、只要令牌换整套外观；宿主带无层 reset 时全量改用无层版

选择建议：

| 情况 | 选 | 理由 |
| --- | --- | --- |
| 没有明确的体积压力（多数应用、中后台） | 全量 | 一行引入，不会漏引，渲染与文档站一致 |
| 用 Vite，页面只用到少数组件，首屏体积敏感 | 按组件，交给 Vite 插件 | 插件按源码里写到的组件拼出全量入口的子集，排序与补齐都自动完成 |
| 不用 Vite 又要按组件 | 按组件，手引单皮肤 | 能省体积，但排序与公共层要自己管，务必开漏引探测 |
| 已有设计系统，要整套替换外观 | 只要令牌 | 组件只写属性，外观完全由你的 CSS 决定 |
| 宿主带无层的 reset 或 normalize | 全量的无层版 | 见下文[宿主有无层 reset 时改用无层版](#宿主有无层-reset-时改用无层版) |

### 全量引入

令牌 + 层序 + reset + 全部组件皮肤：

```ts
import "@xihan-ui/styles";
```

主入口 `index.css` 是一份生成的扁平文件：Action Control / Field Chrome / Collection Item / Swatch 等家族配方与共享关键帧在 focus / label / description / pointer 四份公共层之后只内联一次、排在一切组件皮肤之前，各皮肤随后按源序内联、去掉自带的家族 `@import`。除令牌那一条外没有 `@import`，任何打包器都不会把家族复制几十份。

发布的样式文件都已去掉注释、压掉空白（`index.css` 约 1.6 MB）；带注释的源文件只在仓库里，不随包发布。全量是全部皮肤加令牌，压缩后约 180 kB gzip（brotli 约 120 kB，打包器与压缩档位不同结果略有出入，只作量级参考）；`pnpm size` 里 `styles/index.css` 一项把它限制在 197 kB gzip 以内，超出时 CI 不通过。

另有一份可选的 `@xihan-ui/styles/global.css`：组件自己不定字体、照常继承宿主，引入它后页面根取库的缺省无衬线字体栈。它放在最低的 `xihan.reset` 层，宿主自己写的字体照样压得住。

### 按组件引入

layers.css 与 tokens.css 各自带完整层序声明，先引入任一即可；组件皮肤不能排在它们之前。每份单皮肤文件头自带它所属家族的 `@import '../family/*.css'`，单独引入时家族在场。reset 与四份公共层（聚焦环、字段标签、说明文字、指针反馈）不随皮肤引入，要自己引：漏了 `focus.css`，键盘聚焦时只剩浏览器缺省的那圈。用 Vite 的项目可以交给下文的插件自动完成。

```ts
import "@xihan-ui/styles/layers.css";
import "@xihan-ui/tokens/tokens.css";
import "@xihan-ui/styles/reset.css";
import "@xihan-ui/styles/focus.css";
import "@xihan-ui/styles/label.css";
import "@xihan-ui/styles/description.css";
import "@xihan-ui/styles/pointer.css";
import "@xihan-ui/styles/button.css";
import "@xihan-ui/styles/dialog.css";
```

::: warning 手引单皮肤需要注意三点
1. 漏引默认是静默的。少引一份皮肤时，该组件的 `data-scope` / `data-part` 照常存在、其他皮肤也已加载，只有它渲染为没有内边距、没有底色的裸元素。开发模式下开启下文的探测器可以发现。组件内部借用的组件（分页里的每页条数下拉、日期选择器里的日历）也要各引一份。
2. 顺序按 `index.css` 里各皮肤段的相对顺序。同一个 `@layer xihan.components` 内，等特异性的规则由源序决定。自行排序（按字母、按目录读取序）当前可能看不出差别，将来增加跨组件规则后会与全量引入的渲染不同。需要按需引入时，按仓库里 [`ui/packages/design/styles/index.css`](https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/index.css) 中 `/* styles/xxx.css */` 段标记的顺序过滤，不自行排序（发布的样式已压缩，不带注释与段标记）。
3. 混用多份单皮肤时，每份都各带一份家族 `@import`。打包器对同一 URL 的 `@import` 去重（Vite 默认的 postcss 路径会去重）时没有代价；不去重的内联器（例如 `@tailwindcss/vite` 自带的那条）会把家族复制多份，产物随之翻倍，而且后出现的副本会排在前面的皮肤之后。家族的关键覆盖点已按特指度而非源序设计，但多份副本仍是纯浪费——引入的皮肤超过几份时改用主入口或下文的插件。
:::

### 按用到的组件自动注入

用 Vite 的项目，按组件引入的排序与漏引都可以交给 `@xihan-ui/styles/vite`。插件扫描源码里写到的组件（`XhButton`、`XhSelectRoot` 这类导出名与 `<xh-button>` 这类标签都认），注入层序、令牌、reset、公共层、家族配方与这些组件的皮肤；组件内部借来的组件（分页里的每页条数下拉、日期选择器里的日历）一并补上。先后取自全量入口，注入的就是 `index.css` 的子集，渲染与全量引入一致。

```ts
// vite.config.ts
import { XiHanUIStyles } from "@xihan-ui/styles/vite";

export default defineConfig({
  plugins: [vue(), XiHanUIStyles()],
});
```

```ts
// 应用入口：代替 import "@xihan-ui/styles"
import "virtual:xihan-ui/styles";
```

| 选项 | 默认值 | 作用 |
| --- | --- | --- |
| `scan` | `["index.html", "src"]` | 扫描哪些文件或目录，相对 Vite 的 `root`；跳过 `node_modules`、`dist` 与点开头的目录 |
| `extensions` | `.vue` `.ts` `.tsx` `.js` `.jsx` `.mjs` `.mts` `.html` `.md` `.svelte` `.astro` | 扫哪些扩展名的文件 |
| `include` | `[]` | 另外注入的组件（短横线写法，如 `"dialog"`）：组件写在扫描范围之外、由别的包渲染时在这里补 |
| `exclude` | `[]` | 不注入的组件，即使源码里写到了 |
| `skinCheck` | `true` | 开发态（`vite` 开发服务器）挂漏引探测：页面上出现了没注入皮肤的组件，控制台报一条并给出补法；构建产物里不带 |

几点说明：

- 扫描的是磁盘上的文件，不是模块图：开发服务器里增删、修改扫描范围内的文件，注入的样式随之热更新。
- 多认几个组件（注释里提到、字符串里带着）只是多注入一点样式，不会出错。
- 注入的是有层的一份，宿主带无层 reset 时改用全量的 `index.unlayered.css`。
- 需要样式文本本身（塞进 Shadow DOM 或 iframe）时引 `virtual:xihan-ui/styles.css?inline`，交给 Vite 的 CSS 管线处理。
- TypeScript 开了 `noUncheckedSideEffectImports` 时，给 `virtual:xihan-ui/styles` 补一条 `declare module "virtual:xihan-ui/styles";`。
- 同一入口另导出 `composeStyles`、`scopesIn` 与 `readStyleManifest`，供自己写构建脚本时按组件名拼样式。

### 只引入令牌

```ts
import "@xihan-ui/tokens/tokens.css";
```

tokens.css 自带完整的层序声明，自行编写的皮肤直接写进 `@layer xihan.overrides` 即可。组件不依赖默认皮肤，只向 DOM 写入 `data-scope` / `data-part` / `data-state` 等属性，样式完全由使用者决定。参见[皮肤与样式分层](./guide/styling)。

令牌的机读形式也可直接使用，用于生成 Figma 变量、Tailwind 主题或其他产物：

```ts
import tokens from "@xihan-ui/tokens/tokens.json" with { type: "json" };
// { "--xh-color-brand-500": "oklch(0.632 0.209 277)", ... }
```

### 开发模式下查漏引

不用 Vite 插件、手引单皮肤时，用 `@xihan-ui/core/skin-check` 的探测器查漏引（项目里要能直接 import `@xihan-ui/core`，见上文[选择要装的包](#选择要装的包)）。每份组件皮肤在自己的 `[data-scope='X']` 上写入一个 `--xh-X-skin` 标记。`startSkinCheck()` 扫描页面上出现过的每个 scope，取不到标记即说明该 CSS 未加载：

```ts
if (import.meta.env.DEV) {
  const { startSkinCheck } = await import("@xihan-ui/core/skin-check");
  startSkinCheck();
}
```

报告到[诊断通道](./guide/diagnostics)，代码为 `styles.missing-skin`：

```
[xh:button] [styles] button 的皮肤没引：import '@xihan-ui/styles/button.css'，或改引全量的 '@xihan-ui/styles' (styles.missing-skin)
```

每个 scope 只探测一次（探测需要读取计算样式，逐实例探测会触发强制样式重算），用 `MutationObserver` 接收后续进入的节点，返回值是停止函数。全量引入时开启它没有额外输出。

传入 `root` 时，元素类型判断、计算样式和 MutationObserver 全部取自该 root 所属的 Window，因此 iframe 中的按需皮肤可以独立检查；即使顶层没有 DOM globals，有效的显式 root 仍可工作。显式 root 没有活动 Window，或所属 Window 不提供 MutationObserver 时会直接抛错，不会只扫一次后静默停止持续检查。SSR 中不传 root 仍返回空停止函数。

## 宿主有无层 reset 时改用无层版

默认的 `index.css` 把全部皮肤包在 `@layer xihan.*` 内。CSS 级联有一条容易忽略的规则：无层声明胜过任何有层声明，与特异性无关。因此宿主应用只要带一条无层的 reset 或 normalize，例如

```css
button { padding: 0; background-color: transparent; }
```

它就会覆盖皮肤中所有 `[data-scope='button'][data-part='root']` 的对应声明，即便后者特异性更高。表现是组件渲染为没有内边距、没有底色的裸元素。Tailwind v3 的 preflight、normalize.css，以及多数文档站 / 脚手架自带的重置都是无层的，都会触发这一问题。

判断方法：组件的 `data-scope` / `data-part` 属性都存在、皮肤 CSS 已加载，但盒模型相关的属性全部未生效。

包内为此额外提供一份移除层壳的 `index.unlayered.css`，内容与 `index.css` 完全一致（家族同样只内联一次、排在皮肤之前），由构建脚本从同一份源序生成：

```ts
// 宿主带无层 reset 时用这份，规则改按特异性竞争
// 皮肤选择器至少是 [data-scope][data-part]（0,2,0），稳压 button（0,0,1）
import "@xihan-ui/styles/index.unlayered.css";
```

两份的选择：

| 情况 | 使用 | 覆盖皮肤的方式 |
| --- | --- | --- |
| 自己的样式也都在 `@layer` 内（如 Tailwind v4） | `index.css` | 写进 `@layer xihan.overrides`，或任何排在 `xihan` 之后的层 |
| 宿主带无层 reset / normalize | `index.unlayered.css` | 使用不低于 `[data-scope][data-part]` 的特异性 |

无层版本里库自己的 reset 层（`box-sizing`、表单控件的 `font: inherit`、浮层落位前的 `visibility: hidden` 等）特指度是 (0,0,0)，宿主的元素选择器（`button { font-family: … }` 这类 (0,0,1)）会压过它。这只影响 reset 本身：Action Control / Field Chrome 等家族配方与组件皮肤自己声明的 `font-size`、`line-height` 不受影响，宿主 reset 需要与库一致时把同样的声明写成 `inherit` 即可。取舍见[皮肤与样式分层](./guide/styling#reset-只作用于库节点)。

使用 `index.css` 时，覆盖位置是现成的：

```css
@layer xihan.overrides {
  [data-scope='button'][data-part='root'] { border-radius: 0; }
}
```

转换是单向的：`@import url('...') layer(x)` 可以给无层样式套一层，但无法给已层化的样式脱层，因此无层产物由库提供。与 Tailwind v4 这类自带层的工具同用时，层序怎么排见[常见问题 · 与 Tailwind CSS 共存](./faq#与-tailwind-css-共存)。

本文档站用的就是无层版（VitePress 自带无层的 `button` 重置），层序在本站示例里不成立，见[皮肤与样式分层 · 层序](./guide/styling#层序)。

## 服务端渲染

要点如下，完整做法见[服务端渲染](/practice/ssr)：

- 视觉环境运行时在 `document` / `window` 缺席时自动进入 SSR 分支：不读媒体查询、不写 DOM，使用八轴基线。要避免首屏闪烁，在服务端把 `data-theme` / `data-brand` / `data-density` / `data-contrast` / `data-motion` / `data-transparency` / `data-material` / `dir` 八个属性直接渲染到 `<html>` 上。Nuxt 项目由 [Nuxt 模块](./adapters/vue#nuxt)代劳。
- 自定义品牌在服务端没有文档可注入，`registerBrand` 会抛错；改用 `brandScaleCss(id, 种子色)` 生成取值块，随首屏 HTML 下发。
- 组件 id 两端一致，不会因 id 造成 hydration 不匹配；Vue、React 的细节见[三端共同约定 · 服务端渲染](./adapters/#服务端渲染)。
- 自定义元素在 JS 到达之前不会升级。`@xihan-ui/styles` 中的 `not-defined.css` 处理这段窗口：用 `:not(:defined)` 选中作者编写的 `data-xh-part`，先把浮层族的 `content` / `positioner` / `backdrop` / `viewport` 收起，避免内容以裸文本出现在页面流中被读屏和搜索引擎视为正文。

## 链接进现有项目

跟随仓库最新改动时，先在 XiHan.UI 仓库中构建：

```bash
cd XiHan.UI/ui && pnpm build
```

再在项目中用 `link:` 协议指向它（pnpm 写法，路径按实际填写）：

```json
{
  "dependencies": {
    "@xihan-ui/vue": "link:../XiHan.UI/ui/packages/adapters/vue",
    "@xihan-ui/styles": "link:../XiHan.UI/ui/packages/design/styles",
    "@xihan-ui/tokens": "link:../XiHan.UI/ui/packages/design/tokens"
  }
}
```

`@xihan-ui/vue` 会通过 `dependencies` 一并引入引擎侧的包，这些包不需要单独链接。`vue` 本身是它的 peer 依赖，由项目提供。链接读的是各包的 `dist`，库源码改动后要重新构建才会生效。

## 下一步

- [快速上手](./quickstart)：四种写法的最小示例
- [小型项目：一页跑起来](/practice/small-project)：从空项目搭出一个完整页面
- [大型项目的组织](/practice/large-project)：按需引入、主题与工程分层
- [包与依赖关系](./npm-package-dependency)：各包的依赖关系
