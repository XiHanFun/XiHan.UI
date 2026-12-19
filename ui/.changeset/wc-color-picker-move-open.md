---
'@xihan-ui/web-components': patch
---

**修复** `xh-color-picker` 展开着（含 `inline`）被搬到文档别处时，浮层内容被错误地藏起，要等下一轮更新才重新出现。现在与其他选择器一致：只有收起着离开文档时才藏。
