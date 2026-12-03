<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 同一份源头分两路发布：左路随 npm 包、与项目版本对齐；右路随文档站、对应最新发布版
const channels = [
  {
    title: "npm 包 @xihan-ui/cli",
    tag: "版本与项目对齐",
    brand: true,
    items: ["data/：组件、文档页、示例、令牌、design.md、更新日志", "skills/xihan-ui/SKILL.md：使用技能"],
    uses: ["CLI 命令", "MCP 工具与提示词", "setup 写进项目的技能"],
  },
  {
    title: "文档站 ui.docs.xihanfun.com",
    tag: "对应最新发布版",
    brand: false,
    items: ["llms.txt 索引、汇编与每页 .md", "design.md、ai/SKILL.md、llms-tokens.txt"],
    uses: ["粘进对话的网址", "能联网读网页的工具"],
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--soft xd-center">
        <div class="xd-title">
          同一份源头
        </div>
        <div class="xd-sub">
          组件元数据 · docs/ 文档页与示例 · 设计令牌 · 使用技能
        </div>
      </div>
      <div class="xd-row xd-row--center xd-gap-lg">
        <DiagramArrow dir="down" label="随包发布" :length="20" />
        <DiagramArrow dir="down" label="文档站构建" :length="20" />
      </div>
      <div class="xd-grid" style="grid-template-columns: 1fr 1fr">
        <div v-for="channel in channels" :key="channel.title" class="xd-col xd-gap-sm">
          <div class="xd-box xd-col xd-gap-sm" :class="{ 'xd-box--brand': channel.brand }">
            <div class="xd-row xd-row--between xd-row--wrap xd-gap-sm">
              <span class="xd-title">{{ channel.title }}</span>
              <span class="xd-tag" :class="{ 'xd-tag--brand': channel.brand, 'xd-tag--muted': !channel.brand }">{{ channel.tag }}</span>
            </div>
            <div v-for="item in channel.items" :key="item" class="xd-sub">
              {{ item }}
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--dashed xd-row xd-row--wrap xd-gap-sm">
            <span class="xd-label">智能体怎么用</span>
            <span v-for="use in channel.uses" :key="use" class="xd-tag">{{ use }}</span>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
