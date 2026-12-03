<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从空目录到能跑的页面：每一步写进哪个文件
const steps = [
  { title: "建项目", code: "pnpm create vite", file: "脚手架生成的整个目录" },
  { title: "装包", code: "适配器 + @xihan-ui/styles + @xihan-ui/tokens", file: "package.json" },
  { title: "引皮肤", code: "import \"@xihan-ui/styles\"", file: "应用入口" },
  { title: "全局中文", code: "zhCN 交给全局配置一次", file: "根组件或入口" },
  { title: "明暗控制器", code: "createVisualEnvironmentController", file: "visual.ts，整个应用一台" },
  { title: "页面", code: "表单 → 确认对话框 → 轻提示", file: "App" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-col--center">
      <template v-for="(step, index) in steps" :key="step.title">
        <DiagramArrow v-if="index > 0" dir="down" />
        <div class="xd-box xd-row xd-row--between" :class="{ 'xd-box--brand': index === steps.length - 1 }" style="width: 100%">
          <span class="xd-title">{{ step.title }}</span>
          <span class="xd-code">{{ step.code }}</span>
          <span class="xd-sub">{{ step.file }}</span>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
