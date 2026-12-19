---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Menu` 与 `Menubar` 的长菜单用上方向键打开时，焦点落在末条，菜单却停在开头看不见它；滚动过的菜单收起再打开（含 `ContextMenu`），会停在上次滚到的位置。现在每次打开都露出落焦的那一条，没有落焦条目时从头看起，页面不跟着滚。
