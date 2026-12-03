<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 三类代码在什么时候进页面，各自用什么量
const columns = [
  {
    title: "首屏同步加载",
    tone: "xd-box--brand",
    items: ["主入口按名字导入的组件（摇树后）", "按用到的组件注入的皮肤与令牌", "语言包等用到的子入口"],
    check: "vite build 的产物清单",
  },
  {
    title: "第一次用到时才加载",
    tone: "xd-box--soft",
    items: ["浮层按需块：消解层、焦点域、滚动锁、Portal 视觉桥", "定位引擎、浮层自绘滚动条", "virtual 打开后的虚拟化内核", "代码视图的着色器"],
    check: "开发者工具的网络面板",
  },
  {
    title: "只在开发期",
    tone: "xd-box--dashed",
    items: ["漏引探测", "诊断通道的控制台输出"],
    check: "在产物里搜它的提示文字",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-row xd-row--stretch">
      <div v-for="column in columns" :key="column.title" class="xd-col xd-flex-1 xd-gap-sm">
        <div class="xd-label">
          {{ column.title }}
        </div>
        <div class="xd-box xd-col xd-gap-sm xd-flex-1" :class="column.tone">
          <div v-for="item in column.items" :key="item" class="xd-sub">
            {{ item }}
          </div>
        </div>
        <span class="xd-tag xd-tag--muted">怎么量：{{ column.check }}</span>
      </div>
    </div>
  </DiagramFrame>
</template>
