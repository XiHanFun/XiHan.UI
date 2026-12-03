<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一步一行：左边是这一步的入口，右边是它吃进什么、吐出什么。中间四步都在 chat-stream 里，标品牌色
const steps = [
  { stage: "网络", title: "POST 请求的响应体：SSE 字节流", sub: "ReadableStream<Uint8Array>，响应头带 x-vercel-ai-ui-message-stream: v1", brand: false },
  { stage: "拆帧", title: "createSseReader → RawFrame", sub: "按行切分、空行分帧，多行 data 以换行拼接，注释行丢弃", brand: true },
  { stage: "归一", title: "normalizeDataStreamV1 → NormalizedEvent", sub: "text-delta、tool-input-available、source、data-* … 统一成一套事件", brand: true },
  { stage: "归约", title: "reduceEvent(state, event) → UIMessage.parts", sub: "按 BlockKey 找回原块追加增量；finish / abort 收尾开着的块", brand: true },
  { stage: "会话", title: "createThreadStore → ThreadSnapshot", sub: "消息树、当前路径、运行状态；帧批处理后通知订阅者", brand: true },
  { stage: "界面", title: "消息流 · 流式正文 · 代码视图 · 引用来源", sub: "只照快照渲染；正文再经 @xihan-ui/markdown 切成块", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="480px">
    <div class="xd-col xd-gap-sm">
      <template v-for="(step, i) in steps" :key="i">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
          <span class="xd-band__label">{{ step.stage }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.sub }}
            </div>
          </div>
        </div>
      </template>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--muted">createHttpSseTransport 包住前三步，实现 Transport 端口</span>
        <span class="xd-tag xd-tag--muted">换协议只换这一段</span>
      </div>
    </div>
  </DiagramFrame>
</template>
