<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--soft">
        <div class="xd-row xd-row--between">
          <span class="xd-code">menubar-start</span>
          <span class="xd-code">menubar-center</span>
          <span class="xd-code">menubar-end</span>
        </div>
        <div class="xd-sub">
          menubar · position: menubar
        </div>
      </div>
      <div class="xd-box xd-box--soft">
        <div class="xd-title xd-code">
          toolbar
        </div>
        <div class="xd-sub">
          position: top
        </div>
      </div>
      <div class="xd-grid xd-gap-sm" style="grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);">
        <div class="xd-box xd-box--dashed">
          <div class="xd-title xd-code">
            palette
          </div>
          <div class="xd-sub">
            左栏 start 的选项卡
          </div>
        </div>
        <div class="xd-col xd-gap-sm">
          <div class="xd-box xd-box--brand">
            <div class="xd-title xd-code">
              canvas
            </div>
            <div class="xd-sub">
              中间区 center：四角与右侧中间是浮动条落点
            </div>
          </div>
          <div class="xd-box xd-box--dashed">
            <div class="xd-title xd-code">
              issues
            </div>
            <div class="xd-sub">
              下栏 bottom 的选项卡
            </div>
          </div>
        </div>
        <div class="xd-box xd-box--dashed">
          <div class="xd-title xd-code">
            properties
          </div>
          <div class="xd-sub">
            右栏 end 的选项卡
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--soft">
        <div class="xd-row xd-row--between">
          <span class="xd-code">status-start</span>
          <span class="xd-code">status-end</span>
        </div>
        <div class="xd-sub">
          status · position: status
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
