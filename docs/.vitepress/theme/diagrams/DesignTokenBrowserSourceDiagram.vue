<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 两份清单汇成一张表；当前取值在表格自己的局部视觉环境里实算
const groups = ["色彩原语", "语义色", "尺寸与间距", "字体与图标", "形状与描边", "阴影、材质与层级", "动效", "图表", "其他"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1">
          <div class="xd-title">
            全局令牌
          </div>
          <div class="xd-sub xd-code">
            @xihan-ui/tokens 的 tokens
          </div>
          <div class="xd-sub">
            按名字第一段归类
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-flex-1">
          <div class="xd-title">
            组件覆盖槽
          </div>
          <div class="xd-sub xd-code">
            @xihan-ui/styles/components.tokens.json
          </div>
          <div class="xd-sub">
            源值写缺省取自哪一支
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--center">
        <DiagramArrow dir="down" label="合成一张表" :length="20" />
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span v-for="name in groups" :key="name" class="xd-tag" :class="{ 'xd-tag--brand': name === '语义色' }">{{ name }}</span>
        <span class="xd-tag xd-tag--muted">组件覆盖槽</span>
      </div>
      <div class="xd-row xd-row--center">
        <DiagramArrow dir="down" label="按类别挑、按空格分词搜" :length="20" />
      </div>
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">局部视觉环境</span>
        <div class="xd-flex-1">
          <div class="xd-code">
            data-theme · data-density · data-contrast
          </div>
          <div class="xd-sub">
            写在表格自己的根上，切换即用 getComputedStyle 重算「当前取值」；色块用 var() 交给浏览器画
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
