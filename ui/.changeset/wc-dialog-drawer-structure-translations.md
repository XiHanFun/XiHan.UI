---
'@xihan-ui/web-components': patch
---

**修复** `<xh-dialog>` 与 `<xh-drawer>` 不写部件时生成的取消、确定两颗钮，缺省文字改为先取元素上的 `translations`、再取全局配置（`setXhConfig` 或外层 `<xh-config>`）里 `dialog` / `drawer` 这一桶的 `ok`、`cancel`。此前只看元素自己的 `translations`，装了中文语言包仍显示 `OK` / `Cancel`。
