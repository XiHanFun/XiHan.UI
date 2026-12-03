来源：https://ui.docs.xihanfun.com/practice/ssr

# 服务端渲染

服务端渲染让首屏 HTML 在服务端就带上内容，脚本到达后再接管交互；概念、好处与代价见[客户端渲染与服务端渲染](/concepts/rendering)。这一页只讲本库在服务端渲染下要做的几件事：首帧主题不闪、自定义元素升级前不露裸文本、水合对得上，按 Nuxt、自建 Vue SSR、React 与 Web Components 分别给出做法。

> 图：一次请求从服务端到水合：服务端按基线写出八个属性，首帧脚本在第一帧之前换成读者的偏好，脚本到达后控制器接管

## 要解决的三件事

| 问题 | 原因 | 做法 |
| --- | --- | --- |
| 首帧明暗、品牌闪一下 | 服务端没有媒体查询和 localStorage，视觉环境只能按基线（浅色、缺省品牌）输出 | 服务端把八个视觉环境属性写到 `<html>` 上；读者的偏好由首帧脚本或服务端能读到的存储补上 |
| 自定义元素的浮层内容露成正文 | 元素在脚本到达之前不升级，`data-scope` / `data-part` 还没写上，皮肤选不中 | 引 `@xihan-ui/styles` 时一并带上的 `not-defined.css` 先收起浮层子树 |
| 水合对不上 | 服务端与客户端渲染出的结构或文本不同 | 组件 id 两端一致；按明暗、断点分支的内容放到挂载之后再渲染 |

## 首帧写在 `<html>` 上的属性

视觉环境控制器把八条轴投影成八个属性，写在根元素上：

```html
<html data-theme="light" data-brand="xihan" data-density="comfortable" data-contrast="default"
      data-motion="default" data-transparency="default" data-material="standard" dir="ltr">
```

服务端用 `createVisualEnvironmentController({ initial })` 建一台不带 `root` 的控制器（没有 `window` 时自动走服务端分支，不读媒体查询、不碰 DOM），再用 `toVisualEnvironmentAttrs(visual.getState())` 拿到这八个属性。`initial` 里没写的轴取基线：浅色、`xihan` 品牌、`comfortable` 密度、`ltr`，其余四轴为 `default` / `standard`。

两个补充：

- 只想跟随系统明暗、不想为此写脚本，把 `data-theme` 直接写成 `system`：令牌按 `prefers-color-scheme` 切换，不经任何脚本；之后客户端控制器接管时会把它改成解出的 `light` 或 `dark`。见[设计令牌与主题 · 不跑 JS 跟随系统明暗](../guide/theme#不跑-js-跟随系统明暗)。
- 自定义品牌在服务端不能 `registerBrand`（没有文档可注入，会抛错），改用 `brandScaleCss(id, 种子色)` 拿到取值块，放进首屏 HTML 的 `<style>`；`data-brand` 与 `data-theme` 要写在同一个元素上才换得动品牌。

## Nuxt

`@xihan-ui/vue/nuxt` 是 Nuxt 模块，一行接入：

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@xihan-ui/vue/nuxt"],
  xihanUI: {
    visualEnvironment: {
      storageKey: "my-app-visual",
      initial: { density: "compact" },
    },
  },
});
```

| 选项 | 缺省 | 作用 |
| --- | --- | --- |
| `components` | `true` | 组件自动注册：模板里直接写 `<XhButton>`，按用到的组件从主入口导入；应用自己登记过的同名组件优先 |
| `styles` | `"layered"` | 注入令牌与皮肤，排在应用样式之前；宿主带无层 reset 时写 `"unlayered"`，`false` 不注入 |
| `visualEnvironment` | `{}` | `{ storageKey, initial }`：服务端首帧主题与客户端控制器；`false` 交给应用自己管 |

选项写在 `xihanUI` 下，或写在模块元组的第二项（后者优先）；`styles` 与 `initial` 写错的值在构建时就报。

模块在服务端为每个请求建一台控制器，按 `initial` 解出八个属性写到 `<html>` 上，并在 head 里放一段首帧脚本：它在第一帧绘制之前读回 `storageKey` 下存过的偏好、合上 `initial`（`initial` 写了的轴压过存的值），再解出 `system` 轴，改写这八个属性。客户端插件随后建根控制器接管，经 `useNuxtApp().$xhVisual` 交给应用：

```vue
<script setup lang="ts">
const { $xhVisual } = useNuxtApp();

function toggleDark() {
  $xhVisual.setPreference({ mode: $xhVisual.getState().mode === "dark" ? "light" : "dark" });
}
</script>
```

服务端那一台的 `system` 轴取基线，按明暗分支渲染的内容放到 `onMounted` 之后，免得水合对不上。模块的完整说明见 [Vue 适配器 · Nuxt](../adapters/vue#nuxt)。

## 自建 Vue SSR

不用 Nuxt 时，三样东西自己接：服务端算出八个属性、head 里放首帧脚本、客户端建根控制器。首帧脚本的生成函数 `xihanUIFirstFrameScript` 由 `@xihan-ui/vue/nuxt` 导出，在 Nuxt 之外同样能用。

```ts
// src/visual-options.ts：服务端与客户端共用一份
export const visualOptions = {
  storageKey: "my-app-visual",
  initial: { density: "compact" },
} as const;
```

```ts
// src/entry-server.ts
import { createVisualEnvironmentController, toVisualEnvironmentAttrs } from "@xihan-ui/tokens/runtime";
import { xihanUIFirstFrameScript } from "@xihan-ui/vue/nuxt";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import App from "./App.vue";
import { visualOptions } from "./visual-options";

export async function render(): Promise<string> {
  const body = await renderToString(createSSRApp(App));

  // 每个请求一台：没有 window 时走服务端分支，按 initial 与基线解出八个属性
  const visual = createVisualEnvironmentController({ initial: visualOptions.initial });
  const attrs = Object.entries(toVisualEnvironmentAttrs(visual.getState()))
    .map(([name, value]) => `${name}="${value}"`)
    .join(" ");
  visual.dispose();

  return `<!doctype html>
<html lang="zh-CN" ${attrs}>
  <head>
    <meta charset="UTF-8">
    <script>${xihanUIFirstFrameScript(visualOptions)}</script>
    <link rel="stylesheet" href="/assets/index.css">
  </head>
  <body>
    <div id="app">${body}</div>
    <script type="module" src="/assets/entry-client.js"></script>
  </body>
</html>`;
}
```

```ts
// src/entry-client.ts
import { createVisualEnvironmentController } from "@xihan-ui/tokens/runtime";
import { createSSRApp } from "vue";
import App from "./App.vue";
import { visualOptions } from "./visual-options";
import "@xihan-ui/styles";

export const visual = createVisualEnvironmentController({
  root: document.documentElement,
  ...visualOptions,
  onStorageError: detail => console.warn("视觉偏好没存上", detail),
});

createSSRApp(App).mount("#app");
```

几点要领：

- 首帧脚本放在 head 里、样式表之前，同步执行；它出错时整段静默跳过，页面照常按服务端的属性显示。存的值读不出、解析失败或有一项不合法时整份不用，只按 `initial` 来，与控制器同一套校验。
- `initial` 里写 `brand` 时，交给控制器要包一层 `brandId(...)`，交给首帧脚本写品牌名字符串即可。
- 同一页面挂了几个 Vue 应用时，按 Vue 的要求给每个应用设不同的 `app.config.idPrefix`；组件 id 取自 [Vue 的 `useId`](https://cn.vuejs.org/api/composition-api-helpers.html#useid)，两端一致。
- 命令式服务需要 `document`，放到 `onMounted` 里或只在客户端执行的代码里创建。

## React 与服务端组件

用到客户端能力的模块（组件、hook、全局配置的 Provider、命令式服务）在产物里各自带 [`'use client'`](https://zh-hans.react.dev/reference/rsc/use-client)；服务端组件可以直接导入组件并渲染，传的 props 可序列化即可。语言包含函数式文案，Provider 要放进自己的客户端组件，语言包与 `mergeXhConfig` 本身不带指令，服务端也能读取：

```tsx
// app/providers.tsx
"use client";
import type { ReactNode } from "react";
import { XhConfigProvider } from "@xihan-ui/react";
import { zhCN } from "@xihan-ui/react/locale";

export function Providers({ children }: { children: ReactNode }) {
  return <XhConfigProvider config={zhCN}>{children}</XhConfigProvider>;
}
```

视觉环境的八个属性在根布局里渲染到 `<html>` 上。`@xihan-ui/tokens/runtime` 不是 React 模块，不带指令，服务端组件里可以直接调用：

```tsx
// app/layout.tsx（服务端组件）
import type { ReactNode } from "react";
import { createVisualEnvironmentController, toVisualEnvironmentAttrs } from "@xihan-ui/tokens/runtime";
import { Providers } from "./providers";

export default function RootLayout({ children }: { children: ReactNode }) {
  const visual = createVisualEnvironmentController({ initial: { density: "compact" } });
  const attrs = toVisualEnvironmentAttrs(visual.getState());
  visual.dispose();

  return (
    // data-theme 写成 system：没有脚本也跟随系统明暗
    <html lang="zh-CN" {...attrs} data-theme="system">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

客户端的根控制器在水合之后再建（放在客户端组件的 `useEffect` 里，或第一次用到时再建），它改写 `<html>` 上的属性不会与服务端输出对不上。读者手动选过的明暗要在首帧就生效，有两条路：

| 方案 | 首帧 | 代价 |
| --- | --- | --- |
| `<html>` 上写 `data-theme="system"` | 跟随系统，不闪 | 读者手选的明暗要等脚本接管后才换 |
| 偏好存进 Cookie，服务端读出来当 `initial` | 就是读者的那一套 | 每个请求都要读 Cookie，页面不能按同一份 HTML 整页缓存 |

React 与服务端组件的边界图示见 [React 适配器 · React Server Components](../adapters/react#react-server-components)。

## Web Components

结构由作者写在 HTML 里，服务端渲染时这份 HTML 原样输出，内容在脚本到达之前就在页面上，搜索引擎与读屏读得到。元素的注册只放在客户端：没有 `customElements` 的环境里 `defineXhElements()` 一个元素也不注册、也不报错，元素模块在 Node 里求值同样安全。

脚本到达之前，元素没有升级，浮层的面板、遮罩若不处理就会以裸文本出现在页面流里。`not-defined.css` 用 [`:not(:defined)`](https://developer.mozilla.org/zh-CN/docs/Web/CSS/:defined) 配合作者写的 `data-xh-part` 先把浮层族的 `backdrop` / `content` / `positioner` / `viewport` 收起，元素升级后由元素自己接管收起态。它已经包含在全量的 `@xihan-ui/styles`（有层、无层两份）与按需注入插件的输出里；手引单份皮肤时要自己引：

```ts
import "@xihan-ui/styles/layers.css";
import "@xihan-ui/styles/not-defined.css";
import "@xihan-ui/styles/dialog.css";
```

视觉环境的做法与上文相同：服务端把八个属性写到 `<html>` 上，客户端脚本里建根控制器。见[皮肤与样式分层 · 升级前的形态](../guide/styling#升级前的形态)。

## 水合注意事项

- 组件 id 两端一致：Vue 包装 `useId`，React 取自 `useId`，不会因 id 造成水合不匹配。
- 浮层经 Portal 搬到落点：服务端与水合那一帧就地渲染，挂载后再搬过去，水合不会认错节点。
- 服务端没有媒体查询与存储，控制器的状态是基线；按明暗、断点分支渲染的内容放到挂载之后。
- 命令式服务（通知、对话框、加载条）需要 `document`，在服务端调用会抛错。

## 相关

- [安装与接入 · 服务端渲染](../installation#服务端渲染)
- [三端共同约定 · 服务端渲染](../adapters/#服务端渲染)
- [设计令牌与主题](../guide/theme)
- [大型项目的组织](./large-project)
