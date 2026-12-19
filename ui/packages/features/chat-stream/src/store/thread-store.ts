/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 会话状态容器：把事件流收敛成一棵消息树与一个运行状态，对外提供当前路径的快照与订阅。
import type { Cleanup } from '@xihan-ui/core'
import type { ChatRequest, ChatTrigger, MessageContent, UIMessage } from '../model/message'
import type { UIMessagePart } from '../model/part-kinds'
import type { ReduceState } from '../reduce/parts-reducer'
import type { Transport } from '../transport/transport'
import type { FrameBatcherOptions } from './throttle'
import { createReduceState, reduceEvent } from '../reduce/parts-reducer'
import { createFrameBatcher } from './throttle'

export type ThreadStatus = 'idle' | 'submitted' | 'streaming' | 'error'

/** 一条消息在同一父消息下的兄弟里排第几。 */
export interface ThreadBranch {
  /** 0 基位置，按创建先后排。 */
  readonly index: number
  /** 兄弟总数（含自己）；1 表示这一处没有分支。 */
  readonly count: number
}

export interface ThreadSnapshot {
  /** 当前路径：从会话第一条往下，每个分叉取选中的那一支。 */
  readonly messages: readonly UIMessage[]
  readonly status: ThreadStatus
  readonly error?: string
  /** 当前路径上每条消息的分支位置，按消息 id 取。 */
  readonly branches: Readonly<Record<string, ThreadBranch>>
}

export interface ThreadStoreOptions {
  readonly transport: Transport
  /** 瞬态 data 帧的回调，这类帧不进 parts。 */
  readonly onData?: (name: string, data: unknown) => void
  readonly generateId?: () => string
  readonly frame?: FrameBatcherOptions
  /**
   * 起始消息，用于恢复一段已有的会话。可以是线性历史（不写 parentId，按数组顺序相连），
   * 也可以是 getTree() 导出的整棵树；每个分叉缺省选中最后创建的那一支。
   */
  readonly messages?: readonly UIMessage[]
}

/** 发起运行的方法都接受的附加项。 */
export interface ThreadRunExtra {
  /** 宿主自定义字段，整体并进这一次的请求体。 */
  readonly body?: Readonly<Record<string, unknown>>
}

export interface ThreadStore {
  getSnapshot: () => ThreadSnapshot
  /** 订阅快照变化，返回退订函数。 */
  subscribe: (fn: (snapshot: ThreadSnapshot) => void) => Cleanup
  /**
   * 在当前路径末尾追加一条 user 消息并发起一次运行，已有运行会先被取消。
   * 内容可以是纯文本，也可以是带附件的 parts（text / file / data）。
   */
  submit: (content: MessageContent, extra?: ThreadRunExtra) => void
  /**
   * 重新生成一条助手回复：在同一条提问下再要一条候选，新回复成为那一处的另一个分支并被选中，
   * 原来的回复留在树里可以切回。缺省针对当前路径上最后一条助手消息。
   */
  regenerate: (messageId?: string, extra?: ThreadRunExtra) => void
  /**
   * 重试失败的运行：失败的那条助手消息从树里撤掉（失败不算候选），从它的父消息重新发起；
   * 运行在第一帧之前就失败、还没有助手消息时，从当前路径的最后一条提问重新发起。
   * 当前没有失败的运行时抛错。
   */
  retry: (extra?: ThreadRunExtra) => void
  /**
   * 改写一条用户消息后重发：新内容作为原消息的兄弟插在同一位置并被选中，
   * 原消息连同它下面的回复留作另一个分支。
   */
  edit: (messageId: string, content: MessageContent, extra?: ThreadRunExtra) => void
  /**
   * 续写一条被截断的助手消息：新产出接在它原有 parts 之后，截断在半句上的正文接着长。
   * 只接受当前路径的最后一条，且它被 stop 截断（status 为 aborted）或因长度上限收尾
   * （metadata.finishReason 为 length）。缺省针对当前路径的最后一条。
   */
  continue: (messageId?: string, extra?: ThreadRunExtra) => void
  /** 在某条消息所在的那组兄弟里切到第 index 条（0 基）；其下沿用那一支上次选中的路径。 */
  selectBranch: (messageId: string, index: number) => void
  /** 取消当前运行，保留已产出的 parts；被截断的助手消息记为 aborted，可以续写。 */
  stop: () => void
  /** 清空全部消息与错误，并取消进行中的运行。 */
  clear: () => void
  /** 整棵消息树，按创建先后排，每条带 parentId；可交回 messages 选项恢复会话。 */
  getTree: () => readonly UIMessage[]
  dispose: () => void
}

/** 一次运行的计划：请求上下文、新回复挂在谁下面、是否在已有消息上续写。 */
interface RunPlan {
  readonly history: readonly UIMessage[]
  readonly parentId: string | null
  readonly trigger: ChatTrigger
  readonly messageId?: string
  /** 续写的目标；为空则新建一条助手消息。 */
  readonly resume?: UIMessage
  readonly body?: Readonly<Record<string, unknown>>
}

/** 用户消息允许的内容块：正文、附件与结构化数据。 */
const USER_PART_TYPES: ReadonlySet<UIMessagePart['type']> = new Set(['text', 'file', 'data'])

/** 把用户消息内容统一成块数组：字符串变成单个正文块；块数组只许 text / file / data，否则抛错。 */
function toParts(content: MessageContent): readonly UIMessagePart[] {
  if (typeof content === 'string')
    return [{ type: 'text', text: content }]
  // 用户消息不能带助手才有的块（推理、工具调用等）
  for (const part of content) {
    if (!USER_PART_TYPES.has(part.type))
      throw new Error(`[xh] chat-stream: 用户消息只能包含 text / file / data 块，收到 ${part.type}`)
  }
  return content
}

/** 建一个对话线程存储：消息按父子关系组成树，每个分叉记着当前选中的分支，当前对话就是沿选中分支从根走到叶的路径；提供发送、重新生成、重试、编辑、续写、切分支与停止，状态变化以快照形式推给订阅者。 */
export function createThreadStore(options: ThreadStoreOptions): ThreadStore {
  /** 全部消息，Map 的插入顺序即创建顺序。 */
  let nodes = new Map<string, UIMessage>()
  /** 父消息 id（根为 null）到子消息 id 列表，按创建先后排。 */
  let children = new Map<string | null, string[]>()
  /** 每个分叉当前选中的那一支；缺席时取最后创建的一支。 */
  let selected = new Map<string | null, string>()

  let status: ThreadStatus = 'idle'
  let error: string | undefined
  let controller: AbortController | null = null
  /** 各轮运行收尾在途消息的办法：stop 当场收尾，不等传输那头真的停下。 */
  const closers = new Map<AbortController, () => void>()
  let disposed = false
  let seq = 0

  const listeners = new Set<(snapshot: ThreadSnapshot) => void>()
  // 默认 id 只保证 store 内唯一，服务端的 message-start 会覆盖它
  const nextId = options.generateId ?? ((): string => `xh-msg-${++seq}`)

  const siblingsOf = (parentId: string | null): readonly string[] => children.get(parentId) ?? []

  const parentOf = (id: string): string | null => nodes.get(id)?.parentId ?? null

  /** 挂一条新消息到树上并选中它。 */
  const attach = (message: UIMessage & { readonly parentId: string | null }): void => {
    nodes.set(message.id, message)
    const list = children.get(message.parentId)
    // 该父消息下还没有孩子：新建列表，否则追加
    if (list === undefined)
      children.set(message.parentId, [message.id])
    else
      list.push(message.id)
    selected.set(message.parentId, message.id)
  }

  /** 从树上摘掉一条没有子消息的消息。 */
  const detach = (id: string): void => {
    const parentId = parentOf(id)
    nodes.delete(id)
    const list = siblingsOf(parentId).filter(sibling => sibling !== id)
    // 没有兄弟了：把空列表也摘掉
    if (list.length === 0)
      children.delete(parentId)
    else
      children.set(parentId, list)
    // 被摘的正是选中的分支：清掉选中，回到“最后创建的一支”
    if (selected.get(parentId) === id)
      selected.delete(parentId)
    children.delete(id)
    selected.delete(id)
  }

  /** 服务端的 message-start 换了本地 id：树上各处引用一并改名。新 id 不在树上由调用方保证。 */
  const rename = (from: string, to: string): void => {
    // 名字没变：不用处理
    if (from === to)
      return
    const message = nodes.get(from)
    // 找不到这条消息
    if (message === undefined)
      return
    // 保住插入顺序：按原顺序重建一遍
    nodes = new Map([...nodes].map(([id, value]) => (id === from ? [to, { ...value, id: to }] : [id, value])))
    const parentId = message.parentId ?? null
    children.set(parentId, siblingsOf(parentId).map(id => (id === from ? to : id)))
    // 它是兄弟里被选中的那支：选中记录跟着改名
    if (selected.get(parentId) === from)
      selected.set(parentId, to)
    const own = children.get(from)
    // 它自己有子消息：子表搬到新 id 下，并让每个孩子的 parentId 指向新 id
    if (own !== undefined) {
      children.delete(from)
      children.set(to, own)
      for (const child of own) {
        const value = nodes.get(child)
        if (value !== undefined)
          nodes.set(child, { ...value, parentId: to })
      }
    }
    const pick = selected.get(from)
    // 它作为父消息时选中的那一支，选中记录也搬到新 id 下
    if (pick !== undefined) {
      selected.delete(from)
      selected.set(to, pick)
    }
  }

  /** 当前路径：从根往下，每层取选中的那一支。 */
  const activePath = (): UIMessage[] => {
    const path: UIMessage[] = []
    let parentId: string | null = null
    // 沿选中的分支从根往下走，直到某一层没有子消息
    while (true) {
      const list = siblingsOf(parentId)
      // 这一层没有子消息：路径到头
      if (list.length === 0)
        return path
      const pick = selected.get(parentId)
      const id = pick !== undefined && list.includes(pick) ? pick : list[list.length - 1]!
      const message = nodes.get(id)
      // 子表里有这个 id 却取不到消息（树不一致）：保险起见到此为止
      if (message === undefined)
        return path
      path.push(message)
      parentId = id
    }
  }

  /** 当前路径上到 id 为止（含）的那一段；id 不在路径上返回 null。 */
  const pathTo = (id: string | null): UIMessage[] | null => {
    // 根之前没有消息：空路径
    if (id === null)
      return []
    const path = activePath()
    const at = path.findIndex(message => message.id === id)
    return at === -1 ? null : path.slice(0, at + 1)
  }

  /** 路径上每条消息在它那一层兄弟里的序号与总数，供“第 n / m 支”切换使用。 */
  const branchesOf = (path: readonly UIMessage[]): Record<string, ThreadBranch> => {
    const out: Record<string, ThreadBranch> = {}
    for (const message of path) {
      const list = siblingsOf(message.parentId ?? null)
      out[message.id] = { index: list.indexOf(message.id), count: list.length }
    }
    return out
  }

  /** 汇总当前路径、状态、错误与各层分支信息，生成一份快照。 */
  const snapshotOf = (): ThreadSnapshot => {
    const messages = activePath()
    return { messages, status, error, branches: branchesOf(messages) }
  }

  // 快照对象在两次发布之间保持同一引用，供宿主做引用比对
  let current: ThreadSnapshot

  // 把最新快照发给所有订阅者；已销毁则不发
  const publish = (): void => {
    // 已销毁：不再发布
    if (disposed)
      return
    current = snapshotOf()
    // 回调内可以退订：Set 遍历中删掉当前项不影响其余
    for (const fn of listeners) fn(current)
  }

  const batcher = createFrameBatcher(publish, options.frame)

  // 落到新状态：先取消排着的合帧，再立即发布一次
  const settle = (next: ThreadStatus): void => {
    status = next
    batcher.cancel()
    publish()
  }

  // 用初始消息建树：没写 parentId 的接在前一条后面（线性历史），写了的必须指向在它之前出现过的消息
  const hydrate = (initial: readonly UIMessage[]): void => {
    let previous: string | null = null
    // 逐条挂到树上并记下上一条
    for (const message of initial) {
      const parentId = message.parentId === undefined ? previous : message.parentId
      // id 重复
      if (nodes.has(message.id))
        throw new Error(`[xh] chat-stream: 起始消息里的 id ${message.id} 重复`)
      // 父消息还没出现（顺序不对或不存在）
      if (parentId !== null && !nodes.has(parentId))
        throw new Error(`[xh] chat-stream: 起始消息 ${message.id} 的 parentId ${parentId} 不在它之前`)
      attach({ ...message, parentId })
      previous = message.id
    }
  }

  // 传了初始消息就建树，之后再生成首个快照
  if (options.messages !== undefined)
    hydrate(options.messages)
  current = snapshotOf()

  // 停止当前一轮：中止传输，当场把在途消息收尾为 aborted，没有进行中的运行就什么都不做
  const stop = (): void => {
    const running = controller
    // 没有进行中的一轮
    if (running === null)
      return
    controller = null
    running.abort()
    // 截断的消息当场记为 aborted：紧接着的 continue 不必等传输那头真的关流
    closers.get(running)?.()
    // 还在等首帧或流式中才回到 idle；error 状态保持不变，留给重试判断
    if (status === 'submitted' || status === 'streaming')
      settle('idle')
  }

  // 跑一轮：消费传输层的事件流，归约成助手消息写回树上；既能新建一条助手消息，也能在被截断的消息上续写
  const run = async (plan: RunPlan, ac: AbortController): Promise<void> => {
    let pending: ReduceState | null = null
    let pendingId: string | null = null
    // 收尾事件的时间戳沿用最后一帧的 receivedTime
    let lastReceivedTime = 0

    /** 服务端下发的 id 与会话里另一条消息重复：这条消息留在本地 id 上，本轮按失败收尾。 */
    let clash: string | null = null

    /** 把归约出的消息写回树上；服务端改了 id 时先改名，改不了就留在原 id 上并记下冲突。 */
    const store = (state: ReduceState): void => {
      let message = state.message
      // 服务端 message-start 带来了不同的 id
      if (pendingId !== null && pendingId !== message.id) {
        // 新 id 与树上另一条消息冲突：这条留在本地 id 上，并记下冲突，稍后按失败处理
        if (nodes.has(message.id)) {
          clash ??= message.id
          message = { ...message, id: pendingId }
        }
        else {
          rename(pendingId, message.id)
        }
      }
      pendingId = message.id
      // 消息还在树上才写回（中途被清空或摘掉就不再写）
      if (nodes.has(message.id))
        nodes.set(message.id, { ...message, parentId: plan.parentId })
    }

    /** 收尾在途的消息，只做一次。 */
    const close = (): void => {
      // 没有在途消息（还没收到首个事件或已收尾）
      if (pending === null)
        return
      let closed = reduceEvent(pending, { kind: 'abort', receivedTime: lastReceivedTime })
      // 宿主回调抛出的失败没有 error 事件，这里补记结束方式
      if (controller === ac && status === 'error' && closed.message.status !== 'error')
        closed = { ...closed, message: { ...closed.message, status: 'error' } }
      store(closed)
      pending = null
    }
    closers.set(ac, close)

    const request: ChatRequest = {
      messages: plan.history,
      body: plan.body,
      trigger: plan.trigger,
      messageId: plan.messageId,
    }

    // 消费传输层的事件流：每个事件归约进在途消息，写回树上，再合帧发布
    try {
      for await (const ev of options.transport.stream(request, ac.signal)) {
        lastReceivedTime = ev.receivedTime
        // 本轮已被 stop 或新一轮运行顶掉，剩余事件不再写入
        if (controller !== ac)
          return

        // 瞬态数据不进消息，直接交给宿主回调
        if (ev.kind === 'data' && ev.transient) {
          options.onData?.(ev.name, ev.data)
          continue
        }
        // 续写是在已有消息上接着长，服务端这一轮的起始帧不能把它换成另一条
        if (ev.kind === 'message-start' && plan.resume !== undefined)
          continue

        // 首个事件到达：状态转 streaming，并建（或接上）在途的助手消息
        if (pending === null) {
          status = 'streaming'
          // 新一轮：建一条新的助手消息，挂在这一轮的父消息下
          if (plan.resume === undefined) {
            pending = createReduceState(nextId(), 'assistant')
            attach({ ...pending.message, parentId: plan.parentId })
          }
          else {
            // 续写：在被截断的那条消息上接着归约
            pending = createReduceState(plan.resume.id, 'assistant', plan.resume)
          }
          pendingId = pending.message.id
        }

        pending = reduceEvent(pending, ev)
        store(pending)
        // 服务端下发的 id 与别的消息重复：本轮按失败处理
        if (clash !== null)
          throw new Error(`[xh] chat-stream: 服务端下发的消息 id ${clash} 与会话里已有的消息重复`)

        // 记录错误但继续消费后续事件
        if (ev.kind === 'error') {
          error = ev.errorText
          status = 'error'
        }

        batcher.schedule()
      }
    }
    catch (err) {
      // 本轮已被 stop 或新一轮顶掉：传输在取消时抛出的异常不算这一轮的失败，也不能改写当前状态
      if (controller !== ac)
        return
      // 兜住宿主回调抛出的异常，落进 error 状态
      error = String(err)
      status = 'error'
    }
    finally {
      // 无论本轮是否被顶掉都补一次收尾，并按 id 回写（此时消息未必在当前路径的末尾）
      close()
      closers.delete(ac)
      // 仍是当前这一轮：落到终态（出错保持 error，否则回到 idle）
      if (controller === ac) {
        controller = null
        settle(status === 'error' ? 'error' : 'idle')
      }
      else {
        // 已被顶掉的轮次不改状态，只发布收尾后的消息
        publish()
      }
    }
  }

  /** 发起一次运行：先取消进行中的一轮，清掉上一轮的错误。 */
  const start = (plan: RunPlan): void => {
    error = undefined
    status = 'submitted'
    batcher.cancel()
    publish()

    const ac = new AbortController()
    controller = ac
    void run(plan, ac)
  }

  const lastOfPath = (): UIMessage | undefined => activePath().at(-1)

  /** 取一条助手消息，不存在或不是助手消息时抛错。 */
  const assistantAt = (messageId: string | undefined, action: string): UIMessage => {
    const target = messageId === undefined
      ? activePath().reverse().find(message => message.role === 'assistant')
      : nodes.get(messageId)
    // 找不到目标
    if (target === undefined)
      throw new Error(`[xh] chat-stream: ${action}找不到目标助手消息${messageId === undefined ? '' : ` ${messageId}`}`)
    // 目标不是助手消息
    if (target.role !== 'assistant')
      throw new Error(`[xh] chat-stream: ${action}只针对助手消息，${target.id} 是 ${target.role}`)
    return target
  }

  // 提问：先停掉进行中的一轮，把用户消息接在当前路径末尾并选中它，再以整条路径为历史发起请求
  const submit = (content: MessageContent, extra?: ThreadRunExtra): void => {
    // 已销毁：忽略
    if (disposed)
      return
    const parts = toParts(content)
    stop()
    const parentId = lastOfPath()?.id ?? null
    const message = { id: nextId(), role: 'user' as const, parts, parentId }
    attach(message)
    start({ history: pathTo(message.id)!, parentId: message.id, trigger: 'submit', body: extra?.body })
  }

  // 重新生成：目标助手消息缺省取路径上最后一条；以它的父消息为止的路径为历史，作为新的兄弟分支重跑
  const regenerate = (messageId?: string, extra?: ThreadRunExtra): void => {
    // 已销毁：忽略
    if (disposed)
      return
    stop()
    const target = assistantAt(messageId, '重新生成')
    const parentId = target.parentId ?? null
    const history = pathTo(parentId)
    // 目标不在当前路径上，历史不确定
    if (history === null)
      throw new Error(`[xh] chat-stream: 重新生成的消息 ${target.id} 不在当前路径上`)
    start({ history, parentId, trigger: 'regenerate', messageId: target.id, body: extra?.body })
  }

  // 重试：最后一条是出错的助手消息就摘掉它重跑；首帧前就失败（还没有助手消息）则从最后一条提问重发；其余情况报错
  const retry = (extra?: ThreadRunExtra): void => {
    // 已销毁：忽略
    if (disposed)
      return
    stop()
    const last = lastOfPath()
    // 最后一条是出错的助手消息：摘掉后用同样的历史重新发起
    if (last?.role === 'assistant' && last.status === 'error') {
      const parentId = last.parentId ?? null
      detach(last.id)
      start({ history: pathTo(parentId)!, parentId, trigger: 'retry', messageId: last.id, body: extra?.body })
      return
    }
    // 第一帧之前就失败：还没有助手消息，从最后一条提问重新发起
    if (status === 'error' && last?.role === 'user') {
      start({ history: pathTo(last.id)!, parentId: last.id, trigger: 'retry', body: extra?.body })
      return
    }
    throw new Error('[xh] chat-stream: 当前没有可以重试的失败运行')
  }

  // 编辑：用新内容建一条用户消息，作为被编辑那条的兄弟分支，再以它为末端重新发起；只能编辑当前路径上的用户消息
  const edit = (messageId: string, content: MessageContent, extra?: ThreadRunExtra): void => {
    // 已销毁：忽略
    if (disposed)
      return
    const target = nodes.get(messageId)
    // 找不到这条消息
    if (target === undefined)
      throw new Error(`[xh] chat-stream: 编辑找不到消息 ${messageId}`)
    // 不是用户消息
    if (target.role !== 'user')
      throw new Error(`[xh] chat-stream: 编辑只针对用户消息，${messageId} 是 ${target.role}`)
    const parts = toParts(content)
    stop()
    const parentId = target.parentId ?? null
    // 被编辑的消息不在当前路径上
    if (pathTo(parentId) === null)
      throw new Error(`[xh] chat-stream: 编辑的消息 ${messageId} 不在当前路径上`)
    const message = { id: nextId(), role: 'user' as const, parts, parentId }
    attach(message)
    start({ history: pathTo(message.id)!, parentId: message.id, trigger: 'edit', messageId, body: extra?.body })
  }

  // 续写：只能续当前路径最后一条被截断（被中止或因长度到顶）的助手消息，在原消息上接着生成
  const resume = (messageId?: string, extra?: ThreadRunExtra): void => {
    // 已销毁：忽略
    if (disposed)
      return
    stop()
    const target = assistantAt(messageId ?? lastOfPath()?.id, '续写')
    // 不是路径上的最后一条
    if (lastOfPath()?.id !== target.id)
      throw new Error(`[xh] chat-stream: 只能续写当前路径的最后一条，${target.id} 不是`)
    const truncated = target.status === 'aborted' || target.metadata?.finishReason === 'length'
    // 没有被截断，没有可续写的内容
    if (!truncated)
      throw new Error(`[xh] chat-stream: 消息 ${target.id} 没有被截断，不能续写`)
    start({
      history: pathTo(target.id)!,
      parentId: target.parentId ?? null,
      trigger: 'continue',
      messageId: target.id,
      resume: target,
      body: extra?.body,
    })
  }

  // 切换某一层的当前分支：按目标消息所在层的兄弟序号选中，并立即发布
  const selectBranch = (messageId: string, index: number): void => {
    // 已销毁：忽略
    if (disposed)
      return
    const target = nodes.get(messageId)
    // 找不到这条消息
    if (target === undefined)
      throw new Error(`[xh] chat-stream: 切换分支找不到消息 ${messageId}`)
    const parentId = target.parentId ?? null
    const list = siblingsOf(parentId)
    // 序号不是合法整数或超出这一层的分支数
    if (!Number.isInteger(index) || index < 0 || index >= list.length)
      throw new Error(`[xh] chat-stream: 分支下标 ${index} 越界，这一处共 ${list.length} 支`)
    // 已经选着这一支：无需发布
    if (selected.get(parentId) === list[index])
      return
    selected.set(parentId, list[index]!)
    batcher.cancel()
    publish()
  }

  // 清空整棵树：先停掉进行中的一轮，状态回到 idle
  const clear = (): void => {
    // 已销毁：忽略
    if (disposed)
      return
    stop()
    nodes = new Map()
    children = new Map()
    selected = new Map()
    error = undefined
    settle('idle')
  }

  // 销毁：中止进行中的一轮、取消合帧并清掉所有订阅，之后的操作一律忽略
  const dispose = (): void => {
    // 已销毁过：不重复处理
    if (disposed)
      return
    // 先置位再 stop，让 stop 内部的 publish 短路
    disposed = true
    stop()
    batcher.cancel()
    listeners.clear()
  }

  return {
    getSnapshot: (): ThreadSnapshot => current,
    subscribe: (fn: (snapshot: ThreadSnapshot) => void): Cleanup => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    submit,
    regenerate,
    retry,
    edit,
    continue: resume,
    selectBranch,
    stop,
    clear,
    getTree: () => [...nodes.values()],
    dispose,
  }
}
