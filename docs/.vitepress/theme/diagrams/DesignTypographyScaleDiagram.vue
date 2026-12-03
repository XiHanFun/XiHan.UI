<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 字号阶梯从小到大一档一行：左边按真实字号画一个样字，中间是原语，右边是取用它的语义角色
const steps = [
  { name: "xs", px: 12, roles: "--xh-text-caption-size · --xh-control-caption-sm", brand: false },
  { name: "sm", px: 13, roles: "--xh-text-secondary-size · --xh-control-font-sm", brand: false },
  { name: "md", px: 14, roles: "--xh-text-body-size · --xh-text-label-size · --xh-control-font-md", brand: true },
  { name: "lg", px: 16, roles: "--xh-text-heading-3-size · --xh-control-font-lg", brand: false },
  { name: "xl", px: 20, roles: "--xh-text-heading-2-size", brand: false },
  { name: "2xl", px: 24, roles: "--xh-text-heading-1-size", brand: false },
  { name: "3xl", px: 28, roles: "--xh-text-display-size", brand: false },
  { name: "4xl", px: 32, roles: "Typography 长文 h2", brand: false },
  { name: "5xl", px: 36, roles: "Typography 长文 h1", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-grid scale">
        <span class="xd-label">样字</span>
        <span class="xd-label">--xh-font-size-*</span>
        <span class="xd-label">语义角色</span>
      </div>
      <div v-for="step in steps" :key="step.name" class="xd-grid scale" :class="{ 'scale--base': step.brand }">
        <span class="sample" :style="{ fontSize: `${step.px}px` }">字 Aa</span>
        <span class="xd-code">{{ step.name }} · {{ step.px }}px</span>
        <span class="xd-sub xd-code">{{ step.roles }}</span>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.scale {
  grid-template-columns: 120px 96px 1fr;
  align-items: baseline;
  gap: 12px;
  padding: 2px 8px;
  border-radius: var(--xh-shape-control);
}

.scale--base {
  background: var(--vp-c-brand-soft);
}

.sample {
  color: var(--vp-c-text-1);
  line-height: 1.25;
  white-space: nowrap;
}
</style>
