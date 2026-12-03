<script setup lang="ts">
// 全站配图的外框：一块画布加一句图注。画布带 vp-raw，正文排版与基础重置都不落进来
// （见 postcss.config.mjs），图里的盒子、文字只吃 diagram.css 的 xd-* 规则。
// 窄屏时画布横向滚动，图本身不缩：minWidth 写成图能读清的最窄宽度。
defineProps<{
  /** 图下方的一句图注，由页面经图组件的 caption 传进来 */
  caption: string;
  /** 图能读清的最窄宽度，如 "560px"；不给时随正文宽度 */
  minWidth?: string;
}>();
</script>

<template>
  <figure class="xd vp-raw">
    <div class="xd__canvas">
      <div class="xd__inner" :style="minWidth ? { minWidth } : undefined">
        <slot />
      </div>
    </div>
    <figcaption class="xd__caption">
      {{ caption }}
    </figcaption>
  </figure>
</template>
