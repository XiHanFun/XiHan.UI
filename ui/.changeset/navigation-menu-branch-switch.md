---
'@xihan-ui/headless': patch
'@xihan-ui/styles': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** NavigationMenu 侧向弹出的子级换枝慢：指针从弹出着的一行停到同层另一行、或回到面板里别的行，此前都要等满 300ms 的收起延时才换过去。现在只等 100ms 的悬停意图；指针正斜着赶往刚离开的那块子级（落点在离开点与子级围出的安全三角里）时才改等停滞上限，途中每动一下都续上，出了三角即回到悬停意图，与菜单的子菜单同一套判据。Headless 机器多了 `BRANCH.EXIT` 事件，`BRANCH.HOVER` 带上指针落点。

**修复** NavigationMenu 侧向弹出时开关的箭头不随开合转向：弹出着的那一行箭头现在掉头朝行首，与原地展开时转向下方同一个意思。
