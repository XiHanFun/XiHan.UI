---
'@xihan-ui/react': patch
---

**内部整理** 「最新值 ref」（每次渲染把这一帧的值写进 ref，事件与效应里现读）37 处两行写法收进 `runtime/use-latest` 的 `useLatest`；之后还会另行写入的那几个 ref 不是这一类，照旧。行为不变。
