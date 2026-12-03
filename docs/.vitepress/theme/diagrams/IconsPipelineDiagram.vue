<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一列是构建期，一列是运行期：SVG 只在构建期被解析一次，运行期只剩结构化数据
const build = [
  { title: "SVG 目录", code: "自绘或第三方图标集，*.svg，不递归" },
  { title: "xihan-icons / ingestIconDir", code: "白名单标签与属性；非 24 网格就地归一" },
  { title: "IconRecord 模块", code: "export const ArrowDownIcon = { name, viewBox, nodes }" },
];
const run = [
  { title: "import { ArrowDownIcon }", code: "打包器只留引用到的那几枚" },
  { title: "<XhIcon :icon=\"ArrowDownIcon\" />", code: "逐节点建元素，不经 HTML 解析器" },
  { title: "svg（root）› g（glyph）", code: "尺寸、粗细、语气、旋转与翻转由 props 与皮肤决定" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-row xd-row--stretch">
      <div class="xd-col xd-flex-1 xd-gap-sm">
        <span class="xd-label">构建期</span>
        <template v-for="(step, i) in build" :key="step.title">
          <DiagramArrow v-if="i > 0" dir="down" :length="16" />
          <div class="xd-box" :class="{ 'xd-box--brand': i === 1 }">
            <div class="xd-title xd-code">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.code }}
            </div>
          </div>
        </template>
        <div class="xd-row xd-gap-sm">
          <span class="xd-tag xd-tag--muted">丢掉的属性记进 notes</span>
          <span class="xd-tag xd-tag--muted">转不了的进 skipped</span>
        </div>
      </div>
      <div class="xd-col xd-col--center">
        <DiagramArrow label="模块" />
      </div>
      <div class="xd-col xd-flex-1 xd-gap-sm">
        <span class="xd-label">运行期</span>
        <template v-for="(step, i) in run" :key="step.title">
          <DiagramArrow v-if="i > 0" dir="down" :length="16" />
          <div class="xd-box" :class="{ 'xd-box--brand': i === 1 }">
            <div class="xd-title xd-code">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.code }}
            </div>
          </div>
        </template>
      </div>
    </div>
  </DiagramFrame>
</template>
