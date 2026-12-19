/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// HTTP + SSE 传输实现：stream() 不抛异常，错误路径一律先产一条事件再结束。
import type { ChatRequest } from '../model/message'
import type { NormalizedEvent } from '../reduce/events'
import type { Transport } from './transport'
import { normalizeDataStreamV1 } from '../normalize/datastream-v1'
import { createSseReader } from './sse-reader'

export const DATA_STREAM_HEADER = 'x-vercel-ai-ui-message-stream'
export const DATA_STREAM_VERSION = 'v1'

export interface HttpSseTransportOptions {
  url: string
  /** 每次请求时取一次的附加请求头。 */
  headers?: () => Record<string, string>
  /** 自定义 fetch，默认 globalThis.fetch。 */
  fetch?: typeof globalThis.fetch
  now?: () => number
}

/** 把异常映射成事件：取消产 abort，其余产 retryable 的 error。 */
function toFailureEvent(err: unknown, signal: AbortSignal, receivedTime: number): NormalizedEvent {
  const aborted = signal.aborted || (typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'AbortError')
  // 被取消（信号已中止或抛 AbortError）：产出 abort 事件，不当作失败
  if (aborted) {
    const reason: unknown = signal.reason
    return { kind: 'abort', reason: typeof reason === 'string' ? reason : undefined, receivedTime }
  }
  return { kind: 'error', errorText: String(err), retryable: true, receivedTime }
}

/** 关闭响应体，已关闭或已被读取器锁定时忽略异常。 */
async function safeCancel(body: ReadableStream<Uint8Array> | null): Promise<void> {
  // 没有响应体
  if (body === null)
    return
  try {
    await body.cancel()
  }
  catch {
    // 已关闭或仍被锁定，无需处理
  }
}

/** 建基于 HTTP POST + SSE 的传输层：发请求、校验响应，再把数据流协议 v1 的帧归一成内部事件；出错与取消也转成事件，不向外抛异常。 */
export function createHttpSseTransport(options: HttpSseTransportOptions): Transport {
  // 包一层调用而非直接取引用，保留 fetch 的 this 绑定
  const doFetch: typeof globalThis.fetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init))
  const now = options.now ?? Date.now

  // 一次请求的事件流：请求失败、非 2xx、协议头不符、没有正文各产出一个 error 事件后结束；否则读 SSE 帧并归一，归一不出事件的帧跳过
  async function* stream(req: ChatRequest, signal: AbortSignal): AsyncGenerator<NormalizedEvent> {
    let res: Response
    // 发请求；网络错误或被中止转成失败事件
    try {
      res = await doFetch(options.url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'accept': 'text/event-stream',
          ...options.headers?.(),
        },
        // trigger 与 messageId 让服务端分得清重新生成、续写与普通提问，缺席时 JSON 里不出现
        body: JSON.stringify({
          messages: req.messages,
          threadId: req.threadId,
          trigger: req.trigger,
          messageId: req.messageId,
          ...req.body,
        }),
        signal,
      })
    }
    catch (err) {
      yield toFailureEvent(err, signal, now())
      return
    }

    // 非 2xx：429 与 5xx 视为可重试，其余不可重试
    if (!res.ok) {
      await safeCancel(res.body)
      yield {
        kind: 'error',
        errorText: `AI 流请求失败：HTTP ${res.status}`,
        retryable: res.status === 429 || res.status >= 500,
        receivedTime: now(),
      }
      return
    }

    // 协议版本不符则不读 body 直接报错
    if (res.headers.get(DATA_STREAM_HEADER) !== DATA_STREAM_VERSION) {
      await safeCancel(res.body)
      yield {
        kind: 'error',
        errorText: `AI 流协议版本不符：需要响应头 ${DATA_STREAM_HEADER}: ${DATA_STREAM_VERSION}`,
        retryable: false,
        receivedTime: now(),
      }
      return
    }

    const body = res.body
    // 没有可读取的正文
    if (body === null) {
      yield { kind: 'error', errorText: 'AI 流响应没有可读取的正文', retryable: false, receivedTime: now() }
      return
    }

    // 读 SSE 帧并归一；读流途中出错或被中止同样转成失败事件，最后总会关掉响应体
    try {
      for await (const frame of createSseReader(body, { now })) {
        const ev = normalizeDataStreamV1(frame)
        // 归一返回 null 的帧没有对应事件：跳过
        if (ev !== null)
          yield ev
      }
    }
    catch (err) {
      yield toFailureEvent(err, signal, now())
    }
    finally {
      await safeCancel(body)
    }
  }

  return { stream }
}
