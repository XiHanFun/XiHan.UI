---
'@xihan-ui/designer-kit': patch
---

**修复** `dataFieldsFromJsonSchema` 把 `oneOf` / `anyOf` 里只在一支必填的字段也标成必填：「刷卡或转账」二选一时卡号与账号会同时必填，只写 `required` 表示「至少给一个」时第一支被当成必填。现在每一支都必填的才算必填，节点自己写的照算。
