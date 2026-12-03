<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上排三路输入，中间一次解析，下面是投影到根元素上的八个属性；
// 最下一排是两条可选的外延：浮层壳桥接与 JS 动效覆盖
const inputs = [
  { title: "偏好", sub: "initial · setPreference · storageKey 里存的那份" },
  { title: "系统媒体查询", sub: "只给 mode / contrast / motion / transparency 四轴的 system 用" },
  { title: "父控制器", sub: "parent 的已解析状态，本层没写的轴继承它" },
];
const attrs = [
  "data-theme",
  "data-brand",
  "data-density",
  "dir",
  "data-contrast",
  "data-motion",
  "data-transparency",
  "data-material",
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-row--stretch">
        <div v-for="input in inputs" :key="input.title" class="xd-box xd-flex-1">
          <div class="xd-title">
            {{ input.title }}
          </div>
          <div class="xd-sub">
            {{ input.sub }}
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="20" />
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title xd-code">
          resolveVisualEnvironment(preference, env, parent)
        </div>
        <div class="xd-sub">
          八轴全部定型，不再含 system 与 undefined；subscribe 的订阅者在这里收到新状态
        </div>
      </div>
      <DiagramArrow dir="down" :length="20" label="一次同步提交" />
      <div class="xd-box xd-box--soft">
        <div class="xd-label">
          root 上的八个属性
        </div>
        <div class="xd-grid xd-gap-sm" style="grid-template-columns: repeat(4, 1fr); margin-top: 6px">
          <span v-for="name in attrs" :key="name" class="xd-tag xd-center">{{ name }}</span>
        </div>
      </div>
      <div class="xd-row xd-row--stretch">
        <div class="xd-col xd-flex-1 xd-col--center">
          <DiagramArrow dir="down" :length="18" dashed />
          <div class="xd-box xd-box--dashed xd-center">
            <div class="xd-title">
              Portal 视觉桥
            </div>
            <div class="xd-sub">
              把已解析的八轴带到挂在 body 下的浮层壳
            </div>
          </div>
        </div>
        <div class="xd-col xd-flex-1 xd-col--center">
          <DiagramArrow dir="down" :length="18" dashed />
          <div class="xd-box xd-box--dashed xd-center">
            <div class="xd-title xd-code">
              motionSink
            </div>
            <div class="xd-sub">
              只有 documentElement 根可接：同步 JS 动效覆盖
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
