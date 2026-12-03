<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

interface Row { primitive: string; users: string }
interface Group { label: string; brand?: boolean; rows: Row[] }

const groups: Group[] = [
  {
    label: "浮层",
    brand: true,
    rows: [
      { primitive: "createDismissLayer", users: "dialog、popover、tooltip、tour、menu、select、combobox、cascader、hover-card…" },
      { primitive: "createFocusScope", users: "dialog、popover、command、image-viewer、tour、focus-trap" },
      { primitive: "acquireScrollLock + hideOutside", users: "dialog、command、image-viewer、模态 popover" },
      { primitive: "getWindowStack", users: "floating-panel" },
    ],
  },
  {
    label: "键盘与指针",
    rows: [
      { primitive: "navIntentFromKey", users: "accordion、listbox、menu、select、tabs、tree、table、toolbar、steps…" },
      { primitive: "createTypeahead", users: "listbox、select、menubar、tree、tree-select、grid-list、tag-group" },
      { primitive: "createPressTracker", users: "accordion、tabs、tree、menu、checkbox-group、radio-group、toggle-group…" },
      { primitive: "trackHoverIntent", users: "menu、side-nav" },
    ],
  },
  {
    label: "集合",
    rows: [
      { primitive: "applySelection", users: "listbox、table、tree、transfer、grid-list" },
      { primitive: "cascadeToggle", users: "tree、tree-select、cascader、table" },
      { primitive: "trackOverflowLayout", users: "tabs、toolbar" },
    ],
  },
  {
    label: "滚动与视口",
    rows: [
      { primitive: "createStickToBottom", users: "log、message-feed" },
      { primitive: "createScrollTracker", users: "affix、back-top" },
      { primitive: "createViewportEntry", users: "infinite-scroll" },
      { primitive: "caretClientRect", users: "mention、expression-input" },
    ],
  },
  {
    label: "列表动效",
    rows: [
      { primitive: "trackListMotion", users: "table、tabs、notification、tag-group、transfer、breadcrumb…" },
      { primitive: "trackArrivals", users: "command、message-feed" },
      { primitive: "trackReorder", users: "table、tree" },
    ],
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col xd-gap-sm">
      <div v-for="group in groups" :key="group.label" class="xd-band" :class="{ 'xd-band--brand': group.brand }">
        <span class="xd-band__label">{{ group.label }}</span>
        <div class="xd-col xd-gap-sm xd-flex-1">
          <div v-for="row in group.rows" :key="row.primitive" class="xd-row xd-gap-sm">
            <span class="xd-tag xd-code primitive">{{ row.primitive }}</span>
            <span class="xd-sub">→ {{ row.users }}</span>
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--dashed xd-box--muted xd-center">
        组件在状态机的 effect 里调用原语，拿回的清理函数随状态退出或卸载时执行
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
.primitive {
  flex: none;
  width: 236px;
}
</style>
