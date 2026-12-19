---
'@xihan-ui/headless': patch
---

**修复** 直角坐标图用列式数据时，时间轴的自变量里只要有一个缺失值（`NaN`），整张图就抛 `RangeError: Invalid time value`。现在折线、柱与 K 线按 `chart.columns-unsorted` 报出来并进错误态；散点跳过那一行照常画，摘要与键盘导航也不算它，数据表里写 `translations.missingValue`。
