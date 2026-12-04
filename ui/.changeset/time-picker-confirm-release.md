---
'@xihan-ui/headless': patch
---

**修复** TimePicker 多选时用 Enter / Space 按下「添加」：收完这一个钮就变禁用、不会再来 keyup，按压面此前一直留着。现在「添加」按不下去时由机器当场松开，与清空钮没东西可清时同一个处理。
