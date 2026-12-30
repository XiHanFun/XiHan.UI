// reduce 档是动效降级的唯一通道：皮肤只要把时长与幅度引到这几个语义令牌上，
// 降级就自动穿透，不必逐组件写 @media。这里盯住三件事：覆盖面不漏、取值真的不动、
// 以及它没有顺手把 primitive 一起改掉——duration.* 与 space.* 还被非动效场景共用。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '..')
const TOKENS_DIR = join(ROOT, 'tokens')

function loadJson(name: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(TOKENS_DIR, name), 'utf8')) as Record<string, unknown>
}

interface FlatToken { name: string, value: string, type: string }

function flatten(obj: unknown, path: string[] = []): FlatToken[] {
  const out: FlatToken[] = []
  if (obj && typeof obj === 'object' && '$value' in (obj as object)) {
    const leaf = obj as { $value: unknown, $type?: string }
    out.push({ name: path.join('-').replace(/\./g, '_'), value: String(leaf.$value), type: leaf.$type ?? '' })
    return out
  }
  for (const [key, child] of Object.entries((obj ?? {}) as Record<string, unknown>)) {
    if (key.startsWith('$'))
      continue
    if (child && typeof child === 'object')
      out.push(...flatten(child, [...path, key]))
  }
  return out
}

const base = flatten(loadJson('semantic.base.json'))
const reduce = flatten(loadJson('semantic.reduce.json'))
const css = readFileSync(join(ROOT, 'tokens.css'), 'utf8')

/** 需要降级的档：时长与幅度。缓动不降级——曲线形状不引起前庭不适。 */
const DEGRADABLE = new Set(['duration', 'dimension', 'number'])

/** 时长里的延迟位：降级取 0ms 而不是 1ms，见下面成对的两条。 */
const DELAY = new Set(['motion-stagger-step'])

/**
 * 淡变档：换色与出现。淡变不属于运动，减弱档保留为 fast 一档，不降到 1ms；
 * 基线本就是 fast 的不必覆盖。几何类时长走其余各支，减弱档下 1ms。
 */
const FADE = new Set(['motion-duration-micro', 'motion-duration-enter', 'motion-duration-exit'])

/** 弹簧参数：只给 JS 用，减弱动效下由 @xihan-ui/motion 直接落到终态，刚度与阻尼本身不降级。 */
const isSpring = (name: string) => name.startsWith('motion-spring-')

/** 循环周期：减弱动效下由皮肤停掉动画并换成静态替代，周期本身不降级。 */
const isLoop = (name: string) => name.startsWith('motion-loop-')

describe('semantic.reduce.json', () => {
  it('每一项都对应基线里的同名令牌', () => {
    const baseNames = new Set(base.map(t => t.name))
    for (const t of reduce)
      expect(baseNames.has(t.name), t.name).toBe(true)
  })

  it('每一项的取值都与基线不同（等值覆盖是死重）', () => {
    const baseByName = new Map(base.map(t => [t.name, t.value]))
    for (const t of reduce)
      expect(t.value, t.name).not.toBe(baseByName.get(t.name))
  })

  it('只碰动效令牌', () => {
    for (const t of reduce)
      expect(t.name.startsWith('motion-'), t.name).toBe(true)
  })

  it('基线里每一个可降级的动效令牌都被覆盖到（淡变档另核）', () => {
    const covered = new Set(reduce.map(t => t.name))
    // 基线本就不缩放（倍率 1）的缩放令牌已是降级后的样子，再覆盖一遍是等值死重
    const alreadyStill = (t: { name: string, value: unknown }): boolean => t.name.startsWith('motion-scale-') && Number(t.value) === 1
    const shouldCover = base.filter(t => t.name.startsWith('motion-') && DEGRADABLE.has(t.type) && !FADE.has(t.name) && !isSpring(t.name) && !isLoop(t.name) && !alreadyStill(t))
    expect(shouldCover.length).toBeGreaterThan(0)
    for (const t of shouldCover)
      expect(covered.has(t.name), `${t.name} 是可降级的动效令牌，但 reduce 档没有覆盖它`).toBe(true)
  })

  it('几何类时长降到 1ms 而不是 0', () => {
    // 零时长动画仍会派发 animationstart/animationend，但历史实现有差异；
    // 取 1ms 让动画名照常变化、进出场时序与不降级时同构
    for (const t of reduce.filter(t => t.type === 'duration' && !DELAY.has(t.name) && !FADE.has(t.name)))
      expect(t.value, t.name).toBe('1ms')
  })

  it('淡变档在减弱档下是 fast 一档：覆盖到 fast，或基线本就是 fast', () => {
    const reduced = new Map(reduce.map(t => [t.name, t.value]))
    const baseline = new Map(base.map(t => [t.name, t.value]))
    for (const name of FADE) {
      expect(baseline.has(name), `${name} 不在基线里`).toBe(true)
      expect(reduced.get(name) ?? baseline.get(name), name).toBe('{duration.fast}')
    }
  })

  it('延迟归 0ms', () => {
    // 上一条的理由是「让动画照常派发事件」，那是动画时长的事。延迟位不派发任何东西，
    // 而交错的延迟是逐项累加的：留 1ms，六项交错就在减弱档下错开 5ms。
    for (const name of DELAY) {
      const t = reduce.find(t => t.name === name)
      expect(t, `${name} 是延迟位，reduce 档必须显式覆盖`).toBeDefined()
      expect(t?.value, name).toBe('0ms')
    }
  })

  it('幅度归零、缩放归一、整幅位移两端的不透明度归零', () => {
    for (const t of reduce.filter(t => t.type === 'dimension'))
      expect(t.value, t.name).toBe('0px')
    for (const t of reduce.filter(t => t.type === 'number' && t.name !== 'motion-travel-opacity'))
      expect(t.value, t.name).toBe('1')
    // 整幅位移归零后，进出场改由这一端的不透明度淡出淡入
    expect(reduce.find(t => t.name === 'motion-travel-opacity')?.value).toBe('0')
  })
})

describe('tokens.css 产物', () => {
  it('带上了 reduce 的 @media 块', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('reduce 块排在基线块之后（同为零特指度，靠书写顺序取胜）', () => {
    const baseline = css.indexOf('--xh-motion-duration-enter')
    const media = css.indexOf('@media (prefers-reduced-motion: reduce)')
    expect(baseline).toBeGreaterThan(-1)
    expect(media).toBeGreaterThan(baseline)
  })

  it('reduce 块里每一条都在产物里对得上', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    // 引用写法 {duration.fast} 在产物里是 var(--xh-duration-fast)
    const emitted = (value: string): string => value.replace(/\{([^}]+)\}/g, (_, path: string) => `var(--xh-${path.replace(/\./g, '-')})`)
    for (const t of reduce)
      expect(block, t.name).toContain(`--xh-${t.name}: ${emitted(t.value)};`)
  })

  it('没有重映射任何 primitive', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    for (const name of ['--xh-duration-fast', '--xh-duration-normal', '--xh-duration-slow', '--xh-space-1', '--xh-space-2'])
      expect(block.includes(`${name}:`), name).toBe(false)
  })

  it('带上了 data-motion=reduce 钩子块，且与 @media 块逐条相同', () => {
    const hookStart = css.indexOf(':where([data-motion=\'reduce\'])')
    const mediaStart = css.indexOf('@media (prefers-reduced-motion: reduce)')
    expect(hookStart).toBeGreaterThan(mediaStart)
    const declsOf = (from: number): string[] => {
      const body = css.slice(css.indexOf('{', from) + 1)
      return body
        .slice(0, body.indexOf('}'))
        .split('\n')
        .map(l => l.trim())
        .filter(l => l.startsWith('--xh-'))
    }
    const mediaDecls = declsOf(css.indexOf(':where(:root)', mediaStart))
    const hookDecls = declsOf(hookStart)
    expect(hookDecls.length).toBe(reduce.length)
    expect(hookDecls).toEqual(mediaDecls)
  })

  it('带上了 data-motion=default 钩子块：排在减弱块之后，逐条恢复减弱档覆盖掉的基线取值', () => {
    const reduceHook = css.indexOf(':where([data-motion=\'reduce\'])')
    const defaultHook = css.indexOf(':where([data-motion=\'default\'])')
    expect(defaultHook).toBeGreaterThan(reduceHook)
    const body = css.slice(css.indexOf('{', defaultHook) + 1)
    const decls = body
      .slice(0, body.indexOf('}'))
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.startsWith('--xh-'))
    const baseline = new Map(
      [...css.slice(0, css.indexOf('@media (prefers-reduced-motion: reduce)')).matchAll(/^\s*(--xh-motion-[\w-]+): ([^;]+);$/gm)]
        .map(m => [m[1], m[2]]),
    )
    expect(decls).toHaveLength(reduce.length)
    for (const t of reduce) {
      const name = `--xh-${t.name}`
      expect(decls, name).toContain(`${name}: ${baseline.get(name)};`)
    }
  })

  // 减弱档靠继承传到子树：别的轴的边界（浮层壳就带着 data-density）上再声明一次动效基线，那一层以下就回到完整动效
  it('动效令牌只在文档根与 data-motion 钩子上声明，不挂在别的轴的边界上', () => {
    const at = new Map<string, number>()
    for (const block of css.matchAll(/^ *(:where\([^{]*) \{\n([^}]*)\}/gm)) {
      const count = [...block[2]!.matchAll(/^\s*--xh-motion-[\w-]+:/gm)].length
      if (count)
        at.set(block[1]!, (at.get(block[1]!) ?? 0) + count)
    }
    const total = base.filter(t => t.name.startsWith('motion-')).length
    expect(Object.fromEntries(at)).toEqual({
      // 完整档的全部动效令牌，加上 @media 减弱块
      ':where(:root)': total + reduce.length,
      [`:where([data-motion='reduce'])`]: reduce.length,
      [`:where([data-motion='default'])`]: reduce.length,
    })
  })

  it('层序声明仍然只有一条，且在任何 @layer 块之前', () => {
    const statements = css.match(/^@layer [^{]*;$/gm) ?? []
    expect(statements).toHaveLength(1)
    expect(css.indexOf(statements[0]!)).toBeLessThan(css.indexOf('@layer xihan.tokens {'))
  })
})
