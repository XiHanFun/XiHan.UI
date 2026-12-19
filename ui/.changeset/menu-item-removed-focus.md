---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Menu`、`ContextMenu`、`Menubar` 与 `Cascader` 展开期间，数据更新把焦点所在的条目移走后，焦点掉到页面上、方向键与 Escape 全部失灵；`Menubar` 在 Chromium 里还会整张菜单直接收起。现在焦点交给同一层首个可停留条目，一条都没有时留在浮层里，方向键接着走。带子菜单的条目被移走时同样处理，焦点正在它的子菜单里就回到上一层。`Cascader` 深处那一列的条目被移走时焦点留在本列，已经展开的列不再全部收起。
