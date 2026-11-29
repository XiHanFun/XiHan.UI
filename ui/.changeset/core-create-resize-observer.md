---
'@xihan-ui/core': minor
'@xihan-ui/headless': patch
---

**新增** `createResizeObserver(win, callback)`：元素所属的窗口有 ResizeObserver 就建一个，没有给 `null`。Table、Virtualizer、Scrollbar、Truncate、QuestionFlow、FieldArray、MarkdownStream、图表与滑动指示条等十余处各写的探测改用它，行为不变。ExpressionInput 原先判的是全局的 ResizeObserver，现在按输入框所属的窗口建，放在 iframe 里也能随尺寸重量。
