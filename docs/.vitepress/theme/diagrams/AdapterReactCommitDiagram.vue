<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一圈：渲染读版本号 → React 提交 DOM → 布局副作用里跑挂载、flush 回调与依赖比对 → cell 变了版本号自增，回到渲染
const steps = [
  { phase: "渲染", title: "useMachine 读 props getter，useSyncExternalStore 读机器版本号", sub: "部件组件把 connect 的产出写进 JSX", brand: false },
  { phase: "提交", title: "React 把这一帧的 DOM 落定", sub: "ref 拿到节点，原生监听挂上", brand: false },
  { phase: "布局副作用", title: "运行排队的 flush 回调，再逐项比对 track 的依赖", sub: "回调此时读得到新 DOM；props 的变化在这里被发现", brand: true },
  { phase: "状态变化", title: "cell 写入，版本号自增，通知订阅者", sub: "useSyncExternalStore 触发下一次渲染", brand: true },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="500px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="step.phase">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label">{{ step.phase }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.sub }}
            </div>
          </div>
        </div>
      </template>
      <div class="xd-box xd-box--dashed xd-box--muted">
        flush 回调先等下一次提交来收；提交没接上时由一条微任务兜底，用 flushSync 逼出提交再跑。渲染体与副作用里不调 flushSync
      </div>
    </div>
  </DiagramFrame>
</template>
