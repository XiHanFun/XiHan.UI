<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下按时间排：左边是这一步由谁触发，右边是这一步做了什么。库内代码跑的几步标品牌色
const steps = [
  { phase: "解析 HTML", title: "<xh-dialog> 还是未定义元素", sub: "not-defined.css 用 :not(:defined) 先收起浮层子树", brand: false },
  { phase: "注册", title: "defineXhElements() → customElements.define()", sub: "浏览器读 observedAttributes，属性声明在这一刻定稿", brand: false },
  { phase: "构造", title: "升级：取下升级前赋在实例上的值，排第一轮更新", sub: "HTML 上写好的 attribute 经 attributeChangedCallback 转成字段", brand: true },
  { phase: "connected", title: "写回升级前的值，MachineController 建状态机并挂载", sub: "开始观察角色节点的进出与配置变化；更新的闸门打开", brand: true },
  { phase: "更新（微任务）", title: "生成标准结构 → 发现 data-xh-part → 校验部件契约", sub: "缺必备部件报 wc.missing-part，不在解剖内的报 wc.unknown-part", brand: true },
  { phase: "wire()", title: "往角色节点写 data-scope / data-part / aria-* / data-state 与处理器", sub: "此后交互进状态机，变更以 CustomEvent 派发", brand: true },
  { phase: "disconnected", title: "停止观察，卸载状态机，交还角色节点", sub: "重新插入文档时从初态重建状态机", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="step.phase">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label xd-code">{{ step.phase }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.sub }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
