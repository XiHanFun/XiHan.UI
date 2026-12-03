<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// ui/ 工作区的三份配置各管什么，下面一行是 turbo 按 ^build 排出的构建先后
const files = [
  { file: "pnpm-workspace.yaml", what: "packages/*/* 与 tooling/* 是工作区成员；catalog 写第三方依赖的唯一版本" },
  { file: "packages/…/package.json", what: "内部依赖写 workspace:^，第三方依赖写 catalog:，不内联版本号" },
  { file: "turbo.json", what: "build 依赖 ^build：先建它依赖的包；inputs 没变就直接取缓存" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div v-for="item in files" :key="item.file" class="xd-grid xd-box" style="grid-template-columns: 12rem 1fr; align-items: center">
        <span class="xd-code xd-brand-text">{{ item.file }}</span>
        <span>{{ item.what }}</span>
      </div>
      <div class="xd-label" style="margin-top: 6px">
        在 ui/ 下 pnpm build 时 turbo 排出的先后（节选）
      </div>
      <div class="xd-row xd-row--center xd-row--wrap">
        <span class="xd-box xd-box--brand xd-code">core</span>
        <DiagramArrow />
        <span class="xd-box xd-box--brand xd-code">headless</span>
        <DiagramArrow />
        <span class="xd-box xd-box--brand xd-code">vue · react · web-components</span>
      </div>
    </div>
  </DiagramFrame>
</template>
