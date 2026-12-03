<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 概念一册的地图：每一组是侧栏里的一组，每一行是「概念 → 本库落在哪一层 → 去哪一页看落地细节」
const groups = [
  {
    name: "前端基础",
    rows: [
      { concept: "HTML、CSS 与 JavaScript", layer: "data-scope / data-part / data-state", page: "解剖与部件契约" },
      { concept: "ES 模块与打包", layer: "各包 exports 与按需块", page: "包与依赖关系" },
      { concept: "npm、pnpm 与 monorepo", layer: "peer 依赖 · 同号发布", page: "版本与兼容性政策" },
    ],
  },
  {
    name: "框架与组件模型",
    rows: [
      { concept: "渐进式框架", layer: "令牌 → 皮肤 → headless → 组件 → 服务", page: "架构总览" },
      { concept: "Vue / React / Web Components", layer: "三个适配器", page: "三端共同约定" },
      { concept: "Headless 组件", layer: "@xihan-ui/headless · connect", page: "connect 与属性产出" },
      { concept: "状态机", layer: "@xihan-ui/core · 服务与运行时", page: "状态机运行时" },
    ],
  },
  {
    name: "样式与视觉",
    rows: [
      { concept: "设计令牌", layer: "@xihan-ui/tokens", page: "设计令牌与主题" },
      { concept: "主题与皮肤", layer: "@xihan-ui/styles · 八轴视觉环境", page: "皮肤与样式分层" },
      { concept: "CSS 层叠层", layer: "xihan.reset … xihan.overrides", page: "皮肤与样式分层" },
    ],
  },
  {
    name: "质量与运行",
    rows: [
      { concept: "无障碍与 WAI-ARIA", layer: "*.keyboard.ts · 一致性套件", page: "无障碍与键盘规格" },
      { concept: "客户端渲染与服务端渲染", layer: "SSR 分支 · Nuxt 模块 · not-defined.css", page: "服务端渲染" },
    ],
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col">
      <div class="xd-row" style="padding: 0 13px">
        <span class="xd-label" style="flex: none; width: 96px">分组</span>
        <div class="xd-grid xd-gap-sm xd-flex-1" style="grid-template-columns: 11rem 1fr 9rem">
          <span class="xd-label">概念</span>
          <span class="xd-label">本库落在哪一层</span>
          <span class="xd-label">落地细节在哪一页</span>
        </div>
      </div>
      <div v-for="group in groups" :key="group.name" class="xd-band">
        <span class="xd-band__label">{{ group.name }}</span>
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div
            v-for="row in group.rows"
            :key="row.concept"
            class="xd-grid xd-gap-sm"
            style="grid-template-columns: 11rem 1fr 9rem; align-items: center"
          >
            <span class="xd-title">{{ row.concept }}</span>
            <span class="xd-code">{{ row.layer }}</span>
            <span><span class="xd-tag xd-tag--brand">{{ row.page }}</span></span>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
