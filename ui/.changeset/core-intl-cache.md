---
'@xihan-ui/core': minor
---

**新增** `cachedDateTimeFormat`、`cachedNumberFormat`、`cachedRelativeTimeFormat`：Intl 格式化器按「语言 + 选项」复用，每类上限 256 份，满了丢最早的；构造失败照样抛、不进表。core 的日期格式化与 `ZonedDateTime#toLocaleString`，以及 Heatmap、NumberAnimation、Statistic、Timestamp、时间选择族与直角坐标图原先各自的缓存或每次新建，都改走这一套；原先三张没有上限的表随之收住。
