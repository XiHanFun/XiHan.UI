# 侧栏导航

用于组织应用的主要导航入口。

## 何时使用

- 管理后台或控制台的主导航。
- 导航包含分组或可展开的子级。

## 何时不用

- 顶部横向导航，使用[导航菜单](./navigation-menu)。
- 文件或组织结构，使用[树](./tree)。

## 相近组件

- [导航菜单](./navigation-menu)：顶部横排的一级入口，悬停或聚焦展开一块面板，面板里最多再展开一枝子级，而侧栏导航竖排在侧栏里，入口树可以层层展开，带检索框，还能折叠成图标栏；门户、文档站这类顶部导航时选它。
- [树](./tree)：`role="tree"`，节点可以单选、多选、懒加载子级、拖放换位，表达的是数据本身的层级，而侧栏导航是 `navigation` 地标里的一组链接，选中一项就是去到一页；层级是要浏览或编辑的数据（文件、组织）时选它。
- [锚点](./anchor)：只在一页之内按滚动位置高亮当前章节，点链接是滚过去，而侧栏导航在页面之间切换；给一篇长页面做章节目录时选它。

## 标准结构

一个列表，叶子是 `item` 里的一条 `link`（文字放进 `link-text`），`children` 是数组的入口是分支，行按钮里依次是图标、`branch-text` 与指示符，后面是子层，整棵树逐层铺开；入口给了 `icon` 时文字前是一枚[图标](./icon)，折叠成图标栏后就剩这一列。折叠后顶层分支的子层外面套一层定位层，由组件或元素搬到浮层落点。图标栏的名称提示不随标准结构铺，要用时自己放。

## 特性

- 当前项铺品牌淡底行面、字取淡底前景，不另画指示条；通往当前项的展开分支只落与悬停同档的中性面。
- 放一个 `XhSideNavTooltip`（Web Components 写 `tooltip-positioner` 套 `tooltip`），折叠成图标栏后只剩图标的入口（顶层叶子；`collapsedPopout` 关掉时也含顶层分支）悬停或聚焦时在行尾一侧显示名称。它就是库内的 [文字提示](./tooltip)：悬停延时、接替窗口、提示组与外观都与 Tooltip 一致，放在 `XhTooltipProvider` 里同样归那一组；弹出分支的面板自己就是去处，不再叠一层提示。
- 放一个 `input` 即可按标签过滤导航树，分组的成员一个都没命中就整组收起。分支本身命中时，它的子项照常在里面，不因命中而自动展开。
- 搜索里的展开收起不发 `expanded-value-change`。
- 一条都没命中时 `empty` 露面；没写内容时显示 `translations.noMatch`。
- 折叠成图标栏时过滤暂停，搜索框留着高度但不可见、不可聚焦，展开回来接着按原词过滤。

## 无障碍

- `list`、`group-list` 与 `branch-content` 都是列表（`ul`），直接子节点只放列表项：`item` 与 `branch`，`list` 里还可以放 `group`。
- 分组 `group` 是上一层列表里的一条，本身不带角色；组内的行挂在 `group-list` 里，`group-list` 以 `aria-labelledby` 指向 `group-label`，读屏念作「标题 + 列表」。不写 `role="group"`：列表项的父节点必须是列表。
- 将文字放入 `branch-text` 或 `link-text`，确保折叠后仍有可访问名称。
- 装饰图标使用 `aria-hidden="true"`。
- 搜索框没有可见标签，可及名取 `translations.input`；聚焦不画环，插入符就是焦点指示，与级联选择、命令面板的搜索框同一种写法；空态以 `role="status"` 露面即播报。
- 图标栏的名称提示对读屏隐藏，行上也不挂 `aria-describedby`：行文字已是可及名，提示只给看得见的人补上被裁掉的那段字。

## 组合

- 放入[布局](./layout)的侧栏区域。
- 宽度也可以交给外层容器：`--xh-side-nav-w` 与 `--xh-side-nav-collapsed-w` 都设成 `100%`，收放由容器过渡自己的宽度。折叠与展开照样等容器的宽度走完才换排布：收起时文字先淡出、落定才裁掉，展开时容器长开之后文字才淡入。
- 分组：`group` 放在 `list` 里当一条，里面先放 `group-label`，再放 `group-list`，组内的 `item` 与 `branch` 挂在 `group-list` 里。
- Vue / React 的 `XhSideNavGroupList` 从所在的 `XhSideNavGroup` 取分组身份，不用再写 `value`；Web Components 的 `group-label` 与 `group-list` 都认所在的 `group`。

```vue
<XhSideNavList>
  <XhSideNavGroup value="main">
    <XhSideNavGroupLabel value="main">常用</XhSideNavGroupLabel>
    <XhSideNavGroupList>
      <XhSideNavItem>
        <XhSideNavLink value="home">
          <XhSideNavLinkText>工作台</XhSideNavLinkText>
        </XhSideNavLink>
      </XhSideNavItem>
    </XhSideNavGroupList>
  </XhSideNavGroup>
</XhSideNavList>
```

```tsx
<XhSideNavList>
  <XhSideNavGroup value="main">
    <XhSideNavGroupLabel value="main">常用</XhSideNavGroupLabel>
    <XhSideNavGroupList>
      <XhSideNavItem>
        <XhSideNavLink value="home">
          <XhSideNavLinkText>工作台</XhSideNavLinkText>
        </XhSideNavLink>
      </XhSideNavItem>
    </XhSideNavGroupList>
  </XhSideNavGroup>
</XhSideNavList>;
```

```html
<ul data-xh-part="list">
  <li data-xh-part="group" value="main">
    <div data-xh-part="group-label">常用</div>
    <ul data-xh-part="group-list">
      <li data-xh-part="item">
        <a data-xh-part="link" value="home"><span data-xh-part="link-text">工作台</span></a>
      </li>
    </ul>
  </li>
</ul>
```

## 接路由

- Vue / React 的 `link` 缺省渲染 `<a>`，`href` 由作者写或取自 `collection`。接客户端路由时给 `XhSideNavLink` 加 `asChild`，把路由链接放进去当唯一的子节点：部件属性、按压与聚焦接线合到它渲出的元素上，跳转交给路由；子节点不是恰好一个元素时直接报错。
- 当前项跟着路由走：把当前路径换算成 `value` 受控传入。点选只发 `value-change`，真正的当前项仍以路由为准。
- Web Components 不需要 `asChild`：路由库的链接元素或自行拦截点击的 `<a>` 直接标 `data-xh-part="link"`（与 Vue / React 的差异见[asChild 与事件取消](../adapters/#aschild-与事件取消)）。

```vue
<XhSideNavLink value="orders" as-child>
  <RouterLink to="/orders">
    <XhSideNavLinkText>订单</XhSideNavLinkText>
  </RouterLink>
</XhSideNavLink>
```

```tsx
<XhSideNavLink value="orders" asChild>
  <Link to="/orders">
    <XhSideNavLinkText>订单</XhSideNavLinkText>
  </Link>
</XhSideNavLink>;
```

## 最佳实践

- 导航层级保持在两到三级。
- 折叠模式下为每个入口保留清晰图标。

## 反模式

- 不要为单个入口创建分支。
- 不要在折叠时卸载导航树。
