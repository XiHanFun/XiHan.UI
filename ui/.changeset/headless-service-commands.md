---
'@xihan-ui/headless': minor
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**新增** 命令式服务的命令面：`notificationServiceCommands(controller, afterCommand?)` 给出通知服务的 `create`、`update`、`dismiss`、四个语气糖、`loading` 与 `promise` 三态；`dialogServiceCommands(controller, defaults)` 给出确认框服务的 `confirm` 与四个告知框，`dialogServiceConfirmSpec` 是 confirm 与 prompt 共用的那份请求拼装（语气缺省 brand、按钮文案没给就取服务的）。`NotificationCreateOptions` / `NotificationMessageOptions` / `NotificationPromiseOptions` 一并由 headless 给出，三端照旧同名转出。三端的服务原先各写一份逐字相同的门面，现在共用这一份，公开的服务接口与行为不变。
