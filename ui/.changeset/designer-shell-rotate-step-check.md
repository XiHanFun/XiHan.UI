---
'@xihan-ui/designer-shell': patch
---

**修复** `<xh-designer-transform>` 的 `rotateStep`（`rotate-step`）不是有限的正数时，赋值后的那次更新就抛 `RangeError`；此前要等到按住 Shift 拖旋转柄时才在指针事件里抛出。
