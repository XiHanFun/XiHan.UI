<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 时长条按毫秒等比画（1ms = 0.45px）：上面三支是基调，下面几支由基调乘出；右边写减弱动效下的去向
const bases = [
  { name: "fast", ms: 150, roles: "micro · press · exit", reduce: "micro、exit 保留；press 1ms", brand: true },
  { name: "normal", ms: 200, roles: "enter · move · nudge · release · expand · collapse", reduce: "enter 收到 150ms，几何类 1ms", brand: true },
  { name: "slow", ms: 320, roles: "slide", reduce: "1ms", brand: true },
];
const derived = [
  { name: "morph", ms: 400, formula: "normal × 2", reduce: "1ms" },
  { name: "attention · glint", ms: 640, formula: "slow × 2", reduce: "1ms" },
  { name: "reveal", ms: 960, formula: "slow × 3", reduce: "1ms" },
];
const SCALE = 0.45;
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col">
      <div class="xd-label">
        三支基调 --xh-duration-*
      </div>
      <div v-for="item in bases" :key="item.name" class="xd-grid timeline">
        <span class="xd-code xd-brand-text">{{ item.name }} {{ item.ms }}ms</span>
        <div class="track">
          <div class="bar bar--brand" :style="{ width: `${item.ms * SCALE}px` }" />
        </div>
        <span class="xd-sub">{{ item.roles }}</span>
        <span class="xd-sub">{{ item.reduce }}</span>
      </div>
      <div class="xd-label">
        由基调乘出的几支 --xh-motion-duration-*
      </div>
      <div v-for="item in derived" :key="item.name" class="xd-grid timeline">
        <span class="xd-code">{{ item.name }} {{ item.ms }}ms</span>
        <div class="track">
          <div class="bar" :style="{ width: `${item.ms * SCALE}px` }" />
        </div>
        <span class="xd-sub xd-code">{{ item.formula }}</span>
        <span class="xd-sub">{{ item.reduce }}</span>
      </div>
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            换色：150ms
          </div>
          <div class="xd-sub">
            底、描边、字色、透明度；减弱动效下保留
          </div>
        </div>
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            几何：200ms
          </div>
          <div class="xd-sub">
            位移、缩放、尺寸；减弱动效下瞬时完成
          </div>
        </div>
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            整幅位移：320ms
          </div>
          <div class="xd-sub">
            抽屉推入、轮播换页；减弱动效下改淡变或瞬时
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.timeline {
  grid-template-columns: 150px 440px;
  align-items: center;
  column-gap: 12px;
  row-gap: 2px;
  padding: 4px 0;
  border-bottom: 1px solid var(--vp-c-divider);
}

.track {
  height: 10px;
}

.bar {
  height: 10px;
  border-radius: var(--xh-shape-pill);
  background: var(--vp-c-divider);
}

.bar--brand {
  background: var(--vp-c-brand-1);
}
</style>
