---
'@xihan-ui/chat-stream': patch
---

**修复** 服务端在 `start` 帧里下发的 `messageId` 与会话里已有的消息重复时，`createThreadStore` 抛出未处理的 Promise 拒绝、状态停在 `submitted` 不再更新。现在这一轮按失败结束：`status` 变为 `'error'`，`error` 写明重复的 id，这条回复保留本地生成的 id 并记为失败，可以照常重试或再提问。
