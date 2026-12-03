<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左边是表头树，右边是 headerRows 展开后的两行三列：区域没有下级，向内占满两层；2026 年横跨两个叶子
const cells = [
  { text: "区域", area: "1 / 1 / 3 / 2", brand: true },
  { text: "2026 年", area: "1 / 2 / 2 / 4", brand: true },
  { text: "一季度", area: "2 / 2 / 3 / 3", brand: false },
  { text: "二季度", area: "2 / 3 / 3 / 4", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-row xd-row--center">
      <div class="xd-box xd-flex-1">
        <div class="xd-label">
          表头树
        </div>
        <div class="xd-col xd-gap-sm">
          <div class="xd-row xd-gap-sm">
            <span class="xd-tag xd-tag--brand">区域</span>
            <span class="xd-sub">没有下级</span>
          </div>
          <div class="xd-row xd-gap-sm">
            <span class="xd-tag xd-tag--brand">2026 年</span>
            <span class="xd-sub">span 缺省 1</span>
          </div>
          <div class="xd-row xd-gap-sm" style="padding-left: 24px;">
            <span class="xd-tag">一季度</span>
            <span class="xd-tag">二季度</span>
          </div>
        </div>
      </div>
      <DiagramArrow label="headerRows" />
      <div class="xd-box xd-flex-1">
        <div class="xd-label">
          rows 与 merges
        </div>
        <div class="xd-grid" style="grid-template-columns: repeat(3, 1fr); grid-template-rows: auto auto;">
          <div
            v-for="cell in cells"
            :key="cell.text"
            class="xd-box xd-center"
            :class="{ 'xd-box--soft': cell.brand }"
            :style="{ gridArea: cell.area }"
          >
            {{ cell.text }}
          </div>
        </div>
        <div class="xd-sub xd-code">
          A1:A2、B1:C1；depth 2，breadth 3
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
