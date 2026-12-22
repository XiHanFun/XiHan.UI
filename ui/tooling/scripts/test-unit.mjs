#!/usr/bin/env node
// 单测运行器：本机一次只跑一个包，不提供全量入口。
//
//   pnpm test vue                              跑一个包（按目录名，也认 @xihan-ui/vue），先构建它的依赖
//   pnpm test vue -- --testTimeout=60000       -- 之后的参数原样交给包的 test 脚本
//   pnpm test --list                           列出能跑的包
//   VITEST_MAX_WORKERS=2 pnpm test vue         改这个包的 worker 数（缺省 3）
//
// 为什么禁止全量：二十多个包一起跑会同时起几十个 vitest 进程，开发机被占满到整机卡死、只能强制重启。
// 不写包名、写了几个包、用 --filter 挑一批，都直接拒绝，一个测试进程也不起。
// 也不要绕开本脚本：同时开几个 pnpm test，或直接 turbo run test、pnpm -r test，与全量是同一回事。
//
// 全部包都要过一遍由 CI 负责：.github/workflows/ci.yml 按包分组，各占一台 runner。
// 只有在 GitHub Actions 里才收 --filter，参数原样接在 turbo run test 后面；
// 那里也必须写 --filter，免得哪天漏了参数变成一台机器跑全部。
//   node tooling/scripts/test-unit.mjs --filter=@xihan-ui/vue -- --testTimeout=60000
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import process from 'node:process'

/** 本机单个包的 vitest worker 上限：留出足够的核给正在用这台机器的人。 */
const LOCAL_WORKERS = 3
/** 本机 turbo 同时跑的任务数：只有一个包的 test，这里管的是它的依赖构建。 */
const LOCAL_CONCURRENCY = 2

// 认 GITHUB_ACTIONS 而不是 CI：本机为了关掉交互也常设 CI=true，不能因此放开全量
const onRunner = process.env.GITHUB_ACTIONS === 'true'

/** 声明了 test 脚本的包，按目录名排序。 */
function listPackages() {
  const groups = readdirSync('packages', { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => `packages/${entry.name}`)
  return [...groups, 'tooling']
    .flatMap(group => readdirSync(group, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => ({ id: entry.name, manifest: `${group}/${entry.name}/package.json` })))
    .filter(({ manifest }) => existsSync(manifest))
    .map(({ id, manifest }) => ({ id, ...JSON.parse(readFileSync(manifest, 'utf8')) }))
    .filter(pkg => pkg.scripts?.test)
    .map(({ id, name }) => ({ id, name }))
    .sort((a, b) => a.id.localeCompare(b.id))
}

/** 说明为什么不跑、该怎么写，以退出码 2 结束。 */
function refuse(reason) {
  console.error(`[test] ✗ ${reason}`)
  console.error('  单测必须分包跑，一次一个：pnpm test <包>，跑完一个再跑下一个；只验一处改动用 pnpm --filter <包名> exec vitest run <用例名>')
  console.error(`  可选的包：${listPackages().map(pkg => pkg.id).join(' ')}`)
  process.exit(2)
}

/** 经 turbo 跑：它的 test 任务声明了依赖构建，会先把用到的 dist 构建好。 */
function runTurbo(args, workers) {
  // 上限走 VITEST_MAX_WORKERS 而不是 --maxWorkers：有的包 test 脚本里不只有 vitest，环境变量只有 vitest 认。
  // 这个变量只影响快慢、不影响结果，turbo.json 里登在 passThroughEnv，不进缓存哈希
  const options = { stdio: 'inherit', env: { ...process.env, VITEST_MAX_WORKERS: workers } }
  // 经 pnpm exec 找 turbo：直接 node 调本脚本时 node_modules/.bin 不在 PATH 上
  const command = ['pnpm', 'exec', 'turbo', 'run', 'test', ...args]
  // Windows 上 pnpm 是 .cmd，只能经 shell 起；带空格或 cmd 特殊字符的参数加双引号，免得被拆开或当成管道
  const quote = arg => (/[\s"^&|<>()%!]/.test(arg) ? `"${arg.replaceAll('"', '\\"')}"` : arg)
  const result = process.platform === 'win32'
    ? spawnSync(command.map(quote).join(' '), { ...options, shell: true })
    : spawnSync(command[0], command.slice(1), options)
  process.exit(result.status ?? 1)
}

const argv = process.argv.slice(2)
const passIndex = argv.indexOf('--')
const own = passIndex === -1 ? argv : argv.slice(0, passIndex)
const passthrough = passIndex === -1 ? [] : argv.slice(passIndex)

if (own.includes('--list')) {
  for (const { id, name } of listPackages())
    console.log(`${id.padEnd(16)} ${name}`)
  process.exit(0)
}

if (onRunner) {
  // runner 上按组跑：没写 --filter 就是一台机器跑全部，拒绝
  if (!own.some(arg => arg.startsWith('--filter=')))
    refuse('没写 --filter，会变成全量单测')
  const cores = availableParallelism()
  const concurrency = Math.min(10, cores)
  // 总 worker 数与核数相当：同组几个包并行时，每包只分到 ⌊核数 / 并发⌋ 个
  const workers = process.env.VITEST_MAX_WORKERS ?? String(Math.max(1, Math.floor(cores / concurrency)))
  console.log(`[test] ${cores} 核：turbo 并发 ${concurrency}，每包 vitest worker 上限 ${workers}`)
  runTurbo([`--concurrency=${concurrency}`, ...argv], workers)
}

const flags = own.filter(arg => arg.startsWith('-'))
const named = own.filter(arg => !arg.startsWith('-'))
// --filter 能一次挑出一批包，本机不收；其余开关也没有定义
if (flags.length > 0)
  refuse(`本机不收这些参数：${flags.join(' ')}`)
if (named.length === 0)
  refuse('没写跑哪个包，全量单测已禁用')
if (named.length > 1)
  refuse(`一次只能跑一个包，收到 ${named.length} 个：${named.join(' ')}`)

const target = listPackages().find(pkg => pkg.id === named[0] || pkg.name === named[0])
if (!target)
  refuse(`没有这个包：${named[0]}`)

const workers = process.env.VITEST_MAX_WORKERS ?? String(LOCAL_WORKERS)
console.log(`[test] 只跑 ${target.name}，vitest worker 上限 ${workers}`)
runTurbo([`--filter=${target.name}`, `--concurrency=${LOCAL_CONCURRENCY}`, ...passthrough], workers)
