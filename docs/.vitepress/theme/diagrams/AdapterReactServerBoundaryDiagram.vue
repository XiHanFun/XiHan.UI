<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-row xd-row--stretch">
      <div class="xd-col xd-flex-1 xd-gap-sm">
        <div class="xd-label">
          服务端组件（app/page.tsx、app/layout.tsx）
        </div>
        <div class="xd-box xd-col xd-gap-sm">
          <div class="xd-code">
            &lt;XhButton type="submit"&gt;提交&lt;/XhButton&gt;
          </div>
          <div class="xd-sub">
            直接导入并渲染组件，props 只能是可序列化的值
          </div>
        </div>
        <div class="xd-box xd-box--dashed xd-box--muted">
          不能在这里写：事件回调、ref、函数式 children、含函数文案的语言包
        </div>
        <div class="xd-box xd-col xd-gap-sm">
          <div class="xd-code">
            @xihan-ui/react/locale、mergeXhConfig
          </div>
          <div class="xd-sub">
            不带 'use client'，服务端也能读取和调用
          </div>
        </div>
      </div>
      <DiagramArrow label="序列化的 props" />
      <div class="xd-col xd-flex-1 xd-gap-sm">
        <div class="xd-label">
          客户端边界（'use client'）
        </div>
        <div class="xd-box xd-box--brand xd-col xd-gap-sm">
          <div class="xd-title">
            库里带指令的模块
          </div>
          <div class="xd-sub">
            组件、hook、XhConfigProvider、命令式服务
          </div>
        </div>
        <div class="xd-box xd-box--brand xd-col xd-gap-sm">
          <div class="xd-title">
            你自己的客户端组件
          </div>
          <div class="xd-sub">
            providers.tsx 里套 XhConfigProvider；写回调、ref 与函数式 children 的地方
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
