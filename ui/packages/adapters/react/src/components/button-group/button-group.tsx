/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { ButtonGroupProps } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react'
import { connectButtonGroup } from '@xihan-ui/headless'
import { Children, Fragment, isValidElement, useMemo, useRef } from 'react'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { mergeReactProps } from '../../runtime/merge-props'
import { reactNormalize } from '../../runtime/normalize-props'
import { ButtonGroupProvider } from './context'

export interface XhButtonGroupProps extends ComponentPropsWithRef<'div'> {
  /** 排布：horizontal / vertical，决定相邻两段在哪个轴上合并边缘。 */
  orientation?: 'horizontal' | 'vertical'
  variant?: ActionVariant
  tone?: Tone
  size?: Size
  /** 整组禁用：组内每一段随之禁用，段自身写了禁用的仍然禁用。 */
  disabled?: boolean
  /** 撑满行宽：整组占满可用宽度，每段等分剩余空间。 */
  fullWidth?: boolean
  /** 是否自动在相邻按钮之间插入分隔线，默认 true。 */
  split?: boolean
}

/** 把 children 摊平：展开 Fragment，去掉空值与布尔值，留下真正要渲染的各段。 */
function flattenChildren(children: ReactNode): ReactNode[] {
  const result: ReactNode[] = []
  // 逐个子节点判断是展开还是保留
  for (const child of Children.toArray(children)) {
    // Fragment：递归摊平里面的子节点并入结果
    if (isValidElement(child) && child.type === Fragment) {
      flattenChildren((child as ReactElement<{ children?: ReactNode }>).props.children).forEach(value => result.push(value))
      continue
    }
    // 空值与布尔值不渲染，其余原样保留
    if (child !== null && child !== undefined && typeof child !== 'boolean')
      result.push(child)
  }
  return result
}

/** 摊平子节点；split 开启时在相邻两段之间插一条分隔线（装饰性，对读屏隐藏）。 */
function renderChildren(children: ReactNode, api: ReturnType<typeof connectButtonGroup>): ReactNode[] {
  const nodes = flattenChildren(children)
  // 不分段显示：直接用摊平后的子节点
  if (!api.split)
    return nodes
  // 第一段前面不加；其余每段前插分隔线，线的方向与组的排列方向垂直
  return nodes.flatMap((node, index) => index === 0
    ? [node]
    : [
        <span
          key={`separator-${index}`}
          aria-hidden="true"
          data-xh-button-group-separator=""
          data-orientation={api.orientation === 'horizontal' ? 'vertical' : 'horizontal'}
          data-disabled={api.disabled ? '' : undefined}
        />,
        node,
      ])
}

/** 一组连排的按钮：组内每一段是作者放进 children 的按钮，直接作为直接子节点放置。 */
export function XhButtonGroup({
  orientation,
  variant,
  tone,
  size,
  disabled,
  fullWidth,
  split,
  children,
  ...rest
}: XhButtonGroupProps): ReactNode {
  // 没有状态机：作者写的禁用原生 <fieldset> 由这里认，组自己按禁用渲
  const hostRef = useRef<HTMLDivElement | null>(null)
  const fenced = useFieldsetDisabled(hostRef)
  const configured = withXhConfig('button-group', {
    orientation,
    variant,
    tone,
    size,
    disabled,
    fullWidth,
    split,
  } as ButtonGroupProps)
  // 落在禁用的原生 fieldset 里时组自己按禁用渲
  const api = connectButtonGroup(fenced ? { ...configured, disabled: true } : configured, reactNormalize)
  // 组内每一段收到的是真禁用；组的 variant / tone / size 走同一条路下发，段自己写了的优先。
  // 原生 fieldset 带来的那份不往下压：段同在那个 fieldset 里，各自认得出来，原生 disabled 交给浏览器
  const groupDisabled = !!configured.disabled
  const context = useMemo(
    () => ({ disabled: groupDisabled, variant: api.variant, tone: api.tone, size: api.size }),
    [groupDisabled, api.variant, api.tone, api.size],
  )
  return (
    <ButtonGroupProvider value={context}>
      <div {...mergeReactProps(api.getRootProps(), rest, { ref: hostRef })}>
        {renderChildren(children, api)}
      </div>
    </ButtonGroupProvider>
  )
}
