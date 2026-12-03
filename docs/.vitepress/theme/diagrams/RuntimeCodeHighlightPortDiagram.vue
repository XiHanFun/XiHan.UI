<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const choices = [
  { value: "不传（undefined）", sub: "动态 import @xihan-ui/code-highlight；没装就纯文本", brand: true },
  { value: "传一个 HighlighterPort", sub: "用你的实现，组件侧不改", brand: false },
  { value: "传 null", sub: "整个关闭，不去加载默认实现", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <span class="xd-label">代码视图的 highlighter</span>
      <div class="xd-grid xd-gap-sm" style="grid-template-columns: repeat(3, minmax(0, 1fr))">
        <div v-for="choice in choices" :key="choice.value" class="xd-box" :class="{ 'xd-box--brand': choice.brand }">
          <div class="xd-title">
            {{ choice.value }}
          </div>
          <div class="xd-sub">
            {{ choice.sub }}
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" label="complete 为 true，或开了 highlightWhileStreaming" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">端口</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            highlight(code, lang) → CodeToken[] | null
          </div>
          <div class="xd-sub">
            同步调用；null 表示这次不着色（空串、超长、不认识的语言、实现没就绪），一律退回纯文本
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" label="每个记号一个 span" />
      <div class="xd-band">
        <span class="xd-band__label">皮肤</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            data-kind = comment · string · number · keyword · punctuation
          </div>
          <div class="xd-sub">
            先取 --xh-code-view-*-fg；没设时字符串、数字、关键字退到 --xh-syntax-*，注释与标点退到前景色；plain 不另上色
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
