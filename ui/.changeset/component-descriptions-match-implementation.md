---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修正** 几处与实现不符的说明文字：Rating 的键盘说明写明开着 `clearable`（缺省开）时在最小档再按减键会清零；Combobox 的键盘说明补上给了 `filter` 时由组件按输入串筛选；Tabs 形态的取值写成 `segmented`；FieldArray 的 `layout` 写明各列下限之和超过容器时表格区自己横向滚动；TimeRangePicker 的 `lazyMount` 不再提并不存在的底栏；GraphChart 的 `view` 写明关掉 `zoom` 时视图回到原样；Field、Fieldset 的 `parts` 不再引用内部函数名。BackTop、FloatButton、Carousel、ColorSwatch、ButtonGroup 的说明去掉内部代号，Carousel 在 React 与 Web Components 里的尺寸说明与 headless 一致。
