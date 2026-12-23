---
'@xihan-ui/headless': patch
'@xihan-ui/styles': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Drawer` 里内容多时，增删任何节点都会让整块面板重算样式、操作发卡。分没分三段、标题要不要让出关闭钮那块角，改由面板上的 `data-sectioned` 与 `data-closable` 两个标记表达，样式不再用 `:has()` 找部件；排版不变。直接用 `@xihan-ui/headless` 自己渲染抽屉的，要在 `parts` 里如实给出 `body` 与 `closeTrigger` 在不在场，省略按都在场处理。
