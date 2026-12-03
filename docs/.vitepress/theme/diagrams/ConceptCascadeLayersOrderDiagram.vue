<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 作者样式里同一属性的胜负次序，上面的压过下面的；层序以应用声明 theme, base, xihan, components, utilities 为例
const xihan = ["xihan.overrides", "xihan.components", "xihan.motion", "xihan.tokens", "xihan.reset"];

const normal = [
  { name: "style 属性", note: "写在元素上的行内样式", kind: "muted" },
  { name: "无层样式", note: "没有包进任何 @layer 的规则", kind: "muted" },
  { name: "components · utilities", note: "排在 xihan 之后声明的层", kind: "muted" },
  ...xihan.map(name => ({ name, note: "", kind: "brand" })),
  { name: "theme · base", note: "排在 xihan 之前声明的层", kind: "muted" },
];

const important = [
  { name: "style 属性 !important", note: "", kind: "muted" },
  { name: "theme · base", note: "先声明的层反而更强", kind: "muted" },
  ...[...xihan].reverse().map(name => ({ name, note: "", kind: "brand" })),
  { name: "components · utilities", note: "", kind: "muted" },
  { name: "无层样式", note: "带 !important 时最弱", kind: "muted" },
];

const columns = [
  { title: "普通声明", items: normal },
  { title: "带 !important 的声明", items: important },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-row--stretch">
        <div v-for="column in columns" :key="column.title" class="xd-col xd-gap-sm xd-flex-1">
          <div class="xd-row xd-row--between">
            <span class="xd-label">{{ column.title }}</span>
            <span class="xd-tag xd-tag--muted">上强下弱</span>
          </div>
          <div
            v-for="item in column.items"
            :key="item.name"
            class="xd-box"
            :class="item.kind === 'brand' ? 'xd-box--brand' : 'xd-box--soft'"
            style="padding-block: 6px"
          >
            <span class="xd-code">{{ item.name }}</span>
            <span v-if="item.note" class="xd-sub" style="margin-inline-start: 8px">{{ item.note }}</span>
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--tip xd-center">
        右栏任何一条都压过左栏任何一条；特异性只在同一格里比较
      </div>
    </div>
  </DiagramFrame>
</template>
