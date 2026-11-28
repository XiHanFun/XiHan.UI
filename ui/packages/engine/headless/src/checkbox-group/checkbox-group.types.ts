/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义 checkbox group 类型契约。

import type { MachineSchema, Orientation, PropTypes, Size, Tone } from '@xihan-ui/core'
import type { SelectionValueKey } from '../shared/collection/value-codec'

/**
 * 结构形态：list 是一列「方框 + 文案」的行（缺省）；card 是一组可点的描边卡，
 * 方框在卡的行首，文案与说明排在右侧，选中卡换选中面。与 Tabs 的 line / card / segment 同类，
 * 不是有框 / 无框的 ControlVariant。
 */
export type CheckboxGroupVariant = 'card' | 'list'

/** V 是选中值的类型，缺省 string；数字、对象都行，见 CheckboxGroupSchema 的 valueKey。 */
export interface CheckboxGroupValueChangeDetails<V = string> {
  value: V[]
}

/**
 * 全选态，用于驱动 indeterminate 的父复选框。
 * - checked       组内声明的条目全部选中
 * - indeterminate 选中了一部分（对应 aria-checked="mixed"）
 * - unchecked     没有选中任何条目
 */
export type CheckboxGroupCheckedState = 'checked' | 'unchecked' | 'indeterminate'

/** 条目数据。提供 collection 时，显示文本与禁用以它为准。 */
export interface CheckboxGroupNode<V = string> {
  value: V
  /** 展示文本；默认回退为值（不是字符串的值退回它的键）。 */
  label?: string
  /** 说明文字，写入 item-description 部件；未提供时本条不铺该部件。 */
  description?: string
  /** 条目禁用：仍可聚焦、仍占一个 Tab 停靠点，但不可修改，全选也跳过它。 */
  disabled?: boolean
}

/** 单个条目的元信息，由 collection 推导，不含选中态。 */
export interface CheckboxGroupNodeMeta<V = string> {
  value: V
  /** 值的键：字符串值即它本身，别的值是编出来的键。条目的 data-value 与随表单提交的都是它。 */
  key: string
  /** node.label，没写时退回值（不是字符串的值退回它的键），恒为字符串。 */
  label: string
  /** 未提供时为 null。 */
  description: string | null
  disabled: boolean
}

/**
 * 条目声明的身份：值必须声明，禁用可由 collection 代为声明。
 * connect 不反查 DOM：它在 Vue 的 render 期求值，此时 DOM 尚不存在。
 */
export interface CheckboxGroupItemProps<V = string> {
  value: V
  /** 逐条覆盖禁用；未提供时从 collection 查询，两处都未声明即为不禁用。 */
  disabled?: boolean
}

/** 接了按压通道的两个部件：条目按 value 记，全选格整组只有一个、不带 value。 */
export type CheckboxGroupPressedPart = 'item' | 'select-all-trigger'

/**
 * V 是选中值的类型，缺省 string。机器与 DOM 只认字符串键：值进来时编成键（字符串原样，数字转字符串，
 * 对象按 valueKey），onValueChange 与 api 交出去时解回原值。
 */
export interface CheckboxGroupSchema<V = string> extends MachineSchema {
  props: {
    /**
     * 条目数据，显示文本与禁用的事实源。提供后条目部件只需声明 value。
     * 未提供时回到文本与禁用都写在条目部件上的方式。
     */
    collection?: CheckboxGroupNode<V>[]
    /**
     * 对象值怎样取键：字段名或取值函数。同一个选项每次都是新对象（接口刚取回来）时给它；
     * 不给时按对象身份认。值不是对象时用不着。键也是条目的 data-value 与随表单提交的值。
     */
    valueKey?: SelectionValueKey<V>
    /** 选中值集合。提供即受控：cell 直读 prop，写入只发 onValueChange 不落内部值。 */
    value?: V[]
    defaultValue?: V[]
    /** 组内全部条目的值，按书写顺序声明；未提供时 checkedState 退化为 unchecked / indeterminate 两态。 */
    itemValues?: V[]
    /**
     * 至少选几项，非负整数；选中数降到它时已选的条目改不动（aria-disabled）。
     * 只约束用户的点选与全选，不校验程序化写入与初值。
     */
    minSelected?: number
    /**
     * 至多选几项，非负整数；选中数到了它时未选的条目改不动（aria-disabled），全选只补到它为止。
     * 只约束用户的点选与全选，不校验程序化写入与初值。minSelected 大于 maxSelected 立即报错。
     */
    maxSelected?: number
    /** 整组禁用：每一项随之禁用，且隐藏输入不参与提交。 */
    disabled?: boolean
    /** 只读：仍可聚焦与朗读，但用户不可修改。 */
    readOnly?: boolean
    /** 校验失败标注，写入每个条目的 aria-invalid。 */
    invalid?: boolean
    /**
     * 必填：至少选一项。根与标题写 data-required（标题据此画星号）；一项都没选时每份表单影子带原生 required，
     * 拦下空表单的提交，选了任何一项就都撤掉。影子是 inert 的、不可聚焦，浏览器的校验气泡落不到它上面，
     * 提交照样被拦下，错误文案交给字段给出。组根是 role=group，不收 aria-required；
     * 条目的 aria-required 说的是「这一项必须勾上」，也不对，读屏经字段的描述链得知必填。
     */
    required?: boolean
    /** 表单字段名；提供后每个条目的隐藏输入才带 name，同名多值一并提交。 */
    name?: string
    /** 视觉排布，默认 vertical。只输出 data-orientation，不输出 aria-orientation。 */
    orientation?: Orientation
    /** 语气：brand / neutral / success / warning / danger / info，决定勾选方框使用哪族颜色。 */
    tone?: Tone
    /** 尺寸：sm / md / lg，决定方框与文字的几何档位。 */
    size?: Size
    /** 结构形态，默认 list；card 把每个条目画成一张可点的卡。 */
    variant?: CheckboxGroupVariant
    /**
     * 作者渲染了 label 部件时置真，由适配器统计而不是判断标题文字是否有值。
     * 为假时根不输出 aria-labelledby：指向未渲染的 id 会让组没有名字，作者写在根上的 aria-label 也会被它压住。
     */
    labelled?: boolean
    /**
     * 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上。
     * 放进字段（字段接线）或渲染了 label 部件时名字以它们为准，aria-labelledby 盖过它。
     */
    ariaLabel?: string
    /** value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 */
    onValueChange?: (details: CheckboxGroupValueChangeDetails<V>) => void
  }
  context: {
    /** 选中值。受控（value 提供）时 cell 直读 prop，写入只发 onValueChange 不修改内部值。 */
    value: string[]
    /** 按压通道：Space 或触屏按住的是条目还是全选格。 */
    pressedPart: CheckboxGroupPressedPart | null
    /** 按压通道：按住的条目 value；按住的是全选格时为 null。抬起、失焦或指针取消即清空，与选中互相独立。 */
    pressedValue: string | null
  }
  computed: Record<string, never>
  refs: Record<string, never>
  state: 'idle'
  event:
    | { type: 'VALUE.SET', value: string[] }
    | { type: 'ITEM.TOGGLE', value: string }
    /** values 是事件发生时查询到的可用条目值。 */
    | { type: 'ALL.TOGGLE', values: string[] }
    | { type: 'FORM.RESET' }
    /**
     * 条目或全选格被 Space 或触屏按住；条目带 value，全选格不带。
     * disabled 是条目自身的禁用事实，由 connect 判定后随事件带入；整组禁用与只读由守卫按 props 判。
     */
    | { type: 'PRESS.START', part: CheckboxGroupPressedPart, value?: string, disabled?: boolean }
    /** 按住的部件抬起、失焦或指针取消；只松开 part + value 对应的那一个。 */
    | { type: 'PRESS.END', part: CheckboxGroupPressedPart, value?: string }
  tag: never
  guard: 'editable' | 'canPress'
  action:
    | 'setValue'
    | 'toggleItem'
    | 'toggleAll'
    | 'resetToDefault'
    | 'startPress'
    | 'endPress'
    | 'releaseWhenInert'
  effect: never
}

/** V 是选中值的类型：value 与 collection 交出原值，收值的 getter 与动作也收原值。 */
export interface CheckboxGroupApi<T extends PropTypes = PropTypes, V = string> {
  value: V[]
  /** 由 collection 推导的条目元信息，按数据顺序排列；未提供 collection 时为空数组。 */
  collection: readonly CheckboxGroupNodeMeta<V>[]
  checkedState: CheckboxGroupCheckedState
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  required: boolean
  /** 选中数到了 maxSelected：未选的条目改不动。未设 maxSelected 时恒为 false。 */
  atMax: boolean
  /** 选中数降到 minSelected：已选的条目改不动。未设 minSelected（或为 0）时恒为 false。 */
  atMin: boolean
  isChecked: (value: V) => boolean
  /** 整体替换选中集合。程序化入口，不受 readOnly 拦截。 */
  setValue: (next: V[]) => void
  /** 切换某个值；整组禁用或只读时无效。 */
  toggleValue: (value: V) => void
  getRootProps: () => T['element']
  getLabelProps: () => T['element']
  getItemProps: (props: CheckboxGroupItemProps<V>) => T['element']
  getIndicatorProps: (props: CheckboxGroupItemProps<V>) => T['element']
  getItemTextProps: (props: CheckboxGroupItemProps<V>) => T['element']
  /** 条目的说明：文案下方一行次级文字，常用在 card 形态里。 */
  getItemDescriptionProps: (props: CheckboxGroupItemProps<V>) => T['element']
  /** 条目的表单影子：一份视觉隐藏的原生 checkbox，由条目内部渲染。 */
  getHiddenInputProps: (props: CheckboxGroupItemProps<V>) => T['input']
  /** 全选 / 半选的父复选框。必须写在 root 之内，它依靠祖先链找到本组。 */
  getSelectAllTriggerProps: () => T['element']
}

/** 读屏文案。本组件目前没有需要外露的文案，保留该位。 */
export interface CheckboxGroupTranslations {}
