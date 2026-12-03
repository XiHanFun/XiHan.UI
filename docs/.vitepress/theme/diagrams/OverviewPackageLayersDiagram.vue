<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 层号与成员照 ui/tooling/eslint-config/src/layers.json；engine 组（每个适配器的硬依赖）标品牌色
interface Pkg { name: string; engine?: boolean }
const layers: { level: number; packages: Pkg[]; note: string }[] = [
  {
    level: 5,
    packages: [{ name: "designer-shell" }, { name: "cli" }],
    note: "设计器零件建在 web-components 之上；cli 不依赖任何库包",
  },
  {
    level: 4,
    packages: [{ name: "vue" }, { name: "react" }, { name: "web-components" }],
    note: "三个适配器互不依赖，按宿主选一个",
  },
  {
    level: 3,
    packages: [{ name: "headless", engine: true }, { name: "styles" }, { name: "backgrounds" }],
    note: "styles 是纯 CSS，不依赖任何 JS 包",
  },
  {
    level: 2,
    packages: [
      { name: "position", engine: true },
      { name: "tokens" },
      { name: "code-highlight" },
      { name: "chat-stream" },
      { name: "markdown" },
      { name: "sound" },
      { name: "animations" },
      { name: "designer-kit" },
    ],
    note: "建在第 1 层之上的单项能力",
  },
  {
    level: 1,
    packages: [
      { name: "core", engine: true },
      { name: "motion", engine: true },
      { name: "pointer", engine: true },
      { name: "viz", engine: true },
      { name: "expression", engine: true },
      { name: "icons" },
      { name: "xlsx" },
    ],
    note: "同层之间只有 core → motion 一条依赖",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(layer, i) in layers" :key="layer.level">
        <DiagramArrow v-if="i > 0" dir="down" :length="16" label="只能向下依赖" />
        <div class="xd-band">
          <span class="xd-band__label">第 {{ layer.level }} 层</span>
          <div class="xd-flex-1 xd-col xd-gap-sm">
            <div class="xd-row xd-row--wrap xd-gap-sm">
              <span
                v-for="pkg in layer.packages"
                :key="pkg.name"
                class="xd-tag xd-code"
                :class="{ 'xd-tag--brand': pkg.engine }"
              >{{ pkg.name }}</span>
            </div>
            <div class="xd-sub">
              {{ layer.note }}
            </div>
          </div>
        </div>
      </template>
      <div class="xd-row xd-row--wrap xd-gap-sm xd-sub">
        <span class="xd-tag xd-tag--brand xd-code">engine</span>
        <span>装任何一个适配器都会自动带进来</span>
        <span class="xd-tag xd-code">其余</span>
        <span>按需安装</span>
      </div>
    </div>
  </DiagramFrame>
</template>
