来源：https://ui.docs.xihanfun.com/quickstart

# 快速上手

本页用同一个对话框把 XiHan.UI 的几种写法走一遍：先用标准结构一行写出来，再看四种完整写法——Vue 组件、React 组件、组合式函数（React 里是 hook）与原生自定义元素。动手前先按[安装与接入](./installation)装好适配器、在入口引好样式。

## 最短写法：标准结构

不少组件带标准结构：不写任何部件、只传标题与说明这类 props，就按缺省结构铺好。对话框就是其中之一：

```vue
<script setup lang="ts">
import { XhDialogRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const archived = ref(false);

function archive(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      archived.value = true;
      resolve();
    }, 1200);
  });
}
</script>

<template>
  <XhDialogRoot
    trigger-text="归档这个项目"
    title="归档项目"
    description="归档后项目转为只读，随时可以恢复。"
    confirm-text="确认归档"
    @confirm="archive"
  />
  <span data-demo-output>项目状态：{{ archived ? "已归档" : "未归档" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhDialogRoot } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [archived, setArchived] = useState(false);

  function archive(): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        setArchived(true);
        resolve();
      }, 1200);
    });
  }

  return (
    <>
      <XhDialogRoot
        trigger="归档这个项目"
        title="归档项目"
        description="归档后项目转为只读，随时可以恢复。"
        confirmText="确认归档"
        onConfirm={archive}
      />
      <span data-demo-output>{`项目状态：${archived ? "已归档" : "未归档"}`}</span>
    </>
  );
}
```

```html
<xh-dialog
  id="dialog-props"
  trigger-text="归档这个项目"
  title-text="归档项目"
  description="归档后项目转为只读，随时可以恢复。"
  confirm-text="确认归档"
></xh-dialog>
<span data-demo-output>项目状态：<span id="dialog-props-state">未归档</span></span>

<script type="module">
  const dialog = document.getElementById("dialog-props");
  const state = document.getElementById("dialog-props-state");

  // 事件拿不到监听函数的返回值：异步动作交给 confirmAction，元素等它兑现才收起
  dialog.confirmAction = () => new Promise((resolve) => {
    setTimeout(() => {
      state.textContent = "已归档";
      resolve();
    }, 1200);
  });
</script>
```

示例跟着顶栏的框架切换器在 Vue、React 与自定义元素之间切换。三端的同一段写法：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { XhDialogRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot
    trigger-text="归档这个项目"
    title="归档项目"
    description="归档后项目转为只读，随时可以恢复。"
    confirm-text="确认归档"
  />
</template>
```

```tsx [React]
import { XhDialogRoot } from "@xihan-ui/react";

export function ArchiveDialog() {
  return (
    <XhDialogRoot
      trigger="归档这个项目"
      title="归档项目"
      description="归档后项目转为只读，随时可以恢复。"
      confirmText="确认归档"
    />
  );
}
```

```html [Web Components]
<xh-dialog
  trigger-text="归档这个项目"
  title-text="归档项目"
  description="归档后项目转为只读，随时可以恢复。"
  confirm-text="确认归档"
></xh-dialog>
```

:::

触发器文字在 React 里叫 `trigger`（可以传任意节点），标题在自定义元素上叫 `title-text`（HTML 全局属性 `title` 会弹出浏览器原生提示）。哪些组件带标准结构、各自收哪些 props，见各组件页。

标准结构够用时就用它。要在面板里放自己的表单、改按钮布局、插入额外节点时，换成下面的完整写法。

## 四种写法，同一套行为

> 图：四种写法只差在谁把属性写到 DOM 上，往下都汇到 headless 的同一个状态机与 connect，再由皮肤按属性着色

四种写法运行同一个状态机、同一份 `connect`，差别只在由谁把属性写到 DOM 上。所以无论选哪种，键盘交互、焦点管理与读屏支持都一样，皮肤也是同一份。

下面四段写出的是同一个对话框，可以先看效果：

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot v-slot="{ setOpen }" :translations="{ close: '关闭' }">
    <XhDialogTrigger>打开对话框</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogTitle>确认发布</XhDialogTitle>
      <XhDialogDescription>
        发布后这篇文档对所有人可见，之后仍可撤回。
      </XhDialogDescription>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <XhButton variant="ghost" @click="setOpen(false)">取消</XhButton>
        <XhButton variant="solid" @click="setOpen(false)">发布</XhButton>
      </div>
      <XhDialogCloseTrigger />
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    // 带载荷的默认插槽写成函数式 children，setOpen 从载荷里取
    <XhDialogRoot translations={{ close: "关闭" }}>
      {({ setOpen }) => (
        <>
          <XhDialogTrigger>打开对话框</XhDialogTrigger>
          <XhDialogContent>
            <XhDialogTitle>确认发布</XhDialogTitle>
            <XhDialogDescription>
              发布后这篇文档对所有人可见，之后仍可撤回。
            </XhDialogDescription>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <XhButton variant="ghost" onClick={() => setOpen(false)}>取消</XhButton>
              <XhButton variant="solid" onClick={() => setOpen(false)}>发布</XhButton>
            </div>
            <XhDialogCloseTrigger />
          </XhDialogContent>
        </>
      )}
    </XhDialogRoot>
  );
}
```

```html
<xh-dialog id="dialog-basic">
  <button data-xh-part="trigger">打开对话框</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h2 data-xh-part="title">确认发布</h2>
      <p data-xh-part="description">
        发布后这篇文档对所有人可见，之后仍可撤回。
      </p>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <xh-button variant="ghost">
          <button data-xh-part="root" data-dismiss>取消</button>
        </xh-button>
        <xh-button variant="solid">
          <button data-xh-part="root" data-dismiss>发布</button>
        </xh-button>
      </div>
      <button data-xh-part="close-trigger" aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>

<script type="module">
  // 底部两个按钮把关闭转交给已接线的关闭部件
  const dialog = document.getElementById("dialog-basic");
  const close = dialog.querySelector('[data-xh-part="close-trigger"]');
  for (const button of dialog.querySelectorAll("[data-dismiss]")) {
    button.addEventListener("click", () => close.click());
  }
</script>
```

## Vue 组件

最直接的一种。组件按部件拆分，每个部件是一个 Vue 组件，按结构嵌套即可。

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot v-slot="{ setOpen }">
    <XhDialogTrigger>打开对话框</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogTitle>确认发布</XhDialogTitle>
      <XhDialogDescription>发布后这篇文档对所有人可见，之后仍可撤回。</XhDialogDescription>
      <div class="actions">
        <XhButton variant="ghost" @click="setOpen(false)">取消</XhButton>
        <XhButton variant="solid" @click="setOpen(false)">发布</XhButton>
      </div>
      <XhDialogCloseTrigger />
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

打开后自动生效的行为：焦点捕获在内容区、`Esc` 或点击遮罩关闭、关闭后焦点回到触发按钮、页面滚动锁定、外部内容对读屏隐藏。这些行为不需要额外编写。`XhDialogCloseTrigger` 不写内容时自带关闭图标与读屏名称。

### 受控与非受控

传入受控属性（如 `v-model:open`）时以外部为准，只传 `default*` 时由组件自行持有；值类组件同时发出携带明细对象的 `value-change` 与供 `v-model` 使用的 `update:value`。规则见[三端共同约定 · 受控与非受控](./adapters/#受控与非受控)，Vue 的写法见 [Vue 适配器 · 事件与 v-model](./adapters/vue#事件与-v-model)。

## React 组件

部件与 Vue 侧同名，一个部件一个组件。根的函数式 children 拿到展开态与 `setOpen`：

```tsx
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

export function PublishDialog() {
  return (
    <XhDialogRoot>
      {({ setOpen }) => (
        <>
          <XhDialogTrigger>打开对话框</XhDialogTrigger>
          <XhDialogContent>
            <XhDialogTitle>确认发布</XhDialogTitle>
            <XhDialogDescription>发布后这篇文档对所有人可见，之后仍可撤回。</XhDialogDescription>
            <div className="actions">
              <XhButton variant="ghost" onClick={() => setOpen(false)}>取消</XhButton>
              <XhButton variant="solid" onClick={() => setOpen(false)}>发布</XhButton>
            </div>
            <XhDialogCloseTrigger />
          </XhDialogContent>
        </>
      )}
    </XhDialogRoot>
  );
}
```

受控写法是 `open` 加 `onOpenChange={({ open }) => setOpen(open)}`，只给 `defaultOpen` 即非受控；回调收到的是与 Vue 侧相同的明细对象。更多见 [React 适配器](./adapters/react)。

## 组合式函数与 hook

不需要现成的部件组件、想完全自己决定渲染什么标签时，直接拿 `api`。下面换成手风琴，因为它的结构最能说明这种写法：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { useAccordion } from "@xihan-ui/vue";

const { api } = useAccordion({ multiple: true, defaultValue: ["a"] });
const items = [
  { value: "a", title: "第一节", body: "内容 A" },
  { value: "b", title: "第二节", body: "内容 B" },
];
</script>

<template>
  <section v-bind="api.getRootProps()">
    <article v-for="item in items" :key="item.value" v-bind="api.getItemProps(item)">
      <h3 v-bind="api.getHeaderProps(item)">
        <button v-bind="api.getTriggerProps(item)">{{ item.title }}</button>
      </h3>
      <div v-bind="api.getContentProps(item)">{{ item.body }}</div>
    </article>
  </section>
</template>
```

```tsx [React]
import { useAccordion } from "@xihan-ui/react";

const items = [
  { value: "a", title: "第一节", body: "内容 A" },
  { value: "b", title: "第二节", body: "内容 B" },
];

export function Sections() {
  const { api } = useAccordion({ multiple: true, defaultValue: ["a"] });
  return (
    <section {...api.getRootProps()}>
      {items.map(item => (
        <article key={item.value} {...api.getItemProps(item)}>
          <h3 {...api.getHeaderProps(item)}>
            <button {...api.getTriggerProps(item)}>{item.title}</button>
          </h3>
          <div {...api.getContentProps(item)}>{item.body}</div>
        </article>
      ))}
    </section>
  );
}
```

:::

`api` 上的每个 `getXxxProps()` 返回该部件当前应有的全部属性：`data-scope` / `data-part`、`id` 与 `aria-*` 关联、`data-state` 等状态属性，以及事件处理器。Vue 里用 `v-bind` 绑定，React 里展开到元素上即可。Vue 的 `api` 是一个 `ComputedRef`，在模板里自动解包。

这种写法给了最大的自由，代价是部件之间的结构要自己保证（比如触发器要放在标题里），漏绑某个部件的属性，对应的键盘或读屏行为就缺了。能用部件组件时优先用部件组件。

## 原生自定义元素

结构写在 Light DOM 里，用 `data-xh-part` 标出节点的角色，元素向这些节点写入属性和事件。

```html
<xh-dialog>
  <button data-xh-part="trigger">打开对话框</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h2 data-xh-part="title">确认发布</h2>
      <p data-xh-part="description">发布后这篇文档对所有人可见，之后仍可撤回。</p>
      <button data-xh-part="close-trigger" aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>
```

```ts
import { defineXhElements } from "@xihan-ui/web-components/define";
import "@xihan-ui/styles";

defineXhElements();
```

缺少必备部件不会静默失败：Web Components 适配器会在诊断通道报告 `wc.missing-part`（error）；写了解剖之外的 part 名则报告 `wc.unknown-part`（warn）。每个组件的必备部件在[组件参考](./components/)中加粗标出。

## 怎么选

| 写法 | 适合 | 代价 |
| --- | --- | --- |
| 标准结构 | 常规用法，越少代码越好 | 结构固定，只能经 props 与插槽调整 |
| 部件组件（Vue / React） | 大多数业务场景：要插入自己的节点、改布局 | 代码比标准结构长 |
| 组合式函数 / hook | 自建组件库、极度定制的结构 | 部件之间的结构与属性绑定都要自己保证 |
| 原生自定义元素 | 原生页面、非 Vue / React 框架、多框架共用一份标记 | 结构由作者手写（有标准结构的元素除外） |

三端的取舍见[概念 · 三端怎么选](/concepts/choosing-adapter)。

## 接入主题

四种用法共用同一套八轴视觉环境运行时（色彩模式、品牌、密度、书写方向、对比度、动效、透明度与材质），皮肤与 Portal 都消费同一组已解析属性。在应用入口建一台 `createVisualEnvironmentController`，之后用 `setPreference` 切换、`subscribe` 订阅，完整写法见[设计令牌与主题 · 八轴视觉环境运行时](./guide/theme#八轴视觉环境运行时)。

## 下一步

- [小型项目：一页跑起来](/practice/small-project)：把上面的写法放进一个完整的小项目，从建项目到上线
- [组件总览](./components/)：查每个组件的部件、示例与键盘支持

理解这套设计的三篇核心文档：

- [解剖与部件契约](./guide/anatomy)：`data-scope` / `data-part` 是全库的基础，皮肤、测试、诊断都建立在它之上；
- [状态机运行时](./guide/machine)：组件行为的定义方式与受控值的接入；
- [connect 与属性产出](./guide/connect)：从状态机状态到 DOM 属性。

按需求继续阅读：[三端共同约定](./adapters/)、[Vue 适配器](./adapters/vue)、[React 适配器](./adapters/react)、[Web Components 适配器](./adapters/web-components)、[皮肤与样式分层](./guide/styling)、[无障碍与键盘规格](./guide/a11y)。
