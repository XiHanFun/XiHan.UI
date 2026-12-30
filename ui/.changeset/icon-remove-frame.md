---
'@xihan-ui/headless': major
'@xihan-ui/styles': major
'@xihan-ui/vue': major
'@xihan-ui/react': major
'@xihan-ui/web-components': major
---

**移除** `Icon` 的底框属性 `frame`（取值 `solid`、`subtle`、`outline`、`ghost`），连同状态属性 `data-frame` 与六个覆盖槽 `--xh-icon-frame-size`、`--xh-icon-frame-glyph-size`、`--xh-icon-frame-radius`、`--xh-icon-frame-bg`、`--xh-icon-frame-border`、`--xh-icon-frame-shadow`。图标一律只显示图形本身，颜色用 `tone` 给。升级时删掉 `frame` 与这几个覆盖槽即可；确实需要底座的地方，在图标外面自己包一层带底色的元素。
