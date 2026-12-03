<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上：五项设置各改哪一层；下：同一组设置导出三份接入代码，品牌色在三份里是同一套
const settings = [
  { name: "品牌色", target: "deriveBrandScale(种子)", effect: "整套 --xh-color-brand-* 色阶" },
  { name: "明暗", target: "data-theme", effect: "语义层取值" },
  { name: "密度", target: "data-density", effect: "控件盒与间隙" },
  { name: "对比度", target: "data-contrast", effect: "边界加深" },
  { name: "圆角", target: "--xh-radius-seed", effect: "五档圆角与形状角色" },
];
const exports = [
  { name: "CSS", body: "brandScaleCss 取值块；圆角不是默认时另加 :root 种子" },
  { name: "HTML", body: "根元素上的 data-theme、data-brand，非缺省的密度与对比度" },
  { name: "TypeScript", body: "registerBrand + createVisualEnvironmentController" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">起点</span>
        <div class="xd-flex-1 xd-sub">
          选一套预设，或直接逐项改；与哪套预设完全一致，哪套就显示为选中
        </div>
      </div>
      <div class="xd-row xd-row--center">
        <DiagramArrow dir="down" :length="20" />
      </div>
      <div class="xd-col xd-gap-sm">
        <div v-for="item in settings" :key="item.name" class="xd-grid setting">
          <span class="xd-title">{{ item.name }}</span>
          <span class="xd-code xd-brand-text">{{ item.target }}</span>
          <span class="xd-sub">{{ item.effect }}</span>
        </div>
      </div>
      <div class="xd-row xd-row--center">
        <DiagramArrow dir="down" label="预览区就地生效，设置存进当前浏览器" :length="24" />
      </div>
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div v-for="item in exports" :key="item.name" class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            {{ item.name }}
          </div>
          <div class="xd-sub">
            {{ item.body }}
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.setting {
  grid-template-columns: 72px 200px 1fr;
  align-items: baseline;
  gap: 12px;
  padding: 4px 8px;
  border-bottom: 1px solid var(--vp-c-divider);
}
</style>
