<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-code">trigger</span>
        <span class="xd-tag xd-tag--muted">button</span>
        <span class="xd-sub">有触发文字或 trigger 插槽时才铺</span>
      </div>
      <div class="xd-box xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-code">backdrop</span>
        <span class="xd-tag xd-tag--muted">div</span>
        <span class="xd-sub">遮罩</span>
      </div>
      <div class="xd-box xd-col xd-gap-sm">
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span class="xd-code">positioner</span>
          <span class="xd-tag xd-tag--muted">div</span>
          <span class="xd-sub">定位层</span>
        </div>
        <div class="xd-box xd-box--brand xd-col xd-gap-sm">
          <div class="xd-row xd-row--wrap xd-gap-sm">
            <span class="xd-code xd-title">content</span>
            <span class="xd-tag xd-tag--muted">div</span>
            <span class="xd-tag xd-tag--brand">必备部件</span>
          </div>
          <div class="xd-box xd-col xd-gap-sm">
            <div class="xd-row xd-row--wrap xd-gap-sm">
              <span class="xd-code">header</span>
              <span class="xd-tag xd-tag--muted">header</span>
              <span class="xd-sub">有标题或说明时才铺</span>
            </div>
            <div class="xd-row xd-row--wrap xd-gap-sm">
              <div class="xd-box xd-box--soft xd-row xd-gap-sm">
                <span class="xd-code">title</span>
                <span class="xd-tag xd-tag--muted">h2</span>
              </div>
              <div class="xd-box xd-box--soft xd-row xd-gap-sm">
                <span class="xd-code">description</span>
                <span class="xd-tag xd-tag--muted">p</span>
              </div>
            </div>
          </div>
          <div class="xd-box xd-row xd-row--wrap xd-gap-sm">
            <span class="xd-code">body</span>
            <span class="xd-tag xd-tag--muted">div</span>
            <span class="xd-sub">有 body 插槽时才铺</span>
          </div>
          <div class="xd-box xd-col xd-gap-sm">
            <div class="xd-row xd-row--wrap xd-gap-sm">
              <span class="xd-code">footer</span>
              <span class="xd-tag xd-tag--muted">footer</span>
              <span class="xd-sub">actions 为 none 且无插槽时不铺</span>
            </div>
            <div class="xd-row xd-row--wrap xd-gap-sm">
              <div class="xd-box xd-box--soft xd-row xd-gap-sm">
                <span class="xd-code">cancel-trigger</span>
                <span class="xd-tag xd-tag--muted">button</span>
              </div>
              <div class="xd-box xd-box--soft xd-row xd-gap-sm">
                <span class="xd-code">confirm-trigger</span>
                <span class="xd-tag xd-tag--muted">button</span>
              </div>
            </div>
          </div>
          <div class="xd-box xd-row xd-row--wrap xd-gap-sm">
            <span class="xd-code">close-trigger</span>
            <span class="xd-tag xd-tag--muted">button</span>
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <div class="xd-box xd-box--dashed xd-box--muted xd-row xd-gap-sm">
          <span class="xd-code">drag-trigger</span>
          <span class="xd-sub">拖动把手</span>
        </div>
        <div class="xd-box xd-box--dashed xd-box--muted xd-row xd-gap-sm">
          <span class="xd-code">indicator</span>
          <span class="xd-sub">语气徽记</span>
        </div>
        <div class="xd-sub xd-flex-1">
          虚线两项在解剖里，标准结构不铺，需要时手写
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
