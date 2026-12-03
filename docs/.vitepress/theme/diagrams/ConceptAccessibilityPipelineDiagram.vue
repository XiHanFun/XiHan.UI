<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一份键盘规格表从规格出处写成，再被文档与一致性用例消费，最后在真实浏览器里扫一遍
const sources = ["W3C APG 模式", "WAI-ARIA", "HTML 标准", "WCAG 技术"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="540px">
    <div class="xd-col">
      <div class="xd-band">
        <span class="xd-band__label">规格出处</span>
        <div class="xd-row xd-row--wrap xd-gap-sm xd-flex-1">
          <span v-for="source in sources" :key="source" class="xd-tag xd-tag--muted">{{ source }}</span>
        </div>
      </div>
      <DiagramArrow dir="down" label="按出处逐行写下：按键、前置条件、效果，source 记出处" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title xd-code">
          &lt;组件&gt;.keyboard.ts
        </div>
        <div class="xd-sub">
          每行一个稳定 id：switch.kbd.toggle、accordion.kbd.next …
        </div>
      </div>
      <div class="xd-grid xd-gap-sm" style="grid-template-columns: 1fr 1fr">
        <div class="xd-col xd-col--center">
          <DiagramArrow dir="down" />
          <div class="xd-box xd-box--soft" style="align-self: stretch">
            <div class="xd-title">
              组件文档
            </div>
            <div class="xd-sub">
              每页的键盘表由它渲染，文档与实现同一个出处
            </div>
          </div>
        </div>
        <div class="xd-col xd-col--center">
          <DiagramArrow dir="down" />
          <div class="xd-box xd-box--soft" style="align-self: stretch">
            <div class="xd-title">
              一致性用例
            </div>
            <div class="xd-sub">
              Vue、React、Web Components 跑同一份用例；covers 反查行 id，缺一行即失败
            </div>
          </div>
          <DiagramArrow dir="down" />
          <div class="xd-box xd-box--success" style="align-self: stretch">
            <div class="xd-title">
              Chromium 里跑 axe
            </div>
            <div class="xd-sub">
              初始态与各用例终态，亮色、暗色各一遍；存量问题登记在册，修好不删也判失败
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
