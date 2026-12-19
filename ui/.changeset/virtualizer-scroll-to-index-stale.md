---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Virtualizer` 在用户刚滚走、滚动事件还没到的那一刻调用 `scrollToIndex`，会按旧的滚动位置判断，误以为已经在目标处而不滚。
