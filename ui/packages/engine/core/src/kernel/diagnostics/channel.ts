/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 全局诊断通道：组件把「这里不对」投递进来，宿主订阅后自行决定打印、收集还是上报。
import type { Cleanup } from '../types'
import type { DiagnosticHandler, DiagnosticRecord, Diagnostics, DiagnosticThreshold } from './types'
import { isDev } from '../utils/dev'

const GLOBAL_KEY = '__XIHAN_UI_DIAGNOSTICS__'

const RANK: Record<DiagnosticThreshold, number> = { silent: 0, error: 1, warn: 2 }

/** 去重记录的容量上限，超出即整体清空，避免长跑进程无界增长。 */
const SEEN_LIMIT = 1000

// 文案参与取键：同一 code 下不同文案是不同的问题，只有逐帧重复的同一条才该被压掉。
function dedupeKey(record: DiagnosticRecord): string {
  return `${record.code}|${record.scope ?? ''}|${record.instanceId ?? ''}|${record.part ?? ''}|${record.message}`
}

/** 日志前缀：[xh] 或 [xh:作用域]。 */
function formatPrefix(record: DiagnosticRecord): string {
  const parts = ['xh']
  // 记录带作用域就写进前缀
  if (record.scope)
    parts.push(record.scope)
  return `[${parts.join(':')}]`
}

/** 输出到控制台：error 级走 console.error，其余走 console.warn。 */
function writeConsole(record: DiagnosticRecord): void {
  const head = `${formatPrefix(record)} ${record.message} (${record.code})`
  const rest: unknown[] = []
  // 有关联节点就一并输出，方便在控制台里点开
  if (record.node)
    rest.push(record.node)
  // 有附加数据也一并输出
  if (record.detail)
    rest.push(record.detail)
  // error 级用 console.error，其余用 console.warn
  if (record.level === 'error')
    console.error(head, ...rest)
  else
    console.warn(head, ...rest)
}

/** 建一个诊断通道：按级别阈值过滤、去重、输出到控制台、分发给订阅者。 */
function createDiagnostics(): Diagnostics {
  const handlers = new Set<DiagnosticHandler>()
  const seen = new Set<string>()
  const defaults = { level: (isDev() ? 'warn' : 'silent') as DiagnosticThreshold, dedupe: true, consoleOutput: isDev() }
  let level = defaults.level
  let dedupe = defaults.dedupe
  let consoleOutput = defaults.consoleOutput

  // 上报一条记录：过阈值 → 去重 → 控制台 → 订阅者。
  const report: Diagnostics['report'] = (record) => {
    // 级别比阈值更细（数值更大）：丢弃
    if (RANK[record.level] > RANK[level])
      return
    // 去重：同样的记录只报一次
    if (dedupe) {
      const key = dedupeKey(record)
      // 已经报过
      if (seen.has(key))
        return
      // 记忆表满了就整张清空重来，避免无限增长
      if (seen.size >= SEEN_LIMIT)
        seen.clear()
      seen.add(key)
    }
    // 开着控制台输出才写控制台
    if (consoleOutput)
      writeConsole(record)
    // 订阅方抛错不得回流进组件
    for (const handler of Array.from(handlers)) {
      // 订阅者抛错只吞掉，不影响其他订阅者与组件
      try {
        handler(record)
      }
      catch {}
    }
  }

  // 订阅诊断记录，返回取消订阅函数。
  const subscribe: Diagnostics['subscribe'] = (handler) => {
    handlers.add(handler)
    const off: Cleanup = () => {
      handlers.delete(handler)
    }
    return off
  }

  return {
    report,
    subscribe,
    setLevel: (next) => {
      level = next
    },
    getLevel: () => level,
    // 开关去重。
    setDedupe: (on) => {
      dedupe = on
      // 关掉去重时顺带清空已报记录，重新打开后从头记
      if (!on)
        seen.clear()
    },
    setConsoleOutput: (on) => {
      consoleOutput = on
    },
    // 恢复默认：清空订阅者与去重记录，阈值、去重与控制台开关回到初始值。
    reset: () => {
      handlers.clear()
      seen.clear()
      level = defaults.level
      dedupe = defaults.dedupe
      consoleOutput = defaults.consoleOutput
    },
  }
}

/** 取全局唯一通道；挂在 globalThis 上，同页面多份副本共用一条。 */
export function getDiagnostics(): Diagnostics {
  const g = globalThis as unknown as Record<string, Diagnostics | undefined>
  return (g[GLOBAL_KEY] ??= createDiagnostics())
}

/** 上报一条诊断记录。 */
export function reportDiagnostic(record: DiagnosticRecord): void {
  getDiagnostics().report(record)
}

/** 订阅诊断记录，返回取消订阅函数。 */
export function onDiagnostic(handler: DiagnosticHandler): Cleanup {
  return getDiagnostics().subscribe(handler)
}

/** 设置诊断级别阈值。 */
export function setDiagnosticsLevel(level: DiagnosticThreshold): void {
  getDiagnostics().setLevel(level)
}

/** 开关诊断去重。 */
export function setDiagnosticsDedupe(on: boolean): void {
  getDiagnostics().setDedupe(on)
}

/** 开关诊断的控制台输出。 */
export function setDiagnosticsConsoleOutput(on: boolean): void {
  getDiagnostics().setConsoleOutput(on)
}

/** 恢复诊断通道的默认设置。 */
export function resetDiagnostics(): void {
  getDiagnostics().reset()
}
