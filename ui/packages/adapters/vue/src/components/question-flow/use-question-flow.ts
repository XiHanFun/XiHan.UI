/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { QuestionFlowApi, QuestionFlowSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectQuestionFlow, questionFlowMachine } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

type Props = QuestionFlowSchema['props']

export interface QuestionFlowNotifiers {
  onIndexChange?: Props['onIndexChange']
  onAnswersChange?: Props['onAnswersChange']
  onNotesChange?: Props['onNotesChange']
  onSkip?: Props['onSkip']
  onSubmit?: Props['onSubmit']
}

export interface QuestionFlowContext {
  api: ComputedRef<QuestionFlowApi>
  /** 题目轨道：测量当前题几何时的查询容器与参照系。 */
  trackRef: Ref<HTMLElement | null>
}

/** 建立答题机器，并把轨道节点的取值口交给机器去量测题高；返回响应式 api 与轨道 ref。 */
export function useQuestionFlow(props: Props, callbacks: QuestionFlowNotifiers = {}): QuestionFlowContext {
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const trackRef = ref<HTMLElement | null>(null)
  const service = useMachine(questionFlowMachine, () => ({ ...props, ...callbacks }), scope)

  // 量测在机器里跑，DOM 侧的取值口经 refs 交进去
  service.refs.set('getTrackEl', () => trackRef.value)

  const api = computed(() => connectQuestionFlow(service, vueNormalize))
  return { api, trackRef }
}
