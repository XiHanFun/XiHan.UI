<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左右两栏同一批节点：左边是作者写的声明，右边是接线后同一节点上多出来的属性
const before = [
  "<xh-dialog>",
  "  <button data-xh-part=\"trigger\">",
  "  <div data-xh-part=\"positioner\">",
  "    <div data-xh-part=\"content\">",
];
const after = [
  "<button data-xh-part=\"trigger\"",
  "  data-scope=\"dialog\" data-part=\"trigger\"",
  "  type=\"button\" aria-haspopup=\"dialog\"",
  "  aria-expanded=\"false\" data-state=\"closed\">",
  "<div data-xh-part=\"content\"",
  "  data-scope=\"dialog\" data-part=\"content\"",
  "  role=\"dialog\" aria-modal=\"true\" …>",
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col">
      <div class="xd-row xd-row--stretch">
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div class="xd-label">
            作者写的 Light DOM
          </div>
          <div class="xd-box xd-flex-1">
            <div v-for="(line, i) in before" :key="i" class="xd-code xd-pre">
              {{ line }}
            </div>
          </div>
        </div>
        <DiagramArrow label="升级、接线" />
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div class="xd-label">
            接线后，同一批节点
          </div>
          <div class="xd-box xd-box--brand xd-flex-1">
            <div v-for="(line, i) in after" :key="i" class="xd-code xd-pre">
              {{ line }}
            </div>
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--dashed xd-box--muted xd-center">
        元素只往作者的节点上写属性与处理器：data-xh-part 是作者的声明，data-scope / data-part 是库的投影，皮肤按后者选中节点
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.xd-pre {
  white-space: pre;
}
</style>
