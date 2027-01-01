# @xihan-ui/designer-shell

## 6.4.0

### Patch Changes

- Updated dependencies [dd45217]
- Updated dependencies [6e948a7]
- Updated dependencies [109bd74]
  - @xihan-ui/web-components@6.4.0
  - @xihan-ui/tokens@6.4.0
  - @xihan-ui/core@6.4.0
  - @xihan-ui/pointer@6.4.0
  - @xihan-ui/viz@6.4.0
  - @xihan-ui/designer-kit@6.4.0

## 6.3.5

### Patch Changes

- Updated dependencies [8bbeeb8]
- Updated dependencies [5360a98]
  - @xihan-ui/web-components@6.3.5
  - @xihan-ui/tokens@6.3.5
  - @xihan-ui/core@6.3.5
  - @xihan-ui/pointer@6.3.5
  - @xihan-ui/viz@6.3.5
  - @xihan-ui/designer-kit@6.3.5

## 6.3.4

### Patch Changes

- Updated dependencies [33bbcee]
  - @xihan-ui/web-components@6.3.4
  - @xihan-ui/tokens@6.3.4
  - @xihan-ui/core@6.3.4
  - @xihan-ui/pointer@6.3.4
  - @xihan-ui/viz@6.3.4
  - @xihan-ui/designer-kit@6.3.4

## 6.3.3

### Patch Changes

- Updated dependencies [714aa3d]
- Updated dependencies [33366c3]
  - @xihan-ui/web-components@6.3.3
  - @xihan-ui/core@6.3.3
  - @xihan-ui/tokens@6.3.3
  - @xihan-ui/pointer@6.3.3
  - @xihan-ui/viz@6.3.3
  - @xihan-ui/designer-kit@6.3.3

## 6.3.2

### Patch Changes

- Updated dependencies [de16eaf]
- Updated dependencies [569b38e]
- Updated dependencies [e6e77fe]
- Updated dependencies [ed33419]
- Updated dependencies [272551d]
  - @xihan-ui/web-components@6.3.2
  - @xihan-ui/core@6.3.2
  - @xihan-ui/tokens@6.3.2
  - @xihan-ui/pointer@6.3.2
  - @xihan-ui/viz@6.3.2
  - @xihan-ui/designer-kit@6.3.2

## 6.3.1

### Patch Changes

- a34d573: **修复** 命令工具栏上的命令执行后自己变得不可用时（如把撤销撤到底、清空历史），焦点丢到页面上，方向键与设计器的快捷键都不起作用。现在焦点留在那颗按钮上。不可用的按钮改写 `aria-disabled="true"`，不再写原生 `disabled`；宿主按 `disabled` 或 `:disabled` 查这些按钮的，改查 `aria-disabled`。
- @xihan-ui/web-components@6.3.1
  - @xihan-ui/tokens@6.3.1
  - @xihan-ui/core@6.3.1
  - @xihan-ui/pointer@6.3.1
  - @xihan-ui/viz@6.3.1
  - @xihan-ui/designer-kit@6.3.1

## 6.3.0

### Minor Changes

- 2686556: **调整** 设计器属性面板排得更紧凑：标题在控件左边，数字、开关与颜色占半行、相邻两条并排（X 与 Y、宽与高各占一行），没有错误时不再留空行；条件树一条筛选条件占两行；JSON 框空着时两行高；头部的标题与操作排在一行。属性描述可以用 `span` 指定占半行还是整行；复合编辑器用新的 `createPropertyFieldGrid` 排出同样的字段区。标题列的上限与控件列的下限在 `--xh-designer-properties-label-max`、`--xh-designer-properties-control-min` 上调。
- e69df84: **调整** 设计器外框的左、右、下三栏各只有一个面板，停在一栏里的区改成它的选项卡，同时翻开一页：

  - 拖选项卡可以并进别的栏、调先后或浮出；「更多」菜单与焦点在选项卡上按 Delete 可以隐藏。左右两栏不再有收成标题条，下栏收起时整栏只剩选项卡一行。
  - 布局 `DesignerLayout` 多了 `active`（每一栏翻开的那一页），`layout-change` 的 `reason` 多了 `activate`；外框多了 `activatePanel(name)`，另导出 `designerDockPage` 与 `withDesignerPanelActive`。`sizes.panels` 只记几个中间区的份额，以前存下的同栏份额不再起作用。
  - 尺寸槽多了 `--xh-designer-frame-dock-gap`、`--xh-designer-frame-tabs-px`、`--xh-designer-frame-tabs-py`，`--xh-designer-frame-panel-py` 不再使用。
- 67ee55d: **新增** `<xh-designer-transform>` 的 `edgeLines`（attribute `edge-lines`）：沿选中框四边画贯穿画布的虚线，左、上两条带坐标。`gesture` 只在移动、缩放、旋转中画，`selection` 有选中就画，缺省不画。
- f2fa6d0: **新增** 物料面板 `<xh-designer-palette>` 的分组可以写 `layout: 'list'`（没有下级也一行一个地显示）与 `labelHidden`（组名只留给读屏），用来把字段这类长名字单独放一块面板。

### Patch Changes

- Updated dependencies [2686556]
- Updated dependencies [7a26876]
  - @xihan-ui/designer-kit@6.3.0
  - @xihan-ui/web-components@6.3.0
  - @xihan-ui/tokens@6.3.0
  - @xihan-ui/core@6.3.0
  - @xihan-ui/pointer@6.3.0
  - @xihan-ui/viz@6.3.0

## 6.2.1

### Patch Changes

- 6ea2dc1: **修复** `Tour` 在还播着进场动画的容器里打开时（全屏对话框里的设计器一打开就开始引导），遮罩、高亮框与气泡停在动画途中的位置和尺寸，遮罩四周留一圈没变暗。现在三者跟着容器走到动画播完。
- Updated dependencies [6ea2dc1]
  - @xihan-ui/web-components@6.2.1
  - @xihan-ui/tokens@6.2.1
  - @xihan-ui/core@6.2.1
  - @xihan-ui/pointer@6.2.1
  - @xihan-ui/viz@6.2.1
  - @xihan-ui/designer-kit@6.2.1

## 6.2.0

### Patch Changes

- 7c2d44b: **修复** `<xh-designer-outline>` 搜索时，换选中或其他属性会把整棵大纲重画一遍，行节点全部换新。现在只有节点、搜索词、只读状态或文案变了才重画。
- Updated dependencies [806b728]
- Updated dependencies [b6d5649]
- Updated dependencies [e923561]
- Updated dependencies [806b728]
- Updated dependencies [4c3ee66]
- Updated dependencies [36bc7d3]
- Updated dependencies [13a5a06]
- Updated dependencies [b41589a]
- Updated dependencies [25bcb84]
- Updated dependencies [53e6b85]
- Updated dependencies [25bcb84]
- Updated dependencies [b0231f3]
- Updated dependencies [53e6b85]
- Updated dependencies [2ff1722]
- Updated dependencies [a497845]
- Updated dependencies [6a3ad50]
- Updated dependencies [0783dbb]
- Updated dependencies [806b728]
- Updated dependencies [3f95f70]
- Updated dependencies [602f148]
- Updated dependencies [806b728]
- Updated dependencies [f876dc2]
- Updated dependencies [7201a4d]
- Updated dependencies [5cd480d]
- Updated dependencies [70512bb]
- Updated dependencies [b5c475d]
- Updated dependencies [377353b]
  - @xihan-ui/web-components@6.2.0
  - @xihan-ui/designer-kit@6.2.0
  - @xihan-ui/core@6.2.0
  - @xihan-ui/tokens@6.2.0
  - @xihan-ui/pointer@6.2.0
  - @xihan-ui/viz@6.2.0

## 6.1.1

### Patch Changes

- @xihan-ui/web-components@6.1.1
  - @xihan-ui/tokens@6.1.1
  - @xihan-ui/core@6.1.1
  - @xihan-ui/pointer@6.1.1
  - @xihan-ui/viz@6.1.1
  - @xihan-ui/designer-kit@6.1.1

## 6.1.0

### Patch Changes

- 8585b08: **修复** `<xh-designer-frame>` 窄屏抽屉的无障碍名按当前 `locale` 把这一侧的面板标题列成一句（`Intl.ListFormat`），英文读作「Properties and Outline」；此前不论语言都用中文顿号「、」连接。
- 2729154: **修复** `<xh-designer-field-import>` 的页签画出字段来源的 `icon`：给了图标时排在页签名字之前，作为装饰不参与页签的名字。此前 `DesignerFieldSource.icon` 写了也不显示。
- d21e7a4: **修复** `<xh-designer-transform>` 的 `rotateStep`（`rotate-step`）不是有限的正数时，赋值后的那次更新就抛 `RangeError`；此前要等到按住 Shift 拖旋转柄时才在指针事件里抛出。
- 61c0fc3: **修复** 类型说明里的几处过期描述：引导步骤 `order` 写明零件的通用步骤占 0–60、设置那一步是 900；外观子菜单与内置命令只列显示工具栏、显示状态栏两条开关；`designerShellCommands` 的 `icons` 键是 `DESIGNER_SHELL_COMMANDS` 的键名而不是命令 id；自动保存的 `changed` 写清变干净时不论开关都删草稿。行为未变。
- 3db7e6b: **修复** `<xh-designer-transform>` 的样式只落在它自己生成的部件上：上下文工具条里作者写的节点即使带着 `data-part="handle"`、`data-part="frame"` 这类同名属性，也不再被摆成绝对定位、加上描边或换指针形状。
- Updated dependencies [7a84c9c]
- Updated dependencies [86f9bda]
- Updated dependencies [0e376ac]
- Updated dependencies [287f388]
- Updated dependencies [a5f9d4f]
- Updated dependencies [cc5649b]
- Updated dependencies [c822c5d]
- Updated dependencies [9382d26]
- Updated dependencies [2afe5b9]
- Updated dependencies [e4078ad]
- Updated dependencies [1435b32]
  - @xihan-ui/web-components@6.1.0
  - @xihan-ui/core@6.1.0
  - @xihan-ui/pointer@6.1.0
  - @xihan-ui/tokens@6.1.0
  - @xihan-ui/viz@6.1.0
  - @xihan-ui/designer-kit@6.1.0

## 6.0.1

### Patch Changes

- @xihan-ui/web-components@6.0.1
- @xihan-ui/core@6.0.1
- @xihan-ui/tokens@6.0.1
- @xihan-ui/pointer@6.0.1
- @xihan-ui/viz@6.0.1
- @xihan-ui/designer-kit@6.0.1

## 6.0.0

### Patch Changes

- 8c63dca: **修复** 属性面板选项表的换序：字段数组的开关已改名为 `reorderable`，面板仍在设旧名 `movable`，拖动与上移下移把手因此失效。
- 551dd50: **修正** 选项树编辑器格子里的字段又多出一行辅助行占位，展开把手与值框错开约 10px：字段皮肤改由字段根的下内边距留出那一行之后，格子里的覆盖只收起了错误文案节点，没收根上的这段内边距。现在两处都收掉，没报错时一行一格紧凑排，报错时错误文案照旧把这一行撑开。
- Updated dependencies [8f2629a]
- Updated dependencies [40ce3ad]
- Updated dependencies [4e6e9e1]
- Updated dependencies [6210ac5]
- Updated dependencies [c60876a]
- Updated dependencies [6c29d33]
- Updated dependencies [b10bff6]
- Updated dependencies [fbfbfc8]
- Updated dependencies [40522fd]
- Updated dependencies [f6e3312]
- Updated dependencies [9f50e33]
- Updated dependencies [93bfc65]
- Updated dependencies [768f072]
- Updated dependencies [51ede69]
- Updated dependencies [dee22c1]
- Updated dependencies [85e919e]
- Updated dependencies [83c4c1f]
- Updated dependencies [54ad5e7]
- Updated dependencies [1c13f95]
- Updated dependencies [d152239]
- Updated dependencies [c39733b]
- Updated dependencies [75f76b0]
- Updated dependencies [d43e8b4]
- Updated dependencies [c97b505]
- Updated dependencies [275d535]
- Updated dependencies [6e8dbf4]
- Updated dependencies [256fd9b]
- Updated dependencies [73f4f1f]
- Updated dependencies [a222d90]
- Updated dependencies [675f371]
- Updated dependencies [b87191f]
- Updated dependencies [b7edbe6]
- Updated dependencies [644e633]
- Updated dependencies [8456a78]
- Updated dependencies [811bb32]
- Updated dependencies [5537b56]
- Updated dependencies [5ba3d59]
- Updated dependencies [48040b7]
- Updated dependencies [1fc27fc]
- Updated dependencies [cea471e]
- Updated dependencies [1025f14]
- Updated dependencies [d67a674]
- Updated dependencies [a1e6505]
- Updated dependencies [e2518f7]
- Updated dependencies [f0612bb]
- Updated dependencies [885e714]
- Updated dependencies [04a2f53]
- Updated dependencies [b3017a1]
- Updated dependencies [88b4a08]
- Updated dependencies [c83491d]
- Updated dependencies [fd7fbeb]
- Updated dependencies [9dbed3e]
- Updated dependencies [a8545c5]
- Updated dependencies [2abcb20]
- Updated dependencies [a10748d]
- Updated dependencies [8930471]
- Updated dependencies [1435717]
- Updated dependencies [1a44fc8]
- Updated dependencies [eb6587d]
- Updated dependencies [ad9704e]
- Updated dependencies [9dcc6f9]
- Updated dependencies [552591a]
- Updated dependencies [8d11354]
- Updated dependencies [091fa9e]
- Updated dependencies [2b3a6e2]
- Updated dependencies [66468dd]
- Updated dependencies [7660490]
- Updated dependencies [d415bbc]
- Updated dependencies [4d9bfdf]
- Updated dependencies [c949426]
- Updated dependencies [a66f10f]
- Updated dependencies [e5ee1ce]
- Updated dependencies [98e36bb]
- Updated dependencies [8435b23]
- Updated dependencies [b34834f]
- Updated dependencies [c5b3921]
- Updated dependencies [e062807]
- Updated dependencies [0d1801d]
- Updated dependencies [5ccaf52]
- Updated dependencies [b81f4e2]
- Updated dependencies [a2fb07d]
- Updated dependencies [4548510]
- Updated dependencies [5f53ffb]
- Updated dependencies [2741fa7]
- Updated dependencies [9f13144]
- Updated dependencies [2a3dd33]
- Updated dependencies [3786a5b]
- Updated dependencies [186b3ee]
- Updated dependencies [d790f83]
- Updated dependencies [bb252e4]
- Updated dependencies [4b2c093]
- Updated dependencies [67c3056]
- Updated dependencies [a14a4b4]
- Updated dependencies [d16328b]
- Updated dependencies [0881cf1]
- Updated dependencies [b343f29]
- Updated dependencies [72841ec]
- Updated dependencies [b2225e1]
- Updated dependencies [e1edb3a]
- Updated dependencies [84a6895]
- Updated dependencies [84a6895]
- Updated dependencies [2539fa7]
- Updated dependencies [dced220]
- Updated dependencies [84a6895]
- Updated dependencies [ecdec7e]
- Updated dependencies [62a14c1]
- Updated dependencies [f443f13]
- Updated dependencies [be93df4]
- Updated dependencies [632de81]
- Updated dependencies [06beca7]
- Updated dependencies [68f2c8c]
- Updated dependencies [65009ea]
- Updated dependencies [e4e3d2b]
- Updated dependencies [f589a16]
- Updated dependencies [0259f02]
- Updated dependencies [64dbb4b]
- Updated dependencies [3fcaf01]
- Updated dependencies [1ccf30a]
- Updated dependencies [3b4d4a6]
- Updated dependencies [be6e4c1]
- Updated dependencies [86c04b4]
- Updated dependencies [a54aa70]
- Updated dependencies [3b27c60]
- Updated dependencies [0edf6f1]
- Updated dependencies [7083152]
- Updated dependencies [f986dc1]
- Updated dependencies [e5992a9]
- Updated dependencies [138b2ee]
- Updated dependencies [6b74634]
- Updated dependencies [9bb5cab]
- Updated dependencies [b764519]
- Updated dependencies [ad56008]
- Updated dependencies [35a06a9]
- Updated dependencies [2ffdd87]
- Updated dependencies [b8ed89b]
- Updated dependencies [db11ace]
- Updated dependencies [a360732]
- Updated dependencies [0ddb634]
- Updated dependencies [359951d]
- Updated dependencies [61850ee]
- Updated dependencies [6298221]
- Updated dependencies [64dd9cb]
- Updated dependencies [f41789f]
- Updated dependencies [9a09466]
- Updated dependencies [cb27cec]
- Updated dependencies [8af2087]
- Updated dependencies [10fb573]
- Updated dependencies [95391ee]
- Updated dependencies [84a6895]
- Updated dependencies [5dd2ded]
- Updated dependencies [42cbbb4]
- Updated dependencies [14ce44c]
- Updated dependencies [afe3952]
- Updated dependencies [d452379]
- Updated dependencies [67c9cad]
- Updated dependencies [c7eaa76]
- Updated dependencies [63d92bb]
- Updated dependencies [57e60da]
- Updated dependencies [bc8c149]
- Updated dependencies [00fddd4]
- Updated dependencies [39e14a2]
- Updated dependencies [568b5bd]
- Updated dependencies [0f6192b]
- Updated dependencies [a35946c]
- Updated dependencies [79bd8e5]
- Updated dependencies [d366550]
- Updated dependencies [e0532a0]
- Updated dependencies [01e0101]
- Updated dependencies [ee11811]
- Updated dependencies [967e9f6]
- Updated dependencies [dac23cb]
- Updated dependencies [830ed90]
- Updated dependencies [2c3487a]
  - @xihan-ui/web-components@6.0.0
  - @xihan-ui/tokens@6.0.0
  - @xihan-ui/core@6.0.0
  - @xihan-ui/pointer@6.0.0
  - @xihan-ui/designer-kit@6.0.0
  - @xihan-ui/viz@6.0.0

## 5.7.1

### Patch Changes

- @xihan-ui/web-components@5.7.1
- @xihan-ui/core@5.7.1
- @xihan-ui/tokens@5.7.1
- @xihan-ui/pointer@5.7.1
- @xihan-ui/viz@5.7.1
- @xihan-ui/designer-kit@5.7.1

## 5.7.0

### Patch Changes

- Updated dependencies [d5a0453]
  - @xihan-ui/web-components@5.7.0
  - @xihan-ui/core@5.7.0
  - @xihan-ui/tokens@5.7.0
  - @xihan-ui/pointer@5.7.0
  - @xihan-ui/viz@5.7.0
  - @xihan-ui/designer-kit@5.7.0

## 5.6.0

### Patch Changes

- @xihan-ui/web-components@5.6.0
- @xihan-ui/core@5.6.0
- @xihan-ui/tokens@5.6.0
- @xihan-ui/pointer@5.6.0
- @xihan-ui/viz@5.6.0
- @xihan-ui/designer-kit@5.6.0

## 5.5.2

### Patch Changes

- Updated dependencies [09960e2]
  - @xihan-ui/web-components@5.5.2
  - @xihan-ui/core@5.5.2
  - @xihan-ui/tokens@5.5.2
  - @xihan-ui/pointer@5.5.2
  - @xihan-ui/viz@5.5.2
  - @xihan-ui/designer-kit@5.5.2

## 5.5.1

### Patch Changes

- @xihan-ui/web-components@5.5.1
- @xihan-ui/core@5.5.1
- @xihan-ui/tokens@5.5.1
- @xihan-ui/pointer@5.5.1
- @xihan-ui/viz@5.5.1
- @xihan-ui/designer-kit@5.5.1

## 5.5.0

### Patch Changes

- Updated dependencies [57ea77d]
- Updated dependencies [6c4a1ef]
- Updated dependencies [6549e85]
- Updated dependencies [fed475a]
- Updated dependencies [d25f9a5]
  - @xihan-ui/core@5.5.0
  - @xihan-ui/web-components@5.5.0
  - @xihan-ui/tokens@5.5.0
  - @xihan-ui/pointer@5.5.0
  - @xihan-ui/viz@5.5.0
  - @xihan-ui/designer-kit@5.5.0

## 5.4.1

### Patch Changes

- @xihan-ui/web-components@5.4.1
- @xihan-ui/core@5.4.1
- @xihan-ui/tokens@5.4.1
- @xihan-ui/pointer@5.4.1
- @xihan-ui/viz@5.4.1
- @xihan-ui/designer-kit@5.4.1

## 5.4.0

### Patch Changes

- Updated dependencies [859fd53]
  - @xihan-ui/tokens@5.4.0
  - @xihan-ui/web-components@5.4.0
  - @xihan-ui/core@5.4.0
  - @xihan-ui/pointer@5.4.0
  - @xihan-ui/viz@5.4.0
  - @xihan-ui/designer-kit@5.4.0

## 5.3.0

### Patch Changes

- Updated dependencies [409e204]
- Updated dependencies [16b693f]
- Updated dependencies [35c0b95]
- Updated dependencies [84f2e51]
  - @xihan-ui/core@5.3.0
  - @xihan-ui/web-components@5.3.0
  - @xihan-ui/tokens@5.3.0
  - @xihan-ui/pointer@5.3.0
  - @xihan-ui/viz@5.3.0
  - @xihan-ui/designer-kit@5.3.0

## 5.2.0

### Minor Changes

- 7da1f62: **调整** 缺省品牌色从 OKLCH 色相 258 的蓝换成色相 277 的靛蓝：`--xh-color-brand-50 … 950` 每一档都换了值，主按钮、选中、焦点环、品牌字色与图表的主题单色方案随之变色。各档明度按原缺省品牌那一档的 WCAG 相对亮度反求（与 `data-brand` 预设同一做法），对比度与原来逐档相当，600 档实心底上的白字是 5.08:1。要保留原来的蓝，在主题根上写 `data-brand="indigo"`。

  **新增** 预设品牌 `indigo`（色相 258，即原缺省品牌）：`BRAND_PRESETS` 与 `BRAND_PRESET_COLORS` 多了这一项，设计器设置里的主题色色板随之多一格「靛蓝」，十种语言都已提供名字（`brandIndigo`）。

### Patch Changes

- b24f82f: **调整** 物料面板与属性面板的可折叠分组，箭头改排在分组标题前面，与手风琴的缺省结构一致；分组正文保持正文字色，不跟手风琴正文变弱。
- Updated dependencies [a7f81af]
- Updated dependencies [ffda198]
- Updated dependencies [abae9d8]
- Updated dependencies [7da1f62]
- Updated dependencies [9d7301a]
- Updated dependencies [a0ba0f9]
- Updated dependencies [0f5d1c5]
- Updated dependencies [01ff981]
- Updated dependencies [04c4601]
- Updated dependencies [be1953c]
- Updated dependencies [b6161d7]
- Updated dependencies [1295823]
- Updated dependencies [868dc0b]
- Updated dependencies [dc1ce08]
- Updated dependencies [9369cf2]
- Updated dependencies [0edd9fe]
- Updated dependencies [537ddc1]
- Updated dependencies [f922b2f]
- Updated dependencies [dba65a7]
- Updated dependencies [be56c29]
- Updated dependencies [50fab1b]
- Updated dependencies [fb9d04b]
- Updated dependencies [24211b9]
- Updated dependencies [1be2a3a]
- Updated dependencies [471b4e1]
- Updated dependencies [fc9a8dd]
- Updated dependencies [2d6d338]
- Updated dependencies [65d0dcf]
- Updated dependencies [fe951b7]
- Updated dependencies [392b78c]
- Updated dependencies [075548b]
- Updated dependencies [baef55a]
- Updated dependencies [4331267]
- Updated dependencies [f0e15af]
- Updated dependencies [eb18177]
- Updated dependencies [4b55c01]
  - @xihan-ui/core@5.2.0
  - @xihan-ui/web-components@5.2.0
  - @xihan-ui/tokens@5.2.0
  - @xihan-ui/pointer@5.2.0
  - @xihan-ui/viz@5.2.0
  - @xihan-ui/designer-kit@5.2.0

## 5.1.0

### Minor Changes

- 3acb09d: **新增** 设计器外框 `xh-designer-frame` 加 `closable` 属性：开着时菜单栏最右端（行尾一段后面）显示一颗关闭钮，按下派发 `close` 事件，怎么关、要不要先问未保存的修改由宿主定。它不进任何菜单与工具栏定制，窄屏菜单栏收成「菜单」钮时仍在右上角。外框文案新增 `close`（「关闭」），十种语言都已提供。

### Patch Changes

- af59ca2: **优化** 设计器零件更新时少做无用功，拖动、缩放、点选与改属性更跟手：
  - 属性面板刷新时，没变的字段不再重新接线，多行文本框不再反复重新量高。
  - 变换覆盖层在视口变化与拖动途中不再当场量选中工具条、尺寸徽标与覆盖层自己的位置。
  - 小地图的尺寸由观察器记下，不再每次更新都量；图形换了一份时沿用已有的节点，只改变了的。
  - 外框只换了某块区的副标题这类文字时只改那张卡片，不再反复读书写方向、重设分隔条的文案、重量菜单栏正中一段。
  - 问题面板换了一份内容相同的问题时不再整份重铺列表。
- Updated dependencies [eba48ba]
- Updated dependencies [cdca5b4]
  - @xihan-ui/core@5.1.0
  - @xihan-ui/web-components@5.1.0
  - @xihan-ui/tokens@5.1.0
  - @xihan-ui/pointer@5.1.0
  - @xihan-ui/viz@5.1.0
  - @xihan-ui/designer-kit@5.1.0

## 5.0.0

### Minor Changes

- d8f7e56: 首次发布：画布式设计器共用的界面零件，只出 Web Components（没有 Vue 与 React 版本）：设计器外框（面板停靠、浮出、收成标题条，整份布局存进设置）、属性面板、物料面板与拖放、页面结构、历史记录、问题列表、小地图、变换覆盖层与它的上下文工具条和尺寸徽标、标尺与参考线、设置对话框（含帮助、快捷键与关于）、导入字段、JSON 编辑、新手引导、命令工具栏，以及扩展登记的面板与命令。打印、流程、表单、报表四款设计器用同一套零件，名字、手势与事件一致。样式随包发 `style.css`，配无层组件皮肤时改引 `style.unlayered.css`；各语言文案在 `@xihan-ui/designer-shell/locale`，与 UI 的内建语言包一一对应。用法见文档站「设计器零件」。

### Patch Changes

- Updated dependencies [ec935e7]
- Updated dependencies [6113dc5]
- Updated dependencies [6ea41e6]
- Updated dependencies [6515808]
- Updated dependencies [2b3cd07]
- Updated dependencies [382ccc2]
- Updated dependencies [545dde0]
- Updated dependencies [e365043]
- Updated dependencies [bb0c24d]
- Updated dependencies [e36a636]
- Updated dependencies [a98cfc8]
- Updated dependencies [b9717de]
- Updated dependencies [cb8075e]
- Updated dependencies [c7beca8]
- Updated dependencies [a314107]
- Updated dependencies [3ec40d5]
- Updated dependencies [60e5d64]
- Updated dependencies [a6dc55b]
- Updated dependencies [1f470b8]
- Updated dependencies [36e4909]
- Updated dependencies [36d5662]
- Updated dependencies [b9271e0]
- Updated dependencies [1555a7d]
- Updated dependencies [04576d4]
- Updated dependencies [2420721]
- Updated dependencies [7afc700]
- Updated dependencies [12026b1]
- Updated dependencies [0597fe4]
- Updated dependencies [b2d035f]
- Updated dependencies [8e5cb14]
- Updated dependencies [b1cec7e]
- Updated dependencies [a2eff7c]
- Updated dependencies [618b354]
- Updated dependencies [6c6a669]
- Updated dependencies [2f1f032]
- Updated dependencies [88a9bfa]
- Updated dependencies [6c7b077]
- Updated dependencies [b977c24]
- Updated dependencies [e97f80a]
- Updated dependencies [26c5a1f]
- Updated dependencies [bd8c498]
- Updated dependencies [0ad19a5]
- Updated dependencies [ee8a148]
- Updated dependencies [9e56caf]
- Updated dependencies [9553398]
- Updated dependencies [2dd6d2f]
- Updated dependencies [89fa2e4]
- Updated dependencies [e5bef70]
- Updated dependencies [e76c28d]
- Updated dependencies [e19ef73]
- Updated dependencies [bbd6b5f]
- Updated dependencies [ec4e185]
- Updated dependencies [3d50922]
- Updated dependencies [08dde2d]
- Updated dependencies [5b4f88b]
- Updated dependencies [fc568ed]
- Updated dependencies [a4b5d20]
- Updated dependencies [c151baf]
- Updated dependencies [511e328]
- Updated dependencies [62d4ae9]
- Updated dependencies [9970a9a]
- Updated dependencies [3170011]
- Updated dependencies [4f9d830]
- Updated dependencies [0bece66]
- Updated dependencies [cb81c4e]
- Updated dependencies [5c060db]
- Updated dependencies [7930da9]
- Updated dependencies [af933cc]
- Updated dependencies [60799a4]
- Updated dependencies [13c4b8f]
- Updated dependencies [84deebb]
- Updated dependencies [2ea3bbb]
- Updated dependencies [92c59bd]
- Updated dependencies [84803a1]
- Updated dependencies [e520b87]
- Updated dependencies [5e80aea]
- Updated dependencies [60c220d]
- Updated dependencies [14d302a]
- Updated dependencies [1b75f7c]
- Updated dependencies [c66fd8a]
- Updated dependencies [bf1ea1e]
- Updated dependencies [39aa292]
- Updated dependencies [d8f7e56]
- Updated dependencies [4fa2ebc]
- Updated dependencies [d5c479f]
- Updated dependencies [88dafbe]
- Updated dependencies [2793cb5]
- Updated dependencies [28197ad]
- Updated dependencies [7c6e9a7]
- Updated dependencies [6be9df7]
- Updated dependencies [ef5cef2]
- Updated dependencies [baa276c]
- Updated dependencies [def27eb]
- Updated dependencies [8e8108e]
- Updated dependencies [4ad7d6b]
- Updated dependencies [d20b386]
- Updated dependencies [ec096d1]
- Updated dependencies [e9d2bf4]
- Updated dependencies [dbe1eca]
- Updated dependencies [e54c32b]
- Updated dependencies [bf3b2a8]
- Updated dependencies [33347b1]
- Updated dependencies [a757e52]
- Updated dependencies [9314205]
- Updated dependencies [ada03d6]
- Updated dependencies [22361b1]
- Updated dependencies [77cc9a8]
- Updated dependencies [2b8f101]
- Updated dependencies [1c1616d]
- Updated dependencies [25e52db]
- Updated dependencies [9703d9a]
- Updated dependencies [6cce6ce]
- Updated dependencies [17a4289]
- Updated dependencies [d00ff5c]
- Updated dependencies [30b51c4]
- Updated dependencies [375ed7a]
- Updated dependencies [0a69ead]
- Updated dependencies [630bb97]
- Updated dependencies [6c1d22f]
- Updated dependencies [fd3e5c8]
- Updated dependencies [4c6f219]
- Updated dependencies [796d008]
- Updated dependencies [3ec4dc6]
- Updated dependencies [d935a39]
- Updated dependencies [da5339b]
- Updated dependencies [ed157e6]
- Updated dependencies [f9b6e85]
- Updated dependencies [9d26754]
- Updated dependencies [e12a506]
- Updated dependencies [dd04e26]
- Updated dependencies [1ce9aa7]
- Updated dependencies [31423e6]
- Updated dependencies [408b9d8]
- Updated dependencies [723fab6]
- Updated dependencies [ac50734]
- Updated dependencies [748f1ce]
- Updated dependencies [b8b3dda]
- Updated dependencies [80fe575]
- Updated dependencies [0b8b039]
- Updated dependencies [6787c48]
- Updated dependencies [ecb4621]
- Updated dependencies [06461ff]
- Updated dependencies [a8fa190]
- Updated dependencies [0c12e4f]
- Updated dependencies [5d8cfa6]
- Updated dependencies [85f6ab9]
- Updated dependencies [6fe6f12]
- Updated dependencies [08bcd24]
- Updated dependencies [7ed2d44]
- Updated dependencies [575f1d2]
- Updated dependencies [9478019]
- Updated dependencies [6f30ab0]
- Updated dependencies [da2d2e4]
- Updated dependencies [d85a636]
- Updated dependencies [88b4d30]
- Updated dependencies [e5abcd2]
- Updated dependencies [484db91]
- Updated dependencies [b3a2af3]
- Updated dependencies [dc0ecc0]
- Updated dependencies [cf7c9a1]
- Updated dependencies [d36d4a6]
- Updated dependencies [5cc5113]
- Updated dependencies [11a9361]
- Updated dependencies [45d9408]
- Updated dependencies [bc1363d]
- Updated dependencies [8a8a943]
- Updated dependencies [0402a26]
- Updated dependencies [839c920]
- Updated dependencies [aa22aa5]
- Updated dependencies [2aeca01]
- Updated dependencies [d3c25bf]
- Updated dependencies [25af3a5]
- Updated dependencies [bff6439]
- Updated dependencies [3db90a6]
- Updated dependencies [ff4237b]
- Updated dependencies [fea11a1]
- Updated dependencies [1ac7d41]
- Updated dependencies [4642ee3]
- Updated dependencies [812ad3c]
- Updated dependencies [e1c1861]
- Updated dependencies [c45f5e2]
- Updated dependencies [a9d38e0]
- Updated dependencies [5395ec2]
- Updated dependencies [779e13f]
- Updated dependencies [d77a544]
- Updated dependencies [33c77a6]
- Updated dependencies [d4f17ae]
- Updated dependencies [c1b1ede]
- Updated dependencies [8895c58]
- Updated dependencies [545df81]
- Updated dependencies [14807fb]
- Updated dependencies [2a07e44]
- Updated dependencies [7c012a8]
- Updated dependencies [7114660]
- Updated dependencies [543b66f]
- Updated dependencies [8c15a6f]
- Updated dependencies [373a9ed]
- Updated dependencies [68f70ca]
- Updated dependencies [6164844]
- Updated dependencies [c833fbd]
- Updated dependencies [0b57758]
- Updated dependencies [266b2a9]
- Updated dependencies [cfbbbfe]
- Updated dependencies [6a5f98a]
- Updated dependencies [1e52b6e]
- Updated dependencies [bc17661]
- Updated dependencies [2b93fff]
- Updated dependencies [f28c3de]
- Updated dependencies [8ac1dee]
- Updated dependencies [9d16dd0]
- Updated dependencies [38897c7]
  - @xihan-ui/web-components@5.0.0
  - @xihan-ui/core@5.0.0
  - @xihan-ui/tokens@5.0.0
  - @xihan-ui/viz@5.0.0
  - @xihan-ui/designer-kit@5.0.0
  - @xihan-ui/pointer@5.0.0
