<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// XhReactiveElement 的一轮更新：从写字段到 updateComplete，一步一行
const steps = [
  { phase: "写入", title: "property 赋值，或 attribute 经转换器转成字段", sub: "访问器调 requestUpdate(name, old)，按 Object.is 判等，同值不排更新", brand: false },
  { phase: "合并", title: "同一拍里的多次写入合并成一轮，排到微任务", sub: "首轮要等元素连上文档才跑", brand: false },
  { phase: "update", title: "控制器 hostUpdate → update(changed)", sub: "覆盖 update 时先调 super.update(changed)：不调这一轮结不掉，放到最后调，update 里写入的字段不再排下一轮", brand: true },
  { phase: "收尾", title: "控制器 hostUpdated → 首轮 firstUpdated(changed) → updated(changed)", sub: "changed 是本轮变过的字段到旧值的映射", brand: true },
  { phase: "完成", title: "updateComplete 兑现", sub: "兑现为 false 表示途中又排了新一轮，要等新的 updateComplete", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="500px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="step.phase">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label xd-code">{{ step.phase }}</span>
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
    </div>
  </DiagramFrame>
</template>
