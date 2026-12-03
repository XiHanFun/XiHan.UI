<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 四条路线：改动落在哪一层、要写什么、升级时要盯什么；从上到下改动面与成本递增
const routes = [
  {
    title: "自定义皮肤",
    surface: "只动 CSS",
    writes: "覆盖槽、xihan.overrides 里的规则，或整套换皮只留令牌",
    watch: "覆盖槽与部件名受版本政策约束",
    cost: "低",
  },
  {
    title: "Family Recipe",
    surface: "CSS + 家族配方",
    writes: "改配方读的语义令牌；自己的组件借用家族样式",
    watch: "一处改动波及整个家族",
    cost: "低到中",
  },
  {
    title: "包装或扩展现有组件",
    surface: "应用代码里加一层组件",
    writes: "透传 props、事件与插槽，只加业务那部分",
    watch: "库组件 props 的变动",
    cost: "中",
  },
  {
    title: "新组件或新元素",
    surface: "行为 + 结构 + 样式全自己写",
    writes: "headless 的 useXxx 自绘，或按编写自己的元素写一个元素",
    watch: "键盘、ARIA 与三端一致都由自己负责",
    cost: "高",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <template v-for="(route, index) in routes" :key="route.title">
        <DiagramArrow v-if="index > 0" dir="down" label="改动面变大" dashed />
        <div class="xd-row xd-row--stretch" style="width: 100%">
          <div class="xd-box xd-col xd-gap-sm" :class="index === 0 ? 'xd-box--brand' : 'xd-box--soft'" style="width: 180px">
            <span class="xd-title">{{ route.title }}</span>
            <span class="xd-tag" :class="index < 2 ? 'xd-tag--brand' : 'xd-tag--muted'">成本 {{ route.cost }}</span>
          </div>
          <div class="xd-box xd-col xd-gap-sm xd-flex-1">
            <span class="xd-label">{{ route.surface }}</span>
            <span class="xd-sub">{{ route.writes }}</span>
            <span class="xd-sub">升级时盯：{{ route.watch }}</span>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
