---
'@xihan-ui/code-highlight': patch
---

**修复** SQL 关键字不分大小写：`SELECT`、`From` 与 `select` 一样着色。`LangSpec` 新增可选的 `caseInsensitive`，为 `true` 时关键字表写小写、比对前把词转成小写；其余语言照旧区分大小写。
