---
'@xihan-ui/styles': patch
---

**修正** DatePicker、DateRangePicker 与 TimePicker 的浮层底栏只放了确认钮（或「添加」）、而它按状态收起时，底栏又会留一条空栏了（没开 `showTime` 的日期选择、单选的时间选择）。这是统一收起态公共层那一版带出来的回退：底栏「随唯一的子项一并让位」那条规则写的是 `:has(> …[hidden]:only-child)`，被误当成收起态的兜底删掉了。现在恢复这三条；`check-hidden-override` 只认 `[hidden]` 写在部件自己身上的规则，不再把 `:has()` 里的子节点状态算进去。
