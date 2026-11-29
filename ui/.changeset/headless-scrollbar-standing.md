---
'@xihan-ui/headless': minor
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**新增** `scrollbarStanding(service, props?)` 与 `scrollbarsShareCorner(services, axisCount, props?)`：自绘滚动条常驻在场的判定（没有交给原生滚动，且常显或内容溢出），以及两条轴都在场时各自让出交叉口那一格。三端的滚动面宿主原先各写一份，现在共用这一份，行为不变。
