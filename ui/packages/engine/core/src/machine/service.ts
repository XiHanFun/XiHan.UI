/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  ActionFn,
  ActionsOrFn,
  Bindable,
  ComputedFn,
  ContextFacade,
  Dep,
  EffectFn,
  EffectsOrFn,
  EventObject,
  GuardExpr,
  GuardFn,
  MachineConfig,
  MachineSchema,
  MachineStatus,
  Params,
  PropFn,
  RefsFacade,
  Service,
  ServiceOptions,
  Slice,
  StateFacade,
  Transition,
} from './types'
// 解释器：把 machine 定义与注入的响应式宿主组合成可运行的 service。
// 事件走同步 FIFO 队列 + run-to-completion，转移走六阶段编排。
import { createCounterIdGenerator, createScope, isDev } from '../kernel'
import { MachineError, raiseMachineError, reportMachineCrash, throwMachineError } from './errors'
import { getOwnCallableImplementation } from './implementation'
import {
  choose,
  findTransition,
  getExitEnterStates,
  getStateChain,
  resolveStateValue,
  resolveToLeaf,
} from './transitions'

const EVENT_LOOP_LIMIT = 1e4
const NO_STOP_REASON = Symbol('no-stop-reason')
const ROOT_EFFECT_PATH = Symbol('root-effect-path')

interface Tracker {
  deps: Dep[]
  fn: () => void
  last: unknown[]
}

interface EffectDisposer {
  dispose: () => unknown[]
}

type EffectPath = string | typeof ROOT_EFFECT_PATH

type CollectedError
  = | { found: false }
    | { found: true, error: unknown }

/** 把任意异常转成可读文字；格式化本身出错时给占位文字。 */
function describeThrown(error: unknown): string {
  try {
    return error instanceof Error ? error.message : String(error)
  }
  catch {
    return '<无法格式化的异常>'
  }
}

/**
 * 把机器定义跑成一个服务：状态（NotStarted → Started → Stopped）、事件队列、转移编排、effect 与 tracker 都在这里。
 * - 事件经 send 进入同步 FIFO 队列，一次处理一个、跑完整个转移与随后的 tracker 才取下一个（run-to-completion）。
 * - 一次转移按顺序：清理离开状态的 effect → 离开状态的 exit → 转移自带 actions → 挂载进入状态的 effect → 进入状态的 entry → 提交新状态。
 * - 服务在宿主挂载（runtime.onMount）时才开始：这时跑初始状态的进入，之后才接受事件；宿主卸载（onCleanup）时停止并清理全部 effect。
 */
export function createService<T extends MachineSchema>(
  machine: MachineConfig<T>,
  options: ServiceOptions<T>,
): Service<T> {
  const { runtime, inspect } = options
  const scope = options.scope ?? createScope(null, createCounterIdGenerator())

  let status: MachineStatus = 'NotStarted'

  // —— prop 归一化：按用户 getter 的返回身份缓存 ——
  let rawPropsRef: object | undefined
  let normalizedProps: Slice<T, 'props'> | undefined
  // 取归一化后的 props：宿主给的 props 对象换了引用才重新归一化，否则沿用缓存
  function normalized(): Slice<T, 'props'> {
    const raw = options.props() as object
    // 还没算过，或宿主给了新的 props 对象
    if (raw !== rawPropsRef || normalizedProps === undefined) {
      rawPropsRef = raw
      normalizedProps = (machine.props?.({ props: raw as Partial<Slice<T, 'props'>>, scope }) ?? raw) as Slice<T, 'props'>
    }
    return normalizedProps
  }
  const prop: PropFn<T> = key => (normalized() as Record<string, unknown>)[key as string] as never

  // —— 状态位与事件 ——
  const initialStateValue = resolveToLeaf(machine, machine.initialState({ prop })) as T['state']
  let currentState: string = initialStateValue
  let previousState: T['state'] | undefined
  let currentEvent: T['event'] = { type: '__init__' } as T['event']
  let previousEvent: T['event'] | null = null
  // 状态用 runtime cell 承载，宿主读 state.get() 即建立依赖
  const stateCell = runtime.cell<string>(() => ({ defaultValue: initialStateValue }))

  // —— context cells ——
  const contextBindables = (machine.context?.({ prop, scope, cell: runtime.cell }) ?? {}) as Record<string, Bindable<unknown>>
  const contextFacade: ContextFacade<T> = {
    get: key => contextBindables[key as string]?.get() as never,
    set: (key, value) => contextBindables[key as string]?.set(value as never),
    initial: key => contextBindables[key as string]?.initial as never,
    reset: key => contextBindables[key as string]?.reset() as never,
    dep: key => () => contextBindables[key as string]?.version(),
  }

  // —— refs ——
  const refsObj = (machine.refs?.({ prop, scope }) ?? {}) as Record<string, unknown>
  const refsFacade: RefsFacade<T> = {
    get: key => refsObj[key as string] as never,
    set: (key, value) => {
      refsObj[key as string] = value
    },
  }

  // —— computed（惰性、不缓存）——
  const computedFacade: ComputedFn<T> = (key) => {
    const fn = machine.computed?.[key as keyof typeof machine.computed] as ((p: Params<T>) => unknown) | undefined
    return fn?.(paramsFor(currentEvent)) as never
  }

  // —— state 门面（读经 stateCell，建立宿主依赖）——
  // 当前状态是否在这些状态之下（父状态匹配它的所有子孙）；经 stateCell 读取，宿主因此依赖状态变化
  function matches(...values: Array<T['state']>): boolean {
    const s = stateCell.get()
    return values.some(v => s === v || s.startsWith(`${v}.`))
  }
  // 当前状态链上（从根到叶）是否有状态带这个标签
  function hasTag(tag: Slice<T, 'tag'> & string): boolean {
    return getStateChain(machine, stateCell.get()).some(item => item.node.tags?.includes(tag as never))
  }
  const stateFacade: StateFacade<T> = {
    get: () => stateCell.get() as T['state'],
    previous: () => previousState,
    initial: initialStateValue,
    matches,
    hasTag,
  }

  // —— guard / action 求值 ——
  function evalGuard(expr: GuardExpr<T>, event: T['event']): boolean {
    // 内联守卫（组合子）直接求值
    if (typeof expr === 'function')
      return expr(paramsFor(event))
    const guards = machine.implementations?.guards
    const impl = getOwnCallableImplementation(guards, expr) as GuardFn<T> | undefined
    // 具名守卫没有登记实现：按失败即关闭处理
    if (!impl)
      failClosed('MISSING_GUARD', expr)
    return impl(paramsFor(event))
  }
  // 转移没写守卫就视为通过
  function guardOfTransition(t: Transition<T>, event: T['event']): boolean {
    return t.guard === undefined ? true : evalGuard(t.guard, event)
  }

  // 把 actions / effects 声明（名字数组，或按当前参数算出名字的函数）解析成名字列表
  function resolveList(spec: ActionsOrFn<T> | EffectsOrFn<T> | undefined, event: T['event']): string[] {
    // 没有声明
    if (!spec)
      return []
    // 静态的名字数组
    if (Array.isArray(spec))
      return spec as string[]
    return (spec as (p: Params<T>) => string[] | undefined)(paramsFor(event)) ?? []
  }

  // 依次执行一组 action：先把名字全部解析成实现（缺实现就在跑任何一个之前失败），再按声明顺序逐个执行
  function runActions(spec: ActionsOrFn<T> | undefined, event: T['event']): void {
    const implementations = resolveList(spec, event).map((name) => {
      const actions = machine.implementations?.actions
      const impl = getOwnCallableImplementation(actions, name) as ActionFn<T> | undefined
      // action 没有登记实现
      if (!impl)
        failClosed('MISSING_ACTION', name)
      return impl
    })
    // 逐个执行
    for (const impl of implementations)
      impl(paramsFor(event))
  }

  // 缺少实现是配置错误：抛错，并在机器已启动时连带停机，不留下半运行的状态
  function failClosed(code: 'MISSING_ACTION' | 'MISSING_GUARD' | 'MISSING_EFFECT', name: string): never {
    // 先按错误码抛出（开发构建会抛，生产构建只上报）
    try {
      throwMachineError(code, `"${name}" is not registered as an own callable implementation`, machine.name)
    }
    catch (error) {
      // 记一条检查记录；记录本身出错不能掩盖原来的错误
      try {
        inspect?.({ type: 'event', machineName: machine.name, state: currentState as T['state'], detail: `unhandled: ${name}` })
      }
      catch {}
      // 已启动的机器因此停机
      if (status === 'Started')
        stopMissingImplementationFailure(error)
      throw error
    }
  }

  // —— Params 组装（event 门面按传入事件冻结）——
  function paramsFor(event: T['event']): Params<T> {
    return {
      prop,
      context: contextFacade,
      computed: computedFacade,
      refs: refsFacade,
      scope,
      event: {
        current: () => event,
        previous: () => previousEvent,
        is: type => event.type === type,
      },
      state: stateFacade,
      send,
      action: keys => runActions(keys, event),
      guard: expr => evalGuard(expr, event),
      choose: transitions => choose(Array.isArray(transitions) ? transitions : [transitions], t => guardOfTransition(t, event)),
      track,
      flush: runtime.flush,
    }
  }

  // —— effect 表 ——
  const effects = new Map<EffectPath, EffectDisposer>()

  // 逆序执行清理函数（后建立的先清理），一个抛错不影响其余，错误收集后返回
  function drainEffectCleanups(cleanups: VoidFunction[]): unknown[] {
    const errors: unknown[] = []
    // 一直弹到清理完
    while (cleanups.length) {
      try {
        cleanups.pop()!()
      }
      catch (error) {
        errors.push(error)
      }
    }
    return errors
  }

  // 把 0 个、1 个或多个错误汇总：一个原样交出，多个合并成 AggregateError
  function collectedError(errors: unknown[], message: string): CollectedError {
    // 恰好一个错误：原样交出
    if (errors.length === 1)
      return { found: true, error: errors[0] }
    // 多个错误：合并
    if (errors.length > 1)
      return { found: true, error: new AggregateError(errors, message, { cause: errors[0] }) }
    return { found: false }
  }

  // 把汇总后的错误抛出，没有错误就什么也不做
  function throwCollectedErrors(errors: unknown[], message: string): void {
    const result = collectedError(errors, message)
    // 有错误才抛
    if (result.found)
      throw result.error
  }

  // effect 建立中途出错：撤销这一批已建立的清理，再把建立错误（连同撤销时的错误）抛出
  function rollbackEffectBatch(cleanups: VoidFunction[], setupError: unknown): never {
    const rollbackErrors = drainEffectCleanups(cleanups)
    // 撤销顺利：只抛建立时的错误
    if (!rollbackErrors.length)
      throw setupError
    throw new AggregateError(
      [setupError, ...rollbackErrors],
      '[xh] 状态机 effect 初始化与回滚同时失败',
      { cause: setupError },
    )
  }

  // 为某个状态（或机器根）建立 effect：依次执行它声明的 effect，收集各自返回的清理函数；返回 false 表示建立过程中服务已停止或这一项被顶掉
  function mountEffects(path: EffectPath, spec: EffectsOrFn<T> | undefined): boolean {
    // 同一路径上已经有 effect 在运行：配置有误，抛错
    if (effects.has(path)) {
      const pathLabel = path === ROOT_EFFECT_PATH ? '<machine-root>' : path
      throw new MachineError(
        'DUPLICATE_EFFECT_PATH',
        `effect path "${pathLabel}" is already mounted`,
        machine.name,
      )
    }
    const cleanups: VoidFunction[] = []
    const effect: EffectDisposer = {
      dispose: () => drainEffectCleanups(cleanups),
    }
    effects.set(path, effect)

    let names: string[] = []
    // 建立过程出错要回滚已经建好的
    try {
      names = resolveList(spec, currentEvent)
      const implementations = names.map((name) => {
        const effectImplementations = machine.implementations?.effects
        const impl = getOwnCallableImplementation(effectImplementations, name) as EffectFn<T> | undefined
        // 声明的 effect 没有登记实现
        if (!impl)
          failClosed('MISSING_EFFECT', name)
        return impl
      })
      // 按声明顺序逐个建立
      for (const impl of implementations) {
        // 建立途中服务停止了，或这一项已被移除：不再往下建
        if (status === 'Stopped' || effects.get(path) !== effect)
          break
        const cleanup = impl(paramsFor(currentEvent))
        // effect 返回函数就是它的清理
        if (typeof cleanup === 'function')
          cleanups.push(cleanup)
      }
    }
    catch (setupError) {
      // 失败回滚：把登记项撤掉，已建立的清理逆序执行
      if (effects.get(path) === effect)
        effects.delete(path)
      rollbackEffectBatch(cleanups, setupError)
    }

    // 建立期间服务停止或这一项被顶掉：把已建立的清理掉，通知调用方放弃后续步骤
    if (status === 'Stopped' || effects.get(path) !== effect) {
      // 登记项还在就撤掉
      if (effects.get(path) === effect)
        effects.delete(path)
      throwCollectedErrors(effect.dispose(), '[xh] 状态机 effect 挂载中断期间清理出现多个异常')
      return false
    }

    // 没有声明任何 effect：不留登记项
    if (!names.length && effects.get(path) === effect)
      effects.delete(path)
    return true
  }

  // 清理某个路径上的 effect 并撤掉登记；清理里的错误汇总后抛出
  function disposeMountedEffect(path: string): void {
    const effect = effects.get(path)
    effects.delete(path)
    // 有登记才需要清理
    if (effect)
      throwCollectedErrors(effect.dispose(), '[xh] 状态机 effect 清理出现多个异常')
  }

  // 停机时清理全部 effect：按登记的逆序（后挂的先清理），先清空登记表再逐个清理
  function teardownAllEffects(): unknown[] {
    const mounted = [...effects.values()].reverse()
    effects.clear()
    return mounted.flatMap(effect => effect.dispose())
  }

  // —— 六阶段编排 ——
  // 一次转移的编排：from 为 null 表示初始进入。顺序是
  //   1 清理离开状态的 effect  2 离开状态的 exit  3 转移自带 actions
  //   4 挂载进入状态的 effect  5 进入状态的 entry（初始进入时先跑机器级 entry）
  //   6 初始进入时挂机器根 effect，最后提交新状态（此前读到的当前状态仍是旧的）
  function choreograph(from: string | null, to: string, t: Transition<T>): void {
    const initializing = from === null
    const { exiting, entering } = initializing
      ? { exiting: [], entering: getStateChain(machine, to) }
      : getExitEnterStates(machine, from, to, t.reenter)
    // 任一步抛错：缺少实现的停机并原样抛出，其余按机器崩溃处理
    try {
      // 先清理离开状态的 effect（内层先清）
      for (const item of exiting)
        disposeMountedEffect(item.path)
      // 再依次执行离开状态的 exit（内层先走）
      for (const item of exiting) runActions(item.node.exit, currentEvent)
      runActions(t.actions, currentEvent)
      // 再挂载进入状态的 effect（外层先挂）
      for (const item of entering) {
        // 挂载途中服务停止或被顶掉：放弃后面的步骤，不提交新状态
        if (!mountEffects(item.path, item.node.effects))
          return
      }
      // 初始进入：先执行机器级 entry
      if (initializing)
        runActions(machine.entry, currentEvent)
      // 然后进入状态的 entry（外层先走）
      for (const item of entering) {
        runActions(item.node.entry, currentEvent)
        // entry 里把服务停了：不再提交
        if (status === 'Stopped')
          return
      }
      // 根 effect 最后挂：它是机器整个生命周期的资源（层、焦点域、观察器），建起那一刻
      // 读到的必须是进入完毕的初态。焦点域一类会同步取锚点落焦，初态 entry 挑的锚点
      // （高亮项、焦点格）若排在它之后，先渲染后跑效应的宿主里焦点就定死在容器上。
      // 初始进入：根 effect 在所有 entry 之后挂；中途停机或挂载被中断就不提交
      if (initializing && (status === 'Stopped' || !mountEffects(ROOT_EFFECT_PATH, machine.effects)))
        return
      previousState = initializing ? undefined : (from as T['state'])
      currentState = to
      stateCell.set(to)
    }
    catch (err) {
      // 缺少实现：停机并把原错误抛出
      if (hasMissingImplementationFailure(err))
        stopMissingImplementationFailure(err)
      // 其余异常：机器崩溃，停机并以 MACHINE_CRASHED 抛出
      stop(new MachineError(
        'MACHINE_CRASHED',
        `choreograph ${initializing ? '<initial>' : from}→${to} threw: ${describeThrown(err)}`,
        machine.name,
        { cause: err },
      ))
    }
  }

  // —— 转移解析 ——
  // 处理一个事件：找转移 → 求守卫 → 无目标的只执行 actions，有目标的走编排
  function transition(event: T['event']): void {
    // 任何异常都经这里：缺少实现要停机，其余原样抛
    try {
      const from = currentState
      const { transitions, source } = findTransition(machine, from, event.type)
      const chosen = choose(transitions, t => guardOfTransition(t, event))
      // 没有转移命中（没人声明这个事件，或所有守卫都不通过）：忽略，不改变事件记录
      if (!chosen)
        return
      // 命中了：这一刻起它成为当前事件
      previousEvent = currentEvent
      currentEvent = event
      // 没写目标也不要求重入：只执行转移的 actions，不离开也不进入任何状态
      if (chosen.target === undefined && !chosen.reenter) {
        runActions(chosen.actions, event)
        return
      }
      // 目标可以写 #id、.子状态、兄弟名或全路径，这里解析成叶子路径；没写目标但要求重入时就是当前状态本身
      const to = resolveStateValue(machine, chosen.target ?? from, source)
      choreograph(from, to, chosen)
    }
    catch (error) {
      // 缺少实现：停机
      if (hasMissingImplementationFailure(error))
        stopMissingImplementationFailure(error)
      throw error
    }
  }

  // —— 事件队列 ——
  const queue: Array<T['event']> = []
  let draining = false
  let stepGuard = 0

  // 发送事件：还没挂载给出错误（开发构建会抛）；已停止丢弃；否则入队，空闲时立刻开始处理
  function send(event: T['event']): void {
    // 挂载前发的事件被拒绝，不入队
    if (status === 'NotStarted') {
      raiseMachineError('SEND_BEFORE_MOUNT', `send("${event.type}") before mount`, machine.name)
      return
    }
    // 停机后一律丢弃事件，dev 也不抛
    if (status === 'Stopped')
      return
    queue.push(event)
    // 已经在处理队列：新事件排在后面，由正在跑的循环取走（保证同一时刻只有一个事件在处理）
    if (!draining)
      drain()
  }

  // 处理事件队列：先进先出，每个事件处理完再跑一轮 tracker（watch 里可能又发出新事件，排进同一队列）
  function drain(): void {
    draining = true
    try {
      // 一直处理到队列清空
      while (queue.length) {
        // 开发构建下防死循环：连续处理步数超过上限，多半是 action 与 watch 互相触发
        if (isDev() && ++stepGuard > EVENT_LOOP_LIMIT)
          throw new MachineError('EVENT_LOOP', `> ${EVENT_LOOP_LIMIT} steps without settling; likely an action↔watch cycle`, machine.name)
        const event = queue.shift()!
        transition(event)
        drainTrackers()
      }
    }
    finally {
      draining = false
      stepGuard = 0
    }
  }

  // —— tracker 批处理 ——
  const trackers: Tracker[] = []
  const pendingTrackers = new Set<Tracker>()

  // 登记一个依赖追踪：记下依赖的当前值，宿主侧依赖变化时把它排进待处理
  function track(deps: Dep[], fn: () => void): void {
    const tracker: Tracker = { deps, fn, last: deps.map(d => d()) }
    trackers.push(tracker)
    runtime.track(deps, () => enqueueTracker(tracker))
  }
  // 宿主侧依赖变化时调用：登记待处理，条件允许就立即冲刷
  function enqueueTracker(tracker: Tracker): void {
    // 服务已停止：忽略
    if (status === 'Stopped')
      return
    pendingTrackers.add(tracker)
    // 挂载前不冲刷，累积到 onMount 的 resync + drain 里统一消费
    // 已启动且当前没有在处理事件才立即冲刷；否则等当前处理结束后统一处理
    if (!draining && status === 'Started')
      drainTrackers()
  }
  // 冲刷待处理的追踪：对比依赖，真的变了才执行回调
  function drainTrackers(): void {
    // 任何异常都经这里：缺少实现要停机，其余原样抛
    try {
      // 没有待处理的
      if (!pendingTrackers.size)
        return
      const batch = [...pendingTrackers]
      pendingTrackers.clear()
      // 取一批并清空待处理，回调里新触发的追踪留到下一批
      for (const tracker of batch) {
        const next = tracker.deps.map(d => d())
        const changed = next.some((v, i) => !Object.is(v, tracker.last[i]))
        tracker.last = next
        // 依赖真的变了才执行
        if (changed)
          tracker.fn()
      }
      // 回调里发出了事件而当前没在处理队列：接着处理
      if (queue.length && !draining)
        drain()
    }
    catch (error) {
      // 缺少实现：停机
      if (hasMissingImplementationFailure(error))
        stopMissingImplementationFailure(error)
      throw error
    }
  }
  // 挂载时补一次：把挂载前依赖已经变了的追踪标记为待处理
  function resyncTrackers(): void {
    // 只标记待处理，不推进 last，由随后的 drainTrackers 检出变化并推进
    for (const tracker of trackers) {
      const next = tracker.deps.map(d => d())
      // 依赖值与基线不同
      if (next.some((v, i) => !Object.is(v, tracker.last[i])))
        pendingTrackers.add(tracker)
    }
  }

  // —— watch：setup 期同步注册 tracker ——
  machine.watch?.({
    track,
    action: keys => runActions(keys, currentEvent),
    prop,
    context: { get: contextFacade.get, dep: contextFacade.dep },
    computed: computedFacade,
  })

  // —— 生命周期 ——
  // 停止服务：已启动的要先停事件与追踪，再清理 effect、执行机器级 exit；reason 表示因崩溃而停
  function stop(reason: unknown | typeof NO_STOP_REASON = NO_STOP_REASON): void {
    // 没有启动过（或已经停了）：只清掉队列；因崩溃调用的还要上报并抛出
    if (status !== 'Started') {
      status = 'Stopped'
      queue.length = 0
      pendingTrackers.clear()
      // 带崩溃原因：上报后抛出
      if (reason !== NO_STOP_REASON) {
        reportMachineCrash(reason, machine.name)
        throw reason
      }
      return
    }
    status = 'Stopped'
    queue.length = 0
    pendingTrackers.clear()

    const lifecycleErrors: unknown[] = []
    // 先清理全部 effect
    try {
      lifecycleErrors.push(...teardownAllEffects())
    }
    catch (error) {
      lifecycleErrors.push(error)
    }
    // 再执行机器级 exit
    try {
      runActions(machine.exit, currentEvent)
    }
    catch (error) {
      lifecycleErrors.push(error)
    }

    // 因崩溃而停：崩溃原因与清理中的错误合并上报
    if (reason !== NO_STOP_REASON) {
      const crashResult = collectedError(
        [reason, ...lifecycleErrors],
        '[xh] 状态机崩溃与停止清理同时出现异常',
      )
      // 汇总里总有崩溃原因，不会没有错误
      if (!crashResult.found)
        return
      reportMachineCrash(crashResult.error, machine.name)
      // 清理时又出错、开发构建、或缺少实现：抛出；生产构建的普通崩溃只上报
      if (lifecycleErrors.length || isDev() || hasMissingImplementationFailure(reason))
        throw crashResult.error
      return
    }
    // 正常停止：清理时出错也要上报并抛出
    const lifecycleResult = collectedError(lifecycleErrors, '[xh] 状态机停止清理出现多个异常')
    if (lifecycleResult.found) {
      reportMachineCrash(lifecycleResult.error, machine.name)
      throw lifecycleResult.error
    }
  }

  // 缺少实现导致的失败：确保机器已停，再把原错误抛出
  function stopMissingImplementationFailure(error: unknown): never {
    // 已经停了：直接抛
    if (status === 'Stopped')
      throw error
    stop(error)
    throw error
  }

  runtime.onMount(() => {
    // 服务端不挂载
    if (runtime.isServer)
      return
    // 重复挂载：视为崩溃
    if (status === 'Started') {
      const invariant = new MachineError(
        'DUPLICATE_SERVICE_MOUNT',
        'service mount hook was invoked more than once',
        machine.name,
      )
      stop(new MachineError(
        'MACHINE_CRASHED',
        `mount threw: ${invariant.message}`,
        machine.name,
        { cause: invariant },
      ))
      return
    }
    // 已停止：不再挂载
    if (status === 'Stopped')
      return

    // 挂载：标记已启动；处理期间标记为「正在处理」，初始进入里发出的事件先排队，不会在中途插入
    status = 'Started'
    draining = true
    try {
      // 先把挂载前就已变化的追踪补进待处理
      resyncTrackers()
      // 初始进入：从无状态进入初始状态，跑 entry 与根 effect
      choreograph(null, initialStateValue, {} as Transition<T>)
      // 初始进入没把服务停掉：消化待处理的追踪
      if (status === 'Started')
        drainTrackers()
    }
    finally {
      draining = false
      stepGuard = 0
    }
    // 初始进入期间排队的事件，现在开始处理
    if (status === 'Started' && queue.length)
      drain()
  })
  // 宿主卸载时停止服务
  runtime.onCleanup(() => stop())

  return {
    machine,
    getStatus: () => status,
    state: stateFacade,
    context: contextFacade,
    refs: refsFacade,
    computed: computedFacade,
    prop,
    event: {
      current: () => currentEvent,
      previous: () => previousEvent,
      is: type => currentEvent.type === type,
    },
    scope,
    send,
  }
}

/** 错误（含 AggregateError 的子项与 cause 链）里是否有「缺少实现」类的失败；seen 防止循环引用。 */
function hasMissingImplementationFailure(error: unknown, seen = new Set<object>()): boolean {
  // 不是对象，或已经看过：不再展开
  if ((typeof error !== 'object' && typeof error !== 'function') || error === null || seen.has(error))
    return false
  seen.add(error)
  // 缺少 action / guard / effect 实现的错误
  if (error instanceof MachineError
    && (error.code === 'MISSING_ACTION' || error.code === 'MISSING_GUARD' || error.code === 'MISSING_EFFECT')) {
    return true
  }
  // 汇总错误：任一子项是即可
  if (error instanceof AggregateError
    && error.errors.some(item => hasMissingImplementationFailure(item, seen))) {
    return true
  }
  // 顺着 cause 继续找
  if (error instanceof Error)
    return hasMissingImplementationFailure(error.cause, seen)
  return false
}

export type { EventObject }
