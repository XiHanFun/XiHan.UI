<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 自上而下逐问：答「是」就落在右边那一格，答「否」接着往下问
const questions = [
  {
    ask: "页面由 CMS、静态站点或服务端模板产出，没有前端框架？",
    pick: "Web Components",
    note: "HTML 里直接写 xh-* 标签",
  },
  {
    ask: "同一套组件要给几个框架（或几个微前端子应用）共用？",
    pick: "Web Components",
    note: "或各用各框架的适配器，皮肤与令牌共用",
  },
  {
    ask: "团队的主框架是 Vue 3？",
    pick: "Vue 适配器",
    note: "要服务端渲染时用 Nuxt 模块",
  },
  {
    ask: "团队的主框架是 React 19？",
    pick: "React 适配器",
    note: "服务端组件里可以直接导入组件",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(q, i) in questions" :key="i">
        <DiagramArrow v-if="i > 0" dir="down" label="否" :length="20" />
        <div class="xd-row xd-row--stretch">
          <div class="xd-box xd-box--soft xd-flex-1 concept-choose__ask">
            {{ q.ask }}
          </div>
          <div class="xd-row">
            <DiagramArrow label="是" :length="32" />
          </div>
          <div class="xd-box xd-box--brand concept-choose__pick">
            <div class="xd-title">
              {{ q.pick }}
            </div>
            <div class="xd-sub">
              {{ q.note }}
            </div>
          </div>
        </div>
      </template>
      <DiagramArrow dir="down" label="否：其他框架，或 React 19 以下" :length="20" />
      <div class="xd-row xd-row--center">
        <div class="xd-box xd-box--brand xd-center">
          <div class="xd-title">
            Web Components
          </div>
          <div class="xd-sub">
            自定义元素不挑宿主框架
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.concept-choose__ask {
  display: flex;
  align-items: center;
}

.concept-choose__pick {
  flex: 0 0 180px;
}
</style>
