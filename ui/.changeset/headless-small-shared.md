---
'@xihan-ui/headless': patch
---

**内部整理** 三处零散的重复收成一份：日期与时间四个选择器机器的列滚动目标改用 `shared/time/column-scroll` 的 `columnScrollTargetOf`；字段数组的 `moveRow` 改为转调 pointer 的 `moveItem`（导出名保留，非整数下标也按越界原样返回）；弹性布局、栅格、表单与瀑布流四处本地的断点档位清单改用 core 的 `BREAKPOINT_TIERS`。行为不变。
