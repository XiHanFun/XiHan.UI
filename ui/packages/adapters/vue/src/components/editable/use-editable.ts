/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { EditableApi, EditableSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectEditable, editableMachine } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

type Props = EditableSchema['props']

export interface EditableNotifiers {
  onValueChange?: Props['onValueChange']
  onValueCommit?: Props['onValueCommit']
  onValueRevert?: Props['onValueRevert']
  onEditChange?: Props['onEditChange']
}

export interface EditableContext {
  /**
   * 已渲染的 label 部件数量，由 XhEditableLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  api: ComputedRef<EditableApi>
  /** 状态机实例，供部件上报 DOM 侧的事实。 */
  service: Service<EditableSchema>
  /** 输入框节点，进入编辑态后焦点移入它。 */
  inputRef: Ref<HTMLElement | null>
  /** 预览区节点，退出编辑态后焦点交还给它。 */
  previewRef: Ref<HTMLElement | null>
}

/** 建可编辑文本的机器：把输入框与预览区的取值器、标签在场数交给机器，回调随 props 一起传入。 */
export function useEditable(props: Props, callbacks: EditableNotifiers = {}): EditableContext {
  const inputRef = ref<HTMLElement | null>(null)
  const previewRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const labelCount = ref(0)
  useFieldsetDisabled()
  const service = useMachine(editableMachine, () => ({ ...props, labelled: labelCount.value > 0, ...callbacks }), scope)

  // 传 getter 而非节点，进出编辑态时由机器现取
  service.refs.set('getInputEl', () => inputRef.value)
  service.refs.set('getPreviewEl', () => previewRef.value)

  const api = computed(() => connectEditable(service, vueNormalize))
  return { labelCount, api, service, inputRef, previewRef }
}
