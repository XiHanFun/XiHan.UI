<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const steps = [
  { name: "coordsFor", note: "按 placement、offset、crossOffset 算出贴着锚点的原始落点；RTL 下 start / end 换边" },
  { name: "flip", note: "主轴越界，且对侧越界更少时才翻到对侧；两边都放不下时守着请求的一侧" },
  { name: "shift", note: "交叉轴顶到边就钳回可用区域，贴边留 4px，不改落在哪一侧" },
  { name: "overlap", note: "开了 minSize 且这一侧主轴空间不足时，主轴也钳回可用区域，盖住锚点一部分" },
  { name: "arrow", note: "锚点中心减落点，两端让出半个箭头与 padding" },
  { name: "size", note: "落定那一侧剩下的空间与锚点宽度" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box">
        <div class="xd-title">
          <span class="xd-code">attach(anchor, floating, options, onResult)</span>
        </div>
        <div class="xd-sub">
          量锚点的视口矩形、浮层尺寸、包含块与 CSS zoom，统一换算到 strategy 那套坐标
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-box xd-box--soft">
        <div class="xd-title">
          可用区域
        </div>
        <div class="xd-sub">
          视口 ∩ 裁剪祖先（fixed 时只取到改变包含块的那个祖先为止）∩ boundary
        </div>
      </div>
      <DiagramArrow dir="down" label="computePlacement，纯函数" :length="22" />
      <div class="xd-box xd-box--brand">
        <div class="xd-col xd-gap-sm">
          <div v-for="step in steps" :key="step.name" class="xd-row xd-gap-sm">
            <span class="xd-tag xd-tag--brand xd-code step">{{ step.name }}</span>
            <span class="xd-sub">{{ step.note }}</span>
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-box">
        <div class="xd-title">
          <span class="xd-code">onResult</span>
        </div>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span class="xd-tag xd-code">x / y</span>
          <span class="xd-tag xd-code">placement</span>
          <span class="xd-tag xd-code">arrow?</span>
          <span class="xd-tag xd-code">availableWidth? / availableHeight? / anchorWidth?</span>
          <span class="xd-tag xd-code">hidden</span>
        </div>
        <div class="xd-sub">
          hidden 按锚点自己的裁剪祖先判：锚点整个被挡住时为真
        </div>
      </div>
      <div class="xd-box xd-box--dashed xd-box--muted xd-center">
        滚动、尺寸变化、锚点被挤走都并进下一帧，重算一次再回调；stop() 之后不再回调
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.step {
  flex: none;
  width: 84px;
}
</style>
