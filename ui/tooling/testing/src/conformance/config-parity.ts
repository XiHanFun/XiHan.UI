import type { AdapterHarness, ConformanceSuite, Fixture, FixtureNode, TestHooks } from './types'
import { PORTAL_ROOT_ID } from '@xihan-ui/core'
import { DISABLED_IS_NOT_SCOPED, SIZE_IS_NOT_AXIS } from '@xihan-ui/headless'
import { TEST_WITHIN_ATTR } from './attach-host'

/**
 * 全局配置能替组件供给的 prop：经 provideXhConfig / XhConfigProvider / <xh-config> 给，与写在实例上等价。
 * tone 与 clearable 经组件级缺省 defaults 给：前者代表取值类的 prop，后者代表布尔开关——
 * Vue 的裸 Boolean 没传是 false、Web Components 交给机器前收成 false，组件级缺省要认得出「没写过」才落得下来。
 */
export type ConfigParityKey = 'size' | 'locale' | 'disabled' | 'translations' | 'tone' | 'clearable'

const KEYS: readonly ConfigParityKey[] = ['size', 'locale', 'disabled', 'translations', 'tone', 'clearable']

export interface ConfigParityOptions {
  /** 组件名 → 根组件声明的 prop 名，取公开面基线的 componentProps：哪些键要比只认它。 */
  readonly props: Readonly<Record<string, readonly string[]>>
  /** 英文包的 translations（组件名 → 那一桶内建文案），据它造出每一条都认得出来的覆盖文案。 */
  readonly translations: object
  /** 逐项豁免：`组件:键` → 理由。豁免的那一项两边仍要比，比出一致时判失败，提醒删掉豁免。 */
  readonly exempt?: Readonly<Record<string, string>>
}

/** 英文包里这个组件的那一桶；语言包一概不收它的键时没有这一桶。 */
function bucketOf(options: ConfigParityOptions, component: string): Readonly<Record<string, unknown>> | undefined {
  return (options.translations as Readonly<Record<string, Readonly<Record<string, unknown>> | undefined>>)[component]
}

/** 每一条文案换成带键名的标记；带参数的文案连参数个数一起写进去。 */
function markerTranslations(source: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(source))
    out[key] = typeof value === 'function' ? (...args: unknown[]) => `⟦${key}:${args.length}⟧` : `⟦${key}⟧`
  return out
}

/** 各键在实例上与全局配置里给的值：都避开缺省值，给了与没给看得出差别。 */
function probe(key: ConfigParityKey, component: string, options: ConfigParityOptions): { instance: Record<string, unknown>, config: Record<string, unknown> } {
  switch (key) {
    case 'size':
      return { instance: { size: 'lg' }, config: { size: 'lg' } }
    case 'locale':
      return { instance: { locale: 'de-DE' }, config: { locale: 'de-DE' } }
    case 'disabled':
      return { instance: { disabled: true }, config: { disabled: true } }
    case 'tone':
      return { instance: { tone: 'danger' }, config: { defaults: { [component]: { tone: 'danger' } } } }
    case 'clearable':
      return { instance: { clearable: true }, config: { defaults: { [component]: { clearable: true } } } }
    case 'translations': {
      const markers = markerTranslations(bucketOf(options, component) ?? {})
      return { instance: { translations: markers }, config: { translations: { [component]: markers } } }
    }
  }
}

/** 原生禁用落得到的表单控件：:disabled 认自身的 disabled，也认祖先里禁用的 fieldset。 */
const NATIVE_CONTROLS = 'button, input, select, textarea, fieldset, optgroup, option'

/**
 * 文档快照：生成的 id 换成按出现次序的编号，React useId 的片段统一抹平，内联样式去掉，
 * Web Components 外包的 <xh-config> 这层外壳去掉（Vue / React 的配置不出节点）。
 * 两次挂载的 id 计数器不同步，引用 id 的属性（aria-controls 之类）指向的节点未必在文档里。
 * 测试容器（作者写的原生 fieldset）这层壳拆掉，只比组件渲出来的东西；属性按名排序，
 * 先摘后加的属性会排到末尾，顺序不是语义。
 *
 * 原生表单控件的 disabled 有两种记法：
 * - attrs：照属性原样记；
 * - inline-free：不在浮层落点里的那些摘掉 disabled，只留 Portal 出去的。放进禁用的原生 fieldset 时，
 *   铺在宿主里的原生控件一律由浏览器停用，组件写没写、该不该写由「撤掉当场」那一份（nativeControls）比；
 *   落点里的不在 fieldset 里，浏览器管不到，属性照比。
 */
type DisabledMode = 'attrs' | 'inline-free'

function normalizedBody(doc: Document, mode: DisabledMode = 'attrs'): string {
  const body = doc.body.cloneNode(true) as HTMLElement
  if (mode === 'inline-free') {
    const copies = [...body.querySelectorAll('*')]
    for (const [i, el] of [...doc.body.querySelectorAll('*')].entries()) {
      if (el.matches(NATIVE_CONTROLS) && !el.closest(`#${PORTAL_ROOT_ID}`))
        copies[i]!.removeAttribute('disabled')
    }
  }
  const shell = body.querySelector(`[${TEST_WITHIN_ATTR}]`)
  if (shell)
    shell.replaceWith(...shell.childNodes)
  for (const el of body.querySelectorAll('*')) {
    const attrs = [...el.attributes].map(a => [a.name, a.value] as const).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    for (const [name] of attrs)
      el.removeAttribute(name)
    for (const [name, value] of attrs)
      el.setAttribute(name, value)
  }
  const html = body.innerHTML
  const ids: string[] = []
  for (const hit of html.matchAll(/\sid="([^"]+)"/g)) {
    if (!ids.includes(hit[1]!))
      ids.push(hit[1]!)
  }
  let out = html
  ids.sort((a, b) => b.length - a.length).forEach((id, i) => {
    out = out.split(id).join(`#id${i}`)
  })
  return out.replace(/\sstyle="[^"]*"/g, '').replace(/_r_[a-z0-9]+_/g, '_r_').replace(/<\/?xh-config\b[^>]*>/g, '')
}

/**
 * 宿主里的原生表单控件按文档序排开，各记停没停用（:disabled，连祖先里禁用的 fieldset 一起认）。
 * 只看这一项：aria-disabled、data-disabled 等组件重渲才跟上，fieldset 里原生控件的停用由浏览器当场决定。
 * 浮层落点里的不在 fieldset 里，停用全凭组件自己写，跟着组件重渲走，不在此列。
 * 藏起（hidden / inert）的子树里的记作藏起、比的时候跳过：用户够不着，没有当场聚焦一说
 * （收起的浮层内容留在宿主里、禁用时收起的清空钮）；藏没藏起同样跟着组件重渲走。
 */
function nativeControls(doc: Document): string {
  return [...doc.body.querySelectorAll(NATIVE_CONTROLS)]
    .filter(el => !el.hasAttribute(TEST_WITHIN_ATTR) && !el.closest(`#${PORTAL_ROOT_ID}`))
    .map((el) => {
      const part = el.getAttribute('data-part')
      const state = el.closest('[hidden], [inert]') ? ' 藏起' : el.matches(':disabled') ? ' 停用' : ''
      return `${el.localName}${part ? `[${part}]` : ''}${state}`
    })
    .join('，')
}

/** 两份 nativeControls 逐个对位：控件一一对得上，两边都没藏起的那几个停用与否一致。 */
function sameNativeControls(a: string, b: string): boolean {
  const left = a.split('，')
  const right = b.split('，')
  const name = (entry: string): string => entry.replace(/ (?:藏起|停用)$/, '')
  return left.length === right.length && left.every((entry, i) => {
    const other = right[i]!
    if (name(entry) !== name(other))
      return false
    return entry.endsWith(' 藏起') || other.endsWith(' 藏起') || entry === other
  })
}

/** 两份快照第一处分歧前后的那几段，失败信息里给人看。 */
function firstDifference(a: string, b: string): string {
  const left = a.split(/(?<=>)/)
  const right = b.split(/(?<=>)/)
  let start = 0
  while (start < left.length && start < right.length && left[start] === right[start])
    start++
  let end = 0
  while (end < left.length - start && end < right.length - start && left[left.length - 1 - end] === right[right.length - 1 - end])
    end++
  const clip = (lines: string[]): string => lines.slice(start, Math.min(lines.length - end, start + 4)).join('').slice(0, 600)
  return `写在实例上：${clip(left)}\n  经全局配置：${clip(right)}`
}

/**
 * 去掉 Web Components 宿主开头标签上作者写的这个 attribute：写在实例上的值落成宿主的同名 attribute，
 * 那是作者写的标记，不是组件渲出来的。Vue / React 渲不出 <xh-*> 宿主，碰不到这一步。
 */
function withoutHostInput(html: string, component: string, attr: string | undefined): string {
  if (attr === undefined)
    return html
  return html.replace(new RegExp(`<xh-${component}\\b[^>]*>`), tag => tag.replace(new RegExp(`\\s${attr}(?:="[^"]*")?(?=[\\s>])`), ''))
}

/**
 * 比这个键用的底稿与两种结构：夹具自己写了这个键时实例值压过全局，比不出接线，props 与根节点属性里都摘掉；
 * 作者写结构之外再加一份组件铺的标准结构。
 */
function variantsOf(suite: ConformanceSuite, key: ConfigParityKey): { base: Record<string, unknown>, variants: Array<[string, FixtureNode]> } {
  const base: Record<string, unknown> = { ...suite.defaultProps }
  delete base[key]
  const attrs = { ...suite.fixture.attrs }
  delete attrs[key]
  const authored: FixtureNode = { ...suite.fixture, attrs }
  const variants: Array<[string, FixtureNode]> = [['作者写结构', authored]]
  if (!authored.defaultStructure)
    variants.push(['标准结构', { ...authored, children: undefined, defaultStructure: true }])
  return { base, variants }
}

/** mode 为 native 时不拍文档快照，只记宿主里原生控件的停用（见 nativeControls）。 */
async function snapshotOf(harness: AdapterHarness, suite: ConformanceSuite, tree: FixtureNode, props: Record<string, unknown>, hostAttr: string | undefined, config?: Record<string, unknown>, mode: DisabledMode | 'native' = 'attrs'): Promise<string> {
  const { root } = await harness.mount({ component: suite.component, props, tree, config })
  try {
    await harness.flush()
    await harness.flush()
    if (mode === 'native')
      return nativeControls(root.ownerDocument)
    return withoutHostInput(normalizedBody(root.ownerDocument, mode), suite.component, hostAttr)
  }
  finally {
    await harness.unmount()
  }
}

/**
 * 放进作者写的 `<fieldset disabled>` 里挂一份、拍下快照，再撤掉那个 fieldset 的 disabled 拍下第二份。
 * 前一份该与实例写 disabled 一致，后一份该与没写一致：禁用跟着 fieldset 的开关走，不是挂载那一刻定死。
 * 撤掉的当场（组件还没来得及重渲）另拍一份：原生控件那时就该恢复，与原生 fieldset 一样同步。
 * fenced 按 fencedMode 记，releasing 只记宿主里原生控件的停用，released 照属性原样记。
 */
async function fieldsetSnapshots(harness: AdapterHarness, suite: ConformanceSuite, tree: FixtureNode, props: Record<string, unknown>, hostAttr: string | undefined, fencedMode: DisabledMode): Promise<{ fenced: string, releasing: string, released: string }> {
  const fixture: Fixture = { component: suite.component, props, tree, within: 'disabled-fieldset' }
  const { root } = await harness.mount(fixture)
  try {
    const doc = root.ownerDocument
    await harness.flush()
    await harness.flush()
    const fenced = withoutHostInput(normalizedBody(doc, fencedMode), suite.component, hostAttr)
    doc.querySelector(`[${TEST_WITHIN_ATTR}]`)!.removeAttribute('disabled')
    const releasing = nativeControls(doc)
    await harness.flush()
    await harness.flush()
    const released = withoutHostInput(normalizedBody(doc, 'attrs'), suite.component, hostAttr)
    return { fenced, releasing, released }
  }
  finally {
    await harness.unmount()
  }
}

/**
 * 全局配置与逐实例传值等价：同一份夹具，size / locale / disabled / translations 写在实例上与经全局配置给，
 * 渲出的文档必须逐字相同。组件没把全局配置接进来（没经 withXhConfig、桶名写错、读了原始 props、
 * 交给状态机的 props 缺了那个键），全局值就到不了它，两边在这里分岔。
 *
 * 作者写结构与组件铺标准结构各比一次：标准结构里的空态、在途这类文字只在后一种里露面。
 * 夹具看不出某个键（写在实例上与不写渲出同一份文档，如收起的浮层）时这一项无从比较，按通过处理。
 */
export function runConfigParity(
  harness: AdapterHarness,
  suites: readonly ConformanceSuite[],
  hooks: TestHooks,
  options: ConfigParityOptions,
): void {
  const exempt = options.exempt ?? {}
  const plan = suites.map((suite) => {
    const declared = new Set(options.props[suite.component] ?? [])
    // 同名不同义的 size、不吃作用域禁用的 disabled 本就不随全局配置，不比
    const notGlobal = (key: ConfigParityKey): boolean => (key === 'size' && SIZE_IS_NOT_AXIS.has(suite.component)) || (key === 'disabled' && DISABLED_IS_NOT_SCOPED.has(suite.component))
    const unscoped = declared.has('disabled') && DISABLED_IS_NOT_SCOPED.has(suite.component)
    return { suite, keys: KEYS.filter(key => declared.has(key) && !notGlobal(key)), unscoped }
  })
  const covered = new Set(plan.flatMap(({ suite, keys }) => keys.flatMap(key => key === 'disabled' ? [`${suite.component}:disabled`, `${suite.component}:fieldset`] : [`${suite.component}:${key}`])))
  for (const { suite, keys, unscoped } of plan) {
    if (keys.length === 0 && !unscoped)
      continue
    hooks.describe(`config parity: ${suite.component} (${harness.adapterName})`, () => {
      if (unscoped) {
        hooks.it('全局 disabled 压不到它（不吃作用域禁用）', async () => {
          const { base, variants } = variantsOf(suite, 'disabled')
          const leaked: string[] = []
          for (const [label, tree] of variants) {
            const bare = await snapshotOf(harness, suite, tree, base, 'disabled')
            const inherited = await snapshotOf(harness, suite, tree, base, 'disabled', { disabled: true })
            if (inherited !== bare)
              leaked.push(`${label}：\n  ${firstDifference(bare, inherited).replace('写在实例上', '不给配置')}`)
            // 作者写的原生 <fieldset disabled> 与作用域禁用同一条路，同样压不到它
            const { fenced } = await fieldsetSnapshots(harness, suite, tree, base, 'disabled', 'attrs')
            if (fenced !== bare)
              leaked.push(`${label}（原生 fieldset）：\n  ${firstDifference(bare, fenced).replace('写在实例上', '不放进 fieldset').replace('经全局配置', '放进 fieldset')}`)
          }
          if (leaked.length)
            throw new Error(`${suite.component} 在 DISABLED_IS_NOT_SCOPED 里，经全局配置给 disabled 却渲得不一样，作用域禁用压到了它：\n${leaked.join('\n')}`)
        })
      }
      for (const key of keys) {
        const id = `${suite.component}:${key}`
        // 这一桶的键语言包一概不收（作者自写的名字、随 Intl 的说法）：英文包里没有它，造不出标记
        if (key === 'translations' && !bucketOf(options, suite.component)) {
          hooks.it(`全局 translations 与写在实例上一致（不比：英文包不收 ${suite.component} 这一桶的键）`, () => {})
          continue
        }
        const reason = exempt[id]
        hooks.it(reason ? `全局 ${key} 与写在实例上一致（豁免：${reason}）` : `全局 ${key} 与写在实例上一致`, async () => {
          const { instance, config } = probe(key, suite.component, options)
          const { base, variants } = variantsOf(suite, key)
          const diverged: string[] = []
          for (const [label, tree] of variants) {
            const hostAttr = key === 'translations' ? undefined : key
            const bare = await snapshotOf(harness, suite, tree, base, hostAttr)
            const own = await snapshotOf(harness, suite, tree, { ...base, ...instance }, hostAttr)
            if (own === bare)
              continue
            const inherited = await snapshotOf(harness, suite, tree, base, hostAttr, config)
            if (inherited !== own)
              diverged.push(`${label}：\n  ${firstDifference(own, inherited)}`)
          }
          if (reason) {
            if (diverged.length === 0)
              throw new Error(`${id} 的豁免已过期：两边已经一致，删掉这条豁免`)
            return
          }
          if (diverged.length)
            throw new Error(`${suite.component} 的 ${key} 经全局配置给与写在实例上渲得不一样，全局值没到它：\n${diverged.join('\n')}`)
        })
        if (key !== 'disabled')
          continue
        // 作者写的原生 <fieldset disabled>：浏览器只禁得了里面的原生表单控件，组件库的控件要与写了 disabled 的那一份一样，
        // 撤掉 fieldset 的 disabled 又回到没写的那一份。按实际生效的禁用比：里面的原生控件由 fieldset 停用，
        // 组件不在它们身上另写 disabled，撤掉的当场就恢复；Portal 出去的不在 fieldset 里，仍要自己写
        const fieldsetId = `${suite.component}:fieldset`
        const fieldsetReason = exempt[fieldsetId]
        hooks.it(fieldsetReason ? `放进禁用的原生 fieldset 与写 disabled 一致（豁免：${fieldsetReason}）` : '放进禁用的原生 fieldset 与写 disabled 一致，撤掉 fieldset 的 disabled 即恢复', async () => {
          const { base, variants } = variantsOf(suite, 'disabled')
          const diverged: string[] = []
          for (const [label, tree] of variants) {
            const bare = await snapshotOf(harness, suite, tree, base, 'disabled')
            const own = await snapshotOf(harness, suite, tree, { ...base, disabled: true }, 'disabled')
            if (own === bare)
              continue
            const ownFree = await snapshotOf(harness, suite, tree, { ...base, disabled: true }, 'disabled', undefined, 'inline-free')
            const bareNative = await snapshotOf(harness, suite, tree, base, 'disabled', undefined, 'native')
            const { fenced, releasing, released } = await fieldsetSnapshots(harness, suite, tree, base, 'disabled', 'inline-free')
            if (fenced !== ownFree)
              diverged.push(`${label}：\n  ${firstDifference(ownFree, fenced).replace('经全局配置', '放进 fieldset')}`)
            if (!sameNativeControls(releasing, bareNative))
              diverged.push(`${label}（撤掉 fieldset 的 disabled 当场，原生控件还停着）：\n  没写 disabled：${bareNative}\n  撤掉的当场：${releasing}`)
            if (released !== bare)
              diverged.push(`${label}（撤掉 fieldset 的 disabled 后）：\n  ${firstDifference(bare, released).replace('写在实例上', '没写 disabled').replace('经全局配置', '撤掉之后')}`)
          }
          if (fieldsetReason) {
            if (diverged.length === 0)
              throw new Error(`${fieldsetId} 的豁免已过期：两边已经一致，删掉这条豁免`)
            return
          }
          if (diverged.length)
            throw new Error(`${suite.component} 放进禁用的原生 fieldset 与写 disabled 渲得不一样，没感知到 fieldset：\n${diverged.join('\n')}`)
        })
      }
    })
  }
  const orphan = Object.keys(exempt).filter(id => !covered.has(id))
  if (orphan.length) {
    hooks.describe(`config parity 豁免表 (${harness.adapterName})`, () => {
      hooks.it('每条豁免都对得上一个要比的组件与键', () => {
        throw new Error(`豁免指向不比的组合（拼错了或组件已不声明这个 prop），请修正或删掉：${orphan.join(', ')}`)
      })
    })
  }
}
