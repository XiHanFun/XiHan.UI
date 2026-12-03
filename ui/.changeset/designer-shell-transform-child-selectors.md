---
'@xihan-ui/designer-shell': patch
---

**修复** `<xh-designer-transform>` 的样式只落在它自己生成的部件上：上下文工具条里作者写的节点即使带着 `data-part="handle"`、`data-part="frame"` 这类同名属性，也不再被摆成绝对定位、加上描边或换指针形状。
