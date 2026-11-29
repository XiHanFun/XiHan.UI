---
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**内部整理** 七个图表的无障碍等价物（一句摘要加一张视觉隐藏的数据表）三端各收成一份家族共用件，原先每端七份逐字相同。Web Components 那份取直角坐标图原有的增量写法：数据表按位置复用行与单元格、文字变了才写，饼图、雷达图等六个图表随之在流式追加时也不再整张重建，读屏的浏览缓冲不被整个换掉；产出的 DOM 不变。
