<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上半：一个 prop 的值从上往下找，第一个给了值的那层胜出。下半：嵌套作用域怎么并成一份配置
const layers = [
  { label: "实例", title: "组件上直接写的 prop", sub: "写了就用，下面几层都不看", brand: true },
  { label: "组件缺省", title: "defaults[组件名][prop]", sub: "value、default*、on*、translations 不收", brand: false },
  { label: "应用缺省", title: "size · locale", sub: "只填声明了这两个 prop 的组件；floating-panel、resizable 的 size 不吃", brand: false },
  { label: "内置", title: "组件自己的默认值", sub: "", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <span class="xd-label">一个 prop 取哪个值：自上而下，先给先得</span>
      <template v-for="(layer, i) in layers" :key="layer.label">
        <DiagramArrow v-if="i > 0" dir="down" :length="14" label="没给" />
        <div class="xd-band" :class="{ 'xd-band--brand': layer.brand }">
          <span class="xd-band__label">{{ layer.label }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ layer.title }}
            </div>
            <div v-if="layer.sub" class="xd-sub">
              {{ layer.sub }}
            </div>
          </div>
        </div>
      </template>
      <div class="xd-box xd-box--warning">
        <div class="xd-title">
          disabled 例外：作用域里的 true 压过实例的 false
        </div>
        <div class="xd-sub">
          禁用的原生 fieldset 同理；内层作用域写 disabled: false 才撤得掉；scrollbar 不吃作用域禁用
        </div>
      </div>
      <span class="xd-label">嵌套作用域怎么并</span>
      <div class="xd-row xd-gap-sm">
        <div class="xd-box xd-flex-1 xd-center">
          <div class="xd-title">
            外层配置
          </div>
        </div>
        <DiagramArrow label="mergeXhConfig" />
        <div class="xd-box xd-flex-1 xd-center">
          <div class="xd-title">
            内层配置
          </div>
        </div>
        <DiagramArrow />
        <div class="xd-box xd-box--brand xd-flex-1 xd-center">
          <div class="xd-title">
            子树看到的配置
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--wrap xd-gap-sm">
        <span class="xd-tag xd-tag--muted">逐键合并，内层胜出</span>
        <span class="xd-tag xd-tag--muted">写成 undefined 等于没写</span>
        <span class="xd-tag xd-tag--muted">translations 与 defaults 按组件名分桶再并</span>
      </div>
    </div>
  </DiagramFrame>
</template>
