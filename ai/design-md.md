来源：https://ui.docs.xihanfun.com/ai/design-md

# design.md

[`design.md`](https://ui.docs.xihanfun.com/design.md) 是给 AI 设计与编码工具读的视觉语言文件：用机读的令牌加一段段规则，描述 XiHan.UI 缺省主题（浅色 · 舒适密度 · 基础对比度）的颜色、排版、间距、圆角、组件样式与禁忌，让工具生成的界面落在 XiHan.UI 的视觉体系里。

## 是什么

文件遵循 [DESIGN.md 格式规范](https://github.com/google-labs-code/design.md)（目前是 `alpha` 版）。这个格式把一份设计体系写成两层：

- **YAML 头**：机读的设计令牌，给出确切取值。
- **Markdown 正文**：按固定顺序分节的设计理由，告诉工具这些值为什么这样取、该怎么用。

它解决的问题是：让 AI 生成整页界面时，不只知道有哪些组件，还知道页面该是什么气质、哪里该用品牌色、阴影什么时候用、圆角怎么配。组件 API 这类事实问题不归它管，归 [CLI](./cli) 与 [MCP Server](./mcp)。

| 适合 | 不适合 |
| --- | --- |
| 让 AI 生成整页界面或页面草图时作为视觉约束 | 查组件的属性、部件与事件 |
| 让设计类工具理解缺省主题与组件形态 | 改过品牌色或令牌的项目照抄里面的取值 |
| 做「这里该用什么颜色、圆角、阴影」这类取舍 | 代替[设计](/design/)一册的完整规范 |

## 内容从哪里来

> 图：design.md 由同一个生成器从令牌取值拼出：CLI 构建时写进包内数据，文档站构建时写到站点根目录

design.md 不是手写的。生成器按一张固定的角色表从 `@xihan-ui/tokens` 的令牌里取值：沿 `var()` 一路展开到字面量，圆角档的 `calc()` 换算成像素，再拼出 YAML 头与正文。令牌改了值，它跟着变；令牌改了名而生成器没跟上时，构建直接失败，不会产出引用不存在令牌的文件。

同一个生成器有两个出口：

| 出口 | 何时生成 | 对应版本 | 怎么取 |
| --- | --- | --- | --- |
| 文档站 `/design.md` | 文档站构建 | 最新发布版 | 直接访问网址 |
| `@xihan-ui/cli` 包内数据 | CLI 构建、随包发布 | 与 CLI 同号 | `xihan-ui design.md`，或 MCP 工具 `xihan_ui_design_md` |

## 文件内容

开头的 YAML 头：

```md
---
version: alpha
name: XiHan.UI
description: 'XiHan.UI <版本> 缺省主题（浅色 · 舒适密度 · 基础对比度）的设计语言：中性克制、描边分界、4px 网格、令牌驱动。'
colors:
  primary: 'oklch(0.557 0.216 277)'
  primary-hover: 'oklch(0.498 0.196 277)'
  ……
rounded:
  ……
  inset: '4px'
  control: '8px'
  surface: '8px'
  overlay: '8px'
  sheet: '10px'
spacing:
  ……
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    typography: '{typography.label}'
    rounded: '{rounded.control}'
    height: '{spacing.control-md}'
    padding: '0 16px'
  ……
---
```

| 键 | 内容 | 取自 |
| --- | --- | --- |
| `colors` | 品牌色的静息、悬停、按下与淡底，页面与承载面，字段底，中性淡底各档，前景各档与禁用，描边各档与控件悬停描边，焦点环，状态色（success、warning、info、danger），遮罩 | `--xh-bg-*`、`--xh-fg-*`、`--xh-border-*`、`--xh-ring-focus` 等语义令牌 |
| `typography` | display、三级标题、正文、标签、次级、说明与代码的字族、字号、字重与行高 | `--xh-text-*`、`--xh-leading-*`、`--xh-font-*`；正文字族写系统字栈，代码取 `--xh-font-family-mono` |
| `rounded` | 圆角阶梯（none 到 full）与形状角色（inset、control、surface、overlay、sheet） | `--xh-radius-*`、`--xh-shape-*` |
| `spacing` | 4px 网格的间距阶梯、sm / md / lg 控件高与粗指针命中区 | `--xh-space-*`、`--xh-control-h-*`、`--xh-control-hit-coarse` |
| `components` | 主按钮与幽灵按钮及其悬停、按下，输入框与聚焦，卡片、菜单与菜单项悬停、选中的列表项、对话框、文字提示、徽标 | 引用前面的令牌，如 `{colors.primary}`、`{rounded.control}` |

正文按格式规范的顺序分节：Overview、Colors、Typography、Layout、Elevation & Depth、Shapes、Components、Do's and Don'ts，最后多一节 Customization（格式规范要求工具保留不认识的小节）。正文是[设计](/design/)一册的浓缩：中性克制、边界由描边承担、4px 网格、圆角由一颗种子派生、阴影只表达抬升、组件先归族再取样式、公共视觉轴只有 `size`、`variant` 与 `tone`；Customization 讲怎样改品牌色、视觉环境、全局令牌与组件覆盖槽。

## 快速开始

**在线读取**：让工具直接访问文件地址。

```text
阅读 https://ui.docs.xihanfun.com/design.md，按其中的 XiHan.UI 视觉语言生成界面。
```

**用 CLI 取一份进项目**：版本与 CLI 一致，可以提交进仓库，工具不联网也能读。

```bash
npx -y @xihan-ui/cli@<版本> design.md > DESIGN.md
```

**经 MCP 取**：接入 [MCP Server](./mcp) 后调用 `xihan_ui_design_md`；提示词 `xihan-ui-page-generator` 搭页面时第一步就是读它。

## 项目改过主题时

design.md 只描述缺省主题。项目用 `registerBrand` 换了品牌色、改写了语义令牌或组件覆盖槽之后，里面的取值就不再是项目的实际外观：

- **写代码时引用令牌，不抄取值**：样式里写 `var(--xh-bg-brand)`，不写 design.md 里的 `oklch(…)`。令牌名用 `xihan-ui token <关键字>` 查，见[设计令牌与主题](/guide/theme)。
- **规则仍然适用**：正文里的视觉规则（描边分界、阴影只表达抬升、品牌淡底只表示选中）与主题无关，换了品牌色照样成立。
- **需要给工具一份项目自己的 DESIGN.md**：以生成的文件为底稿，只改 `colors` 等取值与 `name`、`description`，保留正文。品牌色在[主题设计器](/design/theme-designer)里调好，每支令牌在这套设置下的实际取值用[令牌浏览器](/design/token-browser)查，作为替换的依据。

## 大型项目建议

- **按版本留档**：把 `xihan-ui design.md` 的输出提交进仓库，升级 XiHan.UI 时与依赖一起重新生成，diff 里能看到视觉令牌的变化。
- **多品牌**：每个品牌一份 DESIGN.md，共用正文、只换 YAML 头里的取值，文件名或目录区分品牌，并在项目规则里写明生成哪个品牌的界面时读哪一份。
- **和技能分工**：[使用技能](./agents#使用技能)管「怎么写代码」，design.md 管「界面该长什么样」；生成整页界面时两样都给。

## 常见问题

**design.md 里的颜色和我页面上的不一样。** 项目改过主题，或者页面处于深色、紧凑、高对比等环境。design.md 只描述缺省档。

**`description` 里的版本号和项目不一样。** 文档站上的对应最新发布版；要和项目一致，用钉住版本的 CLI 取。

## 延伸阅读

- [设计体系](/design/) · [设计令牌与主题](/guide/theme) · [主题设计器](/design/theme-designer) · [设计令牌的概念](/concepts/design-tokens)
- [For Agents](./agents) · [LLMs.txt](./llms) · [CLI 与迁移](./cli)
