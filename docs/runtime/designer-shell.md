# 设计器零件

`@xihan-ui/designer-shell` 是画布式设计器共用的界面零件，只出 Web Components：属性面板、物料面板与拖放、页面结构、历史记录、问题列表、小地图、变换覆盖层、标尺与参考线、外框、设置对话框、导入字段对话框、JSON 编辑框、新手引导，以及命令工具栏与菜单栏。零件只吃数据、吐事件，文档与撤销栈始终在设计器手里。

## 它解决什么、适合谁

画布式设计器除了画布，还要一圈界面：按属性描述铺开的属性面板、能拖出物料的面板、能停靠浮出的面板布局、选中框与控制柄、标尺、设置对话框、快捷键表、工具栏与菜单栏。每款各写一套，手势、按键、名字与无障碍就会各不相同，用户在两款之间切换时要重新学。

这个包把这些界面写成一组零件，名字、手势、键盘与事件对齐；计算部分（视口、吸附、属性描述、扩展合并）来自[设计器内核](./designer-kit)。它面向**设计器作者**：写设计器元素的人，以及给设计器写扩展面板、命令、设置分区的人。在页面里只用现成设计器的，不必直接引它。

四款设计器都由它拼出界面，产品文档在各自的站点：[打印设计器](https://print.docs.xihanfun.com)、[流程设计器](https://flow.docs.xihanfun.com)、[表单设计器](https://form.docs.xihanfun.com)、[报表设计器](https://report.docs.xihanfun.com)。

| 做法 | 代价 | 适合 |
| --- | --- | --- |
| 用零件 | 只有 Web Components；版式、手势与快捷键按这套约定走；接口在实验级 | 要和四款设计器同一种手感的设计器与扩展 |
| 用通用组件自己拼 | 面板布局、控制柄、标尺、命令排列与读屏播报都要自己写 | 版式与交互和设计器差别很大的编辑器 |
| 只用通用组件 | — | 只是一个表单或一张表格，没有画布 |

这个包是本库「组件三端齐备」惯例的例外：没有 headless 契约、没有 Vue 与 React 版本，不进三端一致性套件。四款设计器都以原生 [Web Components](/concepts/web-components) 交付，这些零件只给设计器用，不是通用组件。

## 架构

<RuntimeDesignerShellLayersDiagram caption="设计器元素持有文档与历史栈，经属性把数据交给零件；零件只派发冒泡的事件，由设计器翻成编辑操作" />

- **数据向下、意图向上。** 设计器给零件的属性赋值（选中项、属性描述、视口、快照），零件按用户的操作派发 `CustomEvent`。改文档、记撤销、判断命中都在设计器里，零件不持有文档。
- **坐标只认内核的视口。** 屏幕 = 世界 × `zoom` + (`x`, `y`)，世界单位由设计器定。控制柄大小、吸附阈值、标尺厚度等固定尺寸一律按屏幕像素。
- **组合库内元素。** 零件内部用的字段、树、列表、菜单、对话框、分隔条等是库内的 Web Components，经 `defineXhElement` 按需注册，不全量注册 `@xihan-ui/web-components`；它们的键盘与读屏约定原样带进零件。
- **样式随包发。** 零件样式只消费语义令牌，不进 `@xihan-ui/styles` 的组件槽。

## 快速开始

```bash
pnpm add @xihan-ui/designer-shell @xihan-ui/designer-kit @xihan-ui/styles
```

`@xihan-ui/web-components` 是它的依赖，零件用到的库内元素随之安装。

先引样式、注册零件，再拼出外框与面板。下面是一个最小骨架：外框里放物料、画布与属性面板，物料点击加到画布中央，属性修改走历史栈。

```ts
import { createHistory } from "@xihan-ui/designer-kit";
import { defineDesignerShell } from "@xihan-ui/designer-shell";
import "@xihan-ui/styles";
import "@xihan-ui/designer-shell/style.css";

defineDesignerShell(); // 元素不在 import 时注册

const history = createHistory({ document: template, apply });
const frame = document.createElement("xh-designer-frame");
const palette = document.createElement("xh-designer-palette");
const properties = document.createElement("xh-designer-properties");
const canvas = document.createElement("div");

palette.slot = "palette";
properties.slot = "properties";
canvas.slot = "canvas";
frame.append(palette, canvas, properties);
document.body.append(frame);

palette.groups = [{ id: "basic", label: "基础", items: [{ id: "text", label: "文本", payload: { type: "text" } }] }];
palette.addEventListener("item-activate", event => addAtCenter(event.detail.payload));

properties.targets = [{ kind: "text", id: "text-1", value: element, descriptors }];
properties.addEventListener("property-change", (event) => {
  const { path, value, merge } = event.detail;
  history.execute(opsFor(path, value), { merge, mergeWithin: Infinity });
});
properties.addEventListener("property-commit", () => history.seal());
```

## 约定

### 注册

| 名称 | 说明 |
| --- | --- |
| `defineDesignerShell()` | 注册全部零件，重复调用不报错 |
| `defineDesignerShellElement(tag, ctor)` | 按需注册一个零件，连同它内部要用的库内元素；同一个类重复注册不报错，同名标签已注册了别的类时抛错 |
| `DESIGNER_SHELL_ELEMENTS` | 标签名到元素类的登记表；`DesignerShellTagMap` 是对应的类型 |
| `DESIGNER_SHELL_VERSION` | 这个包的版本号，「关于」页用 |

| 标签 | 元素类 | 用途 |
| --- | --- | --- |
| `xh-designer-properties` | `XhDesignerPropertiesElement` | 属性面板 |
| `xh-designer-issues` | `XhDesignerIssuesElement` | 问题列表 |
| `xh-designer-minimap` | `XhDesignerMinimapElement` | 小地图 |
| `xh-designer-palette` | `XhDesignerPaletteElement` | 物料面板 |
| `xh-designer-outline` | `XhDesignerOutlineElement` | 页面结构 |
| `xh-designer-history` | `XhDesignerHistoryElement` | 历史记录 |
| `xh-designer-transform` | `XhDesignerTransformElement` | 变换覆盖层 |
| `xh-designer-ruler` | `XhDesignerRulerElement` | 标尺与参考线 |
| `xh-designer-frame` | `XhDesignerFrameElement` | 外框 |
| `xh-designer-settings` | `XhDesignerSettingsElement` | 设置对话框 |
| `xh-designer-field-import` | `XhDesignerFieldImportElement` | 导入字段对话框 |
| `xh-designer-json-editor` | `XhDesignerJsonEditorElement` | JSON 编辑框 |
| `xh-designer-tour` | `XhDesignerTourElement` | 新手引导 |

### 样式

样式随包发两份，内容相同：

| 文件 | 层 | 配哪份组件皮肤 |
| --- | --- | --- |
| `@xihan-ui/designer-shell/style.css` | 在 `xihan.components` [层](/concepts/cascade-layers)里 | 有层的 `@xihan-ui/styles` |
| `@xihan-ui/designer-shell/style.unlayered.css` | 没有层壳 | 无层的 `@xihan-ui/styles/index.unlayered.css`（本站与各设计器的文档站就是这样） |

皮肤与零件样式要成对：无层规则不论特指度都压过有层规则，配无层皮肤却引 `style.css` 时，零件覆盖库内组件部件的那几条会静默失效，如 JSON 编辑框的定高与等宽字体、外框分隔条的直角。

### 结构与部件

- 元素自己生成内部结构，不要求作者写 `data-xh-part` 的 Light DOM。部件用 `data-part` 标出，供样式与测试选取；各元素的部件列在各自一节的末尾。
- 作者内容用 `slot="<名>"` 标在零件的直接子节点上，零件把它搬进对应区域。
- 自己生成的结构只用 `div`、`span`、`button` 这类没有正文排版的标签，列表靠 `role="list"` 与 `role="listitem"` 标出。宿主按标签名重置 `p`、`ul`、`li` 等的边距与列表样式，影响不到零件。
- 属性面板、外框等零件给自己生成的部件另写 `data-scope`，样式只认这个 scope：作者内容即使也用了同名部件，也不受零件样式影响。

### 属性、attribute 与事件

- 数据一律走 property（数组、对象、函数）；布尔与字符串开关另有同名的短横线 attribute，如 `empty-text` 对 `emptyText`。除另行说明的以外，attribute 只读入、不回写。
- 布尔 attribute 与库内元素同一个三态读法：`readonly="false"` 不只读，不写交给缺省。
- 每个零件都有 `readonly`：只能浏览与选择，不出编辑手势、不派发修改类事件。
- 事件一律 `CustomEvent`，冒泡并穿过 shadow 边界，名字用短横线、不带前缀；`detail` 的类型在各元素的 `Designer…EventMap` 里。

### 文案与语言

- 文案的桶名就是零件的标签名（命令另有 `xh-designer-commands` 一桶），自带英文缺省；每个元素另有 `translations` 属性，压在全局配置之上，给同一页里几款设计器各用各的说法。
- 各语言的文案在子入口 `@xihan-ui/designer-shell/locale`，与 UI 的[内建语言包](/guide/i18n#内建语言包)一一对应，导出名是 `designerShell` 加 UI 的语言包名：`designerShellZhCN`、`designerShellZhTW`、`designerShellEnUS`、`designerShellJaJP`、`designerShellKoKR`、`designerShellDeDE`、`designerShellFrFR`、`designerShellEsES`、`designerShellPtBR`、`designerShellRuRU`。各产品把同一语言的这一份并进自己的语言包，宿主只合并一份产品包。
- 子入口 `@xihan-ui/designer-shell/language` 只有 `loadDesignerLocale(language)`：按需加载这种语言的 UI 语言包与零件语言包，并成一份配置，见「设置」的「落到设计器上」。
- 主入口另导出几份英文表，给设计器在 `XhConfigController.translations` 里当缺省：`DESIGNER_COMMANDS_EN_US`、`DESIGNER_HISTORY_EN_US`、`DESIGNER_FIELD_IMPORT_EN_US`、`DESIGNER_JSON_EDITOR_EN_US`、`DESIGNER_TOUR_EN_US`。各桶的类型是 `Designer…Translations`。

## 属性面板

`<xh-designer-properties>` 按 `@xihan-ui/designer-kit/properties` 的属性描述列出字段。设计器给出被编辑的对象，面板分组、挑编辑器、派发修改，自己不写文档。

```ts
const panel = document.createElement("xh-designer-properties");
panel.targets = [{ kind: "task", id: "t1", value: node, descriptors }];
panel.groupOrder = ["basic", "rule"];
panel.addEventListener("property-change", (event) => {
  const { path, value, targets, merge } = event.detail;
  history.execute(opsFor(targets, path, value), { merge, mergeWithin: Infinity });
});
panel.addEventListener("property-commit", () => history.seal());
```

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `targets` | — | 被编辑的对象 `{ kind, id, value, descriptors }`（`DesignerPropertyTarget`）；空数组显示空状态，多个时只显示共同属性 |
| `editors` | — | 宿主编辑器表，按 `resolvePropertyEditor` 查找；查不到的内建种类用自带编辑器。`byTarget` 只在全部对象同一种类时生效 |
| `groupOrder` / `groupLabel` | — | 分组的先后与标题，标题缺省显示分组 id |
| `labelOf` / `hintOf` | — | 字段的标签与说明；标签缺省取描述的 `label`，再缺省取 `formatJsonPath(path)` |
| `optionLabel` / `unitLabel` | — | `(descriptor, option)` 给 select 选项的文案；number、sides 单位的文案，为空串时不显示后缀 |
| `dataFields` | — | `dataField` 选字段与 `filter` 列字段用的字段树（designer-kit 的 `DataField`）：描述里没写 `fields` 的都用这一份；两处都没有时 `dataField` 是输入字段路径的文本框，`filter` 没有可选的字段 |
| `errors` | — | 字段错误 `{ target, path, message }`（`DesignerPropertyError`），文字由设计器换好，`path` 相对对象；落在属性里层的错误归到它所属的那一行，见下文「错误」 |
| `heading` | `heading` | 标题下一行，如「表格 · t1」「已选中 3 个」 |
| `emptyText` | `empty-text` | 空状态文案 |
| `toggleLimit` | `toggle-limit` | select 单选且选项不超过它时改用切换按钮组；缺省不用。描述写了 `appearance: "dropdown"` 或 `"toggle"` 的不看它，绑定字段这类运行时生成的选项宜写 `dropdown` |
| `collapsible` | `collapsible` | 分组可折叠，折叠状态按分组 id 保留，换选择不重置 |
| `readonly` | `readonly` | 字段只读，不派发修改 |
| `headless` | `headless` | 放进外框的面板时写：不画自己的标题与 `heading`，由选项卡显示；页头插槽有内容时页头仍显示 |
| `translations` | — | 覆盖 `xh-designer-properties` 那一桶的文案 |

| 事件 | detail |
| --- | --- |
| `property-change` | `{ path, value, targets, merge }`：每次输入都派发，`value` 为 `undefined` 表示清除；`targets` 是这次改到的对象（`DesignerPropertyTargetRef`）；`merge` 是合并键 `property:<路径>:<种类/id,…>`，交给历史栈的 `execute` |
| `property-commit` | `{ path }`：一次编辑结束（失焦，或选择、开关、色板这类一次就完成的控件），设计器调 `seal()` 封口 |

| 方法 | 说明 |
| --- | --- |
| `focusField(path)` | 把焦点交给该属性的字段，找不到时返回 `false` |

| 插槽 | 位置 |
| --- | --- |
| `header` | 标题下方，如部位导航 |
| `footer` | 字段之后，如「删除列」 |

### 共同属性与只读

- 共同属性是每个对象都有、`path` 相同、`control` 按 JSON 相等的那些；任一对象上不显示即不显示。取值不同时字段留空，显示占位「多个值」，宿主编辑器拿到的 `value` 为 `undefined`。
- 描述的 `enabledWhen` 在任一对象上不满足时，这一行只读。
- 换选择只换数据时，同一属性、同一编辑器的字段原样复用，焦点与光标不丢。

### 一行放几条

- 数字、开关与颜色占半行，相邻两条并排：X 与 Y、宽与高、加粗与倾斜各占一行。其余占整行；描述写了 `span` 的按它。后面没有另一条半行可配时自己占满整行，显示条件变了重新配对。
- 标题在控件左边，同一组的标题列等宽、控件左右对齐；多行文字、JSON、选项表、选项树、条件树，以及没写 `data-xh-part="control"` 的宿主编辑器，标题在控件上面、占整行。条件树里一条条件占两行：字段与运算符一行，取值与删除一行。
- 说明与错误排在控件下面；没有错误时不留空行。
- 标题列按最长的标题取宽，最宽到 `--xh-designer-properties-label-max`（缺省六个字宽），再长的折行；控件列不窄过 `--xh-designer-properties-control-min`（缺省两个半控件高）。面板窄时标题先让位。

### 内建编辑器

字段用 [`<xh-field>`](/components/field) 包库内控件，标签、说明与错误接到控件的可聚焦部件上。

| 编辑方式 | 控件 | 写入 |
| --- | --- | --- |
| `text` | [`<xh-text-field>`](/components/text-field)，`multiline` 为多行；`secret` 为 [`<xh-password-input>`](/components/password-input)，缺省不显示明文，可切换显隐，浏览器不代填也不记住 | 随输入派发，失焦封口 |
| `number` | [`<xh-number-field>`](/components/number-field)，单位作后缀 | 按 `integer`、`exclusiveMin`、`min`、`max` 依次校验：不合法时就地报错、不派发，框里保留输入；失焦时越出 `min` / `max` 的值夹回端点 |
| `boolean` | [`<xh-switch>`](/components/switch) | 一次一步 |
| `select` | [`<xh-select>`](/components/select)；单选且选项不超过 `toggleLimit`、或写了 `appearance: "toggle"` 时是 [`<xh-toggle-group>`](/components/toggle-group) | 一次一步 |
| `tags` | [`<xh-tags-input>`](/components/tags-input) | 一次一步 |
| `color` | [`<xh-color-field>`](/components/color-field)，不是必填时带清空钮 | 一次一步 |
| `json` | 多行的 `<xh-text-field>` | 不能解析时就地报错、不派发 |
| `dataField` | 有字段树时是可搜索的 [`<xh-tree-select>`](/components/tree-select)，否则是文本框 | 选中写入字段路径的文字，清空即清除 |
| `sides` | 「四边相同」开关加数字框 | 见下文 |
| `format` | [`<xh-format-input>`](/components/format-input) | 随输入派发，失焦封口 |
| `filter` | [`<xh-filter-builder>`](/components/filter-builder) | 一次增删改就是一步 |
| `swatch` | [`<xh-color-swatch-picker>`](/components/color-swatch-picker)，可带颜色框与「不写值」开关钮 | 一次一步 |
| `options` | [`<xh-field-array>`](/components/field-array) 的表格排布 | 见下文 |
| `treeOptions` | [`<xh-table>`](/components/table) 的树形表 | 见下文 |

没有编辑器的编辑方式显示只读的一行：左边是标签文字，右边是编辑方式的名字（`span[data-control="unsupported"]`），不进字段接线。

**绑定字段**（`dataField`）：字段树先取描述里的 `fields`，没写时取面板的 `dataFields`。按描述的 `kinds` 与 `base` 列出起点之下的字段，同 `listDataFields`（进入对象的子字段，不进入列表的子字段）；不能选的对象是禁用的分支，没有可选后代的字段不列，分支起初都展开。字段有 `label` 时条目显示它，下面一行是字段路径。没有字段树时是文本框，写法不对时就地报错、不派发。

**四边**（`sides`）：整行 `role="group"`。「四边相同」开关加一个数字框，关掉后下面换成上、右、下、左四个（两列），每个框左边是这一边的名字、后缀是单位；四边相同时那一个框以「四边」为名。四边都按描述的数值约束校验，有边空着或违反约束时就地报错、不派发；四边全空即清除。打开开关时四边不同就按上边统一。多个对象取值不同时开关禁用，只能四边一起改。

**格式**（`format`）：种类限在描述的 `kinds`，不是必填时种类里多一项「不设格式」，选它即清除。多个对象取值不同时输入框标 `mixed`，种类显示「多个值」，选了种类就写给每个对象。

**颜色预设**（`swatch`）：整行 `role="group"`。先是色板，一项一格，格子画选项的 `color`，选中写入选项的 `value`；描述写了 `custom` 时后面另有一个颜色框，填任意颜色。取值不在选项里时显示在颜色框里，色板不选中任何一格。描述写了 `none` 时色板前另有一颗开关钮（[`<xh-toggle>`](/components/toggle)），文字就是它：取值没写时按下，按下即不写值（删掉这个键）；松开不算一种取值，等选了色板或填了颜色才松开。

**条件树**（`filter`）：字段先取描述里的 `fields`，没写时由面板的 `dataFields` 按 `listFilterFields` 列出值字段（没写 `type` 的按文本）；参数与子组层数取描述的 `parameters`、`maxDepth`，`ids` 为 true 时新建的条件与组按 `c1`、`g1` 这样取树里没用过的 id。写入即封口。多个对象取值不同时显示空树，空态写「多个值」，在上面加的条件整体写给这几个对象。

### 选项列表与选项树

**选项列表**（`options`）放在这一行的字段里，字段的标题就是表格的名字：

- 一项一行，三格依次是值、文字与禁用（描述写了 `allowDisabled: false` 时没有禁用这一列，写出的选项也不带 `disabled`）。每格是一个字段，控件以「列名 + 第几项」为名（如「第 3 项的值」）。行号、拖动、上移、下移与删除把手和下面的新增把手由字段数组铺出：按住拖动把手换位，键盘用上移、下移。
- 值与文字边输入边写入、失焦封口；勾选禁用，以及新增、删除与换序，各是一步。新增的一项只有空的 `value`，加好后焦点落到它的值上；文字为空、不禁用时不写这两个键，项上别的键（`tone`、`description`）原样留着；删掉最后一项即清除。
- 值格按描述的 `valueType` 换控件：`"string"`（缺省）是文本框；`"number"` 是数字框，写回数值，清空即去掉 `value`；`"date"` / `"datetime"` 是日期框（到日 / 到分），写回 `YYYY-MM-DD` / `YYYY-MM-DDTHH:mm`；`"boolean"` 固定 `true`、`false` 两行，值格只读、显示「是 / 否」，没有新增、删除与换序，文字与禁用照常可改，写回时两项都写、`true` 在前。
- 值与文字两列有最小宽，数字、日期与日期时间的值列不窄过字段的压缩底线（`--xh-control-min-w`）。面板放不下时表格横向滚动，行号钉在起始侧，把手随行一起滚动。
- 多个对象取值不同时没有行（`boolean` 仍是那两行），新增的一项整体写给这几个对象。

**选项树**（`treeOptions`）是树形表（声明了 `tree`，平铺的各项也报 `role="treegrid"`），单元格级导航，整行按一组控件排，表格的名字是这一行的标题：

- 一项一行，四格依次是值、文字、禁用与操作（`allowDisabled: false` 时没有禁用这一列），各行报层级与层内位次；值格按层缩进，有下一层的项带展开把手。操作列里是「加子项」与「删除」两颗钮，钉在行尾；表格下面是「新增一项」，加在顶层末尾。
- 键盘照表格的单元格导航：方向键在格子之间走，Enter 或 F2 进格内编辑，Esc 或 F2 回到格子，焦点在行上时左右键收起与展开；Alt + 上下键在同一层换序，Alt + 左右键改一层缩进；也可以按住行拖动，拖到哪一项的中段就放进那一项下面。叶子项不带 `aria-expanded`。
- 格里的控件以「列名 + 大纲号」为名（如「第 1.2 项的值」），两颗钮也按大纲号起名（「给第 1.2 项加子项」「删除第 1.2 项」）。
- 值与文字边输入边写入、失焦封口；勾选禁用，以及加子项、新增、删除与换位，各是一步。删掉一项连同它的下一层，下一层删空时不再写 `children`；项上别的键（`tone`、`description`、`hasChildren`）原样留着。
- 多个对象取值不同时没有行，新增的一项整体写给这几个对象。

两种编辑器自己不另做校验：值为空、值重复、缺了要求的文字由 designer-kit 的取值检查报（`checkProperties` 与 `findPropertyValueIssue`），设计器照常把它们交给面板的 `errors`。编辑器按路径把问题标到格上：`[i, "value"]`、`[i, "label"]`、`[i, "disabled"]` 落在那一格（选项树先按 `children` 找到那一层那一项，如 `[0, "children", 1, "value"]` 标在第 1.2 项值那一格），项上别的键与这一项本身落在它的值上；那一格的控件 `aria-invalid="true"`，错误文字显示在格子里、经 `aria-describedby` 接上。两种编辑器都写了 `nestedIssues`，只有里层问题时行下不重复。

### 宿主编辑器

`editors` 里的编辑器是 designer-kit 的 `PropertyEditor`（这里的类型名是 `DesignerPropertyEditor`）：

- 编辑器的 `setValue` 与 `commit` 也走 `property-change` 与 `property-commit`。
- 返回的 `element` 自己写了 `data-xh-part="control"` 时（库内表单控件，或原生 `input` / `select` / `textarea`），面板把它放进 `<xh-field>` 当字段的控件，标签、说明与校验状态由字段接上。
- 没写时按一组控件处理：放进 `div[data-control="custom"]`，整行 `role="group"`，标签与说明经 `aria-labelledby` / `aria-describedby` 接上，组里的控件各自给可访问名称。

### 错误

- 错误按路径段归到行：路径以某一行属性的路径开头（含相等）就属于那一行，有嵌套描述时归路径最长的那一行；按段比较，`options` 不沾 `optionsExtra` 的错误。哪一行都不沾的不显示。
- 行下的文字依次取：控件自己发现的错误、恰好落在这一行的错误；只有里层错误时显示第一条，编辑器实例写了 `nestedIssues: true` 的不显示，由编辑器自己标到子项上。
- 宿主编辑器与内建编辑器的上下文都带 `issues`：这一行的错误，路径相对这个属性，按路径排；多选时合并各对象的，同一路径只留先出现的一条。四边按 `["top"]` 这类路径把那一边的数字框标成无效（四边相同时标那一个框），文字仍在行下。

### 复合编辑器里的字段

宿主编辑器常要拼几个字段，比如四边边框的每一边有线宽、线型与颜色。`createPropertyField(options, initial)` 按一种内建编辑方式建出一行字段，控件、单位后缀、数字约束与 JSON、字段路径的就地校验、空值、「多个值」与只读，都和属性面板里的同一套。它不注册元素，先调 `defineDesignerShell()`。

```ts
import type { DesignerPropertyEditor } from "@xihan-ui/designer-shell";
import { createPropertyField } from "@xihan-ui/designer-shell";

const stroke: DesignerPropertyEditor = (initial) => {
  let context = initial;
  const current = (): Record<string, unknown> => ({ ...(context.value as Record<string, unknown> | undefined) });
  const width = createPropertyField({
    ownerDocument: document,
    control: { kind: "number", min: 0, step: 0.05, unit: "mm" },
    label: "线宽",
    setValue: value => context.setValue({ ...current(), width: value ?? 0 }),
    commit: () => context.commit(),
  }, { value: current().width as number | undefined });
  const element = document.createElement("div");
  element.append(width.element);
  return {
    element,
    update: (next) => {
      context = next;
      width.update({ value: current().width as number | undefined, readonly: next.readonly });
    },
  };
};
```

| 选项 | 说明 |
| --- | --- |
| `ownerDocument` | 建元素用的文档，必填 |
| `control` | 内建的编辑方式；别的种类抛 `TypeError` |
| `label` / `required` | 字段的标题与必填标记 |
| `span` | 放进 `createPropertyFieldGrid` 时占多宽，同描述的 `span` |
| `setValue` / `commit` | 写入新值（`undefined` 为清除）与一次编辑结束；只读时不调用 |
| `optionLabel` | `(option) => string`：select 选项的文案 |
| `unitLabel` / `dataFields` / `toggleLimit` | 同属性面板的同名属性 |
| `translations` | 压在配置文案之上；配置取字段所在位置的 `xh-designer-properties` 那一桶 |

`initial` 与 `update(state)` 都是整份状态 `PropertyFieldState`：`value`、`readonly`、`mixed`（多个值）、`label`（给了就换掉标题，如切换语言后）、`hint`（说明）、`error`（外面给的错误，控件自己发现的错误优先显示）与 `issues`（落在这个字段值里层的问题，路径相对字段的值，四边按它标出对应那一边）。返回的 `PropertyField` 是 `{ element, update }`：`element` 是一整行，控件在 `<xh-field>` 里；四边这类一组控件时整行是 `role="group"`。

几个字段用 `createPropertyFieldGrid(ownerDocument, fields)` 排成一块，排法与属性面板的一组相同：短控件两条并排，标题在左、控件对齐。它只收 `createPropertyField` 建出来的字段，别的抛 `TypeError`；返回的 `div[data-part="field-grid"]` 放进属性面板里才有样式。

```ts
import { createPropertyFieldGrid } from "@xihan-ui/designer-shell";

const element = createPropertyFieldGrid(document, [width, color, style]);
```

复合编辑器把里层的问题标到子项上（如选项表某一行的错）：读 `context.issues`，按路径分给子项，实例上写 `nestedIssues: true`，行下就不重复。读屏约定与 `<xh-field>` 一致：

- 子项控件的名字仍是子项自己的标题（「选项 3」），问题文字不并进名字。
- 问题落在子项控件可聚焦的部件上：`aria-invalid="true"`，错误文字经 `aria-describedby` 接上。子项用 `createPropertyField` 拼时把那一项的问题交给它的 `error`，字段会接好；自己铺的控件就自己写这两个属性，错误文字放在那一项旁边看得见的地方。
- 问题清掉后收回 `aria-invalid` 与描述。写了 `nestedIssues` 的编辑器必须自己显示这些问题。

```ts
import type { DesignerPropertyEditor, PropertyField } from "@xihan-ui/designer-shell";
import { createPropertyField } from "@xihan-ui/designer-shell";

const options: DesignerPropertyEditor = (initial) => {
  let context = initial;
  const element = document.createElement("div");
  let rows: PropertyField[] = [];
  const itemsOf = (): Record<string, unknown>[] => (Array.isArray(context.value) ? context.value as Record<string, unknown>[] : []);
  const render = (): void => {
    const items = itemsOf();
    if (rows.length !== items.length) {
      rows = items.map((_, index) => createPropertyField({
        ownerDocument: document,
        control: { kind: "text" },
        label: `选项 ${index + 1}`,
        // 写入时现取最新的值，不用建行那一刻的 items
        setValue: value => context.setValue(itemsOf().map((item, i) => (i === index ? { ...item, label: value } : item))),
        commit: () => context.commit(),
      }, { value: undefined }));
      element.replaceChildren(...rows.map(row => row.element));
    }
    rows.forEach((row, index) => row.update({
      value: items[index]?.label as string | undefined,
      readonly: context.readonly,
      error: context.issues.find(issue => issue.path[0] === index)?.message,
    }));
  };
  render();
  return { element, nestedIssues: true, update: (next) => { context = next; render(); } };
};
```

### 部件与文案

部件都带 `data-scope="designer-properties"`（折叠分组的 `accordion` 与宿主编辑器外面那层 `div[data-control="custom"]` 除外）：`header`、`title`、`heading`、`header-slot`、`body`、`empty`、`groups`、`footer-slot`、`accordion`、`group`、`group-label`、`group-rows`、`field-grid`、`property`（带 `data-span` 与 `data-layout`）、`property-line`、`property-label`、`property-hint`、`property-error`，以及四边的 `sides`、`sides-fields`，颜色预设的 `swatch`、`swatch-none`，选项树的 `tree-options`、`tree-option-*`。

文案键：`title`、`empty`、`mixed`、`invalidJson`、`notInteger`、`belowMinimum(min)`、`aboveMaximum(max)`、`notAboveMinimum(min)`、`invalidDataField`、`sidesLinked`、`sides`（`all`、`top`、`right`、`bottom`、`left`）、`sidesIncomplete`、`customColor`、`optionColumns`（`value`、`label`、`disabled`）、`optionCell(column, row)`、`optionBoolean`（`true`、`false`）、`optionTreeCell(column, outline)`、`optionActions`、`optionAddChild(outline)`、`optionRemove(outline)`、`optionAdd`。

## 问题列表

`<xh-designer-issues>` 列出结构问题（designer-kit 的 `SchemaIssue`）。文字由设计器换好，零件只管排列、过滤与定位。

```ts
const list = document.createElement("xh-designer-issues");
list.items = issues.map(issue => ({ issue, message: t(issue), subject: nameOf(issue.target) }));
list.addEventListener("issue-activate", event => select(event.detail.issue.target));
list.addEventListener("issue-hover", event => highlight(event.detail.issue?.target));
```

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `items` | — | `DesignerIssueItem[]`：`{ issue, message, subject?, source? }`，`subject` 是对象名，`source` 显示为来源小标签 |
| `groupBy` | `group-by` | `severity`（缺省）错误在前、警告在后；`target` 按问题所在对象分组；`none` 按传入顺序 |
| `emptyText` | `empty-text` | 没有问题时的提示 |
| `activate` | `activate` | 哪些条目能点：`target`（缺省）只有落在对象上的问题能点，设计器据此选中对象；`path` 每一条都能点，JSON 编辑框据此把光标移过去 |
| `readonly` | `readonly` | 列表没有修改类操作，只读时照常浏览与定位 |
| `headless` | `headless` | 放进外框的面板时写：不画自己的标题，由选项卡显示，列表仍以标题为名 |
| `translations` | — | 覆盖 `xh-designer-issues` 那一桶的文案 |
| `summary` | — | 只读：头部那组带计数的严重程度开关（`xh-toggle-group[data-part="filter"]`） |

| 事件 | detail |
| --- | --- |
| `issue-activate` | `{ issue, index }`：点击、Enter 或 Space；`index` 是在 `items` 里的下标 |
| `issue-hover` | `{ issue }`：指针移到条目上，不能点的条目也派发；移到组标题、空隙或移出列表时 `issue` 为 `undefined`；同一条不重复派发 |

- 头部的错误、警告两个开关带条数，过滤状态在换 `items` 后保留。
- 按对象分组时，组按对象在 `items` 里第一次出现的先后排列，组内错误在前。组标题取组内找到的第一个 `subject`，都没有时显示对象的 `id`，条目里不重复对象名。没有 `target` 的问题归在最后一组，标题取文案 `noTarget`。
- 能点的条目是按钮，上下键、Home、End 在它们之间移动焦点；不能点的条目只显示。

放进外框的面板时，可以把 `summary` 移到面板的操作区：写上 `slot="<区名>-actions"` 交给外框，零件照样更新计数与开关状态；`headless` 时头部随之收起。

```ts
issues.headless = true;
issues.summary.slot = "issues-actions";
frame.append(issues.summary);
```

部件：`header`、`title`、`filter`、`list`、`empty`、`group`、`group-label`、`group-items`、`issue`、`issue-severity`、`issue-subject`、`issue-message`、`issue-source`。

文案键：`title`、`empty`、`errors(count)`、`warnings(count)`、`severityError`、`severityWarning`、`filter`、`noTarget`。

## 小地图

`<xh-designer-minimap>` 按比例画出设计器给的图形与当前视口的范围。按下或拖动时派发 `navigate`，由设计器把视口中心移过去。

```ts
const map = document.createElement("xh-designer-minimap");
map.shapes = nodes.map(node => ({ kind: "rect", rect: node.rect }));
map.viewport = viewport;
map.canvasSize = { width: canvas.clientWidth, height: canvas.clientHeight };
map.addEventListener("navigate", event => setViewport(centerOn(viewport, event.detail.center, map.canvasSize)));
```

| 属性 | 说明 |
| --- | --- |
| `shapes` | 世界坐标的图形（`DesignerMinimapShape`）：`{ kind: "rect", rect, tone? }`（`tone` 为 `muted` 时取淡色）或 `{ kind: "path", d }` |
| `bounds` | 内容范围，缺省取全部矩形的外包；路径伸出矩形之外时由设计器给出 |
| `viewport` / `canvasSize` | 画布的视口与屏幕尺寸，两者都给时画出视口框 |
| `readonly` | 小地图只做导航，只读时照常可用；同名 attribute |

| 事件 | detail |
| --- | --- |
| `navigate` | `{ center }`：主键按下或拖动时，指针对着的世界坐标 |

- 比例把内容与视口范围一并装下，四周留 6 像素，最大不放大（比例不超过 1）；拖动期间比例与位置保持不变，松手后重新适配。
- 没有图形或算不出范围时收起（`data-empty`）。整块始终 `aria-hidden`，不进 Tab 顺序：键盘用户经画布自己的缩放与平移浏览。
- 零件只画自身的框，摆在画布的哪个角由设计器决定，通常放进外框的画布浮动件。

部件：`canvas`、`shapes`、`frame`（视口框）、`rect`（带 `data-tone`）、`path`。

## 物料面板

`<xh-designer-palette>` 按分组列出物料：每组是组名一行、下面是物料的方形小卡片，图标在上、名称在下，按面板宽度自动排成几列。点击、Enter、Space 或触屏轻点派发 `item-activate`，设计器一般把物料加到视口中央；按下拖动（触屏长按）经下文的通用拖放拖向画布。

```ts
const palette = document.createElement("xh-designer-palette");
palette.groups = [{ id: "human", label: "人工处理", items: [{ id: "approve", label: "审批", payload: { type: "approve" } }] }];
palette.addEventListener("item-activate", event => addAtCenter(event.detail.payload));
```

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `groups` | — | `DesignerPaletteGroup[]`：`{ id, label, items }`；物料 `DesignerPaletteItem` 为 `{ id, label, icon?, description?, disabled?, browseOnly?, payload?, children? }` |
| `searchable` | `searchable` | 显示搜索框，按名称与说明过滤 |
| `collapsible` | `collapsible` | 分组可折叠，折叠状态按分组 id 保留；搜索时匹配的分组一律展开 |
| `readonly` | `readonly` | 物料只能浏览，不派发 `item-activate`、不能拖出 |
| `headless` | `headless` | 放进外框的面板时写：不画自己的标题，由选项卡显示；外框的区已是这块地标，正文不再是地标，搜索框仍在 |
| `translations` | — | 覆盖 `xh-designer-palette` 那一桶的文案 |

| 事件 | detail |
| --- | --- |
| `item-activate` | `{ id, payload }` |

- `icon` 是卡片上的图标；`description` 是名称之外的一句说明：卡片上不显示，悬停提示里与名称一起显示（「名称 · 说明」），读屏作为说明念出。
- `disabled` 是用不了的物料：显示为禁用，不派发、不能拖出。`browseOnly` 是只作浏览的物料：照常显示、能用方向键走到，同样不派发、不能拖出，用于只起分组作用的上级与只供查看的下级。
- 卡片的边长不小于两倍 md 控件高（随密度变），列宽按面板宽度均分；名称只占一行，放不下就截断。
- 读屏是带组名的一组按钮。平铺的卡片共用一个 Tab 位（roving）：卡片的名字只有名称，说明另行念出。没有用 grid 角色：列数随面板宽度变，读屏念「第几行第几列」没有意义。
- 左右键按排列的先后走（从右往左书写时对调），上下键走到上一行、下一行里与当前卡片对得最齐的那张，跨组也是；Home、End 到第一张、最后一张。禁用的物料也能停留。
- 搜索时平铺的组只留命中的卡片；一张都没命中的组整组不显示。
- 从物料拖出时的载荷是 `{ source: "palette", id, payload }`（`DesignerPaletteDragPayload`）。
- 扩展往面板里加的分组经物料来源接进来，见「扩展与二次开发」的「物料来源」。

### 带下级的物料

一组里有物料写了 `children`（空数组也算）时，这一组用 [`<xh-tree>`](/components/tree) 一行一个地显示，不排成卡片：层级与展开收起要靠缩进与箭头读出来，字段名通常也比卡片放得下的长。没有下级的组照样是卡片；想让它也一行一个（如单独放一块的字段面板），组上写 `layout: "list"`。面板里只有这一组、标题已经说清时，写 `labelHidden: true` 藏起组名，读屏照样念得到。

```ts
palette.groups = [{
  id: "fields",
  label: "字段",
  items: [
    { id: "no", label: "单号", description: "no", payload: { field: "no" } },
    { id: "items", label: "明细", description: "items", payload: { list: "items" }, children: [
      { id: "items.qty", label: "数量", browseOnly: true },
    ] },
  ],
}];
```

- 每一组树是一个 Tab 停靠点，上下键在看得见的物料间移动，右键展开、左键收起，Enter 与 Space 激活；层级、展开态与禁用报给读屏。`description` 在行里作副文本显示。
- 带下级的物料缺省收起，展开状态按物料 id 保留，换了 `groups` 仍在。搜索时只展开命中物料的上级；搜索期间的展开收起不记，清空后回到原来的展开状态。
- 点选与确认键只派发 `item-activate`，树上不留选中的痕迹；按在展开箭头上只展开、收起，不起拖。
- 上级与下级都能激活、拖出，不需要的写 `browseOnly` 或 `disabled`。

部件：`header`、`title`、`search`、`body`、`empty`、`accordion`、`group`、`group-label`、`group-items`、`group-tree`、`item`（带 `data-id`，只作浏览的带 `data-browse-only`）、`item-icon`、`item-label`、`item-separator`、`item-description`、`item-tip`。

文案键：`title`、`search`、`noMatches`、`empty`。

## 通用拖放

物料面板之外的拖动源（如字段树）也用这两个函数。坐标一律是浏览器视口坐标，设计器自己换算成世界坐标。

```ts
import { registerDropTarget, startDrag } from "@xihan-ui/designer-shell";

const unregister = registerDropTarget(canvas, {
  over: (point, payload) => ({ accept: payload.source === "palette", ghost: "hide" }),
  drop: (point, payload) => addAt(clientToWorld(point), payload.payload),
  leave: () => clearDropPreview(),
});
canvas.addEventListener("pan-request", event => setViewport(panBy(viewport, -event.detail.dx, -event.detail.dy)));

field.addEventListener("pointerdown", event => startDrag(event, { payload: { source: "field", path } }));
```

| 函数 | 说明 |
| --- | --- |
| `startDrag(event, { payload, source?, preview?, onEnd? })` | 从一次指针按下开始拖动，返回 `DragSession`：`{ active, cancel }`。`source` 缺省为事件的 `currentTarget`。`preview` 缺省为拖动源缩到 0.8 倍的副本，按下处保持在指针下；自己给的预览左上角对着指针；给 `null` 不显示。`onEnd` 收到 `{ dragged, dropped }`，拖过之后可借它吞掉随后的点击 |
| `registerDropTarget(element, { over, drop, leave? })` | 把元素登记为放置目标，返回取消登记的函数；同一个元素再登记就换掉原来的处理函数。`over(point, payload)` 答复 `DropOver`：`{ accept, ghost? }`，`accept` 为真且 `ghost` 为 `hide` 时藏起预览、由目标自己画落点；`leave` 在指针离开、取消或在不接受处松手时调用 |

- 鼠标与笔移动超过 5 像素才开始拖；触屏长按 500 毫秒开始拖，长按前先移动即视为滚动，开始拖之后不再滚动页面。
- 命中取指针下最内层的放置目标，预览（`body` 上的 `div[data-xh-designer-drag-preview]`）不挡命中。
- 贴着接受的目标边缘 48 像素内时，逐帧在目标上派发 `pan-request`（`PanRequestDetail`：`{ dx, dy }`）：视口要朝哪个方向看过去多少屏幕像素，越贴边越快、每帧至多 12 像素，贴右边缘时 `dx` 为正；某一向不超过 96 像素的目标在那一向不平移。每次派发之后、以及松手放下之前都再问一次 `over`。
- 开始拖之后按 Esc、指针离开窗口或系统取消指针（`pointercancel`）、在不接受处松手，都是取消。

## 页面结构

`<xh-designer-outline>` 按树列出模板里的内容（容器、分组与元素），像图层面板一样定位、删除与挪动。零件只吃节点、吐事件：选中、在画布上标出、删除与挪动都由设计器翻成自己的操作。

```ts
const outline = document.createElement("xh-designer-outline");
outline.nodes = [
  { id: "name", label: "姓名", description: "name" },
  { id: "grid", label: "栅格", children: [
    { id: "col-1", label: "第 1 列", movable: false, deletable: false, children: [{ id: "phone", label: "手机号" }] },
  ] },
];
outline.selection = designer.getSelection().nodes;
outline.allowMove = move => canMove(move);
outline.addEventListener("node-select", event => designer.select({ nodes: event.detail.ids }));
outline.addEventListener("node-highlight", event => markOnCanvas(event.detail.id));
```

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `nodes` | — | `DesignerOutlineNode[]`，见下表 |
| `selection` | — | 选中的行 id，受控、可以多个：在树上改选中只派发 `node-select`，等设计器换上新值。从外面换的（不是照着 `node-select` 写回的）把新选上的第一行滚进可见区，被收起的上级跟着展开，按住 Shift 点击也从新选上的最后一行连起 |
| `allowMove` | — | `(move) => boolean`，一次挪动许不许；不给就不能拖。`movable` 为 false 的行先被拦下，不问它 |
| `searchable` | `searchable` | 显示搜索框，按名字与副文本过滤；过滤时分支全部展开，不能拖 |
| `readonly` | `readonly` | 能选、能标出，不能删、不能挪 |
| `headless` | `headless` | 放进外框的面板时写：不画自己的标题，由选项卡显示；标题仍给树命名 |
| `translations` | — | 覆盖 `xh-designer-outline` 那一桶的文案 |

| 节点字段 | 说明 |
| --- | --- |
| `id` / `label` / `description` / `icon` | 行的 id、名字、副文本与图标 |
| `children` | 是数组就是分支（空数组也能放进东西），没有就是叶子 |
| `expanded` | 分支缺省展开；为 false 的第一次出现时先收起，之后随用户展开收起 |
| `selectable` | 为 false 的行只作分组，点了只展开、收起 |
| `movable` | 为 false 的行自己不能挪（拖不起来，Alt + 方向键也挪不动），仍能当落点；区域、页、页眉页脚这类行就这样写 |
| `deletable` | 为 false 的行没有删除钮，Delete 不删它 |

| 事件 | detail |
| --- | --- |
| `node-select` | `{ ids }`：用户在树上改了选中，`ids` 是整份新的选中，可能为空 |
| `node-highlight` | `{ id }`：要标出的行变了，悬停的行优先，其次焦点所在的行；都没有时为 `null`；同一行不重复派发 |
| `node-delete` | `{ ids }`：按了删除钮或 Delete / Backspace |
| `node-move` | `{ id, parent, index }`（`DesignerOutlineMove`）：拖动或 Alt + 方向键挪了一行，已经过 `allowMove` 判定；`parent` 为 `null` 即顶层，`index` 已按先摘后插修正 |

- 树用 [`<xh-tree>`](/components/tree)，键盘与读屏照它的约定：整棵树一个 Tab 位，上下键走行，右键展开、左键收起，Enter 与 Space 选中，连打检索。多选照文件管理器（树的 `selection-mode="extended"`）：点击换成这一行，按住 Ctrl（macOS 为 ⌘）点击或按 Ctrl / ⌘ + Space 加选与取消，按住 Shift 点击从锚点选一段，一段里夹着的分组行不算。Alt + 上下键在同一层挪一位，Alt + 左右键改一层缩进，挪动的结果由树的播报区念出。
- 删除：不带修饰键的 Delete 或 Backspace 删焦点所在的一行；焦点在选中的行上时，删全部可删的选中项。行尾的删除钮只删它那一行，悬停或键盘焦点在这一行时出现（粗指针设备常显），只接指针、对读屏隐藏、不占 Tab 位，按下不夺焦点；可及名取 `remove(名字)`。
- 过滤后的节点、`readonly` 或删除钮的文案变了时整棵树重新铺，焦点原在树里的回到同一 id 的行上。

部件：`header`、`title`、`search`、`body`、`empty`、`tree`、`node-icon`、`delete-trigger`。

文案键：`title`、`help`（面板的帮助）、`search`、`noMatches`、`empty`、`remove(label)`。

### 页面结构面板

各款不必自己接零件的事件：写一个适配器交给 `createOutlinePanel(adapter, options?)`，得到一块面板（`DesignerPanel`），放进内置扩展的 `panels`。

```ts
import { createOutlinePanel } from "@xihan-ui/designer-shell";
import { ListTreeIcon } from "@xihan-ui/icons";

const outline = createOutlinePanel<MyContext>({
  nodes: context => toOutlineNodes(context.designer.schema),
  selection: context => context.designer.getSelection(),
  select: (context, ids) => context.designer.select(ids),
  highlight: (context, id) => context.designer.highlight(id),
  remove: (context, ids) => context.designer.remove(ids),
  canMove: (context, move) => context.designer.canMoveTo(move),
  move: (context, move) => context.designer.moveTo(move),
}, { region: { icon: ListTreeIcon }, readonly: context => context.designer.readonly });

const builtin = { id: "my-designer", panels: [outline] };
```

| 适配器（`DesignerOutlineAdapter`） | 说明 |
| --- | --- |
| `nodes(context)` | 整棵树，每次刷新都会再取；同一份文档要给出稳定的 id |
| `selection(context)` | 画布上当前选中的行 id |
| `select(context, ids)` | 换成这些行：`ids` 是整份新的选中，空数组为全部取消；新选上的行里至少把一个滚进画布的可见区（必要时切页、切页签、展开折叠项）。选择分种类、不能混选的设计器按新选上的那一行取舍 |
| `highlight(context, id)` | 在画布上标出这一行对应的东西，`null` 撤掉；不改选择、不滚动 |
| `remove(context, ids)` | 删除这些行，通常是先选中再走设计器自己的删除 |
| `canMove(context, move)`、`move(context, move)` | 一次挪动许不许、执行挪动（记为一步撤销）；两个要么都给，要么都不给，只给一个时 `createOutlinePanel` 抛 `TypeError` |

| 选项（`DesignerOutlinePanelOptions`） | 说明 |
| --- | --- |
| `region` | 面板登记里要换的项（标题与帮助以外的，如 `position`、`icon`、`defaultHidden`）；缺省区名 `outline`、停在左栏 |
| `searchable` | 显示搜索框，缺省 `true` |
| `readonly(context)` | 返回 `true` 时只读：能选、能标出，不能删、不能挪 |
| `translations()` | 这块面板自己的文案，压在零件文案之上：标题、帮助与零件里的搜索框、空状态都用它；读的时候现取。同一页面放几款设计器时，各款经它换掉自己那块的说法 |

- 面板的标题与帮助取 `xh-designer-outline` 的 `title`、`help`（给了 `translations` 时它压在上面），读的时候按全局配置现取：设计器每次把区交给外框时跟着语言变。
- 每次 `update(context)` 重取树与选中的行，按 JSON 比对，内容没变时不重设，树的展开与焦点不受影响；只是 `translations` 里函数式的文案变了不算变。树上的事件转给适配器，用的是最近一次刷新的上下文。
- 同一行不重复调 `highlight`；面板撤掉时撤掉标出。
- 一个面板对象可以放进各款共用的内置扩展：每个设计器实例各建一份零件，互不相干。

## 历史记录

`<xh-designer-history>` 按先后列出撤销栈里的每一步，标出当前位置；选一行就跳回那一步。零件只吃 designer-kit 历史的快照、吐事件，跳转与清空都由设计器调历史栈。

```ts
import { snapshotHistory } from "@xihan-ui/designer-kit";

const panel = document.createElement("xh-designer-history");
const refresh = () => (panel.snapshot = snapshotHistory(editor.history));
editor.history.subscribe(refresh); // 换语言时也调一次：说明按当时的语言取成字符串
panel.addEventListener("history-go", event => editor.history.goTo(event.detail.position));
panel.addEventListener("history-clear", () => runCommand(commands, "clear-history", context));
```

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `snapshot` | — | designer-kit 的 `snapshotHistory(history)`：`{ entries, position, origin, truncated, originSaved }`。历史变了、换了语言都重交一份 |
| `announce` | — | `(message) => void`，读屏播报：从这里选一行、跳到了目标且走了至少一步后礼貌级地读一句「跳到哪一步、走了几步」；不给就不播 |
| `readonly` | `readonly` | 能浏览，不能跳转，清空钮禁用 |
| `headless` | `headless` | 放进外框的面板时写：不画自己的标题与清空钮，标题由选项卡显示；标题仍给列表命名 |
| `translations` | — | 覆盖 `xh-designer-history` 那一桶的文案 |

| 事件 | detail |
| --- | --- |
| `history-go` | `{ position }`：用户选了起点或某一步，`position` 是快照里的 `origin` 或那一步的 `position`；只读或选的就是当前位置时不派发 |
| `history-clear` | `{}`：用户按了头部的清空钮；设计器转给 `clear-history` 命令，先确认再清空 |

- 第一行是起点：打开、重新载入或清空之后的状态，写「打开时」；起点之前有被步数上限丢掉的步骤时写「更早的步骤已丢弃」。其后按先后列出各步，最新的在最下面；没写说明的一步写「编辑」，已撤销的一步字色减淡、副文本写「已撤销」，保存点那一行副文本写「已保存」。行上写 `data-history`：`origin`、`done` 或 `undone`。
- 列表用 [`<xh-listbox>`](/components/listbox)，单选，选中的就是当前位置：整张列表一个 Tab 位，上下键与 Home、End 只移焦点、不跳转，Enter 与 Space 跳到焦点那一行，点一行同样跳。选中受控：选了一行只派发 `history-go`，列表仍选在当前位置，等设计器交来新快照。
- 头部的清空钮在列表之前占一个 Tab 位；没有步骤或只读时禁用。
- 快照换了时按位置号复用行，只改文字与状态，焦点所在的行不被换掉；当前位置变了就把它滚进可见区。

部件：`header`、`title`、`clear-trigger`、`body`、`list`、`empty`。

文案键：`title`、`help`、`origin`、`originTruncated`、`untitled`、`undone`、`saved`、`empty`、`clear`，清空确认框的 `clearConfirmTitle`、`clearConfirmContent`、`clearConfirmOk`，播报的 `announceUndo(label)`、`announceRedo(label)`、`announceJump(label, steps)`、`announceCleared`。

撤销、重做与清空历史三条命令由 `designerHistoryCommands` 给出，见「命令与菜单栏」。

### 历史记录面板

写一个适配器交给 `createHistoryPanel(adapter, options?)`，得到一块面板，放进内置扩展的 `panels`：

```ts
import { createHistoryPanel, createPanelHost, designerHistoryCommands } from "@xihan-ui/designer-shell";
import { HistoryIcon } from "@xihan-ui/icons";

const history = createHistoryPanel<MyContext>({
  snapshot: context => context.designer.historyState,
  goTo: (context, position) => context.designer.goToHistory(position),
  announce: (context, message) => context.frame?.announce(message),
}, { region: { icon: HistoryIcon }, readonly: context => context.designer.readonly });

const builtin = { id: "my-designer", commands: [...designerHistoryCommands(historyOptions)], panels: [history] };
const host = createPanelHost(frame, { commands: () => commandTable });
```

| 适配器（`DesignerHistoryAdapter`） | 说明 |
| --- | --- |
| `snapshot(context)` | 此刻的快照，说明已按此刻的语言取成字符串（`snapshotHistory`）；每次刷新都会再取 |
| `goTo(context, position)` | 跳到某一步或起点；只读、预览这类不许改的状态由各款自己挡住 |
| `announce(context, message)` | 读屏播报，通常交给外框的 `announce`；不给就不播 |

| 选项（`DesignerHistoryPanelOptions`） | 说明 |
| --- | --- |
| `region` | 面板登记里要换的项；缺省是 `{ name: "history", position: "end", defaultHidden: true }`，标题与帮助取零件文案 |
| `readonly(context)` | 返回 `true` 时只读：只能看，不能跳 |

- 缺省隐藏，从「面板」菜单打开；登记在右栏的内置面板之后，打开后在属性下面。外壳不依赖图标包，图标由各款经 `region.icon` 给。
- 面板的操作区是清空历史：面板登记了 `headerCommands: ["clear-history"]`，设计器的命令表里要有这条命令（`designerHistoryCommands`），`createPanelHost` 要给 `commands` 才铺得出来。零件是 headless 的，不画自己的清空钮。
- 每次 `update(context)` 重取快照，内容没变时不重设；用的都是最近一次刷新的上下文。清空、保存这类不改文档的变化也要刷新面板。
- 一个面板对象可以放进各款共用的内置扩展：每个设计器实例各建一份零件，互不相干。

## 变换覆盖层

`<xh-designer-transform>` 叠在画布上方，画选中框、控制柄、旋转柄、对齐线、贯穿画布的虚线、框选框、悬停框与尺寸徽标，并跑移动、缩放、旋转与框选的手势。命中判断归设计器：设计器在选中项上按下后调 `startMove`，在空白处按下后调 `startMarquee`；控制柄由覆盖层自己接。覆盖层盖满画布、左上角就是视口的屏幕原点，除控制柄、上下文工具条与可改的尺寸徽标外不挡指针。

```ts
const overlay = document.createElement("xh-designer-transform");
canvas.append(overlay);
overlay.viewport = viewport;
overlay.items = selection.map(node => ({ id: node.id, rect: node.rect, rotatable: false }));
overlay.getSnap = () => ({ targets: others.map(node => node.rect), lines: guides, grid: 8 });
canvas.addEventListener("pointerdown", (event) => {
  const hit = hitTest(clientToWorld(event), rects);
  if (hit >= 0)
    overlay.startMove(event);
  else
    overlay.startMarquee(event, { additive: event.shiftKey });
});
overlay.addEventListener("transform", (event) => {
  const { phase, rects, copy } = event.detail;
  if (phase === "start")
    history.begin("移动");
  else if (phase === "move")
    history.execute(moveOps(rects, copy));
  else if (phase === "end")
    history.commit();
  else
    history.rollback();
});
```

<RuntimeDesignerShellMoveFlowDiagram caption="一次拖动：覆盖层跑手势、算吸附与参考线，设计器把每一帧换成编辑操作，整段收进一个事务" />

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `viewport` | — | 画布的视口，缺省 `{ x: 0, y: 0, zoom: 1 }` |
| `items` | — | 选中项 `DesignerTransformItem`：`{ id, rect, handles?, rotatable?, keepAspect?, minSize? }`。`handles` 缺省 `true` 为八向，`false` 不能缩放，数组为只给这些方向；`rotatable` 缺省不显示旋转柄；`keepAspect` 为总是等比；`minSize` 是缩放的下限 |
| `hover` | — | 悬停框，世界坐标 |
| `getSnap` | — | `(kind) => DesignerSnapOptions`：`kind` 为 `move` 或 `resize`，在手势开始（调 `startMove` 或按下控制柄）时取一次，交给 `snapRect`；`threshold` 不给时取 6 屏幕像素除以 `zoom` |
| `measure` | `measure` | 尺寸徽标何时显示（`DesignerMeasureMode`）：`gesture`（缺省）只在拖动、缩放、旋转中只读显示；`selection` 选中即常驻，单选能缩放时可以直接改宽高，见下文「尺寸徽标」 |
| `measureOptions` | — | 徽标的单位、换算、精度与步长（`DesignerMeasureOptions`）：`{ unit?, displayUnit?, convert?, unitLabel?, fractionDigits?, step?, largeStep? }`；不给不显示徽标 |
| `edgeLines` | `edge-lines` | 贯穿画布的虚线何时画（`DesignerEdgeLineMode`）：`none`（缺省）不画，`gesture` 只在移动、缩放、旋转中画，`selection` 有选中就画，见下文「贯穿画布的虚线」 |
| `rotateStep` | `rotate-step` | 按住 Shift 旋转时吸附的角度，缺省 15；须为有限的正数，否则赋值后的那次更新抛 `RangeError` |
| `readonly` | `readonly` | 不画控制柄，`startMove` 不起作用，徽标只显示不能改；框选照常 |
| `translations` | — | 覆盖 `xh-designer-transform` 那一桶的文案 |

| 方法 | 说明 |
| --- | --- |
| `startMove(event, { copy? })` | 越过激活距离后移动全部选中项 |
| `startMarquee(event, { additive? })` | 越过激活距离后开始框选 |
| `cancel()` | 取消进行中的手势：移动、缩放、旋转以 `phase: "cancel"` 派发 `transform`，框选以 `phase: "cancel"` 派发 `marquee`；还没越过激活距离时什么都不派发 |
| `focusToolbar()` | 把焦点交给上下文工具条：先交给工具条里 roving 的当前条目，没有就交给第一个能聚焦的；工具条没显示时什么都不做。返回是否交了 |
| `focusMeasure()` | 把焦点交给尺寸徽标里第一个能改的数字框；徽标没显示数字框时什么都不做。返回是否交了 |

| 事件 | detail |
| --- | --- |
| `transform` | `{ phase, kind, rects, guides, copy? }`：`phase`（`DesignerGesturePhase`）为 `start`、`move`、`end`、`cancel`；`kind`（`DesignerTransformKind`）为 `move`、`resize`、`rotate`；`rects` 是 id 到新矩形的 `ReadonlyMap`，`cancel` 时为开始时的矩形；`guides` 是吸附后的参考线，只在移动时有内容；`copy` 只在移动时有 |
| `marquee` | `{ phase, rect, mode, additive }`：`rect` 是世界坐标的选框，`mode` 自左向右拖为 `contain`、反向为 `intersect`，交给 `selectInMarquee` |
| `pan-request` | `{ dx, dy }`：移动、缩放、旋转或框选时指针贴着覆盖层边缘 48 像素内，逐帧派发，每帧至多 12 像素，含义与通用拖放相同 |
| `measure-change` | `{ id, rect, axis, source }`（`DesignerMeasureChangeDetail`）：用户在徽标里改了宽或高。`rect` 是改后的模型矩形，左上角不动；`axis` 为 `width` 或 `height`；`source` 为 `step`（加减钮、方向键）或 `input`（输入后确认）。设计器按自己的编辑命令改模型、记撤销，再更新 `items` |

- 修饰键：缩放时 Shift 等比、Alt 以中心为基准；旋转时 Shift 按 `rotateStep` 吸附；移动时 Shift 锁定水平或竖直（锁住的那一向不吸附）、Alt 为复制。修饰键在拖动中按下也算。Esc 取消；`pointercancel`、元素离开文档、开始下一个手势也都取消进行中的那一个。
- 设计器在 `move` 阶段是只看预览还是执行事务自行决定；手势进行中覆盖层按自己算出的矩形画框，不等 `items` 更新。
- 单选按该项的能力出控制柄。多选画各自的细框与整体包围框，可以整体移动；每一项都能八向缩放时，包围框上出八个控制柄（不出旋转柄），拖动按包围框等比缩放全部选中项：位置与尺寸乘同一比例，旋转角不变，Alt 以中心为基准，任一项缩到 `minSize` 即停，`rects` 带全部选中项。
- 缩放时只吸附被拖动的那条边；单选时旋转过的矩形缩放时不吸附。
- 控制柄是固定的屏幕尺寸，按旋转后的方向画，指针形状随角度换（写在控制柄的 `data-cursor` 上）；旋转柄在上边中点外 24 像素；粗指针设备放大命中区。
- 越过激活距离后宿主元素写上 `data-gesture`（`move`、`resize`、`rotate` 或 `marquee`），松手或取消后去掉。
- 画的框、线、控制柄与只读显示的徽标都是 `aria-hidden`；上下文工具条与带数字框的徽标不是。
- 覆盖层第一次渲染时清掉自己的子节点，只留 `slot="toolbar"` 的那一个。

### 上下文工具条

写 `slot="toolbar"` 的子节点是选中时浮在选中框上的一条工具条，内容由各款放，通常是一条横排的命令工具栏：各款按当前选中算出主体（如 `element`、`text`、`node`、`multiple`），用 `arrangeCommands("selection:<主体>", …)` 排出分组，宿主经 `commandLayout` 改排列，扩展登记命令时在 `placement` 里写 `selection:<主体>` 就会出现在这里。

- 位置：在选中框（多选时是整体包围框）上方居中、隔 8 像素，有旋转柄时让开它；上方放不下时翻到下方，尺寸徽标显示着就排在徽标下面；左右夹在覆盖层里。落在哪一侧写在部件的 `data-placement` 上（`top` 或 `bottom`）。
- 宽度：最宽到覆盖层的宽减去两侧间距。里面放的是带「更多」的命令工具栏时，画布窄得放不下，多的钮收进「更多」，工具条不伸出画布；画布或工具条的大小变了随即重排。
- 显示：有选中才显示；只读、手势进行中或没有内容时收起，松手后再出现。工具条跟着画布裁剪，不进浮层。
- 外观：实体底、描边与一层柔和投影，接指针。
- 键盘：各款在画布的 keydown 里认 Alt+F10，调 `focusToolbar()` 把焦点交过去；在工具条里按 Esc，焦点回到交之前的位置。

```ts
const format = document.createElement("xh-toolbar");
format.slot = "toolbar";
overlay.append(format);
canvas.addEventListener("keydown", (event) => {
  if (event.altKey && event.key === "F10" && overlay.focusToolbar())
    event.preventDefault();
});
```

### 贯穿画布的虚线

`edgeLines` 为 `gesture` 或 `selection` 时，沿选中框（多选是整体包围框，旋转过的按旋转后的外接框）的左、右、上、下四边各画一条虚线，从覆盖层的一端贯穿到另一端，用来和远处的元素、标尺比对位置。

- 给了 `measureOptions` 时，左边那条的顶端写横坐标、上边那条的左端写纵坐标，单位与精度同尺寸徽标；靠近画布左缘、上缘时写到线的另一侧。给了 `convert` 的只画线：它换算的是长度，不是位置。
- 移动、缩放、旋转中虚线是全色，平时淡一档；框选时不画。
- 虚线与对齐线各管各的：对齐线只在吸附上时出现，画到被对齐的元素为止。

```ts
overlay.edgeLines = "selection";
overlay.measureOptions = { unit: "mm" };
```

### 尺寸徽标

给了 `measureOptions` 时，选中框（多选时是整体包围框）底边下方 8 像素处居中有一块尺寸徽标，左右夹在覆盖层里；下边不夹，元素贴着画布底边时徽标会被裁掉。

- `measure` 为 `gesture`（缺省）：只在拖动、缩放、旋转中显示实时尺寸，只读。
- `measure` 为 `selection`：选中即常驻。单选、不是只读、这一项能缩放时，宽、高各一个数字框（[`<xh-number-field>`](/components/number-field)，带加减钮），整块接指针；多选时写整体包围框的尺寸，`handles: false` 的项与只读时写元素自己的宽高，都只读。手势进行中只读显示实时尺寸，松手回到数字框。只给了某些方向的控制柄时，只有能缩放的那一边可以改。
- 单位：`unit` 是模型坐标的长度单位，`displayUnit`（缺省同 `unit`）是显示单位，数值按 designer-kit 的 `convertLength` 换算、`formatLength` 按 locale 写出，最多 `fractionDigits`（缺省 1）位小数；单位文字缺省取显示单位的符号。不是长度的设计器不给 `unit`，徽标直接显示模型数值，单位文字写在 `unitLabel` 里。单选写元素自己的宽高，不是旋转后的外接框。
- 逐轴换算：模型坐标与显示值不是同一种长度、两轴换算还不一样时（如按格计的看板），给 `convert: { toDisplay(value, axis), toModel(value, axis) }`（`DesignerMeasureConvert`）。给了它，数值只按它换算，`unit`、`displayUnit` 只用来取缺省的单位文字；显示、步进、取整与 `minSize` 的下限都在显示值上算，交出的 `rect` 按 `toModel` 换回模型。
- 单位文字随语言：`unitLabel` 由设计器按自己的语言包给，换了语言重交一份 `measureOptions`，徽标跟着刷新。
- 改值：加减钮、上下方向键按 `step`（缺省 1），Shift 加上下方向键与 PageUp / PageDown 按 `largeStep`（缺省 10），马上派发 `measure-change`；Home 跳到下限。输入数字后按 Enter 或离开数字框才派发，输入途中不派发，Esc 放弃输入。新值按精度取整、不小于 `minSize`；`keepAspect` 的项改一边，另一边按比例跟着变（跟着变的那一边不再取整与夹限）；值没变不派发。覆盖层不改 `items`，由设计器改完模型后更新。
- 键盘：工具条在徽标之前，Alt+F10 交给工具条后，在工具条里按 Tab 接着进到徽标的数字框；没有工具条时各款可以让 Alt+F10 改调 `focusMeasure()`。在徽标里按 Esc，焦点回到交之前的位置。徽标里的按键与按下不冒泡到画布，打字时的 Delete 不会删掉元素。
- 外观：带数字框时与上下文工具条同一种实体面，数字框按内容定宽；只读显示时是一枚品牌色的小标签。

```ts
overlay.measure = "selection";
overlay.measureOptions = { unit: "mm", fractionDigits: 1, step: 1, largeStep: 10 };
overlay.addEventListener("measure-change", (event) => {
  const { id, rect } = event.detail;
  resize(id, rect);
});
```

按格计的看板：模型是画布像素，列距、行距各含一道间隙。

```ts
const pitch = { width: metrics.column, height: metrics.row };
const gap = { width: metrics.columnGap, height: metrics.rowGap };
overlay.measureOptions = {
  convert: {
    toDisplay: (value, axis) => (value + gap[axis]) / pitch[axis],
    toModel: (value, axis) => value * pitch[axis] - gap[axis],
  },
  unitLabel: t.cells, // 设计器自己的文案，换语言时重交
  fractionDigits: 0,
};
```

部件：`edge-lines`、`edge-line` 与 `edge-label`（都带 `data-axis`）、`hover`、`frames`、`frame`、`bounds`、`guides`、`guide`（带 `data-axis`）、`marquee`、`handle`（带 `data-handle` 与 `data-cursor`）、`toolbar`（带 `data-placement`）、`measure`（可改时带 `data-editable`）、`measure-field`、`measure-separator`、`measure-unit`。这些部件不带 `data-scope`。

文案键：`measure`（徽标这一组的名字）、`width`、`height`（两个数字框的名字）、`measureText(width, height, unit)`（只读显示的整句）。

## 标尺与参考线

`<xh-designer-ruler>` 包住画布：上、左两条标尺，左上角角块，中间是作者内容，画布上方一层参考线。不带 `slot` 的子节点进画布区，`slot="corner"` 的进角块。画布区左上角就是视口的屏幕原点，覆盖层等放在画布区里即可对齐。画布区是只有一格的网格：子节点不写尺寸也撑满整块，多个子节点叠在同一块上。

```ts
const ruler = document.createElement("xh-designer-ruler");
ruler.append(canvasContent);
ruler.viewport = viewport;
ruler.unitSize = 1;
ruler.guides = page.guides;
ruler.snap = (axis, value) => snapToGrid(value, 1);
ruler.addEventListener("guides-change", event => setGuides(event.detail.guides));
```

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `viewport` | — | 画布的视口 |
| `unitSize` | `unit-size` | 一个刻度单位等于多少世界单位，缺省 1；刻度、拖动时显示的数值与参考线的名称都按刻度单位写 |
| `guides` | — | `DesignerGuides`：`{ x, y }`，竖向（x 等于定值）与横向参考线的位置，世界单位；受控，零件不自己改 |
| `highlight` | — | 在两条标尺上画淡底的范围，世界坐标，如选中项的包围框 |
| `format` | — | `(value) => string`：刻度与参考线数值的文字，入参是刻度单位；缺省在主刻度间隔不小于 1 时写整数，否则写 `-floor(log10(间隔))` 位小数 |
| `snap` | — | `(axis, value) => number`：拖动参考线时的吸附，入参与返回值都是世界单位 |
| `readonly` | `readonly` | 照常显示参考线，不能新建、挪动或删除，Delete 与 Esc 不起作用 |
| `translations` | — | 覆盖 `xh-designer-ruler` 那一桶的文案 |

| 事件 | detail |
| --- | --- |
| `guides-change` | `{ guides, change }`：`guides` 是改后的整组参考线，`change`（`DesignerGuideChange`）为 `{ type, axis, index }`，`type` 为 `add`、`move`、`remove`，`axis`（`DesignerGuideAxis`）为 `x` 或 `y`，新增的 `index` 在末尾 |

- 从上标尺拖进画布新建横向参考线，从左标尺拖出竖向参考线；松手时不在画布区内即取消。
- 拖动已有参考线挪动，拖过画布区的上边（横线）或左边（竖线）即删除；拖动中显示预览线与数值。
- 点参考线选中并取得焦点，Delete 或 Backspace 删除；Esc 放弃进行中的拖动，没有拖动时取消选中；参考线失焦也取消选中。
- 指针在画布区内时，两条标尺上画跟随的细线，拖动的预览线也只在画布区内显示；参考线在对应标尺上另画一道标记。
- 参考线是带名称的 `separator`（`tabindex="-1"`），名称取文案 `horizontalGuide` / `verticalGuide`。
- 宿主元素在只读时写 `data-readonly`，拖动参考线时写 `data-gesture="guide"`。标尺厚度取 `--xh-space-5`。
- 标尺的样式只认自己生成的部件，画布区与角块里的作者内容即使也用了 `data-part="tick"`、`"marker"`、`"guide"` 之类的部件名，也不受标尺样式影响。

部件：`corner`、`ruler`（带 `data-orientation`）、`highlight`、`ticks`、`tick`（主刻度带 `data-major`）、`tick-label`、`markers`、`marker`、`cursor`、`canvas`、`guides`、`guide-lines`、`guide`（带 `data-axis`、`data-index`，选中时 `data-selected`，拖动时 `data-dragging`）、`guide-preview`、`guide-label`。

文案键：`horizontalGuide(value)`、`verticalGuide(value)`。

## 外框

`<xh-designer-frame>` 是设计器的整体版式：最上一条菜单栏，下面一条工具栏，中间一行左、中、右三栏，中间一栏的下方再分一栏，最下一条状态栏。版式按命名区排，作者内容用 `slot="<区名>"` 标在直接子节点上，没写 `slot` 的进中间区。

<RuntimeDesignerShellFrameDiagram caption="外框的缺省命名区：菜单栏与工具栏在上，左中右三栏与下栏在中间，状态栏在下；左、右、下三栏各是一个面板，停在里面的区是它的选项卡" />

缺省登记的区是 `DESIGNER_FRAME_REGIONS`：

| 区名 | `position` | `size` |
| --- | --- | --- |
| `menubar` | `menubar` | — |
| `toolbar` | `top` | — |
| `palette` | `start` | 18 |
| `canvas` | `center` | — |
| `properties` | `end` | 24 |
| `issues` | `bottom` | 28 |
| `status` | `status` | — |

缺省区都没有 `title`，选项卡上的字依次取 `label`、`name`；各款登记自己的区表时给面板写上标题。

左、右、下三栏各只有一个面板，停在一栏里的区是它的选项卡，同时翻开一页。停在哪一栏、先后、翻开哪一页、显隐、收起、浮出成小窗，都记在一份布局 `layout` 里。外框改了布局就换成改完的整份，并派发 `layout-change`；设计器把它存进设置的 `layout.panels`。栏与栏之间是 [`<xh-splitter>`](/components/splitter) 的分隔条，可以拖动或用键盘调整大小。

```ts
import { DESIGNER_SETTING_KEYS } from "@xihan-ui/designer-shell";

const frame = document.createElement("xh-designer-frame");
frame.append(toolbar, palette, canvas, properties, issues); // 各自写好 slot="toolbar" 等
frame.layout = settings[DESIGNER_SETTING_KEYS.layout]; // 上次存下的布局，没有就用缺省布局
frame.addEventListener("layout-change", event => save(DESIGNER_SETTING_KEYS.layout, event.detail.layout));
```

| 属性 | 说明 |
| --- | --- |
| `regions` | 产品登记的命名区（`DesignerFrameRegion[]`），缺省为 `DESIGNER_FRAME_REGIONS` |
| `layout` | 面板布局 `DesignerLayout`，见下文「面板布局」；不给即缺省布局 |
| `defaultLayout` | 宿主的缺省布局：用户没存过布局时用它，「恢复默认布局」也回到它；要写 `version: 1`，写了的字段整项覆盖内置缺省 |
| `layoutPolicy` | 宿主对布局的管控 `DesignerLayoutPolicy`：`{ locked?, panels? }`，通常由 `designerLayoutPolicy(settingsPolicy)` 换算得来 |
| `resolvedLayout` | 只读：此刻的整份布局（`ResolvedDesignerLayout`），每个字段都在 |
| `narrow` | 只读：视口窄于断点、左右两栏收进抽屉时为 `true`，见下文「窄屏」 |
| `openDrawer` | 窄屏时开着的那侧抽屉（`start` 或 `end`），都收着时为 `undefined`；赋值开、关抽屉，不是窄屏时读出 `undefined`、赋值不起作用 |
| `closable` | 在菜单栏最右端显示关闭钮，按下派发 `close`；缺省不显示。同名 attribute（只读入、不回写），是外框唯一的 attribute |
| `canvasTool` | 画布上此刻的工具（`DesignerCanvasTool`）：`pan` 是拖动（按住拖动平移画布），别的值都按 `select`（缺省，点选与框选）。见下文「拖动工具」 |
| `translations` | 覆盖 `xh-designer-frame` 那一桶的文案 |

| 方法 | 说明 |
| --- | --- |
| `showsPanel(name)` | 这个区是否显示：中间区与工具栏总是显示，菜单栏与状态栏看有没有内容，面板与画布浮动件看布局（浮出的也算），没登记的区为否 |
| `panelEntries()` | 面板菜单的数据（`DesignerPanelEntry[]`）：能停靠的面板与画布浮动件，按登记顺序，`closable: false` 的不列。每项 `{ name, label, icon?, shown, dock?, minimized, floating, locked, movable, floatable, minimizable }`（后三项是此刻能不能换栏、浮出、收起，算上了管控）；`label` 依次取 `title`、`label`、`name`；`shown` 是它此刻开着：没隐藏（在选项卡里就算，不看是否翻开），所在栏没在分隔条上收起，窄屏时左右两栏的面板还要它所在的抽屉开着 |
| `togglePanel(name)` | 开关一块面板：显示着就隐藏、隐藏着就显示。所在栏在分隔条上收起着时是把那一栏放回收起前的大小；窄屏时左右两栏的面板是开关它所在那一侧的抽屉 |
| `setPanelVisible(name, visible)` | 显示或隐藏一块面板；`closable: false` 的不能隐藏。显示时翻到它这一页，隐藏的正是翻开的那一页时翻到相邻的一页 |
| `activatePanel(name)` | 翻到这块面板的那一页，收起着的一并展开；隐藏、浮出与没登记的不动。返回翻没翻到 |
| `movePanel(name, dock, index?)` | 停到某一栏选项卡的第 `index` 位（按布局里那一栏去掉它自己以后的先后算，含隐藏的；缺省末尾）并翻到它，浮着的一并吸回 |
| `setPanelMinimized(name, minimized)` | 收起或展开：浮出的小窗收成标题栏；停在下栏的连同下栏的其他选项卡一起，整栏收成选项卡一行。停在左右两栏的不收 |
| `floatPanel(name, rect?)` | 浮出成小窗，隐藏着的一并显示。`rect` 是相对外框左上角的像素位置与大小，会夹在外框里；不给时按这一栏此刻的大小（量不到时 320 × 360）放在中间一行的中央。浮出时的大小不小于 280 × 240、不超过外框的八成 |
| `dockPanel(name)` | 把小窗吸回原来的栏与位置，并翻到它 |
| `revealPanel(name)` | 把显示着的面板亮出来：收在窄屏抽屉里的打开抽屉，所在栏在分隔条上收起的放回，收起的展开，再翻到它这一页。面板没登记、被管控藏掉或隐藏着时返回 `false`。引导与问题定位用 |
| `toggleAllPanels()` | 有面板显示着就全部隐藏，否则放回全部隐藏前的那一组（没有记录时回到缺省显隐）；锁定的面板与 `closable: false` 的不动，菜单栏、工具栏与状态栏也不动；整份布局锁定时什么都不做 |
| `restorePanels()` | 各面板的显隐回到缺省，位置与大小不动 |
| `resetLayout()` | 整份布局回到缺省：显隐、停靠、先后、大小、收起、浮出一起复原 |
| `announce(message)` | 礼貌级地读一句，经 core 的[页面级播报](/guide/behavior#页面级播报)；外框自己在挪动、浮出、停靠、收起、展开与隐藏之后各读一句（`toggleAllPanels`、`restorePanels`、`revealPanel` 不读） |

宿主锁定了整份布局或某块面板时，改那块面板的方法什么都不做。

| 事件 | detail |
| --- | --- |
| `close` | `{}`：菜单栏最右端的关闭钮按下了。外框不做别的；设计器在自己身上转发成同名事件，怎么关、要不要先问未保存的修改由宿主定 |
| `canvas-tool-change` | `{ tool }`：画布上的工具换了（写 `canvasTool`、`pan-tool` 命令或按 Esc 退出拖动）。设计器收到时重画工具栏，让「拖动」钮的按下状态跟上 |
| `layout-change` | `{ layout, reason }`：布局变了，`layout` 是改完的整份（可以直接存）；`reason`（`DesignerLayoutChangeReason`）取 `toggle`、`activate`（翻页）、`move`、`minimize`、`float`、`dock`、`resize`、`reset` |

`layout-change` 什么时候派发：

- 指针拖分隔条只在松手时派发，方向键调的、在分隔条上收起或放回的当场派发。
- 拖小窗标题栏的挪动在松手时派发；其余小窗的挪动与改尺（键盘挪动、指针或键盘拖边角改尺）停 300 毫秒后派发。
- 整份布局锁定时，分隔条与小窗仍能拖动调整眼前的大小，选项卡照常能翻，但都不派发，不会存下。
- 调方法改布局时先按新布局排好再派发：新的分隔条在随后的微任务里接好线，在这个事件里排下的更新量到的就是排好以后的大小。重排前后焦点留在原来持有它的元素上。

### 命名区

命名区就是面板的登记，`DesignerFrameRegion` 是 `{ name, position, size?, minSize?, label?, title?, subtitle?, help?, icon?, anchor?, defaultHidden?, closable?, movable?, floatable?, minimizable? }`：

- `position`（`DesignerFramePosition`）取 `menubar`、`top`、`start`、`center`、`end`、`bottom`、`status`、`overlay`。`start`、`end`、`bottom` 上的区是面板，这里写的是它缺省停的栏；同一栏的多块面板是这一栏的选项卡，按登记顺序排开，缺省翻开第一页。`overlay` 是画布浮动件，见下文「画布区的浮动条」。
- `size` 是那一栏的缺省大小（百分比，不写按 20）：左右两栏占中间一行的宽度，下栏占中间一栏的高度；`minSize` 是拖动的下限，缺省 10。一栏里几块面板写的不一样时取最大的。中间区至少留 20。外框还按尺寸槽给的像素下限折算，两者取大的，见下文「尺寸槽」。
- `label` 是选项卡、面板菜单与两个中间区之间那条分隔条（名称取文案 `resize`）里的区名：给了 `title` 的选项卡显示 `title`，分隔条先取 `label`，都没有时用 `name`；左右两栏与画布之间、下栏与画布之间的分隔条按栏命名，取文案 `resizeLeft`、`resizeRight`、`resizeBottom`（左右按看到的方向，从右往左书写时开头那一栏在右边）；分隔条所在的布局取文案 `layout`。
- `icon` 是选项卡、面板菜单与浮出小窗标题栏里的图标。`subtitle` 是选项卡一行行尾的一段说明，如属性面板当前对象的名字，只在翻开这一页时显示。`defaultHidden` 的面板缺省不显示。`closable`、`movable`、`floatable`、`minimizable` 缺省都是 `true`，写 `false` 就不出对应的钮与菜单项；没给 `title` 的区只能翻页、显示或隐藏。
- 隐藏的面板移出文档，内容保留，再显示时原样放回；隐藏的画布浮动件留在原处，写上 `hidden`。
- 没翻开的那几页留在文档里、写 `hidden`，里面的状态（滚动位置除外）都在。
- 区的结构变了（比如换了一份区表）时，已经搬进去的作者内容跟着挪到新结构里；新结构里没有对应位置的，收进外框里一个不显示的停放处（`data-part="parked"`），等结构里再有这个位置时自动放回。从 `regions` 里去掉的区（如关掉状态栏、切到预览时不登记的区），里面的作者内容同样收进停放处，区再登记时放回。带 `slot` 而外框没有对应位置的作者内容也收在那里。
- 外框自己生成的结构都带 `data-scope="designer-frame"`（窄屏抽屉 `<xh-drawer>` 本身除外），区容器另带 `data-region`（区名）与 `data-position`（所在的栏或位置，浮出的写 `float`）。外框的样式只认这个 scope。

`isDesignerDockRegion(region)`、`isDesignerOverlayRegion(region)` 判断一个区是不是三栏里的面板、是不是画布浮动件；`DESIGNER_LAYOUT_DOCKS` 是三栏 `start`、`end`、`bottom`。

### 面板布局

`DesignerLayout` 是一份 JSON，除 `version` 外都可以不写：

| 字段 | 说明 |
| --- | --- |
| `version` | 恒为 `1`（`DESIGNER_LAYOUT_VERSION`）；读到别的版本按缺省布局 |
| `docks` | `{ start?, end?, bottom? }`：三栏里选项卡的先后（面板 id）。浮出的面板也留在原来的栏里，记着吸回去的位置；没列到的面板按缺省位置排在那一栏的后面 |
| `active` | `{ start?, end?, bottom? }`：三栏里翻开的那一页（面板 id）；没写、或那一页此刻不在选项卡里时翻开第一页 |
| `hidden` | 隐藏的面板与画布浮动件；写了的盖过区登记的 `defaultHidden` |
| `minimized` | 收起的面板：下栏的选项卡都收起时整栏只剩选项卡一行，浮出的小窗只剩标题栏；停在左右两栏时不起作用 |
| `floating` | 面板 id → `{ x, y, width, height }`（`DesignerLayoutRect`）：浮出的小窗相对外框左上角的像素位置与大小 |
| `sizes` | `DesignerLayoutSizes`：`{ start?, end?, bottom?, panels? }`，三栏的大小（百分比），以及画布一列里上下排开的几个中间区分到的份额（百分比，键为区名） |
| `collapsed` | 在分隔条上收起的栏 |

- 写了的字段整项覆盖缺省布局，没写的取缺省：缺省布局是宿主的 `defaultLayout`，再缺省是各面板按登记顺序停在 `position` 那一栏、`defaultHidden` 的隐藏。
- 认不得的面板 id、不合法的值去掉，不报错：存下的布局里可能有已经卸掉的扩展面板。不能挪的面板只认它缺省的那一栏。登记了却没出现在布局里的面板（后装的扩展）按缺省位置放。
- 登记了几个中间区时，它们上下排开、按 `sizes.panels` 的比例分高度，之间有分隔条；合计不必是 100，外框按比例归一，没有记录的按等分值补上，每块至少占 10%。
- 外框派发的 `layout` 总是整份、只含登记着的面板，同一份布局派发出去又赋回来不会重排。

宿主的管控：

| `layoutPolicy` | 效果 |
| --- | --- |
| `{ locked: true }` | 整份布局只读：选项卡一行不出收起与更多钮，选项卡拖不动，面板菜单里的面板不可点，改布局的方法什么都不做；翻页照常，只是不派发 |
| `{ panels: { <id>: "hidden" } }` | 这块面板不存在：不显示、不进面板菜单，布局里写了也不认 |
| `{ panels: { <id>: "locked" } }` | 这块面板固定：不能隐藏、挪动、浮出、收起，别的面板照常 |

`designerLayoutPolicy(settingsPolicy)` 从设置的管控换算：`layout.panels`（`DESIGNER_LAYOUT_SETTING_KEY`，或整个 `layout` 分区）被藏或锁时整份锁定，`layout.panels.<面板 id>` 管一块面板。

布局的纯函数不碰 DOM，设计器或宿主改布局、读布局时可以直接用：

| 函数 | 说明 |
| --- | --- |
| `resolveDesignerLayout(regions, layout?, defaults?, policy?)` | 合成此刻的整份布局 |
| `defaultDesignerLayout(regions, defaults?, policy?)` | 缺省布局 |
| `designerLayoutEquals(a, b)` | 两份布局是不是同一份 |
| `designerPanelAbilities(region, policy?)` | 一块面板此刻能做的事（`DesignerPanelAbilities`）：`{ closable, movable, floatable, minimizable }` |
| `designerPanelDock(layout, id)` | 面板停在哪一栏（`DesignerLayoutDock`） |
| `designerDockPage(layout, dock, visible)` | 一栏翻开的那一页：`visible` 是这一栏此刻看得见的面板，记着的不在里面时取第一页 |
| `withDesignerPanelVisible`、`withDesignerPanelActive`、`withDesignerPanelMoved`、`withDesignerPanelMinimized`、`withDesignerPanelFloating`、`withDesignerDockSize`、`withDesignerPanelShares` | 几种改法，返回新的一份，不改输入 |

### 菜单栏

菜单栏是最上整宽的一条，在工具栏上面，不可拖动，不是面板，按段放内容：

| 段与插槽 | 内容 |
| --- | --- |
| `menubar-start` | 菜单栏本身（`createCommandMenubar` 建的那一条）；只写 `slot="menubar"` 时进这一段 |
| `menubar-center` | 宿主的标题，如模板名称与编码 |
| `menubar-end` | 宿主的其他内容 |

- 各段有内容才显示这一条，内容拿走就收起。宿主没有菜单栏时不登记 `menubar` 区，里面的内容收进停放处不显示，再登记时放回。
- 行首一段按内容宽；行尾一段按内容宽、贴右，放不下时先收窄，里面的作者内容自己截断（如写 `text-overflow: ellipsis`）；行尾一段的文字取弱一档的颜色。
- 正中一段按整条菜单栏的宽度居中，不随两边内容的宽窄偏：外框取两边离中线近的那一边，定出以中线对称的空当，放得下照原宽，放不下截到空当的宽（直接子元素截断加省略号），空当窄过几个字宽就整段藏起，变宽了再出来。文字取正常字色、小一号。
- 键盘：设计器里有焦点时按 F10（不带修饰键），焦点交给菜单栏里第一个看得见、能用 Tab 走到的元素（宽屏是菜单栏，窄屏是那颗「菜单」钮）；再按 F10，或在菜单栏里按 Esc（菜单收着时），回到按 F10 之前持有焦点的地方。用 Tab 走进菜单栏的，Esc 不带回去。Shift+F10 是上下文菜单，Alt+F10 是选中工具条。外框在自己身上接这个键，里面的元件已经接走（`preventDefault`）的 F10 与 Esc 外框不管。
- `closable` 开着时，菜单栏最右端（行尾一段后面）多一颗关闭钮（`menubar-close` 部件）：只有叉号字形，可及名取文案 `close`，按下派发 `close`。它不是命令，不进任何菜单，也不进工具栏定制；窄屏时照样在右上角；正中一段量空当时把它算作行尾一侧的边。只有它时菜单栏也显示。
- 菜单栏本身怎么从命令表铺，见「命令与菜单栏」。

外框由设计器自己建在设计器元素里，宿主够不着它的段。`forwardFrameSlots(host, frame, names)` 把宿主写在设计器元素上、`slot` 在名单里的子元素搬进外框，后来加的跟着搬，返回停止转交的函数（已经搬过去的不搬回来）：

```ts
import { forwardFrameSlots } from "@xihan-ui/designer-shell";

const stop = forwardFrameSlots(designerElement, frame, ["menubar-center", "menubar-end", "status-end"]);
```

名单里只写要转交的段，别的子元素不动；转过去的内容在同一段里排在设计器自己放的内容前面，各款自己的状态项（如缩放比例）留在最右。

### 状态栏

状态栏是最下整宽的一条，不可拖动，不是面板，按段放内容：

| 段与插槽 | 内容 |
| --- | --- |
| `status-start` | 选中对象的信息；只写 `slot="status"` 时进这一段 |
| `status-end` | 缩放、保存与连接状态；宿主经设计器转来的排在设计器自己的前面 |

- 各段有内容才显示这一条。不要状态栏（比如设置里关掉了）时从 `regions` 里去掉 `status` 区，里面的状态项收进停放处不显示，再登记时放回。
- 段用 `data-part="zone"` 与 `data-zone` 标出，左段贴左、右段贴右；文字取弱一档的颜色与小一号的字。放不下时左段先收窄、截掉多出来的，右段按内容宽整段留着；同一段里相邻两样之间一道细分隔。

状态栏上的每一项用 `createStatusItem(document, options)` 建，标签、值与分隔四款一致：

```ts
import { createStatusItem } from "@xihan-ui/designer-shell";

const selection = createStatusItem(document, { label: "已选", value: "2 个节点" });
const zoom = createStatusItem(document, { label: "缩放", value: "80%", action: () => designer.zoomToActual() });
selection.element.slot = "status-start";
zoom.element.slot = "status-end";
frame.append(selection.element, zoom.element);
zoom.update({ label: "缩放", value: "100%" });
```

| 选项（`DesignerStatusItemOptions`） | 说明 |
| --- | --- |
| `label` | 标签，取弱一档的颜色显示在值前面；不给只显示值 |
| `value` | 值 |
| `tone` | 值的语气，如保存失败写 `danger` |
| `action` | 给了这一项就是一颗 ghost 小按钮（`<xh-button>`），点了调用它；建好之后不能再改成纯文字或反过来 |

返回 `DesignerStatusItem`：`{ element, update(state) }`，`update` 换标签、值与语气（`DesignerStatusItemState`）。部件 `status-item`、`status-label`、`status-value`。

### 面板与选项卡

左、右、下三栏各是一个面板：承载面的底、描边与圆角，顶上一行是 [`<xh-tabs>`](/components/tabs) 的选项卡，下面是翻开那一页的正文，正文可以滚动，作者内容放在正文里。栏里没有显示着的面板时整栏收掉。

- 停在同一栏的区各是一张选项卡，只有一块时也是一张。选项卡多到一行放不下时可以横向滚动，翻到的那一张滚进可见范围；左右方向键在选项卡间走，走到哪一张就翻开哪一页。
- 选项卡一行的行尾只管翻开的那一页，依次是副标题（`subtitle`）、帮助钮、收起钮（只有下栏有）与「更多」钮。
- 那一页的操作区放 `slot="<区名>-actions"` 的作者内容，没有内容时收起；扩展的面板给 `headerCommands` 时，面板宿主在这里铺一小条命令。选项卡一行放得下就排在行里，放不下时换到下面单独一行。单独一行也放不下的命令收进「更多」菜单，排在布局条目的前面，点了照点钮那样执行。
- `help` 给了才出帮助钮，悬停或聚焦时用 [`<xh-tooltip>`](/components/tooltip) 弹出这段说明，按钮的名字取文案 `panelHelp`。
- 「更多」钮（名字取 `panelMenu`）打开一张 [`<xh-menu>`](/components/menu)，按此刻的布局列出能做的事：移到左栏、右栏、下栏，前移、后移，浮出或停靠，收起或展开，隐藏。键盘与读屏挪面板靠它。从右往左写时左右两栏对调叫法。选了一项菜单就收起，焦点回到这块面板所在那一行的「更多」钮（面板挪到别的栏也一样）。
- 隐藏一块面板：「更多」菜单里选「隐藏」，或焦点在它的选项卡上时按 Delete。
- 下栏的收起钮把整栏收成选项卡一行，再点、或翻到任一页时展开；双击选项卡一行也是收起与展开。名字取文案 `minimizePanel` / `expandPanel`，带 `aria-expanded`。左右两栏要让出地方时在分隔条上收起整栏。
- 每一页是 `role="tabpanel"`，以选项卡上的字为名。
- 物料、属性、问题、页面结构与历史记录零件放进面板时写 `headless`：不画自己的标题，由选项卡显示。

### 拖动面板与浮出

- 按住选项卡拖动，越过激活距离才开始，跟手的是选项卡的副本。外框盖上一层落点层：左、右、下三条停靠条，栏空着也能停；拖到一栏的选项卡之间画一条竖的插入线；拖到画布上画出浮出的落位框。松手在停靠条或那一栏的正文上并进那一栏的末尾，在插入线处插在那里，在画布上就地浮出；停回原处不算。一栏始终只有一个面板，不能再上下拆开。Esc 取消。窄屏不拖。
- 浮出的面板放进一个 [`<xh-floating-panel>`](/components/floating-panel) 小窗：标题栏是图标、标题与拖动把手，加停靠、收拢与关闭三颗钮，八个边角可以改尺（不小于 200 × 120）。帮助钮也在小窗的标题栏上；标题栏下面只有副标题与操作区一行，两样都没有就整条收起。小窗里的正文按小窗的高度滚动。
- 小窗限在外框里：挪出去、改得比外框大时夹回框内；外框变小、页面滚动时跟着外框重新落位。位置按外框左上角记，`floating` 里存的就是这个。
- 拖着小窗的标题栏时外框同样盖上落点层：松在停靠条上停到那一栏末尾，松在一栏的选项卡之间插在那里；松在别处就是挪动。停靠钮把小窗吸回浮出前的栏与位置；收拢就是小窗的收拢形态，记在 `minimized` 里；关闭是隐藏这块面板，再显示时仍是小窗。

### 画布区的浮动条

中间区的四角与右侧中间各有一个落点，放浮动在画布内容之上的小工具条或小地图：

| 插槽 | 落点 |
| --- | --- |
| `<中间区名>-top-start` / `-top-end` | 左上、右上 |
| `<中间区名>-bottom-start` / `-bottom-end` | 左下、右下 |
| `<中间区名>-end` | 右侧中间，竖排 |

缺省中间区名是 `canvas`，所以插槽是 `canvas-top-start` 等。落点没有内容时不占位置。右侧中间的竖条不超出中间区，里面放竖排的命令工具栏（`createCommandToolbar(document, { orientation: "vertical" })`）时，画布矮了放不下的条目按高度收进「更多」。

要能在面板菜单里开关的浮动件（小地图、翻页条）登记成画布浮动件：`{ name: "minimap", position: "overlay", anchor: "bottom-end", label: "小地图" }`，内容写 `slot="minimap"`。外框把它放进 `anchor`（`DesignerFrameOverlayAnchor`，缺省 `bottom-end`）那个落点，排在作者在同一落点写的内容后面；它跟着布局的 `hidden` 显示或隐藏，进面板菜单，不能挪、浮出或收起。

### 尺寸槽

外框上的几个 CSS 自定义属性，缺省取 UI 的语义令牌：

| 尺寸槽 | 缺省 | 作用 |
| --- | --- | --- |
| `--xh-designer-frame-start-min` | `--xh-layout-col-min-sm` | 左栏拖动的下限 |
| `--xh-designer-frame-end-min` | `--xh-layout-col-min-md` | 右栏拖动的下限 |
| `--xh-designer-frame-bottom-min` | `--xh-layout-col-min-xs` | 下栏拖动的下限（高度） |
| `--xh-designer-frame-dock-gap` | `--xh-space-1` | 三栏的面板与四周的间距 |
| `--xh-designer-frame-gap` | `--xh-space-2` | 画布浮动条与边缘的间距 |
| `--xh-designer-frame-tabs-px` / `-py` | `--xh-space-1` / `--xh-space-0_5` | 选项卡一行的内边距 |
| `--xh-designer-frame-panel-px` | `--xh-space-3` | 状态栏与菜单栏行尾的内边距 |
| `--xh-designer-frame-title-min` | `calc(var(--xh-font-size-sm) * 4)` | 菜单栏正中标题的最小宽度，空当窄过它时藏起标题 |
| `--xh-designer-frame-status-h` | `--xh-control-h-sm` | 状态栏的最小高度 |

- 三个下限是像素，外框量出后按自己的主体当前的宽高折成百分比交给分隔条（至多 80%），外框变宽变窄时重新折算。下栏收起时同样按量出的选项卡一行的高度折算。
- 三栏在分隔条上可以收起：双击分隔条，或聚焦后按 Enter，收起它旁边那一栏，再来一次按收起前的大小放回；左边那条管左栏，右边那条管右栏，中间一栏下方那条管下栏。
- 收着期间外框重排后仍收着，再双击或按 Enter 照样放回收起前的大小，焦点留在那条分隔条上。布局的 `sizes` 记的是收起前的大小，收起的栏记在 `collapsed` 里。
- 拖面板期间外框写 `data-panel-drag`。

### 拖动工具

工具栏与「视图」菜单里的「拖动」（内置命令 `pan-tool`，快捷键 `H`）把外框的 `canvasTool` 切成 `pan`，再按一次或按 Esc（里面的元件没接走时）退回 `select`。外框只管模式、光标与 Esc，平移由各款在自己的画布上接：

- 拖动开着时，在画布任意处（节点、元素上也一样）按住拖动都是平移画布，不选中、不挪对象；只点一下什么都不改。
- 画布区标上 `data-canvas-tool="pan"`，光标是手形（`grab`）；画布里自己设了光标的内容（节点、控制柄）按这个属性改回手形，拖动中换成握拳（`grabbing`）。
- 滚轮、缩放与键盘照常；画布浮动件（小地图、翻页条）照常能点。
- 收到 `canvas-tool-change` 时重画工具栏，「拖动」钮的按下状态跟着变。

### 窄屏

视口窄于断点令牌 `--xh-breakpoint-md` 时外框进窄屏，外框上写 `data-narrow`，`narrow` 为 `true`：

- 中间一栏占满整行，下栏仍在中间一栏下面；左右两栏收进从两边滑出的 [`<xh-drawer>`](/components/drawer)，缺省收着。抽屉在外框里面（`contained`）、非模态，压在画布上，不挤窄画布。
- 「面板」命令与 `togglePanel` 开关抽屉，同时只开一侧，开另一侧时这一侧收起，不改布局；隐藏着的面板开抽屉时先显示并派发一次 `layout-change`。
- 抽屉里同样是一行选项卡，行尾多一颗关闭钮；它与 Esc 只收起抽屉，布局不变。抽屉以它里面各面板的标题为名，按当前 `locale` 列成一句（中文如「属性和大纲」，英文如「Properties and Outline」）；从右往左写时两侧对调。
- 浮出的面板窄屏时按停靠显示在原来那一栏的抽屉里，不改存下的布局，回到宽屏再浮出来。窄屏不能拖动面板，「更多」菜单里不出换栏与浮出。
- 菜单栏收成行首一颗「菜单」钮，点开一张 `<xh-menu>`，每张菜单是它的一个子菜单。焦点在菜单栏里时宽窄一换，焦点落到此刻看得见的入口上。
- 视口变宽回到三栏，抽屉收起；再变窄时两侧都收着。
- 没有 `matchMedia` 或断点令牌缺席时不进窄屏。

### 部件与文案

部件（都带 `data-scope="designer-frame"`）：`top`、`menubar`、`menus`、`menubar-close`、`main`、`stack`、`region`、`splitter`、`body`、`overlay`、`zone`、`status`、`tab-bar`、`tab-tools`、`tab-label`、`tab-more-glyph`、`drag-tab`、`panel-header`（浮出的小窗与放不进选项卡一行的操作区）、`panel-subtitle`、`panel-actions`、`panel-help-tip`、`panel-minimize`、`panel-menu-trigger`、`panel-close`、`panel-body`、`floats`、`float`、`float-icon`、`float-dock`、`drop`、`drop-edge`、`drop-line`、`drawer-body`、`probes`、`probe`、`parked`。

文案键：`layout`、`resize(label)`、`resizeLeft`、`resizeRight`、`resizeBottom`、`close`、`panels(dock)`（选项卡一行的名字），选项卡一行与小窗的 `closePanel(label)`、`panelHelp(label)`、`minimizePanel(label)`、`expandPanel(label)`、`panelMenu(label)`、`dockPanel(label)`，「更多」菜单的 `moveLeft`、`moveRight`、`moveBottom`、`moveUp`、`moveDown`、`float`、`dock`、`minimize`、`expand`、`hide`，落点层的 `dockLeft`、`dockRight`、`dockBottom`，播报的 `announceMoved(label, dock, position)`、`announceFloated(label)`、`announceDocked(label, dock)`、`announceMinimized(label)`、`announceExpanded(label)`、`announceHidden(label)`。

## 设置

设计器的设置是用户偏好，每人每机一份，不是模板数据：主题、主题色与状态栏，语言，工具栏的显示方式与按钮，面板布局，再加各款与扩展自己的条目。`<xh-designer-settings>` 是设置对话框；`createDesignerSettingsHost` 把主题、主题色与语言落到设计器上，并读写存储。主题色与语言清单都是内置的。

```ts
import { collectSettingsSections, createDesignerSettingsHost } from "@xihan-ui/designer-shell";
import { loadDesignerLocale } from "@xihan-ui/designer-shell/language";
import { mergeXhConfig } from "@xihan-ui/web-components";

const host = createDesignerSettingsHost({
  root: designerRoot,
  // 选了语言时：UI 与 designer-shell 的同语言包，再并上本款自己的
  locale: async language => mergeXhConfig(await loadDesignerLocale(language), productLocales[language]),
  onLocaleChange: () => designerRoot.requestUpdate(),
  storageKey: "flow-designer:settings",
  onStorageError: detail => console.warn(detail),
});
// 设计器根把 host.localeConfig 作为自己的 xhConfig 交出去：get xhConfig() { return host.localeConfig }

const dialog = document.createElement("xh-designer-settings");
dialog.sections = collectSettingsSections([productSettings, ...extensions]);
dialog.settings = host.load();
host.apply(dialog.settings);
dialog.addEventListener("settings-change", (event) => {
  host.apply(event.detail.settings);
  host.save(event.detail.settings, dialog.sections);
});
designerRoot.append(dialog);
dialog.show();
```

### 分区与条目

- 分区（`DesignerSettingsSection`）是 `{ id, label, order?, items }`，对话框左边一页。`order` 小的在前，同值按登记顺序。内建分区的位次见下表；各款从 100 起，扩展从 200 起。
- 条目（`DesignerSettingItem`）就是 designer-kit 的属性描述：`path` 只写一段条目 id，`label` 是标签，`default` 是缺省值，说明写在 `meta.description`。
- 值（`DesignerSettings`）是扁平的键值：键是 `<分区 id>.<条目 id>`，没写的键取条目的 `default`。
- 内建编辑方式与属性面板同一套字段；别的种类交给对话框的 `editors`，被编辑的对象是整份设置。
- 条目的 `enabledWhen` 按此刻生效的整份设置求值，键是扁平的，`path` 只写一段，如 `{ path: ["general.developer"], equals: true }`；不满足时条目照样显示、只读。

| 内建分区 | id | `order` | 何时有 |
| --- | --- | --- | --- |
| 基础 | `general` | 0 | 对话框的 `general` 不是 `false` |
| 语言 | `language` | 1 | 总有，不要时用 `policy` 藏掉 |
| 布局 | `layout` | 2 | 对话框给了 `frame` 且外框里有面板 |
| 工具栏 | `toolbar` | 3 | 对话框的 `toolbar` 不是 `false` |
| 帮助 | `help` | 900 | 对话框给了 `help` |
| 快捷键 | `shortcuts` | 910 | 对话框给了 `shortcuts` |
| 关于 | `about` | 920 | 对话框给了 `about` |

| 函数 | 说明 |
| --- | --- |
| `collectSettingsSections(sources)` | 合起各来源（`DesignerSettingsSource`：`{ id, settings? }`，扩展的 `settings` 字段就是这个形状）的分区。分区 id 重名、或用了上表的内建 id 时抛 `DesignerExtensionError`，名字空间 `settings-section` |
| `sortSettingsSections(sections)` | 按 `order` 排好，同值按传入顺序 |
| `settingKey(section, item)` | 条目的键 |
| `settingValue(settings, section, item)` | 条目此刻的值：写了用写的，没写取缺省值 |
| `resolveSettings(sections, settings)` | 此刻生效的设置：写了的键原样保留，各分区里没写的条目取缺省值（没有缺省值的不写，只显示的条目也不写）。交给命令、面板与扩展的上下文用这一份；基础分区要缺省值时把 `designerGeneralSettings` 的分区也传进来 |
| `settingPolicy(policy, section, item)` | 条目在宿主管控下的状态：先看条目键，再看分区 id |
| `designerGeneralSettings(t)` | 内建的「基础」分区（`DESIGNER_GENERAL_SETTINGS`）；对话框自己会生成，各款要单独拿条目时用 |
| `designerLanguageSettings(t)` | 内建的「语言」分区（`DESIGNER_LANGUAGE_SETTINGS`） |
| `designerLayoutSettings(t)` | 内建的「布局」分区（`DESIGNER_LAYOUT_SETTINGS`）：一条 `panels`，编辑方式 `PANEL_LAYOUT_CONTROL` |
| `designerToolbarSettings(t, { layout? })` | 内建的「工具栏」分区（`DESIGNER_TOOLBAR_SETTINGS`）：按钮显示方式、显示工具栏，`layout` 为真时加按钮表（编辑方式 `TOOLBAR_LAYOUT_CONTROL`） |
| `designerHelpSettings(t, help)`、`designerShortcutSettings(t, shortcuts)`、`designerAboutSettings(t, about)` | 「帮助」「快捷键」「关于」三页（`DESIGNER_HELP_SETTINGS`、`DESIGNER_SHORTCUT_SETTINGS`、`DESIGNER_ABOUT_SETTINGS`） |

`DESIGNER_SETTING_KEYS` 是内建条目的键：

| 键名 | 键 |
| --- | --- |
| `theme` / `brand` / `statusBar` | `general.theme` / `general.brand` / `general.statusBar` |
| `autoSave` / `developer` | `general.autoSave` / `general.developer` |
| `debugPagination` / `debugRender` | `general.debugPagination` / `general.debugRender` |
| `language` | `language.locale` |
| `toolbarDisplay` / `toolbarVisible` / `toolbarLayout` | `toolbar.display` / `toolbar.visible` / `toolbar.layout` |
| `layout` | `layout.panels`（同 `DESIGNER_LAYOUT_SETTING_KEY`） |

读值的小函数：`toolbarDisplayOf(settings)`（没写或不认识的值是 `icon`）、`toolbarVisibleOf(settings)`、`developerModeOf(settings)`、`autoSaveOf(settings)`、`debugLogOf(settings, channel)`、`designerLanguageOf(settings, preferred?)`、`toolbarCustomizationOf(settings)`、`tourDoneOf(settings)`。布尔开关只有写了 `true` 才为真（`toolbarVisibleOf` 反过来，只有写了 `false` 才为假）。

### 「基础」分区

| 条目 | 键 | 编辑方式 | 缺省 |
| --- | --- | --- | --- |
| 主题 | `general.theme` | 分段：跟随页面、跟随系统、亮色、暗色（`DesignerThemeSetting`） | `follow` |
| 主题色 | `general.brand` | 色板：「跟随页面」钮、UI 的预设品牌（`@xihan-ui/tokens` 的 `BRAND_PRESETS`，格子画 `BRAND_PRESET_COLORS`，名字随语言）、自定义颜色 | 不写即跟随页面 |
| 状态栏 | `general.statusBar` | 开关 | `true` |
| 自动保存 | `general.autoSave` | 开关：有未保存的修改时停手约一秒，在这台浏览器里存一份草稿 | `false` |
| 开发者模式 | `general.developer` | 开关：关着时调试查看入口（如编辑 JSON）不出现 | `false` |
| 分页调试日志 | `general.debugPagination` | 开关，开发者模式开着才能改 | `false` |
| 渲染调试日志 | `general.debugRender` | 开关，开发者模式开着才能改 | `false` |

- 开发者模式是调试总开关，本身不加功能：各款的调试查看入口写成 `visible` 跟着 `developerModeOf(settings)` 的命令；宿主可以在 `settings` 里预先写开，或用 `policy` 锁住。
- 状态栏由各款自己接，例如关掉时从外框的 `regions` 里去掉 `status` 区。

**自动保存**只存这台浏览器里的草稿（[localStorage](https://developer.mozilla.org/zh-CN/docs/Web/API/Window/localStorage)），宿主不参与；保存命令照常派发各款的 `save`，与它无关。

```ts
import { autoSaveOf, createDesignerAutosave } from "@xihan-ui/designer-shell";

const autosave = createDesignerAutosave({
  root: designerRoot,
  kind: "xh-flow-designer",
  key: () => designerRoot.draftKey, // 宿主给的草稿键；不给按页面地址区分
  enabled: () => autoSaveOf(resolvedSettings),
  snapshot: () => designerRoot.schema,
  restore: document => designerRoot.replaceDocument(document), // 整份替换，进撤销栈
  confirm: options => dialogService.confirm(options),
  translations: () => commandTranslations,
});
autosave.changed(designerRoot.dirty); // 模板或保存状态每次变了都调
await autosave.loaded(designerRoot.schema); // 宿主载入一份模板时调
autosave.dispose(); // 设计器卸下时调
```

- `changed(dirty)`：有未保存的修改且开着自动保存时，停手 `delay`（缺省 1000 毫秒）后把整份模板写成草稿 `{ savedAt, document }`，连着改只写最后一次。`changed(false)`（宿主存完把 dirty 置回，或撤销回到保存点）总是删掉草稿；有修改但关着自动保存时不写，也不删已有的草稿。
- 草稿的键是 `xh-designer-draft:<kind>:<草稿键>`；`key()` 返回 `undefined` 时用页面地址（路径、查询与锚点）。读写都包在 try/catch 里，存不了就跳过，不影响编辑。
- `loaded(document)`：同一个草稿键下有和它不一样的草稿就调 `confirm({ title, content, okText, cancelText })` 问，标题是「发现未保存的草稿（时间）」（时间按设计器那棵子树的语言写），确认是恢复、取消是丢弃；恢复交给 `restore`，草稿留着等下次保存后删，丢弃即删掉草稿；一样就悄悄删掉。问着的时候再调不会再问一次。
- `dispose()` 撤掉等待中的写入。
- 文案在 `xh-designer-commands` 那一桶：`draftFound(time)`、`draftFoundDescription`、`draftRestore`、`draftDiscard`。

**调试日志**只在开发者模式开着时生效。日志内容写在各款里，外壳出记日志的小工具：

```ts
import { createDesignerDebugLogger } from "@xihan-ui/designer-shell";

const debug = createDesignerDebugLogger({ name: "xh-print-designer", settings: () => resolvedSettings });
debug.log("pagination", "第 2 页放不下，拆到第 3 页", () => ({ page: 2, height }));
const dom = debug.measure("render", "生成 DOM", () => buildPages());
const end = debug.start("render", "出图");
await renderImages();
end(() => ({ pages: dom.length }));
```

- 选项（`DesignerDebugLoggerOptions`）：`name`、`settings`，以及测试时注入的 `console` 与 `now`。这一路（`DesignerDebugChannel`：`pagination` 或 `render`）开没开，每次调用都按 `settings()` 此刻的值判断（`debugLogOf`：开发者模式与这一路的开关都写了 `true`）。
- 开着时写到浏览器控制台，折叠成一组，组名是「[设计器名] 这一路 · 标题」，`measure`、`start` 记的组名末尾带耗时（毫秒，一位小数）；`details` 是现取的函数，结果写在组里。
- 关着时不碰控制台、不调 `details`；`measure` 只跑 `run` 并返回它的结果，`start` 返回什么都不做的函数。标题本身要算很久时先问 `enabled(channel)`。

### 「语言」分区

| 条目 | 键 | 编辑方式 | 缺省 |
| --- | --- | --- | --- |
| 界面语言 | `language.locale` | 下拉：跟随页面、跟随系统，再是外壳自带的全部语言（`DesignerLanguageSetting`） | `follow` |

- 语言清单是外壳自带的 `DESIGNER_LANGUAGES`（`DesignerLanguage[]`），与 UI 的内建语言包一一对应，名字是各自的本名：简体中文、繁體中文、English、日本語、한국어、Deutsch、Français、Español、Português (Brasil)、Русский。
- 只作用于设计器：设计器根把语言配置作为自己的 `xhConfig` 交出去，根下的元素（含搬进浮层根的对话框、菜单）按它取 `locale` 与文案，页面别处不受影响。设计器自己的文案、零件的文案与 UI 元素的文案（日期、分页、确认框之类）一起换。
- `designerLanguageOf(settings, preferred?)`：设置里的语言此刻落成哪一种。没写、跟随页面或不认识的值是 `undefined`；跟随系统按 `preferred`（缺省取 `navigator.languages`）挑，挑不到用 `en-US`；写了一种语言就是它。
- `matchDesignerLanguage(preferred)`：按语言偏好的先后逐个挑，不分大小写：完全一致的优先，否则取同一语言的那一种；中文按书写系统定简繁（`Hant` 繁、`Hans` 简），没写书写系统时台湾、香港、澳门是繁体，其余都是简体。挑不到是 `undefined`。
- 语言包按需加载：`@xihan-ui/designer-shell/language` 的 `loadDesignerLocale(language)` 取这种语言的 UI 与零件语言包，并成一份配置。各款再并上自己这一款的同语言包，交给设置宿主的 `locale` 选项。

### 「布局」分区

对话框给了 `frame`（`DesignerSettingsFrame`，外框元素本身即可）且外框里有面板时，「语言」后面多一页「布局」：一张面板表，逐块面板一行，列出显示开关、位置（左栏、右栏、下栏、浮动）、前移后移与收起，表下一颗「恢复默认布局」。它和选项卡一行的「更多」菜单一样，是不靠拖动也能改布局的路。

- 表直接调外框的方法改布局（`setPanelVisible`、`movePanel`、`floatPanel`、`dockPanel`、`setPanelMinimized`、`resetLayout`），外框派发 `layout-change`，设计器照常把它写进设置；这一页自己不派发 `settings-change`。
- 三栏按布局里的先后排，画布浮动件排在最后、位置写「画布上」、只有显示开关。不能挪但能浮出的面板，位置下拉里只有原来那一栏与「浮动」；不能挪的面板前后移不可用，不能浮出的没有「浮动」，不能收起的收起开关不可用；浮着的面板不能前后移。从右往左写时左右两栏的叫法对调。
- 管控：`layout.panels`（或整个 `layout` 分区）`hidden` 时没有这一页，`locked` 时表只读、说明换成文案 `locked`；锁定一块面板（外框的 `layoutPolicy`）只锁那一行。

### 「工具栏」分区

| 条目 | 键 | 编辑方式 | 缺省 | 何时出现 |
| --- | --- | --- | --- | --- |
| 按钮显示方式 | `toolbar.display` | 分段：图标、文字、图标和文字 | `icon` | 总有 |
| 显示工具栏 | `toolbar.visible` | 开关 | `true` | 总有 |
| 按钮 | `toolbar.layout` | 按钮表 | 不写即缺省排列 | 对话框给了 `toolbar` 的缺省排列与命令 |

工具栏的显隐与显示方式都由设置决定：`toolbarDisplayOf(settings)` 交给命令工具栏的 `setDisplay`；`toolbarVisibleOf(settings)` 为 `false` 时各款从外框的 `regions` 里去掉工具栏的区，命令仍能经快捷键与菜单执行。菜单栏常开，设置里没有关掉它的开关。

按钮表只管顶部工具栏：菜单栏、上下文菜单与选中工具条都不进用户定制，只由宿主的 `commandLayout` 改。

- **列什么**：对话框的 `toolbar` 是 `DesignerToolbarSettingsSource`：`{ defaults, commands }`，`defaults` 是缺省排列（各款 `arrangeCommands("toolbar", …)` 排出的分组，已含宿主 `commandLayout` 与扩展追加的那一组），`commands` 是其中每条命令的短文字、图标与快捷键（`DesignerToolbarCommandInfo`）。各款每轮更新时用 `toolbarSettingsSource(defaults, 命令表, 上下文)` 现算，命令表里没有的、此刻不存在（`visible` 为假）的跳过；文字取 `commandShortLabel`，按此刻的语言取，所以每编辑一步算出来的数据不变、表不重铺。
- **样子**：一组一块，组头是三态勾选框（全选、部分、全不选）与拖动把手，下面每条命令一行：勾选框（图标与名字）、快捷键、拖动把手。组与组之间、组里的命令都能拖，命令能从一组拖进另一组；键盘在把手上用空格拿起、方向键挪、空格放下。表下一颗「恢复默认」删掉这个键。组这一层是一个 [`<xh-sortable>`](/components/sortable)，组里的命令各是一个同 `group` 的 `<xh-sortable>`。
- **值**：`DesignerToolbarCustomization`，`{ groups, hidden? }`：`groups` 按用户的先后列出全部命令（含藏起的），藏起的写进 `hidden`，重新勾上时回到原位；整组藏起就是组里每条都在 `hidden` 里。
- **生效**：先 `arrangeCommands("toolbar", 命令表, 缺省排列, commandLayout)`，再 `applyToolbarCustomization(上一步的分组, toolbarCustomizationOf(settings))`。用户值里有、上一步的分组里已经没有的命令跳过，不抛错；同一个 id 写了两次只认第一次；分组里新有、用户值里没有的命令（后装的扩展）放在缺省排列里同组前面最近一条之后，没有就放在后面最近一条之前，整组都新就另起一组；空组去掉。
- **管控**：`toolbar.layout` 锁定时按钮表只读，藏掉时没有这张表；显示方式与显示工具栏不受影响。整个 `toolbar` 分区也能藏或锁。

| 函数 | 说明 |
| --- | --- |
| `toolbarCustomizationOf(settings)` | 设置里的 `toolbar.layout`；没写或形状不对时为 `undefined` |
| `mergeToolbarCustomization(arranged, customization)` | 合起缺省排列与用户定制，列出全部命令（含藏起的）；按钮表用它 |
| `applyToolbarCustomization(arranged, customization)` | 合起来以后去掉藏起的命令与空组，就是工具栏此刻的分组 |
| `toolbarSettingsSource(defaults, commands, context)` | 交给对话框 `toolbar` 的数据 |

### 「帮助」「快捷键」「关于」分区

这三页由只显示、不存值的条目组成：没有缺省值，编辑器不写设置，`resolveSettings` 里也不出现。条目的键分别是 `help.guide`（操作说明）、`help.<命令 id 的小驼峰写法>`（每颗钮一条）、`shortcuts.table` 与 `about.rows`，宿主可以按这些键用 `policy` 藏或锁。

| 页 | 对话框的属性 | 内容 |
| --- | --- | --- |
| 帮助 | `help: { notes?, actions? }`（`DesignerHelpSettings`） | `notes` 是几段操作说明（各款的文案，按语言取好）；`actions` 是几颗钮 `{ command, label }`，如「开始引导」（`start-tour`）、「打开文档」（`help`），点了派发 `settings-command`。两样都没有时没有这一页 |
| 快捷键 | `shortcuts: { groups }`（`DesignerShortcutsSource`） | 一张快捷键表，从命令表生成，不手写，见下文 |
| 关于 | `about: { product, version, license?, rows? }`（`DesignerAboutSettings`） | 产品、版本、界面库（XiHan.UI，即 `DESIGNER_SHELL_VERSION`）的版本与许可证，后面接 `rows`：扩展的 `about` 字段（附加包的版本与授权）由各款接在这里 |

各款与扩展的分区也能用这几种只显示的条目（`DesignerDisplayControl`，种类在 `DESIGNER_DISPLAY_CONTROL_KINDS` 里，`isDesignerDisplayControl(control)` 判断）：

| `control.kind` | 形状 |
| --- | --- |
| `note` | `{ kind: "note", paragraphs }`：几段纯文本 |
| `action` | `{ kind: "action", command, text }`：一颗钮，点了派发 `settings-command`；宿主锁定这一条时不可用 |
| `info` | `{ kind: "info", rows }`：名字与值的几行 |
| `shortcutTable` | `{ kind: "shortcutTable", groups }`：几组 `{ label, rows }`（`DesignerShortcutTableGroup`），每行 `{ label, keys }` |

**快捷键表**由 `shortcutSettingsSource(commands, context, { extensionCommands?, keys?, commonKeys? })` 现算：

- 凡有快捷键、此刻存在的命令一行，名字取 `commandShortLabel`，第二快捷键写在同一行；键铺成 [`<xh-kbd>`](/components/kbd)，按平台写。
- 分组（`DesignerShortcutGroupId`）依次判断：`extensionCommands` 里的归「扩展」，designer-shell 内置的命令（`DESIGNER_SHELL_COMMANDS`）归「通用」，四款共有的编辑命令（`DESIGNER_EDIT_COMMANDS`：`undo`、`redo`、`cut`、`copy`、`paste`、`delete`、`duplicate`、`select-all`）归「编辑」，其余归「本设计器」。`keys` 是本设计器不是命令的按键（`DesignerShortcutRow`），排在「本设计器」末尾。
- 「通用」组末尾补上四款都有的按键 `DESIGNER_COMMON_KEYS`：方向键微移（`nudge`）、Shift 加方向键大步微移（`nudgeLarge`）、按住空格拖动画布（`pan`）、F10 进出菜单栏（`menubar`）、Alt+F10 聚焦选中工具条（`selectionToolbar`）、Esc 取消（`cancel`）。

各款可以换掉「通用」末尾那几行：在 `DESIGNER_COMMON_KEYS` 基础上去掉本设计器没有的操作、改写说法不同的那一行，或另加几行，经 `commonKeys` 交进去。一行是 `DesignerCommonKey`：`{ id, keys, label? }`，`id` 是上面的内建几种（`DesignerCommonKeyId`）时可以不写 `label`，名字由对话框按语言取；另加的行必须写 `label`，不写时类型报错，`shortcutSettingsSource` 也抛 `TypeError`。不给 `commonKeys` 时用 `DESIGNER_COMMON_KEYS`；给空数组就没有这几行。

```ts
import { DESIGNER_COMMON_KEYS, shortcutSettingsSource } from "@xihan-ui/designer-shell";

// 看板上没有按住空格拖动画布；Shift 加方向键是把卡片改大或改小一格
const commonKeys = DESIGNER_COMMON_KEYS
  .filter(key => key.id !== "pan")
  .map(key => (key.id === "nudgeLarge" ? { ...key, label: t.shortcutResize } : key));
settingsDialog.shortcuts = shortcutSettingsSource(commands, context, { commonKeys });
```

### 设置对话框

`<xh-designer-settings>` 里是 [`<xh-dialog>`](/components/dialog)，左边竖排的分区页，右边按正文行宽逐条列出条目；分区页定高，换页时对话框不跳。宿主元素不占盒。

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `sections` | — | 各款与扩展的设置分区；没有可显示条目的分区不出现 |
| `general` | — | `false` 不要「基础」这一页 |
| `frame` | — | 设计器的外框；给了且有面板时有「布局」页 |
| `help` | — | 「帮助」页 |
| `shortcuts` | — | 「快捷键」页：`shortcutSettingsSource` 现算的快捷键表 |
| `about` | — | 「关于」页 |
| `toolbar` | — | 「工具栏」页：`{ defaults, commands }`（`toolbarSettingsSource` 现算）给了才有按钮表；不给只有显示方式与显示工具栏两条；`false` 不要这一页 |
| `settings` | — | 设置的值 |
| `policy` | — | 宿主的管控（`DesignerSettingsPolicy`）：键是条目键或分区 id，值 `hidden` 不显示、`locked` 只读并把说明换成文案 `locked`。各款设计器的 `settingsPolicy` 属性就是交到这里的同一份 |
| `editors` | — | 内建编辑方式之外的条目按 `control.kind` 用这里的编辑器（`DesignerSettingEditor`）；没登记的只显示值 |
| `open` | `open` | 对话框打开 |
| `section` | `section` | 当前显示的分区 id；不写或那一页不显示时显示第一页。点左边的页签时写回，不派发事件 |
| `translations` | — | 覆盖 `xh-designer-settings` 那一桶的文案 |

| 方法 | 说明 |
| --- | --- |
| `show(section?)` | 打开对话框，给了分区 id 就显示那一页 |

| 事件 | detail |
| --- | --- |
| `settings-change` | `{ key, value, settings }`：改了一条，`value` 为 `undefined` 表示删掉这个键、回到缺省值；`settings` 是改过之后的整份值，元素已经换成它 |
| `open-change` | `{ open }`：对话框自己要关上时（按 Esc、点遮罩或关闭钮）派发，元素已经换成这个状态；宿主写 `open` 不派发 |
| `settings-command` | `{ command }`：点了只显示条目里跑命令的钮。对话框开着时先收起，退场完、焦点回到打开它的元素后才派发；对话框已经关着时当场派发。这时开始的引导收起后焦点回到那里 |

对话框打开时内容搬到浮层根：主题、主题色等视觉轴经视觉桥跟着设计器根走；标题、字段与对话框自己的文案照它们在设计器里的原位取配置，设计器外面包一层局部 `<xh-config>` 时用的是那一层的语言与文案。

部件：`pages`、`items`、`unsupported`，只显示条目的 `note`、`note-paragraph`、`action`、`info`、`info-row`、`info-label`、`info-value`、`display`、`display-label`、`shortcuts`、`shortcut-group`、`shortcut-group-title`、`shortcut-row`、`shortcut-label`、`shortcut-keys`，布局页的 `panel-layout`、`panel-table`、`panel-row`、`panel-column`、`panel-icon`、`panel-label`、`panel-dock`、`panel-overlay`、`panel-move-glyph`、`layout-reset`，按钮表的 `toolbar-layout`、`toolbar-sortable`、`toolbar-group-head`、`toolbar-group-toggle`、`toolbar-command-toggle`、`toolbar-command-icon`、`toolbar-command-shortcut`、`toolbar-layout-reset`、`drop-indicator`。

文案键：对话框的 `title`、`sections`、`locked`；「基础」的 `general`、`theme`、`themeHint`、`themeFollow`、`themeSystem`、`themeLight`、`themeDark`、`brand`、`brandHint`、`brandFollow` 与各预设品牌名（`brandBlue` 等）、`statusBar`、`statusBarHint`、`autoSave`、`autoSaveHint`、`developer`、`developerHint`、`debugPagination`、`debugPaginationHint`、`debugRender`、`debugRenderHint`；「语言」的 `language`、`languageHint`、`languageDisplay`、`languageFollow`、`languageSystem`；「布局」的 `layout`、`layoutPanels`、`layoutPanelsHint`、`layoutColumns`、`layoutDocks`、`layoutVisible`、`layoutDock`、`layoutMoveUp`、`layoutMoveDown`、`layoutMinimized`、`layoutReset`；「工具栏」的 `toolbar`、`toolbarDisplay`、`toolbarDisplayHint`、`toolbarDisplayIcon`、`toolbarDisplayText`、`toolbarDisplayBoth`、`toolbarVisible`、`toolbarVisibleHint`、`toolbarLayout`、`toolbarLayoutHint`、`toolbarGroups`、`toolbarGroup`、`toolbarGroupToggle`、`toolbarCommands`、`toolbarCommandToggle`、`toolbarMove`、`toolbarLayoutReset`；其余三页的 `help`、`helpGuide`、`shortcuts`、`shortcutsCommon`、`shortcutsEdit`、`shortcutsDesigner`、`shortcutsExtensions`、`keyNudge`、`keyNudgeLarge`、`keyPan`、`keyMenubar`、`keySelectionToolbar`、`keyCancel`、`about`、`aboutProduct`、`aboutVersion`、`aboutUi`、`aboutLicense`。

### 落到设计器上

`createDesignerSettingsHost(options)` 返回 `DesignerSettingsHost`：`{ load, save, apply, localeConfig, dispose }`。

| 选项（`DesignerSettingsHostOptions`） | 说明 |
| --- | --- |
| `root` | 设计器根：主题写成它的 `data-theme`，主题色写成它的 `data-brand`，只作用于设计器 |
| `locale` | `(language) => 配置或它的 Promise`：选了语言时这台设计器用的配置，通常是 `loadDesignerLocale(language)` 再并上本款的同语言包。不给时语言那一条不生效 |
| `onLocaleChange` | `localeConfig` 换了时调用（语言换了、跟随系统时系统语言变了、`dispose` 时回到跟随页面），设计器据此重画自己 |
| `storageKey` | 设置存在根所在窗口 localStorage 的哪个键下；不给就不读写 |
| `onStorageError` | 读写失败（无痕窗口、配额满、内容不是对象）时回调 `{ operation, key, error }`，设置留在内存里。给了 `storageKey` 就必须给，否则抛 `TypeError` |

- `apply(settings)`：主题跟随页面时把根的 `data-theme` 还原成接手前的值，跟随系统时按 `prefers-color-scheme` 写、系统改了跟着改；主题色是 UI 的预设品牌就直接写它；别的颜色经 `@xihan-ui/tokens` 的 `registerBrand` 在根所在的文档里注册成这台设计器自己的品牌（id 形如 `xh-designer-brand-<n>`），换走时撤销；取不出品牌梯度的值不生效，按跟随页面处理。
- `data-brand` 要与 `data-theme` 在同一个元素上才换得动品牌：主题跟随页面又选了主题色时，根上照抄外层的 `data-theme`（外层没写就是亮色）。根上新写了主题时，语义令牌在这里重新声明，外层的 `data-contrast` 也一并照抄。外层这两个属性变了，根上跟着改。
- `apply(settings)` 也按语言那一条换 `localeConfig`：跟随页面当场换回空对象；选了语言或跟随系统时调 `locale` 取配置，取到后记下、通知根下的子树重画，再调 `onLocaleChange`；取的期间又换了语言，只落最后要的那一种；取配置失败时语言留在原来那一种，错误照样抛出。跟随系统时盯着窗口的 `languagechange`。
- `localeConfig`：设计器根此刻的语言配置，跟随页面时是空对象。
- `save(settings, sections?)`：`sections` 里标了 `secret` 的文本条目不存。
- `load()`：没给存储键、没存过或读不出时是空对象。
- `dispose()`：撤掉跟随系统与外层的监听、注册的主题色，根上的 `data-theme`、`data-brand`、`data-contrast` 还原成接手前的样子，`localeConfig` 回到空对象。

## 导入字段

`<xh-designer-field-import>` 从一份 JSON 样例或一份 [JSON Schema](https://json-schema.org/) 导入字段树。里面是 `<xh-dialog>`：上面一排来源页签，下面是预览表，用户勾选、改显示名与类型后按「导入」。推断用 `@xihan-ui/designer-kit/field-inference`，全在本机做，不发请求。对话框不改设计器的字段，派发 `fields-import`，由设计器自己换上。宿主元素不占盒。

```ts
const dialog = document.createElement("xh-designer-field-import");
dialog.fields = designer.fields; // 现有字段：不为空时出「合并 / 替换」
dialog.contents = ["text", "image", "barcode", "qrcode"]; // 给了才有「内容」列
dialog.inference = { detectImages: true };
dialog.offerSample = true;
dialog.addEventListener("fields-import", (event) => {
  designer.fields = event.detail.fields;
  if (event.detail.sample !== undefined)
    designer.sampleData = event.detail.sample;
});
dialog.show();
```

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `sources` | — | 扩展登记的字段来源（designer-kit 的 `DesignerFieldSource`），按 `order` 排在内置两页之后；id 与内置页重名时抛 `TypeError` |
| `fields` | — | 现有字段：不为空时出「合并 / 替换」（缺省合并），合并时预先标出同名而种类不同的字段 |
| `contents` | — | 给了才有「内容」列，值字段的内容种类只能在这几种里选；不给时保留推断出的内容 |
| `inference` | — | 推断选项，交给 `inferDataFields`；JSON Schema 只用其中的 `rootName` 与 `maxDepth`。换了它当场重新推断 |
| `offerSample` | `offer-sample` | 内容带样例时出「同时作为示例数据」，出现时缺省勾上；`offerSample` 本身缺省 `false` |
| `open` | `open` | 对话框打开 |
| `source` | `source` | 当前显示的页：`sample`、`json-schema`（`DESIGNER_FIELD_IMPORT_SOURCES`）或字段来源的 id；不写或找不到时显示第一页 |
| `translations` | — | 覆盖 `xh-designer-field-import` 那一桶的文案 |

| 方法 | 说明 |
| --- | --- |
| `show(source?)` | 打开对话框，给了页 id 就显示那一页 |

| 事件 | detail |
| --- | --- |
| `fields-import` | `DesignerFieldImportDetail`：`{ fields, mode, source, sample?, annotations }`。用户按了「导入」，对话框随即关上。`fields` 已按勾选、显示名、类型、内容与合并 / 替换算好；`mode` 在现有字段为空时恒为 `replace`；`sample` 只在内容带样例、又勾了「同时作为示例数据」时有；`annotations` 是推断出的注解（说明、必填、候选值等），键是 `formatJsonPath(字段路径)` |
| `open-change` | `{ open }`：按 Esc、点遮罩、关闭钮、取消或导入时对话框关上，元素已经换成这个状态 |

- 内置两页各有一个多行输入框，下面是读文件的投放区：把 `.json` 文件拖进来或点它选一个，文件在本机读进输入框。输入一变就解析；解析失败时写出第几行第几列与原因（`@xihan-ui/core/json` 的 `parseJsonText`），预览表收起，导入钮不可用。在两页之间切换，各页输入的文字保留。
- 字段来源页切到时才建，切走或对话框关上时中止并销毁，它交来的内容一并清掉；`fail(message)` 给的话写在页下。
- 预览表一个字段一行，下级按层级缩进：勾选框、字段名、显示名输入框、类型下拉（值字段才有，对象与列表写种类）、内容下拉。去掉一行就连同它的下级一起不导入，下级的控件不可用。内容换了时，路径没变的行保留用户改过的显示名、类型与内容。表下列出推断说明（如「列表里是单个值，导入为没有子字段的列表」）与合并时种类不同的字段。
- 每次打开都从空白开始。
- 内置命令 `import-fields` 打开它。

部件：`source`、`input`、`file`、`error`、`preview`、`row`、`column`、`include`、`name`、`label`、`type`、`kind`、`content`、`empty`、`notes`、`note`、`options`、`mode`、`sample`、`cancel`、`import`。

文案键：`title`、`sources`、`sample`、`schema`、`sampleInput`、`schemaInput`、`readFile`、`readFileFailed`、`parseError`、`parseErrors`、`preview`、`empty`、`columns`、`kinds`、`types`、`contents`、`include`、`labelOf`、`typeOf`、`contentOf`、`notes`（推断说明按 designer-kit 的说明码各一条）、`noteAt`、`conflict`、`mode`、`merge`、`replace`、`useSample`、`cancel`、`import`。英文表是 `DESIGNER_FIELD_IMPORT_EN_US`。

## JSON 编辑

`<xh-designer-json-editor>` 编辑整份模板的 JSON。里面是 `<xh-dialog>`：一个等宽字体、不折行的多行编辑框，下面是解析失败的说明与问题列表（`<xh-designer-issues>`），底边是格式化、复制、取消与应用。对话框不改设计器的文档，派发 `json-apply`，由设计器自己换上；四款把它作为一步进撤销栈。宿主元素不占盒。

```ts
const editor = document.createElement("xh-designer-json-editor");
editor.value = designer.schema; // 每次打开都从它写起，缩进两格
editor.validate = value => issuesOf(migrate(value)).map(issue => ({ issue, message: t(issue) }));
editor.readonly = designer.readonly;
editor.addEventListener("json-apply", event => designer.replaceDocument(event.detail.value));
editor.show();
```

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `value` | — | 打开时编辑框里的 JSON（设计器此刻的整份文档） |
| `validate` | — | `DesignerJsonValidator`：`(value) => DesignerIssueItem[]`。各款先走读入迁移、再走自己的校验，与粘贴整份模板同一套，换好文字交回来。不给时只查能不能解析 |
| `readonly` | `readonly` | 只读：能看、能复制，不能改，也没有「应用」 |
| `open` | `open` | 对话框打开 |
| `translations` | — | 覆盖 `xh-designer-json-editor` 那一桶的文案 |

| 方法 | 说明 |
| --- | --- |
| `show()` | 打开对话框 |

| 事件 | detail |
| --- | --- |
| `json-apply` | `{ value }`：用户按了「应用」，对话框随即关上。只有文字解析得了、没有错误级问题、又与此刻的 `value` 不同时「应用」才可用 |
| `open-change` | `{ open }`：按 Esc、点遮罩、关闭钮、取消或应用时对话框关上，元素已经换成这个状态 |

- 文字一变就重新解析并交给 `validate`。解析失败时编辑框标成 invalid，写出第几行第几列与原因，后面一颗「转到出错处」把光标放过去。
- 点问题列表的一条，光标选中那个路径在文字里的值（`@xihan-ui/core/json` 的 `locateJsonPath`），编辑框滚到那一行；路径在文字里没有时退到最近的上级。整块的对象或数组只选它起头的那一行。
- 格式化按两格缩进重写文字，文字已经是这个样子时不可用；只读时文字总是格式化好的，所以格式化钮不可用。
- 打开时落焦在编辑框，光标在开头、滚到顶，不全选。
- 复制把编辑框里的文字写进剪贴板（`@xihan-ui/core/clipboard` 的 `writeToClipboard`，要安全上下文），钮旁写一句「已复制」或「复制失败」，再改文字时清掉。
- 每次打开都从 `value` 重新写起，没应用的改动丢掉。
- 内置命令 `edit-json` 打开它。

部件：`input`、`error`、`go-to-error`、`issues`、`actions`、`tools`、`format`、`copy`、`status`、`confirm`、`cancel`、`apply`。

文案键：`title`、`input`、`parseError`、`parseErrors`、`goToError`、`issues`、`format`、`copy`、`copied`、`copyFailed`、`apply`、`cancel`。英文表是 `DESIGNER_JSON_EDITOR_EN_US`。

`locateJsonPath(text, path)` 在 JSON 文本里找路径指向的值，返回 `{ start, end, line, column }`：值在文本里的起止下标与起点的行列（从 1 数起，换行的算法同 `parseJsonText`）。路径写法同 `getJsonAt`，空路径指整个值；文本不是合法 JSON 或路径走不通时为 `undefined`；对象里键重复时取最后一个，与 `JSON.parse` 一致。

## 新手引导

`<xh-designer-tour>` 是设计器的新手引导：库内 [`<xh-tour>`](/components/tour) 包一层，零件的通用步骤加上各款与扩展的步骤，按 `order` 排，一步步高亮外框里的面板、区或工具栏上的命令。放在设计器元素里、外框旁边；宿主元素不占盒。

```ts
import { collectTourSteps, resolveTourSteps, tourDoneOf } from "@xihan-ui/designer-shell";

const steps = collectTourSteps([productExtension, ...extensions]); // id 重名时抛 DesignerExtensionError
const tour = document.createElement("xh-designer-tour");
tour.frame = frame;
tour.steps = resolveTourSteps(steps, context); // 每轮按上下文取文字、过一遍 when
designerRoot.append(tour);
tour.addEventListener("tour-end", () => writeSetting("help.tourDone", true));
if (autoTour && !tourDoneOf(settings))
  tour.start(); // 第一次连上文档、画布铺好之后；同一页已有引导开着时不开始
// 用户手动开始（start-tour、帮助页的「开始引导」）写 tour.start({ force: true })，先收起同一页别的引导
```

### 步骤

`DesignerTourStep` 的字段：

| 字段 | 说明 |
| --- | --- |
| `id` | 全局唯一：零件的写 `shell.<名>`，各款写 `<产品>.<名>`，扩展写扩展 id 加点 |
| `target` | 要高亮的目标（`DesignerTourTarget`），不给就不锚定、浮层居中：`{ panel, part? }` 一块面板（先翻到它这一页；给了 `part` 就是面板里 `data-part` 为它的节点）；`{ command }` 工具栏上这条命令的按钮，收在「更多」里时是「更多」钮；`{ region }` 外框的区（`menubar`、`toolbar`、`canvas`、`status`）；`{ menubar }` 菜单栏上这张菜单的入口，窄屏时是那颗「菜单」钮；`{ selector }` 设计器元素里的任意节点 |
| `title`、`description` | 标题与说明，可以是按上下文现算的函数 |
| `placement` | 浮层相对目标的首选位置，缺省 `bottom` |
| `order` | 排序，缺省 0：零件的通用步骤见下，各款从 100 起，扩展从 200 起；同值按登记顺序 |
| `when` | 返回 `false` 时跳过，如只读模式下的编辑步骤 |

通用步骤（文案在 `xh-designer-tour` 那一桶）：

| id | `order` | 目标 |
| --- | --- | --- |
| `shell.welcome` | 0 | 居中 |
| `shell.menubar` | 5 | 菜单栏区：各张菜单里有什么，F10 进出菜单栏 |
| `shell.toolbar` | 10 | 工具栏区 |
| `shell.palette` | 20 | 物料面板 |
| `shell.canvas` | 30 | 画布区 |
| `shell.properties` | 40 | 属性面板 |
| `shell.issues` | 50 | 问题面板 |
| `shell.status` | 60 | 状态栏 |
| `shell.settings` | 900 | 「文件」菜单的入口：设置在「文件」菜单里、引导能从「帮助」重新开始；外框没有菜单栏时跳过 |

目标面板隐藏、区不在外框里或没有内容、命令没有按钮、菜单不在菜单栏上的那一步跳过，所以没有物料面板的设计器自然少一步，各款补自己的步骤即可。

| 函数 | 说明 |
| --- | --- |
| `resolveTourSteps(steps, context)` | 按上下文取好文字、过一遍 `when`，得到交给零件的 `DesignerTourStepView[]`；顺序不变 |
| `collectTourSteps(sources)` | 合起各来源（`DesignerTourStepSource`：`{ id, tourSteps? }`，扩展的 `tourSteps` 字段就是这个形状）的步骤，保持登记顺序。id 重名或用了留给零件的 `shell.` 前缀时抛 `DesignerExtensionError`，名字空间 `tour-step` |
| `tourDoneOf(settings)` | 设置里 `help.tourDone`（`DESIGNER_TOUR_DONE_KEY`）为 `true`：引导已经完成或跳过过，不再自动开始。这个键不对应设置对话框里的条目 |

### 引导元素

| 属性 | attribute | 说明 |
| --- | --- | --- |
| `frame` | — | 设计器的外框：解析目标、判断面板显隐，进入一步前经 `revealPanel` 把面板亮出来 |
| `steps` | — | 各款与扩展的步骤（`resolveTourSteps` 取好的） |
| `builtin` | `builtin` | 带上通用步骤，缺省 `true`；attribute 写 `"false"` 不带 |
| `translations` | — | 覆盖 `xh-designer-tour` 那一桶的文案 |

| 方法与只读属性 | 说明 |
| --- | --- |
| `start(options?)` | 从第一步开始；没有能走的步骤时返回 `false`。自己正开着时从头再来并返回 `true`。同一页里已有别的引导开着时缺省不开始、返回 `false`（自动开始用这个）；`{ force: true }` 先收起那一个再开始（用户手动开始用这个） |
| `stop()` | 收起引导 |
| `plannedSteps()` | 此刻会走的各步：排好序、去掉了走不了的 |
| `running` | 引导此刻开着 |

| 事件 | detail |
| --- | --- |
| `tour-end` | `{ reason, step }`：引导收起了。`reason` 是 `complete`（走完）、`skip`（跳过或 Esc）或 `close`（关闭钮或 `stop()`）；`step` 是收起时那一步的 id。各款收到后把 `help.tourDone` 写成 `true` |

- 浮层里依次是标题、说明、「第几步，共几步」、一步一个的圆点，底部一行跳过、上一步与下一步（最后一步写「完成」），右上角关闭钮；键盘与读屏照 `<xh-tour>`。
- 引导限在外框里（`<xh-tour>` 的 `boundary` 是外框）：遮罩只盖外框，高亮框连同暗幕裁在外框里，居中的那步摆在外框中间，气泡以外框为界避让；页面别处照常可读可点，焦点不困在气泡里。同一页同时只有一个引导开着。
- 窄屏时，目标面板收在抽屉里的那步把抽屉打开，抽屉排在引导之下，Esc 仍先收引导；抽屉滑进来之后高亮框按面板滑到的位置重新量。换到目标不在抽屉里的一步、以及引导收起时，抽屉还原成开始引导时的样子。元素从文档上摘下时引导一并收起。
- 收起时焦点回到开始引导时持有它的元素；那个元素已不在文档里时，退回外框画布区里能聚焦的第一个（画布区没有就取外框里的第一个）。

部件：`tour`、`actions`。

文案键：`prev`、`next`、`finish`、`skip`、`close`、`progress`，以及各通用步骤的 `welcomeTitle`、`welcomeDescription`、`menubarTitle`、`menubarDescription`、`toolbarTitle`、`toolbarDescription`、`paletteTitle`、`paletteDescription`、`canvasTitle`、`canvasDescription`、`propertiesTitle`、`propertiesDescription`、`issuesTitle`、`issuesDescription`、`statusTitle`、`statusDescription`、`settingsTitle`、`settingsDescription`。英文表是 `DESIGNER_TOUR_EN_US`。

## 命令与菜单栏

命令的形状、合并查重与快捷键命中在 designer-kit（见[设计器内核](./designer-kit#命令)）。这里把命令表铺成界面：工具栏、上下文菜单与菜单栏。命令表 `DesignerCommandTable` 是 id 到命令的 `Map`，通常由 `extensionCommands(host.list)` 得来，内置在前。

工具栏、上下文菜单与选中工具条的排列用 `commandLayout`（`DesignerCommandLayout`）：位置 → 若干组命令 id，内置命令与扩展命令混排。

```ts
import { arrangeCommands, createCommandToolbar, renderCommandMenu, runCommand } from "@xihan-ui/designer-shell";

const commands = extensionCommands(host.list); // designer-kit，内置在前
const toolbar = createCommandToolbar(document, { display: "icon" });
toolbar.update(arrangeCommands("toolbar", commands, BUILTIN_TOOLBAR, designer.commandLayout), commands, context, t.toolbar);

renderCommandMenu(menuContent, arrangeCommands("menu:node", commands, BUILTIN_NODE_MENU, designer.commandLayout), commands, context, { platform });
menu.addEventListener("item-select", event => runCommand(commands, event.detail.value, context));
```

| 函数 | 说明 |
| --- | --- |
| `arrangeCommands(placement, commands, defaults, layout?)` | 排出某个位置的分组（工具栏、`menu:<主体>` 的上下文菜单、`selection:<主体>` 的选中工具条都用它）：`layout` 写了这个位置就只用它；否则用 `defaults`（各款内置的缺省排列），再把 `placement` 含这个位置、又不在缺省排列里的命令按登记顺序追加成一组。排列里写了没登记的命令 id 时抛 `TypeError` |
| `runCommand(commands, id, context)` | 命令存在、有 `run`、此刻存在（`visible`）且可用才执行，返回是否执行了 |
| `commandLabel(command, context)` | 命令的文字 |
| `commandShortLabel(command, context)` | 短文字：没给 `shortLabel` 时同 `label` |
| `commandEnabled(command, context)` | 此刻能否执行 |

### 命令工具栏

`createCommandToolbar(document, options?)` 建一条 [`<xh-toolbar>`](/components/toolbar)，外面包一个委托模式的 [`<xh-tooltip>`](/components/tooltip)，返回 `CommandToolbar`：

| 选项（`CommandToolbarOptions`） | 缺省 | 说明 |
| --- | --- | --- |
| `display` | `icon` | 按钮显示方式（`CommandToolbarDisplay`）：`icon`、`text` 或 `both`；没有图标的命令在 `icon` 档也显示文字 |
| `orientation` | `horizontal` | `vertical` 时按钮上下排，提示、弹层与菜单在按钮的行首一侧弹出，放不下的按高度收进「更多」 |
| `platform` | 当场测 | 快捷键写法的平台，同 designer-kit 的 `KbdPlatform` |
| `overflow` | `menu` | 放不下的钮收进行尾的「更多」菜单；`external` 时由调用方列在别处，自己的「更多」钮不占位、看不见（只留作弹层与菜单的锚点），收起的条目变了时外壳派发冒泡的 `overflow-change`（没有 detail） |

| 成员 | 说明 |
| --- | --- |
| `element` | 外面那层提示外壳，布局上不占盒子；放进外框的 `toolbar` 区或上下文工具条 |
| `toolbar` | 里面那条 `<xh-toolbar>` |
| `update(groups, commands, context, label)` | 分组变了才重铺按钮；文字、图标、`aria-label`、`aria-keyshortcuts`、可用、`aria-pressed`（开关式命令）与 `data-tone`（命令的语气）每次刷新。`label` 是工具栏的名字 |
| `display()` / `setDisplay(display)` | 此刻的显示方式；换显示方式不重铺按钮，「更多」里的条目按新的宽度重新收放 |
| `open(id)` / `close()` / `opened()` | 打开一条弹层命令或菜单命令（给快捷键用：在命令的 `run` 里调它；不是这两类命令、不在工具栏上或此刻不可用时返回 `false`）；关掉开着的那一个；开着的命令 id |
| `overflowed()` / `activate(id)` | `external` 时此刻收起的命令 `{ id, label, disabled }`；照点按钮那样执行一条 |

- 点击按钮执行命令（此刻不可用的不执行）；放不下的收进「更多」，图标与语气随按钮带进菜单项。
- 不可用的按钮写 `aria-disabled="true"`，照样能停焦点：命令执行后自己变得不可用时（如把撤销撤到底），焦点留在按钮上，方向键接着走，快捷键照样传到设计器。
- 按钮上看得见的是短文字（`shortLabel`），名字仍是全名。短文字要出现在 `label` 里，开发期发现不在时报一条 `core.warn` 告警，一条命令只报一次。
- 悬停或键盘聚焦到按钮时，提示显示命令的文字与快捷键；文字看得见时只给带快捷键的按钮提示。`aria-keyshortcuts` 按平台写成规范写法（如 `Control+Shift+Z`），第二快捷键依次接在后面，提示只显示第一条。

**弹层命令与菜单命令**（命令的 `panel` 与 `menu`，见[设计器内核](./designer-kit#弹层命令与菜单命令)）在工具栏上的样子：

- 点按钮打开锚在它上面的 [`<xh-popover>`](/components/popover) 或 [`<xh-menu>`](/components/menu)（横排在按钮下方起始侧，竖排在行首一侧），再点一下收起，点别的弹层或菜单命令是换过去。弹层的内容与菜单都以命令文字命名；弹层里放 `panel` 建出的元素，开着时每次 `update` 调它的 `update`，收起后调 `destroy`；菜单每次 `update` 按上下文重算条目与勾选。
- 按钮收在「更多」里时，从「更多」菜单里点它，打开的是同一块面板或同一张菜单，锚在「更多」钮上。开着的时候工具栏宽窄变化把它收进或放出「更多」，弹层与菜单跟着换锚点，不关掉。
- 锚点按钮上的 `aria-haspopup`、`aria-expanded`、`aria-controls` 由弹层与菜单在展开期间写上，收起后还原；Esc 或点在外面收起时焦点回到锚点。
- 重铺按钮、命令不在了或此刻不可用时，开着的弹层与菜单关掉。
- 菜单里写成命令 id 的开关式命令是复选条目，勾照那条命令此刻的状态，点了执行它；菜单仍开着时按点过之后的上下文重算条目与勾选。

### 上下文菜单

`renderCommandMenu(content, groups, commands, context, { platform? })` 把分组铺成 [`<xh-context-menu>`](/components/context-menu) 内容里的条目，组间一条分隔线：

- 条目的值是命令 id；不可用的写 `aria-disabled`，命令的语气写 `data-tone`，带图标的在文字前铺 `item-icon`，带快捷键的在行尾写提示（只写主快捷键）并写进 `aria-keyshortcuts`（第二快捷键接在后面）。
- `platform` 是 `mac` 或 `other`，缺省 `other`。
- 此刻不存在的命令不铺；分组里有没登记的 id 时抛 `TypeError`。没有 `run` 的弹层命令与菜单命令只能放在工具栏上，排进上下文菜单时也抛 `TypeError`。

两种铺法用到的库内元素按需注册。

### 内置命令

四款共有的命令由两个工厂给出，各款把它们并进自己的内置扩展；宿主不要哪一条，用 `commandLayout` 排掉。

`designerShellCommands(options)`（`DesignerShellCommandsOptions`）按给了哪些选项生成命令，id 在 `DESIGNER_SHELL_COMMANDS` 里：

| 命令 | 要给的选项 | 快捷键 | 缺省位置 | 说明 |
| --- | --- | --- | --- | --- |
| `save` | `save` | Mod+S | `menubar:file` | 通常派发各款的 `save` 事件 |
| `panels` | `frame` | — | `toolbar`、`menubar:view` | 菜单命令：逐块面板一项（外框的 `panelEntries()`，勾选的显示，锁定的不可点，选中经 `togglePanel` 开关），分隔线后是下面三条；没有面板条目时不可用 |
| `panels-toggle-all` | `frame` | Mod+\ | 「面板」菜单里 | 显示或隐藏所有面板；全部面板都锁定时不可用 |
| `panels-restore` | `frame` | Mod+Shift+\ | 「面板」菜单里 | 还原面板显隐 |
| `layout-reset` | `frame` | — | 「面板」菜单里 | 恢复默认布局 |
| `pan-tool` | `frame` | H | `toolbar`、`menubar:view` | 开关式，按下状态跟着外框的 `canvasTool`，执行时在 `select` 与 `pan` 之间切换 |
| `settings` | `openSettings` | Mod+, | `menubar:file` | 打开设置对话框 |
| `shortcuts` / `about` | `openSettings` | — | `menubar:help` | 翻到快捷键页、关于页 |
| `help` | `helpUrl` | — | `menubar:help` | 在新窗口打开各款文档站的帮助页；`helpUrl` 返回 `undefined` 时不可用 |
| `import-fields` | `openFieldImport` | — | 不排位置 | 打开导入字段对话框；`fieldImportDisabled` 返回 true 时不可用。各款放进面板的操作区或菜单 |
| `edit-json` | `openJsonEditor` | Mod+Shift+J | `menubar:edit` | 打开 JSON 编辑框，只读时也能打开；同时给了 `settings` 时只在开发者模式开着时存在 |
| `start-tour` | `startTour` | — | `menubar:help` | 开始新手引导 |
| `show-toolbar` / `show-status-bar` | `settings` | — | 「外观」子菜单里 | 开关式：勾选读 `toolbar.visible`、`general.statusBar`，执行时取反经 `settings.change(context, key, value)` 写回；`settings.policy` 里藏起或锁定了那一条（或它所在的分区）时不可用 |
| `appearance` | `settings` | — | `menubar:view` | 菜单命令「外观」，点开就是上面两条 |

- `frame` 是返回外框的函数；它返回 `undefined` 时，要外框的那五条都不可用。
- `settings` 是 `{ read, change, policy? }`。菜单栏常开，没有它的开关。
- 文案取 `translations`（`xh-designer-commands` 那一桶）；图标由各款从 [`@xihan-ui/icons`](/guide/icons) 传入 `icons`，键是 `DESIGNER_SHELL_COMMANDS` 的键名（`save`、`panels`、`panTool` 等）。

`designerHistoryCommands({ history, disabled?, translations, historyTranslations, confirm, announce?, icons? })`（`DesignerHistoryCommandsOptions`）给出撤销、重做与清空历史，id 在 `DESIGNER_HISTORY_COMMANDS` 里：

| 命令 | 快捷键 | 缺省位置 | 说明 |
| --- | --- | --- | --- |
| `undo` | Mod+Z | `toolbar` | 全名带上下一步的说明，如「撤销：添加卡片」，短文字仍是「撤销」 |
| `redo` | Mod+Shift+Z，另认 Ctrl+Y | `toolbar` | 同上 |
| `clear-history` | — | 不排位置 | 危险语气，由历史面板或 `commandLayout` 放置；没有步骤时不可用；执行时先经 `confirm(context, { title, content, okText, tone })`（`DesignerHistoryConfirm`）弹确认框，确定后才清空 |

- `history(context)` 返回设计器的历史栈（`DesignerHistoryCommandTarget`，designer-kit 的 `History` 直接合用）；返回 `undefined`、在事务中（如拖动）或 `disabled` 返回 true 时三条都不可用。
- 三条做完都经 `announce(context, message)` 礼貌级地读一句。
- 文案取 `translations`（`xh-designer-commands` 那一桶的 `undo`、`redo`、`undoWith`、`redoWith`、`clearHistory`）与 `historyTranslations`（`xh-designer-history` 那一桶）；`icons` 的键是 `undo`、`redo`、`clearHistory`。

`designerPanelCommands({ panels, frame })`（`DesignerPanelCommandsOptions`）给每块面板一条开关命令 `panel:<面板 id>`（`designerPanelCommandId(id)`）：文字取面板标题，`checked` 是它此刻看得见，执行即 `togglePanel`；不上工具栏、不带快捷键，给 `commandLayout`、引导与扩展用。外框里没有这块面板或宿主锁定了它时不可用。`panels` 列设计器登记的面板与画布浮动件，含扩展登记的。

**命令文案**：四款都有的通用命令收在 `xh-designer-commands` 一桶里，产品专属的命令写在各款自己的语言包里：

- 编辑：`undo`、`redo`、`undoWith(label)`、`redoWith(label)`、`clearHistory`、`cut`、`copy`、`paste`、`duplicate`、`delete`、`selectAll`。
- 排列：`alignLeft`、`alignCenter`、`alignRight`、`alignTop`、`alignMiddle`、`alignBottom`、`distributeHorizontal`、`distributeVertical`、`bringToFront`、`bringForward`、`sendBackward`、`sendToBack`。
- 视图：`zoomIn`、`zoomOut`、`zoomToFit`、`zoomToActual`、`design`、`preview`、`panels`、`panelsToggleAll`、`panelsRestore`、`layoutReset`、`panTool`、`showToolbar`、`showStatusBar`、`appearance`。
- 内置命令：`save`、`settings`、`shortcuts`、`about`、`help`、`importFields`、`editJson`、`startTour`。
- 草稿：`draftFound(time)`、`draftFoundDescription`、`draftRestore`、`draftDiscard`。
- 名字：命令工具栏的 `toolbar`，菜单栏的 `menubar`、窄屏那颗钮上的 `menu`，四张菜单的 `menuFile`、`menuEdit`、`menuView`、`menuHelp`。

```ts
import { DESIGNER_COMMANDS_EN_US, DESIGNER_HISTORY_EN_US } from "@xihan-ui/designer-shell";
import { XhConfigController } from "@xihan-ui/web-components/authoring";

const config = new XhConfigController(designer);
const t = config.translations("xh-designer-commands", DESIGNER_COMMANDS_EN_US); // t.undo、t.alignCenter……
const history = config.translations("xh-designer-history", DESIGNER_HISTORY_EN_US); // 给 designerHistoryCommands 的 historyTranslations
```

### 菜单栏

菜单栏放通用的功能：保存、设置、关于、帮助这类，按菜单分组。命令照样来自命令表，用 `placement` 的 `menubar:<菜单 id>` 或排列落进某张菜单。

```ts
import { arrangeMenubar, collectMenubarMenus, createCommandMenubar, designerMenubarLayout, designerMenubarMenus } from "@xihan-ui/designer-shell";

const menubar = createCommandMenubar(document, { menuIcon: MenuIcon });
menubar.element.slot = "menubar";
frame.append(menubar.element);

// 内置四张在前，扩展的在后；每轮更新时排一次、铺一次
const menus = collectMenubarMenus(designerMenubarMenus({ translations: () => t }), host.list);
menubar.update(arrangeMenubar(menus, commands, designerMenubarLayout(commands), designer.commandLayout), commands, context, t);
```

| 函数 | 说明 |
| --- | --- |
| `designerMenubarMenus({ translations })` | 内置的四张菜单 `{ id, label, order }`（`DesignerMenubarMenu`）：文件 `file`（0）、编辑 `edit`（10）、视图 `view`（20）、帮助 `help`（90），名字取 `menuFile`、`menuEdit`、`menuView`、`menuHelp`；id 也在 `DESIGNER_MENUBAR_MENUS` 里 |
| `designerMenubarLayout(commands)` | 认得的命令在四张菜单里的缺省排列（`DesignerMenubarLayout`），只留命令表里有的，空组去掉，见下表 |
| `arrangeMenubar(menus, commands, defaults, layout?)` | 排出菜单栏，返回 `ArrangedMenubarMenu[]`：`{ menu, groups }`。菜单按 `order` 排（不写按 50，同值按登记顺序）；每张菜单照 `arrangeCommands` 的规则，位置是 `menubar:<菜单 id>`：`layout` 写了就只用它（给空数组就不要这张菜单），否则用 `defaults` 里这张菜单的排列，`placement` 落在这张菜单、又不在排列里的命令按登记顺序成一组，排在缺省排列的最后一组之前（缺省排列不到两组时接在后面）。没有命令的菜单不出现；排列里写了没登记的命令 id 时抛 `TypeError` |
| `collectMenubarMenus(builtins, sources)` | 合起内置菜单与各来源（`DesignerMenubarMenuSource`：`{ id, menubarMenus? }`）登记的菜单，内置在前。菜单 id 与内置的或彼此重名时抛 `DesignerExtensionError`，名字空间 `menubar-menu` |
| `createCommandMenubar(document, { platform?, menuIcon? })` | 建菜单栏，返回 `CommandMenubar`：`{ element, menubar, update }`，见下文 |

| 菜单 | 缺省排列（组之间是分隔线） |
| --- | --- |
| 文件 | `save` / `open-file` / `settings` |
| 编辑 | `undo`、`redo` / `cut`、`copy`、`paste`、`delete`、`duplicate` / `select-all` / `edit-json` |
| 视图 | `design`、`preview` / `zoom-in`、`zoom-out`、`zoom-to-fit`、`zoom-to-actual` / `pan-tool` / `panels`、`appearance` |
| 帮助 | `start-tour`、`help`、`shortcuts` / `about` |

`open-file`、`design`、`zoom-in` 这类不是零件给的命令，由各款用同一个 id 登记；命令表里没有的不列。

`createCommandMenubar` 建一条数据模式的 [`<xh-menubar>`](/components/menubar)（`menubar`），外面一层外壳（`element`，`data-scope="designer-menubar"`）。`update(menus, commands, context, labels)` 按排好的菜单铺：

- 每张菜单一个入口，条目带图标、快捷键提示（按 `platform` 写，如 `Ctrl+S`、`⌘S`）、`aria-keyshortcuts`（含第二快捷键）与不可用，组与组之间一道分隔线；条目的值是 `<菜单 id>/<命令 id>`，名字用命令的 `label`，不用 `shortLabel`。
- 开关式命令是勾选条目，选中即收起；菜单命令（如「面板」「外观」）是子菜单，勾选与单选照菜单命令此刻的状态；弹层命令不进菜单栏（菜单条目当不了弹层的锚点），开发期报一条 `core.warn` 告警。
- 选中条目执行命令（此刻不可用的不执行），子菜单的条目交给菜单命令的 `select`。
- 数据没变时不重设；换了数据时开着的菜单不收、焦点不丢。每次打开菜单都用最近一次 `update` 交来的命令表与上下文，按此刻的状态重算勾选与可用。
- `labels`（`CommandMenubarLabels`）是 `{ menubar, menu }`：整条菜单栏的名字与窄屏那颗钮上的字，直接交 `xh-designer-commands` 那一桶。
- 窄屏（外框写着 `data-narrow`）时这一条收起，换成一颗「菜单」钮（`menu-trigger` 部件，给了 `menuIcon` 在前面铺图标），点开一张 `<xh-menu>`，每张菜单是它的一个子菜单。
- 键盘照 `<xh-menubar>`：整条一个 Tab 位，左右键在菜单之间走，下键、Enter、Space 展开，展开后左右键换到相邻的菜单，Esc 收起回到入口；F10 进出菜单栏由外框接。
- 菜单栏不进用户定制，只由宿主的 `commandLayout` 改。

**宿主的操作放进菜单栏**：新建、预览、打印这类写成一个扩展的命令，`placement` 写 `menubar:file` 就进「文件」菜单，常用的同时写 `toolbar` 上工具栏；保存用内置的 `save`。模板标题写成设计器元素的子元素 `slot="menubar-center"`，保存状态写成 `slot="status-end"`，各款经 `forwardFrameSlots` 转进外框。要关掉设计器、回到列表时，开各款的 `closable`，接 `close` 事件。这样设计器外面不必另起一条操作条。

```ts
designer.extensions = [...presets, {
  id: "acme.host",
  commands: [
    { id: "acme.new", label: "新建", shortcut: ["Mod", "Alt", "N"], placement: ["menubar:file"], run: () => createTemplate() },
    { id: "acme.preview", label: "预览", placement: ["menubar:file", "toolbar"], run: () => preview() },
  ],
}];
```

没写进排列的宿主命令在「文件」菜单里另起一组，排在收尾的设置之前；要定位置时写 `commandLayout["menubar:file"]` 的整份排列。某张菜单不要时把它的排列写成空数组。

## 扩展与二次开发

设计器扩展的骨架、合并查重与装卸在[设计器内核](./designer-kit#设计器扩展)。`DesignerShellExtension<Ctx, Editor, Doc, RuleCtx, At>` 在 designer-kit 的 `DesignerExtensionBase` 之上加界面相关的字段：

| 字段 | 说明 |
| --- | --- |
| `panels` | 面板，登记到外框的区 |
| `settings` | 设置分区，放进设置对话框 |
| `tourSteps` | 引导步骤 |
| `paletteSources` | 物料来源，往物料面板里加分组 |
| `about` | 「关于」页里的几行 `{ label, value }`，如附加包的版本与授权；各款接在自己那几行后面，交给设置对话框的 `about.rows` |
| `menubarMenus` | 菜单栏上的新菜单 `{ id, label, order? }`，`order` 写在 30–80 之间；命令经 `placement` 的 `menubar:<菜单 id>` 落进去 |

最后一个类型参数 `At` 是物料放下处的形状，由各款定（流程是画布坐标，打印还带页与带区）。

### 面板

```ts
import { createPanelHost } from "@xihan-ui/designer-shell";

// regions 是产品自己的内置区，不给即 DESIGNER_FRAME_REGIONS；给了 commands，面板的 headerCommands 按它铺
const panels = createPanelHost(frame, { regions, commands: () => commandTable, actionsLabel: (context, title) => title });
panels.assign(host.list, context); // 每次 extensions 变化后调用
panels.update(context); // 设计器状态变化后刷新
panels.dispose();
```

- 扩展的面板（`DesignerPanel`）是 `{ region, create(context) => { element, update?, destroy? }, headerCommands? }`：`region` 是外框的命名区，也就是面板的登记（名字、缺省停的栏、标题、图标、能不能挪与浮出等），追加在内置区之后，同一栏的选项卡按扩展顺序排；`element` 以 `slot` 交给外框，放进那个区。`create` 返回的实例是 `DesignerPanelInstance`。
- `assign(extensions, context)` 把外框的 `regions` 写成内置区加各扩展的面板区；`dispose()` 撤掉全部面板，把 `regions` 还原成内置区。区名与内置区或别的扩展重名时 `assign` 抛 `DesignerExtensionError`（名字空间 `panel`，与内置区重名时 `extensions` 里前一个是 `builtin`），什么都不变。
- 按面板对象的引用比对：留下来的不重建，去掉的调 `destroy` 后撤掉。
- `headerCommands` 是面板操作区里的命令 id（或按上下文现算的函数）：面板宿主按选项 `commands` 给的命令表铺成一小条只显示图标的工具栏，放进 `slot="<区名>-actions"`，每次 `update` 刷新，命令表里没有的 id 跳过；一条命令都没有时整条藏起。命令条的名字是 `actionsLabel(context, 面板标题)`。这条命令条放不下的钮不收进自己的「更多」，由外框列进选项卡一行的「更多」菜单。
- 内置面板（不是扩展登记的面板）用 `createPanelActions(document, 面板 id)` 建同样的一条，返回 `DesignerPanelActions`：`{ element, update(ids, commands, context, label) }`，由各款放进外框。
- 扩展登记的面板与内置面板一样进布局：能换栏、浮出、收起、隐藏，记在 `layout` 里。宿主写在 HTML 里的内容照样用 `slot="<区名>"` 交给外框，不必经扩展。

### 设置分区与引导步骤

- 扩展的 `settings` 是若干设置分区，形状见「设置」。用 `collectSettingsSections` 把各款自己的分区与扩展的合起来交给设置对话框；`order` 从 200 起。
- 扩展的 `tourSteps` 是若干引导步骤，形状见「新手引导」，`order` 从 200 起，排在各款的步骤之后。用 `collectTourSteps` 合起来，`resolveTourSteps` 取好交给 `<xh-designer-tour>`。

### 物料来源

扩展的 `paletteSources` 往物料面板里加几组，排在各款内置分组之后，如附加包的「我的物料」、行业模板。

```ts
import { collectPaletteSources, resolvePaletteSources } from "@xihan-ui/designer-shell";

const sources = collectPaletteSources([builtinExtension, ...extensions]); // id 重名时抛 DesignerExtensionError
const view = resolvePaletteSources(BUILTIN_GROUPS, sources, context); // 每轮刷新现取
palette.groups = view.groups;
palette.addEventListener("item-activate", (event) => {
  if (!view.insert(event.detail.id, context))
    insertKind(event.detail.payload); // 内置的物料
});
// 画布放下时一样先问来源：view.insert(payload.id, context, 落点)
```

| 字段（`DesignerPaletteSource`） | 说明 |
| --- | --- |
| `id` | 全局唯一，写法同命令 id |
| `order` | 先后：各款内置的分组在前，来源按它排在后面，不写按 100；同值按登记顺序 |
| `groups(context)` | 这一来源此刻的分组，形状同物料面板的 `groups`；组 id 与条目 id（含下级）在整个物料面板里唯一 |
| `insert(item, context, at?)` | 这一来源的条目被激活或拖到画布上放下：`at` 是放下处，激活时没有。插入怎么做由来源自己定，通常调设计器的粘贴 |

| 函数 | 说明 |
| --- | --- |
| `collectPaletteSources(sources)` | 合起各来源（`{ id, paletteSources? }`，扩展本身就是这个形状）的物料来源，按 `order` 排；id 重名时抛 `DesignerExtensionError`，名字空间 `palette-source` |
| `resolvePaletteSources(builtin, sources, context)` | 返回 `DesignerPaletteView`：`{ groups, insert(itemId, context, at?) }`。`groups` 是内置分组在前、各来源按上下文现取的接在后面；`insert` 在条目（含下级）属于某个来源时交给它的 `insert` 并返回 `true`，内置条目或不认识的 id 返回 `false`。组 id 或条目 id 重名时抛 `TypeError` |

### 导入来源

`importSources(data, kind)` 把粘贴事件的 `clipboardData` 或拖放事件的 `dataTransfer`（只读 `files` 与 `getData`）列成 designer-kit 的导入来源，`kind` 是 `clipboard` 或 `drop`：先是每个文件（带类型与文件名），再按链接、HTML、纯文本的顺序列出不为空的文本。交给 designer-kit 的 `findImporter`，挑出第一个接下的导入器。

```ts
import { findImporter } from "@xihan-ui/designer-kit";
import { importSources } from "@xihan-ui/designer-shell";

canvas.addEventListener("drop", (event) => {
  const found = findImporter(model.importers, importSources(event.dataTransfer!, "drop"));
  if (!found)
    return;
  event.preventDefault();
  void found.importer.import(found.source, context).then(place);
});
```

### 自己写零件

要一块零件没有的面板（如数据源列表），按同一套约定写成扩展面板：`create` 里建元素，内部用库内元素与语义令牌，部件写 `data-part` 并加自己的 `data-scope`，修改经事件交回设计器；放进外框的面板后标题与帮助由选项卡一行显示，不画自己的标题。

## 大型项目建议

- **按需注册。** 只用到几个零件时用 `defineDesignerShellElement` 逐个注册，它连同内部用到的库内元素一起注册，不全量注册 `@xihan-ui/web-components`。
- **扩展对象与面板对象保持同一引用。** 面板宿主与扩展宿主都按引用比对，每次渲染都新建对象会让面板反复重建、扩展反复装卸。
- **每轮更新集中刷新。** 设计器状态变了以后，在同一轮里依次 `panels.update`、`toolbar.update`、`menubar.update`、换各零件的数据；零件在数据没变时都不重设，重复刷新代价小。
- **布局与设置分开存。** 布局随 `layout-change` 写进设置的 `layout.panels`，与其他设置存在同一个键下；设置宿主的 `save` 会去掉标了 `secret` 的条目。
- **同页多款设计器。** 各款的文案经各元素与面板的 `translations` 换，不改全局配置那一桶；语言经设置宿主的 `localeConfig` 只作用于各自的设计器根。
- **宿主管控一处给。** 设置的 `policy` 与外框的 `layoutPolicy` 用 `designerLayoutPolicy(settingsPolicy)` 从同一份换算，免得设置里锁了、外框里还能拖。
- **稳定性。** 这个包在[版本政策](/guide/versioning#实验)里属于实验级：元素的属性、事件与部件仍会按四款设计器的接入反馈调整，升级前看[更新日志](/changelog)。

## 常见问题

**零件没有样式，或某几条样式不生效？** 先确认引了零件样式；再确认它和组件皮肤成对：配无层的 `@xihan-ui/styles/index.unlayered.css` 时要引 `style.unlayered.css`，否则零件覆盖库内组件部件的那几条会被无层皮肤压过。

**元素是空的、属性赋了也不显示？** 元素不在 import 时注册，要先调 `defineDesignerShell()` 或 `defineDesignerShellElement`。`createPropertyField` 同样不注册元素。

**属性面板里连续输入，撤销时一个字一个字地退？** `property-change` 带的 `merge` 要交给历史栈的 `execute`，并传 `mergeWithin: Infinity`；收到 `property-commit` 时调 `seal()`。

**布局改了，刷新页面后又回到缺省？** 设计器要接 `layout-change`，把 `event.detail.layout` 写进设置的 `layout.panels`，下次赋给外框的 `layout`。整份布局被锁定（`layoutPolicy.locked`）时外框不派发这个事件。

**设置里切了语言，设计器里只有一部分文字变了？** 设计器根要把设置宿主的 `localeConfig` 作为自己的 `xhConfig` 交出去，并在 `onLocaleChange` 里重画自己；交给 `locale` 的配置要并上本款自己的同语言包。

**扩展的面板没出现？** 外框的 `regions` 由面板宿主改写：扩展变了要调 `panels.assign`；面板区名与已有的重名时 `assign` 会抛错。面板缺省隐藏（`defaultHidden`）时从「面板」菜单打开。

**菜单栏里没有某条命令？** 命令要么在 `placement` 里写了 `menubar:<菜单 id>`，要么在缺省排列或 `commandLayout` 里；弹层命令不进菜单栏，此刻不存在（`visible` 为假）的命令也不列。

## 延伸阅读

- [设计器内核](./designer-kit)：历史栈、视口、吸附、属性描述与扩展的纯函数。
- [Web Components](/concepts/web-components)、[级联层](/concepts/cascade-layers)、[国际化](/guide/i18n)。
- [自定义元素](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components/Using_custom_elements)、[CustomEvent](https://developer.mozilla.org/zh-CN/docs/Web/API/CustomEvent)。
- WAI-ARIA 编写实践中的[菜单栏](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)、[工具栏](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)、[树视图](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/)与[树形表格](https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/)模式。
