---
'@xihan-ui/web-components': major
---

**破坏性改名** `<xh-accordion>` 与 `<xh-collapsible>` 的书写方向字段 `textDir` 改名为 `direction`，与其余 48 个元素一致；HTML 属性仍是 `dir`，只经 JS 设置字段的要改。旧名直接删除。另外注册表的三条报错前缀从 `[xihan-ui]` 统一为全库的 `[xh]`。

迁移：`accordion.textDir = 'rtl'` 改为 `accordion.direction = 'rtl'`；写在标签上的 `dir="rtl"` 不用改。
