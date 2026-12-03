<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 照布局根的网格画：头与脚横贯两列，侧栏与正文并排占中间一行；每块写区域名与放进去的组件
const headerStart = ["侧栏开关", "品牌名"];
const headerEnd = ["提示", "角标 + 按钮", "分隔线", "菜单（头像触发）"];
const content = [
  { name: "面包屑", sub: "当前项标 current" },
  { name: "页头", sub: "标题 + 右侧两颗按钮" },
  { name: "工具条", sub: "条目之间夹一道分隔" },
  { name: "卡片 × 统计", sub: "auto-fit 栅格，窄了自动换行" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-grid xd-gap-sm" style="grid-template-columns: 150px 1fr">
      <div class="xd-box xd-box--soft" style="grid-column: 1 / -1">
        <div class="xd-row xd-row--between xd-row--wrap xd-gap-sm">
          <div class="xd-row xd-gap-sm">
            <span class="xd-label">header</span>
            <span v-for="item in headerStart" :key="item" class="xd-tag">{{ item }}</span>
          </div>
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span class="xd-sub">margin-inline-start: auto →</span>
            <span v-for="item in headerEnd" :key="item" class="xd-tag">{{ item }}</span>
          </div>
        </div>
      </div>

      <div class="xd-box xd-box--brand">
        <span class="xd-label">sider</span>
        <div class="xd-title">
          侧栏导航
        </div>
        <div class="xd-col xd-gap-sm">
          <span class="xd-tag xd-tag--muted">工作台</span>
          <span class="xd-tag xd-tag--muted">订单 ▾</span>
          <span class="xd-tag xd-tag--brand">· 订单列表</span>
          <span class="xd-tag xd-tag--muted">· 退款处理</span>
          <span class="xd-tag xd-tag--muted">用户 ▸</span>
        </div>
        <div class="xd-sub">
          选中值落在叶子；展开集合另存一份
        </div>
      </div>

      <div class="xd-box">
        <span class="xd-label">content</span>
        <div class="xd-col xd-gap-sm">
          <div v-for="block in content" :key="block.name" class="xd-box xd-box--dashed">
            <div class="xd-title">
              {{ block.name }}
            </div>
            <div class="xd-sub">
              {{ block.sub }}
            </div>
          </div>
        </div>
      </div>

      <div class="xd-box xd-box--soft" style="grid-column: 1 / -1">
        <div class="xd-row xd-gap-sm">
          <span class="xd-label">footer</span>
          <span class="xd-sub">页脚文字</span>
          <span class="xd-tag">标签</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
