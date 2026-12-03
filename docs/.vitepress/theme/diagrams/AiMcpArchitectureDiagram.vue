<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const tools = ["xihan_ui_list", "xihan_ui_info", "xihan_ui_doc", "xihan_ui_demo", "xihan_ui_token", "xihan_ui_parts", "xihan_ui_design_md", "xihan_ui_changelog"];
const prompts = ["xihan-ui-expert", "xihan-ui-page-generator"];
const data = ["components.json", "pages.json", "demos.json", "tokens.json", "design.md", "changelog.md"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box">
        <div class="xd-title">
          智能体（MCP 客户端）
        </div>
        <div class="xd-sub">
          Claude Code、Codex、VS Code 等：按配置里的 command 与 args 启动子进程
        </div>
      </div>
      <DiagramArrow dir="both" label="stdio · 一行一条 JSON-RPC 2.0" :length="24" />
      <div class="xd-box xd-box--brand xd-col xd-gap-sm">
        <div class="xd-row xd-row--between xd-row--wrap">
          <span class="xd-title xd-code">xihan-ui mcp</span>
          <span class="xd-sub">启动时按工作目录识别适配器与已装版本</span>
        </div>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span class="xd-label">工具（只读）</span>
          <span v-for="tool in tools" :key="tool" class="xd-tag xd-code">{{ tool }}</span>
        </div>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span class="xd-label">提示词</span>
          <span v-for="prompt in prompts" :key="prompt" class="xd-tag xd-code">{{ prompt }}</span>
        </div>
      </div>
      <DiagramArrow dir="down" label="首次用到才读" :length="24" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--soft xd-flex-1 xd-col xd-gap-sm">
          <span class="xd-label">包内 data/（与 CLI 同版本）</span>
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="file in data" :key="file" class="xd-tag xd-tag--muted xd-code">{{ file }}</span>
          </div>
        </div>
        <div class="xd-box xd-box--soft xd-col xd-gap-sm">
          <span class="xd-label">包内 skills/</span>
          <span class="xd-code">xihan-ui/SKILL.md</span>
          <span class="xd-sub">xihan-ui-expert 的正文</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
