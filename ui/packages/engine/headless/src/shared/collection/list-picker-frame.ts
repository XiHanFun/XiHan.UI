/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 下拉选择与组合框连接层的共同骨架：开合与表单态、候选元信息、多选上限、高亮锚点、按压通道、方向键落点与几个共用动作。
// 它只算值、只给动作，不产出任何 DOM 属性——属性字典由两个组件各自的 connect 写，
// 门禁按「哪份 connect 发了哪些属性」逐组件对账，属性得写在组件自己那份文件里。

import type { ControlVariant, ItemQuery, MachineSchema, NavIntent, Placement, PositionResult, PressHandlers, Service, Tone } from '@xihan-ui/core'
import type { CollectionVirtualizer } from '../../virtualizer/index'
import { createPressTracker, itemValue, navigateItems, queryItems } from '@xihan-ui/core'
import { overlayContentMounted } from '../disclosure/disclosure-mount'
import { resolveMaxSelected } from './max-selected'
import { assertCollectionVirtualizer, virtualCollectionTarget } from './virtual-collection'

/** collection 里的一条数据。两个组件的节点形状相同，值在进连接层之前已编成键。 */
export interface ListPickerNode {
  value: string
  label?: string
  disabled?: boolean
  tone?: Tone
  description?: string
}

/** collection 推出的条目元信息：显示文本、禁用、语气与第 2 行说明都在这里定案。 */
export interface ListPickerNodeMeta {
  value: string
  key: string
  label: string
  disabled: boolean
  tone: Tone | null
  description: string | null
}

/** 条目部件的入参：只报 value，禁用可以写在部件上。 */
export interface ListPickerItem {
  value: string
  disabled?: boolean
}

/**
 * 两台机器的公共 schema 下界：只钉住 props / context / refs 三片里骨架要读的那几项，
 * 事件、action 与状态由具体机器收窄——那几片是联合类型，收窄后反而不再是下界的子类型，
 * 所以这里只留 MachineSchema 的宽松默认。
 */
export interface ListPickerSchema extends MachineSchema {
  props: {
    collection?: ListPickerNode[]
    virtualizer?: CollectionVirtualizer
    multiple?: boolean
    maxSelected?: number
    disabled?: boolean
    readOnly?: boolean
    invalid?: boolean
    loading?: boolean
    loop?: boolean
    variant?: ControlVariant
    placement?: Placement
    lazyMount?: boolean
    unmountOnExit?: boolean
  }
  context: {
    opened: boolean
    position: PositionResult | null
    value: string[]
    highlightedValue: string | null
    pressedPart: string | null
    pressedValue: string | null
  }
  refs: {
    getContentEl: () => HTMLElement | null
  }
}

/** 按压通道能记下的部件名：条目与浮层里那几颗按钮，由各自的机器收窄。 */
export type ListPickerPressedPart<S extends ListPickerSchema> = NonNullable<S['context']['pressedPart']>

export interface ListPickerFrameOptions {
  /** 组件名，只用于虚拟列表接线出错时的报错文字。 */
  component: string
  /** 解剖名：分组标题的 id 由它派生。 */
  scopeName: string
  /** 条目查询：方向键在活 DOM 里按它找条目。 */
  itemQuery: ItemQuery
  /** 作者没给 placement、引擎也还没回填落点时的兜底。 */
  defaultPlacement: Placement
  /**
   * 此刻列出来的那些节点（组合框按输入筛过的候选）。不给即 collection 全部列出。
   * api.collection、位置与条数按它算；按值查文字与禁用始终用全集——已选项常常不在当下候选里。
   */
  visible?: readonly ListPickerNode[]
  /** 非虚拟列表的方向键落点：把高亮挪到这一条上，挪焦点还是只滚动由组件定。 */
  highlightEl: (el: HTMLElement | null) => void
  /** 虚拟列表的方向键落点已高亮之后，把第 index 条带进窗口。 */
  revealIndex: (virtualizer: CollectionVirtualizer, index: number) => void
}

/** 骨架对外露出的那一面：算好的值与动作，两个组件的 connect 据此写属性。 */
export interface ListPickerFrame<P extends string> {
  open: boolean
  /** 根、触发器与浮层各部件共用的开合状态词。 */
  stateAttr: 'open' | 'closed'
  value: string[]
  multiple: boolean
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  loading: boolean
  loop: boolean
  /** 只读与禁用都改不了选中值；两者另有的区别（能不能展开、能不能聚焦）由组件各自定。 */
  interactive: boolean
  variant: ControlVariant
  position: PositionResult | null
  placement: Placement
  /** 高亮锚点：方向键与确认键的起点；收起时为 null。 */
  highlighted: string | null
  /** 此刻列出来的条目元信息，与 visible（没给即全集）同序。 */
  collection: ListPickerNodeMeta[]
  /** 按值查元信息，查的是全集。 */
  metaOf: Map<string, ListPickerNodeMeta>
  /** 按值查它在 collection 里的位置，虚拟列表据此报 aria-posinset。 */
  indexOf: Map<string, number>
  virtualizer: CollectionVirtualizer | undefined
  maxSelected: number | null
  /** 多选已到上限：没选中的条目加不进去，已选的仍能点掉。 */
  blockedByLimit: (value: string) => boolean
  /** 这一条此刻按下去能不能改值：自身禁用，或选满后加不进去。 */
  itemDisabled: (item: ListPickerItem) => boolean
  /** 条目语气：只认 collection 里这一条自己写的那族色；没有就是 undefined，不撤作者写过的属性。 */
  itemTone: (item: ListPickerItem) => string | undefined
  pressedPart: P | null
  pressedValue: string | null
  /** 按压通道：给一个部件（条目再带 value 与自身禁用）合成一份跟踪器。 */
  press: (part: P, value?: string, disabled?: boolean) => PressHandlers
  /** 浮层 connect 的 isContentMounted：收适配器的退场闸门。 */
  isContentMounted: (present: boolean) => boolean
  /** 分组标题的 id：group 与 group-label 靠这一个值互相认领。 */
  groupLabelId: (group: string) => string
  /** 条目集合：只在事件那一刻读活 DOM，顺序即文档序。 */
  items: () => HTMLElement[]
  /** 高亮所在的那个条目节点，同样只在事件那一刻读。 */
  highlightedItem: () => HTMLElement | undefined
  /** 方向键落点：起点用当前高亮，禁用条目与选满后加不进去的自动跳过。 */
  highlightBy: (intent: NavIntent) => void
  setOpen: (next: boolean) => void
  clear: () => void
  deselect: (value: string) => void
}

/**
 * 列表型选择器（Select、Combobox）共用的连接层骨架：每次渲染调用一次。
 * 算出开合、选中值、条目元信息、多选上限与按压状态，
 * 并提供高亮移动与命令式的开合、清空、取消选中，返回 ListPickerFrame。
 */
export function createListPickerFrame<S extends ListPickerSchema>(
  service: Service<S>,
  options: ListPickerFrameOptions,
): ListPickerFrame<ListPickerPressedPart<S>> {
  const { state, prop, send, context, refs, scope } = service
  const open = state.get() === 'open'
  const stateAttr = open ? 'open' : 'closed'
  // 位置由引擎写进 context，这里只读结果，不量 DOM、不调引擎
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? options.defaultPlacement
  const multiple = !!prop('multiple')
  const value = context.get('value')
  const disabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const loading = !!prop('loading')
  const loop = prop('loop') ?? true
  // 只读与禁用都改不了选中值
  const interactive = !disabled && !readOnly
  // 形态默认落 outline：不写时 root 与 positioner 如实投影同一常量，皮肤不再依赖缺省档；标签的形态也从这个常量派
  const variant = prop('variant') ?? 'outline'
  const highlighted = context.get('highlightedValue') ?? null

  // collection 推出的条目元信息：显示文本与禁用都在这里定案，条目部件只报 value。
  // 按值查文字与禁用用全集；列出来的那份给了 visible 就按它取、与全集共用同一份元信息，没给即全部列出
  const nodes: readonly ListPickerNode[] | undefined = prop('collection')
  const toMeta = (node: ListPickerNode): ListPickerNodeMeta => ({
    value: node.value,
    key: node.value,
    label: node.label ?? node.value,
    disabled: !!node.disabled,
    tone: node.tone ?? null,
    description: node.description ?? null,
  })
  const metaOf = new Map((nodes ?? []).map(node => [node.value, toMeta(node)]))
  const collection: ListPickerNodeMeta[] = options.visible
    ? options.visible.map(node => metaOf.get(node.value) ?? toMeta(node))
    : (nodes ?? []).map(toMeta)
  const indexOf = new Map(collection.map((meta, index) => [meta.value, index]))
  const virtualizer: CollectionVirtualizer | undefined = prop('virtualizer')
  assertCollectionVirtualizer(options.component, virtualizer, collection.length, nodes != null)

  /** 条目自身的禁用：部件上写的优先，没写就回 collection 里查。 */
  const ownDisabled = (item: ListPickerItem): boolean =>
    item.disabled ?? metaOf.get(item.value)?.disabled ?? false

  const maxSelected = multiple ? resolveMaxSelected(prop('maxSelected')) : null
  /** 多选已到上限：没选中的条目加不进去，已选的仍能点掉。 */
  const full = maxSelected != null && value.length >= maxSelected
  const blockedByLimit = (v: string): boolean => full && !value.includes(v)

  /** 这一条此刻按下去能不能改值：自身禁用，或选满后加不进去。条目的禁用面、导航、点击与确认键都按它。 */
  const itemDisabled = (item: ListPickerItem): boolean => ownDisabled(item) || blockedByLimit(item.value)

  /**
   * 条目语气：只认 collection 里这一条自己写的那族色，根上的 tone 不下发。
   * 没有 collection 时返回 undefined，作者直接写在部件上的 data-tone 原样留着
   * （连接层发 undefined 表示「这一条我不给」，不撤作者写过的属性）。
   */
  const itemTone = (item: ListPickerItem): string | undefined =>
    metaOf.get(item.value)?.tone ?? undefined

  // 按压通道：真源是机器 context 里「正被按住的那一个」（条目按 value 记，按钮只记部件），各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 条目自身的禁用只有连接层知道（部件声明或 collection），随 PRESS.START 带给机器的 canPress 守卫
  const pressedPart = context.get('pressedPart') as ListPickerPressedPart<S> | null
  const pressedValue = context.get('pressedValue')
  const press = (part: ListPickerPressedPart<S>, value?: string, disabled?: boolean): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedPart') === part && context.get('pressedValue') === (value ?? null),
    onChange: down => send((down ? { type: 'PRESS.START', part, value, disabled } : { type: 'PRESS.END', part, value }) as S['event']),
  })

  /**
   * 条目集合只在事件那一刻读活 DOM，顺序即文档序。
   * 渲染期不得调用：那里 Vue 读到上一帧、WC 读到本帧。
   */
  const items = (): HTMLElement[] => queryItems(refs.get('getContentEl')(), options.itemQuery)

  /** 方向键落点：起点用当前高亮，终点用活 DOM 算（虚拟列表按完整数据序算），禁用条目自动跳过。 */
  const highlightBy = (intent: NavIntent): void => {
    // 虚拟列表：条目不全在 DOM 里，按完整数据序算落点
    if (virtualizer) {
      const target = virtualCollectionTarget(collection, highlighted, intent, {
        value: item => item.value,
        disabled: item => item.disabled || blockedByLimit(item.value),
        loop,
      })
      // 有可去的条目：发高亮事件，并让虚拟列表滚到那一项
      if (target) {
        send({ type: 'ITEM.HIGHLIGHT', value: target.value } as S['event'])
        options.revealIndex(virtualizer, target.index)
      }
      return
    }
    options.highlightEl(navigateItems(items(), highlighted, intent, { loop }))
  }

  return {
    open,
    stateAttr,
    value,
    multiple,
    disabled,
    readOnly,
    invalid,
    loading,
    loop,
    interactive,
    variant,
    position,
    placement,
    highlighted,
    collection,
    metaOf,
    indexOf,
    virtualizer,
    maxSelected,
    blockedByLimit,
    itemDisabled,
    itemTone,
    pressedPart,
    pressedValue,
    press,
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    groupLabelId: group => scope.partId(options.scopeName, `group-label:${group}`),
    items,
    highlightedItem: () => items().find(item => itemValue(item) === highlighted),
    highlightBy,
    // 命令式开合：与当前状态相同就不重复发事件；展开时焦点落到已选项
    setOpen: (next) => {
      if (next !== open)
        send((next ? { type: 'OPEN', focus: 'selected' } : { type: 'CLOSE' }) as S['event'])
    },
    clear: () => send({ type: 'VALUE.CLEAR' } as S['event']),
    deselect: v => send({ type: 'VALUE.SET', value: value.filter(x => x !== v) } as S['event']),
  }
}
