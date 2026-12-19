---
'@xihan-ui/designer-shell': patch
---

**修复** `<xh-designer-outline>` 搜索时，换选中或其他属性会把整棵大纲重画一遍，行节点全部换新。现在只有节点、搜索词、只读状态或文案变了才重画。
