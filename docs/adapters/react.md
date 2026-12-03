# React 适配器

`@xihan-ui/react` 是无头内核的 React 外壳：函数组件加显式 props 类型，状态机经 `useSyncExternalStore` 接进 React 的渲染，变更是普通回调。覆盖的组件与 Vue 侧相同。三端共用的约定（同一份行为、命名、受控与非受控、asChild、全局配置、子入口、服务端渲染）见[三端共同约定](./)，本页只写 React 的接法与独有部分。React 本身的概念见[概念 · React](/concepts/react)。

## 依赖

`react` 与 `react-dom` 是 peer 依赖，下限 19，只支持 React 19。几条基础都来自这一版：状态机要求宿主提交完当前帧、DOM 落定之后再运行回调，这条契约建立在 [`useSyncExternalStore`](https://zh-hans.react.dev/reference/react/useSyncExternalStore) 与 [`flushSync`](https://zh-hans.react.dev/reference/react-dom/flushSync) 的行为上；`ref` 是普通 prop，回调式 ref 可以返回清理函数。`@xihan-ui/backgrounds`、`@xihan-ui/sound` 与 `@xihan-ui/code-highlight` 是可选 peer，不使用背景效果、音效与代码着色时不需要安装。

## 快速开始

入口处引一次皮肤，组件按名称导入，没有必须安装的 provider：

```tsx
// main.tsx
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@xihan-ui/styles";

createRoot(document.getElementById("root")!).render(<App />);
```

```tsx
// App.tsx
import { XhDialogRoot } from "@xihan-ui/react";

export function App() {
  return <XhDialogRoot trigger="打开" title="确认操作" description="这条操作不可撤销。" />;
}
```

对话框有标准结构：不给 children 时按 `trigger`、`title`、`description` 生成触发钮、面板与页脚。完整的接入步骤见[安装与接入 · React](../installation#react)。

## 引入与注册

每个部件一个组件，命名与 Vue 侧相同，见[三端共同约定 · 部件命名](./#部件命名)：

```tsx
import { XhDialogContent, XhDialogRoot, XhDialogTitle, XhDialogTrigger } from "@xihan-ui/react";
```

按名称导入即可，包声明了 `sideEffects: false`，没用到的组件由打包器移除。

## 受控与非受控

变更回调是普通的 React 回调，没有第二套事件；规则见[三端共同约定 · 受控与非受控](./#受控与非受控)。

受控：传 `open`，在回调里写回。不写回，对话框就停在原状态：

```tsx
const [open, setOpen] = useState(false);

<XhDialogRoot open={open} onOpenChange={({ open }) => setOpen(open)} />;
```

非受控：只给初值，状态由组件自己持有：

```tsx
<XhDialogRoot defaultOpen />;
```

`default*` 只在首次渲染时读取，之后再改不影响当前值；要换初值就换 `key`。回调里拿到的是明细对象，解构出需要的字段即可。受控属性每次渲染都读，不用把回调包进 `useCallback` 也能正确工作。

## 带载荷的插槽：函数式 children

Vue 的作用域插槽在 React 里写成函数式 children：派生值由这一层计算，作者通过函数参数接收。

```tsx
<XhSelectRoot value={value} onValueChange={({ value }) => setValue(value)}>
  {({ displayText }) => displayText || "请选择"}
</XhSelectRoot>;
```

类型是 `SlotChildren<P>`：传节点也可以，传函数才能获得载荷。每个组件的载荷类型（如 `SelectRootSlotProps`、`DialogRootSlotProps`）都一并导出。

Vue 的具名插槽在 React 里是同名的 `ReactNode` prop：对话框的 `trigger`、`title`、`description`、`body`、`footer` 各接管标准结构的一段，其余照常生成。

```tsx
<XhDialogRoot
  trigger="删除"
  title="删除这条记录？"
  body={<p>删除后可在回收站找回。</p>}
  onConfirm={() => removeRecord(id)}
/>;
```

`onConfirm` 返回 Promise 时面板等它兑现才收起，确定钮转圈；拒绝时留在原地并经 `onConfirmError` 报告。

## ref

React 19 里 `ref` 是普通 prop。渲染元素的部件的 props 类型并入了对应元素的原生属性（`ComponentPropsWithRef<'button'>` 之类），`ref` 拿到的就是那个 DOM 节点：

```tsx
const triggerRef = useRef<HTMLButtonElement>(null);

<XhDialogTrigger ref={triggerRef}>打开</XhDialogTrigger>;
```

部件内部也要拿这个节点，两边的 ref 会合并：你的 ref 与组件自己的都收到节点，回调式 ref 返回的清理函数原样保留。根组件（如 `XhDialogRoot`）本身不渲染元素，不接 `ref`。

## 组合式函数与上下文

不使用现成结构时直接获取 `api`：

```tsx
const { api, service } = useDialog({ open, onOpenChange });
```

`api` 每次渲染重新求值，随状态机状态变化；成员见 [connect 与属性产出](../guide/connect)。上下文类型（如 `DialogContext`）也导出，便于向下透传 `api` 时标注类型。

自行编写的部件放进现成组件时，用读钩子取所在组件的上下文，如 `useDialogContext()`；每个部件的上下文都有对应的读钩子，名字与 Vue 一一对应，只在对应部件之内取得到。上下文只由库内部件提供，Provider 不导出。

## asChild

要把部件的行为落到自己的组件上，传 `asChild` 并提供单个子元素：

```tsx
<XhDialogTrigger asChild>
  <MyButton>打开</MyButton>
</XhDialogTrigger>;
```

子元素与事件取消的规则见[三端共同约定 · asChild 与事件取消](./#aschild-与事件取消)。`MyButton` 要把收到的 props（含 `ref`）展开到它渲染的元素上，部件的属性与监听才落得到 DOM。

子元素是组件时缺省视作自带解剖（比如它本身就包着 `XhButton`）：部件只往上合 `aria-*`、处理器与 `ref` 这些接线属性，不改它的 `data-scope` / `data-part`；子元素是原生标签时整套属性都落上去。同名处理器作者的先跑，部件的后跑。

## 全局配置

`XhConfigProvider` 包住一棵子树，嵌套的 Provider 逐键合并，内层胜出：

```tsx
import type { ReactNode } from "react";
import { XhConfigProvider } from "@xihan-ui/react";
import { zhCN } from "@xihan-ui/react/locale";

export function Providers({ children }: { children: ReactNode }) {
  return <XhConfigProvider config={zhCN}>{children}</XhConfigProvider>;
}
```

`config` 要保持引用稳定：放在组件外，或用 `useMemo` 按依赖算。`useXhConfig()` 读当前作用域合并后的配置；`withXhConfig(component, props)` 把配置并进自写组件的 props。字段见[全局配置](../runtime/config)。

## 子入口一览

| 子入口 | 内容 |
| --- | --- |
| `@xihan-ui/react/behavior` | 滚动锁、悬停意图、滚动观察、贴底、连续输入检索与当前断点的 hook，自建浮层时才需要，见[行为原语](../guide/behavior#在-vue-react-中使用) |
| `@xihan-ui/react/backgrounds` | `XhBackground` 组件与 `useBackground` hook，不引入就不会把 WebGL 引擎打进包，见[背景层](../guide/backgrounds#在-react-里用) |
| `@xihan-ui/react/sound` | `withNotificationSound` / `withDialogSound` 给命令式服务配声，`useSoundOnPress` 给单个元素配声，见[声音层](../guide/sound#在-react-中使用) |
| `@xihan-ui/react/locale` | 内建语言包，见[国际化](../guide/i18n#内建语言包) |

## 服务端渲染

共同的几条见[三端共同约定 · 服务端渲染](./#服务端渲染)；整套方案见[实践 · 服务端渲染](/practice/ssr)。

### 注意事项

- 组件 id 取自 React 的 [`useId`](https://zh-hans.react.dev/reference/react/useId)，服务端与客户端一致。
- 浮层经 Portal 搬到落点：服务端就地输出，挂载后再搬过去。
- 命令式服务需要 `document`，在服务端调用会抛错；放进 `useEffect` 或只在客户端执行的模块里创建。
- 服务端不读媒体查询，视觉环境按基线输出；视觉环境属性建议由服务端直接渲染到 `<html>` 上，见[安装与接入 · 服务端渲染](../installation#服务端渲染)。

### React Server Components

用到客户端能力的模块（组件、hook、全局配置的 Provider、命令式服务）在产物里带 [`'use client'`](https://zh-hans.react.dev/reference/rsc/use-client)，Next.js App Router 的服务端组件可以直接从 `@xihan-ui/react` 导入组件并渲染，props 可序列化即可：

```tsx
// app/page.tsx（服务端组件）
import { XhButton } from "@xihan-ui/react";

export default function Page() {
  return <XhButton type="submit">提交</XhButton>;
}
```

<AdapterReactServerBoundaryDiagram caption="服务端组件只能给库组件传可序列化的 props；回调、ref、函数式 children 与全局配置的 Provider 都写在客户端边界之内" />

从服务端组件传给组件的 props 必须可序列化，事件回调、`ref` 与函数式 children 只能写在客户端组件里。语言包同样含函数式文案（如 `deleteItem: label => …`），所以全局配置的 Provider 放进自己的客户端组件，再由布局引用：

```tsx
// app/providers.tsx
"use client";
import { XhConfigProvider } from "@xihan-ui/react";
import { zhCN } from "@xihan-ui/react/locale";

export function Providers({ children }: { children: React.ReactNode }) {
  return <XhConfigProvider config={zhCN}>{children}</XhConfigProvider>;
}
```

```tsx
// app/layout.tsx（服务端组件）
import { Providers } from "./providers";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

语言包（`@xihan-ui/react/locale`）与 `mergeXhConfig` 不带指令，服务端代码里也能读取和调用。哪些模块带指令由构建时的同一份判定决定。

## 包一层自己的组件

只想统一外观或开关时用全局配置的 `defaults`，不必包组件。要给业务加语义时，用导出的 `Xh<组件名>Props` 标注 props，把调用处写的东西原样展开下去：

```tsx
import type { XhButtonProps } from "@xihan-ui/react";
import { XhButton } from "@xihan-ui/react";

// 调用处写了同名属性时以调用处为准；ref 是普通 prop，随展开一起转下去
export function DangerButton(props: XhButtonProps) {
  return <XhButton tone="danger" variant="solid" {...props} />;
}
```

选中值随类型收窄的根组件带类型参数，包装组件跟着声明同一个参数：

```tsx
import type { XhSelectRootProps } from "@xihan-ui/react";
import { XhSelectRoot } from "@xihan-ui/react";

export function CompactSelect<V = string>(props: XhSelectRootProps<V>) {
  return <XhSelectRoot<V> size="sm" {...props} />;
}
```

几点要领：

- 展开 `{...props}` 放在固定值之后，调用处能覆盖；要强制某个值就放在展开之后。
- 包装组件夹在库组件之间不影响上下文，库内部件照常取到所在组件的 `api`。
- 函数式 children 原样转下去即可，类型已经在 `Xh<组件名>Props` 里。

目录与分层的整体建议见[实践 · 大型项目的组织](/practice/large-project)，二开路线见[实践 · 二次开发](/practice/extending)。

## 本端独有

### 状态机怎样接进 React 的渲染

<AdapterReactCommitDiagram caption="一圈渲染：读版本号渲染，React 提交 DOM，布局副作用里跑 flush 回调与依赖比对；cell 一变版本号自增，触发下一次渲染" />

React 的 props 变化不经过任何可订阅的源，它只是下一次渲染的入参，所以依赖追踪是拉式的：每次提交后逐项比对。状态机要求的「DOM 落定后再跑」的回调，先等下一次提交来收，提交没接上时由微任务兜底、用 `flushSync` 逼出提交。细节见[状态机运行时 · 适配器里的运行时](../guide/machine#适配器里的运行时)。

### 配置经代理传给部件

`XhConfigProvider` 的配置经代理提供给部件 props：作者未传的属性从配置中取，传了的以作者为准。代理实现了 `ownKeys` 与 `getOwnPropertyDescriptor`：`{ ...props }` 展开在 React 中很常见，只有 `get` 陷阱的代理一经展开就退化为空对象，配置默认值会静默消失。

### 部分处理器挂为原生监听器

`connect` 按 DOM 语义编写，有两类处理器无法通过 React 的合成事件层：

- `pointerenter` / `pointerleave` 不冒泡。React 的同名合成事件由 `pointerover` / `pointerout` 合成，直接派发到节点上的事件无法到达。
- `stopImmediatePropagation()` 在 `SyntheticEvent` 上不存在，调用会抛错。载入态的按钮依靠它拦截同节点上作者的处理器。

这类 props 由适配器从 React props 里摘出来，改为真实的 DOM 监听器装到节点上，行为与另外两个适配器一致。作者写在组件上的 `onXxx` 不动，仍走 React 合成事件。

`onFocusIn` / `onFocusOut` 不在其列：它们经 `reactNormalize` 归到 React 的 `onFocus` / `onBlur`，这两个合成事件挂的正是冒泡的 `focusin` / `focusout`。

### 命令式服务

对话框、通知、顶部进度条三个服务从组件树之外调用，自带宿主树；轻提示是通知服务的 `preset: "toast"`：

```ts
import { createNotificationService } from "@xihan-ui/react";

const toast = createNotificationService({ preset: "toast" });
toast.success("已保存");
```

行为与命令面见[命令式服务](../runtime/services)。React 侧有一处实现差别：`createRoot().render()` 是排队的，而 Vue 的 `app.mount()` 同步完成，因此首帧提交由 `flushSync` 包裹：服务创建后紧接着发出的命令（拦截器中常见）不会因为宿主尚未渲染而丢失。

宿主树在组件树之外，无法接入组件树中的 `XhConfigProvider`。需要与应用同语言时，通过 `config` 选项提供，或之后用 `setConfig` 更新。

## 相关

- [三端共同约定](./)
- [组件参考](../components/)：全部组件与部件
- [connect 与属性产出](../guide/connect)
- [全局配置](../runtime/config)
