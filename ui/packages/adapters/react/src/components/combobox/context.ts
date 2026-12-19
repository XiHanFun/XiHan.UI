/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ComboboxGroupProps, ComboboxItemProps } from '@xihan-ui/headless'
import type { ComboboxContext } from './use-combobox'
import { createContext, useContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ComboboxContext>('[xh] Combobox 部件必须用在 XhComboboxRoot 内')
const groupCtx = createStrictContext<ComboboxGroupProps>('[xh] Combobox 分组标题必须用在 XhComboboxGroup 内')
const itemCtx = createStrictContext<ComboboxItemProps<unknown>>('[xh] Combobox 候选子部件必须用在 XhComboboxItem 内')
// 包一层：值本身可以是任何东西（含空串、0），缺席只认 undefined 这一个容器
const TagCtx = createContext<{ value: unknown } | undefined>(undefined)

export const ComboboxProvider = ctx.context
export const ComboboxGroupProvider = groupCtx.context
export const ComboboxItemProvider = itemCtx.context
export const ComboboxTagProvider = TagCtx

export const useComboboxContext = ctx.use

export const useComboboxGroupContext = groupCtx.use

export const useComboboxItemContext = itemCtx.use

/** 取所在标签代表的选中值；只能在 XhComboboxTag 里用。 */
export function useComboboxTagContext(): unknown {
  const tag = useContext(TagCtx)
  // 不在标签里：删除钮无从知道要删哪个值，直接报错
  if (tag === undefined)
    throw new Error('[xh] XhComboboxItemDeleteTrigger 要放在 XhComboboxTag 里')
  return tag.value
}
