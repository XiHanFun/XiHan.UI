---
'@xihan-ui/web-components': patch
---

**内部整理** 作者写在角色节点上的身份声明（`index`、`segment`、`unit`）收进 `dom/declared.ts`：六个元素各带一份逐字相同的下标读法，时间族三个元素各带段位与单位的读法，现在共用一份。写坏了或没写照旧按文档序补，行为不变。
