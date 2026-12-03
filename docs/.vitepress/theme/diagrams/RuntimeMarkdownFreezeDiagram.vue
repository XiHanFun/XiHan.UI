<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一次 render(全文) 的结果：前面冻结的块原样复用，末尾两块每次重算，还在长的最后一块 key 恒为 live
const blocks = [
  { key: "0:1k9x2f", kind: "markdown", state: "冻结", note: "缓存里同一个对象，key 不变", tone: "muted" },
  { key: "1:0q7m3c", kind: "code", state: "冻结", note: "lang、source 随块带出", tone: "muted" },
  { key: "2:1u5w8a", kind: "markdown", state: "冻结", note: "", tone: "muted" },
  { key: "3:0d4r6k", kind: "markdown", state: "重算", note: "前瞻余量：边界还可能被后面的行改写", tone: "plain" },
  { key: "live", kind: "markdown", state: "重算", note: "complete 为 false；半截强调、链接按已到的部分出", tone: "brand" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--dashed">
        <span class="xd-code">renderer.render(截至此刻的全文, { ended: false })</span>
      </div>
      <DiagramArrow dir="down" :length="18" label="只解析冻结边界之后的尾巴" />
      <div v-for="block in blocks" :key="block.key" class="xd-row xd-gap-sm">
        <div
          class="xd-box xd-flex-1"
          :class="{ 'xd-box--muted': block.tone === 'muted', 'xd-box--brand': block.tone === 'brand' }"
        >
          <span class="xd-code">{{ block.key }}</span>
          <span class="xd-sub"> · {{ block.kind }}</span>
          <span v-if="block.note" class="xd-sub"> · {{ block.note }}</span>
        </div>
        <span class="xd-tag" :class="block.state === '冻结' ? 'xd-tag--muted' : 'xd-tag--brand'">{{ block.state }}</span>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--muted">流式中末尾留两块不冻结，ended 后留一块</span>
        <span class="xd-tag xd-tag--muted">live 是代码块时，围栏一闭合 complete 就为 true</span>
        <span class="xd-tag xd-tag--muted">文本不是上次的延长：清缓存重来</span>
      </div>
    </div>
  </DiagramFrame>
</template>
