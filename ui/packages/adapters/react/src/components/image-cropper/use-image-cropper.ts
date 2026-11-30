/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { ImageCropperApi, ImageCropperSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectImageCropper, imageCropperMachine } from '@xihan-ui/headless'
import { useCallback, useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface ImageCropperContext {
  service: Service<ImageCropperSchema>
  api: ImageCropperApi
  /** 视口节点，状态机在指针事件中读取它的矩形。 */
  viewportRef: RefObject<HTMLElement | null>
  /** 源图节点，出图时从它取像素。 */
  imageRef: RefObject<HTMLImageElement | null>
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
}

// 不建 scope：connect 不派生任何 id
export function useImageCropper(props: ImageCropperSchema['props']): ImageCropperContext {
  const viewportRef = useRef<HTMLElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const rootRef = useRef<HTMLElement | null>(null)

  // 机器的挂载效应会立刻读 refs，交在 onCreate 里才赶得上；传 getter 而非节点，ref 在挂载后才有值
  const onCreate = useCallback((service: Service<ImageCropperSchema>) => {
    service.refs.set('getViewportEl', () => viewportRef.current)
    service.refs.set('getImageEl', () => imageRef.current)
  }, [])

  const service = useMachine(imageCropperMachine, () => props, { fieldset: useFieldsetDisabled, host: rootRef, onCreate })

  // 裁切矩形攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置裁切框留在原处
  useFormReset(service, rootRef)

  return { service, api: connectImageCropper(service, reactNormalize), viewportRef, imageRef, rootRef }
}
