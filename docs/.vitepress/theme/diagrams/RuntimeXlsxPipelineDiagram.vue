<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一步一行：宿主只负责第一步的映射，其余都在 writeXlsx 里完成，最后按运行环境分两个出口
const cellTypes = ["text", "number", "date", "boolean"];
const parts = ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/worksheets/sheetN.xml"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band">
        <span class="xd-band__label">数据</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            记录数组、接口返回的表格
          </div>
          <div class="xd-sub">
            宿主按列定义映射成工作簿：表头、每一格的类型与格式
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">工作簿模型</span>
        <div class="xd-flex-1 xd-col xd-gap-sm">
          <div class="xd-code">
            { sheets: [{ name, rows, merges?, columnWidths?, frozen? }] }
          </div>
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="type in cellTypes" :key="type" class="xd-tag xd-tag--brand xd-code">{{ type }}</span>
            <span class="xd-sub">四种单元格，都可带 bold 与 align</span>
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="writeXlsx(workbook, { compression })" :length="22" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">检查</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            先查表名与合并区，再在写每一格时查值
          </div>
          <div class="xd-sub">
            不合法立即抛 XlsxError，只带错误码与位置，不静默修正
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">OOXML 部件</span>
        <div class="xd-flex-1 xd-col xd-gap-sm">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="part in parts" :key="part" class="xd-tag xd-code">{{ part }}</span>
          </div>
          <div class="xd-sub">
            文本写成内联字符串，日期换成序列值，格式与样式登记一次、按编号引用
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">打包</span>
        <div class="xd-flex-1">
          <div class="xd-title xd-code">
            writeZip(entries, { compression })
          </div>
          <div class="xd-sub">
            store 原样存放，deflate 用运行环境的 CompressionStream；时间戳固定为 1980-01-01
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="Uint8Array" :length="22" />
      <div class="xd-grid" style="grid-template-columns: repeat(2, 1fr);">
        <div class="xd-box xd-box--dashed xd-center">
          <div class="xd-title">
            浏览器
          </div>
          <div class="xd-sub">
            xlsxBlob 包成 Blob，交给下载链接或上传接口
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-center">
          <div class="xd-title">
            Node.js
          </div>
          <div class="xd-sub">
            直接写进文件或作为响应体返回
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
