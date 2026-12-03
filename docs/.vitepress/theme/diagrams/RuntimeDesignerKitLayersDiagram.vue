<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 主入口按能力分成几块；三个子入口单独计字节，画成虚线框
const main = [
  { title: "撤销重做", code: "createHistory · applyInSequence" },
  { title: "路径编辑", code: "applyPathOperation" },
  { title: "id 与剪贴板", code: "createIdAllocator · encodeClipboard" },
  { title: "视口", code: "fitRect · zoomBy · panBy" },
  { title: "吸附与对齐", code: "snapRect · alignRects · distributeRects" },
  { title: "框选与命中", code: "selectInMarquee · hitTest" },
  { title: "控制柄与标尺", code: "resizeWithHandle · rulerTicks" },
  { title: "网格与表格", code: "setGridItemRect · planCellMerge" },
  { title: "单位与字段树", code: "convertLength · listDataFields" },
  { title: "扩展", code: "createExtensionHost · commandForShortcut" },
];
const subs = [
  { title: "./properties", code: "属性描述 · 取值检查 · 编辑器表" },
  { title: "./schema", code: "问题形状 · 读取器" },
  { title: "./field-inference", code: "从样例或 JSON Schema 推断字段" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band">
        <span class="xd-band__label">设计器</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            文档模型 · 编辑操作 · 指针与键盘事件 · DOM 绘制
          </div>
          <div class="xd-sub">
            打印、流程、表单、报表四款，或你自己写的设计器
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="只调纯函数，拿回新值" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label xd-code">designer-kit</span>
        <div class="xd-flex-1 xd-col xd-gap-sm">
          <div class="xd-grid xd-gap-sm" style="grid-template-columns: repeat(2, minmax(0, 1fr));">
            <div v-for="item in main" :key="item.title" class="xd-box">
              <div class="xd-title">
                {{ item.title }}
              </div>
              <div class="xd-sub xd-code">
                {{ item.code }}
              </div>
            </div>
          </div>
          <div class="xd-grid xd-gap-sm" style="grid-template-columns: repeat(3, minmax(0, 1fr));">
            <div v-for="item in subs" :key="item.title" class="xd-box xd-box--dashed">
              <div class="xd-title xd-code">
                {{ item.title }}
              </div>
              <div class="xd-sub">
                {{ item.code }}
              </div>
            </div>
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="运行时依赖" />
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div class="xd-box xd-box--muted xd-flex-1 xd-center">
          <div class="xd-title xd-code">
            core
          </div>
          <div class="xd-sub">
            json · hotkey · options · date
          </div>
        </div>
        <div class="xd-box xd-box--muted xd-flex-1 xd-center">
          <div class="xd-title xd-code">
            pointer
          </div>
          <div class="xd-sub">
            滚轮换算
          </div>
        </div>
        <div class="xd-box xd-box--muted xd-flex-1 xd-center">
          <div class="xd-title xd-code">
            expression
          </div>
          <div class="xd-sub">
            格式说明的检查
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
