<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上：两条图标通道汇到同一把尺与同一支颜色；下：控件内图标三档与指示符四档按 1:1 画出
const glyphs = [
  { name: "xs", px: 12, use: "面板关闭叉" },
  { name: "sm", px: 16, use: "sm 控件" },
  { name: "md", px: 18, use: "md 控件" },
  { name: "lg", px: 20, use: "lg 控件" },
];
const indicators = [
  { name: "xs", px: 10, compact: 8 },
  { name: "sm", px: 12, compact: 10 },
  { name: "md", px: 16, compact: 14 },
  { name: "lg", px: 20, compact: 18 },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col">
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1 xd-center">
          <div class="xd-title">
            作者放进部件的图标
          </div>
          <div class="xd-sub">
            @xihan-ui/icons 或转换后的任意 SVG 集
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-flex-1 xd-center">
          <div class="xd-title">
            兜底字形
          </div>
          <div class="xd-sub xd-code">
            --xh-glyph-mark-* 当 mask-image
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--center">
        <DiagramArrow dir="down" :length="20" />
      </div>
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">同一把尺</span>
        <div class="xd-flex-1">
          <div class="xd-code">
            --xh-icon-size（配方按 data-size 下发）· 颜色 currentColor
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--stretch xd-gap-lg">
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div class="xd-label">
            字形尺寸 --xh-glyph-size-*
          </div>
          <div class="xd-row xd-gap-lg sizes">
            <div v-for="item in glyphs" :key="item.name" class="xd-col xd-col--center xd-gap-sm">
              <div class="square square--brand" :style="{ width: `${item.px}px`, height: `${item.px}px` }" />
              <span class="xd-code">{{ item.name }} {{ item.px }}</span>
              <span class="xd-sub">{{ item.use }}</span>
            </div>
          </div>
        </div>
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div class="xd-label">
            指示符 --xh-control-indicator-*
          </div>
          <div class="xd-row xd-gap-lg sizes">
            <div v-for="item in indicators" :key="item.name" class="xd-col xd-col--center xd-gap-sm">
              <div class="square" :style="{ width: `${item.px}px`, height: `${item.px}px` }" />
              <span class="xd-code">{{ item.name }} {{ item.px }}</span>
              <span class="xd-sub">紧凑 {{ item.compact }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.sizes {
  align-items: flex-end;
}

.square {
  border: 1px solid var(--vp-c-text-3);
}

.square--brand {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
</style>
