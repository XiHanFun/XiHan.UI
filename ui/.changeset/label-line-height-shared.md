---
'@xihan-ui/styles': patch
---

**调整** 字段标签的行距统一由公共层 `label.css` 给：Select、Combobox、Cascader、TreeSelect、Mention、DatePicker、DateRangePicker、TimePicker、TimeRangePicker、Clipboard 进了公共层的名单，皮肤不再各写一条；CheckboxGroup 与 RadioGroup 去掉与公共层重复的那一条。公共层的禁用字色只留给没有覆盖槽的 ColorPicker，Rating、SignaturePad、Slider 各自皮肤里的那一条本就压过它。计算样式不变。
