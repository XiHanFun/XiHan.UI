<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 先克隆成独立的一份，再分两路：写成 .svg 文本，或画进画布导出 PNG。PNG 一路在函数内部按这几步走
const pngSteps = [
  "定宽高：width / height，缺省取 viewBox",
  "核倍率：超过画布上限时报错或降倍率",
  "写成 Blob 地址，交给 Image 解码",
  "建画布，铺底色，把图画上去",
  "toBlob 导出 PNG",
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-center">
        <div class="xd-title">
          页面上的 SVG
        </div>
        <div class="xd-sub">
          颜色、线宽、字体来自样式表与令牌；带 class、data-*、事件与 ARIA 属性
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-code">
          standaloneSvg(source, { include })
        </div>
        <div class="xd-sub">
          逐个元素读计算样式，白名单里的表现属性写成属性，颜色换成 sRGB，去掉依赖页面的属性
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-box xd-center">
        <div class="xd-title">
          独立的 SVG 元素
        </div>
        <div class="xd-sub">
          不在文档里：可以再改，也可以拼进 HTML 部分画成的 SVG 元素
        </div>
      </div>
      <div class="xd-grid" style="grid-template-columns: repeat(2, 1fr);">
        <div class="xd-col xd-col--center xd-gap-sm">
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--brand xd-center" style="width: 100%;">
            <div class="xd-code">
              serializeSvg(svg)
            </div>
            <div class="xd-sub">
              XMLSerializer 写成文本，xmlns 只写一份
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--dashed xd-center" style="width: 100%;">
            <div class="xd-title">
              .svg 文件
            </div>
            <div class="xd-sub">
              自己包成 Blob，类型 image/svg+xml
            </div>
          </div>
        </div>
        <div class="xd-col xd-col--center xd-gap-sm">
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--brand" style="width: 100%;">
            <div class="xd-code xd-center">
              rasterizeSvg(svg, options)
            </div>
            <div v-for="(step, i) in pngSteps" :key="step" class="xd-sub">
              {{ i + 1 }}. {{ step }}
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--dashed xd-center" style="width: 100%;">
            <div class="xd-title">
              .png 文件
            </div>
            <div class="xd-sub">
              返回 Blob，类型 image/png
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
