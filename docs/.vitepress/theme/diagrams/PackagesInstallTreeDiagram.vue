<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 照各包 package.json 的 dependencies 画：装一个适配器、装皮肤分别会带进来什么
const adapterDeps = [
  { name: "headless", deps: ["core", "motion", "pointer", "viz", "expression"] },
  { name: "position", deps: ["core"] },
  { name: "core", deps: ["motion"] },
  { name: "pointer", deps: [] },
  { name: "expression", deps: [] },
];
const standalone = ["motion", "pointer", "viz", "expression", "markdown", "xlsx", "icons", "cli"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="540px">
    <div class="xd-col">
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--brand xd-col xd-gap-sm" style="width: 180px">
          <div class="xd-title">
            适配器
          </div>
          <div class="xd-code">
            vue · react · web-components
          </div>
          <div class="xd-sub">
            三者的 dependencies 完全相同
          </div>
        </div>
        <DiagramArrow label="dependencies" />
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div v-for="dep in adapterDeps" :key="dep.name" class="xd-row xd-gap-sm">
            <span class="xd-tag xd-tag--brand xd-code">{{ dep.name }}</span>
            <template v-if="dep.deps.length">
              <DiagramArrow :length="20" />
              <span v-for="sub in dep.deps" :key="sub" class="xd-tag xd-code">{{ sub }}</span>
            </template>
            <span v-else class="xd-sub">零依赖</span>
          </div>
        </div>
      </div>

      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--dashed xd-flex-1">
          <div class="xd-label">
            peer（项目自带）
          </div>
          <div class="xd-sub">
            vue 适配器要 vue；react 适配器要 react 与 react-dom；web-components 没有框架 peer
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-flex-1">
          <div class="xd-label">
            可选 peer（用到才装）
          </div>
          <div class="xd-code">
            backgrounds · sound · code-highlight
          </div>
        </div>
      </div>

      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-label" style="width: 96px">皮肤</span>
        <span class="xd-tag xd-code">styles</span>
        <DiagramArrow :length="20" />
        <span class="xd-tag xd-code">tokens</span>
        <DiagramArrow :length="20" />
        <span class="xd-tag xd-code">core</span>
        <DiagramArrow :length="20" />
        <span class="xd-tag xd-code">motion</span>
        <span class="xd-sub">styles 只为 @import 令牌产物而依赖 tokens</span>
      </div>

      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-label" style="width: 96px">零依赖的包</span>
        <span v-for="name in standalone" :key="name" class="xd-tag xd-tag--muted xd-code">{{ name }}</span>
      </div>
    </div>
  </DiagramFrame>
</template>
