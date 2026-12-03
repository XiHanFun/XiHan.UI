<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左：间距阶梯按 4 倍放大画成条，半阶补偿用虚线；右：控件三档高度按 1:1 画出两种密度
const spaces = [
  { name: "0_5", px: 2, half: true, use: "图标基线补偿" },
  { name: "1", px: 4, half: false, use: "紧挨：图标贴文字" },
  { name: "1_5", px: 6, half: true, use: "紧凑控件补偿" },
  { name: "2", px: 8, half: false, use: "组内相邻：标签与控件" },
  { name: "2_5", px: 10, half: true, use: "几何补偿" },
  { name: "3", px: 12, half: false, use: "控件行内内衬 md" },
  { name: "4", px: 16, half: false, use: "不同信息组之间" },
  { name: "5", px: 20, half: false, use: "表单字段之间" },
  { name: "6", px: 24, half: false, use: "区块之间" },
  { name: "8", px: 32, half: false, use: "页面级分段" },
];
const heights = [
  { size: "sm", comfortable: 28, compact: 24 },
  { size: "md", comfortable: 32, compact: 28 },
  { size: "lg", comfortable: 36, compact: 32 },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-row xd-row--stretch xd-gap-lg">
      <div class="xd-col xd-gap-sm xd-flex-1">
        <div class="xd-label">
          间距阶梯 --xh-space-*（按 4 倍放大）
        </div>
        <div v-for="item in spaces" :key="item.name" class="xd-grid ladder">
          <span class="xd-code">{{ item.name }}</span>
          <span class="xd-code">{{ item.px }}px</span>
          <div class="track">
            <div class="bar" :class="{ 'bar--half': item.half }" :style="{ width: `${item.px * 4}px` }" />
          </div>
          <span class="xd-sub">{{ item.use }}</span>
        </div>
      </div>
      <div class="xd-col xd-gap-sm">
        <div class="xd-label">
          控件高度 --xh-control-h-*（1:1）
        </div>
        <div class="xd-row xd-gap-sm heights">
          <div v-for="item in heights" :key="item.size" class="xd-col xd-col--center xd-gap-sm">
            <div class="ctl ctl--brand" :style="{ height: `${item.comfortable}px` }">
              {{ item.comfortable }}
            </div>
            <div class="ctl" :style="{ height: `${item.compact}px` }">
              {{ item.compact }}
            </div>
            <span class="xd-code">{{ item.size }}</span>
          </div>
        </div>
        <div class="xd-row xd-gap-sm">
          <span class="xd-tag xd-tag--brand">comfortable</span>
          <span class="xd-tag">compact</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.ladder {
  grid-template-columns: 28px 36px 132px 1fr;
  align-items: center;
  gap: 8px;
}

.track {
  display: flex;
  align-items: center;
  height: 12px;
}

.bar {
  height: 10px;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: var(--xh-shape-control);
  background: var(--vp-c-brand-soft);
}

.bar--half {
  border-style: dashed;
  background: transparent;
}

.heights {
  align-items: flex-end;
}

.ctl {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--xh-shape-control);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
}

.ctl--brand {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-text-1);
}
</style>
