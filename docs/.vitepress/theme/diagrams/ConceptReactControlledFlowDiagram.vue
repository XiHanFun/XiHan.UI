<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 同一次点击，左边是非受控（组件自己转移），右边是受控（只发意图，等你写回 open）
const uncontrolled = [
  { title: "用户点触发器", code: "事件 TOGGLE 进入状态机", brand: false },
  { title: "守卫 isOpenControlled 不成立", code: "closed → open，执行 invokeOnOpen", brand: true },
  { title: "onOpenChange 收到明细", code: "{ open: true }：只是通知", brand: false },
];
const controlled = [
  { title: "用户点触发器", code: "事件 TOGGLE 进入状态机", brand: false },
  { title: "守卫 isOpenControlled 成立", code: "状态不动，只执行 invokeOnOpen", brand: true },
  { title: "onOpenChange 收到明细", code: "你调 setOpen(true)", brand: false },
  { title: "下一次渲染 open={true}", code: "watch 盯着 prop('open')，派发 CONTROLLED.OPEN", brand: true },
  { title: "closed → open", code: "状态与你的 state 对齐", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-row xd-row--stretch xd-gap-lg">
      <div class="xd-col xd-gap-sm xd-flex-1">
        <span class="xd-label">非受控：只传 defaultOpen</span>
        <template v-for="(step, i) in uncontrolled" :key="`u${i}`">
          <DiagramArrow v-if="i > 0" dir="down" :length="18" />
          <div class="xd-box" :class="step.brand ? 'xd-box--brand' : 'xd-box--soft'">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-code">
              {{ step.code }}
            </div>
          </div>
        </template>
      </div>
      <div class="xd-col xd-gap-sm xd-flex-1">
        <span class="xd-label">受控：传 open 与 onOpenChange</span>
        <template v-for="(step, i) in controlled" :key="`c${i}`">
          <DiagramArrow v-if="i > 0" dir="down" :length="18" />
          <div class="xd-box" :class="step.brand ? 'xd-box--brand' : 'xd-box--soft'">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-code">
              {{ step.code }}
            </div>
          </div>
        </template>
      </div>
    </div>
  </DiagramFrame>
</template>
