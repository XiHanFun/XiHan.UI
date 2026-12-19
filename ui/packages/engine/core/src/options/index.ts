/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/core/options —— 选项与选项树的结构校验：选择、单选组、复选组、树选择、级联等组件吃的节点形状，
// 供模板保存、宿主数据与设计器的属性检查共用。只看数据的结构，不碰状态机与 DOM。

import type { Tone } from '../kernel/types'
import { appendJsonPointer, isPlainObject } from '../json'

/**
 * 选项结构的问题码：
 * - `not-array`：选项列表或 `children` 不是数组；
 * - `not-object`：某个选项不是普通对象；
 * - `invalid-value` / `invalid-label` / `invalid-disabled` / `invalid-description` / `invalid-tone` / `invalid-has-children`：对应的键取值不合法，或必填的 `value`（以及要求时的 `label`）缺失；
 * - `unknown-key`：严格模式下出现了选项没有的键（非树形时 `children` 与 `hasChildren` 也算）；
 * - `duplicate-value`：`value` 重复，按 `unique` 判定范围；
 * - `too-deep`：树的层数超过上限。
 */
export type OptionViolationCode
  = | 'not-array'
    | 'not-object'
    | 'invalid-value'
    | 'invalid-label'
    | 'invalid-disabled'
    | 'invalid-description'
    | 'invalid-tone'
    | 'invalid-has-children'
    | 'unknown-key'
    | 'duplicate-value'
    | 'too-deep'

/** 第一处问题：`pointer` 是出问题的位置（JSON Pointer，相对传入的值），`code` 是原因。 */
export interface OptionViolation {
  readonly pointer: string
  readonly code: OptionViolationCode
}

/** 校验选项。 */
export interface OptionViolationOptions {
  /** 是否为选项树：允许 `children` 与 `hasChildren`。缺省 `false`。 */
  readonly tree?: boolean
  /** `value` 不得重复的范围：同一层（`level`，缺省）或整棵树（`tree`）。按值单选的树选择用 `tree`。 */
  readonly unique?: 'level' | 'tree'
  /** 树的层数上限，顶层为第 1 层，缺省 32。 */
  readonly maxDepth?: number
  /** 是否要求每个选项都有 `label`。缺省 `false`，组件以 `value` 回退显示。 */
  readonly requireLabel?: boolean
  /** 严格模式：出现选项没有的键即报 `unknown-key`。缺省 `false`，组件不理会多余的键。 */
  readonly strict?: boolean
  /**
   * `value` 收哪些取值：返回 false 报 `invalid-value`。缺省只收字符串（选择类组件吃的形状）；
   * 设计器里取值是数字、布尔这类选项列表（报表参数的候选项）按自己的值类型给。重复按 `Object.is` 判。
   */
  readonly isValue?: (value: unknown) => boolean
}

const TONES: ReadonlySet<string> = new Set(['brand', 'neutral', 'success', 'warning', 'danger', 'info'] satisfies Tone[])
const FLAT_KEYS: ReadonlySet<string> = new Set(['value', 'label', 'disabled', 'tone', 'description'])
const TREE_KEYS: ReadonlySet<string> = new Set([...FLAT_KEYS, 'children', 'hasChildren'])

/** 构造一条违规记录：路径（JSON Pointer）加原因码。 */
function violation(pointer: string, code: OptionViolationCode): OptionViolation {
  return Object.freeze({ pointer, code })
}

/** 是否缺省或字符串。 */
function optionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string'
}

/** 是否缺省或布尔。 */
function optionalBoolean(value: unknown): boolean {
  return value === undefined || typeof value === 'boolean'
}

/**
 * 查找选项列表里第一处不合法的位置；整体合法时返回 `undefined`。
 * 每个选项须是 `{ value: string, label?: string, disabled?: boolean, tone?: Tone, description?: string }`，
 * 选项树另可带 `children`（选项数组）与 `hasChildren`（布尔，懒加载分支）。
 */
export function findOptionViolation(value: unknown, options: OptionViolationOptions = {}): OptionViolation | undefined {
  const tree = options.tree === true
  const maxDepth = options.maxDepth ?? 32
  const allowed = tree ? TREE_KEYS : FLAT_KEYS
  const everywhere = options.unique === 'tree' ? new Set<unknown>() : null
  const isValue = options.isValue ?? ((value: unknown): boolean => typeof value === 'string')

  // 校验一个选项数组：depth 从 1 起，超过上限视为过深
  function visitList(list: unknown, pointer: string, depth: number): OptionViolation | undefined {
    // 不是数组
    if (!Array.isArray(list))
      return violation(pointer, 'not-array')
    // 嵌套过深
    if (depth > maxDepth)
      return violation(pointer, 'too-deep')
    // 值唯一性的范围：unique 为 tree 时整棵树共用，否则每个数组各自检查
    const seen = everywhere ?? new Set<unknown>()
    // 逐个选项检查，遇到第一处问题就返回
    for (let index = 0; index < list.length; index += 1) {
      const at = appendJsonPointer(pointer, index)
      const found = visitItem(list[index], at, depth, seen)
      // 这个选项有问题
      if (found !== undefined)
        return found
    }
    return undefined
  }

  // 校验单个选项：必须是普通对象，值合法且不重复，可选字段类型正确；选项树再看 hasChildren 与 children
  function visitItem(item: unknown, pointer: string, depth: number, seen: Set<unknown>): OptionViolation | undefined {
    // 不是普通对象
    if (!isPlainObject(item))
      return violation(pointer, 'not-object')
    // 严格模式：不允许出现约定之外的键
    if (options.strict === true) {
      const unknown = Object.keys(item).find(key => !allowed.has(key))
      // 有多余的键
      if (unknown !== undefined)
        return violation(appendJsonPointer(pointer, unknown), 'unknown-key')
    }
    // 值必须通过 isValue（缺省要求是字符串）
    if (!isValue(item.value))
      return violation(appendJsonPointer(pointer, 'value'), 'invalid-value')
    // 值重复
    if (seen.has(item.value))
      return violation(appendJsonPointer(pointer, 'value'), 'duplicate-value')
    seen.add(item.value)
    // 要求 label 时必须是字符串，否则可缺省但给了就得是字符串
    if (options.requireLabel === true ? typeof item.label !== 'string' : !optionalString(item.label))
      return violation(appendJsonPointer(pointer, 'label'), 'invalid-label')
    // disabled 给了就必须是布尔
    if (!optionalBoolean(item.disabled))
      return violation(appendJsonPointer(pointer, 'disabled'), 'invalid-disabled')
    // description 给了就必须是字符串
    if (!optionalString(item.description))
      return violation(appendJsonPointer(pointer, 'description'), 'invalid-description')
    // tone 给了就必须是已知的语气
    if (item.tone !== undefined && !(typeof item.tone === 'string' && TONES.has(item.tone)))
      return violation(appendJsonPointer(pointer, 'tone'), 'invalid-tone')
    // 平铺列表到这里就够了
    if (!tree)
      return undefined
    // hasChildren 给了就必须是布尔
    if (!optionalBoolean(item.hasChildren))
      return violation(appendJsonPointer(pointer, 'hasChildren'), 'invalid-has-children')
    // 有 children 就递归检查子数组，深度加一
    return item.children === undefined ? undefined : visitList(item.children, appendJsonPointer(pointer, 'children'), depth + 1)
  }

  return visitList(value, '', 1)
}
