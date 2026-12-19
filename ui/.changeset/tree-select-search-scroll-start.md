---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `TreeSelect` 的树滚下去之后在搜索框里打字，树停在原来滚到的位置，看不见最前面的匹配。现在检索词一变树就回到第一行；已选的那一行不会把列表带走，按下方向键时焦点仍落到它上面。
