# 对话框

浮在页面之上的一层，通常需要用户处理完成后才能回到页面。

## 何时使用

- 需要用户做出决定且不能忽略（确认删除、填写必要信息）。
- 一段独立的子任务，完成后回到原处。

## 何时不用

- 只提示一条结果时，使用[通知](./notification)的轻提示预设。
- 内容是页面主流程的一部分时，直接展开在页面内。
- 内容很长或是完整表单时，使用[抽屉](./drawer)或单独页面。

## 相近组件

- [抽屉](./drawer)：同样缺省模态、同样是 `dialog` / `alertdialog`，但从屏幕的一边滑出，`resizable` 时能拖动改厚度，`contained` 时挂在局部容器里，而对话框居中浮起，可以拖动、可以全屏；内容较长（完整表单、详情），又要留在当前上下文里时选它。
- [弹出确认](./popconfirm)：贴在触发器旁的非模态气泡，不陷焦点、不锁滚动，只有标题、说明与确定、取消两颗钮，`onConfirm` 返回 thenable 即挂起等待，而对话框居中、缺省模态，正文可以放完整说明；影响有限、触发器就在近处的操作只需就近确认一句时选它。
- [浮动面板](./floating-panel)：非模态，不夺取焦点，能移动、改尺寸、收拢与铺满，层外交互也不收起，位置与尺寸经回调可以保存，而对话框缺省模态，不能改尺寸，也不能收拢；面板要长时间开着、一边看页面一边操作时选它。

## 标准结构

- 页头取 `title`、`description`，触发器取触发器文字（Vue 是 `trigger-text`，React 是 `trigger`，Web Components 是 `title-text`、`description`、`trigger-text` 三个属性）；没给触发器文字也没写触发器插槽时不铺触发器，开合交给受控的 `open`。
- 页脚铺取消与确定两颗钮；`actions` 换成只有确定（`alert`）或不铺（`none`），`confirmText` / `cancelText` 改字，缺省取语言包里 `translations.dialog` 的 `ok` / `cancel`。
- 正文与整段页脚经 `body`、`footer` 插槽给出（React 是同名属性，Web Components 是 `slot="body"` / `slot="footer"` 的节点）。一个组件加三个 prop 就是一个确认对话框。

## 特性

- `modal` 决定是否锁住下层：非模态不创建遮罩，页面仍可点击、聚焦和滚动；展开期间切换会同步更新这些约束。
- `role` 写成 `alertdialog` 时点外面不关。Web Components 侧的属性是 `dialog-role`：`role` 是 HTML 全局属性，写在宿主上宿主本身就成了对话框，连同里面的触发钮。
- `closeOnEscape` 与 `closeOnInteractOutside` 分别管 Escape 与点外面能否关闭。
- 内容区可以内部滚动。Body 是模态滚动面：滚到头不带动页面，内容高度变化时保留稳定的滚动条空道。
- `draggable` 让面板可以挪走：落在标题栏里的按钮、链接与表单控件照常点。键盘经 `drag-trigger` 挪：它是一块透明的把手，放在 header 里时铺满标题栏。拖动位移与进出场的平移、缩放叠加，拖过的面板从拖到的位置退场。Web Components 侧的属性是 `panel-draggable`：`draggable` 是 HTML 全局属性，写在宿主上会把它变成原生拖放源。
- `fullscreen` 下分了 header / body / footer 三段时头尾定在原处、正文吃掉剩下的高度。面板靠 `positioner` 拉满：Vue / React 的 Content 自带这一层，Web Components 要写 `positioner` 部件。
- 面板是实体面：1px 描边、不透明底、lg 档投影，圆角 10px，不叠渐变与顶光。分三段时头部是一条 48px 的带（紧凑档 44px），横向内衬 20px；正文纵 24 横 20，尾段纵 16 横 20；头下、尾上各一条贴边的 1px 内部分隔线。不分三段时标题行同样落在顶上那条 48px 带的中线上。触发器是中性描边的文字钮，关闭钮是无底（ghost）的图标钮，与[按钮](./button)同一套悬停与按下换底，触屏按住期间也投影 `data-pressed`。关闭钮的叉 12px，距右 16px、落在头部带的中线上。标题取页面级面板标题档（heading-3）、正文色，说明文字为 13px 说明档。
- 关闭时内容立即失活并退出可访问树，内容与遮罩的退场动画全部完成后再释放模态资源，并发出 `onExitComplete` / `exit-complete`。重开撤销旧退出。
- `unmountOnExit` 为 false 时，收起由定位层的内联 `display: none` 隐藏、遮罩不留。Web Components 的作者节点一向常驻；写进 content 里一个 `<template>` 的内容按同一规则挂卸：第一次打开克隆，缺省退场播完撤走，`unmount-on-exit="false"` 时克隆一次之后常驻。
- 确定钮可以挂起异步动作（React 经 `onConfirm`，Web Components 经 `confirmAction`）：挂起期间 Escape 与点外面关不掉，关闭钮随时收得起，挂起中的确认随之作废。手写部件时 `XhDialogConfirmTrigger` / `XhDialogCancelTrigger` 是同一对按钮，组合写法照旧。
- 另有命令式服务，业务代码一次调用即可弹出。服务与声明式组件共用 `Header / Body / Footer` 三段：标题和徽记在 Header，字符串、函数正文及取值表单在 Body，操作按钮在 Footer。长内容只滚动 Body，头尾保留在面板内。徽记只显示图标、颜色随语气，不垫圆底。
- 命令式服务的 `onOk` 返回 `false` 只阻止关闭；同步抛错或 Promise 拒绝会保持对话框打开，设置独立 `service.actionError` 并触发 `onActionError({ cause })`。`cause` 保留原始异常，不直接转成用户提示。
- 失败提示与确定 / 取消钮缺省取语言包里 `translations.dialog` 的 `actionError` / `ok` / `cancel`（服务 `config` 里的语言包，自定义元素侧取宿主所在处的全局配置），个别服务用 `actionErrorText` / `okText` / `cancelText` 覆盖：Vue 支持字符串/ref/getter，React 支持字符串/getter，Web Components 使用字符串，与各端按钮文案合同一致；提示位于 Body 的 `role=alert` 实时区。重试先清理旧异常，关闭或切换请求后旧 Promise 不再写回。
- 服务宿主或函数正文渲染失败会拒绝所属请求，`onActionError` 通知自身失败也会拒绝所属请求；业务需要处理返回 Promise 的拒绝。显式 `target` 必须是当前文档中已经连接的元素，无法展示时不会解析为取消或永久等待。

## 无障碍

- 焦点进入时落在 `initialFocus`；没给时落在内容里第一个可聚焦的控件上，越过关闭钮与拖动把手（除它们之外没有可聚焦的才落在关闭钮上），`alertdialog` 落在内容容器本身。关闭后归还触发器。
- `alertdialog` 让读屏用更强的语气念出内容。

## 组合

- 内容区放[滚动区域](./scroll-area)；按钮行使用[按钮组](./button-group)；轻量确认场景改用[弹出确认](./popconfirm)。

## 最佳实践

- 标题说明本次要做什么，不写“提示”。
- 确认按钮的文字写具体动作（“删除”），不写“确定”。
- 破坏性操作使用危险语气，并让取消成为默认焦点。

## 反模式

- 在对话框内再打开对话框。
- 内部有未保存的输入却允许点击外部关闭。
