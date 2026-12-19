---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Cascader` 已选了靠后的一项时，打开后各列停在开头，看不见选中的那一条。现在已选路径经过的每一列都滚到路径上的那一项。
