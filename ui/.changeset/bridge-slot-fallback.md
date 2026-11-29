---
'@xihan-ui/styles': patch
---

**调整** Action Control 与 Collection Item 两份家族配方的状态桥接槽加了回落链：皮肤没给某一态时先读链上的上游态，链上都没写才落这一态自己的缺省，皮肤只在确有差异的状态赋值。链只登记逐支核过的通道（Action Control 的高光与光标；Collection Item 选中 / 当前叠加态的对号色、字重、高亮面、字色，以及高亮与按下的光标），回落链写在配方 JSON 的 `fallbacks` 里。32 份皮肤与选择卡片配方里与上游态同值的 190 行状态赋值随之删去，各组件各状态的取值不变。
