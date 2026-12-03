<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-gap-sm">
        <div class="xd-box xd-flex-1 xd-center">
          <div class="xd-title">
            效果对象
          </div>
          <div class="xd-sub">
            auroraEffect · defineEffect(...)
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-flex-1 xd-center">
          <div class="xd-title">
            效果名字符串
          </div>
          <div class="xd-sub">
            要先 registerEffect / registerBuiltinEffects
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" label="resolveEffect" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          createBackgroundSurface(target, options)
        </div>
        <div class="xd-sub">
          容器里垫一层 canvas · 参数按 ParamSpec 校验 · 按画质定分辨率
        </div>
      </div>
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div class="xd-col xd-flex-1 xd-gap-sm">
          <span class="xd-label">支持 WebGL2：backend = webgl2</span>
          <div class="xd-band xd-band--brand">
            <span class="xd-band__label">流动层</span>
            <span class="xd-sub">片元着色器铺满整块画布</span>
          </div>
          <div class="xd-band xd-band--brand">
            <span class="xd-band__label">粒子层</span>
            <span class="xd-sub">procedural 现算 · cloud 吃点云</span>
          </div>
          <div class="xd-box xd-box--soft">
            <span class="xd-sub">共用一个 requestAnimationFrame 调度；离屏、减少动效时暂停</span>
          </div>
        </div>
        <div class="xd-col xd-flex-1 xd-gap-sm">
          <span class="xd-label">不支持：backend = css</span>
          <div class="xd-box xd-box--muted xd-flex-1">
            <div class="xd-title">
              effect.fallback(params)
            </div>
            <div class="xd-sub">
              写成 canvas 的 CSS 背景，静止不动；setEffect、setParams 只重画这层，其余方法空转
            </div>
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--muted">宿主加 isolation: isolate</span>
        <span class="xd-tag xd-tag--muted">canvas 绝对定位、z-index: -1、不接指针</span>
        <span class="xd-tag xd-tag--muted">内容照常排在上面</span>
      </div>
    </div>
  </DiagramFrame>
</template>
