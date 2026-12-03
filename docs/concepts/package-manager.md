# npm、pnpm 与 monorepo

包管理器负责把项目依赖的第三方代码下载到本地、装进 `node_modules`，并记下装的是哪一版。使用 XiHan.UI 只需要会用任意一个包管理器装包；想读懂本仓库的结构、或者自己的项目也要拆成多个包时，再往下看 workspace、monorepo 与任务编排。

## 是什么

### 包与注册表

一个 npm 包就是一个带 `package.json` 的目录，发布到注册表（默认是 npm 官方注册表）后，任何人都能按名字与版本下载。`package.json` 写明包名、版本、入口（见 [ES 模块与打包](./es-modules#包的入口-package-json-的-exports)）与它依赖的其他包。

版本号遵循语义化版本 `主.次.修订`：修订号只修缺陷，次版本号只加功能，主版本号才允许不兼容的改动。依赖里写的是版本范围：

| 写法 | 允许装 | 常见用途 |
| --- | --- | --- |
| `^1.4.2` | `>=1.4.2 <2.0.0` | 缺省写法：接受新功能与修复，不接受主版本升级 |
| `~1.4.2` | `>=1.4.2 <1.5.0` | 只接受修复 |
| `1.4.2` | 恰好这一版 | 钉死版本 |

### 包管理器

npm 随 Node 一起安装；pnpm 与 yarn 是另外两个常用的实现。三者读同一种 `package.json`、从同一个注册表下载，差别在 `node_modules` 怎么摆、速度与磁盘占用：

| | npm | pnpm | yarn |
| --- | --- | --- | --- |
| 安装位置 | 尽量把依赖提升铺平到顶层 `node_modules` | 全局内容寻址存储，项目里用链接；顶层只放你直接声明的依赖 | 视版本与配置而定 |
| 锁文件 | `package-lock.json` | `pnpm-lock.yaml` | `yarn.lock` |
| 未声明的依赖能否 import | 常常能（被提升上来的） | 不能 | 视配置而定 |
| workspace | 支持 | 支持，另有 catalog 统一版本 | 支持 |

pnpm 的严格布局有一个直接后果：只有写进自己 `package.json` 的包才能被自己的代码 import。别的包间接带进来的依赖（「幽灵依赖」）在 npm 下碰巧能用、在 pnpm 下会报找不到，这能及早暴露漏写的依赖。

### 锁文件

`package.json` 写的是范围，同一个范围今天与明天可能解析出不同的版本。锁文件记下这一次解析出的确切版本与完整依赖树，提交进仓库后，所有人与 CI 装出来的都一模一样。CI 里用「只按锁文件装、锁文件对不上就报错」的模式：`npm ci`、`pnpm install --frozen-lockfile`。

### 依赖的几种类型

| 字段 | 含义 | 谁来装 |
| --- | --- | --- |
| `dependencies` | 运行时要用 | 装这个包时一并装上 |
| `devDependencies` | 只在开发、构建、测试时用 | 只在这个包自己的仓库里装；作为别人的依赖时不装 |
| `peerDependencies` | 「我要和宿主共用这一份」：通常是框架本身 | 由使用方的项目提供，全项目只留一份 |
| `peerDependenciesMeta` 里标了 `optional: true` 的 peer | 可选 peer：用到相应功能才需要 | 使用方按需安装，不装也不报错 |
| `optionalDependencies` | 装不上也不影响安装（平台相关的二进制常用） | 尽量装，失败就跳过 |

为什么框架要做成 peer：Vue、React 这类库在一个页面里必须只有一份，响应式系统、上下文与 hooks 都依赖这一点。组件库若把框架写进 `dependencies`，项目里可能装出两份，组件就会「失灵」。写成 peer，就是把这一份交给项目来定。

不同包管理器对缺少的 peer 处理不同：有的自动补装，有的只给警告。把框架显式写进自己项目的依赖最稳妥。

### workspace 与 monorepo

workspace 让一个仓库里的多个包互相引用本地源码，而不必先发布再安装。把多个相关的包放在同一个仓库里管理，就是 monorepo；每个包一个仓库则叫多仓（polyrepo）。

| | monorepo | 多仓 |
| --- | --- | --- |
| 跨包改动 | 一个提交改完生产者与消费者，原子地一起过测试 | 先发生产者，再到消费者仓库升级，中间有窗口 |
| 共享配置 | lint、tsconfig、测试工具只维护一份 | 每个仓库一份，容易漂移 |
| 版本统一 | 容易做到全部包同号、依赖版本只写一处 | 各自为政 |
| 代价 | 工具链更复杂；CI 要会只跑受影响的部分；仓库变大 | 简单，各仓库边界清楚 |

### 任务编排

monorepo 里一条 `build` 命令要按依赖顺序建几十个包：被依赖的先建，互不依赖的可以并行，没改过的最好直接复用上次的结果。Turborepo 这类任务编排工具就做这件事：读出包之间的依赖图，按任务配置排出执行顺序，并按输入文件的哈希缓存输出。

## 解决什么问题

- **可复现**：锁文件保证每个人、每台 CI 机器装出同一棵依赖树。
- **单一实例**：peer 依赖保证框架在项目里只有一份。
- **按需安装**：可选 peer 让用不到的能力不占安装体积。
- **多包协作**：workspace 与任务编排让几十个包在一个仓库里一起开发、一起测试、按顺序构建。

## 本库怎么落地

### 使用方：任意包管理器都能装

本库对包管理器没有要求，三者装出来的结果相同：

::: code-group

```bash [pnpm]
pnpm add @xihan-ui/vue @xihan-ui/styles
```

```bash [npm]
npm install @xihan-ui/vue @xihan-ui/styles
```

```bash [yarn]
yarn add @xihan-ui/vue @xihan-ui/styles
```

:::

React 项目把 `@xihan-ui/vue` 换成 `@xihan-ui/react`，原生或其他框架的项目换成 `@xihan-ui/web-components`；完整的安装组合见[安装与接入](/installation)。

<ConceptPackageManagerDepsDiagram caption="以 Vue 适配器为例：引擎侧依赖随它自动装上，框架由项目提供，三个可选 peer 用到才装" />

适配器发布到 npm 的依赖分三类：

- **引擎侧依赖**（`@xihan-ui/core`、`@xihan-ui/headless`、`@xihan-ui/position` 等）写在 `dependencies` 里，装适配器时自动装上，不用自己列。
- **宿主框架**是 peer：`@xihan-ui/vue` 要项目提供 `vue`，`@xihan-ui/react` 要 `react` 与 `react-dom`，版本下限见[版本与兼容性政策 · 支持面](/guide/versioning#支持面)。`@xihan-ui/web-components` 没有框架 peer。
- **可选 peer**：`@xihan-ui/backgrounds`、`@xihan-ui/sound`、`@xihan-ui/code-highlight`，用到背景效果、音效、代码着色时再装。

如果你的代码直接 import 了某个引擎包（比如从 `@xihan-ui/core` 取 `announce`），就把它也写进自己的依赖。在 pnpm 下这是必须的，在 npm 下这也能避免哪天依赖树一变就找不到。

全部公开包同属一个版本组、始终同号发布，升级时一起升、不要混装，见[版本与兼容性政策](/guide/versioning)。

### 仓库：pnpm workspace、catalog 与 turbo

本仓库的 `ui/` 目录是一个 pnpm workspace，`ui/pnpm-workspace.yaml` 用两段 glob 圈定成员：

```yaml
packages:
  - "packages/*/*" # 库包，按角色分组：engine/ adapters/ design/ features/ tools/
  - "tooling/*" # 内部的构建、lint、测试与门禁工具，不发布
```

<ConceptPackageManagerRepoDiagram caption="三份配置各管一件事：谁是工作区成员与第三方版本、包之间怎么引用、按什么顺序构建与何时取缓存" />

- **catalog**：同一个文件里的 `catalog:` 段是第三方依赖版本的唯一出处。包内一律写 `catalog:` 引用，升级一个依赖只改这一处，不会出现两个包用着同一依赖的不同版本。
- **workspace 协议**：库包之间写 `workspace:^`，开发时直接链接本地源码；发布时 pnpm 把它换成真实的版本范围，所以 npm 上的 `@xihan-ui/vue` 依赖的是与它同号的 `^x.y.z`。
- **turbo**：`ui/turbo.json` 的 `build` 任务写着 `"dependsOn": ["^build"]`，意思是先把这个包依赖的包建完；`inputs` 列出影响产物的文件，输入不变就直接取缓存的 `dist/`。`typecheck`、`test` 同样依赖上游先建好。所以在 `ui/` 下一条 `pnpm build` 就能按正确顺序建完全部包。
- **发布**：changesets 把全部公开包配成一个固定版本组，任何一个包要发版，所有包一起发同一个号。

文档站 `docs/` 是另一个独立的 pnpm 项目，用 `link:` 协议直接引用 `ui/packages/` 下各包的构建产物，不在 `ui/` 的 workspace 里。

## 怎么取舍

### 你的项目用哪个包管理器

| 选择 | 好处 | 代价 | 建议 |
| --- | --- | --- | --- |
| npm | 随 Node 自带，零额外安装 | 铺平布局容易掩盖漏写的依赖；大仓库安装慢一些 | 小项目、团队对 Node 生态不熟时 |
| pnpm | 安装快、省磁盘；严格布局暴露幽灵依赖；workspace 与 catalog 好用 | 少数假定铺平布局的老工具要额外配置 | 中大型项目、monorepo，首选 |
| yarn | 团队已在用时沿用成本最低 | 不同大版本行为差异大 | 沿用团队现状 |

### 自己的项目要不要做成 monorepo

| 情况 | 建议 |
| --- | --- |
| 一个应用，一个前端 | 不需要，单个 `package.json` 就够 |
| 几个应用共用一套业务组件、请求层或类型 | 用 workspace 把共用部分拆成内部包；用到本库时在共用包里把框架与 `@xihan-ui/*` 写成 peer，由各应用提供 |
| 包多、构建慢、CI 时间长 | 再引入任务编排与缓存；版本用 catalog 一处管理 |

大型项目怎么拆包、在哪一层封装本库，见[大型项目的组织](/practice/large-project)。

## 常见误区

- **只升级一个 `@xihan-ui/*` 包**：全部公开包必须同号。用 pnpm 时可以在自己的 catalog 里给它们写同一个版本，一处改全体升。
- **在共用组件包里把 `vue` 或 `react` 写进 `dependencies`**：会让应用里装出两份框架。共用包里写成 peer。
- **直接 import 没声明的引擎包**：在 npm 下碰巧能用，换 pnpm 或依赖树一变就找不到。用到哪个就声明哪个。
- **不提交锁文件，或在 CI 里用普通的 install**：每次构建装出的依赖可能不同。提交锁文件，CI 用 `npm ci` 或 `pnpm install --frozen-lockfile`。
- **把可选 peer 当成必装**：没用到背景层、音效与代码着色时不必安装，代码视图在没装着色包时渲染纯文本。

## 延伸阅读

- [npm 文档 · package.json](https://docs.npmjs.com/cli/configuring-npm/package-json)、[npm 文档 · 语义化版本](https://docs.npmjs.com/about-semantic-versioning)、[npm 文档 · package-lock.json](https://docs.npmjs.com/cli/configuring-npm/package-lock-json)
- [pnpm 文档 · 动机](https://pnpm.io/zh/motivation)、[pnpm 文档 · 工作空间](https://pnpm.io/zh/workspaces)、[pnpm 文档 · Catalogs](https://pnpm.io/zh/catalogs)
- [Turborepo 文档 · 配置任务](https://turborepo.dev/docs/crafting-your-repository/configuring-tasks)、[Turborepo 文档 · 缓存](https://turborepo.dev/docs/crafting-your-repository/caching)
- [维基百科 · Monorepo](https://en.wikipedia.org/wiki/Monorepo)
