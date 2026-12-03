来源：https://ui.docs.xihanfun.com/guide/connect

# connect 与属性产出

`connect` 是无头内核的出口：输入是服务与归一化器，输出是一组 props-getter。它把状态机的当前状态翻译为 DOM 此刻应有的属性。

## 概念

状态机只知道“现在是什么状态”，不知道 DOM 上该写什么。`connect` 补上这一步：给每个部件算出一份属性字典，里面有角色、ARIA、状态钩子、id 关联与事件处理器。

```ts
export function connectAccordion<T extends PropTypes>(
  service: Service<AccordionSchema>,
  normalize: NormalizeProps<T>,
): AccordionApi<T>;
```

`connect` 不碰任何框架 API，求值本身也不写 DOM：同样的服务状态，产出同样的属性字典。它返回的事件处理器与命令式方法被调用时，会做移焦点、滚动到可见这类 DOM 操作；状态机的副作用也会直接读写 DOM（如滚动条给宿主节点打标记、下载触发器建临时链接）。这带来三点好处：

- **三端同源**。Vue、React、Web Components 调的是同一个 `connectXxx`，只是归一化器不同，DOM 因此逐字一致。
- **可测**。不渲染也能断言属性：给服务发几个事件，再读 `getTriggerProps()` 的返回值即可。
- **可替换渲染**。不用现成组件，拿 api 自己决定标签与结构（见[直接使用 api 渲染](#直接使用-api-渲染)）。

代价是每次状态变化都要重新调一次 `connect` 得到新的字典，属性对象不能跨渲染缓存；三端适配器都把它放在各自的响应式计算里（Vue 的 `computed`、React 的渲染体、元素的更新周期）。

> 图：状态经 connect 变成属性字典，归一化器按框架改写键名，三端各自把它铺到节点上；用户操作再经处理器回到状态机

## api 的成员

以手风琴为例（`AccordionApi`）：

```ts
export interface AccordionApi<T extends PropTypes = PropTypes> {
  // 状态与操作
  value: string[];
  collection: readonly AccordionNodeMeta[];
  setValue: (next: string[]) => void;
  isOpen: (value: string) => boolean;
  isContentMounted: (props: AccordionItemProps, present: boolean) => boolean;

  // 每个部件一个 getter
  getRootProps: () => T["element"];
  getItemProps: (props: AccordionItemProps) => T["element"];
  getItemSeparatorProps: () => T["element"];
  getHeaderProps: (props: AccordionItemProps) => T["element"];
  getTriggerProps: (props: AccordionItemProps) => T["button"];
  getContentProps: (props: AccordionItemProps) => T["element"];
  getIndicatorProps: (props: AccordionItemProps) => T["element"];
}
```

两类成员：

- 状态与操作：当前值、判定函数、命令式方法，供模板外使用。命令式方法（如 `setValue`）内部也是 `send` 一个事件，不绕过状态机。
- props-getter：每个部件一个，名字固定为 `get` + 部件名的大驼峰 + `Props`（`item-separator` → `getItemSeparatorProps`）。

部件本身有身份的（条目、标签页面板等），getter 接收一个描述该条目的参数；单例部件的 getter 不接收参数。

## getter 的内容

手风琴触发器的 getter（节选自 `accordion.connect.ts`）：

```ts
getTriggerProps: item => normalize.button({
  ...parts.trigger.attrs, // data-scope + data-part + 挂载类
  [ITEM_VALUE_ATTR]: item.value, // data-value：集合导航用的身份标记
  "id": triggerId(item.value), // 由 scope 派生，同页多实例不冲突
  "type": "button",
  "aria-controls": contentId(item.value), // 与 content 的 id 对上
  "aria-expanded": isOpen(item.value) ? "true" : "false",
  "aria-disabled": itemDisabled(item) ? "true" : "false",
  "data-state": stateAttr(item), // 皮肤钩子：open / closed
  "data-disabled": dataAttr(itemDisabled(item)),
  "data-pressed": dataAttr(pressedValue === item.value),
  "onClick": () => { /* send({ type: 'ITEM.TOGGLE', value: item.value }) */ },
  "onKeyDown": (event) => { /* 按压跟踪 + 方向键在触发器之间移动焦点 */ },
  // onKeyUp、onBlur、onPointerDown / Up / Cancel：按压跟踪器
});
```

用恒等归一化器实际跑一遍，收起状态下拿到的是（`multiple: true`、`defaultValue: ['a']`，计数器 id 生成器）：

```ts
api.getTriggerProps({ value: "b" });
// {
//   'data-scope': 'accordion', 'data-part': 'trigger', class: 'xh-scope-accordion',
//   'data-value': 'b', id: 'accordion:xh-1:trigger:b', type: 'button',
//   'data-xh-action-control': '', …,
//   'aria-controls': 'accordion:xh-1:content:b', 'aria-expanded': 'false', 'aria-disabled': 'false',
//   'data-state': 'closed', 'data-disabled': undefined, 'data-pressed': undefined,
//   onClick, onKeyDown, onKeyUp, onBlur, onPointerDown, onPointerUp, onPointerCancel
// }

api.getContentProps({ value: "b" });
// { …, role: 'region', 'aria-labelledby': 'accordion:xh-1:trigger:b',
//   'data-state': 'closed', 'data-instant': '', hidden: true, inert: true }
```

调用 `onClick()` 之后重新 `connect`，`value` 变成 `['a', 'b']`，同一个 content 的 `data-state` 变成 `'open'`，`hidden`、`inert`、`data-instant` 都变成 `undefined`（属性消失）。

五类内容，缺一不可：

| 类别 | 例子 | 消费方 |
| --- | --- | --- |
| 结构标识 | `data-scope` `data-part` 与挂载类 | 皮肤、测试、诊断 |
| 无障碍语义 | `role` `aria-expanded` `aria-controls` | 读屏 |
| 状态钩子 | `data-state` `data-disabled` `data-pressed` | 皮肤 |
| id 关联 | `id` `aria-labelledby` | 读屏；id 由 `scope.partId()` 派生 |
| 事件处理器 | `onClick` `onKeyDown` | 适配器绑到 DOM |

`data-xh-*` 开头的键是内部标记（上例里的 `data-xh-action-*` 是按钮家族的样式档位），见[解剖与部件契约](./anatomy#三类属性)。

### id 的派生

id 一律由 `scope` 派生而不是随意生成，格式固定为 `${组件}:${scopeId}:${部件}`。`scopeId` 来自 id 生成器：

| 生成器 | 产出 | 用在 |
| --- | --- | --- |
| `createCounterIdGenerator(prefix = 'xh')` | `xh-1`、`xh-2`…，计数器在模块级，同页多实例不撞车 | 测试、无 DOM 场景、自写宿主 |
| `createFixedIdGenerator(base)` | 恒为 `base` | 宿主自己保证唯一的场合 |
| 适配器注入 | Vue 的 `useId`、React 的 `useId` 等 SSR 安全实现 | 三端组件 |

这样同一页面挂载多个实例时，`aria-controls` 指向的仍是自身的内容。跨适配器一致性测试会抹除 id 的具体值、把 IDREF 属性翻译为 `@part(...)` 再比对：各适配器的关联结构必须完全一致。

## 归一化器

`normalize` 按元素类型分为若干 getter：`element` / `button` / `input` / `label` / `output` / `select` / `textarea` / `img`。`connect` 按部件实际渲染的标签选择对应的 getter，适配器可以针对性地转换，类型上也能给出 `T["button"]` 这样精确的返回类型。

| 归一化器 | 来源 | 做什么 |
| --- | --- | --- |
| `normalizeProps` | `@xihan-ui/core` | 恒等：原样返回属性字典 |
| `vueNormalize` | `@xihan-ui/vue` | 事件键归一为 `on` + 首字母大写 + 其余小写（`onKeyDown` → `onKeydown`，与 Vue 的监听写法对齐）；`inert: true` 写成空串，与另外两端的 DOM 逐字一致 |
| `reactNormalize` | `@xihan-ui/react` | 属性改名（`class` → `className`、`tabindex` → `tabIndex`、`for` → `htmlFor`、`readonly` → `readOnly` 及 SVG 属性）；事件键映射到 React 的合成事件名（`onfocusin` / `onfocusout` 归到 `onFocus` / `onBlur`）；布尔属性的空串转成 `true`；字符串 `style` 解析成对象 |
| `wcNormalize` | `@xihan-ui/web-components` | 恒等：键已是 DOM 口径，落到节点上由元素的属性铺设器完成（事件逐帧换绑、`class` 按词增删） |

接入新框架时用 `createNormalizer(transform)` 造一份：它返回一个代理对象，任何元素类型的 getter 都调同一个 `transform`。`connect` 不需修改。

```ts
import { createNormalizer, normalizeEventKey } from "@xihan-ui/core";

// 一个把事件键统一成小写写法的归一化器
export const myNormalize = createNormalizer((props) => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props))
    out[normalizeEventKey(key)] = value;
  return out;
});
```

## 属性合并与事件组合

`connect` 的产出常常要与作者自己的属性合到同一个节点上。`@xihan-ui/core` 提供一组小工具：

| 工具 | 签名 | 语义 |
| --- | --- | --- |
| `mergeProps` | `(...sources) => props` | `class` / `className` 空格拼接；`style` 对象浅合并；`on[A-Z]` 开头的处理器按顺序串联，前者先执行；其余键后者覆盖前者 |
| `withoutUndefined` | `(props) => props` | 去掉值为 `undefined` 的键：套在后合的那一层上，它没给的键就不会盖掉先合那一层给的 |
| `composeEventHandlers` | `(theirs, ours, { checkForDefaultPrevented = false })` | 先调使用者的 `theirs`，再调组件的 `ours`；开关为真时 `theirs` 调用了 `preventDefault()` 就不再调 `ours` |
| `chainCancelable` | `(first, second)` | 先跑 `first`，它没有 `preventDefault()` 才跑 `second` |
| `unlessPrevented` | `(handler)` | 包一层：第一个参数是已被 `preventDefault()` 的事件时不调 |
| `callAll` | `(...fns)` | 顺序调用一组函数，跳过空值 |
| `composeRefs` | `(...refs)` | 把一个元素同时写入多个回调 ref 或 `{ value }` 容器 |
| `dataAttr` | `(cond) => '' \| undefined` | 真时返回空串（属性在场），假时返回 `undefined`（属性消失） |
| `dataState` | `(value) => value` | 三态 `data-state` 的取值口，只做类型约束 |
| `isEventHandlerKey` / `eventNameOf` / `normalizeEventKey` | `(key)` | 判断是否 `onXxx`；取 DOM 事件名（`onPointerDown` → `pointerdown`）；归一处理器键 |

```ts
import { dataAttr, mergeProps } from "@xihan-ui/core";

mergeProps(
  { class: "a", style: { color: "red" }, onClick: () => console.log("A"), id: "x" },
  { class: "b", style: { margin: 0 }, onClick: () => console.log("B"), id: "y" },
);
// { class: 'a b', style: { color: 'red', margin: 0 }, onClick: 先打印 A 再打印 B, id: 'y' }

dataAttr(true); // ''
dataAttr(false); // undefined
```

::: warning `dataAttr` 只用于 `data-*`
`aria-*` 布尔属性要写成字符串 `'true'` / `'false'`：`aria-expanded=""` 不等于 `aria-expanded="false"`，读屏会读错。
:::

## 无障碍属性上的刻意选择

`connect` 中对 ARIA 的处理有一批经过明确权衡，阅读组件源码时会反复见到（无障碍的总体约定见[无障碍](/concepts/accessibility)与[无障碍与键盘规格](./a11y)）：

- 使用 `aria-disabled` 而非 `disabled`，当禁用项仍需可聚焦时（手风琴的禁用条目、加载中的按钮）。原生 `disabled` 会使元素失去焦点，读屏用户无法 Tab 到它，也读不到不可用的原因。
- 不输出 `tabindex` 的组件是刻意的。手风琴不做 roving tabindex，每个触发器都是独立的 Tab 停靠点，这是 [WAI-ARIA APG 手风琴模式](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)的规定，不是遗漏。
- `hidden` 使用 `!open || undefined`，使属性在展开时彻底消失而不是 `hidden="false"`；收起动画播放期间皮肤会盖掉 `hidden` 的 `display`，此时靠同时输出的 `inert` 把内容挡在读屏与 Tab 序之外。
- 纯装饰部件设置 `aria-hidden="true"`，例如指示箭头与条目分隔线。

## 直接使用 api 渲染

三种宿主都可以直接使用 `connect`，不必经过现成部件组件。Vue 与 React 各有组合式函数 `useXxx`，内部建好服务并返回 api：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { useAccordion } from "@xihan-ui/vue";

const items = [
  { value: "a", title: "第一节", body: "甲的正文" },
  { value: "b", title: "第二节", body: "乙的正文" },
];
const { api } = useAccordion({ multiple: true, defaultValue: ["a"] });
</script>

<template>
  <section v-bind="api.getRootProps()">
    <div v-for="item in items" :key="item.value" v-bind="api.getItemProps(item)">
      <h3 v-bind="api.getHeaderProps(item)">
        <button v-bind="api.getTriggerProps(item)">
          {{ item.title }}
        </button>
      </h3>
      <div v-bind="api.getContentProps(item)">
        {{ item.body }}
      </div>
    </div>
  </section>
</template>
```

```tsx [React]
import { useAccordion } from "@xihan-ui/react";

const items = [
  { value: "a", title: "第一节", body: "甲的正文" },
  { value: "b", title: "第二节", body: "乙的正文" },
];

export function Faq() {
  const { api } = useAccordion({ multiple: true, defaultValue: ["a"] });
  return (
    <section {...api.getRootProps()}>
      {items.map(item => (
        <div key={item.value} {...api.getItemProps(item)}>
          <h3 {...api.getHeaderProps(item)}>
            <button {...api.getTriggerProps(item)}>{item.title}</button>
          </h3>
          <div {...api.getContentProps(item)}>{item.body}</div>
        </div>
      ))}
    </section>
  );
}
```

:::

完全脱离框架时自行创建服务，把属性写到已有的 DOM 上。下面这段在 jsdom 里实际跑过，点击第二个触发器后它的内容区得到 `data-state="open"`、`hidden` 与 `inert` 消失：

```ts
import { createCounterIdGenerator, createScope, createService, eventNameOf, normalizeProps } from "@xihan-ui/core";
import { createVanillaRuntime } from "@xihan-ui/core/vanilla";
import { accordionMachine, connectAccordion } from "@xihan-ui/headless";

const latest = new WeakMap<Element, Record<string, unknown>>();

// 极简的属性铺设：事件只绑一次、每次调最新的处理器；其余写成 attribute
function applyProps(el: HTMLElement, props: Record<string, unknown>) {
  if (!latest.has(el)) {
    for (const key of Object.keys(props)) {
      const type = eventNameOf(key);
      if (type)
        el.addEventListener(type, event => (latest.get(el)?.[key] as ((e: Event) => void) | undefined)?.(event));
    }
  }
  latest.set(el, props);
  for (const [key, value] of Object.entries(props)) {
    if (eventNameOf(key) || typeof value === "object")
      continue;
    if (value === undefined || value === false)
      el.removeAttribute(key);
    else el.setAttribute(key, value === true ? "" : String(value));
  }
}

const rootEl = document.querySelector<HTMLElement>("#faq")!;
const runtime = createVanillaRuntime();
const service = createService(accordionMachine, {
  props: () => ({ multiple: true }),
  runtime,
  scope: createScope(rootEl, createCounterIdGenerator()),
});

function render() {
  const api = connectAccordion(service, normalizeProps);
  applyProps(rootEl, api.getRootProps());
  for (const itemEl of rootEl.querySelectorAll<HTMLElement>("[data-item]")) {
    const item = { value: itemEl.dataset.item! };
    applyProps(itemEl, api.getItemProps(item));
    applyProps(itemEl.querySelector("h3")!, api.getHeaderProps(item));
    applyProps(itemEl.querySelector("button")!, api.getTriggerProps(item));
    applyProps(itemEl.querySelector<HTMLElement>("h3 + div")!, api.getContentProps(item));
  }
}

runtime.subscribe(render); // 任一格子变化即重新 connect
runtime.start();
render();
```

真实项目里不必自己写铺设逻辑：Web Components 适配器就是这套做法的完整实现。

## 大型项目建议

- **测试断言属性，不断言类名**。单元测试直接调 `connectXxx(service, normalizeProps)` 断言 `aria-*` 与 `data-state`；端到端测试按角色与可及名定位，按部件属性断言状态。
- **业务包装层只合并，不覆盖**。封装公司级组件时用 `mergeProps` 叠加自己的类名与处理器，不要重写 `connect` 已经给出的 `aria-*` 与 `id`，否则读屏关联会断。
- **拦截默认行为时自己控制顺序**。`mergeProps` 让前一份的处理器先执行、不看 `preventDefault()`；要让自己的处理器先跑并能拦下组件的处理器，用 `chainCancelable(mine, ours)` 或 `composeEventHandlers(mine, ours, { checkForDefaultPrevented: true })` 组合。比起整段替换处理器，这样不会丢掉按压跟踪、焦点管理等其余行为。
- **SSR 下 id 要稳定**。服务端与客户端的 `scopeId` 必须一致，否则水合后 `aria-controls` 指错节点。三端组件已经注入框架的 SSR 安全 id；自写宿主不要在服务端用计数器生成器。

## 扩展与二次开发

### 给自建组件写 connect

自建组件照同一个形态写：输入服务与归一化器，输出 api。

```ts
import type { NormalizeProps, PropTypes, Service } from "@xihan-ui/core";
import { createAnatomy, dataAttr } from "@xihan-ui/core";

const parts = createAnatomy("favorite", ["root", "icon"]).build();

export function connectFavorite<T extends PropTypes>(service: Service<FavoriteSchema>, normalize: NormalizeProps<T>) {
  const pressed = service.context.get("pressed");
  const disabled = !!service.prop("disabled");
  return {
    pressed,
    getRootProps: () => normalize.button({
      ...parts.root.attrs,
      "type": "button",
      "aria-pressed": pressed ? "true" : "false",
      "aria-disabled": disabled ? "true" : "false",
      "data-state": pressed ? "on" : "off",
      "data-disabled": dataAttr(disabled),
      "onClick": () => service.send({ type: "TOGGLE" }),
    }),
    getIconProps: () => normalize.element({ ...parts.icon.attrs, "aria-hidden": true }),
  };
}
```

状态机部分见[状态机运行时](./machine#扩展与二次开发)。三端各传自己的归一化器：Vue 传 `vueNormalize`，React 传 `reactNormalize`，Web Components 传 `wcNormalize`。

### 在库内部件上叠加属性

不改 `connect`，在使用处叠加：

```ts
import { mergeProps } from "@xihan-ui/core";

const triggerProps = mergeProps(api.getTriggerProps(item), {
  "class": "faq-trigger",
  "data-track": "faq-open",
  "onClick": () => track("faq-open", item.value),
});
```

组件的处理器先执行，埋点后执行；`class` 拼接，不会丢掉挂载类。

## 常见问题

**为什么拿到的 api 不变？** api 是某一时刻的快照。状态变化后要重新调一次 `connect`；三端组件已经放在响应式计算里，自写宿主要在 `runtime.subscribe` 之类的回调里重调。

**`data-disabled` 为什么是 `undefined` 而不是 `false`？** `dataAttr(false)` 返回 `undefined`，属性从节点上消失；皮肤写 `[data-disabled]` 即可，不用比较值。

**为什么 Vue 里看到的是 `onKeydown`？** `vueNormalize` 把处理器键归一成 Vue 的写法，与 Web Components 侧一致；在 Vue 里合并属性时也要用这种写法，或者先用 `normalizeEventKey` 归一。

## 相关

- [解剖与部件契约](./anatomy)：`data-scope` / `data-part` 的来源
- [状态机运行时](./machine)：`service` 的来源
- [行为原语](./behavior)：处理器里调用的按压、导航、焦点原语
- [无障碍与键盘规格](./a11y)：这些 ARIA 属性对应的规格出处
