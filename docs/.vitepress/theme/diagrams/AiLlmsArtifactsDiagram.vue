<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 主题按栏目与分册生成的几份，和站点在构建末尾追加的几份
const compiled = [
  { name: "llms-full.txt", sub: "全站正文" },
  { name: "llms-components.txt", sub: "components/ 组件参考" },
  { name: "llms-guide.txt", sub: "guide/ adapters/ runtime/" },
  { name: "<页面>.md", sub: "每页一份，站点地址后加 .md" },
];
const extras = [
  { name: "llms-tokens.txt", sub: "设计令牌全表" },
  { name: "design.md", sub: "缺省主题的设计语言" },
  { name: "ai/SKILL.md", sub: "使用技能" },
  { name: "skills/…", sub: "仓库技能副本与 FILES.txt" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band">
        <span class="xd-band__label">源文件</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            docs/**/*.md
          </div>
          <div class="xd-sub">
            示例内联成 Vue、React、Web Components 三段源码；组件卡片压成链接；配图换成「> 图：图注」
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="vitepress build 结束时" :length="20" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title xd-code">
          llms.txt
        </div>
        <div class="xd-sub">
          索引：机读资产清单 + 按栏目列出每页的标题、一句话摘要与地址
        </div>
      </div>
      <DiagramArrow dir="down" label="列出" :length="18" />
      <div class="xd-grid" style="grid-template-columns: 1fr 1fr">
        <div class="xd-box xd-col xd-gap-sm">
          <span class="xd-label">主题生成</span>
          <div v-for="item in compiled" :key="item.name">
            <div class="xd-code">
              {{ item.name }}
            </div>
            <div class="xd-sub">
              {{ item.sub }}
            </div>
          </div>
        </div>
        <div class="xd-box xd-box--soft xd-col xd-gap-sm">
          <span class="xd-label">站点追加</span>
          <div v-for="item in extras" :key="item.name">
            <div class="xd-code">
              {{ item.name }}
            </div>
            <div class="xd-sub">
              {{ item.sub }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
