/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ComputedRef, InjectionKey } from 'vue'
import type { FieldsetContext } from './use-fieldset'
import { inject, provide } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FieldsetContext>('xh-fieldset', '[xh] Fieldset 部件必须用在 XhFieldsetRoot 内')
const OUTER_DISABLED_KEY: InjectionKey<ComputedRef<boolean>> = Symbol.for('xh-fieldset-outer-disabled')

/** 字段集外面那一层的作用域禁用：legend 里的控件不吃本组的禁用，恢复成它。 */
export function provideFieldsetOuterDisabled(outer: ComputedRef<boolean>): void {
  provide(OUTER_DISABLED_KEY, outer)
}

/** 取外层作用域已带来的禁用状态；没有则为 undefined。 */
export function useFieldsetOuterDisabled(): ComputedRef<boolean> | undefined {
  return inject(OUTER_DISABLED_KEY, undefined)
}

export const provideFieldset = ctx.provide

export const useFieldsetContext = ctx.use
