来源：https://ui.docs.xihanfun.com/ai/mcp

# MCP Server

`xihan-ui mcp` 把 [CLI](./cli) 的查询能力以 MCP 工具的形式交给 AI 编程工具：智能体写 XiHan.UI 代码前自己调工具核对组件 API、取示例与令牌，不靠记忆。

## 是什么，解决什么问题

[Model Context Protocol](https://modelcontextprotocol.io)（MCP）是让 AI 应用连接外部工具与数据的开放协议：AI 工具作为客户端启动或连接一个服务端，读出它提供的工具清单，在对话中按需调用。协议本身与后端相关的概念（JSON-RPC、进程间通信等）在[开发框架的概念册](https://framework.docs.xihanfun.com/concepts/)里讲，这里只讲 XiHan.UI 的服务端怎么用。

XiHan.UI 的服务端由 `@xihan-ui/cli` 提供，数据与 CLI 是同一份：随 npm 包离线发布，与 CLI 同号。钉住与项目相同的版本，智能体查到的就是项目实际在用的 API。

> 图：智能体按配置启动 xihan-ui mcp 子进程，经 stdio 交换 JSON-RPC 消息，服务端从随包发布的离线数据里取答案

### 和 CLI、LLMs.txt 怎么选

| 方式 | 好处 | 代价 | 建议 |
| --- | --- | --- | --- |
| MCP Server | 智能体自己决定何时查、查什么；工具带参数结构，调用不易写错；版本可钉 | 需要工具支持 MCP，要写一次配置 | 工具支持 MCP 时首选 |
| [CLI](./cli) | 不用配置，人也能直接用；能 `migrate` | 智能体要能运行终端命令，且得知道有这些命令（写进[使用技能](./agents#使用技能)） | 不支持 MCP、但能跑命令的工具 |
| [LLMs.txt](./llms) | 只要能读网页 | 只对应最新发布版；体积大，占上下文 | 只能读网页的工具 |

## 快速开始

在项目根运行 `setup`，它会读出项目里装的 XiHan.UI 版本，把钉住这个版本的配置写进对应工具的配置文件：

```bash
npx -y @xihan-ui/cli setup --client claude   # 也可以是 cursor、vscode、codex
```

不想用 `setup` 时手写配置。多数工具认下面这种写法，只是文件位置不同（见[在各工具中配置](#在各工具中配置)）：

```json
{
  "mcpServers": {
    "xihan-ui": {
      "command": "npx",
      "args": ["-y", "@xihan-ui/cli@<版本>", "mcp"]
    }
  }
}
```

`<版本>` 写项目里装的 XiHan.UI 版本，看 `package.json` 或 `npm ls @xihan-ui/vue`。省略版本号时 `npx` 取最新版，查到的 API 可能比项目里装的新。运行需要 Node.js 18 或更高版本。

配好后重启或刷新 AI 工具，让它在对话里调一次 `xihan_ui_info` 查任意组件，能返回组件的产物与部件表就说明接通了。

## 服务端行为

| 项 | 实现 |
| --- | --- |
| 传输 | [stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)：从 stdin 逐行读 JSON-RPC 2.0 消息，逐行写响应；日志与提示只写 stderr |
| 协议修订 | `2025-11-25`、`2025-06-18`、`2025-03-26`、`2024-11-05`；客户端请求其中之一时照用，否则回最新的那一个 |
| 能力 | `tools` 与 `prompts`，`listChanged` 都是 `false`；不提供 resources |
| 支持的方法 | `initialize`、`ping`、`tools/list`、`tools/call`、`prompts/list`、`prompts/get`，以及 `notifications/initialized`、`notifications/cancelled` 两个通知 |
| 服务信息 | `serverInfo` 的 `name` 为 `xihan-ui`，`title` 为 `XiHan.UI`，`version` 是数据版本 |
| 错误 | 未知方法 `-32601`；未知工具、未知提示词或提示词缺参数 `-32602`；无法解析的 JSON `-32700`；不是合法的 JSON-RPC 请求 `-32600`；也接受批量数组。工具缺参数、参数类型不对或查不到组件不算协议错误，返回 `isError: true` 的结果，正文写明原因，查不到时附候选 |

`initialize` 的结果里带一段 `instructions`，告诉智能体先查证再写代码，并写明缺省示例写法；项目装的版本与数据版本不一致时，提示也附在这里，同时写到 stderr：

```json
{
  "protocolVersion": "2025-06-18",
  "capabilities": { "tools": { "listChanged": false }, "prompts": { "listChanged": false } },
  "serverInfo": { "name": "xihan-ui", "title": "XiHan.UI", "version": "6.0.1" },
  "instructions": "XiHan.UI 6.0.1 的离线知识库。写 XiHan.UI 代码前先用 xihan_ui_info 核对组件 API，用 xihan_ui_doc / xihan_ui_demo 取文档与示例，样式只用 xihan_ui_parts 与 xihan_ui_token 查得到的部件选择器与令牌。\n缺省示例写法：react。"
}
```

缺省示例写法在服务端启动时按**工作目录**识别：依赖里有哪个适配器就用哪个，识别规则与 CLI 相同（见 [CLI · 版本对齐](./cli#版本对齐)）。AI 工具通常在项目根启动服务端；识别不到时为 Vue，每次调用也可以用 `framework` 参数指定。

## 工具

全部工具都是只读的，`tools/list` 里标了 `readOnlyHint: true`、`openWorldHint: false`。返回值是一段 Markdown 文本，与 CLI 同名命令的 Markdown 输出相同。

| 工具 | 参数 | 返回 |
| --- | --- | --- |
| `xihan_ui_list` | `category`（分类标识或中文名）、`query`（关键字），都可省 | 按分类列出组件：标识、中文名、Vue / React 根组件名、自定义元素标签与状态 |
| `xihan_ui_info` | `component`（必填） | 组件 API：产物、部件、Props 与条目数据结构、事件、插槽、React 专有属性、状态、connect API、键盘、设计指引与示例清单 |
| `xihan_ui_doc` | `name`、`framework`，都可省 | 不传 `name` 时列出组件页以外的文档页；传组件名或站内路径时返回那一页的完整 Markdown，示例按写法内联 |
| `xihan_ui_demo` | `component`（必填）、`name`、`framework` | 不传 `name` 时列出示例；传序号（从 1 起）、文件基名或标题时返回源码 |
| `xihan_ui_token` | `query`、`component`，都可省 | 传 `query` 按名字片段查全局令牌；传 `component` 列它的覆盖槽；都不传时列出令牌族 |
| `xihan_ui_parts` | `component`（必填） | 部件选择器、数据属性与状态取值、ARIA、组件覆盖槽 |
| `xihan_ui_design_md` | 无 | 缺省主题的 [design.md](./design-md) |
| `xihan_ui_changelog` | `from`、`to`、`keyword`，都可省 | 只传 `from` 取这一版；传 `from` 与 `to` 取两版之间（不含 `from`、含 `to`）；都不传取最近一版；`keyword` 只留提到它的条目 |

- `component` 可以写标识、PascalCase、导出名、标签或中文名，规则见 [CLI · 组件名与页面路径](./cli#组件名与页面路径)。
- `framework` 取 `vue`、`react`、`web-components`。
- 参数结构声明了 `additionalProperties: false`；服务端只读认得的参数，类型不对（如传了数字）时返回 `isError` 的结果。

一次调用与返回：

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": { "name": "xihan_ui_demo", "arguments": { "component": "switch", "name": "1", "framework": "web-components" } }
}
```

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [{
      "type": "text",
      "text": "# Switch · 基础用法（Web Components）\n\n不传 checked 即为非受控，开关自行维护状态\n\n```html\n<xh-switch>\n  <button data-xh-part=\"root\">…"
    }]
  }
}
```

查不到时不是协议错误，而是一条 `isError: true` 的结果，正文带上候选，智能体可以据此自己改正：

```json
{ "content": [{ "type": "text", "text": "没有名为「swich」的组件。用 list 查看全部组件。\n\n候选：\n- Switch（switch）" }], "isError": true }
```

## 提示词

| 提示词 | 参数 | 内容 |
| --- | --- | --- |
| `xihan-ui-expert` | 无 | 以 XiHan.UI 专家身份工作：写明当前项目的写法，要求先调工具查证，正文是包内的[使用技能](./agents#使用技能)（去掉文件头） |
| `xihan-ui-page-generator` | `description`（必填，页面要做什么）、`framework`（可省） | 按描述搭一整页：先读 design.md 与组件清单，逐个组件查 API 与示例，布局用布局组件与间距令牌，最后交付完整代码与要装的包 |

提示词在支持的工具里通常以斜杠命令或提示词菜单的形式出现，怎么调出来看各工具的说明。

## 在各工具中配置

下面只列 `setup` 写出的内容与各工具官方文档写明的位置。写法里的 `<版本>` 一律换成项目里装的版本。

### Claude Code

项目级配置写在项目根的 `.mcp.json`，提交进仓库后团队共用。`setup --client claude` 写的就是这个文件，并把技能写到 `.claude/skills/xihan-ui/SKILL.md`。也可以用 Claude Code 自己的命令添加：

```bash
claude mcp add --scope project xihan-ui -- npx -y @xihan-ui/cli@<版本> mcp
```

在 Windows 上，`setup` 给 Claude Code 写的启动命令经 `cmd /c` 调 `npx`：

```json
{
  "mcpServers": {
    "xihan-ui": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@xihan-ui/cli@<版本>", "mcp"]
    }
  }
}
```

其余作用域与审批流程见 [Claude Code 的 MCP 文档](https://docs.anthropic.com/en/docs/claude-code/mcp)。

### Cursor

`setup --client cursor` 把通用写法写进项目的 `.cursor/mcp.json`（`mcpServers` 键），技能写到 `.agents/skills/xihan-ui/SKILL.md`。

### VS Code

`setup --client vscode` 写的是 `.vscode/mcp.json`，顶层键是 `servers`，条目带传输类型：

```json
{
  "servers": {
    "xihan-ui": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@xihan-ui/cli@<版本>", "mcp"]
    }
  }
}
```

VS Code 的 [MCP 配置参考](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) 把 `.vscode/mcp.json` 列为编辑器托管的格式；给 Copilot 新建配置时，它建议用顶层 `mcpServers` 的两个位置：团队共用写工作区根的 `.mcp.json`，个人用写 `~/.copilot/mcp-config.json`（设了 `COPILOT_HOME` 时在它下面）。写法如下：

```json
{
  "mcpServers": {
    "xihan-ui": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@xihan-ui/cli@<版本>", "mcp"]
    }
  }
}
```

### Codex

Codex 的 MCP 配置在 `~/.codex/config.toml`，受信任的项目也可以写在项目的 `.codex/config.toml`，每个服务一张 `[mcp_servers.<名字>]` 表。`setup --client codex` 不改这个文件，只打印要加的片段，并把技能写到 `.agents/skills/xihan-ui/SKILL.md`：

```toml
[mcp_servers.xihan-ui]
command = "npx"
args = [
  "-y",
  "@xihan-ui/cli@<版本>",
  "mcp"
]
```

Codex 会读 `initialize` 返回的 `instructions` 作为这个服务的使用说明。更多选项见 [Codex 的 MCP 文档](https://developers.openai.com/codex/mcp)。

### 其他客户端

任何支持 stdio 传输的 MCP 客户端，按它自己的配置位置填入同一组启动命令即可：命令 `npx`，参数 `-y`、`@xihan-ui/cli@<版本>`、`mcp`。

## 嵌进自己的程序

服务端的几个部件都从包的主入口导出，可以接进自建的智能体或网关：

| 导出 | 用法 |
| --- | --- |
| `serveStdio(options, input?, output?)` | 在任意可读、可写流上跑服务端，输入结束时 resolve |
| `handleMessage(message, options)` | 处理一条已解析的 JSON-RPC 消息，返回响应；通知返回 `undefined` |
| `TOOLS` | 工具定义：`name`、`title`、`description`、`inputSchema` 与 `run(args, context)` |
| `PROMPTS` | 提示词定义：`name`、`title`、`description`、`arguments` 与 `render(args, context)` |
| `PROTOCOL_VERSIONS` | 受支持的协议修订，新的在前 |

`options` 是 `{ context: { knowledge, framework }, version, instructions }`，`knowledge` 用 `loadKnowledge()` 读出。不走 stdio、直接在进程内调用：

```ts
import { handleMessage, loadKnowledge } from "@xihan-ui/cli";

const knowledge = loadKnowledge();
const options = {
  context: { knowledge, framework: "vue" as const },
  version: knowledge.meta.version,
  instructions: "",
};

const response = handleMessage({
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: { name: "xihan_ui_token", arguments: { query: "shape-control" } },
}, options);
// response.result.content[0].text 是一张令牌表：--xh-shape-control 取 var(--xh-radius-md)，展开后 8px
```

## 大型项目建议

- **配置进仓库、版本钉死**：项目级配置（`.mcp.json`、`.cursor/mcp.json` 等）提交进仓库，团队成员拉下代码即可用；升级 XiHan.UI 时重跑一次 `setup` 更新钉住的版本，与依赖升级放在同一个提交里。
- **CI 里核对**：`npx -y @xihan-ui/cli setup --client <客户端> --check` 在配置缺失、版本没跟上或技能文件被改过时以 `1` 退出。
- **一个仓库一套版本**：XiHan.UI 的各包要求同版本安装（见[版本与兼容性政策](/guide/versioning)），一个仓库里多个前端时让它们用同一版本，一份 MCP 配置就够。确实做不到时，用 `--pin` 按版本分别写配置，并给手写的第二份起不同的服务名。
- **少下载、可离线**：把 `@xihan-ui/cli` 装成项目的开发依赖。[`npx`](https://docs.npmjs.com/cli/v11/commands/npx) 只在项目依赖里没有所需的包时才去下载，版本对得上时直接用 `node_modules` 里的那份，配置不用改。

## 常见问题

**工具清单里没有 `xihan_ui_*`。** 先在终端里跑一遍配置里的命令（如 `npx -y @xihan-ui/cli@<版本> --version`），确认 Node.js 与网络正常；再看 AI 工具的 MCP 日志。

**示例总是 Vue 写法。** 服务端启动时的工作目录里识别不到适配器。确认 `package.json` 依赖了 `@xihan-ui/react` 或 `@xihan-ui/web-components`，或在调用时传 `framework`。

**查到的 API 与项目不一致。** 配置里没钉版本或钉错了版本。`initialize` 的 `instructions` 与 stderr 里会有版本不一致的提示；重跑 `setup` 即可。

**能读文档资源吗？** 不能。服务端只提供工具与提示词，文档页经 `xihan_ui_doc` 取。

## 延伸阅读

- [CLI 与迁移](./cli) · [For Agents](./agents) · [LLMs.txt](./llms) · [design.md](./design-md)
- MCP 规范：[工具](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [提示词](https://modelcontextprotocol.io/specification/2025-11-25/server/prompts) · [生命周期](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle)
