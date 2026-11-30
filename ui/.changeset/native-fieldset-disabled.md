---
'@xihan-ui/core': minor
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
---

**新增** 组件库的控件认作者写的原生 `<fieldset disabled>`：落在里面时与写在 Fieldset 上的 `disabled`、全局配置里的作用域禁用走同一条路，整套按禁用处理（禁用面、`aria-disabled`、不响应交互），首个 `<legend>` 里的不算，撤掉 fieldset 的 `disabled` 即恢复。此前浏览器只禁用了里面的原生按钮与输入框，组件库的控件不变灰，滑块、取色区这类非原生节点还能操作。不吃作用域禁用的滚动条照旧不受影响。

- core：新增 `isInDisabledFieldset(node)` 与 `observeDisabledFieldset(node, onChange)`，判法与浏览器判原生表单控件相同。
- Web Components：沿祖先链解析配置时认出禁用的原生 fieldset，fieldset 开关 `disabled` 时叫醒子树重渲。
- Vue：组件挂载后从根节点往上判，并进作用域配置。
- React：`useMachine` 新增选项 `host`（组件在文档里的节点）；各组件已把根节点（浮层类为触发钮）交进去。

**修复** `<xh-grid-list>`、`<xh-navigation-menu>`、`<xh-citation>` 经作用域禁用（或实例上的 `disabled`）禁用后再解禁，条目仍停在禁用：解禁那一帧把自己写回的 `aria-disabled` / `disabled` 当成了作者的声明。现在区分作者写的与自己写回的，解禁即恢复。
