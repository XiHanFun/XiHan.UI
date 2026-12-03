<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-row xd-row--stretch xd-gap-lg">
      <div class="xd-col xd-col--center xd-flex-1">
        <div class="xd-label">
          组件与行为
        </div>
        <div class="xd-box xd-center" style="width: 100%">
          <div class="xd-title">
            页面
          </div>
          <div class="xd-sub">
            直接用库组件；要业务语义时用包装层
          </div>
        </div>
        <DiagramArrow dir="down" />
        <div class="xd-box xd-box--brand xd-center" style="width: 100%">
          <div class="xd-title">
            src/ui 包装层
          </div>
          <div class="xd-sub">
            DangerButton、AsyncButton、带权限的菜单项
          </div>
        </div>
        <DiagramArrow dir="down" label="props 与事件原样透传" />
        <div class="xd-box xd-center" style="width: 100%">
          <div class="xd-title">
            适配器
          </div>
          <div class="xd-code">
            @xihan-ui/vue · react · web-components
          </div>
        </div>
        <DiagramArrow dir="down" />
        <div class="xd-box xd-box--muted xd-center" style="width: 100%">
          <div class="xd-code">
            headless · core
          </div>
        </div>
      </div>
      <div class="xd-col xd-col--center xd-flex-1">
        <div class="xd-label">
          应用级的单一真源
        </div>
        <div class="xd-box xd-box--soft" style="width: 100%">
          <div class="xd-title">
            xh-config：语言包 + defaults
          </div>
          <div class="xd-sub">
            一份配置交给根出口与命令式服务
          </div>
        </div>
        <DiagramArrow dir="down" />
        <div class="xd-box xd-box--soft" style="width: 100%">
          <div class="xd-title">
            主题桥：visual.ts
          </div>
          <div class="xd-sub">
            用户设置、租户品牌 → 视觉环境控制器 → html 上的八个属性
          </div>
        </div>
        <DiagramArrow dir="down" />
        <div class="xd-box xd-box--soft" style="width: 100%">
          <div class="xd-title">
            样式
          </div>
          <div class="xd-sub">
            按需注入的皮肤 + xihan.overrides 里的覆盖，应用样式读 --xh-* 令牌
          </div>
        </div>
        <DiagramArrow dir="down" />
        <div class="xd-box xd-box--dashed" style="width: 100%">
          <div class="xd-title">
            诊断通道
          </div>
          <div class="xd-sub">
            开发期报漏引与契约违约，测试里转成失败
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
