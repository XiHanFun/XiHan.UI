---
'@xihan-ui/headless': patch
---

**修复** `parseUnifiedPatch` 把 `diff -u` 写在路径后面的修改时间留在 `oldPath` 与 `newPath` 里，差异视图的头部会连时间一起显示。现在只取制表符之前的路径。
