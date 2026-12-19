/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { TagsInputApi, TagsInputBlurBehavior, TagsInputSchema, TagsInputTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { contains } from '@xihan-ui/core'
import { tagsInputStructure } from '@xihan-ui/headless'
import { useMemo, useRef } from 'react'
import { withXhConfig } from '../../config/config'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { TagsInputItemProvider, TagsInputProvider, useTagsInputContext, useTagsInputItemContext } from './context'
import { useTagsInput } from './use-tags-input'

type TagsInputProps = TagsInputSchema['props']

/** 服务端没有提交这一步，layout effect 替换为永不执行的 useEffect，避开 React 的警告。 */

function noop(): void {}

/** 计数部件函数式 children 的载荷：当前个数、上限与已达上限、越界两个标志。 */
export type TagsInputCountSlotProps = Pick<TagsInputApi, 'count' | 'maxTags' | 'atMax' | 'overflow'>

/** 函数式 children 的载荷：标签集合与输入文本、数量与越界标志、光标与编辑锚点，以及增删改与清空的动作。 */
export type TagsInputRootSlotProps = Pick<
  TagsInputApi,
  | 'value'
  | 'count'
  | 'inputValue'
  | 'empty'
  | 'atMax'
  | 'overflow'
  | 'highlightedValue'
  | 'editedValue'
  | 'canClear'
  | 'setValue'
  | 'addValue'
  | 'deleteValue'
  | 'clear'
  | 'setInputValue'
  | 'highlight'
  | 'edit'
>

export interface XhTagsInputRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  /** 标题。不给 children 时铺 label 部件。 */
  label?: ReactNode
  /** 不给 children 时标签文本的内容；未提供时就是标签的值。 */
  renderItem?: (value: string) => ReactNode
  value?: string[]
  defaultValue?: string[]
  inputValue?: string
  defaultInputValue?: string
  maxTags?: number
  allowOverflow?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  /** 清空能力，缺省开启；写 false 时不铺清空按钮，api.clear() 也不生效。 */
  clearable?: boolean
  showCount?: boolean
  /** 表单字段名；提供后隐藏输入才带 name 并参与提交。 */
  name?: string
  placeholder?: string
  /** 断词符，默认逗号；给一组即任何一个都断，拼隐藏输入用第一个。 */
  delimiter?: string | string[]
  /** 作者的准入判定：返回拒绝码即拒收，这一次提交整体不生效，拒收的进 onTagReject。 */
  validate?: TagsInputProps['validate']
  addOnPaste?: boolean
  /** 允许双击标签就地改写。 */
  editable?: boolean
  blurBehavior?: TagsInputBlurBehavior | null
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  translations?: Partial<TagsInputTranslations>
  onValueChange?: TagsInputProps['onValueChange']
  /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
  onClear?: () => void
  onInputValueChange?: TagsInputProps['onInputValueChange']
  onTagReject?: TagsInputProps['onTagReject']
  children?: SlotChildren<TagsInputRootSlotProps>
}

/** 标签输入框根部件：合并全局配置与表单控件属性后建机器，经上下文分发；写了 children 就交给作者（带上状态），否则铺标准结构。 */
export function XhTagsInputRoot({
  ariaLabel,
  label,
  renderItem,
  value,
  defaultValue,
  inputValue,
  defaultInputValue,
  maxTags,
  allowOverflow,
  disabled,
  readOnly,
  required,
  invalid,
  clearable,
  showCount,
  name,
  placeholder,
  delimiter,
  validate,
  addOnPaste,
  editable,
  blurBehavior,
  variant,
  tone,
  size,
  translations,
  onValueChange,
  onClear,
  onInputValueChange,
  onTagReject,
  children,
  ...rest
}: XhTagsInputRootProps): ReactNode {
  const ctx = useTagsInput(withXhConfig('tags-input', useFormControlProps({
    ariaLabel,
    value,
    defaultValue,
    inputValue,
    defaultInputValue,
    maxTags,
    allowOverflow,
    disabled,
    readOnly,
    required,
    invalid,
    clearable,
    showCount,
    name,
    placeholder,
    delimiter,
    validate,
    addOnPaste,
    editable,
    blurBehavior,
    variant,
    tone,
    size,
    translations,
    onValueChange,
    onClear,
    onInputValueChange,
    onTagReject,
  })) as TagsInputProps)
  const api = ctx.api
  return (
    <TagsInputProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {children != null
          ? renderSlot(children, {
              value: api.value,
              count: api.count,
              inputValue: api.inputValue,
              empty: api.empty,
              atMax: api.atMax,
              overflow: api.overflow,
              highlightedValue: api.highlightedValue,
              editedValue: api.editedValue,
              canClear: api.canClear,
              setValue: api.setValue,
              addValue: api.addValue,
              deleteValue: api.deleteValue,
              clear: api.clear,
              setInputValue: api.setInputValue,
              highlight: api.highlight,
              edit: api.edit,
            })
          : renderDefaultStructure(api, { label, editable, renderItem })}
      </div>
    </TagsInputProvider>
  )
}

XhTagsInputRoot.xhEvents = ['clear', 'value-change', 'input-value-change', 'tag-reject'] as const

export interface XhTagsInputLabelProps extends ComponentPropsWithRef<'label'> {}
/** 使用原生 label，getLabelProps 的 for 指向输入框。 */
export function XhTagsInputLabel({ children, ...rest }: XhTagsInputLabelProps): ReactNode {
  const ctx = useTagsInputContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return (
    <label {...mergeReactProps(ctx.api.getLabelProps(), rest)}>
      {children}
    </label>
  )
}

export interface XhTagsInputControlProps extends ComponentPropsWithRef<'div'> {}
/** 一排标签加一个输入框的容器，读屏把它视为一个整体。 */
export function XhTagsInputControl({ children, ...rest }: XhTagsInputControlProps): ReactNode {
  const ctx = useTagsInputContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getControlProps(),
        rest,
        { ref: (el: HTMLDivElement | null) => { ctx.controlRef.current = el } },
      )}
    >
      {children}
    </div>
  )
}

export interface XhTagsInputInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 真正的输入框：把字段的说明、校验与标签并进名字链。 */
export function XhTagsInputInput({ ...rest }: XhTagsInputInputProps): ReactNode {
  // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
  const fieldWiring = useFieldStateWiring()
  // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
  const fieldLabel = useFieldLabelWiring()
  const ctx = useTagsInputContext()
  return (
    <input
      {...mergeReactProps(
        fieldLabel({ ...fieldWiring, ...ctx.api.getInputProps() }),
        rest,
      )}
    />
  )
}

export interface XhTagsInputItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
}

/** 一个标签：预览与就地编辑框都挂在其中，依靠 hidden 互斥。 */
export function XhTagsInputItem({ value, children, ...rest }: XhTagsInputItemProps): ReactNode {
  const ctx = useTagsInputContext()
  const item = useMemo(() => ({ value }), [value])
  const itemEl = useRef<HTMLElement | null>(null)

  // 本标签持有焦点时，value 变更或节点离场都上报焦点离场以终止就地编辑会话。
  // 用 layout effect：节点从文档里摘掉之前它的清理就跑完了，此刻焦点还在里面
  const service = ctx.service
  // 本标签内部此刻是否持有焦点
  const holdsFocus = (): boolean => {
    // 机器还没启动或已停机：当作没有焦点
    if (service.getStatus() !== 'Started')
      return false
    const active = service.scope.getActiveElement()
    return !!itemEl.current && !!active && contains(itemEl.current, active)
  }
  const seen = useRef(value)
  useIsomorphicLayoutEffect(() => {
    // value 没变：不用上报
    if (seen.current === value)
      return
    seen.current = value
    // 标签的 value 变了且焦点还在里面：上报焦点离场，终止就地编辑会话
    if (holdsFocus())
      service.send({ type: 'ITEM.FOCUS_LOST' })
  })
  useIsomorphicLayoutEffect(() => () => {
    // 节点卸载时焦点还在里面：上报焦点离场，终止就地编辑会话
    if (holdsFocus())
      service.send({ type: 'ITEM.FOCUS_LOST' })
  }, [service])

  return (
    <TagsInputItemProvider value={item}>
      <div
        {...mergeReactProps(
          ctx.api.getItemProps(item),
          rest,
          { ref: (el: HTMLDivElement | null) => { itemEl.current = el } },
        )}
      >
        {children}
      </div>
    </TagsInputItemProvider>
  )
}

export interface XhTagsInputItemPreviewProps extends ComponentPropsWithRef<'span'> {}
/** 标签的预览：渲染为库内 tag 的 root（data-scope="tag"），就地编辑时由 tag 收起。 */
export function XhTagsInputItemPreview({ children, ...rest }: XhTagsInputItemPreviewProps): ReactNode {
  const ctx = useTagsInputContext()
  const item = useTagsInputItemContext()
  return (
    <span {...mergeReactProps(ctx.api.getItemPreviewProps(item), rest)}>
      {children}
    </span>
  )
}

export interface XhTagsInputItemTextProps extends ComponentPropsWithRef<'span'> {}
/** 标签文字：渲染为 tag 的 label，截断落在这一层。 */
export function XhTagsInputItemText({ children, ...rest }: XhTagsInputItemTextProps): ReactNode {
  const ctx = useTagsInputContext()
  const item = useTagsInputItemContext()
  return (
    <span {...mergeReactProps(ctx.api.getItemTextProps(item), rest)}>
      {children}
    </span>
  )
}

export interface XhTagsInputItemDeleteTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 删除按钮：渲染为所在标签那份 tag 的 close-trigger，不占 Tab 位；禁用与只读时保留位置、原生 disabled。 */
export function XhTagsInputItemDeleteTrigger({ children, ...rest }: XhTagsInputItemDeleteTriggerProps): ReactNode {
  const ctx = useTagsInputContext()
  const item = useTagsInputItemContext()
  return (
    <button {...mergeReactProps(ctx.api.getItemDeleteTriggerProps(item), rest)}>
      {children}
    </button>
  )
}

export interface XhTagsInputItemInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 就地编辑框：不编辑本标签时收起而不是卸载，与 item-preview 互斥。 */
export function XhTagsInputItemInput({ ...rest }: XhTagsInputItemInputProps): ReactNode {
  const ctx = useTagsInputContext()
  const item = useTagsInputItemContext()
  return (
    <input {...mergeReactProps(ctx.api.getItemInputProps(item), rest)} />
  )
}

export interface XhTagsInputClearTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 清空钮：接上清空属性，点按由 connect 处理。 */
export function XhTagsInputClearTrigger({ children, ...rest }: XhTagsInputClearTriggerProps): ReactNode {
  const ctx = useTagsInputContext()
  return (
    <button {...mergeReactProps(ctx.api.getClearTriggerProps(), rest)}>
      {children}
    </button>
  )
}

export interface XhTagsInputCountProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  children?: SlotChildren<TagsInputCountSlotProps>
}

/** 计数：未写内容时渲染「已用 / 上限」，未设上限时只渲染已用。 */
export function XhTagsInputCount({ children, ...rest }: XhTagsInputCountProps): ReactNode {
  const ctx = useTagsInputContext()
  const api = ctx.api
  const fallback = api.maxTags === undefined ? `${api.count}` : `${api.count} / ${api.maxTags}`
  const body = children == null
    ? fallback
    : renderSlot(children, { count: api.count, maxTags: api.maxTags, atMax: api.atMax, overflow: api.overflow })
  return (
    <span {...mergeReactProps(api.getCountProps(), rest)}>
      {body}
    </span>
  )
}

export interface XhTagsInputHiddenInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 整份标签集合的表单出口，按断词符拼接为一串。 */
export function XhTagsInputHiddenInput({ ...rest }: XhTagsInputHiddenInputProps): ReactNode {
  const ctx = useTagsInputContext()
  return (
    <input
      {...mergeReactProps(
        ctx.api.getHiddenInputProps(),
        // 值攥在机器里，这份影子输入没有自己的变更出口。React 要求带 value 的输入
        // 交出一个出口，否则在开发构建里逐帧告警；节点是 hidden，这个出口不会被调用
        { onChange: noop },
        rest,
      )}
    />
  )
}

/** 标准结构里各部件对应的组件；标签的常态部分、文本与删除钮委派给 tag，按「tag/部件名」找。 */
const TAGS_INPUT_PARTS = {
  'label': XhTagsInputLabel,
  'control': XhTagsInputControl,
  'item': XhTagsInputItem,
  'tag/item-preview': XhTagsInputItemPreview,
  'tag/item-text': XhTagsInputItemText,
  'tag/item-delete-trigger': XhTagsInputItemDeleteTrigger,
  'item-input': XhTagsInputItemInput,
  'input': XhTagsInputInput,
  'clear-trigger': XhTagsInputClearTrigger,
  'count': XhTagsInputCount,
  'hidden-input': XhTagsInputHiddenInput,
}

/**
 * 未写 children 时铺开的整套结构：照 headless 的 tagsInputStructure 渲，标签按当前值铺，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。文字以外的标题内容与标签文本交给对应部件。
 */
function renderDefaultStructure(api: TagsInputApi, content: { label?: ReactNode, editable?: boolean, renderItem?: (value: string) => ReactNode }): ReactNode[] {
  const { label, renderItem } = content
  const slotted: Readonly<Record<string, boolean>> = {
    label: label != null && typeof label !== 'string',
    item: renderItem != null,
  }
  const nodes = tagsInputStructure(api, {
    label: typeof label === 'string' ? label : undefined,
    editable: content.editable,
    slotted: name => slotted[name] === true,
  })
  return renderStructure(nodes, TAGS_INPUT_PARTS, (node) => {
    // 按槽位名取作者提供的内容：标题取 label，标签取 renderItem（没给就用标签本身的文字），其余不接管
    if (node.slot?.name === 'label')
      return label
    if (node.slot?.name === 'item')
      return renderItem?.(node.data as string) ?? (node.data as string)
    return undefined
  })
}
