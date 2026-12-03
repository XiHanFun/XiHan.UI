来源：https://ui.docs.xihanfun.com/guide/styling

# 皮肤与样式分层

`@xihan-ui/styles` 是组件的默认外观：一组纯 CSS 皮肤，按 `data-scope` / `data-part` / `data-state` 选中组件写下的属性，颜色、尺寸、圆角一律取令牌。它不被任何 JS 包依赖，可以按组件引入、整体换成无层版本，也可以整个拿掉自己写。

## 概念

组件的行为与外观分在两处：headless 与适配器只往 DOM 上写结构与状态属性，皮肤只读这些属性画样子。皮肤因此可以单独替换，换一套皮肤不碰任何 JS；反过来，组件不认识皮肤，皮肤里写错的规则也不会改变行为。

皮肤全部放在 CSS [层叠层](/concepts/cascade-layers)里：层序在一处声明，库里所有规则的先后由层决定，使用者的覆盖放进最高的一层，不用和库比特指度。

> 图：五个库层按声明次序从低到高，宿主的无层样式压过全部有层声明；皮肤源文件里的 data-scope 选择器在发布产物里换成同特指度的挂载类

| 选择 | 得到 | 代价 | 建议 |
| --- | --- | --- | --- |
| 全量 `@xihan-ui/styles` | 一行引入，所有组件都有样子 | 用不到的皮肤也下载 | 中后台、组件用得多的应用 |
| 按组件引入 / Vite 插件 | 只带用到的皮肤 | 手引要自己排序、补公共层；插件只支持 Vite | 对首屏体积敏感的站点 |
| 无层版 `index.unlayered.css` | 宿主有无层 reset 时外观不被冲掉 | 规则按特指度与源序竞争，覆盖要写得更具体 | 宿主带全局无层 reset（文档站、老项目） |
| 只引令牌、自己写皮肤 | 外观完全自定 | 每个组件的部件与状态都要自己画 | 已有成熟设计系统，只要行为 |

## 快速开始

```ts
// 应用入口：令牌、层序、reset、公共层与全部皮肤
import "@xihan-ui/styles";
```

改全站外观先改令牌，改一类组件改组件槽，都不用写选择器：

```css
:root {
  --xh-shape-control: var(--xh-radius-lg); /* 全库控件圆角 */
  --xh-button-h: 40px; /* 只改按钮高度 */
}
```

按组件引入、Vite 插件自动注入与无层版的接法见[安装与接入 · 样式的三种接法](../installation#样式的三种接法)。

## 层序

CSS 的级联顺序由 [`@layer`](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@layer) 声明的首次出现顺序决定，与 `@import` 顺序无关。层序声明单独放在一个文件中：

```css
/* layers.css */
@layer xihan.reset, xihan.tokens, xihan.motion, xihan.components, xihan.overrides;
```

| 层 | 内容 |
| --- | --- |
| `xihan.reset` | 库自身的基线，只作用于带 `data-scope` 的节点 |
| `xihan.tokens` | 令牌声明（来自 `@xihan-ui/tokens/tokens.css`） |
| `xihan.motion` | 关键帧动画 |
| `xihan.components` | 组件皮肤与家族配方 |
| `xihan.overrides` | 留给使用者，优先级高于以上全部 |

令牌产物 `tokens.css` 由生成器携带一份逐字相同的层序副本，先引入令牌的项目层序同样成立；两份不允许漂移，由 `check-layer-order` 门禁保证。

按组件引入样式时必须先引入 `layers.css` 或 `tokens.css` 之一，否则层序不成立，级联顺序会退化为引入顺序。

宿主页面里没进任何层的规则压过全部有层声明，与特指度无关。宿主带一条无层的 `button { padding: 0 }` 一类全局 reset 时，库按钮的内衬会被冲掉：这时改用无层版，原因与写法见[安装与接入 · 宿主有无层 reset 时改用无层版](../installation#宿主有无层-reset-时改用无层版)。

::: warning 本站示例使用无层版本
主入口 `index.css` 与 `index.unlayered.css` 都是从同一份源序生成的扁平文件：家族配方在四份公共层之后只内联一次、排在一切组件皮肤之前，各皮肤随后按源序内联并去掉自带的家族 `@import`。文档站引入的是 `index.unlayered.css`（VitePress 自带无层的 `button` 重置）。层壳移除后，本页描述的层序在本站示例中不生效，规则按特异性竞争。层序相关的表现请在自己的项目中引入 `index.css` 后验证。
:::

## 选择器与挂载类

皮肤源文件按 `[data-scope='x'][data-part='y']` 书写，发布产物把其中的 `[data-scope='x']` 换成挂载类 `.xh-scope-x`：浏览器按类名给规则分桶，几千条皮肤规则不再挤进 `data-scope` 一个属性桶。两者特异性相同，适配器渲染的每个角色节点都同时带 `data-scope` 与对应的挂载类。

脱离 JS 层、自己书写标记时，带 `data-scope="x"` 的节点要一并写上 `class="xh-scope-x"`，否则皮肤不命中；覆盖样式照常用部件选择器，`[data-scope='x'][data-part='y']` 与产物里的挂载类同特指度。

每份组件皮肤在自己的 scope 上写一个标记属性（如 toggle 皮肤里的 `--xh-toggle-skin`，值为 1）。开发态的漏引探测读的就是它：页面上出现了某个组件，却取不到它的标记，说明那份 CSS 没引，见[安装与接入 · 开发模式下查漏引](../installation#开发模式下查漏引)。

## reset 只作用于库节点

```css
@layer xihan.reset {
  :where([data-scope]) {
    box-sizing: border-box;
  }

  :where([data-scope])::before,
  :where([data-scope])::after {
    box-sizing: border-box;
  }

  /* 浏览器按标签给的缺省外观，统一在这里收 */
  :where([data-scope]) {
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: none;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    appearance: none;
  }

  :where([data-scope]):where(a, abbr, ins, del, u, s) {
    text-decoration: none;
  }

  :where([data-scope]):where(ul, ol, menu, li, summary) {
    list-style: none;
  }

  /* 媒体元素按块排：行内的图片底下留着一条字降部的缝 */
  :where([data-scope]):where(img, svg, video, canvas):where(:not([hidden])) {
    display: block;
  }

  /* 浏览器塞进表单控件里的自带按钮 */
  :where([data-scope])::-webkit-search-cancel-button {
    display: none;
  }

  :where([data-scope])::-ms-reveal {
    display: none;
  }
}
```

上面是节选，完整的一份另外收掉表格的单元格间距、`fieldset` 的最小宽度，并让定位层在定位完成前不可见。没有全局 reset，不影响宿主页面的任何元素。库也不依赖宿主页面有一份全局 reset：放进一张什么样式都没有的页面，组件就是它该有的样子。

反过来不成立：宿主按标签写的规则会落到库节点上。正文排版最常见，`.article img { margin: 1rem 0 }`、`.prose a { text-decoration: underline }` 一类选择器是 (0,1,1)，有层版本里它无条件压过库（无层声明胜过任何有层声明），无层版本里也压得过特指度为零的 reset 层；皮肤没有另写的那些属性就按宿主的来。图片凭空多出上下外边距，图片裁切的视口比图片高一截、1:1 的圆被拉成椭圆。办法在宿主这一侧：别让正文排版的规则落进放组件的容器。VitePress 给了现成的隔离，容器加 `vp-raw` 类，PostCSS 配置里启用 `postcssIsolateStyles`，主题的正文排版与基础重置就不再命中这个容器；本站的示例舞台就是这样接的。自己写的正文样式同理，用 `:not(:where(.raw, .raw *))` 把放组件的容器排除出去。

库节点的样子只由皮肤与配方决定，不取决于它渲染成什么标签、在哪个浏览器里：按钮的底色、描边、内衬与原生外观，标题的加粗放大，段落与列表的外边距，链接的蓝字与下划线，表单控件被锁死的字体与字色，搜索框自带的清除钮、Edge 密码框自带的显示密码钮，统一在这一层收掉，皮肤不各收各的。用原生控件承载行为的地方（图片裁切的两根滑杆是原生 `range`），样子同样由皮肤自己画。浏览器的自动填充弹层是浏览器自己的界面，样式管不到，要不要让它出现由作者用 `autocomplete` 定；被自动填充的输入框的底色与字色由字段外壳接管。

库里渲染成 `<button>` 的部件（关闭钮、步进钮、图例项、分页条目……）不依赖宿主页面的全局 reset：浏览器给按钮的缺省内衬、边框、外边距与底色在 reset 层清掉，皮肤要哪一项再自己写。作者自己写的 `<button data-xh-part="trigger">` 接线后同样带 `data-scope`，也会被清成无壳的样子，与文档站里看到的一致；触发钮要按钮外观时，把[按钮](../components/button)当作这个部件写进去。

reset 层的每条选择器都由 `:where()` 包住，特指度为 (0,0,0)（伪元素自身的 (0,0,1) 无法再低）。有层版本里这一点无关紧要，层序已经保证皮肤压得住 reset；无层版本 `index.unlayered.css` 只按特指度与源序竞争：reset 紧随令牌、排在一切样式规则之前，特指度最低、源序最先，任何规则都压得过它，连皮肤里故意写成零特指度的规则（字段集与表单的项距）也靠排在后面取胜。家族配方的根规则在产物里由 `[data-scope]` 前缀抬到 (0,2,0)（源文件仍是 `[data-xh-action-control]` 一类的 (0,1,0)），与皮肤选择器同档，并在四份公共层之后、先于全部组件皮肤内联一次：同档只剩源序竞争，皮肤对配方物理属性的直接覆盖只有配方先出现才成立，与有层版本里皮肤高一级即胜等价。代价是无层模式下宿主页面的元素选择器（`div { visibility: hidden }` 这类 (0,0,1)）可以压过 reset，这是无层模式「按特指度竞争」既有取舍的延伸，宿主有这类规则时请自行提高 reset 覆盖的特指度或改用有层版本。

## 组件内滚动

组件内的滚动条形态只有两档，按滚动面的身份固定，不按组件各自决定：

| 档 | 适用面 | 表达 |
| --- | --- | --- |
| 自绘条 | Overlay 家族 positioner 下的 content / list / column，以及定高小列表（Listbox content、Transfer list、时间列、Cascader column） | Scrollbar 组件接线，`type` 默认 `scroll-hover`；厚度浮层 `--xh-scrollbar-thickness-sm`（4px）、页内 `--xh-scrollbar-thickness-md`（6px）；壳上 `--xh-scrollbar-track-bg: transparent` |
| 原生细条 | 页内结构容器（Table、Tree、Transfer 面板、Virtualizer viewport、Dialog / Drawer / FloatingPanel body、Layout sider / content、SideNav popout、Log / MessageFeed 视口、日历年网格、Typography `pre`）与作者自建滚动容器 | reset 层统一给：`scrollbar-width: thin` + `scrollbar-color: var(--xh-fg-scrollbar-thumb) var(--xh-bg-scrollbar-track)` |

滑块色阶两档共用三级：`--xh-fg-scrollbar-thumb` / `-hover` / `-active` 分别是前景色 15% / 25% / 35%。边缘渐隐只在 ScrollArea 的 fade 变体与 Marquee 提供。

原生细条住在 reset 层，选择器是 `:where([data-scope][data-part], [data-xh-scroll], [data-scope='typography'][data-part='prose'] pre)`。库节点自动命中；作者自己的滚动容器加 `data-xh-scroll` 即得同一套细条，不必引任何组件：

```html
<div data-xh-scroll style="max-block-size: 240px; overflow: auto">
  <!-- 长内容 -->
</div>
```

`data-xh-scroll` 只挂样式，不进任何组件契约；它不是 Web Components 的角色声明，角色声明只有 `data-xh-part`。

皮肤不得手写 `scrollbar-width` / `scrollbar-color`（stylelint 判红），要藏原生条（挂了自绘条时）只能写 `scrollbar-width: none`。两条边界属性同样按身份给：`overscroll-behavior: contain` 只给浮层滚动面、模态 body 与粘底视口，页内结构容器保持 `auto`；`scrollbar-gutter: stable` 只给内容高度动态变化的容器（Log、MessageFeed、Dialog / Drawer body），并带 `:not([data-xh-scrollbar])` 守卫：挂了自绘条的容器原生条已是零宽，空道对它没有布局作用。每一处滚动面都登记在 `tooling/scripts/overlay/scroll-surface-registry.json`，由 `check-scrollbar-hosts` 逐面核对。

## 皮肤的写法

选择器只使用 `data-*`，不使用类名。下面是开关按钮（toggle）皮肤的节选：

```css
@layer xihan.components {
  [data-scope='toggle'] {
    --xh-toggle-skin: 1;
  }

  [data-scope='toggle'][data-part='root'] {
    /* 私有槽：组件覆盖槽 → 语气 → 语义令牌，逐级回退 */
    --xh-_toggle-bg-on: var(--xh-toggle-bg-on, var(--xh-_tone, var(--xh-bg-brand)));
    --xh-_toggle-fg-on: var(--xh-toggle-fg-on, var(--xh-_tone-on, var(--xh-fg-on-brand)));

    /* 家族配方画面：公开槽桥接到形态矩阵之前，使用者槽 → 矩阵（data-xh-action-variant）→ 家族缺省 */
    --xh-action-bg-rest: var(--xh-toggle-bg, var(--xh-_action-variant-bg-rest));
    --xh-action-fg-rest: var(--xh-toggle-fg, var(--xh-_action-variant-fg-rest));
    --xh-action-radius: var(--xh-toggle-radius, var(--xh-shape-control));
  }

  /* 状态只改槽，不重写整条规则 */
  [data-scope='toggle'][data-part='root']:not([data-variant='solid'])[data-state='on'] {
    --xh-action-bg-rest: var(--xh-_toggle-bg-on);
    --xh-action-fg-rest: var(--xh-_toggle-fg-on);
  }
}
```

画面本身（尺寸、描边、底色、悬停与按下的阶梯、禁用）不在这份皮肤里，由家族配方 Action Control 统一画：按钮、开关按钮、分段控件这一类可按的东西长得一样，是因为它们共用一份配方，皮肤只把自己的槽接到配方的 `--xh-action-*` 上。配方住在 `@xihan-ui/styles/<名字>.css`（`action-control`、`field-chrome`、`collection-item`、`material`、`glyph` 等），单份皮肤文件头 `@import` 自己用到的配方，全量入口只内联一次。

三层变量各司其职：

| 形式 | 名称 | 由谁设置 |
| --- | --- | --- |
| 组件覆盖槽 | `--xh-button-bg` | 使用者：修改该组件的背景 |
| 语义令牌 | `--xh-bg-subtle` | 令牌产物：修改后影响全库 |
| 皮肤私有槽 | `--xh-_toggle-bg-on` | 皮肤内部：状态只改它，规则不重复 |

带下划线前缀的私有槽不是公开接口，不在外部设置。每个组件有哪些覆盖槽列在组件页的「CSS 变量」里；机读清单是 `@xihan-ui/styles/components.tokens.json`，TypeScript 侧的槽名类型从 `@xihan-ui/styles/component-tokens` 取。

## 覆盖样式的三种粒度

```css
/* 改语义令牌：影响所有直接消费它的规则 */
:root {
  --xh-shape-control: var(--xh-radius-lg);
}

/* 改组件覆盖槽：只影响这一类组件 */
:root {
  --xh-button-h: 40px;
  --xh-dialog-max-w: 40rem;
}

/* 直接写规则：放进 overrides 层 */
@layer xihan.overrides {
  [data-scope='button'][data-part='root'] {
    text-transform: uppercase;
  }
}
```

| 粒度 | 影响面 | 跟着明暗、密度、对比度变吗 | 适合 |
| --- | --- | --- | --- |
| 语义令牌 | 全库 | 跟着变（要按档分别写） | 品牌规范与缺省外观不同 |
| 组件覆盖槽 | 一类组件 | 槽里写的是令牌就跟着变 | 个别组件尺寸、颜色与规范不同 |
| overrides 层里写规则 | 选中的那些节点 | 写死的值不变 | 槽覆盖不到的属性（文字变换、布局） |

优先使用前两种。直接写死的规则会绕开令牌体系，深色模式与密度切换随之失效。覆盖槽也可以写在某个容器上，只影响这个容器里的组件：

```css
.toolbar {
  --xh-button-h: 28px;
}
```

## 输入类控件的缺省宽度与最小宽度

下拉、日期、文本框等单行字段不传尺寸时一律同宽：根上带 `inline-size: var(--xh-control-w)`，默认值 `16rem`（约 256px），宽度不随内容走：选中一条很长的选项，触发器不会跟着变宽，文字在盒内截断。放进表单字段（Field）时字段在根上把 `--xh-control-w` 设为 `100%`，控件随之铺满字段宽、跟着表单的列走；横排一行流（`layout="inline"`）的表单里字段按内容收，那一档的字段仍取表单根上的缺省宽。单独摆放时要改宽度就改槽：

```css
/* 全局：所有字段一起改 */
:root {
  --xh-control-w: 20rem;
}

/* 单类：只改下拉，其余不变 */
:root {
  --xh-select-control-w: 20rem;
}
```

22 份皮肤消费缺省宽令牌（含表单在横排一行流里把它交还字段的那一处）。日期范围选择器是登记过的例外：起止两组按日的段位、分隔符与日历钮排在一行，内容本身就比 16rem 宽，钉成缺省宽会裁掉终点的段位，所以它缺省按内容撑开、只拿缺省宽作地板（按年、按月时不比别的字段窄），`--xh-date-range-picker-control-w` 仍可钉宽。分格输入的宽由格数与格宽决定，对话输入条铺满宿主，表单字段（Field）自己的 control 部件铺满表单列：这三类不吃缺省宽。字段里只想让某一件不铺满时，在它身上写单类槽 `--xh-<组件>-control-w`，单类槽压过字段给的 `100%`。

缺省宽之外还有一条底线 `min-inline-size: var(--xh-control-min-w)`，默认值 `12rem`（约 192px）。字段放进 flex 或 grid 中会被压缩，压缩到只剩箭头时无法使用，底线挡住这一步；容器比底线还窄时整件收成容器那么宽，不越出去。

23 份皮肤消费这条令牌（其中 file-upload 用它作为条目内文件名的下限，不是控件宽度）。窄栏场景（两列表单、抽屉内的设置项、表格上方的筛选行）要让字段收得更小时放开它：

```css
/* 全局：所有消费这条令牌的控件一起改 */
:root {
  --xh-control-min-w: 0;
}

/* 单类：只改下拉，其余不变 */
:root {
  --xh-select-control-min-w: 8rem;
}
```

槽名是 `--xh-<组件名>-control-w` 与 `--xh-<组件名>-control-min-w`；`mention` 的盒是输入框自己，两条槽叫 `--xh-mention-input-w` 与 `--xh-mention-input-min-w`。完整列表见各组件页的「CSS 变量」。

## 在自定义节点上使用语气

语气轴（`data-tone`）不限于库内组件。在自定义节点上写 `data-tone`，该节点内即可取到整族颜色：brand、neutral、info、success、warning、danger 六族，深浅两态、切换品牌色后的取值都随之变化：

```css
.my-status-card {
  background: var(--xh-tone-subtle);
  border: 1px solid var(--xh-tone-border);
  color: var(--xh-tone-fg);
}
```

```html
<div class="my-status-card" data-tone="danger">…</div>
```

| 令牌 | 含义 |
| --- | --- |
| `--xh-tone-solid` | 实心底 |
| `--xh-tone-solid-hover` / `--xh-tone-solid-active` | 实心底的悬停与按下 |
| `--xh-tone-on` | 实心底上的前景色 |
| `--xh-tone-subtle` | 淡底 |
| `--xh-tone-subtle-hover` / `--xh-tone-subtle-active` | 淡底的悬停与按下 |
| `--xh-tone-fg` | 普通背景上表达该语气的文字色 |
| `--xh-tone-border` | 描边 |
| `--xh-tone-border-control` | 可操作区的边界，对面 3:1 |
| `--xh-tone-soft` | 色条、指示条等装饰性强调，对画布 3:1 |
| `--xh-tone-disabled` | 选中又禁用的语气面：实心底往承载面兑一半 |

这一族只在写了 `data-tone` 的节点及其后代内有取值；`data-tone` 是它们的开关，不是可选修饰。

对比度已按 WCAG 逐族验证：实心底与 `--xh-tone-on`、淡底三态与 `--xh-tone-fg` 都是 4.5:1，两条非文字档是 3:1。自定义配色时，文字与底色按上表成对取用，不把 `--xh-tone-fg` 放在 `--xh-tone-solid` 上。

## 语气不跨组件继承

库内有 `tone` 的组件，自己写了就用自己的，没写就用组件自己的缺省语气，不接外层容器的：没写 `tone` 的 Button 放进 `tone="danger"` 的 Alert，或放进一个写了 `data-tone="danger"` 的自定义节点，仍是缺省的品牌色；没写 `tone` 的 Tooltip 从这样的容器里打开，仍是缺省的浮层面。

组把语气交给子组件，是组件显式下发的：ButtonGroup 写到没写 `tone` 的段上，TagGroup、TagsInput 与选择器写到值标签上，Menu 写到子菜单上；子组件自己写了 `tone` 的，以子组件为准。CheckboxGroup、RadioGroup、ToggleGroup、Tabs 这类组的条目是组自己的部件，跟着组的语气走，条目外面再包一层布局组件（Flex、Grid、ScrollArea 等没有 `tone` 的组件）也不影响。

上一节的 `--xh-tone-*` 只给自定义节点用，照旧按继承取：自定义节点取到的是最近一个写了 `data-tone` 的祖先那一族。

## 聚焦环

键盘焦点的环由公共皮肤 `focus.css` 统一绘制，组件不需要自行编写：

```css
[data-scope][data-part]:focus-visible {
  outline: var(--xh-ring-width) solid var(--xh-_ring-color, var(--xh-ring-focus));
  outline-offset: var(--xh-ring-offset);
}

:where([data-scope][data-part]:focus-visible) {
  box-shadow: inset 0 0 0 calc(var(--xh-ring-width) + var(--xh-ring-gap-width) - var(--xh-_ring-border, 0px)) var(--xh-_ring-gap, transparent);
}
```

环 2px、偏移负一个环宽，画在元素自己的盒内，外沿与边框外沿重合：不出盒，放进任何裁切容器里都完整，应用侧不必给它留位。环不随语气变化，即时出现、不进过渡。

环外侧贴着承载面，实心面上也使用库环，不换环色；面是实心或任意颜色的档在环内侧衬一道 1px 底色间隔线，环两侧都是底色。皮肤在实心档打开它，带边框的部件同时写上边框宽，线才落在环的正内侧：

```css
[data-scope='transfer'][data-part='item-checkbox'][data-state='checked']:not([data-disabled]) {
  --xh-_ring-gap: var(--xh-ring-gap);
  --xh-_ring-border: var(--xh-stroke-thin);
}
```

间隔线这条规则零特指度：部件自己写了 `box-shadow`（浮层面板的投影、卡片的抬起影）时由部件自己胜出。实心又带投影的部件在自己的聚焦规则里把间隔线接进去：

```css
[data-scope='tag'][data-part='root']:focus-visible:not([data-disabled]) {
  box-shadow: inset 0 0 0 calc(var(--xh-ring-width) + var(--xh-ring-gap-width) - var(--xh-stroke-thin)) var(--xh-_ring-gap, transparent);
}
```

Action Control 家族在打了 `data-xh-ink-surface` 的实心面上自动打开间隔线。`--xh-_ring-gap` 与 `--xh-_ring-border` 登记为不继承，只作用于写它的节点：实心面里的后代自己落焦时不衬线（它们由墨色域把环换成墨色）。

焦点由别处绘制时关环，并在门禁的 `ringless` 中登记由谁绘制：

```css
[data-scope='menu'][data-part='content']:focus-visible {
  outline: none;
}
```

改环色按求值判定：`--xh-_ring-color`、`outline-color`、键盘聚焦规则中的 `outline` 简写，值只能解到库环两支（`--xh-ring-focus`、`--xh-ring-invalid`），可以经组件覆盖槽或本份皮肤的私有槽转一道；`currentColor`、前景色与底色令牌、`transparent` 都判红。`--xh-_ring-gap` 只能赋 `var(--xh-ring-gap)`。`@media` 只有打印、高对比、减弱动效、粗指针、断点这几种真实媒体条件才算条件块，块里的系统色不受这条约束。库环令牌与它们解析链上经过的名称（如 `--xh-color-brand-600`）在皮肤内一律不允许赋值。焦点环为什么这样画见[无障碍与键盘规格 · 焦点可见](./a11y#焦点可见)。

## 品牌色与对比度

切换品牌色要替换整套原语梯度 `--xh-color-brand-50…950`，不是只改 `--xh-bg-brand`；预设品牌、`registerBrand` 注册自定义品牌与半透明颜色的对比度计算见[设计令牌与主题 · 切换品牌色](./theme#切换品牌色)。

## 动画与进出场

进出场动画挂在 `data-state` 上：

```css
[data-scope='dialog'][data-part='backdrop'][data-state='open'] {
  animation: xh-fade-in var(--xh-motion-duration-enter) var(--xh-motion-ease-enter);
}

[data-scope='dialog'][data-part='backdrop'][data-state='closed'] {
  animation: xh-fade-out var(--xh-motion-duration-exit) var(--xh-motion-ease-exit);
}
```

关闭时 DOM 不会立即消失：[进出场原语](./behavior#进出场)会等待动画结束（或超时）后才允许卸载，因此 `[data-state='closed']` 的动画可以完整播放。

跨皮肤共用的关键帧只定义一次，住在 `family/motion.css`，子入口是 `@xihan-ui/styles/motion.css`：弹层进出场 `xh-overlay-pop-in` / `xh-pop-out`，页内浮现的小件与标签行加入 `xh-pop-in`，面板 `xh-sheet-in / out`，整幅滑入 `xh-slide-in / out`，淡变与页内显现 `xh-fade-in / out`、`xh-rise-in`、`xh-drop-in`，列表条目 `xh-item-in`，披露 `xh-disclosure-expand / collapse`，循环 `xh-spin`、`xh-shimmer`，倒计时 `xh-countdown`。引用它们的皮肤各自 `@import` 这份文件，所以单独引入某一份皮肤时关键帧仍会到场，全量入口按物理文件去重。同一段动画全库只有一个名字；只属于一个组件的关键帧（`xh-notification-stack-in`、`xh-skeleton-pulse` 一类）仍写在各自皮肤里。

要替换某段动画，在 `xihan.overrides` 层重定义同名关键帧即可，不必逐皮肤覆盖。共享关键帧的重定义会作用到所有引用它的组件；只想换一个组件时，改写该组件部件上的 `animation-name`，指向自己定义的关键帧。

## 升级前的形态

自定义元素在 JS 到达之前不会升级，这段时间 `data-scope` / `data-part` 尚未写入，浮层的内容会以裸文本出现在页面流中，被搜索引擎与读屏视为正文。SSR / SSG 直出时这段窗口尤其长。

`@xihan-ui/styles/not-defined.css` 处理这种情况，按作者写的 `data-xh-part` 选中（升级前唯一存在的标记），文件名取自它选中的 `:not(:defined)`：

```css
@layer xihan.components {
  :where(xh-dialog, xh-popover, xh-select /* … */):not(:defined)
    :where([data-xh-part='backdrop'], [data-xh-part='content'],
           [data-xh-part='positioner'], [data-xh-part='viewport']) {
    display: none;
  }
}
```

全量入口已经带着它；按组件引入时单独引入。元素名单与真实的元素由门禁 `check-not-defined-guard` 双向核对。

## 门禁

皮肤由 `tokens`、`skin`、`visual`、`motion` 等模块的门禁约束：令牌引用写错、同值字面量没立语义令牌、禁用态叠了 `opacity`、部件退役后留下死规则，都会在这里报红。每个模块管什么、怎么只跑其中一块见[结构门禁](./testing#结构门禁)。常规 CSS 规范另由 stylelint 检查，其中一条是皮肤不得手写 `scrollbar-width`（`none` 除外）与 `scrollbar-color`。

## 大型项目建议

- **按需注入交给插件**：Vite 项目用 `@xihan-ui/styles/vite` 的 `XiHanUIStyles()`，按源码里写到的组件注入皮肤，组件内部借用的组件一并补上；不用 Vite 时手引单皮肤，开发态开漏引探测。
- **主题样式表只有一份**：全站对令牌与组件槽的改写集中在一份 `theme.css` 里，按 `:root`、`[data-theme='dark']`、`[data-density='compact']` 分块写，业务代码里不散落覆盖。
- **业务样式不选库节点**：业务组件的布局写在自己的类名上，需要改库组件外观时改槽；`[data-scope][data-part]` 规则只写进 `xihan.overrides`，并在评审里当作例外看待。
- **正文与组件隔离**：带富文本、Markdown 渲染的页面，正文排版规则用容器排除放组件的区域，避免 `.prose img`、`.prose button` 落到库节点上。
- **审查要连环境轴一起看**：改皮肤或令牌后，在亮色、暗色、紧凑密度、RTL、强制色、减弱动效与打印下各看一遍；[主题设计器](/design/theme-designer)可以在浏览器里切这些档。

## 扩展与二次开发

### 包一层组件改默认外观

只想让业务里的按钮默认更高、更圆，不必改皮肤：在业务包一层组件，根上带一个类名，样式只改槽：

```css
.app-primary-button {
  --xh-button-h: 40px;
  --xh-button-radius: var(--xh-shape-pill);
}
```

这样库升级后皮肤的改进照样生效，业务只维护几个槽值。

### 替换一份组件皮肤

某个组件的外观与库差别很大时，按组件引入时不引这份皮肤，自己写一份同 scope 的皮肤放进 `xihan.components` 层，选择器照抄组件页「组件结构」里的部件名与状态属性。自己的皮肤里也在 scope 上写那个值为 1 的标记属性（`--xh-<组件>-skin`），漏引探测就不会误报。

### 完全自定义皮肤

移除 `@xihan-ui/styles`，只保留令牌（或连令牌一起移除），组件行为不受影响。需要了解的全部接口是：

1. `data-scope` + `data-part`：结构标识，见[组件参考](../components/)中每个组件的解剖；
2. `data-state` / `data-disabled` / `data-readonly` / `data-invalid` / `data-orientation` / `data-highlighted` / `data-placement`：状态钩子；
3. 组件自身的语义属性，如 `data-variant`、`data-position`。

几条贯穿全库的取值约定，写全局规则时可以依赖：

- 开合一律编码为 `data-state='open'|'closed'`，与元素上的 `aria-expanded` 同步。
- `role='option'` 的条目一律编码为 `data-state='checked'|'unchecked'`，与 `aria-selected` 同步，条目上不发出 `data-selected`。
- `data-selected` 只用于结构性选中：树节点、表格行等既非 option、选中态又与展开 / 高亮各自独立的角色。
- 布尔状态为真时属性存在且值为空串，为假时属性缺席，因此选择器写 `[data-disabled]` 即可，不必写 `[data-disabled='true']`。

`data-xh-*` 前缀的属性多数是内部标记（层栈、集合项、焦点哨兵、家族配方的开关），不承诺稳定，不要选择它们。写给作者用的只有本站明文说明过的几个：Web Components 的角色声明 `data-xh-part`、滚动容器 `data-xh-scroll`、液态材质的下层声明 `data-xh-backdrop`、图表的 `data-xh-chart-palette` 与 `data-xh-chart-patterns`。

## 常见问题

**组件看起来是裸的，没有样式？** 按组件引入时漏引了这份皮肤，或漏引了 `layers.css` / `tokens.css`。开发态开漏引探测，控制台会报 `styles.missing-skin` 并给出补法。

**按钮的内衬、底色被冲掉了？** 宿主有一条无层的全局 reset，压过了全部有层声明。改引 `index.unlayered.css`。

**我在 overrides 层写的规则不生效？** 层的先后由层序决定，与这份样式表引在库样式前后无关；规则写进了 `@layer xihan.overrides { … }` 却没生效，多半是选择器没命中，对照组件页「组件结构」核对 scope 与部件名。用的是无层版时没有层序，按特指度比。

**正文里的图片多了外边距、链接带下划线？** 宿主的正文排版规则落到了库节点上，见上文「reset 只作用于库节点」的隔离写法。

## 延伸阅读

- [CSS 层叠层](/concepts/cascade-layers)、[主题与皮肤](/concepts/theming)：概念讲解
- [设计令牌与主题](./theme)：令牌的两层、视觉环境控制器、品牌色与材质接线
- [解剖与部件契约](./anatomy)：`data-scope` / `data-part` 的约定
- [安装与接入](../installation#样式的三种接法)：全量、按组件与插件三种接法
- [MDN：@layer](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@layer)、[MDN：:where()](https://developer.mozilla.org/zh-CN/docs/Web/CSS/:where)
