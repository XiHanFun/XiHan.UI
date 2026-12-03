---
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
---

**修复** `useHoverIntent`（`@xihan-ui/vue/behavior`、`@xihan-ui/react/behavior`）把选项里的 `getHoverBranches` 转交给 core 的 `trackHoverIntent`。此前类型上接受这一项却不转交，指针从触发器或浮层移进经 Portal 搬出去的子级区域时会被当成离开、按时收起。
