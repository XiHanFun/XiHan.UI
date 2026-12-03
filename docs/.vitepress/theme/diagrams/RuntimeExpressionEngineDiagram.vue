<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 一个引擎三处用：编辑时检查、运行时求值、保存时整组校验；服务端拿同一套选项再建一个引擎复核
const uses = [
  { title: "编辑时", code: "createExpressionCheck", sub: "交给表达式输入框的 check，边输入边报问题" },
  { title: "运行时", code: "compile → evaluate", sub: "evaluateSource、conditionOf 算值与条件" },
  { title: "保存时", code: "checkExpressions", sub: "planExpressions 排依赖、查环；checkFormatSpec 查格式" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-box xd-box--brand xd-center">
        <div class="xd-title">
          宿主建一个引擎
        </div>
        <div class="xd-sub xd-code">
          createExpressionEngine({ builtins, functions, now, limits })
        </div>
      </div>
      <div class="xd-grid" style="grid-template-columns: repeat(3, 1fr);">
        <div v-for="use in uses" :key="use.title" class="xd-col xd-col--center xd-gap-sm">
          <DiagramArrow dir="down" :length="20" />
          <div class="xd-box xd-center" style="width: 100%;">
            <div class="xd-title">
              {{ use.title }}
            </div>
            <div class="xd-code">
              {{ use.code }}
            </div>
            <div class="xd-sub">
              {{ use.sub }}
            </div>
          </div>
        </div>
      </div>
      <DiagramArrow dir="down" label="保存的是源码字符串或语法树 JSON" dashed :length="22" />
      <div class="xd-box xd-box--dashed xd-center">
        <div class="xd-title">
          服务端复核
        </div>
        <div class="xd-sub">
          同一个包在 Node.js 里用同样的函数表与上限再编译、再求值；其他语言按一致性用例逐条比对
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
