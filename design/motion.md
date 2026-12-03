来源：https://ui.docs.xihanfun.com/design/motion

# 动效

动效只做四件事：确认操作、交代去向、提示进行中与变化，以及在极少数情况下引导注意。全库动效归为下面的角色，组件只选择角色，不自定时长、缓动与幅度；时长、曲线与幅度全部是令牌（令牌的分层见[设计令牌](/concepts/design-tokens)），关键帧集中在 `family/motion.css`，皮肤只引用。

> 图：时长只有两档基调：换色 150ms、几何 200ms，整幅位移 320ms，数据与注意类由基调乘出；减弱动效下几何类收到 1ms，换色淡变保留

## 角色

**规则**：组件只说「这是哪一种动效」，时长、缓动与幅度由角色决定。时长只有两档基调：换色 150ms（`micro`、`press`、`exit` 都引 `--xh-duration-fast`），几何 200ms（`enter`、`move`、`nudge`、`release`、`expand`、`collapse` 都引 `--xh-duration-normal`）；`slide`（320ms）与循环、数据、注意、氛围类另计。同值的几支仍按角色分开写，主题可以只调其中一支。

**为什么**：每个组件自选时长，同一页上的东西就会以五六种节奏动；按角色取，同一类变化一定同步。把换色与几何分成两档，是因为减弱动效时两者的去留不同：换色保留为淡变，几何瞬时完成，角色一定下来，降级就自动正确。

**取舍**：角色表之外的动效（比如营销页里的大幅入场）不进组件皮肤，走 [`@xihan-ui/animations`](/guide/animations) 的表现性配方。代价是组件本身的动效偏克制，想要更花哨的入场要在外层另加。

**在代码里**：`check-motion-role` 核皮肤的过渡只走角色令牌与长名属性，`check-motion-easing` 核缓动，`check-motion-source` 核 JS 侧常量与令牌对账，`check-reduced-motion-channel` 核减弱动效的通道。

| 角色 | 用途 | 可动属性 | 时长 / 缓动 | 减弱动效 |
| --- | --- | --- | --- | --- |
| 按压 | 确认按下 | `scale` + 换面 | `press` / `press`，`release` / `release` | 只换面 |
| 状态 | hover、选中、焦点、校验的换色；liquid 档的交互光 | 颜色、描边色、阴影、`opacity`；交互光只动描边上的渐变位置 | `micro` / `enter`；交互光 `glint` / `enter` | 保留淡变；交互光不播 |
| 切换 | 开关滑块、单选圆点、勾选标记 | `translate`、`scale`；勾选标记另动 `clip-path`（描线）与 `mask-size`（全选 / 半选换形） | `nudge` / `continuous`（勾选标记的缓动取 `enter`，取消时倒擦走 `exit` / `exit`）；短边不超过 32px 的缩放可用 `settle` | 瞬时；勾选标记只剩淡变 |
| 指示 | 选中指示器在项之间移动 | `translate`；尺寸为登记例外 | `move` / `continuous`；liquid 档用双沿弹簧 `lead` / `trail` | 瞬时 |
| 披露 | 内容展开收起 | `grid-template-rows`、内缩、`opacity`；指示器 `rotate` | `expand` / `disclosure`；`collapse` / `disclosure` | 瞬时 |
| 出现 | 挂载与卸载 | `opacity`、小幅 `translate` / `scale` | `enter` / `enter` 或 `enter-strong`；`exit` / `exit` | 淡变 |
| 列表 | 加入、移除、重排、错开 | 同出现；重排用 `translate` | 同出现；重排 `move` / `continuous` | 淡变，无错开 |
| 导航 | 整幅位移：抽屉、覆盖式侧栏、走马灯翻页、平滑滚动 | `translate`、滚动位置 | 进 `slide` / `slide`；出 `exit` / `exit` | 抽屉类淡变，其余瞬时 |
| 数值 | 进度、计数、倒计时 | `translate`、`clip-path`、文本 | `move` / `continuous` | 瞬时；倒计时按秒分段 |
| 手势 | 拖拽跟手、松手归位、快甩、越界回弹 | `translate`、`scale` | 跟手无过渡；松手用弹簧并交接松手速度：归位与快甩 `smooth`、越界回弹 `stiff` | 瞬时归位 |
| 循环 | 转圈、微光、光标、不定进度、呼吸 | `rotate`、`background-position`、`opacity`、`translate`；呼吸只动 `opacity` 与 `scale` | 循环周期 / `loop`；呼吸 `loop-breathe` / `breathe` | 停止并显示静态替代 |
| 注意 | 抖动、脉冲强调 | — | 只在 [`@xihan-ui/animations`](/guide/animations) 中使用：`attention`，摆幅取 `--xh-motion-distance-md` | 不播放 |
| 数据 | 图表入场、更新、退出 | 几何参数、`stroke-dashoffset`、`opacity` | 入场 `reveal` / `enter`，描线 `reveal` / `continuous`；更新与删除 `morph` / `continuous`；缩放换窗 `move` / `continuous`；淡入 `enter` | 几何瞬时，淡变保留 |
| 氛围 | 动态背景、跑马灯 | 着色器时间轴、`translate` | 由速度决定 | 冻结或停止 |

表中时长省略前缀 `--xh-motion-duration-`，缓动省略前缀 `--xh-motion-ease-`；弹簧名是 `@xihan-ui/motion` 的预设，参数由令牌生成。

- 带位移、缩放、旋转或尺寸变化的动画不用 `micro`、`enter`、`exit` 三支时长：这三支在减弱动效下保留为淡变。例外是进出场（出现、列表加入与移除、整幅滑出）：其中的位移与缩放只取幅度令牌，减弱动效下归零，剩下的只有淡变，所以照常取 `enter` / `exit`。
- `move` 与 `nudge` 的分界：跨位置的换位与尺寸变化（指示器滑移、进度增长、堆叠重排、视口长高）取 `move`；原地的小幅几何变化（开关滑块、勾选标记、展开箭头）与跟手的让位、查看器缩放平移取 `nudge`。
- 勾选标记只有一份实现（`family/check-mark.css`，Checkbox、CheckboxGroup、Transfer、Table、GridList、QuestionFlow 多选，以及 Tree、TreeSelect、Listbox、Cascader 的多选共用），标记常驻、不按状态生成或撤掉：勾上从左往右描出，先露短边再露长边，同时淡入；取消倒擦回去并淡出；全选与半选之间，勾与横杠两层遮罩以中心为原点交叉缩放。进出未选态时形状切换延后一个 `micro`，半选淡出途中不会闪出一枚勾。勾的字形不随书写方向镜像，RTL 下同样从左往右描；减弱动效下不描线、不换形，只剩淡变。
- 屏内换位与尺寸变化（占位式侧栏折叠、分栏折叠、标签带滚动）归 `move`，不归导航：导航只管以视口尺度移动的整幅位移。通知从边缘推入是出现，取 `enter` / `exit`。
- 焦点环即时出现、即时撤下，不淡入：键盘用户要焦点当场落位；字段的描边与底色换色照常淡变。
- 日历翻月与视图切换不做方向动画：横移途中读格会读错，方向由标题的年月交代；新的一页网格原地淡入（`enter`），区间并排的两面一起淡入。
- Menubar 在同一条里的两张之间换，瞬时换张，与操作系统的菜单栏一致；NavigationMenu 换张时旧的一张当场撤下、新的一张原地淡入，共享外壳留在原处、尺寸补到新的一张（`move` / `continuous`）。两者都只有首开进场、末收退场。
- Slider 按下时点到轨道上的那一跳、键盘与程序改值，拇指与区间从旧位置补到新位置（`move` / `continuous`）；按住之后一挪动就跟手，不带过渡。
- GraphChart 按 `+` / `-` / `0` 缩放与回到原样时视图从此刻补到目标（`move` / `continuous`）：缩放走几何插值、平移按缩放线性走，绕绘图区中心缩放时中心那一点全程不动；滚轮与拖动跟手，当场落定。
- 滑动指示器（Anchor、NavigationMenu）没有可指的项时（锚点滚出全部区块、导航菜单收起面板）先在原处淡出、播完才藏起；之前落过位、又有了可指的项时原地淡入，首次落位直接呈现。
- Tour 展开着换步时，气泡里的标题与说明原地淡入，随气泡一起滑到新位置。
- MarkdownStream 的流式光标挂在外壳上（外壳的 `::after`），整段流式期间是同一个：出字后贴在正文最后一个字后面，块定稿、换到下一块时跟着走、不重播进场；流结束时在最后一个字后面原地淡出（`exit`），播完才藏起。

## 令牌

### 时长

<XhTokenTable
  :names="['--xh-motion-duration-micro', '--xh-motion-duration-enter', '--xh-motion-duration-exit', '--xh-motion-duration-move', '--xh-motion-duration-expand', '--xh-motion-duration-collapse', '--xh-motion-duration-slide', '--xh-motion-duration-nudge', '--xh-motion-duration-press', '--xh-motion-duration-release', '--xh-motion-duration-attention', '--xh-motion-duration-glint', '--xh-motion-duration-reveal', '--xh-motion-duration-morph', '--xh-motion-stagger-step']"
  resolve
  :modes="['reduce']"
  :notes="{
    '--xh-motion-duration-micro': '状态',
    '--xh-motion-duration-enter': '出现、列表加入',
    '--xh-motion-duration-exit': '出现、列表移除、导航出',
    '--xh-motion-duration-move': '指示、列表重排、数值',
    '--xh-motion-duration-expand': '披露展开',
    '--xh-motion-duration-collapse': '披露收起',
    '--xh-motion-duration-slide': '导航进',
    '--xh-motion-duration-nudge': '切换、跟手让位',
    '--xh-motion-duration-press': '按压：按下',
    '--xh-motion-duration-release': '按压：释放',
    '--xh-motion-duration-attention': '注意；减弱动效下预设不播',
    '--xh-motion-duration-glint': 'liquid 档的交互光扫过一次：Button solid 与可交互 Card 悬停',
    '--xh-motion-duration-reveal': '数据首次出现',
    '--xh-motion-duration-morph': '数据更新',
    '--xh-motion-stagger-step': '错开步长',
  }"
/>

几何类在减弱动效下取 1ms 而不是 0：动画名照常变化、`animationend` 照常派发，进出场的时序不分叉。

循环周期不降级，减弱动效下由皮肤停掉动画、换成静态替代：

<XhTokenTable
  :names="['--xh-motion-loop-spin', '--xh-motion-loop-caret', '--xh-motion-loop-shimmer', '--xh-motion-loop-breathe']"
  :notes="{
    '--xh-motion-loop-spin': '旋转指示器转一圈',
    '--xh-motion-loop-caret': '文本光标闪一次',
    '--xh-motion-loop-shimmer': '骨架屏与在跑文字的微光扫过一遍',
    '--xh-motion-loop-breathe': '进行中状态点的一次呼吸',
  }"
/>

### 缓动

<XhTokenTable
  :names="['--xh-motion-ease-continuous', '--xh-motion-ease-loop', '--xh-motion-ease-enter', '--xh-motion-ease-enter-strong', '--xh-motion-ease-exit', '--xh-motion-ease-disclosure', '--xh-motion-ease-slide', '--xh-motion-ease-sweep', '--xh-motion-ease-press', '--xh-motion-ease-release', '--xh-motion-ease-settle', '--xh-motion-ease-breathe', '--xh-motion-ease-emphasis']"
  :notes="{
    '--xh-motion-ease-continuous': '在屏内被推到新位置：指示器、重排、数值',
    '--xh-motion-ease-loop': '匀速的无限循环',
    '--xh-motion-ease-enter': '淡入与换色',
    '--xh-motion-ease-enter-strong': '带位移的入场、原地形变',
    '--xh-motion-ease-exit': '退场',
    '--xh-motion-ease-disclosure': '面级内容的展开与收起，正文与指示器同用',
    '--xh-motion-ease-slide': '整幅位移：抽屉推入、轮播换页',
    '--xh-motion-ease-sweep': '往返型循环的折返',
    '--xh-motion-ease-press': '按压时间线：按下',
    '--xh-motion-ease-release': '按压时间线：释放',
    '--xh-motion-ease-settle': '短边不超过 32px 的小件过冲落位',
    '--xh-motion-ease-breathe': '呼吸',
    '--xh-motion-ease-emphasis': '@xihan-ui/animations 的表现性进场，组件皮肤不用',
  }"
/>

缓动不降级：曲线形状不引起前庭不适，减弱动效靠时长与幅度收敛。原语：

<XhTokenTable
  :names="['--xh-ease-standard', '--xh-ease-in', '--xh-ease-out', '--xh-ease-out-strong', '--xh-ease-out-fluid', '--xh-ease-in-out', '--xh-ease-out-back', '--xh-ease-sine-in-out', '--xh-ease-emphasized']"
/>

### 幅度

<XhTokenTable
  :names="['--xh-motion-distance-sm', '--xh-motion-distance-md', '--xh-motion-distance-lg', '--xh-motion-travel', '--xh-motion-travel-opacity', '--xh-motion-scale-enter', '--xh-motion-scale-exit', '--xh-motion-scale-press', '--xh-motion-scale-drag', '--xh-motion-scale-emphasis', '--xh-motion-scale-stack', '--xh-motion-scale-squash', '--xh-motion-scale-breathe', '--xh-motion-scale-halo']"
  resolve
  :modes="['reduce']"
  :notes="{
    '--xh-motion-distance-sm': '浮层滑入、面板与列表条目入场',
    '--xh-motion-distance-md': '浮层滑入、面板与列表条目入场',
    '--xh-motion-distance-lg': '@xihan-ui/animations 的表现性进场',
    '--xh-motion-travel': '整幅位移：抽屉、叠放的通知',
    '--xh-motion-travel-opacity': '整幅位移两端的不透明度：减弱动效下位移归零，改由淡变表达',
    '--xh-motion-scale-enter': '出现：进场起点',
    '--xh-motion-scale-exit': '出现：退场终点',
    '--xh-motion-scale-press': '按压：缺省只换面不缩放；主题把它写回 0.97 即恢复按下回弹',
    '--xh-motion-scale-drag': '拖起时的放大比例；库内组件拖起时不缩放，留给自定义拖拽',
    '--xh-motion-scale-emphasis': 'Rating 的星在悬停与键盘聚焦时放大',
    '--xh-motion-scale-stack': '通知叠放（轻提示预设的缺省）每往后一层的收拢比例',
    '--xh-motion-scale-squash': 'liquid 档指示器拉长时另一向的压扁下限',
    '--xh-motion-scale-breathe': '呼吸的吸气最小值',
    '--xh-motion-scale-halo': '呼吸的光环外扩',
  }"
/>

组件不自设缩放与位移的字面量。JS 侧 `@xihan-ui/motion` 的 `motionDurations`、`motionEasings`、`motionDistances`、`motionStaggerStep` 与弹簧预设和令牌逐条对账（门禁 `check-motion-source`）；读得到计算样式时以 `readMotion(el)` 为准，作者对组件槽的覆盖与容器上的 `data-motion` 同时生效。

## 编排

- **进出不对称**：进场比退场长一档（`enter` 200ms、`exit` 150ms），进场减速、退场加速；退场是让路。
- **方向**：从哪来回哪去——锚定浮层从锚点一侧滑出，抽屉从所在边推入，通知从视口边缘进出；RTL 下横向位移随书写方向翻转。
- **错开**：只对同一批到达的条目按到达顺序计数，步长 `--xh-motion-stagger-step`，前 5 个依次错开，之后的与第 5 个同时出现（`STAGGER_CAP`）；不按 DOM 位置（`nth-child`）计数。每次都是同一批一起露面的（浮动按钮列表、级联列、问答选项）位次就是到达顺序。
- **分层**：遮罩与面板同时开始、同时退场，在最长的那个结束后卸载；面板内列表的错开从面板进场开始计时。
- **首帧不播进场**：初始渲染时已存在的内容（默认展开的披露、默认打开的浮层、历史消息、初始列表）直接呈现，只有用户操作或新数据带来的出现才播进场。Headless 以 `data-instant` 标记这类内容，皮肤把进场写在 `:not([data-instant])` 下；标记挂在条目上，只有它自己变了才撤，撤掉祖先上的标记会让下面所有静止的元素同时重播进场。
- **打断与反转**：退场中途重新打开时取消退场，从当前透明度继续进场，不先跳回不可见；换位中途再换，从当前位置接着走。
- **焦点与事件**：进场开始即移入焦点，退场开始即归还；退场中的节点不可命中、不接收键盘；业务回调不等待动画。
- **不闪**：任意一秒内明暗交替不超过三次（WCAG 2.3.1）。皮肤里的 CSS 动画由门禁 `check-attention-flash` 核，`@xihan-ui/animations` 的配方在播放入口按同一套数法校验。

## 按压触感

定尺的独立动作控件（按钮、把手、方框、星、日历格、色块、排序钮）投影 Action Control 配方，按下与释放走同一条时间线。缺省只换面：缩放倍率 `--xh-motion-scale-press` 取 1，按下时底色进入 active、尺寸不变；主题把它写回 0.97 就恢复按下回弹，时间线不用改：

| 阶段 | 时长 | 结果 | 缓动 |
| --- | ---: | --- | --- |
| 按下 | <XhTokenValue name="--xh-motion-duration-press" />（`--xh-motion-duration-press`） | 底进入 active；scale 1 → `--xh-motion-scale-press`（缺省 1） | `--xh-motion-ease-press` |
| 释放 | <XhTokenValue name="--xh-motion-duration-release" />（`--xh-motion-duration-release`） | 底、描边、字色按 <XhTokenValue name="--xh-motion-duration-micro" />（`--xh-motion-duration-micro`）回到 hover / rest；scale 回到 1 | `--xh-motion-ease-release` |

- transform origin 固定居中；指针 `:active`、键盘 Space / Enter 与 Headless 投影的 `data-pressed` 三者一致。
- 行级条目与 disclosure trigger（菜单项、树节点、表格行、手风琴标题）只换面，不缩放整个条目；不允许零反馈。
- 共边相接的分段（按钮组、切换组、工具条分组里的按钮）按下只换面：缩放任一段都会撕开两侧接缝。
- 换面（底、描边、字色）悬停进入与按压释放同一时长 micro：CSS 分不出这两种来路，200ms 的释放只给缩放。
- 不用点击波纹；不允许组件自设 0.94 / 0.96 / 0.98 等缩放。
- 业务事件不等动画结束：按下首帧先于异步 loading 可见；pending 后锁定重复操作，不持续缩放。
- hover + pressed 时 pressed 优先；focus-visible + pressed 保留焦点环、按压只改内部表面；selected / danger + pressed 保留各自身份，在其上派生 active 面。

## 披露

- Surface 级展开（Accordion、Collapsible、Reasoning、ToolCall）内容的行高 `minmax(0, 0fr) → minmax(0, 1fr)`，内缩与 `opacity` 同帧动：展开 `--xh-motion-duration-expand`、收起 `--xh-motion-duration-collapse`，两支等长、同一条 `--xh-motion-ease-disclosure`（缓起缓停），单开切换时一收一展的总高度一路单调；指示器随内容同时长、同曲线转向，减弱动效下两者都瞬时完成。
- 内容区的 `hidden` 跟退场走，退场播完才落：宿主样式里写了 `[hidden]{display:none!important}` 时退场照样播完。
- 开合不换字重、不铺底、不画占高度的线，层次只靠字色。
- 密集展开（Tree、TreeSelect、JsonViewer、SideNav 内联子层）子层里排着多行、套不上单行网格，由 `trackDisclosureMotion` 按实测高度补间：展开时块尺寸从 0 补到实测高度、同帧淡入，收起时在原处放一个替身从原高度缩到 0、同帧淡出，播完即移除；父级的行距随高度一起让出，展开第一帧与收起最后一帧都不跳。时长与曲线和 Surface 级展开同档（`expand` / `collapse`、`disclosure`），指示器随子层同时长、同曲线转向；收起中途再展开从替身此刻的高度接着长。搜索换枝、侧栏折叠换装与一次翻动超过三枝的批量展开当场落定；虚拟滚动的行会被回收复用，不补。替身不可交互、不进条目查询与键盘导航。
- Table 详情行与上面几种同一套补间：详情行随它的数据行一起来去（收起父行）时交给行的进退场，不另补。
- FloatingPanel 收拢与还原时内容面的高度从旧的一档补到新的一档：收拢时正文当场藏起，原处的替身随内容面一路收短、同帧淡出；还原时正文当场露出，随内容面展开。
- ToolCall 进入待审批时审批面按实测高度展开，批过（或拒绝）之后由替身缩回去、同帧淡出，下面的结果区随之挪过去；阶段状态 chip 换档时底色与字色淡变。Approval 判过之后待决圆点停下呼吸、原地淡出，播完才藏起，与结果那一格的露面交接。
- Alert 关掉之后再显示时按实测高度展开（`expandIn`：块尺寸、内缩、边框与透明度从 0 补到原样，父级的行距随之让出），与退场的「先淡出、再收占位」对称；挂载时就显示着的直接呈现。Skeleton 加载完之后再开始加载时淡入，挂载时就在加载的直接呈现。
- Truncate 铺开与收回由 `tweenBlockSize` 补块尺寸：状态改之前量下此刻的高度，宿主提交之后从它补到新排法的高度；收回时补间里仍按铺开的排法摆着，盒子收到夹紧的高度那一刻才换回行数夹紧与省略号，多出来的行随盒子收进去，不先被一刀裁掉。
- 初始即展开的内容直接呈现，不播展开动画。

## 浮层进出场

带退场的部件，`hidden` 与内联 `display: none` 都跟退场闸门走，退场播完才落：connect 给的 `hidden` 跟着开合走，由适配器按闸门覆盖。宿主样式里常见的 `[hidden]{display:none!important}` 压得过皮肤声明的 `display`，`hidden` 跟着开合走退场就一帧都播不出来。退场窗口内靠 `inert` 或 Layer 状态挡住交互。

按面的类型分组，关键帧集中在 `family/motion.css`，皮肤不得重定义。弹层只有一套进出场，锚定关系只决定有没有位移：贴着锚点的面从锚点一侧短移，不贴锚点的面原地淡入放大：

| 关系 | 关键帧 | 组件 |
| --- | --- | --- |
| 弹层（锚定与无锚定同一套） | `xh-overlay-pop-in` / `xh-pop-out`：淡入 + 从 `--xh-motion-scale-enter` 放大 + 从锚点一侧移 `--xh-motion-distance-sm`，无锚定时位移为 0 | 锚定：Menu、Select、Combobox、Cascader、ContextMenu、Menubar、Mention、TreeSelect、Date / Time picker、ColorPicker、SideNav 弹出分支、Pagination 页码面板、Tooltip、Popover、HoverCard、Popconfirm、Tour、Command；无锚定：NavigationMenu、FloatingPanel、FloatButton 列表、BackTop、Log / MessageFeed 回底按钮 |
| 面板（sheet） | `xh-sheet-in / out` | Dialog、Notification |
| 整幅滑入 | `xh-slide-in / out` | Drawer、Layout 抽屉式侧栏：入场 `slide` + `ease-slide`，退场 `exit` + `ease-exit` |

遮罩与全屏面 `xh-fade-in / out`。图表提示框与热力图详情条是派生显隐：出现淡入、隐去淡出，隐去时 Headless 留着上一回露面的内容与落点，淡出途中不先变空、不跳回绘图区原点。Avatar 与 Image 换图时，新图载入期间旧图的替身原样盖在原处，新图载好（或失败）那一刻替身淡出、播完即移除，与新图的淡入交叉，中间不露一拍底色或回退内容。有进场就有退场：退场一律经 Presence 等浏览器实际起播的退场动画播完再卸载或藏起，不用固定计时器；常挂的部件（回到顶部、回到底部）收起时先播完退场再带上 `hidden`。

## 列表

- 加入用 `xh-item-in`（淡入 + `distance-md` 上移），移除用 `xh-fade-out`；重排用 FLIP：读取旧位置、写入新布局、以 `translate` 反向补偿后过渡到 0，`move` + `continuous`。
- 条目由作者渲染、删掉即卸载的集合（TagsInput、FieldArray）由列表动效原语 `trackListMotion` 接住离场：在原位置放一个退场态的替身，绝对定位在原排布位、不可交互，播完即移除；留下来的条目从旧位置滑到新位置。作者的列表写法不变。
- 启用列表增删动效的集合：TagsInput、FieldArray、GridList、FilterBuilder，以及 Notification、MessageFeed、Command、Cascader；树形表格只在展开、收起子行的那一批播，排序、换页与刷新换来的整批行直接呈现；Transfer 只在搬运那一批播：搬过去的在目标一侧进场，原来那一侧由替身淡出；Tabs 增删标签时新加的原地放大淡入、关掉的由替身收小淡出（标签带位移占着 translate，进退场只动 scale 与 opacity）；Breadcrumb 换路径时新到的层级与分隔符淡入、走掉的由替身淡出、留下来的滑到新位置。InfiniteScroll（批量追加作者节点）不启用；DiffView 点开折叠格、CodeView 点开折叠块露出来的行播入场，收起折回的是一整段上下文，与一次翻一大片的批量展开同一条规则，当场落定。

## 数值与指示

- 进度类填充（Progress、LoadingBar、FileUpload 进度）不动 `inline-size`：填充铺满轨道、按比例 `translate`，由轨道裁掉，只走合成。倒计时条自己就是填充，用 `clip-path` 裁切收起；减弱动效下按秒分段。
- 不定进度以固定宽度的一段做 `translate` 往复。
- 数值补间（NumberAnimation）的时长由属性给出，减弱动效下直接落到终值。
- 角标（Badge）露面期间换数：计数逐位排出，变了的那几位整格沿块向滚一格（变大往上、变小往下），没变的位不动；多出、少掉的一位（含「+」）列宽 `grid-template-columns` 在 0fr 与 1fr 之间补，角标宽度跟着伸缩，滚走的那一位播完才摘掉。`move` / `continuous`，减弱动效下直接换字。
- 滑动指示器（Tabs、单选组 segmented 形态的滑块、Anchor、NavigationMenu）取当前项相对列表容器的 `offset*` 排布位：不用 `getBoundingClientRect`，祖先的进场缩放会让测量值失真。位置用 `translate`，尺寸用 `inline-size` / `block-size`。Tabs 的标签带滚动已经占了 `translate`，指示条的位置叠在 `transform` 上，两者互不覆盖。

## 布局动画例外与 will-change

优先动可合成的属性：`translate`、`scale`、`rotate`、`opacity`；`clip-path` 只触发重绘，可以使用。动布局属性只允许这几处：

| 例外 | 理由 |
| --- | --- |
| 披露内容 `grid-template-rows` 与内缩 | 唯一可行的内容高度过渡 |
| 密集展开子层的 `block-size`、上下内缩与起始外边距 | 子层里排着多行，单行网格的行高套不上；只在开合那一段由脚本补间，静止时不留任何内联样式 |
| Truncate 铺开与收回的 `block-size` | 同一个盒子换一副排法，新高度只有排完才知道；只在换档那一段由脚本补间 |
| FloatingPanel 收拢与还原时内容面的 `block-size` | 收拢的高度是 auto，过渡补不过去；只在换档那一段由脚本补间 |
| Alert 重新显示时根的 `block-size`、内缩、边框与起始外边距 | 与退场的收占位对称，新高度只有露面之后才量得到；只在展开那一段由脚本补间 |
| NavigationMenu 共享外壳换张时的 `inline-size` / `block-size` | 外壳按装进来的那一张的自然尺寸排开，新尺寸只有排完才知道；只在换张那一段由脚本补间 |
| Slider 拇指的 `inset-inline-start` / `inset-block-end` 与区间的长度 | 位置由连接层写成比例；只在跳位、键盘与程序改值时过渡，跟手时撤掉 |
| 指示器的 `inline-size` / `block-size` | 绝对定位的独立小元素，不影响其他元素 |
| Switch 滑块按下伸长、Carousel 当前指示点伸长 | 部件很小，影响范围只有自己 |
| Badge 换数时多出、少掉的那一位的列宽 | 列宽 0fr ↔ 1fr 是补到字形真实宽度的唯一写法；角标绝对定位，重排只在它自己里面 |
| Layout 侧栏折叠 | 必须让出内容区宽度 |
| Splitter 面板折叠与展开 | 必须让出相邻面板的空间；拖拽与步进跟手，不带过渡 |
| QuestionFlow 视口高度、Notification 叠摞高度 | 容器必须随内容增减高度 |
| Tour 聚光框的位置与尺寸、进度点伸长 | 聚光框是 `position: fixed` 的独立框，不在文档流里；进度点只有几像素 |

新增一处布局动画，要么改成可合成的写法，要么把理由登记进门禁 `check-motion-layout` 的例外表。

`will-change` 只写在正在动的状态下：拖拽中（`data-dragging`）、机器驱动的补间进行中（`data-animating`），以及 Presence 管理的部件的收起态（`data-state="closed"`，只在退场那一段留在屏上）。常驻的 `will-change` 一直占着合成层，静止画面的文字与 1px 分隔线会发虚；不可合成的属性不写 `will-change`。

## 书写

transition 列表写长名：`background-color`、`border-color`、`outline-color`、`box-shadow`、`opacity`、`translate`、`scale`、`rotate`，不写 `background`、`border`、`outline` 与 `transform` 简写（门禁 `check-motion-role`）。位置、旋转与缩放用独立的 `translate` / `rotate` / `scale`，连接层内联写的位移也一样；只有独立属性表达不了的组合才写 `transform` 并登记理由——现在只有 Tabs 的指示条：标签带滚动已经占了 `translate`，指示条的位置叠在 `transform` 上。不写 `transition: all`。

## 弹簧

**规则**：手势松手用 `@xihan-ui/motion` 的弹簧并交接松手速度，其余角色用曲线：

| 场景 | 弹簧 | 刚度 / 阻尼 |
| --- | --- | --- |
| 手势松手归位与快甩：Carousel 翻页、Sortable 放下、ImageViewer 平移、Switch 拖动拇指、FloatButton 拖动后落位 | `smooth` | 300 / 30 |
| 越界回弹：Carousel 首末页、ImageViewer 平移范围 | `stiff` | 600 / 42 |
| liquid 档按下形变的回弹 | `toggle` | 420 / 26 |
| liquid 档指示器的前沿与后沿 | `lead` · `trail` | 520 / 34 · 210 / 24 |

参数同时写成令牌 `--xh-motion-spring-*-stiffness` 与 `-damping`，JS 预设与令牌逐条对账。

**为什么手势用弹簧**：松手时手指还带着速度，曲线动画只能从静止起步，速度会在松手那一刻断掉；弹簧以当前位置与速度为初始条件求解，中途再按下或改向时位置与速度都不跳。

**取舍**：弹簧没有确定的结束时间，所以出现与披露不用它：Presence 要等动画播完才卸载，数值也必须精确落在终值。Slider 拇指、FloatingPanel、Splitter、Resizable 同样不用弹簧：值必须精确跟手，或松手就停在原位。

## 呼吸与光

**规则**：呼吸只表达「正在进行、给不出进度、需要被察觉」：Badge 圆点的 `pulse`、MessageFeed 已发出待首个片段、Approval 待审。有进度用 Progress，只是等待用 Spinner，静态状态（在线、已完成）不呼吸。周期 `--xh-motion-loop-breathe`，缓动 `--xh-motion-ease-breathe`，圆点在 `--xh-motion-scale-breathe` 与 1 之间缩放，外扩光环放大到 `--xh-motion-scale-halo` 并淡出，只播三个周期，圆点持续到状态结束。

光分三类：

| 类别 | 例子 | 规则 |
| --- | --- | --- |
| 状态光 | 思考中的文字、Skeleton、ToolCall 进行中的扫光 | 循环角色，共享 `xh-shimmer` |
| 交互光 | liquid 档的 Button solid 与可交互 Card 悬停时，光沿描边扫过一次 | 只在 liquid 档、能精确悬停的设备、非强制色下；不循环，`--xh-motion-duration-glint`，共享 `xh-glint` |
| 边缘光 | 液态面的 1px 光环 | 材质的一部分，见[阴影与材质](/design/shadow) |

**为什么光只走描边**：字压在面上的部件，面内叠一层白光就会削弱文字对比度；光只沿描边走，面和字都不受影响。

**取舍**：状态点对读屏隐藏，所以呼吸的组件必须同时有文字或可及名表达状态；减弱动效下呼吸停止，换成满不透明度的静态圆点。

## JS 动效

- JS 动效只经 `@xihan-ui/motion`：不直接排帧循环，不写固定毫秒；时长与缓动从元素读取令牌（`readMotion`），判断减弱动效传入组件自己的元素（`resolveMotionPreference(el)`）。适配器中不写动画代码。
- `animate()` 缺省取 `durations.normal`，`@xihan-ui/animations` 的配方缺省取 `slide`。见 [动效原语](/guide/motion) 与 [动画层](/guide/animations)。

## 减弱动效

`data-motion="reduce"`（偏好 `system` 时跟 `prefers-reduced-motion`）去掉位移、保留淡变：位移、缩放、旋转与尺寸变化瞬时完成（几何类时长为 1ms，位移与整幅位移归零，缩放归 1，错开步长归 0），换色与出现的淡变保留为 150ms（`micro` / `enter` / `exit`）。按下仍然换底，浮层仍然淡入淡出、退场照样等 150ms 的淡出播完再卸载，只是不再滑动与缩放；抽屉与覆盖式侧栏改为淡入淡出；循环动画停止并显示静态替代；`@xihan-ui/animations` 的预设不播。

`data-motion="default"` 恢复完整动效：系统要求减弱、而产品设置或某个局部容器选择完整动效时，该子树的令牌回到基线取值。两者可以嵌套，最近的一层生效。JS 侧经 `resolveMotionPreference(el)` 按元素读同一个答案——Presence、贴底滚动、平滑滚动、数字动画、轮播起播、背景层全部走这一条通道；产品自己的「减弱动效」设置用 `setMotionOverride` 一处设置、处处生效。

`data-motion="default"` 恢复的只是令牌，不恢复皮肤里停掉的循环：转圈、呼吸、微光、闪烁的光标、跑马灯这些无限循环的停止与静态替代写在各自皮肤里，按系统偏好与祖先上的 `data-motion="reduce"` 判定。系统要求减弱，或外层容器写了 `reduce` 时，`default` 子树里这些循环仍停着、显示静态替代；时长、位移、缩放与 JS 通道照常回到完整动效。

提示延迟、自动播放间隔、轻提示停留这类等待不是动效，不受减弱动效影响，见 [停留时长](/design/dwell)；自动播放是例外，减弱动效下不自动起播。

## 相关

- [停留时长](/design/dwell) · [阴影与材质](/design/shadow) · [组件家族与模式](/design/patterns)
- 指南：[动效原语](/guide/motion) · [动画层](/guide/animations) · [设计令牌与主题](/guide/theme)
