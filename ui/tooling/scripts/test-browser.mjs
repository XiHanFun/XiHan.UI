#!/usr/bin/env node
// 浏览器态运行器：本机一次只跑一个包，按组件分类挑用例，限制 worker 数。
//
//   pnpm test:browser overlay --pkg=vue              只跑这个包里的这一类
//   pnpm test:browser form overlay --pkg=react       分类可以写几个
//   pnpm test:browser --pkg=position                 这个包的全部用例
//   pnpm test:browser --list                         列出分类与每个包里的用例数
//   pnpm test:browser overlay --pkg=vue --workers=2  改 worker 数（缺省 min(4, 核数 - 1)）
//   pnpm test:browser overlay --pkg=vue --no-build   跳过依赖构建（刚 build 过时用）
//   pnpm test:browser overlay --pkg=vue -- -t Esc    -- 之后的参数原样交给 vitest
//
// 为什么本机必须写一个 --pkg：每个包起一套 Chromium，每套再开几个 worker，几个包连着跑或一起跑会长时间占满
// 开发机。没写或写了几个都直接拒绝，也不要同时开几个 pnpm test:browser。
// CI 上（GITHUB_ACTIONS）按矩阵分片，一片可以点几个包，逐包串行跑，一次只有一套浏览器。
//
// 分类：组件归属取 scripts/component-docs.manifest.json（与脚手架 --list-categories 同一份），
// 用例文件名以某个组件名开头（取最长匹配）即归那个组件的分类；不以组件名开头的，
// 命中 THEMES 的按主题归类，其余归 shared（跨组件：全量无障碍、计算样式快照、像素基线、焦点环对账等）。
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { availableParallelism } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'

const PACKAGE_GLOBS = ['packages', 'tooling']
const TESTS_DIR = 'tests/browser'
const SPEC = /\.spec\.tsx?$/

/** 不以组件名开头、但明确属于某一类的用例：按文件名前缀或所在包归类。 */
const THEMES = [
  { category: 'overlay', test: name => /^(?:overlay|candidate-overlay|color-hover-overlay|anchored-portal|modal-portal|hover-tooltip-portal|portal|default-open-initial-focus|dropdown-highlight|context-menubar)/.test(name) },
  { category: 'overlay', test: (_name, pkg) => pkg === 'position' },
]
const SHARED = { id: 'shared', label: '公共（跨组件）' }

// —— 参数 ——
const argv = process.argv.slice(2)
const passIndex = argv.indexOf('--')
const own = passIndex === -1 ? argv : argv.slice(0, passIndex)
const passthrough = passIndex === -1 ? [] : argv.slice(passIndex + 1)
/** 取 --name 或 --name=value；没写返回 null，只写开关返回空串。 */
function option(name) {
  const hit = own.find(arg => arg === `--${name}` || arg.startsWith(`--${name}=`))
  return hit == null ? null : (hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : '')
}
const KNOWN = ['list', 'pkg', 'workers', 'no-build', 'help']
const unknownFlags = own.filter(arg => arg.startsWith('--') && !KNOWN.includes(arg.slice(2).split('=')[0]))
if (unknownFlags.length > 0) {
  console.error(`[test:browser] ✗ 不认识的参数：${unknownFlags.join(' ')}（可用：${KNOWN.map(k => `--${k}`).join(' ')}；给 vitest 的参数写在 -- 之后）`)
  process.exit(2)
}
if (option('help') != null) {
  console.log('用法：pnpm test:browser [分类…] --pkg=<包> [--workers=N] [--no-build] [-- vitest 参数] | --list')
  process.exit(0)
}

/**
 * 起子进程。Windows 上 pnpm 是 .cmd，只能经 cmd.exe 起：参数里的 | ^ & 空格等会被 cmd 吃掉
 * （-t "a|b" 变管道、--filter=x^... 的 ^ 变转义），逐个加双引号后拼成一整条命令再交给 shell。
 */
function spawn(command, args, options) {
  if (process.platform !== 'win32')
    return spawnSync(command, args, { ...options, stdio: 'inherit' })
  const quote = arg => (/[\s"^&|<>()%!]/.test(arg) ? `"${arg.replaceAll('"', '\\"')}"` : arg)
  return spawnSync([command, ...args].map(quote).join(' '), { ...options, stdio: 'inherit', shell: true })
}

/**
 * Windows 上的用例直接用 node 起 vitest 入口，不经 pnpm.cmd：cmd.exe 的命令行上限只有 8191 字符，
 * 多分类时几百个用例路径一拼就超，cmd 只回一句 GBK 的「命令行太长。」，vitest 根本没起来。
 * pnpm run 起包脚本、node_modules/.bin/vitest.cmd 又各过一次 cmd.exe，所以连 pnpm 一起绕开；
 * CreateProcess 的上限是 32767 字符，参数也不再经 cmd 转义。整包仍是一次 vitest，分组与汇总不变。
 * 包脚本因此要是一条不带 shell 语法的 vitest 命令，按空白拆成参数原样传。
 */
function vitestCommand(pkg) {
  const [bin, ...args] = pkg.script.trim().split(/\s+/)
  if (bin !== 'vitest' || /[^\w\s./:=,@+-]/.test(pkg.script)) {
    console.error(`[test:browser] ✗ ${pkg.name} 的 test:browser 不是单条 vitest 命令（${pkg.script}），Windows 上没法绕过 cmd.exe 起 vitest`)
    process.exit(2)
  }
  const vitestManifest = createRequire(resolve(pkg.dir, 'package.json')).resolve('vitest/package.json')
  return [join(dirname(vitestManifest), JSON.parse(readFileSync(vitestManifest, 'utf8')).bin.vitest), ...args]
}

/** 子进程没起来、被信号终止或非零退出时说清是哪一种；vitest 自己的失败汇总照常打在前面。 */
function failureOf(result) {
  if (result.error) {
    const hint = result.error.code === 'ENAMETOOLONG' ? '（命令行超过 Windows 的 32767 字符上限，把分类拆成几次跑）' : ''
    return `子进程没起来：${result.error.message}${hint}`
  }
  if (result.signal)
    return `子进程被 ${result.signal} 终止`
  return result.status === 0 ? null : `退出码 ${result.status}`
}

// —— 分类 ——
const manifest = JSON.parse(readFileSync('scripts/component-docs.manifest.json', 'utf8'))
const CATEGORIES = [...manifest.categories.map(category => ({ id: category.id, label: category.label })), SHARED]
const categoryOfComponent = new Map(manifest.categories.flatMap(category => category.components.map(component => [component.id, category.id])))
/** 最长的组件名先匹配：checkbox-group-* 归 checkbox-group 而不是 checkbox。 */
const componentNames = [...categoryOfComponent.keys()].sort((a, b) => b.length - a.length)

function categoryOf(file, pkg) {
  const name = file.replace(SPEC, '')
  const component = componentNames.find(id => name === id || name.startsWith(`${id}-`) || name.startsWith(`${id}.`))
  if (component)
    return categoryOfComponent.get(component)
  return THEMES.find(theme => theme.test(name, pkg))?.category ?? SHARED.id
}

// —— 包：与 check-browser-config 同一口径，声明了 test:browser 且有 tests/browser 的包 ——
function listPackages() {
  const found = []
  for (const top of PACKAGE_GLOBS) {
    const groups = top === 'tooling' ? [top] : readdirSync(top, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => join(top, e.name))
    for (const group of groups) {
      for (const entry of readdirSync(group, { withFileTypes: true })) {
        const dir = join(group, entry.name).replaceAll('\\', '/')
        const manifestPath = join(dir, 'package.json')
        if (!entry.isDirectory() || !existsSync(manifestPath) || !existsSync(join(dir, TESTS_DIR)))
          continue
        const pkg = JSON.parse(readFileSync(manifestPath, 'utf8'))
        if (!pkg.scripts?.['test:browser'])
          continue
        const specs = readdirSync(join(dir, TESTS_DIR)).filter(file => SPEC.test(file)).sort()
        found.push({ dir, id: entry.name, name: pkg.name, script: pkg.scripts['test:browser'], specs })
      }
    }
  }
  return found
}

// 包按固定顺序跑：适配器在前（用例最多），引擎在后
const ORDER = ['vue', 'react', 'web-components']
const packages = listPackages().sort((a, b) => {
  const rank = pkg => (ORDER.includes(pkg.id) ? ORDER.indexOf(pkg.id) : ORDER.length)
  return rank(a) - rank(b) || a.id.localeCompare(b.id)
})

if (option('list') != null) {
  const width = Math.max(...CATEGORIES.map(category => category.id.length))
  console.log(`${''.padEnd(width)}  ${packages.map(pkg => pkg.id.padStart(Math.max(pkg.id.length, 4))).join('  ')}  分类`)
  for (const category of CATEGORIES) {
    const counts = packages.map(pkg => String(pkg.specs.filter(file => categoryOf(file, pkg.id) === category.id).length).padStart(Math.max(pkg.id.length, 4)))
    console.log(`${category.id.padEnd(width)}  ${counts.join('  ')}  ${category.label}`)
  }
  process.exit(0)
}

const picked = own.filter(arg => !arg.startsWith('--'))
const unknownCategories = picked.filter(id => !CATEGORIES.some(category => category.id === id))
if (unknownCategories.length > 0) {
  console.error(`[test:browser] ✗ 没有这个分类：${unknownCategories.join(' ')}`)
  console.error(`  可选：${CATEGORIES.map(category => category.id).join(' ')}（pnpm test:browser --list 看每类有多少用例）`)
  process.exit(2)
}

const pkgFilter = option('pkg')
const pkgIds = pkgFilter ? pkgFilter.split(',').map(s => s.trim()).filter(Boolean) : null
const unknownPkgs = (pkgIds ?? []).filter(id => !packages.some(pkg => pkg.id === id))
if (unknownPkgs.length > 0) {
  console.error(`[test:browser] ✗ 没有这个包：${unknownPkgs.join(' ')}（可选：${packages.map(pkg => pkg.id).join(' ')}）`)
  process.exit(2)
}

// 本机一次只跑一个包；认 GITHUB_ACTIONS 而不是 CI，本机为了关掉交互也常设 CI=true
if (process.env.GITHUB_ACTIONS !== 'true' && pkgIds?.length !== 1) {
  console.error(`[test:browser] ✗ ${pkgIds == null || pkgIds.length === 0 ? '没写跑哪个包，全量浏览器测试已禁用' : `一次只能跑一个包，收到 ${pkgIds.length} 个：${pkgIds.join(' ')}`}`)
  console.error(`  浏览器测试必须分包跑：pnpm test:browser [分类…] --pkg=<包>，跑完一个再跑下一个（可选：${packages.map(pkg => pkg.id).join(' ')}）`)
  process.exit(2)
}

const workersOption = option('workers')
const workers = workersOption ? Number(workersOption) : Math.max(1, Math.min(4, availableParallelism() - 1))
if (!Number.isInteger(workers) || workers < 1) {
  console.error(`[test:browser] ✗ --workers 要是正整数，收到 ${workersOption}`)
  process.exit(2)
}

// 每个包要跑的用例：没点分类即整包（不传文件过滤，交给包自己的 config）
const plan = packages
  .filter(pkg => pkgIds == null || pkgIds.includes(pkg.id))
  .map(pkg => ({ ...pkg, files: picked.length === 0 ? null : pkg.specs.filter(file => picked.includes(categoryOf(file, pkg.id))) }))
  .filter(pkg => pkg.files == null || pkg.files.length > 0)

if (plan.length === 0) {
  console.log('[test:browser] 选中的分类在这些包里没有用例')
  process.exit(0)
}

// Windows 上构建之前先解析好每个包的 vitest 入口，包脚本不合要求时一个用例都不跑
if (process.platform === 'win32') {
  for (const pkg of plan)
    pkg.vitest = vitestCommand(pkg)
}

// 依赖构建：原先的 turbo run test:browser 声明了 dependsOn ^build，这里照样先把依赖构建好（有缓存时很快）
if (option('no-build') == null) {
  const filters = plan.map(pkg => `--filter=${pkg.name}^...`)
  console.log(`[test:browser] 构建依赖：${plan.map(pkg => pkg.name).join(' ')}`)
  const build = spawn('pnpm', ['turbo', 'run', 'build', ...filters, '--output-logs=errors-only'])
  const failure = failureOf(build)
  if (failure) {
    console.error(`[test:browser] ✗ 依赖构建失败，用例没跑：${failure}`)
    process.exit(build.status ?? 1)
  }
}

const scope = picked.length > 0 ? picked.join(' ') : '全部分类'
const failures = []
const started = performance.now()
for (const pkg of plan) {
  const what = pkg.files == null ? `${pkg.specs.length} 个用例文件（整包）` : `${pkg.files.length} 个用例文件`
  console.log(`\n[test:browser] ── ${pkg.name} · ${scope} · ${what} · ${workers} 个 worker`)
  const args = [`--maxWorkers=${workers}`, ...(pkg.files ?? []).map(file => `${TESTS_DIR}/${file}`), ...passthrough]
  const run = pkg.vitest
    ? spawnSync(process.execPath, [...pkg.vitest, ...args], { cwd: pkg.dir, stdio: 'inherit' })
    : spawn('pnpm', ['run', 'test:browser', ...args], { cwd: pkg.dir })
  const failure = failureOf(run)
  if (failure) {
    console.error(`[test:browser] ✗ ${pkg.name}：${failure}`)
    failures.push(pkg.name)
  }
}

const seconds = ((performance.now() - started) / 1000).toFixed(0)
if (failures.length > 0) {
  console.error(`\n[test:browser] ✗ ${scope}：${plan.length} 个包里 ${failures.length} 个有失败（${seconds}s）：${failures.join(' ')}`)
  process.exit(1)
}
console.log(`\n[test:browser] ✓ ${scope}：${plan.length} 个包全部通过（${seconds}s）`)
