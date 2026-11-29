---
'@xihan-ui/headless': patch
---

**调整** Table 行与 Tree 节点的拖动守卫改用与 GridList、TagGroup 同一份「行内控件」判定：按在行里不带 `href` 的 `<a>` 上照常起拖，按在 `role="link"` 的元素上不再起拖。Carousel 的可编辑控件判定改用共享实现，行为不变。
