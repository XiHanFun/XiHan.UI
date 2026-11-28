---
'@xihan-ui/tokens': major
---

**移除** 图表有序色阶令牌 `--xh-chart-ordinal-1` 至 `--xh-chart-ordinal-6`。库里没有组件消费它们：漏斗图的阶段一直取顺序色阶（`--xh-chart-sequential-start / -mid / -end`，第一段最深、逐段退到色阶的 30%，`palette` 可换色相）。自己的样式引用了这组令牌的，改用顺序色阶的三个锚点，或在主题里另行定义。
