---
'@xihan-ui/styles': minor
---

**调整** Accordion、Collapsible、Reasoning、ToolCall 标题栏里的展开箭头改取指示符档，与树、树选择的展开箭头同一把尺：sm / md / lg 三档分别取 `--xh-control-indicator-sm / md / lg`（舒适密度 12 / 16 / 20px，紧凑密度 10 / 14 / 18px）。此前 Accordion 与 Collapsible 三档都是 16px、不随密度变，Reasoning 与 ToolCall 取图标档、md 档是 18px。

**新增** 四个组件各一支覆盖槽 `--xh-<组件>-indicator-size`，单独调箭头用它。`--xh-<组件>-icon-size` 从此只管作者放进来的图标，改它不再带动箭头；原先用它调箭头的改写成新槽。
