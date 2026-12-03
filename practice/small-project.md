来源：https://ui.docs.xihanfun.com/practice/small-project

# 小型项目：一页跑起来

这一页从空目录开始，做一个「订阅周报」页面：填称呼和邮箱，提交前校验，校验通过弹出确认对话框，确认后弹一条轻提示；页头有一个深色开关，刷新后仍记得读者的选择。整页用到表单、开关、对话框和通知四样东西，覆盖一个小项目最常碰到的接入点：装包、引皮肤、全局中文、明暗切换。

主线写 Vue，React 与 Web Components 的不同之处放在代码组的另外两个标签里。照着做完大约半小时。

> 图：从空目录到能跑的页面：前五步各写一处，最后一步才是页面本身

## 建项目

用 [Vite](https://cn.vite.dev/guide/) 的脚手架建一个空项目。Vite 是开发服务器加打包器，开发时按需编译、改了即刷新，构建时出一份可以直接部署的静态目录；小项目用它省掉全部构建配置。

::: code-group

```bash [Vue]
pnpm create vite weekly --template vue-ts
cd weekly
pnpm install
```

```bash [React]
pnpm create vite weekly --template react-ts
cd weekly
pnpm install
```

```bash [Web Components]
pnpm create vite weekly --template vanilla
cd weekly
pnpm install
```

:::

自定义元素不依赖框架，选不带框架的 `vanilla` 模板即可。下文的自定义元素示例写成普通 JavaScript，省得为元素的属性和事件补类型。

## 装包

::: code-group

```bash [Vue]
pnpm add @xihan-ui/vue @xihan-ui/styles @xihan-ui/tokens
```

```bash [React]
pnpm add @xihan-ui/react @xihan-ui/styles @xihan-ui/tokens
```

```bash [Web Components]
pnpm add @xihan-ui/web-components @xihan-ui/styles @xihan-ui/tokens
```

:::

| 包 | 这一页用它做什么 |
| --- | --- |
| 适配器（`@xihan-ui/vue` 等） | 组件、全局配置的出口、语言包（`/locale` 子入口）、命令式的通知服务 |
| `@xihan-ui/styles` | 令牌、层序与全部组件皮肤 |
| `@xihan-ui/tokens` | 视觉环境控制器（`@xihan-ui/tokens/runtime`），管明暗 |

`@xihan-ui/tokens` 虽然已经随适配器间接装上，代码里要直接 import 它就得写进自己的依赖：pnpm 默认不把间接依赖放到项目根下，没写进 `package.json` 的包解析不到。各包怎么选见[安装与接入 · 选择要装的包](../installation#选择要装的包)。

## 引入皮肤

组件只往 DOM 上写 `data-scope` / `data-part` / `data-state` 这些属性，外观全由皮肤给。小项目一行引齐：

::: code-group

```ts [Vue]
// src/main.ts
import { createApp } from "vue";
import App from "./App.vue";

// 令牌、层序、reset 与全部组件皮肤，一行引齐
import "@xihan-ui/styles";
import "./app.css";

createApp(App).mount("#app");
```

```tsx [React]
// src/main.tsx
import { createRoot } from "react-dom/client";
import { App } from "./App";

import "@xihan-ui/styles";
import "./app.css";

createRoot(document.getElementById("root")!).render(<App />);
```

```js [Web Components]
// src/main.js 的开头，完整内容见下文「页面」
import "@xihan-ui/styles";
import "./app.css";
```

:::

脚手架生成的 `style.css`、示例组件可以删掉，换成自己的 `app.css`：

```css
/* src/app.css */
body {
  margin: 0;
  background: var(--xh-bg-canvas);
  color: var(--xh-fg-default);
  font-family: var(--xh-font-family-sans);
}

.page {
  display: grid;
  gap: var(--xh-space-4);
  max-inline-size: 28rem;
  margin-inline: auto;
  padding: var(--xh-space-6) var(--xh-space-4);
}

.page__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
```

页面自己的样式也读 `--xh-*` 令牌：切到深色时，令牌的取值整套换掉，页面底色与文字跟着组件一起变，不用另写一份深色样式。

::: warning TypeScript 报 TS2882
脚手架装的 TypeScript 6 缺省开着 `noUncheckedSideEffectImports`，只带副作用的 `import "@xihan-ui/styles"` 也要求解析到一个模块声明，否则 `vue-tsc -b` / `tsc -b` 报 TS2882。补一个声明文件：

```ts
// src/env.d.ts
declare module "@xihan-ui/styles";
```

`./app.css` 这类相对路径的样式不受影响，`vite/client` 的类型里已经声明了 `*.css`。
:::

全量引入最省事，代价是皮肤全部打进产物。页面多起来以后按用到的组件注入，见[大型项目的组织 · 按需引入](./large-project#按需引入)。

## 全局中文

组件的内建文案（关闭按钮的读屏名、校验与分页说明等）缺省是英文。把内建的 `zhCN` 语言包交给全局配置一次，整个应用都换成中文，不必逐个组件传 `translations`：

::: code-group

```ts [Vue]
// App.vue 的 <script setup> 里：子树中的组件都取得到
import { provideXhConfig } from "@xihan-ui/vue";
import { zhCN } from "@xihan-ui/vue/locale";

provideXhConfig(zhCN);
```

```tsx [React]
// 用 Provider 包住整棵页面树
import type { ReactNode } from "react";
import { XhConfigProvider } from "@xihan-ui/react";
import { zhCN } from "@xihan-ui/react/locale";

export function Root({ children }: { children: ReactNode }) {
  return <XhConfigProvider config={zhCN}>{children}</XhConfigProvider>;
}
```

```js [Web Components]
// 注册元素之后调用一次，管整页
import { setXhConfig } from "@xihan-ui/web-components";
import { zhCN } from "@xihan-ui/web-components/locale";

setXhConfig(zhCN);
```

:::

通知、对话框这类命令式服务自带宿主，不在组件树里，Vue 与 React 侧要把同一份语言包经 `config` 交给服务；自定义元素侧的服务按 `setXhConfig` 取，不用另传。语言包的组成与运行期切换见[国际化](../guide/i18n)与[全局配置 · 运行期切语言](../runtime/config#运行期切语言)。

## 明暗开关

明暗、品牌、密度等八条轴由视觉环境控制器写到 `<html>` 上，整个应用只建一台。单独放一个文件，页面里谁要用就 import：

```ts
// src/visual.ts（自定义元素那一端写成 src/visual.js，内容相同）
import { createVisualEnvironmentController } from "@xihan-ui/tokens/runtime";

export const visual = createVisualEnvironmentController({
  root: document.documentElement,
  // 读者的选择存进 localStorage，刷新后还是那一套
  storageKey: "weekly-visual",
  // 开了 storageKey 就必须给：隐私模式、配额不足时存不上，这里知道
  onStorageError: detail => console.warn("视觉偏好没存上", detail),
});
```

开关读 `visual.getState().mode`、写 `visual.setPreference({ mode })`，再用 `subscribe` 跟上别处的改动。控制器另有 `initial` 选项给初始偏好，但写进 `initial` 的轴会压过读者存过的值：要让读者的选择生效，`mode` 不要写进 `initial`。八条轴与持久化的细节见[设计令牌与主题 · 八轴视觉环境运行时](../guide/theme#八轴视觉环境运行时)。

## 页面

表单用整表校验：`validate` 收到全部字段的值，返回「字段名 → 错误文案」，空串表示这一项没错；全部通过才触发提交。提交时记下邮箱、打开确认对话框；对话框的确认钮触发轻提示。

::: code-group

```vue [Vue]
<!-- src/App.vue -->
<script setup lang="ts">
import {
  createNotificationService,
  provideXhConfig,
  XhDialogRoot,
  XhFieldControl,
  XhFieldErrorText,
  XhFieldLabel,
  XhFieldRoot,
  XhFormFieldGroup,
  XhFormRoot,
  XhFormSubmitTrigger,
  XhSwitch,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { zhCN } from "@xihan-ui/vue/locale";
import { onBeforeUnmount, ref } from "vue";
import { visual } from "./visual";

provideXhConfig(zhCN);

// 轻提示服务自带宿主，不在组件树里，语言包单独交给它
const toast = createNotificationService({ preset: "toast", config: zhCN });

const dark = ref(visual.getState().mode === "dark");
const stop = visual.subscribe((state) => {
  dark.value = state.mode === "dark";
});
function setDark(checked: boolean) {
  visual.setPreference({ mode: checked ? "dark" : "light" });
}

const confirmOpen = ref(false);
const email = ref("");

function validate(values: Record<string, unknown>) {
  return {
    name: String(values.name ?? "").trim() ? "" : "请填写称呼",
    email: String(values.email ?? "").includes("@") ? "" : "邮箱要带一个 @",
  };
}

// 校验通过才会走到这里
function onSubmit(details: { values: Record<string, unknown> }) {
  email.value = String(details.values.email);
  confirmOpen.value = true;
}

function subscribe() {
  toast.success("订阅成功", { description: `周报会发到 ${email.value}` });
}

onBeforeUnmount(() => {
  stop();
  toast.dispose();
});
</script>

<template>
  <main class="page">
    <header class="page__header">
      <h1>订阅周报</h1>
      <XhSwitch :checked="dark" @update:checked="setDark">深色</XhSwitch>
    </header>

    <XhFormRoot :default-values="{ name: '', email: '' }" :validate="validate" @submit="onSubmit">
      <XhFormFieldGroup v-slot="{ error }" name="name">
        <XhFieldRoot required>
          <XhFieldLabel>称呼</XhFieldLabel>
          <XhFieldControl>
            <XhTextFieldRoot placeholder="怎么称呼你" />
          </XhFieldControl>
          <XhFieldErrorText>{{ error }}</XhFieldErrorText>
        </XhFieldRoot>
      </XhFormFieldGroup>

      <XhFormFieldGroup v-slot="{ error }" name="email">
        <XhFieldRoot required>
          <XhFieldLabel>邮箱</XhFieldLabel>
          <XhFieldControl>
            <XhTextFieldRoot type="email" placeholder="you@example.com" clearable />
          </XhFieldControl>
          <XhFieldErrorText>{{ error }}</XhFieldErrorText>
        </XhFieldRoot>
      </XhFormFieldGroup>

      <XhFormSubmitTrigger>订阅</XhFormSubmitTrigger>
    </XhFormRoot>

    <XhDialogRoot
      v-model:open="confirmOpen"
      title="确认订阅"
      :description="`每周一发到 ${email}，随时可以退订。`"
      confirm-text="订阅"
      cancel-text="再想想"
      @confirm="subscribe"
    />
  </main>
</template>
```

```tsx [React]
// src/App.tsx
import {
  createNotificationService,
  XhConfigProvider,
  XhDialogRoot,
  XhFieldControl,
  XhFieldErrorText,
  XhFieldLabel,
  XhFieldRoot,
  XhFormFieldGroup,
  XhFormRoot,
  XhFormSubmitTrigger,
  XhSwitch,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { zhCN } from "@xihan-ui/react/locale";
import { useState, useSyncExternalStore } from "react";
import { visual } from "./visual";

// 服务自带宿主，建一次，模块里随处可调
const toast = createNotificationService({ preset: "toast", config: zhCN });

function validate(values: Record<string, unknown>) {
  return {
    name: String(values.name ?? "").trim() ? "" : "请填写称呼",
    email: String(values.email ?? "").includes("@") ? "" : "邮箱要带一个 @",
  };
}

export function App() {
  // 视觉环境是组件树外的状态，用 useSyncExternalStore 订阅
  const mode = useSyncExternalStore(visual.subscribe, () => visual.getState().mode);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [email, setEmail] = useState("");

  return (
    <XhConfigProvider config={zhCN}>
      <main className="page">
        <header className="page__header">
          <h1>订阅周报</h1>
          <XhSwitch
            checked={mode === "dark"}
            onCheckedChange={({ checked }) => visual.setPreference({ mode: checked ? "dark" : "light" })}
          >
            深色
          </XhSwitch>
        </header>

        <XhFormRoot
          defaultValues={{ name: "", email: "" }}
          validate={validate}
          onSubmit={({ values }) => {
            setEmail(String(values.email));
            setConfirmOpen(true);
          }}
        >
          <XhFormFieldGroup name="name">
            {({ error }) => (
              <XhFieldRoot required>
                <XhFieldLabel>称呼</XhFieldLabel>
                <XhFieldControl>
                  <XhTextFieldRoot placeholder="怎么称呼你" />
                </XhFieldControl>
                <XhFieldErrorText>{error}</XhFieldErrorText>
              </XhFieldRoot>
            )}
          </XhFormFieldGroup>

          <XhFormFieldGroup name="email">
            {({ error }) => (
              <XhFieldRoot required>
                <XhFieldLabel>邮箱</XhFieldLabel>
                <XhFieldControl>
                  <XhTextFieldRoot type="email" placeholder="you@example.com" clearable />
                </XhFieldControl>
                <XhFieldErrorText>{error}</XhFieldErrorText>
              </XhFieldRoot>
            )}
          </XhFormFieldGroup>

          <XhFormSubmitTrigger>订阅</XhFormSubmitTrigger>
        </XhFormRoot>

        <XhDialogRoot
          open={confirmOpen}
          onOpenChange={({ open }) => setConfirmOpen(open)}
          title="确认订阅"
          description={`每周一发到 ${email}，随时可以退订。`}
          confirmText="订阅"
          cancelText="再想想"
          onConfirm={() => {
            toast.success("订阅成功", { description: `周报会发到 ${email}` });
          }}
        />
      </main>
    </XhConfigProvider>
  );
}
```

```js [Web Components]
// src/main.js
import { setXhConfig } from "@xihan-ui/web-components";
import { defineXhElements } from "@xihan-ui/web-components/define";
import { zhCN } from "@xihan-ui/web-components/locale";
import { createNotificationService } from "@xihan-ui/web-components/services";
import { visual } from "./visual.js";
import "@xihan-ui/styles";
import "./app.css";

defineXhElements();
setXhConfig(zhCN);

// 自定义元素侧的服务按 setXhConfig 取语言，不另传 config
const toast = createNotificationService({ preset: "toast" });

// 明暗开关：属性与事件都在元素上
const dark = document.querySelector("#dark");
dark.checked = visual.getState().mode === "dark";
visual.subscribe((state) => {
  dark.checked = state.mode === "dark";
});
dark.addEventListener("checked-change", (event) => {
  visual.setPreference({ mode: event.detail.checked ? "dark" : "light" });
});

// 表单：初值与校验经 property 赋值，错误文案写回各字段的 error-text
const form = document.querySelector("#subscribe");
form.defaultValues = { name: "", email: "" };
form.validate = values => ({
  name: String(values.name ?? "").trim() ? "" : "请填写称呼",
  email: String(values.email ?? "").includes("@") ? "" : "邮箱要带一个 @",
});
form.addEventListener("errors-change", (event) => {
  for (const group of form.querySelectorAll("[data-xh-part='field-group']")) {
    group.querySelector("xh-field").errorText = event.detail.errors[group.getAttribute("name")] ?? "";
  }
});

// 提交 → 确认对话框 → 轻提示
const confirm = document.querySelector("#confirm");
let email = "";
form.addEventListener("submit", (event) => {
  email = String(event.detail.values.email);
  confirm.description = `每周一发到 ${email}，随时可以退订。`;
  confirm.open = true;
});
confirm.addEventListener("open-change", (event) => {
  confirm.open = event.detail.open;
});
confirm.addEventListener("confirm", () => {
  toast.success("订阅成功", { description: `周报会发到 ${email}` });
});
```

:::

自定义元素那一端的结构写在 `index.html` 里：开关与表单按部件声明（`data-xh-part`），字段与对话框用标准结构，只写属性不写内部节点。

```html
<!-- index.html 的 <body> -->
<main class="page">
  <header class="page__header">
    <h1>订阅周报</h1>
    <!-- label 包住按钮与文字，点文字也能切换 -->
    <xh-switch id="dark">
      <label data-xh-part="label">
        <button data-xh-part="root"><span data-xh-part="thumb"></span></button>
        <span data-xh-part="text">深色</span>
      </label>
    </xh-switch>
  </header>

  <xh-form id="subscribe">
    <form data-xh-part="root">
      <div data-xh-part="field-group" name="name">
        <xh-field label="称呼" error-text="" required>
          <xh-text-field slot="control" placeholder="怎么称呼你"></xh-text-field>
        </xh-field>
      </div>
      <div data-xh-part="field-group" name="email">
        <xh-field label="邮箱" error-text="" required>
          <xh-text-field slot="control" type="email" placeholder="you@example.com" clearable></xh-text-field>
        </xh-field>
      </div>
      <button data-xh-part="submit-trigger">订阅</button>
    </form>
  </xh-form>

  <!-- 不写触发器文字：开合全由 open 决定 -->
  <xh-dialog id="confirm" title-text="确认订阅" confirm-text="订阅" cancel-text="再想想"></xh-dialog>
</main>
<script type="module" src="/src/main.js"></script>
```

## 跑起来

```bash
pnpm dev
```

打开终端里给出的地址，逐条核对：

- 直接点「订阅」：两个字段下面出现错误文案，对话框不弹。
- 填好再点：对话框打开，说明里带着刚填的邮箱；对话框关闭钮的读屏名是「关闭」，说明语言包生效了。
- 点对话框里的「订阅」：弹出「订阅成功」的轻提示。
- 打开「深色」再刷新：页面仍是深色，开关仍是开着的。

`pnpm build` 出一份 `dist/` 静态目录，任何静态托管都能直接部署。

## 三端写法的差异

| 关注点 | Vue | React | Web Components |
| --- | --- | --- | --- |
| 全局中文 | `provideXhConfig(zhCN)` | `<XhConfigProvider config={zhCN}>` | `setXhConfig(zhCN)` |
| 服务的语言 | 创建时传 `config: zhCN` | 创建时传 `config: zhCN` | 跟 `setXhConfig` |
| 受控开合 | `v-model:open` | `open` + `onOpenChange` | 监听 `open-change` 写回 `open` |
| 字段的错误文案 | 作用域插槽 `v-slot="{ error }"` | 函数式 children `({ error }) => …` | 监听 `errors-change` 写 `errorText` |
| 订阅视觉环境 | `subscribe` 写进 `ref` | `useSyncExternalStore` | `subscribe` 直接改元素属性 |
| 对象与函数类输入 | prop | prop | property 赋值（`form.validate = …`），不写成 attribute |

差异都在「怎么接进各自的响应式」这一层，组件的行为、键盘与读屏完全一致：三端吃的是同一份 headless 状态机。为什么这样分层见[Headless 组件](/concepts/headless)，三端怎么选见[三端怎么选](/concepts/choosing-adapter)。

## 常见问题

::: details 页面渲染出来是没有样式的裸元素
先看入口是否 `import "@xihan-ui/styles"`。引了仍然是裸元素，多半是宿主带了无层的 reset（例如某些模板自带的 normalize）：无层声明压过一切有层声明。改引无层版，见[安装与接入 · 宿主有无层 reset 时改用无层版](../installation#宿主有无层-reset-时改用无层版)。
:::

::: details 改用按需注入以后轻提示没有样式
`@xihan-ui/styles/vite` 按源码里写到的组件名注入皮肤，只认 `Xh` 前缀的导出名与 `xh-` 前缀的标签；`createNotificationService` 两样都不是，轻提示的皮肤不会被注入。在插件选项里补上：`XiHanUIStyles({ include: ["notification"] })`。
:::

::: details 找不到模块 `@xihan-ui/tokens/runtime`
`@xihan-ui/tokens` 没写进自己的 `package.json`。pnpm 不把间接依赖放到项目根下，补装一次即可：`pnpm add @xihan-ui/tokens`。
:::

## 下一步

- 页面多了、团队大了：[大型项目的组织](./large-project)
- 要服务端渲染：[服务端渲染](./ssr)
- 换一套外观或包自己的组件：[二次开发](./extending)
