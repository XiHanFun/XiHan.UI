---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Select` 打开时列表停在开头，看不见高亮的那一条：已选了靠后的一项，或用上方向键打开落到末条时都是这样。现在打开就滚到它那里，页面不跟着滚。
