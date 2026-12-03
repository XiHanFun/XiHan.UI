<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

interface Step {
  lane: 0 | 1 | 2;
  text: string;
  code?: string;
  tone?: "brand" | "soft" | "warning" | "muted";
}

const lanes = ["组件与状态机", "指针会话", "文档"];

const steps: Step[] = [
  { lane: 0, text: "元素上的 pointerdown，send 进入拖动态", code: "DRAG.START", tone: "soft" },
  { lane: 1, text: "拖动态的 effect 建会话，可带起笔的 pointerId", code: "createPointerSession", tone: "brand" },
  { lane: 2, text: "在文档上挂三个监听", code: "pointermove · pointerup · pointercancel" },
  { lane: 2, text: "指针移动，别的 pointerId 被滤掉", code: "pointermove" },
  { lane: 1, text: "记下采样，回送坐标、压感与原始事件", code: "onMove(details)", tone: "brand" },
  { lane: 0, text: "按坐标算业务值", code: "DRAG.MOVE", tone: "soft" },
  { lane: 2, text: "抬起，或被系统收回", code: "pointerup / pointercancel" },
  { lane: 1, text: "只回送一次；抬起时附 80ms 内的松手速度，收回时速度为 0", code: "onEnd({ reason, velocity })", tone: "brand" },
  { lane: 0, text: "离开拖动态，effect 清理", code: "dispose()", tone: "warning" },
  { lane: 2, text: "三个监听全部摘掉；重复 dispose 无副作用", tone: "muted" },
];

function boxClass(step: Step): string {
  if (step.tone === "brand")
    return "xd-box xd-box--brand";
  if (step.tone === "soft")
    return "xd-box xd-box--soft";
  if (step.tone === "warning")
    return "xd-box xd-box--warning";
  if (step.tone === "muted")
    return "xd-box xd-box--dashed xd-box--muted";
  return "xd-box";
}
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-grid lanes">
        <div v-for="lane in lanes" :key="lane" class="xd-label xd-center">
          {{ lane }}
        </div>
      </div>
      <template v-for="(step, index) in steps" :key="index">
        <div class="xd-grid lanes">
          <div v-for="lane in [0, 1, 2]" :key="lane">
            <div v-if="step.lane === lane" :class="boxClass(step)">
              <div v-if="step.code" class="xd-code xd-title">
                {{ step.code }}
              </div>
              <div class="xd-sub">
                {{ step.text }}
              </div>
            </div>
          </div>
        </div>
        <div v-if="index < steps.length - 1" class="xd-row xd-row--center">
          <DiagramArrow dir="down" :length="14" />
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.lanes {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
</style>
