---
'@xihan-ui/tokens': patch
---

**修复** 系统开了「减少动态效果」、页面又在 `<html>` 上写了 `data-density="comfortable"` 时，对话框、抽屉等浮层照旧播完整的位移与滑入动画。现在浮层与页面一起减弱；页面里单独标了 `data-density="comfortable"` 的区域也一样。只想让某一处保留完整动效时，在它上面写 `data-motion="default"`，用法不变。
