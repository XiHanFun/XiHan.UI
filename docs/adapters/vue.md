# Vue 适配器

`@xihan-ui/vue` 是无头内核的 Vue 3 外壳：每个部件一个组件，状态机接进 Vue 的响应式，变更以事件发出并支持 `v-model`。三端共用的约定（同一份行为、命名、受控与非受控、asChild、全局配置、子入口、服务端渲染）见[三端共同约定](./)，本页只写 Vue 的接法与独有部分。Vue 本身是什么、组合式 API 怎么用，见[概念 · Vue](/concepts/vue)。

## 依赖

`vue` 是 peer 依赖（`^3.5.0`，由项目提供）；`@xihan-ui/backgrounds`、`@xihan-ui/sound` 与 `@xihan-ui/code-highlight` 是可选 peer，不使用背景效果、音效与代码着色时不需要安装。`@xihan-ui/core`、`@xihan-ui/headless` 等内核包是它的直接依赖，随它一起装上。

## 快速开始

装好 `@xihan-ui/vue` 与 `@xihan-ui/styles`，入口处引一次皮肤，组件按名称导入即可：

```ts
// main.ts
import { createApp } from "vue";
import App from "./App.vue";
import "@xihan-ui/styles";

createApp(App).mount("#app");
```

```vue
<!-- App.vue -->
<script setup lang="ts">
import { XhDialogRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot trigger-text="打开" title="确认操作" description="这条操作不可撤销。" />
</template>
```

对话框有标准结构：不写部件时按 `trigger-text`、`title`、`description` 生成触发钮、面板与页脚；要自己排结构时改写部件组件，见下文。完整的接入步骤（视觉环境、中文文案）见[安装与接入 · Vue](../installation#vue)。

## 引入与注册

每个部件一个组件，命名规则见[三端共同约定 · 部件命名](./#部件命名)：

```ts
import {
  XhAccordionContent,
  XhAccordionHeader,
  XhAccordionIndicator,
  XhAccordionItem,
  XhAccordionRoot,
  XhAccordionTrigger,
} from "@xihan-ui/vue";
```

全部导出组件按组件分组列在[组件参考](../components/)。包声明了 `sideEffects: false`，按名称导入时打包器移除没用到的部分。

### 注册方式

四种写法，产物里的组件从少到多：

| 写法 | 产物里的组件 | 模板里的类型 |
| --- | --- | --- |
| 按名称 import | 只有用到的 | 来自 import |
| `@xihan-ui/vue/resolver` 配 unplugin-vue-components | 只有用到的 | unplugin-vue-components 生成的 `components.d.ts` |
| Nuxt 项目装 [`@xihan-ui/vue/nuxt`](#nuxt) | 只有用到的 | Nuxt 生成的组件声明 |
| `@xihan-ui/vue/plugin` 全量注册 | 全部组件 | 引入插件模块即生效 |

<AdapterVueRegistrationDiagram caption="前三种在构建期把模板里的组件解析成具名导入、照常摇树；全量注册在运行期挂上全部组件" />

怎么选：

| 场景 | 建议 | 代价 |
| --- | --- | --- |
| 组件库、要发布的包 | 按名称 import | 每个文件多几行 import |
| 应用项目，不想手写 import | 自动引入 | 多一个构建插件；组件来源不在文件里写明 |
| Nuxt 项目 | Nuxt 模块 | 无，模块同时管皮肤与首帧主题 |
| 原型、内部演示、不在意首包体积 | 全量注册 | 全部组件进产物 |

#### 自动引入

```ts
// vite.config.ts
import vue from "@vitejs/plugin-vue";
import { XiHanUIResolver } from "@xihan-ui/vue/resolver";
import Components from "unplugin-vue-components/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue(), Components({ resolvers: [XiHanUIResolver()], dts: true })],
});
```

解析器只认 `Xh` 前缀，`<XhButton>` 与 `<xh-button>` 都解析到 `@xihan-ui/vue` 的同名导出；名字拼错时打包器会报主入口没有这个导出，不会静默忽略。解析器在构建工具里运行，本身不引用任何组件。皮肤不随组件引入：入口处引一次 `@xihan-ui/styles`，或者交给 `@xihan-ui/styles/vite` 按用到的组件注入，见[按用到的组件自动注入](../installation#按用到的组件自动注入)。

#### 全量注册

```ts
// main.ts
import { XiHanUI } from "@xihan-ui/vue/plugin";
import { createApp } from "vue";
import App from "./App.vue";
import "@xihan-ui/styles";

createApp(App).use(XiHanUI).mount("#app");
```

插件把主入口全部 `Xh` 前缀的导出按导出名注册为全局组件，产物不再摇树。引入插件模块的同时就给 `GlobalComponents` 补上了全部组件的类型，Volar 与 vue-tsc 在模板里直接校验 props，不需要另配 `types`。

## 事件与 v-model

值类组件同时发两个事件：

<!-- eslint-skip -->

```ts
emits: {
  'value-change': (details: PayloadOf<AccordionProps, 'onValueChange'>) => true,
  'update:value': (value: PayloadOf<AccordionProps, 'onValueChange'>['value']) => true,
}
```

| 事件 | 载荷 | 用途 |
| --- | --- | --- |
| `value-change` | 完整明细对象，如 `{ value }` | 需要全部上下文时 |
| `update:value` | 裸值 | 供 `v-model` 使用 |

<AdapterVueModelDiagram caption="状态机的一次变更通知，在 Vue 里同时发成明细事件与 update 事件，v-model 只接后者" />

```vue
<template>
  <!-- 双向绑定 -->
  <XhAccordionRoot v-model:value="panels" multiple />

  <!-- 或自行处理明细 -->
  <XhAccordionRoot :value="panels" @value-change="onChange" />
</template>
```

具体的绑定名按组件而定：开关是 `v-model:checked`，浮层是 `v-model:open`，输入框是 `v-model:value`，以各组件页的事件表为准。`v-model:<名>` 就是 `:<名>` 加 `@update:<名>` 的简写，见 Vue 文档的[组件 v-model](https://cn.vuejs.org/guide/components/v-model.html)。

受控与非受控的规则见[三端共同约定 · 受控与非受控](./#受控与非受控)：

```vue
<template>
  <XhSwitch v-model:checked="wifi" aria-label="无线网络" />      <!-- 受控 -->
  <XhSwitch :default-checked="false" aria-label="蓝牙" />        <!-- 非受控 -->
</template>
```

`default*` 只在 setup 时读取一次。

## 插槽

### 作用域插槽

根组件通过作用域插槽提供状态与命令式方法：

```vue
<template>
  <XhDialogRoot v-slot="{ setOpen }">
    <XhDialogTrigger>打开</XhDialogTrigger>
    <XhDialogContent>
      <XhButton @click="setOpen(false)">取消</XhButton>
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

有标准结构的根组件还有一组具名插槽，覆盖标准结构里的某一段而保留其余部分，如对话框的 `#trigger`、`#title`、`#description`、`#body`、`#footer`。各组件有哪些插槽、载荷是什么，见组件页的 API 参考。

### 载荷有类型

声明了 `slots: Object as SlotsType<…>` 的组件，`vue-tsc` 能捕获两类拼写错误。以复选框组为例：

```vue
<template>
  <XhCheckboxGroupRoot :collection="fruits">
    <!-- ✓ node 是 CheckboxGroupNodeMeta，字段可补全 -->
    <template #item="node">{{ node.label }}</template>
  </XhCheckboxGroupRoot>
</template>
```

两类拼写错误分别如下：

```vue
<template>
  <!-- ✗ TS2551: Property 'lable' does not exist on type 'CheckboxGroupNodeMeta<string>'. Did you mean 'label'? -->
  <XhCheckboxGroupRoot :collection="fruits">
    <template #item="node">{{ node.lable }}</template>
  </XhCheckboxGroupRoot>

  <!-- ✗ TS2339: 组件没有这个插槽 -->
  <XhCheckboxGroupRoot :collection="fruits">
    <template #itme>…</template>
  </XhCheckboxGroupRoot>
</template>
```

大多数根组件都声明了插槽类型，但 `XhAccordionRoot`、`XhBreadcrumbRoot`、`XhNavigationMenuRoot`、`XhRadioGroupRoot`、`XhTabsRoot`、`XhToggleGroupRoot` 还没有：它们的具名插槽（如标签页的 `#panel`、单选组的 `#item`）载荷是 `any`，插槽名写错也不报。用这几个组件时，字段名以组件页的 API 参考为准。

载荷类型本身也从主入口导出（命名如 `DialogRootSlotProps`、`StepsRootSlotProps`），需要把插槽内容拆成子组件时可以直接用于标注 props。

插槽键在类型上一律可选：组件内部按作者是否编写该插槽决定是否按 `collection` 铺开默认结构，键若非可选，该判断在类型上恒为真。

## 组合式函数

不使用现成 DOM 结构时，直接用组合式函数拿到 `api` 自行渲染：

```vue
<script setup lang="ts">
import { useAccordion } from "@xihan-ui/vue";

const { api } = useAccordion(
  { multiple: true, defaultValue: ["a"] },
  details => console.log(details.value), // onValueChange
);
</script>

<template>
  <section v-bind="api.getRootProps()">
    <article v-bind="api.getItemProps({ value: 'a' })">
      <h3 v-bind="api.getHeaderProps({ value: 'a' })">
        <button v-bind="api.getTriggerProps({ value: 'a' })">第一节</button>
      </h3>
      <div v-bind="api.getContentProps({ value: 'a' })">内容</div>
    </article>
  </section>
</template>
```

`api` 是一个 `ComputedRef`，随状态机状态变化重新求值；它的成员与 getter 的内容见 [connect 与属性产出](../guide/connect)。并非每个组件都有组合式函数：展示类与单一动作的组件（如 `XhBadge`、`XhButton`、`XhCard`）没有，以主入口的导出为准。

上下文类型（`AccordionContext` 等）也一并导出，便于向下透传 `api` 时标注类型。

自行编写的部件放进现成组件时，用读钩子取所在组件的上下文：`useAccordionContext()` 取整个组件的 `api`，`useAccordionItemContext()` 取所在条目的身份。每个部件的上下文都有对应的读钩子，名字与 React 一一对应，只在对应部件之内取得到，用错位置会抛出写明组件名的错误。上下文只由库内部件提供，提供方（provide）不导出；完全自定义结构时用组合式函数获取 `api`。

| 想要 | 用 |
| --- | --- |
| 现成结构，改改内容 | 部件组件 + 插槽 |
| 现成结构里插一个自己写的部件 | 读钩子 `useXxxContext()` |
| 结构完全自己写 | 组合式函数 `useXxx()` |

## 全局配置

在根组件的 setup 里注入一次，作用于整棵子树；传 ref 或 getter 时运行中切语言，组件随之重渲：

```vue
<script setup lang="ts">
import { provideXhConfig } from "@xihan-ui/vue";
import { enUS, zhCN } from "@xihan-ui/vue/locale";
import { computed, ref } from "vue";

const lang = ref<"zh" | "en">("zh");
provideXhConfig(computed(() => (lang.value === "zh" ? zhCN : enUS)));
</script>
```

嵌套的 `provideXhConfig` 与外层逐键合并，内层只写 `translations` 时外层的 `locale` 照旧生效。`useXhConfig()` 读当前作用域合并后的配置；`withXhConfig(component, props)` 把配置并进自己组件的 props，给没有状态机、又想吃全局缺省的自写组件用。字段见[全局配置](../runtime/config)。

## asChild

规则见[三端共同约定 · asChild 与事件取消](./#aschild-与事件取消)。Vue 侧另有两点：作者的处理器数组仍按原顺序运行，`stopImmediatePropagation()` 仍可停止同节点后续处理器。

## 子入口一览

| 子入口 | 内容 |
| --- | --- |
| `@xihan-ui/vue/behavior` | 滚动锁、悬停意图、滚动观察、贴底、连敲检索与当前断点的 Vue 包装，见[行为原语](../guide/behavior#在-vue-react-中使用) |
| `@xihan-ui/vue/backgrounds` | `useBackground`、`vBackground`、`XhBackground` 三种用法，不引入就不会把 WebGL 引擎打进包，见[背景层](../guide/backgrounds#在-vue-里用) |
| `@xihan-ui/vue/sound` | `withNotificationSound` / `withDialogSound` 给命令式服务配声，`vSound` 指令给单个元素配声，见[声音层](../guide/sound#在-vue-中使用) |
| `@xihan-ui/vue/locale` | 内建语言包，见[国际化](../guide/i18n#内建语言包) |
| `@xihan-ui/vue/resolver` | unplugin-vue-components 的组件解析器，见[自动引入](#自动引入) |
| `@xihan-ui/vue/plugin` | 全量注册与全局组件类型，见[全量注册](#全量注册) |
| `@xihan-ui/vue/nuxt` | Nuxt 模块，见下文 [Nuxt](#nuxt) |

对话框、通知、顶部进度条三个命令式服务（`createDialogService` 等）在主入口，见[命令式服务](../runtime/services)。

## 服务端渲染

共同的几条见[三端共同约定 · 服务端渲染](./#服务端渲染)；整套方案见[实践 · 服务端渲染](/practice/ssr)。

### 注意事项

- 组件 id 取自 Vue 的 [`useId`](https://cn.vuejs.org/api/composition-api-helpers.html#useid)，服务端与客户端一致。同一页面挂了几个 Vue 应用时，按 Vue 的要求给每个应用设不同的 `app.config.idPrefix`。
- 浮层经 Portal 搬到落点：服务端与水合的那一帧就地渲染，挂载后再搬过去，水合不会认错节点。
- 命令式服务需要 `document`，在服务端调用会抛错；放到 `onMounted` 里或只在客户端执行的插件里创建。
- 服务端没有媒体查询与存储，视觉环境按基线输出。按明暗、断点分支渲染的内容放到 `onMounted` 之后，免得水合对不上。

### Nuxt

`@xihan-ui/vue/nuxt` 是 Nuxt 模块。装上 `@xihan-ui/vue` 与 `@xihan-ui/styles` 后只写一行：

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@xihan-ui/vue/nuxt"],
});
```

模块接好三件事，各有一个开关：

| 做什么 | 选项 | 缺省 |
| --- | --- | --- |
| 组件自动注册：模板里直接写 `<XhButton>` / `<xh-button>`，按用到的组件从主入口导入，照常摇树；应用自己已登记的同名组件优先 | `components` | `true` |
| 注入令牌与皮肤，排在应用自己的样式之前 | `styles`：`"layered"`；宿主有无层 reset 时用 `"unlayered"`；`false` 自己引 | `"layered"` |
| SSR 首帧主题：服务端把八轴视觉环境渲染到 `<html>` 上，head 里一段内联脚本在首帧前读回读者存过的偏好，客户端随后接管成视觉环境控制器 | `visualEnvironment`：`{ storageKey, initial }`；`false` 由应用自己管 | `{}` |

选项写在 `xihanUI` 下，或写在模块元组的第二项（后者优先）：

```ts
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

`initial` 的八个轴与取值：

| 轴 | 取值 |
| --- | --- |
| `mode` | `light`、`dark`、`system` |
| `brand` | 品牌名字符串 |
| `density` | `comfortable`、`compact` |
| `dir` | `ltr`、`rtl` |
| `contrast` | `default`、`more`、`system` |
| `motion` | `default`、`reduce`、`system` |
| `transparency` | `default`、`reduce`、`system` |
| `material` | `standard`、`liquid` |

控制器经 `useNuxtApp().$xhVisual` 交给应用，切明暗、密度等调 `setPreference`。写了 `storageKey` 时偏好存进 localStorage，下次打开的首帧就是那一套，不会先闪一下浅色。`initial` 里写了的轴压过读者存的值，要留给读者自己选的轴不要写进 `initial`；`styles` 或 `initial` 写错的值在构建时就报。

```vue
<script setup lang="ts">
const { $xhVisual } = useNuxtApp();

function toggleDark() {
  $xhVisual.setPreference({ mode: $xhVisual.getState().mode === "dark" ? "light" : "dark" });
}
</script>
```

服务端没有媒体查询与存储：那一端的 `$xhVisual` 按 `initial` 解出，`system` 轴取基线。按明暗分支渲染的内容放到 `onMounted` 之后，免得水合对不上。模块本身只在 Nuxt 的构建进程里运行，不进应用产物，也不依赖 `@nuxt/kit`。完整示例在仓库的 [`examples/nuxt`](https://github.com/XiHanFun/XiHan.UI/tree/dev/examples/nuxt)，CI 每轮都对着本仓刚构建的包装一遍，类型检查、构建并检查首屏。Nuxt 模块的一般概念见 [Nuxt 文档 · 模块](https://nuxt.com/docs/guide/concepts/modules)。

## 包一层自己的组件

大型项目常在库和业务之间放一层自己的组件。先分清目的：

| 目的 | 做法 |
| --- | --- |
| 全站统一某个外观或开关（按钮都用中性语气、输入框都用 `subtle`） | 全局配置的 `defaults`，不包组件 |
| 给业务加语义（危险操作按钮、带权限判断的菜单项） | 包一层 |
| 组合几个组件成一个业务块（带搜索的选择器、确认后才提交的按钮） | 包一层 |

包的时候让调用处写的属性、监听与插槽原样转给库组件，自己只加业务那部分：

```vue
<!-- src/ui/DangerButton.vue -->
<script setup lang="ts">
import type { XhButtonProps } from "@xihan-ui/vue";
import { XhButton } from "@xihan-ui/vue";

defineOptions({ inheritAttrs: false });

// 这一层固定的外观；调用处写了同名属性时以调用处为准
const preset: XhButtonProps = { tone: "danger", variant: "solid" };
</script>

<template>
  <XhButton v-bind="{ ...preset, ...$attrs }">
    <slot />
  </XhButton>
</template>
```

几点要领：

- `inheritAttrs: false` 加 `v-bind="$attrs"`：属性与 `on*` 监听（包括 `onUpdate:value`，所以 `v-model` 照常可用）都经 `$attrs` 转下去。
- 包有多个具名插槽的组件时，逐个转发：`<template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>`。
- 包装组件夹在库组件之间不影响上下文：provide / inject 穿过中间层，库内部件照常取到所在组件的 `api`。
- 透传的属性在调用处不受类型检查。要类型时把对外暴露的几个 prop 写进 `defineProps`；不要写 `defineProps<XhButtonProps>()`，SFC 编译器解析不了推导出的类型（见下文[组件的 props 类型](#组件的-props-类型)）。

目录与分层的整体建议见[实践 · 大型项目的组织](/practice/large-project)，改皮肤、加变体这类二开见[实践 · 二次开发](/practice/extending)。

## 本端独有

### 原生属性透传与严格模板检查

组件上没声明成 prop 的属性按 Vue 的属性透传落到根元素上：给 `XhFormRoot` 写 `id`，外部的提交按钮就能用 `form="…"` 关联到这张表单；`class`、`style`、`aria-*`、`data-*` 同理。组件的类型只列出自己的 prop，没有把根元素的原生属性并进来——把几百个原生属性并进每个组件，会让 prop 表与类型提示都淹没在里面。

开启 vue-tsc 的 `strictTemplates`（或单开 `checkUnknownProps`）后，这类透传属性会被报成未知属性。在项目的 `env.d.ts` 里扩一次 `ComponentCustomProps` 即可，组件自己的 prop 照常受检，拼错的属性名仍然会报：

<!-- eslint-skip -->

```ts
// env.d.ts
import type { HTMLAttributes } from "vue";

declare module "vue" {
  interface ComponentCustomProps extends Omit<HTMLAttributes, "class" | "style"> {}
}
```

这条扩充对项目里所有组件生效（第三方组件同样放行原生属性），由项目自己决定是否开启。表单、按钮等元素专有的属性（`novalidate`、`form`）不在通用原生属性里，需要时把对应的 `FormHTMLAttributes`、`ButtonHTMLAttributes` 一并并进去。

建议同时开启 `checkUnknownProps` 与 `checkUnknownEvents`：写错的属性名不会报运行时错误，只会被当成原生属性透传到根元素上而静默失效，这两项检查能把它们扫出来。

### 组件的 props 类型

每个组件的 props 类型以 `Xh<组件名>Props` 从主入口导出，名字与 React 一一对应。它就是组件在模板与 `h()` 里接受的 props：声明的 prop、`emits` 对应的 `on*` 监听，以及 `class`、`style`、`key`、`ref`；上一节扩进 `ComponentCustomProps` 的原生属性也在其中。选中值随类型收窄的根组件（Select、Combobox、Listbox、CheckboxGroup、RadioGroup、ToggleGroup、Table、Form）带类型参数，缺省与 React 相同：

```ts
import type { XhSelectRootProps } from "@xihan-ui/vue";

// 值类型是 number：defaultValue 与 collection 里的 value 都按 number 检查
const selectProps: XhSelectRootProps<number> = {
  defaultValue: 1,
  collection: [{ value: 1, label: "一" }, { value: 2, label: "二" }],
};
```

这些类型由组件定义推导而来，SFC 的 `defineProps<…>()` 解析不了推导出的类型。封装组件时用它标注 `h()` 的参数、算好的 props 对象或配置项。

## 相关

- [三端共同约定](./)
- [组件参考](../components/)：全部组件与部件
- [connect 与属性产出](../guide/connect)
- [全局配置](../runtime/config)
