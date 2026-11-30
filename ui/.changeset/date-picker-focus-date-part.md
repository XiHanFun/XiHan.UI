---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

DatePicker 开了 `showTime` 时，带着已选值展开面板，聚焦日只取选中值的日期段：原先整串日期时间写进聚焦日，日历按日期比对格子对不上，键盘焦点落不到选中那一天。
