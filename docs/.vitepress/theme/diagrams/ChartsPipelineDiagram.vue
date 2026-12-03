<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上面是作者给的数据与 headless 算出的图表模型，模型的几何借右边的纯函数引擎计算。
// 下面一排是同一份模型的三种出口：看得见的画面、读屏读到的文本、只给眼睛看的提示框
const outputs = [
  { title: "绘图区", sub: "SVG；列式数据或标记过多时数据层改画在 canvas 上", tone: "brand" },
  { title: "摘要与数据表", sub: "视觉隐藏、服务端即输出；api.table 可交给表格组件", tone: "success" },
  { title: "提示框", sub: "aria-hidden：它说的都能从名字、摘要或数据表读到", tone: "muted" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-band">
        <span class="xd-band__label">作者</span>
        <div class="xd-flex-1">
          <div class="xd-title xd-code">
            data · series · format · locale · translations
          </div>
          <div class="xd-sub">
            组件只读不写；不合法时报 chart.* 诊断
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--brand xd-flex-1">
          <div class="xd-label">
            headless
          </div>
          <div class="xd-title">
            图表模型：坐标系、标记、图例、键盘焦点与过渡计划
          </div>
          <div class="xd-sub">
            从绘图区的计算样式读组件槽（柱厚、线宽、字号、动效时长）再算几何
          </div>
        </div>
        <DiagramArrow dir="both" :length="28" label="调用" />
        <div class="xd-box xd-box--dashed" style="flex: 0 0 34%">
          <div class="xd-label xd-code">
            @xihan-ui/viz
          </div>
          <div class="xd-title">
            比例尺 · 刻度 · 格式 · 形状 · 布局 · 采样 · 可及性模型
          </div>
          <div class="xd-sub">
            纯函数，零依赖，不碰 DOM
          </div>
        </div>
      </div>
      <div class="xd-row xd-row--stretch" style="margin-top: 8px">
        <div v-for="o in outputs" :key="o.title" class="xd-col xd-col--center xd-flex-1">
          <DiagramArrow dir="down" :length="18" />
          <div
            class="xd-box xd-center"
            style="align-self: stretch"
            :class="{ 'xd-box--brand': o.tone === 'brand', 'xd-box--success': o.tone === 'success', 'xd-box--muted': o.tone === 'muted' }"
          >
            <div class="xd-title">
              {{ o.title }}
            </div>
            <div class="xd-sub">
              {{ o.sub }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
