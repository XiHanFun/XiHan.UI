---
'@xihan-ui/react': patch
'@xihan-ui/vue': patch
'@xihan-ui/web-components': patch
---

**修复** 接了虚拟滚动的列表，用滚轮把持有焦点的那一行滚出窗口后，整个列表不再有 Tab 停靠点，键盘进不来。React 的 `Tree` 在各浏览器里都会这样；Vue 的 `Tree` 与 Web Components 的 `xh-tree`、`xh-listbox`、`xh-transfer` 在移除节点时不派失焦事件的浏览器（如 Safari）里会这样。现在焦点行离开窗口就如实上报失焦，列表容器重新进 Tab 序列。
