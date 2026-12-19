# 选择器

从已知清单中选择一个或多个值，选项收在浮层内。

## 何时使用

- 从已知选项中选择一个或多个值。
- 需要分组、标签多选或异步加载。

## 何时不用

- 少量选项使用[单选组](./radio-group)。
- 可输入或可搜索场景使用[组合框](./combobox)。
- 层级选项使用[级联选择](./cascader)或[树选择](./tree-select)。
- 不参与表单的视图切换使用 [气泡卡片](./popover) 与 [列表框](./listbox)。

## 相近组件

| 组件 | 交互 / 语义 | 适合 |
| --- | --- | --- |
| [组合框](./combobox) | 触发处是可输入的文本框，按 `filter` 或宿主换的候选筛选，`allowCustomValue` 时收下清单外的输入；本组件的触发器是按钮，按字母只跳到匹配的条目，不筛掉其余选项 | 选项多到要搜，或允许自填 |
| [列表框](./listbox) | 同一套条目与分组，选项常驻页面、不收进浮层，多一种 `extended`（Ctrl / Shift 加选与连选）模式，不参与表单提交 | 选项本身就是页面的一块列表 |
| [单选组](./radio-group) | 选项全部铺开，只能单选，选中后点不掉 | 二到五个需要并排比较的选项 |
| [级联选择](./cascader) | 选项按层分列展开，值是整条路径 | 层数固定的地区、类目 |
| [树选择](./tree-select) | 浮层里是一棵树，叶子可在任意深度，值是节点自己的值 | 深浅不一的组织、目录 |

## 标准结构

- 次序是表单影子、标题（给了 `label` 才铺）、盒与浮层：盒里触发器在前，`clearable` 时清空钮在后；多选的已选项在触发器里排成标签。
- 浮层里列表之后铺空态、在途、取数失败的提示与重试钮，露哪一种按 `loading`、`error` 与条数收放；文字取 `translations`，空态文字可由 `empty` 给出。
- Web Components 里标题、空态、条目文字与行首行尾可以写在宿主的直接子节点上接管：`slot="label"`、`slot="empty"`、`slot="item:<值>"`、`slot="item-prefix:<值>"`、`slot="item-suffix:<值>"`；Vue 用同名插槽，React 给 `empty` 一个节点。

## 特性

- 通过 `hidden-select` 参与表单。
- 多选值在触发器里排成标签，超出 `maxTagCount` 后合并为 `+N`；组合框、树选择与级联选择的多选用同一套呈现。
- `maxSelected` 给多选设上限，选满后没选中的条目按禁用处理，已选的照旧可以点掉。
- 支持分组、加载、空状态和底部操作区。
- 选项可逐条声明语气，失效或需要留意的那条自带该族字色与高亮底。
- 选项可写副文本，第 2 行放一句解释，与标题同列、走 muted 档。
- 选项来自模板或宿主数据时，用 `@xihan-ui/core/options` 导出的 `findOptionViolation(collection, { tree?, unique?, requireLabel?, strict?, isValue? })` 先校验结构（`isValue` 换掉缺省只收字符串的 `value` 检查，供取值是数字、布尔的选项列表用），返回第一处问题的 JSON Pointer 与原因；单选组、复选组、组合框、树选择与级联吃同一套节点形状，同样适用。
- 行首与行尾两格各有逐条钩子：只想加个图标或计数，不必把整条重搭。
- 同一层里只要有一条写了行首格，这一层的行首格都至少一个图标宽，没写的条目也空出这一格，正文左缘对齐；整层都没有就不留。
- 控件使用 Field Chrome，浮层使用实体弹出面（描边加投影）；候选面板与字段盒等宽，长选项在条目里截断。
- 选中项保留普通文字，通过末端对号表示状态。
- 关闭时立即退出交互；列表内容缺省常驻，开着 `unmountOnExit` 时等退场动画播完才卸载。
- 占位态照[集合的占位规则](../design/patterns#占位态)。
- `onLoadMore` 接分页候选：开了虚拟化时按视口判断末端，一下跳到新末端（End 键、命令式滚动）也算跨进末端。
- 页面上 Select 很多（表格每行一个、长表单）时，用 `lazyMount` 推迟、`unmountOnExit` 收回列表内容的挂载，两者都要配 `collection`。content 节点一向常驻。Web Components 按数据铺的条目照同一规则增删；手写的条目写进 list 里的一个 `<template>`，按同一规则克隆或撤走。
- 值可以是任意类型：`value`、`defaultValue` 与 `collection` 里交进来数字、对象都行，`onValueChange`、`v-model`、插槽与 `renderItem` 拿到的是原值；Vue 与 React 按 `value` 或 `collection` 推断值的类型，两处对不上、`valueKey` 写错字段编译即报错。数字转成字符串当键，对象值给 `valueKey`（字段名或取值函数），同一个选项每次都是新对象（接口刚取回来）也认得出来，不给按对象身份认；键也是条目的 `data-value` 与随表单提交的值。Vue 的 `h()` 推断不了泛型，那里按宽松的类型检查；Web Components 经 property 交值，写 `querySelector<XhSelectElement<number>>("xh-select")` 收窄。

## 组合

- 与[表单字段](./field)组合。
- 长选项列表不写结构时只写 `virtual`：浮层里只铺滚到的那一屏条目，方向键、Home / End 与按字跳转仍跨完整 collection，自绘滚动条跟着视口走；条目按 `estimateSize`（缺省 36）起算、渲出后按实测校正，带副文本的两行条目也对得齐。虚拟化那一块按需加载，没开的选择器不为 Virtualizer 的内核付体积；挂载后立刻展开、或 `lazyMount` 下第一次展开时它还在路上，到了之后焦点照样补进列表。用滚轮把焦点所在的条目滚出窗口时，焦点交给列表本体、滚到的位置不动，方向键从原来那一条接着走。
- 手写结构时照旧把完整 collection 与 [Virtualizer](./virtualizer) 的 `collectionVirtualizer` 同时交给根，浮层内只渲染 `virtualItems`；`virtual` 只管标准结构。

## 最佳实践

- 固定触发器宽度，避免选中值改变布局。
- 自定义内容中的主要文字放在 `item-text` 中。

## 反模式

- 不要用 Select 承载“导出”“删除”等动作。
- 异步加载时不要省略加载和空状态。
