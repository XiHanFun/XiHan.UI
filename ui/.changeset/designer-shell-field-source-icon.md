---
'@xihan-ui/designer-shell': patch
---

**修复** `<xh-designer-field-import>` 的页签画出字段来源的 `icon`：给了图标时排在页签名字之前，作为装饰不参与页签的名字。此前 `DesignerFieldSource.icon` 写了也不显示。
