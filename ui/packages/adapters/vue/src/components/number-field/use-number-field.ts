/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NumberFieldApi, NumberFieldSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { connectNumberField, numberFieldMachine } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface NumberFieldContext {
  /**
   * 已渲染的 label 部件数量，由 XhNumberFieldLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  api: ComputedRef<NumberFieldApi>
}

/** 建数字输入框的机器：标题部件在场数记在 labelCount 里并同步给机器，返回响应式的 connect api。 */
export function useNumberField(
  props: NumberFieldSchema['props'],
  onValueChange?: NumberFieldSchema['props']['onValueChange'],
): NumberFieldContext {
  const labelCount = ref(0)
  useFieldsetDisabled()
  const service = useMachine(numberFieldMachine, () => ({ ...props, labelled: labelCount.value > 0, onValueChange }))
  const api = computed(() => connectNumberField(service, vueNormalize))
  return { labelCount, api }
}
