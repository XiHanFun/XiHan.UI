<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下照示例的标记画：页头、筛选条、表格、分页；表格里写清三种表体状态各由哪个部件承担
const filters = ["文本字段 · 关键词", "选择器 · 状态", "单选组（分段）· 时间粒度", "分隔线", "文字提示触发器 · 清空条件"];
const bodies = [
  { name: "表体", sub: "当前页的行；状态列放标签，语气随状态", kind: "brand" },
  { name: "loading 部件", sub: "loading 为真且表体为空才露面，放加载指示器", kind: "dashed" },
  { name: "empty 部件", sub: "表体为空且不在取数时露面，放空状态组件", kind: "dashed" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--soft">
        <div class="xd-row xd-row--between">
          <span class="xd-title">页头 · 标题 + 共几条 / 筛后几条</span>
          <div class="xd-row xd-gap-sm">
            <span class="xd-tag">刷新</span>
            <span class="xd-tag">导出</span>
          </div>
        </div>
      </div>
      <div class="xd-box">
        <span class="xd-label">筛选条：一行，按底边对齐</span>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span v-for="item in filters" :key="item" class="xd-tag">{{ item }}</span>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" label="收窄同一份数据" />
      <div class="xd-box xd-box--brand">
        <div class="xd-row xd-row--between">
          <span class="xd-title">表格 · columns + rows</span>
          <span class="xd-sub xd-code">v-model:sort · v-model:selection</span>
        </div>
        <div class="xd-row xd-gap-sm">
          <span class="xd-label">表头</span>
          <span class="xd-tag">全选把手</span>
          <span class="xd-tag">列名 + 排序钮</span>
        </div>
        <div class="xd-grid xd-gap-sm" style="grid-template-columns: repeat(3, 1fr)">
          <div v-for="body in bodies" :key="body.name" class="xd-box" :class="body.kind === 'dashed' ? 'xd-box--dashed' : ''">
            <div class="xd-title xd-code">
              {{ body.name }}
            </div>
            <div class="xd-sub">
              {{ body.sub }}
            </div>
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--soft">
        <div class="xd-row xd-row--between">
          <span class="xd-title">分页 · count = 筛后条数</span>
          <span class="xd-sub xd-code">v-model:page</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
