---
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
---

**内部整理** Dialog、Command、Popover、Popconfirm、Progress、Skeleton、Separator 在 Vue（Skeleton 与 Separator 另有 React）里写死的行为默认值与 headless 的缺省重复，改为不给、交给 headless 决定，默认值只剩一处真源。现在的取值两边一致，行为不变。ScrollArea 滚动条部件的轴向与分页省略位的一侧是部件级参数，两端一致，照旧。
