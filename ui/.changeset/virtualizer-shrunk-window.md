---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Virtualizer` 滚下去之后条目总数变少时，React 里会先拿旧窗口渲染一遍：`virtualItems` 带着已经越界的下标，按下标取数据得到 `undefined`，常见写法直接抛错、整块界面消失（例如虚拟化的 `Combobox` 滚到中间再打字筛选）。现在交出的窗口不会越过当前的 `count`。
