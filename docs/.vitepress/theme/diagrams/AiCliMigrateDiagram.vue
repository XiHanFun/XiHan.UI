<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下一步一行：左边是阶段，右边是这一步做什么。逐个 major 改写的两步标品牌色
const steps = [
  { phase: "选规则", title: "migrate 4 6：取两端的 major，依次套用 5.0、6.0 两套", sub: "到版本要比从版本新，且不超过最新一套规则", brand: false },
  { phase: "扫描", title: "遍历给出的路径，按扩展名认 .vue / .ts / .tsx / .js / .html / .css 等", sub: "跳过 node_modules、dist、build、coverage、out 与点开头的目录；没提到本库的文件原样跳过", brand: false },
  { phase: "改写", title: "模块路径 → 搬家的导入 → 标签上的属性与事件 → 导出名 → 元素 → 部件 → 监听 → CSS 变量 → 关键帧与 data-*", sub: "属性与事件只在归属对上的组件标签里改；写法风格（短横线、驼峰、: 与 @）照原样", brand: true },
  { phase: "报告", title: "改不了的报出文件与行号：manual 规则、写了表达式的开关、本 major 删掉却仍出现的名字", sub: "升级须知里改不了代码的条目附在末尾", brand: true },
  { phase: "落盘", title: "缺省写回文件；--dry-run 与 --check 只算不写", sub: "--check 有要改的地方以 1 退出；--format json 给结构化结果", brand: false },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-row--stretch">
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            手写规则 <span class="xd-code">migrations/v*.ts</span>
          </div>
          <div class="xd-sub">
            取自更新日志里能机改的改名，旧名在上一版有、新名在新版有才收
          </div>
        </div>
        <div class="xd-box xd-box--soft xd-flex-1">
          <div class="xd-title">
            公开面差异 <span class="xd-code">surface.generated.json</span>
          </div>
          <div class="xd-sub">
            上个 major 最后一版对本 major 首版的基线比对：成批改名与删除清单
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" :length="18" />
      <template v-for="(step, i) in steps" :key="step.phase">
        <DiagramArrow v-if="i > 0" dir="down" :length="18" />
        <div class="xd-band" :class="{ 'xd-band--brand': step.brand }">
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
