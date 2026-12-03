<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一组命令一条带：左边是组名，中间是命令，下面一行写这组命令读什么、产出什么。查询组标品牌色
const groups = [
  {
    label: "查询",
    commands: ["list", "info", "doc", "demo", "token", "parts", "design.md", "changelog"],
    sub: "读包内 data/ 的离线数据，输出 Markdown 或 JSON；查不到时 stderr 给候选",
    brand: true,
  },
  {
    label: "迁移",
    commands: ["migrate"],
    sub: "不读离线数据，读各 major 的迁移规则与公开面差异，改写项目源码",
    brand: false,
  },
  {
    label: "集成",
    commands: ["mcp", "setup"],
    sub: "mcp 把查询包成 MCP 工具；setup 把钉住版本的服务配置与使用技能写进项目",
    brand: false,
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="460px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--soft xd-center">
        <span class="xd-code">xihan-ui &lt;命令&gt; [参数] [--framework] [--format]</span>
      </div>
      <div v-for="group in groups" :key="group.label" class="xd-band" :class="{ 'xd-band--brand': group.brand }">
        <span class="xd-band__label">{{ group.label }}</span>
        <div class="xd-flex-1 xd-col xd-gap-sm">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="command in group.commands" :key="command" class="xd-tag xd-code" :class="{ 'xd-tag--brand': group.brand }">{{ command }}</span>
          </div>
          <div class="xd-sub">
            {{ group.sub }}
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm xd-row--center">
        <span class="xd-tag xd-tag--muted">退出码 0 成功</span>
        <span class="xd-tag xd-tag--muted">1 查不到 · 核对未过 · migrate --check 有要改的</span>
        <span class="xd-tag xd-tag--muted">2 用法错误</span>
      </div>
    </div>
  </DiagramFrame>
</template>
