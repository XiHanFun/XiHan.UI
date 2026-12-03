来源：https://ui.docs.xihanfun.com/concepts/web-components

# Web Components

Web Components 是浏览器原生提供的一组组件化标准：自己定义一个 HTML 标签，给它行为与外观，在任何页面、任何框架里像 `<button>` 一样使用。本页先讲这组标准本身，再讲 `@xihan-ui/web-components` 为什么选了一种不常见的用法：Light DOM 行为宿主。

## Web Components 是什么

它不是一个库，而是几项可以单独使用的浏览器标准：

| 标准 | 做什么 | MDN |
| --- | --- | --- |
| Custom Elements | 用 `customElements.define(name, class)` 注册自定义标签，类里写生命周期回调：连上文档 `connectedCallback`、离开文档 `disconnectedCallback`、被观察的属性变了 `attributeChangedCallback`；标签名必须带连字符 | [使用自定义元素](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components/Using_custom_elements) |
| Shadow DOM | 给元素挂一棵与外部隔离的「影子树」：里面的结构外面查不到，外面的 CSS 进不来，里面的 CSS 也漏不出去 | [使用影子 DOM](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components/Using_shadow_DOM) |
| `<template>` 与 `<slot>` | `<template>` 里的标记被解析但不渲染，按需克隆；`<slot>` 是影子树里的占位，元素的子节点按名字投影进去 | [使用模板和插槽](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components/Using_templates_and_slots) |

和它们配合的还有两组老概念：

- **attribute 与 property。** attribute 是写在 HTML 标签上的，值永远是字符串；property 是 JS 对象上的字段，可以是任何类型。原生元素会让两者同步（`<input value>` 与 `input.value`），自定义元素要自己定这条规则。
- **自定义事件。** 元素用 `new CustomEvent(type, { detail, bubbles, composed })` 往外报告变化，`detail` 带数据，`bubbles` 让它沿 DOM 冒泡，`composed` 让它穿过影子边界，见 [CustomEvent](https://developer.mozilla.org/zh-CN/docs/Web/API/CustomEvent)。

一个最小的自定义元素，只用到 Custom Elements：

::: code-group

```ts [my-greeting.ts]
class MyGreeting extends HTMLElement {
  static observedAttributes = ["name"];

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  private render() {
    this.textContent = `你好，${this.getAttribute("name") ?? "世界"}`;
  }
}

customElements.define("my-greeting", MyGreeting);
```

```html [index.html]
<my-greeting name="小明"></my-greeting>
<script type="module" src="./my-greeting.js"></script>
```

:::

再加上 Shadow DOM、`<template>` 与 `<slot>`，就是常见的「封装型」写法：结构与样式都藏在影子树里，使用者只往插槽里填内容：

::: code-group

```html [index.html]
<template id="card-template">
  <style>
    .card { padding: 16px; border: 1px solid currentcolor; }
  </style>
  <div class="card">
    <slot name="title"></slot>
    <slot></slot>
  </div>
</template>

<my-card>
  <h3 slot="title">标题</h3>
  正文投影进默认插槽。
</my-card>
```

```ts [my-card.ts]
class MyCard extends HTMLElement {
  constructor() {
    super();
    const template = document.querySelector<HTMLTemplateElement>("#card-template");
    if (template)
      this.attachShadow({ mode: "open" }).append(template.content.cloneNode(true));
  }
}

customElements.define("my-card", MyCard);
```

:::

## 解决什么问题

框架组件只能在同一个框架里用：Vue 组件放不进 React 应用，反过来也一样。自定义元素是浏览器认的标签，HTML 认识它，所有框架也就都认识它：后端模板、CMS 正文、静态页面、任意框架的应用里写同一个标签即可。它的生命周期由浏览器管理，不依赖任何运行时，元素可以先出现在 HTML 里，脚本晚到时再「升级」成带行为的元素。

## 优缺点

| 优点 | 代价 |
| --- | --- |
| 浏览器原生，不挑宿主框架，也可以完全不用框架 | 没有内建的响应式与模板，状态与渲染要自己写或借助基类 |
| 一个标签就是一个组件，HTML 里直接写，适合 CMS 与静态页 | attribute 只能是字符串，数组、对象、函数只能经 property 赋值 |
| Shadow DOM 提供真正的样式与结构隔离 | 隔离也挡住了外部 CSS、表单关联与 `aria-labelledby` 这类跨边界的 id 引用 |
| 生命周期由浏览器驱动，脚本晚到时自动升级 | 升级之前元素没有行为与样式，要处理这段窗口 |
| 标准稳定，不随某个框架的版本变化 | 在框架里用时，事件绑定、property 传值的写法各框架略有差异 |

## 适用场景

- 页面由 CMS、静态站点生成器或服务端模板产出，没有前端框架。
- 同一套组件要给几个技术栈不同的团队或微前端子应用共用。
- 框架只是局部使用，大部分页面是普通 HTML。
- 想把交互组件交给不写前端框架的同事：他们只需要写 HTML。

## 本库怎么落地

`@xihan-ui/web-components` 把同一套[无头内核](/concepts/headless)封装成原生自定义元素，但**不用 Shadow DOM**：结构由作者写在 Light DOM 里，用 `data-xh-part` 标出每个节点担任哪个部件；元素只负责发现这些节点，把状态机算出的属性与事件写上去。它不依赖任何框架，响应式基类 `XhReactiveElement` 是自研的。

### 为什么是 Light DOM

| | Shadow DOM 封装型 | 本库的 Light DOM 行为宿主 |
| --- | --- | --- |
| 结构在哪 | 元素自己的影子树里，外面查不到 | 作者写在文档里，DevTools 里直接可见 |
| 外部 CSS | 进不去，只能经 `::part()` 与 CSS 自定义属性 | 皮肤与项目 CSS 按 `data-scope` / `data-part` 直接选中 |
| 换标签、插节点 | 由组件决定 | 由作者决定：触发器可以是 `<a>`，标题可以是 `<h2>` |
| ARIA 的 id 关联 | `aria-labelledby` 等引用跨不过影子边界 | 同一文档里照常关联 |
| 表单 | 要借助额外的表单关联机制 | 原生 `<input>`、`<label>` 照常参与表单与重置 |
| 代价 | 使用者写得少 | 作者要把结构写对，所以元素会校验部件契约 |

本库的定位是「行为可以复用、外观完全由使用者决定」，Light DOM 与这个定位一致：Vue、React 与自定义元素在 DOM 上产出完全相同的属性，同一份皮肤 CSS 同时作用于三端。

### 作者写结构，元素写属性

```html
<xh-dialog>
  <button data-xh-part="trigger">打开对话框</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h2 data-xh-part="title">确认操作</h2>
      <p data-xh-part="description">这条操作不可撤销。</p>
      <button data-xh-part="close-trigger" aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>
```

`data-xh-part` 是作者的**声明**（这个节点担任 trigger），升级接线后元素写上的 `data-scope` / `data-part` 是**事实**（它已经被接为 trigger）。两个属性分开，才分得清「写了但没接上」与「已经接上」：缺了必备部件报 `wc.missing-part`，部件名不在解剖里报 `wc.unknown-part`，标签写错报 `wc.wrong-part-tag`，都经[诊断通道](/guide/diagnostics)报告。

> 图：从作者写下的 HTML 到接好线的元素：升级前由 not-defined.css 收起浮层，注册后元素发现角色节点、建状态机、写属性，状态变化以 CustomEvent 报出

有标准结构的元素也可以一个部件都不写，元素按标准结构自己生成部件树，与 Vue / React 不写插槽时的缺省结构出自同一个结构函数：

```html
<xh-switch aria-label="Wi-Fi" default-checked></xh-switch>
```

### 注册：`defineXhElements()` 与按需注册

主入口的 `import` 不注册任何元素，要显式调用一次。全量注册一行搞定；只用几个元素时逐个注册，打包结果里只留用到的元素类：

::: code-group

```ts [全量注册]
import { defineXhElements } from "@xihan-ui/web-components/define";
import "@xihan-ui/styles";

defineXhElements();
```

```ts [按需注册]
import { defineXhElement, XhDialogElement, XhSwitchElement } from "@xihan-ui/web-components/define";
import "@xihan-ui/styles";

defineXhElement("xh-dialog", XhDialogElement);
defineXhElement("xh-switch", XhSwitchElement);
```

:::

两种方式走同一张注册表：同版本重复注册直接返回；同一个标签已被别的版本或别的代码占用时抛错，不会静默覆盖；没有 `customElements` 的环境（服务端渲染）静默跳过。`defineXhElement` 的标签与元素类由 `XhElementTagMap` 约束，写错一侧类型检查不通过；元素内部组合了别的库内元素时，那些元素随之注册。标记里另外嵌套的 `xh-*` 元素要各自注册。

### attribute、property 与事件

attribute 用 kebab-case，property 用 camelCase；数组、对象、函数只能经 property 赋值。布尔 attribute 是三态：不写为 `undefined`（用组件缺省值），写 `"false"` 为 `false`，其余写法为 `true`。这样缺省为真的开关（比如对话框的 `modal`）也写得出「关」：

```html
<xh-dialog default-open modal="false"></xh-dialog>
```

```js
const sw = document.querySelector("xh-switch");
sw.checked = true; // 受控：之后由你决定 checked
sw.addEventListener("checked-change", (e) => {
  sw.checked = e.detail.checked; // 明细在 detail 上：{ checked }
});
```

变化以 `CustomEvent` 派发，事件名是 kebab-case，`bubbles: true, composed: true`，`detail` 与 Vue、React 收到的明细对象相同。

### `slot` 与 `<template>` 在这里的用法

没有影子树，就没有原生 `<slot>` 的投影。走标准结构时，作者在宿主的直接子节点上写 `slot="<名>"`，元素把它搬进对应的部件；它借用的是 `slot` 这个属性名，搬运由元素完成。

`<template>` 用来延迟构建内容：浮层与折叠类元素的 `content` 里写一个 `<template>`，首次打开才克隆，配合 `lazy-mount`、`unmount-on-exit` 决定何时挂载与卸载。解析 HTML 时模板里的节点不会实例化，首屏省下这部分开销。

### 升级之前

脚本到达之前元素还没升级，`data-scope` / `data-part` 都还没写，浮层的内容会以裸文本出现在页面流里。`@xihan-ui/styles` 的 `not-defined.css` 用 [`:defined`](https://developer.mozilla.org/zh-CN/docs/Web/CSS/:defined) 伪类配合作者写的 `data-xh-part`，在升级前先收起浮层子树，见[皮肤与样式分层](/guide/styling)。

### 自定义元素清单（CEM）

包里附带 `custom-elements.json`，格式是社区约定的 [Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest)，`package.json` 的 `customElements` 字段指向它。清单列出每个元素的标签名、attribute、property、事件、部件（`cssParts` 一栏对应 `data-part` 名；Light DOM 下没有 `::part()`）与 CSS 自定义属性。编辑器插件与框架的类型生成工具读它即可得到补全与类型提示，清单随构建生成，与元素同版。

### 全局配置与自己写元素

整页一份的配置用 `setXhConfig`，只管一棵子树用 `<xh-config>` 元素，它本身就是一层配置作用域，见[全局配置 · 自定义元素侧](/runtime/config#自定义元素侧)。要写同样形态的第三方元素（比如设计器），用 `@xihan-ui/web-components/authoring` 公开的基类、属性转换器与事件派发函数，见[编写自己的元素](/adapters/authoring)。

## 怎么取舍

| 选项 | 选它的代价 | 建议 |
| --- | --- | --- |
| 全量注册 `defineXhElements()` | 全部元素进包 | 原型、后台、CMS 插件这类不在意首包的场景 |
| 按需注册 `defineXhElement(tag, ctor)` | 要逐个列出用到的元素 | 面向公众、在意加载速度的页面 |
| 手写完整结构 | 写得多，要对着组件页的解剖写 | 要换标签、插自定义节点、精确控制 DOM 时 |
| 只写宿主标签，走标准结构 | 结构细节交给元素 | 结构固定的控件，先这样写，不够再手写 |
| 在 Vue / React 项目里用自定义元素 | 事件、property 的写法不如该框架的适配器顺手 | 只在多框架共用、或页面里有 CMS 片段时；单一框架的项目用对应适配器 |

## 常见误区

- **只 `import` 了包，元素不工作。** 主入口不注册，要调用 `defineXhElements()` 或 `defineXhElement()`。
- **把数组写进 attribute。** `default-value="['a']"` 只是一个字符串；数组与对象经 property 赋值，状态第一次被写入之前赋 `default*` 都算数。
- **监听 `openChange`。** 事件名是 kebab-case 的 `open-change`。
- **以为 `slot="x"` 是原生插槽投影。** 这里没有影子树，搬运由元素完成，只在走标准结构的部件上生效。
- **展开后在宿主里查浮层节点。** 浮层打开时 positioner 会搬到 Portal 落点，要持有部件引用或从 `ownerDocument` 查。
- **嵌套的 `xh-*` 没注册。** 没注册的标签只是普通的未知元素，不会报错，也不会有行为。

## 延伸阅读

- [MDN · Web Components](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components)
- [MDN · CustomElementRegistry.define()](https://developer.mozilla.org/zh-CN/docs/Web/API/CustomElementRegistry/define)
- [MDN · `<template>`](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Element/template)、[`<slot>`](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Element/slot)
- [HTML 标准 · 自定义元素](https://html.spec.whatwg.org/multipage/custom-elements.html)
- [维基百科 · Web Components](https://en.wikipedia.org/wiki/Web_Components)
- 本站：[Web Components 适配器](/adapters/web-components)、[解剖与部件契约](/guide/anatomy)、[三端怎么选](/concepts/choosing-adapter)
