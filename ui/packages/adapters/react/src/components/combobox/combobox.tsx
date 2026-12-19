/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, PropTypes, Size, Tone } from '@xihan-ui/core'
import type { CollectionVirtualizer, ComboboxApi, ComboboxFilter, ComboboxFilterMode, ComboboxInputBehavior, ComboboxInputEl, ComboboxInputHost, ComboboxNode, ComboboxNodeMeta, ComboboxSchema, ComboboxValueChangeDetails, SelectionValueKey } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { comboboxStructure } from '@xihan-ui/headless'
import { useEffect, useMemo } from 'react'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { renderSlot, slotIsPlainText, slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import {
  ComboboxGroupProvider,
  ComboboxItemProvider,
  ComboboxProvider,
  ComboboxTagProvider,
  useComboboxContext,
  useComboboxGroupContext,
  useComboboxItemContext,
  useComboboxTagContext,
} from './context'
import { useCombobox } from './use-combobox'

type ComboboxProps = ComboboxSchema['props']

/** 函数式 children 的载荷：展开状态、选中值、输入串、高亮候选、空态、多选的可见标签与折起的个数，以及修改它们的命令。V 是选中值的类型。 */
export type ComboboxRootSlotProps<V = string> = Pick<
  ComboboxApi<PropTypes, V>,
  'open' | 'value' | 'inputValue' | 'highlightedValue' | 'empty' | 'tags' | 'overflowCount' | 'overflowText' | 'isSelected' | 'setOpen' | 'setValue' | 'setInputValue' | 'clear' | 'deselect'
>

/** 根上自有的取值；defaultValue 与 dir 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue' | 'dir'>

/**
 * V 是选中值的类型，按 value / defaultValue / collection 推断，缺省 string：数字、对象都行，
 * 对象值给 valueKey。onValueChange、filter、children 与 renderItem 拿到的都是 V。
 */
export interface XhComboboxRootProps<V = string> extends RootElementProps {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  collection?: ComboboxNode<V>[]
  /** 对象值怎样取键：字段名或取值函数；同一个选项每次都是新对象时给它，不给按对象身份认。 */
  valueKey?: SelectionValueKey<V>
  virtualizer?: CollectionVirtualizer
  /** 第一次展开时才挂载 content 里的候选，默认 false。打开前的选中文字按 collection 算，没给时退回值本身。 */
  lazyMount?: boolean
  /** 收起动画播完后卸载 content 里的候选，默认 false；下次展开重新挂载。 */
  unmountOnExit?: boolean
  /** 标题文字。提供后不必再写 label 部件。 */
  label?: ReactNode
  /** 无匹配时的提示语。提供后不必再写 empty 部件。 */
  empty?: ReactNode
  value?: V | V[]
  defaultValue?: V | V[]
  inputValue?: string
  defaultInputValue?: string
  open?: boolean
  defaultOpen?: boolean
  /** 表单字段名；提供后 hidden-input 才带 name 并参与提交。 */
  name?: string
  /** 显式关联的原生表单 ID。 */
  form?: string
  multiple?: boolean
  /** 多选标签最多显示的数量，其余折进 +N；默认 3。 */
  maxTagCount?: number
  /** 多选下最多选几项：选满后没选中的候选按禁用处理、加不进去，已选的照旧可以去掉；只拦用户这一路的加选。小于 1 时不设上限，单选下不生效。 */
  maxSelected?: number
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  /** 必填：输入框报告 aria-required；没选值时表单的空值占位影子带原生 required。 */
  required?: boolean
  loading?: boolean
  loop?: boolean
  placeholder?: string
  /** 自动铺开时是否渲染清空按钮；手写部件模式不使用它，写了节点即可清空。 */
  clearable?: boolean
  translations?: ComboboxProps['translations']
  allowCustomValue?: boolean
  openOnClick?: boolean
  inputBehavior?: ComboboxInputBehavior
  /** 内置过滤：contains / startsWith 或自定义函数；没给即不过滤，候选由调用方按 onInputValueChange 换。 */
  filter?: ComboboxFilterMode | ComboboxFilter<V>
  placement?: Placement
  offset?: number
  dir?: Direction
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  onValueChange?: (details: ComboboxValueChangeDetails<V>) => void
  /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
  onClear?: () => void
  onInputValueChange?: ComboboxProps['onInputValueChange']
  onOpenChange?: ComboboxProps['onOpenChange']
  /** 浮层里的列表滚到末端时请求下一页：只在跨进末端那一下派发；在途、禁用时不派发，没有下一页时不给它。 */
  onLoadMore?: () => void
  /** 每个候选的自定义内容；未提供时使用 collection 中的 label。 */
  renderItem?: (node: ComboboxNodeMeta<V>) => ReactNode
  /** 只接管条目行首那一格；其余槽仍由数据铺。 */
  renderItemPrefix?: (node: ComboboxNodeMeta<V>) => ReactNode
  /** 只接管条目行尾那一格；其余槽仍由数据铺。 */
  renderItemSuffix?: (node: ComboboxNodeMeta<V>) => ReactNode
  children?: SlotChildren<ComboboxRootSlotProps<V>>
}

/** 组合框根：把 props 交给 useCombobox 建机器，再按有没有 children 决定渲染作者摆的结构，还是照数据铺默认结构。 */
export function XhComboboxRoot<V = string>({
  ariaLabel,
  collection,
  virtualizer,
  lazyMount,
  unmountOnExit,
  label,
  empty,
  value,
  defaultValue,
  inputValue,
  defaultInputValue,
  open,
  defaultOpen,
  name,
  form,
  multiple,
  maxTagCount,
  maxSelected,
  disabled,
  readOnly,
  invalid,
  required,
  loading,
  loop,
  placeholder,
  clearable,
  translations,
  allowCustomValue,
  openOnClick,
  inputBehavior,
  filter,
  placement,
  offset,
  dir,
  variant,
  tone,
  size,
  onValueChange,
  onClear,
  onInputValueChange,
  onOpenChange,
  onLoadMore,
  renderItem,
  renderItemPrefix,
  renderItemSuffix,
  children,
  ...rest
}: XhComboboxRootProps<V>): ReactNode {
  const ctx = useCombobox(withXhConfig('combobox', useFormControlProps({
    ariaLabel,
    collection,
    virtualizer,
    lazyMount,
    unmountOnExit,
    value,
    defaultValue,
    inputValue,
    defaultInputValue,
    open,
    defaultOpen,
    name,
    form,
    multiple,
    maxTagCount,
    maxSelected,
    disabled,
    readOnly,
    invalid,
    required,
    loading,
    loop,
    placeholder,
    clearable,
    translations,
    allowCustomValue,
    openOnClick,
    inputBehavior,
    filter,
    placement,
    offset,
    dir,
    variant,
    tone,
    size,
    onValueChange,
    onClear,
    onInputValueChange,
    onOpenChange,
    onLoadMore,
  })) as ComboboxProps)
  const api = ctx.api

  // 首帧结算一次候选条数供空态节点判断，之后的增删由候选自己上报
  const { syncItems } = ctx
  useEffect(syncItems)

  // 作者写了 children 就交出根插槽数据让他自己摆；没写就按数据铺默认结构
  const body = children != null
    ? renderSlot(children, {
        open: api.open,
        value: api.value,
        inputValue: api.inputValue,
        highlightedValue: api.highlightedValue,
        empty: api.empty,
        tags: api.tags,
        overflowCount: api.overflowCount,
        overflowText: api.overflowText,
        isSelected: api.isSelected,
        setOpen: api.setOpen,
        setValue: api.setValue,
        setInputValue: api.setInputValue,
        clear: api.clear,
        deselect: api.deselect,
        // 值在 api 里已经解回原值，类型上按根组件推断出来的 V 交出去
      } as ComboboxRootSlotProps<V>)
    : renderDefaultStructure<V>(api, { label, empty, clearable, name, renderItem, renderItemPrefix, renderItemSuffix })

  // 根节点挂 root 属性并记下 ref，各部件经 Provider 取上下文
  return (
    <ComboboxProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {body}
      </div>
    </ComboboxProvider>
  )
}

XhComboboxRoot.xhEvents = ['clear', 'value-change', 'input-value-change', 'open-change', 'load-more'] as const

export interface XhComboboxLabelProps extends ComponentPropsWithRef<'label'> {}
/** 使用原生 label，connect 给出的 for 指向输入框。 */
export function XhComboboxLabel({ children, ...rest }: XhComboboxLabelProps): ReactNode {
  const ctx = useComboboxContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return <label {...mergeReactProps(ctx.api.getLabelProps(), rest)}>{children}</label>
}

export interface XhComboboxControlProps extends ComponentPropsWithRef<'div'> {}
/** 控件盒：输入框、清空按钮与展开按钮在其中并排，描边、底色与聚焦环都落在它上面。 */
export function XhComboboxControl({ children, ...rest }: XhComboboxControlProps): ReactNode {
  const ctx = useComboboxContext()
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

export interface XhComboboxTagListProps extends ComponentPropsWithRef<'span'> {}
/** 标签行：盒里、输入框之前，可见标签与 +N 标签在其中并排；单选或无选中时连接层写 hidden。 */
export function XhComboboxTagList({ children, ...rest }: XhComboboxTagListProps): ReactNode {
  const ctx = useComboboxContext()
  return <span {...mergeReactProps(ctx.api.getTagListProps(), rest)}>{children}</span>
}

export interface XhComboboxTagLabelProps extends ComponentPropsWithRef<'span'> {}
/** 标签文字所在的块（tag 的 label）：截断规则挂在这一层。 */
export function XhComboboxTagLabel({ children, ...rest }: XhComboboxTagLabelProps): ReactNode {
  const ctx = useComboboxContext()
  return <span {...mergeReactProps(ctx.api.getTagLabelProps(), rest)}>{children}</span>
}

/**
 * 标签内容：只有文字时替它包一层 label：截断规则挂在 label 上，直接展开在 root 上的文字过长会把
 * 删除按钮挤出；作者自己写了节点则原样放行。与 XhTagRoot 同一规则。
 * 库自身填入的文字（+N，没有折叠时是空串）恒包 label，三个适配器渲染出同一棵树。
 */
function tagChildren(children: ReactNode): ReactNode {
  return typeof children === 'string' || slotIsPlainText(children) ? <XhComboboxTagLabel>{children}</XhComboboxTagLabel> : children
}

export interface XhComboboxTagProps extends ComponentPropsWithRef<'span'> {
  /** 它代表哪个选中值，与根上的值同类型（标签插槽里的 tag.value 原样交回来）。 */
  value: unknown
}
/** 一个选中值一个标签，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从组合框传下，形态按盒的面派生；配合 XhComboboxItemDeleteTrigger 可删除。 */
export function XhComboboxTag({ value, children, ...rest }: XhComboboxTagProps): ReactNode {
  const ctx = useComboboxContext()
  return (
    <ComboboxTagProvider value={{ value }}>
      <span {...mergeReactProps(ctx.api.getTagProps({ value }), rest)}>{tagChildren(children)}</span>
    </ComboboxTagProvider>
  )
}

export interface XhComboboxOverflowTagProps extends ComponentPropsWithRef<'span'> {}
/** 折叠的标签合成的一个标签：同样是 tag 的 root；有内容时使用内容，否则显示 +N。没有折叠的标签时连接层写 hidden。 */
export function XhComboboxOverflowTag({ children, ...rest }: XhComboboxOverflowTagProps): ReactNode {
  const ctx = useComboboxContext()
  return (
    <span {...mergeReactProps(ctx.api.getOverflowTagProps(), rest)}>
      {tagChildren(children ?? ctx.api.overflowText)}
    </span>
  )
}

export interface XhComboboxItemDeleteTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 标签中的删除按钮：即所在标签那份 tag 的 close-trigger（data-scope="tag"），可及名使用 translations.deleteItem；点按移除所在标签的选中值，焦点留在输入框。 */
export function XhComboboxItemDeleteTrigger({ children, ...rest }: XhComboboxItemDeleteTriggerProps): ReactNode {
  const ctx = useComboboxContext()
  const value = useComboboxTagContext()
  return <button {...mergeReactProps(ctx.api.getItemDeleteTriggerProps({ value }), rest)}>{children}</button>
}

export interface XhComboboxInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue'> {
  /**
   * 输入框渲染为哪个标签，默认 input。
   * 写 textarea 即多行宿主：connect 随之撤销 type、role 与 aria-expanded。
   */
  as?: ComboboxInputHost
}
/** 输入框：自己渲染 input / textarea 宿主，并入字段的说明、校验与标签接线，ref 登记进上下文供定位与聚焦使用。 */
export function XhComboboxInput({ as = 'input', ...rest }: XhComboboxInputProps): ReactNode {
  const ctx = useComboboxContext()
  // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
  const fieldWiring = useFieldStateWiring()
  // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
  const fieldLabel = useFieldLabelWiring()
  const props = mergeReactProps(
    fieldLabel({ ...fieldWiring, ...ctx.api.getInputProps({ as }) }),
    rest,
    { ref: (el: ComboboxInputEl | null) => { ctx.inputRef.current = el } },
  )
  // 自己渲染宿主节点，label 的 for 指向它
  return as === 'textarea'
    ? <textarea {...props as ComponentPropsWithRef<'textarea'>} />
    : <input {...props as ComponentPropsWithRef<'input'>} />
}

export interface XhComboboxTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 展开按钮：合并 connect 给的触发器属性。 */
export function XhComboboxTrigger({ children, ...rest }: XhComboboxTriggerProps): ReactNode {
  const ctx = useComboboxContext()
  return <button {...mergeReactProps(ctx.api.getTriggerProps(), rest)}>{children}</button>
}

export interface XhComboboxClearTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 节点常驻，不可清空时依靠 hidden 隐藏。 */
export function XhComboboxClearTrigger({ children, ...rest }: XhComboboxClearTriggerProps): ReactNode {
  const ctx = useComboboxContext()
  return <button {...mergeReactProps(ctx.api.getClearTriggerProps(), rest)}>{children}</button>
}

export interface XhComboboxPositionerProps extends ComponentPropsWithRef<'div'> {
  /** 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 */
  container?: () => Element | null
}
/** 迁移到浮层落点：留在原地时，宿主祖先只要建立了层叠上下文就能遮住浮层。 */
export function XhComboboxPositioner({ children, container, ...rest }: XhComboboxPositionerProps): ReactNode {
  const ctx = useComboboxContext()
  // 候选列表的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner，条子走浮层 4px 档
  const bars = useOverlayScrollbars({ present: () => ctx.rendered, scrollable: () => ctx.contentRef.current, props: () => ({ size: 'sm' }) })
  return (
    <XhPortal container={container ?? ctx.portalContainer} source={ctx.controlRef} present={ctx.rendered}>
      <div
        {...mergeReactProps(
          ctx.api.getPositionerProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.positionerRef.current = el } },
        )}
      >
        {children}
        {bars.render()}
      </div>
    </XhPortal>
  )
}

export interface XhComboboxContentProps extends ComponentPropsWithRef<'div'> {}
/** 候选列表容器：节点常驻、收起跟着退场闸门走；里面的候选挂不挂由 headless 按 lazyMount / unmountOnExit 判定。 */
export function XhComboboxContent({ children, ...rest }: XhComboboxContentProps): ReactNode {
  const ctx = useComboboxContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getContentProps(),
        rest,
        {
          // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
          // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
          hidden: !ctx.rendered || undefined,
          style: ctx.rendered ? undefined : { display: 'none' },
          ref: (el: HTMLDivElement | null) => { ctx.contentRef.current = el },
        },
      )}
    >
      {/* content 节点常驻；里面的候选挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处 */}
      {ctx.api.isContentMounted(ctx.rendered) ? children : null}
    </div>
  )
}

export interface XhComboboxGroupProps extends ComponentPropsWithRef<'div'> {
  value: string
}
/** 分组：把分组 value 经上下文交给组标题，属性取自 connect。 */
export function XhComboboxGroup({ value, children, ...rest }: XhComboboxGroupProps): ReactNode {
  const ctx = useComboboxContext()
  const group = useMemo(() => ({ value }), [value])
  return (
    <ComboboxGroupProvider value={group}>
      <div {...mergeReactProps(ctx.api.getGroupProps(group), rest)}>{children}</div>
    </ComboboxGroupProvider>
  )
}

export interface XhComboboxGroupLabelProps extends ComponentPropsWithRef<'span'> {}
/** 分组标题：分组身份取自所在分组的上下文。 */
export function XhComboboxGroupLabel({ children, ...rest }: XhComboboxGroupLabelProps): ReactNode {
  const ctx = useComboboxContext()
  const group = useComboboxGroupContext()
  return <span {...mergeReactProps(ctx.api.getGroupLabelProps(group), rest)}>{children}</span>
}

export interface XhComboboxItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  /** 条目代表的值，与根上的值同类型：字符串、数字或对象。 */
  value: unknown
  /** 默认交给 connect 查询 collection，写死 false 会覆盖数据中的禁用。 */
  disabled?: boolean
}
/** 候选条目：把 value / disabled 经上下文交给条目内部的部件，指针离开改接原生监听，并在进出与换值时上报候选集合。 */
export function XhComboboxItem({ value, disabled, children, ...rest }: XhComboboxItemProps): ReactNode {
  const ctx = useComboboxContext()
  const item = useMemo(() => ({ value, disabled }), [value, disabled])
  // 指针离开候选不冒泡，改装成原生监听器
  const bind = useNativeEvents(ctx.api.getItemProps(item), ['onPointerLeave'])

  // 候选的进出由条目自己上报，机器据此结算条数并摘掉悬空高亮；
  // 节点就地复用时数量不变但身份换了，跟着 value 再报一次
  const { syncItems } = ctx
  useEffect(() => {
    syncItems()
    return syncItems
  }, [syncItems, value])

  return (
    <ComboboxItemProvider value={item}>
      <div {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
        {children}
      </div>
    </ComboboxItemProvider>
  )
}

export interface XhComboboxItemTextProps extends ComponentPropsWithRef<'span'> {}
/** 条目文字：条目身份取自所在条目的上下文。 */
export function XhComboboxItemText({ children, ...rest }: XhComboboxItemTextProps): ReactNode {
  const ctx = useComboboxContext()
  const item = useComboboxItemContext()
  return <span {...mergeReactProps(ctx.api.getItemTextProps(item), rest)}>{children}</span>
}

/** 条目行首的作者内容（图标、色块、头像），对读屏隐藏。 */
export interface XhComboboxItemPrefixProps extends ComponentPropsWithRef<'span'> {}
/** 条目行首：条目身份取自所在条目的上下文。 */
export function XhComboboxItemPrefix({ children, ...rest }: XhComboboxItemPrefixProps): ReactNode {
  const ctx = useComboboxContext()
  const item = useComboboxItemContext()
  return <span {...mergeReactProps(ctx.api.getItemPrefixProps(item), rest)}>{children}</span>
}

/** 条目行尾的作者内容（计数、徽标）。 */
export interface XhComboboxItemSuffixProps extends ComponentPropsWithRef<'span'> {}
/** 条目行尾：条目身份取自所在条目的上下文。 */
export function XhComboboxItemSuffix({ children, ...rest }: XhComboboxItemSuffixProps): ReactNode {
  const ctx = useComboboxContext()
  const item = useComboboxItemContext()
  return <span {...mergeReactProps(ctx.api.getItemSuffixProps(item), rest)}>{children}</span>
}

/** 条目的第 2 行副文本，跨文字槽、走 muted 档。 */
export interface XhComboboxItemDescriptionProps extends ComponentPropsWithRef<'span'> {}
/** 条目副文本：条目身份取自所在条目的上下文。 */
export function XhComboboxItemDescription({ children, ...rest }: XhComboboxItemDescriptionProps): ReactNode {
  const ctx = useComboboxContext()
  const item = useComboboxItemContext()
  return <span {...mergeReactProps(ctx.api.getItemDescriptionProps(item), rest)}>{children}</span>
}

export interface XhComboboxItemIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 条目选中标记：条目身份取自所在条目的上下文。 */
export function XhComboboxItemIndicator({ children, ...rest }: XhComboboxItemIndicatorProps): ReactNode {
  const ctx = useComboboxContext()
  const item = useComboboxItemContext()
  return <span {...mergeReactProps(ctx.api.getItemIndicatorProps(item), rest)}>{children}</span>
}

export interface XhComboboxHiddenInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 表单出口，未写该部件即不参与表单提交。 */
export function XhComboboxHiddenInput({ ...rest }: XhComboboxHiddenInputProps): ReactNode {
  const ctx = useComboboxContext()
  // 必填且没选值：补一份空值占位，原生 required 才拦得住空表单
  const inputs: Array<{ value: string } | undefined> = ctx.api.value.length === 0 && ctx.api.required
    ? [undefined]
    // 表单提交的是键：字符串值即它本身，数字转成字符串，对象按 valueKey
    : ctx.api.valueKeys.map(value => ({ value }))
  return inputs.map(input => (
    <input
      key={input?.value ?? 'required'}
      {...mergeReactProps(
        ctx.api.getHiddenInputProps(input),
        // 值攥在机器里，这份影子输入没有自己的变更出口。React 要求带 value 的输入
        // 交出一个出口，否则在开发构建里逐帧告警；这个出口不会被调用
        { onChange: noop },
        rest,
      )}
    />
  ))
}

export interface XhComboboxEmptyProps extends ComponentPropsWithRef<'div'> {}
/** 放在 positioner 中作为 content 的兄弟节点，不进入 role=listbox。 */
export function XhComboboxEmpty({ children, ...rest }: XhComboboxEmptyProps): ReactNode {
  const ctx = useComboboxContext()
  return <div {...mergeReactProps(ctx.api.getEmptyProps(), rest)}>{children}</div>
}

export interface XhComboboxLoadingProps extends ComponentPropsWithRef<'div'> {}
/** 在途占位：与空态占位同一个位置，取数期间显示；没写内容时显示 translations.loading。 */
export function XhComboboxLoading({ children, ...rest }: XhComboboxLoadingProps): ReactNode {
  const ctx = useComboboxContext()
  return <div {...mergeReactProps(ctx.api.getLoadingProps(), rest)}>{slotPaints(children) ? children : ctx.api.translations.loading}</div>
}

/** 空函数：给没有变更出口的受控影子输入占位。 */
function noop(): void {}

/** 标准结构里各部件对应的组件；标签、标签文字、删除钮与 +N 委派给 tag，按「tag/部件名」找。 */
const COMBOBOX_PARTS = {
  'label': XhComboboxLabel,
  'control': XhComboboxControl,
  'tag-list': XhComboboxTagList,
  'tag/tag': XhComboboxTag,
  'tag/tag-label': XhComboboxTagLabel,
  'tag/item-delete-trigger': XhComboboxItemDeleteTrigger,
  'tag/overflow-tag': XhComboboxOverflowTag,
  'input': XhComboboxInput,
  'clear-trigger': XhComboboxClearTrigger,
  'trigger': XhComboboxTrigger,
  'positioner': XhComboboxPositioner,
  'content': XhComboboxContent,
  'item': XhComboboxItem,
  'item-prefix': XhComboboxItemPrefix,
  'item-text': XhComboboxItemText,
  'item-description': XhComboboxItemDescription,
  'item-suffix': XhComboboxItemSuffix,
  'item-indicator': XhComboboxItemIndicator,
  'empty': XhComboboxEmpty,
  'loading': XhComboboxLoading,
  'hidden-input': XhComboboxHiddenInput,
}

interface ComboboxStructureContent<V> {
  label?: ReactNode
  empty?: ReactNode
  clearable?: boolean
  /** 表单字段名：给了或必填时才铺表单影子。 */
  name?: string
  renderItem?: (node: ComboboxNodeMeta<V>) => ReactNode
  renderItemPrefix?: (node: ComboboxNodeMeta<V>) => ReactNode
  renderItemSuffix?: (node: ComboboxNodeMeta<V>) => ReactNode
}

/**
 * 未写 children 时铺开的整套结构，作者只提供数据：照 headless 的 comboboxStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。文字以外的标题与空态、条目文字与行首行尾由对应的值或渲染函数接管。
 * 候选取 api.collection：给了 filter 即筛过的那份，没给就是调用方传进来的当前候选。
 */
function renderDefaultStructure<V>(api: ComboboxApi<PropTypes, unknown>, content: ComboboxStructureContent<V>): ReactNode[] {
  const { label, empty, renderItem, renderItemPrefix, renderItemSuffix } = content
  const slotted: Readonly<Record<string, boolean>> = {
    'label': label != null && typeof label !== 'string',
    'empty': empty != null && typeof empty !== 'string',
    'item': renderItem != null,
    'item-prefix': renderItemPrefix != null,
    'item-suffix': renderItemSuffix != null,
  }
  const nodes = comboboxStructure(api, {
    label: typeof label === 'string' ? label : undefined,
    empty: typeof empty === 'string' ? empty : undefined,
    clearable: content.clearable,
    name: content.name,
    slotted: name => slotted[name] === true,
  })
  return renderStructure(nodes, COMBOBOX_PARTS, (node) => {
    const meta = node.data as ComboboxNodeMeta<V>
    // 按结构节点上的插槽名取作者的内容：标题、空态、条目文字、行首、行尾；条目文字没给渲染函数时回退成数据里的 label
    switch (node.slot?.name) {
      case 'label':
        return label
      case 'empty':
        return empty
      case 'item':
        return renderItem?.(meta) ?? meta.label
      case 'item-prefix':
        return renderItemPrefix?.(meta)
      case 'item-suffix':
        return renderItemSuffix?.(meta)
      default:
        return undefined
    }
  })
}
