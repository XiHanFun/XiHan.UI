---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `TreeSelect` 已选了靠后的节点时，打开后树停在开头，看不见选中的那一行。现在打开就滚到它那里，页面不跟着滚。
