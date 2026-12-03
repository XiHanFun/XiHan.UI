# 设计令牌与主题

`@xihan-ui/tokens` 管两件事：一份设计令牌产物（CSS 自定义属性 + 机读 JSON），以及把明暗、品牌、密度等偏好解析成根元素属性的主题运行时。皮肤只读令牌，换主题不改一行组件代码。

## 概念

设计令牌是把颜色、尺寸、圆角、动效这些设计决定写成有名字的变量，设计稿、CSS 与代码都引用同一个名字，而不是各抄一份数值。泛化的讲解见[设计令牌](/concepts/design-tokens)与[主题与皮肤](/concepts/theming)；这一页讲本库的令牌怎么分层、主题怎么切。

本库的令牌分三段：与场景无关的原语，带用途的语义令牌，以及皮肤里留给使用者的组件槽。主题切换只改原语与语义两层的指向，组件槽与皮肤规则一条不动。

<ThemeTokenChainDiagram caption="品牌种子派生出原语梯度，语义令牌按明暗与对比度档指向原语，组件槽在没被改写时回退到语义令牌" />

| 做法 | 能做什么 | 代价 | 建议 |
| --- | --- | --- | --- |
| 在 `<html>` 上手写 `data-theme` / `data-brand` 等属性 | 首屏就对，不需要脚本 | 跟随系统只有明暗一轴；没有持久化与订阅 | 静态站、只要固定一套外观 |
| `createVisualEnvironmentController` | 八轴一起管：跟随系统、持久化、局部作用域、订阅 | 要一段运行期脚本；SSR 首屏要自己输出属性 | 有主题切换、用户偏好的应用 |
| 改语义令牌的取值 | 全库一起变 | 要自己核对对比度 | 品牌规范与库的默认外观有差异时 |
| 改组件槽 | 只动一类组件 | 槽多了难以追踪 | 个别组件的尺寸、颜色与规范不同时 |

## 快速开始

全量样式里已经带着令牌，不需要另外引入：

```ts
import "@xihan-ui/styles";
```

最小的主题切换只需要在根元素上写属性，令牌按属性取值：

```html
<html data-theme="dark" data-brand="green" data-density="compact">
```

要在运行期切换、跟随系统、记住用户的选择，在应用入口建一台视觉环境控制器：

```ts
import { createVisualEnvironmentController } from "@xihan-ui/tokens/runtime";

const visual = createVisualEnvironmentController({
  initial: { mode: "system" },
});

// 用户在设置里点了「深色」
visual.setPreference({ mode: "dark" });
```

不传 `root` 时控制的是 `document.documentElement`。

## 令牌的两层

```txt
primitive  ──►  semantic  ──►  组件槽
调色板本身      有语义的角色      单个组件的覆盖点
```

**primitive**：与场景无关的原始值，不随明暗、密度与对比度档变化。唯一的例外是品牌梯度 `--xh-color-brand-50…950`：它随 `data-brand` 换成那一档品牌的取值（见下文「切换品牌色」），其余原语只在根上声明一次。

```css
--xh-color-brand-500: oklch(0.632 0.209 277);
--xh-color-neutral-950: oklch(0.145 0.005 258);
--xh-space-4: 16px;
--xh-radius-seed: 8px;
```

颜色使用 [oklch](https://developer.mozilla.org/zh-CN/docs/Web/CSS/color_value/oklch) 而不是 `hex` / `hsl`：同一明度的不同色相在感知上亮度一致，换色相、做深色与调对比度都能按明度推算，不需要逐色手工修正。

**semantic**：带用途的角色，指向 primitive。皮肤只消费这一层与组件槽。

```css
--xh-bg-canvas: var(--xh-color-neutral-0);
--xh-bg-surface: var(--xh-color-neutral-0);
--xh-bg-brand: var(--xh-color-brand-600);
--xh-fg-default: var(--xh-color-neutral-900);
--xh-fg-muted: var(--xh-color-neutral-600);
--xh-border-subtle: color-mix(in oklab, var(--xh-ink) 4.7%, transparent);
--xh-control-h-md: 32px;
--xh-shape-control: var(--xh-radius-md);
--xh-elevation-floating: var(--xh-shadow-md);
--xh-motion-duration-enter: var(--xh-duration-normal);
--xh-layer-modal: var(--xh-z-modal);
--xh-overlay-max-w: 20rem;
```

同一个语义令牌在不同档里指向不同的原语，例如 `--xh-bg-brand` 浅色取品牌 600、深色取品牌 500。皮肤写的永远是 `var(--xh-bg-brand)`，换档时不用改。

语义层按角色分组：`bg-*` 背景、`fg-*` 前景、`border-*` 描边、`control-*` 控件尺寸、`shape-*` 形状、`ring-*` 焦点环、`elevation-*` 海拔、`motion-*` 时长与缓动、`layer-*` 层级、`overlay-*` 浮层尺寸、`text-*` 排版。各组取什么值、给谁用在设计一册里逐表列出：圆角见[形状与边界](/design/shape)，按压时间线见[动效 · 按压触感](/design/motion#按压触感)，排版角色见[字体 · 排版角色](/design/typography#排版角色)，海拔与材质见[阴影与材质](/design/shadow)；组件内的两档滚动条见[皮肤与样式分层 · 组件内滚动](./styling#组件内滚动)。逐条浏览全部令牌用[令牌浏览器](/design/token-browser)。

令牌源是 DTCG 格式的 JSON（`packages/design/tokens/tokens/`，格式规范见 [Design Tokens Community Group](https://www.designtokens.org/)），产物由构建脚本生成，`tokens.css`、`tokens.json`、`src/generated/tokens.ts` 三份都入库。门禁 `gate:tokens` 重新生成后与入库的产物比对，源与产物不同步即失败。

### tokens.css 里有什么

`tokens.css` 全部写在 `xihan.tokens` 层里、选择器包在 `:where()` 中，特指度为零，任何皮肤与宿主规则都压得过它：

| 取值块 | 作用 |
| --- | --- |
| `:where(:root)` | 原语与浅色、舒适密度、ltr 的缺省取值 |
| `[data-brand='<预设>']` | 每档预设品牌一块，只换品牌原语 |
| `[data-theme='light']` / `[data-theme='dark']` / `[data-theme='system']` | 明暗两套语义取值；`system` 由 `prefers-color-scheme` 决定用哪套 |
| `[data-contrast='more']` / `[data-contrast='default']` | 加强档的边界与文字，以及显式回到常规档 |
| `[data-density='compact']` | 收紧控件高度、内距与间隙 |
| `[dir='rtl']` | 方向符号 `--xh-direction-sign` 与起止缘位置 |
| `[data-transparency='reduce']` 与 `prefers-reduced-transparency` | 透景材质换成实体配方 |
| `forced-colors` / `prefers-reduced-motion` 媒体条件 | 强制色档改用系统色，减弱动效档收短动效 |
| `[data-xh-chart-palette]` | 图表配色方案，见[图表共用约定](./charts) |

## 八轴视觉环境运行时

`createVisualEnvironmentController` 是 mode、brand、density、dir、contrast、motion、transparency、material 八轴的状态与 DOM 投影入口。一次 `setPreference` 在同一次同步提交里写完同一根元素上的八个属性：

```ts
import { setMotionOverride } from "@xihan-ui/motion";
import {
  brandId,
  createMotionOverrideSink,
  createVisualEnvironmentController,
} from "@xihan-ui/tokens/runtime";

const STORAGE_KEY = "app-visual-environment";

const visual = createVisualEnvironmentController({
  root: document.documentElement,
  storageKey: STORAGE_KEY,
  onStorageError: detail => reportStorageFailure(detail),
  motionSink: createMotionOverrideSink(setMotionOverride),
  // 存过偏好就全听存储的；第一次来时跟随系统
  initial: localStorage.getItem(STORAGE_KEY)
    ? {}
    : { mode: "system", contrast: "system", motion: "system", transparency: "system" },
});

visual.setPreference({ mode: "dark", brand: brandId("green"), density: "compact" });
visual.getState();
const off = visual.subscribe(state => console.log(state));
off();
visual.dispose();
```

<ThemeVisualEnvironmentDiagram caption="偏好、系统媒体查询与父控制器三路输入，解析成八轴定型状态后一次写到根元素上；浮层壳与 JS 动效经两条可选的外延跟上" />

### 选项

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `root` | `document.documentElement` | 属性写到哪个元素上 |
| `initial` | `{}` | 初始偏好，压在存储读回的偏好之上；两处都没写的轴继承父控制器，没有父控制器取基线 |
| `parent` | — | 父控制器，本层没写的轴跟它走 |
| `win` | `root` 所在的 Window | 读系统媒体查询用的 Window，必须与 `root` 同属一个 Window |
| `storageKey` | — | 偏好存进 `localStorage` 的键；给了就在创建时读回、每次改动写入 |
| `onStorageError` | — | 读写存储失败时的回调，收到 `{ operation: "read" \| "write", key, error }`；给了 `storageKey` 就必须给它 |
| `motionSink` | — | 把解析后的 motion 交给 JS 动效；只有 `root` 是 `documentElement` 时允许传 |

### 方法

| 方法 | 说明 |
| --- | --- |
| `getState()` | 当前八轴的已解析状态 |
| `getPreference()` | 本层偏好的副本 |
| `setPreference(patch)` | 合并一组轴；值写 `undefined` 删除本层这一轴，恢复继承；不认识的轴名或取值抛 `TypeError` |
| `subscribe(fn)` | 订阅状态变化，返回退订函数 |
| `dispose()` | 退订父控制器与系统媒体查询，把根元素八个属性还原到接管前，并让 `motionSink` 收到 `null` |

`dispose()` 之后再调 `setPreference` 或 `subscribe` 会抛错。

启用 `storageKey` 必须同时给 `onStorageError`，否则创建时抛 `TypeError`。存储里的内容解析失败、隐私模式或配额不足都会经它回调；控制器继续维护内存里的状态，但不会把持久化失败当作成功。

创建时存储里读回的偏好先铺底，`initial` 里写了的轴压在它上面；每次 `setPreference` 把合并后的整份偏好写回存储。所以用户能改的轴不要无条件写进 `initial`，否则刷新后用户的选择被 `initial` 覆盖。上例的写法是：存过就不给 `initial`，第一次来才给跟随系统的缺省。

`motionSink` 是显式注入的依赖：它把解析后的 motion 同步给 `@xihan-ui/motion` 的进出场、平滑滚动与 JS 动画。只有 `documentElement` 根允许传，局部控制器只改自己那棵 DOM 子树，不碰全局的 JS 覆盖；在局部控制器上传会抛 `TypeError`。

八轴投影成浮层视觉桥认得的完整属性面：

```html
<html data-theme="dark" data-brand="xihan" data-density="compact" data-contrast="more" data-motion="reduce" data-transparency="reduce" data-material="liquid" dir="rtl">
```

## 偏好、状态与系统轴

| | `VisualEnvironmentPreference` | `VisualEnvironmentState` |
| --- | --- | --- |
| 含义 | 用户或服务端提交的意图 | 已完全定型的事实 |
| `undefined` | 清除本层覆盖，继承父控制器 | 不存在，八轴全部有值 |
| `'system'` | 只有 mode、contrast、motion、transparency 四轴可写 | 不存在，已解析成具体值 |

这四轴分别读 [`prefers-color-scheme`](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@media/prefers-color-scheme)、`prefers-contrast`、`prefers-reduced-motion`、`prefers-reduced-transparency`，系统设置变了随时跟上。没有 `window` / `matchMedia` 的服务端环境取浅色、默认对比度、默认动效和默认透明度，不猜测客户端偏好。

density、dir、material 没有对应的平台媒体查询，写 `'system'` 会抛错。brand 只要求非空字符串，写 `'system'` 会被当成一个名叫 system 的品牌，不要这样写。

基线八轴为 light、xihan、comfortable、ltr、default、default、default、standard。`contrast: "default"` 是显式回到常规对比度的取值，与「不写、继承父控制器」不同。

| DOM 轴 | 取值 | 说明 |
| --- | --- | --- |
| `data-theme` | `light` / `dark` / `system` | 明暗两值各有整套语义取值；`system` 是不跑 JS 的跟随系统档，见下文 |
| `data-brand` | 品牌 id | 切换品牌色：预设品牌直接可用，自定义品牌先 `registerBrand` |
| `data-density` | `comfortable` / `compact` | `compact` 收紧控件高度、内距与间隙，不缩字号和字形 |
| `dir` | `ltr` / `rtl` | 由逻辑属性驱动 LTR / RTL 布局；只认物理方向的量（translate、渐变角度、clip-path 左右两侧）乘 `--xh-direction-sign` 换向，它按就近的 `dir` 继承（ltr 为 1、rtl 为 -1），局部写回 `ltr` 的子树跟着翻回；`transform-origin` 这类物理坐标取 `--xh-direction-start` / `--xh-direction-end`（行内起始缘 / 末尾缘的水平位置，ltr 为 0% / 100%，rtl 反过来） |
| `data-contrast` | `default` / `more` | `more` 加强边界与文字；`default` 显式回到常规档 |
| `data-motion` | `default` / `reduce` | `reduce` 触发局部 CSS 动效降级 |
| `data-transparency` | `default` / `reduce` | `reduce` 把主题开出的透景材质切回实体配方 |
| `data-material` | `standard` / `liquid` | `liquid` 让浮在内容之上的导航层部件换成液态面，写在任意祖先上；liquid 子树里再写 `standard` 退不干净，见[液态材质](#液态材质) |

### 不跑 JS 跟随系统明暗

控制器的 `mode: "system"` 要等脚本跑起来才解出明暗。页面只想跟随系统、不想为此引脚本，或者要在脚本到达之前就对，直接在 HTML 里写 `data-theme="system"`：

```html
<html data-theme="system">
```

浅色系统下它与 `light` 同一套取值；系统切到深色，令牌的深色取值、`color-scheme` 与皮肤里只在深色下成立的几条规则（语气、按钮实底等）由 `prefers-color-scheme` 一并切过去，不经任何脚本。`system` 只是写在 DOM 上的一档，控制器照旧只投影 `light` / `dark`：之后在同一个根上建控制器，它会把属性改成解出的具体值。

`color-scheme` 声明写在深色取值块里，嵌套的深色区域里原生控件（滚动条、日期输入）也跟着变深。

## 父作用域、Portal 与回收

局部控制器通过 `parent` 明确继承。父状态变化时，子控制器只重算本层没写偏好的轴；`setPreference({ motion: undefined })` 删除本层覆盖，立即恢复继承。

```ts
import { createVisualEnvironmentController } from "@xihan-ui/tokens/runtime";

const page = createVisualEnvironmentController({
  root: document.documentElement,
  initial: { mode: "dark", motion: "system" },
});
const editor = createVisualEnvironmentController({
  root: document.querySelector("#editor")!,
  parent: page,
  initial: { density: "compact", transparency: "reduce" },
});
```

挂到 `body` 下的浮层（Portal）不在局部控制器的子树里，由 core 的视觉桥把触发处已解析的八轴带到浮层壳上：编辑器里打开的下拉面板同样是紧凑密度。适配器不另存一份视觉状态。

三端都可以把控制器交给全局配置建：

::: code-group

```ts [Vue]
import { provideXhConfig } from "@xihan-ui/vue";

// 应用根组件的 setup 中；嵌套的 provideXhConfig 自动以外层为父控制器
provideXhConfig({
  visualEnvironment: {
    root: document.documentElement,
    initial: { mode: "system" },
  },
});
```

```tsx [React]
import { XhConfigProvider } from "@xihan-ui/react";

// 嵌套的 Provider 自动以外层为父控制器
<XhConfigProvider
  config={{
    visualEnvironment: {
      root: document.documentElement,
      initial: { mode: "system" },
    },
  }}
>
  <App />
</XhConfigProvider>;
```

```html [Web Components]
<!-- <xh-config> 本身就是一层局部作用域，八轴直接写成属性 -->
<xh-config mode="dark" density="compact">
  <xh-select>…</xh-select>
</xh-config>
```

:::

`visualEnvironment` 里的 `root` 必须显式给出，库不推测组件树对应哪段 DOM。`<xh-config>` 的视觉属性名是 `mode`、`brand`、`density`、`direction`、`contrast`、`motion`、`transparency`、`material`，控制器经元素的 `visualEnvironmentController` 取得。三端的完整写法见[全局配置 · 视觉环境](../runtime/config#视觉环境)。

### 五轴视图

`createThemeController`、`resolveTheme`、`applyThemeAttrs` 与 `toThemeAttrs` 只看 mode、brand、density、dir、contrast 五轴，内部委托给八轴控制器与解析函数，没有独立的媒体查询与持久化实现。只需要这五轴时可以用；独立调用的 `applyThemeAttrs` 只写五个属性，八轴控制器始终维护完整的八个。

## 切换品牌色

品牌色的唯一真源是原语梯度 `--xh-color-brand-50…950`：语义令牌（`--xh-bg-brand` 等）与语气层（`data-tone='brand'`）都从它取值。切换品牌色要替换整套原语，而不是只改 `--xh-bg-brand`：后者只影响未写 `data-tone` 的默认路径，写了 `data-tone='brand'` 的组件（实心按钮、开关、进度条等）不会随之变化。

| 方式 | 写法 | 适合 |
| --- | --- | --- |
| 预设品牌 | `data-brand="green"` 或 `setPreference({ brand: brandId("green") })` | 从几档现成色相里挑一档 |
| 一枚种子色 | `registerBrand("acme", "#16a34a")` | 有品牌主色，其余交给派生 |
| 整套梯度 | `registerBrand("acme", { 50: "…", …, 950: "…" })` | 设计团队已经定好了每一档 |

### 预设品牌

`@xihan-ui/tokens` 自带几档有名字的品牌，清单是 `BRAND_PRESETS`（如 `blue`、`green`、`orange`、`pink`），类型是 `BrandPreset`；`BRAND_PRESET_COLORS` 给每档一个代表色（那一档的品牌 600），画色板格子、预设清单时用。每档在 `tokens.css` 里是一个 `[data-brand='<id>']` 取值块，只换品牌原语，不必 `registerBrand`：

```ts
visual.setPreference({ brand: brandId("green") });
```

各档取基础色板里同名的色相，每一级按缺省品牌那一级的相对亮度派生。品牌参与的对比度（实心底上的字、品牌字色、品牌淡底与上面的字、聚焦环）因此与缺省品牌同样达标，浅色、深色与两档对比度都由门禁逐档核对。

### 注册自定义品牌

提供一枚种子色即可，运行时派生整套梯度：

```ts
import { brandId, createVisualEnvironmentController, registerBrand } from "@xihan-ui/tokens/runtime";

// 注册：从种子色派生 11 档原语，注入 [data-brand='acme'] 取值块
const unregister = registerBrand("acme", "#16a34a");

// 切换：品牌是八轴视觉环境之一
const visual = createVisualEnvironmentController({ root: document.documentElement });
visual.setPreference({ brand: brandId("acme") });

// 不再需要时移除注入的取值块
unregister();
```

派生只取种子的色相与彩度，明度曲线沿用基线，库内所有建立在明度上的对比度保证（如实心底白字 4.5:1）对任何种子色都继续成立。种子被锚定在 600 档（实心底与强调文字的档位），因此必须完全不透明：透明品牌色依赖宿主背景，带透明度的种子直接抛错。品牌 id 只能是小写字母开头、由小写字母、数字与连字符组成。

`registerBrand` 在 `<head>` 里插入（或替换同 id 的）一个 `<style data-xh-brand="acme">`，取值块不在层里，与预设同名时压过预设；返回的函数移除它。第三个参数 `{ doc }` 指定往哪个 Document 注入（iframe 里用）；没有 Document 时抛错。

需要逐档手动调整时，把整套梯度直接交给 `registerBrand("acme", { 50: "…", …, 950: "…" })`。只想看派生结果而不注入时用 `deriveBrandScale(seed)`，它返回以档位为键的 oklch 色值表。

`data-brand` 要与 `data-theme` 落在同一个元素上才换得动品牌：语义令牌在主题边界上声明，只在子元素上换品牌原语，语义令牌仍是外层解好的值。视觉环境控制器的根总是同时写这两个属性；手写时在同一个元素上一并写 `data-theme`。

### 服务端渲染

服务端没有 Document，`registerBrand` 用不了。用 `brandScaleCss(id, seedOrScale)` 拿到取值块字符串，随首屏 HTML 一起下发，客户端不需要再注册：

```ts
import { brandScaleCss } from "@xihan-ui/tokens/runtime";

const css = brandScaleCss("acme", "#16a34a");
// [data-brand='acme'] { --xh-color-brand-50: oklch(…); … }
```

首屏要直接输出八个已解析的属性，否则客户端控制器接管前会闪一下。`resolveVisualEnvironment(preference, SSR_ENV)` 在服务端按基线解出状态，`toVisualEnvironmentAttrs(state)` 把它转成属性表，拼进 `<html>` 即可。

## 透明颜色与对比度

运行时带一组颜色函数，算的是浏览器最终画出来的像素：

| 导出 | 说明 |
| --- | --- |
| `contrastRatio(fg, bg, backdrop?)` | WCAG 对比度；`bg` 透明时必须给最终底色 `backdrop` |
| `meetsContrast(fg, bg, level?, backdrop?)` | 是否达到 `CONTRAST_MIN` 某一档：`text` 4.5、`large` 3、`graphic` 3、`enhanced` 7，缺省 `text` |
| `relativeLuminance(color, backdrop?)` | WCAG 相对亮度（0–1） |
| `compositeColors(fg, backdrop)` | 按 CSS source-over 把半透明前景合成到底色上 |
| `pickOnColor(bg, { light, dark, backdrop })` | 压在这个底色上读得清的那一档，缺省在纯白与纯黑里挑 |
| `pickAwayColor(bg, options)` | `pickOnColor` 的反面，交互态往这一侧挪，对比度只升不降 |
| `mixColors(a, b, weight?)` | 与 `color-mix(in oklab, a weight, b)` 同一条路，`weight` 缺省 0.5 |
| `lighten(color, amount)` / `darken(color, amount)` | 把 oklch 的 L 抬高 / 压低 `amount`（0–1） |
| `withAlpha(color, alpha)` | 换一档不透明度，输出 `oklch(l c h / a)` |
| `ON_COLOR_CROSSOVER` | 白字与黑字对比度相等的相对亮度（0.179） |

```ts
import { compositeColors, contrastRatio, meetsContrast } from "@xihan-ui/tokens/runtime";

const page = "oklch(0.97 0.01 250)";
const frosted = "oklch(0.98 0.01 250 / 88%)";
const renderedFrosted = compositeColors(frosted, page);

// 背景本身透明时，第三个参数必须给出最终底色
const ratio = contrastRatio("oklch(0.2 0.02 250)", frosted, page);
meetsContrast("oklch(0.2 0.02 250)", frosted, "text", page);
```

颜色运行时把 alpha 作为必填通道保留，合成在 sRGB 编码通道里做，WCAG 相对亮度在得到最终像素后再线性化。`relativeLuminance(透明色)` 和缺少最终底色的 `contrastRatio(前景, 透明背景)` 直接抛错，不假设白底。磨砂面位于图片、品牌色或多层承载面上时，分别传入实际像素或逐层合成；平均色不能证明每一处文字都满足对比度。

## 材质配方

材质配方有 solid、soft、frosted、elevated 四档与只在 liquid 档出现的液态面，各档给谁、光学取值、每档九项令牌的后缀含义与环境轴上的降级见[阴影与材质](/design/shadow)。这里只讲两处要自己接线的地方。

### 接入 frosted 浮层面

frosted 浮层面在库里只有一份实现：材质家族配方 `@xihan-ui/styles/material.css`。组件在部件上投影 `data-xh-material="frosted"`，锚定浮层的内容面由配方画描边、底、前景与投影，背景滤镜与 1px 顶光两条通道缺省为空、留给要透景的主题；浮动钮的面归 Action Control，由配方给交互阶梯（悬停 / 按下换不透明淡底一档、二档，键盘聚焦铺 `focus-surface`）。自定义的浮层面写同一个属性即可接入，用 `--xh-frosted-bg`、`--xh-frosted-border`、`--xh-frosted-fg`、`--xh-frosted-shadow`、`--xh-frosted-backdrop`、`--xh-frosted-highlight` 覆盖。

主题要磨砂透景时怎么给值、哪些面不许透景见[阴影与材质 · frosted 浮层面](/design/shadow#frosted-浮层面)；开了透景时焦点环搭配 `focus-surface` 对应的实体隔离面。

### 液态材质

`data-material` 是应用级材质轴，缺省 `standard`，取 `liquid` 时浮在内容之上的导航层部件换成液态面（`--xh-material-liquid-*`）。它写在任意祖先上，Portal 视觉桥会把它带到浮层壳；standard 档下同一部件保持原材质。目前只适合整页或整块子树打开：液态面的填色、描边与阴影由 CSS 给出，只要任一祖先是 `liquid` 就命中；边缘折射与按压形变由脚本给出，只认最近一层 `data-material`。在 `liquid` 子树里再写 `standard`，得到的是没有折射与形变、填色却仍是液态的面。用了视觉环境控制器时，经它的 `material` 偏好设置。液态面的光学：可读下限浅 0.48 / 深 0.61 不透明度，8px 模糊，140% 饱和度，墨色细线加 1px 边缘光，Chromium 下边缘折射。

现有的液态部件：FloatButton 触发器与展开的动作、BackTop、MessageFeed / Log 的回到底部、Carousel 的翻页与播放钮和分页条（托在一条液态胶囊上）、ImageViewer 的工具条、计数、翻页与关闭钮，以及 Layout 固定时的顶栏。瞬态浮层、模态、Notification、Card、Table、表单与正文容器不用液态，由门禁 `check-material-scope` 守住。

```html
<html data-material="liquid">
  <!-- 图片、视频、画布这类读不到颜色的区域，由作者声明下层的明暗 -->
  <section data-xh-backdrop="dark" data-xh-backdrop-busy>…</section>
</html>
```

作者只写这一个属性。组件挂载后由 `@xihan-ui/core/visual-environment` 的液态面接管，同一文档的部件共用一套监听，不需要额外安装或调用：

- 按部件下层的计算底色与作者声明选色调：下层亮取浅色调、下层暗取深色调，部件随之成为黑墨或白墨域（相对亮度 0.179 ± 0.04 滞回，内容滚过分界附近不来回闪）。
- 下层均匀且色调已知时换通透档（浅 0.24 / 深 0.34）；下层有文字、渐变、图片、视频、画布或读不到时留在可读下限，标签在任何下层上至少 4.5:1。页面里有被设为 `inert` 的内容（命中栈里没有它们）时同样按读不到处理。
- 滚动、窗口缩放、图片加载完、过渡或动画播完、状态机驱动的平移落定（轮播翻页、看图惯性）时重读下层。
- 细指针移动时 1px 边缘光转向指针；粗指针、无指针与减弱动效下固定左上（RTL 右上）。
- Chromium 内核下距边缘 18px 以内折射下层；其余引擎、尺寸超过 640 × 120 或同一视口超过 3 个时只模糊不折射。

| 专用令牌 | 用途 |
| --- | --- |
| `--xh-material-liquid-tint` | 通透档的着色 |
| `--xh-material-liquid-alpha-clear` / `-alpha-floor` | 通透档与可读下限的不透明度 |
| `--xh-material-liquid-rim-far` | 背光一侧的弱亮边 |
| `--xh-material-liquid-bezel` | 折射带宽度 |

服务端与挂载前输出静态形态：色调随主题，不透明度取可读下限。减少透明、打印时不透明度 1 且无背景滤镜与折射，高对比档不透明度 1，强制色改由系统色表达。

## 直接取用令牌

```ts
// TypeScript 侧带类型的令牌名与取值
import type { TokenName } from "@xihan-ui/tokens";
import { tokens } from "@xihan-ui/tokens";

// 机读产物：令牌名到缺省取值的扁平表，生成 Figma 变量、Tailwind 主题、设计稿标注都可以用
import tokensJson from "@xihan-ui/tokens/tokens.json" with { type: "json" };

const name: TokenName = "--xh-bg-canvas";
tokens[name]; // "var(--xh-color-neutral-0)"
```

`tokens` 与 `tokens.json` 记的是根上的缺省取值（浅色、舒适密度）；某一档的实际值以浏览器里 `getComputedStyle(el).getPropertyValue(name)` 为准。

### 缺省字族

组件不定字体，`font-family` 照常继承宿主。库的缺省无衬线栈收在 `--xh-font-family-sans`（系统界面字体打头，再给苹方、冬青黑、微软雅黑与思源黑体兜中文），只在引入可选入口时落到页面根上：

```ts
import "@xihan-ui/styles/global.css";
```

这份入口不在 `@xihan-ui/styles` 主入口里；规则放在最低的 `xihan.reset` 层、选择器包在 `:where()` 里，宿主自己写的字体照样压得住。代码与等宽数字取 `--xh-font-family-mono`。

## 大型项目建议

- **一个根控制器**：应用入口建一台挂在 `documentElement` 上的控制器，持有 `storageKey` 与 `motionSink`；编辑器、预览区这类局部外观用 `parent` 接成子控制器或 `<xh-config>`，不要在页面里散建几台互不相干的根控制器。
- **服务端首屏**：偏好存在服务端（用户设置表）时，渲染前按它解出八轴、直接写进 `<html>`；自定义品牌用 `brandScaleCss` 随首屏下发。客户端再用同一份偏好建控制器，属性不变、不闪烁。
- **品牌集中注册**：多租户、多品牌的应用在启动时按租户配置调一次 `registerBrand`，之后只切 `brand` 一轴。品牌 id 用稳定的租户标识，不用随机串。
- **令牌只在一处改**：主题层面的改动集中写在一份主题样式表里（见下文），业务组件的样式只引用语义令牌，不写散值；评审时搜 `#` 开头的色值与裸 `px` 就能找出绕开令牌的地方。
- **设计与代码同源**：设计侧的变量从 `tokens.json` 生成，改令牌走一次构建，不在设计工具里另起一份数值。主题在浏览器里调好再落代码可以用[主题设计器](/design/theme-designer)。

## 扩展与二次开发

### 写一套自己的主题

在 `xihan.overrides` 层里改语义令牌的指向，按明暗分块写，皮肤自动跟上：

```css
@layer xihan.overrides {
  :where([data-theme='light']) {
    --xh-bg-canvas: var(--xh-color-neutral-50);
    --xh-shape-control: var(--xh-radius-lg);
  }

  :where([data-theme='dark']) {
    --xh-bg-canvas: var(--xh-color-neutral-950);
  }
}
```

改语义令牌后自己核对对比度：用上文的 `contrastRatio` / `meetsContrast` 写一个小脚本，把文字色与它所在的底色逐对算一遍。不要给 `--xh-ring-*` 焦点环令牌赋值，环色有门禁守着，见[无障碍与键盘规格 · 焦点可见](./a11y#焦点可见)。

### 把偏好同步到服务端

控制器只管浏览器这一侧。要跨设备记住用户的选择，订阅变化并上报，登录后用服务端的那份建控制器：

```ts
const off = visual.subscribe(() => {
  saveUserSettings({ visual: visual.getPreference() });
});
```

`getPreference()` 是用户的意图（可能含 `system`），存它而不是 `getState()`，换一台系统设置不同的设备时仍按「跟随系统」解析。

### 包一个主题切换组件

主题切换按钮只需要读写控制器，不依赖任何组件内部：读 `getPreference().mode` 决定按钮当前显示哪一档，点击时 `setPreference({ mode })`，`subscribe` 里刷新按钮状态。要在 Vue / React 里共享同一台控制器，把它放进应用自己的 provide / context。

## 常见问题

**改了 `--xh-bg-brand`，实心按钮颜色没变？** 实心按钮走语气层（`data-tone='brand'`），从原语梯度取色。换品牌要换整套原语：用预设品牌或 `registerBrand`。

**子元素上写了 `data-brand`，品牌没变？** `data-brand` 要与 `data-theme` 写在同一个元素上，语义令牌才会在那里重新解析。

**深色模式下第一屏闪白？** 控制器在脚本执行时才写属性。服务端或 HTML 模板里先写好 `data-theme`（只跟随系统时写 `data-theme="system"`），或在 `<head>` 里放一段同步脚本读出存储的偏好再写属性。

**`setPreference` 抛 `TypeError`？** 轴名写错，或取值不在该轴的值域里（如 `density: "system"`）。

**`registerBrand` 抛错？** 种子带透明度、品牌 id 不合规（要小写字母开头），或在没有 Document 的环境里调用（服务端改用 `brandScaleCss`）。

## 延伸阅读

- [设计令牌](/concepts/design-tokens)、[主题与皮肤](/concepts/theming)：概念讲解
- [皮肤与样式分层](./styling)：皮肤怎么消费这些令牌
- [全局配置](../runtime/config)：三端怎么把视觉环境挂进组件树
- [设计一册](/design/)：各组令牌的取值、用途与取舍
- [安装与接入](../installation)：令牌与皮肤的引入顺序
- [Design Tokens Community Group](https://www.designtokens.org/)：DTCG 令牌格式
- [MDN：prefers-color-scheme](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@media/prefers-color-scheme)、[MDN：oklch()](https://developer.mozilla.org/zh-CN/docs/Web/CSS/color_value/oklch)
