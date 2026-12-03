<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 本库可以停在哪一级：每往下一级，库包办的多一点，你自己写的少一点
const levels = [
  {
    name: "令牌",
    entry: "@xihan-ui/tokens/tokens.css",
    gives: "颜色、间距、圆角、字号等 CSS 变量，明暗随 data-theme 切换",
    yours: "结构、行为、ARIA 与全部样式",
  },
  {
    name: "皮肤",
    entry: "@xihan-ui/styles",
    gives: "按 data-scope / data-part / data-state 上色的整套皮肤，data-tone 语气族",
    yours: "结构、行为与 ARIA",
  },
  {
    name: "无头层",
    entry: "useSwitch() · connectSwitch()",
    gives: "状态、键盘、ARIA、事件，以及皮肤要认的全部属性",
    yours: "标签怎么选、结构怎么摆",
  },
  {
    name: "现成组件",
    entry: "XhSwitch · <xh-switch>",
    gives: "标准结构：文字包进 label、带 name 时生成表单影子",
    yours: "业务数据与事件处理",
  },
  {
    name: "服务与能力包",
    entry: "createNotificationService() · @xihan-ui/markdown …",
    gives: "在组件树外命令式调用；Markdown、导出表格等可选能力",
    yours: "调用时机与文案",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-grid xd-gap-sm" style="grid-template-columns: 7rem 1fr 1fr; padding: 0 13px">
        <span class="xd-label">停在这一级</span>
        <span class="xd-label">库替你做的</span>
        <span class="xd-label">你自己写的</span>
      </div>
      <div
        v-for="(level, index) in levels"
        :key="level.name"
        class="xd-box"
        :class="index === levels.length - 1 ? 'xd-box--dashed' : 'xd-box--soft'"
        :style="{ marginInlineStart: `${index * 14}px` }"
      >
        <div class="xd-grid xd-gap-sm" style="grid-template-columns: 7rem 1fr 1fr; align-items: start">
          <div class="xd-col">
            <span class="xd-title xd-brand-text">{{ level.name }}</span>
          </div>
          <div class="xd-col">
            <span class="xd-code">{{ level.entry }}</span>
            <span class="xd-sub">{{ level.gives }}</span>
          </div>
          <span class="xd-sub">{{ level.yours }}</span>
        </div>
      </div>
      <div class="xd-row xd-row--between" style="padding: 0 13px">
        <span class="xd-tag xd-tag--muted">越往上，自由度越高</span>
        <span class="xd-tag xd-tag--brand">越往下，库包办得越多</span>
      </div>
    </div>
  </DiagramFrame>
</template>
