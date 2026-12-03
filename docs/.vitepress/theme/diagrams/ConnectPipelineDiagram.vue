<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const categories = ["结构标识", "无障碍语义", "状态钩子", "id 关联", "事件处理器"];

const lanes = [
  { normalizer: "vueNormalize", rule: "onKeyDown → onKeydown；inert: true → ''", host: "h(tag, props)" },
  { normalizer: "reactNormalize", rule: "class → className 等改名；布尔空串 → true；style 串 → 对象", host: "<tag {...props} />" },
  { normalizer: "wcNormalize", rule: "恒等", host: "spreader 写进 Light DOM" },
  { normalizer: "normalizeProps", rule: "恒等", host: "自写宿主、测试" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box">
        <div class="xd-title">
          service
        </div>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span class="xd-tag xd-code">state.get()</span>
          <span class="xd-tag xd-code">context.get()</span>
          <span class="xd-tag xd-code">prop()</span>
          <span class="xd-tag xd-code">scope.partId()</span>
          <span class="xd-tag xd-code">send()</span>
        </div>
      </div>
      <DiagramArrow dir="down" label="connectXxx(service, normalize)，纯函数" :length="22" />
      <div class="xd-box xd-box--brand">
        <div class="xd-title">
          每个部件一份属性字典
        </div>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span v-for="item in categories" :key="item" class="xd-tag xd-tag--brand">{{ item }}</span>
        </div>
      </div>
      <DiagramArrow dir="down" label="normalize.element / button / input / …" :length="22" />
      <div class="xd-grid" style="grid-template-columns: repeat(4, minmax(0, 1fr));">
        <div v-for="lane in lanes" :key="lane.normalizer" class="xd-col xd-gap-sm">
          <div class="xd-box xd-box--soft">
            <div class="xd-code xd-title">
              {{ lane.normalizer }}
            </div>
            <div class="xd-sub">
              {{ lane.rule }}
            </div>
          </div>
          <DiagramArrow dir="down" :length="16" />
          <div class="xd-box xd-center">
            <span class="xd-code">{{ lane.host }}</span>
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--dashed xd-box--muted xd-center">
        用户操作触发处理器 → send(event) → 状态变化 → 宿主重渲时再调一次 connect
      </div>
    </div>
  </DiagramFrame>
</template>
