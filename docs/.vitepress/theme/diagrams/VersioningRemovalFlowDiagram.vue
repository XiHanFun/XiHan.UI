<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一步一行：左边是谁在做，右边是这一步做什么。机器把关的两步标品牌色
const before = [
  { who: "作者", title: "在源码里改名或删除一个公开名字", code: "组件 · prop · 部件 · 令牌 · 覆盖槽 · 元素 attribute", gate: false },
  { who: "门禁", title: "pnpm gate:surface 报红", code: "check-public-surface：基线里有、当前没有", gate: true },
  { who: "作者", title: "pnpm surface:update 推上新基线", code: "ui/tooling/public-surface.json", gate: false },
  { who: "门禁", title: "基线变了，PR 必须带 changeset", code: "check-changeset-required", gate: true },
];

const after = [
  { who: "作者", title: "能机改的改名写进 CLI 迁移规则", code: "ui/packages/tools/cli/src/migrations/v<主版本>.ts" },
  { who: "发版", title: "更新日志顶部单列一节，逐条旧名 → 替换写法", code: "changeset version 汇总进 CHANGELOG" },
  { who: "使用方", title: "npx -y @xihan-ui/cli migrate <从版本> <到版本>", code: "改写源码，改不了的报出位置" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in before" :key="step.title">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.gate }">
          <span class="xd-band__label">{{ step.who }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub xd-code">
              {{ step.code }}
            </div>
          </div>
        </div>
      </template>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--warning xd-flex-1">
          <div class="xd-title">
            受约束的成员
          </div>
          <div class="xd-sub">
            major changeset，逐条写旧名与替换写法
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-flex-1">
          <div class="xd-title">
            排除档、实验包的成员
          </div>
          <div class="xd-sub">
            patch / minor changeset，更新基线不代表 major
          </div>
        </div>
      </div>
      <template v-for="step in after" :key="step.title">
        <DiagramArrow dir="down" :length="18" />
        <div class="xd-band">
          <span class="xd-band__label">{{ step.who }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub xd-code">
              {{ step.code }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
