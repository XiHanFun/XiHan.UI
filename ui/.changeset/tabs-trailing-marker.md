---
'@xihan-ui/headless': patch
'@xihan-ui/styles': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Tabs` 的面板里内容多时，增删任何节点都会让整组标签页重算样式、操作发卡。root 里有没有直接放「更多」钮或新增钮，改由根上的 `data-trailing` 标记表达，样式不再用 `:has()` 找钮；排版不变。直接用 `@xihan-ui/headless` 自己渲染标签页的，把「更多」钮或新增钮直接放在 root 里就给 `trailing: true`；省略时看此刻有没有钮要露面（开了 `addable`，或标签带放不下）。
