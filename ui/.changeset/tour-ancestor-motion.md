---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
'@xihan-ui/designer-shell': patch
---

**修复** `Tour` 在还播着进场动画的容器里打开时（全屏对话框里的设计器一打开就开始引导），遮罩、高亮框与气泡停在动画途中的位置和尺寸，遮罩四周留一圈没变暗。现在三者跟着容器走到动画播完。
