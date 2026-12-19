---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Command` 的结果列表滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配，高亮也落在看不见的第一条上。现在检索串一变列表就回到第一条；宿主远程检索、先清空旧结果再给新结果时也一样。
