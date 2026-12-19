/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 效果定义帮助器。参数规格写起来很啰嗦，这几个工厂把它压成一行，
// 顺带保证 min/max/step/default 一个都不会漏。

import type {
  BackgroundEffect,
  BooleanParamSpec,
  ColorParamSpec,
  EnumParamSpec,
  NumberParamSpec,
} from '../types'

/** 登记一个效果定义，原样返回，仅用于类型推断。 */
export function defineEffect(effect: BackgroundEffect): BackgroundEffect {
  return effect
}

/** 数值参数规格：取值范围 [min, max]、步长 step、默认值 value。 */
export function numberSpec(
  label: string,
  min: number,
  max: number,
  step: number,
  value: number,
): NumberParamSpec {
  return { kind: 'number', label, min, max, step, default: value }
}

/** 颜色参数规格（十六进制色值）。 */
export function colorSpec(label: string, value: string): ColorParamSpec {
  return { kind: 'color', label, default: value }
}

/** 布尔参数规格。 */
export function boolSpec(label: string, value: boolean): BooleanParamSpec {
  return { kind: 'boolean', label, default: value }
}

/** 枚举参数规格：values 是可选值，value 是默认值。 */
export function enumSpec(label: string, values: readonly string[], value: string): EnumParamSpec {
  return { kind: 'enum', label, values, default: value }
}

/** 几乎每个效果都有的两项。 */
export const SPEED = numberSpec('速度', 0, 3, 0.05, 1)
export const INTENSITY = numberSpec('强度', 0, 2, 0.05, 1)
export const OPACITY = numberSpec('不透明度', 0, 1, 0.01, 1)
export const POINTER = numberSpec('指针影响', 0, 2, 0.05, 1)
export const GRAIN = numberSpec('噪点', 0, 1, 0.01, 0.2)
export const SEED = numberSpec('随机种子', 0, 999, 1, 0)
