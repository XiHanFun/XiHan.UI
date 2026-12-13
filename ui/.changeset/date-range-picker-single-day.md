---
'@xihan-ui/headless': patch
---

**修复** DateRangePicker 不开 `showTime` 时选不出起止同一天的区间：在日历上把同一格点两次、点「今天」这类两端同日的快捷选项，或 `setValue` 给相同的两端，此前都只剩起点、浮层不收起。现在两端都写成那一天，与 `showTime` 下一致。`CalendarRangePicker` 单独使用时不变，同一天仍收成一个值。
