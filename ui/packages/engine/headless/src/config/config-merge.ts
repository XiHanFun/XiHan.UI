/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type { XhTranslationOverrides } from './translations'
import { FIELDSET_DISABLED_PROP } from '../shared/dom/fieldset-disabled'

/**
 * 全局配置里与适配器无关的那几项；各适配器的 XhConfig 在它之上各自扩展
 * （Vue 多一个 portalContainer）。合并与垫底的规则只在这里写一遍，两个适配器共用。
 */
export interface XhConfigBase {
  /** BCP 47 语言标记，喂给日期时间系组件（calendar-* / date-* / time-*）。 */
  locale?: string
  translations?: XhTranslationOverrides
  /**
   * 尺寸档的应用级默认值，落到每个声明了三轴 size 的组件上。
   * 同名不同义的那几个（floating-panel 的像素尺寸）不受它影响。
   */
  size?: Size
  /**
   * 真正在滚的那个元素；返回 null 即锁页面本身，不探测后代里的滚动容器。
   * 宿主把滚动搬进内容容器（body 本身不滚）时必须给，否则模态浮层背后照样能滚。
   */
  scrollRoot?: () => HTMLElement | null
  /**
   * 作用域禁用：字段集禁用时压进子树，子树里声明了 disabled 的组件一律禁用，行为与禁用面一起到位。
   * 与原生 fieldset[disabled] 同一条语义——外层禁了，组件自己写 false 也拦不住；内层显式写 false 才撤得掉
   * （字段集的 legend 就这么恢复外层）。
   */
  disabled?: boolean
  /**
   * 组件级缺省 props，按组件名分桶，如 `{ 'text-field': { variant: 'subtle' }, button: { tone: 'neutral' } }`。
   * 实例没给的 prop 取这里的值，优先于 size / locale 的应用级缺省；嵌套注入按组件逐键合并，内层胜出。
   * 只收外观与行为开关：value、default* 初值、on* 回调与 translations 写在这里不生效。
   */
  defaults?: XhComponentDefaults
}

/** 组件级缺省：组件名 → 该组件的缺省 props。 */
export type XhComponentDefaults = Readonly<Record<string, Readonly<Record<string, unknown>> | undefined>>

/** 组件级缺省收不收这个键：值与初值归实例或表单，回调与文案另有去处。 */
function isDefaultableKey(key: string): boolean {
  return key !== 'translations' && key !== 'value' && !/^default[A-Z]/.test(key) && !/^on[A-Z]/.test(key)
}

/** 某组件某个 prop 的组件级缺省；没登记或这个键不收时为 undefined。 */
export function componentDefault(component: string, key: string, config: XhConfigBase): unknown {
  return isDefaultableKey(key) ? config.defaults?.[component]?.[key] : undefined
}

/**
 * size 同名不同义的组件：floating-panel 与 resizable 的 size 都是一对像素数，垫一个 'md' 进去会当场坏掉。
 * matrix-code 与 splitter 同属这一类，但它们没有名为 size 的 prop，天然够不着。
 * 判据由 check-config-wiring 守住：headless 里凡是 props 声明了非 Size 型 size 的都要在这儿。
 */
export const SIZE_IS_NOT_AXIS: ReadonlySet<string> = new Set(['floating-panel', 'resizable'])

/**
 * 不吃作用域禁用的组件：字段集（或全局配置里的 disabled）压不到它们，disabled 只认实例上写的值。
 * 选择器这类控件的列表里内嵌的滚动条因此不随控件一起禁用。
 * 判据由 check-config-wiring 守住：名单里的每一项都得是 props 声明了 disabled 的组件。
 */
export const DISABLED_IS_NOT_SCOPED: ReadonlySet<string> = new Set(['scrollbar'])

/** 按组件名分桶的两层逐组件合并：同名组件下按键并，内层胜出。 */
function mergeBuckets<T extends object>(base: T | undefined, over: T | undefined): T | undefined {
  // 外层没有：取内层
  if (!base)
    return over
  // 内层没有：取外层
  if (!over)
    return base
  const out = { ...base } as Record<string, object | undefined>
  // 内层的每个组件桶：外层也有同名组件就逐键并（内层胜），否则直接取内层
  for (const [component, value] of Object.entries(over as Record<string, object | undefined>)) {
    const inherited = out[component]
    out[component] = inherited && value ? { ...inherited, ...value } : (value ?? inherited)
  }
  return out as T
}

/** 逐组件合并文案：同名组件下按键并，内层胜出。 */
export function mergeTranslations(
  base: XhTranslationOverrides | undefined,
  over: XhTranslationOverrides | undefined,
): XhTranslationOverrides | undefined {
  return mergeBuckets(base, over)
}

/**
 * 外层与内层逐键合并。
 *
 * 键缺席与写成 undefined 都算「这一层没说」，一律回落外层——子树里只想改文案时，
 * 不该把外层的 locale 一并抹掉。
 */
export function mergeXhConfig<T extends XhConfigBase>(base: T | undefined, over: T | undefined): T {
  // 外层没有：取内层（或空配置）
  if (!base)
    return over ?? ({} as T)
  // 内层没有：取外层
  if (!over)
    return base
  const out: T = { ...base }
  // 内层明确给了值的键覆盖外层，值是 undefined 视为没说
  for (const [key, value] of Object.entries(over) as Array<[keyof T, unknown]>) {
    if (value !== undefined)
      (out as Record<keyof T, unknown>)[key] = value
  }
  const translations = mergeTranslations(base.translations, over.translations)
  // 文案另行合并：按组件名分桶，不整体覆盖
  if (translations)
    out.translations = translations
  const defaults = mergeBuckets(base.defaults, over.defaults)
  // 组件级缺省按组件名分桶合并
  if (defaults)
    out.defaults = defaults
  return out
}

/** 某个组件看到的文案：全局那一桶垫底，实例自己写的键压上去。 */
export function componentTranslations<T extends object>(
  component: string,
  own: T | undefined,
  config: XhConfigBase,
): T | undefined {
  const globals = (config.translations as Record<string, object | undefined> | undefined)?.[component] as T | undefined
  // 全局没给这个组件的文案：只用实例自己的
  if (!globals)
    return own
  return own ? { ...globals, ...own } : globals
}

/**
 * 能由全局配置垫底的 props。
 *
 * 只收那些「同一个键在所有组件上是同一件事」的：locale 是 BCP 47 标记，size 是三轴那档。
 * translations 不在此列——它按组件名分桶，合并要知道自己是谁，走 componentTranslations。
 */
const GLOBAL_KEYS = ['locale', 'size'] as const

/**
 * 把全局配置垫进一份 props：键在、实例没给才填。先填组件级缺省，再填 size / locale 的应用级缺省。
 *
 * 「键在」这条判据是精确的：Vue 的 props 对象为每个声明过的 prop 都留了键（没传即 undefined），
 * 各适配器交上来的对象字面量同理。所以没声明 size 的组件不会平白多出一个 size。
 *
 * 「实例没给」是值为 undefined；适配器给了 isSet 时，值为 false 而作者没写过这个 prop 也算没给——
 * Vue 的裸 Boolean 没传就是 false，Web Components 的布尔属性交给状态机前多半收成了 false，
 * 不这样认，布尔开关的组件级缺省就落不下来。一个都没填时原样返回，不新建对象。
 *
 * fieldset 为真表示组件落在作者写的禁用原生 `<fieldset>` 里（适配器从组件的节点往上判）：与作用域禁用一样压成禁用。
 * 组件自己、作用域都没禁时另记 FIELDSET_DISABLED_PROP，connect 据此不在 fieldset 里的原生控件上另写 disabled。
 */
export function fillXhConfigDefaults<T extends object>(
  component: string,
  props: T,
  config: XhConfigBase,
  isSet?: (key: string) => boolean,
  fieldset?: boolean,
): T {
  let out: T | undefined
  const current = (): Record<string, unknown> => (out ?? props) as Record<string, unknown>
  const own = config.defaults?.[component]
  // 先填组件级缺省
  if (own) {
    for (const [key, value] of Object.entries(own)) {
      // 缺省值是 undefined、不是可缺省的键，或这个组件没声明这个 prop：跳过
      if (value === undefined || !isDefaultableKey(key) || !(key in props))
        continue
      const given = current()[key]
      // 实例自己给了值就保留；值为 false 而作者没写过（isSet 判）算没给
      if (given !== undefined && !(given === false && isSet && !isSet(key)))
        continue
      out ??= { ...props }
      ;(out as Record<string, unknown>)[key] = value
    }
  }
  // 再填应用级缺省 locale 与 size
  for (const key of GLOBAL_KEYS) {
    // 这个组件的 size 不是尺寸轴：不填
    if (key === 'size' && SIZE_IS_NOT_AXIS.has(component))
      continue
    const value = config[key]
    // 配置没给、组件没声明这个 prop，或实例已有值：跳过
    if (value === undefined || !(key in props) || current()[key] !== undefined)
      continue
    out ??= { ...props }
    ;(out as Record<string, unknown>)[key] = value
  }
  // 作用域禁用不是「没给才填」，是压过：外层禁了，组件自己写 false 也照样禁用
  if (config.disabled === true && !DISABLED_IS_NOT_SCOPED.has(component) && 'disabled' in props && (props as Record<string, unknown>).disabled !== true) {
    out ??= { ...props }
    ;(out as Record<string, unknown>).disabled = true
  }
  // 禁用的原生 fieldset 同样压过；已经禁了（自己写的或作用域给的）就不记来源，原生控件照常写 disabled
  if (fieldset && !DISABLED_IS_NOT_SCOPED.has(component) && 'disabled' in props && current().disabled !== true) {
    out ??= { ...props }
    ;(out as Record<string, unknown>).disabled = true
    ;(out as Record<string, unknown>)[FIELDSET_DISABLED_PROP] = true
  }
  return out ?? props
}

/**
 * 一份 props 并上全局配置：translations 按组件名分桶、locale 与 size 回落；fieldset 同 fillXhConfigDefaults。
 * 一处都没并到就原样返回。
 */
export function withXhConfigBase<T extends object>(
  component: string,
  props: T,
  config: XhConfigBase,
  isSet?: (key: string) => boolean,
  fieldset?: boolean,
): T {
  const filled = fillXhConfigDefaults(component, props, config, isSet, fieldset)
  const own = (props as { translations?: object }).translations
  const translations = componentTranslations(component, own, config)
  // 文案没变：直接返回已填充的那份，不新建对象
  if (translations === own)
    return filled
  return { ...filled, translations } as T
}
