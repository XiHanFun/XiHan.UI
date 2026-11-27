---
'@xihan-ui/headless': patch
'@xihan-ui/styles': patch
---

**调整** 视觉隐藏的部件由连接层投影库内标记 `data-xh-visually-hidden`：Approval、Log、MarkdownStream、MessageFeed、QuestionFlow、Sortable、Table、Tabs、Tree 的 `live-region`，Clipboard、JsonViewer 的 `status`，DiffView 的 `change-label`，ColorPicker、DateField、FileUpload、PinInput、TimeField、TimePicker、TimeRangePicker、ToggleGroup 的 `hidden-input`。`visually-hidden.css` 的配方同时认这个标记，上面 20 份皮肤改为引入它，不再各带一份拷贝；计算样式不变。
