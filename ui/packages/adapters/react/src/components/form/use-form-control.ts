/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FormControlState } from '@xihan-ui/headless'
import { disabledByFieldset, resolveFormControlState } from '@xihan-ui/headless'
import { useOptionalFieldContext } from '../field/context'
import { useOptionalFormContext, useOptionalFormField } from './context'

const CONTROL_KEYS: Array<keyof FormControlState> = ['disabled', 'readOnly', 'required', 'invalid']

/**
 * 只负责 React Context 接线；四轴优先级由 headless 的 resolveFormControlState 统一定义。
 * Field 是最近一层继承源；没有 Field 时，FormFieldGroup 才直接把 Form 状态下传给控件。
 */
export function useFormControlProps<T extends FormControlState>(props: T): T {
  const form = useOptionalFormContext()
  const handle = useOptionalFormField()
  const field = useOptionalFieldContext()

  const fieldState: FormControlState | undefined = field
    ? {
        disabled: field.disabledForControls,
        readOnly: field.api.readOnly,
        required: field.api.required,
        invalid: field.api.invalid,
      }
    : undefined
  const formState: FormControlState | undefined = form && handle
    ? {
        // 原生 fieldset 带来的那份不往下压：字段里的控件同在那个 fieldset 里，各自认得出来
        disabled: form.api.disabled && !disabledByFieldset(form.service.prop),
        readOnly: form.api.readOnly,
        required: form.api.isFieldRequired(handle.name),
        invalid: form.api.isFieldInvalid(handle.name),
      }
    : undefined

  const state = resolveFormControlState(props, fieldState, formState)
  const resolved = { ...props }
  // 只回写调用方本来支持的轴；例如 Slider 没有 required，不能因共享 resolver 擅自长出新 prop。
  for (const key of CONTROL_KEYS) {
    if (Object.hasOwn(props, key))
      Object.assign(resolved, { [key]: state[key] })
  }
  return resolved
}
