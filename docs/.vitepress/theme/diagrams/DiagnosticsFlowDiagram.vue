<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下：谁在报，经两道闸（阈值、去重），最后分给控制台与订阅者两路
const sources = ["组件与适配器", "状态机", "startSkinCheck", "版本锁步检查", "你的组件"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="500px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-row--wrap xd-row--center xd-gap-sm">
        <span v-for="s in sources" :key="s" class="xd-tag">{{ s }}</span>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">投递</span>
        <div class="xd-flex-1">
          <div class="xd-title xd-code">
            reportDiagnostic(record)
          </div>
          <div class="xd-sub">
            code · level · message · scope · instanceId · part · node · detail
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band">
        <span class="xd-band__label">阈值</span>
        <div class="xd-sub xd-flex-1">
          silent 全丢，error 只放 error，warn 两级都放；开发构建缺省 warn，其余缺省 silent
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band">
        <span class="xd-band__label">去重</span>
        <div class="xd-sub xd-flex-1">
          code、scope、instanceId、part、message 都相同只送一次；去重集满了整体清空
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1">
          <div class="xd-title">
            控制台
          </div>
          <div class="xd-sub xd-code">
            [xh:scope] message (code)
          </div>
          <div class="xd-sub">
            开发期开，setDiagnosticsConsoleOutput 可关
          </div>
        </div>
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title xd-code">
            onDiagnostic(handler)
          </div>
          <div class="xd-sub">
            上报、收集、测试里断言；订阅者抛的错被吞掉，不回流组件
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
