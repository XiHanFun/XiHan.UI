# 文字提示

悬停或聚焦时出现的一句纯文字说明。

## 何时使用

- 补充说明图标按钮的含义，或截断文字的全文。
- 内容是纯文字，且没有任何可交互元素。

## 何时不用

- 内容中有按钮或链接时，使用[气泡卡片](./popover)，提示无法交互。
- 信息重要到不能错过时，写在界面上，不放进悬停。
- 触摸设备是主要场景时，没有悬停。

## 相近组件

- [悬浮卡片](./hover-card)：同样由悬停或聚焦触发，但它是 `aria-modal="false"` 的 `dialog`，有标题与说明，缺省停 700ms 才出、离开 300ms 才收，而文字提示是 `role="tooltip"`，只作为触发器的描述、内容不可聚焦；要预览一个对象（人、文档、商品）时选它。
- [气泡卡片](./popover)：点击才打开，`role="dialog"`，打开后焦点进入浮层，里面可以放按钮、输入框，`modal` 时还能陷住焦点；内容需要交互时选它。

## 标准结构

铺一颗触发按钮，定位层里的 content 先是装提示文字的 `text`、再是箭头。触发按钮的内容取 `trigger-text`（React 是 `trigger`）或 `trigger` 插槽，提示文字取 `content` 或 `content` 插槽；Web Components 是 `trigger-text`、`content` 两个属性与宿主直接子节点上的 `slot="trigger"` / `slot="content"`。触发器总是一颗库生成的按钮，要借用自己的控件当触发器（`asChild`）时手写部件。`shortcut` 只在委托模式下由组件自己铺。

## 特性

- `openDelay` / `closeDelay` 防止指针经过时连续闪烁。
- 同页的提示共用一个接替窗口（`skipDelay`）：横扫一排工具栏钮时提示一个个跟上，不再逐个等延时。
- `XhTooltipProvider`（Web Components 为 `<xh-tooltip-provider>` 容器元素）把子树里的提示放进同一组：组内共用接替窗口、同一时刻只开一个，不同组之间互不接替、互不收起；组上的 `openDelay` / `closeDelay` / `skipDelay` 是组内提示的缺省，提示自己写了就以提示为准。没放进 Provider 的提示同属页面级的那一组。Provider 自身不渲染节点，Web Components 那个元素是 `display: contents`。
- `followCursor` 下跟随中的浮层不接指针，免得挡住触发器上的移动；位置跟手，不做过渡。
- `delegate` 让一个提示管一整个容器，一条工具栏不必每个按钮各包一个提示：
  - trigger 此时是容器，皮肤让它不占盒子。锚点之间换过去时不再等延时、也不重播进场。
  - 指针移出容器或焦点离开容器时收起；按下仍让位给真正的操作，随按下而来的聚焦不打开。
  - 锚点的 `aria-keyshortcuts` 用规范写法（如 `Control+Shift+Z`），按 `platform` 显示成 ⌘⇧Z 或 Ctrl+Shift+Z。文字与快捷键铺在 content 里的 `text` 与 `shortcut` 部件里，排在作者写的箭头之后。
  - 原生禁用的按钮仍收得到指针事件，悬停照样出提示；键盘本来就停不到它。
- `crossOffset`、`flip` 与 `boundary` 原样交给定位引擎，不写就留给引擎缺省。
- content 里的内容缺省常驻、收起只隐藏；`lazyMount` / `unmountOnExit` 改变这一点时，委托模式下组件铺的 `text` 与 `shortcut` 一同挂卸。Web Components 写进 content 里一个 `<template>` 的内容按同一规则挂卸。
- 收起时 `onOpenChange` 带上关闭原因 `reason`：指针移开、等过 `closeDelay` 与同组另一处提示露面把它顶掉报 `hover`；焦点离开、点在提示外报 `interact-outside`；按下触发器报 `close-trigger`；Escape 报 `esc`；`setOpen(false)` 报 `programmatic`。展开时不带。
- 按下触发器即收起，让位给真正的操作；点击带来的那次聚焦不再把提示打开，指针移开再回来、或用键盘聚焦时照常出现。
- 长句在最大宽度内换行，连续长词也会断行，不会把浮层撑出窄屏。
- 默认与[气泡卡片](./popover)同一副浮层面：底、字、边取同一种磨砂材质，两个主题都不反白，与气泡卡片靠一行字的尺寸与控件圆角区分。写了 `tone` 换实心语气底配不透明文字，边界由 on 色 20% 的拼色描边承担（中性描边压在彩色底上看不见）。箭头和气泡同色同边，不画顶部高光；圆角取控件档。
- 正文 14px；内距缺省纵 8 横 12，`sm` 只收纵向（纵 4 横 12），`lg` 纵 12 横 16。
- 进退场与其他锚定列表浮层同一节奏：从锚点一侧短移、淡入放大，退场缩小淡出；入场 `--xh-motion-duration-enter`（200ms），退场 `--xh-motion-duration-exit`（150ms）。

## 无障碍

- 委托模式下提示文字与锚点的名字不同（写了 `data-xh-tooltip`）时，锚点的 `aria-describedby` 引用 `text`；相同就不引用，读屏不念两遍。快捷键只由锚点自己的 `aria-keyshortcuts` 报给读屏。

## 组合

- 挂在[图标](./icon)按钮、[切换按钮](./toggle)、[文本截断](./truncate)上。

## 最佳实践

- 一句话说完，超过一行应换其他形式。
- 图标按钮的可访问名称写在按钮上（`aria-label`），提示只是视觉补充。

## 反模式

- 把唯一的操作说明放进提示，触摸用户无法看到。
- 提示内放链接。
