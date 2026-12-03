<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一次 Tooltip 从悬停到收起的时间线：停留段（组件属性）与过渡段（动效令牌）交替出现
const phases = [
  { name: "等待打开", code: "openDelay 150ms", dwell: true },
  { name: "进场", code: "--xh-motion-duration-enter", dwell: false },
  { name: "展示", code: "指针或焦点还在", dwell: true },
  { name: "保留", code: "closeDelay 100ms", dwell: true },
  { name: "退场", code: "--xh-motion-duration-exit", dwell: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-row xd-gap-sm">
        <span class="xd-label">悬停</span>
        <template v-for="(item, i) in phases" :key="item.name">
          <DiagramArrow v-if="i > 0" :length="16" />
          <div class="xd-box xd-flex-1 xd-center" :class="item.dwell ? 'xd-box--soft' : 'xd-box--brand'">
            <div class="xd-title">
              {{ item.name }}
            </div>
            <div class="xd-sub xd-code">
              {{ item.code }}
            </div>
          </div>
        </template>
      </div>
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            停留：决定何时发生
          </div>
          <div class="xd-sub">
            组件属性给缺省值；减弱动效下不变，只有自动播放不自己起播
          </div>
        </div>
        <div class="xd-box xd-box--brand xd-flex-1">
          <div class="xd-title">
            过渡：决定怎么变化
          </div>
          <div class="xd-sub">
            动效令牌给时长与曲线；减弱动效下去掉位移、只留淡变
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
