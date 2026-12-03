<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左列是提交：值从状态机经影子输入交给浏览器；右列是重置：浏览器的 reset 事件经重置桥回到状态机。
// 右列最后一步按受控与否分两支
const submit = [
  { title: "状态机里的值", sub: "浏览器看不见", brand: false },
  { title: "影子输入", sub: "给了 name 才渲染：hidden、视觉隐藏的文本框、同名多份、隐藏 select", brand: true },
  { title: "浏览器收集 FormData", sub: "与旁边的原生输入框一起；disabled 的不收", brand: false },
];
const reset = [
  { title: "form.reset() · type=reset 的按钮", sub: "浏览器在表单上派发 reset", brand: false },
  { title: "重置桥", sub: "监听挂在组件所在的根节点上；按 form 属性或最近的祖先表单认领", brand: true },
  { title: "事件被 preventDefault 了吗", sub: "拦截了就一动不动，与原生控件一致", brand: false },
  { title: "向机器发 FORM.RESET", sub: "落点按当时的 props 现算", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-grid xd-gap-lg" style="grid-template-columns: 1fr 1fr">
      <div class="xd-col xd-gap-sm">
        <span class="xd-label">提交</span>
        <template v-for="(step, i) in submit" :key="step.title">
          <DiagramArrow v-if="i > 0" dir="down" :length="16" />
          <div class="xd-box" :class="{ 'xd-box--brand': step.brand }">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.sub }}
            </div>
          </div>
        </template>
      </div>
      <div class="xd-col xd-gap-sm">
        <span class="xd-label">重置</span>
        <template v-for="(step, i) in reset" :key="step.title">
          <DiagramArrow v-if="i > 0" dir="down" :length="16" />
          <div class="xd-box" :class="{ 'xd-box--brand': step.brand }">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.sub }}
            </div>
          </div>
        </template>
        <DiagramArrow dir="down" :length="16" />
        <div class="xd-row xd-row--stretch xd-gap-sm">
          <div class="xd-box xd-box--success xd-flex-1">
            <div class="xd-title">
              非受控
            </div>
            <div class="xd-sub">
              回到当前的 defaultValue
            </div>
          </div>
          <div class="xd-box xd-box--warning xd-flex-1">
            <div class="xd-title">
              受控
            </div>
            <div class="xd-sub">
              调一次 onValueChange 交给宿主；没写 defaultValue 时不动
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
