<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一行一种介质，三列是三个档位；空档写成破折号，表示这种介质在该档没有成员
const media = [
  {
    name: "JS / TS 导出",
    bound: ["包名与子路径", "Xh* 组件", "connect*", "*Props 类型"],
    additive: ["*Context 类型", "CEM 条目"],
    excluded: ["headless 内部算子", "dist/ 文件名"],
  },
  {
    name: "解剖属性",
    bound: ["data-scope", "data-part", "data-xh-part", "requiredParts"],
    additive: [],
    excluded: [],
  },
  {
    name: "data-* 状态",
    bound: ["data-value", "皮肤选中的属性与取值"],
    additive: [],
    excluded: ["皮肤未选中的属性", "data-xh-* 库自用标记"],
  },
  {
    name: "CSS 与 @layer",
    bound: ["层名与顺序", "全局令牌名", "组件覆盖槽", "关键帧名"],
    additive: [],
    excluded: ["其余 --xh-_ 私有槽", "令牌的取值"],
  },
  {
    name: "自定义元素",
    bound: ["标签", "observed attribute", "事件名与 detail", "命令式方法"],
    additive: ["attribute 名词汇表"],
    excluded: ["Xh*Element 的继承", "partContract"],
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-grid xd-gap-sm" style="grid-template-columns: 104px 1fr 1fr 1fr">
      <span class="xd-label">介质</span>
      <span class="xd-label xd-brand-text">受约束 · 改名即 major</span>
      <span class="xd-label">只增不减</span>
      <span class="xd-label">排除 · 随时可变</span>
      <template v-for="row in media" :key="row.name">
        <div class="xd-box xd-box--soft">
          <span class="xd-title">{{ row.name }}</span>
        </div>
        <div class="xd-box xd-box--brand">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="item in row.bound" :key="item" class="xd-tag xd-tag--brand">{{ item }}</span>
          </div>
        </div>
        <div class="xd-box">
          <div v-if="row.additive.length" class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="item in row.additive" :key="item" class="xd-tag">{{ item }}</span>
          </div>
          <span v-else class="xd-sub">—</span>
        </div>
        <div class="xd-box xd-box--dashed">
          <div v-if="row.excluded.length" class="xd-row xd-row--wrap xd-gap-sm">
            <span v-for="item in row.excluded" :key="item" class="xd-tag xd-tag--muted">{{ item }}</span>
          </div>
          <span v-else class="xd-sub">—</span>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
