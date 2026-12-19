/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PromptInputApi, PromptInputSchema } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectPromptInput, promptInputMachine } from '@xihan-ui/headless'
import { computed } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

type Props = PromptInputSchema['props']

export interface PromptInputNotifiers {
  onValueChange?: Props['onValueChange']
  onSubmit?: Props['onSubmit']
  onStop?: Props['onStop']
}

export interface PromptInputContext {
  api: ComputedRef<PromptInputApi>
}

/** 建立提示输入：创建机器，把回调并进机器属性，返回响应式的 api。 */
export function usePromptInput(props: Props, callbacks: PromptInputNotifiers = {}): PromptInputContext {
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  // 回调由组件外壳或调用方提供，随 props 一并传给机器；整台机器不碰 DOM，不需要 RuntimeConfig
  const service = useMachine(promptInputMachine, () => ({ ...props, ...callbacks }), scope)
  const api = computed(() => connectPromptInput(service, vueNormalize))
  return { api }
}
