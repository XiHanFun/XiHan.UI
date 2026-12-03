<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一次请求从服务端到水合完成：每一步在哪一端、做了什么
const steps = [
  { phase: "服务端", title: "按 initial 建一台控制器", sub: "没有媒体查询与存储，system 轴取基线；八个属性渲染到 <html> 上", brand: false },
  { phase: "服务端", title: "渲染组件", sub: "Vue / React 组件 id 两端一致；自定义元素的作者 HTML 原样输出", brand: false },
  { phase: "解析 head", title: "首帧脚本", sub: "读回读者存过的偏好，合上 initial，改写 <html> 上的八个属性", brand: true },
  { phase: "首帧绘制", title: "读者看到的第一帧就是他的那一套", sub: "not-defined.css 先收起还没升级的浮层内容", brand: false },
  { phase: "JS 到达", title: "客户端控制器接管 <html>", sub: "叠上存过的偏好与系统偏好，之后经 setPreference 切换", brand: false },
  { phase: "JS 到达", title: "水合 / 升级", sub: "Vue、React 水合；defineXhElements() 让自定义元素升级接线", brand: false },
  { phase: "挂载后", title: "只在客户端做的事", sub: "按明暗分支渲染、创建命令式服务", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col">
      <template v-for="(step, index) in steps" :key="step.title">
        <DiagramArrow v-if="index > 0" dir="down" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }" style="width: 100%">
          <span class="xd-band__label">{{ step.phase }}</span>
          <div class="xd-flex-1">
            <div class="xd-title">
              {{ step.title }}
            </div>
            <div class="xd-sub">
              {{ step.sub }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </DiagramFrame>
</template>
