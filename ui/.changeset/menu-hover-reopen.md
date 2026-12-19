---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** 悬停展开的 `Menu`：鼠标移入触发按钮后抢在悬停展开之前点开、随即按 Escape 或再点一次收起，菜单会自己再打开。现在菜单一收起，还没到点的悬停展开就作废，鼠标离开再移入才重新计时。
