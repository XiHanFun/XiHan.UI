/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 命令行入口：解析参数、分派命令、按 markdown 或 json 输出。

import type { Framework, Knowledge } from './knowledge'
import type { Client, SetupMode } from './setup'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { FRAMEWORKS, loadKnowledge, parseFramework } from './knowledge'
import { serveStdio } from './mcp'
import { migrateProject, renderMigration } from './migrate'
import { LATEST_MAJOR, migrationsBetween } from './migrations'
import { detectProject, versionNotice } from './project'
import { componentParts, demoSource, listComponents, listPages, queryChangelog, QueryError, queryTokens, requireComponent, resolveDoc } from './query'
import { renderChangelog, renderDemo, renderDemoList, renderDoc, renderInfo, renderList, renderPages, renderParts, renderTokens } from './render'
import { applyAction, checkAction, CLIENTS, describeAction, planSetup, SETUP_MODES } from './setup'
import { ArgumentError } from './tools'

const HELP = `xihan-ui —— XiHan.UI 的离线知识库与 MCP 服务端

用法：xihan-ui <命令> [参数] [选项]

查询
  list [--category <分类>] [--query <关键字>]   按分类列出组件
  info <组件>                                    组件 API：产物、部件、Props、事件、插槽、状态、键盘
  doc [<组件|页面>]                              完整文档，示例按写法内联；不带参数列出指南页
  demo <组件> [<示例>]                           列出示例或输出示例源码
  token [<关键字>] [--component <组件>]          设计令牌与组件覆盖槽
  parts <组件>                                   部件选择器、数据属性与覆盖槽
  design.md                                      设计语言文档
  changelog [<版本> [<版本>]] [--keyword <词>]   更新日志，两个版本时取区间

迁移
  migrate <从版本> <到版本> [<路径>...]          按每个 major 的规则改写源码：导入、组件、属性、事件、部件、元素、
        [--dry-run] [--check]                    CSS 变量与关键帧的改名；改不了的报出位置。路径缺省为当前目录，
                                                 --dry-run 只列出不写回，--check 有要改的就以 1 退出

集成
  mcp                                            以 stdio 启动 MCP 服务端
  setup --client <${CLIENTS.join('|')}>   写入 MCP 配置与技能
        [--mode <${SETUP_MODES.join('|')}>] [--pin <版本>] [--dry-run] [--check]

选项
  --framework <vue|react|web-components>   示例写法，缺省取项目里装的适配器
  --format <markdown|json>                 输出格式，缺省 markdown
  -v, --version                            打印版本
  -h, --help                               打印本帮助

组件名可写标识（date-picker）、PascalCase（DatePicker）、导出名（XhDatePickerRoot）、标签（xh-date-picker）或中文名。`

class UsageError extends Error {}

/** 命令行的输入输出环境，缺省为当前进程。 */
export interface CliEnvironment {
  readonly stdout: (text: string) => void
  readonly stderr: (text: string) => void
  /** 离线数据目录，缺省为包内 data/。 */
  readonly dataDir?: string
  /** 识别项目所用的目录，缺省为 process.cwd()。 */
  readonly cwd?: string
}

const defaultEnvironment: CliEnvironment = {
  stdout: text => process.stdout.write(`${text}\n`),
  stderr: text => process.stderr.write(`${text}\n`),
}

/** 取必需的位置参数，没给就抛 UsageError 并带上用法。 */
function requireArg(value: string | undefined, usage: string): string {
  // 没给这个参数
  if (!value)
    throw new UsageError(`缺少参数。用法：xihan-ui ${usage}`)
  return value
}

/** 解析 --framework；没给用缺省（由项目检测得出），写错抛 UsageError。 */
function pickFramework(value: string | undefined, fallback: Framework): Framework {
  // 没写 --framework：用缺省
  if (value === undefined)
    return fallback
  const framework = parseFramework(value)
  // 认不出的写法
  if (!framework)
    throw new UsageError(`--framework 只能是 ${FRAMEWORKS.join(' / ')}，收到 ${value}`)
  return framework
}

interface Result {
  readonly markdown: string
  readonly json: unknown
}

/** 把一条查询命令分派到对应的查询函数，同时给出 markdown 与 json 两种输出。 */
function query(command: string, positionals: readonly string[], values: Record<string, string | boolean | undefined>, knowledge: Knowledge, framework: Framework): Result {
  const str = (key: string): string | undefined => (typeof values[key] === 'string' ? values[key] as string : undefined)
  // 按命令名分派；命令名不认识时抛 UsageError
  switch (command) {
    case 'list': {
      const groups = listComponents(knowledge, { category: str('category'), query: str('query') })
      return { markdown: renderList(knowledge, groups), json: groups }
    }
    case 'info': {
      const entry = requireComponent(knowledge, requireArg(positionals[0], 'info <组件>'))
      return { markdown: renderInfo(knowledge, entry), json: entry }
    }
    case 'doc': {
      // 没给页面路径：列出全部文档页（json 里不带正文）
      if (!positionals[0]) {
        const pages = listPages(knowledge).map(({ markdown: _, ...page }) => page)
        return { markdown: renderPages(knowledge, listPages(knowledge)), json: pages }
      }
      const doc = resolveDoc(knowledge, positionals[0], framework)
      return { markdown: renderDoc(doc), json: doc }
    }
    case 'demo': {
      const entry = requireComponent(knowledge, requireArg(positionals[0], 'demo <组件> [<示例>]'))
      // 没给示例名：列出该组件的全部示例，给了才输出示例源码
      if (!positionals[1])
        return { markdown: renderDemoList(entry), json: entry.demos }
      const demo = demoSource(knowledge, entry, positionals[1], framework)
      return { markdown: renderDemo(demo), json: { component: entry.id, framework: demo.framework, ...demo.demo, source: demo.source } }
    }
    case 'token': {
      const result = queryTokens(knowledge, { query: positionals[0], component: str('component') })
      return { markdown: renderTokens(result), json: result.kind === 'component' ? { kind: result.kind, component: result.component.id, tokens: result.tokens } : result }
    }
    case 'parts': {
      const { component } = componentParts(knowledge, requireArg(positionals[0], 'parts <组件>'))
      const { id, parts, requiredParts, dataAttributes, aria, componentTokens } = component
      return { markdown: renderParts(component), json: { id, parts, requiredParts, dataAttributes, aria, componentTokens } }
    }
    // design.md 与 design-md 两种写法等价
    case 'design.md':
    case 'design-md': {
      const markdown = knowledge.designMd()
      return { markdown, json: { markdown } }
    }
    case 'changelog': {
      const sections = queryChangelog(knowledge, { from: positionals[0], to: positionals[1], keyword: str('keyword') })
      return { markdown: renderChangelog(sections), json: sections }
    }
    // 命令不认识
    default:
      throw new UsageError(`未知命令：${command}。xihan-ui --help 查看全部命令`)
  }
}

/** 版本写法（4、4.2.0、v4、^4.2.0）取 major。 */
function majorOf(version: string | undefined, usage: string): number {
  const match = /^\D*(\d+)/.exec(requireArg(version, usage))
  // 版本写法里取不出数字
  if (!match)
    throw new UsageError(`版本写法认不出：${version}。用法：xihan-ui ${usage}`)
  return Number(match[1])
}

/** 执行 migrate：核对版本方向，取两版之间的迁移规则，按路径改写（或只扫描），输出报告，--check 时据结果定退出码。 */
function runMigrate(positionals: readonly string[], values: Record<string, string | boolean | undefined>, out: CliEnvironment): number {
  const usage = 'migrate <从版本> <到版本> [<路径>...]'
  const from = majorOf(positionals[0], usage)
  const to = majorOf(positionals[1], usage)
  const latest = LATEST_MAJOR
  // 目标版本不比起始版本新
  if (to <= from)
    throw new UsageError(`到版本（${to}）要比从版本（${from}）新`)
  // 目标版本超过现有的最新一套规则
  if (to > latest)
    throw new UsageError(`最新的一套迁移规则是 ${latest}.0，没有到 ${to}.0 的规则`)
  // 取起始到目标之间每一档的迁移规则
  const migrations = migrationsBetween(from, to)
  // 路径缺省为当前目录；--dry-run 与 --check 只扫描不写盘
  const report = migrateProject({
    migrations,
    from,
    to,
    paths: positionals.length > 2 ? positionals.slice(2) : ['.'],
    cwd: out.cwd ?? process.cwd(),
    write: !values['dry-run'] && !values.check,
  })
  // 输出报告：json 或可读文本
  out.stdout(values.format === 'json' ? JSON.stringify(report, null, 2) : renderMigration(report))
  // --check 且还有待改动的文件：退出码 1，供 CI 判断是否迁移完
  return values.check && report.files.some(file => file.edits > 0) ? 1 : 0
}

/** 执行 setup：校验参数，找到项目根，规划要写的配置动作，--check 只核对、其余逐个落地。 */
function runSetup(values: Record<string, string | boolean | undefined>, knowledge: Knowledge, out: CliEnvironment): number {
  const client = values.client
  // 必须指定客户端，且是支持的几种之一
  if (typeof client !== 'string' || !CLIENTS.includes(client as Client))
    throw new UsageError(`--client 只能是 ${CLIENTS.join(' / ')}`)
  const mode = (typeof values.mode === 'string' ? values.mode : 'both') as SetupMode
  // 配置范围不认识
  if (!SETUP_MODES.includes(mode))
    throw new UsageError(`--mode 只能是 ${SETUP_MODES.join(' / ')}`)
  const project = detectProject(out.cwd)
  // 找不到项目根：没法决定配置写到哪
  if (!project.root)
    throw new UsageError('当前目录不在 git 仓库里，向上也找不到 package.json，在项目根目录里运行 setup')
  // 固定的版本取 --pin，其次项目里已装的版本，最后是知识库自带的版本
  const version = typeof values.pin === 'string' ? values.pin : project.installedVersion ?? knowledge.meta.version
  const actions = planSetup({ client: client as Client, mode, root: project.root, version, platform: process.platform })

  // --check：只核对，不写任何东西
  if (values.check) {
    const problems = actions.map(checkAction).filter((p): p is string => p !== undefined)
    // 有没就绪的项：逐条写到 stderr，退出码 1
    if (problems.length) {
      for (const problem of problems)
        out.stderr(`✗ ${problem}`)
      return 1
    }
    out.stdout(`✓ ${client} 的 XiHan.UI 配置已就绪（@xihan-ui/cli@${version}）`)
    return 0
  }
  // 逐个落地动作；--dry-run 只描述不执行
  for (const action of actions) {
    // 不是 --dry-run 才真正执行
    if (!values['dry-run'])
      applyAction(action)
    out.stdout(`${values['dry-run'] || action.kind === 'print' ? '' : '✓ '}${describeAction(action)}`)
  }
  return 0
}

/** 运行一次命令行，返回退出码；mcp 命令在输入流结束后返回。 */
export async function runCli(argv: readonly string[], environment: Partial<CliEnvironment> = {}): Promise<number> {
  const out: CliEnvironment = { ...defaultEnvironment, ...environment }
  // 命令行参数不合法：打印错误与帮助，退出码 2
  let parsed
  try {
    parsed = parseArgs({
      args: [...argv],
      allowPositionals: true,
      strict: true,
      options: {
        'category': { type: 'string' },
        'query': { type: 'string' },
        'component': { type: 'string' },
        'keyword': { type: 'string' },
        'framework': { type: 'string' },
        'format': { type: 'string' },
        'client': { type: 'string' },
        'mode': { type: 'string' },
        'pin': { type: 'string' },
        'dry-run': { type: 'boolean' },
        'check': { type: 'boolean' },
        'version': { type: 'boolean', short: 'v' },
        'help': { type: 'boolean', short: 'h' },
      },
    })
  }
  catch (error) {
    out.stderr(`${(error as Error).message}\n\n${HELP}`)
    return 2
  }
  const { values, positionals } = parsed
  const [command, ...rest] = positionals

  // 要求帮助，或既没有命令也没要版本：打印帮助
  if (values.help || (!command && !values.version)) {
    out.stdout(HELP)
    return 0
  }

  // 各命令的统一出错出口在最后的 catch
  try {
    // 迁移只读规则，不读离线知识库
    if (command === 'migrate') {
      // migrate 的输出格式只认 markdown 与 json
      if (values.format !== undefined && values.format !== 'markdown' && values.format !== 'json')
        throw new UsageError(`--format 只能是 markdown / json，收到 ${values.format}`)
      return runMigrate(rest, values, out)
    }
    // 其余命令都要读离线知识库
    const knowledge = loadKnowledge(out.dataDir)
    // 只要版本号：输出知识库版本
    if (values.version) {
      out.stdout(knowledge.meta.version)
      return 0
    }
    // 示例写法依次取 --framework、项目里检测到的框架、vue
    const project = detectProject(out.cwd)
    const framework = pickFramework(values.framework, project.framework ?? 'vue')
    // 项目已装版本与知识库版本不一致时给的提示
    const notice = versionNotice(project, knowledge.meta.version)

    // mcp：起一个 stdio 服务，输入流结束才返回
    if (command === 'mcp') {
      const instructions = [
        `XiHan.UI ${knowledge.meta.version} 的离线知识库。写 XiHan.UI 代码前先用 xihan_ui_info 核对组件 API，用 xihan_ui_doc / xihan_ui_demo 取文档与示例，样式只用 xihan_ui_parts 与 xihan_ui_token 查得到的部件选择器与令牌。`,
        `缺省示例写法：${framework}。`,
        ...(notice ? [notice] : []),
      ].join('\n')
      // 版本提示写到 stderr，stdout 留给协议数据
      if (notice)
        out.stderr(notice)
      await serveStdio({ context: { knowledge, framework }, version: knowledge.meta.version, instructions })
      return 0
    }
    // setup：写客户端配置
    if (command === 'setup')
      return runSetup(values, knowledge, out)

    const format = values.format ?? 'markdown'
    // 输出格式只认 markdown 与 json
    if (format !== 'markdown' && format !== 'json')
      throw new UsageError(`--format 只能是 markdown / json，收到 ${format}`)
    const result = query(command!, rest, values, knowledge, framework)
    // 版本提示写到 stderr，不混进结果
    if (notice)
      out.stderr(notice)
    out.stdout(format === 'json' ? JSON.stringify(result.json, null, 2) : result.markdown)
    return 0
  }
  catch (error) {
    // 出错出口：查不到（组件、页面等）退出码 1，并列出候选
    if (error instanceof QueryError) {
      out.stderr(error.message)
      // 有候选才打印
      if (error.suggestions.length)
        out.stderr(`候选：\n${error.suggestions.map(s => `  ${s}`).join('\n')}`)
      return 1
    }
    // 用法或参数错误：退出码 2
    if (error instanceof UsageError || error instanceof ArgumentError) {
      out.stderr(error.message)
      return 2
    }
    // 其余未预期的错误：打印信息，退出码 1
    out.stderr((error as Error).message)
    return 1
  }
}
