---
'@xihan-ui/core': minor
---

**新增** `trackHoverIntent` 的 `isAtRest` 选项：告诉它这次进入是不是浏览器替停着的鼠标补发的。返回 `true` 时先不开始打开计时，等指针在触发器里真的动了才算进入。不传时行为不变。
