# 文本字段

单行或多行的自由文本输入。

## 何时使用

- 姓名、标题、描述、搜索词等没有固定候选的文本。

## 何时不用

- 值来自已知清单时，使用[选择器](./select)或[组合框](./combobox)。
- 输入数字并需要加减时，使用[数字字段](./number-field)。
- 输入日期或时间时，使用[日期字段](./date-field)、[时间字段](./time-field)。
- 收集验证码这类定长分段的值时，使用[分格输入](./pin-input)。

## 相近组件

- [密码输入](./password-input)：在密码框外加显隐切换钮、大写锁定提示与强度条；登录、注册的密码框选它。
- [数字字段](./number-field)：`role="spinbutton"`，方向键与加减钮按 `step` 增减，按 `min` / `max` 与 `precision` 收值；要参与计算的数量、金额选它。
- [分格输入](./pin-input)：按 `length` 铺出几格、每格一个字符，粘贴整串时按格拆开；本组件的 `mask` 也能排出固定格式，但始终是一个输入框。验证码、一次性密码选它。
- [就地编辑](./editable)：平时显示为文字，点击、双击或聚焦才换成输入框，提交或取消后回到文字；在标题、表格里改一个短值时选它。
- [表达式输入框](./expression-input)：边输入边检查，并补全可引用的名字与函数，值是一段表达式；要写公式时选它。
- [输入组](./input-group)：把静态的前后缀段、一个控件与组尾按钮并成同一块输入面；本组件的 `prefix` / `suffix` 部件只是框内的装饰位。要把单位做成独立的一段、或紧挨一颗按钮时选它。

## 标准结构

次序是标题、盒、字数：给了 `label` 才铺标题；盒里先是输入框（开了 `multiline` 铺 textarea，否则是单行 input），其后开了 `loading` 铺在途指示、开了 `clearable` 铺清空按钮；开了 `showCount` 才铺字数。Web Components 里标题可以写在宿主的直接子节点上接管：`slot="label"`。

## 特性

- `type` 覆盖 `text` / `password` / `email` / `tel` / `url` / `search`。
- 搜索框用 `onValueCommit` 在回车时发起查询，写了 `mask` 时另带 `unmaskedValue`。
- `loading` 在盒里露出的加载环与加载指示器同一副画法，直径取控件内图标档，缺省品牌色。
- 手写结构时，输入部件用 `as="textarea"` 切换到多行。`autoSize` 的对象形态 `{ minRows, maxRows }` 限定行数：两个边界必须是大于等于 1 的有限整数，且 `minRows` 不得大于 `maxRows`；无效配置会明确失败，不夹取也不沿用旧配置。
- 自动高度只有一层滚动：顶到上限后由 textarea 自己滚，控件外壳只包住它，不设上限也不滚。给了 `maxRows` 时上限就是 `maxRows`；没给时上限取 textarea 的 `max-block-size` 计算值，默认皮肤为 `--xh-text-field-input-max-h`（缺省退到 `--xh-viewport-h-sm`）。两种情况都不低于 `minRows`。没给 `maxRows` 时 `max-block-size` 的计算值只接受 `none` 或 px，百分比等要等布局才知道多高的取值会明确失败。
- 自动高度跟随输入、程序化写值与运行期配置变化重新测量。量高结果写进 `block-size`，`max-block-size` 由自动高度接管为 `none`，`overflow-y` 按是否顶到上限切换。关闭 `autoSize`、换回单行、替换输入节点或卸载组件时，归还启用前的这三项内联声明及其 priority；只移除作者原本没有写的声明。
- 自动高度按真实排版量高：`line-height: normal` 不按字号推测，`content-box` 与 `border-box` 分别按自己的声明盒计算内距和边框。测量要求 textarea 已连接到带 Window 的 Document，且当前只接受 `writing-mode: horizontal-tb`，其他书写模式会明确失败。没有排版的环境（jsdom 一类单测环境）里取不到写入方向、盒模型或行高，或量出的高度为 0，这时安静跳过，不抛错也不改高度；行数配置非法照旧明确失败。
- `prefix` / `suffix` 在框内放置货币符、单位或图标。
- 自定义皮肤可以读字段共用的角色属性：真实视觉盒、输入、装饰段分别带 `data-xh-field-chrome`、`data-xh-field-input`、`data-xh-field-affix`，单行与 textarea 由 `data-xh-field-layout` 区分。
- 多行且不自动高度时，纵向拖拽由视觉盒承担，拖拽角落在外框的角上，textarea 撑满盒高、自己不出拖拽角；盒内的行内衬与盒尾的清空按钮、后缀不再把拖拽角挤进框里。自动高度时不出拖拽角。
- `outline` 是 `--xh-bg-field` 底、`--xh-border-control` 描边、control 圆角、无阴影，不写 `variant` 时 root 与 control 也落 `data-variant="outline"`；`subtle` 为中性填充、`ghost` 为透明底，两者在悬停与聚焦时浮出描边，聚焦描边一律 `--xh-border-control-focus`。
- 开启 `clearable` 后，清空按钮在空值时收起；有值且可编辑时，指针落在字段盒上或焦点在盒内才显出（触屏上常显），圆形钮、静息字形半透明，粗指针命中区、按压、聚焦与强制色外观与其他字段的框内按钮一致；字段聚焦边界平滑过渡。
- 字数达到 `maxLength` 时换色。一次编辑超出上限时，光标落在保留下来的文本之后。
- `mask` 排值时，`onValueChange` 另带去掉分隔符的 `unmaskedValue`，`maskComplete` 说明是否填满。光标落在排好之后的位置；删掉一个分隔符时光标退到它前面，再删一次才删到字符。只收数字的掩码让移动端弹出数字键盘。
- 放在 FormFieldGroup 内时，未声明的 `disabled` / `readOnly` / `required` / `invalid` 从最近的 Field 或 Form 继承；实例显式写 `false` 时以实例为准。Field 的标签、说明和错误描述链保持挂到 input。
- 输入组由作者组合，组件不预设；固定格式的输入用 `mask`。

## 组合

- 外层放[表单字段](./field)获取标签与错误文本；与[按钮](./button)组成输入组。

## 最佳实践

- `type` 必须正确：移动端软键盘按它切换，写错会增加用户的按键次数。
- 密码框的明暗切换按钮要有可访问名称，并在切换后更新。

## 反模式

- 输入时就报格式错误。
