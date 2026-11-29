---
'@xihan-ui/styles': patch
---

**修正** 键盘聚焦动作钮时只加焦点环，不再换面。皮肤只给了静息态的底色、字色或描边时，聚焦那一刻原先会跳回形态缺省：字段里的清空钮与增减钮、页头返回钮、Tabs 的关闭钮、分页省略钮等次级字色的钮一聚焦就变深；打开中的日期 / 时间选择器触发器与 Citation 触发器一聚焦就丢了打开面；Notification 卡片里的动作钮一聚焦就换了底。现在 Action Control 配方在 focus-visible 下先读静息态的桥接槽；皮肤或作者另写了 `--xh-action-*-focus-visible` 时仍以它为准，生成器也开始核对回落链只连形态矩阵里缺省同值的两态。

Alert 与 Notification 卡片的关闭钮按面板内关闭钮的约定，聚焦取悬停字色、底仍透明（与 Dialog、Drawer、Popover 一致）；它们原先聚焦时取到的是语气色。
