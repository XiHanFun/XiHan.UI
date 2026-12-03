<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左边是 Vue 自己的概念，右边是 @xihan-ui/vue 里对应的那一处写法
const rows = [
  { concept: "组件", sub: "单文件组件 · defineComponent", lib: "一个部件一个组件", code: "XhDialogRoot · XhDialogTrigger · XhDialogContent" },
  { concept: "props", sub: "父传子", lib: "受控值与初值", code: "checked · default-checked" },
  { concept: "emits 与 v-model", sub: "子传父", lib: "明细事件 + 裸值事件", code: "checked-change · update:checked → v-model:checked" },
  { concept: "作用域插槽", sub: "子组件把数据交给插槽", lib: "根组件交出命令式方法", code: "v-slot=\"{ open, setOpen }\" · SlotsType 带类型" },
  { concept: "组合式函数", sub: "可复用的有状态逻辑", lib: "直接拿 connect 的产物", code: "useSwitch() → { api }，api 是 ComputedRef" },
  { concept: "provide / inject", sub: "跨层传值", lib: "全局配置", code: "provideXhConfig()，嵌套逐键合并" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row">
        <span class="xd-label xd-flex-1">Vue 的概念</span>
        <span class="concept-vue-map__gap" />
        <span class="xd-label concept-vue-map__lib">@xihan-ui/vue 的落点</span>
      </div>
      <div v-for="row in rows" :key="row.concept" class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            {{ row.concept }}
          </div>
          <div class="xd-sub">
            {{ row.sub }}
          </div>
        </div>
        <div class="xd-row">
          <DiagramArrow :length="28" />
        </div>
        <div class="xd-box xd-box--brand concept-vue-map__lib">
          <div class="xd-title">
            {{ row.lib }}
          </div>
          <div class="xd-code">
            {{ row.code }}
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.concept-vue-map__lib {
  flex: 2 1 0;
  min-width: 0;
}

.concept-vue-map__gap {
  width: 28px;
}
</style>
