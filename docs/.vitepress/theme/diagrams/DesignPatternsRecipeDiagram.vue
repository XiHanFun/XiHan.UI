<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左列是配方真源，中列是生成或手写的配方样式，右列是连接层投影到部件上的属性；
// 前四行由 JSON 生成，其余是共享的手写配方
const rows = [
  { source: "action-control.recipe.json", css: "family/action-control.css", attr: "data-xh-action-control", json: true },
  { source: "field-chrome.recipe.json", css: "family/field-chrome.css", attr: "data-xh-field-chrome", json: true },
  { source: "collection-item.recipe.json", css: "family/collection-item.css", attr: "data-xh-collection-item", json: true },
  { source: "chart.recipe.json", css: "family/chart.css", attr: "data-xh-chart-part", json: true },
  { source: "手写", css: "family/check-mark.css", attr: "data-xh-check-mark", json: false },
  { source: "手写", css: "family/loading-ring.css", attr: "data-xh-loading-ring", json: false },
  { source: "手写", css: "family/placeholder.css", attr: "data-xh-placeholder", json: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-grid" style="grid-template-columns: 1fr 36px 1fr 36px 1fr; align-items: center">
        <span class="xd-label">配方真源</span>
        <span />
        <span class="xd-label">配方样式</span>
        <span />
        <span class="xd-label">部件上的投影</span>
        <template v-for="row in rows" :key="row.css">
          <div class="xd-box xd-code" :class="row.json ? 'xd-box--brand' : 'xd-box--dashed'">
            {{ row.source }}
          </div>
          <DiagramArrow :length="28" />
          <div class="xd-box xd-code">
            {{ row.css }}
          </div>
          <DiagramArrow :length="28" />
          <div class="xd-box xd-box--soft xd-code">
            {{ row.attr }}
          </div>
        </template>
      </div>
      <DiagramArrow dir="down" :length="18" label="组件皮肤只映射覆盖槽" />
      <div class="xd-box xd-center">
        <span class="xd-code">--xh-button-bg</span>
        <span class="xd-sub"> 缺省取 </span>
        <span class="xd-code">--xh-_action-variant-bg-rest</span>
      </div>
    </div>
  </DiagramFrame>
</template>
