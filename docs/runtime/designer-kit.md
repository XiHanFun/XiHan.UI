# 设计器内核

`@xihan-ui/designer-kit` 是画布式设计器的公共内核。它把每款设计器都要做的计算写成纯函数，与文档长什么样无关：撤销重做、按 JSON 路径编辑、文档内唯一 id、剪贴板数据、字段树、视口、吸附与参考线、对齐分布、框选与命中、变换控制柄、网格与表格布局、标尺、长度单位、属性描述、结构校验与设计器扩展。

## 它解决什么、适合谁

做一个画布式设计器，DOM 与样式只占一半工作量，另一半是一堆容易写错的计算：

- 撤销一步要精确回到上一步，连续输入要并成一步，拖动要整段算一步；
- 缩放时鼠标指着的那一点不能跑；
- 拖动元素时要吸到别的元素的边与中线上，并画出参考线；
- 旋转过的元素要按实际形状判断框选与点击；
- 合并单元格、插入整行后，各单元格的跨度与位置要一起改对。

这些问题在打印、流程、表单、报表四款设计器里完全一样，内核把它们写一次、测一次。它面向**设计器作者**：写设计器元素、给设计器加扩展、或者在宿主里读写设计器模板的人。只是在页面里用现成设计器的，不必直接引它。

四款设计器都建在它之上，产品文档在各自的站点：[打印设计器](https://print.docs.xihanfun.com)、[流程设计器](https://flow.docs.xihanfun.com)、[表单设计器](https://form.docs.xihanfun.com)、[报表设计器](https://report.docs.xihanfun.com)。

| 做法 | 代价 | 适合 |
| --- | --- | --- |
| 用内核 | 文档要能写成不可变的值，编辑要写成「操作 + 逆操作」；接口在实验级，跟版本升级时要看更新日志 | 有画布、有撤销、有属性面板的设计器 |
| 自己写 | 每一项都要自己处理边界：旋转后的包围盒、浮点尾差、合并步与保存点、扩展冲突 | 只有一两项需求，比如只要一个缩放视口 |
| 不做设计器 | — | 只需要表单：直接用 [表单组件](/guide/forms) |

<RuntimeDesignerKitLayersDiagram caption="内核只给纯函数：设计器把事件与文档交进来，拿回新文档、新视口或几何结果，再自己画到 DOM 上" />

## 设计约束

- **不碰 DOM。** 全部是纯函数与普通对象，指针事件、绘制与样式由设计器自己处理；同一页面放多个设计器互不影响，服务端也能跑。
- **文档形状由使用方决定。** 历史栈只依赖「应用一个操作，返回新文档与逆操作」这一个函数，不认识节点、连线或字段。
- **不改输入。** 视口、吸附、对齐、分布与布局函数都返回新值；历史栈要求 `apply` 不修改传入的文档。
- **非法输入立即报错。** 缩放上限小于下限、吸附阈值为负、未知的对齐方式等一律抛 `RangeError`，不静默修正。

## 快速开始

它不随适配器安装，需要时单独安装：

```bash
pnpm add @xihan-ui/designer-kit
```

一份 JSON 模板、一个历史栈与一个视口，就是最小的设计器骨架：

```ts
import { applyPathOperation, createHistory, fitRect, snapRect, zoomBy } from "@xihan-ui/designer-kit";

const template = { elements: [{ id: "text-1", x: 10, y: 10, width: 80, height: 20 }] };
const history = createHistory({ document: template, apply: applyPathOperation });

history.execute([{ type: "set", path: ["elements", 0, "x"], value: 40 }], { label: "移动" });
history.undo(); // x 回到 10
history.redo(); // x 又是 40

// 让 A4 纵向的纸面整个落在 800 × 600 的画布中央，再以画布中心放大 1.2 倍
let viewport = fitRect({ x: 0, y: 0, width: 210, height: 297 }, { width: 800, height: 600 });
viewport = zoomBy(viewport, 1.2, { x: 400, y: 300 });

// 拖动中的矩形吸到其他元素上：阈值是屏幕上的 6 像素，先折成世界单位
const snapped = snapRect({ x: 103, y: 50, width: 40, height: 20 }, {
  targets: [{ x: 100, y: 0, width: 50, height: 30 }],
  threshold: 6 / viewport.zoom,
});
```

运行时依赖 `@xihan-ui/core` 的 `./json`、`./hotkey`、`./options` 与 `./date` 子入口，`@xihan-ui/pointer` 的滚轮换算，以及 `@xihan-ui/expression` 的格式说明检查；import 无副作用。主入口之外有三个子入口，只做画布的页面（如流程查看器）不为它们付字节：

| 入口 | 内容 |
| --- | --- |
| `@xihan-ui/designer-kit` | 历史、路径编辑、id、剪贴板、字段树、几何、视口、吸附、对齐、框选、控制柄、网格、表格、标尺、单位、扩展 |
| `@xihan-ui/designer-kit/properties` | 属性描述、取值检查、显示与可用条件、编辑器表 |
| `@xihan-ui/designer-kit/schema` | 结构问题的形状与读取器 |
| `@xihan-ui/designer-kit/field-inference` | 从 JSON 样例或 JSON Schema 推断字段树 |

## 撤销重做

历史栈只认一个函数：应用一个操作，返回新文档与能精确还原的逆操作。

```ts
type ApplyOperation<D, O> = (document: D, operation: O) => {
  document: D; // 新文档，不修改输入；没有变化时返回同一引用
  inverse: readonly O[]; // 按顺序应用即可撤销
};
```

一组操作的逆操作是各操作逆操作按反序拼接。撤销时应用逆操作，应用时得到的逆操作就是重做所需，所以每一步只存待执行方向的那组操作。这是[命令模式](https://zh.wikipedia.org/wiki/命令模式)的做法：把编辑写成可以应用、也可以反向应用的数据，而不是在每一步存一份整个文档的快照。

<RuntimeDesignerKitHistoryDiagram caption="执行把逆操作压进撤销栈，撤销应用栈顶的逆操作并把得到的逆操作搬进重做栈，事务把多次执行合成一步" />

| 取舍 | 存操作（本内核） | 存快照 |
| --- | --- | --- |
| 内存 | 只存改动的那部分 | 每一步一整份文档 |
| 正确性 | 依赖逆操作写对；用路径编辑操作则由内核保证 | 天然正确 |
| 宿主可见 | 每一步改了什么一目了然，可以拿来做说明、同步与审计 | 只能比对前后两份 |

### 创建

`createHistory(options)` 返回历史栈：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `document` | — | 初始文档，视为已保存 |
| `apply` | — | 应用一个操作，见上 |
| `limit` | `100` | 撤销栈的步数上限，超出时丢弃最早的一步；须是非负整数，否则抛 `RangeError` |
| `mergeWithin` | 不限 | 带同一合并键的执行相隔不超过这么多毫秒才并入上一步；须非负 |
| `now` | `Date.now` | 取当前毫秒数，测试时注入假时钟 |
| `describe` | — | `(operations, before) => HistoryLabel \| undefined`：没写说明的一步按正向操作与应用前的文档生成说明，见下文「步骤说明」 |

### 成员

| 成员 | 说明 |
| --- | --- |
| `execute(operations, { merge?, label?, mergeWithin? })` | 依次应用一组操作并记为一步，返回新文档；清空重做栈。空数组、或应用后文档仍是同一引用时什么都不做，不入栈也不通知 |
| `undo()` / `redo()` | 撤销或重做一步，没有可执行的步时返回 `false` |
| `goTo(position)` | 跳到起点或某一步，见下文「步骤列表与跳转」 |
| `canUndo` / `canRedo`、`undoCount` / `redoCount` | 工具栏按钮的可用状态与步数 |
| `undoLabel` / `redoLabel` | 下一次撤销、重做那一步的说明，读的时候现取成字符串 |
| `entries` | 全部步骤 `{ position, label, state, saved, time }`：已做的在前（`state` 为 `done`），已撤销的在后（`undone`）；`time` 是最近一次执行或并入的毫秒数；每次读都给新数组 |
| `position` / `origin` | 当前位置（最后一个已做步骤的位置号，一步都没做时等于 `origin`）与起点（`entries` 之前那个状态的位置号） |
| `truncated` / `originSaved` | 起点之前有被步数上限丢掉的步骤；起点是保存点 |
| `document` | 当前文档 |
| `markSaved()` / `dirty` | 把当前位置记为保存点并封口；`dirty` 为当前位置与保存点不同，或事务中已有改动 |
| `reset(document)` | 换成新文档并清空两个栈，新文档视为已保存（装载模板时用） |
| `clear()` | 只清空两个栈，文档与是否已保存不变 |
| `begin(label?)` / `commit()` / `rollback()` / `transact(run, label?)` / `inTransaction` | 事务，见下文 |
| `seal()` | 封口：此后的执行不再并入当前最上面一步 |
| `subscribe(listener)` | 每次变化后通知 `{ kind, document, operations, steps }`，返回取消订阅的函数 |

通知的 `kind` 是 `execute`、`undo`、`redo`、`commit`、`rollback`、`reset`、`clear` 或 `save`（`markSaved`）；`operations` 是这次实际应用的操作，`commit`、`reset`、`clear`、`save` 为空数组；`steps` 是撤销或重做一次走了几步，`undo()`、`redo()` 为 1，`goTo` 为实际步数，别的种类为 0。

应用失败时 `apply` 抛出的错误原样抛出，文档与两个栈都不变。保存点按位置比对：撤销、重做回到保存点时 `dirty` 变回 `false`；保存点被新执行清出重做栈、或早于步数上限能退回的位置时，再也回不到保存点。

### 合并连续输入

在属性面板里逐字输入时，每次按键都执行一次，但撤销应当一次回到输入前。给这些执行带同一个合并键：

```ts
history.execute([setLabel(nodeId, value)], { merge: `node:${nodeId}:label`, label: "改名" });
```

上一步带同一合并键且没有封口时，新执行并入上一步，说明保留上一步的。`seal()`、`markSaved()`、撤销、重做、跳转与事务都会封口；字段失焦时调用 `seal()`，下次再输入就另起一步。

时间窗有两层：`createHistory` 的 `mergeWithin` 是缺省，不写时为 `Infinity`（不看时间，只等封口）；单次执行的 `mergeWithin` 盖过它。属性面板的输入要的正是 `Infinity`：不论停顿多久都并成一步、只等失焦封口，历史另设了有限时间窗时在这类执行里传 `Infinity`。方向键微移要有时间窗，历史的缺省给不了，得在每次执行里传，见下。

方向键微移四款用同一个口径：合并键用 `nudgeMergeKey(ids)`（按选中对象的 id 定，与先后无关），时间窗用 `HISTORY_NUDGE_MERGE_WITHIN`（1000 毫秒），选中变化时 `seal()`。连续按、选中不变、一秒之内的微移并成一步：

```ts
history.execute(moveBy(selection, dx, dy), { merge: nudgeMergeKey(selection), mergeWithin: HISTORY_NUDGE_MERGE_WITHIN });
```

### 事务

拖动、批量对齐这类由多次执行组成的交互用事务记为一步：

```ts
history.begin("拖动");
// 拖动中每帧 execute，文档实时更新
history.commit(); // 整段拖动记为一步
// 或 history.rollback()：按 Esc 放弃，文档回到拖动前
```

- 事务可嵌套，最外层 `commit` 时才入栈，说明以最外层给的为准；事务里没有带来变化时提交不入栈，但照样通知 `commit`。
- `rollback` 放弃整个事务（含外层），文档回到事务开始前，重做栈保持事务前的样子。
- `transact(run, label)` 在 `run` 正常返回时提交并返回它的结果，抛错时回滚后重新抛出。
- 事务中的执行忽略合并键与自己的说明。事务中调用 `undo`、`redo`、`goTo`、`markSaved`、`reset`、`clear` 会抛错；没有打开的事务时调用 `commit`、`rollback` 也抛错。

### 步骤说明

每一步的说明是 `HistoryLabel`：字符串，或读的时候现取的函数。写成函数时，步骤列表与撤销、重做的提示换语言后跟着变；函数里用到的对象名在执行那一刻取好闭进去，说明写的是当时改了什么：

```ts
const title = card.title;
history.execute(ops, { label: () => t().history.removeCard(title) });
```

说明的先后是：`execute` 的 `label`，事务的 `label`，都没写时调用 `describe(operations, before)`。`describe` 在新起一步时调用，收到这一步的正向操作与应用前的文档；并入上一步的执行不再调用；事务提交时收到整个事务的正向操作与事务开始前的文档。返回 `undefined` 时这一步没有说明。

### 步骤列表与跳转

每一步有一个位置号，撤销、重做后不变；超过步数上限丢掉最早的步时，别的步的位置号也不变，可以拿来给列表条目定键。

`goTo(position)` 跳到起点或某一步：目标在当前之前就连续撤销，之后就连续重做。

- 各步依次应用、全部成功才生效；有一步抛错时文档与两个栈都不变，错误照样抛出。
- 成功后只通知一次：`kind` 是 `undo` 或 `redo`，`operations` 是各步实际应用的操作按先后拼起来，`steps` 是走过的步数。
- 已在那里或位置号不认识时返回 `false`。
- 跳转与撤销、重做一样会封口；之后再执行新的修改，已撤销的步骤整段丢掉。

`snapshotHistory(history)` 把历史取成快照 `{ entries, position, origin, truncated, originSaved }`，各步的说明按此刻的语言取成字符串，交给 designer-shell 的历史面板与宿主用。

### 依次应用一组操作

`applyInSequence(apply, document, operations)` 依次应用一组操作，返回最终文档与按反序拼接的逆操作，任一操作抛错时整体抛错、输入文档不变。历史栈的 `execute` 内部就是用它，设计器自己的「应用一组操作」也可以直接写成它。

## 路径编辑操作

文档就是一份 JSON 时，可以不另写操作类型，直接按路径编辑。路径与读写语义见 `@xihan-ui/core/json`：段只有对象键（只认自有属性）与数组下标两种，原型键、负数与小数一律不合法。

| 操作 | 作用 | 逆操作 |
| --- | --- | --- |
| `{ type: 'set', path, value?, createMissing? }` | 写入 `value`；`value` 缺省时删除对象键。缺中间层时报错，`createMissing: true` 才补成空对象。空路径替换整个文档 | 原来有值时 `set` 回原值，原来没有时 `remove`；补出中间层时删掉补出的最上面一层 |
| `{ type: 'insert', path, index?, value }` | 把 `value` 插入 `path` 指向的数组，`index` 缺省时追加 | `remove` 插入的那一项 |
| `{ type: 'remove', path }` | 删除对象键或数组项 | 对象键 `set` 回去，数组项 `insert` 回原位置 |
| `{ type: 'move', path, index }` | 把数组项移到同一数组的 `index` 处 | `move` 回原位置 |

```ts
import { applyPathOperation, createHistory } from "@xihan-ui/designer-kit";

const history = createHistory({ document: template, apply: applyPathOperation });
history.execute([{ type: "set", path: ["rows", 0, "title"], value: "合计" }], { merge: "rows.0.title" });
history.execute([{ type: "move", path: ["rows", 2], index: 0 }], { label: "上移" });
```

`applyPathOperation(document, operation)` 不修改输入，未改动的部分沿用原引用，写入的值不做拷贝；没有带来变化时返回同一个文档、逆操作为空数组，历史栈因此不会记下空步。`applyPathOperations(document, operations)` 依次应用一组。失败时抛 `PathOperationError`，`message` 就是 `code`，`operation` 是失败的那个操作：

| `code` | 含义 |
| --- | --- |
| `invalid-operation` | 不是已知的操作或缺少 `path` |
| `invalid-path` | 路径段不合法，或对空路径做 `remove` / `move` |
| `path-not-found` | 路径不存在，或段的种类与所在容器不符 |
| `invalid-value` | 值不是 JSON，或想用 `set` 删除数组项 |
| `not-an-array` | `insert` / `move` 指向的不是数组 |
| `index-out-of-range` | `insert` / `move` 的目标下标越界 |

按 id 或名字定位数组项属于各设计器自己的语义，先把它解析成下标再交给路径操作。

## 文档内唯一 id

| 函数 | 说明 |
| --- | --- |
| `nextFreeId(prefix, taken)` | 形如 `${prefix}${n}`，`n` 取 `taken` 里同前缀正整数序号的最大值加一 |
| `createIdAllocator(prefix, taken?)` | 分配器：`next()` 从已有最大序号之后连续分配、互不重复；`reserve(id)` 登记已被占用的 id，序号从它之后接着编 |
| `remapIds(ids, allocate)` | 为一组旧 id 各分配一个新 id，返回旧 → 新的 `Map`（粘贴、复制时改写引用用）；重复的旧 id 只分配一次，`allocate` 给出重复的新 id 时抛错 |

```ts
import { createIdAllocator, nextFreeId, remapIds } from "@xihan-ui/designer-kit";

nextFreeId("text-", ["text-1", "text-7", "image-9"]); // "text-8"
const ids = createIdAllocator("text-", existingIds);
const pasted = remapIds(copiedIds, () => ids.next()); // 旧 id → 新 id
```

分隔符算在前缀里：`createIdAllocator("text-")` 给出 `text-1`、`text-2`。这里生成的是文档里保存的 id；DOM 上关联 ARIA 用的 id 走适配器自己的生成器，两者不要混用。

## 剪贴板数据

复制出去的内容包成一个带格式标记、产品名与版本的 JSON 包，粘贴时先认包、再交给产品按版本校验载荷。同一产品的设计器之间（跨实例、跨标签页）可以互相粘贴，别的产品或普通文本粘进来时能明确拒绝。

```ts
import { clipboardMimeType, decodeClipboard, encodeClipboard } from "@xihan-ui/designer-kit";

designer.addEventListener("copy", (event) => {
  const text = encodeClipboard("print", 1, { elements: selectedElements });
  event.clipboardData?.setData(clipboardMimeType("print"), text);
  event.clipboardData?.setData("text/plain", text);
  event.preventDefault();
});

designer.addEventListener("paste", (event) => {
  const text = event.clipboardData?.getData(clipboardMimeType("print")) || event.clipboardData?.getData("text/plain") || "";
  const result = decodeClipboard(text, "print");
  if (result.ok)
    pasteElements(result.version, result.payload); // 载荷的结构由产品自己校验
});
```

| 名称 | 说明 |
| --- | --- |
| `encodeClipboard(product, version, payload)` | 序列化为 `{ format, product, version, payload }` 的 JSON 文本 |
| `decodeClipboard(text, product)` | 成功得到 `{ ok: true, version, payload }`；失败得到 `{ ok: false, reason }` |
| `clipboardMimeType(product)` | `application/x-xihan-<product>+json` |
| `CLIPBOARD_FORMAT` | 格式标记 `"xihan-designer-clipboard"` |

- 产品名是小写字母开头的小写字母、数字与连字符，版本是正整数，载荷是合法 JSON 值；不满足时 `encodeClipboard` 抛 `RangeError`，`decodeClipboard` 与 `clipboardMimeType` 也先查产品名。
- 失败原因：`invalid-json`（不是 JSON）、`not-clipboard`（没有格式标记）、`invalid-envelope`（产品名、版本或载荷缺失或不合法）、`other-product`（别的产品复制的）。包上多出的字段忽略。
- 自定义 MIME 类型只在同一浏览器里有效，所以同时写一份 `text/plain`；粘贴时先读自定义类型，再退到纯文本。

## 可绑定字段树

宿主用字段树描述数据的形状，设计器的字段选择器据此列出可选字段。字段有三种（`DATA_FIELD_KINDS`）：`value` 是标量，`object` 是含子字段的对象，`list` 是数组、子字段描述数组的一个元素（比如表格的列从行对象里取值）。

```ts
import type { DataField } from "@xihan-ui/designer-kit";
import { listDataFields } from "@xihan-ui/designer-kit";

const fields: DataField[] = [
  { name: "order", label: "订单", kind: "object", children: [
    { name: "no", label: "单号", kind: "value" },
    { name: "items", label: "明细", kind: "list", children: [{ name: "qty", kind: "value" }] },
  ] },
];

listDataFields(fields, { kinds: ["value"] }); // order.no
listDataFields(fields, { kinds: ["list"] }); // order.items
listDataFields(fields, { base: ["order", "items"] }); // qty，相对数组的一个元素
```

| 函数 | 说明 |
| --- | --- |
| `listDataFields(fields, { base?, kinds? })` | 深度优先列出 `{ path, text, field }`：进入 `object` 的子字段，不进入 `list` 的子字段；`base` 是起点（只含键的路径），是 `list` 时列它的元素字段，找不到或是 `value` 时为空数组；`kinds` 只列这些种类 |
| `findDataField(fields, path)` | 按只含键的路径找字段，经过 `list` 时进入元素字段，找不到为 `undefined` |
| `listFilterFields(fields)` | 条件编辑器用的字段清单（`@xihan-ui/viz` 的 `FilterField`）：根上与 `object` 里的 `value` 字段，`name` 是路径的 `formatJsonPath` 写法，不进入 `list`（条件筛的是行，不是行里数组的元素）；`type` 取字段的 `type`，没写时按文本 |

`text` 是 `formatJsonPath` 写法，不是标识符的键写成 `["unit price"]`。同级字段重名、名字为空、种类或内容未知时抛 `RangeError`。

`value` 字段还有两项可写，各管一件事：

| 项 | 取值 | 管什么 |
| --- | --- | --- |
| `type` | `"string" \| "number" \| "boolean" \| "date" \| "datetime"`，即 `@xihan-ui/viz` 的 `FilterValueType` | 数据类型，管筛选与格式化：条件编辑器据此给运算符与值的控件，设计器据此挑值格式；不写时按文本 |
| `content` | `"text" \| "image" \| "barcode" \| "qrcode"`（`DATA_FIELD_CONTENTS`） | 这个值代表什么，管生成哪种元素、用哪种控件：文字、图片地址、一维条码的内容、二维码的内容；不写时按文本 |

两项互不相干：商品图片地址是 `{ type: "string", content: "image" }`，条码号可以是 `{ type: "number", content: "barcode" }`。

### 推断字段树

子入口 `@xihan-ui/designer-kit/field-inference` 从一份 JSON 样例或一份 [JSON Schema](https://json-schema.org/) 推断字段树，再把导入的字段并进现有字段。都是纯函数，不联网；designer-shell 的导入字段对话框用的就是它们。

```ts
import { inferDataFields } from "@xihan-ui/designer-kit/field-inference";

const { fields, notes } = inferDataFields({
  no: "SO-001",
  date: "2026-10-19",
  items: [{ sku: "A", qty: 2 }, { sku: "B", qty: 1, note: "加急" }],
});
// no: value / string，date: value / date，items: list，子字段 sku、qty、note；notes 为空
```

| 函数 | 说明 |
| --- | --- |
| `inferDataFields(sample, options?)` | 从 JSON 样例推断：对象 → `object`；对象数组 → `list`，子字段取各项键的并集，键按首次出现的顺序；标量 → `value` 并带 `type`；标量数组 → 没有子字段的 `list`，`type` 是元素类型。根是数组时包成一个名为 `rootName` 的列表字段。不推断显示名 |
| `dataFieldsFromJsonSchema(schema, options?)` | 从 JSON Schema（draft 2020-12 与 draft-07 的常用子集）推断：`properties` 按书写顺序成为子字段，`array` 的 `items` 成为列表；`title` 是显示名。根是数组时同样包成列表字段 |
| `mergeDataFields(current, incoming)` | 同级按 `name` 对齐，现有的显示名、类型与内容优先，缺的取导入的；导入里新出现的字段追加在同级末尾；种类不同的保留现有的，记进 `conflicts`。返回 `{ fields, conflicts }`，两边都不改 |

推断的选项（`FieldInferenceOptions`）：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `rootName` | `"items"` | 根是数组时，包住它的那个列表字段的名字 |
| `sampleLimit` | `100` | 样例里每个数组最多看几项 |
| `maxDepth` | `8` | 字段树最多几层，超出的对象不再展开 |
| `detectDates` | `true` | 样例里全是 ISO 日期的记 `"date"`；全是日期或日期时间、且至少一个带时刻的记 `"datetime"`（末尾的 `Z` 或 `±hh:mm` 也认） |
| `detectImages` | `false` | 样例里全是 `data:image/…` 或以图片扩展名结尾的 http(s) 地址时，标 `content: "image"` |

类型怎么来：

| 样例 | JSON Schema | 字段 |
| --- | --- | --- |
| 字符串 | `type: "string"`；`format: "date"` / `"date-time"` 是日期 / 日期时间 | `"string"` / `"date"` / `"datetime"` |
| 数字 | `"integer"`、`"number"` | `"number"` |
| 布尔 | `"boolean"` | `"boolean"` |
| 只见到 `null` | `type: "null"` | `"string"`，标可空 |
| — | `contentMediaType: "image/…"` | `content: "image"` |
| — | 没写 `type`：按 `properties`、`items`、`enum` / `const` 推 | 同上 |

JSON Schema 的其余规则：

- `$ref` 只认本文档内的 `#` 与 `#/…`（含 `$defs`、`definitions`），外部引用按文本并记一条说明；循环引用在第二次出现时截断。
- `allOf` 合并各支，后者覆盖同名属性。
- `oneOf` / `anyOf`：只差一支 `null` 的取另一支并标可空；全是对象的取属性并集，每一支都必填的字段才算必填；其余取第一支。
- `type` 写成数组时去掉 `null` 并标可空，还剩几种就按文本。
- 只有 `additionalProperties` / `patternProperties` 的对象不展开；按位置给出元素的数组（`prefixItems`，或 draft-07 的 `items` 数组）取第一项。

结果是 `{ fields, notes, annotations }`：

- `notes` 是值得告诉用户的情况，按字段树的先后排列，每条 `{ code, path, params? }`，文案由界面按 `code` 生成。`path` 是字段名组成的路径，不含列表下标。

  | `code` | 什么时候 |
  | --- | --- |
  | `invalid-root` | 根是标量，或 Schema 的根不是对象或数组 |
  | `invalid-name` | 空键名，已跳过 |
  | `mixed-type` | 同一路径有几种标量（`params.types`），按文本 |
  | `all-null` | 只见到 `null`，按文本 |
  | `mixed-shape` | 同一路径既有对象又有标量或数组，取对象 |
  | `empty-list` | 数组里没有可推断的项 |
  | `scalar-list` | 标量数组 |
  | `nested-list` | 数组的数组，只取外层 |
  | `depth-limit` | 超出层数，这个对象没有展开 |
  | `sample-limit` | 数组项超出上限（`params.limit`、`params.count`） |
  | `unresolved-ref` | 外部或找不到的 `$ref` |
  | `circular-ref` | 循环引用 |
  | `union` | `oneOf` / `anyOf` 合并了几支（`params.count`） |
  | `dictionary` | 字典形状的对象，没有展开 |
  | `tuple` | 按位置给出元素的数组，取了第一项 |

- `annotations` 是 `DataField` 放不下的信息（`ReadonlyMap`），键是字段路径的 `formatJsonPath` 写法，值可含 `description`、`required`、`enum`（含 `const`）、`default`、`format`（没有映射成字段类型的格式，如 `email`）与 `nullable`。报表参数、流程启动变量这类要必填与候选值的地方从这里取。

## 视口

视口是 `{ x, y, zoom }`：屏幕坐标 = 世界坐标 × `zoom` + (`x`, `y`)。世界单位由设计器定（打印用毫米，流程用画布像素），`zoom` 就是一个世界单位等于多少屏幕像素。

| 名称 | 说明 |
| --- | --- |
| `screenToWorld` / `worldToScreen` | 点的互转；`screenRectToWorld` / `worldRectToScreen` 是矩形的互转，旋转角不变 |
| `visibleWorldRect(viewport, size)` | 视口里看得到的世界矩形 |
| `panBy(viewport, dx, dy)` | 平移若干屏幕像素 |
| `zoomTo(viewport, zoom, anchor, limits?)` / `zoomBy(viewport, factor, anchor, limits?)` | 以屏幕上的锚点为中心缩放，锚点对着的世界点不动；缩放夹在 `limits` 内。`factor` 须是正的有限数 |
| `clampZoom(zoom, limits?)` | 把缩放倍数夹进上下限；`zoom` 不是正数时抛 `RangeError` |
| `wheelZoomFactor(deltaY, deltaMode?, speed?)` | 滚轮滚动量换成缩放倍数：向上滚放大、向下滚缩小，按行、按页滚动先折成像素；`speed` 缺省 `0.002` |
| `fitRect(bounds, size, { padding?, maxZoom?, limits? })` | 让内容整个落在视口中央；`padding` 缺省 24 屏幕像素，`maxZoom` 缺省 1（小内容不放大） |
| `centerOn(viewport, point, size)` | 缩放不变，把世界点移到视口中央 |
| `revealRect(viewport, rect, size, padding?)` | 目标已整个露出（四周留 `padding`，缺省 0）时原样返回，否则把它居中 |
| `constrainViewport(viewport, content, size, keep?)` | 内容每个方向至少留 `keep` 屏幕像素（缺省 48）在视口内，不让它被整个拖出视野 |
| `DEFAULT_VIEWPORT` | `{ x: 0, y: 0, zoom: 1 }` |
| `DEFAULT_ZOOM_LIMITS` | `{ min: 0.1, max: 4 }`；自己给的上下限须满足 0 < `min` ≤ `max` < ∞，否则抛 `RangeError` |

```ts
let viewport = { x: 0, y: 0, zoom: 1 };
canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const anchor = { x: event.offsetX, y: event.offsetY };
  viewport = event.ctrlKey
    ? zoomBy(viewport, wheelZoomFactor(event.deltaY, event.deltaMode), anchor)
    : panBy(viewport, -event.deltaX, -event.deltaY);
}, { passive: false });
```

## 对齐吸附与参考线

`snapRect(rect, options)` 把移动中矩形的左 / 中 / 右（上 / 中 / 下）三条线与每个目标的同类线比对，在阈值内取最近的一条，返回应再平移的 `dx` / `dy` 与吸附后重合的参考线：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `targets` | — | 参与比对的目标矩形，通常是没被选中的其他元素 |
| `threshold` | — | 吸附距离，与矩形同一坐标系；屏幕上的固定像素先除以 `zoom`。须是非负有限数 |
| `x` / `y` | `true` | 是否在横向、纵向吸附 |
| `grid` | 不用 | 网格间距：某一向没吸到目标时，矩形（旋转后的包围盒）左上角落到最近的网格线上；须是正的有限数 |
| `lines` | — | `{ x?, y? }`：贯穿画布的吸附线（如从标尺拖出的参考线），`x` 是竖线的横坐标，`y` 是横线的纵坐标，与目标矩形的线一同比对；吸上时返回的参考线只覆盖移动的矩形 |

```ts
interface SnapGuide {
  axis: "x" | "y"; // x：x = position 的竖线；y：横线
  position: number;
  from: number; // 线的起点
  to: number; // 线的终点，覆盖所有在这条线上对齐的矩形
}
```

同一位置的参考线合并成一条。`snapToGrid(value, grid)` / `snapPointToGrid(point, grid)` 单独把数值或点落到网格上。

吸附只比对你传进来的目标：元素上千时，先用 `visibleWorldRect` 挑出视口里的元素再交给它，比对次数与参考线都会少很多。

## 对齐与分布

`alignRects(rects, mode)` 按选区包围盒对齐：`left` / `right` / `top` / `bottom` 贴边，`center-vertical` 把中心落到包围盒的竖直中线上，`center-horizontal` 落到水平中线上；不到两个矩形时原样返回。

`distributeRects(rects, axis, spacing?)` 沿 `horizontal` 或 `vertical` 方向分布，按中心排序后首尾不动：`gap`（缺省）让相邻空隙相等，`center` 让相邻中心距相等；不到三个矩形时原样返回。`gap` 口径下中间元素总宽超过首尾之间的空间时，空隙为负，元素会重叠。

两者按输入顺序返回各自新的左上角，交给设计器生成移动操作；未知的方式抛 `RangeError`。

## 框选、旋转与命中

`Rect` 可带可选的 `rotation`：`x` / `y` / `width` / `height` 是旋转前的框，`rotation` 为绕中心顺时针旋转的角度（度），缺省 0。

带旋转角的矩形一律按旋转后的包围盒计算：`unionRects`、`rectContains`、`rectsIntersect`、`alignRects`、`distributeRects`、`snapRect`（含网格退路），以及视口的 `fitRect`、`revealRect`、`constrainViewport` 都如此；对齐与分布移动的是包围盒，返回的左上角是旋转前的框跟着平移后的位置；`screenRectToWorld`、`worldRectToScreen`、`expandRect` 保留旋转角。需要按旋转后的实际形状判断时用下表的函数：

| 函数 | 说明 |
| --- | --- |
| `rotatePoint(point, center, degrees)` | 把点绕中心顺时针旋转 |
| `rectCorners(rect)` / `rotatedBounds(rect)` | 旋转后的四角（按旋转前的左上、右上、右下、左下排）与轴对齐包围盒 |
| `pointInRect(point, rect, tolerance?)` | 点是否落在旋转后的矩形内，边界算在内；`tolerance` 让判定区四边外扩 |
| `hitTest(point, rects, tolerance?)` | 命中的最上层下标（数组越靠后越在上），都不命中为 `-1` |
| `rotatedRectIntersects(a, b)` | 两个矩形按旋转后的实际形状是否相交，按[分离轴定理](https://zh.wikipedia.org/wiki/超平面分离定理)判断 |

框选：`marqueeRect(start, current)` 由拖拽起止点得出选框；`selectInMarquee(marquee, rects, mode?)` 返回落在框里的矩形下标，`contain`（缺省）要求旋转后的包围盒整个落在框内，`intersect` 按旋转后的实际形状碰到即选；`marqueeModeFromDrag(start, current)` 按拖拽方向取方式：自左向右为 `contain`，自右向左为 `intersect`。

`rectFromPoints`、`unionRects`（空列表为 `undefined`）、`rectContains`、`rectsIntersect`（边界相接算相交）、`expandRect`（四边外扩，负数内收，宽高不小于 0）、`rectCenter` 是这些函数共用的矩形运算，同样公开。

## 变换控制柄

| 函数 | 说明 |
| --- | --- |
| `handlePoints(rect, rotateOffset?)` | 八个缩放柄（`n` `s` `e` `w` `ne` `nw` `se` `sw`）与旋转柄（`rotate`）的位置；旋转柄在上边中点再往外 `rotateOffset`（缺省 24，与矩形同一坐标系） |
| `resizeWithHandle(start, handle, pointer, options?)` | 拖动缩放柄到指针处后的矩形：在矩形自身的坐标系里缩放，旋转角不变，对边或对角（`fromCenter` 时为中心）保持不动，拖过对边时停在最小尺寸上、不翻转；矩形上的其他字段原样保留 |
| `rotateWithHandle(start, pointer, { step? })` | 拖动旋转柄后的角度（0–360，旋转柄朝上为 0）；`step` 按步长吸附，须为正数 |
| `nudgeDelta(key, { large?, step?, largeStep? })` | 方向键对应的位移，缺省步长 1、大步长 10；不是方向键时为 `undefined` |

`resizeWithHandle` 的选项：`keepAspect`（保持宽高比）、`fromCenter`（以中心为基准两侧同时缩放）、`minWidth` / `minHeight`（缺省 0，为负抛 `RangeError`）。

控制柄只给几何，指针与键盘事件、等比与以中心缩放对应哪个修饰键由设计器决定；designer-shell 的变换覆盖层用 Shift 等比、Alt 以中心。得到的矩形再由设计器换成自己的缩放或移动操作。

## 网格布局

看板、工作台这类按整数格排布的卡片用这一组函数。`GridItem` 是 `{ id, x, y, w, h }`，单位是格；列数由调用方给出，行数不限：

```ts
import { placeGridItem, setGridItemRect } from "@xihan-ui/designer-kit";

let items = [{ id: "sales", x: 0, y: 0, w: 6, h: 2 }];
items = placeGridItem(items, { id: "trend", w: 6, h: 2 }, 12); // 放到第一个空位：x 6、y 0
items = setGridItemRect(items, "trend", { x: 0, y: 0 }, 12); // 拖到 sales 上：sales 被推到 y 2
```

| 函数 | 说明 |
| --- | --- |
| `clampToGrid(item, columns)` | 取整并夹到网格内：宽在 1 到列数之间，高至少 1，不越过右边界，x、y 不小于 0 |
| `gridCollides(a, b)` | 两项是否重叠，边相接不算 |
| `compactLayout(items, columns)` | 自上而下、自左而右把每项向上移到碰到别的项为止，原本重叠的项向下推开 |
| `setGridItemRect(items, id, target, columns, { compact? })` | 拖动或改大小：`target` 只写要改的项；压到的项向下推开并连锁推开；向下拖过下方项的顶边时两者对调 |
| `placeGridItem(items, { id, w, h, x?, y? }, columns, { compact? })` | 放入新项：写了 x、y 放在那里并推开碰撞的项，没写时放到第一个放得下的空位；新项排在末尾 |
| `removeGridItem(items, id, columns, { compact? })` | 移除一项 |

返回新数组，次序与输入相同，不改输入。调整之后缺省整体向上压实，同位置时被拖动或放入的项优先；`{ compact: false }` 不压实，项可以悬空。位置大小不是有限数、id 不存在或重复时抛 `RangeError`。

## 合并单元格的表格

表单的表格布局、打印的表格元素、报表的网格都有合并单元格，几何运算由这一组函数给出。`TableCell` 是 `{ id, row, column, rowSpan, columnSpan }`，行列从 0 起，跨度至少 1。函数只给计算结果，编辑操作由各设计器按自己的文档形状生成：

```ts
import { checkTableCells, planCellMerge, planTableLineInsert } from "@xihan-ui/designer-kit";

const size = { rows: 2, columns: 2 };
const cells = [
  { id: "a", row: 0, column: 0, rowSpan: 1, columnSpan: 1 },
  { id: "b", row: 0, column: 1, rowSpan: 1, columnSpan: 1 },
  { id: "c", row: 1, column: 0, rowSpan: 1, columnSpan: 2 },
];
checkTableCells(size, cells); // []
planCellMerge(cells, ["b", "a"]); // { ok: true, anchor: "a", rowSpan: 1, columnSpan: 2, absorbed: ["b"] }
planTableLineInsert(size, cells, "column", 1); // c 加长到 3 列，b 后移到第 2 列，第 0 行第 1 列补一个新格
```

| 函数 | 说明 |
| --- | --- |
| `checkTableCells(size, cells)` | 全部问题：`invalid-size`、`invalid-cell`（位置不是非负整数或跨度小于 1）、`out-of-bounds`、`overlap`（报在后出现的单元格上）、`gap`（按行优先给出没被覆盖的位置） |
| `planCellMerge(cells, ids)` | 所选单元格须至少两个、恰好拼成一个矩形且矩形里没有未选的单元格；成功时给出左上角 `anchor`、新跨度与按 `cells` 顺序并入的 `absorbed`，失败时给出 `unknown-cell`、`too-few-cells` 或 `not-rectangle` |
| `planCellSplit(cell)` | 跨度还原成 1 后要补新格的位置，行优先；本来就是 1 × 1 时为空数组 |
| `planTableLineInsert(size, cells, axis, at)` | 在第 `at` 行（列）前插入：跨过的单元格加长，其后的后移，没被覆盖的位置补新格；`at` 等于行（列）数时追加在末尾 |
| `planTableLineRemove(size, cells, axis, at)` | 删除第 `at` 行（列）：只占这一行（列）的单元格删除，跨过的缩短，其后的前移 |

增删行列返回 `{ size, updates, added, removed }`：新尺寸、位置或跨度变了的单元格（给出新几何）、要新建的 1 × 1 单元格位置与要删除的单元格 id。结果都已冻结，不改输入；`at` 越界或表格只剩一行（列）还要删时抛 `RangeError`。

## 标尺

`rulerTicks({ start, end, pixelsPerUnit, minMajorSpacing?, minMinorSpacing?, steps? })` 返回 `{ step, minorStep, ticks }`，每个刻度是 `{ value, offset, major }`，`offset` 是距标尺起点的屏幕像素。

- 单位由调用方决定：打印设计器传毫米与「每毫米的屏幕像素 × 缩放倍数」，画布设计器传世界坐标。
- 主刻度间隔从 `steps`（缺省 `[1, 2, 5]`）的十进制倍数里取不小于 `minMajorSpacing`（缺省 64 像素）的最小一档；主刻度之间按 10、5、2 格依次尝试，取小格间距不小于 `minMinorSpacing`（缺省 6 像素）的最多分格，都不行就不分格（`minorStep` 等于 `step`）。
- 范围不是有限数或 `start` 大于 `end`、`pixelsPerUnit` 不是正的有限数、间距或 `steps` 不是正数时抛 `RangeError`。

## 长度单位与纸张

`convertLength(value, from, to, { dpi? })` 在 `LengthUnit` 之间换算：`mm`、`cm`、`in`、`pt`（1/72 英寸）与 `px`。像素按 `dpi` 折算，缺省 96，即 CSS 像素；按打印机分辨率出图时传 203、300 等（见[每英寸点数](https://zh.wikipedia.org/wiki/每英寸點數)）。毫米、厘米、英寸与磅之间的换算没有浮点零头，如 25.4 mm 恰好是 72 pt。`dpi` 不是正的有限数或单位不认识时抛 `RangeError`。

```ts
import { convertLength, PAPER_PRESETS } from "@xihan-ui/designer-kit";

const a4 = PAPER_PRESETS.A4; // { width: 210, height: 297 }，纵向，单位 mm
const widthPx = convertLength(a4.width, "mm", "px"); // 793.7…
const fontMm = convertLength(12, "pt", "mm"); // 4.233…
```

| 名称 | 说明 |
| --- | --- |
| `PAPER_PRESETS` | [ISO 216](https://zh.wikipedia.org/wiki/ISO_216) 的 A3–A6 与 B4、B5，以及北美的 Letter、Legal，都是纵向尺寸（毫米），横向时宽高互换 |
| `PAPER_PRESET_NAMES` / `isPaperPresetName(value)` | 全部预设名，按声明顺序；判断区分大小写 |
| `LENGTH_UNITS` / `LENGTH_UNIT_SYMBOLS` | 全部单位与各自的符号，供页面设置与属性面板列选项 |
| `MM_PER_INCH` / `PT_PER_INCH` / `CSS_PX_PER_INCH` | 25.4、72、96 |
| `formatLength(value, { fractionDigits?, locale? })` | 把长度数值写成文字（不带单位）：按 `locale` 写小数点，最多 `fractionDigits` 位小数（缺省 1），不分组，负零写成 `0` |
| `stepLength(value, delta, { min?, max?, fractionDigits? })` | `value + delta` 按 `fractionDigits` 位小数（缺省 1）取整，再夹在 `[min, max]` 里，避开 `0.1 + 0.2` 这类尾差 |

后两个函数在数值不是有限数、`fractionDigits` 不是 0–20 的整数、`min` 大于 `max` 时抛 `RangeError`。designer-shell 变换覆盖层的尺寸徽标就用它们显示与步进宽高。

## 属性描述

属性面板、设置对话框与属性检查用同一份描述，从子入口 `@xihan-ui/designer-kit/properties` 引入：

```ts
import type { PropertyDescriptor } from "@xihan-ui/designer-kit/properties";
import { checkProperties, groupProperties } from "@xihan-ui/designer-kit/properties";

const descriptors: PropertyDescriptor[] = [
  { path: ["label"], control: { kind: "text" }, group: "basic", required: true },
  { path: ["data", "mode"], control: { kind: "select", options: [{ value: "Any" }, { value: "All" }] }, group: "rule", default: "Any" },
  { path: ["data", "count"], control: { kind: "number", integer: true, min: 1 }, group: "rule", visibleWhen: { path: ["data", "mode"], equals: "All" } },
];

const groups = groupProperties(descriptors, node, ["basic", "rule"]); // 属性面板按组渲染显示中的属性
const issues = checkProperties(descriptors, node, { path: ["nodes", 3], target: { kind: "node", id: node.id } });
```

### 描述的字段

| 字段 | 说明 |
| --- | --- |
| `path` | 值相对被编辑对象（节点、元素、字段本身）的 `JsonPath`，语义同 `@xihan-ui/core/json` |
| `control` | 编辑方式与取值约束，见下表；产品可用泛型参数扩展自己的种类，如 `PropertyDescriptor<PropertyControl \| { kind: "stroke" }>` |
| `group` | 分组 id，分组的先后与文案由产品决定 |
| `label` | 标签；不写时由产品按 `formatJsonPath(path)` 去语言包里查 |
| `required` | 显示时必须填写，按 `isFilled` 判空（`undefined`、`null`、空串、空数组、空对象算未填） |
| `default` | 新建时写入的缺省值，`applyDefaults` 只写还没有值的路径 |
| `visibleWhen` | 显示条件：`{ path, equals }`、`{ path, oneOf }`、`{ path, filled }`，可用 `all` / `any` / `not` 组合；`path` 同样相对被编辑对象 |
| `enabledWhen` | 可用条件，写法同 `visibleWhen`：不满足时照样显示、但只读，如「依赖另一项开着才能改」 |
| `span` | 在属性面板里占多宽：`half` 占半行，相邻两条 `half` 并排一行；`full` 占整行。不写时数字、开关与颜色占半行，其余占整行。只给属性面板用 |
| `meta` | 产品自用的 JSON 对象，内核不解释 |

### 内建编辑方式

内建种类的名字在 `BUILTIN_CONTROL_KINDS` 里，扩展登记的新种类不能与它们重名。

| 编辑方式 | 取值约束 |
| --- | --- |
| `{ kind: "text", multiline?, placeholder?, secret? }` | 字符串；`secret` 为密钥这类不该明文显示的文字，编辑器用密码框，与 `multiline` 不并用 |
| `{ kind: "number", integer?, min?, max?, exclusiveMin?, step?, unit? }` | 有限数字；`min` / `max` 含端点，`exclusiveMin` 不含；`step` 与 `unit` 只给编辑器用 |
| `{ kind: "boolean" }` | 布尔 |
| `{ kind: "select", options, multiple?, appearance? }` | 某个选项（`{ value, label? }`）的 `value`；`multiple` 时是这些值组成的数组。`appearance` 只给编辑器用：`auto`（缺省）由编辑器定，`dropdown` 总是下拉，`toggle` 总是切换按钮组 |
| `{ kind: "tags" }` | 字符串数组 |
| `{ kind: "color" }` | `transparent`，或 `#` 开头的 3、4、6、8 位十六进制色 |
| `{ kind: "json" }` | 任意 JSON 值 |
| `{ kind: "dataField", fields?, kinds?, base? }` | 字段路径的 `formatJsonPath` 写法，空串为没有绑定，写法不对报 `invalid-value`。三个选项只给编辑器用：字段树（描述里没写时用属性面板给的 `dataFields`）、能选的字段种类、相对路径的起点，同 `listDataFields` |
| `{ kind: "sides", integer?, min?, max?, exclusiveMin?, step?, unit? }` | `{ top, right, bottom, left }` 四个数字，每边按 number 的约束检查；缺边或某边不是数字报 `invalid-type`，多出别的键报 `unknown-key` |
| `{ kind: "format", kinds? }` | [`@xihan-ui/expression`](/runtime/expression) 的格式说明，按 `checkFormatSpec` 检查，没过报 `invalid-value`；`kinds` 是允许的格式种类，缺省全部 |
| `{ kind: "filter", fields?, parameters?, maxDepth?, ids? }` | 条件树（`@xihan-ui/viz` 的 `FilterGroup`）：组是 `{ logic: "and" \| "or", conditions }`，条件是 `{ field, operator }`；不是对象报 `invalid-type`，这层形状不对报 `invalid-value`，字段在不在、运算符合不合由各款自己的校验报。四个选项只给编辑器用：可筛选的字段（没写时用属性面板 `dataFields` 按 `listFilterFields` 列出的值字段）、可引用的参数、子组层数上限、新建的条件与组是否带 id |
| `{ kind: "swatch", options, custom?, none? }` | 某个选项的 `value`；选项是 `{ value, color, label? }`：`value` 是选中时写入的值，`color` 是格子画出的颜色，`label` 是读屏念的名字。`custom` 为 true 时另可填 `#` 开头的十六进制色。给了 `none`（一段文字）时另有一项「不写值」，选它即删掉这个键。不是字符串报 `invalid-type`，两样都不是报 `invalid-option` |
| `{ kind: "options", requireLabel?, allowDisabled?, valueType? }` | 选项列表，见下文 |
| `{ kind: "treeOptions", requireLabel?, allowDisabled? }` | 选项树，见下文 |

`number` 与 `sides` 的数值约束是同一个类型 `PropertyNumberConstraints`；四边的键与次序是 `PROPERTY_SIDES`（`top`、`right`、`bottom`、`left`），取值类型是 `PropertySides`。

**选项列表**（`options`）：每项是 `{ value, label?, disabled?, tone?, description? }`，与选择类组件的选项同一形状，按 `@xihan-ui/core/options` 的 `findOptionViolation` 严格检查。问题落在那一项的那个键上，路径如 `[2, "value"]`，按项的先后只报第一处：

- 不是数组，或某项、某个键的类型不对，报 `invalid-type`；有别的键报 `unknown-key`；`tone` 不是色调名报 `invalid-option`。
- `value` 是空串或缺了 `value` 报 `required`；与前面的项重复报 `duplicate-value`（按值相等判，数字按数值）。
- `requireLabel` 为 true 时每项都要有不为空的 `label`，缺了报 `required`。
- `allowDisabled` 为 false 时选项没有禁用这回事（如值映射），带了 `disabled` 报 `unknown-key`，编辑器也不显示禁用那一列。
- `valueType` 是 `value` 的类型，缺省 `"string"`：`"number"` 是有限数字，`"boolean"` 是 `true` / `false`，`"date"` 是 ISO 日期（如 `2026-10-19`），`"datetime"` 是带时刻的 ISO 日期时间（如 `2026-10-19T08:30`），都按 `@xihan-ui/core/date` 严格解析；类型不对报 `invalid-type`，日期写法不对（如 `2026-02-30`）报 `invalid-value`。

**选项树**（`treeOptions`）：树选择、级联这类组件吃的形状，每项是 `{ value, label?, disabled?, tone?, description?, children?, hasChildren? }`。`children` 是下一层，`hasChildren` 为 true 表示有子项但还没给出。`value` 只收字符串，同一层里不重复；各键的检查与 `options` 相同；`children` 不是数组、`hasChildren` 不是布尔报 `invalid-type`，超过 32 层报 `invalid-value`。问题路径如 `[0, "children", 2, "value"]`，按先序（一项先查自己、再查它的下一层）只报第一处。

### 函数

| 函数 | 说明 |
| --- | --- |
| `evaluateCondition(condition, target)` / `isPropertyVisible(descriptor, target)` / `isPropertyEnabled(descriptor, target)` | 求值显示条件与可用条件，`equals` 与 `oneOf` 按 JSON 值比较 |
| `isFilled(value)` | 是否已填写，判空规则同 `required` |
| `groupProperties(descriptors, target, order?)` | 只收显示中的属性，返回 `{ group, properties }[]`：`order` 里的组在前，其余按首次出现，无组的排最后，空组不出现 |
| `nestProperties(prefix, descriptors)` | 把相对子对象的描述换成相对上级对象：`path` 与两种条件里的 `path` 都接在 `prefix` 之后，产品扩展的字段原样保留 |
| `applyDefaults(target, descriptors)` | 写入缺省值，中间缺少的对象键补成空对象；没有可写的返回同一个对象 |
| `checkPropertyValue(control, value)` | 内建编辑方式的取值检查，返回 `invalid-type`、`invalid-value`、`out-of-range`、`not-integer`、`invalid-option`、`invalid-color`、`unknown-key`、`required`、`duplicate-value` 或 `undefined` |
| `findPropertyValueIssue(control, value)` | 同上，另给出问题落在值里的哪一处：`{ code, path }`，`path` 相对这个值，落在值本身时是 `[]` |
| `checkProperties(descriptors, target, { path?, target?, controls? })` | 只看显示中的属性：必填未填报 `required`，内建取值不合法报对应码（路径接到值里出问题的那一处），登记在 `controls` 里的编辑方式交给它的 `check`，既不是内建也没登记的报 `unknown-control`；返回 `SchemaIssue[]`，路径以 `path` 为前缀，`target` 原样写进每条 |
| `mergePropertyEditorTables(layers)` | 把几层编辑器表叠成一张，逐键合并，后面的压前面的，`undefined` 的层跳过 |
| `resolvePropertyEditor(table, targetKind, descriptor)` | 按「对象种类 + 路径」→「路径」→「编辑方式」查编辑器；表里放 `PropertyEditor` 或编辑器 id 都可以，路径键用 `formatJsonPath` 的写法 |

登记新编辑方式用 `ControlKind`：`{ check?: (value, control) => string | undefined }`，没问题返回 `undefined`，否则返回问题码；不给 `check` 即不检查取值。

### 自定义编辑器

属性面板里的某些属性需要宿主自己的编辑器（如选人、选部门）。编辑器表 `PropertyEditorTable` 有三张表：`byControl`（按编辑方式）、`byPath`（按属性路径，对所有对象种类生效）、`byTarget`（按对象种类再按路径）；`PropertyEditorLayer` 是三张都可以缺的一层。设计器按 `PropertyEditor` 调用编辑器：

```ts
type PropertyEditor<D, T> = (context: {
  value: JsonValue | undefined; // 当前值
  descriptor: D; // 属性描述
  target: T; // 被编辑的对象，如节点、元素、字段
  readonly: boolean;
  setValue: (value: JsonValue | undefined) => void; // 写入，连续输入并为一步撤销
  commit: () => void; // 一次编辑结束（如失焦），此后的写入另起一步
  issues: readonly PropertyIssue[]; // 落在这个属性及其里层的问题
}) => {
  element: HTMLElement;
  update?: (context: PropertyEditorContext<D, T>) => void;
  destroy?: () => void;
  nestedIssues?: boolean; // 编辑器自己把里层的问题标到子项上
};

interface PropertyIssue {
  path: JsonPath; // 相对这个属性，恰好落在属性上的是 []
  message: string; // 显示给用户的文字，由设计器换好
}
```

设计器把 `element` 放进属性面板，值、只读状态、被编辑的对象或问题变化时调用 `update`，移除前调用 `destroy`。接口本身只是类型，内核不创建任何 DOM；designer-shell 的属性面板是它的现成实现，见[设计器零件](./designer-shell#属性面板)。

- `issues` 按路径排，同一路径只留一条，没有问题时是空数组。复合编辑器（选项表、列配置、条件格式）据此把里层的问题标到对应的子项上，如 `[2, "value"]` 是第 3 项的值。
- 实例写了 `nestedIssues: true`，表示编辑器自己显示里层的问题：只有里层问题时，设计器不在这一行下面重复。没写时设计器在行下显示第一条里层问题，保证问题不会看不到。

## 结构校验

四款设计器校验自己的 JSON 模板时共用一种问题形状与一组读取器，从子入口 `@xihan-ui/designer-kit/schema` 引入。问题只带问题码与定位，不带文案，问题面板与文案表因此可以共用：

```ts
interface SchemaIssue<C extends string = string> {
  code: C; // 通用码或带前缀的产品码，如 node.unreachable
  path: JsonPath; // 从文档根算起，只用对象键与数组下标
  target?: { kind: string; id: string }; // 问题落在的对象，下标会随编辑变，按对象定位看它
  severity?: "error" | "warning"; // 缺省按 error
  params?: Record<string, JsonPrimitive | JsonPrimitive[]>; // 填进说明的参数
}
```

通用问题码（`CommonIssueCode`）：`required`、`invalid-type`、`invalid-value`、`out-of-range`、`not-integer`、`invalid-option`、`invalid-color`、`empty`、`unknown-key`、`duplicate-key`、`duplicate-id`、`duplicate-value`、`unknown-control`。产品与扩展的问题码带前缀。

```ts
import { createIssueSink, readNumber, readObject, readString, withSeverity } from "@xihan-ui/designer-kit/schema";

const sink = createIssueSink();
const fields = readObject(sink, value, ["nodes", 0], { required: ["id", "x"], allowed: ["id", "x", "label"] });
readString(sink, fields?.id, ["nodes", 0, "id"], { nonEmpty: true });
readNumber(sink, fields?.x, ["nodes", 0, "x"]);
const issues = withSeverity(sink.issues, { "node.isolated": "warning" }, userOverrides);
```

| 函数 | 说明 |
| --- | --- |
| `createIssueSink({ target? })` | 收集器 `{ issues, report(code, path, { params?, target?, severity? }) }`，路径另存一份；缺省 `target` 写进没有自带 target 的问题 |
| `readObject(sink, value, path, { required?, allowed? })` | 不是普通对象报 `invalid-type`；缺少必填键报 `required`，给了 `allowed` 时其余键报 `unknown-key`；返回对象本身 |
| `readArray` / `readString(…, { nonEmpty? })` / `readBoolean` | 类型不符报 `invalid-type`（参数 `expected`），`nonEmpty` 时空串报 `empty` |
| `readNumber(sink, value, path, { integer?, min?, max?, exclusiveMin? })` | 不是有限数字报 `invalid-type`，不是整数报 `not-integer`，越界报 `out-of-range`（参数带上界限） |
| `readOneOf(sink, value, path, choices)` | 不在 `choices` 里报 `invalid-option`（参数带上 `choices`） |
| `readJson(sink, value, path)` | 不是 JSON 报 `invalid-value`，参数 `pointer` 指出第一处非 JSON 的位置 |
| `checkUniqueKeys(sink, items, path, keyOf, code?)` | 同一个键第二次及以后出现的项报问题（缺省 `duplicate-key`，参数带上 `key`）；`keyOf` 返回 `undefined` 的项不参与；返回是否全部唯一 |
| `withSeverity(issues, table, overrides?)` | 定下严重程度：`overrides` 优先，其次问题自己写的，再次 `table`，最后 error；定为 `off` 的去掉；返回的每条都带 `severity` |
| `issueSeverity(issue)` / `hasErrors(issues)` | 取严重程度；是否有 error 级问题 |

各 `read` 函数把 `undefined` 视为缺省，返回 `undefined` 且不报问题，必填由 `readObject` 的 `required` 管；不合格时返回 `undefined`，读到的值不拷贝。读取器只要求收集器有 `report`（`IssueReporter`），问题码比通用码更宽的产品收集器也能直接传入。按 id 或名字定位数组项属于产品语义：先按下标报出，再由产品换成自己的定位。

## 设计器扩展

四款设计器都收一个按实例传入的 `extensions` 属性，值是扩展对象的数组：`designer.extensions = [xihanWorkflow, hostExtension]`。同页多实例各给各的，不做全局登记。内置的种类、命令、面板与导出也写成内置扩展，放在列表最前面，与传入的走同一条路。这里放四款共用的骨架；界面相关的字段（面板、设置分区、引导步骤、物料来源、菜单）在 designer-shell 的 `DesignerShellExtension` 上，种类与渲染由各款在骨架之上加。

```ts
import type { DesignerExtensionBase } from "@xihan-ui/designer-kit";

const simulation: DesignerExtensionBase<FlowContext> = {
  id: "@xihan-flow-pro/simulation", // 全局唯一，也是模板里扩展数据的键
  controls: { cron: { check: value => (typeof value === "string" ? undefined : "invalid-type") } },
  rules: [doc => (doc.nodes.length > 200 ? [{ code: "simulation.too-many-nodes", path: ["nodes"] }] : [])],
  editors: { byControl: { cron: createCronEditor } },
  commands: [{ id: "@xihan-flow-pro/simulation.run", label: ctx => ctx.t.run, placement: ["toolbar"], shortcut: ["Mod", "R"], run: ctx => ctx.simulate() }],
  setup: ctx => watchSchema(ctx), // 返回的函数在卸下时调用
};
```

| 字段 | 说明 |
| --- | --- |
| `id` | 全局唯一，用包名加功能名；问题码的前缀取它的末段（`extensionIssuePrefix("@xihan-flow-pro/simulation")` 是 `simulation`） |
| `controls` | 新的编辑方式（`ControlKind`），键是属性描述里的 `control.kind`，不能与内建的重名；`checkProperties` 的 `controls` 用合并后的这张表 |
| `rules` | `(document, context) => SchemaIssue[]`；问题码必须以「id 末段.」开头，否则 `runExtensionRules` 抛 `TypeError` |
| `editors` | 属性编辑器表的一层，按扩展顺序压在设计器内建的之上 |
| `commands` | 工具栏、菜单栏、上下文菜单、选中工具条与快捷键共用的命令，见下文「命令」 |
| `importers` / `exporters` | 粘贴、拖放、打开文件时的导入，以及导出成文件，见下文「导入与导出」 |
| `fieldSources` | 字段来源：导入字段对话框里的一页，见下文「字段来源」 |
| `setup` | 装上时调用，返回卸下时的清理 |

`DesignerExtensionCore` 只含 `id`、`controls` 与 `rules`，给只读纯数据与纯函数的 core 函数（校验、计算）用；`DesignerExtensionBase` 在它之上加设计器层的字段。各款的扩展类型按层是超集：设计器层 ⊇ 运行时层 ⊇ core 层，只用查看器的页面只引运行时层。

### 合并、冲突与装卸

```ts
import { createExtensionHost } from "@xihan-ui/designer-kit";

const host = createExtensionHost({
  builtins: [flowBuiltins],
  spaces: { "node-type": ext => Object.keys(ext.nodeTypes ?? {}) }, // 各款自己的名字空间
  context: () => commandContext(), // 给函数时每次装上现取
});
host.assign(designer.extensions ?? []); // 给 extensions 赋值时调用；冲突在这里抛
host.dispose(); // 元素离开文档时调用
```

- 顺序：内置在前，传入的按数组顺序在后。物料分组、追加的属性、规则执行、命令的缺省排列、面板的上下次序都按这个顺序。
- 命令的形状在合并时查：`panel` 与 `menu` 同时给、或两者都没给又没有 `run`，抛 `TypeError`（`assertCommandShape`）。
- 冲突在合并的那一刻抛 `DesignerExtensionError`：`code` 为 `designer.extension-conflict`，`space` 是名字空间，`key` 是重名的名字，`extensions` 是先后登记它的两个扩展的 id（与内建编辑方式重名时前一个是 `builtin`）。`assign` 抛错时什么都不变，设计器保持赋值前的状态。
- 查的名字空间：`extension`（扩展 id）、`command`、`shortcut`（`Mod` 按 Ctrl 算，`Mod+S` 与 `Ctrl+S` 算同一个）、`control`（含内建的那几种）、`importer`、`exporter`、`field-source`，以及 `spaces` 里各款的名字（种类、面板区名等）。不支持后登记的就地覆盖先登记的：要换掉内置行为，用自己的 id 另登记一项，再用命令排列或面板把内置那项去掉。
- 编辑器表例外：本来就是层叠模型，按顺序合并，后面的压前面的。
- 装卸按扩展对象的引用比对：去掉的调它 `setup` 返回的清理，新加的调 `setup`；id 没变但换了一个对象，当作卸下再装上。所以宿主要保持扩展对象的引用稳定，不要每次渲染都新建一个同 id 的对象。`dispose()` 按倒序全部卸下（内置的也卸），之后可以再 `assign`。

| 函数 | 说明 |
| --- | --- |
| `mergeExtensions(builtins, extensions, spaces?)` | 只合并查重，返回列表 |
| `createExtensionHost({ builtins?, spaces?, context })` | 合并查重加装卸：`assign(extensions)` 返回新列表，`list` 是当前列表，`dispose()` 全部卸下 |
| `extensionEditors(base, extensions)` | 编辑器表：`base` 是设计器内建的那层 |
| `extensionControls(extensions)` | 编辑方式合成一张表 |
| `extensionCommands(extensions)` | 命令按登记顺序排成 `Map`，键是命令 id |
| `runExtensionRules(extensions, document, context)` | 按扩展顺序逐条跑规则，检查问题码前缀，问题合成一个数组 |
| `extensionIssuePrefix(id)` | 扩展问题码的前缀：id 最后一个 `/` 之后的部分 |

### 命令

一条命令 `DesignerCommand<Ctx>` 同时是工具栏按钮、菜单栏条目、上下文菜单项、选中工具条按钮与快捷键：

| 字段 | 说明 |
| --- | --- |
| `id` | 全局唯一；扩展的命令用扩展 id 加点加名字，如 `@xihan-flow-pro/simulation.run` |
| `label` | 按钮与菜单项上的文字；给函数时每次刷新现取，随语言变 |
| `shortLabel` | 按钮上看得见的短文字，不给用 `label`；名字（读屏与提示）仍取 `label`，所以短文字要出现在 `label` 里（不分大小写），designer-shell 的命令工具栏在开发期发现不在时报一条告警 |
| `icon` | 图标记录，如 [`@xihan-ui/icons`](/guide/icons) 的图标 |
| `placement` | 缺省排列里出现在哪些位置：`toolbar`、`menubar:<菜单 id>`（菜单栏上的这张菜单，内置 `file`、`edit`、`view`、`help`）、`menu:<主体>`（这种主体的上下文菜单）或 `selection:<主体>`（选中这种主体时浮在选中框上的选中工具条）；主体由各款定，如 `node`、`element`、`blank`、`multiple`。不给即只经快捷键或宿主的命令排列出现 |
| `shortcut` | 快捷键，写法同 [`xh-kbd`](/components/kbd) 的 `keys`：`["Mod", "Shift", "P"]`，`Mod` 在 macOS 上是 ⌘，其余平台是 Ctrl |
| `alternateShortcuts` | 另外几组也能触发它的快捷键（如重做在 `Mod+Shift+Z` 之外再认 `["Ctrl", "Y"]`），与 `shortcut` 一样查重、一样命中，提示里只显示 `shortcut` |
| `enabled` | 此刻可不可用；不给即总是可用 |
| `visible` | 此刻存不存在：返回 `false` 时工具栏、菜单栏、上下文菜单与菜单命令里都不列它，快捷键不触发，执行也不跑（与 `enabled` 不同，`enabled` 是列着但不可点），如只在开发者模式下才有的调试入口 |
| `checked` | 给了就是开关式命令，按钮与菜单项显示选中状态 |
| `tone` | 语气，会删掉内容的命令写 `danger`，按钮与菜单项按这族色显示 |
| `run` | 执行；按钮、菜单项与快捷键都只在命令此刻可用时调用 |
| `panel` / `menu` / `select` | 弹层命令与菜单命令，见下文 |

快捷键与显示：

| 函数 | 说明 |
| --- | --- |
| `commandForShortcut(commands, event, context, platform)` | 这次按键命中（`shortcut` 或任一组 `alternateShortcuts`）的、此刻存在、可用并且有 `run` 的命令；`platform` 由 `@xihan-ui/core/hotkey` 的 `detectKbdPlatform()` 测出；`event` 只读 `key`、`code` 与四个修饰键 |
| `commandShortcuts(command)` | 一条命令的全部快捷键：`shortcut` 在前，`alternateShortcuts` 按先后在后；快捷键表与 `aria-keyshortcuts` 用它 |
| `commandVisible(command, context)` | 这条命令此刻存不存在：没写 `visible` 总是存在 |
| `shortcutKey(keys)` | 快捷键的比较用写法：修饰键排序在前、主键小写在后，`Mod` 落成 `Control`，如 `Control+Shift+p` |
| `formatShortcut(keys, platform)` | 显示文字：macOS 上 `⌘⇧P`，其余平台 `Ctrl+Shift+P` |
| `assertCommandShape(command)` / `isCommandMenuSeparator(entry)` | 查一条命令的形状，不合时抛 `TypeError`（合并时已经查过）；菜单命令的一项是不是分隔线 |

```ts
import { detectKbdPlatform } from "@xihan-ui/core/hotkey";
import { commandForShortcut, extensionCommands } from "@xihan-ui/designer-kit";

const commands = extensionCommands(host.list);
const platform = detectKbdPlatform();
designer.addEventListener("keydown", (event) => {
  const command = commandForShortcut(commands.values(), event, context, platform);
  if (command) {
    event.preventDefault();
    command.run(context);
  }
});
```

### 弹层命令与菜单命令

命令除了直接执行，还可以在工具栏上点开一块锚在按钮上的面板或一张菜单，两者只能给一个：

- **弹层命令**给 `panel(context) => { element, update?, destroy? }`：每次打开建一份，`element` 放进锚在按钮上的弹层，弹层开着时设计器状态变了调 `update`，关掉后调 `destroy`。打印的「页面设置」就这样做。
- **菜单命令**给 `menu(context)` 与 `select(value, context)`：`menu` 每次刷新现算各项，一项是条目 `{ value, label, icon?, checked?, group?, disabled?, tone? }`、另一条命令的 id（按那条命令的文字、图标、可用与语气铺，开关式命令带勾，选中即执行它），或 `"separator"`。条目选中时调 `select`。给了 `checked` 是可勾选的条目：写了 `group` 是同组单选，选中后菜单收起；没写是复选，选中后菜单不收起。
- 这两类命令可以不给 `run`：工具栏上点它们是打开弹层或菜单，不调 `run`，快捷键也不触发它们。要让快捷键也能打开，给一个 `run`，在里面调命令工具栏的 `open(id)`。
- 界面的部分（锚点、收进「更多」、焦点）见[设计器零件](./designer-shell#命令工具栏)。

```ts
const pageMenu: DesignerCommand<PrintContext> = {
  id: "page-menu",
  label: ctx => ctx.t.pagePosition(ctx.page, ctx.pages.length),
  placement: ["toolbar"],
  menu: ctx => [
    ...ctx.pages.map((page, index) => ({ value: page.id, label: page.name, checked: index === ctx.page, group: "page" })),
    "separator",
    "move-page-up",
    "move-page-down",
  ],
  select: (value, ctx) => ctx.designer.showPage(value),
};
```

### 导入与导出

导入器把粘贴、拖放与打开文件的内容换成片段或文档，导出器把当前文档换成文件；结果的形状由各款定。

| 类型 | 字段 |
| --- | --- |
| `DesignerImportSource` | `{ kind, mime?, name?, text?, file? }`：`kind` 是 `clipboard`、`drop` 或 `file`；文件带 `mime`、`name` 与 `file`（`Blob`），文本带 `mime`（`text/uri-list`、`text/html` 或 `text/plain`）与 `text`。designer-shell 的 `importSources` 把剪贴板与拖放数据列成这一组 |
| `DesignerImporter` | `{ id, accepts(source), fileTypes?, import(source, context) }`：`accepts` 只看类型、文件名或文本，不读文件内容，当场返回；`fileTypes` 是打开文件时选择框认的类型，MIME（`application/json`、`image/*`）或扩展名（`.json`）；`import` 可以是异步的 |
| `DesignerExporter` | `{ id, label, formats, export(format, context) }`：`formats` 如 `svg`、`png`、`xlsx`，`export` 得到 `Blob` 或文本 |

| 函数 | 说明 |
| --- | --- |
| `findImporter(importers, sources)` | 来源按先后，每个来源按导入器的先后问 `accepts`，返回第一个接下的导入器与那个来源；都不接时为 `undefined` |
| `importerAccept(importers)` | 打开文件时选择框的 `accept`：各导入器的 `fileTypes` 按先后去重、用逗号连起来；都没写时为空串，不限类型 |

### 字段来源

designer-shell 的导入字段对话框内置「JSON 样例」「JSON Schema」两页，扩展的 `fieldSources` 往后面加页，比如从接口请求取一份样例。页只负责拿到内容，推断、预览、勾选与确认都走对话框自己的那一套：

```ts
const request: DesignerFieldSource = {
  id: "@acme/request",
  label: "From an API",
  order: 100,
  create(host) {
    const element = host.document.createElement("form");
    element.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const response = await fetch("/api/orders/sample", { signal: host.signal });
        host.provide({ kind: "sample", value: await response.json() });
      }
      catch (error) {
        host.fail(String(error));
      }
    });
    return { element };
  },
};
```

- 对话框里内置两页固定在最前，字段来源按 `order`（不写按 100）排在后面，同值按登记顺序；页签显示 `label`，给了 `icon` 时图标排在它前面，图标是装饰，不参与页签的名字。
- `create(host)` 每次切到这一页时调用；切走或对话框关上时 `host.signal` 中止并调页的 `destroy()`，之后 `provide`、`fail` 不再生效。
- `provide(content)` 的内容是 `{ kind: "sample", value }`（JSON 样例）、`{ kind: "json-schema", value }`，或 `{ kind: "fields", fields, sample? }`（已经算好的字段）；再给一次就换掉上一次的。`fail(message)` 把页自己写的出错说明交给对话框显示。
- 字段来源 id 与别的扩展的重名时，合并时抛 `DesignerExtensionError`（名字空间 `field-source`）；与内置两页的 id（`sample`、`json-schema`）重名时对话框抛 `TypeError`。

### 模板里的扩展数据

文档与每个对象（节点、元素、字段、卡片、连线）都可以带 `extensions: { [扩展 id]: JsonObject }`（键名是 `EXTENSION_DATA_KEY`）。校验只查它是对象、每一块也是对象，里面不看；编辑操作、复制粘贴与导入导出原样带着走。扩展只读写自己 id 下的那一块，与宿主的业务数据分开。

| 函数 | 说明 |
| --- | --- |
| `getExtensionData(object, id)` | 读对象上某个扩展的数据，没有或不是对象时为 `undefined` |
| `setExtensionData(id, data, base?)` | 写入（`set`，补出缺的中间层）或去掉（`data` 为 `undefined`，`remove`）的路径编辑操作，`base` 是对象自己的路径 |
| `extensionDataPath(id, base?)` | 那一块在文档里的路径 |
| `checkExtensionData(object, path?)` | 结构检查，不是对象报 `invalid-type` |

```ts
history.execute([setExtensionData("@acme/audit", { owner: "alice" }, ["nodes", 3])], { label: "指定负责人" });
const audit = getExtensionData(doc.nodes[3], "@acme/audit"); // { owner: "alice" }
```

## 大型项目建议

- **只引用到的入口。** 只读的查看器不引 `./properties`、`./schema`、`./field-inference`；主入口的函数都可以摇树，按名字引用即可。
- **编辑一律走历史栈。** 包括程序发起的批量修改与导入：一组操作一次 `execute`，多次执行用 `transact`。绕过历史栈直接改文档，撤销会错位。
- **给步数上限算账。** `limit` 缺省 100。路径操作只存改动的部分，但 `set` 整个大对象时逆操作里存着整份旧值；替换整份文档（导入、编辑 JSON）这类大步多时，适当调小上限。
- **说明写成函数。** 多语言设计器的步骤说明写成 `() => t()…`，换语言后历史面板跟着变；对象名在执行时闭进去。
- **吸附目标先裁剪。** `snapRect` 对每个目标比对三条线，元素多时只交视口里的、或离指针近的元素。
- **扩展对象保持同一引用。** 宿主框架每次渲染都新建扩展对象，会让扩展反复卸下装上；把扩展定义在模块顶层或缓存起来。
- **问题码带前缀，严重程度交给宿主。** 各款的问题码写成 `node.xxx`，扩展的写成「id 末段.xxx」；宿主用 `withSeverity` 的 `overrides` 把某些问题调成警告或关掉，不改设计器代码。
- **稳定性。** 这个包在[版本政策](/guide/versioning#实验)里属于实验级：历史栈的事务与通知、视口与吸附的选项、路径编辑操作、属性描述、结构校验与扩展的形状仍会按四款设计器的接入反馈调整，升级前看[更新日志](/changelog)。

## 扩展与二次开发

**自己的操作类型。** 文档不是纯 JSON、或者想要语义化的操作（「移动节点」比「改 x、改 y」更好做说明与协同），就写自己的 `apply`：

```ts
import type { ApplyOperation } from "@xihan-ui/designer-kit";
import { createHistory } from "@xihan-ui/designer-kit";

interface Op { type: "move"; id: string; dx: number; dy: number }

const apply: ApplyOperation<Flow, Op> = (doc, op) => {
  if (op.dx === 0 && op.dy === 0)
    return { document: doc, inverse: [] }; // 没有变化：返回同一引用
  const nodes = doc.nodes.map(node => (node.id === op.id ? { ...node, x: node.x + op.dx, y: node.y + op.dy } : node));
  return { document: { ...doc, nodes }, inverse: [{ ...op, dx: -op.dx, dy: -op.dy }] };
};

const history = createHistory({ document: flow, apply, describe: ops => `移动 ${ops.length} 个节点` });
```

**自己的编辑方式。** 产品扩展属性描述的泛型参数加种类，登记 `ControlKind` 给校验，再在编辑器表的 `byControl` 里给编辑器：

```ts
interface StrokeControl { kind: "stroke" }
const descriptors: PropertyDescriptor<PropertyControl | StrokeControl>[] = [
  { path: ["border"], control: { kind: "stroke" }, group: "style" },
];
const issues = checkProperties(descriptors, element, { controls: { stroke: { check: value => (isStroke(value) ? undefined : "invalid-value") } } });
```

**自己的名字空间。** 各款的种类表、面板区名等也要查重时，交给 `createExtensionHost` 的 `spaces`：键是空间名，值从扩展里取出它登记的名字。冲突报出的 `space` 就是这个键。

## 常见问题

**撤销后文档没变回去？** `apply` 返回的逆操作不精确，或者 `apply` 修改了传入的文档。用路径编辑操作可以排除前者；后者在开发时可以先用 `@xihan-ui/core/json` 的深冻结把文档冻住，改动输入的地方会立即报错。

**连续输入撤销时一个字一个字地退？** 每次 `execute` 都要带同一个 `merge` 键，并且输入期间不能调 `seal()`；时间窗太短时给这次执行传 `mergeWithin: Infinity`。

**`execute` 之后历史没记下这一步？** 操作没有带来变化时（`apply` 返回同一引用）不入栈也不通知，这是有意的：重复点同一个对齐按钮不会产生空步。

**为什么吸附的阈值要除以 `zoom`？** 阈值与矩形同一坐标系（世界单位）。想要「屏幕上 6 像素内吸附」，放大到 2 倍时世界里只有 3 个单位。

**`DesignerExtensionError` 说快捷键冲突，但两个键写得不一样？** 比较时 `Mod` 按 Ctrl 算，`["Mod", "S"]` 与 `["Ctrl", "S"]` 在 Windows 与 Linux 上本来就是同一个键。

**框选时旋转过的元素明明没碰到也被选中？** `contain` 模式按旋转后的包围盒判断；需要按实际形状判断时用 `intersect`（自右向左拖）或自己调 `rotatedRectIntersects`。

## 延伸阅读

- [设计器零件](./designer-shell)：建在内核之上的 Web Components 界面零件。
- [表达式与格式](/runtime/expression)：属性描述 `format` 编辑方式用的格式说明。
- [指针与手势](/guide/pointer)：滚轮换算与拖拽会话。
- [命令模式](https://zh.wikipedia.org/wiki/命令模式)、[JSON Schema](https://json-schema.org/)、[JSON Pointer（RFC 6901）](https://www.rfc-editor.org/rfc/rfc6901)。
