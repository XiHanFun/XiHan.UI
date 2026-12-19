/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 确认门：浮层里「确定 / 取消」两个按钮的意图，气泡确认、对话框与抽屉共用。
// 确认与取消除了收起浮层不改任何状态，不进机器：由 connect 转给回调，再经各组件自己的收起出口关掉浮层。
// 回调返回 thenable 即挂起确认门：兑现才收起，拒绝留在原地并把原始原因报告出去；挂起期间另一次确认无效，
// 取消终止等待（不声称能取消业务 Promise，迟到的结果按批次号作废）。

import type { MachineSchema, Service } from '@xihan-ui/core'

/** 确认动作失败；cause 保留回调同步抛出或 thenable 拒绝时的原值。 */
export interface ConfirmErrorDetails {
  cause: unknown
}

/**
 * 确认门的意图与两个由适配器持有的状态通道：pending（异步确认进行中）与 actionError（最近一次确认的错误），
 * 布尔与错误对象由适配器持有并回传，connect 只发变化意图。
 */
export interface ConfirmIntents {
  /**
   * 点击了确认按钮。返回 thenable 即挂起确认门：浮层等待它兑现才收起、
   * 确认按钮转圈且再次点击无效，拒绝则留在原地并报告确认错误。同步返回照常立即收起。
   */
  onConfirm?: () => void | PromiseLike<unknown>
  /** 确认回调同步抛出或 thenable 拒绝；details.cause 是未经包装的原始原因。 */
  onConfirmError?: (details: ConfirmErrorDetails) => void
  /** 点击了取消按钮，随后浮层收起；挂起中的确认结果随之作废。Escape 与层外交互不发该回调。 */
  onCancelPress?: () => void
  /** 异步确认进行中。 */
  pending?: boolean
  onPendingChange?: (pending: boolean) => void
  /** 最近一次确认动作的错误；null 表示当前没有。 */
  actionError?: ConfirmErrorDetails | null
  onActionErrorChange?: (error: ConfirmErrorDetails | null) => void
}

export interface ConfirmGate {
  /** 异步确认挂起中：确认按钮转圈、再次点击无效。 */
  isPending: () => boolean
  /** 确认事务尚未落定（同步调用中、挂起中或正在收尾）：程序与触发器都不该从侧门收起浮层。 */
  isLocked: () => boolean
  /** 发出确认意图并在落定后收起。 */
  confirm: () => void
  /** 发出取消意图并收起；挂起中的确认作废。 */
  cancel: () => void
  /** 终止挂起中的确认但不发取消意图：关闭钮这类「不是取消钮」的收起出口用。不收起浮层。 */
  abort: () => void
}

type ConfirmPhase = 'idle' | 'invoking' | 'pending' | 'settling'

interface ConfirmTransaction {
  /** React StrictMode 会在同一 facade 里重建底层服务；state 身份把前后两台机器隔开。 */
  owner: object
  /** 每个被机器接受的开合事件都是新身份；受控关闭再重开也不能沿用旧确认票据。 */
  event: unknown
  revision: number
  phase: ConfirmPhase
  /** 真实开合已经终止事务，但适配器这一帧仍可能拿着旧 pending 快照。 */
  ignorePendingSnapshot: boolean
}

interface ConfirmToken {
  owner: object
  revision: number
}

type GateService = Service<MachineSchema>

// 一台服务同时只准有一项确认事务；同步 invoking 阶段也上锁，挡住回调重入与同拍连点。
const confirmTransactions = new WeakMap<object, ConfirmTransaction>()

/** 取这个服务当前的确认事务；机器换了一份状态（owner 变了）就新建一份，修订号加一，让旧票据失效 */
function transactionOf(service: GateService): ConfirmTransaction {
  const owner = service.state as object
  const current = confirmTransactions.get(service)
  // 事务仍属于当前这份状态：沿用
  if (current?.owner === owner)
    return current
  const next: ConfirmTransaction = {
    owner,
    event: service.event.current(),
    revision: (current?.revision ?? 0) + 1,
    phase: 'idle',
    ignorePendingSnapshot: false,
  }
  confirmTransactions.set(service, next)
  return next
}

/** 票据是否还属于当前事务：状态与修订号都要对得上 */
function tokenOwnsTransaction(service: GateService, token: ConfirmToken): boolean {
  const transaction = confirmTransactions.get(service)
  return transaction?.owner === token.owner
    && transaction.revision === token.revision
}

/** 票据是否仍有效：机器在运行、票据属于当前事务，且这期间机器没有接受过新的开合事件 */
function tokenIsCurrent(service: GateService, token: ConfirmToken): boolean {
  const transaction = confirmTransactions.get(service)
  return service.getStatus() === 'Started'
    && tokenOwnsTransaction(service, token)
    && Object.is(transaction?.event, service.event.current())
}

/**
 * connect 观察到机器接受过新的开合事件，就把旧确认事务作废。
 * 这也覆盖受控宿主在组件不卸载的情况下 close → open；事件对象身份不会发生 ABA。
 */
function reconcileActionSession(service: GateService, props: ConfirmIntents): ConfirmTransaction {
  const transaction = transactionOf(service)
  const event = service.event.current()
  // 机器接受过新的开合事件：旧事务作废，回到空闲；原先在挂起的，通知外部撤掉转圈，并忽略外部仍给着的旧 pending
  if (!Object.is(transaction.event, event)) {
    const wasPending = transaction.phase === 'pending'
    transaction.event = event
    transaction.revision += 1
    transaction.phase = 'idle'
    transaction.ignorePendingSnapshot = wasPending
    // 原先在挂起：通知挂起已结束
    if (wasPending)
      props.onPendingChange?.(false)
  }
  // 外部 pending 已经落回假：不必再忽略它的快照
  if (!props.pending)
    transaction.ignorePendingSnapshot = false
  return transaction
}

/** 开始一次确认：能开就进入 invoking 阶段并返回一张票据；开不了返回 null */
function beginConfirm(service: GateService, props: ConfirmIntents): ConfirmToken | null {
  // 机器还没启动或已停止：不确认
  if (service.getStatus() !== 'Started')
    return null
  const transaction = reconcileActionSession(service, props)
  const externallyPending = !!props.pending && !transaction.ignorePendingSnapshot
  // 外部 pending 仍为真，或已有一次确认在途：不重复确认
  if (externallyPending || transaction.phase !== 'idle')
    return null
  transaction.revision += 1
  transaction.phase = 'invoking'
  transaction.event = service.event.current()
  return { owner: transaction.owner, revision: transaction.revision }
}

/** 只读一次 then；跨 realm Promise 与自定义 thenable 都走同一条同化路径。 */
function readThen(value: unknown): ((resolve: (value: unknown) => void, reject: (cause: unknown) => void) => unknown) | null {
  // 不是对象也不是函数：不可能是 thenable
  if ((typeof value !== 'object' || value === null) && typeof value !== 'function')
    return null
  const then = Reflect.get(value as object, 'then') as unknown
  return typeof then === 'function'
    ? then as (resolve: (value: unknown) => void, reject: (cause: unknown) => void) => unknown
    : null
}

/** 把 thenable 同化成真正的 Promise；调用 then 同步抛错按拒绝处理 */
function assimilateThenable(
  value: unknown,
  then: (resolve: (value: unknown) => void, reject: (cause: unknown) => void) => unknown,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    // then 同步抛错：当作拒绝
    try {
      Reflect.apply(then, value, [resolve, reject])
    }
    catch (cause) {
      reject(cause)
    }
  })
}

/** 确认失败的统一出口：先结束挂起（若在挂起），再依次通知 onActionErrorChange 与 onConfirmError，最后回到空闲 */
function settleConfirmError(
  service: GateService,
  props: ConfirmIntents,
  token: ConfirmToken,
  expectedPhase: 'invoking' | 'pending',
  cause: unknown,
): void {
  const transaction = transactionOf(service)
  // 票据已失效（事务被作废或换了一轮）或阶段对不上：忽略这次失败
  if (!tokenIsCurrent(service, token) || transaction.phase !== expectedPhase)
    return
  transaction.phase = 'settling'
  const details: ConfirmErrorDetails = { cause }
  try {
    // 失败发生在挂起阶段：先通知挂起结束
    if (expectedPhase === 'pending')
      props.onPendingChange?.(false)
    // 状态先落地，事件随后拿到同一个对象；cause 不包装，undefined 也不会丢。
    props.onActionErrorChange?.(details)
    props.onConfirmError?.(details)
  }
  finally {
    // 回调抛错也要把事务放回空闲（前提是仍是这张票据的事务）
    if (tokenOwnsTransaction(service, token))
      transaction.phase = 'idle'
  }
}

/**
 * 建一扇确认门。close 是组件自己的「按钮关闭」出口（发给机器的收起事件），确认兑现与取消都经它收起：
 * 先把意图交出去再请求收起——受控时收起要等宿主写回 open，两件事的先后不能反过来。
 */
export function createConfirmGate<S extends MachineSchema>(
  machine: Service<S>,
  props: ConfirmIntents,
  close: () => void,
): ConfirmGate {
  const service = machine as unknown as GateService

  const isPending = (): boolean => {
    const transaction = reconcileActionSession(service, props)
    return transaction.phase === 'pending' || (!!props.pending && !transaction.ignorePendingSnapshot)
  }
  const isLocked = (): boolean => {
    const transaction = reconcileActionSession(service, props)
    return transaction.phase !== 'idle' || (!!props.pending && !transaction.ignorePendingSnapshot)
  }

  // 点确定：onConfirm 同步结束就直接收起；返回 thenable 则进入挂起（转圈）等它落定，成功收起，失败走失败出口
  const confirm = (): void => {
    const token = beginConfirm(service, props)
    // 开不了（机器没在运行、已在确认中）：忽略这次点击
    if (!token)
      return

    // 新一轮确认先撤掉上一轮错误；同步抛错与 then getter 抛错都由同一失败出口承接。
    props.onActionErrorChange?.(null)
    let outcome: unknown
    // onConfirm 同步抛错：走失败出口
    try {
      outcome = props.onConfirm?.()
    }
    catch (cause) {
      settleConfirmError(service, props, token, 'invoking', cause)
      return
    }

    let then: ReturnType<typeof readThen>
    // 读 then 抛错（getter 抛）：走失败出口
    try {
      then = readThen(outcome)
    }
    catch (cause) {
      settleConfirmError(service, props, token, 'invoking', cause)
      return
    }

    // 同步完成（没有返回 thenable）：票据仍有效才收起
    if (!then) {
      const transaction = transactionOf(service)
      // 票据已失效，或阶段不是 invoking（期间被取消或重开）：不收起
      if (!tokenIsCurrent(service, token) || transaction.phase !== 'invoking')
        return
      transaction.phase = 'settling'
      // 收起
      try {
        close()
      }
      finally {
        // 收起之后把事务放回空闲，并记下此刻的事件
        if (tokenOwnsTransaction(service, token)) {
          transaction.event = service.event.current()
          transaction.phase = 'idle'
        }
      }
      return
    }

    const transaction = transactionOf(service)
    // 返回了 thenable：票据仍有效就转入挂起，并通知外部转圈
    if (tokenIsCurrent(service, token) && transaction.phase === 'invoking') {
      transaction.phase = 'pending'
      transaction.ignorePendingSnapshot = false
      props.onPendingChange?.(true)
    }
    // 即便 onConfirm 已同步取消或停机，也必须同化返回的 thenable 并承接拒绝；
    // 票据检查只禁止它写回状态，不能把已拒绝 Promise 留成 unhandled rejection。
    void assimilateThenable(outcome, then).then(
      () => {
        const current = transactionOf(service)
        // 票据已失效，或已不在挂起阶段（被取消或重开）：丢弃这次成功
        if (!tokenIsCurrent(service, token) || current.phase !== 'pending')
          return
        current.phase = 'settling'
        // 先结束挂起再收起
        try {
          props.onPendingChange?.(false)
          close()
        }
        finally {
          // 收起之后放回空闲
          if (tokenOwnsTransaction(service, token)) {
            current.event = service.event.current()
            current.phase = 'idle'
          }
        }
      },
      (cause) => {
        settleConfirmError(service, props, token, 'pending', cause)
      },
    )
  }

  /** 作废当前事务：批次号令迟到的结果失效，挂起的转圈撤掉，上一轮错误清空。 */
  const abort = (): void => {
    const transaction = transactionOf(service)
    const wasPending = isPending()
    transaction.revision += 1
    transaction.phase = 'idle'
    transaction.ignorePendingSnapshot = wasPending
    // 原来在挂起：撤掉转圈
    if (wasPending)
      props.onPendingChange?.(false)
    props.onActionErrorChange?.(null)
  }

  // 点取消：先作废进行中的事务，回调 onCancelPress，再收起
  const cancel = (): void => {
    abort()
    const transaction = transactionOf(service)
    // 取消回调抛错也照样收起（放在 finally 里）
    try {
      props.onCancelPress?.()
    }
    finally {
      close()
      transaction.event = service.event.current()
    }
  }

  return { isPending, isLocked, confirm, cancel, abort }
}
