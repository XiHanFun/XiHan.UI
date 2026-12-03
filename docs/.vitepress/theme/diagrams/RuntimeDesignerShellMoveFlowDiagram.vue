<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一步一行：左边是谁在做，右边是做什么；覆盖层只管手势与绘制，改文档与记撤销都在设计器
const steps = [
  { who: "设计器", title: "画布 pointerdown：hitTest 命中选中项，交给覆盖层", code: "overlay.startMove(event)", brand: false },
  { who: "覆盖层", title: "当场取一次吸附选项；越过激活距离后派发 start", code: "getSnap('move') · transform { phase: 'start' }", brand: true },
  { who: "设计器", title: "开一个事务", code: "history.begin(label)", brand: false },
  { who: "覆盖层", title: "指针移动：按 snapRect 吸附，画参考线，逐帧派发 move", code: "transform { phase: 'move', rects, guides, copy }", brand: true },
  { who: "设计器", title: "把新矩形换成移动操作；或只画预览，松手时再执行", code: "history.execute(ops)", brand: false },
  { who: "覆盖层", title: "松手派发 end；按 Esc 派发 cancel", code: "transform { phase: 'end' | 'cancel' }", brand: true },
  { who: "设计器", title: "提交成一步撤销，或回滚到拖动前；再交回新的 items", code: "history.commit() / history.rollback()", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="i">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label">{{ step.who }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub xd-code">
              {{ step.code }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
