<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 两条轴划出四类组件库：行为是否绑定某个框架 × 外观是否随组件绑死。本库落在右下格
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-grid" style="grid-template-columns: 88px 1fr 1fr; align-items: stretch">
      <div />
      <div class="xd-label xd-center">
        外观随组件绑定
      </div>
      <div class="xd-label xd-center">
        外观可整份替换，也可以不要
      </div>

      <div class="xd-label" style="align-self: center">
        行为绑定一个框架
      </div>
      <div class="xd-box xd-box--soft">
        <div class="xd-title">
          框架专属的成品组件库
        </div>
        <div class="xd-sub">
          开箱即用；换框架要整套重写，改外观靠覆盖选择器
        </div>
      </div>
      <div class="xd-box xd-box--soft">
        <div class="xd-title">
          框架专属的无样式组件库
        </div>
        <div class="xd-sub">
          行为可复用、外观自定；只服务一个框架
        </div>
      </div>

      <div class="xd-label" style="align-self: center">
        行为与框架无关
      </div>
      <div class="xd-box xd-box--soft">
        <div class="xd-title">
          Shadow DOM 封装的组件
        </div>
        <div class="xd-sub">
          跨框架；结构与样式封在影子树里，外部 CSS 只能经 ::part 与自定义属性进入，表单关联与跨边界 aria 引用要额外机制
        </div>
      </div>
      <div class="xd-box xd-box--brand">
        <div class="xd-title">
          XiHan.UI
        </div>
        <div class="xd-sub">
          无头内核 + Vue / React / Web Components 三个薄适配器 + 纯 CSS 皮肤；Light DOM，结构与外观都由使用者决定
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
