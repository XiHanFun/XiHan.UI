---
'@xihan-ui/icons': patch
---

**修复** `xihan-icons --dts` 生成的声明从 `@xihan-ui/icons` 引入并转出 `IconNode`、`IconRecord`、`IconTag`，不用再在产物旁边手补 `types.d.mts`；此前它引的是同目录下并不存在的 `./types.mjs`。命令产物的首行改为通用的「勿手改」标记，不再写本包自己的构建来源。`@xihan-ui/icons/codegen` 的 `renderModule`、`renderDeclaration` 相应新增可选的 `{ header }` 与 `{ header, typesFrom }`，缺省即上述行为。
