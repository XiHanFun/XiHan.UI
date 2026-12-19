---
'@xihan-ui/core': minor
---

**新增** `trackHoverIntent` 返回的停止函数带 `cancelOpen()`：作废已经起头、还没到点的报开，浮层被点击、按键或程序收起时调用，免得收起后又被那次计时打开。返回值的类型是新导出的 `HoverIntentTracker`，直接调用仍是停止跟踪。
