---
'@xihan-ui/designer-shell': minor
'@xihan-ui/designer-kit': minor
---

**调整** 设计器属性面板排得更紧凑：标题在控件左边，数字、开关与颜色占半行、相邻两条并排（X 与 Y、宽与高各占一行），没有错误时不再留空行；条件树一条筛选条件占两行；JSON 框空着时两行高；头部的标题与操作排在一行。属性描述可以用 `span` 指定占半行还是整行；复合编辑器用新的 `createPropertyFieldGrid` 排出同样的字段区。标题列的上限与控件列的下限在 `--xh-designer-properties-label-max`、`--xh-designer-properties-control-min` 上调。
