/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SelectGroupProps, SelectItemProps } from '@xihan-ui/headless'
import type { SelectContext } from './use-select'
import { createContext, useContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SelectContext>('[xh] Select 部件必须用在 XhSelectRoot 内')
const groupCtx = createStrictContext<SelectGroupProps>('[xh] Select 分组标题必须用在 XhSelectGroup 内')
const itemCtx = createStrictContext<SelectItemProps<unknown>>('[xh] Select 条目子部件必须用在 XhSelectItem 内')
// 包一层：值本身可以是任何东西（含空串、0），缺席只认 undefined 这一个容器
const TagCtx = createContext<{ value: unknown } | undefined>(undefined)

export const SelectProvider = ctx.context
export const SelectGroupProvider = groupCtx.context
export const SelectItemProvider = itemCtx.context
export const SelectTagProvider = TagCtx

export const useSelectContext = ctx.use

export const useSelectGroupContext = groupCtx.use

export const useSelectItemContext = itemCtx.use

export function useSelectTagContext(): unknown {
  const tag = useContext(TagCtx)
  if (tag === undefined)
    throw new Error('[xh] XhSelectItemDeleteTrigger 要放在 XhSelectTag 里')
  return tag.value
}
