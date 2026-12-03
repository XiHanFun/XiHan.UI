<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一步一行：左边是这一步落在哪个包，右边是这一步做什么。
// 中间三步框架无关，标品牌色；定位那一步只有锚定在触发器旁的浮层才走，画成虚线
const steps = [
  { layer: "适配器", title: "DOM 事件交给 connect 产出的 onClick", code: "vue / react / web-components", tone: "plain" },
  { layer: "headless", title: "send({ type: 'TOGGLE' })，事件进入状态机", code: "机器配置写在 headless，由 core 的 createService 运行", tone: "brand" },
  { layer: "headless", title: "closed → open，展开期间的副作用取得资源", code: "层栈 · 消解层 · 焦点域 · 滚动锁 · 背景对读屏隐藏", tone: "brand" },
  { layer: "position", title: "锚定浮层经定位端口算坐标", code: "popover、select、tooltip 等；对话框居中，不走这一步", tone: "optional" },
  { layer: "适配器", title: "重新读 connect，把新的 aria-* / data-* 铺到部件上", code: "api.getContentProps() …", tone: "plain" },
  { layer: "styles", title: "皮肤按 [data-state='open'] 命中新规则，播放进场动画", code: "纯 CSS", tone: "plain" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="i">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" :dashed="step.tone === 'optional'" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.tone === 'brand', 'optional': step.tone === 'optional' }">
          <span class="xd-band__label xd-code">{{ step.layer }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.code }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>

<style scoped>
/* 可选的一步：虚线框、不铺底，与必经的几步分开 */
.optional {
  border-style: dashed;
  background: transparent;
}
</style>
