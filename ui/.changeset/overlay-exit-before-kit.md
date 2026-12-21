---
'@xihan-ui/headless': patch
'@xihan-ui/web-components': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
---

**修复** 对话框、弹出卡片一打开就关掉时不派发 `exit-complete`，命令式对话框排在后面的那一个也跟着弹不出来。
