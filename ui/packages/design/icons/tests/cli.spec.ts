import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { GENERATED_HEADER } from '../build/index.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const CLI = join(ROOT, 'build', 'cli.mjs')

let work: string | null = null
afterEach(async () => {
  if (work !== null)
    await rm(work, { recursive: true, force: true })
  work = null
})

describe('xihan-icons 命令', () => {
  it('--dts 的声明从包入口引类型，产物里没有指向本包源码树的生成头', async () => {
    work = await mkdtemp(join(tmpdir(), 'xihan-icons-'))
    const svg = join(work, 'svg')
    await mkdir(svg)
    await copyFile(join(ROOT, 'src', 'svg', 'check.svg'), join(svg, 'check.svg'))
    const out = join(work, 'out', 'icons.mjs')

    execFileSync(process.execPath, [CLI, svg, '--out', out, '--dts', '--quiet'], { stdio: 'pipe' })

    const code = await readFile(out, 'utf8')
    const dts = await readFile(join(work, 'out', 'icons.d.mts'), 'utf8')
    expect(code).toContain('export const CheckIcon = {')
    expect(dts).toContain('import type { IconRecord } from \'@xihan-ui/icons\'')
    expect(dts).toContain('export declare const CheckIcon: IconRecord')
    expect(dts).not.toContain('./types.mjs')
    for (const text of [code, dts])
      expect(text).not.toContain(GENERATED_HEADER)
  })
})
