---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Transfer` 某一侧滚下去之后再搜索，列表停在原来滚到的位置，看不见最前面的匹配。现在被搜索的一侧回到第一条，另一侧不动；接了虚拟滚动的一侧同样处理。
