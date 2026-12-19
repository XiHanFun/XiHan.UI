/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FieldsetApi, FieldsetProps, FieldsetRenderedParts } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectFieldset, fillXhConfigDefaults } from '@xihan-ui/headless'
import { computed, onBeforeUnmount, onMounted, onUpdated, reactive, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { createVueIdGenerator } from '../../runtime/vue-id'

/** 字段集里登记在场的部件名。 */
export type FieldsetPartName = keyof FieldsetRenderedParts

export interface FieldsetContext {
  api: ComputedRef<FieldsetApi>
  /** 已挂载的 description / error-text 各几个，由部件自行登记。 */
  partCounts: Record<FieldsetPartName, number>
}

// Fieldset 无状态机，只用一份实例级 scope 派生 part id，props 变了由 computed 重算属性
/**
 * fenced 是这个字段集落没落在作者写的禁用原生 fieldset 里：落在里面时自己这层按禁用渲，
 * 经配置合并记下禁用只因外层 fieldset，connect 就不在自己这层 <fieldset> 上另写 disabled（它已随外层停用）。
 */
export function useFieldset(props: FieldsetProps, fenced?: Readonly<Ref<boolean>>): FieldsetContext {
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const partCounts = reactive<Record<FieldsetPartName, number>>({ description: 0, errorText: 0 })
  // 挂载前（含服务端直出）不知道部件在不在场，按在场处理；子部件先于根挂载，根挂载时登记已齐
  const mounted = ref(false)
  onMounted(() => {
    mounted.value = true
  })
  const parts = computed<FieldsetRenderedParts | undefined>(() => mounted.value
    ? { description: partCounts.description > 0, errorText: partCounts.errorText > 0 }
    : undefined)
  const api = computed(() => connectFieldset({ ...fillXhConfigDefaults('fieldset', props, {}, undefined, fenced?.value), parts: parts.value }, scope, vueNormalize))
  return { api, partCounts }
}

/** 部件挂载期间登记在场，卸载时撤销；present 给出时每次渲染后现判（说明读不出一句话时不算在场）。 */
export function useFieldsetPartPresence(ctx: FieldsetContext, part: FieldsetPartName, present: () => boolean = () => true): void {
  let counted = false
  // 现在是否在场与已登记的状态不一致时，按差值增减该部件的计数
  const sync = (): void => {
    const next = present()
    // 在场状态没变：不用动
    if (next === counted)
      return
    ctx.partCounts[part] += next ? 1 : -1
    counted = next
  }
  onMounted(sync)
  onUpdated(sync)
  onBeforeUnmount(() => {
    // 卸载时还登记着：撤销
    if (counted)
      ctx.partCounts[part]--
    counted = false
  })
}
