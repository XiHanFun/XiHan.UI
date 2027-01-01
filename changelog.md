来源：https://ui.docs.xihanfun.com/changelog

# 更新日志 · XiHan.UI

只记录使用者能感知的变更，按 **新增 / 调整 / 优化 / 修复 / 移除** 排列。需要改代码的写在各版的「升级须知」里；逐条细节见各包随 npm 发布的 `CHANGELOG.md`。

## v6.4.0 (2027-01-02)

Dialog、EmptyState、Steps 里的图标不再垫圆底，只显示图标本身，颜色仍随语气。

::: warning 升级须知
含一处破坏性变更，按次版本发布：

- **Icon**：底框属性 `frame`、状态属性 `data-frame` 与 `--xh-icon-frame-*` 六个覆盖槽已移除，删掉这些写法即可；需要底座时，在图标外面自己包一层带底色的元素
:::

- **调整** Dialog 的标题徽记与四种提示框直接显示图标，由 10px 放大到 18px；要保留圆底，给 `--xh-dialog-indicator-bg`、`--xh-dialog-indicator-size` 与 `--xh-dialog-indicator-mark-size`。见[对话框](./components/dialog)
- **调整** 写了 `tone` 的 EmptyState 图标随 `size` 为 32 / 40 / 56px，原先固定 18px；要保留圆底，给 `--xh-empty-state-indicator-bg` 与 `--xh-empty-state-indicator-box`。见[空状态](./components/empty-state)
- **调整** Steps 走过的步直接显示对号，放了图标的步直接显示图标；要保留圆底，在根上给 `--xh-steps-indicator-bg` 及其 `-completed`、`-current` 两支。见[步骤条](./components/steps)
- **修复** 系统开了「减少动态效果」、`<html>` 又写了 `data-density="comfortable"` 时，对话框、抽屉等浮层仍播完整动画

## v6.3.5 (2026-12-30)

- **新增** Timeline 的 `--xh-timeline-icon-size`，单独改圆点里图标的大小
- **调整** Timeline 的圆点里放图标或加载环时直接显示它本身，不垫圆底，大小随 `size`；要保留圆底，在根上给 `--xh-timeline-indicator-bg`、`--xh-timeline-indicator-fg` 与 `--xh-timeline-indicator-size`。见[时间线](./components/timeline)
- **修复** Web Components 更新后紧接着追加的部件节点偶尔不接线，点了没反应，读屏也念不出角色

## v6.3.4 (2026-12-28)

- **修复** Select、Combobox、Menu、Command 等浮层里条目多到要滚动时，带说明的两行条目被压到单行高，名称与说明叠在一起
- **修复** Select、Combobox、Listbox 等的条目说明比列表宽时，列表被撑出横向滚动；现在说明占一行，放不下显示省略号

## v6.3.3 (2026-12-27)

- **修复** Combobox 单选时，候选晚到、改名，或从外部换掉选中值、重置表单后，输入框空着或留着旧文字
- **修复** Combobox 开了 `allowCustomValue`、候选还没到时，焦点进出一次就清掉选中值

## v6.3.2 (2026-12-24)

::: warning 升级须知
只影响不用三端组件、直接用 `@xihan-ui/headless` 自己渲染的项目：

- **Drawer**：没放正文段或关闭钮时，在 `parts` 里给出 `body: false`、`closeTrigger: false`；省略按都放了处理
- **Tabs**：把「更多」钮或新增钮直接放在 root 里时给 `trailing: true`；省略时按此刻有没有钮要露面推断
:::

- **优化** Transfer、Table、Tree 等列表条目多时，增删、搬运不再卡顿；滚在可视范围之外的条目直接落到新位置，不播动效
- **优化** Drawer、Tabs 的内容多时，在里面增删节点不再卡顿
- **修复** 套着 Tooltip 的禁用按钮不变灰；禁用的按钮当 Popover、Popconfirm、Menu 的触发器时点得开浮层
- **修复** Tooltip、HoverCard、ContextMenu 设了 `disabled` 后，用 `asChild` 借来当触发器的按钮跟着变灰

## v6.3.1 (2026-12-21)

::: warning 升级须知
只影响用 `@xihan-ui/designer-shell` 的项目：命令工具栏上不可用的按钮改写 `aria-disabled="true"`，不再写原生 `disabled`；样式或测试里按 `disabled`、`:disabled` 查这些按钮的，改查 `aria-disabled`
:::

- **修复** 设计器命令工具栏上的按钮执行后自己变得不可用时（如把撤销撤到底、清空历史），焦点丢到页面上，方向键与快捷键都不起作用。见[命令工具栏](./runtime/designer-shell#命令工具栏)

## v6.3.0 (2026-12-21)

设计器外框的左、右、下三栏改成一栏一个面板、用选项卡翻页，属性面板排得更紧凑；另修复对话框的退场事件。

::: warning 升级须知
只影响用 `@xihan-ui/designer-shell` 的项目：

- **外框**：停在同一栏里的几个区不再上下叠放，改成同一个面板的选项卡，不用改代码；左右两栏不再能收成标题条，以前存下的同栏高度份额不再起作用
- **样式**：`--xh-designer-frame-panel-py` 已移除，选项卡行的间距改用 `--xh-designer-frame-tabs-px`、`--xh-designer-frame-tabs-py`
:::

- **新增** 变换覆盖层的 `edgeLines`：沿选中框四边画贯穿画布的虚线，左、上两条带坐标。见[贯穿画布的虚线](./runtime/designer-shell#贯穿画布的虚线)
- **新增** 物料面板的分组可以写 `layout: 'list'` 逐行排列、`labelHidden` 藏起组名。见[物料面板](./runtime/designer-shell#物料面板)
- **新增** 属性描述的 `span` 指定占半行还是整行，`createPropertyFieldGrid` 给复合编辑器排同样的字段区。见[属性面板](./runtime/designer-shell#一行放几条)
- **调整** 设计器外框三栏各一个面板：选项卡可以拖到别的栏、调先后或浮出，`activatePanel(name)` 翻到指定的一页。见[面板与选项卡](./runtime/designer-shell#面板与选项卡)
- **调整** 属性面板的标题排在控件左边，数字、开关与颜色两条并排
- **修复** 对话框、弹出卡片一打开就关掉时不派发 `exit-complete`，命令式对话框排在后面的那一个跟着弹不出来

## v6.2.1 (2026-12-20)

修复引导与浮层在进场动画途中打开时的位置。没有破坏性变更。

- **修复** Tour 在还播着进场动画的对话框、抽屉里打开时，遮罩、高亮框与气泡停在动画途中的位置，遮罩盖不满。见[引导](./components/tour)
- **修复** 在还播着进场动画的对话框、抽屉里打开气泡、菜单、下拉等浮层时，浮层停在动画途中的位置，离触发器有一段距离。见[浮层定位](./guide/position#跟随)

## v6.2.0 (2026-12-19)

集中修复弹出列表、菜单与虚拟滚动的键盘操作和滚动位置，另修图表触屏点按与补丁解析。没有破坏性变更。

- **新增** `trackHoverIntent` 的 `isAtRest` 选项，以及停止函数上的 `cancelOpen()`，供自写的悬停浮层使用。见[悬停意图](./guide/behavior#悬停意图)
- **优化** `xh-tree` 与 `xh-tree-select` 更新时，叶子行的属性由铺三遍减为一遍
- **修复** Select、Combobox、TreeSelect、Cascader 打开时看不见已选的那一项，Menu、Menubar 用上方向键打开时看不见落焦的末条
- **修复** Combobox、Command、Mention、ExpressionInput、Cascader、TreeSelect、Transfer 滚下去后再搜索，列表不回到第一条
- **修复** 鼠标停在列表上时，方向键移动的高亮被鼠标下面那一条抢回去，带子菜单的条目还会自己弹开
- **修复** Menu、ContextMenu、Menubar、Cascader 展开期间焦点所在的条目被移走后，方向键与 Escape 失灵
- **修复** 悬停展开的 Menu 点开又收起后自己再打开
- **修复** Select、TreeSelect 虚拟滚动时把焦点行滚出窗口后键盘失灵；Tree、Listbox、Transfer 同样操作后 Tab 进不去
- **修复** Transfer 接了虚拟滚动后，搜索或搬运会报错，React 下整个组件消失
- **修复** Virtualizer 条目变少时 React 会拿到越界的条目；用户刚滚走时调用 `scrollToIndex` 不生效
- **修复** ExpressionInput 绑定值后打字不弹出补全
- **修复** 图表在触屏上点按不触发 `datum-press`；CartesianChart 拖动平移后误报按下；GraphChart 点一下节点就重新排布
- **修复** CartesianChart 用列式数据时，时间轴有一个缺失值整张图就报错
- **修复** `parseUnifiedPatch` 把 `--`、`++` 开头的增删行当成文件路径、把没有 `diff --git` 头的多个文件并成一个、路径里带上修改时间
- **修复** 富文本解析把 `<constructor>`、`&constructor;` 这类与对象内置成员同名的内容当成合法标签或字符
- **修复** `dataFieldsFromJsonSchema` 把 `oneOf` / `anyOf` 里只在一支必填的字段也标成必填。见[设计器内核](./runtime/designer-kit)
- **修复** `<xh-designer-outline>` 搜索时换选中会整棵重画
- **修复** `<xh-color-picker>` 展开着被搬到别处时，浮层内容短暂消失

## v6.1.1 (2026-12-14)

- **修复** DateRangePicker 选不出起止同一天的区间：同一格点两次、点「今天」这类快捷选项、`setValue` 传相同的两端，现在都能落定。见[日期范围选择器](./components/date-range-picker)

## v6.1.0 (2026-12-04)

::: warning 升级须知
- **NavigationMenu**：指针离开后改为延时 300ms 收起，要立即收起写 `closeDelay={0}`；直接用 Headless 状态机的要处理新状态 `closing`
- **富文本**：字体名含括号、撇号等白名单外字符时不再写出这项样式，已存文档可用 `checkRichTextDocument` 检查
:::

- **新增** NavigationMenu 子级可多层嵌套，`branchPopout` 让子级向侧边弹出。见[导航菜单](./components/navigation-menu)
- **新增** Transfer 分组全选：条目写 `group`，组标题里放 `group-select-all-trigger`，键盘用 `Ctrl / Cmd + Shift + A`。见[穿梭框](./components/transfer)
- **新增** CLI 的 `info` 与 MCP 的 `xihan_ui_info` 列出相近组件及区别。见[CLI](./ai/cli)
- **修复** NavigationMenu 从入口划向面板时容易收起、面板放进 `viewport` 后 Tab 进不去、侧向弹出的子级切换慢
- **修复** `serializeRichTextHtml` 会把非法取值拼进 HTML，现在按白名单过滤。见[富文本](./runtime/rich-text)
- **修复** Vue 服务端渲染的页面里，对话框、抽屉、折叠侧栏等浮层水合时报 `replaceChild` 错误并卡死
- **修复** `useHoverIntent` 的 `getHoverBranches` 不生效
- **修复** `createThreadStore` 收到重复的 `messageId` 后停在 `submitted`，现在按失败结束、可以重试
- **修复** `withDialogSound` 包装后的服务读不到 `actionError`
- **修复** `<xh-dialog>`、`<xh-drawer>` 的缺省按钮文字不随语言包切换
- **修复** TimePicker 多选时用键盘按「添加」后，按钮停在按下的样子
- **修复** Vue 的 Accordion、Breadcrumb、NavigationMenu、RadioGroup、Tabs、ToggleGroup 根组件补上插槽类型
- **修复** 代码高亮的 SQL 关键字不分大小写；自定义语言可写 `caseInsensitive`
- **修复** `xihan-icons --dts` 生成的声明引用了不存在的文件
- **修复** 设计器外壳：窄屏抽屉的无障碍名、字段来源图标，以及不合法的 `rotateStep` 赋值即报错

## v6.0.1 (2026-12-01)

- **新增** `xihan-ui migrate` 支持 5.x → 6.0：`npx -y @xihan-ui/cli migrate 5 6` 自动改写大部分改名，改不了的报出文件与行号。见[CLI](./ai/cli)
- **调整** `--xh-button-group-separator-color-disabled`、`--xh-toggle-group-separator-color-disabled` 改名为 `-separator-bg-disabled`，旧名下个大版本删除
- **修复** `xihan-ui migrate` 误报 `aria-label`、漏改 `.xh-scope-<组件>` 开头的选择器

## v6.0.0 (2026-12-01)

代号「归一」：统一全库的属性、事件、部件、覆盖槽与导出命名，新增五个组件，补齐浮层、表格与树的常用能力。旧名直接删除，不留兼容。

::: warning 升级须知
- **改名**：先运行 `npx -y @xihan-ui/cli migrate 5 6` 自动改写，剩下的见下方四份「改名对照」
- **样式入口**：`@xihan-ui/styles/undefined.css` 改为 `not-defined.css`；逐份引入皮肤的要加上 `hidden.css`（否则收起的部件不会隐藏）与 `overlay-origin.css`（弹层从锚点一侧放大）
- **上下文**：Vue 不再导出 `provide*`（`provideXhConfig` 除外），React 不再导出 `FieldProvider`、`NotificationProvider`、`NotificationItemProvider`；自写部件用读钩子取上下文，隔断外层字段用 `XhFieldBoundary`（Vue 另有 `clearFieldContext()`）
- **`title`**：Vue 与 React 的 Alert、EmptyState、Popconfirm 根上的 `title` 改作标题内容，不再是原生提示；Web Components 写 `title-text`
- **缺省结构**：Alert、EmptyState、Statistic、Tooltip、Popconfirm 不写内容时，由空的根改为铺出整套部件
- **多选标记**：Tree、TreeSelect、Listbox、Cascader 的多选由行尾对号改为行首勾选框，改过对号样式的换成 `--xh-<组件>-item-checkbox-*`
- **禁用**：原生 `<fieldset disabled>` 里的库内控件现在整套禁用
- **GridList（React）**：Enter 恒为行主操作，选择改用 Space
- **Web Components**：数字 attribute 写空串按没写处理（原先得 0）；`recent-colors=""` 表示受控的空列表
- **Vue 类型**：28 个部件开始检查 props，Menu、ContextMenu、Menubar 的三种条目必须写字符串 `value`；运行时不变
- **快照**：外观缺省有调整（见下方「外观缺省」），部件新增若干 `data-xh-*` 标记，三端报错统一以 `[xh]` 开头
:::

::: details 改名对照：属性、事件与部件
Vue 模板与 Web Components 用对应的短横线写法，如 `maxVisible` 写 `max-visible`。

| 组件 | 5.x | 6.0 |
| --- | --- | --- |
| Approval | `timeoutMs` | `timeout` |
| AvatarGroup、Notification | `max` | `maxVisible`（含 `createNotificationService` 与 `NOTIFICATION_PRESETS`） |
| CheckboxGroup | `min` / `max` | `minSelected` / `maxSelected` |
| FieldArray | `min` / `max`、`movable` | `minItems` / `maxItems`、`reorderable` |
| TagsInput | `max` | `maxTags` |
| QuestionFlow（题目） | `type`、`minSelections` / `maxSelections` | `selectMode`、`minSelected` / `maxSelected` |
| CalendarRangePicker、DateRangePicker | `allowsNonContiguousRanges` | `allowNonContiguousRanges` |
| 各图表、Heatmap | `pending` | `loading` |
| CodeView | `filename` | `fileName` |
| Drawer | `side` | `placement` |
| Editable | `autoResize` | `autoSize` |
| FileUpload | `allowDrop` | `droppable` |
| Grid | `cols` | `columns` |
| Grid、Table | `ruled` | `split` |
| ButtonGroup、ToggleGroup | `separators` | `split` |
| Menu | `hoverOpenDelay` / `hoverCloseDelay` | `openDelay` / `closeDelay` |
| NavigationMenu | `delayDuration` | `openDelay` |
| Tooltip、TooltipProvider、Citation、NavigationMenu | `skipDelayDuration` | `skipDelay` |
| LoadingBar | `minimum` | `startValue`（含 `createLoadingBarService`） |
| RadioGroup | `block` | `fullWidth` |
| Rating | `allowClear` | `clearable` |
| Scrollbar、ScrollArea | `type` | `revealMode` |
| Timer | `startMs` / `targetMs` | `startValue` / `targetValue` |
| Timestamp | `type` | `display` |
| Tree | `nodeDraggable`、`allowDrop` | `nodeReorderable`、`allowNodeDrop` |

取值形状也变了的属性：

| 组件 | 5.x | 6.0 |
| --- | --- | --- |
| DatePicker、TimePicker、ColorPicker、CalendarPicker | `selectionMode="multiple"` | `multiple` |
| Cascader、FloatButton | `expandTrigger="hover"` | `expandOnHover` |
| Kbd | `enabled={false}` | `disabled` |
| ToggleGroup | `disallowEmpty` | `allowEmpty={false}`（Web Components 写 `allow-empty="false"`） |
| Virtualizer | `horizontal` | `orientation="horizontal"` |
| Tabs | `variant="segment"` | `variant="segmented"` |
| Anchor | `collection` 写 `['intro']` | 写 `[{ value: 'intro' }]` |

事件与部件：

| 组件 | 5.x | 6.0 |
| --- | --- | --- |
| CodeView | `onClampToggle`（`clamp-toggle`） | `onClampedChange`（`clamped-change`） |
| InfiniteScroll | `onLoad`（`load`） | `onLoadMore`（`load-more`） |
| Kbd | `onHotKey`（`hot-key`） | `onHotkey`（`hotkey`） |
| Layout | `onSiderBreakpoint`（`sider-breakpoint`） | `onSiderBreakpointChange`（`sider-breakpoint-change`） |
| Citation | 部件 `dismiss-trigger` | `close-trigger` |
| CodeView | 部件 `filename`、`XhCodeViewFilename` | `file-name`、`XhCodeViewFileName` |

`api` 上的同名成员、getter 与详情类型随之改名，如 `api.getFilenameProps()` 改 `api.getFileNameProps()`。
:::

::: details 改名对照：状态属性
| 组件 | 5.x | 6.0 |
| --- | --- | --- |
| CartesianChart、FunnelChart、HierarchyChart | `data-seg` | `data-stop` |
| Drawer | `data-side` | `data-placement` |
| Editable | `data-auto-resize` | `data-auto-size` |
| FieldArray | `data-movable` | `data-reorderable` |
| Grid | `data-cols`、`data-cols-<断点>` | `data-columns`、`data-columns-<断点>` |
| GridList（行） | `data-state="checked"` / `"unchecked"` | `data-selected` |
| Log | `data-dim`、`data-virtualized` | `data-faint`、`data-xh-virtualized` |
| RadioGroup | `data-block` | `data-full-width` |
| Statistic | `data-direction` | `data-trend` |
| FilterBuilder | `data-shape` | `data-operand` |
| Tabs | `data-variant="segment"` | `data-variant="segmented"` |
| Timestamp | `data-format` | `data-display` |
| ToolCall | `data-errored` | `data-error` |
:::

::: details 改名对照：令牌与覆盖槽
令牌：

| 5.x | 6.0 |
| --- | --- |
| `--xh-bg-muted`、`--xh-bg-muted-opaque` | `--xh-bg-subtle`、`--xh-bg-subtle-opaque` |
| `--xh-chart-pending-alpha` | `--xh-chart-loading-alpha` |
| `--xh-chart-ordinal-1` 至 `-6` | 删除，改用 `--xh-chart-sequential-start` / `-mid` / `-end` |

覆盖槽的属性后缀（第三列是槽名去掉 `--xh-` 与后缀的部分）：

| 5.x | 6.0 | 涉及的槽 |
| --- | --- | --- |
| `-padding` | `-p` | `dialog-positioner`、`tour-positioner`、`field-array-item`、`image-viewer-counter`、`image-viewer-toolbar`、`layout-content`、`layout-footer`、`layout-sider`、`question-flow`、`radio-group-track`、`typography-prose-pre`；`--xh-grid-ruled-padding` 改 `--xh-grid-split-p` |
| `-padding` | `-px` | `question-flow-step` |
| `-height` | `-h` | `cartesian-chart`、`funnel-chart`、`graph-chart`、`hierarchy-chart`、`pie-chart`、`radar-chart`、`sankey-chart`、`sparkline`、`field-array-add`、`filter-builder-add` |
| `-width`（尺寸） | `-w` | `sparkline`、`sankey-chart-node`、`table-resize`、`cartesian-chart-legend-scale`、`hierarchy-chart-legend-scale` |
| `-width`（线粗） | `-thickness` | `cartesian-chart-line`、`radar-chart-line`、`sparkline-line`、`graph-chart-link`、`reasoning-rail` |
| `-block-size` | `-h` | `marquee`、`skeleton-text` |
| `-block-size` | `-min-h` | `skeleton-rect` |
| `-min-inline-size` | `-min-w` | `steps-content`、`steps-item` |
| `-weight` | `-font-weight` | `code-view-keyword`、`diff-view-keyword`、`log-ansi-bold`、`spinner-label` |
| `-line-height` | `-leading` | `code-view`、`diff-view`、`log` |
| `-read-only` | `-readonly` | `input-group-bg` |
| `-color` | `-bg` | `separator`、`anchor-indicator`、`navigation-menu-indicator`、`tabs-indicator`、`approval-pending-indicator`、`message-feed-pending-indicator`、`menu-separator`、`context-menu-separator`、`menubar-separator`、`tabs-separator`、`toolbar-separator`、`button-group-separator`、`toggle-group-separator` |
| `-color` | `-border` | `button-group-outline`、`toggle-group-outline`、`select-group-separator`、`filter-builder-guide` |
| `-color` | `-fg` | `side-nav-indicator` |

状态后缀 `-active` 一律退役，表示按下的改 `-pressed`（如 `--xh-button-bg-active` 改 `--xh-button-bg-pressed`），其余按含义改：

| 含义 | 涉及的槽 | `-active` 改为 |
| --- | --- | --- |
| 展开路径 | `menu-item-bg`、`menu-trigger-bg`、`menubar-item-bg`、`menubar-trigger-bg`、`context-menu-item-bg`、`navigation-menu-trigger-bg`、`cascader-item-bg`；`--xh-cascader-item-active-font-weight` 改 `--xh-cascader-item-font-weight-open` | `-open` |
| 当前项 | `tabs-trigger-*`、`side-nav-row-*`、`steps-title-fg`、`carousel-indicator-bg`；`--xh-citation-index-active-bg` / `-fg` 改 `--xh-citation-index-bg-current` / `-fg-current` | `-current` |
| 拖动中 | `scrollbar-thumb-bg`、`table-drag-fg`、`table-row-drag-fg`、`tabs-drag-fg`、`tree-drag-fg` | `-dragging` |
| 调尺寸中 | `drawer-resize-trigger-bg`、`resizable-handle-bg`、`table-resize-fg` | `-resizing` |
| 刻度已过 | `slider-tick-border`（含 `-disabled`）、`slider-tick-label-fg` | `-passed` |
| 已筛选 | `table-filter-fg` | `-filtered` |
| 取色中 | `color-picker-action-border` | `-picking` |
| 聚焦层级 | `--xh-clipboard-control-active-layer` | `--xh-clipboard-control-layer-focus` |

Toolbar 要按顺序改：先把表示「开着」的 `--xh-toolbar-item-*-pressed` 改成 `-on`，再把 `--xh-toolbar-item-bg-active` 改成 `--xh-toolbar-item-bg-pressed`。

删除的覆盖槽：

| 删除 | 改用 |
| --- | --- |
| `--xh-dialog-close-bg-focus`、`--xh-drawer-close-bg-focus`、`--xh-popover-close-bg-focus` | 不再提供 |
| `--xh-dialog-close-fg-focus`、`--xh-drawer-close-fg-focus`、`--xh-popover-close-fg-focus` | 各自的 `-close-fg-hover` |
| `--xh-floating-panel-action-fg-active` | `--xh-floating-panel-action-fg-hover` |
| `--xh-listbox-item-indicator-fg`、`--xh-tree-item-indicator-fg`、`--xh-combobox-item-indicator-fg`、`--xh-tree-select-item-indicator-fg` | 各自的 `--xh-<组件>-item-check-fg` |
| `--xh-text-field-control-max-h` | `--xh-text-field-input-max-h` |
:::

::: details 改名对照：导出与类型
`@xihan-ui/headless` 的总导出另收回 290 个不带组件名的内部函数与类型（如 `buildPageItems`、`qrEncode`），名单见该包的 CHANGELOG。

| 包 | 5.x | 6.0 |
| --- | --- | --- |
| headless | `isTypingTarget` | 改从 `@xihan-ui/core/hotkey` 引入 |
| headless | `createFeedbackServiceController`、`FeedbackService*`、`resolveFeedbackServiceTitle` | `createNotificationServiceController`、`NotificationService*`、`resolveNotificationServiceTitle` |
| headless | `SelectApi.isContentMounted()` | `isContentMounted(present)` |
| headless | `ColorPickerSchema` 的 `pressed` 为布尔 | `ColorPickerPressedKey` 或 `null`，`PRESS.START` / `PRESS.END` 要带 `key` |
| headless | `ButtonSchema` 的 `ariaLabel`、`ariaLabelledby` | 删除，直接写在根节点上 |
| headless | `TreeMove`、`GridCols`、`DrawerSide`、`ScrollbarType`、`TimestampType`、`QuestionFlowType` | `TreeNodeMoveDetails`、`GridColumns`、`DrawerPlacement`、`ScrollbarRevealMode`、`TimestampDisplay`、`QuestionFlowSelectMode` |
| core | `xihanUiBanner`、`getXiHanUiBanner`、`printXiHanUiBanner` | `xihanUIBanner`、`getXiHanUIBanner`、`printXiHanUIBanner` |
| core | `VirtualizerPort`、`VirtualizerOptions`、`VirtualItem` | 删除，用 headless 的 `CollectionVirtualizer` |
| Vue | `useTimelineItem` | `useTimelineItemContext` |
| Vue、React | `useNotificationContextOptional` | `useOptionalNotificationContext` |
| Vue | `ApprovalCallbacks`、`EditableCallbacks`、`PromptInputCallbacks`、`QuestionFlowCallbacks`、`JsonViewerToolEvents` | 后缀改为 `Notifiers` |
| Vue、React | `FormCallbacks` | `FormNotifiers` |
| Vue | `SliderTickGroupTickSlotProps` | `SliderTickSlotProps` |
| React | `XhCitationSourcePartProps`、`XhGridListRowPartProps`、`XhImageViewerToolTriggerProps`、`XhTransferPanelProps` | 各部件同名的 `Xh<部件>Props` |
| Web Components | `createLitRuntime`、`LitRuntime` | `createElementRuntime`、`ElementRuntime` |
| Web Components | `<xh-accordion>`、`<xh-collapsible>` 的 property `textDir` | `direction` |
| Web Components | `createLoadingBarService` 的 `color` | 删除，用 `tone` / `errorTone` |
:::

::: details 外观缺省
| 变化 | 恢复写法 |
| --- | --- |
| Popover、Tour、FloatingPanel、Alert 关闭钮的叉 16 → 12px | `--xh-<组件>-icon-size: 16px` |
| Accordion、Collapsible、Reasoning、ToolCall 的展开箭头随尺寸档变 | `--xh-<组件>-indicator-size` |
| TreeSelect 候选行与 Select 同高（32 / 36 / 40px） | `--xh-tree-select-item-h` |
| FloatingPanel 头部横向内衬 12 → 16px | `--xh-floating-panel-header-px: 12px` |
| Command 面板圆角 8 → 10px | `--xh-command-radius: 8px` |
| 实心按钮悬停不再有投影 | `--xh-button-shadow-hover` |
| Sortable 拖动项透明度 0.9 → 0.6 | `--xh-sortable-item-opacity-dragging: 0.9` |
| Card、Alert、Fieldset 标题行高 20 → 24px，Card 头部块向内衬 8 → 6px | — |
:::

- **新增** 五个组件：[AspectRatio](./components/aspect-ratio)、[Container](./components/container)、[FocusTrap](./components/focus-trap)、[Presence](./components/presence)、[VisuallyHidden](./components/visually-hidden)
- **新增** 全局配置 `defaults`，按组件设置缺省 props。见[全局配置](./runtime/config#组件级缺省)
- **新增** 标准结构：Alert、EmptyState、Statistic、Tooltip、Popconfirm 只给属性即可使用；Steps、SideNav、Anchor、Descriptions、Timeline 只给 `collection` 即可铺出
- **新增** 浮层按需挂载：`lazyMount` 首次展开才挂载，`unmountOnExit` 收起后卸载
- **新增** 浮层的 `onOpenChange` 收起时带关闭原因 `reason`
- **新增** Popover、Popconfirm、HoverCard、Tooltip 的 `crossOffset`、`flip`、`boundary`；Popover 可锚到指针或文本选区，Popover 与 Popconfirm 可设 `initialFocus`、`restoreFocus`
- **新增** Table：服务端取数 `remote` / `recordCount`、可受控的 `pageSize`、列的 `filterMode` 与 `truncate`、`expandAll()` / `collapseAll()`。见[表格](./components/table)
- **新增** Tree：可勾选模式 `checkable`、关键词过滤 `filterText`、`defaultExpandAll`。见[树](./components/tree)
- **新增** Tabs：新增钮 `addable`、条目的 `closable` 与 `icon`、`placement`、`fullWidth`。见[标签页](./components/tabs)
- **新增** TextField：掩码 `mask`、回车提交 `onValueCommit`、`loading`。见[文本字段](./components/text-field)
- **新增** NumberField 的 `formatOptions`、`locale`、`precision`；Statistic 的 `value` 可直接传数值
- **新增** Image 的 `fit`、`lazy`、`preview`。见[图片](./components/image)
- **新增** Dialog 的 `fullscreen`；Spinner 的遮罩形态 `overlay` / `fullscreen`
- **新增** Select 与 Combobox 的触底加载 `onLoadMore`；Select、Combobox、Cascader、TreeSelect 的多选上限 `maxSelected`
- **新增** 日期时间类、ColorPicker 与 TagsInput 可用 `clearable` 关掉清空钮
- **新增** GridList 的 `actionOnClick`；CalendarPicker、CalendarRangePicker、FileUpload 的 `size`；TagGroup 的 `name`；Editable、Mention 的 `required`
- **新增** 当前断点 `useBreakpoint()` 与 `observeBreakpoint`。见[行为原语](./guide/behavior#当前断点)
- **新增** Vue 与 React 导出每个组件的 props 类型 `Xh<组件>Props`，读钩子两端同名
- **新增** Web Components 的 `sound` 子入口与命令式对话框服务的 `prompt`
- **调整** 集合类组件的分组标题、空态与加载态、选中标记统一外观；锚定弹层一律从靠近锚点的一边放大
- **优化** 图表在 Web Components 里流式追加数据时，不再整张重建无障碍数据表
- **修复** 焦点：模态层里最后一个控件带提示时 Tab 走出区域，PinInput 挂载时失焦
- **修复** 浮层：Tour 气泡落到视口外，模态 Popover 没按 `scrollRoot` 锁滚动，Vue 服务端渲染的页面水合后浮层错乱
- **修复** 表单：FormatInput 的说明与错误读屏念不到，FileUpload 的 `directory` 在 React 里不生效，搜索框与密码框露出浏览器自带按钮
- **修复** Log 的 `threshold` 不生效；Steps 只给 `collection` 时步序归零；SignaturePad 空白时清空多派一次 `onDraw`
- **修复** Web Components 误报 `wc.missing-part`；GridList、NavigationMenu、Citation 禁用再解禁后条目仍不可用
- **修复** 关系图、饼图、雷达图与桑基图在触屏上难以点中
- **修复** Nuxt 模块在新版 Nuxt 下生成类型时报错

## v5.7.1 (2026-11-22)

- **修复** Tour 高亮圆形目标时，离目标最远的视口角没有压暗
- **修复** Table 滚动到某一格时，格子被冻结列压住一半
- **修复** 多行输入框的拖拽角缩在框内，没有落在外框角上

## v5.7.0 (2026-11-20)

- **新增** Badge 换数时逐位滚动。见[徽标](./components/badge)
- **新增** 声音播放器的循环播放 `loop()`；自己实现 `SoundPlayer` 的要补上这个方法。见[声音层](./guide/sound#循环播放)
- **新增** 内置音效 `ring`（来电）与 `ringback`（回铃）
- **优化** default 与 soft 主题的 `receive` 音效更容易与 `notification` 区分
- **修复** `<xh-badge>` 改了 `count` 后数字不更新

## v5.6.0 (2026-11-15)

- **新增** 背景层的 `sand` 效果：粒子从无聚成形状，再被风吹散。见[背景层](/guide/backgrounds)
- **新增** 空点云可以作为换形态的起点或终点
- **新增** 点云粒子的路径钩子 `particles.travel` 与外观 `particles.sprite`（`soft` / `solid`）

## v5.5.2 (2026-11-12)

- **修复** 同一元素类被打包出两份时，`defineXhElement` 按需注册会栈溢出

## v5.5.1 (2026-11-10)

- **修复** 纯图标按钮只改 `--xh-button-h` 时被拉成横的

## v5.5.0 (2026-11-10)

为全库组件的展开收起、增删换序、换图换页与换色补齐过渡。

::: warning 升级须知
- **MarkdownStream**：生长中的块由 `data-caret` 改认 `data-live`；外壳在整个流式期间都带 `data-caret`，没有内容时带 `data-empty`
- **图表**：提示框收起后 `api.tooltip`（Heatmap 为 `tooltipCell`）保留上一次的内容，是否在场改看 `getTooltipProps()` 的 `data-state`
- **快照**：视觉快照与断言即时 DOM 状态的测试，需等动画结束或在减弱动效下运行
:::

- **新增** `@xihan-ui/core` 的动效原语 `trackDisclosureMotion`、`expandIn`、`tweenBlockSize`、`tweenBoxSize`、`markGhost`；`trackListMotion` 新增 `enabled`
- **新增** `@xihan-ui/headless` 的 `trackMarkdownStreamCaret`
- **优化** 树、JSON 查看器、侧边导航、表格详情行等展开收起按实测高度补间
- **优化** 列表、标签页、表格等增删与换序时，条目带进退场并滑到新位置
- **优化** 头像与图片换图、日历翻页、标签页与步骤条换面板时淡变
- **修复** MarkdownStream 写完时光标突然消失、正文上跳
- **修复** React 的 TreeSelect 首次渲染时漏算手写节点
- **修复** Alert 在 jsdom 等不支持 Web Animations 的环境里收起时崩溃
- **修复** JsonViewer 的 id 在服务端与客户端不一致

## v5.4.1 (2026-11-09)

- **调整** 组件里选中的文字恢复为系统高亮色；要统一选区颜色，自己写一条 `::selection`
- **修复** PinInput 的值被外部清空或改写后焦点停在末格，接着输入时顺序错乱

## v5.4.0 (2026-11-07)

::: warning 升级须知
- **选中面**：分段控件、切换按钮组、切换按钮与工具栏的选中态统一为实心主色、文字反白。覆盖过 `--xh-bg-segment-selected*`、`--xh-fg-segment-selected*` 的主题要重新核对；切换按钮组写 `variant="subtle"` 可回到淡底
- **快照**：这四个组件有选中态的视觉快照需要更新
:::

- **新增** 覆盖槽 `--xh-toolbar-item-bg-pressed-disabled`
- **修复** `useFieldControl()` 的接线属性绑到 Button 上时，按钮被当成字段根排版

## v5.3.0 (2026-11-07)

- **新增** `Layer` 的可选成员 `opensOnHover`，标记悬停触发的层；`LayerRegistry` 新增 `nestedAbove(layer)`，`@xihan-ui/headless` 新增 `menuOpensOnHover(props)`
- **修复** 提示、悬停卡片与悬停菜单压在下拉或弹出层上时，点空白处收不起下面的层，或要点两次
- **修复** 按下带提示的按钮后，提示收起又重新打开

## v5.2.0 (2026-11-06)

统一全库的圆角、阴影、焦点环与动效时长，更换缺省品牌色；表单、选择类组件与表格的用法更简单。

::: warning 升级须知
- **品牌色**：缺省色相由 258 换为偏紫的 277，保留原色写 `data-brand="indigo"`
- **外观**：字段静息改为白底；Card 带浅投影；浅色遮罩降到 40%；Tooltip 不再反白，停留改为 150 / 100ms；Alert 带语气淡边；手风琴缺省 `variant` 改为 `ghost`，箭头排在标题前
- **令牌**：圆角由 `--xh-radius-seed` 派生，`--xh-radius-sm / md / lg` 改为 6 / 8 / 10px，删除 `--xh-radius-xl`；`--xh-glyph-size-md / lg` 改为 18 / 20px；`--xh-duration-fast` 改为 150ms，`--xh-motion-duration-nudge` 改为 200ms
- **语气**：不再从外层容器继承，需要染色的在子组件上写 `tone`
- **关键帧**：删除 `xh-overlay-slide-in` / `xh-overlay-slide-out`，改用 `xh-overlay-pop-in` / `xh-pop-out`
- **删除**：液态粘连（`trackLiquidGoo`、`LiquidGoo`、弹簧预设 `merge`、`--xh-motion-spring-merge-*`）；Slider、ColorSlider、ColorPicker 拇指的投影与缩放槽
- **改名**：FloatButton 状态机的 `merging`、`startMerge`、`endMerge` 改为 `exiting`、`startExit`、`endExit`
- **快照**：视觉快照与按时长等待的测试需要更新
:::

- **新增** 录入控件放进字段组即按字段名读写表单值；值类型由 `defaultValues` 推断，`schema` 接收 Standard Schema
- **新增** Select、Combobox、Listbox、RadioGroup、CheckboxGroup、ToggleGroup 的值可以是任意类型，对象用 `valueKey` 指定键；Combobox 内置 `filter`
- **新增** Table 给 `columns` 与 `data` 即可排序、筛选、分页；Table 与 Select 支持 `virtual` 虚拟滚动
- **新增** Dialog、Drawer、Pagination、Tree 不写子内容即可使用，Tree 支持懒加载 `loadChildren`
- **新增** Nuxt 模块 `@xihan-ui/vue/nuxt`、按需解析器 `@xihan-ui/vue/resolver`、全量插件 `@xihan-ui/vue/plugin`、按需注入皮肤的 `@xihan-ui/styles/vite`
- **新增** React 产物带 `'use client'`；`data-theme="system"` 跟随系统明暗；可选字体入口 `@xihan-ui/styles/global.css`
- **新增** Button 的 `dashed` 与 `link` 形态；命令行 `xihan-ui migrate` 在跨大版本升级时改写源码
- **优化** 浮层机制首次打开才加载，只用 Select 时首屏由 53.5 kB 降到 33.1 kB（gzip）；`index.css` 由 2.7 MB 降到 1.6 MB
- **修复** 宿主全局设置 `[hidden]` 样式时浮层退场动画丢失、CSS `zoom` 下浮层偏离锚点、悬停浮层半路收起等十余处

## v5.1.0 (2026-10-22)

- **新增** 设计器外框 `xh-designer-frame` 的关闭钮 `closable`，按下派发 `close`
- **新增** `trackOverflowLayout` 的 `onDescribe` 回调
- **优化** 设计器拖动、缩放、点选与改属性更流畅
- **优化** Toolbar 溢出收纳与 TextField 自动增高减少重复测量，Web Components 接线更快

## v5.0.0 (2026-10-21)

多数组件不写结构就能用，表单控件统一命名与状态继承；新增三个组件，首发设计器内核、设计器界面零件、受限表达式与 xlsx 写出四个包。

::: warning 升级须知
- **改名**：先运行 `npx -y @xihan-ui/cli migrate 4 5` 自动改写，剩下的见下方两份「改名对照」
- **缺省结构**：根组件不写内容时，由空的根改为铺出整套部件
- **菜单对号**：Menu、ContextMenu、Menubar 的 `item-indicator` 只作对号、排在行尾，行首图标改用 `item-icon`；条目数据的 `indicator` 文字改写 `icon`
- **日历**：周、月、季度、年视图改为按行渲染，`cells` 改为 `rows`，格子放进 `week-row`；自备格子列表用 `calendarPeriodRows(periods, view)` 切行
- **表单校验**：只含空白的字符串与元素全空的数组算空，`required` 会拦下；`min` / `max` 对字符串改按字素计数
- **ColorPicker**：单选传空数组表示未选，不再显示为黑色
- **FileUpload**：点标题只聚焦投放区，不再直接弹出选择框；语言包的 `dropzone` 改作投放区的可见说明
- **React Card**：`title`、`content` 改为卡片的标题与正文，不再是原生属性
- **Web Components 布尔属性**：写 `="false"` 为假，不写取缺省
- **Web Components FileUpload**：用了 `remoteFiles` 的，条目改按 `allFiles` 对应
- **按钮部件**：渲染成 `<button>` 的部件清掉浏览器缺省样式，要按钮外观时放入 Button
- **HoverCard**：refs 与上下文删去标题、说明的节点引用，自写部件改为经 `parts` 报告在场
:::

::: details 改名对照：组件
| 组件 | 4.x | 5.0 |
| --- | --- | --- |
| Menu、ContextMenu、Menubar、Command、Mention | `onSelect`（`select`） | `onItemSelect`（`item-select`），详情类型同改 |
| Popconfirm | `onCancel`（`cancel`） | `onCancelPress`（`cancel-press`） |
| Heatmap | `onCellPress`、`onCellActive`（`cell-press`、`cell-active`） | `onDatumPress`、`onDatumActive`（`datum-press`、`datum-active`） |
| Heatmap | `onCellFocus`（`cell-focus`） | 删除 |
| Heatmap | `HeatmapCellDetails` | `HeatmapDatumDetails` |
| Table | `footer` | `footerRows: 1`；`getFooterRowProps({ level })` |
| Tree | `multiple` | `selectionMode="multiple"` |
| `<xh-dialog>`、`<xh-drawer>` | `role="alertdialog"` | `dialog-role="alertdialog"` |
| `<xh-notification-item>` | `title` | `title-text` |
| Citation（语言包） | `openSource`、`source` | 删除 |
| Command | `--xh-command-list-busy-opacity` | 删除 |
:::

::: details 改名对照：导出
| 4.x | 5.0 |
| --- | --- |
| `@xihan-ui/headless` 的 `colorParse`、`colorToString` 等颜色函数与 `ColorRgba`、`ColorHsva` 等类型 | 改从 `@xihan-ui/core/color` 引入 |
| `@xihan-ui/headless` 的 `formatHotkey`、`matchesHotkey`、`detectKbdPlatform`、`resolveKbdPlatform` 与相关类型 | 改从 `@xihan-ui/core/hotkey` 引入 |

`@xihan-ui/tokens` 的颜色换算同样移到 `@xihan-ui/core/color`，并改名：

| 4.x（tokens） | 5.0（core/color） |
| --- | --- |
| `srgbToLinear`、`linearToSrgb` | `colorSrgbToLinear`、`colorLinearToSrgb` |
| `linearRgbToOklch`、`oklchToLinearRgb` | `colorLinearRgbToOklch`、`colorOklchToLinearRgb` |
| `parseColorToOklch` | `colorParseOklch`（解析不了返回 `null`，不再抛错） |
| `inSrgbGamut`、`clampChroma` | `colorInSrgbGamut`、`colorClampChroma` |
| `formatOklch`、`Oklch` | `colorFormatOklch`、`ColorOklch` |

`colorParse` 改按 CSS Color 4 解析，浏览器不认的写法返回 `null`。
:::

- **新增** 三个组件：条件编辑器 [FilterBuilder](./components/filter-builder)、格式输入 [FormatInput](./components/format-input)、表达式输入 [ExpressionInput](./components/expression-input)
- **新增** 四个包：设计器内核 [`@xihan-ui/designer-kit`](./runtime/designer-kit)、设计器界面零件 [`@xihan-ui/designer-shell`](./runtime/designer-shell)、受限表达式 [`@xihan-ui/expression`](./runtime/expression)、零依赖的 [`@xihan-ui/xlsx`](./runtime/xlsx)
- **新增** 标准结构：选择、录入、菜单、导航等四十多个组件不写子内容即可使用，Web Components 用 `slot="<名>"` 把内容放进对应部件
- **新增** 表单控件统一支持 `ariaLabel`、`required`、`readOnly`、`invalid`，放进字段或表单时自动继承
- **新增** Table：单元格级导航 `navigation="cell"`、多行表尾 `footerRows` 与吸底 `stickyFooter`、行主操作 `onAction`、树表 `tree`。见[表格](./components/table)
- **新增** Tree：文件管理器式选择 `selectionMode="extended"`、分支说明 `branch-description`、单个节点禁止拖动 `draggable: false`
- **新增** FieldArray 的表格排布 `layout="table"`、`insert` / `move` 与拖动把手
- **新增** 菜单族：条目图标 `icon`、`keyshortcuts`、子菜单的勾选与单选值、`fitAvailableHeight`；Menu 与 Popover 可用外部按钮作锚点 `anchor`
- **新增** Tooltip 的委托模式 `delegate`，一个提示管整个容器
- **新增** ColorPicker 的未选状态 `placeholder` 与清空钮；Select 取数失败重试；Heatmap 的 `activeKey`、`pending`、`format`
- **新增** Splitter 双击折叠；Virtualizer 的 `estimateFromMeasured`；Tour 的 `boundary`；FloatingPanel 的拖动起止事件
- **新增** TextField 的 `multiline`，NumberField、TimePicker、TimeRangePicker 的占位文字，Grid 的 `ruled`，FileUpload 远程附件链接
- **新增** `@xihan-ui/core` 的子入口 `json`、`rich-text`、`rich-text-dom`、`url`、`template`、`hotkey`、`color`、`svg-export`、`clipboard`、`options`，以及读屏播报 `announce(message)` 与窗口叠放 `getWindowStack(doc)`
- **新增** 预设品牌 `BRAND_PRESETS`，写 `data-brand="green"` 等即可换色
- **新增** Web Components 的 `authoring` 子入口与按需注册 `defineXhElement`
- **新增** `@xihan-ui/viz` 的有向图与分层布局、`pivotWider`；`@xihan-ui/pointer` 的 `wheelPixels`；一批编辑、对齐与表格图标
- **调整** Menubar 的下拉只按可用高度封顶，限高写 `--xh-menubar-max-h`
- **调整** 菜单与候选列表里只要有一条带图标，同层条目都留出图标位，文字左对齐
- **优化** 按需注册一个元素由约 160 kB 降到约 15 kB（gzip）；`@xihan-ui/expression` 可摇树
- **修复** 无障碍：标题与说明不再指向不存在的节点，多个组件的可访问名补齐可见文字，警告色与危险色文字达到 4.5:1
- **修复** 浮层：嵌套打开时层级错乱、Tour 高亮框被外层对话框盖住、不同滚动容器同时锁滚动时里层打不开、页面上有多份 `@xihan-ui/core` 时各用各的层级栈
- **修复** 表单：Listbox、TagGroup、SignaturePad、Transfer 放进字段时接不上标题与说明；Fieldset 禁用时，React 的 Tooltip、Popover、Menu 没有随之禁用
- **修复** Table：键盘换位后焦点丢失、冻结的表尾格透底、虚拟滚动时缺行间线
- **修复** Web Components：新插入的部件闪现浏览器缺省样式，`<xh-config>` 管不到搬进 Portal 的浮层，Menubar 数据里的 `disabled` 不生效
- **修复** 菜单族：带 `children` 的条目不画图标，Vue 的子菜单改了属性不更新
- **修复** Sortable 嵌套时，拖里层条目会连外层一起拖动

## v4.2.0 (2026-10-15)

- **新增** JsonViewer 工具条 `tools`（展开收起、原文切换、换行、复制），原文按类别着色；`source` 按后端原文显示，大整数不失真
- **新增** 命令行与 MCP 服务端 `@xihan-ui/cli`：离线查询组件 API、文档、示例与令牌，`setup` 为 Claude Code、Cursor、VS Code、Codex 写入配置。见[AI 辅助开发](./ai/cli)
- **新增** 图标 `list-tree`；令牌 `--xh-table-cell-px-sm` / `-md` / `-lg`、`--xh-chart-on-sequential-low` / `-high`
- **调整** 图表缺省配色改为浅色调，色块内文字改用深色；色板校验函数新增 `tone: 'light'`
- **调整** Table 单元格行内内衬随尺寸取 8 / 12 / 16px，此前都是 16px
- **调整** `--xh-text-field-control-max-h` 改名 `--xh-text-field-input-max-h`，旧名仍生效
- **修复** Descriptions 描边档标签不对齐、有跨列时格线错位
- **修复** 树形表的父行收起后展不开
- **修复** Separator 竖线在横排里没有铺满行高
- **修复** 多行文本 `autoSize` 到达上限后出现两层滚动

## v4.1.0 (2026-10-13)

- **新增** 图标 `undo` 与令牌 `--xh-glyph-mark-undo`
- **调整** ImageViewer 的复原钮缺省画回转箭头，Vue 与 React 不再显示「1:1」文字
- **修复** Notification 里的长串文字撑出滚动条，现在就地折行

## v4.0.1 (2026-10-12)

- **调整** 菜单与候选列表的限高 `--xh-overlay-menu-max-h` 恢复为 20rem（紧凑 17rem）
- **修复** 点字段标题会打开 Select、DatePicker 等的下拉，现在只聚焦
- **修复** 字段直接放进 Form 时行距翻倍
- **修复** Web Components 字段宿主上自己写的 `display` 与 `hidden` 不生效

## v4.0.0 (2026-10-12)

全库视觉改版：控件更矮、圆角更小、字段改淡底、浮层改实体底。多数变化只影响外观。

::: warning 升级须知
- **缺省值**：Accordion 的 `variant` 改为 `outline`、Tree 的 `variant` 改为 `ghost`、Badge 的 `tone` 改为 `danger`，日历的 `weekdayFormat` 改为 `narrow`，`LOADING_BAR_HEIGHT` 改为 3px；要保持原样请显式传值
- **行为**：Fieldset 的禁用作用于整棵子树；NumberField 的增减钮悬停或聚焦才显出；Web Components 的字段宿主缺省 `display: contents`，宽度与外边距改写到 root 或用 `--xh-control-w`
- **令牌**：控件高 sm / md / lg 改为 28 / 32 / 36px，圆角 2 / 4 / 8px，浮层圆角 4px，标题 24 / 20 / 16px；`--xh-motion-scale-press` 改为 1，写回 0.97 可恢复按下回弹
- **覆盖槽**：删除或改名 60 个，集中在字段焦点环、Dialog、Slider 与日期时间面板，对照各包 CHANGELOG 迁移
- **快照**：视觉快照与按时长等待的测试需要更新
:::

- **新增** 图表配色方案：祖先上写 `data-xh-chart-palette`，取 `monochrome` / `brand` / `muted`
- **新增** DatePicker、DateRangePicker、TimePicker 的底栏部件 `footer`
- **新增** 全局配置的 `disabled`，一次禁用整棵子树
- **新增** Spinner 的 `orientation`；React `XhButton` 的 `download`；Web Components 可用 `<xh-button>` 担任外层部件
- **调整** CalendarPicker 与 CalendarRangePicker 改版：日期格为圆形，「今天」改用数字下方的圆点标记
- **优化** Notification 叠放与列表换位的动效；图表入场放慢到 960ms
- **修复** 无层样式的排版、窄屏溢出、触屏命中区与强制色显示等二十余处

## v3.2.0 (2026-10-06)

::: warning 升级须知
- **皮肤挂载类**：皮肤改用 `xh-scope-<组件名>` 类匹配。只用 `@xihan-ui/styles`、自己写标记的页面，要给带 `data-scope="x"` 的节点补上 `class="xh-scope-x"`；使用组件的项目无需改动
- **浮动圆钮**：BackTop、FloatButton 缺省由 48 改为 40px，ImageViewer 翻页钮 48 → 40px、关闭钮 40 → 32px；要保持原尺寸，`size` 调高一档
- **模态背景**：只打 `aria-hidden`、不再打 `inert`，页内查找与文本选择能落到模态下面的内容
:::

- **新增** 十种内建语言包，从 `@xihan-ui/vue/locale` 等 `locale` 子入口引入，交给全局配置即可切换。见[国际化](./guide/i18n#内建语言包)
- **新增** 原先写死的界面文字全部进入 `translations`，涉及 Dialog、Form、Kbd、Citation、Mention、Carousel、Sortable、Table
- **新增** Dialog 与 Drawer 的 `unmountOnExit`，设为 `false` 时收起后保留内容状态
- **新增** Select 的 `lazyMount`，首次展开才挂载列表
- **新增** Carousel 与 ImageViewer 的 `size`；覆盖槽 `--xh-carousel-indicator-thickness`
- **新增** `@xihan-ui/core` 的 `scopeClass()`、`stripScopeClass()`，以及跨域样式表不可读的诊断 `portal.unreadable-stylesheet`
- **调整** 没配语言包时界面文字取英文
- **优化** 大页面打开关闭模态浮层不再卡顿，浮层关着时不再占用视觉桥，滚动条与时间戳共用监听
- **优化** 大容器切换 `data-state` 时的样式计算由 150ms 降到 4ms（3500 个节点）
- **修复** 图表放进可滚动的卡片或对话框时多出一截空滚动
- **修复** 图表数据表的列名盖掉作者写的轴标题；HierarchyChart 缺读屏角色说明

## v3.1.0 (2026-10-03)

::: warning 升级须知
- **TimePicker、ColorPicker**：值改为字符串数组，单选至多一项。读值处取 `value[0]`，`setValue` 传数组；`value` / `defaultValue` 仍可写单个字符串。ColorPicker 的当前颜色改从 `api.color` 读取
:::

- **新增** DatePicker、TimePicker、ColorPicker 多选时把选中值排成标签，超过 `maxTagCount` 折叠为 +N
- **新增** TimePicker 与 ColorPicker 多选：经 `confirm-trigger` 收进值，`maxSelected` 限制个数
- **新增** FloatButton 拖动与贴边：`draggable`、`snap`、`position`
- **新增** Menu、ContextMenu、Menubar 的数据支持多级 `children`
- **新增** 带清空钮的 15 个组件统一提供 `onClear`（`clear`）事件
- **新增** 字段边界 `XhFieldBoundary`，让子树不再继承外层字段
- **新增** RadioGroup、CheckboxGroup、Slider、Rating 等组类控件放进字段时接上标题与说明
- **新增** DateField、DatePicker 可写整条占位 `placeholder`；DateRangePicker 的 `startPlaceholder` / `endPlaceholder`
- **新增** Table 列的 `align`、`minWidth`、`maxWidth`；Notification 正文限高；令牌 `--xh-overlay-toast-w`
- **调整** 字段类控件放进 Field 时铺满字段宽，单独使用仍为 16rem
- **调整** Tree 的 `lines` 改为完整的树形连接线
- **修复** Web Components 的 FloatButton、Marquee、Truncate、Watermark 盖掉作者写的内联样式
- **修复** Dialog 与 Drawer 的初始焦点落在关闭钮上，现在落到第一个内容控件
- **修复** Popconfirm 的 `disabled` 与 `dir` 不生效
- **修复** RadioGroup 里行内输入框的方向键被当成切换选项
- **修复** 根字号不是 16px、或局部使用紧凑密度时，日期浮层的尺寸错位
- **修复** ImageViewer 放大后快速甩动露出底色

## v3.0.0 (2026-09-29)

首发图表家族与零依赖图表引擎 `@xihan-ui/viz`，新增 GridList 与 Citation；四组重复的组件合并；日期改用自研实现，库包不再有运行时第三方依赖。旧名直接删除，不留兼容。

::: warning 升级须知
- **组件合并**：Toast 并入 Notification、Segmented 并入 RadioGroup、IconWrapper 并入 Icon、GradientText 并入 Typography。先运行 `npx -y @xihan-ui/cli migrate 2 3` 自动改写，剩下的见下方「组件合并」
- **其余组件**：部分属性改名或改了缺省，见下方「其余组件」
- **查漏**：CSS 选择器、覆盖槽与关键帧失配不会报错；Vue 与 Web Components 里删掉的属性也不报错，Vue 项目建议开启 vue-tsc 的 `checkUnknownProps` 与 `checkUnknownEvents`
- **减弱动效**：改为去掉位移、保留淡变。把位移、缩放挂在 `--xh-motion-duration-micro` / `-enter` / `-exit` 上的样式，改用 `-move` / `-nudge` / `-expand` / `-collapse`
- **半透明底色**：缺省主题的描边与淡底改为半透明，用作遮盖底的改用 `-opaque` 档，如 `--xh-bg-subtle-opaque`
- **快照**：外观、动效与时间文案都有变化，视觉快照与断言需要更新
:::

::: details 组件合并
| 2.x | 3.0 |
| --- | --- |
| `createToastService(options)` | `createNotificationService({ preset: 'toast', ...options })` |
| `XhToastRoot`、`<xh-toast>` | `XhNotificationItem preset="toast"`、`<xh-notification-item preset="toast">` |
| `XhToast<部件>`、`useToast` | `XhNotificationItem<部件>`、`useNotificationItem` |
| `withToastSound` | `withNotificationSound` |
| `translations.toast`、`toastTranslations` | `translations.notification`、`translations` |
| `removeDelay`、`TOAST_REMOVE_DELAY` | 删除，退场时长用 `--xh-motion-duration-exit` |
| `--xh-toast-*`、`styles/toast.css` | `--xh-notification-item-*` / `--xh-notification-*`、`styles/notification.css` |
| `XhSegmentedRoot`、`<xh-segmented>` | `XhRadioGroupRoot variant="segmented"`、`<xh-radio-group variant="segmented">` |
| `XhSegmentedIndicator` | `XhRadioGroupThumb` |
| `XhSegmentedItemIcon`、`XhSegmentedItemText` | `XhRadioGroupItemIcon`、`XhRadioGroupItemText` |
| `--xh-segmented-*` | 轨道 `--xh-radio-group-track-*`、分段 `--xh-radio-group-segment-*`、滑块 `--xh-radio-group-thumb-*` |
| `<XhIconWrapper variant="subtle"><XhIcon /></XhIconWrapper>` | `<XhIcon frame="subtle" />` |
| `--xh-icon-wrapper-*` | `--xh-icon-frame-*`，前景色用 `--xh-icon-fg` |
| `XhGradientText` | `XhTypographyRoot` 里的 `XhTypographyText variant="gradient"` |
| GradientText 的 `from`、`to`、`direction` | `--xh-typography-gradient-from` / `-to` / `-direction`，方向用 CSS 写法 |

- 分段形态按单选组的键盘规则：Enter 不再选中，Home / End 不再跳到首末段
- 单独使用的轻提示在页面转入后台时暂停计时，要继续计时写 `pauseOnPageIdle={false}`
- Headless 的 `Toast*` 一律改为对应的 `Notification*`
:::

::: details 其余组件
| 组件 | 变化 | 处理 |
| --- | --- | --- |
| Anchor | `scrollElement` 改名 | 写 `target` |
| TimePicker、TimeRangePicker | `step` 改为 `timeStep` | `step={15}` 改传 `{ minute: 15 }` |
| TimePicker、TimeRangePicker | `isTimeUnavailable` 的参数改为 `(value, unit, context)`，时恒为 24 小时制 | TimeRangePicker 的 `index` 从 `context` 取 |
| SideNav | 分组条目要包进 `group-list` | 加 `XhSideNavGroupList` |
| Truncate | 可展开时由独立的 `trigger` 按钮展开，点文字不再展开 | Web Components 自写一颗 `trigger` 按钮 |
| Marquee | `pauseOnHover` 缺省开启；`paused` 改为受控 | 关闭写 `pauseOnHover={false}` |
| NumberAnimation | `easing` 按 CSS 解读，缺省节奏改取令牌，数字按浏览器语言格式化 | 固定节奏写 `duration`，固定格式写 `locale` |
| Timestamp | 文案由 `Intl` 按语言生成，相对时间自动刷新 | 更新快照 |
| Tooltip | 相邻提示 300ms 内直接接替 | 关闭写 `skipDelayDuration={0}` |
| Tour | 目标未出现时最多等 3000ms | 关闭写 `targetTimeout={0}` |
| Heatmap | 缺省播放填色动画，含负数时按发散色阶 | `animated={false}`、`scale="sequential"` |
| DatePicker | `showTime` 的小时制按 `locale` 推断 | 固定写 `hourCycle={24}` |
| Select、Combobox、TreeSelect | 浮层与字段盒等宽；多选缺省显示 3 枚标签 | `--xh-<组件>-content-min-w`、`maxTagCount` |
| Cascader | 浮层按内容定宽；删除 `--xh-cascader-content-backdrop` 等 6 个槽 | `--xh-cascader-content-max-w` 限宽 |
| Reasoning | 缺省改为 `outline`、`md` | 显式写回 |
| CodeView、DiffView、Log | 缺省字号改为 md 档，Log 行高改为 1.5rem | `size="sm"`、`--xh-log-line-height` |
| SideNav | 折叠宽 56 → 64px | `--xh-side-nav-collapsed-w: 56px` |
| Badge、Spinner | Badge md / lg 改为 20 / 24px，Spinner md / lg 改为 20 / 24px | — |
| LoadingBar | `fadeDuration` 改指淡出时长，删除 `LOADING_BAR_FADE_DURATION` | — |
| ImageViewer | 删除 `--xh-image-viewer-loading-*` | `--xh-image-viewer-status-size` |
| Progress、LoadingBar、FileUpload、Anchor、NavigationMenu | 位置与进度改由内联的私有槽给出 | 自带整套皮肤的项目改读 `--xh-_*` |
:::

::: details 包与样式
- **headless**：Badge、EmptyState、Marquee、Skeleton、Spinner、Timestamp、Watermark 改由状态机驱动，`connectX(props)` 改为 `connectX(service)`
- **headless**：日期函数移到 `@xihan-ui/core/date`，如 `parseCalendarDate` 改用 `PlainDate.from()`、`isoWeekStart` 改用 `fromIsoWeek()`；`timePickerColumns` 等改为 `timeColumns`、`timeColumnsFor`、`timeItemValue`
- **styles**：循环动画令牌改名，`--xh-spin-duration`、`--xh-caret-duration`、`--xh-shimmer-duration` 改为 `--xh-motion-loop-spin`、`-caret`、`-shimmer`
- **styles**：组件私有关键帧并入共享关键帧（`xh-spin`、`xh-shimmer`、`xh-item-in`、`xh-pop-in`、`xh-fade-in` / `-out`、`xh-drop-in`、`xh-sheet-in` / `-out`、`xh-slide-in` / `-out`），旧名对照见 `@xihan-ui/styles` 的 CHANGELOG
- **core**：删除 `RuntimeConfig.reducedMotion` 与 `createPresence` 的 `config`，强制减弱动效改用 `data-motion="reduce"` 或 `setMotionOverride('reduce')`
- **motion**：缓动表删除 `decelerate`、`accelerate`；`resolveEasing` 遇到认不出的写法抛 `TypeError`，`'ease-out'` 等按 CSS 曲线播放
- **animations**：预设时长与位移改取令牌；`clampSpec` 改为 `validateMotionSpec`，越界的配方直接抛错

其余 Headless 导出与覆盖槽的逐项对照见各包的 CHANGELOG。
:::

**图表**

- **新增** 八个图表组件：[CartesianChart](./components/cartesian-chart)、[PieChart](./components/pie-chart)、[FunnelChart](./components/funnel-chart)、[RadarChart](./components/radar-chart)、[SankeyChart](./components/sankey-chart)、[GraphChart](./components/graph-chart)、[HierarchyChart](./components/hierarchy-chart)、[Sparkline](./components/sparkline)
- **新增** 直角坐标图可组合柱、折线、面积、散点、K 线与箱线，支持标注、缩放、刷选、图表联动，大数据量自动改用画布
- **新增** 图表共通能力：加载与空态、入场与更新动画、键盘浏览、读屏摘要与数据表、亮暗两套色板，强制色与打印下改用纹理区分
- **新增** Heatmap 的发散色阶 `scale="diverging"` 与连续着色 `continuous`
- **新增** 图表引擎 `@xihan-ui/viz`，可脱离组件单独使用。见[图表](./guide/charts)

**组件**

- **新增** [GridList](./components/grid-list) 可选择的网格列表，[Citation](./components/citation) AI 引用来源
- **新增** 虚拟滚动接入 Tree、Listbox、Select、Combobox、TreeSelect、Table、Log、Transfer；Virtualizer 支持整页滚动、贴底与吸顶分组
- **新增** Table 的单元格合并 `cellSpan`、表头分组、树表级联勾选；Tree 的 `size`、`lines`、节点级加载态
- **新增** Dialog 可拖动 `draggable`、Drawer 可调尺寸 `resizable`；Collapsible、Accordion、Tabs 的 `lazyMount` / `unmountOnExit`
- **新增** Tabs 与 Toolbar 放不下时收进「更多」，Tabs 可关闭标签；菜单族支持勾选与单选条目
- **新增** 导航：NavigationMenu 子级、Breadcrumb 折叠展开、Pagination 首末页、SideNav 搜索过滤，链接部件支持 `asChild`
- **新增** 日期时间：`firstDayOfWeek`、DateRangePicker 的 `showTime`、DateField 的 `hourCycle`、按单位的 `timeStep`、带时刻的 `min` / `max`
- **新增** 选择类：多选排成标签、TreeSelect 的 `searchable`、Cascader 的 `filter` 与懒加载、Transfer 分页、CheckboxGroup 与 RadioGroup 的卡片形态
- **新增** Form 的字段级接口、联动校验 `deps` 与异步提交；FieldArray 的 `insert`
- **新增** FileUpload 的粘贴上传、准入判定、并发上限与取消；TagsInput 的准入判定 `validate`
- **新增** 录入类：Slider 反向与整段拖动、NumberField 长按加速、ColorPicker 常驻形态与最近使用色、颜色支持 `oklch`、Mention 多行、SignaturePad 撤销重做、ImageCropper 翻转与导出
- **新增** 展示类：Steps 点状形态、Progress 仪表盘与分格、Carousel 淡变、Card 整卡可点、Alert 横幅、Typography 渐变字、Truncate 中间省略、JsonViewer 搜索、Watermark 全屏
- **新增** Sortable 跨列表拖放；Tooltip 分组与跟随指针；Grid 跨行与 Flex 断点

**AI 与内容**

- **新增** `@xihan-ui/chat-stream` 的会话改为消息树：支持重试、编辑、续写与切换分支
- **新增** 流式 Markdown 支持任务列表、脚注、自动链接、行内引用与公式占位
- **新增** CodeView 折叠代码块、DiffView 行评论、Log 的 ANSI 着色与级别过滤
- **新增** MessageFeed 日期分隔与未读数、Approval 必填拒绝理由、QuestionFlow 选项说明

**主题、样式与基础包**

- **新增** 墨色域：彩色区块写 `data-xh-ink`，描边与文字随底色自动取色。见[主题](./guide/theme)
- **新增** 材质轴 `material`，`liquid` 档为导航层换上液态外观
- **新增** 日期模块 `@xihan-ui/core/date`。见[日期](./guide/date)
- **新增** `@xihan-ui/motion` 的弹簧、手势松手与令牌读取；`@xihan-ui/core` 的列表进退场与换位原语

**优化与修复**

- **优化** 页面初始内容不播进场动画，增删与换位补齐过渡，加载环统一外观且不改变按钮宽度
- **优化** ImageViewer 与 Carousel 的拖动手感；进度类组件更新不再重排
- **修复** 浮层关闭时焦点掉到 `body`，中途重新打开时闪烁
- **修复** RTL 下多个组件偏位或方向错误；局部 `data-motion`、`data-transparency` 不生效
- **修复** LoadingBar、Carousel、NumberAnimation 服务端与客户端 id 不一致
- **修复** Web Components 连接后才设置的 `defaultValue`、`defaultOpen` 被忽略
- **修复** 同一地区在不同浏览器里日历的周首日不一致
- **修复** ImageCropper 导出忽略旋转与圆形；TextField 字数把组合 emoji 算成多个字
- **修复** `parseUnifiedPatch` 多算一行；MarkdownStream 在 React 里重渲时丢失选区
- **移除** 组件 Toast、Segmented、IconWrapper、GradientText；依赖 `@internationalized/date`

## v2.1.0 (2026-09-24)

::: warning 升级须知
- **Tree 展开**：`expandOnClick` 缺省改为 `false`，点行只选中；要点行即展开的显式打开，只放了 `branch-indicator` 的分支行补一枚 `branch-trigger`
- **Tree 勾选框**：删除部件 `item-checkbox` / `branch-checkbox` 与 `--xh-tree-checkbox-*`，换成 `XhTreeItemIndicator`（`data-xh-part="item-indicator"`）
- **Listbox、TagGroup、Tree**：选中态不再换底色，只在行尾亮对号；删除 `--xh-listbox-item-bg-selected`、`--xh-tree-row-bg-selected` 与 `--xh-tag-group-item-*-selected*`
- **Menu**：`collection` 铺出的条目文字移入 `item-text`，直接给条目文字写样式的要改选择器
:::

- **新增** 集合条目可单独写语气 `tone`、说明 `description` 与快捷键 `shortcut`
- **新增** 条目首尾部件 `item-prefix` / `item-suffix`，加图标或徽标不必重写整条
- **新增** 菜单数据的分组 `group` 与 `groupLabel`
- **调整** 选中标记统一为行尾对号
- **优化** 大量组件同时挂载更快：Vue 200 个按钮由 29.5 降到 16ms，Web Components 100 个分页由 112 降到 24ms
- **修复** 浮层动画结束后文字与分隔线发虚
- **修复** Vue 的 `XhKbd` 丢失全局配置

## v2.0.0 (2026-09-22)

新增 React 19 适配器；`kernel`、`machine`、`behavior` 合并为 `@xihan-ui/core`；组件增至 134 个。旧名直接删除，不留兼容。

::: warning 升级须知
完整对照表见各包的 `CHANGELOG.md`，可先运行 `npx -y @xihan-ui/cli migrate 1 2` 自动改写。

- **包**：`@xihan-ui/kernel`、`@xihan-ui/machine`、`@xihan-ui/behavior` 改为 `@xihan-ui/core`，导出名与子入口不变；只装适配器的项目无需改动。`@xihan-ui/code-highlight` 改为可选依赖，需要代码着色时自行安装
- **组件**：成批改名、合并与删除，见下方「组件对照」
- **部件与属性**：32 个部件、14 组属性、13 个 `data-*` 改名；CSS 选择器失配不会报错，请检索旧名
- **字段皮肤**：未传 `variant` 时输出 `data-variant="outline"`，按「无 `data-variant`」判定默认态的要改
- **反馈类**：轻提示与通知的 `type` 改为 `tone`，加载态改用 `loading`；通知缺省最多 5 条
- **表单提交**：Combobox、TreeSelect、Cascader、Transfer 改为每个选中值一个同名字段，不再用逗号拼接
- **结构要求**：NumberField 的 `control`、轻提示与 Alert 的 `content` 改为必需；`asChild` 里必须恰好放一个控件，否则报错
- **录入**：PinInput 改为按顺序录入；Mention 的输入框改为单行；Cascader 的 `value` 不再接受非数组与空路径
- **事件顺序**：同名事件先执行使用者的处理器，再执行部件的
- **读屏文案**：只接受函数，不接受字符串
- **Dialog、Drawer**：新增 `header` / `body` / `footer`，只有 `body` 滚动
- **主题**：对比度常规值由 `base` 改为 `default`；启用 `storageKey` 时必须提供 `onStorageError`；`XhConfig` 的 `motion` 不再全局生效，改用 `createVisualEnvironmentController`
- **motion**：`TweenEasing`、`tweenEasings`、`resolveTweenEasing` 改为 `EasingName`、`easing`、`resolveEasing`
:::

::: details 组件对照
| 1.x | 2.0 |
| --- | --- |
| `thread` | `message-feed`（配合 `log`） |
| `composer` | `prompt-input` |
| `code-block` | `code-view` |
| `result` | `empty-state`（保持原样写 `live="off"`、`size="lg"`） |
| `space` | `flex`（显式写 `gap="md"`） |
| `countdown` | `timer` |
| `popselect` | `select`，或 `popover` 组合 `listbox` |
| `ellipsis` | `truncate` |
| `dynamic-input` | `field-array` |
| `time` | `timestamp` |
| `qr-code` | `matrix-code` |
| `calendar` | `calendar-picker`，区间用 `calendar-range-picker` |
| `date-picker` 的区间模式 | `date-range-picker` |

常见属性与部件：

| 组件 | 1.x | 2.0 |
| --- | --- | --- |
| Resizable、FloatingPanel | `size`（像素） | `dimensions` |
| PasswordInput | `visible`、`onVisibilityChange` | `revealed`、`onRevealedChange` |
| Virtualizer | `onChange` | `onRangeChange` |
| Listbox | `multiple` | `selectionMode` |
| Flex | `direction` | `orientation` |
| Kbd | 单键与组合键两种写法，自动注册监听 | 统一写 `keys` 数组，要监听写 `register` |
| Steps | 用 `StepStatus` 表示出错与警示 | 用 `tones` |
| EmptyState | 用 `status` 表示语气 | 用 `tone`，`status` 只取 `404` / `403` / `500` |
| Form 字段组 | `value` | `name` |
| Button、FloatButton | `shape` | 删除 |
| LoadingBar | `color` | 删除 |
| Card | `size`、`hoverable`、`split` 与部件 `media`、`body` | 删除，外观用 `default` / `secondary` / `tertiary` / `transparent` |
| Select、TagsInput、TagGroup | 标签部件 `item-text`、`item-delete-trigger` | `tag` 组件的 `label`、`close-trigger` |
:::

- **新增** React 19 适配器 `@xihan-ui/react`，覆盖全部组件，命名与 Vue 一致。见[React 适配器](./adapters/react)
- **新增** 录入组件：CalendarRangePicker、DateRangePicker、TimeRangePicker、ColorField、ColorSlider、ColorSwatchPicker、InputGroup、TagGroup
- **新增** 展示与浮层组件：BarCode、ColorSwatch、Command
- **新增** AI 组件：Approval、CodeView、DiffView、MarkdownStream、MessageFeed、PromptInput、QuestionFlow、Reasoning、ToolCall
- **新增** 视觉环境 `createVisualEnvironmentController`，统一管理明暗、品牌、密度、方向、对比度、动效与透明度。见[主题](./guide/theme)
- **新增** 键盘与触屏按住时同样有按压反馈（`data-pressed`）
- **新增** 集合类组件的空态、加载态与加载更多；TreeSelect 懒加载
- **新增** Tabs 溢出时横向滚动；Layout 侧栏可覆盖展开；Dialog、Drawer、ImageViewer 的遮罩形态 `variant`
- **新增** 浮层的 Portal 可指定 `container`；Dialog、Drawer 的 `onExitComplete`
- **新增** Popconfirm 的 `onConfirm` 可返回 Promise；对话框服务的 `onActionError`
- **新增** Web Components 的四个命令式反馈服务
- **新增** 十二色相基础色板；MatrixCode 支持 Data Matrix、GS1、PDF417、Aztec
- **新增** Cascader、Transfer 支持原生表单提交
- **调整** 控件盒统一为浅边框、不填底，字段缺省宽 16rem
- **调整** SideNav 当前项、ToggleGroup、Kbd、Badge 与菜单类组件的外观
- **修复** 用指针打开的浮层关闭后，焦点没有回到触发器
- **修复** PinInput 受控时跳格；Carousel 在减弱动效下仍自动播放；紧凑密度下勾选标记尺寸不一致
- **修复** RTL 下触屏热区偏移；Vue DatePicker 在 iframe 里工作异常

## v1.1.0 (2026-08-31)

- **新增** 组件 Sortable（拖拽排序）与 Resizable（可调容器），指针与键盘均可操作
- **新增** 指针手势包 `@xihan-ui/pointer`
- **新增** Table 的列排序、行排序与列宽拖拽；Tree 节点与 Tabs 标签拖拽
- **新增** Table、Tree、Transfer 支持 Shift 范围选，Table 支持 `Ctrl / Cmd + A` 全选
- **新增** ImageViewer 双指缩放；开发服务器启动横幅 `@xihan-ui/kernel/vite`
- **调整** 浏览器控制台的启动摘要缺省不输出，要输出调用 `setMetadataAutoPrint(true)`
- **调整** `XIHAN_UI_LOGO`、`XIHAN_UI_SEND_WORD` 改为单独导出
- **修复** 浮层打开期间修改 `closeOnEscape`、`closeOnInteractOutside` 不生效
- **修复** 按住快捷键时全选、拾起等状态来回翻转
- **修复** 八个 Vue 组件收不到全局配置的读屏文案
- **修复** `XhTableRoot` 丢掉作者写的 `class` 与监听器；Table、Tree 抢走可编辑单元格里的按键
- **修复** 开启 `striped` 的表格偶数行没有悬停与选中效果

## v1.0.0 (2026-08-26)

首个正式版，从这一版起适用[版本与兼容性政策](/guide/versioning)。

- **新增** 119 个组件，Vue 3 与 Web Components 两端共用同一份无头内核。见[组件总览](./components/)
- **新增** 设计令牌与默认皮肤：纯 CSS、按 `@layer` 分层，三条视觉轴 `variant` / `tone` / `size`
- **新增** 主题可独立切换明暗、品牌、密度、对比度与书写方向
- **新增** 无障碍：键盘交互遵循 W3C APG，对比度与焦点环逐项达标，支持 RTL
- **新增** 全局配置统一注入文案；24 个表单组件支持原生表单重置
- **新增** 命令式服务：轻提示、通知、对话框、顶部进度条
- **新增** 功能包：图标、动效、音效、背景、AI 会话、流式 Markdown、代码高亮
- **新增** 仅提供 ESM，可按需摇树：单枚图标 149 B，`XhButton` 1.38 kB（gzip）

## v1.0.0-preview.0 (2026-08-26)

- **新增** Notification 从 Toast 中分出，用于系统推送的通知
- **新增** Pagination 省略位可展开，每页条数可切换
- **新增** Table 的行号、勾选与展开列，树形子行，可保存的列偏好
- **新增** Tree 的 `multiple` 与 `leafOrientation`；JsonViewer 的原文视图 `view="text"`
- **新增** 自绘滚动条用于 13 个滚动容器；DatePicker 的 `defaultFocusedValue`
- **新增** `@xihan-ui/vue/behavior`、`useHotkeys`、`useFieldControl`；`createLoadingBarService` 与对话框 `prompt`
- **新增** `@xihan-ui/tokens` 的颜色计算函数
- **调整** Badge 只作角标，删除 `variant`，新增 `placement`；行内状态标签改用 Tag
- **调整** 生命周期状态改用 `data-state`，`data-status` 只表示结果种类
- **调整** Select 不再限制 320px 最大宽度；翻页钮缺省显示箭头
- **修复** 点字段标题聚焦不到复合控件，读屏念不出名称
- **修复** 命令式服务宿主挂载失败时连累整个页面
- **修复** 日历「大步翻页」按钮没有显示；条目之间有间隙时高亮闪烁
- **修复** `XhJsonViewerRoot` 的 `value` 类型错误、`useStickToBottom` 不生效
- **移除** `toaster` 组件

## v1.0.0-alpha.3 (2026-08-23)

- **新增** 组件 Scrollbar；DatePicker 与 TimePicker 的快捷选项 `presets`
- **新增** 日历多面板，可按周、月、季度、年选择
- **新增** Select 浮层底部操作区、Heatmap 的 `palette`、NumberField 的 `parse` / `format`、PinInput 的 `pattern`
- **新增** 全局配置支持局部覆盖
- **调整** 浮层统一渲染到 `#xh-portal-root`，按容器查询浮层节点的代码改从 `document` 查
- **调整** 缺省语言跟随浏览器，缺省周首日随之变为周日；要固定请传 `locale` 或 `firstDayOfWeek`
- **调整** 状态属性与部件统一命名：当前项用 `data-current`，移除单项用 `item-delete-trigger`，选中集合用 `selection`
- **修复** SideNav 折叠后按钮没有可访问名称
- **修复** 日期、时间选择器与 Combobox 有值时下拉钮消失
- **修复** 日历周序号在周日起算时少 1
- **修复** 4 条子路径导出缺少类型文件

## v1.0.0-alpha.2 (2026-08-16)

- **新增** 动效包 `@xihan-ui/motion` 与 `@xihan-ui/animations`
- **新增** 图标集扩充到 179 枚；`xihan-icons` 命令可把 SVG 目录转成图标模块
- **新增** Web Components 全局文案 `setXhConfig()`；漏引皮肤时的诊断 `startSkinCheck()`
- **优化** 75 个 Vue 组件补上插槽类型；每份皮肤都可单独引入
- **修复** 真实站点接入时发现的宿主定位与图层顺序问题

## v1.0.0-alpha.1 (2026-08-13)

- **新增** 音效包 `@xihan-ui/sound`
- **新增** Progress 的环形与仪表盘形态；Cascader 的空态
- **新增** Checkbox、Switch、Combobox、ColorPicker 支持原生表单，复合控件响应表单重置
- **新增** 控件边界令牌 `--xh-border-control` / `--xh-border-control-hover`
- **调整** 统一 7 处跨组件不一致的命名；Vue 事件载荷补上类型
- **修复** 摇树不生效：只用 `XhBadge` 由 168.9 kB 降到 538 B
- **修复** RTL 下浮层的 `start` / `end` 方向、浮层箭头位置
- **修复** `index.css` 的图层顺序；控件边框对比度达到 3:1
- **修复** 首屏即展开的对话框与抽屉无法服务端渲染

## v1.0.0-alpha.0 (2026-08-11)

框架无关的重写版本。

- **新增** 基础包：结构原语、状态机、行为原语、设计令牌与纯 CSS 皮肤
- **新增** Vue 3 与 Web Components 适配器，首批 102 个组件
- **新增** 三条视觉轴：`variant`、`tone`、`size`
- **新增** AI 会话内核 `@xihan-ui/chat-stream`、流式 Markdown `@xihan-ui/markdown`、WebGL 背景 `@xihan-ui/backgrounds`
- **新增** 自研浮层定位、虚拟滚动、Markdown 解析与代码着色，替换对应的第三方依赖
- **新增** 键盘规格表随包提供
- **调整** Select 支持多选，值改为字符串数组
- **调整** Alert 的 `variant` 改名 `tone`，删除 `AlertVariant` 类型
- **修复** 焦点陷阱、输入法组合输入、浮层被 `overflow` 裁切等无障碍与交互问题
- **移除** 旧 `@xihan-ui/icons`（第三方图标集聚合），改为首方图标集
