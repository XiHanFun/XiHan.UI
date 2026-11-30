---
'@xihan-ui/headless': major
'@xihan-ui/vue': minor
'@xihan-ui/react': minor
'@xihan-ui/web-components': minor
---

**ColorPicker 的清空钮接入按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 清空钮的属性表改用共享的 `clearTriggerProps`，与下拉、日期与时间选择器等内嵌清空钮同一份；按住途中值被清空、改成多选或常驻形态、`clearable` 写成 `false` 时随之松开。浮层收起只松开取色按钮，不碰字段盒里的清空钮。

**破坏性：`ColorPickerSchema` 的按压通道改为带键。** context `pressed` 由 `boolean` 改为 `ColorPickerPressedKey | null`（`'clear' | 'eye-dropper'`）；事件 `PRESS.START` / `PRESS.END` 必须带 `key`，`PRESS.START` 可带 `disabled`；新增守卫 `canPress`，新增导出类型 `ColorPickerPressedKey`。直接向机器派发按压事件或读 `pressed` 的使用者需按新形状改写。三端公开 props、事件与部件不变。
