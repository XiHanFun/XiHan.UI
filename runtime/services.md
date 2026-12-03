来源：https://ui.docs.xihanfun.com/runtime/services

# 命令式服务

删除前确认、保存后提示、路由切换时的顶部进度条，这类反馈没有固定的挂载位置，常常在组件树之外（路由守卫、请求拦截器、store 动作）发起，适合一次调用就弹出来。库提供三个服务工厂：对话框、通知与顶部进度条；轻提示是通知服务的一个预设。三端都有，Vue 与 React 从适配器根入口取，Web Components 从 `@xihan-ui/web-components/services` 取。

## 概念

服务是「句柄 + 控制器 + 宿主」三层。句柄是工厂返回的对象，调用方只跟它打交道；控制器在 headless 里，与框架无关，管队列、忙态、计时与在途计数；宿主是服务自己挂起来的一小棵应用，渲染普通的对话框、通知、进度条组件，样式、键盘与读屏都与组件形态一致。

> 图：调用方只拿句柄发命令，控制器管状态，宿主把状态画成普通组件

| 服务 | 工厂 | 发起后拿到什么 | 典型用处 |
| --- | --- | --- | --- |
| 对话框 | `createDialogService` | `Promise`，在确认或取消那一刻结算 | 删除前确认、告知、在弹窗里填一个小表单 |
| 通知 | `createNotificationService` | 一条的 `id`，之后按 id 改写或关掉 | 操作结果的轻提示、系统推送的通知卡片 |
| 顶部进度条 | `createLoadingBarService` | 无返回，靠在途计数收尾 | 路由切换、请求进行中 |

宿主默认挂在当前文档的 Portal 根下，也可以用 `target` 指定一个已连接的元素。工厂返回即可接收命令，与宿主何时渲染无关：在组件的挂载回调（Vue 的 `onMounted`、React 的 `useEffect`、自定义元素的 `connectedCallback`）里懒建服务并紧接着发第一条命令，与在模块作用域调用一样成立，不需要等一帧。三个工厂都需要 `document`，服务端直出时要等到客户端再创建。用完调用 `dispose()` 卸载宿主。

## 快速开始

::: code-group

```ts [Vue]
// services.ts：整个应用共用一份
import { createDialogService, createNotificationService } from "@xihan-ui/vue";

export const dialog = createDialogService();
export const toast = createNotificationService({ preset: "toast" });

// 任意位置
const ok = await dialog.confirm({ title: "删除这条记录？", content: "删除后不可恢复。", tone: "danger", okText: "删除" });
if (ok)
  toast.success("已删除");
```

```ts [React]
// services.ts：整个应用共用一份
import { createDialogService, createNotificationService } from "@xihan-ui/react";

export const dialog = createDialogService();
export const toast = createNotificationService({ preset: "toast" });

// 任意位置
const ok = await dialog.confirm({ title: "删除这条记录？", content: "删除后不可恢复。", tone: "danger", okText: "删除" });
if (ok)
  toast.success("已删除");
```

```ts [Web Components]
// services.ts：整个应用共用一份
import { createDialogService, createNotificationService } from "@xihan-ui/web-components/services";

export const dialog = createDialogService();
export const toast = createNotificationService({ preset: "toast" });

// 任意位置
const ok = await dialog.confirm({ title: "删除这条记录？", content: "删除后不可恢复。", tone: "danger", okText: "删除" });
if (ok)
  toast.success("已删除");
```

:::

```vue
<script setup lang="ts">
import type { DialogService } from "@xihan-ui/vue";
import { createDialogService, XhButton } from "@xihan-ui/vue";
import { onBeforeUnmount, ref } from "vue";

let modal: DialogService | undefined;
function use(): DialogService {
  modal ??= createDialogService();
  return modal;
}
onBeforeUnmount(() => modal?.dispose());

const lastAnswer = ref("（还没问过）");

async function remove(): Promise<void> {
  const ok = await use().confirm({
    title: "删除工作区",
    content: "删除后 30 天内还能恢复。",
    tone: "danger",
    okText: "删除",
    onOk: () => new Promise(r => setTimeout(r, 900)),
  });
  lastAnswer.value = ok ? "已删除" : "取消了";
}
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px">
    <XhButton variant="solid" tone="danger" @click="remove()">删除工作区</XhButton>
    <XhButton
      variant="outline"
      @click="use().error({ title: '同步失败', content: '稍后重试。' })"
    >
      error 告知框
    </XhButton>
  </div>
  <span data-demo-output>上次答复：{{ lastAnswer }}</span>
</template>
```

```tsx
import type { DialogService } from "@xihan-ui/react";
import type { ReactNode } from "react";
import { createDialogService, XhButton } from "@xihan-ui/react";
import { useEffect, useRef, useState } from "react";

export default function Demo(): ReactNode {
  const modal = useRef<DialogService>(undefined);
  function use(): DialogService {
    modal.current ??= createDialogService();
    return modal.current;
  }
  useEffect(() => () => modal.current?.dispose(), []);

  const [lastAnswer, setLastAnswer] = useState("（还没问过）");

  async function remove(): Promise<void> {
    const ok = await use().confirm({
      title: "删除工作区",
      content: "删除后 30 天内还能恢复。",
      tone: "danger",
      okText: "删除",
      onOk: () => new Promise(r => setTimeout(r, 900)),
    });
    setLastAnswer(ok ? "已删除" : "取消了");
  }

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
        <XhButton variant="solid" tone="danger" onClick={() => remove()}>删除工作区</XhButton>
        <XhButton
          variant="outline"
          onClick={() => use().error({ title: "同步失败", content: "稍后重试。" })}
        >
          error 告知框
        </XhButton>
      </div>
      <span data-demo-output>{`上次答复：${lastAnswer}`}</span>
    </>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px">
  <xh-button id="dialog-service-remove" variant="solid" tone="danger">
    <button data-xh-part="root">删除工作区</button>
  </xh-button>
  <xh-button id="dialog-service-error" variant="outline">
    <button data-xh-part="root">error 告知框</button>
  </xh-button>
</div>
<span id="dialog-service-answer" data-demo-output>上次答复：（还没问过）</span>

<script type="module">
  import { createDialogService } from "@xihan-ui/web-components/services";

  // 服务自带宿主，建一次，句柄在模块作用域随处可调
  const modal = createDialogService();
  const answer = document.getElementById("dialog-service-answer");

  document.getElementById("dialog-service-remove").addEventListener("click", async () => {
    const ok = await modal.confirm({
      title: "删除工作区",
      content: "删除后 30 天内还能恢复。",
      tone: "danger",
      okText: "删除",
      onOk: () => new Promise(resolve => setTimeout(resolve, 900)),
    });
    answer.textContent = `上次答复：${ok ? "已删除" : "取消了"}`;
  });
  document.getElementById("dialog-service-error").addEventListener("click", () => {
    void modal.error({ title: "同步失败", content: "稍后重试。" });
  });
</script>
```

```vue
<script setup lang="ts">
import type { NotificationService } from "@xihan-ui/vue";
import { createNotificationService, XhButton } from "@xihan-ui/vue";
import { onBeforeUnmount } from "vue";

// 惰性建单例：服务要 document，等到第一次调用（必然在客户端）再建
let toast: NotificationService | undefined;
function use(): NotificationService {
  toast ??= createNotificationService({ preset: "toast" });
  return toast;
}
onBeforeUnmount(() => toast?.dispose());

function save(): void {
  const id = use().loading("保存中");
  setTimeout(() => use().update(id, { loading: false, tone: "success", title: "已保存" }), 900);
}
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 8px">
    <XhButton variant="solid" @click="save()">保存（loading 收尾成 success）</XhButton>
    <XhButton variant="outline" @click="use().success('已发布')">success</XhButton>
    <XhButton variant="outline" @click="use().warning('配额即将用尽')">warning</XhButton>
    <XhButton variant="outline" @click="use().danger('同步失败')">danger</XhButton>
  </div>
</template>
```

```tsx
import type { NotificationService } from "@xihan-ui/react";
import type { ReactNode } from "react";
import { createNotificationService, XhButton } from "@xihan-ui/react";
import { useEffect, useRef } from "react";

export default function Demo(): ReactNode {
  // 惰性建单例：服务要 document，等到第一次调用（必然在客户端）再建
  const toast = useRef<NotificationService | undefined>(undefined);
  function use(): NotificationService {
    toast.current ??= createNotificationService({ preset: "toast" });
    return toast.current;
  }
  useEffect(() => () => toast.current?.dispose(), []);

  function save(): void {
    const id = use().loading("保存中");
    setTimeout(() => use().update(id, { loading: false, tone: "success", title: "已保存" }), 900);
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <XhButton variant="solid" onClick={() => save()}>保存（loading 收尾成 success）</XhButton>
      <XhButton variant="outline" onClick={() => use().success("已发布")}>success</XhButton>
      <XhButton variant="outline" onClick={() => use().warning("配额即将用尽")}>warning</XhButton>
      <XhButton variant="outline" onClick={() => use().danger("同步失败")}>danger</XhButton>
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 8px">
  <xh-button id="notification-service-save" variant="solid">
    <button data-xh-part="root">保存（loading 收尾成 success）</button>
  </xh-button>
  <xh-button id="notification-service-success" variant="outline">
    <button data-xh-part="root">success</button>
  </xh-button>
  <xh-button id="notification-service-warning" variant="outline">
    <button data-xh-part="root">warning</button>
  </xh-button>
  <xh-button id="notification-service-danger" variant="outline">
    <button data-xh-part="root">danger</button>
  </xh-button>
</div>

<script type="module">
  import { createNotificationService } from "@xihan-ui/web-components/services";

  // 服务自带宿主，建一次，句柄在模块作用域随处可调
  const toast = createNotificationService({ preset: "toast" });

  document.getElementById("notification-service-save").addEventListener("click", () => {
    const id = toast.loading("保存中");
    setTimeout(() => toast.update(id, { loading: false, tone: "success", title: "已保存" }), 900);
  });
  document.getElementById("notification-service-success").addEventListener("click", () => toast.success("已发布"));
  document.getElementById("notification-service-warning").addEventListener("click", () => toast.warning("配额即将用尽"));
  document.getElementById("notification-service-danger").addEventListener("click", () => toast.danger("同步失败"));
</script>
```

## 对话框服务

### 创建选项

| 选项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `okText` | 文案 | 配置里 `translations.dialog.ok`，再退英文 `OK` | 确认按钮文案，单次调用写的优先 |
| `cancelText` | 文案 | 配置里 `translations.dialog.cancel`，再退英文 `Cancel` | 取消按钮文案 |
| `actionErrorText` | 文案 | 配置里 `translations.dialog.actionError`，再退英文 `Action failed. Please try again.` | `onOk` 失败时显示在正文里的提示 |
| `config` | 配置源 | 无 | 只有 Vue 与 React 有，见[切换语言](#切换语言) |
| `target` | `HTMLElement` | 在 Portal 根下新建一个 | 宿主容器，必须是当前文档里已连接的元素 |

文案的类型三端不同：Vue 收 `MaybeRefOrGetter<string>`，React 收 `string | (() => string)`，Web Components 收字符串。文案在渲染时才求值，排队中的对话框跨过一次切语言也跟得上。

### 方法

| 方法 | 返回 | 说明 |
| --- | --- | --- |
| `confirm(options)` | `Promise<boolean>` | 确认且 `onOk`（如有）走完后 resolve `true`；取消或 Escape resolve `false` |
| `info` / `success` / `warning` / `error` | `Promise<void>` | 单按钮告知框，没有取消按钮；徽记与确认按钮语气由方法决定，`error` 对应 `danger` 语气 |
| `prompt(options)` | `Promise<T \| null>` | 取值型弹窗：确认后得到那份值的普通对象快照，取消、Escape 或卸载得到 `null` |
| `actionError` | `{ cause } \| null` | 只读，当前请求的动作异常；重试、关闭和切换请求时清空 |
| `setConfig(next)` | — | 更换配置源，只有 Vue 与 React 有 |
| `dispose()` | — | 卸载宿主并移除自建的容器 |

### 确认框的选项

| 字段 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | 必填 | 标题 |
| `content` | 字符串或渲染函数 | 无 | 正文，见[正文内容](#正文内容) |
| `tone` | `Tone` | `brand` | 确认按钮语气，危险操作传 `danger` |
| `badge` | `'info' \| 'success' \| 'warning' \| 'error'` | 不显示 | 标题旁的类型徽记 |
| `okText` / `cancelText` | 文案 | 服务的缺省 | 只管这一次 |
| `onOk` | `() => boolean \| void \| Promise<unknown>` | 无 | 确认时执行，见[异步确认](#异步确认) |
| `onActionError` | `({ cause }) => void \| Promise<void>` | 无 | `onOk` 失败时收到原始原因，适合上报 |

告知框（`info` 等）收同样的字段，只是没有 `tone` 与 `badge`。

### 异步确认

`onOk` 返回 Promise 时，确认按钮进入忙态（文案后加省略号、带加载环），取消按钮与 Escape 暂时失效，对话框不会被关掉。之后按结果走：

| `onOk` 的结果 | 对话框 | 请求 |
| --- | --- | --- |
| 正常结束（返回值不是 `false`） | 关闭 | resolve `true` |
| 返回 `false` 或 resolve `false` | 保持打开，可以再点 | 未结算 |
| 抛错或 Promise 拒绝 | 保持打开，正文下方显示 `actionErrorText`，并调用 `onActionError` | 未结算，用户可以重试或取消 |
| `onActionError` 自己又抛错 | 关闭 | 以这个错误 reject |

```ts
await dialog.confirm({
  title: "发布这个版本？",
  onOk: () => api.publish(id), // 拒绝时对话框不关，用户可以再点确认
  onActionError: ({ cause }) => reportError(cause),
});
```

对话框是 `alertdialog`，点遮罩不会关，必须明确按一下按钮或 Escape。

### 正文内容

`content` 收字符串或渲染函数。字符串放进描述部件，读屏的 `aria-describedby` 指向它；函数则整块渲染在正文位：

::: code-group

```ts [Vue]
import { XhAlertRoot } from "@xihan-ui/vue";
import { h } from "vue";

await dialog.confirm({
  title: "导入这份数据？",
  content: () => h(XhAlertRoot, { tone: "warning" }, () => "已存在的记录会被覆盖"),
});
```

```tsx [React]
import { XhAlertRoot } from "@xihan-ui/react";

await dialog.confirm({
  title: "导入这份数据？",
  content: () => <XhAlertRoot tone="warning">已存在的记录会被覆盖</XhAlertRoot>,
});
```

```ts [Web Components]
await dialog.confirm({
  title: "导入这份数据？",
  content: (body) => {
    const alert = document.createElement("xh-alert");
    alert.setAttribute("tone", "warning");
    alert.textContent = "已存在的记录会被覆盖";
    body.append(alert);
  },
});
```

:::

Vue 与 React 不收裸节点，只收返回节点的函数：服务宿主常驻，忙态切换时整棵重渲染，同一个节点实例被复用时的行为未定义。Web Components 的函数拿到正文节点后自己写入。

### 取值型弹窗

`prompt` 在弹窗里填一个小表单，把值带回来。每次打开按 `initialValue` 浅拷贝出一份可写的值，正文与 `onOk` 拿到的是同一份，调用方给的那份不会被改；确认后返回这份值的浅拷贝。

| 字段 | 说明 |
| --- | --- |
| `initialValue` | 必填，每次打开照它建一份可写的值 |
| `body` | 必填，拼表单的函数，三端签名不同，见下面的代码 |
| `initialFocus` | 打开后落焦的 CSS 选择器；Web Components 不给时落在正文里第一个可聚焦的控件上 |
| `onOk` | `(value) => boolean \| void \| Promise<…>`，返回 `false` 表示校验未通过，弹窗不关 |
| 其余 | `title`、`tone`、`badge`、`okText`、`cancelText`、`onActionError` 同 `confirm` |

::: code-group

```ts [Vue]
import { XhTextFieldRoot } from "@xihan-ui/vue";
import { h } from "vue";

const next = await dialog.prompt({
  title: "改邮箱",
  initialValue: { email: "" },
  // value 是响应式代理，直接写回
  body: value => h(XhTextFieldRoot, {
    "label": "新邮箱",
    "value": value.email,
    "onUpdate:value": (v: string) => (value.email = v),
  }),
  onOk: value => value.email.includes("@"),
});
// next 是 { email } 的普通对象；取消得到 null
```

```tsx [React]
import { XhTextFieldRoot } from "@xihan-ui/react";

const next = await dialog.prompt({
  title: "改邮箱",
  initialValue: { email: "" },
  // set 写回一部分字段并触发重渲
  body: (value, set) => (
    <XhTextFieldRoot label="新邮箱" value={value.email} onValueChange={d => set({ email: d.value })} />
  ),
  onOk: value => value.email.includes("@"),
});
```

```ts [Web Components]
// 表单里用到的元素要先注册，服务只注册它自己用到的那几个
const next = await dialog.prompt({
  title: "改邮箱",
  initialValue: { email: "" },
  // 每次请求只调用一次，忙闲切换不重铺
  body: (body, value) => {
    const field = document.createElement("xh-text-field");
    field.setAttribute("label", "新邮箱");
    field.addEventListener("value-change", (event) => {
      value.email = (event as CustomEvent<{ value: string }>).detail.value;
    });
    body.append(field);
  },
  onOk: value => value.email.includes("@"),
});
```

:::

### 同一时刻只有一个

后续调用排队，顺次弹出，避免多层模态叠加。Promise 在确认或取消那一刻就结算，不等退场；当前这一项的内容与遮罩播完有限的退场动画后，队列才放出下一项，没有动画或减弱动效时不额外等待。

### 失败与卸载

宿主挂不起来（`target` 不在文档里、渲染出错）时服务进入失败态：当前与排队的请求都以那个原因 reject，之后的请求也一样。`dispose()` 之后，当前与排队的请求按取消结算（`confirm` 得 `false`，`prompt` 得 `null`），再发的请求 reject。

## 通知服务

轻提示与通知是同一个服务的两种预设：轻提示是用户刚才那个操作的一句结果，通知卡片是系统或他人主动推送的两层消息。

```ts
// 轻提示：落底部居中、叠成一摞、一句话读完就走
const toast = createNotificationService({ preset: "toast" });
toast.success("已保存");
toast.danger("保存失败，请重试", { duration: 8000 });

// 卡片：落右下、逐条排开，标题加正文两层
const notify = createNotificationService();
notify.info("有新的审批", { description: "张三提交了一份请假单" });
notify.danger("同步失败", { description: "网络中断，稍后自动重试", duration: 0 });
```

### 创建选项

| 缺省值 | `preset: 'card'`（缺省） | `preset: 'toast'` |
| --- | --- | --- |
| `placement` | `bottom-end` | `bottom` |
| `maxVisible`（每个位置） | 5 | 3 |
| `gap` | 16 | 12 |
| `duration` | 5000 | 4000 |
| `stacked` | 不叠 | 叠成一摞，鼠标或焦点进入即展开，整摞计时一并按住 |
| `pauseOnPageIdle` | 关闭 | 开启 |
| 卡片排版 | 两列网格，关闭按钮钉在右上角 | 一行，关闭按钮排在行尾、悬停或聚焦才显现 |

表中前六项都可以在创建时单独改写，卡片排版随预设走。`maxVisible` 给 `Infinity` 即不限；`gap` 是同一摞内的间距（px）；`duration` 是单条没写 `duration` 时的停留毫秒；`pauseOnPageIdle` 是页面切到后台时暂停计时。另外几个选项：

| 选项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `preset` | `'card' \| 'toast'` | `card` | 决定上表的缺省与卡片排版 |
| `placement` | 九宫格位置 | 见上表 | `top-start` / `top` / `top-end` / `middle-start` / `middle` / `middle-end` / `bottom-start` / `bottom` / `bottom-end`，start 与 end 跟随文字方向 |
| `dedupe` | `'id' \| 'content'` | `id` | 重复怎么算，见[重复与优先级](#重复与优先级) |
| `translations` | `{ region, close }` | `Notifications` / `Close` | 堆叠区与关闭按钮的读屏名；Vue 可传 ref 或 getter，React 可传取值函数 |
| `config` | 配置源 | 无 | 只有 Vue 与 React 有 |
| `target` | `HTMLElement` | 在 Portal 根下新建一个 | 宿主容器 |

### 方法

| 方法 | 返回 | 说明 |
| --- | --- | --- |
| `create(options?)` | `string`（id） | 入队；同 id 已存在则就地改写，被合并时返回被并入的那一条的 id |
| `update(id, options)` | — | 改写正在显示的条目 |
| `dismiss(id)` / `dismissAll()` | — | 立即移出队列，不等卡片自己的退场；画面上由替身在原处淡出 |
| `info` / `success` / `warning` / `danger` | `string`（id） | 语气快捷方法，第一个参数是标题，其余写在第二个参数里 |
| `loading(title, options?)` | `string`（id） | 以加载态弹出一条，不自动消失，之后用 `update` 收尾 |
| `promise(input, options)` | `Promise<T>` | 先弹出加载态，落定后就地改写为成功或失败；`input` 可以是 Promise 或返回 Promise 的函数 |
| `pauseAll()` / `resumeAll()` | — | 当前卡片整组暂停计时、再恢复 |
| `setConfig(next)` | — | 更换配置源，只有 Vue 与 React 有 |
| `dispose()` | — | 卸载宿主并移除自建的容器 |

### 单条的选项

| 字段 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 自动生成 | 给了同一个 id 就是改写那一条 |
| `title` / `description` | `string` | 无 | 标题与正文；快捷方法的第一个参数就是标题 |
| `tone` | `'info' \| 'success' \| 'warning' \| 'danger'` | `info` | 行首字形与实时区级别 |
| `loading` | `boolean` | `false` | 事情还没完成：行首换成加载环，且不自动消失 |
| `duration` | `number` | 服务的 `duration` | 停留毫秒，`0` 即常驻 |
| `closable` | `boolean` | `true` | 是否带关闭按钮 |
| `placement` | 九宫格位置 | 服务的 `placement` | 这一条落到另一个位置的另一摞 |
| `actionLabel` / `onAction` | `string` / `() => void` | 无 | 行内动作按钮的文案与行为，见[行内动作](#行内动作) |
| `priority` | `number` | 按语气派生 | 超出上限时先移除低优先级的 |

### 在途到完成

`loading` 与 `update` 是一条完整的链，不连发两条：

```ts
const id = toast.loading("正在上传…");
try {
  await upload(file);
  toast.update(id, { loading: false, tone: "success", title: "上传完成" });
}
catch {
  toast.update(id, { loading: false, tone: "danger", title: "上传失败" });
}
```

同一条链有封装写法，结果与拒绝都原样交回调用方。三段文案落在标题上，成功与失败可以传函数拿到结果再拼；`description` 等其余字段三态共用，`duration` 不收（加载态本来就不消失，落定后按服务的缺省停留）：

```ts
const url = await toast.promise(upload(file), {
  loading: "正在上传…",
  success: result => `上传完成：${result.name}`,
  error: reason => `上传失败：${(reason as Error).message}`,
});

// 传函数时由服务当场调用它
await toast.promise(() => api.sync(), { loading: "同步中…", success: "已同步", error: "同步失败" });
```

### 行内动作

提供 `actionLabel` 才渲染动作按钮，按下的行为写在 `onAction` 中，按下后这一条随即退场：

```ts
toast.info("已删除 3 条记录", { duration: 8000, actionLabel: "撤销", onAction: () => restore() });
```

文案进入队列记录，回调另存在服务里：队列记录只存可以整份替换、序列化、比对的纯数据。

### 重复与优先级

同一句错误连续发出多次时，`dedupe: 'content'` 把语气、标题、正文都相同的合并为一条，并在标题后追加计数：

```ts
const toast = createNotificationService({ preset: "toast", dedupe: "content" });
toast.danger("同步失败");
toast.danger("同步失败"); // 界面上是「同步失败 ×2」
```

超出 `maxVisible` 时，先移除低优先级的条目，同级中移除最旧的，最新那一条一定留下。没写 `priority` 时按语气派生：`danger` 为 2、`warning` 为 1、其余为 0，一条报错不会被随后的几条提示挤掉。

### 落位与关闭

整摞的位置在创建时由 `placement` 定下；单条可以用自己的 `placement` 覆盖，落到另一个位置的另一摞。一次操作的反馈通常不逐条分散，轻提示保持服务的口径即可；消息各有轻重时，逐条决定位置是合理的。

关闭按钮缺省提供，`closable: false` 去掉。`duration: 0` 即常驻不消失，由用户手动关闭：

```ts
toast.danger("导出失败，请重试", { duration: 0 });
```

队列要排在页面结构里（通知中心一栏自行排版）时改用组件形态的[通知](../components/notification)，两者不共享队列。

## 顶部进度条服务

路由守卫与请求拦截器都在组件树之外，需要命令式入口：

```ts
import { createLoadingBarService } from "@xihan-ui/vue";

const bar = createLoadingBarService();

router.beforeEach(() => { bar.start(); });
router.afterEach(() => { bar.finish(); });

http.interceptors.request.use((cfg) => { bar.start(); return cfg; });
http.interceptors.response.use(
  (res) => { bar.finish(); return res; },
  (err) => { bar.error(); return Promise.reject(err); },
);
```

### 创建选项

| 选项 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `tone` | `Tone` | `brand` | 正常收尾的语气 |
| `errorTone` | `Tone` | `danger` | `error()` 收尾的语气，与正常收尾区分开 |
| `height` | `string \| number` | `--xh-stroke-strong`（3px） | 厚度，数字按像素，字符串按任意 CSS 长度 |
| `trickle` | `boolean` | `true` | 不确定进度时自行往前爬，先快后慢，永远到不了满格 |
| `trickleSpeed` | `number` | `200` | 爬升节拍毫秒，`<= 0` 等同于关闭爬升 |
| `startValue` | `number` | `8` | 开始时先跳到的位置 |
| `fadeDuration` | `number` | 退场令牌 | 走满之后的淡出毫秒 |
| `translations` | `{ root }` | `Loading` | 进度条的读屏名；Vue 可传 ref 或 getter，React 可传取值函数 |
| `config` | 配置源 | 无 | 只有 Vue 与 React 有 |
| `target` | `HTMLElement` | 在 Portal 根下新建一个 | 宿主容器 |

### 方法

| 方法 | 说明 |
| --- | --- |
| `start()` | 在途计数 +1；从 0 起跳即开始爬升 |
| `finish()` | 在途计数 −1（下限为 0，多调不会变负）；归零才收起 |
| `error()` | 强制归零并以 `errorTone` 收起 |
| `finishAll()` | 不管剩多少在途一律收起，路由跳走时用 |
| `set(value)` | 切换为确定进度，按值显示，内部爬升停止；再次 `start()` 回到不确定 |
| `setConfig(next)` | 更换配置源，只有 Vue 与 React 有 |
| `dispose()` | 卸载宿主并移除自建的容器 |

在途计数是这层封装的要点。写成布尔开关时，三个并发请求中第一个返回就会收起进度条，其余两个仍在进行：进度条比请求先结束。

## 切换语言

Vue 与 React 的服务自建宿主，接不到组件树里的 `provideXhConfig` 或 `XhConfigProvider`，配置要从服务的 `config` 选项提供，或之后用 `setConfig` 推送。文案的取值顺序是：调用时写的 > 创建服务时写的 > `config.translations.<组件>` > 组件内建的英文。

### Vue 侧

传 ref 或 getter，不传一次性的对象：传对象时文案只在创建服务时求值一次，之后应用切换语言，服务里的按钮与读屏名不随之更新。

```ts
const dialog = createDialogService({
  config: () => ({ locale: app.locale.value, translations: myOverrides[app.locale.value] }),
  okText: () => t("common.ok"),
  cancelText: () => t("common.cancel"),
});

// 没有响应式源时也可以命令式推送
dialog.setConfig({ locale: "en-US" });
```

### React 侧

`config` 可以传常量或取值函数，取值函数在宿主每次渲染时重新读取。应用切换语言时用 `setConfig` 推送新的一份，正在显示的内容随之重渲染：

```ts
import { createDialogService } from "@xihan-ui/react";
import { enUS, zhCN } from "@xihan-ui/react/locale";

const dialog = createDialogService({ config: zhCN });

// 应用切换语言后推送
dialog.setConfig(enUS);
```

## Web Components 侧

同样三个工厂，从 `@xihan-ui/web-components/services` 取，句柄的方法与 Vue 侧同名同形，只是没有 `setConfig`：

```ts
import { createNotificationService } from "@xihan-ui/web-components/services";

const toast = createNotificationService({ preset: "toast", placement: "top" });
toast.success("已保存");
```

服务自行生成真实的自定义元素与角色节点（`<xh-notification>` 与 `<xh-notification-item>`、`<xh-dialog>`、`<xh-loading-bar>`），得到的仍是一棵可查询、可选中的 DOM；用到的元素在服务创建时按需注册，不必先 `import '@xihan-ui/web-components/define'`。要提前注册这几个元素，调同一入口导出的 `defineFeedbackElements()`。

与 Vue 侧的不同都来自这一侧的身份：

- 没有 `config` 入参，也没有 `setConfig`。全局配置沿 DOM 祖先链解析，服务的宿主容器挂在文档里，语言、尺寸、浮层落点由 `setXhConfig` 与外层 `<xh-config>` 决定；给了 `target` 时就按 `target` 所在位置取。
- 文案选项只收字符串。
- 对话框的正文渲染函数接收节点：`content: (body) => { … }` 拿到正文节点后自行写入；`prompt` 的 `body` 拿到表单容器与那份可写的值：`body: (body, value) => { … }`，输入变了就写回 `value`，它每次请求只调用一次。

## 不适合使用服务的场景

- 确认可撤销的操作：直接执行，然后发一条带撤销按钮的轻提示。事前确认对用户是额外的一道关卡，撤销才是有效的兜底。
- 提示内容较长或需要用户处理：轻提示会自行消失，用[警告提示](../components/alert)常驻，或用通知的卡片预设分标题与正文两层、`duration: 0` 常驻。
- 对话框里要放复杂表单：用组件形态的[对话框](../components/dialog)。`prompt` 适合一两个字段，服务档只提供标题、正文与按钮行。

## 进阶与大型项目建议

- **每种服务各建一个**（通知的每种预设各一个），在应用启动处建好，全局共用。每个页面各建一个会产生多个宿主容器，多组提示互相遮盖，排队的对话框也排不到一起。
- **配置与组件树用同一个来源**。服务接不到组件树里的配置，把 `provideXhConfig` / `XhConfigProvider` 用的那份（或同一个 getter）同样交给服务的 `config`，见[全局配置](./config)。
- **服务端直出**。工厂需要 `document`，在服务端调用会抛错；放在客户端入口里建，或在第一次用到时懒建。
- **测试**。服务的宿主挂在真实 DOM 里，测试照常按角色与文本查询（对话框的角色是 `alertdialog`）；每个用例结束调 `dispose()`，不让上一个用例的宿主留在文档里。
- **挂载失败不会拖垮调用方**。Vue 与 React 的通知、进度条宿主挂不起来时发一条诊断、服务退化成空操作，路由守卫与拦截器不会因此抛错；常见原因是同一份组件模块被加载成了两份。

## 扩展与二次开发

**按业务语义再包一层**。把常用的确认、提示收成业务函数，页面里只写意图：

```ts
import { dialog, toast } from "./services";

export function confirmDelete(name: string, run: () => Promise<unknown>): Promise<boolean> {
  return dialog.confirm({
    title: `删除「${name}」？`,
    content: "删除后不可恢复。",
    tone: "danger",
    okText: "删除",
    onOk: run,
    onActionError: ({ cause }) => reportError(cause),
  });
}

export async function withToast<T>(task: Promise<T>, label: string): Promise<T> {
  return toast.promise(task, { loading: `${label}…`, success: `${label}完成`, error: `${label}失败` });
}
```

包装句柄时逐个转发方法，不要用对象展开复制整个服务：`actionError` 是 getter，展开得到的是那一刻的值，之后不再更新。

**加声音**。`@xihan-ui/<适配器>/sound` 的 `withNotificationSound` 与 `withDialogSound` 给服务套一层，按语气播放对应的提示音，见[声音层](../guide/sound)。

**自己画宿主**。三种服务的控制器在 `@xihan-ui/headless` 里公开：`createDialogServiceController` 与 `dialogServiceCommands`、`createNotificationServiceController` 与 `notificationServiceCommands`、`createLoadingBarServiceController`。要把服务画进自己的外壳（比如设计器里的状态栏）时，拿控制器管状态、自己渲染，命令面与三端的服务保持一致。

## 常见问题

**确认后 `confirm` 一直没有返回。** 检查 `onOk`：返回 `false` 或一直 pending 时对话框不关、Promise 不结算；抛错时也不结算，等用户重试或取消。

**服务里的按钮还是英文。** Vue 与 React 的服务要单独给 `config`；Web Components 的服务看宿主所在位置的 `setXhConfig` 与 `<xh-config>`。

**一条提示被别的挤掉了。** 每个位置最多 `maxVisible` 条，先挤低优先级、同级里最旧的。重要的消息给更高的 `priority`，或改到另一个 `placement`。

**进度条一直不收。** `start()` 与 `finish()` 没有配对，在途计数没归零；路由跳走时用 `finishAll()` 兜底。

## 延伸阅读

- [对话框](../components/dialog)、[通知](../components/notification)、[加载条](../components/loading-bar)：服务渲染的就是这几个组件
- [全局配置](./config)：服务的文案与语言从哪里来
- [声音层](../guide/sound)：给服务配提示音
