---
'@xihan-ui/headless': patch
'@xihan-ui/web-components': patch
---

**修复** 图表组件与 Sparkline 的 `locale` 类型说明与 CEM 描述写成「数字、日期格式与内建文案的语言」，实际 `locale` 只决定数字与日期的格式，内建文案的语言由 `translations` 与全局语言包决定，现已与行为一致。
