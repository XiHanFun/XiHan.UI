<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();
</script>

<template>
  <DiagramFrame :caption="caption" min-width="580px">
    <div class="xd-col xd-col--center">
      <div class="xd-box xd-box--brand xd-center">
        需要的交互行为，库里已有组件提供吗？
      </div>
      <div class="xd-grid" style="grid-template-columns: 1fr 2fr; width: 100%">
        <div class="xd-col xd-col--center xd-gap-sm">
          <span class="xd-tag">有</span>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--success xd-col xd-gap-sm">
            <div class="xd-title">
              包裹现成的
            </div>
            <div class="xd-sub">
              在模板或自己的元素里组合 xh-*；统一缺省写进 &lt;xh-config&gt; 的 defaults
            </div>
          </div>
        </div>
        <div class="xd-col xd-col--center xd-gap-sm">
          <span class="xd-tag">没有</span>
          <DiagramArrow dir="down" :length="18" />
          <div class="xd-box xd-box--brand xd-center">
            它是通用的组件行为吗？键盘、焦点、ARIA、浮层、表单
          </div>
          <div class="xd-grid" style="grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%">
            <div class="xd-col xd-col--center xd-gap-sm">
              <span class="xd-tag">通用</span>
              <DiagramArrow dir="down" :length="18" />
              <div class="xd-box xd-box--tip xd-col xd-gap-sm">
                <div class="xd-title">
                  提给 XiHan.UI
                </div>
                <div class="xd-sub">
                  进 headless 契约，Vue、React、Web Components 一起有
                </div>
              </div>
            </div>
            <div class="xd-col xd-col--center xd-gap-sm">
              <span class="xd-tag xd-tag--brand">产品专属</span>
              <DiagramArrow dir="down" :length="18" />
              <div class="xd-box xd-box--brand xd-col xd-gap-sm">
                <div class="xd-title">
                  用 authoring 写自己的元素
                </div>
                <div class="xd-sub">
                  设计器画布、业务看板这类只在一个产品里有意义的形态
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
