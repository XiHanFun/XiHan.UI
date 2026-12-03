<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一条真实的引用链：开关选中时的轨道底色。令牌名与取值对照 tokens.css 与 styles/css/switch.css
const tiers = [
  {
    tier: "原语",
    title: "--xh-color-brand-600 · --xh-color-brand-500",
    sub: "色阶本身：oklch(0.557 0.216 277) 等；只随 data-brand 整套替换，不随明暗变化",
    tag: "改它＝换品牌",
    brand: false,
  },
  {
    tier: "语义",
    title: "--xh-bg-brand",
    sub: "浅色取 brand-600，深色取 brand-500：按 data-theme 换值，皮肤只读这一层",
    tag: "改它＝全库生效",
    brand: true,
  },
  {
    tier: "组件",
    title: "--xh-switch-bg-checked",
    sub: "公开覆盖槽，缺省不赋值；皮肤里写成 var(--xh-switch-bg-checked, var(--xh-_switch-accent))",
    tag: "改它＝只动开关",
    brand: false,
  },
  {
    tier: "皮肤规则",
    title: "[data-scope='switch'][data-part='root'][data-state='checked']",
    sub: "轨道底色最终落到这条规则上",
    tag: "@xihan-ui/styles",
    brand: false,
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(t, i) in tiers" :key="t.tier">
        <DiagramArrow v-if="i > 0" dir="down" label="被引用" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': t.brand }">
          <span class="xd-band__label">{{ t.tier }}</span>
          <div class="xd-flex-1">
            <div class="xd-title xd-code">
              {{ t.title }}
            </div>
            <div class="xd-sub">
              {{ t.sub }}
            </div>
          </div>
          <span class="xd-tag" :class="{ 'xd-tag--brand': t.brand }">{{ t.tag }}</span>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
