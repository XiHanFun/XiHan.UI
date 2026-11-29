---
'@xihan-ui/headless': patch
'@xihan-ui/pointer': patch
---

**内部整理** 「正的有限数，否则取缺省」（时长、间隔、尺寸、比例）十几处各写一遍，`Number.isFinite(x) ? x : 0` 的同名局部函数五份，收进 headless `shared/number` 的 `positiveOr` / `finiteOr`；pointer 包内两份合成一份。图表里返回 null 的两个变体语义不同，没动；motion 那一份留在原处。行为不变。
