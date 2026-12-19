/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 声明式校验规则的纯运算：不碰 DOM、不看状态机。
// 语义：非 required 规则对空值放行（空值只由 required 拦）；一个字段按规则声明序首败即停；
// 文案取 rule.message → 表单 validateMessages → translations → 英文语言包，模板里 {name}/{min}/{max} 现场代入。
import type { FormErrorPatch, FormErrors } from './form.errors'
import type { FormPath } from './form.path'
import type { FormRule, FormRules, FormRuleType, FormTranslations, FormValidateMessages, FormValues } from './form.types'
import { FORM_EN_US } from '../locale/en-US'
import { graphemeLength } from '../shared/grapheme'
import { normalizeFormErrors } from './form.errors'
import { formPathEntries, getFormPathValue, setFormPathValue } from './form.path'

/**
 * 表单这一层的文案模板：validateMessages 逐条压在 translations（含全局语言包）之上，type 按类再逐条并。
 * 两边都没给时原样返回 undefined，规则运算再退英文语言包。
 */
export function formValidateMessages(
  validateMessages: FormValidateMessages | undefined,
  translations: Partial<FormTranslations> | undefined,
): FormValidateMessages | undefined {
  // 没给语言包：直接用 validateMessages
  if (!translations)
    return validateMessages
  // 没给 validateMessages：直接用语言包
  if (!validateMessages)
    return translations
  const out: FormValidateMessages = { ...translations }
  // 作者逐条写的文案压在语言包上，type 另按类并
  for (const [key, value] of Object.entries(validateMessages) as Array<[keyof FormValidateMessages, unknown]>) {
    if (value !== undefined && key !== 'type')
      (out as Record<string, unknown>)[key] = value
  }
  // type 按类合并，作者写的盖过语言包
  if (validateMessages.type)
    out.type = { ...translations.type, ...validateMessages.type }
  return out
}

const BLANK_RE = /^\s*$/

/** 这组规则里有没有 required：字段的必填标记（aria-required 与星号）从这里推。 */
export function hasRequiredRule(rules: FormRule | FormRule[] | undefined): boolean {
  // 没有规则
  if (!rules)
    return false
  return (Array.isArray(rules) ? rules : [rules]).some(rule => !!rule.required)
}

/**
 * 空值判定：required 拦的就是这些。
 * undefined、null、只含空白的字符串（空白按 Unicode 判定，含不换行空格与全角空格）、
 * 空数组，以及元素逐个按同一规则判定全为空的数组；false 与 0 不算空。
 */
export function isEmptyFormValue(value: unknown): boolean {
  // undefined 与 null 算空
  if (value === undefined || value === null)
    return true
  // 字符串：全空白算空
  if (typeof value === 'string')
    return BLANK_RE.test(value)
  return Array.isArray(value) && value.every(isEmptyFormValue)
}

/** 把模板里的 {name}、{min} 等占位符替换成对应值；没有对应值的占位符原样保留。 */
function interpolate(template: string, slots: Record<string, string | number | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const hit = slots[key]
    return hit === undefined ? whole : String(hit)
  })
}

const EMAIL_RE = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/

/** 读成数字：数字（非 NaN）或可解析的非空字符串，其余为 null。 */
function numeric(value: unknown): number | null {
  if (typeof value === 'number')
    return Number.isNaN(value) ? null : value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isNaN(parsed) ? null : parsed
  }
  return null
}

/** 值不符合声明的类型时为 true。 */
function typeError(type: FormRuleType, value: unknown): boolean {
  switch (type) {
    case 'string': return typeof value !== 'string'
    case 'number': return numeric(value) === null
    case 'integer': {
      const n = numeric(value)
      return n === null || !Number.isInteger(n)
    }
    case 'email': return typeof value !== 'string' || !EMAIL_RE.test(value)
    case 'url': {
      // url：必须是字符串，且能被 URL 解析
      if (typeof value !== 'string')
        return true
      try {
        void new URL(value)
        return false
      }
      catch {
        return true
      }
    }
    case 'array': return !Array.isArray(value)
  }
}

/**
 * min/max 的度量：规则声明了数值类型就按数值比（字符串数字也认），
 * 其余数值直接比大小、字符串按字素数比、数组按元素数比；量不出来的不拦。
 */
function measure(value: unknown, type: FormRuleType | undefined): { size: number, byLength: boolean } | null {
  // 声明了数值类型：只看能不能读成数字
  if (type === 'number' || type === 'integer') {
    const n = numeric(value)
    return n === null ? null : { size: n, byLength: false }
  }
  const n = numeric(value)
  // 没声明数值类型但值本身是数字：按数值比
  if (typeof value !== 'string' && n !== null)
    return { size: n, byLength: false }
  // 字符串按字素数比
  if (typeof value === 'string')
    return { size: graphemeLength(value), byLength: true }
  // 数组按元素数比
  if (Array.isArray(value))
    return { size: value.length, byLength: true }
  return null
}

/**
 * 跑一个字段的一组规则，首败即停。
 * 全同步时同步返回，任何一条 validator 给了 Promise 才转异步——调用方据此保住同步捷径。
 */
export function runFieldRules(
  rules: FormRule | FormRule[],
  value: unknown,
  values: FormValues,
  name: FormPath,
  messages: FormValidateMessages | undefined,
): string | undefined | Promise<string | undefined> {
  const list = Array.isArray(rules) ? rules : [rules]

  // 取这条规则的失败文案：规则自带的优先，其次表单语言包，最后英文默认，再填占位符
  const messageOf = (rule: FormRule, kind: keyof FormValidateMessages | 'type', slots: Record<string, string | number | undefined>, type?: FormRuleType): string => {
    if (rule.message)
      return rule.message
    // 取类型错误的文案
    if (kind === 'type') {
      const t = type!
      return interpolate(messages?.type?.[t] ?? FORM_EN_US.type[t], slots)
    }
    const template = (messages?.[kind] as string | undefined) ?? FORM_EN_US[kind]
    return interpolate(template, slots)
  }

  // 同步部分：required、类型、min / max、pattern 依次检查，返回失败文案；都通过且有 validator 返回 'validator' 交给后面，没有就返回 undefined
  const checkSync = (rule: FormRule): string | undefined | 'validator' => {
    const slots = { name: typeof name === 'string' ? name : JSON.stringify(name), min: rule.min, max: rule.max }
    if (rule.required && isEmptyFormValue(value))
      return messageOf(rule, 'required', slots)
    // 非必填规则对空值放行：空不空归 required 管
    if (isEmptyFormValue(value))
      return rule.validator ? 'validator' : undefined
    if (rule.type && typeError(rule.type, value))
      return messageOf(rule, 'type', slots, rule.type)
    if (rule.min !== undefined || rule.max !== undefined) {
      const m = measure(value, rule.type)
      // 量得出大小才比
      if (m) {
        if (rule.min !== undefined && m.size < rule.min)
          return messageOf(rule, m.byLength ? 'minLength' : 'minNumber', slots)
        if (rule.max !== undefined && m.size > rule.max)
          return messageOf(rule, m.byLength ? 'maxLength' : 'maxNumber', slots)
      }
    }
    // 每次匹配从头开始，既不消费也不重置作者正则的 lastIndex。
    if (rule.pattern && typeof value === 'string' && !new RegExp(rule.pattern.source, rule.pattern.flags).test(value))
      return messageOf(rule, 'pattern', slots)
    return rule.validator ? 'validator' : undefined
  }

  /** 从第 i 条起继续跑；遇到异步 validator 才把余下的挂进 Promise 链。 */
  const runFrom = (i: number): string | undefined | Promise<string | undefined> => {
    // 从第 i 条往后：同步检查通过就看下一条，失败即停，遇到 validator 才调用
    for (let at = i; at < list.length; at++) {
      const rule = list[at]!
      const verdict = checkSync(rule)
      // 这条通过且没有 validator：看下一条
      if (verdict === undefined)
        continue
      // 同步检查失败：首败即停
      if (verdict !== 'validator')
        return verdict
      const out = rule.validator!(value, values)
      // 异步 validator：余下的规则挂在它的 Promise 后继续跑
      if (out instanceof Promise) {
        return out.then((message) => {
          if (typeof message === 'string' && message !== '')
            return rule.message ?? message
          return runFrom(at + 1) as string | undefined | Promise<string | undefined>
        })
      }
      // 同步 validator 返回非空字符串即失败
      if (typeof out === 'string' && out !== '')
        return rule.message ?? out
    }
    return undefined
  }

  return runFrom(0)
}

/**
 * 整表跑：声明式规则逐字段跑完，再并入 validate 函数的结果（同字段两边都报错时规则赢）。
 * 全同步时同步返回 FormErrors；任何一边转异步才返回 Promise。
 */
export function runFormRules(
  rules: FormRules | undefined,
  validate: ((values: FormValues) => FormErrorPatch | Promise<FormErrorPatch>) | undefined,
  values: FormValues,
  messages: FormValidateMessages | undefined,
): FormErrors | Promise<FormErrors> {
  let ruleOutcomes: FormErrorPatch = {}
  const pending: Array<Promise<void>> = []
  let custom: FormErrorPatch | Promise<FormErrorPatch> | undefined
  try {
    // 声明式规则逐字段跑，异步的收进 pending；之后再跑 validate 函数
    for (const [name, rule] of formPathEntries(rules)) {
      const out = runFieldRules(rule, getFormPathValue(values, name), values, name, messages)
      // 异步规则：落定后写进结果
      if (out instanceof Promise)
        pending.push(out.then((message) => { ruleOutcomes = setFormPathValue(ruleOutcomes, name, message) }))
      else
        ruleOutcomes = setFormPathValue(ruleOutcomes, name, out)
    }
    custom = validate?.(values)
  }
  catch (cause) {
    // 没有异步任务在跑：同步异常直接抛出
    if (pending.length === 0)
      throw cause
    // 已启动的异步规则与这次同步异常一起交给聚合，避免前者晚到的拒绝失去处理器。
    pending.push(Promise.reject(cause))
  }

  // 并入 validate 的结果，同字段规则的文案优先
  const merge = (customErrors: FormErrorPatch | undefined): FormErrors => {
    let out = normalizeFormErrors(customErrors)
    // 规则报了错的字段覆盖 validate 的
    for (const [name, message] of formPathEntries(ruleOutcomes)) {
      if (typeof message === 'string' && message !== '')
        out = setFormPathValue(out, name, message)
      // 规则说没错但 validate 报了错：保留 validate 的那条（跨字段规则常写在那儿）
    }
    return out
  }

  // 全同步：同步返回；任何一边异步：等齐后再并
  if (pending.length === 0 && !(custom instanceof Promise))
    return merge(custom)
  return Promise.all([Promise.all(pending), Promise.resolve(custom)]).then(([, customErrors]) => merge(customErrors))
}
