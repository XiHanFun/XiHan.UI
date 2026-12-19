/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 机器错误类型与错误码，以及投递进诊断通道的入口。
import { DIAGNOSTIC_CODES, isDev, reportDiagnostic } from '../kernel'

export type MachineErrorCode
  = | 'DUPLICATE_STATE_ID'
    | 'ORPHAN_INITIAL'
    | 'MISSING_INITIAL'
    | 'BAD_INITIAL'
    | 'UNKNOWN_ACTION'
    | 'UNKNOWN_GUARD'
    | 'UNKNOWN_EFFECT'
    | 'INLINE_IMPL'
    | 'REDUNDANT_TAG'
    | 'INVALID_DELAY'
    | 'BAD_DELAY_EVENT'
    | 'TRACK_UNSTABLE_DEP'
    | 'IMPURE_COMPUTED'
    | 'WATCH_SIDE_EFFECT'
    | 'EVENT_LOOP'
    | 'SEND_BEFORE_MOUNT'
    | 'MISSING_SCOPE_ID'
    | 'DUPLICATE_SERVICE_MOUNT'
    | 'DUPLICATE_EFFECT_PATH'
    | 'MACHINE_CRASHED'
    | 'MISSING_ACTION'
    | 'MISSING_GUARD'
    | 'MISSING_EFFECT'
    | 'UNSTABLE_PROPS'
    | 'BAD_TARGET'

export class MachineError extends Error {
  readonly code: MachineErrorCode
  readonly machineName?: string
  constructor(code: MachineErrorCode, message: string, machineName?: string, options?: ErrorOptions) {
    super(`[xh:machine:${code}]${machineName ? ` (${machineName})` : ''} ${message}`, options)
    this.name = 'MachineError'
    this.code = code
    this.machineName = machineName
  }
}

/** 构造状态机错误并投递到诊断通道，返回这个错误对象；includeReason 时把错误本身也放进诊断详情。 */
function reportMachineError(
  code: MachineErrorCode,
  message: string,
  machineName?: string,
  includeReason = false,
): MachineError {
  const error = new MachineError(code, message, machineName)
  reportDiagnostic({
    code: DIAGNOSTIC_CODES.machineError,
    level: 'error',
    message: error.message,
    scope: machineName,
    detail: includeReason ? { machineCode: code, reason: error } : { machineCode: code },
  })
  return error
}

/** 投递进诊断通道，dev 下额外抛出；prod 下不抛，由订阅方决定怎么处置。 */
export function raiseMachineError(code: MachineErrorCode, message: string, machineName?: string): void {
  const error = reportMachineError(code, message, machineName)
  // 开发构建抛出，生产构建只投递不抛
  if (isDev())
    throw error
}

/** 投递进诊断通道后始终抛出同一个错误，用于任何环境都不能继续的机器契约。 */
export function throwMachineError(code: MachineErrorCode, message: string, machineName?: string): never {
  throw reportMachineError(code, message, machineName, true)
}

/** 把异常转成可读文字；格式化本身出错时给占位文字。 */
function describeMachineFailure(reason: unknown): string {
  // 异常可能是任意值，取文字也可能抛
  try {
    return reason instanceof Error ? reason.message : String(reason)
  }
  catch {
    return '<无法格式化的异常>'
  }
}

/** 上报机器在停机时携带的崩溃原因。 */
export function reportMachineCrash(reason: unknown, machineName?: string): void {
  reportDiagnostic({
    code: DIAGNOSTIC_CODES.machineError,
    level: 'error',
    message: describeMachineFailure(reason),
    scope: machineName,
    detail: {
      machineCode: 'MACHINE_CRASHED' satisfies MachineErrorCode,
      reason,
    },
  })
}
