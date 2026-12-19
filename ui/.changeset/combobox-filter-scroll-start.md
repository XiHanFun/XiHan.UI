---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Combobox` 的候选列表滚下去之后再打字，列表停在原来滚到的位置，看不见最前面的匹配；虚拟化时会停在新结果的底部。现在每次打字后列表回到第一条；键盘高亮的那一条筛完还在时，仍保证它看得见。
