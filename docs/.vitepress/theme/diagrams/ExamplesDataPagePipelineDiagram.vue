<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 三列是三种取数方式：谁算筛选、排序与切页，表格收什么，宿主要做什么；左列是示例的写法
const modes = [
  {
    name: "手写结构",
    note: "示例的写法",
    who: "宿主在内存里算",
    feed: ["columns", "rows", "sort", "selection"],
    host: ["筛选 → 排序链 → 切页", "条件一变 page 归 1", "分页组件另放一组"],
    brand: true,
  },
  {
    name: "数据驱动",
    note: "data + pagination",
    who: "表格自己算",
    feed: ["columns", "data", "pagination"],
    host: ["只交整份数据", "筛选值一变自动回第 1 页", "表后自带分页"],
    brand: false,
  },
  {
    name: "远程",
    note: "data + remote",
    who: "服务端算",
    feed: ["data（一页）", "recordCount", "page", "sort"],
    host: ["监听排序、筛选、页码变化", "取数后写回 data", "取数期间置 loading"],
    brand: false,
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-grid xd-gap-sm" style="grid-template-columns: repeat(3, 1fr)">
      <div v-for="mode in modes" :key="mode.name" class="xd-col xd-gap-sm">
        <div class="xd-box" :class="mode.brand ? 'xd-box--brand' : 'xd-box--soft'">
          <div class="xd-title">
            {{ mode.name }}
          </div>
          <div class="xd-sub xd-code">
            {{ mode.note }}
          </div>
          <span class="xd-tag" :class="{ 'xd-tag--brand': mode.brand }">{{ mode.who }}</span>
        </div>
        <DiagramArrow dir="down" :length="18" label="表格收" />
        <div class="xd-box">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="prop in mode.feed" :key="prop" class="xd-tag xd-code">{{ prop }}</span>
          </div>
        </div>
        <DiagramArrow dir="down" :length="18" label="宿主做" />
        <div class="xd-box xd-box--dashed">
          <div v-for="item in mode.host" :key="item" class="xd-sub">
            {{ item }}
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
