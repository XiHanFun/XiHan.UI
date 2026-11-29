/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FormContext } from './use-form'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FormContext>('xh-form', '[xh] Form 部件必须用在 XhFormRoot 内')

export const provideForm = ctx.provide

export const useFormContext = ctx.use

/** 表单外也能使用的部件（如 Field）从这里获取：不在表单内时为 null。 */
export const useOptionalFormContext = ctx.useOptional

// 字段组上下文住在 field-context：runtime/use-machine 要读它，而本文件经 FormContext 的类型连着 use-form，
// 从这里引会绕成 use-machine → context → use-form → use-machine 的环
export type { FormFieldHandle } from './field-context'
export { clearFormField, provideFormField, useOptionalFormField } from './field-context'
