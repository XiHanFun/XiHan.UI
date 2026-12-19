/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { FormApi, FormPath, FormSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectForm, formMachine } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

type Props = FormSchema['props']

export interface FormNotifiers {
  onValuesChange?: Props['onValuesChange']
  onErrorsChange?: Props['onErrorsChange']
  onSubmit?: Props['onSubmit']
  onInvalid?: Props['onInvalid']
  onValidationError?: Props['onValidationError']
  onSubmitError?: Props['onSubmitError']
}

export interface FormContext {
  api: FormApi
  /** 状态机实例，供部件上报 DOM 侧的事实。 */
  service: Service<FormSchema>
  /** `<form>` 节点，字段容器的查询范围与落焦起点。 */
  rootRef: RefObject<HTMLElement | null>
  setFieldValue: (name: FormPath, value: unknown) => void
  setFieldError: (name: FormPath, message?: string) => void
  clearErrors: () => void
  submit: () => void
  /** 整表校验一次但不提交。 */
  validateAll: FormApi['validateAll']
  validateField: FormApi['validateField']
  validateFields: FormApi['validateFields']
  resetField: (name: FormPath) => void
  reset: () => void
}

/** 建表单机器与连接层，并把命令式入口摊平到返回值上。 */
export function useForm(props: Props, callbacks: FormNotifiers = {}): FormContext {
  const rootRef = useRef<HTMLElement | null>(null)
  const scope = useReactScope()

  const service = useMachine(formMachine, () => ({ ...props, ...callbacks }), {
    fieldset: useFieldsetDisabled,
    host: rootRef,
    scope,
    // 传 getter 而非节点，提交落焦与跳字段时由机器现取。
    // 写在 onCreate 里：机器的挂载效应比组件自己的效应先跑，晚一步交出去就读不到
    onCreate: (svc: Service<FormSchema>) => {
      svc.refs.set('getRootEl', () => rootRef.current)
    },
  })

  const api = connectForm(service, reactNormalize)
  // 五个命令在顶层摊平，可解构后随时调用且不读取值表
  return {
    api,
    service,
    rootRef,
    setFieldValue: (name, value) => api.setFieldValue(name, value),
    setFieldError: (name, message) => api.setFieldError(name, message),
    clearErrors: () => api.clearErrors(),
    submit: () => api.submit(),
    validateAll: () => api.validateAll(),
    validateField: name => api.validateField(name),
    validateFields: names => api.validateFields(names),
    resetField: name => api.resetField(name),
    reset: () => api.reset(),
  }
}
