---
'@xihan-ui/headless': minor
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
---

**修复** NavigationMenu 指针从入口划向面板时容易收起：入口与面板之间隔着一段空隙，指针穿过它就离开了整套导航，此前当场收起，只有划得够快才进得了面板。现在指针离开后等 `closeDelay`（新属性，缺省 300ms，Web Components 为 `close-delay`）才收起，期间回到入口、面板或外壳里即撤销，与菜单、悬停卡片同一档；Headless 机器多了 `closing` 状态与 `POINTER.ENTER` / `POINTER.LEAVE` 事件。

**修复** NavigationMenu 面板装在共享外壳 `viewport` 里时键盘进不了面板：外壳在文档序上排在整条列表之后，Tab 从展开的入口直接跳到下一个入口。现在按「面板紧跟入口」的顺序走：Tab 从入口进面板、走完面板到下一项，Shift+Tab 反过来，走出导航的那一下交给浏览器。
