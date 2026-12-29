---
'@xihan-ui/styles': minor
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
---

**调整** `Timeline` 的圆点里放了图标或加载环时，直接显示它本身，不再垫一块圆底：颜色随这一条的语气，大小随 `size` 取 16 / 18 / 20px，不必再手动调大圆点；同一条线里图标与普通圆点混用时轴线仍对齐。图标大小可用新增的 `--xh-timeline-icon-size` 改。要保留原来的圆底，在根上给 `--xh-timeline-indicator-bg`、`--xh-timeline-indicator-fg` 与 `--xh-timeline-indicator-size`；圆点里直接写文字的不受影响。
