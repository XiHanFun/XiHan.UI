<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一行一种运行环境：左边是环境与入口命令，右边是跑在里面的各套判据与它拦的那类问题
const tiers = [
  {
    env: "jsdom · node",
    cmd: "pnpm test <包>",
    question: "结构与行为",
    items: [
      { name: "headless 单测", sub: "状态机、默认值、非法输入、事件、DOM 投影" },
      { name: "一致性套件", sub: "同一份规格逐帧比三端的部件、属性、事件、焦点" },
      { name: "全局配置等价", sub: "实例上写一次与全局给一次，渲出的文档逐字相同" },
      { name: "服务端直出", sub: "没有 document 的宿主里直出不抛错、部件齐全" },
    ],
  },
  {
    env: "真实 Chromium",
    cmd: "pnpm test:browser --pkg=<包>",
    question: "布局与可见性",
    items: [
      { name: "浏览器用例", sub: "角色、焦点、尺寸、位置、opacity、生命周期" },
      { name: "无障碍", sub: "axe 扫初始态与各用例终态" },
      { name: "浮层定位", sub: "placement、翻面、避让、滚动跟随" },
    ],
  },
  {
    env: "Linux 容器",
    cmd: "pnpm visual:baseline / visual:performance",
    question: "位图与帧耗时",
    items: [
      { name: "像素基线", sub: "母组件 × 五组轴，逐像素比对" },
      { name: "性能预算", sub: "固定设备档下的帧间隔、长任务、模糊面积、资源留存" },
    ],
  },
  {
    env: "Node 脚本",
    cmd: "pnpm gate / pnpm size",
    question: "静默失效",
    items: [
      { name: "结构门禁", sub: "登记缺失、槽没被消费、名字漂移、悬空承诺" },
      { name: "体积棘轮", sub: "逐条产物 gzip 后的上限" },
    ],
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="600px">
    <div class="xd-col xd-gap-sm">
      <div
        v-for="(tier, i) in tiers"
        :key="tier.env"
        class="xd-grid xd-gap-sm"
        style="grid-template-columns: 150px 1fr"
      >
        <div class="xd-box" :class="i === 3 ? 'xd-box--brand' : 'xd-box--soft'">
          <div class="xd-title">
            {{ tier.env }}
          </div>
          <div class="xd-sub xd-code">
            {{ tier.cmd }}
          </div>
          <span class="xd-tag" :class="{ 'xd-tag--brand': i === 3 }">{{ tier.question }}</span>
        </div>
        <div class="xd-grid xd-gap-sm" style="grid-template-columns: 1fr 1fr">
          <div v-for="item in tier.items" :key="item.name" class="xd-box xd-box--dashed">
            <div class="xd-title">
              {{ item.name }}
            </div>
            <div class="xd-sub">
              {{ item.sub }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
