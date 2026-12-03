<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 每一步只存待执行方向的那组操作：撤销栈里放逆操作，重做栈里放正向操作
const undoStack = ["第 3 步：移动（栈顶）", "第 2 步：改名", "第 1 步：添加"];
const redoStack = ["第 4 步：删除（已撤销）"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--brand xd-flex-1">
          <div class="xd-title xd-code">
            execute(operations, { merge, label })
          </div>
          <div class="xd-sub">
            apply 依次应用，得到新文档与逆操作；文档引用没变就什么都不做
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="逆操作入撤销栈 · 同一合并键且没封口时并进栈顶 · 清空重做栈" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1">
          <div class="xd-label">
            撤销栈（存逆操作）
          </div>
          <div class="xd-col xd-gap-sm">
            <span v-for="item in undoStack" :key="item" class="xd-tag">{{ item }}</span>
          </div>
        </div>
        <div class="xd-col xd-col--center xd-gap-sm">
          <DiagramArrow dir="right" label="undo()" :length="64" />
          <DiagramArrow dir="left" label="redo()" :length="64" />
        </div>
        <div class="xd-box xd-flex-1">
          <div class="xd-label">
            重做栈（存正向操作）
          </div>
          <div class="xd-col xd-gap-sm">
            <span v-for="item in redoStack" :key="item" class="xd-tag xd-tag--muted">{{ item }}</span>
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            撤销一步
          </div>
          <div class="xd-sub">
            应用栈顶的逆操作，应用时得到的逆操作就是重做所需，搬进重做栈
          </div>
        </div>
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            事务
          </div>
          <div class="xd-sub xd-code">
            begin → 多次 execute → commit
          </div>
          <div class="xd-sub">
            提交时合成一步；rollback 回到 begin 之前
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
