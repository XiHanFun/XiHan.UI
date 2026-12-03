# 三端共同约定

Vue、React 与 Web Components 三个适配器是同一个无头内核的三层外壳：把状态机接进宿主的响应式，把部件封装成组件或元素，把 `connect` 产出的属性铺到 DOM 上。组件逻辑一行都不在适配器里。本页收三端共用的约定，各端页面只写接法与本端独有的部分：

- [Vue 适配器](./vue)
- [React 适配器](./react)
- [Web Components 适配器](./web-components)，第三方编写同形态的元素见[编写自己的元素](./authoring)

「无头组件」这个概念本身见[概念 · Headless 组件](/concepts/headless)；三端各自是什么见 [Vue](/concepts/vue)、[React](/concepts/react)、[Web Components](/concepts/web-components)。

## 适配器做什么

组件的行为（状态、键盘、焦点、ARIA、事件载荷、默认值）写在 `@xihan-ui/headless` 的状态机与 `connect` 里，与框架无关。适配器只做框架绑定的那几件事：

| 适配器负责 | 不归适配器 |
| --- | --- |
| 把状态机的 `cell`、`track`、`flush` 桥到宿主的响应式 | 状态转移、默认值、键盘表 |
| 把部件做成组件（Vue / React）或在作者写的节点上接线（Web Components） | 部件有哪些、哪些必备 |
| 挂载后建立 DOM 引用、Portal 与原生监听，卸载时释放 | `aria-*` 与 `data-*` 写什么 |
| 把变更通知换成本端的写法：Vue 事件、React 回调、自定义事件 | 事件载荷的形状 |

这样分的好处是三端行为天然一致：修一个缺陷只改 headless 一处，三端同时生效。代价是适配器写法受契约约束——比如 Vue 的布尔 prop 必须保留「没写」这一档，React 侧有一部分事件必须挂原生监听（见各端页面）。

<AdapterIndexContractDiagram caption="一份 headless 契约，三端各自接响应式、铺属性、发变更通知，最后落成同一份 DOM 属性交给皮肤" />

## 同一份行为

三个适配器运行同一个状态机、同一份 `connect`，输出的 DOM 属性完全一致。仓库里有几道判据守着这条：

- 一致性套件把同一份规格（解剖、键盘表、用例）喂给三端，逐帧比对归一化后的 DOM 快照，抹不掉的差异即判失败；React 侧另有一道服务端渲染一致性判据。
- 三端在真实浏览器里采到的计算样式快照两两逐字一致。
- 三端的全局配置面逐字段对齐，配了要真能生效。

文档站每个组件页的示例多套写法并排，便于逐帧对照。三端可以在同一页面共存：诊断通道是全局的，层栈按文档共享，几套适配器的浮层叠放在同一个层栈里。状态机怎样接进各自的响应式见[状态机运行时 · 适配器里的运行时](../guide/machine#适配器里的运行时)。

## 三端怎么选

一句话：Vue 项目用 Vue 适配器，React 项目用 React 适配器，要在多个框架之间或没有框架的页面里复用同一套组件时用自定义元素。完整的取舍（团队栈、SSR、包体、可定制度）见[概念 · 三端怎么选](/concepts/choosing-adapter)。

## 三端差异对照

| 项 | Vue | React | Web Components |
| --- | --- | --- | --- |
| 包 | `@xihan-ui/vue` | `@xihan-ui/react` | `@xihan-ui/web-components` |
| 宿主依赖 | `vue` ^3.5（peer） | `react` 与 `react-dom` ^19（peer） | 无 |
| 组件形态 | 每个部件一个组件，`XhDialogRoot`、`XhDialogTrigger` | 同 Vue | 一个组件一个元素 `<xh-dialog>`，部件是作者写的节点，用 `data-xh-part` 标出 |
| 注册 | 按名称 import；也可自动引入、Nuxt 模块或全量注册 | 按名称 import | `defineXhElements()` 全量，或 `defineXhElement(tag, ctor)` 逐个 |
| 属性写法 | 模板里 kebab-case 或 camelCase 都认 | camelCase | attribute 用 kebab-case，property 用 camelCase；与 HTML 全局属性撞名的换了名，如对话框的 `role` → `dialog-role`、`title` → `title-text`，以组件页为准 |
| 受控值 | `:value` / `v-model:value` | `value` | `value` property，标量也可写 attribute |
| 初值 | `default-value` | `defaultValue` | `default-value` attribute 或 `defaultValue` property |
| 变更通知 | `@value-change` 收明细，`update:value` 只带裸值 | `onValueChange` 收明细 | `value-change` 自定义事件，明细在 `detail` |
| 带载荷的插槽 | 作用域插槽 | 函数式 children | 没有载荷；作者内容经 `slot="<名>"` 搬进部件 |
| 自己渲染结构 | 组合式函数 `useXxx()` 取 `api` | hook `useXxx()` 取 `api` | 作者本来就自己写结构 |
| 自写部件读上下文 | `useXxxContext()` | `useXxxContext()` | 不需要：标了 `data-xh-part` 的节点就是部件 |
| 行为接到自己的节点 | `asChild` | `asChild` | 不需要：任何节点标上 `data-xh-part` 即可 |
| 全局配置 | `provideXhConfig()` | `<XhConfigProvider>` | `setXhConfig()` 与 `<xh-config>` |
| 命令式服务 | 主入口 | 主入口 | `@xihan-ui/web-components/services` |
| 公开类型 | `Xh<组件名>Props` | `Xh<组件名>Props` | 元素类 `Xh<组件名>Element` 与自定义元素清单 |

## 部件命名

Vue 与 React 每个部件一个组件，一律 `Xh` 前缀 + 组件名 + 部件名（`XhDialogRoot`、`XhDialogTrigger`）；只有一个部件的组件不带部件后缀（`XhButton`、`XhSwitch`、`XhBadge`）。两端的 props 类型同名，以 `Xh<组件名>Props` 从主入口导出；插槽与函数式 children 的载荷类型（如 `DialogRootSlotProps`）、上下文类型（如 `AccordionContext`）与上下文读钩子（如 `useAccordionContext()`）同样一一对应。上下文只由库内部件提供，提供方不导出。

自定义元素的标签是 `xh-<组件名>`，结构由作者写在 Light DOM 里，用 `data-xh-part` 标出角色节点；有标准结构的元素也可以只写宿主标签。部件名与解剖一致，见[解剖与部件契约](../guide/anatomy)。

## 受控与非受控

传受控属性即受控，只传 `default*` 即非受控。两种模式下状态机都会发出变更通知；区别在于受控时组件不会自行改变，它只发出变更意图，由使用者写回新值后才真正改变。这条语义收在状态机的 `cell` 与 `watch` 中，不由各组件自行判断，见[受控与非受控：`cell`](../guide/machine#受控与非受控-cell)。受控属性每帧读取，状态机不缓存上一次的值：浮层打开时修改 `closeOnEscape` 立即生效。

<AdapterIndexControlledDiagram caption="两种模式都发同一次变更通知；非受控时状态机自己写入，受控时要等使用者写回" />

同一个受控开关的三端写法：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { XhSwitch } from "@xihan-ui/vue";
import { ref } from "vue";

const wifi = ref(true);
</script>

<template>
  <XhSwitch v-model:checked="wifi" aria-label="无线网络" />
</template>
```

```tsx [React]
import { XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

export function WifiSwitch() {
  const [wifi, setWifi] = useState(true);
  return <XhSwitch ariaLabel="无线网络" checked={wifi} onCheckedChange={({ checked }) => setWifi(checked)} />;
}
```

```html [Web Components]
<xh-switch id="wifi" checked aria-label="无线网络"></xh-switch>

<script type="module">
  const wifi = document.querySelector("#wifi");
  // 受控：不写回，开关就停在原处
  wifi.addEventListener("checked-change", (event) => {
    wifi.checked = event.detail.checked;
  });
</script>
```

:::

非受控只给初值：Vue `:default-checked="true"`，React `defaultChecked`，自定义元素 `default-checked`。

### 事件明细对象

变更的载荷三端相同，都是无头内核的明细对象：`{ open }`、`{ value }`、`{ checked }`，有的组件还带额外字段（以各组件页的事件表为准）。名字按同一条规则对应：

| 端 | 写法 | 例 |
| --- | --- | --- |
| Vue | `@<属性>-change` 收明细；另发只带裸值的 `update:<属性>`，供 `v-model:<属性>` 使用 | `@value-change`、`v-model:value` |
| React | `on<属性>Change` 回调收明细，没有第二套事件 | `onValueChange` |
| Web Components | `<属性>-change` 的 `CustomEvent`，明细在 `detail` 上，`bubbles` 与 `composed` 都为真 | `value-change` |

明细用对象而不是裸值，是为了在同一个回调里带出上下文而不破坏签名：以后多一个字段，旧的处理器照常工作。

### 初值只给非受控

`default*` 只给非受控状态提供初值，之后修改不影响当前值，只改变表单重置的落点；要换初值，Vue 与 React 换 `key`，Web Components 换一个元素。三端各在什么时候读初值见[初值的读取时机](../guide/machine#初值的读取时机)。

## 默认值一致

缺省值只在 headless 里定义一次，三端都把「没写」原样交给状态机，不各自补值：

- Vue 里需要区分「没写」的布尔 prop 声明为 `default: undefined`，模板里没写时不会被 Vue 收成 `false`；全局配置的组件级缺省按作者有没有写来判断，不看值。
- React 没传的 prop 本来就是 `undefined`。
- 自定义元素的布尔 attribute 用三态转换器：没写为 `undefined`，写 `"false"` 为 `false`，其余为 `true`。

所以缺省为真的开关在三端都写得出「关」，也都能回到缺省。以对话框默认开启的 `modal` 为例：

::: code-group

```vue [Vue]
<template>
  <XhDialogRoot :modal="false" />
</template>
```

```tsx [React]
<XhDialogRoot modal={false} />;
```

```html [Web Components]
<xh-dialog modal="false"></xh-dialog>
```

:::

全局改缺省用全局配置的 `defaults`，不要在每个调用处重复写，见下文[全局配置](#全局配置)。

## asChild 与事件取消

Vue 与 React 里支持 `asChild` 的部件可以把行为接到作者提供的单个子节点上。子节点必须恰好一个可挂载元素：Fragment 会展开后检查，仅忽略空白、注释和条件占位；零个或多个元素、元素旁并列的非空文本或数字都会明确报错，不会生成默认按钮或丢弃可见内容。需要默认按钮时移除 `asChild`，组合多个内容时提供一个实际宿主节点。

同名事件先运行作者写在部件或 `asChild` 子节点上的处理器；作者调用 `preventDefault()` 后，部件内部动作不再执行。普通回调保留全部参数，ref 的登记和清理不受事件取消影响。

自定义元素不需要 `asChild`：部件本来就是作者写的节点，换成任何标签都行（个别部件要求特定标签，如表单字段的 `label` 必须是原生 `<label>`，写错会报诊断）。要把另一台库内组件整个当作部件，在那个 `xh-*` 元素上标 `data-xh-part`，效果与 `asChild` 相同，见 [Web Components 适配器 · 结构由作者编写](./web-components#结构由作者编写)。

## 全局配置

三端各有一处全局出口，语言与文案、尺寸档、浮层落点、视觉环境与组件级缺省 `defaults` 都从这里给，嵌套的出口逐键合并、内层胜出，字段见[全局配置](../runtime/config)：

::: code-group

```vue [Vue]
<!-- App.vue：在根组件的 setup 里注入一次 -->
<script setup lang="ts">
import { provideXhConfig } from "@xihan-ui/vue";
import { zhCN } from "@xihan-ui/vue/locale";

provideXhConfig({ ...zhCN, defaults: { button: { tone: "neutral" } } });
</script>
```

```tsx [React]
import type { ReactNode } from "react";
import { XhConfigProvider } from "@xihan-ui/react";
import { zhCN } from "@xihan-ui/react/locale";

const config = { ...zhCN, defaults: { button: { tone: "neutral" } } };

export function Providers({ children }: { children: ReactNode }) {
  return <XhConfigProvider config={config}>{children}</XhConfigProvider>;
}
```

```ts [Web Components]
import { setXhConfig } from "@xihan-ui/web-components";
import { zhCN } from "@xihan-ui/web-components/locale";

// 整页一份；只作用于一棵子树时用 <xh-config> 包住它
setXhConfig({ ...zhCN, defaults: { button: { tone: "neutral" } } });
```

:::

React 的 `config` 要保持引用稳定（放在组件外，或用 `useMemo`），每次渲染都新建对象会让配置子树跟着重算。

## 子入口

行为原语、背景层、声音层与语言包放在各自的子入口，不引入就不进包：

| 子入口 | Vue | React | Web Components | 内容 |
| --- | --- | --- | --- | --- |
| `behavior` | 有 | 有 | — | 滚动锁、悬停意图、滚动观察、贴底、连敲检索与当前断点的包装，见[行为原语](../guide/behavior#在-vue-react-中使用) |
| `backgrounds` | 有 | 有 | 有 | 背景层，`@xihan-ui/backgrounds` 是可选 peer，见[背景层](../guide/backgrounds) |
| `sound` | 有 | 有 | 有 | 声音层，`@xihan-ui/sound` 是可选 peer，见[声音层](../guide/sound) |
| `locale` | 有 | 有 | 有 | 内建语言包，见[国际化](../guide/i18n#内建语言包) |

各端其余的子入口列在各自页面的「子入口一览」里。三个包都声明了 `sideEffects: false`，主入口按名称导入、由打包器摇树，不提供每个组件单独的子路径。

## 服务端渲染

- 运行时的 `isServer` 由 `typeof window === 'undefined'` 判定，服务端不挂事件、不读媒体查询。
- 组件 id 两端一致（Vue 由 `createVueIdGenerator()` 包装 Vue 的 `useId`，React 取自 `useId`），不会出现水合不匹配。
- 视觉环境属性建议在服务端就渲染到 `<html>` 上，见[安装与接入 · 服务端渲染](../installation#服务端渲染)。
- 自定义元素在 JS 到达之前不会升级，`@xihan-ui/styles` 的 `not-defined.css` 先收起浮层子树，见[皮肤与样式分层 · 升级前的形态](../guide/styling#升级前的形态)。

框架各自的接法（Nuxt 模块、React Server Components）见各端页面；整套 SSR 方案见[实践 · 服务端渲染](/practice/ssr)。

## 大型项目与二次开发

- 统一外观与行为开关写进全局配置的 `defaults`，比给每个组件包一层省事，也不会挡住组件的类型。
- 要给业务加语义（「危险操作按钮」「带权限的菜单项」）时再包一层自己的组件：Vue 与 React 用 `Xh<组件名>Props` 标注透传的属性，自定义元素在自己的模板里组合 `xh-*`。各端写法见 [Vue · 包一层自己的组件](./vue#包一层自己的组件)、[React · 包一层自己的组件](./react#包一层自己的组件)、[编写自己的元素](./authoring)。
- 皮肤与令牌的定制不经过适配器，见[皮肤与样式分层](../guide/styling)。

目录组织、按需引入与性能的整体建议见[实践 · 大型项目的组织](/practice/large-project)，二开路线见[实践 · 二次开发](/practice/extending)。

## 相关

- [组件参考](../components/)：全部组件与部件
- [connect 与属性产出](../guide/connect)
- [解剖与部件契约](../guide/anatomy)
- [状态机运行时](../guide/machine)
