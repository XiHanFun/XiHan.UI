来源：https://ui.docs.xihanfun.com/runtime/config

# 全局配置

组件的内建文案默认是英文，日期、数字与图表类组件另收 `locale`，尺寸档默认是 `md`，浮层默认落在运行时的 Portal 根上。这些值逐个实例去写既冗长又容易漏，所以每个适配器都留了一处全局出口：在应用根注入一次，子树里的组件没写的 prop 就从这里取。

全局配置管的是「组件没写时用什么」：语言、文案、尺寸档、组件级缺省、作用域禁用、浮层落点、滚动根和局部视觉环境。主题色、圆角这些属于 CSS 令牌层，文字方向走 DOM 的 `dir`，都不经过它，见下文[主题与方向不在这里](#主题与方向不在这里)。

## 概念

一个组件读某个 prop 时，从近到远找第一个给了值的地方：实例上写的值，再到组件级缺省 `defaults`，再到应用级的 `size` 与 `locale`，最后是组件自己的默认值。`disabled` 是唯一的例外，作用域里的 `true` 压过实例写的 `false`，与原生 `fieldset[disabled]` 一样。

配置可以嵌套。Vue 沿组件树、React 沿 Provider 树、Web Components 沿 DOM 祖先链，一层层逐键合并成子树看到的那一份：内层只覆盖自己写了的键，`translations` 与 `defaults` 按组件名分桶再按键合并。

> 图：一个 prop 从实例找到内置默认，第一个给了值的那层胜出；嵌套的配置先逐键并成一份

三端的出口：

| 适配器 | 出口 | 作用范围 |
| --- | --- | --- |
| Vue | `provideXhConfig(config)` | 走 provide/inject，作用于调用它的组件的子树，可以按子树再覆盖 |
| React | `<XhConfigProvider config={…}>` | 包住的子树，嵌套的 Provider 同样按子树覆盖 |
| Web Components | `setXhConfig(config)` / `<xh-config>` | 前者是模块级的一份、管整页，后者管它包住的子树，见[自定义元素侧](#自定义元素侧) |

## 快速开始

::: code-group

```ts [Vue]
// App.vue 的 <script setup> 里
import { provideXhConfig } from "@xihan-ui/vue";

provideXhConfig({
  locale: "zh-CN",
  size: "sm",
  translations: {
    "dialog": { close: "关闭" },
    "file-upload": { dropzone: "把文件拖到这里" },
  },
});
```

```tsx [React]
import { XhConfigProvider } from "@xihan-ui/react";

const config = { locale: "zh-CN", size: "sm" } as const;

export function Root() {
  return (
    <XhConfigProvider config={config}>
      <App />
    </XhConfigProvider>
  );
}
```

```ts [Web Components]
import { setXhConfig } from "@xihan-ui/web-components";

setXhConfig({
  locale: "zh-CN",
  size: "sm",
  translations: { dialog: { close: "关闭" } },
});
```

:::

不注入时组件按原路径运行，没有额外开销。内建语言包本身就是一份配置，整份交给出口即可，见[国际化 · 内建语言包](../guide/i18n#内建语言包)。

## 字段

三端的配置类型都叫 `XhConfig`，字段相同。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `locale` | `string` | BCP 47 语言标记，垫给每个声明了 `locale` 的组件：日期时间类、数字类（`number-field`、`statistic` 等）、`progress`、`heatmap`、`timestamp` 与图表组件。它决定日期与数字的写法，不切换文案；完整名单见[国际化 · 接受 locale 的组件](/guide/i18n#接受-locale-的组件)。 |
| `translations` | `XhTranslationOverrides` | 按组件 id 分桶的文案覆盖。每个组件可覆盖的键就是它 `<Pascal>Translations` 里的字段，组件页的 Props 表查得到。 |
| `size` | `'sm' \| 'md' \| 'lg'` | 尺寸档的默认值，作用于每个声明了三档 `size` 的组件，运行状态机与不运行状态机的（按钮、徽标、空状态等）都算。它与 `data-density` 是两条独立的轴：`size` 切换控件高度与字号档，密度只收紧间距。`floating-panel` 与 `resizable` 的 `size` 是一对像素数，同名不同义，不受它影响。 |
| `defaults` | 按组件名分桶的对象 | 组件级缺省 props，见下文[组件级缺省](#组件级缺省)。 |
| `disabled` | `boolean` | 作用域禁用，见下文[作用域禁用](#作用域禁用)。 |
| `portalContainer` | `() => Element \| null` | 浮层的默认落点，必须在同一个 Document 里；不配时用运行时的 Portal 根。实例上写了容器时以实例为准，见下文[浮层落点与滚动根](#浮层落点与滚动根)。 |
| `scrollRoot` | `() => HTMLElement \| null` | 真正在滚动的元素，交给模态浮层的滚动锁，见下文[浮层落点与滚动根](#浮层落点与滚动根)。 |
| `visualEnvironment` | 视觉环境控制器的选项 | 本层的八轴视觉环境，见下文[视觉环境](#视觉环境)。 |

Web Components 的 `<xh-config>` 元素上能设的是 `locale`、`size`、`translations`、`defaults`、`scrollRoot`、`portalContainer`，外加八个视觉轴属性；`disabled` 由 `<xh-fieldset>` 或原生 `fieldset[disabled]` 压进子树，`visualEnvironment` 只在 `setXhConfig` 里给。

## 出口与工具函数

| 适配器 | 导出 | 签名 | 说明 |
| --- | --- | --- | --- |
| Vue | `provideXhConfig` | `(config: MaybeRefOrGetter<XhConfig>) => void` | 只能在 `setup` 里调。传 ref 或 getter 才能在运行期切换，见[运行期切语言](#运行期切语言) |
| Vue | `useXhConfig` | `() => ComputedRef<XhConfig>` | 当前作用域已与外层合并的配置；没注入时是空对象 |
| Vue | `withXhConfig` | `(component, props) => props` | 把配置并进一份 props，只能在 `setup` 里调，见[扩展与二次开发](#扩展与二次开发) |
| React | `XhConfigProvider` | `{ config: XhConfig, children? }` | 与外层 Provider 合并后交给子树 |
| React | `useXhConfig` | `() => XhConfig` | 当前作用域已合并的配置；没有 Provider 时是空对象 |
| React | `withXhConfig` | `(component, props) => props` | 同 Vue，内部读 context，只能在渲染期调 |
| 三端 | `mergeXhConfig` | `(base, over) => XhConfig` | 两层逐键合并，规则见[作用域：全局与局部](#全局与局部作用域) |
| Web Components | `setXhConfig` | `(config: XhConfig) => void` | 整份替换全局配置，不做深合并 |
| Web Components | `getXhConfig` | `() => Readonly<XhConfig>` | 读全局那一份，不含任何 `<xh-config>` |
| Web Components | `resolveXhConfig` | `(node) => XhConfig` | 某个节点看到的配置：从全局起，沿逻辑祖先链逐层并入每个 `<xh-config>`，落在禁用的原生 `fieldset` 里时另并上 `disabled: true` |
| Web Components | `onXhConfigChange` | `(listener, host?) => () => void` | 订阅配置变化，返回退订函数；给了 `host` 只在它所在子树的配置变了（以及全局配置变了）时收到 |

另有给自写元素用的 `XhConfigController`、`XhConfigScope` 与 `notifyXhConfigChange`，从 `@xihan-ui/web-components/authoring` 导出，见[扩展与二次开发](#扩展与二次开发)。

## 运行期切语言

Vue 侧传入 ref 或 getter，不传裸对象：注入的是 `MaybeRefOrGetter<XhConfig>`，给了响应式来源，切换语言时使用这些文案的组件随之重渲染。

```ts
import { provideXhConfig } from "@xihan-ui/vue";
import { enUS, zhCN } from "@xihan-ui/vue/locale";
import { computed, ref } from "vue";

const lang = ref<"zh" | "en">("zh");
provideXhConfig(computed(() => (lang.value === "zh" ? zhCN : enUS)));
```

传裸对象也能用，但从此固定，这是最常见的误用。React 侧把新的一份交给 `XhConfigProvider` 的 `config`，随渲染生效；自定义元素侧再调一次 `setXhConfig(enUS)`，已挂载的元素随之重渲染。

命令式服务（对话框、通知、进度条）自带宿主，不在组件树里，切语言时要另外推给它们，见[命令式服务 · 切换语言](./services#切换语言)。

## 文案的合并方式

`translations` 按键合并而不是整块替换：全局给 `{ close: '关闭', open: '展开' }`、实例给 `{ close: '收起' }`，组件最终拿到 `{ close: '收起', open: '展开' }`。全局只写要改的那几条，不必抄全一个组件的文案。

取值顺序是：实例的 `translations` > 最近一层配置里这个组件那一桶 > 外层配置 > 组件内建的英文。

## 全局与局部作用域

Vue 侧就是 provide/inject，React 侧是嵌套的 `XhConfigProvider`，因此按组件树作用域生效，不是全局单例。同一个应用里可以在不同子树注入不同配置：整站中文，某个内嵌的第三方面板保持英文，各自注入即可。

嵌套注入逐键合并，不整份遮蔽：内层只写 `translations` 时，外层的 `locale` 与 `size` 仍然生效；同一个组件下的文案与组件级缺省也按键合并，内层只覆盖它写了的条目。键缺席与写成 `undefined` 都视为该层没声明。

```ts
// 应用根
provideXhConfig({ locale: "zh-CN", size: "sm" });

// 某个子树中：只改文案，locale 与 size 仍从外层继承
provideXhConfig({ translations: { dialog: { close: "Close" } } });
```

`mergeXhConfig(base, over)` 就是这条规则本身，三端各导出一份。自己要预先拼好一份配置（比如语言包加上业务覆盖）时直接用它：

```ts
import { mergeXhConfig } from "@xihan-ui/vue";
import { zhCN } from "@xihan-ui/vue/locale";

const appConfig = mergeXhConfig(zhCN, {
  size: "sm",
  translations: { "file-upload": { dropzone: "把文件拖到这里" } },
});
```

## 组件级缺省

组件级缺省写在 `defaults` 里，按组件名分桶。实例没写的 prop 取这里的值，优先于应用级的 `size` 与 `locale`；嵌套的出口按组件逐键合并，内层胜出。只收外观与行为开关：`value`、`default*` 初值、`on*` 回调与 `translations` 写在这里不生效（文案走 `translations`）。

```ts
provideXhConfig({
  defaults: {
    "text-field": { variant: "subtle", clearable: true },
    "button": { tone: "neutral" },
  },
});
```

React 同样写进 `XhConfigProvider` 的 `config`。没在模板上写的布尔 prop 同样取得到缺省：Vue 的裸 `Boolean` 没传时是 `false`，Web Components 的布尔属性交给状态机前多半也收成了 `false`，适配器会分辨这是「作者没写」还是「作者写了 false」。自定义元素的 `defaults` 是对象，经 `<xh-config>` 的 property 或 `setXhConfig` 设置：

```js
document.querySelector("xh-config").defaults = {
  "text-field": { variant: "subtle", clearable: true },
  "button": { tone: "neutral" },
};
```

## 作用域禁用

`disabled: true` 让子树里声明了 `disabled` 的组件一律禁用，与原生 `fieldset[disabled]` 同一条语义：外层禁用后，实例自己写 `false` 也拦不住；内层配置显式写 `disabled: false` 才撤得掉。[字段集](../components/fieldset)的禁用就是经它压进子树的，字段集的第一个图例不吃本组的禁用。

作者写的原生 `<fieldset disabled>` 也算一层作用域禁用：浏览器只禁得了里面的原生表单控件，库内控件经配置一起按禁用处理，判法与浏览器相同。`scrollbar` 不吃作用域禁用，它只认实例上写的 `disabled`，所以选择器列表里内嵌的滚动条不会随控件一起停用。

## 浮层落点与滚动根

`portalContainer` 指定同一 Document 内的浮层目标。返回 `null` 时用运行时的默认落点；它不负责切换 Scope，跨 Document 的目标会失败。Vue 与 React 写进配置；Web Components 写进 `setXhConfig`，或经 `<xh-config>` 的 property 设置，作用于它的子树。

单个浮层也可以另给落点，三端写法各顺各的框架：Vue 组件的 `container` 收节点（模板 ref 拿到的就是节点，Drawer 另收选择器串），React 组件的 `container` 收取值函数（渲染期不读 ref），Web Components 元素的 `portalContainer` 收取值函数。全局配置这一层三端都是取值函数。

`scrollRoot` 是实际滚动的元素。宿主把滚动移进内容容器（`body` 本身不滚动）时必须提供，否则模态浮层的滚动锁是空操作。返回 `null` 明确锁定页面，不自动探测后代滚动容器；同一 Document 的并行锁必须指向同一规范化目标。Web Components 的模态浮层在打开时现读它，改了之后下一次打开生效。

::: details Vue DatePicker 的 Scope 与落点

Vue `DatePicker` 从实际渲染出的根节点建立运行时 Scope：整棵应用挂在 iframe 内时，即使不配置 `portalContainer`，浮层、LayerRegistry、定位与滚动条也都留在该 iframe Document。显式容器必须属于同一 Document；该组件需要默认落点时应省略字段，显式 getter 返回 `null` 或其他非 Element 值会失败。组件不会为了迁就无效目标改绑来源 Scope，也不会回落主页面的全局 `document`。目标 getter 只会在真实根和同轮渲染树中的兄弟 ref 都已提交、浮层真正选择 Portal 落点时读取。初始展开的服务端输出与客户端 hydration 首帧都先保留来源内结构，运行时就绪后再执行同 Document 搬运。

:::

服务端直出时，所有浮层都在来源位置原地输出，不写进 `body`：服务端没有运行时落点，客户端的落点却是 `portalContainer` 或运行时容器，两边对不上，按落点水合会把同页多个浮层的节点认错。Vue 的 hydration 首帧同样原地渲染，挂载后搬到落点；纯客户端挂载直接落在落点。React 服务端同样原地输出。

## 视觉环境

`visualEnvironment` 把一棵子树交给一台局部的视觉环境控制器。它必须显式给出所管的 DOM 根 `root`，不推测出口对应的元素；嵌套的出口自动接父控制器，局部 `motion` 只投影当前根、不修改全局 JS override。物理 Portal 由 Core 从该根桥接已解析的八轴到实例壳，适配器不另存一份视觉状态。控制器本身见[设计令牌与主题](../guide/theme#父作用域、portal-与回收)。

```ts
provideXhConfig({
  locale: "zh-CN",
  visualEnvironment: {
    root: workspaceElement,
    initial: { mode: "dark", density: "compact", motion: "reduce" },
  },
});
```

React 写进 `XhConfigProvider` 的 `config`，字段相同。Provider 按 `visualEnvironment` 这个对象的身份决定要不要重建控制器，每次渲染都新建一个对象就会每次重建，所以要把它放进 `useMemo` 或模块常量。

自定义元素的 `<xh-config>` 本身就是 Light DOM 局部 scope，八轴直接写成属性：

```html
<xh-config
  mode="dark"
  brand="acme"
  density="compact"
  direction="rtl"
  contrast="more"
  motion="reduce"
  transparency="reduce"
  material="liquid"
>
  <my-workspace></my-workspace>
</xh-config>
```

| 属性 | 取值 |
| --- | --- |
| `mode` | `light` / `dark` / `system` |
| `brand` | 品牌标识 |
| `density` | `comfortable` / `compact` |
| `direction` | `ltr` / `rtl`，控制器把结果投影到标准的 `dir` 属性 |
| `contrast` | `default` / `more` / `system` |
| `motion` | `default` / `reduce` / `system` |
| `transparency` | `default` / `reduce` / `system` |
| `material` | `standard` / `liquid` |

只改这八个属性不会叫醒子树里的元素重算配置，它们由控制器写到节点上、靠 CSS 生效。`<xh-config>` 的局部 `motion` 只降低该子树的 CSS 动效，不隐式调用全局 `setMotionOverride`。应用根需要同时驱动 JS 动画时，用 `setXhConfig({ visualEnvironment: { root, initial, motionSink } })` 显式绑定。

## 自定义元素侧

两条出口，语义与 Vue 侧一一对应：`setXhConfig` 管理整页，`<xh-config>` 管理一棵子树。前者是模块级单例，后者沿 DOM 祖先链解析：Vue 侧查找组件树，这里查找 DOM 树，合并规则完全一致。取值顺序是：元素上的 property > 最近一个 `<xh-config>` > 外层 `<xh-config>` > `setXhConfig` 的全局值 > 组件内建默认。

```html
<script type="module">
  import { setXhConfig } from '@xihan-ui/web-components'

  setXhConfig({ locale: 'zh-CN', size: 'sm' })
</script>

<!-- 这一小块保持英文，size 仍从全局继承 -->
<xh-config id="panel">
  <xh-dialog>…</xh-dialog>
</xh-config>

<script type="module">
  document.getElementById('panel').translations = { dialog: { close: 'Close' } }
</script>
```

`locale` 与 `size` 两条属性写在标签上即可；`translations`、`defaults` 是对象，`scrollRoot`、`portalContainer` 是函数，只能通过 property 设置。子树中每个元素都沿祖先链解析，运行状态机与不运行状态机的组件一致。`<xh-config>` 自身不渲染任何内容，也不接线任何角色节点：它是 `display: contents`，布局上完全让开。

浮层打开后内容搬进 Portal 落点，里面的元素照它们在原来 DOM 里的位置解析：Portal 实例壳登记了来源，解析走到壳时跳回来源接着往上找，与 Vue 侧浮层沿组件树取配置一致。包着对话框的 `<xh-config>` 因此照样管得到对话框里的下拉、开关与文案，打开期间改它，搬走的元素跟着更新；浮层里再放的 `<xh-config>` 承接外层的视觉环境，禁用的 `xh-fieldset` 也压进组里开的浮层内容。

`setXhConfig` 是整份替换（不深合并），修改一处要传入整份配置，比如 `setXhConfig({ ...getXhConfig(), locale: "en-US" })`；`<xh-config>` 之间以及它与全局配置之间才是逐键合并。

运行状态机的元素把沿祖先链解析到的那份结果缓存起来：状态机每读一个 prop 都要经过这一步，而解析一次要逐层往上找配置作用域。缓存在全局那份改了、任一 `<xh-config>` 改了或进出文档时整体作废，元素自己被搬到另一棵子树时随断开重连作废。因此**改配置要走 `setXhConfig` 或 `<xh-config>` 的 property**，就地改写已经交出去的那个配置对象不会被看见。这一条本来就成立（子树里已挂载的元素也不会因此重渲），缓存只是让它更明显。

## 主题与方向不在这里

主题属于 CSS 令牌层：切换主题是修改 CSS 自定义属性、切换 `data-theme` 等属性，随 DOM 继承，局部主题天然可以嵌套，与这份配置无关。

方向也不在这里。`dir` 走 DOM：写在 `<html dir="rtl">` 或任意祖先上即可，行为层从计算样式读取，皮肤中的 `[dir='rtl']` 规则也随之生效。在配置里再加 JS 侧的 `dir` 只会多一条不一致的通道。

Vue 与 React 的浮层搬到 Portal 时，每个实例会把逻辑来源最近声明的 `data-theme`、`data-brand`、`data-density`、`data-contrast`、`data-motion`、`data-transparency`、`data-material` 和 `dir` 投影到自己的无盒壳，并复制来源解析出的 CSS 自定义属性；共享 Portal 根不带这些属性。同一落点里的两个局部主题因此互不覆盖。来源没有声明的轴与变量继续继承显式 `portalContainer`，普通计算样式不会被复制。

Web Components 的浮层展开后同样搬进所属 Document 的运行时 Portal（或 `portalContainer` 给的落点），使用独占无盒壳桥接上述视觉轴，关闭或断连后恢复作者原位置。

`shape` 是组件自身形态，不是主题环境轴。系统 `prefers-reduced-transparency` 媒体路径在同一浏览器中天然同时作用于来源与 Portal；`data-transparency="reduce"` 是同源的显式视觉轴，令牌层会在该局部范围将材质实体化并由实例壳继承，业务皮肤也可消费它扩展自己的非材质降级。

## 进阶与大型项目建议

- **一份配置一个模块**。把语言包、业务文案覆盖、`size` 与 `defaults` 收在一个模块里用 `mergeXhConfig` 拼好，应用根、命令式服务和测试夹具都从这里取，不在各处各写一份。
- **`defaults` 是设计规范的落点**。团队约定「表单一律 `subtle` 外观、按钮默认中性语气」时写进 `defaults`，比在每个实例上写可靠，也比再包一层组件轻。它不收 `value` 与回调，业务状态不要往里放。
- **服务要单独喂**。Vue 与 React 的命令式服务不在组件树里，把同一份配置（或同一个 getter）交给服务的 `config`；Web Components 的服务按 DOM 祖先链取，不用另传。见[命令式服务](./services)。
- **React 侧保持 `config` 身份稳定**。Provider 按 `config` 的身份重新合并，`visualEnvironment` 的身份还决定控制器是否重建，内联对象会让整棵子树每次渲染都重算一遍。放进 `useMemo` 或模块常量。
- **嵌入别人的子应用**。微前端或内嵌面板各自注入一层局部配置即可，外层的 `locale` 与 `size` 自然继承，不需要在子应用里重复写。
- **不要就地改配置对象**。三端都按「新的一份」识别变化，改对象里的字段不会触发重渲。

## 扩展与二次开发

自己写的组件也可以吃同一份配置：

::: code-group

```vue [Vue]
<!-- MyPanel.vue -->
<script setup lang="ts">
import { useXhConfig, withXhConfig } from "@xihan-ui/vue";

const props = defineProps<{ dense?: boolean; size?: "sm" | "md" | "lg" }>();

// 没写的 dense 取 defaults["my-panel"].dense，没写的 size 取应用级 size
const merged = withXhConfig("my-panel", props);
const config = useXhConfig(); // config.value.locale 等
</script>

<template>
  <section :data-size="merged.size" :data-dense="merged.dense || undefined">
    <slot />
  </section>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { useXhConfig, withXhConfig } from "@xihan-ui/react";

interface MyPanelProps { dense?: boolean; size?: "sm" | "md" | "lg"; children?: ReactNode }

export function MyPanel(props: MyPanelProps) {
  // 没写的 dense 取 defaults["my-panel"].dense，没写的 size 取应用级 size
  const merged = withXhConfig("my-panel", props);
  const { locale } = useXhConfig();
  return (
    <section data-size={merged.size} data-dense={merged.dense || undefined} lang={locale}>
      {merged.children}
    </section>
  );
}
```

```ts [Web Components]
import type { PropertyValues } from "@xihan-ui/web-components/authoring";
import { registerElement, XhConfigController, XhReactiveElement } from "@xihan-ui/web-components/authoring";

class MyPanel extends XhReactiveElement {
  private readonly config = new XhConfigController(this);

  protected override update(changed: PropertyValues): void {
    super.update(changed);
    // 沿祖先链现解析：全局配置并上外层 <xh-config>
    const { size, defaults } = this.config.config;
    this.dataset.size = (defaults?.["my-panel"]?.size as string | undefined) ?? size ?? "md";
  }
}

registerElement("my-panel", MyPanel);
```

:::

配置里给自己的组件开一个桶即可：`defaults: { "my-panel": { dense: true } }`。`withXhConfig` 的第一个参数就是桶名，`translations` 同样按这个名字取文案。

Web Components 侧还能让自己的元素当一层配置作用域：元素带一个 `xhConfig` 字段（实现 `XhConfigScope`）就会被祖先链解析认出来，改了它调 `notifyXhConfigChange(this)` 让子树重画。设计器单独设语言就是这样做的，完整写法见[编写自己的元素 · 元素自己当配置作用域](../adapters/authoring#元素自己当配置作用域)。

## 常见问题

**改了配置，组件没变化。** Vue 侧检查是不是传了裸对象，要传 ref 或 getter；React 侧检查是不是把同一个对象改了字段再传回去；Web Components 侧检查是不是改了 `getXhConfig()` 拿到的对象，要重新 `setXhConfig`。

**命令式服务里的按钮还是英文。** 服务不在组件树里，取不到 `provideXhConfig` / `XhConfigProvider`，要把配置交给服务的 `config`，见[命令式服务](./services)。

**给 `floating-panel` 配了 `size: 'sm'` 没反应。** 它和 `resizable` 的 `size` 是像素尺寸，应用级 `size` 刻意不填进去；要统一它们的默认尺寸，写在 `defaults` 里。

**`defaults` 里写了 `value` 或 `onChange` 不生效。** 这是设计如此：值归实例或表单，回调各有去处，组件级缺省只收外观与行为开关。

**禁用了外层，内层某个按钮想保持可用。** 实例写 `disabled={false}` 拦不住作用域禁用，要在它外面再包一层配置并写 `disabled: false`。

## 延伸阅读

- [国际化](../guide/i18n)：内建语言包与文案键
- [设计令牌与主题](../guide/theme)：主题与视觉环境控制器
- [命令式服务](./services)：服务的配置怎么喂
- [编写自己的元素](../adapters/authoring)：自写元素读配置、当配置作用域
- [大型项目实践](../practice/large-project)：配置在大型应用里的组织方式
