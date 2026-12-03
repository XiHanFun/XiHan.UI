---
'@xihan-ui/sound': patch
---

**修复** `withDialogSound` / `withNotificationSound`（及底层的 `withDialogSoundService` / `withNotificationSoundService`）包装后的服务，访问器成员改为原样转发。此前包装时用对象展开复制服务，Dialog 服务的 `actionError` 被读成包装那一刻的值，之后始终是 `null`。
