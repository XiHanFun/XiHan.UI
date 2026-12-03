<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 上面三种在构建期把 <XhButton> 解析成对主入口的具名导入，照常摇树；下面一种在运行期把全部组件挂成全局组件
const tree = [
  { title: "按名称 import", code: "import { XhButton } from '@xihan-ui/vue'", sub: "类型来自 import" },
  { title: "自动引入", code: "XiHanUIResolver()", sub: "unplugin-vue-components 编译期补 import，类型在 components.d.ts" },
  { title: "Nuxt 模块", code: "modules: ['@xihan-ui/vue/nuxt']", sub: "登记进 Nuxt 的组件目录，类型由 Nuxt 生成" },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-col">
      <div class="xd-col xd-gap-sm">
        <div class="xd-label">
          构建期解析：产物里只有用到的组件
        </div>
        <div class="xd-grid" style="grid-template-columns: repeat(3, minmax(0, 1fr))">
          <div v-for="item in tree" :key="item.title" class="xd-box xd-box--brand xd-col xd-gap-sm">
            <div class="xd-title">
              {{ item.title }}
            </div>
            <div class="xd-code">
              {{ item.code }}
            </div>
            <div class="xd-sub">
              {{ item.sub }}
            </div>
          </div>
        </div>
      </div>
      <div class="xd-col xd-gap-sm">
        <div class="xd-label">
          运行期注册：全部组件进产物
        </div>
        <div class="xd-box xd-box--warning xd-col xd-gap-sm">
          <div class="xd-title">
            全量注册
          </div>
          <div class="xd-code">
            app.use(XiHanUI) // @xihan-ui/vue/plugin
          </div>
          <div class="xd-sub">
            引入插件模块即给 GlobalComponents 补上全部组件的类型；不再摇树
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
