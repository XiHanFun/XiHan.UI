---
'@xihan-ui/sound': minor
'@xihan-ui/web-components': minor
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
---

**新增** `@xihan-ui/web-components/sound` 子入口：`withNotificationSound` / `withDialogSound` 给命令式服务配声，`bindSoundOnPress(element, value?)` 给单个元素配声（返回撤销函数），`getSoundPlayer` / `setSoundPlayer` 管共享播放器，与 Vue、React 的 sound 子入口同名同形。`@xihan-ui/sound` 是可选 peer，不用音效时不必安装。

`@xihan-ui/sound` **新增** `createSoundEntry()`：一个适配器入口一份共享播放器槽，服务配声与元素配声都接这只播放器、服务另接首次手势解锁。Vue 与 React 的 sound 子入口原先各写一份逐行相同的实现，现在三个入口共用这一份，导出名与行为不变。
