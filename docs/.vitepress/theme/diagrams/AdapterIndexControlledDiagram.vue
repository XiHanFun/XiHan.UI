<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-col--center">
      <div class="xd-box xd-center">
        用户交互：点击、按键、拖动
      </div>
      <DiagramArrow dir="down" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          状态机算出新值，调用 onValueChange({ value })
        </div>
        <div class="xd-sub">
          两种模式都发这一次通知，三端载荷相同
        </div>
      </div>
      <DiagramArrow dir="down" />
      <div class="xd-grid" style="grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%">
        <div class="xd-col xd-col--center xd-gap-sm">
          <span class="xd-tag">非受控：只传 default*</span>
          <div class="xd-box xd-center">
            状态机写入自己持有的值
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--success xd-center">
            组件随即更新
          </div>
        </div>
        <div class="xd-col xd-col--center xd-gap-sm">
          <span class="xd-tag xd-tag--brand">受控：传了 value</span>
          <div class="xd-box xd-center">
            内部值不动，只等使用者表态
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-center">
            使用者把新值写回 value
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--success xd-center">
            组件按写回的值更新
          </div>
          <div class="xd-box xd-box--dashed xd-box--muted xd-center">
            不写回即拒绝这次变更
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
