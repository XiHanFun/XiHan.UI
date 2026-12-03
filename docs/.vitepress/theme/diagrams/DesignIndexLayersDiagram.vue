<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下是令牌与样式的四层，每层右边写它在代码里的样子；语义层受视觉环境切换，标品牌色
const layers = [
  { layer: "原语令牌", title: "色板、间距阶梯、圆角种子、时长基数", code: "--xh-color-indigo-600 · --xh-space-4 · --xh-radius-seed", brand: false },
  { layer: "语义令牌", title: "按用途命名，随明暗、密度、对比度换值", code: "--xh-bg-surface · --xh-fg-default · --xh-shape-control", brand: true },
  { layer: "家族配方", title: "同一家族共用的尺寸、状态阶梯与焦点", code: "data-xh-action-control · data-xh-field-chrome", brand: false },
  { layer: "组件覆盖槽", title: "每个组件公开的样式入口，缺省取配方", code: "--xh-button-bg → --xh-_action-variant-bg-rest", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(item, i) in layers" :key="item.layer">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': item.brand }">
          <span class="xd-band__label">{{ item.layer }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ item.title }}
            </div>
            <div class="xd-sub xd-code">
              {{ item.code }}
            </div>
          </div>
        </div>
      </template>
      <DiagramArrow dir="down" :length="18" label="同一份 CSS" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1 xd-center">
          Vue
        </div>
        <div class="xd-box xd-flex-1 xd-center">
          React
        </div>
        <div class="xd-box xd-flex-1 xd-center">
          Web Components
        </div>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-label">八条视觉环境轴：</span>
        <span class="xd-tag xd-tag--brand">data-theme</span>
        <span class="xd-tag xd-tag--brand">data-brand</span>
        <span class="xd-tag xd-tag--brand">data-density</span>
        <span class="xd-tag xd-tag--brand">data-contrast</span>
        <span class="xd-tag xd-tag--brand">data-motion</span>
        <span class="xd-tag xd-tag--brand">data-transparency</span>
        <span class="xd-tag xd-tag--brand">data-material</span>
        <span class="xd-tag xd-tag--brand">dir</span>
      </div>
    </div>
  </DiagramFrame>
</template>
