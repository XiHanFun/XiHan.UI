---
'@xihan-ui/headless': patch
---

**内部整理** 布尔按压通道的两条机器动作（`PRESS.START` 记下按住、`PRESS.END` 撤掉）在 24 个机器里逐字相同，收进 `shared/press` 的 `pressChannelActions`，各机器展开使用。带键的按压通道（记下按住的是哪一项）键名与松开规则因组件而异，照旧各写。行为不变。
