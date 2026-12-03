<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下是一次提交：先整表校验，再按有没有错分成两支；左支是拦下，右支是放行
const steps = [
  { stage: "输入", title: "控件改动写回值表", sub: "表单字段组按 name 读写同一张表，控件上不接 v-model" },
  { stage: "提交", title: "按下提交触发器", sub: "validate(values)、rules、schema 一起跑；返回 Promise 时等它回来" },
  { stage: "错误表", title: "整表替换：字段名 → 错误文案", sub: "空串不算错误；三处都报错时 rules 的文案优先" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="step.stage">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': i === 2 }">
          <span class="xd-band__label">{{ step.stage }}</span>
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
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--warning xd-flex-1">
          <div class="xd-title">
            有错：拦下
          </div>
          <div class="xd-sub">
            onInvalid 带上整张错误表
          </div>
          <div class="xd-sub">
            错误摘要露面，焦点送到第一个出错的字段
          </div>
          <div class="xd-sub">
            各字段的错误文案从作用域插槽的 error 取
          </div>
        </div>
        <div class="xd-box xd-box--success xd-flex-1">
          <div class="xd-title">
            没错：放行
          </div>
          <div class="xd-sub">
            onSubmit({ values })
          </div>
          <div class="xd-sub">
            返回 thenable 时提交在途，期间再按不重复提交
          </div>
          <div class="xd-sub">
            拒绝经 onSubmitError 报出
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--muted">重置触发器：值表与错误表回到 defaultValues、defaultErrors</span>
        <span class="xd-tag xd-tag--muted">校验器自己抛错：onValidationError，不走两支</span>
      </div>
    </div>
  </DiagramFrame>
</template>
