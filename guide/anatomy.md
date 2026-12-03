来源：https://ui.docs.xihanfun.com/guide/anatomy

# 解剖与部件契约

解剖（anatomy）把一个组件拆成若干具名部件（part），每个部件在 DOM 上由 `data-scope` + `data-part` 两个属性唯一标识。皮肤、测试、诊断与三端一致性判据都建立在这条约定上。

## 概念

Headless 组件只交付行为，不交付标签与样式（泛化概念见[无头组件](/concepts/headless)）。行为最终要落到某几个 DOM 节点上：谁是触发器、谁是面板、谁带 `aria-controls` 指向谁。解剖就是这份“节点名单”：

- 对状态机与 `connect` 来说，它是属性的投放目标：`getTriggerProps()` 产出的属性里一定带着 `data-part="trigger"`。
- 对皮肤来说，它是选择器：`[data-scope='accordion'][data-part='trigger']` 在 Vue、React、Web Components 三端选中的是同一个节点。
- 对门禁与诊断来说，它是可核对的契约：作者少写了哪个部件、写了解剖之外的部件名，都能被发现。

| 取舍 | 用部件属性标识节点 | 用框架生成的类名标识节点 |
| --- | --- | --- |
| 三端一致 | 同一份 CSS、同一套测试定位器 | 各端类名各不相同，皮肤要写三份 |
| 稳定性 | 部件名是公开契约，按版本政策演进 | 类名随实现与构建工具变化 |
| 特异性 | 两个属性选择器，特异性固定 | 取决于类名拼法 |
| 代价 | DOM 上多两个属性；部件名一旦公开就不能随意改 | 无额外属性 |

结论：凡是要跨框架复用皮肤、测试或诊断的场合，按部件选；只在自己业务页面里的一次性调整，可以在部件节点上再加自己的类名（见[扩展与二次开发](#扩展与二次开发)）。

## 快速开始

```ts
import { createAnatomy } from "@xihan-ui/core";

export const accordionAnatomy = createAnatomy("accordion", [
  "root",
  "item",
  "item-separator",
  "header",
  "trigger",
  "content",
  "indicator",
]);
```

`createAnatomy(name, parts)` 返回 `{ name, parts, build }`。`build()` 把名单展开成每个部件的属性与选择器：

```ts
const parts = accordionAnatomy.build();

parts.content.attrs;
// { 'data-scope': 'accordion', 'data-part': 'content', class: 'xh-scope-accordion' }

parts.content.selector;
// '[data-scope="accordion"][data-part="content"]'
```

部件名一律 kebab-case，即 `data-part` 的值，也是 CSS 选择器里出现的字面量；三处同名，不做任何转换。属性名与类名前缀另有常量：`DATA_SCOPE`（`'data-scope'`）、`DATA_PART`（`'data-part'`）、`SCOPE_CLASS_PREFIX`（`'xh-scope-'`），都从 `@xihan-ui/core` 导出。

## 三类属性

DOM 上出现的属性分三类，只有前两类是对外的样式接口：

| 属性 | 含义 | 谁写 |
| --- | --- | --- |
| `data-scope` / `data-part` 与挂载类 `xh-scope-<组件>` | 结构标识：所属组件与部件 | 解剖 |
| `data-state` / `data-disabled` / `data-orientation` / `data-highlighted` / `data-placement` 等 | 状态：当前的状态事实 | `connect` |
| `data-xh-*` | 内部标记（层栈、集合项、焦点哨兵、滚动分片等，如 `data-xh-focus-guard`、`data-xh-inert-exempt`） | 原语内部 |

第三类以 `data-xh-` 前缀与前两类区分。皮肤不选择它们：它们是实现细节，不承诺稳定。Web Components 作者写的 `data-xh-part` 是例外，它是作者对节点角色的声明，见下文。

## 必备部件

每个组件另有一份机读元数据 `ComponentMeta`，声明缺少哪些部件组件就无法工作：

```ts
import type { ComponentMeta } from "@xihan-ui/headless";

export const accordionMeta: ComponentMeta = {
  component: "accordion",
  requiredParts: ["trigger", "content"],
};
```

对话框只要求 `content`：触发器可以没有（开合交给受控的 `open`），遮罩与定位层由皮肤或适配器负责。

这份元数据具有执行力。Web Components 适配器在接线时比对作者写的 Light DOM，诊断码如下（诊断通道见[诊断通道](./diagnostics#现有的码)）：

| 诊断码 | 级别 | 触发条件 |
| --- | --- | --- |
| `wc.missing-part` | error | 缺少必备部件，该部件不会被接线 |
| `wc.unknown-part` | warn | 写了解剖之外的部件名，不会被接线 |
| `wc.wrong-part-tag` | warn | 登记了标签的部件用错了标签：例如表单字段的 `label` 必须是原生 `<label>`，写成 `<div>` 会使 `for` 关联失效、点击标签不再聚焦控件 |

几种不算缺失的情形：

- 部件写在某个部件直属的 `<template>` 里（延迟挂载的内容，挂载判定到了才克隆进来）。
- 契约登记了可顶替的库内元素：例如字段的 `control` 部件，放进 `<xh-field>` 的库内控件就算在场。
- 元素按标准结构自己铺部件（作者一个部件都没写）时，不核必备部件：部件随数据增减，数据未到时少几个不是作者漏写。
- 部件是嵌套的 `xh-*` 元素（见下文“组件当部件”）时，不核标签，标签由那个元素自己的契约去核。

每个组件的必备部件在[组件参考](../components/)中加粗标出。

## 标准结构

有些组件的部件树是固定套路：对话框总是“页头（标题、说明）+ 正文 + 页脚（取消、确定）+ 关闭钮”。这类组件在 headless 里另有一个结构函数 `<组件>Structure(…)`，按状态与选项产出部件树。三端不写结构时都照它渲：

- Vue / React：根组件没写默认插槽时，按它渲出整套部件组件。
- Web Components：作者一个部件都不写（或只写 `root`）时，元素按它生成节点。

对话框的部件取自 `dialogAnatomy`，标准结构铺出其中的大部分：

> 图：对话框的部件树：content 是唯一的必备部件，drag-trigger 与 indicator 在解剖里但不进标准结构

结构函数是纯函数，可以直接调用看结果。下面两组输入的输出都实际跑过（`OK` / `Cancel` 是未传 `translations` 时的英文缺省文字）：

```ts
import { dialogStructure } from "@xihan-ui/headless";

dialogStructure({ title: "删除文件", description: "删除后不可恢复" });
// backdrop<div>
// positioner<div>
//   content<div>
//     header<header>  title<h2>"删除文件"  description<p>"删除后不可恢复"
//     footer<footer>  cancel-trigger<button>"Cancel"  confirm-trigger<button>"OK"
//     close-trigger<button>

dialogStructure({ triggerText: "打开", actions: "alert", slotted: name => name === "body" });
// trigger<button>"打开"
// backdrop<div>
// positioner<div>
//   content<div>
//     body<div>[插槽]
//     footer<footer>  confirm-trigger<button>"OK"
//     close-trigger<button>
```

结构节点 `StructureNode` 的字段：

| 字段 | 说明 |
| --- | --- |
| `key` | 同一父节点下唯一，渲染时按它复用节点；重复部件取身份值（如 `item:${value}`），不用下标 |
| `part` | 部件名，与解剖逐字相同；Web Components 侧写成 `data-xh-part` |
| `component` | 部件属于哪个组件，缺省为本组件；委派给内嵌组件的部件写那个组件名 |
| `tag` | Web Components 建节点用的标签，与 Vue / React 部件组件渲出的标签相同 |
| `attrs` | 作者会写在节点上的身份属性（如 `value`）；`role`、`aria-*`、`data-state` 由 `connect` 产出，不放这里 |
| `text` / `children` / `slot` | 三者互斥：节点里的文字、子节点、或交给作者插槽 |
| `data` | 对应的模型数据，作为插槽参数，不写进 DOM |

子节点除了部件，还可以是内嵌组件实例（`{ key, instance, props }`）、字面文字（`{ key, literal }`）或插槽出口（`{ key, outlet: true, slot }`）。门禁 `check-structure-anatomy` 核对结构函数铺出的部件名都在解剖里。

## collection 是否铺开结构

不少组件接受 `collection`（或 `columns` / `rows`）作为数据入口。接受数据不等于会渲染结构，分为两档：

| 档 | 传了数据之后 | 哪些组件 |
| --- | --- | --- |
| 根级代铺 | `<XhXxxRoot :collection>` 可以单独使用，整套部件由组件按标准结构铺开；写了默认插槽即整体接管 | 有标准结构文件的组件：扁平集合（`select` `listbox` `menu` `tabs` 等）、层级与多区的 `tree` `tree-select` `cascader` `transfer` `table`，`steps`、`side-nav`，以及多数字段与展示组件 |
| 仅元信息 | 不铺任何节点，结构全部手写；数据只供组件内部判断禁用、层级、选中 | 没有标准结构、但接受 `collection` 的组件，如 `grid-list` |

组件页的「组件结构」一节标明有没有标准结构、它不铺哪些部件。

代铺一档有一条硬约束，由 Vue 适配器的 `tests/collection-required-parts.spec.ts` 逐个组件保证：铺出的结构必须包含该组件的必备部件。少一个部件即渲染出一个看似正常、实际不工作的组件：浮层无法打开、方向键找不到条目、自定义元素侧报告 `wc.missing-part`。为新组件增加代铺时，先在该测试中增加一行。

## 三个适配器的用法

Vue 与 React 适配器把每个部件封装为一个组件：`XhAccordionContent` 内部把 `api.getContentProps()` 展开到一个 `<div>` 上，`data-part` 不需要作者编写，但它存在于 DOM 上。Web Components 适配器的结构写在 Light DOM 里：作者用 `data-xh-part` 声明节点的角色，元素发现它们之后写入属性。

::: code-group

```vue [Vue]
<script setup lang="ts">
import {
  XhAccordionContent,
  XhAccordionHeader,
  XhAccordionItem,
  XhAccordionRoot,
  XhAccordionTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhAccordionRoot :default-value="['a']">
    <XhAccordionItem value="a">
      <XhAccordionHeader>
        <XhAccordionTrigger>第一节</XhAccordionTrigger>
      </XhAccordionHeader>
      <XhAccordionContent>内容</XhAccordionContent>
    </XhAccordionItem>
  </XhAccordionRoot>
</template>
```

```tsx [React]
import {
  XhAccordionContent,
  XhAccordionHeader,
  XhAccordionItem,
  XhAccordionRoot,
  XhAccordionTrigger,
} from "@xihan-ui/react";

export function Faq() {
  return (
    <XhAccordionRoot defaultValue={["a"]}>
      <XhAccordionItem value="a">
        <XhAccordionHeader>
          <XhAccordionTrigger>第一节</XhAccordionTrigger>
        </XhAccordionHeader>
        <XhAccordionContent>内容</XhAccordionContent>
      </XhAccordionItem>
    </XhAccordionRoot>
  );
}
```

```html [Web Components]
<xh-accordion>
  <div data-xh-part="item" data-value="a">
    <h3 data-xh-part="header">
      <button data-xh-part="trigger">第一节</button>
    </h3>
    <div data-xh-part="content">内容</div>
  </div>
</xh-accordion>
```

:::

::: tip 为什么是两个不同的属性名
作者写的是 `data-xh-part`（声明：该节点担任 trigger），元素接线后写入的是 `data-part`（事实：它已经被接为 trigger）。两者分开，才能区分“作者写了但未接上”与“已经接上”，`wc.missing-part` 等诊断才有意义。
:::

### 部件发现的边界

部件发现从宿主逐层向下遍历，遇到嵌套的 `xh-*` 子树即跳过：嵌套的另一个组件的部件由它自己管理。

少数场合需要跨过这条边界：节点在内层组件的子树里，却属于外层组件。例如流式正文里挂进来的行内引用角标，在 `xh-markdown-stream` 里，却是外层 `xh-citation` 的 `trigger`。这时在节点上写 `data-xh-part-owner="<外层组件名>"`，外层宿主会认领它，且只认离它最近的那一台同类宿主。

### 组件当部件

嵌套组件自己带 `data-xh-part` 时，它整个担任外层的那个部件，与 Vue / React 的 `asChild` 等价。常见用法是拿按钮当菜单或浮层的触发器：

```html
<xh-menu>
  <xh-button data-xh-part="trigger" variant="subtle">
    <button data-xh-part="root">操作</button>
  </xh-button>
  …
</xh-menu>
```

外层的接线（`aria-haspopup`、开合、键盘）合进按钮自己的根节点，合并规则与 `asChild` 相同：

- 按钮保留自己的 `data-scope`、`data-part`、`data-variant`、`data-xh-*` 与挂载类，外层那份里的这些标记让位；`class` 两份拼接。
- 其余普通属性以外层为准（`id` 与 `aria-*` 是部件的身份）。
- 同名事件处理器按钮自己的先跑；它调用了 `preventDefault()`，外层的就不跑。

定位锚点、焦点归还、点外部判定都落在这个原生 `button` 上。按钮（`xh-button`）是能这样担任别的组件部件的元素。

## 皮肤按部件与状态属性书写

框架生成的类名因框架而异，部件与状态属性在各端一致。皮肤按部件与状态属性书写：

```css
@layer xihan.components {
  [data-scope='button'][data-part='root'] { /* … */ }
  [data-scope='button'][data-part='root'][data-variant='solid'] { /* … */ }
  [data-scope='button'][data-part='root'][data-disabled] { /* … */ }
}
```

发布产物以挂载类 `.xh-scope-<组件>` 代替 `[data-scope='<组件>']` 领头，特异性不变，适配器渲染的每个部件节点都同时带这两者（见[皮肤与样式分层](./styling)）。同一份 CSS 同时作用于 Vue 组件、React 组件与自定义元素，因为三者在 DOM 上一致。这也意味着可以整体替换默认皮肤，组件行为不受影响。

## 归一化与属性合并

`connect` 按部件产出框架无关的属性字典，交给适配器的归一化器落到具体框架上；需要叠加自定义属性时用 `mergeProps`（`class` 拼接、`style` 浅合并、事件处理器按顺序串联、其余后者覆盖）。两者的完整规则见 [connect 与属性产出](./connect)。

## 大型项目建议

- **按部件选，不按标签选**。团队皮肤、端到端测试定位器、埋点选择器一律写 `[data-scope][data-part]`，不写 `.xh-accordion > div > button` 这类依赖层级与标签的选择器：标准结构里的标签由结构函数决定，部件名才是契约。
- **开发环境留着诊断**。诊断阈值在开发构建里缺省为 `warn`，生产构建缺省为 `silent`（静默时不做部件扫描）。开发与测试环境不要把它调成 `silent`，`wc.missing-part` 与 `wc.unknown-part` 在提交前就能暴露出拼错的部件名。
- **能用标准结构就用标准结构**。数据驱动的列表、菜单、表格优先传 `collection` 让组件代铺，只在需要改动某个部件时写插槽；手写全套部件意味着每次组件新增部件都要跟着改。
- **自建组件也声明解剖**。业务里自建的复合组件同样用 `createAnatomy` 起一份名单，皮肤与测试的写法就与库内组件一致，迁到共享组件库时不用改选择器。
- **不选 `data-xh-*`**。它们是内部标记，不在版本政策的支持面里，选它们写出的样式随时可能失效。

## 扩展与二次开发

### 给自建组件声明解剖

在自己的组件里复用同一套约定：起名单，把 `build()` 出来的属性铺到节点上，皮肤就能按部件选中。

```ts
import { createAnatomy, mergeProps } from "@xihan-ui/core";

const anatomy = createAnatomy("order-card", ["root", "title", "price", "actions"]);
const parts = anatomy.build();

export function getOrderCardProps(highlighted: boolean) {
  return {
    root: mergeProps(parts.root.attrs, { "data-highlighted": highlighted ? "" : undefined }),
    title: parts.title.attrs,
    price: parts.price.attrs,
    actions: parts.actions.attrs,
  };
}
```

`scope` 名不要与库内组件同名，否则库的皮肤会选中你的节点。

### 在部件上叠自己的类名与属性

部件组件把作者写的额外属性合并到同一个节点上。在业务页面里给某一处加类名，比改皮肤选择器更局部：

```vue
<XhAccordionTrigger class="faq-trigger" data-track="faq-open">
  第一节
</XhAccordionTrigger>
```

节点上同时有 `data-scope="accordion"`、`data-part="trigger"` 与 `faq-trigger`，三者都能选中它。

### 把别的组件当部件

Vue / React 用支持 `asChild` 的部件组件（如对话框、菜单的触发器）把接线合到你提供的节点上，Web Components 用上文的 `xh-button` 写法。在自己写的合并逻辑里合并两份 `connect` 产出时，可以用 `@xihan-ui/core` 的 `withoutRoleMarkers(props, "class")`（React 侧第二个参数传 `"className"`）先去掉其中一份的 `data-scope`、`data-part`、`data-variant`、`data-xh-*` 与挂载类，避免两份解剖标记互相覆盖。

### 整套替换皮肤

不引入 `@xihan-ui/styles`，自己按部件与状态属性写一份皮肤，即可整体替换外观；组件行为、键盘与 ARIA 不受影响。写法与层序见[皮肤与样式分层](./styling)，更大范围的二开方式见[扩展与二次开发实践](/practice/extending)。

## 常见问题

**写了 `data-xh-part` 但节点上没有 `data-part`？** 多半是部件名拼错（看 `wc.unknown-part`），或节点放进了嵌套的 `xh-*` 子树里，被内层组件接管。

**能不能改部件名？** 不能。部件名是公开契约，皮肤、测试与诊断都按它选；需要不同的语义时在节点上叠自己的类名或属性。

**Vue 里没写 `XhAccordionHeader`，trigger 还能工作吗？** 能。`header` 不是必备部件；缺少它只少了标题层级语义，开合与键盘不受影响。

## 相关

- [connect 与属性产出](./connect)：`getXxxProps()` 的内容与归一化
- [皮肤与样式分层](./styling)：属性选择器如何组织为一套皮肤
- [诊断通道](./diagnostics)：契约违约如何被报告
- [无头组件](/concepts/headless)：Headless 的分层与取舍
