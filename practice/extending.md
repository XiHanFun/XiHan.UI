来源：https://ui.docs.xihanfun.com/practice/extending

# 二次开发

库的分层让二次开发可以只动需要动的那一层：外观在 CSS，同类控件的共性在家族配方，业务语义在包装组件，全新的交互在 headless 之上自己写。这一页按改动面从小到大给出四条路线，先选能满足需求的最小那条。

> 图：四条路线从上到下改动面与成本递增：能只改 CSS 就不包组件，能包现有组件就不重写行为

| 想要 | 路线 |
| --- | --- |
| 换圆角、高度、颜色，整站一套新外观 | [自定义皮肤](#自定义皮肤) |
| 同一类控件（所有按钮式控件、所有输入框）一起变，或让自己的组件长得像库内同类 | [Family Recipe](#family-recipe) |
| 给库组件加业务语义：危险操作按钮、提交时自动转圈的按钮 | [包装或扩展现有组件](#包装或扩展现有组件) |
| 库里没有的交互，或产品专属的元素 | [新组件或新元素](#新组件或新元素) |

## 自定义皮肤

组件往每个角色节点上写挂载类 `xh-scope-*` 与 `data-scope` / `data-part` / `data-state` 等属性，皮肤是纯 CSS：源码按 `[data-scope='x']` 书写，发布产物换成挂载类 `.xh-scope-x`，再配 `data-part`、`data-state` 等属性选中节点着色。两种写法特异性相同，自己的规则用哪一种都能命中。换外观有三种粒度，再往上是整套换掉：

```css
/* src/styles/overrides.css */

/* 1. 语义令牌：所有消费它的规则一起变 */
:root {
  --xh-shape-control: var(--xh-radius-lg);
}

/* 2. 组件覆盖槽：只影响这一类组件 */
:root {
  --xh-button-h: var(--xh-control-h-lg);
  --xh-dialog-max-w: 40rem;
}

/* 3. 直接写规则：放进留给使用者的 overrides 层 */
@layer xihan.overrides {
  [data-scope='dialog'][data-part='title'] {
    letter-spacing: 0.02em;
  }
}
```

**取舍**：

| 粒度 | 影响面 | 深色、密度、高对比 | 升级风险 |
| --- | --- | --- | --- |
| 语义令牌 | 全库 | 自动跟上 | 名字受约束，取值随版本微调 |
| 组件覆盖槽（`--xh-<组件>-*`） | 一类组件 | 自动跟上 | 名字受约束 |
| `xihan.overrides` 里的规则 | 选中的部件 | 要自己写各档 | 部件名受约束，写死的值不跟令牌 |
| 整套换皮、只留令牌 | 全部 | 全部自己写 | 只依赖部件名与状态属性 |

每个组件有哪些覆盖槽，看组件页「样式参考」一节；层的机制见 [CSS 层叠层](/concepts/cascade-layers)，三种粒度的完整说明见[皮肤与样式分层 · 覆盖样式的三种粒度](../guide/styling#覆盖样式的三种粒度)。

**整套换皮**：不引 `@xihan-ui/styles`，只引令牌，自己写皮肤。组件行为不受影响，你要面对的接口只有部件名、状态属性与组件的语义属性：

```css
/* src/styles/skin.css：入口里代替 @xihan-ui/styles */
@import "@xihan-ui/tokens/tokens.css";

@layer xihan.overrides {
  [data-scope='button'][data-part='root'] {
    block-size: var(--xh-control-h-md);
    padding-inline: var(--xh-space-4);
    border: none;
    border-radius: var(--xh-shape-control);
    background: var(--xh-bg-brand);
    color: var(--xh-fg-on-brand);
  }

  [data-scope='button'][data-part='root']:hover:not([data-disabled]) {
    background: var(--xh-bg-brand-hover);
  }

  [data-scope='button'][data-part='root']:focus-visible {
    outline: var(--xh-stroke-thick) solid var(--xh-ring-focus);
  }

  [data-scope='button'][data-part='root'][data-disabled] {
    color: var(--xh-fg-disabled);
  }
}
```

`tokens.css` 自带层序声明，自己的皮肤写进 `xihan.overrides` 即可。整套换皮的代价是所有状态（悬停、按下、聚焦、禁用、加载、深色、高对比、减弱动效）都要自己补齐；浮层限高、箭头、选中指示、进度这类几何由 headless 写在内联 `style` 的跨包属性里，皮肤必须读取，漏了不报错但会失效。完整的接口清单见[皮肤与样式分层 · 完全自定义皮肤](../guide/styling#完全自定义皮肤)，哪些名字受约束见[版本与兼容性政策](../guide/versioning)。

## Family Recipe

家族配方是同一类控件共用的一份样式：按钮、开关、分页按钮、各种触发器同属 Action Control，输入框、选择器触发器、日期输入同属 Field Chrome。尺寸档、状态阶梯、焦点环、禁用与按压只在配方里写一次，headless 的 connect 在部件上投影家族属性，配方按属性命中，组件皮肤只把自己的覆盖槽桥接进去。家族的划分与配方怎么落到部件上见[组件家族与模式](/design/patterns)。

二次开发能用到家族配方的地方有两处：

**整个家族一起变**：改配方读取的语义令牌，同族成员一起跟上，悬停、按下、聚焦逐档仍然一致。例如 Action Control 的圆角读 `--xh-shape-control`，控件高度读 `--xh-control-h-*`：

```css
:root {
  --xh-shape-control: var(--xh-radius-lg);
}
```

**让自己的组件长得像同族成员**：用 headless 自绘的组件（见下文[新组件或新元素](#新组件或新元素)），部件属性里已经带着 connect 投影的家族属性。只引令牌与那一份家族样式，就拿到同族的尺寸、状态阶梯与焦点环，不必引那个组件自己的皮肤：

```ts
import "@xihan-ui/tokens/tokens.css";
import "@xihan-ui/styles/action-control.css";
```

**取舍**：家族配方的子路径（`@xihan-ui/styles/action-control.css` 等）是公开的，但部件上 `data-xh-` 开头的家族属性是库内标记，不在版本承诺之内：交给 connect 去写，不要手写，也不要在自己的 CSS 里选它们。要给家族加一份新配方属于给库做贡献，门槛是已经有两个明确的消费者，或单个组件有稳定的结构身份并经过评审，见[组件家族与模式 · 配方怎么落到部件上](/design/patterns#配方怎么落到部件上)。

## 包装或扩展现有组件

**先确认真要包**：全站统一某个外观或开关，用全局配置的 `defaults` 就够，见[全局配置 · 组件级缺省](../runtime/config#组件级缺省)。要给业务加语义、或把几个组件拼成一个业务块时，才包一层。

包的三条要领，三端相同：

- 调用处写的属性、监听与插槽原样转给库组件，自己只接管业务那部分。
- 不换掉库组件渲染的节点：`data-scope` / `data-part` 留在原处，皮肤、诊断与测试照常认得。
- 自定义元素不用 Shadow DOM 包：皮肤是页面级 CSS，进不了影子树。

下面的「异步按钮」在点击时执行一个返回 Promise 的 `action`，执行期间按钮进入加载态；调用处照常写 `tone`、`size`、`@click` 等：

::: code-group

```vue [Vue]
<!-- src/ui/AsyncButton.vue -->
<script setup lang="ts">
import { XhButton } from "@xihan-ui/vue";
import { ref } from "vue";

defineOptions({ inheritAttrs: false });

const props = defineProps<{ action: () => Promise<unknown> }>();
const running = ref(false);

async function run() {
  if (running.value)
    return;
  running.value = true;
  try {
    await props.action();
  }
  finally {
    running.value = false;
  }
}
</script>

<template>
  <!-- 调用处的属性与 @click 经 $attrs 原样转下去；loading 由这一层接管 -->
  <XhButton v-bind="$attrs" :loading="running" @click="run">
    <slot />
  </XhButton>
</template>
```

```tsx [React]
// src/ui/AsyncButton.tsx
import type { XhButtonProps } from "@xihan-ui/react";
import type { MouseEvent } from "react";
import { XhButton } from "@xihan-ui/react";
import { useState } from "react";

type AsyncButtonProps = Omit<XhButtonProps, "loading"> & { action: () => Promise<unknown> };

export function AsyncButton({ action, onClick, ...props }: AsyncButtonProps) {
  const [running, setRunning] = useState(false);

  async function run(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event); // 调用处的 onClick 照常收到
    if (running)
      return;
    setRunning(true);
    try {
      await action();
    }
    finally {
      setRunning(false);
    }
  }

  // 其余 props（含 ref）原样展开下去；loading 由这一层接管
  return <XhButton {...props} loading={running} onClick={run} />;
}
```

```ts [Web Components]
// src/ui/async-button.ts
import type { PropertyValues } from "@xihan-ui/web-components/authoring";
import {
  BOOLEAN_CONVERTER,
  createAuthoredElement,
  registerElement,
  setAttributes,
  XhReactiveElement,
} from "@xihan-ui/web-components/authoring";

// <app-async-button>保存</app-async-button>；action 经 property 赋一个返回 Promise 的函数
class AppAsyncButton extends XhReactiveElement {
  static override properties = {
    action: { attribute: false },
    disabled: { converter: BOOLEAN_CONVERTER },
  };

  declare action: (() => Promise<unknown>) | undefined;
  declare disabled: boolean | undefined;

  private running = false;
  private inner?: HTMLElement;

  constructor() {
    super();
    // 内层按钮的 click 冒泡到这里；调用处挂在本元素上的 click 监听照常收到
    this.addEventListener("click", () => this.run());
  }

  protected override update(changed: PropertyValues): void {
    super.update(changed);
    // 第一次更新时把作者写的文字搬进 xh-button 的 root，之后只同步属性
    this.inner ??= this.appendChild(
      createAuthoredElement(this.ownerDocument, "xh-button", { tone: "danger" }, [
        createAuthoredElement(this.ownerDocument, "button", { "data-xh-part": "root" }, [...this.childNodes]),
      ]),
    );
    setAttributes(this.inner, { disabled: this.disabled, loading: this.running });
  }

  private async run(): Promise<void> {
    if (this.running || this.disabled || !this.action)
      return;
    this.running = true;
    this.requestUpdate();
    try {
      await this.action();
    }
    finally {
      this.running = false;
      this.requestUpdate();
    }
  }
}

registerElement("app-async-button", AppAsyncButton);
```

:::

三端渲染出来的都是库的那个 `<button data-scope="button" data-part="root">`，加载期间多一个 `data-loading`，皮肤照常给出加载态；加载期间的点击由按钮拦下，调用处也收不到。自定义元素那一版用到了 `@xihan-ui/web-components/authoring` 的基础件：`XhReactiveElement` 是 Light DOM 的响应式基类，`createAuthoredElement` 建出的节点在库内元素看来与作者手写的一样，`setAttributes` 只在值变了时才写。

各端的更多写法（多具名插槽的转发、选中值随类型收窄的根组件）见 [Vue 适配器 · 包一层自己的组件](../adapters/vue#包一层自己的组件) 与 [React 适配器 · 包一层自己的组件](../adapters/react#包一层自己的组件)。

## 新组件或新元素

库里没有的交互，或产品专属的组件，有两种写法。

**在 headless 之上自绘**（Vue、React）：组合式函数 `useXxx` 给出状态机与每个部件应有的全部属性（`data-scope` / `data-part`、`aria-*`、`data-state` 与事件处理器），标签和样式由自己决定。下面用 `useToggle` 写一个「收藏」开关：

::: code-group

```vue [Vue]
<!-- src/ui/StarToggle.vue -->
<script setup lang="ts">
import { useToggle } from "@xihan-ui/vue";

const emit = defineEmits<{ change: [starred: boolean] }>();

// 状态机、aria-pressed、键盘与 data-* 全由 useToggle 给出，标签与样式自己定
const { api } = useToggle({ defaultPressed: false }, details => emit("change", details.pressed));
</script>

<template>
  <button v-bind="api.getRootProps()" class="star">
    {{ api.pressed ? "已收藏" : "收藏" }}
  </button>
</template>

<style scoped>
.star[data-state="on"] {
  color: var(--xh-fg-brand);
}
</style>
```

```tsx [React]
// src/ui/StarToggle.tsx
import { useToggle } from "@xihan-ui/react";

export function StarToggle({ onChange }: { onChange?: (starred: boolean) => void }) {
  // 状态机、aria-pressed、键盘与 data-* 全由 useToggle 给出，标签与样式自己定
  const { api } = useToggle({ defaultPressed: false, onPressedChange: details => onChange?.(details.pressed) });
  const rootProps = api.getRootProps();
  // rootProps 自带挂载类 xh-scope-toggle，自己的 class 要拼在后面，不能整个覆盖
  return (
    <button {...rootProps} className={`${rootProps.className} star`}>
      {api.pressed ? "已收藏" : "收藏"}
    </button>
  );
}
```

:::

按钮上带着挂载类 `xh-scope-toggle` 与 `data-scope="toggle"`：引了库的 `toggle.css` 就是库里开关的外观，只引 `action-control.css` 就是同族的通用外观，都不引就完全按自己的 class 或 `[data-scope='toggle'][data-state='on']` 写。库的皮肤认的是挂载类，Vue 的 `class` 会与它合并，React 里写 `className` 要像上面那样拼上，直接覆盖会让库的皮肤失效。点击与空格、回车切换、`aria-pressed` 同步都由状态机负责。`api` 的成员见[connect 与属性产出](../guide/connect)，为什么行为与渲染分开见 [Headless 组件](/concepts/headless)。

**写自己的自定义元素**：用上一节用过的 `@xihan-ui/web-components/authoring`，写法与库内元素同一套：`static properties` 声明字段、`update` 里按 key 复用生成节点、`emitEvent` 派发事件、`XhConfigController` 读全局配置与文案，文案桶还能用声明合并补进配置类型。完整示例见[编写自己的元素](../adapters/authoring)。

**取舍**：

| 写法 | 适合 | 代价 |
| --- | --- | --- |
| 部件组件 + 插槽 | 现成结构，只改内容 | 结构受部件约束 |
| `useXxx` 自绘 | 现成行为，结构完全自定 | 部件之间的结构要自己保证，漏绑某个部件的属性，对应的键盘或读屏行为就缺了 |
| 自己写元素 | 产品专属的新组件 | 状态、键盘、ARIA 全部自己负责，也不在库的三端一致性测试里 |

要把新组件贡献给库本身，先用 `pnpm new:component` 脚手架生成骨架与全部登记点，流程见仓库的[贡献指南](https://github.com/XiHanFun/XiHan.UI/blob/dev/CONTRIBUTING_cn.md#新组件)。

## 相关

- [皮肤与样式分层](../guide/styling)
- [组件家族与模式](/design/patterns)
- [编写自己的元素](../adapters/authoring)
- [大型项目的组织](./large-project)
