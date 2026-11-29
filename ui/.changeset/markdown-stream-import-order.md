---
'@xihan-ui/styles': patch
---

**修正** 只引 `@xihan-ui/styles/markdown-stream.css` 这一份时，视觉隐藏的配方没有跟着来：皮肤头上的 `@import './visually-hidden.css'` 写在一个 `@layer` 块之后，按规范整条作废。现在挪到文件最前；`check-style-entries` 也开始拦「@import 写在规则之后」。
