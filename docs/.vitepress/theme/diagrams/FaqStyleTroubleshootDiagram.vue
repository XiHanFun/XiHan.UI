<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下逐条问：左边是检查项，命中就往右看改法，没命中就往下走下一条
const steps = [
  {
    ask: "节点上有 data-scope / data-part 吗？",
    hit: "没有",
    fix: "结构没接上：自定义元素漏写 data-xh-part，或自行渲染时没绑 getXxxProps()",
    next: "有",
  },
  {
    ask: "这个组件的皮肤加载了吗？",
    hint: "计算样式里取 --xh-<组件>-skin",
    hit: "取不到",
    fix: "按需引入漏了这份皮肤：开 startSkinCheck 或插件的 skinCheck，按提示补上",
    next: "取得到",
  },
  {
    ask: "内边距、底色这类盒模型属性全都没生效？",
    hit: "是",
    fix: "宿主的无层 reset 压过了有层皮肤：改引 index.unlayered.css，或把宿主样式放进层里",
    next: "否",
  },
  {
    ask: "只有个别声明失效？",
    hit: "是",
    fix: "引用了不存在的令牌名，或自己的覆盖排在皮肤之前：覆盖写进 @layer xihan.overrides",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-grid" style="grid-template-columns: 1fr auto 1fr; row-gap: 6px; align-items: center">
      <template v-for="(step, i) in steps" :key="i">
        <div class="xd-box xd-box--soft">
          <div class="xd-title">
            {{ step.ask }}
          </div>
          <div v-if="step.hint" class="xd-sub xd-code">
            {{ step.hint }}
          </div>
        </div>
        <DiagramArrow :label="step.hit" />
        <div class="xd-box xd-box--tip">
          <div class="xd-sub">
            {{ step.fix }}
          </div>
        </div>
        <template v-if="step.next">
          <div style="justify-self: center">
            <DiagramArrow dir="down" :length="20" :label="step.next" />
          </div>
          <div />
          <div />
        </template>
      </template>
    </div>
  </DiagramFrame>
</template>
