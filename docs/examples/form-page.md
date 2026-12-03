# 表单页

一张新建工单的表：九个字段分成两组，值全在同一张表里，校验、错误摘要与重置由[表单](../components/form)统一管。

<XhDemo src="examples/02-form-page" />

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

<ExamplesFormPageLayoutDiagram caption="页头与警告提示在表单之外；表单里是错误摘要、两个字段集与一行操作，每个控件外面一层表单字段组，按 name 接进同一张值表" />

- **竖排一列，限宽 560px。** 录入页的阅读路径是从上到下，一列最不容易漏看；宽度封顶，长文本框不会拉到整屏。
- **两栏在窄屏落回一栏。** 优先级与受影响实例那一行写的是 `repeat(auto-fit, minmax(180px, 1fr))` 而不是固定断点，排几栏由容器宽度决定，不由设备决定。
- **控件形态不一，控件外壳一致。** 文本字段、选择器、数字字段、标签输入的高度、内边距、字段淡底、描边与聚焦描边取的是同一组控件令牌，摆在一起才对得齐。
- **必填的字段才套表单字段。** 标题、详细描述、确认公开三处要必填标记与错误文案，外面多一层 `XhFieldRoot required`；选择器、数字字段这些自带标签部件的控件直接放进表单字段组。

## 关键交互

<ExamplesFormPageFlowDiagram caption="一次提交：先整表校验，有错就拦下并亮出错误摘要、把焦点送到第一个出错的字段；没错才调用提交回调" />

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
