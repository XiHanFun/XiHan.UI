来源：https://ui.docs.xihanfun.com/concepts/choosing-adapter

# 三端怎么选

XiHan.UI 的每个组件都有三种交付形态：Vue 组件、React 组件与原生自定义元素。三者跑同一台状态机、用同一份 `connect`，在 DOM 上产出完全相同的属性，所以选哪一端只取决于**你的页面由什么渲染**，不影响组件能做什么、长什么样。

## 三端是什么关系

三个适配器都是同一个[无头内核](/concepts/headless)的外壳：

- [Vue 适配器](/concepts/vue)把状态机接进 Vue 的响应式，交出组件、`v-model` 与作用域插槽。
- [React 适配器](/concepts/react)把状态机接进 React 的渲染，交出组件、受控 props 与函数式 children。
- [Web Components 适配器](/concepts/web-components)把状态机装进自定义元素，结构由作者写在 Light DOM 里。

跨适配器一致性测试逐帧比对三端的归一化 DOM 快照，差异即判失败。下面是同一个受控对话框的三种写法，切换框架看到的是同一个组件：

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
} from "@xihan-ui/vue";
import { ref } from "vue";

const open = ref(false);
</script>

<template>
  <XhButton variant="solid" @click="open = true">打开</XhButton>
  <span data-demo-output>当前：{{ open ? "展开" : "收起" }}</span>

  <XhDialogRoot v-model:open="open" :translations="{ close: '关闭' }">
    <XhDialogContent>
      <XhDialogTitle>受控对话框</XhDialogTitle>
      <XhDialogDescription>
        这里没有 trigger，开合完全由外面那颗按钮与 open 决定。
      </XhDialogDescription>
      <XhDialogCloseTrigger />
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [open, setOpen] = useState(false);

  return (
    <>
      <XhButton variant="solid" onClick={() => setOpen(true)}>打开</XhButton>
      <span data-demo-output>{`当前：${open ? "展开" : "收起"}`}</span>

      <XhDialogRoot
        open={open}
        onOpenChange={details => setOpen(details.open)}
        translations={{ close: "关闭" }}
      >
        <XhDialogContent>
          <XhDialogTitle>受控对话框</XhDialogTitle>
          <XhDialogDescription>
            这里没有 trigger，开合完全由外面那颗按钮与 open 决定。
          </XhDialogDescription>
          <XhDialogCloseTrigger />
        </XhDialogContent>
      </XhDialogRoot>
    </>
  );
}
```

```html
<xh-button variant="solid">
  <button data-xh-part="root" id="dialog-controlled-open">打开</button>
</xh-button>
<span data-demo-output>当前：<span id="dialog-controlled-state">收起</span></span>

<xh-dialog id="dialog-controlled" open="false">
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h2 data-xh-part="title">受控对话框</h2>
      <p data-xh-part="description">
        这里没有 trigger，开合完全由外面那颗按钮与 open 决定。
      </p>
      <button data-xh-part="close-trigger" aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>

<script type="module">
  // 开合状态存在宿主这一侧，组件只按 open 显示
  const dialog = document.getElementById("dialog-controlled");
  const opener = document.getElementById("dialog-controlled-open");
  const state = document.getElementById("dialog-controlled-state");

  function render(open) {
    dialog.open = open;
    state.textContent = open ? "展开" : "收起";
  }

  opener.addEventListener("click", () => render(true));
  dialog.addEventListener("open-change", (event) => render(event.detail.open));
</script>
```

## 决策图

按下面的顺序逐问，第一个答「是」的就是你的选择：

> 图：先看页面有没有框架、是否多框架共用，再看团队的主框架；其余情况都落到 Web Components

几个问题背后的考虑：

- **页面有没有前端框架。** CMS 正文、静态站点、服务端模板产出的页面只有 HTML，自定义元素是唯一不需要引入框架的选择。
- **是否多框架或微前端并存。** 同一套组件给几个技术栈不同的子应用用时，自定义元素写一份到处可用；各子应用也可以各用自己框架的适配器，只要共用同一份皮肤与令牌，外观就一致。
- **团队技术栈。** 单一框架的项目用该框架的适配器，写法最顺手、类型检查最完整。
- **是否要服务端渲染。** Vue 项目有 Nuxt 模块，React 项目可以在服务端组件里直接导入组件；自定义元素的 HTML 本身就能直出，行为等脚本到达后再接上。渲染方式的取舍见[客户端渲染与服务端渲染](/concepts/rendering)。

## 取舍表

| | Vue 适配器 | React 适配器 | Web Components |
| --- | --- | --- | --- |
| 宿主要求 | Vue 3 | React 19 | 任何能输出 HTML 的环境 |
| 写法 | 部件组件、`v-model:xxx`、作用域插槽 | 部件组件、受控 props、函数式 children | HTML 标签、`data-xh-part`、property 与 `CustomEvent` |
| 结构 | 组件渲染，`asChild` 换标签 | 组件渲染，`asChild` 换标签 | 作者手写，或只写宿主标签按标准结构生成 |
| 类型检查 | vue-tsc 检查 props、事件与插槽 | TypeScript 检查 props 与 children | 元素类有类型、CEM 给编辑器补全；HTML 里写错 attribute 不会报错，部件写错由运行期诊断报告 |
| 服务端渲染 | Nuxt 模块代劳，组件 id 两端一致 | 服务端组件可直接导入，客户端模块带 `'use client'` | 作者写的 HTML 原样直出；升级前靠 `not-defined.css` 收起浮层，交互要等脚本 |
| 自己写标签 | `useXxx()` 返回 `api`（`ComputedRef`） | `useXxx()` 返回 `api` | 用 `@xihan-ui/web-components/authoring` 写同形态的元素 |
| 全局配置 | `provideXhConfig` | `XhConfigProvider` | `setXhConfig` 与 `<xh-config>` |
| 代价 | 只能用在 Vue 应用里 | 只能用在 React 19 应用里 | 在框架里用时写法不如对应适配器顺手；数组、对象只能经 property 赋值 |

## 选择建议

- **Vue 3 项目**：用 Vue 适配器。要服务端渲染就用 Nuxt 并装 `@xihan-ui/vue/nuxt`。
- **React 19 项目**：用 React 适配器。Next.js App Router 里把带回调的部分收进少数客户端组件。
- **其他框架，或 React 19 以下的项目**：用自定义元素。它不依赖任何框架，事件按原生 `addEventListener` 监听即可。
- **CMS、静态站点、服务端模板**：用自定义元素，按需注册用到的元素，并引入 `@xihan-ui/styles`（其中含 `not-defined.css`）。
- **微前端**：子应用技术栈统一时用对应适配器；不统一时优先自定义元素，或各用各的适配器、共享皮肤。无论哪种，令牌与皮肤由基座应用引一次。
- **设计系统团队服务多条产品线**：令牌与皮肤集中维护，各产品线按自己的框架选适配器；组件行为、DOM 与外观三端一致，设计规范只需维护一份。

项目规模不同，组织方式也不同：小项目怎么一页跑起来见[项目实践 · 小型项目](/practice/small-project)，大型项目的分层与按需引入见[项目实践 · 大型项目的组织](/practice/large-project)。

## 三端在同一页面混用

三端可以同时出现在一个页面上：典型情况是 Vue 或 React 应用里嵌了一段 CMS 正文，正文里写着 `xh-*` 标签；或者微前端的几个子应用用了不同的适配器。

### 为什么能混用

- **DOM 属性一致。** 三端写出的 `data-scope`、`data-part`、`data-state` 与 ARIA 完全相同，同一份皮肤 CSS 同时命中三端的节点。
- **页面级资源按文档共享。** 层栈、焦点域、滚动锁、消解层、读屏播报这些按 Document 只能有一份的资源挂在 Document 上，页面上即使装了几份 `@xihan-ui/core` 也取到同一个实例；几套适配器打开的浮层叠在同一个层栈里，都落进 `body` 末尾同一个 `#xh-portal-root`。
- **诊断通道是全局的。** 三端的诊断走同一条通道，订阅一次就能收到全部，见[诊断通道](/guide/diagnostics)。

### 要注意什么

| 注意点 | 怎么做 |
| --- | --- |
| 令牌与皮肤只引一次 | 在基座或页面入口引一次 `@xihan-ui/styles`（或只引 `@xihan-ui/tokens/tokens.css`），子应用的包里不要各带一份：重复的皮肤让 CSS 体积翻倍 |
| 所有 `@xihan-ui/*` 同一个版本 | 全部库包锁步发版；适配器与 core 版本不一致时，开发模式下诊断通道报 `core.version-mismatch`。页面级资源按协议版本共享，版本混装可能各用各的层栈 |
| 视觉环境只建一台根控制器 | 在入口用 `@xihan-ui/tokens/runtime` 的 `createVisualEnvironmentController` 管 `<html>`，三端都按 `<html>` 上的 `data-theme` 等属性取值；不要再让各端的全局配置也去管 `<html>`，两台控制器会争同一组属性。局部区域用带 `parent` 的子控制器，见[主题与皮肤](/concepts/theming) |
| 全局配置各端各给一份 | `provideXhConfig` 只作用于 Vue 组件树，`XhConfigProvider` 只作用于 React 组件树，自定义元素读 `setXhConfig` 与祖先 `<xh-config>`；语言与尺寸档要在每一端各设一次，可以共用同一个语言包对象 |
| Vue 模板里的 `xh-*` 标签 | `@xihan-ui/vue/resolver` 与 Nuxt 模块会把模板里的 `<xh-button>` 解析成 Vue 组件。Vue 应用里写组件就用 Vue 组件；`xh-*` 自定义元素只出现在 `v-html` 插入的 CMS 正文这类不经 Vue 编译的内容里 |
| 自定义元素先注册 | `v-html`、`dangerouslySetInnerHTML` 插入的 `xh-*` 标签要等 `defineXhElements()`（或逐个 `defineXhElement`）执行后才升级；入口里先注册，再渲染正文 |

## 常见误区

- **以为换一端就换了组件能力。** 三端的 props、事件、部件与默认值一致，换端只是换写法。
- **为了「通用」在单一框架项目里用自定义元素。** 失去了 `v-model`、函数式 children 与模板类型检查，换来的通用性用不上。
- **微前端每个子应用都引一份皮肤。** 皮肤是纯 CSS，基座引一次即可；子应用各带一份只会重复下载。
- **几个子应用装了不同版本。** 库包锁步发版，统一到同一版本再上线。

## 延伸阅读

- [MDN · Web Components](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components)
- [Vue 官方文档 · Vue 与 Web Components](https://cn.vuejs.org/guide/extras/web-components.html)
- [React 官方文档 · 自定义 HTML 元素](https://zh-hans.react.dev/reference/react-dom/components#custom-html-elements)
- [维基百科 · 微前端](https://en.wikipedia.org/wiki/Micro_frontend)
- 本站：[三端共同约定](/adapters/)、[安装与接入](/installation)、[项目实践](/practice/)
