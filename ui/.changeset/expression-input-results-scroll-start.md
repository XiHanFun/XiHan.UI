---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `ExpressionInput` 的补全列表滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配。现在光标处的名字一变列表就回到第一条；高亮的那条筛完还在时，保证它留在视野里。
