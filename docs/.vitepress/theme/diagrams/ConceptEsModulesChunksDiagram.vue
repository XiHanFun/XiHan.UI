<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 按需块：第一次要用时才 import()，打包器把它们切成单独的文件
const lazy = [
  { title: "浮层按需块", pkg: "@xihan-ui/core · loadOverlayKit()", when: "页面第一次有交互时预取，最迟浮层第一次打开时" },
  { title: "定位引擎本体", pkg: "@xihan-ui/position · loadPositionEngine()", when: "同时预取，最迟浮层第一次定位时" },
  { title: "代码着色", pkg: "@xihan-ui/code-highlight", when: "代码视图第一次需要着色、且装了这个可选 peer 时" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--soft">
        <div class="xd-title">
          应用入口 main.ts
        </div>
        <div class="xd-code">
          import { XhButton, XhSelectRoot } from "@xihan-ui/vue"
        </div>
      </div>
      <DiagramArrow dir="down" label="静态 import：打包时就确定，按名摇树" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">首屏块</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            用到的组件 + 它们的 headless 模块 + core 内核
          </div>
          <div class="xd-sub">
            没用到的组件、没 import 的子入口（./backgrounds、./sound …）不进产物
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" dashed label="动态 import()：运行到这里才下载" />
      <div class="xd-row xd-row--stretch">
        <div v-for="item in lazy" :key="item.title" class="xd-box xd-box--dashed xd-flex-1">
          <div class="xd-title">
            {{ item.title }}
          </div>
          <div class="xd-code">
            {{ item.pkg }}
          </div>
          <div class="xd-sub">
            {{ item.when }}
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
