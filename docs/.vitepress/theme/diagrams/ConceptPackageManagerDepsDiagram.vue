<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// @xihan-ui/vue 发布到 npm 的 package.json 里三类依赖各是谁、由谁负责装
const columns = [
  {
    kind: "dependencies",
    who: "装适配器时自动装上",
    items: ["@xihan-ui/core", "@xihan-ui/headless", "@xihan-ui/position", "@xihan-ui/pointer", "@xihan-ui/expression"],
    tone: "xd-box--success",
  },
  {
    kind: "peerDependencies",
    who: "由你的项目提供，全项目只留一份",
    items: ["vue"],
    tone: "xd-box--warning",
  },
  {
    kind: "可选 peer",
    who: "用到相应能力才装，不装不报错",
    items: ["@xihan-ui/backgrounds", "@xihan-ui/sound", "@xihan-ui/code-highlight"],
    tone: "xd-box--dashed",
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--soft">
        <div class="xd-title">
          你的项目 package.json
        </div>
        <div class="xd-code">
          dependencies: vue · @xihan-ui/vue · @xihan-ui/styles
        </div>
      </div>
      <DiagramArrow dir="down" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          @xihan-ui/vue
        </div>
        <div class="xd-sub">
          发布时 workspace:^ 已换成与它同号的版本范围
        </div>
      </div>
      <div class="xd-row xd-row--stretch">
        <div v-for="column in columns" :key="column.kind" class="xd-col xd-col--center xd-flex-1 xd-gap-sm">
          <DiagramArrow dir="down" />
          <div class="xd-box" :class="column.tone" style="align-self: stretch">
            <div class="xd-title xd-code">
              {{ column.kind }}
            </div>
            <div class="xd-sub">
              {{ column.who }}
            </div>
            <div class="xd-col xd-gap-sm" style="margin-top: 6px">
              <span v-for="item in column.items" :key="item" class="xd-code">{{ item }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
