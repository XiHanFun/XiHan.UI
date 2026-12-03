<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const sources = [
  { title: "文字", code: "textToCloud" },
  { title: "图片 / 视频帧", code: "imageToCloud" },
  { title: "SVG 路径", code: "pathToCloud · svgToCloud" },
  { title: "内置形状", code: "shapeCloud" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-grid xd-gap-sm" style="grid-template-columns: repeat(2, minmax(0, 1fr))">
        <div v-for="source in sources" :key="source.code" class="xd-box xd-center">
          <div class="xd-title">
            {{ source.title }}
          </div>
          <div class="xd-code">
            {{ source.code }}
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" label="栅格化后按通道采样" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          PointCloud { count, positions, colors, sizes? }
        </div>
        <div class="xd-sub">
          可再 normalizeCloud 居中缩放、mergeClouds 拼合、resample 改点数
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" label="surface.setCloud(cloud, { duration })" />
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div class="xd-box xd-flex-1">
          <div class="xd-title">
            particles
          </div>
          <div class="xd-sub">
            旧形状与新形状逐点插值，持续 duration 秒
          </div>
        </div>
        <div class="xd-box xd-flex-1">
          <div class="xd-title">
            sand
          </div>
          <div class="xd-sub">
            旧沙粒随风飘散、新沙粒从风里聚拢
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
