<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左栏是 play() 依次过的几道关，任一关不过就静默返回；右栏是声音真正走的音频图
const gates = [
  { title: "enabled 为 false", sub: "什么都不做" },
  { title: "名字不在当前主题里", sub: "开发期诊断警告，然后返回" },
  { title: "同名音在 throttle 毫秒内响过", sub: "丢弃这一次（直接传配方不节流）" },
  { title: "AudioContext 尚未解锁", sub: "只留最近一次，3 秒内解锁就补播" },
];

const graph = [
  { title: "SoundSpec 各层", sub: "振荡器 / 噪声 → 可选滤波 → 增益包络" },
  { title: "这一声的 GainNode", sub: "spec.gain × 本次 volume；按 space 另分一路进共享混响" },
  { title: "主音量 GainNode", sub: "播放器 volume，混响也汇到这里" },
  { title: "DynamicsCompressor", sub: "多个声音叠在一起也不爆音" },
  { title: "扬声器", sub: "context.destination" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-row xd-row--stretch xd-gap-lg">
      <div class="xd-col xd-flex-1 xd-gap-sm">
        <span class="xd-label">player.play(name)</span>
        <template v-for="(gate, i) in gates" :key="gate.title">
          <DiagramArrow v-if="i > 0" dir="down" :length="14" />
          <div class="xd-box xd-box--muted">
            <div class="xd-title">
              {{ gate.title }}
            </div>
            <div class="xd-sub">
              {{ gate.sub }}
            </div>
          </div>
        </template>
        <DiagramArrow dir="down" :length="14" label="都通过" />
        <div class="xd-box xd-box--brand xd-center">
          <div class="xd-title">
            按配方现场合成
          </div>
        </div>
      </div>
      <div class="xd-col xd-flex-1 xd-gap-sm">
        <span class="xd-label">音频图（懒建，全局一份）</span>
        <template v-for="(node, i) in graph" :key="node.title">
          <DiagramArrow v-if="i > 0" dir="down" :length="14" />
          <div class="xd-band" :class="{ 'xd-band--brand': i < 2 }">
            <div class="xd-flex-1">
              <div class="xd-title">
                {{ node.title }}
              </div>
              <div class="xd-sub">
                {{ node.sub }}
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </DiagramFrame>
</template>
