---
'@xihan-ui/styles': patch
---

**调整** 几处动效按角色取时长与曲线：Avatar 的回退内容、Image 的占位层与回退内容在图片载好时以 `exit` 时长与曲线淡出（占位层退场，与 Skeleton 同一做法，原先取的是 `enter`）；Citation 行内预览的展开与收起两支都走 `disclosure` 曲线（原先展开 `enter-strong`、收起 `exit`）；CodeView 折叠箭头的转向随当场落定的行取 `nudge` 时长、`disclosure` 曲线，两个方向同一档（原先展开 `expand`、收起 `collapse`，曲线 `enter-strong`）。
