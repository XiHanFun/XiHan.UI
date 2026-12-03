# 抽屉

从屏幕某一边滑出的面板。

## 何时使用

- 内容比对话框长（完整表单、详情），但仍属于当前上下文。
- 窄屏上的导航或筛选面板。

## 何时不用

- 只确认一件事时，使用[对话框](./dialog)或[弹出确认](./popconfirm)。
- 内容需要与页面主体对照查看时，并排展开，不遮挡。

## 相近组件

- [对话框](./dialog)：同一套模态与焦点规则，但居中浮起，宽度按 `size` 档封顶，能拖动、能全屏，而抽屉贴着屏幕的一边滑出；内容短、只需用户做一个决定时选它。
- [浮动面板](./floating-panel)：非模态，能移动、改尺寸、收拢与铺满，位置与尺寸由用户决定，而抽屉固定在 `placement` 那一边滑出、不能挪；面板要像一扇小窗一样被用户摆放时选它。
- [布局](./layout)：`siderPresentation="sheet"` 在窄屏上把侧栏盖在内容上，遮罩或 Escape 收起，但不是模态，侧栏节点与状态始终留在骨架里；窄屏下的侧栏只是骨架的一部分、不必当成一层模态面板时选它。

## 标准结构

- 页头取 `title`、`description`，触发器取触发器文字（Vue 是 `trigger-text`，React 是 `trigger`，Web Components 是 `title-text`、`description`、`trigger-text` 三个属性）；没给触发器文字也没写触发器插槽时不铺触发器，开合交给受控的 `open`。
- 页脚铺取消与确定两颗钮；`actions` 换成只有确定（`alert`）或不铺（`none`），`confirmText` / `cancelText` 改字，缺省取语言包里 `translations.drawer` 的 `ok` / `cancel`。
- 正文与整段页脚经 `body`、`footer` 插槽给出（React 是同名属性，Web Components 是 `slot="body"` / `slot="footer"` 的节点）；`resizable` 时 content 末尾补一根改尺把手。一个组件加三个 prop 就是一个确认抽屉。

## 特性

- `placement` 决定滑出方向；`contained` 让它只占据某个容器而不是整个视口。
- `role` 写成 `alertdialog` 时点外面不关。Web Components 侧的属性是 `dialog-role`：`role` 是 HTML 全局属性，写在宿主上宿主本身就成了对话框，连同里面的触发钮。
- `modal=false` 时定位层也不截获页面指针，页面可以与抽屉并行交互。
- `resizable` 的改尺把手放在朝向页面的那条边上，推向页面那一侧变厚：从右往左排版时 `right` 贴在屏幕左边，把手与推的方向一起翻过来。`panelSize` / `defaultPanelSize` / `onPanelSizeChange` 走受控与非受控；步长与[可调尺寸](./resizable)一致。把手是 content 里的绝对定位节点，content 自己滚动（不用 body 段）时它会随内容滚走，长内容请放进 body。
- 关闭时内容立即失活并退出可访问树；面板与遮罩全部完成退场后释放模态资源并发出 `onExitComplete` / `exit-complete`。退场中重开不会被旧完成关闭。
- `unmountOnExit` 为 false 时，收起由定位层的内联 `display: none` 隐藏、遮罩不留。Web Components 的作者节点一向常驻；写进 content 里一个 `<template>` 的内容按同一规则挂卸：第一次打开克隆，缺省退场播完撤走，`unmount-on-exit="false"` 时克隆一次之后常驻。
- 面板是实体面：1px 描边、不透明底、lg 档投影，边界由描边承担，不只靠影分层；贴住视口的两个角不取圆角、朝向页面的两个角取 10px 圆角（与[对话框](./dialog)同一把尺），不叠渐变与顶光。分三段时头部是一条 48px 的带（紧凑档 44px），三段横向内衬 16px，正文纵 12、尾段纵 16，头下、尾上各一条贴边的 1px 内部分隔线；不分三段时标题行同样落在顶上那条 48px 带的中线上。入场是整面板从画外推入的大尺度位移，走 `--xh-motion-duration-slide` 与 `--xh-motion-ease-slide`，退场走通用的退场时长与曲线。
- 触发器是中性描边的文字钮，展开期间压住为悬停时的中性面；关闭钮是无底（ghost）的图标钮，与[按钮](./button)同一套悬停与按下换底，触屏按住期间也投影 `data-pressed`。关闭钮的叉 12px，距右 16px、落在头部带的中线上。标题取页面级面板标题档（heading-3）、正文色，说明文字为 13px 说明档。
- Body 是模态滚动面：滚到头不带动页面，内容高度变化时保留稳定的滚动条空道；不用三段结构时 content 自身是唯一滚动层：直接子节点按各自的尺寸排开、不被纵向压缩（定高、overflow: hidden 的图表框也保持声明的高度），超出面板的部分整块滚动。
- 确定钮可以挂起异步动作（React 经 `onConfirm`，Web Components 经 `confirmAction`）：挂起期间 Escape 与点外面关不掉，关闭钮随时收得起，挂起中的确认随之作废。手写部件时 `XhDrawerConfirmTrigger` / `XhDrawerCancelTrigger` 是同一对按钮，组合写法照旧。

## 无障碍

- 焦点进入时落在 `initialFocus`；没给时落在内容里第一个可聚焦的控件上，越过关闭钮与改尺把手（除它们之外没有可聚焦的才落在关闭钮上）。关闭后归还触发器。
- `alertdialog` 让读屏用更强的语气念出内容。
- 改尺把手是 `role=separator`。

## 组合

- 内部放[表单](./form)、[侧栏导航](./side-nav)；内容区使用[滚动区域](./scroll-area)。

## 最佳实践

- 提交与取消固定在底部，用户不需要滚动到底部查找。
- 有未保存改动时拦截关闭。

## 反模式

- 在抽屉内再打开抽屉。
- 在宽屏上用抽屉承载可以直接展开的内容。
