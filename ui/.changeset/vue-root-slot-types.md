---
'@xihan-ui/vue': patch
---

**修复** `XhAccordionRoot`、`XhBreadcrumbRoot`、`XhNavigationMenuRoot`、`XhRadioGroupRoot`、`XhTabsRoot`、`XhToggleGroupRoot` 的插槽写上类型：`#content`、`#separator`、`#ellipsis`、`#panel`、`#label`、`#item` 的载荷有了类型，插槽名或载荷字段写错时 `vue-tsc` 会报错。
