---
'@xihan-ui/styles': patch
'@xihan-ui/headless': patch
---

**调整** 部件没写内容时皮肤画的兜底字形（关闭钮的叉、翻页与展开箭头、选中对号等）改由家族配方 `family/glyph.css` 统一画：连接层在这些部件上投影 `data-xh-glyph`，配方给字形的盒、基线微调、`currentColor` 填色与遮罩，皮肤只在要画的那一态写 `content: ''`，并把字形令牌交给私有槽 `--xh-_glyph-mark`，各皮肤里逐字重复的那段画法随之删去，字形的尺寸、位置与颜色不变。
