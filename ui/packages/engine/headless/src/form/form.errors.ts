/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 错误表的纯运算，不碰 DOM、不看状态机。
// 不变量：在表里 = 这个字段此刻有错。空串与 undefined 不是一条错误，而是"把这条清掉"。

import type { FormPath } from './form.path'
import { deleteFormPathValue, formPathEntries, getFormPathValue, hasFormPathValue, setFormPathValue } from './form.path'

/** 字段路径 → 错误文案。数组路径不落进普通对象键。 */
export type FormErrors = import('./form.path').FormPathRecord<string>

/**
 * 允许"清空"的错误表写法：校验函数的返回值与命令式的 setFieldError 都收这个形状，
 * 空串 / undefined / null 表示这条没有错误。
 */
export type FormErrorPatch = import('./form.path').FormPathRecord<string | undefined | null>

/** 有效的错误文案：非空字符串。 */
function isMessage(value: unknown): value is string {
  return typeof value === 'string' && value !== ''
}

/**
 * 清理成规范的错误表：只留下非空字符串。
 * 校验函数的返回值、受控的 errors、defaultErrors 三条入口都要过这一道。
 */
export function normalizeFormErrors(raw: FormErrorPatch | undefined | null): FormErrors {
  let out: FormErrors = {}
  // 没给：空表
  if (!raw)
    return out
  // 只收有文案的路径，空串、null、undefined 都当这条没错
  for (const [path, message] of formPathEntries(raw)) {
    if (isMessage(message))
      out = setFormPathValue(out, path, message)
  }
  return out
}

/**
 * 按字段合并：patch 里给了文案就写上，给空的就删掉，没提到的字段原样不动。
 * 逐字段校验（blur / change）走这条。
 *
 * 没有任何改动时原样返回 current（同一个引用），调用方据此跳过一次通知。
 */
export function mergeFormErrors(current: FormErrors, patch: FormErrorPatch): FormErrors {
  let changed = false
  let out: FormErrors = current
  // 逐条合并 patch 里的路径
  for (const [path, message] of formPathEntries(patch)) {
    // 给了文案：与现有不同才写入
    if (isMessage(message)) {
      if (getFormPathValue(out, path) !== message) {
        out = setFormPathValue(out, path, message)
        changed = true
      }
      continue
    }
    // 没给文案：现有的就删掉
    if (hasFormPathValue(out, path)) {
      out = deleteFormPathValue(out, path)
      changed = true
    }
  }
  return changed ? out : current
}

/** 表里的字段名，保持插入顺序。 */
export function formErrorNames(errors: FormErrors): FormPath[] {
  return formPathEntries(errors).map(([path]) => path)
}

/**
 * 两张错误表逐键比。
 * 不能用 cell 默认的 Object.is：受控时每读一次都会把 prop 清理成一张新表，引用恒不相等。
 */
export function sameFormErrors(a: FormErrors, b: FormErrors | undefined): boolean {
  // 没有对照表：算不同
  if (!b)
    return false
  const aEntries = formPathEntries(a)
  const bEntries = formPathEntries(b)
  // 条数不同必然不同
  if (aEntries.length !== bEntries.length)
    return false
  return aEntries.every(([path, message]) => getFormPathValue(b, path) === message && hasFormPathValue(b, path))
}

/**
 * 提交失败后焦点该落在哪个字段上：按文档序取第一个出错的字段。
 *
 * domOrder 里一个都没命中时退回键序的第一条——字段容器可能压根没渲染
 * （分步表单的下一步、条件字段），此时给不出文档序。
 */
export function firstFormErrorName(domOrder: readonly FormPath[], errors: FormErrors): FormPath | null {
  // 按文档序找第一个确实有错的字段
  for (const name of domOrder) {
    if (hasFormPathValue(errors, name))
      return name
  }
  return formErrorNames(errors)[0] ?? null
}
