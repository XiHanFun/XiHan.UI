<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下离页面越来越近：每一层写明阴影档、取它的令牌与典型部件；最下一层是不投影的页面面
const layers = [
  { shadow: "lg", tokens: "--xh-material-elevated-shadow", who: "Dialog、Drawer、Command、Tour、Notification", brand: true, indent: 0 },
  { shadow: "md", tokens: "--xh-material-frosted-shadow", who: "菜单、候选列表、Popover、HoverCard、Tooltip", brand: false, indent: 1 },
  { shadow: "md", tokens: "--xh-elevation-floating", who: "日期与时间面板、Cascader、NavigationMenu、SideNav 弹出层", brand: false, indent: 1 },
  { shadow: "md", tokens: "--xh-elevation-lifted", who: "拖动中的 Sortable 与 FieldArray 条目、悬停的可交互 Card", brand: false, indent: 1 },
  { shadow: "sm", tokens: "--xh-elevation-raised", who: "Card、Switch 拇指、Tabs segmented 滑块", brand: false, indent: 2 },
];
const envs = [
  { name: "高对比", effect: "模态面与 Tooltip 去投影" },
  { name: "减少透明", effect: "关背景滤镜，投影保留" },
  { name: "强制色", effect: "投影全去，边界取系统色" },
  { name: "打印", effect: "四个海拔角色与材质投影全去" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-col xd-gap-sm">
        <div
          v-for="item in layers"
          :key="item.tokens"
          class="xd-band"
          :class="[{ 'xd-band--brand': item.brand }, `step-${item.indent}`]"
        >
          <span class="xd-band__label">阴影 {{ item.shadow }}</span>
          <div class="xd-flex-1">
            <div class="xd-code">
              {{ item.tokens }}
            </div>
            <div class="xd-sub">
              {{ item.who }}
            </div>
          </div>
        </div>
        <div class="xd-band step-3 page">
          <span class="xd-band__label">不投影</span>
          <div class="xd-flex-1">
            <div class="xd-code">
              solid · subtle · ghost
            </div>
            <div class="xd-sub">
              贴在页面上的面：边界只由 1px 描边承担
            </div>
          </div>
        </div>
      </div>
      <div class="xd-label">
        同一令牌名按环境原位降级
      </div>
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div v-for="env in envs" :key="env.name" class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            {{ env.name }}
          </div>
          <div class="xd-sub">
            {{ env.effect }}
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.step-1 {
  margin-inline-start: 16px;
}

.step-2 {
  margin-inline-start: 32px;
}

.step-3 {
  margin-inline-start: 48px;
}

.page {
  border-style: dashed;
  background: var(--vp-c-bg-soft);
}
</style>
