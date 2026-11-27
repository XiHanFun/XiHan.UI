---
'@xihan-ui/styles': minor
---

**调整** GridList 与 Transfer 的勾选方框改得与 Checkbox、CheckboxGroup、Tree、TreeSelect、Listbox、Cascader 同一副：GridList 行首方框静息描边由 `--xh-border-control` 改取 `--xh-border-strong`，指针落在行上时没勾的方框描边升到 `--xh-border-control-hover`，禁用的行方框退到 `--xh-border-default` 描边 + `--xh-bg-subtle` 淡底、勾取禁用前景；Transfer 指针落在条目或全选格上时，没勾的方框描边同样升一档。

**新增** 覆盖槽 `--xh-grid-list-row-indicator-border-hover`、`--xh-grid-list-row-indicator-border-disabled`、`--xh-grid-list-row-indicator-bg-disabled`、`--xh-grid-list-row-indicator-fg-disabled` 与 `--xh-transfer-checkbox-border-hover`。
