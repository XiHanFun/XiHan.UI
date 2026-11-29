---
'@xihan-ui/headless': patch
---

**内部整理** 表格与字段数组的横向滚动「贴没贴边」判定两份逐字相同，贴边容差常量三份，收进 `shared/dom/scroll-edges.ts` 共用（滚动区判到头也读同一个容差），行为不变。
