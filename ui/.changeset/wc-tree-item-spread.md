---
'@xihan-ui/web-components': patch
---

**性能** `xh-tree` 与 `xh-tree-select` 每次更新把叶子行的属性重复铺了三遍，现在只铺一遍。
