---
'@xihan-ui/core': minor
'@xihan-ui/headless': patch
---

**新增** `matchTypeaheadIndex(count, from, query, textAt, skip?)`：连打检索的匹配规则，与条目是 DOM 节点还是数据无关（普通前缀允许命中当前项，同一字符连打从下一项轮换，不分大小写、去掉首尾空白）。`matchTypeahead` 与 headless 虚拟集合按数据条目的检索原先各写一遍这条规则，现在都建在它上面，行为不变。
