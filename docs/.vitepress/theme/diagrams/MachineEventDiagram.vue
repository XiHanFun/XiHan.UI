<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const phases = [
  ["退出链 effect 的 cleanup", "从叶子往上"],
  ["退出链的 exit", "从叶子往上"],
  ["转移自己的 actions", ""],
  ["进入链的 effects", "从上往叶子"],
  ["进入链的 entry", "从上往叶子"],
  ["stateCell.set(to)", "宿主据此重渲"],
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="540px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--brand xd-flex-1">
          <div class="xd-code xd-title">
            send(event)
          </div>
          <div class="xd-sub">
            排进 FIFO 队列；正在处理别的事件时等它跑完（run-to-completion）
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-box--muted xd-flex-1">
          Stopped：直接丢弃
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-box">
        <div class="xd-code xd-title">
          findTransition
        </div>
        <div class="xd-sub">
          从当前叶子沿祖先向上，找第一个声明了该事件的状态；都没有再看根级 on
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1">
          <div class="xd-code xd-title">
            choose
          </div>
          <div class="xd-sub">
            按书写顺序求 guard，取第一条通过的
          </div>
        </div>
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div class="xd-box xd-box--dashed xd-box--muted">
            没有一条通过：丢弃，不报错
          </div>
          <div class="xd-box xd-box--dashed xd-box--muted">
            无 target 且无 reenter：只跑 actions
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="有 target 或 reenter" :length="20" />
      <div class="xd-box xd-box--brand xd-col xd-gap-sm">
        <div class="xd-code xd-title">
          choreograph(from, to)
        </div>
        <div v-for="([name, note], i) in phases" :key="name" class="xd-row xd-gap-sm">
          <span class="xd-tag">{{ i + 1 }}</span>
          <span class="xd-code">{{ name }}</span>
          <span v-if="note" class="xd-sub">{{ note }}</span>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1">
          <div class="xd-code xd-title">
            drainTrackers
          </div>
          <div class="xd-sub">
            watch 的依赖逐项 Object.is 比对，变了才跑；里面 send 的事件排到队尾
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-box--muted xd-flex-1">
          队列非空：取下一个事件，回到 findTransition
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
