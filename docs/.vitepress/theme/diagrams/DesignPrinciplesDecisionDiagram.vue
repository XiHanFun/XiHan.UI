<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一个部件的样式按固定顺序确定，从上到下一步一行；右边是这一步的产出
const steps = [
  { step: "功能身份", title: "归入一个家族", code: "Action Control · Field Chrome · Collection Item · Surface · Overlay · Feedback" },
  { step: "视觉轴", title: "只用公共轴", code: "size · variant · tone · density · orientation" },
  { step: "层级", title: "按面的类型取海拔", code: "canvas → solid / subtle → raised → floating / frosted → sheet" },
  { step: "状态", title: "从 rest 起按固定顺序补齐", code: "hover → pressed → focus-visible → selected / open → disabled → loading → invalid" },
  { step: "环境", title: "在每个环境切面下复核", code: "暗色 · 紧凑 · 高对比 · RTL · 粗指针 · 减弱动效 · 减少透明度 · 强制色 · 打印" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(item, i) in steps" :key="item.step">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': i === 0 }">
          <span class="xd-band__label">{{ item.step }}</span>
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
    </div>
  </DiagramFrame>
</template>
