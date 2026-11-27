---
'@xihan-ui/styles': patch
---

**调整** 两处展开箭头随内容取时长与曲线：Table 的展开箭头与详情行的高度补间同时长（展开 `expand`、收起 `collapse`）、同一条 `disclosure` 曲线（原先 `nudge` 时长、`enter-strong` 曲线）；NavigationMenu 面板里的分支箭头随当场落定的子级取 `nudge` 时长、`disclosure` 曲线（原先曲线 `enter-strong`）。Select、Combobox、Cascader、TreeSelect 的下拉箭头、NavigationMenu 入口的面板标记与 FloatButton 的「+」随浮层转向，仍按原地形变取 `nudge` / `enter-strong`。
