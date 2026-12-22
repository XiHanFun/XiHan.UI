---
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** 触发器用 `asChild`（Web Components 为嵌套组件当部件）借用作者的按钮时，触发器没给值的属性会盖掉按钮自己写的：套着 `Tooltip` 的禁用按钮不变灰，禁用的按钮当 `Popover`、`Popconfirm`、`Menu` 的触发器时变成可用、点得开浮层。现在触发器没给值的属性不再动按钮自己的。
