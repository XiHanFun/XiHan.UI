/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 识别当前项目的根目录、用的是哪个适配器、装的是哪一版 XiHan.UI。

import type { Framework } from './knowledge'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import process from 'node:process'

export interface ProjectInfo {
  /** 写 MCP 配置的项目根：所在 git 仓库的根，不在仓库里时为读取依赖的那个目录。 */
  readonly root: string | undefined
  /** 读取依赖的 package.json 所在目录。 */
  readonly packageDir: string | undefined
  /** 依赖里出现的适配器；同时出现多个时按 Vue、React、Web Components 取第一个。 */
  readonly framework: Framework | undefined
  /** node_modules 里实际装的 XiHan.UI 版本。 */
  readonly installedVersion: string | undefined
}

const ADAPTER_PACKAGES: readonly [Framework, string][] = [
  ['vue', '@xihan-ui/vue'],
  ['react', '@xihan-ui/react'],
  ['web-components', '@xihan-ui/web-components'],
]

/** 读 JSON 文件；读不到或解析失败返回 undefined。 */
function readJson(path: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
  }
  catch {
    return undefined
  }
}

/** 向上找第一个含 .git 的目录。 */
function gitRoot(start: string): string | undefined {
  let dir = start
  // 逐级往上找，直到文件系统根
  for (;;) {
    // 这一级有 .git：就是仓库根
    if (existsSync(join(dir, '.git')))
      return dir
    const parent = dirname(dir)
    // 已到文件系统根仍没找到
    if (parent === dir)
      return undefined
    dir = parent
  }
}

/** 向上找最近的 package.json 所在目录，不越过 stop。 */
function nearestPackageDir(start: string, stop: string | undefined): string | undefined {
  let dir = start
  // 逐级往上找，直到 stop 或文件系统根
  for (;;) {
    // 这一级有 package.json
    if (existsSync(join(dir, 'package.json')))
      return dir
    const parent = dirname(dir)
    // 已到文件系统根或 stop 目录
    if (parent === dir || dir === stop)
      return undefined
    dir = parent
  }
}

/** 合并 dependencies 与 devDependencies。 */
function declaredDependencies(dir: string): Record<string, string> {
  const manifest = readJson(join(dir, 'package.json')) ?? {}
  return {
    ...(manifest.dependencies as Record<string, string> | undefined),
    ...(manifest.devDependencies as Record<string, string> | undefined),
  }
}

/** 这个目录的 package.json 是否声明了任何 @xihan-ui 包。 */
function declaresXihanUi(dir: string): boolean {
  return Object.keys(declaredDependencies(dir)).some(name => name.startsWith('@xihan-ui/'))
}

/** 仓库根的一级子目录里第一个依赖 XiHan.UI 的，如前后端分仓结构里的 frontend/。 */
function xihanUiChild(repo: string): string | undefined {
  return readdirSync(repo, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules')
    .map(entry => entry.name)
    .sort()
    .map(name => join(repo, name))
    .find(dir => existsSync(join(dir, 'package.json')) && declaresXihanUi(dir))
}

/** 从 start 向上逐级找 node_modules/<name>/package.json 里的版本。 */
function installedVersionOf(start: string, name: string): string | undefined {
  let dir = start
  // 逐级往上找 node_modules 里的这个包
  for (;;) {
    const manifest = readJson(join(dir, 'node_modules', name, 'package.json'))
    // 找到了就取它的版本
    if (typeof manifest?.version === 'string')
      return manifest.version
    const parent = dirname(dir)
    // 已到文件系统根
    if (parent === dir)
      return undefined
    dir = parent
  }
}

/** 检测项目：定出仓库根、真正用到 XiHan.UI 的包目录、框架与已装版本。 */
export function detectProject(cwd: string = process.cwd()): ProjectInfo {
  const repo = gitRoot(cwd)
  let packageDir = nearestPackageDir(cwd, repo)
  // 最近的 package.json 没声明 XiHan.UI，而仓库里有声明了它的子包（monorepo）：改用那个子包
  if (repo && (!packageDir || !declaresXihanUi(packageDir)))
    packageDir = xihanUiChild(repo) ?? packageDir
  const root = repo ?? packageDir
  // 找不到任何 package.json：只知道仓库根
  if (!packageDir)
    return { root, packageDir: undefined, framework: undefined, installedVersion: undefined }
  const declared = declaredDependencies(packageDir)
  // 按声明的适配器包判断框架
  const adapter = ADAPTER_PACKAGES.find(([, name]) => name in declared)
  // 探测已装版本用适配器包，没有适配器就用核心包
  const probe = adapter?.[1] ?? '@xihan-ui/core'
  return {
    root,
    packageDir,
    framework: adapter?.[0],
    installedVersion: installedVersionOf(packageDir, probe),
  }
}

/** 项目装的版本与 CLI 数据版本不一致时的提示；一致或未安装时返回 undefined。 */
export function versionNotice(project: ProjectInfo, dataVersion: string): string | undefined {
  // 没装，或版本与数据一致：不用提示
  if (!project.installedVersion || project.installedVersion === dataVersion)
    return undefined
  return `当前项目装的是 XiHan.UI ${project.installedVersion}，这份 CLI 的数据对应 ${dataVersion}。`
    + `要按项目版本查询，改用 npx -y @xihan-ui/cli@${project.installedVersion}。`
}
