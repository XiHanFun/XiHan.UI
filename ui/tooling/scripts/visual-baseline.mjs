#!/usr/bin/env node
// 像素基线的容器运行器：在与 CI 同一个 Linux 镜像里跑浏览器态的截图用例。
//
// 为什么非要进容器。基线比的是逐像素的位图，字体、字形栅格化与子像素抹平在 Windows 与
// Linux 上不是一回事，在开发机上出的基线在 CI 上一张都对不上。CI 跑的是 ubuntu-latest 上的
// Playwright Chromium，本运行器用的是同版本的官方镜像，两边的渲染栈一致。
//
// 镜像默认的 sans-serif 解析成 WenQuanYi Zen Hei，而库里 53 处皮肤写的是 font-family: inherit，
// 字体最终取环境默认值。容器内与 CI 都装 fonts-dejavu-core 把这个默认值钉成 DejaVu Sans。
//
// 真正的执行步骤在 visual-baseline.container.sh 里，本文件只负责组装 docker 参数与挂载。
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { ADAPTERS } from './lib/adapters.mjs'
import performanceBudget from './visual/visual-performance-budget.json' with { type: 'json' }

/**
 * 这个运行器只跑 Vue 适配器里的截图用例，React 与 Web Components 不在其列。
 * 基线是一批位图，整库只有 packages/adapters/vue/tests/browser/__screenshots__ 这一份；
 * 另两家没有基线图，也没有对应的截图用例，起容器进去只会跑出一个空集。
 * 像素这一层的「两端一致」由 check-computed-parity 从计算样式那侧盯着，不靠再存一份位图。
 *
 * React 该纳入的时机：它自己产出一份基线图之后。那时这里要多接一个包，
 * 挂载点与 --spec 的相对基准都得按包分开（现在这两处都写死在 Vue 包上）。
 */
const SCOPE = '只跑 Vue 适配器的截图用例；Web Components 与 React 不在其列：整库只有 Vue 这一份基线图'

const IMAGE = 'mcr.microsoft.com/playwright:v1.62.0-noble'
// 卷里同时放 pnpm store、corepack 缓存与容器自己的工作副本，重复运行不重装依赖。
const VOLUME = 'xihan-ui-visual-baseline'
const DEFAULT_SPEC = 'tests/browser/visual-baseline.spec.ts'
const DEFAULT_PERFORMANCE_SPEC = 'tests/browser/visual-performance.spec.ts'

const uiRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const vuePkg = join(uiRoot, ADAPTERS.vue.root)
const shotsDir = join(vuePkg, 'tests/browser/__screenshots__')
const attachDir = join(vuePkg, '.vitest-attachments')

const argv = process.argv.slice(2)

if (argv.includes('--help') || argv.includes('-h')) {
  console.log(`
像素基线运行器（容器内跑，宿主平台不影响结果）

  pnpm visual:baseline            校验：截图与库里的基线逐像素比对
  pnpm visual:baseline --update   生成 / 更新基线并写回库里
  pnpm visual:baseline --all      跑全部浏览器态用例，不只截图那一份
  pnpm visual:baseline --spec <相对 packages/adapters/vue 的路径>
  pnpm visual:performance         在固定容器配额里校验 REQ-039 性能预算
  pnpm visual:performance --record 只采样并输出报告，不判预算

默认只跑 ${DEFAULT_SPEC}。
校验失败时差异图落在 packages/adapters/vue/.vitest-attachments 下。
`.trim())
  process.exit(0)
}

const update = argv.includes('--update')
const all = argv.includes('--all')
const performanceMode = argv.includes('--performance')
const record = argv.includes('--record')
const specIndex = argv.indexOf('--spec')
if (specIndex !== -1 && argv[specIndex + 1] == null) {
  console.error('[visual-baseline] ✗ --spec 后面要跟一个相对 packages/adapters/vue 的路径')
  process.exit(1)
}
if (performanceMode && (update || all || specIndex !== -1)) {
  console.error('[visual-performance] ✗ 性能预算不接受 --update、--all 或 --spec')
  process.exit(1)
}
if (!performanceMode && record) {
  console.error('[visual-baseline] ✗ --record 只属于 pnpm visual:performance')
  process.exit(1)
}
const spec = performanceMode ? DEFAULT_PERFORMANCE_SPEC : all ? '' : specIndex !== -1 ? argv[specIndex + 1] : DEFAULT_SPEC

// Docker Desktop 认得盘符加正斜杠的写法；反斜杠会被 docker 的参数解析当成转义。
const mountPath = path => path.replaceAll('\\', '/')

/** docker 在不在、镜像拉没拉，比让 docker run 自己报错更早也更好懂。 */
function preflight() {
  const version = spawnSync('docker', ['version', '--format', '{{.Server.Version}}'], { encoding: 'utf8' })
  if (version.error || version.status !== 0) {
    console.error('[visual-baseline] ✗ 调不到 docker。装上 Docker 并确认守护进程在跑。')
    process.exit(1)
  }
  const image = spawnSync('docker', ['image', 'inspect', IMAGE], { stdio: 'ignore' })
  if (image.status !== 0) {
    console.error(`[visual-baseline] ✗ 本机没有镜像 ${IMAGE}`)
    console.error(`  先拉下来：docker pull ${IMAGE}`)
    console.error('  镜像版本与 pnpm-workspace.yaml 里 playwright 的版本必须对上，浏览器二进制才配套。')
    process.exit(1)
  }
}

preflight()

mkdirSync(attachDir, { recursive: true })
if (update)
  mkdirSync(shotsDir, { recursive: true })

const args = [
  'run',
  '--rm',
  '--init',
  // 无头 Chromium 的共享内存默认 64MB 不够，画面一大就整页崩
  '--shm-size=1g',
]

if (performanceMode) {
  args.push(
    `--cpus=${performanceBudget.profile.containerCpuCores}`,
    `--memory=${performanceBudget.profile.containerMemory}`,
  )
}

args.push(
  '-v',
  `${mountPath(uiRoot)}:/host:ro`,
  '-v',
  `${VOLUME}:/cache`,
  '-v',
  `${mountPath(attachDir)}:/diff`,
)

// 基线目录只在更新模式挂进去：校验模式下容器根本写不到库里的基线，
// 「跑一次校验把基线洗了」这条路从挂载上就堵死。
if (update) {
  args.push('-v', `${mountPath(shotsDir)}:/out`)
}

args.push(
  '-e',
  `XH_UPDATE=${update ? '1' : '0'}`,
  '-e',
  `XH_SPEC=${spec}`,
  '-e',
  `XH_MODE=${performanceMode ? 'performance' : 'baseline'}`,
  '-e',
  `XH_RECORD=${record ? '1' : '0'}`,
)

// 性能档的容器限着核数与内存，turbo 却按缺省并发开工：九个包同时开建的那一波多次被整批中断（退出码 129）。
// 构建并发收到与容器核数相当，同一时刻在建的包少了，内存峰值跟着降
if (performanceMode)
  args.push('-e', `XH_BUILD_CONCURRENCY=${performanceBudget.profile.containerCpuCores}`)

// 校验模式对齐 CI：vitest 在 CI 下把 updateSnapshot 收成 none，缺基线时不再顺手补一张，
// 而是直接判失败。没有这一条，「基线忘了提交」在本机是绿的、到 CI 才红。
if (!update) {
  args.push('-e', 'CI=true')
}

// 在 GitHub 的执行机上跑时，容器里改从官方源装依赖：仓库 .npmrc 指的国内镜像从那边又慢又常 502，
// CI 的缓存卷每次都是新的、要整套下载，装不完就被任务超时取消。锁文件只记完整性，不记源地址，换源不影响解析
if (process.env.GITHUB_ACTIONS === 'true')
  args.push('-e', 'npm_config_registry=https://registry.npmjs.org/')

// 宿主是 Linux 时，容器以 root 写出的文件宿主改不动，把 uid/gid 带进去交还所有权。
if (process.getuid && process.getgid) {
  args.push('-e', `HOST_UID=${process.getuid()}`, '-e', `HOST_GID=${process.getgid()}`)
}

args.push(IMAGE, 'bash', '/host/tooling/scripts/visual-baseline.container.sh')

if (performanceMode) {
  console.log(`[visual-performance] ${record ? '记录基线' : '校验预算'}：${spec}`)
  console.log(
    `[visual-performance] 镜像 ${IMAGE}，${performanceBudget.profile.containerCpuCores} CPU / `
    + `${performanceBudget.profile.containerMemory}，缓存卷 ${VOLUME}`,
  )
}
else {
  console.log(`[visual-baseline] ${update ? '更新基线' : '校验基线'}：${spec || '全部浏览器态用例'}`)
  console.log(`[visual-baseline] 镜像 ${IMAGE}，缓存卷 ${VOLUME}`)
  console.log(`[visual-baseline] 适用面：${SCOPE}`)
}

const run = spawnSync('docker', args, {
  stdio: 'inherit',
  // Git Bash 会把 docker 参数里的 /host、/cache 这类绝对路径改写成 Windows 路径，
  // 改写之后容器内的挂载点就不存在了。
  env: { ...process.env, MSYS_NO_PATHCONV: '1' },
})

if (run.error) {
  console.error(`[visual-baseline] ✗ 起不来容器：${run.error.message}`)
  process.exit(1)
}

if (run.status !== 0) {
  process.exit(run.status ?? 1)
}

console.log('')
if (performanceMode) {
  console.log('[visual-performance] ✓ 真实采样报告已写入 packages/adapters/vue/.vitest-attachments/visual-performance.json')
}
else if (update) {
  console.log('[visual-baseline] ✓ 基线已写回 packages/adapters/vue/tests/browser/__screenshots__')
  console.log('  基线的改动是无声的：git diff 只显示二进制文件变了，看不出变成了什么样。')
  console.log('  提交前逐张打开看过，并在 PR 里说明每张为什么该变。')
}
else {
  console.log('[visual-baseline] ✓ 与库里的基线逐像素一致')
}
