---
'@xihan-ui/styles': patch
---

**修复** FileUpload 的两处皮肤：拖放区的键盘聚焦描边读了继承来的语气色，放在带 `data-tone` 的面里会被染成语气色，现一律取 `--xh-border-control-focus`；根上的 `--xh-icon-size` 兜底取的是随文字号，作者放进来的图标比同档控件小一圈，现按 `size` 取控件内图标档（sm / md / lg 依次 `--xh-glyph-size-sm` / `md` / `lg`）。两支覆盖槽 `--xh-file-upload-dropzone-border-focus`、`--xh-file-upload-icon-size` 照旧可用。
