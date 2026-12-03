---
'@xihan-ui/designer-shell': patch
---

**修复** `<xh-designer-frame>` 窄屏抽屉的无障碍名按当前 `locale` 把这一侧的面板标题列成一句（`Intl.ListFormat`），英文读作「Properties and Outline」；此前不论语言都用中文顿号「、」连接。
