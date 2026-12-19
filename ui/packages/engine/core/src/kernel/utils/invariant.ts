/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 不变式断言。两者都投递进诊断通道；invariant 在 dev 下额外抛错。
import { reportDiagnostic } from '../diagnostics/channel'
import { DIAGNOSTIC_CODES } from '../diagnostics/codes'
import { isDev } from './dev'

/** 断言：条件不成立时报一条 error 诊断，开发构建里再抛错；生产构建只报告不抛。 */
export function invariant(condition: unknown, message: string): asserts condition {
  // 条件成立，什么都不做
  if (condition)
    return
  reportDiagnostic({ code: DIAGNOSTIC_CODES.invariant, level: 'error', message })
  // 只有开发构建才抛错
  if (isDev())
    throw new Error(`[xh:invariant] ${message}`)
}

/** 警告：条件不成立时报一条 warn 诊断，不抛错。 */
export function warn(condition: unknown, message: string): void {
  // 条件成立，什么都不做
  if (condition)
    return
  reportDiagnostic({ code: DIAGNOSTIC_CODES.warn, level: 'warn', message })
}
