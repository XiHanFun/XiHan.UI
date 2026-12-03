# 后台壳

一副控制台外壳：头、侧栏、正文、脚四段各就各位，导航、面包屑、页头、工具栏、通知徽标与账户菜单在同一屏里。

<XhDemo src="examples/01-admin-shell" />

## 这个场景解决什么问题

中后台应用的每一页都套在同一副外壳里：顶部一条头（品牌、通知、账户），左边一列导航，中间是正文，底部一行脚注。外壳要解决三件事：

- **骨架稳定。** 四段的位置与尺寸不随页面内容变化；侧栏能折叠，折起来以后导航里的展开状态、滚动位置都还在。
- **当前位置清楚。** 侧栏高亮当前页，面包屑给出层级，页头写出标题与这一页的主操作，三处说的是同一件事。
- **头部不乱。** 头部右侧挤着帮助、通知、账户，几件东西高度不一、间距各异时最容易显得凌乱。

单页工具、营销页、文档站这类不需要常驻导航的界面用不上这副外壳；局部的分栏排布用[弹性布局](../components/flex)或[栅格](../components/grid)，可拖动的分栏用[分栏](../components/splitter)。

## 用到的组件

| 区域 | 组件 | 在这一屏做什么 |
| --- | --- | --- |
| 骨架 | [布局](../components/layout) | 根上开 `split` 画出四段之间的分隔线；`XhLayoutSiderTrigger` 收放侧栏，折叠态用 `v-model:sider-collapsed` 接出来 |
| 侧栏 | [侧栏导航](../components/side-nav) | `collection` 给出三条入口，`v-model:value` 是当前项，`default-expanded-value` 让「订单」一开始就展开；`collapsed` 绑布局的折叠态，入口各配一个图标，`XhSideNavTooltip` 在图标栏里补出名称 |
| 头部 | [文字提示](../components/tooltip) | 「帮助」悬停或聚焦时补一句说明 |
| 头部 | [徽标](../components/badge) · [按钮](../components/button) | 徽标包住「通知」按钮，`count` 是未读数，`label` 给读屏念出完整的一句 |
| 头部 | [分隔线](../components/separator) | 竖向的一道，把通知与账户隔开 |
| 头部 | [菜单](../components/menu) · [头像](../components/avatar) | 头像放进菜单的 `trigger` 插槽当触发器，`item-select` 报出选了哪一条 |
| 正文 | [面包屑](../components/breadcrumb) | 最后一级标 `current` |
| 正文 | [页头](../components/page-header) | 标题加右侧两颗操作按钮 |
| 正文 | [工具栏](../components/toolbar) | 今日、本周、刷新三个条目，中间夹一道工具栏分隔 |
| 正文 | [卡片](../components/card) · [统计数值](../components/statistic) | 两张 `subtle` 卡片各放一个统计数值 |
| 脚部 | [标签](../components/tag) | 标出「预览环境」 |

## 布局结构

[布局](../components/layout)的根是一张三行两列的网格：头与脚各横贯一整行，侧栏与正文并排占中间一行。四段都可以不写，缺哪一段，对应的行或列就没有条目、宽高自动收成 0，不必为「少写一段」另写样式。

<ExamplesAdminShellLayoutDiagram caption="头与脚横贯两列，侧栏与正文并排；头部右半区整体推到行尾，正文区从上到下是面包屑、页头、工具栏与卡片" />

- **头部只有一条基线。** 右半区整体推到行尾，中间那段留白由 `margin-inline-start: auto` 撑开；分隔线是[分隔线](../components/separator)组件，不是一段 `border`。
- **一屏里只出现一种间距节奏。** 头部、正文、卡片之间的空隙全部取自同一组间距令牌（`--xh-space-*`），圆角与描边同理；写死的像素只剩这一屏自己的高度与卡片的换行下限。
- **颜色一处都不写死。** 卡片描边、脚注文字、工具栏底色都走[设计令牌](../guide/theme)，切深色模式时整屏一起翻面。
- **正文区自己滚。** 外壳定高，正文区 `overflow: auto`，头、侧栏、脚不随正文滚走。

## 关键交互

- **侧栏折叠改宽度，不改可见性。** 点「菜单」时侧栏换到折叠宽度，侧栏导航跟着收成一列图标，悬停或聚焦图标时旁侧显示名称；节点留在原处，导航的展开状态与滚动位置都保留。布局只管宽度，所以示例把同一个折叠值同时交给布局的 `v-model:sider-collapsed` 与导航的 `collapsed`。
- **导航状态落在叶子上。** [侧栏导航](../components/side-nav)选中的是叶子节点，通往它的展开分支落一层中性面；展开集合与选中值是两份状态，收起「订单」不会把选中丢掉。上下方向键在可见行之间移动，左右方向键收起与展开分支。
- **工具栏只占一个 Tab 位。** 进入工具栏后用方向键在条目之间移动，再按 Tab 就离开整条工具栏。
- **账户菜单只接管展开与键盘。** 触发器是作者写的头像，菜单负责打开、方向键遍历、Esc 关闭与焦点归还；`separatorBefore` 在「退出登录」上方画出分隔。
- **示例底部那行是回显。** 当前导航值与最近一次操作写在 `data-demo-output` 里，方便看清事件是否发出。

## 大型项目里怎么拆

一个应用只该有一份外壳。把布局、侧栏导航与头部收成一个 `AppShell` 组件，页面只往它的正文插槽里放内容，导航数据与当前项由路由决定：

```vue
<!-- AppShell.vue：全站一份外壳，页面只往默认插槽里放正文 -->
<script setup lang="ts">
import type { SideNavNode } from "@xihan-ui/headless";
import {
  XhLayoutContent,
  XhLayoutHeader,
  XhLayoutRoot,
  XhLayoutSider,
  XhLayoutSiderTrigger,
  XhSideNavRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

defineProps<{ nav: SideNavNode[] }>();

// 当前项跟着路由走：父组件把当前路径换算成 value 传进来
const current = defineModel<string | null>("current", { default: null });
const collapsed = ref(false);
</script>

<template>
  <XhLayoutRoot
    v-model:sider-collapsed="collapsed"
    split
    sider-breakpoint="lg"
    sider-presentation="sheet"
  >
    <XhLayoutHeader>
      <XhLayoutSiderTrigger>菜单</XhLayoutSiderTrigger>
      <slot name="header" />
    </XhLayoutHeader>
    <XhLayoutSider>
      <XhSideNavRoot v-model:value="current" :collection="nav" :collapsed="collapsed" />
    </XhLayoutSider>
    <XhLayoutContent>
      <slot />
    </XhLayoutContent>
  </XhLayoutRoot>
</template>
```

- **侧栏导航用标准结构。** 只给 `collection` 不写子节点时，导航按标准结构铺出整棵树（见[collection 是否铺开结构](../guide/anatomy#collection-是否铺开结构)）；示例里手写部件只是为了把结构摊开给你看。
- **折叠态同时交给侧栏导航。** 布局只管侧栏的宽度，导航要不要收成图标栏由它自己的 `collapsed` 决定；两者绑同一个值，折起来才是一列图标而不是被裁掉的半截文字。图标栏要给每条入口配 `icon`。
- **路由接在导航上。** `href` 是你写的，组件不接管跳转；接客户端路由时给 `XhSideNavLink` 加 `asChild`，把路由链接放进去，写法见[侧栏导航的接路由](../components/side-nav#接路由)。
- **头部右侧也收成组件。** 通知徽标与账户菜单通常要读登录信息与未读数，收成 `HeaderActions` 一类组件放进 `header` 插槽，外壳本身不碰业务数据。
- **面包屑由路由表推出。** 每条路由登记标题与父级，面包屑与页头标题从同一份路由元信息生成，避免三处各写一遍。

## 可替换的部分

| 想换什么 | 怎么换 |
| --- | --- |
| 侧栏宽度 | `sider-width`、`sider-collapsed-width` 接任意 CSS 长度；不写时取侧栏令牌 |
| 侧栏放在右边 | `sider-placement="end"`，两列对调 |
| 窄屏行为 | `sider-breakpoint` 在指定断点以下按折叠宽显示；再加 `sider-presentation="sheet"`，窄屏时侧栏移出画外、展开时覆盖在正文之上，点遮罩或按 Esc 收起 |
| 头部与侧栏吸附 | `header-fixed`、`sider-fixed`；滚动容器放在布局根外层 |
| 颜色、圆角、间距 | 换[主题与品牌色](../guide/theme)或覆盖令牌；只改这一副外壳时覆盖布局的组件槽（如 `--xh-layout-header-h`、`--xh-layout-sider-p`） |
| 账户菜单的触发器 | `trigger` 插槽里放什么都行：头像、名字加箭头、一颗按钮 |
| 正文 | 两张卡片是占位，换成[表格](../components/table)、图表或[空状态](../components/empty-state)都不影响外壳 |

## 常见问题

::: details 侧栏折起来后文字被截成半截？
布局折叠只改侧栏宽度，侧栏导航不会自己变成图标栏。把同一个折叠值交给 `XhSideNavRoot` 的 `collapsed`，并给入口配 `icon`，见上面的 `AppShell`。
:::

::: details 侧栏导航右边缘被裁掉一截？
侧栏里放了侧栏导航时，侧栏的内衬缺省归零：导航自带一圈内衬，宽度又与侧栏同取侧栏令牌，再叠一圈内衬就会比侧栏宽出一截。要给侧栏留白时写 `--xh-layout-sider-p`，不要直接给侧栏写 `padding`。
:::

::: details 窄屏时侧栏要做成模态抽屉？
覆盖档（`sheet`）是骨架中的一段，不锁焦点、不把背后的内容标为惰性。需要模态导航时，窄屏改用[抽屉](../components/drawer)装导航。
:::

## 相关

- [布局](../components/layout) · [侧栏导航](../components/side-nav) · [菜单](../components/menu)
- [表单页](./form-page) · [数据页](./data-page)：放进这副外壳正文区的两类页面
- [设计令牌与主题](../guide/theme)
