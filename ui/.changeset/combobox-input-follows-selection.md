---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `Combobox` 单选时，输入框只在挂载那一刻填一次选中项的文字：候选比选中值晚到就一直空着，候选改名、宿主换掉或清空选中值、重置表单后也还是旧文字。现在用户没在改字时输入框始终显示选中项的文字，用户改过字就不动、失焦再对齐；受控的 `inputValue` 与 `defaultInputValue` 照旧归调用方。

**修复** `Combobox` 开了 `allowCustomValue`、候选还没到时，焦点进出一次就把选中值清掉。现在没改过字就不收值；选中值不在候选里时，输入框显示这个值本身。
