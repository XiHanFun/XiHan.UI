# 动画层

`@xihan-ui/animations` 提供现成的动效：11 个进场预设、6 个注意预设，外加错开起播、文字拆分与反向播放。零第三方依赖、框架无关，任何框架（或不用框架）都可以直接装来用，三端写法相同。

它建立在[动效原语](/guide/motion)之上：缓动、时长与「减少动态效果」的降级都由那一层统一处理，本层不另开通道。

<XhDemo src="animations/01-presets" />

## 概念

### 两族预设

| 族 | 从哪到哪 | 典型用途 |
| --- | --- | --- |
| 进场 | 从「不在场」（透明、偏移、缩小、模糊）到静息态 | 卡片、列表项、首屏模块出现 |
| 注意 | 从静息态出发，晃一下，回到静息态 | 校验失败时抖一下输入框、新消息时跳一下徽标 |

两族都不保留终值：播完后元素回到皮肤定义的外观，动画不接管静息态，所以可以反复播放。这两族都是**表现性**的动效，不承载信息：系统开启「减少动态效果」时一律不播，元素直接呈现终态。

### 动画是配方，不是类名

很多动画方案是一组 CSS 类名：加上类名就播。本包的一段动画是一份可 JSON 序列化的配方 `MotionSpec`：若干视觉帧加一组时序参数，播放时展开成 [Web Animations API](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Animations_API) 的关键帧交给浏览器。

| 做法 | 适合 | 代价 |
| --- | --- | --- |
| 写 CSS `@keyframes` 加类名 | 固定的、与组件绑在一起的进出场 | 时长、幅度改起来要改样式表；拿不到「播完了」的结果 |
| 配方 + 播放器（本包） | 运行时决定播什么、要等播完再做下一步、要存配置或让用户选 | 依赖 JavaScript；进出场与挂载卸载的时序要自己协调 |

配方是纯数据：可以存进数据库、由界面下拉切换、由用户修改后存回。

### 闪烁的安全上限

快速的明暗交替可能诱发光敏性癫痫。[WCAG 2.3.1](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold.html) 要求任意一秒内闪烁不超过三次。本包在播放入口强制这条：超过的配方直接抛错、不起播。

## 安装

```bash
pnpm add @xihan-ui/animations
```

## 快速开始

播放器接收一个 DOM 元素，所以三端的区别只在于怎么拿到元素：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { createMotionPlayer } from "@xihan-ui/animations";
import { ref } from "vue";

const motion = createMotionPlayer();
const card = ref<HTMLElement>();

function replay() {
  if (card.value)
    void motion.play(card.value, "fade-up");
}
</script>

<template>
  <div ref="card" class="card">
    内容
  </div>
  <button type="button" @click="replay">
    再播一次
  </button>
</template>
```

```tsx [React]
import { createMotionPlayer } from "@xihan-ui/animations";
import { useRef } from "react";

const motion = createMotionPlayer();

export function Card() {
  const card = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={card} className="card">内容</div>
      <button type="button" onClick={() => card.current && motion.play(card.current, "fade-up")}>再播一次</button>
    </>
  );
}
```

```ts [Web Components]
import { createMotionPlayer } from "@xihan-ui/animations";

const motion = createMotionPlayer();
const card = document.querySelector<HTMLElement>("xh-card")!;

await motion.play(card, "fade-up");
```

:::

## 详细用法

### 预设

进场一族：`fade` `fade-up` `fade-down` `fade-start` `fade-end` `zoom-in` `zoom-out` `blur-in` `rise` `drop-in` `spin-in`

注意一族：`shake` `pulse` `bounce` `wobble` `flash` `heartbeat`

`BUILTIN_MOTION_NAMES` 是这份清单，`BuiltinMotionName` 是对应的类型，`motionPresets` 是名字到配方的表。

| 预设 | 形状 | 时长 | 缓动 |
| --- | --- | --- | --- |
| `fade` | 透明度 0 → 1 | 200ms（`--xh-motion-duration-enter`） | `--xh-motion-ease-enter` |
| `fade-up` / `fade-down` | 加上纵向位移 16px，分别自下、自上进入 | 320ms（`--xh-motion-duration-slide`） | `--xh-motion-ease-enter` |
| `fade-start` / `fade-end` | 横向位移 16px，从行首、行尾进入；标了 `logical`，RTL 下自动取反 | 320ms | `--xh-motion-ease-enter` |
| `zoom-in` / `zoom-out` | 从 0.94 放大、从 1.06 缩小到原尺寸 | 320ms | `--xh-motion-ease-enter` |
| `blur-in` | 从 8px 模糊变清晰 | 320ms | `--xh-motion-ease-enter` |
| `rise` / `drop-in` | 位移 24px 加轻微缩放，自下升起、自上落下 | 520ms（slide 加 enter） | `--xh-motion-ease-emphasis` |
| `spin-in` | 从 −12° 转正并放大 | 520ms | `--xh-motion-ease-emphasis` |
| `shake` | 横向 −8、8、−6、6、−3、3px 逐渐收住 | 640ms（`--xh-motion-duration-attention`） | 线性 |
| `pulse` | 放大到 1.06 再回来 | 640ms | 标准 |
| `bounce` | 向上跳 12px、再跳 6px，每段自带缓动 | 640ms | 逐帧 |
| `wobble` | 左右摇 4°、3° | 640ms | 标准 |
| `flash` | 透明度 1、0、1、0、1 | 640ms | 线性 |
| `heartbeat` | 放大到 1.12、再到 1.08，像两下心跳 | 640ms | 标准 |

位移取自[动效令牌](/design/motion)的距离档（`--xh-motion-distance-lg` 为 16px，`rise` 一族是它的 1.5 倍；注意一族以 `--xh-motion-distance-md` 为准），由 `@xihan-ui/motion` 的语义常量传过来。缩放、旋转与模糊的幅度是各预设自身的形状，不对应令牌。核心组件不使用注意一族：校验失败用颜色、图标与文字表达，是否抖动由应用决定。

### 配方的字段

```ts
import type { MotionSpec } from "@xihan-ui/animations";

const riseUp: MotionSpec = {
  frames: [
    { opacity: 0, y: 24, scale: 0.98 },
    { opacity: 1, y: 0, scale: 1 },
  ],
  duration: 420,
  easing: "emphasized",
};
```

| 位置 | 字段 | 说明 |
| --- | --- | --- |
| 帧 `MotionFrame` | `opacity` | 0~1 |
| | `x` / `y` | 位移；数字按 px，字符串原样透传（`"100%"`） |
| | `scale` | 缩放，1 为原尺寸 |
| | `rotate` | 旋转角度（度） |
| | `blur` | 模糊半径（px） |
| | `offset` | 本帧在整段里的位置 0~1；都省略时按帧序等分 |
| | `easing` | 本帧到下一帧的缓动 |
| 配方 `MotionSpec` | `frames` | 帧列表 |
| | `duration` | 毫秒，省略为 320（`DEFAULT_DURATION`） |
| | `easing` | 整段缓动，命名缓动或任意 CSS 缓动函数，省略为 `standard` |
| | `delay` | 起播延迟（毫秒） |
| | `fill` | `none`（缺省）、`forwards`、`backwards`、`both`、`auto` |
| | `iterations` | 播放次数，省略为 1，可以是 `Infinity` |
| | `direction` | `normal`、`reverse`、`alternate`、`alternate-reverse` |
| | `logical` | 为真时横向位移跟随书写方向，RTL 下 `x` 取反 |

省略的字段表示这一帧不参与该属性的插值。

#### 校验

播放器在入口用 `validateMotionSpec` 校验「配方合上本次选项与时长系数之后」的结果，不合法时同步抛错（`RangeError`，缓动不合法是 `TypeError`）、不起播，也不做钳制或补值：

- 帧数 1~60（`MAX_FRAMES`）；时长与延迟 0~60000ms（`MAX_DURATION`）；有限的播放次数不超过 1000（`MAX_ITERATIONS`）。
- `opacity` 在 0~1，`scale` 与 `blur` 不为负，位移与旋转是有限数，`offset` 在 0~1 且按帧序不减。
- 整段与逐帧缓动必须是命名缓动或合法的 CSS 缓动函数，由动效原语的 `resolveEasing` 判定，见[动效](/guide/motion)。
- 闪烁：任意一秒内明暗交替不得超过三次（`MAX_FLASHES_PER_SECOND`）。按不透明度计算，同一方向连续变化满 0.1 算一次起落，一明一暗算一次闪烁；连播时上一遍末帧跳回下一遍首帧也算一次变化。`peakFlashesPerSecond(spec)` 返回一份配方任意一秒内最多闪几次：`flash` 预设本身是 2，无限循环时是 3，刚好在上限上。

```ts
import { validateMotionSpec } from "@xihan-ui/animations";

try {
  validateMotionSpec(userSpec); // 存用户配方之前先校验
}
catch (error) {
  showError((error as Error).message); // 「任意一秒内闪烁 4 次，超过 3 次的上限……」
}
```

#### 展开为关键帧

`toKeyframes(spec, element?)` 把配方展开成浏览器能吃的 `Keyframe[]`：位移合成 `translate`，旋转加 `deg`，模糊写成 `filter: blur()`，命名缓动换成 CSS 曲线；传了元素且配方是 `logical` 时，按元素的书写方向翻转横向位移。

有一条规则：某个属性只要有一帧声明过，其余帧就补上它的中性值（透明度 1、位移 0、缩放 1、旋转 0、模糊 0）。只在中间帧出现的属性，浏览器会用元素当前的计算值做端点，而这个值随皮肤变化，同一份配方在不同皮肤下就成了不同的动画。

```ts
import { toKeyframes } from "@xihan-ui/animations";

toKeyframes({ frames: [{ opacity: 0, y: 16 }, { opacity: 1, y: 0 }, { scale: 1.1 }], easing: "enter" });
// [
//   { opacity: "0", translate: "0px 16px", scale: "1" },
//   { opacity: "1", translate: "0px 0px", scale: "1", easing: "cubic-bezier(0, 0, 0.2, 1)" },
//   { opacity: "1", translate: "0px 0px", scale: "1.1" },
// ]
```

### 播放器

<AnimationsPlayDiagram caption="play 先取配方、合并选项并校验，开关关着就直接结算；否则打断同一元素上的上一段，展开关键帧交给动效原语播放" />

```ts
import { createMotionPlayer } from "@xihan-ui/animations";

const motion = createMotionPlayer({
  enabled: true, // 接用户偏好，别替用户决定
  speed: 1, // 全局时长系数，越大越慢
  presets: myPresets, // 省略时用内置预设
});
```

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `presets` | `motionPresets` | 预设表，**整张替换**；要在内置基础上加，写 `{ ...motionPresets, mine }` |
| `enabled` | `true` | 开关 |
| `speed` | 1 | 全局时长系数，只乘时长、不乘延迟；必须在 (0, 100] 之间，否则抛 `RangeError` |

| 方法 | 说明 |
| --- | --- |
| `play(target, nameOrSpec, options?)` | 播一段，返回 `Promise<"finished" \| "cancelled">`。`options` 可以覆盖 `duration`、`easing`、`delay`、`fill`、`iterations`、`direction` |
| `playAll(targets, nameOrSpec, options?)` | 错开地播一组，见下文 |
| `cancel(target?)` | 打断一个元素上的动画；不传则打断全部 |
| `setEnabled(enabled)` / `isEnabled()` | 开关；关掉时打断正在播的全部动画 |
| `setPresets(presets)` | 整张替换预设表 |

几条行为：

- 同一元素上再播会先打断上一段：两段同时写同一批属性，后一段会从被改过的中间态起步。被打断的那一段以 `"cancelled"` 结算，不抛异常。
- 开关关着时照样校验（配方的错不随开关藏起来），然后直接以 `"finished"` 结算。
- 播放预设表里没有的名字不播、不抛异常，只产出一条诊断警告（见[诊断通道](/guide/diagnostics)），并以 `"finished"` 结算。
- 「减少动态效果」生效时由动效原语兜住：不起动画，按 `fill` 决定是否把末帧样式落到元素上，立即以 `"finished"` 结算。

```ts
await motion.play(card, "fade-up");
motion.play(input, "shake"); // 校验未通过时抖一下
motion.play(el, { frames: [{ opacity: 0 }, { opacity: 1 }], duration: 500 }); // 直接传配方
motion.play(badge, "pulse", { iterations: 3 }); // 覆盖次数
```

### 错开起播

<XhDemo src="animations/02-stagger" />

```ts
await motion.playAll(list.children, "rise", { stagger: 40, from: "center" });
```

`playAll` 的第三个参数在 `play` 的选项之外多两项：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `stagger` | 40（`--xh-motion-stagger-step`） | 相邻两个目标的起播间隔（毫秒），0~60000，越界抛 `RangeError` |
| `from` | `"first"` | `first` 从头、`last` 从尾、`center` 从中间向两侧铺开 |

`delay` 在这里是基础延迟，每个目标再加上「排第几 × 间隔」。目标为空时立即以 `"finished"` 结算；任意一个被打断，整体以 `"cancelled"` 结算。

### 文字拆分

`splitText(element, options?)` 把一段文字拆成逐字或逐词的行内块，正好是 `playAll` 需要的一组元素：

```ts
import { createMotionPlayer, splitText } from "@xihan-ui/animations";

const motion = createMotionPlayer();
const { parts, restore } = splitText(title, { by: "char" });
await motion.playAll(parts, "fade-up", { stagger: 30 });
restore();
```

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `by` | `"char"` | `char` 逐字，`word` 按空白分词 |
| `className` | 无 | 每一段套上的类名 |

返回 `{ parts, restore }`。按码点切分，不会把 emoji 拆成两半；空白原样保留为文本节点，换行照常。每一段是 `display: inline-block` 的 `span`：纯行内元素不受 `translate` 与 `scale` 影响。文字为空时什么都不做，返回空的 `parts`。`restore()` 还原原来的子节点与 `aria-label`，可以重复调用。

::: warning 无障碍
原文会写进容器的 `aria-label`，拆出的每一段标记 `aria-hidden`：逐字的 `span` 会让一些读屏软件一个字一个字地念。

所以容器的角色必须支持命名（标题、按钮、链接等）。套在没有角色的 `div` 上时，读屏可能读不到这段文字，这时要另外提供可访问的文本。播完记得 `restore()`。命名规则见 [WAI-ARIA 创作实践：可访问名称](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/)。
:::

### 反向播放

`reverseSpec(spec)` 把一份进场配方翻转成退场配方：帧序反转、`offset` 镜像。逐帧缓动会被丢掉：它描述的是本帧到下一帧的过渡，翻转之后这个区间的归属变了。

```ts
import { motionPresets, reverseSpec } from "@xihan-ui/animations";

await motion.play(el, reverseSpec(motionPresets["fade-up"]), { fill: "forwards" });
el.hidden = true;
```

弹窗这类会挂载、卸载的进出场不用它：那需要在卸载前播完动画，应该用[行为原语](/guide/behavior)的进出场时序，动画本身交给 CSS `@keyframes`。这里的退场适合元素常驻、只是要隐藏的场景；退场要停在终态时记得给 `fill: "forwards"`。

### 进入视口后播放

观察不是动画，不收在本包里。用浏览器的 [IntersectionObserver](https://developer.mozilla.org/zh-CN/docs/Web/API/IntersectionObserver) 观察，进入时调 `play`：

```ts
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting)
      continue;
    observer.unobserve(entry.target);
    void motion.play(entry.target as HTMLElement, "rise");
  }
});
document.querySelectorAll<HTMLElement>(".reveal").forEach(el => observer.observe(el));
```

## 进阶与大型项目建议

- **一个应用一只播放器**。在入口建好，接上用户的「动画」偏好（`enabled`）与「速度」偏好（`speed`），从统一的模块导出；不要在组件里各建一只，开关就管不全了。
- **动画名做成契约**。业务代码写预设名，具体形状放在预设表里统一管理；品牌需要不同的手感时只换表。
- **自定义预设先校验**。从后台配置或用户输入来的配方，存之前跑一遍 `validateMotionSpec`，不要等到播放时才抛错。
- **别让动画承载信息**。系统开启「减少动态效果」时它们不会播，状态变化必须同时有颜色、图标或文字。
- **长列表少用错开**。几百项一起 `playAll` 会让最后一项等很久才出现；只对首屏可见的十几项错开，其余直接显示。
- **服务端渲染**。播放器只在浏览器里有意义：在 `onMounted`、`useEffect` 或元素连接之后再播。服务端输出的初始样式就是终态，动画失败或被关时页面依然正确。

## 扩展与二次开发

### 加自己的预设

```ts
import type { MotionSpec } from "@xihan-ui/animations";
import { createMotionPlayer, motionPresets } from "@xihan-ui/animations";

const swing: MotionSpec = {
  frames: [{ rotate: 0 }, { rotate: 10 }, { rotate: -8 }, { rotate: 4 }, { rotate: 0 }],
  duration: 640,
  easing: "standard",
};

export const motion = createMotionPlayer({ presets: { ...motionPresets, swing } });

motion.play(bell, "swing");
```

### 做动画编辑器

配方的字段都是简单数值，适合做成表单：编辑时实时 `validateMotionSpec` 给出错误提示，预览时直接 `play(el, spec)`，保存 JSON。`peakFlashesPerSecond` 可以在界面上提前提示闪烁风险。

### 包一层框架写法

播放器只认元素，包装很薄。比如 Vue 里做一个指令，在元素挂载时播一段进场：

```ts
import type { Directive } from "vue";
import { motion } from "./motion"; // 应用里统一导出的播放器

export const vEnter: Directive<HTMLElement, string | undefined> = {
  mounted(el, binding) {
    void motion.play(el, binding.value ?? "fade-up");
  },
  unmounted(el) {
    motion.cancel(el);
  },
};
```

React 里同理，在 `useEffect` 里对 `ref.current` 调 `play`，清理时 `cancel`。

## 常见问题

**调用了 `play` 却什么都没动？**
依次检查：播放器 `isEnabled()` 是否为 `true`；系统或容器上是否开启了「减少动态效果」（见[动效](/guide/motion)）；预设名是否拼错（看诊断警告）；元素是不是纯行内元素（`translate` 与 `scale` 对它无效）。

**动画播完元素跳回原样了？**
这是设计：缺省 `fill` 为 `none`，动画不接管静息态。要停在终态就传 `fill: "forwards"`，或者在 `await` 之后自己设置样式。

**为什么我的配方抛了闪烁的错？**
透明度在一秒内起落太多次了。拉长时长、减少明暗起落或减少播放次数。

**`speed` 设成 2 是变快了吗？**
是变慢：它是时长系数，时长乘以它。

## 延伸阅读

- [动效](/guide/motion)：缓动、时长、减少动态效果的判定
- [动效令牌](/design/motion)：时长、距离与曲线的设计依据
- [行为原语](/guide/behavior)：进出场时序
- [声音层](/guide/sound)：同样是「配方 + 预设 + 播放器」，换成听觉
- [MDN：Web Animations API](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Animations_API)
- [MDN：prefers-reduced-motion](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@media/prefers-reduced-motion)
- [WCAG 2.1 理解文档：三次闪烁或低于阈值](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold.html)
