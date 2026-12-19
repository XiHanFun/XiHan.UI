/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 条件树编辑器的编辑模型：按路径在条件树上增删改与移动节点、按字段类型取运算符、操作数随运算符换形、条件的问题码。
// 全部是纯函数，不改入参；组与条件上不认识的键原样保留。

import type { FilterCondition, FilterField, FilterGroup, FilterNode, FilterOperator, FilterParameter, FilterValueType } from '@xihan-ui/viz'

/** 操作数写成参数引用。 */
export interface FilterParameterRef {
  readonly parameter: string
}

/** 条件树上一个节点的位置：从根组起每一层在 conditions 里的下标；根组是空路径。 */
export type FilterPath = readonly number[]

/** 操作数的形状：不要操作数、单个值、[下界, 上界]、一组值。 */
export type FilterOperandShape = 'none' | 'single' | 'range' | 'list'

/** 条件的问题：字段已不存在、运算符与字段类型不合、该有操作数却没有、引用的参数已不存在或不相容。 */
export type FilterConditionIssue = 'field-missing' | 'operator-invalid' | 'operand-empty' | 'parameter-invalid'

/** 新节点的 id；不给时新建的条件与组不带 id。 */
export type FilterBuilderCreateId = (kind: 'condition' | 'group') => string

/** 各类型缺省可用的运算符，第一个是新条件的运算符。 */
export const FILTER_BUILDER_OPERATORS: Readonly<Record<FilterValueType, readonly FilterOperator[]>> = /* @__PURE__ */ Object.freeze({
  string: ['eq', 'neq', 'in', 'notIn', 'contains', 'notContains', 'startsWith', 'endsWith', 'isEmpty', 'isNotEmpty'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'in', 'notIn', 'isEmpty', 'isNotEmpty'],
  date: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'isEmpty', 'isNotEmpty'],
  datetime: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'isEmpty', 'isNotEmpty'],
  boolean: ['eq', 'neq', 'isEmpty', 'isNotEmpty'],
})

/** 空树：根组没有条件。 */
export function emptyFilter(): FilterGroup {
  return { logic: 'and', conditions: [] }
}

/** 节点是不是条件组。 */
export function isFilterGroup<C extends FilterCondition>(node: FilterNode<C>): node is FilterGroup<C> {
  return 'conditions' in node && Array.isArray(node.conditions)
}

/** 操作数是不是参数引用。 */
export function isParameterRef(value: unknown): value is FilterParameterRef {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && typeof (value as FilterParameterRef).parameter === 'string'
}

/** 这个字段可用的运算符。 */
export function filterOperatorsFor(field: FilterField): readonly FilterOperator[] {
  return field.operators ?? FILTER_BUILDER_OPERATORS[field.type]
}

/** 运算符要的操作数形状。 */
export function filterOperandShape(operator: FilterOperator): FilterOperandShape {
  // 按运算符分四种形状：为空 / 不为空不要操作数，区间要两端，包含 / 不包含要一组值，其余是单值
  switch (operator) {
    case 'isEmpty':
    case 'isNotEmpty':
      return 'none'
    case 'between':
      return 'range'
    case 'in':
    case 'notIn':
      return 'list'
    default:
      return 'single'
  }
}

/** 字符串字段上可以忽略大小写的运算符。 */
export function isCaseOperator(field: FilterField | undefined, operator: FilterOperator): boolean {
  return field?.type === 'string' && filterOperandShape(operator) !== 'none' && filterOperandShape(operator) !== 'range'
}

/** 空值：undefined、null 与空串。 */
function isBlank(value: unknown): boolean {
  return value === undefined || value === null || value === ''
}

/** 操作数换成另一种形状：单值进数组作第一项，数组取第一项作单值，保留不了的清空（返回 undefined）。 */
export function reshapeOperand(value: unknown, to: FilterOperandShape): unknown {
  // 目标形状不要操作数，或本来就没有值：清空
  if (to === 'none' || value === undefined)
    return undefined
  const items = Array.isArray(value) ? value.filter(item => !isBlank(item)) : isBlank(value) ? [] : [value]
  // 单值：取第一个非空项
  if (to === 'single')
    return items[0]
  // 一组值：参数引用变不成一组值，其余保留非空项
  if (to === 'list') {
    if (isParameterRef(value))
      return undefined
    return items.length > 0 ? items : undefined
  }
  return items.length > 0 && !isParameterRef(value) ? [items[0], items[1] ?? null] : undefined
}

/** 写入一个条件的操作数：undefined 时去掉 value 键，其余键原样保留。 */
function withOperand<C extends FilterCondition>(condition: C, value: unknown): C {
  const { value: _drop, ...rest } = condition
  return (value === undefined ? rest : { ...rest, value }) as C
}

/** 新条件：字段取第一个，运算符取它可用的第一个，操作数为空。 */
export function createFilterCondition(fields: readonly FilterField[], createId?: FilterBuilderCreateId): FilterCondition {
  const field = fields[0]
  const condition: FilterCondition = { field: field?.name ?? '', operator: field ? filterOperatorsFor(field)[0] ?? 'eq' : 'eq' }
  return createId ? { ...condition, id: createId('condition') } as FilterCondition : condition
}

/** 新的空子组。 */
export function createFilterGroup(createId?: FilterBuilderCreateId): FilterGroup {
  const group: FilterGroup = { logic: 'and', conditions: [] }
  return createId ? { ...group, id: createId('group') } as FilterGroup : group
}

/** 换字段：运算符不在新字段可用的运算符里时换成第一个；字段类型变了时清空操作数；不能忽略大小写时去掉 ignoreCase。 */
export function changeFilterField<C extends FilterCondition>(condition: C, name: string, fields: readonly FilterField[]): C {
  const next = fields.find(field => field.name === name)
  // 字段不存在，或没有换：不动
  if (!next || condition.field === name)
    return condition
  const previous = fields.find(field => field.name === condition.field)
  const operators = filterOperatorsFor(next)
  const operator = operators.includes(condition.operator) ? condition.operator : operators[0] ?? condition.operator
  let changed = { ...condition, field: name, operator } as C
  // 字段类型变了或运算符被换掉：操作数重新定——类型没变就保留并换形，类型变了就清空
  if (previous?.type !== next.type || operator !== condition.operator)
    changed = withOperand(changed, previous?.type === next.type ? reshapeOperand(condition.value, filterOperandShape(operator)) : undefined)
  // 新字段与运算符下不能忽略大小写：去掉 ignoreCase
  if (!isCaseOperator(next, operator) && 'ignoreCase' in changed) {
    const { ignoreCase: _drop, ...rest } = changed
    changed = rest as C
  }
  return changed
}

/** 换运算符：操作数随之换形，不能忽略大小写时去掉 ignoreCase。 */
export function changeFilterOperator<C extends FilterCondition>(condition: C, operator: FilterOperator, field: FilterField | undefined): C {
  // 运算符没有变：不动
  if (condition.operator === operator)
    return condition
  let changed = withOperand({ ...condition, operator } as C, reshapeOperand(condition.value, filterOperandShape(operator)))
  // 新运算符下不能忽略大小写：去掉 ignoreCase
  if (!isCaseOperator(field, operator) && 'ignoreCase' in changed) {
    const { ignoreCase: _drop, ...rest } = changed
    changed = rest as C
  }
  return changed
}

/** 改操作数。 */
export function changeFilterOperand<C extends FilterCondition>(condition: C, value: unknown): C {
  return withOperand(condition, value)
}

/** 这一处能引用的参数：类型与字段相同，多值参数只配一组值，单值参数配单值或区间的一端。 */
export function compatibleFilterParameters(parameters: readonly FilterParameter[], field: FilterField | undefined, operator: FilterOperator): FilterParameter[] {
  const shape = filterOperandShape(operator)
  // 字段还没选定，或这个运算符不要操作数：没有可引用的参数
  if (!field || shape === 'none')
    return []
  return parameters.filter(parameter => parameter.type === field.type && (shape === 'list' ? parameter.multiple === true : parameter.multiple !== true))
}

/** 条件的问题；没有问题时为 undefined。 */
export function filterConditionIssue(condition: FilterCondition, fields: readonly FilterField[], parameters: readonly FilterParameter[] = []): FilterConditionIssue | undefined {
  const field = fields.find(item => item.name === condition.field)
  // 字段在 fields 里找不到
  if (!field)
    return 'field-missing'
  // 运算符不属于这个字段可用的
  if (!filterOperatorsFor(field).includes(condition.operator))
    return 'operator-invalid'
  const shape = filterOperandShape(condition.operator)
  // 不需要操作数：没有问题
  if (shape === 'none')
    return undefined
  const value = condition.value
  const parameterOk = (ref: FilterParameterRef): boolean => compatibleFilterParameters(parameters, field, condition.operator).some(parameter => parameter.name === ref.parameter)
  // 操作数引用了参数：区间不允许整体当作参数；其余要参数存在且类型兼容
  if (isParameterRef(value))
    return shape === 'range' ? 'operand-empty' : parameterOk(value) ? undefined : 'parameter-invalid'
  // 单值：不能为空
  if (shape === 'single')
    return isBlank(value) ? 'operand-empty' : undefined
  // 区间与一组值必须是数组
  if (!Array.isArray(value))
    return 'operand-empty'
  // 区间：必须两端都有值，作为参数引用的那一端还要兼容
  if (shape === 'range') {
    // 不是两端，或有一端为空
    if (value.length !== 2 || value.some(isBlank))
      return 'operand-empty'
    return value.some(item => isParameterRef(item) && !parameterOk(item)) ? 'parameter-invalid' : undefined
  }
  return value.length === 0 ? 'operand-empty' : undefined
}

/** 路径上的节点；路径越界时为 undefined。 */
export function filterNodeAt<C extends FilterCondition>(tree: FilterGroup<C>, path: FilterPath): FilterNode<C> | undefined {
  let node: FilterNode<C> = tree
  // 沿路径逐级下探：中途遇到条件（不能再往下）或下标越界就找不到
  for (const index of path) {
    if (!isFilterGroup(node))
      return undefined
    const child: FilterNode<C> | undefined = node.conditions[index]
    if (!child)
      return undefined
    node = child
  }
  return node
}

/** 改写路径上那个组（空路径是根组）的 conditions；路径不指向组时原样返回。 */
function editGroup<C extends FilterCondition>(tree: FilterGroup<C>, path: FilterPath, edit: (conditions: readonly FilterNode<C>[]) => readonly FilterNode<C>[]): FilterGroup<C> {
  // 空路径就是根组：直接改它的 conditions
  if (path.length === 0) {
    const conditions = edit(tree.conditions)
    return conditions === tree.conditions ? tree : { ...tree, conditions }
  }
  const [head, ...rest] = path
  const child = tree.conditions[head!]
  // 路径中途不是组，或下标越界：原样返回
  if (!child || !isFilterGroup(child))
    return tree
  const next = editGroup(child, rest, edit)
  // 下层没变：整棵树保持原引用
  if (next === child)
    return tree
  const conditions = tree.conditions.slice()
  conditions[head!] = next
  return { ...tree, conditions }
}

/** 替换路径上的节点；路径越界或是空路径时原样返回。 */
export function updateFilterNode<C extends FilterCondition>(tree: FilterGroup<C>, path: FilterPath, update: (node: FilterNode<C>) => FilterNode<C>): FilterGroup<C> {
  if (path.length === 0)
    return tree
  const index = path[path.length - 1]!
  return editGroup(tree, path.slice(0, -1), (conditions) => {
    const node = conditions[index]
    // 路径上没有这个节点
    if (!node)
      return conditions
    const next = update(node)
    // 替换结果没变
    if (next === node)
      return conditions
    const copy = conditions.slice()
    copy[index] = next
    return copy
  })
}

/** 在路径指向的组里插入节点，缺省插在末尾。 */
export function insertFilterNode<C extends FilterCondition>(tree: FilterGroup<C>, groupPath: FilterPath, node: FilterNode<C>, index?: number): FilterGroup<C> {
  return editGroup(tree, groupPath, (conditions) => {
    const at = index === undefined ? conditions.length : Math.max(0, Math.min(index, conditions.length))
    return [...conditions.slice(0, at), node, ...conditions.slice(at)]
  })
}

/** 删除路径上的节点。 */
export function removeFilterNode<C extends FilterCondition>(tree: FilterGroup<C>, path: FilterPath): FilterGroup<C> {
  if (path.length === 0)
    return tree
  const index = path[path.length - 1]!
  return editGroup(tree, path.slice(0, -1), conditions => index < conditions.length ? conditions.filter((_, i) => i !== index) : conditions)
}

/** 在同一组里把节点前后挪 delta 位；挪不动时原样返回。 */
export function moveFilterNode<C extends FilterCondition>(tree: FilterGroup<C>, path: FilterPath, delta: number): FilterGroup<C> {
  if (path.length === 0)
    return tree
  const index = path[path.length - 1]!
  return editGroup(tree, path.slice(0, -1), (conditions) => {
    const target = index + delta
    // 越界或挪不动：保持原数组
    if (index >= conditions.length || target < 0 || target >= conditions.length || delta === 0)
      return conditions
    const copy = conditions.slice()
    const [node] = copy.splice(index, 1)
    copy.splice(target, 0, node!)
    return copy
  })
}

/** 路径指向的组嵌在第几层：根组是 0；路径不指向组时为 -1。 */
export function filterGroupDepth(tree: FilterGroup, path: FilterPath): number {
  const node = filterNodeAt(tree, path)
  return node && isFilterGroup(node) ? path.length : -1
}

/** 能不能在路径指向的组里再加子组：子组最多嵌 maxDepth 层，0 表示不能加。 */
export function canAddFilterGroup(tree: FilterGroup, path: FilterPath, maxDepth: number): boolean {
  const depth = filterGroupDepth(tree, path)
  return depth >= 0 && depth < maxDepth
}
