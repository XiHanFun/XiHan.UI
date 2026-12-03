<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一次服务端渲染的页面从请求到可交互的五个阶段，右边是本库在这一段做的事
const stages = [
  {
    name: "服务端",
    what: "在 Node 里把组件渲染成 HTML 字符串",
    library: ["没有 window：不挂事件、不读媒体查询", "<html> 上写好八个视觉环境属性", "组件 id 与客户端同一套生成规则"],
  },
  {
    name: "首帧",
    what: "HTML 与 CSS 到达，浏览器先画出来",
    library: ["data-theme=system 由 CSS 媒体查询跟随系统明暗", "Nuxt 模块的首帧脚本读回存过的偏好", "not-defined.css 收起还没升级的浮层"],
  },
  {
    name: "加载",
    what: "下载并执行 JS",
    library: ["浮层与定位的按需块在页面第一次有交互时预取"],
  },
  {
    name: "水合 / 升级",
    what: "框架把事件与状态接到已有的 DOM 上；自定义元素升级",
    library: ["两端结构与 id 一致，不重建节点", "defineXhElements() 升级 xh-* 元素，写入 data-scope / data-part"],
  },
  {
    name: "可交互",
    what: "点击、键盘、焦点都生效",
    library: ["视觉环境控制器接管，可切换明暗", "按明暗、断点分支的内容在挂载之后再渲染"],
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col">
      <template v-for="(stage, index) in stages" :key="stage.name">
        <DiagramArrow v-if="index > 0" dir="down" />
        <div class="xd-band" :class="{ 'xd-band--brand': index === 0 || index === 3 }">
          <span class="xd-band__label">{{ stage.name }}</span>
          <div class="xd-col xd-gap-sm xd-flex-1">
            <span class="xd-title">{{ stage.what }}</span>
            <div class="xd-row xd-row--wrap xd-gap-sm">
              <span v-for="item in stage.library" :key="item" class="xd-tag xd-tag--brand">{{ item }}</span>
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
