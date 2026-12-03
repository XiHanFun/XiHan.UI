来源：https://ui.docs.xihanfun.com/guide/motion

# 动效原语

`@xihan-ui/motion` 是动效的基础层：缓动曲线与时长常量、不持有计时器的纯补间、逐帧循环、减弱动效偏好、手势跟手与松手的换算，以及解析解弹簧与 Web Animations 的薄封装。零第三方依赖，`import` 无副作用，SSR 安全。

安装任意一个适配器即自动获得它：`headless` 的数字动画与倒计时、`core` 的缓动表都从这里取值。需要自行编写动画时，它也可以单独安装。

## 概念

动效在这套库里分三层：皮肤里的 CSS 过渡与关键帧负责绝大多数视觉变化，时长与曲线来自 `--xh-motion-*` 令牌；本包给 JS 侧同一份数值与少数只有 JS 能做的事（跟手、弹簧、数字滚动）；何时可以把节点从 DOM 移除由 core 的 presence 管（见下文[进出场](#进出场)）。三层共用一个减弱动效开关：容器上写一次 `data-motion="reduce"`，CSS 与 JS 一起停。

| 取舍 | 内容 |
| --- | --- |
| 好处 | 曲线与时长只有一个真源，JS 动画与同一元素上的 CSS 过渡不会各走各的 |
| 好处 | 弹簧是闭式解：可任意采样、可烘焙成 CSS `linear()`，不必每帧回主线程 |
| 代价 | 数值动画的推进要调用方逐帧驱动，补间本身不持有计时器 |
| 代价 | 读令牌依赖计算样式，样式没加载时只能退回同值常量 |

## 缓动

CSS 侧的字符串与 JS 侧的采样函数在这里是同一份来源；取值的真源是令牌层（`@xihan-ui/tokens` 的原语 `ease.*`、`duration.*` 与语义层 `--xh-motion-*`）。门禁 `check-motion-source` 双向比对：令牌里的每条曲线与时长在这里都有同值常量，这里多出的名字须登记理由。

```ts
import { cubicBezier, easing, resolveEasing } from "@xihan-ui/motion";

easing.easeOut; // 'cubic-bezier(0, 0, 0.2, 1)'

// 名字、CSS 缓动函数、函数三种写法统一成函数
resolveEasing("easeOut")(0.5); // 0.839…
resolveEasing("cubic-bezier(0.4, 0, 0.2, 1)")(0.5); // 0.776…
resolveEasing("steps(4)")(0.3); // 0.25
resolveEasing(t => t * t)(0.5); // 0.25
cubicBezier(0.25, 0.1, 0.25, 1)(0.5); // 0.802…
```

| 命名缓动 | 值 | 用途 |
| --- | --- | --- |
| `linear` | `linear` | CSS 关键字 |
| `standard` | `cubic-bezier(0.2, 0, 0, 1)` | 屏内连续移动 |
| `emphasized` | `cubic-bezier(0.3, 0, 0, 1)` | 表现性进场，即语义缓动 `emphasis`；`@xihan-ui/animations` 的上浮、落入、旋入用它 |
| `easeIn` | `cubic-bezier(0.4, 0, 1, 1)` | 离场 |
| `easeOut` | `cubic-bezier(0, 0, 0.2, 1)` | 进场 |
| `outStrong` | `cubic-bezier(0.23, 1, 0.32, 1)` | 强进场、释放 |
| `outFluid` | `cubic-bezier(0.32, 0.72, 0, 1)` | 整幅滑入 |
| `easeInOut` | `cubic-bezier(0.4, 0, 0.2, 1)` | 往返、展开收起 |
| `outBack` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 落定时略过头 |
| `sineInOut` | `cubic-bezier(0.37, 0, 0.63, 1)` | 呼吸类循环 |

`resolveEasing(value)` 接受名字、CSS 缓动串、函数或 `undefined`（返回线性）。字符串先查命名缓动，查不到再按 CSS 缓动函数的语法解释：`linear`、`ease` / `ease-in` / `ease-out` / `ease-in-out`、`step-start` / `step-end`、`cubic-bezier()`、`steps()`、`linear()`，取值与浏览器一致，所以 `readMotion` 读到样式里改写成任何合法缓动都能换成函数。CSS 关键字 `ease-out` 与命名缓动 `easeOut` 是两条曲线：在 0.5 处前者约 0.685，后者约 0.839。认不出的写法抛 `TypeError`，消息里列出可用写法：写法可能来自 DOM 特性或后端配置，拼错的名字（如 `easeout`）若悄悄按匀速播放，比报错更难察觉。`cubicBezier` 用牛顿迭代反解参数，导数过小时退回二分。

`linear()` 串按 CSS 规则插值，带百分比的停靠点也认：`linear(0, 0.25, 1)` 在 0.25 处是 0.125，`linear(0, 0.25 75%, 1)` 在 0.5 处约 0.167。

## 时长与语义令牌

三档时长（毫秒）：`durations.fast` 150、`durations.normal` 200、`durations.slow` 320：换色取 fast、几何取 normal，slow 只给整幅位移。`animate()` 默认取 `durations.normal`，`@xihan-ui/animations` 的动效配方省略时长时取 320ms（`--xh-motion-duration-slide`）。语义层在此之上定义统一点击触感：按下走 `--xh-motion-duration-press`（150ms）与 `--xh-motion-ease-press`，释放走 `--xh-motion-duration-release`（200ms）与 `--xh-motion-ease-release`，见[动效 · 按压触感](/design/motion#按压触感)。

语义令牌的同值常量：

| 常量 | 键 | 对应令牌 |
| --- | --- | --- |
| `motionDurations` | `micro`、`enter`、`exit`、`move`、`expand`、`collapse`、`slide`、`nudge`、`press`、`release`、`attention`、`glint`、`reveal`、`morph` | `--xh-motion-duration-<键>`（毫秒） |
| `motionEasings` | `continuous`、`loop`、`enter`、`enter-strong`、`exit`、`slide`、`sweep`、`disclosure`、`press`、`release`、`settle`、`breathe`、`emphasis` | `--xh-motion-ease-<键>`（CSS 写法） |
| `motionDistances` | `sm` 4、`md` 8、`lg` 16 | 语义位移（px），减弱动效下令牌归零 |
| `motionStaggerStep` | 40 | 错开步长（ms），即 `durations.normal / 5` |

减弱动效下，换色与出现的淡变（`micro`、`enter`、`exit`）不算运动，保留 150ms；其余各项降到 1ms。

## 从元素读取令牌

JS 动画与同一元素上的 CSS 过渡保持同步时，不要写死毫秒，从元素读取语义令牌：

```ts
import { readMotion, tweenValueAt } from "@xihan-ui/motion";

const motion = readMotion(el);
const spec = {
  from: 0,
  to: 1,
  duration: motion.duration("move"), // --xh-motion-duration-move 的实际取值（毫秒）
  easing: motion.easing("continuous"), // --xh-motion-ease-continuous 的采样函数
};
```

| `readMotion(el)` 的成员 | 返回 |
| --- | --- |
| `duration(name)` | 语义时长，毫秒 |
| `easing(name)` | 语义缓动的采样函数 |
| `easingCss(name)` | 语义缓动的 CSS 写法，直接交给 Web Animations 的 `easing`；读不到令牌时退回同名常量 |

计算样式里已经算进作者对组件槽的覆盖、容器上的 `data-motion` 与系统的减弱动效偏好，减弱动效下几何类时长读到的就是 1ms。读不到时（服务端、未加载样式的测试环境）取与令牌同值的常量 `motionDurations` / `motionEasings`，按元素判断为减弱时取减弱档的时长。每次调用读一次计算样式，在动画开始前调用即可。

`parseCssTime(raw)` 是它用的时长解析：`'200ms'` → 200、`'0.32s'` → 320、`'.5s'` → 500，空串与其他写法返回 `null`。

`toLinearEasing(fn, samples = 24)` 把任意缓动函数采样为 CSS `linear()` 串，用于把只有 JS 能计算的曲线交回 CSS：

```ts
import { toLinearEasing } from "@xihan-ui/motion";

toLinearEasing(t => t ** 2, 5); // 'linear(0, 0.0625, 0.25, 0.5625, 1)'
```

## 弹簧

弹簧使用解析解，不是逐帧数值积分。给定质量、刚度、阻尼，任意时刻的位移可以 O(1) 直接计算，因此它可以被任意采样、可以离线烘焙为 `linear()` 串交给 CSS，不需要每帧回主线程写样式。

```vue
<script setup lang="ts">
import { animate, createSpring, springToLinearEasing } from "@xihan-ui/motion";
import {
  XhButton,
  XhSliderControl,
  XhSliderLabel,
  XhSliderRange,
  XhSliderRoot,
  XhSliderThumb,
  XhSliderTrack,
} from "@xihan-ui/vue";
import { computed, onBeforeUnmount, ref, useTemplateRef } from "vue";

// 滑块的值恒为数组，单滑块只有一项
const duration = ref<[number]>([0.5]);
const bounce = ref<[number]>([0.3]);

const solver = computed(() => createSpring({ duration: duration.value[0], bounce: bounce.value[0] }));

// 曲线画在 0..1 的归一化坐标里，y 轴翻过来让 1 在上方
const path = computed(() => {
  const spring = solver.value;
  const seconds = spring.durationMs / 1000;
  const points: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const value = spring(t * seconds);
    points.push(`${(t * 280).toFixed(1)},${(110 - value * 80).toFixed(1)}`);
  }
  return `M ${points.join(" L ")}`;
});

const box = useTemplateRef<HTMLElement>("box");
let handle: { cancel: () => void } | null = null;

function play() {
  const el = box.value;
  if (!el)
    return;
  handle?.cancel();
  const spring = solver.value;
  // 走到轨道另一头：轨道宽减去方块宽与两侧内距
  const distance = el.parentElement!.clientWidth - el.offsetWidth - 2 * el.offsetLeft;
  handle = animate(
    el,
    [{ translate: "0 0" }, { translate: `${distance}px 0` }],
    { duration: spring.durationMs, easing: springToLinearEasing(spring, 48), fill: "forwards" },
  );
}

onBeforeUnmount(() => handle?.cancel());
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: var(--xh-space-4); width: 100%">
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-5)">
      <XhSliderRoot
        :value="duration"
        :min="0.15"
        :max="1.2"
        :step="0.05"
        style="inline-size: var(--xh-control-w)"
        @update:value="duration = $event as [number]"
      >
        <XhSliderLabel>时长 {{ duration[0].toFixed(2) }}s</XhSliderLabel>
        <XhSliderControl>
          <XhSliderTrack>
            <XhSliderRange />
          </XhSliderTrack>
          <XhSliderThumb />
        </XhSliderControl>
      </XhSliderRoot>
      <XhSliderRoot
        :value="bounce"
        :min="-0.8"
        :max="0.8"
        :step="0.05"
        style="inline-size: var(--xh-control-w)"
        @update:value="bounce = $event as [number]"
      >
        <XhSliderLabel>弹性 {{ bounce[0].toFixed(2) }}</XhSliderLabel>
        <XhSliderControl>
          <XhSliderTrack>
            <XhSliderRange />
          </XhSliderTrack>
          <XhSliderThumb />
        </XhSliderControl>
      </XhSliderRoot>
    </div>

    <svg viewBox="0 0 280 120" style="width: 100%; height: 120px">
      <line x1="0" y1="30" x2="280" y2="30" stroke="var(--xh-border-subtle)" stroke-dasharray="4 4" />
      <line x1="0" y1="110" x2="280" y2="110" stroke="var(--xh-border-subtle)" />
      <path :d="path" fill="none" stroke="var(--xh-fg-brand)" stroke-width="2" />
    </svg>

    <div style="display: flex; align-items: center; gap: var(--xh-space-3)">
      <XhButton variant="outline" @click="play">播一次</XhButton>
      <div
        style="
          position: relative;
          flex: 1;
          height: calc(var(--xh-space-8) + 2 * var(--xh-space-1));
          border: var(--xh-stroke-thin) dashed var(--xh-border-default);
          border-radius: var(--xh-shape-surface);
        "
      >
        <div
          ref="box"
          style="
            position: absolute;
            top: var(--xh-space-1);
            left: var(--xh-space-1);
            width: var(--xh-space-8);
            height: var(--xh-space-8);
            border-radius: var(--xh-shape-control);
            background: var(--xh-bg-brand);
          "
        />
      </div>
    </div>
  </div>

  <p data-demo-output>
    阻尼比 {{ solver.dampingRatio.toFixed(3) }} · 沉降 {{ Math.round(solver.durationMs) }}ms · 过冲
    {{ (solver.overshoot * 100).toFixed(1) }}%
  </p>
</template>
```

```tsx
import type { ReactNode } from "react";
import { animate, createSpring, springToLinearEasing } from "@xihan-ui/motion";
import {
  XhButton,
  XhSliderControl,
  XhSliderLabel,
  XhSliderRange,
  XhSliderRoot,
  XhSliderThumb,
  XhSliderTrack,
} from "@xihan-ui/react";
import { useEffect, useMemo, useRef, useState } from "react";

export default function Demo(): ReactNode {
  // 滑块的值恒为数组，单滑块只有一项
  const [duration, setDuration] = useState<[number]>([0.5]);
  const [bounce, setBounce] = useState<[number]>([0.3]);

  const solver = useMemo(() => createSpring({ duration: duration[0], bounce: bounce[0] }), [duration, bounce]);

  // 曲线画在 0..1 的归一化坐标里，y 轴翻过来让 1 在上方
  const path = useMemo(() => {
    const seconds = solver.durationMs / 1000;
    const points: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const value = solver(t * seconds);
      points.push(`${(t * 280).toFixed(1)},${(110 - value * 80).toFixed(1)}`);
    }
    return `M ${points.join(" L ")}`;
  }, [solver]);

  const box = useRef<HTMLDivElement>(null);
  const handle = useRef<{ cancel: () => void } | null>(null);

  useEffect(() => () => handle.current?.cancel(), []);

  function play(): void {
    const el = box.current;
    if (!el) {
      return;
    }
    handle.current?.cancel();
    // 走到轨道另一头：轨道宽减去方块宽与两侧内距
    const distance = el.parentElement!.clientWidth - el.offsetWidth - 2 * el.offsetLeft;
    handle.current = animate(
      el,
      [{ translate: "0 0" }, { translate: `${distance}px 0` }],
      { duration: solver.durationMs, easing: springToLinearEasing(solver, 48), fill: "forwards" },
    );
  }

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-4)", width: "100%" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--xh-space-5)" }}>
          <XhSliderRoot
            value={duration}
            onValueChange={details => setDuration(details.value as [number])}
            min={0.15}
            max={1.2}
            step={0.05}
            style={{ inlineSize: "var(--xh-control-w)" }}
          >
            <XhSliderLabel>{`时长 ${duration[0].toFixed(2)}s`}</XhSliderLabel>
            <XhSliderControl>
              <XhSliderTrack>
                <XhSliderRange />
              </XhSliderTrack>
              <XhSliderThumb />
            </XhSliderControl>
          </XhSliderRoot>
          <XhSliderRoot
            value={bounce}
            onValueChange={details => setBounce(details.value as [number])}
            min={-0.8}
            max={0.8}
            step={0.05}
            style={{ inlineSize: "var(--xh-control-w)" }}
          >
            <XhSliderLabel>{`弹性 ${bounce[0].toFixed(2)}`}</XhSliderLabel>
            <XhSliderControl>
              <XhSliderTrack>
                <XhSliderRange />
              </XhSliderTrack>
              <XhSliderThumb />
            </XhSliderControl>
          </XhSliderRoot>
        </div>

        <svg viewBox="0 0 280 120" style={{ width: "100%", height: "120px" }}>
          <line x1="0" y1="30" x2="280" y2="30" stroke="var(--xh-border-subtle)" strokeDasharray="4 4" />
          <line x1="0" y1="110" x2="280" y2="110" stroke="var(--xh-border-subtle)" />
          <path d={path} fill="none" stroke="var(--xh-fg-brand)" strokeWidth="2" />
        </svg>

        <div style={{ display: "flex", alignItems: "center", gap: "var(--xh-space-3)" }}>
          <XhButton variant="outline" onClick={play}>播一次</XhButton>
          <div
            style={{
              position: "relative",
              flex: 1,
              height: "calc(var(--xh-space-8) + 2 * var(--xh-space-1))",
              border: "var(--xh-stroke-thin) dashed var(--xh-border-default)",
              borderRadius: "var(--xh-shape-surface)",
            }}
          >
            <div
              ref={box}
              style={{
                position: "absolute",
                top: "var(--xh-space-1)",
                left: "var(--xh-space-1)",
                width: "var(--xh-space-8)",
                height: "var(--xh-space-8)",
                borderRadius: "var(--xh-shape-control)",
                background: "var(--xh-bg-brand)",
              }}
            />
          </div>
        </div>
      </div>

      <p data-demo-output>
        {`阻尼比 ${solver.dampingRatio.toFixed(3)} · 沉降 ${Math.round(solver.durationMs)}ms · 过冲 ${(solver.overshoot * 100).toFixed(1)}%`}
      </p>
    </>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: var(--xh-space-4); width: 100%">
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-5)">
    <xh-slider id="motion-spring-duration" default-value="0.5" min="0.15" max="1.2" step="0.05">
      <div data-xh-part="root" style="inline-size: var(--xh-control-w)">
        <label data-xh-part="label">时长 <span id="motion-spring-duration-text">0.50</span>s</label>
        <div data-xh-part="control">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
    <xh-slider id="motion-spring-bounce" default-value="0.3" min="-0.8" max="0.8" step="0.05">
      <div data-xh-part="root" style="inline-size: var(--xh-control-w)">
        <label data-xh-part="label">弹性 <span id="motion-spring-bounce-text">0.30</span></label>
        <div data-xh-part="control">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
  </div>

  <svg viewBox="0 0 280 120" style="width: 100%; height: 120px">
    <line x1="0" y1="30" x2="280" y2="30" stroke="var(--xh-border-subtle)" stroke-dasharray="4 4" />
    <line x1="0" y1="110" x2="280" y2="110" stroke="var(--xh-border-subtle)" />
    <path id="motion-spring-curve" fill="none" stroke="var(--xh-fg-brand)" stroke-width="2" />
  </svg>

  <div style="display: flex; align-items: center; gap: var(--xh-space-3)">
    <xh-button id="motion-spring-play" variant="outline">
      <button data-xh-part="root">播一次</button>
    </xh-button>
    <div
      style="
        position: relative;
        flex: 1;
        height: calc(var(--xh-space-8) + 2 * var(--xh-space-1));
        border: var(--xh-stroke-thin) dashed var(--xh-border-default);
        border-radius: var(--xh-shape-surface);
      "
    >
      <div
        id="motion-spring-box"
        style="
          position: absolute;
          top: var(--xh-space-1);
          left: var(--xh-space-1);
          width: var(--xh-space-8);
          height: var(--xh-space-8);
          border-radius: var(--xh-shape-control);
          background: var(--xh-bg-brand);
        "
      ></div>
    </div>
  </div>
</div>

<p id="motion-spring-stats" data-demo-output></p>

<script type="module">
  import { animate, createSpring, springToLinearEasing } from "@xihan-ui/motion";

  const box = document.getElementById("motion-spring-box");

  // 滑块的值恒为数组，单滑块只有一项；非受控，报上来的新值记在这里
  let duration = 0.5;
  let bounce = 0.3;
  let solver;
  let handle = null;

  // 滑块一动就按新参数重解：读数、曲线与下一次播放用的是同一个解
  function solve() {
    solver = createSpring({ duration, bounce });
    document.getElementById("motion-spring-duration-text").textContent = duration.toFixed(2);
    document.getElementById("motion-spring-bounce-text").textContent = bounce.toFixed(2);
    document.getElementById("motion-spring-stats").textContent
      = `阻尼比 ${solver.dampingRatio.toFixed(3)} · 沉降 ${Math.round(solver.durationMs)}ms · 过冲 ${(solver.overshoot * 100).toFixed(1)}%`;

    // 曲线画在 0..1 的归一化坐标里，y 轴翻过来让 1 在上方
    const seconds = solver.durationMs / 1000;
    const points = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const value = solver(t * seconds);
      points.push(`${(t * 280).toFixed(1)},${(110 - value * 80).toFixed(1)}`);
    }
    document.getElementById("motion-spring-curve").setAttribute("d", `M ${points.join(" L ")}`);
  }

  document.getElementById("motion-spring-duration").addEventListener("value-change", (event) => {
    duration = event.detail.value[0];
    solve();
  });
  document.getElementById("motion-spring-bounce").addEventListener("value-change", (event) => {
    bounce = event.detail.value[0];
    solve();
  });
  solve();

  document.getElementById("motion-spring-play").addEventListener("click", () => {
    handle?.cancel();
    // 走到轨道另一头：轨道宽减去方块宽与两侧内距
    const distance = box.parentElement.clientWidth - box.offsetWidth - 2 * box.offsetLeft;
    handle = animate(
      box,
      [{ translate: "0 0" }, { translate: `${distance}px 0` }],
      { duration: solver.durationMs, easing: springToLinearEasing(solver, 48), fill: "forwards" },
    );
  });
</script>
```

`createSpring(spec, initialVelocity = 0)` 接受物理参数、感知参数或预设名，返回一个求解函数。直接给物理参数：

```ts
import { createSpring } from "@xihan-ui/motion";

const spring = createSpring({ stiffness: 380, damping: 30, mass: 1 });
spring(0.1); // 0.674…：0.1 秒时的归一化位移，0 起 1 止，欠阻尼时可越过 1
spring.durationMs; // 490.4…：沉降到静止阈值要多久
spring.dampingRatio; // 0.769…：<1 欠阻尼、=1 临界阻尼、>1 过阻尼
spring.overshoot; // 0.0227…：最大过冲量，不过冲为 0
```

「沉降」指与终点的距离与速度都落到 0.001 以内，最长按 10 秒截断。`initialVelocity` 是起步速度（归一化位移每秒），给了它，同一时刻走得更远：`smooth` 在 0.05 秒时无初速度约 0.228，初速度 5 时约 0.342。参数不合法时不抛错：刚度不是正的有限数时得到一步到位的求解器（`t > 0` 即为 1，`durationMs` 为 0），阻尼按 0、质量按 1 处理，认不出的预设名按 `smooth`。

感知参数更易调整，只描述时长与弹性，`springFromPerceptual` 把它换成物理参数：

| `createSpring({ duration: 0.4, bounce })` | 刚度 / 阻尼 | 阻尼比 | 超调 | 落定 |
| --- | --- | --- | ---: | ---: |
| `bounce: 0.3` | 246.7 / 22.0 | 0.7 | 4.6% | 约 659ms |
| `bounce: 0` | 246.7 / 31.4 | 1（临界，全程单调） | 0 | 约 588ms |
| `bounce: -0.5` | 987.0 / 125.7 | 2（过阻尼，缓慢趋近） | 0 | 约 838ms |

`bounce` 落在 (−1, 1)：正数减阻尼、负数加阻尼。预设按名字取（`springPresets`），取值与令牌 `--xh-motion-spring-<名>-stiffness / -damping` 同源（质量恒为 1）：

| 预设 | 刚度 / 阻尼 | 阻尼比 | 超调 | 落定 | 用途 |
| --- | --- | --- | ---: | ---: | --- |
| `stiff` | 600 / 42 | 0.857 | 0.5% | 约 361ms | 越界回弹：走马灯顶到端点、图片查看器拖出边界 |
| `smooth` | 300 / 30 | 0.866 | 0.4% | 约 507ms | 手势松手后的归位与快甩；开关、走马灯、浮动按钮、排序在用 |
| `snappy` | 380 / 30 | 0.769 | 2.3% | 约 490ms | 干脆的位移，留给作者 |
| `gentle` | 170 / 26 | 0.997 | 0 | 约 729ms | 接近临界阻尼、慢而不过冲，留给作者 |
| `bouncy` | 400 / 18 | 0.450 | 20.5% | 约 780ms | 明显回弹，留给作者 |
| `toggle` | 420 / 26 | 0.634 | 7.6% | 约 551ms | liquid 档按下形变后的松手回弹 |
| `lead` / `trail` | 520 / 34、210 / 24 | 0.745、0.828 | 3.0%、1.0% | 约 430ms、624ms | liquid 档双沿指示器的前沿与后沿 |

库内组件只用 `smooth`、`stiff` 与 liquid 档的 `toggle`、`lead`、`trail`；标「留给作者」的三条组件不用。超调有测试守着：`smooth` 与 `stiff` 低于 3%，`toggle`、`lead`、`trail` 不超过 8%，`bouncy` 高于 5%。

沉降时长按阻尼比分三支计算：欠阻尼看包络衰减、临界阻尼求解含 t 的指数方程、过阻尼由较慢的根主导。三支各有断言，并与 dt=0.1ms 的四阶龙格-库塔积分逐点比对。

烘焙给 CSS：`springToLinearEasing(spring, samples = 32)` 在 `durationMs` 内均匀采样，配合 `durationMs` 使用；`supportsLinearEasing()` 判断宿主是否支持 `linear()`。

```ts
import { createSpring, springToLinearEasing, supportsLinearEasing } from "@xihan-ui/motion";

const spring = createSpring("bouncy");
if (supportsLinearEasing()) {
  el.style.animationDuration = `${spring.durationMs}ms`;
  el.style.animationTimingFunction = springToLinearEasing(spring, 32);
}

springToLinearEasing(createSpring("snappy"), 8);
// 'linear(0, 0.4526, 0.8761, 1.0112, 1.0202, 1.0077, 1.001, 1)'：中段越过 1 即超调
```

### 有状态弹簧

`createSpring` 描述的是一段从 0 到 1 的固定运动。手势需要另外两件事：松手时的速度要接进动画，动画进行中目标还会变。`createSpringValue` 持有当前值、速度与目标，改目标时以当前位移与当前速度为初始条件重新求解，位置与速度都不跳变：

```ts
import { createSpringValue } from "@xihan-ui/motion";

const offset = createSpringValue({
  spring: "smooth",
  value: 0,
  target: sheetElement, // 取它所在的窗口驱动帧循环，并按它的 data-motion 作用域判断减弱动效
  onUpdate: (value) => { sheetElement.style.translate = `0 ${value}px`; },
});

// 拖动中跟手，直接落位
offset.set(dragY);
// 松手：按位移与速度决定关闭还是弹回，速度原样交给弹簧
const result = await offset.to(shouldClose ? sheetHeight : 0, { velocity: releaseVelocity });
// result 是 'rest'（落定）或 'interrupted'（被新的 to()、set()、stop() 打断）
```

| 选项 | 说明 |
| --- | --- |
| `spring` | 预设名或物理参数 |
| `value` | 初始值 |
| `onUpdate(value, velocity)` | 每帧写出当前值与速度（单位每秒） |
| `target` | 宿主元素：驱动帧循环的窗口与减弱动效的作用域都取它 |
| `precision` | 静止判据：与目标距离小于它、速度小于它的 10 倍即落定；缺省 0.01，单位与 `value` 相同 |

返回的句柄有只读的 `value`、`velocity`、`target`、`animating`，以及 `to(target, { velocity? })`（`velocity` 缺省沿用当前速度）、`set(value)`（立即落位、速度归零）、`stop()`（停在当前位置、速度归零）。

- 在目标处带着速度松手也会运动：先被速度带离，再回到目标。
- 每一段运动是时间的闭式解，与帧率无关；帧由 `frameLoop` 驱动。
- 减弱动效下 `to()` 直接落到终态并以 `'rest'` 结算，跟手的 `set()` 不受影响。
- 刚度、阻尼、质量不大于 0，或任何数值不是有限数时立即抛 `TypeError`。

## 跟手与松手

拖动类组件（开关、走马灯、浮动按钮、图片查看器）共用几条换算，liquid 档的按压形变也用 `rubberBand`。都是纯函数：

| 导出 | 签名 | 说明 |
| --- | --- | --- |
| `rubberBand` | `(overshoot, dimension) => number` | 越界跟手：越界量为 x、该方向尺寸为 d 时，跟手位移按 `(1 − 1 / (abs(x) × 0.55 / d + 1)) × d` 衰减，越拉越沉，趋近但到不了 `d`；`d` 不大于 0 时不许越界 |
| `rubberClamp` | `(value, min, max, dimension) => number` | 把值收进区间，越出的部分按橡皮筋衰减；`min` 大于 `max` 时两者对调 |
| `projectRelease` | `(position, velocity, seconds) => number` | 松手落点投影：顺着松手速度再走 `seconds` 秒；拇指这类短行程取 0.06 |
| `nearestSnap` | `(points, position) => number` | 最近的吸附点，等距取前一个，没有吸附点原样返回 |
| `glideSpring` | `(seconds) => SpringPhysical` | 惯性滑行用的临界阻尼弹簧，目标取投影落点时位移按 `e^(−t / seconds)` 衰减，一路减速停在投影处 |

| 调用 | 结果 |
| --- | --- |
| `rubberBand(100, 60)` | 约 28.7 |
| `rubberBand(-30, 24)` | 约 −9.78 |
| `rubberClamp(130, 0, 100, 60)` | 约 112.9 |
| `rubberClamp(-20, 100, 0, 60)` | 约 −9.30（区间对调后按 0 到 100 算） |
| `projectRelease(100, 800, 0.06)` | 148 |
| `nearestSnap([0, 100, 200], 150)` | 100（等距取前一个） |
| `glideSpring(0.25)` | `{ stiffness: 16, damping: 8, mass: 1 }` |

松手速度来自[指针会话](./pointer#指针会话)的 `onEnd` 回调：拿速度做投影，选最近的吸附点，再交给 `createSpringValue` 的 `to()`。

## 减弱动效

系统偏好之上叠加一层应用级 override，最终偏好 = override ?? 系统设置。传入元素时，最近祖先上的 `data-motion`（`reduce` / `default`）再优先一层，与 CSS 令牌的作用域一致。

```ts
import {
  onMotionPreferenceChange,
  resolveMotionPreference,
  setMotionOverride,
} from "@xihan-ui/motion";

resolveMotionPreference(); // 'no-preference' | 'reduce'
resolveMotionPreference(el); // 先看 el 最近祖先的 data-motion，再看 override 与系统设置

// 接到产品自己的“减弱动效”设置项；传 null 交还系统
setMotionOverride("reduce");

const off = onMotionPreferenceChange(preference => console.log(preference));
```

| 导出 | 说明 |
| --- | --- |
| `resolveMotionPreference(target?)` | 最终偏好；`target` 为元素时先看它最近祖先的 `data-motion` |
| `setMotionOverride(pref \| null)` / `getMotionOverride()` | 应用级 override，`null` 交还系统 |
| `onMotionPreferenceChange(fn)` | 最终偏好变化时回调，返回退订函数 |
| `prefersReducedMotion(win?)` / `onReducedMotionChange(fn, win?)` | 只读系统设置，不看 override |
| `getMotionPreference(win?)` | 系统设置的 `'no-preference'` / `'reduce'` 写法 |

订阅只在最终值变化时回调：override 生效期间系统翻转不会触发，交还系统时才生效。

没有 `matchMedia` 的宿主（SSR、jsdom）一律按不减弱处理：`prefersReducedMotion()` 返回 `false`，`getMotionPreference()` 返回 `'no-preference'`。

JS 侧统一经 `resolveMotionPreference` 读取，并传入动效作用的元素：最近祖先上的 `data-motion` 与 CSS 的作用域一致地生效，其次是应用级 override，最后是系统设置。`@xihan-ui/core` 的贴底、平滑滚动与 liquid 档表面，`headless` 的数字动画、走马灯、标签页、徽标与图表过渡，以及 `backgrounds` 的画面都按此读取，容器上写一次 `data-motion="reduce"`，CSS 与 JS 动效一起停。门禁 `check-reduced-motion-channel` 保证：系统信号 `(prefers-reduced-motion` 只在 motion 包的 `reduced-motion.ts` 与 core 的视觉环境探测 `visual-environment/env.ts` 两处出现，且 `resolveMotionPreference` 处处传参。

### 八轴控制器统一入口

应用根只设置一次视觉环境，解析后的 motion 会同时投影到 DOM，并经显式 sink（`motionSink: createMotionOverrideSink(setMotionOverride)`）驱动 JS 动画与平滑滚动，控制器的完整写法见[设计令牌与主题 · 八轴视觉环境运行时](/guide/theme#八轴视觉环境运行时)。

`motionSink` 只允许绑定 `documentElement` 根作用域。局部 VisualEnvironment 写 `data-motion="reduce"`，让该子树的 CSS 令牌降级；它不改全局 JS override，也不影响兄弟树。需要直接控制全局 JS 且不使用视觉环境时，可显式调用 `setMotionOverride`。

## 播放动画

`animate(element, keyframes, options)` 是 Web Animations 的薄封装，统一处理三件事：减弱动效降级、宿主缺少 `Element.animate` 时的降级、结束时的结算方式。

```ts
import { animate } from "@xihan-ui/motion";

const handle = animate(el, [{ opacity: "0" }, { opacity: "1" }], {
  duration: 200,
  easing: "easeOut",
});

await handle.finished; // 'finished' | 'cancelled'
handle.cancel();
handle.finish();
```

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `duration` | `durations.normal`（200） | 毫秒 |
| `easing` | `standard` | 命名缓动或任意 CSS 缓动串 |
| `delay` | 0 | 起播延迟，毫秒 |
| `fill` | `'none'` | 播完后的留值方式 |
| `iterations` | 1 | 播放次数 |
| `direction` | `'normal'` | 播放方向 |
| `composite` | `'replace'` | 与元素上其他动画的合成方式 |

`finished` 始终 resolve，被打断时也是：它返回结束方式，不抛出异常。调用方不需要为用户中途关闭弹窗编写 catch。`cancel()` 打断并回到未播状态，`finish()` 直接跳到终点。

降级时不产生中间帧：`fill` 为 `forwards` 或 `both` 时把末帧样式落到元素上，`finished` 立即以 `'finished'` 结算。降级只影响中间帧是否存在，不影响控制流：回调照常触发，`await` 照常返回。

## 补间与帧

供数值动画使用的纯函数与逐帧胶水。补间本身不感知帧，也不持有计时器，推进由调用方逐帧传入 `elapsed`。

```ts
import { frameLoop, frameNow, isTweenDone, tweenValueAt } from "@xihan-ui/motion";

const spec = { from: 0, to: 1000, duration: 800, easing: "easeOut" } as const;
const start = frameNow(window);

const stop = frameLoop(window, () => {
  const elapsed = frameNow(window) - start;
  render(tweenValueAt(spec, elapsed));
  if (isTweenDone(elapsed, spec.duration))
    stop();
});
```

| 导出 | 说明 |
| --- | --- |
| `tweenValueAt(spec, elapsed)` | `spec` 为 `{ from, to, duration, easing? }`，缓动缺省线性；走完时返回终点本身 |
| `tweenProgress(elapsed, duration)` | 走完的比例，落在 [0, 1] |
| `isTweenDone(elapsed, duration)` | 是否走完 |
| `frameLoop(win, onFrame)` | 逐帧回调，返回停止函数；回调里当场停掉也撤得掉 |
| `frameNow(win)` | 该窗口的 `performance.now()`，没有时退回 `Date.now()` |

| 调用 | 结果 |
| --- | --- |
| `tweenValueAt({ from: 0, to: 1000, duration: 800, easing: 'easeOut' }, 400)` | 约 839.2 |
| 同上不给缓动 | 500 |
| `elapsed` 900 | 1000 |
| `tweenProgress(-1, 800)` / `tweenProgress(NaN, 800)` / `tweenProgress(10, 0)` | 0 / 1 / 1 |

边界一律收在终点：时长非正时立即满格，`elapsed` 为无效的时钟读数时也按满格，完成时返回终点本身而不是曲线计算的近似值；起点不是有限数时按终点算，终点不是有限数时按 0，免得把 `NaN` 写进文本。

## 进出场

退场动画要播完才能从 DOM 移除，这件事不在本包，而在 core 的 presence（`@xihan-ui/core/presence`）：逻辑上关了，DOM 还要留到所有退场租约归还。皮肤的退场关键帧、`animate()` 的动画都可以申领租约。完整 API 见[行为原语 · 进出场](./behavior#进出场)。

> 图：presence 的三个状态与转移，exiting 期间 DOM 留着播退场

减弱动效下语义位移归零、`exit` 时长仍是 150ms，用这两个令牌写的退场关键帧只剩淡出，租约照样等它播完；列表条目的进场、离场与换位见[行为原语 · 列表与展开动效](./behavior#列表与展开动效)。

## 大型项目建议

- 业务动画的时长与曲线经 `readMotion(el)` 从元素读，不写毫秒：主题或局部覆盖改了令牌，业务动画跟着变。
- 产品自己的「减弱动效」设置项接 `setMotionOverride`，或经视觉环境控制器的 `motionSink`；不要各模块各读一遍 `matchMedia`。
- 局部区域需要静止（数据大屏的轮播区、打印预览）时在容器上写 `data-motion="reduce"`，CSS 与经 `resolveMotionPreference(el)` 读取的 JS 动效一起停。
- 手势类交互统一用 `createSpringValue` 接松手速度，`smooth` 作为缺省预设；`bouncy` 只用在确实需要明显回弹的营销场景。
- 数字滚动、进度条这类数值动画用 `tweenValueAt` 加 `frameLoop`，在组件卸载时调用停止函数。

## 扩展与二次开发

### 自定义一条弹簧并交给 CSS

```ts
import { createSpring, springToLinearEasing, supportsLinearEasing } from "@xihan-ui/motion";

const drawer = createSpring({ duration: 0.35, bounce: 0.1 });
if (supportsLinearEasing()) {
  root.style.setProperty("--my-drawer-duration", `${Math.round(drawer.durationMs)}ms`);
  root.style.setProperty("--my-drawer-ease", springToLinearEasing(drawer));
}
```

皮肤里写 `transition: translate var(--my-drawer-duration, 300ms) var(--my-drawer-ease, ease-out)`，不支持 `linear()` 的宿主落回后备值。

### 可甩动的卡片

```ts
import { createSpringValue, nearestSnap, projectRelease, rubberClamp } from "@xihan-ui/motion";
import { createPointerSession, resolveSessionDoc } from "@xihan-ui/pointer";

const x = createSpringValue({ spring: "smooth", value: 0, target: card, onUpdate: v => (card.style.translate = `${v}px 0`) });

function onPointerDown(down: PointerEvent) {
  const origin = x.value;
  const session = createPointerSession({
    doc: resolveSessionDoc(card),
    pointerId: down.pointerId,
    onMove: ({ point }) => x.set(rubberClamp(origin + point.clientX - down.clientX, -240, 240, 60)),
    onEnd: ({ reason, velocity }) => {
      session.dispose();
      const goal = reason === "pointercancel" ? origin : nearestSnap([-240, 0, 240], projectRelease(x.value, velocity.x, 0.1));
      void x.to(goal, { velocity: reason === "pointercancel" ? 0 : velocity.x });
    },
  });
}
```

### 新增一条命名缓动

命名缓动的真源在令牌层。新曲线先加进 `@xihan-ui/tokens` 的原语与语义令牌，再在本包加同值常量；`check-motion-source` 会核对两边一致，多出的名字须登记理由。

## 常见问题

**`resolveEasing` 报「认不出缓动写法」。** 名字拼错（`easeout`），或写了浏览器也不认的串。报错消息里列出全部可用写法。

**动画在某个区域里不播。** 祖先上有 `data-motion="reduce"`，或应用级 override 设成了 `reduce`；`animate()` 此时直接落到终态。

**弹簧在 CSS 里播完了但元素还在抖。** 交给 CSS 的时长短于 `durationMs`：时长要与烘焙时用的同一个 `durationMs`。

**jsdom 测试里动画立即结束。** 宿主没有 `Element.animate` 时 `animate()` 降级为立即结算，这是预期行为；真实的动画时序用浏览器测试验证。

## 相关

- [动画层](/guide/animations)：现成的进场与注意动效，构建于这一层之上
- [行为原语](/guide/behavior)：进出场时序、焦点域、滚动观察
- [指针原语](/guide/pointer)：松手速度与跟手会话
- [设计令牌与主题](/guide/theme)：`--xh-motion-*` 时长与缓动令牌
