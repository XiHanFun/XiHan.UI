<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 令牌从 DTCG 源到三份产物；组件槽清单从皮肤 CSS 反向收集。文件名对照 packages/design/tokens 与 styles
const outputs = [
  { file: "tokens.css", note: "--xh-* 自定义属性，按 data-theme · data-density 等分块，放进 @layer xihan.tokens" },
  { file: "tokens.json", note: "令牌名 → 基线取值的平面表，引用写成 var()" },
  { file: "src/generated/tokens.ts", note: "tokens 对象与 TokenName 类型" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--soft">
        <div class="xd-label">
          DTCG 源 · packages/design/tokens/tokens/
        </div>
        <div class="xd-code">
          primitive.json · semantic.base.json · semantic.light.json · semantic.dark.json · semantic.compact.json …
        </div>
        <div class="xd-sub">
          每个令牌一个带 $value 与 $type 的对象；语义令牌写成引用，如 {color.neutral.950}
        </div>
      </div>
      <DiagramArrow dir="down" label="build/emit-tokens.mjs：展开组树、解析引用" :length="22" />
      <div class="xd-box xd-box--brand xd-center">
        <span class="xd-code">{color.brand.600}</span> → <span class="xd-code">var(--xh-color-brand-600)</span>
      </div>
      <DiagramArrow dir="down" label="生成，三份都入库，CI 重新生成比对" :length="22" />
      <div class="xd-grid" style="grid-template-columns: repeat(3, minmax(0, 1fr))">
        <div v-for="o in outputs" :key="o.file" class="xd-box">
          <div class="xd-title xd-code">
            {{ o.file }}
          </div>
          <div class="xd-sub">
            {{ o.note }}
          </div>
        </div>
      </div>
      <div class="xd-band">
        <span class="xd-band__label">组件槽</span>
        <div class="xd-flex-1">
          <div class="xd-title xd-code">
            @xihan-ui/styles/components.tokens.json
          </div>
          <div class="xd-sub">
            从皮肤里 var(公开槽, 回退) 的消费位收集：槽名、部件、属性、状态与回退的语义令牌
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
