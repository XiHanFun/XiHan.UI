<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 状态名、事件名、守卫名与动作名都取自 headless/src/dialog/dialog.machine.ts
const forward = [
  { event: "OPEN · TOGGLE", note: "非受控" },
  { event: "CONTROLLED.OPEN", note: "宿主写回" },
];
const backward = [
  { event: "CLOSE · TOGGLE", note: "非受控" },
  { event: "CONTROLLED.CLOSE", note: "宿主写回" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--brand xd-flex-1">
          <div class="xd-title xd-code">
            closed
          </div>
          <div class="xd-sub">
            初态：open 与 defaultOpen 都不为真时
          </div>
          <div class="xd-sub xd-code">
            entry: clearOpenedAtMount
          </div>
        </div>
        <div class="xd-col xd-gap-sm concept-sm-dialog__edges">
          <div v-for="edge in forward" :key="edge.event" class="xd-col xd-gap-sm">
            <span class="xd-code">{{ edge.event }}</span>
            <DiagramArrow :length="150" :label="edge.note" />
          </div>
          <div v-for="edge in backward" :key="edge.event" class="xd-col xd-gap-sm">
            <span class="xd-code">{{ edge.event }}</span>
            <DiagramArrow dir="left" :length="150" :label="edge.note" />
          </div>
        </div>
        <div class="xd-box xd-box--brand xd-flex-1">
          <div class="xd-title xd-code">
            open
          </div>
          <div class="xd-sub xd-code">
            entry: resetOffset · markOpened
          </div>
          <div class="xd-sub xd-code">
            exit: releasePress · endGesture
          </div>
          <div class="xd-sub">
            另认拖动：DRAG.* · GESTURE.*
          </div>
        </div>
      </div>
      <div class="xd-band">
        <span class="xd-band__label">受控时</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            守卫 isOpenControlled 成立：只执行 invokeOnOpen / invokeOnClose，状态不动
          </div>
          <div class="xd-sub">
            宿主把 open 写回后，watch 执行 syncOpen，派发 CONTROLLED.OPEN / CONTROLLED.CLOSE
          </div>
        </div>
      </div>
      <div class="xd-band">
        <span class="xd-band__label">不分状态</span>
        <div class="xd-flex-1">
          <div class="xd-title xd-code">
            effects: trackOverlay · trackGesture
          </div>
          <div class="xd-sub">
            机器级副作用：消解层、焦点域、滚动锁随机器挂载；根级 on 另认 PRESS.START / PRESS.END
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.concept-sm-dialog__edges {
  flex: none;
  justify-content: center;
  padding: 0 12px;
}
</style>
