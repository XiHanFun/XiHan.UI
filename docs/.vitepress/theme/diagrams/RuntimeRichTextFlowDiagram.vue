<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 进来两条路、出去三条路，中间只有一份 JSON 模型；HTML 只在两头出现
const inputs = [
  { code: "parseRichTextHtml(html)", sub: "按白名单换成模型，丢掉的记进 dropped" },
  { code: "checkRichTextDocument(json)", sub: "从库里、接口里读到的 JSON 先查形状" },
];
const outputs = [
  { code: "serializeRichTextHtml", sub: "转义后的 HTML 串", entry: "rich-text" },
  { code: "richTextPlainText", sub: "纯文字，列表带序号", entry: "rich-text" },
  { code: "renderRichText", sub: "DocumentFragment，不碰 innerHTML", entry: "rich-text-dom" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-grid" style="grid-template-columns: repeat(2, 1fr);">
        <div v-for="item in inputs" :key="item.code" class="xd-col xd-col--center xd-gap-sm">
          <div class="xd-box xd-center" style="width: 100%;">
            <div class="xd-code">
              {{ item.code }}
            </div>
            <div class="xd-sub">
              {{ item.sub }}
            </div>
          </div>
          <DiagramArrow dir="down" :length="20" />
        </div>
      </div>
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          RichTextDocument
        </div>
        <div class="xd-sub">
          只存 JSON：块、行内、样式；存进模板、数据库与接口的只有它
        </div>
      </div>
      <div class="xd-grid" style="grid-template-columns: repeat(3, 1fr);">
        <div v-for="item in outputs" :key="item.code" class="xd-col xd-col--center xd-gap-sm">
          <DiagramArrow dir="down" :length="20" />
          <div class="xd-box xd-center" :class="{ 'xd-box--dashed': item.entry === 'rich-text-dom' }" style="width: 100%;">
            <div class="xd-code">
              {{ item.code }}
            </div>
            <div class="xd-sub">
              {{ item.sub }}
            </div>
            <span class="xd-tag xd-tag--muted xd-code">./{{ item.entry }}</span>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
