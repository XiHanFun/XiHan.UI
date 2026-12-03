<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-col--center">
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          状态机回调 onValueChange(details)
        </div>
        <div class="xd-sub xd-code">
          details = { value }
        </div>
      </div>
      <DiagramArrow dir="down" label="Vue 组件同一时刻发两个事件" />
      <div class="xd-grid" style="grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%">
        <div class="xd-col xd-col--center xd-gap-sm">
          <div class="xd-box xd-center">
            <div class="xd-code">
              emit('value-change', details)
            </div>
            <div class="xd-sub">
              完整明细对象
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--soft xd-center">
            <div class="xd-code">
              @value-change="onChange"
            </div>
            <div class="xd-sub">
              要读明细或做额外处理时
            </div>
          </div>
        </div>
        <div class="xd-col xd-col--center xd-gap-sm">
          <div class="xd-box xd-center">
            <div class="xd-code">
              emit('update:value', details.value)
            </div>
            <div class="xd-sub">
              只带裸值
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--soft xd-center">
            <div class="xd-code">
              v-model:value="panels"
            </div>
            <div class="xd-sub">
              即 :value 加 @update:value，写回后组件随之更新
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
