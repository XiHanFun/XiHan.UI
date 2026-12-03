# React

React 是一个用组件构建用户界面的 JavaScript 库：组件是返回 JSX 的函数，界面是状态的函数，状态一变就重新渲染。本页先讲 React 自己的几个核心概念，再看 `@xihan-ui/react` 怎样按 React 的习惯交出组件。

## React 是什么

| 概念 | 一句话 | 官方文档 |
| --- | --- | --- |
| 组件 | 一个返回 JSX 的函数，名字大写开头；界面由组件一层层组合出来 | [你的第一个组件](https://zh-hans.react.dev/learn/your-first-component) |
| props | 父组件传给子组件的参数，对子组件只读 | [将 Props 传递给组件](https://zh-hans.react.dev/learn/passing-props-to-a-component) |
| state | 组件自己记住的数据，用 `useState` 声明；调用 setter 会让组件重新渲染 | [State：组件的记忆](https://zh-hans.react.dev/learn/state-a-components-memory) |
| Hook | 以 `use` 开头、只能在组件顶层调用的函数，用来接入 state、副作用、上下文等能力；自己也能把逻辑封装成 Hook | [内置 Hook](https://zh-hans.react.dev/reference/react/hooks) |
| 受控与非受控 | 值由父组件经 props 决定的是受控组件；值由组件自己保存、父组件只给初值的是非受控组件 | [在组件间共享状态](https://zh-hans.react.dev/learn/sharing-state-between-components) |
| 函数式 children | `children` 写成一个函数，组件调用它并把内部数据作为参数交出来 | — |
| ref | 不触发渲染的引用，最常见的用途是拿到 DOM 节点 | [使用 ref 操作 DOM](https://zh-hans.react.dev/learn/manipulating-the-dom-with-refs) |
| 服务端组件 | 只在服务端（或构建时）运行的组件；用到 state、事件、浏览器 API 的模块标上 `'use client'`，成为客户端边界 | [服务器组件](https://zh-hans.react.dev/reference/rsc/server-components)、[`'use client'`](https://zh-hans.react.dev/reference/rsc/use-client) |

最小的有状态组件：

```tsx
import { useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      {`点了 ${count} 次`}
    </button>
  );
}
```

受控与非受控是 React 里最常打交道的一组概念。原生输入框就能看出区别：

::: code-group

```tsx [受控]
import { useState } from "react";

export function NameInput() {
  const [name, setName] = useState("");
  // 值由 state 决定，每次输入都要经 setName 写回
  return <input value={name} onChange={e => setName(e.target.value)} />;
}
```

```tsx [非受控]
export function NameInput() {
  // 只给初值，之后的值由输入框自己保存
  return <input defaultValue="张三" />;
}
```

:::

## 解决什么问题

React 把「界面是状态的函数」做成了编程模型：你描述某个状态下界面长什么样，状态变化时由 React 计算出要改哪些 DOM。组件就是普通函数，复用逻辑用 Hook，组合界面用 JSX，几乎不需要另学一门模板语言。数据从上往下单向流动，状态放在哪一层、由谁改，都写在代码里看得见。

## 优缺点

| 优点 | 代价 |
| --- | --- |
| 组件就是函数、JSX 就是 JavaScript，条件、循环、组合都用语言本身的写法 | 每次状态变化整个组件函数重新执行，复杂页面要用 `memo`、`useMemo` 等手段控制重渲染范围 |
| Hook 让有状态逻辑可以像普通函数一样抽出、组合、复用 | Hook 有调用规则（只在顶层、顺序固定），闭包里读到旧值是常见的坑 |
| 生态大，路由、数据请求、服务端渲染框架选择多 | 选择多也意味着要自己做技术选型；官方只管视图这一层 |
| 服务端组件把一部分渲染挪到服务端，客户端少下发代码 | 服务端与客户端的边界（`'use client'`、可序列化的 props）需要专门理解 |

## 适用场景

- 团队熟悉 JavaScript / TypeScript，偏好「一切都是代码」的写法。
- 需要 Next.js 这类框架的服务端组件、流式渲染与路由能力；渲染方式的取舍见[客户端渲染与服务端渲染](/concepts/rendering)。
- 大型前端团队：组件即函数，类型、测试、重构工具都直接适用。

## 本库怎么落地

`@xihan-ui/react` 是无头内核的 React 外壳：状态机、键盘、ARIA 都在[无头内核](/concepts/headless)里，React 适配器把状态机接进 React 的渲染，再按 React 的习惯交出组件与 Hook。

它的 peer 依赖是 `react` 与 `react-dom`，**只支持 React 19**：状态机要求宿主提交完一帧、DOM 落定之后再运行回调，这条契约建立在 React 19 的 `flushSync` 与 `useSyncExternalStore` 行为之上。

### 命名

每个部件一个组件，名字是 `Xh` + 组件名 + 部件名，只有一个部件的组件不带后缀，与 Vue 侧同名；props 类型叫 `Xh<组件名>Props`：

```tsx
import { XhDialogContent, XhDialogRoot, XhDialogTitle, XhDialogTrigger } from "@xihan-ui/react";
```

没有必须包在外面的 Provider，按名称导入就能用。

### 受控与非受控：`onXxxChange` 收明细对象

React 里习惯的受控写法照常成立：传值就受控，只传 `default*` 就非受控。变更回调叫 `on<值名>Change`，参数是一个**明细对象**而不是裸值，比如 `{ checked }`、`{ open }`、`{ value }`：

```tsx
import { XhSwitch } from "@xihan-ui/react";
import { useState } from "react";

export function Settings() {
  const [wifi, setWifi] = useState(true);
  return (
    <>
      {/* 受控：自己保存 checked，回调里写回 */}
      <XhSwitch checked={wifi} onCheckedChange={({ checked }) => setWifi(checked)}>Wi-Fi</XhSwitch>

      {/* 非受控：只给初值，回调只是通知 */}
      <XhSwitch defaultChecked={false} onCheckedChange={details => console.log(details.checked)}>蓝牙</XhSwitch>
    </>
  );
}
```

受控时组件不会自己改值：点击只经回调发出意图，等你把新值写回 props，状态机才转移。

<ConceptReactControlledFlowDiagram caption="同一次点击：非受控时状态机自己转移，回调只是通知；受控时只发意图，等宿主写回 open 后由 watch 派发 CONTROLLED.OPEN" />

明细对象的好处是能带上额外信息而不改签名：浮层收起时的 `onOpenChange` 还会带 `reason`，说明是 Escape、点了外面还是关闭钮。`default*` 只在首次渲染时读取，要换初值就换 `key`。

### 函数式 children：拿到 `setOpen`

带载荷的插槽在 React 里写成函数式 children。对话框根组件把 `open` 与 `setOpen` 交给你：

```tsx
import {
  XhButton,
  XhDialogContent,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

export function DeleteButton() {
  return (
    <XhDialogRoot>
      {({ setOpen }) => (
        <>
          <XhDialogTrigger>删除</XhDialogTrigger>
          <XhDialogContent>
            <XhDialogTitle>确认删除？</XhDialogTitle>
            <XhButton onClick={() => setOpen(false)}>取消</XhButton>
          </XhDialogContent>
        </>
      )}
    </XhDialogRoot>
  );
}
```

children 的类型是 `SlotChildren<P>`：传节点也行，传函数才拿得到载荷。每个组件的载荷类型都导出，如 `DialogRootSlotProps`、`SelectRootSlotProps`。

### Hook：`useXxx` 返回 `api`

多数带状态机的组件另有一个 Hook（`useSwitch`、`useDialog`、`useAccordion` 等），返回 `{ api, service }`。`api` 是 `connect` 的产物，每次渲染重新求值，标签由你自己写：

```tsx
import { useSwitch } from "@xihan-ui/react";

export function PowerSaving() {
  const { api } = useSwitch({
    defaultChecked: true,
    onCheckedChange: details => console.log(details.checked),
  });
  return (
    <button {...api.getRootProps()} aria-label="省电模式">
      <span {...api.getThumbProps()} />
    </button>
  );
}
```

`getRootProps()` 带着挂载类 `className="xh-scope-switch"`、`data-scope`、`data-part`、`role="switch"`、`aria-checked` 与事件处理器，所以这颗自己写的 `<button>` 照样有键盘、读屏语义与默认皮肤。要加自己的类名时与它拼接，不要在展开之后另写 `className` 整个覆盖：覆盖会丢掉挂载类，默认皮肤随之失效，写法见[二次开发 · 新组件或新元素](/practice/extending#新组件或新元素)。

### 全局配置：`XhConfigProvider`

语言、尺寸档、浮层落点、组件级缺省值经 `XhConfigProvider` 一次给齐，嵌套的 Provider 按键合并、内层胜出：

```tsx
import { XhConfigProvider } from "@xihan-ui/react";
import { zhCN } from "@xihan-ui/react/locale";

export function AppShell({ children }: { children: React.ReactNode }) {
  return <XhConfigProvider config={zhCN}>{children}</XhConfigProvider>;
}
```

字段与优先级见[全局配置](/runtime/config)。

### 服务端组件与 `'use client'`

产物里用到客户端能力的模块（组件、Hook、Provider、命令式服务）都带 `'use client'`。Next.js App Router 的服务端组件可以直接导入组件并渲染，只要传的 props 可序列化：

```tsx
// app/page.tsx（服务端组件）
import { XhButton } from "@xihan-ui/react";

export default function Page() {
  return <XhButton type="submit">提交</XhButton>;
}
```

事件回调、`ref` 与函数式 children 不能从服务端组件传，要写在自己的客户端组件里。语言包含函数式文案，所以 `XhConfigProvider` 也放进一个标了 `'use client'` 的组件，再由布局引用，完整写法见 [React 适配器 · React Server Components](/adapters/react#react-server-components) 与[项目实践 · 服务端渲染](/practice/ssr)。

### ref 与 `asChild`

React 19 里 `ref` 是普通 prop：部件的 props 类型里带着它，传进去就落在部件渲染的 DOM 节点上。要把部件的行为接到自己的组件上，传 `asChild` 并给一个子元素：

```tsx
<XhDialogTrigger asChild>
  <MyButton>打开</MyButton>
</XhDialogTrigger>;
```

### 包一层：项目自己的组件

把固定用法收成项目组件时，props 类型从 `Xh<组件名>Props` 里挑。下面的删除确认不写 children，对话框按标准结构铺出标题、说明与两颗钮；`onConfirm` 返回 Promise 时，面板等它兑现才收起：

```tsx
import type { XhDialogRootProps } from "@xihan-ui/react";
import { XhDialogRoot } from "@xihan-ui/react";

interface ConfirmDeleteProps extends Pick<XhDialogRootProps, "open" | "onOpenChange"> {
  name: string;
  remove: () => Promise<void>;
}

export function ConfirmDelete({ name, remove, ...rest }: ConfirmDeleteProps) {
  return (
    <XhDialogRoot
      {...rest}
      role="alertdialog"
      title={`删除「${name}」？`}
      description="删除后不可恢复。"
      confirmText="删除"
      onConfirm={remove}
    />
  );
}
```

更多扩展方式见[项目实践 · 二次开发](/practice/extending)。

## 怎么取舍

| 写法 | 适合 | 代价 |
| --- | --- | --- |
| 现成部件组件 | 绝大多数场景 | 标签由组件决定；要换成自己的组件用 `asChild` |
| 不写 children，走标准结构（`collection`、`title` 等 props） | 结构固定的控件、列表、对话框 | 细节交给组件，改细节要换回手写部件 |
| Hook `useXxx` 自己写标签 | 结构差别很大，或要嵌进已有的设计外壳 | `id` 关联、Portal、焦点都要自己接 |
| 在服务端组件里直接渲染 | 静态内容多、交互少的页面 | 只能传可序列化的 props |
| 包进自己的客户端组件 | 需要回调、ref、函数式 children | 多一层组件，客户端包体随之增加 |

选择建议：先用现成组件，受控只在确实需要从外部驱动时才用（表单联动、URL 同步、撤销重做）；交互只是局部开合的，非受控更省事。Next.js 项目把带回调的部分收进少数几个客户端组件，页面主体留在服务端组件里。

## 常见误区

- **把回调写成 `onCheckedChange={setWifi}`。** 参数是明细对象 `{ checked }`，直接交给 setter 会把整个对象存进 state，要写成 `({ checked }) => setWifi(checked)`。
- **受控了却不写回。** 传了 `open` 就必须在 `onOpenChange` 里更新它，否则点了没反应。
- **在服务端组件里传回调或 ref。** 函数不可序列化，构建时就会报错；把这一段移进标了 `'use client'` 的组件。
- **每次渲染新建一份配置对象。** <code v-pre>&lt;XhConfigProvider config={{ size: "sm" }}&gt;</code> 每次渲染都给出新对象，合并结果随之更新，子树跟着重渲；配置里带 `visualEnvironment` 时，视觉环境控制器也会每次渲染重建一次。把配置提到模块顶层或用 `useMemo` 固定下来。
- **用 React 18 安装。** peer 依赖的下限是 React 19，低版本无法满足状态机运行时的时序契约。

## 延伸阅读

- [React 官方文档 · 快速入门](https://zh-hans.react.dev/learn)
- [React 官方文档 · React 哲学](https://zh-hans.react.dev/learn/thinking-in-react)
- [React 官方文档 · 使用自定义 Hook 复用逻辑](https://zh-hans.react.dev/learn/reusing-logic-with-custom-hooks)
- [React 官方文档 · useSyncExternalStore](https://zh-hans.react.dev/reference/react/useSyncExternalStore)
- [React 官方文档 · flushSync](https://zh-hans.react.dev/reference/react-dom/flushSync)
- [维基百科 · React](https://zh.wikipedia.org/wiki/React)
- 本站：[React 适配器](/adapters/react)、[三端怎么选](/concepts/choosing-adapter)、[状态机](/concepts/state-machine)
