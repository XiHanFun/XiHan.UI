<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左右两条独立的回退链：文案逐键回退，locale 整值回退。
// 每一级没给（文案是没给这个键）才往下走，最后一级总有值
const copy = [
  { title: "实例的 translations", sub: "只写要改的那几个键" },
  { title: "最近一层全局配置", sub: "provideXhConfig / XhConfigProvider / <xh-config>" },
  { title: "外层全局配置", sub: "逐层往外，同名键内层胜出" },
  { title: "英文语言包 enUS", sub: "每个键都有，兜底" },
];
const locale = [
  { title: "实例的 locale", code: false, sub: "写了就不受全局影响" },
  { title: "全局配置的 locale", code: false, sub: "交了语言包就带着它" },
  { title: "navigator.language", code: true, sub: "宿主浏览器的语言；time-picker、time-range-picker、time-field 与 format-input 不读这一级" },
  { title: "'en-US'", code: true, sub: "服务端渲染期、没有活动 Window 时" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-grid xd-gap-lg" style="grid-template-columns: 1fr 1fr">
      <div class="xd-col xd-gap-sm">
        <span class="xd-label">文案：逐键回退</span>
        <template v-for="(step, i) in copy" :key="step.title">
          <DiagramArrow v-if="i > 0" dir="down" :length="16" label="没给这个键" />
          <div class="xd-box" :class="{ 'xd-box--brand': i === 0, 'xd-box--soft': i === copy.length - 1 }">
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
        <span class="xd-label">locale：整值回退</span>
        <template v-for="(step, i) in locale" :key="step.title">
          <DiagramArrow v-if="i > 0" dir="down" :length="16" label="没给" />
          <div class="xd-box" :class="{ 'xd-box--brand': i === 0, 'xd-box--soft': i === locale.length - 1 }">
            <div class="xd-title" :class="{ 'xd-code': step.code }">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.sub }}
            </div>
          </div>
        </template>
      </div>
    </div>
  </DiagramFrame>
</template>
