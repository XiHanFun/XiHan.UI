<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一层一行：左边是层名，右边先写这一层做什么，再写它的令牌写法。
// 原语与语义两层是令牌产物，标品牌色；后两层是皮肤与使用者的槽
const steps = [
  { layer: "品牌", title: "一枚种子色，或一档预设", code: "registerBrand('acme', '#16a34a') · data-brand='green'", brand: false },
  { layer: "原语", title: "11 档梯度，种子锚在 600 档，明度曲线沿用基线", code: "--xh-color-brand-50 … --xh-color-brand-950", brand: true },
  { layer: "语义", title: "按明暗与对比度档指向某一档原语", code: "--xh-bg-brand: var(--xh-color-brand-600)", brand: true },
  { layer: "组件槽", title: "使用者改一类组件，没写时回退到语义令牌", code: "--xh-button-bg · --xh-dialog-max-w", brand: false },
  { layer: "私有槽", title: "皮肤内部：状态只改它，不对外", code: "--xh-_toggle-bg-on", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="460px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="i">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label">{{ step.layer }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub xd-code">
              {{ step.code }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
