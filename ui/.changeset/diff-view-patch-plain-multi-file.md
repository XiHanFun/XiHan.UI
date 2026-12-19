---
'@xihan-ui/headless': patch
---

**修复** `parseUnifiedPatch` 把没有 `diff --git` 头的多文件补丁并成一个文件：`diff -u`、`diff -ru` 的输出就是这种格式，此前所有改动都归到一份模型里，路径只剩最后一个文件的。现在一个文件已有 hunk 后再遇到 `--- ` 路径行就另起一份模型。
