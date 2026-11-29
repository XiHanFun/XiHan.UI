---
'@xihan-ui/web-components': patch
---

**内部整理** 元素接线里各写一遍的几样小工具收进共用处：按名字铺属性的 `put` 与按子树取部件的 `partsIn` 成了元素基类的方法（约 100 个元素原先各带一个闭包或私有方法），「节点原本为空文字才归元素」收进 `createOwnedText`（17 个元素与反馈节点共用），选中值标签里补那层 label 收进 `createTagLabels`（7 份逐字相同）。行为不变。
