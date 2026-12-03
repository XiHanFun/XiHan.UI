<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从外到内四层：文档 → 块 → 行内 → 样式。列表项里又是一组块，所以块这一层可以自己套自己（最多三层列表）
const blocks = ["paragraph { runs }", "heading { level, runs }", "list { ordered, start?, items }", "divider"];
const inlines = ["text { text, marks? }", "field { field, format?, marks? }", "break"];
const marks = ["bold", "italic", "underline", "lineThrough", "superscript", "subscript", "color", "background", "fontSize", "fontFamily", "link"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">文档</span>
        <div class="xd-flex-1 xd-code">
          RichTextDocument { blocks }
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band">
        <span class="xd-band__label">块 RichBlock</span>
        <div class="xd-flex-1 xd-col xd-gap-sm">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="name in blocks" :key="name" class="xd-tag xd-tag--brand xd-code">{{ name }}</span>
          </div>
          <div class="xd-sub">
            段落与标题可带 align；list 的 items 每一项是 { blocks }，又回到这一层，最多嵌套三层
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="paragraph 与 heading 的 runs" :length="18" />
      <div class="xd-band">
        <span class="xd-band__label">行内 RichInline</span>
        <div class="xd-flex-1 xd-col xd-gap-sm">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="name in inlines" :key="name" class="xd-tag xd-tag--brand xd-code">{{ name }}</span>
          </div>
          <div class="xd-sub">
            field 只记字段路径与格式说明，显示什么值由使用方给出
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="text 与 field 的 marks" :length="18" />
      <div class="xd-band">
        <span class="xd-band__label">样式 RichMarks</span>
        <div class="xd-flex-1 xd-row xd-row--wrap xd-gap-sm">
          <span v-for="name in marks" :key="name" class="xd-tag xd-code">{{ name }}</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
