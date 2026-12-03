来源：https://ui.docs.xihanfun.com/concepts/theming

# 主题与皮肤

「主题」与「皮肤」常被混着用，XiHan.UI 把它们分成两件事：**主题换值，皮肤换规则**。切深色、换品牌色、调紧凑密度，组件的 CSS 一条不变，只是令牌换了一套取值；而组件长什么形状、用哪些令牌、状态怎么表现，写在皮肤里，皮肤可以整体换掉。

## 是什么

### 主题：换一套取值

主题是同一套规则下的不同取值。皮肤写的是「选中的开关轨道用品牌底色 `--xh-bg-brand`」，主题决定 `--xh-bg-brand` 此刻是浅色的品牌 600 档还是深色的 500 档。切主题就是让另一组取值生效，组件规则不动。

在浏览器里，主题天然借 CSS 层叠实现：令牌是 CSS 自定义属性，在某个元素上换一组声明，整棵子树都跟着换，局部深色、局部紧凑都不需要额外机制。

### 皮肤：换一套规则

皮肤是把组件画出来的那份 CSS：部件怎么排、圆角取哪个令牌、选中态改哪些属性、动画怎么走。换皮肤意味着换掉规则本身，结果可以完全是另一种视觉语言。

| | 主题 | 皮肤 |
| --- | --- | --- |
| 改的是什么 | 令牌的取值 | 组件的 CSS 规则 |
| 载体 | `@xihan-ui/tokens` 的 `tokens.css` 按属性分块的取值 | `@xihan-ui/styles` 的组件 CSS |
| 怎么切换 | 改根元素（或任意子树）上的 `data-*` 属性 | 换引入的样式表 |
| 典型例子 | 深色、品牌色、紧凑密度、高对比 | 改成另一套设计系统的外观 |
| 运行时切换 | 可以，随时切，不重载 | 一般随构建确定 |

### 视觉环境的轴

明暗只是其中一个维度。用户偏好、无障碍设置与产品形态一起决定界面该怎么呈现，本库把它们统一成八条轴，统称视觉环境：

| 轴 | 取值 | 能否跟随系统 | 写到哪个属性 | 影响什么 |
| --- | --- | --- | --- | --- |
| `mode` | `light`、`dark` | 能 | `data-theme` | 明暗两套语义取值与 `color-scheme` |
| `brand` | 缺省 `xihan`、预设品牌、自己注册的品牌 | 不能 | `data-brand` | 整套品牌色阶 |
| `density` | `comfortable`、`compact` | 不能 | `data-density` | 控件高度、内距与间隙 |
| `dir` | `ltr`、`rtl` | 不能 | `dir` | 书写方向与镜像 |
| `contrast` | `default`、`more` | 能 | `data-contrast` | 边界与描边加强 |
| `motion` | `default`、`reduce` | 能 | `data-motion` | 动效降级 |
| `transparency` | `default`、`reduce` | 能 | `data-transparency` | 透景材质切回实体 |
| `material` | `standard`、`liquid` | 不能 | `data-material` | 浮在内容之上的导航层部件换成液态面 |

能跟随系统的四条轴分别对应 `prefers-color-scheme`、`prefers-contrast`、`prefers-reduced-motion` 与 `prefers-reduced-transparency` 这几个媒体特性；其余四条没有对应的平台偏好，只能由应用设定。

## 解决什么问题

- **尊重用户的系统设置。** 系统切到深色、开了减弱动效或高对比，界面跟着变，不需要用户在每个应用里再设一遍。
- **一套组件服务多个品牌。** 白标产品给每个客户换品牌色，组件与皮肤都不用改。
- **同一产品适配不同场景。** 数据密集的后台用紧凑密度，触屏与演示场景用舒适密度；局部区域还能单独设。
- **外观完全自定，行为不受影响。** 设计系统与默认皮肤差别很大时，换皮肤即可，组件的状态机、键盘交互与 ARIA 一样不丢。

## 优缺点

| 优点 | 代价 |
| --- | --- |
| 切主题只改根元素上的几个属性，样式交给浏览器重新计算 | 皮肤必须严格只读令牌，写死一个颜色，深色下就出错 |
| 局部主题借层叠实现，子树单独设一套 | 浮层渲染在页面末尾的 Portal 里，要靠桥接把所在区域的环境带过去 |
| 无障碍偏好与主题走同一套机制 | 八条轴组合起来，审查视觉时每条轴都要过一遍 |
| 换皮肤不碰行为 | 自写皮肤要覆盖每个用到的组件与每种状态，工作量不小 |

## 适用场景

- **只要跟随系统明暗。** 在 `<html>` 上写 `data-theme="system"`，不跑任何脚本。
- **要让用户切换并记住选择。** 建一台视觉环境控制器，配 `storageKey` 持久化。
- **多品牌、多租户。** 预设品牌直接用，客户品牌色用 `registerBrand` 注册。
- **局部区域不同。** 编辑器区域用紧凑密度、预览区域固定深色：给子树建带 `parent` 的子控制器，或在框架里用全局配置的 `visualEnvironment`。
- **有自己的设计系统。** 在令牌与组件槽调不出来时，换皮肤。

## 本库怎么落地

> 图：一次偏好提交：控制器把偏好解析成八轴定值写到根元素上，令牌按属性换值（主题），皮肤按部件与状态属性取令牌（皮肤）

### 视觉环境控制器

`@xihan-ui/tokens/runtime` 的 `createVisualEnvironmentController` 是八条轴的状态与 DOM 投影入口。它接收偏好、解析出每条轴的定值，再写到 `root` 元素的八个属性上：

```ts
import { createVisualEnvironmentController } from "@xihan-ui/tokens/runtime";

const visual = createVisualEnvironmentController({
  root: document.documentElement,
  storageKey: "app-visual",
  onStorageError: detail => console.warn(detail),
  initial: { mode: "system", motion: "system" },
});

const themeToggle = document.querySelector("#theme-toggle")!;
themeToggle.addEventListener("click", () => {
  const dark = visual.getState().mode === "dark";
  visual.setPreference({ mode: dark ? "light" : "dark" });
});
```

几条规则：

- **偏好与状态分开。** `setPreference` 收的是偏好，`system` 只在 `mode`、`contrast`、`motion`、`transparency` 上合法；`getState()` 返回的是解析后的定值，八条轴都不为空，`system` 已经换成了 `light` 或 `dark` 这样的具体值，系统设置变了它随之重算。
- **`undefined` 表示不覆盖。** `setPreference({ mode: undefined })` 删掉本层对这条轴的设定，回到父控制器的取值，没有父控制器就回到基线。
- **持久化要处理失败。** 给了 `storageKey` 就必须给 `onStorageError`：隐私模式、配额不足时会回调，而不是悄悄失败。
- **`dispose()` 原样还原。** 控制器接管前元素上的八个属性是什么，释放后就恢复成什么。

只想跟随系统明暗、不想为此引入脚本时，直接在 HTML 里写 `data-theme="system"`：令牌按 `prefers-color-scheme` 取浅色或深色那一套，系统随时切换随时跟上。

### 三端的接法

应用里通常经各端的全局配置建控制器，字段相同：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { provideXhConfig } from "@xihan-ui/vue";

provideXhConfig({
  visualEnvironment: {
    root: document.documentElement,
    initial: { mode: "system", density: "compact" },
  },
});
</script>
```

```tsx [React]
import type { XhConfig } from "@xihan-ui/react";
import type { ReactNode } from "react";
import { XhConfigProvider } from "@xihan-ui/react";

const config: XhConfig = {
  visualEnvironment: {
    root: document.documentElement,
    initial: { mode: "system", density: "compact" },
  },
};

export function App({ children }: { children: ReactNode }) {
  return <XhConfigProvider config={config}>{children}</XhConfigProvider>;
}
```

```html [Web Components]
<xh-config mode="system" density="compact">
  <main>…</main>
</xh-config>
```

:::

- `visualEnvironment` 必须显式给出 `root`，不按组件树去猜 DOM 边界；嵌套的配置自动接上外层的控制器。
- 自定义元素的 `<xh-config>` 本身就是一个局部作用域，八条轴直接写成属性（方向写作 `direction`）。
- 浮层渲染在页面末尾的 Portal 里，不在设置了主题的子树中；Core 会把所在区域已解析的八条轴桥接到浮层上，局部深色区域里打开的对话框照样是深色。

字段与作用域的细节见[全局配置 · 视觉环境](/runtime/config#视觉环境)，控制器的完整选项见[设计令牌与主题](/guide/theme)。

### 品牌色

品牌是八条轴之一。预设品牌直接切换；自己的品牌色给一枚种子色，运行时派生整套色阶：

```ts
import { brandId, createVisualEnvironmentController, registerBrand } from "@xihan-ui/tokens/runtime";

const visual = createVisualEnvironmentController({ root: document.documentElement });
visual.setPreference({ brand: brandId("green") });

registerBrand("acme", "#16a34a");
visual.setPreference({ brand: brandId("acme") });
```

换品牌要换整套品牌原语，只覆盖 `--xh-bg-brand` 不够：悬停、按下、品牌前景、聚焦环、渐变与图表色各自指向品牌色阶的某一档，不跟着变。派生规则与服务端输出见[设计令牌与主题 · 切换品牌色](/guide/theme#切换品牌色)。

### 皮肤按 `data-*` 书写

默认皮肤 `@xihan-ui/styles` 是纯 CSS，选择器只用 DOM 上的属性：

- **选部件**用 `data-scope` + `data-part`，**选状态**用 `data-state`、`data-disabled` 等状态属性，这组属性三端产出完全相同。
- **只在某种环境下成立的规则**直接写在环境属性下，比如减弱动效时停掉审批组件的等待动画：

```css
@layer xihan.components {
  :where([data-motion='reduce']) [data-scope='approval'][data-part='pending-indicator'] {
    animation: none;
  }
}
```

- **取值一律经令牌**：颜色、间距、圆角、时长都是 `var(--xh-*)`，所以主题切换时皮肤不需要任何一条额外规则。

皮肤放在层叠层 `xihan.components` 里，层序为 `xihan.reset, xihan.tokens, xihan.motion, xihan.components, xihan.overrides`，最后一层留给使用者，优先级高于库里的全部规则；层叠层的概念见 [CSS 层叠层](/concepts/cascade-layers)。发布产物把 `[data-scope='x']` 换成等价的挂载类 `.xh-scope-x`，两者特异性相同，适配器渲染的节点同时带着两者。

### 自定义外观的几条路

从轻到重：

| 做法 | 写法 | 适合 |
| --- | --- | --- |
| 切环境轴 | `visual.setPreference({ brand, density, … })` | 换品牌、换密度、跟随系统 |
| 改语义令牌 | `:root { --xh-shape-control: var(--xh-radius-lg); }` | 全库统一调风格 |
| 改组件槽 | `:root { --xh-switch-bg-checked: …; }` | 只动某一个组件 |
| 写覆盖规则 | `@layer xihan.overrides { [data-scope='button'][data-part='root'] { … } }` | 令牌表达不了的形状变化 |
| 换皮肤 | 不引 `@xihan-ui/styles`，按部件契约自写 | 有完整的设计系统 |

完全自写皮肤时保留令牌（`@xihan-ui/tokens/tokens.css`），环境轴照样生效；再引入 `@xihan-ui/styles/reset.css`，它只收掉库节点上按钮、列表等原生元素的缺省外观。组件行为不受影响，要了解的接口只有部件（`data-scope` / `data-part`）与状态属性。一份最小的开关皮肤：

```css
@import "@xihan-ui/tokens/tokens.css";
@import "@xihan-ui/styles/reset.css";

@layer xihan.components {
  [data-scope='switch'][data-part='root'] {
    display: inline-flex;
    inline-size: calc(var(--xh-switch-track-h-md) * 2);
    block-size: var(--xh-switch-track-h-md);
    padding: var(--xh-space-1);
    border-radius: var(--xh-radius-full);
    background: var(--xh-bg-subtle-active);
  }

  [data-scope='switch'][data-part='root'][data-state='checked'] {
    background: var(--xh-bg-brand);
  }

  [data-scope='switch'][data-part='thumb'] {
    block-size: 100%;
    aspect-ratio: 1;
    border-radius: var(--xh-radius-full);
    background: var(--xh-bg-canvas);
  }

  [data-scope='switch'][data-part='thumb'][data-state='checked'] {
    margin-inline-start: auto;
  }
}
```

每个组件有哪些部件与状态属性，见各组件页的「组件结构」与「样式参考」；皮肤的写法规范见[皮肤与样式分层](/guide/styling)。想先在页面上调出一套品牌色与圆角再落到代码里，用[主题设计器](/design/theme-designer)。

## 怎么取舍

| 方案 | 代价 | 建议 |
| --- | --- | --- |
| `data-theme="system"` 写在 HTML 里 | 用户不能在应用里另选 | 只要跟随系统明暗时首选，首屏就对 |
| 视觉环境控制器 | 要处理持久化失败；服务端渲染要输出解析后的属性，否则首屏闪一下 | 要让用户切换并记住选择时 |
| 子控制器或局部配置 | 每个局部区域多一台控制器 | 局部区域的密度、明暗与全局不同时 |
| 改令牌与组件槽 | 只能在默认皮肤的形状里调 | 视觉差别在颜色、圆角、尺寸这一级 |
| 覆盖层规则 | 绕开令牌的规则不随环境轴切换 | 个别部件形状要改时 |
| 换皮肤 | 每个用到的组件、每种状态与每条环境轴都要自己写、自己审 | 设计系统与默认皮肤差别很大时 |

选择建议：

- 先定环境轴：明暗跟随系统、品牌色注册好，这两步就能覆盖大部分品牌化需求。
- 再在令牌与组件槽里调，最后才写覆盖规则；每往下走一步，要自己维护的东西就多一些。
- 换皮肤之前先确认令牌调不出来：换了皮肤，深色、紧凑、高对比、减弱动效、强制色与打印都要自己审一遍。

## 常见误区

- **在皮肤或业务样式里按 `prefers-color-scheme` 写深色。** 用户在应用里手动选了浅色，媒体查询仍按系统走，两者对不上；读语义令牌，或者写在 `[data-theme='dark']` 下。
- **两台控制器管同一个根。** 全局配置与手建的控制器都去管 `<html>`，会争同一组属性；根上只建一台，局部区域用带 `parent` 的子控制器。
- **只在子元素上写 `data-brand`。** 语义令牌在主题边界上声明，品牌要和 `data-theme` 写在同一个元素上才换得动；控制器总是同时写这两个属性。
- **为了改颜色换皮肤。** 颜色、圆角、尺寸都是令牌，改令牌或组件槽即可；换皮肤是为了换结构与视觉语言。
- **自写皮肤时选择 `data-xh-*` 属性。** 它们是库的内部标记，不承诺稳定；只依赖部件与状态属性。

## 延伸阅读

- [MDN · prefers-color-scheme](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@media/prefers-color-scheme)
- [MDN · prefers-reduced-motion](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@media/prefers-reduced-motion)
- [MDN · prefers-contrast](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@media/prefers-contrast)
- [MDN · color-scheme](https://developer.mozilla.org/zh-CN/docs/Web/CSS/color-scheme)
- [MDN · 使用 CSS 自定义属性（变量）](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Using_CSS_custom_properties)
- 本站：[设计令牌](/concepts/design-tokens)、[CSS 层叠层](/concepts/cascade-layers)、[设计令牌与主题](/guide/theme)、[皮肤与样式分层](/guide/styling)、[设计体系](/design/)、[暗黑模式](/design/dark)、[主题设计器](/design/theme-designer)
