<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// player.play() 从上到下依次做的事；右侧标签写这一步不通过时的结果
const steps = [
  { title: "取配方", sub: "名字查 presets，或直接用传入的 MotionSpec", out: "查不到：诊断警告，返回 finished" },
  { title: "合并本次选项", sub: "PlayOptions 盖住配方字段；duration 再乘以播放器的 speed", out: "" },
  { title: "validateMotionSpec", sub: "帧数、取值范围、缓动、时长、闪烁频率", out: "不合法：抛 RangeError / TypeError" },
  { title: "播放器开关", sub: "setEnabled(false) 时不再往下走", out: "关着：直接返回 finished" },
  { title: "取消同一元素上的上一段", sub: "后来的接管，前一段的 Promise 得到 cancelled", out: "" },
  { title: "toKeyframes → 动效原语 animate", sub: "生成 Web Animations 关键帧；系统减少动效时由原语按设置收敛", out: "" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="step.title">
        <DiagramArrow v-if="i > 0" dir="down" :length="16" />
        <div class="xd-row xd-gap-sm">
          <div class="xd-band xd-flex-1" :class="{ 'xd-band--brand': i === steps.length - 1 }">
            <div class="xd-flex-1">
              <div class="xd-title">
                {{ step.title }}
              </div>
              <div class="xd-sub">
                {{ step.sub }}
              </div>
            </div>
          </div>
          <span v-if="step.out" class="xd-tag xd-tag--muted">{{ step.out }}</span>
        </div>
      </template>
      <DiagramArrow dir="down" :length="16" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          Promise&lt;MotionStatus&gt;
        </div>
        <div class="xd-sub">
          播完 finished · 被打断 cancelled
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
