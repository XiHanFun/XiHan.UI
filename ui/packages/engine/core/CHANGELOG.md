# @xihan-ui/core

## 6.4.0

### Patch Changes

- @xihan-ui/motion@6.4.0

## 6.3.5

### Patch Changes

- @xihan-ui/motion@6.3.5

## 6.3.4

### Patch Changes

- @xihan-ui/motion@6.3.4

## 6.3.3

### Patch Changes

- 33366c3: 产品定位描述统一为「框架无关的 Headless UI 组件库」：`XIHAN_UI_METADATA.description` 改为「框架无关的 Headless UI 组件库，同一套组件同时支持 Vue、React 和 Web Components。」，命令行工具生成的 `design.md` 与随包的 `xihan-ui` 技能说明同步改用这一说法。
- @xihan-ui/motion@6.3.3

## 6.3.2

### Patch Changes

- e6e77fe: **修复** 条目多的列表增删时不再卡顿：换位与离场改为整批量完再整批改，一次增删只重算几次样式，不随条目数增长；列表自己滚动时，滚在可视范围之外的条目不播换位与离场，直接落到新位置。`Transfer` 搬几百条的列表最明显，`TagsInput`、`TagGroup`、`FieldArray`、`GridList`、`FilterBuilder`、`FileUpload`、`Table`、`Tree`、`Tabs`、`Notification`、`Breadcrumb` 用的是同一套动效，一并受益。
- ed33419: **修复** 只关掉浮层时，借来当触发器的按钮不再变灰：`Tooltip`、`HoverCard`、`ContextMenu` 设了 `disabled`，触发器用 `asChild`（Web Components 为嵌套组件当部件）借用作者的按钮时，按钮会带上触发器的 `data-disabled`，画成禁用的样子却点得动。现在按钮的禁用样子只看按钮自己。
- @xihan-ui/motion@6.3.2

## 6.3.1

### Patch Changes

- @xihan-ui/motion@6.3.1

## 6.3.0

### Patch Changes

- @xihan-ui/motion@6.3.0

## 6.2.1

### Patch Changes

- @xihan-ui/motion@6.2.1

## 6.2.0

### Minor Changes

- 25bcb84: **新增** `trackHoverIntent` 的 `isAtRest` 选项：告诉它这次进入是不是浏览器替停着的鼠标补发的。返回 `true` 时先不开始打开计时，等指针在触发器里真的动了才算进入。不传时行为不变。
- 53e6b85: **新增** `trackHoverIntent` 返回的停止函数带 `cancelOpen()`：作废已经起头、还没到点的报开，浮层被点击、按键或程序收起时调用，免得收起后又被那次计时打开。返回值的类型是新导出的 `HoverIntentTracker`，直接调用仍是停止跟踪。

### Patch Changes

- 0783dbb: **修复** 富文本解析把对象原型上的名字误当成认识的名字：`<constructor>` 会变成没有级别的标题，`&constructor;` 会显示成一段函数源码，`parseCssColor('constructor')` 返回一个函数，`color: constructor` 也会写进模型。现在标签去掉、文字保留并记进丢弃清单，字符引用原样保留，颜色返回 `undefined`。
- @xihan-ui/motion@6.2.0

## 6.1.1

### Patch Changes

- @xihan-ui/motion@6.1.1

## 6.1.0

### Patch Changes

- 86f9bda: **修复** 两处类型说明与实现不符：`Diagnostics.setDedupe` 的去重键还含 `message`，同一 code 下文案不同的两条都会报；日历族的 `timeZone` 只用来判定「今天」（今天的标记、没有值时首屏落在哪个月），日期文案本身不带时区、不受它影响。行为未变。
- 0e376ac: **修复** `XIHAN_UI_METADATA.description` 仍是旧定位「框架无关跨端组件库」，`getMetadataSummary`、`getMetadataDetails` 与启动横幅跟着打出旧说法；改为现行定位「快速、轻量、高效、用心的框架无关 Headless UI 组件库。」。
- 9382d26: **修复** 富文本的字体名改按白名单判定，`serializeRichTextHtml` 写出的 `style` 不会再被字体名带进别的 CSS 声明。原先 `isRichFontFamily` 只拒空串、超长与控制字符，`fontFamily: 'Arial; position: fixed; inset: 0'` 照收，写 HTML 时落成 `<span style="font-family: Arial; position: fixed; inset: 0">`；`renderRichText` 走 `style.setProperty`，不受影响。现在字体名是逗号分隔的字体栈，每一项不空，只含字母、组合记号、数字、空格与 `-`、`_`、`.`、`+`，可以整项包在一对单引号或双引号里；分号、冒号、花括号、圆括号、反斜杠、`/`、`!` 与落单的引号都不认，结尾多一个逗号留下的空项也不认。

  模型里的字体名本来就是 CSS 字体栈（如 `SimSun, "Song"`，`<code>` 读成的 `monospace`），所以收紧判定，而不是写出时整串加引号：整串加引号会把字体栈变成一个字体名，把 `monospace` 这类通用族名变成同名字体。判定只有这一处，`checkRichTextDocument` 对这类字体名报 `invalid-value`，`parseRichTextHtml` 读到这类 `font-family` 时丢掉并在 `dropped` 记一条 `style` / `font-family`；`<font face>` 不合法时原先静默丢掉，现在同样记这一条。

  升级须知：已存文档里字体名带白名单外字符的（如名字里有括号、撇号），`checkRichTextDocument` 会报出来，写 HTML 与渲染时这一项样式不再写出。
- 2afe5b9: **修复** `serializeRichTextHtml` 写块之前先判定块上的取值，与 `renderRichText` 一致。原先它照 TypeScript 类型直接拼串：对齐原样写进 `style="text-align: …"`，标题级别直接拼进标签名，有序列表的 `start` 不转义就写进属性。模型来自 JSON 而没先过 `checkRichTextDocument` 时，`align: 'left; position: fixed'` 会在 `style` 里多出别的声明，`level: '1><img src=x onerror=…><h1'` 与 `start: '2" onclick="…'` 会写出作者没给的元素和事件属性。现在对齐不是 `left`、`center`、`right`、`justify` 时不写，`start` 是整数才写，标题级别不是 1 到 3 的整块跳过。颜色、底色与字号原本就只写判定合法的值，不受影响。
- @xihan-ui/motion@6.1.0

## 6.0.1

### Patch Changes

- @xihan-ui/motion@6.0.1

## 6.0.0

### Major Changes

- 5537b56: **破坏性** core 里启动横幅的五个导出把品牌名写成 `XiHanUI`，与 Vue 的 `XiHanUI`、`XiHanUIResolver`，styles 的 `XiHanUIStyles` 同一种大小写。

  | 旧名                                          | 新名                                          |
  | --------------------------------------------- | --------------------------------------------- |
  | `xihanUiBanner`（`@xihan-ui/core/vite`）      | `xihanUIBanner`                               |
  | `getXiHanUiBanner`、`printXiHanUiBanner`      | `getXiHanUIBanner`、`printXiHanUIBanner`      |
  | `XiHanUiBannerOptions`、`XiHanUiBannerPlugin` | `XiHanUIBannerOptions`、`XiHanUIBannerPlugin` |

- 48040b7: **破坏性** 删掉没有任何实现与使用者的虚拟滚动端口类型 `VirtualizerPort`、`VirtualizerOptions`、`VirtualItem`。虚拟滚动用 headless 的 `CollectionVirtualizer` 与各组件的 `virtual` 选项。

### Minor Changes

- 9f50e33: **变更** 仅图标按钮（`iconOnly`）的缺名提醒改到挂载后读真实节点：根上的 `aria-label` / `aria-labelledby` / `title`，或按钮里除去 `aria-hidden` 的部分有文字（放一段视觉隐藏的文字即可），都算有名字。提醒改走诊断通道，新码 `button.missing-name`，生产构建不报。headless 的 `ButtonSchema` 撤掉只为这条提醒而设的 `ariaLabel` / `ariaLabelledby` 两个 prop，属性本身照旧由宿主写在根节点上。
- 811bb32: **新增** asChild 与部件属性合并用的几样小工具：`isRoleMarker` / `withoutRoleMarkers`（角色标记与挂载类让位给节点自己的解剖）、`chainCancelable` / `unlessPrevented`（作者的处理器先跑，它 `preventDefault` 了部件的就不跑）、`eventNameOf` / `normalizeEventKey`（处理器键换成事件名、两种大小写归成一种）与 `withoutUndefined`。三端原先各写一份，Web Components 那份的文件头写着「三端落到节点上的属性逐字一样」，这条约束现在由同一份代码保证，行为不变。
- 5ba3d59: **新增** `createResizeObserver(win, callback)`：元素所属的窗口有 ResizeObserver 就建一个，没有给 `null`。Table、Virtualizer、Scrollbar、Truncate、QuestionFlow、FieldArray、MarkdownStream、图表与滑动指示条等十余处各写的探测改用它，行为不变。ExpressionInput 原先判的是全局的 ResizeObserver，现在按输入框所属的窗口建，放在 iframe 里也能随尺寸重量。
- 1fc27fc: **新增** `hasCommandModifier(event)`：按键带没带 Ctrl、Meta 或 Alt（Shift 不算）。Headless 里四十多处「带了命令修饰键就让给浏览器与读屏」的判定统一改用它，行为不变。
- cea471e: **破坏性** `isTypingTarget`（按键落点是不是正在打字的地方）从 `@xihan-ui/headless` 挪到 `@xihan-ui/core/hotkey`，与 `matchesHotkey`、`formatHotkey` 同一个子入口：自己装快捷键监听时这几个总是一起用，不必为了它再引 headless。判据不变。

  | 旧写法                                                | 新写法                                                   |
  | ----------------------------------------------------- | -------------------------------------------------------- |
  | `import { isTypingTarget } from '@xihan-ui/headless'` | `import { isTypingTarget } from '@xihan-ui/core/hotkey'` |

- 1025f14: **新增** `inlineArrowKeys(dir)`：层级导航「往里一层 / 往外一层」的两个方向键，ltr 下右进左退，rtl 下对调。Cascader、Tree、TreeSelect、JsonViewer、Table、SideNav、Menu、Transfer 里各自算的那一对统一改用它，行为不变。
- d67a674: **新增** `cachedDateTimeFormat`、`cachedNumberFormat`、`cachedRelativeTimeFormat`：Intl 格式化器按「语言 + 选项」复用，每类上限 256 份，满了丢最早的；构造失败照样抛、不进表。core 的日期格式化与 `ZonedDateTime#toLocaleString`，以及 Heatmap、NumberAnimation、Statistic、Timestamp、时间选择族与直角坐标图原先各自的缓存或每次新建，都改走这一套；原先三张没有上限的表随之收住。
- a1e6505: **新增** `createPullTrackers()`：拉式 track 的登记与比对（依赖按 `Object.is` 比对、回调抛错时这次变化留给下一轮补跑、多项抛错合成 `AggregateError`）。React 与 Web Components 的运行时原先各写一份逐行相同的实现，现在共用这一份，行为不变。
- e2518f7: **新增** 三个适配器运行时共用的几样小件：`createLazyChunk(load, onLoaded?)`（按需块：只取一次、失败不缓存、首次交互预取不报错）、`createServiceFormResetBridge(getService, getNode)`（宿主表单重置转成机器的 `FORM.RESET`，机器已启动才发）、`createFixedIdGenerator(base)`（基名由宿主给定的 id 生成器），以及 `@xihan-ui/core/metadata` 的 `startRuntimeHost(name, version, { banner? })`（登记宿主、dev 下核对锁步版本，同一适配器只做一次）。浮层滚动条的按需块加载器、表单重置桥的三个回调、宿主登记与锁步核对、id 模板原先三端各写一份，现在都建在这几样上，行为不变。
- f0612bb: **新增** `matchTypeaheadIndex(count, from, query, textAt, skip?)`：连打检索的匹配规则，与条目是 DOM 节点还是数据无关（普通前缀允许命中当前项，同一字符连打从下一项轮换，不分大小写、去掉首尾空白）。`matchTypeahead` 与 headless 虚拟集合按数据条目的检索原先各写一遍这条规则，现在都建在它上面，行为不变。
- 2a3dd33: **新增** 层的 `passesEscape`：登记了它的层不收 Escape，Escape 越过它交给下面最近一个收 Escape 的层；栈里只剩这类层时，Escape 照常落到页面的 Escape 兜底。给只管焦点、自己不消解的层用（焦点圈定），放进对话框里时 Escape 仍然关掉对话框。
- b343f29: **新增** 组件库的控件认作者写的原生 `<fieldset disabled>`：落在里面时与写在 Fieldset 上的 `disabled`、全局配置里的作用域禁用走同一条路，整套按禁用处理（禁用面、`aria-disabled`、不响应交互），首个 `<legend>` 里的不算，撤掉 fieldset 的 `disabled` 即恢复。此前浏览器只禁用了里面的原生按钮与输入框，组件库的控件不变灰，滑块、取色区这类非原生节点还能操作。不吃作用域禁用的滚动条照旧不受影响。

  fieldset 里的原生按钮、输入框与隐藏输入仍由浏览器停用，组件不在它们身上另写 `disabled`：撤掉 fieldset 的 `disabled` 当场就能聚焦、随表单提交，与原生 fieldset 一样同步，不必等组件重渲；`aria-disabled` 与禁用面随组件重渲跟上。条目自己的禁用、组件自己写的 `disabled`、作用域禁用照常写；Portal 出去的浮层内容不在 fieldset 里，同样照写。字段、表单、按钮组往下交的禁用不带 fieldset 的那一份，里面的控件各自认得出来。

  - core：新增 `isInDisabledFieldset(node)` 与 `observeDisabledFieldset(node, onChange)`，判法与浏览器判原生表单控件相同。
  - headless：`fillXhConfigDefaults` 与 `withXhConfigBase` 新增参数 `fieldset`（组件落在禁用的原生 fieldset 里），禁用只因它时另作标记；新增 `disabledByFieldset(prop)` 读这个标记，connect 据此决定原生控件上的 `disabled`。
  - Web Components：沿祖先链解析配置时认出禁用的原生 fieldset，fieldset 开关 `disabled` 时叫醒子树重渲；元素本身在 fieldset 里时单独交给配置合并，搬进 Portal 的浮层内容按作用域禁用。
  - Vue：声明了 `disabled` 的组件在挂载后从根节点往上判，没有 `disabled` 的组件不带这份判定。`useFieldContext()` 拿到的字段上下文新增 `disabledForControls`。
  - React：`useMachine` 新增选项 `fieldset`（交 `useFieldsetDisabled`）与 `host`（组件在文档里的节点，浮层类为触发钮）；声明了 `disabled` 的组件已接好。`useFieldContext()` 拿到的字段上下文新增 `disabledForControls`。

  **修复** `<xh-grid-list>`、`<xh-navigation-menu>`、`<xh-citation>` 经作用域禁用（或实例上的 `disabled`）禁用后再解禁，条目仍停在禁用：解禁那一帧把自己写回的 `aria-disabled` / `disabled` 当成了作者的声明。现在区分作者写的与自己写回的，解禁即恢复。

- e1edb3a: **新增** 定位引擎的 `crossOffset`：沿交叉轴再挪一段，正值往结束方向（落在上下两侧时往行内结束方向，RTL 下向左；落在左右两侧时往下），算进原始落点、先于翻面与贴边挪位，箭头仍对着锚点中心。Popover、Popconfirm、HoverCard、Tooltip 随之外露同名 prop，Web Components 属性为 `cross-offset`。与 `placement`、`offset` 一样在打开时读取。
- 62a14c1: **新增** 定位选项 `overlap: { minSize }`：浮层翻面之后仍放不下、落定那一侧的主轴空间又不到 `minSize` 时，不再守着那一侧伸出视口，改为沿主轴挪进可用区域、盖住锚点的一部分；开了 `size` 时，这时回报的可用空间按可用区域的整条主轴算，浮层与它取小即可整块留在视口里。`placement` 仍报落定的那一侧。缺省不开，既有浮层行为不变：菜单与列表盖住触发器，按下后松手会落在条目上误选。
- 1ccf30a: **新增** `createCell`：受控 / 非受控桥的读写规则收进 core，内置运行时与 Vue、React、Web Components 三端的 `cell` 都改用它，只各自交出值的容器与通知方式。

  **修复** 四份实现的写入次序不一致：响应跟引用、报告跟 `isEqual`。非受控时写进内容一样的另一份（清空时 `[]` 换成另一份 `[]`），React 与 Web Components 现在也落下新引用并刷新一次，盯引用的监听（日历区间据此作废挑到一半的起点）三端一致；此前 React 写入了却不刷新，Web Components 直接丢掉。按 `isEqual` 真变了才报 `onChange`，与原来相同。

- 3b4d4a6: **新增** `@xihan-ui/core/presence` 的 `createExitGate`：退场闸门（presence 租约、退场节点的 CSS 探测对账、首次展开等浮层按需块）收进 core。Vue 的 `useOverlayExit`、React 的 `useOverlay` / `useOverlayExit` 与 Web Components 的浮层元素都改用它，各端只管几时调 `track` / `update`，行为不变。
- 57e60da: **新增** 当前断点：core 的 `observeBreakpoint({ onChange })` 读断点令牌 `--xh-breakpoint-*`、每档按 `min-width` 建一条媒体查询，返回 `current`（`base` / `sm` / `md` / `lg` / `xl`），只在跨档时通知，缺令牌时报错；`@xihan-ui/vue/behavior` 与 `@xihan-ui/react/behavior` 新增 `useBreakpoint()`，挂载前（含服务端渲染）为 `base`。Web Components 与原生脚本直接用 `observeBreakpoint`。

### Patch Changes

- dee22c1: **修复** 机器状态格的缺省值写 `null` 时，初值落成了 `undefined`：取初值用的 `defaultValue ?? value` 把 `null` 当成没给。现在缺省为 `null` 且没受控时就从 `null` 起，与类型声明一致；受控时照旧由宿主的值起。可见的后果是 SignaturePad 一笔没写就清空、或宿主攥着值时表单重置，会多派一次 `onDraw`（`path` 为空串），现已不再派发。
- 4d9bfdf: **修复** 陷焦点的区域（对话框、焦点圈定、模态气泡卡片等）里最后一个控件带提示时，键盘 Tab 过去提示随聚焦打开、压在层栈上面，再按 Tab 焦点就走到区域外面。焦点域的暂停改成只把焦点让给压在上面的那些层：焦点还在本域里时照常回绕，落到既不在本域、也不在上面那些层里的地方照样拉回。
- Updated dependencies [d55d2e1]
  - @xihan-ui/motion@6.0.0

## 5.7.1

### Patch Changes

- @xihan-ui/motion@5.7.1

## 5.7.0

### Patch Changes

- @xihan-ui/motion@5.7.0

## 5.6.0

### Patch Changes

- @xihan-ui/motion@5.6.0

## 5.5.2

### Patch Changes

- @xihan-ui/motion@5.5.2

## 5.5.1

### Patch Changes

- @xihan-ui/motion@5.5.1

## 5.5.0

### Minor Changes

- 57ea77d: **新增** `trackDisclosureMotion`：密集展开（子层里排着多行、套不上单行网格的那种）按实测高度补间。展开时子层块尺寸从 0 补到实测高度、同帧淡入；收起时在原处放一个替身从原高度缩到 0、同帧淡出，播完即移除；父级的行距随高度一起让出，展开第一帧与收起最后一帧都不跳；收起中途再展开从替身此刻的高度接着长。开合按 `hidden`、`data-state="closed"` 或卸下来认，宿主的渲染写法不变。`hold()` 让接下来的批量变化当场落定，一次翻动超过三枝时也当场落定；`alongside` 让随别的节点一起来去的子层交给那边的列表动效。

  **新增** `tweenBlockSize`：同一个盒子换一副排法时，从旧高度补到新高度；`hold` 里的离散样式整段保持，收回时把行数夹紧这类当场生效的排法推迟到补间播完。

  **新增** `trackListMotion` 的 `enabled`：返回 false 的那一批新到条目直接呈现，不放替身、不补偿换位。

  **修复** 树、树选择、JSON 查看器、侧导航内联子层与表格详情行的展开收起硬切：现在按上面的补间展开与收起，展开箭头随子层同时长、同曲线（`expand` / `collapse`、`disclosure`）转向。侧导航搜索换枝、折叠换装当场落定；虚拟滚动的树与表格不补。

  **修复** 树形表格展开、收起子行硬切：由表格管展开（行声明了 `parentId` 或 `expandable`）时，新到的子行播 `xh-item-in`、同一批按到达顺序错开，收起的子行由替身留在原处淡出，下面的行从旧位置滑到新位置；排序、换页与刷新换来的整批行直接呈现。表体在接上之前的首帧带 `data-instant`。

  **修复** Truncate 铺开与收回硬切：盒子高度从旧排法补到新排法，收回时多出来的行随盒子收进去，不先被一刀裁掉。

  退场替身（列表离场与密集展开收起时留在原处的那一份）不算条目：`queryItems`、列表动效与换位补偿都跳过它，键盘导航越过它。

- 6c4a1ef: **新增** `markGhost` 从包主入口导出：替身的公共标记（摘掉整棵子树上的 id、表单名与 `data-xh-part`，标上 `inert`、`aria-hidden` 与 `data-xh-ghost`），列表离场、密集展开收起与换图共用。

  **修复** 头像与图片换图时硬切：换了 `src`、新图还在载入时，旧图的替身原样盖在原处（src 取上一回载好的那一张，不取宿主此刻写进 DOM 的新地址）；新图载好或载入失败那一刻替身淡出、播完即移除，与新图的淡入交叉，中间不露一拍底色或回退内容。图片部件带上 `id` 供机器找到它。

  `avatar.css` 体积基线从 2024 字节升到 2408 字节、`image.css` 从 2334 字节升到 2716 字节（去注释压空白后）：两份各涨在旧图替身的定位规则与它的退场规则。

- fed475a: **新增** `tweenBoxSize`：外壳换装了一份内容、两向尺寸都跟着变时，从旧尺寸补到新尺寸（`move` / `continuous`），overflow 整段裁着。

  **修复** 穿梭框搬运时条目硬切：搬过去的条目在目标一侧播 `xh-item-in`、同一批按到达顺序错开，原来那一侧由替身留在原处淡出，留下来的从旧位置滑到新位置；检索与翻页换来的条目直接呈现，虚拟滚动的一侧不接。列表在接上之前的首帧带 `data-instant`。

  **修复** 标签页增删标签硬切：新加的标签与分隔线原地放大淡入（`xh-pop-in`），关掉的由替身收小淡出（`xh-pop-out`），后面的标签从旧位置滑过来；标签带在接上之前的首帧带 `data-instant`。

  **修复** 面包屑换路径时层级硬切：新到的层级、分隔符与省略位淡入，走掉的由替身留在原处淡出，留下来的从旧位置滑到新位置；首帧直接呈现。列表带上 `id`。

  **修复** 导航菜单换张硬切：旧的一张当场撤下，新的一张带 `data-switching` 原地淡入；共享外壳留在原处，尺寸从旧的一张补到新的一张。

  **修复** 日历翻页与换视图硬切：新的一页网格原地淡入，不横移；区间并排的两面一起淡入。

  **修复** 滑块点到轨道上那一跳硬切：拇指与区间从旧位置补到落点（`move` 档），键盘与程序改值同样补过去；按住之后一挪动就跟手（`data-following`），不带过渡。

  **修复** 浮动面板收拢与还原硬切：内容面的高度从旧的一档补到新的一档；收拢时正文由替身随内容面一路收短、同帧淡出，还原时正文当场露出、随内容面展开。

  `breadcrumb.css` 体积基线从 6779 字节升到 7668 字节、`slider.css` 从 9826 字节升到 11029 字节（去注释压空白后）：前者涨在层级、分隔符与省略位的换位过渡、进场与离场替身三条规则和列表的定位，后者涨在拇指与区间的跳位过渡和跟手时撤掉过渡的两条规则。

- d25f9a5: **新增** `expandIn`：一块刚露出来的内容按实测高度展开，块尺寸、内缩、边框与透明度从 0 补到原样，父级的行距随之让出；给自己掌握开合时机的部件用。

  **新增** Heatmap 的 `tooltipCell`：详情条里该写的那一格，显示时同 `activeCell`，隐去时留着上一回露面的那一格；Vue 与 React 的缺省结构往详情条插槽里传的改为它。

  **修复** 图表提示框隐去时硬切：饼图、直角坐标图、漏斗图、关系图、层级图、雷达图、桑基图与热力图的提示框（详情条）隐去时淡出（`exit` 档），Headless 留着上一回露面的内容与落点，淡出途中不先变空、不跳回绘图区原点（API 的 `tooltip` 字段收起后因此留着上一回的内容，从没露过面时才是 null；露不露看 `getTooltipProps` 的 `data-state`）；`visibility` 只写在隐去那一档，出现时当帧可见。

  **修复** 警示条关掉之后再显示时硬切：按实测高度展开，下面的内容一路挪下去，与退场的收占位对称；展开途中再关掉时从此刻的高度接着收。挂载时就显示着的直接呈现。

  **修复** 骨架屏加载完之后再开始加载时硬切：骨架从 hidden 露面时淡入；挂载时就在加载的直接呈现（`data-instant`）。

  **修复** Truncate 收回的补间途中展开钮一闪而没：补间里盒子仍按铺开的排法摆着，量出来是「没被裁」，连接层就把展开钮与 `data-state` 撤掉了。现在补间进行中不量，播完再量一次；`tweenBlockSize` 返回的开始函数改为交回这一段播完的时刻。

### Patch Changes

- @xihan-ui/motion@5.5.0

## 5.4.1

### Patch Changes

- @xihan-ui/motion@5.4.1

## 5.4.0

### Patch Changes

- @xihan-ui/motion@5.4.0

## 5.3.0

### Minor Changes

- 409e204: **修复** 下拉、菜单这类浮层开着时，悬停出现的浮层压在它上面会挡住它的层外按下：悬停卡片（HoverCard）、引用的悬停预览（Citation `previewMode="hover"`）、悬停展开的菜单（Menu `openOnHover`）与浮动按钮（FloatButton `expandTrigger="hover"`）在场时，按它们的触发器、按在它们里面，下面那张下拉都不收；按空白处只收了它们，下拉要再点一次。它们登记的是 `popover` 层，消解层按栈序把它们当成开在下拉里的子层，可它们悬停就出现，与下拉并没有嵌套关系。

  现在这四种层与提示（Tooltip）走同一条规则：留在栈里时只护着它开在其内容里的层（那一层的根节点装着它的根节点或某个分支），与它无关的更低的层照常消解。下拉开着时按它们的触发器、按在它们里面、按空白处，下拉都照常收起；按空白处时它们和下拉一并收起。嵌套关系照旧受保护：悬停卡片开在弹出层、对话框里时，按在卡片里外面那层不收。Escape 的次序不变，仍先收栈顶。点击展开的菜单与浮动按钮经按下打开，行为不变；子菜单缺省悬停展开，也按这条规则走，它的触发条目在父菜单里，父菜单照旧受保护。Vue、React 与 Web Components 三端同步生效。

  连带的一处变化：悬停展开的菜单会把焦点拿进自己的内容里，下面与它无关的下拉在菜单出现后随即因失焦收起，不用等按下。此前菜单被当成下拉的子层，焦点移进菜单不算离开下拉。

  **新增** `Layer` 的可选成员 `opensOnHover`：登记层时写 `true`，表示这一层悬停就出现、不经按下打开，挡下层外交互时只护着它开在其内容里的层；缺省按 `kind` 取，内联层为 `true`，其余为 `false`。`shouldDismiss()` 按同一条规则判。`@xihan-ui/headless` 新增 `menuOpensOnHover(props)`，给出一张菜单是不是悬停就展开（写了 `openOnHover` 按它，没写时子菜单开启、普通菜单关闭），自建适配器登记菜单的层时用它填 `opensOnHover`。

### Patch Changes

- 16b693f: **修复** 下拉、菜单、弹出层这类浮层开着时，后出现的提示（Tooltip）会挡住它们的层外按下，点别处收不回去：提示可见时按它的触发器，下拉不收；提示可见时按空白处，只收了提示；提示正在播退场的那一小段里按空白处，同样没反应，要再点一次或按 Escape。层栈按登记先后线性排，消解层把压在上面的每一层都当成开在下面那层里的子层，命中它、它否决层外票或还没退栈都挡住更低的层；提示悬停就出现，与下面那张浮层并没有嵌套关系。

  现在内联层（`kind: 'inline'`，即 Tooltip、SideNav 折叠态的行提示与 NavigationMenu 的面板）留在栈里时只护着它开在其内容里的层（那一层的根节点装着它的根节点或某个分支），与它无关的更低的层照常消解。下拉开着时按带提示的按钮、按空白处、提示正在退场，下拉都照常收起；悬停展开的导航面板同理。嵌套关系照旧受保护：对话框、弹出层里一颗按钮的提示被按中时，外面那层不收。Escape 的次序不变，仍只交给栈顶，提示在场时先收提示。其余种类的层（`popover`、`modal`）行为不变，`shouldDismiss()` 按同一条规则判。

- 35c0b95: **修复** 弹出层、对话框里一颗带提示（Tooltip）的按钮，提示在场时按层外要按两次才收得掉外面那层：浮层打开后初始焦点落在这颗按钮上，提示随聚焦出现，这时按层外只收了提示；指针悬停出来的提示在移开后的收起等待与退场那一小段里按层外，同样没反应。提示否决层外票或收到关闭意图还没退栈时，会护着它开在其内容里的那一层。

  现在内联层（`kind: 'inline'`，即 Tooltip、SideNav 折叠态的行提示与 NavigationMenu 的面板）只在交互落在它里面、或它还判不了这次交互时护着它开在其内容里的层；交互落在层外时它谁也不护，提示和它所在的弹出层、对话框、导航面板在这一下一并收起。按在提示里外面那层不收、Escape 仍先收栈顶的提示，这两条不变；`popover`、`modal` 两种层的行为不变。

  两层一并收起后各播各的退场。库内的浮层在退场播完、要释放层与行为资源时，先等开在它里面的层退栈，不再出现父层先释放的乱序（`core.layer.dispose-not-top`）：Popover / Popconfirm、Dialog / Drawer、ImageViewer、Tour、NavigationMenu 以及下拉、选择器、悬停卡片等其余浮层都按这条走。只等开在它里面的层，与它无关的层压在上面时照常从中间释放；等的期间它已经关闭、内容已经失活，滚动锁、焦点域的释放和 Dialog / Drawer 的 `onExitComplete` 随之晚到里面那层退栈之后，通常不超过一次退场的时长；组件卸载不等。`LayerRegistry` 新增可选方法 `nestedAbove(layer)`，给出栈中压在某层上面、登记时记下开在它里面的层。

  - @xihan-ui/motion@5.3.0

## 5.2.0

### Minor Changes

- a7f81af: **新增** Button 多两档形态：`variant="dashed"` 与 outline 同一套底、字与阶梯，描边改虚线，用于「添加一项」一类入口；`variant="link"` 是不铺面、不画边的文字钮，字取 `--xh-fg-brand`（写了 `tone` 取语气前景），悬停与按下换 `--xh-fg-brand-strong` 并加下划线（`text-underline-offset` 取 `--xh-space-1`），禁用取 `--xh-fg-disabled`、不画下划线，盒的高度与内衬照按钮档、与同排按钮对齐。新增类型 `ButtonVariant = ActionVariant | 'dashed' | 'link'`，Button 的 `variant` 改取它；ButtonGroup、Toggle 等其余按钮形触发器仍取 `ActionVariant`。两档的面由 Action Control 配方给（形态矩阵由四档扩到六档）。
- f922b2f: **变更** 浮层第一次打开时才加载浮层机制：消隐层、焦点域、滚动锁、背景失活、Portal 视觉桥、多选标签动效、定位引擎与浮层里的自绘滚动条不再进首屏，使用者的打包器把它们切成按需块。只用 `XhSelectRoot` 时首屏从 53.5 kB 降到 33.1 kB（gzip），`XhMenuRoot` 51.5 → 33.4 kB，`XhDialogRoot` 40.0 → 27.4 kB，React 的 `XhSelectRoot` 56.1 → 35.5 kB。

  - 何时取：浮层挂载后，文档上第一次有交互（指针移进来、按下、按键、聚焦、触摸）就在后台取；挂载时就开着的立刻取。加载过一次之后整页同步，与静态引入一样。
  - 没到时打开：展开态、ARIA、`data-state` 与事件当场生效，资源到了再接上。靠定位的浮层落位前本就藏着；对话框、抽屉、图片查看器、命令面板的内容等按需块到了才露出来。等的这段时间 Escape 与点外面不收起，等的时候已经关掉就不再接、不抢焦点。加载失败不缓存，下一次打开重新取。
  - 第一次打开也要同步：启动时调一次适配器新导出的 `preloadOverlay()`（Vue / React / Web Components 都有）。

  Core 新增 `loadOverlayKit`、`overlayKit`、`requireOverlayKit`、`whenOverlayKit`、`prefetchOverlayKit`、`onFirstInteraction` 与 `OverlayKit` 类型，以及 `connectPortalVisualBridge`（Portal 壳的逻辑来源当场登记，搬进壳的控件照旧找得到所在位置的配置与语言包，视觉桥等按需块到了再建）；`createPortalLease` 与 Vue / React 的 Portal 都改用它；`createDismissLayer`、`createFocusScope` 等原有导出不变，直接引入照旧同步。Position 新增 `createDeferredPositionEngine`（同一个 `PositionEnginePort`，引擎本体第一次 `attach` 时才加载，并等浮层按需块到了再量）与 `loadPositionEngine`，各适配器的浮层都改用它。Headless 的浮层外壳新增 `createOverlayKitGate`，`trackPresenceResources` 内置这道闸门。

  体积预算同步收紧：`XhSelectRoot` 56 → 36 kB、`XhMenuRoot` 54 → 37 kB、`XhDialogRoot` 42 → 30 kB；新增四条按需块预算（core 浮层按需块、定位引擎本体、Vue / React 浮层自绘滚动条），`position` 主入口因多了延迟引擎 3.1 → 4 kB。

- fb9d04b: **移除** 液态粘连。`data-material="liquid"` 下 FloatButton 的展开动作不再从触发器里分离、收起时不再融回，触发器与动作之间不再以液颈相连；展开与收起回到与 standard 档相同的逐条冒出、逆序缩回。触发器仍是液态面（按下层换色调、亮边随指针、按住时随手指形变），展开组里的动作保持磨砂面，展开组不再投影 `data-xh-liquid`。

  随之撤掉的公开面：`@xihan-ui/core/visual-environment` 的 `trackLiquidGoo` 与类型 `LiquidGoo`、`LiquidGooOptions`；`@xihan-ui/motion` 的弹簧预设 `merge`（`SpringPresetName` 不再含它）；令牌 `--xh-motion-spring-merge-stiffness` 与 `--xh-motion-spring-merge-damping`；皮肤里的色块层与滤镜规则（`[data-xh-liquid-goo]`、`[data-xh-liquid-goo-layer]`、`[data-xh-liquid-goo-filter]`、`[data-xh-liquid-goo-split]`）与私有槽 `--xh-_liquid-goo-shadow`。FloatButton 状态机的上下文 `merging` 改名 `exiting`、动作 `startMerge` / `endMerge` 改名 `startExit` / `endExit`，refs 不再有 `liquidGroup`。

  `--xh-float-button-shadow` 不再接到整组投影上，只作用于触发器与原生动作项自己的面。

- 4331267: **调整** 语气不再跨组件继承：有 `tone` 的组件没写 `tone` 时用组件自己的缺省语气，不接外层容器的。此前语气槽靠继承流到部件，这条继承同样越过组件边界：没写 `tone` 的 Button、Checkbox、Switch 放进 `tone="danger"` 的 Alert、Tabs，或一个写了 `data-tone="danger"` 的自定义节点里，都会被染成 danger。现在 `tone.css` 在这些组件的根（Menu、Tooltip 是内容部件）与浮层壳上把整族语气私有槽清回未声明，读槽处落回各自的缺省；组件自己的部件照旧跟根走，Flex、Grid、ScrollArea 这类没有 `tone` 的组件夹在组与条目之间也不挡继承。组给子组件的语气仍由组件显式下发：ButtonGroup 的段、TagGroup / TagsInput / 选择器的值标签、Menu 的子菜单，子组件自己写了的以子组件为准。依赖过外层继承的写法，在子组件上显式写 `tone`。边界名单逐个组件写（产物里各自落进组件的挂载类桶，不进通配桶），`tone.css` 去注释后由 4147 字节涨到 8716 字节。

  **调整** Portal 视觉桥不再把 `data-tone` 带到浮层壳上，`createPortalVisualBridge` 只桥接八个视觉轴（主题、品牌、密度、对比度、动效、透明度、材质、方向）与局部覆盖的自定义属性。没写 `tone` 的 Tooltip、Popover 等从带语气的容器里打开时不再被染色；Select、Menu、Tooltip 等写了 `tone` 的组件本来就把语气写在定位层或内容部件上，不受影响。浮层里按「在自定义节点上使用语气」读 `--xh-tone-*` 的节点，要在自己身上写 `data-tone`。

  **修复** Tabs 的「更多」下拉显式取标签页的 `tone`，不再靠视觉桥从标签页根上带过去。

### Patch Changes

- dc1ce08: **修复** 悬停展开的浮层：指针按正常速度从触发器移向浮层时不再半路收起。离开触发器后，浏览器紧接着派出的那次指针移动正好落在安全三角的顶点上，原先只把水平边上的点算在内，这一点被判成走岔，浮层当即收起；`pointInPolygon` 现在把任一条边与顶点上的点都算在内。受影响的是开了 `openOnHover` 的 Menu、各菜单的子菜单（Menu、ContextMenu、Menubar）与 SideNav 收起时的悬停浮层。
- Updated dependencies [9369cf2]
- Updated dependencies [fb9d04b]
  - @xihan-ui/motion@5.2.0

## 5.1.0

### Minor Changes

- eba48ba: **优化** 工具条的溢出收纳：条目只改了可及名、按下态或禁用时不再重量排版，只重读收起的条目在「更多」菜单里的样子；尺寸、条目增减与文字改写照旧重量。
  **新增** `trackOverflowLayout` 的选项加 `onDescribe`：只有条目的声明变了时回调它；不给时照旧回调 `onChange`。

### Patch Changes

- @xihan-ui/motion@5.1.0

## 5.0.0

### Major Changes

- d4f17ae: 全部包统一升到 5.0.0。

  4.2.0 之后，组件库为打印、流程、表单、报表四款设计器补齐了一批能力：多数组件改用标准结构（Vue 不写默认插槽、React 不给 children、Web Components 不写部件时，三端照同一个结构函数铺出整套部件），库内表单控件统一了命名（`ariaLabel`）与表单状态继承，新增条件编辑器、格式输入、表达式输入框，以及首发的 `@xihan-ui/designer-kit`、`@xihan-ui/designer-shell`、`@xihan-ui/expression`、`@xihan-ui/xlsx`。其中下列改动不兼容 4.x 的写法，按版本政策整组升 major，全部包同号发布。

  升级前逐条对照：

  1. **日历族周期视图按行渲染**（CalendarPicker、CalendarRangePicker、DatePicker、DateRangePicker）：面板与 `buildPeriodGrid` 返回值的 `cells` 改为按列数切好的 `rows`，网格底下必须是 `week-row`、格子放进行里。手写周、月、季度、年视图的，把 `panel.cells`（或平铺的 `periods`）换成 `panel.rows` / `rows`，一行写一个 `week-row`；自备格子列表的用 `calendarPeriodRows(periods, view)` 切行。
  2. **热力图事件与类型对齐图表家族**：`cell-press` / `onCellPress` → `datum-press` / `onDatumPress`，`cell-active` / `onCellActive` → `datum-active` / `onDatumActive`；删除 `cell-focus` / `onCellFocus`（改听 `datum-active`）；`HeatmapCellDetails` 改名 `HeatmapDatumDetails`，删除 `HeatmapCellFocusDetails`；`translations.cellLabel` / `matrixCellLabel` 的参数随之换类型。
  3. **表格表尾支持多行**：删除 `footer`（WC 属性 `footer`），改写 `footerRows: 1`（WC `footer-rows="1"`）；`getFooterRowProps()` 改为 `getFooterRowProps({ level })`，多行表尾的每一行写 `level`。
  4. **快捷键工具移到 core**：`formatHotkey`、`matchesHotkey`、`detectKbdPlatform`、`resolveKbdPlatform` 与类型 `KbdPlatform`、`KbdResolvedPlatform`、`HotkeySegment` 不再从 `@xihan-ui/headless` 导出，改从 `@xihan-ui/core/hotkey` 引入。
  5. **语言包删掉两句、改用一句**：Citation 的 `translations.openSource`、`translations.source` 删除，覆盖过的直接去掉。FileUpload 的 `translations.dropzone` 从「投放区的兜底可及名」改为标准结构里投放区那句看得见的说明（也是名字的后半句），覆盖过它的按新用途改写文字；手写结构的投放区不再取它，改由标题接上投放区里看得见的说明命名，请在投放区里写一句说明。
  6. **删除组件覆盖槽** `--xh-command-list-busy-opacity`：命令面板刷新时不再淡化列表，设过它的直接去掉。
  7. **HoverCard 在场判断改用 `parts`**：`HoverCardRefs` 删去 `getTitleEl`、`getDescriptionEl`；Vue 的 `HoverCardContext` 删去 `titleRef`、`descriptionRef`，React 的 `HoverCardContext`（`useHoverCardContext`）删去 `setTitleEl`、`setDescriptionEl`。用库内的 `XhHoverCardTitle` / `XhHoverCardDescription` 的不受影响；自写标题、说明部件的改为向 `parts` 报告在场。
  8. **表单必填的空值范围扩大**：只含空白的字符串、元素全为空的数组（如 `[null, null]`）算空，`required` 会拦下。确实允许只填空格的字段不要加 `required`，改在 `validator` 里判断。
  9. **表单规则的字符串长度按字素计数**：`min` / `max` 对字符串改按用户看到的字数（组合 emoji、国旗各算一个）。依赖 UTF-16 码元计数的（如贴合数据库列宽），改在 `validator` 里自行计数，并保留后端校验。
  10. **React `XhCardRoot` 的 `title`、`content`** 改为卡片的标题与正文（取 ReactNode），不再作为原生属性写到根节点上。原先拿 `title` 当原生提示的，改用 Tooltip 或写到外层节点。
  11. **Web Components `xh-file-upload` 的条目改按 `allFiles` 对应**：远程附件在前、本地文件在后，与 Vue / React 同一口径；`deleteFile` 也收远程附件。原先按 `acceptedFiles` 铺条目、远程附件另行自绘的，改成按 `allFiles` 每个文件铺一行；没有 `remoteFiles` 时写法不用改。
  12. **Web Components 的布尔 attribute 全部改为三态**：原先约一百三十个布尔属性（`disabled`、`default-open`、`loading`、`multiple`、`lazy-mount` 等）按 HTML 原生规矩，写出即为真；现在与其余属性一样，显式写 `="false"` 为假，不写交给组件缺省，写空串或别的值仍为真。写过 `disabled="false"` 这类「写了 false 却想要真」的地方改成 `disabled` 或 `disabled=""`；只有显式写成 `"false"` 才受影响。移除属性也改为回到组件缺省，不再固定为假：缺省为真的开关（如 `xh-citation` 的 `loop`）移除后回到开。自己写元素的，布尔属性改用 `@xihan-ui/web-components/authoring` 新导出的 `BOOLEAN_CONVERTER`。
  13. **ColorPicker 单选的空值改为未选**：原先单选给空数组按缺省色 `#000000` 显示、值是 `['#000000']`；现在是未选：色块画斜线、值文字显示 `placeholder`，`value` 为空数组、表单影子为空串，`required` 会拦下。依赖空数组得到黑色的改写 `['#000000']`；`value` 与 `defaultValue` 都不给时照旧从 `#000000` 起。单选有值时新增清空钮 `clear-trigger`，按下派 `clear`。
  14. **颜色换算函数挪到 core**：`colorParse`、`colorToString`、`colorCss`、`colorSameColor`、`colorSameRgba`、`colorHexToRgba`、`colorRgbaToHex`、`colorRgbaToHsva`、`colorHsvaToRgba`、`colorRgbaToHsla`、`colorHslaToRgba`、`colorRgbaToOklch`、`colorOklchToRgba`、`colorNormalizeRgba`、`colorNormalizeHsva` 与类型 `ColorFormat`、`ColorRgba`、`ColorHsva`、`ColorHsla`、`ColorOklch` 不再从 `@xihan-ui/headless` 导出，改从 `@xihan-ui/core/color` 引入，函数名不变。`colorParse` 改按 CSS Color 4 的语法认写法：分隔符混写（`rgb(1, 2 3)`）、逗号写法里数与百分数混用（`rgb(50%, 0, 0)`）、不带 `#` 的十六进制、色相写百分数这类浏览器不认的写法返回 `null`，此前会认下；依赖这些写法的改写成规范写法。取色器专用的通道与兜底色（`COLOR_CHANNELS`、`colorChannelRange`、`COLOR_FALLBACK` 等）留在 headless。
  15. **令牌的颜色换算改由 core 提供**：`@xihan-ui/tokens`（根入口与 `./runtime`）不再导出下表左列的名字，改从 `@xihan-ui/core/color` 引入右列。`colorParseOklch` 解析不了时返回 `null`，原 `parseColorToOklch` 是抛错；分量越界的写法（如 `oklch(120% 0.1 30)`、透明度大于 1）不再夹回范围，`colorParseOklch` 返回 `null`，令牌里其余颜色函数（`contrastRatio`、`mixColors`、`deriveBrandScale` 等）抛错。无彩色的色相取 0，白色写出 `oklch(1 0 0)`（原先 `oklch(1 0 89.88)`），颜色本身不变。合成、亮度、对比度、择色、混色与深浅函数照旧从 `@xihan-ui/tokens` 引入。

      | 4.x（`@xihan-ui/tokens`） | 5.0（`@xihan-ui/core/color`） |
      | ------------------------- | ----------------------------- |
      | `srgbToLinear`            | `colorSrgbToLinear`           |
      | `linearToSrgb`            | `colorLinearToSrgb`           |
      | `linearRgbToOklch`        | `colorLinearRgbToOklch`       |
      | `oklchToLinearRgb`        | `colorOklchToLinearRgb`       |
      | `parseColorToOklch`       | `colorParseOklch`             |
      | `inSrgbGamut`             | `colorInSrgbGamut`            |
      | `clampChroma`             | `colorClampChroma`            |
      | `formatOklch`             | `colorFormatOklch`            |
      | `Oklch`（类型）           | `ColorOklch`（字段相同）      |

  16. **Web Components 对话框与抽屉的语义角色改写 `dialog-role`**：`<xh-dialog>`、`<xh-drawer>` 不再把 `role` 当作配置，角色只落在 content 上，宿主不带 `role`。写过 `role="alertdialog"` 的改成 `dialog-role="alertdialog"`，代码里设 `role` 的改设 `dialogRole`；Vue 与 React 的 `role` 不变。
  17. **Web Components 通知条目的标题改写 `title-text`**：`<xh-notification-item>` 不再把 `title` 当作配置，宿主不带 `title`，悬停不出原生提示，读屏不再把标题念两遍。写过 `title="…"` 的改成 `title-text="…"`；property `titleText` 与通知服务不用改，Vue 与 React 的 `title` 不变。
  18. **树的多选改为选择模式 `selectionMode`**（Tree）：删除 `multiple`，改写 `selectionMode`（Web Components 为 `selection-mode`），取值与 Listbox 相同：`'single'`（缺省，单选不变）、`'multiple'`、新增的 `'extended'`（照文件管理器）。`multiple: true` 改写 `selectionMode: 'multiple'`（Vue 模板与 Web Components 写 `selection-mode="multiple"`）；`TreeApi` 的 `multiple` 改为 `selectionMode`，判断是否多选改读 `selectionMode !== 'single'`。TreeSelect 的 `multiple` 不变。
  19. **菜单族的选中事件改名 `item-select`**（Menu、ContextMenu、Menubar、Command、Mention）：原名 `select` 与原生 `select` 同名，输入框里选中文字时原生事件冒泡上来，Web Components 的监听会收到不带 `detail` 的「选中」。Vue 的 `@select` 改写 `@item-select`，React 的 `onSelect` 改写 `onItemSelect`，Web Components 的 `addEventListener('select', …)` 改监听 `item-select`；headless 的 `onSelect` 改为 `onItemSelect`，详情类型 `MenuSelectDetails`、`ContextMenuSelectDetails`、`MenubarSelectDetails`、`CommandSelectDetails`、`MentionSelectDetails` 改为 `MenuItemSelectDetails` 等（字段不变）。React 的 Menubar、ContextMenu、Mention 根上不再拦原生 `onSelect`，写了就照原生事件透传到根节点。Command 的 `select(value)` 方法不变。
  20. **Popconfirm 的取消事件改名 `cancel-press`**：原名 `cancel` 与原生 `cancel` 同名，文件输入框取消选择时原生事件冒泡上来，会被当成按了取消。Vue 的 `@cancel` 改写 `@cancel-press`，React 的 `onCancel` 改写 `onCancelPress`，Web Components 的 `addEventListener('cancel', …)` 改监听 `cancel-press`；headless 的 `onCancel` 改为 `onCancelPress`。React 根上不再拦原生 `onCancel`。确认事件 `confirm`、方法 `cancel()` 与部件 `cancel-trigger` 不变。
  21. **菜单族的 `item-indicator` 只当对号，行首归 `item-icon`**（Menu、ContextMenu、Menubar）：`item-indicator` 只在勾选与单选条目上出现，标准结构里由条目的第一个部件挪到最后（正文、说明、快捷键与 `item-suffix` 之后），落 Collection Item 的 `indicator` 列（`data-xh-collection-slot="indicator"`），与 Listbox、Tree 一致；`item-prefix` 插槽改落 `item-icon`，图标随条目字色走；删去条目数据里的 `indicator` 文字。迁移：给 `item-prefix` 内容写样式的改按 `item-icon` 选；手写 `ItemIndicator` 当行首图标的改用 `ItemIcon`；给 `item-indicator` 写样式改图标颜色的改写到 `item-icon`；数据里写 `indicator` 文字的改写 `icon`，要表达选中改用勾选或单选条目；按位置选部件的改按 `data-part` 选。

  另有几处不改 API、但升级后看得出来的变化：

  - 右键菜单（ContextMenu）的触发区里已有可聚焦的内容（画布、列表）时，触发区不再另占一个 Tab 位：菜单键与 Shift+F10 在那个元素上照常展开，关闭后焦点回到它。内容里没有 Tab 位时照旧由触发区占一个。
  - Web Components 的 `<xh-checkbox>`、`<xh-switch>` 宿主不再占一层盒子（`display: contents`），与 Vue / React 一样按行内排：原先在块级容器里一个宿主独占一行，要逐行排的给外层容器写排布，或给宿主写 `display`。
  - Web Components 放在 `<xh-config>` 里的对话框、抽屉与下拉，内容搬进 Portal 后照原位取配置：原先里面的元素只取全局的 `locale`、`size` 与文案，现在取包着浮层的那一层；浮层里的 `<xh-config>` 原先按系统偏好重算主题，现在承接外层的主题。
  - 组件根不写默认插槽 / 不给 children 时，原先渲出空的根，现在铺出整套缺省结构；Web Components 的元素不写部件时同样自己生成；`<xh-icon>` 只写一个空的 `root` 时也在里面生成图形，原先什么都不画。
  - Vue 的表单控件上写 `aria-label` 现在落到承担名字的部件（输入框、触发钮等）上，不再透传到根节点。
  - 渲染成 `<button>` 的部件由皮肤的 reset 层清掉浏览器缺省样式；Web Components 作者自写的 `<button data-xh-part="trigger">` 接线后同样是无壳样子，要按钮外观时把按钮（Button）当作这个部件写进去。
  - 十种内建语言包新增了若干键（如 `confirmTrigger`、`loading`、`empty`、`addTrigger`、`searchPlaceholder`）；自建语言包缺这些键时对应的字退回英文，照内建包补上即可。
  - FileUpload 点标题不再经原生激活直接弹出选择框，改为把焦点交给投放区（没写投放区时交给选择钮）；`label` 的 `for` 仍指向隐藏输入。
  - Fieldset 整组禁用时，组内 Field 的标题与说明随控件一起变淡；Scrollbar 不再随整组禁用，组内与选择器列表里的滚动条照常可用。

### Minor Changes

- 7afc700: 新增 `caretClientRect(element, index)`：给出 `<input>` / `<textarea>` 里某个字符位置的光标矩形（视口坐标，纵向是光标所在那一行，扣掉输入框自己的滚动），可以直接当浮层的虚拟锚点。多行输入按当前内容宽度软换行。

  新增表达式输入框的宿主端口类型：`ExpressionCheck`（检查函数）、`ExpressionInputIssue`，以及宿主补全来源 `ExpressionCompletionSource`、`ExpressionCompletion`、`ExpressionCompletionQuery`、`ExpressionCompletionKind`。

- 12026b1: 新子入口 `@xihan-ui/core/clipboard`：`writeToClipboard(source, text)` 往系统剪贴板写一段文本，只走 `navigator.clipboard.writeText`，接口缺席、同步抛错都翻成 promise 拒绝。`source` 给 window，或给能取出 window 的对象（`ClipboardWindowSource`，状态机的 scope 就是），设计器零件这类不在状态机里的代码也能直接用。`@xihan-ui/headless` 的 `writeToClipboard` 改为转出这一份，原来的写法照用。
- 0597fe4: `@xihan-ui/core/color` 新增不取整的浮点层：`colorSrgbToLinear`、`colorLinearToSrgb`、`colorLinearRgbToOklch`、`colorOklchToLinearRgb` 在 sRGB 编码、线性光与 OKLCH 之间换算，不取整到 8 位、不截断；`colorParseOklch` 把颜色串解析成 OKLCH，写法与越界规则同 `colorParse`，解析不了返回 `null`；`colorInSrgbGamut` 与 `colorClampChroma` 固定明度与色相、只收彩度，把颜色收进 sRGB 色域；`colorFormatOklch` 写出收过彩度的 `oklch()` 串。8 位那一层（`colorParse`、`colorRgbaToOklch`、`colorOklchToRgba` 等）改为建在浮点层上，结果不变，超出色域照旧按通道裁剪。

  `colorParse` 与 `colorParseOklch` 按 CSS Color 4 的语法认写法：rgb、hsl 的旧式写法分隔符全是逗号，rgb 三路同为数或同为百分数，hsl 的饱和度与明度写百分数；新式写法分量之间用空白、透明度写在 `/` 后面，数与百分数可混用，分量可写 `none`；oklch、oklab、color() 只有新式写法；色相写数或 `deg`、`grad`、`rad`、`turn`；十六进制要带 `#`。浏览器不认的写法返回 `null`，此前 `colorParse` 认下的分隔符混写（`rgb(1, 2 3)`）、逗号写法里数与百分数混用（`rgb(50%, 0, 0)`）、不带 `#` 的十六进制、色相写百分数、分量带别的单位与 `0x` 写法都不再认；取色器、颜色字段与颜色滑块收到这类写法照旧当作解析不出，保留草稿。颜色字段（`colorFieldNormalize`）的输入框仍认不带 `#` 的十六进制（`f00`、`ff0000`）。

  `@xihan-ui/tokens` 的颜色换算改用 core 这一份，删掉自带的那套，根入口与 `./runtime` 不再导出下表左列的名字：

  | 4.x（`@xihan-ui/tokens`） | 5.0（`@xihan-ui/core/color`） |
  | ------------------------- | ----------------------------- |
  | `srgbToLinear`            | `colorSrgbToLinear`           |
  | `linearToSrgb`            | `colorLinearToSrgb`           |
  | `linearRgbToOklch`        | `colorLinearRgbToOklch`       |
  | `oklchToLinearRgb`        | `colorOklchToLinearRgb`       |
  | `parseColorToOklch`       | `colorParseOklch`             |
  | `inSrgbGamut`             | `colorInSrgbGamut`            |
  | `clampChroma`             | `colorClampChroma`            |
  | `formatOklch`             | `colorFormatOklch`            |
  | `Oklch`（类型）           | `ColorOklch`（字段相同）      |

  随之变化的行为：

  - `colorParseOklch` 解析不了时返回 `null`，原 `parseColorToOklch` 是抛错。
  - 分量越界的写法（如 `oklch(120% 0.1 30)`、`rgb(300 0 0)`、透明度小于 0 或大于 1）不再夹回范围：`colorParseOklch` 返回 `null`，令牌里其余颜色函数（`contrastRatio`、`relativeLuminance`、`mixColors`、`deriveBrandScale` 等）抛错。
  - 无彩色（白、灰、黑）的色相取 0，不再是一个无意义的角度：白色写出 `oklch(1 0 0)`，原先是 `oklch(1 0 89.88)`，颜色本身不变。`colorLinearRgbToOklch` 的明度夹进 0–1，并多一个可选参数 `hueHint`。
  - 写法按 CSS Color 4 校验（见上文），多认 `oklab()`、`color(srgb …)` / `color(srgb-linear …)`、新式写法里的 `none` 与新式 hsl 里写数的饱和度、明度；浏览器不认的写法照旧抛错。

  迁移：把上表左列的导入改成从 `@xihan-ui/core/color` 引入右列；用到 `parseColorToOklch` 抛错的，改为判断 `colorParseOklch` 的返回值是否为 `null`。令牌的合成、亮度、对比度、择色、混色与深浅函数（`compositeColors`、`relativeLuminance`、`contrastRatio`、`meetsContrast`、`pickOnColor`、`pickAwayColor`、`mixColors`、`lighten`、`darken`、`withAlpha`、`CONTRAST_MIN`、`ON_COLOR_CROSSOVER`）照旧从 `@xihan-ui/tokens` 引入。

- b2d035f: 新增子入口 `@xihan-ui/core/color`：颜色换算的纯函数从 headless 挪到 core，`colorParse`、`colorToString`、`colorCss`、`colorSameColor`、`colorSameRgba`、`colorHexToRgba`、`colorRgbaToHex`、`colorRgbaToHsva`、`colorHsvaToRgba`、`colorRgbaToHsla`、`colorHslaToRgba`、`colorRgbaToOklch`、`colorOklchToRgba`、`colorNormalizeRgba`、`colorNormalizeHsva` 与类型 `ColorFormat`、`ColorRgba`、`ColorHsva`、`ColorHsla`、`ColorOklch` 改从这里导入，headless 不再导出它们。`colorParse` 另外认 `oklab()`、`color(srgb …)` 与 `color(srgb-linear …)`，分量写 `none` 时取 0；超出 sRGB 色域的颜色照旧按通道裁剪。取色器专用的通道、工作色与兜底色（`COLOR_CHANNELS`、`colorChannelRange`、`colorResolveHsva`、`colorHueCss`、`COLOR_FALLBACK` 等）留在 headless。

  `standaloneSvg` 导出的 SVG：会继承的表现属性与父元素的值相同时不再逐个重复，交给继承（与父元素不同时照写，哪怕等于初始值）；`fill` 与 `stroke` 的颜色换成 sRGB 的 `#rrggbb`，颜色自带的透明度乘进 `fill-opacity` / `stroke-opacity`，办公软件与矢量编辑器也能打开；认不出的颜色写法原样保留。

  迁移：从 `@xihan-ui/headless` 导入上面那些颜色函数与类型的，改为从 `@xihan-ui/core/color` 导入，函数名与行为不变。

- 8e5cb14: `@xihan-ui/core/date` 新增混合日期值的墙上时间与分桶键，报表、图表与列表按同一规则处理 ISO 字符串、毫秒数与 Date：

  - `wallClockParts(value, { timeZone? })`：读成某个时区里的年月日时分秒毫秒；字符串可以只写到年或月，没写到的部分为 null。
  - `wallClock(value, 'date' | 'datetime', { timeZone? })`：写成可按字符串比较的墙上时间，没写到的部分取最小值。
  - `bucketKey(value, unit, { timeZone? })`：按 `DATE_BUCKET_UNITS`（year、quarter、month、week、day、hour）取分桶键，如 `2026-Q4`、`2026-W42`（ISO 周），键按字符串排序即按时间排序。

  不带偏移的字符串按写下的墙上时间取；带 `Z` 或偏移的字符串、毫秒数与 Date 换算到 `timeZone`，不给时取运行环境所在的时区。缺失值得 null，不合法的值抛 `RangeError` 或 `TypeError`。

- a2eff7c: **新增** `@xihan-ui/core/hotkey` 的 `ariaKeyshortcut` 与 `parseAriaKeyshortcuts`：一组键与 `aria-keyshortcuts` 的规范写法互转。写出时修饰键用 `Alt` / `Control` / `Meta` / `Shift` 排在前面，`Mod` 按平台落成 `Meta`（macOS）或 `Control`，单个字母写大写，空格写 `Space`、加号写 `Plus`；读回来的键可以直接交给 `formatHotkey` 与 `matchesHotkey`。

  **新增** `formatHotkeyLabel`：一组键显示成的一串字，macOS 上键帽字连写（⌘⇧Z），其余平台用 + 连（Ctrl+Shift+Z）；键帽字可以换一张表。

- 618b354: `@xihan-ui/core/json` 新增 `locateJsonPath(text, path)`：在 JSON 文本里找路径指向的值，返回它在文本里的起止下标与起点的行号、列号，便于编辑框把光标移到某条问题所在的位置。路径写法同 `getJsonAt`，空路径指整个值；文本不是合法 JSON 或路径走不通时返回 `undefined`；对象里键重复时取最后一个，与 `JSON.parse` 一致。
- 6c6a669: `@xihan-ui/core/json` 新增路径文字的解析，与 `formatJsonPath` 互逆，作为整个生态唯一的路径文本语法。

  - `parseJsonPath(text)`：把 `order.items[0].name`、`[0].字段["a b"].$page` 这样的文字解析成 `JsonPath`；`parseJsonPath(formatJsonPath(path))` 总是得到原路径。首段是标识符或方括号段，其后每段是「. 标识符」或方括号段；方括号里是不带前导零的非负整数（数组下标），或 JSON 字符串（对象键）。标识符同 JavaScript，含中文与 `$`、`_` 开头（如 `$page`、`$row`）。空串解析为空路径。
  - 文字不合法、下标超出安全整数、出现 `__proto__` / `prototype` / `constructor` 时抛 `JsonPathError`，`code` 为 `invalid-path`。
  - `isJsonPathText(text)`：同一文法的格式检查，不抛异常，供字段输入框等处校验。

- 2f1f032: `@xihan-ui/core/json` 新增 `parseJsonText(text)`：按 RFC 8259 严格解析 JSON 文本，接受的写法与 `JSON.parse` 相同，失败时不抛异常，而是返回原因码（`unexpected-end`、`unexpected-token`、`invalid-string`、`invalid-number`）与出错处的下标、行号和列号，便于在编辑框里标出第几行第几列出了什么错、按语言生成提示。
- 88a9bfa: `@xihan-ui/core/json` 新增按路径读写与几个通用小工具，供读写模板、表单值这类纯 JSON 数据的地方共用。

  - 路径：`JsonPath` 由对象键（只认自有属性）与数组下标组成；负数、小数与 `__proto__` / `prototype` / `constructor` 段一律视为不合法。
  - `getJsonAt(root, path)`：读取路径处的值，路径不存在时为 `undefined`。
  - `setJsonAt(root, path, value, { createMissing? })`：以不修改原值的方式写入，返回新根与原值，未改动的部分沿用原引用；`value` 为 `undefined` 时删除对象键；没有变化时返回同一个根。缺少中间层时默认报错，显式传 `createMissing` 才补成空对象。失败时抛 `JsonPathError`，`code` 为 `invalid-path`、`path-not-found` 或 `invalid-value`。
  - `isJsonPathPrefix(path, prefix)`、`formatJsonPath(path)`（写成 `lines[1].price` 这样的文字）。
  - `changedJsonPaths(before, after)`：列出两个值之间变化的最小路径集合。
  - `isJsonValue(value)`：类型守卫；`deepFreeze(value)`：深冻结并返回同一个值；`appendJsonPointer(pointer, token)`：按规范转义并追加 JSON Pointer 片段。

- 6c7b077: 新增子入口 `@xihan-ui/core/json`：JSON 值的类型与纯函数，零依赖，供读写模板、配置这类纯 JSON 数据的地方共用。

  - 类型：`JsonPrimitive`、`JsonArray`、`JsonObject`、`JsonValue`。
  - `isPlainObject(value)`：原型为 `Object.prototype` 或 `null` 的普通对象（数组不算）。
  - `findJsonViolation(value, pointer?)`：找出第一处不是 JSON 的位置，返回它的 JSON Pointer；非有限数字、`undefined`、函数、`Date` 等非普通对象与循环引用都算非法，同一对象被多处引用不算循环。
  - `cloneJson(value)`：深拷贝，结果不与输入共享对象或数组。
  - `jsonEquals(a, b)`：按值比较，对象与键顺序无关。

- e97f80a: **新增** `@xihan-ui/core` 子入口 `./options`：选项与选项树的结构校验 `findOptionViolation` 与类型 `OptionViolation`、`OptionViolationCode`、`OptionViolationOptions`。这几个名字本周期先加在 `@xihan-ui/headless`，发版前挪到 core，headless 不再导出（4.2.0 没有发过它们，没有要迁移的写法）。
- 26c5a1f: Core 新增页面级的礼貌播报器 `announce(message, { document? })`：整页一个视觉隐藏的 `role="status"` 播报区，第一次播报时挂到 `body` 末尾；每次先清空、隔一拍再写，同一句话连播两次也会再读，写下约 7 秒后清空；挂在 `body` 下，模态浮层打开时照旧可读；页面上装了几份 core 也共用同一个。组件自带的播报（剪贴板、走马灯、审批）不变，不属于某一个组件的页面级播报改用它。视觉隐藏的内联样式 `VISUALLY_HIDDEN_STYLE` 的真源移到 core 并从 core 导出，headless 照旧转出同一个值。
- 0ad19a5: 新增子入口 `@xihan-ui/core/rich-text` 与 `@xihan-ui/core/rich-text-dom`：结构化的富文本模型，整份是 JSON，不含 HTML。

  - 模型：块有段落、标题（1–3 级）、列表（有序或无序，最多嵌套三层）与分隔线；行内有文字、行内字段与换行；行内样式有粗体、斜体、下划线、删除线、颜色、底色、字号（pt）、字体、上下标与链接。
  - `parseRichTextHtml(html)`：不依赖 DOM，按白名单把 HTML 换成模型，标签写法按浏览器的宽松规则读；不认识的标签去掉标签、保留文字，script、style、iframe、img 等连同内容去掉，没过 `toSafeLinkHref` 的链接只留文字，丢掉的东西按类别与名字计数记在 `dropped` 里。
  - `checkRichTextDocument(value)`：不抛异常，返回全部问题 `{ code, path }`；不认识的块、行内类型、样式键与多余的键都报出来。
  - `serializeRichTextHtml(document)` 写出转义后的 HTML，读回得到同一份模型；`richTextPlainText(document)` 给出纯文字。
  - `renderRichText(doc, document, { field? })`（`rich-text-dom`）按模型生成 `DocumentFragment`，只用 `createElement`、文字节点与 `setAttribute`，样式只写合法的值。

- ee8a148: `@xihan-ui/core/url` 新增 `toSafeLinkHref(value)`：把一个值收成可以当链接地址用的串，放行 http、https、`mailto:`、`tel:` 与不带协议的相对地址（含 `#锚点` 与 `?查询`），`javascript:`、`data:`、`blob:`、`file:` 等其余协议、非字符串与空串返回 `undefined`。去掉首尾空白与控制字符、删去串中制表与换行的规则与 `toSafeImageSource` 相同，返回处理后的串。
- 9553398: 新增子入口 `@xihan-ui/core/svg-export`：`standaloneSvg` 把页面上的 SVG 克隆成能单独打开的一份，计算出的填充、描边、字体等写成属性，设计令牌与 `currentColor` 换成具体值；`serializeSvg` 写成 `.svg` 文本；`rasterizeSvg` 按倍率与底色栅格化成 PNG `Blob`。图表、流程图这类用 SVG 画的内容导出图片共用这一套。
- 2dd6d2f: `@xihan-ui/core` 新增子入口 `@xihan-ui/core/template`，提供 `{{path}}` 文本模板。占位里只写数据路径，不写表达式。

  - 路径写法与 `@xihan-ui/core/json` 的 `formatJsonPath` 相同，由 `parseJsonPath` 解析：标识符之间用 `.` 连接，下标写成 `[0]`，不是标识符的键写成 `["unit price"]`。以 `$` 开头的宿主变量（例如页码 `{{$page}}` / `{{$pages}}`）按普通键处理。
  - `parseTextTemplate(source)` 切出原样文本与路径占位，问题一次全部给出，有三种：
    - `unclosed-placeholder`：占位没有闭合。
    - `empty-placeholder`：占位为空。
    - `invalid-path`：路径不合法，在占位里写表达式也报这一条；与 core/json 的 `JsonPathError` 同名同义。
      有问题的占位按原样文本保留。
  - `fillTextTemplate(template, data, { display? })` 按数据替换占位，也可以直接传入已解析的模板。读值方式与 `getJsonAt` 相同。读到对象或数组时，占位得到空串，路径记进 `nonScalar`。
  - `displayText(value)` 是缺省的显示规则，单独公开，宿主在模板之外显示单个数据值时与模板保持一致：`null` 与 `undefined` 为空串，字符串原样，有限数字、布尔与 `bigint` 转字符串，非有限数字与无效日期为空串，`Date` 转 ISO 文本；对象、数组等不能直接显示的值返回 `undefined`。

- 89fa2e4: `@xihan-ui/core` 新增子入口 `@xihan-ui/core/url`，提供 `toSafeImageSource(value)`：把一个值收成可以安全当图片地址用的串，放行 http(s)、`blob:`、以 `data:image/` 开头的内联图片与不带协议的相对地址，其余协议（如 `javascript:`、非图片的 `data:`）、非字符串与空串返回 `undefined`。判定前按浏览器解析 URL 的规则去掉首尾的控制字符与空格、删去串中的制表与换行，`java\nscript:` 这类写法拼不出被挡的协议。

  `@xihan-ui/headless` 的 Watermark 改用它判定 `image`：串中夹着制表或换行、去掉后是被挡协议的地址，现在同样不印也不去取。

- e5bef70: core 新增页面级窗口叠放序 `getWindowStack(doc)` 与类型 `WindowStack`：`raise(key)` 提到最上面、`remove(key)` 移出、`depthOf(key)` 从上往下数第几扇（最上 0，不在栈里 -1）、`subscribe(fn)` 订阅变化；按 Document 各一份，页面上几份 core 共用，不进层栈。

  浮动面板（Floating Panel）接上叠放序：几个面板同时开着时，后展开的在上面，在哪个面板上按下或焦点进到哪个面板里，哪个就提到最上；收起或卸载时移出。定位层的私有层号 `--xh-_layer` 取抽屉层减去从上往下数的序号（最上面的就在抽屉层上，往下每一扇减一），最上面的面板仍在模态层之下；写了 `--xh-floating-panel-layer` 就按写的来。

- fc568ed: 诊断码表新增 `designerExtensionConflict`（`designer.extension-conflict`）：设计器扩展的 id、命令、快捷键、编辑方式或导入导出 id 重名时报。
- c151baf: **新增** `@xihan-ui/core/options` 的 `findOptionViolation` 新增选项 `isValue`，换掉缺省只收字符串的 `value` 检查，不合要求报 `invalid-value`；重复按 `Object.is` 判。供取值不是文字的选项列表（如报表参数候选项）用。
- 3170011: **新增** 字段数组开了 `movable` 时每行多一颗拖动把手 `item-drag-trigger`，按住把这一行拖到别处换位。

  - 拖动由排序（sortable）的状态机驱动：其余各行实时让位，拖到边缘自动滚动，松手后这一行从松手处收进新位置，值按 `{ type: 'move', from, to }` 换位，与上移、下移走同一条路径，同受 `movable`、禁用与只读约束。列表与表格两种排布都能拖。
  - 把手只接指针：不占 Tab 位、对读屏隐藏，键盘与读屏照旧用上移、下移。
  - 删掉的行在原处淡出时照常拖别的行：淡出的替身不算一项，照样播完退场。
  - 新部件：Vue / React 的 `XhFieldArrayItemDragTrigger`，Web Components 的 `item-drag-trigger` 部件。标准结构开了 `movable` 时把手依次是拖动、上移、下移、删除。`FieldArrayApi` 加 `dragging` 与 `getItemDragTriggerProps`，`FieldArrayItem` 加 `canDrag`。
  - 自己组装时：`connectFieldArray(service, normalize, drag)` 的第三个参数是按 `fieldArrayDragProps(service)` 跑的 sortable 机器，容器与项用 `fieldArrayDragContainer`、`fieldArrayDragItems` 接到它的 refs 上。
  - sortable 的 refs 加 `getItemEls`：嵌在别的组件里、项是那个组件的部件时由适配器给出项节点；离场替身一律不算一项。
  - core 的 `trackListMotion` 的 `reflow` 可以给函数，每批变更现问一次：拖动放下的那一批换位由拖动那一套滑过去，列表动效这一批不再补偿。
  - 皮肤：`field-array.css` 加拖动把手的抓手字形与手型、拖着的那一行（承载面底色、lifted 海拔，高对比档描一圈 Highlight 轮廓）与让位过渡，新增覆盖槽 `--xh-field-array-item-bg-dragging`、`--xh-field-array-item-shadow-dragging`、`--xh-field-array-drag-grip-w`、`--xh-field-array-drag-grip-h`。这份皮肤去注释压空白后从 14463 字节涨到 16690 字节。

- 8e8108e: 快捷键工具移到 core 的新子入口 `@xihan-ui/core/hotkey`：`formatHotkey`、`matchesHotkey`、`detectKbdPlatform`、`resolveKbdPlatform` 与类型 `KbdPlatform`、`KbdResolvedPlatform`、`HotkeySegment` 从 `@xihan-ui/headless` 移过去，headless 不再导出它们，改从 `@xihan-ui/core/hotkey` 引入。子入口另有键名表的查法 `keyText` / `KeyTextTable`、英文键名与键帽字 `HOTKEY_TEXT_EN_US` 与类型 `HotkeyText`。`matchesHotkey` 只读按键的 `key`、`code` 与四个修饰键（类型 `HotkeyEvent`），不要求是 `KeyboardEvent`。
- 1c1616d: 列表删掉一行时，原处淡出的替身显示删除前的内容：替身里克隆出来的库内元素不再接线、不再重建标准结构，经属性写入的值（如只写宿主、由元素铺出结构的 `xh-text-field`）不会被新实例写回空。字段数组的列表排布与表格排布、标签输入、标签组等用列表动效放替身的组件一样受益。

  - core：新增导出 `GHOST_ATTR`（`data-xh-ghost`），`trackListMotion` 在离场替身插进文档之前写上它。
  - web-components：元素在 `GHOST_ATTR` 标记的替身里时不接线。

- 85f6ab9: 新增诊断码 `wc.structure-takeover-order`（标准结构里可接管的部件没有排在 root 末尾）与 `wc.unregistered-element`（标准结构生成了还没注册的库内元素）。
- 1ac7d41: 引导新增 `boundary`，把引导限在一块区域里，写法同步骤的 `target`（选择器、元素或返回元素的函数；Web Components 的同名属性只收选择器）。遮罩只盖这块区域，高亮框连同暗幕裁在区域里，居中步摆在区域中间，气泡以区域为界避让。区域外照常可读可点，焦点不困在气泡里，对话框也不标 `aria-modal`。引导途中，区域里新开的层（如抽屉）排在引导之下，Esc 仍先收起引导。不给或取不到时照旧是整个视口。

  配套的两处底层能力：

  - 定位引擎的选项加 `boundary`：可用区域再与这块区域的矩形取交集，翻面、避让与可用空间都以交集为界。
  - 层栈的层加 `covers`：之后在这块区域里新开、又不开在本层内容里的层，排在本层之下。

- c833fbd: Web Components 的 `<xh-config>` 作用域跟着浮层走：对话框、抽屉、下拉面板等打开后内容搬进 Portal 落点，里面的元素照它们在原来 DOM 里的位置取配置，读到包着浮层的那一层 `<xh-config>` 的 `locale`、`size`、`translations`、`scrollRoot` 与 `portalContainer`，与 Vue / React 浮层沿组件树取配置一致；打开期间改这一层的配置，搬走的元素跟着更新。浮层里再放的 `<xh-config>` 承接外层的视觉环境，只改自己声明的轴；禁用的 `xh-fieldset` 压进组里开的浮层内容，legend 里开的不受。此前搬走的元素只剩全局配置：局部文案与尺寸在对话框里回到全局，浮层里的 `<xh-config>` 按系统偏好重算主题、盖掉外层的深色。

  Core 的 Portal 视觉桥活着期间把实例壳登记为来源的逻辑子节点，新增 `logicalParentElement(node)`（走到实例壳时返回它的来源，其余节点返回 `parentElement`）与 `logicallyContains(ancestor, node)`（DOM 上包含，或经实例壳在逻辑上包含）。登记挂在 Document 上，页面上装了几份 core 时读到的是同一份。

### Patch Changes

- b1cec7e: 浮层落焦时只整段选中单行文本类输入框（text、search、url、tel、email、password、number）的内容：第一个可聚焦元素是多行的 textarea 时只把焦点放上去，不再全选里面的文字，勾选框这类 input 也不再调 `select()`。对话框、抽屉、弹出层等用焦点作用域的组件三端一样。
- b977c24: 浮层层级栈的先后不再只看登记先后：新登记的层如果开在另一层的内容里（它的根节点或某个分支，比如触发器、输入框，落在那一层的根节点之内），就排在那一层之上；已登记的层开在新层的内容里时，新层排到它们之下，不管谁先登记。对话框和里面缺省展开的下拉、或一打开就弹出候选的输入框同一刻打开时，浮层先登记，原先会排在对话框下面、被对话框盖住，Esc 先关对话框；现在浮层在上，Esc 先关浮层。没有嵌套关系的层照旧按登记先后排。
- bd8c498: 浮层层级栈（`getLayerRegistry`）、Esc 与外部点击的派发、焦点域与焦点哨兵、滚动锁、`aria-hidden` 引用计数改为页面级单例：实例挂在 Document 上，页面上同时装了几份 `@xihan-ui/core`（应用与设计器各自打包、或装了两个版本）时，Vue、React 与 Web Components 的浮层仍在同一个栈里，谁后打开谁在上面，焦点与 Esc 只作用在最上层，滚动锁与 `aria-hidden` 不会被另一份提前放开。此前每份 core 各有一份，各自从 0 数层级，后开的对话框可能被先开的盖住。
- 9e56caf: 滚动锁（`acquireScrollLock`）在同一页面里允许不同目标同时锁住：同一个规范化目标的并行锁照旧共用一把、按句柄计数；不同目标各锁各的，谁先释放都只还原自己那处。此前已锁住一个目标时再锁另一个会直接抛错。应用经配置给了 `scrollRoot`（锁布局里的滚动容器）、另一份配置（如 Web Components 的全局配置）没给时，外层对话框锁滚动容器、里层对话框锁页面，里层的整套浮层初始化因此失败：没有层级、焦点与 Esc，被外层盖住，从触发钮点开会立刻收起。
- def27eb: 快捷键的符号键命中按键盘实际行为判定：没写 Shift 的符号键（如 `['+']`、`['Mod', '=']`）只比按出来的字，Shift 按没按下都算，美式键盘上按 Shift 加 = 得到的 `+` 能命中 `['+']`；写了 Shift 的符号键（如 `['Mod', 'Shift', ']']`）按美式键盘上的物理键位比并要求按着 Shift，按出来是 `}` 也命中。字母与数字的命中不变，`formatHotkey` 的显示不变。`<xh-kbd>` 的注册与设计器扩展的命令快捷键都随之生效。
- 2b8f101: 层级栈的乱序诊断 `core.layer.dispose-not-top` 不再误报。开着的下拉被外面的一次点击收起、同一次点击又打开了抽屉或对话框时，下拉的层要等退场播完才释放，这时它已经压在新层下面，原先只要释放的不是栈顶就报一条 error；现在只在释放的层上面还压着开在它里面的层时才报，诊断明细新增 `nested`，列出那几层的 id。谁开在谁里面按登记那一刻的 DOM 记下，释放时节点已经卸掉也照样判得出。
- Updated dependencies [d4f17ae]
  - @xihan-ui/motion@5.0.0

## 4.2.0

### Patch Changes

- @xihan-ui/motion@4.2.0

## 4.1.0

### Patch Changes

- @xihan-ui/motion@4.1.0

## 4.0.1

### Patch Changes

- @xihan-ui/motion@4.0.1

## 4.0.0

### Minor Changes

- 2724f92: `trackListMotion` 新增 `exiting` 选项：条目被删时已经在播自己的退场、或已经播完（例如通知卡片的 dismissing / unmounted），返回 `true` 就不放离场替身。自己带退场的条目播完常与宿主删节点落在同一次渲染里，还没来得及藏起就被删了，不认这一位会再放一个替身重播一遍。
- 3473495: `trackListMotion` 新增两个选项：

  - `reflow`（缺省 `true`）：传 `false` 时只做到达与离场替身，留下来的条目不做换位补偿，给位置另有一套测量自己排、自己过渡的集合用（通知叠成的一摞）。
  - `wrapped`（缺省 `false`）：条目外面包着作者节点、宿主删的是外壳时传 `true`（Web Components 的卡片元素），被删外壳里面的条目同样放离场替身。

### Patch Changes

- 0116647: `trackListMotion`：`channel: 'transform'` 时，同一批里新到的条目跟着离它最近、换了位的那个条目一起换位。此前新条目一插进来就停在终点，它前面那个还在从旧位置往终点滑，两者会叠在一起（贴底的一列每来一条、贴顶的一列满员挤掉最旧那条时都这样）。translate 通道不变。
- 018b5b1: `trackListMotion`：条目选择器带祖先限定时（例如「某一摞里的卡片」），删掉的条目此前一律不放离场替身——回调时节点已离开文档，带祖先的选择器在它身上匹配不上。现在先按上一轮量过排布位的已知条目认。
- c2dc637: `trackListMotion`：

  - `wrapped: true` 时另盯 `data-scope` / `data-part`：Web Components 外壳里的部件升级后才写上身份，插入那一轮选择器认不出它，身份写上、这时才匹配上的条目同样算新到。不包外壳的集合不盯，首屏内容不会被当成新到。
  - `channel: 'transform'` 时新到的条目跟着离它最近、正在换位途中的那一个一起走（此前只认同一批里换了位的），身份晚一轮才认出的条目也跟得上。

- 6cf0550: `trackListMotion`：`channel: 'transform'` 时，进场关键帧还没播完的条目照样做换位补偿。此前不论通道一律跳过正在播关键帧的条目，可 transform 上的换位与写在 translate 上的关键帧本来就互不覆盖；跳过会让推入途中的条目在列表变化时原地一跳。translate 通道照旧跳过。
- Updated dependencies [b3153a4]
  - @xihan-ui/motion@4.0.0

## 3.2.0

### Minor Changes

- 831acc9: 每个角色节点另带皮肤挂载类 `xh-scope-<组件名>`，与 `data-scope` 一一对应（`data-scope="dialog"` 的节点带 `xh-scope-dialog`）。解剖产出的 attrs 多一项 `class`，Vue 与作者的 class 合并、React 落成 `className` 并与作者的拼接、Web Components 按词增删不覆盖作者写的类；asChild 把部件属性合进自带解剖的子节点时，挂载类随 `data-scope` 一起让位，一个节点不会同时吃两个组件的皮肤。core 新增导出 `SCOPE_CLASS_PREFIX`、`scopeClass()` 与 `stripScopeClass()`。

  挂载类是皮肤产物改以类名领头的前提：浏览器按类名给规则分桶，属性选择器只按属性名分桶，几千条以 `[data-scope=…]` 领头的皮肤规则挤在同一个桶里，每个组件节点每次样式重算都要逐条试一遍。`data-scope` / `data-part` 仍是公开的样式契约，作者的覆盖写法不变。节点的 class 属性因此多了一个词：对 DOM 做快照或精确比对 `className` 的测试需要随之更新。只用 `@xihan-ui/styles`、自己书写标记的页面，要给每个带 `data-scope="x"` 的节点补上 `class="xh-scope-x"`，否则皮肤不命中。

### Patch Changes

- a566f82: 液态面协调器只在真有液态成员时挂文档级监听：部件登记后若材质轴不是 `liquid`，只留一个盯材质轴的观察者，滚动、指针移动、按下、尺寸与过渡结束这组监听等到某个成员（或它的祖先）切到 `liquid` 才挂上，切走或撤走最后一个液态成员即摘掉；没有液态成员时取样也直接返回，不再做全文档 `[inert]` 查询。缺省 standard 材质的页面上，挂着液态导航部件时每个滚动帧、每次指针移动不再为它们排帧。
- 3f54a40: 模态浮层的背景失活改为只打 `aria-hidden`，不再给背景打 `inert`。`inert` 会让浏览器把被罩住的整棵子树（通常是整个应用根）的样式重算一遍：四千多个节点的后台页面上，打开、关闭一个模态抽屉各多出 40–55 毫秒的长任务，页面越大越慢；`aria-hidden` 不进样式计算，开销与页面大小无关：

  - `hideOutside` 给背景兄弟写 `aria-hidden="true"`（按引用计数叠加，撤销时写回原值），实时区域（`aria-live`、`role="status"` / `alert` / `log`）、脚本与样式节点不藏，模态开着时播报照旧；焦点还留在被藏起的背景里（展开中才切成模态之类）时照 `inert` 的样子放掉，不停在读屏读不到的地方；豁免标记 `data-xh-inert-exempt` 的名字与语义不变。
  - 键盘仍由焦点域收在浮层里；指针由遮罩拦下。没有遮罩的模态层（模态 Popover，或没放遮罩的对话框）在自己的定位层里垫一块铺满视口的透明底板（`data-xh-modal-underlay`，`z-index: -1`，画在本层自己的层叠上下文里），点在底板上即层外交互、照常收起，背景上的控件收不到这次点击。
  - 两件事都与页面大小无关，展开时随宿主提交当场施加、关闭时当场撤下再归还焦点，不再推迟到首帧之后；背景读屏与查找不再晚一两帧消失，关闭后焦点也不再晚两帧回到触发器。

  背景不再 `inert` 后，页内查找（Ctrl+F）与文本选择能落到模态下面的内容上。

- b33ae37: Portal 视觉桥按「哪些自定义属性真的变了」判断 inline 样式变更，模态浮层开合不再让全页浮层整批重算。此前祖先链上的 style 变更只要前后任一侧含 `--` 就重算：应用把主题变量写在文档根上时，根上任何样式改动都算；滚动锁定往文档根写的 `--xh-scroll-lock-gutter` 也让页面上每一台桥各同步一遍，打开一个抽屉或对话框要多付几百毫秒主线程。现在只改普通属性的变更直接放过；改了自定义属性、但落在壳也继承得到的公共祖先（文档根、body）上时，来源与壳各自继承到同一个新值，同样放过——除非这个名字在样式表里被壳复现不出来的规则声明过、被这些声明经 `var()` 引用、或被来源一侧独有的祖先 inline 声明或引用，这几种照旧重算。样式表读不全或链穿过影子根时判不准，仍按原样重算。

  新增诊断码 `portal.unreadable-stylesheet`：文档里有读不到规则的样式表（跨域且没以 CORS 加载）时点名报出。这类表会让视觉桥的样式索引整份作废，浮层同步退回整表枚举、祖先上任何 class 变化都重算，此前悄无声息；给它加 `crossorigin` 并让来源回 `Access-Control-Allow-Origin` 即可恢复。

  来源被摘下文档期间（缓存页离开时整块搬进缓存容器之类）视觉桥不再重算：计算样式读不到东西，照算只会把壳上的环境清空、挂回来再整套写回。现在只把观察挪到摘下后的那条链上，壳原样不动，挂回文档时那次换父记录触发正常重算。

  滚动锁没让出宽度（页面没有滚动条，或已用 `scrollbar-gutter: stable` 预留）且文档根上原本没有 `--xh-scroll-lock-gutter` 时，不再往根上写 `0px`：根上的自定义属性一变，整份文档的元素都要重算样式，大页面每次开关模态浮层各白付几十毫秒。消费方本就要带 `0px` 回退值（锁外这个变量同样不存在）；根上已有业务写的值时照常覆盖并在释放时还原。

  - @xihan-ui/motion@3.2.0

## 3.1.0

### Minor Changes

- fc9c306: Carousel 在开发期核对张数：挂载后与 `slideCount` 改写时，若渲染出来的条目比 `slideCount` 多（常见是漏传、按 0 张处理），经诊断通道报 `carousel.slide-count-mismatch` 并在控制台告警，不必再靠读文档排查「没有指示点、翻页禁用、播报总数为 0」。按需渲染时 DOM 里的条目少于张数是正常的，不报。core 新增诊断码 `DIAGNOSTIC_CODES.carouselSlideCountMismatch`。

### Patch Changes

- @xihan-ui/motion@3.1.0

## 3.0.0

### Major Changes

- f7cec9b: 减弱动效改按元素判断，容器上的 `data-motion` 对 JS 驱动的滚动同样生效：

  - 贴底（`createStickToBottom`）的回到底部按滚动元素所在的作用域决定平滑还是瞬移。
  - `resolveScrollBehavior(behavior, scope, target?)` 新增可选的滚动目标，给了就按它判断；`scrollBlockTo` 把容器（整页时是 `scrollingElement`）传进去。
  - 删去 `RuntimeConfig.reducedMotion` 与 `createRuntimeConfig` 的同名选项：它只按窗口判断、看不到容器上的作用域，唯一的消费者（贴底）已改为按元素读 `resolveMotionPreference`。要强制减弱动效，在容器上写 `data-motion="reduce"` 或调用 `setMotionOverride('reduce')`。

- e90cad8: 减弱动效下退场不再瞬时：Presence 照样等退场动画播完，减弱档的退场关键帧去掉位移、只剩 120ms 淡出，浮层、对话框、抽屉等在减弱动效下先淡出再卸载。Presence 不再读减弱动效偏好，`createPresence` 的 `config` 选项随之删除，调用处去掉这一项即可。

### Minor Changes

- f660e16: `cartesian-chart` 新增注释 `annotations`：画在数据之外、帮读者读数的参照。

  - `line` 参考线、`band` 参考带：`axis` 取 `x`（自变量轴）或 `y`（数值轴），与屏幕方向无关；值计入所在轴的定义域，数据之外的目标值也看得到。参考带垫在数据之下，参考线是结构色的虚线。
  - `point` 标出某个系列的最大、最小、最后一个或指定 x 上的数据（一圈环加值）；`average` 是系列均值处的平均线；`trend` 是最小二乘直线（虚线）或尾随窗口的移动平均（点线，`window` 缺省 3）。它们取所属系列的颜色，随系列淡出与隐藏。
  - 标签缺省写值，与数据标签一起按重要性落位且注释优先；贴着绘图区边缘时翻到线或点的另一侧。
  - 新部件 `annotation`、`annotation-label`，带 `data-kind`（趋势线另带 `data-method`），都 `aria-hidden`；摘要末尾写出参考线、参考带与平均线，新增文案 `referenceLabel`、`averageLabel` 与模板 `annotationSummary`（缺省导出 `defaultCartesianAnnotationSummary`）。
  - 诊断码新增 `chart.annotation-target`：注释指向不存在的系列、不在轴上的类目时按提醒报出，只少画这一条。

- 25ccc68: `cartesian-chart` 新增箱线系列 `mark: 'boxplot'`，另有小提琴画法。

  - `y` 写字段名时同一个 x 上的全部行是一组原始值，按 R-7 求四分位，须线到 1.5 倍四分距以内最远的点，其外为离群点（`outliers: false` 时须线直达两端）；`y` 写成 `{ min, q1, median, q3, max }` 时直接用算好的五数，五个数须依次不减，否则报 `chart.invalid-range`。
  - 新部件 `box`（箱，可聚焦）、`whisker`、`median`、`outlier`：箱铺系列色的淡洗并描出轮廓，中位线加粗，离群点是空心小圆；`box` 上写 `data-style="box|violin"`。
  - `style: 'violin'` 用核密度画出每组分布的对称轮廓，宽度按整个系列里最大的密度归一；要原始值，否则报新诊断码 `chart.violin-raw`。
  - 可及名与提示框按新文案 `boxLabel` 写出五数，数据表五数与离群点各一列（列名 `boxColumns`），锚点落在中位数。

- 6dec15e: `cartesian-chart` 新增 K 线系列 `mark: 'candlestick'`。

  - `open` / `high` / `low` / `close` 四个字段，系列 `id` 缺省取收盘字段；自变量轴缺省是类目轴，数值轴盖住最低与最高价、不强制含 0。
  - `style` 缺省 `candle`：新部件 `wick`（影线，最低到最高）与 `candle`（实体，开盘到收盘，十字星至少一像素高）；`ohlc` 是美国线，整根线就是 `candle`。标记上写 `data-trend="rise|fall"` 与 `data-style="candle|ohlc"`，取涨跌色；强制色下涨空心、跌实心。
  - 实体是可聚焦的数据标记：可及名与提示框按新文案 `ohlcLabel` 写出四个价，数据表开高低收各一列（列名 `ohlcColumns`），锚点落在收盘价。
  - 诊断码新增 `chart.ohlc-range`：最低价高于开盘或收盘、最高价低于开盘或收盘。

- a85b582: 直角坐标图接受列式数据，百万点的折线、K 线、柱与散点照样跟手。

  - `data` 可以是 `createColumnStore({ fields, columns })` 建的列式数据仓（headless 与三个适配器都转发这个函数及其类型），每个字段一列 `Float64Array`，缺失写 `NaN`，日期写时间戳；系列照常用字段名取列。
  - 列式数据走独立的大数据管线、总是画在画布上：折线与面积按像素列 M4 降采样（尖峰不丢），K 线与柱窄于 3px 时按 2 的幂根一组合并（组按序号对齐），散点按 2px 格稀疏；拾取在有序的自变量列上二分、散点走像素网格；提示框、可及名、键盘与数据表用原始数据。
  - 数据表超过 500 行时按自变量区间聚合成不超过 100 行，表题按新文案 `translations.aggregatedCaption` 注明聚合了多少行；摘要由分块极值直接算。
  - 不支持的写法报 `chart.columns-option`，共用的自变量列乱序报 `chart.columns-unsorted`，整张图不画。
  - 新写法：`xAxis.ordinal`（列式数据按数据点等距排列、跳过休市）、`yAxis.fit: 'window'`（数值轴只按缩放窗口里露出的数据取，两种数据都支持）、柱的 `trend: [from, to]`（按两个字段的涨跌取色，两种数据都支持）。等距排列写在对象数组上、`trend` 与瀑布同写报 `chart.option-conflict`。
  - core 新增诊断码 `chart.columns-option`、`chart.columns-unsorted`、`chart.option-conflict`。

- a72c5bb: CartesianChart 的坐标轴新增比例尺与时区：

  - `scale` 新增 `sqrt`、`pow`（指数写 `exponent`，缺省 1）与 `symlog`（对称对数，常数写 `constant`，缺省 1）：数值轴与连续的自变量轴都可以用，跨越正负、含 0 的长尾数据交给 `symlog`。新增类型 `CartesianContinuousScaleKind`。
  - 时间轴的 `timeZone`（IANA 名）：刻度按那个时区的墙上时间排，刻度标签、提示框、可及名与数据表里的日期都按它写。
  - 参数无效（幂指数不是正的有限数、对称对数常数不是正数、时区名无效）时报新增的诊断码 `chart.scale-param`，与其余规格问题一样整张图不画。

- 41a393e: **新增** 图表内核：各图表组件共用的数据身份、详情载荷（`ChartDatumDetails`）、文案（`CHART_TRANSLATIONS`、`defaultChartDatumLabel`、`defaultChartSummary`）、度量读取、键盘意图、提示框落点与共享状态片段。诊断码新增 `chart.*` 一组：缺少可及名、字段不存在、系列 id 重复、系列超过 8 个、分类色与语气色混用、色槽越界、堆叠方式冲突、对数轴定义域非正、柱的基线不在 0、占比含负值。
- fac80f7: 为 Tree、Listbox、Select、Combobox 与 Transfer 增加 CollectionVirtualizer 正式接线协议；完整集合继续负责键盘、检索、选择与 ARIA 位置，Virtualizer 只裁剪窗口 DOM，并在目标条目挂载后完成焦点交接。
- 4e619a5: `trackArrivals` 新增 `reveal` 选项：取 `'instant'` 时撤掉 `hidden` 重新露出来的条目打上 `data-instant` 直接呈现，不算新到；缺省 `'arrive'` 行为不变。
- e19c0b4: 新增子入口 `@xihan-ui/core/date`：不带时区的日期值 `PlainDate` / `PlainTime` / `PlainDateTime`，公历加减、差值与取整；时区换算（`today` / `now` / `toDate` / `fromDate`，夏令时跳过与重复的时间按 `disambiguation` 取舍）；按地区划分的周（周首日与周末取自 Unicode CLDR 48，各浏览器一致）；月、季度、年的边界与 ISO 周反查；以及结果与时区无关的格式化器 `createDateFormatter`。命名、取值范围与越界规则沿用 Temporal，用法见文档「日期与时间」。
- 3092b47: 新增 `glideBy` / `glideFrom`：条目沿 transform 播一段换位（时长与曲线读元素上的 move / continuous 令牌，减弱动效下直接到位，上一段没走完时接着走）。`trackListMotion` 新增 `channel: 'transform'`，给 translate 另有用途、过渡清单又归别处的条目换位用。
- d210959: 新增导出 `HOVER_INTENT_OPEN_DELAY`（100）与 `HOVER_INTENT_CLOSE_DELAY`（300）：`trackHoverIntent` 的 `openDelay` / `closeDelay` 缺省值改由这两个具名常量给出，取值不变。依赖悬停意图时长的组件（Menu 子菜单缺省、SideNav 折叠态悬停弹出）与它同源。
- 65d6fc3: `@xihan-ui/core/visual-environment` 新增液态面 `trackLiquidSurface(el)`：同一文档的液态部件共用一个协调器，只在最近祖先的 `data-material` 为 `liquid` 时生效。它按部件下层的计算底色与作者声明（`data-xh-backdrop="light | dark"`，杂乱时加 `data-xh-backdrop-busy`）在部件上写 `data-xh-ink` 选色调（相对亮度 0.179 ± 0.04 滞回），下层均匀时写 `data-xh-liquid-clarity="clear"`；细指针下把光源方向写进 `--xh-_liquid-light-x/-y`，减弱动效时不跟随；Chromium 内核下以 SVG 位移滤镜折射边缘，其余引擎、超过 640 × 120 或同一视口超过 3 个时只模糊。返回的清理函数撤回写过的全部属性、行内样式与滤镜库。

  Portal 视觉桥把材质轴 `data-material` 一并投影到实例壳。

- 467c967: `trackListMotion` 新增 `onReflow`：一批变更里有条目换了位时回调，跟着条目走的东西（如 Tabs 的指示条）据此一起滑过去。
- bc8120d: 新增列表动效原语 `trackListMotion(container, { item, initial })`：在 `trackArrivals` 的到达规则之上，接住条目的离场与换位。条目被宿主移出文档时，在原位置放一个退场态的替身（摘掉 id、表单名与 `data-xh-part`，`inert`、`aria-hidden`、`data-state="closed"`，绝对定位在原排布位），等它身上实际起播的退场动画播完再移除；留下来、排布位变了的条目先写反向的 `translate`，再交给皮肤的 `translate` 过渡回到新位置。同一批变更里被挪了位置的已知条目算换位，不算到达。时长与曲线全部由皮肤的令牌给出。
- 768b06f: 新增行为原语 `trackAppearance(el, release, { adopted })`：单个节点的出现随页面首屏就在时保持 `data-instant` 直接呈现，页面加载完成之后挂上、挂上时本就不可见、或首屏那一份第一次收起之后调用 `release`，此后每次显出都播进场。页面加载完成取文档的 `readyState`，服务端渲染后水合的节点由 `adopted` 标明。
- 6356589: 新增条目到达原语 `trackArrivals(container, { item })`：开始时已在的条目打上 `data-instant`（首帧不播进场），之后同一批新到的条目（插入，或撤掉 `hidden` 重新露出）按到达顺序写私有槽 `--xh-_stagger-index`（0 起，封顶 `STAGGER_CAP` = 4）；`initial: 'arrive'` 让开始时已在的条目也算第一批到达，照常进场。
- 94aee78: 新增 `trackReorder(container, { item, key })`：记下条目此刻的排布位，等宿主下一批增删了条目的 DOM 变更，把排布位变了的条目反向补偿、交给皮肤的 `translate` 过渡带回新位置，随即停止。给「一次提交之后由宿主重排」的集合用（树与表格的拖放落下）：`key` 按身份认回被宿主重建的节点，排布位沿 `offsetParent` 链累加到容器，嵌套层级之间的换位也量得出位移。`trackListMotion` 的换位补偿与它共用同一段实现，行为不变。
- c292b0f: 新增 `graph-chart` 关系图：看实体之间的连接关系、聚类与层级结构。

  - 数据是节点（`id` / `name` / `group` / `value`）与连线（`source` / `target` / `value`）。节点重复、端点不存在、自环，或树布局下数据不是一棵树，报新的诊断码 `chart.graph-shape`；多于 500 个节点按提醒报新的 `chart.graph-size`，多于 2000 个报错不画。
  - `layout` 取 `force`（缺省，同步跑到收敛，同样的数据得到同样的布局）、`circular`（按分组等角排在圆上）、`tree`（根在最左）、`radial-tree`（根在圆心）；`root` 指定树的根。
  - 节点按分组分配分类色，`value` 经平方根比例尺定面积，连线的 `value` 定粗细，`directed` 画箭头。名字先量再放，互相压住时连线多的节点先放。
  - 悬停节点时它、邻居与连着它的线留着、线换成它的颜色；方向键朝那个方向 45° 锥形里找最近的节点，Home / End 到阅读序的头尾。
  - 力导布局下可以拖动节点（`draggableNodes`，缺省开；不叫 `draggable`，那是 HTML 的原生属性），松手后模拟冷却到收敛；`zoom` 打开平移缩放（Ctrl / ⌘ 加滚轮、拖动空白处、+ / − / 0 键），`api.zoomBy` / `api.resetView` 供外部调用。

- 1b0701c: `@xihan-ui/core/visual-environment` 新增液态组 `trackLiquidGoo(host, { source, members, domains })`：宿主的材质轴为 `liquid` 时，在宿主最前面插入装粘连滤镜的 `<svg>` 与一层装饰色块层（`aria-hidden`、不接指针），同组的块边缘相距约 15px 以内就连成一片；投影、底色、墨色细线与 1px 亮边都沿整组外形画，色调、通透档与光源方向跟源块走。`split(items, open)` 让块从源块中分离或融回，离源块近的先走、相邻两块错开交错步长，减弱动效下不播放。

  弹簧新增预设 `merge` 与令牌 `--xh-motion-spring-merge-stiffness / -damping`（320 / 24，超调 5.8%），供融合分离使用。液态层皮肤新增色块层与滤镜各段的填色规则，投影经私有槽 `--xh-_liquid-goo-shadow`，组件可在自己的宿主上接入使用者的投影槽。

- 7878927: liquid 档的双沿指示器：`data-material="liquid"` 下，Segmented、Tabs、Anchor、NavigationMenu 的指示器起始沿与结束沿各由一支弹簧驱动，去向那一侧用 `spring-lead`、另一侧用 `spring-trail`，移动中被拉长、停下时收回；拉伸比例写成私有槽 `--xh-_<组件>-indicator-stretch`，皮肤据此把块向压到不低于新令牌 `--xh-motion-scale-squash`（0.86，减弱档为 1）。新的点击从当前位置与速度改向；standard 档与减弱动效下直接落位。

  `@xihan-ui/core/visual-environment` 导出 `isLiquidMaterial(el)`：最近一层 `data-material` 声明为 `liquid` 时为真。

- ad0b9da: 液态面的按下形变：按住液态面时面朝手指鼓出、沿指向拉长、另一个方向压扁（不低于 `--xh-motion-scale-squash`），拖离时越拉越长、按越界衰减趋近上限；松手由 `spring-toggle` 带回原形。形变由 core 写成私有槽 `--xh-_liquid-deform`，FloatButton 触发器与 BackTop 的液态面拿它当 transform；减弱动效下不形变。
- 25db668: Notification 增删卡片时其余卡片从旧位置过渡到新位置，不再整张跳位：

  - `trackListMotion` 新增 `depart` 选项（缺省 true）：传 false 时不放离场替身，只做到达与换位，给条目自己带退场、播完才收起的集合用；选项类型以 `TrackListMotionOptions` 导出。
  - Notification 的卡片改由它追踪（`depart: false`），皮肤给卡片补上 translate 的 move 过渡。

- 0c8d389: 浮层关闭那一刻就把焦点交回触发器，不再等退场动画播完。此前 Dialog、Drawer、Popover、Popconfirm、Command、Tour、ImageViewer 与 Select 等锚定列表在关闭同一拍把内容设为 inert，焦点被浏览器收到 body 上，要等退场结束再过一帧才归还，这段时间里键盘与读屏用户「不在任何地方」。

  - `createFocusScope` 的返回值新增 `returnFocus()`：立即按原有规则归还焦点，归还过的域卸载时不再重复归还；`reactivate()` 恢复归还资格。返回值类型以 `FocusScopeHandle` 导出。
  - 模态浮层关闭那一刻先撤下背景失活（滚动锁仍保留到退场结束），背景里的触发器才能接住焦点；退场中途重开时补回。

- f2e9fb0: 浮层退场中途重新打开时，从当前透明度接着淡入，不再先跳回全透明再进场（快速连点触发器时的一次闪断）。

  - `PresenceHandle` 新增 `onReenter(fn)`：退场中途被重新打开时同步回调，先于租约结清。
  - `attachCssExit` 在退场开始时记下起始透明度、时长与缓动，重开时按已播时间算出此刻的透明度，写进节点的私有槽 `--xh-_enter-from-opacity`；共享进场关键帧（`xh-overlay-slide-in`、`xh-overlay-pop-in`、`xh-pop-in`、`xh-fade-in`、`xh-rise-in`、`xh-item-in`、`xh-drop-in`、`xh-sheet-in`、`xh-slide-fade-in`）与 Toast、Tour 聚光框的进场以它为起点，未写时仍从 0 起。完整关闭后的下一次打开照常从全透明淡入。

- 4edea3b: **新增** Progress 在量（`semantics="meter"`）下的四样刻画，承担仪表盘与子弹图，三端可用：

  - `thresholds` 分段：升序上界 + 语气 + 名字，画成同族淡色的色带；当前值所在的分段决定填充色，`aria-valuetext` 补上分段名（模板 `translations.segmentValueText`）。
  - `target` 目标刻度、`scale` 量程刻度与刻度值（`{ ticks, format }`，按 `locale` 写）、`indicator="needle"` 仪表盘指针。
  - 线形加分段时画成子弹图：轨道加厚一档，填充收窄压在色带正中。
  - 新部件 threshold / target / scale / scale-tick / scale-label / needle；Web Components 侧由元素生成进作者写的外壳。
  - 在进度语义下写这些属性报新诊断码 `chart.meter-only`；分段或目标越界报 `chart.invalid-range`。
  - 新增组件槽 `--xh-progress-threshold-color`、`--xh-progress-target-color`、`--xh-progress-needle-color`。
  - 文档总览的「图表」分类加一张引用卡，指向进度条的仪表盘示例。

  **修复** 环形与仪表盘的填充被线形那套按比例的平移挪出画面、只剩轨道的问题。

  皮肤体积：`progress.css` 从约 4.6 KB 涨到约 10.6 KB（去注释压空白后），涨在色带、目标刻度、量程刻度、指针三套形态的规则与它们的强制色分支。

- 7bf67f9: Progress 线形新增三样外观：`steps` 把轨道切成等宽的格、填充按整格亮起（读屏仍报实际值）；`striped` 在填充上铺斜纹，进行中沿行向流动、完成与减弱动效下静止；`buffer` 在填充之后画第二段浅色填充，新增 `buffer` 部件（Web Components 由元素生成进 track）。三者只对线形生效，`buffer` 只属于进度语义；写错地方或 `steps` 取值不合法时报新诊断码 `progress.option-ignored` 并按没给处理。填充与缓冲都铺满轨道按比例平移，不动宽度。progress.css 随之增大约 2.3 kB（分段遮罩、条纹与缓冲段的规则，以及它们的减弱动效、强制色与打印分支）。
- 606ef8d: 新增 `radar-chart` 雷达图：比较少数几个实体在多个指标上的画像。

  - 每行数据一个实体（`nameField` 取实体名），`indicators` 列出 3–10 个指标，自 12 点方向顺时针排开；量程缺省每个指标自己的（`scale: 'independent'`，下限 0、上限取整），`shared` 全部指标共用，指标上可写 `min` / `max` 固定量程。量程按全部实体算，图例隐藏一个实体时其余形状不变。
  - 网格 `shape` 取 `polygon` / `circle`；轮廓 `curve` 取 `linear` / `catmull-rom`；`area` 控制系列色淡洗。缺失的值落在圆心、不画顶点。
  - 悬停按角度落到最近的指标轴并加粗成准线，提示框列出全部实体在这个指标上的值；键盘左右键沿顺时针走指标、上下键换实体。每个实体是 `graphics-object` 分组，每个顶点是带可及名的 `graphics-symbol`；摘要写每个实体最高与最低的指标，数据表每个实体一行、每个指标一列。
  - 入场从圆心张开，数据变化与图例切换在形状之间插值；强制色、打印与纹理模式下淡洗换纹理、轮廓换线型。
  - 新诊断码 `chart.indicator-count`（给了指标但个数不在 3–10 之间；还没给指标时按空态处理，自定义元素在脚本赋值之前连上也不误报）与 `chart.radar-overlap`（多于 3 个实体时按提醒报）。

- 2f6e6b3: 新增 `sankey-chart` 桑基图：看流量从哪里来、到哪里去、在哪里流失。

  - 数据是流带（`links`：`source` / `target` / `value`），节点（`nodes`：`id` / `name` / `group`）缺省从流带推断。成环、自环、端点不存在或节点重复报新的诊断码 `chart.sankey-shape`，负值报 `chart.negative-share`。
  - `orientation` 取 `horizontal` / `vertical`；`nodeAlign` 取 `justify` / `start` / `end` / `center`；`nodeSort` 取 `auto` / `input`。节点厚度取 `--xh-sankey-chart-node-width`，同一列相邻节点至少隔一行字。
  - 节点按分组分配分类色（多于 8 组报 `chart.too-many-series`），有两组及以上时显示图例、按组显隐；流带缺省是半透明的中性色，`linkColor` 取 `source` / `target` / `gradient`。
  - 悬停节点时相连的流带换成它的颜色、其余淡出，提示框列出流入与流出的明细；悬停流带时写流量与它占两端的比例。名字写在列间的空当里，挤的时候只留放得下的。
  - 节点是带可及名的 `graphics-symbol`，流带不占焦点；上下键在同一列里走，左右键沿流向跨到相邻的列、取流量最大的相连节点（竖排时对调），Home / End 到头尾两列。数据表每条流带一行。

- 648c368: **新增** `sparkline` 组件（迷你图），Vue、React 与 Web Components 三端可用：在文字、表格单元格或指标卡里一眼看到一组数的趋势形状。

  - 根是 `<svg role="img">`，可及名写在根上的 `aria-label`，`aria-describedby` 指向自动生成的摘要（点数、范围、末值、首末变化率）；不可聚焦，没有坐标轴、图例与提示框。
  - 形态 `variant`：line（缺省）/ area / bar / win-loss；win-loss 只看正负、柱等高，取涨跌色。
  - 标记点 `markers`：last（缺省）/ extremes / none；参考带 `band` 画出正常区间；`curve="monotone"` 平滑。
  - 缺省中性：线取弱化色、末点取品牌色相的分类色 1；写了 `tone` 整条取语气色。
  - 尺寸走组件槽 `--xh-sparkline-width`（缺省 6rem）与 `--xh-sparkline-height`（缺省一行字高）。
  - 首次出现描线、柱从基线长出，数据变化时插值；`animated` 可关，减弱动效下只淡入。
  - 诊断码新增 `chart.invalid-range`：区间两端不是有限数，或下界大于上界。

- 1b7ad21: Steps 新增 `percent`（0–100，越界夹回）：当前这一步报出自己的完成比例，当前步的序号圆点外离一道缝画一圈进度环，从 12 点顺时针走（不随书写方向镜像），已完成那段取强调色、轨道取连接线的底色；环落在触发器的内衬里，不挤版面。比例变化时弧沿数值角色的时长走到新值，首帧直接落位；强制色下弧与轨道改取系统色，打印照原色印出。读屏：可操作时比例作为当前步触发器的描述读出（圆点对读屏隐藏，经 `aria-describedby` 供给「60% complete」），只读展示下当前步的圆点是一个 `progressbar`（`aria-valuenow` / `aria-valuetext`）。新增 `translations.progressLabel` 与 `progressValueText`、圆点的 `data-progress` 状态与覆盖槽 `--xh-steps-indicator-ring-track`。进度环只画在序号圆点上：点状形态给了 `percent`、或取值不是有限数时报新诊断码 `steps.option-ignored` 并按没给处理。
- d48dbf7: Tabs 放不下时可以在标签带行尾放一颗「更多」下拉：新增 `overflow-trigger` 部件（Vue / React `XhTabsOverflowTrigger`，Web Components 在 root 里、紧跟 list 之后写一颗空的 `<button data-xh-part="overflow-trigger">`）。标签带放不下时钮露面，点开是一张 Menu，列出此刻没有整个露在可见区里的标签（可见区扣掉两端显示着的翻页钮，半露的也列），选中一项即选中那个标签并把它挪进可见区；宽度够时钮收起。标签不会被收起，始终留在标签带与 tablist 里，下拉只是可见区外标签的索引，随标签带位移换项；钮的有无只取决于全部标签放不放得下，与翻页钮同进同退，不会因为钮自己挤窄了标签带而一直留着。

  - 键盘：钮在 tablist 之外、紧跟标签带自占一个 Tab 位，不是方向键走位的一站（方向键只在标签之间走、尽头回绕）；Enter / Space / ArrowDown 展开并落到首项，ArrowUp 落到末项，Escape 收起、焦点回到钮上，选中一项后菜单收起、焦点同样回到钮上。
  - 钮接 Action Control 的 icon 档、ghost 形态，与两端翻页钮同档、与标签同高；不写内容时皮肤画一枚横排三点，菜单开着时与悬停同档的中性面；竖排时排在标签带那一列的列尾、横贯列宽。可及名缺省 `More tabs`，由新增的 `translations.overflowTrigger` 换成本地文案。
  - headless：`TabsApi` 新增 `overflowItems` 与 `getOverflowTriggerProps()`，新增 `tabsOverflowMenuProps(service)`（喂给菜单的机器 props）与类型 `TabsOverflowItem`；`TabsTranslations` 新增 `overflowTrigger`。
  - core：新增 `overflowOutsideWindow` 与类型 `OverflowSpan`：滚动带里落在可见窗口之外的条目，与 `fitOverflowCount` 同一把舍入余量。
  - Web Components：`<xh-tabs>` 新增 `portalContainer` property；下拉的定位层、列表与条目由元素自己建，与工具条的「更多」菜单共用一套。

  皮肤 tabs.css 涨在「更多」钮一节：放了钮的 root 换成两轨网格（钮排在标签带之后、面板横跨两轨），钮的尺寸、兜底字形、打开态、竖排落位与打印时隐藏；另修竖排限了高时标签被压扁到一行字高的问题——标签保持控件高，放不下的那截靠位移露出。

- 4920b59: Toolbar 放不下时可以把条目收进行尾的「更多」菜单：新增 `overflow-trigger` 部件（Vue / React `XhToolbarOverflowTrigger`，Web Components 在 root 末尾写一颗空的 `<button data-xh-part="overflow-trigger">`）。放了它的工具条不再折行，宽度不够时放不下的条目按文档序从尾部起收起，钮露面，点开是一张 Menu：菜单里的文字取条目的可及名，写了 `aria-pressed` 的开关条目是勾选项，工具条上的分组与分隔线在菜单里画成分隔线，选中一项即替收起的条目触发它自己的点击；全部放得下时钮收起。容器变宽变窄、条目增减或改写、字体加载后自动重算，焦点所在的条目被收起时焦点交给「更多」钮。没放钮的工具条照旧折行。

  - 键盘：「更多」钮是方向键走位的最后一站（End 落到它上面，收起的条目跳过）；横排时 ArrowDown / ArrowUp / Enter / Space 展开菜单，竖排时上下键仍归工具条走位；Escape 收起菜单、焦点回到钮上。工具条只接没被条目处理过的方向键：菜单触发器用上下键展开菜单时不再同时走位。
  - 钮接 Action Control 的 icon 档、ghost 形态，与条目同档；不写内容时皮肤画一枚横排三点，菜单开着时与悬停同档的中性面。可及名缺省 `More`，由新增的 `translations.overflowTrigger` 换成本地文案（Toolbar 新增 `translations` prop）。
  - headless：`ToolbarApi` 新增 `overflowItems` 与 `getOverflowTriggerProps()`，新增 `toolbarOverflowMenuProps(service)`（喂给菜单的机器 props）、`toolbarOverflowTriggerQuery` 与类型 `ToolbarOverflowItem`、`ToolbarRefs`；机器新增 `getRootEl` ref，适配器在挂载前交出 root 节点。
  - core：新增溢出收纳原语 `fitOverflowCount`、`measureOverflowLayout`、`trackOverflowLayout` 与类型 `OverflowAxis`、`OverflowLayout`、`MeasureOverflowOptions`、`TrackOverflowOptions`。
  - Web Components：`<xh-toolbar>` 新增 `translations` 与 `portalContainer` 两个 property；「更多」菜单的定位层、列表与条目由元素自己建。

  皮肤 toolbar.css 涨在收纳一节：放了钮的根不折行、条目不压缩，收起后多出的分隔线与收空的分组让开，组里留下的最后一段补回末端圆角，以及钮的兜底字形、打开态与收起规则，体积基线随之重落。

- 6d95e8c: 视觉环境控制器新增第八轴 `material`（`standard` / `liquid`，缺省 `standard`，没有系统档）：`setPreference({ material: 'liquid' })` 在作用域根写 `data-material`，子作用域继承，Portal 视觉桥照常带到实例壳；新增类型 `Material`。`<xh-config>` 新增 `material` 属性，Vue 的 `provideXhConfig` 在 `initial.material` 变化时重建控制器。用了控制器的应用，材质轴改经它设置——控制器始终维护根上的 `data-material`。
- bfbf28b: **新增** `ZonedDateTime` 毫秒精度值模型，以及 IANA 时区规范化、可用时区枚举和 UTC 偏移格式化工具。模型支持严格字符串回读、DST 重复/跳过时间消歧、保留时间点换时区，以及保留时区替换墙上日期时间。

### Patch Changes

- d1cca09: 液态面的下层判定修正三处：图片、视频、画布与内嵌 SVG 没有声明 `data-xh-backdrop` 时按未知处理（此前它们底色透明，会被跳过、读到它们下面的颜色）；模态把背景设为 inert、命中栈里读不到时只按主题猜色调、不换通透档；下层原地变样（媒体加载完、过渡与动画播完、状态机驱动的平移落定）时重读，不必等滚动。
- 8a2b0fa: 浮层退场还没播完就被重新打开时，焦点按这一次打开的初始焦点落位（例如菜单按 ArrowUp 打开落末项），不再回到上一次打开时停过的那一项；这一次没给初始焦点时仍回到上次聚焦的控件。
- 8ca7eaa: 订阅通知改为直接遍历订阅表，不再先拷一份快照：`setMotionOverride`、视觉环境控制器、`onXhConfigChange`、对话线程仓库的订阅者，在通知途中退订、还没轮到的不再收到这一轮；通知途中新订阅的在同一轮里也会收到。回调里退订自己照旧安全。
- Updated dependencies [c48171d]
- Updated dependencies [df3d2ac]
- Updated dependencies [1b0701c]
- Updated dependencies [9c6d582]
- Updated dependencies [c17f6e3]
- Updated dependencies [245995e]
- Updated dependencies [684cf13]
- Updated dependencies [7192b57]
- Updated dependencies [5c79ac0]
- Updated dependencies [608cc0a]
- Updated dependencies [cac2eaf]
- Updated dependencies [560242d]
- Updated dependencies [8ca7eaa]
  - @xihan-ui/motion@3.0.0

## 2.1.0

### Minor Changes

- 1e7bc1d: Portal 视觉桥不再按「浮层数 × 自定义属性数」重读计算样式。此前祖先链上任何一次非 `style` 的属性变更——最常见的是页面级过渡类的增删——都会让链下每个 Portal 各跑一次同步，而每次同步把来源、壳父节点与文档根三份计算样式里的自定义属性整张表枚举一遍。实测一页 61 个浮层、776 个自定义属性时，往页面根上加一个 class 等于 121108 次 `getPropertyValue()`；Vue 的类式页面过渡一次进场增删五轮，每次切页多付约 200ms 主线程。

  三处改动，投影结果不变：

  - **按文档索引样式表，收窄每次同步要读的名字。** 只由文档根（`:root`、`html`）或桥会复制到壳上的那些属性（七个视觉轴与 `data-tone`）选中的声明——令牌层的 `:where(:root)`、`:where([data-density='compact'])` 就是这个形状——在壳上会被同一条规则再命中一次，不进候选；再去掉根上没有声明的 `--xh-` 名字（组件槽、家族槽、私有槽与语气族本来就不跨 Portal）。索引按样式表指纹缓存，跨域样式表读不到规则时整体让位、退回枚举整表。
  - **`class` 变更先便宜地否决。** 只有增删的名字出现在「声明了自定义属性的选择器」里才重算。`[class]` 属性选择器出现时该判定让位，照旧重算。
  - **同一微任务检查点内的多台桥共享读取。** 文档根的声明判定与壳父节点的取值对同批次每台桥都是同一个答案，只读一次；壳上写过东西后落在它里面的父节点取值立即作废（嵌套 Portal）。显式 `sync()` 不走批次，每次都是全新读取。

  行为上有两点可观察的收敛：祖先上密度、主题等轴的局部切换不再把对应令牌逐条复制成壳的 inline 声明，改为只带属性、由壳自己解析（浮层内解析到的值不变，实测 `data-density="compact"` 下每个壳少写 55 条 inline）；来源没有显式声明某个轴时，该轴相关的令牌与既有的轴语义一致，继续继承落点容器而不是从来源复制。此外，通过 CSSOM 往已有分组规则内部插入声明自定义属性的规则不改变索引指纹，这种改动后需要显式 `sync()`。

### Patch Changes

- abd9e8c: 可 tab 候选的渲染判定不再按「候选数 × 容器层数」查计算样式。`getTabbables` 逐个调 `isRendered`，而 `isRendered` 每次都从元素自己一路查到文档根，同一个容器里的候选祖先高度重合，整条链被重复查了几百遍；焦点域每按一次 Tab 都要走一遍。现在一次查询共享一枚探针：`display: none` 沿祖先链查到第一个已有答案即止，整条链的结论顺手记下，探针不跨查询留存。Tab 边界回绕另走只求首尾两个候选的路径，从两端各扫到第一个命中即止，不再把整屏候选都判一遍。

  一屏 400 个控件、15 层容器时，一次 `getTabbables` 从 8000 次 `getComputedStyle` 降到 418 次，十次查询由 29ms 降到 4.3ms。

  - @xihan-ui/motion@2.1.0

## 2.0.0

### Major Changes

- 09a1a45: Dialog 与共用机器的 Drawer 在退出期间立即失活内容，保持模态资源直到内容和遮罩实际完成退出，并提供 onExitComplete/exit-complete 通知。重开撤销旧退出且恢复原焦点域，卸载立即清理。

  Presence.claimExit 删除 timeoutMs 参数，CSS 退出不再猜测声明时长或首个事件完成，而等待全部实际有限动画对象完成或取消；自定义租约必须由创建方完成或取消。FocusScope 增加 reactivate()，供保留中的焦点域恢复域内焦点。

- 2dd6293: `createDismissLayer` 的公开参数保持不变，内部从每实例三条 Document 监听改为每 Document 一套共享 Hub。每份显式 LayerRegistry 按对象身份拥有独立 lane；首个参与者同步事务化安装监听，最后参与者释放时完整卸载。同一 registry 的同一 Layer 重复创建 DismissableLayer 现在明确失败。

  pointer 与 focus 在业务回调前冻结一次 composed path 和全部 lane snapshot，再按各 lane 原始栈顶到栈底生成关闭计划。计划 getter 改变 snapshot 时立即放弃整条 lane，不再读取更低层。无参与者、未武装、无节点、命中层内或 surface 边界、表决否决、受控关闭后未退栈，以及关闭期间出现额外层栈变化，都会阻断更低层；执行中动态出现的 surface 会在关闭所属层后停止。候选完整返回 `onDismiss` 且 Layer 确实退栈后，协调器才按新的严格前缀继续下一候选。Escape 每条 lane 只处理事件开始时的原始栈顶。

  Hub 对整次 Document 派发加重入锁。派发期间最后参与者释放会延迟到 finally，回调同步新建的参与者复用原 Hub；一条 lane 抛错不会截断其他 registry lane，所有异常在末尾按发生顺序报告。监听、参与者武装、动画帧与清理全部来自 Scope 所属 realm，初始化和释放继续采用 LIFO 全量清理，单错原样、多错聚合并保留首错 cause。

- d822ffd: DismissableLayer 的 `onPointerDownOutside`、`onFocusOutside` 与 `onInteractOutside` 票据现在在
  `detail.originalEvent` 中保留触发本轮仲裁的原生事件对象。pointer 票严格给出 `PointerEvent`，
  focus 票严格给出 `FocusEvent`，interact 票给出两者的联合类型；事件不克隆，并由所属 Window
  构造外层 `CustomEvent`。DOM 票与 options 回调继续收到同一个可取消事件，任一路
  `preventDefault()` 都会在 specific、interact 两票送达后阻止本次关闭。

  三个公开回调原先使用未约束的 `CustomEvent<any>`，现在收紧为上述精确泛型。显式把回调参数
  标成其他 detail 形状的 TypeScript 调用方需要改为读取 `detail.originalEvent`。

- 3116bd3: DismissableLayer 现在严格使用 RuntimeConfig Scope 所属 Window 构造全部可取消事件、安排武装微任务与焦点抑制帧，并要求 `layerRegistry.ownerDocument`、Scope Document 与 Window 三者同域。iframe、画中画窗口和顶层 CustomEvent 全局缺失时，事件仍保持目标 realm 的正确身份。

  未登记到指定 registry 的 layer、非 HTMLElement、跨 Document 的动态 layer node、非冻结的 registry 快照，以及缺少 CustomEvent、queueMicrotask 或动画帧能力的宿主现在会明确失败，不再借 ambient DOM 或调度能力。

  keydown、pointerdown 与 focusin 监听改为创建期间同步事务化注册，微任务只负责武装交互。任一 add 或 queue 失败都会同步按 LIFO 完整回滚，使 Headless 浮层外壳继续撤销已经登记的 Layer。正常 dispose 先进入终态，再按动画帧、focus、pointer、keydown 全量清理；单错原样上抛，多错按顺序聚合并以首错为 cause。`onDismiss` 抛错时即使焦点抑制帧清理也失败，业务原异常仍位于聚合首位。

  首次 node getter 也受初始化快照约束：让 layer 退栈或成功 ABA 会在零监听状态同步失败，失败登记补偿回同一 snapshot 则可继续。Escape、pointer 与 focus 表决固定 LayerRegistry 的冻结快照和该次节点。DOM 与选项回调期间只要层栈快照或节点换代，旧决定便失效；成功补偿回原 snapshot 的失败登记不误伤原票。pointer/focus 在提交前还会针对同一快照重算动态 branches 与 surfaces，避免回调刚把目标纳入逻辑分支后仍误关浮层。pointer 建帧后的票据复核与 `onDismiss` 共用主异常优先的清理边界，getter 失败同样会立即撤帧。延迟注册的 setTimeout 兜底已移除。

- 19570ad: **移除** `@xihan-ui/kernel` 上 12 个导出。

  九个属性名常量全库零引用——`data-state` 这类名字库里一律直接写字面量，常量从来没人取：`DATA_STATE` `DATA_DISABLED` `DATA_ORIENTATION` `DATA_HIGHLIGHTED` `DATA_SIDE` `DATA_ALIGN` `DATA_LAYER` `DATA_LAYER_BRANCH` `DATA_COLLECTION_ITEM`。其中后三个还是幻影：`data-xh-layer` `data-xh-layer-branch` `data-xh-collection-item` 这三个属性没有任何代码往 DOM 上打过。需要这些名字的写字面量即可，它们是 CSS 里本来就要照着写的那一串。

  三个重置函数是测试脚手架，生产代码零调用、文档零提及，却进了版本承诺：`resetSkinCheck` `resetRuntimeHost` `resetMetadataBanner`。需要出厂状态的用例改用 `vi.resetModules()` 重取一份模块。注意 `resetDiagnostics` 不在此列——诊断通道挂在 `globalThis` 上，重取模块清不掉它，那个函数是给宿主用的公开 API。

  **修复**四个消解事件名的双真源。`xh.dismiss.escapeKeyDown` / `pointerDownOutside` / `focusOutside` / `interactOutside` 此前在 kernel 与 behavior 各写了一遍字面量，改一处不改另一处就会静默分叉。现在 `@xihan-ui/behavior` 的消解层从 kernel 引 `EV_ESCAPE_KEY_DOWN` / `EV_POINTER_DOWN_OUTSIDE` / `EV_FOCUS_OUTSIDE` / `EV_INTERACT_OUTSIDE`，与同包的聚焦域引 `EV_MOUNT_AUTO_FOCUS` 一个口径。事件名本身没变，监听方不受影响。

- f0a2e34: **删掉废弃登记与探测整套。** 它当初是为了兑现「废弃保留期」而建的：把移走的旧名登记进一张表，dev 构建下扫一遍样式表与 DOM，旧用法经诊断通道收到一条带迁移方向的 `warn`。本库不设废弃期，那条承诺已经撤销，这套东西也随之没有位置——它从落地到现在，登记表一条都没登过。名字被移走之后唯一的告知渠道是更新日志：每次移除都在 changeset 里把旧名与替换写法逐条列全，可以直接照着在自己的代码库里全文搜索。

  **破坏性：`@xihan-ui/kernel/deprecations` 这个子入口已删，从它导入的一切都不再存在。**

  | 已删                     | 种类 |
  | ------------------------ | ---- |
  | `registerDeprecation`    | 函数 |
  | `deprecationEntries`     | 函数 |
  | `findDeprecatedPart`     | 函数 |
  | `startDeprecationScan`   | 函数 |
  | `resetDeprecations`      | 函数 |
  | `DeprecatedEntry`        | 类型 |
  | `DeprecationMedium`      | 类型 |
  | `DeprecationScanOptions` | 类型 |

  `DIAGNOSTIC_CODES` 上的五个码一并删除：`deprecatedCssVar`（`deprecated.css-var`）、`deprecatedLayer`（`deprecated.layer`）、`deprecatedSelector`（`deprecated.selector`）、`deprecatedAttribute`（`deprecated.attribute`）、`deprecatedPart`（`deprecated.part`）。按码过滤诊断的地方要把这五个去掉。

  Web Components 侧两处随之变了：`defineXhElements()` 在 dev 里不再启动扫描（锁步版本检查照旧）；部件契约校验遇到解剖外的角色名只报 `wc.unknown-part` 一条，不再额外报 `deprecated.part`。

- 19570ad: **移除** 25 条从未打算公开的子路径导出。

  这五个包用 `unbundle` 构建，产物按源文件逐个切块；exports 是构建后按 `dist/` 里的产物回写的，于是内部块被一并写成了公开子入口——它们不在任何一个包的 tsdown 入口表里，漏出与否只取决于源文件在不在 `src/` 根目录。被删的是：

  - `@xihan-ui/kernel`：`./anatomy` `./attrs` `./compose` `./constants` `./guards` `./id-generator` `./locale` `./merge-props` `./normalize-props` `./runtime-config` `./scope` `./types`
  - `@xihan-ui/machine`：`./create-machine` `./delay` `./errors` `./form-reset` `./guards` `./service` `./setup` `./state` `./transitions`
  - `@xihan-ui/behavior`：`./dispatch`
  - `@xihan-ui/position`：`./compute`
  - `@xihan-ui/code-highlight`：`./languages` `./tokenize`

  留下的是各包 tsdown 显式声明的入口：kernel 的 `.` `./metadata` `./skin-check` `./vite`、machine 的 `.` `./vanilla`、behavior 的 `.` `./presence`，position 与 code-highlight 只剩 `.`。

  **迁移**：这些子路径暴露的名字主入口全都有，把 `import { x } from '@xihan-ui/kernel/anatomy'` 改成 `import { x } from '@xihan-ui/core'` 即可，按需引入靠 tree-shaking。

  **新增** `@xihan-ui/machine` 主入口再导出类型 `Setup`。它是公开函数 `setup()` 的返回类型，此前只能从 `@xihan-ui/machine/setup` 拿到；随该子路径一起消失的话，`setup()` 的结果就写不出类型标注了。

  生成 exports 的脚本同时改了判据：只有 tsdown 入口表里声明的名字才写进 exports，不再按 `dist/` 里「有 .js 也有 .d.ts」推导——内部块开着类型生成时同样两样都有，旧判据挡不住。

- 8b4d452: 新增公开 `FocusableElement = Element & HTMLOrSVGElement`，并统一 Scope、FocusScope、tabbable 工具与 `focusItem` 的焦点目标类型。`getTabbables` 的返回类型从不准确的 `HTMLElement[]` 修正为 `FocusableElement[]`，可聚焦 SVG/MathML 成为正式合同。

  MessageFeed 的流外焦点候选同步采用 `FocusableElement`，不会再把原生查询可能返回的 SVG 强制断言成 HTMLElement。

- 7640d5c: `hideOutside(getTargets, config, options)` 现在要求 `config` 同时提供 Scope 与 `LayerRegistry`，并只订阅显式传入的注册表。调用方必须从 `config.layerRegistry` 查询 `elementsAbove`；自定义注册表的登记、释放与失败登记补偿现在都会立即重算背景失活状态，不再错误监听 Scope Document 的默认注册表。

  LayerRegistry 新增只读 `ownerDocument`，注册表公共记录在创建后被冻结。`createRuntimeConfig` 与 `hideOutside` 都会拒绝注册表归属和 Scope Document 不一致的配置。Command、Dialog、Drawer 与 ImageViewer 已直接传入各自 RuntimeConfig；双注册表回归测试锁定只响应显式实例的行为，默认注册表、自定义注册表和跨 Document Scope 共用同一份明确合同。

- 8e8d953: `hideOutside` 现在严格使用 Scope 所属 Window 的 MutationObserver，并能在 iframe、画中画窗口与 adopted 节点场景下重算后挂的 inert 豁免节点。

  跨 Document 的 target、离线 Document、缺少 MutationObserver 的宿主与观察器初始化失败现在都会明确抛错；初始化失败不会留下 inert 状态或层栈订阅。

- 21b006a: `trackHoverIntent` 的触发器从误导性的动态 `getTriggerEl` 改为必填 `trigger` 创建快照。跟踪器固定使用该元素所属的 Document 与 Window，严格校验动态 content、计时参数与活动 realm，并在 content 换代、重复安全三角和重复清理时完整释放旧资源。

  Menu 与 SideNav 在各自 effect 的 DOM flush 中解析 trigger；无渲染器或该次提交没有节点时，该 effect 明确保持未绑定。SideNav 后续悬停会话会重新建立状态 effect，Menu 调用方则必须在启动服务前接好锚点引用。

  Vue 与 React 的 `useHoverIntent` 继续接受 nullable trigger getter，并新增各自公开的 `UseHoverIntentOptions`。包装会在 DOM 提交后绑定，随 trigger 与计时参数重建；Vue 的 content getter 和意图回调读取当前响应式选项，React 读取最近一次已提交选项。

- bd67168: LayerRegistry 现在用冻结快照表达每一次层栈状态，`list()`、订阅通知与 Layer 记录都不能从外部篡改。Layer id 始终由注册表生成，运行时伪造的 `input.id` 不再覆盖它；失败登记已经分配的 id 也不会复用。

  `register()` 改为同步补偿事务。它会固定本轮订阅者并通知完所有人；任一通知失败后恢复登记前的同一快照，再向见过临时状态的同一批订阅者发布补偿。变更阶段与补偿阶段的异常分别按订阅顺序聚合，两阶段都失败时再以变更异常为 cause 聚合上抛。订阅期间新增或移除的回调从下一轮正常变更起生效，不会打断这一轮补偿。

  `dispose()` 采用资源释放所需的提交点：非栈顶诊断先在旧状态上报告，随后永久移除 Layer、终结 cleanup，再通知全部订阅者。诊断输出与通知即使同时失败也不会阻止移除，两个阶段的异常会按发生顺序聚合上抛；已经释放且上层不再持有 cleanup 的 Layer 不会复活成幽灵层，重复 cleanup 保持幂等。

  LayerRegistry 通知期间同步嵌套的 `register()` 与仍存活 Layer 的 `dispose()` 现在会明确失败，避免订阅者在一轮快照广播中插入另一轮状态变更。已经成功终结的 cleanup 仍是幂等无操作。

- 48d6b88: LayerRegistry 现在按每个 Document 的真实逻辑栈派生视觉序号与 lane，并通过统一
  `--xh-_layer` 槽驱动已登记浮层的 z-index。嵌套 popover 高于所属 modal，后来登记的层
  不再被组件静态层级压住；动态 modal 会显式同步 Registry 与视觉绑定。

  删除 `Layer.setModal`。模态性继续由只读 `isModal()` getter 提供，变化后调用
  `LayerRegistry.sync(layer)`；`visualOf(layer)` 返回当前 `visualIndex`、`visualLane` 与可写入
  CSS 的 `visualLayer`。公开组件层级变量仍优先于 Registry 私有槽。

- db52f9b: **`matrix-code` 新增 `data-matrix` 码制与 `gs1` 模式；根上的 `data-modules` 与 api 的 `count` 改为列、行两个数。**

  `format="data-matrix"` 画 Data Matrix ECC 200（ISO/IEC 16022，含 2024 版并入的矩形扩展 DMRE 共 48 档尺寸）：编码器自写，ASCII 模式（数字两两压缩、Latin-1 以外的字符按 UTF-8 并声明 ECI 26），多块交错的 52×52 以上与 144×144 的 8+2 分块都按规范处理；`rectangular` 从矩形尺寸里挑，窄条标签放得下。Data Matrix 没有码眼，只铺模块那一条 `<path>`，L 形定位图形随 `moduleShape` 一起换——点刻打标出来的 Data Matrix 就是一排点。缺省静区按码制的规范值（qr 4、data-matrix 1）。里德-所罗门抽成共享的 `createReedSolomon(primitive, firstRoot)`，QR 与 Data Matrix 各自建域。

  `gs1` 三端同名（自定义元素 attribute `gs1`）：QR 在字节模式段前放 FNC1 首位指示符、Data Matrix 最前面放 FNC1 码字，即 GS1 QR / GS1 DataMatrix；变长 AI 之间用内容里的 GS（U+001D）分隔。`qrEncode` 与 `qrCapacityBytes` 各多一个可选参数。

  破坏性：一张码不再恒是正方形，`MatrixCodeApi.count` 拆成 `columns` 与 `rows`，根上的 `data-modules` 改为 `data-columns` 与 `data-rows`；`pixelSize` 现在是宽度，高按含静区的模块比例算出（正方形码不变）。`data-level` 与 `data-version` 只在 qr 下写。对当前码制没有意义的选项（`level` / `eyeShape` / `logo` 给了 data-matrix、`rectangular` 给了 qr）往诊断通道报一条新的 `matrix-code.option-ignored` 警告，按没给处理，码照画。

- c8790c8: **`@xihan-ui/kernel`、`@xihan-ui/machine`、`@xihan-ui/behavior` 三个包合并成 `@xihan-ui/core`。三个旧包名不再发布，也没有转发包。**

  三者原本是一条严格的链（`machine` 依赖 `kernel`，`behavior` 依赖 `kernel` 与 `motion`），从不单独安装：装了任意一个适配器就三个一起来。分成三个包对使用者没有取舍空间，只多出两份包名、两份版本号与两份 README。合并之后公开包从 18 个减到 16 个。

  **导出的名字一个都没有变。** 原先从三个包里导出的东西现在全部从 `@xihan-ui/core` 的主入口导出，签名与行为不变。两处例外：

  - `Dict` 本来就是结构原语那一段的类型，状态机那一段只是转手再导出一遍，现在只剩一处定义。
  - 锁步版本不一致那条诊断（`core.version-mismatch`）的 `detail` 字段由 `kernelVersion` 改名为 `coreVersion`，播报文案里的包名同步改口。读这条诊断做分流的要跟着改字段名。

  ## 包名怎么改

  | 从前                 | 现在             |
  | -------------------- | ---------------- |
  | `@xihan-ui/kernel`   | `@xihan-ui/core` |
  | `@xihan-ui/machine`  | `@xihan-ui/core` |
  | `@xihan-ui/behavior` | `@xihan-ui/core` |

  同一个文件里如果原来从两个或三个旧包各引一行，合并之后是同一个模块说明符，按自己的 lint 规则并成一行即可。

  ## 子路径怎么改

  子入口一条不少，名字原样平移：

  | 从前                          | 现在                        |
  | ----------------------------- | --------------------------- |
  | `@xihan-ui/kernel/metadata`   | `@xihan-ui/core/metadata`   |
  | `@xihan-ui/kernel/skin-check` | `@xihan-ui/core/skin-check` |
  | `@xihan-ui/kernel/vite`       | `@xihan-ui/core/vite`       |
  | `@xihan-ui/machine/vanilla`   | `@xihan-ui/core/vanilla`    |
  | `@xihan-ui/behavior/presence` | `@xihan-ui/core/presence`   |

  ## 依赖怎么改

  `package.json` 里把三个旧包名删掉，换成一条 `@xihan-ui/core`。装适配器的使用者不用动：`@xihan-ui/vue` 与 `@xihan-ui/web-components` 已经改成依赖 `@xihan-ui/core`，升级适配器就一并带过来。

- 80e6fdf: **`qr-code` 改名 `matrix-code`，新增 `format` 选码制：二维码不再只有 QR 一种身份。**

  QR Code 之外还有 Data Matrix、PDF417、Aztec 这些同样常用的二维码制，它们与 QR 共用一张码面、一套命名、一块 logo 位与同一份皮肤，只是编码器不同。把组件名钉在 `qr-code` 上就没有地方放它们，于是整个公开面改名：Headless 的 `connectQrCode` / `qrCodeAnatomy` / `qrCodeKeyboard` / `qrCodeMeta` 与 `QrCode*` 类型改为 `connectMatrixCode` / `matrixCodeAnatomy` / `matrixCodeKeyboard` / `matrixCodeMeta` 与 `MatrixCode*`（`QrModuleShape` / `QrEyeShape` 改为 `MatrixCodeModuleShape` / `MatrixCodeEyeShape`）；Vue 与 React 的 `XhQrCode` / `XhQrCodeLogo` 改为 `XhMatrixCode` / `XhMatrixCodeLogo`，上下文与 provide / use 同步；自定义元素 `<xh-qr-code>` 改为 `<xh-matrix-code>`；皮肤子路径 `qr-code.css` 改为 `matrix-code.css`，覆盖槽 `--xh-qr-code-*` 改为 `--xh-matrix-code-*`；`data-scope` 改为 `matrix-code`；诊断码 `qr-code.logo-damage` 改为 `matrix-code.logo-damage`（`DIAGNOSTIC_CODES.qrCodeLogoDamage` → `matrixCodeLogoDamage`）。QR 编码器本身的导出（`qrEncode` / `qrCapacityBytes` / `qrAlignmentPositions` / `QR_MAX_VERSION` / `QrLevel` / `QrMatrix`）不改名，它们描述的就是 QR。

  新增 `format` prop（三端同名，自定义元素 attribute `format`），缺省 `qr`，根上落 `data-format`。给了不认识的值不静默退回 QR：一个模块都不铺，根落到 `error` 态并在 `error` 里说明只认哪些码制——按错码制画出来的码扫得出内容但对不上，作者却看不出哪里错了。当前只有 `qr` 一种取值，其余码制随后各自补上。

- 5397ae3: 移除零调用的公开 `dispatchCancelable`。它直接使用 ambient `CustomEvent` 构造器，无法保证事件与目标元素属于同一 Window；在 iframe、画中画窗口和多 realm 页面中会产生错误的事件身份。

  这项能力没有通用替代函数。调用方应从事件目标所属 Document 取得 Window，使用该 Window 的 `CustomEvent` 构造器创建可取消事件，派发后读取 `event.defaultPrevented`：

  ```ts
  const win = target.ownerDocument.defaultView;
  if (!win) throw new Error("事件目标没有活动 Window");
  const event = new win.CustomEvent(type, {
    bubbles: false,
    cancelable: true,
    detail,
  });
  target.dispatchEvent(event);
  const accepted = !event.defaultPrevented;
  ```

- 842da07: Scope 不再把无锚点 SSR 或离线 Document 混入主页面 realm。空锚点在读取时没有有效全局 Document 会抛出稳定错误；所属 Document 没有活动 Window 时 `getWin()` 直接失败，不再回退全局 Window。
- a15f0f3: ScrollLock 改为只接受 `RuntimeConfig.scrollRoot()` 的显式结论：返回 `null`、`body`、`documentElement` 或 `scrollingElement` 都表示页面，返回其他已连接 HTMLElement 表示该容器。删除自动扫描页面后代与目标兜底；同一 Document 的并行锁必须解析到同一规范化目标，不同目标会明确失败。

  `RuntimeConfig.scrollRoot` 从可选字段改为必填函数。`createRuntimeConfig()` 会默认注入 `() => null`，手写 RuntimeConfig 的调用方必须迁移：页面滚动写 `scrollRoot: () => null`，自定义滚动容器返回所属 Scope Document 中已连接的原生 HTMLElement。

  每轮锁现在精确保存双轴滚动位置、所有受影响内联样式的值与优先级，以及既有 gutter 变量。锁声明使用 `important`，释放时仍精确还原作者原值与原优先级；业务在锁期间改过的样式只要不再等于本轮写入值就会保留。滚动条补偿直接读取页面或容器盒几何，`scrollbar-gutter: stable` 已预留空间时不重复补偿。

  初始化失败会逆序回滚；最终释放先终结引用计数与 epoch，再完整尝试清理并聚合异常。目标解析、获取和释放由同一个 Document 事务守卫串行化，动态 getter 不能重入改写当前 epoch。页面滚动以 instant 行为恢复，也不再安装无效果的 viewport 与 orientation 监听。

- 30a811b: `startSkinCheck({ root })` 现在从 root 所属 Window 取得 Element 品牌、计算样式与 MutationObserver，并支持顶层 DOM globals 缺失时检查显式外部 root。

  显式 root 没有活动 Window 或 MutationObserver 时改为明确抛错，删除原先只扫描一次后静默停止持续检查的降级行为。

- 9c32ad7: 状态机现在会在开发和生产模式下统一静态校验具名 action、guard 与 effect 引用，并递归检查组合 guard。组合子持有冻结的表达式快照，循环、访问器或畸形元数据会直接以 `INLINE_IMPL` 拒绝。实现必须是 implementations 分组自身的数据属性函数；继承成员、访问器和非函数值一律视为缺失，检查过程不会调用 getter。动态列表解析后也会一次取得并验证全部实现快照，再执行任何 action 或初始化 effect。

  运行时缺少实现会先以原有 `MISSING_ACTION`、`MISSING_GUARD` 或 `MISSING_EFFECT` 进入诊断通道；没有其他停机异常时，随后抛出记录中 `detail.reason` 的同一个 `MachineError`，并始终停止服务。guard 不再静默退回 `false`，action 不再跳过缺项后继续执行，effect 也不会因列表后部缺项而先创建前部资源；缺项与回滚异常同时发生时会保留完整的 `AggregateError`。`inspect` 观察器的异常不会遮蔽缺项错误或阻止停机。

- 33c6805: **形态轴收敛为一套词。**

  **字段类默认落 `outline`。** text-field 的 `variant` 未提供时由 connect 落成 `data-variant="outline"`
  （root 与 control 两处一致；此前不发属性，由皮肤基础规则按缺省档绘制）。Field Chrome 家族的基础规则已是
  描边式（canvas 底 + `--xh-border-control` 描边 + 无影），显式落值后皮肤不再依赖缺省档，外观不变；
  自定义皮肤若以"无 `data-variant`"判定默认态需改为读取 `outline`。

  **number-field 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，
  皮肤基础规则按缺省档绘制）。默认外观从「透明描边 + raised 落影」改为「`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边」；皮肤未改，outline 档仍保留 raised 落影，与 Field Chrome 家族的无影对齐留给
  后续配方矩阵。自定义皮肤若以「无 `data-variant`」判定默认态需改为读取 `outline`。

  **color-field 默认落 `outline`。** `variant` 未提供时 root 与 control 都落 `data-variant="outline"`（此前
  不发属性，由 Field Chrome 家族基础规则按缺省档绘制）。家族基础规则与 outline 逐值相同，外观不变；
  自定义皮肤若以「无 `data-variant`」判定默认态需改为读取 `outline`。

  **password-input 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，
  由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影两处都保留），外观不变；自定义皮肤若以「无 `data-variant`」
  判定默认态需改为读取 `outline`。

  **pin-input 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态
  需改为读取 `outline`。

  **date-field 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。基础规则的常态描边是透明、悬停才浮出 `--xh-border-default`；outline 档把常态
  描边换成 `--xh-border-control`、悬停换成 `--xh-border-control-hover`，底色仍是 `--xh-bg-canvas`，raised
  落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以「无 `data-variant`」
  判定默认态需改为读取 `outline`。

  **time-field 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。基础规则的常态描边是透明、悬停才浮出 `--xh-border-default`；outline 档把常态
  描边换成 `--xh-border-control`、悬停换成 `--xh-border-control-hover`、悬停底换成 `--xh-bg-subtle`，
  底色仍是 `--xh-bg-canvas`，raised 落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；
  自定义皮肤若以「无 `data-variant`」判定默认态需改为读取 `outline`。

  **editable 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。editable 的基础规则本就是 `--xh-bg-canvas` 底 + `--xh-border-control` 描边 +
  raised 落影，与 outline 档逐值相同，默认外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需改为
  读取 `outline`。

  **tags-input 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 + `--xh-border-control`
  描边，raised 落影保留），外观不变；内嵌标签仍按 `tagVariantForControl(outline)` 落 subtle，与此前一致。
  自定义皮肤若以「无 `data-variant`」判定默认态需改为读取 `outline`。

  **prompt-input 默认落 `outline`。** `variant` 未提供时 root 落 `data-variant="outline"`（此前不发属性，由皮肤
  基础规则按 M1 柔和实体面绘制）。默认外观从「`--xh-material-soft-bg` 底 + `--xh-material-soft-border`
  描边 + 顶光与背景模糊」改为「`--xh-bg-canvas` 底 + `--xh-border-control` 描边，关掉顶光与背景模糊」，
  `--xh-material-soft-shadow` 落影保留；皮肤未改，去掉 soft 材质本身留给后续配方矩阵。自定义皮肤若以
  「无 `data-variant`」判定默认态需改为读取 `outline`。

  **select 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。默认外观从「`--xh-bg-canvas` 底 + 透明描边 + raised 落影」改为
  「`--xh-bg-canvas` 底 + `--xh-border-control` 描边 + 无影」；皮肤未改，由既有 outline 规则承担。内嵌标签
  仍按 `tagVariantForControl(outline)` 落 subtle，与此前一致。自定义皮肤若以「无 `data-variant`」判定默认态
  需改为读取 `outline`。

  **combobox 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **cascader 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **tree-select 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **mention 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前不发
  属性，由皮肤基础规则按缺省档绘制）。基础规则与 outline 档逐值相同（`--xh-bg-canvas` 底 +
  `--xh-border-control` 描边，raised 落影保留），外观不变；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **date-picker 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前
  不发属性，由皮肤基础规则按缺省档绘制）。基础规则的输入行常态描边是透明；outline 档把常态描边换成
  `--xh-border-control`、悬停换成 `--xh-border-control-hover`，底色仍是 `--xh-bg-canvas`，raised 落影保留。
  默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以「无 `data-variant`」判定默认态需
  改为读取 `outline`。

  **date-range-picker 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前
  不发属性，由皮肤基础规则按缺省档绘制）。基础规则的输入行常态描边是透明；outline 档把常态描边换成
  `--xh-border-control`、悬停换成 `--xh-border-control-hover`、悬停底换成 `--xh-bg-subtle`，底色仍是
  `--xh-bg-canvas`，raised 落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以
  「无 `data-variant`」判定默认态需改为读取 `outline`。

  **time-picker 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`（此前
  不发属性，由皮肤基础规则按缺省档绘制）。基础规则的输入行常态描边是透明；outline 档把常态描边换成
  `--xh-border-control`、悬停换成 `--xh-border-control-hover`、悬停底换成 `--xh-bg-subtle`，底色仍是
  `--xh-bg-canvas`，raised 落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以
  「无 `data-variant`」判定默认态需改为读取 `outline`。

  **time-range-picker 默认落 `outline`。** `variant` 未提供时 root 与 positioner 都落 `data-variant="outline"`
  （此前不发属性，由皮肤基础规则按缺省档绘制）。基础规则的输入行常态描边是透明；outline 档把常态描边换成
  `--xh-border-control`、悬停换成 `--xh-border-control-hover`、悬停底换成 `--xh-bg-subtle`，底色仍是
  `--xh-bg-canvas`，raised 落影保留。默认外观因此从「透明描边 + 轻影」变为「描边式 + 轻影」；自定义皮肤若以
  「无 `data-variant`」判定默认态需改为读取 `outline`。

  **input-group 改用 `outline` / `subtle` / `ghost`。** `primary` → `outline`、`secondary` → `subtle`，新增
  `ghost`（静息不画底、描边与落影，悬停与聚焦沿用现有规则浮出）；`variant` 未提供时 root 落
  `data-variant="outline"`（此前不发属性，皮肤基础规则按缺省档绘制，与 outline 逐值相同，外观不变）。
  `InputGroupVariant` 类型删除，改用 `ControlVariant`，与组内字段同一套词。皮肤只把 `secondary` 选择器映射到
  `subtle`，outline 基础规则仍是 `--xh-border-subtle` 假边 + raised 落影，回归 `--xh-border-control` 留给后续
  Field Chrome 配方矩阵。

  **card 改用 `outline` / `subtle` / `ghost`。** `default` → `outline`、`secondary` → `subtle`、`tertiary` → `ghost`、
  `transparent` → `ghost`；`variant` 未提供时 root 落 `data-variant="outline"`（此前落 `default`，皮肤基础规则即
  该档，默认外观不变）。`CardVariant` 类型删除，三端改用 `ControlVariant`。皮肤只把 `secondary` / `transparent`
  选择器映射到 `subtle` / `ghost`，规则体不动；`tertiary` 的 `--xh-bg-subtle-hover` 底色档退役，原 tertiary 作者
  迁到 `ghost` 后卡面不再画底与影。本节覆盖未发布 changeset `card-semantic-surfaces.md` 里的四值旧词。

  **tree 改用 `outline` / `subtle` / `ghost`。** `surface` → `outline`、`plain` → `ghost`；`variant` 未提供时 root 落
  `data-variant="outline"`（此前落 `surface`，皮肤基础规则即该档，默认外观不变）。`TreeVariant` 类型删除，三端改用
  `ControlVariant`。皮肤只把 `plain` 选择器映射到 `ghost`，规则体不动；`subtle` 为新增最小规则（描边透明 +
  `--xh-bg-subtle` 底），此前没有对应外观。

  **json-viewer 改用 `outline` / `subtle` / `ghost`。** `surface` → `outline`、`plain` → `ghost`；`variant` 未提供时 root 落
  `data-variant="outline"`（此前落 `surface`，皮肤基础规则即该档，默认外观不变）。`JsonViewerVariant` 类型删除，三端改用
  `ControlVariant`。皮肤只把 `plain` 选择器映射到 `ghost`，规则体不动；`subtle` 为新增最小规则（描边透明 +
  `--xh-bg-subtle` 底），此前没有对应外观。

  **toolbar 改用 `outline` / `subtle` / `ghost`。** `plain` → `ghost`、`surface` → `outline`；`variant` 未提供时 root 落
  `data-variant="ghost"`（此前不发属性，皮肤基础规则即该档，默认外观不变）。`ToolbarVariant` 类型删除，三端改用
  `ControlVariant`。皮肤只把 `plain` / `surface` 选择器映射到 `ghost` / `outline`，规则体不动：outline 本阶段仍是
  `--xh-bg-surface` 底 + raised 落影、无描边，补 `--xh-border-default` 留给后续配方矩阵；`subtle` 为新增最小规则
  （带内距 + `--xh-bg-subtle` 底，无描边无影），此前没有对应外观。

  **accordion 改用 `outline` / `subtle` / `ghost`。** `plain` → `ghost`、`surface` → `outline`、`bordered` → `outline`；
  `variant` 未提供时 root 落 `data-variant="ghost"`（此前不发属性，皮肤基础规则即该档，默认外观不变）。
  `AccordionVariant` 类型删除，三端改用 `ControlVariant`。皮肤把 `surface` 选择器映射到 `outline`，规则体不动；
  `bordered` 的逐条外框形态退役（其 `gap` 与条目 `border` / `border-radius` 规则删除，公开覆盖槽
  `--xh-accordion-item-gap` 随之退役），原 bordered 作者迁到 `outline` 后得到单一连续表面；`subtle` 为新增最小规则
  （同 outline 的连续表面，底换成 `--xh-bg-subtle`），此前没有对应外观。

  **list 的 `bordered` 并入形态轴。** `bordered` → `variant="outline"`；新增 `variant` 轴，取值 `outline` / `subtle` /
  `ghost`，未提供时 root 落 `data-variant="ghost"`（此前不发属性，皮肤基础规则即该档，默认外观不变）。DOM 属性
  `data-bordered` 不再由 list 发出；三端的 `bordered` prop / attribute 删除。皮肤把 `[data-bordered]` 选择器映射到
  `[data-variant='outline']`，规则体不动；`subtle` 为新增最小规则（不画描边，surface 圆角 + `--xh-bg-subtle` 底），
  此前没有对应外观。示例 `list/03-bordered-hoverable` 改名 `list/03-outline-hoverable`。

  **descriptions 的 `bordered` 并入形态轴。** `bordered` → `variant="outline"`；新增 `variant` 轴，取值 `outline` /
  `subtle` / `ghost`，未提供时 root 落 `data-variant="ghost"`（此前不发属性，皮肤基础规则即该档，默认外观不变）。DOM
  属性 `data-bordered` 不再由 descriptions 发出；三端的 `bordered` prop / attribute 删除。皮肤把 `[data-bordered]`
  选择器（含逐档网格线共 17 处）映射到 `[data-variant='outline']`，规则体不动；`subtle` 为新增最小规则（不画描边也不补
  网格线，surface 圆角 + `--xh-bg-subtle` 底），此前没有对应外观。示例 `descriptions/04-bordered` 改名
  `descriptions/04-outline`。

  **table 的 `borderless` 并入形态轴。** `borderless` → `variant="ghost"`；新增 `variant` 轴，取值 `outline` /
  `subtle` / `ghost`，未提供时 root 落 `data-variant="outline"`（此前由 `borderless` 取反发 `data-bordered`，皮肤
  外框规则即该档，默认外观不变）。DOM 属性 `data-bordered` 不再由 table 发出；三端的 `borderless` prop /
  attribute 删除。皮肤把 `[data-bordered]` 选择器映射到 `[data-variant='outline']`，规则体不动；`subtle` 为新增
  最小规则（不画描边，surface 圆角 + `--xh-bg-subtle` 底），此前没有对应外观。

  **page-header 改用 `outline` / `subtle` / `ghost`，`bordered` 改名 `split`。** `plain` → `ghost`、`surface` →
  `outline`、`raised` → `outline`；`variant` 未提供时 root 落 `data-variant="ghost"`（此前不发属性，皮肤基础规则
  即该档，默认外观不变）。`PageHeaderVariant` 类型删除，三端改用 `ControlVariant`。`bordered` 改名 `split`：
  它画的是页头与下方内容之间的分隔线而非有框/无框，DOM 属性 `data-bordered` 改 `data-split`，且只在 `ghost` 上
  画；有面的两档由描边承担边界。皮肤把 `surface` 映射到 `outline` 并合并原 `raised` 的整圈描边，outline 因此恒带
  `--xh-border-subtle` 描边（原 surface 不写 bordered 时无描边）；`raised` 的抬起投影退役，公开覆盖槽
  `--xh-page-header-shadow` 随之删除；`subtle` 为新增最小规则（描边透明 + `--xh-bg-subtle` 底 + 无影），此前没有
  对应外观。示例 `page-header/02-bordered-footer` 改名 `page-header/02-split-footer`。

  **layout 的 `bordered` 改名 `split`。** 它画的是头部、侧栏、脚部与内容之间的分隔线而非有框/无框（layout 根本身
  无壳），与 `data-split` 既有语义一致，因此不加 `variant` 轴；三端的 `bordered` prop / attribute 改名 `split`，DOM
  属性 `data-bordered` 改 `data-split`，皮肤只把 `[data-bordered]` 选择器映射到 `[data-split]`，规则体不动，外观不变。
  至此库内不再有任何组件发出 `data-bordered`，该属性名进入退役清单。

  **tabs 默认变体改为 `line`。** `variant` 未提供时 root 落 `data-variant="line"`（此前不发属性，皮肤基础规则按
  segment 绘制）。默认外观从「浅色标签带 + 浮起选中面」改为「透明标签带 + 底部指示条 + 品牌字色」；原默认外观写
  `variant="segment"` 取得。皮肤基础规则改为 line 取值（Web Components 升级前无 `data-variant` 的一帧与默认一致），
  `segment` 与 `card` 块补齐原来靠基础规则继承的私有槽（触发器描边、选中描边、选中字色），显式写这两档的外观逐值不变。
  指示条不再对「无 `data-variant`」的根隐藏，只对 `segment` / `card` 隐藏。示例 `tabs/03-variant` 改为展示 segment。

  **text-field 清空钮改走 field-inset ghost 档，标签字号不随档。** connect 在 clear-trigger 上补投影
  `data-xh-action-variant="ghost"`；皮肤删除自写的 `--xh-action-bg-rest/-hover/-pressed` 取值（原悬停
  `--xh-bg-subtle-hover`、按下 `--xh-bg-subtle-active` 属淡底承载阶梯），改由家族 ghost 档给：字段底是 canvas，
  清空钮悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）；使用者槽 `--xh-text-field-action-bg`
  /`-bg-hover`/`-bg-active` 保留为覆盖入口，缺省指向家族档值。label 的私有 `--xh-_text-field-label-font-size` 删除，
  `--xh-text-field-label-font-size` 缺省改为 `--xh-text-label-size`：sm 档标签由 13px 升为 14px、lg 档由 16px 降为
  14px，md 不变。control 上补映射 `--xh-field-glyph-size`，`--xh-text-field-icon-size` 使用者槽在视觉盒内重新生效
  （此前被家族 chrome 的 `--xh-icon-size` 覆盖）；清空钮内字形改按 field-inset 档取 `--xh-_action-profile-glyph-size`。

  **color-field 清空钮改走 field-inset ghost 档，标签字号不随档。** connect 在 clear-trigger 上补投影
  `data-xh-action-variant="ghost"`；皮肤不再自写 200/300 的淡底阶梯，清空钮悬停 `--xh-bg-subtle`（100）、按下
  `--xh-bg-subtle-hover`（200），使用者槽 `--xh-color-field-action-bg`/`-bg-hover`/`-bg-active` 保留为覆盖入口。
  label 的私有 `--xh-_color-field-label-font-size` 删除，`--xh-color-field-label-font-size` 缺省改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。control 补映射 `--xh-field-glyph-size`，
  `--xh-color-field-icon-size` 在视觉盒内重新生效；清空钮内字形按 field-inset 档取 `--xh-_action-profile-glyph-size`。

  **number-field 接入 Field Chrome 与 Action Control，默认去 raised 落影，加减钮改为 field-inset 正方盒。**
  connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省
  `outline`），input 上投影 `data-xh-field-input` / `data-xh-field-layout="single-line"` / `data-readonly`，
  prefix / suffix 投影 `data-xh-field-affix`，increment / decrement 投影 `data-xh-action-control` +
  `field-inset` + `ghost` + `always` + size。皮肤删除 control 自画盒与五态、input / affix 自写重置、三档
  variant 块与 `--xh-_number-field-*` 形态私有槽，改为向家族桥接槽映射。默认外观变化：outline 档不再带
  `--xh-elevation-raised` 落影（字段家族不消费 raised）；focus 与 invalid 时底色保持 canvas（原聚焦换
  `--xh-bg-subtle` 底）；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；加减钮由「占满控件高度、
  圆角 0、悬停透明、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 / lg 36px，
  compact 依令牌）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，
  粗指针下不再放大真实按钮盒与控件最小高度，改由家族伪元素外扩 44px 命中区，control 不再 `overflow: hidden`；
  输入与动作组之间的半高分隔线改画在减钮的 `background-image` 上（`::after` 让给粗指针热区），RTL 由
  `[dir='rtl']` 换边，forced-colors 用 `ButtonText` 重画。label 的 `--xh-number-field-label-font-size` 缺省改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。公开覆盖槽退役：`--xh-number-field-touch-target-size`
  （家族热区不读组件槽）、`--xh-number-field-control-bg-focus`、`--xh-number-field-control-bg-invalid`（家族聚焦与
  无效态不换底）；新增 `--xh-number-field-control-fg`、`--xh-number-field-trigger-radius`；
  `--xh-number-field-trigger-bg-active` 改指向家族按压桥接槽，`--xh-number-field-trigger-divider-h` 改按钮高的
  百分比解析（缺省仍 50%）。

  **password-input 接入 Field Chrome 与 Action Control，默认去 raised 落影，无 control 结构不再画盒。**
  connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省
  `outline`），input 上投影 `data-xh-field-input` / `data-xh-field-layout="single-line"` / `data-readonly`，
  visibility-trigger 投影 `data-xh-action-control` + `field-inset` + `ghost` + `always` + size。皮肤删除 control
  自画盒与五态、独立 input 自画盒与五态、四条 autofill、三档 variant 块、tone 语气块与 `--xh-_password-input-*`
  形态私有槽，改为向家族桥接槽映射。默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`（subtle / ghost 的语气淡底改由家族 `--xh-_tone-subtle` 链给）；不写
  `control` 时输入框与按钮是独立元素，不再绘制描边、底与落影的外壳；自动填充由家族用 `--xh-bg-canvas` 实体底
  与 `--xh-fg-default` 前景重绘，不再按形态 / 只读 / 禁用派生；切换钮由「`--xh-control-action-size` 方盒、control
  圆角、悬停 `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 /
  md 32 / lg 36px，compact 依令牌）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+
  0.97 按压，粗指针命中区由家族伪元素外扩 44px；切换钮占 Tab 位，control 内仍保留自己的焦点环以区分两个停靠点。
  输入与切换钮之间的半高分隔线改画在切换钮的 `background-image` 上（`::after` 让给粗指针热区），贴在靠输入的
  那一侧、长度按钮高的 50% 解析，RTL 由 `[dir='rtl']` 换边，forced-colors 用 `CanvasText` / `GrayText` 重画。
  label 的 `--xh-password-input-label-font-size` 缺省改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。
  公开覆盖槽退役（独立 input 不再画盒）：`--xh-password-input-input-bg`、`-input-bg-disabled`、`-input-bg-hover`、
  `-input-bg-readonly`、`-input-border`、`-input-border-focus`、`-input-border-hover`、`-input-border-invalid`、
  `-input-h`、`-input-min-w`、`-input-px`、`-input-radius`、`-input-shadow`；新增 `--xh-password-input-control-fg`。

  **pin-input 每格接入 Field Chrome，默认去 raised 落影，焦点边不随 tone。** connect 在每一格 input 上投影
  `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；格子自身就是视觉盒，
  不投影 `data-xh-field-input`（否则家族会重置格子的边框）。皮肤删除格子自画的描边、底、圆角、落影、悬停与
  invalid / readonly / disabled 面、三档 variant 块与 `--xh-_pin-input-box-*` 形态私有槽，改为向家族桥接槽映射
  （`--xh-pin-input-box-*` 使用者槽全部保留）；自动填充仍由皮肤自写（家族规则命不中），但不再叠加落影。默认
  外观变化：outline 档格子不再带 `--xh-elevation-raised` 落影；当前格与聚焦格的描边一律
  `--xh-border-control-focus`，不再随 `tone`（subtle / ghost 的语气淡底改由家族 `--xh-_tone-subtle` 链给）；
  填满态品牌描边不变。label 的 `--xh-pin-input-label-font-size` 缺省改为 `--xh-text-label-size`（sm 13px → 14px、
  lg 16px → 14px）。

  **date-field 接入 Field Chrome 与 Action Control，默认去 raised 落影，清空钮改走 field-inset ghost 档，段位前景改
  淡底前景。** connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、
  缺省 `outline`）；段位是 div 而非原生输入，不投影 `data-xh-field-input`；clear-trigger 投影 `data-xh-action-control` +
  `field-inset` + `ghost` + `has-value` + size 与 `data-xh-action-has-value`。皮肤删除 control 自画盒与悬停 / 聚焦 /
  invalid / readonly / disabled 五态、三档 variant 块与 `--xh-_date-field-control-*` 形态私有槽，改为向家族桥接槽映射
  （`--xh-date-field-control-*` 使用者槽全部保留，`--xh-date-field-control-shadow` 缺省改为 `none`）。默认外观变化：
  outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`（subtle / ghost
  的语气淡底改由家族 `--xh-_tone-subtle` 链给）；disabled 描边由家族落 `--xh-border-default`；盒上的指针改为
  `default`（段位靠键盘编辑，不是文本光标）。清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停
  `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 /
  lg 36px，compact 依令牌）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，
  粗指针命中区由家族伪元素外扩 44px；使用者槽 `--xh-date-field-action-bg`/`-bg-hover`/`-bg-active`/`-action-radius`
  保留为覆盖入口，`--xh-date-field-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。当前段反白的
  前景由 `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`（淡底前景一律 on-brand-subtle）。label 的私有
  `--xh-_date-field-label-font-size` 删除，`--xh-date-field-label-font-size` 缺省改为 `--xh-text-label-size`
  （sm 13px → 14px、lg 16px → 14px）。

  **time-field 接入 Field Chrome 与 Action Control，默认去 raised 落影，清空钮改走 field-inset ghost 档，段位前景改
  淡底前景。** connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、
  缺省 `outline`）；段位是 div 而非原生输入，不投影 `data-xh-field-input`；clear-trigger 投影 `data-xh-action-control` +
  `field-inset` + `ghost` + `has-value` + size 与 `data-xh-action-has-value`。皮肤删除 control 自画盒与悬停 / 聚焦 /
  invalid / readonly / disabled 五态、三档 variant 块与 `--xh-_time-field-control-*` 形态私有槽，改为向家族桥接槽映射
  （`--xh-time-field-control-*` 使用者槽全部保留，`--xh-time-field-control-shadow` 缺省改为 `none`）。默认外观变化：
  outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`（subtle / ghost
  的语气淡底改由家族 `--xh-_tone-subtle` 链给）；disabled 描边由家族落 `--xh-border-default`；盒上的指针改为
  `default`。段位悬停底由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载阶梯）；当前段反白的前景由
  `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`。清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停
  `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 /
  lg 36px，compact 依令牌）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，
  粗指针命中区由家族伪元素外扩 44px；使用者槽 `--xh-time-field-action-bg`/`-bg-hover`/`-bg-active`/`-action-radius`
  保留为覆盖入口，`--xh-time-field-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。label 的私有
  `--xh-_time-field-label-font-size` 删除，`--xh-time-field-label-font-size` 缺省改为 `--xh-text-label-size`
  （sm 13px → 14px、lg 16px → 14px）。

  **editable 接入 Field Chrome 与 Action Control，默认去 raised 落影，三颗动作钮改为 field-inset 正方盒。** connect
  在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）与
  `data-readonly`，input 上投影 `data-xh-field-input` / `data-xh-field-layout="single-line"` / `data-readonly`，
  edit / submit / cancel 三颗钮投影 `data-xh-action-control` + `field-inset` + `ghost` + `always` + size。皮肤删除
  control 自画盒与悬停 / 聚焦 / invalid / readonly / disabled 五态、input 自写重置 / 五态 / 两条 autofill、三档
  variant 块与 `--xh-_editable-control-*` 形态私有槽，改为向家族桥接槽映射。默认外观变化：outline 档不再带
  `--xh-elevation-raised` 落影；聚焦与 invalid 不再换底（此前聚焦底 `--xh-bg-subtle`）；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`；disabled 描边由 `--xh-border-subtle` 改为家族的 `--xh-border-default`；
  control 不再 `overflow: hidden`（家族粗指针热区伪元素会被它裁掉）。三颗钮由「占满控件高度、圆角 0、悬停透明、
  按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 / lg 36px，compact 依令牌）、inset
  圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，粗指针下不再放大真实按钮盒与
  控件最小高度，改由家族伪元素外扩 44px 命中区；动作组与内容段之间的半高分隔线改画在编辑钮 / 确认钮的
  `background-image` 上（`::after` 让给粗指针热区），RTL 由 `[dir='rtl']` 换边，forced-colors 用 `ButtonText` 重画。
  label 的私有 `--xh-_editable-label-font-size` 删除，`--xh-editable-label-font-size` 缺省改为 `--xh-text-label-size`
  （sm 13px → 14px、lg 16px → 14px）。公开覆盖槽退役：`--xh-editable-touch-target-size`（家族热区不读组件槽）、
  `--xh-editable-control-bg-focus`、`--xh-editable-control-bg-invalid`（家族聚焦与无效态不换底）、`--xh-editable-input-h`
  （盒内 input 由家族撑满控件高度）；新增 `--xh-editable-control-fg`、`--xh-editable-control-px`（缺省 0）、
  `--xh-editable-trigger-radius`；`--xh-editable-trigger-bg` / `-bg-hover` / `-bg-active` / `-bg-disabled` 改指向家族
  ghost 档桥接槽。

  **tags-input 接入 Field Chrome 与 Action Control，默认去 raised 落影，清空钮改走 field-inset ghost 档，键盘走到的
  标签改为当前项淡底。** connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` /
  `data-xh-field-layout="multi-tag"` / `data-variant`（与 root 同源、缺省 `outline`），input 上投影
  `data-xh-field-input`（布局落在 control 上，不重复投影），clear-trigger 投影 `data-xh-action-control` +
  `field-inset` + `ghost` + `has-value` + size 与 `data-xh-action-has-value`。皮肤删除 control 自画盒与悬停 / 聚焦 /
  invalid / readonly / disabled 五态、input 自写重置 / 两条 autofill、三档 variant 块与 `--xh-_tags-input-control-*`
  形态私有槽，改为向家族桥接槽映射（`--xh-tags-input-control-*` 使用者槽保留，`--xh-tags-input-control-shadow`
  缺省改为 `none`）。默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`（subtle / ghost 的语气淡底改由家族 `--xh-_tone-subtle` 链给）；disabled
  描边由家族落 `--xh-border-default`；纵向内衬由 `--xh-space-0_5` 改为家族 multi-tag 布局的 `--xh-space-1`，
  **公开覆盖槽 `--xh-tags-input-control-py` 退役**（纵向内衬由家族布局给，不再读组件槽）；新增
  `--xh-tags-input-input-fg`。键盘走到的标签（`data-highlighted`）由品牌实心 `--xh-bg-brand` + `--xh-fg-on-brand`
  改为当前项淡底 `--xh-bg-brand-subtle` + `--xh-fg-on-brand-subtle`（写了 `tone` 时取 `--xh-_tone-subtle` /
  `--xh-_tone-fg`），删除钮字色随之换成淡底前景；就地编辑框的焦点环改直接取 `--xh-ring-focus`，invalid 时
  `--xh-ring-invalid`。清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停 `--xh-bg-subtle-hover`（200）、
  按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒（sm 24 / md 32 / lg 36px，compact 依令牌）、inset
  圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，粗指针命中区由家族伪元素外扩
  44px；`--xh-tags-input-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。label 的私有
  `--xh-_tags-input-label-font-size` 删除，`--xh-tags-input-label-font-size` 缺省改为 `--xh-text-label-size`
  （sm 13px → 14px、lg 16px → 14px）。

  **mention 输入框接入 Field Chrome，默认去 raised 落影；候选行接入 Collection Item，补上按下面。** connect 在
  input 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-xh-field-layout="single-line"` / `data-variant`
  （与 root 同源、缺省 `outline`）与 `data-readonly`；输入框自身就是视觉盒，不投影 `data-xh-field-input`。item 投影
  `data-xh-collection-item` / `data-xh-collection-size` / `data-xh-collection-context="overlay"`，item-text 投影
  `data-xh-collection-slot="text"`。皮肤删除 input 自画盒与悬停 / 聚焦 / invalid / readonly / disabled 五态、三档
  variant 块与 `--xh-_mention-input-*` 形态私有槽，改为向家族桥接槽映射（`--xh-mention-input-*` 使用者槽保留，
  `--xh-mention-input-shadow` 缺省改为 `none`）；自动填充仍由皮肤自写（家族按 input 角色给的规则命不中），不再叠
  落影。默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再
  随 `tone`；disabled 描边由家族落 `--xh-border-default`。候选行删除自写的网格 / 内衬 / 圆角 / 字色 / 高亮底 / 禁用
  色，改为映射家族桥接槽：悬停与高亮 `--xh-bg-subtle`（100）不变，新增按下 `--xh-bg-subtle-hover`（200）与按压时长
  （此前零 `:active` 面）；新增 `--xh-mention-item-bg-pressed` 覆盖槽。候选面加 `overscroll-behavior: contain`；三端
  自绘条改传 `size: 'sm'`，条子厚度由 6px 改为浮层 4px 档。label 的 `--xh-mention-label-font-size` 缺省由随档的
  `--xh-_mention-font-size` 改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **combobox 接入 Field Chrome / Action Control / Collection Item，默认去 raised 落影，`data-multiline` 视觉钩子与
  `--xh-combobox-control-py` 槽退役。** connect 在 control 上投影 `data-xh-field-chrome` / `data-xh-field-size` /
  `data-variant`（与 root 同源、缺省 `outline`）；input 投影 `data-xh-field-input` 与 `data-xh-field-layout`
  （单行 `single-line`、textarea 宿主 `textarea`），旧 `data-multiline` 属性不再产出，自定义皮肤改读布局值，不提供
  双写兼容。trigger（展开钮，`display="always"`）与 clear-trigger（`display="has-value"` + `data-xh-action-has-value`）
  投影 field-inset ghost 档；item 投影 `data-xh-collection-item` / `-size` / `-context="overlay"`，item-text 与
  item-indicator 各投影 `data-xh-collection-slot`。皮肤删除 control 自画盒与悬停 / 聚焦 / invalid / readonly /
  disabled 五态、三档 variant 块与 `--xh-_combobox-control-*` 形态私有槽，改为映射家族桥接槽（`--xh-combobox-control-*`
  使用者槽保留，`--xh-combobox-control-shadow` 缺省改为 `none`）；多行宿主的 `padding-block` 由家族 textarea 布局给
  （写在 textarea 自身），`--xh-combobox-control-py` 槽删除。input 删除自写重置、占位与两条 autofill，改映射
  `--xh-field-input-*` / `--xh-field-placeholder-fg` / `--xh-field-autofill-*`，新增 `--xh-combobox-input-fg` 覆盖槽。
  默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随
  `tone`；disabled 描边由家族落 `--xh-border-default`。展开钮与清空钮由「`--xh-control-action-size` 方盒、control
  圆角、悬停 `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`（300）」改为 field-inset 档正方盒
  （sm 24 / md 32 / lg 36px）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97
  按压，粗指针命中区由家族伪元素外扩；`--xh-combobox-action-radius` 缺省由 `--xh-shape-control` 改为
  `--xh-shape-inset`。候选行删除自写的排布 / 内衬 / 圆角 / 字色 / 高亮底 / 禁用色，改为映射家族桥接槽：悬停与高亮
  `--xh-bg-subtle`（100）不变，新增按下 `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面）；新增
  `--xh-combobox-item-bg-pressed` 与 `--xh-combobox-item-check-fg` 覆盖槽（旧 `--xh-combobox-item-indicator-fg`
  留在兜底位）；对号显隐由家族按 `aria-selected` 给。候选面加 `overscroll-behavior: contain`；三端自绘条改传
  `size: 'sm'`，条子厚度由 6px 改为浮层 4px 档。label 的 `--xh-combobox-label-font-size` 缺省由随档的
  `--xh-_combobox-label-font-size` 改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **select 接入 Field Chrome 与 Action Control，默认去 raised 落影，列表接自绘条。** connect 在 control 上投影
  `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；trigger 是撑满盒的
  按钮，不投影 `data-xh-field-input`；clear-trigger 投影 field-inset ghost 档（`display="has-value"` +
  `data-xh-action-has-value`）。皮肤删除 control 自画盒与悬停 / invalid / 聚焦 / readonly / disabled 五态、三档 variant
  块与 `--xh-_select-control-*` 形态私有槽，改为映射家族桥接槽（`--xh-select-control-*` 使用者槽保留，
  `--xh-select-control-shadow` 缺省改为 `none`，盒上指针 `pointer`）。默认外观变化：不写 variant 时描边由透明改为
  `--xh-border-control`（与 outline 档逐值相同），不再带 `--xh-elevation-raised` 落影；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`；disabled 描边由家族落 `--xh-border-default`。清空钮由
  「`--xh-control-action-size` 方盒、control 圆角、悬停 `--xh-bg-subtle-hover`（200）、按下 `--xh-bg-subtle-active`
  （300）」改为 field-inset 档正方盒（sm 24 / md 32 / lg 36px）、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下
  `--xh-bg-subtle-hover`（200）+ 0.97 按压，粗指针命中区由家族伪元素外扩；`--xh-select-action-radius` 缺省由
  `--xh-shape-control` 改为 `--xh-shape-inset`。list 三端接入自绘条（壳 positioner、浮层 4px 档）并加
  `overscroll-behavior: contain`；Vue / React 的 select 上下文新增 `controlRef` / `listRef`，层分支由 `[trigger]`
  改为 `[control, positioner]`（点清空钮与按住条子都算层内交互）。label 的 `--xh-select-label-font-size` 缺省由
  随档的 `--xh-_select-label-font-size` 改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **tree-select 接入 Field Chrome / Action Control / Collection Item，默认去 raised 落影，
  `--xh-tree-select-item-selected-font-weight` 改名 `--xh-tree-select-item-font-weight-selected`。** connect 在
  control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；
  clear-trigger 投影 field-inset ghost 档（`display="has-value"` + `data-xh-action-has-value`）；叶子 item 与分支
  branch-control 都投影 `data-xh-collection-item` / `-size` / `-context="overlay"`，item-text / branch-text 投影
  `data-xh-collection-slot="text"`，item-indicator 投影 `"indicator"`，branch-trigger / branch-indicator 投影
  `"prefix"`。皮肤删除 control 自画盒与五态、三档 variant 块与 `--xh-_tree-select-border/-bg/-shadow/-ring` 形态私有
  槽，改为映射家族桥接槽（`--xh-tree-select-control-*` 使用者槽保留，`--xh-tree-select-control-shadow` 缺省改为
  `none`，盒上指针 `pointer`）。默认外观变化：outline 档不再带 `--xh-elevation-raised` 落影；焦点描边一律
  `--xh-border-control-focus`，不再随 `tone`；disabled 描边由家族落 `--xh-border-default`。清空钮由
  「`--xh-control-action-size` 方盒、control 圆角、悬停 200、按下 300」改为 field-inset 档正方盒、inset 圆角、
  悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压；`--xh-tree-select-action-radius`
  缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。树行删除自写的排布 / 高亮底 / 选中字色字重 / 禁用色，改为
  映射家族桥接槽：悬停与高亮 `--xh-bg-subtle`（100）不变，新增按下 `--xh-bg-subtle-hover`（200）与按压时长
  （此前零 `:active` 面）；叶子的层级缩进由 `padding-inline-start` 改为家族网格首列的占位伪元素（文字起点不变）；
  新增 `--xh-tree-select-item-bg-pressed` 与 `--xh-tree-select-item-check-fg` 覆盖槽（旧
  `--xh-tree-select-item-indicator-fg` 留在兜底位）；分支行的选中对号与半选横线仍按 `data-selected` /
  `data-indeterminate` 显形；懒分支取数失败（`data-error`）的行面映射回常态，不引入家族告警面，该行仍可激活
  （Enter / 点行重试），悬停与键盘高亮 100、按下 200 与键盘焦点环由皮肤在家族解算点上接回。content 加
  `overscroll-behavior: contain`；三端自绘条改传 `size: 'sm'`，条子厚度由 6px 改为浮层 4px 档。label 的
  `--xh-tree-select-label-font-size` 缺省由随档的私有槽改为 `--xh-text-label-size`（sm 13px → 14px、
  lg 16px → 14px）。

  **cascader 接入 Field Chrome / Action Control / Collection Item，默认去 raised 落影，
  `--xh-cascader-item-selected-font-weight` 改名 `--xh-cascader-item-font-weight-selected`。** connect 在 control
  上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；
  clear-trigger 投影 field-inset ghost 档（`display="has-value"` + `data-xh-action-has-value`）；列内 item 与搜索
  search-item 都投影 `data-xh-collection-item` / `-size` / `-context="overlay"`，item-text 投影
  `data-xh-collection-slot="text"`，item-indicator 投影 `"indicator"`。皮肤删除 control 自画盒与五态、三档 variant
  块与 `--xh-_cascader-border/-bg/-shadow/-ring` 形态私有槽，改为映射家族桥接槽（`--xh-cascader-control-*`
  使用者槽保留，`--xh-cascader-control-shadow` 缺省改为 `none`，盒上指针 `pointer`）。默认外观变化：outline 档
  不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；disabled 描边由
  家族落 `--xh-border-default`。清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停 200、按下 300」改为
  field-inset 档正方盒、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97
  按压；`--xh-cascader-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。列内条目删除自写的
  排布 / 高亮底 / 展开路径底 / 选中字色字重 / 禁用色，改为映射家族桥接槽：悬停与高亮 `--xh-bg-subtle`（100）、
  展开路径 `--xh-cascader-item-bg-active` 缺省 `--xh-bg-subtle`（与悬停同档）不变，新增按下
  `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面）；分支箭头落在家族网格的 suffix 列；新增
  `--xh-cascader-item-bg-pressed` 与 `--xh-cascader-item-check-fg` 覆盖槽（旧 `--xh-cascader-item-indicator-fg`
  留在兜底位）。搜索候选没有正文部件，行保持块级排版、对号仍在末端预留轨内绝对定位，状态面同走家族。
  content / column / search-list 加 `overscroll-behavior: contain`；content 横向自绘条改传 `size: 'sm'`
  （浮层 4px 档）；每一列与搜索列表各自接一路贴层（`anchor: 'layer'`）的自绘竖条，条子节点紧跟在该列 /
  列表之后、贴其行内末端，列的原生细条随之隐藏，列间分隔线改按 `column ~ column` 取后续列；content 上声明
  `--xh-scrollbar-track-bg: transparent`。label 的 `--xh-cascader-label-font-size` 缺省由随档的私有槽改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **date-picker 接入 Field Chrome / Action Control / Collection Item，浮层改 floating 材质，去 raised 落影，
  `--xh-date-picker-content-highlight` / `--xh-date-picker-content-backdrop` 槽退役。** connect 在 control 上投影
  `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；trigger（日历钮，
  `display="always"`）与 clear-trigger（`display="has-value"` + `data-xh-action-has-value`）投影 field-inset ghost 档；
  confirm-trigger 投影 Action Control `profile="text"` / `variant="solid"`（面板内唯一主要动作，固定 sm 档）；preset
  与 time-item 投影 `data-xh-collection-item` / `-size` / `-context="overlay"`。皮肤删除 control 自画盒与五态、
  三档 variant 块与 `--xh-_date-picker-control-*` 形态私有槽，改为映射家族桥接槽（`--xh-date-picker-control-*`
  使用者槽保留，`--xh-date-picker-control-shadow` 缺省改为 `none`，盒上指针 `default`）。默认外观变化：outline 档
  描边由透明改为 `--xh-border-control`，不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，
  不再随 `tone`；打开中的 control 不再另画焦点环；disabled 描边由家族落 `--xh-border-default`；段位反白前景由
  `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`。日历钮与清空钮由「`--xh-control-action-size` 方盒、control 圆角、
  悬停 200、按下 300、打开中 300」改为 field-inset 档正方盒、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下
  `--xh-bg-subtle-hover`（200）+ 0.97 按压，打开中与悬停同档；`--xh-date-picker-action-radius` 缺省由
  `--xh-shape-control` 改为 `--xh-shape-inset`。确认钮的品牌实心、悬停 / 按下 / 按压 / 焦点环改由家族 solid 档给，
  `--xh-date-picker-confirm-trigger-shadow` 缺省由内高光改为 `none`。浮层 content 由「`--xh-border-subtle` 描边 +
  frosted 落影 + 透明顶光」改为 floating 三件套：`--xh-border-default` 描边 + `--xh-bg-surface` 底 +
  `--xh-elevation-floating` 落影，顶光伪元素与 backdrop 两行删除，`--xh-date-picker-content-highlight` /
  `--xh-date-picker-content-backdrop` 槽删除。time-item 选中面由「`--xh-bg-brand-subtle` 底 + `--xh-fg-brand` 字 +
  medium 字重」改为透明底 + 末端对号、正文与字重保持 rest（§7.3 浮层瞬态集合）；preset 与 time-item 新增按下
  `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面），新增 `--xh-date-picker-preset-bg-pressed` /
  `--xh-date-picker-time-item-bg-pressed` 覆盖槽。content / preset-group / time-column 加
  `overscroll-behavior: contain`；三端自绘条改传 `size: 'sm'` 并补横轴（皮肤 `overflow: auto` 两轴都滚）；preset-group
  （竖 + 横）与每一 time-column（竖）各自接一路贴层（`anchor: 'layer'`）的自绘条，条子节点紧跟在该列之后、贴其盒子，
  列的原生细条随之隐藏，content 上声明 `--xh-scrollbar-track-bg: transparent`，选项列与日历之间的空当改按
  `preset-group ~ calendar` 取。time-item 的行字色与字重改按值选择族同一套映射：新增
  `--xh-date-picker-time-item-fg`（rest 字色，缺省家族行字色 `--xh-material-frosted-fg`，各主题与 forced-colors 下
  与 `--xh-fg-default` 同值）与 `--xh-date-picker-time-item-font-weight-selected`（缺省 regular）覆盖槽。label 的
  `--xh-date-picker-label-font-size` 缺省由随档的私有槽改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **date-range-picker 接入 Field Chrome / Action Control / Collection Item，浮层改 floating 材质，去 raised 落影，
  `--xh-date-range-picker-content-highlight` / `--xh-date-range-picker-content-backdrop` 槽退役。** connect 在
  control 上投影 `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；
  trigger（日历钮，`display="always"`）与 clear-trigger（`display="has-value"` + `data-xh-action-has-value`）投影
  field-inset ghost 档；preset 投影 `data-xh-collection-item` / `-size` / `-context="overlay"`。皮肤删除 control
  自画盒与五态、三档 variant 块与 `--xh-_date-range-picker-control-*` 形态私有槽，改为映射家族桥接槽
  （`--xh-date-range-picker-control-*` 使用者槽保留，`--xh-date-range-picker-control-shadow` 缺省改为 `none`，盒上
  指针 `default`）。默认外观变化：outline 档描边由透明改为 `--xh-border-control`，不再带 `--xh-elevation-raised`
  落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；打开中的 control 不再另画焦点环；disabled 描边由
  家族落 `--xh-border-default`；两组段位的反白前景由 `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`。日历钮与清空钮
  由「`--xh-control-action-size` 方盒、control 圆角、悬停 200、按下 300、打开中 300」改为 field-inset 档正方盒、
  inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，打开中与悬停同档；
  `--xh-date-range-picker-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。浮层 content 由
  「`--xh-border-subtle` 描边 + frosted 落影 + 透明顶光」改为 floating 三件套：`--xh-border-default` 描边 +
  `--xh-bg-surface` 底 + `--xh-elevation-floating` 落影，顶光伪元素与 backdrop 两行删除，
  `--xh-date-range-picker-content-highlight` / `--xh-date-range-picker-content-backdrop` 槽删除。preset 新增按下
  `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面），新增 `--xh-date-range-picker-preset-bg-pressed`
  覆盖槽。content 与 preset-group 加 `overscroll-behavior: contain`；三端 content 自绘条改传 `size: 'sm'` 并补横轴
  （皮肤 `overflow: auto` 两轴都滚）；preset-group 接一路贴层（`anchor: 'layer'`，竖 + 横）的自绘条，条子节点紧跟
  在该列之后、贴其盒子，列的原生细条随之隐藏，content 上声明 `--xh-scrollbar-track-bg: transparent`，选项列与
  日历之间的空当改按 `preset-group ~ calendar` 取；Vue 的 `XhDateRangePickerPresetGroup` 因此以片段作根，直通属性由
  组件自己接住落到列节点。label 的 `--xh-date-range-picker-label-font-size` 缺省由随档的私有槽改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **time-picker 接入 Field Chrome / Action Control / Collection Item，浮层改 floating 材质，去 raised 落影，
  时间格选中只留对号，`--xh-time-picker-content-highlight` / `-backdrop` 与 `--xh-time-picker-item-bg-checked` /
  `-bg-checked-hover` / `-fg-checked` / `-weight-checked` 槽退役。** connect 在 control 上投影 `data-xh-field-chrome`
  / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；trigger（展开钮，`display="always"`）与
  clear-trigger（`display="has-value"` + `data-xh-action-has-value`）投影 field-inset ghost 档；preset 与 item 投影
  `data-xh-collection-item` / `-size` / `-context="overlay"`。皮肤删除 control 自画盒与五态、三档 variant 块与
  `--xh-_time-picker-control-*` 形态私有槽，改为映射家族桥接槽（`--xh-time-picker-control-*` 使用者槽保留，
  `--xh-time-picker-control-shadow` 缺省改为 `none`，盒上指针 `default`）。默认外观变化：outline 档描边由透明改为
  `--xh-border-control`，不再带 `--xh-elevation-raised` 落影；焦点描边一律 `--xh-border-control-focus`，不再随
  `tone`；打开中的 control 不再另画焦点环；disabled 描边由家族落 `--xh-border-default`；段位反白前景由
  `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`，段位悬停底由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`
  （100，canvas 承载）。展开钮与清空钮由「`--xh-control-action-size` 方盒、control 圆角、悬停 200、按下 300、打开中
  300」改为 field-inset 档正方盒、inset 圆角、悬停 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）+
  0.97 按压，打开中与悬停同档；`--xh-time-picker-action-radius` 缺省由 `--xh-shape-control` 改为 `--xh-shape-inset`。
  浮层 content 由「`--xh-border-subtle` 描边 + frosted 落影 + 透明顶光」改为 floating 三件套：`--xh-border-default`
  描边 + `--xh-bg-surface` 底 + `--xh-elevation-floating` 落影，顶光伪元素与 backdrop 两行删除，
  `--xh-time-picker-content-highlight` / `--xh-time-picker-content-backdrop` 槽删除。item 选中面由
  「`--xh-bg-brand-subtle` 底 + `--xh-fg-brand` 字 + medium 字重」改为透明底 + 末端对号、正文与字重保持 rest
  （§7.3 浮层瞬态集合）：`--xh-time-picker-item-bg-checked` / `-bg-checked-hover` / `-weight-checked` 槽删除，
  `--xh-time-picker-item-fg-checked` 改名为 `--xh-time-picker-item-fg-selected`（与值选择族同名），新增
  `--xh-time-picker-item-font-weight-selected`（缺省 regular）；item 的 rest 字色缺省由 `--xh-fg-default` 改为家族
  行字色 `--xh-material-frosted-fg`（各主题与 forced-colors 下同值）。preset 与 item 新增按下 `--xh-bg-subtle-hover`
  （200）与按压时长（此前零 `:active` 面），新增 `--xh-time-picker-preset-bg-pressed` / `--xh-time-picker-item-bg-pressed`
  覆盖槽。preset-group 与各 column 加 `overscroll-behavior: contain`，各自接一路贴层（`anchor: 'layer'`，竖）的
  自绘条：条子节点紧跟在该列之后、贴其盒子，列的原生细条随之隐藏，content 上声明
  `--xh-scrollbar-track-bg: transparent`，列与列之间的分隔线改按 `column ~ column` 取；Vue 的
  `XhTimePickerPresetGroup` / `XhTimePickerColumn` 因此以片段作根，直通属性由组件自己接住落到列节点。label 的
  `--xh-time-picker-label-font-size` 缺省由随档的私有槽改为 `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **time-range-picker 接入 Field Chrome / Action Control / Collection Item，浮层改 floating 材质，去 raised 落影，
  时间格选中只留对号，`--xh-time-range-picker-content-highlight` / `-backdrop` 与 `--xh-time-range-picker-item-bg-checked`
  / `-bg-checked-hover` / `-fg-checked` / `-weight-checked` 槽退役。** 与 time-picker 同构：connect 在 control 上投影
  `data-xh-field-chrome` / `data-xh-field-size` / `data-variant`（与 root 同源、缺省 `outline`）；trigger（展开钮，
  `display="always"`）与 clear-trigger（`display="has-value"` + `data-xh-action-has-value`）投影 field-inset ghost
  档；preset 与 item 投影 `data-xh-collection-item` / `-size` / `-context="overlay"`。皮肤删除 control 自画盒与
  五态、三档 variant 块与 `--xh-_time-range-picker-control-*` 形态私有槽，改为映射家族桥接槽
  （`--xh-time-range-picker-control-*` 使用者槽保留，`--xh-time-range-picker-control-shadow` 缺省改为 `none`，盒上
  指针 `default`）。默认外观变化：outline 档描边由透明改为 `--xh-border-control`，不再带 `--xh-elevation-raised`
  落影；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；打开中的 control 不再另画焦点环；disabled 描边由
  家族落 `--xh-border-default`；两组段位的反白前景由 `--xh-fg-brand` 改为 `--xh-fg-on-brand-subtle`，段位悬停底由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100）。展开钮与清空钮由「`--xh-control-action-size` 方盒、
  control 圆角、悬停 200、按下 300、打开中 300」改为 field-inset 档正方盒、inset 圆角、悬停 `--xh-bg-subtle`（100）、
  按下 `--xh-bg-subtle-hover`（200）+ 0.97 按压，打开中与悬停同档；`--xh-time-range-picker-action-radius` 缺省由
  `--xh-shape-control` 改为 `--xh-shape-inset`。浮层 content 由「`--xh-border-subtle` 描边 + frosted 落影 + 透明
  顶光」改为 floating 三件套：`--xh-border-default` 描边 + `--xh-bg-surface` 底 + `--xh-elevation-floating` 落影，
  顶光伪元素与 backdrop 两行删除，`--xh-time-range-picker-content-highlight` / `--xh-time-range-picker-content-backdrop`
  槽删除。item 选中面由「`--xh-bg-brand-subtle` 底 + `--xh-fg-brand` 字 + medium 字重」改为透明底 + 末端对号、
  正文与字重保持 rest（§7.3 浮层瞬态集合）：`--xh-time-range-picker-item-bg-checked` / `-bg-checked-hover` /
  `-weight-checked` 槽删除，`--xh-time-range-picker-item-fg-checked` 改名为 `--xh-time-range-picker-item-fg-selected`
  （与值选择族同名），新增 `--xh-time-range-picker-item-font-weight-selected`（缺省 regular）；item 的 rest 字色缺省由
  `--xh-fg-default` 改为家族行字色 `--xh-material-frosted-fg`（各主题与 forced-colors 下同值）。preset 与 item 新增
  按下 `--xh-bg-subtle-hover`（200）与按压时长（此前零 `:active` 面），新增 `--xh-time-range-picker-preset-bg-pressed`
  / `--xh-time-range-picker-item-bg-pressed` 覆盖槽。content（横向）、preset-group 与各 column 加
  `overscroll-behavior: contain`；content 的横向自绘条三端接在浮层壳上（`size: 'sm'`，浮层壳记进层分支），
  preset-group 与各 column 各接一路贴层（`anchor: 'layer'`，竖）的自绘条：条子节点紧跟在该列之后、贴其盒子，列的
  原生细条随之隐藏，positioner 与 content 上声明 `--xh-scrollbar-track-bg: transparent`，列与列之间的分隔线改按
  `column ~ column` 取；Vue 的 `XhTimeRangePickerPresetGroup` / `XhTimeRangePickerColumn` 因此以片段作根，直通属性
  由组件自己接住落到列节点。label 的 `--xh-time-range-picker-label-font-size` 缺省由随档的私有槽改为
  `--xh-text-label-size`（sm 13px → 14px、lg 16px → 14px）。

  **input-group 组壳改为字段描边式，去 raised 落影。** 组壳（root 的 `::before` 外轮廓）静息描边由 `--xh-border-subtle`
  改为 `--xh-border-control`、悬停由 `--xh-border-default` 改为 `--xh-border-control-hover`；`--xh-input-group-shadow`
  缺省由 `--xh-elevation-raised` 改为 `none`（槽保留）。`subtle` 档悬停浮出的描边由 `--xh-border-default` 改为
  `--xh-border-control`，`ghost` 档悬停同样浮出 `--xh-border-control`（此前 ghost 悬停边取基础规则的
  `--xh-border-default`）。子字段压平规则以 `[data-xh-field-chrome]` 为键，接入家族的字段在组内自动压平为透明，
  不另画一层。

  **prompt-input 接入 Field Chrome 与 Action Control，去 soft 材质与顶光 / 背景模糊，输入段改透明。** connect 在 root
  上投影 `data-xh-field-chrome` / `data-xh-field-size`（缺省 `md`，`data-variant` 已缺省 `outline`），input 投影
  `data-xh-field-input`（刻意不投影 `data-xh-field-layout`），submit-trigger 投影 Action Control `profile="text"` /
  `display="always"` / `size`，`variant` 按 loading 在 `solid`（发送，与 Button 缺省同为品牌实心）与 `subtle`（停止，
  中性淡底）间切换，并与原生 `disabled` 同步投影 `data-disabled`。皮肤删除 root 的 soft 材质私有槽、渐变顶光、
  backdrop 两行、自写 hover / focus-within / disabled 与三档 variant 块，改为映射家族桥接槽（`--xh-prompt-input-bg`
  / `-bg-hover` / `-bg-disabled` / `-border` / `-border-hover` / `-border-focus` / `-shadow` / `-radius` / `-p` /
  `-gap` / `-icon-size` 使用者槽保留为第一参数，`--xh-prompt-input-shadow` 缺省改为 `none`，`--xh-field-control-height`
  落 `auto` 随内容长高）。默认外观变化：root 由「M1 soft 底 + soft 描边 + 顶光 + 背景模糊 + soft 落影」（outline
  档已是 canvas + border-control）改为家族描边式，全部三档不再有落影与顶光；焦点描边一律 `--xh-border-control-focus`，
  不再随 `tone`；disabled 描边由家族落 `--xh-border-default`；生成中（`data-loading`）外框仍保持默认前景与文本光标。
  textarea 由「`--xh-material-soft-focus-surface` 实体阅读底 + `--xh-material-soft-fg` 字」改为透明底 + `--xh-fg-default`
  字（`--xh-prompt-input-input-fg` / `-input-font-size` / `-placeholder-fg` / `-input-autofill-bg` / `-input-autofill-fg`
  使用者槽保留，自动填充底缺省改为 `--xh-bg-canvas`）。发送钮的品牌实心 / 悬停 / 按下 / 0.97 按压 / 焦点环 / 禁用面
  改由家族 text solid 档给（`--xh-prompt-input-send-bg*` / `-send-fg` / `-send-bg-off` / `-stop-bg*` / `-stop-fg` /
  `-submit-px` / `-submit-radius` / `-submit-shadow` / `-submit-font-size` / `-submit-font-weight` 使用者槽保留），
  停止身份的悬停 / 按下由自写 200 / 300 改为家族 subtle 档 200 / 300。

  **field 的 control 接入 Field Chrome，去 raised 落影、加描边。** connect 在 control（作者自己的原生控件）上投影
  `data-xh-field-chrome` / `data-xh-field-size="md"` / `data-variant="outline"`（Field 没有 size / variant 轴，固定投这
  两档），控件自身即视觉盒。皮肤删除 control 自写的边、底、影、圆角、outline、transition 与 hover / focus-visible /
  invalid / disabled 四条规则，改为映射家族桥接槽：`--xh-field-control-h` / `-px` / `-bg` / `-bg-hover` / `-bg-disabled`
  / `-fg` / `-border` / `-border-hover` / `-border-focus` / `-border-invalid` / `-shadow` / `-radius` / `-font-size`
  使用者槽保留，新增 `--xh-field-control-bg-readonly`（只读底，缺省 `--xh-bg-subtle`）；`--xh-field-control-ring` 槽删除
  （焦点环一律公共 `--xh-ring-focus`）。默认外观变化：静息由「透明边 + `--xh-elevation-raised` 落影」改为
  `--xh-border-control` 描边 + `--xh-bg-canvas` 底 + 无影（`--xh-field-control-shadow` 缺省改为 `none`）；悬停描边由
  `--xh-border-default` 改为 `--xh-border-control-hover`；焦点描边一律 `--xh-border-control-focus`，不再随 `tone`；
  只读换 `--xh-bg-subtle` 底；禁用由家族落 `--xh-border-default` 描边 + `--xh-bg-subtle` 底 + `--xh-fg-disabled`。
  Vue / React 的 `XhFieldControl` 把属性合并到自带解剖的子节点（库内薄封装或写了 `data-scope` 的元素）时，与
  `data-scope` / `data-part` 一并剔除家族标记（`data-xh-*`）与 `data-variant`，封装根上不会再套一层字段外壳、作者在
  封装上写的形态也不被盖掉；`useFieldControl` 同样只交出接线属性。Web Components 的 `<xh-field>` 把 control 属性直接
  打在作者标出的节点上：`control` 应标在真控件（`<input>` / `<textarea>` / `<select>`）上，标在包裹层上会在真控件外
  多出一层外壳。

  **form 的提交 / 重置钮接入 Action Control，错误摘要去 raised 落影。** connect 在 submit-trigger 上投影
  `data-xh-action-control` / `profile="text"` / `variant="solid"`（表单提交是主要动作，与 Button 缺省同为品牌实心）/
  `display="always"` / `size="md"`，reset-trigger 同样投影但 `variant="outline"`（非 Button 的触发器缺省中性描边）。
  皮肤删除两颗钮自写的盒、底、边、字体、transition、hover / active / 缩放 / disabled 与提交钮的品牌底 / 高光规则，
  改为映射家族桥接槽（`--xh-form-trigger-h` / `-px` / `-radius` / `-font-size` / `-bg` / `-bg-hover` / `-bg-active` /
  `-bg-disabled` / `-fg` / `-border` / `-border-hover` / `-border-disabled` 与 `--xh-form-submit-bg` / `-bg-hover` /
  `-bg-active` / `-fg` / `-border` / `-border-hover` / `-border-active` / `-shadow` 使用者槽保留为第一参数）。默认外观
  变化：重置钮由「`--xh-bg-subtle` 淡底 + `--xh-border-control` 描边、悬停 200 / 按下 300」改为透明底 +
  `--xh-border-control` 描边、悬停 `--xh-bg-subtle`（100）/ 按下 `--xh-bg-subtle-hover`（200）；提交钮的品牌实心、
  悬停 / 按下、0.97 按压、currentColor 焦点环与顶边内高光改由家族给，禁用面由家族落 `--xh-bg-subtle` 底 +
  `--xh-fg-disabled`（`--xh-form-trigger-bg-disabled` / `-border-disabled` 仍可覆盖）；error-summary 的
  `--xh-form-summary-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`（静态反馈面只靠描边分层）。

  **fieldset 的组标题归集合标题角色。** legend 的 `--xh-fieldset-legend-fg` 缺省由 `--xh-fg-default` 改为
  `--xh-fg-muted`（§6.4 集合标题：`--xh-fg-muted`，与组 `--xh-space-2`，字号字重同字段标签）；无效 / 禁用 /
  必填星、说明与错误文案不变。

  **field-array 的四颗把手接入 Action Control，阶梯改 100 / 200。** connect 在 item-delete-trigger /
  move-up-trigger / move-down-trigger 上投影 `data-xh-action-control` / `profile="icon"` / `variant="ghost"` /
  `display="always"` / `size="xs"`（24px 正方盒，与此前 `--xh-control-action-size` 同尺寸），add-trigger 投影
  `profile="text"` / `variant="outline"` / `display="always"` / `size="md"`。皮肤删除四颗钮自写的盒、底、边、字体、
  transition、hover / active / 缩放 / `[aria-disabled]` 规则，改为映射家族桥接槽（`--xh-field-array-trigger-size` /
  `-radius` / `-bg` / `-bg-hover` / `-bg-active` / `-fg` / `-fg-hover` / `-font-size`、`--xh-field-array-item-delete-fg-hover`、
  `--xh-field-array-add-height` / `-px` / `-radius` / `-bg` / `-bg-hover` / `-bg-active` / `-fg` / `-border` /
  `-border-hover` / `-border-disabled` / `-font-size`、`--xh-field-array-action-gap` 使用者槽保留为第一参数）；
  add-trigger 保留 `border-style: dashed`。默认外观变化：三颗行内把手与新增钮的悬停由 `--xh-bg-subtle-hover`（200）
  改为 `--xh-bg-subtle`（100）、按下由 `--xh-bg-subtle-active`（300）改为 `--xh-bg-subtle-hover`（200）（白底承载
  阶梯）；`--xh-field-array-icon-size` 由 root 上的 `--xh-glyph-size-text`（随文 1em）改为各钮按档取
  `--xh-_action-profile-glyph-size`（行内把手 16px、新增钮 20px），只在四颗钮上生效；粗指针下四颗钮由家族
  外扩 44px 热区；禁用面由家族按 `data-disabled` 给（透明底 + `--xh-fg-disabled`，新增钮描边 `--xh-border-subtle`）。

  **card 的 outline 卡面补 `--xh-border-default` 描边，subtle 去落影，标题与说明按 Surface 排版档。**
  `--xh-card-border` 缺省由 `transparent` 改为 `--xh-border-default`（Card 是唯一登记 raised 的静态面，raised
  必带描边，边界由描边承担、落影只是抬起的加成）；subtle 档改为 `--xh-bg-subtle` 淡底 + 透明占位边 + 无影
  （`--xh-card-shadow` 在 subtle 与 ghost 两档的缺省都是 `none`），ghost 档补透明占位边，三档几何一致。
  `--xh-card-title-font-weight` 缺省由 `--xh-font-weight-medium` 改为 `--xh-font-weight-semibold`（Surface 标题
  14/600）；`--xh-card-description-font-size` 缺省由 `--xh-text-label-size` 改为 `--xh-text-secondary-size`、
  `--xh-card-description-leading` 由 `--xh-text-body-leading` 改为 `--xh-leading-normal`（说明 13/fg-muted）；
  `--xh-card-p` 缺省由 `--xh-space-4` 改为 `--xh-surface-pad-lg`（同为 16px，Surface 内衬只走 `--xh-surface-*`）。

  **alert 改中性描边面去 raised 落影，关闭钮接入 Action Control，指示符统一 md 档。** 根面的
  `--xh-alert-border` 缺省由 `transparent` 改为 `--xh-border-default`、`--xh-alert-bg` 缺省直接落 `--xh-bg-surface`、
  `--xh-alert-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`（静态反馈面只靠描边分层，私有槽
  `--xh-_alert-surface` / `--xh-_alert-edge` 删除）；`--xh-alert-icon-size` 在 root 上的缺省由 `--xh-glyph-size-sm`
  改为 `--xh-glyph-size-md`（Feedback 指示符统一 md）。connect 在 close-trigger 上投影 `data-xh-action-control` /
  `profile="icon"` / `variant="ghost"` / `display="always"` / `size="sm"`；皮肤删除关闭钮自写的盒、底、字体、
  transition、hover / active / 缩放 / disabled 规则与粗指针外扩伪元素，改为映射家族桥接槽（`--xh-alert-close-size` /
  `-radius` / `-bg-hover` / `-bg-active` / `-fg` / `-fg-hover` 使用者槽保留为第一参数，`--xh-alert-icon-size` 在关闭钮上
  按 sm 档取 16px）。默认外观变化：关闭钮悬停由 `--xh-_tone-subtle-hover`（20%）改为 `--xh-_tone-subtle`（12%）、按下由
  `--xh-_tone-subtle-active`（28%）改为 `--xh-_tone-subtle-hover`（20%）（白底承载阶梯，随语气）；粗指针热区与禁用面
  （透明底 + `--xh-fg-disabled`）改由家族给。

  **toast 改 sheet 三件套，两颗钮接入 Action Control，指示符统一 md 档，标题与说明按 Feedback 排版档。**
  `--xh-toast-border` 缺省由 `transparent` 改为 `--xh-material-elevated-border`、`--xh-toast-bg` 由 `--xh-bg-surface`
  改为 `--xh-material-elevated-bg`、`--xh-toast-fg` 由 `--xh-fg-default` 改为 `--xh-material-elevated-fg`、
  `--xh-toast-shadow` 由 `--xh-elevation-sheet` 改为 `--xh-material-elevated-shadow`（sheet 面必有 1px 描边，亮暗两档
  同源；亮色 `--xh-material-elevated-bg` 为 oklch 0.99 非纯白，与页面白底有极浅色差，属 sheet 三件套既定取值，与 dialog
  同）。`--xh-toast-icon-size` 在 root 上的缺省由 `--xh-glyph-size-sm` 改为 `--xh-glyph-size-md`；
  `--xh-toast-title-font-weight` 缺省 medium → semibold，`--xh-toast-description-font-size` 缺省 `--xh-text-label-size` →
  `--xh-text-secondary-size`、`--xh-toast-description-leading` `--xh-text-body-leading` → `--xh-leading-normal`。
  connect 在 action-trigger 上投影 `data-xh-action-control` / `profile="text"` / `variant="outline"` / `display="always"` /
  `size="sm"`，close-trigger 投影 `profile="icon"` / `variant="ghost"` / `display="always"` / `size="xs"`（24px，与此前
  `--xh-control-action-size` 同尺寸；显隐仍由皮肤按 root 悬停 / 焦点只压 opacity，不走家族的 hover-focus——那一档用
  visibility 收起，占 Tab 位的叉会被键盘漏掉）。皮肤删除两颗钮自写的盒、底、边、字体、transition、hover / active /
  缩放 / disabled 规则与粗指针外扩伪元素，改为映射家族桥接槽（`--xh-toast-action-h` / `-px` / `-radius` / `-bg` /
  `-bg-hover` / `-bg-active` / `-fg` / `-border` / `-font-weight` 与 `--xh-toast-close-size` / `-radius` / `-bg` /
  `-bg-hover` / `-bg-active` / `-border` / `-fg` / `-fg-hover` 使用者槽保留为第一参数）。默认外观变化：操作钮由
  「`--xh-bg-subtle` 淡底 + `--xh-border-default` 描边、悬停 200 / 按下 300、字号随条子 14px」改为透明底 +
  `--xh-border-control` 描边、悬停 `--xh-bg-subtle`（100）+ `--xh-border-control-hover` / 按下 `--xh-bg-subtle-hover`
  （200）、字号取 sm 档 `--xh-control-font-sm`，底 / 边 / 字钉在中性面上不随 `tone`；关闭钮由「`--xh-bg-subtle` 淡底 +
  `--xh-border-default` 描边、悬停 200 / 按下 300」改为静息透明无边、悬停 `--xh-_tone-subtle`（12%，随语气）/ 按下
  `--xh-_tone-subtle-hover`（20%）；粗指针热区与禁用面改由家族给；compact 密度下关闭钮固定 24px（此前 20px）。

  **notification 卡片改 sheet 三件套，两颗钮接入 Action Control，卡片内图标统一 md 档。**
  `--xh-notification-item-border` 缺省由 `--xh-border-default` 改为 `--xh-material-elevated-border`、`--xh-notification-item-bg`
  由 `--xh-bg-surface-raised` 改为 `--xh-material-elevated-bg`、`--xh-notification-item-fg` 由 `--xh-fg-default` 改为
  `--xh-material-elevated-fg`、`--xh-notification-item-shadow` 由 `--xh-elevation-sheet` 改为 `--xh-material-elevated-shadow`
  （与 toast 同一套 sheet 三件套）；`--xh-notification-icon-size` 在 item 上的缺省由 `--xh-control-indicator-size` 改为
  `--xh-glyph-size-md`（Feedback 指示符统一 md；叉与操作钮的字形改按各自按钮档取值）。connect 在 item-action-trigger 上
  投影 `data-xh-action-control` / `profile="text"` / `variant="outline"` / `display="always"` / `size="sm"`，
  item-close-trigger 投影 `profile="icon"` / `variant="ghost"` / `display="always"` / `size="sm"`（32px，钉在卡片角上的
  叉与浮层角落关闭钮同一档）。皮肤删除两颗钮自写的盒、底、边、字体、transition、hover / active / 缩放 / disabled 规则与
  粗指针外扩伪元素，改为映射家族桥接槽（`--xh-notification-action-h` / `-px` / `-radius` / `-bg` / `-bg-hover` /
  `-bg-active` / `-fg` / `-border` / `-font-weight` 与 `--xh-notification-close-size` / `-radius` / `-bg-hover` /
  `-bg-active` / `-fg` / `-fg-hover` 使用者槽保留为第一参数）。默认外观变化：操作钮由「`--xh-bg-subtle` 淡底 +
  `--xh-border-default` 描边、悬停 200 / 按下 300、字号随卡片 14px」改为透明底 + `--xh-border-control` 描边、悬停
  `--xh-bg-subtle`（100）+ `--xh-border-control-hover` / 按下 `--xh-bg-subtle-hover`（200）、字号取 sm 档
  `--xh-control-font-sm`，底 / 边 / 字钉在中性面上不随 `tone`；叉的悬停由 `--xh-bg-subtle-hover`（200）改为
  `--xh-_tone-subtle`（12%，随语气）/ 按下由 `--xh-bg-subtle-active`（300）改为 `--xh-_tone-subtle-hover`（20%）；
  粗指针热区与禁用面改由家族给。

  **empty-state 的标题与说明按 Surface 排版档。** md 档标题由 `--xh-control-font-lg`（16px）改为 `--xh-text-label-size`
  （14/600，Surface / Feedback 标题档；真源 §6.4 只有 14/600 与页面级 heading-3 两档），sm 档不再另给字号（同 14），
  lg 档仍为 `--xh-text-heading-3-size`；`--xh-empty-state-description-font-size` 缺省由 `--xh-text-body-size` 改为
  `--xh-text-secondary-size`、`--xh-empty-state-description-leading` 由 `--xh-text-body-leading` 改为 `--xh-leading-normal`
  （说明 13/fg-muted）。根面无壳，不画边、底与影，未变。

  **code-view 根面去 raised 落影，折叠条接入 Action Control disclosure-trigger 档。** `--xh-code-view-shadow` 缺省由
  `--xh-elevation-raised` 改为 `none`（静态内容面 = `--xh-border-default` 描边 + `--xh-bg-surface` + 无影，边与底未变）。
  connect 在 fold-trigger 上投影 `data-xh-action-control` / `profile="disclosure-trigger"` / `variant="ghost"` /
  `display="always"` / `size`（随 `size`，缺省 md）。皮肤删除折叠条自写的盒、底、字体、transition、hover 与整条缩放规则，
  改为映射家族桥接槽（`--xh-code-view-px` / `--xh-code-view-fold-py` / `--xh-code-view-header-font-size` /
  `--xh-code-view-fold-fg` / `--xh-code-view-fold-bg-hover` / `--xh-code-view-header-border` 使用者槽保留为第一参数，
  圆角归零贴住卡边，顶边分隔线经家族四个状态的边色槽映射保持在场）。默认外观变化：悬停由 `--xh-bg-subtle-hover`（200）
  改为 `--xh-bg-subtle`（100，白底承载），按下由整条缩放 0.97 改为只换面到 `--xh-bg-subtle-hover`（200）；折叠条的
  最小高度取 md 档 `--xh-control-h-md`（36px，此前随内容约 31px），字与内衬不变。

  **diff-view 根面改 border-default 描边去 raised 落影，折叠格按钮接入 Action Control disclosure-trigger 档，图标改 md 档。**
  `--xh-diff-view-border` 缺省由 `--xh-border-subtle` 改为 `--xh-border-default`、`--xh-diff-view-shadow` 缺省由
  `--xh-elevation-raised` 改为 `none`（静态内容面 = 描边 + `--xh-bg-surface` + 无影，`--xh-border-subtle` 不作根面外边）；
  头部下边、行号列右边与并排接缝的内部分隔线从 `--xh-diff-view-border` 拆出新槽 `--xh-diff-view-divider`（缺省
  `--xh-border-subtle`），此前一把 `--xh-diff-view-border` 同时改根边与分隔线的作者需再写 `--xh-diff-view-divider`。
  `--xh-diff-view-icon-size` 缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md` 并随 `data-size` 换档
  （sm 16 / md 20 / lg 24；截断提示条的警告字形随之）。connect 在 gap-trigger 上投影 `data-xh-action-control` /
  `profile="disclosure-trigger"` / `variant="ghost"` / `display="always"` / `size`（随 `size`，缺省 md）；皮肤删除折叠格按钮
  自写的盒、底、字体、transition、hover 与整条缩放规则，改为映射家族桥接槽（`--xh-diff-view-px` / `--xh-diff-view-font-size` /
  `--xh-diff-view-gap-fg` / `--xh-diff-view-gap-bg-hover` 使用者槽保留为第一参数，高度锚在 `--xh-diff-view-line-height` 上
  与相邻代码行同高），gap 行作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`。默认外观变化：按下由整条缩放 0.97
  改为只换面到 `--xh-bg-subtle-active`（300，淡底承载），悬停仍为 `--xh-bg-subtle-hover`（200）。

  **log 根面改 surface 底，回底钮接入 Action Control floating 档并改 frosted 四件套。** `--xh-log-bg` 缺省由
  `--xh-bg-subtle` 改为 `--xh-bg-surface`（描边与淡底互斥：`--xh-border-default` 描边 + surface 底 + 无影，与
  code-view / diff-view / json-viewer 同走 solid），root 新增 `--xh-log-shadow` 槽（缺省 `none`）。connect 在
  scroll-to-end-trigger 上投影 `data-xh-action-control` / `profile="floating"` / `variant="ghost"` / `display="always"` /
  `size="xs"`（`--xh-control-box-sm` 32px，与此前 `--xh-control-h-sm` 同尺寸）。皮肤删除回底钮自写的盒、边、底、影、
  transition、hover 与缩放规则，改为映射家族桥接槽（`--xh-log-scroll-to-end-trigger-size` / `-radius` / `-bg` / `-bg-hover` /
  `-border` / `-shadow` / `-fg` 使用者槽保留为第一参数）；材质由「`--xh-bg-surface-raised` + `--xh-border-default` +
  `--xh-elevation-raised`」改为角落浮钮族的 frosted 四件套（`--xh-material-frosted-bg / -border / -shadow / -backdrop`，
  字色 `--xh-material-frosted-fg`；raised 只给 Card 与可抬起部件）。`--xh-log-icon-size` 从 root 移到回底钮上，缺省由
  `--xh-glyph-size-text` 改为家族 xs 档字形 `--xh-_action-profile-glyph-size`（16px）。默认外观变化：悬停由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下换面到 `--xh-bg-subtle-hover`（200）并保留
  0.97 缩放；粗指针热区与禁用面改由家族给。

  **json-viewer 三端不再渲染自绘滚动条，分支行补按压换面，图标改 md 档。** 树档 / 原文档容器是页内结构容器
  （与 Tree 同类），真源 §6.6 把自绘条只给浮层与定高小列表：Vue / React / Web Components 删除 `useScrollbars` /
  `ScrollbarsController` 接线，root 下不再挂 `[data-scope="scrollbar"]` 节点、`tree` / `text` 不再带 `data-xh-scrollbar`，
  两档容器走 reset 层的原生细条（依赖 `[data-scope][data-part]` 节点或作者容器的 `data-xh-scroll`）；皮肤删除 root 上的
  `--xh-scrollbar-track-bg: transparent` 死声明与 `position: relative`。以「root 下有条子」为前提的 DOM 查询与样式需改。
  面的写法收敛：`tree` / `text` / `empty` 三块面直接写 `--xh-json-viewer-border` → `--xh-border-default`、
  `--xh-json-viewer-bg` → `--xh-bg-surface`，新增 `--xh-json-viewer-shadow`（缺省 `none`），subtle / ghost 两档改由
  root 的 `data-variant` 向三块面下发透明边与底（此前经私有槽 `--xh-_json-viewer-border` / `-bg` 中转，外观逐值不变）。
  分支行 `branch-control` 新增按下换面 `--xh-json-viewer-row-bg-active`（缺省 `--xh-bg-subtle-hover`，白底承载 hover 100 →
  pressed 200，集合行不允许零反馈）。`--xh-json-viewer-icon-size` 缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md`
  并随 `data-size` 换档（sm 16 / md 20 / lg 24；展开箭头的兜底字形随之）。

  **tool-call 根面改 border-default 描边去 raised 落影，开关接入 Action Control disclosure-trigger 档，退场改 exit 曲线。**
  `--xh-tool-call-border` 缺省由 `--xh-border-subtle` 改为 `--xh-border-default`、`--xh-tool-call-shadow` 缺省由
  `--xh-elevation-raised` 改为 `none`（静态内容面 = 描边 + `--xh-bg-surface` + 无影；subtle 档随之无影；语气色条叠写时
  以 `0 0 0 transparent` 零影占位）；审批位与详情区的内部分隔线从 `--xh-tool-call-border` 拆出新槽 `--xh-tool-call-divider`
  （缺省 `--xh-border-subtle`），此前一把 `--xh-tool-call-border` 同时改根边与分隔线的作者需再写 `--xh-tool-call-divider`。
  connect 在 trigger 上投影 `data-xh-action-control` / `profile="disclosure-trigger"` / `variant="ghost"` / `display="always"` /
  `size`（随 `size`，缺省 md）；皮肤删除开关自写的盒、底、字体、transition、hover / 缩放 / disabled 规则，改为映射家族桥接槽
  （`--xh-tool-call-px` / `-py` / `-font-size` / `-trigger-gap` / `-trigger-fg` / `-trigger-bg-hover` / `-trigger-radius` 使用者槽
  保留为第一参数，内衬沿用卡片档位），subtle 档根面作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`。
  `--xh-tool-call-icon-size` 在 root 上的缺省由 `--xh-glyph-size-text` 改为 `--xh-glyph-size-md`，开关内的指示符改按家族档字形取值。
  详情区收起动画的曲线由 `--xh-motion-ease-enter-strong` 改为 `--xh-motion-ease-exit`（§9.4 退场 exit 档）。默认外观变化：
  outline 档悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下由整条缩放 0.97 改为只换面到
  `--xh-bg-subtle-hover`（200）；subtle 档悬停 200 / 按下 300；开关最小高度取 md 档 `--xh-control-h-md`（36px，此前随内容约
  33px），行内文字行高改 `--xh-leading-none`；粗指针热区与禁用面改由家族给。

  **reasoning 淡底面去 raised 落影，outline 档改 border-default 描边，开关接入 Action Control disclosure-trigger 档。**
  `--xh-reasoning-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`（缺省 subtle 淡底面无影；语气色条叠写时以
  `0 0 0 transparent` 零影占位），outline 档 `--xh-reasoning-border` 缺省由 `--xh-border-subtle` 改为 `--xh-border-default`
  （静态内容面 = 描边 + `--xh-bg-surface` + 无影）。connect 在 trigger 上投影 `data-xh-action-control` /
  `profile="disclosure-trigger"` / `variant="ghost"` / `display="always"` / `size`（随 `size`；不写时取 sm，与皮肤缺省字号
  `--xh-control-font-sm` 同档）；皮肤删除开关自写的盒、底、字体、transition、hover / 缩放 / disabled 规则，改为映射家族桥接槽
  （`--xh-reasoning-px` / `-py` / `-font-size` / `-trigger-gap` / `-trigger-fg` / `-trigger-bg-hover` / `-trigger-radius`
  使用者槽保留为第一参数，内衬沿用本组件档位），缺省 subtle 根面作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`
  （200 → 300），outline / ghost 档改回白底阶梯（100 → 200）。`--xh-reasoning-icon-size` 在 root 上的缺省由
  `--xh-glyph-size-text` 改为按 `data-size` 换档（缺省与 sm 档 `--xh-glyph-size-sm` 16px、md 20px、lg 24px，此前 1em），
  与开关的家族档位同步。
  默认外观变化：按下由整条缩放 0.97 改为只换面到 `--xh-bg-subtle-active`（300）；开关最小高度取 sm 档 `--xh-control-h-sm`
  （32px），行内文字行高改 `--xh-leading-none`；开关字色三态停在 `--xh-fg-muted`；粗指针热区与禁用面改由家族给。

  **approval 根面改 border-default 描边去 raised 落影，授权行接入 Action Control row 档，两颗钮接入 text 档。**
  `--xh-approval-border` 缺省由 `--xh-border-strong` 改为 `--xh-border-default`（语气色边只在作者打了 `tone` 时染上，
  拆成独立的 `[data-tone]` 规则）、落定后 `--xh-approval-border-settled` 缺省由 `--xh-border-subtle` 改为
  `--xh-border-default`、`--xh-approval-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`（静态内容面 = 描边 +
  `--xh-bg-surface` + 无影；subtle 档随之无影）。connect 在 item 上投影 `data-xh-action-control` / `profile="row"` /
  `variant="ghost"` / `display="always"` / `size`，在 approve-trigger 上投影 `profile="text"` / `variant="solid"`、在
  deny-trigger 上投影 `profile="text"` / `variant="outline"`（档位随 `size`，缺省 md）；两颗钮新增 `data-disabled`
  （落定时两颗都投，必选项没勾满时只投批准；判定在途仍只走 `data-loading` + `aria-disabled`，家族给在途面）。
  皮肤删除授权行与两颗钮自写的盒、底、边、字体、transition、hover / 缩放 / disabled 规则，改为映射家族桥接槽
  （`--xh-approval-item-*`、`--xh-approval-action-*`、`--xh-approval-approve-*`、`--xh-approval-deny-*` 使用者槽保留为
  第一参数）；subtle 档根面作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`。默认外观变化：授权行悬停由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下由整行缩放 0.97 改为只换面到
  `--xh-bg-subtle-hover`（200），行最小高度取 row 档 `--xh-control-h-md`（36px，此前随内容约 29px），行内文字行高由 UA
  `normal` 改为 `--xh-leading-normal`（皮肤在 item 上写正文行高，不吃家族单行档）；批准钮按下同时换底到 `--xh-bg-brand-active`、
  必选项没勾满时的置灰底 `--xh-approval-approve-bg-off`
  缺省由 `--xh-bg-muted` 改为 `--xh-bg-subtle`；拒绝钮悬停由 200 改为 100、按下换面 200 并浮出 `--xh-border-control-hover`
  描边，落定后的描边 `--xh-approval-deny-border-off` 缺省由 `--xh-border-default` 改为 `--xh-border-subtle`（家族 outline
  禁用面）。标题字重 `--xh-approval-title-font-weight` 缺省由 `--xh-text-label-weight`（500）改为
  `--xh-font-weight-semibold`（600），说明行高由 `--xh-text-body-leading` 改为 `--xh-leading-normal`。connect 在
  approve-trigger 上与根同值投影 `data-tone`（与 Button 同构）：家族的深色 solid 规则只看触发器自身的 `data-tone`，此前
  暗色下批准钮的实心面会落回品牌色，现在亮暗两态都随 `tone` 取语气色。
  `--xh-approval-icon-size` 缺省由 `--xh-glyph-size-text` 改为按 `data-size` 换档（sm 16 / md 20 / lg 24），勾选记号里的勾
  改按指示符盒比例量（0.75 盒宽），新增 `--xh-approval-indicator-icon-size` 覆盖它；在途圆环的圆角由 `--xh-shape-pill`
  改为 `--xh-shape-circle`（正方盒取圆）。

  **question-flow 根面改 border-default 描边去 raised 落影，选项行接入 Action Control row 档，四颗钮接入 icon / text 档。**
  `--xh-question-flow-border` 缺省由 `--xh-border-subtle` 改为 `--xh-border-default`、`--xh-question-flow-shadow` 缺省由
  `--xh-elevation-raised` 改为 `none`（静态内容面 = 描边 + `--xh-bg-surface` + 无影；subtle 档随之无影），三档形态改由
  `data-variant` 规则直接写底与边（此前经私有槽中转，outline / subtle / ghost 观感逐值不变）。connect 在 item 上投影
  `data-xh-action-control` / `profile="row"` / `variant="ghost"`，在 prev-trigger / next-trigger 上投影 `profile="icon"` /
  `variant="ghost"` / `size="xs"`（24px 方格），在 skip-trigger 上投影 `profile="text"` / `variant="ghost"`、在 submit-trigger 上
  投影 `profile="text"` / `variant="solid"`（档位随 `size`，缺省 md）；四颗钮新增 `data-disabled`（与原生 `disabled` 同步，
  家族按它给禁用面）。皮肤删除选项行与四颗钮自写的盒、底、边、字体、transition、hover / 缩放 / disabled 规则，改为映射家族
  桥接槽（`--xh-question-flow-item-*`、`-step-*`、`-action-*`、`-skip-*`、`-submit-*` 使用者槽保留为第一参数）；subtle 档
  根面作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`。默认外观变化：选项行、翻页钮与跳过钮悬停由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下换面到 `--xh-bg-subtle-hover`（200）——选项行
  只换面不再缩放，行最小高度取 row 档 `--xh-control-h-md`（36px，此前随内容约 29px），行内文字行高仍是
  `--xh-leading-normal`（皮肤在 item 上写回正文行高，不吃家族单行档）；
  翻页钮字号取 xs 档 `--xh-control-font-sm`（箭头字形仍按根上的 `--xh-question-flow-icon-size` 量）；提交钮答不动时的置灰底
  `--xh-question-flow-submit-bg-off` 缺省由 `--xh-bg-muted` 改为 `--xh-bg-subtle`。题干字重 `--xh-question-flow-prompt-font-weight`
  缺省由 `--xh-text-label-weight`（500）改为 `--xh-font-weight-semibold`（600）。单选记号盒的圆角
  `--xh-question-flow-indicator-radius-single` 缺省由 `--xh-shape-pill` 改为 `--xh-shape-circle`（正方盒取圆）；记号盒里的勾
  `--xh-question-flow-indicator-icon-size` 缺省由 `--xh-glyph-size-text` 改为按盒比例量（0.75 盒宽）。connect 在
  submit-trigger 上与根同值投影 `data-tone`（与 Button 同构）：家族的深色 solid 规则只看触发器自身的 `data-tone`，此前
  暗色下提交钮的实心面会落回品牌色，现在亮暗两态都随 `tone` 取语气色。

  **message-feed 回底钮接入 Action Control floating 档并改 frosted 四件套，粘底视口补稳定滚动槽。** connect 在
  scroll-to-end-trigger 上投影 `data-xh-action-control` / `profile="floating"` / `variant="ghost"` / `display="always"` /
  `size="xs"`（`--xh-control-box-sm` 32px 正方盒，与此前 `--xh-control-h-sm` 同尺寸）；皮肤删除回底钮自写的盒、边、底、影、
  transition、hover / 缩放规则，改为映射家族桥接槽（`--xh-message-feed-scroll-to-end-trigger-*` 使用者槽保留为第一参数），
  材质由 raised 三件（`--xh-border-default` + `--xh-bg-surface-raised` + `--xh-elevation-raised`）改为 frosted 四件套
  （`--xh-material-frosted-bg` / `-border` / `-shadow` / `-backdrop`，字色 `--xh-material-frosted-fg`；角落浮钮族与
  log / back-top 同档）。默认外观变化：悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下
  缩放并换面到 `--xh-bg-subtle-hover`（200）；`--xh-message-feed-icon-size` 从 root 移到回底钮，缺省由 `--xh-glyph-size-text`
  改为家族 xs 档字形 `--xh-_action-profile-glyph-size`（16px）。viewport 新增 `scrollbar-gutter: stable`（带 `data-xh-scrollbar`
  的容器除外）：流式视口的内容高度一直在变，原生条出现与消失时不再推动文字，右侧常留一条条宽的空道。

  **accordion outline 根面补 border-default 描边，标题栏接入 Action Control disclosure-trigger 档；collapsible 触发器同档接入。**
  accordion 的 outline 档新增使用者槽 `--xh-accordion-border`（缺省 `--xh-border-default`，1px 描边；此前只有底无边），
  与条与条之间的分隔线槽 `--xh-accordion-item-border` 各管各的；subtle 档补一圈透明边位（三档几何一致）并作为淡底承载面
  下发 `--xh-action-host-bg-hover / -pressed`（200 → 300）。两家的 connect 在 trigger 上投影 `data-xh-action-control` /
  `profile="disclosure-trigger"` / `variant="ghost"` / `display="always"` / `size`（随 `size`，缺省 md）；皮肤删除触发器自写的
  盒、底、边、字体、transition、hover / 缩放 / disabled 规则与三档私有槽，改为映射家族桥接槽（`--xh-accordion-trigger-*` /
  `--xh-collapsible-trigger-*` 使用者槽保留为第一参数，三档 gap / 高度 / 内衬 / 字号取家族 disclosure-trigger 档，与迁移前逐值
  相同）。默认外观变化：悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100，白底承载），按下由整条缩放 0.97 改为
  只换面到 `--xh-bg-subtle-hover`（200）；展开态的标题栏不再排除悬停换面（open 与家族 hover 同档中性，字色仍走
  `-fg-open`）；粗指针热区与禁用面改由家族给。指示器转向由 `--xh-motion-duration-micro` 改为 `--xh-motion-duration-enter`
  （与正文展开同档）；`--xh-accordion-icon-size` / `--xh-collapsible-icon-size` 在 root 上的缺省由 `--xh-glyph-size-text` 改为
  `--xh-glyph-size-md`，触发器内的指示符改按家族档字形取值（sm 16 / md 20 / lg 24）。

  **toolbar outline 改 border-default 描边去 raised 落影，条目接入 Action Control text 档，选中字色改淡底前景。**
  outline 档由「边宽 0 + `--xh-elevation-raised` 落影」改为 `--xh-border-default` 1px 描边 + `--xh-bg-surface` + 无影
  （`--xh-toolbar-shadow` 缺省由 `--xh-elevation-raised` 改为 `none`，静态内容面 = 描边 + surface 底 + 无影）；subtle 档
  补一圈透明边位（与 outline 同一几何）并作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`（200 → 300）。
  connect 在 item 上投影 `data-xh-action-control` / `profile="text"` / `variant="ghost"` / `display="always"` / `size`（随
  `size`，缺省 md）；皮肤删除条目自写的盒、底、边、字体、transition、hover / 缩放 / disabled 规则与分组内的重复三态规则，
  改为映射家族桥接槽（`--xh-toolbar-item-*` 使用者槽保留为第一参数），分组作为淡底承载面下发 host 槽。`aria-pressed`
  选中态的字色 `--xh-toolbar-item-fg-pressed` 缺省由 `--xh-fg-brand-strong` 改为 `--xh-fg-on-brand-subtle`（无滑块开关 =
  品牌淡底 + 淡底前景，§7.3），新增 `--xh-toolbar-item-bg-pressed-active`（缺省 `--xh-bg-brand-subtle-active`）作为选中
  段的按下面（12% → 20% → 28%）。默认外观变化：ghost 根上散落的条目悬停由 `--xh-bg-subtle-hover`（200）改为
  `--xh-bg-subtle`（100，白底承载），按下换面到 `--xh-bg-subtle-hover`（200）并缩放 0.97；分组内条目悬停 200 / 按下 300
  且按下同样缩放（此前分组内不缩放）；条目改为定高盒（`block-size` 取档位，此前 `min-block-size`），
  边由 0 改为 1px 透明边位（与 Button 同构，border-box 下总高不变）。

  **page-header outline 描边改 border-default，subtle 补透明边位，标题字重走标题档令牌。** `--xh-page-header-border`
  在 outline 根面上的缺省由 `--xh-border-subtle` 改为 `--xh-border-default`（静态内容面 = 描边 + `--xh-bg-surface` + 无影；
  ghost 贴底 `split` 那条分隔线仍缺省 `--xh-border-subtle`）；subtle 档补一圈透明边位，与 outline 同一几何。
  `--xh-page-header-title-font-weight` 缺省由字重原语 `--xh-font-weight-semibold` 改为标题档令牌 `--xh-text-heading-3-weight`
  （同为 600，观感不变）。

  **layout 覆盖档侧栏改 sheet 三件套，折叠把手接入 Action Control text 档。** `data-presentation="sheet"` 的侧栏由只有
  `--xh-elevation-sheet` 落影改为 sheet 三件套：`--xh-layout-sider-bg` 在这一档的缺省由 `--xh-bg-subtle` 改为
  `--xh-material-elevated-bg`、`--xh-layout-sider-shadow` 缺省由 `--xh-elevation-sheet` 改为 `--xh-material-elevated-shadow`，
  并在贴着内容那一侧新描一条 `--xh-layout-border`（这一档缺省 `--xh-material-elevated-border`；`placement="end"` 时描在
  行首侧）；占位档的侧栏不变。connect 在 sider-trigger 上投影 `data-xh-action-control` / `profile="text"` / `variant="ghost"` /
  `display="always"` / `size="sm"`（把手是一枚装着文字的小档按钮，几何与此前的 `--xh-control-h-sm` / `--xh-control-px-sm` 逐值
  相同）；皮肤删除把手自写的盒、底、边、字体、transition、hover / 缩放规则，改为映射家族桥接槽（`--xh-layout-sider-trigger-*`
  使用者槽保留为第一参数）；占位档侧栏作为淡底承载面下发 `--xh-action-host-bg-hover / -pressed`，覆盖档侧栏换成 elevated
  白底后把阶梯写回 100 / 200。默认外观变化：把手摆在顶栏等白底上时悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`
  （100），按下换面到 `--xh-bg-subtle-hover`（200）；摆进占位档侧栏时仍是 200 / 300，摆进覆盖档侧栏时同白底 100 / 200；
  把手字号由 `--xh-text-secondary-size` 改为家族 sm 档 `--xh-control-font-sm`（同为 13px）。

  **descriptions subtle 补透明边位，标签与取值的间距改 space-2。** subtle 档补一圈 `--xh-stroke-thin` 透明边位，与
  outline 同一边宽（淡底面 = `--xh-bg-subtle` + 透明边位 + 无影）；outline 档仍是 `--xh-border-default` 描边 +
  `--xh-bg-surface` + 无影，网格线 `--xh-border-subtle` 只作内部分隔。标签是每一格的集合标题（14 / 500 /
  `--xh-fg-muted`），叠着排时与取值的间距 `--xh-descriptions-pair-gap` 缺省由 `--xh-space-1`（4px）改为
  `--xh-space-2`（8px，§6.4 集合标题与集合的间距）；sm 档此前继承 md 的 4px，现同为 8px，lg 档不变。标签在左时的
  列间距不变。

  **list subtle 补透明边位，淡底档里的 hoverable 条目悬停抬到 200。** subtle 档补一圈 `--xh-stroke-thin` 透明边位，与
  outline 同一几何（淡底面 = `--xh-bg-subtle` + 透明边位 + 无影）；outline 档仍是 `--xh-border-default` 描边 +
  `--xh-bg-surface` + 无影，`split` 分隔线 `--xh-border-subtle` 只作内部分隔。`--xh-list-item-bg-hover` 的缺省改经根上的
  私有槽 `--xh-_list-item-bg-hover` 下发：白底 / ghost / outline 仍是 `--xh-bg-subtle`（100），subtle 档的根把它抬到
  `--xh-bg-subtle-hover`（200，§7.2 坐在淡底上的条目按承载面取阶梯；此前与淡底同色，悬停看不出来）。皮肤体积
  基线 list.css 3517 → 3883 字节：涨在 subtle 档的透明边位、根上的悬停面私有槽与淡底档对它的覆盖。

  **kbd 字号改次级标注档 12px。** `--xh-kbd-font-size` 缺省由 `--xh-text-label-size`（14px）改为
  `--xh-text-caption-size`（12px，§6.4 快捷键属次级标注）；键帽高 `--xh-space-6`（24px）、最小宽 24px、control 4px 圆角、
  subtle 材质（透明边位 + `--xh-bg-subtle` + 无影）与 `light` 档的透明底都不变，单行行高 `--xh-leading-none` 随字号缩到
  12px，键帽内的字在 24px 盒里仍居中。

  **tag 改胶囊。** `--xh-tag-radius` 缺省由 `--xh-shape-control`（4px）改为 `--xh-shape-pill`（§6.3 pill 只给状态 chip 与
  一维对象，Tag 是状态 chip），四种形态与三档尺寸同一身份；关闭钮 `--xh-tag-close-radius` 仍是 `--xh-shape-inset`
  （随文标记档的 16px 正方盒，与 checkbox 系方框同档，内层圆角不越过外层胶囊）。缺省 subtle 档仍是 soft 材质
  （`--xh-material-soft-border / -bg / -shadow`，§8 登记消费者），outline 描边 `--xh-border-default`、solid / ghost 不变。
  波及复用 tag 皮肤的 select 多选标签、tags-input 条目与 tag-group 成员：它们的默认圆角一并由 4px 变为胶囊；以
  `--xh-tag-radius` 覆盖过的作者不受影响。

  **statistic 涨跌箭头改按字形档取尺。** root 新增使用者槽 `--xh-statistic-icon-size`（映射 `--xh-icon-size`），缺省
  `--xh-glyph-size-sm`（16px，跟着前后缀那一档 14px 字走），lg 档抬到 `--xh-glyph-size-md`（20px）；趋势箭头的兜底字形
  与作者塞进 trend 的图标读同一把尺（此前箭头 `--xh-glyph-size-text` 随文 1em ≈ 14px，作者图标落 `--xh-icon-size` 缺省
  20px，两者不一致）。标签 / 数值 / 前后缀 / 涨跌的字号、字重与颜色不变，无壳无形状。

  **timeline 说明改说明档 13px。** `--xh-timeline-description-font-size` 缺省由 `--xh-text-body-size`（14px）改为
  `--xh-text-secondary-size`（13px，§6.4 说明 / helper 档：13 / `--xh-fg-muted` / `--xh-leading-normal`），字色与行高本就在档上；
  条目标题仍是 `--xh-text-label-weight` 500（它是每条事件的标题，不是 Surface 面板标题），label / time 的 12px 次级标注、
  圆点 circle 与连线 pill 的身份、tone 圆点的 `--xh-fg-muted` 兜底都不变。

  **badge 圆点档改取 circle。** `indicator[data-dot]` 新增使用者槽 `--xh-badge-dot-radius`，缺省 `--xh-shape-circle`
  （§6.3 宽高同槽的正方盒必须取 circle，不得用胶囊冒充圆）；此前圆点档沿用计数档的 `--xh-badge-radius`（`--xh-shape-pill`
  9999px），在 6 / 8 / 10px 的正方盒上画出的仍是圆，像素不变，但作者按圆点覆盖圆角时只能改动计数档那一槽。计数档的
  胶囊身份、`--xh-badge-ring` 切边环、13 / 500 字形与三档尺寸都不变。check-shape-scale 身份表新增
  `badge:indicator[data-dot]=circle`。

  **timer 起停钮接入 Action Control text outline 档，去抬升，阶梯改 100 / 200。** connect 在 control 上投影
  `data-xh-action-control` / `profile="text"` / `variant="outline"` / `display="always"` / `size`（随 `size` 取
  sm / md / lg，缺省 `md`，钮高 32 / 36 / 40px 与此前一致）。皮肤 `@import` 家族 action-control，删除起停钮自写的盒、底、
  边、transition、hover / active / 缩放 / focus-visible / `:disabled` 规则与粗指针 `::before` 外扩，改为映射家族桥接槽
  （`--xh-timer-control-h` / `-px` / `-gap` / `-radius` / `-bg` / `-bg-hover` / `-bg-active` / `-bg-disabled` / `-fg` /
  `-border` / `-border-hover` / `-border-focus` / `-border-disabled` / `-shadow-hover` / `-shadow-active` 使用者槽全部保留为
  第一参数），只留 `--xh-text-label-size` 字号与 `--xh-text-label-weight` 字重；新增使用者槽 `--xh-timer-icon-size`
  （映射 `--xh-icon-size`，缺省按档取 `--xh-_action-profile-glyph-size` 16 / 20 / 24px，作者塞进钮里的图标随档取尺）。
  默认外观变化：静息底由 `--xh-bg-surface` 改为透明（描边仍 `--xh-border-control`、control 圆角、无影）；悬停由
  `--xh-bg-subtle-hover`（200）+ `--xh-elevation-raised` 抬升改为 `--xh-bg-subtle`（100）+ `--xh-border-control-hover`、
  不抬升（§8 raised 只给 Card 与可抬起部件）；按下由 `--xh-bg-subtle-active`（300）改为 `--xh-bg-subtle-hover`（200）
  （白底承载阶梯），0.97 按压与 120 / 200ms 节奏不变；焦点边不再随 `--xh-_tone`，由家族给中性边 + `--xh-ring-focus`
  焦点环（§7.2.5）；粗指针热区由家族外扩到 44px；禁用面由家族按 `data-disabled` 给（透明底 + `--xh-fg-disabled` +
  `--xh-border-subtle`），作者直接写原生 `disabled` 的钮不再有专属禁用面（Headless 未定义该状态）。

  **tabs 按下改为只换面，segment 档选中标签改白色抬起面并补描边，line 档悬停 / 按下改字色三步。** 标签是铺开的一段
  （§9.2 Tabs trigger 归行级），皮肤删除 `:active` 的 0.97 缩放与 transition 里的 `scale` 项，按下改为按形态换面：`card`
  坐在画布上，悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100）、按下 `--xh-bg-subtle-hover`（200）；`segment`
  坐在淡底轨道里，悬停 200、按下 `--xh-bg-subtle-active`（300），标签带作为淡底承载面向内下发 `--xh-action-host-bg-hover / -pressed`；选中标签不叠按下面（§7.3 有滑块开关无叠加态）。新增使用者槽 `--xh-tabs-trigger-bg-pressed`（缺省按形态取
  私有槽）与 `--xh-tabs-trigger-fg-pressed`（line 档，缺省 `--xh-_tabs-accent-text`）。`line` 档无底，悬停与按下只换前景：
  `--xh-tabs-trigger-fg-hover` 缺省由 `--xh-_tabs-accent-text` 改为 `--xh-fg-default`，静息 muted → 悬停 default → 按下与
  当前页 `--xh-fg-brand-strong` 三步各一档（此前悬停即品牌字色，按住与悬停无可见差别）；当前页补 `--xh-font-weight-medium`
  字重（新增槽 `--xh-tabs-trigger-font-weight-active`，与静息 `--xh-text-label-weight` 同为 500，像素不变）。`segment` 档
  （§7.3 有滑块开关）：选中标签的底由 `--xh-bg-surface` 改为 `--xh-bg-surface-raised`，补 `--xh-stroke-thin` 的
  `--xh-border-default` 描边（未选中标签带同宽透明边位，盒高不变），`--xh-elevation-raised` 影保留；标签带补一圈
  `--xh-stroke-thin solid transparent` 占位边（§8.3 淡底面 = subtle 底 + 透明边位 + 无影，`--xh-tabs-list-border` 在这一档也
  可覆盖它），标签带的盒因此各向外扩 1px。高对比档补按下通道（Highlight / HighlightText）。皮肤体积基线随三条新增规则
  （segment 标签带、segment 选中面、line 按下前景）重落。

  **segmented 轨道改透明占位边，滑块补 border-default 描边，按下改只换面。** 轨道是淡底面（§8.3）：`--xh-segmented-border`
  缺省由 `--xh-border-subtle` 改为 `transparent`（`--xh-bg-subtle` 底 + 同宽透明边位 + 无影，`--xh-border-subtle` 只作内部
  分隔），轨道作为淡底承载面向内下发 `--xh-action-host-bg-hover / -pressed`（200 → 300）。滑块 indicator 是有滑块开关的白色
  抬起面（§7.3）：底由 `--xh-bg-surface` 改为 `--xh-bg-surface-raised`，新增 `--xh-stroke-thin` 的 `--xh-border-default`
  描边（新增使用者槽 `--xh-segmented-indicator-border`；`data-tone` 档描边与实心语气底同色），`--xh-elevation-raised` 影保留；
  描边吃进连接层量出的盒里，滑块与段仍是同一块矩形。段是轨道里铺开的一段（§9.2）：删除 `:active` 的 0.97 缩放与 transition
  里的 `scale` 项，未选中段按下改为换到 `--xh-bg-subtle-active`（300，新增使用者槽 `--xh-segmented-item-bg-pressed`），选中段
  不叠按下面（有滑块开关无叠加态）；悬停 `--xh-bg-subtle-hover`（200）不变。高对比档补按下通道（Highlight / HighlightText）。

  **toggle-group 段接入 Action Control text 档，选中改品牌淡底前景，阶梯按承载面分档。** connect 在 item 上投影
  `data-xh-action-control` / `profile="text"` / `display="always"` / `size`（随 `size`，缺省 md）/ `variant`（随 `variant`，
  缺省 subtle）；皮肤 `@import` 家族 action-control，删除段自写的盒、底、边、transition、hover / active / disabled 规则与粗指针
  `::after` 外扩，改为映射家族桥接槽（`--xh-toggle-group-item-*` 使用者槽全部保留为第一参数），`--xh-action-scale-pressed: none`
  保住共边接缝（按下只换面）。选中段是无滑块开关（§7.3）：`--xh-toggle-group-item-fg-on` 缺省由 `--xh-fg-brand` 改为
  `--xh-fg-on-brand-subtle`，subtle / outline / ghost 三档选中后的悬停与按下面由 `--xh-bg-brand-subtle` 改为
  `--xh-bg-brand-subtle-hover` / `-active`（12% → 20% → 28%，此前选中段悬停与按下不换面），solid 仍是品牌实心；solid 选中段的
  焦点环改经 `--xh-action-ring-color-focus-visible` 灌 currentColor。阶梯按承载面（§7.2）：缺省 subtle 档的段坐在自己的淡底
  上，悬停 200 → 按下 300 不变；outline / ghost 的段坐在画布上，悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`
  （100）、按下由 `--xh-bg-subtle-active`（300）改为 `--xh-bg-subtle-hover`（200）。段改为定高盒并带 `min-inline-size`
  （与 Button 同构，text 档最小宽等于档位高度）；禁用段的光标由家族给 `not-allowed`。

  **radio-group 圆圈补悬停描边与按下换底，集合标题字号不随档、间距改 space-2。** 整行是命中区、回执落在圆圈上（§9.2
  集合行不允许零反馈）：未选中且未校验失败的圆圈在整行悬停时描边升到 `--xh-border-control-hover`（新增使用者槽
  `--xh-radio-group-indicator-border-hover`），整行按下时圆圈换底到 `--xh-bg-subtle-hover`（200，白底承载，新增
  `--xh-radio-group-indicator-bg-pressed`），圆点与几何不动，禁用与只读的行不给回执，选中圈与失败圈保住各自的描边；高对比档
  按下把描边换成 Highlight。集合标题（§6.4）：`--xh-radio-group-label-font-size` 缺省由随档的 `--xh-control-font-*` 改为
  `--xh-text-label-size`（14px 不随 size），单行行高 `--xh-leading-none`，整组禁用时标题落 `--xh-fg-subtle`（新增
  `--xh-radio-group-label-fg-disabled`）；`--xh-radio-group-gap` 缺省由 `--xh-stack-gap-md`（16px）改为 `--xh-space-2`
  （8px），标题到集合与条目之间同为一档紧密关系。皮肤体积基线随新增的四条规则重落。

  **checkbox-group 删除 `variant`，方框改字段家族控制盒，按下补换底，集合标题间距与条目字号归位。** 破坏性：`variant`
  （`primary | secondary`）从 Headless `CheckboxGroupProps`、Vue / React props 与 `<xh-checkbox-group>` 的 `variant` attribute
  中删除，root 不再投影 `data-variant`；它只剩「收掉控制盒海拔」一件事，海拔退出后为空 API（未发布的
  checkbox-group-secondary-variant changeset 一并撤回；独立 Checkbox 的 `CheckboxVariant` 随其自身迁移处理）。方框是字段
  家族的控制盒（§8.3）：`--xh-checkbox-group-indicator-bg` 缺省由 `--xh-material-soft-bg` 改为 `--xh-bg-canvas`，删除顶光
  渐变、静息 `--xh-material-soft-shadow` 与悬停 `--xh-elevation-raised` 抬升（使用者槽 `--xh-checkbox-group-indicator-highlight`
  / `-shadow-hover` / `-shadow-pressed` / `-shadow-disabled` / `-shadow-readonly` 随之删除，`-shadow` 保留、缺省 `none`），悬停时
  未勾选方框描边由语气色改为 `--xh-border-control-hover`（勾中方框悬停不换描边）；按下保留 0.97 缩放并补换底：未勾选换到
  `--xh-bg-subtle-hover`（新增 `--xh-checkbox-group-indicator-bg-pressed`），勾中 / 半选换到 `--xh-_tone-active`（缺省
  `--xh-bg-brand-active`，新增 `--xh-checkbox-group-indicator-bg-checked-pressed`）；禁用面改 `--xh-border-default` +
  `--xh-bg-subtle` + `--xh-fg-disabled`（此前 `--xh-border-control` + `--xh-bg-muted`）。`--xh-checkbox-group-gap` 缺省由
  `--xh-stack-gap-md`（16px）改为 `--xh-space-2`（8px，§6.4 集合标题与集合）；条目与全选格文字改随 size 档
  （`--xh-checkbox-group-item-font-size` / `-select-all-trigger-font-size` 缺省由 `--xh-text-label-size` 改为
  `--xh-control-font-sm / md / lg`，与 checkbox 标签、radio-group 条目统一），全选格圆角由 `--xh-shape-control` 改为
  `--xh-shape-inset`（同值 4px，身份归位）；`--xh-icon-size` 缺省改按方框比例取字形（与 checkbox 同一把尺）。示例
  `checkbox-group/05-tone-size`（变体）改为 `05-size`（尺寸）。

  **checkbox 删除 `variant`，方框改字段家族控制盒，按下补换底，禁用改中性面。** 破坏性：`CheckboxVariant`（`primary | secondary`）类型与 `variant` prop 从 Headless `CheckboxSchema`、Vue / React props 与 `<xh-checkbox>` 的 `variant` attribute 中
  删除，root 不再投影 `data-variant`；它只剩「收掉控制盒海拔」一件事，海拔退出后为空 API（未发布的
  checkbox-secondary-variant changeset 一并撤回）。方框是字段家族的控制盒（§8.3）：
  `--xh-checkbox-bg` 缺省由 `--xh-material-soft-bg` 改为 `--xh-bg-canvas`，删除顶光渐变、静息 `--xh-material-soft-shadow` 与
  悬停 `--xh-elevation-raised` 抬升（使用者槽 `--xh-checkbox-highlight` / `-shadow-hover` / `-shadow-pressed` /
  `-shadow-disabled` / `-shadow-readonly` 随之删除，`-shadow` 保留、缺省 `none`），悬停时未勾选方框描边由语气色改为
  `--xh-border-control-hover`（勾中方框悬停不换描边）；按下保留 0.97 缩放并补换底：未勾选换到 `--xh-bg-subtle-hover`（新增
  `--xh-checkbox-bg-pressed`），勾中 / 半选换到 `--xh-_tone-active`（缺省 `--xh-bg-brand-active`，新增
  `--xh-checkbox-bg-checked-pressed`），按压选择器改 `:is(:active, [data-pressed])`；禁用不再只降 opacity，改为
  `--xh-border-default` 描边 + `--xh-bg-subtle` 底 + `--xh-fg-disabled` 字形（新增 `--xh-checkbox-bg-disabled` /
  `-border-disabled` / `-fg-disabled`），勾中的禁用方框同样退回中性面、勾由置灰色画出；禁用标签色
  `--xh-checkbox-label-fg-disabled` 缺省由 `--xh-fg-disabled` 改为 `--xh-fg-subtle`（§6.4 禁用标签统一）。标签文字保持随
  size 档取 `--xh-control-font-*`（与 checkbox-group 条目同一把尺）。示例 `checkbox/03-tone` 由变体改为语气六档。

  **switch 滑块改 raised 抬起面，按下补换底，禁用改中性面，标签字号随档。** 滑块是可拖起部件（§5.3，逐部件登记 raised）：
  `--xh-switch-thumb` 缺省由 `--xh-material-soft-bg` 改为 `--xh-bg-surface-raised`，`--xh-switch-thumb-border` 缺省由
  `--xh-material-soft-border` 改为 `--xh-border-default`，`--xh-switch-thumb-shadow` 缺省由 `--xh-material-soft-shadow` 改为
  `--xh-elevation-raised`，`--xh-switch-thumb-fg` 缺省改 `--xh-fg-default`；删除顶光渐变（`--xh-switch-thumb-highlight` 随之删除）
  与悬停抬升规则（静息即 raised，`--xh-switch-thumb-shadow-hover` 随之删除）。轨道是定尺控件（§9.1）：按下保留 0.97 缩放并补
  换底——未选中轨道静息已是 `--xh-bg-subtle-active`（300），中性阶梯无更深一档，按下缺省仍取轨道面（新增
  `--xh-switch-bg-pressed`，换面通道由滑块拉伸与压平投影承担），选中轨道换到 `--xh-_tone-active`（缺省 `--xh-bg-brand-active`，
  新增 `--xh-switch-bg-checked-pressed`），按压选择器改 `:is(:active, [data-pressed])`，高对比档按下把轨道 outline 换成
  Highlight。禁用不再只降 opacity：轨道改 `--xh-bg-subtle` 底 + `--xh-border-default` 内描边 + `--xh-fg-disabled` 前景（新增
  `--xh-switch-bg-disabled` / `-border-disabled` / `-fg-disabled`），滑块前景置灰（新增 `--xh-switch-thumb-fg-disabled`），
  选中的禁用轨道同样退回中性面、值由滑块位置读出。只读选中轨道 `--xh-switch-bg-checked-readonly` 缺省由 `--xh-bg-muted` 改为
  `--xh-bg-subtle-active`（与未选中轨道同一中性面，§7.2 交互态的底只从语义面派生）；焦点环改为除禁用外一律灌 currentColor。
  加载环圆角由 `--xh-shape-pill` 改为 `--xh-shape-circle`（正方盒取 circle，像素不变）。标签：
  `--xh-switch-label-font-size` 缺省由 `--xh-text-label-size` 改为随 size 档的 `--xh-control-font-sm / md / lg`（与 checkbox
  标签同形），新增 `--xh-switch-label-leading`（缺省 `--xh-leading-normal`，长文字可换行），禁用标签色
  `--xh-switch-label-fg-disabled` 缺省由 `--xh-fg-disabled` 改为 `--xh-fg-subtle`。

  **calendar-picker 今天改品牌环，格子与钮的阶梯按白底承载分档，按下补换底，年网格滚动链改 auto。** 今天退出品牌淡底
  （§7.3）：`--xh-calendar-picker-today-bg` 缺省由 `--xh-bg-brand-subtle` 改为 `transparent`，`--xh-calendar-picker-today-border`
  缺省由 `transparent` 改为 `--xh-fg-brand`（格子自带的 1px 透明边位画成品牌环），品牌字保留；今天的悬停不再另给品牌淡底
  （`--xh-calendar-picker-today-bg-hover` 删除），走普通格子的阶梯。格子、四颗翻页钮与标题钮坐在日历的白底上：悬停由
  `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100），按下保留 0.97 缩放并补换底到 `--xh-bg-subtle-hover`（200，新增
  `--xh-calendar-picker-cell-bg-pressed` / `-nav-bg-pressed` / `-heading-trigger-bg-pressed`），选中格按下由 `--xh-bg-brand-hover`
  改为 `--xh-bg-brand-active`（§7.3 格状当前 pressed），按压选择器改 `:is(:active, [data-pressed])`，高对比档按下把边换成
  Highlight。不可用又选中的格由 `--xh-bg-muted` 改为 `--xh-bg-subtle` + `--xh-fg-disabled`（新增
  `--xh-calendar-picker-cell-bg-selected-disabled`）。快速选年的网格是页内结构容器（§6.6），删除
  `overscroll-behavior: contain`（嵌进 date-picker 浮层时由那份皮肤补）。翻页钮里的字形 `--xh-calendar-picker-icon-size` 缺省由
  `--xh-glyph-size-text` 改为 sm 档 `--xh-glyph-size-sm`（钮是 `--xh-control-h-sm` 见方的图标钮，§6.5）。

  **calendar-range-picker 今天改品牌环，格子与钮的阶梯按承载面分档，按下补换底，年网格滚动链改 auto。** 与 calendar-picker
  同构：`--xh-calendar-range-picker-today-bg` 缺省由 `--xh-bg-brand-subtle` 改为 `transparent`、`-today-border` 缺省由
  `transparent` 改为 `--xh-fg-brand`，今天的悬停不再另给品牌淡底（`-today-bg-hover` 删除），落在区间里的今天不再单独写透明底
  （环压在淡色带上）；格子、翻页钮与标题钮悬停 200 → 100、按下补换底 200 并保留缩放（新增 `-cell-bg-pressed` /
  `-nav-bg-pressed` / `-heading-trigger-bg-pressed`），端点按下由 `--xh-bg-brand-hover` 改为 `--xh-bg-brand-active`；区间中段的
  格坐在品牌淡底的轨道上，补悬停 `--xh-bg-brand-subtle-hover`（20%）与按下 `--xh-bg-brand-subtle-active`（28%，新增
  `-range-cell-bg-hover` / `-range-cell-bg-pressed`，§7.3 页内选中的叠加态）；按压选择器改 `:is(:active, [data-pressed])`，高对比档
  按下把边换成 Highlight；不可用又选中的格由 `--xh-bg-muted` 改为 `--xh-bg-subtle`（新增 `-cell-bg-selected-disabled`）；年网格删除
  `overscroll-behavior: contain`；翻页钮字形缺省改 `--xh-glyph-size-sm`。两份日历的日期格基础块、今天、选中、悬停与按下自此由
  check-family-parity 的「日历族」钉住同源。

  **pagination 四类格子接入 Action Control text 档，当前页经桥接槽画，面板补滚动隔离。** 上一页 / 下一页 / 页码 /
  省略位由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='text'` + `data-xh-action-variant='ghost'` +
  `data-xh-action-size`，盒型、三档几何、悬停 / 按下 / 禁用面、按压缩放与过渡改由家族配方给（§7.2 缺省中性；§9.1
  0.97 缩放并换底）：非当前页悬停由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle`（100）、按下由 `--xh-bg-subtle-active`
  （300）改为 `--xh-bg-subtle-hover`（200，画布承载阶梯）；使用者槽 `--xh-pagination-item-bg / -bg-hover / -bg-active / -fg / -item-h / -item-px / -item-min-size / -item-radius / -font-size` 改为映射到 `--xh-action-*` 桥接槽，名字与语义不变。当前页
  （§7.3 格状当前）三态与描边、顶高光改经桥接槽交给家族画（`--xh-pagination-item-shadow` 缺省由顶高光改为 `none`，高光
  走家族的 highlight 通道），环色改经 `--xh-action-ring-color-focus-visible` 灌 `currentColor`；省略位三态都压
  `--xh-pagination-ellipsis-trigger-fg`。摊开的页码面板补 `overscroll-behavior: contain`（浮层滚动面，§6.6），三端自绘条改传
  `size: 'sm'`（浮层 4px 档）。`--xh-pagination-icon-size` 缺省由 `--xh-glyph-size-text` 改为随档的 `--xh-glyph-size-sm / md / lg`
  （§6.5）。三端 computed 快照里格子多出家族给的 `gap`（单子节点，像素不变）与 `transition-property`。

  **file-upload 文件条目与禁用投放区的外边改 `--xh-border-default`。** `--xh-file-upload-item-border` 缺省由
  `--xh-border-subtle` 改为 `--xh-border-default`：条目是 `--xh-bg-surface` 底上带四边描边的列表卡面，§8.3 规定
  `--xh-border-subtle` 只作内部分隔线，根面外边一律 `--xh-border-default`。禁用的投放区外边同样由 `--xh-border-subtle`
  改为 `--xh-border-default`（§7.2 第 9 条：disabled = `--xh-border-default` + `--xh-bg-subtle` + `--xh-fg-disabled`，
  与独立 Checkbox / Switch 的禁用边一致）。

  **steps 禁用步骤的指示器描边改 `--xh-border-default`。** `--xh-steps-indicator-border-disabled` 缺省由 `--xh-border-subtle`
  改为 `--xh-border-default`（§7.2 第 9 条：disabled 外边一律 `--xh-border-default`，与独立 Checkbox / Switch 的禁用边一致；
  `--xh-border-subtle` 只作内部分隔线）。

  **tag 禁用标签的描边改 `--xh-border-default`。** `--xh-tag-border-disabled` 缺省由 `--xh-border-subtle` 改为
  `--xh-border-default`（§7.2 第 9 条：disabled 外边一律 `--xh-border-default`；`--xh-border-subtle` 只作内部分隔线）。

  **table 三颗勾选框的禁用描边改 `--xh-border-default`。** select-all-trigger / column-visibility-trigger / row-select-trigger
  禁用时的 `border-color` 由 `--xh-border-subtle` 改为 `--xh-border-default`（§7.2 第 9 条，与独立 Checkbox 的禁用边一致）。

  **transfer 内嵌勾选框的禁用描边改 `--xh-border-default`。** `--xh-transfer-checkbox-border-disabled` 缺省由 `--xh-border-subtle`
  改为 `--xh-border-default`（§7.2 第 9 条，与独立 Checkbox 的禁用边一致；`--xh-border-subtle` 只作内部分隔线）。

  **tree 内嵌勾选框的禁用描边改 `--xh-border-default`。** `--xh-tree-checkbox-border-disabled` 缺省由 `--xh-border-subtle`
  改为 `--xh-border-default`（§7.2 第 9 条，与独立 Checkbox 的禁用边一致；`--xh-border-subtle` 只作内部分隔线）。

  **color-picker 面板改 floating 实体面，自绘条走浮层 4px 档。** content 是取色面域 + 色相 / 透明度滑杆 + 通道输入的
  表单型多列面板，按 §8.4「含网格或多列的锚定面板 → floating」由 frosted 改为 floating：`--xh-color-picker-content-border`
  缺省由 `--xh-material-frosted-border` 改为 `--xh-border-default`、`-content-bg` 由 `--xh-material-frosted-bg` 改为
  `--xh-bg-surface`、`-content-fg` 由 `--xh-material-frosted-fg` 改为 `--xh-fg-default`、`-content-shadow` 由
  `--xh-material-frosted-shadow` 改为 `--xh-elevation-floating`；不再透景、不再画顶部边界光，`--xh-color-picker-content-backdrop`
  与 `--xh-color-picker-content-highlight` 两个槽删除。面板补 `overscroll-behavior: contain`（浮层滚动面，§6.6），三端自绘条
  改传 `size: 'sm'`（浮层 4px 档）。

  **checkbox 方框接入 Action Control icon 档。** root 由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='icon'` +
  `data-xh-action-variant='outline'` + `data-xh-action-display='always'` + `data-xh-action-size`（随 size，缺省 md），盒型、悬停 /
  按下 / 禁用面、0.97 缩放与换底、粗指针 44px 热区、焦点环与过渡改由家族配方给（§9.1「方框」）；边长仍按
  `--xh-control-indicator-sm / md / lg`（皮肤把 `--xh-action-visual-size` 钉在 16px 档），面按字段静息形态取值（canvas 底 +
  `--xh-border-control` 描边 + 无影，悬停只升描边、按下换到 200 档中性面，勾中按下换语气 active 档）。使用者槽
  `--xh-checkbox-bg / -bg-checked / -bg-pressed / -bg-checked-pressed / -bg-disabled / -border / -border-hover / -border-checked / -border-invalid / -border-disabled / -fg / -fg-disabled / -shadow / -radius` 名字与语义不变，改为映射到 `--xh-action-*`
  桥接槽。只读方框由映射钉回静息面：悬停不升描边、按下不缩放不换底。粗指针命中区改由家族 `::after` 外扩到 44px（此前皮肤自写
  14 / 16px 外扩）。三端 computed 快照里方框多出家族给的 `gap: 0`、控件字号 14px 与 `transition-property` 的 box-shadow / opacity。

  **switch 轨道接入 Action Control text 档。** root 由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='text'` +
  `data-xh-action-variant='outline'` + `data-xh-action-display='always'` + `data-xh-action-size`（随 size，缺省 md），按下 /
  禁用面、0.97 缩放与换底、粗指针 44px 热区、焦点环与过渡改由家族配方给（§9.1「轨道」）；轨道宽高仍按
  `--xh-switch-track-h-sm / md / lg` 算（皮肤钉 `--xh-action-visual-size` / `-min-inline-size`），边界仍由内描边经 shadow 通道画、
  border 宽度归零，滑块贴 inline-start（覆盖家族的居中排布）。悬停不换面（静息已是 300 档，阶梯只给按下）。使用者槽
  `--xh-switch-bg / -bg-checked / -bg-pressed / -bg-checked-pressed / -bg-checked-readonly / -bg-disabled / -border / -border-checked / -border-checked-readonly / -border-invalid / -border-disabled / -fg / -fg-checked / -fg-checked-readonly / -fg-disabled / -radius` 名字与语义不变，改经私有槽映射到 `--xh-action-*` 桥接槽。只读与提交中的手型经
  `--xh-action-cursor-*` 给（只读另钉按下不缩放不换底）。forced-colors 下按住的轨道由家族按压块换 Highlight 底，皮肤删自写的
  outline 换色。三端 computed 快照里轨道的边色由描边色改为 transparent（宽度本就为 0）、控件字号 14px、过渡多出
  border-color / opacity。

  **rating 星接入 Action Control icon 档。** item 由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='icon'` +
  `data-xh-action-variant='ghost'` + `data-xh-action-display='always'` + `data-xh-action-size='xs'`（24px 正方盒，与此前
  `--xh-control-action-size` 同尺寸），按下 / 禁用面、0.97 缩放与换底、焦点环与过渡改由家族配方给（§9.1「星」）。静息透明；
  悬停不换底——悬停预览由点亮的星形（`data-highlighted`）表达，再给盒换面是重复的通道；按下换到 200 档中性面。使用者槽
  `--xh-rating-item-fg / -fg-highlighted / -bg-pressed / -radius / -font-size` 名字与语义不变，改为映射到 `--xh-action-*` 桥接槽；
  只读由映射钉回静息面（不缩放、不换底、手型 default）。粗指针下星本身不外扩热区（五颗星密排，44px 热区会压住相邻的星并让
  半颗判定串到邻星），家族 icon 档 `::after` 的 44px 下限在本皮肤归零。forced-colors 下家族把悬停 / 按下的盒填成
  Highlight，会吞掉同为 Highlight 的点亮星形：皮肤把盒钉回 Canvas 底，字色仍按点亮与否取 GrayText / Highlight，按住画一圈
  Highlight 内环。三端 computed 快照里星多出家族的 1px 透明描边与 `gap: 0`，`color` 不再在过渡列表里（作者图标的点亮换色
  改为即时；皮肤字形的点亮仍走 `::after` 的 clip-path 过渡）。皮肤体积基线 rating.css 6675 → 7907，涨在桥接槽映射与
  forced-colors 补救。

  **steps 触发器接入 Action Control row 档，序号圆点改读宿主 host 槽换面。** trigger 由 Headless 投影 `data-xh-action-control` +
  `data-xh-action-profile=row` + `data-xh-action-variant=ghost` + `data-xh-action-display=always` +
  `data-xh-action-size`（随 `size`，缺省 md）：序号 + 标题 + 说明的整块内容行按 §9.2 归行级，悬停 / 按下 / 禁用面、手型、过渡与
  焦点环改由家族给，按下只换面不缩放；悬停 / 按下面改经桥接槽（`--xh-steps-trigger-bg-hover / -bg-pressed` 名字与缺省不变：
  坐画布走 100 → 200）。圆点是格状当前的标记（§7.3），但不是激活宿主，不投影配方：trigger 以 `--xh-action-host-bg-hover / -pressed`
  向内声明自己是圆点的承载面（圆点静息就坐在 `--xh-bg-subtle` 上，阶梯 100 → 200 → 300），圆点在 trigger 的悬停 / 按压选择器下
  读 host 槽的同一来源换面：悬停 200（`--xh-steps-indicator-bg-hover / -bg-completed-hover` 缺省来源改为喂给 host 槽的私有槽
  `--xh-_steps-host-bg-hover`）、按下 300（`--xh-steps-indicator-bg-pressed`，缺省来源 `--xh-_steps-host-bg-pressed`），当前步按下
  换语气 active 档（`--xh-steps-indicator-bg-current-pressed`，缺省 `--xh-_tone-active` / `--xh-bg-brand-active`），不缩放。
  三端 computed 快照里 trigger 多出家族的过渡列表、`user-select: none` 与透明描边色位。

  **table 四颗把手接入 Action Control icon 档，排序把手接入 row 档。** select-all-trigger / row-select-trigger /
  column-visibility-trigger 由 Headless 投影 `data-xh-action-control` + `data-xh-action-profile='icon'` +
  `data-xh-action-variant='outline'`，expand-trigger 投 `ghost`，sort-trigger 投 `row` + `ghost`；五者都带
  `data-xh-action-display='always'` 与 `data-xh-action-size`（随 size，缺省 md）。四颗把手的盒型、按下 / 禁用面、0.97 缩放与换底、
  焦点环与过渡改由家族配方给（§9.1「方框」），边长仍钉在 `--xh-control-indicator-size`；三颗勾选框按字段静息形态取值
  （空框由透明底改为 `--xh-bg-canvas` 底 + `--xh-border-control` 描边，与独立 Checkbox 同值），勾中实心品牌面按下派生
  `--xh-bg-brand-active`；禁用底由 `--xh-bg-muted` 改为 `--xh-bg-subtle`（§7.2 第 9 条）。排序把手按表头 host 槽下发的淡底阶梯
  悬停 200 / 按下 300 只换面不缩放，内距与最小高度归零（列头自己已给）；不可排序列的把手手型改为 not-allowed（家族禁用面）。
  使用者槽 `--xh-table-trigger-size / -radius / -bg-pressed / -bg-checked / -bg-checked-pressed / -border / -border-checked / -fg / -expand-fg / -sort-bg-hover / -sort-bg-pressed / -sort-gap` 名字与语义不变，改为映射到 `--xh-action-*` 桥接槽。
  粗指针下四颗把手不外扩热区（coarse-target 登记的密排存量），家族 `::after` 的 44px 下限在本皮肤归零；排序箭头字形的
  `::after` 钉回行内位置。三端 computed 快照里把手多出家族的 1px 透明描边（展开箭头）、`gap: 0`、`line-height` 与过渡列表。

  **transfer 全选格接入 Action Control text 档。** select-all-trigger 由 Headless 投影 `data-xh-action-control` +
  `data-xh-action-profile='text'` + `data-xh-action-variant='ghost'` + `data-xh-action-display='always'` +
  `data-xh-action-size='xs'`：它是「方框 + 文案」的整行命中区（§9.2），悬停 / 按下 / 禁用面与过渡改由家族配方给
  （白底承载 hover 100 → pressed 200），按下只换面不缩放；盒随内容收宽、高度由内容高改为 xs 档的 24px 命中地板
  （16px 方框居中其间），text 档的内距与最小宽度归零。使用者槽 `--xh-transfer-select-all-gap / -radius / -bg-hover / -bg-pressed / -fg / -font-size` 名字与语义不变，改为映射到 `--xh-action-*` 桥接槽。三端 computed 快照里全选格多出家族的
  1px 透明描边与过渡列表。

  **calendar-picker 翻页钮、标题钮与日期格接入 Action Control。** prev-year / prev / next / next-year 四颗方向钮由 Headless 投影
  `data-xh-action-control` + `data-xh-action-profile='icon'` + `data-xh-action-variant='ghost'` + `data-xh-action-size='sm'`
  （32px 正方盒），heading-year / heading-month 两颗标题钮与 cell-trigger 投 `text` + `ghost` + `sm`，都带
  `data-xh-action-display='always'`；悬停 / 按下 / 禁用面、0.97 缩放与换底、焦点环与过渡改由家族配方给（§9.1「日期翻页按钮、日历格」；
  §4.1 格状当前）。日期格几何仍由网格给（家族的固定高归 auto，宽由等分轨道、高按 aspect-ratio），今天 / 选中 / 邻月 / 不可用
  经三支私有槽或桥接槽三态换值；标题钮悬停只换字色不换底，到顶那层手型 default 且不换面；只读日视图的格手型 default。
  使用者槽 `--xh-calendar-picker-nav-size / -nav-radius / -nav-bg / -nav-bg-hover / -nav-bg-pressed / -nav-fg / -nav-fg-hover / -heading-trigger-px / -heading-trigger-radius / -heading-trigger-bg-pressed / -heading-trigger-fg-hover / -heading-fg / -heading-font-size / -cell-size / -cell-radius / -cell-bg-hover / -cell-bg-pressed / -cell-fg / -cell-fg-outside / -cell-font-size / -today-bg / -today-border / -today-fg / -cell-bg-selected / -cell-bg-selected-active / -cell-bg-selected-disabled / -cell-fg-selected`
  名字与语义不变，改为映射到 `--xh-action-*` 桥接槽。粗指针下铺满整格的命中区 `::after` 钉回原几何（家族 text 档用它扩热区）。
  三端 computed 快照里方向钮的 UA 内距 6px 归 0、字号取 sm 档 13px、过渡列表随家族。

  **calendar-range-picker 翻页钮、标题钮与日期格接入 Action Control。** 与 calendar-picker 同构：四颗方向钮投 icon ghost sm、
  两颗标题钮与 cell-trigger 投 text ghost sm。区间中段的格经私有槽把悬停 / 按下换到品牌淡底阶梯（20% / 28%，§7.3 页内选中的
  叠加态），区间两端与单选的选中格重写桥接槽三态（实心品牌、按下 brand-active），邻月的区间格钉回透明底与透明边，不可用格映射
  置灰字与置灰底，只读日视图的格手型 default。使用者槽名字与语义不变，改为映射到 `--xh-action-*` 桥接槽；
  check-family-parity 的「日历族」改比日期格基础块、今天换的三支私有槽与选中格重写的桥接槽（两份皮肤不再各写 :hover / :active）。
  三端 computed 快照里方向钮的 UA 内距归 0、字号取 sm 档、过渡列表随家族。

  **checkbox-group 条目与全选格接入 Action Control row 档，方框改读宿主桥接槽换面、不再缩放。** item 与 select-all-trigger 由
  Headless 投影 `data-xh-action-control` + `data-xh-action-profile='row'` + `data-xh-action-variant='ghost'` +
  `data-xh-action-display='always'` + `data-xh-action-size='xs'`：整行是「方框 + 文案」的行级命中区（§9.2），悬停 / 按下 / 禁用面、
  手型、过渡与焦点环由家族给，按下只换面不缩放；行自己坐画布走 hover 100 → pressed 200（新增使用者槽
  `--xh-checkbox-group-item-bg-hover / -bg-pressed`、`--xh-checkbox-group-select-all-trigger-bg-hover / -bg-pressed`，缺省
  `--xh-bg-subtle` / `--xh-bg-subtle-hover`），同时以 `--xh-action-host-bg-hover / -pressed` 向内声明自己是方框的承载面
  （200 / 300）。方框（indicator 与全选格的 `::before`）不投影配方，在宿主的悬停 / 按压选择器下读宿主 host 槽的同一来源换面：
  按下由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle-active`（300，`--xh-checkbox-group-indicator-bg-pressed` 的缺省来源改为
  喂给 host 槽的私有槽 `--xh-_checkbox-group-host-bg-pressed`），勾中 / 半选按下仍换语气 active 档，不再 0.97 缩放（过渡列表去掉
  `scale`）。条目行高由 16px 变为 xs 档的 24px 命中地板（方框居中其间），组的纵向节奏每项多 8px；只读时从槽上收回整行的悬停 /
  按下面与手型；粗指针下家族 44px 热区归零（条目密排，热区会压进相邻条目）。三端 computed 快照里 item / select-all-trigger 多出
  家族的过渡列表与 `min-height: 24px`，描边色位归透明。皮肤体积基线 checkbox-group.css 11448 → 13421，涨在桥接槽映射。

  **radio-group 条目接入 Action Control row 档，圆圈改读宿主桥接槽换面、与 checkbox-group 逐档一致。** item 由 Headless 投影
  `data-xh-action-control` + `data-xh-action-profile='row'` + `data-xh-action-variant='ghost'` + `data-xh-action-display='always'` +
  `data-xh-action-size='xs'`：整行是「圆圈 + 文案」的行级命中区（§9.2），悬停 / 按下 / 禁用面、手型、过渡与焦点环由家族给，按下只换面
  不缩放；行自己坐画布走 hover 100 → pressed 200（新增使用者槽 `--xh-radio-group-item-bg-hover / -bg-pressed`，缺省 `--xh-bg-subtle` /
  `--xh-bg-subtle-hover`），同时以 `--xh-action-host-bg-hover / -pressed` 向内声明自己是圆圈的承载面（200 / 300）。圆圈不投影配方，在宿主的
  按压选择器下读宿主 host 槽的同一来源换面：按下由 `--xh-bg-subtle-hover`（200）改为 `--xh-bg-subtle-active`（300，
  `--xh-radio-group-indicator-bg-pressed` 的缺省来源改为喂给 host 槽的私有槽 `--xh-_radio-group-host-bg-pressed`）；选中圈的描边保住，
  按下换的是圆点（新增 `--xh-radio-group-indicator-dot-pressed`，缺省语气 active / `--xh-bg-brand-active`，与 checkbox-group 勾中方框按下同档）；
  禁用圆圈补上与独立 checkbox 同档的面（新增 `--xh-radio-group-indicator-border-disabled` / `-bg-disabled` / `-dot-disabled`，缺省
  `--xh-border-default` / `--xh-bg-subtle` / `--xh-fg-disabled`），此前禁用只置灰文字、圆圈不变。条目行高由 16px 变为 xs 档的 24px 命中地板
  （圆圈居中其间），组的纵向节奏每项多 8px；只读时从槽上收回整行的悬停 / 按下面与手型；粗指针下家族 44px 热区归零（条目密排）。
  三端 computed 快照里 item 多出家族的过渡列表与 `min-height: 24px`，描边色位归透明。皮肤体积基线 radio-group.css 5328 → 7313，涨在桥接槽映射。

### Minor Changes

- bdf4028: **新增 `bar-code`（条形码）：一维码七种常用码制，三端同时可用。**

  `matrix-code` 管二维码，`bar-code` 管一维码：货号、运单号、序列号、零售商品码、外箱码这些要让扫描枪一枪读出的内容。`format` 选码制——`code128`（缺省，任意 ASCII；`gs1` 打开即 GS1-128，起始符后放 FNC1，内容里的 GS 编成变长 AI 之间的分隔）、`ean13` / `ean8` / `upca` / `upce`（定长数字，校验位不给就补上、给了就核对）、`itf14`（缺省带上下承载条）、`code39`（`checksum` 附 mod 43 校验字符）。编码器自写（ISO/IEC 15417 / 15420 / 16390 / 16388），Code 128 按 GS1 通用规范的规则自动切换 A / B / C 子集与 shift；每种码制都配了独立重写的解码器做回环。

  几何走一个 `<svg>`：全部条合成一条 `<path>`，人读文字（`text`，缺省印）每段一个 `<text>`，EAN / UPC 的数字逐位落在自己那格下面、守卫条按规范延长 5X。`barWidth` 是最窄条的像素宽，整张码等比放大；`height` 是条高；`margin` 是静区，缺省按码制的规范值。内容不合码制规则（字符不在字符集、位数不对、校验位对不上）或码制不认识时一根条都不铺，根落到 `error` 态并在 `error` 里说明——画一张扫出错内容的码比不画更坏。对当前码制没有意义的选项（`gs1` 给了非 code128、`checksum` 给了非 code39、`bearerBars` 给了非 itf14）往诊断通道报一条 `bar-code.option-ignored` 警告，按没给处理。

  皮肤 `bar-code.css`：条色与底色取固定档（`--xh-bar-code-fg` / `--xh-bar-code-bg`），深色主题下不反相；人读文字走等宽字体（`--xh-bar-code-font-family`）。自定义元素 `<xh-bar-code>` 作者只写一个空的 `<svg data-xh-part="root">`。

- c7966d3: 新增框架无关的 `groupAdjacentRuns` 集合投影；ContextMenu 与 Menubar 的数据驱动默认渲染改用同一 Core 真源，不再由 Vue、React 各自复制相邻分组算法。
- 9658294: `createScope` 新增动态 Element getter 输入，供框架在 setup 阶段创建稳定 Scope、待真实组件根节点就位后再解析 DOM realm。
  Scope 的 `id` 与部件 ID 在节点变化时保持不变；root、Document、Window、ID 查询、活动焦点与计算样式每次从当前真实节点解析，不缓存旧 realm。

  静态 `null` 继续使用既有的 ambient Document 语义。动态 getter 返回 `null`/`undefined` 时明确抛出
  `[xh] Scope 的动态锚点尚未就绪`，不会静默回退到主 Document；返回非 Element 值同样明确拒绝。

- 249819e: 新增统一的 `normalizeItemIndex` 部件下标归一函数；Slider 与 Splitter 的 Vue、React、Web Components 接线不再分别复制有限数与回退判定。
- 7e512dc: Dialog 在 `modal=false` 时不再创建或激活全屏遮罩，定位层不再拦截面板之外的页面指针；展开期间切换 `modal` 会同步更新焦点陷阱、滚动锁、背景失活和遮罩。

  FocusScope 的 `loop` 选项新增 getter 形式，使共享核心能够在不重建焦点域的情况下切换 Tab 边界回绕策略。

- ce5d75a: 新增 `createEscapeFallback(options)` 与 `EscapeFallbackOptions`，让不登记为 Layer 的覆盖界面使用显式 RuntimeConfig 参与 Document Hub 的 Escape 层级仲裁。每份 LayerRegistry lane 在 capture 阶段冻结 Layer 与 fallback token 快照；当时存在任意 Layer 即消费该 lane 的本次按键，空栈时才在 bubble 阶段复核并调用最近注册且启用的一个 fallback。目标节点取消或阻断原生事件、fallback 注册/启用换代、token ABA 与 Layer 空栈 ABA 都不会提交过期计划。

  Layout 覆盖式侧栏改用该 fallback。相同 LayerRegistry 下同时展开多个侧栏时按最近展开顺序一键收一个；受控侧栏未写回时持续占位，inline 档动态跳过，上层 Layer 即使同步退栈也不会让同一次 Escape 继续关闭侧栏。

- 147daa4: **焦点域挂载聚焦：宿主提交 DOM 后先补试一次，不再只等下一帧。**

  `createFocusScope` 新增可选的 `flush`（取机器的 flush）。各家「渲染」与「机器效应」的先后不同：Vue / React 先渲染出带 tabindex 的部件再跑效应，建域那一刻同步聚焦即落定；Web Components 行为宿主先把机器 mount 起来才有属性可写，建域时容器还没接线、`initialFocus` 也还是 null，此前只能等 rAF 重试，`defaultOpen` 的浮层在挂载那一拍焦点仍在 body。现在宿主提交之后立刻补试一次，挂载帧里的焦点落点与先渲染后跑效应的框架一致；逐帧 rAF 重试仍作兜底。浮层壳（overlay-shell）与 popover / dialog / drawer / command / image-viewer / tour 的焦点域都交了 flush。

- ab984e8: ToggleGroup 默认外观改为浅色胶囊分段控件，选中项使用品牌淡底；`solid` 继续提供强品牌选中态。组内按压不再缩放，分隔线改为覆盖接缝的半高细线。

  ButtonGroup 与 ToggleGroup 的 `outline` 改由组根绘制一条连续外框，子项不再各自绘制贯穿全高的边框；组内仍使用半高分隔线。

  移除 `--xh-toggle-group-separator-inset` 与 `--xh-toggle-group-separator-gap`，新增 separator size、opacity 与 disabled opacity 覆盖槽。

  ButtonGroup 与 ToggleGroup 默认自动生成相邻项分隔线，并新增 `separators` 属性控制显示。移除 `XhButtonGroupSeparator`、`XhToggleGroupSeparator` 及对应 Headless separator 部件与 connect API；分隔线改为适配器内部结构，不再要求作者手工维护。

  Button、ButtonGroup、Toggle 与 ToggleGroup 皮肤增加浅色/深色交互状态、连续外框和自动分隔线规则；同步更新 CSS 体积基线。

  视觉环境控制器迁入 Core，适配器不再硬依赖 Tokens；`@xihan-ui/tokens/runtime` 保持原导出入口。

- ed347e1: 状态机现在会事务化初始化同一状态节点的 effect 批次。后一项 effect 初始化失败时，已取得的 cleanup 会按资源取得逆序完整回滚，不再遗留未登记到服务清理表的资源。成功挂载后的正常清理也统一改为资源取得逆序。

  路径清理会先摘除登记，返回 `void` 的 effect 也会占用状态路径，同一路径的重复挂载则直接报告 `DUPLICATE_EFFECT_PATH` 不变式错误。停机会立即进入 `Stopped`、清空事件与 tracker 队列，再清完全部 effect 并执行 machine exit。因此清理抛错不会重复执行，cleanup 或 exit 内的 `send` 也不会重新推进机器，终态服务也不会因宿主重复 mount 而复活。

  初始化、清理与 exit 的多项异常会在继续清理后完整聚合报告，最外层 `MachineError` 通过 `cause` 保留原始异常链。抛出路径与诊断通道共享同一份聚合结果。

  effect 执行前会先占用状态路径，防止机器内部的同路径批次相互覆盖。服务本身只接受一次宿主 mount；`Started` 期间无论当前有无 effect，同步重入 mount 都会以 `DUPLICATE_SERVICE_MOUNT` 服务级不变式崩溃并清理。setup 内同步停机时，该调用迟到返回的 cleanup 会当场释放，后续 entry 与根 effect 不再执行。`null`、`undefined` 与非 `Error` 抛出值都会保留原始 `cause`，不可格式化的值使用稳定诊断文案。

  首次 mount 期间的 `send` 会先按 FIFO 排队，等 state effect、machine entry、根 effect 与 state entry 完整提交、tracker 同步完成后再消费；初始化失败则连队列一起清空。内部初始化来源和根 effect 改用不可与用户状态路径冲突的标识，`__init__` 因此可作为正常初态并同时挂载根 effect。

  公开的 `MachineErrorCode` 新增 `DUPLICATE_SERVICE_MOUNT` 与 `DUPLICATE_EFFECT_PATH`，`MachineError` 构造器新增可选 `ErrorOptions`，用于暴露标准 `cause` 链。

- 1042c06: 修正多级 Menu、ContextMenu 与 Menubar 在 Portal 之间悬停时祖先提前关闭的问题。

  `trackHoverIntent` 新增可选的 `getHoverBranches` 端口：调用方可显式登记同一 Document 中、
  逻辑上属于当前悬停树的 Portal 后代。主内容、后代分支与触发器之间均使用实时区域快照和
  安全多边形仲裁；没有登记的 Dialog、Popover 等无关浮层不会被推断成菜单后代。

  Menu 机器新增适配器 ref `getHoverBranches`。React 与 Vue 的 Menu、ContextMenu、Menubar
  组合部件按真实父子关系递归登记仅处于展开态的子菜单 positioner；进入三级、在三级内移动、
  返回二级均不会触发祖先的旧关闭计时。末级选择改为从叶到根同步收链，避免共享 LayerRegistry
  出现非栈顶释放；键盘逐层进入、返回与 Escape 栈顶语义保持不变。

- 1f472ba: **新增**有遮罩的浮层的遮罩形态轴：`dialog` / `drawer` / `image-viewer` 三家收下 `variant`，落成 `backdrop` 上的 `data-variant`。

  三档封闭：`opaque` 是缺省档（不写这个 prop 时逐像素与从前相同）、`blur` 在同一层底色之上再糊背后的页面、`transparent` 去掉底色只留下吃指针的那一层（交互外关闭与滚动锁定照旧）。走 `variant` 而不另开属性名：形态、语气、尺寸三轴之外不再多一个概念。

  `tour` 不在此列：它的暗幕真身是 spotlight 那圈大扩散阴影，`backdrop` 只是下面一层垫子——`transparent` 档改了垫子暗幕照样在，`blur` 档会把洞里的高亮目标一起糊掉。

  **新增**全局令牌 `--xh-overlay-backdrop-blur`（12px）与三条组件覆盖槽 `--xh-dialog-backdrop-blur` / `--xh-drawer-backdrop-blur` / `--xh-image-viewer-backdrop-blur`。

- 963fe2c: 新增 `createPortalLease`、`PortalLease` 与 `PortalLeaseOptions`，把物理 Portal 的多 root 搬迁、
  同 Document 目标校验、独占无盒壳、既有视觉桥、初始化回滚、占位精确归位、幂等释放和多异常
  聚合收敛到 Core。适配器可通过 `onShellReady` 在 root 搬迁前挂接组件特有逻辑所有权，并在
  roots 全部归位后清理；不新增 Web Components 的 `portalContainer` 公开 API，也不改变视觉环境轴。
- 07e29f9: **Portal 租约公开占位节点，Light DOM 宿主能把自己生成的节点排在浮层的作者位置之前。**

  `PortalLease` 新增 `placeholders`，与 `roots` 一一对应：租约期间留在各根作者原位的占位节点，归位时被根替换。Web Components 的 `PortalLeaseController` 据此给出 `homeOf(root)`，`AnchoredPortalController` 给出 `home()`：未搬迁时是 positioner 自己，搬迁中是占位节点。宿主自己生成、要排在浮层前面的节点（表单出口）按它定位，浮层归位后文档序不变。

- b991bb5: **Portal 按实例桥接逻辑来源的局部视觉环境，局部主题不再在搬到共享落点后丢失。**

  Core 新增 `createPortalVisualBridge`、`PortalVisualBridge` 与 `PortalVisualBridgeOptions`。桥只复制仓库当前真实存在的六个 DOM 环境轴：`data-theme`、`data-brand`、`data-density`、`data-contrast`、`data-motion` 与 `dir`。每一轴独立读取来源 composed 祖先链中最近的显式声明；来源未声明时，实例壳不写该属性，继续继承业务显式 portalContainer 的环境。

  桥不会复制计算后的 CSS 自定义属性，也不会凭规格文字虚构 `data-transparency`。当前 transparency 只有系统媒体查询，没有 DOM 控制轴；`shape` 是组件自身形态轴，不属于主题环境。后续只有在 VisualEnvironmentController 真正建立对应 DOM 合同时才会扩充名单。

  Vue 与 React 的每个 Portal 增加独占的 `display: contents` 壳；共享 `xh-portal-root` 不写任何主题属性，因此同页多个局部 dark/light、compact/comfortable 或 contrast 档不会互相覆盖。祖先属性改值、删除、来源换父、ShadowRoot 与 slot 重新分配均会异步同步；观察器取自来源 Document 的 Window，跨 Document 来源与壳直接失败。

  已有触发器或控件 ref 的锚定浮层直接以该节点作为 source，不生成来源 marker，避免改变 ButtonGroup 的 `:first-child` / `:last-child`、`root > *` 与 Toolbar 的直接子项。没有现成来源节点的模态/浮动组合使用无布局的 `template[data-xh-portal-source]`。React 的 `XhPortalProps` 新增可选 `source`；Vue 的桥组件保持内部实现，不新增公开组件家族。Web Components 声明式浮层仍在 Light DOM 原位，继续通过真实祖先链自然继承，不为了这一缺陷引入节点搬运。

  **破坏面：** Vue 与 React 的 portalContainer 直接子节点现在是 `div[data-xh-portal-shell]`，实际浮层位于壳内；React SSR 的原位输出也带 source/shell。按 `#xh-portal-root > [data-scope]` 或假定浮层部件直接父节点就是业务容器的样式和测试，应改为通过公开部件属性匹配后代；`data-xh-portal-shell` 仍是库内部标记。壳不产生布局盒，不改变定位包含块与层叠上下文。

- 95ebc66: Portal 视觉桥现在投影 `data-transparency` 与来源解析出的 CSS 自定义属性，并在 `class`、`style` 或祖先变化后同步；释放时精确还原实例壳原有属性。普通计算样式不复制。
- 4babe65: **按压通道：Space / Enter 与触屏按住投影 `data-pressed`，与指针 `:active` 同一副按压面。** 此前按压反馈只挂在 `:active` 上：键盘 Enter 按住、触屏手指按下时按钮纹丝不动，只有鼠标看得见缩放与换底（真源 §9.1 / §9.2）。

  - `@xihan-ui/core` 新增 `createPressTracker({ isPressed, onChange })`：把 Space / Enter 的 keydown / keyup / blur 与触屏的 pointerdown / pointerup / pointercancel 翻成「该按下 / 该松开」，不自存状态、不持有 DOM；长按重复键、输入法组合键、鼠标与笔一律不算。
  - `@xihan-ui/headless` 新增 `pressHandlers(service)` 与 `PressEvent` / `PressService`；`button` 与 `toggle` 的机器接上 `PRESS.START` / `PRESS.END`（context `pressed`），root 投影 `data-pressed`，禁用或进入加载途中按住的由机器自行松开。**破坏性：** `connectButton` 的第一个参数由 props 改为 `Service<ButtonSchema>`——按钮此前没有状态机，现在由 `buttonMachine` 承载按压通道，与其余跑机器的组件同构；`ButtonProps` 仍导出，等于 `ButtonSchema['props']`。
  - `@xihan-ui/styles` 的家族配方 `family/action-control.css` 与 `family/collection-item.css` 把按压选择器改为 `:is(:active, [data-pressed])`，特指度不变；组件皮肤自己写的 `:active` 规则由各组件迁移时改写。
  - 三个适配器的 `Button` 改跑 `buttonMachine`（公开 props 不变），键盘与触屏按住时呈现与指针一致的 0.97 缩放与 pressed 底；`Toggle` 同步接入。
  - `@xihan-ui/testing` 新增 `heldPress` / `heldPressIgnored` 共享步骤，button 与 toggle 套件三端核对按住中间帧。

  其余可按部件（`check-press-feedback` 的 PRESSABLE 表）已随各组件提交逐个接入；`family-backlog.json` 里的 `*:data-pressed` 总豁免随之删除，门禁 ⑧ 对没投影 `data-pressed` 的 getter 直接判红，不再留豁免入口。

- d366e45: Core 新增可独立 tree-shake 的 `DIAGNOSTIC_WARN` 单项诊断码；Sound 复用该入口与内部声部/服务构造器，保持诊断通道和声音配方不变，同时避免为一个码保留整张诊断表。

### Patch Changes

- f070bb8: 焦点域卸载归还只认处于渲染树里的落点。子菜单按方向键收起后归还帧还没到，父层就被 Escape 收掉时，落点（子菜单触发条目）已藏在父层 hidden 的 content 里；浏览器对藏起来的元素 `focus()` 是空操作，jsdom 却会照聚不误并派出一枚假 focusin，消解层据此把父层当成「焦点落到层外」一并收掉。现在按渲染判据跳过这类落点并显式松手，与 portal 租约归位时的 refocus 同一口径。
- 589d192: DOM 类型守卫改为使用节点所属窗口的构造器，`createScope` 现在能正确识别 iframe 中的 Document、Window、Element、HTMLElement 与 ShadowRoot，不再静默回落到主文档。
- b23b40a: DismissableLayer 现在把触摸的层外关闭推迟到同一次有效触摸生成的 `click`：`pointerdown`
  只冻结路径与各 LayerRegistry lane 的关闭计划，匹配的 `pointerup` 只证明触摸完成，不会直接关闭；
  随后同目标、同 pointer 身份的 `click` 到达时才重新核对 Layer、参与者与节点票据并提交。

  滚动、`pointercancel`、长按 `contextmenu`、新 pointer、Window 失焦、Document 可见性变化或键盘进入新交互都会取消
  待提交计划；Layer snapshot、参与者或节点换代同样使旧票失效。等待期间的触摸 `focusin` 不会抢先
  触发 focus-outside。实现不使用固定超时，因滚动或长按没有生成 click 时不会误关。

  mouse 与 pen 仍在原 `pointerdown` 当场仲裁。触摸提交时，`onPointerDownOutside` 与
  `onInteractOutside` 的 `detail.originalEvent` 仍是最初建票的真实 `PointerEvent`；click 只作为
  内部提交证据，公开事件名、回调名与类型保持不变。

- d5576cb: 修复动态 Scope 的宿主锚点先于异步焦点归还卸载时抛错的问题。已释放焦点域按创建时所属 Document 与本域容器、分支的真实 ShadowRoot 清理遗留焦点，保留 iframe 和闭合 ShadowRoot 的归属，不再重新查询已卸载锚点。

  动态 Scope 在锚点缺失时的严格错误合同保持不变，没有吞掉异常或改用全局 document。

- 9bf22c1: FocusScope 的存活序列改为按 Document 隔离。iframe 或画中画窗口中较晚建立的焦点域不再阻止当前文档归还焦点；同一文档中更新焦点域的接管语义保持不变。
- ffe0797: FocusScope 现在会在当前域内焦点节点或其祖先被移除后恢复焦点。恢复按精确祖先路径触发，并在所属 Window 的下一动画帧重新检查活动层、trapped、分支、closed ShadowRoot、动态容器和业务焦点交接。暂停中的恢复会等焦点所有权回归，每个候选聚焦后重新仲裁，避免无关 DOM 变化、微任务交接或同步打开的新层导致误抢焦点。
- add5b79: **焦点域归还落不下去时显式松手，焦点不再留在已经关掉的层里。**

  `createFocusScope` 拆除时把焦点还给创建前的持有者；挂载即展开（`defaultOpen`）或程序化打开的层，创建前没人持有焦点，那个「持有者」是 body——body 不在各引擎一致的可聚焦集合里，`focus()` 是空操作，焦点于是停在已经 hidden / inert 的条目上：Chromium 要等渲染更新末尾的 focus fixup 才收走，jsdom 永远不收。现在归还之后核对一次是否真落定，没落定就走原持有者已离场那条路，显式 blur 松手。tour 的跳过 / 关闭、以及所有没有触发器的浮层收起都受益。

- 1540cc1: `focusSafely` 与 `focusFirst` 改按节点所属 Document/ShadowRoot 判断活动元素，并以严格 HTMLElement 身份识别可选中文本控件。Shadow DOM 候选不再被误判为聚焦失败，iframe 与跨文档 adopted 输入框也能执行请求的文本选择。
- 5982974: FormResetBridge 改用跨 realm 的原生 HTMLElement 品牌与 `form` 节点名识别 reset 目标。iframe 表单和从其他 Window adopt 的表单现在会正确重置组件，普通元素派发的同名事件仍被忽略。
- 3577e4c: 表单重置桥支持显式 form 归属；未指定时继续查找祖先表单，指定无效目标时不回退其他表单，三端按机器正式 form 属性接线。
- 0d35f1a: `hostLocale` 与 `resolveLocale` 现在把不可用的 Scope Window 或 navigator 明确视为“宿主未提供语言”，按既有解析链落到 `en-US`，不会在 SSR 阶段要求伪造 DOM，也不会借用其他页面的 ambient Window。

  Calendar、DateField、DatePicker 与 Heatmap 因此可以在未显式配置 locale 时完成服务端渲染。

- 3f9c145: **修复**随包发到 npm 的文本。

  `@xihan-ui/pointer` 补上 README。它是唯一一个没有 README 的发布包，npm 页面此前只有 package.json 的一句 description。

  三份 README 的示例引了不存在的名字，照抄即解析失败：`@xihan-ui/chat-stream` 的 `createChatStore` / `httpSseTransport` 改成真名 `createThreadStore` / `createHttpSseTransport`；`@xihan-ui/behavior` 的 `createDismissableLayer` 改成 `createDismissLayer`；`@xihan-ui/vue` 的 `XhDialog` 改成组合式的 `XhDialogRoot` / `XhDialogTrigger` / `XhDialogContent`。

  `@xihan-ui/web-components` 的 README 把两处过期说法改写成结论：逐帧 parity 的覆盖面是 101 个套件（不是只有 Button 一个），收不进来的 26 个逐条登记在 `EXCLUDED` 里并各带理由，dialog 属两端 presence 模型不同的永久性差异；受控 open 的跨适配器一致性由两端各自跑同一份 conformance 规格覆盖。

  十份 CHANGELOG 里 38 处指向仓外文档目录的引用整体删掉——那些路径不随包发布，点过去是 404。

  三道门禁把这几类问题焊住：`check-package-manifests`（每个发布包必须有 README，16 张包清单与实际发布包双向对账）、`check-doc-imports`（README 与文档正文里的导入名必须在公开面里）、`check-published-refs`（包内文本不许指向仓外文档目录）。

- fc0ecaf: Portal 视觉桥的自定义属性投影收窄：`--xh-` 命名空间只投影文档根上有声明的名字（令牌与写在 `:root` 上的组件槽覆盖），皮肤写在组件 / 家族元素上的公开槽、私有槽与 `--xh-tone-*` 不再顺着触发器泄进浮层；作者自定义属性照旧投影。语气改经 `data-tone` 属性带到实例壳，浮层内自定义节点读 `--xh-tone-*` 仍取来源那一族。
- eabcc37: `createPortalLease` 在搬迁与归位 roots 时保住落在 roots 里的焦点：节点摘下再插回会失焦，
  物理 Portal 只是换个父节点，不该改变文档的焦点。Web Components 的 `<xh-popconfirm default-open>`
  首轮渲染把 positioner 搬进 portal 壳后，焦点域已放到取消按钮上的焦点不再丢回 body；
  Popover 与 Popconfirm 以打开态挂载时，焦点域放进内容区的初始焦点同样得以保住。
- c544218: **Portal 租约搬迁前显式松开放不回去的焦点。** 物理搬迁把焦点元素摘下再插回，落在浮层里的焦点会先丢回 body；归位常发生在浮层已收起之后，藏起来的元素接不住 `focus()`，这份焦点本就放不回去。此前它随节点摘下时静默丢失：摘下时派不派 `blur` / `focusout` 各家不一（Chromium 派，按规范的 focus fixup 与 jsdom 不派），靠 `focusout` 上报「焦点离开浮层」的部件——菜单栏收起后清 roving 锚点、把 Tab 位退回根——在后两者里漏掉这一程，Web Components 的菜单栏按 Tab 收起后仍把 Tab 位留在上一个 trigger 上，与 Vue / React 分叉。

  现在租约建立与释放两条路都在搬迁前检查：落在 roots 里、且此刻已不可见（`hidden` / `display: none` / `visibility: hidden`）的焦点显式 `blur()`，`focusout` 在每个运行时都派出一次、`relatedTarget` 为 `null`，与 Chromium 摘下时派的那一枚同型；可见的焦点仍照旧搬迁后放回原元素，不多派事件。

- ff3593c: **Portal 视觉桥只投影祖先链上的局部覆盖，:root 上的令牌靠继承。** 此前 `createPortalVisualBridge` 每次同步都把来源计算样式里的全部自定义属性（文档站 700 多个令牌）逐个写进壳的 inline 样式，而壳挂在 portal 落点下本来就能从 `:root` 继承到它们。现在同一批次读完来源与壳父节点两份计算样式，只把「来源计算值 ≠ 壳父节点计算值」的名字写进壳——来源祖先链上 inline 或样式表的局部声明、组件皮肤在来源上落的槽；先前投影过、现在已与父节点一致的会撤掉。常规页面每份壳从 700 多条 inline 声明降到几十条。

  观察随之收窄：祖先链的属性观察只看七个视觉轴、`style`、`class` 与 `slot`，来源自身的 `data-state` / `aria-*` 翻转不再触发重同步；`style` 变化只在前后任一侧含自定义属性时才算数，body 滚动锁定写的 `overflow` / `padding` 不算；childList 只在摘掉或挂入链上节点时才算换父，浮层打开时插进 body 的焦点护栏不再让页面上每一份桥整套重算。祖先上其他属性（如 `id`、`data-state`）驱动的样式表自定义属性变化不再被自动跟随，需要时显式调用 `sync()`。

  jsdom 下不枚举继承自定义属性的兜底（祖先 inline 样式）改为最近声明优先，此前外层祖先的 inline 声明会盖过内层。

- f45e0f7: **新增第三个适配器 `@xihan-ui/react`，本批只交运行时接缝。**

  `ReactiveRuntime` 的五个口子这次是第三份实现。React 与 Vue 不同类：它没有细粒度依赖追踪，只能整体重渲加提交后拉，所以接缝照的是 Web Components 那份，不是 Vue 那份。`cell` 变化推一个版本号喂 `useSyncExternalStore`；`track` 是拉式的，宿主每次提交后逐项比对依赖；`flush` 排队之后由提交后的 layout effect 取走，接不上提交时退到微任务里先 `flushSync` 逼出一次同步提交再跑。

  **`flush` 是这一批唯一真正难的一格。** 它的契约是「跑在宿主提交完这次渲染、DOM 已经落定之后」，全仓 64 个调用点吃这条，其中浮层定位与模态背景失活两处写错了都不报错——浮层量到零尺寸就定位到左上角，背景收不到节点就永远 Tab 得出去。Vue 靠 `nextTick` 套 `nextTick`、WC 靠轮询 `updateComplete`，React 两者都没有。这次先写了一份 18 条的判据套件（`tests/support/runtime-contract.tsx`），再让三种策略各实现一遍拿它评分：提交后 effect 排空得 16/18，`requestAnimationFrame` 兜底得 13/18，`flushSync` 强制提交 18/18。判据本身也做过反向验证——拿一份故意写错的实现（推式 `track` 加微任务 `flush`）跑，红的正是预期那四条。

  判据覆盖的是几种具体的写错方式，不是泛泛的冒烟：只在 props 上变、永不经过 `cell.set` 的值 `track` 看不看得见（推式实现在这里全线失效，受控回写跟着一起哑）；`flush` 在 React 事件内、事件外、消费方自己的 effect 里、以及回调里再次转移这四种时机是否都排在提交之后；受控判定有没有被首帧闭包冻住；StrictMode 走完 mount → cleanup → mount 之后状态与上下文会不会分叉。

  停机后的 service 会静默丢弃一切事件，所以 StrictMode 那一轮走整台重建，与 WC 的 `MachineController` 同一做法；`useMachine` 返回的是身份稳定的门面而不是 service 本体，否则重建前的渲染闭包里抓到的旧 service 会让绑在 JSX 上的 `send` 全部落空。

  `reactNormalize` 一并交了：11 项属性改名（`tabindex` 137 处、`readonly` 13 处、`for` 11 处等）、事件名按全小写索引归一（headless 里 `onKeyDown` 与 `onKeydown` 一类的两种写法并存共 48 处）、`onFocusIn` / `onFocusOut` 归到 `onFocus` / `onBlur`、两处字符串 `style` 解析成对象。

  `@xihan-ui/core` 这一侧只改了对外自报的适配器名单。

  **尚未交付**：组件、命令式服务、表单桥、SSR、一致性套件接线。React 侧的公开面这一批还是空的。

  已知缺口，逐条记在案：外部组件在自己的 effect 或 ref 回调里调进 `send` 时，两面禁区旗盖不住，那一路会退化成不保证提交后；`flush` 回调自排回调的同轮上限是 100；`flushSync` 只保证 DOM 与 layout effect 落定，被动 effect 可能仍在后面；并发渲染下被丢弃的那次渲染同样会写脏 props 取值器，直到下一次渲染盖掉。

- 82b5de5: `createRuntimeConfig({ scope })` 的默认 locale、LayerRegistry、PortalRoot 与 reduced-motion 改从显式 Scope 所属的 document/window 派生，不再错误使用主页面全局对象。显式配置仍具有最高优先级。

  无全局 DOM 时必须提供 root/document/window 一致的有效 Scope；只提供 layer registry 不再构造不可用的空 Scope。默认 PortalRoot 缺少 Document.body 时会抛出稳定错误。

  DOM 类型守卫在顶层构造器缺失时改用节点所属 Window 的 Web IDL getter，因此有效的外部 Scope 在真实 SSR 宿主中仍能通过严格品牌检查。

- 7f77bdd: **状态机初始化：初态 entry 先跑，根 effect 最后挂。**

  `createService` 首次 mount 的编排改为 state effect → machine entry → state entry → 根 effect（此前根 effect 排在 state entry 之前）。根 effect 是整个生命周期的资源——层、焦点域、观察器——建起那一刻读到的必须是进入完毕的初态。此前 `defaultOpen` / `open` 挂载时，浮层的焦点域在 open 态 entry 挑锚点（高亮项、焦点格）之前就同步落焦：Vue / React 先渲出带 tabindex 的部件再跑效应，焦点因此定死在 time-picker / time-range-picker 的整列容器、select 的列表本体上，方向键与 Enter 没有起点，也与 Web Components（升级晚一拍、锚点已就位）的落点不一致。现在挂载那一拍焦点就落在首格 / 选中项上，三端同构。转移（非初始化）的编排不变。

- 00bca80: FocusScope 的挂载和卸载自动聚焦事件现在由 DOM 监听器与选项回调共享，且每个生命周期只派发一次。任一通道调用 `preventDefault()` 都能阻止默认聚焦或焦点归还；DOM 监听器已取消时，选项回调仍会收到同一枚事件。

  卸载通知不再被 `restoreFocus=false` 或更新层短路，事件始终发给首次挂载的容器；从未取得容器时不会伪造 body 事件。挂载回调抛错会先回滚焦点域资源；事件使用 scope 所属窗口提供的构造器。

- Updated dependencies [317b582]
- Updated dependencies [dc64383]
  - @xihan-ui/motion@2.0.0

## 合并之前

本包由 `@xihan-ui/kernel`、`@xihan-ui/machine`、`@xihan-ui/behavior` 三个包合并而成。
`1.1.0` 及更早的条目留在那三个包各自的 npm 页面上。
