---
'@xihan-ui/core': patch
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** 条目多的列表增删时不再卡顿：换位与离场改为整批量完再整批改，一次增删只重算几次样式，不随条目数增长；列表自己滚动时，滚在可视范围之外的条目不播换位与离场，直接落到新位置。`Transfer` 搬几百条的列表最明显，`TagsInput`、`TagGroup`、`FieldArray`、`GridList`、`FilterBuilder`、`FileUpload`、`Table`、`Tree`、`Tabs`、`Notification`、`Breadcrumb` 用的是同一套动效，一并受益。
