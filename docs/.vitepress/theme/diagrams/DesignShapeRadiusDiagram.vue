<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上：一颗种子乘出五档；中：形状角色只引其中三档；下：不随种子的两档与嵌套圆角的约束
const steps = [
  { name: "2xs", factor: "× 0.25", px: 2, used: false },
  { name: "xs", factor: "× 0.5", px: 4, used: true },
  { name: "sm", factor: "× 0.75", px: 6, used: false },
  { name: "md", factor: "× 1", px: 8, used: true },
  { name: "lg", factor: "× 1.25", px: 10, used: true },
];
const roles = [
  { role: "inset", from: "xs · 4px", use: "勾选方框、集合行、轨道里的段与滑块、字段里的标签" },
  { role: "control", from: "md · 8px", use: "按钮、字段、Toggle、Tooltip、方签 Tag" },
  { role: "surface", from: "md · 8px", use: "Card、列表容器、分段轨道、分页方块" },
  { role: "overlay", from: "引 surface", use: "Popover、Menu、候选面板、Tour 气泡" },
  { role: "sheet", from: "lg · 10px", use: "Dialog、Command、Drawer 朝页面的两角" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">种子</span>
        <div class="xd-flex-1">
          <div class="xd-code">
            --xh-radius-seed · 缺省 8px
          </div>
          <div class="xd-sub">
            换风格只改这一支，各档按比例一起变
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--center">
        <DiagramArrow dir="down" label="正系数倍" :length="24" />
      </div>
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div
          v-for="step in steps"
          :key="step.name"
          class="xd-box xd-flex-1 xd-center"
          :class="step.used ? 'xd-box--brand' : 'xd-box--dashed xd-box--muted'"
        >
          <div class="xd-code">
            --xh-radius-{{ step.name }}
          </div>
          <div class="xd-sub">
            {{ step.factor }} = {{ step.px }}px
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--center">
        <DiagramArrow dir="down" label="组件只引角色，不引档" :length="24" />
      </div>
      <div class="xd-col xd-gap-sm">
        <div v-for="item in roles" :key="item.role" class="xd-grid roles">
          <span class="xd-code xd-brand-text">--xh-shape-{{ item.role }}</span>
          <span class="xd-code">{{ item.from }}</span>
          <span class="xd-sub">{{ item.use }}</span>
        </div>
      </div>
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--dashed xd-flex-1">
          <div class="xd-code">
            --xh-shape-circle · 50%
          </div>
          <div class="xd-sub">
            宽高相等的圆，不随种子
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-flex-1">
          <div class="xd-code">
            --xh-shape-pill · 9999px
          </div>
          <div class="xd-sub">
            状态 chip 与一维对象，不随种子
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--tip">
        <div class="xd-title">
          嵌套：内层圆角 ≤ 外层圆角 − 内衬
        </div>
        <div class="xd-sub">
          浮层 8px 留 4px 内衬，选项行取 inset 4px；分段轨道 8px 留 2px 内衬，滑块取 inset 4px
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.roles {
  grid-template-columns: 150px 88px 1fr;
  align-items: baseline;
  gap: 12px;
  padding: 4px 8px;
  border-bottom: 1px solid var(--vp-c-divider);
}
</style>
