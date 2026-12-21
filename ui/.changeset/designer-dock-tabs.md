---
'@xihan-ui/designer-shell': minor
---

**调整** 设计器外框的左、右、下三栏各只有一个面板，停在一栏里的区改成它的选项卡，同时翻开一页：

- 拖选项卡可以并进别的栏、调先后或浮出；「更多」菜单与焦点在选项卡上按 Delete 可以隐藏。左右两栏不再有收成标题条，下栏收起时整栏只剩选项卡一行。
- 布局 `DesignerLayout` 多了 `active`（每一栏翻开的那一页），`layout-change` 的 `reason` 多了 `activate`；外框多了 `activatePanel(name)`，另导出 `designerDockPage` 与 `withDesignerPanelActive`。`sizes.panels` 只记几个中间区的份额，以前存下的同栏份额不再起作用。
- 尺寸槽多了 `--xh-designer-frame-dock-gap`、`--xh-designer-frame-tabs-px`、`--xh-designer-frame-tabs-py`，`--xh-designer-frame-panel-py` 不再使用。
