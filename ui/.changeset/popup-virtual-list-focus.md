---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/web-components': patch
---

**修复** `Select`（`virtual` 或接了 `virtualizer`）与接了 `virtualizer` 的 `TreeSelect` 展开后，用滚轮把焦点所在的行滚出窗口，方向键、回车与按字跳转全部失灵，要按 Escape 重新展开才恢复。现在焦点交给列表本体，滚到的位置保持不动，方向键从原来那一行接着走。展开期间持有焦点的选项被换掉时，焦点同样留在浮层里，不再掉到页面上。
