---
'@xihan-ui/headless': minor
'@xihan-ui/web-components': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
---

**修复** `<xh-color-picker>` 挂载时就展开（`default-open` / 受控 `open`）时，焦点落到了浮层里第一个原生可聚焦的数值框或取色按钮上，而不是取色区拇指；Vue / React 本来就落在拇指上。元素先建机器、后写属性，建焦点域那一刻拇指还没有 `tabindex`，按「第一个可聚焦的控件」现找就先落到了原生控件上。现在机器把落点显式交给取色区拇指，没接住就等宿主提交后再试，三端落点一致。

**新增** `ColorPickerRefs.getAreaThumbEl`：取色区拇指节点，三端适配器各自接上；没有取色区的结构给 `null`，焦点照旧落到浮层里第一个可聚焦的控件。
