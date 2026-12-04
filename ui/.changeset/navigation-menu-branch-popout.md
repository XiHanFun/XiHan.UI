---
'@xihan-ui/headless': minor
'@xihan-ui/styles': minor
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
---

**新增** NavigationMenu 子级多级嵌套与侧向弹出：面板里的子级可以层层往下带，每一层同时只展开一枝；新属性 `branchPopout`（Web Components 为 `branch-popout`）开启后子级贴着开关行尾一侧弹出一块浮面，悬停即开、离开即收起，行尾空间不够时翻到另一侧。缺省仍是原地展开，当前页所在的那几层随面板一起展开。Escape 一层层往回收。Headless 连接层另有 `branchPath`，`branchValue` 改指最里层展开着的那一枝。

皮肤体积：`navigation-menu.css` 从 16657 涨到 18704 字节（子级浮面的外观、落位与进退场，多级缩进与弹出态的方向标记）。
