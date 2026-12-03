<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 状态与事件取自 headless/src/tooltip/tooltip.machine.ts；visible 是复合态，open 与 closing 是它的子态
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-col--center xd-gap-sm">
      <div class="xd-box xd-box--soft xd-center concept-sm-tip__node">
        <div class="xd-title xd-code">
          closed
        </div>
      </div>
      <DiagramArrow dir="down" label="POINTER.ENTER" :length="22" />
      <div class="xd-box xd-box--soft xd-center concept-sm-tip__node">
        <div class="xd-title xd-code">
          opening
        </div>
        <div class="xd-sub">
          effect waitForOpenDelay 计时；POINTER.LEAVE 撤回 closed
        </div>
      </div>
      <DiagramArrow dir="down" label="after.openDelay（FOCUS 从 closed 直达）" :length="22" />
      <div class="xd-box xd-box--brand concept-sm-tip__group">
        <div class="xd-row xd-row--between">
          <span class="xd-title xd-code">visible</span>
          <span class="xd-sub">复合态：定位等 effect 挂在这一层，子态切换不重挂</span>
        </div>
        <div class="xd-row xd-row--center">
          <div class="xd-box xd-center xd-flex-1">
            <div class="xd-title xd-code">
              open
            </div>
            <div class="xd-sub">
              initial 子态
            </div>
          </div>
          <div class="xd-col xd-gap-sm">
            <DiagramArrow :length="72" label="POINTER.LEAVE" />
            <DiagramArrow dir="left" :length="72" label="POINTER.ENTER" />
          </div>
          <div class="xd-box xd-center xd-flex-1">
            <div class="xd-title xd-code">
              closing
            </div>
            <div class="xd-sub">
              effect waitForCloseDelay
            </div>
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="closing 收到 after.closeDelay；open 收到 BLUR · ESCAPE · CLOSE" :length="22" />
      <div class="xd-box xd-box--soft xd-center concept-sm-tip__node">
        <div class="xd-title xd-code">
          closed
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.concept-sm-tip__node {
  min-width: 220px;
}

.concept-sm-tip__group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}
</style>
