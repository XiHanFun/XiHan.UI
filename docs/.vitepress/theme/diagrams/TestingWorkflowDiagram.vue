<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一步一行：左边是这一步的名字，右边是这一步跑什么；中间三步标品牌色，本地走完才轮到 CI
const steps = [
  { stage: "改动", title: "headless · 适配器 · 皮肤与令牌 · 浮层 · 文档", code: "改了兄弟包先重建它的 dist：pnpm --filter <包> build", brand: false },
  { stage: "最小测试", title: "只跑被改组件的那几份用例", code: "pnpm --filter <包> exec vitest run <组件>", brand: true },
  { stage: "门禁模块", title: "只点相关的模块，跑完再汇总", code: "pnpm gate <模块…> --keep-going", brand: true },
  { stage: "浏览器测试", title: "只跑相关分类与包；画面改动进容器比位图", code: "pnpm test:browser <分类…> --pkg=<包>  ·  pnpm visual:baseline", brand: true },
  { stage: "提交前", title: "全量门禁、类型检查、改动文件的 lint，补跑相关的 gate:*", code: "pnpm gate  ·  pnpm typecheck  ·  pnpm exec eslint <文件…>", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="step.stage">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label">{{ step.stage }}</span>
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
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--muted">品牌色三步任何一步红了，都回到改动重来</span>
        <span class="xd-tag xd-tag--muted">浏览器测试与全量门禁慢，只在最后跑一次</span>
      </div>
      <DiagramArrow dir="down" :length="18" label="推送 / PR" />
      <div class="xd-box xd-box--dashed">
        <div class="xd-title">
          CI 的各个 job
        </div>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span class="xd-tag">静态门禁与 Lint</span>
          <span class="xd-tag">类型检查</span>
          <span class="xd-tag">构建与产物</span>
          <span class="xd-tag">文档站与 Nuxt 示例</span>
          <span class="xd-tag">单测</span>
          <span class="xd-tag">浏览器态</span>
          <span class="xd-tag">性能预算与自定义元素示例</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
