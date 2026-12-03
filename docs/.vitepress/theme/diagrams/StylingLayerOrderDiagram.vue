<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上半是层序，从上到下优先级由高到低：无层样式压过一切有层声明，五个库层按声明次序排。
// 下半是一条皮肤选择器从源文件到发布产物的样子
const layers = [
  { name: "无层样式", sub: "宿主页面里没进任何 @layer 的规则：压过全部有层声明", tone: "warning" },
  { name: "xihan.overrides", sub: "留给使用者，库里不写", tone: "brand" },
  { name: "xihan.components", sub: "组件皮肤与家族配方", tone: "plain" },
  { name: "xihan.motion", sub: "跨皮肤共用的关键帧", tone: "plain" },
  { name: "xihan.tokens", sub: "tokens.css 的令牌声明", tone: "plain" },
  { name: "xihan.reset", sub: "只作用于库节点的基线，选择器全包在 :where() 里", tone: "plain" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-row xd-row--stretch">
      <div class="xd-col xd-flex-1 xd-gap-sm">
        <div
          v-for="layer in layers"
          :key="layer.name"
          class="xd-band"
          :class="{ 'xd-band--brand': layer.tone === 'brand', 'layer-host': layer.tone === 'warning' }"
        >
          <span class="xd-band__label xd-code layer-name">{{ layer.name }}</span>
          <div class="xd-sub xd-flex-1">
            {{ layer.sub }}
          </div>
        </div>
      </div>
      <div class="xd-col xd-col--center">
        <DiagramArrow dir="up" :length="180" />
        <span class="xd-label">优先级</span>
      </div>
    </div>
    <div class="xd-row xd-row--center" style="margin-top: 16px">
      <div class="xd-box xd-box--soft xd-flex-1">
        <div class="xd-label">
          皮肤源文件
        </div>
        <div class="xd-code">
          [data-scope='toggle'][data-part='root']
        </div>
      </div>
      <DiagramArrow label="发布" />
      <div class="xd-box xd-box--brand xd-flex-1">
        <div class="xd-label">
          产物（特指度同为 0,2,0）
        </div>
        <div class="xd-code">
          .xh-scope-toggle[data-part='root']
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>

<style scoped>
/* 宿主的无层样式不归库管：虚线框、提示色描边，与五个库层分开 */
.layer-host {
  border-style: dashed;
  border-color: var(--vp-c-warning-1);
  background: var(--vp-c-warning-soft);
}

/* 层名是等宽英文，比缺省的层名栏宽 */
.layer-name {
  width: 132px;
}
</style>
