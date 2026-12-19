---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** 鼠标停在展开的列表上、改用方向键走时，列表一滚动，高亮就被鼠标下面那一条抢回去，走几步退几步。`Menu` 与 `ContextMenu` 在各浏览器里都会出现，`Select`、`Combobox`、`Command`、`Mention`、`ExpressionInput` 与 `Cascader` 的搜索结果出现在 Safari（WebKit）里。现在鼠标没有真的移动就不改高亮；鼠标一动，高亮照常跟到鼠标下面，滚轮滚动后也照常跟随。同时修正两处同因的问题：带子菜单的条目滚到停着的鼠标下面时，子菜单不再自己弹开并把焦点带进去；`Cascader` 开 `expandOnHover` 时，展开的列不再停在鼠标下那一条、与键盘所在的条目对不上。
