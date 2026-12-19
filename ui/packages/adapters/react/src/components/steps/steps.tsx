/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { StepNode, StepsApi, StepsSchema, StepStatus, StepsTranslations, StepsVariant } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { stepsStructure } from '@xihan-ui/headless'
import { useEffect, useMemo, useRef } from 'react'
import { withXhConfig } from '../../config/config'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { renderSlot } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { machineHostRef } from '../../runtime/use-machine'
import { StepsItemProvider, StepsProvider, useStepsContext, useStepsItemContext } from './context'
import { useSteps } from './use-steps'

type StepsProps = StepsSchema['props']

/** 函数式 children 的载荷：当前步序、总步数、是否完成，以及跳步与前进后退的方法。 */
export type StepsRootSlotProps = Pick<
  StepsApi,
  'value' | 'count' | 'complete' | 'setValue' | 'goToNextStep' | 'goToPrevStep'
>

/** 根上自有的取值；defaultValue 与 dir 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue' | 'dir'>

export interface XhStepsRootProps extends RootElementProps {
  value?: number
  defaultValue?: number
  /** 总步数；默认时步序固定在 0，读屏侧也不报告共 n 步。 */
  count?: number
  collection?: StepNode[]
  /** 逐步覆盖状态：下标 → 状态。 */
  statuses?: Record<number, StepStatus>
  /** 逐步标注语气：下标 → 语气；被驳回的写 danger、需要留意的写 warning。 */
  tones?: Record<number, Tone>
  orientation?: Orientation
  /** 线性推进：尚未到达的步骤锁定，不可点击也不可跳过。 */
  linear?: boolean
  disabled?: boolean
  /** 只读展示：不可点、不可聚焦、不置灰，语义换成有序列表，trigger 渲染为 div。 */
  readOnly?: boolean
  loop?: boolean
  dir?: Direction
  translations?: Partial<StepsTranslations>
  tone?: Tone
  size?: Size
  /** 标记形态：number 序号圆点（缺省）/ dot 不盛内容的小圆点。 */
  variant?: StepsVariant
  /** 当前这一步自己的完成比例（0–100）：当前步的序号圆点外画一圈进度环。 */
  percent?: number
  onValueChange?: StepsProps['onValueChange']
  children?: SlotChildren<StepsRootSlotProps>
}

/** 步骤条根：把配置交给机器，没写 children 时照标准结构铺，写了就经载荷交出状态与前进 / 后退方法。 */
export function XhStepsRoot({
  value,
  defaultValue,
  count,
  collection,
  statuses,
  tones,
  orientation,
  linear,
  disabled,
  readOnly,
  loop,
  dir,
  translations,
  tone,
  size,
  variant,
  percent,
  onValueChange,
  children,
  ...rest
}: XhStepsRootProps): ReactNode {
  const ctx = useSteps(withXhConfig('steps', {
    value,
    defaultValue,
    count,
    collection,
    statuses,
    tones,
    orientation,
    linear,
    disabled,
    readOnly,
    loop,
    dir,
    translations,
    tone,
    size,
    variant,
    percent,
    onValueChange,
  }) as StepsProps)
  const api = ctx.api
  // 经 children 载荷交出状态与前进/后退方法，供步骤条外的按钮使用；没给 children 时照标准结构铺
  return (
    <StepsProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {children === undefined
          ? renderDefaultStructure(api)
          : renderSlot(children, {
              value: api.value,
              count: api.count,
              complete: api.complete,
              setValue: api.setValue,
              goToNextStep: api.goToNextStep,
              goToPrevStep: api.goToPrevStep,
            })}
      </div>
    </StepsProvider>
  )
}

XhStepsRoot.xhEvents = ['value-change'] as const

export interface XhStepsListProps extends ComponentPropsWithRef<'div'> {}
/** 列表：取 connect 的列表属性，onFocus 改装成原生监听后与作者属性合并渲染。 */
export function XhStepsList({ children, ...rest }: XhStepsListProps): ReactNode {
  const ctx = useStepsContext()
  // 容器的 onFocus 是 DOM 的 focus（不冒泡，只在容器自己得焦时接管）。React 的同名合成事件
  // 挂的是冒泡的 focusin，条目得焦也会把它叫起来，那一下会把焦点从条目抢回锚点上——
  // 装成原生监听器，到达路径才与另外两家一致。onFocusout 归到的 onBlur 本就是冒泡的 focusout，不动它
  const bind = useNativeEvents(ctx.api.getListProps(), ['onFocus'])
  return (
    <div {...mergeReactProps(bind.attrs, { ref: bind.ref }, rest)}>
      {children}
    </div>
  )
}

export interface XhStepsItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  /** 步骤下标，兼收字符串以支持模板属性字面量。 */
  value: number | string
  disabled?: boolean
}
/** 步骤项：按 value（步骤下标）与 disabled 生成项描述，经上下文交给内部部件，并渲染项容器。 */
export function XhStepsItem({ value, disabled, children, ...rest }: XhStepsItemProps): ReactNode {
  const ctx = useStepsContext()
  const item = useMemo(() => ({ index: Number(value), disabled }), [value, disabled])
  return (
    <StepsItemProvider value={item}>
      <div {...mergeReactProps(ctx.api.getItemProps(item), rest)}>
        {children}
      </div>
    </StepsItemProvider>
  )
}

export interface XhStepsTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 触发器：登记节点引用并随下标变化重报焦点步骤；只读时渲染 div，否则渲染 button。 */
export function XhStepsTrigger({ children, ...rest }: XhStepsTriggerProps): ReactNode {
  const ctx = useStepsContext()
  const item = useStepsItemContext()
  const itemEl = useRef<HTMLElement | null>(null)
  const previous = useRef(item.index)

  // 本节点持有焦点时，下标变更重报焦点步骤
  useEffect(() => {
    const prev = previous.current
    previous.current = item.index
    // 下标没变：不用重报
    if (prev === item.index)
      return
    const svc = ctx.service
    // 机器还没启动或已停止：不发事件
    if (svc.getStatus() !== 'Started')
      return
    // 只有本节点正持有焦点才重报：下标变了，焦点所在的步骤也跟着变
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      svc.send({ type: 'TRIGGER.FOCUS', step: item.index })
  }, [ctx.service, item.index])

  // 卸载时上报列表失焦：按「本节点当下正持有焦点」判定，不按下标比对
  useIsomorphicLayoutEffect(() => () => {
    const svc = ctx.service
    // 机器已停止：不发事件
    if (svc.getStatus() !== 'Started')
      return
    // 卸载时本节点还持有焦点：告诉机器列表失焦
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      svc.send({ type: 'LIST.BLUR' })
  }, [ctx.service])

  // 步骤自己的 onFocus 同样是不冒泡的 DOM focus：改装成原生监听器，与另外两家同一条到达路径
  const bind = useNativeEvents(ctx.api.getTriggerProps(item), ['onFocus'])

  const props = mergeReactProps(
    bind.attrs,
    { ref: bind.ref },
    rest,
    { ref: (el: HTMLElement | null) => { itemEl.current = el } },
  )
  // 只读展示的 trigger 只排版，不是按钮
  return ctx.api.readOnly ? <div {...props}>{children}</div> : <button {...props}>{children}</button>
}

export interface XhStepsIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 指示器：渲染步骤的圆点（序号、状态图标或进度环）部件，属性取自 connect。 */
export function XhStepsIndicator({ children, ...rest }: XhStepsIndicatorProps): ReactNode {
  const ctx = useStepsContext()
  const item = useStepsItemContext()
  return <span {...mergeReactProps(ctx.api.getIndicatorProps(item), rest)}>{children}</span>
}

export interface XhStepsTitleProps extends ComponentPropsWithRef<'span'> {}
/** 标题部件：取 connect 的标题属性渲染 span。 */
export function XhStepsTitle({ children, ...rest }: XhStepsTitleProps): ReactNode {
  const ctx = useStepsContext()
  const item = useStepsItemContext()
  return <span {...mergeReactProps(ctx.api.getTitleProps(item), rest)}>{children}</span>
}

export interface XhStepsDescriptionProps extends ComponentPropsWithRef<'span'> {}
/** 描述部件：取 connect 的描述属性渲染 span。 */
export function XhStepsDescription({ children, ...rest }: XhStepsDescriptionProps): ReactNode {
  const ctx = useStepsContext()
  const item = useStepsItemContext()
  return <span {...mergeReactProps(ctx.api.getDescriptionProps(item), rest)}>{children}</span>
}

export interface XhStepsSeparatorProps extends ComponentPropsWithRef<'div'> {}
/** 连接线写在 item 之内，身份从条目上下文取。 */
export function XhStepsSeparator({ children, ...rest }: XhStepsSeparatorProps): ReactNode {
  const ctx = useStepsContext()
  const item = useStepsItemContext()
  return <div {...mergeReactProps(ctx.api.getSeparatorProps(item), rest)}>{children}</div>
}

export interface XhStepsContentProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: number | string
}
/** 面板挂在 list 之外，自带 value 与 trigger 配对；value 等于 count 的面板即完成页。 */
export function XhStepsContent({ value, children, ...rest }: XhStepsContentProps): ReactNode {
  const ctx = useStepsContext()
  // 挂载期间登记在场：触发器的 aria-controls 只在有面板时才写
  const { registerContent } = ctx
  useIsomorphicLayoutEffect(() => registerContent(), [registerContent])
  return (
    <div
      {...mergeReactProps(
        ctx.api.getContentProps({ index: Number(value) }),
        rest,
      )}
    >
      {children}
    </div>
  )
}

/** 标准结构里各部件对应的组件。 */
const STEPS_PARTS = {
  list: XhStepsList,
  item: XhStepsItem,
  trigger: XhStepsTrigger,
  indicator: XhStepsIndicator,
  title: XhStepsTitle,
  description: XhStepsDescription,
  separator: XhStepsSeparator,
}

/**
 * 未给 children 时照 stepsStructure 铺开的整条步骤条，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 面板不在其中，要面板时手写结构。
 */
function renderDefaultStructure(api: StepsApi): ReactNode[] {
  return renderStructure(stepsStructure(api), STEPS_PARTS)
}
