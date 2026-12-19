/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Layer, RuntimeConfig } from '@xihan-ui/core'
import type { CalendarPickerSchema, DateFieldSchema, DatePickerApi, DatePickerSchema, DatePickerServices } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createRuntimeConfig, createScope, isElement } from '@xihan-ui/core'
import {
  calendarPickerMachine,
  connectDatePicker,
  dateFieldMachine,
  datePickerCalendarProps,
  datePickerFieldProps,
  datePickerMachine,
} from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref, shallowRef, watch } from 'vue'
import { useXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlayExit } from '../../runtime/use-overlay-exit'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface DatePickerContext {
  /**
   * 已渲染的 label 部件数量，由 XhDatePickerLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  api: ComputedRef<DatePickerApi>
  /** 三台状态机的句柄，供部件上报 DOM 侧的事实。 */
  services: DatePickerServices
  controlRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  contentRef: Ref<HTMLElement | null>
  /** 当前是否应当渲染：退场动画播完之前仍为真。 */
  visible: Ref<boolean>
  gridRef: Ref<HTMLElement | null>
  /** 显式同 Document 目标优先，默认使用真实根所属运行时的 Portal。 */
  portalTarget: ComputedRef<string | Element>
}

type DatePickerHandlers = Pick<
  DatePickerSchema['props'],
  'onValueChange' | 'onOpenChange' | 'onFocusedValueChange' | 'onActiveViewChange'
>

/** 已创建的 RuntimeConfig 永久归属首次根节点的 Document；动态 Scope 后续不能改写这份事实。 */
export function assertDatePickerRootDocument(expected: Document, node: Element): void {
  // 根节点换了 Document：配置已按首次的 Document 冻结，不允许运行期切换
  if (node.ownerDocument !== expected)
    throw new Error('[xh] DatePicker 根节点不能在运行期切换 Document')
}

/** 显式 Portal 是同 realm 目标，不是 Scope 来源；字段存在时 null 与伪节点都属于配置错误。 */
export function resolveDatePickerPortalTarget(
  runtime: RuntimeConfig,
  resolver: (() => unknown) | undefined,
): Element | undefined {
  // 没配显式落点：交给运行时的默认落点
  if (!resolver)
    return undefined
  const target = resolver()
  // 显式落点必须是元素
  if (!isElement(target))
    throw new TypeError('[xh] DatePicker 的 portalContainer 必须返回 Element')
  // 落点与组件根不在同一个 Document：不能跨 realm 搬运
  if (target.ownerDocument !== runtime.layerRegistry.ownerDocument)
    throw new Error('[xh] DatePicker 的 portalContainer 必须与组件根属于同一 Document')
  return target
}

/** 创建日期选择器的上下文：编排机管开合与选中值，内嵌日历机与分段输入机共用同一份 scope；再接上运行时配置、退场闸门与 portal 落点。 */
function createDatePickerContext(
  props: DatePickerSchema['props'],
  handlers: DatePickerHandlers,
  rootRef?: Readonly<Ref<HTMLElement | null>>,
): DatePickerContext {
  const xhConfig = useXhConfig()
  const controlRef = ref<HTMLElement | null>(null)
  const positionerRef = ref<HTMLElement | null>(null)
  const contentRef = ref<HTMLElement | null>(null)
  const gridRef = ref<HTMLElement | null>(null)

  // 三台机器共用一份 scope，part id 里带组件名区分；段位不产出 id，同 scope 不会撞
  const idGen = createVueIdGenerator()
  const scope = rootRef ? createScope(() => rootRef.value, idGen) : createScope(null, idGen)

  // 两台内嵌机器的 props 都从编排机现读，编排机须先建立
  const labelCount = ref(0)
  // 编排机：管开合与选中值；labelled 表示作者是否渲染了标题
  const root = useMachine(datePickerMachine, () => ({ ...props, labelled: labelCount.value > 0, ...handlers }), scope)
  // 内嵌日历机：props 从编排机现读，选中与聚焦经回调回到编排机
  const calendar = useMachine<CalendarPickerSchema>(calendarPickerMachine, () => datePickerCalendarProps(root), scope)
  // 内嵌分段输入机：props 同样从编排机现读；formField 关掉，不并进外层字段组
  const field = useMachine<DateFieldSchema>(dateFieldMachine, () => datePickerFieldProps(root), scope, { formField: false })
  const services: DatePickerServices = { root, calendar, field }

  // 服务端没有 DOM、也就没有退场：config 传 null 时闸门退化成「跟着展开态」
  const config = shallowRef<RuntimeConfig | null>(null)
  let runtimeDocument: Document | null = null

  // 只在浏览器里建运行时配置（浮层栈与退场都要 DOM）
  if (typeof document !== 'undefined') {
    // 建运行时配置并准备浮层注册函数；已建过就只校验新的根节点仍在原 Document
    const installConfig = (node?: HTMLElement): void => {
      const current = config.value
      if (current) {
        // scope 读取的是动态 rootRef；这里必须与创建配置时冻结的 Document 比，不能拿新根和自己比。
        if (node)
          assertDatePickerRootDocument(runtimeDocument!, node)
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

    // 有 rootRef：等真实根节点提交后再建配置；没有就按当前 Document 直接建
    if (rootRef) {
      // 元素 ref 在 mounted hooks 之前同步提交：先绑定真实 realm、再让三台 service 启动。
      watch(rootRef, (node) => {
        // 根节点已经就绪才建配置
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

  // 对外接口随三台机器的状态重算
  const api = computed(() => connectDatePicker(services, vueNormalize))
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
    const explicitTarget = resolveDatePickerPortalTarget(runtime, xhConfig.value.portalContainer)
    // 作者显式指定了落点：用它
    if (explicitTarget)
      return explicitTarget
    const defaultTarget = runtime.portalContainer()
    // 运行时默认落点也必须是元素
    if (!isElement(defaultTarget))
      throw new TypeError('[xh] DatePicker 的运行时 portalContainer 必须返回 Element')
    return defaultTarget
  })

  // 只在浏览器里挂 content 的取用函数
  if (typeof document !== 'undefined') {
    // 焦点域靠它找内容节点：要等内容真正进了 portal 落点才算就绪
    root.refs.set('getContentEl', () => {
      const content = contentRef.value
      // 没有 rootRef（内容不搬运）或内容还没挂上：按现状返回
      if (!content || !rootRef)
        return content
      // 首次 mounted 时正文仍可能原地挂载，随后 Teleport 搬运会丢失刚取得的焦点。
      // 以真正进入目标容器为就绪事实，焦点域沿既有挂载流程等待，不提前聚焦临时位置。
      const runtime = config.value
      // 配置还没建（根节点未提交）：内容还没就绪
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
export function useDatePicker(
  props: DatePickerSchema['props'],
  handlers: DatePickerHandlers = {},
): DatePickerContext {
  return createDatePickerContext(props, handlers)
}

/** 组合组件内部从真实根节点绑定 Scope；不经包入口导出。 */
export function useDatePickerWithRoot(
  props: DatePickerSchema['props'],
  handlers: DatePickerHandlers,
  rootRef: Readonly<Ref<HTMLElement | null>>,
): DatePickerContext {
  return createDatePickerContext(props, handlers, rootRef)
}
