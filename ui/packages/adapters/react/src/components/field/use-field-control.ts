/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import { fieldControlWiring, fieldGroupAttrs, fieldStateAttrs, withFieldDescription, withFieldLabel } from '@xihan-ui/headless'
import { useOptionalFieldContext } from './context'
import { wiringOnly } from './field'

const EMPTY: Record<string, unknown> = {}

/** 不在字段内时原样返回属性。 */
function identity(props: Record<string, unknown>): Record<string, unknown> {
  return props
}

/**
 * 在薄封装内部取字段的控件接线属性（id 与 aria-*），把它们绑定到真正可聚焦的节点上。
 *
 * 外层要写 `<XhFieldControl asChild={false}>`，否则属性会被合并两遍。
 * 不在字段内时返回空对象，封装仍可单独使用。
 */
export function useFieldControl(): Record<string, unknown> {
  const ctx = useOptionalFieldContext()
  // 不在字段内：没有接线可给
  if (!ctx)
    return EMPTY
  return wiringOnly(ctx.api.getControlProps())
}

/** 字段的说明、校验与只读状态，供薄封装补到自己的可聚焦节点上。 */
export function useFieldStateWiring(): Record<string, unknown> {
  const ctx = useOptionalFieldContext()
  // 不在字段内：没有接线可给
  if (!ctx)
    return EMPTY
  return fieldStateAttrs(fieldControlWiring(ctx.api))
}

/**
 * 组类控件（单选组、复选框组、滑块、评分、分格输入……）只取字段的描述链。
 *
 * 焦点宿主是组根、拇指或格子，名字由 useFieldLabelWiring 并入；校验、必填与只读由组件按字段状态
 * 自己投影（role=group 不接受 aria-invalid / aria-required，组件的 connect 也只在支持它们的角色上发）。
 */
export function useFieldGroupWiring(): Record<string, unknown> {
  const ctx = useOptionalFieldContext()
  // 不在字段内：没有接线可给
  if (!ctx)
    return EMPTY
  return fieldGroupAttrs(fieldControlWiring(ctx.api))
}

/**
 * 把字段标签的 id 并入该份属性中的名字链。
 *
 * 复合控件的可聚焦部件自带 aria-labelledby，指向它自己的 label 部件；放入字段时
 * 作者使用的是字段的标签、组件的 label 部件并未渲染，该引用于是指向一个不存在的
 * 节点。字段的标签排在最前，控件自己的部分跟在后面，两边都可朗读。
 *
 * 描述链在这里一并拼好：调用处的写法是把字段接线与部件属性先后展开，部件属性只要带着
 * aria-describedby 这个键（值是 undefined 也算，如 FormatInput 没有解析错误时的组根），
 * 就把字段给的那条盖掉，字段的说明与错误文案读屏念不到。字段的排在前面，部件自己的跟在后面，
 * 重复的只留一份；与 Web Components 基类的合并同一条规则。
 */
export function useFieldLabelWiring(): (props: Record<string, unknown>) => Record<string, unknown> {
  const ctx = useOptionalFieldContext()
  // 不在字段内：属性原样返回
  if (!ctx)
    return identity
  const { labelId, describedBy } = fieldControlWiring(ctx.api)
  return props => withFieldLabel(withFieldDescription(props, describedBy), labelId)
}
