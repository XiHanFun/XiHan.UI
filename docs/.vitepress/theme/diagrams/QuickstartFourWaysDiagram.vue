<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 四种写法各自由谁把属性写到 DOM 上；往下汇到 headless 的同一个状态机与 connect，再由皮肤着色
const ways = [
  { title: "Vue 组件", code: "<XhDialogRoot> …", writer: "Vue 渲染部件组件" },
  { title: "React 组件", code: "<XhDialogRoot> …", writer: "React 渲染部件组件" },
  { title: "组合式函数 / hook", code: "useAccordion() → api.getXxxProps()", writer: "你自己的模板或 JSX" },
  { title: "原生自定义元素", code: "<xh-dialog> + data-xh-part", writer: "元素直接写到作者节点上" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-col--center">
      <div class="xd-grid" style="grid-template-columns: repeat(2, 1fr); width: 100%">
        <div v-for="way in ways" :key="way.title" class="xd-box">
          <div class="xd-title">
            {{ way.title }}
          </div>
          <div class="xd-code">
            {{ way.code }}
          </div>
          <div class="xd-sub">
            {{ way.writer }}
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="同一份 props 与事件" />
      <div class="xd-box xd-box--brand xd-center" style="width: 100%">
        <div class="xd-title">
          @xihan-ui/headless
        </div>
        <div class="xd-code">
          dialogMachine · connectDialog（每个组件一套）
        </div>
        <div class="xd-sub">
          状态机由 core 的 createMachine 解释执行，三端共用
        </div>
      </div>
      <DiagramArrow dir="down" label="connect 产出部件属性" />
      <div class="xd-box xd-center" style="width: 100%">
        <div class="xd-code">
          data-scope · data-part · data-state · aria-* · id · 事件处理器
        </div>
      </div>
      <DiagramArrow dir="down" />
      <div class="xd-box xd-box--soft xd-center" style="width: 100%">
        <div class="xd-title">
          @xihan-ui/styles 或你自己的 CSS
        </div>
        <div class="xd-sub">
          按部件与状态属性着色，与写法无关
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
