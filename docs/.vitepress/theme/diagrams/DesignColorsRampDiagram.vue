<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上：品牌原语 11 档；中：语义角色在明暗两套主题里各取哪一档；下：语气轴把同一套映射换到六族颜色
const steps = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];
const lightPicks = new Set(["600", "700", "800"]);
const darkPicks = new Set(["300", "400", "500"]);
const roles = [
  { name: "--xh-bg-brand", light: "600", dark: "500" },
  { name: "--xh-bg-brand-hover", light: "700", dark: "400" },
  { name: "--xh-bg-brand-active", light: "800", dark: "300" },
  { name: "--xh-fg-brand · --xh-ring-focus", light: "600", dark: "400" },
  { name: "--xh-bg-brand-subtle", light: "实心 12% 混进承载面", dark: "同一个式子" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-label">
        品牌原语 --xh-color-brand-*
      </div>
      <div class="xd-row xd-gap-sm">
        <span
          v-for="step in steps"
          :key="step"
          class="xd-tag xd-code"
          :class="{ 'xd-tag--brand': lightPicks.has(step) || darkPicks.has(step) }"
        >{{ step }}</span>
      </div>
      <DiagramArrow dir="down" :length="18" label="按 data-theme 取档" />
      <div class="xd-grid" style="grid-template-columns: 2fr 1fr 1fr">
        <span class="xd-label">语义角色</span>
        <span class="xd-label">浅色</span>
        <span class="xd-label">深色</span>
        <template v-for="role in roles" :key="role.name">
          <div class="xd-box xd-code">
            {{ role.name }}
          </div>
          <div class="xd-box xd-box--soft xd-center">
            {{ role.light }}
          </div>
          <div class="xd-box xd-box--soft xd-center">
            {{ role.dark }}
          </div>
        </template>
      </div>
      <DiagramArrow dir="down" :length="18" label="data-tone 换族" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">语气轴</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            brand · neutral · info · success · warning · danger
          </div>
          <div class="xd-sub">
            同一组私有槽：实心底、实心底上的字、12 / 20 / 28% 淡底、可读语气字、控件描边
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
