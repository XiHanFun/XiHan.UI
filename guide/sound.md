来源：https://ui.docs.xihanfun.com/guide/sound

# 声音层

`@xihan-ui/sound` 是一层纯 Web Audio 的程序化 UI 音效：零音频文件、零第三方依赖、框架无关。点击、成功、报错等提示音不是加载 MP3，而是在播放瞬间用振荡器与噪声实时合成：整个包比一个音频文件更小。

它是独立的：不依赖任何适配器，任何框架（或无框架）都可直接安装使用。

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

## 声音是配方，不是文件

一段声音是一份可 JSON 序列化的声明式配方（`SoundSpec`）：若干并行发声层，每层一条增益包络，可带音高包络、滤波与混响送出；要循环播放的再带一个循环周期 `period`。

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

配方是纯数据，这带来三点：主题可以整套替换、用户配置可以持久化再回放、调音界面可以直接编辑它，例如：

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

播放前配方一律经过一道钳制（`clampSpec`）：越界钳住、类型不符回落、未知形态丢弃，异常数据不会导致播放失败，也不会产出刺耳或超长的声音。

## 语义名与主题

主题把语义名映射到配方。内置 16 个语义名：

`click` `tap` `toggle-on` `toggle-off` `open` `close` `success` `error` `warning` `info` `notification` `send` `receive` `complete` `ring` `ringback`

其中 `ring`（来电）与 `ringback`（回铃，等对方接听）是给[循环播放](#循环播放)用的长音，配方带循环周期；其余都是一次性的提示音。`receive`（收到消息）与 `notification`（站内通知）在每套主题里都刻意拉开：同一个界面里两者常常前后脚到，得一听就分得出来。

内置三套主题，每套都覆盖全部语义名：

| 主题 | 性格 |
| --- | --- |
| `defaultSoundTheme` | 清亮乐音系：C 大调琶音、高频短敲、适度混响 |
| `minimalSoundTheme` | 短促干净、无混响，整段不超过 0.3 秒，只标记事件不渲染情绪 |
| `softSoundTheme` | 低音区正弦、慢起音、厚混响，提示可被听见但不惊扰 |

自定义主题即普通对象展开：

```ts
import { defaultSoundTheme, defineSoundTheme } from "@xihan-ui/sound";

const mine = defineSoundTheme({
  ...defaultSoundTheme,
  click: ding, // 替换一个，其余沿用
});
```

## 基础用法

```ts
import { createSoundPlayer, softSoundTheme } from "@xihan-ui/sound";

const sound = createSoundPlayer({
  volume: 0.5, // 主音量 0..1
  enabled: true, // 接入用户偏好，不替最终用户决定
  throttle: 50, // 同名声音的最小重触发间隔（毫秒）
});

sound.play("success");
sound.play("click", { volume: 0.5 }); // 单次音量系数
sound.play(ding); // 配方对象直接播放，不经过主题

sound.setTheme(softSoundTheme);
sound.setVolume(0.3);
sound.setEnabled(false);
sound.dispose();
```

## 循环播放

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

- 每一遍提前在音频时钟上排好，计时器只负责往后续排：后台页签的计时器被浏览器放慢到一秒一次也不断档，页面最小化时来电照样连着响；
- `stop` 让正在响的那一遍淡出，排好还没响的几遍不再出声；
- 上下文被挂起时不排，等恢复了从头响，不会把错过的几遍一口气补出来；
- `setEnabled(false)` 与 `dispose()` 停下正在响的全部循环；循环不参与同名节流。

音频上下文惰性创建：首次实际播放时才创建，从不发声的页面不为它付出任何代价。SSR 或没有 Web Audio 的环境中所有调用静默退化为空操作，不需要条件守卫。

## 在 Vue 中使用

Vue 侧的适配放在单独的子入口 `@xihan-ui/vue/sound`，两种用法：给命令式反馈服务配声，或给单个元素配声。

### 给通知与确认框配声

`withNotificationSound` / `withDialogSound` 包装现有的服务，调用点不需修改：

```ts
import { createSoundPlayer, softSoundTheme } from "@xihan-ui/sound";
import { createDialogService, createNotificationService } from "@xihan-ui/vue";
import { setSoundPlayer, withDialogSound, withNotificationSound } from "@xihan-ui/vue/sound";

// 更换主题、接入用户偏好；不设置时使用默认播放器
setSoundPlayer(createSoundPlayer({ theme: softSoundTheme, enabled: userPrefs.sound }));

export const toast = withNotificationSound(createNotificationService({ preset: "toast" }));
export const dialog = withDialogSound(createDialogService());

toast.success("已保存"); // 视觉 + 听觉，返回值与原服务完全一致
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
| `toast.info/success/warning/danger` | 同名语义声（`danger` 对应 `error`） |
| `toast.loading` | 不发声（加载中只是过渡态） |
| `toast.update(id, { tone })` | 新语气的声音，`loading: true` 仍开启时除外：上传完成时应发声，修改文案不应发声 |
| `dialog.confirm` | `open` |
| `dialog.info/success/warning/error` | 同名语义声 |
| 关闭、消失 | 不发声 |

逐项改写，传 `null` 即该类静音：

```ts
withNotificationSound(createNotificationService({ preset: "toast" }), {
  sounds: { success: "complete", danger: null },
});
```

这两个服务挂在 body 下的独立应用中，无法获取组件树的注入：音效开关要么使用 `setSoundPlayer` 设置的播放器，要么通过 `options.player` 单独传入。

服务默认在首次用户手势时解锁音频上下文（`autoUnlock`），因为通知常来自请求拦截器或推送等非手势场景，不解锁则无法发声。

### 给单个元素配声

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

指令挂在 `click` 上而不是 `pointerdown`：键盘按 Enter / Space 激活也应发声，按下后拖开取消的不应发声。带 `disabled` / `aria-disabled` / `data-disabled` 的元素不发声。

`@xihan-ui/sound` 是可选 peer：不安装时主入口不引用它，应用中不会多出音频引擎。

## 在 React 中使用

React 侧的适配同样放在单独的子入口 `@xihan-ui/react/sound`。服务层与 Vue 完全同名同形：

```ts
import { createDialogService, createNotificationService } from "@xihan-ui/react";
import { setSoundPlayer, withDialogSound, withNotificationSound } from "@xihan-ui/react/sound";
import { createSoundPlayer, softSoundTheme } from "@xihan-ui/sound";

// 更换主题、接入用户偏好；不设置时使用默认播放器
setSoundPlayer(createSoundPlayer({ theme: softSoundTheme, enabled: userPrefs.sound }));

export const toast = withNotificationSound(createNotificationService({ preset: "toast" }));
export const dialog = withDialogSound(createDialogService());

toast.success("已保存"); // 视觉 + 听觉，返回值与原服务完全一致
await dialog.confirm({ title: "删除这条记录？" });
```

默认映射、逐项改写与 `autoUnlock` 的口径与上表一致：两侧包装的是同一份语义。

给单个元素配声的方式不同：指令是 Vue 独有的介质，React 侧对应的是 `useSoundOnPress`，返回一个挂到元素 `ref` 上的回调：

```tsx
import { useSoundOnPress } from "@xihan-ui/react/sound";

<>
  <button ref={useSoundOnPress()}>提交</button>
  <button ref={useSoundOnPress("send")}>发送</button>
  <div ref={useSoundOnPress({ sound: "toggle-on", volume: 0.6 })} />
</>;
```

监听同样挂在 `click` 上而不是 `pointerdown`：键盘按 Enter / Space 激活也应发声，按下后拖开取消的不应发声。带 `disabled` / `aria-disabled` / `data-disabled` 的元素不发声。

传入的值每次渲染时读取：更换语义名、音量、播放器都不必解绑重绑，按下时取当前值。ref 回调本身常驻，React 不会因重渲染反复解绑重绑。

给库内组件配声时，把回调挂到它转发的 ref 上；组件不转发 ref 时，包一层自己的元素，声音随该次点击的冒泡触发。

## 在 Web Components 中使用

自定义元素这一侧的适配放在子入口 `@xihan-ui/web-components/sound`。服务层与 Vue、React 同名同形，包装的是 `@xihan-ui/web-components/services` 建出来的服务：

```ts
import { createSoundPlayer, softSoundTheme } from "@xihan-ui/sound";
import { createDialogService, createNotificationService } from "@xihan-ui/web-components/services";
import { setSoundPlayer, withDialogSound, withNotificationSound } from "@xihan-ui/web-components/sound";

// 更换主题、接入用户偏好；不设置时使用默认播放器
setSoundPlayer(createSoundPlayer({ theme: softSoundTheme, enabled: userPrefs.sound }));

export const toast = withNotificationSound(createNotificationService({ preset: "toast" }));
export const dialog = withDialogSound(createDialogService());
```

默认映射、逐项改写与 `autoUnlock` 的口径与上表一致。

给单个元素配声用 `bindSoundOnPress`，返回撤销函数。挂到库内元素（如 `<xh-button>`）的宿主上即可，里面按钮的 click 冒泡上来就发声：

```ts
import { bindSoundOnPress } from "@xihan-ui/web-components/sound";

bindSoundOnPress(document.querySelector("#submit"));
bindSoundOnPress(document.querySelector("#send"), "send");
const off = bindSoundOnPress(panel, { sound: "toggle-on", volume: 0.6 });
off(); // 撤掉监听
```

监听同样挂在 `click` 上，禁用的元素不发声。值在绑定时定下，要换语义名或音量就撤掉重绑一次。

三个子入口各持一只共享播放器：同一页面里同时用了两种框架时，各自的 `setSoundPlayer` 只管自己这一侧。

## 自动播放策略

浏览器要求用户先与页面交互，音频上下文才允许发声。播放器的处理：

- 点击、切换这类手势触发的声音天然合规：手势本身已解锁上下文；
- 上下文仍被挂起时，只保留最近一声待发，恢复后补发该声，不会把积压的提示音一次全部播放；
- 通知这类非手势的声音需要发声时，需在任意一次用户手势中先调用 `sound.unlock()` 提前解锁。

```ts
// 应用入口处：首次交互解锁，之后 SignalR 推送的通知即可发声
window.addEventListener("pointerdown", () => sound.unlock(), { once: true });
```

声音默认是打扰。把 `enabled` 与音量接入用户偏好并持久化，优先提供关闭入口：这是应用的责任，播放器只负责让开关随时生效。

## 调音

三个包络工厂简化常用形状：

```ts
import { flat, glide, strike } from "@xihan-ui/sound";

strike(0.3, 0.005, 0.2); // 敲击：5ms 起音到 0.3，再 200ms 指数衰减
flat(880); // 恒定值（音高 880Hz）
glide(440, 880, 0.12); // 滑音：120ms 从 440 滑到 880
```

层可以叠加：琶音是几层错开 `delay` 的正弦，风声是一层扫频 lowpass 的噪声，按键是一层三角波加少量 highpass 白噪。配方可用的原料：振荡器四种波形、白噪与粉噪、双二阶滤波五型（`lowpass` `highpass` `bandpass` `notch` `peaking`）、共享混响总线，整包不到 6 kB。

## 相关

- [背景层](./backgrounds)：同为 `features/` 组的可选能力层，视觉对偶
