<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上半：一份机读键盘表被三方消费；下半：真实浏览器扫描与登记表的对账
const consumers = [
  { title: "一致性用例", sub: "covers 反查行 id：缺一行、指向不存在的行都判失败" },
  { title: "组件页键盘表", sub: "文档由它生成，不手写第二份" },
  { title: "source 出处", sub: "APG 模式、WAI-ARIA、HTML 标准或 WCAG 技术" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="540px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title xd-code">
          accordionKeyboard: KeyboardTable
        </div>
        <div class="xd-sub">
          headless 的 &lt;组件&gt;.keyboard.ts：每行 id · keys · when · does
        </div>
      </div>
      <div class="xd-row xd-row--stretch">
        <div v-for="c in consumers" :key="c.title" class="xd-col xd-col--center xd-flex-1">
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-center" style="align-self: stretch">
            <div class="xd-title">
              {{ c.title }}
            </div>
            <div class="xd-sub">
              {{ c.sub }}
            </div>
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--stretch" style="margin-top: 12px">
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            真实 Chromium 里跑 axe
          </div>
          <div class="xd-sub">
            初始态与各用例终态，按形态签名去重；明暗各跑一遍
          </div>
        </div>
        <DiagramArrow dir="both" label="对账" />
        <div class="xd-box xd-box--warning xd-flex-1">
          <div class="xd-title xd-code">
            known.ts
          </div>
          <div class="xd-sub">
            存量违规登记：新违规判失败，登记了却扫不出也判失败
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
