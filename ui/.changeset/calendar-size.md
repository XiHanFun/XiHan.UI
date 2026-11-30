---
'@xihan-ui/headless': minor
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
'@xihan-ui/styles': minor
---

**新增** CalendarPicker 与 CalendarRangePicker 加 `size`（sm / md / lg，缺省 md 与原来一致）：列宽下限与星期行高取 `control-h-*`，日期与星期的字号取 `control-font-*`；lg 档的日期格圆取 `chip-h-lg`、标题栏的翻页钮与年月钮升到 Action Control sm 档。sm 档的日期格圆仍是 24，不低于细指针命中下限。嵌在 DatePicker / DateRangePicker 面板里的日历不随字段档。
