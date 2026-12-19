/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PasswordInputApi, PasswordInputSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectPasswordInput, passwordInputMachine } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface PasswordInputContext {
  /**
   * 已渲染的 label 部件数量，由 XhPasswordInputLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  api: ComputedRef<PasswordInputApi>
}

/** 建密码框的机器：标题部件在场数记在 labelCount 里并同步给机器，返回响应式的 connect api。 */
export function usePasswordInput(
  props: PasswordInputSchema['props'],
  handlers: Pick<PasswordInputSchema['props'], 'onValueChange' | 'onRevealedChange'> = {},
): PasswordInputContext {
  // scope id 走 Vue 的 useId，保证同页多实例的 IDREF 不相撞
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const labelCount = ref(0)
  const service = useMachine(passwordInputMachine, () => ({ ...props, labelled: labelCount.value > 0, ...handlers }), scope)
  const api = computed(() => connectPasswordInput(service, vueNormalize))
  return { labelCount, api }
}
