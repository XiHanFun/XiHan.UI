来源：https://ui.docs.xihanfun.com/guide/sound

# 声音层

`@xihan-ui/sound` 是一层纯 Web Audio 的程序化界面音效：不带任何音频文件、零第三方依赖、框架无关。点击、成功、报错这些提示音不是加载 MP3，而是在播放的那一刻用振荡器与噪声现场合成。它不依赖任何适配器，任何框架（或不用框架）都可以直接装来用；三个适配器另有 `sound` 子入口，负责给命令式服务和单个元素配声。

下面的示例会实际发声，建议先调低音量。

```vue
<script setup lang="ts">
import type { SoundTheme } from "@xihan-ui/sound";
import {
  BUILTIN_SOUND_NAMES,
  createSoundPlayer,
  defaultSoundTheme,
  minimalSoundTheme,
  softSoundTheme,
} from "@xihan-ui/sound";
import {
  XhButton,
  XhRadioGroupRoot,
  XhSliderControl,
  XhSliderLabel,
  XhSliderRange,
  XhSliderRoot,
  XhSliderThumb,
  XhSliderTrack,
  XhSwitch,
} from "@xihan-ui/vue";
import { onBeforeUnmount, ref, watch } from "vue";

const themes: Record<string, SoundTheme> = {
  default: defaultSoundTheme,
  minimal: minimalSoundTheme,
  soft: softSoundTheme,
};

const options = [
  { value: "default", label: "default 清亮" },
  { value: "minimal", label: "minimal 极简" },
  { value: "soft", label: "soft 柔和" },
];

// 建播放器不碰音频上下文，等第一次真的发声才建，放 setup 里是安全的
const player = createSoundPlayer();
const theme = ref("default");
// 滑块的值恒为数组，单滑块只有一项
const volume = ref<[number]>([0.5]);
const enabled = ref(true);

watch(theme, name => player.setTheme(themes[name] ?? defaultSoundTheme));
watch(volume, ([value]) => player.setVolume(value));
watch(enabled, on => player.setEnabled(on));

onBeforeUnmount(() => player.dispose());
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; width: 100%">
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 20px">
      <XhRadioGroupRoot
        v-model:value="theme"
        :collection="options"
        label="主题"
        name="sound-theme"
      />
      <XhSliderRoot
        :value="volume"
        :min="0"
        :max="1"
        :step="0.05"
        style="inline-size: var(--xh-control-w)"
        @update:value="volume = $event as [number]"
      >
        <XhSliderLabel>音量</XhSliderLabel>
        <XhSliderControl>
          <XhSliderTrack>
            <XhSliderRange />
          </XhSliderTrack>
          <XhSliderThumb />
        </XhSliderControl>
      </XhSliderRoot>
      <label style="display: flex; align-items: center; gap: 8px">
        出声
        <XhSwitch v-model:checked="enabled" />
      </label>
    </div>

    <div style="display: flex; flex-wrap: wrap; gap: 8px">
      <XhButton
        v-for="name in BUILTIN_SOUND_NAMES"
        :key="name"
        variant="outline"
        size="sm"
        @click="player.play(name)"
      >
        {{ name }}
      </XhButton>
    </div>
  </div>
</template>
```

```tsx
import type { SoundTheme } from "@xihan-ui/sound";
import type { ReactNode } from "react";
import {
  XhButton,
  XhRadioGroupRoot,
  XhSliderControl,
  XhSliderLabel,
  XhSliderRange,
  XhSliderRoot,
  XhSliderThumb,
  XhSliderTrack,
  XhSwitch,
} from "@xihan-ui/react";
import {
  BUILTIN_SOUND_NAMES,
  createSoundPlayer,
  defaultSoundTheme,
  minimalSoundTheme,
  softSoundTheme,
} from "@xihan-ui/sound";
import { useEffect, useState } from "react";

const themes: Record<string, SoundTheme> = {
  default: defaultSoundTheme,
  minimal: minimalSoundTheme,
  soft: softSoundTheme,
};

const options = [
  { value: "default", label: "default 清亮" },
  { value: "minimal", label: "minimal 极简" },
  { value: "soft", label: "soft 柔和" },
];

export default function Demo(): ReactNode {
  // 建播放器不碰音频上下文，等第一次真的发声才建，放首帧里是安全的
  const [player] = useState(createSoundPlayer);
  const [theme, setTheme] = useState("default");
  // 滑块的值恒为数组，单滑块只有一项
  const [volume, setVolume] = useState<[number]>([0.5]);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    player.setTheme(themes[theme] ?? defaultSoundTheme);
  }, [player, theme]);
  useEffect(() => {
    player.setVolume(volume[0]);
  }, [player, volume]);
  useEffect(() => {
    player.setEnabled(enabled);
  }, [player, enabled]);

  useEffect(() => () => player.dispose(), [player]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "20px" }}>
        <XhRadioGroupRoot
          value={theme}
          onValueChange={details => setTheme(details.value ?? "default")}
          collection={options}
          label="主题"
          name="sound-theme"
        />
        <XhSliderRoot
          value={volume}
          onValueChange={details => setVolume(details.value as [number])}
          min={0}
          max={1}
          step={0.05}
          style={{ inlineSize: "var(--xh-control-w)" }}
        >
          <XhSliderLabel>音量</XhSliderLabel>
          <XhSliderControl>
            <XhSliderTrack>
              <XhSliderRange />
            </XhSliderTrack>
            <XhSliderThumb />
          </XhSliderControl>
        </XhSliderRoot>
        <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          出声
          <XhSwitch checked={enabled} onCheckedChange={details => setEnabled(details.checked)} />
        </label>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {BUILTIN_SOUND_NAMES.map(name => (
          <XhButton key={name} variant="outline" size="sm" onClick={() => player.play(name)}>
            {name}
          </XhButton>
        ))}
      </div>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 16px; width: 100%">
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 20px">
    <xh-radio-group id="sound-play-theme" default-value="default" name="sound-theme">
      <div data-xh-part="root">
        <span data-xh-part="label">主题</span>
        <div data-xh-part="item" value="default">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">default 清亮</span>
        </div>
        <div data-xh-part="item" value="minimal">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">minimal 极简</span>
        </div>
        <div data-xh-part="item" value="soft">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">soft 柔和</span>
        </div>
      </div>
    </xh-radio-group>
    <xh-slider id="sound-play-volume" default-value="0.5" min="0" max="1" step="0.05">
      <div data-xh-part="root" style="inline-size: var(--xh-control-w)">
        <label data-xh-part="label">音量</label>
        <div data-xh-part="control">
          <div data-xh-part="track">
            <div data-xh-part="range"></div>
          </div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
    <label style="display: flex; align-items: center; gap: 8px">
      出声
      <xh-switch id="sound-play-enabled" default-checked>
        <button data-xh-part="root">
          <span data-xh-part="thumb"></span>
        </button>
      </xh-switch>
    </label>
  </div>

  <div id="sound-play-names" style="display: flex; flex-wrap: wrap; gap: 8px"></div>
</div>

<script type="module">
  import {
    BUILTIN_SOUND_NAMES,
    createSoundPlayer,
    defaultSoundTheme,
    minimalSoundTheme,
    softSoundTheme,
  } from "@xihan-ui/sound";

  const themes = {
    default: defaultSoundTheme,
    minimal: minimalSoundTheme,
    soft: softSoundTheme,
  };

  // 建播放器不碰音频上下文，等第一次真的发声才建；缺省音量就是 0.5，与滑块起点一致
  const player = createSoundPlayer();
  const volume = document.getElementById("sound-play-volume");

  document.getElementById("sound-play-theme").addEventListener("value-change", (event) => {
    player.setTheme(themes[event.detail.value] ?? defaultSoundTheme);
  });
  // 滑块的值恒为数组，单滑块只有一项
  volume.addEventListener("value-change", (event) => player.setVolume(event.detail.value[0]));
  document.getElementById("sound-play-enabled").addEventListener("checked-change", (event) => {
    player.setEnabled(event.detail.checked);
  });

  // 语义名单在包里，按钮照它铺，不另抄一份
  document.getElementById("sound-play-names").append(
    ...BUILTIN_SOUND_NAMES.map((name) => {
      const button = document.createElement("xh-button");
      button.setAttribute("variant", "outline");
      button.setAttribute("size", "sm");
      button.innerHTML = `<button data-xh-part="root">${name}</button>`;
      button.addEventListener("click", () => player.play(name));
      return button;
    }),
  );
</script>
```

## 概念

### 为什么用合成而不是音频文件

| 做法 | 代价 |
| --- | --- |
| 每个提示音一个音频文件 | 要下载、要缓存；换一套风格得换一批文件；音量、长短改起来要重新导出 |
| 程序化合成（本包） | 声音的丰富程度受限于振荡器与噪声能做出的东西，不适合人声、音乐片段 |

界面音效本来就短、本来就是简单的音色，合成正合适：一段声音只是一份几百字节的数据，换主题就是换一组数据，调音界面可以直接编辑它。

[Web Audio API](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Audio_API) 是浏览器内置的音频处理图：一个 `AudioContext` 里接着若干节点（振荡器、增益、滤波器、混响），声音沿着连线流到扬声器。本包把这张图藏在播放器后面，对外只暴露「播放哪个名字」。

### 包络

一段声音的响度和音高随时间怎么变，用**包络**描述：一串 `{ time, value }` 控制点，相邻两点之间线性或指数过渡。敲击声是「极快起音、指数衰减」，铃声是「持续一段再淡出」。包络的一般概念见[维基百科：包络](https://zh.wikipedia.org/wiki/%E5%8C%85%E7%BB%9C)。

### 什么时候该有声音

声音默认是打扰。适合发声的是用户需要「听见」才不会错过的时刻：

| 适合 | 不适合 |
| --- | --- |
| 后台到达的消息与通知、来电与回铃 | 每次悬停、每次输入 |
| 长任务完成或失败 | 页面加载、普通导航 |
| 需要确认的危险操作弹出 | 加载中的过渡状态 |
| 游戏化、儿童类、展示类界面的按键反馈 | 信息密集的后台业务页的每个按钮 |

把开关和音量交给用户、并且持久化，是应用的责任；播放器负责让开关随时生效。

## 安装

```bash
pnpm add @xihan-ui/sound
```

## 快速开始

```ts
import { createSoundPlayer } from "@xihan-ui/sound";

const sound = createSoundPlayer();

button.addEventListener("click", () => sound.play("click"));
sound.play("success");
```

播放器的音频上下文惰性创建：第一次真正发声时才创建，从不发声的页面不为它付出任何代价。服务端渲染或没有 Web Audio 的环境里所有调用静默退化为空操作，`isAudioSupported()` 返回 `false`，调用方不需要条件守卫。

## 详细用法

### 声音是配方，不是文件

一段声音是一份可以 JSON 序列化的声明式配方 `SoundSpec`：若干并行发声层，每层一条增益包络，可带音高包络、滤波与混响送出；要循环播放的再带一个周期 `period`。

```ts
import type { SoundSpec } from "@xihan-ui/sound";

const ding: SoundSpec = {
  layers: [
    {
      kind: "oscillator",
      wave: "sine",
      frequency: [{ time: 0, value: 1046.5 }], // C6
      gain: [
        { time: 0, value: 0 },
        { time: 0.01, value: 0.25 }, // 10ms 起音，避免爆音
        { time: 0.3, value: 0, curve: "exp" }, // 指数衰减
      ],
    },
  ],
  space: 0.2, // 混响送出量
};
```

配方的全部字段：

| 位置 | 字段 | 说明 |
| --- | --- | --- |
| `SoundSpec` | `layers` | 并行发声的层 |
| | `space` | 混响送出量 0~1，省略为纯干声 |
| | `gain` | 整段增益 0~1，省略为 1 |
| | `period` | 循环时相邻两遍起点的间隔（秒），省略即首尾相接 |
| 振荡器层 | `kind: "oscillator"`、`wave` | 波形：`sine` `square` `sawtooth` `triangle` |
| | `frequency` | 音高包络（Hz），只有一个点就是恒定音高 |
| 噪声层 | `kind: "noise"`、`color` | `white` 或 `pink`，省略为 `white` |
| 两种层都有 | `gain` | 增益包络 0~1 |
| | `delay` | 相对整段起点的启动偏移（秒） |
| | `filter` | 双二阶滤波：`type` 为 `lowpass` `highpass` `bandpass` `notch` `peaking`；`frequency` 是数值或包络（包络即扫频）；`q` 品质因数；`gain` 为 `peaking` 型的增益（dB） |
| 包络点 | `time`、`value`、`curve` | 相对发声起点的秒数、该时刻要到达的值、从上一点过来的曲线（`linear` 或 `exp`，省略为 `linear`） |

配方是纯数据，所以主题可以整套替换、用户配置可以存起来再回放、调音界面可以直接编辑它：

```vue
<script setup lang="ts">
import type { OscillatorLayer, SoundSpec } from "@xihan-ui/sound";
import { createSoundPlayer, glide, strike } from "@xihan-ui/sound";
import {
  XhButton,
  XhRadioGroupRoot,
  XhSliderControl,
  XhSliderLabel,
  XhSliderRange,
  XhSliderRoot,
  XhSliderThumb,
  XhSliderTrack,
} from "@xihan-ui/vue";
import { computed, onBeforeUnmount, reactive, ref } from "vue";

const waves = [
  { value: "sine", label: "sine" },
  { value: "triangle", label: "triangle" },
  { value: "square", label: "square" },
  { value: "sawtooth", label: "sawtooth" },
];

type Param = "from" | "to" | "attack" | "decay" | "peak" | "space";

// 六个参数各一条滑块：标签、单位与取值范围
const knobs: { key: Param; label: string; unit: string; min: number; max: number; step: number }[] = [
  { key: "from", label: "起始", unit: "Hz", min: 80, max: 2400, step: 10 },
  { key: "to", label: "终止", unit: "Hz", min: 80, max: 2400, step: 10 },
  { key: "attack", label: "起音", unit: "ms", min: 1, max: 80, step: 1 },
  { key: "decay", label: "衰减", unit: "ms", min: 20, max: 900, step: 10 },
  { key: "peak", label: "峰值", unit: "", min: 0.05, max: 0.6, step: 0.05 },
  { key: "space", label: "空间", unit: "", min: 0, max: 0.6, step: 0.05 },
];

const wave = ref<OscillatorLayer["wave"]>("triangle");
// 滑块的值恒为数组，单滑块只有一项
const params = reactive<Record<Param, [number]>>({
  from: [880],
  to: [1320],
  attack: [5],
  decay: [180],
  peak: [0.3],
  space: [0.15],
});

const seconds = computed(() => Math.max(0.01, params.decay[0] / 1000));

const spec = computed<SoundSpec>(() => ({
  layers: [
    {
      kind: "oscillator",
      wave: wave.value,
      frequency: glide(params.from[0], params.to[0], seconds.value),
      gain: strike(params.peak[0], params.attack[0] / 1000, seconds.value),
    },
  ],
  space: params.space[0],
}));

const code = computed(
  () => `sound.play({
  layers: [
    {
      kind: 'oscillator',
      wave: '${wave.value}',
      frequency: glide(${params.from[0]}, ${params.to[0]}, ${seconds.value.toFixed(3)}),
      gain: strike(${params.peak[0]}, ${(params.attack[0] / 1000).toFixed(3)}, ${seconds.value.toFixed(3)}),
    },
  ],
  space: ${params.space[0]},
})`,
);

const player = createSoundPlayer();
onBeforeUnmount(() => player.dispose());
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; width: 100%">
    <XhRadioGroupRoot v-model:value="wave" :collection="waves" label="波形" name="sound-wave" />

    <div
      style="
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 10px 20px;
      "
    >
      <XhSliderRoot
        v-for="knob in knobs"
        :key="knob.key"
        :value="params[knob.key]"
        :min="knob.min"
        :max="knob.max"
        :step="knob.step"
        @update:value="params[knob.key] = $event as [number]"
      >
        <XhSliderLabel>{{ knob.label }} {{ params[knob.key][0] }}{{ knob.unit }}</XhSliderLabel>
        <XhSliderControl>
          <XhSliderTrack>
            <XhSliderRange />
          </XhSliderTrack>
          <XhSliderThumb />
        </XhSliderControl>
      </XhSliderRoot>
    </div>

    <div>
      <XhButton variant="solid" @click="player.play(spec)">试听</XhButton>
    </div>

    <pre
      data-xh-scroll
      style="
        margin: 0;
        padding: 12px 14px;
        border-radius: var(--xh-shape-surface);
        background: var(--xh-bg-subtle);
        font-size: 12px;
        line-height: 1.6;
        overflow-x: auto;
      "
    >{{ code }}</pre>
  </div>
</template>
```

```tsx
import type { OscillatorLayer, SoundSpec } from "@xihan-ui/sound";
import type { ReactNode } from "react";
import {
  XhButton,
  XhRadioGroupRoot,
  XhSliderControl,
  XhSliderLabel,
  XhSliderRange,
  XhSliderRoot,
  XhSliderThumb,
  XhSliderTrack,
} from "@xihan-ui/react";
import { createSoundPlayer, glide, strike } from "@xihan-ui/sound";
import { useEffect, useState } from "react";

const waves = [
  { value: "sine", label: "sine" },
  { value: "triangle", label: "triangle" },
  { value: "square", label: "square" },
  { value: "sawtooth", label: "sawtooth" },
];

type Param = "from" | "to" | "attack" | "decay" | "peak" | "space";

// 六个参数各一条滑块：标签、单位与取值范围
const knobs: { key: Param; label: string; unit: string; min: number; max: number; step: number }[] = [
  { key: "from", label: "起始", unit: "Hz", min: 80, max: 2400, step: 10 },
  { key: "to", label: "终止", unit: "Hz", min: 80, max: 2400, step: 10 },
  { key: "attack", label: "起音", unit: "ms", min: 1, max: 80, step: 1 },
  { key: "decay", label: "衰减", unit: "ms", min: 20, max: 900, step: 10 },
  { key: "peak", label: "峰值", unit: "", min: 0.05, max: 0.6, step: 0.05 },
  { key: "space", label: "空间", unit: "", min: 0, max: 0.6, step: 0.05 },
];

export default function Demo(): ReactNode {
  const [wave, setWave] = useState<OscillatorLayer["wave"]>("triangle");
  // 滑块的值恒为数组，单滑块只有一项
  const [params, setParams] = useState<Record<Param, [number]>>({
    from: [880],
    to: [1320],
    attack: [5],
    decay: [180],
    peak: [0.3],
    space: [0.15],
  });
  const [from] = params.from;
  const [to] = params.to;
  const [attack] = params.attack;
  const [decay] = params.decay;
  const [peak] = params.peak;
  const [space] = params.space;

  const seconds = Math.max(0.01, decay / 1000);

  const spec: SoundSpec = {
    layers: [
      {
        kind: "oscillator",
        wave,
        frequency: glide(from, to, seconds),
        gain: strike(peak, attack / 1000, seconds),
      },
    ],
    space,
  };

  const code = `sound.play({
  layers: [
    {
      kind: 'oscillator',
      wave: '${wave}',
      frequency: glide(${from}, ${to}, ${seconds.toFixed(3)}),
      gain: strike(${peak}, ${(attack / 1000).toFixed(3)}, ${seconds.toFixed(3)}),
    },
  ],
  space: ${space},
})`;

  const [player] = useState(createSoundPlayer);
  useEffect(() => () => player.dispose(), [player]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
      <XhRadioGroupRoot
        value={wave}
        onValueChange={details => setWave((details.value ?? "triangle") as OscillatorLayer["wave"])}
        collection={waves}
        label="波形"
        name="sound-wave"
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "10px 20px",
        }}
      >
        {knobs.map(knob => (
          <XhSliderRoot
            key={knob.key}
            value={params[knob.key]}
            onValueChange={details => setParams(prev => ({ ...prev, [knob.key]: details.value as [number] }))}
            min={knob.min}
            max={knob.max}
            step={knob.step}
          >
            <XhSliderLabel>{`${knob.label} ${params[knob.key][0]}${knob.unit}`}</XhSliderLabel>
            <XhSliderControl>
              <XhSliderTrack>
                <XhSliderRange />
              </XhSliderTrack>
              <XhSliderThumb />
            </XhSliderControl>
          </XhSliderRoot>
        ))}
      </div>

      <div>
        <XhButton variant="solid" onClick={() => player.play(spec)}>试听</XhButton>
      </div>

      <pre
        data-xh-scroll=""
        style={{
          margin: 0,
          padding: "12px 14px",
          borderRadius: "var(--xh-shape-surface)",
          background: "var(--xh-bg-subtle)",
          fontSize: "12px",
          lineHeight: 1.6,
          overflowX: "auto",
        }}
      >
        {code}
      </pre>
    </div>
  );
}
```

```html
<div id="sound-designer" style="display: flex; flex-direction: column; gap: 16px; width: 100%">
  <xh-radio-group id="sound-designer-wave" default-value="triangle" name="sound-wave">
    <div data-xh-part="root">
      <span data-xh-part="label">波形</span>
      <div data-xh-part="item" value="sine">
        <input data-xh-part="hidden-input" />
        <span data-xh-part="indicator"></span>
        <span data-xh-part="item-text">sine</span>
      </div>
      <div data-xh-part="item" value="triangle">
        <input data-xh-part="hidden-input" />
        <span data-xh-part="indicator"></span>
        <span data-xh-part="item-text">triangle</span>
      </div>
      <div data-xh-part="item" value="square">
        <input data-xh-part="hidden-input" />
        <span data-xh-part="indicator"></span>
        <span data-xh-part="item-text">square</span>
      </div>
      <div data-xh-part="item" value="sawtooth">
        <input data-xh-part="hidden-input" />
        <span data-xh-part="indicator"></span>
        <span data-xh-part="item-text">sawtooth</span>
      </div>
    </div>
  </xh-radio-group>

  <div
    style="
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 10px 20px;
    "
  >
    <xh-slider data-param="from" default-value="880" min="80" max="2400" step="10">
      <div data-xh-part="root">
        <label data-xh-part="label">起始 <span data-value>880</span>Hz</label>
        <div data-xh-part="control">
          <div data-xh-part="track"><div data-xh-part="range"></div></div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
    <xh-slider data-param="to" default-value="1320" min="80" max="2400" step="10">
      <div data-xh-part="root">
        <label data-xh-part="label">终止 <span data-value>1320</span>Hz</label>
        <div data-xh-part="control">
          <div data-xh-part="track"><div data-xh-part="range"></div></div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
    <xh-slider data-param="attack" default-value="5" min="1" max="80" step="1">
      <div data-xh-part="root">
        <label data-xh-part="label">起音 <span data-value>5</span>ms</label>
        <div data-xh-part="control">
          <div data-xh-part="track"><div data-xh-part="range"></div></div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
    <xh-slider data-param="decay" default-value="180" min="20" max="900" step="10">
      <div data-xh-part="root">
        <label data-xh-part="label">衰减 <span data-value>180</span>ms</label>
        <div data-xh-part="control">
          <div data-xh-part="track"><div data-xh-part="range"></div></div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
    <xh-slider data-param="peak" default-value="0.3" min="0.05" max="0.6" step="0.05">
      <div data-xh-part="root">
        <label data-xh-part="label">峰值 <span data-value>0.3</span></label>
        <div data-xh-part="control">
          <div data-xh-part="track"><div data-xh-part="range"></div></div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
    <xh-slider data-param="space" default-value="0.15" min="0" max="0.6" step="0.05">
      <div data-xh-part="root">
        <label data-xh-part="label">空间 <span data-value>0.15</span></label>
        <div data-xh-part="control">
          <div data-xh-part="track"><div data-xh-part="range"></div></div>
          <div data-xh-part="thumb"></div>
        </div>
      </div>
    </xh-slider>
  </div>

  <div>
    <xh-button id="sound-designer-play" variant="solid">
      <button data-xh-part="root">试听</button>
    </xh-button>
  </div>

  <pre
    id="sound-designer-code"
    data-xh-scroll
    style="
      margin: 0;
      padding: 12px 14px;
      border-radius: var(--xh-shape-surface);
      background: var(--xh-bg-subtle);
      font-size: 12px;
      line-height: 1.6;
      overflow-x: auto;
    "
  ></pre>
</div>

<script type="module">
  import { createSoundPlayer, glide, strike } from "@xihan-ui/sound";

  const root = document.getElementById("sound-designer");
  const player = createSoundPlayer();

  // 每个滑块按自己的 data-param 写回同名参数，标签里的读数跟着滑块走；滑块的值恒为数组，单滑块只有一项
  const params = { wave: "triangle" };
  for (const slider of root.querySelectorAll("xh-slider")) {
    const key = slider.dataset.param;
    const text = slider.querySelector("[data-value]");
    params[key] = Number(slider.getAttribute("default-value"));
    slider.addEventListener("value-change", (event) => {
      params[key] = event.detail.value[0];
      text.textContent = params[key];
      render();
    });
  }
  document.getElementById("sound-designer-wave").addEventListener("value-change", (event) => {
    params.wave = event.detail.value;
    render();
  });

  const seconds = () => Math.max(0.01, params.decay / 1000);

  // 配方是纯数据：试听播的与下面那段代码是同一组数
  function spec() {
    return {
      layers: [
        {
          kind: "oscillator",
          wave: params.wave,
          frequency: glide(params.from, params.to, seconds()),
          gain: strike(params.peak, params.attack / 1000, seconds()),
        },
      ],
      space: params.space,
    };
  }

  function render() {
    document.getElementById("sound-designer-code").textContent = `sound.play({
  layers: [
    {
      kind: 'oscillator',
      wave: '${params.wave}',
      frequency: glide(${params.from}, ${params.to}, ${seconds().toFixed(3)}),
      gain: strike(${params.peak}, ${(params.attack / 1000).toFixed(3)}, ${seconds().toFixed(3)}),
    },
  ],
  space: ${params.space},
})`;
  }
  render();

  document.getElementById("sound-designer-play").addEventListener("click", () => player.play(spec()));
</script>
```

#### 钳制

播放前配方一律经过 `clampSpec`：越界钳住、类型不对回落、未知形态丢弃。异常数据不会让播放失败，也不会产出刺耳或超长的声音。具体的边界都导出成了常量：

| 常量 | 值 | 管什么 |
| --- | --- | --- |
| `MAX_LAYERS` | 16 | 层数上限，多出的丢弃 |
| `MAX_ENVELOPE_POINTS` | 64 | 每条包络的点数上限；点按时间排序 |
| `MAX_TIME` | 4 | 包络点与 `delay` 的时间上限（秒） |
| `FREQ_MIN` / `FREQ_MAX` | 1 / 20000 | 频率范围（Hz） |
| `MIN_PERIOD` / `MAX_PERIOD` | 0.05 / 8 | 循环周期范围（秒） |

此外增益与 `space` 钳到 0~1；未知波形回落为 `sine`，未知层类型与滤波类型丢弃；滤波缺频率时取 1000Hz，`q` 钳到 0.0001~100，`gain` 钳到 ±40dB。`specDuration(spec)` 算整段时长（各层 `delay` 加上增益包络最后一点的时间，取最大），`specPeriod(spec)` 算循环周期（写了 `period` 用它，否则等于时长，且不短于 `MIN_PERIOD`）。

### 语义名与主题

主题把语义名映射到配方。内置 16 个语义名：

`click` `tap` `toggle-on` `toggle-off` `open` `close` `success` `error` `warning` `info` `notification` `send` `receive` `complete` `ring` `ringback`

`BUILTIN_SOUND_NAMES` 是这份清单，`BuiltinSoundName` 是对应的类型。`ring`（来电）与 `ringback`（回铃，等对方接听）是给[循环播放](#循环播放)用的长音，配方带循环周期；其余都是一次性的提示音。`receive`（收到消息）与 `notification`（站内通知）在每套主题里都刻意拉开：同一个界面里两者常常前后脚到，得一听就分得出来。

内置三套主题，每套都覆盖全部语义名：

| 主题 | 性格 |
| --- | --- |
| `defaultSoundTheme` | 清亮乐音系：C 大调琶音、高频短敲、适度混响 |
| `minimalSoundTheme` | 短促干净、无混响，每一声都不超过 0.3 秒，只标记事件不渲染情绪 |
| `softSoundTheme` | 低音区正弦、慢起音、厚混响，提示能被听见但不惊扰 |

自定义主题就是普通对象展开。`defineSoundTheme` 与 `defineSoundSpec` 只是带类型提示的原样返回：

```ts
import { defaultSoundTheme, defineSoundTheme } from "@xihan-ui/sound";

const mine = defineSoundTheme({
  ...defaultSoundTheme,
  click: ding, // 替换一个，其余沿用
  coin: ding, // 也可以加自己的语义名
});
```

播放主题里没有的名字只会产出一条诊断警告，不会抛错。

### 播放器

> 图：play 依次检查开关、名字、节流与解锁，任一关不过就静默返回；声音经这一声的增益、混响、主音量与压缩器到达扬声器

`createSoundPlayer(options)` 的选项：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `theme` | `defaultSoundTheme` | 主题 |
| `volume` | 0.5 | 主音量 0~1 |
| `enabled` | `true` | 是否发声。接到用户偏好上，别替用户决定 |
| `throttle` | 50 | 同名声音的最小重触发间隔（毫秒），防止连点时叠成一团 |

方法：

| 方法 | 说明 |
| --- | --- |
| `play(nameOrSpec, { volume }?)` | 播放语义名或直接播放一份配方；`volume` 是本次的系数，叠乘在配方增益与主音量之上。直接传配方不参与节流 |
| `loop(nameOrSpec, { volume }?)` | 循环播放，返回 `{ stop }`，见下文 |
| `unlock()` | 在用户手势里调用，提前解锁音频上下文 |
| `setEnabled(enabled)` / `isEnabled()` | 开关；关掉时丢弃待补发的那一声，并停下全部循环 |
| `setVolume(volume)` | 改主音量，越界钳制，0.02 秒平滑过渡，不会咔哒一声 |
| `setTheme(theme)` | 换主题 |
| `dispose()` | 关闭音频上下文、释放全部节点；之后再 `play` 会重新建立 |

所有声音最后都经过一个动态压缩器再到扬声器，几个提示音叠在一起也不会爆音。

### 循环播放

来电铃声、回铃这类声音要一直响到事情有结果（接听、挂断、超时），用 `loop`：返回一个句柄，调 `stop` 才停。

```ts
const ringing = sound.loop("ring");
// 接听、拒接、对方取消或响铃到点时
ringing.stop();
```

```vue
<script setup lang="ts">
import type { SoundLoop } from "@xihan-ui/sound";
import { createSoundPlayer } from "@xihan-ui/sound";
import { XhButton } from "@xihan-ui/vue";
import { onBeforeUnmount, ref } from "vue";

const names = ["ring", "ringback"] as const;

const player = createSoundPlayer();
const playing = ref<string | null>(null);
let current: SoundLoop | null = null;

function toggle(name: string): void {
  current?.stop();
  current = null;
  if (playing.value === name) {
    playing.value = null;
    return;
  }
  current = player.loop(name);
  playing.value = name;
}

onBeforeUnmount(() => player.dispose());
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 8px">
    <XhButton
      v-for="name in names"
      :key="name"
      :variant="playing === name ? 'solid' : 'outline'"
      :aria-pressed="playing === name"
      @click="toggle(name)"
    >
      {{ playing === name ? `停下 ${name}` : name }}
    </XhButton>
  </div>
</template>
```

```tsx
import type { SoundLoop } from "@xihan-ui/sound";
import type { ReactNode } from "react";
import { XhButton } from "@xihan-ui/react";
import { createSoundPlayer } from "@xihan-ui/sound";
import { useEffect, useRef, useState } from "react";

const names = ["ring", "ringback"] as const;

export default function Demo(): ReactNode {
  const [player] = useState(createSoundPlayer);
  const [playing, setPlaying] = useState<string | null>(null);
  const current = useRef<SoundLoop | null>(null);

  useEffect(() => () => player.dispose(), [player]);

  function toggle(name: string): void {
    current.current?.stop();
    current.current = null;
    if (playing === name) {
      setPlaying(null);
      return;
    }
    current.current = player.loop(name);
    setPlaying(name);
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      {names.map(name => (
        <XhButton
          key={name}
          variant={playing === name ? "solid" : "outline"}
          aria-pressed={playing === name}
          onClick={() => toggle(name)}
        >
          {playing === name ? `停下 ${name}` : name}
        </XhButton>
      ))}
    </div>
  );
}
```

```html
<div id="sound-loop-names" style="display: flex; flex-wrap: wrap; gap: 8px"></div>

<script type="module">
  import { createSoundPlayer } from "@xihan-ui/sound";

  const player = createSoundPlayer();
  const buttons = new Map();
  let playing = null;
  let current = null;

  function render() {
    for (const [name, element] of buttons) {
      const on = playing === name;
      element.setAttribute("variant", on ? "solid" : "outline");
      const root = element.querySelector("[data-xh-part='root']");
      root.textContent = on ? `停下 ${name}` : name;
      root.setAttribute("aria-pressed", String(on));
    }
  }

  function toggle(name) {
    current?.stop();
    current = null;
    playing = playing === name ? null : name;
    if (playing)
      current = player.loop(name);
    render();
  }

  document.getElementById("sound-loop-names").append(
    ...["ring", "ringback"].map((name) => {
      const button = document.createElement("xh-button");
      button.setAttribute("variant", "outline");
      button.innerHTML = `<button data-xh-part="root" aria-pressed="false">${name}</button>`;
      button.addEventListener("click", () => toggle(name));
      buttons.set(name, button);
      return button;
    }),
  );
</script>
```

一遍接一遍的间隔取配方的 `period`（秒，相邻两遍起点的距离，长出配方时长的部分是静音）；没写 `period` 即首尾相接。

```ts
const ring: SoundSpec = {
  layers: [/* 一遍约 2 秒的铃声 */],
  period: 2.9, // 每 2.9 秒响一遍，中间歇 0.9 秒
};
```

- 每一遍提前在音频时钟上排好（提前 2.5 秒），计时器每 250 毫秒往后续排一次：后台页签的计时器被浏览器放慢到一秒一次也不断档，页面最小化时来电照样连着响；
- `stop` 让正在响的那一遍淡出，排好还没响的几遍不再出声，重复调用没有副作用；
- 上下文被挂起时不排，等恢复了从头响，不会把错过的几遍一口气补出来；
- `setEnabled(false)` 与 `dispose()` 停下正在响的全部循环；调用 `loop` 时开关是关的，返回一个什么都不做的句柄；循环不参与同名节流。

### 自动播放策略

浏览器要求用户先与页面交互，音频上下文才允许发声，见 [MDN：自动播放指南](https://developer.mozilla.org/zh-CN/docs/Web/Media/Guides/Autoplay)。播放器的处理：

- 点击、切换这类手势触发的声音天然合规：手势本身已解锁上下文；
- 上下文仍被挂起时，只保留最近一声待发，恢复后补发这一声（超过 3 秒没解锁就作废），不会把积压的提示音一次全部播出；
- 通知这类非手势触发的声音，需要在任意一次用户手势里先调 `sound.unlock()` 提前解锁。

```ts
// 应用入口：首次交互时解锁，之后推送来的通知就能发声
window.addEventListener("pointerdown", () => sound.unlock(), { once: true });
```

`attachDocumentSoundUnlock(unlock, target?)` 做的就是这件事：在 `document`（或传入的目标）上监听第一次 `pointerdown` 或 `keydown`，调一次 `unlock` 后自动撤掉监听，返回撤销函数；服务端渲染时返回空函数。

### 在 Vue 中使用

`@xihan-ui/vue/sound` 子入口提供两种用法：给命令式服务配声，给单个元素配声。

#### 给通知与确认框配声

`withNotificationSound` / `withDialogSound` 包装现有的服务，调用点不用改：

```ts
import { createSoundPlayer, softSoundTheme } from "@xihan-ui/sound";
import { createDialogService, createNotificationService } from "@xihan-ui/vue";
import { setSoundPlayer, withDialogSound, withNotificationSound } from "@xihan-ui/vue/sound";

// 换主题、接用户偏好；不设置时用默认播放器
setSoundPlayer(createSoundPlayer({ theme: softSoundTheme, enabled: userPrefs.sound }));

export const toast = withNotificationSound(createNotificationService({ preset: "toast" }));
export const dialog = withDialogSound(createDialogService());

toast.success("已保存"); // 视觉加听觉，返回值与原服务相同
await dialog.confirm({ title: "删除这条记录？" });
```

```vue
<script setup lang="ts">
import type { NotificationService } from "@xihan-ui/vue";
import { createNotificationService, XhButton } from "@xihan-ui/vue";
import { withNotificationSound } from "@xihan-ui/vue/sound";
import { onBeforeUnmount } from "vue";

// 惰性建单例：服务要 document，等到第一次调用（必然在客户端）再建
let toast: NotificationService | undefined;
function use(): NotificationService {
  toast ??= withNotificationSound(createNotificationService({ preset: "toast", placement: "top" }));
  return toast;
}
onBeforeUnmount(() => toast?.dispose());

function upload(): void {
  const id = use().loading("上传中");
  setTimeout(() => use().update(id, { loading: false, tone: "success", title: "上传完成" }), 1200);
}
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 8px">
    <XhButton variant="solid" @click="upload()">上传（静默转成功才响）</XhButton>
    <XhButton variant="outline" @click="use().success('已保存')">success</XhButton>
    <XhButton variant="outline" @click="use().warning('磁盘快满了')">warning</XhButton>
    <XhButton variant="outline" @click="use().danger('同步失败，稍后自动重试')">
      danger
    </XhButton>
  </div>
</template>
```

```tsx
import type { NotificationService } from "@xihan-ui/react";
import type { ReactNode } from "react";
import { createNotificationService, XhButton } from "@xihan-ui/react";
import { withNotificationSound } from "@xihan-ui/react/sound";
import { useEffect, useRef } from "react";

export default function Demo(): ReactNode {
  // 惰性建单例：服务要 document，等到第一次调用（必然在客户端）再建
  const toast = useRef<NotificationService | undefined>(undefined);
  function use(): NotificationService {
    toast.current ??= withNotificationSound(createNotificationService({ preset: "toast", placement: "top" }));
    return toast.current;
  }
  useEffect(() => () => toast.current?.dispose(), []);

  function upload(): void {
    const id = use().loading("上传中");
    setTimeout(() => use().update(id, { loading: false, tone: "success", title: "上传完成" }), 1200);
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <XhButton variant="solid" onClick={() => upload()}>上传（静默转成功才响）</XhButton>
      <XhButton variant="outline" onClick={() => use().success("已保存")}>success</XhButton>
      <XhButton variant="outline" onClick={() => use().warning("磁盘快满了")}>warning</XhButton>
      <XhButton variant="outline" onClick={() => use().danger("同步失败，稍后自动重试")}>
        danger
      </XhButton>
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 8px">
  <xh-button id="sound-toast-upload" variant="solid">
    <button data-xh-part="root">上传（静默转成功才响）</button>
  </xh-button>
  <xh-button id="sound-toast-success" variant="outline">
    <button data-xh-part="root">success</button>
  </xh-button>
  <xh-button id="sound-toast-warning" variant="outline">
    <button data-xh-part="root">warning</button>
  </xh-button>
  <xh-button id="sound-toast-danger" variant="outline">
    <button data-xh-part="root">danger</button>
  </xh-button>
</div>

<script type="module">
  import { createNotificationService } from "@xihan-ui/web-components/services";
  import { withNotificationSound } from "@xihan-ui/web-components/sound";

  // 包一层现成的服务，调用点照旧
  const toast = withNotificationSound(createNotificationService({ preset: "toast", placement: "top" }));

  document.getElementById("sound-toast-upload").addEventListener("click", () => {
    const id = toast.loading("上传中");
    setTimeout(() => toast.update(id, { loading: false, tone: "success", title: "上传完成" }), 1200);
  });
  document.getElementById("sound-toast-success").addEventListener("click", () => toast.success("已保存"));
  document.getElementById("sound-toast-warning").addEventListener("click", () => toast.warning("磁盘快满了"));
  document.getElementById("sound-toast-danger").addEventListener("click", () => toast.danger("同步失败，稍后自动重试"));
</script>
```

默认映射：

| 调用 | 声音 |
| --- | --- |
| `toast.info` / `success` / `warning` / `danger` | 同名语义声（`danger` 对应 `error`） |
| `toast.loading` | 不发声（加载中只是过渡态） |
| `toast.create(options)` | 按 `options.loading` 与 `options.tone` 取声，都没写按 `info` |
| `toast.update(id, options)` | 只在显式改了 `tone` 时发新语气的声；`loading: true` 仍开着时不发声。上传完成时该响，改文案不该响 |
| `dialog.confirm` | `open` |
| `dialog.info` / `success` / `warning` / `error` | 同名语义声 |
| 关闭、消失、`dialog.prompt` | 不发声 |

第二个参数可以逐项改写，传 `null` 即这一类静音：

```ts
withNotificationSound(createNotificationService({ preset: "toast" }), {
  sounds: { success: "complete", danger: null },
});
```

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `sounds` | 上表 | 通知的键是 `info` `success` `warning` `danger` `loading`，确认框的键是 `confirm` `info` `success` `warning` `error` |
| `autoUnlock` | `true` | 首次用户手势时解锁音频上下文；通知常来自请求拦截器或推送，不解锁就发不出声 |
| `player` | 共享播放器 | 这个服务单独用哪个播放器 |

包装后的服务 `dispose()` 时一并撤掉解锁监听。服务挂在独立的宿主里，拿不到组件树的注入，所以音效开关要么用 `setSoundPlayer` 设置的共享播放器，要么经 `player` 单独传入。

#### 给单个元素配声

```vue
<script setup lang="ts">
import { XhButton } from "@xihan-ui/vue";
import { vSound } from "@xihan-ui/vue/sound";
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 8px">
    <XhButton v-sound variant="solid">默认 click</XhButton>
    <XhButton v-sound="'send'" variant="outline">发送</XhButton>
    <XhButton v-sound="{ sound: 'toggle-on', volume: 0.6 }" variant="outline">
      指定音量
    </XhButton>
    <XhButton v-sound disabled variant="outline">禁用不响</XhButton>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton } from "@xihan-ui/react";
import { useSoundOnPress } from "@xihan-ui/react/sound";

export default function Demo(): ReactNode {
  // useSoundOnPress 返回一个 ref 回调，挂到元素上即配声；不传参就是 click
  const press = useSoundOnPress();
  const send = useSoundOnPress("send");
  const toggle = useSoundOnPress({ sound: "toggle-on", volume: 0.6 });
  const muted = useSoundOnPress();

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <XhButton ref={press} variant="solid">默认 click</XhButton>
      <XhButton ref={send} variant="outline">发送</XhButton>
      <XhButton ref={toggle} variant="outline">指定音量</XhButton>
      <XhButton ref={muted} disabled variant="outline">禁用不响</XhButton>
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 8px">
  <xh-button id="sound-press-default" variant="solid">
    <button data-xh-part="root">默认 click</button>
  </xh-button>
  <xh-button id="sound-press-send" variant="outline">
    <button data-xh-part="root">发送</button>
  </xh-button>
  <xh-button id="sound-press-volume" variant="outline">
    <button data-xh-part="root">指定音量</button>
  </xh-button>
  <xh-button id="sound-press-disabled" disabled variant="outline">
    <button data-xh-part="root">禁用不响</button>
  </xh-button>
</div>

<script type="module">
  import { bindSoundOnPress } from "@xihan-ui/web-components/sound";

  // 挂在元素宿主上：里面按钮的 click 冒泡上来就响，返回值是撤销函数
  bindSoundOnPress(document.getElementById("sound-press-default"));
  bindSoundOnPress(document.getElementById("sound-press-send"), "send");
  bindSoundOnPress(document.getElementById("sound-press-volume"), { sound: "toggle-on", volume: 0.6 });
  bindSoundOnPress(document.getElementById("sound-press-disabled"));
</script>
```

`vSound` 指令的值可以省略（播 `click`）、写语义名，或写 `{ sound, volume, player }`。指令没有全局注册，在用到的组件里导入 `vSound` 即可。

- 监听挂在 `click` 上而不是 `pointerdown`：键盘按 Enter / Space 激活也该发声，按下后拖开取消的不该发声；
- 带 `disabled`、`aria-disabled="true"` 或 `data-disabled` 的元素不发声；
- 值变化时下一次点击就用新值，不用重新绑定。

`getSoundPlayer()` 取共享播放器（没有时建一个默认的），`setSoundPlayer(player)` 换成自己配置的（自动建的那只会被销毁）。

### 在 React 中使用

`@xihan-ui/react/sound` 的服务层与 Vue 同名同形：`getSoundPlayer`、`setSoundPlayer`、`withNotificationSound`、`withDialogSound`，默认映射与选项相同。

给单个元素配声用 `useSoundOnPress(value?)`，返回一个挂到元素 `ref` 上的回调：

```tsx
import { useSoundOnPress } from "@xihan-ui/react/sound";

export function Actions() {
  return (
    <>
      <button type="button" ref={useSoundOnPress()}>提交</button>
      <button type="button" ref={useSoundOnPress("send")}>发送</button>
      <div ref={useSoundOnPress({ sound: "toggle-on", volume: 0.6 })} />
    </>
  );
}
```

传入的值在每次按下时读取：换语义名、音量、播放器都不必解绑重绑，ref 回调本身常驻。给库内组件配声时，把回调挂到它转发的 ref 上；组件不转发 ref 时，包一层自己的元素，声音随这次点击的冒泡触发。

### 在 Web Components 中使用

`@xihan-ui/web-components/sound` 的服务层同样同名同形，包装的是 `@xihan-ui/web-components/services` 建出来的服务：

```ts
import { createSoundPlayer, softSoundTheme } from "@xihan-ui/sound";
import { createDialogService, createNotificationService } from "@xihan-ui/web-components/services";
import { setSoundPlayer, withDialogSound, withNotificationSound } from "@xihan-ui/web-components/sound";

setSoundPlayer(createSoundPlayer({ theme: softSoundTheme, enabled: userPrefs.sound }));

export const toast = withNotificationSound(createNotificationService({ preset: "toast" }));
export const dialog = withDialogSound(createDialogService());
```

给单个元素配声用 `bindSoundOnPress(element, value?)`，返回撤销函数。挂到库内元素（如 `<xh-button>`）的宿主上即可，里面按钮的点击冒泡上来就发声：

```ts
import { bindSoundOnPress } from "@xihan-ui/web-components/sound";

bindSoundOnPress(document.querySelector<HTMLElement>("#submit")!);
bindSoundOnPress(document.querySelector<HTMLElement>("#send")!, "send");
const off = bindSoundOnPress(panel, { sound: "toggle-on", volume: 0.6 });
off(); // 撤掉监听
```

这里的值在绑定时定下，要换语义名或音量就撤掉重绑一次。

三个子入口各持一只共享播放器：同一个页面里同时用了两种框架时，各自的 `setSoundPlayer` 只管自己这一侧。`@xihan-ui/sound` 对适配器是可选 peer，不用这些子入口时应用里不会多出音频引擎。

### 调音

三个包络工厂简化常用形状：

```ts
import { flat, glide, strike } from "@xihan-ui/sound";

strike(0.3, 0.005, 0.2); // 敲击：5ms 起音到 0.3，再 200ms 指数衰减到无声
flat(880); // 恒定值（音高 880Hz）
glide(440, 880, 0.12); // 滑音：120ms 从 440 指数滑到 880
```

层可以叠加：琶音是几层错开 `delay` 的正弦，风声是一层扫频 `lowpass` 的噪声，按键是一层三角波加少量 `highpass` 白噪。可用的原料：振荡器四种波形、白噪与粉噪、双二阶滤波五型、一条共享混响总线。

## 进阶与大型项目建议

- **一个应用一只播放器**。用 `setSoundPlayer` 在入口设好，各处通过子入口取用；不要在组件里各自 `createSoundPlayer`，每只播放器都有自己的音频上下文。
- **接用户偏好**。把开关与音量存在用户设置里，启动时传给 `createSoundPlayer`，用户改动时调 `setEnabled` 与 `setVolume`，立即生效。系统级的静音提示（比如会议中）也走 `setEnabled(false)`。
- **语义名做成契约**。业务代码只写语义名（`send`、`receive`），不直接写配方。换风格就换主题，产品线之间共用一份主题文件。
- **推送类声音先解锁**。消息、来电这类非手势声音，在应用入口用 `attachDocumentSoundUnlock` 或包装服务的 `autoUnlock` 处理好，否则第一条推送可能没声。
- **服务端渲染**。播放器在服务端是空操作，不需要条件判断；但用户偏好要等客户端读到后再 `setEnabled`。
- **测试**。在 Node 或测试环境里 `isAudioSupported()` 为 `false`，播放调用全部空转，不需要模拟 Web Audio。要断言「发了什么声」，给包装服务传一个自己写的 `player` 替身，记录 `play` 的参数即可。

## 扩展与二次开发

### 做调音界面

配方是纯数据：界面编辑一份 `SoundSpec`，每次改动 `player.play(spec)` 试听（直接传配方不节流），保存时存 JSON，载入时经 `clampSpec` 兜底。上面的调音示例就是这么做的。

### 给自己的服务配声

内置的包装函数只认通知与确认框。别的命令式服务（比如自己的全局消息条）可以用框架无关的构件自己接：

```ts
import { attachDocumentSoundUnlock, createSoundServiceController } from "@xihan-ui/sound";
import { getSoundPlayer } from "@xihan-ui/vue/sound";

const controller = createSoundServiceController({
  player: getSoundPlayer(),
  defaults: { saved: "success", failed: "error", synced: null },
  sounds: userOverrides, // 可选，逐项覆盖
  attachUnlock: attachDocumentSoundUnlock, // 首次手势解锁；autoUnlock: false 可关
});

controller.play("saved"); // 映射为 null 的键不发声
controller.dispose(); // 撤掉解锁监听，不销毁播放器
```

`withNotificationSoundService` 与 `withDialogSoundService` 是三个子入口底下共用的装饰器，接受任意形状符合 `NotificationSoundServicePort` / `DialogSoundServicePort` 的服务，返回同类型的新对象；`createSharedSoundPlayerController` 是共享播放器槽；`createSoundEntry` 把这几样打包成一个子入口的全部接线。自己为别的框架写适配时，照着这三个子入口的做法调 `createSoundEntry()` 即可。

### 给元素配声的原语

`resolveSoundPressOptions(value)` 把字符串简写、对象或空值统一成 `{ sound, volume?, player? }`（缺省 `sound` 为 `click`）；`isSoundTargetDisabled(element)` 按 `disabled`、`aria-disabled="true"`、`data-disabled` 判断禁用。自己写指令或钩子时用这两个，口径就与内置的一致。

## 常见问题

**页面加载后第一条通知没有声音？**
音频上下文还没被用户手势解锁。包装服务默认会在首次手势时解锁；自己用播放器时调 `unlock()`。在用户交互之前到达的声音，浏览器本来就不允许播放。

**快速连点只响了一声？**
同名声音有 50 毫秒的节流，避免叠成一团。需要更密时调小 `throttle`。

**换了 `setSoundPlayer`，Web Components 那边还是旧主题？**
三个子入口各有一只共享播放器，分别设置。

**`v-sound` 用了没反应？**
检查元素是否带了禁用标记，以及播放器 `isEnabled()` 是否为 `true`；指令要在组件里导入，没有全局注册。

## 延伸阅读

- [命令式服务](/runtime/services)：被包装的通知与确认框服务
- [背景层](./backgrounds)：同为可选能力层，视觉上的对应物
- [MDN：Web Audio API](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Audio_API)
- [MDN：自动播放指南](https://developer.mozilla.org/zh-CN/docs/Web/Media/Guides/Autoplay)
- [维基百科：包络](https://zh.wikipedia.org/wiki/%E5%8C%85%E7%BB%9C)
