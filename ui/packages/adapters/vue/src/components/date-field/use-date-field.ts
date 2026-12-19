/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { DateFieldApi, DateFieldSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectDateField, dateFieldMachine } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface DateFieldContext {
  /**
   * 已渲染的 label 部件数量，由 XhDateFieldLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  api: ComputedRef<DateFieldApi>
}

/** 创建日期输入：建 scope、标题计数与机器，并生成 connect 接口。 */
export function useDateField(
  props: DateFieldSchema['props'],
  handlers: Pick<DateFieldSchema['props'], 'onValueChange'> = {},
): DateFieldContext {
  // scope id 走 Vue 的 useId，保证同页多实例的 IDREF 不相撞
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  // 标题部件的在场计数：大于 0 说明作者渲染了标题
  const labelCount = ref(0)
  const service = useMachine(dateFieldMachine, () => ({ ...props, labelled: labelCount.value > 0, ...handlers }), scope)
  const api = computed(() => connectDateField(service, vueNormalize))
  return { labelCount, api }
}
