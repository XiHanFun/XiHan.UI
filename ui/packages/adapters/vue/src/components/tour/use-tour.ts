/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { TourApi, TourSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import type { TitleDescriptionPresence } from '../../runtime/title-description'
import { createScope } from '@xihan-ui/core'
import { connectTour, resolveTourBoundary, tourMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useTitleDescriptionPresence } from '../../runtime/title-description'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface TourContext {
  service: Service<TourSchema>
  api: ComputedRef<TourApi>
  backdropRef: Ref<HTMLElement | null>
  spotlightRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  contentRef: Ref<HTMLElement | null>
  /** 当前是否应当可见：收起的一帧推迟到退场动画播完；遮罩、高亮框与定位层与它一起收起。 */
  visible: Ref<boolean>
  /** 作者是否要绘制遮罩。 */
  showBackdrop: () => boolean
  /** 浮层迁移到的位置：全局配置的容器 > 运行时的浮层落点 > body。 */
  portalTarget: ComputedRef<string | Element>
  /** 标题与说明在不在场，由 XhTourTitle / XhTourDescription 登记；只引用在场的部件。 */
  presence: TitleDescriptionPresence
}

/** 建引导的机器与上下文：起机器，登记模态层与三张视觉表面，再接退场闸门。 */
export function useTour(
  props: TourSchema['props'],
  notify: Pick<TourSchema['props'], 'onOpenChange' | 'onValueChange' | 'onComplete' | 'onSkip'> = {},
  container?: () => Element | null | undefined,
): TourContext {
  const backdropRef = ref<HTMLElement | null>(null)
  const spotlightRef = ref<HTMLElement | null>(null)
  const positionerRef = ref<HTMLElement | null>(null)
  const contentRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  // 四个回调由组件外壳（emit）或组合式调用方提供，随 props 一并喂给机器
  const presence = useTitleDescriptionPresence()
  const service = useMachine(tourMachine, () => ({ ...props, parts: presence.parts.value, ...notify }), scope)

  const api = computed(() => connectTour(service, vueNormalize))
  const { visible, portalTarget } = useOverlay({
    scope,
    idGenerator: idGen,
    service,
    layer: () => ({
      // 引导是模态的：遮罩盖住整页，焦点陷在浮层里
      kind: 'modal',
      node: () => contentRef.value,
      branches: () => [],
      isModal: () => true,
      // 遮罩登记为可点关闭的表面，是否真关由 closeOnInteractOutside 决定
      surfaces: () => [backdropRef.value].filter(Boolean) as Element[],
      // 写本层层号的节点：内容、定位层、遮罩，还有高亮框：它的暗幕与描边与遮罩同层，开在别的层里时也排在那一层之上
      visuals: () => [contentRef.value, positionerRef.value, backdropRef.value, spotlightRef.value].filter(Boolean) as Element[],
      // 限定在区域里时罩住那块区域：引导途中区域里新开的层（如抽屉）排在引导之下
      covers: () => resolveTourBoundary(scope, service.prop('boundary')),
    }),
    // 告诉机器怎么取定位层与气泡节点，并注入定位引擎
    refs: () => {
      // 定位引擎由适配器注入，机器只经端口驱动；锚点由机器按每步 target 自行解析
      service.refs.set('position', createDeferredPositionEngine())
      service.refs.set('getFloatingEl', () => positionerRef.value)
      service.refs.set('getContentEl', () => contentRef.value)
    },
    isOpen: () => api.value.open,
    contentRef,
    additionalExitRefs: [backdropRef, spotlightRef],
    container,
  })

  const showBackdrop = (): boolean => props.showBackdrop ?? true

  return { service, api, backdropRef, spotlightRef, positionerRef, contentRef, visible, showBackdrop, portalTarget, presence }
}
