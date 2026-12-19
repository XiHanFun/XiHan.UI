/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { MachineConfig, MachineSchema, Scope, Service, ServiceOptions } from '@xihan-ui/core'
import type { RefObject } from 'react'
import type { ReactRuntime } from './create-react-runtime'
import { createService } from '@xihan-ui/core'
import { startRuntimeHost } from '@xihan-ui/core/metadata'
import { bindFormModel, formModelOf } from '@xihan-ui/headless'
import { useRef, useState, useSyncExternalStore } from 'react'
import { version as REACT_ADAPTER_VERSION } from '../../package.json'
import { useOptionalFormField } from '../components/form/field-context'
import { applyXhConfigDefaults, useXhConfigDefaults } from './config-defaults'
import { createReactRuntime, machineVersion } from './create-react-runtime'
import { useIsomorphicLayoutEffect } from './layout-effect'
import { useLatest } from './use-latest'

// 一台机器一个 hook 实例：渲染体登记最新 props，提交后挂载机器、跑 trackers，
// 状态变化经 useSyncExternalStore 拉回组件重渲。

// 锁步版本检查只跑一次：第一个组件建机器时借路启动，之后的组件全走这个开关。
// 生产构建里 isDev() 为 false，跳过。
let devChecksStarted = false

/** 锁步版本检查与宿主登记，全进程只跑一次；服务自持的机器也从这里过。 */
export function ensureDevChecks(): void {
  // 已经跑过：整个进程只做一次
  if (devChecksStarted)
    return
  devChecksStarted = true
  // 登记宿主、核对锁步版本并打一次启动横幅（整页一次，生产静默）
  startRuntimeHost('react', REACT_ADAPTER_VERSION, { banner: true })
}

/** 服务端快照恒为初始版本号，与客户端首帧对齐。 */
export function getServerVersion(): number {
  return 0
}

export interface UseMachineOptions<T extends MachineSchema> {
  /** 组件自建的 scope；未提供时由 createService 建立一个。 */
  scope?: Scope
  /**
   * 状态机建立后、挂载之前运行一次，用于交出 refs。
   * 状态机的挂载效应（浮层的定位与消隐层就在其中）会立即读取 refs，
   * 放进组件自己的效应中就晚了：那一步排在 useMachine 的挂载效应之后。
   * 返回值在卸载时调用；StrictMode 重建状态机时会再运行一次。
   */
  onCreate?: (service: Service<T>) => (() => void) | void
  /**
   * 放进表单字段组时接不接字段的值，缺省接（只对登记了值通道的机器有效）。
   * 组件内部借来跑的子机器传 false：颜色选择器里的滑块、日期选择器里的日期输入、分页里的每页条数下拉，
   * 它们与外层组件同在一个字段组下，接了就会把外层字段的值当成自己的。
   */
  formField?: boolean
  /**
   * 认作者写的禁用原生 <fieldset>：声明了 disabled 的组件交 useFieldsetDisabled。落在里面时组件整套按禁用处理，
   * 交给 headless 的配置合并时记下禁用只因 fieldset，里面的原生控件由浏览器停用。没交的组件不带这份判定。
   */
  fieldset?: (host: RefObject<Element | null>) => boolean
  /**
   * 判 fieldset 用的节点（通常是根节点；浮层类组件没有根节点，交触发钮）。
   * 没交就取组件经 machineHostRef 接到根元素上的那一个。
   */
  host?: RefObject<Element | null>
}

/** 机器的对外句柄 → 接它节点引用的回调；没交 host 的组件经 machineHostRef 把根元素交进来。 */
const hostSetters = new WeakMap<object, (node: Element | null) => void>()

/** 没有对应服务时的空回调，保证 machineHostRef 总能返回一个函数。 */
function noHost(): void {}

/**
 * 组件根元素上合并这个回调引用（`ref: machineHostRef(service)`），useMachine 就拿得到组件在文档里的节点，
 * 据此认作者写的禁用原生 <fieldset>。已经在选项里交了 host 的组件不必再接。回调身份稳定，可直接放进 props。
 */
export function machineHostRef(service: object): (node: Element | null) => void {
  return hostSetters.get(service) ?? noHost
}

interface Instance<T extends MachineSchema> {
  runtime: ReactRuntime
  /** 身份稳定的对外句柄，内部状态机更换后也不必更换引用。 */
  facade: Service<T>
  mount: () => void
  unmount: () => void
}

/** 建一个机器实例：运行时、服务与对外不变的门面；mount / unmount 对应提交后的挂载与卸载，StrictMode 下可重复挂载。 */
function createInstance<T extends MachineSchema>(
  machine: MachineConfig<T>,
  props: ServiceOptions<T>['props'],
  options: UseMachineOptions<T> = {},
): Instance<T> {
  const runtime = createReactRuntime()
  const build = (): Service<T> => createService(machine, { props, runtime, scope: options.scope })
  let service = build()
  let disposeRefs = options.onCreate?.(service) ?? undefined

  // 门面：每个成员都转发给当前的 service，整台重建后外部拿着的引用仍然有效
  const facade: Service<T> = {
    get machine() {
      return service.machine
    },
    get getStatus() {
      return service.getStatus
    },
    get state() {
      return service.state
    },
    get context() {
      return service.context
    },
    get refs() {
      return service.refs
    },
    get computed() {
      return service.computed
    },
    get prop() {
      return service.prop
    },
    get event() {
      return service.event
    },
    get scope() {
      return service.scope
    },
    get send() {
      return service.send
    },
  }

  return {
    runtime,
    facade,
    // 挂载：正常直接挂；上一轮已停机（StrictMode 重复挂载）则整台重建后再挂
    mount() {
      // 上一轮已停机（StrictMode 的 mount→cleanup→mount 会走到这里）就整台重建：
      // 停机后的 service 会静默丢弃一切事件，且状态与上下文只能一起回到初始才不分叉
      if (service.getStatus() === 'Stopped') {
        runtime.reset()
        disposeRefs?.()
        service = build()
        disposeRefs = options.onCreate?.(service) ?? undefined
        runtime.mount()
        runtime.notify()
        return
      }
      runtime.mount()
    },
    // 卸载：先走运行时清理，再释放 onCreate 登记的资源
    unmount() {
      runtime.unmount()
      disposeRefs?.()
      disposeRefs = undefined
    },
  }
}

/** getProps 每次调用都要返回宿主当前最新的 props。 */
export function useMachine<T extends MachineSchema>(
  machine: MachineConfig<T>,
  getProps: () => Partial<T['props']>,
  options: UseMachineOptions<T> = {},
): Service<T> {
  ensureDevChecks()

  // 渲染体就换上这一帧的取值器：service 的 props() 调用极频繁，读到的必须是最新那一份
  const propsRef = useLatest(getProps)

  // 全局配置在这一处并进来：所有跑机器的组件都从这里取 props，不必逐个接线。
  // 与 WC 侧 MachineController 里那一处对位，三个适配器的生效面因此一致
  const getConfig = useXhConfigDefaults()
  const configRef = useLatest(getConfig)
  // 作者写的禁用原生 <fieldset>：提交后才判得出，判出来就重渲一轮。交不交判定是组件的固定写法，
  // 同一个调用处每次渲染一致，hook 调用次序不变。
  // 节点取选项里交的 host，没交就取组件经 machineHostRef 接到根元素上的那一个
  const ownHost = useRef<Element | null>(null)
  const fencedRef = useLatest(options.fieldset?.(options.host ?? ownHost) ?? false)

  const optionsRef = useLatest(options)

  // 放进表单字段组、自己又没给值的录入控件按字段名读写表单的值，也在这一处并进来；
  // 字段边界会断开字段组，组合节点里的实例因此不会接到外面的字段。字段值一变 handle 就换身份，控件跟着重渲
  const formModel = options.formField === false ? undefined : formModelOf(machine.name)
  const field = useOptionalFormField()
  const fieldRef = useLatest(field)

  // 连接层一次要读十几个 prop，每读一个都重新展开一遍组件 props 纯属白做。
  // 两把钥匙一起当记忆的依据：渲染轮次盖住组件 props 与渲染期赋的 ref，
  // 机器版本号盖住从别的机器现读的派生值。两者都没动，展开结果必然一样。
  const renderEpoch = useRef(0)
  renderEpoch.current += 1
  const memo = useRef<{ render: number, machine: number, value: Partial<T['props']> }>({
    render: -1,
    machine: -1,
    value: {} as Partial<T['props']>,
  })

  const [instance] = useState<Instance<T>>(() => createInstance<T>(
    machine,
    (() => {
      const version = machineVersion()
      const cache = memo.current
      // 渲染轮次或机器版本变了才重新展开 props（并入全局配置、禁用围栏、表单字段值），否则复用上次结果
      if (cache.render !== renderEpoch.current || cache.machine !== version) {
        cache.render = renderEpoch.current
        cache.machine = version
        cache.value = bindFormModel(applyXhConfigDefaults(machine.name, { ...propsRef.current() }, configRef.current(), fencedRef.current), formModel, fieldRef.current?.model)
      }
      return cache.value
    }) as ServiceOptions<T>['props'],
    {
      scope: optionsRef.current.scope,
      onCreate: svc => optionsRef.current.onCreate?.(svc),
    },
  ))
  const { runtime } = instance
  // 首次渲染时登记宿主节点的写入口，供 machineHostRef 取用
  if (!hostSetters.has(instance.facade)) {
    hostSetters.set(instance.facade, (node) => {
      ownHost.current = node
    })
  }

  // 标记「此刻在渲染中」并记下这次渲染读到的版本号：
  // 前者让这期间发起的 flush 绕开 flushSync，后者让提交后的 flush 判断 DOM 是否还欠一轮。
  // 必须排在 useSyncExternalStore 之前，两处读到的是同一个版本号
  runtime.beginRender()

  // 订阅运行时版本：任一 cell 变化就重渲；服务端取固定的服务端版本
  useSyncExternalStore(runtime.subscribe, runtime.getVersion, getServerVersion)

  // 提交后挂载运行时，卸载或重建时清理
  useIsomorphicLayoutEffect(() => {
    instance.mount()
    return () => instance.unmount()
  }, [instance])

  // 不给依赖数组：每次提交后都跑。
  // 先跑这一轮排队的 flush 回调（此刻 DOM 刚落定），再拉一遍 tracker 的依赖——
  // 反过来的话，tracker 触发的转移排出来的回调会在它那次变更提交之前就跑掉
  useIsomorphicLayoutEffect(() => {
    runtime.flushCommitted()
    runtime.runTrackers()
  })

  return instance.facade
}
