<script setup lang="ts">
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 从上到下照示例的标记画：每个控件外面一层表单字段组，品牌色标签是字段组的 name，旁边写里面放的控件
const groups = [
  {
    legend: "字段集「问题本身」",
    fields: [
      { name: "title", control: "表单字段 + 文本字段", required: true },
      { name: "detail", control: "表单字段 + 多行文本字段 + 说明", required: true },
      { name: "priority", control: "选择器", pair: "amount · 数字字段" },
      { name: "kind", control: "单选组" },
      { name: "labels", control: "标签输入" },
      { name: "impact", control: "滑块" },
    ],
  },
  {
    legend: "字段集「提交之前」",
    fields: [
      { name: "notify", control: "开关" },
      { name: "agree", control: "表单字段 + 复选框", required: true },
    ],
  },
];
</script>

<template>
  <DiagramFrame :caption="caption" min-width="520px">
    <div class="xd-col xd-gap-sm">
      <div class="xd-row xd-gap-sm">
        <span class="xd-tag">页头</span>
        <span class="xd-tag">警告提示</span>
      </div>
      <div class="xd-box xd-box--brand">
        <div class="xd-row xd-row--between">
          <span class="xd-title">表单 · defaultValues + validate</span>
          <span class="xd-label">一张值表</span>
        </div>
        <div class="xd-col xd-gap-sm">
          <div class="xd-box xd-box--warning">
            <span class="xd-title">错误摘要</span>
            <span class="xd-sub">提交没过才露面，条目指向 title / detail / agree</span>
          </div>
          <div v-for="group in groups" :key="group.legend" class="xd-box">
            <span class="xd-label">{{ group.legend }}</span>
            <div class="xd-col xd-gap-sm">
              <div v-for="field in group.fields" :key="field.name" class="xd-row xd-gap-sm">
                <span class="xd-tag xd-tag--brand xd-code">{{ field.name }}</span>
                <span class="xd-sub">{{ field.control }}</span>
                <span v-if="field.pair" class="xd-tag xd-tag--brand xd-code">{{ field.pair }}</span>
                <span v-if="field.required" class="xd-tag xd-tag--muted">必填</span>
              </div>
            </div>
          </div>
          <div class="xd-row xd-gap-sm">
            <span class="xd-tag">提交触发器</span>
            <span class="xd-tag">重置触发器</span>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
