<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="580px">
    <div class="xd-col">
      <div class="xd-grid" style="grid-template-columns: repeat(2, minmax(0, 1fr))">
        <div class="xd-col xd-gap-sm">
          <div class="xd-label">
            静态：构建时就定了
          </div>
          <div class="xd-box xd-center">
            <div class="xd-code">
              core/package.json 的 version
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-center">
            <div class="xd-code">
              XIHAN_UI_VERSION
            </div>
            <div class="xd-sub">
              拆出 major / minor / patch / prerelease
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--brand xd-center">
            <div class="xd-code">
              XIHAN_UI_METADATA
            </div>
            <div class="xd-sub">
              名称、版本、版权、地址、适配器名单；整体冻结
            </div>
          </div>
        </div>
        <div class="xd-col xd-gap-sm">
          <div class="xd-label">
            运行时：适配器启动时登记
          </div>
          <div class="xd-box xd-center">
            <div class="xd-sub">
              Vue / React 建第一台状态机，Web Components 调 defineXhElements / defineXhElement
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-center">
            <div class="xd-code">
              startRuntimeHost(name, version)
            </div>
            <div class="xd-sub">
              登记宿主；开发构建里再核对锁步版本
            </div>
          </div>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--brand xd-center">
            <div class="xd-code">
              getRuntimeInfo()
            </div>
            <div class="xd-sub">
              mode · ssr · host
            </div>
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="两处输出" />
      <div class="xd-grid" style="grid-template-columns: repeat(2, minmax(0, 1fr))">
        <div class="xd-box xd-box--soft xd-col xd-gap-sm">
          <div class="xd-title">
            浏览器：@xihan-ui/core/metadata
          </div>
          <div class="xd-code">
            getMetadataSummary · getMetadataDetails
          </div>
          <div class="xd-sub">
            print* 只在开发构建输出到控制台；启动时自动输出默认关闭
          </div>
        </div>
        <div class="xd-box xd-box--soft xd-col xd-gap-sm">
          <div class="xd-title">
            开发者终端：@xihan-ui/core/vite
          </div>
          <div class="xd-code">
            xihanUIBanner() · printXiHanUIBanner()
          </div>
          <div class="xd-sub">
            横幅带标志与寄语；两者是独立导出，浏览器代码不引用就被摇掉
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
