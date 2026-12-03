<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 三列：同一份 headless 契约在三端各接三件事——状态怎么进响应式、属性铺到哪、变更怎么通知
const adapters = [
  {
    name: "Vue",
    pkg: "@xihan-ui/vue",
    bridge: "cell → shallowRef，依赖用 watch 追踪",
    spread: "部件组件把 getter 的产出合到自己渲染的元素上",
    emit: "emit('value-change') 与 update:value",
  },
  {
    name: "React",
    pkg: "@xihan-ui/react",
    bridge: "cell → 版本号，useSyncExternalStore 订阅",
    spread: "部件组件展开 props，不冒泡的事件改挂原生监听",
    emit: "onValueChange 回调",
  },
  {
    name: "Web Components",
    pkg: "@xihan-ui/web-components",
    bridge: "cell → requestUpdate，MachineController 管起停",
    spread: "写到作者标了 data-xh-part 的节点上",
    emit: "CustomEvent('value-change')",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="580px">
    <div class="xd-col xd-col--center">
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          @xihan-ui/headless 契约
        </div>
        <div class="xd-sub xd-code">
          machine · connect · anatomy · meta · keyboard
        </div>
      </div>
      <DiagramArrow dir="down" label="同一台状态机、同一份 connect" />
      <div class="xd-grid" style="grid-template-columns: repeat(3, minmax(0, 1fr)); width: 100%">
        <div v-for="item in adapters" :key="item.name" class="xd-box xd-col xd-gap-sm">
          <div>
            <div class="xd-title">
              {{ item.name }}
            </div>
            <div class="xd-sub xd-code">
              {{ item.pkg }}
            </div>
          </div>
          <div>
            <div class="xd-label">
              响应式
            </div>
            <div class="xd-sub">
              {{ item.bridge }}
            </div>
          </div>
          <div>
            <div class="xd-label">
              属性落点
            </div>
            <div class="xd-sub">
              {{ item.spread }}
            </div>
          </div>
          <div>
            <div class="xd-label">
              变更通知
            </div>
            <div class="xd-sub">
              {{ item.emit }}
            </div>
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="同一份 DOM 属性" />
      <div class="xd-box xd-box--soft xd-center">
        <div class="xd-code">
          data-scope · data-part · aria-* · data-state
        </div>
        <div class="xd-sub">
          @xihan-ui/styles 按这些属性画皮肤；一致性套件逐帧比对三端的归一化快照
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
