<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 三条路线各自按顺序读的页，最后一格是读完能做到的事
const routes = [
  {
    title: "小型项目",
    tag: "约两小时",
    steps: ["安装与接入", "快速上手", "小型项目：一页跑起来"],
    outcome: "一个带中文文案与明暗切换的页面",
  },
  {
    title: "大型项目",
    tag: "约两天",
    steps: ["小型项目路线", "全局配置 · 设计令牌与主题", "大型项目的组织", "服务端渲染 · 性能"],
    outcome: "包装层、主题桥、按需样式与测试约定",
  },
  {
    title: "二次开发",
    tag: "按改动面",
    steps: ["皮肤与样式分层", "组件家族与模式", "Headless 组件", "二次开发"],
    outcome: "换皮、包组件，或在 headless 上写新组件",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-row xd-row--stretch xd-gap-lg">
      <div v-for="route in routes" :key="route.title" class="xd-col xd-col--center xd-flex-1">
        <div class="xd-row xd-gap-sm">
          <span class="xd-title">{{ route.title }}</span>
          <span class="xd-tag xd-tag--muted">{{ route.tag }}</span>
        </div>
        <template v-for="(step, index) in route.steps" :key="step">
          <DiagramArrow v-if="index > 0" dir="down" />
          <div class="xd-box xd-center" style="width: 100%">
            {{ step }}
          </div>
        </template>
        <DiagramArrow dir="down" label="读完" />
        <div class="xd-box xd-box--brand xd-center" style="width: 100%">
          <div class="xd-sub">
            {{ route.outcome }}
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
