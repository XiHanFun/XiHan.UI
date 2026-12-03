# Vue

Vue 是一个用来构建用户界面的渐进式 JavaScript 框架：用模板声明界面长什么样，用响应式数据驱动它变化。本页先讲 Vue 自己的几个核心概念，再看 `@xihan-ui/vue` 把它们落成了哪些写法。

## Vue 是什么

Vue 的核心是两件事：**声明式渲染**（模板描述「数据是这样时界面是这样」）与**响应式**（数据一变，依赖它的那部分界面自动更新）。其余能力都围绕这两件事展开。

| 概念 | 一句话 | 官方文档 |
| --- | --- | --- |
| 响应式 | `ref()` / `reactive()` 包起来的数据被读取时登记依赖、被修改时通知依赖方；`computed()` 是带缓存的派生值，`watch()` 在数据变化时执行副作用 | [响应式基础](https://cn.vuejs.org/guide/essentials/reactivity-fundamentals.html) |
| 单文件组件 | 一个 `.vue` 文件里放 `<template>`、`<script>`、`<style>` 三段，由构建工具编译 | [单文件组件](https://cn.vuejs.org/guide/scaling-up/sfc.html) |
| 组合式 API | 在 `<script setup>` 里用函数组织逻辑（`ref`、`computed`、`watch`、生命周期钩子），与按选项分块的选项式 API 并存 | [组合式 API 常见问答](https://cn.vuejs.org/guide/extras/composition-api-faq.html) |
| props 与 emits | 父组件经 props 往下传数据，子组件经事件往上报变化，数据单向流动 | [组件 v-model](https://cn.vuejs.org/guide/components/v-model.html) |
| `v-model` | 「传一个值 + 监听一个更新事件」的语法糖：`v-model:checked` 等于 `:checked` 加 `@update:checked` | 同上 |
| 插槽 | 父组件往子组件里填一段模板；作用域插槽让子组件把数据交给这段模板 | [插槽](https://cn.vuejs.org/guide/components/slots.html) |
| `provide` / `inject` | 祖先组件提供一份数据，任意深的后代直接取，不必逐层经 props 传 | [依赖注入](https://cn.vuejs.org/guide/components/provide-inject.html) |
| 组合式函数 | 以 `use` 开头、把有状态逻辑封装起来复用的函数 | [组合式函数](https://cn.vuejs.org/guide/reusability/composables.html) |

一个最小的单文件组件，响应式、计算属性与事件都在里面：

```vue
<script setup lang="ts">
import { computed, ref } from "vue";

const count = ref(0);
const double = computed(() => count.value * 2);
</script>

<template>
  <button type="button" @click="count++">
    点了 {{ count }} 次，翻倍是 {{ double }}
  </button>
</template>
```

组件之间的往来：子组件声明 props 与事件，父组件用 `v-model:checked` 双向绑定、往默认插槽里填文字：

::: code-group

```vue [MyToggle.vue]
<script setup lang="ts">
const props = defineProps<{ checked: boolean }>();
const emit = defineEmits<{ "update:checked": [value: boolean] }>();
</script>

<template>
  <button
    type="button"
    :aria-pressed="props.checked"
    @click="emit('update:checked', !props.checked)"
  >
    <slot />
  </button>
</template>
```

```vue [App.vue]
<script setup lang="ts">
import { ref } from "vue";
import MyToggle from "./MyToggle.vue";

const night = ref(false);
</script>

<template>
  <MyToggle v-model:checked="night">夜间模式</MyToggle>
</template>
```

:::

## 解决什么问题

手写 DOM 操作时，「数据变了要改哪几个节点」得自己记；页面一复杂，状态与界面就会对不上。Vue 把这件事交给响应式系统：你只改数据，框架按依赖关系找出受影响的部分重新渲染。单文件组件再把一块界面的结构、逻辑与样式收在一个文件里，组件之间用 props、事件、插槽与依赖注入这几条明确的通道往来。

它是[渐进式框架](/concepts/progressive-framework)：可以只在一个页面里挂一个组件，也可以配上路由、状态管理与构建工具做整个应用。

## 优缺点

| 优点 | 代价 |
| --- | --- |
| 模板接近 HTML，上手门槛低，设计与后端同事也读得懂 | 模板是一门需要编译的模板语言，类型检查要借 vue-tsc 这类工具 |
| 响应式按依赖精确更新，一般不必手动做渲染优化 | 解构 `reactive` 对象、把 `ref` 传出去时忘了 `.value`，都会悄悄丢掉响应性 |
| 单文件组件把结构、逻辑、样式放在一起，作用域样式开箱即用 | 组合式与选项式两套写法并存，团队要先约定用哪一套 |
| 官方维护路由、状态管理、开发工具与服务端渲染方案，组合方式统一 | 依赖编译工具链：不经构建直接在浏览器里写单文件组件不现实 |

## 适用场景

- 中后台、管理系统、表单密集的业务应用：模板与 `v-model` 写表单很顺手。
- 团队里有偏设计或偏后端的成员，希望界面代码读起来接近 HTML。
- 需要服务端渲染与静态生成时，配合 [Nuxt](https://nuxt.com/)；渲染方式的取舍见[客户端渲染与服务端渲染](/concepts/rendering)。
- 已有服务端渲染的页面上，只想把其中一块做成可交互的组件。

## 本库怎么落地

`@xihan-ui/vue` 是无头内核的 Vue 外壳：组件的状态机、键盘、ARIA 都在[无头内核](/concepts/headless)里，Vue 适配器只负责把它们接进 Vue 的响应式，再按 Vue 的习惯交给你。上面每个 Vue 概念在这里都有一个对应的落点：

<ConceptVueAdapterMapDiagram caption="Vue 的六个概念在 @xihan-ui/vue 里各对应一处写法：组件、props、事件与 v-model、作用域插槽、组合式函数、依赖注入" />

### 一个部件一个组件

一个组件按[解剖](/guide/anatomy)拆成几个部件，每个部件一个 Vue 组件，名字是 `Xh` + 组件名 + 部件名；只有一个部件的组件不带后缀：

```vue
<script setup lang="ts">
import { XhDialogContent, XhDialogRoot, XhDialogTitle, XhDialogTrigger } from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot>
    <XhDialogTrigger>打开</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogTitle>标题</XhDialogTitle>
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

包声明了 `sideEffects: false`，按名称导入即可摇树。也可以交给 `@xihan-ui/vue/resolver` 配合 unplugin-vue-components 自动导入，或用 `@xihan-ui/vue/plugin` 全量注册，四种注册方式的对比见 [Vue 适配器 · 注册方式](/adapters/vue#注册方式)。

### props、事件与 `v-model`

值类组件同时发两个事件：一个带完整明细对象（如 `{ checked }`），一个只带裸值、名字是 `update:<值名>`，供 `v-model:<值名>` 使用。传了值就是受控，只传 `default*` 就是非受控：

```vue
<script setup lang="ts">
import { XhSwitch } from "@xihan-ui/vue";
import { ref } from "vue";

const wifi = ref(true);

function onBluetoothChange(details: { checked: boolean }) {
  console.log(details.checked);
}
</script>

<template>
  <!-- 受控：v-model:checked 即 :checked + @update:checked -->
  <XhSwitch v-model:checked="wifi">Wi-Fi</XhSwitch>

  <!-- 非受控：只给初值，变化经明细事件告诉你 -->
  <XhSwitch :default-checked="false" @checked-change="onBluetoothChange">蓝牙</XhSwitch>
</template>
```

绑定名随组件而定：开关是 `v-model:checked`，浮层是 `v-model:open`，输入与选择类是 `v-model:value`。`emits` 带类型，`@checked-change` 的参数、`update:checked` 的值类型在模板里都受 vue-tsc 检查。

`default*` 只在 setup 时读一次，之后再改不影响当前值；要换初值就换 `key` 重建组件。受控与非受控的完整规则见[三端共同约定 · 受控与非受控](/adapters/#受控与非受控)。

### 作用域插槽

根组件经作用域插槽交出命令式方法与当前状态，比如对话框的 `open` 与 `setOpen`：

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogContent,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot v-slot="{ setOpen }">
    <XhDialogTrigger>删除</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogTitle>确认删除？</XhDialogTitle>
      <XhButton @click="setOpen(false)">取消</XhButton>
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

声明了 `SlotsType` 的组件，插槽名或载荷字段拼错时 vue-tsc 会报错；还有几个根组件（如 `XhTabsRoot`）没声明，载荷是 `any`，名单见 [Vue 适配器 · 载荷有类型](../adapters/vue#载荷有类型)。载荷类型也从主入口导出（如 `DialogRootSlotProps`），把插槽内容拆成子组件时直接拿来标注 props。

### 组合式函数：`useXxx` 返回 `api`

多数带状态机的组件另有一个组合式函数（`useSwitch`、`useDialog`、`useAccordion` 等）。它不渲染任何标签，只返回 `connect` 的产物 `api`：一组按部件取属性的 getter 与当前状态。标签由你自己写：

```vue
<script setup lang="ts">
import { useSwitch } from "@xihan-ui/vue";

const { api } = useSwitch(
  { defaultChecked: true },
  details => console.log(details.checked), // onCheckedChange
);
</script>

<template>
  <button v-bind="api.getRootProps()" aria-label="省电模式">
    <span v-bind="api.getThumbProps()" />
  </button>
  <span>{{ api.checked ? "已开启" : "已关闭" }}</span>
</template>
```

`api` 是一个 `ComputedRef`，状态机状态一变就重新求值；模板里自动解包，在 `<script>` 里读要写 `api.value`。`getRootProps()` 带着 `data-scope="switch"`、`data-part="root"`、`role="switch"`、`aria-checked` 与事件处理器，所以自己写的 `<button>` 照样拥有键盘、读屏语义与默认皮肤。`connect` 产出什么见 [connect 与属性产出](/guide/connect)。

### 全局配置：`provideXhConfig`

语言、尺寸档、浮层落点与组件级缺省值不必逐个实例传。在根组件里调一次 `provideXhConfig`，它走的就是 Vue 的 `provide` / `inject`：

```ts
// App.vue 的 <script setup> 里
import { provideXhConfig } from "@xihan-ui/vue";
import { zhCN } from "@xihan-ui/vue/locale";

provideXhConfig(zhCN);
```

参数可以是普通对象、`ref` 或 getter，传 getter 就能在运行时切语言。嵌套调用按键合并、内层胜出：某个子树里只写 `provideXhConfig({ size: "sm" })`，外层的语言照样生效。字段与优先级见[全局配置](/runtime/config)。

### Nuxt 模块

Nuxt 项目装 `@xihan-ui/vue/nuxt` 一个模块：组件按用到的自动注册、令牌与皮肤排在应用样式之前注入、视觉环境在服务端渲染到 `<html>` 上；配了 `storageKey` 时，首帧就是读者存过的明暗与密度：

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@xihan-ui/vue/nuxt"],
});
```

三个开关与 `$xhVisual` 的用法见 [Vue 适配器 · Nuxt](/adapters/vue#nuxt)，服务端渲染的整体做法见[项目实践 · 服务端渲染](/practice/ssr)。

### 包一层：项目自己的组件

二次开发最常见的是把一种固定用法收成项目自己的组件。下面把「删除确认」封装起来：不写默认插槽时，对话框按标准结构铺出标题、说明与确定 / 取消两颗钮；`@confirm` 返回 Promise 时，面板等它兑现才收起，确定钮期间转圈：

```vue
<!-- ConfirmDelete.vue -->
<script setup lang="ts">
import { XhDialogRoot } from "@xihan-ui/vue";

const props = defineProps<{ name: string; remove: () => Promise<void> }>();
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
  <XhDialogRoot
    v-model:open="open"
    role="alertdialog"
    :title="`删除「${props.name}」？`"
    description="删除后不可恢复。"
    confirm-text="删除"
    @confirm="props.remove"
  />
</template>
```

封装时要转发 props 的类型，用主入口导出的 `Xh<组件名>Props`（如 `XhDialogRootProps`）。更多扩展方式见[项目实践 · 二次开发](/practice/extending)。

## 怎么取舍

同一个需求在本库里有几种写法，代价不同：

| 写法 | 适合 | 代价 |
| --- | --- | --- |
| 现成的部件组件（`XhDialogRoot` …） | 绝大多数场景 | 标签由组件决定；要换标签用 `asChild` |
| 根组件传 `collection` 或标题文字，走标准结构 | 结构固定的表单控件、列表、对话框 | 结构的细节交给组件，改细节要写对应插槽 |
| 组合式函数 `useXxx` 自己写标签 | 结构与现成组件差别很大，或要嵌进别的组件库的外壳 | 部件、`id` 关联、Portal 都要自己接，读的人也得懂 `connect` |
| 按名称导入 / 自动导入 | 在意首包体积的应用 | 自动导入要配一次插件 |
| `@xihan-ui/vue/plugin` 全量注册 | 原型、内部后台 | 全部组件进包，不再摇树 |

选择建议：先用现成组件；只有现成结构确实装不下需求时才降到组合式函数。小项目按名称导入就够，大型项目用自动导入配合 `@xihan-ui/styles/vite` 按用到的组件注入皮肤，组织方式见[项目实践 · 大型项目的组织](/practice/large-project)。

## 常见误区

- **改了 `default-checked` 却不生效。** `default*` 只是初值，setup 之后不再读。要跟随外部数据就用受控的 `v-model:checked`，要整体重置就换 `key`。
- **受控了却不写回。** 写了 `:checked="x"` 而没有 `v-model` 或 `@update:checked`，点击只会发出变化意图，开关不会动：受控组件不自己改值。
- **在 `<script>` 里把 `api` 当普通对象用。** `useXxx` 返回的 `api` 是 `ComputedRef`，脚本里要 `api.value.checked`；解构成普通变量会丢掉响应性。
- **按 DOM 层级或自己猜的类名写样式。** 皮肤按挂载类 `xh-scope-*`（源码里写作 `data-scope`）与 `data-part` / `data-state` 选中部件，部件之间的嵌套层级不承诺稳定；改样式先用令牌与组件槽，见[主题与皮肤](/concepts/theming)。
- **开了 `strictTemplates` 后 `id`、`aria-*` 报未知属性。** 这些原生属性按 Vue 的属性透传落到根元素，组件类型里没有列出；在 `env.d.ts` 里扩一次 `ComponentCustomProps` 即可，见 [Vue 适配器](/adapters/vue)。

## 延伸阅读

- [Vue 官方文档 · 简介](https://cn.vuejs.org/guide/introduction.html)
- [Vue 官方文档 · 透传 Attributes](https://cn.vuejs.org/guide/components/attrs.html)
- [Vue 官方文档 · 服务端渲染](https://cn.vuejs.org/guide/scaling-up/ssr.html)
- [Nuxt 官方文档 · 模块](https://nuxt.com/docs/guide/concepts/modules)
- [维基百科 · Vue.js](https://zh.wikipedia.org/wiki/Vue.js)
- 本站：[Vue 适配器](/adapters/vue)、[三端怎么选](/concepts/choosing-adapter)、[Headless 组件](/concepts/headless)
