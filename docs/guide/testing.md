# 测试与质量门禁

这一页写给给 XiHan.UI 提交改动的贡献者：每类改动该跑哪条最小测试、哪个门禁模块，各套判据管什么，CI 上又会多跑什么。所有库命令都在 `ui/` 下执行，文档站命令在 `docs/` 下执行。

框架无关的组件库最常见的问题是各适配器逐渐偏离。行为写在同一个内核中不代表各端表现一致：写入属性的时机、事件的派发形态、焦点的落点都可能不同。XiHan.UI 的测试体系首先针对这一点，再用一组结构门禁把「静默失效」一类没有报错的问题拦在提交之前。

<TestingCoverageDiagram caption="每套判据只回答一类问题：jsdom 管结构与行为，真实 Chromium 管布局与可见性，Linux 容器管位图与帧耗时，结构门禁管静默失效" />

## 一次改动怎么验

原则是先跑与改动直接相关的最小测试，再跑相关的门禁模块，最后才是浏览器测试与全量门禁。浏览器测试与全量门禁慢，放在最后跑一次，不在每次小改后重跑。

::: warning 本机一次只跑一个包，禁止全量单测
二十多个包一起跑会同时起几十个测试进程，足以把开发机占到整机卡死。`pnpm test` 与 `pnpm test:browser` 因此都必须写明一个包，不写或写几个会直接拒绝。只跑改动影响到的包，跑完一个再跑下一个；全部包都过一遍由 CI 负责，那里每组各占一台机器。
:::

<TestingWorkflowDiagram caption="改动 → 最小测试 → 门禁模块 → 浏览器测试，任何一步红了都回到改动；全量门禁留到提交前跑一次" />

| 改了哪里 | 最小测试 | 门禁模块 | 还要跑 |
| --- | --- | --- | --- |
| headless 组件（状态机、`connect`、anatomy、键盘表） | `pnpm --filter @xihan-ui/headless exec vitest run select` | `pnpm gate adapter a11y` | 先 `pnpm --filter @xihan-ui/headless build`，再跑适配器的一致性：`pnpm --filter @xihan-ui/vue exec vitest run conformance` |
| 适配器（Vue / React / Web Components） | `pnpm --filter @xihan-ui/vue exec vitest run select` | `pnpm gate adapter package` | `pnpm test:browser form --pkg=vue`，再逐个换成 `react`、`web-components`；改了自定义元素再跑 `pnpm gate:cem` |
| 皮肤、令牌与家族配方 | — | `pnpm gate tokens skin visual` | `pnpm gate:tokens`、`pnpm gate:component-tokens`、`pnpm gate:styled`；看画面差异用 `pnpm visual:baseline` |
| 浮层、定位与动效 | `pnpm --filter @xihan-ui/position exec vitest run` | `pnpm gate overlay motion` | `pnpm test:browser overlay --pkg=vue`，其余包逐个跑 |
| 文档页与示例 | — | `pnpm gate docs` | `docs/` 下 `pnpm lint`、`pnpm build`；自定义元素示例 `pnpm gate:demos`，React 示例 `pnpm gate:demo-types` |
| 测试套件 `ui/tooling/testing` | `pnpm --filter @xihan-ui/testing exec vitest run` | — | 先 `pnpm --filter @xihan-ui/testing build`：适配器读的是它的 dist |

几条要点：

- **兄弟包读的是 dist。** 各包经 `exports` 互相引用，指向的都是 `dist/`。改了 headless 不重建，适配器的用例测到的仍是旧内核；改了 `@xihan-ui/testing` 的套件同理。只想一条命令连依赖一起构建时用 `pnpm test vue`：turbo 的 `test` 任务声明了依赖构建，会先把它依赖的包构建好。
- **`pnpm test` 后面写包名，不写 `--filter`。** `pnpm test --list` 列出能跑的包；`--filter` 只有 CI 的分组用，本机会拒绝。也不要用 `turbo run test`、`pnpm -r test` 或同时开几个测试命令，那与全量是同一回事。
- **门禁模块可以一次点几个。** `pnpm gate overlay motion` 按清单里的先后跑，与命令行里的顺序无关；`--keep-going` 让失败不停、跑完再汇总。
- **提交前**跑一次 `pnpm gate`（全量）、`pnpm typecheck`、对改动文件跑 `pnpm exec eslint <文件…>`，再按上表补跑相关的 `gate:*` 与浏览器测试。

## 命令总表

`ui/package.json` 里的全部脚本按用途分组：

| 用途 | 命令 | 说明 |
| --- | --- | --- |
| 构建 | `pnpm build` | turbo 按依赖顺序构建全部包 |
| 类型 | `pnpm typecheck` | turbo 逐包类型检查，再查包外围的 Node 侧代码（门禁与构建脚本、各包的构建与测试配置） |
| Lint | `pnpm lint` / `pnpm lint:fix` | oxlint、eslint、stylelint（CSS）三道 |
| 单测 | `pnpm test <包>` | jsdom 与 node 下的单测、一致性、服务端直出，一次一个包 |
| 浏览器 | `pnpm test:browser [分类…] --pkg=<包>` | 真实 Chromium，一次一个包，见下文 |
| 像素与性能 | `pnpm visual:baseline`、`pnpm visual:performance` | 在固定的 Linux 容器里跑，见下文 |
| 结构门禁 | `pnpm gate [模块…]` | 见「结构门禁」 |
| 单独门禁 | `pnpm boundaries`、`pnpm gate:*` | 见「结构门禁」末尾 |
| 体积 | `pnpm size` | 先构建，再按 `.size-limit.json` 称产物 |
| 生成 | `pnpm gen:docs`、`pnpm gen:component-tokens` | 重新生成组件文档页、组件令牌清单与类型 |
| 公开面基线 | `pnpm surface:update` | 有意删改公开名字后推上新基线，必须同时带 changeset，见[版本与兼容性政策](./versioning#门禁覆盖范围) |
| 登记表 | `pnpm vocab:update`、`pnpm keyframes:update`、`pnpm css-size:update`、`pnpm coarse-target:update`、`pnpm focus-ring-surface:update`、`pnpm assertions:update`、`pnpm visual-env:update` | 各自对应一道门禁的登记表，见下表 |
| 文件头 | `pnpm headers:update` | 批量同步源码的版权头与功能注释 |
| 脚手架 | `pnpm new:component -- <名> --label=<中文名> --category=<分类> --dry-run --show-hunks` | 新组件先预演，看清所有登记点再正式生成 |
| 发版 | `pnpm changeset`、`pnpm version`、`pnpm release` | 写 changeset、汇总版本号、构建并发布 |
| 清理 | `pnpm clean:build`、`pnpm clean:lock`、`pnpm clean:modules` | 删产物、锁文件或依赖目录 |

登记表命令只在门禁报红、而你确认改动是有意的时候用。它们改写的是门禁读的那份名单，提交时连同理由一起进库：

| 命令 | 对应门禁 | 写入什么 |
| --- | --- | --- |
| `pnpm vocab:update` | `check-part-vocabulary` | 部件名词汇表：新部件名要么复用已有的，要么在这里登记 |
| `pnpm keyframes:update` | `check-keyframe-registry` | 关键帧名与内容的登记表 |
| `pnpm css-size:update` | `check-skin-size` | 逐份皮肤的体积基线（去掉注释、压掉空白后的字节） |
| `pnpm coarse-target:update` | `check-coarse-target` | 命中区登记表：只刷新尺寸与新增条目，理由留空由人补 |
| `pnpm focus-ring-surface:update` | `check-focus-ring-surface` | 关掉聚焦环的规则：新扫到的落进表里，理由留空由人补 |
| `pnpm assertions:update` | `check-type-assertions` | 三个适配器里类型断言的处数，只减不增 |
| `pnpm visual-env:update` | `check-visual-baseline-env` | 像素基线环境常量（字体、apt 包、镜像、命令）出现在哪些文件 |

## 判据入口

测试运行时是私有包 `@xihan-ui/testing`（`ui/tooling/testing`，不发布），按运行环境拆成几个入口：

| 入口 | 回答的问题 | 运行环境 |
| --- | --- | --- |
| `@xihan-ui/testing` | 适配器的实现是否符合规格（一致性、逐帧比对、全局配置等价） | jsdom |
| `@xihan-ui/testing/ssr` | 服务端直出时部件是否齐全、是否抛错 | node（没有 `document`） |
| `@xihan-ui/testing/a11y` | 渲染结果是否存在无障碍违规 | 真实 Chromium |
| `@xihan-ui/testing/position` | 浮层最终是否落在屏幕上正确的位置 | 真实 Chromium |
| `@xihan-ui/testing/browser-commands` | 浏览器态共用的自定义命令（挂住套件图源的请求、模拟系统明暗偏好） | vitest 的 Node 侧 |

无障碍与定位必须在真实浏览器中运行：jsdom 没有布局，无法验证对比度、目标尺寸、翻面与避让。服务端直出必须跑在真正没有 `document` 的宿主里：jsdom 下组件的 DOM 分支照常执行，服务端那一半测不出来，所以这批用例文件头写着 `// @vitest-environment node`。

```bash
pnpm test vue                   # jsdom 与 node：单测、一致性、服务端直出
pnpm test:browser --pkg=vue     # 真实 Chromium（先 pnpm exec playwright install chromium）
```

`pnpm test <包>` 由 `ui/tooling/scripts/test-unit.mjs` 执行：先构建这个包的依赖，再跑它的 `test` 脚本，vitest 的 worker 数上限为 3，显式设置 `VITEST_MAX_WORKERS` 时按设置的值运行。`--` 之后的参数原样交给包的 `test` 脚本，如 `pnpm test vue -- --testTimeout=60000`。在 GitHub Actions 里它改收 `--filter`，turbo 并发取 `min(10, 核数)`，worker 数由分组指定。

CI 上，改动全是 Markdown 正文的提交不跑单测与浏览器态（`unit`、`browser`、`browser-extras` 三组），静态门禁、构建与产物、文档站照跑。判定由 `ui/tooling/scripts/ci-changes.mjs` 完成：`docs/components/` 下由生成器产出的组件页、`tests/` 与 `__fixtures__/` 下的夹具不算正文，示例代码、主题与其余文件一动就跑全套；取不到比较基点时（新分支的首次推送、强推后旧提交取不到）同样跑全套。

在 Windows / macOS 宿主上，`pnpm test:browser --pkg=vue` 跑到 `shared` 分类时固定有一条失败：像素基线文件受字体守卫拦截，整文件判失败、40 条用例全部 skipped。这是预期结果，不是环境故障；本地验证像素改动的方式见下文「像素基线」。

### 按分类运行浏览器态

`pnpm test:browser` 由 `ui/tooling/scripts/test-browser.mjs` 执行：先构建这个包的依赖，再运行它的用例，worker 数缺省为 `min(4, 核数 - 1)`。每个包各起一套 Chromium，同时运行多个包会在多核机器上拉起上百个页面，占满内存与 CPU，所以本机必须用 `--pkg` 写明一个包；CI 的一个分片可以点几个包，逐包串行。声明了 `test:browser` 脚本且有 `tests/browser` 目录的包都在其中：三个适配器之外还有 `core`、`designer-shell`、`position`。

```bash
pnpm test:browser --list                         # 各分类在每个包里的用例数
pnpm test:browser overlay --pkg=vue              # 只跑这个包里的这一类
pnpm test:browser form overlay --pkg=react       # 分类可以写几个
pnpm test:browser --pkg=position                 # 这个包的全部用例
pnpm test:browser overlay --pkg=vue --workers=2  # 调整 worker 数
pnpm test:browser overlay --pkg=vue --no-build   # 跳过依赖构建（刚 build 过时用）
pnpm test:browser overlay --pkg=vue -- -t Esc    # -- 之后的参数原样交给 vitest
```

分类与组件总览一致（`ui/scripts/component-docs.manifest.json`）：`general`、`layout`、`navigation`、`form`、`data-display`、`chart`、`feedback`、`overlay`、`ai`。用例文件名以某个组件名开头（取最长匹配）即归入该组件的分类；浮层主题的跨组件用例（`overlay-*`、各类 Portal、position 引擎）归 `overlay`；其余跨组件用例（全量无障碍、计算样式快照、像素基线、焦点环对账等）归 `shared`。CI 的分片里某个包失败不中断其余包，全部跑完后汇总。

### 浏览器态的项目划分

同一个 worker 里的用例文件共用一张页面，仿真状态会从上一个文件带到下一个文件。Vue 的 `vitest.browser.config.ts` 因此把浏览器态分成四个项目，按 `sequence.groupOrder` 先后运行：

| 项目 | 收哪些文件 | 为什么单独放 |
| --- | --- | --- |
| `vue-browser` | 其余全部 | 并行主池 |
| `vue-browser-a11y` | `a11y-light.spec.ts`、`a11y-dark.spec.ts` | 全量无障碍扫描是整包最重的一块，按主题拆成两份、单份约三分钟。单成项目后 CI 可以用 `--project` 把它挑出来独占一片，其余分片排除它；本地整包跑时与主池同组并行 |
| `vue-browser-touch` | 调用过 `Emulation.setTouchEmulationEnabled` 或 `coarsePointer()` 的文件，配置加载时自动扫出 | Linux 无头 Chromium 上，一张页面只要关过一次触屏仿真，`(pointer)` 与 `(hover)` 就永久变为 `none`，没有 CDP 入口改回来。挂在 `@media (hover: hover)` 下的悬停规则随之失效，同一 worker 里后续文件的悬停断言与像素基线会随机判红。Windows 上不走这条恢复路径，本机复现不出来 |
| `vue-browser-serial` | `overlay-open-budget.spec.ts`、`cartesian-budget.spec.ts` | 量主线程耗时，与整套并行时量到的是别的用例抢走的 CPU，放到最后单独串行 |

React 与 Web Components 同样把无障碍扫描单成 `react-browser-a11y`、`wc-browser-a11y`，其余用例在 `react-browser`、`wc-browser`。CI 的 `browser` job 用 `--project=*-a11y*` 与 `--project=!*-a11y*` 两种写法挑选，新增的项目名不带 `-a11y` 就自动落进常规分片。

媒介仿真（print、forced-colors 等）由 `tests/browser/setup.ts` 在每个文件开跑前复位；触屏仿真不能这样复位，复位本身就会让页面失去悬停能力。

## 一致性：一份规格驱动各适配器

规格（`ConformanceSuite`）声明组件的解剖部件、键盘表与用例；适配器各实现一个 `AdapterHarness`（挂载 fixture 树、获取事件、卸载）。运行器把同一份规格交给不同的 harness，逐帧采集归一化后的 `DomSnapshot` 并断言。规格放在 `ui/tooling/testing/src/suites/`，一个组件一份 `<组件>.suite.ts`；各适配器在自己的 `tests/conformance.spec.ts` 里逐个跑 `runConformance`。

fixture 是框架无关的树：

```ts
interface FixtureNode {
  part?: string; // 解剖 part 名，与 data-part 逐字相同
  tag?: string;
  text?: string;
  attrs?: Record<string, string>; // 业务属性，不含 aria- / data-scope / data-part
  children?: FixtureNode[];
}
```

快照也是归一化的：

```ts
interface DomSnapshot {
  parts: Record<string, PartSnapshot[]>; // part 名 → 全部实例（文档序）
  order: string[]; // 文档序，集合项带下标：['trigger', 'content', 'item[0]']
  activeElement: ActiveElementRef | null; // 焦点落在哪个 part、是否恰为该元素本身
  events: AdapterEvent[]; // 自上一帧起适配器对外派发的事件
  strayParts: string[]; // 带 data-scope 却不属于任何声明 part 的元素
}
```

`runParity` 把同一份规格串行交给两个 harness，逐帧做结构比对并打印差异：`ui/tooling/testing/runners/` 下的 `parity.spec.ts` 比 Vue 与 Web Components，`parity-react.spec.ts` 比 Vue 与 React。

### 五条契约不变量

这套判据依赖五条约束：

1. 规格零框架：套件只从 `@xihan-ui/core` / `@xihan-ui/headless` 取纯数据（解剖、键盘表、类型），不 import 任何框架；
2. 只断言归一化快照：断言对象只能是 `DomSnapshot`，不接触组件实例、内部 ref、`shadowRoot`；
3. 快照适配器无关：id 的具体值、`data-v-*` 等适配器痕迹在采集阶段抹除，IDREF 属性翻译为 `@part(...)`。无法抹除的差异即抽象泄漏；
4. 单实例文档：同一时刻文档内只有一个 harness 的一个挂载实例，卸载后该 scope 不得残留节点；
5. 状态断言归纯逻辑层：harness 不暴露当前状态机状态，`settle` 只等待可观察的 DOM 事实。

第 3 条是关键：适配器之间的差异无法在归一化中抹除，说明抽象存在泄漏，应修改的是库而不是测试。

### 分母外化

键盘规格表是可达性的分母。用例通过 `covers` 字段反查行 id，缺一行即套件失败。

键盘测试只能通过补充用例通过，不能修改分母。

### 全局配置与逐实例等价

`runConfigParity` 用同一批规格核对全局配置：组件根上声明了 `size`、`locale`、`disabled`、`translations` 中的哪几个，就把它们各写一次在实例上、再经全局配置（Vue 的 `provideXhConfig`、React 的 `XhConfigProvider`、Web Components 外包的 `<xh-config>`）给一次，两次渲出的文档必须逐字相同。哪些组件声明了哪些键取公开面基线的 `componentProps`；文案用英文包每一条换成带键名的标记。作者写结构与组件铺标准结构各比一次。`size` 同名不同义的组件（`SIZE_IS_NOT_AXIS`）不比 size，不吃作用域禁用的组件（`DISABLED_IS_NOT_SCOPED`，即滚动条）不比 disabled。

组件没把全局配置接进来时，全局值到不了它，两边在这里分岔：没经 `withXhConfig`（Web Components 是 `this.configured`）、桶名写错、读了原始 props，或者 React 交出去的 props 里缺了那个键（React 的 props 只有作者写了的键，全局值只垫进已有的键）。这一项比整份文档而不是 `DomSnapshot`：文案与按 locale 写的数字只在文本里。夹具看不出某个键（收起的浮层）时无从比较，按通过处理；还没定论的分歧登记在豁免表里，两边一致后豁免判过期。

Web Components 有两处与另两端不同：`<xh-config>` 不收 `disabled`，作用域禁用由字段集这类作用域经 `xhConfig` 沿祖先链压下来，harness 给外包的那一层补上 `disabled` 代替字段集；写在实例上的值会落成宿主的同名 attribute，那是作者写的标记，比较前从宿主的开头标签里去掉，外包的 `<xh-config>` 也不进快照。

### 服务端直出

`runSsrConformance(harness, suites, hooks, exemptions)` 拿同一批规格，把每份套件的默认 fixture 与各用例的初始入参去重后逐个直出成 HTML，再扫描标记里带 `data-scope` 的元素：直出抛异常、一个部件都没有、或缺了 fixture 声明的部件，都判失败。豁免分三张表（`throwExempt`、`emptyExempt`、`partExempt`），每条写明理由；豁免的组件能直出了即判过期，Vue 的那份是 `vueSsrExempt`。直出的标记不经浏览器解析，所以这批用例只在 node 宿主里跑。

## 无障碍

把一致性套件的 fixture 挂载到真实 Chromium，对初始态与各用例终态运行 axe，终态按形态签名去重。

存量违规登记在 `tooling/testing/src/a11y/known.ts`：命中已登记的规则不判失败，但一条都不再命中时判定登记过期：修复后必须从表中删除，不保留已不成立的豁免。当前登记的清单见[无障碍与键盘规格](./a11y#存量违规登记表)。

## 浮层定位

`runPositionEngine(engine, hooks, name)` 是一份引擎无关的契约：判据只认浮层最终出现在屏幕的位置，两个矩形都取视口坐标，因此不关心包含块关系与中间的 transform 层数。更换定位引擎实现后同样适用。

覆盖：十二种 placement 的贴边与对齐、offset、翻面与交叉轴避让（各配一条关闭后应当溢出的对照）、虚拟锚点、缩放与 transform 容器、文档滚动、容器滚动跟随、裁剪后的 `hidden`、尺寸变化重算、静置不空转、停止跟随后不再回调。

## 像素基线

计算样式不一致会被令牌快照拦截，结构错位会被一致性套件拦截，但值全部正确、外观仍然不同这一档没有其他判据覆盖：层叠顺序、私有槽的覆盖时机、两条规则的先后，只在最终位图上显现。像素基线负责这一档。

受管范围是母组件 `button` / `text-field` / `select` / `menu` / `popover` / `dialog` / `drawer` / `notification`（轻提示预设的一条），每件在五组轴上各出一张：`light×comfortable`、`dark×comfortable`、`light×compact`、`dark×compact`、`dark×more`。前四格是主题与密度的笛卡尔积；第五格是层叠最脆弱的一格：两块 `contrast` 取值块必须排在两个 `mode` 块之后，顺序错误即静默回归。`motion=reduce` 不在其中：静止帧与默认档没有差别，该轴由令牌快照与 `check-infinite-motion` 承担。

基线文件在 `packages/adapters/vue/tests/browser/__screenshots__/` 下，具体数量以该目录为准。

### 必须在容器中生成的原因

基线比对的是逐像素的位图。字体、字形栅格化与子像素平滑在 Windows 与 Linux 上不同，同一份 CSS 在两边渲染出的位图不同：在开发机上生成的基线，CI 上无法匹配。

字体是最大的不确定性：全库皮肤不定字体（`font-family: inherit`），sans 字体令牌只经可选的 `global.css` 落到根上、截图用例不引它，字体最终取文档根上的值。截图用例因此把根上的字体族按名字固定为 `DejaVu Sans`，不交给环境默认的 `sans-serif` 解析。因此基线的成立条件不止 Linux，还包括 `DejaVu Sans` 这个名字可以解析到，即安装了 `fonts-dejavu-core`：CI 的 `browser` job 中有一步专门安装它，删除该步骤基线会整体判红。

反过来，环境中多安装字体不影响基线：字体族按名字确定，默认 `sans-serif` 落到 Noto Sans 或其他字体，画面不变。核对字体时核对的是这个名字（`fc-match 'DejaVu Sans'`），不是默认 `sans-serif`。

```bash
pnpm visual:baseline                  # 校验：与库里的基线逐像素比对
pnpm visual:baseline --update         # 生成 / 更新基线并写回库里
pnpm visual:baseline --all            # 在容器里跑 Vue 的全部浏览器态用例，不只截图那一份
pnpm visual:baseline --spec <路径>    # 只跑一份用例，路径相对 packages/adapters/vue
```

这几条都在 `mcr.microsoft.com/playwright:v1.62.0-noble` 中运行，与 CI 使用同一套渲染栈。首次运行前先 `docker pull` 该镜像；镜像版本必须与 `pnpm-workspace.yaml` 中 `playwright` 的版本一致，浏览器二进制才配套。`--all` 也是在 Windows / macOS 上按 CI 的渲染栈复现悬停、触屏类随机红的办法。

运行器把仓库同步到容器内的工作副本再安装依赖，不使用宿主的 `node_modules`：宿主安装的是 win32-x64 原生二进制，容器内无法运行，而在容器内安装会覆盖宿主的副本。pnpm store 与工作副本都落在一个命名卷上，重复运行不重复安装。

校验模式下基线目录不挂载进容器，容器无法写入。修改基线只能显式使用 `--update`。

比对失败时，实际截图与差异图输出到 `packages/adapters/vue/.vitest/attachments/`（不入库）。CI 上同一批文件由失败的那一片作为 `visual-diffs-<分片>` artifact 输出（如 `visual-diffs-vue-2`），可下载逐张查看。

### 本地运行方式与固定失败项

`pnpm visual:baseline` 是本地唯一有效的入口，不使用宿主的渲染栈：源码同步进容器、依赖在容器内安装、用例在容器内运行，因此 Windows 与 macOS 上的结果与 CI 逐像素一致。前置条件只有 `docker pull`。

在本地跑 vue 的 `shared` 分类时，像素基线文件整文件判红：字体守卫在 `beforeAll` 中抛错，40 条用例全部 skipped，不生成任何位图，也不会在 `__screenshots__/` 下留下带 `-win32` 后缀的文件。在宿主上安装 DejaVu 无法解决：字体只是差异之一，字形栅格化与子像素平滑仍与 Linux 不同，比对结果没有意义。这条失败是预期结果，同一批浏览器态用例中的无障碍与浮层定位在宿主上照常通过。

修改皮肤的工作方式：

- 本地 `pnpm visual:baseline` 查看本次改动影响的截图，差异图在 `.vitest/attachments/` 下逐张打开；
- PR 的判据是 CI 的 `browser` job（按包与分片铺成矩阵），本地跑 vue 的 `shared` 分类时那条固定失败可以忽略；
- CI 失败时先下载对应分片的 `visual-diffs-<分片>` artifact 查看，确认是有意的视觉改动，再 `pnpm visual:baseline --update` 重新生成基线并提交。

字体族名、安装它的 apt 包、容器镜像与运行命令分散在用例、容器脚本、CI 与本页中，任何一处不一致都只表现为 40 张整体判红。`check-visual-baseline-env` 把四处对齐，并核对镜像版本与 `pnpm-workspace.yaml` 中 `playwright` 的版本一致、CI 的 `browser` job 中安装字体的步骤排在运行用例之前。

### 基线变更必须经人工审阅

基线的更新是无声的：`git diff` 只显示二进制文件变化，看不出变成了什么。任何人都可以 `--update`，把一次真实的视觉回归记录为新基线。

因此规则是：PR 中凡有 `__screenshots__/` 下的改动，作者必须逐张说明变更原因，审阅者必须打开图片查看。改动张数与改动理由不一致的 PR 不合并。

基线文件名带浏览器与平台后缀（`…-chromium-linux.png`），入库的只有 `linux` 一套。带其他平台后缀的文件不应出现（字体守卫会在生成之前拦截用例），出现时直接删除，不提交。

## 视觉样板性能预算

`pnpm visual:performance` 在与像素基线相同的 Playwright Linux 镜像中运行真实 Chromium，并把报告写到
`ui/packages/adapters/vue/.vitest/attachments/visual-performance.json`。这条用例不另建展示页：它直接复用
`visual-baseline.spec.ts` 的 Dialog `variant="blur"` 夹具与 800×520 视口，在对话框后方逐帧移动固定渐变背景，
让 `backdrop-filter` 参与真实合成。默认透明与 `data-transparency="reduce"` 交替采样，避免先后顺序把机器热态集中到某一档。

设备档固定为 `mcr.microsoft.com/playwright:v1.62.0-noble`、Chromium、800×520@1x、2 CPU、2 GiB，
并通过 CDP 对渲染进程施加 4× CPU throttle。每档先预热 30 帧，再采 120 帧，重复三轮。预算真源是
`tooling/scripts/visual/visual-performance-budget.json`；容器镜像版本继续与 `pnpm-workspace.yaml` 的 Playwright catalog 对齐。

报告与门禁包含：

- `requestAnimationFrame` 相邻回调的 p50 / p95 / 最大间隔；每帧都会改变背景绘制位置，这个间隔包含该帧排队、样式、绘制与合成对下一帧的影响，不把纯 JS 计时冒充 GPU 时间；
- W3C Long Tasks `PerformanceObserver` 给出的长任务数量、最大值与合计时长；
- 每个可见且计算样式含 `blur(...)` 的 `backdrop-filter` 元素，在视口内裁切后的面积之和。重叠材质逐层计数，因为每一层都要独立取样；`reduce` 档必须严格为 0；
- 10 次交替挂载/卸载后，强制 GC 前后的 CDP `Memory.getDOMCounters` 差值，作为 documents / DOM nodes / JS listeners 的资源留存代理。

这里不输出伪内存数。浏览器目前没有稳定的标准轨页面内存 API；候选
`measureUserAgentSpecificMemory()` 仍是 WICG 草案，且要求跨源隔离。测试页不为获取一个数字而伪造隔离条件，
报告如实记录候选 API 与 `crossOriginIsolated` 状态，并用上述 DOM 资源留存代理监测泄漏。长任务定义见
[W3C Long Tasks](https://www.w3.org/TR/longtasks-1/)，内存候选 API 的标准状态见
[WICG Measure Memory](https://wicg.github.io/performance-measure-memory/)。

第一次建立或有意重定预算时，必须先运行：

```bash
pnpm visual:performance --record
```

`--record` 只写真实报告、不判断 `limits`。至少检查一份完整报告后，才按实测值与明确余量修改预算真源；常规
`pnpm visual:performance` 执行红线。CI 运行后者。像素基线仍由 `pnpm visual:baseline` 守护，本项不自动更新任何 PNG。

包体积不在性能 JSON 里复制数字：JavaScript / 发布产物继续由 `.size-limit.json` 与 `pnpm size` 守护，逐皮肤 CSS
继续由 `.size-limit.css.json` 与 `check-skin-size` 守护。性能预算门禁反查这两份真源；修改本项不得提高既有阈值。

## 结构门禁

结构检查按职责分成十个模块，脚本放在 `ui/tooling/scripts/<模块>/` 下，执行顺序由 `ui/tooling/scripts/gate.modules.mjs` 决定。每一步都是独立子进程，串行执行：门禁脚本各自要读整份皮肤或整棵源码树，并发会把内存与磁盘占满。

```bash
pnpm gate                    # 全部模块，遇到第一处失败即停（CI 运行这一条）
pnpm gate overlay motion     # 只跑点名的模块，按清单里的先后
pnpm gate --list             # 列出模块、中文名与步数
pnpm gate --keep-going       # 失败不停，跑完汇总失败的步骤；可与模块名同用
```

某一步报红时，运行器会打出没过的那条命令，并提示只重跑这个模块：`pnpm gate <模块>`。

| 模块 | 中文名 | 管什么 |
| --- | --- | --- |
| `package` | 包与发布 | 运行时依赖只走 catalog / workspace 引用、版本锁步、子路径导出、headless 导出名、适配器的上下文与 props、包清单与角色、随包发布的文本不指向仓外文档 |
| `tokens` | 令牌与取值 | 令牌产物、组件令牌清单、层序与层号、令牌引用、共享槽、字面量与兜底、颜色字面量、语气对比度与语气令牌、图表配色、私有槽、禁用态对比、断点 |
| `skin` | 皮肤结构与环境档 | 皮肤入口与标记、选择器分桶、收起态、未定义元素守卫、逐份体积、解剖对齐、视觉轴声明、语气边界、占位文字、自动填充、容器作用域、浏览器硬底线、打印 / 高对比 / 安全区等环境档 |
| `visual` | 尺度、阶梯与家族配方 | 形状、间距、描边、字号、海拔、材质、面的边界、选中标记、交互阶梯、控件与面板尺寸、家族一致与豁免表、字形、图标尺寸、按压反馈、清空钮、命中区 |
| `overlay` | 浮层 | 浮层策略与坐标系、可用空间、定位层、缺省值、遮罩、箭头几何、落点、自绘滚动条 |
| `motion` | 动效 | 关键帧引用与登记、无限动效、动效原语、缓动、动效角色、`will-change`、布局动画、注意力闪烁、幅度、令牌同源、减弱动效通道、JS 计时、进退场成对、动效覆盖面 |
| `a11y` | 焦点、键盘与 ARIA | 聚焦环与它的承载面、焦点轮廓复位、按键重复、键盘套件、焦点上报与复位、ARIA 写法、内置文案 |
| `adapter` | 部件契约与三端接线 | 内联样式、Vue prop 缺省、三端计算样式一致、部件与字段接线、表单重置与模型、插槽类型、翻译槽、全局配置、`dir` 露出、React 覆盖面、原生事件、部件与状态词汇、死状态属性、CEM 覆盖、读口、标准结构与解剖、类型断言棘轮、脚手架登记点 |
| `docs` | 文档与示例 | 示例的多框架对齐、令牌与动效、设计语言、媒体占位、示例导入与编号、示例数、组件总览预览、示例滚动、原生控件、文档导入与文档数字 |
| `repo` | 仓库工程与发版 | 浏览器测试配置、类型检查范围与覆盖面、PR 模板、提交 scope、发版标签、changeset、像素基线环境与性能预算、文件头、脚本接线 |

改了哪一块先跑对应模块，提交前再跑一次全量。

`pnpm gate` 运行 142 项结构检查，它们检查的是判据无法覆盖的问题：静默失效、悬空承诺、未被命名的决策。每一项拦什么写在它脚本文件头的注释里，脚本按上表的模块放在 `ui/tooling/scripts/<模块>/` 下；`pnpm gate --list` 列出各模块与步数，门禁报红时的提示行会直接给出改法。

另有分层依赖检查与十三项单独的门禁：

```bash
pnpm boundaries   # 分层依赖 + 禁循环 + styles 不依赖 JS + 库包不引入第三方
pnpm gate:tokens  # 重新运行令牌生成后比对，修改源文件未运行生成会被拦截
pnpm gate:component-tokens # 重新生成组件令牌清单与类型后比对，并核对家族配方与组件文档的令牌表
pnpm gate:styled  # 重新生成皮肤的无层版产物后比对
pnpm gate:cem     # 重新生成自定义元素清单后比对
pnpm gate:docs    # 重新生成组件文档页后比对
pnpm gate:exports # 重新生成子路径导出后比对 package.json
pnpm gate:surface # 公开面基线：基线中有而当前没有的名字判失败
pnpm gate:demos   # 在真实 Chromium 中运行文档站的自定义元素示例
pnpm gate:demo-types # 文档站 React 示例逐份类型检查（读 icons 的 dist，先 build）
pnpm gate:publish # 逐包运行 publint 与 attw，校验 exports 条件与类型解析
pnpm gate:llms    # 文档站的机读资产：页数、组件数、令牌数与库对账，示例不得保留站点标签
pnpm gate:family  # 逐家族豁免表只减不增（条目数快照 + 键集合子集），并用临时夹具证七条家族门禁会红
pnpm gate:nuxt    # 本仓的包打出来装进 examples/nuxt，类型检查、构建并起服务检查首屏（在临时目录里装 Nuxt，先 build）
```

其中 `gate:component-tokens` 与 `gate:family` 也是 `pnpm gate` 里的步骤，单列出来是为了改到这一块时能单独跑。`gate:llms` 读取文档站的构建产物，运行前先在 `docs/` 下运行一次 `pnpm build`。

文档站是独立工作区，lint 也独立，在 `docs/` 下运行 `pnpm lint`。示例语料的引号与分号与库源码相反，规则固定在 `docs/eslint.config.js` 中：示例供使用者复制，不跟随库源码的写法。

`gate:publish` 按包声明的支持面校验：ESM-only、`engines.node >= 18`，不提供 CJS，也不承诺 node10 的旧式解析。

## 体积棘轮

```bash
pnpm size
```

80 条产物各有上限（gzip 后），超出即失败。预算一律按实测留一成余量。逐条限额的真源是 `ui/.size-limit.json`，具体数字以该文件为准。
量的是首屏同步加载的那一份：`pnpm size` 经 `ui/tooling/size-limit.config.mjs` 把动态 `import()` 的目标留在包外——使用者的打包器都会把它们切成按需块，首屏不下载（选择器开了 `virtual` 才加载虚拟化内核；浮层的消解层、焦点域、滚动锁、Portal 视觉桥、定位引擎与自绘滚动条第一次打开时才加载）。按需块自己另记一条，连同它的依赖一起称，同样受预算管。

## CI 上跑什么

CI（`.github/workflows/ci.yml`）按「吃不吃构建产物、要不要浏览器」拆成互不等待的 job，每个 job 自己装依赖、自己构建：

| job | 跑什么 |
| --- | --- |
| 改动范围 | `ci-changes.mjs` 判定这一轮是不是全是 Markdown 正文 |
| 静态门禁与 Lint | `pnpm gate`、`pnpm gate:tokens`、`pnpm gate:cem`、`pnpm gate:styled`、`pnpm lint`，PR 上再查提交信息 |
| 类型检查 | `pnpm typecheck` |
| 构建与产物 | `pnpm build` 之后：`gate:docs`、`gate:demo-types`、`gate:surface`、`boundaries`、`size`、`gate:exports`、`gate:publish` |
| 文档站与 Nuxt 示例 | 文档站 `pnpm lint` 与 `pnpm build`（编译示例、查站内死链），之后 `gate:llms`、`gate:nuxt` |
| 单测 | 按包分组：vue、headless、react、web-components 各一组，其余包一组 |
| 浏览器态 | vue 五片、react、web-components 与 position 合一片，三端的无障碍扫描各独占一片 |
| 性能预算与自定义元素示例 | `pnpm gate:demos`、`pnpm visual:performance` |

同一个 job 里互不依赖的步骤都带 `if: !cancelled()`：前一步红了后面照跑，一轮就能看全所有的红。

## 常见问题

::: details 本地跑 vue 的浏览器测试总有一条红，要修吗？
不用。那是像素基线文件在 Windows / macOS 上被字体守卫拦下，整文件判失败、40 条用例全部 skipped。验证画面改动用 `pnpm visual:baseline`。
:::

::: details 改了 headless，适配器的用例却没变化？
适配器读的是 headless 的 `dist/`。先 `pnpm --filter @xihan-ui/headless build`，或者用 `pnpm test vue` 让 turbo 先构建依赖。
:::

::: details 门禁说某个名字不在登记表里，直接跑 `*:update` 吗？
先读报红那条门禁的提示与脚本文件头，确认改动是有意的。新部件名先看能不能复用已有的词，确实要新词再 `pnpm vocab:update`；命中区与关环规则的登记理由要人补上；类型断言棘轮只许往下走。
:::

::: details 删了一个排除档的导出，`gate:surface` 也红了？
基线锁定的名字比政策承诺的范围宽。先 `pnpm surface:update`，changeset 按 patch / minor 记即可，见[版本与兼容性政策](./versioning#门禁覆盖范围)。
:::

## 相关

- [无障碍与键盘规格](./a11y)
- [浮层定位](./position)
- [版本与兼容性政策](./versioning)
- [架构总览](../overview#分层与依赖矩阵)
