---
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**内部整理** 对话框与抽屉在 headless 跑同一台机器，三端的适配器原先各写两份逐行对应的骨架（确认事务、浮层与退场闸门、视口租约、引用注入与离场收尾）。现在 Vue / React 各有一个共用的 `useModalSurface`，`useDialog` / `useDrawer` 照旧导出、签名不变；Web Components 的两个元素建在共同的基类上，属性、事件、部件与公开成员在元素清单里逐字不变。行为不变。
