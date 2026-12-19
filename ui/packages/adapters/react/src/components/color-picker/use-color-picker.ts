/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Layer, MachineSchema, Service } from '@xihan-ui/core'
import type { ColorPickerApi, ColorPickerSchema, ColorPickerServices, ColorSliderSchema, SliderSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import type { OverlayWiring } from '../../runtime/use-overlay'
import type { ColorSliderContext } from '../color-slider/use-color-slider'
import type { ColorSwatchPickerContext } from '../color-swatch-picker/use-color-swatch-picker'
import {
  colorPickerAlphaSliderProps,
  colorPickerHueSliderProps,
  colorPickerMachine,
  colorPickerRecentSwatchPickerProps,
  colorPickerSwatchPickerProps,
  colorSliderMachine,
  colorSliderSliderProps,
  colorSwatchPickerMachine,
  connectColorPicker,
  sliderMachine,
} from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { useCallback, useRef, useState } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'

export interface ColorPickerContext extends OverlayWiring {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  service: Service<ColorPickerSchema>
  api: ColorPickerApi
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
  /** 触发器，同时是浮层的定位锚点。 */
  triggerRef: RefObject<HTMLElement | null>
  /** 被定位的浮层壳。 */
  positionerRef: RefObject<HTMLElement | null>
  /** 浮层本体，退场动画从它上面探测。 */
  contentRef: RefObject<HTMLElement | null>
  /** 二维取色区，状态机在指针事件中读取它的矩形。 */
  areaRef: RefObject<HTMLElement | null>
  /** 取色区的拇指，展开时焦点先落在它上面。 */
  areaThumbRef: RefObject<HTMLElement | null>
  /**
   * 三个内嵌组件各自的上下文：挂载点部件把它们 provide 下去，
   * 作者在挂载点中放置的就是 XhColorSlider* / XhColorSwatchPicker* 普通部件。
   */
  hueSlider: ColorSliderContext
  alphaSlider: ColorSliderContext
  swatchPicker: ColorSwatchPickerContext
  /** 最近使用色那台色块选择器。 */
  recentSwatchPicker: ColorSwatchPickerContext
}

/** 建立取色器：主机器、两条颜色滑块与两组色板各一台机器，接上浮层与表单重置，并算出 connect 的 api。 */
export function useColorPicker(props: ColorPickerSchema['props']): ColorPickerContext {
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const positionerRef = useRef<HTMLElement | null>(null)
  const contentRef = useRef<HTMLElement | null>(null)
  const areaRef = useRef<HTMLElement | null>(null)
  const areaThumbRef = useRef<HTMLElement | null>(null)
  const serviceRef = useRef<Service<ColorPickerSchema> | null>(null)
  // 两条滑块各自的轨道节点，只在指针事件里读；挂载点没有自己的 rootRef，表单重置由取色器的根统一接
  const hueTrackRef = useRef<HTMLElement | null>(null)
  const alphaTrackRef = useRef<HTMLElement | null>(null)

  // 常驻形态恒为展开态：退场闸门从首帧起就是开着的
  const initialOpen = !!props.inline || ((props.open ?? props.defaultOpen) ?? false)

  const layer = useCallback((): Omit<Layer, 'id' | 'node' | 'surfaces'> => ({
    kind: 'popover',
    // 触发器记为本层分支，点它算层内交互；
    // 浮层壳一并记上：content 之外还浮着自绘滚动条，按住它拖动不该把浮层消解掉
    branches: () => [triggerRef.current, positionerRef.current].filter(Boolean) as Element[],
    isModal: () => false,
  }), [])

  const overlay = useOverlay({
    scope,
    idGenerator,
    initialOpen,
    // 展开是复合状态，state.get() 拿到的是叶子路径（open.idle 之类），一律用 matches 判
    isOpen: () => serviceRef.current?.state.matches('open') ?? false,
    layer,
    node: () => contentRef.current,
    // 机器建好后注入定位引擎与各节点的 getter：浮层、取色区与拇指的节点要到挂载后才有
    refs: (service: Service<MachineSchema>) => {
      // 定位引擎由适配器注入，机器只经端口驱动
      service.refs.set('position', createDeferredPositionEngine())
      service.refs.set('getAnchorEl', () => triggerRef.current)
      service.refs.set('getFloatingEl', () => positionerRef.current)
      service.refs.set('getContentEl', () => contentRef.current)
      // 传 getter 而非节点，ref 在挂载后才有值
      service.refs.set('getAreaEl', () => areaRef.current)
      service.refs.set('getAreaThumbEl', () => areaThumbRef.current)
    },
  })

  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(colorPickerMachine, () => ({ ...props, labelled }), {
    fieldset: useFieldsetDisabled,
    host: rootRef,
    scope,
    onCreate: overlay.onCreate as never,
  })
  serviceRef.current = service

  // 轨道的矩形归各条滑块内嵌的那台滑杆量；机器的挂载效应会立刻读 refs，交在 onCreate 里才赶得上
  const onHueCreate = useCallback((slider: Service<SliderSchema>) => {
    slider.refs.set('getTrackEl', () => hueTrackRef.current)
  }, [])
  const onAlphaCreate = useCallback((slider: Service<SliderSchema>) => {
    slider.refs.set('getTrackEl', () => alphaTrackRef.current)
  }, [])
  // 两条颜色滑块各自一台机器再各内嵌一台滑杆：值与工作色从取色器现读，取色器须先建立；
  // 几台共用一份 scope，part id 里带组件名区分，不会撞
  // 两条滑块同样可以放 label 部件：各自的登记数喂给各自的机器
  const [hueLabels, setHueLabels] = useState(0)
  const [alphaLabels, setAlphaLabels] = useState(0)
  const registerHueLabel = useCallback(() => {
    setHueLabels(n => n + 1)
    return () => setHueLabels(n => n - 1)
  }, [])
  const registerAlphaLabel = useCallback(() => {
    setAlphaLabels(n => n + 1)
    return () => setAlphaLabels(n => n - 1)
  }, [])
  const hueRoot = useMachine<ColorSliderSchema>(colorSliderMachine, () => ({ ...colorPickerHueSliderProps(service), labelled: hueLabels > 0 }), { scope, formField: false })
  const hueSliderMachine = useMachine(sliderMachine, () => colorSliderSliderProps(hueRoot), { scope, onCreate: onHueCreate, formField: false })
  const alphaRoot = useMachine<ColorSliderSchema>(colorSliderMachine, () => ({ ...colorPickerAlphaSliderProps(service), labelled: alphaLabels > 0 }), { scope, formField: false })
  const alphaSliderMachine = useMachine(sliderMachine, () => colorSliderSliderProps(alphaRoot), { scope, onCreate: onAlphaCreate, formField: false })
  // 内嵌的两组色板同样可以放 label 部件：各自的登记数喂给各自的机器，根的 aria-labelledby 才只指向真渲染了的标题。
  // 用状态而不是 ref：登记数要能把根重渲一次，connect 在渲染期求值
  const [swatchLabels, setSwatchLabels] = useState(0)
  const [recentSwatchLabels, setRecentSwatchLabels] = useState(0)
  const registerSwatchLabel = useCallback(() => {
    setSwatchLabels(n => n + 1)
    return () => setSwatchLabels(n => n - 1)
  }, [])
  const registerRecentSwatchLabel = useCallback(() => {
    setRecentSwatchLabels(n => n + 1)
    return () => setRecentSwatchLabels(n => n - 1)
  }, [])
  const swatchPickerService = useMachine(colorSwatchPickerMachine, () => ({ ...colorPickerSwatchPickerProps(service), labelled: swatchLabels > 0 }), { scope, formField: false })
  const recentSwatchPickerService = useMachine(colorSwatchPickerMachine, () => ({ ...colorPickerRecentSwatchPickerProps(service), labelled: recentSwatchLabels > 0 }), { scope, formField: false })
  const services: ColorPickerServices = {
    root: service,
    hueSlider: { root: hueRoot, slider: hueSliderMachine },
    alphaSlider: { root: alphaRoot, slider: alphaSliderMachine },
    swatchPicker: swatchPickerService,
    recentSwatchPicker: recentSwatchPickerService,
  }

  // 颜色攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置颜色不变
  useFormReset(service, rootRef)

  const api = connectColorPicker(services, reactNormalize)
  // 内嵌组件的 api 从取色器那份 api 上取：同一帧算好的同一份，不另连一次
  const hueSlider: ColorSliderContext = { api: api.hueSlider, service: hueRoot, trackRef: hueTrackRef, rootRef, registerLabel: registerHueLabel }
  const alphaSlider: ColorSliderContext = { api: api.alphaSlider, service: alphaRoot, trackRef: alphaTrackRef, rootRef, registerLabel: registerAlphaLabel }
  const swatchPicker: ColorSwatchPickerContext = { api: api.swatchPicker, service: swatchPickerService, rootRef, registerLabel: registerSwatchLabel }
  const recentSwatchPicker: ColorSwatchPickerContext = { api: api.recentSwatchPicker, service: recentSwatchPickerService, rootRef, registerLabel: registerRecentSwatchLabel }

  return { registerLabel, ...overlay, service, api, rootRef, triggerRef, positionerRef, contentRef, areaRef, areaThumbRef, hueSlider, alphaSlider, swatchPicker, recentSwatchPicker }
}
