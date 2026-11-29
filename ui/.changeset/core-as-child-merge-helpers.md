---
'@xihan-ui/core': minor
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**新增** asChild 与部件属性合并用的几样小工具：`isRoleMarker` / `withoutRoleMarkers`（角色标记与挂载类让位给节点自己的解剖）、`chainCancelable` / `unlessPrevented`（作者的处理器先跑，它 `preventDefault` 了部件的就不跑）、`eventNameOf` / `normalizeEventKey`（处理器键换成事件名、两种大小写归成一种）与 `withoutUndefined`。三端原先各写一份，Web Components 那份的文件头写着「三端落到节点上的属性逐字一样」，这条约束现在由同一份代码保证，行为不变。
