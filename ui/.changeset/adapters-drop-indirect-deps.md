---
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

三个适配器的 `dependencies` 不再列出源码里没有引用的 `@xihan-ui/viz` 与 `@xihan-ui/motion`；两者照旧随 `@xihan-ui/headless` 一起装上，使用者不必改动。
