// 按字面读适配器源码的门禁共用：接线挪进共同基类或家族共用件之后，门禁照样读得到。
//
// 两种挪法分开认：
// - Web Components 成对元素的共同基类（日期选择器两兄弟、对话框与抽屉）在 runtime 下：元素继承了 runtime 下
//   声明的类，就把那份源码一并读进来，一直追到 runtime 之外的根类为止；
// - 家族共用件（图表的无障碍数据表）登记在 SHARED_WIRING 里：组件确实导入了它才并进来。不顺着全部相对导入读：
//   滚动条、退场闸门这些运行时模块里也有 getXxxProps 的字样，并进来会把真漏接的部件当成接上了。

import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { WC_ELEMENTS_DIR } from './adapters.mjs'

const RUNTIME_DIR = join(WC_ELEMENTS_DIR, '..', 'runtime')

let runtimeClasses = null

async function loadRuntimeClasses() {
  if (runtimeClasses)
    return runtimeClasses
  runtimeClasses = new Map()
  for (const file of (await readdir(RUNTIME_DIR)).filter(f => f.endsWith('.ts'))) {
    const src = await readFile(join(RUNTIME_DIR, file), 'utf8')
    for (const m of src.matchAll(/export\s+(?:abstract\s+)?class\s+(\w+)(?:<[^>{]*>)?\s+extends\s+(\w+)/g))
      runtimeClasses.set(m[1], { src, parent: m[2] })
  }
  return runtimeClasses
}

/** Web Components 元素源码连同它在 runtime 下的祖先类源码。 */
export async function withRuntimeAncestors(src) {
  const classes = await loadRuntimeClasses()
  const chain = [src]
  let parent = src.match(/class\s+\w+(?:<[^>{]*>)?\s+extends\s+(\w+)/)?.[1]
  const seen = new Set()
  while (parent && classes.has(parent) && !seen.has(parent)) {
    seen.add(parent)
    const base = classes.get(parent)
    chain.push(base.src)
    parent = base.parent
  }
  return chain.join('\n')
}

/** 家族共用件：适配器 → 相对 src 的文件。每条都要真被某个组件导入过，门禁据此报出过期的登记。 */
export const SHARED_WIRING = Object.freeze({
  vue: ['runtime/chart-a11y.ts'],
  react: ['runtime/chart-a11y.tsx'],
  wc: ['dom/chart-a11y.ts'],
})

const SRC = {
  vue: 'packages/adapters/vue/src',
  react: 'packages/adapters/react/src',
  wc: 'packages/adapters/web-components/src',
}

/** 真被并进来过的登记，写成「适配器 文件」。 */
export const usedSharedWiring = new Set()

/** 组件源码里导入了哪份登记的家族共用件，就把它的源码接在后面。 */
export async function withSharedWiring(adapter, src) {
  const parts = [src]
  for (const file of SHARED_WIRING[adapter]) {
    const spec = file.replace(/\.tsx?$/, '')
    const base = spec.split('/').at(-1)
    if (!new RegExp(`from '(?:\\.\\./)+(?:[\\w-]+/)*${base}'`).test(src))
      continue
    usedSharedWiring.add(`${adapter} ${file}`)
    parts.push(await readFile(join(SRC[adapter], file), 'utf8'))
  }
  return parts.join('\n')
}

/** 一条都没并进来过的登记：名单过期了。 */
export function staleSharedWiring() {
  return Object.entries(SHARED_WIRING).flatMap(([adapter, files]) =>
    files.filter(file => !usedSharedWiring.has(`${adapter} ${file}`)).map(file => `${adapter} ${file}`))
}
