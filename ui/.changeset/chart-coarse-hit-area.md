---
'@xihan-ui/headless': patch
'@xihan-ui/styles': patch
---

**修正** 关系图、饼图、雷达图与桑基图在触控与触笔下按粗指针命中区（`--xh-control-hit-coarse`，44px）拾取，此前一律按 24px；桑基图比 24px 细的流带也朝外放宽到最小命中尺寸。直角坐标图列式数据的粗指针命中区改读同一条令牌，不再写死 44。图表皮肤在根上新增私有度量槽 `--xh-_chart-metric-hit-coarse`，图表度量多了 `hitCoarse` 一项。
