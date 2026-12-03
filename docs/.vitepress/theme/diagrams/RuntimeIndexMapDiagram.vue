<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 按能力从哪里来分三带：随适配器一起装的、core 的子入口、单独安装的能力包
const bands = [
  {
    label: "适配器自带",
    pkg: "@xihan-ui/vue · @xihan-ui/react · @xihan-ui/web-components",
    pages: ["全局配置", "命令式服务"],
    brand: true,
  },
  {
    label: "core 子入口",
    pkg: "@xihan-ui/core/rich-text · @xihan-ui/core/svg-export",
    pages: ["富文本模型", "SVG 导出"],
    brand: false,
  },
  {
    label: "单独安装",
    pkg: "@xihan-ui/markdown · code-highlight · expression · designer-kit · designer-shell · xlsx",
    pages: ["流式 Markdown", "代码着色", "受限表达式", "设计器内核", "设计器零件", "表格导出"],
    brand: false,
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <div v-for="band in bands" :key="band.label" class="xd-band" :class="{ 'xd-band--brand': band.brand }">
        <span class="xd-band__label">{{ band.label }}</span>
        <div class="xd-col xd-flex-1 xd-gap-sm">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="page in band.pages" :key="page" class="xd-tag" :class="band.brand ? 'xd-tag--brand' : 'xd-tag--muted'">{{ page }}</span>
          </div>
          <span class="xd-code">{{ band.pkg }}</span>
        </div>
      </div>
      <div class="xd-box xd-box--dashed">
        <span class="xd-sub">共同点：不走组件册那套解剖、部件、状态机与 connect 的契约，所以单独成册</span>
      </div>
    </div>
  </DiagramFrame>
</template>
