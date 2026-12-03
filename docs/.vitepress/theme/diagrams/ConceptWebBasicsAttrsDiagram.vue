<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band xd-band--brand">
        <span class="xd-band__label">headless</span>
        <div class="xd-flex-1">
          <div class="xd-title">
            connectSwitch(service, normalize).getRootProps()
          </div>
          <div class="xd-sub xd-code">
            { 'data-scope': 'switch', 'data-part': 'root', class: 'xh-scope-switch', role: 'switch', 'aria-checked': 'true', 'data-state': 'checked', onClick … }
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="适配器把属性写到元素上，把处理器挂成监听" />
      <div class="xd-band">
        <span class="xd-band__label">DOM</span>
        <div class="xd-flex-1 xd-code">
          &lt;button data-scope="switch" data-part="root" class="xh-scope-switch" role="switch" aria-checked="true" data-state="checked"&gt;
        </div>
      </div>
      <div class="xd-row xd-row--stretch">
        <div class="xd-col xd-col--center xd-flex-1 xd-gap-sm">
          <DiagramArrow dir="down" />
          <div class="xd-box xd-center" style="align-self: stretch">
            <div class="xd-title">
              皮肤
            </div>
            <div class="xd-sub">
              属性选择器按 data-scope / data-part / data-state 命中
            </div>
            <div class="xd-code">
              .xh-scope-switch[data-part='root'][data-state='checked']
            </div>
          </div>
        </div>
        <div class="xd-col xd-col--center xd-flex-1 xd-gap-sm">
          <DiagramArrow dir="down" />
          <div class="xd-box xd-center" style="align-self: stretch">
            <div class="xd-title">
              读屏
            </div>
            <div class="xd-sub">
              无障碍树按 role 与 aria-* 读出
            </div>
            <div class="xd-code">
              开关 · 已选中
            </div>
          </div>
        </div>
        <div class="xd-col xd-col--center xd-flex-1 xd-gap-sm">
          <DiagramArrow dir="up" />
          <div class="xd-box xd-box--dashed xd-center" style="align-self: stretch">
            <div class="xd-title">
              事件
            </div>
            <div class="xd-sub">
              click / keydown 交回 connect 的处理器，状态机转移后重读属性
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
