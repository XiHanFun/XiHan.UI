来源：https://ui.docs.xihanfun.com/concepts/web-basics

# HTML、CSS 与 JavaScript

网页由三种语言共同组成：HTML 描述结构与语义，CSS 描述外观，JavaScript 描述行为。XiHan.UI 的组件把三者的分工推到了底：行为算出一组 HTML 属性，皮肤只靠属性选择器上色，二者之间不靠类名、不靠框架约定。

## 三者分工

| 语言 | 管什么 | 浏览器拿它做什么 | 在组件库里对应 |
| --- | --- | --- | --- |
| HTML | 文档的结构与语义：哪里是按钮、哪里是标题、哪段是列表 | 解析成 DOM 树，并据此生成无障碍树 | 解剖（部件）与 `role` / `aria-*` |
| CSS | 外观与布局：颜色、间距、尺寸、动画 | 把规则匹配到 DOM 节点上，算出每个节点的样式 | 皮肤与设计令牌 |
| JavaScript | 行为与状态：点了以后发生什么、当前开着还是关着 | 执行脚本，读写 DOM、响应事件 | 状态机、`connect` 与适配器 |

这种分离的好处是每一层都能单独替换：同一份 HTML 换一套 CSS 就是另一副外观；同一套行为可以由不同框架渲染。代价是三层之间需要一份双方都认的契约，否则改一层就会断另一层。本库的契约就是本页后半要讲的那组 `data-*` 属性。

「先有能用的 HTML，再叠加样式与脚本」的思路叫[渐进增强](https://developer.mozilla.org/zh-CN/docs/Glossary/Progressive_Enhancement)。组件库里的对应做法见[渐进式框架](./progressive-framework)。

## DOM

浏览器把 HTML 解析成一棵节点树，即 [DOM](https://developer.mozilla.org/zh-CN/docs/Web/API/Document_Object_Model)（文档对象模型）。JavaScript 通过 DOM 读写页面：查找节点、改属性、增删子节点、挂事件监听。

DOM 节点上有两样容易混的东西：

| | HTML 属性（attribute） | DOM 属性（property） |
| --- | --- | --- |
| 写在哪 | 标签上：`<input value="a" disabled>` | JS 对象上：`input.value`、`input.disabled` |
| 值的类型 | 永远是字符串，或者干脆不存在 | 任意 JS 值：字符串、布尔、对象、函数 |
| 读写 | `getAttribute` / `setAttribute` / `removeAttribute` | 直接读写对象成员 |
| CSS 能否选中 | 能，用属性选择器 | 不能，除非它同步回了属性 |

布尔属性靠「在不在」表达真假：`disabled` 出现即为真，`disabled="false"` 同样为真，去掉属性才是假。

CSS 只能看见属性，看不见 property。所以凡是要让样式跟着变的状态，都得写回成属性。

## 事件

用户的点击、按键、聚焦都以事件的形式派发到某个节点上，再沿 DOM 树传播，分三个阶段：

1. 捕获：从 `window` 往下走到目标的父节点；
2. 目标：到达触发事件的那个节点；
3. 冒泡：从目标往上走回 `window`。

`addEventListener(type, handler)` 默认在冒泡阶段收到事件，传 `{ capture: true }` 改在捕获阶段收。

冒泡让「事件委托」成为可能：不必给一百个列表项各挂一个监听，挂在它们的公共祖先上，用 `event.target` 判断是哪一项。框架普遍利用这一点，React 就把合成事件统一委托在根容器上。

### 不冒泡的事件

并非所有事件都冒泡。下面几组最常踩坑，每组都有一个冒泡的对应：

| 不冒泡 | 冒泡的对应 | 区别 |
| --- | --- | --- |
| `focus` / `blur` | `focusin` / `focusout` | 想在容器上知道「里面某个元素得焦 / 失焦」，用后者 |
| `pointerenter` / `pointerleave` | `pointerover` / `pointerout` | 前者只在指针进出这个元素本身时触发；后者在子元素之间移动也会反复触发 |
| `mouseenter` / `mouseleave` | `mouseover` / `mouseout` | 同上，鼠标事件版本 |

事件是否冒泡由派发方决定，可以读 [`event.bubbles`](https://developer.mozilla.org/zh-CN/docs/Web/API/Event/bubbles) 确认。自己派发的 [`CustomEvent`](https://developer.mozilla.org/zh-CN/docs/Web/API/CustomEvent) 默认不冒泡，要传 `bubbles: true`；要穿过 Shadow DOM 的边界还要再传 `composed: true`。

两个常被混用的方法：

- `event.preventDefault()`：取消浏览器的默认动作（链接跳转、表单提交、空格滚屏），事件照常传播。
- `event.stopPropagation()`：不再往后传播，默认动作照常发生。

## `data-*` 与 `aria-*` 属性

HTML 留了两组可以自由使用、浏览器不会另作解释的属性前缀：

| | `data-*` | `aria-*` |
| --- | --- | --- |
| 给谁看 | 给作者自己：脚本与样式 | 给辅助技术：读屏软件、语音控制 |
| 浏览器怎么用 | 不解释，只存着 | 写进无障碍树，决定读屏读出什么 |
| JS 读法 | `el.dataset.state` 读 `data-state` | `el.getAttribute("aria-expanded")` |
| 写错的后果 | 样式或脚本取不到值 | 读屏读错或读不出，键盘用户与视障用户受影响 |

`dataset` 会把连字符名转成驼峰：`data-scope` 对应 `el.dataset.scope`，`data-xh-part` 对应 `el.dataset.xhPart`。

`aria-*` 不改变外观和行为，只改变语义：给 `<div>` 写上 `role="button"` 不会让它能用键盘按下，键盘处理仍要自己写。哪些属性该在什么时候出现，由 WAI-ARIA 规范与 APG 模式规定，见[无障碍与 WAI-ARIA](./accessibility)。

## 属性选择器

CSS 可以按属性选中元素：

| 写法 | 选中 |
| --- | --- |
| `[data-disabled]` | 有这个属性的元素，不管值是什么 |
| `[data-state='open']` | 值恰好等于 `open` |
| `[class~='active']` | 空格分隔的值里有 `active` 这一项 |
| `[href^='https']` / `[href$='.pdf']` / `[href*='docs']` | 值以……开头 / 结尾 / 包含…… |

一个属性选择器的特异性与一个类选择器相同，都是 (0,1,0)；`[data-scope='switch'][data-part='root']` 是 (0,2,0)。把选择器包进 `:where()` 后特异性归零，常用来写容易被覆盖的基线样式。特异性怎么算、和层叠层谁先谁后，见 [CSS 层叠层](./cascade-layers)。

## 解决什么问题

把状态写成属性、样式按属性选中，解决的是「行为层与外观层怎么对话」：

- 不依赖类名约定：类名常被构建工具改写（CSS Modules、作用域样式），属性名不会。
- 不依赖框架：任何能往 DOM 上写属性的东西都能驱动同一份皮肤，Vue、React、原生 JS 都一样。
- 状态一目了然：DevTools 里直接看到 `data-state="open"`、`aria-expanded="true"`，调试时不用猜。
- 测试与读屏共用：测试可以按 `role` 与 `aria-*` 找元素，与读屏用户看到的是同一份事实。

## 本库怎么落地

> 图：connect 算出属性字典，适配器写到元素上；皮肤按属性选中，读屏按 role 与 aria-* 读出，事件再交回 connect

### 组件把状态写成属性

无头内核的 `connect` 求值时不写 DOM：输入状态机的当前状态，输出每个部件此刻应有的全部属性。以开关为例，下面是不经任何框架、直接调用的实际输出（略去了事件处理器、`aria-readonly` 等几项与内部标记）：

```ts
import { normalizeProps } from "@xihan-ui/core";
import { connectSwitch } from "@xihan-ui/headless";

const api = connectSwitch(service, normalizeProps);
api.getRootProps();
// {
//   'data-scope': 'switch',
//   'data-part': 'root',
//   'class': 'xh-scope-switch',
//   'type': 'button',
//   'role': 'switch',
//   'aria-checked': 'false',
//   'data-state': 'unchecked',
//   'onClick': [Function], 'onKeyDown': [Function], …
// }
```

`service` 怎么建见 [connect 与属性产出 · 直接使用 api 渲染](/guide/connect#直接使用-api-渲染)。三端适配器做的就是把这份字典铺到真实元素上，所以无论用 Vue、React 还是自定义元素，开关的根节点都是同一个样子：

```html
<!-- 打开状态的开关，略去 data-xh-* 内部标记 -->
<button type="button" role="switch" aria-checked="true"
        data-scope="switch" data-part="root" class="xh-scope-switch"
        data-state="checked">
  <span data-scope="switch" data-part="thumb" class="xh-scope-switch" data-state="checked"></span>
</button>
```

属性分四类，各有消费者：

| 属性 | 例子 | 谁在用 |
| --- | --- | --- |
| 结构标识 | `data-scope="switch"`、`data-part="root"` | 皮肤、测试、诊断；见[解剖与部件契约](/guide/anatomy) |
| 状态钩子 | `data-state`、`data-disabled`、`data-invalid` | 皮肤 |
| 无障碍语义 | `role`、`aria-checked`、`aria-expanded` | 读屏 |
| 挂载类 | `class="xh-scope-switch"` | 皮肤的发布产物，见下文 |

全库共用的几条取值约定：开合一律是 `data-state="open" | "closed"`，与 `aria-expanded` 同步；布尔状态为真时属性存在、值为空串，为假时属性不存在，所以选择器写 `[data-disabled]` 即可。完整约定见[皮肤与样式分层 · 完全自定义皮肤](/guide/styling#完全自定义皮肤)。

### 皮肤用属性选择器选中

皮肤源文件只写属性选择器，状态变化只改自定义属性：

```css
@layer xihan.components {
  [data-scope='switch'][data-part='root'][data-state='checked'] {
    --xh-_switch-track-bg: var(--xh-switch-bg-checked, var(--xh-_switch-accent));
  }
}
```

发布产物把开头的 `[data-scope='switch']` 换成挂载类 `.xh-scope-switch`，变成 `.xh-scope-switch[data-part='root'][data-state='checked']`。两者特异性相同，层叠结果不变；换成类名是因为浏览器按类名给规则分桶，几千条以 `[data-scope]` 开头的规则全挤在一个属性桶里，每次样式重算都要逐条试一遍。适配器给每个部件节点同时写 `data-scope` 与挂载类，所以对使用者透明；自己手写标记、不经 JS 时，两者要一起写上。

要改外观，优先改组件覆盖槽，其次才在覆盖层里写属性选择器：

```css
/* 只改开关打开时的轨道色 */
:root {
  --xh-switch-bg-checked: var(--xh-color-brand-700);
}

/* 直接写规则：放进 overrides 层，选择器照抄属性 */
@layer xihan.overrides {
  [data-scope='switch'][data-part='root'][data-disabled] {
    cursor: not-allowed;
  }
}
```

为什么要放进 `xihan.overrides` 层，见 [CSS 层叠层](./cascade-layers)。

### 自定义元素：作者写角色，库写契约

Web Components 适配器用 Light DOM，结构由作者编写，作者用 `data-xh-part` 声明每个节点的角色；元素升级后，库按这个角色写入 `data-scope`、`data-part`、`aria-*` 与 `data-state`：

```html
<!-- 作者写的 -->
<xh-switch aria-label="Wi-Fi">
  <button data-xh-part="root">
    <span data-xh-part="thumb"></span>
  </button>
</xh-switch>
```

除了 `data-xh-part` 这一条角色声明，其余 `data-xh-` 开头的属性（层栈、集合项、焦点哨兵、家族配方标记）都是内部标记，不承诺稳定，皮肤与业务代码都不要选它们。

### 事件：冒泡与否按 DOM 语义处理

`connect` 产出的处理器按 DOM 语义编写，三端在事件到达路径上保持一致：

- Vue 与自定义元素把处理器直接装在节点上。
- React 的合成事件委托在根容器上，直接派到节点、又不冒泡的事件到不了；`pointerenter` / `pointerleave` 这类处理器由适配器改挂成原生监听器。`onFocusIn` / `onFocusOut` 归到 React 的 `onFocus` / `onBlur`，后两者挂的正是冒泡的 `focusin` / `focusout`。细节见 [React 适配器 · 部分处理器挂为原生监听器](/adapters/react#部分处理器挂为原生监听器)。
- 自定义元素对外派发的事件是 `CustomEvent`，名字用短横线（`checked-change`、`value-change`），明细在 `detail` 上，默认冒泡并带 `composed`，可以在祖先上统一监听：

```ts
document.addEventListener("checked-change", (event) => {
  const { checked } = (event as CustomEvent<{ checked: boolean }>).detail;
  console.log(event.target, checked);
});
```

## 怎么取舍

把组件状态交给样式，常见三种写法：

| 写法 | 例子 | 优点 | 代价 |
| --- | --- | --- | --- |
| 状态类名 | `.is-open`、`.btn--disabled` | 写法熟悉，特异性与属性选择器相同 | 类名约定各家不同；与作者的 `class` 混在一起，增删要小心不覆盖；构建工具可能改写类名 |
| `data-*` 属性 | `[data-state='open']` | 与 `class` 互不干扰；值可以是枚举；框架无关 | 名字要有一份公开约定，否则谁都能随手加 |
| `aria-*` 属性 | `[aria-expanded='true']` | 样式与语义永远同步，读屏看到什么样式就跟什么 | 只覆盖 ARIA 定义过的状态（没有「拖动中」「加载中的某一步」）；为了样式去加 ARIA 会污染语义 |

选择建议：

- 写自己的组件：语义状态（展开、选中、禁用）先把 `aria-*` 写对，样式再用 `data-*` 承接；纯视觉状态（拖动中、按下、动画中）只用 `data-*`。这正是本库的做法。
- 覆盖本库的皮肤：照抄组件页「样式参考」里的部件与状态选择器，不要选 `aria-*`（它们服务于语义，取值规则可能与视觉状态不一一对应），更不要选 `data-xh-*`。
- 需要在容器上响应「里面某处得焦」：监听 `focusin` / `focusout`，不要监听 `focus` / `blur`。

## 常见误区

- **写 `[data-disabled='true']`**：布尔状态为真时值是空串，这条选择器永远不命中，写 `[data-disabled]`。
- **在 DevTools 里看到 `class="xh-scope-switch"` 就拿它当主选择器**：挂载类只是 `[data-scope='switch']` 的等价替身，覆盖样式时照样写部件与状态选择器，特异性一样。
- **只写 `role` 不写键盘**：`role="button"` 只改读屏读出的身份，Enter 与空格仍要自己处理。用库的组件或 `connect` 时这些已经接好。
- **自定义元素的事件名写成驼峰**：自定义元素派发的是 `checked-change`，监听 `checkedChange` 收不到。Vue 与 React 里才用 `@checked-change` / `onCheckedChange`。
- **用 `stopPropagation()` 阻止浏览器默认动作**：它只拦传播，默认动作要靠 `preventDefault()`。

## 延伸阅读

- [MDN · HTML](https://developer.mozilla.org/zh-CN/docs/Web/HTML)、[MDN · CSS](https://developer.mozilla.org/zh-CN/docs/Web/CSS)、[MDN · JavaScript](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript)
- [MDN · 文档对象模型（DOM）](https://developer.mozilla.org/zh-CN/docs/Web/API/Document_Object_Model)
- [MDN · 事件冒泡](https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Core/Scripting/Event_bubbling)
- [MDN · focusin 事件](https://developer.mozilla.org/zh-CN/docs/Web/API/Element/focusin_event)、[MDN · pointerenter 事件](https://developer.mozilla.org/zh-CN/docs/Web/API/Element/pointerenter_event)
- [MDN · data-* 全局属性](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Global_attributes/data-*)、[MDN · dataset](https://developer.mozilla.org/zh-CN/docs/Web/API/HTMLElement/dataset)
- [MDN · 属性选择器](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Reference/Selectors/Attribute_selectors)、[MDN · 优先级](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Guides/Cascade/Specificity)
- [MDN · ARIA](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA)
- [DOM 标准 · 事件派发](https://dom.spec.whatwg.org/#concept-event-dispatch)
