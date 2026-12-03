来源：https://ui.docs.xihanfun.com/concepts/accessibility

# 无障碍与 WAI-ARIA

无障碍（accessibility，常缩写为 a11y）指让尽可能多的人都能使用界面：看不见屏幕、只用键盘、手不方便、对动效敏感、需要高对比度的人，以及单手抱着孩子、在强光下看手机的人。本页讲清 WCAG、WAI-ARIA、键盘与焦点、实时区域这几个基础概念，再看本库把哪些做进了组件、哪些仍要由你来做。

## 是什么

### 用户怎么用界面

| 用户 | 靠什么用 | 界面要做到 |
| --- | --- | --- |
| 视障 | 读屏软件（如 NVDA、VoiceOver、TalkBack）把界面读出来；盲文点显器 | 每个控件有名字、角色与状态，读得出「开关，Wi-Fi，已打开」 |
| 低视力 | 放大、高对比度、系统强制配色 | 放大后不错位；对比度够；强制配色下状态仍分得清 |
| 只用键盘或开关设备 | Tab 走焦点，方向键在组件内移动，Enter / Space 触发 | 所有操作都能用键盘完成，焦点看得见、不会丢 |
| 前庭障碍、对动效敏感 | 系统里开「减弱动态效果」 | 尊重这个设置，去掉大幅位移与缩放 |
| 认知障碍 | 清楚的文字、可预期的行为 | 状态变化有明确提示，操作可撤销 |

### WCAG

WCAG（Web 内容无障碍指南）是 W3C 的无障碍标准，按四条原则组织，每条下面是可检验的「成功标准」，分 A、AA、AAA 三级，多数法规与采购要求以 AA 为准：

| 原则 | 意思 | 成功标准举例 |
| --- | --- | --- |
| 可感知 | 信息能被感知到，不只依赖一种感官 | 1.4.3 文字对比度至少 4.5:1；1.4.11 控件边界、焦点指示等非文本对比至少 3:1 |
| 可操作 | 界面能被操作 | 2.1.1 全部功能可用键盘完成；2.4.7 键盘焦点可见 |
| 可理解 | 信息与操作方式可理解 | 3.3.2 输入项有标签或说明 |
| 健壮 | 能被各种辅助技术可靠解析 | 4.1.2 每个控件都能被程序读出名称、角色与值 |

### 无障碍树

浏览器从 DOM 生成一棵「无障碍树」交给读屏等辅助技术。树上每个节点有：

- **角色**（role）：它是什么，按钮、开关、列表框、对话框；
- **名称**（name）：它叫什么，来自文字内容、`<label>`、`aria-label` 或 `aria-labelledby`；
- **状态与属性**：选中没有、展开没有、禁用没有、控制着哪个元素。

原生 HTML 元素自带这些：`<button>` 就是按钮，`<input type="checkbox">` 自带「已勾选」状态与空格键切换。原生元素表达不了的控件（开关、组合框、树），就要靠 WAI-ARIA 补上。

### WAI-ARIA

WAI-ARIA 是一组 HTML 属性，用来告诉无障碍树「这个元素是什么、处于什么状态」：

| 类别 | 例子 | 作用 |
| --- | --- | --- |
| 角色 | `role="switch"`、`role="listbox"`、`role="dialog"` | 声明元素是什么 |
| 状态 | `aria-checked`、`aria-expanded`、`aria-selected`、`aria-disabled` | 随交互变化的值 |
| 属性 | `aria-label`、`aria-labelledby`、`aria-describedby`、`aria-controls` | 名称、说明与元素间的关系 |
| 实时区域 | `aria-live`、`role="status"`、`role="alert"` | 内容变化时让读屏读出来 |

两条要牢记：

- **能用原生元素就不用 ARIA**。原生元素的键盘、焦点、表单行为都是现成的。
- **ARIA 只改「读出来是什么」，不改行为**。给 `<div>` 加 `role="button"`，它仍然不能被 Tab 聚焦，按 Enter 也没反应，这些都要自己写。

### APG：每种控件该怎么交互

ARIA 编写实践指南（APG）是 W3C 给出的一组「模式」：组合框、标签页、菜单、树、对话框等各该用什么角色与属性，键盘上每个键做什么。例如标签页之间用方向键移动、Tab 直接离开整组；对话框打开时焦点进入、关闭后回到打开它的按钮。

### 键盘与焦点

- **Tab 序列**：Tab / Shift+Tab 在可聚焦元素之间移动。`tabindex="0"` 让元素进入 Tab 序列，`tabindex="-1"` 让它只能被脚本聚焦。
- **组合控件只占一个 Tab 停靠点**：列表框、菜单、树里有几十项，不能让用户按几十次 Tab 才走出去。进入后用方向键在项之间移动，有两种实现：

| | roving tabindex | aria-activedescendant |
| --- | --- | --- |
| 做法 | 当前项 `tabindex="0"`、其余 `-1`，方向键把真实焦点移到下一项 | 真实焦点留在容器或输入框上，用 `aria-activedescendant` 指向「当前项」的 id |
| 适合 | 焦点可以离开输入位置的组件 | 焦点必须留在输入框里、边打字边选的组件 |

- **焦点管理**：模态对话框打开时把焦点移进去并困在里面（Tab 到末尾回到开头），背景对读屏隐藏；关闭后把焦点还给打开它的元素。
- **焦点可见**：键盘聚焦时必须有清楚的焦点指示。`:focus-visible` 只在键盘等需要时显示焦点环，鼠标点击时不显示。

### 实时区域

页面某处的内容变了（「已保存」「3 条新消息」），读屏不会自己发现。把文字写进带 `aria-live` 的区域，读屏就会读出来：`polite` 等当前内容读完再读，`assertive` 立即打断。打断很干扰人，只用于错误等紧急信息。

### 系统偏好

操作系统里的无障碍设置会以媒体查询的形式交给页面：`prefers-reduced-motion`（减弱动态效果）、`prefers-contrast`（提高对比度）、`forced-colors`（Windows 高对比度等强制配色，此时系统接管页面的全部颜色）。

## 解决什么问题

- **让更多人能用**：残障人士、老年人、临时受限的人。
- **合规**：许多地区的法规与政府、教育、金融等行业的采购要求以 WCAG AA 为准。
- **对所有人都更好用**：完整的键盘支持让熟练用户更快；清楚的焦点、足够的对比度在强光下也更易读。

## 优缺点

无障碍不是可选项，这里比较的是「由组件库内建」与「由应用逐个补」：

| | 由组件库内建 | 由应用逐个补 |
| --- | --- | --- |
| 一致性 | 同一种控件在全站行为一致 | 每个页面各写各的，容易漏 |
| 成本 | 写一次、测一次，全部使用方受益 | 每个项目重复投入 |
| 正确性 | 可以对照规格逐条测试 | 依赖开发者对规格的熟悉程度 |
| 局限 | 库管不到业务内容：名称、文案、标题层级、图片替代文字 | 什么都要自己管 |

ARIA 本身也有代价：用错比不用更糟（角色与行为对不上，读屏会读出误导的信息）；自动工具只能查出一部分问题，键盘走查与真实读屏测试替代不了。

## 适用场景

所有界面。面向公众的网站、政府与公共服务、教育、金融等有合规要求的系统要严格对照 WCAG AA；内部系统同样有使用读屏、只用键盘的员工。

## 本库怎么落地

> 图：一份键盘规格表从规格出处写成，被组件文档与三端一致性用例消费，最后在真实浏览器里用 axe 扫描

### 键盘规格表是测试的分母

每个组件在无头层都有一份机读的键盘规格表 `<组件>.keyboard.ts`，逐行写明按键、生效条件与效果，`source` 指向它依据的规格出处。以开关为例：

```ts
export const switchKeyboard: KeyboardTable = {
  component: "switch",
  source: "https://www.w3.org/WAI/ARIA/apg/patterns/switch/#keyboardinteraction",
  rows: [
    { id: "switch.kbd.toggle", keys: ["Space", "Enter"], when: "focus in root, not disabled", does: "切换 checked 状态" },
    // …
  ],
};
```

这份表有三个用处：组件文档里的键盘表由它渲染；Vue、React、Web Components 三端的一致性用例用 `covers` 字段反查行 id，表里任何一行没有用例覆盖，套件就失败；改行为时按 `source` 追溯依据。涉及焦点去向的行还写明 `restoresFocus`：关掉浮层后焦点是否回到触发器，是对外的承诺。规格表与用例的细节见[无障碍与键盘规格](/guide/a11y)。

### ARIA 由无头层产出

角色、状态与关系属性都由无头层的 connect 产出，三个适配器渲染同一份字典，不各自添加。开关的根节点就带着 `role="switch"` 与随状态变化的 `aria-checked`（见 [HTML、CSS 与 JavaScript](./web-basics#本库怎么落地)）。

组件库给不了的是**名称**：开关叫「Wi-Fi」还是「邮件通知」只有你知道。给组件写可见的文字，或用 `ariaLabel` 属性（Web Components 写在宿主的 `aria-label` 上）。

### 两种组合控件焦点模型都用

- 列表框、菜单、树等用 roving tabindex：整组只有一项在 Tab 序列里，方向键移动真实焦点。
- 组合框、命令面板、提及、级联选择、表达式输入框用 `aria-activedescendant`：焦点留在输入框里，用户边打字、边用方向键选候选项。

方向键的轴向与书写方向统一处理：垂直列表不响应左右键，从右到左书写时左右键语义互换。不归导航处理的按键不拦截，输入法组合期间的 Enter 不会被当成提交。

### 焦点管理与背景失活

模态浮层打开时，核心层的焦点域 `createFocusScope` 把焦点移进去并困住，Tab 到末尾回绕，关闭后把焦点还给打开前的元素；`hideOutside` 给背景加 `aria-hidden`，让读屏只读到浮层。实时区域不会被藏起，模态开着时提示照常播报。

背景只打 `aria-hidden`、不打 `inert`：`inert` 会让浏览器把整个应用根重算一遍样式，页面越大越慢；键盘已经由焦点域收在浮层里，指针由遮罩拦下。细节见[行为原语 · 焦点域](/guide/behavior#焦点域)与[行为原语 · 背景失活](/guide/behavior#背景失活)。

### 播报

组件自己的状态变化由组件自带的实时区域负责：剪贴板复制后的「已复制」以 `polite` 播报；通知只有危险语气的一条用 `assertive` 立即打断，其余都是 `polite`。不属于任何组件的页面级提示用 `@xihan-ui/core` 的 `announce`：

```ts
import { announce } from "@xihan-ui/core";

announce("已移到第 2 位");
```

整页只有一个视觉隐藏的 `role="status"` 播报区，挂在 `body` 下，模态打开时也读得到。见[行为原语 · 页面级播报](/guide/behavior#页面级播报)。

### 焦点环与对比度

焦点环是一道 2px 的实线，画在元素自己的盒内，放进滚动区、裁切容器都完整可见，不随语气变色。按 WCAG 的非文本对比要求，环对相邻颜色至少 3:1；环压在实心面上时内侧衬一道底色间隔线，压在什么颜色上都读得出。见[无障碍与键盘规格 · 焦点可见](/guide/a11y#焦点可见)。

### 尊重系统偏好

| 偏好 | 本库怎么做 |
| --- | --- |
| 减弱动态效果 | 系统开启或视觉环境的 `motion` 设为 `reduce` 时，位移、展开、按压等动效时长令牌降到几乎为零，入场只留短暂的淡入；皮肤只要引用这些令牌就自动生效 |
| 提高对比度 | 视觉环境的 `contrast` 跟随系统或手动设为 `more`，根元素写 `data-contrast="more"`，令牌换成更强的边界与文字色 |
| 强制配色 | `forced-colors` 下系统接管全部颜色、去掉阴影，只靠底色区分的状态会塌成一样；公共补救层用系统颜色关键字与 `outline` 把悬停、选中、当前项等状态重新画出来 |
| 降低透明度 | 视觉环境的 `transparency` 设为 `reduce` 时，半透明的材质换成实心面 |

视觉环境怎么设置见[设计令牌与主题](/guide/theme)。

### 在真实浏览器里扫描

一致性用例在真实 Chromium 里挂载，对初始态与各用例终态运行 axe，亮色、暗色各一遍。jsdom 没有布局，对比度、目标尺寸这些只能在真实浏览器里测。扫出的存量问题如实登记在册，修好之后不从登记里删掉也判失败。见[测试与质量门禁 · 无障碍](/guide/testing#无障碍)。

### 你仍然要做的

- 给每个控件起名字：可见的标签文字，或 `ariaLabel`。
- 写有意义的文案：按钮写「删除订单」而不是「确定」，错误提示说清怎么改。
- 页面结构：标题层级、地标区域、图片的替代文字。
- 自定义令牌或皮肤后，复核文字 4.5:1、边界与焦点环 3:1 的对比度。
- 不要去掉焦点环，不要只用颜色表达状态。
- 上线前至少用键盘完整走一遍，并用一种读屏软件听一遍关键流程。

## 怎么取舍

| 选择 | 选 A | 选 B | 建议 |
| --- | --- | --- | --- |
| 自己写控件时 | 原生元素（`<button>`、`<input>`） | `<div>` 加 ARIA 与键盘处理 | 能用原生就用原生；原生表达不了的，用本库的无头层，别从零写 ARIA |
| 禁用 | 原生 `disabled`：元素不可聚焦 | `aria-disabled`：仍可聚焦，读得出不可用 | 用户需要知道「为什么不能点」时用 `aria-disabled`；本库的加载中按钮、禁用的手风琴条目就是这样 |
| 播报级别 | `polite` | `assertive` | 默认 `polite`；只有错误、需要立即处理的才 `assertive` |
| 组合控件焦点 | roving tabindex | `aria-activedescendant` | 焦点要留在输入框里就选后者，否则前者；用本库组件时已经按这条选好 |

选择建议：

- **先用现成组件或无头层**，它们已经对照规格实现并逐条测过；自己写的部分照同一套规格。
- **自动扫描是底线不是终点**：axe 全绿只说明没有被查出的问题，键盘走查与读屏测试要另做。
- **把名称当成必填项**：组件库能保证角色与状态，名称永远是你的。

## 常见误区

- **加了 `role` 就以为无障碍了**：角色只改变读出来的内容，键盘、焦点都要另外实现。用无头层就不必自己写。
- **为了好看去掉 `outline`**：键盘用户就不知道焦点在哪。本库的焦点环只在键盘聚焦时出现，鼠标点击不会显示。
- **用占位文字代替标签**：输入后占位文字消失，读屏也未必读它。要有真正的标签。
- **只用颜色区分状态**：色弱用户与强制配色下都看不出差别，配合文字、图标或形状。
- **所有提示都用 `assertive`**：频繁打断读屏，用户反而听不清。
- **以为 axe 全绿就完成了**：自动工具查不出焦点顺序是否合理、名称是否有意义、流程是否走得通。
- **改了品牌色不复核对比度**：本库的派生规则保证了库内档位的对比，但你自己写的颜色要自己核。

## 延伸阅读

- [MDN · 无障碍](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility)、[MDN 学习区 · 无障碍](https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Core/Accessibility)、[MDN 术语 · 无障碍树](https://developer.mozilla.org/zh-CN/docs/Glossary/Accessibility_tree)
- [MDN · ARIA](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA)、[MDN · ARIA 角色](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA/Reference/Roles)、[MDN · ARIA 实时区域](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA/Guides/Live_regions)
- [MDN · 可通过键盘导航的 JavaScript 组件](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/Guides/Keyboard-navigable_JavaScript_widgets)、[MDN · tabindex](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Global_attributes/tabindex)、[MDN · aria-activedescendant](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-activedescendant)
- [MDN · aria-hidden](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-hidden)、[MDN · inert](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Global_attributes/inert)、[MDN · :focus-visible](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Reference/Selectors/:focus-visible)
- [MDN · prefers-reduced-motion](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)、[MDN · prefers-contrast](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Reference/At-rules/@media/prefers-contrast)、[MDN · forced-colors（英文）](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors)
- [W3C · 无障碍入门](https://www.w3.org/WAI/fundamentals/accessibility-intro/)、[W3C · WCAG 概览](https://www.w3.org/WAI/standards-guidelines/wcag/)、[WCAG 2.2 规范](https://www.w3.org/TR/WCAG22/)
- [WAI-ARIA 1.2 规范](https://www.w3.org/TR/wai-aria-1.2/)、[ARIA 编写实践指南（APG）](https://www.w3.org/WAI/ARIA/apg/)
