# 滚动区域

提供带自定义滚动条的内容区域。

## 何时使用

- 统一不同平台的滚动区域样式。
- 控制滚动条的方向和显示时机。

## 何时不用

- 整页滚动交给浏览器。
- 大量列表数据使用[虚拟滚动](./virtualizer)。
- 滚动加载使用[无限滚动](./infinite-scroll)。

## 特性

- `fade` 形态在可滚动边缘显示渐隐提示。
- `scrollTo` 滚动视口，参数与原生 `Element.scrollTo` 的对象形式同形；`smooth` 在减弱动效下即刻到位。Vue 从组件实例与默认插槽取，React 从函数式 children 取，Web Components 直接调元素的 `scrollTo`。
- `scroll-change` 与 `reach-end` 都不与原生 `scroll` 同名，不会冒泡进祖先的滚动监听。

## 组合

- 可用于[分栏](./splitter)、[对话框](./dialog)、[菜单](./menu)和[表格](./table)。

## 最佳实践

- 根节点应设置明确高度。
- 内容可滚动时提供渐隐边缘或可见滚动条提示。

## 反模式

- 不要嵌套过多滚动区域。
