---
'@xihan-ui/styles': patch
'@xihan-ui/headless': patch
---

**调整** 部件的收起态改由公共层 `hidden.css` 统一给：带 `data-scope` 与 `data-part` 的节点写着 `hidden` 就不显示，规则排在全部皮肤之后、特异度 (0,5,0)，压得过皮肤里给部件写的 `display`。138 份皮肤里各自补的 558 条 `<部件>[hidden] { display: none }` 随之删掉，计算样式不变。字段与字段集的错误文案带着 `hidden` 仍要留着那一行，连接层给它投影 `data-xh-hidden-visible` 退出这条规则。新增导出 `@xihan-ui/styles/hidden.css`，主入口与 Vite 插件都会带上它；只引单份皮肤文件的，要把它一起引入。
