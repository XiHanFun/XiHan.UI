---
'@xihan-ui/styles': minor
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
---

**调整** 图标后面不再垫圆底，只显示图标本身，颜色仍随语气：

- `Dialog` 的标题徽记（命令式对话框的 `badge`，以及 `info`、`success`、`warning`、`error` 四种提示框）：图标由 10px 放大到占满 18px。要保留圆底，给 `--xh-dialog-indicator-bg`，并用 `--xh-dialog-indicator-size` 与 `--xh-dialog-indicator-mark-size` 调圆底与图标的大小。
- 写了 `tone` 的 `EmptyState`：图标大小与没写 `tone` 时一致，`sm` / `md` / `lg` 为 32 / 40 / 56px，原先固定 18px。要保留圆底，给 `--xh-empty-state-indicator-bg` 与 `--xh-empty-state-indicator-box`，图标大小用 `--xh-empty-state-icon-size` 改。
- `Steps` 走过的步直接显示对号；圆点里放了图标的步也直接显示图标。写着序号的圆点不变。要保留圆底，在根上给 `--xh-steps-indicator-bg`、`--xh-steps-indicator-bg-completed` 或 `--xh-steps-indicator-bg-current`。
