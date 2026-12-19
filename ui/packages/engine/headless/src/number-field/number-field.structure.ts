/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 数字输入框的标准结构：标题，盒里减号、输入框、加号。
// Vue / React 不写默认插槽时的缺省树、Web Components 不写部件（或只写 root）时元素生成的节点，都照这一份渲。

import type { StructureNode, StructureSlotted } from '../shared/structure/structure'
import type { numberFieldAnatomy } from './number-field.anatomy'

type NumberFieldPart = (typeof numberFieldAnatomy)['parts'][number]

/** 结构会产出的部件；root 由组件或元素自己给出，不在其列。 */
export const NUMBER_FIELD_STRUCTURE_PARTS = [
  'label',
  'control',
  'decrement-trigger',
  'input',
  'increment-trigger',
  'hidden-input',
] as const satisfies readonly NumberFieldPart[]

/** anatomy 里不进标准结构的部件：输入框前后的单位、货币符由作者手写结构时自己摆。 */
export const NUMBER_FIELD_STRUCTURE_OMITS = [
  'prefix',
  'suffix',
] as const satisfies readonly NumberFieldPart[]

type NumberFieldNode = StructureNode<(typeof NUMBER_FIELD_STRUCTURE_PARTS)[number]>

/** 结构里要不要铺这几个可选部件。 */
export interface NumberFieldStructureOptions {
  /** 标题文字：给了就铺带这段文字的 label；label 插槽有内容时铺内容归作者的 label。 */
  label?: string
  /** 带不带表单出口：给了 formatOptions 与 name 才带（提交的是原值，不是失焦后显示的格式化文字），缺省不带。 */
  hiddenInput?: boolean
  /** 作者给了哪些插槽的内容：只有 label。 */
  slotted?: StructureSlotted
}

/** 数字输入框在 root 里的标准结构，次序是标题、盒、表单出口；盒里减号在前、加号在后，夹着输入框。 */
export function numberFieldStructure(options: NumberFieldStructureOptions = {}): NumberFieldNode[] {
  const nodes: NumberFieldNode[] = []
  // 标题的来源：作者给了 label 插槽用插槽，否则给了 label 文字就铺文字，都没有就不画标题
  if (options.slotted?.('label'))
    nodes.push({ key: 'label', tag: 'label', part: 'label', slot: { name: 'label' } })
  else if (options.label != null)
    nodes.push({ key: 'label', tag: 'label', part: 'label', text: options.label })
  nodes.push({
    key: 'control',
    tag: 'div',
    part: 'control',
    children: [
      { key: 'decrement-trigger', tag: 'button', part: 'decrement-trigger' },
      { key: 'input', tag: 'input', part: 'input' },
      { key: 'increment-trigger', tag: 'button', part: 'increment-trigger' },
    ],
  })
  // 给了格式化选项时才加表单出口，提交的是原值
  if (options.hiddenInput)
    nodes.push({ key: 'hidden-input', tag: 'input', part: 'hidden-input' })
  return nodes
}
