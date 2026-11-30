---
'@xihan-ui/styles': patch
---

**修复** 实心按钮悬停时落下一道 `--xh-elevation-raised` 的影：raised 自阴影收成三档起缺省取 sm，实心钮悬停也跟着抬了起来，与「实心钮是平面、层级只靠面色」不符，raised 也只给带描边的可抬起部件。现在各形态的按钮悬停都只换底色、不落影；要影的仍可写 `--xh-button-shadow` / `--xh-button-shadow-hover`。ButtonGroup 里那支关影的私有槽随之撤掉。
