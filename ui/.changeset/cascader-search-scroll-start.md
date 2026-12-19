---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Cascader` 的搜索候选滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配，高亮也落在看不见的第一条上。现在搜索词一变列表就回到第一条。
