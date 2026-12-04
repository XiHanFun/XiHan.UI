---
'@xihan-ui/headless': minor
'@xihan-ui/styles': minor
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
---

**新增** Transfer 分组全选：条目可写 `group` 声明所属分组，新部件 `group-select-all-trigger`（Vue / React 的 `XhTransferGroupSelectAllTrigger`）是分组标题行的三态勾选钮，组名写在它里面，只勾选或取消本组在本侧可见且未禁用的条目；它不进 Tab 序列、按下不抢焦点，只是指针的快捷入口、对读屏隐藏（listbox 里只许有选项与分组），三态落在 `data-state` 上；读屏与键盘上焦点条目所在的组由 `Ctrl+Shift+A` / `Cmd+Shift+A` 切换，组名经分组的 `aria-labelledby` 报出。Headless 连接层另有 `groupCheckState(side, group)` 与 `toggleGroup(side, group)`。有组首的分组里，组员像树的子级一样缩进一级，方框落在组名底下。
