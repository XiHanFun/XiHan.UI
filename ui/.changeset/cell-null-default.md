---
'@xihan-ui/core': patch
---

**修复** 机器状态格的缺省值写 `null` 时，初值落成了 `undefined`：取初值用的 `defaultValue ?? value` 把 `null` 当成没给。现在缺省为 `null` 且没受控时就从 `null` 起，与类型声明一致；受控时照旧由宿主的值起。可见的后果是 SignaturePad 一笔没写就清空、或宿主攥着值时表单重置，会多派一次 `onDraw`（`path` 为空串），现已不再派发。
