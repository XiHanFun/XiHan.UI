# 导航菜单

用于站点顶部的多级导航菜单。

## 何时使用

- 门户、营销站或文档站具有多组导航链接。

## 何时不用

- 操作命令使用[菜单](./menu)。
- 后台层级导航使用[侧栏导航](./side-nav)。
- 面板里的子级还要再往下分层时，同样改用[侧栏导航](./side-nav)。

## 相近组件

- [菜单](./menu)：`role="menu"` 的命令列表，焦点靠方向键在条目间走，选中即执行并收起，而导航菜单的面板里是普通链接，Tab 依次经过；收纳的是操作而不是去处时选它。
- [菜单栏](./menubar)：同样横排一列入口，但每个入口展开的是 `role="menu"` 的命令菜单，点按或按方向键才展开，展开着时左右键直接切到相邻那张；桌面应用式的命令栏时选它。
- [侧栏导航](./side-nav)：竖排在侧栏里，入口树可以层层展开，带检索框，还能折叠成图标栏，选中项随路由走，而导航菜单是顶部横排的一级入口，面板里最多再展开一枝子级；后台的层级导航、或子级还要往下分层时选它。

## 标准结构

列表里一项一个 li，带 `href` 的入口是直达链接，其余是入口按钮（文字取 `label`）加紧跟其后的面板，面板按 `children` 铺链接与子级（开关里是文字与展开方向标记）；列表末尾是指示条。面板内容可由 `panel` 插槽整块接管（Web Components 用宿主直接子节点 `slot="panel:<值>"`）。

## 特性

- 面板里的条目可以再带一层子级：`branch-trigger` 展开紧跟其后的 `branch-content`，行尾的 `branch-indicator` 随之转向下方。子级是面板里的一段，不另起浮层、不动高度、不播展开动画。
- 每次展开面板都按当前页重新落定子级：当前页链接所在的那一枝展开，其余收起，打开面板就看得到自己在哪。
- `value` 全树唯一，不合法的嵌套当场报错。
- `viewport` 可让所有面板在同一位置切换。
- 当前链接自带一条静态指示线（横排的直达链接贴底边，竖排与面板里的链接贴起始缘）；`indicator` 部件指的是开着的面板，两者各说各的。

## 无障碍

- 子级开关是原生按钮，`aria-expanded` / `aria-controls` 指向子级。

## 组合

- 窄屏时切换为抽屉或侧栏导航，不压缩顶部入口。

## 接路由

- Vue / React 的 `link`（直达链接与面板里的链接）缺省渲染 `<a>`，`href` 由作者写或取自 `collection`。接客户端路由时给 `XhNavigationMenuLink` 加 `asChild`，把路由链接放进去当唯一的子节点：部件属性与按压接线合到它渲出的元素上，跳转交给路由，点击后照常收起面板；子节点不是恰好一个元素时直接报错。
- 当前页由作者按路由判定后写 `current`。
- Web Components 不需要 `asChild`：路由库的链接元素或自行拦截点击的 `<a>` 直接标 `data-xh-part="link"`（与 Vue / React 的差异见[asChild 与事件取消](../adapters/#aschild-与事件取消)）。

```vue
<XhNavigationMenuLink :current="route.path === '/docs'" as-child>
  <RouterLink to="/docs">文档</RouterLink>
</XhNavigationMenuLink>
```

```tsx
<XhNavigationMenuLink current={pathname === "/docs"} asChild>
  <Link to="/docs">文档</Link>
</XhNavigationMenuLink>;
```

## 最佳实践

- 使用短标题和简洁说明组织链接。
- 保留默认展开延时，避免指针经过时连续闪动。

## 反模式

- 不要在导航面板中放置表单。
