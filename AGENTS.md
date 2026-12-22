# AGENTS.md

本文件约束在 XiHan.UI 仓库内工作的 AI Agent。回答和提交说明使用中文；代码标识、公开 API 与标准术语保持英文。

## 仓库概览

XiHan.UI 是 pnpm + Turborepo 管理的多包组件库。组件行为由框架无关的 Core/Headless 提供，Vue、React 与 Web Components 适配器消费同一契约，DTCG 令牌和纯 CSS 皮肤负责表现。

### 技术栈

| 技术 | 要求 | 用途 |
| --- | --- | --- |
| Node.js | 24+ | 脚本、构建与测试 |
| pnpm | 11+ | 工作区包管理 |
| TypeScript | 6.x | 类型与源码 |
| Turborepo | 2.x | 构建编排 |
| Vue | 3.5+ | Vue 适配器 |
| React | 19+ | React 适配器 |
| Web Components | Light DOM | 原生适配器 |
| Vitest + Playwright | 4.x / 1.62+ | 单测、一致性与浏览器测试 |
| VitePress | 2.0（预发布） | 文档站，主题取 @xihanfun/vitepress-theme |

## 开始前必须做

1. 按任务读取对应技能：组件视觉、交互与文档呈现读取 `.agents/skills/component-design/SKILL.md`；组件实现与重构读取 `.agents/skills/component-development/SKILL.md`；三端接法与适配器差异读取 `.agents/skills/framework-adapters/SKILL.md`。
2. 同时涉及多个职责时加载对应多个技能，不要一次读取无关资料。
3. 检查当前分支、`git status` 和最近提交；保留用户已有改动。在 worktree 中还要按「分支与 worktree」核对分支分组和基线。
4. 先检查现有组件、Core 原语、Headless 契约、Family Recipe、令牌和门禁，确认没有重复建设。
5. 组件设计、样式修改和视觉重构必须读取 `.agents/skills/component-design/references/component-design.md`。

## 目录结构

```text
/
├─ AGENTS.md
├─ .agents/skills/                        # 按设计、开发和适配器分类的仓库技能
├─ .claude/skills -> ../.agents/skills    # Claude Code 技能兼容入口
├─ CLAUDE.md -> AGENTS.md                 # Claude Code 仓库指令入口
├─ docs/                                  # VitePress 文档站（独立 package.json）
└─ ui/                                    # pnpm monorepo 根
   ├─ packages/
   │  ├─ engine/
   │  │  ├─ core/                         # 运行时、状态机、共享行为与结构原语
   │  │  ├─ headless/                     # 组件状态、connect、anatomy、键盘与元数据
   │  │  ├─ expression/                   # 受限表达式语言
   │  │  ├─ motion/                       # 动效原语
   │  │  ├─ pointer/                      # 指针会话
   │  │  ├─ position/                     # 浮层定位
   │  │  └─ viz/                          # 图表引擎（比例尺、刻度、形状与布局）
   │  ├─ adapters/
   │  │  ├─ vue/
   │  │  ├─ react/
   │  │  └─ web-components/
   │  ├─ design/
   │  │  ├─ tokens/                       # DTCG 与生成令牌
   │  │  ├─ styles/                       # 共享 CSS 皮肤与组件槽
   │  │  └─ icons/
   │  ├─ features/                        # 可选能力包
   │  └─ tools/                           # 开发期工具（命令行与 MCP 服务端）
   ├─ tooling/                            # 测试运行时、门禁、共享配置
   └─ scripts/                            # 组件脚手架与文档生成器
```

仓库根没有 package.json。库命令在 `ui/` 执行，文档命令在 `docs/` 执行。

## 常用命令

### `ui/`

| 任务 | 命令 |
| --- | --- |
| 安装 | `pnpm install --frozen-lockfile` |
| 全量构建 | `pnpm build` |
| 类型检查 | `pnpm typecheck` |
| 单测（一次一个包，没有全量入口） | `pnpm test <包>`，如 `pnpm test vue`（`--list` 列出包） |
| 单测里的某几份用例 | `pnpm --filter @xihan-ui/<包> exec vitest run <用例名>` |
| 浏览器测试（一次一个包） | `pnpm test:browser <分类…> --pkg=<包>`（`--list` 列出分类与包，不写分类跑这个包的全部） |
| Lint | `pnpm lint` |
| 主质量门禁 | `pnpm gate` |
| 按模块跑门禁 | `pnpm gate <模块…>`（`pnpm gate --list` 列出模块，`--keep-going` 跑完再汇总） |
| 文档契约检查 | `pnpm gate:docs` |
| CEM 检查 | `pnpm gate:cem` |
| CSS 生成物检查 | `pnpm gate:styled` |
| 公开面检查 | `pnpm gate:surface` |
| Web Components 示例 | `pnpm gate:demos` |
| React 示例类型（需先 build） | `pnpm gate:demo-types` |
| Nuxt 示例（需先 build，在临时目录里下载 Nuxt） | `pnpm gate:nuxt` |
| 生成组件文档 | `pnpm gen:docs` |
| 更新公开面基线 | `pnpm surface:update` |
| 查看组件分类 | `pnpm new:component -- --list-categories` |
| 新组件预演 | `pnpm new:component -- <kebab-name> --label=<中文名> --category=<id> --dry-run --show-hunks` |

### `docs/`

| 任务 | 命令 |
| --- | --- |
| 开发 | `pnpm dev` |
| 生产构建 | `pnpm build` |
| Lint | `pnpm lint` |

先跑与改动直接相关的最小测试，再跑主门禁和必要的全量构建。不要用覆盖率通过代替角色、名称、事件、焦点和真实浏览器断言。

## 构建顺序

- 修改 Core 后先构建 `@xihan-ui/core`。
- 修改 Headless 后先确保 Core 已构建，再构建 `@xihan-ui/headless`。
- 适配器、测试工具和文档可能读取共享 dist；重建共享 dist 时，不要并行运行这些消费者。
- `ui/` 下的 `pnpm build` 通过 Turbo 依赖处理完整顺序。
- 生成器输出必须与源文件同一提交，不得手改生成文件代替修改真源。

## 组件架构

### 行为归属

- Core：跨组件且框架无关的行为原语。
- Headless：组件状态机、默认值、事件、键盘、ARIA、anatomy 和 `connect`。
- Adapter：框架响应式、DOM 引用、Portal、原生监听与节点渲染。
- Styles：共享 CSS，只消费语义令牌、parts 和状态事实。

跨框架行为不得复制进适配器；样式不得反推业务状态。

### Headless 文件

组件目录通常包含：

```text
<component>/
├─ <component>.types.ts
├─ <component>.machine.ts       # 需要状态机时
├─ <component>.connect.ts
├─ <component>.anatomy.ts
├─ <component>.keyboard.ts
├─ <component>.meta.ts
├─ <component>.structure.ts     # 有标准结构时：三端缺省树出自同一个结构函数
├─ <component>.doc.md
└─ index.ts
```

简单展示组件可以没有 machine，但不能缺失 anatomy、connect、meta、keyboard、types 和文档契约。

文件一律 `<component>.<角色>.ts`。约定之外常见的几个角色：`structure` 是标准结构（`check-structure-anatomy` 管它与 anatomy 对得上）；`model` 是把输入数据算成渲染用的模型（图表的管线、编辑器的编辑模型）；`normalize` 是把作者输入归一；`service` 是命令式服务（对话框、通知、加载条）的控制器；`geometry` 是不碰 DOM 的几何换算；`logic` 是从 connect 拆出来的纯函数；`schema` 在图表里是机器与连接层的契约，组件的 `XxxSchema` 类型仍写在 `types` 里。

属性字典默认写在组件自己的 connect 里：门禁与文档生成器逐组件读 getter 的字面量。几个组件逐字相同的一段（内嵌清空钮、表单隐藏输入、带键按压通道）可以收进 `headless/src/shared` 的函数，但必须登记到 `ui/tooling/scripts/lib/connect-getters.mjs` 的 `SHARED_ATTR_HELPERS`：读 connect 的门禁把调用处展开成它返回的字面量，没登记的共享函数对门禁不可见。

### 适配器

- Vue、React 和 Web Components 的公开 props、事件、部件和默认值必须一致。
- React 使用函数组件与显式 props 类型。
- Vue 使用组合式和带类型 emits/slots。
- Web Components 使用作者提供的 Light DOM；作者节点用 `data-xh-part` 声明角色，升级后库写入 `data-scope`/`data-part`。
- Web Components 元素登记在 `ui/packages/adapters/web-components/src/define.ts` 的 `XH_ELEMENTS` 表里，一行一个 `'xh-<名>': Xh<名>Element,`：全量注册 `defineXhElements()`、按需注册 `defineXhElement(tag, ctor)` 的类型约束 `XhElementTagMap` 与类导出都从这张表来。新元素用脚手架会自动写进表、导入与导出三处；手工加时三处一起补，`check-exports` 与 `check-cem-coverage` 按这张表核对。
- 非冒泡事件使用原生监听，不假设框架合成事件等价。
- `@xihan-ui/designer-shell`（设计器零件）是三端齐备的例外，经用户批准：只出 Web Components，没有 headless 契约、没有 Vue / React 版本、不进三端一致性套件；元素自己生成内部结构，部件用 `data-part` 标出，作者内容用 `slot="<名>"` 标在直接子节点上；内部用到的库内元素经 `defineXhElement` 按需注册；样式随包发 `style.css`，只消费语义令牌，不进 `@xihan-ui/styles`；文档只有服务与运行时册的一页。新增这类「只为一个适配器做」的包前先征得同意。

### 样式

- 圆角、尺寸档、按压与动效时长、材质与浮层面、边界与阴影、聚焦环、颜色与数据色等数值和细则只以设计真源 `.agents/skills/component-design/references/component-design.md` 为准；改样式前先读对应章节，不凭记忆写数。
- 不写颜色、间距、圆角、阴影和动效散值，只经语义令牌与组件槽；表里没有的尺寸先加语义令牌；新增槽必须被真实消费并进入生成物。
- 边界只由描边承担，根面取描边 / 淡底 / 无壳之一；禁止 glass 材质及兼容别名。
- 浏览器按标签给的缺省外观由 `css/reset.css` 统一收掉，皮肤与配方不各收各的；带退场部件的 `hidden` 跟退场闸门走，播完才落；部件的收起态由 `css/hidden.css` 统一给，皮肤不逐个补 `[hidden]`。
- 亮色、暗色、comfortable/compact、RTL、粗指针、reduced motion、reduced transparency、forced colors 和 print 必须一起审查。

## 代码注释

注释写给第一次打开这个文件的人：顺着注释就能看懂整段流程。新写和改动的代码当场补齐，不留到后面。

- 具名函数、方法、访问器都写说明，私有的、没导出的和函数里的局部函数同样要写：做什么、什么时候用到；`null`、`-1`、`false` 这类有特殊含义的返回值要写明。只有一行、名字已经说清的直传可以不写。
- 判断点写清什么情况走这里、结果怎样：提前返回、分支、循环里的跳过、`try` 的兜底。紧挨着的一串同类判断合写一条。
- 状态机写清流转：每个状态代表什么；一个事件有多条候选时，各条在什么条件下命中、转到哪个状态；`guard`、`action`、`effect` 各写一句作用，`effect` 另写何时建立、何时清理。
- 步骤多的函数按步骤分段，每段开头一句话说明这一步。
- 模块顶层与类成员用 `/** */`，对象字面量的成员、局部函数和函数体内用 `//`；用中文短句，写在所说明代码的正上方。
- 不复述代码字面，不写章节号、行号、参照产品名和改动经过。改代码时同步改注释，对不上的旧注释当场改掉。
- Web Components 元素类成员的 `/** */` 会进 `custom-elements.json`，改后重新生成 CEM。

写法示例见 `.agents/skills/component-development/references/repository-workflow.md` 的「源码注释」。

## 测试

### 分包跑，禁止全量

本机跑测试必须分包，一次只跑一个包，跑完一个再跑下一个；绝对禁止全量单测。二十多个包一起跑会同时起几十个测试进程，曾把开发机占到整机卡死、只能强制重启。

- 单测用 `pnpm test <包>`，浏览器测试用 `pnpm test:browser <分类…> --pkg=<包>`。不写包名或写几个包，脚本直接拒绝；不改脚本、不设 `GITHUB_ACTIONS` 去绕开它。
- 不用别的写法凑出全量：不跑 `turbo run test`、`pnpm -r test`、不带用例名的 `pnpm -r exec vitest`，不写循环把所有包依次跑完，不同时开几个测试命令。
- 只跑改动影响到的包：先跑被改组件的那几份用例，再跑所在的包；改了 Core / Headless 或三端共用的东西，逐个跑受影响的包。没跑的包如实写明。
- 先测试，后门禁：等受影响包的测试跑完、结果出来并通过，再跑类型检查与 `pnpm gate`；测试运行时不同时跑它们，也不同时跑构建，测试红了先修。worker 数用脚本的缺省值，不往上调；中途停掉测试后，确认它起的子进程也退出了。
- 全部包都过一遍只由 CI 做：它按包分组，各占一台 runner。

### 写法

- Headless 单测验证状态机、默认值、非法输入、事件和 DOM 投影。
- `@xihan-ui/testing` 一致性套件验证三端 anatomy、属性、事件、键盘和快照。
- jsdom 不验证真实布局、动画完成、Portal 几何和计算样式；这些必须用 Chromium。
- 浏览器测试优先断言可观察结果：角色、文本、焦点、尺寸、位置、opacity、transform 和生命周期。
- 视觉修复必须先增加能复现失败的断言，再修改实现。
- 查询优先使用 role、label、text 和 parts；仅在没有语义入口时使用测试 id。
- Fake timer 只在确实控制时间的测试内启用，并在测试后还原。

## 文档

- 文档顺序固定为：概述 → 用法 → 组件结构 → 示例 → 设计指引 → API 参考 → 无障碍 → 样式参考。
- 第一个示例必须以最少结构展示核心用途。
- 一个示例只证明一个意图，不为覆盖 API 保留重复示例。
- 组件总览使用独立极简预览。
- Props、事件、插槽、anatomy、键盘表、状态属性、CSS 变量和 CEM 必须由源码生成或校验。
- 生成 Markdown 中的 Vue/JSX 双花括号不得逐个转义；GitHub Pages 依赖 `docs/public/.nojekyll`。

## 新组件流程

1. 先执行脚手架 `--dry-run --show-hunks`，检查所有落点。
2. 使用正式命令生成骨架，不手工漏建登记点。
3. 先完成 Headless 契约和测试。
4. 再完成三个适配器和共享皮肤。
5. 生成 CEM、组件令牌、无层 CSS、文档和公开面。
6. 完成真实浏览器与三端一致性验证。
7. 添加 changeset，并按一个组件一个提交收口。

## 分支与 worktree

在主检出上的日常改动直接提交到当前分支（通常是 `dev`），不另开分支。新功能或并行开发开启 worktree 时，分支按用途分组命名，不保留工具生成的 `claude/<名>`、`codex/<名>` 等前缀：

| 分组 | 用途 | 分支名 |
| --- | --- | --- |
| `feat/` | 新组件、新能力、增强，以及重构、性能、文档、测试等非缺陷改动 | `feat/<worktree 名>`，如 `feat/confident-morse-925efe` |
| `fix/` | 缺陷修复 | `fix/<worktree 名>`，如 `fix/confident-morse-925efe` |
| `issue/` | 处理指定的 GitHub Issue | `issue/<编号>`，如 `issue/46` |
| `pr/` | 审阅或接手已有 Pull Request | 拉取他人 PR 审阅用 `pr/<编号>-review`；没有编号时用 `pr/<worktree 名>` |

- 任务对应 Issue 或 PR 编号时归入 `issue/`、`pr/` 并以编号命名；其余按改动性质取 `feat/` 或 `fix/`，后缀沿用 worktree 目录名。
- 进入 worktree 后先看 `git branch --show-current`。分支是工具生成的 `claude/<名>` 等形式时，在首次提交前就地改名：`git branch -m <分组>/<名>`；worktree 目录名不变。改名后上游若指向 `main` 等别的分支，执行 `git branch --unset-upstream`。分支已推送到远端时不改名，先向用户说明。
- 自行创建时直接带分组：`git worktree add -b feat/<名> .claude/worktrees/<名> dev`。审阅他人 PR 时先 `git fetch origin pull/<编号>/head:pr/<编号>-review`，再 `git worktree add .claude/worktrees/pr-<编号> pr/<编号>-review`。
- `preview` 与 `main` 是发布分支，日常改动不提交到这两个分支，worktree 也不以它们为基线。
- 基线默认是本地 `dev`；用户指定 `release/*` 时以其为准。工具从 `main` 或 `origin/main` 切出且还没有提交时，用 `git merge --ff-only dev` 对齐；不能快进就停下说明，不 reset。
- 一个 worktree 只承载一项任务、一条分支。并行任务会改到同一组件、同一共享配方、令牌或生成物（无层 CSS、CEM、公开面、组件文档）时，先说明冲突风险再动手。
- 新 worktree 没有 `node_modules` 和 dist：先在 `ui/` 执行 `pnpm install --frozen-lockfile` 和 `pnpm build`，改文档时再安装 `docs/` 依赖。
- turbo 本地缓存在各 worktree 之间共享；怀疑缓存命中掩盖了真实结果（如体积测量、跨包改名）时，用 `TURBO_FORCE=true pnpm build` 强制重建。
- worktree 分支的合并、推送、创建 PR 以及 worktree 和分支的删除，只在用户明确要求时执行。路径过长导致 `git worktree remove` 失败时，用 PowerShell `Remove-Item -LiteralPath "\\?\<worktree 绝对路径>" -Recurse -Force` 删除目录后再 `git worktree prune`。

## Git 与提交

- 保留用户已有和无关改动；不要 reset、checkout 或清理它们。
- 使用 Conventional Commits：`<type>(<scope>): <中文说明>`。
- 提交信息只写一行标题，不写正文。说明一句话讲这次改动的结果，不超过 40 个字（汉字、字母、数字、标点各算一个，末尾的 `（ADR-NNNN）` 不计）；不再用「：」「；」往下展开，不罗列文件、成员、取值与改前改后，不写测试数量与门禁结果，这些细节写进 changeset、更新日志或 PR 描述。细则见 `commit-msg` 技能。
- 破坏性公开面使用 `!` 并添加 major changeset。
- 每个组件或每个共享配方独立提交；只有三端协议、测试和生成物为同一功能所必需时才放在同一提交。
- 不推送、不发布、不创建远程 PR，除非用户明确要求。
- 提交前检查 `git diff --check`、受影响包的测试（逐包跑，不跑全量）、`pnpm gate` 和生产构建。

## 发版

- 发布分支：预览版（带 `-rc.N` 这类预发布后缀的版本）从 `preview` 分支发，正式版从 `main` 发，两者都由 `dev` 快进（`git fetch . dev:preview`、`git fetch . dev:main`，不是快进就停下查）。这两个分支只接收发版，修复先进开发分支，再快进过来。
- 准备版本、打标签与发布按 `.agents/skills/version-release/SKILL.md`；推标签、发 npm 只在用户明确要求时做。
- `.github/workflows/release.yml` 由发布分支上的 `v*` 标签触发：guard 核对标签在对应发布分支的历史里（带预发布后缀的看 `preview`，不带的看 `main`）、标签与包版本一致，构建后 `changeset publish` 发包，最后 `ui/scripts/release/promote-latest.mjs` 让各包的 npm `latest` 跟到这一版——等 npm 官方源取得到这一版、逐个包核，没指过来的用 `npm dist-tag add` 补上，全部对上这一步才过；预发布时只给 npm 上还没有正式版的包挂 `latest`。
- 本地在 `ui/` 运行 `node scripts/release/promote-latest.mjs --dry-run` 只看一遍 npm 现状、不等不改。

## 禁止事项

- 不凭记忆猜组件 API、部件、事件或令牌。
- 不添加静默兜底和推测性兼容。
- 不在适配器实现共享行为。
- 不用 Tailwind 工具类或 CSS-in-JS 作为公共皮肤真源。
- 不复制第三方组件库运行时。
- 不在本机跑全量单测或全量浏览器测试，也不绕开测试脚本的分包限制。
- 不通过放宽门禁掩盖生产实现问题。
- 不把测试、文档和生成物留给后续任务补齐。
