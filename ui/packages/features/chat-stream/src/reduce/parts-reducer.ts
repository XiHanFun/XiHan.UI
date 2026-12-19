/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 把归一事件归约成一条消息：parts 只追加不改序，异常事件走警告并丢弃。
import type { Role, UIMessage } from '../model/message'
import type { ReasoningPart, TextPart, ToolPart, UIMessagePart } from '../model/part-kinds'
import type { BlockIndex, ToolIndex } from './block-registry'
import type { BlockKey, NormalizedEvent } from './events'
import { warn } from '@xihan-ui/core'
import { withEntry, withoutEntry } from './block-registry'

export interface ReduceState {
  readonly message: UIMessage
  readonly openBlocks: BlockIndex
  readonly openTools: ToolIndex
  /**
   * 续写时接着长的那个正文块的下标：本轮第一个 text-start 重开它而不是另起一块，
   * 续上的字与截断前的半句连成一段。用过即清。
   */
  readonly resumeText?: number
}

/**
 * 建一份归约状态。
 *
 * 传入 from 即续写：在那条消息上接着归约，parts 原样留着；它最后一块若是正文，
 * 本轮第一段正文接到那一块末尾。助手消息一律从 streaming 起步，收尾事件再定结束方式。
 */
export function createReduceState(id: string, role: Role = 'assistant', from?: UIMessage): ReduceState {
  const status = role === 'assistant' ? 'streaming' as const : undefined
  // 全新的消息：parts 为空，助手消息从 streaming 起步
  if (from === undefined) {
    return {
      message: status === undefined ? { id, role, parts: [] } : { id, role, parts: [], status },
      openBlocks: new Map<BlockKey, number>(),
      openTools: new Map<string, number>(),
    }
  }
  // 续写：保留原消息的全部块，最后一块是正文就记下它的下标，供本轮第一段正文接回去
  const last = from.parts.length - 1
  return {
    message: { ...from, id, role, status },
    openBlocks: new Map<BlockKey, number>(),
    openTools: new Map<string, number>(),
    resumeText: from.parts[last]?.type === 'text' ? last : undefined,
  }
}

/** 判断 part 是否为指定种类的生长中块。 */
function isGrowingPart(part: UIMessagePart | undefined, kind: 'text' | 'reasoning'): part is ReasoningPart | TextPart {
  return part !== undefined && part.type === kind
}

/** 返回把指定下标那块换掉的新状态，不改原状态。 */
function replacePart(state: ReduceState, index: number, part: UIMessagePart): ReduceState {
  const parts = state.message.parts.slice()
  parts[index] = part
  return { ...state, message: { ...state.message, parts } }
}

/** 追加一块。续写中先到了别的块时，截断前的正文已不在末尾，不再往它上面接。 */
function appendPart(state: ReduceState, part: UIMessagePart): ReduceState {
  return { ...state, resumeText: undefined, message: { ...state.message, parts: [...state.message.parts, part] } }
}

/** 开一个正文或推理块并登记进开放表；续写时第一段正文改为重开截断前的最后一块。 */
function openBlock(state: ReduceState, block: BlockKey, part: ReasoningPart | TextPart): ReduceState {
  const resume = state.resumeText
  if (resume !== undefined && part.type === 'text') {
    // 续写的第一段正文接回截断前的那一块：重开它并登记到本轮的块标识下
    const prev = state.message.parts[resume] as TextPart
    const next = replacePart({ ...state, resumeText: undefined }, resume, { ...prev, streaming: true })
    return { ...next, openBlocks: withEntry(next.openBlocks, block, resume) }
  }
  const index = state.message.parts.length
  const next = appendPart(state, part)
  return { ...next, openBlocks: withEntry(next.openBlocks, block, index) }
}

/** 给开着的块追加增量文本；块不在开放表或下标指向的块类型不对时警告并丢弃。 */
function growBlock(state: ReduceState, block: BlockKey, kind: 'text' | 'reasoning', delta: string): ReduceState {
  const index = state.openBlocks.get(block)
  // 增量落在没开过或已收尾的块上
  if (index === undefined) {
    warn(false, `ai: ${kind} 增量落在已收尾或从未开始的块 ${block} 上，已丢弃`)
    return state
  }
  const part = state.message.parts[index]
  // 下标指向的块类型与增量种类对不上
  if (!isGrowingPart(part, kind)) {
    warn(false, `ai: 块 ${block} 的下标没指向 ${kind} 块，增量已丢弃`)
    return state
  }
  return replacePart(state, index, { ...part, text: part.text + delta })
}

/** 收尾一个块并从开放表移除；endTime 仅写入推理块，块不存在时静默返回。 */
function closeBlock(state: ReduceState, block: BlockKey, endTime?: number): ReduceState {
  const index = state.openBlocks.get(block)
  // 块没开过或已收尾：静默忽略
  if (index === undefined)
    return state
  const openBlocks = withoutEntry(state.openBlocks, block)
  const part = state.message.parts[index]
  // 块已不在消息里，或不是正文 / 推理块：只把登记摘掉
  if (part === undefined || (part.type !== 'text' && part.type !== 'reasoning'))
    return { ...state, openBlocks }
  const closed = part.type === 'reasoning' && endTime !== undefined
    ? { ...part, streaming: false, endTime }
    : { ...part, streaming: false }
  return { ...replacePart(state, index, closed), openBlocks }
}

/** 改写一个进行中的工具块；close 为 true 时同时从进行中表移除（拿到结果或出错）。 */
function patchTool(
  state: ReduceState,
  toolCallId: string,
  patch: (part: ToolPart) => ToolPart,
  close = false,
): ReduceState {
  const index = state.openTools.get(toolCallId)
  // 工具调用不在进行中表里
  if (index === undefined) {
    warn(false, `ai: 工具调用 ${toolCallId} 不在进行中的调用表里，事件已丢弃`)
    return state
  }
  const part = state.message.parts[index]
  // 下标指向的不是工具块
  if (part === undefined || part.type !== 'tool') {
    warn(false, `ai: 工具调用 ${toolCallId} 的下标没指向 tool 块，事件已丢弃`)
    return state
  }
  const next = replacePart(state, index, patch(part))
  return close ? { ...next, openTools: withoutEntry(next.openTools, toolCallId) } : next
}

/**
 * 定下助手消息的结束方式：只从 streaming 往下落。已经记为失败的不改，
 * 已经正常收尾的消息再收到 abort（流随后被关掉）也不算截断。
 */
function settleStatus(state: ReduceState, next: 'complete' | 'aborted'): ReduceState {
  // 已不在 streaming（已失败或已收尾）：不再改
  if (state.message.status !== 'streaming')
    return state
  return { ...state, message: { ...state.message, status: next } }
}

/** 收尾所有开着的块与工具调用，并清空两张开放表。 */
function closeAllBlocks(state: ReduceState): ReduceState {
  // 没有开着的块与工具：只清掉续写标记即可
  if (state.openBlocks.size === 0 && state.openTools.size === 0)
    return state.resumeText === undefined ? state : { ...state, resumeText: undefined }
  const parts = state.message.parts.slice()
  // 开着的正文 / 推理块标成不再流式
  for (const index of state.openBlocks.values()) {
    const part = parts[index]
    if (part !== undefined && (part.type === 'text' || part.type === 'reasoning'))
      parts[index] = { ...part, streaming: false }
  }
  // 没等到结果的工具调用一律标成 output-error，且不写 errorText。
  // 开放表清空后再没有事件能改写它们，漏掉任何一态都会让徽标永远停在运行中
  for (const index of state.openTools.values()) {
    const part = parts[index]
    // 还没等到结果的工具调用标成出错
    if (part !== undefined && part.type === 'tool' && part.state !== 'output-available' && part.state !== 'output-error')
      parts[index] = { ...part, state: 'output-error' }
  }
  return {
    ...state,
    message: { ...state.message, parts },
    openBlocks: new Map<BlockKey, number>(),
    openTools: new Map<string, number>(),
    resumeText: undefined,
  }
}

/** 把一条归一事件归约进状态，返回新状态。 */
export function reduceEvent(state: ReduceState, ev: NormalizedEvent): ReduceState {
  // 按事件种类更新状态：
  // message-start 改 id 与角色；text / reasoning 的 start、delta、end 开块、追加、收尾；
  // tool-* 推进工具调用 input-streaming → input-available → output-available / output-error，approval 请求只挂审批信息；
  // source / file / data / step-start 直接追加一块；error 追加错误块并把消息置为 error；finish / abort 收尾所有开着的块并定下结束方式
  switch (ev.kind) {
    case 'message-start':
      return { ...state, message: { ...state.message, id: ev.messageId, role: ev.role } }

    case 'text-start':
      return openBlock(state, ev.block, { type: 'text', text: '', streaming: true })
    case 'text-delta':
      return growBlock(state, ev.block, 'text', ev.delta)
    case 'text-end':
      return closeBlock(state, ev.block)

    case 'reasoning-start':
      return openBlock(state, ev.block, { type: 'reasoning', text: '', streaming: true, startTime: ev.receivedTime })
    case 'reasoning-delta':
      return growBlock(state, ev.block, 'reasoning', ev.delta)
    case 'reasoning-end':
      return closeBlock(state, ev.block, ev.receivedTime)

    case 'tool-input-start': {
      const index = state.message.parts.length
      const next = appendPart(state, {
        type: 'tool',
        toolCallId: ev.toolCallId,
        toolName: ev.toolName,
        state: 'input-streaming',
        rawInput: '',
      })
      return { ...next, openTools: withEntry(next.openTools, ev.toolCallId, index) }
    }
    case 'tool-input-delta':
      // 流式期只累积 rawInput，不解析
      return patchTool(state, ev.toolCallId, part => ({ ...part, rawInput: part.rawInput + ev.delta }))
    case 'tool-input-available': {
      // 调用表里没有且帧上带了 toolName 时补建工具块；缺 toolName 则交由 patchTool 丢弃
      if (state.openTools.get(ev.toolCallId) === undefined && ev.toolName !== undefined) {
        const index = state.message.parts.length
        const next = appendPart(state, {
          type: 'tool',
          toolCallId: ev.toolCallId,
          toolName: ev.toolName,
          state: 'input-available',
          rawInput: '',
          input: ev.input,
        })
        return { ...next, openTools: withEntry(next.openTools, ev.toolCallId, index) }
      }
      return patchTool(state, ev.toolCallId, part => ({ ...part, input: ev.input, state: 'input-available' }))
    }
    case 'tool-output':
      return patchTool(state, ev.toolCallId, part => ({ ...part, output: ev.output, state: 'output-available' }), true)
    case 'tool-error':
      return patchTool(state, ev.toolCallId, part => ({ ...part, errorText: ev.errorText, state: 'output-error' }), true)
    case 'tool-approval-request':
      return patchTool(state, ev.toolCallId, part => ({
        ...part,
        approval: { approvalId: ev.approvalId, isAutomatic: ev.isAutomatic, status: 'pending' },
      }))

    case 'source':
      return appendPart(state, ev.part)
    case 'file':
      return appendPart(state, ev.part)

    case 'data':
      if (ev.transient) {
        // 瞬态数据由 store 分流到 onData，不进 parts
        warn(false, `ai: 瞬态 data 帧 ${ev.name} 不该进 reducer，已丢弃`)
        return state
      }
      return appendPart(state, { type: 'data', name: ev.name, data: ev.data })

    case 'step-start':
      return appendPart(state, { type: 'step-start' })

    case 'message-metadata':
      return { ...state, message: { ...state.message, metadata: ev.metadata } }

    case 'error': {
      const next = appendPart(state, { type: 'error', errorText: ev.errorText, retryable: ev.retryable })
      return next.message.status === undefined ? next : { ...next, message: { ...next.message, status: 'error' } }
    }

    // 结束与取消都只收尾开着的块，不追加 ErrorPart；结束方式分别记为 complete 与 aborted
    case 'finish':
      return settleStatus(closeAllBlocks(state), 'complete')
    case 'abort':
      return settleStatus(closeAllBlocks(state), 'aborted')

    default:
      // 未知 kind 原样返回
      return state
  }
}
