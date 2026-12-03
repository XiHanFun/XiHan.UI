<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 样式的三种接法并排比：引入写法、得到什么、要自己管什么、适合谁。全量是缺省推荐，标品牌色
const ways = [
  {
    title: "全量",
    code: "import \"@xihan-ui/styles\"",
    gets: "令牌、层序、reset、公共层与全部组件皮肤，渲染与文档站一致",
    cost: "全部皮肤都进产物",
    fit: "多数应用、中后台",
    brand: true,
  },
  {
    title: "按组件",
    code: "XiHanUIStyles() 插件，或手引单皮肤",
    gets: "只带用到的组件；插件自动排序、补家族配方与借用的组件",
    cost: "手引要自己排序、补公共层；漏引是静默的，开探测器查",
    fit: "官网、落地页等首屏体积敏感的页面",
    brand: false,
  },
  {
    title: "只要令牌",
    code: "import \"@xihan-ui/tokens/tokens.css\"",
    gets: "CSS 变量与层序声明，组件只写属性不带外观",
    cost: "全部皮肤自己写",
    fit: "已有设计系统、要整套替换外观",
    brand: false,
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-grid" style="grid-template-columns: repeat(3, 1fr)">
        <div
          v-for="way in ways"
          :key="way.title"
          class="xd-box xd-col xd-gap-sm"
          :class="{ 'xd-box--brand': way.brand }"
        >
          <div class="xd-title">
            {{ way.title }}
          </div>
          <div class="xd-code">
            {{ way.code }}
          </div>
          <div>
            <span class="xd-label">得到</span>
            <div class="xd-sub">
              {{ way.gets }}
            </div>
          </div>
          <div>
            <span class="xd-label">自己管</span>
            <div class="xd-sub">
              {{ way.cost }}
            </div>
          </div>
          <div>
            <span class="xd-label">适合</span>
            <div class="xd-sub">
              {{ way.fit }}
            </div>
          </div>
        </div>
      </div>
      <div class="xd-row">
        <div class="xd-box xd-box--warning xd-flex-1">
          <div class="xd-title">
            宿主带无层 reset（normalize、Tailwind v3 preflight、文档站主题）
          </div>
          <div class="xd-sub">
            无层声明压过一切有层声明，皮肤整体失效
          </div>
        </div>
        <DiagramArrow label="改用" />
        <div class="xd-box xd-flex-1">
          <div class="xd-code">
            @xihan-ui/styles/index.unlayered.css
          </div>
          <div class="xd-sub">
            内容与全量入口相同，去掉层壳，按特异性竞争
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
