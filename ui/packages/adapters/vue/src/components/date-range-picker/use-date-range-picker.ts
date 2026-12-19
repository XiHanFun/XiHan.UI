/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Layer, RuntimeConfig } from '@xihan-ui/core'
import type { CalendarRangePickerSchema, DateFieldSchema, DateRangePickerApi, DateRangePickerSchema, DateRangePickerServices } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createRuntimeConfig, createScope, isElement } from '@xihan-ui/core'
import {
  calendarRangePickerMachine,
  connectDateRangePicker,
  dateFieldMachine,
  dateRangePickerCalendarProps,
  dateRangePickerFieldEndProps,
  dateRangePickerFieldProps,
  dateRangePickerMachine,
} from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref, shallowRef, watch } from 'vue'
import { useXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlayExit } from '../../runtime/use-overlay-exit'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface DateRangePickerContext {
  /**
   * 已渲染的 label 部件数量，由 XhDateRangePickerLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  api: ComputedRef<DateRangePickerApi>
  /** 四台状态机的句柄，供部件上报 DOM 侧的事实。 */
  services: DateRangePickerServices
  controlRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  contentRef: Ref<HTMLElement | null>
  /** 当前是否应当渲染：退场动画播完之前仍为真。 */
  visible: Ref<boolean>
  gridRef: Ref<HTMLElement | null>
  /** 显式同 Document 目标优先，默认使用真实根所属运行时的 Portal。 */
  portalTarget: ComputedRef<string | Element>
}

type DateRangePickerHandlers = Pick<
  DateRangePickerSchema['props'],
  'onValueChange' | 'onOpenChange' | 'onFocusedValueChange' | 'onActiveViewChange' | 'onActiveIndexChange'
>

/** 已创建的 RuntimeConfig 永久归属首次根节点的 Document；动态 Scope 后续不能改写这份事实。 */
export function assertDateRangePickerRootDocument(expected: Document, node: Element): void {
  // 创建配置时冻结的 Document 与当前根节点不一致：运行期不允许换 Document
  if (node.ownerDocument !== expected)
    throw new Error('[xh] DateRangePicker 根节点不能在运行期切换 Document')
}

/** 显式 Portal 是同 realm 目标，不是 Scope 来源；字段存在时 null 与伪节点都属于配置错误。 */
export function resolveDateRangePickerPortalTarget(
  runtime: RuntimeConfig,
  resolver: (() => unknown) | undefined,
): Element | undefined {
  // 没配置显式落点：交给默认落点
  if (!resolver)
    return undefined
  const target = resolver()
  // 显式落点不是 Element：属于配置错误
  if (!isElement(target))
    throw new TypeError('[xh] DateRangePicker 的 portalContainer 必须返回 Element')
  // 显式落点与组件根不在同一 Document：不能跨 Document 搬运
  if (target.ownerDocument !== runtime.layerRegistry.ownerDocument)
    throw new Error('[xh] DateRangePicker 的 portalContainer 必须与组件根属于同一 Document')
  return target
}

/** 建好日期范围选择器的四台机器（编排机、日历、起点段位、终点段位），装配运行时配置、定位、退场闸门与 portal 落点，返回 api 与各节点引用。 */
function createDateRangePickerContext(
  props: DateRangePickerSchema['props'],
  handlers: DateRangePickerHandlers,
  rootRef?: Readonly<Ref<HTMLElement | null>>,
): DateRangePickerContext {
  const xhConfig = useXhConfig()
  const controlRef = ref<HTMLElement | null>(null)
  const positionerRef = ref<HTMLElement | null>(null)
  const contentRef = ref<HTMLElement | null>(null)
  const gridRef = ref<HTMLElement | null>(null)

  // 四台机器共用一份 scope，part id 里带组件名区分；两组段位不产出 id，同 scope 不会撞
  const idGen = createVueIdGenerator()
  const scope = rootRef ? createScope(() => rootRef.value, idGen) : createScope(null, idGen)

  // 三台内嵌机器的 props 都从编排机现读，编排机须先建立
  const labelCount = ref(0)
  const root = useMachine(dateRangePickerMachine, () => ({ ...props, labelled: labelCount.value > 0, ...handlers }), scope)
  const calendar = useMachine<CalendarRangePickerSchema>(calendarRangePickerMachine, () => dateRangePickerCalendarProps(root), scope)
  const field = useMachine<DateFieldSchema>(dateFieldMachine, () => dateRangePickerFieldProps(root), scope, { formField: false })
  // 终点那组段位：与起点那组同一台分段输入机器，各管区间的一端
  const fieldEnd = useMachine<DateFieldSchema>(dateFieldMachine, () => dateRangePickerFieldEndProps(root), scope, { formField: false })
  const services: DateRangePickerServices = { root, calendar, field, fieldEnd }

  // 服务端没有 DOM、也就没有退场：config 传 null 时闸门退化成「跟着展开态」
  const config = shallowRef<RuntimeConfig | null>(null)
  let runtimeDocument: Document | null = null

  // 浏览器里才装配运行时配置与定位端口；服务端没有 DOM，整段跳过
  if (typeof document !== 'undefined') {
    // 建运行时配置并登记浮层层，只建一次；已建过时只核对根节点没换 Document
    const installConfig = (node?: HTMLElement): void => {
      const current = config.value
      // 配置已建好：不重建，只核对根没有换 Document
      if (current) {
        // scope 读取的是动态 rootRef；这里必须与创建配置时冻结的 Document 比，不能拿新根和自己比。
        if (node)
          assertDateRangePickerRootDocument(runtimeDocument!, node)
        return
      }

      const next = createRuntimeConfig({ scope, idGenerator: idGen })
      // 只提供注册函数，入栈出栈由机器的 trackLayer 效应按展开态驱动
      const registerLayer = (): { layer: Layer, dispose: Cleanup } => next.layerRegistry.register({
        kind: 'popover',
        node: () => contentRef.value,
        // 整个输入行记为本层分支，点 trigger 或段位算层内交互；
        // 浮层壳一并记上：content 之外还浮着自绘滚动条，按住它拖动不该把浮层消解掉
        branches: () => [controlRef.value, positionerRef.value].filter(Boolean) as Element[],
        isModal: () => false,
        surfaces: () => [],
      })

      root.refs.set('config', next)
      root.refs.set('registerLayer', registerLayer)
      runtimeDocument = next.layerRegistry.ownerDocument
      config.value = next
    }

    if (rootRef) {
      // 元素 ref 在 mounted hooks 之前同步提交：先绑定真实 realm、再让四台 service 启动。
      watch(rootRef, (node) => {
        // 根节点挂上才装配；卸载（null）时不处理
        if (node)
          installConfig(node)
      }, { flush: 'sync', immediate: true })
    }
    else {
      // 直接调用公开 composable 的既有合同仍代表 ambient Document。
      installConfig()
    }

    // 定位引擎由适配器注入，机器只经端口驱动；锚点取整个输入行
    root.refs.set('position', createDeferredPositionEngine())
    root.refs.set('getAnchorEl', () => controlRef.value)
    root.refs.set('getFloatingEl', () => positionerRef.value)
  }

  // 跨月后的焦点落点要等重渲，日历机器推迟一拍再从这里取网格现查
  calendar.refs.set('getGridEl', () => gridRef.value)
  // 挑到一半时，指针在浮层与输入行之外松开就地收口
  calendar.refs.set('getBoundaryEls', () => [contentRef.value, controlRef.value])

  const api = computed(() => connectDateRangePicker(services, vueNormalize))
  // 退场闸门：收起从跟着 open 走，改成跟着 presence 走
  const visible = useOverlayExit({
    config,
    isOpen: () => api.value.open,
    contentRef,
    onPresence: presence => root.refs.set('presence', presence),
  })
  // 显式配置只选择同一 Document 内的落点，不能反过来决定 Scope，也不能跨 realm 搬运。
  const portalTarget = computed<string | Element>(() => {
    const runtime = config.value
    // 首次 render 时 rootRef 还没提交；不读取显式 getter，Portal 在来源位置正常挂载。
    if (!runtime)
      return 'body'
    const explicitTarget = resolveDateRangePickerPortalTarget(runtime, xhConfig.value.portalContainer)
    // 作者在应用配置里指定了落点：优先用它
    if (explicitTarget)
      return explicitTarget
    const defaultTarget = runtime.portalContainer()
    // 运行时默认落点必须是 Element
    if (!isElement(defaultTarget))
      throw new TypeError('[xh] DateRangePicker 的运行时 portalContainer 必须返回 Element')
    return defaultTarget
  })

  // 只在浏览器里：给机器提供取内容节点的方法
  if (typeof document !== 'undefined') {
    root.refs.set('getContentEl', () => {
      const content = contentRef.value
      // 内容节点还没渲染，或没有根引用（直接调用 composable、不经 Teleport 搬运）：原样交回
      if (!content || !rootRef)
        return content
      // 首次 mounted 时正文仍可能原地挂载，随后 Teleport 搬运会丢失刚取得的焦点。
      // 以真正进入目标容器为就绪事实，焦点域沿既有挂载流程等待，不提前聚焦临时位置。
      const runtime = config.value
      // 配置还没装配：视为内容还没就绪
      if (!runtime)
        return null
      // 焦点域在框架错误通道之外（flush / rAF）调这里，所以只回答 DOM 事实、不复核配置：
      // 配置错误由渲染读 portalTarget 时抛出并交给框架上报。若这里也读那个 computed，
      // 先到的一路会把异常截走，渲染只剩缓存的旧值，错误就成了未捕获 rejection。
      // 跨 Document 或非 Element 的落点不包含正文，正文自然还没进落点。
      const explicit = xhConfig.value.portalContainer
      const host = explicit ? explicit() : runtime.portalContainer()
      return isElement(host) && host.contains(content) ? content : null
    })
  }

  return { labelCount, visible, api, services, controlRef, positionerRef, contentRef, gridRef, portalTarget }
}

/** 公开 composable 保留 ambient Scope 合同。 */
export function useDateRangePicker(
  props: DateRangePickerSchema['props'],
  handlers: DateRangePickerHandlers = {},
): DateRangePickerContext {
  return createDateRangePickerContext(props, handlers)
}

/** 组合组件内部从真实根节点绑定 Scope；不经包入口导出。 */
export function useDateRangePickerWithRoot(
  props: DateRangePickerSchema['props'],
  handlers: DateRangePickerHandlers,
  rootRef: Readonly<Ref<HTMLElement | null>>,
): DateRangePickerContext {
  return createDateRangePickerContext(props, handlers, rootRef)
}
