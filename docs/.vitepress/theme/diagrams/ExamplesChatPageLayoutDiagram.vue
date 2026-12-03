<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 外层是消息流的部件，条目里面全是作者内容；助手那一条的回复容器里五件东西竖着排、同一档间距
const reply = [
  { name: "思考过程", sub: "startTime / endTime → 想了几秒" },
  { name: "工具调用", sub: "phase 决定状态文案" },
  { name: "流式正文", sub: "blocks 来自 createStreamRenderer" },
  { name: "代码视图", sub: "complete 之前默认不着色" },
  { name: "审批", sub: "必选范围勾满才能批准" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-box xd-box--brand">
        <div class="xd-row xd-row--between">
          <span class="xd-title">消息流 · root（count 由宿主声明）</span>
          <span class="xd-label">viewport → list</span>
        </div>
        <div class="xd-col xd-gap-sm">
          <div class="xd-box xd-box--soft">
            <div class="xd-row xd-gap-sm">
              <span class="xd-tag xd-code">item · item-role=user</span>
              <span class="xd-sub">item-label：头像 + 名字</span>
              <span class="xd-sub">正文是一段文字</span>
            </div>
          </div>
          <div class="xd-box">
            <div class="xd-row xd-gap-sm">
              <span class="xd-tag xd-code">item · item-role=assistant</span>
              <span class="xd-sub">item-label：头像 + 名字 + 标签</span>
            </div>
            <div class="xd-box xd-box--dashed">
              <span class="xd-label">回复容器（作者写的 div，同一档间距）</span>
              <div class="xd-col xd-gap-sm">
                <div v-for="part in reply" :key="part.name" class="xd-row xd-gap-sm">
                  <span class="xd-tag xd-tag--brand">{{ part.name }}</span>
                  <span class="xd-sub">{{ part.sub }}</span>
                </div>
              </div>
            </div>
          </div>
          <div class="xd-row xd-row--between">
            <span class="xd-sub">用户追问追加为新的 item，item-index 接着往下排</span>
            <span class="xd-tag">回到底部</span>
          </div>
        </div>
      </div>
      <div class="xd-box xd-box--soft">
        <div class="xd-row xd-row--between">
          <span class="xd-title">提示输入框 · input + 提交钮</span>
          <span class="xd-sub">loading 为真时提交钮换成停止</span>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
