<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-row--stretch xd-gap-sm">
        <div class="xd-box xd-flex-1">
          <div class="xd-title">
            调用方
          </div>
          <div class="xd-sub">
            事件处理、路由守卫、请求拦截器、store 动作
          </div>
        </div>
        <DiagramArrow label="confirm / notify.success / bar.start" />
        <div class="xd-box xd-box--brand xd-flex-1">
          <div class="xd-title">
            服务句柄
          </div>
          <div class="xd-sub">
            createDialogService · createNotificationService · createLoadingBarService
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" label="命令转给控制器" />
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">headless</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            与框架无关的服务控制器
          </div>
          <div class="xd-sub">
            对话框：一次一个的队列与忙态 · 通知：记录、合并、上限与计时 · 进度条：起止、涓流与淡出
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" label="状态变化" />
      <div class="xd-band">
        <span class="xd-band__label">宿主</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            服务自带的一棵小应用，挂在浮层根节点或 target 里
          </div>
          <div class="xd-sub">
            渲染普通的对话框、通知、进度条组件；Vue、React 的宿主收不到组件树里的配置，靠 config / setConfig 喂，Web Components 沿 DOM 祖先链取
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--muted">对话框返回 Promise，在确认或取消那一刻结算</span>
        <span class="xd-tag xd-tag--muted">通知返回 id，之后按 id 更新或关掉</span>
        <span class="xd-tag xd-tag--muted">dispose 卸载宿主</span>
      </div>
    </div>
  </DiagramFrame>
</template>
