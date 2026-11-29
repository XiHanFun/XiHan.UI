---
'@xihan-ui/core': minor
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**新增** `createPullTrackers()`：拉式 track 的登记与比对（依赖按 `Object.is` 比对、回调抛错时这次变化留给下一轮补跑、多项抛错合成 `AggregateError`）。React 与 Web Components 的运行时原先各写一份逐行相同的实现，现在共用这一份，行为不变。
