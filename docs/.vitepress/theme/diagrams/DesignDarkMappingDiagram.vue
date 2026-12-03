<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上：皮肤只认语义名，data-theme 只换语义层的取值；下：几支代表性的语义令牌在两套主题下各指向原语的哪一档
const rows = [
  { role: "--xh-bg-page", light: "neutral 100", dark: "neutral 950", note: "页面底始终最低" },
  { role: "--xh-bg-surface", light: "neutral 0", dark: "neutral 900", note: "面比页面高一档" },
  { role: "--xh-bg-surface-raised", light: "neutral 0", dark: "neutral 750", note: "深色靠明度抬起" },
  { role: "--xh-fg-default", light: "neutral 900", dark: "neutral 50", note: "字往反端走" },
  { role: "--xh-bg-brand", light: "brand 600", dark: "brand 500", note: "品牌往亮端走" },
  { role: "--xh-fg-on-brand", light: "neutral 0", dark: "neutral 950", note: "实心底上改深字" },
  { role: "--xh-bg-overlay", light: "neutral 900 · 40%", dark: "纯黑 · 60%", note: "遮罩加浓" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1 xd-center">
          <div class="xd-title">
            皮肤
          </div>
          <div class="xd-sub">
            只写语义令牌
          </div>
        </div>
        <DiagramArrow dir="right" label="同名" />
        <div class="xd-box xd-box--brand xd-flex-1 xd-center">
          <div class="xd-title">
            语义层
          </div>
          <div class="xd-sub xd-code">
            data-theme 换这一层的取值
          </div>
        </div>
        <DiagramArrow dir="right" label="指向" />
        <div class="xd-box xd-flex-1 xd-center">
          <div class="xd-title">
            原语
          </div>
          <div class="xd-sub">
            两套主题下是同一个值
          </div>
        </div>
      </div>
      <div class="xd-col xd-gap-sm">
        <div class="xd-grid mapping">
          <span class="xd-label">语义令牌</span>
          <span class="xd-label">浅色</span>
          <span />
          <span class="xd-label">深色</span>
          <span class="xd-label">方向</span>
        </div>
        <div v-for="row in rows" :key="row.role" class="xd-grid mapping">
          <span class="xd-code xd-brand-text">{{ row.role }}</span>
          <span class="xd-code">{{ row.light }}</span>
          <DiagramArrow dir="right" :length="20" />
          <span class="xd-code">{{ row.dark }}</span>
          <span class="xd-sub">{{ row.note }}</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.mapping {
  grid-template-columns: 180px 120px 24px 110px 1fr;
  align-items: center;
  gap: 8px;
  padding: 2px 8px;
  border-bottom: 1px solid var(--vp-c-divider);
}
</style>
