<script setup lang="ts">
import { computed } from "vue";

// 盒子之间的一支箭头：横向用在 xd-row 里，纵向用在 xd-col 里；label 写在箭杆旁边。
const props = withDefaults(defineProps<{
  dir?: "right" | "left" | "down" | "up" | "both";
  label?: string;
  dashed?: boolean;
  /** 箭杆长度（px），横向缺省 36、纵向缺省 24 */
  length?: number;
}>(), {
  dir: "right",
  label: undefined,
  dashed: false,
  length: undefined,
});

const vertical = computed(() => props.dir === "down" || props.dir === "up");
const size = computed(() => props.length ?? (vertical.value ? 24 : 36));
const path = computed(() => {
  const n = size.value;
  switch (props.dir) {
    case "left":
      return { line: `M${n - 1} 6 H2`, head: "M7 1 L1 6 L7 11" };
    case "down":
      return { line: `M6 1 V${n - 2}`, head: `M1 ${n - 7} L6 ${n - 1} L11 ${n - 7}` };
    case "up":
      return { line: `M6 ${n - 1} V2`, head: "M1 7 L6 1 L11 7" };
    case "both":
      return { line: `M2 6 H${n - 2}`, head: `M7 1 L1 6 L7 11 M${n - 7} 1 L${n - 1} 6 L${n - 7} 11` };
    default:
      return { line: `M1 6 H${n - 2}`, head: `M${n - 7} 1 L${n - 1} 6 L${n - 7} 11` };
  }
});
</script>

<template>
  <span class="xd-arrow" :class="{ 'xd-arrow--vertical': vertical }">
    <svg
      :width="vertical ? 12 : size"
      :height="vertical ? size : 12"
      :viewBox="vertical ? `0 0 12 ${size}` : `0 0 ${size} 12`"
      aria-hidden="true"
    >
      <path :d="path.line" :stroke-dasharray="dashed ? '4 3' : undefined" />
      <path :d="path.head" />
    </svg>
    <span v-if="label" class="xd-arrow__label">{{ label }}</span>
  </span>
</template>
