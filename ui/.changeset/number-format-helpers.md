---
'@xihan-ui/headless': patch
---

**内部整理** 交给样式的取整与长度格式化一行函数（百分比 5 份、像素 2 份、保留几位小数 5 份、补零 5 份）收进 `shared/number` 的 `cssPercent` / `cssPx` / `roundTo` / `padInteger`，逐值与原写法一致，行为不变。
