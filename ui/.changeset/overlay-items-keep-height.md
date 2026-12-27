---
'@xihan-ui/styles': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Select`、`Combobox`、`Mention`、`Cascader`、`TreeSelect`、`Command`、`ExpressionInput` 与菜单族的浮层里条目多到要滚动时，带说明的两行条目被压到单行高、名称与说明叠在一起。现在条目始终保持自己的高度，放不下由列表滚动。

**修复** `Select`、`Combobox`、`Mention`、`Cascader`、`TreeSelect`、`ExpressionInput` 与 `Listbox` 的条目说明比列表宽时，列表被撑出横向滚动。现在说明占一行，放不下显示省略号。
