---
'@xihan-ui/core': minor
'@xihan-ui/headless': minor
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
---

**新增** 组件库的控件认作者写的原生 `<fieldset disabled>`：落在里面时与写在 Fieldset 上的 `disabled`、全局配置里的作用域禁用走同一条路，整套按禁用处理（禁用面、`aria-disabled`、不响应交互），首个 `<legend>` 里的不算，撤掉 fieldset 的 `disabled` 即恢复。此前浏览器只禁用了里面的原生按钮与输入框，组件库的控件不变灰，滑块、取色区这类非原生节点还能操作。不吃作用域禁用的滚动条照旧不受影响。

fieldset 里的原生按钮、输入框与隐藏输入仍由浏览器停用，组件不在它们身上另写 `disabled`：撤掉 fieldset 的 `disabled` 当场就能聚焦、随表单提交，与原生 fieldset 一样同步，不必等组件重渲；`aria-disabled` 与禁用面随组件重渲跟上。条目自己的禁用、组件自己写的 `disabled`、作用域禁用照常写；Portal 出去的浮层内容不在 fieldset 里，同样照写。字段、表单、按钮组往下交的禁用不带 fieldset 的那一份，里面的控件各自认得出来。

- core：新增 `isInDisabledFieldset(node)` 与 `observeDisabledFieldset(node, onChange)`，判法与浏览器判原生表单控件相同。
- headless：`fillXhConfigDefaults` 与 `withXhConfigBase` 新增参数 `fieldset`（组件落在禁用的原生 fieldset 里），禁用只因它时另作标记；新增 `disabledByFieldset(prop)` 读这个标记，connect 据此决定原生控件上的 `disabled`。
- Web Components：沿祖先链解析配置时认出禁用的原生 fieldset，fieldset 开关 `disabled` 时叫醒子树重渲；元素本身在 fieldset 里时单独交给配置合并，搬进 Portal 的浮层内容按作用域禁用。
- Vue：声明了 `disabled` 的组件在挂载后从根节点往上判，没有 `disabled` 的组件不带这份判定。`useFieldContext()` 拿到的字段上下文新增 `disabledForControls`。
- React：`useMachine` 新增选项 `fieldset`（交 `useFieldsetDisabled`）与 `host`（组件在文档里的节点，浮层类为触发钮）；声明了 `disabled` 的组件已接好。`useFieldContext()` 拿到的字段上下文新增 `disabledForControls`。

**修复** `<xh-grid-list>`、`<xh-navigation-menu>`、`<xh-citation>` 经作用域禁用（或实例上的 `disabled`）禁用后再解禁，条目仍停在禁用：解禁那一帧把自己写回的 `aria-disabled` / `disabled` 当成了作者的声明。现在区分作者写的与自己写回的，解禁即恢复。
