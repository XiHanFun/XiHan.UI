<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从作者写下的 HTML 到一个接好线的元素：左边是这一步由谁做，右边是做了什么
const steps = [
  { who: "作者", title: "在 Light DOM 里写结构，用 data-xh-part 标角色", code: "<xh-dialog> · <button data-xh-part=\"trigger\">", brand: false },
  { who: "样式", title: "升级之前：not-defined.css 先收起浮层子树", code: ":not(:defined) [data-xh-part='content']", brand: false },
  { who: "注册", title: "defineXhElements() 或 defineXhElement(tag, ctor)", code: "customElements.define → 浏览器升级页面上已有的标签", brand: true },
  { who: "元素", title: "connectedCallback：发现角色节点、比对解剖、建状态机", code: "缺必备部件报 wc.missing-part", brand: true },
  { who: "元素", title: "把 connect 的产物写到角色节点上", code: "data-scope · data-part · aria-* · data-state · 事件", brand: true },
  { who: "元素", title: "状态变化派发 CustomEvent", code: "open-change，detail 是 { open }，bubbles + composed", brand: false },
  { who: "皮肤", title: "按部件与状态属性命中规则", code: "[data-scope='dialog'][data-part='content'][data-state='open']", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="i">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label">{{ step.who }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-code">
              {{ step.code }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
