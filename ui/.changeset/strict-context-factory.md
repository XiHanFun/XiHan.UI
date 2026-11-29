---
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
---

**调整** 部件放错位置时的报错两端统一成同一句、都带 `[xh]` 前缀：React 原先写「XhTextField 的部件要放在 XhTextFieldRoot 里」，现在与 Vue 一致写「[xh] TextField 部件必须用在 XhTextFieldRoot 内」。组件的上下文模块两端都改为建在一个严格上下文工厂上（Vue 照旧用 `Symbol.for` 的注入键），`use*Context` 读钩子的名字、类型与行为不变。
