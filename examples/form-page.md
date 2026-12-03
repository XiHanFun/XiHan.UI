来源：https://ui.docs.xihanfun.com/examples/form-page

# 表单页

一张新建工单的表：九个字段分成两组，值全在同一张表里，校验、错误摘要与重置由[表单](../components/form)统一管。

```vue
<script setup lang="ts">
import type { RadioGroupNode, SelectNode } from "@xihan-ui/headless";
import {
  XhAlertContent,
  XhAlertDescription,
  XhAlertRoot,
  XhAlertTitle,
  XhCheckbox,
  XhFieldControl,
  XhFieldDescription,
  XhFieldErrorText,
  XhFieldLabel,
  XhFieldRoot,
  XhFieldsetLegend,
  XhFieldsetRoot,
  XhFormErrorSummary,
  XhFormErrorSummaryItem,
  XhFormFieldGroup,
  XhFormResetTrigger,
  XhFormRoot,
  XhFormSubmitTrigger,
  XhNumberFieldControl,
  XhNumberFieldDecrementTrigger,
  XhNumberFieldIncrementTrigger,
  XhNumberFieldInput,
  XhNumberFieldLabel,
  XhNumberFieldRoot,
  XhPageHeaderDescription,
  XhPageHeaderRoot,
  XhPageHeaderTitle,
  XhRadioGroupRoot,
  XhSelectRoot,
  XhSliderControl,
  XhSliderLabel,
  XhSliderRange,
  XhSliderRoot,
  XhSliderThumb,
  XhSliderTrack,
  XhSwitch,
  XhTagsInputControl,
  XhTagsInputInput,
  XhTagsInputItem,
  XhTagsInputItemDeleteTrigger,
  XhTagsInputItemPreview,
  XhTagsInputItemText,
  XhTagsInputLabel,
  XhTagsInputRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

const priorities: SelectNode[] = [
  { value: "p0", label: "P0 · 阻断" },
  { value: "p1", label: "P1 · 严重" },
  { value: "p2", label: "P2 · 一般" },
];

const kinds: RadioGroupNode[] = [
  { value: "bug", label: "缺陷" },
  { value: "feature", label: "需求" },
  { value: "ask", label: "咨询" },
];

const defaults = {
  title: "",
  detail: "",
  priority: ["p2"],
  kind: "bug",
  amount: "1",
  labels: [] as string[],
  impact: [40],
  notify: true,
  agree: false,
};

const submitted = ref("");

// 整表跑一遍，返回「字段名 → 错误文案」；空串表示这条没错
function validate(values: Record<string, unknown>) {
  const title = String(values.title ?? "").trim();
  const detail = String(values.detail ?? "").trim();
  return {
    title: title ? "" : "标题不能为空",
    detail: detail.length >= 8 ? "" : "把现象说满 8 个字，值班的人才接得住",
    agree: values.agree === true ? "" : "要先确认这条工单可以对内公开",
  };
}

function onSubmit(details: { values: Record<string, unknown> }) {
  submitted.value = JSON.stringify(details.values);
}
</script>

<template>
  <div class="form-page">
    <XhPageHeaderRoot>
      <XhPageHeaderTitle>新建工单</XhPageHeaderTitle>
      <XhPageHeaderDescription>提交后进入值班队列，重复问题会被合并</XhPageHeaderDescription>
    </XhPageHeaderRoot>

    <XhAlertRoot tone="info">
      <XhAlertContent>
        <XhAlertTitle>先看一眼已知问题</XhAlertTitle>
        <XhAlertDescription>近三天同类工单 12 条，其中 9 条已定位到同一处配置。</XhAlertDescription>
      </XhAlertContent>
    </XhAlertRoot>

    <XhFormRoot
      class="form-page__form"
      :default-values="defaults"
      :validate="validate"
      @submit="onSubmit"
    >
      <!-- 摘要只在提交失败后显形，条目一次全写上 -->
      <XhFormErrorSummary v-slot="{ errorCount }">
        <span>共 {{ errorCount }} 处需要修改</span>
        <XhFormErrorSummaryItem v-slot="{ error }" name="title">{{ error }}</XhFormErrorSummaryItem>
        <XhFormErrorSummaryItem v-slot="{ error }" name="detail">{{ error }}</XhFormErrorSummaryItem>
        <XhFormErrorSummaryItem v-slot="{ error }" name="agree">{{ error }}</XhFormErrorSummaryItem>
      </XhFormErrorSummary>

      <XhFieldsetRoot class="form-page__group">
        <XhFieldsetLegend>问题本身</XhFieldsetLegend>

        <XhFormFieldGroup v-slot="{ error }" name="title">
          <XhFieldRoot required>
            <XhFieldLabel>标题</XhFieldLabel>
            <XhFieldControl>
              <XhTextFieldRoot placeholder="一句话说清现象" />
            </XhFieldControl>
            <XhFieldErrorText>{{ error }}</XhFieldErrorText>
          </XhFieldRoot>
        </XhFormFieldGroup>

        <XhFormFieldGroup v-slot="{ error }" name="detail">
          <XhFieldRoot required>
            <XhFieldLabel>详细描述</XhFieldLabel>
            <XhFieldControl>
              <XhTextFieldRoot placeholder="复现步骤、期望结果、实际结果">
                <XhTextFieldControl>
                  <XhTextFieldInput as="textarea" rows="3" />
                </XhTextFieldControl>
              </XhTextFieldRoot>
            </XhFieldControl>
            <XhFieldDescription>写清复现步骤，值班的人不必再来回问</XhFieldDescription>
            <XhFieldErrorText>{{ error }}</XhFieldErrorText>
          </XhFieldRoot>
        </XhFormFieldGroup>

        <div class="form-page__row">
          <XhFormFieldGroup name="priority">
            <XhSelectRoot :collection="priorities" label="优先级" placeholder="请选择" />
          </XhFormFieldGroup>

          <XhFormFieldGroup name="amount">
            <XhNumberFieldRoot :min="1" :max="99">
              <XhNumberFieldLabel>受影响实例</XhNumberFieldLabel>
              <XhNumberFieldControl>
                <XhNumberFieldDecrementTrigger />
                <XhNumberFieldInput />
                <XhNumberFieldIncrementTrigger />
              </XhNumberFieldControl>
            </XhNumberFieldRoot>
          </XhFormFieldGroup>
        </div>

        <XhFormFieldGroup name="kind">
          <XhRadioGroupRoot :collection="kinds" label="工单类型" />
        </XhFormFieldGroup>

        <XhFormFieldGroup name="labels">
          <XhTagsInputRoot v-slot="{ value: tags }" placeholder="回车落一个">
            <XhTagsInputLabel>关联模块</XhTagsInputLabel>
            <XhTagsInputControl>
              <XhTagsInputItem v-for="tag in tags" :key="tag" :value="tag">
                <XhTagsInputItemPreview>
                  <XhTagsInputItemText>{{ tag }}</XhTagsInputItemText>
                  <XhTagsInputItemDeleteTrigger />
                </XhTagsInputItemPreview>
              </XhTagsInputItem>
              <XhTagsInputInput />
            </XhTagsInputControl>
          </XhTagsInputRoot>
        </XhFormFieldGroup>

        <XhFormFieldGroup name="impact">
          <XhSliderRoot v-slot="{ value: impact }" :min="0" :max="100" :step="5" :large-step="20">
            <XhSliderLabel>影响面估计：{{ impact[0] }}%</XhSliderLabel>
            <XhSliderControl>
              <XhSliderTrack>
                <XhSliderRange />
              </XhSliderTrack>
              <XhSliderThumb />
            </XhSliderControl>
          </XhSliderRoot>
        </XhFormFieldGroup>
      </XhFieldsetRoot>

      <XhFieldsetRoot class="form-page__group">
        <XhFieldsetLegend>提交之前</XhFieldsetLegend>

        <XhFormFieldGroup name="notify">
          <label class="form-page__check">
            <XhSwitch />
            有进展就通知我
          </label>
        </XhFormFieldGroup>

        <XhFormFieldGroup v-slot="{ error }" name="agree">
          <XhFieldRoot required>
            <label class="form-page__check">
              <XhCheckbox />
              这条工单可以对内公开
            </label>
            <XhFieldErrorText>{{ error }}</XhFieldErrorText>
          </XhFieldRoot>
        </XhFormFieldGroup>
      </XhFieldsetRoot>

      <div class="form-page__actions">
        <XhFormSubmitTrigger>提交工单</XhFormSubmitTrigger>
        <XhFormResetTrigger>重置</XhFormResetTrigger>
      </div>
    </XhFormRoot>
  </div>

  <p data-demo-output :title="submitted">已提交：{{ submitted || "（尚未提交）" }}</p>
</template>

<style scoped>
.form-page {
  display: flex;
  flex-direction: column;
  gap: var(--xh-space-4);
  inline-size: 100%;
  max-inline-size: 560px;
}

.form-page__form {
  display: flex;
  flex-direction: column;
  gap: var(--xh-space-4);
}

.form-page__group {
  display: flex;
  flex-direction: column;
  gap: var(--xh-space-4);
}

/* 两栏并排，窄屏落回一栏 */
.form-page__row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--xh-space-4);
  align-items: end;
}

.form-page__check {
  display: flex;
  align-items: center;
  gap: var(--xh-space-2);
  font-size: var(--xh-font-size-md);
}

.form-page__actions {
  display: flex;
  gap: var(--xh-space-2);
}
</style>
```

```tsx
import type { FormErrorPatchOf, FormSubmitDetails, RadioGroupNode, SelectNode } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import {
  XhAlertContent,
  XhAlertDescription,
  XhAlertRoot,
  XhAlertTitle,
  XhCheckbox,
  XhFieldControl,
  XhFieldDescription,
  XhFieldErrorText,
  XhFieldLabel,
  XhFieldRoot,
  XhFieldsetLegend,
  XhFieldsetRoot,
  XhFormErrorSummary,
  XhFormErrorSummaryItem,
  XhFormFieldGroup,
  XhFormResetTrigger,
  XhFormRoot,
  XhFormSubmitTrigger,
  XhNumberFieldControl,
  XhNumberFieldDecrementTrigger,
  XhNumberFieldIncrementTrigger,
  XhNumberFieldInput,
  XhNumberFieldLabel,
  XhNumberFieldRoot,
  XhPageHeaderDescription,
  XhPageHeaderRoot,
  XhPageHeaderTitle,
  XhRadioGroupRoot,
  XhSelectRoot,
  XhSliderControl,
  XhSliderLabel,
  XhSliderRange,
  XhSliderRoot,
  XhSliderThumb,
  XhSliderTrack,
  XhSwitch,
  XhTagsInputControl,
  XhTagsInputInput,
  XhTagsInputItem,
  XhTagsInputItemDeleteTrigger,
  XhTagsInputItemPreview,
  XhTagsInputItemText,
  XhTagsInputLabel,
  XhTagsInputRoot,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
} from "@xihan-ui/react";
import { useState } from "react";

const priorities: SelectNode[] = [
  { value: "p0", label: "P0 · 阻断" },
  { value: "p1", label: "P1 · 严重" },
  { value: "p2", label: "P2 · 一般" },
];

const kinds: RadioGroupNode[] = [
  { value: "bug", label: "缺陷" },
  { value: "feature", label: "需求" },
  { value: "ask", label: "咨询" },
];

const defaults = {
  title: "",
  detail: "",
  priority: ["p2"],
  kind: "bug",
  amount: "1",
  labels: [] as string[],
  impact: [40],
  notify: true,
  agree: false,
};

// 整表跑一遍，返回「字段名 → 错误文案」；空串表示这条没错
function validate(values: typeof defaults): FormErrorPatchOf<typeof defaults> {
  const title = String(values.title ?? "").trim();
  const detail = String(values.detail ?? "").trim();
  return {
    title: title ? "" : "标题不能为空",
    detail: detail.length >= 8 ? "" : "把现象说满 8 个字，值班的人才接得住",
    agree: values.agree === true ? "" : "要先确认这条工单可以对内公开",
  };
}

const pageStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--xh-space-4)",
  inlineSize: "100%",
  maxInlineSize: "560px",
};

const formStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--xh-space-4)",
};

const groupStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--xh-space-4)",
};

// 两栏并排，窄屏落回一栏
const rowStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: "var(--xh-space-4)",
  alignItems: "end",
};

const checkStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "var(--xh-space-2)",
  fontSize: "var(--xh-font-size-md)",
};

const actionsStyle: CSSProperties = {
  display: "flex",
  gap: "var(--xh-space-2)",
};

export default function Demo(): ReactNode {
  const [submitted, setSubmitted] = useState("");

  function onSubmit(details: FormSubmitDetails): void {
    setSubmitted(JSON.stringify(details.values));
  }

  return (
    <>
      <div style={pageStyle}>
        <XhPageHeaderRoot>
          <XhPageHeaderTitle>新建工单</XhPageHeaderTitle>
          <XhPageHeaderDescription>提交后进入值班队列，重复问题会被合并</XhPageHeaderDescription>
        </XhPageHeaderRoot>

        <XhAlertRoot tone="info">
          <XhAlertContent>
            <XhAlertTitle>先看一眼已知问题</XhAlertTitle>
            <XhAlertDescription>近三天同类工单 12 条，其中 9 条已定位到同一处配置。</XhAlertDescription>
          </XhAlertContent>
        </XhAlertRoot>

        <XhFormRoot
          style={formStyle}
          defaultValues={defaults}
          validate={validate}
          onSubmit={onSubmit}
        >
          {/* 摘要只在提交失败后显形，条目一次全写上 */}
          <XhFormErrorSummary>
            {({ errorCount }) => (
              <>
                <span>{`共 ${errorCount} 处需要修改`}</span>
                <XhFormErrorSummaryItem name="title">{({ error }) => error}</XhFormErrorSummaryItem>
                <XhFormErrorSummaryItem name="detail">{({ error }) => error}</XhFormErrorSummaryItem>
                <XhFormErrorSummaryItem name="agree">{({ error }) => error}</XhFormErrorSummaryItem>
              </>
            )}
          </XhFormErrorSummary>

          <XhFieldsetRoot style={groupStyle}>
            <XhFieldsetLegend>问题本身</XhFieldsetLegend>

            <XhFormFieldGroup name="title">
              {({ error }) => (
                <XhFieldRoot required>
                  <XhFieldLabel>标题</XhFieldLabel>
                  <XhFieldControl>
                    <XhTextFieldRoot placeholder="一句话说清现象" />
                  </XhFieldControl>
                  <XhFieldErrorText>{error}</XhFieldErrorText>
                </XhFieldRoot>
              )}
            </XhFormFieldGroup>

            <XhFormFieldGroup name="detail">
              {({ error }) => (
                <XhFieldRoot required>
                  <XhFieldLabel>详细描述</XhFieldLabel>
                  <XhFieldControl>
                    <XhTextFieldRoot placeholder="复现步骤、期望结果、实际结果">
                      <XhTextFieldControl>
                        {/* rows 只有 textarea 认，输入部件的属性表按 input 写，展开着传进去 */}
                        <XhTextFieldInput as="textarea" {...{ rows: 3 }} />
                      </XhTextFieldControl>
                    </XhTextFieldRoot>
                  </XhFieldControl>
                  <XhFieldDescription>写清复现步骤，值班的人不必再来回问</XhFieldDescription>
                  <XhFieldErrorText>{error}</XhFieldErrorText>
                </XhFieldRoot>
              )}
            </XhFormFieldGroup>

            <div style={rowStyle}>
              <XhFormFieldGroup name="priority">
                <XhSelectRoot collection={priorities} label="优先级" placeholder="请选择" />
              </XhFormFieldGroup>

              <XhFormFieldGroup name="amount">
                <XhNumberFieldRoot min={1} max={99}>
                  <XhNumberFieldLabel>受影响实例</XhNumberFieldLabel>
                  <XhNumberFieldControl>
                    <XhNumberFieldDecrementTrigger />
                    <XhNumberFieldInput />
                    <XhNumberFieldIncrementTrigger />
                  </XhNumberFieldControl>
                </XhNumberFieldRoot>
              </XhFormFieldGroup>
            </div>

            <XhFormFieldGroup name="kind">
              <XhRadioGroupRoot collection={kinds} label="工单类型" />
            </XhFormFieldGroup>

            <XhFormFieldGroup name="labels">
              <XhTagsInputRoot placeholder="回车落一个">
                {({ value: tags }) => (
                  <>
                    <XhTagsInputLabel>关联模块</XhTagsInputLabel>
                    <XhTagsInputControl>
                      {tags.map(tag => (
                        <XhTagsInputItem key={tag} value={tag}>
                          <XhTagsInputItemPreview>
                            <XhTagsInputItemText>{tag}</XhTagsInputItemText>
                            <XhTagsInputItemDeleteTrigger />
                          </XhTagsInputItemPreview>
                        </XhTagsInputItem>
                      ))}
                      <XhTagsInputInput />
                    </XhTagsInputControl>
                  </>
                )}
              </XhTagsInputRoot>
            </XhFormFieldGroup>

            <XhFormFieldGroup name="impact">
              <XhSliderRoot min={0} max={100} step={5} largeStep={20}>
                {({ value: impact }) => (
                  <>
                    <XhSliderLabel>{`影响面估计：${impact[0]}%`}</XhSliderLabel>
                    <XhSliderControl>
                      <XhSliderTrack>
                        <XhSliderRange />
                      </XhSliderTrack>
                      <XhSliderThumb />
                    </XhSliderControl>
                  </>
                )}
              </XhSliderRoot>
            </XhFormFieldGroup>
          </XhFieldsetRoot>

          <XhFieldsetRoot style={groupStyle}>
            <XhFieldsetLegend>提交之前</XhFieldsetLegend>

            <XhFormFieldGroup name="notify">
              <label style={checkStyle}>
                <XhSwitch />
                有进展就通知我
              </label>
            </XhFormFieldGroup>

            <XhFormFieldGroup name="agree">
              {({ error }) => (
                <XhFieldRoot required>
                  <label style={checkStyle}>
                    <XhCheckbox />
                    这条工单可以对内公开
                  </label>
                  <XhFieldErrorText>{error}</XhFieldErrorText>
                </XhFieldRoot>
              )}
            </XhFormFieldGroup>
          </XhFieldsetRoot>

          <div style={actionsStyle}>
            <XhFormSubmitTrigger>提交工单</XhFormSubmitTrigger>
            <XhFormResetTrigger>重置</XhFormResetTrigger>
          </div>
        </XhFormRoot>
      </div>

      <p data-demo-output title={submitted}>{`已提交：${submitted || "（尚未提交）"}`}</p>
    </>
  );
}
```

```html
<style>
  #form-page {
    display: flex;
    flex-direction: column;
    gap: var(--xh-space-4);
    inline-size: 100%;
    max-inline-size: 560px;
  }

  #form-page [data-form="body"] {
    display: flex;
    flex-direction: column;
    gap: var(--xh-space-4);
  }

  /* 两栏并排，窄屏落回一栏 */
  #form-page [data-form="row"] {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: var(--xh-space-4);
    align-items: end;
  }

  #form-page [data-form="check"] {
    display: flex;
    align-items: center;
    gap: var(--xh-space-2);
    font-size: var(--xh-font-size-md);
  }

  #form-page [data-form="actions"] {
    display: flex;
    gap: var(--xh-space-2);
  }

  #form-page [data-form="error"] {
    margin: 0;
    color: var(--xh-fg-danger);
    font-size: var(--xh-font-size-sm);
  }
</style>

<div id="form-page">
  <xh-page-header>
    <div data-xh-part="root">
      <div data-xh-part="title">新建工单</div>
      <div data-xh-part="description">提交后进入值班队列，重复问题会被合并</div>
    </div>
  </xh-page-header>

  <xh-alert tone="info">
    <div data-xh-part="root">
      <div data-xh-part="content">
        <div data-xh-part="title">先看一眼已知问题</div>
        <div data-xh-part="description">近三天同类工单 12 条，其中 9 条已定位到同一处配置。</div>
      </div>
    </div>
  </xh-alert>

  <xh-form id="form-page-form">
    <form data-xh-part="root" data-form="body">
      <!-- 摘要只在提交失败后显形，条目一次全写上 -->
      <div data-xh-part="error-summary">
        <span id="form-page-count">共 0 处需要修改</span>
        <a data-xh-part="error-summary-item" name="title"></a>
        <a data-xh-part="error-summary-item" name="detail"></a>
        <a data-xh-part="error-summary-item" name="agree"></a>
      </div>

      <div data-xh-part="field-group" name="title">
        <xh-field>
          <div data-xh-part="root">
            <label data-xh-part="label">标题</label>
            <xh-text-field placeholder="一句话说清现象">
              <div data-xh-part="root">
                <div data-xh-part="control">
                  <input data-xh-part="input" />
                </div>
              </div>
            </xh-text-field>
            <p data-xh-part="error-text"></p>
          </div>
        </xh-field>
      </div>

      <div data-xh-part="field-group" name="detail">
        <xh-field>
          <div data-xh-part="root">
            <label data-xh-part="label">详细描述</label>
            <xh-text-field placeholder="复现步骤、期望结果、实际结果">
              <div data-xh-part="root">
                <div data-xh-part="control">
                  <textarea data-xh-part="input" rows="3"></textarea>
                </div>
              </div>
            </xh-text-field>
            <p data-xh-part="description">写清复现步骤，值班的人不必再来回问</p>
            <p data-xh-part="error-text"></p>
          </div>
        </xh-field>
      </div>

      <div data-form="row">
        <div data-xh-part="field-group" name="priority">
          <xh-select placeholder="请选择">
            <div data-xh-part="root">
              <span data-xh-part="label">优先级</span>
              <div data-xh-part="control">
                <button data-xh-part="trigger">
                  <span data-xh-part="value-text"></span>
                  <span data-xh-part="indicator"></span>
                </button>
              </div>
              <div data-xh-part="positioner">
                <div data-xh-part="content">
                  <div data-xh-part="list">
                    <div data-xh-part="item" value="p0">
                      <span data-xh-part="item-text">P0 · 阻断</span>
                      <span data-xh-part="item-indicator"></span>
                    </div>
                    <div data-xh-part="item" value="p1">
                      <span data-xh-part="item-text">P1 · 严重</span>
                      <span data-xh-part="item-indicator"></span>
                    </div>
                    <div data-xh-part="item" value="p2">
                      <span data-xh-part="item-text">P2 · 一般</span>
                      <span data-xh-part="item-indicator"></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </xh-select>
        </div>

        <div data-xh-part="field-group" name="amount">
          <xh-number-field min="1" max="99">
            <div data-xh-part="root">
              <label data-xh-part="label">受影响实例</label>
              <div data-xh-part="control">
                <button data-xh-part="decrement-trigger"></button>
                <input data-xh-part="input" />
                <button data-xh-part="increment-trigger"></button>
              </div>
            </div>
          </xh-number-field>
        </div>
      </div>

      <div data-xh-part="field-group" name="kind">
        <xh-radio-group orientation="horizontal">
          <div data-xh-part="root">
            <span data-xh-part="label">工单类型</span>
            <div data-xh-part="item" value="bug">
              <input data-xh-part="hidden-input" />
              <span data-xh-part="indicator"></span>
              <span data-xh-part="item-text">缺陷</span>
            </div>
            <div data-xh-part="item" value="feature">
              <input data-xh-part="hidden-input" />
              <span data-xh-part="indicator"></span>
              <span data-xh-part="item-text">需求</span>
            </div>
            <div data-xh-part="item" value="ask">
              <input data-xh-part="hidden-input" />
              <span data-xh-part="indicator"></span>
              <span data-xh-part="item-text">咨询</span>
            </div>
          </div>
        </xh-radio-group>
      </div>

      <div data-xh-part="field-group" name="labels">
        <xh-tags-input id="form-page-labels" placeholder="回车落一个">
          <div data-xh-part="root">
            <label data-xh-part="label">关联模块</label>
            <div data-xh-part="control">
              <input data-xh-part="input" />
            </div>
          </div>
        </xh-tags-input>
      </div>

      <div data-xh-part="field-group" name="impact">
        <xh-slider min="0" max="100" step="5" large-step="20">
          <div data-xh-part="root">
            <label data-xh-part="label">
              影响面估计：<span id="form-page-impact-value">40</span>%
            </label>
            <div data-xh-part="control">
              <div data-xh-part="track">
                <div data-xh-part="range"></div>
              </div>
              <div data-xh-part="thumb">
                <input data-xh-part="hidden-input" />
              </div>
            </div>
          </div>
        </xh-slider>
      </div>

      <div data-xh-part="field-group" name="notify">
        <label data-form="check">
          <xh-switch>
            <button data-xh-part="root">
              <span data-xh-part="thumb"></span>
            </button>
          </xh-switch>
          有进展就通知我
        </label>
      </div>

      <div data-xh-part="field-group" name="agree">
        <label data-form="check">
          <xh-checkbox>
            <button data-xh-part="root">
              <span data-xh-part="indicator"></span>
            </button>
          </xh-checkbox>
          这条工单可以对内公开
        </label>
        <p data-form="error" data-error="agree" hidden></p>
      </div>

      <div data-form="actions">
        <button data-xh-part="submit-trigger">提交工单</button>
        <button data-xh-part="reset-trigger">重置</button>
      </div>
    </form>
  </xh-form>
</div>

<p id="form-page-submitted" data-demo-output>已提交：（尚未提交）</p>

<script type="module">
  const host = document.getElementById("form-page-form");
  const count = document.getElementById("form-page-count");
  const submitted = document.getElementById("form-page-submitted");
  const impactReadout = document.getElementById("form-page-impact-value");
  const tagControl = document.querySelector('#form-page-labels [data-xh-part="control"]');
  const tagInput = tagControl.querySelector('[data-xh-part="input"]');

  const defaults = {
    title: "",
    detail: "",
    priority: ["p2"],
    kind: "bug",
    amount: "1",
    labels: [],
    impact: [40],
    notify: true,
    agree: false,
  };

  // 整表跑一遍：required 拦空值，长度与「必须勾上」各由一条规则收
  host.rules = {
    title: { required: true, message: "标题不能为空" },
    detail: { required: true, min: 8, message: "把现象说满 8 个字，值班的人才接得住" },
    agree: {
      required: true,
      validator: (value) => (value === true ? undefined : "要先确认这条工单可以对内公开"),
    },
  };
  // 字段组里的控件按 name 读写这张值表：不必逐个监听改动再写回，重置也由表单带着控件一起还原
  host.defaultValues = defaults;

  // 一个标签一个节点：外壳带 value 标识身份，里面是文本与删除按钮
  function createTag(value) {
    const item = document.createElement("div");
    item.dataset.xhPart = "item";
    item.setAttribute("value", value);
    const preview = document.createElement("div");
    preview.dataset.xhPart = "item-preview";
    const text = document.createElement("span");
    text.dataset.xhPart = "item-text";
    text.textContent = value;
    const remove = document.createElement("button");
    remove.dataset.xhPart = "item-delete-trigger";
    preview.append(text, remove);
    item.append(preview);
    return item;
  }

  // 按当前值增删标签节点，已经在的那份原地留着
  function renderTags(next) {
    const alive = new Map();
    for (const el of tagControl.querySelectorAll('[data-xh-part="item"]')) {
      alive.set(el.getAttribute("value"), el);
    }
    for (const [value, el] of alive) {
      if (!next.includes(value)) el.remove();
    }
    for (const value of next) {
      if (!alive.has(value)) tagControl.insertBefore(createTag(value), tagInput);
    }
  }

  // 标签节点与影响面读数由作者自己铺：照值表刷
  function paintValues(values) {
    impactReadout.textContent = (values.impact ?? [0])[0];
    renderTags(values.labels ?? []);
  }

  // 错误文案由作者自己写进字段、控件旁那一行与摘要条目；错误态由表单交给控件
  function paintErrors(errors) {
    for (const name of ["title", "detail"]) {
      host.querySelector(`[data-xh-part="field-group"][name="${name}"] [data-xh-part="error-text"]`)
        .textContent = errors[name] ?? "";
    }
    for (const line of host.querySelectorAll("[data-error]")) {
      const message = errors[line.dataset.error] ?? "";
      line.textContent = message;
      line.hidden = message === "";
    }
    for (const item of host.querySelectorAll('[data-xh-part="error-summary-item"]'))
      item.textContent = errors[item.getAttribute("value")] ?? "";
    count.textContent = `共 ${Object.keys(errors).length} 处需要修改`;
  }

  host.addEventListener("values-change", (event) => paintValues(event.detail.values));
  host.addEventListener("errors-change", (event) => paintErrors(event.detail.errors));
  host.addEventListener("submit", (event) => {
    // 整张值表一行放不下，输出栏截断，悬停看全文
    submitted.title = JSON.stringify(event.detail.values);
    submitted.textContent = `已提交：${submitted.title}`;
  });

  paintValues(defaults);
</script>
```

## 这个场景解决什么问题

录入页的难处不在单个控件，而在一整张表：值要能一次取全、一次还原；校验常常跨字段；出错时要让人一眼看到改哪几处，读屏用户也要能一路跳过去。每个控件各接一份 `v-model`、各写一段校验时，这几件事就散在九个地方。

这一页的做法是**值只有一份**：表单持有整张值表，控件放进表单字段组后按 `name` 读写属于自己的那一格；校验、错误表、错误摘要、提交与重置都在表单这一层。

- **适合**：新建、编辑、设置页；字段多、有跨字段规则、需要错误摘要的表单。
- **不适合**：只有一两个控件、改了立刻生效的场景（搜索框、筛选条、开关设置），直接接控件自己的 `value` 更省事，参见[数据页](./data-page)的筛选条。

## 用到的组件

| 区域 | 组件 | 在这一屏做什么 |
| --- | --- | --- |
| 页面头部 | [页头](../components/page-header) · [警告提示](../components/alert) | 标题与一句说明；`tone="info"` 的警告提示放在表单之前 |
| 表单 | [表单](../components/form) | `default-values` 给初值，`validate` 整表校验，`submit` 交出值表；`XhFormFieldGroup` 按 `name` 接控件，`XhFormErrorSummary` 汇总错误，提交与重置各一个触发器 |
| 分组 | [字段集](../components/fieldset) | 两组字段各有一个 `legend` |
| 字段外壳 | [表单字段](../components/field) | 标签、说明、错误文案与必填标记；`XhFieldControl` 把标签与说明接到控件上 |
| 控件 | [文本字段](../components/text-field) | 标题一行；详细描述把输入部件换成 `as="textarea"` |
| 控件 | [选择器](../components/select) · [数字字段](../components/number-field) | 优先级与受影响实例并排一行，窄屏落回一栏 |
| 控件 | [单选组](../components/radio-group) · [标签输入](../components/tags-input) · [滑块](../components/slider) | 工单类型、关联模块、影响面估计 |
| 控件 | [开关](../components/switch) · [复选框](../components/checkbox) | 放在 `label` 里，点文字也能切换 |

## 布局结构

> 图：页头与警告提示在表单之外；表单里是错误摘要、两个字段集与一行操作，每个控件外面一层表单字段组，按 name 接进同一张值表

- **竖排一列，限宽 560px。** 录入页的阅读路径是从上到下，一列最不容易漏看；宽度封顶，长文本框不会拉到整屏。
- **两栏在窄屏落回一栏。** 优先级与受影响实例那一行写的是 `repeat(auto-fit, minmax(180px, 1fr))` 而不是固定断点，排几栏由容器宽度决定，不由设备决定。
- **控件形态不一，控件外壳一致。** 文本字段、选择器、数字字段、标签输入的高度、内边距、字段淡底、描边与聚焦描边取的是同一组控件令牌，摆在一起才对得齐。
- **必填的字段才套表单字段。** 标题、详细描述、确认公开三处要必填标记与错误文案，外面多一层 `XhFieldRoot required`；选择器、数字字段这些自带标签部件的控件直接放进表单字段组。

## 关键交互

> 图：一次提交：先整表校验，有错就拦下并亮出错误摘要、把焦点送到第一个出错的字段；没错才调用提交回调

- **值只有一份。** 控件放进 `XhFormFieldGroup` 就按它的 `name` 读写值表：初值取 `default-values`，改动写回表单，重置时跟着还原。控件上不写 `v-model`、不接 `value` 与改动回调，也就不存在两边不同步。值落在哪个 prop 由控件决定，开关与复选框是 `checked`，其余多数是 `value`，详见[放进表单字段组](../guide/forms#放进表单字段组)。
- **校验在表这一层，不在控件里。** `validate` 拿到整张值表跑一遍，返回「字段名 → 错误文案」，空串表示这条没错；跨字段的规则天然写得下，控件一个字都不必改。
- **错误摘要是一处，不是九处。** 默认只在提交时校验；提交没过时摘要露面并把焦点送到第一个出错的字段，点摘要里的条目同样把焦点送过去。条目一次全写上，谁露面由当下的错误表决定：默认时机下错误表在下一次提交时刷新，`validate-on` 换成 `blur` 或 `change` 后改好一处就少一条——[无障碍与键盘规格](../guide/a11y)讲的就是这条通路。
- **错误态由表单下传。** 禁用、只读、必填与错误态都由表单交给字段组里的控件，不必再写 `:invalid`；错误文案从字段组作用域插槽的 `error` 取。
- **重置回到初值。** 重置触发器把值表与错误表一起还原到 `default-values` 与 `default-errors`。

## 大型项目里怎么拆

表单一多，最先重复的是「表单字段组 + 表单字段 + 标签 + 错误文案」这一套外壳。收成一个 `FormItem`，业务表单只写 `name`、标签和控件：

```vue
<!-- FormItem.vue：字段组接值、字段接标签与错误文案，业务表单只给 name、标签与控件 -->
<script setup lang="ts">
import {
  XhFieldControl,
  XhFieldDescription,
  XhFieldErrorText,
  XhFieldLabel,
  XhFieldRoot,
  XhFormFieldGroup,
} from "@xihan-ui/vue";

defineProps<{
  name: string;
  label: string;
  description?: string;
  required?: boolean;
}>();
</script>

<template>
  <XhFormFieldGroup v-slot="{ error }" :name="name">
    <XhFieldRoot :required="required">
      <XhFieldLabel>{{ label }}</XhFieldLabel>
      <XhFieldControl>
        <slot />
      </XhFieldControl>
      <XhFieldDescription v-if="description">
        {{ description }}
      </XhFieldDescription>
      <XhFieldErrorText>{{ error }}</XhFieldErrorText>
    </XhFieldRoot>
  </XhFormFieldGroup>
</template>
```

```vue
<!-- 用的时候 -->
<FormItem name="title" label="标题" required>
  <XhTextFieldRoot placeholder="一句话说清现象" />
</FormItem>
```

- **插槽里只放一个控件。** `XhFieldControl` 把 `id` 与各条 `aria-*` 合并到它唯一的子节点上；放的是你自己再包过一层的控件时，按[控件在薄封装内](../guide/forms#控件在薄封装内)关掉 `asChild`。
- **规则写成声明式。** 示例里的 `validate` 可以换成 `rules`，必填、长度、类型、正则与自定义检查都按字段名登记；两者也能并用，同一字段两边都报错时取 `rules` 的文案：

  ```ts
  const rules = {
    title: { required: true, message: "标题不能为空" },
    detail: { required: true, min: 8, message: "把现象说满 8 个字，值班的人才接得住" },
    agree: { validator: value => (value === true ? undefined : "要先确认这条工单可以对内公开") },
  };
  ```

  前后端共用一份 zod、valibot 这类 Standard Schema 时交给 `schema`，它报的问题按路径落到字段上。
- **值表按领域建类型。** 给 `default-values` 一个带类型的对象，`rules` 的键、`setFieldValue` 的路径与提交回调的 `values` 都随之收窄，字段名写错在编译期就报出来。
- **服务端校验的结果写回字段。** 接口返回字段级错误时，用根组件作用域插槽里的 `setFieldError` 写回去，或改用受控的 `errors`；错误摘要与字段的错误态照常显示。

## 可替换的部分

| 想换什么 | 怎么换 |
| --- | --- |
| 校验时机 | `validate-on`：`submit`（默认）、`blur`、`change`；后两档只更新当事字段的错误，提交时仍整表替换 |
| 校验写法 | `validate` 函数、`rules` 声明式规则、`schema`（Standard Schema）三选一或并用；任何一处返回 Promise 都会等它回来，期间 `validating` 为真 |
| 提交在途 | 提交回调返回 thenable 时 `submitting` 为真直到它落定，期间再按提交不会重复发出，拒绝经 `submit-error` 报出 |
| 排布 | `layout`：`vertical`（默认）、`horizontal`（标签在左，`label-width` 统一列宽）、`inline`、`grid`（`columns` 给 1 至 4 列或按断点给） |
| 控件 | 任何登记了值通道的库内控件都能放进字段组：日期、级联、上传同样按 `name` 接值，登记表在 headless 的 `formModelOf` |
| 外观 | 控件高度、字段淡底、描边与聚焦描边取控件令牌；换[主题](../guide/theme)或调密度即可整表一起变 |

## 常见问题

::: details 控件放进字段组了，值却没有进表单？
控件自己给了值（包括 `null`）时一概不接表单的值，这是留给手动接线的出口；去掉控件上的 `value` / `v-model` 即可。组件内部借来跑的子控件、`XhFieldBoundary` 与浮层 Portal 后面的实例也不接，详见[放进表单字段组](../guide/forms#放进表单字段组)。
:::

::: details 错误摘要为什么一开始不显示？
摘要只在提交被拦下之后露面。错误表非空、但还没提交过时，摘要保持隐藏；错误全改完或重置后，摘要播完退场动画再收起。
:::

::: details 点标签没有把焦点送进我自己封装的输入框？
标签的 `for` 指向的是封装的根节点。字段会把焦点送给控件内第一个可 Tab 的节点，但读屏能否读出名称取决于接线落点：见[控件在薄封装内](../guide/forms#控件在薄封装内)。
:::

## 相关

- [表单](../components/form) · [表单字段](../components/field) · [字段集](../components/fieldset)
- [表单参与与重置](../guide/forms)
- [无障碍与键盘规格](../guide/a11y)
