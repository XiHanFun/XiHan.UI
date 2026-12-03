<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 零件按用途分三组：常驻的面板与画布层、按需打开的对话框、给命令与菜单用的工厂函数
const groups = [
  { title: "面板", tags: ["xh-designer-properties", "xh-designer-palette", "xh-designer-outline", "xh-designer-history", "xh-designer-issues"] },
  { title: "画布层", tags: ["xh-designer-ruler", "xh-designer-transform", "xh-designer-minimap"] },
  { title: "版式与对话框", tags: ["xh-designer-frame", "xh-designer-settings", "xh-designer-field-import", "xh-designer-json-editor", "xh-designer-tour"] },
  { title: "函数", tags: ["createCommandToolbar", "createCommandMenubar", "createPanelHost", "startDrag", "createDesignerSettingsHost"] },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band">
        <span class="xd-band__label">设计器元素</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            持有文档与 designer-kit 的历史栈，做命中判断，把事件翻成编辑操作
          </div>
          <div class="xd-sub">
            打印、流程、表单、报表四款各是一个这样的元素
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--center xd-gap-lg">
        <DiagramArrow dir="down" label="数据：property 赋值" />
        <DiagramArrow dir="up" label="意图：冒泡的 CustomEvent" />
      </div>
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label xd-code">designer-shell</span>
        <div class="xd-flex-1 xd-grid xd-gap-sm" style="grid-template-columns: repeat(2, minmax(0, 1fr));">
          <div v-for="group in groups" :key="group.title" class="xd-box">
            <div class="xd-label">
              {{ group.title }}
            </div>
            <div class="xd-row xd-row--wrap xd-gap-sm">
              <span v-for="tag in group.tags" :key="tag" class="xd-tag xd-code">{{ tag }}</span>
            </div>
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="按需注册、只消费语义令牌" />
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div class="xd-box xd-box--muted xd-flex-1 xd-center">
          <div class="xd-title">
            库内元素
          </div>
          <div class="xd-sub xd-code">
            xh-field · xh-tree · xh-dialog · xh-splitter …
          </div>
        </div>
        <div class="xd-box xd-box--muted xd-flex-1 xd-center">
          <div class="xd-title xd-code">
            designer-kit
          </div>
          <div class="xd-sub">
            视口、吸附、属性描述、扩展合并
          </div>
        </div>
        <div class="xd-box xd-box--muted xd-flex-1 xd-center">
          <div class="xd-title xd-code">
            style.css
          </div>
          <div class="xd-sub">
            零件样式，与组件皮肤成对引入
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
