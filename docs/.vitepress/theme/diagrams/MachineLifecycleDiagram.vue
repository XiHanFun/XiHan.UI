<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const mountSteps = ["初态链的 state effect", "machine entry", "初态链的 entry", "根 effect"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band">
        <span class="xd-band__label">NotStarted</span>
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div>
            <span class="xd-code">createService(machine, options)</span>
          </div>
          <div class="xd-sub">
            归一 props、建 context 与 refs、注册 watch 的 tracker、算出初态；此刻 send 报 SEND_BEFORE_MOUNT
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="runtime.onMount（isServer 为真时永不触发）" :length="22" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">首次挂载</span>
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <template v-for="(step, i) in mountSteps" :key="step">
              <span class="xd-tag xd-tag--brand">{{ step }}</span>
              <DiagramArrow v-if="i < mountSteps.length - 1" :length="18" />
            </template>
          </div>
          <div class="xd-sub">
            不可重入；这期间 send 进 FIFO 队列，四步全部提交后再统一处理
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band">
        <span class="xd-band__label">Started</span>
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div>send → 队列 → 逐个转移 → 每个事件之后冲刷 tracker</div>
          <div class="xd-sub">
            再次触发挂载钩子：DUPLICATE_SERVICE_MOUNT，按崩溃停机
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="runtime.onCleanup → stop()，或崩溃" :length="22" />
      <div class="xd-band">
        <span class="xd-band__label">Stopped</span>
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div>关事件入口、清空队列与 tracker → 逆序拆除全部 effect → machine exit</div>
          <div class="xd-sub">
            之后 send 静默丢弃，再次挂载也不会复活
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
