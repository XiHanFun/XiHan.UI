# 状态机

有限状态机把一段行为写成「有哪些状态、在什么状态下收到什么事件、转到哪里、顺带做什么」。XiHan.UI 里凡是有交互状态的组件都由一台状态机驱动：对话框的开合、提示气泡的延时、开关的拖动都写在状态机里，三个适配器跑的是同一台机器。本页讲概念与取舍，运行时的完整用法见[状态机运行时](/guide/machine)。

## 是什么

### 有限状态机

有限状态机（finite-state machine，FSM）由有限个状态组成，任一时刻只处在其中一个；外部发来事件，机器按当前状态查表，决定转去哪个状态。下面的术语以对话框为例，名字都取自 `ui/packages/engine/headless/src/dialog/dialog.machine.ts`：

| 术语 | 含义 | 对话框里的例子 |
| --- | --- | --- |
| 状态（state） | 机器此刻所处的情形，彼此互斥 | `closed`、`open` |
| 事件（event） | 从外部发给机器的消息，只描述「发生了什么」 | `OPEN`、`CLOSE`、`TOGGLE` |
| 转移（transition） | 某个状态收到某个事件后去往的目标 | `closed` 收到 `OPEN` → `open` |
| 守卫（guard） | 转移的前置条件，为假时这条转移不生效 | `isOpenControlled`：宿主传了 `open` 就是受控 |
| 动作（action） | 转移时或进出状态时顺带执行的一次性操作 | `invokeOnOpen`：通知宿主「要打开」 |
| 进入 / 退出动作 | 进入或离开某个状态时执行的动作 | 进入 `open` 时跑 `resetOffset`，离开时跑 `releasePress` |

关键在于：**事件只是请求，接不接、怎么接由当前状态决定**。同一个 `TOGGLE`，在 `closed` 里是打开，在 `open` 里是关闭；当前状态没有声明的事件直接丢弃，不会产生半截效果。

### 状态图

平铺的状态机状态一多就会爆炸：每加一个维度，状态数翻倍。状态图（statecharts）是 David Harel 在 1987 年提出的扩展，主要补了三样东西：

- **层次。** 状态可以嵌套，父状态下的子状态共享父状态的转移与资源。
- **并发。** 几组互不相干的状态各自独立运转（正交区域）。
- **历史。** 回到一个复合状态时，可以恢复离开前所在的子状态。

此外还有进入 / 退出动作、带守卫的转移等。UML 的状态机图以它为基础，W3C 的 SCXML 是它的一份 XML 表示。

本库的运行时取了状态图里与组件交互关系最密切的部分：嵌套状态（`states` 加 `initial`）、进入 / 退出动作、守卫、随状态挂拆的副作用与标签（`tags`）。不提供并发区域与历史状态：组件里互不相干的维度（比如开关的「按住」与「开 / 关」）放在 `context` 的格子里，而不是拆成并发区域。

## 解决什么问题

### 布尔标志拼出的不可能状态

用几个布尔量描述一个提示气泡：`isOpen`、`isWaitingToOpen`、`isWaitingToClose`。三个布尔量能拼出八种组合，合法的只有四种；`isOpen && isWaitingToOpen` 这类组合要靠每个回调里的约定避免，漏一处就是一个时序缺陷：

- 指针移入后开始计时，计时还没到又移出了，计时器要记得取消。
- 关闭延时中指针又移回来，要取消关闭计时、保持打开。
- 键盘聚焦要立刻打开，不等延时；按 Escape 要立刻关闭，不管正在等什么。

写成状态图，这些都是表里的一行：

<ConceptStateMachineTooltipDiagram caption="提示气泡（tooltip.machine.ts）：opening 与 closing 各自挂着计时器，离开状态时计时器随之撤下；visible 是复合态，定位等资源挂在它这一层" />

计时器写成状态上的副作用：进入 `opening` 时挂上 `waitForOpenDelay`，离开时自动撤下。指针在计时中移出，机器回到 `closed`，计时器跟着被清理，不存在「计时器忘了取消」这回事。`open` 与 `closing` 是 `visible` 的子态，两者之间来回切换时，挂在 `visible` 上的定位不会被拆掉重建。

### 其他好处

- **事件到得不是时候也安全。** 关闭之后才到的计时事件、动画结束事件，当前状态没有声明就丢弃，不需要在每个回调开头判断「现在还该不该做」。
- **行为可复现。** 当前状态只由事件序列决定。同一串事件喂给三个适配器，得到同一个状态与同一份 DOM 属性，跨适配器一致性测试就是这样逐事件比对的。
- **转移表是数据。** 状态、事件与转移写成普通对象，可以静态审计（引用了不存在的动作名在创建时就报错）、画图、统计覆盖。

## 优缺点

| 优点 | 代价 |
| --- | --- |
| 非法状态组合写不出来 | 多一层概念：状态、事件、守卫、动作要分开命名 |
| 资源随状态挂拆，时序缺陷少 | 简单的开关、计数器写成状态机显得繁琐 |
| 行为与框架无关，三端共用一份 | 调试时要从「发了什么事件」推到「为什么转到这里」 |
| 转移表可审计、可测试，测试按事件序列写 | 状态命名与切分要有设计，切得太细反而难读 |

## 适用场景

适合写成状态机的：

- **有阶段的交互。** 浮层的开合与进出场、带延时的悬停、拖动的「按下 → 拖动中 → 松手落定」。
- **异步流程。** 「空闲 → 进行中 → 成功 / 失败 → 重试」，尤其是进行中还能取消、失败后能重试的那种。
- **键盘与焦点规则多的复合控件。** 组合框、菜单、日期面板：同一个按键在不同状态下含义不同。
- **要在几个框架里复用的行为。** 机器本身不依赖任何框架，换宿主只换运行时。

不必写成状态机的：

- 两三个状态、事件互不交叉，比如一个展开 / 收起的面板，框架自己的响应式就够。
- 纯展示：没有交互，就没有状态可言。
- 数据本身：列表内容、表单字段值是数据，放在 `context` 里；状态只描述「处在哪个阶段」，数量有限。

## 本库怎么落地

### 对话框：closed ↔ open

对话框只有两个状态，但把受控与非受控、资源与动画都安排得清清楚楚：

<ConceptStateMachineDialogDiagram caption="对话框（dialog.machine.ts）：非受控时事件直接转移；受控时只发意图，宿主写回 open 后由 watch 派发 CONTROLLED.* 完成转移" />

- **非受控**（没传 `open`）：`closed` 收到 `OPEN` 或 `TOGGLE`，守卫 `isOpenControlled` 为假，走第二条转移，转到 `open`，同时用 `invokeOnOpen` 通知宿主。
- **受控**（传了 `open`）：守卫为真，第一条转移没有 `target`，只跑 `invokeOnOpen` 把意图交给宿主，状态不动。宿主把 `open` 改成 `true` 后，`watch` 里追踪 `prop('open')` 的那一条派发 `CONTROLLED.OPEN`，这才转到 `open`。宿主不改，对话框就不开：拦截「未保存不许关」这类规则就靠这一点。
- **资源不随状态走。** 层栈、焦点域、滚动锁挂在整台机器的副作用 `trackOverlay` 上，而不是 `open` 状态上：逻辑上已经 `closed`，退场动画还在播，资源要等动画播完才释放。

转移表的写法（节选）：

```ts
const { createMachine } = setup<DialogSchema>();

export const dialogMachine = createMachine({
  name: "dialog",
  initialState: ({ prop }) => (openAtMount(prop) ? "open" : "closed"),
  effects: ["trackOverlay", "trackGesture"],
  watch: ({ track, prop, action }) => {
    track([() => prop("open")], () => action(["syncOpen"]));
  },
  states: {
    closed: {
      on: {
        "OPEN": [
          { guard: "isOpenControlled", actions: ["invokeOnOpen"] },
          { target: "open", actions: ["invokeOnOpen"] },
        ],
        "CONTROLLED.OPEN": { target: "open" },
      },
    },
    open: {
      on: {
        "CLOSE": [
          { guard: "isOpenControlled", actions: ["invokeOnClose"] },
          { target: "closed", actions: ["invokeOnClose"] },
        ],
        "CONTROLLED.CLOSE": { target: "closed" },
      },
    },
  },
  implementations: { /* guards、actions、effects 的具名实现 */ },
});
```

几条约定：

- **`setup<Schema>()` 绑定类型。** Schema 列出这台机器的 props、状态名、事件联合与守卫、动作、副作用的名字，之后 `prop()`、`send()`、`matches()` 都按它检查。
- **转移表里只写名字。** 守卫、动作、副作用的实现集中在 `implementations` 里。引用了没有实现的名字，`createMachine` 当场抛出 `UNKNOWN_ACTION`、`UNKNOWN_GUARD` 或 `UNKNOWN_EFFECT`；守卫写成内联函数抛 `INLINE_IMPL`，组合守卫用 `setup` 返回的 `guards.and` / `or` / `not`，比如审批组件的 `guards.and("isStatusControlled", "canApprove")`。
- **一条事件对应一个数组时按顺序挑。** 第一条守卫通过（或没有守卫）的转移生效，其余忽略。

### 受控值怎么接

状态机里有两种受控：

| 受控的是什么 | 写法 | 例子 |
| --- | --- | --- |
| 一个值 | `context` 里用 `cell` 声明：`value` 不是 `undefined` 就是受控，写入只调 `onChange` 报给宿主，读到的始终是宿主传的值 | 手风琴的 `value`、滑块的 `value` |
| 状态节点本身 | 意图与回写两段：用户事件只发意图，`watch` 追踪受控属性，宿主写回后派发 `CONTROLLED.*` 完成转移 | 对话框的 `open`、开关的 `checked` |

`watch` 里的 `track(deps, fn)` 盯住宿主传进来的值：依赖用 `Object.is` 逐项比较，变了才跑。Vue 运行时把它接到 Vue 的 `watch` 上，React 与自定义元素在每次渲染或更新之后逐项比对，机器里的写法三端相同。细节见[状态机运行时 · 受控与非受控](/guide/machine#受控与非受控-cell)。

### 副作用与时间

计时器、监听器、观察器这类「取得之后要释放」的资源写成副作用：实现返回一个清理函数，挂在状态上就随状态进出挂拆，挂在机器根上就随整台机器挂拆。`setTimeoutEffect(fn, ms)` 与 `setIntervalEffect(fn, ms)` 是现成的定时器工厂，定时器发出的事件约定命名为 `after.<名字>`，提示气泡的 `after.openDelay`、`after.closeDelay` 就是这样来的。

### 自己写一台

业务里自建一个交互组件时，可以用同一套运行时。下面是一个「复制」按钮的机器（`copy-button.machine.ts`）：复制后显示「已复制」，一段时间后自动回到空闲；已复制期间再点一次，重新计时：

```ts
import type { MachineSchema } from "@xihan-ui/core";
import { setTimeoutEffect, setup } from "@xihan-ui/core";

interface CopySchema extends MachineSchema {
  props: { resetDelay?: number; onCopied?: () => void };
  state: "idle" | "copied";
  event: { type: "COPY" } | { type: "RESET" };
  action: "notifyCopied";
  effect: "waitForReset";
}

const { createMachine } = setup<CopySchema>();

export const copyMachine = createMachine({
  name: "copy-button",
  initialState: () => "idle",
  states: {
    idle: {
      on: { COPY: { target: "copied", actions: ["notifyCopied"] } },
    },
    copied: {
      effects: ["waitForReset"],
      on: {
        COPY: { target: "copied", reenter: true, actions: ["notifyCopied"] },
        RESET: { target: "idle" },
      },
    },
  },
  implementations: {
    actions: {
      notifyCopied: ({ prop }) => prop("onCopied")?.(),
    },
    effects: {
      waitForReset: ({ prop, send }) =>
        setTimeoutEffect(() => send({ type: "RESET" }), prop("resetDelay") ?? 2000),
    },
  },
});
```

`copied` 收到 `COPY` 时目标还是自己，写了 `reenter: true` 才会整条退出再进入，旧的计时器被清理、新的计时器重新挂上；不写的话只跑转移自己的动作，计时照旧。`idle` 里没有声明 `RESET`，迟到的 `RESET` 直接丢弃。

三端各用自己的 `useMachine` 把它跑起来，`service.state.matches()` 随状态变化重新求值：

::: code-group

```ts [Vue]
import { useMachine } from "@xihan-ui/vue";
import { computed } from "vue";
import { copyMachine } from "./copy-button.machine";

export function useCopyButton(text: () => string) {
  const service = useMachine(copyMachine, () => ({ resetDelay: 1500 }));
  return computed(() => ({
    copied: service.state.matches("copied"),
    copy: async () => {
      await navigator.clipboard.writeText(text());
      service.send({ type: "COPY" });
    },
  }));
}
```

```ts [React]
import { useMachine } from "@xihan-ui/react";
import { copyMachine } from "./copy-button.machine";

export function useCopyButton(text: string) {
  const service = useMachine(copyMachine, () => ({ resetDelay: 1500 }));
  return {
    copied: service.state.matches("copied"),
    copy: async () => {
      await navigator.clipboard.writeText(text);
      service.send({ type: "COPY" });
    },
  };
}
```

:::

不经过任何框架也能跑：`@xihan-ui/core/vanilla` 的 `createVanillaRuntime()` 是一份参考运行时，单元测试用它按事件序列驱动机器，见[状态机运行时 · 快速开始](/guide/machine#快速开始)。

## 怎么取舍

| 方案 | 适合 | 代价 |
| --- | --- | --- |
| 框架自己的响应式（`ref`、`useState`） | 两三个状态、事件互不交叉 | 状态一多，标志组合与计时器清理全靠约定 |
| 库内组件的受控属性加事件 | 给现成组件加业务规则（未保存不许关、校验通过才切换） | 只能在组件对外的属性与事件上拦截，碰不到内部状态 |
| 用 `@xihan-ui/core` 写一台状态机 | 自建交互组件、要在几个框架里复用 | 要写 schema 与具名实现；机器名不要与库内组件同名 |
| 单独的业务流程状态机 | 提交、审批、向导这类业务流程 | 与组件状态机分开维护，用受控属性驱动组件 |

选择建议：

- 先用框架自己的响应式，出现「进行中 / 成功 / 失败 / 重试」或带延时的开合这类多状态交叉时，再改写成状态机。
- 给库内组件加规则用受控属性，不去改组件的状态机：组件对外只承诺属性、事件与部件。
- 业务流程与组件交互分开：业务状态机决定「现在该不该打开」，组件状态机只管「怎么打开」。

## 常见误区

- **想直接设置状态。** 服务没有「把状态改成 X」的入口，状态只由事件驱动转移，这样当前状态才能由事件序列复现。要从外面控制，就用受控属性。
- **以为发了没声明的事件会报错。** 当前状态、它的上级状态与根级 `on` 都没有声明的事件直接丢弃，这是设计：它让迟到的事件安全无害。事件没反应时，先查当前处在哪个状态。
- **在动作里自己 `setTimeout`。** 动作里起的计时器不会随离开状态而清理，状态转走之后照样触发。计时器写成状态上的副作用，返回清理函数。
- **动作里 `send` 之后马上读状态。** 事件按顺序处理完一个再处理下一个，动作里发出的事件排在当前事件之后，当下读到的仍是旧状态。
- **把数据做成状态。** 「选中了第几项」「输入了什么」是数据，放进 `context`；状态名应该能一眼数完。

## 延伸阅读

- [维基百科 · 有限状态机](https://zh.wikipedia.org/wiki/%E6%9C%89%E9%99%90%E7%8A%B6%E6%80%81%E6%9C%BA)
- [Wikipedia · UML state machine](https://en.wikipedia.org/wiki/UML_state_machine)（含 Harel 状态图的层次、正交区域与历史状态）
- [W3C · State Chart XML（SCXML）](https://www.w3.org/TR/scxml/)
- 本站：[状态机运行时](/guide/machine)、[connect 与属性产出](/guide/connect)、[行为原语](/guide/behavior)、[Headless 组件](/concepts/headless)
