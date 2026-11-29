/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FieldContext } from './use-field'
import { createContext, useContext } from 'react'

const Ctx = createContext<FieldContext | undefined>(undefined)

export const FieldProvider = Ctx

/** 不在字段内时返回 undefined，薄封装仍可单独使用。 */
export function useOptionalFieldContext(): FieldContext | undefined {
  return useContext(Ctx)
}

export function useFieldContext(): FieldContext {
  const ctx = useContext(Ctx)
  if (!ctx)
    throw new Error('[xh] XhField 的部件要放在 XhFieldRoot 里')
  return ctx
}
