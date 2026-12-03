<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一步一行：左边是这一步落在哪个包，右边是这一步做什么。中间三步框架无关，标品牌色
const steps = [
  { layer: "适配器", title: "DOM 事件交给 connect 产出的 onClick", code: "vue / react / web-components", brand: false },
  { layer: "core", title: "service.send({ type: 'TOGGLE' })", code: "事件进入状态机", brand: true },
  { layer: "core", title: "状态机转移 closed → open，执行 entry 动作", code: "锁滚动 · 建焦点域 · 压入层栈", brand: true },
  { layer: "position", title: "浮层族请定位引擎计算坐标", code: "createPositionEngine · computePlacement", brand: true },
  { layer: "适配器", title: "重新读 connect，把新的 aria-* / data-* 铺到部件上", code: "getContentProps() …", brand: false },
  { layer: "styles", title: "皮肤按 [data-state='open'] 命中新规则，播放动画", code: "纯 CSS", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="i">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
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
