/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// resolveLabelling：按 title/description 的渲染计数决定是否输出对应 id。

export interface LabellingInput {
  labelId?: string
  labelCount: number
  descriptionId?: string
  descriptionCount: number
  ariaLabel?: string
  ariaDescribedby?: string
}

export interface LabellingResult {
  'aria-labelledby'?: string
  'aria-label'?: string
  'aria-describedby'?: string
}

/** 算出标签与描述相关的 ARIA 属性：渲染了标题就用 aria-labelledby，否则退回 aria-label；描述合并渲染出的与显式给的。 */
export function resolveLabelling(input: LabellingInput): LabellingResult {
  const result: LabellingResult = {}

  // 标签：优先用渲染出来的 Title（labelledby），否则用显式 aria-label。
  if (input.labelCount > 0 && input.labelId)
    result['aria-labelledby'] = input.labelId
  else if (input.ariaLabel)
    result['aria-label'] = input.ariaLabel

  // 描述：合并渲染出来的 Description 与显式 aria-describedby。
  const describedby = [
    input.descriptionCount > 0 ? input.descriptionId : undefined,
    input.ariaDescribedby,
  ].filter(Boolean).join(' ')
  // 没有任何描述就不写这个属性
  if (describedby)
    result['aria-describedby'] = describedby

  return result
}
