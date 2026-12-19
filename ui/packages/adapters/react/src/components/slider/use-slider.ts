/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { SliderApi, SliderSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectSlider, sliderMachine } from '@xihan-ui/headless'
import { useCallback, useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface SliderContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  api: SliderApi
  service: Service<SliderSchema>
  /** 轨道节点，状态机在指针事件中读取它的矩形。 */
  trackRef: RefObject<HTMLElement | null>
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 建立滑块机器，接上轨道节点的 getter 与表单重置，返回连接层 api 与各节点引用。 */
export function useSlider(props: SliderSchema['props']): SliderContext {
  const scope = useReactScope()
  const trackRef = useRef<HTMLElement | null>(null)
  const rootRef = useRef<HTMLElement | null>(null)

  // 机器的挂载效应会立刻读 refs，交在 onCreate 里才赶得上；传 getter 而非节点，ref 在挂载后才有值
  const onCreate = useCallback((service: Service<SliderSchema>) => {
    service.refs.set('getTrackEl', () => trackRef.current)
  }, [])

  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(sliderMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, host: rootRef, scope, onCreate })

  // 值攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置滑块停在原处
  useFormReset(service, rootRef)

  return { registerLabel, api: connectSlider(service, reactNormalize), service, trackRef, rootRef }
}
