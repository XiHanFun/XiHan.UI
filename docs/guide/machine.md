# 状态机运行时

`@xihan-ui/core` 里的状态机是一台轻量的分层有限状态机运行时，零第三方运行时依赖。组件的全部行为写在这里，因此它与框架无关：响应式由宿主框架经 `ReactiveRuntime` 接口注入。

## 概念

有限状态机把组件的行为写成“有哪些状态、在什么状态下收到什么事件、转到哪里、顺带做什么”（泛化概念见[状态机](/concepts/state-machine)）。它解决的是布尔标志堆出来的不可能状态：`isOpen && isClosing && !isMounted` 这类组合在状态机里根本写不出来。

| 取舍 | 状态机 | 散落的布尔标志与回调 |
| --- | --- | --- |
| 可能的状态 | 显式枚举，不存在非法组合 | 标志两两组合，非法组合要靠约定避免 |
| 行为复现 | 当前状态只由事件序列决定，三端可逐事件比对 | 取决于回调执行顺序与框架调度 |
| 静态分析 | 转移表是数据，可审计、可算覆盖率 | 逻辑藏在闭包里 |
| 代价 | 多一层概念，简单展示组件显得繁琐 | 起步快 |

本库的选择：凡是有交互状态的组件都跑状态机；纯展示组件（头像组、徽标等）没有状态机，只有 `connect`。业务里自建组件时，状态在两三个以内、事件不交叉的，用框架自己的响应式即可；出现“进行中 / 成功 / 失败 / 重试”或浮层开合这类多状态交叉时，写一台状态机更划算。

## 快速开始

一台最小的收藏开关状态机，用参考运行时 `createVanillaRuntime` 直接在 Node 里跑：

```ts
import { createService, setup } from "@xihan-ui/core";
import { createVanillaRuntime } from "@xihan-ui/core/vanilla";

interface ToggleSchema {
  props: { pressed?: boolean; defaultPressed?: boolean; disabled?: boolean; onPressedChange?: (pressed: boolean) => void };
  context: { pressed: boolean };
  computed: Record<string, never>;
  refs: Record<string, never>;
  state: "idle";
  event: { type: "TOGGLE" };
  tag: never;
  guard: "isDisabled";
  action: "flip";
  effect: never;
}

const { createMachine, guards } = setup<ToggleSchema>();

const toggleMachine = createMachine({
  name: "favorite",
  context: ({ prop, cell }) => ({
    pressed: cell(() => ({
      value: prop("pressed"),
      defaultValue: prop("defaultPressed") ?? false,
      onChange: value => prop("onPressedChange")?.(value),
    })),
  }),
  initialState: () => "idle",
  on: { TOGGLE: { guard: guards.not("isDisabled"), actions: ["flip"] } },
  states: { idle: {} },
  implementations: {
    guards: { isDisabled: ({ prop }) => !!prop("disabled") },
    actions: { flip: ({ context }) => context.set("pressed", p => !p) },
  },
});

const runtime = createVanillaRuntime();
const service = createService(toggleMachine, {
  props: () => ({ onPressedChange: v => console.log("onPressedChange", v) }),
  runtime,
});

runtime.start(); // 触发 onMount，服务进入 Started
service.send({ type: "TOGGLE" }); // 打印 onPressedChange true
service.context.get("pressed"); // true
```

三步：`setup` 绑定类型，`createMachine` 写出纯数据的配置，`createService` 配上运行时跑起来。组件库里的每台状态机都是这个形态，只是适配器替你创建了服务与运行时。

## 状态机的形态

手风琴的状态机节选（`ui/packages/engine/headless/src/accordion/accordion.machine.ts`）：

```ts
import type { AccordionSchema } from "./accordion.types";
import { setup } from "@xihan-ui/core";

const { createMachine } = setup<AccordionSchema>();

export const accordionMachine = createMachine({
  name: "accordion",
  context: ({ prop, cell }) => ({
    value: cell<string[]>(() => ({
      value: prop("value"),
      defaultValue: prop("defaultValue") ?? [],
      onChange: value => prop("onValueChange")?.({ value }),
    })),
  }),
  initialState: () => "idle",
  watch: ({ track, context, action }) => {
    track([() => context.get("value")], () => action(["markMoved"]));
  },
  states: {
    idle: {
      on: {
        "ITEM.TOGGLE": { actions: ["toggleItem"] },
        "VALUE.SET": { actions: ["setValue"] },
      },
    },
  },
  implementations: {
    actions: {
      toggleItem: ({ context, prop, event }) => { /* … */ },
      setValue: ({ context, prop, event }) => { /* … */ },
      markMoved: ({ context, refs }) => { /* … */ },
    },
  },
});
```

`setup<Schema>()` 是类型锚：一次绑定 schema，之后 `prop()`、`context.get()`、事件类型全部自动推断，不需要在每处重复写泛型。它返回 `{ createMachine, guards }`，`guards` 是 `and` / `or` / `not` 三个组合子。

Schema 是一个类型，按 `MachineSchema` 的十个键描述这台机器：`props`、`context`、`computed`、`refs`、`state`（状态路径字面量联合，如 `"closed" | "open" | "open.interacting"`）、`event`（带 `type` 的事件联合）、`tag`、`guard`、`action`、`effect`（后四个是名字的字符串联合）。

## 配置的各个面

| 字段 | 作用 |
| --- | --- |
| `name` | 机器名，出现在错误信息与诊断里 |
| `props` | 可选的归一函数 `({ props, scope }) => props`：补缺省值、校正非法输入。按宿主 getter 返回对象的身份缓存 |
| `context` | 状态机自身的状态，每项用 `cell()` 声明，自带受控语义 |
| `refs` | 不参与响应式的引用（DOM 取值器、宿主注入的配置、层注册器等） |
| `computed` | 由 context 与 props 派生的只读值；惰性求值、不缓存 |
| `initialState` | `({ prop }) => 状态`，可读 props 决定初态；复合状态自动下钻到叶子 |
| `entry` / `exit` | 机器级动作：首次挂载时、停机时各跑一次 |
| `effects` | 机器级副作用（根 effect）：伴随机器整个生命周期 |
| `watch` | `({ track, action, prop, context, computed }) => void`：注册依赖追踪，依赖变化时跑动作，受控回写走这里 |
| `on` | 根级转移表：任何状态下都能响应的事件 |
| `states` | 状态节点 |
| `implementations` | `guards` / `actions` / `effects` 的具名实现 |

### 状态节点与转移

| 状态节点字段 | 说明 |
| --- | --- |
| `on` | 本状态的转移表：事件类型 → 一条转移或一组转移 |
| `entry` / `exit` | 进入、离开本状态时跑的动作名列表（也可以是返回名字列表的函数） |
| `effects` | 本状态的副作用名列表：进入时挂、离开时拆 |
| `tags` | 标签，`state.hasTag()` 沿状态链查 |
| `initial` / `states` | 子状态与初始子状态：有子状态就必须写 `initial`，叶子不能写 |
| `id` | 全局唯一的状态 id，供 `#id` 跳转 |

| 转移字段 | 说明 |
| --- | --- |
| `target` | 目标状态，四种写法见下 |
| `actions` | 转移时跑的动作名列表 |
| `guard` | 守卫名，或 `and` / `or` / `not` 组合子 |
| `reenter` | 目标与当前相同时强制整条退出再进入（重跑 exit / entry、重挂 effect） |

`target` 的四种写法：

| 写法 | 解析为 |
| --- | --- |
| `"#idle"` | id 为 `idle` 的状态 |
| `".verifying"` | 声明这条转移的状态之下的子状态 |
| `"sending"` | 与声明这条转移的状态同父的兄弟状态（在顶层就是顶层状态） |
| `"busy.sending"` | 全路径 |

解析不出时抛 `BAD_TARGET`。目标是复合状态时按 `initial` 下钻到叶子。

一个事件可以配一组转移，按书写顺序取第一条守卫通过的；没有 `guard` 的那条就是兜底。转移表从当前叶子沿祖先往上找：**第一个声明了该事件的状态说了算**，它的那组转移都不通过时事件被丢弃，不会再回退到更上层或根级 `on`。只写 `guard`、不写 `target` 与 `actions` 的转移可以用来吞掉事件（守卫通过时什么都不做）。

<!-- eslint-skip -->

```ts
'COPY.TRIGGER': [
  { guard: 'isDisabled' }, // 禁用时吞掉
  { target: 'copying' }, // 兜底
],
```

### 具名实现

`states` 与 `on` 里的动作、守卫、副作用只写名字，实现放在 `implementations`。守卫写成内联函数会在 `createMachine` 时抛出 `INLINE_IMPL`（只放行 `and` / `or` / `not` 组合子的产物）；动作或副作用数组里混进内联函数时，它被当成一个名字收集，随后因找不到同名实现抛出 `UNKNOWN_ACTION` / `UNKNOWN_EFFECT`。`actions` 与 `effects` 也可以整体写成 `(params) => 名字数组`，按事件现选要跑的名字：这种写法不进静态审计，选出的名字在执行时才解析，没有实现时按 `MISSING_ACTION` / `MISSING_EFFECT` 报错。`createMachine` 在开发与生产环境都做这份静态审计：

| 错误码 | 含义 |
| --- | --- |
| `INLINE_IMPL` | 守卫写成了内联函数，或组合子的结构非法 |
| `UNKNOWN_ACTION` / `UNKNOWN_GUARD` / `UNKNOWN_EFFECT` | 引用了 `implementations` 里没有的名字 |
| `DUPLICATE_STATE_ID` | 两个状态用了同一个 `id` |
| `MISSING_INITIAL` / `BAD_INITIAL` / `ORPHAN_INITIAL` | 复合状态缺 `initial`、`initial` 不是子状态、叶子写了 `initial` |

实现必须是对应分组自身的数据属性函数；原型链成员、访问器和非函数值都不构成实现，审计也不会为了检查而调用 getter。这条约束的收益是状态图成为可静态分析的数据，测试可以计算转移覆盖率，而不是一组闭包。

```ts
createMachine({
  name: "bad",
  initialState: () => "a",
  states: { a: { on: { X: { actions: ["nope"] } } } },
});
// MachineError: [xh:machine:UNKNOWN_ACTION] action "nope" is referenced but not implemented in "bad"
```

## 受控与非受控：`cell`

值类组件的取值语义统一在 `cell` 一处，不由各组件自行判断：

```ts
value: cell<string[]>(() => ({
  value: prop("value"), // 传了就是受控
  defaultValue: prop("defaultValue") ?? [], // 只传它就是非受控
  onChange: value => prop("onValueChange")?.({ value }),
}));
```

`cell` 的参数是一个返回 `CellParams` 的函数，每次读写都重新求值：

| 参数 | 说明 |
| --- | --- |
| `value` | `!== undefined` 即判定为受控；每次读取现判，宿主中途开始传值立刻按受控走 |
| `defaultValue` | 非受控时的初值，也是 `reset()` 的落点 |
| `onChange(value, prev)` | 值按 `isEqual` 真变了才调 |
| `isEqual(a, b)` | 判等，缺省 `Object.is` |
| `debugName` | 调试用名字 |

规则：

- 受控：`context.set()` 不改内部值，只调用 `onChange` 通知宿主；读到的值始终是 `prop('value')`。
- 非受控：内部持有值，变更时同样调用 `onChange`。写入的顺序是先落值、再报告 `onChange`、最后通知宿主重渲。
- 从受控变回 `undefined` 表示转为非受控，不会强制复位。

`context` 门面上与 cell 相关的方法：`get(key)`、`set(key, value | prev => next)`、`initial(key)`（创建时的初值）、`reset(key)`（按当下的 `defaultValue` 重算并写回，受控时只发意图）、`dep(key)`（返回一个按值变化自增的版本号依赖，供 `track` 使用）。

浮层类组件的开关不经过 `cell`，而是采用意图与回写两段式，因为开合本身就是状态节点：

<!-- eslint-skip -->

```ts
'OPEN': [
  { guard: 'isOpenControlled', actions: ['invokeOnOpen'] }, // 受控：只发意图
  { target: 'open', actions: ['invokeOnOpen'] }, // 非受控：直接转移
],
'CONTROLLED.OPEN': { target: 'open' }, // 宿主写回 open 后由 watch 派发
```

`watch` 追踪 `prop('open')`，宿主写回新值时才派发 `CONTROLLED.OPEN` / `CONTROLLED.CLOSE`。受控组件因此不会自行变更状态。

### 初值的读取时机

`default*` 只给非受控状态提供初值，不追踪之后的变化；表单重置与 `reset` 例外，它们按当下的 `default*` 重算落点。三端对初值的取法相同，区别只在组件什么时候拿齐 props：

| 适配器 | 初值取自 | 之后再改 `default*` |
| --- | --- | --- |
| Vue | setup 时的 props | 不影响当前值 |
| React | 首次渲染的 props | 不影响当前值 |
| Web Components | 状态第一次被写入之前最后一次赋的值 | 写入之后不影响当前值 |

Vue 与 React 的 props 随组件一起创建，建立那一刻就是齐的。自定义元素的属性可以在连接之后才到：HTML 里的元素先被升级、连接，脚本排在之后的任务里才赋 `defaultValue`。元素因此把状态第一次被写入当作初始化的终点：在这之前给任一 `default*` 赋值，元素按新的初值重建状态机，结果与连接前就写好相同；升级前赋在实例上的值在连接时就计入。「写入」指挂载完成后状态节点变化（开合、勾选），或 `value` 这类对外报告变化的 `cell` 被改写，用户交互、方法调用、表单重置都算。赋值按内容比较，内容相同的新数组或对象不算换了初值。

运行中要换一份初值：Vue 与 React 换 `key` 重建组件，Web Components 换一个元素。只想改当前值就用受控属性。

### 表单重置

在根级 `on` 里声明 `FORM.RESET`（常量 `FORM_RESET_EVENT`）的机器会接收所在表单的 `reset` 事件，`declaresFormReset(machine)` 判断一台机器是否声明了它。动作里用 `resetDeclaredValue(params, key, valueProp, defaultProp)` 把某个 cell 回到当下的 `default*`：受控且没有 `default*` 时不动，返回 `false`。

## 副作用

副作用是“进入时取得资源、离开时释放”的那部分代码：定时器、事件监听、观察器、浮层层栈。写在 `implementations.effects` 里，返回一个清理函数。

状态级 effect 跟着状态走。剪贴板复制成功后停留一段时间再回到空闲：

<!-- eslint-skip -->

```ts
states: {
  copied: {
    entry: ['invokeCopied'],
    effects: ['trackTimeout'], // 进入 copied 时挂，离开时拆
    on: { 'after.timeout': { target: 'idle', actions: ['invokeIdle'] } },
  },
},
implementations: {
  effects: {
    trackTimeout: ({ prop, send }) =>
      setTimeoutEffect(() => send({ type: 'after.timeout' }), prop('timeout')),
  },
},
```

根 effect 跟着整台机器走。对话框的层、焦点域与滚动锁写在根级 `effects: ['trackOverlay', 'trackGesture']` 里，而不是 `open` 状态上：逻辑关闭之后资源仍要保留，等退场动画真正播完才释放（见[行为原语](./behavior)）。

`setTimeoutEffect(fn, ms)` 与 `setIntervalEffect(fn, ms)` 是两个现成的定时器工厂，`ms` 可以是数字或返回数字的函数，返回值就是清理函数。`ms` 不是有限非负数时报 `INVALID_DELAY`：投递进诊断通道，开发环境同时抛出，生产环境返回一个空清理函数。定时器发出的事件约定命名为 `after.<名字>`。

effect 拿到的参数与动作相同（见[服务的对外接口](#服务的对外接口)），其中 `event` 冻结为挂载时刻的快照。

::: details 运行时不变式

- **名字缺失即停机。** 函数形态的 `entry`、`exit`、`effects` 与实现里调用的 `action()`、`guard()` 只能在运行时得知名字：运行时先解析整份列表、经自有数据属性一次取得全部函数快照再执行，任一名字缺失都以 `MISSING_ACTION`、`MISSING_GUARD` 或 `MISSING_EFFECT` 上报、停止服务并抛出原错误，开发与生产一致。缺失 guard 不按 `false` 继续选分支，缺失 action 不被跳过，列表后部缺失 effect 也不会让前部 effect 先取得资源。`inspect` 只观察、不参与错误决策，观察器自身抛错被隔离，不能遮蔽 `MISSING_*`、阻止停机或替换原错误对象。
- **一批 effect 是一个事务。** 同一状态节点的一批 effect 先建在途路径登记，整批成功才保留为活动批次；后一项初始化抛错或挂载期间丢失路径所有权时，在途登记被摘除，已交出的 cleanup 立即按资源取得逆序全部回滚，某项 cleanup 抛错不阻断其余回滚。事务只能回滚已经返回给服务的 cleanup：单个 effect 在返回前取得了多项资源，要在自己的初始化抛错时逆序回滚。成功挂载的 cleanup 同样逆序执行；每条状态路径只有一份活动登记（返回 `void` 的也占位），机器内部重复挂载抛 `DUPLICATE_EFFECT_PATH`，不把两批 cleanup 隐式合并；退出状态时先从清理表摘除该路径再调 cleanup，崩溃停机时不会重复执行。
- **停机不可逆。** 停机一开始就进入 `Stopped`、关闭事件入口并清空待处理事件与 tracker，然后清完所有 effect 并运行 machine exit；cleanup 或 exit 里同步 `send` 不再推进机器，服务停止后重复 mount 也不会复活。effect 执行前路径就已处于「挂载中」：setup 里同步重入宿主 mount 在服务边界命中 `DUPLICATE_SERVICE_MOUNT`，按崩溃停机释放全部资源；setup 里同步停机时，迟到返回的 cleanup 当场逆序释放，当次编排立即终止，不再运行后续 entry 或根 effect，这次紧急清理的异常仍会暴露。
- **首次挂载的顺序固定。** 首次 mount 是不可重入的初始化边界：state effect → machine entry → state entry → 根 effect。根 effect 是整个生命周期的资源（层、焦点域、观察器），建起时读到的是进入完毕的初态，初态 entry 挑好的锚点（高亮项、焦点格）对它可见。四步全部提交前 `send` 按调用顺序进 FIFO，提交后先处理挂载前累积的 tracker 再统一消费队列；初始化失败或停机清空队列，不用半提交的状态继续转移。初始化来源与根 effect 用与用户状态路径不相交的内部标识，`__init__` 是合法的用户状态名，也可以与根 effect 同时使用。
- **异常一个不丢。** 无回滚异常时保留原初始化异常；回滚也失败（含 effect 初始化中缺项且 cleanup 失败）时以 `AggregateError` 同时携带原异常与全部回滚异常，最外层 `MachineError` 把这条异常链留在 `cause`。清理、exit 与原始崩溃同时抛错时，抛出与诊断通道收到同一份完整聚合异常，正常停机只有 cleanup 或 exit 失败时同理。可以抛出任意值：`null`、`undefined` 等非 `Error` 值用安全格式化的崩溃信息并在 `MachineError.cause` 保留原值，单个 cleanup 或 exit 抛出 `undefined` 也记为真实异常；抛出值无法转为文本时诊断使用稳定的「无法格式化的异常」文案。

:::

## 生命周期与一次事件

服务的生命周期只有三个状态，`getStatus()` 返回其一：

<MachineLifecycleDiagram caption="服务的三个状态：挂载钩子把它从 NotStarted 推到 Started，清理钩子或崩溃把它推到 Stopped，停机不可逆" />

一个事件从 `send` 到宿主重渲经过的步骤：

<MachineEventDiagram caption="一次事件的处理：找转移、选守卫、按六个阶段编排退出与进入，最后冲刷 watch 的 tracker" />

几点推论：

- **run-to-completion。** 动作里 `send` 的事件不会打断当前转移，而是排到队尾，等当前事件连同它引起的 tracker 都处理完再处理。
- **同态转移不重进。** 目标与当前相同、又没写 `reenter` 时，退出链与进入链都为空，只跑转移自己的动作。
- **防死循环。** 开发环境里一次冲刷超过一万步仍未平息时抛 `EVENT_LOOP`，多半是动作与 watch 互相触发。
- **挂载前发事件。** 状态为 `NotStarted` 时 `send` 报 `SEND_BEFORE_MOUNT`：投递进诊断通道，开发环境同时抛出。

## 服务与响应式运行时

状态机配置是纯数据，运行需要一个服务：

```ts
import { createService } from "@xihan-ui/core";

const service = createService(accordionMachine, {
  props: () => ({ multiple: true, defaultValue: ["a"] }),
  runtime, // ReactiveRuntime，由宿主提供
  scope, // DOM 环境抽象，可省略
});
```

| 选项 | 说明 |
| --- | --- |
| `props` | 返回 props 的 getter，必须保持 getter 形态以维持响应性；可额外带 `id`、`ids`、`getRootNode` |
| `runtime` | 响应式运行时 |
| `scope` | DOM 环境（id 生成、文档与窗口取值等）；不传时内部用计数器 id 生成器建一个，适合无 DOM 的测试 |
| `inspect` | 观察回调，见[调试](#调试) |

`ReactiveRuntime` 是状态机与框架之间唯一的接口：

| 成员 | 契约 |
| --- | --- |
| `name` | 运行时名字 |
| `isServer` | 服务端渲染标记；为 `true` 时 `onMount` 永不触发，服务停在 `NotStarted` |
| `cell(params)` | 建一个带受控语义的格子；各运行时共用 `createCell` 的读写规则，只交出“值存在哪儿”与“变了通知谁” |
| `track(deps, fn)` | 依赖追踪；`deps` 用 `Object.is` 逐项比较，变了才调 `fn` |
| `flush(fn)` | 把 `fn` 推迟到宿主完成一次渲染提交之后 |
| `onMount(fn)` / `onCleanup(fn)` | 宿主挂载、卸载时调用 |

四份实现：

| 运行时 | 来源 | 用途 |
| --- | --- | --- |
| Vue | `@xihan-ui/vue` 的 `createVueRuntime({ start })` | Vue 适配器 |
| React | `@xihan-ui/react` 的 `createReactRuntime()` | React 适配器 |
| 元素运行时 | `@xihan-ui/web-components` 的 `createElementRuntime(host)` | Web Components 适配器，挂在元素基类的控制器生命周期上 |
| vanilla | `@xihan-ui/core/vanilla` 的 `createVanillaRuntime({ isServer })` | 单元测试、基准测试与自写宿主 |

vanilla 运行时是一个同步 dirty 循环的微 signal 实现，也是这套契约的参考实现：在它之上多了 `signal()`、`start()`、`stop()`、`subscribe()` 四个成员，测试用 `start()` / `stop()` 手动驱动挂载与清理。接入新框架时按它实现一份即可。

### 适配器里的运行时

| 接口 | Vue | React | Web Components |
| --- | --- | --- | --- |
| `cell` | `shallowRef` 存值，`triggerRef` 通知 | 闭包存值；写入递增版本号，经 `useSyncExternalStore` 触发重渲 | 闭包存值；写入调 `host.requestUpdate()` |
| `track` | `watch(deps, fn, { flush: 'pre' })` | 拉式：每次提交后逐项比对依赖 | 拉式：每次宿主更新时逐项比对依赖 |
| `flush` | `nextTick(() => nextTick(fn))`，跨过两轮 tick 等 DOM 落定 | 先用 `flushSync` 同步提交排队的更新再跑回调；渲染体与自身 effect 内改走微任务，一轮最多 100 次 | 先让出一个微任务，再等 `host.updateComplete` 为真，最多等 100 轮 |
| `onMount` | `onMounted`；`start: 'setup'` 或不在组件内时当场执行 | 布局 effect 里运行（提交后、绘制前） | 元素连接时运行 |
| `onCleanup` | `onBeforeUnmount` | 卸载时逆序运行 | 元素断开时逆序运行 |

React 与 Web Components 的 `track` 是拉式的，与 Vue 不同。Vue 的 `watch` 挂在响应式源上，源变化即通知；React 中 props 的变化不经过任何可订阅的源，它是下一次渲染函数的入参。推式实现在这里永远收不到 props 变化：106 个状态机中的 `track` 与 102 个 `watch` 块会全部静默失效且不报错。

Vue 运行时的 `start` 缺省为 `'mounted'`：等宿主组件挂载、节点落定后再进初态，浮层定位、焦点域这类效应一进初态就读自己的节点。`'setup'` 只给没有 DOM 锚点的机器用（命令式服务宿主的队列机器），在 setup 里当场启动。

### useMachine

三端组件都经各自的 `useMachine` 建服务，props 传的是 getter 而不是对象：

- **Vue**：`useMachine(machine, userProps, scope?, { start?, formField? })`。`userProps` 可以是对象、ref 或 getter。求值放在一个 `computed` 里：连接层每读一个 prop 都会经过它，依赖没动时复用同一份展开结果（状态机的身份缓存跟着命中），依赖一动就产出新对象。失效面与组件自己的重渲一致，getter 因此必须只读响应式来源：组件 props、`attrs`、ref、注入的上下文、全局配置。读普通变量或普通数组的长度不会让它重算。
- **React**：`useMachine(machine, getProps, options)`。每次渲染读取，状态机读到的始终是当前帧的值。getter 的求值带一份记忆，钥匙有两把：渲染轮次与机器版本号。前者盖住组件 props 与渲染期赋值的 ref，后者是「任意一台机器的 cell 变过一次」的全局计数，盖住那些从别的机器现读的派生 props（取色器里内嵌的滑杆、分页里内嵌的页长下拉）。两把钥匙都没动时连接层共用同一份展开结果，任一动了当场作废。确实要在同一拍生效、等不到下一轮渲染的状态（气泡确认的挂起态就是一例）落 ref 之后调一次 `invalidateMachineProps()` 让记忆作废，别默默地读。`options` 里另有 `scope`、`onCreate`（挂载前交出 refs）、`formField`、`fieldset` 等。

两端的 `useMachine` 都在这一处并入全局配置的缺省值、所在表单字段的值与禁用 `<fieldset>` 的判定，组件不必逐个接线。

## 服务的对外接口

`connect` 获得的 `service` 包含以下成员：

| 成员 | 用途 |
| --- | --- |
| `state` | `get()` / `previous()` / `initial` / `matches(...)` / `hasTag()`；`matches('busy')` 对 `busy.sending` 也成立 |
| `context` | 读写 context 格子，见上文 |
| `computed(key)` | 读派生值 |
| `prop(key)` | 读归一后的 props |
| `refs` | `get()` / `set()` 非响应式引用 |
| `event` | `current()` / `previous()` / `is(type)` |
| `send(event)` | 派发事件 |
| `scope` | DOM 环境：`getDoc()` / `getWin()` / `partId()` / `getActiveElement()` 等 |
| `machine` / `getStatus()` | 状态机配置本身与生命周期状态 |

没有直接修改状态的入口。状态只能由事件驱动转移，这条限制使当前状态始终可以由事件序列复现：跨适配器一致性测试正是依靠这一点比对各适配器。

动作、守卫、effect 与 `computed` 拿到的参数在上表之外还有：`action(names)`（在实现里调用别的动作）、`guard(expr)`（求一个守卫）、`choose(transitions)`（按转移表的规则挑一条）、`track(deps, fn)`、`flush(fn)`。

## 调试

`createService` 的 `inspect` 选项是一个观察回调。运行时在某个名字找不到实现、即将以 `MISSING_*` 停机之前调用它一次，形如 `{ type: 'event', machineName, state, detail: 'unhandled: <名字>' }`；回调自己抛错会被隔离，不影响停机。

```ts
createService(dialogMachine, {
  props: () => ({}),
  runtime,
  inspect: e => console.warn(e.machineName, e.state, e.detail),
});
```

更常用的是诊断通道：状态机错误统一以 `machine.error` 码投递（见[诊断通道](./diagnostics)），`detail.machineCode` 是具体的错误码。`MachineError` 的 `message` 形如 `[xh:machine:<码>] (<机器名>) <说明>`，`code` 与 `machineName` 也可以直接读。

“开发环境”指构建工具注入了 `import.meta.env.DEV === true`（如 Vite 开发服务器）。`SEND_BEFORE_MOUNT`、`INVALID_DELAY` 只在开发环境抛出，`EVENT_LOOP` 只在开发环境检查；静态审计与 `MISSING_*` 在任何环境都抛出。

## 大型项目建议

- **业务状态机与组件状态机分开**。组件库的状态机只管交互；“提交中、成功、失败”这类业务流程写成自己的状态机，用受控属性驱动组件，不要往组件状态机里塞业务逻辑。
- **SSR 下不跑效应**。服务端运行时的 `isServer` 为真，`onMount` 不触发，服务停在 `NotStarted`：初态与 context 照常算出、`connect` 照常产出属性，但不挂任何 effect。自写的 effect 不必再判断服务端；需要 DOM 的读取放在 effect 或 `flush` 里，不要放在 `context` 或 `computed` 的求值里。
- **受控只在必要时用**。受控意味着每次变更都绕宿主一圈；只需要读值的场合监听 `onXxxChange` 即可，需要拦截或联动时再改受控。
- **用诊断通道收集状态机错误**。生产环境里 `SEND_BEFORE_MOUNT` 等不抛出，只进诊断通道；在应用入口订阅它，把 `machine.error` 上报到监控。
- **自建机器的 `name` 不与库内组件同名**。Vue 与 React 的 `useMachine` 按机器名并入全局配置的缺省值与表单字段绑定，与库内组件同名会把那个组件的全局配置套到你的机器上。
- **测试按事件序列写**。单元测试用 vanilla 运行时：`createService` → `runtime.start()` → 一串 `send` → 断言 `state.get()` 与 context，不依赖 DOM 与框架。

## 扩展与二次开发

### 给业务组件写一台状态机

照[快速开始](#快速开始)写好配置后，三端各用自己的 `useMachine` 跑起来，再用 `connect` 风格的纯函数把状态投影成属性（见 [connect 与属性产出](./connect#扩展与二次开发)）：

::: code-group

```ts [Vue]
import { useMachine } from "@xihan-ui/vue";
import { computed } from "vue";

export function useToggle(props: { disabled?: boolean }) {
  const service = useMachine(toggleMachine, () => ({ ...props }));
  return computed(() => ({
    pressed: service.context.get("pressed"),
    toggle: () => service.send({ type: "TOGGLE" }),
  }));
}
```

```ts [React]
import { useMachine } from "@xihan-ui/react";

export function useToggle(props: { disabled?: boolean }) {
  const service = useMachine(toggleMachine, () => props);
  return {
    pressed: service.context.get("pressed"),
    toggle: () => service.send({ type: "TOGGLE" }),
  };
}
```

:::

### 包裹库内组件的状态

库内组件不暴露服务本身，对外只有受控属性与事件。要在外面加业务规则（如“未保存时不许关闭对话框”），用受控的 `open` 加 `onOpenChange` 拦截，而不是去改组件的状态机。

### 接入新的框架

为一个新框架写适配器时，实现一份 `ReactiveRuntime`：`cell` 用 `createCell(params, { store, changed, notify })` 搭，`track` 按框架是推式还是拉式选实现（拉式可复用 `createPullTrackers()`），`flush` 必须保证回调在 DOM 落定之后运行，`isServer` 在服务端为真。照 vanilla 运行时的单元测试逐条跑通即可。

## 常见问题

**为什么 `send` 之后 `state.get()` 还是旧值？** 如果是在动作或 effect 里 `send`，新事件排在队尾，当前事件处理完才轮到它。

**为什么 watch 没触发？** `track` 的依赖用 `Object.is` 比较：原地修改数组或对象不会被看到，要换新引用；或者用 `context.dep(key)` 作依赖。

**状态机里能不能直接读 DOM？** 能，经 `scope` 与 `refs` 读，并且只在 effect、动作或 `flush` 回调里读；`context` 与 `computed` 的求值要保持纯。

## 相关

- [connect 与属性产出](./connect)：从服务到 DOM 属性
- [行为原语](./behavior)：effects 中调用的原语
- [测试与质量门禁](./testing)：转移覆盖率与一致性判据
- [状态机](/concepts/state-machine)：概念与适用场景
