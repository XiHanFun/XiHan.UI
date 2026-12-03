<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一步一行：左边是这一步的入口函数，右边是它做什么、产出什么。解析与检查只看源码，求值才读数据
const steps = [
  { stage: "源码", title: "ROUND(SUM(items.price) * (1 - discount), 2)", sub: "字符串，长度受 maxLength 约束", brand: false },
  { stage: "词法", title: "切成记号：数字、字符串、名字、反引号名字、标点", sub: "parse 内部完成；scanTokens 是给编辑器的容错版本", brand: true },
  { stage: "语法", title: "按优先级递归下降，搭出语法树", sub: "parse → { ok, ast } 或第一条问题；节点是带 start / end 的普通对象", brand: true },
  { stage: "静态检查", title: "结构、深度、禁止的成员名、未知名字、未知函数、实参个数", sub: "check → 全部问题；compile = parse + check", brand: true },
  { stage: "求值", title: "读作用域里的数据，按类型规则逐节点计算", sub: "evaluate → { ok, value } 或一条问题；受 maxSteps / maxDepth 约束", brand: true },
  { stage: "结果", title: "表达式值：null、布尔、十进制数、字符串、日期、列表、记录", sub: "toPlain → JSON 能表示的普通 JS 值", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="i">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label">{{ step.stage }}</span>
          <div class="xd-flex-1">
            <div class="xd-title" :class="{ 'xd-code': i === 0 }">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.sub }}
            </div>
          </div>
        </div>
      </template>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--muted">语法树可存进模板、跨端传输</span>
        <span class="xd-tag xd-tag--muted">print、collectReferences 读语法树</span>
        <span class="xd-tag xd-tag--muted">renameReferences 解析源码后按引用改写</span>
      </div>
    </div>
  </DiagramFrame>
</template>
