---
'@xihan-ui/designer-shell': patch
---

**修复** 命令工具栏上的命令执行后自己变得不可用时（如把撤销撤到底、清空历史），焦点丢到页面上，方向键与设计器的快捷键都不起作用。现在焦点留在那颗按钮上。不可用的按钮改写 `aria-disabled="true"`，不再写原生 `disabled`；宿主按 `disabled` 或 `:disabled` 查这些按钮的，改查 `aria-disabled`。
