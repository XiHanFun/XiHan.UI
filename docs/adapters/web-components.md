# Web Components 适配器

`@xihan-ui/web-components` 把同一套无头内核封装为原生自定义元素，不要求任何框架。它采用一种不常见的形态：Light DOM 行为宿主。结构由作者编写（有标准结构的元素也可以自己生成），元素只负责发现角色节点并写入属性与事件。响应式基类为自研（`XhReactiveElement`），不依赖任何第三方运行时。

三端共用的约定（同一份行为、受控与非受控、全局配置、子入口、服务端渲染）见[三端共同约定](./)，本页只写自定义元素的接法与独有部分。自定义元素、Shadow DOM 这些标准本身是什么，见[概念 · Web Components](/concepts/web-components)。

## 依赖

没有框架 peer：原生自定义元素，不要求任何框架。`@xihan-ui/backgrounds`、`@xihan-ui/sound` 与 `@xihan-ui/code-highlight` 是可选 peer，不使用背景效果、音效与代码着色时不需要安装。

## 快速开始

```ts
// main.ts
import { defineXhElements } from "@xihan-ui/web-components/define";
import "@xihan-ui/styles";

defineXhElements();
```

```html
<xh-dialog trigger-text="打开" title-text="确认操作" description="这条操作不可撤销。"></xh-dialog>
```

对话框有标准结构：不写部件时按这几个 attribute 生成触发钮、面板与页脚。要自己排结构时把部件写进 Light DOM，见下文[结构由作者编写](#结构由作者编写)。

## 引入与注册

```ts
import { defineXhElements } from "@xihan-ui/web-components/define";

defineXhElements(); // 注册全部 xh-* 元素
```

主入口的 `import` 本身不注册，必须显式调用这一行。注册是幂等的：同版本重复调用直接返回；同标签不同版本，或标签已被非 XiHan.UI 代码占用，都会抛错而不是静默覆盖。无 `customElements` 的环境（SSR）静默跳过。

只用到其中几个元素时逐个注册。每个元素类都从 `./define` 导出，`defineXhElement` 与全量注册走同一张注册表，幂等与冲突规则相同；标签与元素类由 `XhElementTagMap` 约束，写错一侧类型检查不通过：

```ts
import { defineXhElement, XhStatisticElement, XhTableElement } from "@xihan-ui/web-components/define";

defineXhElement("xh-statistic", XhStatisticElement);
defineXhElement("xh-table", XhTableElement);
```

只引用到的元素类进打包结果，其余随摇树去掉。元素类在 `static dependencies` 里登记的组合元素（标准结构里生成的另一台库内组件，如条件行里的 `<xh-select>`）随宿主递归注册。标记里自己嵌套的其它 `xh-*` 元素要各自注册，没注册的标签只是普通的未知元素。元素自己接线的内嵌部件（日期选择器里的日期输入与日历、选择器里的标签、侧边导航的名称提示）不在此列：它们的状态机跑在宿主身上，不用注册对应的元素。

| 写法 | 适合 | 代价 |
| --- | --- | --- |
| `defineXhElements()` | 原型、CMS 页面、用到的元素多且不固定 | 全部元素进产物 |
| `defineXhElement(tag, ctor)` | 应用、组件包，用到的元素清楚 | 每个用到的标签写一行 |

背景层单独注册，见下文[子入口一览](#子入口一览)。

## 结构由作者编写

```html
<xh-dialog>
  <button data-xh-part="trigger">打开对话框</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h3 data-xh-part="title">确认操作</h3>
      <p data-xh-part="description">这条操作不可撤销。</p>
      <button data-xh-part="close-trigger" aria-label="关闭">✕</button>
    </div>
  </div>
</xh-dialog>
```

接线后元素会向这些节点写入 `data-scope` / `data-part` / `aria-*` / `data-state` 与事件处理器，在 DevTools 中可以直接查看。`data-xh-part` 是作者的声明，`data-scope` / `data-part` 是库写上去的投影，皮肤按后者选中节点。

<AdapterWcPartsDiagram caption="作者只用 data-xh-part 声明角色；升级接线后，同一批节点上多出 data-scope、data-part、aria-* 与 data-state" />

几条发现规则：

- 角色节点在宿主子树里任意深度都认，中间可以夹作者自己的包装节点。
- 嵌套的 `xh-*` 子树归内层元素自己管，外层不进去找。
- 在一个 `xh-*` 元素上标 `data-xh-part`，就是把这台组件整个当作外层的部件，与 Vue / React 的 `asChild` 等价：外层的接线合进它的根节点。
- 嵌套元素里确实要归外层管的角色节点，写 `data-xh-part-owner="<外层组件名>"` 认领，比如流式正文里挂进来的行内引用角标归外层的引用组件。

::: tip 为什么是 Light DOM 而不是 Shadow DOM
Shadow DOM 会封闭结构：无法更换标签、无法插入自定义节点、外部 CSS 无法进入、表单关联和 `aria-*` 跨边界引用都需要额外机制。本库的定位是行为可复用、外观完全由使用者决定，Light DOM 与之匹配。

代价是需要自行编写结构，因此必备部件的校验必须存在；有标准结构的元素可以省掉这一步。
:::

### 不写结构：按标准结构生成

有标准结构的元素可以不写结构，元素按组件的标准结构自己生成部件树；组件页的「组件结构」一节标明它有没有标准结构、标准结构不铺哪些部件。标准结构与 Vue / React 不写插槽时的缺省树出自同一个结构函数，三端的 DOM 一致。

```html
<xh-heatmap start-date="2024-01-01" end-date="2024-03-31"></xh-heatmap>
```

生成按下面几条规则：

- 宿主里没有作者写的部件节点时连 root 一起生成；只写了 `root` 时生成在它里面。
- 作者写了 root 以外的部件，整棵结构就归作者，元素撤掉生成过的节点，与手写结构的写法完全一样。少数部件可以单独接管：写在 root 里，其余照常生成，如热力图的 `tooltip`、`empty`、`legend`。各组件页写明有哪些。能接管的只有排在 root 末尾或经 Portal 脱离文档流的部件，作者写的这些部件由元素按缺省结构的先后排到 root 末尾，DOM 序与 Tab 序和不写时一致。
- 生成的节点带 `data-xh-gen="structure"`，按身份复用：数据变化时只改动变了的节点，换序时焦点所在的节点照旧有焦点。经 Portal 搬走的浮层节点留在落点，收起后由 Portal 放回原位。段与段之间的分隔符这类装饰文字生成为只装这段文字的 `span`，不带部件名。
- 部件里要放作者内容的（标签页的面板、对话框的正文等），作者在宿主的直接子节点上写 `slot`，元素把它搬进对应的部件。单个的部件写 `slot="<名>"`，按条目重复的部件写 `slot="<名>:<条目键>"`。搬进去以后内容归作者，元素不改写；对应的部件没了时节点回到宿主，由作者自己移除。
- 结构里组合了另一个库内组件的实例（如条件行里的下拉），元素生成那个组件的元素（`<xh-select>`），由它按自己的标准结构生成内部结构。外层给它的数据按 property 赋值（数组、对象不写成 attribute），值没变就不重设；外层要接的事件由外层监听，不会冒出外层宿主。

```html
<xh-dialog trigger-text="编辑资料" title-text="编辑资料">
  <form slot="body">…</form>
</xh-dialog>
```

## 部件契约校验

元素接线时比对作者编写的 DOM 与组件解剖，问题报告到[诊断通道](../guide/diagnostics)：

| 码 | 级别 | 触发条件 |
| --- | --- | --- |
| `wc.missing-part` | error | 缺必备角色节点，该部件不会被接线 |
| `wc.unknown-part` | warn | 角色节点的 part 名不在组件解剖内，不会被接线 |
| `wc.wrong-part-tag` | warn | 角色节点用的标签不满足要求，原生语义会静默失效 |
| `wc.unregistered-element` | warn | 开发构建里，标准结构生成了一个还没注册的库内元素：它不会升级，那一块是空的 |
| `wc.structure-takeover-order` | error | 标准结构里可接管的部件没排在 root 末尾：这一条是组件自身的问题 |

`wc.wrong-part-tag` 只登记写错即静默失效的情况。例如表单字段的 `label` 必须是原生 `<label>`，写成 `<div>` 会使 `for` 关联失效、点击标签不再聚焦控件，而页面看起来一切正常；图表的 `plot` 必须是 `<svg>`。嵌套的 `xh-*` 元素当部件时不查标签，由它自己的契约去核。

元素按标准结构自己铺部件时不查必备部件：部件随数据增减，数据还没到时少的那几个不是作者漏写。必备部件写在部件直属的 `<template>` 里（等到挂载才克隆）也算在场。部分宿主会把内嵌部件的 DOM 铺在自己的 Light DOM 中接线（日期选择器之于日期输入与日历），这些角色节点由内嵌部件管理，通过契约中的 `delegates` 登记，不会被当作未知节点报警。

诊断通道设为静默时，元素不做这些扫描。

## attribute 与 property

属性遵循自定义元素惯例：kebab-case 的 HTML attribute ↔ camelCase 的 JS property。attribute 单向转成 property，元素不把 property 回写成 attribute。

```html
<xh-dialog default-open modal="false" dialog-role="alertdialog"></xh-dialog>
```

```ts
import type { XhDialogElement } from "@xihan-ui/web-components/define";

const dialog = document.querySelector<XhDialogElement>("xh-dialog")!;
dialog.open = true; // 受控
dialog.closeOnEscape = false;
```

元素类从 `./define` 导出，TypeScript 里用它给 `querySelector` 标注类型，property 就有补全与检查。

| 值的形态 | 写法 |
| --- | --- |
| 布尔 | attribute 用三态转换：缺席 = `undefined`（使用组件默认值），`="false"` = `false`，其余 = `true` |
| 字符串、数字 | attribute 或 property 都行；数字读不出时当没写 |
| 逗号列表 | 复选框组、标签输入这类值集合可以写 `value="a,b"`；`value=""` 是受控且一项不选；条目里要带逗号就走 property |
| 数组、对象、函数 | 只能走 property，如 `collection`、`translations`、`confirmAction` |

布尔的三态是必要的：`modal` 的默认值是 `true`，缺席与 `="false"` 不能区分时就无法关闭它。与 HTML 全局属性同名的 prop 换了名，避免写在宿主上时被浏览器当成宿主自己的属性：对话框的 `role` 写 `dialog-role`，标准结构的 `title` 写 `title-text`，可拖动写 `panel-draggable`。每个元素有哪些 attribute 以组件页与自定义元素清单为准。

数组与对象形态的初值只能走 property，而脚本常常排在元素连接之后才执行。状态第一次被写入之前，给 `default*` 赋值都算数：

```ts
import type { XhCalendarPickerElement } from "@xihan-ui/web-components/define";

const calendar = document.querySelector<XhCalendarPickerElement>("xh-calendar-picker")!;
calendar.defaultValue = ["2026-09-18"]; // 元素早已连接，照样按这一天选中
```

写入（用户交互、方法调用、表单重置）之后再改 `default*` 不影响当前值，只改变表单重置的落点，与 Vue / React 一致，见[初值的读取时机](../guide/machine#初值的读取时机)。元素升级之前就赋在实例上的 property 也不会丢：连接时按赋值次序写回。

## 事件

组件的变更以 [`CustomEvent`](https://developer.mozilla.org/zh-CN/docs/Web/API/CustomEvent) 派发，缺省 `bubbles: true, composed: true`，事件名是 kebab-case：

```ts
document.querySelector("xh-dialog")!.addEventListener("open-change", (event) => {
  const { open } = (event as CustomEvent<{ open: boolean }>).detail;
  console.log(open);
});
```

`detail` 即无头内核中的明细对象，三端载荷相同。与原生事件同名、一冒泡就会被祖先误认的事件不冒泡，如表单的 `submit`。Vue 与 React 项目直接用各自的适配器，事件就是框架自己的写法，不必在框架里监听自定义事件。

## 元素升级过程

<AdapterWcUpgradeDiagram caption="从 HTML 解析到接线完成：升级前的值先取下，连接时写回并建状态机，微任务里的一轮更新完成结构、发现、校验与接线" />

- 构造：浏览器在 `customElements.define()` 时读 `observedAttributes`，属性声明定稿；升级前就赋在实例上的值先取下保存。
- `connectedCallback`：写回升级前的值，再创建状态机并挂载（旧状态机已停止时从初态重建）；开始观察角色节点与配置。
- 每次更新：状态尚未被写入而 `default*` 变了时，按新的初值重建状态机；再运行依赖追踪；然后生成标准结构、发现部件、校验契约、`wire()` 接线。
- `disconnectedCallback`：停止观察，卸载状态机，交还角色节点。

角色节点的进出由 [`MutationObserver`](https://developer.mozilla.org/zh-CN/docs/Web/API/MutationObserver) 监视，但只在确实有角色节点进出时才重新接线：业务内容（图表、虚拟列表、面板内的业务 DOM）的增删与部件集合无关。这条判断同时避免了一条死循环：角色节点若本身是会在属性变化时改写自身子节点的自定义元素，“宿主重新接线 → 写属性 → 该节点改子节点 → 再次命中观察器”会形成环。

属性观察同理只监视角色节点上作者编写的声明：`value`、`name`、`data-path`、`disabled`、`aria-disabled` 与 `data-icon-only`，不监视状态机每帧写入的其余 `aria-*` / `data-*`，全量观察等于自我触发。要读宿主命名的元素另外监视宿主上的 `aria-label` 与 `aria-labelledby`，改了就转交给承担名字的部件。

## 配置与视觉环境

`<xh-config>` 本身就是 Light DOM 局部 scope：八轴视觉环境、`locale` 与 `size` 写成 attribute，`translations`、`scrollRoot`、`portalContainer` 与组件级缺省 `defaults` 是对象或函数，只能经 property 设置；整页一份的全局值用 `setXhConfig`。写法、合并规则与局部 `motion` 的边界见[全局配置](../runtime/config#视觉环境)。

```html
<xh-config locale="zh-CN" density="compact">
  <xh-dialog trigger-text="打开" title-text="紧凑密度下的对话框"></xh-dialog>
</xh-config>
```

## 自定义元素清单

包内附带 `custom-elements.json`（CEM 格式），包含每个元素的标签名、属性、事件、CSS part 与 CSS 自定义属性（`cssProperties`）。清单经 `@xihan-ui/web-components/custom-elements.json` 导出，`package.json` 的 `customElements` 字段也指向它；编辑器与框架的自定义元素支持可以直接读取它获得补全与类型提示。清单随构建生成，与元素同版，门禁核对注册表里的每个标签在清单里都有一条声明。

## 子入口一览

| 子入口 | 内容 |
| --- | --- |
| `@xihan-ui/web-components` | 主入口：全局配置（`setXhConfig`、`getXhConfig`、`mergeXhConfig`、`onXhConfigChange`、`resolveXhConfig`）与运行时原语，不含元素类，Node 下可以安全 import |
| `@xihan-ui/web-components/define` | 全量注册 `defineXhElements()`、按需注册 `defineXhElement(tag, ctor)` 与全部元素类，见[引入与注册](#引入与注册) |
| `@xihan-ui/web-components/backgrounds` | `defineXhBackground()` 注册背景层元素，不引入就不会把 WebGL 引擎打进包，见[背景层](../guide/backgrounds#在-web-components-里用) |
| `@xihan-ui/web-components/sound` | `withNotificationSound` / `withDialogSound` 给命令式服务配声，`bindSoundOnPress` 给单个元素配声，见[声音层](../guide/sound#在-web-components-中使用) |
| `@xihan-ui/web-components/locale` | 内建语言包，见[国际化](../guide/i18n#内建语言包) |
| `@xihan-ui/web-components/services` | 对话框、通知与顶部进度条三个命令式服务，见[命令式服务](../runtime/services#web-components-侧) |
| `@xihan-ui/web-components/authoring` | 第三方编写同形态元素的基础件，见[编写自己的元素](./authoring) |
| `@xihan-ui/web-components/custom-elements.json` | 自定义元素清单，见上文[自定义元素清单](#自定义元素清单) |

## 升级前与服务端渲染

自定义元素在 JS 到达之前不会升级，这段时间 `data-scope` / `data-part` 尚未写入，浮层内容会以裸文本出现在页面流中。`@xihan-ui/styles` 的 `not-defined.css` 用 [`:not(:defined)`](https://developer.mozilla.org/zh-CN/docs/Web/CSS/:defined) 配合作者编写的 `data-xh-part` 先收起浮层子树，见[皮肤与样式分层](../guide/styling#升级前的形态)。

结构由作者写在 HTML 里，服务端渲染时这份 HTML 原样输出，内容在 JS 到达之前就在页面上，搜索引擎与读屏读得到。服务端不注册元素（`defineXhElements()` 在没有 `customElements` 的环境里一个元素也不注册，不报错），注册放在客户端脚本里；元素模块在 Node 里求值也不会出错。整套方案见[实践 · 服务端渲染](/practice/ssr)。

## 本端独有

### 收起态

浮层关闭时使用内联 `style.display` 而不只依靠 `hidden` 属性：作者层若为该部件声明了 `display`，会覆盖 UA 的 `[hidden] { display: none }`，只靠 `hidden` 无法收起。

展开时恢复作者原本的内联值而不是清为空串：后者会把作者写在该节点上的 `style="display:grid"` 一并清除，且无法恢复。

### 多级菜单的 Portal 所有权

`<xh-menu submenu>` 仍由作者在父 Menu、ContextMenu 或 Menubar 的 Light DOM 中声明。展开时只有它的 `positioner` 会搬到所属 Document 的 `#xh-portal-root`：主题给父菜单开了透景时，它的 `backdrop-filter` 因此不会把 fixed 子层困在局部包含块。每层有自己的无盒 Portal 壳，壳会桥接触发条目祖先上的主题、品牌、密度、对比度、动效与文字方向。

搬运不会转移行为所有权。子菜单宿主继续观察并接线 positioner 里的动态部件，父宿主通过内部逻辑 owner 给 trigger 补齐父层 item 身份；末级选择按叶到根关闭，并只由根派发一次 `select`。关闭、断连或 trigger 换代时，positioner 会恢复到原占位。展开期间应持有部件引用或从 `ownerDocument` 查询，不能假设 `submenu.querySelector(...)` 仍能找到已搬走的 positioner。

### 包一层与自己写元素

要在页面里复用一段固定的组合（「带确认的删除按钮」），最省事的是在自己的模板系统或一个轻量元素里拼好 `xh-*` 的 Light DOM；要做一个全新的、产品专属的元素，用 `@xihan-ui/web-components/authoring` 的基础件，取舍与完整示例见[编写自己的元素](./authoring)。

## 相关

- [三端共同约定](./)
- [编写自己的元素](./authoring)
- [组件参考](../components/)：每个组件的标签名与必备部件
- [解剖与部件契约](../guide/anatomy)
- [诊断通道](../guide/diagnostics)
