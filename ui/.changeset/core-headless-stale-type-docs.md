---
'@xihan-ui/core': patch
'@xihan-ui/headless': patch
---

**修复** 两处类型说明与实现不符：`Diagnostics.setDedupe` 的去重键还含 `message`，同一 code 下文案不同的两条都会报；日历族的 `timeZone` 只用来判定「今天」（今天的标记、没有值时首屏落在哪个月），日期文案本身不带时区、不受它影响。行为未变。
