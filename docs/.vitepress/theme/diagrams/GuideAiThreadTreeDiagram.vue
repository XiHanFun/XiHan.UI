<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一棵会话树：同一 parentId 下的几条互为分支，选中的一支用品牌色。右栏是每一处分叉由哪个方法造出来
const rows = [
  { depth: 0, id: "u1", text: "写首诗", note: "submit", picked: true },
  { depth: 1, id: "a1", text: "第一版（status: complete）", note: "原回复留作分支", picked: false },
  { depth: 1, id: "a2", text: "第二版", note: "regenerate(a1) 新建并选中", picked: true },
  { depth: 2, id: "u2", text: "改成五言", note: "submit", picked: false },
  { depth: 2, id: "u3", text: "改成七言", note: "edit(u2) 新建并选中", picked: true },
  { depth: 3, id: "a3", text: "被截断的回复（status: aborted）", note: "stop() 之后可 continue()", picked: true },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <div v-for="row in rows" :key="row.id" class="xd-row xd-gap-sm">
        <div :style="{ width: `${row.depth * 28}px`, flex: 'none' }" />
        <div class="xd-box xd-flex-1" :class="row.picked ? 'xd-box--brand' : 'xd-box--muted'">
          <span class="xd-code">{{ row.id }}</span>
          <span class="xd-sub"> {{ row.text }}</span>
        </div>
        <span class="xd-tag" :class="row.picked ? 'xd-tag--brand' : 'xd-tag--muted'">{{ row.note }}</span>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--brand">选中的一支连成 snapshot.messages</span>
        <span class="xd-tag xd-tag--muted">branches[a2] = { index: 1, count: 2 }</span>
        <span class="xd-tag xd-tag--muted">retry() 撤掉失败回复，不产生分支</span>
      </div>
    </div>
  </DiagramFrame>
</template>
