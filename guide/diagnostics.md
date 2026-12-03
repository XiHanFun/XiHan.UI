来源：https://ui.docs.xihanfun.com/guide/diagnostics

# 诊断通道

组件在运行期发现契约问题时，不直接调用 `console.warn`，而是向诊断通道投递一条结构化记录。宿主订阅后，自行决定是打印、收集还是上报。

## 概念

### 为什么不直接打日志

契约问题需要被处理，不只是被看见。以 `wc.missing-part`（手写结构漏了一个必需部件）为例，同一条记录在三种场合有三种归宿：

- 开发时：在控制台明显报出。
- 测试中：让用例失败。
- 生产环境：保持静默，或只收集严重的那一级。

写死 `console.warn` 只能满足第一种。诊断通道把「发现问题」和「怎么处理」分开：组件只管投递，处理方式由宿主决定。

> 图：各处发现的问题都投递成一条记录，先过阈值与去重两道闸，再分给控制台与订阅者两路

### 取舍

| 做法 | 好处 | 代价 |
| --- | --- | --- |
| 组件直接 `console.warn` | 实现最简单 | 测试里断言不了，生产里关不掉，上报要去截获控制台 |
| 组件直接抛错 | 问题无法忽略 | 一个可恢复的小问题会让整页崩溃 |
| 诊断通道 | 一条记录多种归宿，按稳定的码分流 | 宿主要在入口做一次订阅，才能把问题接进自己的流程 |

库对大多数契约问题走诊断通道；只有继续运行会产生错误结果的情况才抛错，见下文[状态机错误](#状态机错误)。

## 快速开始

诊断 API 在 `@xihan-ui/core` 里，三端用法完全相同。安装适配器时 core 已经作为依赖装上；要在自己的代码里直接 import，需要把它列进项目依赖，版本与适配器同号：

```bash
pnpm add @xihan-ui/core
```

在应用入口订阅：

```ts
import { onDiagnostic } from "@xihan-ui/core";

onDiagnostic((record) => {
  if (record.code === "wc.missing-part")
    console.table({ code: record.code, scope: record.scope, part: record.part });
});
```

开发构建（`import.meta.env.DEV` 为真，例如 Vite 的开发服务器与 Vitest）下，诊断默认就会打印到控制台，不订阅也能看到。

## 记录的形状

```ts
interface DiagnosticRecord {
  readonly code: string; // 稳定标识，形如 'wc.missing-part'
  readonly level: "error" | "warn";
  readonly message: string; // 面向开发者的说明，文案会变
  readonly scope?: string; // 组件 scope，取 anatomy 名
  readonly instanceId?: string; // 区分同一组件的多个实例
  readonly part?: string; // 涉及的部件名
  readonly node?: Element; // 涉及的节点
  readonly detail?: Readonly<Record<string, unknown>>; // 附加数据
}
```

`code` 是稳定的，`message` 不是。订阅方按码分流，不要去匹配文案。码的新增与移除遵循[版本与兼容性政策](./versioning)。

## 现有的码

```ts
export const DIAGNOSTIC_CODES = {
  invariant: "core.invariant", // 断言不成立
  warn: "core.warn", // 条件告警
  layerDisposeNotTop: "core.layer.dispose-not-top", // dispose 的层上面还有开在它里面的层
  machineError: "machine.error", // 机器抛出 MachineError
  wcMissingPart: "wc.missing-part", // 作者未渲染必需的角色节点
  wcUnknownPart: "wc.unknown-part", // 角色节点的 part 名不在组件解剖内
  wcWrongPartTag: "wc.wrong-part-tag", // 角色节点的标签不满足要求，原生语义会静默失效
  wcStructureTakeoverOrder: "wc.structure-takeover-order", // 标准结构里可接管的部件没有排在 root 的末尾
  wcUnregisteredElement: "wc.unregistered-element", // 标准结构生成了一个还没注册的库内元素
  designerExtensionConflict: "designer.extension-conflict", // 设计器扩展在两处登记了同一个名字，给 extensions 赋值时抛错，不在诊断通道里报
  matrixCodeLogoDamage: "matrix-code.logo-damage", // 中心 logo 挖掉的码字超出纠错级别能恢复的量
  matrixCodeOptionIgnored: "matrix-code.option-ignored", // 二维码收到一个对当前码制没有意义的选项，按没给处理
  barCodeOptionIgnored: "bar-code.option-ignored", // 条形码收到一个对当前码制没有意义的选项，按没给处理
  progressOptionIgnored: "progress.option-ignored", // 进度条收到一个对当前形态或语义没有意义、或取值不合法的选项，按没给处理
  stepsOptionIgnored: "steps.option-ignored", // 步骤条收到一个对当前形态没有意义、或取值不合法的选项，按没给处理
  carouselSlideCountMismatch: "carousel.slide-count-mismatch", // 轮播渲染出来的条目比 slideCount 多：张数只看 slideCount，多出来的那几张翻不到
  stylesMissingSkin: "styles.missing-skin", // 页面上出现了组件，但它那份皮肤没被引入
  versionMismatch: "core.version-mismatch", // 适配器与 core 的版本不一致，锁步发版被打破
  ignoredSlot: "core.ignored-slot", // 作者给了默认插槽，但该组件不渲染插槽内容
  overlayStackingTrap: "overlay.stacking-trap", // 浮层的祖先建了层叠上下文，浮层的层号被困在其中
  scrollbarMissingScrollable: "scrollbar.missing-scrollable", // 滚动条挂载时找不到它要管的滚动容器
  overlayMissingAnchor: "overlay.missing-anchor", // 浮层展开了却没有锚点，位置无从算起
  portalUnreadableStylesheet: "portal.unreadable-stylesheet", // 有跨域样式表没以 CORS 加载，Portal 视觉桥的样式索引作废，浮层同步退回整表枚举
  buttonMissingName: "button.missing-name", // 仅图标的按钮没有可及名：aria-label、aria-labelledby、title 都没有，按钮里除去 aria-hidden 的部分也没有文字（视觉隐藏的文字算有）
  chartMissingName: "chart.missing-name", // 图表没有可及名：caption 部件、aria-label、aria-labelledby 都没有
  chartUnknownField: "chart.unknown-field", // 系列引用的字段在数据里不存在
  chartDuplicateSeries: "chart.duplicate-series", // 两个系列的 id 相同
  chartTooManySeries: "chart.too-many-series", // 分类系列超过 8 个：没有第 9 色
  chartMixedColorRoles: "chart.mixed-color-roles", // 同一张图混用分类色与语气色
  chartInvalidSlot: "chart.invalid-slot", // 固定色槽越界，或两个系列固定到同一槽
  chartStackOffsetConflict: "chart.stack-offset-conflict", // 同一堆叠组的 stackOffset 不一致
  chartLogDomain: "chart.log-domain", // 对数轴的定义域含 0 或跨越正负
  chartScaleParam: "chart.scale-param", // 坐标轴的参数无效：幂指数、对称对数常数、时区或最小厚度
  chartBarBaseline: "chart.bar-baseline", // 柱系列所在的值轴不含 0
  chartNegativeShare: "chart.negative-share", // 占比类图表出现负值
  chartInvalidRange: "chart.invalid-range", // 区间不合法：两端不是有限数，或下界大于上界
  chartMeterOnly: "chart.meter-only", // Progress 在非 meter 语义下用了分段、目标、量程刻度或指示方式
  chartAnnotationTarget: "chart.annotation-target", // 图表注释指向的系列不存在，或指向的类目不在轴上：这条注释不画
  chartOhlcRange: "chart.ohlc-range", // K 线的开高低收对不上：最低价高于开盘或收盘，或最高价低于开盘或收盘
  chartViolinRaw: "chart.violin-raw", // 小提琴图要原始值才画得出密度：箱线系列写了 style: 'violin'，y 却是算好的五数字段
  chartIndicatorCount: "chart.indicator-count", // 雷达图的指标少于 3 个或多于 10 个：围不成面，或轴挤在一起读不出来
  chartRadarOverlap: "chart.radar-overlap", // 雷达图的实体多于 3 个：多边形互相遮挡，按两两配对检查只有前 3 个色槽都合格；图照常画，按提醒报
  chartHierarchyShape: "chart.hierarchy-shape", // 层级图的数据组不成一棵树：扁平的行缺 idField / parentField，或 id 重复、父节点不存在、多个根、成环
  chartSankeyShape: "chart.sankey-shape", // 桑基图的流带不合法：成环、自环、端点不存在或节点重复；负值另报 chart.negative-share
  chartGraphShape: "chart.graph-shape", // 关系图的数据不合法：节点重复、连线的端点不存在、自环，或树布局下数据不是一棵树
  chartGraphSize: "chart.graph-size", // 关系图的节点太多：多于 500 个时交互变慢，按提醒报；多于 2000 个时不画，先聚合
  chartColumnsOption: "chart.columns-option", // 列式数据用了它不支持的写法（堆叠、瀑布、箱线、类目轴、横向、逐点标签、刷选……），或与 svg 渲染器同写
  chartColumnsUnsorted: "chart.columns-unsorted", // 列式数据里折线、K 线与柱共用的自变量列不是升序（追加了乱序的时间戳）
  chartOptionConflict: "chart.option-conflict", // 两种写法不能同时用：柱的涨跌取色（trend）与瀑布；等距排列（xAxis.ordinal）与对象数组
};
```

这份清单与 `@xihan-ui/core` 导出的 `DIAGNOSTIC_CODES` 逐条对账，不会遗漏，可以直接据此编写分流。

### 部件契约

`wc.*` 来自 Web Components 适配器：

- `wc.missing-part`、`wc.unknown-part`、`wc.wrong-part-tag` 校验部件契约，也是日常最常遇到的。手写 DOM 时漏了一个 `data-xh-part` 或写错名字，通道会明确指出节点与部件。
- 其余几条报告标准结构的问题。

部件契约的内容见[解剖与部件契约](./anatomy)。

### 状态机错误

`machine.error` 的 `detail.machineCode` 是状态机错误码，`scope` 是机器名。

- **开发期的契约检查。** 延时取值不合法（`INVALID_DELAY`）、挂载前发送事件（`SEND_BEFORE_MOUNT`）这类问题，在开发构建里投递后立即抛出 `MachineError`；生产构建里只投递，不抛出。
- **执行前置条件。** 状态机引用的实现必须存在：
  - `UNKNOWN_ACTION`、`UNKNOWN_GUARD`、`UNKNOWN_EFFECT`：`createMachine` 静态自检时发现缺项，直接抛出 `MachineError`，不经过诊断通道。
  - `MISSING_ACTION`、`MISSING_GUARD`、`MISSING_EFFECT`：动态列表或实现内部引用缺项。这三种在开发与生产都会先投递 `machine.error`，再抛出 `MachineError`，服务同时进入 `Stopped`。没有其他停机异常时，记录的 `detail.reason` 与抛出的 `MachineError` 是同一个对象；存在其他停机异常时，由随后的崩溃记录携带聚合结果。
- **崩溃。** 机器崩溃或正常停机清理失败时，`detail.reason` 保留实际的原始异常或聚合异常对象。cleanup 与 exit 同时出错时，它与调用方捕获的 `AggregateError` 是同一个对象，可以继续读取 `errors` 与 `cause`。

诊断阈值只控制记录是否送达，不会把错误改成继续执行、把 guard 当作 `false`，或只执行部分 effect。

### 漏引皮肤

`styles.missing-skin` 由皮肤探测报出。探测器在 `@xihan-ui/core/skin-check`，需要手动启动：

```ts
if (import.meta.env.DEV) {
  const { startSkinCheck } = await import("@xihan-ui/core/skin-check");
  startSkinCheck();
}
```

- `startSkinCheck({ root? })` 扫描页面上已有的组件，再用 [MutationObserver](https://developer.mozilla.org/zh-CN/docs/Web/API/MutationObserver) 跟踪新增的组件；每个 scope 只探测一次。返回停止观察的函数。
- 每份组件皮肤在自己的 scope 上写了一个 `--xh-<scope>-skin` 标记，取不到就说明那份 CSS 没加载。
- `root` 缺省为整篇文档。没有 `document` 的环境（服务端）直接返回空函数；`root` 所属的 Document 没有活动 Window 或不提供 `MutationObserver` 时抛错。

按需引入皮肤时怎样配合使用，见[开发模式下查漏引](/installation#开发模式下查漏引)。

### 版本不一致

`core.version-mismatch` 在开发构建里报出：适配器第一次创建状态机（或注册第一个元素）时，拿自己的版本与 core 比对，不一致就投递一条 `warn`，`detail` 里有 `name`、`version` 与 `coreVersion`。全部库包锁步发版，混装会导致类型对不上，甚至运行时出错。

## 级别、阈值与默认值

每条记录的 `level` 是 `error` 或 `warn`。通道的阈值有三档，决定哪些记录能送达：

| 阈值 | 送达 |
| --- | --- |
| `silent` | 全部丢弃 |
| `error` | 只送达 `error` |
| `warn` | `error` 与 `warn` 都送达 |

默认值取决于是否开发构建。判断依据是 [`import.meta.env.DEV`](https://cn.vite.dev/guide/env-and-mode) 是否为 `true`，读不到即视为否：

| 环境 | 阈值 | 控制台输出 | 去重 |
| --- | --- | --- | --- |
| 开发构建 | `warn` | 开 | 开 |
| 其余（生产构建、读不到该标志的环境） | `silent` | 关 | 开 |

生产默认 `silent`，记录在阈值处就被丢弃，不会到达去重、控制台与订阅者。需要在生产收集时，显式调高阈值并挂上订阅。

控制台输出的格式是 `[xh:<scope>] <message> (<code>)`，后面附上 `node` 与 `detail`；`error` 级走 `console.error`，`warn` 级走 `console.warn`。

## 接口

都从 `@xihan-ui/core` 导入：

| 导出 | 作用 |
| --- | --- |
| `onDiagnostic(handler)` | 订阅，返回退订函数 |
| `reportDiagnostic(record)` | 投递一条记录，自定义组件中使用 |
| `setDiagnosticsLevel(level)` | 设置阈值：`'error'`、`'warn'` 或 `'silent'` |
| `setDiagnosticsConsoleOutput(on)` | 内建控制台输出的开关 |
| `setDiagnosticsDedupe(on)` | 去重开关；关闭时同时清空已记下的记录 |
| `resetDiagnostics()` | 清空订阅者与去重记录，阈值、控制台输出、去重恢复为默认值 |
| `getDiagnostics()` | 取通道对象本身，另有 `getLevel()` 读取当前阈值 |
| `DIAGNOSTIC_CODES` | 上文的码表 |

去重时，`code`、`scope`、`instanceId`、`part` 与 `message` 全部相同的记录只送达一次。`message` 也参与比较：同一个码下文案不同，说明是不同的问题；只有逐帧重复的同一条才需要压缩。去重集有容量上限，满了就整体清空，长时间运行的页面不会无限增长。

## 隔离性

- 通道挂在全局对象上。同一页面中即使有多份 `@xihan-ui/core` 副本，也共用同一条通道。
- 订阅者抛出的错误会被吞掉，不会回流进组件：上报逻辑出错不影响界面。

## 在测试中使用

把阈值调到 `warn` 并订阅，就能把契约问题变成用例失败：

```ts
import type { DiagnosticRecord } from "@xihan-ui/core";
import { onDiagnostic, resetDiagnostics, setDiagnosticsConsoleOutput, setDiagnosticsLevel } from "@xihan-ui/core";
import { beforeEach, expect, it } from "vitest";

beforeEach(() => {
  // 清掉上一个用例的订阅与去重记录，否则同一条问题在后面的用例里不再送达
  resetDiagnostics();
  setDiagnosticsLevel("warn");
  setDiagnosticsConsoleOutput(false);
});

it("不应有契约问题", () => {
  const records: DiagnosticRecord[] = [];
  onDiagnostic(record => records.push(record));
  renderMyForm();
  expect(records).toEqual([]);
});
```

`renderMyForm` 代表你挂载被测界面的函数。

## 大型项目建议

- **在入口集中处理。** 应用入口订阅一次，按 `code` 前缀分流（`wc.*`、`chart.*`、`machine.error`……），不要在各个页面里各自订阅。
- **生产只收 `error`，并且只上报可序列化的字段。** `node` 是 DOM 元素，不能直接发给日志服务：

  ```ts
  import { onDiagnostic, setDiagnosticsLevel } from "@xihan-ui/core";

  setDiagnosticsLevel("error");
  onDiagnostic((record) => {
    sendToLogService({
      code: record.code,
      scope: record.scope,
      part: record.part,
      message: record.message,
    });
  });
  ```

  `sendToLogService` 代表你自己的上报函数。

- **CI 里把诊断当失败。** 组件测试与端到端测试都订阅诊断，有记录就判失败。部件契约、漏引皮肤这类问题在合并前就能拦下。
- **非 Vite 构建要自己打开。** 构建工具不提供 `import.meta.env.DEV` 时，开发环境也会按生产默认静默。这时在开发入口里显式调用 `setDiagnosticsLevel("warn")` 与 `setDiagnosticsConsoleOutput(true)`。
- **微前端与多份副本。** 同一页面里的多份 core 共用一条通道，订阅一次就能收到所有子应用的诊断；版本不一致时还会收到 `core.version-mismatch`。

## 扩展与二次开发

自己封装的组件也可以投递诊断，与库内的问题一起被订阅方处理。码用自己的前缀，避免与库内的码冲突：

```ts
import { reportDiagnostic } from "@xihan-ui/core";

export function checkUploaderProps(element: Element, accept: string | undefined): void {
  if (accept === undefined) {
    reportDiagnostic({
      code: "acme-uploader.missing-accept",
      level: "warn",
      scope: "acme-uploader",
      node: element,
      message: "没有设置 accept，用户可以选择任意类型的文件",
    });
  }
}
```

- 继续运行没有问题、只是结果可能不符合预期时，用 `warn`；会导致功能失效时，用 `error`。
- 给出 `scope`、`part` 与 `node`，控制台和订阅方都能直接定位到节点。
- 需要阻止继续执行时，仍然应该抛错；诊断通道只负责通知，不会中断执行。

## 常见问题

**开发时控制台里一条诊断都没有？**

构建工具可能没有提供 `import.meta.env.DEV`，通道按生产默认静默了。在开发入口里调用 `setDiagnosticsLevel("warn")` 与 `setDiagnosticsConsoleOutput(true)`。

**同一个问题只报了一次？**

去重默认开启。测试中每个用例前调用 `resetDiagnostics()`；需要每次都送达时，调用 `setDiagnosticsDedupe(false)`。

**阈值设成 `silent` 后，状态机还是抛错了？**

阈值只决定记录是否送达，不改变执行结果。开发构建里的机器契约问题照常抛出；`UNKNOWN_*` 与 `MISSING_*` 一类前置条件在任何环境都会抛出。

**按 `message` 分流可靠吗？**

不可靠。文案会调整，只有 `code` 是稳定的。

## 延伸阅读

- [解剖与部件契约](./anatomy)：部件契约校验的内容
- [Web Components 适配器](../adapters/web-components)：`wc.*` 码的来源
- [安装与接入](/installation#开发模式下查漏引)：开发模式下查漏引
- [版本与兼容性政策](./versioning)：码的新增与移除规则
- [Vite：环境变量和模式](https://cn.vite.dev/guide/env-and-mode)
- [MDN：import.meta](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/import.meta)
