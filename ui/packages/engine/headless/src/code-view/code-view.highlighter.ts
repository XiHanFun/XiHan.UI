/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { HighlighterPort } from '@xihan-ui/core'

const DEFAULT_HIGHLIGHTER_MODULE = '@xihan-ui/code-highlight'
const MISSING_MODULE_CODES = new Set(['ERR_MODULE_NOT_FOUND', 'MODULE_NOT_FOUND'])
const MISSING_MODULE_MESSAGES = [
  'Cannot find package',
  'Cannot find module',
  'Failed to resolve module specifier',
]

export interface CodeViewHighlighterModule {
  createHighlighter: () => HighlighterPort
}

export type CodeViewHighlighterLoader = () => Promise<CodeViewHighlighterModule>

export interface CodeViewHighlighterResource {
  /** 幂等触发一次模块请求；实例显式关闭默认高亮时不应调用。 */
  request: () => void
  /** 当前默认实现；模块缺席时为 null，加载或初始化失败时抛出原始异常。 */
  read: () => HighlighterPort | null
  /** 实现到达、确认缺席或失败时通知；框架适配器据此接各自响应式更新。 */
  subscribe: (listener: () => void) => () => void
}

/**
 * 只把明确指向默认可选 peer 的解析失败判为“能力未安装”。
 * 网络、模块求值和实现初始化异常不能被降级成纯文本。
 */
export function isCodeViewHighlighterUnavailable(error: unknown): boolean {
  const seen = new Set<unknown>()
  let current = error
  // 沿 cause 链逐层查；seen 防止循环引用卡住
  while (current instanceof Error && !seen.has(current)) {
    seen.add(current)
    const message = current.message
    const code = (current as Error & { code?: unknown }).code
    // 报错信息指向默认着色包，并且是「找不到模块」一类：判为未安装
    if (message.includes(DEFAULT_HIGHLIGHTER_MODULE)
      && ((typeof code === 'string' && MISSING_MODULE_CODES.has(code))
        || MISSING_MODULE_MESSAGES.some(pattern => message.includes(pattern)))) {
      return true
    }
    current = (current as Error & { cause?: unknown }).cause
  }
  return false
}

/**
 * 默认高亮器的异步资源真源。模块 loader 留在适配器，Headless 不反向依赖可选 feature；
 * 请求去重、结果缓存、订阅和失败边界只在这里实现一次。
 */
export function createCodeViewHighlighterResource(
  loadModule: CodeViewHighlighterLoader,
): CodeViewHighlighterResource {
  type State = 'idle' | 'loading' | 'ready' | 'unavailable' | 'failed'

  let state: State = 'idle'
  let highlighter: HighlighterPort | null = null
  let failure: unknown
  const listeners = new Set<() => void>()

  // 通知所有订阅者：状态变了
  const notify = (): void => {
    // 逐个通知
    for (const listener of listeners)
      listener()
  }

  return {
    // 请求默认着色实现：只在 idle 时发起一次加载，其余状态不重复请求
    request: () => {
      // 已请求过（加载中、就绪或失败）：不重复
      if (state !== 'idle')
        return
      state = 'loading'
      void loadModule().then(
        (module) => {
          // 加载到了：创建着色器；创建失败按失败处理
          try {
            highlighter = module.createHighlighter()
            state = 'ready'
          }
          catch (error) {
            failure = error
            state = 'failed'
          }
          notify()
        },
        (error: unknown) => {
          // 加载失败：包没装就记为未安装（降级成纯文本），其余错误记为失败
          if (isCodeViewHighlighterUnavailable(error)) {
            state = 'unavailable'
          }
          else {
            failure = error
            state = 'failed'
          }
          notify()
        },
      )
    },
    // 读当前着色实现：失败时把原始错误抛给读取方，未就绪或未安装时为 null
    read: () => {
      // 失败：不降级成纯文本，原样抛出
      if (state === 'failed')
        throw failure
      return highlighter
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
