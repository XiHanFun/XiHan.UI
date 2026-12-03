<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一层一行：上两层是这一册摆出来的整屏，中间一层归你的项目，下两层归库
const layers = [
  { who: "整屏", title: "应用外壳", sub: "后台壳：布局四段、侧栏导航、头部的通知与账户", tags: ["后台壳"], kind: "brand" },
  { who: "整屏", title: "页面", sub: "外壳正文区里的一页：录入、查询、对话", tags: ["表单页", "数据页", "对话页"], kind: "brand" },
  { who: "你的项目", title: "业务包装组件", sub: "把反复出现的组合收成一个名字，业务语义只写在这一层", tags: ["AppShell", "FormItem", "OrderStatusTag"], kind: "dashed" },
  { who: "库", title: "适配器组件", sub: "Vue / React / Web Components 三端同一套部件", tags: ["@xihan-ui/vue", "@xihan-ui/react", "@xihan-ui/web-components"], kind: "plain" },
  { who: "库", title: "行为与表现", sub: "状态机、connect 与 anatomy；令牌与共享皮肤", tags: ["@xihan-ui/headless", "@xihan-ui/tokens", "@xihan-ui/styles"], kind: "muted" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(layer, i) in layers" :key="layer.title">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div
          class="xd-band"
          :class="{ 'xd-band--brand': layer.kind === 'brand' }"
        >
          <span class="xd-band__label">{{ layer.who }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ layer.title }}
            </div>
            <div class="xd-sub">
              {{ layer.sub }}
            </div>
            <div class="xd-row xd-row--wrap xd-gap-sm">
              <span
                v-for="tag in layer.tags"
                :key="tag"
                class="xd-tag"
                :class="{
                  'xd-tag--brand': layer.kind === 'brand',
                  'xd-tag--muted': layer.kind === 'muted',
                  'xd-code': layer.kind !== 'brand',
                }"
              >{{ tag }}</span>
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
