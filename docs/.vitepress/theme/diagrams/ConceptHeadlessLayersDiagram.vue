<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 自上而下四层：适配器依赖 headless，headless 依赖 core；皮肤与 JS 层之间只隔着 DOM 上的属性。下两层与框架无关，标品牌色
const layers = [
  {
    name: "styles",
    title: "皮肤：纯 CSS，可整体替换",
    code: "按 data-scope · data-part · data-state 书写，取值来自 tokens",
    tag: "外观",
    brand: false,
  },
  {
    name: "适配器",
    title: "vue · react · web-components，三选一",
    code: "接宿主的响应式 · 封装成组件或元素 · 把属性铺到 DOM",
    tag: "框架",
    brand: false,
  },
  {
    name: "headless",
    title: "每个组件一个目录",
    code: "anatomy · machine · connect · keyboard · meta · structure · types",
    tag: "行为",
    brand: true,
  },
  {
    name: "core",
    title: "状态机运行时与共享行为原语",
    code: "setup · createService · 焦点域 · 消解层 · 滚动锁 · 进出场 · 诊断",
    tag: "底座",
    brand: true,
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(layer, i) in layers" :key="layer.name">
        <DiagramArrow v-if="i > 0" dir="down" :label="i === 1 ? '皮肤只选中 DOM 上的属性，不引任何 JS' : '依赖'" :dashed="i === 1" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': layer.brand }">
          <span class="xd-band__label xd-code">{{ layer.name }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ layer.title }}
            </div>
            <div class="xd-sub">
              {{ layer.code }}
            </div>
          </div>
          <span class="xd-tag" :class="{ 'xd-tag--brand': layer.brand }">{{ layer.tag }}</span>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
