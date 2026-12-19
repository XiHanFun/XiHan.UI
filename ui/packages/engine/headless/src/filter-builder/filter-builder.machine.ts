/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params as MachineParams, PropFn } from '@xihan-ui/core'
import type { FilterCondition, FilterField, FilterGroup, FilterNode } from '@xihan-ui/viz'
import type { FilterPath } from './filter-builder.model'
import type { FilterBuilderSchema, FilterBuilderTranslations } from './filter-builder.types'
import { focusFirst, getTabbables, setup, trackListMotion } from '@xihan-ui/core'
import { FILTER_BUILDER_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { FILTER_BUILDER_ITEM_SELECTOR } from './filter-builder.anatomy'
import {
  canAddFilterGroup,
  changeFilterField,
  changeFilterOperand,
  changeFilterOperator,
  createFilterCondition,
  createFilterGroup,
  emptyFilter,
  filterNodeAt,
  filterOperandShape,
  insertFilterNode,
  isFilterGroup,
  moveFilterNode,
  removeFilterNode,
  updateFilterNode,
} from './filter-builder.model'

const { createMachine } = setup<FilterBuilderSchema>()

/** 子组嵌套层数的缺省上限。 */
export const FILTER_BUILDER_MAX_DEPTH = 2

type Params = MachineParams<FilterBuilderSchema>

/** 解析后的文案。 */
export function filterBuilderTranslations(prop: PropFn<FilterBuilderSchema>): FilterBuilderTranslations {
  return resolveTranslations(FILTER_BUILDER_EN_US, prop('translations'))
}

/** 节点身份：有 id 用 id，没有时用路径。 */
export function filterNodeKey(node: FilterNode, path: FilterPath): string {
  const id = (node as { id?: unknown }).id
  return typeof id === 'string' ? `id:${id}` : `at:${path.join('.')}`
}

/** 条件节点的 DOM id：交焦点用。 */
export function filterConditionDomId(params: Pick<Params, 'scope'>, key: string): string {
  return params.scope.partId('filter-builder', `condition:${key}`)
}

/** 组的「加条件」钮的 DOM id。 */
export function filterAddTriggerDomId(params: Pick<Params, 'scope'>, key: string): string {
  return params.scope.partId('filter-builder', `add-condition:${key}`)
}

/** 按文档序给每个条件编号，1 起算；键是节点身份。 */
export function numberFilterConditions(tree: FilterGroup): Map<string, number> {
  const numbers = new Map<string, number>()
  const walk = (group: FilterGroup, path: FilterPath): void => {
    group.conditions.forEach((node, index) => {
      const at = [...path, index]
      // 组递归下去；条件按文档序依次编号
      if (isFilterGroup(node))
        walk(node, at)
      else
        numbers.set(filterNodeKey(node, at), numbers.size + 1)
    })
  }
  walk(tree, [])
  return numbers
}

/** 当前条件树；没有值时是空树。 */
function treeOf(params: Pick<Params, 'context'>): FilterGroup {
  return params.context.get('value') ?? emptyFilter()
}

/** 当前可选字段，没配时为空。 */
function fieldsOf(prop: PropFn<FilterBuilderSchema>): readonly FilterField[] {
  return prop('fields') ?? []
}

/** 改一个条件：路径不指向条件时不动。 */
function editCondition(params: Params, path: FilterPath, edit: (condition: FilterCondition) => FilterCondition): void {
  const tree = treeOf(params)
  const next = updateFilterNode(tree, path, node => (isFilterGroup(node) ? node : edit(node)))
  // 没有改动（路径不是条件，或编辑结果相同）：不写，免得多发 onValueChange
  if (next !== tree)
    params.context.set('value', next)
}

/** 去掉某个节点身份下记着的原始文字与来源切换。 */
function forget(params: Params, key: string): void {
  const inputs = params.context.get('inputs')
  const kept = Object.fromEntries(Object.entries(inputs).filter(([name]) => !name.startsWith(`${key}#`)))
  params.context.set('inputs', kept)
  const { [key]: _drop, ...sources } = params.context.get('sources')
  params.context.set('sources', sources)
}

/** 等这一轮渲染提交后把焦点交出去。 */
function focusLater(params: Params, focus: NonNullable<FilterBuilderSchema['context']['focus']>): void {
  params.context.set('focus', focus)
  params.flush(() => {
    const id = focus.target === 'condition' ? filterConditionDomId(params, focus.key) : filterAddTriggerDomId(params, focus.key)
    const element = params.scope.getById(id)
    // 节点已不在（被删或树变了）：不落焦点，只通知完成
    if (element)
      focusFirst(focus.target === 'condition' ? getTabbables(element) : [element as HTMLElement])
    params.send({ type: 'FOCUS.DONE' })
  })
}

// 条件树住在 context 的 cell 里，受控 / 非受控在 cell 收口。每次增删改都产出一棵新树，不改原树。
// 增删与挪动后写一句播报，并在渲染提交后把焦点交给新行、相邻的行或「加条件」钮。
export const filterBuilderMachine = createMachine({
  name: 'filter-builder',
  context: ({ prop, cell }) => ({
    value: cell<FilterGroup>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? emptyFilter(),
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    inputs: cell<Readonly<Record<string, string>>>(() => ({ defaultValue: {} })),
    sources: cell<FilterBuilderSchema['context']['sources']>(() => ({ defaultValue: {} })),
    announcement: cell<string>(() => ({ defaultValue: '' })),
    focus: cell<FilterBuilderSchema['context']['focus']>(() => ({ defaultValue: null })),
    listTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  initialState: () => 'idle',
  effects: ['trackListMotion'],
  on: {
    'LOGIC.SET': { guard: 'isEditable', actions: ['setLogic'] },
    'CONDITION.ADD': { guard: 'isEditable', actions: ['addCondition'] },
    'GROUP.ADD': { guard: 'isEditable', actions: ['addGroup'] },
    'NODE.REMOVE': { guard: 'isEditable', actions: ['removeNode'] },
    'NODE.MOVE': { guard: 'isEditable', actions: ['moveNode'] },
    'FIELD.SET': { guard: 'isEditable', actions: ['setField'] },
    'OPERATOR.SET': { guard: 'isEditable', actions: ['setOperator'] },
    'OPERAND.SET': { guard: 'isEditable', actions: ['setOperand'] },
    'NUMBER.INPUT': { guard: 'isEditable', actions: ['inputNumber'] },
    'SOURCE.SET': { guard: 'isEditable', actions: ['setSource'] },
    'IGNORE_CASE.SET': { guard: 'isEditable', actions: ['setIgnoreCase'] },
    'FOCUS.DONE': { actions: ['clearFocus'] },
    'LIST.TRACKED': { actions: ['markListTracked'] },
  },
  states: {
    idle: {},
  },
  implementations: {
    guards: {
      isEditable: ({ prop }) => !prop('disabled') && !prop('readOnly'),
    },
    effects: {
      /**
       * 条件与子组的增删、上下挪动：新加的进场，删掉的由替身留在原处淡出，留下来的从旧位置滑到新位置。
       * 根节点等宿主提交后再取（React 的祖先 ref 晚于子组件附着），接上之后撤掉根上的 data-instant
       */
      trackListMotion: ({ scope, send, flush }) => {
        let disposed = false
        let stop: (() => void) | undefined
        flush(() => {
          scope.getWin().queueMicrotask(() => {
            const root = scope.getById(scope.partId('filter-builder', 'root'))
            // 已停机，或根节点还没挂上：不接动效
            if (disposed || !root)
              return
            stop = trackListMotion(root, {
              item: FILTER_BUILDER_ITEM_SELECTOR,
              // 没写 id 的节点按位置认身份（filterNodeKey 的 at:），删中间一行时视图按位置复用节点，
              // 真正卸下的是最后一个节点：给它放替身会在末尾淡出、像删错了行。只给带 id 的条件放替身；
              // 子组不暴露身份，同样不放
              exiting: el => !/:condition:id:/.test(el.id),
            })
            send({ type: 'LIST.TRACKED' })
          })
        })
        return () => {
          disposed = true
          stop?.()
        }
      },
    },
    actions: {
      markListTracked: ({ context }) => context.set('listTracked', true),
      // 改组的逻辑（全部满足 / 任一满足）：根组与子组各走各的路径，值没变就不写
      setLogic: (params) => {
        const event = params.event.current()
        if (event.type !== 'LOGIC.SET')
          return
        const tree = treeOf(params)
        const next = event.path.length === 0
          ? (tree.logic === event.logic ? tree : { ...tree, logic: event.logic })
          : updateFilterNode(tree, event.path, node => (isFilterGroup(node) && node.logic !== event.logic ? { ...node, logic: event.logic } : node))
        if (next !== tree)
          params.context.set('value', next)
      },
      // 在组末尾加一个新条件，写播报并让焦点落到新行
      addCondition: (params) => {
        const event = params.event.current()
        if (event.type !== 'CONDITION.ADD')
          return
        const tree = treeOf(params)
        const group = filterNodeAt(tree, event.path)
        // 路径不是组：忽略
        if (!group || !isFilterGroup(group))
          return
        const condition = createFilterCondition(fieldsOf(params.prop), params.prop('createId'))
        const next = insertFilterNode(tree, event.path, condition)
        const key = filterNodeKey(condition, [...event.path, group.conditions.length])
        params.context.set('value', next)
        params.context.set('announcement', filterBuilderTranslations(params.prop).added(numberFilterConditions(next).get(key) ?? 0))
        focusLater(params, { key, target: 'condition' })
      },
      // 在组末尾加一个带一个新条件的子组，写播报并让焦点落到新条件
      addGroup: (params) => {
        const event = params.event.current()
        if (event.type !== 'GROUP.ADD')
          return
        const tree = treeOf(params)
        const parent = filterNodeAt(tree, event.path)
        // 路径不是组，或已到最大嵌套深度：不加
        if (!parent || !isFilterGroup(parent) || !canAddFilterGroup(tree, event.path, params.prop('maxDepth') ?? FILTER_BUILDER_MAX_DEPTH))
          return
        const createId = params.prop('createId')
        const condition = createFilterCondition(fieldsOf(params.prop), createId)
        const group: FilterGroup = { ...createFilterGroup(createId), conditions: [condition] }
        const next = insertFilterNode(tree, event.path, group)
        const key = filterNodeKey(condition, [...event.path, parent.conditions.length, 0])
        params.context.set('value', next)
        params.context.set('announcement', filterBuilderTranslations(params.prop).added(numberFilterConditions(next).get(key) ?? 0))
        focusLater(params, { key, target: 'condition' })
      },
      // 删掉条件或子组（根组删不掉）：清掉它记着的输入与来源，写播报并安排焦点
      removeNode: (params) => {
        const event = params.event.current()
        if (event.type !== 'NODE.REMOVE' || event.path.length === 0)
          return
        const tree = treeOf(params)
        const node = filterNodeAt(tree, event.path)
        if (!node)
          return
        const key = filterNodeKey(node, event.path)
        const number = isFilterGroup(node) ? undefined : numberFilterConditions(tree).get(key)
        const next = removeFilterNode(tree, event.path)
        forget(params, key)
        params.context.set('value', next)
        const t = filterBuilderTranslations(params.prop)
        params.context.set('announcement', number === undefined ? t.removeGroup : t.removed(number))
        // 焦点落到同组的下一项，没有时落到上一项，再没有落到这一组的「加条件」
        const parentPath = event.path.slice(0, -1)
        const index = event.path[event.path.length - 1]!
        const siblings = (filterNodeAt(next, parentPath) as FilterGroup).conditions
        const target = siblings[index] ?? siblings[index - 1]
        if (target) {
          const at = [...parentPath, siblings[index] ? index : index - 1]
          focusLater(params, { key: filterNodeKey(target, at), target: 'condition' })
        }
        else {
          const parent = filterNodeAt(next, parentPath)!
          focusLater(params, { key: filterNodeKey(parent, parentPath), target: 'add' })
        }
      },
      // 在同组内前后挪动一个节点；挪不动时不处理，条件被挪动时播报，焦点跟着节点走
      moveNode: (params) => {
        const event = params.event.current()
        if (event.type !== 'NODE.MOVE' || event.path.length === 0)
          return
        const tree = treeOf(params)
        const next = moveFilterNode(tree, event.path, event.delta)
        // 挪不动（到头了，或 delta 为 0）
        if (next === tree)
          return
        const at = [...event.path.slice(0, -1), event.path[event.path.length - 1]! + event.delta]
        const node = filterNodeAt(next, at)!
        const key = filterNodeKey(node, at)
        params.context.set('value', next)
        // 只有条件才播报，挪的是子组不播报
        if (!isFilterGroup(node))
          params.context.set('announcement', filterBuilderTranslations(params.prop).moved(numberFilterConditions(next).get(key) ?? 0))
        focusLater(params, { key, target: 'condition' })
      },
      // 换条件的字段：先忘掉旧字段下的输入与来源，再按新字段调整运算符与操作数
      setField: (params) => {
        const event = params.event.current()
        if (event.type !== 'FIELD.SET')
          return
        const node = filterNodeAt(treeOf(params), event.path)
        if (node && !isFilterGroup(node))
          forget(params, filterNodeKey(node, event.path))
        editCondition(params, event.path, condition => changeFilterField(condition, event.field, fieldsOf(params.prop)))
      },
      // 换运算符：清掉这个条件记着的原始数字文字，操作数随运算符换形
      setOperator: (params) => {
        const event = params.event.current()
        if (event.type !== 'OPERATOR.SET')
          return
        const fields = fieldsOf(params.prop)
        const node = filterNodeAt(treeOf(params), event.path)
        // 目标是条件才清（组没有输入记录）
        if (node && !isFilterGroup(node)) {
          const key = filterNodeKey(node, event.path)
          params.context.set('inputs', Object.fromEntries(Object.entries(params.context.get('inputs')).filter(([name]) => !name.startsWith(`${key}#`))))
        }
        editCondition(params, event.path, condition => changeFilterOperator(condition, event.operator, fields.find(field => field.name === condition.field)))
      },
      // 改条件的操作数
      setOperand: (params) => {
        const event = params.event.current()
        if (event.type === 'OPERAND.SET')
          editCondition(params, event.path, condition => changeFilterOperand(condition, event.value))
      },
      // 数字框：原始文字另存，空串清掉这一端，读不成数字时只记文字、不改操作数
      inputNumber: (params) => {
        const event = params.event.current()
        if (event.type !== 'NUMBER.INPUT')
          return
        const node = filterNodeAt(treeOf(params), event.path)
        // 路径不是条件：忽略
        if (!node || isFilterGroup(node))
          return
        const key = filterNodeKey(node, event.path)
        params.context.set('inputs', { ...params.context.get('inputs'), [`${key}#${event.index}`]: event.text })
        const text = event.text.trim()
        const number = text === '' ? null : Number(text)
        // 读不成数字：只记了文字，不改操作数
        if (number !== null && Number.isNaN(number))
          return
        editCondition(params, event.path, (condition) => {
          // 不是区间：整个操作数就是这个数
          if (filterOperandShape(condition.operator) !== 'range')
            return changeFilterOperand(condition, number ?? undefined)
          const bounds = Array.isArray(condition.value) ? condition.value.slice(0, 2) : []
          bounds[event.index] = number
          const range = [bounds[0] ?? null, bounds[1] ?? null]
          return changeFilterOperand(condition, range.every(item => item === null) ? undefined : range)
        })
      },
      // 切换操作数来源（字面值 / 参数）：记下来源，清掉旧的输入文字与操作数
      setSource: (params) => {
        const event = params.event.current()
        if (event.type !== 'SOURCE.SET')
          return
        const node = filterNodeAt(treeOf(params), event.path)
        if (!node || isFilterGroup(node))
          return
        const key = filterNodeKey(node, event.path)
        params.context.set('sources', { ...params.context.get('sources'), [key]: event.source })
        params.context.set('inputs', Object.fromEntries(Object.entries(params.context.get('inputs')).filter(([name]) => !name.startsWith(`${key}#`))))
        editCondition(params, event.path, condition => changeFilterOperand(condition, undefined))
      },
      // 开关忽略大小写：关掉时直接去掉这个字段，而不是写成 false
      setIgnoreCase: (params) => {
        const event = params.event.current()
        if (event.type !== 'IGNORE_CASE.SET')
          return
        editCondition(params, event.path, (condition) => {
          // 打开：已经是 true 就不改
          if (event.value)
            return condition.ignoreCase ? condition : { ...condition, ignoreCase: true }
          // 关闭：本来就没有这个字段就不改
          if (!('ignoreCase' in condition))
            return condition
          const { ignoreCase: _drop, ...rest } = condition
          return rest as FilterCondition
        })
      },
      clearFocus: ({ context }) => context.set('focus', null),
    },
  },
})
