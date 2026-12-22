/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ReactElement, ReactNode } from 'react'
import { isEventHandlerKey, withoutRoleMarkers, withoutUndefined } from '@xihan-ui/core'
import { Children, cloneElement, Fragment, isValidElement } from 'react'
import { mergePartProps, mergeReactProps } from './merge-props'

/**
 * asChild：部件不再渲染自己的包裹元素，把应挂载的属性合并到作者提供的子节点上。
 *
 * 触发器类部件默认渲染 <button>，作者需要用自己的按钮作为触发器时，只能在 <button> 中再嵌套一个
 * <button>：那是非法嵌套，浏览器会拆开它，事件与焦点都不正确。asChild 是唯一的正确方式。
 */

/** 只忽略空白与空占位；片段展开后不得夹带会被丢弃的可见文本。 */
function attributable(children: ReactNode, scope: string): ReactElement[] {
  const out: ReactElement[] = []
  // 逐个看子节点：空白文本跳过；其他非元素（带文字的文本等）报错；Fragment 展开后递归；其余收进候选
  for (const node of Children.toArray(children)) {
    if (typeof node === 'string' && node.trim() === '')
      continue
    if (!isValidElement(node))
      throw new Error(`[xh] ${scope} asChild 需要恰好一个可挂载子节点，不能包含非空文本或其他不可挂载内容`)
    if (node.type === Fragment) {
      out.push(...attributable((node.props as { children?: ReactNode }).children, scope))
      continue
    }
    out.push(node)
  }
  return out
}

/** 子节点已带角色标记：组件节点的根由它自己渲染，元素节点检查是否写了 data-scope。 */
export function carriesOwnAnatomy(node: ReactElement): boolean {
  return typeof node.type !== 'string' || (node.props as Record<string, unknown>)['data-scope'] != null
}

export interface MergeIntoChildOptions {
  /**
   * 子节点是组件时缺省视作自带解剖，只落接线属性。路由链接这类只把属性转交给自己渲出元素的封装没有自己的解剖，
   * 置 true 让部件的解剖与家族标记照样落上去。
   */
  applyAnatomy?: boolean
}

/**
 * 把部件属性合并到作者的子节点上。
 *
 * @param children 作者给的内容
 * @param props 部件该挂的属性（含 ref）
 * @param scope 部件所属组件名，只用于诊断文案
 * @param options 解剖标记的落法
 * @returns 合并后的元素；子节点不合规时抛错
 */
export function mergeIntoChild(
  children: ReactNode,
  props: Record<string, unknown>,
  scope: string,
  options: MergeIntoChildOptions = {},
): ReactElement {
  const candidates = attributable(children, scope)
  // 必须恰好一个候选，多了少了都无法决定属性挂在谁身上
  if (candidates.length !== 1)
    throw new Error(`[xh] ${scope} asChild 需要恰好一个可挂载子节点，实际是 ${candidates.length} 个`)
  const child = candidates[0]!

  // 子节点自带解剖标记时不覆盖它，只落接线属性；否则整套属性都给它。
  // 挂载类随 data-scope 一起让位：作者写的类照合，部件那份的 xh-scope-* 不落到别人的根上
  const keepAnatomy = !!options.applyAnatomy || !carriesOwnAnatomy(child)
  // 部件给 undefined 只表示这一条不给：先去掉，免得盖掉子节点自己写的（如禁用按钮的 disabled 与 data-disabled）
  const own = withoutUndefined(keepAnatomy ? props : withoutRoleMarkers(props, 'className'))

  // 作者的那一份排在前：同名处理器串起来时作者先跑，部件后跑。传进来的 props 已经把
  // 写在部件上的那一份按同一个先后合过（mergePartProps），所以写在子节点上还是写在部件上，
  // 作者的处理器都在部件之前。普通值反过来由部件说了算：data-part 与各种 aria 接线是这个
  // 部件的身份，作者盖掉它就等于把角色拆了。
  //
  // ref 两边都要拿到节点：React 19 里 ref 是普通 prop，直接后盖前会让作者那一份收不到。
  const childProps = child.props as Record<string, unknown>
  const merged = mergeReactProps(childProps, own)
  const events = mergePartProps(own, childProps)
  // 事件处理器以 mergePartProps 的结果为准（作者在前、部件在后），其余键沿用上面那份
  for (const key of Object.keys(events)) {
    if (isEventHandlerKey(key))
      merged[key] = events[key]
  }
  return cloneElement(child, merged)
}

export interface AsChildProps {
  /** 借用作者的子节点作为本部件，不再渲染自己的包裹元素；子节点须恰好一个。 */
  asChild?: boolean
}

/**
 * 部件的渲染出口：开启 asChild 后必须提供合法子节点，否则抛错；未开启时使用默认元素。
 * 合并顺序与未开启 asChild 时一致，两条路径产出的属性相同。
 */
export function renderAsChild(
  asChild: boolean | undefined,
  children: ReactNode,
  props: Record<string, unknown>,
  scope: string,
  fallback: (props: Record<string, unknown>, children: ReactNode) => ReactElement,
  options?: MergeIntoChildOptions,
): ReactNode {
  // 开了 asChild：把属性合并到作者的子节点；否则用默认元素渲染
  if (asChild)
    return mergeIntoChild(children, props, scope, options)
  return fallback(props, children)
}
