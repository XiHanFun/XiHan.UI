# 架构总览

XiHan.UI 是一个 pnpm + turbo 的 monorepo（多个包放在同一个仓库里统一构建，概念见[概念 · npm、pnpm 与 monorepo](/concepts/package-manager)）。它的组织方式服务于一个目标：让组件的行为独立于渲染它的框架存在。

本页按「一个组件落在哪几处 → 包怎么分层 → 一次交互经过哪些层 → 仓库目录与技术选型」的顺序讲。只想装包用的读者看完前两节即可；要扩展或参与开发的读者建议读完。

## 一个组件的五份产物

以对话框为例，`dialog` 这个组件在仓库里落成五处（路径相对 `ui/`）：

| 产物 | 位置 | 内容 |
| --- | --- | --- |
| 无头内核 | `packages/engine/headless/src/dialog/` | 解剖（`dialog.anatomy.ts`）、状态机（`.machine.ts`）、键盘规格表（`.keyboard.ts`）、`connect`（`.connect.ts`）、标准结构（`.structure.ts`）、类型与元信息 |
| Vue 组件 | `packages/adapters/vue/src/components/dialog/` | `XhDialogRoot` 等一组 `defineComponent`，以及组合式函数 `useDialog` |
| React 组件 | `packages/adapters/react/src/components/dialog/` | `XhDialogRoot` 等函数组件与 hook `useDialog` |
| 自定义元素 | `packages/adapters/web-components/src/elements/dialog.ts` | `<xh-dialog>`，Light DOM 行为宿主 |
| 皮肤 | `packages/design/styles/css/dialog.css` | 纯 CSS，按 `data-*` 选中；发布为 `@xihan-ui/styles/dialog.css` |

组件行为由无头内核定义；三个适配器分别将属性与事件接到 Vue、React 和作者的 DOM，皮肤决定这些状态的外观。不需要状态的展示组件（分隔线、卡片、栅格等）没有 `.machine.ts`，其余几份照样齐全。

## 分层与依赖矩阵

层级越低越基础，只能向下依赖。拓扑写在 `tooling/eslint-config/src/layers.json`，由 dependency-cruiser 在 `pnpm boundaries` 时强制执行：表里登记的包必须与 `packages/` 下的目录逐个对上，多一个少一个都报错。

<OverviewPackageLayersDiagram caption="库包分五层，高层只能依赖低层；engine 组是每个适配器的硬依赖，装适配器时自动带进来" />

下表是每个包「允许依赖」的范围，实际写进 `package.json` 的依赖是它的子集，逐包见[包与依赖关系](./npm-package-dependency)：

| 层 | 包 | 可依赖 |
| --- | --- | --- |
| 1 | `core` | `motion` |
| 1 | `motion` | — |
| 1 | `icons` | — |
| 1 | `pointer` | — |
| 1 | `viz` | — |
| 1 | `expression` | — |
| 1 | `xlsx` | — |
| 2 | `tokens` | `core` |
| 2 | `position` | `core` |
| 2 | `code-highlight` | `core` |
| 2 | `chat-stream` | `core` |
| 2 | `markdown` | `core` |
| 2 | `sound` | `core` |
| 2 | `designer-kit` | `core` `pointer` `expression` `viz` |
| 2 | `animations` | `core` `motion` |
| 3 | `headless` | `core` `motion` `pointer` `viz` `expression` |
| 3 | `styles` | —（纯 CSS，不得依赖任何 JS 包） |
| 3 | `backgrounds` | `core` `motion` |
| 4 | `vue` | `core` `headless` `position` `code-highlight` `tokens` `backgrounds` `sound` `motion` `pointer` `expression` |
| 4 | `react` | `core` `headless` `position` `code-highlight` `tokens` `backgrounds` `sound` `motion` `pointer` `expression` |
| 4 | `web-components` | `core` `headless` `position` `code-highlight` `tokens` `backgrounds` `sound` `motion` `pointer` `expression` |
| 5 | `designer-shell` | `core` `pointer` `designer-kit` `web-components` `tokens` `viz` |
| 5 | `cli` | — |

除分层外还有三条硬规则，同样由门禁执行：

- 库包的运行时代码不引入第三方依赖。登记在案的例外只有适配器的宿主框架（`vue`、`react` 与 `react-dom`）。
- `styles` 的运行时只有 CSS。它只为 `@import` 令牌产物而依赖 `tokens`，不引用任何包的 JS；另带构建期用的 Vite 插件（`@xihan-ui/styles/vite`）与只承载类型的 `@xihan-ui/styles/component-tokens` 入口。它可以脱离整个 JS 层单独使用。
- 依赖版本只从 workspace catalog 取。包内一律使用 `catalog:` 或 `workspace:` 协议引用，不内联版本号。

::: tip 为什么分层要靠门禁
分层只写在文档里，迟早会有人为了图方便从低层包伸手引高层包，形成循环依赖，最后谁也拆不开。把拓扑写成一份数据、由 dependency-cruiser 在每次门禁时检查，越界的 import 在合并前就会失败。自己的项目做多包拆分时，同样建议把分层写成可机检的规则。
:::

## 一次交互经过哪些层

以点击对话框的触发器为例：

<OverviewInteractionDiagram caption="一次点击从适配器进来，经状态机与行为原语，再由 connect 把新属性交回适配器与皮肤；锚定在触发器旁的浮层另走一步定位" />

中间几步与框架无关，Vue、React 与 Web Components 适配器各自负责首尾两步。这也是三端行为一致的原因：真正决定「点了之后发生什么」的代码只有一份。

状态机怎么定义、受控值怎么接入见[状态机运行时](./guide/machine)；`connect` 怎么把状态翻译成属性见[connect 与属性产出](./guide/connect)；定位引擎的两套坐标系见[浮层定位](./guide/position)。

## 包一览

公开包按「使用者怎么拿到它」分五组，目录名就是组名：

| 组 | 包 | 使用者视角 |
| --- | --- | --- |
| `adapters` | `vue`、`react`、`web-components` | 渲染目标，按宿主选一个 |
| `engine` | `core`、`motion`、`pointer`、`position`、`viz`、`expression`、`headless` | 每个适配器的硬依赖，装了适配器就自动拿到 |
| `design` | `tokens`、`styles`、`icons` | 外观层，显式安装 |
| `features` | `markdown`、`chat-stream`、`backgrounds`、`sound`、`animations`、`code-highlight`、`designer-kit`、`designer-shell`、`xlsx` | 没有适配器硬依赖它们，按需自选 |
| `tools` | `cli` | 开发期工具，不进应用产物 |

各包做什么、依赖谁、在第几层见[包与依赖关系](./npm-package-dependency)。`tooling/*` 下的构建、lint、tsconfig、测试与门禁脚本等内部包一律不发布。

## 目录结构

```
XiHan.UI/
├── ui/                      # 组件库工作区（pnpm workspace）
│   ├── packages/            # 对外发布的库包，按角色分五组
│   │   ├── adapters/        # vue · react · web-components，按宿主选择
│   │   ├── design/          # tokens · styles · icons，外观
│   │   ├── features/        # markdown · chat-stream · backgrounds · sound · animations · code-highlight · designer-kit · designer-shell · xlsx，按需选用
│   │   ├── engine/          # core · motion · pointer · position · viz · expression · headless
│   │   └── tools/           # cli，开发时用，不进应用产物
│   ├── tooling/             # 内部构建与质量工具，不发布
│   │   ├── build/           # 打包配置与 exports 回写
│   │   ├── eslint-config/   # lint 规则 + 分层拓扑事实源 layers.json
│   │   ├── stylelint-config/
│   │   ├── tsconfig/        # 共享的 TypeScript 配置
│   │   ├── testing/         # 一致性 / 无障碍 / 定位三套判据的运行时
│   │   └── scripts/         # 门禁脚本
│   └── scripts/             # 新组件脚手架、组件文档生成器与发版脚本
├── docs/                    # 文档站（VitePress），通过 link: 引用上述库包
└── examples/                # 示例项目（Nuxt）
```

文档站提供 Vue、React 与自定义元素的真实组件示例；示例源文件在 `docs/.vitepress/demos/<组件>/` 下，通常同名的 `.vue`、`.tsx`、`.html` 三份并排。各框架覆盖由 `check-demo-frameworks` 核对，不适用项和缺席项分别登记。

## 技术选型

| 位置 | 选型 | 为什么 |
| --- | --- | --- |
| 语言 | TypeScript | 公开面（props、事件、部件）以类型为准，编辑器可直接跳转 |
| 支持面 | Node、模块格式与浏览器硬底线见[版本与兼容性政策 · 支持面](./guide/versioning#支持面) | 只发 ESM |
| 包管理 | pnpm workspace + catalog | 严格的依赖隔离，第三方版本集中在一处 |
| 构建 | tsdown（库包）+ turbo（任务编排） | 每个入口一份 `.d.ts`；turbo 按依赖顺序编排并缓存 |
| 样式 | 原生 CSS，`@layer` 分层，`oklch` 色彩空间，无预处理器 | 皮肤不依赖构建工具，任何打包器都能直接用 |
| 规范 | ESLint、Stylelint、dependency-cruiser | 代码风格、皮肤写法与分层依赖都由机器检查 |
| 测试 | vitest（jsdom）+ Playwright（真实 Chromium） | jsdom 跑状态机与 DOM 投影，布局、计算样式与无障碍扫描在真实浏览器里跑 |
| 文档 | VitePress | 示例就是真组件，组件页由源码生成 |
| 发布 | changesets，全部库包同属一个 fixed 版本组 | 锁步发版，不出现版本对不上的组合 |

## 下一步

- [安装与接入](./installation)：完成接入并运行
- [快速上手](./quickstart)：四种写法的最小示例
- [解剖与部件契约](./guide/anatomy)：`data-scope` / `data-part` 约定
- [大型项目的组织](/practice/large-project)：在工程里怎么分层引用这些包
