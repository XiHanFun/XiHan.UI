<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从一次偏好提交到屏幕上的样子：上半段是主题（换值），下半段是皮肤（换规则）
const attrs = ["data-theme", "data-brand", "data-density", "data-contrast", "data-motion", "data-transparency", "data-material", "dir"];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band">
        <span class="xd-band__label">偏好</span>
        <div class="xd-flex-1">
          <div class="xd-title xd-code">
            visual.setPreference({ mode: "dark", density: "compact" })
          </div>
          <div class="xd-sub">
            mode · contrast · motion · transparency 可取 system，跟随系统媒体查询
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="createVisualEnvironmentController 解析成八轴定值" :length="22" />
      <div class="xd-box xd-box--soft">
        <div class="xd-label">
          写到作用域根（通常是 &lt;html&gt;）上的属性
        </div>
        <div class="xd-row xd-row--wrap xd-gap-sm">
          <span v-for="a in attrs" :key="a" class="xd-tag">{{ a }}</span>
        </div>
      </div>
      <DiagramArrow dir="down" label="属性选中令牌的取值块" :length="22" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">主题＝换值</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            @xihan-ui/tokens 的 tokens.css
          </div>
          <div class="xd-sub">
            :where([data-theme='dark']) { --xh-bg-brand: var(--xh-color-brand-500); … } 同名令牌换一套值
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="皮肤只读语义令牌" :length="22" />
      <div class="xd-band">
        <span class="xd-band__label">皮肤＝换规则</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            @xihan-ui/styles 的组件 CSS
          </div>
          <div class="xd-sub">
            [data-scope][data-part][data-state] 选中部件，决定用哪些令牌、画成什么形状
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
