---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

DatePicker 开了 `showTime` 时，带着已选值展开面板、或由快捷选项与命令式写值时，聚焦日只取选中值的日期段：原先整串日期时间（如 `2026-07-15T10:30`）写进聚焦日，与日历按日期比对格子的口径不一致。
