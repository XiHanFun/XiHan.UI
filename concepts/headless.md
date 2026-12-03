来源：https://ui.docs.xihanfun.com/concepts/headless

# Headless 组件

Headless（无头）组件只提供行为，不提供外观：状态、键盘交互、焦点管理与 ARIA 语义由它负责，长成什么样、用什么标签渲染由使用者决定。「头」指的就是界面那一层。XiHan.UI 整个库都建立在这个思路上：组件的全部行为写在框架无关的无头内核里，Vue、React 与自定义元素只是三层外壳，皮肤是一份可以整体替换的 CSS。

## 是什么

一个下拉选择框，拆开看由两类东西组成：

- **行为**：展开与收起、方向键移动高亮、回车选中、Escape 关闭、点外面关闭、打开时焦点去哪、关闭后焦点回哪、读屏该念出什么（`role`、`aria-expanded`、`aria-activedescendant`）。
- **外观**：颜色、圆角、间距、字号、动画、用 `<div>` 还是 `<ul>`。

行为有标准答案：WAI-ARIA 编写实践（[APG](https://www.w3.org/WAI/ARIA/apg/)）给每种常见控件规定了角色、状态与键盘交互，写对一次就能到处复用。外观没有标准答案，每个产品都不同。Headless 组件把前者做成库，后者留给你。

## 解决什么问题

- **行为与外观解耦。** 传统组件把两者焊在一起，想改外观常常要覆盖内部类名、和组件的样式比特异性，升级时又被冲掉。Headless 组件不带样式，外观改多大都不碰行为。
- **无障碍写一次。** 键盘、焦点、ARIA 的细节又多又容易漏，交给经过测试的实现，比每个项目各写一遍可靠。
- **跨框架复用。** 行为写成与框架无关的纯逻辑（状态机加属性计算），就能接到任何渲染层上。本库的三个适配器共用同一份行为，跨适配器一致性测试逐帧比对三端产出的 DOM。
- **设计系统自主。** 设计团队定义的视觉规范可以完整落地，不必在「现成组件长这样」和「我们的设计长那样」之间妥协。

## 优缺点

| 优点 | 代价 |
| --- | --- |
| 外观完全自定，改样式不碰行为 | 没有皮肤时什么都不好看，样式要自己写或另配一套 |
| 无障碍与键盘交互开箱正确 | 要按部件契约组织结构，比直接用一个成品组件多写几行 |
| 同一份行为跨框架复用 | 多一层抽象：读的人要理解状态机、`connect` 与部件 |
| 结构可控：换标签、插节点、嵌进已有外壳都行 | 结构写错（漏了必备部件）就不工作，需要校验工具兜底 |

## 什么时候用现成组件，什么时候用 headless

| 情况 | 选择 |
| --- | --- |
| 业务后台、内部工具，交付速度优先，视觉没有强约束 | 现成组件加默认皮肤，改令牌即可 |
| 有自己的设计系统，视觉与默认皮肤差别大 | headless 加自写皮肤：保留行为，整体替换外观 |
| 一个产品线跨 Vue、React 与普通 HTML 多个技术栈 | headless 内核加各自的适配器，皮肤共用 |
| 结构特殊（嵌进别的外壳、渲染成非常规标签） | headless 的 `connect` 直接拿属性自己渲染 |
| 只是偶尔需要一个简单交互 | 原生 HTML 元素（`<details>`、`<dialog>`）可能就够了 |

本库两者都给：默认的部件组件与皮肤就是「现成组件」，往下一层就是 headless，可以按需要停在任何一层。

## 本库怎么落地

### 四层

> 图：core 提供状态机运行时与行为原语，headless 为每个组件定义状态机与 connect，适配器把它们接进宿主框架，皮肤只按 DOM 上的属性选中部件

| 层 | 包 | 做什么 |
| --- | --- | --- |
| core | `@xihan-ui/core` | 状态机运行时（`setup`、`createService`）、解剖（`createAnatomy`）、属性合并、行为原语（焦点域、消解层、滚动锁、进出场、集合导航）、诊断通道 |
| headless | `@xihan-ui/headless` | 每个组件的状态机、`connect`、解剖、键盘规格表与元数据，不含任何框架代码；`connect` 求值时只产出属性，DOM 操作（移焦点、滚动到可见、给宿主打标记）只发生在状态机的副作用与事件处理器里 |
| 适配器 | `@xihan-ui/vue` · `@xihan-ui/react` · `@xihan-ui/web-components` | 接宿主的响应式，把部件封装成组件或元素，把 `connect` 的产物铺到 DOM 上 |
| 皮肤 | `@xihan-ui/styles`（取值来自 `@xihan-ui/tokens`） | 纯 CSS，按 `data-scope` / `data-part` / `data-state` 选中部件，可以整体替换 |

适配器自己不实现组件逻辑：跨框架的行为只写在 core 与 headless 里，适配器只处理框架相关的部分（响应式、DOM 引用、Portal、原生监听）。分层与依赖矩阵见[架构总览](/overview)。

### 一个组件目录里有什么

无头内核里每个组件一个目录，以开关为例，`packages/engine/headless/src/switch/` 下的文件各管一件事：

| 文件 | 内容 |
| --- | --- |
| `switch.anatomy.ts` | 解剖：组件由哪些具名部件组成（`root`、`thumb`、`hidden-input`、`label`、`text`） |
| `switch.machine.ts` | 状态机：状态（`off` / `on`）、事件、守卫与动作；没有交互状态的展示组件可以没有 |
| `switch.connect.ts` | 把当前状态翻译成每个部件的属性：`getRootProps()`、`getThumbProps()` … |
| `switch.types.ts` | props、事件明细、`api` 与状态机 schema 的类型 |
| `switch.keyboard.ts` | 键盘规格表：哪个键在什么条件下做什么，并注明出处规范 |
| `switch.meta.ts` | 机读元数据，如必备部件 `requiredParts: ['root']` |
| `switch.structure.ts` | 标准结构：三端不写结构时的缺省部件树出自这一个函数；有标准结构的组件才有 |
| `switch.doc.md` | 组件文档的契约部分（何时使用、特性、组合） |
| `index.ts` | 公开导出 |

个别组件另有专门的文件，比如对话框的 `dialog.service.ts`（命令式服务）与 `dialog.gesture.ts`（拖动的几何换算）。

### 解剖：部件契约

解剖把组件拆成具名部件，每个部件在 DOM 上由 `data-scope` + `data-part` 两个属性唯一标识：

```ts
import { switchAnatomy } from "@xihan-ui/headless";

const parts = switchAnatomy.build();
parts.thumb.attrs;
// { "data-scope": "switch", "data-part": "thumb", class: "xh-scope-switch" }
parts.thumb.selector;
// '[data-scope="switch"][data-part="thumb"]'
```

皮肤、测试、诊断与三端一致性判据都建立在这条约定上；元数据里的必备部件具有执行力，自定义元素缺了它就报 `wc.missing-part`。细节见[解剖与部件契约](/guide/anatomy)。

### connect：产出 `getXxxProps()`

`connect` 是无头内核的出口：输入状态机服务与一个归一化器，输出 `api`，其中每个部件一个 props-getter，名字固定为 `get` + 部件名 + `Props`。求值本身不写 DOM，也不碰任何框架 API：同样的服务状态产出同样的属性字典。它返回的事件处理器与命令式方法被调用时，才会做移焦点、滚动到可见这类 DOM 操作。不经过任何适配器也能直接跑：

```ts
import { createService, normalizeProps } from "@xihan-ui/core";
import { createVanillaRuntime } from "@xihan-ui/core/vanilla";
import { connectSwitch, switchMachine } from "@xihan-ui/headless";

const runtime = createVanillaRuntime();
const service = createService(switchMachine, {
  props: () => ({ onCheckedChange: details => console.log(details.checked) }),
  runtime,
});
runtime.start();

service.send({ type: "TOGGLE" }); // 打印 true，状态 off → on

const api = connectSwitch(service, normalizeProps);
api.getRootProps();
// { "data-scope": "switch", "data-part": "root", "role": "switch",
//   "aria-checked": "true", "data-state": "checked", onClick, onKeyDown, … }
```

适配器做的就是这件事的框架版：Vue 传 `vueNormalize`、React 传 `reactNormalize`、自定义元素传 `wcNormalize`，把事件名等细节转成各自框架认的写法，再把属性铺到部件上。`getter` 的五类内容（结构标识、无障碍语义、状态钩子、id 关联、事件处理器）见 [connect 与属性产出](/guide/connect)。

### 停在哪一层

| 层 | 你写什么 | 你得到什么 |
| --- | --- | --- |
| 部件组件 + 默认皮肤 | `<XhSwitch v-model:checked="on" />` | 行为、结构、外观全有 |
| 部件组件 + 自己的皮肤 | 同上，换掉 `@xihan-ui/styles` | 行为与结构，外观自定 |
| 组合式函数 / Hook | `useSwitch()` 拿 `api`，自己写标签 | 行为，结构与外观自定 |
| 直接用 headless | `createService` + `connectSwitch` | 行为，接到任何渲染层上 |

三端的写法见 [Vue](/concepts/vue#组合式函数-usexxx-返回-api)、[React](/concepts/react#hook-usexxx-返回-api) 与 [Web Components](/concepts/web-components) 三页；换皮肤见[主题与皮肤](/concepts/theming)。

## 怎么取舍

| 方案 | 代价 | 建议 |
| --- | --- | --- |
| 改令牌与组件槽 | 只能在默认皮肤的形状里调 | 视觉差别在颜色、圆角、尺寸这一级时先用它 |
| 覆盖层里写规则 | 绕开令牌的规则不随明暗、密度切换 | 个别部件的形状要改时用，写进 `@layer xihan.overrides` |
| 整体替换皮肤 | 每个用到的组件都要写样式 | 有完整设计系统时；部件与状态属性就是全部接口 |
| 组合式函数自己渲染 | `id` 关联、Portal、焦点归还都要自己接 | 结构确实装不进现成部件时才用 |
| 直接用 headless 接新框架 | 要实现一份响应式运行时与归一化器 | 只在给新的渲染层写适配器时；参考实现是 `createVanillaRuntime` |

选择建议：从现成组件开始，按「令牌 → 组件槽 → 覆盖规则 → 替换皮肤 → 自己渲染」的顺序往下走，停在第一个能满足需求的地方。越往下自由度越高，要自己维护的东西也越多。

## 常见误区

- **把 headless 当成「没有 DOM」。** 部件组件照样渲染 DOM，只是不带样式；「无头」说的是外观，不是结构。
- **为了改样式降到组合式函数。** 改外观用令牌、组件槽或皮肤，组件的结构与行为保持不动；组合式函数用来解决结构问题。
- **自己渲染时丢掉部分属性。** `getXxxProps()` 返回的属性要整份铺到元素上，挑着用会丢掉 `aria-*` 或事件，键盘与读屏随之失效。需要叠加自己的属性时用 `mergeProps`，它按固定语义合并类名、样式与事件处理器。
- **按 DOM 层级或内部标记写样式。** 皮肤按 `data-scope`（发布产物里是对应的挂载类 `xh-scope-*`）/ `data-part` / `data-state` 选中部件，这组属性与挂载类三端一致，是公开契约；部件之间的嵌套层级与 `data-xh-*` 前缀的内部标记不承诺稳定。

## 延伸阅读

- [WAI-ARIA 编写实践指南（APG）](https://www.w3.org/WAI/ARIA/apg/)
- [维基百科 · 关注点分离](https://zh.wikipedia.org/wiki/%E5%85%B3%E6%B3%A8%E7%82%B9%E5%88%86%E7%A6%BB)
- 本站：[状态机](/concepts/state-machine)、[无障碍与 WAI-ARIA](/concepts/accessibility)、[架构总览](/overview)、[解剖与部件契约](/guide/anatomy)、[connect 与属性产出](/guide/connect)
