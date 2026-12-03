---
'@xihan-ui/designer-shell': patch
---

**修复** 类型说明里的几处过期描述：引导步骤 `order` 写明零件的通用步骤占 0–60、设置那一步是 900；外观子菜单与内置命令只列显示工具栏、显示状态栏两条开关；`designerShellCommands` 的 `icons` 键是 `DESIGNER_SHELL_COMMANDS` 的键名而不是命令 id；自动保存的 `changed` 写清变干净时不论开关都删草稿。行为未变。
