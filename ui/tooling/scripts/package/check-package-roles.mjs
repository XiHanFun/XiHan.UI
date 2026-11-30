#!/usr/bin/env node
// 门禁：包所在的角色组必须与它「怎么到达使用者」一致。
//
// packages/ 的四个组名说的是包与使用者的关系，不是代码的层级：
//   engine   = 每个适配器的硬依赖，使用者装了适配器就自动拿到，做不了取舍
//   features = 没有任何适配器硬依赖它，使用者不点头它就不来
//   design   = 纯视觉资产，谁都不硬依赖
//   adapters = 渲染目标
//   tools    = 开发期工具，谁都不依赖它，它也不依赖任何库包的运行时
//
// 没有这条门禁，组名就只是文件夹名字：新包随手一放，engine 迟早变成「底层的东西」的
// 垃圾桶，features 变成「不知道放哪」的垃圾桶，而两个组名都还挂在那儿骗人。
//
// 判据只看 package.json 的依赖声明，不看 import——一个包是不是强制来的，
// 由声明决定，不由谁 import 了它决定。声明按传递闭包算：适配器 → headless → viz，
// 装了适配器 viz 一样躲不掉，适配器自己不必为了过门禁再声明一遍源码不引用的包。
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const PACKAGES = 'packages'
const ADAPTERS = 'adapters'

/** 读一个包的清单。 */
async function manifest(group, name) {
  return JSON.parse(await readFile(join(PACKAGES, group, name, 'package.json'), 'utf8'))
}

const groups = (await readdir(PACKAGES, { withFileTypes: true }))
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)

if (!groups.includes(ADAPTERS)) {
  console.error(`[check-package-roles] ✗ 找不到 ${PACKAGES}/${ADAPTERS}——组改名了就把这里一起改`)
  process.exit(1)
}

/** group -> [{ name, pkg }] */
const members = new Map()
for (const group of groups) {
  const names = (await readdir(join(PACKAGES, group), { withFileTypes: true }))
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
  members.set(group, await Promise.all(names.map(async name => ({ name, pkg: await manifest(group, name) }))))
}

const adapters = members.get(ADAPTERS) ?? []
if (adapters.length === 0) {
  console.error('[check-package-roles] ✗ adapters/ 是空的，判据无从谈起')
  process.exit(1)
}

/** 包名 -> 清单，用来沿 dependencies 往下走。 */
const byName = new Map([...members.values()].flat().map(({ pkg }) => [pkg.name, pkg]))

/** 一个包沿 dependencies 能到达的全部库内包（不含自己）；peer 与 dev 不算，它们不随安装自动到来。 */
function hardClosure(pkg) {
  const seen = new Set()
  const queue = Object.keys(pkg.dependencies ?? {})
  while (queue.length) {
    const name = queue.shift()
    if (seen.has(name) || !byName.has(name))
      continue
    seen.add(name)
    queue.push(...Object.keys(byName.get(name).dependencies ?? {}))
  }
  return seen
}

const adapterClosures = adapters.map(({ pkg }) => hardClosure(pkg))

/** 每个适配器的依赖闭包里都有它 —— 「使用者做不了取舍」的机读定义。 */
function hardDependencyOfEveryAdapter(packageName) {
  return adapterClosures.every(closure => closure.has(packageName))
}

/** 任何一个适配器的依赖闭包里有它。 */
function hardDependencyOfAnyAdapter(packageName) {
  return adapterClosures.some(closure => closure.has(packageName))
}

const offenders = []

for (const [group, list] of members) {
  if (group === ADAPTERS)
    continue
  for (const { name, pkg } of list) {
    const path = `${group}/${name}`
    const forced = hardDependencyOfEveryAdapter(pkg.name)
    const partial = hardDependencyOfAnyAdapter(pkg.name)

    // 只被一部分适配器硬依赖：两个组都不该收，先说清它到底是什么
    if (partial && !forced) {
      offenders.push(`${path}（${pkg.name}）只被一部分适配器硬依赖——要么补齐，要么改成可选 peer`)
      continue
    }

    if (group === 'engine' && !forced)
      offenders.push(`${path}（${pkg.name}）在 engine 里，但不是每个适配器的硬依赖——使用者能选择要不要它，该去 features`)

    if (group === 'features' && forced)
      offenders.push(`${path}（${pkg.name}）在 features 里，但每个适配器都硬依赖它——使用者躲不掉，该去 engine`)

    if (group === 'design' && partial)
      offenders.push(`${path}（${pkg.name}）在 design 里，却被适配器硬依赖——视觉资产该由使用者显式安装`)

    if (group === 'tools') {
      const runtime = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies }).filter(dep => dep.startsWith('@xihan-ui/'))
      if (runtime.length)
        offenders.push(`${path}（${pkg.name}）在 tools 里，却在运行时依赖 ${runtime.join('、')}——开发期工具只能把库包写进 devDependencies`)
      const dependents = [...members.values()].flat().filter(({ pkg: other }) => other.dependencies?.[pkg.name] !== undefined || other.peerDependencies?.[pkg.name] !== undefined)
      if (dependents.length)
        offenders.push(`${path}（${pkg.name}）在 tools 里，却被 ${dependents.map(d => d.pkg.name).join('、')} 依赖——开发期工具不进应用产物`)
    }
  }
}

if (offenders.length) {
  console.error('[check-package-roles] 角色组与到达使用者的方式对不上：')
  for (const o of offenders) console.error(`  ${o}`)
  console.error('  判据见 packages/README.md：engine = 强制来的，features = 你选的。')
  process.exit(1)
}

const counts = [...members].map(([group, list]) => `${group} ${list.length}`).join(' · ')
console.log(`[check-package-roles] 通过：${counts}，每个包的角色组都与它到达使用者的方式一致`)
