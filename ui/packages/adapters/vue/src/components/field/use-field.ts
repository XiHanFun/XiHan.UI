/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FieldApi, FieldProps, FieldRenderedParts } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectField } from '@xihan-ui/headless'
import { computed, onBeforeUnmount, onMounted, onUpdated, reactive, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { createVueIdGenerator } from '../../runtime/vue-id'

/** 字段里登记在场的部件名。 */
export type FieldPartName = keyof FieldRenderedParts

export interface FieldContext {
  api: ComputedRef<FieldApi>
  /** 已挂载的 label / description / error-text 各几个，由部件自行登记。 */
  partCounts: Record<FieldPartName, number>
  /** 交给字段里控件的禁用：不含原生 fieldset 带来的那份，控件同在那个 fieldset 里，各自认得出来。 */
  disabledForControls: () => boolean
}

// Field 无状态机，只用一份实例级 scope 派生 part id，props 变了由 computed 重算属性
/** fenced 是字段落没落在作者写的禁用原生 fieldset 里：落在里面时标题与说明随组内控件一起变淡。 */
export function useField(props: FieldProps, fenced?: Readonly<Ref<boolean>>): FieldContext {
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const partCounts = reactive<Record<FieldPartName, number>>({ label: 0, description: 0, errorText: 0, control: 0 })
  // 挂载前（含服务端直出）不知道部件在不在场，按在场处理；子部件先于根挂载，根挂载时登记已齐
  const mounted = ref(false)
  onMounted(() => {
    mounted.value = true
  })
  const parts = computed<FieldRenderedParts | undefined>(() => mounted.value
    ? { label: partCounts.label > 0, description: partCounts.description > 0, errorText: partCounts.errorText > 0, control: partCounts.control > 0 }
    : undefined)
  const api = computed(() => connectField({ ...props, disabled: fenced?.value || props.disabled, parts: parts.value }, scope, vueNormalize))
  return { api, partCounts, disabledForControls: () => !!props.disabled }
}

/**
 * 部件挂载期间登记在场，卸载时撤销；present 给出时每次渲染后现判（说明没有文字时不算在场）。
 * 控件的名字链与描述链只收登记在场的部件 id。
 */
export function useFieldPartPresence(ctx: FieldContext, part: FieldPartName, present: () => boolean = () => true): void {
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
