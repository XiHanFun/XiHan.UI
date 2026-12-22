---
'@xihan-ui/core': patch
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** 只关掉浮层时，借来当触发器的按钮不再变灰：`Tooltip`、`HoverCard`、`ContextMenu` 设了 `disabled`，触发器用 `asChild`（Web Components 为嵌套组件当部件）借用作者的按钮时，按钮会带上触发器的 `data-disabled`，画成禁用的样子却点得动。现在按钮的禁用样子只看按钮自己。
