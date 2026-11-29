/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ColorPickerContext } from './use-color-picker'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ColorPickerContext>('xh-color-picker', '[xh] ColorPicker 部件必须用在 XhColorPickerRoot 内')

export const provideColorPicker = ctx.provide

export const useColorPickerContext = ctx.use

/** 标签声明的值，供标签中的删除按钮复用同一份声明。 */
export interface ColorPickerTagContext {
  value: () => string
}

const tagCtx = createStrictContext<ColorPickerTagContext>('xh-color-picker-tag', '[xh] ColorPicker 标签子部件必须用在 XhColorPickerTag 内')

export const provideColorPickerTag = tagCtx.provide

export const useColorPickerTagContext = tagCtx.use
