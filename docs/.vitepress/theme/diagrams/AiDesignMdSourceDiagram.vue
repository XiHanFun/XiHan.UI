<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

const head = ["version", "name", "description", "colors", "typography", "rounded", "spacing", "components"];
const body = ["Overview", "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes", "Components", "Do's and Don'ts", "Customization"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="500px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band">
        <span class="xd-band__label">令牌</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            @xihan-ui/tokens 的令牌取值
          </div>
          <div class="xd-sub">
            沿 var() 展开到字面量；圆角档的 calc 换算成像素
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">生成器</span>
        <div class="xd-flex-1">
          <div class="xd-title xd-code">
            renderDesignMd()
          </div>
          <div class="xd-sub">
            按固定的角色表取令牌，拼出 YAML 头与正文；令牌改名对不上时构建失败
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--center xd-gap-lg">
        <DiagramArrow dir="down" label="CLI 构建" :length="20" />
        <DiagramArrow dir="down" label="文档站构建" :length="20" />
      </div>
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-flex-1">
          <div class="xd-title">
            包内 <span class="xd-code">data/design.md</span>
          </div>
          <div class="xd-sub">
            <span class="xd-code">xihan-ui design.md</span> · MCP <span class="xd-code">xihan_ui_design_md</span>
          </div>
        </div>
        <div class="xd-box xd-flex-1">
          <div class="xd-title">
            站点 <span class="xd-code">/design.md</span>
          </div>
          <div class="xd-sub">
            登记在 llms.txt 的机读资产里
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--soft xd-col xd-gap-sm">
        <span class="xd-label">文件结构</span>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span class="xd-sub">YAML 头</span>
          <span v-for="key in head" :key="key" class="xd-tag xd-code">{{ key }}</span>
        </div>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span class="xd-sub">正文</span>
          <span v-for="section in body" :key="section" class="xd-tag xd-tag--muted">{{ section }}</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
