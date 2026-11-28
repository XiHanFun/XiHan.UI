# 级联选择

用于从多层分类中选择完整路径。

## 何时使用

- 选项具有稳定的多层结构，如地区或商品类目。
- 用户需要逐层缩小选择范围。

## 何时不用

- 不规则层级使用[树选择](./tree-select)。
- 单层选项使用[选择器](./select)。
- 主要通过关键词查找时使用[组合框](./combobox)。

## 标准结构

`label` 给标题文字，接着是盒（触发钮，`clearable` 时带清空钮）与浮层。触发钮里是值串、多选的标签行（只作展示，摆不下的折进 +N）与展开箭头；浮层里开了 `searchable` 时先是搜索框与候选列表，再是当前展开的各列（懒分支那一列末尾带在途、失败与重试三块），末尾是空态与在途占位。Web Components 里标题可以写在宿主的直接子节点 `slot="label"` 上接管。

## 特性

- `changeOnSelect` 允许选择中间层。
- 缺省点击展开子列，`expandOnHover` 改为指针划过就展开。
- `multiple`、`cascade` 与 `checkedStrategy` 控制多选及路径收敛方式。多选时列里的条目用行首勾选框标出勾选，级联半选在方框里画横杠；单选仍是行尾对号。搜索候选是整条路径的一行，仍在行尾标勾。
- 多选的已选路径在触发器里排成标签，与[选择器](./select)同一套呈现：文字是整条路径（按 `separator` 连缀），超出 `maxTagCount` 合并为 `+N`；标签身份写路径的比较键（`api.tags` 里的 `key`），触发器外可放带删除钮的标签，value-text 仍留在 DOM 里给触发器的可及名。
- `maxSelected` 给多选设上限，只在不开 `cascade` 时生效。
- `searchable` 按完整路径筛选选项；`filter` 接管匹配规则，拿到的候选是一条可落值的完整路径（`path` 与逐段的 `labels`），检索词已 trim，空串不调用。搜索框与命令面板、穿梭框的搜索框同一种写法：控件高与字号随尺寸档，只画一道面内分隔的下划线，聚焦不画环（插入符就是焦点指示），占位文字与其它字段同一支前景。
- 选项可逐条声明语气，不向下传导；搜索结果取整条路径末段的语气。
- 选项可写副文本，第 2 行放一句解释，与标题同列、走 muted 档。
- 选项行尾留一格给作者（计数、徽标）。
- 懒加载：节点写 `hasChildren: true` 不给 `children` 即是懒分支，展开路径走到它时由 `loadChildren({ node, path, signal })` 取回直接子项，结果并进 `api.collection` 与 `levels`。那一列在途时报 `aria-busy` 并露出 `branch-loading`，失败时露出 `branch-error` 与 `branch-retry-trigger`（不占 Tab 位），文案走 `translations.loading` / `branchError` / `retry`。展开路径离开、浮层收起、重试、节点换代与卸载都会中止在途请求，迟到的结果不写回。`onBranchLoadStart` / `onBranchLoad` / `onBranchLoadError` 公开有效请求的生命周期，`api.branchLoadState(value)` 读取状态。
- 支持空状态、整浮层加载状态与原生表单提交。
- 浮层锚在字段盒上、与盒起始缘对齐，宽度按内容定：每一列按条目的自然宽度，不随字段盒拉伸，长选项撑到条目上限为止、余下的在条目里截断；搜索框不参与定宽，铺满列撑出的宽度；面板随列数伸展，宽过可用区时收成可用宽度并在面内横滚。
- 面板含多列，取不透景的实体浮起面，与时间选择同一档。
- 表格每行一个级联选择时，用 `lazyMount` 推迟、`unmountOnExit` 收回各列与搜索框的挂载；触发器里的选中文字与标签按 `collection` 算，不受这两项影响。Web Components 生成的内容照同一规则增删；手写的内容写进 content 里一个 `<template>`，按同一规则克隆或撤走。
- 占位态照[集合的占位规则](../design/patterns#占位态)；每列定高，空态与在途占位撑到一列的高度、居中落在面板里，开合之间面板不跳高。

## 组合

- 使用 `label`、`control` 与 `value-text` 组成字段外壳。
- 使用 `column`、`item` 与 `item-indicator` 组成分级列表。

## 最佳实践

- 层级建议控制在三层以内。
- 回显完整路径，避免同名末级选项产生歧义。
- 自定义条目时保留 `item-text` 与 `item-indicator`。
- 多选时明确约定 `checkedStrategy`。

## 反模式

- 不要在异步加载时隐藏已有列。
