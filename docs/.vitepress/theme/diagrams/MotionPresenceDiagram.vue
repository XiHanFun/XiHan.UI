<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const states = [
  { name: "unmounted", state: "closed", rendered: "false", note: "DOM 已移除" },
  { name: "mounted", state: "open", rendered: "true", note: "展开中，进场动画在播或已播完" },
  { name: "exiting", state: "closed", rendered: "true", note: "逻辑已关，等租约归还，DOM 留着播退场" },
];

const transitions = [
  { from: "unmounted", event: "OPEN", to: "mounted", note: "update(true)" },
  { from: "mounted", event: "EXIT_CLAIMED", to: "exiting", note: "update(false) 时 onBeforeExit 里有人申领了租约" },
  { from: "mounted", event: "CLOSE_NO_LEASE", to: "unmounted", note: "关闭时没人申领，当场卸载" },
  { from: "exiting", event: "ALL_LEASES_DONE", to: "unmounted", note: "全部租约 done()，触发 onExitComplete" },
  { from: "exiting", event: "OPEN", to: "mounted", note: "退场中重开：旧租约 cancel()，触发 onReenter，不卸载" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-grid states">
        <div v-for="s in states" :key="s.name" class="xd-box" :class="{ 'xd-box--brand': s.name === 'mounted', 'xd-box--warning': s.name === 'exiting' }">
          <div class="xd-title xd-code">
            {{ s.name }}
          </div>
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span class="xd-tag xd-code">data-state={{ s.state }}</span>
            <span class="xd-tag xd-code">rendered={{ s.rendered }}</span>
          </div>
          <div class="xd-sub">
            {{ s.note }}
          </div>
        </div>
      </div>
      <div class="xd-label">
        转移（nextPresence）
      </div>
      <div v-for="t in transitions" :key="`${t.from}-${t.event}`" class="xd-row xd-gap-sm">
        <span class="xd-tag xd-code end">{{ t.from }}</span>
        <DiagramArrow :label="t.event" :length="128" />
        <span class="xd-tag xd-tag--brand xd-code end">{{ t.to }}</span>
        <span class="xd-sub">{{ t.note }}</span>
      </div>
      <div class="xd-box xd-box--dashed xd-box--muted xd-center">
        表里没有的组合留在原状态；租约由 attachCssExit 按浏览器实际创建的有限动画申领，自定义动画用 claimExit(reason)
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.states {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.end {
  flex: none;
  width: 92px;
}
</style>
