来源：https://ui.docs.xihanfun.com/components/skeleton

# Skeleton 骨架屏

内容尚未到达时，按最终版面占位。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/skeleton" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/skeleton.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/skeleton" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/skeleton" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/skeleton.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

按真实卡片的封面与文字节奏占位

```vue
<script setup lang="ts">
import { XhSkeletonItem, XhSkeletonRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhSkeletonRoot style="inline-size: 260px">
    <XhSkeletonItem shape="rect" style="--xh-skeleton-rect-min-h: 120px" />
    <XhSkeletonItem style="inline-size: 60%" />
    <XhSkeletonItem style="inline-size: 80%" />
    <XhSkeletonItem style="inline-size: 40%" />
  </XhSkeletonRoot>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhSkeletonItem, XhSkeletonRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhSkeletonRoot style={{ inlineSize: "260px" }}>
      <XhSkeletonItem shape="rect" style={{ "--xh-skeleton-rect-min-h": "120px" } as CSSProperties} />
      <XhSkeletonItem style={{ inlineSize: "60%" }} />
      <XhSkeletonItem style={{ inlineSize: "80%" }} />
      <XhSkeletonItem style={{ inlineSize: "40%" }} />
    </XhSkeletonRoot>
  );
}
```

```html
<xh-skeleton>
  <div data-xh-part="root" style="inline-size: 260px">
    <div data-xh-part="item" shape="rect" style="--xh-skeleton-rect-min-h: 120px"></div>
    <div data-xh-part="item" style="inline-size: 60%"></div>
    <div data-xh-part="item" style="inline-size: 80%"></div>
    <div data-xh-part="item" style="inline-size: 40%"></div>
  </div>
</xh-skeleton>
```

## 组件结构

加粗的是必需部件。

`data-scope="skeleton"`：**`root`** · **`item`**

## 示例

### 形状

容器的 shape 是该组的默认形状，单根骨架条自带 shape 时按自己的形状

```vue
<script setup lang="ts">
import { XhSkeletonItem, XhSkeletonRoot } from "@xihan-ui/vue";
</script>

<template>
  <!-- 头像位与两行文字并排：容器默认 text，头像那一根单独声明 circle -->
  <XhSkeletonRoot
    style="inline-size: 260px; flex-direction: row; align-items: center"
  >
    <XhSkeletonItem shape="circle" />
    <XhSkeletonItem />
  </XhSkeletonRoot>

  <!-- 整组都是块：容器给了 rect，里面不必逐根再写 -->
  <XhSkeletonRoot shape="rect" style="inline-size: 200px">
    <XhSkeletonItem />
  </XhSkeletonRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhSkeletonItem, XhSkeletonRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <>
      {/* 头像位与两行文字并排：容器默认 text，头像那一根单独声明 circle */}
      <XhSkeletonRoot
        style={{ inlineSize: "260px", flexDirection: "row", alignItems: "center" }}
      >
        <XhSkeletonItem shape="circle" />
        <XhSkeletonItem />
      </XhSkeletonRoot>

      {/* 整组都是块：容器给了 rect，里面不必逐根再写 */}
      <XhSkeletonRoot shape="rect" style={{ inlineSize: "200px" }}>
        <XhSkeletonItem />
      </XhSkeletonRoot>
    </>
  );
}
```

```html
<!-- 头像位与两行文字并排：容器默认 text，头像那一根单独声明 circle -->
<xh-skeleton>
  <div
    data-xh-part="root"
    style="inline-size: 260px; flex-direction: row; align-items: center"
  >
    <div data-xh-part="item" shape="circle"></div>
    <div data-xh-part="item"></div>
  </div>
</xh-skeleton>

<!-- 整组都是块：容器给了 rect，里面不必逐根再写 -->
<xh-skeleton shape="rect">
  <div data-xh-part="root" style="inline-size: 200px">
    <div data-xh-part="item"></div>
  </div>
</xh-skeleton>
```

### 加载结束

loading 期间容器报告 aria-busy；切换为 false 后骨架让出位置，原地盖在真实内容之上淡出，播完才收起

```vue
<script setup lang="ts">
import { XhButton, XhSkeletonItem, XhSkeletonRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const loading = ref(true);
</script>

<template>
  <div style="inline-size: 100%; display: grid; gap: 12px; justify-items: start">
    <XhButton variant="outline" size="sm" @click="loading = !loading">
      {{ loading ? "数据回来了" : "重新加载" }}
    </XhButton>

    <XhSkeletonRoot :loading="loading" style="inline-size: 260px">
      <XhSkeletonItem />
      <XhSkeletonItem />
    </XhSkeletonRoot>

    <p v-if="!loading" style="margin: 0">这两行是接口回来之后的真内容。</p>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhSkeletonItem, XhSkeletonRoot } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [loading, setLoading] = useState(true);

  return (
    <div style={{ inlineSize: "100%", display: "grid", gap: "12px", justifyItems: "start" }}>
      <XhButton variant="outline" size="sm" onClick={() => setLoading(!loading)}>
        {loading ? "数据回来了" : "重新加载"}
      </XhButton>

      <XhSkeletonRoot loading={loading} style={{ inlineSize: "260px" }}>
        <XhSkeletonItem />
        <XhSkeletonItem />
      </XhSkeletonRoot>

      {!loading && <p style={{ margin: 0 }}>这两行是接口回来之后的真内容。</p>}
    </div>
  );
}
```

```html
<div style="inline-size: 100%; display: grid; gap: 12px; justify-items: start">
  <xh-button id="skeleton-loading-toggle" variant="outline" size="sm">
    <button data-xh-part="root">数据回来了</button>
  </xh-button>

  <xh-skeleton id="skeleton-loading">
    <div data-xh-part="root" style="inline-size: 260px">
      <div data-xh-part="item"></div>
      <div data-xh-part="item"></div>
    </div>
  </xh-skeleton>

  <p id="skeleton-loading-text" hidden style="margin: 0">
    这两行是接口回来之后的真内容。
  </p>
</div>

<script type="module">
  // 按钮翻转加载态，真内容跟着显隐
  const skeleton = document.getElementById("skeleton-loading");
  const toggle = document.getElementById("skeleton-loading-toggle");
  const label = toggle.querySelector('[data-xh-part="root"]');
  const text = document.getElementById("skeleton-loading-text");
  toggle.addEventListener("click", () => {
    const next = skeleton.loading === false;
    skeleton.loading = next;
    label.textContent = next ? "数据回来了" : "重新加载";
    text.hidden = next;
  });
</script>
```

### 动效

在微光、呼吸和静止三档之间选择

```vue
<script setup lang="ts">
import type { SkeletonAnimation } from "@xihan-ui/headless";
import { XhSkeletonItem, XhSkeletonRoot } from "@xihan-ui/vue";

const animations: SkeletonAnimation[] = ["shimmer", "pulse", "none"];
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 20px">
    <div v-for="animation in animations" :key="animation" style="display: grid; gap: 8px">
      <span>{{ animation }}</span>
      <XhSkeletonRoot :animation="animation" style="inline-size: 140px">
        <XhSkeletonItem shape="rect" style="--xh-skeleton-rect-min-h: 64px" />
        <XhSkeletonItem style="inline-size: 70%" />
      </XhSkeletonRoot>
    </div>
  </div>
</template>
```

```tsx
import type { SkeletonAnimation } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import { XhSkeletonItem, XhSkeletonRoot } from "@xihan-ui/react";

const animations: SkeletonAnimation[] = ["shimmer", "pulse", "none"];

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>
      {animations.map(animation => (
        <div key={animation} style={{ display: "grid", gap: "8px" }}>
          <span>{animation}</span>
          <XhSkeletonRoot animation={animation} style={{ inlineSize: "140px" }}>
            <XhSkeletonItem shape="rect" style={{ "--xh-skeleton-rect-min-h": "64px" } as CSSProperties} />
            <XhSkeletonItem style={{ inlineSize: "70%" }} />
          </XhSkeletonRoot>
        </div>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 20px">
  <xh-skeleton animation="shimmer">
    <div data-xh-part="root" style="inline-size: 140px">
      <span>shimmer</span>
      <div data-xh-part="item" shape="rect" style="--xh-skeleton-rect-min-h: 64px"></div>
      <div data-xh-part="item" style="inline-size: 70%"></div>
    </div>
  </xh-skeleton>
  <xh-skeleton animation="pulse">
    <div data-xh-part="root" style="inline-size: 140px">
      <span>pulse</span>
      <div data-xh-part="item" shape="rect" style="--xh-skeleton-rect-min-h: 64px"></div>
      <div data-xh-part="item" style="inline-size: 70%"></div>
    </div>
  </xh-skeleton>
  <xh-skeleton animation="none">
    <div data-xh-part="root" style="inline-size: 140px">
      <span>none</span>
      <div data-xh-part="item" shape="rect" style="--xh-skeleton-rect-min-h: 64px"></div>
      <div data-xh-part="item" style="inline-size: 70%"></div>
    </div>
  </xh-skeleton>
</div>
```

## 设计指引

### 何时使用

- 首屏或整块区域的加载，且版面结构可预测。
- 加载时间通常在几百毫秒到几秒之间。

### 何时不用

- 加载极快时，骨架闪烁比直接出现更差。
- 版面完全不可预测时，使用[加载指示器](./spinner)。
- 一次动作的等待（提交中）使用按钮的载入态。

### 相近组件

- [加载指示器](./spinner)：一枚转圈，不预示版面，`overlay` 时盖在已有内容上，而骨架屏按最终版面画出文本行、圆形、矩形的占位，容器报 `aria-busy`，加载完原地淡出让给真实内容；版面结构事先不知道、或内容已在只是在刷新时选它。
- [加载条](./loading-bar)：页面或容器顶边的一条细线，只表达整体在加载，不占任何版面；路由切换、整页刷新时选它。

### 特性

- `loading` 为假时替换为真实内容：刚加载完的骨架让出版面，原地盖在真实内容之上淡出，播完才收起；挂载时就已加载完的直接收起，不播淡出。
- `shape` 决定骨块的形状（文本行、圆形、矩形）。
- `animation` 在微光、呼吸和静止三档之间切换。

### 组合

- 按最终版面用[栅格](./grid)或[弹性布局](./flex)排列骨块。

### 最佳实践

- 骨架的形状与真实内容对应：行数、宽度、圆角都要接近，否则内容到达时整块跳动。
- 不做得比真实内容更复杂。

### 反模式

- 用一块巨大的灰色矩形代替所有内容。
- 加载失败后骨架持续闪烁。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-skeleton>` |
| Vue / React 组件 | `XhSkeletonItem` `XhSkeletonRoot` |
| Vue 组合式函数 | `useSkeleton` |
| 状态机 | `skeletonMachine` |
| 皮肤 | `@xihan-ui/styles/skeleton.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `animation` | `SkeletonAnimation` |  | 动效档，默认 'shimmer'；默认档不输出 data-animation。 |
| `loading` | `boolean` |  | 是否还在加载，默认 true。 |
| `shape` | `SkeletonShape` |  | 容器内骨架条的默认形状，默认 'text'。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhSkeletonItem` | `shape` | `SkeletonShape` |  | 该根的形状，覆盖容器提供的默认值。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'loading' \| 'loaded' |

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`ROOT.RENDERED`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `loading` | `boolean` | 当前是否处于加载态。 |
| `getRootProps` | `() => T['element']` |  |
| `getItemProps` | `(item?: SkeletonItemProps) => T['element']` |  |

## 无障碍

### 交互模式

[WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) 没有与之对应的组件模式。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-busy` | 'true'（条件成立时才出现） |
| `item` | `aria-hidden` | 'true'（条件成立时才出现） |

## 样式参考

### 皮肤

`@xihan-ui/styles/skeleton.css` 按 `[data-scope="skeleton"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-skeleton` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 与 `xihan.motion` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-animation` | props.animation |
| `root` | `data-instant` | ''（条件成立时才出现） |
| `root` | `data-state` | 'loading' \| 'loaded' |
| `item` | `data-shape` | 'text' \| 'rect' \| 'circle'（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-skeleton-bg` | `item` | `background-color` | `default` | `--xh-bg-subtle` | skeleton 的 item 部件 background-color 覆盖槽。 |
| `--xh-skeleton-circle-radius` | `item` | `border-radius` | `shape=circle` | `--xh-shape-circle` | skeleton 的 item 部件 border-radius 覆盖槽。 |
| `--xh-skeleton-circle-size` | `item` | `inline-size` | `shape=circle` | `--xh-control-h-lg` | skeleton 的 item 部件 inline-size 覆盖槽。 |
| `--xh-skeleton-duration` | `item` | `animation` | `default` | `--xh-motion-loop-shimmer` | skeleton 的 item 部件 animation 覆盖槽。 |
| `--xh-skeleton-gap` | `root` | `gap` | `default` | `--xh-space-4` | skeleton 的 root 部件 gap 覆盖槽。 |
| `--xh-skeleton-pulse-duration` | `item`<br>`root` | `animation` | `animation=pulse` | `--xh-motion-loop-shimmer` | skeleton 的 item、root 部件 animation 覆盖槽。 |
| `--xh-skeleton-radius` | `item` | `border-radius` | `default` | `--xh-shape-control` | skeleton 的 item 部件 border-radius 覆盖槽。 |
| `--xh-skeleton-rect-min-h` | `item` | `min-block-size` | `shape=rect` | `--xh-control-h-lg` | skeleton 的 item 部件 min-block-size 覆盖槽。 |
| `--xh-skeleton-rect-radius` | `item` | `border-radius` | `shape=rect` | `--xh-shape-surface` | skeleton 的 item 部件 border-radius 覆盖槽。 |
| `--xh-skeleton-sheen` | `item` | `background-image` | `default` | `--xh-bg-subtle` | skeleton 的 item 部件 background-image 覆盖槽。 |
| `--xh-skeleton-text-h` | `item` | `block-size` | `shape=text` | `--xh-text-body-line-h` | skeleton 的 item 部件 block-size 覆盖槽。 |
| `--xh-skeleton-text-radius` | `item` | `border-radius` | `shape=text` | `--xh-shape-inset` | skeleton 的 item 部件 border-radius 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：出现 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-skeleton-duration` · `--xh-skeleton-pulse-duration`。

关键帧 `xh-skeleton-pulse` 随皮肤自带，不引用别处文件里的名字；共享关键帧 `xh-fade-in` · `xh-fade-out` · `xh-shimmer` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

`prefers-reduced-motion: reduce` 下本组件另有降级规则。
