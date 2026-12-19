/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  ActionsOrFn,
  EffectsOrFn,
  GuardExpr,
  MachineConfig,
  MachineSchema,
  StateNode,
  Transition,
  TransitionMap,
} from './types'
// createMachine：构建状态索引、跑静态校验，原样返回配置。
import { MachineError } from './errors'
import { COMBINATOR, isCombinator } from './guards'
import { getOwnCallableImplementation } from './implementation'
import { ensureStateIndex } from './state'

interface GuardWalkState {
  audited: Set<object>
  visiting: Set<object>
}

/** 收集 actions 里引用的名字；只认名字数组，函数形态的动态 actions 没法静态检查。 */
function collectActions(v: ActionsOrFn<any> | undefined, into: Set<string>): void {
  // 数组形态：逐个名字收进集合
  if (Array.isArray(v)) {
    for (const a of v) into.add(a)
  }
  // 函数形态的动态 actions 跳过，无法静态检查。
}

/** 收集 effects 里引用的名字。 */
function collectEffects(v: EffectsOrFn<any> | undefined, into: Set<string>): void {
  // 数组形态：逐个名字收进集合
  if (Array.isArray(v)) {
    for (const e of v) into.add(e)
  }
}

/** 读出守卫组合子（and / or / not）的参数；标记结构不符合预期一律抛 INLINE_IMPL，避免被伪造或带访问器的对象骗过审计。 */
function readCombinatorArgs(expr: object): unknown[] {
  const marker = Object.getOwnPropertyDescriptor(expr, COMBINATOR)
  // 标记必须是自有的数据属性
  if (!marker || !('value' in marker))
    throw new MachineError('INLINE_IMPL', 'guard combinator marker must be an own data property')
  const metadata = marker.value
  // 组合子的元数据必须是对象
  if ((typeof metadata !== 'object' && typeof metadata !== 'function') || metadata === null)
    throw new MachineError('INLINE_IMPL', 'guard combinator metadata must be an object')
  const op = Object.getOwnPropertyDescriptor(metadata, 'op')
  // 运算符必须是 and / or / not 之一
  if (!op || !('value' in op) || (op.value !== 'and' && op.value !== 'or' && op.value !== 'not'))
    throw new MachineError('INLINE_IMPL', 'guard combinator metadata must contain a supported own data op')
  const args = Object.getOwnPropertyDescriptor(metadata, 'args')
  // 参数必须是数组
  if (!args || !('value' in args) || !Array.isArray(args.value))
    throw new MachineError('INLINE_IMPL', 'guard combinator metadata must contain an own data args array')
  // not 只能有一个参数
  if (op.value === 'not' && args.value.length !== 1)
    throw new MachineError('INLINE_IMPL', 'the not guard combinator must contain exactly one argument')
  return args.value
}

/** 收集守卫引用的名字：字符串是具名守卫；函数必须是 and / or / not 组合子，递归检查其参数；遇到环或已检查过的组合子就跳过。 */
function collectGuard(expr: GuardExpr<any>, guards: Set<string>, walk: GuardWalkState): void {
  // 具名守卫：记下名字
  if (typeof expr === 'string') {
    guards.add(expr)
    return
  }
  // 内联函数不是组合子：不允许，必须用具名守卫
  if (!isCombinator(expr))
    throw new MachineError('INLINE_IMPL', 'inline guard function in states must be a combinator (and/or/not); use a named guard')
  // 这个组合子已经检查过
  if (walk.audited.has(expr))
    return
  // 组合子里套了自己：循环引用
  if (walk.visiting.has(expr))
    throw new MachineError('INLINE_IMPL', 'guard combinator metadata must not contain a cycle')
  walk.visiting.add(expr)
  // 递归检查每个参数；检查完离开访问路径，同一组合子被多处共用不算循环
  try {
    // 逐个参数检查
    for (const arg of readCombinatorArgs(expr)) {
      // 参数只能是具名守卫或组合子
      if (typeof arg !== 'string' && typeof arg !== 'function')
        throw new MachineError('INLINE_IMPL', 'guard combinator arguments must be named guards or combinators')
      collectGuard(arg as GuardExpr<any>, guards, walk)
    }
  }
  finally {
    walk.visiting.delete(expr)
  }
  walk.audited.add(expr)
}

/** 遍历一个 transition：校验 guard 并收集 action 名。 */
function walkTransition(t: Transition<any>, actions: Set<string>, guards: Set<string>, walk: GuardWalkState): void {
  collectActions(t.actions, actions)
  if (t.guard !== undefined)
    collectGuard(t.guard, guards, walk)
}

/** 遍历一份转移表：每个事件对应一条或多条候选转移。 */
function walkTransitionMap(
  map: TransitionMap<any, any> | undefined,
  actions: Set<string>,
  guards: Set<string>,
  walk: GuardWalkState,
): void {
  // 没有转移表
  if (!map)
    return
  // 逐个事件
  for (const value of Object.values(map)) {
    // 事件的值为空：跳过
    if (!value)
      continue
    // 一条或多条候选转移统一成数组
    const list = Array.isArray(value) ? value : [value]
    for (const t of list) walkTransition(t, actions, guards, walk)
  }
}

/** 遍历一个状态节点：进出场动作、effect、转移、标签，再递归进子状态。 */
function walkNode(
  node: StateNode<any>,
  actions: Set<string>,
  guards: Set<string>,
  effects: Set<string>,
  tags: Map<string, number>,
  walk: GuardWalkState,
): void {
  collectActions(node.entry, actions)
  collectActions(node.exit, actions)
  collectEffects(node.effects, effects)
  walkTransitionMap(node.on, actions, guards, walk)
  // 统计标签
  for (const tag of node.tags ?? []) tags.set(tag, (tags.get(tag) ?? 0) + 1)
  // 有子状态：递归遍历
  if (node.states) {
    const children = Object.values(node.states) as Array<StateNode<any>>
    // 逐个子状态
    for (const child of children) walkNode(child, actions, guards, effects, tags, walk)
  }
}

/** 静态自检：收集配置里引用的所有 action / guard / effect 名，核对 implementations 里都有对应实现，并拒绝内联守卫。 */
function auditMachine<T extends MachineSchema>(config: MachineConfig<T>): void {
  const actions = new Set<string>()
  const guards = new Set<string>()
  const effects = new Set<string>()
  const tags = new Map<string, number>()
  const guardWalk: GuardWalkState = {
    audited: new Set<object>(),
    visiting: new Set<object>(),
  }

  collectActions(config.entry, actions)
  collectActions(config.exit, actions)
  collectEffects(config.effects, effects)
  walkTransitionMap(config.on, actions, guards, guardWalk)
  const roots = Object.values(config.states) as Array<StateNode<any>>
  // 从机器顶层与每个根状态收集
  for (const node of roots) walkNode(node, actions, guards, effects, tags, guardWalk)

  const impl = config.implementations ?? {}
  // 引用名必须在 implementations 里存在。
  for (const name of actions) {
    // 引用的 action 必须有实现
    if (!getOwnCallableImplementation(impl.actions, name))
      throw new MachineError('UNKNOWN_ACTION', `action "${name}" is referenced but not implemented in "${config.name}"`)
  }
  for (const name of guards) {
    // 引用的 guard 必须有实现
    if (!getOwnCallableImplementation(impl.guards, name))
      throw new MachineError('UNKNOWN_GUARD', `guard "${name}" is referenced but not implemented in "${config.name}"`)
  }
  for (const name of effects) {
    // 引用的 effect 必须有实现
    if (!getOwnCallableImplementation(impl.effects, name))
      throw new MachineError('UNKNOWN_EFFECT', `effect "${name}" is referenced but not implemented in "${config.name}"`)
  }
}

/** 声明一个状态机：建立状态索引并做静态自检，原样返回配置；配置有误会在这里就抛错。 */
export function createMachine<T extends MachineSchema>(config: MachineConfig<T>): MachineConfig<T> {
  ensureStateIndex(config)
  auditMachine(config)
  return config
}
